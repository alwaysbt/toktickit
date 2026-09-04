# TokTickIT Lab 2 UI Specification: Zen Green Design System

## 1. Visual Theme & Color Tokens

TokTickIT implements the **Zen Green Design System**, designed to communicate a calm, clear, and professional enterprise service desk experience.

| Token Name | Hex Code | Purpose & Semantic Application |
|---|---|---|
| **Primary Green** | `#006B3C` | App header background, primary action buttons (e.g., Submit Ticket, Continue), and strong brand emphasis. |
| **Secondary Green** | `#0B7A46` | Active navigation links, tab accents, interactive focus rings, hover states, and link hover styling. |
| **Pale Green** | `#EAF6EF` | Selected table row highlights, success callout backgrounds, badge backgrounds, and subtle section accents. |
| **Page Background** | `#F5F7F6` | Global page body background—a quiet, near-white neutral that avoids harsh glare. |
| **Surface / Card** | `#FFFFFF` | Form containers, data tables, modals, cards, and dropdown panels with restrained box-shadow. |
| **Border Neutral** | `#DDE5E0` | Input borders, table dividers, card outlines, and modal dividers. |
| **Text Primary** | `#1C2D24` | High-contrast dark charcoal-green for comfortable, accessible long-form reading. Pure black (`#000000`) is avoided. |
| **Text Secondary** | `#5F7367` | Subheadings, field helper text, metadata labels, timestamps, and input placeholders. |
| **Read-Only Field** | `#F1F5F3` | Shading for auto-generated or read-only controls, clearly distinct from editable inputs yet fully readable. |
| **State: Error** | `#D32F2F` | Dark red text and border; validation error messages appearing immediately below the offending field. |
| **State: Warning** | `#E65100` | Amber callouts and priority badges (`MEDIUM`); never used as ordinary visual decoration. |
| **State: Success** | `#2E7D32` | Green confirmation callouts and resolved status badges with readable dark text and clear icons. |
| **State: Info / New** | `#0277BD` | Informational callouts and initial ticket status badges (`New`). |

---

## 2. Typography & Spacing Scale

### Typography
- **Font Family**: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif.
- **Brand / Header Title**: `1.25rem` (20px), Semi-Bold (`600`), White (`#FFFFFF`).
- **Page Title**: `1.5rem` (24px), Bold (`700`), `#1C2D24`.
- **Card Section Header**: `1.125rem` (18px), Semi-Bold (`600`), `#1C2D24`.
- **Field Labels**: `0.875rem` (14px), Medium (`500`), `#1C2D24`.
- **Body / Table Text**: `0.875rem` (14px), Regular (`400`), `#1C2D24`, `line-height: 1.5`.
- **Helper & Timestamp Text**: `0.75rem` (12px), Regular (`400`), `#5F7367`.
- **Inline Validation Error**: `0.8125rem` (13px), Regular (`400`), `#D32F2F`.

### Spacing Scale
- `space-1`: `4px` (tight badge padding, icon gap)
- `space-2`: `8px` (button vertical padding, label-to-input gap)
- `space-3`: `12px` (card internal padding, filter bar spacing)
- `space-4`: `16px` (standard container padding, table cell padding)
- `space-6`: `24px` (grid column gap, form section divider)
- `space-8`: `32px` (page top padding, modal margins)

---

## 3. Component Hierarchy & Interactive States

### 3.1. Form Control States
- **Editable Inputs & Dropdowns**:
  - Background: `#FFFFFF`
  - Border: `1px solid #DDE5E0`
  - Border Radius: `6px`
  - Height: `40px` (single-line inputs and dropdowns)
  - Padding: `8px 12px`
- **Read-Only / Generated Fields**:
  - Background: `#F1F5F3`
  - Border: `1px solid #DDE5E0`
  - Text: `#1C2D24`
  - Cursor: `default`
- **Invalid State**:
  - Border: `1px solid #D32F2F`
  - Error message displayed immediately below the control in `#D32F2F` with icon.
- **Focused State**:
  - Outline: `2px solid #0B7A46` with `2px` offset.
- **Disabled State**:
  - Background: `#EAEAEA`
  - Text: `#9E9E9E`
  - Cursor: `not-allowed`

### 3.2. Button Hierarchy

