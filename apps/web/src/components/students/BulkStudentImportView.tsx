"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  CloudUpload,
  Columns3,
  CopyCheck,
  Download,
  FileSpreadsheet,
  Info,
  Loader2,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { FadeIn, PageTransition } from "@/components/motion";
import { CURATOR_EASE, FAST_TRANSITION } from "@/components/motion/presets";
import { api, type CreateStudentInput, type Student } from "@/lib/api";
import { cn } from "@/lib/utils";

export interface BulkStudentImportViewProps {
  existingEmails: string[];
}

interface ParsedRow {
  rowNumber: number;
  firstName: string;
  lastName: string;
  email: string;
  gradeLevel: string;
  section: string;
  stream: Student["stream"];
  guardianName: string;
  guardianPhone: string;
  errors: {
    firstName?: string;
    lastName?: string;
    email?: string;
    gradeLevel?: string;
  };
}

type ImportStep = 1 | 2 | 3 | 4;

const SAMPLE_CSV_CONTENT = [
  "First Name,Last Name,Email Address,Grade Level,Section,Stream,Guardian Name,Guardian Phone",
  "Sarah,Jennings,s.jennings@school.com,Grade 10,Alpha Section,STEM,Rebecca Jennings,+1 (555) 201-4410",
  "Michael,Chen,,Grade 11,Beta Section,STEM,Daniel Chen,+1 (555) 201-4411",
  "Emma,Stone,e.stone@school.com,Grade 9,Alpha Section,Humanities,Claire Stone,+1 (555) 201-4412",
  "David,Miller,d.miller@school.com,G-Twelve,Gamma Section,Business,Robert Miller,+1 (555) 201-4413",
  "Lucas,Brown,l.brown@school.com,Grade 12,Gamma Section,STEM,Hannah Brown,+1 (555) 201-4414",
].join("\n");

const TEMPLATE_CSV_CONTENT = [
  "First Name,Last Name,Email Address,Grade Level,Section,Stream,Guardian Name,Guardian Phone",
  "Clara,Mensah,clara.mensah@school.edu,Grade 10,Alpha Section,STEM,Kwabena Mensah,+1 (555) 018-9921",
  "Owen,Brooks,owen.brooks@school.edu,Grade 11,Beta Section,Humanities,Sarah Brooks,+1 (555) 018-9922",
].join("\n");

const VALID_GRADE_PATTERN = /^(Grade\s+(?:[1-9]|1[0-2])|Year\s+(?:[1-9]|1[0-3])|SHS\s+[1-3])$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Splits a single CSV line respecting quoted commas.
 */
function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeStream(raw: string): Student["stream"] {
  const val = raw.trim().toLowerCase();
  if (val === "humanities") return "Humanities";
  if (val === "business") return "Business";
  if (val === "arts") return "Arts";
  if (val === "general") return "General";
  return "STEM";
}

function validateRows(
  rawRows: Omit<ParsedRow, "errors">[],
  existingEmails: Set<string>
): ParsedRow[] {
  const seenEmails = new Set<string>();

  return rawRows.map((row) => {
    const errors: ParsedRow["errors"] = {};

    if (!row.firstName.trim()) {
      errors.firstName = "Missing Field";
    }
    if (!row.lastName.trim()) {
      errors.lastName = "Missing Field";
    }

    const emailLower = row.email.trim().toLowerCase();
    if (!emailLower) {
      errors.email = "Missing Field";
    } else if (!EMAIL_PATTERN.test(emailLower)) {
      errors.email = "Invalid Email";
    } else if (existingEmails.has(emailLower)) {
      errors.email = "Duplicate in School";
    } else if (seenEmails.has(emailLower)) {
      errors.email = "Duplicate in CSV";
    } else {
      seenEmails.add(emailLower);
    }

    if (!row.gradeLevel.trim()) {
      errors.gradeLevel = "Missing Field";
    } else if (!VALID_GRADE_PATTERN.test(row.gradeLevel.trim())) {
      errors.gradeLevel = "Invalid Format";
    }

    return { ...row, errors };
  });
}

