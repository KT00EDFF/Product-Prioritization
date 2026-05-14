import type { Item, Objective, Plan } from "../types";
import { pointsFor, rangeFor } from "./sizing";

export interface CapacitySegments {
  ktloPoints: number;
  techDebtPoints: number;
  unplannedPoints: number;
  featurePoints: number;
  totalPoints: number;
}

export function capacitySegments(plan: Plan): CapacitySegments {
  const total = plan.totalCapacityPoints;
  const ktlo = (total * plan.ktloPercent) / 100;
  const techDebt = (total * plan.techDebtPercent) / 100;
  const unplanned = (total * plan.unplannedReservePercent) / 100;
  const features = Math.max(0, total - ktlo - techDebt - unplanned);
  return {
    ktloPoints: ktlo,
    techDebtPoints: techDebt,
    unplannedPoints: unplanned,
    featurePoints: features,
    totalPoints: total,
  };
}

export function committedItems(plan: Plan): Item[] {
  const planBucket = plan.buckets.find((b) => b.type === "plan");
  if (!planBucket) return [];
  return plan.items.filter((i) => i.bucketId === planBucket.id);
}

export function committedNominalPoints(plan: Plan): number {
  return committedItems(plan).reduce((sum, i) => sum + pointsFor(i.size, plan), 0);
}

export interface CommittedRange {
  low: number;
  nominal: number;
  high: number;
  featurePoints: number;
  /** "ok" when nominal and high both within capacity; "warning" when high exceeds; "over" when nominal exceeds. */
  state: "ok" | "warning" | "over";
}

export function committedRange(plan: Plan): CommittedRange {
  const nominal = committedNominalPoints(plan);
  const { low, high } = rangeFor(nominal, plan.sizeRangeMultiplier);
  const { featurePoints } = capacitySegments(plan);
  let state: CommittedRange["state"] = "ok";
  if (nominal > featurePoints) state = "over";
  else if (high > featurePoints) state = "warning";
  return { low, nominal, high, featurePoints, state };
}

export interface LaneAllocation {
  objectiveId: string | null;
  actualPoints: number;
  /** actualPoints / featurePoints (0..1) — undefined when feature capacity is 0. */
  actualPercent: number;
  /** Objective's target as a fraction (0..1). For Uncategorized this is 0. */
  targetPercent: number;
  overAllocated: boolean;
}

export function laneAllocations(plan: Plan): LaneAllocation[] {
  const items = committedItems(plan);
  const { featurePoints } = capacitySegments(plan);
  const byObjective = new Map<string | null, number>();
  for (const item of items) {
    const prev = byObjective.get(item.objectiveId) ?? 0;
    byObjective.set(item.objectiveId, prev + pointsFor(item.size, plan));
  }
  const lanes: LaneAllocation[] = [];
  for (const objective of plan.objectives) {
    const actual = byObjective.get(objective.id) ?? 0;
    const actualPercent = featurePoints > 0 ? actual / featurePoints : 0;
    const targetPercent = objective.targetAllocationPercent / 100;
    lanes.push({
      objectiveId: objective.id,
      actualPoints: actual,
      actualPercent,
      targetPercent,
      overAllocated: actualPercent > targetPercent,
    });
  }
  if (byObjective.has(null)) {
    const actual = byObjective.get(null) ?? 0;
    const actualPercent = featurePoints > 0 ? actual / featurePoints : 0;
    lanes.push({
      objectiveId: null,
      actualPoints: actual,
      actualPercent,
      targetPercent: 0,
      overAllocated: actual > 0,
    });
  }
  return lanes;
}

export function objectiveById(plan: Plan, id: string | null): Objective | undefined {
  if (id == null) return undefined;
  return plan.objectives.find((o) => o.id === id);
}
