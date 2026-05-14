import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Item, Objective, Plan, TShirtSize } from "../types";
import { newId } from "../utils/ids";
import { newPlan as makeNewPlan, seedPlan } from "./seedPlan";

export interface PendingOverflow {
  /** Item being dragged in. Already shaped, not yet committed to the plan. */
  incoming: Item;
  /** Suggested deferral candidates from the overflow heuristic. */
  candidates: Item[];
  /** Points the user must free. */
  neededPoints: number;
}

interface PlanStoreState {
  livePlan: Plan;
  replayDraft: Plan | null;
  isPresentation: boolean;
  pendingOverflow: PendingOverflow | null;

  activePlan: () => Plan;
  isReplay: () => boolean;

  setPlanName: (name: string) => void;

  addItem: (init: {
    title: string;
    size: TShirtSize;
    objectiveId?: string | null;
    bucketId?: string;
  }) => Item;
  moveItem: (
    itemId: string,
    toBucketId: string,
    toObjectiveId: string | null,
    toPosition: number
  ) => void;
  resizeItem: (itemId: string, size: TShirtSize) => void;
  updateItem: (itemId: string, patch: Partial<Omit<Item, "id">>) => void;
  deleteItem: (itemId: string) => void;
  deferItems: (itemIds: string[], displacedById?: string) => void;

  addObjective: (init?: Partial<Omit<Objective, "id">>) => Objective;
  editObjective: (id: string, patch: Partial<Omit<Objective, "id">>) => void;
  removeObjective: (id: string) => void;

  editSettings: (patch: {
    totalCapacityPoints?: number;
    ktloPercent?: number;
    techDebtPercent?: number;
    unplannedReservePercent?: number;
    sizeRangeMultiplier?: number;
  }) => void;
  editSize: (size: TShirtSize, points: number) => void;
  renameBucket: (bucketId: string, name: string) => void;

  openOverflow: (pending: PendingOverflow) => void;
  cancelOverflow: () => void;
  confirmOverflow: (deferredItemIds: string[]) => void;

  enterReplay: () => void;
  saveReplay: () => void;
  discardReplay: () => void;

  setPresentation: (on: boolean) => void;

  resetToNew: () => void;
  duplicateCurrent: () => void;
  importPlan: (plan: Plan) => void;
}

const PALETTE = [
  "#10b981",
  "#3b82f6",
  "#ef4444",
  "#a855f7",
  "#f59e0b",
  "#06b6d4",
  "#ec4899",
  "#84cc16",
];

function touch(plan: Plan): Plan {
  return { ...plan, updatedAt: Date.now() };
}

function withItems(plan: Plan, items: Item[]): Plan {
  return touch({ ...plan, items });
}

function reindexBucket(items: Item[], bucketId: string, objectiveId: string | null): Item[] {
  const peers = items
    .filter((i) => i.bucketId === bucketId && i.objectiveId === objectiveId)
    .sort((a, b) => a.position - b.position);
  const peerIds = new Map(peers.map((p, idx) => [p.id, idx]));
  return items.map((i) =>
    peerIds.has(i.id) ? { ...i, position: peerIds.get(i.id)! } : i
  );
}

