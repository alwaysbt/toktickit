# TokTickIT Lab 3 REST API Specification

## 1. Overview & Conventions

All TokTickIT Lab 3 endpoints follow RESTful architectural design patterns:
- **Base URL**: `http://localhost:3000/api`
- **Content Type**: `application/json` (except file upload endpoints which use `multipart/form-data`)
- **Authentication**: JWT token transmitted via `Authorization: Bearer <token>` header or secure HTTP-only cookie `toktickit_token`.
- **Character Encoding**: UTF-8.
- **Timestamps**: ISO 8601 strings in UTC format (`YYYY-MM-DDTHH:mm:ss.sssZ`).
- **Server-Enforced Identity**: In Lab 3, all requester identities, ownership checks, and role permissions are derived exclusively from the authenticated user context (`req.user`). Any client-supplied `requesterId` in queries or request payloads is discarded.

---

## 2. Standard Error Response Shape

All API errors return a standardized JSON error envelope:

```json
{
  "error": "Short error category title",
  "message": "Human-readable description of what went wrong",
  "details": [
    {
      "field": "email",
      "message": "A user with this email address already exists"
    }
  ]
}
```

### Common HTTP Status Codes:
- `200 OK`: Request succeeded with data payload.
- `201 Created`: Resource successfully created.
- `400 Bad Request`: Validation failure or prohibited transition (e.g. invalid status change, deactivating self).
- `401 Unauthorized`: Missing, invalid, or expired authentication token; or invalid credentials.
- `403 Forbidden`: Authenticated user lacks permission for the requested resource (e.g. Requester accessing Internal Notes or Admin endpoints).
- `404 Not Found`: Target resource does not exist (or concealed to prevent data leakage).
- `409 Conflict`: Business constraint conflict (e.g. duplicate email, exceeding 5 active attachments).
- `410 Gone`: Resource was deleted or soft-removed (e.g. downloading a soft-removed attachment).
- `500 Internal Server Error`: Unexpected unhandled server exception.

---

## 3. Endpoints Specification

### 3.1. Authentication Endpoints

