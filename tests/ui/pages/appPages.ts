import { Page, expect, Locator } from '@playwright/test';
import { UiUser } from '../helpers/testData';

async function fillByTestIdOrLabel(
  page: Page,
  testId: string,
  label: string | RegExp,
  value: string,
) {
  const byId = page.getByTestId(testId);
  if (await byId.count()) {
    await byId.fill(value);
    return;
  }
  await page.getByLabel(label).fill(value);
}

export class HomePage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/');
    await expect(
      this.page.getByRole('link', { name: /^Home$/i }).or(this.page.getByTestId('nav-home')),
    ).toBeVisible();
    await expect(
      this.page.getByTestId('product-name').or(this.page.locator('.card-title')).first(),
    ).toBeVisible({ timeout: 30_000 });
  }

  async openSignIn() {
    await this.page.getByRole('link', { name: /sign in/i }).click();
  }

  async openCart() {
    const cart = this.page
      .getByTestId('nav-cart')
      .or(this.page.getByRole('link', { name: /^cart$/i }));
    await cart.first().click();
  }

  async openFirstProduct() {
    const name = this.page.locator('[data-test="product-name"]').first();
    await expect(name).toBeVisible({ timeout: 30_000 });
    const productName = ((await name.textContent()) ?? '').trim();
    await Promise.all([
      this.page.waitForURL(/\/product\//i, { timeout: 30_000 }).catch(() => null),
      name.click(),
    ]);
    await expect(
      this.page
        .getByTestId('add-to-cart')
        .or(this.page.getByRole('button', { name: /add to cart/i })),
    ).toBeVisible({ timeout: 30_000 });
    return productName;
  }
}

export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/auth/login');
  }

  async login(email: string, password: string) {
    await this.page.getByTestId('email').fill('');
    await this.page.getByTestId('email').fill(email);
    await this.page.getByTestId('password').fill('');
    await this.page.getByTestId('password').fill(password);
    await this.page.getByTestId('login-submit').click();
  }
}

export class RegisterPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/auth/register');
    await expect(
      this.page.getByRole('heading', { name: /customer registration/i }),
    ).toBeVisible();
  }

  private countrySelect(): Locator {
    return this.page
      .getByTestId('country')
      .or(this.page.getByLabel(/^country$/i));
  }

  async register(user: UiUser, options: { expectSuccess?: boolean } = {}) {
    const expectSuccess = options.expectSuccess !== false;

    await this.page.getByTestId('first-name').fill(user.firstName);
    await this.page.getByTestId('last-name').fill(user.lastName);
    await this.page.getByTestId('dob').fill(user.dob);
    await this.countrySelect().selectOption({ label: user.country });
    await this.page.getByTestId('postal_code').fill(user.postalCode);
    await this.page
      .getByTestId('house_number')
      .or(this.page.getByLabel(/house number/i))
      .fill(user.houseNumber ?? '1');

    const street = this.page.getByTestId('street');
    try {
      await expect
        .poll(async () => (await street.inputValue()).trim().length, { timeout: 10_000 })
        .toBeGreaterThan(0);
    } catch {
      await street.fill(user.street);
      await this.page.getByTestId('city').fill(user.city);
      await this.page.getByTestId('state').fill(user.state);
    }

    if (!(await this.page.getByTestId('city').inputValue()).trim()) {
      await this.page.getByTestId('city').fill(user.city);
    }
    if (!(await this.page.getByTestId('state').inputValue()).trim()) {
      await this.page.getByTestId('state').fill(user.state);
    }

    await this.page.getByTestId('phone').fill(user.phone);
    await this.page.getByTestId('email').fill(user.email);
    await this.page.getByTestId('password').fill(user.password);
    await this.page.getByRole('button', { name: /^register$/i }).click();

    if (expectSuccess) {
      await expect(this.page).toHaveURL(/auth\/login/i, { timeout: 20_000 });
    }
  }
}

export class AccountPage {
  constructor(private readonly page: Page) {}

  async gotoProfile() {
    await this.page.goto('/account/profile');
  }

