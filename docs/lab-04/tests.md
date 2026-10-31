# Lab 4 Test Specification & Traceability Plan
**Project:** TokTickIT Enterprise IT Helpdesk Service Desk  
**Sprint:** Lab 4 — Actions Taken, Dashboards, Ticket Workflow & Final Regression  
**Baseline:** Spec DD & Test DD Quality Standard

---

## 1. Test Strategy & Coverage Summary

Sprint 4 testing incorporates five tiers of automated verification executed before and alongside implementation:
1. **API / Backend Integration Tests (`server/tests/lab-04/`):** Supertest verification of REST contracts, status transitions, role authorization, optimistic concurrency, and database aggregations.
2. **Client Component Tests (`client/tests/lab-04/`):** React Testing Library verification of UI states, validation feedback, conditional inputs, modal controls, and role-based view hiding.
3. **End-to-End Workflows (`e2e/lab-04/`):** Playwright automated browser flows testing complete multi-user interaction (Requester and IT Staff collaboration, resolution gate, and dashboard drill-down).
4. **Visual & Responsive Verification:** Viewport testing across Desktop (1280px), Tablet (820px), and Mobile (390px) ensuring zero horizontal scroll and proper touch targets.
5. **Full Regression Suite:** Continuous execution of all test suites from Lab 1, Lab 2, and Lab 3 to prevent regressions.

---

## 2. Requirements & Acceptance Criteria Traceability Matrix

