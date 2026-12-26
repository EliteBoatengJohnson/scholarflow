import { simulateLatency } from "../client";
import { MOCK_TEACHERS } from "../mockData";
import type {
  FacultyPerformanceReport,
  ListQueryParams,
  PaginatedResponse,
  Teacher,
} from "../types";

const teacherStore: Teacher[] = [...MOCK_TEACHERS];

export type CreateTeacherInput = Omit<
  Teacher,
  | "id"
  | "tenantId"
  | "fullName"
  | "assignedClassIds"
  | "performanceScore"
  | "rating"
  | "passRate"
  | "pdCompletion"
  | "performanceTier"
  | "joinedAt"
>;

export const teacherService = {
  async listTeachers(
    tenantId: string,
    params: ListQueryParams = {}
  ): Promise<PaginatedResponse<Teacher>> {
    await simulateLatency();

    const { search = "", status, department, page = 1, pageSize = 8 } = params;
    const query = search.trim().toLowerCase();

    const filtered = teacherStore.filter((teacher) => {
      if (teacher.tenantId !== tenantId) return false;
      if (status && status !== "ALL" && teacher.status !== status) return false;
      if (
        department &&
        department !== "ALL" &&
        teacher.department.toLowerCase() !== department.toLowerCase()
      ) {
        return false;
      }
      if (!query) return true;

      return (
        teacher.fullName.toLowerCase().includes(query) ||
        teacher.roleTitle.toLowerCase().includes(query) ||
        teacher.employeeCode.toLowerCase().includes(query) ||
        teacher.department.toLowerCase().includes(query) ||
        teacher.email.toLowerCase().includes(query) ||
        teacher.subjects.some((subj) => subj.toLowerCase().includes(query))
      );
    });

    const totalCount = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * pageSize;

    return {
      items: filtered.slice(start, start + pageSize),
      totalCount,
      page: safePage,
      pageSize,
      totalPages,
    };
  },

  async listDepartments(tenantId: string): Promise<string[]> {
    await simulateLatency(80);
    const set = new Set<string>();
    teacherStore
      .filter((t) => t.tenantId === tenantId)
      .forEach((t) => set.add(t.department));
    return Array.from(set).sort();
  },

  async getTeacherById(
    tenantId: string,
    teacherId: string
  ): Promise<Teacher | null> {
    await simulateLatency();
    return (
      teacherStore.find(
        (t) => t.tenantId === tenantId && t.id === teacherId
      ) ?? null
    );
  },

  async createTeacher(
    tenantId: string,
    input: CreateTeacherInput
  ): Promise<Teacher> {
    await simulateLatency(240);
    const created: Teacher = {
      ...input,
      id: `tch_${Date.now()}`,
      tenantId,
      fullName: `${input.firstName} ${input.lastName}`.trim(),
      assignedClassIds: [],
      performanceScore: 90,
      rating: 4.5,
      passRate: 90,
      pdCompletion: 80,
      performanceTier: "STABLE",
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    teacherStore.unshift(created);
    return created;
  },

  async getPerformanceReport(
    tenantId: string,
    options: { term?: string; department?: string } = {}
  ): Promise<FacultyPerformanceReport> {
    await simulateLatency(200);
    const { term = "Term 2 — Spring 2026", department = "ALL" } = options;

    const termModifier =
      term.includes("Term 1") ? -0.1 : term.includes("Full") ? 0.05 : 0;

    const scoped = teacherStore.filter((t) => {
      if (t.tenantId !== tenantId) return false;
      if (
        department !== "ALL" &&
        t.department.toLowerCase() !== department.toLowerCase()
      ) {
        return false;
      }
      return true;
    });

    const adjusted = scoped
      .map((t) => ({
        ...t,
        rating: Number(
          Math.min(5, Math.max(2.5, t.rating + termModifier)).toFixed(1)
        ),
        passRate: Math.min(
          99,
          Math.max(55, Math.round(t.passRate + termModifier * 20))
        ),
      }))
      .sort((a, b) => b.rating - a.rating);

    const count = Math.max(1, adjusted.length);
    const avgFeedback = Number(
      (adjusted.reduce((sum, t) => sum + t.rating, 0) / count).toFixed(1)
    );
    const successRate = Number(
      (adjusted.reduce((sum, t) => sum + t.passRate, 0) / count).toFixed(1)
    );
    const pdCompletion = Math.round(
      adjusted.reduce((sum, t) => sum + t.pdCompletion, 0) / count
    );

    const topCount = adjusted.filter(
      (t) => t.performanceTier === "TOP_PERFORMER"
    ).length;
    const actionCount = adjusted.filter(
      (t) => t.performanceTier === "ACTION_NEEDED"
    ).length;

    const positive = Math.min(86, Math.max(58, Math.round(62 + (topCount / count) * 20)));
    const critical = Math.min(22, Math.max(6, Math.round(8 + (actionCount / count) * 18)));
    const neutral = Math.max(4, 100 - positive - critical);

    return {
      tenantId,
      term,
      department,
      totalFaculty: adjusted.length,
      facultyDeltaLabel:
        term.includes("Term 1") ? "+2% from prior year" : "+4% from last term",
      avgFeedback: adjusted.length > 0 ? avgFeedback : 0,
      successRate: adjusted.length > 0 ? successRate : 0,
      pdCompletion: adjusted.length > 0 ? pdCompletion : 0,
      pdTarget: 80,
      feedbackBreakdown: {
        positive,
        neutral,
        critical,
      },
      pdModules: [
        {
          id: "pd_1",
          title: "Modern Pedagogy & Active Learning",
          subtitle: "Core Training Module",
          completionRate: Math.min(100, Math.max(60, pdCompletion + 7)),
          tone: "primary",
        },
        {
          id: "pd_2",
          title: "Digital Classroom Management",
          subtitle: "Upcoming Workshop",
          completionRate: Math.min(100, Math.max(38, pdCompletion - 30)),
          tone: "secondary",
        },
        {
          id: "pd_3",
          title: "Inclusive Education Strategies",
          subtitle: "Specialized Track",
          completionRate: 100,
          tone: "tertiary",
        },
      ],
      rankings: adjusted,
    };
  },
};
