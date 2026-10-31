# Lab 4 UI Specification & Zen Green Design System
**Project:** TokTickIT Enterprise IT Helpdesk Service Desk  
**Sprint:** Lab 4 — Actions Taken, Dashboards, Ticket Workflow & Final Regression  
**Target Design Language:** Zen Green Design System (Lab 2–4 Baseline)

---

## 1. Zen Green Design System Tokens

| Token Name | Hex Value | Primary Application |
|---|---|---|
| **Primary Green** | `#006B3C` | App header, primary CTAs, main brand accents |
| **Secondary Green** | `#0B7A46` | Active navigation tabs, link hover, active states |
| **Pale Green** | `#EAF6EF` | Selected table rows, metric card highlights, subtle banners |
| **Page Background**| `#F5F7F6` | Neutral application background |
| **Card / Surface** | `#FFFFFF` | Form containers, modal bodies, dashboard cards, tables |
| **Border Neutral** | `#DDE5E0` | Subtle container borders and input boundaries |
| **Text Primary** | `#1C2D24` | Primary high-contrast typography |
| **Text Muted** | `#5F7367` | Timestamps, secondary labels, helper hints |
| **Read-Only Shading**| `#F1F5F3` | Non-editable fields, auto-filled actor inputs |
| **State: Error** | `#D32F2F` | Form validation error text and input focus rings |
| **State: Warning** | `#E65100` | Warning callouts, high-priority badges |
| **State: Success** | `#2E7D32` | Confirmation banners, resolved badges |
| **State: Critical**| `#B71C1C` | Critical priority badges |

---

## 2. Navigation & Application Shell

### 2.1. Navigation Header
- **Brand Logo:** TokTickIT leaf/shield logo in pure white over `#006B3C`.
- **Role-Appropriate Links:**
  - **Requester:** `Dashboard` | `My Tickets` | `Create Ticket` | `Profile (User Dropdown)`
  - **IT Staff:** `Dashboard` | `Ticket Queue` | `Create Ticket` | `Profile (User Dropdown)`
  - **Administrator:** `Dashboard` | `Ticket Queue` | `User Management` | `Create Ticket` | `Profile (User Dropdown)`
- **Active Tab Styling:**
  - Active tab text is bold white with a bottom indicator border (4px, `#0B7A46`) or a background pill tint (`rgba(255, 255, 255, 0.15)`).

---

## 3. Screen Specifications

### 3.1. IT Staff Dashboard (`/staff/dashboard` or `/dashboard`)
1. **Welcome Header:**
   - Greeting: `"Welcome back, {User Full Name}!"`
   - Subtitle: `"Here's what's happening with your queue today."`
   - Action: Refresh button with subtle reload icon and timestamp.
2. **Metric Summary Cards Grid:**
   - Displayed as 4–5 cards in a horizontal grid on desktop (2-col on tablet, 1-col on mobile):
     - **Unassigned Tickets:** Large numeral, subtitle `"Needs owner"`, clickable drill-down $\rightarrow$ `/staff/tickets?owner=unassigned`.
     - **My Assigned:** Large numeral, subtitle `"Tickets coordinated by you"`, clickable drill-down $\rightarrow$ `/staff/tickets?owner=me`.
     - **Waiting for Requester:** Large numeral, subtitle `"Awaiting user input"`, clickable drill-down $\rightarrow$ `/staff/tickets?status=Waiting%20for%20Requester`.
     - **Critical / High Priority:** Large numeral (highlighted in `#B71C1C` or amber), clickable drill-down $\rightarrow$ `/staff/tickets?priority=CRITICAL`.
3. **Queue Overview & Quick Actions:**
   - Left Panel (65% width on desktop): **"Recent Queue Activity"** table showing top 5 most recently active tickets with status badges and one-click link to Ticket Detail.
   - Right Panel (35% width on desktop): **"Quick Actions"** card containing:
     - `+ Create Ticket` button (primary green `#006B3C`).
     - `Search Tickets` button (secondary outline).
     - `My Queue` button (secondary outline).
4. **Administrator Dashboard Extension:**
   - Appended below operational cards: **"System User Overview"** card displaying total users, active IT staff, and active requesters with a direct link to `User Management`.

---

### 3.2. Requester Dashboard (`/dashboard`)
1. **Welcome Header:**
   - Greeting: `"Welcome, {User Full Name}!"`
   - Subtitle: `"Here's the latest on your requests."`
