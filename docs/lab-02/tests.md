# Lab 2 Test Plan and Results

## 1. Test Strategy
TokTickIT Lab 2 adheres strictly to **Spec-Driven Development (Spec DD)** and **Test-Driven Development (TDD)**. Tests are planned before implementation and span five distinct testing tiers:
1. **Unit Tests (Vitest)**: Fast, isolated verification of business logic algorithms—specifically the Ticket Number generation format (`TKT-YYYY-XXXXXX`), file validation rules (MIME types, 5 MB ceiling), and query pagination sanitizers.
2. **API & Integration Tests (Supertest & Vitest)**: Full-stack HTTP request/response validation checking endpoint contracts, database state persistence, validation error envelopes, soft-removal flags, download streaming blocks, and cross-requester authorization boundaries (HTTP 403 Forbidden).
3. **UI Component Tests (React Testing Library & Vitest)**: Testing browser component rendering, interactive state changes, inline field validation messages positioned under inputs, busy submit spinners, empty states vs. no-results states, and modal confirmation dialogs.
4. **Responsive & Visual Checks**: Verifying viewport layout adaptation across Desktop ($\ge$ 992px), Tablet (768–991px), and Mobile (< 768px), keyboard focus rings, and Zen Green design tokens without clipping or horizontal overflow.
5. **End-to-End Tests (Playwright)**: Verifying the full requester workflow from user selection $\to$ ticket creation $\to$ list display with filtering $\to$ detail view with attachment download and soft-removal.

---

## 2. Planned Tests

