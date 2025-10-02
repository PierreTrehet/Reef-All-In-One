import { createFailoverFetcher, FailoverClientConfig, FailoverRequestInit } from "./failover";

export interface HttpClientConfig extends FailoverClientConfig {
  jsonReviver?: (key: string, value: unknown) => unknown;
}

export interface HttpClient {
  get<T>(path: string, init?: FailoverRequestInit): Promise<T>;
  post<T>(path: string, body?: unknown, init?: FailoverRequestInit): Promise<T>;
  delete<T>(path: string, init?: FailoverRequestInit): Promise<T>;
  put<T>(path: string, body?: unknown, init?: FailoverRequestInit): Promise<T>;
}

const handleResponse = async <T>(response: Response, reviver?: HttpClientConfig["jsonReviver"]): Promise<T> => {
  const contentType = response.headers.get("content-type");
  if (contentType?.includes("application/json")) {
    const text = await response.text();
    return JSON.parse(text, reviver ?? undefined) as T;
  }
  return (await response.text()) as unknown as T;
};

const withJsonBody = (init: FailoverRequestInit | undefined, body: unknown, method: string): FailoverRequestInit => ({
  ...init,
  method,
  headers: {
    "content-type": "application/json",
    ...(init?.headers ?? {}),
  },
  body: JSON.stringify(body ?? {}),
});

export const createHttpClient = (config: HttpClientConfig): HttpClient => {
  const fetcher = createFailoverFetcher(config);

  return {
    async get<T>(path: string, init?: FailoverRequestInit) {
      const response = await fetcher(path, { ...init, method: "GET" });
      return handleResponse<T>(response, config.jsonReviver);
    },
    async post<T>(path: string, body?: unknown, init?: FailoverRequestInit) {
      const response = await fetcher(path, withJsonBody(init, body, "POST"));
      return handleResponse<T>(response, config.jsonReviver);
    },
    async delete<T>(path: string, init?: FailoverRequestInit) {
      const response = await fetcher(path, { ...init, method: "DELETE" });
      return handleResponse<T>(response, config.jsonReviver);
    },
    async put<T>(path: string, body?: unknown, init?: FailoverRequestInit) {
      const response = await fetcher(path, withJsonBody(init, body, "PUT"));
      return handleResponse<T>(response, config.jsonReviver);
    },
  };
};
