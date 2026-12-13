import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  isAppLocale,
  routing,
  type AppLocale,
} from "./routing";

export async function loadMessages(locale: AppLocale) {
  return (await import(`../messages/${locale}.json`)).default;
}

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;

  if (!isAppLocale(locale)) {
    const cookieLocale = cookies().get(LOCALE_COOKIE_NAME)?.value;
    locale = isAppLocale(cookieLocale) ? cookieLocale : routing.defaultLocale;
  }

  return {
    locale: locale ?? DEFAULT_LOCALE,
    messages: await loadMessages(isAppLocale(locale) ? locale : DEFAULT_LOCALE),
    timeZone: "Africa/Cairo",
  };
});
