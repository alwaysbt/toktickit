# Lab 2 Sprint Engineering Specification

## 1. Sprint Goal
Deliver a responsive, professional Requester-facing IT Ticketing MVP for TokTickIT using the Zen Green design system. The system enables a simulated Development Requester to create support tickets with attachments, view and filter their own ticket list, and inspect ticket details with attachment management (download and soft-removal), while enforcing requester data ownership and isolation.

---

## 2. Stakeholder Request Interpretation
The IT department requires proof that end users (Requesters) can independently submit and track support requests. The solution must provide:
- A simulated authentication mechanism via a **Development Requester Selector**.
- A **Ticket Submission Form** capturing categorization, affected system, priority, description, and supporting file attachments.
- A **My Tickets Dashboard** allowing requesters to search, filter, sort, and paginate through their submitted tickets.
- A **Ticket Detail View** displaying ticket metadata in read-only format with attachment inspection, download, and soft-deletion capabilities.
- Strict data isolation ensuring Requesters only see and manage their own tickets.

---

## 3. Scope

### Included in Lab 2
- **Development Requester Context**: Active requester dropdown selector, switching requesters, persistent session simulation in frontend state.
- **Ticket Creation**: Form validation, category & related system selection, priority assignment, summary/description inputs, unique ticket number generation (`TKT-YYYY-XXXXXX`).
- **Attachment Lifecycle**: File upload (max 5 files, 5MB max each, formats: JPG, PNG, WEBP, PDF), soft-removal with mandatory reason, metadata retention, and download protection for removed items.
- **My Tickets List**: Paginated table/card view, server-side search (by ticket number or summary), filtering (by category, priority, status), and sorting.
- **Ticket Detail**: Read-only display of ticket fields, active attachment list, removed attachment audit metadata.
- **Zen Green UI**: Cohesive theme, responsive design (Desktop $\ge$ 992px, Tablet 768–991px, Mobile < 768px), accessible form controls, loading/empty/error states.

### Excluded from Lab 2
- Real authentication, passwords, sessions, JWT tokens, and user registration.
- IT Staff queues, ticket assignment, owner reassignment, and IT Priority changes.
- Ticket lifecycle progression beyond initial status (`New`).
- Ticket collaboration features (Public Comments, Internal Notes, Actions Taken).
- Administrator user management and reference data CRUD.

---

## 4. Functional Requirements (FR)

| ID | Description |
|---|---|
| **FR-01** | The system shall provide a Development Requester Selector listing all active requesters loaded from PostgreSQL. |
| **FR-02** | The system shall display the currently selected Requester in the application header with a quick action to switch requesters. |
| **FR-03** | The system shall allow a Requester to create a ticket by selecting a Category, Related System, Requested Priority, and entering a Summary and Description. |
| **FR-04** | The system shall generate a unique, non-guessable official Ticket Number upon successful ticket creation (e.g., `TKT-2026-000123`). |
| **FR-05** | The system shall allow up to 5 attachments per ticket during creation or on the detail screen (allowed formats: JPG, JPEG, PNG, WEBP, PDF; max size 5 MB per file). |
| **FR-06** | The system shall provide a My Tickets screen listing only tickets belonging to the currently active Requester. |
| **FR-07** | The My Tickets screen shall support text search (by ticket number or summary) and filtering by Category, Priority, and Status. |
| **FR-08** | The My Tickets screen shall support server-side pagination with configurable page sizes and page navigation controls. |
| **FR-09** | The system shall provide a Ticket Detail screen showing complete, read-only ticket details and attachment history. |
| **FR-10** | The system shall allow the owning Requester to soft-remove an attachment by providing a removal reason. Soft-removed files must be blocked from preview and download. |
| **FR-11** | The system shall reject any request to view or modify tickets or attachments belonging to another Requester (HTTP 403 / 404). |

---

## 5. Business Rules (BR)

| BR ID | Rule Statement |
|---|---|
| **BR-01** | The official Ticket Number is generated server-side upon creation with format `TKT-YYYY-XXXXXX` and must be globally unique. |
| **BR-02** | Every newly created Ticket automatically starts with `currentStatus = "New"`. |
| **BR-03** | Development Requester selection is a testing mechanism only and does not perform cryptographic authentication or token validation. |
| **BR-04** | Inactive Requesters (`isActive = false`) must not appear in the Development Requester selector and cannot create tickets. |
| **BR-05** | Ticket Summary is required, trimmed of leading/trailing whitespace, and must be between 5 and 120 characters. |
| **BR-06** | Ticket Description is required, trimmed of leading/trailing whitespace, and must be between 10 and 2000 characters. |
| **BR-07** | Allowed Requested Priority values are strictly: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`. |
| **BR-08** | Attachment files must not exceed 5 MB (5,242,880 bytes). Total active attachments per ticket must not exceed 5. |
| **BR-09** | Allowed attachment MIME types are strictly `image/jpeg`, `image/png`, `image/webp`, and `application/pdf`. |
| **BR-10** | Attachment removal is strictly non-destructive (soft-removal). The record remains in the database with `isRemoved = true`, recording `removalReason` and `removedAt`. |
| **BR-11** | Soft-removed attachments cannot be downloaded or previewed; API download requests for removed files must return HTTP 410 Gone or 404 Not Found. |
| **BR-12** | A Requester can only query, view, or manage attachments on tickets where `ticket.requesterId == currentRequester.id`. Cross-requester access returns HTTP 403 Forbidden. |
| **BR-13** | When a form submission fails due to a network or server error, all user-entered inputs must be preserved in the form state. |

---

## 6. UI Specification Summary
The interface adheres strictly to the **Zen Green Theme** defined in [`ui-spec.md`](./ui-spec.md):
- **Header**: Primary green (`#006B3C`), White brand typography, active page link indicators, Requester switcher dropdown.
- **Card Surfaces**: Pure white with subtle neutral border (`#DDE5E0`) and soft shadow.
- **Form Controls**: Top-aligned labels with red asterisks for required fields (`*`), consistent input height, clear inline validation errors positioned immediately below fields.
- **Badges**: Standardized color tokens for Status (`New`: info blue, `In Progress`: amber, `Resolved`: green) and Priority (`Low`: gray/neutral, `Medium`: amber, `High`/`Critical`: red).
- **Responsive Layout**: Fluid transition between desktop table layout and stacked mobile card views.

