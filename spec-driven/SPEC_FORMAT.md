# Spec file format

Spec-driven UI tests live under `spec-projects/<projectId>/`. Each project has a `project.yaml` and one or more YAML case files under `suites/<suiteId>/`.

## `project.yaml`

```yaml
id: my-project          # required, unique folder name
name: Human readable name
baseUrl: https://example.com   # required; cases may override
```

## Test case file (`*.yaml`)

```yaml
id: unique-case-id      # required
name: What this verifies
suite: my-suite         # optional; defaults to first folder under suites/
tags: [smoke, regression]
baseUrl: https://override.example.com   # optional

steps:
  - action: navigate
    path: /login          # relative to baseUrl
  # - action: navigate
  #   url: https://full.url/path   # absolute URL

  - action: fill
    locator: "testid=email"
    value: user@example.com

  - action: click
    locator: 'role=button[name="Sign in"]'

  - action: assertVisible
    locator: "text=Dashboard"

  - action: assertText
    locator: "#welcome"
    text: Hello

  - action: assertUrl
    pattern: "https://example.com/app/*"

  - action: press
    locator: "testid=search"
    key: Enter

  - action: waitForSelector
    locator: "css=.loaded"
```

### Supported actions

| Action | Fields |
|--------|--------|
| `navigate` | `path` or `url` |
| `click` | `locator` |
| `fill` | `locator`, `value` |
| `press` | `locator`, `key` |
| `assertVisible` | `locator` |
| `assertHidden` | `locator` |
| `assertText` | `locator`, `text` (substring match) |
| `assertUrl` | `pattern` or `url` (`*` wildcard) |
| `waitForSelector` | `locator` |

Optional on any step: `timeoutMs` (milliseconds).

### Locator strings

| Form | Example |
|------|---------|
| Text | `text=Sign in` |
| Role | `role=button[name="Submit"]` |
| Test id | `testid=email` (uses `data-test` attribute) |
| CSS prefix | `css=div.main` |
| Raw CSS | `#id`, `.class`, `[href="/docs"]` |

## Artifacts

Failed runs write under `evidence/spec-runs/<runId>/`:

- `failure.png` — screenshot
- `trace.zip` — Playwright trace (open with `npx playwright show-trace`)