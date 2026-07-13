# React State & Data Management (2026)

A focused React 19 + TypeScript reference project that draws a hard line between **server state** (TanStack Query) and **client/UI state** (Preact Signals), and shows the modern React primitives — `Suspense`, `useActionState`, `useOptimistic`, `startTransition` — that make that split ergonomic.

![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=061620)
![TanStack Query](https://img.shields.io/badge/TanStack%20Query-5.90-FF4154?logo=reactquery&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7.1-646CFF?logo=vite&logoColor=white)
![License](https://img.shields.io/badge/License-Apache%202.0-blue)

## Table of Contents

- [Overview](#overview)
- [Mental Model](#mental-model)
- [Repository Structure](#repository-structure)
- [Core Concepts / Deep Dive](#core-concepts--deep-dive)
  - [Server state with `useSuspenseQuery`](#1-server-state-with-usesuspensequery)
  - [Optimistic writes with `useActionState` + `useOptimistic`](#2-optimistic-writes-with-useactionstate--useoptimistic)
  - [Atomic client state with Signals](#3-atomic-client-state-with-signals)
  - [The simulated backend](#4-the-simulated-backend)
- [Getting Started](#getting-started)
- [Learning Exercises](#learning-exercises)
- [Further Reading / Related Repos](#further-reading--related-repos)

## Overview

Most "state management" confusion in React apps comes from treating **server-owned data** (fetched, cached, revalidated, potentially stale) the same way as **client-owned data** (ephemeral UI, form input, feature toggles). This repository is a small, didactic Vite + React 19 app that keeps those two worlds explicitly separate and demonstrates the 2026-era idioms for each:

| Concern | Owner | Pattern used here | Where |
|---|---|---|---|
| Fetching & caching todos | Server state | `useSuspenseQuery` + `Suspense` | `src/components/SuspenseTodosPanel.tsx` |
| Filtering without janky loading spinners | Server state | `startTransition` around the query key change | `src/components/SuspenseTodosPanel.tsx` |
| Submitting a comment with pending/error handling | Client-driven mutation | `useActionState` | `src/components/OptimisticCommentsPanel.tsx` |
| Instant UI feedback before the mutation resolves | Client state | `useOptimistic` | `src/components/OptimisticCommentsPanel.tsx` |
| High-frequency, granular UI values (sliders, selects) | Client state | Preact Signals (`@preact/signals-react`) | `src/state/signals.ts`, `src/components/SignalsPanel.tsx` |

There is no Redux/Context reducer in this codebase by design — server state is delegated entirely to TanStack Query's cache, and the remaining client state is modeled as fine-grained reactive atoms (signals) instead of one large store, so updates only re-render the components that actually read the changed value.

## Mental Model

```mermaid
flowchart TB
    subgraph ServerState["Server State — TanStack Query"]
        direction TB
        QK1["queryKey: ['todos', category]"] --> Fetch1["fetchTodos(category)\nsrc/api/fakeServer.ts"]
        QK2["queryKey: ['comments']"] --> Fetch2["fetchComments()"]
        Fetch1 --> Cache[("QueryClient cache\nstaleTime: 3s, retry: 1")]
        Fetch2 --> Cache
        Cache --> Suspend["useSuspenseQuery\nsuspends render until resolved"]
        Mutation["createComment(text)"] --> Invalidate["queryClient.invalidateQueries\n(['comments'])"]
        Invalidate --> Cache
    end

    subgraph ClientState["Client / UI State"]
        direction TB
        Local["Local component state\nuseState(category)"]
        Optimistic["useOptimistic\npredicted comment queue"]
        ActionState["useActionState\nsubmitAction / pending / error"]
        Signals["Signals (global atoms)\nactiveUsers, errorRate, deployRegion"]
        Computed["computed()\nhealthScore (derived, no useEffect)"]
        Signals --> Computed
    end

    Local -- "startTransition" --> QK1
    ActionState -- "on submit" --> Optimistic
    ActionState -- "on submit" --> Mutation
    Optimistic -. "instant UI, reconciled by refetch" .-> UI["Rendered UI"]
    Suspend --> UI
    Computed --> UI
    Signals --> UI

    style ServerState fill:#0b3d91,color:#fff,stroke:#0b3d91
    style ClientState fill:#7a2ea1,color:#fff,stroke:#7a2ea1
```

**Reading the diagram:** anything under *Server State* flows through the `QueryClient` cache — it is fetched, cached, invalidated, and re-fetched, never mutated directly by a component. Anything under *Client State* lives only in the browser tab and is either plain component state (`useState`), form/mutation lifecycle state (`useActionState`), predicted state (`useOptimistic`), or globally-shared atomic state (Signals) that bypasses Context re-render fan-out entirely.

## Repository Structure

```text
src/
├── api/
│   └── fakeServer.ts              # Simulated backend: latency, filtering, 20% mutation failure rate
├── components/
│   ├── SuspenseTodosPanel.tsx     # useSuspenseQuery + Suspense + startTransition
│   ├── OptimisticCommentsPanel.tsx# useActionState + useOptimistic + query invalidation
│   └── SignalsPanel.tsx           # Reads/writes Preact signals directly in JSX
├── state/
│   └── signals.ts                 # Global signal atoms + a computed() derivation
├── App.tsx                        # Composition root: renders the three panels
├── main.tsx                       # QueryClientProvider + StrictMode bootstrap
└── styles.css
```

## Core Concepts / Deep Dive

### 1. Server state with `useSuspenseQuery`

`src/components/SuspenseTodosPanel.tsx` fetches todos by category directly through TanStack Query's suspense-enabled hook, which removes the need for manual `isLoading` booleans:

```tsx
function TodosTable({ category }: { category: Todo['category'] | 'all' }) {
  const { data } = useSuspenseQuery({
    queryKey: ['todos', category],
    queryFn: () => fetchTodos(category),
  });
  // data is guaranteed defined here — the component suspends until it is.
  ...
}
```

The category filter buttons wrap the state update in `startTransition`, so switching categories doesn't yank the current list off screen while the next query key resolves — React keeps showing the previous UI and marks the update as non-urgent:

```tsx
onClick={() => startTransition(() => setCategory(value))}
```

The `<Suspense fallback={...}>` boundary around `<TodosTable />` is what actually catches the suspended promise and renders the skeleton — the query hook and the boundary are two separate, composable pieces.

### 2. Optimistic writes with `useActionState` + `useOptimistic`

`src/components/OptimisticCommentsPanel.tsx` combines three React 19 primitives to get a fully declarative mutation flow with zero manual `isSubmitting` state:

```tsx
const [optimisticComments, addOptimisticComment] = useOptimistic<string[], string>(
  [], (current, incoming) => [incoming, ...current],
);

const [result, submitAction, isPending] = useActionState<ActionResult, FormData>(
  async (_prev, formData) => {
    const text = String(formData.get('comment') ?? '').trim();
    if (!text) return { error: 'Comment cannot be empty.' };

    addOptimisticComment(text);         // instant UI update

    try {
      await createComment(text);        // may fail ~20% of the time (see fakeServer.ts)
      await queryClient.invalidateQueries({ queryKey: ['comments'] });
      return { error: null };
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'Unknown server error.' };
    }
  },
  { error: null },
);
```

The `<form action={submitAction}>` wiring means React handles pending state, prevents double submission, and the optimistic entry is automatically reconciled the moment the invalidated query refetches canonical data — there is no manual rollback code because the source of truth (the query cache) simply overwrites the prediction.

### 3. Atomic client state with Signals

`src/state/signals.ts` defines writable signals and one `computed()` derivation from `@preact/signals-react`:

```ts
export const activeUsers = signal(124);
export const errorRate = signal(0.015);
export const deployRegion = signal<'us-east' | 'eu-west' | 'ap-south'>('us-east');

export const healthScore = computed(() => {
  const userScore = Math.min(activeUsers.value / 150, 1) * 60;
  const reliabilityScore = Math.max((0.03 - errorRate.value) / 0.03, 0) * 40;
  return Math.round(userScore + reliabilityScore);
});
```

`SignalsPanel` reads these signals directly in JSX (`{activeUsers}`, `{healthScore}`) — no `useState`/`useEffect`/selector plumbing is needed, and because signals track fine-grained subscriptions, only the JSX expressions that actually read a changed signal re-render, not the whole component subtree. This is a useful contrast to Context-based global state, where any provider value change re-renders every consumer.

### 4. The simulated backend

`src/api/fakeServer.ts` is an in-memory fake used to make the async behaviors observable:

- `fetchTodos` adds a 900ms delay and filters by `category`.
- `createComment` adds a 1.1s delay and **randomly fails 20% of the time**, specifically so you can watch the optimistic-then-reconciled flow handle a real error path.
- `fetchComments` powers the `CommentsList` suspense boundary in the comments panel.

`src/main.tsx` configures the shared `QueryClient` with `staleTime: 3_000` and `retry: 1` — short enough that refetch behavior is easy to observe while iterating locally.

## Getting Started

```bash
npm install
npm run dev        # vite dev server
```

Type-check and build:

```bash
npm run typecheck  # tsc --noEmit
npm run build      # tsc -b && vite build
npm run preview    # preview the production build
```

## Learning Exercises

1. Add a second mutation action for toggling todo completion with optimistic UI, mirroring the comments flow.
2. Wrap each `Suspense` block in an error boundary and compare the UX to the current unhandled-rejection behavior.
3. Replace `fakeServer.ts` with a real API and tune `staleTime`/`gcTime` per query key.
4. Make the selected category part of the URL (`useSearchParams`) so query keys become shareable/bookmarkable.

## Further Reading / Related Repos

Part of a series of focused React 19 / TypeScript reference repositories by [Cristian Sifuentes](https://github.com/CristianSifuentes):

- [Architectural-Server-Side-Paradigms](https://github.com/CristianSifuentes/Architectural-Server-Side-Paradigms) — React Server Components, streaming, edge, SSE
- [React-Essential-2026-Skills](https://github.com/CristianSifuentes/React-Essential-2026-Skills) — TypeScript boundaries + performance perception
- [React-Advanced-Patterns-Performance](https://github.com/CristianSifuentes/React-Advanced-Patterns-Performance)
- [ACHooks](https://github.com/CristianSifuentes/ACHooks)
- [CRUP](https://github.com/CristianSifuentes/CRUP)
- [POptimizationCodeSplitting-](https://github.com/CristianSifuentes/POptimizationCodeSplitting-)
- [RCP](https://github.com/CristianSifuentes/RCP)
- [ILGState-](https://github.com/CristianSifuentes/ILGState-)
- [ATypeScript](https://github.com/CristianSifuentes/ATypeScript)
- [SAPatterns](https://github.com/CristianSifuentes/SAPatterns)
- [tsconfig_](https://github.com/CristianSifuentes/tsconfig_)
- [rxt-mastery_](https://github.com/CristianSifuentes/rxt-mastery_)
- [agentReact-](https://github.com/CristianSifuentes/agentReact-)
- [_ReactHooks](https://github.com/CristianSifuentes/_ReactHooks)
- [_PropDrillingReact](https://github.com/CristianSifuentes/_PropDrillingReact)
- [ReactAdvancedConceptsStudio_](https://github.com/CristianSifuentes/ReactAdvancedConceptsStudio_)

## License

Apache License 2.0 — see [LICENSE](./LICENSE).
