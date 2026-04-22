# Advanced React State & Data Management (2026)

A didactic React 19 + TypeScript project focused on modern state and data patterns:

- **Suspense for declarative data fetching** (no manual loading booleans with `useEffect`).
- **`useActionState` + `useOptimistic`** for modern form flows and instant UI feedback.
- **Signals + TanStack Query** to replace monolithic client-state usage for most apps.

---

## Table of Contents

1. [Why this project exists](#why-this-project-exists)
2. [Architecture overview](#architecture-overview)
3. [Concept map](#concept-map)
4. [Project structure](#project-structure)
5. [Getting started](#getting-started)
6. [Deep dive: Suspense + server-state](#deep-dive-suspense--server-state)
7. [Deep dive: useActionState + useOptimistic](#deep-dive-useactionstate--useoptimistic)
8. [Deep dive: Signals (atomic state)](#deep-dive-signals-atomic-state)
9. [Learning exercises](#learning-exercises)

---

## Why this project exists

By 2026, React applications increasingly use:

- **Server-state libraries** (TanStack Query) for API/cache synchronization.
- **Suspense-driven asynchronous UI** for declarative loading transitions.
- **React 19 form hooks** to simplify async submit logic.
- **Atomic state** (Signals/Jotai/Zustand style) for local reactive state slices.

This demo shows all of these working together in one cohesive UI.

## Architecture overview

- **TanStack Query** handles server-state cache and refetching.
- **Suspense boundaries** show fallbacks while queries suspend rendering.
- **`startTransition`** keeps UI responsive during async category switches.
- **`useActionState`** centralizes submit state + errors.
- **`useOptimistic`** shows predicted UI before mutation confirmation.
- **Signals** power granular state updates without global reducers.

## Concept map

| Problem | 2026 Pattern | Implementation in this repo |
|---|---|---|
| API fetching and caching | TanStack Query + Suspense | `useSuspenseQuery` in `SuspenseTodosPanel` |
| Loading states | Declarative fallback UIs | `<Suspense fallback={...}>` wrappers |
| Form submit with pending/error | `useActionState` | `OptimisticCommentsPanel` form action |
| Instant feedback before server response | `useOptimistic` | Optimistic queue in comments panel |
| High-frequency local state changes | Signals (atomic state) | `src/state/signals.ts` + `SignalsPanel` |

## Project structure

```txt
src/
  api/fakeServer.ts               # Simulated latency + mutation failures
  components/
    SuspenseTodosPanel.tsx        # Suspense + startTransition + Query
    OptimisticCommentsPanel.tsx   # useActionState + useOptimistic
    SignalsPanel.tsx              # Atomic state updates with signals
  state/signals.ts                # Reactive atoms + computed state
  App.tsx
  main.tsx
```

## Getting started

```bash
npm install
npm run dev
```

Build + type-check:

```bash
npm run build
```

## Deep dive: Suspense + server-state

`SuspenseTodosPanel` uses `useSuspenseQuery` so rendering pauses until data is ready. The loading state is managed by the nearest `<Suspense fallback=...>` boundary.

Category changes are wrapped in `startTransition` to keep interactions smooth while new data is fetched.

## Deep dive: useActionState + useOptimistic

`OptimisticCommentsPanel` submits a form using `action={submitAction}` where `submitAction` comes from `useActionState`.

Before awaiting server confirmation, we call `addOptimisticComment(text)` from `useOptimistic` so the UI updates instantly.

- Success: query invalidates and fetches canonical server data.
- Failure: error message appears and optimistic entries naturally reconcile after refetch.

## Deep dive: Signals (atomic state)

Signals in `src/state/signals.ts` are globally accessible reactive atoms.

- `activeUsers`, `errorRate`, and `deployRegion` are writable signals.
- `healthScore` is computed from those values.

Any component reading those signals updates when the specific signal changes, reducing unnecessary re-renders.

## Learning exercises

1. Add a second mutation action for toggling todo completion with optimistic UI.
2. Add an error boundary around each Suspense block and compare UX.
3. Replace fake server with a real API and configure `gcTime`/`staleTime` per query.
4. Add URL-based state for selected category and make query keys URL-aware.
