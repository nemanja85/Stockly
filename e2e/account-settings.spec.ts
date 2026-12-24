import { test as base, expect } from '@playwright/test';

import {
  apiUrl,
  closeDatabase,
  createAccount,
  deleteAccount,
  issueEmailChangeToken,
  logIn,
  uniqueEmail,
  type TestAccount,
} from './accounts';

/** A fresh user, logged in on `page` and deleted when the test ends. Every test gets one. */
const test = base.extend<{ account: TestAccount }>({
  account: [
    async ({ page }, provide) => {
      const account = await createAccount();

      try {
        await logIn(page.request, account.email, account.password);
        await provide(account);
      } finally {
        await deleteAccount(account.id);
      }
    },
    { auto: true },
  ],
});

// Each test logs in as its own account instead of the shared e2e admin.
test.use({ storageState: { cookies: [], origins: [] } });

test.afterAll(closeDatabase);

test.describe('change password', () => {
  test('changes the password and signs out other sessions', async ({ page, browser, account }) => {
    const newPassword = 'Changed-pass-456';

    const otherDevice = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    await logIn(otherDevice.request, account.email, account.password);

    await page.goto('/settings');
    const form = page.getByRole('region', { name: 'Change password' });
    await form.getByLabel('Current password').fill(account.password);
    await form.getByLabel(/^New password/).fill(newPassword);
    await form.getByLabel('Confirm new password').fill(newPassword);
    await form.getByRole('button', { name: 'Change password' }).click();

    await expect(form.getByRole('status')).toContainText('Your password was changed');
    await expect(form.getByLabel('Current password')).toHaveValue('');

    // The other device's session no longer works.
    const otherSession = await otherDevice.request.get(`${apiUrl}/auth/session`);
    expect(otherSession.status()).toBe(401);
    await otherDevice.close();

    // This one got a new cookie and stays signed in.
    await page.reload();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();

    // The new password logs in.
    const newDevice = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    await logIn(newDevice.request, account.email, newPassword);
    await newDevice.close();
  });

  test('rejects a wrong current password', async ({ page }) => {
    await page.goto('/settings');
    const form = page.getByRole('region', { name: 'Change password' });
    await form.getByLabel('Current password').fill('Not-my-password-1');
    await form.getByLabel(/^New password/).fill('Changed-pass-456');
    await form.getByLabel('Confirm new password').fill('Changed-pass-456');
    await form.getByRole('button', { name: 'Change password' }).click();

    await expect(form.getByText('Current password is incorrect.')).toBeVisible();
    await expect(form.getByLabel('Current password')).toBeFocused();
    await expect(form.getByRole('status')).toBeEmpty();
  });
});

test.describe('change email', () => {
  test('sends a link and confirms the new email', async ({ page, browser, account }) => {
    const newEmail = uniqueEmail('new');

    await page.goto('/settings');
    const accountSection = page.getByRole('region', { name: 'Account' });
    await expect(accountSection).toContainText(account.email);

    const form = page.getByRole('region', { name: 'Change email' });
    await form.getByLabel('New email').fill(newEmail);
    await form.getByLabel('Current password').fill(account.password);
    await form.getByRole('button', { name: 'Send confirmation link' }).click();

    await expect(form.getByRole('status')).toContainText(`We sent a confirmation link to ${newEmail}`);
    // Nothing changes until the link is opened.
    await expect(accountSection).toContainText(account.email);

    const token = await issueEmailChangeToken(account.id, newEmail);
    await page.goto(`/confirm-email?token=${encodeURIComponent(token)}`);
    await expect(page.getByText(`Your account email is currently ${account.email}`)).toBeVisible();
    await page.getByRole('button', { name: 'Confirm new email' }).click();

    await expect(page.getByRole('status')).toHaveText(`Your email is now ${newEmail}. Use it the next time you log in.`);
    await page.getByRole('link', { name: 'Back to settings' }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(accountSection).toContainText(newEmail);

    // The new email logs in, and the link can't be used again.
    const newDevice = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    await logIn(newDevice.request, newEmail, account.password);
    await newDevice.close();

    await page.goto(`/confirm-email?token=${encodeURIComponent(token)}`);
    await page.getByRole('button', { name: 'Confirm new email' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to settings' })).toBeVisible();
  });

  test('says when a confirmation link is incomplete', async ({ page }) => {
    await page.goto('/confirm-email');

    await expect(page.getByRole('alert')).toHaveText('This confirmation link is incomplete.');
    await expect(page.getByRole('button', { name: 'Confirm new email' })).toHaveCount(0);
  });
});
