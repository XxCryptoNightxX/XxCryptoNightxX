import { test, expect } from '@playwright/test';

const projects = ['scheduler', 'lightbnb', 'jungle', 'tweeter', 'tinyapp', 'quote-generator', 'igdm', 'freecodecamp'];
const ready = {
  scheduler: '.appointments > *',
  lightbnb: '#listings > *',
  jungle: '#products article',
  tweeter: '#tweets-container article:visible, #sample-feed article:visible, #example-posts article:visible',
  tinyapp: '#links > li',
  'quote-generator': '.featured blockquote',
  igdm: '#threads button.thread',
  freecodecamp: '#missions button.mission-card',
};
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jFwoAAAAASUVORK5CYII=', 'base64');

for (const [index, slug] of projects.entries()) {
  test(`${slug}: mobile entry, assets and portfolio navigation`, async ({ page, context, baseURL }) => {
    const localOrigin = new URL(baseURL).origin;
    const failures = [];
    const errors = [];
    // All app state is in a new disposable browser context. Never contact live
    // accounts or APIs; optional external pictures/fonts are offline fixtures.
    await context.route('**/*', async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (!['http:', 'https:'].includes(url.protocol) || url.origin === localOrigin) return route.continue();
      if (request.resourceType() === 'image') return route.fulfill({ status: 200, contentType: 'image/png', body: pixel });
      if (request.resourceType() === 'stylesheet') return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      return route.abort('blockedbyclient');
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() !== 'error') return;
      const url = message.location().url;
      if (url && /^https?:/.test(url) && new URL(url).origin !== localOrigin) return;
      errors.push(message.text());
    });
    page.on('response', response => {
      if (new URL(response.url()).origin === localOrigin && response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
    });
    page.on('requestfailed', request => {
      if (new URL(request.url()).origin === localOrigin && request.failure()?.errorText !== 'net::ERR_ABORTED') failures.push(`${request.failure()?.errorText} ${request.url()}`);
    });

    await page.goto('./');
    await expect(page.locator('.project-card')).toHaveCount(8);
    await page.locator(`.project-card a[href="./${slug}/"]`).click();
    await expect(page).toHaveURL(new URL(`${slug}/`, baseURL).href);
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading').first()).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/Cannot GET|Application error|Internal Server Error/);
    if (slug === 'tinyapp') await page.getByRole('button', { name: 'Add sample links', exact: true }).click();
    await expect(page.locator(ready[slug]).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'mobile page must not overflow horizontally').toBe(true);
    const brokenImages = await page.locator('img').evaluateAll(images => images.filter(image => image.complete && image.naturalWidth === 0).map(image => image.getAttribute('src')));
    expect(brokenImages, 'loaded images must decode').toEqual([]);

    const selector = page.getByRole('combobox', { name: 'Choose a demo', exact: true });
    if (slug !== 'igdm') {
      await expect(selector).toBeVisible();
      await expect(selector.locator('option')).toHaveCount(8);
      const next = projects[(index + 1) % projects.length];
      await selector.selectOption(next);
      await expect(page).toHaveURL(new URL(`${next}/`, baseURL).href);
      await page.waitForLoadState('networkidle');
    }
    const home = page.locator('nav[aria-label="Portfolio demos"] a').or(page.locator('a[href="../"]')).first();
    await home.click();
    await expect(page).toHaveURL(baseURL);
    await expect(page.locator('.project-card')).toHaveCount(8);
    expect(failures, 'local pages and assets must load successfully').toEqual([]);
    expect(errors, 'app must not raise JavaScript or console errors').toEqual([]);
  });
}