| Variant | Styling | States & Transitions |
|---|---|---|
| **Primary** | Solid `#006B3C`, white text, `6px` radius. | Hover: `#0B7A46`. Active: `#00502D`. Focus: `2px solid #0B7A46` ring. |
| **Secondary / Outline** | White background, `1px solid #DDE5E0`, `#1C2D24` text. | Hover: `#F5F7F6` with `#0B7A46` border and text. |
| **Destructive** | Pale red `#FDEDED`, `1px solid #F5C6CB`, `#D32F2F` text. | Hover: `#F8D7DA` with dark red text. |
| **Busy / Loading** | Same as Primary with `opacity: 0.75`, cursor `wait`. | Replaces label with spinner icon and "Submitting..." or "Processing...". |
| **Disabled** | `#E0E0E0` background, `#888888` text, cursor `not-allowed`. | Non-clickable; aria-disabled set to true. |

### 3.3. Badges & Indicators

| Badge Type | Value | Background | Text Color | Icon |
|---|---|---|---|---|
| **Status** | `New` | `#E1F5FE` (Light Blue) | `#0277BD` (Dark Blue) | Circle Dot |
| **Status** | `In Progress` | `#FFF3E0` (Light Amber) | `#E65100` (Dark Amber) | Clock |
| **Status** | `Resolved` | `#E8F5E9` (Light Green) | `#2E7D32` (Dark Green) | Checkmark |
| **Status** | `Closed` | `#ECEFF1` (Light Gray) | `#546E7A` (Dark Gray) | Lock |
| **Priority** | `Low` | `#F5F5F5` | `#616161` | Down Arrow |
| **Priority** | `Medium` | `#FFF8E1` | `#F57F17` | Equal Bar |
| **Priority** | `High` | `#FFEBEE` | `#C62828` | Up Arrow |
| **Priority** | `Critical` | `#B71C1C` | `#FFFFFF` | Exclamation |

---

## 4. Application Shell & Navigation

- **Header Bar**:
  - Height: `60px`, Background: `#006B3C`.
  - Brand Logo: TokTickIT (clock icon + bold white text).
  - Navigation Links:
    - **My Tickets**: Active state indicated with white text, pale-green underline, or semi-transparent background pill.
    - **Create Ticket**: Navigates to creation form.
  - User Context Display (Right-aligned):
    - Requester Name + Department badge (e.g., *"Jennifer Anderson (Marketing)"*).
    - Quick-action dropdown button: *"Change Requester"* or profile menu.
- **Mobile Responsive Header**:
  - Hamburger menu icon on viewports $< 768$px toggling a slide-down or overlay drawer with active navigation links and requester identity.

---

## 5. Screen Layouts & Behavioral Specs

### 5.1. Development Requester Selection Screen (Figure on Page 9)
- **Container**: Centered card (`max-width: 540px`, margin: `60px auto`) on `#F5F7F6` page background.
- **Elements**:
  - User Avatar Icon centered at top in a circular pale-green badge (`#EAF6EF`).
  - Title: **"Select Development Requester"** (`1.5rem`, `#1C2D24`).
  - Subtitle: *"Choose a development requester to simulate the current requester context for Lab 2. This is for testing only and is not a login screen."*
  - Form Group:
    - Label: `Development Requester *`
    - Dropdown: Displays active requesters formatted as `Name (department)` loaded dynamically from PostgreSQL.
  - Informational Callout (Pale Blue/Neutral):
    - Icon + *"Only active development requesters are shown."*
  - Future Auth Notice Card (Light gray background with shield icon):
    - Heading: **"Authentication coming in Lab 3"**
    - Text: *"In Lab 3, this selection will be replaced with secure authentication so you can access the system with your own account."*
  - Action Buttons:
    - *"Cancel"* (Secondary button).
    - *"→ Continue"* (Primary Green button, navigates to My Tickets).
- **States**:
  - Loading: Centered spinner while fetching active requesters.
  - Empty: Friendly alert *"No active development requesters found. Please run seed script."*
  - Error: Red alert box *"Failed to load requesters. Verify backend connection."* with *"Retry"* button.

---

