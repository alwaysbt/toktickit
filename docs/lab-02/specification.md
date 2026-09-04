# Lab 2 Sprint Engineering Specification

## 1. Sprint Goal
Deliver a professional, responsive Requester-facing IT Ticketing MVP for TokTickIT adhering to the Zen Green design system. This increment enables a simulated Development Requester to create support tickets with permitted attachments, view and manage their submitted tickets with full data isolation, inspect read-only ticket details, download active attachments, and perform non-destructive soft-removal with mandatory reasons—establishing a solid full-stack foundation for subsequent authentication and IT staff workflows.

---

## 2. Stakeholder Request Interpretation
The IT department needs to initiate real support intake from campus end users (Requesters). The stakeholder requires:
- A simulated authentication mechanism via a **Development Requester Selector** so engineers can test multi-user ownership and ticket isolation before Lab 3 introduces real authentication.
- A **Create Ticket** experience capturing problem descriptions, category, affected system, requested priority, and permitted supporting attachments.
- A **My Tickets** dashboard enabling requesters to locate, search, filter, sort, and paginate through their own tickets.
- A **Ticket Detail View** providing read-only inspection of ticket data alongside attachment management (downloading active files and soft-removing files with a recorded reason).
- Strict backend and frontend **data isolation** ensuring no Requester can view or alter another Requester's tickets or attachments.
- A consistent, reusable **Zen Green Theme** establishing visual conventions (colors, form controls, badges, states, responsive behavior) for future sprint increments.

---

## 3. Scope

### Included
- **Development Requester Context**: Dropdown selector loading active requesters from PostgreSQL; header indicator displaying active user identity; "Change Requester" action; requester context switching with immediate data refresh.
- **Ticket Creation (Create Mode)**: Single-ticket submission capturing Category, Related System, Requested Priority, Summary, Description, and optional attachments; generation of official unique Ticket Number (`TKT-YYYY-XXXXXX`); default initial status `New`.
- **My Tickets Dashboard**: Paginated table (desktop) and card list (mobile) displaying owned tickets; text search across Ticket Number and Summary; dropdown filtering by Category, Requested Priority, and Current Status; sortable columns (`createdAt`, `ticketNumber`, `requestedPriority`, `currentStatus`, `summary`); clear-filters action; pagination controls; distinct empty and no-results states.
- **Requester Ticket Detail (View Mode)**: Read-only display of all ticket metadata, classification, summary, description, and resolution status; breadcrumb and "Back to My Tickets" navigation.
- **Attachment Lifecycle**: Upload of permitted attachments during creation or from detail view (allowed: JPG/JPEG, PNG, WEBP, PDF; max 5 MB per file; max 5 active attachments per ticket); download of active files; non-destructive soft-removal requiring a mandatory reason; audit display of removed attachment metadata with blocked download/preview.
- **Data Isolation & Ownership Security**: Backend enforcement that all ticket queries, detail reads, attachment uploads, downloads, and soft-removals verify ownership against the active requester.
- **Zen Green UI System**: Reusable component styling, responsive layouts (Desktop $\ge$ 992px, Tablet 768–991px, Mobile < 768px), form validation messages positioned beneath inputs, loading spinners, busy button states, and error handling with form input retention.

### Excluded
- Real authentication and security infrastructure: login/logout flows, passwords, password hashing, session cookies, JWT tokens, user self-registration, and real role-based authorization (deferred to Lab 3).
- IT Staff workflow: IT dashboard, staff ticket queue, claiming or reassigning tickets, modifying IT Priority, or setting ticket ownership (deferred to Lab 3/4).
- Ticket collaboration and history: Public Comments, Internal Notes, and Actions Taken (deferred to Lab 3/4).
- Post-creation ticket lifecycle transitions: advancing status beyond initial `New` (such as `In Progress`, `Resolved`, `Closed`, `Reopened`, or `Cancelled`).
- Administrative functions: Admin management of users, requester profiles, roles, and reference data CRUD.

---

## 4. Functional Requirements

