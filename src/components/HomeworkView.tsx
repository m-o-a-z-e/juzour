"use client";

import { useState } from "react";
import { useLanguage } from "./Providers";
import { StudentReport } from "@/data/mockData";
import { CheckCircle2, Clock, Award } from "lucide-react";

type FilterType = "ALL" | "PENDING" | "GRADED";

export function HomeworkView({ child }: { child: StudentReport }) {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<FilterType>("ALL");

  const filtered = child.homeworks.filter((hw) => {
    if (filter === "PENDING") return hw.status === "NOT_SUBMITTED";
    if (filter === "GRADED") return hw.status === "GRADED";
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-juzour-green dark:text-juzour-gold">
          {t("متابعة الواجبات", "Homework Tracking")}
        </h1>
        <span className="text-xs font-bold text-text-muted">
          {t(child.nameAr, child.nameEn)}
        </span>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {[
          { key: "ALL" as FilterType, ar: "الكل", en: "All" },
          { key: "PENDING" as FilterType, ar: "لم يُسلّم", en: "Not Submitted" },
          { key: "GRADED" as FilterType, ar: "تم التصحيح", en: "Graded" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
              filter === tab.key
                ? "border-juzour-green bg-juzour-green text-white dark:border-juzour-gold dark:bg-juzour-gold dark:text-juzour-ink"
                : "border-card-border bg-card text-text-main hover:border-juzour-green"
            }`}
          >
            {t(tab.ar, tab.en)}
          </button>
        ))}
      </div>

      {/* Homework List (Read-Only for Parent) */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-card-border bg-card p-6 text-center text-xs text-text-muted">
            {t("لا توجد واجبات في هذا القسم", "No homework in this category")}
          </div>
        ) : (
          filtered.map((hw, i) => (
            <div key={i} className="rounded-2xl border border-card-border bg-card p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-juzour-green dark:text-juzour-gold">
                    {t(hw.subjectAr, hw.subjectEn)}
                  </span>
                  <h3 className="mt-0.5 text-sm font-bold">{t(hw.titleAr, hw.titleEn)}</h3>
                  <div className="mt-1.5 flex items-center gap-1.5 text-xs text-text-muted">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      {t("آخر موعد:", "Due:")} {hw.dueDate}
                    </span>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${
                    hw.status === "NOT_SUBMITTED"
                      ? "bg-juzour-brick/15 text-juzour-brick dark:bg-juzour-brick/30 dark:text-red-300"
                      : "bg-juzour-sage/30 text-juzour-green dark:bg-juzour-green/40 dark:text-juzour-sage"
                  }`}
                >
                  {hw.status === "GRADED"
                    ? t("تم التصحيح", "Graded")
                    : hw.status === "SUBMITTED"
                    ? t("تم التسليم", "Submitted")
                    : t("لم يُسلّم", "Not submitted")}
                </span>
              </div>

              {hw.score && (
                <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-juzour-sage/20 px-3 py-2 text-xs font-bold text-juzour-green dark:bg-juzour-green/30 dark:text-juzour-sage">
                  <Award className="h-4 w-4" />
                  <span>
                    {t("الدرجة:", "Score:")} {hw.score}
                  </span>
                </div>
              )}

              {hw.status === "SUBMITTED" && !hw.score && (
                <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-text-muted">
                  <CheckCircle2 className="h-4 w-4 text-juzour-green dark:text-juzour-sage" />
                  <span>{t("في انتظار تصحيح المعلم", "Waiting for teacher grading")}</span>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}