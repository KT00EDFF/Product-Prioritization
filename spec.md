Capacity Constraint Prioritization Tool - Build Specification
Purpose
A drag-and-drop visualization tool for product leaders to run live prioritization conversations with stakeholders. The tool makes capacity constraints visible and forces the question "if we add this, what falls out?" The goal is alignment through visceral trade-off, not planning automation.
This is a conversation tool, not a system of record. It is built to be projected on a screen during a meeting, manipulated in real-time, and walked away from. State persists between sessions but the artifact is the conversation, not the saved file.
Core Mental Model
The tool models a finite block of team capacity over a time period (a quarter or a year). That capacity is consumed by four categories of work: features, tech debt, KTLO, and an unplanned reserve. Items have sizes, ladder up to objectives, and either fit or don't fit. When something doesn't fit, the user sees what gets pushed out and what the consequence is for the objectives.
The user wins when they understand the trade-off. There is no score.
Tech Stack

React with Vite
TypeScript
Tailwind CSS for styling
dnd-kit for drag and drop (not react-dnd, dnd-kit handles touch and accessibility better)
Zustand for state management (lighter than Redux, sufficient for this scope)
Recharts or visx for the capacity bar visualizations
LocalStorage for persistence (no backend in v1)
Lucide React for icons

No backend. No database. Single-page app. Export and import via JSON file download/upload.
Data Model
Plan
A Plan is the top-level container. One plan represents one team's capacity over one time horizon.
Plan {
  id: string
  name: string                          // e.g. "Platform Team Q1 2026"
  horizon: "quarter" | "year"
  totalCapacityPoints: number           // user-entered, the team's velocity over the horizon
  ktloPercent: number                   // 0-100, default 20
  techDebtPercent: number               // 0-100, default 15
  unplannedReservePercent: number       // 0-100, default 10
  // remaining is feature capacity
  objectives: Objective[]
  items: Item[]
  buckets: Bucket[]                     // see below
  createdAt: timestamp
  updatedAt: timestamp
}
Objective
Objective {
  id: string
  name: string                          // e.g. "Reduce onboarding time by 30%"
  description: string
  color: string                         // hex, used for tagging items
  targetAllocationPercent: number       // 0-100, what share of feature capacity should go here
}
Item
Item {
  id: string
  title: string
  description: string
  size: "XS" | "S" | "M" | "L" | "XL"
  // size maps to points: XS=2, S=5, M=8, L=13, XL=20
  // these mappings should be configurable in settings
  sizeRangeMultiplier: number           // default 1.5, used for range display
  // so an L item shows as 13 with a range of roughly 9-20
  objectiveId: string | null            // null means uncategorized
  bucketId: string                      // which bucket it currently sits in
  position: number                      // ordering within its bucket
  status: "proposed" | "committed" | "deferred" | "wont-do"
  notes: string
}
Bucket
Buckets are the columns or zones items live in. The default buckets are:

Backlog - unprioritized pool of ideas
In Plan - the items currently committed to the horizon
Deferred - items that didn't fit, with a visual reason
Won't Do - explicitly killed

Bucket {
  id: string
  name: string
  type: "backlog" | "plan" | "deferred" | "wont-do"
  order: number
}
Required Features
F1: Capacity Header (always visible)
A persistent bar at the top of the screen showing total capacity broken into segments.
Visual layout, left to right:

KTLO segment (greyed, locked, labeled with points and percent)
Tech debt segment (slightly lighter grey, locked)
Unplanned reserve segment (diagonal hatching pattern, locked)
Feature capacity segment (this is where items live, color-coded by objective)
Overflow segment (red, only appears if items exceed feature capacity)

Each locked segment shows a tooltip on hover explaining what it is. The KTLO tooltip should say something like "Keep The Lights On: production support, bug fixes, compliance, on-call. This bucket is consumed before any feature work."
Below the bar, three small stats:

Total committed: X points of Y available
Items in plan: N
Items deferred: M

The bar must update in real time as items are dragged in or out of the In Plan bucket.
F2: Range-Based Capacity Display
The committed-points figure must show as a range, not a single number. If the user has committed items totaling 180 points nominally, the display should show "150-260 estimated" using the size range multiplier.
The capacity bar should have two visual fills:

A solid fill at the nominal total
A faded extension showing the upper range

When the upper range exceeds capacity, even if the nominal does not, show a warning state (yellow) not a failure state (red). The warning communicates "you might exceed capacity given normal variance."
Red state only triggers when the nominal total exceeds capacity.
F3: Objective Lane View
The main work area is divided into horizontal lanes, one per objective, plus an "Uncategorized" lane.
Each objective lane shows:

The objective name and description on the left
A mini capacity bar showing target allocation vs actual allocation for that objective
The items currently assigned to that objective, laid out left to right by priority