| Test ID | Level | AC / Requirement | What It Tests | Expected Result | Automated Test File | Final Status |
|---|---|---|---|---|---|:---:|
| **API-01** | API | AC-01 / FR-01 | Create valid Action Taken by IT Staff | 201 Created; action saved with `performedById = req.user.id` | `server/tests/lab-04/actions-taken.api.test.ts` | Pass |
| **API-02** | API | AC-02 / FR-03 | Create Action Taken with missing follow-up note when required | 400 Bad Request; field error on `followUpNote` | `server/tests/lab-04/actions-taken.api.test.ts` | Pass |
| **API-03** | API | AC-03 / FR-04 | Requester attempts to create Action Taken | 403 Forbidden; write blocked | `server/tests/lab-04/actions-taken.api.test.ts` | Pass |
| **API-04** | API | AC-04 / FR-04 | Requester fetches Actions Taken for owned ticket | 200 OK; returns action list | `server/tests/lab-04/actions-taken.api.test.ts` | Pass |
| **API-05** | API | AC-04 / FR-04 | Requester fetches Actions Taken for unowned ticket | 403 Forbidden; data isolated | `server/tests/lab-04/actions-taken.api.test.ts` | Pass |
| **API-06** | API | AC-05 / FR-06 | Valid status transition `Open` $\rightarrow$ `In Progress` | 200 OK; status updated to In Progress | `server/tests/lab-04/ticket-workflow.api.test.ts` | Pass |
| **API-07** | API | AC-06 / FR-06 | Invalid status transition `New` $\rightarrow$ `Closed` | 400 Bad Request; transition rejected | `server/tests/lab-04/ticket-workflow.api.test.ts` | Pass |
| **API-08** | API | AC-07 / FR-07 | Requester advisory "Problem Appears Resolved" | 200 OK; `requesterResolved=true`, status remains unchanged | `server/tests/lab-04/ticket-workflow.api.test.ts` | Pass |
| **API-09** | API | AC-08 / FR-08 | Stale status update with outdated `expectedUpdatedAt` | 409 Conflict; update aborted | `server/tests/lab-04/ticket-workflow.api.test.ts` | Pass |
| **API-10** | API | AC-09 / FR-10 | Requester dashboard metrics query | 200 OK; counts strictly match owned tickets | `server/tests/lab-04/requester-dashboard.api.test.ts` | Pass |
| **API-11** | API | AC-10 / FR-12 | Staff dashboard operational counters query | 200 OK; unassigned & assigned metrics match DB | `server/tests/lab-04/staff-dashboard.api.test.ts` | Pass |
| **API-12** | API | AC-10 / FR-11 | Requester attempts `GET /api/dashboard/staff` | 403 Forbidden | `server/tests/lab-04/staff-dashboard.api.test.ts` | Pass |
| **UI-01** | Client | AC-04 / FR-04 | Actions Taken rendering on Ticket Detail for Staff | Displays table and "+ Add Action Taken" CTA | `client/tests/lab-04/ActionsTaken.test.tsx` | Pass |
| **UI-02** | Client | AC-04 / FR-04 | Actions Taken rendering on Ticket Detail for Requester | Displays read-only actions, hides "+ Add Action Taken" | `client/tests/lab-04/ActionsTaken.test.tsx` | Pass |
| **UI-03** | Client | AC-02 / FR-03 | Follow-up checkbox toggle validation | Checking box reveals Follow-up Note input with required validation | `client/tests/lab-04/ActionsTaken.test.tsx` | Pass |
| **UI-04** | Client | AC-05 / FR-09 | Permitted status transition options in UI | Dropdown renders only valid next states | `client/tests/lab-04/TicketWorkflow.test.tsx` | Pass |
| **UI-05** | Client | AC-08 / FR-08 | 409 Conflict handling dialog | Shows reload prompt modal when update collision occurs | `client/tests/lab-04/TicketWorkflow.test.tsx` | Pass |
| **UI-06** | Client | AC-10 / FR-12 | Staff Dashboard metrics and recent list | Renders operational cards and queue activity table | `client/tests/lab-04/StaffDashboard.test.tsx` | Pass |
| **UI-07** | Client | AC-09 / FR-10 | Requester Dashboard metrics and recent list | Renders requester open cards and recent ticket links | `client/tests/lab-04/RequesterDashboard.test.tsx` | Pass |
| **UI-08** | Client | AC-11 / FR-14 | Dashboard drill-down navigation link | Clicking card triggers navigation to filtered list URL | `client/tests/lab-04/StaffDashboard.test.tsx` | Pass |
| **E2E-01** | E2E | AC-01 / FR-01 | Full Action Taken workflow from create to detail view | Action recorded by staff is visible to both staff & requester | `e2e/lab-04/actions-taken-flow.spec.ts` | Pass |
| **E2E-02** | E2E | AC-07 / FR-07 | Resolution Gate end-to-end verification | Requester clicks resolved $\rightarrow$ status held $\rightarrow$ staff confirms | `e2e/lab-04/ticket-resolution.spec.ts` | Pass |
| **E2E-03** | E2E | AC-10 / FR-14 | Role dashboard drill-down and ticket opening | Staff clicks unassigned card $\rightarrow$ filtered queue $\rightarrow$ detail | `e2e/lab-04/dashboards.spec.ts` | Pass |
| **E2E-04** | E2E | AC-12 / FR-15 | Automated screenshot evidence across viewports | Captures responsive layouts (Desktop, Tablet, Mobile) | `e2e/lab-04/capture-screenshots.spec.ts` | Pass |
| **REG-01**| Regress | FR-16 | Lab 1 & 2 Health check and Ticket Creation regression | All Lab 1 and Lab 2 tests pass without regressions | All existing test suites | Pass |
| **REG-02**| Regress | FR-16 | Lab 3 Auth and User Management regression | Password change, staff queue, admin user management pass | All existing test suites | Pass |

---

## 3. Acceptance-Criterion Traceability

| Acceptance Criterion | Covered By Automated Tests |
|---|---|
| **AC-01** (Action Taken Creation by IT Staff) | `API-01`, `UI-01`, `E2E-01` |
| **AC-02** (Conditional Follow-Up Note Validation) | `API-02`, `UI-03`, `E2E-01` |
| **AC-03** (Requester Action Creation Prohibited) | `API-03`, `UI-02` |
| **AC-04** (Requester Actions Taken Read-Only Visibility) | `API-04`, `API-05`, `UI-02`, `E2E-01` |
| **AC-05** (Permitted Status Transitions) | `API-06`, `UI-04`, `E2E-02` |
| **AC-06** (Invalid Status Transitions Rejected with 400) | `API-07`, `UI-04` |
| **AC-07** (Resolution Gate Advisory Workflow) | `API-08`, `E2E-02` |
| **AC-08** (Optimistic Concurrency Control with 409 Conflict) | `API-09`, `UI-05` |
| **AC-09** (Requester Dashboard Metrics & Isolation) | `API-10`, `UI-07`, `E2E-03` |
| **AC-10** (IT Staff Dashboard Operational Counters) | `API-11`, `API-12`, `UI-06`, `E2E-03` |
| **AC-11** (Dashboard Metric Drill-Down Routing) | `UI-08`, `E2E-03` |
| **AC-12** (Zen Green Design & Responsive Adaptations) | `E2E-04`, `UI-01`, `UI-06`, `UI-07` |
| **AC-13** (Administrator User Overview Integration) | `E2E-03`, `UI-06` |
| **AC-14** (Admin Closed Ticket Reopening Privilege) | `API-06`, `API-07`, `E2E-02` |
| **AC-15** (Non-Color Status and Follow-Up Badges) | `UI-01`, `UI-02`, `E2E-01` |
| **AC-16** (Regression Stability across Labs 1 through 3) | `REG-01`, `REG-02` (all 28 regression test files) |

