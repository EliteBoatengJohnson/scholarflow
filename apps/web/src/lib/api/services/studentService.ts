import { simulateLatency } from "../client";
import { MOCK_STUDENTS } from "../mockData";
import type {
  ListQueryParams,
  PaginatedResponse,
  Student,
  StudentObservation,
} from "../types";

const studentStore: Student[] = [...MOCK_STUDENTS];

export type CreateStudentInput = Omit<
  Student,
  "id" | "tenantId" | "fullName" | "enrolledAt" | "attendanceRate" | "gpa"
>;

export type UpdateStudentInput = Partial<
  Pick<
    Student,
    | "firstName"
    | "lastName"
    | "email"
    | "gradeLevel"
    | "section"
    | "status"
    | "guardianName"
    | "guardianPhone"
    | "guardianEmail"
    | "emergencyContact"
    | "bloodGroup"
  >
>;

/**
 * Ensures any student record has rich academic & observation defaults
 * for the Student Profile Detail screen even if only summary fields exist.
 */
function hydrateStudentProfile(student: Student): Student {
  const defaultSubjects = student.subjects ?? [
    {
      subject: "Mathematics",
      teacherName: "Dr. Evelyn Harper",
      letterGrade: student.gpa >= 3.8 ? "A" : "B+",
      score: Math.round(75 + student.gpa * 5),
      tone: "primary",
    },
    {
      subject: "Science",
      teacherName: "Prof. Priya Nair",
      letterGrade: student.gpa >= 3.9 ? "A-" : "B+",
      score: Math.round(72 + student.gpa * 4.8),
      tone: "secondary",
    },
    {
      subject: "History",
      teacherName: "Marcus Vance",
      letterGrade: "A-",
      score: 90,
      tone: "primary",
    },
    {
      subject: "Literature",
      teacherName: "Marcus Vance",
      letterGrade: "A",
      score: 93,
      tone: "primary",
    },
  ];

  const defaultTermGpa = student.termGpaHistory ?? [
    { term: "T1 '25", gpa: Number(Math.max(2.6, student.gpa - 0.24).toFixed(2)) },
    { term: "T2 '25", gpa: Number(Math.max(2.7, student.gpa - 0.14).toFixed(2)) },
    { term: "T3 '25", gpa: Number(Math.max(2.7, student.gpa - 0.18).toFixed(2)) },
    { term: "T1 '26", gpa: Number(Math.max(2.8, student.gpa - 0.06).toFixed(2)) },
    { term: "T2 '26", gpa: student.gpa },
  ];

  const defaultObservations: StudentObservation[] = student.observations ?? [
    {
      id: `obs_${student.id}_1`,
      category: "ACADEMIC EXCELLENCE",
      note: `${student.firstName} demonstrates steady analytical progress and active seminar participation across ${student.stream} coursework.`,
      author: "Academic Advisory Board",
      date: "Nov 12, 2026",
      tone: "primary",
    },
    {
      id: `obs_${student.id}_2`,
      category: "LEADERSHIP",
      note: `Consistently collaborates effectively during group projects in ${student.className}.`,
      author: "Homeroom Faculty",
      date: "Oct 26, 2026",
      tone: "secondary",
    },
  ];

  const defaultAttendanceEvents = student.recentAttendanceEvents ?? [
    { id: `ae_${student.id}_1`, type: "Late Arrival", dateLabel: "Nov 04", reason: "Morning commute delay" },
    { id: `ae_${student.id}_2`, type: "Excused Absence", dateLabel: "Oct 19", reason: "Medical appointment" },
  ];

  const defaultLogs = student.recentLogs ?? [
    {
      id: `log_${student.id}_1`,
      title: "Assignment submitted",
      description: `Completed ${student.stream} term research portfolio.`,
      timestampLabel: "Yesterday",
      tone: "secondary",
    },
    {
      id: `log_${student.id}_2`,
      title: "Attendance milestone",
      description: `Maintained ${student.attendanceRate}% attendance across Term 2.`,
      timestampLabel: "3 days ago",
      tone: "primary",
    },
    {
      id: `log_${student.id}_3`,
      title: "Fee status synced",
      description: "Account billing statement verified with Finance Office.",
      timestampLabel: "Nov 08, 2026",
      tone: "success",
    },
  ];

  return {
    ...student,
    subjects: defaultSubjects,
    termGpaHistory: defaultTermGpa,
    observations: defaultObservations,
    recentAttendanceEvents: defaultAttendanceEvents,
    recentLogs: defaultLogs,
  };
}

