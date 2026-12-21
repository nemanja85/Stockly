import { describe, expect, it } from 'vitest';

import { getSafeRedirect } from '../redirect';

describe('getSafeRedirect', () => {
  it.each(['/settings', '/confirm-email?token=abc-_1', '/products/1#stock'])('keeps the app path %s', (path) => {
    expect(getSafeRedirect(path)).toBe(path);
  });

  it.each([
    undefined,
    '',
    'settings',
    'https://evil.test',
    '//evil.test',
    '/\\evil.test',
    '/\t/evil.test',
    'javascript:alert(1)',
  ])('falls back to the dashboard for %j', (value) => {
    expect(getSafeRedirect(value)).toBe('/');
  });
});