  async expectLoggedInAs(namePart: string) {
    await expect(
      this.page.getByRole('button', { name: new RegExp(namePart, 'i') }),
    ).toBeVisible({ timeout: 20_000 });
  }

  async logout() {
    const userMenu = this.page.getByRole('button', { name: /jane doe|harjot/i }).first();
    await userMenu.click();
    const signOut = this.page.getByTestId('nav-sign-out');
    await expect(signOut).toBeVisible({ timeout: 10_000 });
    await signOut.click();
  }
}

export class ProductPage {
  constructor(private readonly page: Page) {}

  async addToCart() {
    const button = this.page
      .getByTestId('add-to-cart')
      .or(this.page.getByRole('button', { name: /add to cart/i }));
    await expect(button).toBeEnabled({ timeout: 15_000 });
    await button.click();
    try {
      await expect(
        this.page.getByText(/product added|added to (your )?cart|in your cart/i).first(),
      ).toBeVisible({ timeout: 10_000 });
    } catch {
      // Some builds only update the cart badge
    }
  }

  productName() {
    return this.page
      .getByTestId('product-name')
      .or(this.page.getByRole('heading'))
      .first();
  }
}

export class CheckoutPage {
  constructor(private readonly page: Page) {}

  async proceedToCheckoutStep1() {
    await this.page
      .getByTestId('proceed-1')
      .or(this.page.getByRole('button', { name: /proceed to checkout/i }))
      .click();
  }

  async proceedToCheckoutStep2() {
    await this.page.getByTestId('proceed-2').click();
  }

  async fillBilling(
    user: Pick<UiUser, 'street' | 'city' | 'state' | 'country' | 'postalCode' | 'houseNumber'>,
  ) {
    const houseNumber = user.houseNumber ?? '1';

    const lookup = await this.page.request.get(
      'https://api.practicesoftwaretesting.com/postcode-lookup',
      {
        params: {
          country: 'Netherlands',
          postcode: user.postalCode,
          house_number: houseNumber,
        },
      },
    );
    const resolved = lookup.ok() ? await lookup.json() : {};
    const streetValue = String(resolved.street || user.street);
    const cityValue = String(resolved.city || user.city);
    const stateValue = String(resolved.state || user.state);

    for (let attempt = 1; attempt <= 2; attempt++) {
      await this.page.getByTestId('country').selectOption({ label: user.country });
      await this.page.getByTestId('postal_code').fill(user.postalCode);
      const house = this.page.getByTestId('house_number').or(this.page.getByLabel(/house number/i));
      await house.fill(houseNumber);
      await this.page.getByTestId('street').fill(streetValue);
      await this.page.getByTestId('city').fill(cityValue);
      await this.page.getByTestId('state').fill(stateValue);
      await this.page.getByTestId('state').blur();

      const enabled = await this.page
        .getByTestId('proceed-3')
        .isEnabled()
        .catch(() => false);
      if (enabled) return;

      await this.page.waitForTimeout(1000);
    }

    await expect(this.page.getByTestId('proceed-3')).toBeEnabled({ timeout: 10_000 });
  }

  async proceedToPayment() {
    const proceed = this.page.getByTestId('proceed-3');
    await expect(proceed).toBeEnabled({ timeout: 20_000 });
    // Address lookup toasts / floating helpers can intercept the first click
    await proceed.click({ force: true });
  }

  async selectCashOnDelivery() {
    const payment = this.page.getByTestId('payment-method');
    await expect(payment).toBeVisible();
    const options = await payment.locator('option').allTextContents();
    const cod =
      options.find((o) => /cash on delivery/i.test(o)) ??
      options.find((o) => /cash-on-delivery/i.test(o));
    if (cod) {
      await payment.selectOption({ label: cod.trim() });
    } else {
      await payment.selectOption({ value: 'cash-on-delivery' });
    }
  }

  async confirmOrder() {
    await this.page.getByTestId('finish').click();
  }

  successMessage() {
    return this.page
      .getByTestId('payment-success-message')
      .or(this.page.locator('.alert-success'))
      .or(this.page.getByText(/payment was successful|thanks for your order|your order has been/i));
  }
}