| ID | Statement |
|---|---|
| **FR-01** | The system shall provide a Development Requester Selection screen that queries PostgreSQL and presents all active requesters in a dropdown selector. |
| **FR-02** | The application shell shall display the active Requester's name and department, and provide a "Change Requester" action that switches user context and refreshes requester-specific data. |
| **FR-03** | The system shall redirect unselected sessions attempting to access ticketing routes to the Development Requester Selection screen. |
| **FR-04** | The system shall provide a Create Ticket screen capturing Category, Related System, Requested Priority, Summary, Description, and optional attachments. |
| **FR-05** | The system shall generate a unique official Ticket Number (`TKT-YYYY-XXXXXX`) and assign initial status `New` upon successful ticket submission. |
| **FR-06** | The system shall enforce client-side and server-side validation rules on all Create Ticket fields, displaying inline error messages beneath offending fields and preserving entered values upon network/server failures. |
| **FR-07** | The system shall allow uploading up to 5 attachments per ticket (max 5 MB each; formats: JPG, JPEG, PNG, WEBP, PDF) during ticket creation or on the detail screen. |
| **FR-08** | The system shall provide a My Tickets screen listing only tickets owned by the currently selected Requester. |
| **FR-09** | The My Tickets screen shall support real-time/debounced text search across Ticket Number and Summary, and dropdown filtering by Category, Requested Priority, and Current Status. |
| **FR-10** | The My Tickets screen shall support server-side pagination with configurable page sizes (default 10, options: 5, 10, 20, 50) and column sorting. |
| **FR-11** | The My Tickets screen shall display a friendly Empty State when the requester has no tickets, and a distinct No-Results State with a "Clear Filters" button when filters yield no matches. |
| **FR-12** | The system shall provide a Requester Ticket Detail screen presenting all ticket information in read-only format, clearly separated from attachment operations. |
| **FR-13** | The system shall allow the owning Requester to download binary contents of active attachments. |
| **FR-14** | The system shall allow the owning Requester to soft-remove an active attachment by supplying a mandatory removal reason. Soft-removed files shall remain visible in metadata audit logs but shall be blocked from preview and download (returning HTTP 410 Gone). |
| **FR-15** | The backend API shall enforce ownership verification on every ticket and attachment operation, returning HTTP 403 Forbidden whenever a Requester attempts to query, inspect, download, or alter a resource owned by another Requester. |

---

## 5. Business Rules

| BR ID | Rule Statement |
|---|---|
| **BR-01** | **Unique Ticket Number**: The official Ticket Number is generated server-side upon creation with format `TKT-YYYY-XXXXXX` (where `YYYY` is the creation year and `XXXXXX` is a sequential 6-digit zero-padded number) and must be globally unique. |
| **BR-02** | **Initial Ticket Status**: Every newly created Ticket automatically begins with `currentStatus = "New"`. Status cannot be altered by the Requester. |
| **BR-03** | **Development Requester Testing Nature**: Lab 2 uses a Development Requester selector instead of login. The selected identity is strictly a testing simulation mechanism and must not be treated as real authentication. |
| **BR-04** | **Inactive Requesters**: Requesters with `isActive = false` must not appear in the Development Requester selector and are rejected by the backend if ticket creation is attempted under their ID. |
| **BR-05** | **Ticket Summary Constraints**: Ticket Summary is required, must be trimmed of leading and trailing whitespace, and must contain between 5 and 120 characters. |
| **BR-06** | **Ticket Description Constraints**: Ticket Description is required, must be trimmed of leading and trailing whitespace, and must contain between 10 and 2000 characters. |
| **BR-07** | **Requested Priority Enum**: Allowed values are strictly `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`. Default selection is `MEDIUM`. |
| **BR-08** | **System-Generated Ticket Defaults**: Upon ticket creation, `ticketNumber` is generated, `ticketDate` (`createdAt`) is set to server time, `requesterId` is assigned from session context, `itPriority` defaults to match `requestedPriority`, `ticketOwner` is set to null (displayed as "Unassigned"), and `resolutionSummary` is set to null. |
| **BR-09** | **Attachment Size & Type Limits**: Each attachment must not exceed 5 MB (5,242,880 bytes). Allowed MIME types are strictly `image/jpeg`, `image/png`, `image/webp`, and `application/pdf`. All other types must be rejected immediately. |
| **BR-10** | **Maximum Active Attachments**: A ticket may have at most 5 active (`isRemoved = false`) attachments at any given time across creation and post-creation additions. |
| **BR-11** | **Soft-Removal Enforcement**: Attachment removal is strictly non-destructive. The database record is retained with `isRemoved = true`, recording `removedAt` (timestamp) and `removalReason` (mandatory text, 3 to 255 chars). |
| **BR-12** | **Download & Preview Prohibition on Removed Files**: Soft-removed attachments cannot be downloaded or previewed. API requests to `/api/attachments/:id/download` for soft-removed items return HTTP 410 Gone. |
| **BR-13** | **Requester Data Isolation & Ownership**: A Requester can only query, view, or manage attachments on tickets where `ticket.requesterId == currentRequester.id`. Any direct access to resources owned by another Requester returns HTTP 403 Forbidden. |
| **BR-14** | **Duplicate Submission Prevention**: The Create Ticket submit button must enter a busy state (showing spinner and label "Submitting...") and be disabled during active request processing to prevent accidental double-submission. |
| **BR-15** | **Failure Behavior & Data Retention**: If ticket submission fails due to client validation, network interruption, or server error, all user-entered inputs and attachment selections must be preserved in the form state. |
| **BR-16** | **Search & Filtering Logic**: Text search performs a case-insensitive substring match against `ticketNumber` and `summary`. Category, Priority, and Status filters apply conjunctively (`AND`). Clearing filters resets all criteria to default view. |
| **BR-17** | **Pagination & Sorting Parameters**: Pagination is 1-indexed (`page >= 1`). Allowed `pageSize` values are 5, 10, 20, 50 (default: 10). Invalid page parameters are sanitized safely. Default sorting is `createdAt DESC`, with secondary sort `id DESC`. |
| **BR-18** | **Evolution to Lab 3 Authentication**: The schema and API decouple simulated requester context from core ticket data via foreign key `requesterId`. In Lab 3, `RequesterUser` will map to an authenticated `User` account with password hash and session/JWT tokens without altering Ticket relationships. |

