# TokTickIT Lab 2 REST API Specification

## 1. Overview & Conventions

All endpoints adhere to REST principles.
- Base URL: `http://localhost:3000/api`
- Content Type: `application/json` (except multipart file uploads)
- Security Context: In Lab 2, the simulated requester identity is transmitted via query param `requesterId` or header `X-Requester-Id`.

---

## 2. Standard Error Response Shape

All error responses follow this consistent JSON payload:
```json
{
  "error": "Short error title",
  "message": "Detailed explanation of what went wrong",
  "details": [
    { "field": "summary", "message": "Summary must be at least 5 characters" }
  ]
}
```

---

## 3. Endpoints

### 3.1. Reference Data Endpoints

#### `GET /api/requesters`
Returns all active Development Requesters for the selector screen.
- **Query Params**: `activeOnly=true` (default: true)
- **Response `200 OK`**:
```json
[
  {
    "id": 1,
    "name": "Jennifer Anderson",
    "email": "jennifer.anderson@example.com",
    "department": "Marketing",
    "isActive": true
  },
  {
    "id": 2,
    "name": "Michael Brown",
    "email": "michael.brown@example.com",
    "department": "Engineering",
    "isActive": true
  }
]
```

#### `GET /api/categories`
Returns all service categories.
- **Response `200 OK`**:
```json
[
  { "id": 1, "name": "Account and Access" },
  { "id": 2, "name": "Hardware" },
  { "id": 3, "name": "Software" },
  { "id": 4, "name": "Network" }
]
```

#### `GET /api/related-systems`
Returns all active affected systems.
- **Response `200 OK`**:
```json
[
  { "id": 1, "name": "Email", "description": "Corporate Outlook / Exchange" },
  { "id": 2, "name": "Campus Wi-Fi", "description": "Campus wireless network access" },
  { "id": 3, "name": "VPN", "description": "Remote access VPN" },
  { "id": 4, "name": "LEB2 App", "description": "Learning environment platform" },
  { "id": 5, "name": "Printer", "description": "Office network printers" },
  { "id": 6, "name": "Corporate Laptop", "description": "Assigned laptop hardware & OS" }
]
```

---

### 3.2. Ticket Management Endpoints

#### `POST /api/tickets`
Creates a new support ticket. Supports `multipart/form-data` for file uploads or `application/json`.
- **Request Body**:
```json
{
  "requesterId": 1,
  "categoryId": 2,
  "relatedSystemId": 6,
  "requestedPriority": "MEDIUM",
  "summary": "Laptop battery drains quickly",
  "description": "My laptop battery is draining much faster than usual even when the system is idle."
}
```
- **Validation Rules**:
  - `requesterId`: Required, must correspond to an active `RequesterUser`.
  - `categoryId`: Required, must exist.
  - `relatedSystemId`: Required, must exist.
  - `requestedPriority`: Required (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).
  - `summary`: Required, 5 to 120 characters.
  - `description`: Required, 10 to 2000 characters.
  - Attachments: Max 5 files, $\le$ 5MB each, valid MIME types only.
- **Response `201 Created`**:
```json
{
  "id": 1,
  "ticketNumber": "TKT-2026-000001",
  "requesterId": 1,
  "categoryId": 2,
  "relatedSystemId": 6,
  "requestedPriority": "MEDIUM",
  "currentStatus": "New",
  "summary": "Laptop battery drains quickly",
  "description": "My laptop battery is draining much faster than usual...",
  "createdAt": "2026-09-04T03:00:00.000Z",
  "updatedAt": "2026-09-04T03:00:00.000Z",
  "attachments": []
}
```
- **Error Responses**:
  - `400 Bad Request`: Field validation error.
  - `404 Not Found`: Inactive or non-existent requester/category.

---

