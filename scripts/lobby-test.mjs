// 大廳排版：每一排都要剛好填滿，不留空格（不管幾款遊戲、幾欄）
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const lobby=read('js/lobby.js'),code=lobby.slice(lobby.indexOf('function lobbyCols('),lobby.indexOf('// 大廳的方塊重複使用'));
const ctx=vm.createContext({innerWidth:375,lobbyTab:'all'});
vm.runInContext(code,ctx);
const grid=n=>({dataset:{},style:{},children:Array.from({length:n},()=>({style:{},classList:{toggle(c,on){this.on=on}}}))});
for(const innerWidth of [320,375,667,768,1024])for(const lobbyTab of ['all','relax'])for(let n=1;n<=20;n++){
  Object.assign(ctx,{innerWidth,lobbyTab});
  const g=grid(n);ctx.fitGrid(g);
  const cols=g.dataset.cols;
  assert.ok(cols>=2&&cols<=4);
  let x=0;
  for(const t of g.children){
    const span=t.style.gridColumn?+t.style.gridColumn.split(' ')[1]:1;
    assert.equal(t.classList.on,span>1);
    x+=span;assert.ok(x<=cols,`${n} games, ${cols} columns: a row overflows`);
    if(x===cols)x=0;
  }
  assert.equal(x,0,`${n} games, ${cols} columns: the last row has a gap`);
}
// 難度：2026-12-09 整體往上推兩階（普通 4–8、挑戰 6–10、超級挑戰 8–12），每款遊戲的表都做到 L12
{const c=vm.createContext({});vm.runInContext(read('js/catalog.js')+';this.gameLevel=gameLevel',c);
  assert.deepEqual([1,2,3].map(d=>[0,4].map(r=>c.gameLevel(r,d))),[[4,8],[6,10],[8,12]]);
  assert.ok(read('js/main.js').includes('gameLevel(round,diff)'));}
// 商店的標題列樣式曾經在拆檔時不見（關閉鈕跑到左邊下一行）
const css=read('css/style.css')+read('css/lobby.css');
for(const cls of ['shop-header','shop-close','menu-sec','party-path','launch-disc','end-main'])assert.ok(css.includes('.'+cls+'{')||css.includes('.'+cls+','),'Missing style .'+cls);
// 瀏海安全區要寫在畫面上（body 是 fixed，寫在 :root 沒有用）
const screen=css.slice(css.indexOf('.screen{'));
assert.ok(screen.slice(0,screen.indexOf('}')).includes('env(safe-area-inset-top'));
// 歡呼、獎勵、派對卡片時不能按重來（會跳過獎勵）；獎勵畫面一出現遊戲就要停
const main=read('js/main.js'),end=lobby.slice(lobby.indexOf('function showEnd('),lobby.indexOf('function hideEnd('));
assert.ok(main.includes("if(!current||won||"),'Retry must be blocked after a win');
for(const s of ['gen++','relayout=null',"stage.innerHTML=''"])assert.ok(end.includes(s),'Reward panel must stop the game: '+s);
console.log('Lobby tests passed: rows always full, shell styles present, reward flow guards.');
