import { test, expect } from '@playwright/test';
import { createGame } from '../src/engine.js';

const browserErrors = new WeakMap();
test.beforeEach(async ({ page }) => {
  const errors = [];
  browserErrors.set(page, errors);
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
});
test.afterEach(async ({ page }) => {
  expect(browserErrors.get(page) || []).toEqual([]);
});

function readyChronicle() {
  const game = createGame('Alys Veyne', 'lord', 'normal', 7);
  game.player.prestige = 100;
  game.player.legitimacy = 70;
  game.player.army = 3000;
  for (const region of game.regions.filter(r => r.owner !== game.player.house).slice(0, 3)) {
    const previous = game.houses.find(h => h.id === region.owner);
    if (previous) previous.regions = previous.regions.filter(id => id !== region.id);
    region.owner = game.player.house;
  }
  game.actionsLeft = 3;
  return game;
}

async function loadChronicle(page, game) {
  await page.route('https://cdn.jsdelivr.net/**', route => route.fulfill({
    status: 200, contentType: 'text/javascript', body: 'throw new Error("offline map fixture");'
  }));
  await page.goto('/');
  await page.evaluate(save => localStorage.setItem('rise-to-the-throne-save', save), JSON.stringify(game));
  await page.getByRole('button', { name: 'Load' }).click();
  await expect(page.locator('#game-shell')).toBeVisible();
}

test('coronation opens the RULE phase, saves and reloads without browser errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await loadChronicle(page, readyChronicle());
  await expect(page.locator('#action-buttons [data-action="claim_crown"]')).toBeEnabled();
  await page.locator('#action-buttons [data-action="claim_crown"]').click();
  await expect(page.locator('#season-label')).toContainText('RULE');
  await expect(page.locator('#chronicle')).toContainText('coronation bells');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Load' }).click();
  await expect(page.locator('#season-label')).toContainText('RULE');
  expect(errors).toEqual([]);
});

test('the court can start a siege and issue a starvation order from the command box', async ({ page }) => {
  const game = createGame('Mara', 'lord', 'easy', 9);
  game.player.army = 3000;
  game.actionsLeft = 3;
  await loadChronicle(page, game);
  await page.locator('#command-input').fill('besiege Thornfield');
  await page.locator('#command-form button').click();
  await expect(page.locator('#chronicle')).toContainText('encamps outside Thornfield');
  await page.locator('#action-buttons [data-action="siege_wait"]').click();
  await page.locator('#action-modal-form select[name="region"]').selectOption('thornfield');
  await page.getByRole('button', { name: 'Confirm action' }).click();
  await expect(page.locator('#toast')).toContainText('You wait outside the walls');
});
test('terminal screen shows the ruler summary and final score', async ({ page }) => {
  const game = createGame('Alys Veyne', 'lord', 'normal', 23);
  game.gameOver = true;
  game.outcome = 'victory';
  game.phase = 'RULE';
  game.crownClaimed = true;
  game.coronation = { turn: 2, reignTurns: 12 };
  game.score = 840;
  game.endingShown = false;
  await loadChronicle(page, game);
  await expect(page.locator('#modal-content')).toContainText('Sovereign of the Vale');
  await expect(page.locator('#modal-content')).toContainText('Score 840');
});
test('offline battle animation renders marching clash and casualties; tutorial advances for three seasons', async ({ page }) => {
  const game = createGame('Mara Veyne', 'lord', 'easy', 71);
  game.player.army = 5000;
  await loadChronicle(page, game);
  await expect(page.locator('#map-wrap')).toHaveClass(/map-offline/);
  await expect(page.locator('#tutorial-card')).toContainText('SEASON 1');
  await page.locator('#command-input').fill('attack Thornfield');
  await page.locator('#command-form button').click();
  await expect(page.locator('.battle-visual')).toContainText('FIELD BATTLE');
  await expect(page.locator('.battle-casualties')).toContainText('defenders');
  await page.locator('#end-turn').click();
  await expect(page.locator('#tutorial-card')).toContainText('SEASON 2');
  await page.locator('#end-turn').click();
  await page.locator('#end-turn').click();
  await expect(page.locator('#tutorial-card')).toBeHidden();
});

