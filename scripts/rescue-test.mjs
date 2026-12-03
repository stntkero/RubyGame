import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 救援大隊三款一起的檢查（細節在 scripts/games/fire、bandage、maze-test.mjs）：
// 都有註冊、關卡表越後面越難、離開遊戲會停、台詞有列出來、使用者先前的決定還在
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const ctx=vm.createContext({GAMES:{},Math});
for(const f of ['js/games/fire.js','js/games/bandage-spots.js','js/games/bandage.js','js/games/maze.js'])vm.runInContext(read(f),ctx);
const {fireLevel,bandageLevel,mazeLevel,GAMES}=ctx;
let prev={flames:0,hits:0,cuts:0,n:0};
for(let L=2;L<=14;L++){
  const f=fireLevel(L),b=bandageLevel(L),m=mazeLevel(L),n=m.w*m.h;
  assert.ok(f.flames>=prev.flames&&f.hits>=prev.hits&&b.cuts>=prev.cuts&&n>=prev.n,`L${L} must not get easier`);
  assert.ok(f.flames<=10&&b.cuts<=9&&n<=49);
  prev={flames:f.flames,hits:f.hits,cuts:b.cuts,n};
}
for(const id of ['fire','bandage','maze']){
  assert.equal(typeof GAMES[id],'function',id);
  assert.ok(GAMES[id].lines.length>=3,id+' voice lines');
  const js=read(`js/games/${id}.js`),css=read(`css/games/${id}.css`);
  // 計時都用 FX（離開遊戲自動停）；動畫名稱有自己的前綴；不掛全域監聽
  assert.ok(!/\bsetTimeout|\bsetInterval|requestAnimationFrame/.test(js),id+' must use FX timers');
  assert.ok(!/(?:document|window)\.addEventListener/.test(js),id+' no global listeners');
  for(const m of css.matchAll(/@keyframes ([\w-]+)/g))assert.ok(m[1].startsWith(id+'-'),m[1]);
  for(const m of css.matchAll(/^\.([\w-]+)/gm))assert.ok(m[1].startsWith('g-'+id)||m[1].startsWith('is-'),'prefix '+m[1]);
  // 每個念出來的固定句子都有列在 lines
  for(const m of js.matchAll(/say\('([^']+)'\)/g))assert.ok(GAMES[id].lines.includes(m[1]),'missing line '+m[1]);
  assert.ok(/pointercancel/.test(js)&&/setPointerCapture/.test(js)&&/touch-action:none/.test(css),id+' input rules');
  assert.equal((js.match(/FX\.after\(\d+,done\)/g)||[]).length,1,id+' calls done once');
}
console.log('Rescue mini-game tests passed: level tables, lifecycle rules, voice lines.');
