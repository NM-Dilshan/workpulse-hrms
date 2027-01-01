# WorkPulse

A mini HR and smart attendance system for the LessTaxi Software Engineer Trainee assignment. Part 01 provides the design preview, API connectivity check, UI library and engineering setup.

Planned work includes administrator-managed accounts, secure first login, multi-session attendance, personal history, reports, optional geofencing, remote approvals, notifications and exports. See the [16 phases](docs/PROJECT_PROGRESS.md).

## Local setup

Use Git, Node.js 22.17+ on the 22 LTS line or Node 24 LTS, and npm. From the repository root run

```sh
npm run setup
npm run dev
```

Open [the preview](http://localhost:3000) and [the health endpoint](http://localhost:5000/api/health). The frontend checks the server on mount and after a manual retry. To test recovery start the frontend alone, wait for the warning, start the API and select Retry.

Defaults work without local configuration. For overrides copy frontend/.env.example to frontend/.env.local and backend/.env.example to backend/.env. Restart after editing. NEXT_PUBLIC_API_URL is the public API base including /api and is embedded when building. PORT defaults to 5000, NODE_ENV to development, CLIENT_URL to http://localhost:3000 (exact browser origin without a trailing slash), and APP_TIMEZONE to Asia/Colombo. MONGODB_URI, JWT_SECRET and JWT_EXPIRES_IN are reserved for future phases. Keep credentials out of Git and public variables.

## Root scripts

| npm run                    | Purpose                                                                                      |
| -------------------------- | -------------------------------------------------------------------------------------------- |
| setup                      | Install all three packages                                                                   |
| dev                        | Run both apps with concurrently                                                              |
| dev:frontend / dev:backend | Run one app                                                                                  |
| test                       | Run Jest and Supertest against the Express app in memory, without Atlas or a running service |
| lint / typecheck           | Run ESLint or strict TypeScript checks in both apps                                          |
| build                      | Compile the API and generate the Next.js production build                                    |
| format                     | Format with Prettier                                                                         |

Each app also supports npm run dev, build, start, lint and typecheck in its own directory. Run build before start. The backend has npm test. Playwright is available at the root for browser checks.

## Repository layout and stack

- frontend/public/brand holds SVG assets. frontend/src/app contains Next.js App Router pages. components holds the brand, layout, common controls and Tailwind/shadcn UI. lib and services handle Axios requests. The React toolkit includes Lucide, Motion, Sonner, React Hook Form, Zod, resolvers, Recharts, date-fns and date-fns-tz.
- backend/src separates Express app setup, process startup, config, middleware, routes and utilities. Tests live in backend/tests. The API uses TypeScript, tsx, dotenv, Zod, Helmet, CORS and cookie-parser. Mongoose, bcrypt, jsonwebtoken and express-rate-limit are installed for later work.
- docs covers [architecture](docs/ARCHITECTURE.md), [design](docs/DESIGN_SYSTEM.md) and the [API](docs/API_DOCUMENTATION.md). The only current endpoint is GET /api/health.

Each app owns its dependencies and lockfile. The root package coordinates development.
