export type TShirtSize = "XS" | "S" | "M" | "L" | "XL";

export type BucketType = "backlog" | "plan" | "deferred" | "wont-do";

export type Horizon = "quarter" | "year";

export interface Bucket {
  id: string;
  name: string;
  type: BucketType;
  order: number;
}

export interface Objective {
  id: string;
  name: string;
  description: string;
  color: string;
  targetAllocationPercent: number;
}

export interface Item {
  id: string;
  title: string;
  description: string;
  size: TShirtSize;
  objectiveId: string | null;
  bucketId: string;
  position: number;
  notes: string;
  deferredAt?: number;
  displacedBy?: string;
}

export interface Plan {
  id: string;
  name: string;
  horizon: Horizon;
  totalCapacityPoints: number;
  ktloPercent: number;
  techDebtPercent: number;
  unplannedReservePercent: number;
  sizeToPoints: Record<TShirtSize, number>;
  sizeRangeMultiplier: number;
  objectives: Objective[];
  items: Item[];
  buckets: Bucket[];
  createdAt: number;
  updatedAt: number;
}

export const DEFAULT_SIZE_TO_POINTS: Record<TShirtSize, number> = {
  XS: 2,
  S: 5,
  M: 8,
  L: 13,
  XL: 20,
};

export const DEFAULT_RANGE_MULTIPLIER = 1.5;

export const SIZE_ORDER: readonly TShirtSize[] = ["XS", "S", "M", "L", "XL"];
