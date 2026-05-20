import { test, expect } from '@playwright/test';

test.describe('Procgen visual harness', () => {
  test('renders procedural world preview', async ({ page }) => {
    await page.goto('/?harness=procgen');
    await expect(page.getByTestId('procgen-harness')).toBeVisible();
    await page.waitForTimeout(2000);
    await expect(page).toHaveScreenshot('procgen-world.png', { maxDiffPixelRatio: 0.1 });
    await page.click('text=Next World');
    await page.waitForTimeout(1500);
    await expect(page).toHaveScreenshot('procgen-world-2.png', { maxDiffPixelRatio: 0.1 });
  });
});
