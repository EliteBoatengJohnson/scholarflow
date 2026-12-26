import { simulateLatency } from "../client";
import type {
  PortalContextPayload,
  PortalConversation,
  PortalFeeTransaction,
  PortalNewsArticle,
  PortalParentAccount,
  PortalPaymentReceipt,
  PortalWard,
} from "../types";

export interface ReportAbsenceInput {
  date: string;
  reason: "Illness" | "Medical Appointment" | "Family Travel" | "Other";
  note: string;
}

export interface ProcessPaymentInput {
  amount: number;
  paymentMethod: string;
  transactionIdToSettle?: string;
}

const INITIAL_PARENTS: Record<string, PortalParentAccount> = {
  ten_oakridge_01: {
    id: "par_oak_01",
    tenantId: "ten_oakridge_01",
    firstName: "Mariana",
    lastName: "Rodriguez",
    fullName: "Mariana Rodriguez",
    initials: "MR",
    roleLabel: "Parent Account",
    email: "mariana.rodriguez@example.com",
    phone: "+1 (617) 555-0182",
    unreadMessages: 3,
  },
  ten_stmarys_02: {
    id: "par_stm_01",
    tenantId: "ten_stmarys_02",
    firstName: "Claire",
    lastName: "Bennett",
    fullName: "Claire Bennett",
    initials: "CB",
    roleLabel: "Parent Account",
    email: "claire.bennett@example.co.uk",
    phone: "+44 1865 550912",
    unreadMessages: 2,
  },
  ten_accrastem_03: {
    id: "par_acc_01",
    tenantId: "ten_accrastem_03",
    firstName: "Kwesi",
    lastName: "Mensah",
    fullName: "Kwesi Mensah",
    initials: "KM",
    roleLabel: "Parent Account",
    email: "kwesi.mensah@example.gh",
    phone: "+233 24 555 0144",
    unreadMessages: 2,
  },
};

