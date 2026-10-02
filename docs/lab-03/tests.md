# Lab 3 Test Plan and Traceability

## 1. Test Strategy

TokTickIT Lab 3 follows a strict **Spec-Driven Development (Spec DD)** and **Test-Driven Development (TDD)** methodology. Automated tests are designed prior to implementation and are categorized into five testing tiers:

1. **Unit Tests (Vitest)**: Isolated tests verifying pure business logic functions, such as password complexity validation, status transition matrix validation, query parameter sanitization, and authorization helper predicates.
2. **API & Integration Tests (Supertest & Vitest in `server/tests/lab-03/`)**: End-to-end HTTP request/response tests validating authentication, password hashing, route authorization guards, queue queries, ticket claiming/reassignment, IT priority changes, status transitions, comment/note segregation, and admin user CRUD safety rules.
3. **UI Component Tests (React Testing Library & Vitest in `client/src/tests/lab-03/`)**: Component tests evaluating rendering, user interaction, form input validation, busy button states, password change workflows, filter changes, and responsive layout adaptations.
4. **End-to-End Tests (Playwright in `e2e/lab-03/`)**: Multi-step user journey tests verifying complete workflows across authenticating, handling forced password updates, staff queue triage, cross-role communication, and administrator management.
5. **Security & Authorization Verification**: Verification ensuring that hiding UI elements is backed by strict server-side HTTP 401/403/404/410 status codes, preventing data leakage across requesters, staff, and admin domains.

---

## 2. Planned Tests

