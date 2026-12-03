// 海底尋寶：點開一格一格的海浪，找出躲在下面的海洋動物和寶箱；整隻都找到，牠就活過來游到上面
/* ---------- 關卡表 ---------- */
// w×h：格盤；sizes：每隻動物佔幾格（1、2 長條、3 長條、4 是 2×2）；另外一定有一個寶箱（1 格）
function seaLevel(L){
  if(L<3)return {w:3,h:4,sizes:[2,1,1]};
  if(L<4)return {w:3,h:4,sizes:[2,2,1]};
  if(L<5)return {w:4,h:5,sizes:[4,2,1]};
  if(L<6)return {w:4,h:5,sizes:[4,2,1,1]};
  if(L<7)return {w:5,h:5,sizes:[4,2,2,1]};
  if(L<8)return {w:5,h:5,sizes:[4,3,2,1]};
  if(L<9)return {w:5,h:6,sizes:[4,3,2,2,1]};
  if(L<10)return {w:5,h:6,sizes:[4,3,2,2,1,1]};
  if(L<11)return {w:6,h:6,sizes:[4,3,2,2,1,1]};
  if(L<12)return {w:6,h:6,sizes:[4,3,2,2,2,1]};
  return {w:6,h:6,sizes:[4,4,3,2,2,1]};
}
// 橫的手機：最多五列，格子才夠大
function seaWide({w,h,sizes}){const rows=Math.min(5,w);return {w:Math.round(w*h/rows),h:rows,sizes}}
// 每隻動物佔的格子（寬,高）和圖放多大（以一格為 1）
const SEA_KINDS=[
  {id:'sea_crab',n:'螃蟹',w:1,h:1,k:1},{id:'sea_starfish',n:'海星',w:1,h:1,k:1},{id:'sea_clam',n:'貝殼',w:1,h:1,k:1},
  {id:'fish',n:'小魚',w:2,h:1,k:1.4},{id:'turtle',n:'烏龜',w:2,h:1,k:1.28},{id:'sea_seahorse',n:'海馬',w:1,h:2,k:1.72},
  {id:'eel',n:'鰻魚',w:3,h:1,k:2.9},
  {id:'sea_octopus',n:'章魚',w:2,h:2,k:2},{id:'sea_dolphin',n:'海豚',w:2,h:2,k:2},{id:'sea_jelly',n:'水母',w:2,h:2,k:2},{id:'whale',n:'鯨魚',w:2,h:2,k:2}
];
const SEA_CHEST={id:'sea_chest',n:'寶箱',w:1,h:1,k:.96};

/* ---------- 規則（純函式）---------- */
// 把動物和寶箱藏進格盤，不重疊：[{id,n,w,h,k,x,y,cells:[格子…]}]，大的先放，放不下就重來
function seaHide(lv,rand=Math.random){
  const rnd=n=>Math.floor(rand()*n),left=SEA_KINDS.slice(),kinds=[];
  for(const s of lv.sizes){
    const pool=left.filter(k=>k.w*k.h===s),k=pool[rnd(pool.length)];
    left.splice(left.indexOf(k),1);kinds.push(k);
  }
  kinds.push(SEA_CHEST);
  for(;;){
    const used=new Set(),out=[];
    for(const k of kinds){
      const spots=[];
      for(let y=0;y+k.h<=lv.h;y++)for(let x=0;x+k.w<=lv.w;x++){
        const cells=Array.from({length:k.w*k.h},(_,c)=>x+c%k.w+(y+Math.floor(c/k.w))*lv.w);
        if(!cells.some(c=>used.has(c)))spots.push({...k,x,y,cells});
      }
      if(!spots.length)break;
      const it=spots[rnd(spots.length)];it.cells.forEach(c=>used.add(c));out.push(it);
    }
    if(out.length===kinds.length)return out;
  }
}
// 離第 i 格最近、還沒翻開的東西：{d 冷熱 1 就在旁邊、2 斜角、3 更遠,dx,dy 方向}；沒有就 null
function seaNear(w,hidden,i){
  let best=null;
  for(const c of hidden){
    const dx=c%w-i%w,dy=Math.floor(c/w)-Math.floor(i/w),far=Math.hypot(dx,dy);
    if(!best||far<best.far)best={d:far<=1?1:far<2?2:3,dx,dy,far};
  }
  return best;
}
// 下一格點哪裡：已經露出一部分的先找完，再找下一隻；都找到了回傳 -1
function seaNext(items,open){
  const todo=items.filter(it=>it.cells.some(c=>!open.has(c))).sort((a,b)=>b.cells.some(c=>open.has(c))-a.cells.some(c=>open.has(c)));
  return todo.length?todo[0].cells.find(c=>!open.has(c)):-1;
}

