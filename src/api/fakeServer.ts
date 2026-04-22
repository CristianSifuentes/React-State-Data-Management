export type Todo = {
  id: number;
  title: string;
  completed: boolean;
  category: 'frontend' | 'backend' | 'devops';
};

export type Comment = {
  id: number;
  text: string;
  createdAt: string;
};

const db = {
  todos: [
    { id: 1, title: 'Design Suspense fallback skeleton', completed: false, category: 'frontend' },
    { id: 2, title: 'Implement optimistic comment workflow', completed: true, category: 'frontend' },
    { id: 3, title: 'Setup edge cache headers', completed: false, category: 'backend' },
    { id: 4, title: 'Tune CI build parallelism', completed: true, category: 'devops' },
  ] satisfies Todo[],
  comments: [
    { id: 1, text: 'React 19 form APIs feel much cleaner.', createdAt: new Date().toISOString() },
  ] satisfies Comment[],
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Simulates a server endpoint with latency + filtering. TanStack Query consumes this as server-state.
export async function fetchTodos(category: Todo['category'] | 'all'): Promise<Todo[]> {
  await wait(900);
  if (category === 'all') return db.todos;
  return db.todos.filter((todo) => todo.category === category);
}

// Simulates a mutation endpoint. Random failures let us observe optimistic rollback behavior.
export async function createComment(text: string): Promise<Comment> {
  await wait(1_100);

  // 20% chance of failure so students can experience fallback + rollback states.
  if (Math.random() < 0.2) {
    throw new Error('The server rejected your comment. Please retry.');
  }

  const comment: Comment = {
    id: db.comments.length + 1,
    text,
    createdAt: new Date().toISOString(),
  };

  db.comments = [comment, ...db.comments];
  return comment;
}

export async function fetchComments(): Promise<Comment[]> {
  await wait(650);
  return db.comments;
}
