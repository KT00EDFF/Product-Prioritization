import type { Plan, TShirtSize } from "../types";

export function pointsFor(size: TShirtSize, plan: Plan): number {
  return plan.sizeToPoints[size];
}

export interface PointRange {
  low: number;
  nominal: number;
  high: number;
}

export function rangeFor(nominal: number, multiplier: number): PointRange {
  if (multiplier <= 1) {
    return { low: nominal, nominal, high: nominal };
  }
  return {
    low: nominal / multiplier,
    nominal,
    high: nominal * multiplier,
  };
}

export function rangeForSize(size: TShirtSize, plan: Plan): PointRange {
  return rangeFor(plan.sizeToPoints[size], plan.sizeRangeMultiplier);
}
