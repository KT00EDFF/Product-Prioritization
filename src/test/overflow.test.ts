import { describe, expect, it } from "vitest";
import { findDeferralCandidates } from "../utils/overflow";
import { seedPlan } from "../store/seedPlan";
import { pointsFor } from "../utils/sizing";

describe("findDeferralCandidates", () => {
  it("returns no candidates when the incoming item fits", () => {
    const plan = seedPlan();
    // feature capacity 165, committed 68 → headroom 97
    const result = findDeferralCandidates(plan, 8);
    expect(result.items).toEqual([]);
    expect(result.neededPoints).toBe(0);
  });

  it("picks the smallest set that frees enough points", () => {
    const plan = seedPlan();
    // shrink capacity so headroom is tight
    plan.totalCapacityPoints = 130;
    // feature = 71.5, committed = 68 → headroom 3.5
    // incoming 13 → needed 9.5
    const result = findDeferralCandidates(plan, 13);
    expect(result.neededPoints).toBeCloseTo(9.5);
    expect(result.freedPoints).toBeGreaterThanOrEqual(result.neededPoints);
  });

  it("prefers items from over-allocated lanes first", () => {
    const plan = seedPlan();
    // Inflate Growth lane: keep seed, but tighten capacity and ensure
    // Growth becomes over-allocated relative to its target.
    plan.totalCapacityPoints = 100; // feature = 55
    // Growth committed: 13+8+5 = 26 / 55 = 47% vs target 40% → over
    // Risk committed: 13+8 = 21 / 55 = 38% vs target 20% → also over
    // We need to defer 13 (already over by 68-55=13)
    const result = findDeferralCandidates(plan, 0);
    // currentNominal 68 > featurePoints 55 → needed = -55+68 = 13 when incoming=0
    expect(result.neededPoints).toBe(13);

    const growth = plan.objectives.find((o) => o.name === "Growth")!;
    const risk = plan.objectives.find((o) => o.name === "Risk Reduction")!;
    const overObjectiveIds = new Set([growth.id, risk.id]);
    for (const item of result.items) {
      expect(overObjectiveIds.has(item.objectiveId!)).toBe(true);
    }
  });

  it("picks lowest-priority within a lane first", () => {
    const plan = seedPlan();
    plan.totalCapacityPoints = 100; // force overflow
    const result = findDeferralCandidates(plan, 0);
    expect(result.items.length).toBeGreaterThan(0);
    // No picked item should have a smaller position than another committed item
    // in the same lane that wasn't picked (within picked set).
    const pickedIds = new Set(result.items.map((i) => i.id));
    for (const item of result.items) {
      const sameLane = plan.items.filter(
        (other) =>
          other.bucketId === "plan" &&
          other.objectiveId === item.objectiveId &&
          !pickedIds.has(other.id)
      );
      for (const other of sameLane) {
        expect(item.position).toBeGreaterThanOrEqual(other.position);
      }
    }
  });

  it("stops once enough points are freed (no over-picking)", () => {
    const plan = seedPlan();
    plan.totalCapacityPoints = 130; // headroom 3.5
    const result = findDeferralCandidates(plan, 5); // need 1.5
    expect(result.items.length).toBeGreaterThan(0);
    // Removing the last picked item should drop us below needed
    const withoutLast = result.items
      .slice(0, -1)
      .reduce((sum, i) => sum + pointsFor(i.size, plan), 0);
    expect(withoutLast).toBeLessThan(result.neededPoints);
  });
});
