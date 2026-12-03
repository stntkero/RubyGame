// 截圖：node tools/e2e/shot.mjs 輸出.png [--size 375x667] [--dark] [--game id --diff 1] [--wait 毫秒] [--eval "JS"]
import {launch, sleep} from './harness.mjs';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const [w, h] = opt('size', '375x667').split('x').map(Number);
const page = await launch({width: w, height: h, dark: a.includes('--dark'), storage: JSON.parse(opt('storage', '{}'))});
try {
  await page.goto();
  if (opt('game')) await page.start(opt('game'), +opt('diff', 1));
  if (opt('eval')) console.log(JSON.stringify(await page.eval(opt('eval'))));
  await sleep(+opt('wait', 800));
  await page.shot(a[0]);
  if (page.errors.length) console.log('errors', [...new Set(page.errors)].join('\n'));
} finally { await page.close(); }
process.exit(0);
