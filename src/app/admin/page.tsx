"use client";

import { useEffect, useMemo, useState } from "react";
import { TopBar } from "@/components/TopBar";
import { AdminBulkImport } from "@/components/AdminBulkImport";
import { AdminEditUserModal, EditableUser } from "@/components/AdminEditUserModal";
import { useLanguage } from "@/components/Providers";
import {
  Users,
  GraduationCap,
  BookOpenCheck,
  Building2,
  BookOpen,
  UserPlus,
  Link2,
  Unlink,
  Trash2,
  Search,
  Plus,
  Check,
  SlidersHorizontal,
  CheckCircle2,
  Ban,
  X,
  Pencil,
} from "lucide-react";

type AdminTab = "students" | "parents" | "teachers" | "academic";

export default function AdminDashboard() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<AdminTab>("students");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);
  const [editingUser, setEditingUser] = useState<EditableUser | null>(null);

  const [studentSearch, setStudentSearch] = useState("");
  const [classroomFilter, setClassroomFilter] = useState("ALL");

  const [stNameAr, setStNameAr] = useState("");
  const [stNameEn, setStNameEn] = useState("");
  const [stEmail, setStEmail] = useState("");
  const [stPassword, setStPassword] = useState("123456");
  const [stClassroomId, setStClassroomId] = useState("");
  const [stParentId, setStParentId] = useState("");

  const [prNameAr, setPrNameAr] = useState("");
  const [prNameEn, setPrNameEn] = useState("");
  const [prEmail, setPrEmail] = useState("");
  const [prPassword, setPrPassword] = useState("123456");

  const [linkParentId, setLinkParentId] = useState("");
  const [linkStudentId, setLinkStudentId] = useState("");

  const [trNameAr, setTrNameAr] = useState("");
  const [trNameEn, setTrNameEn] = useState("");
  const [trEmail, setTrEmail] = useState("");
  const [trPassword, setTrPassword] = useState("123456");
  const [assignDrafts, setAssignDrafts] = useState<
    Record<string, { classroomId: string; subjectId: string }>
  >({});

  const [clsNameAr, setClsNameAr] = useState("");
  const [clsNameEn, setClsNameEn] = useState("");
  const [subNameAr, setSubNameAr] = useState("");
  const [subNameEn, setSubNameEn] = useState("");
  const [subClassroomIds, setSubClassroomIds] = useState<string[]>([]);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);

  const showToast = (msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 3500);
  };

  const loadAdminData = async () => {
    const res = await fetch("/api/admin", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setData(json);
      if (!stClassroomId && json.classrooms?.[0]) {
        setStClassroomId(json.classrooms[0].id);
      }
      if (!linkParentId && json.parents?.[0]) {
        setLinkParentId(json.parents[0].id);
      }
      if (!linkStudentId && json.students?.[0]) {
        setLinkStudentId(json.students[0].id);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const filteredStudents = useMemo(() => {
    const list = data?.students || [];
    return list.filter((st: any) => {
      const matchesClass = classroomFilter === "ALL" || st.classroomId === classroomFilter;
      const q = studentSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        st.user.nameAr.toLowerCase().includes(q) ||
        st.user.nameEn.toLowerCase().includes(q) ||
        st.user.email.toLowerCase().includes(q);
      return matchesClass && matchesSearch;
    });
  }, [data?.students, classroomFilter, studentSearch]);

  const submitAction = async (payload: any, successMsg: string, onSuccess?: () => void) => {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || t("حدث خطأ أثناء التنفيذ", "Action failed"), true);
      return;
    }
    onSuccess?.();
    await loadAdminData();
    showToast(successMsg);
  };

  const handleDelete = async (entity: "USER" | "CLASSROOM" | "SUBJECT", id: string) => {
    const res = await fetch(`/api/admin?entity=${entity}&id=${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || t("تعذر الحذف", "Delete failed"), true);
      return;
    }
    await loadAdminData();
    showToast(t("تم الحذف بنجاح", "Deleted successfully"));
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAction(
      {
        type: "CREATE_STUDENT",
        nameAr: stNameAr,
        nameEn: stNameEn,
        email: stEmail,
        password: stPassword,
        classroomId: stClassroomId,
        parentId: stParentId || undefined,
      },
      t("تم إضافة الطالب بنجاح", "Student created successfully"),
      () => {
        setStNameAr("");
        setStNameEn("");
        setStEmail("");
        setStParentId("");
      }
    );
  };

  const handleCreateParent = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAction(
      {
        type: "CREATE_PARENT",
        nameAr: prNameAr,
        nameEn: prNameEn,
        email: prEmail,
        password: prPassword,
      },
      t("تم إضافة ولي الأمر بنجاح", "Parent created successfully"),
      () => {
        setPrNameAr("");
        setPrNameEn("");
        setPrEmail("");
      }
    );
  };

  const handleLinkParent = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAction(
      {
        type: "LINK_PARENT_STUDENT",
        parentId: linkParentId,
        studentId: linkStudentId,
      },
      t("تم ربط ولي الأمر بالطالب بنجاح", "Parent linked to student")
    );
  };

  const handleUnlink = async (parentId: string, studentId: string) => {
    await submitAction(
      {
        type: "UNLINK_PARENT_STUDENT",
        parentId,
        studentId,
      },
      t("تم فك الربط بنجاح", "Unlinked successfully")
    );
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAction(
      {
        type: "CREATE_TEACHER",
        nameAr: trNameAr,
        nameEn: trNameEn,
        email: trEmail,
        password: trPassword,
      },
      t("تم إضافة المعلم وتفعيله بنجاح", "Teacher created and approved"),
      () => {
        setTrNameAr("");
        setTrNameEn("");
        setTrEmail("");
      }
    );
  };

  const getDraft = (teacherId: string) => {
    const existing = assignDrafts[teacherId];
    const defaultClass = data?.classrooms?.[0]?.id || "";
    const defaultSubject = data?.subjects?.[0]?.id || "";
    return {
      classroomId: existing?.classroomId || defaultClass,
      subjectId: existing?.subjectId || defaultSubject,
    };
  };

  const updateDraft = (
    teacherId: string,
    patch: Partial<{ classroomId: string; subjectId: string }>
  ) => {
    const current = getDraft(teacherId);
    setAssignDrafts((prev) => ({
      ...prev,
      [teacherId]: { ...current, ...patch },
    }));
  };

  const getSubjectsForClassroom = (classroomId: string) => {
    const allSubjects = data?.subjects || [];
    const matched = allSubjects.filter((s: any) =>
      (s.classrooms || []).some((cs: any) => cs.classroomId === classroomId)
    );
    return matched.length > 0 ? matched : allSubjects;
  };

  const handleAssignTeacher = async (teacherId: string) => {
    const draft = getDraft(teacherId);
    const availableSubjects = getSubjectsForClassroom(draft.classroomId);
    const chosenSubjectId = availableSubjects.some((s: any) => s.id === draft.subjectId)
      ? draft.subjectId
      : availableSubjects[0]?.id || "";

    await submitAction(
      {
        type: "ASSIGN_TEACHER",
        teacherId,
        classroomId: draft.classroomId,
        subjectId: chosenSubjectId,
      },
      t("تم منح المعلم الصلاحية بنجاح", "Teacher permission added")
    );
  };

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAction(
      {
        type: "CREATE_CLASSROOM",
        nameAr: clsNameAr,
        nameEn: clsNameEn,
      },
      t("تم إضافة الفصل بنجاح", "Classroom created"),
      () => {
        setClsNameAr("");
        setClsNameEn("");
      }
    );
  };

  const toggleNewSubjectClassroom = (classroomId: string) => {
    setSubClassroomIds((prev) =>
      prev.includes(classroomId)
        ? prev.filter((id) => id !== classroomId)
        : [...prev, classroomId]
    );
  };

  const toggleAllNewSubjectClassrooms = () => {
    const allIds = (data?.classrooms || []).map((c: any) => c.id);
    if (subClassroomIds.length === allIds.length) {
      setSubClassroomIds([]);
    } else {
      setSubClassroomIds(allIds);
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAction(
      {
        type: "CREATE_SUBJECT",
        nameAr: subNameAr,
        nameEn: subNameEn,
        classroomIds: subClassroomIds,
      },
      t("تم إضافة المادة وربطها بالصفوف بنجاح", "Subject created and assigned to classrooms"),
      () => {
        setSubNameAr("");
        setSubNameEn("");
        setSubClassroomIds([]);
      }
    );
  };

  const handleToggleSubjectClassroom = async (subjectId: string, classroomId: string) => {
    await submitAction(
      {
        type: "TOGGLE_SUBJECT_CLASSROOM",
        subjectId,
        classroomId,
      },
      t("تم تحديث صفوف المادة", "Subject classrooms updated")
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface text-text-main">
        <TopBar />
        <div className="py-20 text-center text-sm text-text-muted">
          {t("جاري تحميل لوحة الإدارة...", "Loading Admin Panel...")}
        </div>
      </div>
    );
  }

  const pendingTeachers = data?.stats?.pendingTeachers || 0;

  const statsCards = [
    { label: t("الطلاب", "Students"), value: data?.stats?.students || 0, icon: <GraduationCap className="h-4 w-4" /> },
    { label: t("أولياء الأمور", "Parents"), value: data?.stats?.parents || 0, icon: <Users className="h-4 w-4" /> },
    { label: t("المعلمين", "Teachers"), value: data?.stats?.teachers || 0, icon: <BookOpenCheck className="h-4 w-4" /> },
    { label: t("الفصول", "Classrooms"), value: data?.stats?.classrooms || 0, icon: <Building2 className="h-4 w-4" /> },
    { label: t("المواد", "Subjects"), value: data?.stats?.subjects || 0, icon: <BookOpen className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-surface pb-16 text-text-main">
      <TopBar />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        <div>
          <h1 className="text-2xl font-extrabold text-juzour-green dark:text-juzour-gold">
            {t("لوحة تحكم الإدارة", "Admin Control Panel")}
          </h1>
          <p className="text-xs text-text-muted">
            {t(
              "إدارة الطلاب، الاستيراد الجماعي، أولياء الأمور، موافقات وصلاحيات المعلمين، الفصول، والمواد",
              "Manage students, bulk import, parents, teacher approvals & permissions, classrooms, and subjects"
            )}
          </p>
        </div>

        {toast && (
          <div
            className={`rounded-xl px-4 py-3 text-sm font-bold text-white shadow ${
              toast.isError ? "bg-juzour-brick" : "bg-juzour-green"
            }`}
          >
            {toast.msg}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {statsCards.map((item, idx) => (
            <div key={idx} className="rounded-2xl border border-card-border bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between text-text-muted">
                <span className="text-xs font-bold">{item.label}</span>
                <span className="text-juzour-green dark:text-juzour-gold">{item.icon}</span>
              </div>
              <div className="mt-2 text-2xl font-black">{item.value}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-card-border bg-card p-1.5 sm:grid-cols-4">
          {[
            { key: "students" as AdminTab, ar: "الطلاب", en: "Students", icon: <GraduationCap className="h-4 w-4" /> },
            { key: "parents" as AdminTab, ar: "أولياء الأمور والربط", en: "Parents & Links", icon: <Link2 className="h-4 w-4" /> },
            {
              key: "teachers" as AdminTab,
              ar: "المعلمين والصلاحيات",
              en: "Teachers & Access",
              icon: <BookOpenCheck className="h-4 w-4" />,
              badge: pendingTeachers,
            },
            { key: "academic" as AdminTab, ar: "الفصول والمواد", en: "Classes & Subjects", icon: <Building2 className="h-4 w-4" /> },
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
              {tab.badge ? (
                <span className="rounded-full bg-juzour-brick px-1.5 py-0.5 text-[10px] font-black text-white">
                  {tab.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {activeTab === "students" && (
          <div className="space-y-5">
            <AdminBulkImport onImported={loadAdminData} onToast={showToast} />

            <form onSubmit={handleCreateStudent} className="space-y-4 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
              <div className="flex items-center gap-2 text-base font-bold">
                <UserPlus className="h-4 w-4 text-juzour-green dark:text-juzour-gold" />
                <h2>{t("إضافة طالب جديد", "Add New Student")}</h2>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">{t("الاسم بالعربية", "Arabic Name")}</label>
                  <input
                    value={stNameAr}
                    onChange={(e) => setStNameAr(e.target.value)}
                    placeholder={t("مثال: عمر خالد", "e.g., Omar Khaled")}
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">{t("الاسم بالإنجليزية", "English Name")}</label>
                  <input
                    value={stNameEn}
                    onChange={(e) => setStNameEn(e.target.value)}
                    placeholder="Omar Khaled"
                    dir="ltr"
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">{t("البريد الإلكتروني", "Email")}</label>
                  <input
                    type="email"
                    value={stEmail}
                    onChange={(e) => setStEmail(e.target.value)}
                    placeholder="student@juzour.edu"
                    dir="ltr"
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">{t("كلمة المرور", "Password")}</label>
                  <input
                    value={stPassword}
                    onChange={(e) => setStPassword(e.target.value)}
                    dir="ltr"
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">{t("الفصل", "Classroom")}</label>
                  <select
                    value={stClassroomId}
                    onChange={(e) => setStClassroomId(e.target.value)}
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                    required
                  >
                    {(data?.classrooms || []).map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {t(c.nameAr, c.nameEn)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    {t("ربط بولي أمر (اختياري)", "Link Parent (Optional)")}
                  </label>
                  <select
                    value={stParentId}
                    onChange={(e) => setStParentId(e.target.value)}
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                  >
                    <option value="">{t("بدون ربط الآن", "No parent yet")}</option>
                    {(data?.parents || []).map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {t(p.nameAr, p.nameEn)} ({p.email})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-juzour-green px-5 py-2.5 text-xs font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
              >
                <Plus className="h-4 w-4" />
                {t("إضافة الطالب", "Create Student")}
              </button>
            </form>

            <div className="space-y-3 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative min-w-[220px] flex-1">
                  <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-text-muted" />
                  <input
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder={t("ابحث باسم الطالب أو البريد الإلكتروني...", "Search student by name or email...")}
                    className="w-full rounded-xl border border-card-border bg-surface py-2 pe-3 ps-9 text-xs"
                  />
                </div>

                <select
                  value={classroomFilter}
                  onChange={(e) => setClassroomFilter(e.target.value)}
                  className="rounded-xl border border-card-border bg-surface px-3 py-2 text-xs font-bold"
                >
                  <option value="ALL">{t("كل الفصول", "All Classrooms")}</option>
                  {(data?.classrooms || []).map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {t(c.nameAr, c.nameEn)} ({c._count?.students || 0})
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto rounded-xl border border-card-border">
                <table className="w-full min-w-[680px] border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-card-border bg-surface font-bold text-text-muted">
                      <th className="p-3 text-start">{t("الطالب", "Student")}</th>
                      <th className="p-3 text-start">{t("البريد الإلكتروني", "Email")}</th>
                      <th className="p-3 text-start">{t("الفصل", "Classroom")}</th>
                      <th className="p-3 text-start">{t("أولياء الأمور", "Linked Parents")}</th>
                      <th className="p-3 text-start">{t("إجراء", "Action")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-text-muted">
                          {t("لا يوجد طلاب مطابقون للبحث", "No matching students")}
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((st: any) => (
                        <tr key={st.id} className="border-b border-card-border/60 last:border-0">
                          <td className="p-3 font-bold">
                            <div>{st.user.nameAr}</div>
                            <div className="text-[11px] font-normal text-text-muted">{st.user.nameEn}</div>
                          </td>
                          <td className="p-3 text-text-muted" dir="ltr">
                            {st.user.email}
                          </td>
                          <td className="p-3">
                            <select
                              value={st.classroomId}
                              onChange={(e) =>
                                submitAction(
                                  {
                                    type: "UPDATE_STUDENT_CLASSROOM",
                                    studentId: st.id,
                                    classroomId: e.target.value,
                                  },
                                  t("تم نقل الطالب للفصل الجديد", "Classroom updated")
                                )
                              }
                              className="rounded-lg border border-card-border bg-surface px-2 py-1 text-xs font-semibold"
                            >
                              {(data?.classrooms || []).map((c: any) => (
                                <option key={c.id} value={c.id}>
                                  {t(c.nameAr, c.nameEn)}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3">
                            {st.parents?.length === 0 ? (
                              <span className="text-text-muted">{t("غير مربوط", "Unlinked")}</span>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {st.parents.map((link: any) => (
                                  <span
                                    key={link.parentId}
                                    className="rounded-md bg-juzour-sage/25 px-2 py-0.5 text-[11px] font-bold text-juzour-green dark:text-juzour-sage"
                                  >
                                    {t(link.parent.nameAr, link.parent.nameEn)}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingUser({
                                    id: st.user.id,
                                    nameAr: st.user.nameAr,
                                    nameEn: st.user.nameEn,
                                    email: st.user.email,
                                    role: st.user.role,
                                  })
                                }
                                className="rounded-lg p-1.5 text-juzour-green hover:bg-juzour-sage/20 dark:text-juzour-gold"
                                title={t("تعديل البيانات / الباسورد", "Edit / Reset Password")}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete("USER", st.user.id)}
                                className="rounded-lg p-1.5 text-juzour-brick hover:bg-juzour-brick/10"
                                title={t("حذف الطالب", "Delete student")}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === "parents" && (
          <div className="space-y-5">
            <div className="grid gap-5 lg:grid-cols-2">
              <form onSubmit={handleCreateParent} className="space-y-3 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
                <h2 className="text-base font-bold">{t("إضافة ولي أمر جديد", "Add New Parent")}</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={prNameAr}
                    onChange={(e) => setPrNameAr(e.target.value)}
                    placeholder={t("الاسم بالعربية", "Arabic Name")}
                    className="rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                    required
                  />
                  <input
                    value={prNameEn}
                    onChange={(e) => setPrNameEn(e.target.value)}
                    placeholder={t("الاسم بالإنجليزية", "English Name")}
                    dir="ltr"
                    className="rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="email"
                    value={prEmail}
                    onChange={(e) => setPrEmail(e.target.value)}
                    placeholder="parent@juzour.edu"
                    dir="ltr"
                    className="rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                    required
                  />
                  <input
                    value={prPassword}
                    onChange={(e) => setPrPassword(e.target.value)}
                    placeholder={t("كلمة المرور", "Password")}
                    dir="ltr"
                    className="rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-juzour-green py-2.5 text-xs font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
                >
                  {t("إضافة ولي الأمر", "Create Parent")}
                </button>
              </form>

              <form onSubmit={handleLinkParent} className="space-y-3 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
                <h2 className="text-base font-bold">{t("ربط ولي أمر بطالب", "Link Parent to Student")}</h2>
                <div>
                  <label className="mb-1 block text-xs font-bold">{t("اختر ولي الأمر", "Select Parent")}</label>
                  <select
                    value={linkParentId}
                    onChange={(e) => setLinkParentId(e.target.value)}
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                    required
                  >
                    {(data?.parents || []).map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {t(p.nameAr, p.nameEn)} ({p.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">{t("اختر الطالب", "Select Student")}</label>
                  <select
                    value={linkStudentId}
                    onChange={(e) => setLinkStudentId(e.target.value)}
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                    required
                  >
                    {(data?.students || []).map((st: any) => (
                      <option key={st.id} value={st.id}>
                        {t(st.user.nameAr, st.user.nameEn)} — {t(st.classroom.nameAr, st.classroom.nameEn)}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-juzour-green py-2.5 text-xs font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
                >
                  <Link2 className="h-4 w-4" />
                  {t("تأكيد الربط", "Link Now")}
                </button>
              </form>
            </div>

            <div className="space-y-3 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
              <h3 className="text-sm font-bold">{t("قائمة أولياء الأمور والأبناء المرتبطين", "Parents & Linked Children")}</h3>
              <div className="space-y-3">
                {(data?.parents || []).map((p: any) => (
                  <div key={p.id} className="rounded-xl border border-card-border bg-surface p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold">{t(p.nameAr, p.nameEn)}</div>
                        <div className="text-xs text-text-muted" dir="ltr">{p.email}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingUser({
                              id: p.id,
                              nameAr: p.nameAr,
                              nameEn: p.nameEn,
                              email: p.email,
                              role: p.role,
                            })
                          }
                          className="rounded-lg p-1.5 text-juzour-green hover:bg-juzour-sage/20 dark:text-juzour-gold"
                          title={t("تعديل البيانات / الباسورد", "Edit / Reset Password")}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete("USER", p.id)}
                          className="rounded-lg p-1.5 text-juzour-brick hover:bg-juzour-brick/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {p.parentLinks?.length === 0 ? (
                        <span className="text-xs text-text-muted">
                          {t("لم يتم ربط أي أبناء بعد", "No linked children yet")}
                        </span>
                      ) : (
                        p.parentLinks.map((link: any) => (
                          <div
                            key={link.studentId}
                            className="inline-flex items-center gap-2 rounded-lg border border-juzour-green/30 bg-juzour-sage/20 px-3 py-1 text-xs font-bold text-juzour-green dark:text-juzour-sage"
                          >
                            <span>
                              {t(link.student.user.nameAr, link.student.user.nameEn)} (
                              {t(link.student.classroom.nameAr, link.student.classroom.nameEn)})
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUnlink(p.id, link.studentId)}
                              className="text-juzour-brick hover:opacity-80"
                              title={t("فك الربط", "Unlink")}
                            >
                              <Unlink className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "teachers" && (
          <div className="space-y-5">
            <form onSubmit={handleCreateTeacher} className="space-y-4 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
              <h2 className="text-base font-bold">{t("إضافة معلم جديد (مفعّل مباشرة)", "Add New Teacher (Pre-approved)")}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  value={trNameAr}
                  onChange={(e) => setTrNameAr(e.target.value)}
                  placeholder={t("الاسم بالعربية", "Arabic Name")}
                  className="rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                  required
                />
                <input
                  value={trNameEn}
                  onChange={(e) => setTrNameEn(e.target.value)}
                  placeholder={t("الاسم بالإنجليزية", "English Name")}
                  dir="ltr"
                  className="rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                />
                <input
                  type="email"
                  value={trEmail}
                  onChange={(e) => setTrEmail(e.target.value)}
                  placeholder="teacher@juzour.edu"
                  dir="ltr"
                  className="rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                  required
                />
                <input
                  value={trPassword}
                  onChange={(e) => setTrPassword(e.target.value)}
                  placeholder={t("كلمة المرور", "Password")}
                  dir="ltr"
                  className="rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                  required
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-juzour-green px-5 py-2.5 text-xs font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
              >
                <Plus className="h-4 w-4" />
                {t("إضافة المعلم", "Create Teacher")}
              </button>
            </form>

            <div className="space-y-3 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">
                  {t("إدارة موافقات وصلاحيات المعلمين", "Teacher Approvals & Class/Subject Permissions")}
                </h3>
                {pendingTeachers > 0 && (
                  <span className="rounded-lg bg-juzour-brick/15 px-2.5 py-1 text-xs font-bold text-juzour-brick dark:text-red-300">
                    {t(`${pendingTeachers} طلبات في انتظار الموافقة`, `${pendingTeachers} pending approval`)}
                  </span>
                )}
              </div>

              {(data?.teachers || []).length === 0 ? (
                <p className="py-6 text-center text-xs text-text-muted">
                  {t("لا يوجد معلمين مسجلين", "No teachers registered")}
                </p>
              ) : (
                data.teachers.map((tr: any) => {
                  const draft = getDraft(tr.id);
                  const availableSubjects = getSubjectsForClassroom(draft.classroomId);
                  const selectedSubjectId = availableSubjects.some((s: any) => s.id === draft.subjectId)
                    ? draft.subjectId
                    : availableSubjects[0]?.id || "";

                  return (
                    <div
                      key={tr.id}
                      className={`space-y-3 rounded-xl border p-4 text-xs ${
                        tr.isApproved
                          ? "border-card-border bg-surface"
                          : "border-juzour-gold bg-juzour-gold/10"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold">{t(tr.nameAr, tr.nameEn)}</span>
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                tr.isApproved
                                  ? "bg-juzour-sage/30 text-juzour-green dark:text-juzour-sage"
                                  : "bg-juzour-brick/15 text-juzour-brick dark:text-red-300"
                              }`}
                            >
                              {tr.isApproved
                                ? t("مفعّل", "Approved")
                                : t("موقوف — بانتظار الموافقة", "Pending Approval")}
                            </span>
                          </div>
                          <div className="mt-0.5 text-text-muted" dir="ltr">
                            {tr.email}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {!tr.isApproved ? (
                            <button
                              type="button"
                              onClick={() =>
                                submitAction(
                                  {
                                    type: "TOGGLE_TEACHER_APPROVAL",
                                    teacherId: tr.id,
                                    isApproved: true,
                                  },
                                  t("تمت الموافقة وتفعيل حساب المعلم", "Teacher account approved")
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-juzour-green px-3 py-1.5 font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {t("موافقة وتفعيل", "Approve")}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                submitAction(
                                  {
                                    type: "TOGGLE_TEACHER_APPROVAL",
                                    teacherId: tr.id,
                                    isApproved: false,
                                  },
                                  t("تم إيقاف حساب المعلم", "Teacher account suspended")
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-juzour-brick/40 px-3 py-1.5 font-bold text-juzour-brick hover:bg-juzour-brick/10"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              {t("إيقاف الحساب", "Suspend")}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setEditingUser({
                                id: tr.id,
                                nameAr: tr.nameAr,
                                nameEn: tr.nameEn,
                                email: tr.email,
                                role: tr.role,
                              })
                            }
                            className="rounded-lg p-1.5 text-juzour-green hover:bg-juzour-sage/20 dark:text-juzour-gold"
                            title={t("تعديل البيانات / الباسورد", "Edit / Reset Password")}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete("USER", tr.id)}
                            className="rounded-lg p-1.5 text-juzour-brick hover:bg-juzour-brick/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2.5 border-t border-card-border/70 pt-3">
                        <div className="text-[11px] font-bold text-text-muted">
                          {t("الصلاحيات الممنوحة (الفصول والمواد التي يراها هذا المعلم فقط):", "Assigned Scope (Classrooms & Subjects visible to this teacher):")}
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {(tr.teacherAssignments || []).length === 0 ? (
                            <span className="text-[11px] text-text-muted">
                              {t("لم يتم تعيين أي فصول أو مواد بعد — لن يرى شيئاً حتى تمنحه صلاحية.", "No assignments yet — teacher will see nothing until assigned.")}
                            </span>
                          ) : (
                            tr.teacherAssignments.map((asgn: any) => (
                              <span
                                key={asgn.id}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-juzour-green/30 bg-juzour-sage/20 px-2.5 py-1 text-[11px] font-bold text-juzour-green dark:text-juzour-sage"
                              >
                                <span>
                                  {t(asgn.classroom.nameAr, asgn.classroom.nameEn)} •{" "}
                                  {t(asgn.subject.nameAr, asgn.subject.nameEn)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    submitAction(
                                      {
                                        type: "REMOVE_TEACHER_ASSIGNMENT",
                                        assignmentId: asgn.id,
                                      },
                                      t("تم سحب الصلاحية", "Permission removed")
                                    )
                                  }
                                  className="text-juzour-brick hover:opacity-80"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            ))
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <select
                            value={draft.classroomId}
                            onChange={(e) => updateDraft(tr.id, { classroomId: e.target.value })}
                            className="rounded-lg border border-card-border bg-card px-2.5 py-1.5 text-xs font-semibold"
                          >
                            {(data?.classrooms || []).map((c: any) => (
                              <option key={c.id} value={c.id}>
                                {t(c.nameAr, c.nameEn)}
                              </option>
                            ))}
                          </select>

                          <select
                            value={selectedSubjectId}
                            onChange={(e) => updateDraft(tr.id, { subjectId: e.target.value })}
                            className="rounded-lg border border-card-border bg-card px-2.5 py-1.5 text-xs font-semibold"
                          >
                            {availableSubjects.map((s: any) => (
                              <option key={s.id} value={s.id}>
                                {t(s.nameAr, s.nameEn)}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => handleAssignTeacher(tr.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-juzour-green px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {t("منح صلاحية", "Grant Access")}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {activeTab === "academic" && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-4 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
              <h2 className="text-base font-bold">{t("إدارة الفصول", "Manage Classrooms")}</h2>
              <form onSubmit={handleCreateClassroom} className="space-y-2.5">
                <input
                  value={clsNameAr}
                  onChange={(e) => setClsNameAr(e.target.value)}
                  placeholder={t("اسم الفصل بالعربية (مثال: الصف الخامس أ)", "Arabic Classroom Name")}
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                  required
                />
                <input
                  value={clsNameEn}
                  onChange={(e) => setClsNameEn(e.target.value)}
                  placeholder="English Name (e.g., Grade 5 - A)"
                  dir="ltr"
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-juzour-green py-2 text-xs font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
                >
                  {t("إضافة فصل", "Add Classroom")}
                </button>
              </form>

              <div className="space-y-2 pt-2">
                {(data?.classrooms || []).map((c: any) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-card-border bg-surface px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-bold">{c.nameAr}</div>
                      <div className="text-[11px] text-text-muted">
                        {c.nameEn} • {c._count?.students || 0} {t("طالب", "students")} •{" "}
                        {c._count?.subjects || 0} {t("مواد", "subjects")}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete("CLASSROOM", c.id)}
                      className="rounded-lg p-1.5 text-juzour-brick hover:bg-juzour-brick/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
              <h2 className="text-base font-bold">{t("إدارة المواد الدراسية", "Manage Subjects")}</h2>
              <form onSubmit={handleCreateSubject} className="space-y-3">
                <input
                  value={subNameAr}
                  onChange={(e) => setSubNameAr(e.target.value)}
                  placeholder={t("اسم المادة بالعربية (مثال: العلوم)", "Arabic Subject Name")}
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                  required
                />
                <input
                  value={subNameEn}
                  onChange={(e) => setSubNameEn(e.target.value)}
                  placeholder="English Name (e.g., Science)"
                  dir="ltr"
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                />

                <div className="space-y-2 rounded-xl border border-card-border bg-surface p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">
                      {t("الصفوف التي تدرس هذه المادة:", "Assigned Classrooms:")}
                    </span>
                    {(data?.classrooms || []).length > 0 && (
                      <button
                        type="button"
                        onClick={toggleAllNewSubjectClassrooms}
                        className="text-[11px] font-bold text-juzour-green hover:underline dark:text-juzour-gold"
                      >
                        {subClassroomIds.length === (data?.classrooms || []).length
                          ? t("إلغاء التحديد", "Clear All")
                          : t("تحديد الكل", "Select All")}
                      </button>
                    )}
                  </div>

                  {(data?.classrooms || []).length === 0 ? (
                    <p className="text-[11px] text-text-muted">
                      {t("أضف صفوف أولاً لربطها بالمادة", "Add classrooms first")}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {(data?.classrooms || []).map((c: any) => {
                        const selected = subClassroomIds.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => toggleNewSubjectClassroom(c.id)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                              selected
                                ? "border-juzour-green bg-juzour-green text-white dark:border-juzour-gold dark:bg-juzour-gold dark:text-juzour-ink"
                                : "border-card-border bg-card text-text-muted hover:border-juzour-green"
                            }`}
                          >
                            {selected && <Check className="h-3 w-3" />}
                            <span>{t(c.nameAr, c.nameEn)}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-juzour-green py-2 text-xs font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
                >
                  {t("إضافة مادة", "Add Subject")}
                </button>
              </form>

              <div className="space-y-2.5 pt-2">
                {(data?.subjects || []).map((s: any) => {
                  const assignedIds = (s.classrooms || []).map((cs: any) => cs.classroomId);
                  const isEditing = editingSubjectId === s.id;

                  return (
                    <div
                      key={s.id}
                      className="space-y-2.5 rounded-xl border border-card-border bg-surface p-3.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold">{s.nameAr}</div>
                          <div className="text-[11px] text-text-muted">{s.nameEn}</div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingSubjectId(isEditing ? null : s.id)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                              isEditing
                                ? "border-juzour-green bg-juzour-green text-white dark:border-juzour-gold dark:bg-juzour-gold dark:text-juzour-ink"
                                : "border-card-border bg-card text-text-muted hover:text-text-main"
                            }`}
                          >
                            <SlidersHorizontal className="h-3 w-3" />
                            <span>{t("الصفوف", "Classes")}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete("SUBJECT", s.id)}
                            className="rounded-lg p-1.5 text-juzour-brick hover:bg-juzour-brick/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {!isEditing && (
                        <div className="flex flex-wrap gap-1.5">
                          {assignedIds.length === 0 ? (
                            <span className="text-[11px] text-text-muted">
                              {t("غير مرتبطة بصفوف بعد", "No classrooms assigned yet")}
                            </span>
                          ) : (
                            s.classrooms.map((cs: any) => (
                              <span
                                key={cs.classroomId}
                                className="rounded-md bg-juzour-sage/25 px-2 py-0.5 text-[11px] font-bold text-juzour-green dark:text-juzour-sage"
                              >
                                {t(cs.classroom.nameAr, cs.classroom.nameEn)}
                              </span>
                            ))
                          )}
                        </div>
                      )}

                      {isEditing && (
                        <div className="space-y-1.5 border-t border-card-border pt-2.5">
                          <p className="text-[11px] font-bold text-text-muted">
                            {t("اضغط على الصف لإضافته أو إزالته من المادة:", "Click a classroom to assign or unassign:")}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {(data?.classrooms || []).map((c: any) => {
                              const active = assignedIds.includes(c.id);
                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => handleToggleSubjectClassroom(s.id, c.id)}
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                                    active
                                      ? "border-juzour-green bg-juzour-green text-white dark:border-juzour-gold dark:bg-juzour-gold dark:text-juzour-ink"
                                      : "border-card-border bg-card text-text-muted hover:border-juzour-green"
                                  }`}
                                >
                                  {active && <Check className="h-3 w-3" />}
                                  <span>{t(c.nameAr, c.nameEn)}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>

      <AdminEditUserModal
        user={editingUser}
        onClose={() => setEditingUser(null)}
        onSaved={loadAdminData}
        onToast={showToast}
      />
    </div>
  );
}