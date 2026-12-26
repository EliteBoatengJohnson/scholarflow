import { simulateLatency } from "../client";
import {
  MOCK_ATTENDANCE_RECORDS,
  MOCK_CLASSES,
  MOCK_MONTHLY_ATTENDANCE,
  MOCK_STUDENTS,
} from "../mockData";
import type {
  AttendanceRecord,
  AttendanceReportData,
  AttendanceStanding,
  AttendanceStatus,
  AttendanceSummary,
  ListQueryParams,
  StudentAttendanceBreakdown,
} from "../types";

const attendanceStore: AttendanceRecord[] = [...MOCK_ATTENDANCE_RECORDS];

function getDefaultStatusForIndex(idx: number): {
  status: AttendanceStatus;
  remarks?: string;
} {
  if (idx === 1) return { status: "ABSENT", remarks: "Medical Leave" };
  if (idx === 3) return { status: "LATE", remarks: "Arrived 15m late" };
  if (idx === 6) return { status: "EXCUSED", remarks: "Approved competition" };
  return { status: "PRESENT" };
}

export const attendanceService = {
  async listAttendance(
    tenantId: string,
    params: Pick<ListQueryParams, "search" | "classId" | "status"> & {
      date?: string;
    } = {}
  ): Promise<AttendanceRecord[]> {
    await simulateLatency();
    const query = (params.search ?? "").trim().toLowerCase();

    return attendanceStore.filter((record) => {
      if (record.tenantId !== tenantId) return false;
      if (
        params.classId &&
        params.classId !== "ALL" &&
        record.classId !== params.classId
      ) {
        return false;
      }
      if (
        params.status &&
        params.status !== "ALL" &&
        record.status !== params.status
      ) {
        return false;
      }
      if (params.date && record.date !== params.date) return false;
      if (!query) return true;
      return (
        record.studentName.toLowerCase().includes(query) ||
        record.className.toLowerCase().includes(query)
      );
    });
  },

  /**
   * Builds the full daily attendance roster for a tenant, date, and optional class,
   * merging persisted attendance entries with active students.
   */
  async getDailySheet(
    tenantId: string,
    params: {
      date?: string;
      classId?: string;
      search?: string;
      gender?: "ALL" | "Male" | "Female";
      sortByRoll?: boolean;
    } = {}
  ): Promise<AttendanceRecord[]> {
    await simulateLatency(180);
    const {
      date = "2026-12-25",
      classId = "ALL",
      search = "",
      gender = "ALL",
      sortByRoll = false,
    } = params;

    const query = search.trim().toLowerCase();
    const classCodeMap = new Map(
      MOCK_CLASSES.filter((c) => c.tenantId === tenantId).map((c) => [
        c.id,
        c.code,
      ])
    );

    const students = MOCK_STUDENTS.filter((s) => {
      if (s.tenantId !== tenantId) return false;
      if (classId !== "ALL" && s.classId !== classId) return false;
      if (gender !== "ALL" && s.gender !== gender) return false;
      return true;
    });

    const rows: AttendanceRecord[] = students.map((student, idx) => {
      const existing = attendanceStore.find(
        (r) =>
          r.tenantId === tenantId &&
          r.studentId === student.id &&
          r.date === date
      );

      if (existing) {
        return {
          ...existing,
          admissionNumber: student.admissionNumber,
          rollNumber: String(idx + 1).padStart(3, "0"),
          gender: student.gender,
          classCode: classCodeMap.get(student.classId) ?? student.gradeLevel,
        };
      }

      const fallback = getDefaultStatusForIndex(idx);
      return {
        id: `att_${student.id}_${date}`,
        tenantId,
        studentId: student.id,
        studentName: student.fullName,
        admissionNumber: student.admissionNumber,
        rollNumber: String(idx + 1).padStart(3, "0"),
        gender: student.gender,
        classId: student.classId,
        className: student.className,
        classCode: classCodeMap.get(student.classId) ?? student.gradeLevel,
        date,
        status: fallback.status,
        remarks: fallback.remarks,
        recordedBy: "Alex Rivers",
      };
    });

    const filtered = query
      ? rows.filter(
          (r) =>
            r.studentName.toLowerCase().includes(query) ||
            (r.admissionNumber ?? "").toLowerCase().includes(query) ||
            (r.rollNumber ?? "").includes(query) ||
            r.className.toLowerCase().includes(query)
        )
      : rows;

    if (sortByRoll) {
      return [...filtered].sort((a, b) =>
        (a.rollNumber ?? "").localeCompare(b.rollNumber ?? "")
      );
    }

    return filtered;
  },

  /**
   * Saves an entire daily attendance sheet batch into mock state.
   */
  async saveDailySheet(
    tenantId: string,
    date: string,
    entries: Pick<
      AttendanceRecord,
      "studentId" | "studentName" | "classId" | "className" | "status" | "remarks"
    >[]
  ): Promise<{ savedCount: number; savedAt: string }> {
    await simulateLatency(260);

    entries.forEach((entry) => {
      const idx = attendanceStore.findIndex(
        (r) =>
          r.tenantId === tenantId &&
          r.studentId === entry.studentId &&
          r.date === date
      );
      const record: AttendanceRecord = {
        id: idx >= 0 ? attendanceStore[idx].id : `att_${entry.studentId}_${date}`,
        tenantId,
        studentId: entry.studentId,
        studentName: entry.studentName,
        classId: entry.classId,
        className: entry.className,
        date,
        status: entry.status,
        remarks: entry.remarks,
        recordedBy: "Alex Rivers",
      };

      if (idx >= 0) {
        attendanceStore[idx] = record;
      } else {
        attendanceStore.push(record);
      }
    });

    return {
      savedCount: entries.length,
      savedAt: new Date().toISOString(),
    };
  },

  async getAttendanceSummary(
    tenantId: string,
    date = "2026-12-25"
  ): Promise<AttendanceSummary> {
    await simulateLatency();
    const records = attendanceStore.filter((r) => r.tenantId === tenantId);
    const presentCount = records.filter((r) => r.status === "PRESENT").length;
    const absentCount = records.filter((r) => r.status === "ABSENT").length;
    const lateCount = records.filter((r) => r.status === "LATE").length;
    const excusedCount = records.filter((r) => r.status === "EXCUSED").length;
    const total = Math.max(1, records.length);

    return {
      tenantId,
      date,
      overallRate: Number(
        (((presentCount + lateCount) / total) * 100).toFixed(1)
      ),
      presentCount,
      absentCount,
      lateCount,
      excusedCount,
      monthlyTrend: [...MOCK_MONTHLY_ATTENDANCE],
    };
  },

  async getAttendanceReport(
    tenantId: string,
    params: {
      classId?: string;
      dateRange?: string;
      standing?: "ALL" | AttendanceStanding;
      search?: string;
    } = {}
  ): Promise<AttendanceReportData> {
    await simulateLatency(200);
    const {
      classId = "ALL",
      dateRange = "This Month (Dec 1 – Dec 31)",
      standing = "ALL",
      search = "",
    } = params;

    const query = search.trim().toLowerCase();
    const totalDays = dateRange.includes("Full")
      ? 110
      : dateRange.includes("Term")
        ? 62
        : 22;

    const students = MOCK_STUDENTS.filter((s) => {
      if (s.tenantId !== tenantId) return false;
      if (classId !== "ALL" && s.classId !== classId) return false;
      return true;
    });

    const allBreakdowns: StudentAttendanceBreakdown[] = students.map((s) => {
      const presentDays = Math.min(
        totalDays,
        Math.round((s.attendanceRate / 100) * totalDays)
      );
      const absentDays = Math.max(0, totalDays - presentDays);
      const lateDays = absentDays > 2 ? 3 : absentDays > 0 ? 1 : 0;

      let computedStanding: AttendanceStanding = "ON_TRACK";
      if (s.attendanceRate >= 97) computedStanding = "EXCEPTIONAL";
      else if (s.attendanceRate < 90) computedStanding = "AT_RISK";
      else if (s.attendanceRate < 95.5) computedStanding = "IMPROVING";

      return {
        studentId: s.id,
        studentName: s.fullName,
        admissionNumber: s.admissionNumber,
        gradeLevel: s.gradeLevel,
        classId: s.classId,
        className: s.className,
        totalDays,
        presentDays,
        absentDays,
        lateDays,
        rate: s.attendanceRate,
        standing: computedStanding,
        guardianName: s.guardianName,
        guardianEmail: s.guardianEmail,
      };
    });

    const filtered = allBreakdowns.filter((row) => {
      if (standing !== "ALL" && row.standing !== standing) return false;
      if (!query) return true;
      return (
        row.studentName.toLowerCase().includes(query) ||
        row.admissionNumber.toLowerCase().includes(query) ||
        row.gradeLevel.toLowerCase().includes(query) ||
        row.className.toLowerCase().includes(query)
      );
    });

    const avgRate =
      allBreakdowns.length > 0
        ? Number(
            (
              allBreakdowns.reduce((sum, r) => sum + r.rate, 0) /
              allBreakdowns.length
            ).toFixed(1)
          )
        : 94.2;

    const totalAbsences = allBreakdowns.reduce((sum, r) => sum + r.absentDays, 0);
    const lateArrivals = allBreakdowns.reduce((sum, r) => sum + r.lateDays, 0);

    // Determine grade with most absences
    const gradeAbsenceMap = new Map<string, number>();
    allBreakdowns.forEach((r) => {
      gradeAbsenceMap.set(
        r.gradeLevel,
        (gradeAbsenceMap.get(r.gradeLevel) ?? 0) + r.absentDays
      );
    });
    let mostAbsentGrade = "Grade 10";
    let maxAbs = -1;
    gradeAbsenceMap.forEach((abs, grade) => {
      if (abs > maxAbs) {
        maxAbs = abs;
        mostAbsentGrade = grade;
      }
    });

    const rangeBoost = dateRange.includes("Term")
      ? 0.6
      : dateRange.includes("Full")
        ? -0.4
        : 0;

    return {
      tenantId,
      dateRange,
      classId,
      overallRate: Number(Math.min(99.5, avgRate + rangeBoost).toFixed(1)),
      rateDeltaLabel: "▲ 2.1%",
      totalAbsences: Math.max(totalAbsences, 12),
      lateArrivals: Math.max(lateArrivals, 5),
      mostAbsentGrade,
      monthlyComparison: [
        { month: "Sep", thisYear: 94, lastYear: 91 },
        { month: "Oct", thisYear: 93, lastYear: 90 },
        { month: "Nov", thisYear: 95, lastYear: 92 },
        { month: "Dec", thisYear: 96, lastYear: 93 },
        { month: "Jan", thisYear: 92, lastYear: 89 },
        { month: "Feb", thisYear: 95, lastYear: 91 },
      ],
      studentBreakdown: filtered,
    };
  },

  async markAttendance(
    tenantId: string,
    recordId: string,
    status: AttendanceStatus,
    remarks?: string
  ): Promise<AttendanceRecord | null> {
    await simulateLatency(180);
    const index = attendanceStore.findIndex(
      (r) => r.tenantId === tenantId && r.id === recordId
    );
    if (index === -1) return null;

    attendanceStore[index] = {
      ...attendanceStore[index],
      status,
      remarks: remarks ?? attendanceStore[index].remarks,
    };
    return attendanceStore[index];
  },
};
