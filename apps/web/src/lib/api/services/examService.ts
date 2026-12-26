import { simulateLatency } from "../client";
import type { Exam, ExamGradeDistributionItem } from "../types";

const INITIAL_EXAMS: Exam[] = [
  {
    id: "exm_01",
    tenantId: "ten_oakridge_01",
    title: "Advanced Mathematics",
    subject: "Mathematics",
    gradeLevel: "Grade 12",
    section: "Grade 12–A",
    term: "Term 2 — Spring",
    examDate: "2027-01-14",
    startTime: "09:00 AM - 12:00 PM",
    durationMinutes: 180,
    room: "Main Hall A",
    invigilatorName: "Robert H.",
    invigilatorInitials: "RH",
    category: "FINAL",
    participantCount: 34,
    status: "SCHEDULED",
  },
  {
    id: "exm_02",
    tenantId: "ten_oakridge_01",
    title: "World Literature",
    subject: "Literature",
    gradeLevel: "Grade 11",
    section: "Grade 11–B",
    term: "Term 2 — Spring",
    examDate: "2027-01-15",
    startTime: "10:30 AM - 12:30 PM",
    durationMinutes: 120,
    room: "Curator Hall 202",
    invigilatorName: "Sarah M.",
    invigilatorInitials: "SM",
    category: "MIDTERM",
    participantCount: 28,
    status: "SCHEDULED",
  },
  {
    id: "exm_03",
    tenantId: "ten_oakridge_01",
    title: "Organic Chemistry",
    subject: "Science",
    gradeLevel: "Grade 12",
    section: "Grade 12–C",
    term: "Term 2 — Spring",
    examDate: "2027-01-17",
    startTime: "09:00 AM - 12:00 PM",
    durationMinutes: 180,
    room: "Science Wing 301",
    invigilatorName: "James K.",
    invigilatorInitials: "JK",
    category: "FINAL",
    participantCount: 31,
    status: "IN_PROGRESS",
  },
  {
    id: "exm_04",
    tenantId: "ten_oakridge_01",
    title: "Economics I",
    subject: "Economics",
    gradeLevel: "Grade 10",
    section: "Grade 10–A",
    term: "Term 2 — Spring",
    examDate: "2027-01-20",
    startTime: "01:00 PM - 03:00 PM",
    durationMinutes: 120,
    room: "Lecture Room B",
    invigilatorName: "Linda W.",
    invigilatorInitials: "LW",
    category: "UNIT_TEST",
    participantCount: 29,
    status: "GRADING",
  },
  {
    id: "exm_05",
    tenantId: "ten_oakridge_01",
    title: "Physics 101",
    subject: "Physics",
    gradeLevel: "Grade 10",
    section: "Grade 10 - Section C",
    term: "Term 2 — Spring",
    examDate: "2026-12-12",
    startTime: "09:00 AM - 11:00 AM",
    durationMinutes: 120,
    room: "Physics Lab 2",
    invigilatorName: "Dr. Evelyn Harper",
    invigilatorInitials: "EH",
    category: "MIDTERM",
    participantCount: 30,
    status: "PUBLISHED",
    averageScore: 82,
  },
  {
    id: "exm_06",
    tenantId: "ten_oakridge_01",
    title: "Civic Education",
    subject: "Humanities",
    gradeLevel: "Grade 10",
    section: "Grade 10 - Section A",
    term: "Term 2 — Spring",
    examDate: "2026-12-10",
    startTime: "10:00 AM - 12:00 PM",
    durationMinutes: 120,
    room: "Hall B",
    invigilatorName: "Marcus Vance",
    invigilatorInitials: "MV",
    category: "FINAL",
    participantCount: 44,
    status: "PUBLISHED",
    averageScore: 76,
  },
  {
    id: "exm_07",
    tenantId: "ten_oakridge_01",
    title: "Modern History",
    subject: "History",
    gradeLevel: "Grade 11",
    section: "Grade 11 - Section B",
    term: "Term 2 — Spring",
    examDate: "2026-12-08",
    startTime: "01:00 PM - 02:30 PM",
    durationMinutes: 90,
    room: "Curator Hall 110",
    invigilatorName: "Sarah Al-Fayed",
    invigilatorInitials: "SA",
    category: "UNIT_TEST",
    participantCount: 37,
    status: "PUBLISHED",
    averageScore: 89,
  },
  {
    id: "exm_08",
    tenantId: "ten_oakridge_01",
    title: "Sociology",
    subject: "Social Sciences",
    gradeLevel: "Grade 12",
    section: "Grade 12 - Section A",
    term: "Term 2 — Spring",
    examDate: "2026-12-06",
    startTime: "09:30 AM - 11:30 AM",
    durationMinutes: 120,
    room: "North Wing 204",
    invigilatorName: "Mrs. Sarah Wu",
    invigilatorInitials: "SW",
    category: "MIDTERM",
    participantCount: 24,
    status: "PUBLISHED",
    averageScore: 91,
  },
];

