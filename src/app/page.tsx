"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { useLanguage } from "@/components/Providers";
import { ROLE_HOME, UserRole } from "@/lib/session";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  GraduationCap,
  Users,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  MessageSquare,
  Radio,
  Sparkles,
} from "lucide-react";

interface CurrentUserInfo {
  id: string;
  nameAr: string;
  nameEn: string;
  role: UserRole;
}

export default function LandingPage() {
  const { lang, t } = useLanguage();
  const [user, setUser] = useState<CurrentUserInfo | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
        }
      })
      .catch(() => {});
  }, []);

  const ArrowIcon = lang === "ar" ? ArrowLeft : ArrowRight;

  const portals = [
    {
      titleAr: "بوابة الإدارة",
      titleEn: "Admin Portal",
      descAr: "إدارة الفصول والمواد، الموافقة على المعلمين وتحديد صلاحياتهم، ربط الأبناء، واستيراد الطلاب من Excel.",
      descEn: "Manage classes & subjects, approve teachers & permissions, link parents, and bulk-import students.",
      icon: <ShieldCheck className="h-5 w-5" />,
    },
    {
      titleAr: "بوابة المعلم",
      titleEn: "Teacher Portal",
      descAr: "شيت الحضور والتفاعل، تسجيل دروس اليوم، إنشاء واجبات بأسئلة MCQ ومقالية، تصحيح الدرجات، والشات المباشر.",
      descEn: "Daily attendance & engagement sheet, today's lessons, interactive homework, grading, and live chat.",
      icon: <BookOpenCheck className="h-5 w-5" />,
    },
    {
      titleAr: "بوابة الطالب",
      titleEn: "Student Portal",
      descAr: "حل الواجبات والاختبارات ومراجعة الإجابات، الوصول للماتريال، متابعة الجدول الدراسي، وحضور الحصص اللايف.",
      descEn: "Complete homework & quizzes, review answers, access study materials, schedule, and live sessions.",
      icon: <GraduationCap className="h-5 w-5" />,
    },
    {
      titleAr: "بوابة ولي الأمر",
      titleEn: "Parent Portal",
      descAr: "تقرير يومي شامل لدروس اليوم والحضور والتفاعل والواجبات مع تنبيهات فورية ومحادثة مباشرة مع المعلم.",
      descEn: "Live daily report of lessons, attendance, engagement, and homework plus instant teacher chat.",
      icon: <Users className="h-5 w-5" />,
    },
  ];

  const highlights = [
    {
      ar: "تقارير يومية لحظية لولي الأمر بدون تأخير",
      en: "Real-time daily parent reports with zero delay",
      icon: <Sparkles className="h-4 w-4" />,
    },
    {
      ar: "واجبات تفاعلية بتصحيح أوتوماتيك ومراجعة للأسئلة",
      en: "Interactive homework with auto-grading and answer review",
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
    {
      ar: "تواصل مباشر بين ولي الأمر والمعلم بتنبيهاتunread",
      en: "Direct parent-teacher messaging with unread badges",
      icon: <MessageSquare className="h-4 w-4" />,
    },
    {
      ar: "حصص لايف وجدول دراسي منظم لكل فصل",
      en: "Live sessions and structured class schedules",
      icon: <Radio className="h-4 w-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-surface text-text-main">
      <TopBar />

      <main className="mx-auto max-w-5xl space-y-14 px-4 py-10 sm:py-14">
        {/* Hero Section */}
        <section className="rounded-3xl border border-card-border bg-card p-6 shadow-sm sm:p-10">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-juzour-sage/25 px-3.5 py-1 text-xs font-bold text-juzour-green dark:text-juzour-sage">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                {t(
                  "منصة تعليمية متكاملة للمدرسة والمعلم والطالب وولي الأمر",
                  "Complete learning management platform for schools, teachers, students & parents"
                )}
              </span>
            </div>

            <h1 className="text-3xl font-black leading-tight text-juzour-green dark:text-juzour-gold sm:text-4xl">
              {t(
                "متابعة دراسية واضحة، وتجربة تعليمية أونلاين منظمة من الجذور",
                "Clear academic tracking and structured online learning from the roots"
              )}
            </h1>

            <p className="text-sm leading-relaxed text-text-muted sm:text-base">
              {t(
                "تجمع JUZOUR بين إدارة الفصول والطلاب، متابعة الحضور والتفاعل والواجبات، الجدول الدراسي، الحصص اللايف، والتواصل المباشر مع أولياء الأمور في نظام واحد بصلاحيات دقيقة.",
                "JUZOUR brings classroom management, attendance, engagement, homework, schedules, live classes, and parent communication together under role-based access."
              )}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {user ? (
                <Link
                  href={ROLE_HOME[user.role] || "/"}
                  className="inline-flex items-center gap-2 rounded-xl bg-juzour-green px-5 py-3 text-sm font-bold text-white transition hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
                >
                  <span>{t("الدخول إلى بوابتك", "Go to Your Portal")}</span>
                  <ArrowIcon className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-xl bg-juzour-green px-5 py-3 text-sm font-bold text-white transition hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
                  >
                    <span>{t("تسجيل الدخول", "Sign In")}</span>
                    <ArrowIcon className="h-4 w-4" />
                  </Link>

                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-2 rounded-xl border border-card-border bg-surface px-5 py-3 text-sm font-bold text-text-main transition hover:border-juzour-green dark:hover:border-juzour-gold"
                  >
                    <span>{t("إنشاء حساب جديد", "Create Account")}</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Highlights Strip */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 rounded-2xl border border-card-border bg-card p-4 shadow-sm"
            >
              <div className="mt-0.5 rounded-xl bg-juzour-gold/20 p-2 text-juzour-green dark:text-juzour-gold">
                {item.icon}
              </div>
              <p className="text-xs font-bold leading-relaxed">
                {t(item.ar, item.en)}
              </p>
            </div>
          ))}
        </section>

        {/* Portals Grid */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-extrabold text-juzour-green dark:text-juzour-gold">
              {t("أربع بوابات مخصصة لكل دور", "Four Dedicated Role Portals")}
            </h2>
            <p className="text-xs text-text-muted">
              {t(
                "كل مستخدم يرى الأدوات والبيانات الخاصة بدوره وصلاحياته فقط",
                "Each user sees only the tools and data relevant to their role and permissions"
              )}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {portals.map((portal, idx) => (
              <div
                key={idx}
                className="space-y-2.5 rounded-2xl border border-card-border bg-card p-5 shadow-sm"
              >
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-juzour-sage/25 p-2 text-juzour-green dark:text-juzour-gold">
                    {portal.icon}
                  </div>
                  <h3 className="text-base font-extrabold">
                    {t(portal.titleAr, portal.titleEn)}
                  </h3>
                </div>
                <p className="text-xs leading-relaxed text-text-muted">
                  {t(portal.descAr, portal.descEn)}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        {!user && (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-card-border bg-card p-6 shadow-sm">
            <div>
              <h2 className="text-base font-extrabold text-juzour-green dark:text-juzour-gold">
                {t("جاهز لتجربة المنصة؟", "Ready to explore the platform?")}
              </h2>
              <p className="text-xs text-text-muted">
                {t(
                  "سجّل دخولك أو أنشئ حساباً جديداً للبدء فوراً",
                  "Sign in or create an account to get started"
                )}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <Link
                href="/login"
                className="rounded-xl bg-juzour-green px-4 py-2.5 text-xs font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
              >
                {t("تسجيل الدخول", "Sign In")}
              </Link>
              <Link
                href="/signup"
                className="rounded-xl border border-card-border bg-surface px-4 py-2.5 text-xs font-bold hover:border-juzour-green dark:hover:border-juzour-gold"
              >
                {t("إنشاء حساب", "Sign Up")}
              </Link>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}