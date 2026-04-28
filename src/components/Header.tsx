import { useRef } from "react";
import {
  Copy,
  Download,
  Edit2,
  FilePlus,
  Moon,
  Play,
  Settings,
  Sun,
  Target,
  Tv,
  Upload,
} from "lucide-react";
import { usePlanStore } from "../store/planStore";

export default function Header() {
  const planName = usePlanStore((s) => s.plan.name);
  const replayActive = usePlanStore((s) => s.replaySnapshot !== null);
  const presentationMode = usePlanStore((s) => s.presentationMode);
  const theme = usePlanStore((s) => s.ui.theme);

  const renamePlan = usePlanStore((s) => s.renamePlan);
  const enterReplay = usePlanStore((s) => s.enterReplay);
  const togglePresentation = usePlanStore((s) => s.togglePresentation);
  const openSettings = usePlanStore((s) => s.openSettings);
  const openObjectives = usePlanStore((s) => s.openObjectives);
  const exportPlan = usePlanStore((s) => s.exportPlan);
  const importPlan = usePlanStore((s) => s.importPlan);
  const newPlan = usePlanStore((s) => s.newPlan);
  const duplicatePlan = usePlanStore((s) => s.duplicatePlan);
  const setTheme = usePlanStore((s) => s.setTheme);

  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3">
      <div className="flex items-center gap-2">
        <span
          className="inline-block h-6 w-1.5 rounded-full bg-slate-800 dark:bg-slate-200"
          aria-hidden="true"
        />
        <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Capacity Prioritizer
        </h1>
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-2">
        <input
          value={planName}
          onChange={(e) => renamePlan(e.target.value)}
          aria-label="Plan name"
          className="presentation-large min-w-0 max-w-xs rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-slate-200 dark:hover:border-slate-700 focus:border-slate-300 dark:focus:border-slate-600 focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {!presentationMode && (
          <>
            <button
              type="button"
              onClick={openObjectives}
              className="presentation-hide inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Manage objectives"
            >
              <Target size={14} /> Objectives
            </button>
            <button
              type="button"
              onClick={openSettings}
              className="presentation-hide inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Capacity settings"
            >
              <Settings size={14} /> Settings
            </button>
            <span
              aria-hidden="true"
              className="presentation-hide mx-1 h-5 w-px bg-slate-200 dark:bg-slate-700"
            />
            <button
              type="button"
              onClick={enterReplay}
              disabled={replayActive}
              className="presentation-hide inline-flex items-center gap-1 rounded-md border border-purple-200 px-2.5 py-1.5 text-sm font-medium text-purple-700 hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-purple-800 dark:text-purple-300 dark:hover:bg-purple-900/30"
              title="Enter replay (what-if) mode"
            >
              <Play size={14} /> Replay
            </button>
            <span
              aria-hidden="true"
              className="presentation-hide mx-1 h-5 w-px bg-slate-200 dark:bg-slate-700"
            />
            <button
              type="button"
              onClick={() => {
                if (confirm("Start a new plan? Current plan will be cleared.")) {
                  newPlan();
                }
              }}
              className="presentation-hide inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="New empty plan"
            >
              <FilePlus size={14} /> New
            </button>
            <button
              type="button"
              onClick={duplicatePlan}
              className="presentation-hide inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Duplicate plan"
            >
              <Copy size={14} /> Duplicate
            </button>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="presentation-hide inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Import plan from JSON"
            >
              <Upload size={14} /> Import
            </button>
            <input
              ref={fileInput}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  await importPlan(file);
                } catch (err) {
                  alert(
                    `Import failed: ${err instanceof Error ? err.message : String(err)}`,
                  );
                }
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={exportPlan}
              className="presentation-hide inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Export plan as JSON"
            >
              <Download size={14} /> Export
            </button>
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="presentation-hide inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </>
        )}
        <button
          type="button"
          onClick={togglePresentation}
          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-sm font-medium ${
            presentationMode
              ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200"
              : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          }`}
          title="Toggle presentation mode"
        >
          {presentationMode ? <Edit2 size={14} /> : <Tv size={14} />}
          {presentationMode ? "Edit" : "Present"}
        </button>
      </div>
    </header>
  );
}
