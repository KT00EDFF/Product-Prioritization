# Capacity

A drag-and-drop visualization tool for product leaders to run live prioritization conversations with stakeholders. Makes capacity constraints visible and forces the question: *if we add this, what falls out?*

This is a **conversation tool, not a system of record**. Built to be projected on a screen during a meeting, manipulated in real-time, and walked away from. State persists in LocalStorage between sessions, but the artifact is the conversation, not the saved file.

## What it does

The tool models a finite block of team capacity over a quarter or year. That capacity is consumed by four categories of work: features, tech debt, KTLO, and an unplanned reserve. Items have t-shirt sizes, ladder up to objectives, and either fit or don't fit.

When something doesn't fit, the user sees what gets pushed out and what the consequence is for the objectives. The user wins when they understand the trade-off. There is no score.

### Core features

- **Capacity bar** — segmented header showing KTLO / tech debt / unplanned reserve / feature capacity, colored by objective composition. Updates live as items move.
- **Range display** — committed points show as a range (e.g., 150–270) using a configurable size multiplier. Yellow warning when the upper range exceeds capacity; red only when nominal exceeds.
- **Objective lanes** — main work area split horizontally by objective. Each lane shows a mini allocation bar (target vs actual) so you can see "Growth should be 40% but is actually 15%" at a glance.
- **Overflow modal** — when a drop would exceed capacity, a modal proposes the smallest set of items to defer, prioritizing over-allocated lanes first, lowest-priority items within each. Shows the net effect per objective.
- **Consequence tooltips** — hover any deferred item to see when it was deferred, what displaced it, and what reinstating it would cost.
- **Replay mode** — manipulate a what-if copy of the plan without touching the saved version. Diff bar shows added / removed / reassigned counts and per-objective deltas.
- **Presentation mode** — hides editing chrome, locks drag (with an "Interact" sub-toggle to re-enable). Clean enough to project.
- **Persistence** — LocalStorage holds the active plan. Export to JSON for sharing or version history; import to restore.

## Tech stack

Vite 6, React 18, TypeScript 5, Tailwind v4 (via `@tailwindcss/vite`), dnd-kit (core + sortable), Zustand 5 with persist middleware, Lucide React icons. Vitest + jsdom + Testing Library for utilities. No backend, no auth, no database.

## Running it

```sh
npm install
npm run dev          # http://localhost:5173
npm test             # 19 unit tests covering sizing, capacity, and overflow math
npm run build        # tsc -b && vite build
npm run preview      # serve the production bundle
```

## Project layout

```
src/
  components/
    CapacityBar/      Backlog/          ObjectiveLane/
    ItemCard/         DeferredZone/     OverflowModal/
    SettingsPanel/    ObjectivesPanel/  ReplayBar/
    Header.tsx        dnd/              (SortableCard, DroppableZone, zones)
  store/
    planStore.ts      Zustand store + persist middleware
    uiStore.ts        UI-only flags (panels, presentation interact toggle)
    seedPlan.ts       starter data
  types/index.ts      Plan, Objective, Item, Bucket, TShirtSize
  utils/
    sizing.ts         t-shirt → points + range math
    capacity.ts       segment math, lane allocations
    overflow.ts       deferral picker (over-allocated-first greedy)
    ids.ts            crypto.randomUUID wrapper
  test/               sizing.test.ts, capacity.test.ts, overflow.test.ts
```

## Origin

Built from a spec (`spec.md` in this repo) using Claude Code. The spec drove the design; a few resolved ambiguities (dropping the redundant `Item.status`, adding `deferredAt`/`displacedBy`, storing size mappings on the plan rather than the item, fixing a typo in the range-math example) are encoded in the code. The architectural and product intent in `spec.md` is the source of truth.

## What's intentionally not here

Multi-team capacity, dependency modeling, historical actuals, multi-user collaboration, auth, a backend, AI-assisted sizing, integrations with Jira / Linear / GitHub. The data model doesn't preclude these, but v1 doesn't build them.

## License

MIT