### 5.2. Create Ticket Screen (Create Mode)
- **Container**: Centered container (`max-width: 980px`, padding: `24px`).
- **Layout**:
  - **Header**: Title **"Create Ticket"**, description *"Submit an IT support request to the helpdesk."*
  - **System Metadata Card (Read-Only)**:
    - Ticket Number: Gray-green field (`#F1F5F3`) displaying *"[Auto-generated on save]"*.
    - Ticket Date: Current date/time formatted (`e.g., Sep 4, 2026 02:45 PM`).
    - Requester: Displays active requester name (`e.g., Jennifer Anderson`).
  - **Classification Section (2-Column Grid)**:
    - `Category *`: Dropdown (`Account and Access`, `Hardware`, `Software`, `Network`).
    - `Related System *`: Dropdown (`Email`, `Campus Wi-Fi`, `VPN`, `LEB2 App`, `Grade Submission App`, `Printer`, `Corporate Laptop`).
    - `Requested Priority *`: Dropdown or segmented pills (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), default: `MEDIUM`.
  - **Details Section (Full Width)**:
    - `Ticket Summary *`: Single-line input, max 120 characters, helper counter showing remaining characters.
    - `Description *`: Multiline textarea, min-height 140px, vertically resizable only.
  - **Attachments Dropzone Zone**:
    - Border: `2px dashed #0B7A46`, background: `#F9FBF9`.
    - Message: *"Drag and drop files here, or browse files"*.
    - Allowed Formats Badge: `JPG, PNG, WEBP, PDF (Max 5 MB each, up to 5 files)`.
    - Selected files list with filename, formatted file size, and remove button (`×`).
  - **Form Actions**:
    - *"Cancel"* button (navigates back to My Tickets).
    - *"Submit Ticket"* button (Primary Green, enters busy spinner state upon click).
- **Failure Resilience**: If network fails or API returns 500, all entered text and selected dropdown options remain preserved in the form state with a clear red alert banner at the top.

---

### 5.3. My Tickets Dashboard (Figure on Page 11)
- **Container**: Centered wide container (`max-width: 1200px`, padding: `24px`).
- **Header Section**:
  - Title: **"My Tickets"** (`1.5rem`, bold).
  - Subtitle: *"View and track all of your support requests."*
  - Action Bar:
    - *"Clear Filters"* button (Secondary outline).
    - *"+ Create Ticket"* button (Primary Green).
- **Filter & Search Bar (White Card)**:
  - Search Input: Glass icon + placeholder *"Search by ticket number or summary..."*.
  - Category Filter: Dropdown (`All Categories`, `Account and Access`, etc.).
  - Requested Priority Filter: Dropdown (`All Priorities`, `Low`, `Medium`, `High`, `Critical`).
  - IT Priority Filter: Dropdown (`All Priorities`, etc.).
  - Current Status Filter: Dropdown (`All Statuses`, `New`, `In Progress`, `Resolved`, `Closed`).
- **Ticket Table (Desktop $\ge$ 992px)**:
  - Columns:
    1. `Ticket No.` (Sortable link, e.g. `TKT-2026-000123`)
    2. `Created Date` (Sortable, formatted timestamp)
    3. `Summary` (Truncated with tooltip if $> 40$ chars)
    4. `Category`
    5. `Requested Priority` (Badge)
    6. `IT Priority` (Badge)
    7. `Current Status` (Badge)
    8. `Ticket Owner` (Text, e.g. "Unassigned")
    9. `Last Updated` (Sortable, formatted timestamp)
  - Row click navigates to Ticket Detail.
- **Ticket Cards (Mobile < 768px)**:
  - Stacked white cards with `1px solid #DDE5E0`.
  - Card Header: `Ticket No.` on left, `Status Badge` on right.
  - Card Body: Bold `Summary`, Category text, Requested Priority badge.
  - Card Footer: `Created Date` and *"View Details →"* link.
- **Pagination Bar**:
  - Left: *"Showing 1 to 10 of 42 tickets"*.
  - Right: `[< Previous]` `[1]` `[2]` `[3]` `[Next >]`.
- **Empty States**:
  - **Empty List State** (user has 0 tickets): Friendly desk illustration, heading *"No tickets submitted yet"*, description *"Need help? Create your first support request to get started."*, and *"+ Create Ticket"* CTA button.
  - **No-Results State** (search/filter matches 0 records): Search icon, heading *"No tickets match your filters"*, description *"Try adjusting your search terms or filter selections."*, and *"Clear All Filters"* button.

---

### 5.4. Requester Ticket Detail Screen (Figure 1 on Page 2)
- **Container**: Centered container (`max-width: 1080px`, padding: `24px`).
- **Header & Breadcrumbs**:
  - Breadcrumb: `My Tickets > Ticket Details`.
  - Action Button: `← Back to My Tickets` (Outline secondary button).
