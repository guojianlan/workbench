# Repository Guidelines

## Project Structure & Module Organization

This repository is a PNPM/Turbo monorepo for `ai-workbench`. The desktop app lives in `apps/desktop`. Shared TypeScript packages live in `packages/*`, including `ai`, `db`, `domain`, `orchestrator`, `retrieval`, `shared`, and `ui`. Database schema work currently appears in [`src/db/schema.ts`](/Users/apple/Desktop/project/workbench/src/db/schema.ts), while cross-cutting resources live under `resources/` (`prompts`, `seed-data`, `templates`). Keep automation in `scripts/`, and place test code in `tests/integration`, `tests/e2e`, `tests/helpers`, and `tests/fixtures`.

## Build, Test, and Development Commands

Use PNPM from the repository root:

- `pnpm dev`: runs all package `dev` scripts through Turbo in parallel.
- `pnpm build`: runs the workspace build pipeline.
- `pnpm typecheck`: runs `tsc --noEmit` across the app and packages.
- `pnpm lint`: runs each package lint script. At the moment these scripts are placeholders, so wire package-level linting before treating this as a CI gate.
- `pnpm --filter @workbench/desktop dev`: runs the desktop app entrypoint only.

## Coding Style & Naming Conventions

Follow [`.editorconfig`](/Users/apple/Desktop/project/workbench/.editorconfig): UTF-8, LF endings, final newline, trimmed trailing whitespace, and 2-space indentation. The codebase uses TypeScript with ESM (`"type": "module"`). Prefer `camelCase` for variables/functions, `PascalCase` for React components and types, and concise package names under the `@workbench/*` scope. Keep modules focused and colocate package-specific code inside the relevant `packages/<name>` directory.

## Testing Guidelines

There is no test runner configured in this checkout yet, but the repository already reserves `tests/integration` and `tests/e2e` for coverage growth. Add new tests beside the appropriate suite and use descriptive names such as `feature-name.integration.test.ts` or `desktop-launch.e2e.test.ts`. At minimum, run `pnpm typecheck` before opening a PR.

## Commit & Pull Request Guidelines

This workspace snapshot does not include `.git` history, so commit conventions cannot be inferred locally. Use short, imperative Conventional Commit-style messages such as `feat: add retrieval package types` or `docs: document workspace commands`. PRs should describe scope, list affected packages, link the relevant issue/task, and include screenshots or recordings for UI changes in `apps/desktop`.

## Configuration Notes

Treat `var/` as runtime or generated state, not hand-edited source. When adding new package tooling, register it in the local `package.json` scripts first so Turbo can orchestrate it consistently.
