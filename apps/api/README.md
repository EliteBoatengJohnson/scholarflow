# ScholarFlow API (ASP.NET Core — Reserved)

This directory is reserved for the future **ASP.NET Core** multitenant Web API backend.

## Planned Responsibilities

- **Multitenant Resolution:** Resolve active school tenant via route prefix (`/api/v1/tenants/{tenantSlug}/...`), `X-Tenant-Id` header, or subdomain.
- **Domain Modules:** Align directly with the TypeScript contracts defined in `apps/web/src/lib/api/types.ts`:
  - Tenants & School Configuration (`/tenants`)
  - Students & Admissions (`/students`, bulk CSV import)
  - Faculty & Teachers (`/teachers`)
  - Classes & Curriculum (`/classes`, `/curriculum`)
  - Attendance Tracking & Reports (`/attendance`)
  - Exams, Gradebooks & Assignments (`/exams`, `/grades`, `/assignments`)
  - Finance & Fee Management (`/fees`, `/payments`)
  - Library Management (`/library`)
  - Calendar, Events & Parent Portal Communications (`/events`, `/messages`, `/announcements`)
- **Authentication & RBAC:** Role-scoped JWT auth (`SuperAdmin`, `SchoolAdmin`, `Teacher`, `Parent`, `Student`) isolated per tenant.

## Integration Contract

The Next.js frontend (`apps/web/src/lib/api/`) isolates all data access behind typed async service modules. Once this ASP.NET Core service is implemented, configure `NEXT_PUBLIC_API_BASE_URL` in `apps/web/.env.local` and swap the mock service implementations in `apps/web/src/lib/api/services/` with HTTP client calls without changing UI components.
