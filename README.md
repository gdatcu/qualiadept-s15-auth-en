# QualiAdept QA Automation Bootcamp – Session 15: Global Setup & Authentication State

Versiunea în română: https://github.com/gdatcu/qualiadept-s15-auth

Repository of Session 15 (Module 6 – Premium Architecture & Scalability): the tests **start already logged in**.
The login runs only once, in the `setup` project (`tests/auth/auth.setup.ts`), which saves the session with
`storageState` in `playwright/.auth/user.json`. The test projects depend on it (`dependencies: ['setup']`) and
load the saved session; the `teardown` project deletes it at the end. The classic variant, with `globalSetup`, has a separate config.
The fixture chain: `tracker.ts` (S14) → `auth.ts` (loginPage, account, visitor) → `auth-worker.ts` (one session per worker).

Application under test: **Task Tracker v1.3** at <https://tasktracker.qualiadept.eu> (`login.html`, `cont.html`, demo account shown
on the login page). The identical local copy is in `task-tracker/` (`BASE_URL=http://localhost:3000`), plus `serve.json`:
it turns off the clean URLs of `serve` (otherwise `cont.html` would become `/cont` and the URL checks would fail).

> 🔐 `playwright/.auth/` contains cookies and tokens: it is in `.gitignore` and is never pushed to the repository.

## Quick start

```bash
git clone https://github.com/gdatcu/qualiadept-s15-auth-en.git
cd qualiadept-s15-auth-en
npm install
npx playwright install
npm run check:hygiene
npm run typecheck
npm run test:tracker
```

Requirements: Node.js 22, 24 or 26, `@playwright/test` 1.66 and TypeScript 7.1 (from `package.json`).
Run commands at hand: [CHEATSHEET.md](CHEATSHEET.md).

## What it contains

| Folder / file | Content |
|---|---|
| `tests/pages/` | The page classes from S13, unchanged, plus `TrackerLoginPage` and `AccountPage` (the new pages in v1.3) |
| `tests/auth/` | `cont-demo.ts` (the demo account, from `TT_USER`/`TT_PASS` if set), `fisiere.ts` (the state file paths), `auth.setup.ts`, `auth.teardown.ts` – the file names stay as in the Romanian repo |
| `tests/fixtures/` | `tracker.ts` (from S14, unchanged), `auth.ts` (loginPage, account, visitor), `auth-worker.ts` (workerStorageState) |
| `tests/s15/` | The examples and solutions from chapters 1–3, 5 and 7 of the material |
| `tests/s15-global/` + `global-setup.ts`, `global-teardown.ts`, `playwright.global.config.ts` | The classic variant (ch. 4) |
| `tests/task-tracker/` | Suite A – Task Tracker with the saved session, on Chromium, Firefox and WebKit |
| `tests/saucedemo/` | Suite B – SauceDemo (demo shop, `data-test`), with its own setup project |
| `tests/todomvc/` | Suite C – TodoMVC, started from a saved state (`tests/data/todomvc-stare.json`) |
| `tests/tema/` | The homework starter (Module 15 on certify.qualiadept.eu) – **no solution** |
| `scripts/check-hygiene.mjs` | S15 hygiene: no demo password in tests, no login in the authenticated suite, `playwright/.auth` ignored |
| `task-tracker/` | The local copy of the application (v1.3) |

## Projects and scripts

| Command | What it does |
|---|---|
| `npm test` | The default projects: `setup` → `task-tracker-*` and `s15-exemple` → `teardown`; `saucedemo-setup` → `saucedemo`; `todomvc` |
| `npm run test:tracker` | Suite A only (`task-tracker-*`), with `setup` run automatically before it |
| `npm run test:exemple` | The examples from the material (`s15-exemple`) |
| `npm run test:global` | `playwright.global.config.ts`: `globalSetup` → `global-chromium` → `globalTeardown` |
| `npm run test:todomvc` | Suite C only |
| `npm run test:saucedemo` | Suite B only (with `saucedemo-setup`) |
| `npm run test:tema` | The homework starter (the `tema-setup` and `tema` projects, excluded from `npm test`) |
| `npm run check:hygiene` | The hygiene check on `tests/` |
| `npm run typecheck` | Type checking (`tsc --noEmit`; `tests/tema` is excluded, the starters are incomplete) |
| `npm run report` | The HTML report |

In UI mode (`npm run test:ui`) the `setup` project does not run by default: enable it in the filters, run `auth.setup.ts`
once, then disable it.

## Homework M15

The starter is in `tests/tema/` (`auth.setup.ts` and `task-tracker-auth.spec.ts`), identical to the platform Workspace
(its comments stay in Romanian, exactly as on the platform). On the platform `process.env` is not available, so the demo
account is written directly in `auth.setup.ts`. The rules are checked on the whole text of the files, comments included:
delete the TODOs before you Submit.

The public sites (SauceDemo, TodoMVC) can change without notice; the tests on them are not part of the team's CI.
