'use client';

import * as React from "react";
import type { ThemePreference } from "../state/preferences";
import { usePreferences } from "../state/preferences";

export interface ThemeProviderContextValue {
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  resolvedTheme: "light" | "dark";
}

const ThemeContext = React.createContext<ThemeProviderContextValue | undefined>(undefined);

const getSystemTheme = (): "light" | "dark" => {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const applyTheme = (theme: "light" | "dark") => {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
};

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const theme = usePreferences((state) => state.theme);
  const setTheme = usePreferences((state) => state.setTheme);
  const [resolvedTheme, setResolvedTheme] = React.useState<"light" | "dark">(() =>
    theme === "system" ? getSystemTheme() : theme,
  );

  React.useEffect(() => {
    const next = theme === "system" ? getSystemTheme() : theme;
    setResolvedTheme((current) => {
      if (current === next) {
        applyTheme(next);
        return current;
      }
      applyTheme(next);
      return next;
    });
  }, [theme]);

  React.useEffect(() => {
    if (theme !== "system") return;
    const matcher = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (event: MediaQueryListEvent) => {
      const next = event.matches ? "dark" : "light";
      setResolvedTheme((current) => {
        if (current === next) {
          applyTheme(next);
          return current;
        }
        applyTheme(next);
        return next;
      });
    };
    matcher.addEventListener("change", listener);
    return () => matcher.removeEventListener("change", listener);
  }, [theme]);

  React.useEffect(() => {
    applyTheme(resolvedTheme);
  }, [resolvedTheme]);

  const value = React.useMemo(
    () => ({ theme, setTheme, resolvedTheme }),
    [theme, setTheme, resolvedTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = React.useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
};
