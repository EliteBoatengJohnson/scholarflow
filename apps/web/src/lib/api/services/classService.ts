import { simulateLatency } from "../client";
import { MOCK_CLASSES } from "../mockData";
import type {
  Assignment,
  AssignmentAnalytics,
  AssignmentStatus,
  CurriculumReviewItem,
  CurriculumSubject,
  CurriculumUnit,
  ListQueryParams,
  SchoolClass,
} from "../types";

const INITIAL_CURRICULUM: CurriculumSubject[] = [
  {
    id: "cur_math_10",
    tenantId: "ten_oakridge_01",
    code: "MATH-G10-02",
    name: "Advanced Mathematics II",
    department: "Science & Mathematics",
    gradeLevel: "Grade 10",
    syllabusStatus: "COMPLETED",
    assignedHodName: "Prof. Alistair Cook",
    assignedHodInitials: "AC",
    alignmentScore: 95,
    units: [
      {
        id: "u_math_1",
        title: "Unit 1: Linear Transformations & Matrices",
        weeks: "Weeks 1–4",
        hoursAllocated: 18,
        objectives:
          "Matrix inversion, eigenvalues, and geometric mappings in R^2.",
        status: "COMPLETED",
      },
      {
        id: "u_math_2",
        title: "Unit 2: Trigonometric Identities & Modeling",
        weeks: "Weeks 5–8",
        hoursAllocated: 16,
        objectives:
          "Harmonic functions, wave modeling, and inverse trig equations.",
        status: "COMPLETED",
      },
      {
        id: "u_math_3",
        title: "Unit 3: Probability Distributions & Inference",
        weeks: "Weeks 9–12",
        hoursAllocated: 14,
        objectives:
          "Binomial, normal distributions, and hypothesis testing basics.",
        status: "COMPLETED",
      },
    ],
  },
  {
    id: "cur_lit_10",
    tenantId: "ten_oakridge_01",
    code: "ENG-G10-01",
    name: "World Literature",
    department: "Humanities",
    gradeLevel: "Grade 10",
    syllabusStatus: "IN_PROGRESS",
    assignedHodName: "Dr. Elena Rodriguez",
    assignedHodInitials: "ER",
    alignmentScore: 89,
    units: [
      {
        id: "u_lit_1",
        title: "Unit 1: Classical Epics & Oral Traditions",
        weeks: "Weeks 1–5",
        hoursAllocated: 15,
        objectives: "Comparative narrative structure across classical canons.",
        status: "COMPLETED",
      },
      {
        id: "u_lit_2",
        title: "Unit 2: Modernist Poetry & Critical Essays",
        weeks: "Weeks 6–10",
        hoursAllocated: 16,
        objectives:
          "Close reading, imagery analysis, and structured literary argument.",
        status: "IN_PROGRESS",
      },
    ],
  },
  {
    id: "cur_chem_11",
    tenantId: "ten_oakridge_01",
    code: "CHEM-G11-05",
    name: "Organic Chemistry",
    department: "Science & Mathematics",
    gradeLevel: "Grade 11",
    syllabusStatus: "REVIEW_PENDING",
    assignedHodName: "Mr. Thomas Shelby",
    assignedHodInitials: "TS",
    alignmentScore: 86,
    units: [
      {
        id: "u_chem_1",
        title: "Unit 1: Hydrocarbons & Functional Groups",
        weeks: "Weeks 1–4",
        hoursAllocated: 16,
        objectives: "IUPAC nomenclature, stereochemistry, and isomerism.",
        status: "COMPLETED",
      },
      {
        id: "u_chem_2",
        title: "Unit 2: Reaction Mechanisms & Synthesis Lab",
        weeks: "Weeks 5–9",
        hoursAllocated: 20,
        objectives:
          "Nucleophilic substitution, elimination pathways, and lab safety.",
        status: "PLANNED",
      },
    ],
  },
  {
    id: "cur_econ_12",
    tenantId: "ten_oakridge_01",
    code: "ECON-G12-02",
    name: "Micro Economics",
    department: "Social Sciences",
    gradeLevel: "Grade 12",
    syllabusStatus: "IN_PROGRESS",
    assignedHodName: "Mrs. Sarah Wu",
    assignedHodInitials: "SW",
    alignmentScore: 91,
    units: [
      {
        id: "u_econ_1",
        title: "Unit 1: Supply, Demand & Elasticity",
        weeks: "Weeks 1–4",
        hoursAllocated: 14,
        objectives:
          "Market equilibrium analysis, price ceilings, and consumer surplus.",
        status: "COMPLETED",
      },
      {
        id: "u_econ_2",
        title: "Unit 2: Market Structures & Game Theory",
        weeks: "Weeks 5–9",
        hoursAllocated: 16,
        objectives: "Oligopoly behavior, Nash equilibrium, and policy impact.",
        status: "IN_PROGRESS",
      },
    ],
  },
];

