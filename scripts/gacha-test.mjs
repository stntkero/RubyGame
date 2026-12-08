// 扭蛋機＋貼紙簿的規則：不重複、先集普通再集閃亮亮、一頁集滿／全部集滿、星星不夠不能轉、存檔清理
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const src=read('js/gacha.js'),ctx=vm.createContext({});
vm.runInContext(src.slice(0,src.indexOf('/* ---------- 畫面'))+';Object.assign(this,{STICKER_PAGES,STICKERS,GACHA_PRICE,gachaClean,gachaPick,gachaSpin,gachaTier,gachaCount})',ctx);
const {STICKER_PAGES,STICKERS,GACHA_PRICE,gachaClean,gachaPick,gachaSpin,gachaTier,gachaCount}=ctx;
let seed=7;const rand=()=>((seed=seed*16807%2147483647)/2147483647);

assert.equal(STICKER_PAGES.length,6);assert.ok(STICKER_PAGES.every(p=>p.list.length===8));
assert.equal(new Set(STICKERS).size,48,'no duplicate stickers');
assert.equal(GACHA_PRICE,3);
// 每張貼紙、機器的圖都有登記（沒有圖時至少有 emoji）
const assets=read('js/assets.js');
for(const id of [...STICKERS,'gacha_machine','gacha_crank','gacha_book','gacha_icon'])assert.match(assets,new RegExp('\\b'+id+': \\{ emoji'),id);
// 配音都有
const lines=read('tools/voice/lines.mjs');
for(const s of ['轉轉看！','哇！新的貼紙！','閃亮亮的貼紙！','又一張！','這一頁集滿了！','貼紙簿全部集滿了！','星星不夠，再去玩遊戲吧'])assert.ok(lines.includes(`'${s}'`),s);
for(const s of src.matchAll(/say\('([^']+)'\)/g))assert.ok(lines.includes(`'${s[1]}'`),s[1]);

// 星星不夠：不扣、不給
{const st={stars:2,album:{}};assert.equal(gachaSpin(st,rand),null);assert.equal(st.stars,2);assert.deepEqual(st.album,{})}
// 集滿 48 張之前絕不重複；之後 48 次全部變閃亮亮；再之後只是多一張
for(let run=0;run<5;run++){
  const st={stars:1e6,album:{}};let pages=0,alls=0;
  for(let i=0;i<48;i++){
    const r=gachaSpin(st,rand);assert.ok(r.fresh&&!r.shiny,'first round never repeats');
    if(r.pageDone)pages++;if(r.allDone)alls++;
    assert.equal(st.album[r.id],1);assert.ok(Array.isArray(r.color)&&r.color.length===2);
  }
  assert.equal(pages,6,'every page completes exactly once');assert.equal(alls,1);
  assert.equal(gachaTier(st.album),2);assert.equal(st.stars,1e6-48*GACHA_PRICE);
  pages=0;alls=0;
  for(let i=0;i<48;i++){const r=gachaSpin(st,rand);assert.ok(r.fresh&&r.shiny,'then each one turns shiny once');if(r.pageDone)pages++;if(r.allDone)alls++}
  assert.equal(pages,6);assert.equal(alls,1);assert.ok(STICKERS.every(id=>st.album[id]===2));
  const r=gachaSpin(st,rand);assert.ok(!r.fresh&&r.shiny&&!r.pageDone&&!r.allDone);
}
// 已經開始集的那一頁比較容易出
{
  const album={};STICKER_PAGES[2].list.slice(0,6).forEach(id=>album[id]=1);
  let hit=0;for(let i=0;i<2000;i++)if(STICKER_PAGES[2].list.includes(gachaPick(album,rand)))hit++;
  assert.ok(hit>2000*.5,'nearly full page is favoured: '+hit);
  assert.ok(hit<2000,'other pages still come up');
}
// 存檔清理：不認得的、負數、字串都丟掉
assert.deepEqual(JSON.parse(JSON.stringify(gachaClean({stk_cake:2,stk_donut:'1',bogus:5,stk_bee:-1,stk_seal:NaN}))),{stk_cake:2,stk_donut:1});
assert.deepEqual(JSON.parse(JSON.stringify(gachaClean(null))),{});
assert.equal(gachaCount({stk_cake:2,stk_donut:1},STICKER_PAGES[1],2),1);
// 舊版貼紙存檔不動（只讀）
assert.ok(!/store\.set\('stickers'/.test(src));
// 返回手勢會先關貼紙簿
assert.ok(read('js/device.js').includes('if(albumOpen()){closeAlbum()'));
console.log('Gacha tests passed: no repeats, shiny round, page/all complete, price, save cleanup, voice lines.');
