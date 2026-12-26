/**
 * Core Domain Contracts for ScholarFlow Multitenant School Management System.
 *
 * These DTO interfaces are intentionally designed to mirror the upcoming
 * ASP.NET Core Web API JSON contracts so swapping the mock services in
 * `src/lib/api/services/*` requires zero UI component refactors.
 */

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  motto: string;
  logoUrl?: string;
  logoInitials: string;
  accentColor: string;
  academicYear: string;
  currentTerm: string;
  currency: string;
  timezone: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  totalStudents: number;
  totalTeachers: number;
  activeClasses: number;
  attendanceRate: number;
}

export type StudentStatus = "ACTIVE" | "ON_LEAVE" | "GRADUATED" | "SUSPENDED";

export interface StudentSubjectGrade {
  subject: string;
  teacherName: string;
  letterGrade: string;
  score: number;
  tone: "primary" | "secondary";
}

export interface StudentTermGpa {
  term: string;
  gpa: number;
}

export interface StudentObservation {
  id: string;
  category: "ACADEMIC EXCELLENCE" | "LEADERSHIP" | "CONDUCT" | "ADVISORY";
  note: string;
  author: string;
  date: string;
  tone: "primary" | "secondary";
}

export interface StudentTimelineEvent {
  id: string;
  title: string;
  description: string;
  timestampLabel: string;
  tone: "primary" | "secondary" | "success";
}

export interface StudentAbsenceNote {
  id: string;
  type: "Late Arrival" | "Unexcused" | "Excused Absence";
  dateLabel: string;
  reason?: string;
}

export interface Student {
  id: string;
  tenantId: string;
  admissionNumber: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  gradeLevel: string;
  section: string;
  classId: string;
  className: string;
  stream: "STEM" | "Humanities" | "Business" | "Arts" | "General";
  status: StudentStatus;
  gender: "Male" | "Female" | "Other";
  dateOfBirth: string;
  bloodGroup?: string;
  allergies?: string[];
  guardianName: string;
  guardianRelation?: string;
  guardianPhone: string;
  guardianEmail: string;
  emergencyContact?: string;
  attendanceRate: number;
  gpa: number;
  avatarUrl?: string;
  enrolledAt: string;
  subjects?: StudentSubjectGrade[];
  termGpaHistory?: StudentTermGpa[];
  observations?: StudentObservation[];
  recentLogs?: StudentTimelineEvent[];
  recentAttendanceEvents?: StudentAbsenceNote[];
}

export type TeacherStatus = "ACTIVE" | "ON_LEAVE" | "SABBATICAL";

export type FacultyPerformanceTier =
  | "TOP_PERFORMER"
  | "STABLE"
  | "ACTION_NEEDED";

export interface Teacher {
  id: string;
  tenantId: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  roleTitle: string;
  email: string;
  phone: string;
  department: string;
  subjects: string[];
  assignedClassIds: string[];
  scheduleSummary: string;
  officeLocation?: string;
  bio?: string;
  status: TeacherStatus;
  performanceScore: number;
  rating: number;
  passRate: number;
  pdCompletion: number;
  performanceTier: FacultyPerformanceTier;
  yearsOfExperience: number;
  avatarUrl?: string;
  joinedAt: string;
}

export interface FacultyPdModule {
  id: string;
  title: string;
  subtitle: string;
  completionRate: number;
  tone: "primary" | "secondary" | "tertiary";
}

export interface FacultyPerformanceReport {
  tenantId: string;
  term: string;
  department: string;
  totalFaculty: number;
  facultyDeltaLabel: string;
  avgFeedback: number;
  successRate: number;
  pdCompletion: number;
  pdTarget: number;
  feedbackBreakdown: {
    positive: number;
    neutral: number;
    critical: number;
  };
  pdModules: FacultyPdModule[];
  rankings: Teacher[];
}

export interface SchoolClass {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  gradeLevel: string;
  section: string;
  homeroomTeacherId: string;
  homeroomTeacherName: string;
  roomNumber: string;
  capacity: number;
  enrolledCount: number;
  scheduleSummary: string;
  academicYear: string;
}

export type SyllabusStatus = "COMPLETED" | "IN_PROGRESS" | "REVIEW_PENDING";
export type CurriculumUnitStatus = "COMPLETED" | "IN_PROGRESS" | "PLANNED";

export interface CurriculumUnit {
  id: string;
  title: string;
  weeks: string;
  hoursAllocated: number;
  objectives: string;
  status: CurriculumUnitStatus;
}

