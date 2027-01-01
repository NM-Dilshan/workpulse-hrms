# WorkPulse architecture

The Next.js App Router serves the preview and loads packaged fonts. The page is a server component. The connection indicator and animated dial are client components because they need browser effects. Shared controls live in components/ui. Keep domain-specific screens in features when they arrive.

On mount the indicator calls services/health through lib/api. Axios uses a six-second timeout and allows credentials. The browser calls Express directly. Zod checks the response before the UI reports success. Unmounting cancels the request. A retry starts a new request.

Express loads validated environment settings and applies Helmet, an explicit CORS allowlist, limited JSON parsing and cookie parsing. The health router returns a fresh UTC time. Unmatched paths become AppError instances. Central middleware returns safe JSON. Tests import app.ts without opening a permanent listener. server.ts owns the port, startup failures and shutdown.

## Future boundaries

Deploy frontend separately to Vercel and backend to Render. Use each app directory as its build root, install with npm ci and run npm run build. Render starts with npm start. Set the public API base before the web build and allow the exact web origin on Render.

Part 02 will introduce Atlas and Mongoose models behind the API. Keep database credentials on the server. Preserve history on account deactivation. Later phases will hash passwords with bcrypt, enforce first-login changes, protect JWTs in secure HTTP-only cookies, address CSRF and enforce role and ownership checks on the server. No public signup. Use server UTC timestamps and convert to the business timezone at reporting boundaries. Optional geofencing starts disabled and must never prevent checkout.
