# Lab 4 REST API Specification
**Project:** TokTickIT Enterprise IT Helpdesk Service Desk  
**Sprint:** Lab 4 — Actions Taken, Dashboards, Ticket Workflow & Final Regression  
**Base URL:** `/api`

---

## 1. Authentication & Security Conventions

- All endpoints require an authenticated user session established via standard JWT bearer token (`Authorization: Bearer <token>`) or authenticated HTTP-only session cookie.
- Unauthenticated requests return `HTTP 401 Unauthorized`.
- Unauthorized requests violating role boundaries return `HTTP 403 Forbidden`.
- Concurrent modifications with stale timestamps return `HTTP 409 Conflict`.
- Standard JSON Error Envelope:
```json
{
  "error": "Conflict",
  "message": "Ticket has been modified by another user. Please refresh and retry.",
  "details": null
}
```

---

## 2. Actions Taken Endpoints

### 2.1. List Actions Taken for a Ticket
`GET /api/tickets/:id/actions-taken`

- **Authorization:**
  - `REQUESTER`: Permitted **only** if `ticket.requesterId === req.user.id`. Otherwise `403 Forbidden`.
  - `IT_STAFF`, `ADMINISTRATOR`: Permitted for all accessible tickets.
- **URL Parameters:**
  - `id` (integer, required): Target Ticket ID.
- **Success Response (200 OK):**
```json
[
  {
    "id": 101,
    "ticketId": 12,
    "actionDateTime": "2026-10-29T10:30:00.000Z",
    "actionDescription": "Checked Cisco Core switch port GE0/1/4. Re-terminated Ethernet RJ45 jack.",
    "result": "Port link established at 1Gbps full duplex. Packet loss dropped to 0%.",
    "performedBy": {
      "id": 4,
      "fullName": "Michael Chang",
      "email": "mchang@kmutt.ac.th",
      "role": "IT_STAFF"
    },
    "followUpRequired": true,
    "followUpNote": "Monitor ping latency for 24 hours to ensure stable interface state.",
    "attachmentNotes": "switch_port_stats.png in ticket attachments",
    "createdAt": "2026-10-29T10:32:15.000Z",
    "updatedAt": "2026-10-29T10:32:15.000Z"
  }
]
```

---

### 2.2. Record an Action Taken
`POST /api/tickets/:id/actions-taken`

- **Authorization:** `IT_STAFF`, `ADMINISTRATOR` only. (Requesters receive `403 Forbidden`).
- **Actor Authority:** `performedById` is automatically bound to `req.user.id`.
- **Request Body:**
```json
{
  "actionDescription": "Replaced faulty RAM module in slot 2 with 16GB DDR4 module.",
  "result": "System successfully booted into BIOS and completed memory diagnostics without errors.",
  "followUpRequired": true,
  "followUpNote": "Ask user to verify no blue screen crashes during tomorrow's shift.",
  "attachmentNotes": "memtest86_pass_screenshot.jpg"
}
```
- **Validation Rules:**
  - `actionDescription`: string, required, trimmed length between 5 and 2000 characters.
  - `result`: string, required, trimmed length between 3 and 1000 characters.
  - `followUpRequired`: boolean, optional (defaults to `false`).
  - `followUpNote`: string, required if `followUpRequired === true` (trimmed 3 to 1000 chars).
  - `attachmentNotes`: string, optional, up to 500 characters.
- **Success Response (201 Created):**
```json
{
  "id": 102,
  "ticketId": 12,
  "actionDateTime": "2026-10-29T11:00:00.000Z",
  "actionDescription": "Replaced faulty RAM module in slot 2 with 16GB DDR4 module.",
  "result": "System successfully booted into BIOS and completed memory diagnostics without errors.",
  "performedBy": {
    "id": 4,
    "fullName": "Michael Chang",
    "email": "mchang@kmutt.ac.th",
    "role": "IT_STAFF"
  },
  "followUpRequired": true,
  "followUpNote": "Ask user to verify no blue screen crashes during tomorrow's shift.",
  "attachmentNotes": "memtest86_pass_screenshot.jpg",
  "createdAt": "2026-10-29T11:00:00.000Z",
  "updatedAt": "2026-10-29T11:00:00.000Z"
}
```
- **Error Responses:**
  - `400 Bad Request`: Validation failure (e.g., missing description, missing follow-up note when required).
  - `403 Forbidden`: Authenticated user is a `REQUESTER`.
  - `404 Not Found`: Ticket with `:id` does not exist.

