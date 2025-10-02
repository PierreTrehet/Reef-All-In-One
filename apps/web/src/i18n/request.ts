import { getRequestConfig } from "next-intl/server";
import { defaultLocale, locales } from "./config";

const loadMessages = async (locale: string) => {
  try {
    return (await import(`../messages/${locale}.json`)).default;
  } catch (error) {
    console.warn(`[i18n] Missing messages for locale "${locale}"`, error);
    return (await import(`../messages/${defaultLocale}.json`)).default;
  }
};

export default getRequestConfig(async ({ requestLocale }) => {
  const resolved = (await requestLocale) as string | undefined;
  const locale = locales.includes(resolved as (typeof locales)[number]) ? (resolved as (typeof locales)[number]) : defaultLocale;
  return {
    locale,
    messages: await loadMessages(locale),
  };
});
