import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 救護車 OK 繃的純邏輯：關卡、步驟順序、想要的花色、傷口位置；還有使用者指定的「沒有框也沒有光圈」
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const ctx=vm.createContext({GAMES:{},Math});
for(const f of ['js/assets.js','js/data.js','js/games/bandage-spots.js','js/games/bandage.js'])vm.runInContext(read(f),ctx);
const {bandageLevel,bandageSteps,bandageWants,bandagePatient,bandageStrip,GAMES}=ctx;
const {SPOTS,PATIENTS,STEPS,KINDS,TOOLS,BODY,ROOMS,TREATS,SAY,ASSETS,THINGS,NUMS}=vm.runInContext('({SPOTS:BANDAGE_SPOTS_BY,PATIENTS:BANDAGE_PATIENTS,STEPS:BANDAGE_STEPS,KINDS:BANDAGE_KINDS,TOOLS:BANDAGE_TOOLS,BODY:BANDAGE_BODY,ROOMS:BANDAGE_ROOMS,TREATS:BANDAGE_TREATS,SAY:BANDAGE_SAY,ASSETS,THINGS,NUMS})',ctx);
assert.equal(typeof GAMES.bandage,'function');
const rng=s=>()=>((s=s*16807%2147483647)/2147483647);

// 關卡：第一關只有兩個傷口、只貼 OK 繃；越後面越多步驟
{const v=bandageLevel(2);assert.deepEqual({...v},{cuts:2,extras:0,match:false})}
let prev={cuts:0,extras:0,match:false};
for(let L=2;L<=20;L++){
  const v=bandageLevel(L);
  assert.ok(v.cuts>=prev.cuts&&v.extras>=prev.extras&&+v.match>=+prev.match,`L${L} must not get easier`);
  assert.ok(v.cuts<=5&&v.extras<=STEPS.length-1);
  prev=v;
}
assert.deepEqual({...bandageLevel(12)},{...bandageLevel(40)});
assert.equal(bandageLevel(5).match,false);assert.equal(bandageLevel(8).match,true);

// 步驟：一定有貼 OK 繃、順序固定、數量對、會換花樣
for(let seed=1;seed<=240;seed++){
  const r=rng(seed*53),n=seed%5,s=bandageSteps(n,[],r);
  assert.equal(s.length,n+1);assert.ok(s.includes('plaster'));assert.equal(new Set(s).size,s.length);
  assert.deepEqual([...s],[...STEPS].filter(k=>s.includes(k)),'fixed order');
  if(s.includes('clean'))assert.ok(s.indexOf('clean')<s.indexOf('plaster'),'wash before the plaster');
  if(s.includes('treat'))assert.equal(s.at(-1),'treat');
}
for(let seed=1;seed<=60;seed++){const a=bandageSteps(1,[],rng(seed*7)),b=bandageSteps(1,a,rng(seed*11));assert.notDeepEqual([...a],[...b],'next round does something else')}
// 想要的花色：在範圍內、不連續同一種
for(let seed=1;seed<=200;seed++){
  const w=bandageWants(2+seed%4,3,rng(seed*17));
  assert.equal(w.length,2+seed%4);w.forEach((k,i)=>{assert.ok(k>=0&&k<3);if(i)assert.notEqual(k,w[i-1])});
}
assert.deepEqual([...bandageWants(3,1,rng(5))],[0,0,0]);

// 每隻小病人（一般圖和受傷版）都至少有兩個傷口位置，而且在圖裡面；傷口不在臉上
for(const id of PATIENTS){
  assert.ok(SPOTS[id]?.length>=2,id+' needs boo-boo spots');
  assert.ok(SPOTS['patient_'+id]?.length>=5,id+' needs five spots for the last level');
  const p=bandagePatient(id);
  assert.equal(p.pic,'patient_'+id,'crying picture first');assert.equal(p.happy,'patient_'+id+'_happy');
  assert.equal(p.spots,SPOTS['patient_'+id],'uses BANDAGE_SPOTS_BY');
  for(const [x,y] of p.spots)assert.ok(Math.hypot(x-BODY[id].mouth[0],(y-BODY[id].mouth[1]))>14,id+' wound must not be on the face');
  for(const k of ['mouth','chest'])for(const v of BODY[id][k])assert.ok(v>20&&v<90);
  assert.ok(THINGS.some(t=>t.id===id));
}
for(const [id,list] of Object.entries(SPOTS))for(const [x,y] of list)assert.ok(x>=5&&x<=95&&y>=5&&y<=95,id+' spot inside picture');

// 美術資料
assert.ok(KINDS.length>=3&&ROOMS.length>=4);
KINDS.forEach((_,k)=>{const s=bandageStrip(k);assert.ok(/<svg/.test(s)&&!/undefined|NaN/.test(s))});
for(const s of STEPS)if(s!=='plaster'){assert.ok(TOOLS[s],s);assert.ok(s==='treat'||/<svg/.test(TOOLS[s].svg))}
for(const t of TREATS)assert.ok(ASSETS[t],t);
for(const r of ROOMS)assert.ok(r.wall&&r.bed&&r.tray&&r.balloon.length===3);

// 台詞都有列出來，才會有配音
for(const id of PATIENTS)assert.ok(GAMES.bandage.lines.includes(THINGS.find(t=>t.id===id).n+'受傷了，幫牠貼OK繃'));
for(let n=1;n<=5;n++)assert.ok(GAMES.bandage.lines.includes(n===2?'二':NUMS[n-1]));
for(const s of [...Object.values(SAY),'不痛不痛了！謝謝救護車！'])assert.ok(GAMES.bandage.lines.includes(s));

// 使用者指定：傷口沒有框、沒有光圈（連一下下的光圈特效也不要）
const css=read('css/games/bandage.css');
for(const m of css.matchAll(/([^{}]*g-bandage-(?:cut|sore)[^{}]*)\{([^}]*)\}/g))assert.ok(!/border:|outline|box-shadow|radial-gradient|::before|::after/.test(m[1]+m[2]),'no frame or halo on wounds: '+m[1]);
const js=read('js/games/bandage.js'),stick=js.slice(js.indexOf('function stick('),js.indexOf('function finish('));
assert.ok(!/FX\.ring/.test(stick),'no halo when the plaster lands');
console.log('bandage tests passed');
