import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type { Item, Objective, Plan, Size } from "../types";
import { UNCATEGORIZED } from "../types";
import {
  backlogBucketId,
  committedTotals,
  deferredBucketId,
  findDeferralCandidates,
  itemsInBucket,
  lockedPoints,
  planBucketId,
  wontDoBucketId,
} from "../utils/capacity";
import { itemPoints } from "../utils/sizing";
import {
  exportPlanToFile,
  importPlanFromFile,
  loadPlan,
  loadTheme,
  savePlan,
  saveTheme,
} from "../utils/persistence";
import { makeSeedPlan, newId, newPlanId } from "../utils/seed";

export interface PendingMove {
  itemId: string;
  toBucketId: string;
  toPosition: number;
  toObjectiveId: string | null;
}

export interface OverflowModalState {
  pendingMove: PendingMove;
  pendingItem: Item;
  candidates: Item[];
  selectedIds: string[];
  pointsNeeded: number;
}

interface UIState {
  overflowModal: OverflowModalState | null;
  settingsOpen: boolean;
  objectivesOpen: boolean;
  expandedItemId: string | null;
  recentlyDeferredIds: string[]; // for slide-out animation
  theme: "light" | "dark";
}

interface StoreState {
  plan: Plan;
  replaySnapshot: Plan | null;
  presentationMode: boolean;
  ui: UIState;

  // plan-mutating actions
  moveItem: (move: PendingMove) => void;
  forceMove: (move: PendingMove, deferIds: string[]) => void;
  resizeItem: (itemId: string, size: Size) => void;
  addItem: (partial: { title: string; bucketId: string; objectiveId?: string | null; size?: Size }) => void;
  updateItem: (itemId: string, patch: Partial<Item>) => void;
  removeItem: (itemId: string) => void;

  addObjective: (o: Omit<Objective, "id">) => void;
  updateObjective: (id: string, patch: Partial<Objective>) => void;
  removeObjective: (id: string) => void;

  updatePlanSettings: (patch: Partial<Plan>) => void;
  renamePlan: (name: string) => void;

  // file ops
  newPlan: () => void;
  duplicatePlan: () => void;
  exportPlan: () => void;
  importPlan: (file: File) => Promise<void>;

  // replay
  enterReplay: () => void;
  exitReplay: (save: boolean) => void;

  // ui
  openSettings: () => void;
  closeSettings: () => void;
  openObjectives: () => void;
  closeObjectives: () => void;
  setExpandedItem: (id: string | null) => void;
  togglePresentation: () => void;
  setTheme: (t: "light" | "dark") => void;

  // overflow modal
  setOverflowSelection: (ids: string[]) => void;
  confirmOverflow: () => void;
  cancelOverflow: () => void;

  // animation cleanup
  clearRecentlyDeferred: () => void;
}

function applyMove(plan: Plan, move: PendingMove): Plan {
  const items = plan.items.map((i) => ({ ...i }));
  const target = items.find((i) => i.id === move.itemId);
  if (!target) return plan;

  const fromBucket = target.bucketId;
  // Remove target from source bucket and recompact positions
  const sourceItems = items
    .filter((i) => i.bucketId === fromBucket && i.id !== move.itemId)
    .sort((a, b) => a.position - b.position);
  sourceItems.forEach((it, idx) => (it.position = idx));

  // Insert target into destination
  target.bucketId = move.toBucketId;
  target.objectiveId =
    move.toObjectiveId === undefined ? target.objectiveId : move.toObjectiveId;

  const destItems = items
    .filter(
      (i) => i.bucketId === move.toBucketId && i.id !== move.itemId,
    )
    .sort((a, b) => a.position - b.position);

  const insertIdx = Math.max(
    0,
    Math.min(move.toPosition, destItems.length),
  );
  destItems.splice(insertIdx, 0, target);
  destItems.forEach((it, idx) => (it.position = idx));

  // Update status based on destination bucket type
  const destBucket = plan.buckets.find((b) => b.id === move.toBucketId);
  if (destBucket) {
    target.status =
      destBucket.type === "plan"
        ? "committed"
        : destBucket.type === "deferred"
          ? "deferred"
          : destBucket.type === "wont-do"
            ? "wont-do"
            : "proposed";
  }

  return { ...plan, items, updatedAt: Date.now() };
}

function deferItems(
  plan: Plan,
  itemIds: string[],
  reason: string,
): Plan {
  if (itemIds.length === 0) return plan;
  const deferredId = deferredBucketId(plan);
  const items = plan.items.map((i) => ({ ...i }));
  const dateStr = new Date().toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  // Remove from current bucket(s) and re-insert into deferred
  const deferredExisting = items
    .filter((i) => i.bucketId === deferredId && !itemIds.includes(i.id))
    .sort((a, b) => a.position - b.position);

  let nextPos = deferredExisting.length;
  for (const it of items) {
    if (itemIds.includes(it.id)) {
      it.bucketId = deferredId;
      it.status = "deferred";
      it.position = nextPos++;
      const note = `Deferred on ${dateStr} ${reason}`;
      it.notes = it.notes ? `${note}\n\n${it.notes}` : note;
    }
  }

  // Recompact positions in source buckets
  const bucketMap = new Map<string, Item[]>();
  for (const it of items) {
    const arr = bucketMap.get(it.bucketId) ?? [];
    arr.push(it);
    bucketMap.set(it.bucketId, arr);
  }
  for (const arr of bucketMap.values()) {
    arr.sort((a, b) => a.position - b.position);
    arr.forEach((it, idx) => (it.position = idx));
  }

  return { ...plan, items, updatedAt: Date.now() };
}

