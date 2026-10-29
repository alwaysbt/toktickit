# Lab 4 Sprint Engineering Specification
**Project:** TokTickIT Enterprise IT Helpdesk Service Desk  
**Sprint:** Lab 4 — Actions Taken, Dashboards, Ticket Workflow & Final Regression  
**Status:** Approved Engineering Contract (Pre-Implementation Baseline)

---

## 1. Sprint Goal
Complete the core TokTickIT service-desk lifecycle by implementing a structured parent-child Actions Taken work-tracking system for IT Staff, formalizing server-enforced ticket status transitions with optimistic concurrency protection, introducing authoritative role-appropriate operational dashboards for Requesters, IT Staff, and Administrators, and hardening the entire full-stack application across Labs 1 through 4 under the Zen Green design system.

---

## 2. Stakeholder Request Interpretation
The IT Service Desk organization has established communication channels between Requesters and IT Staff (via Public Comments and Internal Notes from Lab 3), but requires a reliable, accountable mechanism to track concrete technical work done on tickets:
1. **Actions Taken Tracking:** Under each ticket, IT Staff must be able to record granular actions. Each action must record the Action Date/Time, Action Description, Outcome/Result, Performed By (automatically bound to the authenticated user), Follow-Up Required toggle, Follow-Up Note (mandatory when follow-up is indicated), and Attachment Notes (referencing screenshots, log files, or diagnostic artifacts).
2. **Collaborative IT Work:** A ticket has one primary Ticket Owner coordinating the issue, but multiple different IT Staff members can perform actions and log them in Actions Taken.
3. **Formal Resolution Gate:** Requesters may indicate that their issue appears resolved (`requesterResolved = true`), but this indicator is strictly advisory. IT Staff or Administrators must formally inspect the work, verify resolution, and update the ticket status to `Resolved`.
4. **Operational Dashboards:** Both Requesters and IT Staff need concise, role-tailored dashboards that summarize operational state (open counts, waiting items, recent updates) with interactive drill-down links to detailed queues, without duplicating entire collections.
5. **Architectural Continuity & Hardening:** All previous authentication, authorization, ticket creation, attachments, public comments, internal notes, and user administration must remain fully functional with zero regressions, zero horizontal scrolling on mobile, and resilient error handling.

---

## 3. Scope

### 3.1. Included Scope
- **Parent-Child Actions Taken Engine:**
  - Relational PostgreSQL data model (`ActionTaken`) linked to `Ticket` and `User`.
  - Secure REST endpoints (`POST`, `GET`, `PUT /api/tickets/:id/actions-taken`).
  - Automatic actor association derived strictly from authenticated session (`req.user.id`).
  - Validation: mandatory description ($\ge 5$ chars), mandatory result ($\ge 3$ chars), conditional follow-up note ($\ge 3$ chars if `followUpRequired = true`).
  - Role restrictions: Requesters can only view Actions Taken on their owned tickets (read-only). Only IT Staff and Administrators can create or modify Actions Taken.
- **Ticket Workflow, Resolution Gate & Concurrency Protection:**
  - Strict server-enforced status transition matrix across `New`, `Open`, `In Progress`, `Waiting for Requester`, `Resolved`, `Closed`, `Reopened`, and `Cancelled`.
  - Resolution Gate: Requester advisory flag cannot bypass IT Staff formal status change.
  - Stale-update / optimistic concurrency control: verification of ticket modification timestamp/version returning `409 Conflict` on concurrent collisions.
- **Role-Appropriate Operational Dashboards:**
  - Backend aggregations returning concise authoritative metric counters and recent activity.
  - **Requester Dashboard:** Open tickets count, waiting-for-requester count, recently resolved count, closed count, recent tickets list, "+ Create Ticket" quick action, and drill-down links to filtered My Tickets views.
  - **IT Staff Dashboard:** Unassigned tickets count, assigned-to-me count, counts by status and priority, recent queue activity, and drill-down links to filtered IT Queue views.
  - **Administrator Dashboard:** Reuses the IT Staff dashboard layout and extends it with user account distribution metrics (active users, IT staff count, requester count).