#### `GET /api/tickets`
Queries paginated tickets owned by the requesting user.
- **Query Parameters**:
  - `requesterId` *(Required)*: Integer ID of the active requester.
  - `search` *(Optional)*: Text to match against `ticketNumber` or `summary`.
  - `categoryId` *(Optional)*: Filter by Category ID.
  - `requestedPriority` *(Optional)*: Filter by Priority (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).
  - `currentStatus` *(Optional)*: Filter by Status (`New`, `In Progress`, `Resolved`, `Closed`).
  - `page` *(Optional, default: 1)*: Page number.
  - `pageSize` *(Optional, default: 10, max: 50)*: Items per page.
  - `sortBy` *(Optional, default: "createdAt")*: Sort field (`createdAt`, `ticketNumber`, `requestedPriority`).
  - `sortOrder` *(Optional, default: "desc")*: `asc` or `desc`.
- **Response `200 OK`**:
```json
{
  "data": [
    {
      "id": 1,
      "ticketNumber": "TKT-2026-000001",
      "summary": "Laptop battery drains quickly",
      "category": { "id": 2, "name": "Hardware" },
      "relatedSystem": { "id": 6, "name": "Corporate Laptop" },
      "requestedPriority": "MEDIUM",
      "currentStatus": "New",
      "attachmentCount": 1,
      "createdAt": "2026-09-04T03:00:00.000Z",
      "updatedAt": "2026-09-04T03:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "pageSize": 10,
    "totalPages": 1
  }
}
```

---

#### `GET /api/tickets/:id`
Retrieves full details for a specific ticket.
- **Headers / Query**: `requesterId` *(Required for ownership verification)*.
- **Response `200 OK`**:
```json
{
  "id": 1,
  "ticketNumber": "TKT-2026-000001",
  "requester": {
    "id": 1,
    "name": "Jennifer Anderson",
    "email": "jennifer.anderson@example.com"
  },
  "category": { "id": 2, "name": "Hardware" },
  "relatedSystem": { "id": 6, "name": "Corporate Laptop" },
  "requestedPriority": "MEDIUM",
  "currentStatus": "New",
  "summary": "Laptop battery drains quickly",
  "description": "My laptop battery is draining much faster than usual even when idle.",
  "createdAt": "2026-09-04T03:00:00.000Z",
  "updatedAt": "2026-09-04T03:00:00.000Z",
  "attachments": [
    {
      "id": 1,
      "originalName": "battery-report.pdf",
      "mimeType": "application/pdf",
      "sizeBytes": 1048576,
      "isRemoved": false,
      "createdAt": "2026-09-04T03:00:00.000Z"
    }
  ]
}
```
- **Error Responses**:
  - `403 Forbidden`: Requester does not own this ticket.
  - `404 Not Found`: Ticket does not exist.

---

### 3.3. Attachment Lifecycle Endpoints

#### `POST /api/tickets/:id/attachments`
Uploads an attachment to an existing ticket.
- **Headers / Query**: `requesterId` *(Must match ticket owner)*.
- **Request**: `multipart/form-data` with field `file`.
- **Response `201 Created`**: Returns the saved `Attachment` object.
- **Error Responses**:
  - `400 Bad Request`: File exceeds 5MB or invalid MIME type or ticket already has 5 active files.
  - `403 Forbidden`: Ownership mismatch.

#### `GET /api/attachments/:id/download`
Downloads the binary content of an active attachment.
- **Query**: `requesterId` *(Must match ticket owner)*.
- **Response `200 OK`**: File stream with `Content-Disposition: attachment; filename="originalName.ext"`.
- **Error Responses**:
  - `410 Gone`: Attachment was soft-removed.
  - `403 Forbidden`: Ownership mismatch.
  - `404 Not Found`: Attachment does not exist.

#### `PATCH /api/attachments/:id/remove`
Soft-removes an attachment with a mandatory reason.
- **Request Body**:
```json
{
  "requesterId": 1,
  "removalReason": "Uploaded incorrect document by mistake"
}
```
- **Response `200 OK`**:
```json
{
  "id": 1,
  "originalName": "battery-report.pdf",
  "isRemoved": true,
  "removalReason": "Uploaded incorrect document by mistake",
  "removedAt": "2026-09-04T03:30:00.000Z"
}
```
- **Error Responses**:
  - `400 Bad Request`: Missing `removalReason`.
  - `403 Forbidden`: Requester does not own the parent ticket.
