# WorkPulse

A mini HR and smart attendance system for the LessTaxi Software Engineer Trainee assignment. Part 01 provides the design preview, API connectivity check, UI library and engineering setup.

Administrators can manage employee accounts through the REST API. Planned work includes the employee directory UI, multi-session attendance, personal history, reports, optional geofencing, remote approvals, notifications and exports. See the [16 phases](docs/PROJECT_PROGRESS.md).

## Part 06 employee API

If login fails, check [health](http://localhost:5000/api/health) and [readiness](http://localhost:5000/api/ready) first. Health checks Express. Readiness pings MongoDB. With both returning 200, use Admin login and Current user in the same Postman cookie jar to verify the session. A 401 from a fresh browser session is expected before login.

See the [employee workflow and Part 07 contracts](docs/EMPLOYEE_MANAGEMENT.md). Sign in with Admin login in the [Postman collection](docs/postman/WorkPulse.postman_collection.json), then use Employee Management. Create and reset return temporary credentials once. Keep these private. The employee UI remains a placeholder.

Run `npm run test` from the root. Employee management tests always use a temporary MongoDB instance, even when MONGODB_TEST_URI is set.

## Local setup

Use Git, Node.js 22.17+ on the 22 LTS line or Node 24 LTS, and npm. Configure backend/.env as described below and in the [authentication guide](docs/AUTHENTICATION.md). From the repository root run

```sh
npm run setup
npm run dev
```

Open [WorkPulse](http://localhost:3000). The app restores the browser session through Express. If the API is offline, start it and select Retry.

Before starting the API set MONGODB_URI in backend/.env for Atlas database workpulse_db. Copy backend/.env.example only when no backend/.env exists. Frontend overrides go in frontend/.env.local. Restart after editing. NEXT_PUBLIC_API_URL is the public API base including /api and is embedded when building. PORT defaults to 5000, NODE_ENV to development, CLIENT_URL to http://localhost:3000 (exact browser origin without a trailing slash), and APP_TIMEZONE to Asia/Colombo. Set a unique random JWT_SECRET before starting the API. JWT_EXPIRES_IN defaults to 8h. Keep credentials out of Git and public variables.

## Root scripts

| npm run                    | Purpose                                                    |
| -------------------------- | ---------------------------------------------------------- |
| setup                      | Install all three packages                                 |
| dev                        | Run both apps with concurrently                            |
| dev:frontend / dev:backend | Run one app                                                |
| test                       | Run Jest, Supertest and isolated MongoDB integration tests |
| lint / typecheck           | Run ESLint or strict TypeScript checks in both apps        |
| build                      | Compile the API and generate the Next.js production build  |
| format                     | Format with Prettier                                       |

Each app also supports npm run dev, build, start, lint and typecheck in its own directory. Run build before start. The backend has npm test. Playwright is available at the root for browser checks.

## Repository layout and stack

- frontend/public/brand holds SVG assets. frontend/src/app contains Next.js App Router pages. components holds the brand, layout, common controls and Tailwind/shadcn UI. lib and services handle Axios requests. The React toolkit includes Lucide, Motion, Sonner, React Hook Form, Zod, resolvers, Recharts, date-fns and date-fns-tz.
- backend/src separates Express app setup, process startup, config, middleware, routes and utilities. Tests live in backend/tests. The API uses TypeScript, tsx, dotenv, Zod, Helmet, CORS and cookie-parser. Mongoose manages Atlas collections. bcrypt, jsonwebtoken and express-rate-limit protect authentication.
- docs covers [architecture](docs/ARCHITECTURE.md), [design](docs/DESIGN_SYSTEM.md) and the [API](docs/API_DOCUMENTATION.md). GET /api/health checks liveness. [GET /api/ready](http://localhost:5000/api/ready) pings MongoDB.

Each app owns its dependencies and lockfile. The root package coordinates development.

## Part 02 database setup

See [database design](docs/DATABASE_DESIGN.md) for schemas, isolation and deployment. Run npm --prefix backend run db:indexes to create and verify required indexes without dropping existing ones. Tests download a local MongoDB binary on first run. MONGODB_TEST_URI is optional and restricted to a dedicated workpulse_test database.

## Part 03 authentication

The backend supports cookie login, current profile, mandatory password changes and all-device logout. Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD privately for development initialization and run `npm run seed:admin`. Repeated runs preserve existing accounts. There is no public registration. Use the shared login screen for both roles.

See [authentication](docs/AUTHENTICATION.md), [API contracts](docs/API_DOCUMENTATION.md) and the [Postman collection](docs/postman/WorkPulse.postman_collection.json). Use separate test credentials and never commit private environment files.

## Part 04 browser authentication

Set NEXT_PUBLIC_API_URL in frontend/.env.local if Express is not at http://localhost:5000/api. The API requires the exact browser origin in CLIENT_URL. Restart Next.js after local changes and rebuild production bundles after changing public settings. Keep every signing key and database credential on the backend.

| Page | Purpose |
| --- | --- |
| / | Resolve the current session and redirect |
| /login | Shared sign-in for both roles |
| /change-password | Mandatory first login or voluntary password change |
| /admin/dashboard | Administrator overview |
| /employee/dashboard | Employee overview |
| /unauthorized | Access restriction and safe return |

For isolated browser verification, run npm run build and then node tests/auth-browser.cjs from the root with Chrome installed and ports 3000 and 5000 available. Use the default API URL. The script starts a production Next.js instance, Express and temporary MongoDB, generates disposable credentials and writes screenshots under ignored test-results/auth. It stops its servers on completion. MONGOMS_SYSTEM_BINARY can point to a local compatible mongod.

## Part 05 workspace

Use Ctrl+B or Cmd+B to toggle the desktop sidebar. On smaller screens use More in the bottom bar. The profile menu opens the read-only /admin/account or /employee/profile page, password change or all-device sign-out confirmation. The clock defaults to Asia/Colombo. Set NEXT_PUBLIC_APP_TIMEZONE to match APP_TIMEZONE before building if you change the business timezone.

Temporary destinations under /admin are employees, attendance, reports, requests and office-settings. Under /employee they are attendance, history and requests. Replace each Module page when its feature ships. Both dashboards provide navigation only until the attendance and analytics phases.
