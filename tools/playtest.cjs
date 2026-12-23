const { chromium } = require('playwright');
const assert = require('node:assert/strict'),
  path = require('path');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const file of ['index.html', 'Tourist-Season.html', ...process.argv.slice(2)]) {
      const page = await browser.newPage({ viewport: { width: 728, height: 488 } });
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto('file://' + path.resolve(file));
      await page.waitForFunction(() => mode === 'title', {}, { timeout: 10000 });
      const ev = (js) => page.evaluate(js);
      const click = (label) =>
        page.getByRole('button', { name: label, exact: true }).click({ timeout: 2500 });
      console.log('Testing', file);
      await click('HOW TO PLAY');
      assert.equal(await ev('mode'), 'help');
      await click('GOT IT');
      await click('START GAME');
      await click('PUCH MAXI');
      assert.equal(await ev('mode'), 'street');
      await page.keyboard.down('s');
      const rect = await page.locator('canvas').boundingBox();
      const pos = await ev('project(road.actors[0])');
      await page.mouse.click(
        rect.x + (pos.cx * rect.width) / 640,
        rect.y + ((pos.foot - pos.h * 0.58) * rect.height) / 360,
      );
      await page.waitForFunction(() => session.tourists === 1, {}, { timeout: 2000 });
      assert.equal(await ev('session.ammo[3]'), 3);
      assert.equal(await ev('session.score'), 100);
      await page.keyboard.press('p');
      let d = await ev('road.distance');
      await page.waitForTimeout(75);
      assert.equal(await ev('road.distance'), d);
      await click('RESUME');
      await page.keyboard.up('s');
      await page.keyboard.press('2');
      assert.equal(await ev('session.slot'), 1);
      await page.keyboard.press('q');
      assert.equal(await ev('session.slot'), 2);
      await page.keyboard.press('Escape');
      await click('GO SURFING');
      await click('FIRST BEACH');
      assert.equal(await ev('wave.hard'), false);
      await page.keyboard.press('p');
      await click('QUIT TO TITLE');
      await click('SURF');
      await click('SECOND BEACH');
      assert.equal(await ev('wave.hard'), true);
      await page.keyboard.press('m');
      const runs = await page.evaluate(() => {
        const verify = (expr, label) => {
          if (!expr) throw Error(label);
        };
        sound.enabled = false;
        const report = [];
        for (let ride = 0; ride < 3; ride++) {
          startRide(ride);
          const wait = (period) => {
            for (let i = 0; i < period * 60; i++) tick(1 / 60);
          };
          let p = project(road.actors[1]);
          throwItem(p.cx, p.foot - p.h * 0.6);
          wait(0.38);
          verify(session.score === -200, 'local penalty');
          p = project(road.actors[0]);
          selectAmmo(2);
          throwItem(p.cx, p.foot - p.h * 0.56);
          wait(0.48);
          verify(session.score === -100, 'tourist after local');
          while (!snack() && road.distance < 10) tick(1 / 60);
          verify(!!snack(), 'tray exists');
          let before = session.ammo.slice();
          swipe();
          verify(session.ammo[1] === before[1] + 3 && session.ammo[2] === before[2] + 1, 'tray stock');
          swipe();
          verify(session.stolen === 1, 'no duplicate theft');
          let zones = new Set();
          for (let i = 0; i < 7500 && mode === 'street'; i++) {
            zones.add(road.zone);
            keys.clear();
            const next = road.actors.find((a) => a.ring && !a.collected && a.z > road.distance);
            if (next && Math.abs(next.x - road.x) > 0.22) keys.add(next.x < road.x ? 'KeyA' : 'KeyD');
            tick(1 / 60);
            if (i % 250 === 0) draw();
          }
          verify(mode === 'beaches' && zones.size === 3 && session.rings >= 18, 'complete route');
          verify(
            session.ammo[3] === 3 + session.shakes + Math.floor(session.shakes / 3),
            'fourth shake',
          );
          let banked = session.score;
          startSurf(ride !== 0);
          for (let i = 0; i < 2600 && mode === 'surf'; i++) {
            keys.clear();
            const error = wave.course[wave.gateNum] - wave.x;
            if (Math.abs(error) > 0.08) keys.add(error < 0 ? 'KeyA' : 'KeyD');
            tick(1 / 60);
            if (i % 300 === 0) draw();
          }
          verify(mode === 'result' && session.gates >= 8, 'surf gates');
          verify(
            banked + session.surfScore === session.score && best >= session.score,
            'score carryover',
          );
          report.push({
            ride,
            rings: session.rings,
            gates: session.gates,
            banked,
            score: session.score,
          });
        }
        startRide(1);
        session.ammo = [0, 0, 0, 0];
        tick(0.02);
        verify(session.ammo[0] > 0, 'empty reserve');
        startSurf(true);
        keys.add('KeyD');
        for (let i = 0; i < 68; i++) tick(1 / 60);
        verify(wave.fall > 0, 'wipeout');
        return report;
      });
      console.log(runs);
      assert.deepEqual(errors, []);
      await page.close();
    }
    const mobile = await browser.newPage({
      viewport: { width: 812, height: 375 },
      isMobile: true,
      hasTouch: true,
    });
    await mobile.goto('file://' + path.resolve('Tourist-Season.html'));
    await mobile.waitForFunction(() => mode === 'title');
    const tap = (label) =>
      mobile.getByRole('button', { name: label, exact: true }).tap({ timeout: 3000 });
    await tap('START GAME');
    await tap('SKATEBOARD');
    await mobile.waitForTimeout(180);

    await tap('Ammo');
    assert.equal(await mobile.evaluate(() => session.slot), 0);
    await mobile.locator('[data-action=pause]').tap();
    assert.equal(await mobile.evaluate(() => mode), 'paused');
    await tap('RESUME');
    await mobile.setViewportSize({ width: 390, height: 844 });
    assert.equal(await mobile.evaluate(() => document.body.scrollWidth), 390);
    console.log('Touch controls passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
