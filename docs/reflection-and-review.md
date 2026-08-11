# Reflection and Review

## What went well
- OpenAPI-driven API cases mapped cleanly to register → login → cart → product → COD invoice.
- Playwright HTML + JSON reporters provided clear execution evidence.
- AI accelerated first-draft cases, page objects, and failure analysis.

## Issues found during automation (and fixes)

| Issue | Fix |
|-------|-----|
| Password rejected as breached (`Welcome01!`) | Unique timestamped strong passwords |
| Invoice 422 from address/country mismatch | Netherlands `1101DS` + `/postcode-lookup` city/state/street |
| UI country option label | Use `Netherlands (the)` |
| Login button strict-mode (Google Sign-In) | Click `data-test=login-submit` only |
| Register button has no `register-btn` test id | `getByRole('button', { name: /^Register$/i })` |
| Proceed-3 blocked by overlay / disabled billing | Lookup-aligned fill + `force: true` click; retry fill |
| Success assertion matched hidden “My invoices” | Assert visible “Payment was successful” text |
| Cart remove control lacks accessible name | Click last cell remove icon in cart row |

## AI-assisted QA learnings
- Treat AI output as a draft: always validate against live UI/API behavior.
- Prompt refinement loops (especially on failures) were more valuable than one-shot generation.
- Documenting prompts is itself an assessment artifact — capture goal, prompt, outcome, decision.

## Gaps / follow-ups
- Optional: multi-browser UI matrix; Postman collection export; CI workflow.
- Manual execution log sheet can be filled per assessor run using the template in the manual suite.
- API JSON reporter currently shares config path with UI when both run — prefer project-specific reporters in CI if separating artifacts.

## Review verdict
Deliverables 1–10 are organized in-repo. Core Smoke and Regression flows for UI and API are automated and evidenced with passing runs (API 37, UI 22).
