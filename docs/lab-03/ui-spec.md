# TokTickIT Lab 3 Zen Green UI Specification

## 1. Design System Foundation & Color Tokens

All Lab 3 interfaces reuse and extend the **Zen Green Design System** established in Lab 2. The aesthetic embodies a calm, accessible, and high-efficiency campus service desk.

### 1.1. Color Tokens Palette

| Token Name | Hex Code | Purpose / Application |
|---|---|---|
| **Brand Primary Green** | `#006B3C` | App header background, primary action buttons, focused tab border |
| **Brand Secondary Green** | `#0B7A46` | Active navigation tabs, link text, button hover states, focus outlines |
| **Pale Green (Tint)** | `#EAF6EF` | Public comment bubbles, selected table rows, subtle success callouts |
| **Page Neutral Background** | `#F5F7F6` | Default viewport background behind cards and containers |
| **Surface / Card Background** | `#FFFFFF` | Form cards, tables, modal dialogs |
| **Border Neutral** | `#DDE5E0` | Input boundaries, table dividers, card outlines |
| **Typography Primary** | `#1C2D24` | Deep forest charcoal for standard headings and body text |
| **Read-Only / Disabled** | `#F1F5F3` | Read-only input fields and disabled background shading |
| **State: Error / Danger** | `#D32F2F` | Validation errors, destructive actions (e.g. deactivate), alert badges |
| **State: Warning / Amber** | `#E65100` | Medium priority badges, internal note warning outlines |
| **Internal Note Tint** | `#FFF8E1` | Private internal notes background (distinct warm amber to prevent leaks) |
| **State: Success** | `#2E7D32` | Resolved status badges, confirmation alerts, success checkmarks |
| **State: Info / New** | `#0277BD` | "New" status badges, system informational callouts |

---

## 2. Form Conventions & Button Hierarchy

- **Required Fields**: Marked with a red asterisk (`*`) immediately following the label text.
- **Validation Messages**: Placed directly beneath the invalid input control in `#D32F2F` (12px font size)—never aggregated into a single generic banner at the top of the form.
- **Button Hierarchy**:
  - **Primary**: Solid `#006B3C` with white text and 4px rounded corners.
  - **Secondary / Outline**: White surface with `#DDE5E0` border and `#1C2D24` text.
  - **Destructive**: Pale red background `#FDEDED` with `#D32F2F` text and border (used for Deactivate User or attachment soft-removal).
  - **Busy State**: Disabled button containing an inline CSS spinner and text *"Submitting..."*, *"Processing..."*, or *"Saving..."* to prevent double submissions.
- **Status & Priority Badges**:
  - `New`: Background `#E1F5FE`, Text `#0277BD`.
  - `Open`: Background `#E3F2FD`, Text `#1565C0`.
  - `In Progress`: Background `#FFF3E0`, Text `#E65100`.
  - `Waiting for Requester`: Background `#EDE7F6`, Text `#5E35B1`.
  - `Resolved`: Background `#E8F5E9`, Text `#2E7D32`.
  - `Closed`: Background `#ECEFF1`, Text `#546E7A`.
  - `Cancelled`: Background `#FFEBEE`, Text `#C62828`.
  - `Reopened`: Background `#FCE4EC`, Text `#AD1457`.

---

## 3. Application Shell & Dynamic Navigation

### 3.1. Shell Header
- Background: Solid Brand Primary Green (`#006B3C`), height: 60px.
- Left: **TokTickIT** wordmark logo.
- Center / Nav: Role-specific navigation tabs:
  - **Requester**: `My Tickets` | `Create Ticket`
  - **IT Staff**: `Ticket Queue` | `Create Ticket`
  - **Administrator**: `User Management`
- Right: User Profile Menu displaying:
  - Full Name: e.g. `Michael Brown`
  - Role Badge: `[IT Staff]` (or `[Requester]`, `[Admin]`)
  - `Logout` button (styled as subtle outline or drop-down item).
- **Removal of Simulated Selector**: The Development Requester dropdown from Lab 2 is completely removed.

---

## 4. Screen Specifications

### 4.1. Screen 1: Login (`Login.tsx`)
- **Layout**: Centered card (max-width: 440px) on `#F5F7F6` background.
- **Header**: TokTickIT Logo, title "Sign in to your account".
- **Fields**:
  - `Email Address`: Text input with placeholder `user@toktickit.com`.
  - `Password`: Password input with show/hide toggle icon.
- **Validation**: Inline errors below fields for empty inputs.
- **Failure Feedback**: If credentials invalid or account inactive, render standard error banner: *"Invalid email or password. Please try again."*
- **Submit Button**: Full-width Primary Green *"Sign In"*; changes to disabled *"Signing in..."* with spinner when submitted.

---

### 4.2. Screen 2: First-Login Password Change (`ChangePassword.tsx`)
- **Trigger**: Appears immediately after login if user has `mustChangePassword = true`.
- **Layout**: Centered modal or dedicated view (max-width: 500px).
- **Header**: "Change Your Password", subtext: *"You must change your temporary password to continue."*
- **Fields**:
  - `Current (temporary) Password`
  - `New Password`
  - `Confirm New Password`
- **Password Rules Helper**: Live checklist validating:
  - $\ge$ 8 characters
  - At least 1 uppercase letter
  - At least 1 lowercase letter
  - At least 1 number
  - At least 1 special character
- **Action**: "Update Password & Continue" button.

---

### 4.3. Screen 3: IT Staff Ticket Queue (`StaffTicketQueue.tsx`)
- **Layout**: Full-width responsive container (max-width: 1280px).
- **Header Toolbar**:
  - Live search input: *"Search by ticket number or summary..."*
  - Filters row: Status dropdown, IT Priority dropdown, Requested Priority dropdown, Owner dropdown (`All`, `Unassigned`, `Me`, or specific staff).
  - Clear Filters action.
