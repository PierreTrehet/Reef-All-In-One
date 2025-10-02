import { Hero, cn } from "@ra1o/ui";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { HomeShowcase } from "../../components/home-showcase";

export default async function HomePage() {
  const t = await getTranslations("home");

  const tabs = [
    {
      key: "design-system",
      label: t("tabs.designSystem"),
      summary: t("cards.components.description"),
      bullets: [
        {
          title: t("cards.components.title"),
          description: t("cards.components.description"),
        },
        {
          title: t("cards.types.title"),
          description: t("cards.types.description"),
        },
      ],
    },
    {
      key: "sdk",
      label: t("tabs.sdk"),
      summary: t("cards.types.description"),
      bullets: [
        {
          title: "React Query + Zustand",
          description: "Providers, hydration helpers, persisted stores",
        },
        {
          title: "Failover networking",
          description: "Resilient HTTP client with endpoint prioritisation",
        },
      ],
    },
    {
      key: "app-shell",
      label: t("tabs.appShell"),
      summary: t("cards.providers.description"),
      bullets: [
        {
          title: "Locale-aware routing",
          description: "next-intl wiring and middleware in place",
        },
        {
          title: "Theme orchestration",
          description: "System aware toggles stored via Zustand",
        },
      ],
    },
  ];

  const cards = [
    {
      title: t("cards.components.title"),
      description: t("cards.components.description"),
    },
    {
      title: t("cards.types.title"),
      description: t("cards.types.description"),
    },
    {
      title: t("cards.providers.title"),
      description: t("cards.providers.description"),
    },
  ];

  return (
    <div className="space-y-10">
      <Hero
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        subtitle={t("hero.subtitle")}
        cta={
          <>
            <Link
              href="/wallet"
              className={cn(
                "inline-flex items-center justify-center rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground shadow-glow transition hover:bg-primary/90",
              )}
            >
              {t("cta.getStarted")}
            </Link>
            <Link
              href="https://docs.reef.io"
              target="_blank"
              rel="noreferrer"
              className={cn(
                "inline-flex items-center justify-center rounded-lg border border-border px-6 py-3 text-sm font-medium text-foreground transition hover:bg-muted/60",
              )}
            >
              {t("cta.viewDocs")}
            </Link>
          </>
        }
      />
      <HomeShowcase tabs={tabs} cards={cards} />
    </div>
  );
}
