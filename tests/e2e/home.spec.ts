import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

const text = [
  'I build AI that people can use, understand and trust.',
  'Ask what your pet should eat, and get an answer straight from veterinary guidelines.',
  'Published at ICICI 2026, an international conference',
  'Matches resumes with jobs, then explains why they fit.',
  'Undergraduate thesis, 2026',
  'Watches you exercise and speaks up when your form is off. It runs on a computer the size of a card.',
  'Website, search and ads for a 24/7 roadside-assistance company.',
  'An app that turns plain English into blockchain transactions.',
  'An online enrollment system, built to replace paper forms at a barangay daycare in Cainta.',
  'BS Computer Science, specializing in AI',
  "I'm looking for an applied AI role.",
];

test('all homepage text shows without JavaScript', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Nathaniel James Carrillo');
  for (const line of text) await expect(page.getByText(line, { exact: true })).toBeVisible();
});

test('has no credit claims or private details', async ({ page }) => {
  await page.goto('/');
  expect(await page.content()).not.toMatch(/team of|I wrote|lead developer|\+63/i);
});

test('the resume downloads as a PDF', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.getByRole('link', { name: 'Download resume' }).getAttribute('href');
  const response = await request.get(href!);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/pdf');
});

test('uses the live address as canonical', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://njccarrillo.netlify.app/');
});

test('sections name their shapes in order', async ({ page }) => {
  await page.goto('/');
  const shapes = await page.locator('[data-shape]').evaluateAll((els) => els.map((el) => el.getAttribute('data-shape')));
  expect(shapes).toEqual(['face', 'paw', 'match', 'pose', 'calm', 'calm', 'hello']);
  await expect(page.locator('canvas#dots')).toHaveAttribute('aria-hidden', 'true');
});

for (const width of [360, 820, 1920]) {
  test(`nothing overflows sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const overflow = await page.locator('h1, h2, h3, p, a').evaluateAll((els) =>
      els.filter((el) => el.getBoundingClientRect().right > innerWidth + 1).map((el) => el.textContent));
    expect(overflow).toEqual([]);
  });
}

test('contact links go to the right places', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/Semajjang');
  await expect(page.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/njccarrillo/');
  await expect(page.getByRole('link', { name: /Published at ICICI/ })).toHaveAttribute('href', 'https://doi.org/10.1109/icici68773.2026.11580418');
  await expect(page.getByRole('link', { name: 'Email me' })).toHaveAttribute('href', 'mailto:njamescarrillo@gmail.com');
});

test('has a tab icon and a home screen icon', async ({ page, request }) => {
  await page.goto('/');
  for (const [selector, type] of [['link[rel=icon][type="image/svg+xml"]', 'image/svg+xml'], ['link[rel=icon][type="image/png"]', 'image/png'], ['link[rel=apple-touch-icon]', 'image/png']]) {
    const response = await request.get((await page.locator(selector).getAttribute('href'))!);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain(type);
  }
});

test('experience lists each place with its dates, newest first', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#experience h2')).toHaveText('Experience');
  await expect(page.locator('.jobs h3')).toHaveText(['FastRescue247', 'The Blocklabs', 'Mapúa University']);
  await expect(page.locator('.jobs .role')).toContainText(['Web and technical consultant', 'Software Engineer Intern', 'BS Computer Science']);
  await expect(page.locator('.jobs .when')).toHaveText(['2026 to present', 'April to July 2026', 'Graduated September 2026']);
});

test('more projects are grouped into AI and software', async ({ page }) => {
  await page.goto('/');
  const groups = page.locator('.more .group');
  await expect(groups.locator('h3')).toHaveText(['Artificial intelligence', 'Software']);
  await expect(groups.nth(0).locator('h4')).toHaveText(['iHeartU', 'Walkable Streets']);
  await expect(groups.nth(1).locator('h4')).toHaveText(['GraphTrust', 'St. Joseph Daycare']);
});
