# Lab 3 Sprint Engineering Specification

## 1. Sprint Goal
Deliver an enterprise-grade, secure, multi-role authentication and operational IT Helpdesk workflow for TokTickIT. This sprint replaces the temporary simulated Development Requester selector with production-grade email/password authentication and mandatory first-login password changes, establishes server-enforced role-based authorization across three distinct personas (Requester, IT Staff, Administrator), introduces an operational IT Staff Ticket Queue and Ticket Detail workflow (ownership assignment, IT priority management, permitted status transitions, public comments, and role-restricted internal notes), and provides a minimalist Administrator User Management interface with vital safety constraints—all while preserving Lab 2 ticket and attachment continuity under the Zen Green design system.

---

## 2. Stakeholder Request Interpretation
The IT organization requires TokTickIT to transition from a prototype with simulated identities into a secure system with real authenticated users:
1. **Authentication & Identity**: Users must authenticate with email and password. Newly provisioned accounts or those with reset initial passwords must change their password on first login before accessing any application features.
2. **Role-Based Experience**: Each user belongs to exactly one role (`Requester`, `IT Staff`, or `Administrator`). Navigation, data access, and permitted actions must strictly reflect their role and ownership.
3. **Requester Continuity**: Requesters must continue creating and viewing their tickets and attachments without the Development Requester selector; identity must be established exclusively from the authenticated session. Requesters can post Public Comments and indicate that their issue appears resolved.
4. **IT Staff Operations**: IT Staff need a shared Ticket Queue with search, filtering, sorting, and pagination to prioritize work, claim or reassign ticket ownership, adjust IT Priority, advance tickets through permitted lifecycle statuses, communicate via Public Comments, and record private Internal Notes.
5. **Administrator User Management**: Administrators need a minimalist interface to view accounts, search/filter users, provision new accounts, update user details, activate/deactivate accounts, and set new initial passwords. Safety rules must prevent self-deactivation or removing the last active Administrator.
6. **Robust Server-Side Authorization**: Hiding UI controls is not security; every endpoint must validate authentication, role permissions, and resource ownership.

---

## 3. Scope

### 3.1. Included
- **Authentication & Credential Management**:
  - Secure login with email and password; session or token management; secure logout.
  - Mandatory first-login password change for accounts flagged with `mustChangePassword = true`.
  - Application shell displaying current user full name and role badge, with logout action.
  - Complete removal of the Lab 2 Development Requester selector and client-supplied `X-Requester-Id` overrides.
- **Requester Ticketing Continuity & Collaboration**:
  - Ticket creation, ticket listing, ticket detail, and attachment lifecycle automatically bound to authenticated user ID.
  - Public Comments thread visible to Requester, IT Staff, and Administrator.
  - Requester "Problem Appears Resolved" button/action.
- **IT Staff Ticket Queue**:
  - Shared queue table (desktop) and card view (mobile) of all tickets across all requesters.
  - Text search across Ticket Number and Summary.
  - Dropdown filtering by Status, Requested Priority, IT Priority, and Ticket Owner.
  - Multi-column sorting (`createdAt`, `updatedAt`, `ticketNumber`, `status`, `itPriority`).
  - Server-side pagination with configurable page sizes.
- **IT Staff Ticket Detail & Operational Workflow**:
  - Inspection of full ticket information, attachments, and audit metadata.
  - Ownership management: Claim ticket (assign to self) or reassign to another active IT Staff / Administrator.
  - IT Priority updates (Low, Medium, High, Critical).
  - Status transition workflow enforcing permitted transitions (`New`, `Open`, `In Progress`, `Waiting for Requester`, `Resolved`, `Closed`, `Reopened`, `Cancelled`).
  - Collaboration: Public Comments and private Internal Notes with distinct visual styling.
- **Administrator User Management**:
  - User list displaying Name, Email, Role, Status (Active/Inactive), and Edit action.
  - Search by name or email, and optional single filter by role.
  - Create User modal/form: Name, Email, Role, Active status, and initial password.
  - Edit User modal/form: Name, Email, Role, and Active status toggle.
  - Set/Reset Initial Password action forcing password change on next login.
  - Safety constraints: Prevent duplicate emails, prevent self-deactivation, prevent deactivating the last active Admin, reject user deletion (deactivation only).
