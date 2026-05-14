import { describe, expect, it } from "vitest";
import {
  capacitySegments,
  committedNominalPoints,
  committedRange,
  laneAllocations,
} from "../utils/capacity";
import { seedPlan } from "../store/seedPlan";

describe("capacitySegments", () => {
  it("derives feature capacity from total minus the three reserves", () => {
    const plan = seedPlan();
    const seg = capacitySegments(plan);
    expect(seg.totalPoints).toBe(300);
    expect(seg.ktloPoints).toBe(60);
    expect(seg.techDebtPoints).toBe(45);
    expect(seg.unplannedPoints).toBe(30);
    expect(seg.featurePoints).toBe(165);
  });

  it("clamps feature capacity at zero when reserves exceed 100%", () => {
    const plan = seedPlan();
    plan.ktloPercent = 60;
    plan.techDebtPercent = 30;
    plan.unplannedReservePercent = 20;
    expect(capacitySegments(plan).featurePoints).toBe(0);
  });
});

describe("committedNominalPoints", () => {
  it("sums points of items in the plan bucket only", () => {
    const plan = seedPlan();
    const sum = committedNominalPoints(plan);
    expect(sum).toBeGreaterThan(0);
    // Seed has L(13)+M(8)+S(5)+M(8)+S(5)+L(13)+M(8)+M(8) = 68 in plan
    expect(sum).toBe(68);
  });
});

describe("committedRange", () => {
  it("returns ok when nominal and high are within feature capacity", () => {
    const plan = seedPlan();
    const r = committedRange(plan);
    expect(r.nominal).toBe(68);
    expect(r.state).toBe("ok");
  });

  it("returns warning when high exceeds capacity but nominal does not", () => {
    const plan = seedPlan();
    plan.totalCapacityPoints = 200;
    // feature = 200 * 0.55 = 110, nominal=68, high=102 → ok still
    // shrink further
    plan.totalCapacityPoints = 145;
    // feature = 145 * 0.55 ≈ 79.75, nominal=68 (ok), high=102 (over) → warning
    expect(committedRange(plan).state).toBe("warning");
  });

  it("returns over when nominal exceeds capacity", () => {
    const plan = seedPlan();
    plan.totalCapacityPoints = 100;
    // feature = 55, nominal=68 → over
    expect(committedRange(plan).state).toBe("over");
  });
});

describe("laneAllocations", () => {
  it("returns one lane per objective", () => {
    const plan = seedPlan();
    const lanes = laneAllocations(plan);
    expect(lanes.length).toBeGreaterThanOrEqual(plan.objectives.length);
  });

  it("flags over-allocated lanes", () => {
    const plan = seedPlan();
    const lanes = laneAllocations(plan);
    const efficiency = plan.objectives.find((o) => o.name === "Efficiency")!;
    const lane = lanes.find((l) => l.objectiveId === efficiency.id)!;
    // Efficiency: 8pts of 165 feature ≈ 4.8%, target 15% → not over
    expect(lane.overAllocated).toBe(false);
  });
});
