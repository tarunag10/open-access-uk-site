import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

async function seriousViolations(page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact));
}

test('homepage has no serious or critical axe violations', async ({ page }) => {
  await page.goto('/');
  expect(await seriousViolations(page)).toEqual([]);
});

test('search palette open state has no serious axe violations', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Search/ }).click();
  await page.locator('#command-input').fill('letter');
  expect(await seriousViolations(page)).toEqual([]);
});

test('dark theme and filtered-empty state have no serious axe violations', async ({ page }) => {
  await page.goto('/');
  await page.locator('#theme-toggle').click();
  await page.getByLabel('Filter tools by need').fill('zzzz');
  expect(await seriousViolations(page)).toEqual([]);
});
