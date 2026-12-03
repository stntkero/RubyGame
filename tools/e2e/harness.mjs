// 無頭瀏覽器測試工具（不需要安裝任何套件）：用本機的 Edge/Chrome ＋ DevTools 協定，送真的觸控事件
// 每次 launch() 都有自己的網頁伺服器和瀏覽器設定檔，可以同時開很多個
import http from 'node:http';
import {spawn, spawnSync} from 'node:child_process';
import {readFileSync, existsSync, mkdtempSync, rmSync, writeFileSync, statSync} from 'node:fs';
import {join, extname, dirname, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const BROWSERS = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
const MIME = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.json': 'application/json'};
export const sleep = ms => new Promise(r => setTimeout(r, ms));

function serve() {
  return new Promise(ok => {
    const s = http.createServer((req, res) => {
      const p = decodeURIComponent(new URL(req.url, 'http://x').pathname), f = join(ROOT, p === '/' ? 'index.html' : p);
      if (!resolve(f).startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, {'content-type': MIME[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store'});
      res.end(readFileSync(f));
    }).listen(0, '127.0.0.1', () => ok(s));
  });
}

export async function launch({width = 375, height = 667, dark = false, reduced = false, storage = {}} = {}) {
  const exe = BROWSERS.find(existsSync);
  if (!exe) throw new Error('No Edge/Chrome found');
  const server = await serve(), dir = mkdtempSync(join(tmpdir(), 'ruby-e2e-'));
  const proc = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--disable-extensions', '--mute-audio', '--hide-scrollbars',
    '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], {stdio: 'ignore'});
  const portFile = join(dir, 'DevToolsActivePort');
  // 電腦忙的時候瀏覽器可能要很久才開好，檔案也可能剛好被占用
  let port = '';
  for (let i = 0; i < 400 && !port; i++) { await sleep(100); try { port = readFileSync(portFile, 'utf8').split('\n')[0].trim(); } catch { /* not ready */ } }
  if (!port) throw new Error('browser did not start');
  let target;
  for (let i = 0; i < 300 && !target; i++) {
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch { /* not ready */ }
    if (!target) await sleep(100);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0; const waits = new Map(), errors = [], handlers = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) { const w = waits.get(m.id); waits.delete(m.id); if (w) m.error ? w[1](new Error(m.error.message)) : w[0](m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') errors.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 400));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 300));
    if (m.method === 'Network.responseReceived' && m.params.response.status >= 400 && !/favicon/.test(m.params.response.url)) errors.push(m.params.response.status + ' ' + m.params.response.url);
    handlers.forEach(h => h(m));
  };
  const send = (method, params = {}) => new Promise((ok, no) => { const n = ++id; waits.set(n, [ok, no]); ws.send(JSON.stringify({id: n, method, params})); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 2, mobile: true});
  await send('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 5});
  await send('Emulation.setEmulatedMedia', {features: [{name: 'prefers-color-scheme', value: dark ? 'dark' : 'light'}, {name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference'}]});
  const url = `http://localhost:${server.address().port}/`;
  // 字型在測試時不需要連外
  await send('Network.setBlockedURLs', {urls: ['*fonts.googleapis.com*', '*fonts.gstatic.com*']});
  if (Object.keys(storage).length) await send('Page.addScriptToEvaluateOnNewDocument', {source: `try{const s=${JSON.stringify(storage)};for(const k in s)if(localStorage.getItem(k)==null)localStorage.setItem(k,JSON.stringify(s[k]))}catch(e){}`});
  // 測試時不需要手機語音
  await send('Page.addScriptToEvaluateOnNewDocument', {source: 'window.__said=[];const __ss=window.speechSynthesis;if(__ss)__ss.speak=u=>window.__said.push(u.text)'});
  // Edge 會把自己換成另一個行程：記住真正的瀏覽器行程編號，關的時候整組關掉
  let browserPid = 0;
  try { browserPid = (await send('SystemInfo.getProcessInfo')).processInfo.find(p => p.type === 'browser')?.id || 0; } catch { /* 頁面層級的連線可能不提供 */ }
  if (!browserPid) {
    try {
      const v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(), b = new WebSocket(v.webSocketDebuggerUrl);
      await new Promise((ok, no) => { b.onopen = ok; b.onerror = no; });
      browserPid = await new Promise(ok => { b.onmessage = e => ok(JSON.parse(e.data).result?.processInfo?.find(p => p.type === 'browser')?.id || 0); b.send(JSON.stringify({id: 1, method: 'SystemInfo.getProcessInfo'})); });
      b.close();
    } catch { /* 拿不到就只用一般方式關 */ }
  }
  const page = {
    errors, url, width, height, send,
    async eval(expr) {
      const r = await send('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true});
      if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text) + '\n  in ' + expr.slice(0, 160));
      return r.result.value;
    },
    async goto(path = '') {
      await send('Page.navigate', {url: url + path});
      for (let i = 0; i < 100; i++) { await sleep(100); try { if (await page.eval("document.readyState==='complete'&&typeof startGame==='function'")) break; } catch { /* loading */ } }
      await sleep(300);
    },
    touch: (type, pts) => send('Input.dispatchTouchEvent', {type, touchPoints: pts.map(([x, y], i) => ({x: Math.round(x), y: Math.round(y), id: i + 1}))}),
    async tap(x, y) { await page.touch('touchStart', [[x, y]]); await sleep(40); await page.touch('touchEnd', []); await sleep(40); },
    // 沿著點拖曳，每段 step 毫秒
    async drag(pts, {seg = 160, hold = 60} = {}) {
      await page.touch('touchStart', [pts[0]]); await sleep(hold);
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(4, Math.round(seg / 16));
        for (let k = 1; k <= n; k++) { await page.touch('touchMove', [[ax + (bx - ax) * k / n, ay + (by - ay) * k / n]]); await sleep(seg / n); }
      }
      await sleep(hold); await page.touch('touchEnd', []); await sleep(40);
    },
    async shot(file) { const r = await send('Page.captureScreenshot', {format: 'png'}); writeFileSync(file, Buffer.from(r.data, 'base64')); return file; },
    resize: (w, h) => { page.width = w; page.height = h; return send('Emulation.setDeviceMetricsOverride', {width: w, height: h, deviceScaleFactor: 2, mobile: true}); },
    async start(game, diff = 1) {
      await page.eval(`(()=>{document.querySelector('[data-diff="${diff}"]').click();startGame('${game}')})()`);
      for (let i = 0; i < 40; i++) { await sleep(60); if (await page.eval("document.querySelector('#stage').children.length>0")) break; }
      await sleep(200);
    },
    // 現在畫面的排版檢查：超出畫面、太小的可點目標、重疊的上排
    audit: () => page.eval(`(()=>{
      const out=[],W=innerWidth,H=innerHeight;
      const vis=e=>{const s=getComputedStyle(e);if(s.visibility==='hidden'||s.display==='none'||+s.opacity===0)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
      for(const e of document.querySelectorAll('#stage *')){if(!vis(e))continue;if(e.closest('svg')&&e.tagName!=='svg')continue;const r=e.getBoundingClientRect();
        if(r.left<-3||r.right>W+3||r.bottom>H+3||r.top<-3)out.push('offscreen '+(e.className.baseVal??e.className)+' '+[r.left,r.top,r.right,r.bottom].map(Math.round))}
      for(const e of document.querySelectorAll('#stage button,#stage .piece,#stage [data-tap]')){if(!vis(e))continue;const r=e.getBoundingClientRect();if(Math.min(r.width,r.height)<40)out.push('small-target '+e.className+' '+Math.round(r.width)+'x'+Math.round(r.height))}
      const st=document.querySelector('#stage');if(st.scrollHeight>st.clientHeight+3)out.push('stage-overflow '+st.scrollHeight+'>'+st.clientHeight);
      return [...new Set(out)].slice(0,12)})()`),
    async close() { try { await Promise.race([send('Browser.close'), sleep(1500)]); ws.close(); } catch { /* closed */ } if (browserPid) spawnSync('taskkill', ['/PID', String(browserPid), '/T', '/F'], {stdio: 'ignore'}); proc.kill(); server.close(); server.closeAllConnections?.(); await sleep(400); try { rmSync(dir, {recursive: true, force: true}); } catch { /* locked */ } }
  };
  return page;
}

// 用遊戲自己給的「下一步」（idleHint）以真的觸控玩到過關。回傳 {done,moves,ms,stuck}
export async function playRound(page, {timeout = 90000, verbose = false, midShot = ''} = {}) {
  const t0 = Date.now(), startStars = await page.eval('stars');
  let moves = 0, idle = 0, lastKey = '', same = 0;
  while (Date.now() - t0 < timeout) {
    // 兩步之間截圖，不會干擾觸控座標
    if (midShot && Date.now() - t0 > 2500) { await page.shot(midShot); midShot = ''; }
    if (await page.eval('stars') > startStars) return {done: true, moves, ms: Date.now() - t0};
    const m = await page.eval(`(()=>{const h=window.__hint;if(!h||h.gen!==gen)return null;let p;try{p=h.next()}catch(e){return {err:String(e)}}
      if(!p)return null;const c=e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
      if(p.path)return {path:p.path.map(c),hold:p.hold};if(p.tap)return {tap:c(p.tap)};if(p.from&&p.to)return {path:[c(p.from),c(p.to)],hold:p.hold};return null})()`);
    if (m?.err) return {done: false, moves, ms: Date.now() - t0, stuck: 'hint threw ' + m.err};
    if (!m) { idle++; await sleep(50); if (idle > 300) return {done: false, moves, ms: Date.now() - t0, stuck: 'no hint for 15s'}; continue; }
    idle = 0; moves++;
    const key = JSON.stringify(m, (k, v) => typeof v === 'number' ? Math.round(v) : v); same = key === lastKey ? same + 1 : 0; lastKey = key;
    if (same > 40) return {done: false, moves, ms: Date.now() - t0, stuck: 'same move 40 times ' + key};
    if (verbose) console.log(key);
    if (m.tap) { await page.tap(...m.tap); await sleep(90); }
    else { await page.drag(m.path, {hold: m.hold || 60, seg: 150}); await sleep(90); }
  }
  return {done: false, moves, ms: Date.now() - t0, stuck: 'timeout'};
}
