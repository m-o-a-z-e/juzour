"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { useLanguage } from "@/components/Providers";
import {
  CheckCircle2,
  XCircle,
  ExternalLink,
  Save,
  Eye,
  ClipboardCheck,
  Users,
  BookOpen,
  Plus,
  Trash2,
} from "lucide-react";

interface TeacherGradingSheetProps {
  students: any[];
  subjects: any[];
  classrooms: any[];
  homeworks: any[];
  lessons: any[];
  assignments: any[];
  isAdmin: boolean;
  onSaved: (msg: string) => void;
  onRefresh: () => Promise<void>;
}

type SheetMode = "homework" | "daily" | "lessons";

export function TeacherGradingSheet({
  students,
  subjects,
  classrooms,
  homeworks,
  lessons,
  assignments,
  isAdmin,
  onSaved,
  onRefresh,
}: TeacherGradingSheetProps) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<SheetMode>("homework");

  const [selectedHwId, setSelectedHwId] = useState("");
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});
  const [savingStudentId, setSavingStudentId] = useState<string | null>(null);

  const [dailySubjectId, setDailySubjectId] = useState("");
  const [dailyRows, setDailyRows] = useState<
    Record<
      string,
      {
        status: string;
        participation: number;
        attention: number;
        taskCompletion: number;
      }
    >
  >({});
  const [savingBulk, setSavingBulk] = useState(false);

  const [lessonClassroomId, setLessonClassroomId] = useState("");
  const [lessonSubjectId, setLessonSubjectId] = useState("");
  const [lessonTitleAr, setLessonTitleAr] = useState("");
  const [lessonTitleEn, setLessonTitleEn] = useState("");
  const [lessonDate, setLessonDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [savingLesson, setSavingLesson] = useState(false);

  useEffect(() => {
    if (!selectedHwId && homeworks.length > 0) {
      setSelectedHwId(homeworks[0].id);
    }
  }, [homeworks, selectedHwId]);

  useEffect(() => {
    if (!dailySubjectId && subjects.length > 0) {
      setDailySubjectId(subjects[0].id);
    }
  }, [subjects, dailySubjectId]);

  useEffect(() => {
    if (!lessonClassroomId && classrooms.length > 0) {
      setLessonClassroomId(classrooms[0].id);
    }
  }, [classrooms, lessonClassroomId]);

  const lessonScopedSubjects = useMemo(() => {
    if (isAdmin || !lessonClassroomId) return subjects;
    return assignments
      .filter((a) => a.classroomId === lessonClassroomId)
      .map((a) => a.subject);
  }, [isAdmin, lessonClassroomId, assignments, subjects]);

  useEffect(() => {
    if (
      lessonScopedSubjects.length > 0 &&
      !lessonScopedSubjects.some((s) => s.id === lessonSubjectId)
    ) {
      setLessonSubjectId(lessonScopedSubjects[0].id);
    }
  }, [lessonScopedSubjects, lessonSubjectId]);

  const selectedHw = homeworks.find((h) => h.id === selectedHwId) || homeworks[0];

  useEffect(() => {
    if (!selectedHw) return;
    const nextScores: Record<string, string> = {};
    const nextFeedbacks: Record<string, string> = {};

    students.forEach((st) => {
      const sub = selectedHw.submissions?.find((s: any) => s.studentId === st.id);
      if (sub?.score !== null && sub?.score !== undefined) {
        nextScores[st.id] = String(sub.score);
      } else if (sub?.autoScore !== null && sub?.autoScore !== undefined) {
        nextScores[st.id] = String(sub.autoScore);
      } else {
        nextScores[st.id] = "";
      }
      nextFeedbacks[st.id] = sub?.teacherFeedback || "";
    });

    setScores(nextScores);
    setFeedbacks(nextFeedbacks);
  }, [selectedHwId, homeworks, students]);

  useEffect(() => {
    if (!dailySubjectId || students.length === 0) return;
    const nextRows: typeof dailyRows = {};

    students.forEach((st) => {
      const att = st.attendances?.find((a: any) => a.subjectId === dailySubjectId);
      const eng = st.engagements?.[0];
      nextRows[st.id] = {
        status: att?.status || "ON_TIME",
        participation: eng?.participation ?? 90,
        attention: eng?.attention ?? 90,
        taskCompletion: eng?.taskCompletion ?? 100,
      };
    });

    setDailyRows(nextRows);
  }, [dailySubjectId, students]);

  const handleSaveGrade = async (studentId: string) => {
    if (!selectedHw) return;
    const rawScore = scores[studentId];
    if (rawScore === "" || isNaN(Number(rawScore))) return;

    setSavingStudentId(studentId);
    const res = await fetch("/api/teacher/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "GRADE_SUBMISSION",
        homeworkId: selectedHw.id,
        studentId,
        score: Number(rawScore),
        teacherFeedback: feedbacks[studentId] || "",
      }),
    });

    if (res.ok) {
      await onRefresh();
      onSaved(t("تم اعتماد الدرجة وحفظها للطالب وولي الأمر", "Grade saved and synced"));
    }
    setSavingStudentId(null);
  };

  const updateDailyRow = (
    studentId: string,
    patch: Partial<{
      status: string;
      participation: number;
      attention: number;
      taskCompletion: number;
    }>
  ) => {
    setDailyRows((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], ...patch },
    }));
  };

  const handleSaveBulkDaily = async () => {
    if (!dailySubjectId) return;
    setSavingBulk(true);

    const records = students.map((st) => ({
      studentId: st.id,
      ...(dailyRows[st.id] || {
        status: "ON_TIME",
        participation: 90,
        attention: 90,
        taskCompletion: 100,
      }),
    }));

    const res = await fetch("/api/teacher/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "BULK_DAILY",
        subjectId: dailySubjectId,
        records,
      }),
    });

    if (res.ok) {
      await onRefresh();
      onSaved(t("تم حفظ شيت الحضور والتفاعل للفصل بالكامل", "Class daily sheet saved"));
    }
    setSavingBulk(false);
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonClassroomId || !lessonSubjectId || !lessonTitleAr.trim()) return;

    setSavingLesson(true);
    const res = await fetch("/api/teacher/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "CREATE_LESSON",
        classroomId: lessonClassroomId,
        subjectId: lessonSubjectId,
        titleAr: lessonTitleAr,
        titleEn: lessonTitleEn,
        date: lessonDate,
      }),
    });

    if (res.ok) {
      setLessonTitleAr("");
      setLessonTitleEn("");
      await onRefresh();
      onSaved(t("تم تسجيل درس اليوم وسيظهر لولي الأمر فوراً", "Lesson saved and synced to parents"));
    }
    setSavingLesson(false);
  };

  const handleDeleteLesson = async (lessonId: string) => {
    const res = await fetch("/api/teacher/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "DELETE_LESSON",
        lessonId,
      }),
    });

    if (res.ok) {
      await onRefresh();
      onSaved(t("تم حذف الدرس", "Lesson removed"));
    }
  };

  const questions = selectedHw?.questionsJson ? JSON.parse(selectedHw.questionsJson) : [];
  const hwStudents = selectedHw
    ? students.filter((s) => s.classroomId === selectedHw.classroomId)
    : students;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-card-border bg-card p-1.5">
        <button
          type="button"
          onClick={() => setMode("homework")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition ${
            mode === "homework"
              ? "bg-juzour-green text-white dark:bg-juzour-gold dark:text-juzour-ink"
              : "text-text-muted hover:text-text-main"
          }`}
        >
          <ClipboardCheck className="h-4 w-4" />
          {t("تصحيح الواجبات", "Homework Grading")}
        </button>

        <button
          type="button"
          onClick={() => setMode("daily")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition ${
            mode === "daily"
              ? "bg-juzour-green text-white dark:bg-juzour-gold dark:text-juzour-ink"
              : "text-text-muted hover:text-text-main"
          }`}
        >
          <Users className="h-4 w-4" />
          {t("الحضور والتفاعل", "Daily Sheet")}
        </button>

        <button
          type="button"
          onClick={() => setMode("lessons")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition ${
            mode === "lessons"
              ? "bg-juzour-green text-white dark:bg-juzour-gold dark:text-juzour-ink"
              : "text-text-muted hover:text-text-main"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          {t("دروس اليوم", "Today's Lessons")}
        </button>
      </div>

      {mode === "homework" && (
        <div className="space-y-4 rounded-2xl border border-card-border bg-card p-4 shadow-sm">
          {homeworks.length === 0 ? (
            <div className="py-10 text-center text-sm text-text-muted">
              {t("لا توجد واجبات منشورة للتصحيح بعد", "No homeworks published yet")}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-[240px] flex-1">
                  <label className="mb-1 block text-xs font-bold">
                    {t("اختر الواجب للتصحيح", "Select Homework to Grade")}
                  </label>
                  <select
                    value={selectedHw?.id || ""}
                    onChange={(e) => {
                      setSelectedHwId(e.target.value);
                      setExpandedStudentId(null);
                    }}
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm font-semibold"
                  >
                    {homeworks.map((hw) => (
                      <option key={hw.id} value={hw.id}>
                        {t(hw.subject.nameAr, hw.subject.nameEn)} — {hw.titleAr} (
                        {hw.submissions?.length || 0} {t("تسليم", "sub")})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedHw && (
                  <div className="flex gap-2 text-xs font-bold">
                    <span className="rounded-xl bg-surface px-3 py-2">
                      {t("الدرجة العظمى:", "Max:")} {selectedHw.maxScore}
                    </span>
                    <span className="rounded-xl bg-juzour-sage/25 px-3 py-2 text-juzour-green dark:text-juzour-sage">
                      {t("سلّموا:", "Submitted:")} {selectedHw.submissions?.length || 0} /{" "}
                      {hwStudents.length}
                    </span>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto rounded-xl border border-card-border">
                <table className="w-full min-w-[640px] border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-card-border bg-surface text-start font-bold text-text-muted">
                      <th className="p-3 text-start">{t("الطالب", "Student")}</th>
                      <th className="p-3 text-start">{t("الحالة", "Status")}</th>
                      <th className="p-3 text-start">{t("الإجابات والملف", "Answers & File")}</th>
                      <th className="p-3 text-start">{t("الدرجة", "Score")}</th>
                      <th className="p-3 text-start">{t("اعتماد", "Save")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hwStudents.map((st) => {
                      const sub = selectedHw?.submissions?.find((s: any) => s.studentId === st.id);
                      const status = sub?.status || "NOT_SUBMITTED";
                      const isExpanded = expandedStudentId === st.id;
                      const studentAnswers = sub?.answersJson ? JSON.parse(sub.answersJson) : {};

                      return (
                        <Fragment key={st.id}>
                          <tr className="border-b border-card-border/70 last:border-0">
                            <td className="p-3">
                              <div className="font-bold">{t(st.user.nameAr, st.user.nameEn)}</div>
                              <div className="text-[11px] text-text-muted">{st.user.email}</div>
                            </td>

                            <td className="p-3">
                              <span
                                className={`inline-block rounded-lg px-2 py-1 text-[11px] font-bold ${
                                  status === "GRADED"
                                    ? "bg-juzour-sage/30 text-juzour-green dark:text-juzour-sage"
                                    : status === "SUBMITTED"
                                    ? "bg-juzour-gold/25 text-juzour-ink dark:text-juzour-gold"
                                    : "bg-juzour-brick/15 text-juzour-brick dark:text-red-300"
                                }`}
                              >
                                {status === "GRADED"
                                  ? t("تم التصحيح", "Graded")
                                  : status === "SUBMITTED"
                                  ? t("بانتظار التصحيح", "Needs Review")
                                  : t("لم يُسلّم", "Not Submitted")}
                              </span>
                              {sub?.autoScore != null && (
                                <div className="mt-1 text-[10px] font-semibold text-text-muted">
                                  MCQ: {sub.autoScore}
                                </div>
                              )}
                            </td>

                            <td className="p-3">
                              <button
                                type="button"
                                onClick={() => setExpandedStudentId(isExpanded ? null : st.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-card-border bg-surface px-2.5 py-1.5 font-bold hover:border-juzour-green dark:hover:border-juzour-gold"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                {isExpanded
                                  ? t("إخفاء", "Hide")
                                  : sub
                                  ? t("عرض الحل والملاحظة", "View & Feedback")
                                  : t("إضافة ملاحظة", "Add Note")}
                              </button>
                            </td>

                            <td className="p-3">
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  step="0.5"
                                  min={0}
                                  max={selectedHw?.maxScore || 100}
                                  value={scores[st.id] ?? ""}
                                  onChange={(e) =>
                                    setScores((prev) => ({ ...prev, [st.id]: e.target.value }))
                                  }
                                  placeholder="0"
                                  className="w-16 rounded-lg border border-card-border bg-surface px-2 py-1.5 font-bold"
                                />
                                <span className="text-text-muted">/ {selectedHw?.maxScore}</span>
                              </div>
                            </td>

                            <td className="p-3">
                              <button
                                type="button"
                                disabled={savingStudentId === st.id || scores[st.id] === ""}
                                onClick={() => handleSaveGrade(st.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-juzour-green px-3 py-1.5 font-bold text-white hover:opacity-90 disabled:opacity-40 dark:bg-juzour-gold dark:text-juzour-ink"
                              >
                                <Save className="h-3.5 w-3.5" />
                                {savingStudentId === st.id
                                  ? t("حفظ...", "Saving...")
                                  : t("حفظ", "Save")}
                              </button>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="border-b border-card-border bg-surface/60">
                              <td colSpan={5} className="space-y-3 p-4">
                                {questions.length > 0 && (
                                  <div className="space-y-2">
                                    <div className="font-bold text-juzour-green dark:text-juzour-gold">
                                      {t("إجابات الطالب على الأسئلة:", "Student Answers:")}
                                    </div>
                                    {questions.map((q: any, qIdx: number) => {
                                      const ans = studentAnswers[q.id];
                                      if (q.type === "MCQ") {
                                        const isCorrect =
                                          ans !== undefined && Number(ans) === Number(q.correctIndex);
                                        return (
                                          <div
                                            key={q.id}
                                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-card-border bg-card p-3"
                                          >
                                            <div>
                                              <div className="font-bold">
                                                {qIdx + 1}. {q.text}
                                              </div>
                                              <div className="mt-1 text-text-muted">
                                                {t("اختيار الطالب:", "Chosen:")}{" "}
                                                <span className="font-bold text-text-main">
                                                  {ans !== undefined
                                                    ? q.options[Number(ans)]
                                                    : t("لم يجب", "Unanswered")}
                                                </span>
                                                {!isCorrect && (
                                                  <span className="ms-2 text-juzour-green dark:text-juzour-sage">
                                                    ({t("الصح:", "Correct:")}{" "}
                                                    {q.options[Number(q.correctIndex)]})
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                            {isCorrect ? (
                                              <span className="inline-flex items-center gap-1 font-bold text-juzour-green dark:text-juzour-sage">
                                                <CheckCircle2 className="h-4 w-4" />
                                                {q.points}/{q.points}
                                              </span>
                                            ) : (
                                              <span className="inline-flex items-center gap-1 font-bold text-juzour-brick dark:text-red-300">
                                                <XCircle className="h-4 w-4" />
                                                0/{q.points}
                                              </span>
                                            )}
                                          </div>
                                        );
                                      }

                                      return (
                                        <div
                                          key={q.id}
                                          className="space-y-1.5 rounded-xl border border-card-border bg-card p-3"
                                        >
                                          <div className="flex justify-between font-bold">
                                            <span>
                                              {qIdx + 1}. {q.text}
                                            </span>
                                            <span className="text-juzour-gold">
                                              {t("مقالي", "Essay")} ({q.points} {t("درجة", "pts")})
                                            </span>
                                          </div>
                                          <div className="rounded-lg bg-surface p-2.5 leading-relaxed">
                                            {ans || t("لم يكتب الطالب إجابة", "No answer written")}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                                {sub?.fileUrl && (
                                  <div className="flex items-center justify-between rounded-xl border border-card-border bg-card px-3 py-2">
                                    <span className="font-bold">
                                      {t("الملف المرفق من الطالب:", "Student Uploaded File:")}
                                    </span>
                                    <a
                                      href={sub.fileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 font-bold text-juzour-green underline dark:text-juzour-gold"
                                    >
                                      <ExternalLink className="h-3.5 w-3.5" />
                                      {t("فتح / تحميل الحل", "Open Solution File")}
                                    </a>
                                  </div>
                                )}

                                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                                  <div className="flex-1">
                                    <label className="mb-1 block text-[11px] font-bold">
                                      {t(
                                        "ملاحظة المعلم (تظهر للطالب عند مراجعة الواجب)",
                                        "Teacher Feedback (Visible to Student)"
                                      )}
                                    </label>
                                    <input
                                      value={feedbacks[st.id] || ""}
                                      onChange={(e) =>
                                        setFeedbacks((prev) => ({
                                          ...prev,
                                          [st.id]: e.target.value,
                                        }))
                                      }
                                      placeholder={t(
                                        "مثال: ممتاز جداً، راجع السؤال التاني",
                                        "e.g., Great work, review Q2"
                                      )}
                                      className="w-full rounded-xl border border-card-border bg-card px-3 py-2 text-xs"
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    disabled={savingStudentId === st.id || scores[st.id] === ""}
                                    onClick={() => handleSaveGrade(st.id)}
                                    className="rounded-xl bg-juzour-green px-4 py-2 font-bold text-white hover:opacity-90 disabled:opacity-40 dark:bg-juzour-gold dark:text-juzour-ink"
                                  >
                                    {t("حفظ الدرجة والملاحظة", "Save Grade & Feedback")}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {mode === "daily" && (
        <div className="space-y-4 rounded-2xl border border-card-border bg-card p-4 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-[220px] flex-1">
              <label className="mb-1 block text-xs font-bold">{t("المادة", "Subject")}</label>
              <select
                value={dailySubjectId}
                onChange={(e) => setDailySubjectId(e.target.value)}
                className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm font-semibold"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {t(sub.nameAr, sub.nameEn)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={savingBulk}
              onClick={handleSaveBulkDaily}
              className="inline-flex items-center gap-2 rounded-xl bg-juzour-green px-5 py-2.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50 dark:bg-juzour-gold dark:text-juzour-ink"
            >
              <Save className="h-4 w-4" />
              {savingBulk
                ? t("جاري الحفظ...", "Saving...")
                : t("حفظ شيت اليوم للفصل بالكامل", "Save Entire Class Sheet")}
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-card-border">
            <table className="w-full min-w-[660px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-card-border bg-surface font-bold text-text-muted">
                  <th className="p-3 text-start">{t("الطالب", "Student")}</th>
                  <th className="p-3 text-start">{t("الحضور", "Attendance")}</th>
                  <th className="p-3 text-start">{t("المشاركة %", "Part. %")}</th>
                  <th className="p-3 text-start">{t("الانتباه %", "Attn. %")}</th>
                  <th className="p-3 text-start">{t("المهام %", "Tasks %")}</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st) => {
                  const row = dailyRows[st.id] || {
                    status: "ON_TIME",
                    participation: 90,
                    attention: 90,
                    taskCompletion: 100,
                  };

                  return (
                    <tr key={st.id} className="border-b border-card-border/70 last:border-0">
                      <td className="p-3 font-bold">{t(st.user.nameAr, st.user.nameEn)}</td>
                      <td className="p-3">
                        <div className="flex gap-1">
                          {[
                            { key: "ON_TIME", ar: "حاضر", en: "On time" },
                            { key: "LATE", ar: "متأخر", en: "Late" },
                            { key: "ABSENT", ar: "غائب", en: "Absent" },
                          ].map((opt) => (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => updateDailyRow(st.id, { status: opt.key })}
                              className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                                row.status === opt.key
                                  ? opt.key === "ABSENT"
                                    ? "bg-juzour-brick text-white"
                                    : opt.key === "LATE"
                                    ? "bg-juzour-gold text-juzour-ink"
                                    : "bg-juzour-green text-white dark:bg-juzour-sage dark:text-juzour-ink"
                                  : "border border-card-border bg-surface text-text-muted"
                              }`}
                            >
                              {t(opt.ar, opt.en)}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={5}
                          value={row.participation}
                          onChange={(e) =>
                            updateDailyRow(st.id, { participation: Number(e.target.value) })
                          }
                          className="w-16 rounded-lg border border-card-border bg-surface px-2 py-1 font-bold"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={5}
                          value={row.attention}
                          onChange={(e) =>
                            updateDailyRow(st.id, { attention: Number(e.target.value) })
                          }
                          className="w-16 rounded-lg border border-card-border bg-surface px-2 py-1 font-bold"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={5}
                          value={row.taskCompletion}
                          onChange={(e) =>
                            updateDailyRow(st.id, { taskCompletion: Number(e.target.value) })
                          }
                          className="w-16 rounded-lg border border-card-border bg-surface px-2 py-1 font-bold"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {mode === "lessons" && (
        <div className="space-y-4">
          <form onSubmit={handleCreateLesson} className="space-y-4 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
            <div>
              <h2 className="text-base font-bold">{t("تسجيل درس اليوم", "Log Today's Lesson")}</h2>
              <p className="text-xs text-text-muted">
                {t(
                  "يظهر عنوان الدرس مباشرة في كارت دروس اليوم داخل بورتال ولي الأمر",
                  "The lesson title appears immediately in the parent portal daily report"
                )}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold">{t("الفصل", "Classroom")}</label>
                <select
                  value={lessonClassroomId}
                  onChange={(e) => setLessonClassroomId(e.target.value)}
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
                  value={lessonSubjectId}
                  onChange={(e) => setLessonSubjectId(e.target.value)}
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                >
                  {lessonScopedSubjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {t(sub.nameAr, sub.nameEn)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">{t("التاريخ", "Date")}</label>
                <input
                  type="date"
                  value={lessonDate}
                  onChange={(e) => setLessonDate(e.target.value)}
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                  required
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold">
                  {t("عنوان الدرس بالعربية", "Lesson Title (Arabic)")}
                </label>
                <input
                  value={lessonTitleAr}
                  onChange={(e) => setLessonTitleAr(e.target.value)}
                  placeholder={t("مثال: الجهاز الهضمي ووظائفه", "e.g., Digestive System")}
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">
                  {t("عنوان الدرس بالإنجليزية (اختياري)", "Lesson Title (English - Optional)")}
                </label>
                <input
                  value={lessonTitleEn}
                  onChange={(e) => setLessonTitleEn(e.target.value)}
                  placeholder="Digestive System"
                  dir="ltr"
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingLesson}
              className="inline-flex items-center gap-1.5 rounded-xl bg-juzour-green px-5 py-2.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50 dark:bg-juzour-gold dark:text-juzour-ink"
            >
              <Plus className="h-4 w-4" />
              {savingLesson ? t("جاري الحفظ...", "Saving...") : t("إضافة الدرس", "Add Lesson")}
            </button>
          </form>

          <div className="space-y-2 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
            <h3 className="text-sm font-bold">
              {t("الدروس المسجلة مؤخراً", "Recently Logged Lessons")} ({lessons.length})
            </h3>
            {lessons.length === 0 ? (
              <p className="py-6 text-center text-xs text-text-muted">
                {t("لم يتم تسجيل أي دروس بعد", "No lessons logged yet")}
              </p>
            ) : (
              <div className="space-y-2">
                {lessons.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-card-border bg-surface px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-bold text-juzour-green dark:text-juzour-gold">
                        {t(lesson.classroom.nameAr, lesson.classroom.nameEn)} •{" "}
                        {t(lesson.subject.nameAr, lesson.subject.nameEn)}
                      </span>
                      <div className="mt-0.5 text-sm font-bold">
                        {t(lesson.titleAr, lesson.titleEn)}
                      </div>
                      <div className="text-[11px] text-text-muted" dir="ltr">
                        {lesson.date}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteLesson(lesson.id)}
                      className="rounded-lg p-1.5 text-juzour-brick hover:bg-juzour-brick/10"
                      title={t("حذف الدرس", "Delete Lesson")}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}