export const usePlanStore = create<PlanStoreState>()(
  persist(
    (set, get) => {
      function applyToActive(updater: (plan: Plan) => Plan) {
        set((state) => {
          if (state.replayDraft) return { replayDraft: updater(state.replayDraft) };
          return { livePlan: updater(state.livePlan) };
        });
      }

      return {
    livePlan: seedPlan(),
    replayDraft: null,
    isPresentation: false,
    pendingOverflow: null,

    activePlan: () => {
      const s = get();
      return s.replayDraft ?? s.livePlan;
    },
    isReplay: () => get().replayDraft !== null,

    setPlanName: (name) =>
      applyToActive((plan) => touch({ ...plan, name })),

    addItem: (init) => {
      const item: Item = {
        id: newId(),
        title: init.title,
        description: "",
        size: init.size,
        objectiveId: init.objectiveId ?? null,
        bucketId: init.bucketId ?? "backlog",
        position: Number.MAX_SAFE_INTEGER,
        notes: "",
      };
      applyToActive((plan) => {
        const items = reindexBucket(
          [...plan.items, item],
          item.bucketId,
          item.objectiveId
        );
        return withItems(plan, items);
      });
      return item;
    },

    moveItem: (itemId, toBucketId, toObjectiveId, toPosition) => {
      applyToActive((plan) => {
        const target = plan.items.find((i) => i.id === itemId);
        if (!target) return plan;

        const fromBucketId = target.bucketId;
        const fromObjectiveId = target.objectiveId;

        const peers = plan.items
          .filter(
            (i) =>
              i.id !== itemId &&
              i.bucketId === toBucketId &&
              i.objectiveId === toObjectiveId
          )
          .sort((a, b) => a.position - b.position);

        const insertAt = Math.max(0, Math.min(toPosition, peers.length));
        const reorderedPeers = [
          ...peers.slice(0, insertAt),
          target,
          ...peers.slice(insertAt),
        ].map((it, idx) => ({ ...it, position: idx }));

        const otherItems = plan.items.filter(
          (i) =>
            !(
              i.bucketId === toBucketId && i.objectiveId === toObjectiveId
            ) || i.id === itemId
        );

        const updatedTarget = reorderedPeers.find((p) => p.id === itemId)!;
        const movedItem: Item = {
          ...updatedTarget,
          bucketId: toBucketId,
          objectiveId: toObjectiveId,
        };
        if (toBucketId !== "deferred") {
          delete movedItem.deferredAt;
          delete movedItem.displacedBy;
        }

        const merged = otherItems
          .filter((i) => i.id !== itemId)
          .concat(reorderedPeers.filter((p) => p.id !== itemId))
          .concat(movedItem);

        // Reindex the source bucket too so positions stay dense
        return withItems(plan, reindexBucket(merged, fromBucketId, fromObjectiveId));
      });
    },

    resizeItem: (itemId, size) =>
      applyToActive((plan) =>
        withItems(
          plan,
          plan.items.map((i) => (i.id === itemId ? { ...i, size } : i))
        )
      ),

    updateItem: (itemId, patch) =>
      applyToActive((plan) =>
        withItems(
          plan,
          plan.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i))
        )
      ),

    deleteItem: (itemId) =>
      applyToActive((plan) =>
        withItems(
          plan,
          plan.items.filter((i) => i.id !== itemId)
        )
      ),

    deferItems: (itemIds, displacedById) => {
      const now = Date.now();
      applyToActive((plan) => {
        const deferredBucket = plan.buckets.find((b) => b.type === "deferred")!;
        const ids = new Set(itemIds);
        const items = plan.items.map((i) =>
          ids.has(i.id)
            ? {
                ...i,
                bucketId: deferredBucket.id,
                deferredAt: now,
                ...(displacedById ? { displacedBy: displacedById } : {}),
              }
            : i
        );
        return withItems(plan, items);
      });
    },

    addObjective: (init) => {
      const plan = get().activePlan();
      const color =
        init?.color ?? PALETTE[plan.objectives.length % PALETTE.length];
      const obj: Objective = {
        id: newId(),
        name: init?.name ?? "New objective",
        description: init?.description ?? "",
        color,
        targetAllocationPercent: init?.targetAllocationPercent ?? 0,
      };
      applyToActive((p) => touch({ ...p, objectives: [...p.objectives, obj] }));
      return obj;
    },

    editObjective: (id, patch) =>
      applyToActive((plan) =>
        touch({
          ...plan,
          objectives: plan.objectives.map((o) =>
            o.id === id ? { ...o, ...patch } : o
          ),
        })
      ),

    removeObjective: (id) =>
      applyToActive((plan) =>
        touch({
          ...plan,
          objectives: plan.objectives.filter((o) => o.id !== id),
          items: plan.items.map((i) =>
            i.objectiveId === id ? { ...i, objectiveId: null } : i
          ),
        })
      ),

    editSettings: (patch) =>
      applyToActive((plan) => touch({ ...plan, ...patch })),

    editSize: (size, points) =>
      applyToActive((plan) =>
        touch({
          ...plan,
          sizeToPoints: { ...plan.sizeToPoints, [size]: points },
        })
      ),

    renameBucket: (bucketId, name) =>
      applyToActive((plan) =>
        touch({
          ...plan,
          buckets: plan.buckets.map((b) =>
            b.id === bucketId ? { ...b, name } : b
          ),
        })
      ),

    openOverflow: (pending) => set({ pendingOverflow: pending }),
    cancelOverflow: () => set({ pendingOverflow: null }),
    confirmOverflow: (deferredItemIds) => {
      const pending = get().pendingOverflow;
      if (!pending) return;
      get().deferItems(deferredItemIds, pending.incoming.id);
      applyToActive((plan) => {
        const planBucket = plan.buckets.find((b) => b.type === "plan")!;
        const incoming: Item = {
          ...pending.incoming,
          bucketId: planBucket.id,
          position: Number.MAX_SAFE_INTEGER,
        };
        const items = reindexBucket(
          [...plan.items.filter((i) => i.id !== incoming.id), incoming],
          planBucket.id,
          incoming.objectiveId
        );
        return withItems(plan, items);
      });
      set({ pendingOverflow: null });
    },

    enterReplay: () => {
      const live = get().livePlan;
      set({ replayDraft: { ...live, items: live.items.map((i) => ({ ...i })) } });
    },
    saveReplay: () => {
      const draft = get().replayDraft;
      if (!draft) return;
      set({ livePlan: touch(draft), replayDraft: null });
    },
    discardReplay: () => set({ replayDraft: null }),

    setPresentation: (on) => set({ isPresentation: on }),

    resetToNew: () => set({ livePlan: makeNewPlan(), replayDraft: null }),
    duplicateCurrent: () => {
      const current = get().activePlan();
      const copy: Plan = {
        ...current,
        id: newId(),
        name: `${current.name} (copy)`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      set({ livePlan: copy, replayDraft: null });
    },
    importPlan: (plan) =>
      set({ livePlan: touch(plan), replayDraft: null, pendingOverflow: null }),
      };
    },
    {
      name: "capacity-plan-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ livePlan: state.livePlan }),
    }
  )
);