export const studentService = {
  async listStudents(
    tenantId: string,
    params: ListQueryParams = {}
  ): Promise<PaginatedResponse<Student>> {
    await simulateLatency();

    const {
      search = "",
      status,
      gradeLevel,
      classId,
      sortBy = "fullName",
      sortDir = "asc",
      page = 1,
      pageSize = 6,
    } = params;
    const query = search.trim().toLowerCase();

    const filtered = studentStore.filter((student) => {
      if (student.tenantId !== tenantId) return false;
      if (status && status !== "ALL" && student.status !== status) return false;
      if (
        gradeLevel &&
        gradeLevel !== "ALL" &&
        student.gradeLevel.toLowerCase() !== gradeLevel.toLowerCase()
      ) {
        return false;
      }
      if (classId && classId !== "ALL" && student.classId !== classId) {
        return false;
      }
      if (!query) return true;

      return (
        student.fullName.toLowerCase().includes(query) ||
        student.admissionNumber.toLowerCase().includes(query) ||
        student.email.toLowerCase().includes(query) ||
        student.className.toLowerCase().includes(query) ||
        student.gradeLevel.toLowerCase().includes(query) ||
        student.section.toLowerCase().includes(query) ||
        student.guardianName.toLowerCase().includes(query)
      );
    });

    const sorted = [...filtered].sort((a, b) => {
      const dir = sortDir === "desc" ? -1 : 1;
      switch (sortBy) {
        case "admissionNumber":
          return a.admissionNumber.localeCompare(b.admissionNumber) * dir;
        case "gradeLevel":
          return a.gradeLevel.localeCompare(b.gradeLevel) * dir;
        case "status":
          return a.status.localeCompare(b.status) * dir;
        case "gpa":
          return (a.gpa - b.gpa) * dir;
        case "attendanceRate":
          return (a.attendanceRate - b.attendanceRate) * dir;
        case "fullName":
        default:
          return a.fullName.localeCompare(b.fullName) * dir;
      }
    });

    const totalCount = sorted.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * pageSize;
    const items = sorted.slice(start, start + pageSize);

    return {
      items,
      totalCount,
      page: safePage,
      pageSize,
      totalPages,
    };
  },

  async listGradeLevels(tenantId: string): Promise<string[]> {
    await simulateLatency(80);
    const grades = new Set<string>();
    studentStore
      .filter((s) => s.tenantId === tenantId)
      .forEach((s) => grades.add(s.gradeLevel));
    return Array.from(grades).sort();
  },

  async getStudentById(
    tenantId: string,
    studentId: string
  ): Promise<Student | null> {
    await simulateLatency();
    const found = studentStore.find(
      (s) => s.tenantId === tenantId && s.id === studentId
    );
    return found ? hydrateStudentProfile(found) : null;
  },

  async createStudent(
    tenantId: string,
    input: CreateStudentInput & { enrolledAt?: string }
  ): Promise<Student> {
    await simulateLatency(260);
    const created: Student = {
      ...input,
      id: `stu_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      tenantId,
      fullName: `${input.firstName} ${input.lastName}`.trim(),
      attendanceRate: 100,
      gpa: 3.7,
      enrolledAt: input.enrolledAt || new Date().toISOString().slice(0, 10),
    };
    studentStore.unshift(created);
    return hydrateStudentProfile(created);
  },

  async bulkCreateStudents(
    tenantId: string,
    inputs: CreateStudentInput[]
  ): Promise<Student[]> {
    await simulateLatency(320);
    const createdList: Student[] = [];
    const baseTime = Date.now();

    inputs.forEach((input, idx) => {
      const created: Student = {
        ...input,
        id: `stu_imp_${baseTime}_${idx}`,
        tenantId,
        fullName: `${input.firstName} ${input.lastName}`.trim(),
        attendanceRate: 98,
        gpa: 3.65,
        enrolledAt: new Date().toISOString().slice(0, 10),
      };
      studentStore.unshift(created);
      createdList.push(hydrateStudentProfile(created));
    });

    return createdList;
  },

  async listExistingEmails(tenantId: string): Promise<string[]> {
    await simulateLatency(60);
    return studentStore
      .filter((s) => s.tenantId === tenantId)
      .map((s) => s.email.toLowerCase());
  },

  async updateStudent(
    tenantId: string,
    studentId: string,
    patch: UpdateStudentInput
  ): Promise<Student | null> {
    await simulateLatency(220);
    const idx = studentStore.findIndex(
      (s) => s.tenantId === tenantId && s.id === studentId
    );
    if (idx === -1) return null;

    const current = studentStore[idx];
    const nextFirst = patch.firstName ?? current.firstName;
    const nextLast = patch.lastName ?? current.lastName;
    const updated: Student = {
      ...current,
      ...patch,
      fullName: `${nextFirst} ${nextLast}`.trim(),
    };
    studentStore[idx] = updated;
    return hydrateStudentProfile(updated);
  },

  async addStudentObservation(
    tenantId: string,
    studentId: string,
    observation: Omit<StudentObservation, "id" | "date">
  ): Promise<Student | null> {
    await simulateLatency(200);
    const idx = studentStore.findIndex(
      (s) => s.tenantId === tenantId && s.id === studentId
    );
    if (idx === -1) return null;

    const hydrated = hydrateStudentProfile(studentStore[idx]);
    const newObs: StudentObservation = {
      ...observation,
      id: `obs_${Date.now()}`,
      date: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }).format(new Date()),
    };

    const updated: Student = {
      ...hydrated,
      observations: [newObs, ...(hydrated.observations ?? [])],
    };
    studentStore[idx] = updated;
    return updated;
  },
};
