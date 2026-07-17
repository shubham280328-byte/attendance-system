# Smart Attendance Management System

A full-stack attendance management system for school/college administrators. Manage students, mark daily attendance, track history, and generate reports.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/attendance-app run dev` — run the frontend (port assigned by workflow)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Default Credentials

- **Username:** `admin`
- **Password:** `admin123`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite + Tailwind CSS v4 + wouter + TanStack Query + Recharts
- API: Express 5 + express-session
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- Auth: bcrypt password hashing + express-session
- API codegen: Orval (from OpenAPI spec)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth)
- `lib/db/src/schema/` — DB schema: `admin-users.ts`, `students.ts`, `attendance.ts`
- `artifacts/api-server/src/routes/` — API routes: auth, students, attendance, dashboard, reports, meta
- `artifacts/attendance-app/src/pages/` — Frontend pages

## Architecture decisions

- Session-based auth (express-session) — keeps it simple for a single-admin system
- Attendance upsert: ON CONFLICT (student_id, date) — prevents duplicates, allows updates
- Attendance status: present | absent | late | leave
- Reports are generated on-the-fly from the attendance table; CSV exported server-side
- Dashboard stats query per-day trend for 7 days; each day queries are separate (simple, readable)

## Product

- **Login** — secure admin login with bcrypt hashing
- **Dashboard** — total students, today's attendance counts, 7-day trend chart, department breakdown, recent activity
- **Students** — full CRUD with search/filter by department/semester/section; detail view shows attendance stats
- **Attendance** — select class + date → mark each student present/absent/late/leave; upserts on re-submission
- **Attendance History** — filterable table by department, semester, section, date range, status
- **Reports** — daily/weekly/monthly/semester/yearly reports with CSV export

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- bcrypt must be in `onlyBuiltDependencies` in `pnpm-workspace.yaml` (already added)
- The `/attendance/class-session` route must be registered BEFORE `/attendance/:id` in Express
- Sessions use MemoryStore in development (data lost on restart) — upgrade for production
- `SESSION_SECRET` env var must be set (available in workspace secrets)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
