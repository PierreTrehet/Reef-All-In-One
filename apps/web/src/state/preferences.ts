import { createPersistedStore } from "@ra1o/sdk";
import type { AppLocale } from "../i18n/config";

export type ThemePreference = "light" | "dark" | "system";

export interface PreferencesState {
  theme: ThemePreference;
  locale: AppLocale;
  setTheme: (theme: ThemePreference) => void;
  setLocale: (locale: AppLocale) => void;
}

const { store, useStore } = createPersistedStore<PreferencesState>(
  (set) => ({
    theme: "system",
    locale: "en",
    setTheme: (theme) => set({ theme }),
    setLocale: (locale) => set({ locale }),
  }),
  {
    name: "preferences",
    namespace: "ra1o",
    version: 1,
  },
);

export const preferencesStore = store;

export const usePreferences = <T>(selector: (state: PreferencesState) => T) => useStore(selector);

export const useThemePreference = () => usePreferences((state) => state.theme);
export const useLocalePreference = () => usePreferences((state) => state.locale);
