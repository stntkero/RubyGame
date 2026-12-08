// 上線前總檢查：每一款遊戲用真觸控各玩一關。node tools/e2e/all.mjs [--diff 1] [--only a,b] [--size 375x667] [--dark] [--round 4]
import {launch, playRound, sleep} from './harness.mjs';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const [w, h] = opt('size', '375x667').split('x').map(Number), diffs = String(opt('diff', '1')).split(',').map(Number);
const startRound = +opt('round', 0);
const page = await launch({width: w, height: h, dark: a.includes('--dark')});
const bad = [];
try {
  await page.goto();
  const ids = opt('only') ? opt('only').split(',') : await page.eval('CATALOG.map(g=>g.id)');
  for (const diff of diffs) for (const id of ids) {
    const before = page.errors.length;
    await page.eval('goHome()'); await page.start(id, diff);
    if (startRound) { await page.eval('round=' + startRound + ';nextRound()'); await sleep(300); }
    await sleep(500);
    const audit = await page.audit(), r = await playRound(page, {timeout: 150000}), errors = page.errors.slice(before);
    const ok = r.done && !errors.length && !audit.some(x => /offscreen|overflow/.test(x));
    console.log(ok ? 'ok  ' : 'FAIL', id, 'd' + diff + (startRound ? ' L' + (startRound + diff * 2 + 2) : ''), Math.round(r.ms / 1000) + 's', r.moves + ' moves', r.stuck || '', audit.join('; '), errors.join('; '));
    if (!ok) bad.push(id + ':d' + diff);
  }
} finally { await page.close(); }
console.log(bad.length ? 'FAILED ' + bad.join(' ') : 'All games passed');
process.exit(bad.length ? 1 : 0);
