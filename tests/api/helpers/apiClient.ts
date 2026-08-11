import { APIRequestContext, expect } from '@playwright/test';
import {
  Address,
  RegisterPayload,
  billingFromAddress,
  buildRegisterPayload,
} from './testData';

export type AuthSession = {
  user: RegisterPayload;
  userId: string;
  accessToken: string;
};

export async function registerUser(
  request: APIRequestContext,
  overrides: Partial<RegisterPayload> = {},
) {
  const payload = buildRegisterPayload(overrides);
  const response = await request.post('/users/register', { data: payload });
  return { response, payload };
}

export async function loginUser(
  request: APIRequestContext,
  email: string,
  password: string,
) {
  return request.post('/users/login', {
    data: { email, password },
  });
}

export async function createAuthenticatedSession(
  request: APIRequestContext,
): Promise<AuthSession> {
  const { response: registerResponse, payload } = await registerUser(request);
  expect(
    registerResponse.status(),
    await registerResponse.text(),
  ).toBe(201);
  const registered = await registerResponse.json();

  const loginResponse = await loginUser(
    request,
    payload.email,
    payload.password,
  );
  expect(loginResponse.status(), await loginResponse.text()).toBe(200);
  const tokenBody = await loginResponse.json();
  expect(tokenBody.access_token).toBeTruthy();

  return {
    user: payload,
    userId: registered.id,
    accessToken: tokenBody.access_token as string,
  };
}

export function authHeaders(accessToken: string) {
  return {
    Authorization: `Bearer ${accessToken}`,
  };
}

export async function createCart(request: APIRequestContext) {
  const response = await request.post('/carts');
  return response;
}

export async function getFirstProduct(request: APIRequestContext) {
  const response = await request.get('/products');
  expect(response.status(), await response.text()).toBe(200);
  const body = await response.json();
  const products = body.data ?? body;
  expect(Array.isArray(products)).toBeTruthy();
  expect(products.length).toBeGreaterThan(0);
  const inStock = products.find(
    (p: { stock?: number; in_stock?: boolean }) =>
      (typeof p.stock === 'number' && p.stock > 0) || p.in_stock === true,
  );
  return inStock ?? products[0];
}

export async function addProductToCart(
  request: APIRequestContext,
  cartId: string,
  productId: string,
  quantity = 1,
) {
  return request.post(`/carts/${cartId}`, {
    data: { product_id: productId, quantity },
  });
}

export async function resolveBillingAddress(
  request: APIRequestContext,
  fallback: Address,
): Promise<Address> {
  const lookup = await request.get('/postcode-lookup', {
    params: {
      country: fallback.country,
      postcode: fallback.postal_code,
      house_number: fallback.house_number ?? '1',
    },
  });

  if (lookup.status() !== 200) {
    return fallback;
  }

  const body = await lookup.json();
  return {
    street: body.street || fallback.street,
    house_number: String(body.house_number ?? fallback.house_number ?? '1'),
    city: body.city || fallback.city,
    state: body.state || fallback.state,
    country: fallback.country,
    postal_code: body.postcode || fallback.postal_code,
  };
}

export async function createCodInvoice(
  request: APIRequestContext,
  accessToken: string,
  cartId: string,
  address: Address,
) {
  const billingAddress = await resolveBillingAddress(request, address);
  return request.post('/invoices', {
    headers: authHeaders(accessToken),
    data: {
      ...billingFromAddress(billingAddress),
      cart_id: cartId,
      payment_method: 'cash-on-delivery',
      payment_details: {},
    },
  });
}
