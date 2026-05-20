import { test, expect } from '@playwright/test';

test.describe('Eigenracer visual harness', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('eigenracer-settings', JSON.stringify({ tutorialSeen: true }));
    });
  });

  test('menu screen renders', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.title')).toHaveText('EIGENRACER');
    await expect(page.locator('.menu-panel')).toBeVisible();
    await expect(page).toHaveScreenshot('menu.png', { maxDiffPixelRatio: 0.05 });
  });

  test('quick race loads 3d canvas', async ({ page }) => {
    await page.goto('/?seed=DEADBEEF');
    await page.click('text=Quick Race');
    await expect(page.locator('.race-canvas')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(2500);
    await expect(page.locator('.world-info .biome')).toBeVisible();
    await expect(page).toHaveScreenshot('race-hud.png', { maxDiffPixelRatio: 0.08 });
  });
});
