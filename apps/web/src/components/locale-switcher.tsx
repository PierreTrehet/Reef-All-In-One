'use client';

import { usePathname, useRouter } from "../i18n/routing";
import { locales } from "../i18n/config";
import { useTranslations, useLocale } from "next-intl";
import { Button } from "@ra1o/ui";

export const LocaleSwitcher = () => {
  const t = useTranslations("localeSwitch");
  const router = useRouter();
  const pathname = usePathname();
  const currentLocale = useLocale();

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("label")}</span>
      <div className="flex items-center gap-2">
        {locales.map((locale) => (
          <Button
            key={locale}
            variant={currentLocale === locale ? "primary" : "outline"}
            size="sm"
            onClick={() => {
              router.replace({ pathname }, { locale });
            }}
          >
            {t(locale)}
          </Button>
        ))}
      </div>
    </div>
  );
};
