import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('eigenracer-settings', JSON.stringify({ tutorialSeen: true }));
  });
});

test('countdown shows grid and lit canvas', async ({ page }) => {
  await page.goto('/?seed=DEADBEEF');
  await page.getByRole('button', { name: /^quick race$/i }).click();
  await page.waitForSelector('.race-canvas', { timeout: 15_000 });
  await expect(page.locator('.countdown')).toBeVisible();

  const duringCountdown = await page.evaluate(() => {
    const canvas = document.querySelector('.race-canvas') as HTMLCanvasElement | null;
    if (!canvas || canvas.width < 100) return false;
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (!gl) return false;
    const buf = new Uint8Array(4);
    gl.readPixels(
      Math.floor(canvas.width / 2),
      Math.floor(canvas.height / 2),
      1,
      1,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      buf,
    );
    return buf[0]! + buf[1]! + buf[2]! > 30;
  });

  expect(duringCountdown).toBe(true);
  await expect(page.locator('.lb-row')).toHaveCount(5);
});
