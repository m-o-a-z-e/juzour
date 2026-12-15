"use client";

import Link from "next/link";
import { AuthNav } from "@/components/AuthNav";
import { useTheme } from "next-themes";
import { useLanguage } from "./Providers";
import { Moon, Sun, Languages } from "lucide-react";
import { useEffect, useState } from "react";

export function TopBar() {
  const { theme, setTheme } = useTheme();
  const { lang, toggleLang, t } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <header className="sticky top-0 z-50 border-b border-card-border bg-card/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="rounded bg-juzour-gold-logo px-2 py-0.5 text-sm font-black tracking-wide text-juzour-ink">
            JUZOUR
          </span>
          <span className="text-xs font-semibold text-juzour-sage-logo">
            {t("المدرسة الأونلاين", "ONLINE SCHOOL")}
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleLang}
            className="flex items-center gap-1.5 rounded-lg border border-card-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-main hover:border-juzour-green transition"
          >
            <Languages className="h-4 w-4 text-juzour-green dark:text-juzour-gold" />
            {lang === "ar" ? "EN" : "عربي"}
          </button>

          {mounted && (
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="rounded-lg border border-card-border bg-surface p-1.5 text-text-main hover:border-juzour-green transition"
              aria-label="Toggle Theme"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-juzour-gold" />
              ) : (
                <Moon className="h-4 w-4 text-juzour-green" />
              )}
            </button>
          )}

          <AuthNav />
        </div>
      </div>
    </header>
  );
}