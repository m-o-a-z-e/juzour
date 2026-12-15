"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/Providers";
import { X, Save, Eye, EyeOff, KeyRound } from "lucide-react";

export interface EditableUser {
  id: string;
  nameAr: string;
  nameEn: string;
  email: string;
  role: string;
}

interface AdminEditUserModalProps {
  user: EditableUser | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onToast: (msg: string, isError?: boolean) => void;
}

export function AdminEditUserModal({
  user,
  onClose,
  onSaved,
  onToast,
}: AdminEditUserModalProps) {
  const { t } = useLanguage();
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setNameAr(user.nameAr);
      setNameEn(user.nameEn);
      setEmail(user.email);
      setNewPassword("");
      setShowPassword(false);
    }
  }, [user]);

  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "UPDATE_USER",
        userId: user.id,
        nameAr,
        nameEn,
        email,
        newPassword: newPassword.trim() || undefined,
      }),
    });

    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      onToast(data.error || t("تعذر تحديث البيانات", "Update failed"), true);
      return;
    }

    await onSaved();
    onToast(
      newPassword.trim()
        ? t("تم تحديث البيانات وكلمة المرور بنجاح", "User info and password updated")
        : t("تم تحديث بيانات الحساب بنجاح", "User updated successfully")
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-card-border bg-card p-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-card-border pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-juzour-green dark:text-juzour-gold" />
            <h3 className="text-sm font-bold">
              {t("تعديل بيانات الحساب / كلمة المرور", "Edit Account & Reset Password")}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-text-muted hover:bg-surface hover:text-text-main"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-bold">{t("الاسم بالعربية", "Arabic Name")}</label>
            <input
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold">{t("الاسم بالإنجليزية", "English Name")}</label>
            <input
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              dir="ltr"
              className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold">{t("البريد الإلكتروني", "Email")}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              dir="ltr"
              className="w-full rounded-xl border border-card-border bg-surface px-3 py-2 text-xs"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold">
              {t("كلمة مرور جديدة (اتركها فارغة لو مش هتغيرها)", "New Password (leave empty to keep current)")}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                dir="ltr"
                className="w-full rounded-xl border border-card-border bg-surface py-2 pe-9 ps-3 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute end-3 top-2 text-text-muted hover:text-text-main"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-card-border px-4 py-2 text-xs font-bold"
            >
              {t("إلغاء", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-juzour-green px-4 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50 dark:bg-juzour-gold dark:text-juzour-ink"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? t("جاري الحفظ...", "Saving...") : t("حفظ التعديلات", "Save Changes")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}