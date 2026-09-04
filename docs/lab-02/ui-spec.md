# TokTickIT Lab 2 UI Specification: Zen Green Design System

## 1. Visual Theme & Color Tokens

The UI follows the **Zen Green Theme**, conveying a clean, professional enterprise service desk aesthetic.

| Token Name | Hex Code | Usage & Semantic Purpose |
|---|---|---|
| **Primary Green** | `#006B3C` | App header background, primary action buttons, strong brand emphasis. |
| **Secondary Green** | `#0B7A46` | Active navigation links, tab accents, interactive focus rings, hover states. |
| **Pale Green** | `#EAF6EF` | Selected item highlights, success callouts, table active row background. |
| **Page Background** | `#F5F7F6` | Global page body background (calm, near-white neutral). |
| **Surface / Card** | `#FFFFFF` | Form containers, data tables, modals, cards. |
| **Border Neutral** | `#DDE5E0` | Subtle container borders, table dividers, input boundaries. |
| **Text Primary** | `#1C2D24` | High-contrast dark charcoal-green for body text and headers. |
| **Text Secondary** | `#5F7367` | Subheadings, helper text, timestamps, input placeholders. |
| **Read-Only Field** | `#F1F5F3` | Background for non-editable and auto-generated fields. |
| **State: Error** | `#D32F2F` | Validation error text, red asterisks, invalid input borders. |
| **State: Warning** | `#E65100` | Warning callouts, amber priority badge (Medium). |
| **State: Info/New** | `#0277BD` | New ticket status badge, informational tips. |
| **State: Success** | `#2E7D32` | Confirmation banners, resolved ticket badge. |

---

## 2. Typography & Component Hierarchy

- **Base Font**: System sans-serif (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`).
- **Heading 1 / Brand**: `1.25rem` (20px), Semi-bold (`600`), White `#FFFFFF` on header.
- **Section Heading**: `1.125rem` (18px), Semi-bold (`600`), `#1C2D24`.
- **Form Labels**: `0.875rem` (14px), Medium (`500`), `#1C2D24`, displayed directly above inputs.
- **Required Marker**: Red asterisk `<span className="text-danger">*</span>` immediately following label text.
- **Inline Errors**: `0.8125rem` (13px), `#D32F2F`, rendered directly below the affected input field.

---

## 3. Button Hierarchy & Interactive States

| Variant | Visual Styling | Use Case |
|---|---|---|
| **Primary** | Solid `#006B3C`, White text, rounded 4px. Hover: `#0B7A46`. | Submit Ticket, Continue, Confirm. |
| **Secondary / Outline** | White background, `#0B7A46` border and text. | Filter actions, Cancel, Back to list. |
| **Destructive / Danger** | Pale red background `#FDEDED` with `#D32F2F` text and border. | Remove Attachment (soft-delete). |
| **Busy / Loading State** | Disabled opacity (`0.65`), inline spinner icon, label changes to *"Processing..."*. | Active network submission. |
| **Disabled State** | Background `#E0E0E0`, text `#888888`, `cursor: not-allowed`. | Incomplete form state, invalid actions. |

---

## 4. Screen Layouts

### 4.1. Development Requester Selection Screen
- **Placement**: Centered card (`max-width: 520px`) on `#F5F7F6` background.
- **Components**:
  - Title: *"Select Development Requester"*
  - Subtitle badge: *"Testing Mode — Authentication coming in Lab 3"*
  - Dropdown: Populated with active users (`name (email - department)`).
  - Info callout explaining that inactive accounts are filtered out.
  - Primary button: *"Continue to Service Desk"*.

### 4.2. Create Ticket Screen
- **Layout**: 2-column responsive layout within a centered container (`max-width: 960px`).
- **Fields**:
  - **Ticket Number**: Read-only field showing *"[Auto-generated on save]"*.
  - **Requester**: Read-only field showing current active requester name.
  - **Category**: Dropdown selector (Required `*`).
  - **Related System**: Dropdown selector (Required `*`).
  - **Requested Priority**: Segmented radio buttons or Dropdown (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).
  - **Ticket Summary**: Single-line input, max 120 chars, with live character count indicator (Required `*`).
  - **Description**: Multiline textarea (min height 120px), resizable vertically only (Required `*`).
  - **Attachments Section**: Drag & drop or file picker zone (Max 5 files, 5MB each). Allowed file badges (`JPG, PNG, WEBP, PDF`).
  - **Action Bar**: *"Cancel"* button (navigates to My Tickets) and *"Submit Ticket"* button.

### 4.3. My Tickets Dashboard
- **Header Action**: Title *"My Tickets"* and primary *"Create Ticket"* button.
- **Filter Bar**:
  - Search Input: Real-time or debounce search by Ticket Number or Summary keyword.
  - Category Filter dropdown.
  - Priority Filter dropdown.
  - Status Filter dropdown.
  - *"Clear Filters"* button.
- **Ticket Table (Desktop)**:
  - Columns: `Ticket No`, `Created Date`, `Summary`, `Category`, `Priority`, `Status`, `Actions`.
  - Priority & Status displayed as styled badges.
  - Row click navigates to Ticket Detail.
- **Pagination Bar**: Showing *"Showing X to Y of Z tickets"*, previous/next buttons, and page number chips.
- **Empty State**: Friendly illustration/message with a call-to-action button to create the first ticket.

### 4.4. Requester Ticket Detail Screen (View Mode)
- **Header**: Breadcrumbs `My Tickets > Ticket Details` and *"Back to My Tickets"* button.
- **Ticket Metadata Banner**: Two-column read-only grid displaying Ticket Number, Created At, Requester, Category, Related System, Priority, and Status.
- **Content Area**: Full summary and formatted multi-line description in distinct white surface cards.
- **Attachments Area**:
  - List of active attachments with file size, download link button, and *"Remove"* button.
  - Modal dialog for confirming attachment removal with a required *"Reason for removal"* textarea.
  - Audit trail of soft-removed attachments (grayed out with strikethrough, showing removal reason and timestamp, download disabled).

---

## 5. Responsive Behavior

| Viewport | Screen Width | Layout Rules |
|---|---|---|
| **Desktop** | $\ge 992\text{px}$ | Multi-column grid; full data table for My Tickets; modal forms. |
| **Tablet** | $768\text{px} - 991\text{px}$ | 2-column form layouts; compact table with horizontal scroll or wrapped cells. |
| **Mobile** | $< 768\text{px}$ | Single-column stacked fields; My Tickets renders as responsive cards instead of table rows; touch-friendly tap targets ($\ge 44\text{px}$). |

---

## 6. Accessibility & Usability (WCAG 2.1 AA)

- All inputs have explicit `<label htmlFor="...">` bindings.
- Contrast ratio between text and background exceeds `4.5:1`.
- Keyboard navigation: Full tab order across forms, filters, and modal dialogs.
- Clear visual focus ring (`2px solid #0B7A46`) on all interactive controls.
- Screen reader aria-labels on icon-only actions.
