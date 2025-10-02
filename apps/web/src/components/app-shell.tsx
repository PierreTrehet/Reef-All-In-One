'use client';

import * as React from "react";
import { Link, usePathname } from "../i18n/routing";
import { useTranslations } from "next-intl";
import { cn } from "@ra1o/ui";
import { ThemeToggle } from "./theme-toggle";
import { LocaleSwitcher } from "./locale-switcher";

const navigationItems = [
  { key: "wallet", href: "/wallet" },
  { key: "swap", href: "/swap" },
  { key: "staking", href: "/staking" },
  { key: "bridge", href: "/bridge" },
  { key: "store", href: "/store" },
  { key: "analytics", href: "/stats" },
  { key: "explorer", href: "/explorer" },
  { key: "social", href: "/social" }
] as const;

export const AppShell = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const t = useTranslations("navigation");
  const normalizedPath = React.useMemo(() => pathname.replace(/^\/[a-z]{2}(?=\/|$)/, ""), [pathname]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-10">
        <header className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary/90 to-secondary/90 text-lg font-semibold text-primary-foreground">
                RA
              </span>
              <div>
                <p className="text-xs uppercase tracking-widest text-secondary">Reef All-in-One</p>
                <p className="text-sm text-muted-foreground">Milestone M3 underway</p>
              </div>
            </div>
            <nav className="flex flex-wrap gap-2">
              {navigationItems.map((item) => {
                const active = normalizedPath === item.href || normalizedPath.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={cn(
                      "rounded-full px-4 py-2 text-sm font-medium transition",
                      active
                        ? "bg-primary text-primary-foreground shadow-glow"
                        : "bg-muted/40 text-muted-foreground hover:bg-muted/60",
                    )}
                  >
                    {t(item.key)}
                  </Link>
                );
              })}
              <Link
                href="https://docs.reef.io"
                target="_blank"
                rel="noreferrer"
                className="rounded-full px-4 py-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                {t("docs")}
              </Link>
            </nav>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <ThemeToggle />
            <LocaleSwitcher />
          </div>
        </header>
        <main className="flex-1 pb-12">{children}</main>
        <footer className="border-t border-border/60 pt-6 text-sm text-muted-foreground">
          © {new Date().getFullYear()} Reef All-in-One · Milestone M1
        </footer>
      </div>
    </div>
  );
};