const INITIAL_WARDS: PortalWard[] = [
  /* --------------------------- Oakridge Academy --------------------------- */
  {
    id: "ward_oak_elena",
    studentId: "stu_oak_001",
    tenantId: "ten_oakridge_01",
    firstName: "Elena",
    lastName: "Rodriguez",
    fullName: "Elena Rodriguez",
    initials: "ER",
    gradeSection: "Grade 11-A",
    admissionNumber: "SF-2024-0892",
    gpa: 3.92,
    gpaDeltaLabel: "+0.2 from last term",
    gpaTagline: "Academic Excellence",
    attendanceRate: 98,
    attendanceBadge: "Perfect month!",
    missedDaysLabel: "1 missed day",
    classStanding: "12 / 240",
    classRankBadge: "Top 5%",
    meritPoints: 420,
    scheduleRangeLabel: "May 15 – May 19",
    weeklyProgress: [
      { week: "WEEK 1", math: 60, science: 75 },
      { week: "WEEK 2", math: 65, science: 70 },
      { week: "WEEK 3", math: 85, science: 80 },
      { week: "WEEK 4", math: 95, science: 85 },
    ],
    subjects: [
      {
        id: "sub_elena_math",
        subject: "Mathematics",
        courseTitle: "Advanced Calculus",
        letterGrade: "A+",
        score: 96,
        teacherName: "Prof. Sarah Miller",
        teacherRemark:
          "Excellent logical reasoning. Elena has shown great improvement in advanced calculus modules and mentors lab partners effectively.",
        credits: 4,
        tone: "primary",
        iconKey: "math",
      },
      {
        id: "sub_elena_sci",
        subject: "Physics",
        courseTitle: "Thermodynamics",
        letterGrade: "A",
        score: 94,
        teacherName: "Dr. Linda Chen",
        teacherRemark:
          "Consistent laboratory rigor. Continue deepening error-propagation methodology in upcoming thermodynamics investigations.",
        credits: 4,
        tone: "secondary",
        iconKey: "science",
      },
      {
        id: "sub_elena_eng",
        subject: "English Literature",
        courseTitle: "Modern & Victorian Texts",
        letterGrade: "A-",
        score: 91,
        teacherName: "Mr. James Wilson",
        teacherRemark:
          "Elena brings a clear analytical voice to seminar essays. Her comparative analysis of Victorian narratives was exemplary.",
        credits: 3,
        tone: "tertiary",
        iconKey: "english",
      },
      {
        id: "sub_elena_hist",
        subject: "History",
        courseTitle: "Comparative Civics",
        letterGrade: "A-",
        score: 90,
        teacherName: "Sarah Al-Fayed",
        teacherRemark:
          "Thoughtful primary-source synthesis and active participation during civic policy debates.",
        credits: 3,
        tone: "neutral",
        iconKey: "history",
      },
    ],
    principalRemarks: {
      principalName: "Dr. Richard Sterling",
      principalTitle: "Head of School",
      principalInitials: "RS",
      honorRollBadge: "HONOR ROLL",
      termLabel: "Semester 2 Final GPA",
      generatedDateLabel: "June 15, 2026 • Academic Year 2026/27",
      remarks:
        "Elena continues to be a standout scholar at Oakridge International Academy. Her leadership in the Robotics club and academic consistency are highly commendable. She has successfully balanced extracurricular commitments without compromising academic depth.",
    },
    fees: {
      currency: "USD",
      termTuition: 2450,
      extracurriculars: 320,
      busService: 150,
      totalPending: 2920,
      paidYearlyPercent: 75,
      nextDueDateLabel: "May 25, 2026",
      nextDueTitle: "Spring Term Final Installment",
      dueBadge: "Due in 5 days",
    },
    feeTransactions: [
      {
        id: "tx_oak_01",
        referenceId: "SF-INV-88421",
        title: "Spring Term Tuition & Labs",
        category: "Tuition",
        dateLabel: "May 10, 2026",
        amount: 2450,
        currency: "USD",
        status: "PENDING",
      },
      {
        id: "tx_oak_02",
        referenceId: "SF-INV-88405",
        title: "Science Kit & Robotics Lab",
        category: "Lab & STEM",
        dateLabel: "May 02, 2026",
        amount: 320,
        currency: "USD",
        status: "PENDING",
      },
      {
        id: "tx_oak_03",
        referenceId: "SF-INV-88390",
        title: "Campus Shuttle Bus Service",
        category: "Transport",
        dateLabel: "Apr 28, 2026",
        amount: 150,
        currency: "USD",
        status: "OVERDUE",
      },
      {
        id: "tx_oak_04",
        referenceId: "SF-PAY-87914",
        title: "Winter Term Tuition",
        category: "Tuition",
        dateLabel: "Jan 14, 2026",
        amount: 2450,
        currency: "USD",
        status: "PAID",
        paymentMethod: "Visa ending in 4242",
        breakdown: [
          { label: "Winter Tuition", amount: 2250 },
          { label: "STEM Lab Access", amount: 200 },
        ],
      },
      {
        id: "tx_oak_05",
        referenceId: "SF-PAY-87209",
        title: "Fall Term Tuition",
        category: "Tuition",
        dateLabel: "Sep 05, 2025",
        amount: 2450,
        currency: "USD",
        status: "PAID",
        paymentMethod: "Visa ending in 4242",
      },
      {
        id: "tx_oak_06",
        referenceId: "SF-PAY-86910",
        title: "Library Resource Fee",
        category: "Library",
        dateLabel: "Aug 22, 2025",
        amount: 45,
        currency: "USD",
        status: "PAID",
        paymentMethod: "ACH Bank Transfer",
      },
    ],
    upcomingSchedule: [
      {
        id: "sch_elena_1",
        dayShort: "MON",
        dayNum: "15",
        monthShort: "MAY",
        title: "Advanced Calculus Homework",
        subtitle: "Due by 11:59 PM • Grade 11-A",
        timeLocation: "11:59 PM • Digital Portal",
        tone: "primary",
        iconKey: "assignment",
      },
      {
        id: "sch_elena_2",
        dayShort: "WED",
        dayNum: "17",
        monthShort: "MAY",
        title: "Science Fair Project Phase 2",
        subtitle: "Main Hall • 02:00 PM",
        timeLocation: "2:00 PM • Main Hall",
        tone: "secondary",
        iconKey: "science",
      },
      {
        id: "sch_elena_3",
        dayShort: "FRI",
        dayNum: "19",
        monthShort: "MAY",
        title: "School Musical Auditions",
        subtitle: "Auditorium • 04:30 PM",
        timeLocation: "4:30 PM • Auditorium",
        tone: "tertiary",
        iconKey: "arts",
      },
    ],
    teacherMessages: [
      {
        id: "msg_elena_1",
        teacherName: "Mrs. Clara Jenkins",
        teacherInitials: "CJ",
        subject: "Calculus Project",
        preview:
          "Elena showed exceptional insight during today's discussion on integrals...",
        fullBody:
          "Elena showed exceptional insight during today's discussion on definite integrals and volunteered to walk her lab group through the substitution proofs.",
        timeLabel: "10:42 AM",
        unread: true,
      },
      {
        id: "msg_elena_2",
        teacherName: "Mr. David Wu",
        teacherInitials: "DW",
        subject: "Gym Attire",
        preview:
          "Please remember to pack the outdoor training kit for Wednesday...",
        fullBody:
          "Please remember to pack the outdoor training kit and water bottle for Wednesday's athletics assessment on the north field.",
        timeLabel: "Yesterday",
        unread: false,
      },
      {
        id: "msg_elena_3",
        teacherName: "Ms. Thompson",
        teacherInitials: "MT",
        subject: "Seminar Presentation",
        preview: "Elena did exceptionally well in her presentation today...",
        fullBody:
          "Elena did exceptionally well in her presentation today. Her slides were well-structured and she fielded every Q&A question with confidence.",
        timeLabel: "2h ago",
        unread: true,
      },
    ],
    assignedTeachers: [
      {
        id: "at_elena_1",
        fullName: "Prof. Sarah Miller",
        shortLabel: "Miller (Math)",
        subject: "Advanced Calculus",
        initials: "SM",
        email: "s.miller@oakridge.edu",
        officeHours: "Tue & Thu • 3:30 PM – 4:30 PM",
        accentTone: "primary",
      },
      {
        id: "at_elena_2",
        fullName: "Mr. James Wilson",
        shortLabel: "Wilson (Lit)",
        subject: "Modern Literature",
        initials: "JW",
        email: "j.wilson@oakridge.edu",
        officeHours: "Mon & Wed • 3:15 PM – 4:15 PM",
        accentTone: "secondary",
      },
      {
        id: "at_elena_3",
        fullName: "Dr. Linda Chen",
        shortLabel: "Chen (Sci)",
        subject: "AP Physics",
        initials: "LC",
        email: "l.chen@oakridge.edu",
        officeHours: "Fri • 2:30 PM – 4:00 PM",
        accentTone: "tertiary",
      },
      {
        id: "at_elena_4",
        fullName: "Mrs. Clara Jenkins",
        shortLabel: "Jenkins (Calc)",
        subject: "Calculus Honors Lab",
        initials: "CJ",
        email: "c.jenkins@oakridge.edu",
        officeHours: "Wed • 3:30 PM – 5:00 PM",
        accentTone: "primary",
      },
    ],
    health: {
      allergies: "Peanuts, Dairy",
      bloodGroup: "O Positive",
      medicalNotes:
        "EpiPen on file at Campus Health Center (Cabinet B-12). Cleared for all athletics and field trips.",
    },
    emergencyContacts: [
      {
        id: "ec_elena_1",
        name: "Marco Rodriguez",
        initials: "MR",
        relation: "Father",
        priority: "Primary",
        phone: "+1 (617) 555-0182",
      },
      {
        id: "ec_elena_2",
        name: "Sofia Rodriguez",
        initials: "SR",
        relation: "Mother",
        priority: "Secondary",
        phone: "+1 (617) 555-0189",
      },
    ],
    nextDue: {
      id: "nd_elena_1",
      title: "Physics Lab Report: Kinetic Energy",
      subject: "AP Physics • Thermodynamics & Mechanics",
      dueLabel: "Tomorrow, 09:00 AM",
      teacherName: "Dr. Linda Chen",
      teacherInitials: "LC",
      studentInitials: "ER",
      description:
        "Submit the complete pendulum & inclined-plane energy conservation analysis including error propagation tables and velocity-time plots.",
      deliverables: [
        "Data log CSV exported from motion sensor",
        "2-page analytical discussion with uncertainty bounds",
        "Peer verification sign-off from Lab Partner",
      ],
      reviewed: false,
    },
    recentActivity: [
      {
        id: "act_elena_1",
        title: "Grade posted for Math Quiz",
        subtitle: "Algebra II & Calculus • 92% (A)",
        timeLabel: "2h ago",
        category: "Grades",
        tone: "secondary",
      },
      {
        id: "act_elena_2",
        title: "Attendance marked for today",
        subtitle: "Present • 8:15 AM",
        timeLabel: "5h ago",
        category: "Attendance",
        tone: "primary",
      },
      {
        id: "act_elena_3",
        title: "New message from Mr. Smith",
        subtitle: "Regarding: Physics project",
        timeLabel: "Yesterday",
        category: "Messages",
        tone: "tertiary",
      },
      {
        id: "act_elena_4",
        title: "Library book renewed",
        subtitle: "The Elegant Universe • Due May 28",
        timeLabel: "2d ago",
        category: "Library",
        tone: "primary",
      },
    ],
    syllabusProgress: [
      { subject: "Advanced Calculus", unit: "Unit 5: Integration Techniques", percent: 84 },
      { subject: "AP Physics", unit: "Unit 4: Energy & Thermodynamics", percent: 78 },
      { subject: "Modern Literature", unit: "Unit 3: Post-War Essays", percent: 91 },
    ],
    upcomingExams: [
      { title: "Calculus BC Unit Assessment", date: "May 22 • 09:00 AM", room: "Math Atrium 304" },
      { title: "Physics Practical Lab Exam", date: "May 25 • 11:00 AM", room: "Lab Block 301" },
    ],
    borrowedBooks: [
      { title: "The Elegant Universe", author: "Brian Greene", dueDate: "May 28, 2026" },
      { title: "Calculus Made Easy", author: "Silvanus P. Thompson", dueDate: "Jun 02, 2026" },
    ],
  },
  {
    id: "ward_oak_mateo",
    studentId: "stu_oak_006",
    tenantId: "ten_oakridge_01",
    firstName: "Mateo",
    lastName: "Rodriguez",
    fullName: "Mateo Rodriguez",
    initials: "MR",
    gradeSection: "Grade 8-B",
    admissionNumber: "SF-2024-1140",
    gpa: 3.74,
    gpaDeltaLabel: "+0.15 from last term",
    gpaTagline: "Honors Track",
    attendanceRate: 96,
    attendanceBadge: "Consistent!",
    missedDaysLabel: "2 missed days",
    classStanding: "28 / 210",
    classRankBadge: "Top 14%",
    meritPoints: 365,
    scheduleRangeLabel: "May 15 – May 19",
    weeklyProgress: [
      { week: "WEEK 1", math: 72, science: 68 },
      { week: "WEEK 2", math: 78, science: 74 },
      { week: "WEEK 3", math: 81, science: 86 },
      { week: "WEEK 4", math: 88, science: 90 },
    ],
    subjects: [
      {
        id: "sub_mateo_math",
        subject: "Mathematics",
        courseTitle: "Algebra & Geometry",
        letterGrade: "A-",
        score: 91,
        teacherName: "Dr. Marcus Thorne",
        teacherRemark:
          "Strong spatial intuition in coordinate geometry; shows enthusiasm for Olympiad problem sets.",
        credits: 4,
        tone: "primary",
        iconKey: "math",
      },
      {
        id: "sub_mateo_sci",
        subject: "Science",
        courseTitle: "Earth & Robotics Lab",
        letterGrade: "A",
        score: 93,
        teacherName: "Prof. Elena Rodriguez",
        teacherRemark:
          "Leads sensor debugging smoothly in team labs and writes concise experiment logs.",
        credits: 4,
        tone: "secondary",
        iconKey: "science",
      },
      {
        id: "sub_mateo_eng",
        subject: "English",
        courseTitle: "Creative Writing",
        letterGrade: "B+",
        score: 87,
        teacherName: "Mr. James Wilson",
        teacherRemark:
          "Imaginative storytelling voice. Focusing on revision structure will push essays into the A range.",
        credits: 3,
        tone: "tertiary",
        iconKey: "english",
      },
      {
        id: "sub_mateo_hist",
        subject: "History",
        courseTitle: "Ancient Civilizations",
        letterGrade: "A-",
        score: 90,
        teacherName: "Sarah Al-Fayed",
        teacherRemark:
          "Engaging class contributor with strong visual timelines and map presentations.",
        credits: 3,
        tone: "neutral",
        iconKey: "history",
      },
    ],
    principalRemarks: {
      principalName: "Dr. Richard Sterling",
      principalTitle: "Head of School",
      principalInitials: "RS",
      honorRollBadge: "MERIT SCHOLAR",
      termLabel: "Semester 2 Final GPA",
      generatedDateLabel: "June 15, 2026 • Academic Year 2026/27",
      remarks:
        "Mateo brings energy and curiosity to every middle-school studio. His growth in robotics design and peer collaboration has been a highlight of Grade 8-B this term.",
    },
    fees: {
      currency: "USD",
      termTuition: 980,
      extracurriculars: 160,
      busService: 100,
      totalPending: 1240,
      paidYearlyPercent: 78,
      nextDueDateLabel: "May 25, 2026",
      nextDueTitle: "Term 3 Installment",
      dueBadge: "Due in 5 days",
    },
    feeTransactions: [
      {
        id: "tx_mat_01",
        referenceId: "SF-INV-88430",
        title: "Term 3 Tuition Installment",
        category: "Tuition",
        dateLabel: "May 12, 2026",
        amount: 980,
        currency: "USD",
        status: "PENDING",
      },
      {
        id: "tx_mat_02",
        referenceId: "SF-INV-88412",
        title: "Robotics & Sports Club",
        category: "Extracurriculars",
        dateLabel: "May 04, 2026",
        amount: 160,
        currency: "USD",
        status: "PENDING",
      },
      {
        id: "tx_mat_03",
        referenceId: "SF-INV-88400",
        title: "School Bus Pass",
        category: "Transport",
        dateLabel: "Apr 30, 2026",
        amount: 100,
        currency: "USD",
        status: "PENDING",
      },
      {
        id: "tx_mat_04",
        referenceId: "SF-PAY-87901",
        title: "Term 2 Tuition",
        category: "Tuition",
        dateLabel: "Jan 14, 2026",
        amount: 1100,
        currency: "USD",
        status: "PAID",
        paymentMethod: "Visa ending in 4242",
      },
      {
        id: "tx_mat_05",
        referenceId: "SF-PAY-87188",
        title: "Library Fine",
        category: "Library",
        dateLabel: "Nov 05, 2025",
        amount: 12.5,
        currency: "USD",
        status: "PAID",
        paymentMethod: "Visa ending in 4242",
      },
    ],
    upcomingSchedule: [
      {
        id: "sch_mateo_1",
        dayShort: "TUE",
        dayNum: "16",
        monthShort: "MAY",
        title: "Robotics Rover Demo",
        subtitle: "STEM Workshop • 01:30 PM",
        timeLocation: "1:30 PM • STEM Workshop",
        tone: "primary",
        iconKey: "science",
      },
      {
        id: "sch_mateo_2",
        dayShort: "THU",
        dayNum: "18",
        monthShort: "MAY",
        title: "Parent-Teacher Conference",
        subtitle: "4:30 PM • Zoom Link Sent",
        timeLocation: "4:30 PM • Zoom",
        tone: "secondary",
        iconKey: "meeting",
      },
    ],
    teacherMessages: [
      {
        id: "msg_mateo_1",
        teacherName: "Dr. Marcus Thorne",
        teacherInitials: "MT",
        subject: "Math Olympiad Tryouts",
        preview:
          "Mateo solved the geometry challenge early and is invited to Friday's club...",
        fullBody:
          "Mateo solved the geometry challenge early and is invited to Friday's Junior Math Olympiad session in Room 304.",
        timeLabel: "1:15 PM",
        unread: true,
      },
    ],
    assignedTeachers: [
      {
        id: "at_mateo_1",
        fullName: "Dr. Marcus Thorne",
        shortLabel: "Thorne (Math)",
        subject: "Algebra & Geometry",
        initials: "MT",
        email: "m.thorne@oakridge.edu",
        officeHours: "Mon & Thu • 3:00 PM – 4:00 PM",
        accentTone: "primary",
      },
      {
        id: "at_mateo_2",
        fullName: "Julian Bennett",
        shortLabel: "Bennett (Art)",
        subject: "Studio Design",
        initials: "JB",
        email: "j.bennett@oakridge.edu",
        officeHours: "Tue • 3:30 PM – 4:30 PM",
        accentTone: "secondary",
      },
      {
        id: "at_mateo_3",
        fullName: "Sarah Al-Fayed",
        shortLabel: "Al-Fayed (Hist)",
        subject: "Ancient Civilizations",
        initials: "SA",
        email: "s.alfayed@oakridge.edu",
        officeHours: "Wed • 3:00 PM – 4:00 PM",
        accentTone: "tertiary",
      },
    ],
    health: {
      allergies: "None Reported",
      bloodGroup: "A Positive",
      medicalNotes: "Routine annual physical cleared for Spring Soccer.",
    },
    emergencyContacts: [
      {
        id: "ec_mateo_1",
        name: "Marco Rodriguez",
        initials: "MR",
        relation: "Father",
        priority: "Primary",
        phone: "+1 (617) 555-0182",
      },
      {
        id: "ec_mateo_2",
        name: "Sofia Rodriguez",
        initials: "SR",
        relation: "Mother",
        priority: "Secondary",
        phone: "+1 (617) 555-0189",
      },
    ],
    nextDue: {
      id: "nd_mateo_1",
      title: "Robotics Sensor Calibration Sheet",
      subject: "Middle School Robotics",
      dueLabel: "Thursday, 10:30 AM",
      teacherName: "Dr. Marcus Thorne",
      teacherInitials: "MT",
      studentInitials: "MR",
      description:
        "Document ultrasonic distance thresholds and upload the annotated block diagram for the autonomous rover track.",
      deliverables: [
        "Calibration table (5cm to 100cm)",
        "Short reflection paragraph on sensor drift",
      ],
      reviewed: false,
    },
    recentActivity: [
      {
        id: "act_mateo_1",
        title: "Badge awarded: Robotics Team Lead",
        subtitle: "+25 Merit Points",
        timeLabel: "3h ago",
        category: "Grades",
        tone: "secondary",
      },
      {
        id: "act_mateo_2",
        title: "Attendance marked for today",
        subtitle: "Present • 8:08 AM",
        timeLabel: "5h ago",
        category: "Attendance",
        tone: "primary",
      },
    ],
    syllabusProgress: [
      { subject: "Algebra & Geometry", unit: "Unit 6: Quadratic Functions", percent: 76 },
      { subject: "Earth & Robotics Lab", unit: "Unit 4: Autonomous Navigation", percent: 88 },
    ],
    upcomingExams: [
      { title: "Geometry Mid-Term Quiz", date: "May 24 • 10:00 AM", room: "Room 204" },
    ],
    borrowedBooks: [
      { title: "The Boy Who Harnessed the Wind", author: "William Kamkwamba", dueDate: "May 30, 2026" },
    ],
  },

  /* --------------------------- St. Mary's Prep --------------------------- */
  {
    id: "ward_stm_oliver",
    studentId: "stu_stm_001",
    tenantId: "ten_stmarys_02",
    firstName: "Oliver",
    lastName: "Bennett",
    fullName: "Oliver Bennett",
    initials: "OB",
    gradeSection: "Year 10-A",
    admissionNumber: "SM-2024-0418",
    gpa: 3.88,
    gpaDeltaLabel: "+0.18 from last term",
    gpaTagline: "Scholar Roll",
    attendanceRate: 99,
    attendanceBadge: "Exemplary!",
    missedDaysLabel: "0 missed days",
    classStanding: "6 / 160",
    classRankBadge: "Top 4%",
    meritPoints: 455,
    scheduleRangeLabel: "May 15 – May 19",
    weeklyProgress: [
      { week: "WEEK 1", math: 74, science: 78 },
      { week: "WEEK 2", math: 80, science: 82 },
      { week: "WEEK 3", math: 86, science: 85 },
      { week: "WEEK 4", math: 93, science: 91 },
    ],
    subjects: [
      {
        id: "sub_oliver_math",
        subject: "Mathematics",
        courseTitle: "Further Maths Prep",
        letterGrade: "A+",
        score: 95,
        teacherName: "Arthur Pendelton",
        teacherRemark:
          "Superb algebraic fluency and poised problem solving during weekly Oxbridge tutorials.",
        credits: 4,
        tone: "primary",
        iconKey: "math",
      },
      {
        id: "sub_oliver_sci",
        subject: "Chemistry",
        courseTitle: "Organic Foundations",
        letterGrade: "A",
        score: 92,
        teacherName: "Dr. Hannah Clarke",
        teacherRemark:
          "Produced the cleanest titration curve in Year 10 with meticulous laboratory safety.",
        credits: 4,
        tone: "secondary",
        iconKey: "science",
      },
      {
        id: "sub_oliver_eng",
        subject: "English",
        courseTitle: "Rhetoric & Composition",
        letterGrade: "A-",
        score: 90,
        teacherName: "Beatrice Cole",
        teacherRemark: "Persuasive rhetoric and thoughtful literary citations.",
        credits: 3,
        tone: "tertiary",
        iconKey: "english",
      },
      {
        id: "sub_oliver_hist",
        subject: "History",
        courseTitle: "British Constitutional History",
        letterGrade: "A",
        score: 93,
        teacherName: "Arthur Pendelton",
        teacherRemark: "Outstanding archival essay on parliamentary reforms.",
        credits: 3,
        tone: "neutral",
        iconKey: "history",
      },
    ],
    principalRemarks: {
      principalName: "Dr. Eleanor Vance",
      principalTitle: "Headmistress",
      principalInitials: "EV",
      honorRollBadge: "SCHOLAR ROLL",
      termLabel: "Lent Term Final GPA",
      generatedDateLabel: "June 12, 2026 • Academic Year 2026/27",
      remarks:
        "Oliver exemplifies the spirit of St. Mary's Preparatory School through quiet diligence, sportsmanship on the rowing crew, and top-form scholarship.",
    },
    fees: {
      currency: "GBP",
      termTuition: 1950,
      extracurriculars: 240,
      busService: 110,
      totalPending: 2300,
      paidYearlyPercent: 72,
      nextDueDateLabel: "May 28, 2026",
      nextDueTitle: "Trinity Term Installment",
      dueBadge: "Due in 7 days",
    },
    feeTransactions: [
      {
        id: "tx_stm_01",
        referenceId: "SM-INV-44102",
        title: "Trinity Term Tuition & Rowing",
        category: "Tuition",
        dateLabel: "May 11, 2026",
        amount: 2300,
        currency: "GBP",
        status: "PENDING",
      },
      {
        id: "tx_stm_02",
        referenceId: "SM-PAY-43881",
        title: "Lent Term Tuition",
        category: "Tuition",
        dateLabel: "Jan 10, 2026",
        amount: 2150,
        currency: "GBP",
        status: "PAID",
        paymentMethod: "Direct Debit •••• 1904",
      },
    ],
    upcomingSchedule: [
      {
        id: "sch_oliver_1",
        dayShort: "TUE",
        dayNum: "16",
        monthShort: "MAY",
        title: "Oxbridge Essay Workshop",
        subtitle: "Abbey Library • 03:30 PM",
        timeLocation: "3:30 PM • Abbey Library",
        tone: "primary",
        iconKey: "assignment",
      },
      {
        id: "sch_oliver_2",
        dayShort: "THU",
        dayNum: "18",
        monthShort: "MAY",
        title: "Chemistry Titration Practical",
        subtitle: "Science Wing • 11:00 AM",
        timeLocation: "11:00 AM • Science Wing",
        tone: "secondary",
        iconKey: "science",
      },
    ],
    teacherMessages: [
      {
        id: "msg_oliver_1",
        teacherName: "Dr. Hannah Clarke",
        teacherInitials: "HC",
        subject: "Lab Commendation",
        preview:
          "Oliver produced the cleanest titration curve in Year 10 this week...",
        fullBody:
          "Oliver produced the cleanest titration curve in Year 10 this week and helped mentor two classmates safely through the protocol.",
        timeLabel: "11:20 AM",
        unread: true,
      },
    ],
    assignedTeachers: [
      {
        id: "at_oliver_1",
        fullName: "Dr. Hannah Clarke",
        shortLabel: "Clarke (Chem)",
        subject: "Chemistry",
        initials: "HC",
        email: "h.clarke@stmarysprep.org.uk",
        officeHours: "Tue • 4:00 PM – 5:00 PM",
        accentTone: "primary",
      },
      {
        id: "at_oliver_2",
        fullName: "Beatrice Cole",
        shortLabel: "Cole (Eng)",
        subject: "English Literature",
        initials: "BC",
        email: "b.cole@stmarysprep.org.uk",
        officeHours: "Thu • 3:30 PM – 4:30 PM",
        accentTone: "secondary",
      },
    ],
    health: {
      allergies: "Tree Nuts",
      bloodGroup: "A Negative",
      medicalNotes: "Cleared for rowing and cross-country.",
    },
    emergencyContacts: [
      {
        id: "ec_oliver_1",
        name: "Claire Bennett",
        initials: "CB",
        relation: "Mother",
        priority: "Primary",
        phone: "+44 1865 550912",
      },
      {
        id: "ec_oliver_2",
        name: "Edward Bennett",
        initials: "EB",
        relation: "Father",
        priority: "Secondary",
        phone: "+44 1865 550918",
      },
    ],
    nextDue: {
      id: "nd_oliver_1",
      title: "Organic Synthesis Mechanism Worksheet",
      subject: "GCSE Chemistry Honors",
      dueLabel: "Tomorrow, 09:30 AM",
      teacherName: "Dr. Hannah Clarke",
      teacherInitials: "HC",
      studentInitials: "OB",
      description:
        "Complete the six reaction pathway diagrams and note catalyst conditions.",
      deliverables: ["Annotated pathway diagrams", "Safety notes for Lab 4"],
      reviewed: false,
    },
    recentActivity: [
      {
        id: "act_oliver_1",
        title: "Grade posted for Further Maths",
        subtitle: "95% (A+) • Top of Form",
        timeLabel: "1h ago",
        category: "Grades",
        tone: "secondary",
      },
      {
        id: "act_oliver_2",
        title: "Attendance marked for today",
        subtitle: "Present • 8:25 AM",
        timeLabel: "4h ago",
        category: "Attendance",
        tone: "primary",
      },
    ],
    syllabusProgress: [
      { subject: "Further Maths Prep", unit: "Unit 5: Matrices", percent: 89 },
      { subject: "Chemistry", unit: "Unit 4: Energetics", percent: 82 },
    ],
    upcomingExams: [
      { title: "Lent Term Maths Paper 1", date: "May 26 • 09:00 AM", room: "Great Hall" },
    ],
    borrowedBooks: [
      { title: "A Brief History of Time", author: "Stephen Hawking", dueDate: "Jun 04, 2026" },
    ],
  },

  /* --------------------------- Accra STEM High --------------------------- */
  {
    id: "ward_acc_kofi",
    studentId: "stu_acc_001",
    tenantId: "ten_accrastem_03",
    firstName: "Kofi",
    lastName: "Mensah",
    fullName: "Kofi Mensah",
    initials: "KM",
    gradeSection: "SHS 2 — STEM",
    admissionNumber: "ASH-2024-0311",
    gpa: 3.95,
    gpaDeltaLabel: "+0.22 from last term",
    gpaTagline: "Dean's Honors",
    attendanceRate: 97,
    attendanceBadge: "Great streak!",
    missedDaysLabel: "1 missed day",
    classStanding: "5 / 260",
    classRankBadge: "Top 2%",
    meritPoints: 490,
    scheduleRangeLabel: "May 15 – May 19",
    weeklyProgress: [
      { week: "WEEK 1", math: 80, science: 82 },
      { week: "WEEK 2", math: 84, science: 86 },
      { week: "WEEK 3", math: 90, science: 89 },
      { week: "WEEK 4", math: 96, science: 94 },
    ],
    subjects: [
      {
        id: "sub_kofi_math",
        subject: "Elective Maths",
        courseTitle: "Vectors & Calculus",
        letterGrade: "A+",
        score: 97,
        teacherName: "Ama Osei-Tutu",
        teacherRemark:
          "Led the SHS 2 cohort in differential equations with exceptional precision.",
        credits: 4,
        tone: "primary",
        iconKey: "math",
      },
      {
        id: "sub_kofi_sci",
        subject: "Robotics & CS",
        courseTitle: "Embedded Systems",
        letterGrade: "A+",
        score: 96,
        teacherName: "Kwame Boateng",
        teacherRemark:
          "Architected a low-power LoRa telemetry node ready for national STEM finals.",
        credits: 4,
        tone: "secondary",
        iconKey: "science",
      },
      {
        id: "sub_kofi_eng",
        subject: "English",
        courseTitle: "Technical Communication",
        letterGrade: "A-",
        score: 90,
        teacherName: "Abena Darko",
        teacherRemark: "Clear engineering documentation and compelling slide narratives.",
        credits: 3,
        tone: "tertiary",
        iconKey: "english",
      },
      {
        id: "sub_kofi_hist",
        subject: "Social Studies",
        courseTitle: "African Innovation History",
        letterGrade: "A",
        score: 93,
        teacherName: "Yaw Mensah",
        teacherRemark: "Insightful leadership in group research seminars.",
        credits: 3,
        tone: "neutral",
        iconKey: "history",
      },
    ],
    principalRemarks: {
      principalName: "Dr. Kojo Mensah-Bonsu",
      principalTitle: "Principal",
      principalInitials: "KB",
      honorRollBadge: "DEAN'S LIST",
      termLabel: "Semester 1 Final GPA",
      generatedDateLabel: "June 14, 2026 • Academic Year 2026/27",
      remarks:
        "Kofi sets a high standard for applied innovation at Accra STEM High. We are proud to have him captain our National Robotics delegation.",
    },
    fees: {
      currency: "GHS",
      termTuition: 4200,
      extracurriculars: 450,
      busService: 350,
      totalPending: 5000,
      paidYearlyPercent: 68,
      nextDueDateLabel: "May 30, 2026",
      nextDueTitle: "Semester 2 Installment",
      dueBadge: "Due in 6 days",
    },
    feeTransactions: [
      {
        id: "tx_acc_01",
        referenceId: "AS-INV-20911",
        title: "Semester 2 STEM Tuition & Lab",
        category: "Tuition",
        dateLabel: "May 09, 2026",
        amount: 5000,
        currency: "GHS",
        status: "PENDING",
      },
      {
        id: "tx_acc_02",
        referenceId: "AS-PAY-20410",
        title: "Semester 1 Full Tuition",
        category: "Tuition",
        dateLabel: "Jan 18, 2026",
        amount: 4800,
        currency: "GHS",
        status: "PAID",
        paymentMethod: "MTN Mobile Money",
      },
    ],
    upcomingSchedule: [
      {
        id: "sch_kofi_1",
        dayShort: "WED",
        dayNum: "17",
        monthShort: "MAY",
        title: "National Robotics Qualifier",
        subtitle: "Innovation Lab 3 • 01:00 PM",
        timeLocation: "1:00 PM • Innovation Lab 3",
        tone: "primary",
        iconKey: "science",
      },
    ],
    teacherMessages: [
      {
        id: "msg_kofi_1",
        teacherName: "Ama Osei-Tutu",
        teacherInitials: "AO",
        subject: "Elective Maths Excellence",
        preview: "Kofi led the entire SHS 2 cohort in the calculus mock exam...",
        fullBody:
          "Kofi led the entire SHS 2 cohort in the calculus mock exam and is representing the school in next week's regional STEM bowl.",
        timeLabel: "9:50 AM",
        unread: true,
      },
    ],
    assignedTeachers: [
      {
        id: "at_kofi_1",
        fullName: "Ama Osei-Tutu",
        shortLabel: "Osei-Tutu (Math)",
        subject: "Elective Mathematics",
        initials: "AO",
        email: "a.oseitutu@accrastem.edu.gh",
        officeHours: "Mon & Wed • 3:00 PM – 4:30 PM",
        accentTone: "primary",
      },
    ],
    health: {
      allergies: "None Reported",
      bloodGroup: "O Positive",
      medicalNotes: "Cleared for all laboratory and sports activities.",
    },
    emergencyContacts: [
      {
        id: "ec_kofi_1",
        name: "Kwesi Mensah",
        initials: "KM",
        relation: "Father",
        priority: "Primary",
        phone: "+233 24 555 0144",
      },
    ],
    nextDue: {
      id: "nd_kofi_1",
      title: "Microcontroller Telemetry Prototype",
      subject: "Embedded Systems Studio",
      dueLabel: "Tomorrow, 10:00 AM",
      teacherName: "Ama Osei-Tutu",
      teacherInitials: "AO",
      studentInitials: "KM",
      description:
        "Upload the final firmware sketch and power budget chart for the solar weather station node.",
      deliverables: ["Arduino C++ sketch", "Battery endurance test log"],
      reviewed: false,
    },
    recentActivity: [
      {
        id: "act_kofi_1",
        title: "Grade posted for Elective Maths",
        subtitle: "97% (A+) • Cohort #1",
        timeLabel: "3h ago",
        category: "Grades",
        tone: "secondary",
      },
    ],
    syllabusProgress: [
      { subject: "Elective Mathematics", unit: "Unit 6: Differential Equations", percent: 92 },
      { subject: "Embedded Systems", unit: "Unit 5: LoRa Telemetry", percent: 87 },
    ],
    upcomingExams: [
      { title: "WASSCE Mock — Elective Maths", date: "May 29 • 08:30 AM", room: "Block B Hall" },
    ],
    borrowedBooks: [
      { title: "Clean Code", author: "Robert C. Martin", dueDate: "Jun 05, 2026" },
    ],
  },
];

