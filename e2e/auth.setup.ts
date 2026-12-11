import { expect, test as setup } from 'playwright/test';

const authFile = 'e2e/.auth/user.json'

setup('authenticate', async({page}) =>{
    await page.goto('/login');
  await page.getByLabel('Email').fill(process.env.E2E_EMAIL);
  await page.getByLabel('Password').fill(process.env.E2E_PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page).toHaveURL(/\/$|dashboard/);
  await page.context().storageState({path: authFile});
});
