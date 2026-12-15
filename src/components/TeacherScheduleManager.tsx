"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/Providers";
import { Plus, Trash2, Clock } from "lucide-react";

const DAYS = [
  { key: "SUN", ar: "الأحد", en: "Sunday" },
  { key: "MON", ar: "الإثنين", en: "Monday" },
  { key: "TUE", ar: "الثلاثاء", en: "Tuesday" },
  { key: "WED", ar: "الأربعاء", en: "Wednesday" },
  { key: "THU", ar: "الخميس", en: "Thursday" },
];

export function TeacherScheduleManager({
  classrooms,
  subjects,
  onSaved,
}: {
  classrooms: any[];
  subjects: any[];
  onSaved: (msg: string) => void;
}) {
  const { t } = useLanguage();
  const [slots, setSlots] = useState<any[]>([]);
  const [classroomId, setClassroomId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState("SUN");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("09:45");
  const [teacherName, setTeacherName] = useState("");

  useEffect(() => {
    if (!classroomId && classrooms[0]) setClassroomId(classrooms[0].id);
    if (!subjectId && subjects[0]) setSubjectId(subjects[0].id);
  }, [classrooms, subjects, classroomId, subjectId]);

  const loadSlots = async () => {
    const res = await fetch("/api/schedule");
    if (res.ok) {
      const data = await res.json();
      setSlots(data.slots || []);
    }
  };

  useEffect(() => {
    loadSlots();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classroomId || !subjectId) return;

    const res = await fetch("/api/schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        classroomId,
        subjectId,
        dayOfWeek,
        startTime,
        endTime,
        teacherName,
      }),
    });

    if (res.ok) {
      setTeacherName("");
      await loadSlots();
      onSaved(t("تم إضافة الحصة للجدول الدراسي", "Schedule slot added"));
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/schedule?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadSlots();
      onSaved(t("تم حذف الحصة من الجدول", "Schedule slot removed"));
    }
  };

  const getDayName = (key: string) => {
    const d = DAYS.find((item) => item.key === key);
    return d ? t(d.ar, d.en) : key;
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <form onSubmit={handleAdd} className="space-y-4 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
        <h2 className="text-base font-bold">{t("إضافة حصة للجدول الأسبوعي", "Add Weekly Schedule Slot")}</h2>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold">{t("الفصل", "Classroom")}</label>
            <select
              value={classroomId}
              onChange={(e) => setClassroomId(e.target.value)}
              className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
            >
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {t(c.nameAr, c.nameEn)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold">{t("المادة", "Subject")}</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {t(sub.nameAr, sub.nameEn)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold">{t("اليوم", "Day")}</label>
            <select
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(e.target.value)}
              className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
            >
              {DAYS.map((d) => (
                <option key={d.key} value={d.key}>
                  {t(d.ar, d.en)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold">{t("من الساعة", "Start Time")}</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold">{t("إلى الساعة", "End Time")}</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold">{t("اسم المعلم (اختياري)", "Teacher Name")}</label>
            <input
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              placeholder={t("مثال: أ. أحمد محمود", "e.g., Mr. Ahmed")}
              className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
            />
          </div>
        </div>

        <button
          type="submit"
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-juzour-green py-2.5 text-xs font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
        >
          <Plus className="h-4 w-4" />
          {t("إضافة للجدول", "Add to Schedule")}
        </button>
      </form>

      <div className="space-y-2.5">
        {slots.map((slot) => (
          <div
            key={slot.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-card-border bg-card p-3.5 text-xs"
          >
            <div>
              <span className="font-bold text-juzour-green dark:text-juzour-gold">
                {getDayName(slot.dayOfWeek)} • {t(slot.classroom.nameAr, slot.classroom.nameEn)}
              </span>
              <div className="mt-0.5 text-sm font-bold">
                {t(slot.subject.nameAr, slot.subject.nameEn)}
                {slot.teacherName ? ` (${slot.teacherName})` : ""}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span
                className="flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1 font-bold"
                dir="ltr"
              >
                <Clock className="h-3.5 w-3.5" />
                {slot.startTime} - {slot.endTime}
              </span>
              <button
                type="button"
                onClick={() => handleDelete(slot.id)}
                className="rounded-lg p-1.5 text-juzour-brick hover:bg-juzour-brick/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}