'use client';

import { Menu, Moon, Sun } from "lucide-react";
import * as React from "react";
import { Button } from "@ra1o/ui";
import { useTranslations } from "next-intl";
import type { ThemePreference } from "../state/preferences";
import { useTheme } from "./theme-provider";

const options: ThemePreference[] = ["light", "dark", "system"];

const icons: Record<ThemePreference, React.ReactNode> = {
  light: <Sun className="h-4 w-4" />,
  dark: <Moon className="h-4 w-4" />, 
  system: <Menu className="h-4 w-4" />,
};

export const ThemeToggle = () => {
  const t = useTranslations("theme");
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("toggle")}</span>
      <div className="flex items-center gap-2">
        {options.map((option) => (
          <Button
            key={option}
            variant={theme === option ? "primary" : "outline"}
            size="sm"
            onClick={() => setTheme(option)}
            leftIcon={icons[option]}
          >
            {t(option)}
          </Button>
        ))}
      </div>
    </div>
  );
};