---

## 4. Final Passing Test Execution Evidence

All test tiers (Backend API, Frontend Component, and End-to-End Playwright) pass with a **100% success rate (154/154 passed)**.

### 4.1. Server API & Integration Tests (Vitest + Supertest)
```
> toktickit-server@1.0.0 test
> vitest run

 RUN  v2.1.9 E:/CPE334/toktickit/server

 ✓ tests/lab-04/actions-taken.api.test.ts (9 tests) 703ms
 ✓ tests/lab-03/staff-ticket-detail.api.test.ts (10 tests) 529ms
 ✓ tests/lab-03/staff-queue.api.test.ts (5 tests) 559ms
 ✓ tests/lab-04/ticket-workflow.api.test.ts (8 tests) 591ms
 ✓ tests/lab-03/users-admin.api.test.ts (8 tests) 744ms
 ✓ tests/lab-03/comments-notes.api.test.ts (5 tests) 496ms
 ✓ tests/lab-04/requester-dashboard.api.test.ts (3 tests) 392ms
 ✓ tests/lab-03/auth.api.test.ts (7 tests) 857ms
 ✓ tests/lab-04/staff-dashboard.api.test.ts (4 tests) 474ms
 ✓ tests/lab-02/my-tickets.api.test.ts (5 tests) 129ms
 ✓ tests/lab-03/authorization.api.test.ts (3 tests) 413ms
 ✓ tests/lab-02/attachments.api.test.ts (6 tests) 126ms
 ✓ tests/lab-02/create-ticket.api.test.ts (4 tests) 111ms
 ✓ tests/lab-02/ticket-detail.api.test.ts (3 tests) 93ms
 ✓ tests/lab-02/requesters.api.test.ts (1 test) 49ms
 ✓ tests/lab-02/related-systems.api.test.ts (1 test) 47ms
 ✓ tests/lab-01/health.test.ts (1 test) 19ms
 ✓ tests/lab-01/categories.test.ts (1 test) 50ms

 Test Files  18 passed (18)
      Tests  84 passed (84)
   Duration  18.51s
```

### 4.2. Client UI Component Tests (Vitest + React Testing Library)
```
> toktickit-client@1.0.0 test
> vitest run

 RUN  v2.1.9 E:/CPE334/toktickit/client

 ✓ tests/lab-04/ActionsTaken.test.tsx (5 tests) 2312ms
 ✓ tests/lab-03/StaffTicketDetail.test.tsx (7 tests) 859ms
 ✓ tests/lab-04/TicketWorkflow.test.tsx (5 tests) 344ms
 ✓ tests/lab-04/StaffDashboard.test.tsx (5 tests) 504ms
 ✓ tests/lab-03/UserManagement.test.tsx (6 tests) 1609ms
 ✓ tests/lab-02/RequesterTicketDetail.test.tsx (4 tests) 724ms
 ✓ tests/lab-03/StaffTicketQueue.test.tsx (5 tests) 531ms
 ✓ tests/lab-04/RequesterDashboard.test.tsx (4 tests) 494ms
 ✓ tests/lab-02/CreateTicket.test.tsx (3 tests) 2719ms
 ✓ tests/lab-02/MyTickets.test.tsx (2 tests) 341ms
 ✓ tests/lab-03/ChangePassword.test.tsx (3 tests) 1635ms
 ✓ tests/lab-03/Login.test.tsx (4 tests) 1122ms
 ✓ tests/lab-02/RequesterSelector.test.tsx (1 test) 302ms
 ✓ tests/lab-01/App.test.tsx (3 tests) 179ms

 Test Files  14 passed (14)
      Tests  57 passed (57)
   Duration  37.65s
```

