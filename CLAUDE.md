# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Status

V1 is built end-to-end (F1–F11 of `spec.md`). The plan that drove the build is at `C:\Users\kyleo\.claude\plans\review-the-spec-md-and-sharded-hammock.md` — it documents the resolved spec ambiguities, which the code reflects.

`spec.md` is still the source of truth for product *intent*. Where spec and code disagree, the resolved-ambiguities section of the plan file explains why.

## Tech Stack (prescribed by spec)

- **React + Vite + TypeScript**
- **Tailwind CSS** for styling
- **dnd-kit** for drag and drop (not react-dnd — chosen for touch + a11y)
- **Zustand** for state management
- **Recharts or visx** for capacity bar visualizations
- **Lucide React** for icons
- **LocalStorage** for persistence; JSON file download/upload for sharing
- No backend, no database, no auth, single-page app

## Core Mental Model

The tool models a finite block of team capacity over a quarter or year, consumed by four categories: **features**, **tech debt**, **KTLO**, and an **unplanned reserve**. The user wins when they understand the trade-off; **there is no score**.

This is a **conversation tool, not a system of record** — built to be projected on a screen during a meeting, manipulated in real-time, and walked away from. Design choices should favor visceral trade-off clarity over planning automation.

## Architectural Anchors

- **Capacity bar is the hero.** Largest, highest-contrast element. Always visible. Live-updates as items move.
- **Overflow behavior (F5) is the heart of the tool.** When dragging an item exceeds capacity, the deferral modal must show the *objective impact* of what gets pushed out — this is the consequence framing that makes the trade visceral. Spend disproportionate effort here, especially on copy.
- **Range display, not single points.** Committed totals show as "150–260 estimated" using the size range multiplier (default 1.5). Yellow warning when upper range exceeds capacity; red only when nominal exceeds.
- **Objective lane mini-bars** show target allocation vs actual — this is the strategy-vs-reality check.
- **Replay mode (F9)** lets users manipulate a "what if" copy without modifying the real plan. Diff panel shows what changed.
- **Presentation mode (F11)** hides editing chrome for projection in stakeholder meetings.

## Data Model (see spec.md §Data Model for full schema)

- `Plan` is the top-level container (one team, one horizon).
- `Plan` holds `Objective[]`, `Item[]`, `Buckets[]`.
- `Item.size` is t-shirt (XS=2, S=5, M=8, L=13, XL=20 by default — configurable in settings).
- `Item.bucketId` determines which zone it sits in; `position` orders within a bucket.
- Default buckets: `backlog`, `plan`, `deferred`, `wont-do`.

## Suggested File Structure (from spec)

```
src/
  components/
    CapacityBar/ ObjectiveLane/ ItemCard/ Backlog/
    DeferredZone/ OverflowModal/ SettingsPanel/ ObjectivesPanel/
  store/planStore.ts          // Zustand store
  types/index.ts              // shared types
  utils/
    sizing.ts                 // t-shirt → points
    capacity.ts               // capacity calculations
    persistence.ts            // localStorage + JSON import/export
  App.tsx
  main.tsx
```

## Implementation Notes (from spec)

- **Overflow item selection** is a small subset-sum problem. For ≤50 items in plan, a greedy approach starting from lowest-priority items is sufficient — do not over-engineer.
- **Cross-lane deferral preference:** prefer to defer from objectives that are *over* their target allocation first.
- **Range math:** low = nominal / multiplier, high = nominal × multiplier.
- **Overflow visualization must be loud.** A subtle red bar is wrong; make it unmistakable.
- **Consequence tooltips on deferred items** are persistent memory of the trade-off — wording matters more than usual.
- All drag interactions must work with mouse *and* touch.
- Objective target allocations are not forced to sum to 100% — show the gap, don't constrain it.

## Out of Scope for V1

Multi-team capacity, dependency modeling, historical actuals, multi-user sync, auth, backend, AI sizing, Jira/Linear integrations. The data model should not *preclude* these but they are not built.

## Commands

- `npm run dev` — Vite dev server (default http://localhost:5173)
- `npm run build` — TypeScript build + Vite production bundle
- `npm run preview` — serve the production bundle
- `npm test` — Vitest run (one-shot)
- `npm run test:watch` — Vitest watch mode

Vite config is in `vite.config.ts`; Vitest config is in `vitest.config.ts` (split because Vitest 2.x vendors its own Vite and the dual-typing breaks `tsc -b` if combined). Tailwind v4 runs via the `@tailwindcss/vite` plugin (no PostCSS), with `@import "tailwindcss"` in `src/index.css`.
