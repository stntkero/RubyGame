// 小貓找床：每一列、每一欄、每一塊顏色都只睡一隻小貓。點空床（或把小貓拖到床上）：對了就睡著，不對就探頭搖搖頭
/* ---------- 關卡表 ---------- */
// 每一關三題 [幾格,一開始睡好幾隻]；apart（挑戰以上）：小貓連斜角也不能貼在一起
function sleepyLevel(L,apart=false){
  const pairs=apart?
    L<5?[[5,2],[5,2],[5,2]]:L<6?[[5,2],[5,2],[5,1]]:L<7?[[5,2],[5,1],[5,1]]:L<8?[[5,1],[5,1],[6,2]]:L<9?[[5,1],[6,2],[6,2]]:L<10?[[6,2],[6,2],[6,1]]:[[5,1],[6,1],[6,1]]:
    L<3?[[3,2],[3,1],[3,1]]:L<4?[[3,1],[3,1],[4,2]]:L<5?[[3,1],[4,2],[4,2]]:L<6?[[4,2],[4,1],[4,1]]:L<7?[[4,1],[4,1],[5,2]]:L<8?[[4,1],[5,2],[5,2]]:L<9?[[4,1],[5,1],[5,1]]:L<10?[[5,1],[5,1],[6,2]]:L<11?[[5,1],[6,2],[6,2]]:[[5,1],[6,2],[6,1]];
  // skill：要會多難的推理（1 只剩一格、2 再加「這塊的床都在同一排」、3 再加「睡這裡別人就沒床」）
  return {skill:L<6?1:L<10?2:3,boards:pairs.map(([n,given])=>({n,given,apart}))};
}