The mini capacity bar is critical. If the user said "Growth should be 40% of feature capacity" but only 15% of committed items ladder to Growth, the bar should clearly show the gap. This is the alignment-vs-strategy check.
F4: Drag and Drop Interactions
Required drag interactions:

Backlog to In Plan - drag an item card from the backlog panel into a lane. The item joins the plan, capacity bar updates, mini lane bar updates.
In Plan to In Plan (reorder) - drag within or between lanes to reprioritize or reassign objective.
In Plan to Deferred - drag an item out of the plan and into the deferred zone. Capacity frees up.
Deferred to In Plan - drag back in. If capacity is full, see F5.
Resize via dropdown on item - click the size badge on an item to change its t-shirt size, capacity updates.

All drag interactions must work with both mouse and touch. Cards should have a clear "grabbable" affordance (cursor change, slight elevation on hover).
F5: Overflow Behavior (the core insight feature)
This is the most important interaction in the tool.
When the user drags an item into In Plan and the total would exceed feature capacity:

The capacity bar shows the overflow in red.
A modal or inline panel appears titled "This doesn't fit. What gives?"
The panel shows the lowest-priority items currently in plan that, if removed, would make room. It shows the smallest set of items that would resolve the overflow.
For each candidate to defer, show the objective it laddered to and the points it represents.
The user picks which items to defer, or cancels the add.
When confirmed, the deferred items animate out of the plan into the Deferred zone with a brief slide animation. Not instant, the motion is the point.
The objective lane bars update.

Critical detail: the modal must show the objective impact of the deferral. Phrasing like:

Adding "Real-time fraud alerts" (M, 8pts, ladders to Risk Reduction) requires deferring:

"Customer self-service portal" (S, 5pts, Growth) - this leaves Growth at 12% allocation vs 30% target
"Bulk export" (XS, 2pts, Retention)

Net effect: Risk Reduction +8, Growth -5, Retention -2

This is the consequence framing that makes the trade visceral.
F6: Consequence Tooltip on Items
Hovering any item in the Deferred bucket shows a tooltip explaining when and why it was deferred. Phrasing like:

Deferred on Apr 27 to make room for "Real-time fraud alerts"
If reinstated, would require deferring 8 points of other work.

This is the persistent memory of the trade-off.
F7: Objectives Management
A side panel or settings area to:

Add, edit, remove objectives
Set target allocation percentages
Choose colors
The total allocation across objectives can exceed or fall short of 100%, the tool just shows the gap. Don't force it to sum to 100%, that's a false constraint.

F8: Capacity Settings
A settings panel to configure:

Total capacity points for the horizon
KTLO percent
Tech debt percent
Unplanned reserve percent
T-shirt size to point mappings (defaults: XS=2, S=5, M=8, L=13, XL=20)
Size range multiplier (default 1.5)

All four percent allocations should be sliders that visually push against each other so the user can see how more KTLO means less feature capacity. Show feature capacity as a derived number (the remainder), not as an editable field.
F9: Replay Mode (the uncomfortable feature)
A toggle that lets the user view a "what if" version of the plan without modifying the real plan. In replay mode:

Items can be dragged around freely
The original positions are remembered
A diff panel shows what changed: items added, items removed, objective allocations shifted
Exit replay mode with "Save changes" or "Discard"

This is the feature that lets a leader walk into a stakeholder meeting and say "let me show you what happens if we slot this in."
F10: Import and Export

Export the entire plan as a JSON file. The user downloads it.
Import a JSON file to restore a plan.
A "New plan" button to start over with defaults.
A "Duplicate plan" button to fork the current state.

LocalStorage holds the active plan automatically. JSON export is for sharing or version history.
F11: Stakeholder View Mode
A toggle for "presentation mode" that:

Hides the settings and editing affordances
Enlarges the capacity bar and objective lanes
Shows item titles in larger text
Disables drag temporarily (toggle on to interact)
Looks clean enough to project on a screen in a meeting

