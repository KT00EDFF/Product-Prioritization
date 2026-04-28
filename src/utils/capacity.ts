import type { Item, Plan } from "../types";
import { UNCATEGORIZED } from "../types";
import { itemPoints, rangeFor } from "./sizing";

export interface LockedSegments {
  ktlo: number;
  techDebt: number;
  unplanned: number;
  featureCapacity: number;
}

export function lockedPoints(plan: Plan): LockedSegments {
  const total = plan.totalCapacityPoints;
  const ktlo = (total * plan.ktloPercent) / 100;
  const techDebt = (total * plan.techDebtPercent) / 100;
  const unplanned = (total * plan.unplannedReservePercent) / 100;
  const featureCapacity = Math.max(0, total - ktlo - techDebt - unplanned);
  return { ktlo, techDebt, unplanned, featureCapacity };
}

export function planBucketId(plan: Plan): string {
  const b = plan.buckets.find((b) => b.type === "plan");
  if (!b) throw new Error("Plan bucket missing");
  return b.id;
}

export function backlogBucketId(plan: Plan): string {
  const b = plan.buckets.find((b) => b.type === "backlog");
  if (!b) throw new Error("Backlog bucket missing");
  return b.id;
}

export function deferredBucketId(plan: Plan): string {
  const b = plan.buckets.find((b) => b.type === "deferred");
  if (!b) throw new Error("Deferred bucket missing");
  return b.id;
}

export function wontDoBucketId(plan: Plan): string {
  const b = plan.buckets.find((b) => b.type === "wont-do");
  if (!b) throw new Error("Wont-do bucket missing");
  return b.id;
}

export function itemsInBucket(plan: Plan, bucketId: string): Item[] {
  return plan.items
    .filter((i) => i.bucketId === bucketId)
    .sort((a, b) => a.position - b.position);
}

export function itemsInPlan(plan: Plan): Item[] {
  return itemsInBucket(plan, planBucketId(plan));
}

export interface CommittedTotals {
  nominal: number;
  low: number;
  high: number;
}

export function committedTotals(plan: Plan): CommittedTotals {
  const items = itemsInPlan(plan);
  const nominal = items.reduce((s, it) => s + itemPoints(it, plan), 0);
  const range = rangeFor(nominal, plan.sizeRangeMultiplier);
  return { nominal, low: range.low, high: range.high };
}

export interface ObjectiveTotal {
  objectiveId: string;
  nominal: number;
  percentOfFeature: number;
  targetPercent: number;
  isOverTarget: boolean;
}

export function objectiveTotals(plan: Plan): Record<string, ObjectiveTotal> {
  const { featureCapacity } = lockedPoints(plan);
  const items = itemsInPlan(plan);

  const map: Record<string, ObjectiveTotal> = {};
  for (const obj of plan.objectives) {
    map[obj.id] = {
      objectiveId: obj.id,
      nominal: 0,
      percentOfFeature: 0,
      targetPercent: obj.targetAllocationPercent,
      isOverTarget: false,
    };
  }
  map[UNCATEGORIZED] = {
    objectiveId: UNCATEGORIZED,
    nominal: 0,
    percentOfFeature: 0,
    targetPercent: 0,
    isOverTarget: false,
  };

  for (const it of items) {
    const key = it.objectiveId ?? UNCATEGORIZED;
    if (!map[key]) {
      map[key] = {
        objectiveId: key,
        nominal: 0,
        percentOfFeature: 0,
        targetPercent: 0,
        isOverTarget: false,
      };
    }
    map[key].nominal += itemPoints(it, plan);
  }

  for (const key of Object.keys(map)) {
    const t = map[key];
    t.percentOfFeature =
      featureCapacity > 0 ? (t.nominal / featureCapacity) * 100 : 0;
    t.isOverTarget = t.percentOfFeature > t.targetPercent + 0.0001;
  }
  return map;
}

/**
 * Greedy deferral picker. Returns the smallest set of items currently in plan
 * that, if removed, would free up >= `pointsNeeded`. Prefers items in
 * over-allocated objectives, then lowest-priority within their lane.
 */
export function findDeferralCandidates(
  plan: Plan,
  pointsNeeded: number,
  excludeItemId?: string,
): Item[] {
  if (pointsNeeded <= 0) return [];
  const totals = objectiveTotals(plan);
  const inPlan = itemsInPlan(plan).filter((i) => i.id !== excludeItemId);

  const sorted = [...inPlan].sort((a, b) => {
    const aOver = totals[a.objectiveId ?? UNCATEGORIZED]?.isOverTarget
      ? 0
      : 1;
    const bOver = totals[b.objectiveId ?? UNCATEGORIZED]?.isOverTarget
      ? 0
      : 1;
    if (aOver !== bOver) return aOver - bOver;
    // Lowest priority first = highest position number first
    return b.position - a.position;
  });

  const picks: Item[] = [];
  let freed = 0;
  for (const it of sorted) {
    if (freed >= pointsNeeded) break;
    picks.push(it);
    freed += itemPoints(it, plan);
  }
  return picks;
}

export function objectiveColor(plan: Plan, objectiveId: string | null): string {
  if (!objectiveId) return "#94a3b8"; // slate-400 for uncategorized
  return plan.objectives.find((o) => o.id === objectiveId)?.color ?? "#94a3b8";
}

export function objectiveName(plan: Plan, objectiveId: string | null): string {
  if (!objectiveId) return "Uncategorized";
  return plan.objectives.find((o) => o.id === objectiveId)?.name ?? "—";
}
