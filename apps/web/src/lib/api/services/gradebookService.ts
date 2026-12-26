import { simulateLatency } from "../client";
import { MOCK_STUDENTS } from "../mockData";
import type {
  GradebookEntry,
  GradebookScores,
  GradebookStanding,
  SubjectAnalyticsData,
} from "../types";

/**
 * Computes numeric average, 4.0 GPA scale, and standing from 4 core subjects.
 */
export function computeGradebookMetrics(scores: GradebookScores): {
  average: number;
  gpa: number;
  status: GradebookStanding;
} {
  const vals = [
    scores.mathematics,
    scores.english,
    scores.science,
    scores.history,
  ];
  const average = Number(
    (vals.reduce((sum, n) => sum + n, 0) / vals.length).toFixed(1)
  );
  // Map 0-100 score cleanly onto 0.00-4.00 GPA scale
  const gpa = Number(Math.min(4.0, Math.max(0, (average / 100) * 4.2)).toFixed(2));

  let status: GradebookStanding = "PASSING";
  if (gpa >= 3.5) status = "EXCELLENT";
  else if (gpa < 2.2) status = "AT_RISK";

  return { average, gpa, status };
}

function buildInitialGradebook(): GradebookEntry[] {
  const seedScores: GradebookScores[] = [
    { mathematics: 92, english: 88, science: 95, history: 90 },
    { mathematics: 96, english: 94, science: 97, history: 93 },
    { mathematics: 74, english: 82, science: 68, history: 79 },
    { mathematics: 88, english: 91, science: 85, history: 89 },
    { mathematics: 91, english: 89, science: 93, history: 87 },
    { mathematics: 85, english: 88, science: 84, history: 92 },
    { mathematics: 98, english: 95, science: 99, history: 94 },
    { mathematics: 79, english: 84, science: 76, history: 81 },
    { mathematics: 42, english: 58, science: 39, history: 61 },
    { mathematics: 89, english: 92, science: 87, history: 90 },
  ];

  return MOCK_STUDENTS.map((student, idx) => {
    const scores = seedScores[idx % seedScores.length];
    const computed = computeGradebookMetrics(scores);
    return {
      id: `gb_${student.id}`,
      tenantId: student.tenantId,
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      classId: student.classId,
      className: student.className,
      term: "Term 2 (Jan – Mar)",
      scores: { ...scores },
      ...computed,
    };
  });
}

const gradebookStore: GradebookEntry[] = buildInitialGradebook();

const SUBJECT_PRESETS: Record<
  string,
  Omit<SubjectAnalyticsData, "tenantId" | "term">
