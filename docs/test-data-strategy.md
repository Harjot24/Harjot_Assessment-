# Test Data Strategy

## Goals
- Make runs **idempotent** on a shared public demo environment.
- Satisfy AUT validation (password complexity, age, address/country rules).
- Support AI-assisted generation while keeping human review of rules.

---

## Design Principles

1. **Unique per run** — never reuse registration emails across executions.
2. **No secrets in repo** — only demo/public credentials documented; generated passwords are ephemeral.
3. **Aligned billing** — UI/API checkout uses addresses that pass `AddressMatchesCountry` / postcode lookup.
4. **Prefer in-stock products** — select first available product from live catalog.
5. **AI assists, rules decide** — AI proposes payloads; assertions follow observed API/UI behavior.

---

## Data Categories

| Category | Source | Example |
|----------|--------|---------|
| New user | Generated | `qa.api.{timestamp}.{rand}@example.com` |
| Password | Generated strong, non-breached | `HarjotQa!{timestamp}X9` |
| DOB | Fixed valid adult | `1990-05-15` |
| Billing address | Postcode-aligned NL | Country `Netherlands (the)`, postcode `1101DS`, house `1` |
| Demo user | Seeded public account | `customer@practicesoftwaretesting.com` / `welcome01` |
| Products | Live `GET /products` | First in-stock item id |

---

## Generation Approach

### Deterministic helpers (automation)
Implemented in:
- `tests/api/helpers/testData.ts`
- `tests/ui/helpers/testData.ts`

Functions:
- `uniqueEmail()` / `buildRegisterPayload()` / `buildUiUser()`
- `validPassword()` — unique per call to avoid HIBP-style breach rejection
- `COD_BILLING_ADDRESS` + runtime `/postcode-lookup` resolution for city/state/street

### AI-assisted data creation
AI was used to:
1. Draft realistic registration payloads from OpenAPI `UserRequest` / UI form labels.
2. Discover that common passwords like `Welcome01!` are rejected as breached — refined to unique passwords.
3. Discover country list label `Netherlands (the)` and house-number + postcode auto-fill UX.
4. Propose negative datasets (weak password, under-age DOB, blank email, invalid cart id).

Human review retained:
- Final password pattern
- Exact country option strings
- Acceptance of live-API quirks (e.g. empty-cart invoice may return 201; loose email format)

---

## Environment Constraints

| Constraint | Strategy |
|------------|----------|
| Shared demo DB | Unique emails; don’t delete other users’ data |
| Password breach check | Timestamped unique passwords |
| Address validation | Lookup-driven billing fields |
| Rate / latency | Single worker; generous timeouts |

---

## Data Lifecycle

```
Generate unique user → Register → Login/token → Create cart → Pick product
→ Add to cart → COD invoice → Assert → Leave data (no cleanup required on demo)
```

---

## Manual Test Data Notes
- Manual cases may use the same generation pattern (timestamp emails).
- Demo account is reserved for login-only / purchase-with-existing-user scenarios.
- Do not commit `.env` files with private credentials.
