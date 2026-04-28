import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";

import Header from "./components/Header";
import CapacityBar from "./components/CapacityBar/CapacityBar";
import Backlog from "./components/Backlog/Backlog";
import ObjectiveLane from "./components/ObjectiveLane/ObjectiveLane";
import DeferredZone from "./components/DeferredZone/DeferredZone";
import OverflowModal from "./components/OverflowModal/OverflowModal";
import SettingsPanel from "./components/SettingsPanel/SettingsPanel";
import ObjectivesPanel from "./components/ObjectivesPanel/ObjectivesPanel";
import ReplayDiff from "./components/ReplayDiff/ReplayDiff";
import ItemDetailDrawer from "./components/ItemDetailDrawer";
import ItemCard from "./components/ItemCard/ItemCard";

import { usePlanStore } from "./store/planStore";
import {
  itemsInBucket,
  objectiveTotals,
  planBucketId,
} from "./utils/capacity";
import type { Item } from "./types";
import { UNCATEGORIZED } from "./types";

export default function App() {
  const plan = usePlanStore((s) => s.plan);
  const moveItem = usePlanStore((s) => s.moveItem);
  const presentationMode = usePlanStore((s) => s.presentationMode);
  const recentlyDeferredIds = usePlanStore((s) => s.ui.recentlyDeferredIds);
  const clearRecentlyDeferred = usePlanStore((s) => s.clearRecentlyDeferred);
  const overflowOpen = usePlanStore((s) => s.ui.overflowModal !== null);
  const replayActive = usePlanStore((s) => s.replaySnapshot !== null);

  const [activeItem, setActiveItem] = useState<Item | null>(null);

  const totals = useMemo(() => objectiveTotals(plan), [plan]);
  const planBucket = planBucketId(plan);
  const inPlan = useMemo(() => itemsInBucket(plan, planBucket), [plan, planBucket]);

  const dragDisabled = presentationMode;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Clear recentlyDeferred class after the slide animation finishes
  useEffect(() => {
    if (recentlyDeferredIds.length === 0) return;
    const t = setTimeout(() => clearRecentlyDeferred(), 450);
    return () => clearTimeout(t);
  }, [recentlyDeferredIds, clearRecentlyDeferred]);

  function handleDragStart(e: DragStartEvent) {
    const id = e.active.id as string;
    const item = plan.items.find((i) => i.id === id);
    setActiveItem(item ?? null);
  }

  function handleDragEnd(e: DragEndEvent) {
    setActiveItem(null);
    const { active, over } = e;
    if (!over) return;
    const activeId = active.id as string;
    const overId = over.id as string;
    const item = plan.items.find((i) => i.id === activeId);
    if (!item) return;

    // Resolve the target bucket / objective / position from the drop target.
    const overData = over.data.current as
      | {
          type?: string;
          bucketId?: string;
          objectiveId?: string | null;
          bucketType?: string;
        }
      | undefined;

    let toBucketId: string | undefined;
    let toObjectiveId: string | null | undefined;
    let toPosition: number;

    if (overData?.type === "lane" || overData?.type === "bucket") {
      toBucketId = overData.bucketId!;
      toObjectiveId =
        overData.type === "lane"
          ? (overData.objectiveId as string | null)
          : item.objectiveId;
      const destItems = plan.items
        .filter((i) => i.bucketId === toBucketId && i.id !== activeId)
        .filter((i) =>
          overData.type === "lane"
            ? (i.objectiveId ?? null) === (toObjectiveId ?? null)
            : true,
        )
        .sort((a, b) => a.position - b.position);
      toPosition = destItems.length;
    } else {
      // Dropped on another item — insert next to it
      const overItem = plan.items.find((i) => i.id === overId);
      if (!overItem) return;
      toBucketId = overItem.bucketId;
      toObjectiveId = overItem.objectiveId;
      const destItems = plan.items
        .filter((i) => i.bucketId === toBucketId && i.id !== activeId)
        .sort((a, b) => a.position - b.position);
      const idx = destItems.findIndex((i) => i.id === overItem.id);
      toPosition = idx >= 0 ? idx : destItems.length;
    }

    if (!toBucketId) return;

    // No-op if landing in the same place
    if (
      toBucketId === item.bucketId &&
      (toObjectiveId === undefined || toObjectiveId === item.objectiveId) &&
      toPosition === item.position
    ) {
      return;
    }

    moveItem({
      itemId: activeId,
      toBucketId,
      toObjectiveId: toObjectiveId === undefined ? null : toObjectiveId,
      toPosition,
    });
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div
        className={`flex h-full flex-col bg-slate-50 dark:bg-slate-950 ${
          presentationMode ? "presentation" : ""
        }`}
      >
        <Header />

        <main className="flex flex-1 min-h-0 flex-col gap-4 p-4">
          <CapacityBar />

          {replayActive && <ReplayDiff />}

          <div className="grid flex-1 min-h-0 gap-4 lg:grid-cols-[320px_1fr]">
            <div className="presentation-hide min-h-0">
              <Backlog dragDisabled={dragDisabled} />
            </div>

            <div className="flex min-h-0 flex-col gap-3 overflow-y-auto pr-1">
              {plan.objectives.map((obj) => (
                <ObjectiveLane
                  key={obj.id}
                  laneId={obj.id}
                  bucketId={planBucket}
                  name={obj.name}
                  description={obj.description}
                  color={obj.color}
                  items={inPlan.filter((i) => i.objectiveId === obj.id)}
                  actualPercent={totals[obj.id]?.percentOfFeature ?? 0}
                  targetPercent={obj.targetAllocationPercent}
                  recentlyDeferredIds={recentlyDeferredIds}
                  dragDisabled={dragDisabled}
                />
              ))}
              <ObjectiveLane
                laneId={UNCATEGORIZED}
                bucketId={planBucket}
                name="Uncategorized"
                description="No strategic objective assigned."
                color="#94a3b8"
                items={inPlan.filter((i) => i.objectiveId == null)}
                actualPercent={totals[UNCATEGORIZED]?.percentOfFeature ?? 0}
                targetPercent={0}
                recentlyDeferredIds={recentlyDeferredIds}
                dragDisabled={dragDisabled}
              />
            </div>
          </div>

          <DeferredZone dragDisabled={dragDisabled} />
        </main>

        {overflowOpen && <OverflowModal />}
        <SettingsPanel />
        <ObjectivesPanel />
        <ItemDetailDrawer />
      </div>

      <DragOverlay dropAnimation={null}>
        {activeItem ? (
          <div className="w-[280px] rotate-1">
            <ItemCard item={activeItem} dragDisabled />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
