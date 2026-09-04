# TokTickIT Lab 2 REST API Specification

## 1. Overview & Conventions

All TokTickIT Lab 2 endpoints follow RESTful architectural patterns:
- **Base URL**: `http://localhost:3000/api`
- **Content Type**: `application/json` (except file upload endpoints which use `multipart/form-data`)
- **Simulated Identity Context**: In Lab 2, user authentication is simulated via the Development Requester Selector. Frontend requests transmit the active user's ID via the custom HTTP header `X-Requester-Id: <id>` or through query parameter `requesterId=<id>`.
- **Character Encoding**: UTF-8.
- **Timestamps**: ISO 8601 strings in UTC format (`YYYY-MM-DDTHH:mm:ss.sssZ`).

---

## 2. Standard Error Response Shape

All API errors return a standardized JSON error envelope:

```json
{
  "error": "Short error category title",
  "message": "Human-readable description of what went wrong",
  "details": [
    {
      "field": "summary",
      "message": "Summary must be between 5 and 120 characters"
    }
  ]
}
```

When no field-specific validation errors exist, `details` is omitted or returned as an empty array `[]`.

---

## 3. Endpoints Specification

### 3.1. Reference Data Endpoints

#### `GET /api/requesters`
Retrieves development requesters for the simulated user login/selector screen.
- **Query Parameters**:
  - `activeOnly` *(boolean, optional, default: `true`)*: When `true`, filters out inactive users (`isActive = false`).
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
  },
  {
    "id": 3,
    "name": "Sarah Johnson",
    "email": "sarah.johnson@example.com",
    "department": "Finance",
    "isActive": true
  },
  {
    "id": 4,
    "name": "David Lee",
    "email": "david.lee@example.com",
    "department": "Operations",
    "isActive": true
  }
]
```
- **Error Responses**:
  - `500 Internal Server Error`: Database query failure.

---

#### `GET /api/categories`
Retrieves all service categories used to classify support requests.
- **Response `200 OK`**:
```json
[
  { "id": 1, "name": "Account and Access" },
  { "id": 2, "name": "Hardware" },
  { "id": 3, "name": "Software" },
  { "id": 4, "name": "Network" }
]
```
- **Error Responses**:
  - `500 Internal Server Error`: Database query failure.

---

#### `GET /api/related-systems`
Retrieves all active systems, devices, and platforms affected by tickets.
- **Response `200 OK`**:
```json
[
  { "id": 1, "name": "Email", "description": "Corporate Outlook / Exchange" },
  { "id": 2, "name": "Campus Wi-Fi", "description": "Campus wireless network access" },
  { "id": 3, "name": "VPN", "description": "Remote access VPN" },
  { "id": 4, "name": "LEB2 App", "description": "Learning environment platform" },
  { "id": 5, "name": "Grade Submission App", "description": "Faculty grading system" },
  { "id": 6, "name": "Printer", "description": "Office network printers" },
  { "id": 7, "name": "Corporate Laptop", "description": "Assigned laptop hardware & OS" }
]
```
- **Error Responses**:
  - `500 Internal Server Error`: Database query failure.

---

### 3.2. Ticket Management Endpoints

#### `POST /api/tickets`
Creates a support ticket for the active Development Requester. Supports JSON payload (or `multipart/form-data` with attached files).

- **Headers**:
  - `Content-Type: application/json` or `multipart/form-data`
  - `X-Requester-Id: <id>` *(optional if included in body)*
- **Request Body (JSON)**:
```json
{
  "requesterId": 1,
  "categoryId": 2,
  "relatedSystemId": 7,
  "requestedPriority": "MEDIUM",
  "summary": "Laptop battery drains quickly",
  "description": "My laptop battery is draining much faster than usual even when the system is idle. This started happening after last week's Windows update."
}
```
- **Validation Constraints**:
  - `requesterId`: Required integer; must reference an existing active `RequesterUser`.
  - `categoryId`: Required integer; must reference an existing `Category`.
  - `relatedSystemId`: Required integer; must reference an existing `RelatedSystem`.
  - `requestedPriority`: Required string; must be one of `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.
  - `summary`: Required string; trimmed; length must be between 5 and 120 characters.
  - `description`: Required string; trimmed; length must be between 10 and 2000 characters.
  - Optional files: Max 5 files; $\le 5$ MB per file; MIME types limited to JPG, PNG, WEBP, PDF.
