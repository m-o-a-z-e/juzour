"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLanguage } from "@/components/Providers";
import { LogIn, LogOut } from "lucide-react";

export function AuthNav() {
  const { t } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        setUser(data.user || null);
        setChecked(true);
      })
      .catch(() => setChecked(true));
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/login");
    router.refresh();
  };

  if (!checked) return null;

  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 rounded-xl bg-juzour-green px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
      >
        <LogIn className="h-3.5 w-3.5" />
        <span>{t("دخول", "Login")}</span>
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="hidden rounded-lg bg-surface px-2.5 py-1 text-xs font-bold sm:inline-block">
        {t(user.nameAr, user.nameEn)}
      </span>
      <button
        type="button"
        onClick={handleLogout}
        className="inline-flex items-center gap-1 rounded-xl border border-card-border bg-surface px-2.5 py-1.5 text-xs font-bold text-juzour-brick hover:bg-juzour-brick/10"
        title={t("تسجيل الخروج", "Logout")}
      >
        <LogOut className="h-3.5 w-3.5" />
        <span>{t("خروج", "Logout")}</span>
      </button>
    </div>
  );
}