- **Ticket Header Card (Read-Only 4-Column Grid)**:
  - Row 1: `Ticket No.` (`TKT-2026-000123`), `Ticket Date` (timestamp), `Category` (`Hardware`), `Related System` (`Corporate Laptop`).
  - Row 2: `Requester` (`Jennifer Anderson`), `Requested Priority` (Badge), `IT Priority` (Badge), `Current Status` (Badge).
  - Row 3: `Ticket Owner` ("Unassigned" or IT staff name), `Summary` (bold text).
  - Row 4: `Description` (styled card displaying full multi-line problem statement).
  - Row 5: `Resolution Summary` ("No resolution summary available yet").
- **Section Tabs**:
  - **Attachments Tab (Active / Functional in Lab 2)**: Displays count badge (e.g., `Attachments (2)`).
  - Future Tabs (Rendered with disabled styling and tooltips *"Deferred to Lab 3/4"*): `Public Comments (0)`, `Service Actions (0)`, `Event Log (1)`.
- **Attachments Panel**:
  - **Active Attachments**:
    - File icon (PDF / image), original filename, formatted size (`e.g., 1.4 MB`).
    - Actions: *"Download"* button (streams file) and *"Remove"* button (Destructive red outline).
    - Add Attachment Action: Dropzone to upload additional files (up to max 5 active).
  - **Soft-Removal Confirmation Modal**:
    - Title: *"Remove Attachment"*.
    - Description: *"Please provide a reason for removing this attachment. This action cannot be undone."*
    - Reason Field: Mandatory textarea (min 3 characters).
    - Actions: *"Cancel"* button and *"Confirm Removal"* button (Destructive red).
  - **Removed Attachments Audit Section**:
    - Strikethrough filename with muted gray text (`#888888`).
    - Audit line: *"Removed on [Date] by Requester — Reason: [Reason]"*.
    - Download button disabled with tooltip *"Removed attachments cannot be downloaded"*.

---

## 6. Responsive Layout Breakpoints

| Viewport | Screen Width | Responsive Behavior |
|---|---|---|
| **Desktop** | $\ge 992\text{px}$ | Multi-column grid; centered containers (`max-width: 1200px`); full My Tickets table with all 9 columns; desktop navigation bar. |
| **Tablet** | $768\text{px} - 991\text{px}$ | Two-column form layouts; table wrapped in horizontal scrolling container or compact column mode; collapsible filters. |
| **Mobile** | $< 768\text{px}$ | Single-column stacked form inputs; My Tickets rendered as touch-friendly stacked cards; hamburger menu navigation; minimum tap targets of $44 \times 44\text{px}$; zero horizontal page scroll. |

---

## 7. Accessibility & Usability (WCAG 2.1 AA)

- **Semantic HTML**: Proper `<header>`, `<main>`, `<nav>`, `<section>`, and `<article>` tags.
- **Form Controls**: All inputs have associated `<label htmlFor="...">` elements. Required inputs include aria-required="true".
- **Focus Rings**: High-contrast keyboard focus indicators (`2px solid #0B7A46` with 2px offset) on all focusable elements.
- **Color Contrast**: All text tokens exceed WCAG AA contrast ratio of `4.5:1` against their respective backgrounds (`#1C2D24` on `#FFFFFF` is $> 12:1$; white on `#006B3C` is $> 5.8:1$).
- **Non-Color Reliance**: All badges incorporate both text labels and distinct geometric icons so status and priority do not rely on color alone.

---

## 8. Visual Checklist & Screenshot Evidence Paths

As mandated by Section 12 of the Lab 2 requirement sheet, automated visual regression screenshots must be saved to:
1. **Create Ticket Mode**: `artifacts/lab-02/screenshots/create-ticket/`
   - `01-requester-select-initial.png`
   - `02-create-ticket-empty-form.png`
   - `03-validation-errors-inline.png`
   - `04-submitting-busy-state.png`
   - `05-invalid-attachment-rejected.png`
   - `06-api-failure-values-preserved.png`
2. **My Tickets Mode**: `artifacts/lab-02/screenshots/my-tickets/`
   - `01-desktop-ticket-table.png`
   - `02-search-and-filtered-results.png`
   - `03-empty-state-welcome.png`
   - `04-no-results-clear-filters.png`
   - `05-mobile-card-view.png`
   - `06-requester-isolation-switch.png`
3. **Ticket Detail & Attachments Mode**: `artifacts/lab-02/screenshots/ticket-detail/`
   - `01-ticket-detail-read-only.png`
   - `02-active-attachments-list.png`
   - `03-soft-remove-modal-dialog.png`
   - `04-removed-attachment-audit-metadata.png`
   - `05-unauthorized-access-blocked.png`
