# WorkPulse database design

The Express backend owns four domain collections and a sequence counter in Atlas database `workpulse_db`. Domain documents have an ObjectId _id and automatic createdAt and updatedAt dates. Strict domain schemas reject unknown properties. References are ObjectIds.

### Employee numbering and directory indexes

The directory applies numeric collation only when sorting employeeId. This keeps suffixes in numeric order as IDs grow beyond four digits. The unique employeeId index still enforces exact stored values. Numeric ordering can require a separate sort.

The counters collection uses MongoDB's unique string _id for the employee sequence. Its employee document contains a numeric sequence. Before each allocation, the server scans canonical EMP- IDs (including inactive users), raises the sequence to at least the highest numeric suffix with $max and atomically reserves the next number with $inc. Never lower the counter, including after failed inserts or deactivation. Back it up with users. See [employee lifecycle](EMPLOYEE_MANAGEMENT.md).

The users collection keeps unique normalized email and partial unique employeeId indexes. The compound indexes on (role, isActive) and (role, createdAt descending, _id descending) support status filters and default directory ordering. Arbitrary case-insensitive substring matching can scan records. Index initialization remains additive.

```mermaid
erDiagram
  USER ||--o{ ATTENDANCE : works
  USER o|--o{ ATTENDANCE : reviews
  USER o|--o{ USER : deactivates
  USER o|--o| OFFICE_SETTINGS : updates
  USER ||--o{ NOTIFICATION : receives
  ATTENDANCE o|--o{ NOTIFICATION : concerns
```

## Collection contracts

### users

- Required fullName (trimmed Unicode, 2–100 characters), email (trimmed lowercase, validated, up to 254), passwordHash (bcrypt format) and role (ADMIN or default EMPLOYEE).
- Employees also need uppercase employeeId, phone (string with 7–15 digits and optional international prefix and separators), department and designation (up to 100 each). Administrators may omit these. A future ID allocator must handle concurrency without counting records.
- isActive defaults to true. mustChangePassword defaults to true for employees. tokenVersion starts at zero and must stay a non-negative integer. passwordChangedAt, lastLoginAt, deactivatedAt and deactivatedBy (User) start null.
- Deactivate by setting isActive false and recording the actor and time. Keep all references intact. Authentication rejects inactive users. Increment tokenVersion on deactivation to keep old sessions revoked after reactivation.
- Password hashing belongs in the authentication service. The format check cannot prove that a secret was securely hashed. Normal queries omit passwordHash. Document JSON and object transforms remove it even after explicit selection. Never return raw projections, aggregation results or explicitly selected lean credentials to clients.

### attendances

Each document represents one interval. Separate sessions allow breaks, overnight work and independent decisions without growing a daily array or storing stale totals. Required employee (User), checkIn, attendanceType and approvalStatus identify the session. checkOut starts null and must be strictly later than checkIn. The future server will generate both timestamps.

| Type     | Start status | Location | requestReason |
| -------- | ------------ | -------- | ------------- |
| STANDARD | APPROVED     | Optional | Optional      |
| OFFICE   | APPROVED     | Required | Optional      |
| REMOTE   | PENDING      | Required | Required      |
| MANUAL   | PENDING      | Optional | Required      |

The optional location snapshot has no ID. When present, latitude is between -90 and 90 and longitude between -180 and 180. Optional accuracyMeters and distanceFromOfficeMeters must be non-negative. Optional officeRadiusMeters must be positive and preserves the policy at check-in. No continuous GPS tracking. The future service decides proximity and reliability.

Pending requests allow checkout with no further location check and cannot carry review metadata. Human approval or rejection requires reviewedBy (User) and reviewedAt. Only rejection requires and permits rejectionReason. Both reason fields are trimmed and limited to 500 characters. Automatic approvals have no reviewer. Reviews must preserve the original checkIn and checkOut. Rejected sessions never contribute to totals.

### officesettings

A unique fixed key GLOBAL identifies the single configuration. geofencingEnabled starts false. officeName (trimmed, up to 150), latitude and longitude are optional until enabled, when all three are required. Coordinate bounds match attendance. radiusMeters defaults to 150 and accepts 10–10000. maxAccuracyMeters defaults to 100 and must be positive. timezone defaults to Asia/Colombo and is checked using Intl. updatedBy optionally references User. No office is seeded.

### notifications