export interface CurriculumSubject {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  department: string;
  gradeLevel: string;
  syllabusStatus: SyllabusStatus;
  assignedHodName: string;
  assignedHodInitials: string;
  alignmentScore: number;
  units: CurriculumUnit[];
}

export interface CurriculumReviewItem {
  id: string;
  day: string;
  month: string;
  title: string;
  subtitle: string;
  urgent?: boolean;
}

export type AssignmentStatus = "PENDING" | "SUBMITTED" | "GRADED";

export interface AssignmentSubmission {
  id: string;
  studentId: string;
  studentName: string;
  submittedAt: string;
  status: AssignmentStatus;
  score?: number;
  maxScore: number;
  feedback?: string;
}

export interface Assignment {
  id: string;
  tenantId: string;
  code: string;
  title: string;
  subject: string;
  gradeLevel: string;
  className: string;
  dueDate: string;
  status: AssignmentStatus;
  submittedCount: number;
  totalStudents: number;
  gradedCount: number;
  gradedBy: string;
  avgScore?: number;
  accentTone: "primary" | "secondary" | "tertiary";
  submissions: AssignmentSubmission[];
}

export interface AssignmentAnalytics {
  weeklySubmissions: { day: string; count: number }[];
  topClasses: {
    code: string;
    name: string;
    completionRate: number;
    trend: "up" | "flat" | "down";
  }[];
}

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

export interface AttendanceRecord {
  id: string;
  tenantId: string;
  studentId: string;
  studentName: string;
  admissionNumber?: string;
  rollNumber?: string;
  gender?: "Male" | "Female" | "Other";
  classId: string;
  className: string;
  classCode?: string;
  date: string;
  status: AttendanceStatus;
  remarks?: string;
  recordedBy: string;
}

export interface MonthlyAttendanceComparison {
  month: string;
  thisYear: number;
  lastYear: number;
}

export type AttendanceStanding =
  | "EXCEPTIONAL"
  | "ON_TRACK"
  | "IMPROVING"
  | "AT_RISK";

export interface StudentAttendanceBreakdown {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  gradeLevel: string;
  classId: string;
  className: string;
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  rate: number;
  standing: AttendanceStanding;
  guardianName: string;
  guardianEmail: string;
}

export interface AttendanceReportData {
  tenantId: string;
  dateRange: string;
  classId: string;
  overallRate: number;
  rateDeltaLabel: string;
  totalAbsences: number;
  lateArrivals: number;
  mostAbsentGrade: string;
  monthlyComparison: MonthlyAttendanceComparison[];
  studentBreakdown: StudentAttendanceBreakdown[];
}

export interface MonthlyAttendancePoint {
  month: string;
  rate: number;
  presentCount: number;
  absentCount: number;
}

export interface DailyAttendancePoint {
  day: string;
  rate: number;
  presentCount: number;
  absentCount: number;
}

export interface GlobalSearchResults {
  students: Student[];
  teachers: Teacher[];
  classes: SchoolClass[];
}

export interface AttendanceSummary {
  tenantId: string;
  date: string;
  overallRate: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  monthlyTrend: MonthlyAttendancePoint[];
}

export type FeeInvoiceStatus = "PAID" | "PARTIAL" | "PENDING" | "OVERDUE";

export interface FeeInvoice {
  id: string;
  tenantId: string;
  invoiceNumber: string;
  studentId: string;
  studentName: string;
  gradeLevel: string;
  category: "Tuition" | "Lab & STEM" | "Library" | "Transport" | "Exam Fee";
  term: string;
  amountDue: number;
  amountPaid: number;
  balance: number;
  currency: string;
  dueDate: string;
  paidAt?: string;
  status: FeeInvoiceStatus;
}

export interface FeeSummary {
  tenantId: string;
  currency: string;
  totalBilled: number;
  totalCollected: number;
  totalOutstanding: number;
  collectionRate: number;
  overdueCount: number;
}

export interface Exam {
  id: string;
  tenantId: string;
  title: string;
  subject: string;
  gradeLevel: string;
  section?: string;
  term: string;
  examDate: string;
  startTime: string;
  durationMinutes: number;
  room: string;
  invigilatorName?: string;
  invigilatorInitials?: string;
  category?: "MIDTERM" | "FINAL" | "UNIT_TEST";
  participantCount?: number;
  status: "SCHEDULED" | "IN_PROGRESS" | "GRADING" | "PUBLISHED";
  averageScore?: number;
}

export interface ExamGradeDistributionItem {
  grade: "A" | "B" | "C" | "D" | "F";
  count: number;
  percentage: number;
}

