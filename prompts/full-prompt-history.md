# Full Prompt History

Log of AI prompts used for assessment design, automation, debugging, and packaging.  
Format: **Goal → Prompt (summary) → Outcome → Decision**

---

## 1. Assessment analysis (no code)

**Goal:** Understand deliverables without writing code.  
**Prompt:** Analyze assessment details for Practice Software Testing UI/API QA delivery; do not write code.  
**Outcome:** Verdict on AI-assisted QA package; mapped 10 deliverables; risks; suggested folder shape.  
**Decision:** Proceed with scope definition next; defer implementation.

---

## 2. Testing scope

**Goal:** Define in/out scope, Smoke vs Regression.  
**Prompt:** Provide the testing scope.  
**Outcome:** UI/API in-scope flows; positive/negative/edge; out-of-scope list; Smoke vs Regression table.  
**Decision:** Lock COD-only checkout; auth+profile+purchase as minimum.

---

## 3. API automation test cases (design)

**Goal:** Produce API cases for automation.  
**Prompt:** Generate API automation test cases.  
**Outcome:** Case IDs API-SMK/REG/AUTH/PRD/CRT/INV/E2E with endpoints, types, expected status families; mapped to assessment lifecycle.  
**Decision:** Implement with Playwright request API.

---

## 4. Execute API suite + HTML report

**Goal:** Implement and run API automation; generate HTML report.  
**Prompt:** Run the above created automated cases and generate HTML report.  
**Outcome:** Scaffolded Playwright API project; 37 cases; initial failures on breached password and billing country rules.  
**Refinement prompts (implicit debugging):**
- Fix password generation to avoid breach list.
- Use postcode-lookup aligned Netherlands billing for COD invoice.
- Align negative expectations to live API quirks (blank email; empty-cart invoice may 201).  
**Decision:** Archive report under `evidence/api/`; 37 passed.

---

## 5. UI automation test cases (design)

**Goal:** Produce UI automation cases.  
**Prompt:** Generate UI automation test cases.  
**Outcome:** UI-SMK/REG/AUTH/PRF/PRD/CRT/CHK/E2E tables; locator notes (`data-test`).  
**Decision:** Implement Playwright Chromium UI project.

---

## 6. Execute UI suite + HTML report

**Goal:** Implement/run UI cases; HTML report.  
**Prompt:** Execute the above UI automation cases and generate HTML report.  
**Outcome:** Initial run failures (country select hang, login strict mode, billing proceed disabled, cart remove). Iterative fixes until **22 passed**.  
**Key debug refinements:**
- Country label `Netherlands (the)`; house number + postcode auto-fill.
- Login via `login-submit` only (avoid Google button).
- Billing via API postcode-lookup + force click on proceed.
- Cart remove via last-column icon.
- Smoke success assert on “Payment was successful”.  
**Decision:** Archive under `evidence/ui/`.

---

## 7. Complete deliverables 1–10 + commit/push

**Goal:** Package all assessment artifacts; commit and push.  
**Prompt:** Make changes per deliverables 1–10; commit and push. Organize docs, manual suite, test data strategy, prompt history, README, evidence, reflection.  
**Outcome:** Created/updated documentation tree; preserved UI/API suites; evidence folders; this prompt history; README.  
**Decision:** Single commit of assessment package; push to `origin`.

---

## Prompt craft notes (meta)
- Start with analysis-only prompts to avoid premature code.
- Separate **design** prompts (cases) from **execution** prompts (implement/run).
- On failures, feed concrete error text (status bodies, Playwright strict-mode messages) back into the next prompt.
- Prefer smallest fix that matches live AUT behavior over forcing idealized expectations.
