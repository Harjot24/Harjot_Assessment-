# Test Execution Evidence

## API

| Artifact | Path |
|----------|------|
| HTML report | `evidence/api/playwright-report/index.html` |
| JSON results | `evidence/api/test-results.json` (regenerated on run) |
| Last-run copy | `evidence/api/last-run-results.json` |

**Latest result:** 37 passed (Playwright project `api`).

## UI

| Artifact | Path |
|----------|------|
| HTML report | `evidence/ui/playwright-report/index.html` |
| JSON results | `evidence/ui/test-results.json` (regenerated on run) |

**Latest result:** 22 passed (Playwright project `ui-chromium`).

## How to regenerate

```bash
npm run test:api
# copy playwright-report → evidence/api/playwright-report if desired

npm run test:ui
# copy playwright-report → evidence/ui/playwright-report if desired

npm run report
```

Failure artifacts (when any fail): Playwright writes screenshots, videos, and traces under `test-results/` (gitignored). Configure `trace` / `screenshot` / `video` in `playwright.config.ts`.

## Spec-driven YAML runs

| Artifact | Path |
|----------|------|
| Per-run folder | `evidence/spec-runs/<runId>/` (gitignored; created on MCP/CLI runs) |
| Failure screenshot | `failure.png` |
| Trace | `trace.zip` — `npx playwright show-trace evidence/spec-runs/<runId>/trace.zip` |

Regenerate sample specs:

```bash
npm run spec:run:all
```