> = {
  Mathematics: {
    subject: "Mathematics",
    averageScore: 78.5,
    averageDelta: "+2.4%",
    passRate: 92.0,
    passThreshold: 45,
    topGrade: "Grade 11",
    topGradeAvg: 84.2,
    topGradeStudents: 112,
    atRiskCount: 14,
    gradeWiseScores: [
      { grade: "G7", subjectAvg: 74, schoolAvg: 71 },
      { grade: "G8", subjectAvg: 77, schoolAvg: 74 },
      { grade: "G9", subjectAvg: 72, schoolAvg: 73 },
      { grade: "G10", subjectAvg: 81, schoolAvg: 76 },
      { grade: "G11", subjectAvg: 84, schoolAvg: 78 },
      { grade: "G12", subjectAvg: 80, schoolAvg: 77 },
    ],
    historicalTrend: [
      { year: "Academic 2026", score: 78.5 },
      { year: "Academic 2025", score: 76.1 },
      { year: "Academic 2024", score: 72.4 },
    ],
    growthInsight:
      "Consistent 3.2% annual improvement since the STEM problem-lab curriculum update.",
    teacherImpact: [
      { teacherName: "Dr. Marcus Thorne", initials: "MT", students: 142, avgScore: 88.4, stars: 5 },
      { teacherName: "Dr. Emily Watson", initials: "EW", students: 98, avgScore: 82.1, stars: 4 },
      { teacherName: "Sarah Waters", initials: "SW", students: 115, avgScore: 74.8, stars: 3 },
    ],
    learningGaps: [
      {
        id: "gap_m1",
        topic: "Calculus: Differentiation",
        severity: "CRITICALLY_LOW",
        detail:
          "62% of students missed multi-step chain rule applications in the last midterm.",
        actions: ["Revise Module", "Extra Session"],
      },
      {
        id: "gap_m2",
        topic: "Trigonometry",
        severity: "MODERATE",
        detail: "Standardized scores dropped by 8% in 3D geometry problems.",
      },
      {
        id: "gap_m3",
        topic: "Probability",
        severity: "MODERATE",
        detail: "Bayesian theorem concepts showing lower retention in Grade 12.",
      },
    ],
  },
  "Advanced Physics": {
    subject: "Advanced Physics",
    averageScore: 83.2,
    averageDelta: "+3.8%",
    passRate: 94.6,
    passThreshold: 50,
    topGrade: "Grade 12",
    topGradeAvg: 88.9,
    topGradeStudents: 96,
    atRiskCount: 8,
    gradeWiseScores: [
      { grade: "G7", subjectAvg: 78, schoolAvg: 74 },
      { grade: "G8", subjectAvg: 80, schoolAvg: 75 },
      { grade: "G9", subjectAvg: 79, schoolAvg: 76 },
      { grade: "G10", subjectAvg: 84, schoolAvg: 78 },
      { grade: "G11", subjectAvg: 86, schoolAvg: 79 },
      { grade: "G12", subjectAvg: 89, schoolAvg: 81 },
    ],
    historicalTrend: [
      { year: "Academic 2026", score: 83.2 },
      { year: "Academic 2025", score: 79.4 },
      { year: "Academic 2024", score: 75.8 },
    ],
    growthInsight:
      "Hands-on optics and electromagnetism labs lifted practical exam scores by 5.1%.",
    teacherImpact: [
      { teacherName: "Prof. Elena Rodriguez", initials: "ER", students: 128, avgScore: 90.2, stars: 5 },
      { teacherName: "Prof. Priya Nair", initials: "PN", students: 84, avgScore: 85.4, stars: 5 },
    ],
    learningGaps: [
      {
        id: "gap_p1",
        topic: "Electromagnetic Induction",
        severity: "CRITICALLY_LOW",
        detail:
          "48% struggled with Lenz's Law direction questions under timed conditions.",
        actions: ["Lab Walkthrough", "Practice Deck"],
      },
      {
        id: "gap_p2",
        topic: "Rotational Kinematics",
        severity: "MODERATE",
        detail: "Moment of inertia derivations need reinforcement in Grade 11.",
      },
    ],
  },
  "English Literature": {
    subject: "English Literature",
    averageScore: 85.4,
    averageDelta: "+1.9%",
    passRate: 96.2,
    passThreshold: 45,
    topGrade: "Grade 11",
    topGradeAvg: 89.1,
    topGradeStudents: 118,
    atRiskCount: 6,
    gradeWiseScores: [
      { grade: "G7", subjectAvg: 82, schoolAvg: 77 },
      { grade: "G8", subjectAvg: 84, schoolAvg: 78 },
      { grade: "G9", subjectAvg: 83, schoolAvg: 79 },
      { grade: "G10", subjectAvg: 86, schoolAvg: 80 },
      { grade: "G11", subjectAvg: 89, schoolAvg: 82 },
      { grade: "G12", subjectAvg: 88, schoolAvg: 81 },
    ],
    historicalTrend: [
      { year: "Academic 2026", score: 85.4 },
      { year: "Academic 2025", score: 83.5 },
      { year: "Academic 2024", score: 81.2 },
    ],
    growthInsight:
      "Seminar-based close reading circles raised long-form essay rubric scores steadily.",
    teacherImpact: [
      { teacherName: "Sarah Al-Fayed", initials: "SA", students: 110, avgScore: 88.6, stars: 5 },
      { teacherName: "Claire Thornton", initials: "CT", students: 92, avgScore: 86.1, stars: 4 },
    ],
    learningGaps: [
      {
        id: "gap_e1",
        topic: "Comparative Rhetoric",
        severity: "MODERATE",
        detail: "Citation synthesis across unseen primary texts needs additional drills.",
        actions: ["Writing Workshop"],
      },
    ],
  },
  "Global History": {
    subject: "Global History",
    averageScore: 81.0,
    averageDelta: "+2.1%",
    passRate: 93.4,
    passThreshold: 45,
    topGrade: "Grade 12",
    topGradeAvg: 86.0,
    topGradeStudents: 104,
    atRiskCount: 11,
    gradeWiseScores: [
      { grade: "G7", subjectAvg: 76, schoolAvg: 74 },
      { grade: "G8", subjectAvg: 78, schoolAvg: 75 },
      { grade: "G9", subjectAvg: 80, schoolAvg: 76 },
      { grade: "G10", subjectAvg: 82, schoolAvg: 78 },
      { grade: "G11", subjectAvg: 84, schoolAvg: 79 },
      { grade: "G12", subjectAvg: 86, schoolAvg: 80 },
    ],
    historicalTrend: [
      { year: "Academic 2026", score: 81.0 },
      { year: "Academic 2025", score: 78.9 },
      { year: "Academic 2024", score: 76.5 },
    ],
    growthInsight:
      "Document-based question (DBQ) prep sessions drove measurable gains across Grades 10–12.",
    teacherImpact: [
      { teacherName: "Sarah Al-Fayed", initials: "SA", students: 124, avgScore: 84.5, stars: 5 },
      { teacherName: "Julian Bennett", initials: "JB", students: 88, avgScore: 79.2, stars: 4 },
    ],
    learningGaps: [
      {
        id: "gap_h1",
        topic: "Economic Policy Analysis (1920–1945)",
        severity: "CRITICALLY_LOW",
        detail:
          "Students require clearer timeline anchoring between interwar fiscal shifts.",
        actions: ["Timeline Clinic"],
      },
    ],
  },
};

