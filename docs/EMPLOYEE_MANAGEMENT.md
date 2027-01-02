# Employee management · Part 06

## Calling the API from Part 07

Use the existing Axios client with credentials enabled. Its base URL already includes /api. All routes require a valid HTTP-only cookie for an active ADMIN who has completed the required password change. The API sends Cache-Control: no-store. For every write send JSON, including an empty object for actions. Browsers supply Origin automatically.

```http
Origin: http://localhost:3000
Content-Type: application/json
X-WorkPulse-Request: 1
```

Origin must match CLIENT_URL. Use the MongoDB id (24 hexadecimal characters) in :id. The employeeId label such as EMP-0001 is for display and search.

### JSON contract

Each successful response contains `{ success: true, data: Data }`. Mutations also include a top-level message. Date strings are UTC ISO 8601 values.

```ts
type EmployeeInput = {
  fullName: string
  email: string
  phone: string
  department: string
  designation: string
}
type EmployeeRow = EmployeeInput & {
  id: string
  employeeId: string
  isActive: boolean
  mustChangePassword: boolean
  createdAt: string
}
type CreatedEmployee = EmployeeRow & { role: "EMPLOYEE" }
type Employee = CreatedEmployee & {
  updatedAt: string
  lastLoginAt: string | null
  deactivatedAt: string | null
}
type Credentials = { email: string, temporaryPassword: string }
type CreationResponse = {
  success: true
  message: "Employee created successfully"
  data: { employee: CreatedEmployee, credentials: Credentials }
}
type Pagination = {
  page: number
  limit: number
  totalItems: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}
type Summary = {
  totalEmployees: number
  activeEmployees: number
  inactiveEmployees: number
  totalDepartments: number
  pendingPasswordChanges: number
}
type Failure = { success: false, message: string, code?: "PASSWORD_CHANGE_REQUIRED" }
```

| Method and URL | Body or query | Status and data | Message on success |
| --- | --- | --- | --- |
| POST /api/employees | EmployeeInput | 201 · { employee: CreatedEmployee, credentials: Credentials } | Employee created successfully |
| GET /api/employees | List parameters below | 200 · { employees: EmployeeRow[], pagination: Pagination } | — |
| GET /api/employees/summary | None | 200 · Summary | — |
| GET /api/employees/departments | None | 200 · { departments: string[] } | — |
| GET /api/employees/:id | None | 200 · { employee: Employee } | — |
| PATCH /api/employees/:id | One or more EmployeeInput fields | 200 · { employee: Employee } | Employee updated successfully |
| PATCH /api/employees/:id/deactivate | {} | 200 · { employee: Employee } | Employee deactivated successfully |
| PATCH /api/employees/:id/reactivate | {} | 200 · { employee: Employee } | Employee reactivated successfully |
| POST /api/employees/:id/reset-password | {} | 200 · { credentials: Credentials } | Temporary password generated successfully |

### Create an account

```json
{
  "fullName": "Kasun Perera",
  "email": "kasun@example.org",
  "phone": "0771234567",
  "department": "Engineering",
  "designation": "Software Engineer"
}
```

All five fields are required strings. Names allow Unicode letters and marks, spaces, periods, apostrophes and hyphens (2–100 characters). Email is trimmed, lowercased, validated and limited to 254 characters. Phone allows 7–15 digits, an optional leading plus, spaces, parentheses and hyphens (40 characters maximum). Department and designation are trimmed and limited to 1–100 characters. Department whitespace is collapsed. Extra fields, operator objects and arrays are rejected.

```mermaid
sequenceDiagram
  participant A as Administrator
  participant S as Express
  participant D as MongoDB
  A->>S: POST employee details
  S->>S: Check session, role, CSRF and input
  S->>D: Check email and raise counter floor
  S->>D: Atomically increment sequence
  D-->>S: Reserved number
  S->>S: Generate random password and bcrypt hash
  S->>D: Insert active EMPLOYEE with hash and password restriction
  D-->>S: Saved account
  S-->>A: 201 with employee and one-time credentials
```

The server checks all existing canonical EMP- numbers, including inactive records, and raises the employee counter with $max before reserving a number with $inc. The increment and return of the updated document are atomic. Concurrent administrators get different values even when they read the same maximum. Padding is a minimum of four digits. EMP-9999 advances to EMP-10000. An unsuccessful insert can leave a gap. Unique indexes enforce email and employee ID even if two requests pass the preliminary checks. Preserve the counter when restoring backups.

