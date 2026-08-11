import { test, expect } from '@playwright/test';
import { buildUiUser } from './helpers/testData';
import {
  AccountPage,
  CheckoutPage,
  HomePage,
  LoginPage,
  ProductPage,
  RegisterPage,
} from './pages/appPages';

test.describe('UI Smoke E2E @smoke', () => {
  test('UI-E2E-01 / UI-SMK-01..07 register → login → profile → COD purchase → invoice', async ({
    page,
  }) => {
    const user = buildUiUser();
    const home = new HomePage(page);
    const register = new RegisterPage(page);
    const login = new LoginPage(page);
    const account = new AccountPage(page);
    const product = new ProductPage(page);
    const checkout = new CheckoutPage(page);

    // UI-SMK-01 Register
    await register.goto();
    await register.register(user);
    await expect(page).toHaveURL(/login|account|\/$/i, { timeout: 20_000 });

    // UI-SMK-02 Login (if not auto-logged-in)
    if (await page.getByTestId('nav-sign-in').isVisible().catch(() => false)) {
      await login.goto();
      await login.login(user.email, user.password);
    }

    // UI-SMK-03 Profile / authenticated nav
    await account.expectLoggedInAs(user.firstName);
    await account.gotoProfile();
    await expect(page.getByTestId('email')).toHaveValue(user.email);

    // UI-SMK-04 Browse product
    await home.goto();
    const productName = await home.openFirstProduct();
    await expect(product.productName()).toContainText(/.+/);

    // UI-SMK-05 Add to cart
    await product.addToCart();
    await home.openCart();
    await expect(page.getByText(productName).first()).toBeVisible({
      timeout: 15_000,
    });

    // UI-SMK-06 Checkout COD
    await checkout.proceedToCheckoutStep1();
    // Already logged in — step 2 proceeds past sign-in
    if (await page.getByTestId('proceed-2').isVisible().catch(() => false)) {
      await checkout.proceedToCheckoutStep2();
    }
    await checkout.fillBilling(user);
    await checkout.proceedToPayment();
    await checkout.selectCashOnDelivery();
    await checkout.confirmOrder();

    // UI-SMK-07 Invoice / success
    await expect(checkout.successMessage().first()).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText(/payment was successful/i)).toBeVisible();
  });
});
