// 扭蛋機＋貼紙簿的規則：不重複、先集普通再集閃亮亮、一頁集滿／全部集滿、星星不夠不能轉、存檔清理
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const src=read('js/gacha.js'),ctx=vm.createContext({});
vm.runInContext(src.slice(0,src.indexOf('/* ---------- 畫面'))+';Object.assign(this,{STICKER_PAGES,STICKERS,GACHA_PRICE,PACK_PRICE,PACK_SIZE,PACK_RATE,RARITY,BOOK1_IDS,BOOK2_IDS,packOpen,packRoll,gachaClean,gachaPick,gachaSpin,gachaTier,gachaCount})',ctx);
const {STICKER_PAGES,STICKERS,GACHA_PRICE,PACK_PRICE,PACK_SIZE,PACK_RATE,RARITY,BOOK1_IDS,BOOK2_IDS,packOpen,packRoll,gachaClean,gachaPick,gachaSpin,gachaTier,gachaCount}=ctx;
let seed=7;const rand=()=>((seed=seed*16807%2147483647)/2147483647);

assert.equal(STICKER_PAGES.length,12);assert.ok(STICKER_PAGES.every(p=>p.list.length===8));
const N=STICKERS.length;
assert.equal(N,96);assert.equal(new Set(STICKERS).size,N,'no duplicate stickers');
assert.equal(GACHA_PRICE,3);
// 每張貼紙、機器的圖都有登記（沒有圖時至少有 emoji）
const assets=read('js/assets.js');
for(const id of [...STICKERS,'gacha_machine','gacha_crank','gacha_book','gacha_icon'])assert.match(assets,new RegExp('\\b'+id+': \\{ emoji'),id);
// 配音都有
const lines=read('tools/voice/lines.mjs');
for(const s of ['轉轉看！','哇！新的貼紙！','閃亮亮的貼紙！','又一張！','這一頁集滿了！','貼紙簿全部集滿了！','金色的貼紙！','彩虹貼紙！好厲害！','星星不夠，再去玩遊戲吧'])assert.ok(lines.includes(`'${s}'`),s);
for(const s of src.matchAll(/say\('([^']+)'\)/g))assert.ok(lines.includes(`'${s[1]}'`),s[1]);

// 星星不夠：不扣、不給
{const st={stars:2,album:{}};assert.equal(gachaSpin(st,rand),null);assert.equal(st.stars,2);assert.deepEqual(st.album,{})}
// 扭蛋機（第一本 48 張）：集滿之前絕不重複；之後 48 次全部變閃亮亮（必出）；再之後只是多一張。卡包的貼紙不會從扭蛋機出來
const B1=BOOK1_IDS.length,P1=STICKER_PAGES.filter(p=>p.book===1).length;
assert.equal(B1,48);assert.equal(BOOK2_IDS.length,48);
for(let run=0;run<5;run++){
  const st={stars:1e6,album:{}};let pages=0,alls=0;
  for(let i=0;i<B1;i++){
    const r=gachaSpin(st,rand);assert.ok(r.fresh&&!r.shiny&&BOOK1_IDS.includes(r.id),'first round never repeats');
    if(r.pageDone)pages++;if(r.allDone)alls++;
    assert.equal(st.album[r.id],1);assert.ok(Array.isArray(r.color)&&r.color.length===2);
  }
  assert.equal(pages,P1,'every page completes exactly once');assert.equal(alls,1);
  assert.equal(gachaTier(st.album),2);assert.equal(st.stars,1e6-B1*GACHA_PRICE);
  pages=0;alls=0;
  for(let i=0;i<B1;i++){const r=gachaSpin(st,rand);assert.ok(r.fresh&&r.shiny,'then each one turns shiny once');if(r.pageDone)pages++;if(r.allDone)alls++}
  assert.equal(pages,P1);assert.equal(alls,1);assert.ok(BOOK1_IDS.every(id=>st.album[id]===2));
  const r=gachaSpin(st,rand);assert.ok(!r.fresh&&r.shiny&&!r.pageDone&&!r.allDone&&BOOK1_IDS.includes(r.id));
  assert.ok(BOOK2_IDS.every(id=>!st.album[id]),'machine never gives pack stickers');
}
// 第二台（第二本）：每頁 5 普通、2 金色、1 彩虹；5 顆星一次 4 張
for(const p of STICKER_PAGES.filter(p=>p.book===2)){
  const c=[0,0,0];p.list.forEach(id=>c[RARITY[id]]++);assert.deepEqual(c,[5,2,1],p.id);
}
assert.ok(BOOK1_IDS.every(id=>RARITY[id]===0));
assert.equal(PACK_PRICE,5);assert.equal(PACK_SIZE,4);assert.ok(Math.abs(PACK_RATE.reduce((a,b)=>a+b,0)-1)<1e-9);
{const st={stars:4,album:{}};assert.equal(packOpen(st,rand),null);assert.equal(st.stars,4);assert.deepEqual(st.album,{})}
{const st={stars:5*60,album:{}},seen=new Set();for(let k=0;k<60;k++)seen.add(packOpen(st).color.join());assert.ok(seen.size>=4,'big capsules come in different colours')}
// 稀有度機率：普通 70%、金色 24%、彩虹 6%（彩虹不是一定出）
{
  const hits=[0,0,0],T=60000;for(let i=0;i<T;i++)hits[RARITY[packRoll(rand)]]++;
  hits.forEach((h,k)=>assert.ok(Math.abs(h/T-PACK_RATE[k])<.01,'rate '+k+': '+h/T));
}
// 一直開到集滿：每顆 4 張、會重複、扣 5 顆星；普通的沒集滿前每顆至少一張新的，而且保底只補普通的；
// 普通的集滿以後就沒有保底（可能整顆都重複）；每一頁、整本各慶祝一次
{
  let opens=0,emptyAfter=0,rainbowSeen=0;
  for(let run=0;run<200;run++){
    const st={stars:1e6,album:{}};let pages=0,alls=0,n=0,dupes=0;const B2=STICKER_PAGES.filter(p=>p.book===2);
    while(!BOOK2_IDS.every(id=>st.album[id])){
      const before={...st.album},commonsLeft=BOOK2_IDS.some(id=>RARITY[id]===0&&!before[id]);
      const r=packOpen(st,rand);n++;
      assert.ok(r.pack&&r.cards.length===PACK_SIZE&&r.cards.every(c=>BOOK2_IDS.includes(c.id)&&c.rarity===RARITY[c.id]));
      assert.deepEqual(r.cards.map(c=>c.rarity),r.cards.map(c=>c.rarity).slice().sort(),'rarest flipped last');
      assert.equal(r.rarity,Math.max(...r.cards.map(c=>c.rarity)));
      const ids=r.cards.map(c=>c.id),fresh=r.cards.filter(c=>c.fresh);
      fresh.forEach(c=>assert.ok(!before[c.id]));
      assert.equal(new Set(fresh.map(c=>c.id)).size,fresh.length,'a sticker is new only once');
      for(const id of new Set(ids))assert.equal(st.album[id],(before[id]||0)+ids.filter(x=>x===id).length);
      if(commonsLeft)assert.ok(fresh.length>=1,'pity: at least one new while commons are missing');
      else if(!fresh.length)emptyAfter++;
      dupes+=PACK_SIZE-fresh.length;rainbowSeen+=r.cards.filter(c=>c.rarity===2).length;
      const newly=B2.filter(p=>p.list.every(id=>st.album[id])&&!p.list.every(id=>before[id])).length;
      assert.equal(r.pageDone,newly>0,'celebrate exactly when a page gets completed');pages+=newly;
      assert.equal(r.allDone,BOOK2_IDS.every(id=>st.album[id])&&!BOOK2_IDS.every(id=>before[id]));if(r.allDone)alls++;
      assert.ok(n<2000);
    }
    assert.equal(pages,6,'all six pages completed');assert.equal(alls,1);assert.ok(dupes>0,'can repeat');
    assert.equal(st.stars,1e6-n*PACK_PRICE);assert.ok(BOOK1_IDS.every(id=>!st.album[id]),'second machine never gives book-1 stickers');
    opens+=n;
  }
  assert.ok(emptyAfter>0,'no pity for gold/rainbow once commons are done');
  console.log('  big machine: average spins to finish book 2 =',Math.round(opens/200),'(',Math.round(opens/200)*PACK_PRICE,'stars )');
}
// 保底只補普通的：運氣最差（全部抽到同一張已經有的金色）也會換成一張還沒有的普通貼紙
{
  const gold=BOOK2_IDS.find(id=>RARITY[id]===1),album={[gold]:1};
  // rand 一直是 0.1 → 每張都是金色；0 → 同稀有度裡的第一張（就是已經有的那張）
  assert.equal(RARITY[packRoll(()=>0.1)],1,'rand 0.1 → gold');assert.equal(packRoll((k=>()=>[0.1,0][k++%2])(0)),gold,'then 0 → first gold');
  let j=0;const st={stars:5,album};const r=packOpen(st,()=>[0.1,0][j++%2]);
  assert.equal(r.cards.filter(c=>c.fresh).length,1);const f=r.cards.find(c=>c.fresh);
  assert.equal(RARITY[f.id],0,'pity gives a common');assert.ok(r.cards.filter(c=>c.rarity===1).length===3,'gold cards kept, a duplicate swapped');
}
// 已經集滿第一本（有些閃亮亮）的存檔：扭蛋機繼續出閃亮亮，卡包只出第二本；舊的次數保留
{
  const album={};BOOK1_IDS.forEach((id,i)=>album[id]=i%5?1:3);
  const st={stars:1e6,album:gachaClean(album)};assert.equal(gachaTier(st.album),2);
  const r=gachaSpin(st,rand);assert.ok(r.fresh&&r.shiny&&BOOK1_IDS.includes(r.id)&&st.album[r.id]===2);
  const q=packOpen(st,rand);assert.ok(q.cards.every(c=>BOOK2_IDS.includes(c.id))&&q.cards.some(c=>c.fresh));
  assert.ok(BOOK1_IDS.every((id,i)=>i%5?st.album[id]>=1:st.album[id]===3));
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
