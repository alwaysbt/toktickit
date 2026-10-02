# Lab 3 — AI Use and Reflection

**Primary AI Tool:** Google Antigravity (Agentic Coding Assistant)  
**Model:** Gemini 2.5 Pro (Thinking Mode Enabled)  
**Author:** Korapin Manoprasertkoon — 67070503458 — GitHub: @alwaysbt  

---

## 1. Selected Key Prompts & Reflections

| # | Development Task | Actual Prompt Text & Reflection |
|:---:|---|---|
| **1** | **Sprint 3 Engineering Contract (Issue 1)** | **Prompt:** *"Analyze the Lab 3 handout requirements and draft `specification.md`, `ui-spec.md`, `api-spec.md`, and `tests.md` under `docs/lab-03/`. Ensure all 20 Functional Requirements, 19 Business Rules, 25 Acceptance Criteria, and authorization matrices are clearly defined with Zen Green tokens before writing any implementation code."*<br><br>**Reflection:** Using the AI as a specification agent before writing any code was invaluable. It forced us to clarify edge cases early—such as what happens when an administrator attempts to deactivate their own account or the last active admin, and how Public Comments differ structurally and permission-wise from Internal Notes. Having clear Given-When-Then criteria provided a concrete checklist for subsequent TDD steps. |
| **2** | **Data Model Migration & Password Hashing (Issue 2)** | **Prompt:** *"Update Prisma schema to evolve `RequesterUser` into the unified `User` model with `UserRole` enum (`REQUESTER`, `IT_STAFF`, `ADMINISTRATOR`), bcrypt password hashes, and `mustChangePassword` boolean flag. Provide idempotent seed scripts and express routes for `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, and `POST /api/auth/change-password`."*<br><br>**Reflection:** The AI helped migrate the database without data loss, preserving all existing Lab 2 tickets and attachments. It implemented secure password handling using `bcryptjs` (salt rounds = 10) and prevented plaintext passwords from leaking into API responses or log statements. |
| **3** | **Enforcing First-Login Password Change (Issue 2)** | **Prompt:** *"Implement the mandatory password change workflow where users with `mustChangePassword = true` cannot access normal application screens. Add a live password complexity checklist (8+ chars, uppercase, lowercase, number, special char) with real-time green/red indicator bullets and confirm password matching."*<br><br>**Reflection:** The AI constructed a clean, interactive validation experience. It ensured both client-side feedback and server-side authorization middleware rejected any protected resource access until the user successfully established a compliant new password. |
| **4** | **IT Staff Shared Queue & Responsive Layout (Issue 3)** | **Prompt:** *"Implement `GET /api/staff/tickets` supporting keyword search across ticket number, summary, and requester name, with category, priority, status, and assignment filters, sorting, and pagination. Build the Zen Green `StaffTicketQueue` component supporting both a 9-column desktop table and touch-friendly mobile cards."*<br><br>**Reflection:** The AI wrote performant Prisma queries using `where` filtering and pagination clauses. On the frontend, it successfully adhered to the Zen Green color tokens and responsive breakpoints, ensuring that mobile screens ($< 768$px) stacked ticket metadata cleanly into cards without horizontal page scroll. |
| **5** | **Ticket Operations & Status Transition Matrix (Issue 4)** | **Prompt:** *"Implement IT Staff ticket operations on `GET/PATCH /api/staff/tickets/:id`. Enforce valid status transitions (`New` -> `Open` -> `In Progress` -> `Resolved` -> `Closed`, etc.), claim/reassign ownership only to active IT Staff/Admin, and allow updating IT Priority while preserving Requester Requested Priority."*<br><br>**Reflection:** The AI codified the state transition matrix on the backend, returning HTTP 400 Bad Request for illegal skips (such as New directly to Closed). This ensured that backend invariants remained secure regardless of client manipulation. |
| **6** | **Segregating Public Comments & Internal Notes (Issue 4)** | **Prompt:** *"Implement append-only Public Comments and Internal Notes on `POST/GET /api/staff/tickets/:id/comments` and `.../notes`. Internal Notes must only be accessible to IT Staff and Admin. Ensure Requesters requesting internal notes receive HTTP 403 Forbidden without leaking whether notes exist."*<br><br>**Reflection:** The AI cleanly segregated the endpoints and UI presentation. Public comments are visible to all parties with author role badges, whereas internal notes feature a distinct warm amber background (`#FFF8E1`), warning lock icon, and strict server-side authorization guards. |
| **7** | **Administrator User Management & Safety Invariants (Issue 5)** | **Prompt:** *"Create `server/src/routes/admin.ts` and `UserManagement.tsx` for viewing, searching, creating, editing users, and resetting initial passwords. Enforce safety invariants: BR-15 (unique email), BR-16 (no self-deactivation), BR-17 (cannot deactivate or demote last active admin), and BR-19 (forced password change on reset)."*<br><br>**Reflection:** The AI implemented these invariants using Prisma transactions to prevent race conditions. The frontend modal dynamically disables the active status toggle when editing one's own account or when the user is the sole active administrator, accompanied by clear informational tooltips. |
| **8** | **Debugging Test Side-Effects on Dev Database (Issue 5)** | **Prompt:** *"Fix the issue where admin tests in `users-admin.api.test.ts` deactivated other admins to test BR-17, leaving the local development database without active admins and causing login failures in manual testing."*<br><br>**Reflection:** This was an important real-world debugging moment. The AI identified that the automated test suite mutated shared database state without restoring it. We added an `afterAll` hook in the test suite to ensure all baseline admin and staff accounts are restored to their active state, preventing tests from corrupting local manual testing sessions. |
| **9** | **Playwright E2E User Journeys & Evidence Capture (Issue 6)** | **Prompt:** *"Construct Playwright E2E suites under `e2e/lab-03/` covering `authentication.spec.ts`, `staff-ticket-flow.spec.ts`, and `user-administration.spec.ts`. Automate capturing responsive screenshots across desktop, tablet, and mobile viewports into `artifacts/lab-03/screenshots/`."*<br><br>**Reflection:** The AI helped orchestrate multi-step E2E tests validating real user journeys from login to ticket resolution. Automated screenshot capture ensured high-fidelity evidence across all required viewports without manual cropping or distortion. |

