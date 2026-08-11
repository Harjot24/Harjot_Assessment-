export type UiUser = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  dob: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  houseNumber?: string;
};

export function uniqueEmail(prefix = 'qa.ui'): string {
  return `${prefix}.${Date.now()}.${Math.floor(Math.random() * 10000)}@example.com`;
}

export function validPassword(): string {
  return `HarjotUi!${Date.now()}X9`;
}

/** Address aligned with UI country list + postcode auto-fill */
export function buildUiUser(overrides: Partial<UiUser> = {}): UiUser {
  return {
    firstName: 'Harjot',
    lastName: 'UI',
    email: uniqueEmail(),
    password: validPassword(),
    dob: '1990-05-15',
    phone: '5551234567',
    street: 'Cormier Court',
    city: 'Port Scotstad',
    state: 'Kentucky',
    country: 'Netherlands (the)',
    postalCode: '1101DS',
    houseNumber: '1',
    ...overrides,
  };
}

export const DEMO_CUSTOMER = {
  email: 'customer@practicesoftwaretesting.com',
  password: 'welcome01',
  displayName: 'Jane Doe',
};
