// 泡泡連線：按住一顆泡泡，沿著旁邊同色的拖過去（八個方向），放開就一顆一顆啵掉、飛到上面的圈圈
/* ---------- 關卡表 ---------- */
// w×h：格盤；kinds：幾種顏色；goals：要收集幾種；each：一種收幾顆
function linkLevel(L){
  if(L<3)return {w:4,h:5,kinds:3,goals:2,each:8};
  if(L<4)return {w:4,h:5,kinds:3,goals:3,each:8};
  if(L<5)return {w:5,h:6,kinds:4,goals:2,each:12};
  if(L<6)return {w:5,h:6,kinds:4,goals:3,each:10};
  if(L<7)return {w:5,h:6,kinds:4,goals:3,each:11};
  if(L<8)return {w:5,h:7,kinds:4,goals:3,each:12};
  if(L<9)return {w:6,h:7,kinds:5,goals:3,each:13};
  if(L<10)return {w:6,h:7,kinds:5,goals:3,each:14};
  if(L<11)return {w:6,h:7,kinds:5,goals:4,each:11};
  if(L<12)return {w:6,h:7,kinds:5,goals:4,each:12};
  return {w:6,h:7,kinds:6,goals:4,each:12};
}
// 橫的手機：矮一點、寬一點，泡泡才夠大
function linkWide(lv){const h=Math.min(5,lv.w);return {...lv,h,w:Math.round(lv.w*lv.h/h)}}
const LINK_BOMB=10,LINK_RAINBOW=11;   // 特殊泡泡；0～5 是六種顏色，-1 空格，-2 不能用

/* ---------- 規則（純函式）：格盤 g 是 w×h 的陣列，0 在左上角 ---------- */
function linkNear(w,h,i){
  const x=i%w,y=Math.floor(i/w),out=[];
  for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]){
    const a=x+dx,b=y+dy;
    if(a>=0&&b>=0&&a<w&&b<h)out.push(a+b*w);
  }
  return out;
}
// 這條線是什麼顏色（全是特殊泡泡就還沒決定：-1）
function linkColor(vals){const v=vals.find(x=>x<6);return v===undefined?-1:v}
// 線可不可以接到第 i 格：沒連過、貼著最後一顆、同色或特殊泡泡
function linkCan(g,w,h,path,i){
  if(g[i]<0||path.includes(i))return false;
  if(!path.length)return true;
  const c=linkColor(path.map(p=>g[p]));
  return linkNear(w,h,path.at(-1)).includes(i)&&(g[i]>5||c<0||g[i]===c);
}
// 手指滑太快跳過一顆：中間剛好有一顆接得起來就一起連
function linkReach(g,w,h,path,i){
  if(linkCan(g,w,h,path,i))return [i];
  if(!path.length||path.includes(i))return [];
  const mid=linkNear(w,h,path.at(-1)).find(m=>linkCan(g,w,h,path,m)&&linkCan(g,w,h,[...path,m],i));
  return mid===undefined?[]:[mid,i];
}
// 放開以後會啵掉哪些格：[[格子,第幾個],…]，線上的先啵，特殊泡泡再往外炸（碰到別的特殊泡泡就接著炸）
function linkClear(g,w,h,path,want){
  const out=new Map(path.map((p,k)=>[p,k])),color=linkColor(path.map(p=>g[p])),main=color<0?linkMain(g,want):color;
  for(const [p,d] of out){
    const from=Math.max(d,path.length-1);
    if(g[p]===LINK_BOMB)for(const q of linkNear(w,h,p)){if(g[q]>=0&&!out.has(q))out.set(q,from+1)}
    else if(g[p]===LINK_RAINBOW)g.forEach((v,q)=>{if(v===main&&!out.has(q))out.set(q,from+1+Math.round(Math.hypot(q%w-p%w,Math.floor(q/w)-Math.floor(p/w))/2))});
  }
  return [...out].sort((a,b)=>a[1]-b[1]);
}
// 彩虹吃哪一色：還缺的顏色裡最多的；都不缺就挑最多的
function linkMain(g,want){
  const n=Array(6).fill(0);g.forEach(v=>{if(v>=0&&v<6)n[v]++});
  const score=c=>n[c]?n[c]+(want[c]>0?100:0):-1;
  return [0,1,2,3,4,5].reduce((a,c)=>score(c)>score(a)?c:a,0);
}
// 從 start 出發、同色、最長到 cap 的一條路
function linkPath(g,w,h,start,cap){
  let best=[start],steps=0;
  const go=p=>{
    if(p.length>best.length)best=p;
    if(best.length>=cap||steps++>300)return;
    for(const q of linkNear(w,h,p.at(-1)))if(g[q]===g[start]&&!p.includes(q))go([...p,q]);
  };
  go([start]);return best;
}
// 還有沒有得連
function linkAny(g,w,h,min){return g.some((v,i)=>v>5||(v>=0&&linkPath(g,w,h,i,min).length>=min))}
// 補滿空格（-1）：有一點機會跟旁邊同色、缺的顏色多給一點；補完一定有得連，試不出來回傳 null
function linkFill(g,w,h,colors,want,min,rand=Math.random){
  const any=a=>a[Math.floor(rand()*a.length)];
  for(let t=0;t<30;t++){
    const out=g.slice();
    for(let i=out.length-1;i>=0;i--){
      if(out[i]!==-1)continue;
      const near=linkNear(w,h,i).map(q=>out[q]).filter(v=>v>=0&&v<6),miss=colors.filter(c=>want[c]>0);
      out[i]=near.length&&rand()<.2?any(near):miss.length&&rand()<.35?any(miss):any(colors);
    }
    if(linkAny(out,w,h,min))return out;
  }
  return null;
}
// 開場：要收集的顏色裡有一條三顆以上，但沒有哪一團大到一條線就收完
function linkMake(lv,colors,want,min,rand=Math.random){
  for(;;){
    const g=linkFill(Array(lv.w*lv.h).fill(-1),lv.w,lv.h,colors,want,min,rand);
    if(!g)continue;
    const long=[];
    for(let i=0;i<g.length;i++){const n=linkPath(g,lv.w,lv.h,i,9).length;if(n>=9)break;long.push(n)}   // 一看到太長的就換一盤，不用算完
    if(long.length===g.length&&g.some((v,i)=>want[v]>0&&long[i]>=3))return g;
  }
}
// 洗牌：回傳每一格換成原本的哪一格，換完一定有得連
function linkShuffle(g,w,h,min,rand=Math.random){
  for(let t=0;t<60;t++){
    const at=g.map((_,i)=>i);
    for(let i=at.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[at[i],at[j]]=[at[j],at[i]]}
    if(linkAny(at.map(i=>g[i]),w,h,min))return at;
  }
  // 還是沒有：把數量最多的顏色排在最前面一排
  const c=linkMain(g,Array(6).fill(0));
  return g.map((_,i)=>i).sort((a,b)=>(g[b]===c)-(g[a]===c));
}
// 下一條怎麼連：特殊泡泡 → 還缺的顏色裡最長的 → 隨便最長的；回傳格子順序，一格就是點一下
function linkBest(g,w,h,want,min,cap=5){
  let best=[],top=0;
  g.forEach((v,i)=>{
    if(v<0)return;
    const p=v>5?[i]:linkPath(g,w,h,i,cap);
    if(v<6&&p.length<min)return;
    const hit=v>5?linkClear(g,w,h,p,want).filter(([q])=>want[g[q]]>0).length:want[v]>0?Math.min(p.length,want[v]):0;
    const score=hit*2+p.length*.1+(v>5?.5:0);
    if(score>top){top=score;best=p}
  });
  return best;
}

