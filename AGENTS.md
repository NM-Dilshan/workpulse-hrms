# Working on WorkPulse

Read docs/PROJECT_PROGRESS.md before starting and docs/DESIGN_SYSTEM.md before UI work. Follow the user's current requirements and implement only the requested phase. Keep the established stack, folder structure and brand unless the user changes direction. Reuse existing components and avoid unnecessary redesigns.

Keep strict TypeScript, avoid unnecessary `any`, and prefer simple code that a trainee can explain in a review. Maintain the documented API response shapes. Validate incoming data and enforce role permissions on the server. Never expose secrets. Generate attendance timestamps on the server and never trust client timestamps. Store dates in UTC and use the configured business timezone for reports.

Update documentation after each phase. Run relevant tests, lint, type checks and builds after changes. Report failures honestly and explain significant decisions in beginner-friendly language.