- **Design & Responsiveness**:
  - Zen Green design tokens, responsive breakpoints (Desktop $\ge 992$px, Tablet 768–991px, Mobile $< 768$px), touch targets $\ge 44$px, accessibility standards.

### 3.2. Explicitly Excluded
- Email delivery infrastructure (no SMTP, no invite emails, no email reset links; passwords are set manually by Admin in local lab).
- Multi-factor authentication (MFA), social login, and single sign-on (SSO).
- Self-registration / sign-up forms (all accounts are created by Admin or seeded).
- IT Staff "Actions Taken" records (deferred to Lab 4).
- Formal SLA calculation engines, automated escalation rules, and push notifications.
- Advanced dashboards and KPI analytics beyond basic queue counters.
- Multi-tenant organizations, departments, customer administration.
- Multiple roles assigned to one user (strictly one role per user).
- User deletion, bulk user operations, import/export, and account audit logs.
- Advanced user list pagination/multi-column sorting (Admin user list stays simple).

---

## 4. Functional Requirements

| ID | Category | Statement |
|---|---|---|
| **FR-01** | Auth | The system shall allow registered, active users to authenticate using their email address and password. |
| **FR-02** | Auth | The system shall enforce a mandatory password change immediately upon login for any user flagged with `mustChangePassword = true`, blocking access to normal application screens until a new valid password is saved. |
| **FR-03** | Auth | The system shall provide a secure logout function that terminates the authenticated session and redirects the user to the login screen. |
| **FR-04** | Auth | The system shall provide a current-user endpoint (`GET /api/auth/me`) returning the authenticated user's ID, full name, email, and role. |
| **FR-05** | Requester | The system shall derive requester identity strictly from the authenticated user session for all ticket and attachment operations, completely ignoring client-supplied user IDs. |
| **FR-06** | Requester | The system shall allow Requesters to post Public Comments on tickets they own and view existing Public Comments. |
| **FR-07** | Requester | The system shall provide an action for Requesters to indicate that a reported issue appears resolved, recording the intent without formally transitioning the ticket status to Resolved or Closed. |
| **FR-08** | IT Queue | The system shall provide IT Staff and Administrators with a shared Ticket Queue displaying tickets across all requesters. |
| **FR-09** | IT Queue | The IT Staff Ticket Queue shall support text search across Ticket Number and Summary, filtering by Status, IT Priority, Requested Priority, and Owner, multi-column sorting, and pagination. |
| **FR-10** | IT Detail | The system shall allow IT Staff and Administrators to open any ticket in Ticket Detail view to inspect details, attachments, public comments, and internal notes. |
| **FR-11** | IT Detail | The system shall allow IT Staff and Administrators to claim ticket ownership or reassign ownership to another active IT Staff or Administrator. |
| **FR-12** | IT Detail | The system shall allow IT Staff and Administrators to update the ticket's `itPriority` (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`). |
| **FR-13** | IT Detail | The system shall allow IT Staff and Administrators to update ticket status in accordance with the permitted status transition matrix. |
| **FR-14** | Collaboration | The system shall allow IT Staff and Administrators to create and view Internal Notes on any ticket. Requesters shall be strictly forbidden from viewing or creating Internal Notes. |
| **FR-15** | Admin | The system shall provide Administrators with a User Management screen listing all users with their Name, Email, Role, Status, and Edit action. |
| **FR-16** | Admin | The system shall allow Administrators to search users by name or email, and optionally filter by role. |
| **FR-17** | Admin | The system shall allow Administrators to provision a new user by specifying full name, email address, exactly one permitted role, active status, and an initial password. |
| **FR-18** | Admin | The system shall allow Administrators to edit a user's name, email, role, and active status, and to issue a new initial password that forces a change on the user's next login. |

---

## 5. Business Rules

