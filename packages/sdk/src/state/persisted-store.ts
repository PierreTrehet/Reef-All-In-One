import { createStore, StateCreator } from "zustand/vanilla";
import { PersistOptions, createJSONStorage, persist } from "zustand/middleware";
import { useStore } from "zustand";

const noopStorage: Storage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
  clear: () => undefined,
  key: () => null,
  get length() {
    return 0;
  },
};

export interface CreatePersistedStoreOptions<TStore, PersistedState = TStore> extends Omit<PersistOptions<TStore, PersistedState>, "name" | "storage"> {
  name: string;
  namespace?: string;
  storage?: () => Storage;
}

const resolveStorage = (factory?: () => Storage) => {
  if (factory) return factory;
  if (typeof window === "undefined") {
    return () => noopStorage;
  }
  return () => window.localStorage;
};

export const createPersistedStore = <TStore extends object, PersistedState = TStore>(
  initializer: StateCreator<TStore>,
  options: CreatePersistedStoreOptions<TStore, PersistedState>,
) => {
  const storageFactory = resolveStorage(options.storage);

  const store = createStore(
    persist(initializer, {
      ...options,
      name: options.namespace ? `${options.namespace}:${options.name}` : options.name,
      storage: createJSONStorage<PersistedState>(storageFactory),
    }),
  );

  const useBoundStore = <U>(selector: (state: TStore) => U) => useStore(store, selector);

  return {
    store,
    useStore: useBoundStore,
  };
};