---

## 6. UI Specification Summary

The TokTickIT user interface adheres strictly to the **Zen Green Design System** detailed in [`ui-spec.md`](./ui-spec.md):
- **Color Tokens**:
  - Primary Green (`#006B3C`): App header, primary buttons, brand accents.
  - Secondary Green (`#0B7A46`): Active tabs, hover states, interactive focus rings.
  - Pale Green (`#EAF6EF`): Selected rows, subtle callouts, success backgrounds.
  - Page Background (`#F5F7F6`): Near-white neutral container background.
  - Surface/Cards (`#FFFFFF`): White containers with subtle borders (`#DDE5E0`) and restrained shadow.
  - Text Primary (`#1C2D24`): High-contrast dark charcoal-green for typography.
  - Read-Only Field Shading (`#F1F5F3`): Soft gray-green distinguishing non-editable inputs.
  - State Indicators: Error Dark Red (`#D32F2F`), Warning Amber (`#E65100`), Success Green (`#2E7D32`), Status New Info Blue (`#0277BD`).
- **Required Field & Validation Presentation**: Required inputs display a red asterisk (`*`). Validation messages appear directly below the offending control in `#D32F2F` text, never as a detached generic list at the top.
- **Button Hierarchy**: Primary (solid green), Secondary (neutral outline), Destructive (pale red with red border/text), Disabled (dimmed, cursor not-allowed), and Busy (spinner with active status text).
- **Responsive Layouts**:
  - **Desktop ($\ge$ 992px)**: Centered multi-column grids, full data table with sortable headers, side-by-side metadata cards.
  - **Tablet (768–991px)**: Two-column form layouts, responsive tables with horizontal scroll wrap.
  - **Mobile (< 768px)**: Stacked single-column layouts, tickets rendered as responsive structured cards instead of tables, touch-friendly tap targets ($\ge$ 44px).

---

## 7. Data Changes & Database Increment

### 7.1. Prisma Schema Entities
The PostgreSQL database model supports the required concepts: `RequesterUser`, `Category`, `RelatedSystem`, `Ticket`, and `Attachment`.