- **Desktop Table View ($\ge 768$px)**:
  - Columns: `Ticket No`, `Created Date`, `Summary`, `Category`, `Req Priority`, `IT Priority`, `Status`, `Owner`, `Last Updated`.
  - Sortable column headers with indicator arrows ($\uparrow\downarrow$).
  - Priority and Status rendered as semantic Zen Green pill badges.
  - Owner displayed with avatar initials or user name; unassigned highlighted subtly.
  - Row click or "Open" button navigates to Ticket Detail.
- **Mobile Card View ($< 768$px)**:
  - Table collapses into stacked cards with clear margins.
  - Card displays Ticket Number, Status badge, IT Priority badge, Summary (2-line clamp), Requester Name, and tap target $\ge 44$px.
- **States**:
  - *Loading*: Zen Green shimmer skeleton or central spinner.
  - *Empty Queue*: Friendly message: *"No tickets in queue."*
  - *No Results*: *"No tickets match your filters. [Clear Filters]"*.

---

### 4.4. Screen 4: IT Staff Ticket Detail (`StaffTicketDetail.tsx`)
- **Layout**: 2-column operational layout on Desktop; 1-column on Mobile.
- **Breadcrumb**: `< Back to Queue` navigation link.
- **Header Section**: Ticket Number (`TKT-YYYY-XXXXXX`), Current Status badge, Created timestamp.
- **Ticket Summary & Description**: Read-only cards with `#F1F5F3` soft shading.
- **Operational Controls Card**:
  - `Ticket Owner`: Dropdown populated with active IT Staff / Admins + `Unassigned`. Includes "Claim Ticket" quick button.
  - `IT Priority`: Dropdown selector (`Low`, `Medium`, `High`, `Critical`).
  - `Current Status`: Dropdown selector showing only permitted transition states. Changing status to `Resolved` or `Closed` prompts a brief confirmation.
  - `Requester Resolution Indicator`: If Requester clicked "Problem Appears Resolved", displays green callout: *"Requester indicated this issue appears resolved."*
- **Attachments List**: Displays active files with download link and soft-removed files with strikethrough audit notes.
- **Collaboration Stream (Tabs / Two Sections)**:
  - **Public Comments Tab / Section**:
    - Light green speech bubbles (`#EAF6EF`).
    - Author name, role badge (`[Requester]`, `[IT Staff]`), and timestamp.
    - Non-empty text area and "Post Public Comment" button.
  - **Internal Notes Tab / Section**:
    - **Visual Distinction**: Warm amber/golden background tint (`#FFF8E1`) with border `#FFE082` and padlock icon: *"Internal Note (Visible to IT Staff & Admins only)"*.
    - Non-empty text area and "Add Internal Note" button.

---

### 4.5. Screen 5: Requester Ticket Detail Updates
- Same core layout as Lab 2 Requester Ticket Detail.
- **New Features**:
  - **Public Comments thread**: Requesters can see responses from IT Staff and reply with their own comments.
  - **"Problem Appears Resolved" Button**: Placed prominently near the status section. When clicked, displays a confirmation modal, sets `requesterResolved = true`, and changes button state to *"Marked as Resolved"*.

---

### 4.6. Screen 6: Administrator User Management (`UserManagement.tsx`)
- **Layout**: Clean administrative container (max-width: 1100px).
- **Header**: Title "User Accounts", count indicator, and Primary Green `+ Create User` button.
- **Filter Toolbar**: Search input (by name or email), Role filter dropdown (`All`, `Requester`, `IT Staff`, `Administrator`).
- **Users Table**:
  - Columns: `Full Name`, `Email`, `Role` (pill badge), `Status` (`Active` green badge / `Inactive` gray badge), `Actions`.
  - Action button: `Edit` (opens Edit User modal/drawer).
- **Create User Modal**:
  - Fields: `Full Name*`, `Email Address*`, `Role*` (dropdown: Requester, IT Staff, Admin), `Active*` (toggle/checkbox), `Initial Password*`.
  - Helper note: *"User will be prompted to choose a new password upon first login."*
  - Buttons: Cancel, Primary "Create User".
- **Edit User Modal**:
  - Fields: `Full Name*`, `Email Address*`, `Role*` (single role dropdown), `Active` toggle.
  - Safety Guards:
    - If editing logged-in Administrator: Deactivation toggle is disabled with tooltip *"You cannot deactivate your own account."*
    - If editing the sole remaining active Administrator: Role change and deactivation are disabled with tooltip *"Cannot deactivate or demote the last active Administrator."*
  - **Reset Initial Password Section**:
    - Input: `New Initial Password*`.
    - Button: "Set New Initial Password" (prompts confirmation).

---

## 5. Responsive & Accessibility Requirements

- **Viewport Breakpoints**:
  - **Desktop**: Width $\ge 992$px (full tables, multi-column forms).
  - **Tablet**: 768px – 991px (2-column grids, horizontally wrapping tables).
  - **Mobile**: Width $< 768$px (single-column forms, ticket cards replacing tables).
- **Tap Targets**: All buttons, links, and form controls must maintain a minimum bounding box of $44 \times 44$px on mobile devices.
- **Zero Horizontal Overflow**: No horizontal page scrolling at any viewport width down to 320px.
- **Focus Rings**: Interactive elements provide a distinct `#0B7A46` focus ring (2px outline with 2px offset) for keyboard accessibility.
- **Form Error Associations**: All error messages are tied to input controls using `aria-describedby` or standard React form state.
