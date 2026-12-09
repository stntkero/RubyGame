// Before every deploy run: node scripts/bump-sw.mjs
const SW_VERSION = '20261209T185405892Z';
const CACHE_PREFIX = 'ruby-pwa-';
const CACHE_NAME = CACHE_PREFIX + SW_VERSION;
const APP_SHELL = [
  './index.html', './manifest.webmanifest',
  './css/style.css', './css/lobby.css', './css/gacha.css', './css/games/shop.css', './css/games/shadow.css', './css/games/memory.css',
  './css/games/color.css', './css/games/fire.css', './css/games/bandage.css', './css/games/maze.css', './css/games/feed.css',
  './css/games/puzzle.css', './css/games/pattern.css', './css/games/size.css', './css/games/hide.css', './css/games/pour.css',
  './css/games/screw.css', './css/games/merge.css', './css/games/mergeboard.css', './css/games/shelf.css', './css/games/pop.css',
  './css/games/link.css', './css/games/jam.css', './css/games/blocks.css', './css/games/hex.css', './css/games/slide.css',
  './css/games/tiles.css', './css/games/sleepy.css', './css/games/odd.css', './css/games/numball.css', './css/games/nummerge.css',
  './css/games/cards.css', './css/games/rocket.css', './css/games/hole.css', './css/games/tower.css', './css/games/candle.css',
  './css/games/garden.css', './css/games/sea.css', './js/voice-map.js', './js/core.js', './js/fx.js',
  './js/bgm.js', './js/assets.js', './js/data.js', './js/catalog.js', './js/games/bandage-spots.js',
  './js/games/shop.js', './js/games/shadow.js', './js/games/memory.js', './js/games/color.js', './js/games/fire.js',
  './js/games/bandage.js', './js/games/maze.js', './js/games/feed.js', './js/games/puzzle.js', './js/games/pattern.js',
  './js/games/size.js', './js/games/hide.js', './js/games/merge-core.js', './js/games/pour.js', './js/games/screw.js',
  './js/games/merge.js', './js/games/mergeboard.js', './js/games/shelf.js', './js/games/pop.js', './js/games/link.js',
  './js/games/jam.js', './js/games/blocks.js', './js/games/hex.js', './js/games/slide.js', './js/games/tiles.js',
  './js/games/sleepy.js', './js/games/odd.js', './js/games/numball.js', './js/games/nummerge.js', './js/games/cards.js',
  './js/games/rocket.js', './js/games/hole.js', './js/games/tower.js', './js/games/candle.js', './js/games/garden.js',
  './js/games/sea.js', './js/ruby.js', './js/home.js', './js/gacha.js', './js/device.js', './js/lobby.js', './js/main.js'
];

const FONT_CSS = 'fonts.googleapis.com', FONT_FILES = 'fonts.gstatic.com';
const abs = path => new URL(path, self.location.href).href;
const ORIGIN = self.location.origin, INDEX = abs('./index.html'), ROOT_PATH = new URL('./', self.location.href).pathname;
// 圖和配音：不在 APP_SHELL 裡，用到時或閒下來才存，更新時從舊版搬過來
const isMedia = url => url.origin === ORIGIN && /\.(?:webp|png|mp3)$/i.test(url.pathname);
const isFont = url => url.hostname === FONT_CSS || url.hostname === FONT_FILES;
const wait = ms => new Promise(ok => setTimeout(ok, ms));

// 一次最多 size 個一起做，不會一次吃光頻寬
async function pool(list, size, job) {
  const queue = list.slice();
  await Promise.all(Array.from({length: size}, async () => { while(queue.length) await job(queue.shift()); }));
}
// 抓一個檔案（低優先，不跟遊戲搶；一定跟伺服器確認過，沒變就不用重新下載）；斷線先重試，整個檔案都收到才算成功
async function grab(url, tries = 1) {
  for(let i = 1; ; i++) {
    try {
      // 字型用 cors 抓：拿得到狀態碼，不會把錯誤頁當字型存起來
      const response = await fetch(isFont(new URL(url)) ? new Request(url, {mode: 'cors', credentials: 'omit', priority: 'low'}) : new Request(url, {cache: 'no-cache', priority: 'low'}));
      if(!response.ok) throw Error(response.status + ' ' + url);
      await response.clone().arrayBuffer();
      return response;
    } catch(error) {
      if(i >= tries) throw error;
      await wait(700 * i);
    }
  }
}