- **Response `201 Created`**:
```json
{
  "id": 1,
  "ticketNumber": "TKT-2026-000123",
  "requesterId": 1,
  "categoryId": 2,
  "relatedSystemId": 7,
  "requestedPriority": "MEDIUM",
  "itPriority": "MEDIUM",
  "currentStatus": "New",
  "ticketOwner": null,
  "summary": "Laptop battery drains quickly",
  "description": "My laptop battery is draining much faster than usual even when the system is idle. This started happening after last week's Windows update.",
  "resolutionSummary": null,
  "createdAt": "2026-09-04T07:30:00.000Z",
  "updatedAt": "2026-09-04T07:30:00.000Z",
  "attachments": []
}
```
- **Error Responses**:
  - `400 Bad Request`: Field validation failure, invalid MIME type, or file $> 5$ MB.
  - `404 Not Found`: Referencing non-existent category, system, or inactive requester.
  - `500 Internal Server Error`: Unexpected server or database exception.

---

#### `GET /api/tickets`
Returns a paginated list of tickets owned by the active Requester. Enforces strict data isolation.

- **Query Parameters**:
  - `requesterId` *(integer, Required)*: Active requester ID.
  - `search` *(string, Optional)*: Substring search matching `ticketNumber` or `summary` (case-insensitive).
  - `categoryId` *(integer, Optional)*: Filter by Category ID.
  - `requestedPriority` *(string, Optional)*: Filter by Priority (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).
  - `currentStatus` *(string, Optional)*: Filter by Status (`New`, `InProgress`, `Resolved`, `Closed`).
  - `sortBy` *(string, Optional, default: `"createdAt"`)*: Sort field (`createdAt`, `ticketNumber`, `requestedPriority`, `currentStatus`, `summary`).
  - `sortOrder` *(string, Optional, default: `"desc"`)*: `asc` or `desc`. Secondary sort is always `id DESC`.
  - `page` *(integer, Optional, default: `1`)*: 1-indexed page number. Automatically sanitizes $< 1$ to `1`.
  - `pageSize` *(integer, Optional, default: `10`)*: Items per page (allowed: 5, 10, 20, 50; clamped at max 50).