UI Layout
+--------------------------------------------------------------+
| [App Title]   [Plan: Platform Q1 2026 ▾]  [Replay] [Export]  |
+--------------------------------------------------------------+
| CAPACITY BAR (full width, segmented)                          |
| [KTLO 20%][TechDebt 15%][Unplanned 10%][Features ##########]  |
| Committed: 180-260 of 220 feature pts | 12 in plan | 3 def    |
+--------------------------------------------------------------+
|                                                                |
|  +----------+ +-------------------------------------------+   |
|  | BACKLOG  | | OBJECTIVE LANES                            |   |
|  |          | |                                            |   |
|  | [item]   | | Growth        [allocation bar]             |   |
|  | [item]   | | [item][item][item]                         |   |
|  | [item]   | |                                            |   |
|  | [item]   | | Retention     [allocation bar]             |   |
|  | [item]   | | [item][item]                               |   |
|  |          | |                                            |   |
|  |          | | Risk          [allocation bar]             |   |
|  |          | | [item][item][item][item]                   |   |
|  |          | |                                            |   |
|  |          | | Uncategorized [allocation bar]             |   |
|  |          | | [item]                                     |   |
|  +----------+ +-------------------------------------------+   |
|                                                                |
|  +-------------------------------------------------------+    |
|  | DEFERRED                                               |    |
|  | [item][item][item]                                     |    |
|  +-------------------------------------------------------+    |
+----------------------------------------------------------------+
Item Card Design
Each item card should display:

Title (truncated if needed, full on hover)
T-shirt size badge (clickable to change)
Objective color stripe on the left edge
A small icon if it has notes
Drag handle (or whole card draggable)

Card height should be compact, around 60-80px, so many items fit on screen. Cards expand on click to show full description and notes.
Visual Design Principles

The capacity bar is the hero. It should be the largest, highest-contrast element on the screen.
Color the feature segment of the bar by objective composition, so a glance shows allocation balance.
Use motion sparingly but meaningfully. The slide-out animation for deferred items is the only "delightful" motion. Everything else should be instant.
Default to a light theme. Add a dark mode toggle but light first.
Typography: use a clear sans-serif. Inter or system-ui is fine.

Out of Scope for V1
Explicitly not building these in v1, but the data model should not preclude adding them later:

Multi-team or multi-skill capacity (just one bucket of points)
Dependency modeling between items
Historical actuals comparison
Multi-user collaboration or real-time sync
Auth or accounts
A backend
AI-assisted prioritization or sizing suggestions
Integration with Jira, Linear, GitHub, etc.

Acceptance Criteria
The build is done when a user can:

Configure a plan with capacity, allocations, and objectives in under 2 minutes.
Drop a dozen items into the backlog and drag them into objective lanes.
Watch the capacity bar fill as items are added.
Trigger an overflow by adding too much, see the deferral modal, pick what falls out, and watch items animate to the Deferred zone.
See the objective allocation bars update in real time.
Enter replay mode, manipulate the plan, and exit without saving.
Export the plan as JSON and re-import it.
Show the screen to a stakeholder in presentation mode without exposing the editing chrome.

File Structure Suggestion
src/
  components/
    CapacityBar/
    ObjectiveLane/
    ItemCard/
    Backlog/
    DeferredZone/
    OverflowModal/
    SettingsPanel/
    ObjectivesPanel/
  store/
    planStore.ts          // Zustand store
  types/
    index.ts              // shared types
  utils/
    sizing.ts             // t-shirt to points conversion
    capacity.ts           // capacity calculations
    persistence.ts        // localStorage and JSON export/import
  App.tsx
  main.tsx
Build Order Recommendation
Suggested order for Claude Code to implement, each step independently testable:

Set up Vite + React + TypeScript + Tailwind + dnd-kit + Zustand. Confirm hello world.
Build the data model and Zustand store with seed data. No UI yet, just verify state works.
Build the static capacity bar with hardcoded values. Verify segments render correctly.
Build the item card component as a static element.
Build the backlog panel and objective lanes as static layouts with seed items.
Wire up drag and drop between backlog, lanes, and deferred zone. No overflow logic yet.
Wire up the capacity bar to live state. Verify it updates on drag.
Build objective lane mini-bars with target vs actual.
Build the overflow modal and the deferral picker logic. This is the heart of the tool.
Add the settings panel for capacity and percentages.
Add the objectives management panel.
Add range display on the capacity bar.
Add localStorage persistence.
Add JSON import and export.
Add replay mode with diff panel.
Add presentation mode toggle.
Polish: animations, tooltips, hover states, keyboard accessibility.

Notes for the Implementer

The overflow modal logic needs to find the smallest set of items that, if removed, frees enough capacity. This is a small subset-sum problem. For practical sizes (up to ~50 items in plan) a simple greedy approach starting from the lowest-priority items is fine. Don't over-engineer it.
"Lowest-priority" within a lane is determined by position. Across lanes, prefer to defer from objectives that are over their target allocation first. That's a nice touch that reinforces strategic alignment.
Range calculation: nominal points × (1 / multiplier) for low end, nominal × multiplier for high end. So an 8-point item with multiplier 1.5 ranges 5.3-12.
Make the capacity bar's overflow visualization unmistakable. A small red bar segment is too subtle. Make it loud.
The "consequence tooltip" copy on items in the Deferred bucket is what makes this tool stick in stakeholder memory. Spend disproportionate effort on the wording.