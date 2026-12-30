"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Dumbbell, Utensils, TrendingUp, Sparkles } from "lucide-react";
import { useAppSettings } from "./AppSettingsProvider";
import type { DictKey } from "@/lib/i18n";

const NAV_ITEMS: { href: string; labelKey: DictKey; icon: typeof Home }[] = [
  { href: "/", labelKey: "nav_home", icon: Home },
  { href: "/workouts", labelKey: "nav_workouts", icon: Dumbbell },
  { href: "/nutrition", labelKey: "nav_nutrition", icon: Utensils },
  { href: "/progress", labelKey: "nav_progress", icon: TrendingUp },
  { href: "/ai-coach", labelKey: "nav_ai", icon: Sparkles },
];

export function BottomNav() {
  const pathname = usePathname();
  const { tr } = useAppSettings();

  return (
    <>
      {/* Mobile bottom navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 bg-[var(--surface-lowest)] border-t border-[var(--outline-variant)] px-2 py-2 grid grid-cols-5 z-20"
      >
        {NAV_ITEMS.map(({ href, labelKey, icon: Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 text-[11px] font-semibold transition-colors ${
                active
                  ? "text-[var(--primary)]"
                  : "text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]"
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.8} />
              <span>{tr(labelKey)}</span>
            </Link>
          );
        })}
      </nav>

      {/* Desktop sidebar navigation */}
      <aside
        aria-label="Desktop navigation"
        className="hidden md:flex md:flex-col md:w-60 md:shrink-0 md:sticky md:top-0 md:h-screen bg-[var(--surface-lowest)] border-r border-[var(--outline-variant)] p-4 gap-2 z-20"
      >
        <Link href="/" className="px-3 py-2 mb-2 font-bold text-base tracking-tight text-[var(--primary)]">
          AI Fitness Companion
        </Link>
        {NAV_ITEMS.map(({ href, labelKey, icon: Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                active
                  ? "bg-[var(--primary)]/12 text-[var(--primary)]"
                  : "text-[var(--on-surface-variant)] hover:bg-[var(--surface-low)] hover:text-[var(--on-surface)]"
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" strokeWidth={active ? 2.4 : 1.8} />
              <span>{tr(labelKey)}</span>
            </Link>
          );
        })}
      </aside>
    </>
  );
}
