import { expect, test } from '@playwright/test';

test('command palette supports keyboard navigation and announces results', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Search/ }).click();
  const input = page.locator('#command-input');
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'true');

  await input.fill('a');
  const options = page.locator('#command-results [role="option"]');
  await expect(options.first()).toBeVisible();
  const count = await options.count();
  expect(count).toBeGreaterThan(1);
  await expect(page.locator('#command-status')).toHaveText(/^\d+ results?$/);

  await input.press('ArrowDown');
  await expect(page.locator('#command-option-1')).toHaveAttribute('aria-selected', 'true');
  await expect(input).toHaveAttribute('aria-activedescendant', 'command-option-1');

  await input.fill('zzzz no match');
  await expect(page.locator('#command-status')).toContainText('No tools or workflows match');

  await input.press('Escape');
  await expect(page.locator('#command-palette')).toBeHidden();
  await expect(page.getByRole('button', { name: /Search/ })).toBeFocused();
});

test('toolkit filter hides non-matching cards and announces counts', async ({ page }) => {
  await page.goto('/');
  const filter = page.getByLabel('Filter tools by need');
  const status = page.locator('#tool-filter-status');
  await expect(status).toHaveText('Showing all 7 tools.');

  await filter.fill('foi');
  await expect(page.locator('[data-tool]:visible')).toHaveCount(1);
  await expect(status).toHaveText('Showing 1 of 7 tools.');

  await filter.fill('zzzz');
  await expect(page.locator('[data-tool]:visible')).toHaveCount(0);
  await expect(status).toHaveText(/No tools match/);

  await filter.press('Escape');
  await expect(page.locator('[data-tool]:visible')).toHaveCount(7);
});

test('structured data and metadata are present in the rendered head', async ({ page }) => {
  await page.goto('/');
  const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
  const data = JSON.parse(jsonLd);
  const types = data['@graph'].map((node) => node['@type']);
  expect(types).toEqual(expect.arrayContaining(['WebSite', 'Organization', 'ItemList']));
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    'https://openaccessuk.vercel.app/assets/open-access-uk-gtm-concept.png'
  );
});

test('theme toggle persists across reloads', async ({ page }) => {
  await page.goto('/');
  const toggle = page.locator('#theme-toggle');
  await expect(toggle).toHaveAccessibleName(/Dark theme/);
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