export type GradebookStanding = "EXCELLENT" | "PASSING" | "AT_RISK";

export interface GradebookScores {
  mathematics: number;
  english: number;
  science: number;
  history: number;
}

export interface GradebookEntry {
  id: string;
  tenantId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  classId: string;
  className: string;
  term: string;
  scores: GradebookScores;
  average: number;
  gpa: number;
  status: GradebookStanding;
}

export interface SubjectAnalyticsData {
  tenantId: string;
  subject: string;
  term: string;
  averageScore: number;
  averageDelta: string;
  passRate: number;
  passThreshold: number;
  topGrade: string;
  topGradeAvg: number;
  topGradeStudents: number;
  atRiskCount: number;
  gradeWiseScores: {
    grade: string;
    subjectAvg: number;
    schoolAvg: number;
  }[];
  historicalTrend: {
    year: string;
    score: number;
  }[];
  growthInsight: string;
  teacherImpact: {
    teacherName: string;
    initials: string;
    students: number;
    avgScore: number;
    stars: number;
  }[];
  learningGaps: {
    id: string;
    topic: string;
    severity: "CRITICALLY_LOW" | "MODERATE";
    detail: string;
    actions?: string[];
  }[];
}

export interface LibraryBook {
  id: string;
  tenantId: string;
  isbn: string;
  title: string;
  author: string;
  category: string;
  totalCopies: number;
  availableCopies: number;
  shelfLocation: string;
  status: "AVAILABLE" | "LOW_STOCK" | "CHECKED_OUT";
  borrowerName?: string;
  dueDate?: string;
  isNewArrival?: boolean;
}

export interface LibraryOverdueAlert {
  id: string;
  tenantId: string;
  studentName: string;
  bookTitle: string;
  daysLate: number;
  reminded?: boolean;
}

export interface FinanceMonthlyPoint {
  month: string;
  revenue: number;
  expenses: number;
}

export interface FinanceOverviewData {
  tenantId: string;
  currency: string;
  totalRevenue: number;
  revenueDeltaLabel: string;
  totalExpenses: number;
  expensesDeltaLabel: string;
  outstandingFees: number;
  pendingStudentsCount: number;
  netProfit: number;
  annualTargetPct: number;
  collectionRate: number;
  receivedAmount: number;
  pendingAmount: number;
  overdueCount: number;
  monthlyTrend: FinanceMonthlyPoint[];
}

export interface SchoolEvent {
  id: string;
  tenantId: string;
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  audience?: string;
  category: "Academic" | "Extracurricular" | "Holiday" | "Admin" | "Faculty" | "Finance" | "Sports";
  isHighlight?: boolean;
}

export interface NotificationTemplate {
  id: string;
  tenantId: string;
  title: string;
  eventDateTime: string;
  location: string;
  body: string;
  headerImageUrl?: string;
  audiences: string[];
  channels: {
    email: boolean;
    sms: boolean;
    push: boolean;
  };
  updatedAt: string;
}

export interface ActivityItem {
  id: string;
  tenantId: string;
  title: string;
  subtitle: string;
  timestampLabel: string;
  type: "ADMISSION" | "FACULTY" | "FINANCE" | "SYSTEM";
  severity?: "INFO" | "UPCOMING" | "CRITICAL";
  actionLabel?: string;
}

export interface CourseDistribution {
  label: string;
  percentage: number;
  tone: "primary" | "secondary" | "neutral";
}

export interface DashboardMetrics {
  tenantId: string;
  totalStudents: number;
  studentGrowthDelta: string;
  totalTeachers: number;
  teacherStatusLabel: string;
  activeClasses: number;
  classDeltaLabel: string;
  attendanceRate: number;
  attendanceDeltaLabel: string;
  courseDistribution: CourseDistribution[];
  activeCoursePercent: number;
  monthlyAttendance: MonthlyAttendancePoint[];
  dailyAttendance: DailyAttendancePoint[];
  recentActivity: ActivityItem[];
  upcomingEvents: SchoolEvent[];
}