- **Zen Green UI Polish & Final Hardening:**
  - Role-based header navigation with active page highlighting for Dashboards.
  - Responsive design: Desktop table layouts ($\ge 992\text{px}$), tablet wrapped grids ($768\text{--}991\text{px}$), and mobile touch cards ($< 768\text{px}$) with $\ge 44\text{px}$ touch targets.
  - Full automated regression test suites covering unit, API, client component, and Playwright E2E flows across all 4 labs.

### 3.2. Explicitly Excluded Scope
- Automatic SLA breach countdown clocks and automated escalation triggers.
- External notification dispatchers (Email/SMTP, SMS, LINE, push notifications).
- Inventory parts consumption, purchasing workflows, or cost accounting.
- Timesheet billing, hourly rate tracking, or payroll integrations.
- Multi-tier formal managerial approval workflows or digital cryptographic signatures.
- Advanced business intelligence report builders or external data warehouse pipelines.
- Multi-tenant multi-organization partitioning.

---

## 4. Functional Requirements

| Requirement ID | Domain | Specification Statement |
|---|---|---|
| **FR-01** | Actions Taken | The system shall allow authorized IT Staff and Administrators to record Actions Taken under any accessible ticket. |
| **FR-02** | Actions Taken | The system shall automatically bind the `performedBy` actor of an Action Taken to the currently authenticated user session. |
| **FR-03** | Actions Taken | The system shall enforce that an Action Taken requires a valid Action Description and Result. If Follow-Up Required is selected, a Follow-Up Note must be provided. |
| **FR-04** | Actions Taken | The system shall allow Requesters to view Actions Taken records for tickets they own in a read-only presentation, while prohibiting them from creating or editing Actions Taken. |
| **FR-05** | Actions Taken | The system shall display Actions Taken chronologically with distinct indicators for items requiring follow-up. |
| **FR-06** | Workflow | The system shall enforce a server-side permitted status transition matrix across all 8 ticket statuses (`New`, `Open`, `In Progress`, `Waiting for Requester`, `Resolved`, `Closed`, `Reopened`, `Cancelled`). |
| **FR-07** | Workflow | The system shall enforce the Resolution Gate: a Requester's indication that a problem appears resolved shall record user feedback (`requesterResolved = true`) without changing the ticket status to `Resolved`. Only IT Staff or Admin may formally resolve tickets. |
| **FR-08** | Workflow | The system shall detect stale or concurrent ticket updates using optimistic concurrency checks, returning an HTTP `409 Conflict` error if a user attempts to update a ticket whose state has changed. |
| **FR-09** | Workflow | The UI status controls shall dynamically display only valid permitted status transitions based on the ticket's current status and the authenticated user's role. |
| **FR-10** | Dashboards | The system shall provide a dedicated Requester Dashboard displaying authoritative metrics (My Open Tickets, Waiting for Requester, Recently Resolved, Closed) and the 5 most recently updated tickets owned by the user. |
| **FR-11** | Dashboards | The system shall ensure Requester Dashboard data is strictly isolated to tickets owned by the authenticated requester (`403 Forbidden` if unauthorized). |
| **FR-12** | Dashboards | The system shall provide an IT Staff Dashboard displaying operational queue metrics (Unassigned Tickets, My Assigned, Status breakdown, Critical/High Priority counts) and recent queue activity. |
| **FR-13** | Dashboards | The system shall provide Administrators with the IT Staff dashboard augmented with user account distribution metrics (Total Users, Active IT Staff, Active Requesters). |
| **FR-14** | Dashboards | Each dashboard metric card shall provide an accessible drill-down link navigating to the corresponding filtered ticket list. |
| **FR-15** | UI & Shell | The system shell shall include a role-appropriate "Dashboard" navigation item with visual active-state indication conforming to Zen Green tokens. |
| **FR-16** | Hardening | The application shall maintain complete regression compatibility with all Lab 1, 2, and 3 features (attachments, comments, notes, admin user management) with zero horizontal scrolling on mobile. |

