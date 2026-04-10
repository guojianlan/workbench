# First Demo MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the first demoable AI Workbench slice where a user can create a task, enter the workbench, complete at least one multi-round clarification loop, persist data locally, and view basic artifacts and stage progression in the desktop shell.

**Architecture:** Build the first demo around the existing Electron desktop shell and monorepo package boundaries. Prioritize a narrow but real vertical slice: SQLite-backed persistence, a minimal workflow loop for business clarification, a generated PRD draft artifact, and renderer views that expose current stage, clarification history, and artifact output.

**Tech Stack:** TypeScript, pnpm workspace, Turbo, Electron, React, Drizzle ORM, SQLite, Zod

---

### Task 1: Lock The Demo Scope And Contracts

**Files:**
- Modify: `packages/shared/src/contracts/task.contract.ts`
- Modify: `packages/shared/src/contracts/clarification.contract.ts`
- Modify: `packages/shared/src/types/desktop-api.ts`
- Modify: `packages/shared/src/constants/workflow-stage.ts`
- Modify: `packages/domain/src/workflow/workflow-stage.ts`

- [ ] Define the exact first-demo user flow: create task, start clarification, answer questions, see updated completeness, generate PRD draft, see stage move to `ReadyForRequirementConfirmation`.
- [ ] Expand shared contracts so the desktop API can return task detail, clarification rounds, stored answers, completeness, and artifact summaries without ad-hoc renderer types.
- [ ] Decide the smallest stage set needed for the demo and keep it consistent across `shared` and `domain`.
- [ ] Add Zod schemas where contracts need runtime validation at the renderer or IPC boundary.
- [ ] Run: `pnpm typecheck`

### Task 2: Move The Real Schema Into `packages/db`

**Files:**
- Modify: `packages/db/src/schema/index.ts`
- Create: `packages/db/src/schema/workspace.ts`
- Create: `packages/db/src/schema/project.ts`
- Create: `packages/db/src/schema/task.ts`
- Create: `packages/db/src/schema/workflow.ts`
- Create: `packages/db/src/schema/clarification.ts`
- Create: `packages/db/src/schema/artifact.ts`
- Modify: `packages/db/src/index.ts`
- Reference: `src/db/schema.ts`

- [ ] Split the current draft schema from `src/db/schema.ts` into focused schema modules under `packages/db/src/schema/`.
- [ ] Keep only the tables required for the first demo: tasks, workflow runs, workflow node runs, clarification rounds, clarification slots or answers, artifacts, and artifact versions.
- [ ] Export a single package-level schema entrypoint that repositories can import without deep linking.
- [ ] Leave non-demo entities either out of scope or stubbed behind clear package boundaries instead of carrying the full long-tail schema into the MVP slice.
- [ ] Run: `pnpm --filter @workbench/db typecheck`

### Task 3: Replace Fake DB Client And Repositories With Real SQLite Persistence

**Files:**
- Modify: `packages/db/src/client.ts`
- Modify: `packages/db/src/repos/task-repo.ts`
- Modify: `packages/db/src/repos/clarification-repo.ts`
- Create: `packages/db/src/repos/artifact-repo.ts`
- Create: `packages/db/src/repos/workflow-repo.ts`
- Modify: `packages/db/src/index.ts`
- Optional Create: `scripts/init-db.ts`

- [ ] Replace the placeholder database client with a real Drizzle + SQLite client that reads `DATABASE_PATH` and creates the database under `var/data/workbench.db`.
- [ ] Implement task creation and lookup against SQLite instead of generating in-memory-only responses.
- [ ] Persist clarification rounds and answers so a refresh or app restart can restore state.
- [ ] Add repository methods for writing and reading PRD artifact versions and workflow stage snapshots.
- [ ] Add a lightweight bootstrap or init script so the schema can be created reliably in local demos.
- [ ] Run: `pnpm typecheck`

### Task 4: Implement A Minimal Workflow State Machine

**Files:**
- Modify: `packages/orchestrator/src/engine/workflow-orchestrator.ts`
- Modify: `packages/orchestrator/src/handlers/business-clarification.handler.ts`
- Modify: `packages/orchestrator/src/handlers/technical-clarification.handler.ts`
- Modify: `packages/orchestrator/src/index.ts`
- Modify: `packages/domain/src/clarification/clarification-phase.ts`

- [ ] Convert the current orchestrator from a thin passthrough into a real demo workflow loop with deterministic stage transitions.
- [ ] Support at least these transitions: `Draft -> BusinessClarifying -> RequirementDrafting -> ReadyForRequirementConfirmation`.
- [ ] Persist current stage and latest node status after every major action.
- [ ] Make `getClarificationView` return stored history plus the next recommended questions rather than generating a fresh empty view every time.
- [ ] Keep technical clarification outside the first demo path unless it is needed to show a future placeholder state in the UI.
- [ ] Run: `pnpm --filter @workbench/orchestrator typecheck`

### Task 5: Make Business Clarification Actually Stateful

**Files:**
- Modify: `packages/ai/src/agents/business-clarification.agent.ts`
- Modify: `packages/ai/src/index.ts`
- Modify: `packages/db/src/repos/clarification-repo.ts`
- Modify: `packages/shared/src/contracts/clarification.contract.ts`

- [ ] Replace the single hard-coded question with a small rule-based clarification engine for the demo.
- [ ] Track a minimum slot set such as `business_goal`, `target_user`, `core_scenario`, `scope`, and `acceptance`.
- [ ] Compute a simple completeness score from confirmed slots and include the missing-slot list in responses.
- [ ] After each answer submission, determine whether to ask more questions or move to PRD drafting.
- [ ] Keep the first demo deterministic and local-friendly; real model integration can stay behind a stable adapter.
- [ ] Run: `pnpm --filter @workbench/ai typecheck`

