import type { Plan } from "../types";
import { makeSeedPlan } from "./seed";

const KEY = "capacity-prioritizer:plan:v1";
const THEME_KEY = "capacity-prioritizer:theme:v1";

export function loadPlan(): Plan {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return makeSeedPlan();
    const parsed = JSON.parse(raw);
    if (!isValidPlan(parsed)) return makeSeedPlan();
    return parsed as Plan;
  } catch {
    return makeSeedPlan();
  }
}

export function savePlan(plan: Plan): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(plan));
  } catch {
    // ignore quota errors
  }
}

export function isValidPlan(p: unknown): p is Plan {
  if (!p || typeof p !== "object") return false;
  const o = p as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.name === "string" &&
    Array.isArray(o.objectives) &&
    Array.isArray(o.items) &&
    Array.isArray(o.buckets) &&
    typeof o.totalCapacityPoints === "number"
  );
}

export function exportPlanToFile(plan: Plan): void {
  const blob = new Blob([JSON.stringify(plan, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const safe = plan.name.replace(/[^a-z0-9]+/gi, "_");
  a.download = `${safe || "plan"}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function importPlanFromFile(file: File): Promise<Plan> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!isValidPlan(parsed)) {
          reject(new Error("File is not a valid plan"));
          return;
        }
        resolve(parsed as Plan);
      } catch (e) {
        reject(e);
      }
    };
    reader.readAsText(file);
  });
}

export function loadTheme(): "light" | "dark" {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function saveTheme(t: "light" | "dark") {
  try {
    localStorage.setItem(THEME_KEY, t);
  } catch {
    // ignore
  }
}
