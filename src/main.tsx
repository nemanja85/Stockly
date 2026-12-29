import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { installGlobalErrorHandling } from './lib/error-handling';
import { createQueryClient } from './lib/query-client';
import { router } from './router';

const queryClient = createQueryClient();

installGlobalErrorHandling(queryClient, router);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
