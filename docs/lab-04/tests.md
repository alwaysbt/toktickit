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
4. **Visual & Responsive Verification:** Viewport testing across Desktop (1280px), Tablet (768px), and Mobile (375px) ensuring zero horizontal scroll and proper touch targets.
5. **Full Regression Suite:** Continuous execution of all test suites from Lab 1, Lab 2, and Lab 3 to prevent regressions.

---

## 2. Requirements & Acceptance Criteria Traceability Matrix

| Test ID | Level | AC / Requirement | What It Tests | Expected Result | Automated Test File | Final Status |
|---|---|---|---|---|---|:---:|
| **API-01** | API | AC-01 / FR-01 | Create valid Action Taken by IT Staff | 201 Created; action saved with `performedById = req.user.id` | `server/tests/lab-04/actions-taken.api.test.ts` | Planned |
| **API-02** | API | AC-02 / FR-03 | Create Action Taken with missing follow-up note when required | 400 Bad Request; field error on `followUpNote` | `server/tests/lab-04/actions-taken.api.test.ts` | Planned |
| **API-03** | API | AC-03 / FR-04 | Requester attempts to create Action Taken | 403 Forbidden; write blocked | `server/tests/lab-04/actions-taken.api.test.ts` | Planned |
| **API-04** | API | AC-04 / FR-04 | Requester fetches Actions Taken for owned ticket | 200 OK; returns action list | `server/tests/lab-04/actions-taken.api.test.ts` | Planned |
| **API-05** | API | AC-04 / FR-04 | Requester fetches Actions Taken for unowned ticket | 403 Forbidden; data isolated | `server/tests/lab-04/actions-taken.api.test.ts` | Planned |
| **API-06** | API | AC-05 / FR-06 | Valid status transition `Open` $\rightarrow$ `In Progress` | 200 OK; status updated to In Progress | `server/tests/lab-04/ticket-workflow.api.test.ts` | Planned |
| **API-07** | API | AC-06 / FR-06 | Invalid status transition `New` $\rightarrow$ `Closed` | 400 Bad Request; transition rejected | `server/tests/lab-04/ticket-workflow.api.test.ts` | Planned |
| **API-08** | API | AC-07 / FR-07 | Requester advisory "Problem Appears Resolved" | 200 OK; `requesterResolved=true`, status remains unchanged | `server/tests/lab-04/ticket-workflow.api.test.ts` | Planned |
| **API-09** | API | AC-08 / FR-08 | Stale status update with outdated `expectedUpdatedAt` | 409 Conflict; update aborted | `server/tests/lab-04/ticket-workflow.api.test.ts` | Planned |
| **API-10** | API | AC-09 / FR-10 | Requester dashboard metrics query | 200 OK; counts strictly match owned tickets | `server/tests/lab-04/requester-dashboard.api.test.ts` | Planned |
| **API-11** | API | AC-10 / FR-12 | Staff dashboard operational counters query | 200 OK; unassigned & assigned metrics match DB | `server/tests/lab-04/staff-dashboard.api.test.ts` | Planned |
| **API-12** | API | AC-10 / FR-11 | Requester attempts `GET /api/dashboard/staff` | 403 Forbidden | `server/tests/lab-04/staff-dashboard.api.test.ts` | Planned |
| **UI-01** | Client | AC-04 / FR-04 | Actions Taken rendering on Ticket Detail for Staff | Displays table and "+ Add Action Taken" CTA | `client/tests/lab-04/ActionsTaken.test.tsx` | Planned |
| **UI-02** | Client | AC-04 / FR-04 | Actions Taken rendering on Ticket Detail for Requester | Displays read-only actions, hides "+ Add Action Taken" | `client/tests/lab-04/ActionsTaken.test.tsx` | Planned |
| **UI-03** | Client | AC-02 / FR-03 | Follow-up checkbox toggle validation | Checking box reveals Follow-up Note input with required validation | `client/tests/lab-04/ActionsTaken.test.tsx` | Planned |
| **UI-04** | Client | AC-05 / FR-09 | Permitted status transition options in UI | Dropdown renders only valid next states | `client/tests/lab-04/TicketWorkflow.test.tsx` | Planned |
| **UI-05** | Client | AC-08 / FR-08 | 409 Conflict handling dialog | Shows reload prompt modal when update collision occurs | `client/tests/lab-04/TicketWorkflow.test.tsx` | Planned |
| **UI-06** | Client | AC-10 / FR-12 | Staff Dashboard metrics and recent list | Renders operational cards and queue activity table | `client/tests/lab-04/StaffDashboard.test.tsx` | Planned |
| **UI-07** | Client | AC-09 / FR-10 | Requester Dashboard metrics and recent list | Renders requester open cards and recent ticket links | `client/tests/lab-04/RequesterDashboard.test.tsx` | Planned |
| **UI-08** | Client | AC-11 / FR-14 | Dashboard drill-down navigation link | Clicking card triggers navigation to filtered list URL | `client/tests/lab-04/StaffDashboard.test.tsx` | Planned |
| **E2E-01** | E2E | AC-01 / FR-01 | Full Action Taken workflow from create to detail view | Action recorded by staff is visible to both staff & requester | `e2e/lab-04/actions-taken-flow.spec.ts` | Planned |
| **E2E-02** | E2E | AC-07 / FR-07 | Resolution Gate end-to-end verification | Requester clicks resolved $\rightarrow$ status held $\rightarrow$ staff confirms | `e2e/lab-04/ticket-resolution.spec.ts` | Planned |
| **E2E-03** | E2E | AC-10 / FR-14 | Role dashboard drill-down and ticket opening | Staff clicks unassigned card $\rightarrow$ filtered queue $\rightarrow$ detail | `e2e/lab-04/dashboards.spec.ts` | Planned |
| **REG-01**| Regress | FR-16 | Lab 1 & 2 Health check and Ticket Creation regression | All Lab 1 and Lab 2 tests pass without regressions | All existing test suites | Planned |
| **REG-02**| Regress | FR-16 | Lab 3 Auth and User Management regression | Password change, staff queue, admin user management pass | All existing test suites | Planned |

---

## 3. Test Execution Commands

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