---

## 7. Data Changes & Schema Increment

### Prisma Schema Entities
1. **`RequesterUser`**: Stores development user accounts (`id`, `name`, `email`, `department`, `isActive`, `createdAt`).
2. **`Category`**: Service request categories (`id`, `name`, `createdAt`).
3. **`RelatedSystem`**: Impacted systems/services (`id`, `name`, `description`, `isActive`, `createdAt`).
4. **`Ticket`**: Support requests (`id`, `ticketNumber`, `requesterId`, `categoryId`, `relatedSystemId`, `summary`, `description`, `requestedPriority`, `currentStatus`, `createdAt`, `updatedAt`).
5. **`Attachment`**: File metadata (`id`, `ticketId`, `originalName`, `storedName`, `mimeType`, `sizeBytes`, `isRemoved`, `removalReason`, `removedAt`, `createdAt`).

### Database Indexing Justification
- `Ticket(ticketNumber)`: Unique index for fast lookup.
- `Ticket(requesterId, createdAt)`: Compound index to optimize requester-filtered, date-sorted queries for "My Tickets".
- `Attachment(ticketId, isRemoved)`: Filtered index for fast lookup of active ticket attachments.

---

## 8. API Contract Summary

Refer to [`api-spec.md`](./api-spec.md) for complete payload schemas.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/requesters` | List active development requesters for selection |
| `GET` | `/api/categories` | List active ticket categories |
| `GET` | `/api/related-systems` | List active related systems |
| `POST` | `/api/tickets` | Create a new ticket (with optional attachments) |
| `GET` | `/api/tickets` | Query paginated tickets for the selected requester |
| `GET` | `/api/tickets/:id` | Get ticket detail for an owned ticket |
| `POST` | `/api/tickets/:id/attachments` | Upload new attachment to existing ticket |
| `GET` | `/api/attachments/:id/download` | Download an active attachment file |
| `PATCH` | `/api/attachments/:id/remove` | Soft-remove an attachment with reason |

---

## 9. Acceptance Criteria (AC)

- **AC-01 (Requester Selection)**: Given the user opens the application with no requester selected, when navigating to any ticket screen, then the Development Requester Selection screen is displayed.
- **AC-02 (Requester Context Persistence)**: Given an active requester is selected, when navigating between My Tickets and Create Ticket, then the active requester identity persists in the application header.
- **AC-03 (Successful Ticket Creation)**: Given a valid Category, Related System, Priority, Summary, and Description, when the Requester submits the form, then a new Ticket is persisted with status `New`, an official Ticket Number is generated, and a success confirmation is shown.
- **AC-04 (Create Ticket Validation Failure)**: Given a form submission with an empty summary or description under minimum length, when the user clicks Submit, then field-specific error messages are displayed and the API is not invoked.
- **AC-05 (Attachment Size & Type Limits)**: Given a file exceeding 5MB or with an invalid extension (e.g. `.exe`), when the user attempts upload, then an inline error is displayed and the file is rejected.
- **AC-06 (Data Isolation in My Tickets)**: Given Requester A has created tickets, when Requester B is selected in the application, then Requester B's My Tickets view shows only tickets belonging to Requester B and none belonging to Requester A.
- **AC-07 (Search & Filtering)**: Given a list of tickets, when the user types a search query or selects a priority filter, then the ticket list updates dynamically to show matching records only.
- **AC-08 (Ticket Detail Read-Only View)**: Given an existing ticket owned by the active Requester, when opening the ticket detail screen, then all ticket fields are displayed in read-only format.
- **AC-09 (Attachment Soft-Removal)**: Given an active attachment on an owned ticket, when the user clicks Remove, enters a mandatory removal reason, and confirms, then the attachment state changes to soft-removed, download is disabled, and the removal reason is visible.
- **AC-10 (Unauthorized Cross-Requester Detail Access)**: Given a ticket belonging to Requester A, when Requester B attempts to fetch `/api/tickets/:id` for Requester A's ticket, then the API responds with HTTP 403 Forbidden.
- **AC-11 (Preserve Form Data on Server Error)**: Given the backend server is stopped, when the Requester submits a ticket, then an API connection error is shown and all entered form values remain intact.

---

## 10. Product Definition of Done (DoD)
1. All Functional Requirements (FR-01 to FR-11) and Business Rules (BR-01 to BR-13) are implemented.
2. All Acceptance Criteria (AC-01 to AC-11) are mapped to passing automated tests in [`tests.md`](./tests.md).
3. Prisma migrations and seed scripts execute cleanly and idempotently (`npx prisma migrate dev && npx prisma db seed`).
4. Backend API adheres strictly to [`api-spec.md`](./api-spec.md) and returns correct HTTP status codes.
5. Frontend adheres to [`ui-spec.md`](./ui-spec.md) Zen Green styling across Desktop, Tablet, and Mobile viewports.
6. Zero console errors and zero skipped/disabled test cases.
7. Peer review records completed in `reviewer.md` and AI prompts documented in `ai-use.md`.
