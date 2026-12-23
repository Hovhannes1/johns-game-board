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
}

async function findPairByColorInHand(page: Page): Promise<[number, number] | null> {
  const labels = await page
    .locator('section[aria-label="Your hand"] button')
    .evaluateAll((els) => els.map((el) => el.getAttribute('aria-label') ?? ''));
  // Each aria-label is "Select <Color> <Rank>"
  const byColor = new Map<string, number[]>();
  labels.forEach((label, idx) => {
    const color = label.replace(/^Select\s+/, '').split(' ')[0] ?? '';
    const list = byColor.get(color) ?? [];
    list.push(idx);
    byColor.set(color, list);
  });
  for (const indices of byColor.values()) {
    if (indices.length >= 2) return [indices[0]!, indices[1]!];
  }
  return null;
}

test('3 players configure Game length, verify zero-scroll 9-card hand across viewports, climb & pick up, pass to clear, and finish a Super short match', async ({
  browser,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'Runs once across mixed viewports.');
  test.setTimeout(120_000);

  const context: BrowserContext = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
  });
  const pages = await Promise.all([context.newPage(), context.newPage(), context.newPage()]);
  const [host, p1, p2] = pages;
  await p1.setViewportSize({ width: 390, height: 844 });
  await p2.setViewportSize({ width: 844, height: 390 });

  await host.goto('/aramazd/host/?transport=broadcast');
  await host.getByLabel('Room name').fill('Temple of Aramazd');
  await host.getByLabel('Your name').fill('Ani');
  await host.getByLabel('Seat order').selectOption('joined');
  await host.getByLabel('First player').selectOption('firstSeat');
  await host.getByLabel('Game length').selectOption('super-short');
  await host.getByRole('button', { name: 'Create room' }).click();
  await expect(host).toHaveURL(/\/aramazd\/play\/#[A-Z2-9]{10}$/);
  const code = host.url().split('#')[1]!;

  for (const [page, name] of [
    [p1, 'Tigran'],
    [p2, 'Nare'],
  ] as const) {
    await page.goto(`/aramazd/play/?transport=broadcast#${code}`);
    await page.getByLabel('Your name').fill(name);
    await page.getByRole('button', { name: 'Join' }).click();
    await expect(page.getByRole('heading', { name: 'Temple of Aramazd' })).toBeVisible();
    await page.getByRole('button', { name: "I'm ready" }).click();
  }

  await host.getByRole('button', { name: 'Start game' }).click();
  for (const p of pages) await waitForVersion(p, 0);

  // All 3 viewports (1920x1080 desktop, 390x844 mobile portrait, 844x390 mobile landscape) fit 9 cards with zero scrollbars
  await assertZeroScrollAndHandFit(host, 9);
  await assertZeroScrollAndHandFit(p1, 9);
  await assertZeroScrollAndHandFit(p2, 9);

  let ver = 0;

  // Turn 1: Ani leads 1 card into the middle (hand shrinks 9 -> 8)
  await host.locator('section[aria-label="Your hand"] button').first().click();
  await host
    .getByRole('group', { name: 'Turn actions' })
    .getByRole('button', { name: /^Play/ })
    .click();
  ver++;
  for (const p of pages) await waitForVersion(p, ver);
  await expect(host.locator('section[aria-label="Your hand"] button')).toHaveCount(8);

  // Turn 2: By Pigeonhole Principle (9 cards across 6 colours), Tigran always has a 2-card same-colour pair (>= 11 > 9)
  const pair = await findPairByColorInHand(p1);
  expect(pair).not.toBeNull();
  const handButtons = p1.locator('section[aria-label="Your hand"] button');
  await handButtons.nth(pair![0]).click();
  await handButtons.nth(pair![1]).click();
  await p1
    .getByRole('group', { name: 'Turn actions' })
    .getByRole('button', { name: /^Play/ })
    .click();
  ver++;
  for (const p of pages) await waitForVersion(p, ver);
  // Tigran played 2 and auto-picked up Ani's 1 middle card -> 9 - 2 + 1 = 8 cards; middle now has 2 cards
  await expect(p1.locator('section[aria-label="Your hand"] button')).toHaveCount(8);
  await expect(host.getByTestId('middle-value')).toContainText('2 cards');

  // Nare and Ani pass consecutively -> clears the 2-card middle and starts Round 2 with Tigran leading!
  await p2.getByRole('button', { name: 'Pass' }).click();
  ver++;
  for (const p of pages) await waitForVersion(p, ver);
  await host.getByRole('button', { name: 'Pass' }).click();
  ver++;
  for (const p of pages) await waitForVersion(p, ver);
  await expect(host.getByText('Hand 1 · Round 2')).toBeVisible();

  // Finish the Super short (1-hand) match: active leader plays full matching hand or 1 card, responders pass
  for (let guard = 0; guard < 120; guard++) {
    if (await host.getByRole('dialog', { name: 'Game Over!' }).isVisible()) break;

    let activePage: Page | null = null;
    for (const p of pages) {
      if ((await p.locator('[data-version]').getAttribute('data-my-turn')) === 'true') {
        activePage = p;
        break;
      }
    }
    expect(activePage).not.toBeNull();
    const page = activePage!;
    const actions = page.getByRole('group', { name: 'Turn actions' });
    const passBtn = actions.getByRole('button', { name: 'Pass' });
    const playFullBtn = actions.getByRole('button', { name: 'Play full hand!' });

    if (await playFullBtn.isVisible()) {
      await playFullBtn.click();
    } else if (await passBtn.isVisible()) {
      await passBtn.click();
    } else {
      await page.locator('section[aria-label="Your hand"] button').first().click();
      await actions.getByRole('button', { name: /^Play/ }).click();
    }
    ver++;
    for (const p of pages) await waitForVersion(p, ver);
  }

  for (const p of pages) {
    const over = p.getByRole('dialog', { name: 'Game Over!' });
    await expect(over).toBeVisible();
    await expect(over).toContainText('★ #1');
  }

  await context.close();
});
