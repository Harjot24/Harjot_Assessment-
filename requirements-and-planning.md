# Requirements and Planning

## Application Under Test (AUT)

| Layer | URL |
|-------|-----|
| UI | https://practicesoftwaretesting.com/ |
| API | https://api.practicesoftwaretesting.com |
| API Docs | https://api.practicesoftwaretesting.com/api/documentation |

**Product:** Practice Software Testing (Toolshop) — a demo e-commerce application used for QA training.

---

## Business / Functional Requirements (In Scope)

### Authentication & Account
1. A new customer can register with required profile fields (name, DOB 18–75, address, phone, email, strong password).
2. A registered customer can log in and receive a session (UI) or access token (API).
3. An authenticated customer can view/validate their profile.
4. Invalid credentials, duplicate email, weak password, and missing required fields are rejected.
5. A customer can log out / invalidate a token (API).

### Catalog & Cart
6. Customers can browse and open product details.
7. Customers can add products to a cart and view cart contents.
8. Cart quantity can be updated or items removed.
9. Invalid product/cart IDs and invalid quantities are rejected (API) or blocked (UI).

### Checkout & Invoice (Cash on Delivery)
10. Authenticated customers can complete checkout using **Cash on Delivery (COD)**.
11. Billing address must satisfy country/postcode validation rules.
12. Successful checkout produces an invoice / payment success confirmation.
13. Customers can retrieve invoice details (API) after creation.
14. Checkout without authentication is blocked for authenticated invoice paths.

---

## Non-Functional Expectations (Light)
- Public demo site: tests must use unique data and tolerate shared-environment constraints.
- Automation must be reproducible via README scripts.
- Evidence (HTML reports, JSON results) retained under `evidence/`.

---

## Out of Scope
- Non-COD payment methods as primary automation scope (card, gift card, BNPL).
- Admin / reporting / PIM features.
- Performance, security penetration, and accessibility audits as primary deliverables.
- Mobile-native apps.

---

## Test Planning Approach

| Phase | Activity |
|-------|----------|
| 1. Discovery | Review UI flows and OpenAPI docs; identify critical paths |
| 2. Requirements | Capture in-scope requirements (this document) |
| 3. Scope design | Define Smoke vs Regression; +/−/edge in `docs/project-info.md` |
| 4. Manual design | Write functional cases for key flows |
| 5. Data strategy | Unique emails, non-breached passwords, postcode-aligned billing |
| 6. Automation | Playwright API + UI suites |
| 7. Execution | Run suites; store HTML/JSON evidence |
| 8. AI process | Log prompts used for design, automation, debugging |
| 9. Reflection | Capture learnings and improvements |

---

## Traceability (Requirements → Suites)

| Requirement area | Manual | UI automation | API automation |
|------------------|--------|---------------|----------------|
| Register / login / profile | MT-AUTH-* | UI-REG/AUTH/PRF, smoke | API-REG/AUTH, smoke |
| Browse / cart | MT-CART-* | UI-PRD/CRT | API-PRD/CRT |
| COD checkout / invoice | MT-CHK-* | UI-CHK, UI-E2E | API-INV, API-E2E |

---

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Shared demo data / resets | Unique timestamped emails per run |
| Breached-password API checks | Generate unique strong passwords |
| AddressMatchesCountry validation | Use `/postcode-lookup` aligned Netherlands `1101DS` billing |
| UI toast/overlay intercepts | Force click / wait strategies on proceed |
| Flaky live environment | Workers=1; retain trace/screenshot/video on failure |
