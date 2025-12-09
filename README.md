# Workflow Builder

## Overview
Workflow Builder is a Next.js / TypeScript application for designing, storing, and executing automation workflows that span integrations, business logic, and document generation. JSON-based workflow definitions are rendered in React Flow so teams can visually connect triggers, conditions, transforms, and actions before executing them on demand or via schedules. This repository also ships with a JSON definition for a complete reference-letter automation pipeline (`workflows/reference-letter-automation.json:1`) that illustrates how integration, data, document, and LLM nodes can chain together.

## Technology Stack
- **Next.js 16.0.7 (App Router)** with React 19.2, TypeScript 5, and Tailwind CSS 4 powering the UI and server routes.
- **React Flow** for the workflow canvas plus shadcn/radix primitives for controls.
- **Mongoose + MongoDB Atlas/local MongoDB** for persisting workflows, audit trails, teams, and component metadata, with `lib/mongodb.ts:1` managing the pooled connection.
- **Zod, Zustand, Immer, date-fns** for schema validation, state management, immutable updates, and date helpers.
- **Vitest**, **fast-check**, and **@playwright/test** for unit, property-based, and E2E coverage.
- **scripts/init-db.ts** and `scripts/verify-indexes.ts` provide CLI helpers to bootstrap the database schema and ensure indexes remain in sync with the application expectations.

## Getting Started
### Prerequisites
1. **Node.js 20+** (matching the engines expected by Next.js 16).
2. **pnpm** (used throughout the scripts defined in `package.json:1`).
3. **MongoDB** reachable via the `MONGODB_URI` you put into `.env.local`.

### Setup Steps
1. `pnpm install` to restore dependencies.
2. Copy `.env.example` to `.env.local` and populate the variables (`.env.example:1` contains placeholders for Mongo credentials, SMTP details, and Workday API secrets).
3. Optional but recommended: run `pnpm db:init` to ensure collections and indexes exist before starting (`scripts/init-db.ts:1`).
4. `pnpm dev` to start the development server with hot reload.

## Development Workflow
- **app/**, **components/**, and **ui-components/** contain the Next.js routes, shared controls, and shadcn-based UI primitives for building the workflow editor.
- Workflow definitions live in simple JSON files under **workflows/** so UI state can be versioned, shared, and seeded (`workflows/reference-letter-automation.json:1` is an example of a production-ready flow).
- **lib/models/** exports the Mongoose schemas (`lib/models/index.ts:1`) for Workflow, AuditLog, Team, and Component to keep the Mongo persistence layer consistent across API routes and CLI scripts.
- **lib/utils.ts** and **lib/hooks/** include helpers for Tailwind shorthand, API call composition, and shared lifecycle logic.

## Workflow Example: Reference Letter Automation
The shipped example (`workflows/reference-letter-automation.json:1`) shows a typical end-to-end automation:
1. **Email poll** (IMAP/Gmail/Exchange) filters for incoming reference letter requests using an LLM-based filter instruction.
2. **Condition node** ensures that an employee request has been identified.
3. **Transform node** extracts an employee identifier and fallback email address from the selected message.
4. **Workday integration** fetches the employee’s profile and filters it via additional LLM guidance to keep only reference-friendly fields.
5. **Template fill + PDF render** generate the reference letter document.
6. **LLM prompt** drafts a warm, professional email body.
7. **Email send** attaches the PDF, replies to the requester, and logs the outcome via the **data-store node**.

## Database & Persistence
- `lib/mongodb.ts:1` keeps a single MongoClient alive during development and production, handling hot-reload safely for Vercel or Node deployments.
- `lib/models/` contains the Workflow, AuditLog, Team, and Component schemas so every API call and workflow runner enforces the same contract.
- Manual database lifecycle commands in `package.json:1` include `pnpm db:init`, `pnpm db:verify`, `pnpm db:verify-indexes`, and `pnpm db:drop`. The `scripts/` directory contains the TypeScript scripts these commands map to (`scripts/init-db.ts:1`, `scripts/verify-indexes.ts:1`).
- Every workflow change is audited, and indexes are verified as part of the CLI helpers so production deployments stay consistent with expectations described in `DATABASE_SETUP.md:1`.

## Scripts & Commands
| Command | Purpose |
| --- | --- |
| `pnpm dev` | Launch the Next.js development server (app router). |
| `pnpm build` | Compile the application for production. |
| `pnpm start` | Run the production build locally. |
| `pnpm lint` | Run ESLint across the codebase. |
| `pnpm test` | Execute Vitest suites once. |
| `pnpm test:watch` | Run Vitest in watch mode. |
| `pnpm test:ui` | Run Vitest UI for interactive debugging. |
| `pnpm test:e2e` | Execute Playwright end-to-end tests. |
| `pnpm test:e2e:ui` | Launch Playwright UI runner. |
| `pnpm db:init` | Create collections and indexes via `scripts/init-db.ts`. |
| `pnpm db:verify` | Compare existing collections/indexes to the expected configuration. |
| `pnpm db:verify-indexes` | Run `scripts/verify-indexes.ts` specifically when indexes drift. |
| `pnpm db:drop` | (Dangerous) Drop every collection; useful only in local reset scenarios. |

## Testing & Quality
- **Vitest** is configured with JSDOM as the default environment (`vitest.config.ts:1`) and has helpers under **tests/** that clean up Mongo between suites.
- **Playwright** covers browser flows with `playwright.config.ts:1`, ensuring the workflow editor, designer, and document previews behave across Chromium, WebKit, and Firefox.
- Property-based tests run via **fast-check** for edge cases in validation logic.

## Additional Resources
- `SETUP.md:1` walks through what was already implemented in this repo and next steps.
- `DATABASE_SETUP.md:1` documents how collections, indexes, and migrations are structured.
- `PROPERTIES_PANEL_IMPLEMENTATION.md:1` explains how the workflow properties panel renders dynamic components.
- `IMPLEMENTATION_SUMMARY.md:1` recaps the high-level decisions across the stack.

## Next Steps
1. Wire your own component definitions into the workflow canvas via `lib/schemas` + the API routes.
2. Build more example workflows in `workflows/` and commit them to version control for reuse.
3. Add Playwright or Vitest coverage for any new integrations you introduce.
