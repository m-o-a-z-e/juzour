"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { useLanguage } from "@/components/Providers";
import { getSafeRedirectPath } from "@/lib/security";
import { LogIn, Mail, Lock, Eye, EyeOff } from "lucide-react";

function LoginForm() {
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || t("تعذر تسجيل الدخول", "Login failed"));
      setLoading(false);
      return;
    }

    router.push(getSafeRedirectPath(nextPath, data.redirectTo || "/"));
    router.refresh();
  };

  return (
    <div className="space-y-6 rounded-2xl border border-card-border bg-card p-6 shadow-sm">
      <div className="text-center">
        <span className="inline-block rounded-lg bg-juzour-gold-logo px-3 py-1 text-xs font-black tracking-wider text-juzour-ink">
          JUZOUR ONLINE SCHOOL
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-juzour-green dark:text-juzour-gold">
          {t("تسجيل الدخول", "Sign In")}
        </h1>
        <p className="mt-1 text-xs text-text-muted">
          {t("ادخل بحسابك للوصول إلى بوابتك التعليمية", "Sign in to access your portal")}
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-juzour-brick/15 px-3.5 py-2.5 text-xs font-bold text-juzour-brick dark:bg-juzour-brick/30 dark:text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-bold">{t("البريد الإلكتروني", "Email")}</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-text-muted" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@juzour.edu"
              dir="ltr"
              className="w-full rounded-xl border border-card-border bg-surface px-10 py-2.5 text-xs"
              required
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold">{t("كلمة المرور", "Password")}</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-text-muted" />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              dir="ltr"
              className="w-full rounded-xl border border-card-border bg-surface px-10 py-2.5 text-xs"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute end-3 top-2.5 text-text-muted transition hover:text-text-main"
              aria-label={
                showPassword
                  ? t("إخفاء كلمة المرور", "Hide password")
                  : t("إظهار كلمة المرور", "Show password")
              }
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-juzour-green py-2.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50 dark:bg-juzour-gold dark:text-juzour-ink"
        >
          <LogIn className="h-4 w-4" />
          {loading ? t("جاري الدخول...", "Signing in...") : t("دخول", "Sign In")}
        </button>
      </form>

      <p className="text-center text-xs text-text-muted">
        {t("ليس لديك حساب بعد؟", "Don't have an account?")}{" "}
        <Link
          href="/signup"
          className="font-bold text-juzour-green hover:underline dark:text-juzour-gold"
        >
          {t("إنشاء حساب جديد", "Create Account")}
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-surface text-text-main">
      <TopBar />
      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}