# Manual / Functional Test Suite

**AUT:** https://practicesoftwaretesting.com/  
**API reference:** https://api.practicesoftwaretesting.com/api/documentation  
**Priority:** P0 = Smoke-critical, P1 = Regression

---

## Auth & Profile

| ID | Title | Type | Priority | Steps | Expected |
|----|--------|------|----------|-------|----------|
| MT-AUTH-01 | Register with valid unique data | Positive | P0 | Open Register → fill all required fields (strong password, DOB 18–75, NL address) → Register | Redirect to login / success; can log in |
| MT-AUTH-02 | Login with valid credentials | Positive | P0 | Login with registered or demo user | Nav shows user name; Sign in hidden |
| MT-AUTH-03 | Validate profile after login | Positive | P0 | Open Account → Profile | Email/name match account |
| MT-AUTH-04 | Duplicate email registration | Negative | P1 | Register twice with same email | Error; second account not created |
| MT-AUTH-05 | Weak password rejected | Negative | P1 | Register with password `weak` | Validation / error shown |
| MT-AUTH-06 | Wrong password login | Negative | P1 | Login with valid email, wrong password | Error; remain logged out |
| MT-AUTH-07 | Logout | Positive | P1 | Login → Sign out | Sign in visible again |
| MT-AUTH-08 | Profile without login | Negative | P1 | Open `/account/profile` logged out | Redirect to login or access denied |

---

## Browse & Cart

| ID | Title | Type | Priority | Steps | Expected |
|----|--------|------|----------|-------|----------|
| MT-PRD-01 | Home lists products | Positive | P0 | Open home | ≥1 product visible |
| MT-PRD-02 | Open product detail | Positive | P0 | Click a product | Detail with name, price, Add to cart |
| MT-CRT-01 | Add item to cart | Positive | P0 | Add to cart → open cart | Line item present qty ≥ 1 |
| MT-CRT-02 | Remove item from cart | Positive | P1 | Add item → remove via cart row control | Item removed / cart empty |
| MT-CRT-03 | Cart persists after navigation | Positive | P1 | Add item → Home → Cart | Item still present |

---

## Checkout COD & Invoice

| ID | Title | Type | Priority | Steps | Expected |
|----|--------|------|----------|-------|----------|
| MT-CHK-01 | Complete COD checkout | Positive | P0 | Login → add product → checkout → billing (valid NL postcode) → Cash on Delivery → Confirm | “Payment was successful” (or equivalent) |
| MT-CHK-02 | Checkout requires login | Negative | P1 | Add to cart logged out → proceed | Login step required |
| MT-CHK-03 | Missing billing blocks proceed | Negative | P1 | Login → cart → billing step with empty required fields | Proceed disabled / validation errors |
| MT-E2E-01 | New user full purchase | Positive | P0 | Register → login → profile → browse → cart → COD → success | End-to-end success |
| MT-E2E-02 | Demo user purchase | Positive | P1 | Login as demo → COD purchase | Success for Jane Doe session |

---

## API Manual Checks (optional via Swagger)

| ID | Title | Type | Priority | Endpoint flow | Expected |
|----|--------|------|----------|---------------|----------|
| MT-API-01 | Auth + token | Positive | P0 | Register → Login | 201 then 200 with `access_token` |
| MT-API-02 | Cart + product + COD invoice | Positive | P0 | Cart → products → add → invoice COD → get invoice | 201/200 chain; invoice retrievable |
| MT-API-03 | Invoice without token | Negative | P1 | POST `/invoices` no auth | 401 |

---

## Execution Log Template

| Case ID | Tester | Date | Result (Pass/Fail) | Notes / Evidence |
|---------|--------|------|--------------------|------------------|
| MT-E2E-01 | | | | |
| MT-CHK-01 | | | | |

Automated equivalents cover the same flows under `tests/ui` and `tests/api` with HTML reports in `evidence/`.