export const gradebookService = {
  async listGradebookEntries(
    tenantId: string,
    params: { classId?: string; term?: string; search?: string } = {}
  ): Promise<GradebookEntry[]> {
    await simulateLatency(180);
    const { classId = "ALL", term = "Term 2 (Jan – Mar)", search = "" } = params;
    const query = search.trim().toLowerCase();

    const termOffset = term.includes("Term 1") ? -2 : term.includes("Final") ? 1 : 0;

    return gradebookStore
      .filter((entry) => {
        if (entry.tenantId !== tenantId) return false;
        if (classId !== "ALL" && entry.classId !== classId) return false;
        if (!query) return true;
        return (
          entry.studentName.toLowerCase().includes(query) ||
          entry.admissionNumber.toLowerCase().includes(query) ||
          entry.className.toLowerCase().includes(query)
        );
      })
      .map((entry) => {
        if (termOffset === 0) return entry;
        const shifted: GradebookScores = {
          mathematics: Math.min(100, Math.max(0, entry.scores.mathematics + termOffset)),
          english: Math.min(100, Math.max(0, entry.scores.english + termOffset)),
          science: Math.min(100, Math.max(0, entry.scores.science + termOffset)),
          history: Math.min(100, Math.max(0, entry.scores.history + termOffset)),
        };
        return {
          ...entry,
          term,
          scores: shifted,
          ...computeGradebookMetrics(shifted),
        };
      });
  },

  async updateStudentScores(
    tenantId: string,
    entryId: string,
    scores: GradebookScores
  ): Promise<GradebookEntry | null> {
    await simulateLatency(140);
    const idx = gradebookStore.findIndex(
      (e) => e.tenantId === tenantId && e.id === entryId
    );
    if (idx === -1) return null;

    const clamped: GradebookScores = {
      mathematics: Math.min(100, Math.max(0, Math.round(scores.mathematics))),
      english: Math.min(100, Math.max(0, Math.round(scores.english))),
      science: Math.min(100, Math.max(0, Math.round(scores.science))),
      history: Math.min(100, Math.max(0, Math.round(scores.history))),
    };

    const computed = computeGradebookMetrics(clamped);
    gradebookStore[idx] = {
      ...gradebookStore[idx],
      scores: clamped,
      ...computed,
    };

    return gradebookStore[idx];
  },

  async getSubjectAnalytics(
    tenantId: string,
    params: { subject?: string; term?: string } = {}
  ): Promise<SubjectAnalyticsData> {
    await simulateLatency(200);
    const { subject = "Mathematics", term = "Term 2, 2026" } = params;
    const base = SUBJECT_PRESETS[subject] ?? SUBJECT_PRESETS.Mathematics;
    const termDelta = term.includes("Term 1")
      ? -1.4
      : term.includes("Annual")
        ? -2.1
        : 0;

    return {
      ...base,
      tenantId,
      term,
      averageScore: Number((base.averageScore + termDelta).toFixed(1)),
      passRate: Number(Math.min(99, base.passRate + termDelta * 0.6).toFixed(1)),
      gradeWiseScores: base.gradeWiseScores.map((pt) => ({
        ...pt,
        subjectAvg: Math.round(pt.subjectAvg + termDelta),
      })),
    };
  },

  listAnalyticsSubjects(): string[] {
    return Object.keys(SUBJECT_PRESETS);
  },
};
