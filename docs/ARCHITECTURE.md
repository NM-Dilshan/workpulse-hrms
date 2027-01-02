# WorkPulse architecture

## Employee management

Concurrent deactivation requests check the current active state and session version in the database write. Only the first transition revokes sessions. A second request reads the resulting state. Reactivation preserves any outstanding first-login requirement.

Express mounts employee.routes.ts at /api/employees behind global CSRF checks. The router applies protect("ADMIN") once before all handlers and registers summary and departments before :id. Controllers validate bodies, query parameters and IDs with employee.validator.ts. The service restricts every target to EMPLOYEE, projects public data, checks open attendance and uses conditional updates for account changes. MongoDB unique indexes arbitrate competing inserts. Email changes, password resets and deactivation increment tokenVersion in the same write as the change.

The employee counter is independent of the four domain collections. A failed insert may consume a number. See [lifecycle, concurrency and Part 07 contract](EMPLOYEE_MANAGEMENT.md) for details and the required Part 08 attendance coordination.

The Next.js App Router serves the authentication screens and loads packaged fonts. Small server pages compose a client route guard, shared authentication layout and interactive forms. Shared controls live in components/ui. Keep domain-specific screens in features when they arrive.

AuthProvider calls services/auth.service through lib/api on startup and when returning to a browser tab. Axios uses a ten-second timeout with credentials and sends JSON plus X-WorkPulse-Request on writes. The browser calls Express directly. Zod checks response shapes. A failed connection offers a retry and a 401 clears the local profile.

Express loads validated environment settings and applies Helmet, an explicit CORS allowlist, limited JSON parsing and cookie parsing. The health router returns a fresh UTC time. Unmatched paths become AppError instances. Central middleware returns safe JSON. Tests import app.ts without opening a permanent listener. server.ts owns the port, startup failures and shutdown.

## Database lifecycle

server.ts waits for a shared connection, ping and additive index verification before listening. Initial failures exit with a sanitized message. The driver monitors reconnections. Readiness checks issue a bounded ping while liveness remains independent. Shutdown drains HTTP requests before disconnecting Mongoose. Jest imports app.ts without starting Atlas.

## Future boundaries

Deploy frontend separately to Vercel and backend to Render. Use each app directory as its build root, install with npm ci and run npm run build. Render starts with npm start. Set the public API base before the web build and allow the exact web origin on Render.

Atlas and Mongoose support the [domain models and employee counter](DATABASE_DESIGN.md). Keep database credentials on the server. Preserve history on account deactivation. Authentication uses bcrypt, HTTP-only JWT cookies, origin checks and a database session version. Future business services must check record ownership. No public signup. Use server UTC timestamps and convert to the business timezone at reporting boundaries. Optional geofencing starts disabled and must never prevent checkout.

## Authentication boundary

The API checks the origin and custom request header before parsing mutations. Auth routes apply per-IP limits, then controllers parse strict Zod bodies and map safe responses. Services compare hashes and update MongoDB conditionally. The browser receives only an HTTP-only session cookie and explicit profile fields. Future business routes must use protect with allowed roles to enforce authentication, first-login restrictions and current role checks. See [authentication](AUTHENTICATION.md) for the request sequences and seed procedure.

## Browser session boundary

The root layout mounts AuthProvider once. useAuth exposes the verified profile, session status and actions. The admin and employee nested layouts each put AuthGuard around ApplicationShell. Authentication pages keep their own guards. Fixed paths prevent open redirects. A server on another hostname may own the HTTP-only cookie, so the browser asks Express for the current identity. A client guard only controls presentation. Every protected API still needs server authentication, authorization and ownership checks.

## Workspace

Next.js keeps the layout mounted while replacing its children within one role. The guard waits for session restoration and redirects guests, password-required users and unauthorized roles before mounting the workspace. Keep sensitive data behind Express authorization even when a route is hidden.

In frontend/src/components/layout, navigation.ts maps ADMIN and EMPLOYEE to ordered links. The first four drive mobile navigation and the last three of those drive dashboard shortcuts. Breadcrumbs match configured paths on segment boundaries. menus.tsx shares the provider logout action across the sidebar, profile menu and drawer. pages.tsx contains Dashboard, read-only Account and the temporary Module view listed in README. Route loading files reuse WorkspaceSkeleton.

useSidebar persists only compact or expanded under workpulse.sidebar. Storage failures leave the toggle usable in memory. Clock and greeting timers are local to the display components and stop on unmount. Express will generate all attendance timestamps.
