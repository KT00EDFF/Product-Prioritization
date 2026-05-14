import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Header } from "./components/Header";
import { CapacityBar } from "./components/CapacityBar/CapacityBar";
import { CapacityStats } from "./components/CapacityBar/CapacityStats";
import { Backlog } from "./components/Backlog/Backlog";
import { ObjectiveLane } from "./components/ObjectiveLane/ObjectiveLane";
import { DeferredZone } from "./components/DeferredZone/DeferredZone";
import { ItemCard } from "./components/ItemCard/ItemCard";
import { OverflowModal } from "./components/OverflowModal/OverflowModal";
import { SettingsPanel } from "./components/SettingsPanel/SettingsPanel";
import { ObjectivesPanel } from "./components/ObjectivesPanel/ObjectivesPanel";
import { ReplayBar } from "./components/ReplayBar/ReplayBar";
import { useUiStore } from "./store/uiStore";
import { decodeZone, zoneToBucketAndObjective } from "./components/dnd/zones";
import { usePlanStore } from "./store/planStore";
import { laneAllocations } from "./utils/capacity";
import { findDeferralCandidates } from "./utils/overflow";
import { pointsFor } from "./utils/sizing";
import type { Item } from "./types";

export default function App() {
  const plan = usePlanStore((s) => s.activePlan());
  const moveItem = usePlanStore((s) => s.moveItem);
  const openOverflow = usePlanStore((s) => s.openOverflow);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const grouped = useMemo(() => {
    const backlog: Item[] = [];
    const planItems: Item[] = [];
    const deferred: Item[] = [];
    for (const item of plan.items) {
      if (item.bucketId === "backlog") backlog.push(item);
      else if (item.bucketId === "plan") planItems.push(item);
      else if (item.bucketId === "deferred") deferred.push(item);
    }
    return { backlog, planItems, deferred };
  }, [plan]);

  const lanes = useMemo(() => laneAllocations(plan), [plan]);
  const laneByObjective = new Map(lanes.map((l) => [l.objectiveId, l]));
  const uncategorized = grouped.planItems.filter((i) => i.objectiveId === null);

  const activeItem = activeItemId
    ? plan.items.find((i) => i.id === activeItemId) ?? null
    : null;

  function handleDragStart(event: DragStartEvent) {
    setActiveItemId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveItemId(null);
    const { active, over } = event;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    const activeItem = plan.items.find((i) => i.id === activeId);
    if (!activeItem) return;

    let toBucketId: string;
    let toObjectiveId: string | null;
    let toPosition: number;

    const overZone = decodeZone(overId);
    if (overZone) {
      const dest = zoneToBucketAndObjective(overZone);
      toBucketId = dest.bucketId;
      toObjectiveId = dest.objectiveId;
      const peers = plan.items.filter(
        (i) =>
          i.id !== activeId &&
          i.bucketId === toBucketId &&
          i.objectiveId === toObjectiveId
      );
      toPosition = peers.length;
    } else {
      const overItem = plan.items.find((i) => i.id === overId);
      if (!overItem) return;
      toBucketId = overItem.bucketId;
      toObjectiveId = overItem.objectiveId;
      const peers = plan.items
        .filter(
          (i) =>
            i.id !== activeId &&
            i.bucketId === toBucketId &&
            i.objectiveId === toObjectiveId
        )
        .sort((a, b) => a.position - b.position);
      toPosition = peers.findIndex((p) => p.id === overItem.id);
      if (toPosition < 0) toPosition = peers.length;
    }

    if (
      activeItem.bucketId === toBucketId &&
      activeItem.objectiveId === toObjectiveId &&
      activeItem.position === toPosition
    ) {
      return;
    }

    const movingIntoPlan =
      toBucketId === "plan" && activeItem.bucketId !== "plan";
    if (movingIntoPlan) {
      const incomingPoints = pointsFor(activeItem.size, plan);
      const result = findDeferralCandidates(plan, incomingPoints);
      if (result.neededPoints > 0) {
        openOverflow({
          incoming: { ...activeItem, bucketId: "plan", objectiveId: toObjectiveId },
          candidates: result.items,
          neededPoints: result.neededPoints,
        });
        return;
      }
    }

    moveItem(activeId, toBucketId, toObjectiveId, toPosition);
  }

  const isPresentation = usePlanStore((s) => s.isPresentation);

  return (
    <div
      className={`flex min-h-screen flex-col bg-slate-50 text-slate-900 ${
        isPresentation ? "text-base [&_h2]:text-lg [&_h3]:text-base" : ""
      }`}
    >
      <Header />
      <div className="border-b border-slate-200 bg-white px-4 py-3">
        <CapacityBar plan={plan} />
        <CapacityStats plan={plan} />
      </div>
      <ReplayBar />
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveItemId(null)}
      >
        <main className="flex flex-1 gap-3 p-4">
          <Backlog plan={plan} items={grouped.backlog} />
          <div className="flex flex-1 flex-col gap-3 min-w-0">
            <div className="flex flex-col gap-2">
              {plan.objectives.map((objective) => {
                const lane = laneByObjective.get(objective.id);
                const items = grouped.planItems.filter(
                  (i) => i.objectiveId === objective.id
                );
                return (
                  <ObjectiveLane
                    key={objective.id}
                    plan={plan}
                    objective={objective}
                    items={items}
                    actualPercent={lane?.actualPercent ?? 0}
                    targetPercent={lane?.targetPercent ?? 0}
                  />
                );
              })}
              <ObjectiveLane
                plan={plan}
                objective={null}
                items={uncategorized}
                actualPercent={laneByObjective.get(null)?.actualPercent ?? 0}
                targetPercent={0}
              />
            </div>
            <DeferredZone plan={plan} items={grouped.deferred} />
          </div>
        </main>
        <DragOverlay>
          {activeItem ? (
            <div className="w-56 cursor-grabbing">
              <ItemCard item={activeItem} plan={plan} compact />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      <OverflowModal />
      <SettingsPanelMount />
      <ObjectivesPanelMount />
    </div>
  );
}

function SettingsPanelMount() {
  const open = useUiStore((s) => s.showSettings);
  const setOpen = useUiStore((s) => s.setShowSettings);
  return <SettingsPanel open={open} onClose={() => setOpen(false)} />;
}

function ObjectivesPanelMount() {
  const open = useUiStore((s) => s.showObjectives);
  const setOpen = useUiStore((s) => s.setShowObjectives);
  return <ObjectivesPanel open={open} onClose={() => setOpen(false)} />;
}