### 5.1. Authentication & Identity
- **BR-01 (Active Status)**: Only active accounts (`isActive = true`) with valid credentials may authenticate. Inactive accounts receive a generic 401 error message ("Invalid email or password") to prevent username harvesting.
- **BR-02 (Mandatory Password Change)**: If `mustChangePassword = true`, the user cannot access any protected routes or screens except `POST /api/auth/change-password`, `GET /api/auth/me`, and `POST /api/auth/logout`.
- **BR-03 (Password Policy)**: Passwords must be at least 8 characters in length and contain at least one uppercase letter, one lowercase letter, one number, and one special character.
- **BR-04 (Credential Security)**: Passwords must never be stored or logged in plaintext. All passwords must be hashed using a secure cryptographic algorithm (e.g., bcrypt with cost $\ge 10$).
- **BR-05 (Identity Authority)**: All ticket, comment, and note operations derive authorship and ownership exclusively from the authenticated session (`req.user.id`).

### 5.2. Role-Based Authorization
- **BR-06 (Single Role)**: Each user possesses exactly one role: `REQUESTER`, `IT_STAFF`, or `ADMINISTRATOR`.
- **BR-07 (Role Permissions Matrix)**:
  | Resource / Operation | Requester | IT Staff | Administrator |
  |---|:---:|:---:|:---:|
  | Create Ticket | Yes | No | No |
  | View Own Tickets | Yes | N/A | N/A |
  | View Shared IT Queue | No (403) | Yes | Yes |
  | View Any Ticket Detail | No (403 if not owner) | Yes | Yes |
  | Claim / Reassign Ticket | No (403) | Yes | Yes |
  | Update IT Priority | No (403) | Yes | Yes |
  | Update Status | No (403) | Yes | Yes |
  | Indicate Problem Resolved | Yes (own ticket) | No | No |
  | Read Public Comments | Yes (own ticket) | Yes | Yes |
  | Post Public Comments | Yes (own ticket) | Yes | Yes |
  | Read Internal Notes | **Forbidden (403/404)** | Yes | Yes |
  | Post Internal Notes | **Forbidden (403)** | Yes | Yes |
  | Access User Management | No (403) | No (403) | Yes |
  | Create / Edit Users | No (403) | No (403) | Yes |

### 5.3. Ticket Workflow, Priority & Status Transitions
- **BR-08 (Ticket Number Format)**: Retains `TKT-YYYY-XXXXXX` generated sequentially server-side upon creation.
- **BR-09 (Priority Assignment)**:
  - `requestedPriority`: Selected by Requester during creation (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), read-only thereafter.
  - `itPriority`: Initially initialized to equal `requestedPriority` upon ticket creation. Editable exclusively by IT Staff and Administrator.
- **BR-10 (Initial Status)**: Every newly created ticket begins in status `New`.
- **BR-11 (Permitted Status Transitions)**:
  ```mermaid
  stateDiagram-v2
      [*] --> New
      New --> Open: IT Staff Triages / Claims
      New --> Cancelled: Cancelled before triage
      Open --> In_Progress: IT Staff Begins Work
      Open --> Cancelled: Cancelled
      In_Progress --> Waiting_for_Requester: IT Staff Requests Info
      In_Progress --> Resolved: IT Staff Resolves Issue
      In_Progress --> Cancelled: Cancelled
      Waiting_for_Requester --> In_Progress: Requester responds
      Waiting_for_Requester --> Cancelled: Cancelled
      Resolved --> Closed: Verified / Closed
      Resolved --> Reopened: Issue recurs / rejected
      Closed --> Reopened: IT Staff / Admin Reopens
      Reopened --> In_Progress: IT Staff resumes work
  ```
  - Permitted statuses: `New`, `Open`, `In Progress`, `Waiting for Requester`, `Resolved`, `Closed`, `Reopened`, `Cancelled`.
  - Requesters **cannot** set status to `Resolved` or `Closed`; only IT Staff and Administrators may formally resolve or close a ticket.
  - When a Requester clicks "Problem Appears Resolved", the ticket's `requesterResolved` flag is set to `true`, notifying IT Staff that the requester considers the issue solved.
- **BR-12 (Ownership Assignment)**:
  - A ticket may have zero or one primary `ownerId`.
  - Only active users with role `IT_STAFF` or `ADMINISTRATOR` can be assigned as ticket owners.
  - Unassigned tickets display as "Unassigned".

### 5.4. Collaboration (Comments & Notes)
- **BR-13 (Public Comments)**:
  - Shared conversation visible to Requester, IT Staff, and Administrator.
  - Content must be trimmed, 1–1000 characters, non-empty.
  - Append-only in Lab 3 (no editing or deletion).
