import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import './hints-test.mjs';
import './feed-test.mjs';
import './puzzle-test.mjs';
import './rescue-test.mjs';
import './hide-test.mjs';
import './home-test.mjs';
import './lobby-test.mjs';
import './reactions-test.mjs';
import './sw-test.mjs';
import './gacha-test.mjs';
import './audio-test.mjs';
import './bgm-test.mjs';
import './zoom-test.mjs';
import {readdirSync} from 'node:fs';

// 每款遊戲自己的測試：scripts/games/<id>-test.mjs
const gameTests=new URL('./games/',import.meta.url);
if(existsSync(gameTests))for(const f of readdirSync(gameTests).filter(f=>f.endsWith('-test.mjs')).sort())await import(new URL(f,gameTests));

const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const html=read('index.html');
const refs=[...html.matchAll(/<(?:link|script)\b[^>]*\b(?:href|src)="([^"]+)"/g)]
  .map(m=>m[1]).filter(p=>!/^https?:/.test(p));
function checkRef(ref){
  const exists=existsSync(fileURLToPath(new URL(ref,root)));
  if(!exists&&/^icons\/[^/]+\.png$/.test(ref)){console.warn(`Warning: pending PWA icon ${ref}`);return}
  assert.ok(exists,`Missing ${ref}`);
}
for(const ref of refs)checkRef(ref);
const scripts=refs.filter(p=>p.endsWith('.js'));
assert.equal(scripts.at(-1),'js/main.js');
assert.equal([...html.matchAll(/<script\b/g)].length,scripts.length);
assert.ok(!/<script\b(?![^>]*\bdefer\b)/.test(html),'Scripts must use defer');
assert.ok(!/type="module"/.test(html));
assert.match(html,/<link rel="manifest" href="manifest.webmanifest">/);
assert.match(html,/<link rel="apple-touch-icon" href="icons\/apple-touch-icon.png">/);
for(const name of ['capable','title','status-bar-style'])assert.ok(html.includes(`name="apple-mobile-web-app-${name}"`));
assert.ok(!html.includes('TODO: PWA'));
const manifest=JSON.parse(read('manifest.webmanifest'));
for(const [key,value] of Object.entries({name:'寶貝動動腦',short_name:'動動腦',start_url:'./',scope:'./',display:'standalone',orientation:'any',background_color:'#CDEBFF',theme_color:'#CDEBFF'}))assert.equal(manifest[key],value);
assert.deepEqual(manifest.icons,[
  {src:'icons/icon-192.png',sizes:'192x192',type:'image/png'},
  {src:'icons/icon-512.png',sizes:'512x512',type:'image/png'},
  {src:'icons/icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}
]);
manifest.icons.forEach(icon=>checkRef(icon.src));
const main=read('js/main.js');
assert.match(main,/location\.protocol\.startsWith\('http'\)/);
assert.match(main,/addEventListener\('load'/);
assert.match(main,/serviceWorker\.register\('\.\/sw.js'/);
// 新版只在首頁時接手並重新整理；遊戲中只做標記，回首頁才重新整理
assert.match(main,/if\(onHome\(\)\)location\.reload\(\);else reloadOnHome=true/);
assert.match(main,/if\(reloadOnHome\)location\.reload\(\)/);

const context=vm.createContext({});
vm.runInContext(read('js/assets.js')+'\n'+read('js/data.js'),context);
const result=vm.runInContext('({ASSETS,THINGS,SHOP,CHEERS,SMALL,RARE,PUZZLES,EMOJI_IDS,art})',context);
const {ASSETS,THINGS,SHOP,CHEERS,SMALL,RARE,PUZZLES,EMOJI_IDS,art}=result;
for(const [id,emoji,name] of [['fire_truck','🚒','消防車'],['ambulance','🚑','救護車'],['police_car','🚓','警車'],['helicopter','🚁','直升機']]){
  assert.equal(ASSETS[id].emoji,emoji);
  assert.ok(THINGS.some(it=>it.id===id&&it.e===emoji&&it.n===name));
}
const ids=[...THINGS,...SHOP].map(it=>it.id).concat([...CHEERS,...SMALL,...RARE,...PUZZLES]);
const pendingRescue=new Set(['fire_house','fire_tree','hurt_bunny','sick_bear','lost_puppy','lost_duckling','cat_on_cliff','sheep_on_island','done_happy']);
for(const id of ids)assert.ok(ASSETS[id],`Unregistered data id: ${id}`);
for(const it of [...THINGS,...SHOP])assert.equal(ASSETS[it.id].emoji,it.e);
for(const [id,asset] of Object.entries(ASSETS)){
  assert.match(id,/^[a-z][a-z0-9_]*$/);
  if(asset.img&&!pendingRescue.has(id))assert.ok(existsSync(new URL('../'+asset.img,import.meta.url)),`Missing image file for ${id}: ${asset.img}`);
  if(asset.img&&!asset.img.startsWith('assets/game/hide/'))assert.ok(existsSync(new URL('../'+asset.img,import.meta.url)),`Missing image file for ${id}: ${asset.img}`);
  assert.equal(ASSETS[EMOJI_IDS[asset.emoji]].emoji,asset.emoji,'Legacy emoji must map to a matching id');
  if(!asset.img)assert.equal(art(id),`<span class="emoji">${asset.emoji}</span>`);
}
for(const [id,emoji] of Object.entries({ruby:'🐱',fish:'🐟',bowl:'🥣',bell:'🔔'}))
  assert.equal(ASSETS[id].emoji,emoji);
assert.equal(EMOJI_IDS['🐱'],'cat','Ruby fallback must preserve legacy cat stickers');
assert.ok(scripts.includes('js/games/feed.js'));
// 遊戲目錄：每一款都有程式、樣式、圖示、分類，而且 id 不重複
const catalogCtx=vm.createContext({});
vm.runInContext(read('js/catalog.js'),catalogCtx);
const {CATALOG,CATS}=vm.runInContext('({CATALOG,CATS})',catalogCtx);
assert.equal(CATALOG.length,35);
assert.equal(new Set(CATALOG.map(g=>g.id)).size,CATALOG.length);
for(const g of CATALOG){
  assert.ok(scripts.includes(`js/games/${g.id}.js`),'Missing script '+g.id);
  assert.ok(refs.includes(`css/games/${g.id}.css`),'Missing css '+g.id);
  assert.ok(ASSETS[g.icon],'Unknown icon '+g.icon);
  assert.ok(CATS.some(c=>c.id===g.cat),g.id);
}
for(const c of CATS){assert.ok(ASSETS[c.icon]);assert.ok(CATALOG.some(g=>g.cat===c.id))}
assert.ok(scripts.includes('js/games/puzzle.js'));
assert.equal(ASSETS.puzzle.emoji,'🧩');
assert.ok(PUZZLES.length>=1&&PUZZLES.every(id=>ASSETS[id]&&ASSETS[id].img),'Every puzzle needs an image');
const gamesContext=vm.createContext({GAMES:{}});
for(const script of scripts.filter(p=>p.startsWith('js/games/')))vm.runInContext(read(script),gamesContext);
for(const g of CATALOG)assert.equal(typeof gamesContext.GAMES[g.id],'function',`Unregistered game: ${g.id}`);
for(const file of ['index.html',...scripts]){
  for(const m of read(file).matchAll(/(?:data-art="([a-z0-9_]+)"|\bart\('([a-z0-9_]+)'(?!\s*\+))/g))
    assert.ok(ASSETS[m[1]||m[2]],`Unknown asset ${m[1]||m[2]} in ${file}`);
}
ASSETS.dog.img='assets/img/dog.webp';
assert.match(art('dog','goods'),/^<img class="art goods".*alt="" draggable="false".*onerror="artFallback\(this\)">$/);
delete ASSETS.dog.img;
console.log(`Smoke test passed: ${refs.length} local references, ${Object.keys(ASSETS).length} assets, ${ids.length} data ids.`);