```prisma
enum Priority {
  LOW
  MEDIUM
  HIGH
  CRITICAL
}

enum TicketStatus {
  New
  InProgress
  Resolved
  Closed
}

model RequesterUser {
  id         Int      @id @default(autoincrement())
  name       String
  email      String   @unique
  department String
  isActive   Boolean  @default(true)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  tickets    Ticket[]

  @@index([isActive])
}

model Category {
  id        Int      @id @default(autoincrement())
  name      String   @unique
  createdAt DateTime @default(now())

  tickets   Ticket[]
}

model RelatedSystem {
  id          Int      @id @default(autoincrement())
  name        String   @unique
  description String?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())

  tickets     Ticket[]
}

model Ticket {
  id                Int          @id @default(autoincrement())
  ticketNumber      String       @unique
  requesterId       Int
  categoryId        Int
  relatedSystemId   Int
  requestedPriority Priority     @default(MEDIUM)
  itPriority        Priority?
  currentStatus     TicketStatus @default(New)
  ticketOwner       String?
  summary           String       @db.VarChar(120)
  description       String       @db.VarChar(2000)
  resolutionSummary String?      @db.VarChar(2000)
  createdAt         DateTime     @default(now())
  updatedAt         DateTime     @updatedAt

  requester         RequesterUser @relation(fields: [requesterId], references: [id])
  category          Category      @relation(fields: [categoryId], references: [id])
  relatedSystem     RelatedSystem @relation(fields: [relatedSystemId], references: [id])
  attachments       Attachment[]

  @@index([requesterId, createdAt(sort: Desc)])
  @@index([currentStatus])
  @@index([categoryId])
}

model Attachment {
  id            Int       @id @default(autoincrement())
  ticketId      Int
  originalName  String
  storedName    String    @unique
  mimeType      String
  sizeBytes     Int
  isRemoved     Boolean   @default(false)
  removalReason String?   @db.VarChar(255)
  removedAt     DateTime?
  createdAt     DateTime  @default(now())

  ticket        Ticket    @relation(fields: [ticketId], references: [id], onDelete: Cascade)

  @@index([ticketId, isRemoved])
}
```

### 7.2. Database Design Justifications
1. **Compound Index `Ticket(requesterId, createdAt DESC)`**: In TokTickIT Lab 2, all ticket list queries are strictly filtered by `requesterId` and ordered by `createdAt DESC`. This composite index provides an optimal index-scan avoiding expensive table scans and external sort passes.
2. **Soft-Deletion Pattern on `Attachment` (`isRemoved`, `removedAt`, `removalReason`)**: Deleting IT support files outright violates enterprise auditability and compliance standards. Soft-deletion retains file provenance, upload records, and removal rationales while securely blocking retrieval.
3. **Decoupled `RequesterUser` Model**: Encapsulates simulated requester accounts independently from future auth tables, facilitating a frictionless migration to Lab 3's real user accounts.

### 7.3. Required Seed Data
The database seed script (`server/prisma/seed.ts`) is idempotent using `upsert` operations:
- **4 Ticket Categories**:
  1. `Account and Access`
  2. `Hardware`
  3. `Software`
  4. `Network`
- **7 Related Systems**:
  1. `Email` (Corporate Outlook / Exchange)
  2. `Campus Wi-Fi` (Campus wireless network access)
  3. `VPN` (Remote access VPN)
  4. `LEB2 App` (Learning environment platform)
  5. `Grade Submission App` (Faculty grading system)
  6. `Printer` (Office network printers)
  7. `Corporate Laptop` (Assigned laptop hardware & OS)
- **4 Active Development Requesters**:
  1. `Jennifer Anderson` (`jennifer.anderson@example.com`, Marketing)
  2. `Michael Brown` (`michael.brown@example.com`, Engineering)
  3. `Sarah Johnson` (`sarah.johnson@example.com`, Finance)
  4. `David Lee` (`david.lee@example.com`, Operations)
- **1 Inactive Development Requester**:
  1. `Alex Rivera` (`alex.rivera@example.com`, Human Resources, `isActive: false`)

---

## 8. API Contract

Refer to [`api-spec.md`](./api-spec.md) for exhaustive JSON payloads and schemas.

| Method | Endpoint | Description | Status Codes |
|---|---|---|---|
| `GET` | `/api/requesters` | List active development requesters for selector | `200`, `500` |
| `GET` | `/api/categories` | List active ticket categories | `200`, `500` |
| `GET` | `/api/related-systems` | List active related systems | `200`, `500` |
| `POST` | `/api/tickets` | Create a new ticket (with optional attachments) | `201`, `400`, `404`, `500` |
| `GET` | `/api/tickets` | Query paginated tickets owned by active requester | `200`, `400`, `500` |
| `GET` | `/api/tickets/:id` | Fetch complete ticket details for an owned ticket | `200`, `403`, `404`, `500` |
| `POST` | `/api/tickets/:id/attachments` | Upload new attachment to an existing owned ticket | `201`, `400`, `403`, `404`, `409`, `413`, `415`, `500` |
| `GET` | `/api/attachments/:id` | Retrieve metadata for a specific attachment | `200`, `403`, `404`, `500` |
| `GET` | `/api/attachments/:id/download` | Stream binary content of an active attachment | `200`, `403`, `404`, `410`, `500` |
| `PATCH` | `/api/attachments/:id/remove` | Soft-remove an attachment with mandatory reason | `200`, `400`, `403`, `404`, `500` |

