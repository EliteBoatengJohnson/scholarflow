# ScholarFlow — Multitenant School Management System

![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-12-0055FF?style=flat-square&logo=framer&logoColor=white)
![ASP.NET Core Planned](https://img.shields.io/badge/ASP.NET_Core-Planned-512BD4?style=flat-square&logo=dotnet&logoColor=white)

**ScholarFlow** is a modern, multitenant School Management System built in a clean monorepo architecture. Designed around **"The Academic Curator"** visual system (`DESIGN.md`), it pairs an editorial, warm-alabaster Next.js 15 App Router frontend with a strongly typed, tenant-scoped async mock API layer ready to swap seamlessly onto an **ASP.NET Core** backend.

![Homepage](./docs/screenshots/homepage.png)

---

## Key Features

- **True Multitenancy (`TenantProvider`):** Every school operates inside an isolated tenant route (`/[tenant]/...`) with live tenant switching, custom branding, currency, academic year, and per-tenant data scoping.
- **Platform Super Admin Control Center (`/super-admin`):** Multi-region tenant directory, 5-service infrastructure health monitor (`Core API`, `PostgreSQL`, `Redis`, `SMS/Email Gateway`, `Workers`), 4-step **Provision New School** wizard, per-tenant feature flags, quota sliders, live error trace viewer with **Retry Job**, and audited **Support Impersonation** (`Viewing as [School Name] — Exit Impersonation`).
- **Complete School Admin Suite (`/[tenant]/*`):** Executive Dashboard, Student Directory (standard + wide `2xl:` views), Student Profile Detail, Add Student Form, Bulk CSV Import, Teacher Directory, Faculty Performance Reports, Daily Attendance Tracking, Attendance Reports, Curriculum Management, Assignment Tracker, Exam Management, Inline Gradebook, Subject Analytics, Library Management, Financial Overview, School Calendar, Event Notification Template Builder, and live School Settings.
- **Responsive Parent & Student Portal (`/[tenant]/portal/*`):** Dedicated multi-child portal with child/ward switcher, Academic Overview Dashboard, Academic Hub, Semester Report Card (with print/download view), Student Profile, Two-Pane Messaging, School News Feed, and Fee Payment History with live Checkout & Payment Confirmation.
- **Debounced Search Everywhere (`useDebounce` + `<SearchInput />`):** Centralized `300ms` debounced search with subtle spinner and clear button across headers, tables, directories, logs, news, and messaging.
- **Editorial Motion System (`src/components/motion/`):** Reusable Framer Motion wrappers (`PageTransition`, `FadeIn`, `StaggerList`, `SlideOver`) tuned for snappy, zero-jank navigation and drawer physics.
- **API-Ready Mock Service Layer (`src/lib/api/`):** Strongly typed DTOs and stateful async service modules (`tenantService`, `studentService`, `teacherService`, `classService`, `attendanceService`, `examService`, `gradebookService`, `libraryService`, `feeService`, `eventService`, `portalService`, `superAdminService`) designed to match future ASP.NET Core JSON contracts.

### Platform Super Admin Preview

![Platform Super Admin Control Center](./docs/screenshots/super-admin.png)

---

## Monorepo Structure

```text
scholarflow/
├── apps/
│   ├── web/                          # Next.js 15 (App Router) + TypeScript + Tailwind CSS
│   │   └── src/
│   │       ├── app/
│   │       │   ├── page.tsx          # School workspace directory
│   │       │   ├── super-admin/      # Platform Super Admin Console (/super-admin/*)
│   │       │   └── [tenant]/         # Tenant-scoped School Admin & Parent Portal (/[tenant]/*)
│   │       ├── components/           # Shell, UI primitives, motion wrappers, and domain views
│   │       ├── contexts/             # TenantProvider, PortalWardProvider, ImpersonationProvider
│   │       ├── hooks/                # Reusable hooks (useDebounce)
│   │       └── lib/api/              # Typed DTO contracts & stateful async mock services
│   └── api/                          # Reserved for the upcoming ASP.NET Core Web API backend
├── docs/
│   └── screenshots/                  # High-resolution desktop UI screenshots
├── DESIGN.md                         # Authoritative design tokens & component guidelines
├── package.json                      # Root npm workspace scripts
└── .gitignore
```

---

## Local Setup

### Prerequisites

- **Node.js** `20+` (`22+` recommended)
- **npm** `10+`

### Installation & Development

```bash
# 1. Install workspace dependencies from the repository root
npm install

# 2. Start the Next.js development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to browse the workspace directory, or jump directly to:

| Workspace | Route | Description |
| :--- | :--- | :--- |
| **Platform Super Admin** | `/super-admin` | Tenant directory, service health, provisioning, feature flags & impersonation |
| **Oakridge Academy (Admin)** | `/oakridge-academy` | Full School Admin console (USD) |
| **St. Mary's Prep (Admin)** | `/st-marys-prep` | Isolated UK preparatory school tenant (GBP) |
| **Accra STEM High (Admin)** | `/accra-stem-high` | Isolated STEM secondary school tenant (GHS) |
| **Parent & Student Portal** | `/oakridge-academy/portal` | Multi-child family dashboard, report cards, messages, news & fees |

### Verification Commands

```bash
npm run typecheck   # TypeScript strict check (tsc --noEmit)
npm run lint        # ESLint via Next.js
npm run build       # Production Next.js build
```

---

## Backend Roadmap (`apps/api`)

All frontend views read and mutate data exclusively through `apps/web/src/lib/api/` using tenant-scoped service methods (`api.<domain>.<method>(tenantId, ...)`). Implementing the **ASP.NET Core** backend in `apps/api` requires swapping only the service adapters inside `apps/web/src/lib/api/services/` with zero UI component rewrites.
