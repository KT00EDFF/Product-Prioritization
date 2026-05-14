import {
  DEFAULT_RANGE_MULTIPLIER,
  DEFAULT_SIZE_TO_POINTS,
  type Bucket,
  type Item,
  type Objective,
  type Plan,
} from "../types";
import { newId } from "../utils/ids";

const DEFAULT_BUCKETS: Bucket[] = [
  { id: "backlog", name: "Backlog", type: "backlog", order: 0 },
  { id: "plan", name: "In Plan", type: "plan", order: 1 },
  { id: "deferred", name: "Deferred", type: "deferred", order: 2 },
  { id: "wont-do", name: "Won't Do", type: "wont-do", order: 3 },
];

export function newPlan(name = "Untitled Plan"): Plan {
  const now = Date.now();
  return {
    id: newId(),
    name,
    horizon: "quarter",
    totalCapacityPoints: 300,
    ktloPercent: 20,
    techDebtPercent: 15,
    unplannedReservePercent: 10,
    sizeToPoints: { ...DEFAULT_SIZE_TO_POINTS },
    sizeRangeMultiplier: DEFAULT_RANGE_MULTIPLIER,
    objectives: [],
    items: [],
    buckets: DEFAULT_BUCKETS.map((b) => ({ ...b })),
    createdAt: now,
    updatedAt: now,
  };
}

export function seedPlan(): Plan {
  const plan = newPlan("Platform Team Q1 2026");
  const growth: Objective = {
    id: newId(),
    name: "Growth",
    description: "Acquire and activate new customers",
    color: "#10b981",
    targetAllocationPercent: 40,
  };
  const retention: Objective = {
    id: newId(),
    name: "Retention",
    description: "Reduce churn and improve engagement",
    color: "#3b82f6",
    targetAllocationPercent: 25,
  };
  const risk: Objective = {
    id: newId(),
    name: "Risk Reduction",
    description: "Compliance, fraud, security",
    color: "#ef4444",
    targetAllocationPercent: 20,
  };
  const efficiency: Objective = {
    id: newId(),
    name: "Efficiency",
    description: "Internal tooling and developer experience",
    color: "#a855f7",
    targetAllocationPercent: 15,
  };
  plan.objectives = [growth, retention, risk, efficiency];

  const make = (
    title: string,
    size: Item["size"],
    objectiveId: string | null,
    bucketId: string,
    position: number,
    description = ""
  ): Item => ({
    id: newId(),
    title,
    description,
    size,
    objectiveId,
    bucketId,
    position,
    notes: "",
  });

  plan.items = [
    make("Onboarding redesign", "L", growth.id, "plan", 0),
    make("Referral program", "M", growth.id, "plan", 1),
    make("In-app upsell prompts", "S", growth.id, "plan", 2),
    make("Lifecycle email overhaul", "M", retention.id, "plan", 0),
    make("Cancellation save flow", "S", retention.id, "plan", 1),
    make("Real-time fraud alerts", "L", risk.id, "plan", 0),
    make("SOC2 evidence automation", "M", risk.id, "plan", 1),
    make("CI pipeline speedup", "M", efficiency.id, "plan", 0),

    make("Customer self-service portal", "L", growth.id, "backlog", 0),
    make("Mobile push notifications", "M", retention.id, "backlog", 1),
    make("Bulk export", "XS", retention.id, "backlog", 2),
    make("Audit log v2", "M", risk.id, "backlog", 3),
    make("Internal admin dashboard", "S", efficiency.id, "backlog", 4),
    make("Feature flag service", "L", null, "backlog", 5),
    make("Webhook delivery retries", "S", null, "backlog", 6),
  ];

  return plan;
}
