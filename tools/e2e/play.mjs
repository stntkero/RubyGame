// 自動試玩一款遊戲：node tools/e2e/play.mjs <game> [--diff 1,2,3] [--rounds 5] [--shots 資料夾] [--size 375x667] [--dark] [--verbose]
// 每一關：開始時截圖、玩到一半截圖、檢查排版；結果印成 JSON
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {launch, playRound, sleep} from './harness.mjs';
const a = process.argv.slice(2), game = a[0], opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const diffs = String(opt('diff', '1,2,3')).split(',').map(Number), rounds = +opt('rounds', 3), shots = opt('shots', '');
const [w, h] = opt('size', '375x667').split('x').map(Number);
if (shots) mkdirSync(shots, {recursive: true});
const page = await launch({width: w, height: h, dark: a.includes('--dark'), reduced: a.includes('--reduced')});
const report = {game, size: [w, h], runs: []};
try {
  await page.goto();
  for (const diff of diffs) {
    await page.eval('goHome()'); await page.start(game, diff);
    for (let r = 0; r < rounds; r++) {
      await sleep(350);
      const audit = await page.audit();
      if (shots) await page.shot(join(shots, `${game}-d${diff}-r${r + 1}-start.png`));
      const res = await playRound(page, {verbose: a.includes('--verbose'), timeout: +opt('timeout', 90000), midShot: shots && join(shots, `${game}-d${diff}-r${r + 1}-mid.png`)});
      report.runs.push({diff, round: r + 1, ...res, ...(audit.length ? {audit} : {})});
      if (!res.done) { if (shots) await page.shot(join(shots, `${game}-d${diff}-r${r + 1}-STUCK.png`)); break; }
      // 等歡呼出現 → 消失 → 下一關（滿五關是獎勵畫面，點「再玩一次」）
      const g0 = await page.eval('gen');
      for (let i = 0; i < 150; i++) {
        await sleep(100);
        if (await page.eval("!document.querySelector('#endPanel').hidden")) { await sleep(500); await page.eval("document.querySelector('.end-again').click()"); await sleep(400); break; }
        if (await page.eval(`gen!==${g0}&&document.querySelector('#cheer').hidden&&window.__hint&&window.__hint.gen===gen`)) break;
      }
    }
  }
  report.errors = [...new Set(page.errors)];
  report.ok = report.runs.every(r => r.done) && !report.errors.length;
} finally { await page.close(); }
console.log(JSON.stringify(report, null, 1));
process.exit(report.ok ? 0 : 1);