---

### 2.3. Update an Action Taken
`PUT /api/tickets/:id/actions-taken/:actionId`

- **Authorization:** `ADMINISTRATOR` or original author (`actionTaken.performedById === req.user.id`).
- **Request Body:** Same schema as `POST /api/tickets/:id/actions-taken`.
- **Success Response (200 OK):** Updated `ActionTaken` record.

---

## 3. Ticket Workflow & Resolution Gate Endpoints

### 3.1. Update Ticket Status (with Concurrency Control)
`PATCH /api/tickets/:id/status`

- **Authorization:** `IT_STAFF`, `ADMINISTRATOR` only.
- **Request Body:**
```json
{
  "status": "Resolved",
  "expectedUpdatedAt": "2026-10-29T09:15:30.000Z"
}
```
- **Validation & Business Logic:**
  - `status`: Must be one of the permitted transitions from the ticket's current status (see Specification Section 5.2).
  - `expectedUpdatedAt`: ISO date string of the ticket when last loaded by the client.
    - If `ticket.updatedAt.toISOString() !== expectedUpdatedAt`, abort and return `HTTP 409 Conflict`.
- **Success Response (200 OK):**
```json
{
  "id": 12,
  "ticketNumber": "TKT-2026-000012",
  "currentStatus": "Resolved",
  "updatedAt": "2026-10-29T11:05:00.000Z"
}
```
- **Error Responses:**
  - `400 Bad Request`: Attempting an invalid status transition (e.g. `New` $\rightarrow$ `Closed`).
  - `409 Conflict`: Ticket was modified concurrently by another user.

---

### 3.2. Requester Advisory Resolution Indicator
`POST /api/tickets/:id/requester-resolve`

- **Authorization:** `REQUESTER` (must own the ticket: `ticket.requesterId === req.user.id`).
- **Business Logic:**
  - Sets `ticket.requesterResolved = true`.
  - Leaves `ticket.currentStatus` unchanged (Resolution Gate rule).
- **Success Response (200 OK):**
```json
{
  "id": 12,
  "ticketNumber": "TKT-2026-000012",
  "currentStatus": "In Progress",
  "requesterResolved": true,
  "message": "Advisory resolution recorded. IT Staff will review and formally resolve the ticket."
}
```

---

## 4. Role Dashboard Endpoints

### 4.1. Requester Dashboard
`GET /api/dashboard/requester`

- **Authorization:** Authenticated `REQUESTER` (evaluates metrics strictly for `req.user.id`).
- **Success Response (200 OK):**
```json
{
  "metrics": {
    "openTickets": 3,
    "inProgress": 2,
    "waitingForRequester": 1,
    "recentlyResolved": 5,
    "closed": 12
  },
  "recentTickets": [
    {
      "id": 12,
      "ticketNumber": "TKT-2026-000012",
      "summary": "Laptop battery drains quickly",
      "currentStatus": "In Progress",
      "requestedPriority": "MEDIUM",
      "updatedAt": "2026-10-29T11:05:00.000Z"
    }
  ]
}
```

---

### 4.2. IT Staff / Admin Dashboard
`GET /api/dashboard/staff`

- **Authorization:** `IT_STAFF`, `ADMINISTRATOR` only. (Requesters receive `403 Forbidden`).
- **Success Response (200 OK):**
```json
{
  "metrics": {
    "unassigned": 14,
    "myAssigned": 16,
    "byStatus": {
      "New": 14,
      "Open": 23,
      "InProgress": 18,
      "WaitingForRequester": 7,
      "Resolved": 10
    },
    "byPriority": {
      "CRITICAL": 3,
      "HIGH": 8,
      "MEDIUM": 25,
      "LOW": 16
    }
  },
  "recentTickets": [
    {
      "id": 34,
      "ticketNumber": "TKT-2026-000034",
      "summary": "Core Switch Port Down",
      "currentStatus": "Open",
      "itPriority": "CRITICAL",
      "owner": {
        "id": 4,
        "fullName": "Michael Chang"
      },
      "updatedAt": "2026-10-29T11:00:00.000Z"
    }
  ],
  "adminMetrics": {
    "totalUsers": 12,
    "activeStaff": 4,
    "activeRequesters": 7
  }
}
```
*(Note: `adminMetrics` is included if and only if `req.user.role === 'ADMINISTRATOR'`)*.
