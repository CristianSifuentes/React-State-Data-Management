import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from './App';
import './styles.css';

// QueryClient centralizes server-state behavior: cache, retries, stale times, and refetching.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // In educational demos, keep staleTime small so learners can observe refetching quickly.
      staleTime: 3_000,
      retry: 1,
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