const INITIAL_CONVERSATIONS: PortalConversation[] = [
  {
    id: "conv_1",
    tenantId: "ten_oakridge_01",
    staffName: "Ms. Thompson",
    staffRole: "MATH TEACHER",
    staffDepartment: "Faculty",
    staffInitials: "MT",
    staffEmail: "r.thompson@oakridge.edu",
    pinned: true,
    online: true,
    unreadCount: 2,
    lastTimestamp: "2h ago",
    subject: "Calculus Honors Seminar & Progress",
    messages: [
      {
        id: "cm_1",
        sender: "staff",
        senderName: "Ms. Thompson",
        body: "Hi Mariana! Wanted to share a quick update — Elena showed remarkable clarity during today's integration seminar and guided two classmates through the proof set.",
        timestamp: "Today, 09:40 AM",
      },
      {
        id: "cm_2",
        sender: "parent",
        senderName: "Mariana Rodriguez",
        body: "That is wonderful to hear! She spent the weekend practicing the extra problem sheets you shared.",
        timestamp: "Today, 10:05 AM",
      },
      {
        id: "cm_3",
        sender: "staff",
        senderName: "Ms. Thompson",
        body: "I've attached the optional enrichment packet for next week's AP review session if she'd like to explore it.",
        timestamp: "Today, 10:42 AM",
        attachmentName: "Calculus_Enrichment_Week5.pdf",
      },
    ],
  },
  {
    id: "conv_2",
    tenantId: "ten_oakridge_01",
    staffName: "Mr. Davies",
    staffRole: "HISTORY DEPARTMENT",
    staffDepartment: "Faculty",
    staffInitials: "MD",
    staffEmail: "a.davies@oakridge.edu",
    pinned: false,
    online: false,
    unreadCount: 1,
    lastTimestamp: "Yesterday",
    subject: "Civic Archive Museum Field Trip",
    messages: [
      {
        id: "cm_4",
        sender: "staff",
        senderName: "Mr. Davies",
        body: "Good afternoon! Just a gentle reminder that the signed permission slip for next Thursday's museum archive excursion is due by Tuesday morning.",
        timestamp: "Yesterday, 03:18 PM",
        attachmentName: "Museum_Permission_Slip.pdf",
      },
    ],
  },
  {
    id: "conv_3",
    tenantId: "ten_oakridge_01",
    staffName: "Admin Office",
    staffRole: "SYSTEM ADMIN",
    staffDepartment: "Admin",
    staffInitials: "AO",
    staffEmail: "office@oakridge.edu",
    pinned: true,
    online: true,
    unreadCount: 0,
    lastTimestamp: "3 days ago",
    subject: "Spring Term Portal & Billing Reminder",
    messages: [
      {
        id: "cm_5",
        sender: "staff",
        senderName: "Admin Office",
        body: "Welcome to the updated ScholarFlow Parent Portal! You can now review live report cards, RSVP for campus events, and download itemized fee receipts from one place.",
        timestamp: "3 days ago",
      },
    ],
  },
  {
    id: "conv_4",
    tenantId: "ten_oakridge_01",
    staffName: "Coach Miller",
    staffRole: "ATHLETICS DIRECTOR",
    staffDepartment: "Athletics",
    staffInitials: "CM",
    staffEmail: "coach.miller@oakridge.edu",
    pinned: true,
    online: true,
    unreadCount: 0,
    lastTimestamp: "May 11",
    subject: "Spring Track & Outdoor Kit",
    messages: [
      {
        id: "cm_6",
        sender: "staff",
        senderName: "Coach Miller",
        body: "Please remind both Elena and Mateo to pack their outdoor training shoes and hydration flasks ahead of Wednesday's inter-house relay trials.",
        timestamp: "May 11, 04:20 PM",
      },
    ],
  },
  {
    id: "conv_5",
    tenantId: "ten_oakridge_01",
    staffName: "Mrs. Gable",
    staffRole: "MUSIC DIRECTOR",
    staffDepartment: "Arts",
    staffInitials: "MG",
    staffEmail: "e.gable@oakridge.edu",
    pinned: false,
    online: false,
    unreadCount: 0,
    lastTimestamp: "May 08",
    subject: "Spring Choir Rehearsal Schedule",
    messages: [
      {
        id: "cm_7",
        sender: "staff",
        senderName: "Mrs. Gable",
        body: "The choir rehearsal schedule for the Spring Showcase is now finalized. Dress rehearsal runs Friday from 3:30 PM to 5:00 PM in the Main Auditorium.",
        timestamp: "May 08, 02:10 PM",
      },
    ],
  },
];

