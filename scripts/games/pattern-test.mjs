import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
// 規律接龍的純邏輯：關卡表不會變簡單、每排對齊重複單位、缺口一定推得出來、選項一定有答案、版面夠大
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(read('js/assets.js')+'\n'+read('js/data.js')+'\n'+read('js/games/pattern.js')+';this.A=ASSETS;this.T=THINGS;this.COL=COLORS;this.ITEMS=PAT_ITEMS;this.SCENES=PAT_SCENES;this.BG=PAT_BG',ctx);
const {patternLevel,patternPer,patternMake,patternItems,patternRows,patternFit,GAMES,A,T,COL,ITEMS,SCENES,BG}=ctx;
assert.equal(typeof GAMES.pattern,'function');
let seed=7;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length,letters=t=>new Set(t).size;

// 關卡表
let prev=null;const order=['end','mix','any'];
for(let L=1;L<=20;L++){
  const v=patternLevel(L),now={len:avg(v.tpls.map(t=>t.length)),kinds:avg(v.tpls.map(letters)),gaps:v.gaps,mode:order.indexOf(v.mode),choices:v.choices,rows:v.maxRows,plain:v.units?0:1,alike:v.alike?1:0};
  if(prev)for(const k in now)assert.ok(now[k]>=prev[k]-1e-9,`L${L} ${k} must not get easier`);
  if(prev)assert.ok(v.beat<=prev.beat);
  assert.ok(v.gaps>=2&&v.gaps<=3,'2-3 gaps in every level');
  assert.ok(v.tpls.every(t=>letters(t)>=2&&letters(t)<=4&&t.length<=5));
  prev={...now,beat:v.beat};
}
assert.deepEqual([...patternLevel(2).tpls],['AB']);assert.equal(patternLevel(2).gaps,2);

// 題材：圖都在、名字都有列
const lines=new Set(GAMES.pattern.lines);
for(const [k,groups] of Object.entries(ITEMS)){
  const all=groups.flat();assert.ok(groups.length>=4&&all.length>=5,k);
  assert.equal(new Set(all.map(i=>i[0])).size,all.length);
  for(const [id,n] of all){
    assert.ok(A[id]&&existsSync(new URL('../../'+A[id].img,import.meta.url)),id);assert.ok(lines.has(n));
    const th=T.find(x=>x.id===id),c=COL.find(x=>'candy_'+x.k===id);if(th)assert.equal(th.n,n);if(c)assert.equal(c.n,n);
  }
}
assert.equal(new Set(SCENES.map(s=>s.id)).size,3);
for(const s of SCENES){assert.ok(s.sets.every(k=>ITEMS[k]));assert.equal(typeof BG[s.id],'function')}

// 出題
let made=0;
for(let L=2;L<=14;L++){
  const lv=patternLevel(L);
  for(const tpl of lv.tpls)for(const rows of [3,4])for(const wide of [false,true])for(let k=0;k<4;k++){
    const per=patternPer(tpl,wide),q=patternMake(tpl,rows,lv,rand,per);made++;
    assert.equal(per%tpl.length,0,'each row is a whole number of units');assert.ok(per>=3&&per<=6);
    assert.equal(q.seq.length,per*rows);assert.equal(q.letters,letters(tpl));
    // 上下對齊：同一欄都一樣
    q.seq.forEach((l,i)=>{assert.equal(l,q.seq[i%per]);assert.equal(l,q.seq[i%tpl.length])});
    assert.equal(q.gaps.length,lv.gaps);assert.equal(new Set(q.gaps).size,lv.gaps);
    assert.ok(q.gaps.every((g,i)=>g>=0&&g<q.n&&(!i||g>q.gaps[i-1])),'in reading order');
    if(lv.mode==='end')assert.ok(q.gaps.every(g=>g>=q.n-lv.gaps));
    // 至少一整排完整，看得出規律
    assert.ok(Array.from({length:rows},(_,r)=>r).some(r=>!q.gaps.some(g=>Math.floor(g/per)===r)),'one complete row');
    for(const sc of SCENES)for(const set of sc.sets){
      const {items,options}=patternItems(set,q.letters,lv,rand),ids=options.map(o=>o.id);
      assert.equal(items.length,q.letters);assert.equal(new Set(ids).size,ids.length,'no duplicate options');
      assert.ok(items.every(it=>ids.includes(it.id)),'every answer is on the tray');
      assert.ok(options.length>=3&&options.length<=4);
      if(q.letters<4)assert.equal(options.length,q.letters+1,'one extra choice');
      // 前面的關卡不會有樣子像的
      if(!lv.alike){const g=ITEMS[set].map(g=>g.filter(([id])=>ids.includes(id)).length);assert.ok(g.every(n=>n<=1)||ids.length>g.length,'easy to tell apart')}
      // 照提示：第一個還沒補的缺口配上正確的選項，走 gaps 步就完成
      const left=q.gaps.slice();let steps=0;
      while(left.length){const g=left.shift();assert.ok(options.find(o=>o.id===items[q.seq[g]].id));steps++}
      assert.equal(steps,lv.gaps);
    }
  }
}
assert.ok(made>=200);

