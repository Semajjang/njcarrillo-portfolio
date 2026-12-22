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
    await page.locator(`[data-shape=${shape}]:not(canvas)`).first().evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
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

const scrollContactTo = (page: Page, part: number) =>
  page.evaluate((p) => {
    const top = document.querySelector('#contact')!.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top - innerHeight * p, behavior: 'instant' });
  }, part);

for (const [width, height] of [[1900, 902], [1280, 720], [390, 800], [844, 390]]) {
  test(`the greeting and buttons appear together and stay at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const text = page.locator('#contact .text');

    await scrollContactTo(page, 0.6);
    await expect(canvas(page)).toHaveAttribute('data-current', 'calm');
    await expect(text).toHaveCSS('opacity', '0');

    // Right before the greeting appears, some of the experience section still shows.
    await scrollContactTo(page, 0.36);
    expect(await page.locator('.jobs').evaluate((el) => el.getBoundingClientRect().bottom)).toBeGreaterThan(0);

    const positions = new Set<number>();
    for (const part of [0.34, 0.15, 0, -0.2]) {
      await scrollContactTo(page, part);
      await expect(canvas(page)).toHaveAttribute('data-current', 'hello');
      await expect(text).toHaveCSS('opacity', '1');
      for (const name of ['Email me', 'LinkedIn', 'GitHub']) await expect(page.getByRole('link', { name })).toBeInViewport({ ratio: 1 });
      const at = await page.evaluate(() => ({
        greeting: document.querySelector('.greeting')!.getBoundingClientRect().top,
        experience: document.querySelector('.jobs')!.getBoundingClientRect().bottom,
      }));
      expect(at.experience).toBeLessThan(at.greeting);
      positions.add(Math.round(at.greeting));
    }
    expect(positions.size).toBe(1);
  });
}

test('tabbing to a contact button brings it into view', async ({ page }) => {
  await page.goto('/');
  await expect(canvas(page)).toHaveAttribute('data-current', 'face');
  await page.getByRole('link', { name: 'Email me' }).focus();
  await expect(canvas(page)).toHaveAttribute('data-current', 'hello');
  await expect(page.locator('#contact .text')).toHaveCSS('opacity', '1');
});

test('the Experience link shows the experience section, even on a very tall screen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 2160 });
  await page.goto('/');
  await page.locator('#experience').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
  await expect(canvas(page)).toHaveAttribute('data-current', 'calm');
});

for (const [width, height] of [[360, 640], [390, 800], [740, 360], [812, 375], [844, 390], [1280, 720]]) {
  test(`shapes stay off the text at ${width}x${height}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // draws each shape in place at once
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const canvas = page.locator('#dots');
    for (const shape of ['face', 'paw', 'match', 'pose']) {
      await page.evaluate((s) => document.querySelector(`[data-shape=${s}]`)!.scrollIntoView(), shape);
      await expect(canvas).toHaveAttribute('data-current', shape);
      const { covered, bottom, headerBottom, top } = await canvas.evaluate((el: HTMLCanvasElement, s) => {
        const ctx = el.getContext('2d')!;
        const ratio = el.width / innerWidth;
        const count = (x: number, y: number, w: number, h: number) => {
          const { data } = ctx.getImageData(x * ratio, y * ratio, Math.max(1, w * ratio), Math.max(1, h * ratio));
          let n = 0;
          for (let i = 3; i < data.length; i += 4) if (data[i]) n++;
          return n;
        };
        const parts = [...document.querySelectorAll(`[data-shape=${s}] .text > :not(.actions), [data-shape=${s}] .button`)];
        const range = document.createRange();
        const boxes = parts.map((p) => (range.selectNodeContents(p), p.matches('.button') ? p.getBoundingClientRect() : range.getBoundingClientRect()));
        return {
          covered: boxes.reduce((n, b) => n + count(b.x, b.y, b.width, b.height), 0),
          top: Math.min(...boxes.map((b) => b.top)),
          bottom: Math.max(...boxes.map((b) => b.bottom)),
          headerBottom: document.querySelector('header')!.getBoundingClientRect().bottom,
        };
      }, shape);
      expect(covered, `${shape} dots under the text`).toBe(0);
      expect(bottom, `${shape} text and buttons fit`).toBeLessThanOrEqual(height);
      expect(top, `${shape} text clears the header`).toBeGreaterThanOrEqual(headerBottom);
    }
  });
}
