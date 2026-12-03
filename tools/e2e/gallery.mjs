// 全部遊戲的截圖總覽：node tools/e2e/gallery.mjs 資料夾 [--diff 1] [--size 375x667] [--dark] [--only a,b] [--wait 2200]
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {launch, sleep} from './harness.mjs';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const [w, h] = opt('size', '375x667').split('x').map(Number), dir = a[0], only = opt('only', '');
mkdirSync(dir, {recursive: true});
const page = await launch({width: w, height: h, dark: a.includes('--dark')});
const bad = {};
try {
  await page.goto();
  const ids = only ? only.split(',') : await page.eval('CATALOG.map(g=>g.id)');
  for (const id of ids) {
    await page.eval('goHome()'); await page.start(id, +opt('diff', 1)); await sleep(+opt('wait', 2200));
    await page.shot(join(dir, id + '.png'));
    const au = await page.audit(); if (au.length) bad[id] = au;
  }
  console.log(JSON.stringify({audit: bad, errors: [...new Set(page.errors)]}, null, 1));
} finally { await page.close(); }
process.exit(0);
