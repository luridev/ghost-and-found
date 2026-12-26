import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { webAnchors } from '@/game/field/webAnchors/webAnchors';
import { arrange, generateLevel } from '@/game/generateLevel/generateLevel';

const catalogue = JSON.parse(readFileSync('public/art/manifest.json', 'utf8'));
const level = generateLevel(catalogue, 584, false, undefined, 42);
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
let browser;

const rect = async (locator) => locator.evaluate((node) => node.getBoundingClientRect().toJSON());

async function playPhone(renderer) {
  const viewport = { width: 360, height: 756 };
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.setDefaultTimeout(15000);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: x === undefined ? [] : [{ x, y, id: 1 }],
  });
  const swipe = async (x, y, to) => {
    await touch('touchStart', x, y);
    await touch('touchMove', to, y);
    await touch('touchEnd');
  };
  const waitForCount = async (n) => {
    await page.waitForFunction((expected) =>
      globalThis.document.querySelectorAll('[aria-label="Найдено"]').length === expected, n);
  };
  const settings = page.locator('[data-action="settings"]');
  const url = server.resolvedUrls.local[0];
  await page.goto(`${url}?skip=1&seed=7379&count=42&effect=web&renderer=${renderer}`);
  await settings.waitFor();
  const first = generateLevel(catalogue, 7379, false, undefined, 42);
  const field = await rect(page.getByRole('application'));
  const { placements, room } = arrange(first.items, field, await rect(page.locator('#space')), 1);
  const [left, right, web] = placements.slice(-3);
  assert.deepStrictEqual(webAnchors(first), [placements.length - 1]);
  assert.ok(left.x < room.limit / 2 && right.x > room.width - room.limit / 2);
  const rx = right.x - room.limit, wx = web.x - room.limit;

  // Cross the web from clear floor and hit the right stop. Neither this gesture
  // nor reversing a drag back onto its starting target should pick anything up.
  await swipe(335, web.y, 15);
  await touch('touchStart', rx, right.y);
  await touch('touchMove', 335, right.y);
  await touch('touchMove', rx, right.y);
  await touch('touchEnd');
  await touch('touchStart', rx, right.y);
  await touch('touchMove', wx, web.y);
  await touch('touchEnd');
  await touch('touchStart', rx, right.y);
  await touch('touchCancel');
  await waitForCount(0);

  // The web must still lock this stroke. Any unwanted pan makes the next tap miss.
  await swipe(wx, web.y, 300);
  await waitForCount(0);
  await page.touchscreen.tap(rx, right.y);
  await waitForCount(1);
  await settings.tap();
  await page.setViewportSize({ width: 756, height: 360 });
  await page.getByRole('dialog').locator('[data-action="back"]').tap();
  await page.setViewportSize(viewport);
  await page.waitForFunction(() => {
    const canvas = globalThis.document.querySelector('canvas');

    return canvas.width === canvas.clientWidth * globalThis.devicePixelRatio;
  });
  await waitForCount(1);
  await page.touchscreen.tap(wx, web.y);
  await waitForCount(2);

  await swipe(25, 180, 335);
  await page.touchscreen.tap(left.x, left.y);
  await waitForCount(3);
  await page.locator('[data-action="next"]').tap();
  await settings.waitFor();
  await waitForCount(0);
  assert.deepStrictEqual(errors, []);
  await page.close();
}

