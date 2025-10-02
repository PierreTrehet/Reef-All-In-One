import * as React from "react";
import {
  QueryClient,
  QueryClientConfig,
  QueryClientProvider as BaseQueryClientProvider,
  HydrationBoundary,
  HydrationBoundaryProps,
  DehydratedState,
  dehydrate,
} from "@tanstack/react-query";

export type CreateQueryClientOptions = QueryClientConfig;

const defaultQueryOptions: QueryClientConfig = {
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      gcTime: 900_000,
      retry: (failureCount, error) => {
        if (error instanceof Response && error.status === 404) {
          return false;
        }
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 1,
    },
  },
};

export const createQueryClient = (config?: CreateQueryClientOptions) => {
  return new QueryClient({
    ...defaultQueryOptions,
    ...config,
    defaultOptions: {
      ...defaultQueryOptions.defaultOptions,
      ...config?.defaultOptions,
      queries: {
        ...defaultQueryOptions.defaultOptions?.queries,
        ...config?.defaultOptions?.queries,
      },
      mutations: {
        ...defaultQueryOptions.defaultOptions?.mutations,
        ...config?.defaultOptions?.mutations,
      },
    },
  });
};

export interface QueryProviderProps {
  children: React.ReactNode;
  client?: QueryClient;
  config?: CreateQueryClientOptions;
}

export const QueryProvider: React.FC<QueryProviderProps> = ({ children, client, config }) => {
  const [queryClient] = React.useState(() => client ?? createQueryClient(config));

  return <BaseQueryClientProvider client={queryClient}>{children}</BaseQueryClientProvider>;
};

export const createDehydratedState = (client: QueryClient, fn: () => Promise<void> | void): Promise<DehydratedState> => {
  return Promise.resolve(fn()).then(() => dehydrate(client));
};

export const QueryHydrationBoundary: React.FC<HydrationBoundaryProps> = ({ children, ...props }) => (
  <HydrationBoundary {...props}>{children}</HydrationBoundary>
);
