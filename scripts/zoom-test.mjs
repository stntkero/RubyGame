// 畫面被放大時：第二根手指一碰就擋；真的放大了，手指都放開後自己縮回來（device.js）
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('../js/device.js',import.meta.url),'utf8').replace(/\r\n/g,'\n').split('/* 小孩的手指')[0];
assert.match(readFileSync(new URL('../css/style.css',import.meta.url),'utf8'),/^html\{[^}]*touch-action:manipulation/m,'整頁都不准點兩下放大');
let now=0,id=0;const timers=new Map(),on={},vvOn={},log=[];
const meta={c:'width=device-width, initial-scale=1, user-scalable=no',getAttribute(){return this.c},setAttribute(_,v){this.c=v;log.push(v)}};
const vv={scale:1,addEventListener(t,f){vvOn[t]=f}};
const ctx=vm.createContext({window:{visualViewport:vv},document:{querySelector:()=>meta,addEventListener(t,f){(on[t]??=[]).push(f)}},
  setTimeout(f,ms){timers.set(++id,{f,t:now+ms});return id},clearTimeout(i){timers.delete(i)}});
vm.runInContext(code,ctx);
const wait=ms=>{const end=now+ms;for(;;){let k=null;for(const [i,e] of timers)if(e.t<=end&&(!k||e.t<k[1].t))k=[i,e];if(!k)break;timers.delete(k[0]);now=k[1].t;k[1].f()}now=end};
const touch=(type,n)=>{let stopped=false;(on[type]||[]).forEach(f=>f({type,touches:{length:n},cancelable:true,preventDefault(){stopped=true}}));return stopped};
assert.equal(touch('touchstart',1),false,'一根手指照常');
assert.equal(touch('touchstart',2),true,'第二根手指一放上去就擋');
// 放大了，手指還在：不動；放開後自己縮回原本設定
vv.scale=2;vvOn.resize();wait(1000);assert.equal(log.length,0,'手指還在螢幕上不要動');
touch('touchend',0);wait(450);assert.match(meta.c,/maximum-scale=1/);vv.scale=1;wait(400);
assert.equal(meta.c,'width=device-width, initial-scale=1, user-scalable=no','縮回後恢復原本設定');
// 縮不回來（系統放大鏡）：最多試 3 次，不會一直閃
log.length=0;touch('touchstart',2);vv.scale=2;vvOn.resize();touch('touchend',0);wait(10000);
assert.equal(log.filter(c=>c.includes('maximum')).length,3);assert.equal(meta.c,'width=device-width, initial-scale=1, user-scalable=no');
touch('touchstart',1);touch('touchend',0);wait(1000);assert.equal(log.filter(c=>c.includes('maximum')).length,4,'再碰一下會再試');
console.log('Zoom tests passed: second finger blocked, auto unzoom after fingers lift, retry cap.');
