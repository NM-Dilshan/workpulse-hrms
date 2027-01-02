# WorkPulse HTTP API

Local base URL is `http://localhost:5000/api`.

## GET /health

No credentials or body required. HTTP 200 reports that the Express process can respond. The timestamp is generated for each request in UTC. This endpoint does not check a database.

```json
{
  "success": true,
  "message": "WorkPulse API is running",
  "timestamp": "2027-01-01T08:00:00.000Z"
}
```

## Errors

Unknown paths return HTTP 404 with this body.

```json
{ "success": false, "message": "Requested resource not found" }
```

Unexpected errors return HTTP 500 with the same shape and the message "Internal server error". Invalid JSON returns 400, payloads over 100 KiB return 413 and unsupported encodings return 415. Responses omit internal traces.

## GET /ready

This uncached endpoint issues a MongoDB ping with a 2500 ms timeout. Use it for routing traffic. Keep /health for process liveness. During initial connection the HTTP listener has not started yet.

HTTP 200 when responsive

```json
{
  "success": true,
  "message": "WorkPulse API is ready",
  "database": "connected",
  "timestamp": "2027-01-01T16:26:19.769Z"
}
```

HTTP 503 when disconnected or ping fails

```json
{
  "success": false,
  "message": "Database unavailable",
  "database": "disconnected",
  "timestamp": "2027-01-01T16:27:00.000Z"
}
```

Both timestamps are dynamic UTC examples. General database errors use the standard success and message fields. Invalid documents or IDs return 400, duplicate keys 409 and connectivity errors 503. Unknown conflicts omit index details.

## Authentication API

All paths below are relative to /api. Auth responses use Cache-Control no-store. Every POST and PATCH requires these headers, including login and logout.

```http
Origin: http://localhost:3000
X-WorkPulse-Request: 1
Content-Type: application/json
```

Replace Origin with the configured CLIENT_URL. Browsers set it automatically. Use a credential-enabled client and a cookie jar. Send the workpulse_session cookie automatically for authenticated requests. No bearer token is required. The examples contain placeholders only.

Invalid JSON, unexpected fields, invalid types or an unsupported content type return 400. An untrusted or absent origin or missing custom header returns 403. Database outages can return 503 and unexpected errors return 500. The standard failure shape is `{"success":false,"message":"Authentication required"}`. Invalid or expired authentication on protected endpoints returns 401 and clears the stale cookie.

### POST /auth/login

Public for existing administrators and employees. Use the mutation headers. Send a valid email up to 254 characters and a nonempty password up to 72 UTF-8 bytes. Email is trimmed and lowercased. Passwords retain spaces. No other fields are accepted.

```json
{ "email": "person@example.org", "password": "<current password>" }
```

HTTP 200 sets the HTTP-only cookie. An administrator may have no employeeId.

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "<id>",
      "employeeId": "EX-01",
      "fullName": "Example Person",
      "email": "person@example.org",
      "role": "EMPLOYEE",
      "mustChangePassword": true
    }
  }
}
```

Unknown email, incorrect password and disabled account all return 401 with "Invalid email or password". Five failed attempts per IP within 15 minutes cause subsequent requests to return 429. Successful logins do not count. A true mustChangePassword restricts protected business access until the password changes.

### GET /auth/me

Authenticated, including restricted sessions. Send the session cookie with no body. No mutation headers are needed. Returns the current profile from MongoDB without rotating the cookie. Optional fields are omitted when absent. Missing authentication returns 401.

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "<id>",
      "employeeId": "EX-01",
      "fullName": "Example Person",
      "email": "person@example.org",
      "phone": "0000000000",
      "department": "Example",
      "designation": "Tester",
      "role": "EMPLOYEE",
      "isActive": true,
      "mustChangePassword": true
    }
  }
}
```

### PATCH /auth/change-password

Authenticated, including restricted sessions. Send the cookie and mutation headers. The current password must verify. The new password must differ, match confirmation, have 12 or more characters including uppercase, lowercase, digit and special character, and fit within 72 UTF-8 bytes. Never send a user ID.

```json
{
  "currentPassword": "<current password>",
  "newPassword": "<new password>",
  "confirmPassword": "<new password>"
}
```

HTTP 200 revokes old sessions, replaces the cookie and removes the first-login restriction.

```json
{
  "success": true,
  "message": "Password changed successfully",
  "data": {
    "user": { "id": "<id>", "role": "EMPLOYEE", "mustChangePassword": false }
  }
}
```

Incorrect current password, reuse or failed policy returns 400. Stale requests may return 401 during authentication or 409 during the update. More than ten attempts per IP per 15 minutes returns 429.

### POST /auth/logout

Send the mutation headers and an empty JSON object `{}`. Include the session cookie if present. Restricted sessions are allowed. A valid session revokes all devices. An absent, invalid, expired or revoked session is harmless. HTTP 200 clears the browser cookie. Unexpected body fields return 400 and the same origin checks apply.

```json
{ "success": true, "message": "Logout successful" }
```

### Protected routes

Restricted users receive HTTP 403 with `{"success":false,"code":"PASSWORD_CHANGE_REQUIRED","message":"Please change your temporary password before continuing."}`. An incorrect role returns HTTP 403. Registration is administrator-only.

## Employee management

Use `GET /api/employees?sortBy=employeeId&sortOrder=asc` for ascending employee numbers. EMP-9999 precedes EMP-10000 across page boundaries. Use the returned `id` for profile and mutation URLs.

See the [complete request, response and error contracts](EMPLOYEE_MANAGEMENT.md). All nine operations require an unrestricted ADMIN cookie. Use the same mutation headers as authentication. All responses use no-store.

| Method | Path relative to /api | Input |
| --- | --- | --- |
| POST | /employees | fullName, email, phone, department, designation |
| GET | /employees | page, limit, search, department, status, sortBy, sortOrder |
| GET | /employees/summary | None |
| GET | /employees/departments | None |
| GET | /employees/:id | MongoDB id |
| PATCH | /employees/:id | Nonempty subset of creation fields |
| PATCH | /employees/:id/deactivate | {} |
| PATCH | /employees/:id/reactivate | {} |
| POST | /employees/:id/reset-password | {} |
