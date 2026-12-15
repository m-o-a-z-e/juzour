"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import { useLanguage } from "@/components/Providers";
import { FileSpreadsheet, Download, Upload, CheckCircle2, AlertCircle } from "lucide-react";

interface AdminBulkImportProps {
  onImported: () => Promise<void>;
  onToast: (msg: string, isError?: boolean) => void;
}

export function AdminBulkImport({ onImported, onToast }: AdminBulkImportProps) {
  const { t } = useLanguage();
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [fileName, setFileName] = useState("");
  const [importing, setImporting] = useState(false);
  const [report, setReport] = useState<any>(null);

  const handleDownloadTemplate = () => {
    const sample = [
      {
        studentNameAr: "يوسف أحمد",
        studentNameEn: "Youssef Ahmed",
        studentEmail: "youssef.ahmed@juzour.edu",
        studentPassword: "123456",
        classroomName: "الصف الخامس أ",
        parentNameAr: "أحمد علي",
        parentNameEn: "Ahmed Ali",
        parentEmail: "ahmed.parent@juzour.edu",
        parentPassword: "123456",
      },
      {
        studentNameAr: "مريم أحمد",
        studentNameEn: "Mariam Ahmed",
        studentEmail: "mariam.ahmed@juzour.edu",
        studentPassword: "123456",
        classroomName: "الصف الرابع أ",
        parentNameAr: "أحمد علي",
        parentNameEn: "Ahmed Ali",
        parentEmail: "ahmed.parent@juzour.edu",
        parentPassword: "123456",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sample);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Students");
    XLSX.writeFile(workbook, "juzour-students-template.xlsx");
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: "" });

      setParsedRows(rows);
      setFileName(file.name);
      setReport(null);
    } catch {
      onToast(t("تعذر قراءة الملف، تأكد إنه Excel أو CSV سليم", "Failed to read file"), true);
    }
  };

  const handleImport = async () => {
    if (parsedRows.length === 0) return;
    setImporting(true);

    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "BULK_IMPORT_STUDENTS",
        rows: parsedRows,
      }),
    });

    const data = await res.json();
    setImporting(false);

    if (!res.ok) {
      onToast(data.error || t("تعذر الاستيراد", "Import failed"), true);
      return;
    }

    setReport(data.summary);
    setParsedRows([]);
    setFileName("");
    await onImported();
    onToast(
      t(
        `تم استيراد ${data.summary.createdStudents} طالب بنجاح`,
        `Imported ${data.summary.createdStudents} students`
      )
    );
  };

  return (
    <div className="space-y-3 rounded-2xl border border-card-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-juzour-green dark:text-juzour-gold" />
          <div>
            <h2 className="text-base font-bold">
              {t("استيراد جماعي من Excel / CSV", "Bulk Import from Excel / CSV")}
            </h2>
            <p className="text-[11px] text-text-muted">
              {t(
                "ارفع شيت الطلاب لإنشاء حساباتهم وحسابات أولياء أمورهم وفصولهم وربطهم تلقائياً دفعة واحدة",
                "Upload a sheet to create students, parents, classrooms, and link them automatically"
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="inline-flex items-center gap-1.5 rounded-xl border border-juzour-green/40 bg-juzour-sage/20 px-3.5 py-2 text-xs font-bold text-juzour-green hover:opacity-90 dark:border-juzour-gold/40 dark:text-juzour-gold"
        >
          <Download className="h-3.5 w-3.5" />
          {t("تحميل نموذج Excel جاهز", "Download Excel Template")}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-card-border bg-surface px-4 py-3 text-xs font-bold text-text-main transition hover:border-juzour-green dark:hover:border-juzour-gold">
          <Upload className="h-4 w-4 text-juzour-green dark:text-juzour-gold" />
          <span>
            {fileName
              ? `${fileName} (${parsedRows.length} ${t("صف جاهز", "rows ready")})`
              : t("اختر ملف .xlsx أو .csv لرفعه", "Choose .xlsx or .csv file")}
          </span>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleFileChange}
          />
        </label>

        {parsedRows.length > 0 && (
          <button
            type="button"
            disabled={importing}
            onClick={handleImport}
            className="rounded-xl bg-juzour-green px-5 py-3 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50 dark:bg-juzour-gold dark:text-juzour-ink"
          >
            {importing
              ? t("جاري الاستيراد...", "Importing...")
              : t(`بدء الاستيراد (${parsedRows.length})`, `Start Import (${parsedRows.length})`)}
          </button>
        )}
      </div>

      {report && (
        <div className="space-y-2 rounded-xl border border-card-border bg-surface p-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-3 font-bold text-juzour-green dark:text-juzour-sage">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-4 w-4" />
              {t(`طلاب جدد: ${report.createdStudents}`, `Students: ${report.createdStudents}`)}
            </span>
            <span>
              {t(`أولياء أمور جدد: ${report.createdParents}`, `Parents: ${report.createdParents}`)}
            </span>
            <span>
              {t(`فصول جديدة: ${report.createdClassrooms}`, `Classrooms: ${report.createdClassrooms}`)}
            </span>
          </div>

          {report.skipped?.length > 0 && (
            <div className="space-y-1 border-t border-card-border pt-2 text-[11px] text-juzour-brick dark:text-red-300">
              <div className="flex items-center gap-1 font-bold">
                <AlertCircle className="h-3.5 w-3.5" />
                {t(`صفوف تم تخطيها (${report.skipped.length}):`, `Skipped rows (${report.skipped.length}):`)}
              </div>
              <ul className="max-h-28 space-y-0.5 overflow-y-auto">
                {report.skipped.map((item: any, idx: number) => (
                  <li key={idx}>
                    {t(`صف ${item.row}`, `Row ${item.row}`)} ({item.email}): {item.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}