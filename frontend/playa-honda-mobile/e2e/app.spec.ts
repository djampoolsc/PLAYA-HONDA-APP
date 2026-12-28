import { expect, test } from '@playwright/test';

test('redirects the root url to the login screen', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('ion-content')).toContainText('Iniciar sesión');
});