---

## 9. Acceptance Criteria

- **AC-01 (Requester Selection Screen)**: Given no Development Requester is selected, when the user visits any application ticket route, then the user is redirected to the Development Requester Selection screen displaying active requesters.
- **AC-02 (Exclude Inactive Requesters)**: Given the Development Requester dropdown is rendered, when inspecting the list, then inactive requesters (e.g., Alex Rivera) are excluded from the options.
- **AC-03 (Requester Identity Persistence)**: Given an active Requester is selected, when navigating between My Tickets and Create Ticket, then the Requester name and department remain visible in the application header.
- **AC-04 (Requester Context Switch)**: Given Requester A is selected and viewing My Tickets, when the user clicks "Change Requester" and selects Requester B, then the application immediately reloads and displays Requester B's tickets.
- **AC-05 (Successful Ticket Submission)**: Given valid Category, Related System, Priority, Summary, and Description, when the Requester submits the form, then one Ticket is saved with status `New`, an official Ticket Number `TKT-YYYY-XXXXXX` is generated, and a success confirmation is displayed.
- **AC-06 (Create Ticket Field Validation)**: Given an empty Summary or Description shorter than 10 characters, when the user attempts submission, then inline field-level error messages appear immediately below each invalid field and the API is not called.
- **AC-07 (Duplicate Submission Prevention)**: Given the user clicks "Submit Ticket", when the network request is pending, then the Submit button enters a disabled busy state with spinner to prevent double submission.
- **AC-08 (Attachment Type Validation)**: Given a file with an unpermitted extension (e.g., `.exe` or `.zip`), when selecting the file, then the file is rejected with an inline validation error and not uploaded.
- **AC-09 (Attachment Size Limit)**: Given a file exceeding 5 MB in size, when selected for upload, then the file is rejected with an inline error explaining the 5 MB ceiling.
- **AC-10 (Active Attachment Ceiling)**: Given a ticket already containing 5 active attachments, when the user attempts to upload a 6th file, then the upload is blocked with a message indicating the maximum limit of 5 active attachments.
- **AC-11 (Data Isolation in My Tickets)**: Given Requester A has created tickets, when Requester B is active, then Requester B's My Tickets view shows only tickets where `requesterId == B.id` and zero tickets belonging to Requester A.
- **AC-12 (My Tickets Text Search)**: Given a list of tickets, when the user types a keyword into the search box matching a ticket number or summary, then the table updates dynamically to display only matching tickets.
- **AC-13 (My Tickets Multi-Criteria Filtering)**: Given a list of tickets, when Category, Priority, or Status filters are selected, then only tickets matching all applied filter criteria are displayed.
- **AC-14 (My Tickets Pagination Controls)**: Given a requester with more tickets than the current page size, when navigating between pages, then the correct subset of tickets is rendered and page indicators update accurately.
- **AC-15 (Empty State vs No-Results State)**: Given a requester with zero tickets, the My Tickets screen displays a welcoming Empty State with a "Create Your First Ticket" button; given an active search matching zero records, a No-Results State is shown with a "Clear Filters" button.
- **AC-16 (Ticket Detail Read-Only View)**: Given an existing ticket owned by the active Requester, when opening the detail screen, then all ticket classification and metadata fields are displayed in read-only format.
- **AC-17 (Active Attachment Download)**: Given an active attachment on an owned ticket, when the user clicks download, then the browser receives the binary file with correct content type and filename headers.
- **AC-18 (Attachment Soft-Removal with Reason)**: Given an active attachment on an owned ticket, when the user clicks Remove, enters a valid removal reason, and confirms, then the attachment is soft-removed, download is blocked, and the reason and timestamp are displayed in the metadata audit log.
- **AC-19 (Blocked Download of Removed File)**: Given a soft-removed attachment, when a direct API request is made to `/api/attachments/:id/download`, then the server responds with HTTP 410 Gone.
- **AC-20 (Cross-Requester Ownership Enforcement)**: Given Ticket 1 owned by Requester A, when Requester B attempts to view `/api/tickets/1`, upload to it, or download its attachments, then the server responds with HTTP 403 Forbidden.
- **AC-21 (Form Retention on Failure)**: Given the backend is unavailable or returns an error during ticket creation, when submission fails, then a safe error alert is displayed and all user-entered form inputs are preserved.
- **AC-22 (Responsive Layout & Accessibility)**: Given viewports from 320px to 1920px, when viewing screens, then no horizontal scroll occurs, form controls are keyboard accessible with visible focus indicators, and mobile views render tickets as touch-friendly cards.