---

## 5. Business Rules

### 5.1. Actions Taken Business Rules
- **BR-01 (Ticket Association):** Every Action Taken record belongs to exactly one Ticket (`ticketId` foreign key is mandatory and immutable).
- **BR-02 (Collaborative Action):** While the Ticket Owner coordinates the ticket, any active IT Staff member or Administrator may perform and log an Action Taken on the ticket.
- **BR-03 (Actor Authority):** The actor `performedById` is populated exclusively from `req.user.id`. Client-supplied actor IDs are discarded.
- **BR-04 (Follow-Up Constraint):** If `followUpRequired` is `true`, `followUpNote` is mandatory (minimum 3 trimmed characters, maximum 1000 characters). If `followUpRequired` is `false`, `followUpNote` is cleared or optional.
- **BR-05 (Inactive Actor Protection):** Inactive IT Staff accounts cannot record or be assigned to new Actions Taken.
- **BR-06 (Role Authorization for Actions):** Requesters have read-only access to Actions Taken on their owned tickets. Any write request (`POST`, `PUT`, `DELETE`) by a Requester returns `403 Forbidden`.

### 5.2. Ticket Workflow & Resolution Gate Business Rules
- **BR-07 (Permitted Status Transitions):**
  - From `New`: allowed next states are `Open`, `Cancelled`.
  - From `Open`: allowed next states are `In Progress`, `Waiting for Requester`, `Resolved`, `Cancelled`.
  - From `In Progress`: allowed next states are `Waiting for Requester`, `Resolved`, `Cancelled`.
  - From `Waiting for Requester`: allowed next states are `In Progress`, `Resolved`, `Cancelled`.
  - From `Resolved`: allowed next states are `Closed`, `Reopened`.
  - From `Closed`: allowed next state is `Reopened` (Administrator only).
  - From `Cancelled`: terminal state (cannot transition).
- **BR-08 (Resolution Gate):** Only IT Staff and Administrators may transition a ticket to `Resolved`. A Requester's "Problem Appears Resolved" button sets `requesterResolved = true` but leaves the current status intact.
- **BR-09 (Optimistic Concurrency Control):** All status or ticket metadata updates must supply the last observed `updatedAt` timestamp. If `updatedAt` in the database is newer than the client payload, the request must fail with `409 Conflict`.

### 5.3. Dashboard Aggregation Business Rules
- **BR-10 (Authoritative Backend Computation):** Dashboard counts must be computed server-side from PostgreSQL via `prisma.ticket.count()` and `groupBy()` queries. Clients receive aggregated summary objects, not raw collections.
- **BR-11 (Requester Dashboard Isolation):** All Requester dashboard queries are strictly filtered by `requesterId = req.user.id`.
- **BR-12 (Recently Resolved Boundary):** `recentlyResolved` counts tickets where `currentStatus = "Resolved"` and `updatedAt >= (NOW() - 30 days)`.
- **BR-13 (Unassigned Definition):** `unassignedTickets` counts tickets where `ownerId IS NULL` and `currentStatus NOT IN ("Closed", "Cancelled")`.
- **BR-14 (My Assigned Definition):** `myAssignedTickets` counts tickets where `ownerId = req.user.id` and `currentStatus NOT IN ("Closed", "Cancelled")`.

---

## 6. UI Specification Summary
*(Refer to `docs/lab-04/ui-spec.md` for complete screen layouts, mockups, and CSS token mappings).*

- **Zen Green Tokens:**
  - Header & Primary: `#006B3C`
  - Active Nav & Accents: `#0B7A46`
  - Pale Accent & Row Highlight: `#EAF6EF`
  - Neutral Background: `#F5F7F6`
  - Cards & Surface: `#FFFFFF`
  - Form Borders: `#DDE5E0`
  - Typography: `#1C2D24`
  - Read-Only Background: `#F1F5F3`
- **Requester Dashboard:**
  - Metric summary cards (Total Open, Waiting for Me, Recently Resolved, Closed).
  - "My Recent Tickets" preview table (ticket number, summary, status badge, updated date).
  - Drill-down click routes to `/my-tickets?status={filter}`.