// 版面：五種尺寸、每一關都放得下又夠大；背景畫得出來
const sizes=[[296,466],[351,565],[366,742],[744,922],[643,273]];
for(const [W,H] of sizes)for(let L=2;L<=12;L++){
  const lv=patternLevel(L);
  for(const tpl of lv.tpls)for(const sc of SCENES){
    const wide=W>H*1.15,per=patternPer(tpl,wide),rows=patternRows(per,lv,W,H),k=Math.max(3,Math.min(lv.choices,letters(tpl)+1));
    assert.ok(rows>=3&&rows<=lv.maxRows);
    const g=patternFit(W,H,per,rows,k,sc);
    assert.ok(g.p>=56,`${W}x${H} option ${g.p}`);assert.ok(g.cell>=40,`${W}x${H} L${L} ${tpl} cell ${g.cell}`);
    assert.ok(g.x0>=0&&g.x0*2+g.span*g.cell<=g.iw+.5,'row fits');
    assert.ok(g.bases[0]-g.cell*1.36>=-2&&g.bases.at(-1)<=g.ih+.5,'rows fit vertically');
    for(const b of [g.scene,g.tray])assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=W+.5&&b.y+b.h<=H,'panels fit');
    assert.ok(wide?g.scene.x+g.scene.w<g.tray.x:g.scene.y+g.scene.h<g.tray.y,'no overlap');
    assert.ok((g.scene.w*g.scene.h+g.tray.w*g.tray.h)/(W*H)>.9,'fills the screen');
    const inner=k*g.p+12*(k-1);if(!wide)assert.ok(inner<=W-8);
    for(let v=0;v<3;v++)assert.ok(!/undefined|NaN/.test(BG[sc.id](g,v)),sc.id+' background');
  }
}

// 規矩
const js=read('js/games/pattern.js'),css=read('css/games/pattern.css');
assert.ok(!/\bsetTimeout|\bsetInterval|requestAnimationFrame/.test(js));
assert.ok(!/(?:document|window)\.addEventListener/.test(js));
assert.equal((js.match(/\bdone\b/g)||[]).length,2,'done is used once');
assert.ok(/pointercancel/.test(js)&&/setPointerCapture/.test(js)&&/TAP_SLOP/.test(js)&&/DRAG_LIFT/.test(js)&&/touch-action:none/.test(css));
for(const m of css.matchAll(/@keyframes ([\w-]+)/g))assert.ok(m[1].startsWith('pattern-'));
for(const m of css.matchAll(/^\.([\w-]+)/gm))assert.ok(/^(g-pattern|pattern-|is-(train|worm|beads)$)/.test(m[1]),'prefix '+m[1]);
for(const m of js.matchAll(/say\('([^']+)'\)/g))assert.ok(lines.has(m[1]),'missing line '+m[1]);
console.log(`Pattern tests passed: ${made} puzzles, ${sizes.length} sizes x 3 scenes.`);
