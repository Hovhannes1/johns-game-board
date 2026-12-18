import { expect, test } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';

async function waitForVersion(page: Page, version: number) {
  await expect(page.locator('[data-version]')).toHaveAttribute('data-version', String(version));
}

async function assertZeroScrollAndHandFit(page: Page, expectedCount: number) {
  const metrics = await page.evaluate(() => {
    const root = document.querySelector('[data-version]') as HTMLElement | null;
    return {
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
      scrollH: document.documentElement.scrollHeight,
      clientH: document.documentElement.clientHeight,
      rootScrollTop: root?.scrollTop ?? 0,
      rootScrollLeft: root?.scrollLeft ?? 0,
      innerW: window.innerWidth,
      innerH: window.innerHeight,
    };
  });
  expect(metrics.scrollW).toBeLessThanOrEqual(metrics.clientW);
  expect(metrics.scrollH).toBeLessThanOrEqual(metrics.clientH);
  expect(metrics.rootScrollTop).toBe(0);
  expect(metrics.rootScrollLeft).toBe(0);

  const cards = page.locator('section[aria-label="Your hand"] button');
  await expect(cards).toHaveCount(expectedCount);
  const boxes = await cards.evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    }),
  );
  for (const box of boxes) {
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(metrics.innerW);
    expect(box.y).toBeLessThan(metrics.innerH - box.height * 0.5);
    expect(box.y + box.height).toBeGreaterThan(metrics.innerH);
  }
  return boxes[0]!;
}

async function playFirstLegalCard(page: Page) {
  const cardBtn = page.locator('section[aria-label="Your hand"] button:not([disabled])').first();
  const label = (await cardBtn.getAttribute('aria-label')) ?? '';
  await cardBtn.click();
  if (label.includes('Scary Mary')) {
    await page.getByRole('button', { name: '⚔ Pirate' }).click();
  }
}

test('4 players play Pirate King Hand 1 into Hand 2 with simultaneous hidden bidding, zero-scroll layout, and Notepad', async ({
  browser,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'Runs once across mixed viewports.');
  test.setTimeout(120_000);

  const context: BrowserContext = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
  });
  const pages = await Promise.all([
    context.newPage(),
    context.newPage(),
    context.newPage(),
    context.newPage(),
  ]);
  const [host, p1, p2, p3] = pages;
  await p1.setViewportSize({ width: 1280, height: 800 });
  await p2.setViewportSize({ width: 390, height: 844 });
  await p3.setViewportSize({ width: 844, height: 390 });

  await host.goto('/pirate-king/host/?transport=broadcast');
  await host.getByLabel('Room name').fill('Black Pearl');
  await host.getByLabel('Your name').fill('Anne');
  await host.getByLabel('Seat order').selectOption('joined');
  await host.getByLabel('First player').selectOption('firstSeat');
  await host.getByRole('button', { name: 'Create room' }).click();
  await expect(host).toHaveURL(/\/pirate-king\/play\/#[A-Z2-9]{10}$/);
  const code = host.url().split('#')[1]!;

  for (const [page, name] of [
    [p1, 'Bonny'],
    [p2, 'Calico'],
    [p3, 'Drake'],
  ] as const) {
    await page.goto(`/pirate-king/play/?transport=broadcast#${code}`);
    await page.getByLabel('Your name').fill(name);
    await page.getByRole('button', { name: 'Join' }).click();
    await expect(page.getByRole('heading', { name: 'Black Pearl' })).toBeVisible();
    await page.getByRole('button', { name: "I'm ready" }).click();
  }

  await host.getByRole('button', { name: 'Start game' }).click();
  for (const p of pages) await waitForVersion(p, 0);

  // Hand 1 deals 1 card each; verify zero scrollbars across desktop, laptop, portrait & landscape mobile
  await assertZeroScrollAndHandFit(host, 1);
  await assertZeroScrollAndHandFit(p1, 1);
  await assertZeroScrollAndHandFit(p2, 1);
  await assertZeroScrollAndHandFit(p3, 1);

  // Simultaneous out-of-turn bidding: Seat 2 (Calico) locks in Bid 1 before Anne!
  let ver = 0;
  await p2.getByRole('button', { name: 'Bid 1' }).click();
  ver++;
  for (const p of pages) await waitForVersion(p, ver);

  // Anne sees Calico is Ready, NOT Calico's bid number (1)
  await expect(host.getByTestId('seat-bid-pill').filter({ hasText: 'Ready' })).toHaveCount(1);
  await expect(host.getByTestId('seat-bid-pill').filter({ hasText: 'Bid 1' })).toHaveCount(0);

  // Remaining players lock in their bids
  await p3.getByRole('button', { name: 'Bid 0' }).click();
  await waitForVersion(host, ++ver);
  await host.getByRole('button', { name: 'Bid 1' }).click();
  await waitForVersion(p1, ++ver);
  await p1.getByRole('button', { name: 'Bid 0' }).click();
  ver++;
  for (const p of pages) await waitForVersion(p, ver);

  // Yo-Ho-Ho! All bids are now revealed simultaneously as won/bid pills
  await expect(host.getByTestId('seat-bid-pill').filter({ hasText: '0/1' })).toHaveCount(2);
  await expect(host.getByTestId('seat-bid-pill').filter({ hasText: '0/0' })).toHaveCount(2);

  // Play all 4 cards of Hand 1
  for (let turn = 0; turn < 4; turn++) {
    let acted = false;
    for (const p of pages) {
      if ((await p.locator('[data-version]').getAttribute('data-my-turn')) === 'true') {
        await playFirstLegalCard(p);
        ver++;
        acted = true;
        break;
      }
    }
    expect(acted).toBe(true);
    for (const p of pages) await waitForVersion(p, ver);
  }

  // Final trick sweep holds Trick 1/1 on screen right after the 4th card is played
  await expect(host.getByRole('region', { name: 'Current trick' })).toContainText('Trick 1/1');

  // After ~1.5s sweep, Hand 1 Summary opens on all 4 tabs
  for (const p of pages) {
    await expect(p.getByRole('dialog', { name: 'Hand 1 Summary' })).toBeVisible();
    await p.getByRole('button', { name: 'Next hand' }).click();
  }

  // Hand 2 deals 2 cards each with zero scrollbars on all 4 viewports
  await expect(host.getByRole('region', { name: 'Yo-Ho-Ho Bidding' })).toBeVisible();
  await assertZeroScrollAndHandFit(host, 2);
  await assertZeroScrollAndHandFit(p1, 2);
  await assertZeroScrollAndHandFit(p2, 2);
  await assertZeroScrollAndHandFit(p3, 2);

  // Notepad opens with Hand 1 recorded and closes on Escape
  await host.getByRole('button', { name: 'Show notepad score history' }).click();
  const notepad = host.getByRole('region', { name: 'Notepad score history' });
  await expect(notepad).toBeVisible();
  await expect(notepad).toContainText('Tot');
  await host.keyboard.press('Escape');
  await expect(notepad).toHaveCount(0);

  await context.close();
});