const initialPlan = loadPlan();
const initialTheme = loadTheme();
if (typeof document !== "undefined") {
  document.documentElement.classList.toggle("dark", initialTheme === "dark");
}

export const usePlanStore = create<StoreState>()(
  subscribeWithSelector((set, get) => ({
    plan: initialPlan,
    replaySnapshot: null,
    presentationMode: false,
    ui: {
      overflowModal: null,
      settingsOpen: false,
      objectivesOpen: false,
      expandedItemId: null,
      recentlyDeferredIds: [],
      theme: initialTheme,
    },

    moveItem: (move) => {
      const { plan } = get();
      const destBucket = plan.buckets.find((b) => b.id === move.toBucketId);
      if (!destBucket) return;

      // No overflow check unless moving INTO the plan bucket
      if (destBucket.type !== "plan") {
        let next = applyMove(plan, move);
        // Stamp a deferral note when dropped manually into Deferred
        if (destBucket.type === "deferred") {
          const dateStr = new Date().toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          });
          next = {
            ...next,
            items: next.items.map((i) =>
              i.id === move.itemId && !/^Deferred on /m.test(i.notes)
                ? {
                    ...i,
                    notes:
                      `Deferred on ${dateStr} (manual).` +
                      (i.notes ? `\n\n${i.notes}` : ""),
                  }
                : i,
            ),
          };
        }
        set({ plan: next });
        return;
      }

      const item = plan.items.find((i) => i.id === move.itemId);
      if (!item) return;
      const incomingPoints = itemPoints(item, plan);

      // Compute capacity AFTER the proposed move
      const planBucket = planBucketId(plan);
      const isAlreadyInPlan = item.bucketId === planBucket;

      const currentInPlan = plan.items
        .filter((i) => i.bucketId === planBucket && i.id !== move.itemId)
        .reduce((s, i) => s + itemPoints(i, plan), 0);

      const proposedTotal = currentInPlan + incomingPoints;
      const { featureCapacity } = lockedPoints(plan);

      if (proposedTotal <= featureCapacity || isAlreadyInPlan) {
        // Already in plan = reorder/reassign within plan, allowed even if currently overflowing
        set({ plan: applyMove(plan, move) });
        return;
      }

      // Overflow — open modal with candidates
      const overshoot = proposedTotal - featureCapacity;
      const candidates = findDeferralCandidates(plan, overshoot, move.itemId);

      set((state) => ({
        ui: {
          ...state.ui,
          overflowModal: {
            pendingMove: move,
            pendingItem: item,
            candidates,
            selectedIds: candidates.map((c) => c.id),
            pointsNeeded: overshoot,
          },
        },
      }));
    },

    forceMove: (move, deferIds) => {
      const { plan } = get();
      const item = plan.items.find((i) => i.id === move.itemId);
      const reason = item ? `to make room for "${item.title}".` : "";
      let next = deferItems(plan, deferIds, reason);
      next = applyMove(next, move);
      set((state) => ({
        plan: next,
        ui: {
          ...state.ui,
          overflowModal: null,
          recentlyDeferredIds: deferIds,
        },
      }));
    },

    setOverflowSelection: (ids) =>
      set((state) =>
        state.ui.overflowModal
          ? {
              ui: {
                ...state.ui,
                overflowModal: { ...state.ui.overflowModal, selectedIds: ids },
              },
            }
          : state,
      ),

    confirmOverflow: () => {
      const { ui } = get();
      if (!ui.overflowModal) return;
      get().forceMove(ui.overflowModal.pendingMove, ui.overflowModal.selectedIds);
    },

    cancelOverflow: () =>
      set((state) => ({
        ui: { ...state.ui, overflowModal: null },
      })),

    clearRecentlyDeferred: () =>
      set((state) => ({
        ui: { ...state.ui, recentlyDeferredIds: [] },
      })),

    resizeItem: (itemId, size) => {
      const { plan } = get();
      const items = plan.items.map((i) =>
        i.id === itemId ? { ...i, size } : i,
      );
      set({ plan: { ...plan, items, updatedAt: Date.now() } });
    },

    addItem: ({ title, bucketId, objectiveId, size }) => {
      const { plan } = get();
      const existing = plan.items.filter((i) => i.bucketId === bucketId);
      const item: Item = {
        id: newId("i"),
        title,
        description: "",
        size: size ?? "M",
        objectiveId: objectiveId ?? null,
        bucketId,
        position: existing.length,
        status: "proposed",
        notes: "",
      };
      set({
        plan: {
          ...plan,
          items: [...plan.items, item],
          updatedAt: Date.now(),
        },
      });
    },

    updateItem: (itemId, patch) => {
      const { plan } = get();
      const items = plan.items.map((i) =>
        i.id === itemId ? { ...i, ...patch } : i,
      );
      set({ plan: { ...plan, items, updatedAt: Date.now() } });
    },

    removeItem: (itemId) => {
      const { plan } = get();
      const items = plan.items.filter((i) => i.id !== itemId);
      set({ plan: { ...plan, items, updatedAt: Date.now() } });
    },

    addObjective: (o) => {
      const { plan } = get();
      const obj: Objective = { ...o, id: newId("o") };
      set({
        plan: {
          ...plan,
          objectives: [...plan.objectives, obj],
          updatedAt: Date.now(),
        },
      });
    },

    updateObjective: (id, patch) => {
      const { plan } = get();
      const objectives = plan.objectives.map((o) =>
        o.id === id ? { ...o, ...patch } : o,
      );
      set({ plan: { ...plan, objectives, updatedAt: Date.now() } });
    },

    removeObjective: (id) => {
      const { plan } = get();
      const objectives = plan.objectives.filter((o) => o.id !== id);
      const items = plan.items.map((i) =>
        i.objectiveId === id ? { ...i, objectiveId: null } : i,
      );
      set({ plan: { ...plan, objectives, items, updatedAt: Date.now() } });
    },

    updatePlanSettings: (patch) => {
      const { plan } = get();
      // Clamp percentage sums to <=100 for KTLO + tech debt + unplanned
      const next: Plan = { ...plan, ...patch, updatedAt: Date.now() };
      const sum =
        next.ktloPercent + next.techDebtPercent + next.unplannedReservePercent;
      if (sum > 100) {
        const scale = 100 / sum;
        next.ktloPercent = Math.round(next.ktloPercent * scale);
        next.techDebtPercent = Math.round(next.techDebtPercent * scale);
        next.unplannedReservePercent =
          100 - next.ktloPercent - next.techDebtPercent;
      }
      set({ plan: next });
    },

    renamePlan: (name) => {
      const { plan } = get();
      set({ plan: { ...plan, name, updatedAt: Date.now() } });
    },

    newPlan: () => {
      const fresh = makeSeedPlan();
      set({ plan: { ...fresh, name: "New Plan", items: [] } });
    },

    duplicatePlan: () => {
      const { plan } = get();
      set({
        plan: {
          ...plan,
          id: newPlanId(),
          name: `${plan.name} (copy)`,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      });
    },

    exportPlan: () => {
      exportPlanToFile(get().plan);
    },

    importPlan: async (file) => {
      const plan = await importPlanFromFile(file);
      set({ plan });
    },

    enterReplay: () => {
      const { plan } = get();
      set({ replaySnapshot: structuredClone(plan) });
    },

    exitReplay: (save) => {
      const { replaySnapshot } = get();
      if (!replaySnapshot) return;
      if (save) {
        set({ replaySnapshot: null });
      } else {
        set({ plan: replaySnapshot, replaySnapshot: null });
      }
    },

    openSettings: () =>
      set((s) => ({ ui: { ...s.ui, settingsOpen: true } })),
    closeSettings: () =>
      set((s) => ({ ui: { ...s.ui, settingsOpen: false } })),
    openObjectives: () =>
      set((s) => ({ ui: { ...s.ui, objectivesOpen: true } })),
    closeObjectives: () =>
      set((s) => ({ ui: { ...s.ui, objectivesOpen: false } })),
    setExpandedItem: (id) =>
      set((s) => ({ ui: { ...s.ui, expandedItemId: id } })),
    togglePresentation: () =>
      set((s) => ({ presentationMode: !s.presentationMode })),
    setTheme: (t) => {
      saveTheme(t);
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("dark", t === "dark");
      }
      set((s) => ({ ui: { ...s.ui, theme: t } }));
    },
  })),
);

// Persist plan to localStorage on change, but pause during replay.
usePlanStore.subscribe(
  (s) => ({ plan: s.plan, replaying: s.replaySnapshot != null }),
  ({ plan, replaying }) => {
    if (!replaying) savePlan(plan);
  },
  {
    equalityFn: (a, b) => a.plan === b.plan && a.replaying === b.replaying,
  },
);

// ---- Selectors / helpers exported for components ----
export const selectInPlanItems = (s: StoreState) =>
  itemsInBucket(s.plan, planBucketId(s.plan));
export const selectBacklogItems = (s: StoreState) =>
  itemsInBucket(s.plan, backlogBucketId(s.plan));
export const selectDeferredItems = (s: StoreState) =>
  itemsInBucket(s.plan, deferredBucketId(s.plan));
export const selectWontDoItems = (s: StoreState) =>
  itemsInBucket(s.plan, wontDoBucketId(s.plan));
export const selectCommittedTotals = (s: StoreState) => committedTotals(s.plan);
export const selectLocked = (s: StoreState) => lockedPoints(s.plan);

export function isInReplay(s: StoreState): boolean {
  return s.replaySnapshot !== null;
}

export { UNCATEGORIZED };