const INITIAL_NEWS: PortalNewsArticle[] = [
  {
    id: "news_1",
    tenantId: "ten_oakridge_01",
    title: "Annual Sports Day Highlights: A Celebration of Grit",
    excerpt:
      "From the opening ceremony to the record-breaking 100m sprint, this year's Sports Day brought houses together in extraordinary spirit.",
    body: [
      "Over 1,200 students, parents, and faculty members gathered on the North Field for our 24th Annual Sports Day. House captains kicked off the morning with an energetic parade before track and field finals got underway.",
      "Highlights included a new school record in the Senior 100m dash (11.08s), an electric mixed-grade 4×400m relay finish, and sportsmanship commendations awarded across every division.",
      "Full photo galleries and house cup standings are available via the Student Athletics Office. Thank you to all parent volunteers who staffed hydration stations and timing desks.",
    ],
    category: "Sports",
    dateLabel: "May 14, 2026",
    author: "Athletics & Student Life Desk",
    readTime: "3 min read",
    featured: true,
    accentTone: "secondary",
  },
  {
    id: "news_2",
    tenantId: "ten_oakridge_01",
    title: "New Library Books Added: Explore the 2026 Collection",
    excerpt:
      "Over 200 new titles across modern fiction, applied sciences, biography, and graphic history have arrived in the Main Curator Library this week.",
    body: [
      "Our campus librarians partnered with department heads and student reading councils to curate more than 200 newly published print and digital editions.",
      "New additions span quantum computing primers, international fiction award winners, architectural monographs, and study guides for upcoming AP and IB examinations.",
      "Students can reserve titles directly through the Library module or visit the Commons Desk Monday through Friday until 5:30 PM.",
    ],
    category: "Library",
    dateLabel: "May 12, 2026",
    author: "Curator Library Team",
    readTime: "2 min read",
    accentTone: "primary",
  },
  {
    id: "news_3",
    tenantId: "ten_oakridge_01",
    title: "Upcoming Holiday Announcement: Mid-Term Break",
    excerpt:
      "The campus will remain closed from May 25th to May 27th for the Spring Mid-Term break. Regular classes and shuttle services resume Thursday morning.",
    body: [
      "Please note that all academic buildings, administrative offices, and campus shuttle routes will observe the Spring Mid-Term break from Monday, May 25 through Wednesday, May 27.",
      "Online learning portals and library digital e-book loans remain available 24/7 during the recess. Athletics clinics resume Thursday at 7:45 AM.",
    ],
    category: "Announcements",
    dateLabel: "May 10, 2026",
    author: "Office of the Registrar",
    readTime: "1 min read",
    important: true,
    accentTone: "secondary",
  },
  {
    id: "news_4",
    tenantId: "ten_oakridge_01",
    title: "Science Fair Results: Innovation at its Peak",
    excerpt:
      "Congratulations to the winners of our 15th Annual Inter-School Science Fair featuring 48 student-built prototypes in clean energy and biotech.",
    body: [
      "Judges from local university engineering departments reviewed 48 student exhibits spanning solar micro-grids, biodegradable water filtration, and assistive robotics.",
      "Three upper-school teams earned direct invitations to next month's Regional STEM Symposium, with honorable mentions across middle-school robotics labs.",
    ],
    category: "Academics",
    dateLabel: "May 08, 2026",
    author: "STEM Faculty Council",
    readTime: "4 min read",
    accentTone: "primary",
  },
  {
    id: "news_5",
    tenantId: "ten_oakridge_01",
    title: "Spring Arts Showcase & Orchestra Evening",
    excerpt:
      "Reserve complimentary family seats for next Friday's visual arts exhibition and chamber orchestra concert in the Main Auditorium.",
    body: [
      "Studio Art seniors will open their gallery installations at 5:30 PM in the Atrium, followed by choral and chamber ensemble performances at 6:30 PM.",
      "Light refreshments will be hosted by the Parent-Teacher Association. Seating is open to all enrolled families.",
    ],
    category: "Community",
    dateLabel: "May 05, 2026",
    author: "Visual & Performing Arts",
    readTime: "2 min read",
    accentTone: "tertiary",
  },
  {
    id: "news_6",
    tenantId: "ten_oakridge_01",
    title: "Parent-Teacher Conference Booking Now Open",
    excerpt:
      "Select 15-minute in-person or Zoom review slots with your child's homeroom and subject faculty ahead of final examinations.",
    body: [
      "Term 2 Parent-Teacher Conferences take place May 18–20. Families may book slots directly through the Calendar module or message subject teachers for alternative times.",
    ],
    category: "Announcements",
    dateLabel: "May 03, 2026",
    author: "Academic Advisory Office",
    readTime: "2 min read",
    accentTone: "primary",
  },
];