Required recipient (User), trimmed title (up to 150), trimmed message (up to 1000), and type (ATTENDANCE_REQUEST, ATTENDANCE_APPROVED, ATTENDANCE_REJECTED, ACCOUNT_CREATED or SYSTEM). Optional attendance references Attendance. isRead defaults false with null readAt. Set both together on read. Never include passwords, tokens or credentials in messages.

## Indexes and concurrency

MongoDB provides each _id index. The seven application indexes are

| Collection     | Key                                                                                   | Purpose                                    |
| -------------- | ------------------------------------------------------------------------------------- | ------------------------------------------ |
| users          | {email:1} unique                                                                      | Enforce one account per normalized address |
| users          | {employeeId:1} unique where employeeId is a string                                    | Allow administrators without IDs           |
| attendances    | {employee:1} unique where checkOut is null and approvalStatus is in APPROVED, PENDING | Limit each employee to one active interval |
| attendances    | {employee:1,checkIn:-1}                                                               | Recent history and date windows            |
| attendances    | {approvalStatus:1,checkIn:-1}                                                         | Review queue by status and time            |
| officesettings | {key:1} unique                                                                        | Prevent competing global settings          |
| notifications  | {recipient:1,isRead:1,createdAt:-1}                                                   | Recent unread messages for one recipient   |

Two requests can both observe no active session with findOne. The partial unique index enforces the constraint at write time. Only one insert wins. The loser gets code 11000, mapped to HTTP 409. Checkout or rejection removes the interval from this index without removing its history. The filter uses MongoDB 6+ syntax and was accepted by the configured Atlas 8.0 database.

## Service boundaries and reporting

Document validation runs on create and save. Query updates skip document hooks and even runValidators checks only updated paths. Future services must validate complete transitions, authorize actors, verify referenced users and ownership, enforce initial status, preserve recorded times and use conditional writes to prevent competing reviews or checkouts. Never accept attendance times from a browser.

Store UTC instants as BSON dates. For a daily or monthly report construct local midnight boundaries in the configured timezone (default Asia/Colombo), then convert them to UTC. Select approved closed intervals with checkIn before the exclusive end and checkOut after the start. Sum min(checkOut, end) minus max(checkIn, start). This splits a 23:30–01:00 session over a month boundary into 30 minutes and 60 minutes without double counting or modifying the original record.

## Configuration, deployment and testing

1. In Atlas allow the backend network and give its database user access to workpulse_db including collection and index creation and listing. URL-encode special credential characters. Set MONGODB_URI in private backend/.env or hosting secrets. Both standard and SRV formats are supported.
2. Run `npm --prefix backend run db:indexes` from the root. It pings Atlas, creates missing schema indexes and checks definitions using diffIndexes. Startup repeats these additive checks before serving HTTP. Extra indexes are left alone. If data or definitions conflict, review them with the database owner. No automatic sync, deletion or replacement is performed.
3. Run `npm test` from the root. By default mongodb-memory-server-core downloads MongoDB 7.0.14 once and launches an isolated local process. Set MONGOMS_SYSTEM_BINARY to an installed compatible mongod if needed. Alternatively set MONGODB_TEST_URI to a separate private URI with the exact path /workpulse_test and a dedicated test-only user. Never supply the normal database. Tests override dbName, reject matching URIs and run only under Jest test mode. The temporary process is removed on teardown. A dedicated external database retains generated fixtures except the suite's own singleton, so use a disposable test environment.

## Fictional document examples

Abbreviated for readability. IDs stand for ObjectIds and ISO strings represent BSON dates. Generated metadata and the private password hash are omitted.

```json
{
  "users": {
    "_id": "U1",
    "fullName": "Example Person",
    "email": "example@example.invalid",
    "role": "EMPLOYEE",
    "employeeId": "EX-01",
    "department": "Example",
    "designation": "Tester",
    "phone": "0000000000"
  },
  "attendances": {
    "_id": "A1",
    "employee": "U1",
    "attendanceType": "MANUAL",
    "approvalStatus": "PENDING",
    "requestReason": "GPS unavailable",
    "checkIn": "2026-01-01T03:00:00.000Z",
    "checkOut": null
  },
  "officesettings": {
    "key": "GLOBAL",
    "geofencingEnabled": false,
    "latitude": null,
    "longitude": null,
    "timezone": "Asia/Colombo",
    "radiusMeters": 150,
    "maxAccuracyMeters": 100
  },
  "notifications": {
    "recipient": "U1",
    "attendance": "A1",
    "title": "Request received",
    "message": "Your request is pending.",
    "type": "SYSTEM",
    "isRead": false,
    "readAt": null
  }
}
```
