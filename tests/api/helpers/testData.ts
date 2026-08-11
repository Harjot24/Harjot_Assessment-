export type Address = {
  street: string;
  house_number?: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
};

export type RegisterPayload = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  dob: string;
  phone: string;
  address: Address;
};

export function uniqueEmail(prefix = 'qa.api'): string {
  const stamp = Date.now();
  const rand = Math.floor(Math.random() * 10000);
  return `${prefix}.${stamp}.${rand}@example.com`;
}

export function validPassword(): string {
  // Must satisfy complexity and avoid breached-password checks used by the API.
  return `HarjotQa!${Date.now()}X9`;
}

/** Billing address that satisfies AddressMatchesCountry via postcode-lookup. */
export const COD_BILLING_ADDRESS: Address = {
  street: 'Cormier Court',
  house_number: '1',
  city: 'Port Scotstad',
  state: 'Kentucky',
  country: 'Netherlands',
  postal_code: '1101DS',
};

export function buildRegisterPayload(
  overrides: Partial<RegisterPayload> = {},
): RegisterPayload {
  return {
    first_name: 'Harjot',
    last_name: 'QA',
    email: uniqueEmail(),
    password: validPassword(),
    dob: '1990-05-15',
    phone: '5551234567',
    address: {
      ...COD_BILLING_ADDRESS,
      ...(overrides.address ?? {}),
    },
    ...overrides,
    address: {
      ...COD_BILLING_ADDRESS,
      ...(overrides.address ?? {}),
    },
  };
}

export function billingFromAddress(address: Address) {
  return {
    billing_street: address.street,
    billing_city: address.city,
    billing_state: address.state,
    billing_country: address.country,
    billing_postal_code: address.postal_code,
  };
}

export const DEMO_CUSTOMER = {
  email: 'customer@practicesoftwaretesting.com',
  password: 'welcome01',
};
