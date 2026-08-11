import { test, expect } from '@playwright/test';
import { DEMO_CUSTOMER, buildUiUser } from './helpers/testData';
import {
  AccountPage,
  CheckoutPage,
  HomePage,
  LoginPage,
  ProductPage,
  RegisterPage,
} from './pages/appPages';

async function loginAsDemo(page: import('@playwright/test').Page) {
  const login = new LoginPage(page);
  const account = new AccountPage(page);
  await login.goto();
  await login.login(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
  await account.expectLoggedInAs(DEMO_CUSTOMER.displayName.split(' ')[0]);
}

test.describe('UI Cart @regression @cart', () => {
  test('UI-CRT-01 add single item to cart', async ({ page }) => {
    const home = new HomePage(page);
    const product = new ProductPage(page);
    await home.goto();
    const name = await home.openFirstProduct();
    await product.addToCart();
    await home.openCart();
    await expect(page.getByText(name).first()).toBeVisible();
  });

  test('UI-CRT-03 remove item from cart', async ({ page }) => {
    const home = new HomePage(page);
    const product = new ProductPage(page);
    await home.goto();
    const name = await home.openFirstProduct();
    await product.addToCart();
    await home.openCart();
    await expect(page.getByText(name).first()).toBeVisible();

    // Last cart-row cell is the remove control (icon without accessible name)
    const row = page.locator('table tbody tr').filter({ hasText: name }).first();
    await row.locator('td').last().locator('[cursor=pointer], a, button, .btn, svg, i').first().click({ force: true }).catch(async () => {
      await row.locator('td').last().click({ force: true });
    });

    await expect(page.getByText(name).first()).toHaveCount(0, { timeout: 15_000 });
  });

  test('UI-CRT-04 cart persists after navigation', async ({ page }) => {
    const home = new HomePage(page);
    const product = new ProductPage(page);
    await home.goto();
    const name = await home.openFirstProduct();
    await product.addToCart();
    await home.goto();
    await home.openCart();
    await expect(page.getByText(name).first()).toBeVisible();
  });
});

test.describe('UI Checkout COD @regression @checkout', () => {
  test('UI-CHK-01/02 existing user COD checkout and confirmation', async ({
    page,
  }) => {
    await loginAsDemo(page);
    const home = new HomePage(page);
    const product = new ProductPage(page);
    const checkout = new CheckoutPage(page);
    const user = buildUiUser();

    await home.goto();
    await home.openFirstProduct();
    await product.addToCart();
    await home.openCart();

    await checkout.proceedToCheckoutStep1();
    if (await page.getByTestId('proceed-2').isVisible().catch(() => false)) {
      await checkout.proceedToCheckoutStep2();
    }
    await checkout.fillBilling(user);
    await checkout.proceedToPayment();
    await checkout.selectCashOnDelivery();
    await checkout.confirmOrder();

    await expect(checkout.successMessage().first()).toBeVisible({
      timeout: 30_000,
    });
  });

  test('UI-CHK-03 checkout requires login', async ({ page }) => {
    const home = new HomePage(page);
    const product = new ProductPage(page);
    const checkout = new CheckoutPage(page);

    await home.goto();
    await home.openFirstProduct();
    await product.addToCart();
    await home.openCart();
    await checkout.proceedToCheckoutStep1();

    // Should show login form or require sign-in before continuing
    await expect(
      page
        .getByTestId('email')
        .or(page.getByTestId('login-submit'))
        .or(page.getByText(/sign in|log in|login/i))
        .first(),
    ).toBeVisible({ timeout: 15_000 });
  });

  test('UI-CHK-04 missing billing fields block order', async ({ page }) => {
    await loginAsDemo(page);
    const home = new HomePage(page);
    const product = new ProductPage(page);
    const checkout = new CheckoutPage(page);

    await home.goto();
    await home.openFirstProduct();
    await product.addToCart();
    await home.openCart();
    await checkout.proceedToCheckoutStep1();
    if (await page.getByTestId('proceed-2').isVisible().catch(() => false)) {
      await checkout.proceedToCheckoutStep2();
    }

    // Clear text billing fields if prefilled (skip selects)
    for (const id of ['street', 'city', 'state', 'postal_code']) {
      const field = page.getByTestId(id);
      if (await field.isVisible().catch(() => false)) {
        const tag = await field.evaluate((el) => el.tagName.toLowerCase());
        if (tag !== 'select') {
          await field.fill('');
        }
      }
    }

    await expect(page.getByTestId('proceed-3')).toBeDisabled({ timeout: 10_000 });
  });

  test('UI-E2E-02 demo user purchase COD', async ({ page }) => {
    await loginAsDemo(page);
    const home = new HomePage(page);
    const product = new ProductPage(page);
    const checkout = new CheckoutPage(page);
    const user = buildUiUser();

    await home.goto();
    const name = await home.openFirstProduct();
    await product.addToCart();
    await home.openCart();
    await expect(page.getByText(name).first()).toBeVisible();

    await checkout.proceedToCheckoutStep1();
    if (await page.getByTestId('proceed-2').isVisible().catch(() => false)) {
      await checkout.proceedToCheckoutStep2();
    }
    await checkout.fillBilling(user);
    await checkout.proceedToPayment();
    await checkout.selectCashOnDelivery();
    await checkout.confirmOrder();
    await expect(checkout.successMessage().first()).toBeVisible({
      timeout: 30_000,
    });
  });
});

test.describe('UI Auth recovery journey @regression', () => {
  test('UI-E2E-03 bad login then recover and buy', async ({ page }) => {
    const login = new LoginPage(page);
    const account = new AccountPage(page);
    const home = new HomePage(page);
    const product = new ProductPage(page);
    const checkout = new CheckoutPage(page);
    const user = buildUiUser();

    await login.goto();
    await login.login(DEMO_CUSTOMER.email, 'WrongPass1!');
    await expect(
      page.getByText(/invalid|incorrect|unauthorized|failed|error/i).first(),
    ).toBeVisible();

    // Recover with a clean login page load
    await login.goto();
    await login.login(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
    await account.expectLoggedInAs(DEMO_CUSTOMER.displayName.split(' ')[0]);

    await home.goto();
    await home.openFirstProduct();
    await product.addToCart();
    await home.openCart();
    await checkout.proceedToCheckoutStep1();
    if (await page.getByTestId('proceed-2').isVisible().catch(() => false)) {
      await checkout.proceedToCheckoutStep2();
    }
    await checkout.fillBilling(user);
    await checkout.proceedToPayment();
    await checkout.selectCashOnDelivery();
    await checkout.confirmOrder();
    await expect(checkout.successMessage().first()).toBeVisible({
      timeout: 30_000,
    });
  });
});