try {
  await server.listen();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'ru-RU' });
  page.setDefaultTimeout(15000);
  const errors = [];
  const requests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => requests.push(request.url()));
  const action = (name) => page.locator(`[data-action="${name}"]`);
  const dialog = page.getByRole('dialog');
  const field = page.getByRole('application');
  const checkCount = async (count) => {
    await page.waitForFunction((n) => globalThis.document.querySelectorAll('[aria-label="Найдено"]').length === n, count);
  };

  const address = `${server.resolvedUrls.local[0]}?seed=584&count=42&effect=none`;
  await page.goto(address, { timeout: 60000 });
  await action('play').waitFor();
  assert.deepStrictEqual(requests.filter((path) => /phaser|createField|\/art\/.+\/(.*)\.(webp|mp3)/i.test(path)), []);
  assert.deepStrictEqual(await page.locator('nav button').allTextContents(), ['Играть', 'Коллекция', 'Настройки']);
  assert.strictEqual(await action('music').getAttribute('aria-pressed'), 'true');
  await action('music').click();
  await action('settings').click();
  const music = dialog.getByRole('switch', { name: 'Музыка' });
  assert.strictEqual(await music.isChecked(), false);
  await music.click();
  await page.keyboard.press('Escape');
  assert.strictEqual(await action('music').getAttribute('aria-pressed'), 'true');
  await action('play').click();
  await action('leave').waitFor();

  // Hit real sprites using the public geometry of the reproducible room.
  const view = arrange(level.items, await rect(field), await rect(page.locator('#space')), 1);
  const targets = view.placements.slice(-level.targets.length);
  const pick = (index) => page.mouse.click(targets[index].x, targets[index].y);
  await pick(0);
  await checkCount(1);
  await action('settings').click();
  await dialog.locator('[data-action="music"]').click();
  await action('volume').press('Home');
  await action('volume').press('ArrowRight');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.strictEqual(await field.evaluate((node) => node === node.ownerDocument.activeElement), true);
  await checkCount(1);

  for (let i = 1; i < targets.length; i += 1) {
    await pick(i);
    await checkCount(i + 1);
  }
  await pick(targets.length - 1);
  await action('next').click();
  await action('leave').waitFor();
  await checkCount(0);
  await page.keyboard.press('Escape');
  await action('confirm').waitFor();
  await action('back').click();
  await action('leave').click();
  await action('confirm').click();
  await action('collection').click();
  const portrait = action(`human:${catalogue.humans.indexOf(level.human)}`);
  await portrait.click();
  await dialog.waitFor();
  assert.strictEqual(await dialog.locator('img[src*="/humans/"]').count(), 1);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.strictEqual(await portrait.evaluate((node) => node === node.ownerDocument.activeElement), true);

  // A rebuilt catalogue can move a portrait to a different position.
  const reordered = { ...catalogue, humans: [...catalogue.humans].reverse() };
  await page.route('**/art/manifest.json', (route) => route.fulfill({ json: reordered }));
  await page.reload();
  await action('play').waitFor();
  const saved = await page.evaluate(() => ({
    count: localStorage.getItem('ghost-and-found.saved-count'),
    unlocked: JSON.parse(localStorage.getItem('ghost-and-found.unlocked')),
    settings: JSON.parse(localStorage.getItem('ghost-and-found.settings')),
  }));
  assert.strictEqual(saved.count, '1');
  assert.deepStrictEqual(saved.unlocked, [level.human]);
  assert.strictEqual(saved.settings.music, false);
  assert.strictEqual(saved.settings.volume, 0.01);
  await action('collection').click();
  await action(`human:${reordered.humans.indexOf(level.human)}`).click();
  await dialog.waitFor();
  assert.strictEqual(await dialog.locator(`img[src$="/${level.human}.webp"]`).count(), 1);

  // Recreate the original Vue game's decimal-only save in a different profile.
  const legacy = await browser.newPage();
  await legacy.addInitScript(() => {
    localStorage.setItem('ghost-and-found.saved-count', '37');
    localStorage.setItem('ghost-and-found.stage3.progress', '{"saved":99,"unlocked":["human-001"]}');
  });
  await legacy.goto(address);
  await legacy.locator('[data-action="play"]').waitFor();
  assert.doesNotMatch(await legacy.locator('body').innerText(), /Спасено|\b37\b|Локации/);
  await legacy.locator('[data-action="collection"]').click();
  await legacy.locator('[data-action^="human:"]').first().waitFor();
  assert.strictEqual(await legacy.locator('[data-action^="human:"]:enabled').count(), 0);
  await legacy.keyboard.press('Escape');
  await legacy.locator('[data-action="play"]').click();
  await legacy.locator('[data-action="leave"]').waitFor();
  assert.match(await legacy.locator('.SavedCount').innerText(), /\b37\b/);
  assert.deepStrictEqual(errors, []);
  await page.close();
  await legacy.close();
  await playPhone('auto');
  await playPhone('canvas');
} finally {
  await browser?.close();
  await server.close();
}