const UPCOMING_REVIEWS: CurriculumReviewItem[] = [
  {
    id: "rev_1",
    day: "14",
    month: "JAN",
    title: "Bio-Science Textbook Approval",
    subtitle: "Grade 12 • Main Campus",
    urgent: true,
  },
  {
    id: "rev_2",
    day: "19",
    month: "JAN",
    title: "History Syllabus Q2 Update",
    subtitle: "Review Committee Meeting",
  },
  {
    id: "rev_3",
    day: "22",
    month: "JAN",
    title: "Lab Safety Standards Review",
    subtitle: "All Science Faculty Departments",
  },
];

const INITIAL_ASSIGNMENTS: Assignment[] = [
  {
    id: "asg_01",
    tenantId: "ten_oakridge_01",
    code: "HIST-204",
    title: "World War II History Essay",
    subject: "History",
    gradeLevel: "Grade 11",
    className: "Grade 11 — Humanities",
    dueDate: "2026-12-28",
    status: "SUBMITTED",
    submittedCount: 85,
    totalStudents: 100,
    gradedCount: 70,
    gradedBy: "Marcus Vance",
    avgScore: 86,
    accentTone: "primary",
    submissions: [
      {
        id: "sub_1",
        studentId: "stu_oak_001",
        studentName: "Julian Sterling",
        submittedAt: "Dec 24, 2026 • 14:20",
        status: "SUBMITTED",
        maxScore: 100,
      },
      {
        id: "sub_2",
        studentId: "stu_oak_004",
        studentName: "Sophia Thorne",
        submittedAt: "Dec 24, 2026 • 11:05",
        status: "GRADED",
        score: 94,
        maxScore: 100,
        feedback: "Exceptional archival citations and clear thesis progression.",
      },
      {
        id: "sub_3",
        studentId: "stu_oak_006",
        studentName: "Amara Boateng",
        submittedAt: "Dec 23, 2026 • 17:45",
        status: "SUBMITTED",
        maxScore: 100,
      },
    ],
  },
  {
    id: "asg_02",
    tenantId: "ten_oakridge_01",
    code: "MATH-301",
    title: "Advanced Trigonometry Lab",
    subject: "Mathematics",
    gradeLevel: "Grade 10",
    className: "Grade 10 — Quantum",
    dueDate: "2026-12-30",
    status: "PENDING",
    submittedCount: 42,
    totalStudents: 100,
    gradedCount: 0,
    gradedBy: "Dr. Marcus Thorne",
    accentTone: "secondary",
    submissions: [
      {
        id: "sub_4",
        studentId: "stu_oak_005",
        studentName: "Jane Doe",
        submittedAt: "Dec 25, 2026 • 09:15",
        status: "SUBMITTED",
        maxScore: 100,
      },
      {
        id: "sub_5",
        studentId: "stu_oak_003",
        studentName: "Leo V. Rossi",
        submittedAt: "Not submitted yet",
        status: "PENDING",
        maxScore: 100,
      },
    ],
  },
  {
    id: "asg_03",
    tenantId: "ten_oakridge_01",
    code: "LIT-118",
    title: "Modernist Poetry Analysis",
    subject: "Literature",
    gradeLevel: "Grade 11",
    className: "Grade 11 — Humanities",
    dueDate: "2026-12-18",
    status: "GRADED",
    submittedCount: 98,
    totalStudents: 100,
    gradedCount: 98,
    gradedBy: "Sarah Al-Fayed",
    avgScore: 91,
    accentTone: "primary",
    submissions: [
      {
        id: "sub_6",
        studentId: "stu_oak_001",
        studentName: "Julian Sterling",
        submittedAt: "Dec 17, 2026 • 16:10",
        status: "GRADED",
        score: 95,
        maxScore: 100,
        feedback: "Insightful formal analysis of meter and imagery.",
      },
      {
        id: "sub_7",
        studentId: "stu_oak_010",
        studentName: "Zara Al-Mansoor",
        submittedAt: "Dec 17, 2026 • 15:40",
        status: "GRADED",
        score: 92,
        maxScore: 100,
        feedback: "Strong comparative perspective.",
      },
    ],
  },
  {
    id: "asg_04",
    tenantId: "ten_oakridge_01",
    code: "BIO-101",
    title: "Photosynthesis Quiz",
    subject: "Science",
    gradeLevel: "Grade 10",
    className: "Grade 10 — Quantum",
    dueDate: "2026-12-20",
    status: "GRADED",
    submittedCount: 30,
    totalStudents: 30,
    gradedCount: 30,
    gradedBy: "Prof. Elena Rodriguez",
    avgScore: 89,
    accentTone: "primary",
    submissions: [
      {
        id: "sub_8",
        studentId: "stu_oak_005",
        studentName: "Jane Doe",
        submittedAt: "Dec 20, 2026 • 10:00",
        status: "GRADED",
        score: 96,
        maxScore: 100,
        feedback: "Accurate light-dependent reaction pathway diagram.",
      },
    ],
  },
  {
    id: "asg_05",
    tenantId: "ten_oakridge_01",
    code: "CS-202",
    title: "Java OOP Lab 04",
    subject: "Computer Science",
    gradeLevel: "Grade 12",
    className: "Grade 12 — Honors STEM",
    dueDate: "2026-12-21",
    status: "GRADED",
    submittedCount: 26,
    totalStudents: 26,
    gradedCount: 26,
    gradedBy: "Prof. Priya Nair",
    avgScore: 93,
    accentTone: "secondary",
    submissions: [
      {
        id: "sub_9",
        studentId: "stu_oak_002",
        studentName: "Maya K. Chen",
        submittedAt: "Dec 21, 2026 • 13:45",
        status: "GRADED",
        score: 98,
        maxScore: 100,
        feedback: "Clean polymorphism implementation and complete unit tests.",
      },
    ],
  },
  {
    id: "asg_06",
    tenantId: "ten_oakridge_01",
    code: "EC-110",
    title: "Macroeconomics Quiz",
    subject: "Economics",
    gradeLevel: "Grade 12",
    className: "Grade 12 — Honors STEM",
    dueDate: "2026-12-22",
    status: "GRADED",
    submittedCount: 44,
    totalStudents: 44,
    gradedCount: 44,
    gradedBy: "Mrs. Sarah Wu",
    avgScore: 88,
    accentTone: "tertiary",
    submissions: [
      {
        id: "sub_10",
        studentId: "stu_oak_007",
        studentName: "Sofia Patel",
        submittedAt: "Dec 22, 2026 • 11:30",
        status: "GRADED",
        score: 94,
        maxScore: 100,
        feedback: "Clear fiscal policy trade-off breakdown.",
      },
    ],
  },
];