#### `POST /api/auth/login`
Authenticates a user with email and password.
- **Access**: Public
- **Request Body**:
```json
{
  "email": "sarah.johnson@toktickit.com",
  "password": "Password123!"
}
```
- **Response `200 OK`**:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsIn...",
  "user": {
    "id": 3,
    "email": "sarah.johnson@toktickit.com",
    "fullName": "Sarah Johnson",
    "role": "IT_STAFF",
    "mustChangePassword": false
  }
}
```
- **Error Responses**:
  - `401 Unauthorized`: `{"error": "AuthenticationFailed", "message": "Invalid email or password"}` (Returned for non-existent email, wrong password, or inactive account `isActive = false`).

---

#### `POST /api/auth/logout`
Invalidates the current session/token.
- **Access**: Authenticated
- **Response `200 OK`**:
```json
{
  "message": "Logged out successfully"
}
```

---

#### `GET /api/auth/me`
Retrieves the profile and role of the currently authenticated user.
- **Access**: Authenticated
- **Response `200 OK`**:
```json
{
  "user": {
    "id": 3,
    "email": "sarah.johnson@toktickit.com",
    "fullName": "Sarah Johnson",
    "role": "IT_STAFF",
    "mustChangePassword": false
  }
}
```
- **Error Responses**:
  - `401 Unauthorized`: Missing or invalid token.

---

#### `POST /api/auth/change-password`
Changes the user's password. Required at first login if `mustChangePassword` is `true`.
- **Access**: Authenticated
- **Request Body**:
```json
{
  "currentPassword": "InitialPassword123!",
  "newPassword": "NewSecurePassword456!",
  "confirmPassword": "NewSecurePassword456!"
}
```
- **Response `200 OK`**:
```json
{
  "message": "Password changed successfully",
  "user": {
    "id": 3,
    "email": "sarah.johnson@toktickit.com",
    "fullName": "Sarah Johnson",
    "role": "IT_STAFF",
    "mustChangePassword": false
  }
}
```
- **Error Responses**:
  - `400 Bad Request`: Validation failure (new password does not meet complexity rules, passwords do not match, or current password incorrect).

---

### 3.2. Requester Ticketing Endpoints

#### `GET /api/tickets`
Retrieves tickets owned exclusively by the authenticated Requester.
- **Access**: `REQUESTER` role only
- **Query Parameters**:
  - `search` *(string, optional)*: Search term matching ticketNumber or summary.
  - `categoryId` *(integer, optional)*: Filter by Category ID.
  - `requestedPriority` *(string, optional)*: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.
  - `currentStatus` *(string, optional)*: `NEW`, `OPEN`, `IN_PROGRESS`, `WAITING_FOR_REQUESTER`, `RESOLVED`, `CLOSED`, `REOPENED`, `CANCELLED`.
  - `page` *(integer, default: 1)*
  - `pageSize` *(integer, default: 10)*
- **Response `200 OK`**:
```json
{
  "items": [
    {
      "id": 1,
      "ticketNumber": "TKT-2026-000001",
      "summary": "Cannot access campus Wi-Fi in building 4",
      "requestedPriority": "HIGH",
      "currentStatus": "IN_PROGRESS",
      "requesterResolved": false,
      "createdAt": "2026-09-18T08:00:00.000Z",
      "category": { "id": 1, "name": "Network" },
      "relatedSystem": { "id": 2, "name": "Campus Wi-Fi" },
      "attachmentCount": 1
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 10,
  "totalPages": 1
}
```

---

#### `POST /api/tickets`
Creates a new support ticket under the authenticated Requester's identity.
- **Access**: `REQUESTER` role only
- **Request Format**: `multipart/form-data`
- **Fields**:
  - `categoryId` *(number, required)*
  - `relatedSystemId` *(number, required)*
  - `requestedPriority` *(string, required)*: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`
  - `summary` *(string, required, 5–120 characters)*
  - `description` *(string, required, 10–2000 characters)*
  - `attachments` *(files, optional, max 5 files, $\le$ 5 MB each, JPG/PNG/WEBP/PDF)*
- **Response `201 Created`**:
```json
{
  "id": 12,
  "ticketNumber": "TKT-2026-000012",
  "summary": "Projector HDMI port broken in Room 302",
  "description": "The HDMI port is physically loose and displays static.",
  "requestedPriority": "MEDIUM",
  "itPriority": "MEDIUM",
  "currentStatus": "NEW",
  "requesterResolved": false,
  "createdAt": "2026-09-19T06:30:00.000Z",
  "requesterId": 4,
  "categoryId": 2,
  "relatedSystemId": 3,
  "attachments": []
}
```

---

#### `GET /api/tickets/:id`
Retrieves detail of an owned ticket for the Requester.
- **Access**: `REQUESTER` (must be owner), `IT_STAFF`, or `ADMINISTRATOR`
- **Response `200 OK`**:
```json
{
  "id": 12,
  "ticketNumber": "TKT-2026-000012",
  "summary": "Projector HDMI port broken in Room 302",
  "description": "The HDMI port is physically loose and displays static.",
  "requestedPriority": "MEDIUM",
  "itPriority": "MEDIUM",
  "currentStatus": "NEW",
  "requesterResolved": false,
  "createdAt": "2026-09-19T06:30:00.000Z",
  "updatedAt": "2026-09-19T06:30:00.000Z",
  "category": { "id": 2, "name": "Hardware" },
  "relatedSystem": { "id": 3, "name": "Classroom Audio/Visual" },
  "requester": { "id": 4, "fullName": "Emily Davis", "email": "emily.davis@toktickit.com" },
  "owner": null,
  "attachments": [],
  "publicComments": []
}
```
*(Note: `internalNotes` is omitted or empty when requested by `REQUESTER`).*
- **Error Responses**:
  - `403 Forbidden`: Requester attempting to view a ticket owned by another user.

---

#### `PATCH /api/tickets/:id/resolve-intent`
Allows the owning Requester to indicate that their reported issue appears resolved.
- **Access**: `REQUESTER` (must be owner)
- **Response `200 OK`**:
```json
{
  "id": 12,
  "ticketNumber": "TKT-2026-000012",
  "requesterResolved": true,
  "message": "Resolution intent recorded"
}
```

---

### 3.3. IT Staff Ticket Queue & Operations

#### `GET /api/staff/tickets`
Retrieves tickets across all requesters with filtering, sorting, and pagination.
- **Access**: `IT_STAFF` or `ADMINISTRATOR`
- **Query Parameters**:
  - `search` *(string, optional)*: Matches ticketNumber or summary.
  - `status` *(string, optional)*: Filter by TicketStatus enum.
  - `requestedPriority` *(string, optional)*: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.
  - `itPriority` *(string, optional)*: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.
  - `ownerId` *(string/integer, optional)*: Specific user ID or `"unassigned"`.
  - `sortBy` *(string, default: `createdAt`)*: `createdAt`, `updatedAt`, `ticketNumber`, `status`, `itPriority`.
  - `sortOrder` *(string, default: `desc`)*: `asc` or `desc`.
  - `page` *(integer, default: 1)*
  - `pageSize` *(integer, default: 10)*
- **Response `200 OK`**:
```json
{
  "items": [
    {
      "id": 12,
      "ticketNumber": "TKT-2026-000012",
      "summary": "Projector HDMI port broken in Room 302",
      "category": "Hardware",
      "requestedPriority": "MEDIUM",
      "itPriority": "HIGH",
      "currentStatus": "IN_PROGRESS",
      "requester": { "id": 4, "fullName": "Emily Davis" },
      "owner": { "id": 2, "fullName": "Michael Brown" },
      "requesterResolved": true,
      "createdAt": "2026-09-19T06:30:00.000Z",
      "updatedAt": "2026-09-19T07:15:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 10,
  "totalPages": 1
}
```
- **Error Responses**:
  - `403 Forbidden`: If requested by `REQUESTER`.

---

#### `GET /api/staff/tickets/:id`
Retrieves full ticket detail for IT Staff, including attachments, public comments, and internal notes.
- **Access**: `IT_STAFF` or `ADMINISTRATOR`
- **Response `200 OK`**:
```json
{
  "id": 12,
  "ticketNumber": "TKT-2026-000012",
  "summary": "Projector HDMI port broken in Room 302",
  "description": "The HDMI port is physically loose and displays static.",
  "requestedPriority": "MEDIUM",
  "itPriority": "HIGH",
  "currentStatus": "IN_PROGRESS",
  "requesterResolved": true,
  "createdAt": "2026-09-19T06:30:00.000Z",
  "updatedAt": "2026-09-19T07:15:00.000Z",
  "category": { "id": 2, "name": "Hardware" },
  "relatedSystem": { "id": 3, "name": "Classroom Audio/Visual" },
  "requester": { "id": 4, "fullName": "Emily Davis", "email": "emily.davis@toktickit.com" },
  "owner": { "id": 2, "fullName": "Michael Brown", "email": "michael.brown@toktickit.com" },
  "attachments": [],
  "publicComments": [
    {
      "id": 1,
      "content": "A technician is dispatched to Room 302.",
      "createdAt": "2026-09-19T07:00:00.000Z",
      "author": { "id": 2, "fullName": "Michael Brown", "role": "IT_STAFF" }
    }
  ],
  "internalNotes": [
    {
      "id": 1,
      "content": "Spoke with AV vendor. Replacement port module needed.",
      "createdAt": "2026-09-19T07:10:00.000Z",
      "author": { "id": 2, "fullName": "Michael Brown", "role": "IT_STAFF" }
    }
  ]
}
```

---

#### `PATCH /api/staff/tickets/:id/ownership`
Claims ticket or reassigns ownership to another active IT Staff / Administrator.
- **Access**: `IT_STAFF` or `ADMINISTRATOR`
- **Request Body**:
```json
{
  "ownerId": 3
}
```
*(Passing `ownerId: null` unassigns the ticket).*
- **Response `200 OK`**: Returns updated ticket object.
- **Error Responses**:
  - `400 Bad Request`: Target owner is inactive or not an IT Staff / Administrator.

---

#### `PATCH /api/staff/tickets/:id/priority`
Updates the ticket's `itPriority`.
- **Access**: `IT_STAFF` or `ADMINISTRATOR`
- **Request Body**:
```json
{
  "itPriority": "CRITICAL"
}
```
- **Response `200 OK`**: Returns updated ticket object.

---

#### `PATCH /api/staff/tickets/:id/status`
Advances ticket through the permitted status workflow.
- **Access**: `IT_STAFF` or `ADMINISTRATOR`
- **Request Body**:
```json
{
  "status": "RESOLVED"
}
```
- **Response `200 OK`**: Returns updated ticket object.
- **Error Responses**:
  - `400 Bad Request`: Illegal status transition attempted.

---

### 3.4. Comments & Internal Notes Endpoints

#### `POST /api/tickets/:id/comments`
Creates an append-only Public Comment on a ticket.
- **Access**: `REQUESTER` (must own ticket), `IT_STAFF`, or `ADMINISTRATOR`
- **Request Body**:
```json
{
  "content": "Thank you for the update! The projector is working now."
}
```
- **Response `201 Created`**:
```json
{
  "id": 5,
  "ticketId": 12,
  "content": "Thank you for the update! The projector is working now.",
  "createdAt": "2026-09-19T08:00:00.000Z",
  "author": {
    "id": 4,
    "fullName": "Emily Davis",
    "role": "REQUESTER"
  }
}
```

---

#### `GET /api/tickets/:id/comments`
Retrieves all public comments for a ticket in chronological order.
- **Access**: `REQUESTER` (must own ticket), `IT_STAFF`, or `ADMINISTRATOR`
- **Response `200 OK`**: Array of comment objects.

---

#### `POST /api/tickets/:id/notes`
Creates an append-only Internal Note on a ticket.
- **Access**: `IT_STAFF` or `ADMINISTRATOR` only (`REQUESTER` receives 403 Forbidden)
- **Request Body**:
```json
{
  "content": "Vendor invoice #9923 billed to AV department."
}
```
- **Response `201 Created`**:
```json
{
  "id": 3,
  "ticketId": 12,
  "content": "Vendor invoice #9923 billed to AV department.",
  "createdAt": "2026-09-19T08:05:00.000Z",
  "author": {
    "id": 2,
    "fullName": "Michael Brown",
    "role": "IT_STAFF"
  }
}
```

---

#### `GET /api/tickets/:id/notes`
Retrieves all internal notes for a ticket.
- **Access**: `IT_STAFF` or `ADMINISTRATOR` only
- **Response `200 OK`**: Array of note objects.
- **Error Responses**:
  - `403 Forbidden`: If requested by `REQUESTER`.

---

### 3.5. Administrator User Management Endpoints

#### `GET /api/admin/users`
Retrieves the user accounts list.
- **Access**: `ADMINISTRATOR` only
- **Query Parameters**:
  - `search` *(string, optional)*: Matches fullName or email.
  - `role` *(string, optional)*: `REQUESTER`, `IT_STAFF`, `ADMINISTRATOR`.
- **Response `200 OK`**:
```json
[
  {
    "id": 1,
    "fullName": "Alex Thompson",
    "email": "alex.thompson@toktickit.com",
    "role": "ADMINISTRATOR",
    "isActive": true,
    "mustChangePassword": false,
    "createdAt": "2026-09-18T00:00:00.000Z"
  },
  {
    "id": 2,
    "fullName": "Michael Brown",
    "email": "michael.brown@toktickit.com",
    "role": "IT_STAFF",
    "isActive": true,
    "mustChangePassword": false,
    "createdAt": "2026-09-18T00:00:00.000Z"
  }
]
```
- **Error Responses**:
  - `403 Forbidden`: If requested by non-Administrator.

---

#### `POST /api/admin/users`
Provisions a new user account with one role and an initial password.
- **Access**: `ADMINISTRATOR` only
- **Request Body**:
```json
{
  "fullName": "Kevin Patel",
  "email": "kevin.patel@toktickit.com",
  "role": "IT_STAFF",
  "isActive": true,
  "initialPassword": "InitialPassword123!"
}
```
- **Response `201 Created`**:
```json
{
  "id": 8,
  "fullName": "Kevin Patel",
  "email": "kevin.patel@toktickit.com",
  "role": "IT_STAFF",
  "isActive": true,
  "mustChangePassword": true,
  "createdAt": "2026-09-19T08:30:00.000Z"
}
```
- **Error Responses**:
  - `400 Bad Request`: Validation failure (missing required fields, invalid role, weak initial password).
  - `409 Conflict`: A user with this email address already exists.

---

#### `PATCH /api/admin/users/:id`
Updates a user's name, email, role, or active status.
- **Access**: `ADMINISTRATOR` only
- **Request Body**:
```json
{
  "fullName": "Kevin Patel (Senior)",
  "email": "kevin.patel@toktickit.com",
  "role": "IT_STAFF",
  "isActive": false
}
```
- **Response `200 OK`**: Returns updated user object.
- **Error Responses**:
  - `400 Bad Request`:
    - Admin attempting to deactivate their own account.
    - Admin attempting to deactivate or demote the last active Administrator.
  - `409 Conflict`: New email address is already in use by another user.

---

#### `POST /api/admin/users/:id/reset-password`
Sets a new initial password for a user, forcing a password change on next login.
- **Access**: `ADMINISTRATOR` only
- **Request Body**:
```json
{
  "newInitialPassword": "TemporaryPassword123!"
}
```
- **Response `200 OK`**:
```json
{
  "message": "Initial password successfully set. User must change password upon next login."
}
```
- **Error Responses**:
  - `400 Bad Request`: Weak password or target user not found.
