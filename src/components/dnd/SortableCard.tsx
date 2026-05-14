import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Item, Plan } from "../../types";
import { ItemCard } from "../ItemCard/ItemCard";
import { usePlanStore } from "../../store/planStore";
import { useUiStore } from "../../store/uiStore";

interface Props {
  item: Item;
  plan: Plan;
}

export function SortableCard({ item, plan }: Props) {
  const isPresentation = usePlanStore((s) => s.isPresentation);
  const isInteracting = useUiStore((s) => s.isInteracting);
  const frozen = isPresentation && !isInteracting;

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id, disabled: frozen });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    cursor: frozen ? "default" : "grab",
    touchAction: "none",
  };

  return (
    <div ref={setNodeRef} style={style} {...(frozen ? {} : attributes)} {...(frozen ? {} : listeners)}>
      <ItemCard item={item} plan={plan} compact editable={!frozen} />
    </div>
  );
}