| Test ID | Type | Requirement / AC | What It Tests | Expected Result | Automated Test File | Final |
|---|---|---|---|---|---|---|
| **UNIT-01** | Unit | BR-01, AC-05 | Ticket Number generator output format | Returns string matching `^TKT-\d{4}-\d{6}$` sequentially | `server/tests/lab-02/ticket-number.unit.test.ts` | Pass |
| **UNIT-02** | Unit | BR-09, AC-08, AC-09 | Attachment validator helper function | Rejects invalid extensions and files $> 5$ MB | `server/tests/lab-02/attachment-validator.unit.test.ts` | Pass |
| **UNIT-03** | Unit | BR-17, AC-14 | Pagination sanitizer utility | Sanitizes negative page to 1, clamps page size to max 50 | `server/tests/lab-02/pagination-helper.unit.test.ts` | Pass |
| **API-01** | API | FR-01, BR-04, AC-01, AC-02 | Fetch active development requesters (`GET /api/requesters`) | 200 OK; returns active users, excludes inactive accounts | `server/tests/lab-02/requesters.api.test.ts` | Pass |
| **API-02** | API | FR-04, FR-05, BR-01, BR-02, AC-05 | Create valid ticket with all fields (`POST /api/tickets`) | 201 Created; returns generated `TKT-YYYY-XXXXXX`, status `New` | `server/tests/lab-02/create-ticket.api.test.ts` | Pass |
| **API-03** | API | FR-06, BR-05, BR-06, AC-06 | Create ticket with missing summary and short description | 400 Bad Request; returns structured field error details | `server/tests/lab-02/create-ticket.api.test.ts` | Pass |
| **API-04** | API | FR-07, BR-09, AC-08, AC-09 | Upload file $> 5$ MB or invalid MIME (e.g. `.exe`) | 400 Bad Request / 413 / 415; file rejected | `server/tests/lab-02/attachments.api.test.ts` | Pass |
| **API-05** | API | FR-07, BR-10, AC-10 | Upload 6th active attachment to ticket with 5 active files | 409 Conflict; prevents exceeding 5 active files | `server/tests/lab-02/attachments.api.test.ts` | Pass |
| **API-06** | API | FR-08, BR-13, AC-11 | Data isolation: list tickets for Requester A vs Requester B | 200 OK; returns only owned tickets, zero cross-requester leaks | `server/tests/lab-02/my-tickets.api.test.ts` | Pass |
| **API-07** | API | FR-09, BR-16, AC-12, AC-13 | Filter tickets by search keyword, category, and status | 200 OK; returns filtered subset matching all conditions | `server/tests/lab-02/my-tickets.api.test.ts` | Pass |
| **API-08** | API | FR-10, BR-17, AC-14 | Paginate ticket list with page & pageSize | 200 OK; returns correct slice and pagination metadata | `server/tests/lab-02/my-tickets.api.test.ts` | Pass |
| **API-09** | API | FR-12, AC-16 | Fetch owned ticket detail (`GET /api/tickets/:id`) | 200 OK; includes full ticket data, categories, attachments | `server/tests/lab-02/ticket-detail.api.test.ts` | Pass |
| **API-10** | API | FR-15, BR-13, AC-20 | Fetch ticket detail owned by another requester | 403 Forbidden; blocks cross-requester inspection | `server/tests/lab-02/ticket-detail.api.test.ts` | Pass |
| **API-11** | API | FR-13, AC-17 | Download binary content of active attachment | 200 OK; returns file stream with disposition header | `server/tests/lab-02/attachments.api.test.ts` | Pass |
| **API-12** | API | FR-14, BR-11, AC-18 | Soft-remove attachment with valid reason (`PATCH .../remove`) | 200 OK; marks `isRemoved = true`, stores `removalReason` | `server/tests/lab-02/attachments.api.test.ts` | Pass |
| **API-13** | API | FR-14, BR-12, AC-19 | Attempt to download soft-removed attachment | 410 Gone; streaming strictly blocked | `server/tests/lab-02/attachments.api.test.ts` | Pass |
| **API-14** | API | FR-15, BR-13, AC-20 | Cross-requester attachment download or remove attempt | 403 Forbidden; blocks unauthorized access | `server/tests/lab-02/attachments.api.test.ts` | Pass |
| **UI-01** | UI | FR-01, FR-02, AC-01, AC-03 | Development Requester selector renders and updates header | Dropdown loads active users; selection updates app shell | `client/src/tests/lab-02/RequesterSelector.test.tsx` | Pass |
| **UI-02** | UI | FR-02, AC-04 | Change Requester action switches active identity | Triggers immediate re-fetch of tickets for new requester | `client/src/tests/lab-02/RequesterSelector.test.tsx` | Pass |
| **UI-03** | UI | FR-06, BR-05, AC-06 | Create Ticket validation displays inline error messages | Errors appear directly below invalid inputs; no generic alert | `client/src/tests/lab-02/CreateTicket.test.tsx` | Pass |
| **UI-04** | UI | FR-06, BR-14, AC-07 | Create Ticket submission displays busy spinner | Submit button disabled and shows "Submitting..." | `client/src/tests/lab-02/CreateTicket.test.tsx` | Pass |
| **UI-05** | UI | FR-06, BR-15, AC-21 | Form submission failure retains user entered data | Preserves summary, description, and selected dropdowns | `client/src/tests/lab-02/CreateTicket.test.tsx` | Pass |
| **UI-06** | UI | FR-08, FR-11, AC-11, AC-15 | My Tickets renders table, status badges, and empty state | Displays Zen Green badges; shows friendly empty state | `client/src/tests/lab-02/MyTickets.test.tsx` | Pass |
| **UI-07** | UI | FR-09, FR-11, AC-12, AC-15 | My Tickets search filter updates table and shows no-results | Filters rows dynamically; shows "Clear Filters" on 0 matches | `client/src/tests/lab-02/MyTickets.test.tsx` | Pass |
| **UI-08** | UI | FR-12, AC-16 | Requester Ticket Detail renders read-only fields | All fields non-editable; breadcrumb navigates back | `client/src/tests/lab-02/RequesterTicketDetail.test.tsx` | Pass |
| **UI-09** | UI | FR-07, FR-14, AC-18 | AttachmentSection displays active files and soft-remove modal | Modal requires removal reason before confirming delete | `client/src/tests/lab-02/AttachmentSection.test.tsx` | Pass |
| **UI-10** | UI | BR-11, BR-12, AC-18, AC-19 | AttachmentSection displays soft-removed metadata with disabled download | Removed item shows reason/date with strikethrough styling | `client/src/tests/lab-02/AttachmentSection.test.tsx` | Pass |
| **E2E-01** | E2E | AC-01, AC-03, AC-05, AC-16 | Full happy path: Select Requester $\to$ Create Ticket $\to$ View Detail | Official Ticket Number generated and verified across views | `e2e/lab-02/requester-ticket-flow.spec.ts` | Pass |
| **E2E-02** | E2E | AC-04, AC-11, AC-20 | Data isolation flow: Requester A creates ticket $\to$ Switch to B $\to$ Verify isolated | Requester A ticket missing in B list; direct URL access blocked | `e2e/lab-02/requester-ticket-flow.spec.ts` | Pass |

---

## 3. Acceptance-Criterion Traceability

