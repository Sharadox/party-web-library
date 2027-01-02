# party-web-library: agent guide

Read the workspace guide first, [`../sharadox-tool/AGENTS.md`](https://github.com/Sharadox/sharadox-tool/blob/index/AGENTS.md): its rules are never broken, and its topic files in `../sharadox-tool/agent/topic/` (`library.md` and `engineering-standard.md` here) hold the details. This file holds only what is particular to this repository.

## What it is for

Parties for web applications: the people and companies a business deals with (clients, suppliers, referrers), and the link between a Party and an Account.

## Commands

`pnpm install`, then `pnpm verify` runs every quick check (format, lint, type check, unit tests, build); `ship` runs it before pushing. Also:

- **Test:** `pnpm test:unit` (Vitest, 100% coverage), `pnpm test:benchmark`.
- **Build:** `pnpm build`.
- **Documentation:** `pnpm documentation:build` (`documentation-generate`: `documentation.json`, `llms.txt` and the README from the JSDoc and `source/guide/index.md`; never edit those three by hand, `pnpm lint` fails while they are stale).

## Where it fits

A library of the platform (see the workspace's `plan/2026-12-21-platform.md`, Libraries and Data model): it holds no
other domain library's code and doesn't depend on the account system (the platform injects `readVerifiedEmails` and
gives the account tables' names to `migrateParty`). Its tables follow the workspace's Database rules, built with
database-web-library's helpers; its migrations are forward only (add a new numbered one, never edit an applied one).
Every action is also an operation in `party-operation`; every screen's words are in `party-words`, in English and
Portuguese.

## Specialist

An agent opened here is this repository's specialist (the workspace guide's "Agents and worktrees"): it changes only this repository, ships with `ship`, `check` and `merge`, and reports back to the orchestrator.

## License

Sharadox Open Source License (Licença de Código Aberto Sharadox), version 0.3.0 (`LICENSE.md`; see `license.md`).
