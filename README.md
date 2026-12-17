# Harjot Assessment — AI-Assisted QA Delivery

Playwright UI + API automation and supporting QA artifacts for [Practice Software Testing](https://practicesoftwaretesting.com/).

## System under test

| Layer | URL |
|-------|-----|
| UI | https://practicesoftwaretesting.com/ |
| API | https://api.practicesoftwaretesting.com |
| Swagger | https://api.practicesoftwaretesting.com/api/documentation |

## Repository structure

```
Harjot_Assessment-/
├── README.md
├── requirements-and-planning.md          # Deliverable 1
├── project-info.md                       # Deliverable 2
├── test-data-strategy.md                 # Deliverable 6
├── package.json
├── playwright.config.ts
├── tsconfig.json
├── docs/                                 # Extra planning / reflection
│   ├── requirements-and-planning.md
│   ├── project-info.md
│   ├── test-data-strategy.md
│   └── reflection-and-review.md
├── manual-tests/
│   └── manual-test-suite.md              # Deliverable 3
├── spec-projects/                        # YAML spec-driven UI cases
├── spec-driven/                          # Spec loader, runner, MCP server
├── mcp-server.json                       # Cursor MCP registration template
├── tests/
│   ├── ui/                               # Deliverable 4
│   └── api/                              # Deliverable 5
├── evidence/                             # Deliverable 7
│   ├── README.md
│   ├── api/
│   └── ui/
└── prompts/
    └── full-prompt-history.md            # Deliverable 9
```

## Prerequisites

- Node.js 18+ (Node 22 used in development via fnm)
- npm
- Playwright Chromium (for UI): `npx playwright install chromium`

## Setup

```bash
npm install
npx playwright install chromium
```

## Run tests

```bash
# API suite (Smoke + Regression)
npm run test:api

# API Smoke only
npm run test:api:smoke

# UI suite (Chromium)
npm run test:ui

# UI Smoke only
npm run test:ui:smoke

# All projects
npm run test:all

# Open last HTML report
npm run report
```

HTML report output: `playwright-report/index.html`  
Archived evidence copies: `evidence/api/playwright-report/`, `evidence/ui/playwright-report/`

## Framework notes

- **Config:** `playwright.config.ts` — projects `api` and `ui-chromium`
- **UI locators:** `data-test` attribute (`testIdAttribute: 'data-test'`)
- **API helpers:** `tests/api/helpers/`
- **UI page objects:** `tests/ui/pages/appPages.ts`
- **Tags:** `@smoke`, `@regression`, `@auth`, `@cart`, `@checkout`, `@invoice`

## Latest execution (summary)

| Suite | Result |
|-------|--------|
| API | 37 passed |
| UI | 22 passed |

## Spec-driven Playwright + MCP

Human- or agent-authored **YAML test cases** under `spec-projects/` are executed by a small Playwright runner and exposed to Cursor via an **MCP server**.

| Piece | Location |
|-------|----------|
| Spec format guide | `spec-driven/SPEC_FORMAT.md` |
| Runner + loader | `spec-driven/src/` |
| MCP server (stdio) | `spec-driven/mcp/server.ts` |
| Sample projects | `spec-projects/playwright-docs`, `spec-projects/demo-static` |
| Cursor MCP config (copy into `.cursor/mcp.json`) | `mcp-server.json` |
| Failure artifacts | `evidence/spec-runs/<runId>/` (screenshot + trace) |

### NPM scripts

```bash
# Parser unit tests
npm run spec:parser:test

# CLI
npm run spec:list
npm run spec:run              # playwright-docs project
npm run spec:run:demo         # local static HTML project
npm run spec:run:all

# Start MCP server on stdio (for Cursor)
npm run mcp:spec
```

### Run MCP locally in Cursor

1. `npm install` and `npx playwright install chromium`
2. Add the server from `mcp-server.json` to your Cursor **MCP** settings (project `.cursor/mcp.json` or global config). Set `cwd` / `SPEC_REPO_ROOT` to this repository root.
3. Restart Cursor. Tools available: `list_projects`, `list_suites`, `list_test_cases`, `run_test_case`, `run_suite`, `run_project`.

### Authoring specs

See `spec-driven/SPEC_FORMAT.md`. Minimal example:

```yaml
id: my-case
name: Home page loads
suite: smoke
tags: [smoke]
steps:
  - action: navigate
    path: /
  - action: assertVisible
    locator: 'role=heading[name="Welcome"]'
```

---

## Deliverables checklist

| # | Deliverable | Location |
|---|-------------|----------|
| 1 | Requirements & planning | `docs/requirements-and-planning.md` (root copy also) |
| 2 | Project info | `docs/project-info.md` (root copy also) |
| 3 | Manual test suite | `manual-tests/manual-test-suite.md` |
| 4 | UI automation | `tests/ui/` |
| 5 | API automation | `tests/api/` |
| 6 | Test data strategy | `docs/test-data-strategy.md` (root copy also) |
| 7 | Execution evidence | `evidence/` |
| 8 | README | `README.md` |
| 9 | Prompt history | `prompts/full-prompt-history.md` |
| 10 | Planning / design / review / reflection | `docs/`, `prompts/`, `manual-tests/`, `evidence/` |
