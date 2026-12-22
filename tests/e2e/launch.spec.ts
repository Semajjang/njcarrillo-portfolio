import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const site = 'https://njccarrillo.netlify.app';
const pages = ['/', '/petnutribot', '/philmatch', '/posecoach'];

test('search engines get the address of every page', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  const listed = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]).sort();
  expect(listed).toEqual(pages.map((p) => site + p).sort());
  expect(await (await request.get('/robots.txt')).text()).toContain(`Sitemap: ${site}/sitemap.xml`);
});

for (const path of pages) {
  test(`${path} has a preview card and its own address`, async ({ page, request }) => {
    await page.goto(path);
    const meta = (name: string) => page.locator(`meta[property="${name}"], meta[name="${name}"]`).getAttribute('content');
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', site + path);
    expect(await meta('og:url')).toBe(site + path);
    expect(await meta('twitter:card')).toBe('summary_large_image');
    const image = (await meta('og:image'))!;
    expect(image.startsWith(site)).toBe(true);
    const file = await request.get(image.slice(site.length));
    expect(file.headers()['content-type']).toBe('image/png');
    const body = await file.body();
    expect([body.readUInt32BE(16), body.readUInt32BE(20)]).toEqual([1200, 630]);
    expect(body.length).toBeLessThan(600_000);
  });

  test(`${path} works under the security rules`, async ({ page }) => {
    const rules = readFileSync('public/_headers', 'utf8').match(/Content-Security-Policy: (.*)/)![1];
    const problems: string[] = [];
    page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
    page.on('pageerror', (e) => problems.push(e.message));
    await page.route('**/*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': rules } });
    });
    await page.goto(path);
    await expect(page.locator('#dots')).toHaveAttribute('data-current', /\w/);
    await page.evaluate(() => document.fonts.ready);
    expect(problems).toEqual([]);
  });
}

test('every link inside the site leads somewhere', async ({ page, request }) => {
  const links = new Set<string>();
  for (const path of pages) {
    await page.goto(path);
    for (const href of await page.locator('a[href^="/"]').evaluateAll((els) => els.map((el) => el.getAttribute('href')!))) links.add(href);
  }
  expect(links.size).toBeGreaterThan(6);
  for (const href of links) {
    const [path, id] = href.split('#');
    const response = await request.get(path);
    expect(response.status(), href).toBe(200);
    if (id) expect(await response.text(), href).toContain(`id="${id}"`);
  }
});

test('the homepage is under 1 MB', async ({ page }) => {
  let bytes = 0;
  page.on('response', async (r) => { bytes += (await r.body().catch(() => Buffer.alloc(0))).length; });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(bytes).toBeGreaterThan(10_000);
  expect(bytes).toBeLessThan(1_000_000);
});

test('a wrong address gets a helpful page', async ({ page }) => {
  const response = await page.goto('/no-such-page');
  expect(response!.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Page not found');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  await page.getByRole('link', { name: 'Go to the homepage' }).click();
  await expect(page.locator('h1')).toContainText('Carrillo');
});
