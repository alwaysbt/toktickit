# TokTickIT Lab 2 Test Plan & Traceability Matrix

## 1. Test Strategy
Testing follows a **Test-Driven Development (TDD)** approach across four layers:
1. **API / Integration Tests (Supertest & Vitest)**: Verify REST contract adherence, payload validation, status codes, and cross-requester authorization boundaries.
2. **UI Component & State Tests (Testing Library & Vitest)**: Test rendering, user interactions, form validation feedback, loading states, and error resilience in the browser DOM.
3. **End-to-End Tests (Playwright / Flow Tests)**: Test full vertical slice from user selection through ticket creation to detail inspection.
4. **Visual & Responsive Checks**: Verify Zen Green styling, accessibility, and fluid layouts at Desktop ($\ge 992\text{px}$), Tablet ($768\text{px}-991\text{px}$), and Mobile ($< 768\text{px}$) viewports.

---

## 2. Planned Automated Tests

| Test ID | Layer | AC Ref | Description / Test Scenario | Expected Outcome | Automated Test File | Pass / Fail |
|---|---|---|---|---|---|---|
| **API-01** | API | AC-01 | Fetch active requesters (`GET /api/requesters`) | 200 OK, only `isActive = true` returned | `server/tests/lab-02/requesters.api.test.ts` | Planned |
| **API-02** | API | AC-03 | Create valid ticket with all fields (`POST /api/tickets`) | 201 Created, returns unique `TKT-YYYY-XXXXXX` | `server/tests/lab-02/create-ticket.api.test.ts` | Planned |
| **API-03** | API | AC-04 | Create ticket with missing/short summary | 400 Bad Request with field error details | `server/tests/lab-02/create-ticket.api.test.ts` | Planned |
| **API-04** | API | AC-05 | Upload oversized attachment (> 5MB) | 400 Bad Request, file rejected | `server/tests/lab-02/attachments.api.test.ts` | Planned |
| **API-05** | API | AC-06 | List tickets for Requester A vs Requester B | 200 OK, data strictly isolated per `requesterId` | `server/tests/lab-02/my-tickets.api.test.ts` | Planned |
| **API-06** | API | AC-07 | Search tickets by summary keyword | 200 OK, only matching tickets returned | `server/tests/lab-02/my-tickets.api.test.ts` | Planned |
| **API-07** | API | AC-08 | Fetch owned ticket detail (`GET /api/tickets/:id`) | 200 OK with full fields and attachment list | `server/tests/lab-02/ticket-detail.api.test.ts` | Planned |
| **API-08** | API | AC-09 | Soft-remove attachment with reason (`PATCH .../remove`) | 200 OK, `isRemoved = true`, reason saved | `server/tests/lab-02/attachments.api.test.ts` | Planned |
| **API-09** | API | AC-09 | Block download of soft-removed attachment | 410 Gone / 404 Not Found | `server/tests/lab-02/attachments.api.test.ts` | Planned |
| **API-10** | API | AC-10 | Requester B attempts to access Requester A's ticket | 403 Forbidden | `server/tests/lab-02/ticket-detail.api.test.ts` | Planned |
| **UI-01** | UI | AC-01 | Development Requester selector renders and selects user | Updates app state & header user badge | `client/src/tests/lab-02/RequesterSelector.test.tsx` | Planned |
| **UI-02** | UI | AC-04 | Create Ticket validation triggers on empty submit | Displays inline error messages under fields | `client/src/tests/lab-02/CreateTicket.test.tsx` | Planned |
| **UI-03** | UI | AC-03 | Create Ticket submission shows busy state | Submit button disabled with spinner | `client/src/tests/lab-02/CreateTicket.test.tsx` | Planned |
| **UI-04** | UI | AC-06 | My Tickets renders ticket table and badges | Displays formatted rows and status badges | `client/src/tests/lab-02/MyTickets.test.tsx` | Planned |
| **UI-05** | UI | AC-07 | My Tickets search filter updates table rows | Filtered list updates in real-time | `client/src/tests/lab-02/MyTickets.test.tsx` | Planned |
| **UI-06** | UI | AC-09 | Ticket Detail soft-remove prompt requires reason | Reason input enabled and validated | `client/src/tests/lab-02/RequesterTicketDetail.test.tsx`| Planned |
| **UI-07** | UI | AC-11 | API failure during submission preserves form values | Error banner shown, inputs retained | `client/src/tests/lab-02/CreateTicket.test.tsx` | Planned |
| **E2E-01**| E2E | AC-01..08 | Full requester journey: Select User $\to$ Create Ticket $\to$ View in List $\to$ View Detail | Complete flow succeeds with official ticket number | `e2e/lab-02/requester-ticket-flow.spec.ts` | Planned |

---

## 3. Acceptance-Criterion Traceability Matrix

| Acceptance Criterion | Covered By Tests |
|---|---|
| **AC-01** (Requester Selection) | `API-01`, `UI-01`, `E2E-01` |
| **AC-02** (Context Persistence) | `UI-01`, `E2E-01` |
| **AC-03** (Ticket Creation) | `API-02`, `UI-03`, `E2E-01` |
| **AC-04** (Validation Errors) | `API-03`, `UI-02` |
| **AC-05** (Attachment Limits) | `API-04` |
| **AC-06** (Data Isolation) | `API-05`, `UI-04` |
| **AC-07** (Search & Filtering) | `API-06`, `UI-05` |
| **AC-08** (Read-Only Detail) | `API-07`, `E2E-01` |
| **AC-09** (Attachment Soft-Removal) | `API-08`, `API-09`, `UI-06` |
| **AC-10** (Cross-Requester Protection)| `API-10` |
| **AC-11** (Error Form Retention) | `UI-07` |

---

## 4. Responsive & Visual Checklist

- [ ] **Colors**: Header is `#006B3C`, action buttons use Zen Green tokens.
- [ ] **Typography**: Consistent label sizes and high-contrast dark green text.
- [ ] **Form Controls**: Clear red asterisks on required fields; error messages immediately below inputs.
- [ ] **Button States**: Busy spinners display during network requests; disabled buttons visually dimmed.
- [ ] **Desktop ($\ge 992\text{px}$)**: Centered multi-column layout with responsive data tables.
- [ ] **Tablet ($768\text{px}-991\text{px}$)**: Two-column grid wraps cleanly without horizontal scroll.
- [ ] **Mobile ($< 768\text{px}$)**: Stacked inputs and responsive card representation for ticket items.

---

## 5. Test Execution Commands

```bash
# Run server API tests
cd server
npm test

# Run client UI component tests
cd ../client
npm test

# Run End-to-End tests
npm run test:e2e
```