2. **Requester Metric Cards:**
   - **My Open Tickets:** Numeral, drill-down $\rightarrow$ `/my-tickets?status=open`.
   - **In Progress:** Numeral, drill-down $\rightarrow$ `/my-tickets?status=In%20Progress`.
   - **Recently Resolved:** Numeral, drill-down $\rightarrow$ `/my-tickets?status=Resolved`.
   - **Closed:** Numeral, drill-down $\rightarrow$ `/my-tickets?status=Closed`.
3. **My Recent Tickets & Quick Actions:**
   - Left Panel: **"My Recent Tickets"** table (Ticket Number, Summary, Status badge, Updated Date).
   - Right Panel: **"Quick Actions"** (`+ Create Ticket` primary button, `View My Tickets` outline button).

---

### 3.3. Ticket Detail: Actions Taken Section
1. **Placement:**
   - Located on the Ticket Detail screen immediately below the core Ticket Overview card and above Collaboration (Public Comments / Internal Notes).
2. **Section Header:**
   - Title: `"Actions Taken"` with counter badge showing total logged actions.
   - For IT Staff & Admin: `"+ Add Action Taken"` button in `#006B3C`.
   - For Requesters: Button is hidden; header indicates `"Work log recorded by IT operations"`.
3. **Actions Taken Table / Card Presentation:**
   - **Desktop View ($\ge 992\text{px}$):**
     - Table columns: `Date/Time` | `Performed By` | `Action Description` | `Result` | `Follow-Up` | `Attachment Ref` | `Actions` (Edit button for author/admin).
     - Follow-up indicator: If `followUpRequired = true`, render an amber warning pill badge `"Follow-up Needed"` with popover or subtext displaying `followUpNote`.
   - **Mobile View ($< 768\text{px}$):**
     - Card-based work items stacked vertically.
     - Top row: Date/time and Performed by badge.
     - Body: Description and Result in labeled sections.
     - Bottom row: Follow-up badge and attachment notes.
4. **Add / Edit Action Taken Modal:**
   - **Performed By:** Auto-filled text field, read-only with `#F1F5F3` background, displaying logged-in user name and role.
   - **Action Date/Time:** Auto-populated with current timestamp (formatted in local time).
   - **Action Description (`*`):** Textarea, 3 rows, placeholder `"Describe what diagnostic steps or repair actions were performed..."`. Inline error message if $< 5$ chars.
   - **Result (`*`):** Textarea, 2 rows, placeholder `"Describe the immediate outcome or system state..."`. Inline error message if $< 3$ chars.
   - **Follow-Up Required:** Checkbox toggle.
   - **Follow-Up Note:** Textarea, conditionally visible and required if checkbox is checked. Helper text: `"Specify next steps or monitoring required."`.
   - **Attachment Notes:** Text input, optional, placeholder `"e.g., see switch_port_stats.png in attachments"`.
   - **Buttons:**
     - Cancel: Neutral outline.
     - Save Action: `#006B3C` button; while saving, disabled with spinner and text `"Saving Action..."`.

---

### 3.4. Ticket Status Workflow & Resolution Gate UI
1. **Status Transition Control:**
   - Located in the Ticket Detail header or operational sidebar.
   - Status dropdown displays only the transitions permitted from the current status (BR-07).
   - Confirmation prompt on major state changes (e.g., closing or cancelling).
2. **Requester Resolution Feedback:**
   - Requesters see a `"Problem Appears Resolved"` button.
   - Clicking displays a confirmation: *"Thank you! Our IT team will review the work and formally close the ticket."*
   - Status badge shows an informational callout: `"[Requester indicated resolved]"` without prematurely marking the ticket as closed.
3. **Optimistic Concurrency Conflict Dialog:**
   - If an update encounters `409 Conflict`, display a non-dismissible modal alert:
     - Heading: `"Ticket Updated by Another User"`
     - Body: `"Michael Chang updated this ticket while you were viewing it. Please reload the ticket to view the latest status before making changes."`
     - Action: `"Reload Ticket"` primary button.

---

## 4. Responsive & Accessibility Rules

- **Breakpoints:**
  - Desktop: $\ge 992\text{px}$ (Grid layouts, full tables, fixed sidebar).
  - Tablet: $768\text{px} \le \text{width} < 992\text{px}$ (Stacked 2-col metric cards, scrollable table).
  - Mobile: $< 768\text{px}$ (Single column, card transformations, minimum tap targets $\ge 44\text{px}$, zero horizontal scroll).
- **Accessibility:**
  - All form controls have associated `<label>` elements.
  - Required fields marked with red asterisk (`*`) and `aria-required="true"`.
  - Inline error messages associated via `aria-describedby`.
  - Non-color cues: Badges include both icons and text labels (e.g. `⚠️ Follow-up Needed`).
