import { simulateLatency } from "../client";
import {
  MOCK_ACTIVITY,
  MOCK_CLASSES,
  MOCK_DAILY_ATTENDANCE,
  MOCK_EVENTS,
  MOCK_EXAMS,
  MOCK_LIBRARY_BOOKS,
  MOCK_MONTHLY_ATTENDANCE,
  MOCK_STUDENTS,
  MOCK_TEACHERS,
  MOCK_TENANTS,
} from "../mockData";
import type {
  DashboardMetrics,
  Exam,
  GlobalSearchResults,
  LibraryBook,
  SchoolEvent,
} from "../types";

export const dashboardService = {
  async getDashboardMetrics(tenantId: string): Promise<DashboardMetrics> {
    await simulateLatency();
    const tenant =
      MOCK_TENANTS.find((t) => t.id === tenantId) ?? MOCK_TENANTS[0];

    const tenantActivity = MOCK_ACTIVITY.filter((a) => a.tenantId === tenantId);
    const tenantEvents = MOCK_EVENTS.filter((e) => e.tenantId === tenantId);

    // Lightly vary monthly trend by tenant so switching schools feels real
    const tenantOffset =
      tenant.slug === "st-marys-prep"
        ? 2
        : tenant.slug === "accra-stem-high"
          ? 1
          : 0;

    return {
      tenantId: tenant.id,
      totalStudents: tenant.totalStudents,
      studentGrowthDelta: "+4%",
      totalTeachers: tenant.totalTeachers,
      teacherStatusLabel: "Stable",
      activeClasses: tenant.activeClasses,
      classDeltaLabel: "+12",
      attendanceRate: tenant.attendanceRate,
      attendanceDeltaLabel: "+0.8%",
      activeCoursePercent:
        tenant.slug === "accra-stem-high"
          ? 88
          : tenant.slug === "st-marys-prep"
            ? 85
            : 82,
      courseDistribution:
        tenant.slug === "accra-stem-high"
          ? [
              { label: "STEM Courses", percentage: 74, tone: "primary" },
              { label: "Humanities", percentage: 18, tone: "secondary" },
              { label: "Others", percentage: 8, tone: "neutral" },
            ]
          : [
              { label: "STEM Courses", percentage: 65, tone: "primary" },
              { label: "Humanities", percentage: 25, tone: "secondary" },
              { label: "Others", percentage: 10, tone: "neutral" },
            ],
      monthlyAttendance: MOCK_MONTHLY_ATTENDANCE.map((pt) => ({
        ...pt,
        rate: Math.min(99, pt.rate + tenantOffset),
      })),
      dailyAttendance: MOCK_DAILY_ATTENDANCE.map((pt) => ({
        ...pt,
        rate: Math.min(99, pt.rate + tenantOffset),
      })),
      recentActivity:
        tenantActivity.length > 0 ? tenantActivity : MOCK_ACTIVITY,
      upcomingEvents: tenantEvents.length > 0 ? tenantEvents : MOCK_EVENTS,
    };
  },

  async globalSearch(
    tenantId: string,
    rawQuery: string
  ): Promise<GlobalSearchResults> {
    await simulateLatency(160);
    const q = rawQuery.trim().toLowerCase();
    if (!q) {
      return { students: [], teachers: [], classes: [] };
    }

    const students = MOCK_STUDENTS.filter(
      (s) =>
        s.tenantId === tenantId &&
        (s.fullName.toLowerCase().includes(q) ||
          s.admissionNumber.toLowerCase().includes(q) ||
          s.className.toLowerCase().includes(q) ||
          s.stream.toLowerCase().includes(q))
    ).slice(0, 4);

    const teachers = MOCK_TEACHERS.filter(
      (t) =>
        t.tenantId === tenantId &&
        (t.fullName.toLowerCase().includes(q) ||
          t.department.toLowerCase().includes(q) ||
          t.employeeCode.toLowerCase().includes(q) ||
          t.subjects.some((subj) => subj.toLowerCase().includes(q)))
    ).slice(0, 4);

    const classes = MOCK_CLASSES.filter(
      (c) =>
        c.tenantId === tenantId &&
        (c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.homeroomTeacherName.toLowerCase().includes(q) ||
          c.roomNumber.toLowerCase().includes(q))
    ).slice(0, 4);

    return { students, teachers, classes };
  },

  async listSchoolEvents(tenantId: string): Promise<SchoolEvent[]> {
    await simulateLatency();
    return MOCK_EVENTS.filter((e) => e.tenantId === tenantId);
  },

  async listExams(tenantId: string): Promise<Exam[]> {
    await simulateLatency();
    return MOCK_EXAMS.filter((e) => e.tenantId === tenantId);
  },

  async listLibraryBooks(
    tenantId: string,
    search = ""
  ): Promise<LibraryBook[]> {
    await simulateLatency();
    const query = search.trim().toLowerCase();
    return MOCK_LIBRARY_BOOKS.filter((book) => {
      if (book.tenantId !== tenantId) return false;
      if (!query) return true;
      return (
        book.title.toLowerCase().includes(query) ||
        book.author.toLowerCase().includes(query) ||
        book.isbn.toLowerCase().includes(query) ||
        book.category.toLowerCase().includes(query)
      );
    });
  },
};
