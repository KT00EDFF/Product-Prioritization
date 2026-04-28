export type Size = "XS" | "S" | "M" | "L" | "XL";

export type ItemStatus = "proposed" | "committed" | "deferred" | "wont-do";

export type BucketType = "backlog" | "plan" | "deferred" | "wont-do";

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
  size: Size;
  objectiveId: string | null;
  bucketId: string;
  position: number;
  status: ItemStatus;
  notes: string;
}

export interface Plan {
  id: string;
  name: string;
  horizon: "quarter" | "year";
  totalCapacityPoints: number;
  ktloPercent: number;
  techDebtPercent: number;
  unplannedReservePercent: number;
  sizePoints: Record<Size, number>;
  sizeRangeMultiplier: number;
  objectives: Objective[];
  items: Item[];
  buckets: Bucket[];
  createdAt: number;
  updatedAt: number;
}

export const UNCATEGORIZED = "__uncategorized__";
