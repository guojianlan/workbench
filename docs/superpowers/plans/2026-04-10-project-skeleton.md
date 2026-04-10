# Project Skeleton Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first runnable monorepo skeleton for the AI Workbench desktop application, aligned with the approved project structure document.

**Architecture:** Create a `pnpm` workspace with one Electron desktop app and foundational shared packages. Keep runtime behavior minimal and focus on clean package boundaries, typed entrypoints, and a file layout that matches the approved architecture documentation.

**Tech Stack:** TypeScript, pnpm workspace, Electron, React, Drizzle ORM, Zod

---

### Task 1: Create workspace root scaffolding

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `turbo.json`
- Create: `.gitignore`
- Create: `.env.example`

- [ ] Step 1: Create workspace metadata and root config files
- [ ] Step 2: Define workspace package globs and shared TypeScript compiler options
- [ ] Step 3: Add root scripts for `dev`, `build`, `typecheck`, and `lint`

### Task 2: Create desktop app package skeleton

**Files:**
- Create: `apps/desktop/package.json`
- Create: `apps/desktop/tsconfig.json`
- Create: `apps/desktop/electron-builder.json`
- Create: `apps/desktop/src/main/index.ts`
- Create: `apps/desktop/src/main/bootstrap/init-app.ts`
- Create: `apps/desktop/src/main/bootstrap/init-db.ts`
- Create: `apps/desktop/src/main/bootstrap/init-ipc.ts`
- Create: `apps/desktop/src/main/bootstrap/init-services.ts`
- Create: `apps/desktop/src/main/windows/main-window.ts`
- Create: `apps/desktop/src/main/ipc/task.ts`
- Create: `apps/desktop/src/main/ipc/clarification.ts`
- Create: `apps/desktop/src/main/ipc/artifact.ts`
- Create: `apps/desktop/src/main/ipc/approval.ts`
- Create: `apps/desktop/src/main/ipc/system.ts`
- Create: `apps/desktop/src/preload/index.ts`
- Create: `apps/desktop/src/preload/bridge.ts`
- Create: `apps/desktop/src/preload/types.ts`
- Create: `apps/desktop/src/renderer/main.tsx`
- Create: `apps/desktop/src/renderer/app/layout.tsx`
- Create: `apps/desktop/src/renderer/app/providers.tsx`
- Create: `apps/desktop/src/renderer/app/router.tsx`
- Create: `apps/desktop/src/renderer/pages/home/index.tsx`
- Create: `apps/desktop/src/renderer/pages/task-workbench/index.tsx`
- Create: `apps/desktop/src/renderer/features/task-creation/index.ts`
- Create: `apps/desktop/src/renderer/features/clarification/index.ts`
- Create: `apps/desktop/src/renderer/widgets/task-stage-sidebar/index.tsx`
- Create: `apps/desktop/src/renderer/widgets/clarification-chat/index.tsx`
- Create: `apps/desktop/src/renderer/services/desktop-api.ts`
- Create: `apps/desktop/src/renderer/services/task-service.ts`
- Create: `apps/desktop/src/renderer/services/clarification-service.ts`
- Create: `apps/desktop/src/renderer/styles/global.css`

- [ ] Step 1: Create the `apps/desktop` package config and TS config
- [ ] Step 2: Create Main, Preload, and Renderer directory skeletons
- [ ] Step 3: Add minimal typed placeholders that express process boundaries without full business logic

### Task 3: Create shared foundational packages

**Files:**
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/src/index.ts`
- Create: `packages/shared/src/contracts/task.contract.ts`
- Create: `packages/shared/src/contracts/clarification.contract.ts`
- Create: `packages/shared/src/types/desktop-api.ts`
- Create: `packages/shared/src/constants/workflow-stage.ts`
- Create: `packages/shared/src/utils/noop.ts`
- Create: `packages/ui/package.json`
- Create: `packages/ui/tsconfig.json`
- Create: `packages/ui/src/index.ts`
- Create: `packages/ui/src/components/shell-card.tsx`
- Create: `packages/ui/src/layout/workbench-shell.tsx`

- [ ] Step 1: Add the `shared` package with initial contracts and constants
- [ ] Step 2: Add the `ui` package with minimal presentational exports
- [ ] Step 3: Keep cross-package imports flowing only through public entrypoints

### Task 4: Create backend-oriented packages

**Files:**
- Create: `packages/db/package.json`
- Create: `packages/db/tsconfig.json`
- Create: `packages/db/src/index.ts`
- Create: `packages/db/src/client.ts`
- Create: `packages/db/src/schema/index.ts`
- Create: `packages/db/src/repos/task-repo.ts`
- Create: `packages/db/src/repos/clarification-repo.ts`
- Create: `packages/domain/package.json`
- Create: `packages/domain/tsconfig.json`
- Create: `packages/domain/src/index.ts`
- Create: `packages/domain/src/workflow/workflow-stage.ts`
- Create: `packages/domain/src/clarification/clarification-phase.ts`
- Create: `packages/orchestrator/package.json`
- Create: `packages/orchestrator/tsconfig.json`
- Create: `packages/orchestrator/src/index.ts`
- Create: `packages/orchestrator/src/engine/workflow-orchestrator.ts`
- Create: `packages/orchestrator/src/handlers/business-clarification.handler.ts`
- Create: `packages/orchestrator/src/handlers/technical-clarification.handler.ts`
- Create: `packages/ai/package.json`
- Create: `packages/ai/tsconfig.json`
- Create: `packages/ai/src/index.ts`
- Create: `packages/ai/src/ai-sdk/client.ts`
- Create: `packages/ai/src/codex-sdk/client.ts`
- Create: `packages/ai/src/agents/business-clarification.agent.ts`
- Create: `packages/ai/src/agents/technical-clarification.agent.ts`
- Create: `packages/retrieval/package.json`
- Create: `packages/retrieval/tsconfig.json`
- Create: `packages/retrieval/src/index.ts`
- Create: `packages/retrieval/src/code/scan-repository.ts`

- [ ] Step 1: Add package manifests and TypeScript configs for `db`, `domain`, `orchestrator`, `ai`, and `retrieval`
- [ ] Step 2: Add typed placeholder implementations for their public APIs
- [ ] Step 3: Keep repository, orchestration, and agent responsibilities clearly separated

### Task 5: Verify the scaffold shape

**Files:**
- Modify: `docs/ai_workbench_project_structure_and_module_split_v1_0.md` only if the implemented skeleton materially differs from the approved structure

- [ ] Step 1: Run a file tree check to verify expected directories and files exist
- [ ] Step 2: Run a lightweight sanity check on workspace manifests and TypeScript config structure
- [ ] Step 3: Summarize what is scaffolded now and what is intentionally still placeholder-only
