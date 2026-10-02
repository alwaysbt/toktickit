# TokTickIT — IT Helpdesk & Service Desk Platform

TokTickIT is an enterprise IT Service Desk and Helpdesk Ticketing system developed for university/campus IT operations (KMUTT CPE 334).

---

## Tech Stack & Architecture

- **Frontend:** React 18, TypeScript, Vite, Zen Green Design System (CSS tokens), Bootstrap 5
- **Backend:** Node.js, Express, TypeScript, Prisma ORM
- **Database:** PostgreSQL (`toktickit-db`)
- **Authentication & Security:** Bcrypt password hashing, JWT HTTP-only cookies, role-based access control (`REQUESTER`, `IT_STAFF`, `ADMINISTRATOR`), mandatory first-login password change
- **Testing:** Vitest, React Testing Library, Supertest, Playwright (E2E)

---

## Seeded Development Accounts

All accounts use the initial development password: `Password123!`

| Role | Email | Name | Permitted Actions |
|---|---|---|---|
| **Administrator** | `alex.thompson@toktickit.com` | Alex Thompson | User management, user creation, account activation, initial password reset |
| **Administrator** | `john.smith@toktickit.com` | John Smith | Secondary Administrator account |
| **IT Staff** | `sarah.johnson@toktickit.com` | Sarah Johnson | Shared queue triage, ticket claiming/reassignment, IT priority, status changes, internal notes |
| **IT Staff** | `michael.brown@toktickit.com` | Michael Brown | IT Staff operations & public comments |
| **Requester** | `emily.davis@toktickit.com` | Emily Davis | Ticket submission, attachment upload/soft-removal, problem resolution intent |
| **Requester** | `jennifer.anderson@toktickit.com` | Jennifer Anderson | Requester ticket operations |
| **Inactive Account** | `kevin.patel@toktickit.com` | Kevin Patel | Inactive account for authentication barrier testing (`isActive: false`) |

---

## Getting Started

### Prerequisites
- Node.js (v18+)
- PostgreSQL 15+ (or Docker: `docker run --name toktickit-db -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:15-alpine`)

### Installation & Setup

1. **Setup Backend:**
   ```bash
   cd server
   npm install
   npx prisma migrate dev
   npx prisma db seed
   npm run dev
   ```
   *Backend listens on `http://localhost:3000`.*

2. **Setup Frontend:**
   ```bash
   cd ../client
   npm install
   npm run dev
   ```
   *Frontend dev server serves on `http://localhost:5173`.*

---

## Running Automated Tests

### 1. Server Tests (Unit & API Integration)
```bash
cd server
npm test
```
*Executes 60 automated tests across 14 test suites covering authentication, authorization, staff queue, ticket operations, comments, notes, and admin user CRUD.*

### 2. Client Tests (Component & UI Validation)
```bash
cd client
npm test
```
*Executes 38 automated tests across 10 component suites covering login validation, password complexity checklist, queue filters, ticket operations, and admin user modals.*

### 3. End-to-End Tests (Playwright)
```bash
npm run test:e2e
```
*Executes 7 multi-step E2E user journey tests (`e2e/lab-03/authentication.spec.ts`, `staff-ticket-flow.spec.ts`, `user-administration.spec.ts`) validating complete end-to-end flows in headless browser.*

---

## Documentation Deliverables

Sprint 3 specifications and engineering evidence are available in [`docs/lab-03/`](./docs/lab-03):
- [Specification (`specification.md`)](./docs/lab-03/specification.md) — 20 Functional Requirements, 19 Business Rules, 25 Acceptance Criteria.
- [REST API Specification (`api-spec.md`)](./docs/lab-03/api-spec.md) — Complete endpoint schemas, error envelopes, and authorization matrix.
- [UI Specification (`ui-spec.md`)](./docs/lab-03/ui-spec.md) — Zen Green color tokens, component layout conventions, and responsive breakpoints.
- [Test Plan & Traceability (`tests.md`)](./docs/lab-03/tests.md) — Full test plan, AC traceability, and passing test execution evidence (105 tests).
- [Peer Review Record (`reviewer.md`)](./docs/lab-03/reviewer.md) — Complete review logs for PRs #32 through #37.
- [AI Use & Reflection (`ai-use.md`)](./docs/lab-03/ai-use.md) — AI prompt logs, reflection on spec-agent and coding-agent workflows.