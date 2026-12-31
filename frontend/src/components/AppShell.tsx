"use client";

import Link from "next/link";
import { ArrowLeft, Moon, Sun, UserCircle2 } from "lucide-react";
import useSWR from "swr";
import { apiFetch, getToken } from "@/lib/api";
import type { Profile } from "@/lib/types";
import { useAppSettings } from "./AppSettingsProvider";
import { BottomNav } from "./BottomNav";

interface AppShellProps {
  title: string;
  backHref?: string;
  hideBottomNav?: boolean;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({ title, backHref, hideBottomNav, rightSlot, children }: AppShellProps) {
  const { lang, theme, toggleLang, toggleTheme } = useAppSettings();
  const hasToken = typeof window !== "undefined" && Boolean(getToken());
  const { data: profile } = useSWR<Profile>(hasToken ? "/me" : null, apiFetch, {
    revalidateOnFocus: false,
    dedupingInterval: 30000,
  });

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row">
      {!hideBottomNav && <BottomNav />}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-10 bg-[var(--surface)]/95 backdrop-blur border-b border-[var(--outline-variant)]/70">
          <div className="w-full max-w-5xl mx-auto px-4 md:px-8 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {backHref && (
                <Link
                  href={backHref}
                  className="p-1.5 -ml-1.5 rounded-full hover:bg-[var(--surface-low)] text-[var(--on-surface)]"
                  aria-label={lang === "vi" ? "Quay lại" : "Back"}
                >
                  <ArrowLeft className="w-5 h-5" />
                </Link>
              )}
              <h1 className="text-[18px] font-bold tracking-tight truncate">{title}</h1>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {rightSlot}
              <button
                type="button"
                onClick={toggleLang}
                aria-label="Switch language"
                className="px-2 py-1 rounded-full bg-[var(--surface-low)] hover:bg-[var(--surface-high)] text-[11px] font-bold text-[var(--on-surface)]"
              >
                {lang === "vi" ? "VI" : "EN"}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Chế độ sáng" : "Chế độ tối"}
                className="p-1.5 rounded-full bg-[var(--surface-low)] hover:bg-[var(--surface-high)] text-[var(--on-surface-variant)]"
              >
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <Link
                href="/profile"
                aria-label={lang === "vi" ? "Hồ sơ và cài đặt" : "Profile and settings"}
                className="p-1 rounded-full hover:bg-[var(--surface-low)] text-[var(--on-surface-variant)]"
              >
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name || "Avatar"}
                    className="w-7 h-7 rounded-full object-cover border border-[var(--outline-variant)]"
                  />
                ) : (
                  <UserCircle2 className="w-6 h-6" />
                )}
              </Link>
            </div>
          </div>
        </header>
        <main className={`flex-1 w-full max-w-5xl mx-auto px-4 md:px-8 py-4 md:py-6 ${hideBottomNav ? "pb-8" : "pb-24 md:pb-8"}`}>
          {children}
        </main>
      </div>
    </div>
  );
}