| Test ID | Type | Requirement / AC | What It Tests | Expected Result | Automated Test File | Final |
|---|---|---|---|---|---|:---:|
| **API-01** | API | FR-01, BR-01, AC-01 | Valid user authentication (`POST /api/auth/login`) | 200 OK; returns JWT token, user ID, name, role, mustChangePassword | `server/tests/lab-03/auth.api.test.ts` | Pass |
| **API-02** | API | FR-01, BR-01, AC-02 | Login attempt with incorrect password | 401 Unauthorized; safe generic error message | `server/tests/lab-03/auth.api.test.ts` | Pass |
| **API-03** | API | FR-01, BR-01, AC-02 | Login attempt for inactive user (`isActive = false`) | 401 Unauthorized; safe generic error without leaking status | `server/tests/lab-03/auth.api.test.ts` | Pass |
| **API-04** | API | FR-03, AC-04 | User logout (`POST /api/auth/logout`) | 200 OK; clears session/cookie; subsequent requests return 401 | `server/tests/lab-03/auth.api.test.ts` | Pass |
| **API-05** | API | FR-04, AC-01 | Retrieve current user profile (`GET /api/auth/me`) | 200 OK; returns authenticated user profile | `server/tests/lab-03/auth.api.test.ts` | Pass |
| **API-06** | API | FR-02, BR-02, BR-03, AC-03 | Mandatory first-login password change (`POST /api/auth/change-password`) | 200 OK; updates password hash, clears `mustChangePassword` | `server/tests/lab-03/auth.api.test.ts` | Pass |
| **API-07** | API | FR-02, BR-02, AC-03 | Block access to protected routes when `mustChangePassword = true` | 403 Forbidden; redirects to change password | `server/tests/lab-03/auth.api.test.ts` | Pass |
| **API-08** | API | FR-05, BR-05, AC-05 | Requester cannot supply another `requesterId` to view tickets | 200 OK; ignores client ID, filters strictly by authenticated user ID | `server/tests/lab-03/authorization.api.test.ts` | Pass |
| **API-09** | API | FR-05, BR-07, AC-05 | Requester attempts to access another user's ticket detail | 403 Forbidden; cross-requester inspection blocked | `server/tests/lab-03/authorization.api.test.ts` | Pass |
| **API-10** | API | FR-08, BR-07, AC-09 | Requester attempts to access staff queue (`GET /api/staff/tickets`) | 403 Forbidden; staff queue restricted to IT Staff/Admin | `server/tests/lab-03/authorization.api.test.ts` | Pass |
| **API-11** | API | FR-15, BR-07, AC-21 | Non-Admin attempts to access admin users (`GET /api/admin/users`) | 403 Forbidden; user management restricted to Administrator | `server/tests/lab-03/authorization.api.test.ts` | Pass |
| **API-12** | API | FR-08, FR-09, AC-09 | Staff queue retrieval with search keyword, filters, and sorting | 200 OK; returns paginated matching tickets across all users | `server/tests/lab-03/staff-queue.api.test.ts` | Pass |
| **API-13** | API | FR-08, FR-09, AC-09 | Staff queue pagination behavior and invalid query parameters | 200 OK; clamps invalid page to 1, sanitizes pageSize | `server/tests/lab-03/staff-queue.api.test.ts` | Pass |
| **API-14** | API | FR-10, AC-09 | Staff fetches single ticket detail (`GET /api/staff/tickets/:id`) | 200 OK; includes attachments, public comments, and internal notes | `server/tests/lab-03/staff-ticket-detail.api.test.ts` | Pass |
| **API-15** | API | FR-11, BR-12, AC-10 | IT Staff claims ticket ownership (`PATCH .../ownership`) | 200 OK; sets `ownerId` to authenticated user | `server/tests/lab-03/staff-ticket-detail.api.test.ts` | Pass |
| **API-16** | API | FR-11, BR-12, AC-11 | IT Staff reassigns ticket to another active IT Staff / Admin | 200 OK; updates `ownerId` | `server/tests/lab-03/staff-ticket-detail.api.test.ts` | Pass |
| **API-17** | API | FR-11, BR-12, AC-11 | IT Staff attempts to reassign ticket to Requester or Inactive user | 400 Bad Request; invalid owner rejected | `server/tests/lab-03/staff-ticket-detail.api.test.ts` | Pass |
| **API-18** | API | FR-12, BR-09, AC-12 | IT Staff updates ticket `itPriority` | 200 OK; updates `itPriority`, `requestedPriority` unchanged | `server/tests/lab-03/staff-ticket-detail.api.test.ts` | Pass |
| **API-19** | API | FR-13, BR-11, AC-13 | IT Staff advances ticket status via permitted transition | 200 OK; status transitions (e.g. New $\to$ Open $\to$ In Progress) | `server/tests/lab-03/staff-ticket-detail.api.test.ts` | Pass |
| **API-20** | API | FR-13, BR-11, AC-13 | IT Staff attempts illegal status transition (e.g. New $\to$ Closed) | 400 Bad Request; invalid transition rejected | `server/tests/lab-03/staff-ticket-detail.api.test.ts` | Pass |
| **API-21** | API | FR-07, BR-11, AC-07 | Requester indicates problem resolved (`PATCH .../resolve-intent`) | 200 OK; sets `requesterResolved = true`, status not closed | `server/tests/lab-03/staff-ticket-detail.api.test.ts` | Pass |
| **API-22** | API | FR-06, BR-13, AC-06 | Create and fetch Public Comments (`POST/GET .../comments`) | 201/200 OK; comments appended with author and timestamp | `server/tests/lab-03/comments-notes.api.test.ts` | Pass |
| **API-23** | API | FR-14, BR-14, AC-14 | IT Staff creates and fetches Internal Notes (`POST/GET .../notes`) | 201/200 OK; notes appended with author and timestamp | `server/tests/lab-03/comments-notes.api.test.ts` | Pass |
| **API-24** | API | FR-14, BR-14, AC-08 | Requester attempts to read or create Internal Notes | 403 Forbidden; note content and existence not leaked | `server/tests/lab-03/comments-notes.api.test.ts` | Pass |
| **API-25** | API | FR-15, FR-16, AC-15 | Admin lists users with name/email search and role filter | 200 OK; returns user list matching criteria | `server/tests/lab-03/users-admin.api.test.ts` | Pass |
| **API-26** | API | FR-17, BR-06, BR-19, AC-16 | Admin creates user with initial password | 201 Created; hashes password, sets `mustChangePassword = true` | `server/tests/lab-03/users-admin.api.test.ts` | Pass |
| **API-27** | API | FR-17, BR-15, AC-17 | Admin creates or updates user with duplicate email | 409 Conflict; duplicate email rejected | `server/tests/lab-03/users-admin.api.test.ts` | Pass |
| **API-28** | API | FR-18, AC-18 | Admin edits user details and activation status | 200 OK; updates name, role, isActive | `server/tests/lab-03/users-admin.api.test.ts` | Pass |
| **API-29** | API | FR-18, BR-16, AC-18 | Admin attempts to deactivate own account | 400 Bad Request; self-deactivation blocked | `server/tests/lab-03/users-admin.api.test.ts` | Pass |
| **API-30** | API | FR-18, BR-17, AC-19 | Admin attempts to deactivate or demote last active Administrator | 400 Bad Request; last admin protected | `server/tests/lab-03/users-admin.api.test.ts` | Pass |
| **API-31** | API | FR-18, BR-19, AC-20 | Admin sets new initial password (`POST .../reset-password`) | 200 OK; updates hash, sets `mustChangePassword = true` | `server/tests/lab-03/users-admin.api.test.ts` | Pass |
| **UI-01** | UI | FR-01, AC-01, AC-23, AC-24 | Login screen rendering, inline validation, busy state, login call | Submits credentials; displays inline errors on empty fields | `client/src/tests/lab-03/Login.test.tsx` | Pass |
| **UI-02** | UI | FR-02, BR-03, AC-03 | Change password form validation and successful submission | Checks password rules checklist, confirms matching passwords | `client/src/tests/lab-03/ChangePassword.test.tsx` | Pass |
| **UI-03** | UI | FR-08, FR-09, AC-09, AC-22 | IT Staff Queue renders desktop table, badges, search, pagination | Filters and sorts dynamically; renders responsive cards on mobile | `client/src/tests/lab-03/StaffTicketQueue.test.tsx` | Pass |
| **UI-04** | UI | FR-11, FR-12, FR-13, AC-10 | Staff Ticket Detail operational controls and status transitions | Allows claim/reassign, IT priority select, and status change | `client/src/tests/lab-03/StaffTicketDetail.test.tsx` | Pass |
| **UI-05** | UI | FR-14, BR-14, AC-14 | Distinct rendering of Public Comments vs Internal Notes | Internal notes styled with amber tint/border and lock warning | `client/src/tests/lab-03/StaffTicketDetail.test.tsx` | Pass |
| **UI-06** | UI | FR-15, FR-16, FR-17, AC-15 | Admin User Management displays users, search, create/edit modal | Renders user list; enforces safety guards in edit modal | `client/src/tests/lab-03/UserManagement.test.tsx` | Pass |
| **E2E-01** | E2E | FR-01, FR-02, AC-01, AC-03 | Authentication: valid login, forced password change, logout | User forced to change password before reaching main screens | `e2e/lab-03/authentication.spec.ts` | Pass |
| **E2E-02** | E2E | FR-08, FR-11, FR-13, AC-09 | End-to-end IT Staff ticket triage and lifecycle workflow | Requester creates $\to$ Staff claims in queue $\to$ resolves | `e2e/lab-03/staff-ticket-flow.spec.ts` | Pass |
| **E2E-03** | E2E | FR-15, FR-17, BR-16, AC-16 | Admin User Management: create, edit, reset password, safety guard | Verifies self-deactivation guard and reset password flow | `e2e/lab-03/user-administration.spec.ts` | Pass |

