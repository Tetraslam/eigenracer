import { expect, test } from '@playwright/test';

test('quick race renders visible 3D scene with racers', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('eigenracer-settings', JSON.stringify({ tutorialSeen: true }));
  });
  await page.goto('/?seed=DEADBEEF');
  await page.getByRole('button', { name: /^quick race$/i }).click();
  await page.waitForSelector('.race-canvas', { timeout: 15_000 });

  await expect(page.locator('.countdown')).toBeVisible({ timeout: 5_000 });
  const gridRacers = page.locator('.lb-row');
  await expect(gridRacers).toHaveCount(5, { timeout: 5_000 });

  // Countdown then racing — camera should frame the track
  await page.waitForTimeout(4500);
  await expect(page.locator('.race-stats')).toBeVisible();

  const lit = await page.evaluate(() => {
    const canvas = document.querySelector('.race-canvas') as HTMLCanvasElement | null;
    if (!canvas || canvas.width < 100) return { ok: false, reason: 'canvas too small' };

    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (!gl) return { ok: false, reason: 'no webgl' };

    const pixels = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

    let bright = 0;
    let sum = 0;
    const step = 16;
    for (let i = 0; i < pixels.length; i += 4 * step) {
      const r = pixels[i]!;
      const g = pixels[i + 1]!;
      const b = pixels[i + 2]!;
      sum += r + g + b;
      if (r + g + b > 40) bright++;
    }
    const samples = pixels.length / (4 * step);
    const avg = sum / (samples * 3);
    return { ok: bright > samples * 0.02 && avg > 8, avg, bright, samples };
  });

  expect(lit.ok, JSON.stringify(lit)).toBe(true);
});
