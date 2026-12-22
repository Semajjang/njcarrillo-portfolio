import { expect, test } from '@playwright/test';

const pages = {
  petnutribot: { title: 'PetNutriBot', shape: 'paw', madeWith: ['Rafael Francisco V. Drilon', 'Maria Junella May E. Oalican', 'Lysa V. Comia'] },
  philmatch: { title: 'PhilMatch', shape: 'match', madeWith: ['Leander Jay A. Villar'] },
  posecoach: {
    title: 'PoseCoach',
    shape: 'pose',
    madeWith: ['Carl Emmanuel M. Macabales', 'Cedric Isaiah D. Bautista', 'John Paul Benedict R. Monteon', 'Maria Junella May E. Oalican', 'Chesney Kayzle A. Bumakil'],
  },
};

for (const [slug, { title, shape, madeWith }] of Object.entries(pages)) {
  test.describe(slug, () => {
    test('reads well without JavaScript and keeps to the facts', async ({ browser }) => {
      const page = await browser.newPage({ javaScriptEnabled: false });
      expect((await page.goto(`/${slug}`))!.status()).toBe(200);
      await expect(page.locator('h1')).toHaveText(title);
      await expect(page).toHaveTitle(new RegExp(title));
      const text = await page.locator('article').innerText();
      const words = text.split(/\s+/).length;
      expect(words).toBeGreaterThanOrEqual(400);
      expect(words).toBeLessThanOrEqual(700);
      expect(text).toMatch(/Built with .*Python/);
      for (const name of madeWith) expect(text).toContain(name);
      expect(text).not.toMatch(/85\.7|0\.861|96\.66|94\.37|645|0\.93|team of|I wrote|my part|lead developer|\+63/i);
      await page.close();
    });

    test('starts with its shape and fits every width', async ({ page }) => {
      const problems: string[] = [];
      page.on('pageerror', (e) => problems.push(e.message));
      await page.goto(`/${slug}`);
      await expect(page.locator('canvas#dots')).toHaveAttribute('data-current', shape);
      for (const width of [360, 820, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        const overflow = await page.locator('main *').evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().right > innerWidth + 1).map((el) => el.outerHTML.slice(0, 80)));
        expect(overflow).toEqual([]);
      }
      expect(problems).toEqual([]);
    });

    test('opens from the homepage', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('link', { name: `See how it works: ${title}` }).click();
      await expect(page.locator('h1')).toHaveText(title);
    });
  });
}

test('PoseCoach gives the result for new people and is not called published', async ({ page }) => {
  await page.goto('/posecoach');
  await expect(page.locator('article')).toContainText('65%');
  await expect(page.locator('article')).toContainText('24%');
  await expect(page.locator('article')).toContainText('about 58%');
  await expect(page.locator('article')).not.toContainText(/published/i);
});

test('PhilMatch says how it was graded and what was not proven', async ({ page }) => {
  await page.goto('/philmatch');
  await expect(page.locator('article')).toContainText('graded by an AI model');
  await expect(page.locator('article')).toContainText('not statistically significant');
  await expect(page.locator('article')).toContainText('did not beat matching by meaning alone');
});
