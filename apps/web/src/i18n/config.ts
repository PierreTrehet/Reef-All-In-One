export const locales = ["en", "fr"] as const;
export const defaultLocale = "en" as const;

export type AppLocale = (typeof locales)[number];
