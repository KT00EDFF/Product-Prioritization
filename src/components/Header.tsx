import { useState } from "react";
import {
  Download,
  ListChecks,
  MousePointer,
  Play,
  Plus,
  Settings as SettingsIcon,
  Square,
  Upload,
  Copy,
} from "lucide-react";
import { usePlanStore } from "../store/planStore";
import { useUiStore } from "../store/uiStore";

export function Header() {
  const plan = usePlanStore((s) => s.activePlan());
  const setPlanName = usePlanStore((s) => s.setPlanName);
  const isReplay = usePlanStore((s) => s.isReplay());
  const enterReplay = usePlanStore((s) => s.enterReplay);
  const saveReplay = usePlanStore((s) => s.saveReplay);
  const discardReplay = usePlanStore((s) => s.discardReplay);
  const isPresentation = usePlanStore((s) => s.isPresentation);
  const setPresentation = usePlanStore((s) => s.setPresentation);

  const setShowSettings = useUiStore((s) => s.setShowSettings);
  const setShowObjectives = useUiStore((s) => s.setShowObjectives);
  const isInteracting = useUiStore((s) => s.isInteracting);
  const setInteracting = useUiStore((s) => s.setInteracting);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(plan.name);

  return (
    <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-2">
      <h1 className="text-base font-semibold text-slate-900">Capacity</h1>
      <span className="text-slate-300">/</span>
      {editing ? (
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            setPlanName(draft.trim() || plan.name);
            setEditing(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") {
              setDraft(plan.name);
              setEditing(false);
            }
          }}
          className="w-64 rounded border border-slate-300 px-2 py-0.5 text-sm focus:border-sky-400 focus:outline-none"
        />
      ) : (
        <button
          onClick={() => {
            setDraft(plan.name);
            setEditing(true);
          }}
          className="rounded px-1.5 py-0.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          title="Click to rename"
        >
          {plan.name}
        </button>
      )}
      {isReplay && (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-800">
          Replay
        </span>
      )}
      <div className="ml-auto flex items-center gap-1">
        {isPresentation ? (
          <>
            <HeaderButton
              icon={<MousePointer size={14} />}
              label={isInteracting ? "Lock" : "Interact"}
              onClick={() => setInteracting(!isInteracting)}
              primary={isInteracting}
            />
            <HeaderButton
              icon={<Square size={14} />}
              label="Exit present"
              onClick={() => {
                setPresentation(false);
                setInteracting(false);
              }}
            />
          </>
        ) : (
          <>
            {isReplay ? (
              <>
                <HeaderButton
                  icon={<Square size={14} />}
                  label="Discard replay"
                  onClick={discardReplay}
                />
                <HeaderButton
                  icon={<Plus size={14} />}
                  label="Save changes"
                  onClick={saveReplay}
                  primary
                />
              </>
            ) : (
              <HeaderButton
                icon={<Play size={14} />}
                label="Replay"
                onClick={enterReplay}
              />
            )}
            <HeaderButton
              icon={<ListChecks size={14} />}
              label="Objectives"
              onClick={() => setShowObjectives(true)}
            />
            <HeaderButton
              icon={<SettingsIcon size={14} />}
              label="Settings"
              onClick={() => setShowSettings(true)}
            />
            <span className="mx-1 h-4 w-px bg-slate-200" aria-hidden />
            <HeaderButton
              icon={<Download size={14} />}
              label="Export"
              onClick={() => exportPlan(plan)}
            />
            <HeaderButton
              icon={<Upload size={14} />}
              label="Import"
              onClick={importPlan}
            />
            <HeaderButton
              icon={<Plus size={14} />}
              label="New"
              onClick={() => {
                if (confirm("Replace the current plan with a new empty one?")) {
                  usePlanStore.getState().resetToNew();
                }
              }}
            />
            <HeaderButton
              icon={<Copy size={14} />}
              label="Duplicate"
              onClick={() => usePlanStore.getState().duplicateCurrent()}
            />
            <span className="mx-1 h-4 w-px bg-slate-200" aria-hidden />
            <HeaderButton
              icon={<Square size={14} />}
              label="Present"
              onClick={() => setPresentation(true)}
            />
          </>
        )}
      </div>
    </header>
  );
}

function HeaderButton({
  icon,
  label,
  disabled,
  onClick,
  primary,
}: {
  icon: React.ReactNode;
  label: string;
  disabled?: boolean;
  onClick?: () => void;
  primary?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium ${
        primary
          ? "bg-slate-900 text-white hover:bg-slate-800"
          : "text-slate-700 hover:bg-slate-100"
      } disabled:cursor-not-allowed disabled:opacity-50`}
    >
      {icon}
      {label}
    </button>
  );
}

function exportPlan(plan: unknown) {
  const data = JSON.stringify(plan, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const name = (plan as { name?: string }).name ?? "plan";
  a.download = `${name.replace(/\s+/g, "-").toLowerCase()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function importPlan() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "application/json";
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.items)) {
        alert("That file doesn't look like an exported plan.");
        return;
      }
      usePlanStore.getState().importPlan(parsed);
    } catch (err) {
      alert(`Could not import: ${(err as Error).message}`);
    }
  };
  input.click();
}
