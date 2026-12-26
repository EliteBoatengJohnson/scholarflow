export * from "./types";
export { API_CONFIG, apiFetch, buildTenantHeaders, simulateLatency } from "./client";
export {
  tenantService,
  type CreateTenantInput,
  type UpdateTenantInput,
} from "./services/tenantService";
export {
  studentService,
  type CreateStudentInput,
  type UpdateStudentInput,
} from "./services/studentService";
export {
  teacherService,
  type CreateTeacherInput,
} from "./services/teacherService";
export { classService } from "./services/classService";
export { attendanceService } from "./services/attendanceService";
export {
  feeService,
  type CreateInvoiceInput,
} from "./services/feeService";
export { libraryService } from "./services/libraryService";
export { eventService } from "./services/eventService";
export {
  portalService,
  type ProcessPaymentInput,
  type ReportAbsenceInput,
} from "./services/portalService";
export { superAdminService } from "./services/superAdminService";
export { dashboardService } from "./services/dashboardService";
export { examService, type ScheduleExamInput } from "./services/examService";
export {
  gradebookService,
  computeGradebookMetrics,
} from "./services/gradebookService";

import { attendanceService } from "./services/attendanceService";
import { classService } from "./services/classService";
import { dashboardService } from "./services/dashboardService";
import { eventService } from "./services/eventService";
import { examService } from "./services/examService";
import { feeService } from "./services/feeService";
import { gradebookService } from "./services/gradebookService";
import { libraryService } from "./services/libraryService";
import { portalService } from "./services/portalService";
import { studentService } from "./services/studentService";
import { superAdminService } from "./services/superAdminService";
import { teacherService } from "./services/teacherService";
import { tenantService } from "./services/tenantService";

/**
 * Unified API facade — UI components should call `api.<domain>.<method>(tenantId, ...)`
 * so migrating to ASP.NET Core only touches `src/lib/api/services/*`.
 */
export const api = {
  tenants: tenantService,
  students: studentService,
  teachers: teacherService,
  classes: classService,
  attendance: attendanceService,
  fees: feeService,
  library: libraryService,
  events: eventService,
  dashboard: dashboardService,
  exams: examService,
  gradebook: gradebookService,
  portal: portalService,
  superAdmin: superAdminService,
} as const;
