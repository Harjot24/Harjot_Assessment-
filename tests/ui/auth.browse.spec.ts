import { test, expect } from '@playwright/test';
import { DEMO_CUSTOMER, buildUiUser } from './helpers/testData';
import {
  AccountPage,
  HomePage,
  LoginPage,
  RegisterPage,
} from './pages/appPages';

test.describe('UI Registration @regression @auth', () => {
  test('UI-REG-01 register with valid unique data', async ({ page }) => {
    const user = buildUiUser();
    const register = new RegisterPage(page);
    await register.goto();
    await register.register(user);

    // App usually redirects to login after successful registration
    await expect(page).toHaveURL(/auth\/login/i, { timeout: 20_000 });
  });

  test('UI-REG-02 duplicate email blocked', async ({ page }) => {
    const user = buildUiUser();
    const register = new RegisterPage(page);

    await register.goto();
    await register.register(user);
    await expect(page).toHaveURL(/auth\/login/i, { timeout: 20_000 });

    await register.goto();
    await register.register(user, { expectSuccess: false });
    await expect(
      page.getByText(/already|exist|taken|duplicate|error/i).first(),
    ).toBeVisible({ timeout: 15_000 });
  });

  test('UI-REG-03 required field validation', async ({ page }) => {
    await page.goto('/auth/register');
    await page.getByRole('button', { name: /^register$/i }).click();
    await expect(page.getByText(/required|is required|mandatory/i).first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test('UI-REG-05 weak password rejected', async ({ page }) => {
    const user = buildUiUser({ password: 'weak' });
    const register = new RegisterPage(page);
    await register.goto();
    await register.register(user, { expectSuccess: false });
    await expect(
      page.getByText(/password|invalid|must|complex|character/i).first(),
    ).toBeVisible({ timeout: 10_000 });
  });
});

test.describe('UI Login @regression @auth', () => {
  test('UI-AUTH-01 login with valid demo credentials', async ({ page }) => {
    const login = new LoginPage(page);
    const account = new AccountPage(page);
    await login.goto();
    await login.login(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
    await account.expectLoggedInAs(DEMO_CUSTOMER.displayName.split(' ')[0]);
  });

  test('UI-AUTH-02 wrong password', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(DEMO_CUSTOMER.email, 'WrongPass1!');
    await expect(
      page.getByText(/invalid|incorrect|unauthorized|failed|error/i).first(),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('nav-sign-in')).toBeVisible();
  });

  test('UI-AUTH-03 unknown email', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(`missing.${Date.now()}@example.com`, 'SomePass1!');
    await expect(
      page.getByText(/invalid|incorrect|unauthorized|failed|error|not found/i).first(),
    ).toBeVisible({ timeout: 15_000 });
  });

  test('UI-AUTH-04 empty credentials', async ({ page }) => {
    await page.goto('/auth/login');
    await page.getByTestId('login-submit').click();
    await expect(page.getByText(/required|is required/i).first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test('UI-AUTH-05 logout', async ({ page }) => {
    const login = new LoginPage(page);
    const account = new AccountPage(page);
    await login.goto();
    await login.login(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password);
    await account.expectLoggedInAs(DEMO_CUSTOMER.displayName.split(' ')[0]);
    await account.logout();
    await expect(page.getByTestId('nav-sign-in')).toBeVisible({
      timeout: 15_000,
    });
  });

  test('UI-AUTH-06 protected profile without login', async ({ page }) => {
    await page.goto('/account/profile');
    await expect(page).toHaveURL(/auth\/login|account/i, { timeout: 15_000 });
    // Either redirected to login or sign-in is required
    const onLogin = /auth\/login/i.test(page.url());
    if (onLogin) {
      await expect(page.getByTestId('login-submit')).toBeVisible();
    } else {
      await expect(page.getByTestId('nav-sign-in')).toBeVisible();
    }
  });
});

test.describe('UI Profile @regression @auth', () => {
  test('UI-PRF-01 profile shows logged-in identity', async ({ page }) => {
    const user = buildUiUser();
    const register = new RegisterPage(page);
    const login = new LoginPage(page);
    const account = new AccountPage(page);

    await register.goto();
    await register.register(user);
    await login.login(user.email, user.password);
    await account.expectLoggedInAs(user.firstName);
    await account.gotoProfile();
    await expect(page.getByTestId('email')).toHaveValue(user.email);
    await expect(page.getByTestId('first-name')).toHaveValue(user.firstName);
  });
});

test.describe('UI Browse @regression', () => {
  test('UI-PRD-01 home lists products', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await expect(page.getByTestId('product-name').first()).toBeVisible();
  });

  test('UI-PRD-02 open product detail', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    const productName = await home.openFirstProduct();
    await expect(
      page.getByTestId('product-name').or(page.getByRole('heading', { name: productName })),
    ).toContainText(productName);
    await expect(
      page.getByTestId('add-to-cart').or(page.getByRole('button', { name: /add to cart/i })),
    ).toBeVisible();
  });
});