test('chronicle opens a memory timeline, and version 2 saves migrate to version 3 on load', async ({ page }) => {
  const game = createGame('Mara Veyne', 'lord', 'normal', 72);
  game.version = 2;
  delete game.religion; delete game.economy; delete game.tradeRoutes; delete game.artifacts;
  delete game.artifactQuest; delete game.dragonRumor; delete game.marriageOffers; delete game.coalitions;
  delete game.rivalPlots; delete game.settings; delete game.tutorial; delete game.memories; delete game.player.piety;
  game.factions = game.factions.slice(0, 3);
  for (const region of game.regions) delete region.marketPrice;
  await loadChronicle(page, game);
  await expect(page.locator('#toast')).toContainText('Version 3 chronicle restored');
  await page.locator('#chronicle-btn').click();
  await expect(page.locator('#modal-content')).toContainText('The Chronicle');
  await expect(page.locator('#modal-content')).toContainText('enters the Vale as minor lord');
});

test('100 free-text orders are safe in the live command box', async ({ page }) => {
  await loadChronicle(page, createGame('Fuzz', 'lord', 'normal', 88));
  let state = 0x4f1bbcdc;
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 <>/\\' + '";:!?~`@#$%^&*()[]{}.,_-+=';
  for (let i = 0; i < 100; i++) {
    let text = '';
    const length = (i * 29) % 97;
    for (let j = 0; j < length; j++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      text += alphabet[state % alphabet.length];
    }
    await page.locator('#command-input').fill(text);
    await page.locator('#command-form button').click();
  }
  await expect(page.locator('#game-shell')).toBeVisible();
});

test('keyboard region selection works; accessible settings scale text and colorblind palette; stats persist', async ({ page }) => {
  await loadChronicle(page, createGame('Mara', 'lord', 'normal', 89));
  await page.locator('.keyboard-map-controls summary').click();
  await page.locator('#map-region-select').selectOption('thornfield');
  await page.locator('#map-region-select-btn').click();
  await expect(page.locator('#region-card')).toContainText('Thornfield');
  await page.locator('#settings-btn').click();
  await expect(page.locator('#settings-form')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.querySelector('.modal').contains(document.activeElement))).toBe(true);
  await page.locator('#settings-form [name="colorblindSafe"]').check();
  await page.locator('#settings-form [name="textScale"]').selectOption('115');
  await page.locator('#settings-form [name="animationSpeed"]').selectOption('0.5');
  await page.getByRole('button', { name: 'Save settings' }).click();
  await expect(page.locator('html')).toHaveCSS('zoom', '1.15');
  const preferences = await page.evaluate(() => JSON.parse(localStorage.getItem('rise-ui-settings')));
  expect(preferences.colorblindSafe).toBe(true);
  expect(preferences.textScale).toBe(115);
  await page.locator('#statistics-btn').click();
  await expect(page.locator('#modal-content')).toContainText('Realm statistics');
  await expect(page.locator('#modal-content')).toContainText('First Blood');
  await expect(page.locator('#modal-content')).toContainText('Blood Endures');
});

test('player-supplied markup stays inert in character memories and chronicle views', async ({ page }) => {
  const payload = '<img src=x onerror=alert(1)>';
  const game = createGame(payload, 'lord', 'normal', 90);
  await loadChronicle(page, game);
  await page.locator('#chronicle-btn').click();
  await expect(page.locator('#modal-content')).toContainText(payload);
  await expect(page.locator('#modal-content img[src="x"]')).toHaveCount(0);
  await page.locator('#modal-close').click();
  await page.locator('#character-btn').click();
  await expect(page.locator('#modal-content')).toContainText(payload);
  await expect(page.locator('#modal-content img[src="x"]')).toHaveCount(0);
});

test('startup recovery boundary presents a friendly reload action', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#app-loader')).toBeHidden();
  await expect(page.locator('#error-boundary')).toBeHidden();
  await page.evaluate(() => window.__riseFail());
  await expect(page.locator('#error-boundary')).toBeVisible();
  await expect(page.locator('#error-boundary')).toContainText('Your saved game remains untouched');
  await expect(page.locator('#reload-app')).toBeFocused();
});