### Task 6: Generate And Store A First PRD Artifact

**Files:**
- Create: `packages/ai/src/agents/requirement-drafting.agent.ts`
- Modify: `packages/ai/src/index.ts`
- Create: `packages/orchestrator/src/handlers/requirement-drafting.handler.ts`
- Modify: `packages/orchestrator/src/engine/workflow-orchestrator.ts`
- Create: `packages/db/src/repos/artifact-repo.ts`
- Modify: `apps/desktop/src/main/ipc/artifact.ts`

- [ ] Add a minimal requirement drafting agent that transforms collected clarification slots into a structured PRD summary plus Markdown body.
- [ ] Save the generated PRD as an artifact and artifact version in SQLite.
- [ ] Expose an IPC method that lets the renderer list current artifacts for a task and fetch the latest PRD body.
- [ ] Move the task into `ReadyForRequirementConfirmation` once a PRD draft exists.
- [ ] Keep versioning real, even if the demo only creates `v1`.
- [ ] Run: `pnpm typecheck`

### Task 7: Wire The Desktop Main Process And Preload For Real Runtime

**Files:**
- Modify: `apps/desktop/package.json`
- Modify: `apps/desktop/src/main/bootstrap/init-db.ts`
- Modify: `apps/desktop/src/main/bootstrap/init-services.ts`
- Modify: `apps/desktop/src/main/bootstrap/init-ipc.ts`
- Modify: `apps/desktop/src/main/windows/main-window.ts`
- Modify: `apps/desktop/src/preload/bridge.ts`
- Modify: `apps/desktop/src/preload/types.ts`

- [ ] Replace placeholder startup wiring so the desktop app can actually open a window with a valid preload script path.
- [ ] Ensure services are initialized once and share the same database client across IPC handlers.
- [ ] Add any missing IPC endpoints needed for task detail, clarification history, and artifact reads.
- [ ] Make `system:health` include enough diagnostics for local demo troubleshooting, such as database path and app readiness.
- [ ] Replace the current `dev` placeholder script with a real local run command, even if it is a minimal development loop.
- [ ] Run: `pnpm --filter @workbench/desktop typecheck`

### Task 8: Build The First Demo Renderer Flow

**Files:**
- Modify: `apps/desktop/src/renderer/app/router.tsx`
- Modify: `apps/desktop/src/renderer/pages/home/index.tsx`
- Modify: `apps/desktop/src/renderer/pages/task-workbench/index.tsx`
- Modify: `apps/desktop/src/renderer/widgets/clarification-chat/index.tsx`
- Modify: `apps/desktop/src/renderer/widgets/task-stage-sidebar/index.tsx`
- Modify: `apps/desktop/src/renderer/services/desktop-api.ts`
- Modify: `apps/desktop/src/renderer/services/task-service.ts`
- Modify: `apps/desktop/src/renderer/services/clarification-service.ts`
- Create: `apps/desktop/src/renderer/services/artifact-service.ts`
- Modify: `apps/desktop/src/renderer/styles/global.css`

- [ ] Add a real task creation entry on the home page and route into the task workbench after task creation.
- [ ] Render current stage, clarification history, pending questions, completeness, and answer submission in the workbench page.
- [ ] Show the generated PRD artifact in a basic side panel or bottom panel once drafting completes.
- [ ] Keep the UI intentionally plain but trustworthy; for the first demo, correctness and visibility matter more than polish.
- [ ] Make the workbench recover correctly if it is opened for an existing task after app restart.
- [ ] Run: `pnpm --filter @workbench/desktop typecheck`

### Task 9: Add Basic Seed Data, Demo Fixtures, And Smoke Tests

**Files:**
- Create: `tests/integration/clarification-flow.integration.test.ts`
- Create: `tests/integration/prd-drafting.integration.test.ts`
- Create: `tests/e2e/desktop-launch.e2e.test.ts`
- Create: `tests/helpers/demo-task-builder.ts`
- Create: `resources/seed-data/demo-workspace.json`
- Create: `resources/templates/prd-demo-template.md`
- Optional Modify: `package.json`
- Optional Modify: package-level `package.json` scripts

- [ ] Add at least one integration test for task creation through PRD draft generation using the real repositories and orchestrator.
- [ ] Add a smoke-level desktop launch test or scripted startup check so the Electron shell is not demoed blind.
- [ ] Add demo seed data and a PRD template so the first run produces stable, readable output.
- [ ] If a full test runner is still too heavy for this iteration, add the lightest possible repeatable verification command and document its limitations clearly.
- [ ] Run the chosen integration and smoke checks before calling the demo slice ready.

### Task 10: Demo Readiness, Docs, And Recovery Checks

**Files:**
- Modify: `AGENTS.md` only if repo workflow guidance must change
- Modify: `docs/ai_workbench_project_structure_and_module_split_v1_0.md` only if implementation materially differs
- Create: `docs/first-demo-mvp-runbook.md`
- Create: `docs/first-demo-mvp-checklist.md`

- [ ] Write a short runbook describing how to install dependencies, initialize the database, start the desktop app, and walk through the demo.
- [ ] Document the exact supported first-demo path and explicitly call out what is still out of scope.
- [ ] Add a checklist for demo-day verification: clean start, task creation, multi-round clarification, restart recovery, PRD artifact visible, stage progression correct.
- [ ] Perform one full cold-start walkthrough from empty local state and capture any gaps before declaring the first demo ready.
- [ ] Run: `pnpm typecheck`
