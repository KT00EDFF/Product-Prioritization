import type { Plan, Size } from "../types";

export const DEFAULT_SIZE_POINTS: Record<Size, number> = {
  XS: 2,
  S: 5,
  M: 8,
  L: 13,
  XL: 20,
};

export const SIZE_ORDER: Size[] = ["XS", "S", "M", "L", "XL"];

export function pointsFor(size: Size, mapping: Record<Size, number>): number {
  return mapping[size] ?? DEFAULT_SIZE_POINTS[size];
}

export function rangeFor(
  points: number,
  multiplier: number,
): { low: number; high: number } {
  const m = multiplier <= 0 ? 1 : multiplier;
  return {
    low: Math.round((points / m) * 10) / 10,
    high: Math.round(points * m * 10) / 10,
  };
}

export function itemPoints(
  item: { size: Size },
  plan: Pick<Plan, "sizePoints">,
): number {
  return pointsFor(item.size, plan.sizePoints);
}