function parseCsvText(
  csvText: string,
  existingEmails: Set<string>
): ParsedRow[] {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, "")
  );

  const findIndex = (candidates: string[], fallback: number) => {
    const idx = headers.findIndex((h) => candidates.includes(h));
    return idx >= 0 ? idx : fallback;
  };

  const firstIdx = findIndex(["firstname", "first", "givenname"], 0);
  const lastIdx = findIndex(["lastname", "last", "surname", "familyname"], 1);
  const emailIdx = findIndex(["emailaddress", "email", "studentemail"], 2);
  const gradeIdx = findIndex(["gradelevel", "grade", "class", "year"], 3);
  const sectionIdx = findIndex(["section", "homeroom"], 4);
  const streamIdx = findIndex(["stream", "track", "department"], 5);
  const guardianIdx = findIndex(["guardianname", "guardian", "parent"], 6);
  const phoneIdx = findIndex(["guardianphone", "phone", "contact"], 7);

  const extracted: Omit<ParsedRow, "errors">[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.every((c) => c === "")) continue;
    extracted.push({
      rowNumber: i,
      firstName: cols[firstIdx] ?? "",
      lastName: cols[lastIdx] ?? "",
      email: cols[emailIdx] ?? "",
      gradeLevel: cols[gradeIdx] ?? "",
      section: cols[sectionIdx] || "Alpha Section",
      stream: normalizeStream(cols[streamIdx] ?? "STEM"),
      guardianName: cols[guardianIdx] || "Primary Guardian",
      guardianPhone: cols[phoneIdx] || "+1 (555) 010-0000",
    });
  }

  return validateRows(extracted, existingEmails);
}

const STEPS: { num: ImportStep; label: string }[] = [
  { num: 1, label: "Upload" },
  { num: 2, label: "Map Fields" },
  { num: 3, label: "Review" },
  { num: 4, label: "Import" },
];