- **Response `200 OK`**:
```json
{
  "data": [
    {
      "id": 1,
      "ticketNumber": "TKT-2026-000123",
      "summary": "Laptop battery drains quickly",
      "category": { "id": 2, "name": "Hardware" },
      "relatedSystem": { "id": 7, "name": "Corporate Laptop" },
      "requestedPriority": "MEDIUM",
      "itPriority": "MEDIUM",
      "currentStatus": "New",
      "ticketOwner": null,
      "attachmentCount": 2,
      "createdAt": "2026-09-04T07:30:00.000Z",
      "updatedAt": "2026-09-04T07:30:00.000Z"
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
- **Error Responses**:
  - `400 Bad Request`: Missing `requesterId` or invalid query parameters.
  - `500 Internal Server Error`: Unexpected server exception.

---

#### `GET /api/tickets/:id`
Retrieves full details for a single ticket. Enforces ownership verification.

- **URL Parameters**:
  - `id`: Integer primary key of the ticket.
- **Headers / Query**:
  - `X-Requester-Id: <id>` or `?requesterId=<id>` *(Required)*
- **Ownership Check**:
  - The backend verifies `ticket.requesterId === requesterId`. If unequal, returns `403 Forbidden`.
- **Response `200 OK`**:
```json
{
  "id": 1,
  "ticketNumber": "TKT-2026-000123",
  "requester": {
    "id": 1,
    "name": "Jennifer Anderson",
    "email": "jennifer.anderson@example.com",
    "department": "Marketing"
  },
  "category": { "id": 2, "name": "Hardware" },
  "relatedSystem": { "id": 7, "name": "Corporate Laptop", "description": "Assigned laptop hardware & OS" },
  "requestedPriority": "MEDIUM",
  "itPriority": "MEDIUM",
  "currentStatus": "New",
  "ticketOwner": null,
  "summary": "Laptop battery drains quickly",
  "description": "My laptop battery is draining much faster than usual even when the system is idle. This started happening after last week's Windows update.",
  "resolutionSummary": null,
  "createdAt": "2026-09-04T07:30:00.000Z",
  "updatedAt": "2026-09-04T07:30:00.000Z",
  "attachments": [
    {
      "id": 1,
      "ticketId": 1,
      "originalName": "battery-diagnostics.pdf",
      "mimeType": "application/pdf",
      "sizeBytes": 1048576,
      "isRemoved": false,
      "removalReason": null,
      "removedAt": null,
      "createdAt": "2026-09-04T07:30:00.000Z"
    },
    {
      "id": 2,
      "ticketId": 1,
      "originalName": "battery-chart.png",
      "mimeType": "image/png",
      "sizeBytes": 524288,
      "isRemoved": true,
      "removalReason": "Uploaded outdated battery log screenshot",
      "removedAt": "2026-09-04T08:00:00.000Z",
      "createdAt": "2026-09-04T07:30:00.000Z"
    }
  ]
}
```
- **Error Responses**:
  - `400 Bad Request`: Invalid or missing `requesterId`.
  - `403 Forbidden`: Requester does not own this ticket (`{"error": "Forbidden", "message": "You do not have permission to view this ticket"}`).
  - `404 Not Found`: Ticket with `:id` does not exist.
  - `500 Internal Server Error`: Unexpected server exception.

---

### 3.3. Attachment Lifecycle Endpoints

#### `POST /api/tickets/:id/attachments`
Uploads a new attachment to an existing ticket owned by the requester.

- **URL Parameters**:
  - `id`: Integer ticket ID.
- **Headers**:
  - `Content-Type: multipart/form-data`
  - `X-Requester-Id: <id>` *(Required)*
- **Form Data**:
  - `file`: Single binary file (JPG, PNG, WEBP, or PDF).
- **Validation Rules**:
  - Ticket must belong to the active requester (`403 Forbidden` if ownership fails).
  - Total active attachments (`isRemoved = false`) on this ticket must not exceed 5 (`409 Conflict` if already 5).
  - File size must not exceed 5 MB (`413 Payload Too Large` / `400 Bad Request`).
  - MIME type must be allowed (`415 Unsupported Media Type` / `400 Bad Request`).
- **Response `201 Created`**:
```json
{
  "id": 3,
  "ticketId": 1,
  "originalName": "event-log.pdf",
  "mimeType": "application/pdf",
  "sizeBytes": 2097152,
  "isRemoved": false,
  "removalReason": null,
  "removedAt": null,
  "createdAt": "2026-09-04T08:15:00.000Z"
}
```
- **Error Responses**:
  - `400 Bad Request`: No file uploaded or invalid file format.
  - `403 Forbidden`: User does not own the parent ticket.
  - `404 Not Found`: Parent ticket not found.
  - `409 Conflict`: Ticket already has maximum 5 active attachments.
  - `413 Payload Too Large`: Uploaded file exceeds 5 MB.
  - `415 Unsupported Media Type`: Unpermitted MIME type.

---

#### `GET /api/attachments/:id`
Retrieves metadata for a specific attachment file.

- **URL Parameters**:
  - `id`: Integer attachment ID.
- **Headers / Query**:
  - `X-Requester-Id: <id>` or `?requesterId=<id>` *(Required)*
- **Response `200 OK`**:
```json
{
  "id": 1,
  "ticketId": 1,
  "originalName": "battery-diagnostics.pdf",
  "mimeType": "application/pdf",
  "sizeBytes": 1048576,
  "isRemoved": false,
  "removalReason": null,
  "removedAt": null,
  "createdAt": "2026-09-04T07:30:00.000Z"
}
```
- **Error Responses**:
  - `403 Forbidden`: Requester does not own the parent ticket.
  - `404 Not Found`: Attachment does not exist.

---

#### `GET /api/attachments/:id/download`
Streams the binary content of an active attachment for download or preview.

- **URL Parameters**:
  - `id`: Integer attachment ID.
- **Headers / Query**:
  - `X-Requester-Id: <id>` or `?requesterId=<id>` *(Required)*
- **Behavior & Security**:
  - Verifies parent ticket ownership against `requesterId` (`403 Forbidden` on mismatch).
  - Checks `isRemoved`: If `true`, streaming is permanently blocked and returns `410 Gone`.
- **Response `200 OK`**:
  - Headers:
    - `Content-Disposition: attachment; filename="battery-diagnostics.pdf"`
    - `Content-Type: application/pdf`
    - `Content-Length: 1048576`
  - Body: Binary file stream.
- **Error Responses**:
  - `403 Forbidden`: User does not own the ticket containing this attachment.
  - `404 Not Found`: Attachment does not exist or physical file missing.
  - `410 Gone`: Attachment was soft-removed (`{"error": "Gone", "message": "This attachment has been removed and is no longer available for download."}`).

---

#### `PATCH /api/attachments/:id/remove`
Soft-removes an attachment from a ticket with a required removal rationale.

- **URL Parameters**:
  - `id`: Integer attachment ID.
- **Headers**:
  - `Content-Type: application/json`
  - `X-Requester-Id: <id>` *(Required)*
- **Request Body**:
```json
{
  "requesterId": 1,
  "removalReason": "Uploaded incorrect diagnostic report by mistake"
}
```
- **Validation Rules**:
  - `removalReason`: Required string, trimmed, between 3 and 255 characters.
  - User must own the parent ticket (`403 Forbidden` if ownership fails).
  - Attachment must not already be soft-removed (`400 Bad Request` or idempotent `200 OK`).
- **Response `200 OK`**:
```json
{
  "id": 1,
  "ticketId": 1,
  "originalName": "battery-diagnostics.pdf",
  "mimeType": "application/pdf",
  "sizeBytes": 1048576,
  "isRemoved": true,
  "removalReason": "Uploaded incorrect diagnostic report by mistake",
  "removedAt": "2026-09-04T08:30:00.000Z",
  "createdAt": "2026-09-04T07:30:00.000Z"
}
```
- **Error Responses**:
  - `400 Bad Request`: Missing or blank `removalReason`.
  - `403 Forbidden`: Requester does not own the parent ticket.
  - `404 Not Found`: Attachment does not exist.

---

## 4. Expected HTTP Status Codes Matrix

| HTTP Status | Name | Meaning & Scenario in Lab 2 |
|---|---|---|
| `200` | **OK** | Successful retrieval of reference data, ticket list, ticket details, attachment metadata, active attachment stream, or soft-removal update. |
| `201` | **Created** | Successful creation of a Ticket or upload of an Attachment. Returns created resource and location headers. |
| `400` | **Bad Request** | Malformed request body, invalid query parameters, or field validation failure (e.g. summary < 5 chars, empty removal reason). |
| `403` | **Forbidden** | Ownership check failure: Requester attempts to view, upload to, or download from a ticket belonging to a different requester. |
| `404` | **Not Found** | Requested ticket, attachment, category, or requester ID does not exist in the database. |
| `409` | **Conflict** | Limit violation: Attempting to upload when ticket already has the maximum 5 active attachments. |
| `410` | **Gone** | Download request for a soft-removed attachment. Resource was intentionally removed and will not be served. |
| `413` | **Payload Too Large** | Uploaded attachment file exceeds the maximum 5 MB (5,242,880 bytes) size constraint. |
| `415` | **Unsupported Media Type** | Uploaded file MIME type is not among the allowed formats (JPG, PNG, WEBP, PDF). |
| `500` | **Internal Server Error** | Unexpected server or database exception. Error response safely sanitizes internals to prevent leaking stack traces. |
