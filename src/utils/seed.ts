import type { Plan } from "../types";
import { DEFAULT_SIZE_POINTS } from "./sizing";

const id = (() => {
  let n = 0;
  return (prefix: string) => `${prefix}_${Date.now().toString(36)}_${(n++).toString(36)}`;
})();

export function newPlanId(): string {
  return id("plan");
}

export function newId(prefix = "x"): string {
  return id(prefix);
}

export function makeSeedPlan(): Plan {
  const now = Date.now();

  const buckets = [
    { id: "b_backlog", name: "Backlog", type: "backlog" as const, order: 0 },
    { id: "b_plan", name: "In Plan", type: "plan" as const, order: 1 },
    { id: "b_deferred", name: "Deferred", type: "deferred" as const, order: 2 },
    { id: "b_wontdo", name: "Won't Do", type: "wont-do" as const, order: 3 },
  ];

  const objectives = [
    {
      id: "o_growth",
      name: "Growth",
      description: "Acquire and activate new customers",
      color: "#10b981", // emerald-500
      targetAllocationPercent: 40,
    },
    {
      id: "o_retention",
      name: "Retention",
      description: "Reduce churn, deepen engagement",
      color: "#3b82f6", // blue-500
      targetAllocationPercent: 30,
    },
    {
      id: "o_risk",
      name: "Risk Reduction",
      description: "Compliance, fraud, security posture",
      color: "#f59e0b", // amber-500
      targetAllocationPercent: 20,
    },
  ];

  const items = [
    // In plan
    mk("Onboarding redesign v2", "L", "o_growth", "b_plan", 0, "committed"),
    mk("Trial-to-paid email sequence", "M", "o_growth", "b_plan", 1, "committed"),
    mk("Self-serve checkout improvements", "S", "o_growth", "b_plan", 2, "committed"),
    mk("Churn risk dashboard", "M", "o_retention", "b_plan", 3, "committed"),
    mk("Bulk export", "XS", "o_retention", "b_plan", 4, "committed"),
    mk("SOC 2 evidence automation", "M", "o_risk", "b_plan", 5, "committed"),
    mk("MFA hardening", "S", "o_risk", "b_plan", 6, "committed"),

    // Backlog
    mk("Real-time fraud alerts", "M", "o_risk", "b_backlog", 0, "proposed"),
    mk("Customer self-service portal", "L", "o_growth", "b_backlog", 1, "proposed"),
    mk("In-app NPS survey", "XS", "o_retention", "b_backlog", 2, "proposed"),
    mk("Referral program", "M", "o_growth", "b_backlog", 3, "proposed"),
    mk("Workspace SSO", "L", "o_risk", "b_backlog", 4, "proposed"),
    mk("Search relevance tuning", "S", null, "b_backlog", 5, "proposed"),
    mk("Mobile push notifications", "M", "o_retention", "b_backlog", 6, "proposed"),
  ];

  return {
    id: newPlanId(),
    name: "Platform Team Q1 2026",
    horizon: "quarter",
    totalCapacityPoints: 220,
    ktloPercent: 20,
    techDebtPercent: 15,
    unplannedReservePercent: 10,
    sizePoints: { ...DEFAULT_SIZE_POINTS },
    sizeRangeMultiplier: 1.5,
    objectives,
    items,
    buckets,
    createdAt: now,
    updatedAt: now,
  };
}

function mk(
  title: string,
  size: "XS" | "S" | "M" | "L" | "XL",
  objectiveId: string | null,
  bucketId: string,
  position: number,
  status: "proposed" | "committed" | "deferred" | "wont-do",
) {
  return {
    id: newId("i"),
    title,
    description: "",
    size,
    objectiveId,
    bucketId,
    position,
    status,
    notes: "",
  };
}