export function BulkStudentImportView({
  existingEmails,
}: BulkStudentImportViewProps) {
  const { tenant, tenantHref } = useTenant();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const existingEmailSet = useMemo(
    () => new Set(existingEmails.map((e) => e.toLowerCase())),
    [existingEmails]
  );

  // Preload Stitch #6 sample preview so users immediately see the Data Preview & error badges,
  // while dragging or browsing any real CSV replaces it live.
  const [fileName, setFileName] = useState<string>(
    "Sample_Intake_Preview.csv"
  );
  const [rows, setRows] = useState<ParsedRow[]>(() =>
    parseCsvText(SAMPLE_CSV_CONTENT, existingEmailSet)
  );
  const [isDragging, setIsDragging] = useState(false);
  const [rowFilter, setRowFilter] = useState<"ALL" | "VALID" | "ERROR">("ALL");

  // Import execution state
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importStatusText, setImportStatusText] = useState("");
  const [importedCount, setImportedCount] = useState<number | null>(null);
  const [skippedCount, setSkippedCount] = useState<number>(0);

  const errorRows = useMemo(
    () => rows.filter((r) => Object.keys(r.errors).length > 0),
    [rows]
  );
  const validRows = useMemo(
    () => rows.filter((r) => Object.keys(r.errors).length === 0),
    [rows]
  );

  const currentStep: ImportStep = useMemo(() => {
    if (importedCount !== null || isImporting) return 4;
    if (rows.length === 0) return 1;
    if (errorRows.length > 0) return 2;
    return 3;
  }, [importedCount, isImporting, rows.length, errorRows.length]);

  const displayedRows = useMemo(() => {
    if (rowFilter === "VALID") return validRows;
    if (rowFilter === "ERROR") return errorRows;
    return rows;
  }, [rowFilter, rows, validRows, errorRows]);

  const handleDownloadTemplate = () => {
    const blob = new Blob([TEMPLATE_CSV_CONTENT], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ScholarFlow_${tenant.slug}_Student_Template.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const ingestFile = (file: File) => {
    setImportedCount(null);
    setImportProgress(0);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const parsed = parseCsvText(reader.result, existingEmailSet);
        setRows(parsed);
        setRowFilter("ALL");
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) ingestFile(file);
  };

  const handleAutoFixErrors = () => {
    const domain = `${tenant.slug}.edu`;
    const repaired = rows.map((row) => {
      let nextEmail = row.email.trim();
      if (!nextEmail || !EMAIL_PATTERN.test(nextEmail)) {
        const firstSlug = (row.firstName || "scholar")
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");
        const lastSlug = (row.lastName || `${row.rowNumber}`)
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");
        nextEmail = `${firstSlug}.${lastSlug}@${domain}`;
      }

      let nextGrade = row.gradeLevel.trim();
      if (!VALID_GRADE_PATTERN.test(nextGrade)) {
        if (/twelve|12/i.test(nextGrade)) nextGrade = "Grade 12";
        else if (/eleven|11/i.test(nextGrade)) nextGrade = "Grade 11";
        else if (/ten|10/i.test(nextGrade)) nextGrade = "Grade 10";
        else nextGrade = "Grade 10";
      }

      return {
        rowNumber: row.rowNumber,
        firstName: row.firstName.trim() || "Scholar",
        lastName: row.lastName.trim() || `#${row.rowNumber}`,
        email: nextEmail,
        gradeLevel: nextGrade,
        section: row.section,
        stream: row.stream,
        guardianName: row.guardianName,
        guardianPhone: row.guardianPhone,
      };
    });

    setRows(validateRows(repaired, existingEmailSet));
    setRowFilter("ALL");
  };

  const handleRemoveRow = (rowNumber: number) => {
    const remaining = rows
      .filter((r) => r.rowNumber !== rowNumber)
      .map(({ errors: _unused, ...rest }) => {
        void _unused;
        return rest;
      });
    setRows(validateRows(remaining, existingEmailSet));
  };

  const handleStartImport = async () => {
    if (validRows.length === 0 || isImporting) return;

    setIsImporting(true);
    setImportProgress(12);
    setImportStatusText("Validating scholar records & checking duplicates...");

    const stages = [
      { pct: 38, text: `Assigning admission numbers for ${tenant.shortName}...` },
      { pct: 68, text: `Writing ${validRows.length} scholar records to directory...` },
      { pct: 92, text: "Syncing homeroom sections & guardian contacts..." },
    ];

    for (const stage of stages) {
      await new Promise((resolve) => setTimeout(resolve, 360));
      setImportProgress(stage.pct);
      setImportStatusText(stage.text);
    }

    const prefix = tenant.logoInitials.toUpperCase();
    const payload: CreateStudentInput[] = validRows.map((row, index) => ({
      admissionNumber: `#${prefix}-2026-${Math.floor(2000 + Math.random() * 7000) + index}`,
      firstName: row.firstName.trim(),
      lastName: row.lastName.trim(),
      email: row.email.trim(),
      gradeLevel: row.gradeLevel.trim(),
      section: row.section,
      classId: "cls_oak_10a",
      className: `${row.gradeLevel.trim()} — ${row.section}`,
      stream: row.stream,
      status: "ACTIVE",
      gender: "Other",
      dateOfBirth: "2010-01-15",
      guardianName: row.guardianName,
      guardianPhone: row.guardianPhone,
      guardianEmail: `guardian.${row.lastName.toLowerCase()}@example.com`,
    }));

    const created = await api.students.bulkCreateStudents(tenant.id, payload);
    setImportProgress(100);
    setImportStatusText("Import completed successfully.");
    setSkippedCount(errorRows.length);
    setImportedCount(created.length);
    setIsImporting(false);
  };

  return (
    <PageTransition className="max-w-6xl mx-auto space-y-8">
      {/* Header & Breadcrumbs */}
      <FadeIn>
        <div>
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs font-bold text-on-surface-variant mb-2"
          >
            <Link
              href={tenantHref("students")}
              className="hover:text-primary transition-colors"
            >
              Students
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-on-surface">Bulk Student Upload</span>
          </nav>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-primary tracking-tight">
            Bulk Student Upload
          </h1>
          <p className="text-on-surface-variant mt-1 font-medium">
            Onboard multiple scholars into {tenant.name} at once by uploading a
            formatted CSV spreadsheet.
          </p>
        </div>
      </FadeIn>

      {/* 4-Step Progress Indicator (Matches Stitch #6) */}
      <div className="flex items-center justify-center py-2">
        <div className="flex items-center w-full max-w-3xl">
          {STEPS.map((step, index) => {
            const isCompleted = currentStep > step.num || importedCount !== null;
            const isActive = currentStep === step.num && importedCount === null;

            return (
              <div
                key={step.num}
                className="flex items-center flex-1 last:flex-none"
              >
                <div className="flex flex-col items-center relative z-10">
                  <div
                    className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-sm transition-all duration-standard",
                      isCompleted || isActive
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-highest text-on-surface-variant",
                      isActive && "ring-4 ring-primary-fixed shadow-md"
                    )}
                  >
                    {isCompleted ? <Check className="w-4 h-4" /> : step.num}
                  </div>
                  <span
                    className={cn(
                      "text-xs mt-2 whitespace-nowrap",
                      isCompleted || isActive
                        ? "font-bold text-primary"
                        : "font-medium text-on-surface-variant"
                    )}
                  >
                    {step.label}
                  </span>
                </div>

                {index < STEPS.length - 1 && (
                  <div className="h-1 flex-1 mx-2 sm:mx-4 -mt-6 rounded-full bg-primary/15 overflow-hidden">
                    <motion.div
                      initial={false}
                      animate={{
                        width: currentStep > step.num ? "100%" : "0%",
                      }}
                      transition={{ duration: 0.35, ease: CURATOR_EASE }}
                      className="h-full bg-primary rounded-full"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Workspace Card */}
      <section className="bg-surface-container-lowest rounded-3xl shadow-ambient p-6 sm:p-8 space-y-8">
        {/* Upload Header & Template Download */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <h2 className="text-lg font-bold text-on-surface flex items-center gap-2.5">
              <CloudUpload className="w-5 h-5 text-secondary" />
              <span>Select Your Data File</span>
            </h2>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setImportedCount(null);
                  setFileName("Sample_Intake_Preview.csv");
                  setRows(parseCsvText(SAMPLE_CSV_CONTENT, existingEmailSet));
                }}
                className="text-xs font-bold text-on-surface-variant hover:text-primary transition-colors"
              >
                Reload Sample Preview
              </button>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
              >
                <Download className="w-4 h-4" />
                <span>Download Student_Template.csv</span>
              </button>
            </div>
          </div>

          {/* Drag-and-Drop CSV Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={cn(
              "border-2 border-dashed rounded-3xl p-10 sm:p-12 flex flex-col items-center justify-center text-center transition-all duration-fast cursor-pointer group",
              isDragging
                ? "border-primary bg-primary-fixed/20 scale-[1.01]"
                : "border-outline-variant/50 bg-surface-container-low/40 hover:bg-primary-fixed/10 hover:border-primary/40"
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) ingestFile(file);
                e.target.value = "";
              }}
            />

            <div className="w-16 h-16 rounded-full bg-primary-fixed flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-fast">
              <FileSpreadsheet className="w-8 h-8 text-primary" />
            </div>

            <p className="text-lg font-bold text-on-surface mb-1">
              {isDragging
                ? "Drop your CSV file to parse immediately"
                : "Drag and drop your spreadsheet here"}
            </p>
            <p className="text-sm text-on-surface-variant mb-6">
              Supports UTF-8 CSV files up to 10MB • Active file:{" "}
              <span className="font-bold text-on-surface">{fileName}</span>
            </p>

            <span className="px-8 py-3 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-md shadow-primary/20 transition-all">
              Browse Files
            </span>
          </div>
        </div>

        {/* Simulated Import Progress Banner OR Completion Card */}
        <AnimatePresence mode="wait">
          {isImporting && (
            <motion.div
              key="importing-progress"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={FAST_TRANSITION}
              className="p-6 rounded-3xl bg-primary-fixed/35 space-y-4"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Loader2 className="w-5 h-5 text-primary animate-spin" />
                  <p className="text-sm font-bold text-on-primary-fixed">
                    {importStatusText}
                  </p>
                </div>
                <span className="text-sm font-extrabold text-primary">
                  {importProgress}%
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-surface-container-lowest overflow-hidden">
                <motion.div
                  initial={{ width: "0%" }}
                  animate={{ width: `${importProgress}%` }}
                  transition={{ duration: 0.3, ease: CURATOR_EASE }}
                  className="h-full rounded-full bg-primary-gradient"
                />
              </div>
            </motion.div>
          )}

          {importedCount !== null && !isImporting && (
            <motion.div
              key="import-complete"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={FAST_TRANSITION}
              className="p-6 sm:p-7 rounded-3xl bg-success-container/70 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-success text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-on-success-container">
                    {importedCount} Scholar{importedCount === 1 ? "" : "s"}{" "}
                    Imported Successfully!
                  </h3>
                  <p className="text-sm text-on-success-container/85 mt-0.5">
                    Records have been added to {tenant.name}.
                    {skippedCount > 0
                      ? ` ${skippedCount} row${skippedCount === 1 ? "" : "s"} with unresolved errors were skipped.`
                      : " Zero validation errors encountered."}
                  </p>
                </div>
              </div>

              <Link
                href={tenantHref("students")}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-md shrink-0"
              >
                <span>View Student Directory</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Data Preview Table */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <h3 className="text-base font-extrabold text-on-surface">
                Data Preview
              </h3>
              <span className="text-xs font-medium text-on-surface-variant">
                (Showing {displayedRows.length} of {rows.length} rows)
              </span>

              {/* Quick Filter Pills */}
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { label: "All", val: "ALL" },
                    { label: `Valid (${validRows.length})`, val: "VALID" },
                    { label: `Errors (${errorRows.length})`, val: "ERROR" },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.val}
                    type="button"
                    onClick={() => setRowFilter(pill.val)}
                    className={cn(
                      "px-3 py-1 rounded-pill text-[11px] font-bold transition-colors",
                      rowFilter === pill.val
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                    )}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {errorRows.length > 0 ? (
                <>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-error-container text-on-error-container text-xs font-bold">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>
                      {errorRows.length} Row{errorRows.length === 1 ? "" : "s"}{" "}
                      with Critical Errors
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleAutoFixErrors}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-pill bg-primary-fixed text-on-primary-fixed hover:bg-primary hover:text-on-primary text-xs font-bold transition-colors"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Auto-Fix Errors</span>
                  </button>
                </>
              ) : (
                rows.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-success-container text-on-success-container text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>All {validRows.length} Rows Valid</span>
                  </span>
                )
              )}
            </div>
          </div>

          <div className="rounded-3xl bg-surface-container-low/65 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container">
                    <th className="py-3.5 px-5 text-xs font-bold text-on-surface">
                      First Name
                    </th>
                    <th className="py-3.5 px-5 text-xs font-bold text-on-surface">
                      Last Name
                    </th>
                    <th className="py-3.5 px-5 text-xs font-bold text-on-surface">
                      Email Address
                    </th>
                    <th className="py-3.5 px-5 text-xs font-bold text-on-surface">
                      Grade Level
                    </th>
                    <th className="py-3.5 px-5 text-xs font-bold text-on-surface">
                      Status
                    </th>
                    <th className="py-3.5 px-4 text-right text-xs font-bold text-on-surface">
                      <span className="sr-only">Remove</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container bg-surface-container-lowest/70">
                  {displayedRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 px-6 text-center text-sm text-on-surface-variant"
                      >
                        No rows to display in this view. Drop a CSV file above
                        or download the template.
                      </td>
                    </tr>
                  ) : (
                    displayedRows.map((row) => {
                      const hasErrors = Object.keys(row.errors).length > 0;
                      return (
                        <tr
                          key={row.rowNumber}
                          className={cn(
                            "transition-colors",
                            hasErrors
                              ? "bg-error-container/15 hover:bg-error-container/25"
                              : "hover:bg-surface-container-low/60"
                          )}
                        >
                          <td className="py-3.5 px-5 text-sm font-medium text-on-surface">
                            {row.errors.firstName ? (
                              <span className="inline-flex items-center gap-1 text-error font-bold italic text-xs">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                {row.errors.firstName}
                              </span>
                            ) : (
                              row.firstName
                            )}
                          </td>

                          <td className="py-3.5 px-5 text-sm font-medium text-on-surface">
                            {row.errors.lastName ? (
                              <span className="inline-flex items-center gap-1 text-error font-bold italic text-xs">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                {row.errors.lastName}
                              </span>
                            ) : (
                              row.lastName
                            )}
                          </td>

                          <td className="py-3.5 px-5 text-sm text-on-surface-variant">
                            {row.errors.email ? (
                              <span className="inline-flex items-center gap-1 text-error font-bold italic text-xs">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                {row.errors.email}
                                {row.email ? ` (${row.email})` : ""}
                              </span>
                            ) : (
                              row.email
                            )}
                          </td>

                          <td className="py-3.5 px-5 text-sm text-on-surface">
                            {row.errors.gradeLevel ? (
                              <span className="inline-flex items-center gap-1 text-error font-bold italic text-xs">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                {row.errors.gradeLevel}
                                {row.gradeLevel ? ` (${row.gradeLevel})` : ""}
                              </span>
                            ) : (
                              row.gradeLevel
                            )}
                          </td>

                          <td className="py-3.5 px-5">
                            <span
                              className={cn(
                                "inline-flex items-center px-3 py-0.5 rounded-pill text-[10px] font-extrabold uppercase tracking-wider",
                                hasErrors
                                  ? "bg-error text-on-error"
                                  : "bg-tertiary-fixed text-on-tertiary-fixed"
                              )}
                            >
                              {hasErrors ? "Error" : "Valid"}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(row.rowNumber)}
                              aria-label={`Remove row ${row.rowNumber}`}
                              className="p-1.5 rounded-full text-outline hover:bg-surface-container hover:text-error transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Workspace Action Footer */}
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-medium text-on-surface-variant">
              <Info className="w-4 h-4 text-primary shrink-0" />
              <span>
                {validRows.length} valid scholar
                {validRows.length === 1 ? "" : "s"} ready to import
                {errorRows.length > 0
                  ? ` (${errorRows.length} row${errorRows.length === 1 ? "" : "s"} will be skipped unless auto-fixed)`
                  : "."}
              </span>
            </div>

            <div className="flex items-center justify-end gap-3">
              <Link
                href={tenantHref("students")}
                className="px-5 py-2.5 rounded-pill text-sm font-bold text-on-surface hover:bg-surface-container transition-colors"
              >
                Cancel
              </Link>
              <button
                type="button"
                disabled={validRows.length === 0 || isImporting}
                onClick={handleStartImport}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-lg shadow-primary/20 active:scale-95 disabled:opacity-50 transition-all"
              >
                {isImporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : null}
                <span>Start Import</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom 3 Editorial Guidance Cards (Matches Stitch #6) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-3xl p-6 bg-secondary-fixed/35 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center">
            <Columns3 className="w-5 h-5" />
          </div>
          <h3 className="text-base font-extrabold text-on-surface">
            Column Mapping
          </h3>
          <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
            Ensure your spreadsheet headers match our standard naming convention
            (<code className="font-semibold">First Name</code>,{" "}
            <code className="font-semibold">Email Address</code>,{" "}
            <code className="font-semibold">Grade Level</code>) for automatic
            field mapping.
          </p>
        </div>

        <div className="rounded-3xl p-6 bg-tertiary-fixed/40 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center">
            <CopyCheck className="w-5 h-5" />
          </div>
          <h3 className="text-base font-extrabold text-on-surface">
            Duplicate Detection
          </h3>
          <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
            Emails are unique identifiers per school tenant. Any matching email
            addresses are automatically flagged before import.
          </p>
        </div>

        <div className="rounded-3xl p-6 bg-primary-fixed/45 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-primary-fixed text-primary flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <h3 className="text-base font-extrabold text-on-surface">
            AI Correction
          </h3>
          <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
            Click <strong>Auto-Fix Errors</strong> to repair missing institutional
            emails and normalize grade-level formats automatically.
          </p>
        </div>
      </section>
    </PageTransition>
  );
}