/* ---------- 規則（純函式）：題目 p={n,apart,reg:[每格的色塊],home:[每一列小貓睡哪一欄]} ---------- */
// 第 a 格和第 b 格能不能同時睡貓
function sleepyClash(p,a,b){
  const {n}=p,dx=Math.abs(a%n-b%n),dy=Math.abs(Math.floor(a/n)-Math.floor(b/n));
  return !dx||!dy||p.reg[a]===p.reg[b]||(p.apart&&dx<2&&dy<2);
}
// 已經睡了的貓讓哪些格不能睡
function sleepyBlocked(p,cats){
  const out=new Set();
  for(let i=0;i<p.n*p.n;i++)if(!cats.has(i)&&[...cats].some(c=>sleepyClash(p,c,i)))out.add(i);
  return out;
}
// 每一列、每一欄、每一塊顏色的格子
function sleepyUnits(p){
  const {n}=p,all=[...Array(n*n).keys()],by=f=>Array.from({length:n},(_,k)=>all.filter(i=>f(i)===k));
  return [...by(i=>p.reg[i]),...by(i=>Math.floor(i/n)),...by(i=>i%n)];
}
// 推理下一格：no 是已經知道不行的格子；回傳一定對的格子，推不出來回傳 -1
function sleepyStep(p,cats,no=new Set(),skill=3){
  const bad=sleepyBlocked(p,cats);
  const can=new Set([...Array(p.n*p.n).keys()].filter(i=>!cats.has(i)&&!bad.has(i)&&!no.has(i)));
  const units=sleepyUnits(p).filter(u=>!u.some(i=>cats.has(i))),left=(u,s=can)=>u.filter(i=>s.has(i));
  for(;;){
    for(const u of units){const c=left(u);if(c.length===1)return c[0]}
    const size=can.size;
    // 這一組的床剛好都在另一組裡面：另一組的其他床都不行
    if(skill>1)for(const u of units){
      const c=left(u);
      if(c.length)for(const v of units)if(v!==u&&c.every(i=>v.includes(i)))left(v).forEach(i=>{if(!c.includes(i))can.delete(i)});
    }
    // 睡這裡的話，有一組會沒有床
    if(skill>2&&can.size===size)for(const i of can){
      const then=new Set([...can].filter(j=>j===i||!sleepyClash(p,i,j)));
      if(units.some(u=>!left(u,then).length)){can.delete(i);break}
    }
    if(can.size===size)return -1;
  }
}
// 只用推理從一開始的幾隻走到全部睡好
function sleepySolve(p,start,skill){
  const cats=new Set(start);
  while(cats.size<p.n){const i=sleepyStep(p,cats,new Set(),skill);if(i<0)return null;cats.add(i)}
  return cats;
}
// 找出另一種睡法（先睡好的 start 不能動）；沒有就是只有唯一解
function sleepyOther(p,start){
  const {n}=p,fixed=new Map(start.map(i=>[Math.floor(i/n),i]));
  const go=cats=>{
    const y=cats.length;
    if(y===n)return cats.some(i=>p.home[Math.floor(i/n)]!==i%n)?cats:null;
    for(let x=0;x<n;x++){
      const i=y*n+x;
      if(fixed.has(y)&&fixed.get(y)!==i)continue;
      const got=!cats.some(c=>sleepyClash(p,c,i))&&go([...cats,i]);
      if(got)return got;
    }
    return null;
  };
  return go([]);
}
// 上下左右的鄰居
function sleepySides(n,i){return [i%n>0&&i-1,i%n<n-1&&i+1,i>=n&&i-n,i<n*(n-1)&&i+n].filter(q=>q!==false)}
// 拿掉第 i 格以後，那一塊顏色還是連在一起嗎
function sleepyWhole(n,reg,i){
  const rest=reg.map((r,k)=>r===reg[i]&&k!==i?k:-1).filter(k=>k>=0),seen=new Set(rest.slice(0,1));
  for(const k of seen)for(const q of sleepySides(n,k))if(rest.includes(q))seen.add(q);
  return seen.size===rest.length;
}
// 試出一題：隨機的睡法 → 從每隻貓長出一塊顏色 → 還有別的睡法就改一格顏色把它擋掉，直到只剩一種、而且推理得出來；試不出來回傳 null
function sleepyTry({n,given,apart},skill,rand=Math.random){
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const home=mix([...Array(n).keys()]);
  if(apart&&home.some((x,y)=>y&&Math.abs(x-home[y-1])<2))return null;
  const all=home.map((x,y)=>y*n+x),start=mix(all).slice(0,given),reg=Array(n*n).fill(-1);
  all.forEach((i,y)=>{reg[i]=y});
  while(reg.includes(-1)){
    const edge=reg.flatMap((r,k)=>r<0?[]:sleepySides(n,k).filter(q=>reg[q]<0).map(q=>[q,r]));
    // 抽兩個，讓比較小的那一塊長大，床單才不會一塊超大、一塊只有一格
    const size=e=>reg.filter(r=>r===e[1]).length,a=edge[Math.floor(rand()*edge.length)],b=edge[Math.floor(rand()*edge.length)],[i,r]=size(b)<size(a)?b:a;
    reg[i]=r;
  }
  const p={n,apart,reg,home,start};
  for(let t=0;t<30;t++){
    const other=sleepyOther(p,start);
    if(!other){
      const solved=sleepySolve(p,start,skill);
      return solved&&all.every(i=>solved.has(i))?p:null;
    }
    const moves=other.filter(i=>!all.includes(i)&&sleepyWhole(n,reg,i)).flatMap(i=>sleepySides(n,i).filter(q=>reg[q]!==reg[i]).map(q=>[i,reg[q]]));
    if(!moves.length)return null;
    const [i,r]=moves[Math.floor(rand()*moves.length)];reg[i]=r;
  }
  return null;
}
function sleepyMake(lv,skill,rand=Math.random){for(;;){const p=sleepyTry(lv,skill,rand);if(p)return p}}

