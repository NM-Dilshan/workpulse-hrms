# WorkPulse authentication

## Local configuration and administrator

Keep backend/.env private. Retain MONGODB_URI and set JWT_SECRET to a unique random key generated with a password manager or secret manager (at least 32 random bytes encoded as hex or base64). Validation rejects short, repetitive and common placeholder values. Rotating the key invalidates every session. JWT_EXPIRES_IN defaults to 8h. Use a positive integer with s, m, h or d between one minute and one day. BCRYPT_ROUNDS accepts 10–14 and defaults to 12. CLIENT_URL must be one exact browser origin without a trailing slash, normally http://localhost:3000.

Only for development initialization, set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD privately. Quote values containing spaces or # in dotenv. Confirm the configured cluster is for development and run `npm run seed:admin` at the root or in backend. The script checks inputs before connecting, normalizes the address, hashes once and creates an active ADMIN with no forced change. An existing admin stays unchanged. An employee conflict stops initialization. Concurrent seeds rely on the unique email index. Production and test modes are refused by the CLI. Remove seed credentials from the environment after use. Do not publish them or reuse the JWT key.

Run `npm run dev:backend` if only the API is needed. Restart after environment edits. There is no public signup. Employee creation belongs to Part 06.

## Login and session checks

```mermaid
sequenceDiagram
  participant Browser
  participant API
  participant MongoDB
  Browser->>API: POST /api/auth/login
  API->>API: Origin, custom header, limiter and strict validation
  API->>MongoDB: Find normalized email and explicitly select hash
  API->>API: bcrypt compare and active check
  API->>MongoDB: Record login if version and active status still match
  API-->>Browser: HTTP-only cookie and safe user
```

A missing account triggers a dummy bcrypt comparison. Unknown, disabled and incorrect credentials share one 401 response. Independent random salts protect equal passwords from producing equal hashes. Permanent passwords need 12 or more characters, ASCII uppercase and lowercase letters, a digit and a non-whitespace special character within 72 UTF-8 bytes. Passwords are never trimmed. Login checks presence and byte length without imposing new complexity rules. The internal temporary generator uses crypto.randomInt and rejects candidates that fail the policy.

The signed HS256 JWT carries sub (ObjectId), tokenVersion, iat, exp, issuer workpulse-api and audience workpulse-web. Verification checks the signature, algorithm, standard claims and strict payload shape. There is no refresh token. Expiry requires login again. The host-only workpulse_session cookie has Path=/, HttpOnly, lifetime matching the JWT and SameSite=Lax by default. No JWT appears in JSON or browser storage.

Authentication reloads the active account by subject and tokenVersion on each request. Only allowlisted profile fields and the internal version reach req.user. Future business routes must use protect("ADMIN"), protect("EMPLOYEE") or both roles. This runs authenticate, requirePasswordChanged and authorize in order. Check record ownership separately. A temporary session can read /me, change its password or log out. The business guard returns 403 PASSWORD_CHANGE_REQUIRED before role checks. Deactivation must also increment tokenVersion in the same write so reactivation cannot restore previously issued sessions.

## Password changes

```mermaid
sequenceDiagram
  participant Browser
  participant API
  participant MongoDB
  Browser->>API: PATCH /api/auth/change-password
  API->>API: Authenticate, validate and compare current password
  API->>MongoDB: Match active user and version, replace hash, clear restriction, increment version
  alt Update matched
    API-->>Browser: Fresh cookie and safe user
  else Stale version
    API-->>Browser: Conflict or authentication required
  end
```

A single conditional update records passwordChangedAt and prevents concurrent stale writes. Old sessions on every device become invalid. Only the successful request receives a fresh cookie.

## Logout

```mermaid
sequenceDiagram
  participant Browser
  participant API
  participant MongoDB
  Browser->>API: POST /api/auth/logout
  opt Valid signed unexpired token
    API->>MongoDB: Increment version only if current and active
  end
  API-->>Browser: Clear cookie with matching attributes
```

Logout affects all devices. Invalid, missing, expired and outdated cookies cannot revoke a later session. Clearing a browser cookie alone would leave a copied JWT usable.

## Browser and deployment security

The API accepts credentialed CORS from CLIENT_URL only. Every API mutation also requires matching Origin, X-WorkPulse-Request set to 1 and application/json. Browsers control Origin and preflight custom headers. This blocks cross-site form submissions and untrusted origins, including login CSRF. It does not protect against malicious code already executing on the trusted origin. Keep GET and HEAD read-only.

The frontend uses the Axios instance with withCredentials enabled. It adds the custom header to mutations and sends an empty JSON object for logout. Browsers supply Origin automatically. Use /me to restore state and honor the password change flag. Never read the cookie from JavaScript.

Use HTTPS in production, where Secure is always enabled. Prefer same-site custom domains or a reverse proxy. COOKIE_SAME_SITE accepts lax or strict, or none in production only. Separate Vercel and Render sites may require none, but browser third-party cookie restrictions can still block them. Never use wildcard credentialed CORS. Leave TRUST_PROXY_HOPS at zero for direct connections. Only configure a verified fixed path of 1–5 trusted proxy hops that sanitize forwarded addresses and cannot be bypassed.

The in-process login limiter allows five failures per IP per 15 minutes and skips successes. Authenticated password changes allow ten attempts per IP per 15 minutes. A shared limiter store is needed across replicas. No account lockout is imposed.

## Testing and Postman

Run `npm test` for isolated MongoDB tests. Jest generates its own signing secret and uses bcrypt cost 10. Role-only test routes exist solely inside tests.

Import [the collection](postman/WorkPulse.postman_collection.json) into Postman. Set baseUrl and origin for your environment. Keep the cookie jar enabled and credentials in local private variable values only. Run Health and Readiness, then Admin login and Current user. Logout before switching users. Employee login needs an existing employee. Change password uses employeePassword as the current password by default. For an admin change replace the currentPassword variable reference with adminPassword. Set newPassword privately, update the local password variable after success and clear sensitive values before exporting. For other API clients send the same three mutation headers and retain the cookie jar.

## Browser workflow

React Context keeps the validated profile in memory. Initialization and tab restoration call GET /auth/me. A 401 means signed out. Connection failures show Retry, preserving the distinction between an unavailable API and an invalid session. A stale restoration response cannot overwrite a more recent mutation.

POST /auth/login and PATCH /auth/change-password are followed by GET /auth/me to confirm the cookie and account ID. Restricted users go to /change-password before role routing. There is no skip action. Password requirements use Unicode code point length and TextEncoder for the bcrypt byte limit. A successful change shows a Sonner confirmation. Administrators go to /admin/dashboard and employees to /employee/dashboard. Either role can change their password voluntarily. A wrong role goes to /unauthorized with a link back to the verified destination.

Logout sends POST /auth/logout. A successful response clears the in-memory profile and replaces browser history with /login. Failure offers a retry without claiming that the session was invalidated. A 401 during a protected mutation requests a fresh sign-in. No token or profile is saved in browser storage.
