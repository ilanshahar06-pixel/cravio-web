import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { retryDropped, retryDroppedDelay } from "./lib/network-error";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Unlocking a phone doesn't fire every request before its network is back; a real
        // reconnection refreshes them instead.
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
        retry: retryDropped,
        retryDelay: retryDroppedDelay,
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
