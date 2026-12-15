"use client";

import { useEffect, useMemo, useState } from "react";
import { TopBar } from "@/components/TopBar";
import { TeacherGradingSheet } from "@/components/TeacherGradingSheet";
import { TeacherScheduleManager } from "@/components/TeacherScheduleManager";
import { TeacherChatPanel } from "@/components/TeacherChatPanel";
import { useLanguage } from "@/components/Providers";
import {
  ClipboardCheck,
  FilePlus2,
  BookOpen,
  Calendar,
  MessageSquare,
  Radio,
  Users,
  Play,
  Square,
  Plus,
  Trash2,
  Link2,
  Upload,
  Lock,
} from "lucide-react";

type TeacherTab = "sheet" | "homework" | "materials" | "schedule" | "chat" | "live";

interface HomeworkLink {
  label: string;
  url: string;
}

interface HomeworkQuestion {
  id: string;
  type: "MCQ" | "ESSAY";
  text: string;
  linkUrl: string;
  points: number;
  options: string[];
  correctIndex: number;
}

export default function TeacherDashboard() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<TeacherTab>("sheet");

  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [liveSessions, setLiveSessions] = useState<any[]>([]);
  const [homeworks, setHomeworks] = useState<any[]>([]);
  const [lessons, setLessons] = useState<any[]>([]);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  const [classroomId, setClassroomId] = useState("");
  const [subjectId, setSubjectId] = useState("");

  const [hwTitle, setHwTitle] = useState("");
  const [hwDesc, setHwDesc] = useState("");
  const [hwDueDate, setHwDueDate] = useState("2026-12-20");
  const [hwManualMaxScore, setHwManualMaxScore] = useState(10);
  const [allowFileUpload, setAllowFileUpload] = useState(true);
  const [hwAttachment, setHwAttachment] = useState<{ url: string; name: string } | null>(null);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [hwLinks, setHwLinks] = useState<HomeworkLink[]>([]);
  const [questions, setQuestions] = useState<HomeworkQuestion[]>([]);

  const [matTitle, setMatTitle] = useState("");
  const [matType, setMatType] = useState("VIDEO");
  const [matUrl, setMatUrl] = useState("");

  const [liveTitle, setLiveTitle] = useState("");
  const [liveTime, setLiveTime] = useState("2026-12-20 18:00");
  const [liveUrl, setLiveUrl] = useState("https://meet.google.com/");

  const [toast, setToast] = useState("");

  const loadData = async () => {
    const res = await fetch("/api/teacher/daily", { cache: "no-store" });
    const data = await res.json();

    if (!res.ok) {
      setAccessError(data.error || t("غير مصرح لك بالدخول حالياً", "Access denied"));
      setLoading(false);
      return;
    }

    setIsAdmin(Boolean(data.isAdmin));
    setAssignments(data.assignments || []);
    setStudents(data.students || []);
    setSubjects(data.subjects || []);
    setClassrooms(data.classrooms || []);
    setLiveSessions(data.liveSessions || []);
    setHomeworks(data.homeworks || []);
    setLessons(data.lessons || []);

    if (!classroomId && data.classrooms?.[0]) {
      setClassroomId(data.classrooms[0].id);
    }
    if (!subjectId && data.subjects?.[0]) {
      setSubjectId(data.subjects[0].id);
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
    loadData();
    loadUnreadChat();
    const timer = setInterval(loadUnreadChat, 8000);
    return () => clearInterval(timer);
  }, []);

  const scopedSubjects = useMemo(() => {
    if (isAdmin) return subjects;
    if (!classroomId) return subjects;
    return assignments
      .filter((a) => a.classroomId === classroomId)
      .map((a) => a.subject);
  }, [isAdmin, classroomId, assignments, subjects]);

  useEffect(() => {
    if (scopedSubjects.length > 0 && !scopedSubjects.some((s) => s.id === subjectId)) {
      setSubjectId(scopedSubjects[0].id);
    }
  }, [scopedSubjects, subjectId]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAttachment(true);
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    if (res.ok) {
      const data = await res.json();
      setHwAttachment({ url: data.url, name: data.name });
    }
    setUploadingAttachment(false);
  };

  const addLink = () => setHwLinks((prev) => [...prev, { label: "", url: "" }]);
  const updateLink = (idx: number, field: keyof HomeworkLink, value: string) => {
    setHwLinks((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)));
  };
  const removeLink = (idx: number) => setHwLinks((prev) => prev.filter((_, i) => i !== idx));

  const addQuestion = (type: "MCQ" | "ESSAY") => {
    setQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        text: "",
        linkUrl: "",
        points: 2,
        options: type === "MCQ" ? ["", "", "", ""] : [],
        correctIndex: 0,
      },
    ]);
  };

  const updateQuestion = (id: string, patch: Partial<HomeworkQuestion>) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  };

  const updateOption = (qId: string, optIdx: number, val: string) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === qId
          ? { ...q, options: q.options.map((o, idx) => (idx === optIdx ? val : o)) }
          : q
      )
    );
  };

  const removeQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const calculatedQuestionsTotal = questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);
  const finalMaxScore = questions.length > 0 ? calculatedQuestionsTotal : hwManualMaxScore;

  const handleAddHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hwTitle.trim() || !classroomId || !subjectId) return;

    const res = await fetch("/api/teacher/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "HOMEWORK",
        classroomId,
        subjectId,
        titleAr: hwTitle,
        descriptionAr: hwDesc,
        attachmentUrl: hwAttachment?.url,
        attachmentName: hwAttachment?.name,
        links: hwLinks.filter((l) => l.url.trim()),
        questions: questions.filter((q) => q.text.trim()),
        allowFileUpload,
        dueDate: hwDueDate,
        maxScore: finalMaxScore,
      }),
    });

    if (res.ok) {
      setHwTitle("");
      setHwDesc("");
      setHwAttachment(null);
      setHwLinks([]);
      setQuestions([]);
      showToast(t("تم نشر الواجب بنجاح", "Homework published successfully"));
      loadData();
    }
  };

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matTitle.trim() || !matUrl.trim() || !classroomId || !subjectId) return;
    const res = await fetch("/api/teacher/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "MATERIAL",
        classroomId,
        subjectId,
        titleAr: matTitle,
        materialType: matType,
        url: matUrl,
      }),
    });
    if (res.ok) {
      setMatTitle("");
      setMatUrl("");
      showToast(t("تم رفع الماتريال بنجاح", "Material published"));
    }
  };

  const handleCreateLive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveTitle.trim() || !liveUrl.trim() || !classroomId || !subjectId) return;
    const res = await fetch("/api/teacher/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "CREATE_LIVE",
        classroomId,
        subjectId,
        titleAr: liveTitle,
        scheduledAt: liveTime,
        roomName: liveUrl,
      }),
    });
    if (res.ok) {
      setLiveTitle("");
      showToast(t("تم جدولة الحصة اللايف", "Live session scheduled"));
      loadData();
    }
  };

  const handleToggleLive = async (sessionId: string, newStatus: "LIVE" | "ENDED") => {
    const res = await fetch("/api/teacher/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "TOGGLE_LIVE", sessionId, status: newStatus }),
    });
    if (res.ok) {
      showToast(
        newStatus === "LIVE"
          ? t("الحصة الآن مباشر", "Session is now LIVE")
          : t("تم إنهاء الحصة", "Session ended")
      );
      loadData();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface text-text-main">
        <TopBar />
        <div className="py-20 text-center text-sm text-text-muted">
          {t("جاري تحميل لوحة المعلم...", "Loading Teacher Dashboard...")}
        </div>
      </div>
    );
  }

  if (accessError) {
    return (
      <div className="min-h-screen bg-surface text-text-main">
        <TopBar />
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <div className="space-y-3 rounded-2xl border border-card-border bg-card p-6 shadow-sm">
            <Lock className="mx-auto h-8 w-8 text-juzour-brick" />
            <h2 className="text-base font-bold">{accessError}</h2>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin && classrooms.length === 0) {
    return (
      <div className="min-h-screen bg-surface text-text-main">
        <TopBar />
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <div className="space-y-3 rounded-2xl border border-card-border bg-card p-6 shadow-sm">
            <Lock className="mx-auto h-8 w-8 text-juzour-gold" />
            <h2 className="text-base font-bold">
              {t("لم يتم تعيين فصول ومواد لحسابك بعد", "No Classrooms Assigned Yet")}
            </h2>
            <p className="text-xs leading-relaxed text-text-muted">
              {t(
                "حسابك مفعّل بنجاح، يرجى انتظار الإدارة لتحديد الفصول والمواد التي ستقوم بتدريسها.",
                "Your account is approved. Please wait for the admin to assign your classrooms and subjects."
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface pb-12 text-text-main">
      <TopBar />

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-juzour-green dark:text-juzour-gold">
              {t("لوحة تحكم المعلم", "Teacher Dashboard")}
            </h1>
            <p className="text-xs text-text-muted">
              {t(
                "شيت التصحيح، دروس اليوم، بناء الواجبات، الماتريال، الجدول، المحادثات، واللايف",
                "Grading sheet, daily lessons, interactive homework, materials, schedule, chat, and live classes"
              )}
            </p>
          </div>

          {!isAdmin && assignments.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {assignments.map((a) => (
                <span
                  key={a.id}
                  className="rounded-lg bg-juzour-sage/25 px-2.5 py-1 text-[11px] font-bold text-juzour-green dark:text-juzour-sage"
                >
                  {t(a.classroom.nameAr, a.classroom.nameEn)} • {t(a.subject.nameAr, a.subject.nameEn)}
                </span>
              ))}
            </div>
          )}
        </div>

        {toast && (
          <div className="rounded-xl bg-juzour-green px-4 py-3 text-sm font-bold text-white shadow">
            {toast}
          </div>
        )}

        <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-card-border bg-card p-1.5 sm:grid-cols-6">
          {[
            { key: "sheet" as TeacherTab, ar: "الشيت والتصحيح", en: "Grading Sheet", icon: <ClipboardCheck className="h-4 w-4" /> },
            { key: "homework" as TeacherTab, ar: "إنشاء واجب", en: "Homework", icon: <FilePlus2 className="h-4 w-4" /> },
            { key: "materials" as TeacherTab, ar: "الماتريال", en: "Materials", icon: <BookOpen className="h-4 w-4" /> },
            { key: "schedule" as TeacherTab, ar: "الجدول", en: "Schedule", icon: <Calendar className="h-4 w-4" /> },
            { key: "chat" as TeacherTab, ar: "المحادثات", en: "Chat", icon: <MessageSquare className="h-4 w-4" /> },
            { key: "live" as TeacherTab, ar: "اللايف", en: "Live", icon: <Radio className="h-4 w-4" /> },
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
              {tab.key === "chat" && unreadChatCount > 0 && (
                <span className="rounded-full bg-juzour-brick px-1.5 py-0.5 text-[10px] font-black text-white">
                  {unreadChatCount > 9 ? "9+" : unreadChatCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {activeTab === "sheet" && (
          <TeacherGradingSheet
            students={students}
            subjects={subjects}
            classrooms={classrooms}
            homeworks={homeworks}
            lessons={lessons}
            assignments={assignments}
            isAdmin={isAdmin}
            onSaved={showToast}
            onRefresh={loadData}
          />
        )}

        {activeTab === "schedule" && (
          <TeacherScheduleManager
            classrooms={classrooms}
            subjects={subjects}
            onSaved={showToast}
          />
        )}

        {activeTab === "chat" && <TeacherChatPanel onRead={loadUnreadChat} />}

        {activeTab === "homework" && (
          <div className="mx-auto max-w-3xl space-y-6">
            <form onSubmit={handleAddHomework} className="space-y-5 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-card-border pb-3">
                <h2 className="text-base font-bold">
                  {t("إنشاء واجب / اختبار جديد", "Create New Homework / Quiz")}
                </h2>
                <span className="rounded-lg bg-juzour-sage/30 px-2.5 py-1 text-xs font-bold text-juzour-green dark:text-juzour-sage">
                  {t("الدرجة الكلية:", "Total Score:")} {finalMaxScore}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">{t("الفصل", "Classroom")}</label>
                  <select
                    value={classroomId}
                    onChange={(e) => setClassroomId(e.target.value)}
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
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
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
                  >
                    {scopedSubjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {t(sub.nameAr, sub.nameEn)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold">{t("آخر موعد للتسليم", "Due Date")}</label>
                  <input
                    type="date"
                    value={hwDueDate}
                    onChange={(e) => setHwDueDate(e.target.value)}
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">{t("عنوان الواجب", "Homework Title")}</label>
                <input
                  value={hwTitle}
                  onChange={(e) => setHwTitle(e.target.value)}
                  placeholder={t("مثال: اختبار قصير على درس الجهاز الهضمي", "e.g., Digestive System Quiz")}
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">
                  {t("تعليمات أو نص الواجب (اختياري)", "Instructions / Description (Optional)")}
                </label>
                <textarea
                  rows={2}
                  value={hwDesc}
                  onChange={(e) => setHwDesc(e.target.value)}
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
                />
              </div>

              <div className="rounded-xl border border-card-border bg-surface p-3.5">
                <div className="mb-2 text-xs font-bold">
                  {t("ملف مرفق من المعلم (PDF / صورة / ورقة عمل)", "Teacher Attachment (PDF / Image / Doc)")}
                </div>
                {hwAttachment ? (
                  <div className="flex items-center justify-between rounded-lg bg-juzour-sage/25 px-3 py-2 text-xs font-bold text-juzour-green dark:text-juzour-sage">
                    <span className="truncate">{hwAttachment.name}</span>
                    <button
                      type="button"
                      onClick={() => setHwAttachment(null)}
                      className="text-juzour-brick hover:underline"
                    >
                      {t("حذف", "Remove")}
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-juzour-green/50 bg-card py-2.5 text-xs font-bold text-juzour-green hover:bg-juzour-sage/15 dark:border-juzour-gold/50 dark:text-juzour-gold">
                    <Upload className="h-4 w-4" />
                    <span>
                      {uploadingAttachment
                        ? t("جاري رفع الملف...", "Uploading...")
                        : t("اختر ملف لرفعه مع الواجب", "Choose file to attach")}
                    </span>
                    <input type="file" className="hidden" onChange={handleAttachmentUpload} />
                  </label>
                )}
              </div>

              <div className="space-y-2 rounded-xl border border-card-border bg-surface p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">
                    {t("روابط مساعدة داخل الواجب", "Helpful Links inside Homework")}
                  </span>
                  <button
                    type="button"
                    onClick={addLink}
                    className="inline-flex items-center gap-1 rounded-lg bg-juzour-green/15 px-2.5 py-1 text-xs font-bold text-juzour-green dark:bg-juzour-gold/20 dark:text-juzour-gold"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    {t("+ إضافة رابط", "+ Add Link")}
                  </button>
                </div>

                {hwLinks.map((lnk, idx) => (
                  <div key={idx} className="flex flex-col gap-2 pt-2 sm:flex-row">
                    <input
                      value={lnk.label}
                      onChange={(e) => updateLink(idx, "label", e.target.value)}
                      placeholder={t("اسم الرابط", "Link label")}
                      className="flex-1 rounded-lg border border-card-border bg-card px-2.5 py-1.5 text-xs"
                    />
                    <input
                      value={lnk.url}
                      onChange={(e) => updateLink(idx, "url", e.target.value)}
                      placeholder="https://..."
                      dir="ltr"
                      className="flex-1 rounded-lg border border-card-border bg-card px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => removeLink(idx)}
                      className="rounded-lg p-1.5 text-juzour-brick hover:bg-juzour-brick/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold">
                    {t("أسئلة الفورم التفاعلية (اختياري)", "Interactive Form Questions (Optional)")}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => addQuestion("MCQ")}
                      className="inline-flex items-center gap-1 rounded-xl bg-juzour-green px-3 py-1.5 text-xs font-bold text-white dark:bg-juzour-gold dark:text-juzour-ink"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t("سؤال MCQ", "MCQ Question")}
                    </button>
                    <button
                      type="button"
                      onClick={() => addQuestion("ESSAY")}
                      className="inline-flex items-center gap-1 rounded-xl border border-juzour-green px-3 py-1.5 text-xs font-bold text-juzour-green dark:border-juzour-gold dark:text-juzour-gold"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t("سؤال مقالي", "Essay Question")}
                    </button>
                  </div>
                </div>

                {questions.map((q, qIdx) => (
                  <div key={q.id} className="space-y-3 rounded-xl border border-card-border bg-surface p-4">
                    <div className="flex items-center justify-between">
                      <span className="rounded-md bg-juzour-gold/25 px-2 py-0.5 text-xs font-bold text-juzour-ink dark:text-juzour-gold">
                        {q.type === "MCQ"
                          ? t(`سؤال ${qIdx + 1} • اختيار من متعدد`, `Q${qIdx + 1} • MCQ`)
                          : t(`سؤال ${qIdx + 1} • مقالي`, `Q${qIdx + 1} • Essay`)}
                      </span>
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold">{t("الدرجة:", "Pts:")}</label>
                        <input
                          type="number"
                          min={0.5}
                          step={0.5}
                          value={q.points}
                          onChange={(e) => updateQuestion(q.id, { points: Number(e.target.value) })}
                          className="w-16 rounded-lg border border-card-border bg-card px-2 py-1 text-xs font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => removeQuestion(q.id)}
                          className="text-juzour-brick hover:opacity-80"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <input
                      value={q.text}
                      onChange={(e) => updateQuestion(q.id, { text: e.target.value })}
                      placeholder={t("اكتب نص السؤال هنا...", "Write question text...")}
                      className="w-full rounded-xl border border-card-border bg-card px-3 py-2 text-sm"
                      required
                    />

                    <input
                      value={q.linkUrl}
                      onChange={(e) => updateQuestion(q.id, { linkUrl: e.target.value })}
                      placeholder={t("رابط مرفق بهذا السؤال (اختياري) https://...", "Optional question link...")}
                      dir="ltr"
                      className="w-full rounded-xl border border-card-border bg-card px-3 py-1.5 text-xs"
                    />

                    {q.type === "MCQ" && (
                      <div className="space-y-2 pt-1">
                        {q.options.map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${q.id}`}
                              checked={q.correctIndex === optIdx}
                              onChange={() => updateQuestion(q.id, { correctIndex: optIdx })}
                              className="h-4 w-4 accent-juzour-green"
                            />
                            <input
                              value={opt}
                              onChange={(e) => updateOption(q.id, optIdx, e.target.value)}
                              placeholder={t(`الاختيار ${optIdx + 1}`, `Option ${optIdx + 1}`)}
                              className="flex-1 rounded-lg border border-card-border bg-card px-2.5 py-1.5 text-xs"
                              required
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-card-border pt-3">
                <label className="flex items-center gap-2 text-xs font-bold">
                  <input
                    type="checkbox"
                    checked={allowFileUpload}
                    onChange={(e) => setAllowFileUpload(e.target.checked)}
                    className="h-4 w-4 accent-juzour-green"
                  />
                  {t("السماح للطالب برفع ملف/صورة للحل", "Allow student file upload")}
                </label>

                {questions.length === 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold">{t("الدرجة العظمى:", "Max Score:")}</span>
                    <input
                      type="number"
                      min={1}
                      value={hwManualMaxScore}
                      onChange={(e) => setHwManualMaxScore(Number(e.target.value))}
                      className="w-20 rounded-lg border border-card-border bg-surface px-2.5 py-1 text-xs font-bold"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-juzour-green py-3 text-sm font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
              >
                {t("نشر الواجب للفصل", "Publish Homework")}
              </button>
            </form>
          </div>
        )}

        {activeTab === "materials" && (
          <form onSubmit={handleAddMaterial} className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
            <h2 className="text-base font-bold">{t("رفع ماتريال جديدة (فيديو أو PDF)", "Add Study Material")}</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold">{t("الفصل", "Classroom")}</label>
                <select
                  value={classroomId}
                  onChange={(e) => setClassroomId(e.target.value)}
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
                >
                  {classrooms.map((c) => (
                    <option key={c.id} value={c.id}>{t(c.nameAr, c.nameEn)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">{t("المادة", "Subject")}</label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
                >
                  {scopedSubjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>{t(sub.nameAr, sub.nameEn)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">{t("النوع", "Type")}</label>
                <select
                  value={matType}
                  onChange={(e) => setMatType(e.target.value)}
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
                >
                  <option value="VIDEO">{t("فيديو شرح", "Video")}</option>
                  <option value="PDF">{t("ملف PDF / مذكرة", "PDF Document")}</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">{t("عنوان الدرس / الملف", "Title")}</label>
              <input
                value={matTitle}
                onChange={(e) => setMatTitle(e.target.value)}
                className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">{t("الرابط", "URL")}</label>
              <input
                value={matUrl}
                onChange={(e) => setMatUrl(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-juzour-green py-2.5 text-sm font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
            >
              {t("نشر الماتريال للطلاب", "Publish Material")}
            </button>
          </form>
        )}

        {activeTab === "live" && (
          <div className="mx-auto max-w-3xl space-y-4">
            <form onSubmit={handleCreateLive} className="space-y-4 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
              <h2 className="text-base font-bold">{t("إنشاء حصة لايف جديدة", "Schedule New Live Session")}</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">{t("الفصل", "Classroom")}</label>
                  <select
                    value={classroomId}
                    onChange={(e) => setClassroomId(e.target.value)}
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
                  >
                    {classrooms.map((c) => (
                      <option key={c.id} value={c.id}>{t(c.nameAr, c.nameEn)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">{t("المادة", "Subject")}</label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
                  >
                    {scopedSubjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>{t(sub.nameAr, sub.nameEn)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">{t("موعد الحصة", "Scheduled Time")}</label>
                  <input
                    value={liveTime}
                    onChange={(e) => setLiveTime(e.target.value)}
                    dir="ltr"
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">{t("عنوان الحصة", "Session Title")}</label>
                <input
                  value={liveTitle}
                  onChange={(e) => setLiveTitle(e.target.value)}
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">{t("رابط الاجتماع", "Meeting URL")}</label>
                <input
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  dir="ltr"
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-sm"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-juzour-green py-2.5 text-sm font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
              >
                {t("جدولة الحصة", "Schedule Session")}
              </button>
            </form>

            <div className="space-y-3">
              {liveSessions.map((session) => (
                <div key={session.id} className="rounded-2xl border border-card-border bg-card p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-juzour-green dark:text-juzour-gold">
                        {session.classroom ? `${t(session.classroom.nameAr, session.classroom.nameEn)} • ` : ""}
                        {t(session.subject.nameAr, session.subject.nameEn)}
                      </span>
                      <h3 className="text-sm font-bold">{t(session.titleAr, session.titleEn)}</h3>
                      <p className="text-xs text-text-muted" dir="ltr">{session.scheduledAt}</p>
                    </div>
                    <span className="flex items-center gap-1 rounded-lg bg-juzour-sage/25 px-2.5 py-1 text-xs font-bold text-juzour-green dark:text-juzour-sage">
                      <Users className="h-3.5 w-3.5" />
                      {session.participants?.length || 0} {t("جاهز", "Ready")}
                    </span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    {session.status !== "LIVE" ? (
                      <button
                        onClick={() => handleToggleLive(session.id, "LIVE")}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-juzour-green py-2 text-xs font-bold text-white dark:bg-juzour-gold dark:text-juzour-ink"
                      >
                        <Play className="h-3.5 w-3.5" />
                        {t("ابدأ الحصة", "Start Live")}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleToggleLive(session.id, "ENDED")}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-juzour-brick py-2 text-xs font-bold text-white"
                      >
                        <Square className="h-3.5 w-3.5" />
                        {t("إنهاء الحصة", "End Session")}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}