/* ---------- 美術：果凍泡泡，每一色有自己的頭頂和表情；被連到會笑 ---------- */
const LINK_KINDS=[
  {c:'#FF6F87',l:'#FFC9D2',d:'#E0405F',orb:'orb_1'},{c:'#FFCB45',l:'#FFF2B8',d:'#F0A21C',orb:'orb_2'},{c:'#55B8FF',l:'#CBEBFF',d:'#2488DE',orb:'orb_7'},
  {c:'#66D487',l:'#D2F8D8',d:'#34A85C',orb:'orb_3'},{c:'#AE86FF',l:'#E7DBFF',d:'#7C4FE0',orb:'orb_4'},{c:'#FF9F52',l:'#FFE0C0',d:'#EB7420',orb:'orb_6'}
];
const LINK_BODY='M50 14C76 14 93 32 93 56C93 80 76 96 50 96C24 96 7 80 7 56C7 32 24 14 50 14Z';
const LINK_EYES='<g class="lk-eye"><ellipse cx="33" cy="54" rx="6.4" ry="7.6"/><ellipse cx="67" cy="54" rx="6.4" ry="7.6"/><g fill="#fff"><circle cx="30.8" cy="50.6" r="2.7"/><circle cx="64.8" cy="50.6" r="2.7"/><circle cx="35.4" cy="57.4" r="1.4"/><circle cx="69.4" cy="57.4" r="1.4"/></g></g>';
const LINK_ARC='fill="none" stroke="#2F3A68" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"';
const LINK_MOUTH='fill="#D93A63" stroke="#2F3A68" stroke-width="3.4" stroke-linejoin="round"';
// [身體後面的耳朵, 身體前面的頭飾, 身上的花紋, 平常的嘴]
const LINK_LOOK=[
  ['','<path d="M50 27Q38 30 25 20Q37 17 40 8Q47 14 50 3Q53 14 60 8Q63 17 75 20Q62 30 50 27Z" fill="#7FD48A"/>','<g fill="#FFE7A8" opacity=".9"><ellipse cx="20" cy="43" rx="2" ry="3"/><ellipse cx="80" cy="43" rx="2" ry="3"/><ellipse cx="50" cy="40" rx="2" ry="3"/><ellipse cx="30" cy="83" rx="2" ry="3"/><ellipse cx="70" cy="83" rx="2" ry="3"/><ellipse cx="50" cy="88" rx="2" ry="3"/></g>',`<path d="M42 66Q50 78 58 66Z" ${LINK_MOUTH}/>`],
  ['','<path d="M50 24V15" fill="none"/><path d="M50 0L53.6 8 62 9 55.8 14.6 57.6 23 50 18.6 42.4 23 44.2 14.6 38 9 46.4 8Z" fill="#FFF3B0"/>','',`<path d="M39 65Q50 82 61 65Q50 69 39 65Z" ${LINK_MOUTH}/>`],
  ['<path d="M50 1Q63 13 70 24H30Q37 13 50 1Z"/>','','<g fill="none" stroke="#fff" stroke-width="2.6" opacity=".65"><circle cx="76" cy="38" r="4.5"/><circle cx="21" cy="74" r="3.6"/><circle cx="66" cy="84" r="3"/></g>',`<ellipse cx="50" cy="69" rx="4.6" ry="5.6" ${LINK_MOUTH}/>`],
  ['','<path d="M50 24V14" fill="none"/><path d="M50 15Q32 17 27 3Q47 0 50 15Z" fill="#B5F0A2"/><path d="M50 15Q68 17 73 3Q53 0 50 15Z" fill="#8FE08A"/>','',`<path d="M40 66Q50 76 60 66" ${LINK_ARC}/>`],
  ['<path d="M13 46L15 8Q16 4 20 7L42 22Z"/><path d="M87 46L85 8Q84 4 80 7L58 22Z"/><path d="M19 30L20 15L31 23Z" fill="#FFC1DB" stroke="none"/><path d="M81 30L80 15L69 23Z" fill="#FFC1DB" stroke="none"/>','','',`<path d="M38 67Q44 75 50 67Q56 75 62 67" ${LINK_ARC}/>`],
  ['<circle cx="20" cy="23" r="15"/><circle cx="80" cy="23" r="15"/><circle cx="20" cy="23" r="7" fill="#FFE0C0" stroke="none"/><circle cx="80" cy="23" r="7" fill="#FFE0C0" stroke="none"/>','','<g fill="none" stroke="#D85F12" stroke-width="5" stroke-linecap="round" opacity=".55"><path d="M50 20V32M40 22L41 30M60 22L59 30"/></g>',`<path d="M42 65H58Q57 80 50 80Q43 80 42 65Z" fill="#FF8FA8" stroke="#2F3A68" stroke-width="3.4" stroke-linejoin="round"/>`]
];
function linkJelly(v){
  const [back,front,marks,mouth]=LINK_LOOK[v],k=LINK_KINDS[v],cheek='fill="#FF6E93" opacity=".55"';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="${k.c}" stroke="#2F3A68" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round">${back}<path d="${LINK_BODY}" fill="url(#lkg${v})"/></g>${marks}
<path d="M16 66A36 34 0 0 0 84 66A37 24 0 0 1 16 66Z" fill="#fff" opacity=".22"/><path d="M17 44Q22 27 39 22" fill="none" stroke="#fff" stroke-width="7.5" stroke-linecap="round" opacity=".92"/><circle cx="15.5" cy="54" r="3.2" fill="#fff" opacity=".9"/>
<g stroke="#2F3A68" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${front}</g>
<ellipse cx="22" cy="66" rx="6" ry="4" ${cheek}/><ellipse cx="78" cy="66" rx="6" ry="4" ${cheek}/>
<g class="lk-calm" fill="#2F3A68">${LINK_EYES}${mouth}</g><g class="lk-joy"><path d="M25 57Q33 46 41 57M59 57Q67 46 75 57" ${LINK_ARC}/><path d="M37 64Q50 69 63 64Q60 84 50 84Q40 84 37 64Z" ${LINK_MOUTH}/></g></svg>`;
}
const LINK_DEFS='<svg class="lk-defs" aria-hidden="true"><defs>'+LINK_KINDS.map((k,v)=>`<radialGradient id="lkg${v}" cx=".36" cy=".3" r=".78"><stop stop-color="${k.l}"/><stop offset=".5" stop-color="${k.c}"/><stop offset="1" stop-color="${k.d}"/></radialGradient>`).join('')+
  '<radialGradient id="lkgb" cx=".36" cy=".3" r=".8"><stop stop-color="#FFE3F0"/><stop offset=".5" stop-color="#FF8FBF"/><stop offset="1" stop-color="#E0508F"/></radialGradient></defs></svg>';
// 爆爆泡泡：裡面有星星的果凍球；彩虹泡泡：轉來轉去的彩虹
const LINK_SPECIAL={
  [LINK_BOMB]:`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="53" r="43" fill="url(#lkgb)" stroke="#2F3A68" stroke-width="4.6"/><path d="M50 18L60 40 84 42.5 66 58.5 71 82 50 70 29 82 34 58.5 16 42.5 40 40Z" fill="#FFE27A" stroke="#2F3A68" stroke-width="4" stroke-linejoin="round"/><path d="M15 46Q20 27 37 19" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><g fill="#2F3A68"><ellipse cx="42" cy="50" rx="3.6" ry="4.8"/><ellipse cx="58" cy="50" rx="3.6" ry="4.8"/></g><path d="M43.5 57Q50 67 56.5 57Z" ${LINK_MOUTH}/><g class="lk-orbit" fill="#FFF6C4" stroke="#2F3A68" stroke-width="3" stroke-linejoin="round">${[[94,22],[6,84]].map(([x,y])=>`<path d="M${x} ${y-13}L${x+4} ${y-4} ${x+13} ${y} ${x+4} ${y+4} ${x} ${y+13} ${x-4} ${y+4} ${x-13} ${y} ${x-4} ${y-4}Z"/>`).join('')}</g></svg>`,
  [LINK_RAINBOW]:`<svg viewBox="0 0 100 100" aria-hidden="true"><g class="lk-spin">${LINK_KINDS.map((k,v)=>`<path transform="rotate(${v*60} 50 53)" d="M50 53Q38 30 50 9A44 44 0 0 1 88 31Q66 36 50 53Z" fill="${k.c}"/>`).join('')}</g><circle cx="50" cy="53" r="42" fill="none" stroke="#2F3A68" stroke-width="4.6"/><circle cx="50" cy="53" r="22" fill="#FFFDF7" stroke="#2F3A68" stroke-width="3.6"/><path d="M17 46Q22 28 38 20" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M39 52Q43.5 45 48 52M52 52Q56.5 45 61 52" ${LINK_ARC}/><path d="M43 57Q50 69 57 57Z" ${LINK_MOUTH}/></svg>`
};
const LINK_THEMES=[
  {f:'#FFC6DD',fl:'#FFECF4',fd:'#E589B2',a:'#FFFFFF',b:'#FFEFF6'},{f:'#BFE6FF',fl:'#EAF7FF',fd:'#7FBCE6',a:'#FFFFFF',b:'#E7F5FF'},
  {f:'#CFC6FF',fl:'#F0EDFF',fd:'#9F93E2',a:'#FFFFFF',b:'#F0EDFF'},{f:'#BFEFD6',fl:'#EAFBF2',fd:'#7CC9A2',a:'#FFFFFF',b:'#E8FAF0'}
];
let linkTurn=Math.floor(Math.random()*LINK_THEMES.length);
const LINK_SAY={long:'哇！連得好長！',mix:'換換位置！'};

GAMES.link=function(stage,L,done){
  const base=linkLevel(L),lv=stage.clientWidth>stage.clientHeight*1.15?linkWide(base):base,{w,h}=lv,min=diff>1?3:2;
  const turn=++linkTurn,theme=LINK_THEMES[turn%LINK_THEMES.length],animals=turn%2===1;
  const colors=pick([0,1,2,3,4,5],lv.kinds),want=Array(6).fill(0);
  colors.slice(0,lv.goals).forEach(c=>{want[c]=lv.each});
  const look=v=>v>5?LINK_SPECIAL[v]:animals?art(LINK_KINDS[v].orb,'lk-orb'):linkJelly(v);
  const root=div('g-link'),shelf=div('lk-shelf'),tub=div('lk-tub'),field=div('lk-field'),layer=div('lk-layer'),foam=div('lk-foam');
  root.style.cssText=`--f:${theme.f};--fl:${theme.fl};--fd:${theme.fd};--a:${theme.a};--b:${theme.b};--w:${w};--h:${h}`;
  root.innerHTML=LINK_DEFS;
  const goals=colors.slice(0,lv.goals).map(c=>{
    const e=div('lk-goal'),k=LINK_KINDS[c];
    e.style.cssText=`--c:${k.c};--l:${k.l}`;
    e.innerHTML=`<svg class="lk-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" class="lk-ring-bg"/><circle cx="50" cy="50" r="45" class="lk-ring-on" pathLength="100"/></svg><div class="lk-face">${look(c)}</div><b class="lk-num">${lv.each}</b>`;
    shelf.append(e);
    return {c,e,left:lv.each,num:e.querySelector('.lk-num')};
  });
  // 露比泡在浴缸邊，連到泡泡就開心拍手
  const ruby=div('lk-ruby');ruby.innerHTML=art('ruby','lk-ruby-sit')+art('ruby_cheer','lk-ruby-yay');
  shelf.prepend(ruby);field.append(layer);tub.append(field,foam);root.append(shelf,tub);
  const g=gen,valid=()=>g===gen&&root.isConnected;
  const grid=Array(w*h).fill(null);   // 每格的泡泡 {v,el,img,i,x,y,vy,wait,q,vq,s,vs,t,pop}
  let cell=0,popping=0,mixing=false,finished=false,saidAt=-9e9,landAt=0,plan=null;
  let pid=null,pidAt=0,coinAt=0,path=[],line=null,holdTimer=0,cheerTimer=0,finger=null,lastSeen=null;

  /* ---------- 泡泡 ---------- */
  function bubble(v,i,y){
    const el=div('lk-b'),img=div('lk-in');
    img.innerHTML=look(v);el.append(img);layer.append(el);
    if(v<6)el.style.setProperty('--c',LINK_KINDS[v].c);
    if(v>5)el.classList.add('is-special');
    const b={v,el,img,x:i%w,y,vy:0,wait:0,q:0,vq:0,s:1,vs:0,t:1,pop:false};
    put(b,i);draw(b);return b;
  }
  const put=(b,i)=>{b.i=i;grid[i]=b};
  const resting=b=>b&&!b.pop&&Math.abs(b.y-Math.floor(b.i/w))<.3&&Math.abs(b.x-b.i%w)<.3;
  const values=()=>grid.map(b=>b&&!b.pop?b.v:-2);
  const ready=()=>grid.map(b=>resting(b)?b.v:-2);   // 還在飛的先當成不能連
  function draw(b){
    const hide=b.y<-.9;
    if(hide!==b.hide){b.hide=hide;b.el.style.visibility=hide?'hidden':''}
    b.el.style.transform=`translate(${b.x*cell}px,${b.y*cell}px)`;
    b.img.style.transform=b.q||b.s!==1?`scale(${b.s*(1+b.q)},${b.s*(1-b.q)})`:'';
  }
  // 掉落、回彈、壓扁、變大（彈簧）
  function frame(dt){
    for(const b of grid){
      if(!b)continue;
      const tx=b.i%w,ty=Math.floor(b.i/w);
      if(b.x===tx&&b.y===ty&&!b.vy&&!b.q&&!b.vq&&b.s===b.t&&!b.vs)continue;
      b.vq+=(-b.q*380-b.vq*14)*dt;b.q+=b.vq*dt;
      if(Math.abs(b.q)<.004&&Math.abs(b.vq)<.06){b.q=0;b.vq=0}
      b.vs+=((b.t-b.s)*520-b.vs*22)*dt;b.s+=b.vs*dt;
      if(Math.abs(b.t-b.s)<.004&&Math.abs(b.vs)<.05){b.s=b.t;b.vs=0}
      if((b.wait-=dt)<=0){
        b.x=Math.abs(tx-b.x)<.004?tx:b.x+(tx-b.x)*(1-Math.exp(-dt*11));
        if(b.y<ty||b.vy<0){
          b.vy+=46*dt;b.y+=b.vy*dt;
          if(b.y>=ty&&b.vy>0){
            b.y=ty;
            if(b.vy>3){
              b.vq+=Math.min(8,b.vy*.55);
              if(performance.now()-landAt>45){landAt=performance.now();tone(300-ty*10+Math.random()*40,.07,'sine',0,Math.min(.12,b.vy*.008))}
            }
            b.vy=b.vy>6?-b.vy*.24:0;
          }
        }else if(b.y>ty){b.y=b.y-ty<.004?ty:b.y+(ty-b.y)*(1-Math.exp(-dt*11));b.vy=0}
      }
      draw(b);
    }
  }
  const calm=()=>!popping&&!mixing&&!path.length&&grid.every(resting);

  /* ---------- 版面 ---------- */
  const px=(el,x,y,a,b)=>{el.style.left=x+'px';el.style.top=y+'px';el.style.width=a+'px';el.style.height=b+'px'};
  function layout(){
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    const wide=W>H*1.15,pad=wide?9:12,rim=20,feet=16;let bx,by,bw,gs;
    if(wide){
      const cols=lv.goals>2?2:1,rows=Math.ceil(lv.goals/cols),sw=Math.min(W*.36,cols*136);
      cell=Math.min((H-38-feet-pad*2)/h,(W-sw-52-pad*2)/w,120);bw=w*cell+pad*2;
      gs=Math.min(sw/cols-18,(H-24)/rows-18,120);
      const ox=(W-sw-20-bw)/2;
      px(shelf,ox,0,sw,H-10);bx=ox+sw+20;by=Math.max(34,(H-h*cell-pad*2-feet+20)/2);
    }else{
      const sh=Math.max(82,Math.min(150,H*.175)),room=k=>(W-24-k)/lv.goals-16;
      gs=Math.min(room(0),sh-14,128);
      const sit=Math.min(sh*.95,120),seat=room(sit)>=Math.min(gs,84);
      if(seat)gs=Math.min(gs,room(sit));
      ruby.style.display=seat?'':'none';root.style.setProperty('--ruby',sit+'px');
      cell=Math.min((W-20-pad*2)/w,(H-sh-rim-feet-26-pad*2)/h,150);bw=w*cell+pad*2;
      const spare=Math.max(0,H-sh-rim-feet-20-(h*cell+pad*2)),top=4+spare*.3;
      px(shelf,12,top,W-24,sh);bx=(W-bw)/2;by=top+sh+rim+spare*.25;
    }
    root.classList.toggle('is-wide',wide);
    px(tub,bx,by,bw,h*cell+pad*2);
    field.style.inset=pad+'px';root.style.setProperty('--u',cell+'px');root.style.setProperty('--gs',gs+'px');
    paintFoam(bw+16);
    grid.forEach(b=>b&&draw(b));
  }
  // 浴缸邊上的泡沫：先畫一圈深色邊，再用白色圓蓋起來，看起來連成一片
  function paintFoam(fw){
    const R=[12,17,13,19,14,16],dots=[];
    for(let x=0,k=0;x<fw-34;k++){const r=R[k%6];dots.push([x,r]);x+=r*1.15}
    const fit=(fw-34)/dots.at(-1)[0];dots.forEach(d=>{d[0]=17+d[0]*fit});
    const circles=(extra,attr)=>dots.map(([x,r],k)=>`<circle cx="${x}" cy="${24+(k%3)}" r="${r+extra}" ${attr}/>`).join('');
    foam.innerHTML=`<svg width="${fw}" height="48" aria-hidden="true">${circles(3.5,'fill="#2F3A68"')}${circles(0,'fill="#fff"')}${dots.filter((_,k)=>k%2).map(([x,r])=>`<path d="M${x-r*.5} ${24+r*.25}A${r*.6} ${r*.6} 0 0 0 ${x+r*.5} ${24+r*.25}" fill="none" stroke="#CFE4F7" stroke-width="3" stroke-linecap="round"/>`).join('')}</svg>`;
  }
  const client=(x,y)=>{const r=field.getBoundingClientRect();return [r.left+x*cell,r.top+y*cell]};
  const spot=i=>client(i%w+.5,Math.floor(i/w)+.5);
  const middle=b=>client(b.x+.5,b.y+.5);

  /* ---------- 線 ---------- */
  function makeLine(){
    const el=document.createElementNS('http://www.w3.org/2000/svg','svg');
    el.setAttribute('viewBox',`0 0 ${w} ${h}`);el.setAttribute('class','lk-line');
    el.innerHTML='<polyline class="lk-l1"/><polyline class="lk-l2"/><polyline class="lk-l3"/>';
    layer.append(el);return el;
  }
  function drawLine(el,list,tip){
    const pts=list.map(b=>[b.i%w+.5,Math.floor(b.i/w)+.5]);if(tip)pts.push(tip);
    const s=pts.length>1?pts.map(p=>p.map(v=>v.toFixed(3)).join()).join(' '):'';
    for(const p of el.children)p.setAttribute('points',s);
  }
  // 線的顏色；可以接的變大，接不上的縮小變淡，一眼就知道要往哪裡拖
  function mood(){
    const c=linkColor(path.map(b=>b.v)),k=LINK_KINDS[c];
    line.style.setProperty('--c',k?k.c:'#FFD35C');line.style.setProperty('--l',k?k.l:'#FFF3B0');
    line.classList.toggle('is-long',path.length>=5);
    for(const b of grid)if(b&&!b.pop){
      const on=path.includes(b),off=!on&&c>=0&&b.v<6&&b.v!==c;
      b.t=on?1.03+Math.min(.1,path.length*.014):off?.82:1;b.el.classList.toggle('is-off',off);
    }
  }
  // 線頭跟著手指，最多伸出一格多，不會拉到畫面外面
  function redraw(){
    if(!line)return;
    const b=path.at(-1);let tip=null;
    if(pid!==null){
      const x=b.i%w+.5,y=Math.floor(b.i/w)+.5,dx=finger[0]-x,dy=finger[1]-y,k=Math.min(1,1.15/(Math.hypot(dx,dy)||1));
      tip=[x+dx*k,y+dy*k];
    }
    drawLine(line,path,tip);
  }
  function add(b){
    path.push(b);b.el.classList.add('is-on');
    const n=path.length;
    b.vs+=6;b.vq+=3;
    sfx.note(Math.min(11,n-1));buzz(n>4?24:15);
    const at=spot(b.i),k=LINK_KINDS[b.v]||{c:'#FFD35C',l:'#FFF3B0'};
    FX.ring(at,{color:k.l,r:cell*.75,w:7,life:.35});
    FX.burst(at,{n:4,shape:'dot',colors:['#FFFFFF',k.l],speed:130,size:5,life:.45,g:120});
    if(n>1)FX.text([at[0],at[1]-cell*.42],n,{size:Math.min(46,24+n*3),color:n>4?'#FFD35C':'#FFFFFF',life:.7});
    if(n===5||n===7){sfx.sparkle();FX.burst(at,{n:12,shape:'star',speed:220,size:7})}
    if(!line)line=makeLine();
    mood();redraw();
  }
  function undo(){
    path.pop().el.classList.remove('is-on');
    sfx.note(Math.max(0,path.length-1),.08);mood();redraw();
  }
  const wake=()=>grid.forEach(b=>{if(b&&!b.pop){b.t=1;b.el.classList.remove('is-on','is-off')}});
  function drop0(){path=[];line?.remove();line=null;wake()}

  /* ---------- 啵掉 ---------- */
  function count(c,from){
    const goal=goals.find(o=>o.c===c);if(!goal||goal.left<=0)return;
    goal.left--;want[c]=goal.left;
    const n=lv.each-goal.left;
    FX.fly(look(c),from,goal.e.querySelector('.lk-face'),{size:cell*.78,arc:40+Math.random()*60,ms:520+Math.random()*120,spin:(Math.random()-.5)*260,toScale:.6,then(){
      goal.num.textContent=Math.min(+goal.num.textContent,lv.each-n);
      goal.e.style.setProperty('--on',n/lv.each*100);
      FX.squash(goal.e.querySelector('.lk-face'),260);yay();FX.ring(goal.e,{color:LINK_KINDS[c].l,r:42,w:6,life:.3});
      if(performance.now()-coinAt>110){coinAt=performance.now();sfx.coin()}
      if(n===lv.each)seal(goal);
    }});
  }
  // 露比拍手，0.9 秒後坐回去
  function yay(){
    clearTimeout(cheerTimer);ruby.classList.add('is-yay');FX.squash(ruby,300);
    cheerTimer=FX.after(900,()=>{if(!finished)ruby.classList.remove('is-yay')});
  }
  function seal(goal){
    goal.e.classList.add('is-full');sfx.snap();sfx.merge(goals.indexOf(goal)*2+3);buzz(28);
    FX.burst(goal.e,{n:18,shape:'star',speed:250,size:7});FX.ring(goal.e,{color:'#FFE38A',r:80,w:10});
    if(goals.every(o=>o.e.classList.contains('is-full')))finish();
  }
  function burst(list){
    const idx=list.map(b=>b.i),own=line,rest=list.slice(),plain=list.filter(b=>b.v<6).length;
    const make=plain>=7?LINK_RAINBOW:plain>=5?LINK_BOMB:undefined,home=idx.at(-1);
    const all=linkClear(ready(),w,h,idx,want);
    line=null;popping++;let end=0;
    all.forEach(([i])=>{grid[i].pop=true});wake();
    all.forEach(([i,d],k)=>{
      const b=grid[i],ms=d*75;end=Math.max(end,ms);
      FX.after(ms,()=>{
        const at=middle(b),kind=LINK_KINDS[b.v]||{c:'#FFD35C',l:'#FFF3B0'};
        rest.shift();if(own)drawLine(own,rest);
        sfx.note(Math.min(11,Math.min(k,d+Math.floor(k/4))),.14);tone(1300+Math.random()*300,.05,'sine',.01,.06);buzz(10);
        FX.burst(at,{n:8,shape:'dot',colors:[kind.c,kind.l,'#FFFFFF'],speed:220,size:7,g:300,life:.65});
        FX.ring(at,{color:kind.c,r:cell*.72,w:8,life:.32});
        if(b.v===LINK_BOMB)boom(at);
        if(b.v===LINK_RAINBOW){sfx.chime(5);FX.ring(at,{color:'#E7DBFF',r:cell*2.2,w:14,life:.55});FX.burst(at,{n:20,shape:'star',speed:360,size:8})}
        if(b.v<6&&want[b.v]>0)count(b.v,at);
        if(reduceMotion)b.el.remove();
        else{
          b.img.animate([{scale:1},{scale:1.35,opacity:1,offset:.45},{scale:1.5,opacity:0}],{duration:150,easing:'ease-out',fill:'forwards'});
          FX.after(150,()=>b.el.remove());
        }
        linkNear(w,h,i).forEach(q=>{const o=grid[q];if(o&&!o.pop)o.vq+=2.2});
      });
    });
    if(plain>=7&&performance.now()-saidAt>9000){saidAt=performance.now();say(LINK_SAY.long)}
    FX.after(end+140,()=>{
      own?.remove();all.forEach(([i])=>{grid[i]=null});popping--;
      if(make!==undefined&&!finished){
        const b=bubble(make,home,Math.floor(home/w));
        b.s=.2;b.vq=-5;sfx.chime(4);buzz(25);
        FX.ring(middle(b),{color:'#FFE38A',r:cell*1.1,w:10});FX.burst(middle(b),{n:14,shape:'star',speed:220,size:7});
      }
      settle();
    });
  }
  function boom(at){
    sfx.thud();noise(.3,{from:1800,to:140,vol:.18});buzz(40);
    FX.ring(at,{color:'#FFE38A',r:cell*2,w:14,life:.5});
    FX.burst(at,{n:16,shape:'smoke',colors:['#FFFFFF','#FFE0EC','#FFF3C9'],speed:240,size:13,g:-40,life:.7});
    FX.shake(tub,6,340);
  }
  // 都啵完、手指也放開了：上面的掉下來，空格補新的
  function settle(){
    if(popping||mixing||pid!==null||!grid.includes(null))return check();
    drop0();
    for(let x=0;x<w;x++){
      let to=h-1;
      for(let y=h-1;y>=0;y--){
        const b=grid[x+y*w];if(!b)continue;
        if(y!==to){grid[x+y*w]=null;put(b,x+to*w);b.wait=(h-1-to)*.015}
        to--;
      }
    }
    const open=grid.map(b=>b?b.v:-1),n=Array(w).fill(0);
    const next=linkFill(open,w,h,colors,want,min)||open.map(v=>v===-1?colors[Math.floor(Math.random()*colors.length)]:v);
    for(let i=w*h-1;i>=0;i--)if(open[i]===-1){
      const x=i%w;n[x]++;
      bubble(next[i],i,-n[x]).wait=.03+n[x]*.04+Math.random()*.03;
    }
    check();
  }
  // 沒有可以連的了：大家飛起來換位置
  function check(){
    plan=null;
    if(popping||mixing||finished||path.length||grid.includes(null)||linkAny(values(),w,h,min))return;
    mixing=true;say(LINK_SAY.mix);sfx.whoosh();
    FX.after(350,()=>{
      const old=grid.slice(),to=linkShuffle(values(),w,h,min);
      old.forEach(b=>{b.vq+=6});sfx.sparkle();
      to.forEach((from,i)=>{put(old[from],i);old[from].wait=.05+Math.random()*.12;old[from].vy=0});
      FX.after(700,()=>{mixing=false;check()});
    });
  }
  function finish(){
    if(finished)return;finished=true;
    drop0();yay();root.classList.add('is-won');sfx.fanfare();buzz(40);
    grid.forEach(b=>{if(b&&!b.pop)FX.after((b.i%w+Math.floor(b.i/w))*45,()=>{b.el.classList.add('is-joy');b.vq+=6;b.vy=-7})});
    goals.forEach((o,k)=>FX.after(k*130,()=>FX.burst(o.e,{n:10,shape:'heart',colors:['#FF8FB8','#FFD0E1',LINK_KINDS[o.c].c],speed:220,size:7})));
    FX.burst(tub,{n:28,shape:'dot',colors:['#FFFFFF','#CBEBFF','#FFD6E6','#FFF3B0'],speed:420,size:10,up:220,g:160,life:1.3});
    FX.after(1150,done);
  }

  /* ---------- 觸控 ---------- */
  const local=e=>{const r=field.getBoundingClientRect();return [(e.clientX-r.left)/cell,(e.clientY-r.top)/cell]};
  function near(x,y,reach){
    let best=null,d=reach;
    for(const b of grid){if(!resting(b))continue;const k=Math.hypot(b.x+.5-x,b.y+.5-y);if(k<d){d=k;best=b}}
    return best;
  }
  // 手指碰到一顆：接上去、退一步、或只是晃一下
  function touch(b,x){
    if(!b)return;
    if(b===path.at(-2)){undo();return}
    if(path.includes(b))return;
    const got=linkReach(ready(),w,h,path.map(p=>p.i),b.i);
    if(got.length)got.forEach(i=>add(grid[i]));
    else if(x!==b){b.vq+=3;tone(340,.05,'sine',0,.05)}
  }
  function start(b){
    clearTimeout(holdTimer);
    // 一顆一顆點也可以：點過的會先亮著等下一顆
    if(path.length&&!path.includes(b)&&linkReach(ready(),w,h,path.map(p=>p.i),b.i).length){touch(b);return}
    if(path.at(-1)===b){redraw();b.vq+=4;return}
    drop0();sfx.bubble();add(b);
  }
  // 一顆連不成：旁邊同色的跳一下，告訴小孩可以拖過去
  function invite(b){
    const pals=linkNear(w,h,b.i).map(i=>grid[i]).filter(o=>resting(o)&&!path.includes(o)&&(o.v===b.v||o.v>5));
    if(!pals.length){FX.wobble(b.el,12,360);sfx.drip()}
    pals.forEach((o,k)=>FX.after(k*90,()=>{o.vq+=5;FX.ring(spot(o.i),{color:LINK_KINDS[b.v].l,r:cell*.6,w:6,life:.35});tone(700+k*80,.07,'sine',0,.1)}));
    if(diff===1)hintNow();
    holdTimer=FX.after(2400,()=>{if(pid===null){drop0();settle()}});
  }
  function release(ok){
    pid=null;finger=null;
    const list=path;
    if(finished||!list.length)return settle();
    if(!ok){drop0();return settle()}
    if(list.length>=min||list.some(b=>b.v>5)){path=[];burst(list)}
    else{redraw();invite(list.at(-1))}
  }
  root.addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(!valid()||!cell)return;
    const [x,y]=local(e),b=near(x,y,.85);
    // 另一隻手只是擱在畫面上不動：換成剛按下去的這一隻
    if(pid!==null&&b&&path.length<2&&performance.now()-pidAt>450){pid=null;drop0()}
    if(pid!==null||finished||mixing||!b){
      if(b){b.vq+=5;sfx.drip();return}
      const goal=e.target.closest?.('.lk-goal');
      if(e.target.closest?.('.lk-ruby')){yay();[784,988,1175].forEach((f,k)=>tone(f,.1,'triangle',k*.07,.12));FX.burst(ruby,{n:6,shape:'heart',colors:['#FF8FB8','#FFD0E1'],speed:150,size:6,life:.7});buzz(12);return}
      if(goal){FX.wobble(goal,8);sfx.coin();FX.burst(goal,{n:5,speed:130,size:5,life:.5});buzz(8);return}
      sfx.drip();FX.burst([e.clientX,e.clientY],{n:5,shape:'dot',colors:['#FFFFFF','#CBEBFF','#FFD6E6'],speed:110,size:7,g:-120,life:.8});
      return;
    }
    pid=e.pointerId;pidAt=performance.now();finger=[x,y];lastSeen=b;
    try{root.setPointerCapture(pid)}catch(_){}
    start(b);
  });
  root.addEventListener('pointermove',e=>{
    if(e.pointerId!==pid||finished||!cell)return;
    pidAt=performance.now();
    const [x,y]=local(e),[ax,ay]=finger,n=Math.max(1,Math.ceil(Math.hypot(x-ax,y-ay)/.2));
    for(let k=1;k<=n;k++){const b=near(ax+(x-ax)*k/n,ay+(y-ay)*k/n,.47);if(b!==lastSeen){touch(b,lastSeen);lastSeen=b}}
    finger=[x,y];redraw();
  });
  root.addEventListener('pointerup',e=>{if(e.pointerId===pid)release(true)});
  root.addEventListener('pointercancel',e=>{if(e.pointerId===pid)release(false)});

  stage.append(root);layout();
  linkMake(lv,colors,want,min).forEach((v,i)=>{
    const b=bubble(v,i,-1-Math.floor((h-1-Math.floor(i/w))*.3));
    b.wait=.1+(h-1-Math.floor(i/w))*.08+(i%w)*.04;
  });
  FX.loop(frame);
  // 偶爾有一顆眨眨眼
  (function blink(){
    const b=grid[Math.floor(Math.random()*grid.length)];
    if(b){b.el.classList.add('is-blink');FX.after(160,()=>b.el.classList.remove('is-blink'))}
    FX.after(500+Math.random()*500,blink);
  })();
  // 普通難度：下一條可以連的泡泡會一顆接一顆輕輕跳
  FX.loop(()=>{
    if(finished){grid.forEach(b=>b&&b.el.classList.remove('is-next'));return false}
    if(!calm()||plan)return;
    plan=linkBest(values(),w,h,want,min);
    grid.forEach((b,i)=>{
      const k=diff===1?plan.indexOf(i):-1;
      b.el.classList.toggle('is-next',k>=0);b.el.style.setProperty('--k',k);
    });
  });
  idleHint(()=>{
    if(finished||!valid()||!plan||!calm()||goals.every(o=>o.left<=0))return;
    const pts=plan.map(i=>pointTarget(()=>spot(i)));
    return pts.length>1?{path:pts}:{tap:pts[0]};
  });
  return layout;
};
GAMES.link.lines=Object.values(LINK_SAY);
