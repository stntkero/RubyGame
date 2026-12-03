import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
// 翻翻樂的純邏輯：關卡表不會變簡單、每種剛好兩張、題材輪替、卡片夠大又填滿、照提示（和亂翻）一定玩得完
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const ctx=vm.createContext({GAMES:{},Math,encodeURIComponent});
vm.runInContext(read('js/assets.js')+'\n'+read('js/data.js')+'\n'+read('js/games/memory.js')+';this.A=ASSETS;this.T=THINGS;this.THEMES=MEM_THEMES;this.BACKS=MEM_BACKS',ctx);
const {memoryLevel,memoryDeal,memoryFit,memorySlots,memoryNext,memoryBackArt,GAMES,A,T,THEMES,BACKS}=ctx;
assert.equal(typeof GAMES.memory,'function');
let seed=11;const rand=()=>((seed=seed*16807%2147483647)/2147483647);

// 關卡表：張數只增不減、偷看時間只減不增；第一關 3 對，最多 10 對
let prev=null;
for(let L=2;L<=20;L++){
  const v=memoryLevel(L);
  if(prev)assert.ok(v.pairs>=prev.pairs&&v.preview<=prev.preview&&v.swaps>=prev.swaps&&v.alike>=prev.alike&&v.magic>=prev.magic,`L${L} must not get easier`);
  assert.ok(v.pairs>=3&&v.pairs<=10&&v.preview>=1000&&v.preview<=2000,'preview is 1-2 seconds');
  prev=v;
}
// 原本的關卡至少一樣多對
[3,4,4,5,6,6,7,7,8,8].forEach((n,i)=>assert.ok(memoryLevel(i+2).pairs>=n,`L${i+2} keeps at least the old number of pairs`));
assert.equal(memoryLevel(2).pairs,3);assert.ok(!memoryLevel(2).magic&&!memoryLevel(2).alike);

// 題材：每張圖都存在、都有名字可以念；除了小貓題材，同一題材裡不重複
const lines=new Set(GAMES.memory.lines);
for(const t of THEMES){
  const all=t.groups.flat();
  assert.ok(all.length>=9,t.id+' has enough pictures');
  assert.equal(new Set(all.map(f=>f[0])).size,all.length);
  for(const [id,n] of all){assert.ok(A[id]&&existsSync(new URL('../../'+A[id].img,import.meta.url)),id);assert.ok(n&&lines.has(n),n+' is listed');const th=T.find(x=>x.id===id);if(th)assert.equal(th.n,n)}
}
assert.ok(lines.has('露比')&&lines.has('換換位置！'));

// 發牌：每種剛好兩張、數量對、連續幾關題材都不同
let deals=0;
for(let L=2;L<=14;L++)for(let turn=0;turn<24;turn++){
  const lv=memoryLevel(L),{theme,cards}=memoryDeal(L,turn,rand),count={};deals++;
  assert.equal(cards.length,lv.pairs*2);
  cards.forEach(c=>count[c.id]=(count[c.id]||0)+1);
  assert.equal(Object.keys(count).length,lv.pairs);assert.ok(Object.values(count).every(n=>n===2));
  assert.equal(cards.filter(c=>c.magic).length,lv.magic?2:0);
  assert.notEqual(theme,memoryDeal(L,turn+1,rand).theme,'theme changes every level');
  const groups=THEMES.find(t=>t.id===theme).groups,used=groups.map(g=>g.filter(([id])=>count[id]).length);
  // 前面的關卡不會出現樣子像的兩種（小貓題材本來就像）
  if(!lv.alike&&theme!=='kitty')assert.ok(used.every(n=>n<=1),`L${L} ${theme} pictures are easy to tell apart`);
  if(lv.alike&&groups.some(g=>g.length>1))assert.ok(used.some(n=>n===2),'look-alikes from level 8');
  if(L<6)assert.notEqual(theme,'kitty');
  // 照提示玩：每步都合法，最多 2 倍張數就過關
  for(const wild of [0,.7]){
    const deck=cards.map(c=>({...c,gone:false}));let open=[],steps=0;
    while(deck.some(c=>!c.gone)){
      assert.ok(++steps<4000,'always finishes');
      let c=memoryNext(deck,open);
      assert.ok(c&&!c.gone&&!open.includes(c),'hint is a face-down card');
      if(open.length===1&&!wild)assert.equal(c.id,open[0].id,'hint finds the partner');
      if(rand()<wild){const free=deck.filter(x=>!x.gone&&!open.includes(x));c=free[Math.floor(rand()*free.length)]}
      open.push(c);
      if(open.length===2){if(open[0].id===open[1].id)open.forEach(x=>x.gone=true);open=[]}
    }
    if(!wild)assert.equal(steps,cards.length);
    assert.equal(memoryNext(deck,[]),undefined,'nothing left to hint');
  }
}
assert.ok(deals>=200);