/* ---------- 美術 ---------- */
// [睡著的圖, 醒著的圖]
const SLEEPY_CATS=[['sleep_orange','kitten_full_orange'],['sleep_white','kitten_full_white'],['sleep_gray','kitten_full_gray'],['sleep_black','kitten_full_black'],['sleep_calico','kitten_full_calico'],['sleep_pink','ruby']];
const sleepySvg=s=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'>${s}</svg>`)}")`;
// 每一塊床單的顏色和花紋
const SLEEPY_SHEETS=[
  {c:'#FFB9D3',d:'#F08DB4',p:sleepySvg("<g fill='#fff' opacity='.55'><circle cx='10' cy='10' r='4'/><circle cx='30' cy='30' r='4'/></g>")},
  {c:'#FFE08A',d:'#EDBB4A',p:sleepySvg("<path d='M-10 10L10 -10M-10 50L50 -10M30 50L50 30' stroke='#fff' stroke-width='7' opacity='.5'/>")},
  {c:'#AEE6BC',d:'#72C48A',p:sleepySvg("<path d='M0 8H40M0 28H40M8 0V40M28 0V40' stroke='#fff' stroke-width='5' opacity='.42'/>")},
  {c:'#B3DCFF',d:'#78B4EC',p:sleepySvg("<g fill='#fff' opacity='.6'><path d='M10 3L12 8 17 10 12 12 10 17 8 12 3 10 8 8Z'/><path d='M30 23L32 28 37 30 32 32 30 37 28 32 23 30 28 28Z'/></g>")},
  {c:'#D3C3FF',d:'#A68EE8',p:sleepySvg("<g fill='none' stroke='#fff' stroke-width='4' opacity='.5'><path d='M-5 12Q5 2 15 12T35 12T55 12M-5 32Q5 22 15 32T35 32T55 32'/></g>")},
  {c:'#FFC79E',d:'#EE9C62',p:sleepySvg("<g fill='#fff' opacity='.55'><path d='M10 15C4 11 5 6 8 6 9.5 6 10 7.5 10 8 10 7.5 10.5 6 12 6 15 6 16 11 10 15Z'/><path d='M30 35C24 31 25 26 28 26 29.5 26 30 27.5 30 28 30 27.5 30.5 26 32 26 35 26 36 31 30 35Z'/></g>")}
];
const SLEEPY_MOON='<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M39 6A25 25 0 1 0 54 40A20 20 0 1 1 39 6Z" stroke="#2F3A68" stroke-width="4" stroke-linejoin="round"/></svg>';
const SLEEPY_ZZZ='<svg class="sl-zzz" viewBox="0 0 60 50" aria-hidden="true"><g fill="none" stroke="#2F3A68" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"><path d="M8 32H22L8 46H22"/><path d="M34 8H52L34 26H52"/></g><g fill="none" stroke="#fff" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M8 32H22L8 46H22"/><path d="M34 8H52L34 26H52"/></g></svg>';
const SLEEPY_SAY={night:'晚安！',all:'小貓都睡著了！'};
const SLEEPY_SONG=[4,2,4,7,4,2,5,4];   // 每睡一隻彈一個音

