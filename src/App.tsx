import { OptimisticCommentsPanel } from './components/OptimisticCommentsPanel';
import { SignalsPanel } from './components/SignalsPanel';
import { SuspenseTodosPanel } from './components/SuspenseTodosPanel';

export function App() {
  return (
    <main className="container">
      <header>
        <h1>Advanced React State & Data Management (2026)</h1>
        <p>
          A didactic project demonstrating Suspense-driven fetching, React 19 form hooks, and atomic state with
          signals.
        </p>
      </header>

      <SuspenseTodosPanel />
      <OptimisticCommentsPanel />
      <SignalsPanel />
    </main>
  );
}
