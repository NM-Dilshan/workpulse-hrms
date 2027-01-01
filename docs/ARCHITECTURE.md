# WorkPulse architecture

The Next.js App Router serves the authentication screens and loads packaged fonts. Small server pages compose a client route guard, shared authentication layout and interactive forms. Shared controls live in components/ui. Keep domain-specific screens in features when they arrive.

AuthProvider calls services/auth.service through lib/api on startup and when returning to a browser tab. Axios uses a ten-second timeout with credentials and sends JSON plus X-WorkPulse-Request on writes. The browser calls Express directly. Zod checks response shapes. A failed connection offers a retry and a 401 clears the local profile.

Express loads validated environment settings and applies Helmet, an explicit CORS allowlist, limited JSON parsing and cookie parsing. The health router returns a fresh UTC time. Unmatched paths become AppError instances. Central middleware returns safe JSON. Tests import app.ts without opening a permanent listener. server.ts owns the port, startup failures and shutdown.

## Database lifecycle

server.ts waits for a shared connection, ping and additive index verification before listening. Initial failures exit with a sanitized message. The driver monitors reconnections. Readiness checks issue a bounded ping while liveness remains independent. Shutdown drains HTTP requests before disconnecting Mongoose. Jest imports app.ts without starting Atlas.

## Future boundaries

Deploy frontend separately to Vercel and backend to Render. Use each app directory as its build root, install with npm ci and run npm run build. Render starts with npm start. Set the public API base before the web build and allow the exact web origin on Render.

Atlas and Mongoose now support the four [database models](DATABASE_DESIGN.md). Keep database credentials on the server. Preserve history on account deactivation. Authentication uses bcrypt, HTTP-only JWT cookies, origin checks and a database session version. Future business services must check record ownership. No public signup. Use server UTC timestamps and convert to the business timezone at reporting boundaries. Optional geofencing starts disabled and must never prevent checkout.

## Authentication boundary

The API checks the origin and custom request header before parsing mutations. Auth routes apply per-IP limits, then controllers parse strict Zod bodies and map safe responses. Services compare hashes and update MongoDB conditionally. The browser receives only an HTTP-only session cookie and explicit profile fields. Future business routes must use protect with allowed roles to enforce authentication, first-login restrictions and current role checks. See [authentication](AUTHENTICATION.md) for the request sequences and seed procedure.

## Browser session boundary

The root layout mounts AuthProvider once. useAuth exposes the verified profile, session status and actions. Each page wraps content in AuthGuard, which waits for initialization and checks the required role on navigation. Fixed paths prevent open redirects. A server on another hostname may own the HTTP-only cookie, so the browser asks Express for the current identity. A client guard only controls presentation. Every protected API still needs server authentication, authorization and ownership checks.
