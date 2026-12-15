"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/Providers";
import { Calendar, Clock, User } from "lucide-react";

const DAYS = [
  { key: "ALL", ar: "الكل", en: "All" },
  { key: "SUN", ar: "الأحد", en: "Sun" },
  { key: "MON", ar: "الإثنين", en: "Mon" },
  { key: "TUE", ar: "الثلاثاء", en: "Tue" },
  { key: "WED", ar: "الأربعاء", en: "Wed" },
  { key: "THU", ar: "الخميس", en: "Thu" },
];

export function ScheduleView({ classroomId }: { classroomId?: string }) {
  const { t } = useLanguage();
  const [slots, setSlots] = useState<any[]>([]);
  const [selectedDay, setSelectedDay] = useState("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSchedule = async () => {
      setLoading(true);
      const url = classroomId ? `/api/schedule?classroomId=${classroomId}` : "/api/schedule";
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setSlots(data.slots || []);
      }
      setLoading(false);
    };
    loadSchedule();
  }, [classroomId]);

  const getDayLabel = (dayKey: string) => {
    const found = DAYS.find((d) => d.key === dayKey);
    return found ? t(found.ar, found.en) : dayKey;
  };

  const visibleDays =
    selectedDay === "ALL"
      ? DAYS.filter((d) => d.key !== "ALL" && slots.some((s) => s.dayOfWeek === d.key))
      : DAYS.filter((d) => d.key === selectedDay);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold text-juzour-green dark:text-juzour-gold">
          {t("الجدول الدراسي الأسبوعي", "Weekly Class Schedule")}
        </h2>
        <p className="text-xs text-text-muted">
          {t("محدث مباشرة من إدارة المدرسة والمعلمين", "Synced live from school timetable")}
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {DAYS.map((day) => (
          <button
            key={day.key}
            onClick={() => setSelectedDay(day.key)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              selectedDay === day.key
                ? "bg-juzour-green text-white dark:bg-juzour-gold dark:text-juzour-ink"
                : "border border-card-border bg-card text-text-muted hover:text-text-main"
            }`}
          >
            {t(day.ar, day.en)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-text-muted">
          {t("جاري تحميل الجدول...", "Loading schedule...")}
        </div>
      ) : slots.length === 0 ? (
        <div className="rounded-2xl border border-card-border bg-card p-8 text-center">
          <Calendar className="mx-auto mb-2 h-8 w-8 text-text-muted/50" />
          <p className="text-sm font-bold">{t("لم يتم إضافة حصص للجدول بعد", "No schedule slots added yet")}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleDays.map((day) => {
            const daySlots = slots.filter((s) => s.dayOfWeek === day.key);
            if (daySlots.length === 0) {
              return (
                <div
                  key={day.key}
                  className="rounded-2xl border border-card-border bg-card p-6 text-center text-xs text-text-muted"
                >
                  {t(`لا توجد حصص يوم ${day.ar}`, `No classes on ${day.en}`)}
                </div>
              );
            }

            return (
              <section key={day.key} className="space-y-2.5 rounded-2xl border border-card-border bg-card p-4 shadow-sm">
                <h3 className="border-b border-card-border pb-2 text-sm font-extrabold text-juzour-green dark:text-juzour-gold">
                  {getDayLabel(day.key)}
                </h3>
                <div className="space-y-2.5">
                  {daySlots.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-card-border/70 bg-surface p-3"
                    >
                      <div>
                        <div className="text-sm font-bold">
                          {t(slot.subject.nameAr, slot.subject.nameEn)}
                        </div>
                        {slot.teacherName && (
                          <div className="mt-0.5 flex items-center gap-1 text-xs text-text-muted">
                            <User className="h-3 w-3" />
                            <span>{slot.teacherName}</span>
                          </div>
                        )}
                      </div>
                      <div
                        className="flex items-center gap-1.5 rounded-lg bg-juzour-sage/25 px-2.5 py-1 text-xs font-bold text-juzour-green dark:text-juzour-sage"
                        dir="ltr"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>
                          {slot.startTime} - {slot.endTime}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}