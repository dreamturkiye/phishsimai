// PS-I18N-01 (2026-11-30): minimal, typed i18n for the authed app. No new dependency — a typed
// dictionary + context, consistent with the marketing side's homeCopy pattern.
//
// DEFAULT IS ENGLISH AND MUST STAY BYTE-FOR-BYTE IDENTICAL. When locale === 'en', t(key) returns
// the verbatim English string stored in the catalog, so the English app renders exactly as before.
// Turkish is additive. The English app is never changed by this layer.
//
// Locale resolution (first hit wins):
//   0. the signed-in account's saved locale (users.locale via auth.me) — PS-I18N-APP, 2026-12-01.
//      It is adopted once per signed-in user as soon as `me` resolves (see AppLayout) and wins
//      over the browser default; localStorage stays the instant local cache.
//   1. localStorage 'ps_locale' ('en' | 'tr')     — the user's explicit choice / persisted pref
//   2. the path is '/tr' or under '/tr/'           — a visitor who came in Turkish (PS-I18N-02)
//   3. 'en'                                         — default
// A Turkish retail sign-up that begins at /tr therefore lands in Turkish; everyone else stays English.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { EN, TR } from "./catalog";

export type Locale = "en" | "tr";
export const LOCALE_KEY = "ps_locale";

/** Narrow an account's stored `users.locale` to a UI locale. Only en|tr are UI locales; anything
 *  else (null, 'es', garbage) means "no account preference" and the browser rules apply. */
export function accountLocaleOf(v: unknown): Locale | null {
  return v === "en" || v === "tr" ? v : null;
}

/** Pure, testable locale decision. The signed-in account's saved locale wins; otherwise the saved
 *  explicit browser choice; otherwise a /tr arrival is Turkish; otherwise English. */
export function resolveLocale(opts: { account?: unknown; saved?: string | null; pathname?: string; search?: string }): Locale {
  const fromAccount = accountLocaleOf(opts.account);
  if (fromAccount) return fromAccount;
  if (opts.saved === "en" || opts.saved === "tr") return opts.saved;
  // PS-SEO-TR-01: an explicit ?lang=tr|en on the URL (Turkish SEO pages link /trial?...&lang=tr).
  const q = opts.search ? new URLSearchParams(opts.search).get("lang") : null;
  if (q === "en" || q === "tr") return q;
  // "/tr" or "/tr/..." only — NOT "/trial", "/training", "/targets" (startsWith("/tr") used to send
  // an English visitor who opened /trial directly into Turkish; fixed in PS-SEO-TR-01).
  if (opts.pathname && (opts.pathname === "/tr" || opts.pathname.startsWith("/tr/"))) return "tr";
  return "en";
}

function resolveInitialLocale(): Locale {
  if (typeof window === "undefined") return "en";
  let saved: string | null = null;
  try { saved = window.localStorage.getItem(LOCALE_KEY); } catch { /* ignore */ }
  return resolveLocale({ saved, pathname: window.location?.pathname, search: window.location?.search });
}

interface LocaleContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  /** Adopt the signed-in account's saved locale (from auth.me). Updates state + the localStorage
   *  cache but never writes back to the server — that is the toggle's job (users.setLocale). */
  adoptAccountLocale: (accountLocale: unknown) => void;
  /** t('a.b', { name }) — looks up the catalog, interpolates {var}, falls back to EN then the key. */
  t: (key: string, vars?: Record<string, string | number>) => string;
}

function interpolate(s: string, vars?: Record<string, string | number>): string {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

// Default context resolves to ENGLISH (not the raw key) so a component rendered without a provider
// — e.g. the marketing prerender (prerender.tsx) — still outputs correct English, byte-for-byte.
const LocaleContext = createContext<LocaleContextValue>({
  locale: "en",
  setLocale: () => {},
  adoptAccountLocale: () => {},
  t: (key, vars) => interpolate(EN[key] ?? key, vars),
});

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => resolveInitialLocale());

  useEffect(() => {
    // Keep <html lang> in step so the whole authed app is announced correctly.
    if (typeof document !== "undefined") document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try { window.localStorage.setItem(LOCALE_KEY, l); } catch { /* ignore */ }
  }, []);

  const adoptAccountLocale = useCallback((accountLocale: unknown) => {
    const l = accountLocaleOf(accountLocale);
    if (!l) return;
    setLocaleState(l);
    try { window.localStorage.setItem(LOCALE_KEY, l); } catch { /* ignore */ }
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      const dict = locale === "tr" ? TR : EN;
      const v = dict[key] ?? EN[key] ?? key;
      return interpolate(v, vars);
    },
    [locale],
  );

  const value = useMemo(
    () => ({ locale, setLocale, adoptAccountLocale, t }),
    [locale, setLocale, adoptAccountLocale, t],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

/** Convenience: just the translator. */
export function useT() {
  return useContext(LocaleContext).t;
}

// ── tr-TR aware formatting (currency stays USD, shown as "$") ────────────────────────────────────
export function fmtNumber(n: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US").format(n);
}
export function fmtDate(d: Date | string | number, locale: Locale): string {
  const date = d instanceof Date ? d : new Date(d);
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", { dateStyle: "medium" }).format(date);
}
export function fmtUsd(n: number, locale: Locale): string {
  // Currency stays USD; we render the "$" symbol and localize only the number grouping.
  return "$" + fmtNumber(n, locale);
}
