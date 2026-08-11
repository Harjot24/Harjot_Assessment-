# Project Info

## Overview

AI-assisted QA delivery project for **Practice Software Testing (Toolshop)**.

- **Goal:** Cover key UI and API user flows with manual cases, Playwright automation (Smoke + Regression/E2E), test data strategy, execution evidence, and full prompt history.
- **Stack:** Playwright Test (TypeScript), Chromium for UI, request API for backend lifecycle.
- **Repo focus:** Assessment deliverables package — planning, suites, evidence, prompts, README.

---

## Environments

| Type | Base URL |
|------|----------|
| UI | https://practicesoftwaretesting.com |
| API | https://api.practicesoftwaretesting.com |

Demo customer (optional login-only paths):  
`customer@practicesoftwaretesting.com` / `welcome01`

---

## UI Scope

**In scope**
- Registration, login, logout, profile validation
- Browse products → add to cart → cart validation
- Checkout with **Cash on Delivery** → payment success / invoice confirmation

**Out of scope (UI)**
- Admin UI, non-COD payment depth, wishlist, heavy filter matrices

---

## API Scope

**In scope**
- `POST /users/register`, `POST /users/login` (token), `GET /users/me`, refresh/logout
- `POST /carts`, add item, get cart, quantity update/remove
- `GET /products` (and by id / search lightly)
- `POST /invoices` with `cash-on-delivery`, `GET /invoices/{id}`, list invoices
- `POST /payment/check` (COD)

**Out of scope (API)**
- Admin-only brand/product CRUD, reports, favorites as primary coverage

---

## Scenario Types

### Positive
- Valid register → login → profile
- Happy path COD purchase (UI and API)
- Valid cart add/validate/invoice retrieve

### Negative
- Duplicate email, missing required fields, weak password
- Wrong password / unknown email / no auth token
- Invalid product/cart IDs; invoice without auth; missing billing fields

### Edge
- DOB outside 18–75
- Empty cart invoice behavior (document live API)
- Quantity 0 / negative on cart
- Country/postcode mismatch; empty cart checkout blocked on UI
- Auth recovery (failed login then successful purchase)

---

## Smoke vs Regression

| Suite | Intent | Coverage |
|-------|--------|----------|
| **Smoke** | Critical path sanity | Register/login (or token), product fetch, cart, COD invoice end-to-end |
| **Regression / E2E** | Broader confidence | Full auth matrix, cart ops, negative/edge, demo-user purchase, recovery journey |

**Tags**
- UI/API: `@smoke`, `@regression`, `@auth`, `@cart`, `@checkout`, `@invoice`, `@product`

---

## Automation Map

| Area | Location |
|------|----------|
| API specs | `tests/api/*.spec.ts` |
| UI specs | `tests/ui/*.spec.ts` |
| Page objects / helpers | `tests/ui/pages`, `tests/*/helpers` |
| Config | `playwright.config.ts` |
| Manual suite | `manual-tests/` |
| Evidence | `evidence/api`, `evidence/ui` |

---

## Execution Summary (Latest)

| Suite | Result |
|-------|--------|
| API | 37 passed |
| UI | 22 passed |

Reports archived under `evidence/`.