---

## 3. Acceptance-Criterion Traceability

| Acceptance Criterion | Covered By Automated Tests |
|---|---|
| **AC-01** (Valid Authentication) | `API-01`, `API-05`, `UI-01`, `E2E-01` |
| **AC-02** (Invalid Credentials / Inactive) | `API-02`, `API-03`, `UI-01` |
| **AC-03** (Mandatory First Password Change) | `API-06`, `API-07`, `UI-02`, `E2E-01` |
| **AC-04** (Session Termination / Logout) | `API-04`, `E2E-01` |
| **AC-05** (Requester Identity Isolation) | `API-08`, `API-09` |
| **AC-06** (Requester Public Comments) | `API-22`, `UI-05` |
| **AC-07** (Requester Problem Resolved Indication)| `API-21`, `E2E-02` |
| **AC-08** (Internal Notes Forbidden to Requester)| `API-24` |
| **AC-09** (Staff Ticket Queue Retrieval) | `API-10`, `API-12`, `API-13`, `UI-03`, `E2E-02` |
| **AC-10** (Claim Ticket Ownership) | `API-15`, `UI-04`, `E2E-02` |
| **AC-11** (Reassign Ticket Ownership) | `API-16`, `API-17`, `UI-04` |
| **AC-12** (Update IT Priority) | `API-18`, `UI-04` |
| **AC-13** (Permitted Status Transitions) | `API-19`, `API-20`, `UI-04`, `E2E-02` |
| **AC-14** (Append Internal Notes) | `API-23`, `UI-05` |
| **AC-15** (Admin User Listing & Search) | `API-25`, `UI-06`, `E2E-03` |
| **AC-16** (Admin Create User with Password) | `API-26`, `UI-06`, `E2E-03` |
| **AC-17** (Duplicate Email Rejection) | `API-27`, `UI-06` |
| **AC-18** (Admin Edit & Self-Deactivation Guard) | `API-28`, `API-29`, `UI-06`, `E2E-03` |
| **AC-19** (Last Active Admin Protection) | `API-30`, `UI-06` |
| **AC-20** (Admin Reset Initial Password) | `API-31`, `UI-06`, `E2E-03` |
| **AC-21** (Non-Admin Forbidden from Admin API) | `API-11` |
| **AC-22** (Mobile Queue Stacked Cards Layout) | `UI-03` |
| **AC-23** (Inline Field Validation Placement) | `UI-01`, `UI-02`, `UI-06` |
| **AC-24** (Busy Submit State & Spinner) | `UI-01`, `UI-02`, `UI-06` |
| **AC-25** (Lab 2 Data & Schema Continuity) | `API-08`, `API-09`, `API-12` |