- **IT Staff Dashboard:**
  - Operational queue cards (Unassigned, My Assigned, In Progress, Waiting for Requester).
  - Priority alert cards (Critical / High).
  - "Recent Queue Activity" preview table.
  - Drill-down click routes to `/staff/tickets?owner=unassigned`, `owner=me`, etc.
- **Actions Taken UI (on Ticket Detail):**
  - Positioned above public comments and internal notes.
  - Desktop: Table with columns (Date/Time, Performed By, Description, Result, Follow-Up Needed, Attachment Notes, Actions).
  - Mobile ($< 768\text{px}$): Responsive cards with full metadata and touch-friendly actions.
  - Create Action Form: Description, Result, Follow-Up checkbox, dynamic Follow-Up Note input, Attachment Notes.

---

## 7. Data Changes & Database Design Decisions

### 7.1. Prisma Model Additions (`server/prisma/schema.prisma`)
```prisma
model ActionTaken {
  id               Int      @id @default(autoincrement())
  ticketId         Int
  ticket           Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  performedById    Int
  performedBy      User     @relation(fields: [performedById], references: [id])
  actionDateTime   DateTime @default(now())
  actionDescription String
  result           String
  followUpRequired Boolean  @default(false)
  followUpNote     String?
  attachmentNotes  String?
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  @@index([ticketId, actionDateTime])
  @@index([performedById])
}
```

### 7.2. Database Design Decisions & Justifications (Handout Sec 5.1 Mandate)
1. **Decision 1: Explicit Foreign Key to `User` for `performedById` rather than denormalized string.**
   - *Justification:* Actions Taken are audit-critical operational records. Binding `performedById` to the authoritative `User` table ensures referential integrity, supports team workload analytics, prevents spoofing, and handles user lifecycle events safely.
2. **Decision 2: Compound Index on `[ticketId, actionDateTime]` for Timeline Sorting.**
   - *Justification:* Every retrieval of Actions Taken is scoped to a single ticket and rendered chronologically. A composite B-tree index on `(ticketId, actionDateTime)` provides index-only scans, avoiding in-memory sorting as tickets accumulate multiple action records.

### 7.3. Migration, Backfill & Seed Strategy
- **Migration:** Run `npx prisma migrate dev --name add_actions_taken` without dropping or resetting existing tables.
- **Backfill:** Legacy tickets created in Labs 1–3 naturally have zero `ActionTaken` rows (`COUNT = 0`). The UI and queries handle zero-length action arrays safely with empty states.
- **Idempotent Seed (`server/prisma/seed.ts`):** Seed realistic tickets across all statuses, priorities, assigned/unassigned owners, and create tickets with 0, 1, and multiple Actions Taken to demonstrate non-zero and zero dashboard metrics.

---

## 8. API Contract Summary
*(Refer to `docs/lab-04/api-spec.md` for full JSON payloads and schema definitions).*

| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/tickets/:id/actions-taken` | Authenticated (Requester if owner; Staff/Admin) | List all actions taken for a ticket in chronological order. |
| `POST` | `/api/tickets/:id/actions-taken` | IT Staff, Administrator | Record new Action Taken; actor auto-bound to `req.user.id`. |
| `PUT` | `/api/tickets/:id/actions-taken/:actionId` | IT Staff (author), Administrator | Edit existing action taken. |
| `PATCH` | `/api/tickets/:id/status` | IT Staff, Administrator | Advance status adhering to transition matrix & concurrency check. |
| `GET` | `/api/dashboard/requester` | Requester | Authoritative metric cards and recent tickets for current requester. |
| `GET` | `/api/dashboard/staff` | IT Staff, Administrator | Authoritative metric cards, priority breakdown, and recent activity. |

---

## 9. Acceptance Criteria

- **AC-01 (Action Taken Creation):** Given an authenticated IT Staff user, when valid Action Taken data is submitted, then the record is saved with `performedById` bound to the caller and returned with HTTP `201 Created`.
- **AC-02 (Follow-Up Validation):** Given an IT Staff user submitting an Action Taken with `followUpRequired = true`, when `followUpNote` is empty or missing, then the backend rejects the request with HTTP `400 Bad Request` and field validation error.
- **AC-03 (Requester Action Creation Blocked):** Given an authenticated Requester, when attempting `POST /api/tickets/:id/actions-taken`, then the backend responds with HTTP `403 Forbidden`.
- **AC-04 (Requester Action Visibility):** Given an authenticated Requester, when viewing Ticket Detail for an owned ticket, then all Actions Taken are displayed in read-only mode without create/edit controls.
- **AC-05 (Permitted Status Transitions):** Given a ticket in `Open` status, when an IT Staff user transitions it to `In Progress`, then the status updates successfully with HTTP `200 OK`.
- **AC-06 (Invalid Status Jump Rejected):** Given a ticket in `New` status, when a user attempts to transition directly to `Closed`, then the backend rejects the update with HTTP `400 Bad Request`.
- **AC-07 (Resolution Gate Enforcement):** Given an open ticket owned by a Requester, when the Requester clicks "Problem Appears Resolved", then `requesterResolved` is set to `true`, but `currentStatus` remains unchanged.
- **AC-08 (Optimistic Concurrency Collision):** Given two users editing the same ticket, when User B submits a status transition with an outdated `updatedAt`, then the backend returns HTTP `409 Conflict`.
- **AC-09 (Requester Dashboard Data Isolation):** Given an authenticated Requester, when requesting `/api/dashboard/requester`, then the metrics and recent tickets strictly reflect tickets where `requesterId = req.user.id`.
- **AC-10 (Staff Dashboard Unassigned & Assigned):** Given an IT Staff user, when viewing the staff dashboard, then unassigned tickets count matches tickets where `ownerId IS NULL` and assigned matches `ownerId = req.user.id`.
- **AC-11 (Dashboard Metric Drill-Down):** Given a user clicking a dashboard metric card, then the application navigates to the corresponding ticket list with the filter query parameters applied.
- **AC-12 (Zen Green & Responsive Layout):** Given any Lab 4 view rendered on Desktop ($\ge 992\text{px}$), Tablet ($768\text{--}991\text{px}$), and Mobile ($< 768\text{px}$), then no horizontal scrolling occurs, touch targets meet $\ge 44\text{px}$, and Zen Green color tokens are honored.

---

## 10. Product Definition of Done
1. [ ] **Specification Complete:** `specification.md`, `ui-spec.md`, `api-spec.md`, and `tests.md` created and approved.
2. [ ] **Prisma Migration & Seeds:** Migration runs idempotently; seed populates multi-action tickets and dashboard variations.
3. [ ] **Actions Taken Backend & UI:** Full CRUD/view capability matching role authorization matrix.
4. [ ] **Workflow & Resolution Gate:** Server-enforced state machine, advisory requester flag, and 409 conflict handling.
5. [ ] **Role Dashboards:** Authoritative server calculations, drill-down routing, and zero-state handling.
6. [ ] **Full Automated Test Coverage:** Server API tests, Client component tests, and Playwright E2E suites passing $100\%$.
7. [ ] **Responsive & Accessibility Polish:** Tested on Desktop, Tablet, and Mobile with zero console errors.
8. [ ] **Git Engineering Process:** Peer review documented in `reviewer.md`, PRs merged into `lab4-staging` then `main`.

---

## 11. Assumptions and Implementation Decisions
- **Date Handling:** Timestamps are stored in UTC in PostgreSQL and formatted in the client's local timezone (e.g. `Asia/Bangkok` GMT+7) for presentation.
- **Optimistic Concurrency Mechanism:** Uses the ISO timestamp string of `updatedAt` sent in the request header or payload (`expectedUpdatedAt`). If `ticket.updatedAt.toISOString() !== expectedUpdatedAt`, HTTP 409 is thrown.
- **Dashboard Refresh:** Dashboards include an accessible "Refresh" button allowing users to poll updated metrics on demand without a full page reload.
