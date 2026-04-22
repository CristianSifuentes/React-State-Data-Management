import { Suspense, startTransition, useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { fetchTodos, type Todo } from '../api/fakeServer';

function TodosTable({ category }: { category: Todo['category'] | 'all' }) {
  // useSuspenseQuery + Suspense means no manual isLoading booleans here.
  const { data } = useSuspenseQuery({
    queryKey: ['todos', category],
    queryFn: () => fetchTodos(category),
  });

  return (
    <ul className="list">
      {data.map((todo) => (
        <li key={todo.id} className="list-item">
          <span>{todo.title}</span>
          <small>
            {todo.category} · {todo.completed ? '✅ done' : '🕒 pending'}
          </small>
        </li>
      ))}
    </ul>
  );
}

export function SuspenseTodosPanel() {
  const [category, setCategory] = useState<Todo['category'] | 'all'>('all');

  return (
    <section className="card">
      <h2>1) Suspense + Server-State (TanStack Query)</h2>
      <p>
        Filters run in <code>startTransition</code>, so React can keep the current UI responsive while the next
        data snapshot is prepared.
      </p>

      <div className="row">
        {(['all', 'frontend', 'backend', 'devops'] as const).map((value) => (
          <button
            key={value}
            className={category === value ? 'active' : ''}
            onClick={() => startTransition(() => setCategory(value))}
          >
            {value}
          </button>
        ))}
      </div>

      <Suspense fallback={<div className="skeleton">Loading todos with Suspense fallback…</div>}>
        <TodosTable category={category} />
      </Suspense>
    </section>
  );
}
