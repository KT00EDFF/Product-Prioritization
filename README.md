# Capacity Constraint Prioritization Tool

Drag-and-drop visualization for product leaders to run live prioritization
conversations with stakeholders. Capacity constraints are made visible and
the tool forces the question: **if we add this, what falls out?**

This is a conversation tool, not a system of record. Project it on a screen,
manipulate it in real time, walk away. State persists in the browser between
sessions, but the artifact is the conversation, not the saved file.

## Stack

- Vite + React 18 + TypeScript
- Tailwind CSS
- `@dnd-kit/core` + `@dnd-kit/sortable`
- Zustand for state
- LocalStorage for persistence; JSON file for share/import

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build
```

## Features (mapping the spec)

| | Feature | Notes |
|---|---|---|
| F1 | Capacity header | Always-visible segmented bar with KTLO / Tech debt / Unplanned / Features / Overflow |
| F2 | Range capacity | Solid nominal fill + faded high-range fill, yellow warning when range crosses capacity, red when nominal does |
| F3 | Objective lanes | One row per objective + Uncategorized; mini bar shows target vs actual allocation |
| F4 | Drag and drop | Move between Backlog / Plan / Deferred via mouse or touch; resize via size badge |
| F5 | Overflow modal | "This doesn't fit. What gives?" — pick what gets deferred, see the net effect on each objective, watch them slide out |
| F6 | Consequence tooltip | Hover deferred items to see when and why they were deferred |
| F7 | Objectives manager | Add / edit / remove objectives; targets are not constrained to sum to 100% |
| F8 | Capacity settings | Sliders for KTLO / Tech debt / Unplanned (clamped to 100%); editable size→points table |
| F9 | Replay mode | "What if?" snapshot, diff panel, save or discard |
| F10 | Import / Export | JSON download / upload, New, Duplicate |
| F11 | Presentation mode | Hides editing chrome, enlarges typography |

## Out of scope (v1)

Multi-team capacity, dependency modeling, historical actuals, multi-user sync,
auth, backend, AI sizing, Jira / Linear integrations.
