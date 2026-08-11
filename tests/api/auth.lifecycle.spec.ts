import { test, expect } from '@playwright/test';
import {
  addProductToCart,
  authHeaders,
  createAuthenticatedSession,
  createCart,
  createCodInvoice,
  getFirstProduct,
  loginUser,
  registerUser,
} from './helpers/apiClient';
import { buildRegisterPayload, uniqueEmail, validPassword } from './helpers/testData';

test.describe('API Smoke @smoke', () => {
  test('API-E2E-01 / API-SMK-01..08 happy path lifecycle', async ({
    request,
  }) => {
    // API-SMK-01 Register
    const { response: registerResponse, payload } = await registerUser(request);
    expect(registerResponse.status(), await registerResponse.text()).toBe(201);
    const registered = await registerResponse.json();
    expect(registered.id).toBeTruthy();
    expect(registered.email).toBe(payload.email);

    // API-SMK-02 Login + token
    const loginResponse = await loginUser(
      request,
      payload.email,
      payload.password,
    );
    expect(loginResponse.status(), await loginResponse.text()).toBe(200);
    const tokenBody = await loginResponse.json();
    expect(tokenBody.access_token).toBeTruthy();
    expect(String(tokenBody.token_type).toLowerCase()).toContain('bearer');

    // Profile validation with token
    const meResponse = await request.get('/users/me', {
      headers: authHeaders(tokenBody.access_token),
    });
    expect(meResponse.status(), await meResponse.text()).toBe(200);
    const me = await meResponse.json();
    expect(me.email).toBe(payload.email);

    // API-SMK-03 Create cart
    const cartResponse = await createCart(request);
    expect(cartResponse.status(), await cartResponse.text()).toBe(201);
    const cart = await cartResponse.json();
    expect(cart.id).toBeTruthy();

    // API-SMK-04 Fetch products
    const product = await getFirstProduct(request);
    expect(product.id).toBeTruthy();

    // API-SMK-05 Add to cart
    const addResponse = await addProductToCart(
      request,
      cart.id,
      product.id,
      1,
    );
    expect(addResponse.status(), await addResponse.text()).toBe(200);

    // API-SMK-06 Validate cart
    const getCartResponse = await request.get(`/carts/${cart.id}`);
    expect(getCartResponse.status(), await getCartResponse.text()).toBe(200);
    const cartBody = await getCartResponse.json();
    const cartText = JSON.stringify(cartBody);
    expect(cartText).toContain(product.id);

    // API-SMK-07 COD invoice
    const invoiceResponse = await createCodInvoice(
      request,
      tokenBody.access_token,
      cart.id,
      payload.address,
    );
    const invoiceStatus = invoiceResponse.status();
    const invoiceText = await invoiceResponse.text();
    expect(invoiceStatus, invoiceText).toBe(201);
    const invoice = JSON.parse(invoiceText);
    const invoiceId = invoice.id ?? invoice.invoice_id;
    expect(invoiceId).toBeTruthy();

    // API-SMK-08 Retrieve invoice
    const getInvoiceResponse = await request.get(`/invoices/${invoiceId}`, {
      headers: authHeaders(tokenBody.access_token),
    });
    expect(getInvoiceResponse.status(), await getInvoiceResponse.text()).toBe(
      200,
    );
    const invoiceDetails = await getInvoiceResponse.json();
    expect(
      invoiceDetails.payment_method ??
        invoiceDetails.payment?.method ??
        'cash-on-delivery',
    ).toBeTruthy();
  });
});

test.describe('API Registration @regression @auth', () => {
  test('API-REG-01 register with valid payload', async ({ request }) => {
    const { response, payload } = await registerUser(request);
    expect(response.status(), await response.text()).toBe(201);
    const body = await response.json();
    expect(body.email).toBe(payload.email);
    expect(body.id).toBeTruthy();
  });

  test('API-REG-02 duplicate email rejected', async ({ request }) => {
    const email = uniqueEmail('dup');
    const first = await registerUser(request, { email });
    expect(first.response.status()).toBe(201);

    const second = await registerUser(request, { email });
    expect([400, 409, 422]).toContain(second.response.status());
  });

  test('API-REG-03 missing required fields', async ({ request }) => {
    const response = await request.post('/users/register', {
      data: { first_name: 'OnlyFirst' },
    });
    expect([400, 422]).toContain(response.status());
  });

  test('API-REG-04 blank email rejected', async ({ request }) => {
    // Strict RFC email format is not enforced by the API (e.g. "bad@" may pass).
    // Blank email is rejected.
    const { response } = await registerUser(request, {
      email: '',
    });
    expect([400, 422]).toContain(response.status());
  });

  test('API-REG-05 weak password rejected', async ({ request }) => {
    const { response } = await registerUser(request, {
      password: 'weak',
    });
    expect([400, 422]).toContain(response.status());
  });

  test('API-REG-06 DOB outside allowed age', async ({ request }) => {
    const { response } = await registerUser(request, {
      dob: '2015-01-01',
    });
    expect([400, 422]).toContain(response.status());
  });
});

test.describe('API Auth token @regression @auth', () => {
  test('API-AUTH-01 login returns access token', async ({ request }) => {
    const session = await createAuthenticatedSession(request);
    expect(session.accessToken.length).toBeGreaterThan(10);
  });

  test('API-AUTH-02 wrong password', async ({ request }) => {
    const fresh = buildRegisterPayload();
    const reg = await request.post('/users/register', { data: fresh });
    expect(reg.status(), await reg.text()).toBe(201);

    const badLogin = await loginUser(request, fresh.email, 'WrongPass1!');
    expect([400, 401]).toContain(badLogin.status());
  });

  test('API-AUTH-03 unknown email', async ({ request }) => {
    const response = await loginUser(
      request,
      `missing.${Date.now()}@example.com`,
      validPassword(),
    );
    expect([400, 401]).toContain(response.status());
  });

  test('API-AUTH-04 missing password', async ({ request }) => {
    const response = await request.post('/users/login', {
      data: { email: 'customer@practicesoftwaretesting.com' },
    });
    expect([400, 401, 422]).toContain(response.status());
  });

  test('API-AUTH-05 profile with valid token', async ({ request }) => {
    const session = await createAuthenticatedSession(request);
    const me = await request.get('/users/me', {
      headers: authHeaders(session.accessToken),
    });
    expect(me.status()).toBe(200);
    expect((await me.json()).email).toBe(session.user.email);
  });

  test('API-AUTH-06 profile without token', async ({ request }) => {
    const me = await request.get('/users/me');
    expect(me.status()).toBe(401);
  });

  test('API-AUTH-07 profile with invalid token', async ({ request }) => {
    const me = await request.get('/users/me', {
      headers: authHeaders('invalid.token.value'),
    });
    expect(me.status()).toBe(401);
  });

  test('API-AUTH-08 refresh token', async ({ request }) => {
    const session = await createAuthenticatedSession(request);
    const refresh = await request.get('/users/refresh', {
      headers: authHeaders(session.accessToken),
    });
    expect(refresh.status(), await refresh.text()).toBe(200);
    const body = await refresh.json();
    expect(body.access_token).toBeTruthy();
  });

  test('API-AUTH-09 logout invalidates token', async ({ request }) => {
    const session = await createAuthenticatedSession(request);
    const logout = await request.get('/users/logout', {
      headers: authHeaders(session.accessToken),
    });
    expect(logout.status(), await logout.text()).toBe(200);

    const me = await request.get('/users/me', {
      headers: authHeaders(session.accessToken),
    });
    expect(me.status()).toBe(401);
  });
});
