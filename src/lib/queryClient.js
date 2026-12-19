import { QueryClient } from '@tanstack/react-query';

// Shared instance so non-React code (adminApi) can invalidate the cache.
export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false, retry: 1 } },
});