/* ---------- 美術 ---------- */
// 鰻魚佔三格，用 SVG 畫成長長的一條
const SEA_EEL='<svg class="sea-eel" viewBox="0 0 300 100" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M30 60C58 20 92 22 122 50S188 86 220 58L250 48" stroke="#2F3A68" stroke-width="47"/><path d="M8 42Q10 60 28 62Q10 66 10 86Q34 84 42 64" fill="#FFB86B" stroke="#2F3A68" stroke-width="5"/><path d="M48 24Q70 2 104 18M150 60Q176 66 196 48" stroke="#2F3A68" stroke-width="18"/><path d="M48 24Q70 2 104 18M150 60Q176 66 196 48" stroke="#FFB86B" stroke-width="9"/><path d="M30 60C58 20 92 22 122 50S188 86 220 58L250 48" stroke="#7EDC9A" stroke-width="38"/><path d="M32 69C60 30 92 33 120 61S190 96 224 68L250 58" stroke="#E9FBD8" stroke-width="13"/><path d="M36 48C58 18 94 16 126 43" stroke="#fff" stroke-width="5" opacity=".75"/><g stroke="#41B56D" stroke-width="7"><path d="M66 27V40M92 25V38M118 37V50M146 55V67M174 58V70M200 50V62"/></g></g><g stroke="#2F3A68" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M246 16Q256 2 272 12Q276 20 270 26" fill="#FFB86B"/><ellipse cx="258" cy="50" rx="37" ry="35" fill="#7EDC9A"/></g><path d="M230 60A30 26 0 0 0 288 60Q270 72 258 72T230 60Z" fill="#E9FBD8"/><path d="M234 36Q242 24 256 23" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/><g fill="#2F3A68"><ellipse cx="246" cy="47" rx="6.5" ry="8"/><ellipse cx="274" cy="47" rx="6.5" ry="8"/></g><g fill="#fff"><circle cx="243.8" cy="43.5" r="2.7"/><circle cx="271.8" cy="43.5" r="2.7"/></g><path d="M251 58Q260 74 269 58Z" fill="#E5486F" stroke="#2F3A68" stroke-width="3.6" stroke-linejoin="round"/><g fill="#FF8FA8" opacity=".7"><ellipse cx="233" cy="58" rx="6" ry="4"/><ellipse cx="286" cy="58" rx="6" ry="4"/></g></svg>';
// 泡泡排成的箭頭，指向右邊（再用 rotate 轉向）
const SEA_ARROW='<svg class="sea-arrow" viewBox="0 0 100 100" aria-hidden="true"><g fill="#F2FDFF" stroke="#2F3A68" stroke-width="3">'+
  [[9,50,6],[25,50,7.5],[43,50,9],[49,17,8.5],[49,83,8.5],[65,33,10],[65,67,10],[82,50,13]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/><path d="M${x-r*.45} ${y-r*.1}A${r*.5} ${r*.5} 0 0 1 ${x} ${y-r*.5}" stroke="#fff" stroke-width="2" fill="none"/>`).join('')+'</g></svg>';
// 冷熱泡泡：越近越多顆
const SEA_DOTS=n=>'<div class="sea-dots">'+'<i></i>'.repeat(n)+'</div>';
const SEA_PLANTS=[
  '<svg class="sea-plant" viewBox="0 0 60 60" aria-hidden="true"><g fill="none" stroke="#2F3A68" stroke-width="9" stroke-linecap="round"><path d="M22 56Q14 42 22 32T20 12M38 56Q46 46 38 38T42 24"/></g><g fill="none" stroke="#7CCF8C" stroke-width="5" stroke-linecap="round"><path d="M22 56Q14 42 22 32T20 12M38 56Q46 46 38 38T42 24"/></g></svg>',
  '<svg class="sea-plant" viewBox="0 0 60 60" aria-hidden="true"><g stroke="#2F3A68" stroke-width="2.6" stroke-linejoin="round"><ellipse cx="22" cy="46" rx="15" ry="10" fill="#C9D3E8"/><ellipse cx="42" cy="50" rx="10" ry="7" fill="#E3D8F2"/><ellipse cx="34" cy="38" rx="8" ry="6" fill="#F4E6EE"/></g></svg>',
  '<svg class="sea-plant" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 54C16 54 8 42 10 30Q20 10 30 10Q40 10 50 30C52 42 44 54 30 54Z" fill="#FFC6B5" stroke="#2F3A68" stroke-width="2.8"/><path d="M30 53V14M30 53L18 20M30 53L42 20M30 53L11 33M30 53L49 33" stroke="#F0937C" stroke-width="2.4" stroke-linecap="round"/></svg>'
];
const SEA_THEMES=[
  {a:'#B4F0FF',b:'#5CCBF4',c:'#2C9FE0',d:'#1B6FB0'},{a:'#C4F7E4',b:'#67DDC0',c:'#2DB59C',d:'#1B7F78'},
  {a:'#D9DDFF',b:'#98A6F7',c:'#6C7CE4',d:'#4650AE'},{a:'#FFD9E6',b:'#FF9DC0',c:'#F0719F',d:'#B9487A'}
];
// 前排海浪的圖（顏色跟著主題；不用 mask，手機才順）
const seaFront=c=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 60' preserveAspectRatio='none'><path d='M0 22Q25 -8 50 16T100 22V60H0Z' fill='${c}'/></svg>`)}")`;
let seaTheme=Math.floor(Math.random()*SEA_THEMES.length);