const examStore: Exam[] = [...INITIAL_EXAMS];

function ensureTenantExams(tenantId: string): Exam[] {
  const found = examStore.filter((e) => e.tenantId === tenantId);
  if (found.length > 0) return found;
  return INITIAL_EXAMS.map((e) => ({ ...e, tenantId }));
}

export interface ScheduleExamInput {
  title: string;
  subject: string;
  gradeLevel: string;
  section: string;
  examDate: string;
  startTime: string;
  durationMinutes: number;
  room: string;
  invigilatorName: string;
  category: "MIDTERM" | "FINAL" | "UNIT_TEST";
}

export const examService = {
  async listExams(
    tenantId: string,
    params: { search?: string; status?: "ALL" | Exam["status"] } = {}
  ): Promise<Exam[]> {
    await simulateLatency(180);
    const { search = "", status = "ALL" } = params;
    const query = search.trim().toLowerCase();

    return ensureTenantExams(tenantId).filter((exam) => {
      if (status !== "ALL" && exam.status !== status) return false;
      if (!query) return true;
      return (
        exam.title.toLowerCase().includes(query) ||
        exam.subject.toLowerCase().includes(query) ||
        exam.gradeLevel.toLowerCase().includes(query) ||
        (exam.section ?? "").toLowerCase().includes(query) ||
        (exam.invigilatorName ?? "").toLowerCase().includes(query)
      );
    });
  },

  async scheduleExam(tenantId: string, input: ScheduleExamInput): Promise<Exam> {
    await simulateLatency(240);
    const parts = input.invigilatorName.trim().split(/\s+/);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : input.invigilatorName.slice(0, 2).toUpperCase();

    const created: Exam = {
      id: `exm_${Date.now()}`,
      tenantId,
      title: input.title,
      subject: input.subject,
      gradeLevel: input.gradeLevel,
      section: input.section || `${input.gradeLevel}–A`,
      term: "Term 2 — Spring",
      examDate: input.examDate,
      startTime: input.startTime,
      durationMinutes: input.durationMinutes,
      room: input.room || "Main Hall A",
      invigilatorName: input.invigilatorName || "Assigned Proctor",
      invigilatorInitials: initials || "AP",
      category: input.category,
      participantCount: 30,
      status: "SCHEDULED",
    };

    examStore.unshift(created);
    return created;
  },

  async publishExamResults(
    tenantId: string,
    examId: string,
    averageScore: number
  ): Promise<Exam | null> {
    await simulateLatency(220);
    let idx = examStore.findIndex(
      (e) => e.tenantId === tenantId && e.id === examId
    );
    if (idx === -1) {
      const seed = INITIAL_EXAMS.find((e) => e.id === examId);
      if (!seed) return null;
      examStore.push({ ...seed, tenantId });
      idx = examStore.length - 1;
    }

    examStore[idx] = {
      ...examStore[idx],
      status: "PUBLISHED",
      averageScore: Math.min(100, Math.max(0, Math.round(averageScore))),
    };
    return examStore[idx];
  },

  async getGradeDistribution(): Promise<ExamGradeDistributionItem[]> {
    await simulateLatency(120);
    return [
      { grade: "A", count: 84, percentage: 28 },
      { grade: "B", count: 118, percentage: 39 },
      { grade: "C", count: 62, percentage: 21 },
      { grade: "D", count: 24, percentage: 8 },
      { grade: "F", count: 12, percentage: 4 },
    ];
  },
};