---

## 10. Definition of Done

### 10.1. Part 1: Product Completion
1. **Scope Implementation**: All functional requirements (FR-01 through FR-15) and business rules (BR-01 through BR-18) are fully implemented in frontend and backend.
2. **Acceptance Criteria Verification**: All Acceptance Criteria (AC-01 through AC-22) are covered by traceable automated tests in [`tests.md`](./tests.md).
3. **Automated Test Execution**: All unit, API, UI component, and end-to-end test suites pass with zero failures and zero skipped or commented-out tests on the final `main` branch.
4. **Data Layer Conformance**: Prisma migrations execute cleanly, and the seed script runs idempotently (`npx prisma db seed`) populating all required categories, related systems, active requesters, and inactive requesters.
5. **REST API Adherence**: All 10 endpoints strictly conform to [`api-spec.md`](./api-spec.md), including status codes (`200`, `201`, `400`, `403`, `404`, `409`, `410`, `413`, `415`, `500`).
6. **UI & Responsive Fidelity**: Zen Green theme styles in [`ui-spec.md`](./ui-spec.md) are strictly applied across Desktop ($\ge$ 992px), Tablet (768–991px), and Mobile (< 768px) with no clipping, overlap, or horizontal page scroll.
7. **Resilient Error Handling**: Network failures and validation errors preserve user form entries and present inline, accessible feedback.

### 10.2. Part 2: Course Delivery Requirements
1. **Git & Branch Workflow**: All work developed on dedicated feature branches, integrated into `lab2-staging` via peer-reviewed Pull Requests, and finalized via a single release PR from `lab2-staging` into `main`.
2. **Kanban & Issues Tracking**: GitHub project board tracks all decomposed Sprint 2 issues through Kanban statuses (*Backlog, Specified, Started, PR Review, Fixing, Done*), with all issues in *Done* upon completion.
3. **Peer Review Evidence**: `reviewer.md` contains reviewer identities, PR links, review comments, developer responses, and approval logs.
4. **AI Transparency Log**: `ai-use.md` documents tool configuration, 6–10 key prompts with reflections, and summary of AI assistance.
5. **Single PDF Submission**: Submission PDF prepared with exact section headers "Answer Part 1" through "Answer Part 9" including readable screenshots for Create Mode, My Tickets, Detail/Attachments, and responsive viewports.

---

## 11. Assumptions and Decisions

1. **Development Session Identity Mechanism**: In the absence of session cookies and JWT auth (deferred to Lab 3), the frontend persists the selected `requesterId` in local state/sessionStorage and transmits it to the backend via the `X-Requester-Id` HTTP request header and query parameters.
2. **Read-Only Fields on Ticket Model**: Mockups show `itPriority`, `ticketOwner`, and `resolutionSummary`. In Lab 2, these are provisioned in the database schema as nullable or defaulted fields (`itPriority` defaults to `requestedPriority`, `ticketOwner` defaults to null, `resolutionSummary` defaults to null) so the Requester UI can render them cleanly without implementing IT Staff management.
3. **Attachment Storage Strategy**: Uploaded files are stored on the server filesystem in an isolated `uploads/attachments/` directory using securely generated UUID filenames (`storedName`), while retaining `originalName`, `mimeType`, and `sizeBytes` in PostgreSQL.
4. **Soft-Removal Strategy**: Soft-removal updates the `Attachment` table row (`isRemoved = true`, `removalReason`, `removedAt`). The physical file remains on disk for administrative auditing, but backend endpoints strictly block public streaming (`410 Gone`).
5. **Pagination & Query Sanitization**: Query parameter `page` is 1-indexed. Non-integer or negative page values automatically normalize to `1`. Parameter `pageSize` is clamped to a maximum of `50` to safeguard server memory.
6. **Seed Idempotency**: All seed records use deterministic unique keys (`email` for `RequesterUser`, `name` for `Category` and `RelatedSystem`) executed via Prisma `upsert` so the seed script can be run repeatedly without duplicating data.
7. **Lab 3 Migration Readiness**: `Ticket.requesterId` references `RequesterUser.id`. When Lab 3 introduces credentials, `RequesterUser` will be expanded into or linked with a comprehensive `User` model with password hash and role associations, ensuring zero breaking changes to existing ticket relations.
