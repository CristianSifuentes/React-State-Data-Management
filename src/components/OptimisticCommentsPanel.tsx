import { Suspense, useActionState, useOptimistic } from 'react';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { createComment, fetchComments } from '../api/fakeServer';

type ActionResult = {
  error: string | null;
};

function CommentsList() {
  const { data } = useSuspenseQuery({
    queryKey: ['comments'],
    queryFn: fetchComments,
  });

  return (
    <ul className="list">
      {data.map((comment) => (
        <li key={comment.id} className="list-item">
          <span>{comment.text}</span>
          <small>{new Date(comment.createdAt).toLocaleTimeString()}</small>
        </li>
      ))}
    </ul>
  );
}

export function OptimisticCommentsPanel() {
  const queryClient = useQueryClient();

  const [optimisticComments, addOptimisticComment] = useOptimistic<string[], string>([], (current, incoming) => [
    incoming,
    ...current,
  ]);

  // useActionState wraps async form logic and gives us pending/error plumbing declaratively.
  const [result, submitAction, isPending] = useActionState<ActionResult, FormData>(
    async (_previousState, formData) => {
      const text = String(formData.get('comment') ?? '').trim();
      if (!text) return { error: 'Comment cannot be empty.' };

      addOptimisticComment(text);

      try {
        await createComment(text);
        await queryClient.invalidateQueries({ queryKey: ['comments'] });
        return { error: null };
      } catch (error) {
        return { error: error instanceof Error ? error.message : 'Unknown server error.' };
      }
    },
    { error: null },
  );

  return (
    <section className="card">
      <h2>2) useActionState + useOptimistic</h2>
      <p>
        Submit comments and watch instant optimistic updates. Failed requests show errors and rely on query
        refetch to reconcile.
      </p>

      <form action={submitAction} className="column">
        <textarea name="comment" placeholder="Write a comment about modern React data patterns…" rows={3} />
        <button type="submit" disabled={isPending}>
          {isPending ? 'Submitting…' : 'Send comment'}
        </button>
      </form>

      {result.error && <p className="error">{result.error}</p>}

      {optimisticComments.length > 0 && (
        <div className="optimistic-box">
          <strong>Optimistic queue (client-predicted):</strong>
          <ul>
            {optimisticComments.map((text, index) => (
              <li key={`${text}-${index}`}>{text} (pending sync)</li>
            ))}
          </ul>
        </div>
      )}

      <Suspense fallback={<div className="skeleton">Loading comments…</div>}>
        <CommentsList />
      </Suspense>
    </section>
  );
}