---

## 2. My Reflection on AI Agent Use

### Specification-Agent Use
Using AI during the **Spec DD phase** fundamentally changed the development workflow for the better. Instead of jumping straight into coding and discovering architectural inconsistencies midway through the sprint, collaborating with the AI to produce `specification.md`, `api-spec.md`, and `tests.md` forced us to formalize:
- The exact state machine for ticket statuses and permitted transitions.
- The precise authorization boundaries between Requesters, IT Staff, and Administrators.
- The distinction between soft-removal (Lab 2) and account deactivation (Lab 3).
- The exact test cases and Given-When-Then acceptance criteria mapping directly to automated test IDs.

Having this contract approved beforehand allowed both coding and code reviews to proceed with clear criteria and zero ambiguity.

### Coding-Agent Use
Throughout the implementation phases (Issues 2 through 6), the AI coding agent acted as an efficient pair programmer. It excelled at:
- Generating repetitive boilerplate (Prisma queries, TypeScript interfaces, React form state handlers).
- Faithfully implementing the Zen Green design system tokens and responsive utility patterns.
- Writing extensive automated test suites (achieving 98 passing unit/integration tests plus comprehensive E2E tests).

However, **human oversight was essential** in critical areas:
1. **Security & Authorization Verification:** Verifying that the backend strictly enforces permissions rather than relying on frontend conditional rendering (`Hiding a button is not authorization`).
2. **Database Invariants:** Ensuring that business rules like BR-17 (preventing deactivation of the last active administrator) and BR-16 (preventing self-deactivation) were validated at the service layer before persistence.
3. **Test Isolation:** Catching and correcting test suite side-effects where tests modified database records without cleanup, which previously broke manual testing sessions.

In summary, the combination of a disciplined Spec-Driven approach and an AI coding agent enabled rapid, high-quality development with high test coverage, while human review ensured system robustness, security, and strict adherence to course requirements.
