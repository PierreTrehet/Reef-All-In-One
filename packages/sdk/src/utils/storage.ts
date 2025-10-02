export interface StorageNamespaceOptions {
  namespace?: string;
  storage?: Storage;
}

const memoryStorage = () => {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
      return undefined;
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  } as Storage;
};

const resolveStorage = (provided?: Storage) => {
  if (provided) return provided;
  if (typeof window !== "undefined" && window.localStorage) {
    return window.localStorage;
  }
  return memoryStorage();
};

const scopedKey = (namespace: string | undefined, key: string) => (namespace ? `${namespace}:${key}` : key);

export const createStorage = (options?: StorageNamespaceOptions) => {
  const storage = resolveStorage(options?.storage);
  const namespace = options?.namespace;

  const iterateKeys = (callback: (key: string) => void) => {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (!key) continue;
      callback(key);
    }
  };

  return {
    get: <T>(key: string, fallback?: T): T | undefined => {
      try {
        const value = storage.getItem(scopedKey(namespace, key));
        if (value === null) return fallback;
        return JSON.parse(value) as T;
      } catch (error) {
        console.warn(`[storage] Failed to read key "${key}":`, error);
        return fallback;
      }
    },
    set: <T>(key: string, value: T): void => {
      try {
        storage.setItem(scopedKey(namespace, key), JSON.stringify(value));
      } catch (error) {
        console.warn(`[storage] Failed to store key "${key}":`, error);
      }
    },
    remove: (key: string): void => {
      try {
        storage.removeItem(scopedKey(namespace, key));
      } catch (error) {
        console.warn(`[storage] Failed to remove key "${key}":`, error);
      }
    },
    clearNamespace: (): void => {
      if (!namespace) {
        storage.clear();
        return;
      }
      const keysToRemove: string[] = [];
      iterateKeys((key) => {
        if (key.startsWith(`${namespace}:`)) {
          keysToRemove.push(key);
        }
      });
      keysToRemove.forEach((key) => storage.removeItem(key));
    },
  };
};
