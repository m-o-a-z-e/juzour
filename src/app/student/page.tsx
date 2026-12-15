"use client";

import { useEffect, useState } from "react";
import { TopBar } from "@/components/TopBar";
import { SecureVideoPlayer } from "@/components/SecureVideoPlayer";
import { ScheduleView } from "@/components/ScheduleView";
import { useLanguage } from "@/components/Providers";
import {
  Radio,
  FileText,
  BookOpen,
  Calendar,
  Upload,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Video,
  FileDown,
  Clock,
  Award,
  Link2,
  Send,
  Eye,
} from "lucide-react";

type StudentTab = "live" | "homework" | "materials" | "schedule";

export default function StudentPortal() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<StudentTab>("homework");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

  const [openHomeworkId, setOpenHomeworkId] = useState<string | null>(null);
  const [reviewHomeworkId, setReviewHomeworkId] = useState<string | null>(null);
  const [answersMap, setAnswersMap] = useState<Record<string, Record<string, string | number>>>({});
  const [uploadedFilesMap, setUploadedFilesMap] = useState<Record<string, { url: string; name: string }>>({});
  const [uploadingHwId, setUploadingHwId] = useState<string | null>(null);

  const fetchStudentData = async () => {
    const res = await fetch("/api/student");
    if (res.ok) {
      const json = await res.json();
      setData(json);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchStudentData();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const handleReady = async (sessionId: string) => {
    const res = await fetch("/api/student", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "READY_LIVE",
        studentId: data.student.id,
        sessionId,
      }),
    });
    if (res.ok) {
      showToast(t("تم تسجيل استعدادك للحصة", "You are marked Ready"));
      fetchStudentData();
    }
  };

  const setAnswer = (hwId: string, qId: string, val: string | number) => {
    setAnswersMap((prev) => ({
      ...prev,
      [hwId]: { ...(prev[hwId] || {}), [qId]: val },
    }));
  };

  const handleSolutionFileUpload = async (hwId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingHwId(hwId);
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/upload", { method: "POST", body: formData });
    if (res.ok) {
      const uploaded = await res.json();
      setUploadedFilesMap((prev) => ({ ...prev, [hwId]: { url: uploaded.url, name: uploaded.name } }));
    }
    setUploadingHwId(null);
  };

  const handleSubmitHomework = async (hwId: string) => {
    const res = await fetch("/api/student", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "SUBMIT_HOMEWORK",
        studentId: data.student.id,
        homeworkId: hwId,
        answers: answersMap[hwId] || {},
        fileUrl: uploadedFilesMap[hwId]?.url || null,
      }),
    });

    if (res.ok) {
      const result = await res.json();
      setOpenHomeworkId(null);
      await fetchStudentData();
      setReviewHomeworkId(hwId);
      showToast(
        result.isFullyAutoGraded
          ? t(`تم التسليم والتصحيح التلقائي! درجتك: ${result.autoScore}`, `Submitted & Auto-graded! Score: ${result.autoScore}`)
          : t("تم تسليم الواجب بنجاح", "Homework submitted successfully")
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface text-text-main">
        <TopBar />
        <div className="py-20 text-center text-sm text-text-muted">
          {t("جاري تحميل بورتال الطالب...", "Loading Student Portal...")}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface pb-16 text-text-main">
      <TopBar />

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        <div>
          <h1 className="text-2xl font-extrabold text-juzour-green dark:text-juzour-gold">
            {t("أهلاً،", "Welcome,")} {t(data?.student?.user?.nameAr, data?.student?.user?.nameEn)}
          </h1>
          <p className="text-xs font-semibold text-text-muted">
            {t(data?.student?.classroom?.nameAr, data?.student?.classroom?.nameEn)}
          </p>
        </div>

        {toast && (
          <div className="rounded-xl bg-juzour-green px-4 py-3 text-sm font-bold text-white shadow">
            {toast}
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-card-border bg-card p-1.5 sm:grid-cols-4">
          {[
            { key: "homework" as StudentTab, ar: "الواجبات", en: "Homework", icon: <FileText className="h-4 w-4" /> },
            { key: "materials" as StudentTab, ar: "الماتريال", en: "Materials", icon: <BookOpen className="h-4 w-4" /> },
            { key: "schedule" as StudentTab, ar: "الجدول", en: "Schedule", icon: <Calendar className="h-4 w-4" /> },
            { key: "live" as StudentTab, ar: "الحصص اللايف", en: "Live Classes", icon: <Radio className="h-4 w-4" /> },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                activeTab === tab.key
                  ? "bg-juzour-green text-white dark:bg-juzour-gold dark:text-juzour-ink"
                  : "text-text-muted hover:text-text-main"
              }`}
            >
              {tab.icon}
              <span>{t(tab.ar, tab.en)}</span>
            </button>
          ))}
        </div>

        {activeTab === "schedule" && (
          <ScheduleView classroomId={data?.student?.classroomId} />
        )}

        {activeTab === "homework" && (
          <div className="space-y-4">
            {data?.homeworks?.length === 0 ? (
              <div className="rounded-2xl border border-card-border bg-card p-8 text-center text-sm text-text-muted">
                {t("لا توجد واجبات مطلوبة حالياً", "No homework assigned yet")}
              </div>
            ) : (
              data.homeworks.map((hw: any) => {
                const sub = hw.submissions?.[0];
                const status = sub?.status || "NOT_SUBMITTED";
                const links = hw.linksJson ? JSON.parse(hw.linksJson) : [];
                const questions = hw.questionsJson ? JSON.parse(hw.questionsJson) : [];
                const studentAnswers = sub?.answersJson ? JSON.parse(sub.answersJson) : {};
                const isExpanded = openHomeworkId === hw.id;
                const isReviewOpen = reviewHomeworkId === hw.id;
                const canReview =
                  status !== "NOT_SUBMITTED" &&
                  (questions.length > 0 || sub?.fileUrl || sub?.teacherFeedback);

                const mcqQuestions = questions.filter((q: any) => q.type === "MCQ");
                const correctMcqCount = mcqQuestions.filter(
                  (q: any) =>
                    studentAnswers[q.id] !== undefined &&
                    Number(studentAnswers[q.id]) === Number(q.correctIndex)
                ).length;

                return (
                  <div key={hw.id} className="space-y-3 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-juzour-green dark:text-juzour-gold">
                          {t(hw.subject.nameAr, hw.subject.nameEn)}
                        </span>
                        <h3 className="mt-0.5 text-base font-bold">{t(hw.titleAr, hw.titleEn)}</h3>
                        <p className="mt-1 text-xs text-text-muted">
                          {t("آخر موعد:", "Due:")} {hw.dueDate} • {t("الدرجة الكلية:", "Max Score:")} {hw.maxScore}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${
                          status === "NOT_SUBMITTED"
                            ? "bg-juzour-brick/15 text-juzour-brick dark:bg-juzour-brick/30 dark:text-red-300"
                            : "bg-juzour-sage/30 text-juzour-green dark:bg-juzour-green/40 dark:text-juzour-sage"
                        }`}
                      >
                        {status === "GRADED"
                          ? t("تم التصحيح", "Graded")
                          : status === "SUBMITTED"
                          ? t("تم التسليم", "Submitted")
                          : t("لم يُسلّم", "Not submitted")}
                      </span>
                    </div>

                    {hw.descriptionAr && (
                      <p className="rounded-xl bg-surface p-3 text-xs leading-relaxed text-text-main">
                        {hw.descriptionAr}
                      </p>
                    )}

                    {(hw.attachmentUrl || links.length > 0) && (
                      <div className="flex flex-wrap gap-2">
                        {hw.attachmentUrl && (
                          <a
                            href={hw.attachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-juzour-green/40 bg-juzour-sage/20 px-3 py-1.5 text-xs font-bold text-juzour-green hover:opacity-90 dark:text-juzour-sage"
                          >
                            <FileDown className="h-3.5 w-3.5" />
                            <span>{hw.attachmentName || t("تحميل ملف الواجب", "Download Attachment")}</span>
                          </a>
                        )}

                        {links.map((lnk: any, idx: number) => (
                          <a
                            key={idx}
                            href={lnk.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-card-border bg-surface px-3 py-1.5 text-xs font-bold text-juzour-green hover:border-juzour-green dark:text-juzour-gold"
                          >
                            <Link2 className="h-3.5 w-3.5" />
                            <span>{lnk.label || lnk.url}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    {status === "GRADED" && (
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-juzour-sage/25 px-3.5 py-2.5 text-xs font-bold text-juzour-green dark:text-juzour-sage">
                        <div className="flex items-center gap-2">
                          <Award className="h-4 w-4" />
                          <span>
                            {t("درجتك النهائية:", "Your Score:")} {sub?.score} / {hw.maxScore}
                          </span>
                        </div>
                        {mcqQuestions.length > 0 && (
                          <span>
                            {t(
                              `${correctMcqCount} من ${mcqQuestions.length} صح`,
                              `${correctMcqCount}/${mcqQuestions.length} correct`
                            )}
                          </span>
                        )}
                      </div>
                    )}

                    {status === "SUBMITTED" && (
                      <div className="space-y-1 rounded-xl bg-juzour-sage/20 px-3.5 py-2.5 text-xs font-semibold text-juzour-green dark:text-juzour-sage">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>
                            {t("تم تسليم الواجب بنجاح وفي انتظار مراجعة المعلم", "Submitted and waiting for teacher review")}
                          </span>
                        </div>
                        {sub?.autoScore != null && (
                          <div className="text-[11px]">
                            {t(
                              `درجة أسئلة الاختيار من متعدد: ${sub.autoScore} (${correctMcqCount} من ${mcqQuestions.length} صح)`,
                              `MCQ Auto-Score: ${sub.autoScore} (${correctMcqCount}/${mcqQuestions.length} correct)`
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {canReview && (
                      <button
                        type="button"
                        onClick={() => setReviewHomeworkId(isReviewOpen ? null : hw.id)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-juzour-green/40 bg-surface py-2 text-xs font-bold text-juzour-green transition hover:bg-juzour-sage/15 dark:border-juzour-gold/40 dark:text-juzour-gold"
                      >
                        <Eye className="h-4 w-4" />
                        <span>
                          {isReviewOpen
                            ? t("إخفاء مراجعة الإجابات", "Hide Answer Review")
                            : t("مراجعة إجاباتي (الصح والغلط)", "Review My Answers")}
                        </span>
                      </button>
                    )}

                    {canReview && isReviewOpen && (
                      <div className="space-y-3 border-t border-card-border pt-4">
                        {questions.map((q: any, qIdx: number) => {
                          if (q.type === "MCQ") {
                            const chosen = studentAnswers[q.id];
                            const isAnswered = chosen !== undefined && chosen !== null;
                            const isCorrect = isAnswered && Number(chosen) === Number(q.correctIndex);

                            return (
                              <div
                                key={q.id}
                                className={`space-y-2.5 rounded-xl border p-4 ${
                                  isCorrect
                                    ? "border-juzour-green/40 bg-surface"
                                    : "border-juzour-brick/40 bg-surface"
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="text-sm font-bold">
                                    {qIdx + 1}. {q.text}
                                  </span>
                                  {isCorrect ? (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-juzour-sage/30 px-2 py-0.5 text-[11px] font-bold text-juzour-green dark:text-juzour-sage">
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      {t("إجابة صحيحة", "Correct")} ({q.points}/{q.points})
                                    </span>
                                  ) : (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-juzour-brick/15 px-2 py-0.5 text-[11px] font-bold text-juzour-brick dark:text-red-300">
                                      <XCircle className="h-3.5 w-3.5" />
                                      {t("إجابة خاطئة", "Wrong")} (0/{q.points})
                                    </span>
                                  )}
                                </div>

                                <div className="space-y-1.5 pt-1">
                                  {q.options.map((opt: string, optIdx: number) => {
                                    const isStudentChoice = isAnswered && Number(chosen) === optIdx;
                                    const isRightOption = Number(q.correctIndex) === optIdx;

                                    let styleClass = "border-card-border bg-card text-text-muted";
                                    let badgeText = "";

                                    if (isRightOption && isStudentChoice) {
                                      styleClass =
                                        "border-juzour-green bg-juzour-sage/25 text-juzour-green dark:border-juzour-sage dark:text-juzour-sage";
                                      badgeText = t("إجابتك (صحيحة)", "Your Answer (Correct)");
                                    } else if (isRightOption) {
                                      styleClass =
                                        "border-juzour-green bg-juzour-sage/20 text-juzour-green dark:border-juzour-sage dark:text-juzour-sage";
                                      badgeText = t("الإجابة الصحيحة", "Correct Answer");
                                    } else if (isStudentChoice) {
                                      styleClass =
                                        "border-juzour-brick bg-juzour-brick/10 text-juzour-brick dark:border-red-400 dark:text-red-300";
                                      badgeText = t("إجابتك (خاطئة)", "Your Answer (Wrong)");
                                    }

                                    return (
                                      <div
                                        key={optIdx}
                                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${styleClass}`}
                                      >
                                        <div className="flex items-center gap-2">
                                          {isRightOption ? (
                                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                                          ) : isStudentChoice ? (
                                            <XCircle className="h-4 w-4 shrink-0" />
                                          ) : (
                                            <span className="h-4 w-4 shrink-0" />
                                          )}
                                          <span>{opt}</span>
                                        </div>
                                        {badgeText && (
                                          <span className="shrink-0 text-[10px] font-bold">{badgeText}</span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>

                                {!isAnswered && (
                                  <p className="text-[11px] font-semibold text-juzour-brick dark:text-red-300">
                                    {t("لم تقم باختيار إجابة لهذا السؤال.", "You did not select an answer.")}
                                  </p>
                                )}
                              </div>
                            );
                          }

                          return (
                            <div key={q.id} className="space-y-2 rounded-xl border border-card-border bg-surface p-4">
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-sm font-bold">
                                  {qIdx + 1}. {q.text}
                                </span>
                                <span className="shrink-0 rounded-lg bg-juzour-gold/20 px-2 py-0.5 text-[11px] font-bold text-juzour-ink dark:text-juzour-gold">
                                  {t("مقالي", "Essay")} ({q.points} {t("درجة", "pts")})
                                </span>
                              </div>
                              <div className="rounded-lg border border-card-border bg-card p-3 text-xs leading-relaxed">
                                <span className="mb-1 block text-[11px] font-bold text-text-muted">
                                  {t("إجابتك:", "Your Answer:")}
                                </span>
                                {studentAnswers[q.id] || t("لم يتم كتابة إجابة", "No answer submitted")}
                              </div>
                            </div>
                          );
                        })}

                        {sub?.fileUrl && (
                          <div className="flex items-center justify-between rounded-xl border border-card-border bg-surface px-3.5 py-2.5 text-xs">
                            <span className="font-bold">{t("الملف الذي قمت برفعه:", "Your uploaded file:")}</span>
                            <a
                              href={sub.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-bold text-juzour-green underline dark:text-juzour-gold"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              {t("فتح الملف", "Open File")}
                            </a>
                          </div>
                        )}

                        {sub?.teacherFeedback && (
                          <div className="rounded-xl border border-juzour-gold/40 bg-juzour-gold/15 p-3.5 text-xs">
                            <span className="mb-1 block font-bold text-juzour-ink dark:text-juzour-gold">
                              {t("ملاحظة المعلم:", "Teacher Feedback:")}
                            </span>
                            <p className="leading-relaxed">{sub.teacherFeedback}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {status === "NOT_SUBMITTED" && !isExpanded && (
                      <button
                        onClick={() => setOpenHomeworkId(hw.id)}
                        className="w-full rounded-xl bg-juzour-green py-2.5 text-xs font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
                      >
                        {questions.length > 0
                          ? t(`ابدأ حل الواجب (${questions.length} أسئلة)`, `Start Homework (${questions.length} Questions)`)
                          : t("تسليم حل الواجب", "Submit Homework")}
                      </button>
                    )}

                    {status === "NOT_SUBMITTED" && isExpanded && (
                      <div className="space-y-4 border-t border-card-border pt-4">
                        {questions.map((q: any, qIdx: number) => (
                          <div key={q.id} className="space-y-2.5 rounded-xl border border-card-border bg-surface p-4">
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-sm font-bold">
                                {qIdx + 1}. {q.text}
                              </span>
                              <span className="shrink-0 rounded bg-card px-2 py-0.5 text-[11px] font-bold text-text-muted">
                                {q.points} {t("درجة", "pts")}
                              </span>
                            </div>

                            {q.linkUrl && (
                              <a
                                href={q.linkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-bold text-juzour-green underline dark:text-juzour-gold"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                {t("افتح الرابط المرفق بالسؤال", "Open Question Link")}
                              </a>
                            )}

                            {q.type === "MCQ" ? (
                              <div className="space-y-2 pt-1">
                                {q.options.map((opt: string, optIdx: number) => {
                                  const selected = answersMap[hw.id]?.[q.id] === optIdx;
                                  return (
                                    <label
                                      key={optIdx}
                                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-xs font-semibold transition ${
                                        selected
                                          ? "border-juzour-green bg-juzour-sage/20 dark:border-juzour-gold"
                                          : "border-card-border bg-card"
                                      }`}
                                    >
                                      <input
                                        type="radio"
                                        name={`ans-${hw.id}-${q.id}`}
                                        checked={selected}
                                        onChange={() => setAnswer(hw.id, q.id, optIdx)}
                                        className="h-4 w-4 accent-juzour-green"
                                      />
                                      <span>{opt}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            ) : (
                              <textarea
                                rows={3}
                                value={(answersMap[hw.id]?.[q.id] as string) || ""}
                                onChange={(e) => setAnswer(hw.id, q.id, e.target.value)}
                                placeholder={t("اكتب إجابتك المقالية هنا...", "Write your essay answer here...")}
                                className="w-full rounded-xl border border-card-border bg-card p-3 text-xs"
                              />
                            )}
                          </div>
                        ))}

                        {hw.allowFileUpload && (
                          <div className="rounded-xl border border-card-border bg-surface p-3">
                            {uploadedFilesMap[hw.id] ? (
                              <div className="flex items-center justify-between text-xs font-bold text-juzour-green dark:text-juzour-sage">
                                <span>{uploadedFilesMap[hw.id].name}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setUploadedFilesMap((prev) => {
                                      const copy = { ...prev };
                                      delete copy[hw.id];
                                      return copy;
                                    })
                                  }
                                  className="text-juzour-brick"
                                >
                                  {t("إزالة", "Remove")}
                                </button>
                              </div>
                            ) : (
                              <label className="flex cursor-pointer items-center justify-center gap-2 py-1.5 text-xs font-bold text-juzour-green dark:text-juzour-gold">
                                <Upload className="h-4 w-4" />
                                <span>
                                  {uploadingHwId === hw.id
                                    ? t("جاري الرفع...", "Uploading...")
                                    : t("إرفاق صورة أو ملف PDF للحل (اختياري)", "Attach Solution File/Photo (Optional)")}
                                </span>
                                <input
                                  type="file"
                                  className="hidden"
                                  onChange={(e) => handleSolutionFileUpload(hw.id, e)}
                                />
                              </label>
                            )}
                          </div>
                        )}

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setOpenHomeworkId(null)}
                            className="rounded-xl border border-card-border px-4 py-2.5 text-xs font-bold"
                          >
                            {t("إلغاء", "Cancel")}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSubmitHomework(hw.id)}
                            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-juzour-green py-2.5 text-xs font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
                          >
                            <Send className="h-4 w-4" />
                            {t("تسليم الإجابات الآن", "Submit Answers Now")}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === "materials" && (
          <div className="space-y-3">
            {data?.materials?.length === 0 ? (
              <div className="rounded-2xl border border-card-border bg-card p-8 text-center">
                <BookOpen className="mx-auto mb-2 h-8 w-8 text-text-muted/50" />
                <p className="text-sm font-bold">{t("لا توجد ماتريال مرفوعة حالياً", "No study materials yet")}</p>
              </div>
            ) : (
              data.materials.map((mat: any) => {
                const isVideo = mat.type === "VIDEO";
                const isOpen = activeVideoId === mat.id;
                return (
                  <div key={mat.id} className="space-y-3 rounded-2xl border border-card-border bg-card p-4 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-juzour-gold/20 p-2.5 text-juzour-green dark:text-juzour-gold">
                          {isVideo ? <Video className="h-5 w-5" /> : <FileDown className="h-5 w-5" />}
                        </div>
                        <div>
                          <span className="text-xs font-bold text-juzour-green dark:text-juzour-gold">
                            {t(mat.subject.nameAr, mat.subject.nameEn)}
                          </span>
                          <h3 className="text-sm font-bold">{t(mat.titleAr, mat.titleEn)}</h3>
                        </div>
                      </div>
                      {isVideo ? (
                        <button
                          onClick={() => setActiveVideoId(isOpen ? null : mat.id)}
                          className="shrink-0 rounded-xl bg-juzour-green px-3.5 py-2 text-xs font-bold text-white dark:bg-juzour-gold dark:text-juzour-ink"
                        >
                          {isOpen ? t("إغلاق", "Close") : t("مشاهدة هنا", "Watch Here")}
                        </button>
                      ) : (
                        <a
                          href={mat.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 rounded-xl bg-juzour-green px-3.5 py-2 text-xs font-bold text-white dark:bg-juzour-gold dark:text-juzour-ink"
                        >
                          {t("فتح الملف", "Open")}
                        </a>
                      )}
                    </div>
                    {isVideo && isOpen && (
                      <SecureVideoPlayer
                        url={mat.url}
                        studentName={t(data?.student?.user?.nameAr, data?.student?.user?.nameEn)}
                        studentEmail={data?.student?.user?.email || ""}
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === "live" && (
          <div className="space-y-3">
            {data?.liveSessions?.length === 0 ? (
              <div className="rounded-2xl border border-card-border bg-card p-8 text-center">
                <Radio className="mx-auto mb-2 h-8 w-8 text-text-muted/50" />
                <p className="text-sm font-bold">{t("لا توجد حصص لايف مجدولة حالياً", "No live sessions scheduled")}</p>
              </div>
            ) : (
              data.liveSessions.map((session: any) => {
                const isReady = session.participants?.length > 0;
                const isLive = session.status === "LIVE";
                return (
                  <div key={session.id} className="rounded-2xl border border-card-border bg-card p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-juzour-green dark:text-juzour-gold">
                          {t(session.subject.nameAr, session.subject.nameEn)}
                        </span>
                        <h3 className="mt-0.5 text-base font-bold">{t(session.titleAr, session.titleEn)}</h3>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-text-muted">
                          <Clock className="h-3.5 w-3.5" />
                          <span dir="ltr">{session.scheduledAt}</span>
                        </div>
                      </div>
                      <span
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                          isLive
                            ? "animate-pulse bg-juzour-brick text-white"
                            : "bg-juzour-gold/25 text-juzour-ink dark:text-juzour-gold"
                        }`}
                      >
                        {isLive ? t("مباشر الآن", "LIVE NOW") : t("في الانتظار", "Scheduled")}
                      </span>
                    </div>
                    <div className="mt-4">
                      {isLive ? (
                        <a
                          href={session.roomName}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-juzour-green py-2.5 text-sm font-bold text-white dark:bg-juzour-gold dark:text-juzour-ink"
                        >
                          <ExternalLink className="h-4 w-4" />
                          {t("ادخل الحصة الآن", "Join Live Session Now")}
                        </a>
                      ) : isReady ? (
                        <div className="flex items-center justify-center gap-2 rounded-xl border border-juzour-green/30 bg-juzour-sage/20 py-2.5 text-xs font-bold text-juzour-green dark:text-juzour-sage">
                          <CheckCircle2 className="h-4 w-4" />
                          {t("أنت جاهز! في انتظار المعلم...", "You are Ready! Waiting for teacher...")}
                        </div>
                      ) : (
                        <button
                          onClick={() => handleReady(session.id)}
                          className="w-full rounded-xl bg-juzour-green py-2.5 text-sm font-bold text-white dark:bg-juzour-gold dark:text-juzour-ink"
                        >
                          {t("أنا جاهز (Ready)", "I'm Ready")}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </main>
    </div>
  );
}