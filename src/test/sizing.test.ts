import { describe, expect, it } from "vitest";
import { pointsFor, rangeFor, rangeForSize } from "../utils/sizing";
import { seedPlan } from "../store/seedPlan";

describe("rangeFor", () => {
  it("computes low/nominal/high using the multiplier", () => {
    const r = rangeFor(8, 1.5);
    expect(r.nominal).toBe(8);
    expect(r.high).toBe(12);
    expect(r.low).toBeCloseTo(5.333, 3);
  });

  it("collapses to a single value when multiplier is 1", () => {
    const r = rangeFor(10, 1);
    expect(r).toEqual({ low: 10, nominal: 10, high: 10 });
  });

  it("treats multiplier < 1 as no range", () => {
    const r = rangeFor(10, 0.5);
    expect(r).toEqual({ low: 10, nominal: 10, high: 10 });
  });
});

describe("pointsFor", () => {
  it("returns the plan's size mapping", () => {
    const plan = seedPlan();
    expect(pointsFor("XS", plan)).toBe(2);
    expect(pointsFor("XL", plan)).toBe(20);
  });

  it("reflects edited mappings", () => {
    const plan = seedPlan();
    plan.sizeToPoints.M = 10;
    expect(pointsFor("M", plan)).toBe(10);
  });
});

describe("rangeForSize", () => {
  it("uses the plan multiplier", () => {
    const plan = seedPlan();
    plan.sizeRangeMultiplier = 2;
    const r = rangeForSize("S", plan);
    expect(r.nominal).toBe(5);
    expect(r.high).toBe(10);
    expect(r.low).toBe(2.5);
  });
});
