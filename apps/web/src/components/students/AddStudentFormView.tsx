"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronRight,
  CloudUpload,
  FileCheck2,
  FileText,
  HeartPulse,
  IdCard,
  Info,
  Loader2,
  Lock,
  MapPin,
  Save,
  User,
  Users,
  X,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { FadeIn, PageTransition } from "@/components/motion";
import { api, type Student } from "@/lib/api";
import { cn } from "@/lib/utils";

export interface AddStudentFormViewProps {
  gradeLevels: string[];
}

interface FormValues {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Student["gender"];
  bloodGroup: string;
  gradeLevel: string;
  section: string;
  stream: Student["stream"];
  enrollmentDate: string;
  phone: string;
  email: string;
  address: string;
  guardianName: string;
  guardianRelation: string;
  guardianOccupation: string;
  guardianPhone: string;
  guardianEmail: string;
  allergies: string;
  medicalConditions: string;
  emergencyContact: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

interface AttachedDoc {
  name: string;
  sizeLabel: string;
}

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const SECTIONS = [
  "Alpha Section",
  "Beta Section",
  "Gamma Section",
  "Section A (Merit)",
  "Section B (Honors)",
];

export function AddStudentFormView({ gradeLevels }: AddStudentFormViewProps) {
  const { tenant, tenantHref } = useTenant();
  const router = useRouter();
  const photoInputRef = useRef<HTMLInputElement>(null);

  const admissionNumber = useMemo(() => {
    const prefix = tenant.logoInitials.toUpperCase();
    const num = Math.floor(1000 + Math.random() * 8999);
    return `#${prefix}-2026-${num}`;
  }, [tenant.logoInitials]);

  const [values, setValues] = useState<FormValues>({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    gender: "Male",
    bloodGroup: "O+",
    gradeLevel: gradeLevels[0] ?? "Grade 10",
    section: SECTIONS[0],
    stream: "STEM",
    enrollmentDate: new Date().toISOString().slice(0, 10),
    phone: "",
    email: "",
    address: "",
    guardianName: "",
    guardianRelation: "Mother",
    guardianOccupation: "",
    guardianPhone: "",
    guardianEmail: "",
    allergies: "",
    medicalConditions: "",
    emergencyContact: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [docs, setDocs] = useState<{
    birthCert: AttachedDoc | null;
    schoolRecords: AttachedDoc | null;
    idProof: AttachedDoc | null;
  }>({
    birthCert: null,
    schoolRecords: null,
    idProof: null,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);

  const updateField = <K extends keyof FormValues>(
    field: K,
    val: FormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDocAttach = (
    key: "birthCert" | "schoolRecords" | "idProof",
    file: File | undefined
  ) => {
    if (!file) return;
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const sizeLabel =
      sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
    setDocs((prev) => ({
      ...prev,
      [key]: { name: file.name, sizeLabel },
    }));
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!values.firstName.trim()) {
      next.firstName = "First name is required.";
    }
    if (!values.lastName.trim()) {
      next.lastName = "Last name is required.";
    }
    if (!values.dateOfBirth) {
      next.dateOfBirth = "Date of birth is required.";
    }
    if (!values.email.trim()) {
      next.email = "Student email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!values.gradeLevel.trim()) {
      next.gradeLevel = "Select a grade level.";
    }
    if (!values.guardianName.trim()) {
      next.guardianName = "Primary guardian name is required.";
    }
    if (!values.guardianPhone.trim()) {
      next.guardianPhone = "Guardian phone number is required.";
    }
    if (
      values.guardianEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.guardianEmail.trim())
    ) {
      next.guardianEmail = "Enter a valid guardian email.";
    }
    return next;
  };

  const handleSaveDraft = () => {
    try {
      sessionStorage.setItem(
        `scholarflow_draft_student_${tenant.slug}`,
        JSON.stringify(values)
      );
      setDraftSaved(true);
      setTimeout(() => setDraftSaved(false), 2500);
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleSubmit = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedAllergies = values.allergies
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean);

      const created = await api.students.createStudent(tenant.id, {
        admissionNumber,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        gradeLevel: values.gradeLevel,
        section: values.section,
        classId: "cls_oak_10a",
        className: `${values.gradeLevel} — ${values.section}`,
        stream: values.stream,
        status: "ACTIVE",
        gender: values.gender,
        dateOfBirth: values.dateOfBirth,
        bloodGroup: values.bloodGroup,
        allergies:
          parsedAllergies.length > 0 ? parsedAllergies : ["None Reported"],
        guardianName: values.guardianName.trim(),
        guardianRelation: values.guardianRelation,
        guardianPhone: values.guardianPhone.trim(),
        guardianEmail:
          values.guardianEmail.trim() ||
          `${values.guardianName.toLowerCase().replace(/\s+/g, ".")}@example.com`,
        emergencyContact:
          values.emergencyContact.trim() || values.guardianPhone.trim(),
        avatarUrl: photoPreview ?? undefined,
        enrolledAt: values.enrollmentDate,
      });

      try {
        sessionStorage.removeItem(`scholarflow_draft_student_${tenant.slug}`);
      } catch {
        // ignore
      }

      router.push(tenantHref(`students/${created.id}`));
    } finally {
      setIsSubmitting(false);
    }
  };

  const errorCount = Object.keys(errors).length;

  const inputClass = (hasError?: string) =>
    cn(
      "w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-medium text-on-surface placeholder:text-text-muted outline-none transition-all duration-fast",
      "focus:bg-surface-container-lowest focus:ring-2",
      hasError
        ? "ring-2 ring-error/50 bg-error-container/20 focus:ring-error/50"
        : "focus:ring-primary/25"
    );

  return (
    <PageTransition className="max-w-6xl mx-auto space-y-8 pb-28">
      {/* Header & Breadcrumb */}
      <FadeIn>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs font-bold text-primary/60 mb-2 tracking-widest uppercase"
            >
              <Link href={tenantHref("")} className="hover:text-primary">
                Academic
              </Link>
              <ChevronRight className="w-3 h-3" />
              <Link href={tenantHref("students")} className="hover:text-primary">
                Students
              </Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-primary">Add New Student</span>
            </nav>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
              Student Registration
            </h1>
            <p className="text-on-surface-variant mt-1 font-medium">
              Create a new student profile in the {tenant.name} academic
              database.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href={tenantHref("students")}
              className="px-5 py-2.5 rounded-pill font-bold text-sm text-primary hover:bg-surface-container transition-colors"
            >
              Cancel
            </Link>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleSubmit()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-pill font-bold text-sm bg-primary hover:bg-primary-hover text-on-primary shadow-lg shadow-primary/20 active:scale-[0.98] disabled:opacity-60 transition-all"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Save Student</span>
            </button>
          </div>
        </div>
      </FadeIn>

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-12 gap-6">
        {/* 1. Personal Information (8 cols) */}
        <section className="col-span-12 lg:col-span-8 bg-surface-container-lowest p-6 sm:p-8 rounded-3xl shadow-ambient space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-on-surface">
              Personal Information
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row gap-7">
            {/* Photo Upload Preview */}
            <div className="flex flex-col items-center gap-3 shrink-0">
              <div className="relative w-32 h-32 rounded-3xl bg-surface-container border-2 border-dashed border-outline-variant/60 overflow-hidden flex items-center justify-center group">
                {photoPreview ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoPreview}
                      alt="Student upload preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotoPreview(null)}
                      aria-label="Remove photo"
                      className="absolute top-2 right-2 w-6 h-6 rounded-full bg-on-surface/75 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors p-3"
                  >
                    <Camera className="w-7 h-7" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      Portrait
                    </span>
                  </button>
                )}
              </div>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="px-4 py-1.5 rounded-pill bg-primary-fixed text-on-primary-fixed text-[11px] font-extrabold uppercase tracking-wider hover:bg-primary hover:text-on-primary transition-colors"
              >
                {photoPreview ? "Change Photo" : "Upload Photo"}
              </button>
            </div>

            {/* Name, DOB, Gender, Blood Group */}
            <div className="flex-1 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                    First Name *
                  </label>
                  <input
                    type="text"
                    value={values.firstName}
                    onChange={(e) => updateField("firstName", e.target.value)}
                    placeholder="e.g., Julian"
                    className={inputClass(errors.firstName)}
                  />
                  {errors.firstName && (
                    <p className="text-xs font-semibold text-error mt-1">
                      {errors.firstName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    value={values.lastName}
                    onChange={(e) => updateField("lastName", e.target.value)}
                    placeholder="e.g., Sterling"
                    className={inputClass(errors.lastName)}
                  />
                  {errors.lastName && (
                    <p className="text-xs font-semibold text-error mt-1">
                      {errors.lastName}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                    Date of Birth *
                  </label>
                  <input
                    type="date"
                    value={values.dateOfBirth}
                    onChange={(e) => updateField("dateOfBirth", e.target.value)}
                    className={inputClass(errors.dateOfBirth)}
                  />
                  {errors.dateOfBirth && (
                    <p className="text-xs font-semibold text-error mt-1">
                      {errors.dateOfBirth}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                    Gender
                  </label>
                  <select
                    value={values.gender}
                    onChange={(e) =>
                      updateField("gender", e.target.value as Student["gender"])
                    }
                    className={inputClass()}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                    Blood Group
                  </label>
                  <select
                    value={values.bloodGroup}
                    onChange={(e) => updateField("bloodGroup", e.target.value)}
                    className={inputClass()}
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Academic Details (4 cols — Tonal recessed card) */}
        <section className="col-span-12 lg:col-span-4 bg-surface-container-low p-6 sm:p-8 rounded-3xl space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-secondary-fixed text-secondary flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-on-surface">
              Academic Details
            </h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                Admission Number
              </label>
              <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-primary-fixed/55 text-primary font-mono text-sm font-extrabold">
                <span>{admissionNumber}</span>
                <Lock className="w-4 h-4 opacity-70" />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                Grade Level *
              </label>
              <select
                value={values.gradeLevel}
                onChange={(e) => updateField("gradeLevel", e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-surface-container-lowest text-sm font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
              >
                {(gradeLevels.length > 0
                  ? gradeLevels
                  : ["Grade 9", "Grade 10", "Grade 11", "Grade 12"]
                ).map((grade) => (
                  <option key={grade} value={grade}>
                    {grade}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                  Section
                </label>
                <select
                  value={values.section}
                  onChange={(e) => updateField("section", e.target.value)}
                  className="w-full px-3.5 py-3 rounded-2xl bg-surface-container-lowest text-sm font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
                >
                  {SECTIONS.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                  Stream
                </label>
                <select
                  value={values.stream}
                  onChange={(e) =>
                    updateField("stream", e.target.value as Student["stream"])
                  }
                  className="w-full px-3.5 py-3 rounded-2xl bg-surface-container-lowest text-sm font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value="STEM">STEM</option>
                  <option value="Humanities">Humanities</option>
                  <option value="Business">Business</option>
                  <option value="Arts">Arts</option>
                  <option value="General">General</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                Enrollment Date *
              </label>
              <input
                type="date"
                value={values.enrollmentDate}
                onChange={(e) => updateField("enrollmentDate", e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-surface-container-lowest text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
              />
            </div>
          </div>
        </section>

        {/* 3. Contact & Address (6 cols) */}
        <section className="col-span-12 lg:col-span-6 bg-surface-container-lowest p-6 sm:p-8 rounded-3xl shadow-ambient space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-secondary-fixed/70 text-secondary flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-on-surface">
              Contact & Address
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                Phone Number
              </label>
              <input
                type="tel"
                value={values.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="+1 (555) 000-0000"
                className={inputClass()}
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                value={values.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder={`student@${tenant.slug}.edu`}
                className={inputClass(errors.email)}
              />
              {errors.email && (
                <p className="text-xs font-semibold text-error mt-1">
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
              Home Address
            </label>
            <textarea
              rows={3}
              value={values.address}
              onChange={(e) => updateField("address", e.target.value)}
              placeholder="Street address, apartment, city, postal code..."
              className={cn(inputClass(), "resize-none")}
            />
          </div>
        </section>

        {/* 4. Guardian Information (6 cols) */}
        <section className="col-span-12 lg:col-span-6 bg-surface-container-lowest p-6 sm:p-8 rounded-3xl shadow-ambient space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-tertiary-fixed/70 text-tertiary flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-on-surface">
              Guardian Information
            </h2>
          </div>

          <div>
            <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
              Primary Guardian Name *
            </label>
            <input
              type="text"
              value={values.guardianName}
              onChange={(e) => updateField("guardianName", e.target.value)}
              placeholder="Full legal name"
              className={inputClass(errors.guardianName)}
            />
            {errors.guardianName && (
              <p className="text-xs font-semibold text-error mt-1">
                {errors.guardianName}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                Relationship
              </label>
              <select
                value={values.guardianRelation}
                onChange={(e) =>
                  updateField("guardianRelation", e.target.value)
                }
                className={inputClass()}
              >
                <option value="Mother">Mother</option>
                <option value="Father">Father</option>
                <option value="Legal Guardian">Legal Guardian</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                Occupation
              </label>
              <input
                type="text"
                value={values.guardianOccupation}
                onChange={(e) =>
                  updateField("guardianOccupation", e.target.value)
                }
                placeholder="e.g., Architect"
                className={inputClass()}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                Guardian Phone Number *
              </label>
              <input
                type="tel"
                value={values.guardianPhone}
                onChange={(e) => updateField("guardianPhone", e.target.value)}
                placeholder="+1 (555) 000-0000"
                className={inputClass(errors.guardianPhone)}
              />
              {errors.guardianPhone && (
                <p className="text-xs font-semibold text-error mt-1">
                  {errors.guardianPhone}
                </p>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                Guardian Email
              </label>
              <input
                type="email"
                value={values.guardianEmail}
                onChange={(e) => updateField("guardianEmail", e.target.value)}
                placeholder="guardian@example.com"
                className={inputClass(errors.guardianEmail)}
              />
              {errors.guardianEmail && (
                <p className="text-xs font-semibold text-error mt-1">
                  {errors.guardianEmail}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 5. Health Records — Signature Dark Ochre Banner (#5) */}
        <section className="col-span-12 bg-tertiary text-on-tertiary p-6 sm:p-8 rounded-3xl shadow-floating">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-3 flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center shrink-0">
                <HeartPulse className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold leading-tight">
                  Health Records
                </h2>
                <p className="text-xs text-tertiary-fixed/80 mt-0.5">
                  Critical safety information
                </p>
              </div>
            </div>

            <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-widest text-tertiary-fixed/80 mb-1.5">
                  Known Allergies
                </label>
                <input
                  type="text"
                  value={values.allergies}
                  onChange={(e) => updateField("allergies", e.target.value)}
                  placeholder="e.g., Peanuts, Pollen"
                  className="w-full px-4 py-3 rounded-2xl bg-white/10 text-white placeholder:text-white/45 text-sm font-medium outline-none focus:bg-white/15 focus:ring-2 focus:ring-tertiary-fixed/50 transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-widest text-tertiary-fixed/80 mb-1.5">
                  Medical Conditions
                </label>
                <input
                  type="text"
                  value={values.medicalConditions}
                  onChange={(e) =>
                    updateField("medicalConditions", e.target.value)
                  }
                  placeholder="e.g., Asthma"
                  className="w-full px-4 py-3 rounded-2xl bg-white/10 text-white placeholder:text-white/45 text-sm font-medium outline-none focus:bg-white/15 focus:ring-2 focus:ring-tertiary-fixed/50 transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-widest text-tertiary-fixed/80 mb-1.5">
                  Emergency Contact
                </label>
                <input
                  type="text"
                  value={values.emergencyContact}
                  onChange={(e) =>
                    updateField("emergencyContact", e.target.value)
                  }
                  placeholder="Name & Number"
                  className="w-full px-4 py-3 rounded-2xl bg-white/10 text-white placeholder:text-white/45 text-sm font-medium outline-none focus:bg-white/15 focus:ring-2 focus:ring-tertiary-fixed/50 transition-all"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 6. Required Documents */}
        <section className="col-span-12 bg-surface-container-lowest p-6 sm:p-8 rounded-3xl shadow-ambient space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-on-surface">
              Required Documents
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {(
              [
                {
                  key: "birthCert",
                  title: "Birth Certificate",
                  subtitle: "PDF, JPG (Max 5MB)",
                  icon: CloudUpload,
                },
                {
                  key: "schoolRecords",
                  title: "School Records",
                  subtitle: "Previous transcript",
                  icon: FileText,
                },
                {
                  key: "idProof",
                  title: "ID Proof",
                  subtitle: "Government Issued ID",
                  icon: IdCard,
                },
              ] as const
            ).map((docItem) => {
              const Icon = docItem.icon;
              const attached = docs[docItem.key];

              return (
                <label
                  key={docItem.key}
                  className={cn(
                    "cursor-pointer rounded-3xl border-2 border-dashed p-6 flex flex-col items-center justify-center text-center gap-2 transition-all duration-fast",
                    attached
                      ? "border-success/60 bg-success-container/35"
                      : "border-outline-variant/50 bg-surface-container-low/40 hover:bg-primary-fixed/15 hover:border-primary/40"
                  )}
                >
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) =>
                      handleDocAttach(docItem.key, e.target.files?.[0])
                    }
                  />
                  <div
                    className={cn(
                      "w-11 h-11 rounded-full flex items-center justify-center",
                      attached
                        ? "bg-success text-white"
                        : "bg-surface-container text-on-surface-variant"
                    )}
                  >
                    {attached ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                  </div>
                  <p className="text-sm font-bold text-on-surface mt-1">
                    {docItem.title}
                  </p>
                  <p className="text-xs text-on-surface-variant truncate max-w-full">
                    {attached
                      ? `${attached.name} (${attached.sizeLabel})`
                      : docItem.subtitle}
                  </p>
                </label>
              );
            })}
          </div>
        </section>

        {/* Sticky Floating Action Bar */}
        <div className="fixed bottom-5 left-4 right-4 lg:left-[18rem] lg:right-8 z-30 pointer-events-none flex justify-center">
          <div className="pointer-events-auto w-full max-w-5xl glass-surface shadow-floating ghost-border rounded-3xl sm:rounded-pill px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs font-medium text-on-surface-variant">
              <Info
                className={cn(
                  "w-4 h-4 shrink-0",
                  errorCount > 0 ? "text-error" : "text-primary"
                )}
              />
              {errorCount > 0 ? (
                <span className="font-bold text-error">
                  Please fix {errorCount} required field
                  {errorCount === 1 ? "" : "s"} above before submitting.
                </span>
              ) : draftSaved ? (
                <span className="font-bold text-on-success-container">
                  Draft saved locally for {tenant.shortName}.
                </span>
              ) : (
                <span>
                  All fields marked with an asterisk (*) are required for
                  enrollment processing.
                </span>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="px-5 py-2.5 rounded-pill text-sm font-bold text-on-surface hover:bg-surface-container transition-colors"
              >
                Save Draft
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-md shadow-primary/20 active:scale-95 disabled:opacity-60 transition-all"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Submit Registration</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </PageTransition>
  );
}
