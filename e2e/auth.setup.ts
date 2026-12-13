import { expect, test as setup } from 'playwright/test';

const authFile = 'e2e/.auth/user.json'
const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

if (!email || !password) {
  throw new Error('E2E_EMAIL and E2E_PASSWORD must be set');
}

setup('authenticate', async({page}) =>{
    await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page).toHaveURL(/\/$|dashboard/);
  await page.context().storageState({path: authFile});
});