// Stateful clones so mutations persist smoothly across portal routes
const wardStore: PortalWard[] = INITIAL_WARDS.map((w) => ({
  ...w,
  feeTransactions: [...w.feeTransactions],
}));
const conversationStore: PortalConversation[] = INITIAL_CONVERSATIONS.map((c) => ({
  ...c,
  messages: [...c.messages],
}));
const newsStore: PortalNewsArticle[] = INITIAL_NEWS.map((n) => ({ ...n }));

function getTenantWards(tenantId: string): PortalWard[] {
  const matched = wardStore.filter((w) => w.tenantId === tenantId);
  if (matched.length > 0) return matched;
  return wardStore.filter((w) => w.tenantId === "ten_oakridge_01");
}

function getTenantParent(tenantId: string): PortalParentAccount {
  return INITIAL_PARENTS[tenantId] ?? INITIAL_PARENTS.ten_oakridge_01;
}

function getTenantConversations(tenantId: string): PortalConversation[] {
  const matched = conversationStore.filter((c) => c.tenantId === tenantId);
  if (matched.length > 0) return matched;
  return conversationStore;
}

function getTenantNews(tenantId: string): PortalNewsArticle[] {
  const matched = newsStore.filter((n) => n.tenantId === tenantId);
  if (matched.length > 0) return matched;
  return newsStore;
}