- **BR-14 (Internal Notes)**:
  - Operational internal discussions visible **strictly** to IT Staff and Administrator.
  - Content must be trimmed, 1–1000 characters, non-empty.
  - Append-only in Lab 3.
  - Endpoint requests from Requesters must be rejected with 403 Forbidden without leaking any note content or existence.

### 5.5. Administrator Safety Invariants
- **BR-15 (Unique Email)**: Every user account must have a globally unique email address. Duplicate creation or update attempts return 409 Conflict.
- **BR-16 (No Self-Deactivation)**: An Administrator cannot deactivate their own user account (`isActive = false`). Attempt returns 400 Bad Request.
- **BR-17 (Last Active Admin Protection)**: The system must disallow deactivating or changing the role of the last active Administrator. Attempt returns 400 Bad Request.
- **BR-18 (Deactivation Over Deletion)**: Physical user deletion is strictly prohibited; accounts are disabled via `isActive = false`.
- **BR-19 (Forced Password Change on Reset)**: Whenever an Administrator sets a new initial password for a user, `mustChangePassword` is set to `true`.

---

## 6. UI Specification Summary
The UI adheres to the Zen Green design system across all screens:
- **Application Shell**:
  - Replaces the simulated Dev Requester dropdown with a user badge showing `[FullName] [Role Badge]` and a `Logout` button.
  - Top navigation dynamically adapts to role:
    - *Requester*: "My Tickets", "Create Ticket".
    - *IT Staff*: "My Queue", "Create Ticket".
    - *Administrator*: "User Management".
- **Login Screen (`Login.tsx`)**:
  - Clean, centered card on page background `#F5F7F6`.
  - Email and Password inputs with inline error validation and busy submit state.
- **Change Password Screen/Modal (`ChangePassword.tsx`)**:
  - Presented immediately upon login if `mustChangePassword = true`.
  - Fields: Current Password, New Password, Confirm New Password.
  - Password strength helper indicators.
- **IT Staff Ticket Queue (`StaffTicketQueue.tsx`)**:
  - Live search input, Status filter, Priority filter, Owner filter.
  - Responsive table (Desktop) $\to$ stacked cards (Mobile).
  - Status and Priority badges using Zen Green semantic tokens.
- **IT Staff Ticket Detail (`StaffTicketDetail.tsx`)**:
  - Read-only ticket summary & description.
  - Operational controls: Owner dropdown, IT Priority dropdown, Status transition selector.
  - Public Comments thread (soft green bubble `#EAF6EF`) and Internal Notes thread (distinct warm neutral/amber tone `#FFF8E1`) to prevent accidental data leaks.
- **Administrator User Management (`UserManagement.tsx`)**:
  - User list table (Name, Email, Role badge, Status badge, Edit action).
  - Search bar and role filter.
  - Modal for "Create User" and "Edit User" with "Reset Initial Password" button.

---

## 7. Data Model Changes (Prisma & PostgreSQL)

