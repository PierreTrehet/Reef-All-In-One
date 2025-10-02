export interface FailoverEndpoint {
  url: string;
  priority?: number;
}

export interface FailoverRequestInit extends RequestInit {
  timeoutMs?: number;
}

export interface FailoverClientConfig {
  endpoints: FailoverEndpoint[];
  onFailure?: (context: { endpoint: FailoverEndpoint; error: unknown }) => void;
  fetcher?: typeof fetch;
  maxAttempts?: number;
  timeoutMs?: number;
}

const withTimeout = async <T>(promise: Promise<T>, timeoutMs?: number): Promise<T> => {
  if (!timeoutMs || timeoutMs <= 0) {
    return promise;
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error("Request timed out"));
    }, timeoutMs);
  });

  return Promise.race([
    promise.finally(() => timeoutId && clearTimeout(timeoutId)),
    timeoutPromise,
  ]);
};

export const createFailoverFetcher = (config: FailoverClientConfig) => {
  const fetcher = config.fetcher ?? fetch;
  const endpoints = [...config.endpoints].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));

  if (endpoints.length === 0) {
    throw new Error("Failed to create failover fetcher: no endpoints provided");
  }

  const maxAttempts = config.maxAttempts ?? endpoints.length;

  return async (path: string, init?: FailoverRequestInit) => {
    const errors: unknown[] = [];

    for (let attempt = 0; attempt < Math.min(maxAttempts, endpoints.length); attempt += 1) {
      const endpoint = endpoints[attempt];
      try {
        const url = new URL(path, endpoint.url).toString();
        const response = await withTimeout(fetcher(url, init), init?.timeoutMs ?? config.timeoutMs);
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }
        return response;
      } catch (error) {
        errors.push(error);
        config.onFailure?.({ endpoint: endpoint ?? endpoints[attempt], error });
      }
    }

    const aggregated = errors
      .map((error, index) => `Attempt ${index + 1}: ${error instanceof Error ? error.message : String(error)}`)
      .join(" | ");
    throw new Error(`All failover endpoints failed. ${aggregated}`);
  };
};