const curriculumStore: CurriculumSubject[] = [...INITIAL_CURRICULUM];
const assignmentStore: Assignment[] = [...INITIAL_ASSIGNMENTS];

function ensureTenantCurriculum(tenantId: string): CurriculumSubject[] {
  const existing = curriculumStore.filter((c) => c.tenantId === tenantId);
  if (existing.length > 0) return existing;
  // Provide clean tenant-scoped clones for non-default demo schools
  return INITIAL_CURRICULUM.map((c) => ({ ...c, tenantId }));
}

function ensureTenantAssignments(tenantId: string): Assignment[] {
  const existing = assignmentStore.filter((a) => a.tenantId === tenantId);
  if (existing.length > 0) return existing;
  return INITIAL_ASSIGNMENTS.map((a) => ({ ...a, tenantId }));
}

export const classService = {
  async listClasses(
    tenantId: string,
    params: Pick<ListQueryParams, "search"> = {}
  ): Promise<SchoolClass[]> {
    await simulateLatency();
    const query = (params.search ?? "").trim().toLowerCase();

    return MOCK_CLASSES.filter((cls) => {
      if (cls.tenantId !== tenantId) return false;
      if (!query) return true;
      return (
        cls.name.toLowerCase().includes(query) ||
        cls.code.toLowerCase().includes(query) ||
        cls.homeroomTeacherName.toLowerCase().includes(query) ||
        cls.roomNumber.toLowerCase().includes(query)
      );
    });
  },

  async getClassById(
    tenantId: string,
    classId: string
  ): Promise<SchoolClass | null> {
    await simulateLatency();
    return (
      MOCK_CLASSES.find((c) => c.tenantId === tenantId && c.id === classId) ??
      null
    );
  },

  // --- Curriculum Management (#11) ---

  async listCurriculumSubjects(
    tenantId: string,
    params: { search?: string; gradeLevel?: string; department?: string } = {}
  ): Promise<CurriculumSubject[]> {
    await simulateLatency(180);
    const { search = "", gradeLevel = "ALL", department = "ALL" } = params;
    const query = search.trim().toLowerCase();

    return ensureTenantCurriculum(tenantId).filter((subject) => {
      if (
        gradeLevel !== "ALL" &&
        subject.gradeLevel.toLowerCase() !== gradeLevel.toLowerCase()
      ) {
        return false;
      }
      if (
        department !== "ALL" &&
        subject.department.toLowerCase() !== department.toLowerCase()
      ) {
        return false;
      }
      if (!query) return true;

      return (
        subject.name.toLowerCase().includes(query) ||
        subject.code.toLowerCase().includes(query) ||
        subject.department.toLowerCase().includes(query) ||
        subject.assignedHodName.toLowerCase().includes(query) ||
        subject.units.some((u) => u.title.toLowerCase().includes(query))
      );
    });
  },

  async listUpcomingCurriculumReviews(): Promise<CurriculumReviewItem[]> {
    await simulateLatency(100);
    return [...UPCOMING_REVIEWS];
  },

  async upsertCurriculumUnit(
    tenantId: string,
    subjectId: string,
    unit: Omit<CurriculumUnit, "id"> & { id?: string }
  ): Promise<CurriculumSubject | null> {
    await simulateLatency(220);

    let idx = curriculumStore.findIndex(
      (s) => s.tenantId === tenantId && s.id === subjectId
    );
    if (idx === -1) {
      // Materialize tenant clone if first edit on secondary tenant
      const seed = INITIAL_CURRICULUM.find((s) => s.id === subjectId);
      if (!seed) return null;
      curriculumStore.push({
        ...seed,
        tenantId,
        units: [...seed.units],
      });
      idx = curriculumStore.length - 1;
    }

    const subject = curriculumStore[idx];
    const nextUnits = [...subject.units];
    if (unit.id) {
      const uIdx = nextUnits.findIndex((u) => u.id === unit.id);
      if (uIdx >= 0) {
        nextUnits[uIdx] = { ...(unit as CurriculumUnit) };
      } else {
        nextUnits.push({ ...(unit as CurriculumUnit) });
      }
    } else {
      nextUnits.push({
        ...unit,
        id: `unit_${Date.now()}`,
      });
    }

    const allCompleted =
      nextUnits.length > 0 && nextUnits.every((u) => u.status === "COMPLETED");
    const updatedSubject: CurriculumSubject = {
      ...subject,
      units: nextUnits,
      syllabusStatus: allCompleted ? "COMPLETED" : "IN_PROGRESS",
    };

    curriculumStore[idx] = updatedSubject;
    return updatedSubject;
  },

  async createCurriculumSubject(
    tenantId: string,
    input: {
      name: string;
      code: string;
      department: string;
      gradeLevel: string;
      assignedHodName: string;
    }
  ): Promise<CurriculumSubject> {
    await simulateLatency(220);
    const parts = input.assignedHodName.trim().split(/\s+/);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : input.assignedHodName.slice(0, 2).toUpperCase();

    const created: CurriculumSubject = {
      id: `cur_${Date.now()}`,
      tenantId,
      code: input.code.toUpperCase(),
      name: input.name,
      department: input.department,
      gradeLevel: input.gradeLevel,
      syllabusStatus: "IN_PROGRESS",
      assignedHodName: input.assignedHodName,
      assignedHodInitials: initials,
      alignmentScore: 90,
      units: [
        {
          id: `unit_${Date.now()}_1`,
          title: "Unit 1: Foundations & Core Concepts",
          weeks: "Weeks 1–4",
          hoursAllocated: 12,
          objectives: "Introduce foundational methodology and assessment rubric.",
          status: "PLANNED",
        },
      ],
    };

    curriculumStore.unshift(created);
    return created;
  },

  // --- Student Assignment Tracker (#12) ---

  async listAssignments(
    tenantId: string,
    params: {
      search?: string;
      status?: "ALL" | AssignmentStatus;
      gradeLevel?: string;
      subject?: string;
    } = {}
  ): Promise<Assignment[]> {
    await simulateLatency(180);
    const {
      search = "",
      status = "ALL",
      gradeLevel = "ALL",
      subject = "ALL",
    } = params;
    const query = search.trim().toLowerCase();

    return ensureTenantAssignments(tenantId).filter((asg) => {
      if (status !== "ALL" && asg.status !== status) return false;
      if (
        gradeLevel !== "ALL" &&
        asg.gradeLevel.toLowerCase() !== gradeLevel.toLowerCase()
      ) {
        return false;
      }
      if (
        subject !== "ALL" &&
        asg.subject.toLowerCase() !== subject.toLowerCase()
      ) {
        return false;
      }
      if (!query) return true;

      return (
        asg.title.toLowerCase().includes(query) ||
        asg.subject.toLowerCase().includes(query) ||
        asg.code.toLowerCase().includes(query) ||
        asg.className.toLowerCase().includes(query)
      );
    });
  },

  async gradeSubmission(
    tenantId: string,
    assignmentId: string,
    submissionId: string,
    payload: { score: number; feedback: string }
  ): Promise<Assignment | null> {
    await simulateLatency(220);

    let idx = assignmentStore.findIndex(
      (a) => a.tenantId === tenantId && a.id === assignmentId
    );
    if (idx === -1) {
      const seed = INITIAL_ASSIGNMENTS.find((a) => a.id === assignmentId);
      if (!seed) return null;
      assignmentStore.push({
        ...seed,
        tenantId,
        submissions: seed.submissions.map((s) => ({ ...s })),
      });
      idx = assignmentStore.length - 1;
    }

    const current = assignmentStore[idx];
    let newlyGraded = false;

    const nextSubmissions = current.submissions.map((sub) => {
      if (sub.id !== submissionId) return sub;
      if (sub.status !== "GRADED") newlyGraded = true;
      return {
        ...sub,
        status: "GRADED" as const,
        score: payload.score,
        feedback: payload.feedback,
      };
    });

    const nextGradedCount = newlyGraded
      ? Math.min(current.submittedCount, current.gradedCount + 1)
      : current.gradedCount;

    const allSampleGraded = nextSubmissions.every((s) => s.status === "GRADED");

    const updated: Assignment = {
      ...current,
      gradedCount: allSampleGraded ? current.submittedCount : nextGradedCount,
      status: allSampleGraded ? "GRADED" : current.status,
      submissions: nextSubmissions,
    };

    assignmentStore[idx] = updated;
    return updated;
  },

  async createAssignment(
    tenantId: string,
    input: {
      title: string;
      subject: string;
      gradeLevel: string;
      dueDate: string;
    }
  ): Promise<Assignment> {
    await simulateLatency(220);
    const created: Assignment = {
      id: `asg_${Date.now()}`,
      tenantId,
      code: `${input.subject.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`,
      title: input.title,
      subject: input.subject,
      gradeLevel: input.gradeLevel,
      className: `${input.gradeLevel} — Cohort`,
      dueDate: input.dueDate,
      status: "PENDING",
      submittedCount: 0,
      totalStudents: 32,
      gradedCount: 0,
      gradedBy: "Assigned Faculty",
      accentTone: "primary",
      submissions: [
        {
          id: `sub_${Date.now()}_1`,
          studentId: "stu_oak_001",
          studentName: "Julian Sterling",
          submittedAt: "Pending submission",
          status: "PENDING",
          maxScore: 100,
        },
      ],
    };

    assignmentStore.unshift(created);
    return created;
  },

  async getAssignmentAnalytics(): Promise<AssignmentAnalytics> {
    await simulateLatency(120);
    return {
      weeklySubmissions: [
        { day: "Mon", count: 42 },
        { day: "Tue", count: 68 },
        { day: "Wed", count: 55 },
        { day: "Thu", count: 84 },
        { day: "Fri", count: 96 },
        { day: "Sat", count: 31 },
        { day: "Sun", count: 24 },
      ],
      topClasses: [
        { code: "12A", name: "Honors English", completionRate: 98.5, trend: "up" },
        { code: "10C", name: "AP Chemistry", completionRate: 96.2, trend: "up" },
        { code: "09B", name: "World Geography", completionRate: 94.8, trend: "flat" },
        { code: "11D", name: "Calculus II", completionRate: 91.0, trend: "down" },
      ],
    };
  },
};
