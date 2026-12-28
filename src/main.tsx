import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { createRouter } from './app/router';
import { ToastProvider } from './components/Toast';
import './i18n';
import './index.css';
import { ApiError } from './lib/api';
import { SessionProvider } from './lib/session';

const client = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Repeating a refused request won't help; a dropped connection might.
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status < 500),
    },
  },
});
const router = createRouter();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <ToastProvider>
        <SessionProvider>
          <RouterProvider router={router} />
        </SessionProvider>
      </ToastProvider>
    </QueryClientProvider>
  </StrictMode>,
);
