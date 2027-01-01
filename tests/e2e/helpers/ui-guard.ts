import { expect, type Page } from '@playwright/test';

export function trackRuntimeErrors(page: Page) {
  const errors: string[] = [];

  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  page.on('response', (res) => {
    if (res.status() >= 400) {
      errors.push(`http ${res.status()}: ${res.url()}`);
    }
  });

  return {
    assertClean(stepName: string) {
      expect(errors, `Runtime/HTTP errors at step "${stepName}":\n${errors.join('\n')}`).toEqual(
        [],
      );
    },
  };
}

export async function assertNoLayoutIssues(page: Page, stepName: string): Promise<void> {
  const result = await page.evaluate(async () => {
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    const imgs = Array.from(document.querySelectorAll('img')).filter((img) => {
      const style = window.getComputedStyle(img);
      const rect = img.getBoundingClientRect();
      return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        rect.width > 0 &&
        rect.height > 0
      );
    });

    await Promise.all(
      imgs.map(
        (img) =>
          img.complete ||
          new Promise<void>((resolve) => {
            const timer = window.setTimeout(resolve, 2500);
            img.addEventListener(
              'load',
              () => {
                window.clearTimeout(timer);
                resolve();
              },
              { once: true },
            );
            img.addEventListener(
              'error',
              () => {
                window.clearTimeout(timer);
                resolve();
              },
              { once: true },
            );
          }),
      ),
    );

    const brokenImages = imgs
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.getAttribute('src') ?? '<no-src>');

    return { overflow, brokenImages };
  });

  expect(
    result.overflow,
    `Horizontal overflow (${result.overflow}px) at step "${stepName}"`,
  ).toBeLessThanOrEqual(2);
  expect(
    result.brokenImages,
    `Broken visible images at step "${stepName}": ${result.brokenImages.join(', ')}`,
  ).toEqual([]);
}
