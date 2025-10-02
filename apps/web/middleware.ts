import createMiddleware from "next-intl/middleware";
import { defaultLocale, locales } from "./src/i18n/config";
import { localePrefix } from "./src/i18n/routing";

export default createMiddleware({
  locales,
  defaultLocale,
  localePrefix,
});

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