/* ---------- 安裝：先把程式整套抓齊，再把舊版的圖和配音搬過來 ---------- */
// 剛部署的 20 分鐘內，CDN 可能新舊檔混在一起（每個檔案各自快取 10 分鐘）。
// 同一次部署的檔案時間幾乎一樣；差太多就這次先不裝，舊版照常能玩，下次再試
function checkSameDeploy(responses) {
  if(!/\.github\.io$/.test(new URL(INDEX).hostname)) return;
  const times = responses.map(r => Date.parse(r.headers.get('last-modified'))).filter(t => t > 0);
  const newest = Math.max(...times), oldest = Math.min(...times);
  if(newest - oldest > 5 * 60000 && Date.now() - newest < 20 * 60000) throw Error('Deploy is still spreading');
}
async function install() {
  const urls = APP_SHELL.map(abs), fresh = !await caches.has(CACHE_NAME);
  // 全部抓到才寫進快取：少一個檔案就整個不換版
  const files = await Promise.all(urls.map(url => grab(url, 3)));
  checkSameDeploy(files);
  const cache = await caches.open(CACHE_NAME);
  try { await Promise.all(files.map((file, i) => cache.put(urls[i], file))); }
  catch(error) { if(fresh) await caches.delete(CACHE_NAME); throw error; }
  try { await carryOver(cache); } catch(_) { /* 搬不完的之後再下載 */ }
}
// 伺服器上的檔案跟存的一樣嗎？（GitHub Pages 每次部署 ETag、時間都會變，只有大小能比）
async function changed(url, kept) {
  const head = await fetch(new Request(url, {method: 'HEAD', cache: 'no-store'}));
  if(head.status === 404) return 'gone';
  const now = +head.headers.get('content-length'), was = +kept.headers.get('content-length') || (await kept.clone().blob()).size;
  return head.ok && now > 0 && now !== was;
}
async function carryOver(cache) {
  const until = Date.now() + 60000, voices = await (await cache.match(abs('./js/voice-map.js'))).text();
  const names = (await caches.keys()).filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME).reverse();
  for(const name of names) {
    const old = await caches.open(name), requests = await old.keys();
    const css = requests.find(r => new URL(r.url).hostname === FONT_CSS), sheet = css && await old.match(css), fontText = sheet ? await sheet.clone().text() : '';
    await pool(requests, 12, async request => {
      const url = new URL(request.url);
      if(!isMedia(url) && !isFont(url)) return;
      // 已經不用的配音、字型不用搬，快取才不會越來越大
      if(/\/assets\/voice\//.test(url.pathname) && !voices.includes('"' + url.pathname.split('/').pop().replace('.mp3', '') + '"')) return;
      if(url.hostname === FONT_FILES && fontText && !fontText.includes(url.href)) return;
      const kept = await old.match(request);
      if(!kept || kept.type === 'opaque' || await cache.match(url.href)) return;
      let file = kept;
      if(isMedia(url) && Date.now() < until) {
        const news = await changed(url.href, kept).catch(() => false);
        if(news === 'gone') return;
        if(news) file = await grab(url.href, 2).catch(() => kept);
      }
      await cache.put(url.href, file);
    });
  }
}
self.addEventListener('install', event => { event.waitUntil(install()); });
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
    .map(key => caches.delete(key)))).then(() => self.clients && self.clients.claim()));
});

/* ---------- 頁面傳來的要求 ---------- */
// missing：哪些還沒存；fill：把這幾個存起來，回答存好幾個（頁面一小批一小批問，見 main.js）
async function missing(urls) {
  const have = new Set((await (await caches.open(CACHE_NAME)).keys()).map(r => r.url));
  return urls.filter(url => !have.has(url));
}
async function fill(urls) {
  const cache = await caches.open(CACHE_NAME);
  let saved = 0;
  await pool(urls.filter(u => isMedia(new URL(u)) || isFont(new URL(u))), 2, async url => {
    try { if(!await cache.match(url)) await cache.put(url, await grab(url)); saved++; } catch(_) { /* 斷線或空間不夠：下次再存 */ }
  });
  return saved;
}
self.addEventListener('message', event => {
  // 頁面在首頁時會請新版本立即接手
  if(event.data === 'skipWaiting') self.skipWaiting();
  const job = {missing, fill}[event.data && event.data.type], port = event.ports && event.ports[0];
  if(!job || !port || !Array.isArray(event.data.urls)) return;
  event.waitUntil(job(event.data.urls).then(answer => port.postMessage(answer), () => port.postMessage(null)));
});

/* ---------- 讀檔：快取優先；快取壞掉或被清掉時走網路 ---------- */
async function answer(key, load, later) {
  let cache = null, hit;
  try { cache = await caches.open(CACHE_NAME); hit = await cache.match(key, {ignoreVary: true}); } catch(_) { cache = null; }
  if(hit) return {hit};
  const response = await load();
  // 先把檔案交給頁面，存檔在背景做；空間不夠就不存
  if(cache && response.ok) later(cache.put(key, response.clone()).catch(() => {}));
  return {response};
}
self.addEventListener('fetch', event => {
  const request = event.request;
  if(request.method !== 'GET' || request.headers && request.headers.has('range')) return;
  const url = new URL(request.url);
  const extra = [];
  const later = work => extra.push(work);
  const reply = work => {
    event.respondWith(work);
    event.waitUntil(work.catch(() => {}).then(() => Promise.all(extra)));
  };
  if(isFont(url)) {
    const load = () => fetch(new Request(url.href, {mode: 'cors', credentials: 'omit'}));
    reply(answer(url.href, load, later).then(({hit, response}) => {
      // 字型檔的網址不會變；樣式表先用存的，背景再更新，離線也不會卡住畫面
      if(hit && url.hostname === FONT_CSS) later(load().then(r => r.ok && caches.open(CACHE_NAME).then(c => c.put(url.href, r))).catch(() => {}));
      return hit || response;
    }).catch(() => Response.error()));
    return;
  }
  if(url.origin !== ORIGIN) return;
  const page = request.mode === 'navigate', home = page && (url.pathname === ROOT_PATH || url.href.split(/[?#]/)[0] === INDEX);
  if(page && !home) {
    // 其他頁面不存；斷線時改開首頁
    reply(fetch(request).catch(async error => {
      const index = await caches.open(CACHE_NAME).then(cache => cache.match(INDEX)).catch(() => null);
      if(index) return index;
      throw error;
    }));
    return;
  }
  if(!home && !/\.(?:html|css|js|webp|png|mp3|webmanifest)$/i.test(url.pathname)) return;
  // 網址後面的 ?… 不算：首頁永遠用同一份，快取不會越存越多
  const key = home ? INDEX : url.origin + url.pathname;
  reply(answer(key, () => fetch(new Request(key, {cache: 'no-cache'})), later).then(({hit, response}) => hit || response));
});
