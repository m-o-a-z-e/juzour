"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { useLanguage } from "@/components/Providers";
import { UserPlus, Clock, Eye, EyeOff } from "lucide-react";

type SignupRole = "STUDENT" | "PARENT" | "TEACHER" | "ADMIN";

export default function SignupPage() {
  const { t } = useLanguage();
  const router = useRouter();

  const [role, setRole] = useState<SignupRole>("STUDENT");
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [classroomId, setClassroomId] = useState("");

  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [canRegisterAdmin, setCanRegisterAdmin] = useState(false);
  const [error, setError] = useState("");
  const [pendingMessage, setPendingMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadOptions = async () => {
      const res = await fetch("/api/auth/signup");
      if (res.ok) {
        const data = await res.json();
        setClassrooms(data.classrooms || []);
        setCanRegisterAdmin(Boolean(data.canRegisterAdmin));
        if (data.classrooms?.[0]) {
          setClassroomId(data.classrooms[0].id);
        }
      }
    };
    loadOptions();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nameAr,
        nameEn,
        email,
        password,
        role,
        classroomId: role === "STUDENT" ? classroomId : undefined,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || t("تعذر إنشاء الحساب", "Signup failed"));
      setLoading(false);
      return;
    }

    if (data.pendingApproval) {
      setPendingMessage(data.message);
      setLoading(false);
      return;
    }

    router.push(data.redirectTo || "/");
    router.refresh();
  };

  const roleOptions: { key: SignupRole; ar: string; en: string }[] = [
    { key: "STUDENT", ar: "طالب", en: "Student" },
    { key: "PARENT", ar: "ولي أمر", en: "Parent" },
    { key: "TEACHER", ar: "معلم", en: "Teacher" },
    ...(canRegisterAdmin ? [{ key: "ADMIN" as SignupRole, ar: "إدارة", en: "Admin" }] : []),
  ];

  return (
    <div className="min-h-screen bg-surface text-text-main">
      <TopBar />

      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-10">
        {pendingMessage ? (
          <div className="space-y-4 rounded-2xl border border-card-border bg-card p-6 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-juzour-gold/25 text-juzour-green dark:text-juzour-gold">
              <Clock className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-extrabold text-juzour-green dark:text-juzour-gold">
              {t("حسابك في انتظار الموافقة", "Account Pending Approval")}
            </h1>
            <p className="text-xs leading-relaxed text-text-muted">{pendingMessage}</p>
            <Link
              href="/login"
              className="inline-block w-full rounded-xl bg-juzour-green py-2.5 text-xs font-bold text-white hover:opacity-90 dark:bg-juzour-gold dark:text-juzour-ink"
            >
              {t("الانتقال لصفحة تسجيل الدخول", "Go to Sign In")}
            </Link>
          </div>
        ) : (
          <div className="space-y-5 rounded-2xl border border-card-border bg-card p-6 shadow-sm">
            <div className="text-center">
              <h1 className="text-2xl font-extrabold text-juzour-green dark:text-juzour-gold">
                {t("إنشاء حساب جديد", "Create Account")}
              </h1>
              <p className="mt-1 text-xs text-text-muted">
                {t("اختر نوع حسابك وأكمل بياناتك", "Select your role and fill in your details")}
              </p>
            </div>

            {error && (
              <div className="rounded-xl bg-juzour-brick/15 px-3.5 py-2.5 text-xs font-bold text-juzour-brick dark:bg-juzour-brick/30 dark:text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold">{t("نوع الحساب", "Account Role")}</label>
                <div className="grid grid-cols-3 gap-2">
                  {roleOptions.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setRole(opt.key)}
                      className={`rounded-xl border py-2 text-xs font-bold transition ${
                        role === opt.key
                          ? "border-juzour-green bg-juzour-green text-white dark:border-juzour-gold dark:bg-juzour-gold dark:text-juzour-ink"
                          : "border-card-border bg-surface text-text-muted hover:text-text-main"
                      }`}
                    >
                      {t(opt.ar, opt.en)}
                    </button>
                  ))}
                </div>
              </div>

              {role === "TEACHER" && (
                <div className="rounded-xl border border-juzour-gold/40 bg-juzour-gold/15 px-3 py-2 text-[11px] font-semibold text-juzour-ink dark:text-juzour-gold">
                  {t(
                    "ملاحظة: حسابات المعلمين تتطلب موافقة الإدارة وتحديد الفصول والمواد قبل الدخول.",
                    "Note: Teacher accounts require admin approval and class/subject assignment before login."
                  )}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold">{t("الاسم بالعربية", "Arabic Name")}</label>
                  <input
                    value={nameAr}
                    onChange={(e) => setNameAr(e.target.value)}
                    placeholder={t("أحمد محمد", "Ahmed Mohamed")}
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">{t("الاسم بالإنجليزية", "English Name")}</label>
                  <input
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    placeholder="Ahmed Mohamed"
                    dir="ltr"
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {role === "STUDENT" && (
                <div>
                  <label className="mb-1 block text-xs font-bold">{t("الصف / الفصل الدراسي", "Classroom")}</label>
                  <select
                    value={classroomId}
                    onChange={(e) => setClassroomId(e.target.value)}
                    className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                    required
                  >
                    {classrooms.map((c) => (
                      <option key={c.id} value={c.id}>
                        {t(c.nameAr, c.nameEn)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold">{t("البريد الإلكتروني", "Email")}</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@juzour.edu"
                  dir="ltr"
                  className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">{t("كلمة المرور", "Password")}</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    className="w-full rounded-xl border border-card-border bg-surface py-2 pe-10 ps-3 text-xs"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute end-3 top-2 text-text-muted transition hover:text-text-main"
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
                <UserPlus className="h-4 w-4" />
                {loading ? t("جاري إنشاء الحساب...", "Creating...") : t("إنشاء الحساب", "Sign Up")}
              </button>
            </form>

            <p className="text-center text-xs text-text-muted">
              {t("لديك حساب بالفعل؟", "Already have an account?")}{" "}
              <Link
                href="/login"
                className="font-bold text-juzour-green hover:underline dark:text-juzour-gold"
              >
                {t("تسجيل الدخول", "Sign In")}
              </Link>
            </p>
          </div>
        )}
      </main>
    </div>
  );
}