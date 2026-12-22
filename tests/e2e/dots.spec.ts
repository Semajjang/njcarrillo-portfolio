import { expect, test, type Page } from '@playwright/test';

const canvas = (page: Page) => page.locator('canvas#dots');
const capture = (page: Page) => canvas(page).evaluate((c: HTMLCanvasElement) => c.toDataURL());
const painted = (page: Page) =>
  canvas(page).evaluate((c: HTMLCanvasElement) => {
    const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
    let n = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i]) n++;
    return n;
  });

let problems: string[];
test.beforeEach(({ page }) => {
  problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
});

test('each section gets its shape', async ({ page }) => {
  await page.goto('/');
  for (const shape of ['face', 'paw', 'match', 'pose', 'calm', 'hello']) {
    await page.locator(`[data-shape=${shape}]:not(canvas)`).evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
    await expect(canvas(page)).toHaveAttribute('data-current', shape);
    await expect.poll(() => painted(page)).toBeGreaterThan(1000);
  }
  expect(problems).toEqual([]);
});

test('nothing moves with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect.poll(() => painted(page)).toBeGreaterThan(1000);
  const before = await capture(page);
  await page.mouse.move(900, 380);
  await page.waitForTimeout(500);
  expect(await capture(page)).toBe(before);
  await page.locator('#work').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
  await expect(canvas(page)).toHaveAttribute('data-current', 'paw');
  expect(await capture(page)).not.toBe(before);
});

test('survives resizing to a phone and back', async ({ page }) => {
  await page.goto('/');
  for (const width of [1280, 390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(canvas(page)).toHaveAttribute('data-count', width > 820 ? '9216' : '4096');
    await expect.poll(() => painted(page)).toBeGreaterThan(1000);
  }
  expect(problems).toEqual([]);
});

test('works without the photo', async ({ page }) => {
  await page.route(/\.(webp|jpe?g|avif)/, (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await page.locator('#work').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
  await expect(canvas(page)).toHaveAttribute('data-current', 'paw');
  await expect.poll(() => painted(page)).toBeGreaterThan(1000);
});

test('pauses while the tab is hidden', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => painted(page)).toBeGreaterThan(1000);
  const setHidden = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await setHidden(true);
  const before = await capture(page);
  await page.mouse.move(950, 380);
  await page.waitForTimeout(400);
  expect(await capture(page)).toBe(before);
  await setHidden(false);
  await expect.poll(() => capture(page)).not.toBe(before);
});

for (const [width, height] of [[1900, 902], [1280, 720], [390, 800], [844, 390]]) {
  test(`the greeting stays right above the contact buttons at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    for (const offset of [0.3, 0.15, 0]) {
      await page.evaluate((part) => {
        const top = document.querySelector('#contact')!.getBoundingClientRect().top + scrollY;
        scrollTo({ top: top - innerHeight * part, behavior: 'instant' });
      }, offset);
      await expect(canvas(page)).toHaveAttribute('data-current', 'hello');
      // Distance from the top of the drawn greeting to the text under it.
      const gap = () =>
        page.evaluate(() => {
          const c = document.querySelector<HTMLCanvasElement>('#dots')!;
          const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
          const rows = Array.from({ length: c.height }, (_, y) => {
            let n = 0;
            for (let x = 0; x < c.width; x++) if (data[(y * c.width + x) * 4 + 3]) n++;
            return n;
          });
          const top = rows.findIndex((n) => n > 10) / (c.height / innerHeight);
          return document.querySelector('#contact p')!.getBoundingClientRect().top - top;
        });
      const greeting = (Math.min(width * 0.86, height * 1.5, 980) * 190) / 700;
      await expect.poll(gap, { timeout: 6000 }).toBeLessThan(greeting + 60);
      expect(await gap()).toBeGreaterThan(greeting * 0.6);
    }
    for (const name of ['Email me', 'LinkedIn']) await expect(page.getByRole('link', { name })).toBeInViewport({ ratio: 1 });
  });
}
