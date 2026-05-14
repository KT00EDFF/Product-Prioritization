import { useDroppable } from "@dnd-kit/core";
import type { ReactNode } from "react";

interface Props {
  zoneId: string;
  className?: string;
  children: ReactNode;
}

export function DroppableZone({ zoneId, className, children }: Props) {
  const { isOver, setNodeRef } = useDroppable({ id: zoneId });
  return (
    <div
      ref={setNodeRef}
      className={`${className ?? ""} ${isOver ? "ring-2 ring-sky-300 ring-offset-2 ring-offset-slate-50 rounded-lg" : ""}`}
    >
      {children}
    </div>
  );
}
