export type ZoneKey =
  | { kind: "backlog" }
  | { kind: "plan"; objectiveId: string | null }
  | { kind: "deferred" };

export function encodeZone(zone: ZoneKey): string {
  if (zone.kind === "backlog") return "zone:backlog";
  if (zone.kind === "deferred") return "zone:deferred";
  return `zone:plan:${zone.objectiveId ?? "uncategorized"}`;
}

export function decodeZone(id: string): ZoneKey | null {
  if (!id.startsWith("zone:")) return null;
  const parts = id.split(":");
  if (parts[1] === "backlog") return { kind: "backlog" };
  if (parts[1] === "deferred") return { kind: "deferred" };
  if (parts[1] === "plan") {
    const obj = parts[2] === "uncategorized" ? null : parts[2];
    return { kind: "plan", objectiveId: obj };
  }
  return null;
}

export function zoneToBucketAndObjective(zone: ZoneKey): {
  bucketId: string;
  objectiveId: string | null;
} {
  if (zone.kind === "backlog") return { bucketId: "backlog", objectiveId: null };
  if (zone.kind === "deferred") return { bucketId: "deferred", objectiveId: null };
  return { bucketId: "plan", objectiveId: zone.objectiveId };
}