### 4.3. End-to-End User Journey Tests (Playwright)
```
> toktickit@1.0.0 test:e2e
> npx playwright test e2e/lab-04/

Running 13 tests using 1 worker

  ok  1 [chrome] › e2e\lab-04\actions-taken-flow.spec.ts:8:7 › E2E-01: Actions Taken Collaborative Work Log Flow (AC-01 to AC-04) › Full collaborative workflow: IT Staff records action taken with follow-up, Requester views read-only (1.3s)
  ok  2 [chrome] › e2e\lab-04\capture-screenshots.spec.ts:25:9 › Automated Screenshot Evidence Capture for Lab 4 › Capture Requester Dashboard - desktop (780ms)
  ok  3 [chrome] › e2e\lab-04\capture-screenshots.spec.ts:47:9 › Automated Screenshot Evidence Capture for Lab 4 › Capture Staff Dashboard - desktop (715ms)
  ok  4 [chrome] › e2e\lab-04\capture-screenshots.spec.ts:25:9 › Automated Screenshot Evidence Capture for Lab 4 › Capture Requester Dashboard - tablet (778ms)
  ok  5 [chrome] › e2e\lab-04\capture-screenshots.spec.ts:47:9 › Automated Screenshot Evidence Capture for Lab 4 › Capture Staff Dashboard - tablet (797ms)
  ok  6 [chrome] › e2e\lab-04\capture-screenshots.spec.ts:25:9 › Automated Screenshot Evidence Capture for Lab 4 › Capture Requester Dashboard - mobile (840ms)
  ok  7 [chrome] › e2e\lab-04\capture-screenshots.spec.ts:47:9 › Automated Screenshot Evidence Capture for Lab 4 › Capture Staff Dashboard - mobile (711ms)
  ok  8 [chrome] › e2e\lab-04\capture-screenshots.spec.ts:71:7 › Automated Screenshot Evidence Capture for Lab 4 › Capture Admin Dashboard System User Overview (757ms)
  ok  9 [chrome] › e2e\lab-04\capture-screenshots.spec.ts:92:7 › Automated Screenshot Evidence Capture for Lab 4 › Capture Actions Taken Section and Record Action Modal (1.0s)
  ok 10 [chrome] › e2e\lab-04\dashboards.spec.ts:4:7 › E2E-03: Role Dashboards & Metric Drill-Downs (AC-09, AC-10, AC-11 / FR-10 to FR-14) › Requester Dashboard metrics and drill-down into filtered My Tickets (728ms)
  ok 11 [chrome] › e2e\lab-04\dashboards.spec.ts:33:7 › E2E-03: Role Dashboards & Metric Drill-Downs (AC-09, AC-10, AC-11 / FR-10 to FR-14) › IT Staff Dashboard operational counters and drill-down into Queue (705ms)
  ok 12 [chrome] › e2e\lab-04\dashboards.spec.ts:65:7 › E2E-03: Role Dashboards & Metric Drill-Downs (AC-09, AC-10, AC-11 / FR-10 to FR-14) › Administrator Dashboard displays System User Overview and navigates to User Management (774ms)
  ok 13 [chrome] › e2e\lab-04\ticket-resolution.spec.ts:7:7 › E2E-02: Ticket Resolution Gate & Advisory Flag Verification (AC-06, AC-07 / BR-08) › Requester indicates problem resolved -> status held -> Staff sees advisory banner -> Staff resolves (1.7s)

  13 passed (12.8s)
```

**Total Monorepo Automated Tests:** **154 tests passed / 0 failed** across 36 test files.

---

## 5. Test Execution Commands

```bash
# Backend Lab 4 API Suites
cd server && npm test -- tests/lab-04/

# Frontend Lab 4 Component Suites
cd client && npm test -- tests/lab-04/

# Full Monorepo Test Run (Labs 1-4)
cd server && npm test
cd client && npm test

# Playwright E2E Lab 4 Tests
npx playwright test e2e/lab-04/
```
