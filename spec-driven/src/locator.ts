import type { Page } from 'playwright';

const ROLE_RE = /^role=(\w+)(?:\[name=(?:"([^"]*)"|'([^']*)')\])?$/;

/**
 * Resolve a human-readable locator string to a Playwright Locator.
 */
export function resolveLocator(page: Page, expression: string, testIdAttribute = 'data-test') {
  const trimmed = expression.trim();
  if (!trimmed) {
    throw new Error('Locator expression is empty');
  }

  if (trimmed.startsWith('text=')) {
    return page.getByText(trimmed.slice('text='.length), { exact: false });
  }

  const roleMatch = ROLE_RE.exec(trimmed);
  if (roleMatch) {
    const role = roleMatch[1] as Parameters<Page['getByRole']>[0];
    const name = roleMatch[2] ?? roleMatch[3];
    return name ? page.getByRole(role, { name }) : page.getByRole(role);
  }

  if (trimmed.startsWith('testid=')) {
    return page.locator(`[${testIdAttribute}="${trimmed.slice('testid='.length)}"]`);
  }

  if (trimmed.startsWith('css=')) {
    return page.locator(trimmed.slice('css='.length));
  }

  return page.locator(trimmed);
}