The existing generator uses cryptographic randomInt to choose 20 characters and checks the password policy. Only the bcrypt hash is saved. Show the temporary password once, hand it over privately and discard it. Never persist credentials in browser storage, logs, analytics, notifications or saved examples. A lost password requires a reset. A successful login with temporary credentials still requires PATCH /api/auth/change-password before normal workspace access.

### List, search and statistics

`GET /api/employees?search=kas&department=Engineering&status=active&page=1&limit=10&sortBy=fullName&sortOrder=asc`

| Parameter | Accepted values | Default |
| --- | --- | --- |
| page | Integer 1–1000000 | 1 |
| limit | Integer 1–100 | 10 |
| search | Up to 100 characters, literal case-insensitive substring of name, email or employee ID | No filter |
| department | Exact department ignoring case and spacing | No filter |
| status | all, active, inactive | all |
| sortBy | fullName, employeeId, email, department, designation, createdAt | createdAt |
| sortOrder | asc, desc | desc |

The offset is (page − 1) × limit. The total number of pages is rounded up. Matching no employees gives an empty array and zero total pages. Results use _id as a stable tie breaker. Employee IDs sort numerically by suffix, so EMP-9999 precedes EMP-10000 in ascending order. Other strings use MongoDB's default lexical order. The list and count are separate reads and may briefly differ during concurrent changes. Substring matching, the legacy ID scan and large offsets suit a small directory. Larger deployments should consider indexed search, a one-time counter migration and cursor pagination.

The department selector includes inactive employees, merges case and whitespace variants and sorts labels. The summary excludes administrators. Only active employees with mustChangePassword count toward pendingPasswordChanges. All statistics are zero for an empty directory.

### Edit and change access

For example, PATCH /api/employees/:id with `{"department":"Product Engineering","designation":"Associate Software Engineer"}`. Unspecified fields stay unchanged. An actual change to the normalized email increments tokenVersion. Inactive profiles can still be corrected.

```mermaid
stateDiagram-v2
  [*] --> Restricted: Created
  Restricted --> Active: Password changed
  Active --> Restricted: Admin reset
  Restricted --> Inactive: Deactivate
  Active --> Inactive: Deactivate
  Inactive --> Active: Reactivate with existing permanent password
  Inactive --> Restricted: Reactivate with password change pending
```

Deactivation records server time and the authenticated administrator, disables login and increments tokenVersion. Repeating the same state is a no-op. Reactivation clears current deactivation metadata and preserves the password, password requirement and token version. Old cookies remain invalid. Neither action deletes employee or attendance history.

An approved or pending attendance record without checkout blocks deactivation with 409. Resolve the record first. No checkout is fabricated. The attendance check and user write are separate operations. Part 08 must coordinate check-in and deactivation through a shared conditional write or transactional locking protocol to avoid concurrent cross-collection races.

### Reset a password

```mermaid
sequenceDiagram
  participant A as Administrator
  participant S as Express
  participant E as Employee
  A->>S: POST reset-password with empty JSON object
  S->>S: Check active employee and rate limit
  S->>S: Replace hash, set passwordChangedAt and require change
  S->>S: Increment tokenVersion in the same update
  S-->>A: One-time credentials
  A-->>E: Private handover
  E->>S: Login and change password
  S-->>E: Fresh session
```

Reset accepts no chosen password. It checks the original tokenVersion at write time to avoid overwriting a concurrent password change. A reset for an inactive account returns 409. The limiter allows ten requests per authenticated administrator per 15 minutes per server process, including failed attempts.

### Errors

Example field error from POST or PATCH

```json
{"success":false,"message":"phone: Use 7 to 15 digits with an optional international prefix"}
```

The first field issue is returned in message. Unknown keys and malformed bodies have a general message. Never display raw database errors.

| Status | Meaning |
| --- | --- |
| 400 | Invalid employee ID, empty edit, invalid body, query or field |
| 401 | Missing, expired, inactive or revoked session |
| 403 | Untrusted origin or missing request header, incorrect role or PASSWORD_CHANGE_REQUIRED |
| 404 | Employee not found, including when targeting an administrator |
| 409 | An account with this email already exists, open attendance, inactive reset or concurrent state change |
| 429 | Reset limit reached |
| 500 / 503 | Internal failure or unavailable database |

### Postman

Import [WorkPulse](postman/WorkPulse.postman_collection.json). Set baseUrl to http://localhost:5000/api and origin to http://localhost:3000 for local defaults. Use private local admin credentials, enable the cookie jar and run Admin login. Open Employee Management, set employeeEmail to a fictional test address and run Create Employee. Copy data.employee.id to employeeId. Run the list, profile and lifecycle requests against a disposable test account. Log out before switching users. Keep secrets out of exported collections and response examples.