export interface ListQueryParams {
  search?: string;
  status?: string;
  gradeLevel?: string;
  classId?: string;
  department?: string;
  sortBy?: "fullName" | "admissionNumber" | "gradeLevel" | "status" | "gpa" | "attendanceRate";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/* -------------------------------------------------------------------------- */
/*  Parent & Student Portal Contracts (#21–#24)                               */
/* -------------------------------------------------------------------------- */

export interface PortalParentAccount {
  id: string;
  tenantId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  initials: string;
  roleLabel: string;
  email: string;
  phone: string;
  unreadMessages: number;
}

export interface PortalWeeklyProgressPoint {
  week: string;
  math: number;
  science: number;
}

export interface PortalSubjectSnapshot {
  id: string;
  subject: string;
  courseTitle: string;
  letterGrade: string;
  score: number;
  teacherName: string;
  teacherRemark?: string;
  credits?: number;
  tone: "primary" | "secondary" | "tertiary" | "neutral";
  iconKey: "math" | "science" | "english" | "history";
}

export interface PortalPrincipalRemarks {
  principalName: string;
  principalTitle: string;
  principalInitials: string;
  honorRollBadge: string;
  termLabel: string;
  generatedDateLabel: string;
  remarks: string;
}

export interface PortalChatMessage {
  id: string;
  sender: "staff" | "parent";
  senderName: string;
  body: string;
  timestamp: string;
  attachmentName?: string;
}

export interface PortalConversation {
  id: string;
  tenantId: string;
  wardId?: string;
  staffName: string;
  staffRole: string;
  staffDepartment: "Faculty" | "Admin" | "Athletics" | "Arts";
  staffInitials: string;
  staffEmail: string;
  pinned: boolean;
  online: boolean;
  unreadCount: number;
  lastTimestamp: string;
  subject: string;
  messages: PortalChatMessage[];
}

export type PortalNewsCategory =
  | "Academics"
  | "Sports"
  | "Announcements"
  | "Library"
  | "Community";

export interface PortalNewsArticle {
  id: string;
  tenantId: string;
  title: string;
  excerpt: string;
  body: string[];
  category: PortalNewsCategory;
  dateLabel: string;
  author: string;
  readTime: string;
  featured?: boolean;
  important?: boolean;
  accentTone: "primary" | "secondary" | "tertiary";
  bookmarked?: boolean;
}

export type PortalTransactionStatus = "PAID" | "PENDING" | "OVERDUE";

export interface PortalFeeTransaction {
  id: string;
  referenceId: string;
  title: string;
  category: "Tuition" | "Lab & STEM" | "Library" | "Transport" | "Extracurriculars";
  dateLabel: string;
  amount: number;
  currency: string;
  status: PortalTransactionStatus;
  paymentMethod?: string;
  breakdown?: { label: string; amount: number }[];
}

export interface PortalPaymentReceipt {
  transactionId: string;
  dateTimeLabel: string;
  paymentMethod: string;
  amountPaid: number;
  currency: string;
  wardName: string;
  breakdown: { label: string; amount: number }[];
}

export interface PortalScheduleItem {
  id: string;
  dayShort: string;
  dayNum: string;
  monthShort: string;
  title: string;
  subtitle: string;
  timeLocation: string;
  tone: "primary" | "secondary" | "tertiary";
  iconKey: "assignment" | "science" | "arts" | "meeting";
}

export interface PortalTeacherMessage {
  id: string;
  teacherName: string;
  teacherInitials: string;
  subject: string;
  preview: string;
  fullBody: string;
  timeLabel: string;
  unread: boolean;
}

export interface PortalAssignedTeacher {
  id: string;
  fullName: string;
  shortLabel: string;
  subject: string;
  initials: string;
  email: string;
  officeHours: string;
  accentTone: "primary" | "secondary" | "tertiary";
}

export interface PortalEmergencyContact {
  id: string;
  name: string;
  initials: string;
  relation: string;
  priority: "Primary" | "Secondary";
  phone: string;
}

export interface PortalRecentActivity {
  id: string;
  title: string;
  subtitle: string;
  timeLabel: string;
  category: "Grades" | "Attendance" | "Messages" | "Homework" | "Exams" | "Library";
  tone: "primary" | "secondary" | "tertiary";
}

export interface PortalNextDueAssignment {
  id: string;
  title: string;
  subject: string;
  dueLabel: string;
  teacherName: string;
  teacherInitials: string;
  studentInitials: string;
  description: string;
  deliverables: string[];
  reviewed: boolean;
}

export interface PortalFeeBreakdown {
  currency: string;
  termTuition: number;
  extracurriculars: number;
  busService: number;
  totalPending: number;
  paidYearlyPercent: number;
  nextDueDateLabel: string;
  nextDueTitle: string;
  dueBadge: string;
}

export interface PortalWard {
  id: string;
  studentId: string;
  tenantId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  initials: string;
  gradeSection: string;
  admissionNumber: string;
  gpa: number;
  gpaDeltaLabel: string;
  gpaTagline: string;
  attendanceRate: number;
  attendanceBadge: string;
  missedDaysLabel: string;
  classStanding: string;
  classRankBadge: string;
  meritPoints: number;
  scheduleRangeLabel: string;
  weeklyProgress: PortalWeeklyProgressPoint[];
  subjects: PortalSubjectSnapshot[];
  principalRemarks: PortalPrincipalRemarks;
  fees: PortalFeeBreakdown;
  feeTransactions: PortalFeeTransaction[];
  upcomingSchedule: PortalScheduleItem[];
  teacherMessages: PortalTeacherMessage[];
  assignedTeachers: PortalAssignedTeacher[];
  health: {
    allergies: string;
    bloodGroup: string;
    medicalNotes: string;
  };
  emergencyContacts: PortalEmergencyContact[];
  nextDue: PortalNextDueAssignment;
  recentActivity: PortalRecentActivity[];
  syllabusProgress: { subject: string; unit: string; percent: number }[];
  upcomingExams: { title: string; date: string; room: string }[];
  borrowedBooks: { title: string; author: string; dueDate: string }[];
}

export interface PortalContextPayload {
  parent: PortalParentAccount;
  wards: PortalWard[];
  conversations: PortalConversation[];
  news: PortalNewsArticle[];
}

/* -------------------------------------------------------------------------- */
/*  Platform Super Admin Contracts (/super-admin)                             */
/* -------------------------------------------------------------------------- */

export type TenantPlan = "Starter" | "Growth" | "Enterprise";

export type TenantHealthStatus =
  | "ACTIVE"
  | "TRIAL"
  | "DEGRADED"
  | "SUSPENDED";

export interface TenantModuleFlags {
  finance: boolean;
  library: boolean;
  parentPortal: boolean;
  sms: boolean;
  attendance: boolean;
}

export interface TenantQuotas {
  studentSeatLimit: number;
  storageLimitGb: number;
  storageUsedGb: number;
  smsMonthlyLimit: number;
  smsUsedThisMonth: number;
}

export interface SuperAdminTenantRecord {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  logoInitials: string;
  accentColor: string;
  customDomain: string;
  plan: TenantPlan;
  status: TenantHealthStatus;
  region: string;
  institutionType: string;
  registrarEmail: string;
  adminName: string;
  adminEmail: string;
  studentsCount: number;
  teachersCount: number;
  quotas: TenantQuotas;
  modules: TenantModuleFlags;
  uptimePct: number;
  createdAt: string;
  lastUpdatedBy: string;
  lastUpdatedAt: string;
  openErrorCount: number;
}

export interface PlatformServiceMetric {
  id: string;
  name: string;
  status: "HEALTHY" | "DEGRADED" | "OUTAGE";
  uptimePct: string;
  latencyLabel: string;
  detail: string;
}

export type PlatformLogSeverity = "ERROR" | "WARN" | "INFO";

export interface PlatformLogEntry {
  id: string;
  traceId: string;
  jobId: string;
  tenantId: string;
  tenantName: string;
  timestamp: string;
  statusCode: number;
  severity: PlatformLogSeverity;
  service:
    | "Core API"
    | "PostgreSQL"
    | "Redis"
    | "SMS/Email Gateway"
    | "Workers";
  message: string;
  payloadJson: string;
  stackTrace: string;
  status: "OPEN" | "RETRIED" | "IGNORED";
}

export interface PlatformAlert {
  id: string;
  tenantId: string;
  tenantName: string;
  title: string;
  subtitle: string;
  severity: "CRITICAL" | "WARNING" | "INFO";
  timestampLabel: string;
}

export interface ProvisionSchoolInput {
  name: string;
  slug: string;
  institutionType: string;
  region: string;
  registrarEmail: string;
  academicYear: string;
  currency: string;
  plan: TenantPlan;
  studentSeatLimit: number;
  storageLimitGb: number;
  smsMonthlyLimit: number;
  modules: TenantModuleFlags;
  adminName: string;
  adminEmail: string;
}

export interface SuperAdminOverviewPayload {
  kpis: {
    totalTenants: number;
    tenantsDeltaLabel: string;
    activeHealthy: number;
    platformUptime: string;
    trialingCount: number;
    avgTrialDaysLeft: number;
    attentionNeeded: number;
    attentionSummary: string;
  };
  services: PlatformServiceMetric[];
  alerts: PlatformAlert[];
  tenants: SuperAdminTenantRecord[];
}
