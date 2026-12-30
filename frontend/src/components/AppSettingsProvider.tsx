"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { SWRConfig } from "swr";
import { apiFetch } from "@/lib/api";
import { t, translateTerm, type DictKey, type Lang } from "@/lib/i18n";

export type Theme = "light" | "dark";

interface AppSettingsContextValue {
  lang: Lang;
  theme: Theme;
  toggleLang: () => void;
  toggleTheme: () => void;
  tr: (key: DictKey) => string;
  trTerm: (term: string) => string;
}

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);

export function AppSettingsProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("vi");
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const savedLang = localStorage.getItem("df_lang");
    if (savedLang === "en" || savedLang === "vi") {
      setLang(savedLang);
    }
    const savedTheme = localStorage.getItem("df_theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
      document.documentElement.classList.toggle("dark", savedTheme === "dark");
    }
  }, []);

  function toggleLang() {
    setLang((prev) => {
      const next: Lang = prev === "vi" ? "en" : "vi";
      localStorage.setItem("df_lang", next);
      return next;
    });
  }

  function toggleTheme() {
    setTheme((prev) => {
      const next: Theme = prev === "light" ? "dark" : "light";
      localStorage.setItem("df_theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }

  return (
    <AppSettingsContext.Provider
      value={{
        lang,
        theme,
        toggleLang,
        toggleTheme,
        tr: (key) => t(lang, key),
        trTerm: (term) => translateTerm(lang, term),
      }}
    >
      <SWRConfig
        value={{
          fetcher: (url: string) => apiFetch(url),
          revalidateOnFocus: false,
          dedupingInterval: 15000,
          shouldRetryOnError: false,
        }}
      >
        {children}
      </SWRConfig>
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings() {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) {
    throw new Error("useAppSettings must be used inside AppSettingsProvider");
  }
  return ctx;
}
