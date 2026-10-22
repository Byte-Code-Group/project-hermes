<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project conventions

- **TDD**: write the failing test first, then the minimum code to pass, then refactor.
- Business logic lives in `src/server/<module>` services that depend on ports (interfaces), never on Drizzle/Nodemailer.
- Wire concrete adapters only in `src/server/services.ts`.
- New repository behaviour goes into the module's `*.contract.ts` so it's verified against both the in-memory fake and Postgres.
- Multi-tenancy: every service method takes `workspaceId` and must hide other workspaces' records (NotFound).
- Server actions and pages call `requireWorkspace()` first; the proxy is only an optimistic cookie check.
- Server actions and route handlers stay thin: parse input → call a service → map errors with `toActionError`.
- Provider calls (OCI) go through the `EmailProvisioner` port; tests use `FakeEmailProvisioner`.
- Pages with Cache Components: request-time data must be read inside `<Suspense>`.
- Schema changes: edit `src/server/db/schema.ts`, then `pnpm db:generate`.