GAMES.sea=function(stage,L,done){
  const base=seaLevel(L),lv=stage.clientWidth>stage.clientHeight*1.15?seaWide(base):base,{w,h}=lv;
  const theme=SEA_THEMES[seaTheme=(seaTheme+1)%SEA_THEMES.length],items=seaHide(lv),guide=diff===1;
  // sync：圖要跟動畫同一格出現，不可以先空白一下
  const look=it=>it.id==='eel'?SEA_EEL:art(it.id).replace('<img','<img decoding="sync"');
  const root=div('g-sea'),row=div('sea-row'),board=div('sea-board'),grid=div('sea-grid');
  root.style.cssText=`--w:${w};--h:${h};--a:${theme.a};--b:${theme.b};--c:${theme.c};--d:${theme.d}`;
  root.style.setProperty('--front',seaFront(theme.c));
  const open=new Set(),g=gen,valid=()=>g===gen&&root.isConnected;
  let finished=false,home=0,pid=null,last=-1,lastAt=0,clue=-1;

  items.forEach(it=>{
    it.slot=div('sea-slot');it.slot.innerHTML=`<div class="sea-shape${it.id==='eel'?' is-long':''}">${look(it)}</div>`;row.append(it.slot);
  });
  const cells=Array.from({length:w*h},(_,i)=>{
    const el=div('sea-cell'),pit=div('sea-pit'),cover=div('sea-cover');
    el.style.setProperty('--dl',((i%w)*.16+Math.floor(i/w)*.24)+'s');
    cover.innerHTML='<i class="sea-wave"></i><i class="sea-wave is-front"></i>';
    el.append(pit,cover);grid.append(el);
    return {i,el,pit,cover,item:items.find(it=>it.cells.includes(i))};
  });
  root.classList.toggle('is-many',w*h>12);
  board.append(grid);root.append(row,board);

  /* ---------- 版面 ---------- */
  function layout(){
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    const n=items.length,wide=W>H*1.15,frame=w>5?8:12,gap=w>5?4:w>4?5:7,inner=frame*2;
    const fit=(aw,ah)=>Math.min((aw-inner-gap*(w-1))/w,(ah-inner-gap*(h-1))/h,180);
    let cell,slot,per;
    if(wide){
      per=n>4?2:1;
      slot=Math.min((H-28)/Math.ceil(n/per)-8,W*.15,96);cell=fit(W-per*(slot+8)-56,H-24);
    }else{
      // 上面一排放不下就兩排，動物才看得清楚
      const one=Math.min((W-24)/n-8,118);cell=fit(W-16,H-Math.max(56,Math.min(one,H*.155))-44);
      const free=H-(Math.floor(cell)*h+gap*(h-1)+inner)-44,two=Math.min((W-24)/Math.ceil(n/2)-8,(free-8)/2,118);
      slot=Math.min(one,free);per=n;
      if(two>slot*1.15){slot=two;per=Math.ceil(n/2)}
    }
    root.classList.toggle('is-wide',wide);
    root.style.setProperty('--slot',slot+'px');root.style.setProperty('--cell',Math.floor(cell)+'px');root.style.setProperty('--gap',gap+'px');
    root.style.setProperty('--frame',frame+'px');root.style.setProperty('--per',per);
  }

  /* ---------- 線索 ---------- */
  const hiddenCells=()=>cells.filter(c=>c.item&&!open.has(c.i)).map(c=>c.i);
  // 普通：泡泡排成箭頭指向最近的動物；挑戰：顏色和泡泡數表示遠近。找到東西以後全部重算
  function paintClues(){
    const hidden=hiddenCells();
    for(const c of cells){
      if(!open.has(c.i)||c.item)continue;
      const near=seaNear(w,hidden,c.i);
      c.el.classList.toggle('is-new',c.i===clue);
      if(!near){c.el.removeAttribute('data-d');continue}
      c.el.dataset.d=near.d;
      if(guide){
        // 角度走最短的那一邊，箭頭才不會轉一大圈
        const to=Math.atan2(near.dy,near.dx)*180/Math.PI,from=c.turn??to;
        c.turn=from+((to-from+540)%360+360)%360-180;
        c.el.style.setProperty('--turn',c.turn+'deg');
      }else if(c.dots!==near.d){c.dots=near.d;c.hint.innerHTML=SEA_DOTS(4-near.d)}
    }
    // 露出一部分的動物：剩下的身體在哪幾格，海浪會多晃一下
    if(guide)for(const c of cells)c.el.classList.toggle('is-peek',!open.has(c.i)&&!!c.item&&c.item.cells.some(p=>open.has(p)));
  }

  // 海浪下面偶爾咕嚕冒泡，吸引小孩去點；普通難度多半是有東西的那幾格
  function gurgle(){
    if(finished)return;
    const shut=cells.filter(c=>!open.has(c.i)),full=shut.filter(c=>c.item),from=guide&&full.length&&Math.random()<.75?full:shut;
    if(from.length){
      const c=from[Math.floor(Math.random()*from.length)];
      [0,1,2].forEach(k=>FX.after(k*130,()=>{if(!open.has(c.i))FX.burst(c.el,{n:2,shape:'dot',colors:['#FFFFFF','#E4FBFF'],speed:55,size:7,g:-190,up:30,life:.9})}));
      if(!reduceMotion)c.cover.animate([{scale:1},{scale:'1.05 .95',offset:.3},{scale:'.97 1.04',offset:.65},{scale:1}],{duration:460});
    }
    FX.after(1100+Math.random()*700,gurgle);
  }

  /* ---------- 翻開 ---------- */
  function ripple(i){
    for(const c of cells){
      if(open.has(c.i))continue;
      const d=Math.max(Math.abs(c.i%w-i%w),Math.abs(Math.floor(c.i/w)-Math.floor(i/w)));
      if(d<3&&!reduceMotion)FX.after(d*70,()=>c.cover.animate([{translate:'0 0',scale:1},{translate:'0 -7px',scale:1.03,offset:.4},{translate:'0 2px',scale:.99,offset:.75},{translate:'0 0',scale:1}],{duration:340,easing:'ease-out'}));
    }
  }
  // soft：過關時一次開很多格，輕輕的就好
  function splash(c,soft){
    if(!soft){
      const s=div('sea-splash');s.innerHTML=art('water_splash');c.el.append(s);FX.after(520,()=>s.remove());
      noise(.2,{type:'bandpass',from:700,to:2200,q:1.2,vol:.1});
      FX.ring(c.at,{color:'#FFFFFF',r:c.at.w*.75,w:7,life:.45});
    }
    FX.burst(c.at,{n:soft?4:9,shape:'dot',colors:['#FFFFFF','#CFF6FF',theme.a],speed:210,size:7,g:-160,up:60,life:.8});
    if(reduceMotion)c.cover.remove();
    else{
      c.cover.animate([{scale:1,opacity:1},{scale:'1.12 .8',opacity:1,offset:.22},{scale:1.28,opacity:0}],{duration:260,easing:'ease-out',fill:'forwards'});
      FX.after(260,()=>c.cover.remove());
    }
  }
  function reveal(c){
    c.at=FX.center(c.el); // 先量好位置再改畫面，手機才不會一直重排
    open.add(c.i);c.el.classList.remove('is-peek');c.el.classList.add('is-open');
    splash(c);ripple(c.i);
    if(c.item)part(c);else miss(c);
    paintClues();
  }
  function miss(c){
    clue=c.i;sfx.drip();buzz(12);
    FX.after(120,()=>FX.ring(c.at,{color:'#FFFFFF',r:c.at.w*.5,w:4,life:.6}));
    c.pit.innerHTML=SEA_PLANTS[Math.floor(Math.random()*SEA_PLANTS.length)];
    c.hint=div('sea-hint');c.pit.append(c.hint);
    if(guide)c.hint.innerHTML=SEA_ARROW;
    const near=seaNear(w,hiddenCells(),c.i);
    // 附近有動物：咕嚕咕嚕多冒幾顆泡泡
    if(near?.d===1)[0,1,2].forEach(k=>FX.after(160+k*110,()=>{sfx.bubble();FX.burst(c.at,{n:4,shape:'dot',colors:['#FFFFFF','#DFFAFF'],speed:70,size:7,g:-260,up:30,life:1})}));
  }
  function part(c){
    const it=c.item,seen=it.cells.filter(p=>open.has(p)).length,dx=c.i%w-it.x,dy=Math.floor(c.i/w)-it.y;
    c.pit.innerHTML=`<div class="sea-body" style="--dx:${-dx};--dy:${-dy};--bw:${it.w};--bh:${it.h};--k:${it.k}">${look(it)}</div>`;
    c.el.classList.add('is-part');
    sfx.note(Math.min(11,seen*2+home));sfx.bubble();buzz(22);
    FX.burst(c.at,{n:10,shape:'star',colors:['#FFE38A','#FFFFFF','#FFC9DC'],speed:200,size:6});
    if(seen===it.cells.length)FX.after(260,()=>alive(it));
  }

  /* ---------- 整隻找到：活過來，游一圈，飛到上面 ---------- */
  const rectOf=it=>{
    const a=cells[it.cells[0]].el.getBoundingClientRect(),b=cells[it.cells.at(-1)].el.getBoundingClientRect(),o=root.getBoundingClientRect();
    return {x:(a.left+b.right)/2-o.left,y:(a.top+b.bottom)/2-o.top,w:b.right-a.left,h:b.bottom-a.top};
  };
  function alive(it){
    const r=rectOf(it),el=div('sea-alive');
    el.style.cssText=`left:${r.x-r.w/2}px;top:${r.y-r.h/2}px;width:${r.w}px;height:${r.h}px;--k:${it.k}`;
    el.innerHTML=`<div class="sea-swim">${look(it)}</div>`;root.append(el);
    it.cells.forEach(p=>{cells[p].el.classList.replace('is-part','is-home');cells[p].pit.innerHTML=`<div class="sea-left">${art('sea_bubble')}</div>`});
    FX.ring(el,{color:'#FFE38A',r:Math.max(r.w,r.h),w:12,life:.55});FX.burst(el,{n:18,shape:'star',speed:300,size:8});
    sfx.chime(3+home);buzz(30);say(it.n);
    if(it===items.at(-1))FX.burst(el,{n:22,shape:'dot',colors:['#FFD35C','#FFE79A','#FFB52E'],speed:340,size:8,up:200,g:760,life:1});
    swim(el,r,it);
  }
  function swim(el,r,it){
    const bw=root.clientWidth,bh=root.clientHeight,o=root.getBoundingClientRect(),s=it.slot.getBoundingClientRect();
    const end={x:s.left+s.width/2-o.left,y:s.top+s.height/2-o.top},side=r.x>bw/2?-1:1;
    const clampX=v=>Math.max(r.w*.6,Math.min(bw-r.w*.6,v)),clampY=v=>Math.max(r.h*.6,Math.min(bh-r.h*.6,v));
    const P=[r,{x:clampX(r.x+side*bw*.5),y:clampY(r.y-bh*.16)},{x:clampX(r.x+side*bw*.1),y:clampY(r.y-bh*.34)},{x:clampX(r.x-side*bw*.35),y:clampY(r.y-bh*.14)},end];
    const bez=k=>P.map((p,i)=>[p,[1,4,6,4,1][i]*Math.pow(1-k,4-i)*Math.pow(k,i)]).reduce((a,[p,m])=>({x:a.x+p.x*m,y:a.y+p.y*m}),{x:0,y:0});
    const size=s.width*.74/Math.max(r.w,r.h);let bub=0;
    FX.tween(380,k=>{el.style.transform=`scale(${1+.22*Math.sin(k*Math.PI)+.06*k})`},{ease:'out',then(){
      sfx.whoosh();
      FX.tween(1250,k=>{
        const p=bez(k),sc=1.06+(size-1.06)*k*k;
        el.style.transform=`translate(${p.x-r.x}px,${p.y-r.y}px) rotate(${Math.sin(k*Math.PI*3)*9}deg) scale(${sc})`;
        if(performance.now()-bub>110){bub=performance.now();FX.burst([o.left+p.x,o.top+p.y],{n:2,shape:'dot',colors:['#FFFFFF','#DFFAFF'],speed:60,size:6,g:-150,up:0,life:.8})}
      },{ease:'inOut',then(){el.remove();dock(it)}});
    }});
  }
  function dock(it){
    it.slot.classList.add('is-in');home++;
    FX.squash(it.slot,420);FX.ring(it.slot,{color:'#FFE38A',r:60,w:8});FX.burst(it.slot,{n:14,shape:'star',speed:200,size:6});
    sfx.merge(home+1);buzz(20);
    if(home===items.length)finish();
  }
  function finish(){
    finished=true;root.classList.add('is-won');sfx.fanfare();buzz(40);
    // 剩下的海浪一波一波打開
    cells.filter(c=>!open.has(c.i)).forEach(c=>{c.at=FX.center(c.el);FX.after((c.i%w+Math.floor(c.i/w))*55,()=>{open.add(c.i);c.el.classList.add('is-open');splash(c,true);if(c.i%3===0)sfx.drip()})});
    FX.burst(board,{n:26,shape:'dot',colors:['#FFFFFF','#CFF6FF','#FFD6E6','#FFF3B0'],speed:400,size:10,up:180,g:-60,life:1.3});
    FX.after(1150,done);
  }

  /* ---------- 觸控 ---------- */
  function cellAt(e,slack){
    const r=grid.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    if(x<-slack||y<-slack||x>r.width+slack||y>r.height+slack)return null;
    const at=(v,size,n)=>Math.max(0,Math.min(n-1,Math.floor(v/size*n)));
    return cells[at(y,r.height,h)*w+at(x,r.width,w)];
  }
  function press(c){
    if(!open.has(c.i)){reveal(c);return}
    if(c.item&&c.el.classList.contains('is-part')){
      FX.wobble(c.pit,9);[620,780].forEach((f,k)=>tone(f,.08,'triangle',k*.07,.12));buzz(10);
      FX.burst(c.el,{n:3,shape:'heart',colors:['#FF8FB8','#FFD0E1'],speed:110,size:6,life:.6});return;
    }
    sfx.drip();buzz(8);FX.ring(c.el,{color:'#FFFFFF',r:c.el.clientWidth*.55,w:4,life:.5});
    FX.burst(c.el,{n:3,shape:'dot',colors:['#FFFFFF','#DFFAFF'],speed:80,size:6,g:-180,life:.7});
  }
  root.addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(!valid()||finished)return;
    const c=cellAt(e,14);
    if(!c){
      const slot=e.target.closest?.('.sea-slot');
      if(slot){FX.wobble(slot,9);sfx.coin();buzz(8)}else sfx.bubble();
      FX.burst([e.clientX,e.clientY],{n:5,shape:'dot',colors:['#FFFFFF','#DFFAFF'],speed:90,size:8,g:-200,life:.9});return;
    }
    if(pid===null||e.isPrimary){pid=e.pointerId;last=c.i;lastAt=performance.now();try{root.setPointerCapture(pid)}catch(_){}}
    press(c);
  });
  // 手指滑過去也會一格一格翻開
  root.addEventListener('pointermove',e=>{
    if(e.pointerId!==pid||finished)return;
    const c=cellAt(e,0);
    if(!c||c.i===last||performance.now()-lastAt<130)return;
    last=c.i;lastAt=performance.now();if(!open.has(c.i))press(c);
  });
  const up=e=>{if(e.pointerId===pid)pid=null};
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>root.addEventListener(n,up));

  stage.append(root);
  if(!reduceMotion)cells.forEach(c=>c.cover.animate([{scale:0,translate:'0 30px'},{scale:1.1,translate:'0 -4px',offset:.7},{scale:1,translate:'0 0'}],{duration:420,delay:(c.i%w+Math.floor(c.i/w))*45,easing:'ease-out',fill:'backwards'}));
  FX.after(1400,gurgle);
  idleHint(()=>{
    if(finished||!valid())return;
    const i=seaNext(items,open);return i<0?undefined:{tap:cells[i].el};
  });
  return layout;
};
GAMES.sea.lines=[...SEA_KINDS,SEA_CHEST].map(k=>k.n);