// 排版：不重疊、不超出、夠大、填滿墊子；收藏格也不重疊
const boards=[[280,372],[327,440],[342,560],[712,730],[470,245],[640,800]];
for(const [W,H] of boards)for(let L=2;L<=12;L++){
  const n=memoryLevel(L).pairs*2,{w,h,spots,rows}=memoryFit(n,W,H,10);
  assert.equal(spots.length,n);assert.equal(rows.reduce((a,b)=>a+b),n);
  assert.ok(Math.max(...rows)-Math.min(...rows)<=1,'rows are even');
  assert.ok(w>=44&&h>=56,`${W}x${H} ${n} cards ${w}x${h}`);
  spots.forEach((a,i)=>{
    assert.ok(a.x>=-.5&&a.y>=-.5&&a.x+w<=W+.5&&a.y+h<=H+.5,'inside');
    spots.forEach((b,j)=>{if(j>i)assert.ok(Math.abs(a.x-b.x)>=w-.5||Math.abs(a.y-b.y)>=h-.5,'no overlap')});
  });
  assert.ok(n*(w+10)*(h+10)/((W+10)*(H+10))>=.62,`${W}x${H} L${L} fills ${(n*w*h/(W*H)).toFixed(2)}`);
}
for(let n=3;n<=10;n++)for(const [W,H] of [[190,76],[260,90],[112,160],[600,160]]){
  const s=memorySlots(n,W,H);assert.equal(s.length,n);
  s.forEach((a,i)=>{assert.ok(a.x-a.s/2>=-.5&&a.x+a.s/2<=W+.5&&a.y-a.s/2>=-.5&&a.y+a.s/2<=H+.5);s.forEach((b,j)=>{if(j>i)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=a.s-.5)})});
}
// 卡背：每種配色都不同，圖畫得出來
assert.ok(BACKS.length>=6);assert.equal(new Set(BACKS.map(b=>b.b)).size,BACKS.length);
for(const b of BACKS){const k=memoryBackArt(b);assert.ok(k.tile.startsWith('url("data:image/svg+xml,')&&!/undefined|NaN/.test(k.badge+decodeURIComponent(k.tile)))}

// 規矩：計時用 FX、不掛全域監聽、動畫名稱有前綴、只呼叫一次 done、念的句子都有列
const js=read('js/games/memory.js'),css=read('css/games/memory.css');
assert.ok(!/\bsetTimeout|\bsetInterval|requestAnimationFrame/.test(js));
assert.ok(!/(?:document|window)\.addEventListener/.test(js));
assert.equal((js.match(/\bdone\b/g)||[]).length,2,'done is used once');
for(const m of css.matchAll(/@keyframes ([\w-]+)/g))assert.ok(m[1].startsWith('memory-'));
for(const m of css.matchAll(/^\.([\w-]+)/gm))assert.ok(/^(g-memory|memory-)/.test(m[1]),'prefix '+m[1]);
for(const m of js.matchAll(/say\('([^']+)'\)/g))assert.ok(lines.has(m[1]),'missing line '+m[1]);
assert.match(css,/touch-action:none/);
console.log(`Memory tests passed: ${deals} deals, levels 2-20, layouts on ${boards.length} boards.`);