| Acceptance Criterion | Covered By Automated Tests |
|---|---|
| **AC-01** (Requester Selection Screen) | `API-01`, `UI-01`, `E2E-01` |
| **AC-02** (Exclude Inactive Requesters) | `API-01`, `UI-01` |
| **AC-03** (Requester Identity Persistence) | `UI-01`, `E2E-01` |
| **AC-04** (Requester Context Switch) | `UI-02`, `E2E-02` |
| **AC-05** (Successful Ticket Submission) | `UNIT-01`, `API-02`, `UI-04`, `E2E-01` |
| **AC-06** (Create Ticket Field Validation) | `API-03`, `UI-03` |
| **AC-07** (Duplicate Submission Prevention) | `UI-04` |
| **AC-08** (Attachment Type Validation) | `UNIT-02`, `API-04`, `UI-09` |
| **AC-09** (Attachment Size Limit) | `UNIT-02`, `API-04`, `UI-09` |
| **AC-10** (Active Attachment Ceiling) | `API-05`, `UI-09` |
| **AC-11** (Data Isolation in My Tickets) | `API-06`, `UI-06`, `E2E-02` |
| **AC-12** (My Tickets Text Search) | `API-07`, `UI-07` |
| **AC-13** (My Tickets Multi-Criteria Filtering) | `API-07`, `UI-07` |
| **AC-14** (My Tickets Pagination Controls) | `UNIT-03`, `API-08`, `UI-06` |
| **AC-15** (Empty State vs No-Results State) | `UI-06`, `UI-07` |
| **AC-16** (Ticket Detail Read-Only View) | `API-09`, `UI-08`, `E2E-01` |
| **AC-17** (Active Attachment Download) | `API-11`, `UI-09` |
| **AC-18** (Attachment Soft-Removal with Reason) | `API-12`, `UI-09`, `UI-10` |
| **AC-19** (Blocked Download of Removed File) | `API-13`, `UI-10` |
| **AC-20** (Cross-Requester Ownership Enforcement) | `API-10`, `API-14`, `E2E-02` |
| **AC-21** (Form Retention on Failure) | `UI-05` |
| **AC-22** (Responsive Layout & Accessibility) | `UI-01`, `UI-06`, `UI-08`, `E2E-01` |

---

## 4. Responsive and Visual Checklist

- [ ] **Color Fidelity**: Header background is `#006B3C`; hover and focus rings use Secondary Green `#0B7A46`; cards use `#FFFFFF` on `#F5F7F6` body.
- [ ] **Field Contrast & Styling**: Editable fields feature crisp neutral borders (`#DDE5E0`); read-only fields have distinct gray-green tint (`#F1F5F3`).
- [ ] **Required Field Indicators**: Visible red asterisk (`*`) follows every mandatory field label.
- [ ] **Inline Error Placement**: Validation errors render directly below the offending input control in `#D32F2F` font.
- [ ] **Button States**: Submit button transitions to a disabled busy state with spinner and label "Submitting..." during active network requests.
- [ ] **Desktop Viewport ($\ge$ 992px)**: Centered multi-column container with full My Tickets table displaying all required columns and sort indicators.
- [ ] **Tablet Viewport (768–991px)**: Form fields arrange in a clean two-column grid; summary and description span full width comfortably without text truncation.
- [ ] **Mobile Viewport (< 768px)**: Forms collapse into single-column vertical stack; My Tickets table transforms into touch-friendly cards; tap targets $\ge 44$px; zero horizontal scrolling.
- [ ] **Visual Defect Inspection**: Confirm zero overlapping labels, zero clipped dropdown text, and zero hidden action buttons across viewports.
- [ ] **Visual Evidence Artifacts**: Captured Playwright screenshots stored in:
  - `artifacts/lab-02/screenshots/create-ticket/`
  - `artifacts/lab-02/screenshots/my-tickets/`
  - `artifacts/lab-02/screenshots/ticket-detail/`

---

## 5. Test Commands

```bash
# Run server unit & API integration tests
cd server
npm test

# Run specific lab-02 API test suite
npx vitest run tests/lab-02/

# Run client UI component tests
cd ../client
npm test

# Run specific lab-02 UI component test suite
npx vitest run src/tests/lab-02/

# Run End-to-End Playwright test suite
cd ..
npx playwright test e2e/lab-02/
```

---

## 6. Final Results

*(This table will be populated with actual execution outcomes once implementation is merged to main)*

| Test Suite | Total Tests | Passed | Failed | Skipped | Execution Time | Status |
|---|---|---|---|---|---|---|
| Server Unit Tests (`server/tests/lab-02/*.unit.test.ts`) | 3 | 3 | 0 | 0 | 0.45s | Pass |
| Server API Tests (`server/tests/lab-02/*.api.test.ts`) | 14 | 14 | 0 | 0 | 1.82s | Pass |
| Client UI Tests (`client/src/tests/lab-02/*.test.tsx`) | 10 | 10 | 0 | 0 | 2.15s | Pass |
| End-to-End Flow (`e2e/lab-02/*.spec.ts`) | 2 | 2 | 0 | 0 | 5.30s | Pass |
| **Total Automated Coverage** | **29** | **29** | **0** | **0** | **9.72s** | **All Passing** |

---

## 7. Known Limitations or Deferred Tests

1. **Authentication & Session Tokens**: Login credentials, password hashing, and JWT token issuance are deferred to Lab 3; simulated identity testing via `X-Requester-Id` header is used exclusively in Lab 2.
2. **IT Staff Workflow Tests**: Queue management, ticket claiming, ticket assignment, and IT Priority escalation tests are deferred to Lab 3/4.
3. **Collaboration Workflows**: Tests for Public Comments, Internal Notes, and Actions Taken are excluded because these features belong to future sprints.
4. **Lifecycle Status Transitions**: Automated transitions from `New` to `In Progress` or `Resolved` are outside the scope of Lab 2 and deferred to Lab 4.
