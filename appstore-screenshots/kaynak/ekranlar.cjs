// The screens themselves: what is on each photo and how the app is walked
// there. `do` runs in the open app exactly as a member would reach it.
const wait = (p, ms) => p.waitForTimeout(ms);
const city = async (p) => { await p.evaluate(() => __fb.homeStop(-1)); await wait(p, 1600); };
const mark = (kind, d) => async (p) => {
  await city(p);
  // The marks fade in with the stop, and one behind the drawer takes no press.
  const m = p.locator(`#fb-home-dots [data-k="${kind}"][data-d="${d}"]`).first();
  await m.waitFor({ state: 'visible' }); await wait(p, 300);
  await m.click({ force: true });
  await wait(p, 3200);
};
const game = async (p, key) => {
  await p.evaluate(() => __fb.homeStop(1)); await wait(p, 1500);
  await p.locator(`#fb-home-games [data-game="${key}"]`).click();
  await wait(p, 2600);
  return p.frames().find((f) => f.url().includes(key + '.html'));
};
const DAY = '14:20', NIGHT = '20:20';

module.exports = {
  harita: { at: DAY, do: city },
  bulusma: { at: DAY, do: mark('c', 'beyoglu') },
  petek: { at: DAY, do: async (p) => { await p.locator('.fb-logo-btn').click(); await wait(p, 3200); } },
  not: { at: DAY, do: mark('n', 'uskudar') },
  plan: { at: DAY, do: async (p) => {
    await city(p);
    await p.locator('.fbl-addbox:visible, #fb-dk-week button:visible').last().click();
    await wait(p, 1500);
    await p.locator('#fb-plan-what').fill('Moda’da çay, belki tavla');
    await p.locator('#fb-plan-place').fill('Moda Çay Bahçesi');
    await p.locator('.fb-plan .ui-chip').nth(1).click();
    await p.locator('#fb-plan-time').fill('17:30');
    await p.locator('.fb-plan .ui-stops-tick').nth(1).click({ force: true });
    await p.evaluate(() => document.activeElement.blur());
    await wait(p, 900);
  } },
  guncel: { at: DAY,
    board: { game: 'guncel', state: { mode: 'deck', order: [0, 1, 2, 3, 4, 5, 6, 7, 8], picks: [0], deck: [2, 1, 4, 5, 6, 7, 8], passed: [], out: [3], moves: 2, over: false, recorded: false } },
    do: async (p) => {
      const f = await game(p, 'guncel');
      await f.locator('#gi-go').click(); await wait(p, 2200);
      const b = await f.locator('#gn-deck').boundingBox();
      const x = b.x + b.width / 2, y = b.y + b.height / 2;
      await p.mouse.move(x, y); await p.mouse.down();
      for (let i = 1; i <= 12; i++) { await p.mouse.move(x + b.width * 0.017 * i, y + i * 1.2); await wait(p, 30); }
      await wait(p, 500);
    } },
  sozcel: { at: DAY,
    board: { game: 'sozcel', state: { currentRow: 2, currentGuess: '', gameOver: false, guesses: ['kabul', 'pazar'], word: 'vapur' } },
    do: async (p) => {
      const f = await game(p, 'sozcel');
      await f.locator('.szi-go-btn').click(); await wait(p, 2200);
      await f.locator('body').press('v'); await wait(p, 250);
      await wait(p, 900);
    } },
  profil: { at: DAY, do: async (p, db) => { await p.evaluate((id) => IstProfileCard.openMemberSheet(id), db.uid(5)); await wait(p, 3000); } },
  tahta: { at: NIGHT, do: async (p) => { await p.evaluate(() => __fb.homeStop(1)); await wait(p, 2500); } },
  gece: { at: NIGHT, palette: 'earth', do: mark('c', 'beyoglu') },
};