---

## 4. Final Passing Test Execution Evidence

All test tiers (Unit, API, UI Component, and End-to-End) pass with 100% success rate:

### 4.1. Server API & Integration Tests (Vitest + Supertest)
```
> toktickit-server@1.0.0 test
> vitest run

 RUN  v2.1.9 E:/CPE334/toktickit/server

 ✓ tests/lab-03/staff-ticket-detail.api.test.ts (10 tests) 601ms
 ✓ tests/lab-03/staff-queue.api.test.ts (5 tests) 539ms
 ✓ tests/lab-03/users-admin.api.test.ts (8 tests) 741ms
 ✓ tests/lab-03/comments-notes.api.test.ts (5 tests) 494ms
 ✓ tests/lab-03/auth.api.test.ts (7 tests) 844ms
 ✓ tests/lab-02/my-tickets.api.test.ts (5 tests) 132ms
 ✓ tests/lab-03/authorization.api.test.ts (3 tests) 422ms
 ✓ tests/lab-02/attachments.api.test.ts (6 tests) 149ms
 ✓ tests/lab-02/create-ticket.api.test.ts (4 tests) 110ms
 ✓ tests/lab-02/ticket-detail.api.test.ts (3 tests) 99ms
 ✓ tests/lab-02/requesters.api.test.ts (1 test) 50ms
 ✓ tests/lab-02/related-systems.api.test.ts (1 test) 50ms
 ✓ tests/lab-01/health.test.ts (1 test) 19ms
 ✓ tests/lab-01/categories.test.ts (1 test) 46ms

 Test Files  14 passed (14)
      Tests  60 passed (60)
   Duration  13.23s
```

### 4.2. Client UI Component Tests (Vitest + React Testing Library)
```
> toktickit-client@1.0.0 test
> vitest run

 RUN  v2.1.9 E:/CPE334/toktickit/client

 ✓ tests/lab-03/StaffTicketDetail.test.tsx (7 tests) 1265ms
 ✓ tests/lab-03/UserManagement.test.tsx (6 tests) 1937ms
 ✓ tests/lab-02/RequesterTicketDetail.test.tsx (4 tests) 847ms
 ✓ tests/lab-03/StaffTicketQueue.test.tsx (5 tests) 565ms
 ✓ tests/lab-02/CreateTicket.test.tsx (3 tests) 3461ms
 ✓ tests/lab-02/MyTickets.test.tsx (2 tests) 431ms
 ✓ tests/lab-03/ChangePassword.test.tsx (3 tests) 2247ms
 ✓ tests/lab-03/Login.test.tsx (4 tests) 1509ms
 ✓ tests/lab-02/RequesterSelector.test.tsx (1 test) 340ms
 ✓ tests/lab-01/App.test.tsx (3 tests) 162ms

 Test Files  10 passed (10)
      Tests  38 passed (38)
   Duration  44.77s
```

### 4.3. End-to-End User Journey Tests (Playwright)
```
> toktickit@1.0.0 test:e2e
> playwright test e2e/lab-03/authentication.spec.ts e2e/lab-03/staff-ticket-flow.spec.ts e2e/lab-03/user-administration.spec.ts

Running 7 tests using 1 worker

  ok 1 [chrome] › e2e/lab-03/authentication.spec.ts:10:7 › TC-AUTH-01: Valid login displays authenticated shell (681ms)
  ok 2 [chrome] › e2e/lab-03/authentication.spec.ts:27:7 › TC-AUTH-02: Invalid credentials display safe error message (442ms)
  ok 3 [chrome] › e2e/lab-03/authentication.spec.ts:38:7 › TC-AUTH-03: Inactive account login fails safely with generic error (357ms)
  ok 4 [chrome] › e2e/lab-03/authentication.spec.ts:49:7 › TC-AUTH-04: User logout clears session and returns to login barrier (674ms)
  ok 5 [chrome] › e2e/lab-03/authentication.spec.ts:70:7 › TC-AUTH-05: Mandatory password change blocks access until updated (1.3s)
  ok 6 [chrome] › e2e/lab-03/staff-ticket-flow.spec.ts:7:7 › Complete End-to-End Triage, Ownership, Notes, Comments, Resolution (2.8s)
  ok 7 [chrome] › e2e/lab-03/user-administration.spec.ts:9:7 › User Listing, Search, Filter, Provisioning, Edit, Password Reset, Safety Invariants (2.0s)

  7 passed (9.3s)
```

**Total Automated Tests:** 105 tests across 27 test suites, 100% passing.

