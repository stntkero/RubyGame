// 手機操作檢查：返回手勢回首頁、不會縮放或捲動頁面、派對模式整場玩完。node tools/e2e/device.mjs [--party]
import assert from 'node:assert/strict';
import {launch, playRound, sleep} from './harness.mjs';
const page = await launch();
try {
  await page.goto();
  const home = () => page.eval("!document.querySelector('#home').hidden");
  const btn = sel => page.eval(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`);
  // 用真的觸控進遊戲，再按系統返回
  await page.tap(...await btn('.game-btn[data-game]'));
  await sleep(700);
  assert.equal(await home(), false, 'tapping a tile starts a game');
  await page.eval('history.back()'); await sleep(500);
  assert.equal(await home(), true, 'back goes home');
  await page.tap(...await btn('#houseBtn')); await sleep(400);
  assert.equal(await home(), false);
  await page.eval('history.back()'); await sleep(500);
  assert.equal(await home(), true, 'back leaves the house');
  // 兩指縮放、整頁捲動
  await page.touch('touchStart', [[100, 300], [250, 300]]);
  for (let i = 1; i <= 8; i++) { await page.touch('touchMove', [[100 - i * 8, 300], [250 + i * 8, 300]]); await sleep(16); }
  await page.touch('touchEnd', []);
  assert.equal(await page.eval('visualViewport.scale'), 1, 'no pinch zoom');
  // 大廳可以用手指捲動，而且捲動不會誤開遊戲
  await page.eval("document.querySelector('#lobbyTabs button').click()"); await sleep(200);
  await page.drag([[180, 520], [180, 250]], {seg: 250}); await sleep(500);
  assert.equal(await home(), true, 'scrolling must not open a game');
  assert.ok(await page.eval("document.querySelector('#menu').scrollTop") > 80, 'menu scrolls');
  assert.equal(await page.eval('scrollY'), 0);
  if (process.argv.includes('--party')) {
    await page.eval("document.querySelector('#menu').scrollTop=0");
    await page.tap(...await btn('#partyBtn'));
    const seen = [];
    for (let i = 0; i < 5; i++) {
      for (let k = 0; k < 80; k++) { await sleep(100); if (await page.eval("document.querySelector('#partyCard').hidden&&window.__hint&&window.__hint.gen===gen")) break; }
      seen.push(await page.eval('current'));
      const r = await playRound(page);
      assert.ok(r.done, `party game ${seen.at(-1)} stuck: ${r.stuck}`);
      await sleep(2300);
    }
    assert.equal(new Set(seen).size, 5, 'five different games');
    for (let k = 0; k < 50 && await page.eval("document.querySelector('#endPanel').hidden"); k++) await sleep(100);
    assert.equal(await page.eval("document.querySelector('#endPanel').hidden"), false, 'party ends with the reward panel');
    assert.equal(await page.eval('stars'), 7, '5 stars + 2 bonus');
    console.log('party', seen.join(' '));
  }
  assert.deepEqual([...new Set(page.errors)], []);
  console.log('Device checks passed');
} finally { await page.close(); }
process.exit(0);
