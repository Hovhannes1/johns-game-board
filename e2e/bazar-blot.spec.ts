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
    // All cards horizontally inside viewport
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(metrics.innerW);
    // Top of card visible inside viewport, bottom ~18% tucked past bottom edge
    expect(box.y).toBeLessThan(metrics.innerH - box.height * 0.5);
    expect(box.y + box.height).toBeGreaterThan(metrics.innerH);
  }
  return boxes[0]!;
}

test('4 players play Round 1 into Round 2 with responsive zero-scroll layout, thought bubbles, and clean round transition', async ({
  browser,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'Runs once.');
  test.setTimeout(150_000);

  // Use different viewports across seats to verify desktop (1920x1080), laptop (1280x800), and mobile (390x844) simultaneously!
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
  // Seat 3 plays like a phone held sideways: landscape is the priority layout on mobile.
  await p3.setViewportSize({ width: 844, height: 390 });

  await host.goto('/bazar-blot/host/?transport=broadcast');
  await host.getByLabel('Room name').fill('Blot E2E');
  await host.getByLabel('Your name').fill('Anna');
  await host.getByLabel('Seat order').selectOption('joined');
  await host.getByLabel('First player').selectOption('firstSeat');
  await host.getByLabel('Target score').selectOption('301');
  await host.getByRole('button', { name: 'Create room' }).click();
  await expect(host).toHaveURL(/\/bazar-blot\/play\/#[A-Z2-9]{10}$/);
  const code = host.url().split('#')[1]!;

  for (const [page, name] of [
    [p1, 'Ben'],
    [p2, 'Cleo'],
    [p3, 'Dan'],
  ] as const) {
    await page.goto(`/bazar-blot/play/?transport=broadcast#${code}`);
    await page.getByLabel('Your name').fill(name);
    await page.getByRole('button', { name: 'Join' }).click();
    await expect(page.getByRole('heading', { name: 'Blot E2E' })).toBeVisible();
    await page.getByRole('button', { name: "I'm ready" }).click();
  }

  await host.getByRole('button', { name: 'Start game' }).click();
  for (const p of pages) await waitForVersion(p, 0);

  // Verify zero scrollbars + fluid card sizing across 1920x1080 desktop, 1280x800 laptop, and 390x844 mobile
  const desktopCard = await assertZeroScrollAndHandFit(host, 8);
  await assertZeroScrollAndHandFit(p1, 8);
  const mobileCard = await assertZeroScrollAndHandFit(p2, 8);
  const landscapeCard = await assertZeroScrollAndHandFit(p3, 8);
  expect(desktopCard.width).toBeGreaterThan(mobileCard.width * 1.8);
  // Cards must really grow on big screens, and a sideways phone must not shrink them to dots.
  expect(desktopCard.width).toBeGreaterThan(150);
  expect(landscapeCard.width).toBeGreaterThan(50);

  // The bidding menu is fully on screen even on a 844x390 landscape phone.
  const panel = await p3.getByRole('region', { name: 'Bazar' }).boundingBox();
  expect(panel).not.toBeNull();
  expect(panel!.y).toBeGreaterThanOrEqual(0);
  expect(panel!.y + panel!.height).toBeLessThanOrEqual(390);
  expect(panel!.x).toBeGreaterThanOrEqual(0);
  expect(panel!.x + panel!.width).toBeLessThanOrEqual(844);

  // Whose turn it is shows on the name box itself (no "Your turn" text over the hand).
  await expect(host.locator('[data-turn="true"]')).toHaveCount(1);
  await expect(host.locator('[data-testid="turn-bar"]')).toHaveCount(1);
  await expect(
    host.locator('[role="status"]:not(.sr-only)').filter({ hasText: 'Your turn' }),
  ).toHaveCount(0);

  // Bidding with multiple declarations so thought bubbles show leading bid, outbid, Pass, and Kontra:
  // Seat 0 (Anna) bids 8 H -> Seat 1 (Ben) bids 9 S -> Seat 2 (Cleo) Pass -> Seat 3 (Dan) Pass -> Seat 0 (Anna) Kontra -> Seat 1 (Ben) Pass -> Seat 3 (Dan) Pass
  let ver = 0;
  await host.getByRole('button', { name: /^Bid 8/ }).click();
  await waitForVersion(p1, ++ver);

  await p1.getByRole('button', { name: '♠' }).click();
  await p1.getByRole('button', { name: /^Bid 9/ }).click();
  await waitForVersion(p2, ++ver);

  await p2.getByRole('button', { name: 'Pass' }).click();
  await waitForVersion(p3, ++ver);

  await p3.getByRole('button', { name: 'Pass' }).click();
  await waitForVersion(host, ++ver);

  // Verify thought bubbles for bids & passes are visible on the table during bidding
  await expect(host.getByTestId('thought-bubble-bid')).toHaveCount(4);

  await host.getByRole('button', { name: 'Kontra' }).click();
  await waitForVersion(p3, ++ver);
  const kontraBidBubble = host.getByTestId('thought-bubble-bid').filter({ hasText: 'Kontra!' });
  await expect(kontraBidBubble).toBeVisible();
  // Kontra thought bubble during bidding must NOT carry any trump suit ask; the 9♠ ask stays on Ben!
  await expect(kontraBidBubble).toHaveText('Kontra!');
  await expect(host.getByTestId('thought-bubble-bid').filter({ hasText: '9♠' })).toBeVisible();

  // Responders after Seat 0 Kontra on Team 1's bid (Seat 1 = Ben, Seat 3 = Dan): next from Seat 0 is Seat 1 then Seat 3
  for (let r = 0; r < 2; r++) {
    for (const p of pages) {
      const passBtn = p.getByRole('button', { name: 'Pass' });
      if (await passBtn.isVisible()) {
        await passBtn.click();
        ver++;
        break;
      }
    }
    for (const p of pages) await waitForVersion(p, ver);
  }

  // Once play starts, the trump ask (9♠) and Kontra ("K") shrink into separate mini bubbles on Ben and Anna!
  await expect(host.getByTestId('contract-bubble')).toHaveText('9♠');
  await expect(host.getByTestId('kontra-bubble')).toHaveText('K');

  // Play all 8 tricks of Round 1 (declaring Bonus whenever available and checking zero parentheses in bonus bubbles)
  for (let playIdx = 0; playIdx < 32; playIdx++) {
    let acted = false;
    for (const p of pages) {
      const turnBadge = p.getByRole('status').filter({ hasText: 'Your turn' });
      if (await turnBadge.isVisible()) {
        const bonusBtn = p.getByRole('button', { name: 'Bonus' });
        if (await bonusBtn.isVisible()) {
          await bonusBtn.click();
          ver++;
          for (const q of pages) await waitForVersion(q, ver);
          const bonusBubbles = await host.getByTestId('thought-bubble-bonus').allTextContents();
          expect(bonusBubbles.length).toBeGreaterThan(0);
          for (const text of bonusBubbles) {
            expect(text).not.toContain('(');
            expect(text).not.toContain(')');
          }
        }
        const cardBtn = p.locator('section[aria-label="Your hand"] button:not([disabled])').first();
        await cardBtn.click();
        ver++;
        acted = true;
        break;
      }
    }
    expect(acted).toBe(true);
    for (const p of pages) await waitForVersion(p, ver);
  }

  // Immediately after Round 1's 32nd card: TrickArea must still be mounted sweeping Trick 8 (8/8), NOT flashing BiddingPanel!
  await expect(host.getByRole('region', { name: 'Current trick' })).toContainText('8/8');
  await expect(host.getByRole('region', { name: 'Bazar' })).toHaveCount(0);

  // After ~1.55s sweep completes, Round 1 Summary dialog opens on all 4 pages
  for (const p of pages) {
    await expect(p.getByRole('dialog', { name: 'Round 1 Summary' })).toBeVisible();
    await p.getByRole('button', { name: 'Next round' }).click();
  }

  // Round 2 Bidding: dealer rotated from 3 -> 0, so Seat 1 (Ben) bids first, followed by 4 passes (including bidder confirm)
  await expect(host.getByRole('region', { name: 'Bazar' })).toBeVisible();
  await p1.getByRole('button', { name: /^Bid 8/ }).click();
  await waitForVersion(p2, ++ver);
  await p2.getByRole('button', { name: 'Pass' }).click();
  await waitForVersion(p3, ++ver);
  await p3.getByRole('button', { name: 'Pass' }).click();
  await waitForVersion(host, ++ver);
  await host.getByRole('button', { name: 'Pass' }).click();
  await waitForVersion(p1, ++ver);
  await p1.getByRole('button', { name: 'Pass' }).click();
  ver++;
  for (const p of pages) await waitForVersion(p, ver);

  // CRITICAL REGRESSION CHECK (#5): Round 2 playing phase just started (0 cards played).
  // TrickArea must show 1/8 and ZERO phantom cards from Round 1!
  const trickRegion = host.getByRole('region', { name: 'Current trick' });
  await expect(trickRegion).toContainText('1/8');
  await expect(trickRegion.locator('span').filter({ hasText: /[♠♥♦♣]/ })).toHaveCount(0);

  // Play 1 card in Round 2 to confirm clean Round 2 gameplay & zero scroll
  await p1.locator('section[aria-label="Your hand"] button:not([disabled])').first().click();
  ver++;
  for (const p of pages) await waitForVersion(p, ver);
  await expect(
    trickRegion
      .locator('span')
      .filter({ hasText: /[♠♥♦♣]/ })
      .first(),
  ).toBeVisible();
  await assertZeroScrollAndHandFit(host, 8);
  await assertZeroScrollAndHandFit(p2, 8);
  await assertZeroScrollAndHandFit(p3, 8);

  // Round 2's contract (Ben, 8 hearts) is pinned to Ben's seat, not squeezed into the scoreboard.
  const contractBubble = host.getByTestId('contract-bubble');
  await expect(contractBubble).toHaveCount(1);
  await expect(contractBubble).toContainText('8');
  await expect(host.getByRole('button', { name: /Scores:/ })).not.toContainText('♥');

  // The scoreboard opens downwards with the finished rounds, and closes on Escape.
  const scoreToggle = host.getByRole('button', { name: /Show round history/ });
  await scoreToggle.click();
  const history = host.getByRole('region', { name: 'Round history' });
  await expect(history).toBeVisible();
  await expect(history).toContainText('Contract');
  await expect(history.locator('div.grid').filter({ hasText: /^1/ }).first()).toBeVisible();
  const historyBox = await history.boundingBox();
  expect(historyBox!.y + historyBox!.height).toBeLessThanOrEqual(1080);
  await host.keyboard.press('Escape');
  await expect(history).toHaveCount(0);

  await context.close();
});