GAMES.sleepy=function(stage,L,done){
  const lv=sleepyLevel(L,diff>1),root=div('g-sleepy'),bed=div('sl-bedframe'),head=div('sl-head'),quilt=div('sl-quilt'),rug=div('sl-rug');
  const g=gen,valid=()=>g===gen&&root.isConnected;
  // 圖要跟動畫同一格出現，不可以先空白一下
  const pic=id=>art(id).replace('<img','<img decoding="sync"');
  const moons=lv.boards.map(()=>{const m=div('sl-moon');m.innerHTML=SLEEPY_MOON;head.append(m);return m});
  const night=div('sl-night');night.innerHTML=SLEEPY_MOON;
  bed.append(head,quilt);root.append(night,bed,rug);
  [...SLEEPY_CATS.flat(),'paw_no'].forEach(id=>{const src=ASSETS[id].img;if(src)new Image().src=src});
  let turn=-1,p=null,cells=[],cats=new Map(),no=new Set(),waiting=[],asleep=0,sung=0,busy=true,finished=false,saidAt=-9e9,meowAt=0,held=null;
  // 題目先想好：每次只想幾毫秒，慢手機才不會卡一下
  const boards=[],board=k=>boards[k]||(boards[k]=sleepyMake(lv.boards[k],lv.skill));
  function ahead(k){
    if(k>=lv.boards.length||boards[k])return;
    const t=performance.now();
    do{boards[k]=sleepyTry(lv.boards[k],lv.skill)}while(!boards[k]&&performance.now()-t<5);
    FX.after(24,()=>ahead(boards[k]?k+1:k));
  }

  /* ---------- 一題 ---------- */
  function deal(){
    turn++;busy=true;asleep=0;no=new Set();cats=new Map();
    p=board(turn);
    FX.after(900,()=>ahead(turn+1));
    const {n}=p,sheets=pick(SLEEPY_SHEETS,n),looks=pick(SLEEPY_CATS,n);
    quilt.innerHTML='';rug.innerHTML='';root.style.setProperty('--n',n);
    const round=[[0,'borderTopLeftRadius'],[n-1,'borderTopRightRadius'],[n*n-n,'borderBottomLeftRadius'],[n*n-1,'borderBottomRightRadius']];
    cells=p.reg.map((r,i)=>{
      const el=div('sl-cell');
      el.style.cssText=`--c:${sheets[r].c};--d:${sheets[r].d};--dl:${-((i%n)*.23+Math.floor(i/n)*.31)}s`;
      el.style.setProperty('--p',sheets[r].p);
      round.forEach(([k,side])=>{if(k===i)el.style[side]='15px'});
      el.innerHTML=`<div class="sl-bed">${art('cat_bed')}</div>`;
      quilt.append(el);return el;
    });
    quilt.insertAdjacentHTML('beforeend',seams());
    waiting=looks.slice(p.start.length).map(look=>{
      const el=div('sl-kitten');el.innerHTML=art(look[1]);el.style.setProperty('--dl',-Math.random()*2+'s');
      rug.append(el);
      if(!reduceMotion)el.animate([{translate:'0 -50%',scale:.6,opacity:0},{translate:'0 4%',scale:'1.1 .9',opacity:1,offset:.6},{translate:'0 0',scale:1}],{duration:420,delay:150+rug.children.length*90,easing:'ease-out',fill:'backwards'});
      return {el,look};
    });
    layout();
    if(!reduceMotion)cells.forEach((c,i)=>c.animate([{scale:.2,opacity:0},{scale:1.08,opacity:1,offset:.7},{scale:1}],{duration:360,delay:(i%n+Math.floor(i/n))*45,easing:'ease-out',fill:'backwards'}));
    // 一開始就睡好的小貓
    p.start.forEach((i,k)=>{
      cats.set(i,looks[k]);
      FX.after(560+k*380,()=>{tuck(i,looks[k]);mark(i)});
    });
    FX.after(620+p.start.length*380,()=>{busy=false});
  }
  // 同一塊床單用白色縫線，不同床單用深藍色粗線
  function seams(){
    const {n,reg}=p;let thick='',thin='';
    for(let i=0;i<n*n;i++){
      const x=i%n,y=Math.floor(i/n);
      if(x<n-1){const d=`M${x+1} ${y}V${y+1}`;reg[i]===reg[i+1]?thin+=d:thick+=d}
      if(y<n-1){const d=`M${x} ${y+1}H${x+1}`;reg[i]===reg[i+n]?thin+=d:thick+=d}
    }
    return `<svg class="sl-seams" viewBox="0 0 ${n} ${n}" aria-hidden="true"><path class="sl-thin" d="${thin}"/><path class="sl-thick" d="${thick}"/></svg>`;
  }

  /* ---------- 版面 ---------- */
  function layout(){
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H||!p)return;
    const {n}=p,wide=W>H*1.15,k=n-p.start.length;let cell,kit,top;
    if(wide){
      top=52;kit=Math.min(130,(H-30)/Math.min(k,3)-6,W*.16);
      cell=Math.min((H-46)/n,(W-top-kit*(k>3?2:1)-110)/n,140);
    }else{
      top=Math.max(44,Math.min(84,H*.1));kit=Math.min(Math.max(72,Math.min(150,H*.17)),(W-44)/Math.max(3,k)-4);
      cell=Math.min((W-20-28)/n,(H-top-kit-28-52)/n,190);
    }
    root.classList.toggle('is-wide',wide);rug.classList.toggle('is-many',k>3);
    const set=(a,v)=>root.style.setProperty(a,v+'px');
    set('--cell',Math.floor(cell));set('--kit',Math.floor(kit));set('--top',Math.floor(top));
  }

  /* ---------- 睡覺 ---------- */
  const at=i=>[i%p.n,Math.floor(i/p.n)];
  // 小貓在床上捲成一團
  function tuck(i,look){
    const c=cells[i],cat=div('sl-cat');
    cat.innerHTML=`<div class="sl-sleep">${pic(look[0])}</div><div class="sl-awake">${pic(look[1])}</div>${SLEEPY_ZZZ}`;
    c.append(cat);c.classList.add('is-cat');
    if(!reduceMotion)cat.animate([{scale:'.6 1.2',translate:'0 -24%'},{scale:'1.22 .78',translate:'0 4%',offset:.4},{scale:'.94 1.08',offset:.7},{scale:'1 1',translate:'0 0'}],{duration:420,easing:'ease-out'});
    sfx.note(SLEEPY_SONG[sung%8],.35);tone(SCALE[SLEEPY_SONG[sung++%8]]/2,.5,'sine',.02,.12);sfx.thud();buzz(22);
    FX.ring(c,{color:'#FFE9B8',r:c.clientWidth*.8,w:8});
    FX.burst(c,{n:9,shape:'heart',colors:['#FF8FB8','#FFD0E1','#FFFFFF'],speed:170,size:8,g:-60,up:60,life:1});
  }
  // 同列、同欄、同色的床收起來，蓋上腳印；從小貓身邊一圈一圈往外
  function mark(from){
    const [fx,fy]=at(from);
    for(const i of sleepyBlocked(p,new Set(cats.keys()))){
      if(no.has(i))continue;
      const [x,y]=at(i);no.add(i);
      FX.after(Math.max(Math.abs(x-fx),Math.abs(y-fy))*110,()=>close(i));
    }
  }
  function close(i){
    const c=cells[i];if(c.classList.contains('is-no')||c.classList.contains('is-cat'))return;
    c.classList.add('is-no');c.insertAdjacentHTML('beforeend',`<div class="sl-paw">${art('paw_no')}</div>`);
    tone(420,.05,'triangle',0,.05);
  }
  // 等在地毯上的小貓跳啊跳，跳到床上
  function walk(i,kitten){
    const a=FX.center(kitten.el),b=FX.center(cells[i]),o=root.getBoundingClientRect(),s=a.w;
    const el=div('sl-walker');el.innerHTML=pic(kitten.look[1]);
    el.style.cssText=`left:${a.x-o.left-s/2}px;top:${a.y-o.top-s/2}px;width:${s}px;height:${s}px;font-size:${s*.8}px`;
    root.append(el);kitten.el.style.visibility='hidden';
    const dx=b.x-a.x,dy=b.y-a.y,far=Math.hypot(dx,dy),hops=far<cells[i].clientWidth?1:Math.max(2,Math.min(4,Math.round(far/110))),to=cells[i].clientWidth*.8/s;
    let step=0;sfx.slide();
    FX.tween(300+hops*130,k=>{
      const u=k*hops%1,n=Math.floor(k*hops);
      if(n>step&&n<hops){step=n;tone(520+n*70,.06,'triangle',0,.12);FX.burst([a.x+dx*k,a.y+dy*k+s*.35],{n:3,shape:'smoke',colors:['#FFFFFF','#F3ECFF'],speed:60,size:6,g:0,up:10,life:.4})}
      const air=Math.sin(u*Math.PI);
      el.style.transform=`translate(${dx*k}px,${dy*k-air*s*.42}px) rotate(${(dx<0?-1:1)*(u-.5)*-14}deg) scale(${(1+(to-1)*k)*(1-air*.04)},${(1+(to-1)*k)*(1+air*.08)})`;
    },{ease:'inOut',then(){
      el.remove();tuck(i,kitten.look);mark(i);
      if(performance.now()-saidAt>3200&&asleep+1<p.n-p.start.length){saidAt=performance.now();say(SLEEPY_SAY.night)}
      if(++asleep===p.n-p.start.length)allAsleep();
    }});
  }
  function allAsleep(){
    busy=true;
    const last=turn===lv.boards.length-1;
    FX.after(350,()=>{
      moons[turn].classList.add('is-on');sfx.chime(3);FX.ring(moons[turn],{color:'#FFE38A',r:56,w:8});FX.burst(moons[turn],{n:12,shape:'star',colors:['#FFE38A','#FFFFFF','#FFD6E6'],speed:190,size:6});
      [...cats.keys()].forEach((i,k)=>FX.after(k*110,()=>{
        sfx.note(SLEEPY_SONG[k],.25);FX.squash(cells[i].querySelector('.sl-cat'),420);
        FX.burst(cells[i],{n:5,shape:'heart',colors:['#FF8FB8','#FFD0E1'],speed:130,size:7,g:-80,life:.9});
      }));
    });
    if(last){
      // 天黑了：大月亮升上來，三個月亮一起亮，滿天星星
      finished=true;root.classList.add('is-won');
      FX.after(700,()=>{
        say(SLEEPY_SAY.all);sfx.sparkle();
        moons.forEach((m,k)=>FX.after(k*110,()=>{FX.pop(m,1.5,380);FX.burst(m,{n:6,colors:['#FFE38A','#FFFFFF'],speed:140,size:5})}));
        FX.burst(bed,{n:26,shape:'star',colors:['#FFE38A','#FFFFFF','#FFD6E6','#CFE4FF'],speed:380,size:8,up:160,g:200,life:1.2});
      });
      FX.after(1700,done);
      return;
    }
    // 下一題：床單捲走，換一張新的
    FX.after(1300,()=>{
      sfx.whoosh();
      if(reduceMotion){deal();return}
      cells.forEach((c,i)=>c.animate([{scale:1},{scale:0,rotate:'12deg'}],{duration:260,delay:(i%p.n+Math.floor(i/p.n))*28,easing:'ease-in',fill:'forwards'}));
      FX.after(260+p.n*56,deal);
    });
  }

  /* ---------- 點 ---------- */
  function meow(){
    if(performance.now()-meowAt<260)return;
    meowAt=performance.now();[[560,0],[820,.08],[640,.2]].forEach(([f,t])=>tone(f,.16,'triangle',t,.12));
  }
  // 為什麼不行：吵到誰的那隻貓會醒來喵一聲，中間亮一條；沒有的話整塊床單亮一下
  function refuse(i){
    const c=cells[i],who=[...cats.keys()].find(k=>sleepyClash(p,k,i)&&cells[k].classList.contains('is-cat'));
    sfx.bonk();buzz(18);FX.shake(c,7,360);
    if(who!==undefined){
      const w=cells[who];
      w.classList.add('is-up');meow();FX.shake(w.querySelector('.sl-cat'),5,420);
      FX.after(1000,()=>w.classList.remove('is-up'));
      if(p.reg[who]===p.reg[i])flash(p.reg[i]);else beam(who,i);
    }else{peek(c);flash(p.reg[i]);no.add(i);FX.after(700,()=>close(i))}
  }
  function flash(r){
    cells.forEach((c,i)=>{if(p.reg[i]===r){c.classList.remove('is-flash');void c.offsetWidth;c.classList.add('is-flash');FX.after(900,()=>c.classList.remove('is-flash'))}});
  }
  function beam(a,b){
    const [ax,ay]=at(a),[bx,by]=at(b),el=div('sl-beam');
    el.style.cssText=`--x:${Math.min(ax,bx)};--y:${Math.min(ay,by)};--bw:${Math.abs(ax-bx)+1};--bh:${Math.abs(ay-by)+1}`;
    quilt.append(el);FX.after(900,()=>el.remove());
  }
  // 小貓從床裡探頭，搖搖頭
  function peek(c){
    const look=waiting[0]?.look;if(!look)return;
    const el=div('sl-peek');el.innerHTML=pic(look[1]);c.append(el);meow();FX.after(900,()=>el.remove());
  }
  // 對的床：睡過去，回傳 true（kit 是拖過來的那一隻，沒有就派一隻等著的）
  function tap(i,kit){
    const c=cells[i];
    if(c.classList.contains('is-cat')){
      // 摸摸睡著的小貓：呼嚕呼嚕
      FX.squash(c.querySelector('.sl-cat'),420);noise(.5,{type:'lowpass',from:180,to:120,q:3,vol:.16});buzz(25);
      FX.burst(c,{n:5,shape:'heart',colors:['#FF8FB8','#FFD0E1'],speed:130,size:7,g:-80,life:.9});return;
    }
    if(cats.has(i)||busy){FX.wobble(c,5);sfx.drip();return}
    if(no.has(i)||p.home[Math.floor(i/p.n)]!==i%p.n){refuse(i);return}
    const kitten=kit||waiting.find(k=>k!==held?.kit)||waiting[0];
    waiting.splice(waiting.indexOf(kitten),1);
    if(held?.kit===kitten)letGo();
    cats.set(i,kitten.look);no.delete(i);
    sfx.pop();buzz(20);FX.pop(c.querySelector('.sl-bed'),1.2,260);FX.ring(c,{color:'#FFFFFF',r:c.clientWidth*.7,w:6});
    walk(i,kitten);return true;
  }
  function cellAt(cx,cy){
    const r=quilt.getBoundingClientRect(),x=(cx-r.left-quilt.clientLeft)/quilt.clientWidth,y=(cy-r.top-quilt.clientTop)/quilt.clientHeight,slack=.05;
    if(x<-slack||y<-slack||x>1+slack||y>1+slack)return -1;
    const at2=v=>Math.max(0,Math.min(p.n-1,Math.floor(v*p.n)));
    return at2(y)*p.n+at2(x);
  }
  // 小貓被點一下：喵一聲，還空著的床動一動（告訴小孩要選一張床）
  function poke(kit){
    FX.squash(kit.el,360);meow();FX.burst(kit.el,{n:4,shape:'heart',colors:['#FF8FB8','#FFD0E1'],speed:120,size:7,life:.7});
    if(busy)return;
    cells.forEach((c,i)=>{if(!cats.has(i)&&!no.has(i))FX.after((i%p.n+Math.floor(i/p.n))*30,()=>FX.pop(c.querySelector('.sl-bed'),1.16,320))});
    if(diff===1)hintNow();
  }
  const light=i=>{if(held.hot===i)return;cells[held.hot]?.classList.remove('is-hot');held.hot=i;cells[i]?.classList.add('is-hot')};
  function letGo(){light(-1);held.kit.el.classList.remove('is-held');held=null}
  root.addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(!valid()||finished)return;
    const i=cellAt(e.clientX,e.clientY);
    if(i>=0){tap(i);return}
    const kit=waiting.find(k=>k.el.contains(e.target));
    if(kit&&!held){
      held={kit,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,hot:-1};
      try{root.setPointerCapture(e.pointerId)}catch(_){}
      kit.el.classList.add('is-held');sfx.pop();buzz(12);return;
    }
    sfx.drip();FX.burst([e.clientX,e.clientY],{n:5,colors:['#FFE38A','#FFFFFF','#FFD6E6'],speed:110,size:6,life:.6});
  });
  // 把小貓拖到床上也可以
  root.addEventListener('pointermove',e=>{
    if(!held||e.pointerId!==held.id)return;
    const dx=e.clientX-held.x,dy=e.clientY-held.y;
    if(Math.hypot(dx,dy)>=TAP_SLOP)held.moved=true;
    if(!held.moved)return;
    held.kit.el.style.translate=`${dx}px ${dy-DRAG_LIFT}px`;
    const i=cellAt(e.clientX,e.clientY-DRAG_LIFT);
    light(i>=0&&!cells[i].classList.contains('is-cat')&&!no.has(i)?i:-1);
  });
  const up=e=>{
    if(!held||e.pointerId!==held.id)return;
    const {kit,moved}=held,i=moved&&e.type==='pointerup'?cellAt(e.clientX,e.clientY-DRAG_LIFT):-1;
    letGo();
    if(i>=0&&!busy&&!finished&&!cells[i].classList.contains('is-cat')&&tap(i,kit))return;
    const from=kit.el.style.translate;kit.el.style.translate='';
    if(moved&&!reduceMotion)kit.el.animate([{translate:from},{translate:'0 -8%',offset:.75},{translate:'0 0'}],{duration:320,easing:'ease-out'});
    if(moved)sfx.slide();else poke(kit);
  };
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>root.addEventListener(n,up));

  stage.append(root);deal();
  idleHint(()=>{
    if(finished||busy||!valid())return;
    const i=sleepyStep(p,new Set(cats.keys()),no);
    if(i>=0&&cats.size<p.n)return {tap:cells[i]};
  });
  return layout;
};
GAMES.sleepy.lines=Object.values(SLEEPY_SAY);
