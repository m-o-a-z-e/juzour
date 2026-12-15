"use client";

import { useEffect, useState } from "react";
import { TopBar } from "@/components/TopBar";
import { BottomNav, TabKey } from "@/components/BottomNav";
import { ScheduleView } from "@/components/ScheduleView";
import { HomeworkView } from "@/components/HomeworkView";
import { ChatView } from "@/components/ChatView";
import { useLanguage } from "@/components/Providers";
import {
  BookOpen,
  CheckCircle2,
  FileText,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
  Clock,
  MessageSquare,
} from "lucide-react";

export default function ParentPortal() {
  const { t } = useLanguage();
  const [parentId, setParentId] = useState("");
  const [children, setChildren] = useState<any[]>([]);
  const [selectedChildId, setSelectedChildId] = useState("");
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadParentData = async () => {
    setLoading(true);
    const res = await fetch("/api/parent", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (data.parent?.id) {
        setParentId(data.parent.id);
      }
      setChildren(data.children || []);
      if (data.children?.[0] && !selectedChildId) {
        setSelectedChildId(data.children[0].id);
      }
    }
    setLoading(false);
  };

  const loadUnreadChat = async () => {
    const res = await fetch("/api/chat?unreadCount=true", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setUnreadChatCount(json.unreadCount || 0);
    }
  };

  useEffect(() => {
    loadParentData();
    loadUnreadChat();
    const timer = setInterval(loadUnreadChat, 8000);
    return () => clearInterval(timer);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-surface text-text-main">
        <TopBar />
        <div className="py-20 text-center text-sm text-text-muted">
          {t("جاري تحميل بورتال ولي الأمر...", "Loading Parent Portal...")}
        </div>
      </div>
    );
  }

  const child = children.find((c) => c.id === selectedChildId) || children[0];

  if (!child) {
    return (
      <div className="min-h-screen bg-surface pb-24 text-text-main">
        <TopBar />

        <main className="mx-auto max-w-2xl space-y-4 px-4 py-8">
          {activeTab === "chat" ? (
            <ChatView parentId={parentId} onRead={loadUnreadChat} />
          ) : (
            <div className="space-y-4 rounded-2xl border border-card-border bg-card p-8 text-center shadow-sm">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-juzour-gold/25 text-juzour-green dark:text-juzour-gold">
                <Clock className="h-6 w-6" />
              </div>
              <h1 className="text-lg font-extrabold text-juzour-green dark:text-juzour-gold">
                {t("حسابك مفعّل وفي انتظار ربطه بأبنائك", "Account Active — Awaiting Student Link")}
              </h1>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-text-muted">
                {t(
                  "تم تسجيل حساب ولي الأمر بنجاح. بمجرد قيام إدارة المدرسة بربط حسابك بأبنائك، ستظهر هنا تقاريرهم اليومية، الحضور، الجدول الدراسي، والواجبات تلقائياً.",
                  "Your parent account is ready. Once the school admin links your account to your children, their daily reports, attendance, schedule, and homework will appear here automatically."
                )}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={loadParentData}
                  className="inline-flex items-center gap-2 rounded-xl bg-juzour-green px-4 py-2.5 text-xs font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
                >
                  <RefreshCw className="h-4 w-4" />
                  {t("تحديث الحالة", "Refresh Status")}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("chat")}
                  className="inline-flex items-center gap-2 rounded-xl border border-card-border bg-surface px-4 py-2.5 text-xs font-bold text-text-main hover:border-juzour-green dark:hover:border-juzour-gold"
                >
                  <MessageSquare className="h-4 w-4" />
                  {t("التواصل مع المدرسة", "Message School")}
                </button>
              </div>
            </div>
          )}
        </main>

        <BottomNav
          activeTab={activeTab}
          onChange={setActiveTab}
          unreadChatCount={unreadChatCount}
        />
      </div>
    );
  }

  const submittedCount = child.homeworks.filter((h: any) => h.status !== "NOT_SUBMITTED").length;
  const remainingCount = child.homeworks.length - submittedCount;
  const presentCount = child.attendance.filter((a: any) => a.status !== "ABSENT").length;

  return (
    <div className="min-h-screen bg-surface pb-24 text-text-main">
      <TopBar />

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        {activeTab === "schedule" && <ScheduleView classroomId={child.classroomId} />}
        {activeTab === "homework" && <HomeworkView child={child} />}
        {activeTab === "chat" && <ChatView parentId={parentId} onRead={loadUnreadChat} />}

        {activeTab === "more" && (
          <div className="rounded-2xl border border-card-border bg-card p-6 text-center shadow-sm">
            <h2 className="text-lg font-bold text-juzour-green dark:text-juzour-gold">
              {t("الإعدادات والحساب", "Settings & Account")}
            </h2>
            <button
              onClick={loadParentData}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-juzour-green px-4 py-2 text-xs font-bold text-white dark:bg-juzour-gold dark:text-juzour-ink"
            >
              <RefreshCw className="h-4 w-4" />
              {t("تحديث البيانات", "Refresh Data")}
            </button>
          </div>
        )}

        {activeTab === "home" && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-text-muted">
                {t("تقرير يومي مباشر من قاعدة البيانات", "Live daily report from school database")}
              </p>
              <button
                onClick={loadParentData}
                className="rounded-lg border border-card-border bg-card p-1.5 text-text-muted hover:text-juzour-green"
                title={t("تحديث", "Refresh")}
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {children.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedChildId(c.id)}
                  className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition ${
                    c.id === child.id
                      ? "border-juzour-green bg-juzour-green text-white dark:border-juzour-gold dark:bg-juzour-gold dark:text-juzour-ink"
                      : "border-card-border bg-card text-text-main hover:border-juzour-green"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      c.flags.length === 0 ? "bg-juzour-sage" : "bg-juzour-brick"
                    }`}
                  />
                  {t(c.nameAr, c.nameEn)}
                </button>
              ))}
            </div>

            <div className="pt-1">
              <h1 className="text-xl font-extrabold text-juzour-green dark:text-juzour-gold">
                {t(child.nameAr, child.nameEn)}
              </h1>
              <div className="mt-1 flex items-center gap-2 text-xs text-text-muted">
                <span>{t(child.gradeAr, child.gradeEn)}</span>
                <span>•</span>
                <span className="font-semibold text-text-main">
                  {t(child.dayStatusAr, child.dayStatusEn)}
                </span>
              </div>
            </div>

            <section className="rounded-2xl border border-card-border bg-card p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <div className="rounded-lg bg-juzour-gold/20 p-1.5 text-juzour-green dark:text-juzour-gold">
                  <BookOpen className="h-4 w-4" />
                </div>
                <h2 className="text-base font-bold">{t("دروس اليوم", "Today's lessons")}</h2>
              </div>
              {child.lessons.length === 0 ? (
                <p className="text-xs text-text-muted">
                  {t("لم يتم تسجيل دروس اليوم بعد", "No lessons recorded yet")}
                </p>
              ) : (
                <div className="space-y-3">
                  {child.lessons.map((lesson: any, i: number) => (
                    <div key={i} className="border-b border-card-border/60 pb-2.5 last:border-0 last:pb-0">
                      <div className="text-sm font-bold">{t(lesson.subjectAr, lesson.subjectEn)}</div>
                      <div className="text-xs text-text-muted">{t(lesson.titleAr, lesson.titleEn)}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-card-border bg-card p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <div className="rounded-lg bg-juzour-sage/30 p-1.5 text-juzour-green dark:text-juzour-sage">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <h2 className="text-base font-bold">{t("حضور الحصص", "Class attendance")}</h2>
              </div>
              <div className="space-y-2.5">
                {child.attendance.map((att: any, i: number) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="font-medium">{t(att.subjectAr, att.subjectEn)}</span>
                    <span
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                        att.status === "ON_TIME"
                          ? "bg-juzour-sage/30 text-juzour-green dark:bg-juzour-green/40 dark:text-juzour-sage"
                          : att.status === "LATE"
                          ? "bg-juzour-gold/25 text-juzour-ink dark:text-juzour-gold"
                          : "bg-juzour-brick/15 text-juzour-brick dark:bg-juzour-brick/30 dark:text-red-300"
                      }`}
                    >
                      {att.status === "ON_TIME"
                        ? t("في الموعد", "On time")
                        : att.status === "LATE"
                        ? t("متأخر", "Late")
                        : t("غائب", "Absent")}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 border-t border-card-border/60 pt-2.5 text-xs text-text-muted">
                {t(
                  `حضر ${presentCount} من ${child.attendance.length} حصص`,
                  `Present in ${presentCount} of ${child.attendance.length} classes`
                )}
              </p>
            </section>

            <section className="rounded-2xl border border-card-border bg-card p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <div className="rounded-lg bg-juzour-gold/20 p-1.5 text-juzour-gold">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <h2 className="text-base font-bold">{t("التفاعل والانضباط", "Engagement")}</h2>
              </div>
              <div className="space-y-3">
                {[
                  { label: t("المشاركة", "Participation"), val: child.engagement.participation },
                  { label: t("الانتباه", "Attention"), val: child.engagement.attention },
                  { label: t("إتمام المهام", "Task completion"), val: child.engagement.taskCompletion },
                ].map((bar, i) => (
                  <div key={i}>
                    <div className="mb-1 flex justify-between text-xs font-semibold">
                      <span>{bar.label}</span>
                      <span>{bar.val}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full bg-juzour-gold transition-all"
                        style={{ width: `${bar.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-card-border bg-card p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <div className="rounded-lg bg-juzour-gold/20 p-1.5 text-juzour-green dark:text-juzour-gold">
                  <FileText className="h-4 w-4" />
                </div>
                <h2 className="text-base font-bold">{t("الواجبات", "Homework")}</h2>
              </div>
              <div className="mb-4 flex flex-wrap gap-2 text-xs font-bold">
                <span className="rounded-lg bg-surface px-2.5 py-1">
                  {t(`${child.homeworks.length} واجبات`, `${child.homeworks.length} homework`)}
                </span>
                <span className="rounded-lg bg-juzour-sage/30 px-2.5 py-1 text-juzour-green dark:text-juzour-sage">
                  {t(`${submittedCount} تم تسليمها`, `${submittedCount} submitted`)}
                </span>
                {remainingCount > 0 && (
                  <span className="rounded-lg bg-juzour-gold/25 px-2.5 py-1 text-juzour-ink dark:text-juzour-gold">
                    {t(`${remainingCount} متبقية`, `${remainingCount} remaining`)}
                  </span>
                )}
              </div>
              <div className="space-y-3">
                {child.homeworks.map((hw: any, i: number) => (
                  <div key={i} className="flex items-start justify-between gap-3 border-b border-card-border/60 pb-2.5 last:border-0 last:pb-0">
                    <div>
                      <div className="text-sm font-bold">
                        {t(hw.subjectAr, hw.subjectEn)} • {t(hw.titleAr, hw.titleEn)}
                      </div>
                      <div className="text-xs text-text-muted">
                        {t("آخر موعد:", "Due")} {hw.dueDate} {hw.score ? `• ${hw.score}` : ""}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${
                        hw.status === "NOT_SUBMITTED"
                          ? "bg-juzour-brick/15 text-juzour-brick dark:text-red-300"
                          : "bg-juzour-sage/30 text-juzour-green dark:text-juzour-sage"
                      }`}
                    >
                      {hw.status === "GRADED"
                        ? t("تم التصحيح", "Graded")
                        : hw.status === "SUBMITTED"
                        ? t("تم التسليم", "Submitted")
                        : t("لم يُسلّم", "Not submitted")}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {child.flags.length === 0 ? (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-juzour-green/30 bg-juzour-sage/25 py-3.5 text-sm font-bold text-juzour-green dark:text-juzour-sage">
                <ShieldCheck className="h-5 w-5" />
                {t("كل شيء ممتاز اليوم — لا توجد ملاحظات", "All good today — no flags")}
              </div>
            ) : (
              <section className="rounded-2xl border border-juzour-brick/30 bg-juzour-brick/10 p-4">
                <div className="mb-2 flex items-center gap-2 text-juzour-brick dark:text-red-300">
                  <AlertTriangle className="h-4 w-4" />
                  <h2 className="text-base font-bold">{t("يحتاج انتباهك", "Needs your attention")}</h2>
                </div>
                <ul className="space-y-1.5 text-xs font-semibold">
                  {child.flags.map((f: string, i: number) => (
                    <li key={i}>• {f}</li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onChange={setActiveTab}
        unreadChatCount={unreadChatCount}
      />
    </div>
  );
}