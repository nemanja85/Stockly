import { expect, test as setup } from '@playwright/test';

const authFile = 'e2e/.auth/user.json';
const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

if (!email || !password) {
  throw new Error('E2E_EMAIL and E2E_PASSWORD must be set');
}

setup('authenticate', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill(email);
  await page.getByLabel(/^Password/).fill(password);

  const loginResponse = page.waitForResponse(
    (response) => response.request().method() === 'POST' && response.url().endsWith('/api/auth/login'),
  );
  await page.getByRole('button', { name: 'Log in' }).click();
  const response = await loginResponse;

  expect(
    response.status(),
    'Could not log in with E2E_EMAIL and E2E_PASSWORD. Run `npm run db:seed` to create the e2e account.',
  ).toBe(200);

  const { data } = (await response.json()) as { data: { user: { role: string } } };
  expect(
    data.user.role,
    'The e2e account must be an admin to create and delete products. Run `npm run db:seed` to make it one.',
  ).toBe('ADMIN');

  await expect(page).toHaveURL(/\/$|dashboard/);
  await page.context().storageState({ path: authFile });
});