### 7.1. New & Modified Entities
```prisma
enum Role {
  REQUESTER
  IT_STAFF
  ADMINISTRATOR
}

enum TicketStatus {
  NEW
  OPEN
  IN_PROGRESS
  WAITING_FOR_REQUESTER
  RESOLVED
  CLOSED
  REOPENED
  CANCELLED
}

model User {
  id                 Int              @id @default(autoincrement())
  email              String           @unique
  passwordHash       String
  fullName           String
  role               Role             @default(REQUESTER)
  isActive           Boolean          @default(true)
  mustChangePassword Boolean          @default(false)
  createdAt          DateTime         @default(now())
  updatedAt          DateTime         @updatedAt

  createdTickets     Ticket[]         @relation("TicketRequester")
  assignedTickets    Ticket[]         @relation("TicketOwner")
  publicComments     PublicComment[]
  internalNotes      InternalNote[]

  @@index([role, isActive])
}

model Ticket {
  id                 Int              @id @default(autoincrement())
  ticketNumber       String           @unique
  summary            String
  description        String
  requestedPriority  Priority         @default(MEDIUM)
  itPriority         Priority         @default(MEDIUM)
  currentStatus      TicketStatus     @default(NEW)
  requesterResolved  Boolean          @default(false)
  createdAt          DateTime         @default(now())
  updatedAt          DateTime         @updatedAt

  categoryId         Int
  category           Category         @relation(fields: [categoryId], references: [id])
  relatedSystemId    Int
  relatedSystem      RelatedSystem    @relation(fields: [relatedSystemId], references: [id])
  requesterId        Int
  requester          User             @relation("TicketRequester", fields: [requesterId], references: [id])
  ownerId            Int?
  owner              User?            @relation("TicketOwner", fields: [ownerId], references: [id])

  attachments        Attachment[]
  publicComments     PublicComment[]
  internalNotes      InternalNote[]

  @@index([requesterId])
  @@index([ownerId])
  @@index([currentStatus])
  @@index([itPriority])
}

model PublicComment {
  id        Int      @id @default(autoincrement())
  ticketId  Int
  ticket    Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  authorId  Int
  author    User     @relation(fields: [authorId], references: [id])
  content   String
  createdAt DateTime @default(now())

  @@index([ticketId])
}

model InternalNote {
  id        Int      @id @default(autoincrement())
  ticketId  Int
  ticket    Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  authorId  Int
  author    User     @relation(fields: [authorId], references: [id])
  content   String
  createdAt DateTime @default(now())

  @@index([ticketId])
}
```

### 7.2. Seed Requirements
- At least 4 active Requesters, 1 inactive Requester.
- At least 3 active IT Staff, 1 inactive IT Staff.
- At least 1 active Administrator.
- Realistic tickets distributed across Requesters, statuses, priorities, and assigned/unassigned states.
- Sample public comments and internal notes.

---