export const portalService = {
  async getPortalContext(tenantId: string): Promise<PortalContextPayload> {
    await simulateLatency(160);
    return {
      parent: { ...getTenantParent(tenantId) },
      wards: getTenantWards(tenantId).map((w) => ({ ...w })),
      conversations: getTenantConversations(tenantId).map((c) => ({
        ...c,
        messages: [...c.messages],
      })),
      news: getTenantNews(tenantId).map((n) => ({ ...n })),
    };
  },

  async reportAbsence(
    tenantId: string,
    wardId: string,
    input: ReportAbsenceInput
  ): Promise<PortalWard | null> {
    await simulateLatency(200);
    const idx = wardStore.findIndex(
      (w) =>
        w.id === wardId &&
        (w.tenantId === tenantId ||
          !wardStore.some((x) => x.tenantId === tenantId))
    );
    if (idx === -1) return null;

    const existing = wardStore[idx];
    const updated: PortalWard = {
      ...existing,
      recentActivity: [
        {
          id: `act_abs_${Date.now()}`,
          title: `Absence reported (${input.reason})`,
          subtitle: `${input.date} • Pending attendance verification`,
          timeLabel: "Just now",
          category: "Attendance",
          tone: "primary",
        },
        ...existing.recentActivity,
      ],
    };
    wardStore[idx] = updated;
    return { ...updated };
  },

  async payWardFees(
    tenantId: string,
    wardId: string,
    input: ProcessPaymentInput
  ): Promise<{ ward: PortalWard; receipt: PortalPaymentReceipt } | null> {
    await simulateLatency(260);
    const idx = wardStore.findIndex(
      (w) =>
        w.id === wardId &&
        (w.tenantId === tenantId ||
          !wardStore.some((x) => x.tenantId === tenantId))
    );
    if (idx === -1) return null;

    const existing = wardStore[idx];
    const paidAmount = Math.min(existing.fees.totalPending, Math.max(0, input.amount));
    const newBalance = Math.max(
      0,
      Number((existing.fees.totalPending - paidAmount).toFixed(2))
    );
    const refId = `SF-PAY-${Math.floor(90000 + Math.random() * 9999)}`;
    const nowLabel = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
    const timeLabel = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const breakdown: { label: string; amount: number }[] =
      paidAmount >= existing.fees.totalPending
        ? [
            { label: "Term Tuition", amount: existing.fees.termTuition },
            { label: "Extracurriculars", amount: existing.fees.extracurriculars },
            { label: "Bus Service", amount: existing.fees.busService },
          ]
        : [{ label: "Term Account Payment", amount: paidAmount }];

    const newTransaction: PortalFeeTransaction = {
      id: `tx_paid_${Date.now()}`,
      referenceId: refId,
      title: input.transactionIdToSettle
        ? existing.feeTransactions.find((t) => t.id === input.transactionIdToSettle)
            ?.title ?? "Term Fee Payment"
        : paidAmount >= existing.fees.totalPending
        ? "Full Term Fee Settlement"
        : "Partial Term Fee Payment",
      category: "Tuition",
      dateLabel: nowLabel,
      amount: paidAmount,
      currency: existing.fees.currency,
      status: "PAID",
      paymentMethod: input.paymentMethod,
      breakdown,
    };

    const updatedTransactions = existing.feeTransactions.map((tx) => {
      if (input.transactionIdToSettle && tx.id === input.transactionIdToSettle) {
        return { ...tx, status: "PAID" as const, paymentMethod: input.paymentMethod };
      }
      if (newBalance === 0 && tx.status !== "PAID") {
        return { ...tx, status: "PAID" as const, paymentMethod: input.paymentMethod };
      }
      return tx;
    });

    const nextTransactions = input.transactionIdToSettle
      ? updatedTransactions
      : [newTransaction, ...updatedTransactions];

    const updatedWard: PortalWard = {
      ...existing,
      fees: {
        ...existing.fees,
        totalPending: newBalance,
        paidYearlyPercent:
          newBalance === 0
            ? 100
            : Math.min(98, existing.fees.paidYearlyPercent + 15),
        dueBadge: newBalance === 0 ? "Paid in full" : "Partial paid",
      },
      feeTransactions: nextTransactions,
      recentActivity: [
        {
          id: `act_pay_${Date.now()}`,
          title: `Fee payment confirmed (${refId})`,
          subtitle: `${existing.fees.currency} ${paidAmount.toLocaleString()} via ${input.paymentMethod}`,
          timeLabel: "Just now",
          category: "Grades",
          tone: "secondary",
        },
        ...existing.recentActivity,
      ],
    };

    wardStore[idx] = updatedWard;

    const receipt: PortalPaymentReceipt = {
      transactionId: refId,
      dateTimeLabel: `${nowLabel} | ${timeLabel}`,
      paymentMethod: input.paymentMethod,
      amountPaid: paidAmount,
      currency: existing.fees.currency,
      wardName: existing.fullName,
      breakdown,
    };

    return { ward: { ...updatedWard }, receipt };
  },

  async sendQuickReply(
    tenantId: string,
    wardId: string,
    teacherName: string,
    message: string
  ): Promise<PortalWard | null> {
    await simulateLatency(160);
    const idx = wardStore.findIndex(
      (w) =>
        w.id === wardId &&
        (w.tenantId === tenantId ||
          !wardStore.some((x) => x.tenantId === tenantId))
    );
    if (idx === -1) return null;

    const existing = wardStore[idx];
    const parent = getTenantParent(tenantId);
    const updated: PortalWard = {
      ...existing,
      teacherMessages: [
        {
          id: `msg_reply_${Date.now()}`,
          teacherName: `You → ${teacherName}`,
          teacherInitials: parent.initials,
          subject: "Parent Reply",
          preview: message,
          fullBody: message,
          timeLabel: "Just now",
          unread: false,
        },
        ...existing.teacherMessages,
      ],
      recentActivity: [
        {
          id: `act_msg_${Date.now()}`,
          title: `Reply sent to ${teacherName}`,
          subtitle: message.slice(0, 60),
          timeLabel: "Just now",
          category: "Messages",
          tone: "tertiary",
        },
        ...existing.recentActivity,
      ],
    };
    wardStore[idx] = updated;
    return { ...updated };
  },

  async sendConversationMessage(
    tenantId: string,
    conversationId: string,
    body: string,
    attachmentName?: string
  ): Promise<PortalConversation | null> {
    await simulateLatency(150);
    const idx = conversationStore.findIndex((c) => c.id === conversationId);
    if (idx === -1) return null;

    const parent = getTenantParent(tenantId);
    const existing = conversationStore[idx];
    const updated: PortalConversation = {
      ...existing,
      unreadCount: 0,
      lastTimestamp: "Just now",
      messages: [
        ...existing.messages,
        {
          id: `cm_${Date.now()}`,
          sender: "parent",
          senderName: parent.fullName,
          body,
          timestamp: "Just now",
          attachmentName,
        },
      ],
    };
    conversationStore[idx] = updated;
    return { ...updated, messages: [...updated.messages] };
  },

  async startConversation(
    tenantId: string,
    input: {
      staffName: string;
      staffRole: string;
      staffInitials: string;
      staffEmail: string;
      subject: string;
      body: string;
    }
  ): Promise<PortalConversation> {
    await simulateLatency(180);
    const parent = getTenantParent(tenantId);
    const created: PortalConversation = {
      id: `conv_${Date.now()}`,
      tenantId,
      staffName: input.staffName,
      staffRole: input.staffRole.toUpperCase(),
      staffDepartment: "Faculty",
      staffInitials: input.staffInitials,
      staffEmail: input.staffEmail,
      pinned: false,
      online: true,
      unreadCount: 0,
      lastTimestamp: "Just now",
      subject: input.subject,
      messages: [
        {
          id: `cm_${Date.now()}`,
          sender: "parent",
          senderName: parent.fullName,
          body: input.body,
          timestamp: "Just now",
        },
      ],
    };
    conversationStore.unshift(created);
    return { ...created, messages: [...created.messages] };
  },

  async markConversationRead(conversationId: string): Promise<void> {
    const idx = conversationStore.findIndex((c) => c.id === conversationId);
    if (idx !== -1) {
      conversationStore[idx] = { ...conversationStore[idx], unreadCount: 0 };
    }
  },

  async toggleNewsBookmark(articleId: string): Promise<PortalNewsArticle | null> {
    await simulateLatency(100);
    const idx = newsStore.findIndex((n) => n.id === articleId);
    if (idx === -1) return null;
    const updated = { ...newsStore[idx], bookmarked: !newsStore[idx].bookmarked };
    newsStore[idx] = updated;
    return { ...updated };
  },

  async markNextDueReviewed(
    tenantId: string,
    wardId: string
  ): Promise<PortalWard | null> {
    await simulateLatency(140);
    const idx = wardStore.findIndex(
      (w) =>
        w.id === wardId &&
        (w.tenantId === tenantId ||
          !wardStore.some((x) => x.tenantId === tenantId))
    );
    if (idx === -1) return null;

    const existing = wardStore[idx];
    const updated: PortalWard = {
      ...existing,
      nextDue: {
        ...existing.nextDue,
        reviewed: true,
      },
    };
    wardStore[idx] = updated;
    return { ...updated };
  },
};
