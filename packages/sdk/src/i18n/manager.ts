export interface MessagesBundle {
  [key: string]: unknown;
}

export type MessagesLoader = (locale: string) => Promise<MessagesBundle>;

export interface LocaleResolverOptions {
  supportedLocales: string[];
  fallbackLocale: string;
}

const normalize = (value: string) => value.toLowerCase().replace("_", "-");

export const resolveLocale = (candidate: string | undefined, options: LocaleResolverOptions) => {
  const { supportedLocales, fallbackLocale } = options;
  if (!candidate) return fallbackLocale;
  const normalizedCandidate = normalize(candidate);
  const match = supportedLocales.find((locale) => normalize(locale) === normalizedCandidate);
  if (match) return match;
  const partial = supportedLocales.find((locale) => normalize(locale).startsWith(normalizedCandidate.split("-")[0] ?? ""));
  return partial ?? fallbackLocale;
};

export interface I18nManagerConfig extends LocaleResolverOptions {
  loader: MessagesLoader;
  cache?: Map<string, MessagesBundle>;
}

export const createI18nManager = (config: I18nManagerConfig) => {
  const cache = config.cache ?? new Map<string, MessagesBundle>();

  const load = async (requestedLocale: string) => {
    const locale = resolveLocale(requestedLocale, config);
    if (cache.has(locale)) {
      return { locale, messages: cache.get(locale)! };
    }
    const messages = await config.loader(locale);
    cache.set(locale, messages);
    return { locale, messages };
  };

  const preload = async (locales: string[]) => {
    await Promise.all(
      locales.map(async (locale) => {
        if (cache.has(locale)) return;
        const result = await config.loader(locale).catch(() => undefined);
        if (result) {
          cache.set(locale, result);
        }
      }),
    );
  };

  return {
    resolve: (candidate?: string) => resolveLocale(candidate, config),
    load,
    preload,
    cache,
  };
};