## 8. API Contract Summary
See `docs/lab-03/api-spec.md` for full parameter and payload schemas:
- **Authentication**: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/change-password`
- **Requester Ticketing**: `GET /api/tickets`, `POST /api/tickets`, `GET /api/tickets/:id`, `PATCH /api/tickets/:id/resolve-intent`
- **IT Staff Queue & Operations**: `GET /api/staff/tickets`, `GET /api/staff/tickets/:id`, `PATCH /api/staff/tickets/:id/ownership`, `PATCH /api/staff/tickets/:id/priority`, `PATCH /api/staff/tickets/:id/status`
- **Collaboration**: `GET /api/tickets/:id/comments`, `POST /api/tickets/:id/comments`, `GET /api/tickets/:id/notes`, `POST /api/tickets/:id/notes`
- **Administration**: `GET /api/admin/users`, `POST /api/admin/users`, `PATCH /api/admin/users/:id`, `POST /api/admin/users/:id/reset-password`

---

## 9. Acceptance Criteria

| ID | Criterion Statement |
|---|---|
| **AC-01** | Given an active user with valid credentials, when the user logs in, then the backend establishes authenticated access and returns the user identity and role. |
| **AC-02** | Given an inactive user or invalid credentials, when attempting login, then the system rejects access with a safe error message without leaking user existence. |
| **AC-03** | Given a user with `mustChangePassword = true`, when login succeeds, then normal application screens remain blocked until a new valid password meeting policy rules is saved. |
| **AC-04** | Given an authenticated user, when logout is requested, then the session is terminated and subsequent requests to protected routes return 401 Unauthorized. |
| **AC-05** | Given an authenticated Requester, when the client supplies another requesterId in queries or body, then the backend applies the authenticated identity and does not return or mutate another Requester's data. |
| **AC-06** | Given an authenticated Requester, when viewing Ticket Detail, then the user can submit a non-empty Public Comment and view existing Public Comments. |
| **AC-07** | Given an authenticated Requester, when clicking "Problem Appears Resolved", then the ticket's resolution indicator is recorded, but the ticket status is not directly set to Resolved or Closed. |
| **AC-08** | Given a Requester account, when an Internal Note endpoint is accessed, then the request is rejected with 403 Forbidden without exposing note content or existence. |
| **AC-09** | Given an authenticated IT Staff or Admin, when accessing the Ticket Queue, then all tickets across all requesters are returned with support for search, status/priority/owner filtering, sorting, and pagination. |
| **AC-10** | Given an IT Staff user, when claiming a ticket, then the ticket's `ownerId` is updated to the current user and reflected in the queue and detail views. |
| **AC-11** | Given an IT Staff user, when reassigning a ticket to another active IT Staff, then the ownership is updated; reassigning to an inactive user or Requester is rejected. |
| **AC-12** | Given an IT Staff user, when updating `itPriority`, then the new priority is saved and reflected in the UI while `requestedPriority` remains unchanged. |
| **AC-13** | Given an IT Staff user, when changing ticket status according to the permitted transition matrix, then the status transition is recorded; invalid transitions are rejected with 400 Bad Request. |
| **AC-14** | Given an IT Staff user, when adding an Internal Note, then the note is appended with the current timestamp and author, and is displayed only to IT Staff and Admins. |
| **AC-15** | Given an Administrator, when accessing User Management, then all users are displayed with Name, Email, Role, and Status. |
| **AC-16** | Given an Administrator, when creating a user with valid details, then the user is saved with one role and an initial password flagged with `mustChangePassword = true`. |
| **AC-17** | Given an Administrator, when creating or updating a user with an email that already exists, then the operation is rejected with 409 Conflict. |
| **AC-18** | Given an Administrator, when attempting to deactivate their own account, then the operation is rejected with 400 Bad Request. |
| **AC-19** | Given an Administrator, when attempting to deactivate or demote the last active Administrator, then the operation is rejected with 400 Bad Request. |
| **AC-20** | Given an Administrator, when setting a new initial password for a user, then the password hash is updated and `mustChangePassword` is set to `true`. |
| **AC-21** | Given a non-Admin user (Requester or IT Staff), when requesting any `/api/admin/*` endpoint, then the request is rejected with 403 Forbidden. |
| **AC-22** | Given a mobile viewport (< 768px), when viewing the IT Staff Ticket Queue, then tickets render as touch-friendly stacked cards ($\ge 44$px targets) with no horizontal scroll. |
| **AC-23** | Given all major forms (Login, Password Change, Create User, Comments), when submitting invalid inputs, then field-specific inline error messages appear directly beneath the inputs. |
| **AC-24** | Given form submission in progress, then the submit button shows a busy spinner and text ("Submitting...", "Processing...") and is disabled to prevent duplicate submissions. |
| **AC-25** | Given existing Lab 2 data, when running the database migration and application, then existing tickets, categories, related systems, and attachments remain intact and functional. |

---

## 10. Definition of Done
A feature or issue is considered Done when:
1. **Specification Adherence**: All numbered Functional Requirements and Business Rules are satisfied.
2. **Security & Authorization**: All endpoints enforce server-side authentication, role checks, and ownership validation.
3. **Automated Test Coverage**:
   - Unit and API tests in `server/tests/lab-03/` pass cleanly.
   - Frontend component tests in `client/tests/lab-03/` pass cleanly.
   - E2E Playwright tests in `e2e/lab-03/` pass on staging.
   - 100% of Acceptance Criteria map to passing automated tests.
4. **Design Compliance**: UI matches Zen Green design tokens, badge styles, read-only shadings, and responsive behavior without horizontal overflow.
5. **Git Workflow**: Code is implemented on dedicated feature branches, reviewed via PR, merged into `lab3-staging`, and finally merged into `main`.
6. **Documentation & Traceability**: `docs/lab-03/` documentation files (`specification.md`, `api-spec.md`, `ui-spec.md`, `tests.md`, `reviewer.md`, `ai-use.md`) are complete and accurate.

---

## 11. Assumptions and Architectural Decisions
1. **Session & Auth Strategy**: JSON Web Tokens (JWT) stored in HTTP-only cookies (or secure Authorization Bearer header) provide stateless, tamper-proof user context across frontend and backend.
2. **Password Hashing**: `bcrypt` (with salt rounds = 10) is selected for industry-standard credential security in Node.js.
3. **No User Deletion**: Physical user deletion violates audit integrity. Inactive accounts are maintained via `isActive: false` and filtered or highlighted in the admin interface.
4. **Resolution Delegation**: Requester resolution indication is modeled as a flag `requesterResolved: Boolean` on `Ticket` rather than a direct status transition, ensuring IT Staff retain formal authority over ticket closing.
