// 動物滑滑：把長長的動物往左右推，上面的會掉下來；一排擠滿了，整排動物就開心地跳上小火車
/* ---------- 關卡表 ---------- */
// cols×rows：盤子（橫的手機會變矮變寬）；start：一開始幾排；goal：要幾節車廂；long：最長的動物；gap：新的一排最多幾個洞；tries：補新的一排時，試幾次找「馬上能消」的；rise：每推幾次底下就多一排（0＝沒步可走才補）
function slideLevel(L,hard=1){
  const rise=hard<2?0:L<6?3:L<8?2:1;
  if(L<3)return {cols:4,rows:5,start:4,goal:5,long:3,gap:1,tries:30,rise};
  if(L<4)return {cols:4,rows:6,start:4,goal:6,long:3,gap:1,tries:24,rise};
  if(L<5)return {cols:5,rows:6,start:4,goal:6,long:3,gap:2,tries:20,rise};
  if(L<6)return {cols:5,rows:7,start:5,goal:6,long:3,gap:2,tries:14,rise};
  if(L<7)return {cols:5,rows:7,start:5,goal:6,long:4,gap:2,tries:8,rise};
  if(L<8)return {cols:6,rows:7,start:5,goal:6,long:4,gap:2,tries:4,rise};
  if(L<9)return {cols:6,rows:8,start:5,goal:7,long:4,gap:3,tries:3,rise};
  if(L<10)return {cols:6,rows:8,start:5,goal:7,long:4,gap:3,tries:2,rise};
  if(L<11)return {cols:6,rows:8,start:5,goal:7,long:4,gap:3,tries:2,rise};
  return {cols:6,rows:8,start:5,goal:7,long:4,gap:3,tries:1,rise};
}
// 橫的畫面：矮一點、寬一點
function slideTurn(lv){return {...lv,cols:lv.cols+2,rows:5,start:Math.min(3,lv.start)}}

/* ---------- 規則（純函式）：動物 {id,x,y,len}，y＝0 是最底下那排 ---------- */
// 全部往下掉到底（長條的動物整隻一起掉）
function slideSettle(list,cols){
  const top=new Int16Array(cols),out=list.slice().sort((a,b)=>a.y-b.y);
  for(let i=0;i<out.length;i++){
    const b=out[i];let y=0;
    for(let x=b.x;x<b.x+b.len;x++)if(top[x]>y)y=top[x];
    for(let x=b.x;x<b.x+b.len;x++)top[x]=y+1;
    if(y!==b.y)out[i]={...b,y};
  }
  return out;
}
// 哪幾排滿了
function slideFull(list,cols){
  const n=[];for(const b of list)n[b.y]=(n[b.y]||0)+b.len;
  return n.map((v,y)=>v===cols?y:-1).filter(y=>y>=0);
}
// 一直掉、一直消，直到停下來
function slideRun(list,cols){
  let cleared=0;
  for(;;){
    list=slideSettle(list,cols);
    const full=slideFull(list,cols);if(!full.length)return {list,cleared};
    cleared+=full.length;list=list.filter(b=>!full.includes(b.y));
  }
}
// 這隻動物左右最遠可以滑到哪裡
function slideReach(list,cols,b){
  let min=0,max=cols-b.len;
  for(const o of list){
    if(o.id===b.id||o.y!==b.y)continue;
    if(o.x<b.x)min=Math.max(min,o.x+o.len);else max=Math.min(max,o.x-b.len);
  }
  return {min,max};
}
function slideMoves(list,cols,only){
  const out=[];
  for(const b of list){
    if(only!==undefined&&b.id!==only)continue;
    const {min,max}=slideReach(list,cols,b);
    for(let x=min;x<=max;x++)if(x!==b.x)out.push({id:b.id,x,far:Math.abs(x-b.x)});
  }
  return out;
}
const slideMove=(list,m)=>list.map(b=>b.id===m.id?{...b,x:m.x}:b);
// 越往下擠、越快滿越好
function slideScore(list,cols){
  const n=[];let v=0;
  for(const b of list){n[b.y]=(n[b.y]||0)+b.len;v-=b.y*b.len*.35}
  for(const k of n)v+=(k/cols)**3*5;
  return v;
}
// 下一步：一步能消（step 1）→兩步能消（step 2）→往下擠（step 3）
function slideBest(list,cols,only){
  const first=slideMoves(list,cols,only).map(m=>({...m,...slideRun(slideMove(list,m),cols)}));
  let best=null;
  for(const m of first)if(m.cleared){const v=m.cleared*10-m.far+slideScore(m.list,cols)*.2;if(!best||v>best.v)best={id:m.id,x:m.x,step:1,v}}
  if(best)return best;
  for(const m of first){
    const v=slideScore(m.list,cols)-m.far*.1;if(best&&v<=best.v)continue;
    if(slideMoves(m.list,cols).some(k=>slideRun(slideMove(m.list,k),cols).cleared))best={id:m.id,x:m.x,step:2,v};
  }
  if(best)return best;
  for(const m of first){const v=slideScore(m.list,cols)-m.far*.1;if(!best||v>best.v)best={id:m.id,x:m.x,step:3,v}}
  return best;
}
// 把 n 格隨機分成幾隻動物
function slideParts(n,long,rand){
  const out=[];
  while(n>0){const r=rand(),len=Math.min(n,long,r<.28?1:r<.68?2:r<.9?3:4);out.push(len);n-=len}
  return out;
}
const slideLine=(parts,x=0)=>parts.flatMap(len=>{const o={x,len};x+=len||1;return len?[o]:[]});
// 新的一排：留幾個洞
function slideRow(lv,rand){
  const gap=Math.max(1,lv.gap-Math.floor(rand()*2)),parts=slideParts(lv.cols-gap,lv.long,rand);
  for(let k=0;k<gap;k++)parts.splice(Math.floor(rand()*(parts.length+1)),0,0);
  return slideLine(parts);
}
// 量身訂做的一排：留一個洞，剛好給現在最底排的某一隻滑過去掉進來
function slideFitRow(list,lv,rand){
  const spots=list.filter(b=>b.y===0).flatMap(b=>{
    const {min,max}=slideReach(list,lv.cols,b),out=[];
    for(let x=min;x<=max;x++)if(x!==b.x&&b.len<lv.cols)out.push({x,len:b.len});
    return out;
  });
  if(!spots.length)return slideRow(lv,rand);
  const low=Math.min(...spots.map(o=>o.len)),good=spots.filter(o=>o.len<=low+1),{x,len}=good[Math.floor(rand()*good.length)];
  return [...slideLine(slideParts(x,lv.long,rand)),...slideLine(slideParts(lv.cols-x-len,lv.long,rand),x+len)];
}
let slideId=0;
const slideBlock=(o,y)=>({id:++slideId,x:o.x,y,len:o.len});
const slideLift=(list,row)=>[...list.map(b=>({...b,y:b.y+1})),...row.map(o=>slideBlock(o,0))];
// 底下補一排：多試幾次，盡量挑「一步就能消」的；sure＝一定要能消（沒步可走的時候）
function slideRise(list,lv,rand=Math.random,sure=false){
  let best=null;
  for(let t=0;t<(sure?30:lv.tries)&&(!best||best.v<2);t++){
    const next=slideLift(list,sure?slideFitRow(list,lv,rand):slideRow(lv,rand)),r=slideRun(next,lv.cols);
    const v=r.cleared?0:slideMoves(r.list,lv.cols).some(m=>slideRun(slideMove(r.list,m),lv.cols).cleared)?2:1;
    if(!best||v>best.v)best={next,v};
  }
  return best.next;
}
// 開場：站得穩、沒有已經滿的排，前面的關卡一步就能消
function slideStart(lv,rand=Math.random){
  for(;;){
    let list=[];
    for(let y=0;y<lv.start;y++)list.push(...slideRow(lv,rand).map(o=>slideBlock(o,y)));
    const r=slideRun(list,lv.cols);
    if(r.cleared||Math.max(...r.list.map(b=>b.y))>=lv.rows-1)continue;
    const b=slideBest(r.list,lv.cols);
    if(b&&b.step<=(lv.tries>18?1:2))return r.list;
  }
}
// 快頂到上面時，哪一排先請牠們回家（最滿的那一排）
function slideRescue(list){
  const n=[];for(const b of list)n[b.y]=(n[b.y]||0)+b.len;
  let best=0;n.forEach((v,y)=>{if(v>n[best])best=y});
  return best;
}

/* ---------- 美術 ---------- */
const SLIDE_THEMES=[
  {f:'#FFD3A8',l:'#FFF0DC',d:'#D99A5E',a:'#FFFDF8',b:'#FFF3E2'},{f:'#B7DEFF',l:'#E6F4FF',d:'#6FAEE2',a:'#FAFDFF',b:'#E7F3FF'},
  {f:'#FFC4DA',l:'#FFE8F1',d:'#DE83AA',a:'#FFFBFD',b:'#FFECF4'},{f:'#CDBDFF',l:'#EEE8FF',d:'#9A82DD',a:'#FCFAFF',b:'#F0EAFF'}
];
const SLIDE_LOCO='<svg class="sl-loco" viewBox="0 0 100 88"><g stroke="#2F3A68" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M22 32V18H16L13 8H41L38 18H32V32Z" fill="#8E9BE6"/><rect x="54" y="14" width="38" height="52" rx="7" fill="#FF9EC0"/><rect x="62" y="24" width="22" height="18" rx="6" fill="#E3F5FF"/><rect x="47" y="5" width="51" height="13" rx="6.5" fill="#FF7AA8"/><rect x="9" y="29" width="50" height="37" rx="16" fill="#FFC9DE"/><path d="M4 76L10 60H94V76Z" fill="#8E9BE6"/><circle cx="26" cy="75" r="10.5" fill="#FFD35C"/><circle cx="54" cy="77" r="8.5" fill="#FFD35C"/><circle cx="80" cy="75" r="10.5" fill="#FFD35C"/></g><path d="M17 37Q22 32 32 32.5" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/><g fill="#2F3A68"><circle cx="25" cy="46" r="4.2"/><circle cx="43" cy="46" r="4.2"/><circle cx="26" cy="75" r="3"/><circle cx="54" cy="77" r="2.6"/><circle cx="80" cy="75" r="3"/></g><circle cx="23.6" cy="44.6" r="1.5" fill="#fff"/><circle cx="41.6" cy="44.6" r="1.5" fill="#fff"/><path d="M29 52Q34 58 39 52" fill="none" stroke="#2F3A68" stroke-width="3" stroke-linecap="round"/><ellipse cx="17.5" cy="52" rx="4" ry="2.6" fill="#FF5E93" opacity=".55"/><ellipse cx="50.5" cy="52" rx="4" ry="2.6" fill="#FF5E93" opacity=".55"/></svg>';
const SLIDE_TUB=c=>`<svg class="sl-tub" viewBox="0 0 84 46"><g stroke="#2F3A68" stroke-width="4" stroke-linejoin="round"><path d="M-6 24H8" stroke-width="6"/><path d="M6 6H78L72 34H12Z" fill="${c}"/><rect x="3" y="2" width="78" height="10" rx="5" fill="#FFFDF7"/><circle cx="25" cy="35" r="8.5" fill="#FFD35C"/><circle cx="59" cy="35" r="8.5" fill="#FFD35C"/></g><circle cx="25" cy="35" r="2.4" fill="#2F3A68"/><circle cx="59" cy="35" r="2.4" fill="#2F3A68"/></svg>`;
const SLIDE_CARS=['#FFB3A0','#FFD98A','#A9E6BC','#A6D8FF','#CBB8FF','#FFB9D6','#FFCC9E'];
let slideTheme=Math.floor(Math.random()*SLIDE_THEMES.length);
const SLIDE_SAY={full:'排滿了！',train:'火車出發囉！'};

GAMES.slide=function(stage,L,done){
  const base=slideLevel(L,diff),isWide=()=>stage.clientWidth>stage.clientHeight*1.15;
  let wide=isWide(),lv=wide?slideTurn(base):base,{cols,rows}=lv;
  const theme=SLIDE_THEMES[slideTheme=(slideTheme+1)%SLIDE_THEMES.length];
  const root=div('g-slide'),train=div('sl-train'),rail=div('sl-rail'),box=div('sl-board'),field=div('sl-field'),floor=div('sl-floor');
  root.style.cssText=`--f:${theme.f};--fl:${theme.l};--fd:${theme.d};--a:${theme.a};--b:${theme.b};--goal:${lv.goal}`;
  train.innerHTML=SLIDE_LOCO;
  const cars=shuffle(SLIDE_CARS).slice(0,lv.goal).map(c=>{
    const e=div('sl-car');e.innerHTML=`<div class="sl-seat">${art('paw_print')}</div>${SLIDE_TUB(c)}`;train.append(e);return e;
  });
  const lane=div('sl-lane'),ghost=div('sl-ghost');lane.hidden=ghost.hidden=true;field.append(lane,ghost);
  let bands=[];
  box.append(field,floor);root.append(rail,train,box);
  const g=gen,valid=()=>g===gen&&root.isConnected;
  let list=slideStart(lv),cell=0,busy=true,held=null,cleared=0,seated=0,moves=0,finished=false,bumpAt=0,thudAt=0,plan=null;
  // 每一關每種動物挑兩種毛色（css 的 sl-v0～sl-v2）
  const coats=[1,2,3,4].map(()=>pick([0,1,2],2)),dress=len=>pick(coats[len-1],1)[0];
  const views=new Map();   // id → {el,body,x,y,len,look,face}

  /* ---------- 動物 ---------- */
  function add(b,y){
    const el=div('sl-block'),body=div('sl-body'),look=`sl-len${b.len} sl-v${dress(b.len)}`;
    el.style.setProperty('--len',b.len);body.innerHTML=`<i class="sl-mat"></i><div class="sl-art ${look}">${art(`slide_${b.len}`)}</div>`;
    body.style.setProperty('--dl',-Math.random()*3+'s');
    el.append(body);field.append(el);
    const v={id:b.id,el,body,x:b.x,y,len:b.len,look,face:1};views.set(b.id,v);
    turn(v,Math.random()<.5?1:-1);paint(v);return v;
  }
  const turn=(v,d)=>{v.face=d;v.body.style.setProperty('--face',d)};
  const paint=v=>{v.el.style.transform=`translate(${v.x*cell}px,${(rows-1-v.y)*cell}px)`};
  const blockOf=id=>list.find(b=>b.id===id);

  /* ---------- 版面 ---------- */
  const px=(el,x,y,w,h)=>{el.style.left=x+'px';el.style.top=y+'px';el.style.width=w+'px';el.style.height=h+'px'};
  function layout(){
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    if(isWide()!==wide&&views.size&&!busy&&!held&&cleared<base.goal)return rebuild();
    const side=W>H*1.15,pad=9;root.classList.toggle('is-wide',side);
    if(side){
      cell=Math.min((H-34-pad*2)/rows,(W*.68-pad*2)/cols);
      const bw=cols*cell+pad*2,bh=rows*cell+pad*2,car=Math.min(86,(H-30)/Math.ceil((lv.goal+1)/2)-8),tw=Math.min(car*2.7,W-bw-46),ox=(W-bw-tw-24)/2;
      root.style.setProperty('--car',car+'px');px(train,ox,8,tw,H-26);px(box,ox+tw+24,(H-bh)/2-6,bw,bh);
    }else{
      const units=lv.goal+1.25,tw=Math.min(W-16,560),th=Math.max(52,Math.min(112,tw/units*1.02,H*.17));
      cell=Math.min((W-20-pad*2)/cols,(H-th-44-pad*2)/rows,132);
      const bw=cols*cell+pad*2,bh=rows*cell+pad*2,spare=Math.max(0,H-th-bh-40),top=6+spare*.3;
      px(train,(W-tw)/2,top,tw,th);px(rail,0,top+th-10,W,9);px(box,(W-bw)/2,top+th+12+spare*.15,bw,bh);
    }
    root.style.setProperty('--u',cell+'px');field.style.inset=pad+'px';
    views.forEach(paint);
  }
  const client=(x,y)=>{const r=field.getBoundingClientRect();return [r.left+x*cell,r.top+(rows-y)*cell]};
  const middle=v=>client(v.x+v.len/2,v.y+.5);

  /* ---------- 動起來 ---------- */
  // 掉下去：越掉越快，落地壓扁
  function fall(){
    const drops=list.map(b=>({v:views.get(b.id),from:views.get(b.id).y,to:b.y})).filter(d=>d.v.y!==d.to);
    if(!drops.length)return Promise.resolve();
    const G=58;let t=0,rest=drops.length;
    return new Promise(ok=>FX.loop(dt=>{
      t+=reduceMotion?1:dt;
      for(const d of drops){
        if(d.down)continue;
        d.v.y=Math.max(d.to,d.from-G*t*t/2);paint(d.v);
        if(d.v.y===d.to){d.down=true;rest--;land(d.v,d.from-d.to)}
      }
      if(!rest){FX.after(140,ok);return false}
    }));
  }
  function land(v,far){
    FX.squash(v.body,300+far*40);
    // 好幾隻同時落地只響一聲
    if(performance.now()-thudAt>90){thudAt=performance.now();sfx.thud();buzz(15)}
    const at=client(v.x+v.len/2,v.y+.04);
    for(const k of [-1,1])FX.burst([at[0]+k*v.len*cell*.42,at[1]],{n:3,shape:'smoke',colors:['#FFFFFF','#FFF1DC'],speed:80,size:6,g:-40,up:10,life:.45});
    const under=list.find(b=>b.y===v.y-1&&b.x<v.x+v.len&&v.x<b.x+b.len);
    if(under)FX.squash(views.get(under.id).body,260);
  }
  // 推完以後：掉 → 消 → 再掉，連續好幾次就是連鎖
  async function run(){
    for(let chain=0;;chain++){
      list=slideSettle(list,cols);await fall();
      const full=slideFull(list,cols);if(!full.length)return;
      await party(full,chain);
    }
  }
  // 一排滿了：從左到右一隻一隻跳起來唱歌，然後一起跳上火車
  async function party(full,chain){
    const row=list.filter(b=>full.includes(b.y)).sort((a,b)=>a.y-b.y||a.x-b.x);
    cleared+=full.length;list=list.filter(b=>!full.includes(b.y));
    full.map(y=>bands[y]).forEach(e=>{e.classList.add('is-full');FX.after(900,()=>e.classList.remove('is-full'))});
    if(cleared===full.length&&!finished)say(SLIDE_SAY.full);
    sfx.sparkle();buzz(25);
    row.forEach((b,k)=>FX.after(k*85,()=>{
      const v=views.get(b.id);sfx.note(Math.min(11,k+chain*2),.16);
      if(!reduceMotion)v.body.animate([{translate:'0 0',scale:'1 1'},{translate:'0 6%',scale:'1.08 .84',offset:.25},{translate:'0 -34%',scale:'.96 1.1',offset:.6},{translate:'0 0',scale:'1.05 .92',offset:.9},{translate:'0 0',scale:'1 1'}],{duration:360,easing:'ease-out'});
      FX.burst(middle(v),{n:5,shape:'heart',colors:['#FF8FB8','#FFD0E1','#FFE38A'],speed:170,size:6,life:.7});
    }));
    if(full.length+chain>1)wow(full.length+chain);
    await FX.wait(row.length*85+330);
    sfx.whoosh();
    full.forEach((y,n)=>{
      const pack=row.filter(b=>b.y===y),lead=pack.reduce((a,b)=>b.len>a.len?b:a),car=cars[seated];
      if(seated<lv.goal)seated++;
      pack.forEach((b,k)=>{
        const v=views.get(b.id);views.delete(b.id);
        FX.burst(v.el,{n:6+b.len,shape:'star',colors:['#FFE38A','#FFFFFF',theme.f],speed:240,size:6});
        v.el.remove();
        FX.fly(`<div class="sl-fly ${v.look}${v.face<0?' sl-flip':''}">${art(`slide_${b.len}`)}</div>`,middle(v),car||train,{size:b.len*cell,arc:60+k*14,ms:520+k*50,toScale:Math.min(1,46/(b.len*cell)),then:b===lead?()=>sit(car,v,n+chain):undefined});
      });
    });
    await FX.wait(260);
  }
  // 坐上車廂（露出頭）
  function sit(car,{len,look},n){
    if(!car)return;
    car.classList.add('is-on');car.firstChild.innerHTML=`<div class="sl-head sl-head${len} ${look}">${art(`slide_${len}`)}</div>`;
    sfx.merge(Math.min(8,cars.indexOf(car)+n));FX.squash(car,360);buzz(15);
    FX.burst(car,{n:10,shape:'star',colors:['#FFE38A','#FFD0E1'],speed:170,size:5});FX.ring(car,{color:'#FFE38A',r:42,w:6});
    if(cars.every(c=>c.classList.contains('is-on')))finish();
  }
  function wow(n){
    const el=div('sl-wow');for(let i=0;i<Math.min(3,n);i++)el.innerHTML+=art('star');
    box.append(el);sfx.chime(n*2);FX.burst(box,{n:24,shape:'rect',speed:420,size:8,up:160,g:620,life:1.1});FX.after(1100,()=>el.remove());
  }
  // 底下長出新的一排，大家往上擠一格
  async function rise(sure){
    list=slideRise(list,lv,Math.random,sure);
    const row=list.filter(b=>!views.has(b.id));row.forEach(b=>add(b,-1));
    sfx.slide();tone(180,.2,'sine',0,.14);buzz(12);
    FX.after(120,()=>tone(240,.2,'sine',0,.14));
    const from=list.map(b=>[views.get(b.id),views.get(b.id).y,b.y]);
    await new Promise(ok=>FX.tween(340,k=>{for(const [v,a,c] of from){v.y=a+(c-a)*k;paint(v)}},{ease:'back',then:ok}));
    row.forEach(b=>FX.squash(views.get(b.id).body,260));
  }
  // 太高了：最滿的那一排先揮手回家，不算輸
  async function rescue(){
    const y=slideRescue(list),row=list.filter(b=>b.y===y);list=list.filter(b=>b.y!==y);
    sfx.bubble();
    row.forEach((b,k)=>{
      const v=views.get(b.id);views.delete(b.id);
      FX.after(k*70,()=>{sfx.drip();FX.burst(v.el,{n:8,shape:'smoke',colors:['#FFFFFF','#EAF6FF','#FFE9F2'],speed:120,size:9,g:-80,life:.7});
        v.body.animate([{translate:'0 0',opacity:1},{translate:'0 -60%',scale:'.2',opacity:0}],{duration:380,easing:'ease-in',fill:'forwards'});FX.after(380,()=>v.el.remove())});
    });
    await FX.wait(row.length*70+260);await run();
  }
  const height=()=>Math.max(-1,...list.map(b=>b.y))+1;
  async function grow(sure){
    while(height()>=rows)await rescue();
    await rise(sure);await run();
  }
  // 一次推完的整個流程
  async function turnOver(){
    busy=true;refresh();
    await run();moves++;
    if(lv.rise&&moves%lv.rise===0&&cleared<lv.goal)await grow();
    // 走不出「兩步內能消」的路，就再補一排
    for(let k=0;k<4&&cleared<lv.goal&&!((plan=slideBest(list,cols))?.step<3);k++)await grow(true);
    busy=false;refresh();layout();
  }
  function refresh(){
    plan=!busy&&cleared<lv.goal?slideBest(list,cols):null;
    views.forEach(v=>v.el.classList.toggle('is-next',diff===1&&!!plan&&plan.id===v.id));
    if(plan)views.get(plan.id).body.style.setProperty('--go',Math.sign(plan.x-blockOf(plan.id).x));
  }
  function finish(){
    if(finished)return;finished=true;
    root.classList.add('is-won');sfx.fanfare();buzz(40);say(SLIDE_SAY.train);
    cars.forEach((c,i)=>FX.after(i*70,()=>{FX.pop(c,1.15);FX.burst(c,{n:6,shape:'heart',colors:['#FF8FB8','#FFD0E1'],speed:180,size:6})}));
    [...views.values()].forEach((v,i)=>FX.after(i*45,()=>FX.squash(v.body,420)));
    // 露比站長從盤子底下冒出來揮手送行
    const ruby=div('sl-ruby');ruby.innerHTML=art('ruby_cheer');field.append(ruby);
    FX.after(260,()=>FX.burst(ruby,{n:16,shape:'heart',colors:['#FF8FB8','#FFD0E1','#FFE38A'],speed:260,size:8}));
    FX.after(450,()=>{
      const loco=train.querySelector('.sl-loco');let n=0;
      [740,980].forEach((f,i)=>tone(f,.32,'triangle',i*.18,.16));
      FX.tween(1000,k=>{train.style.transform=`translateX(${-(root.clientWidth+40)*k}px)`;if(k*9>n){n++;FX.burst(loco,{n:3,shape:'smoke',colors:['#FFFFFF','#F0F4FF'],speed:70,size:10,g:-160,life:.7});tone(130,.06,'square',0,.05)}},{ease:'in',then(){train.style.visibility='hidden'}});
    });
    FX.after(1560,done);
  }

  /* ---------- 推 ---------- */
  const voice=[[1250,1560],[760,620],[330,250],[190,150]];
  const cry=len=>voice[len-1].forEach((f,i)=>tone(f,.11,len>2?'sawtooth':'triangle',i*.08,len>2?.05:.14));
  function grab(b,e){
    const v=views.get(b.id),r=slideReach(list,cols,b);
    try{root.setPointerCapture(e.pointerId)}catch(_){}
    held={id:e.pointerId,b,v,x0:e.clientX,t0:performance.now(),at:b.x,...r,moved:false,col:b.x,bump:0};
    v.el.classList.add('is-held');sfx.pop();buzz(12);FX.pop(v.body,1.06,200);
  }
  // 被擋住的方向：隔壁被頂一下
  function knock(dir){
    if(performance.now()-bumpAt<260)return;bumpAt=performance.now();
    const {b}=held,o=list.find(k=>k.y===b.y&&k.id!==b.id&&(dir>0?k.x===held.max+b.len:k.x+k.len===held.min));
    tone(190,.07,'triangle',0,.16);buzz(8);
    const el=o?views.get(o.id).body:box;
    if(!reduceMotion)el.animate([{translate:'0 0'},{translate:dir*(o?5:3)+'px 0',offset:.3},{translate:'0 0'}],{duration:180});
  }
  // 放在第 x 格會掉到哪裡、會不會滿
  function preview(x){
    const next=slideSettle(slideMove(list,{id:held.b.id,x}),cols),b=next.find(k=>k.id===held.b.id),full=slideFull(next,cols);
    const drop=b.y!==held.b.y;
    ghost.hidden=lane.hidden=!drop;
    if(drop){
      for(const e of [ghost,lane]){e.style.setProperty('--x',x);e.style.setProperty('--len',b.len)}
      ghost.style.setProperty('--y',b.y);lane.style.setProperty('--y',b.y);lane.style.setProperty('--h',held.b.y-b.y);
    }
    ghost.classList.toggle('is-full',full.includes(b.y));
    bands.forEach((e,y)=>e.classList.toggle('is-glow',full.includes(y)));
    if(full.length){sfx.sparkle();buzz(12)}
  }
  function clearPreview(){ghost.hidden=lane.hidden=true;bands.forEach(e=>e.classList.remove('is-glow'))}
  function frame(dt){
    if(!held)return;
    const v=held.v;v.x+=(held.at-v.x)*(1-Math.exp(-dt*32));paint(v);
  }
  function glide(v,to,ms=130){
    const x0=v.x;
    return new Promise(ok=>FX.tween(ms,k=>{v.x=x0+(to-x0)*k;paint(v)},{ease:'back',then:ok}));
  }
  async function push(v,b,x,ms){
    const away=x!==b.x;busy=true;
    if(away){list=slideMove(list,{id:b.id,x});sfx.slide()}
    await glide(v,x,ms);
    if(away)turnOver();else{busy=false;refresh();layout()}
  }
  const local=e=>{const r=field.getBoundingClientRect();return {x:(e.clientX-r.left)/cell,y:rows-(e.clientY-r.top)/cell}};
  // 手指按到誰：沒按準就找最近的
  function near(p){
    let best=null,d=.45;
    for(const b of list){const dx=Math.max(b.x-p.x,0,p.x-b.x-b.len),dy=Math.max(b.y-p.y,0,p.y-b.y-1),k=Math.hypot(dx,dy);if(k<d){d=k;best=b}}
    return best;
  }
  root.addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(!valid()||!cell)return;
    if(held){
      // 第一根手指其實已經不見了（系統吃掉放開事件），或只是握手機的拇指一直壓著：放回去，讓新的手指玩
      const other=near(local(e));
      if(e.isPrimary||other&&other.id!==held.b.id&&!held.moved&&performance.now()-held.t0>350)letGo();
      else{sfx.drip();FX.ring([e.clientX,e.clientY],{color:'#fff',r:36,w:5,life:.35});return}
    }
    const car=e.target.closest?.('.sl-car,.sl-loco');
    if(car){FX.wobble(car,8);tone(740,.14,'triangle',0,.12);tone(980,.2,'triangle',.1,.12);FX.burst(car,{n:4,shape:'smoke',colors:['#FFFFFF'],speed:70,size:8,g:-120,life:.6});buzz(10);return}
    const b=near(local(e));
    if(b&&!busy&&!finished){grab(b,e);return}
    if(b){const v=views.get(b.id);v&&FX.squash(v.body,260);sfx.drip();return}
    sfx.drip();FX.burst([e.clientX,e.clientY],{n:4,colors:['#FFD75E','#FFC9DC','#C4E6FF'],speed:110,size:5,life:.5});
  });
  root.addEventListener('pointermove',e=>{
    if(!held||e.pointerId!==held.id)return;
    const dx=e.clientX-held.x0;
    if(!held.moved){if(Math.abs(dx)<TAP_SLOP)return;held.moved=true}
    const want=held.b.x+dx/cell,in_=Math.max(held.min,Math.min(held.max,want)),over=want-in_;
    held.at=in_+Math.tanh(over*.5)*.13;
    const dir=Math.sign(dx);if(dir&&Math.abs(dx)>16&&dir!==held.v.face)turn(held.v,dir);
    if(Math.abs(over)>.12){if(Math.sign(over)!==held.bump){held.bump=Math.sign(over);knock(held.bump)}}else held.bump=0;
    const col=Math.round(in_);
    if(col!==held.col){held.col=col;tone(430+col*40,.04,'triangle',0,.09);buzz(5);preview(col)}
  });
  // 不算數，直接放回原位
  function letGo(){
    const {b,v}=held;held=null;v.el.classList.remove('is-held');clearPreview();v.x=b.x;paint(v);
  }
  const up=e=>{
    if(!held||e.pointerId!==held.id)return;
    const {b,v,moved,col}=held,h=held;held=null;v.el.classList.remove('is-held');clearPreview();
    if(e.type!=='pointerup'){push(v,b,b.x);return}
    if(moved){
      // 停在旁邊一點點就能消的話，幫忙滑過去
      let x=col;
      const good=slideMoves(list,cols,b.id).filter(m=>Math.abs(m.x-h.at)<.85&&slideRun(slideMove(list,m),cols).cleared);
      if(good.length&&diff===1)x=good[0].x;
      push(v,b,x);return;
    }
    const m=slideBest(list,cols,b.id);cry(b.len);
    // 只會點的小孩也玩得下去：點了會自己滑去能消的地方；沒有一步能消的，就先滑到下一步能消的地方
    if(m&&(m.step===1||plan&&m.step<=plan.step)){turn(v,Math.sign(m.x-b.x));push(v,b,m.x,260);return}
    if(!reduceMotion)v.body.animate([{translate:'0 0',scale:'1 1'},{translate:'0 4%',scale:'1.06 .88',offset:.25},{translate:'0 -16%',scale:'.97 1.06',offset:.55},{translate:'0 0',scale:'1 1'}],{duration:340,easing:'ease-out'});
    FX.burst(middle(v),{n:4,shape:'heart',colors:['#FF8FB8','#FFD0E1'],speed:130,size:5,life:.6});
    if(diff===1)hintNow(plan?views.get(plan.id).el:v.el);
  };
  root.addEventListener('pointerup',up);root.addEventListener('pointercancel',up);

  // 開場：從下面那一排開始，一隻一隻掉進來
  function enter(){
    busy=true;
    root.style.setProperty('--cols',cols);root.style.setProperty('--rows',rows);
    bands.forEach(e=>e.remove());
    bands=Array.from({length:rows},(_,y)=>{const e=div('sl-band');e.style.setProperty('--y',y);lane.before(e);return e});
    layout();
    list.forEach(b=>{
      const v=add(b,b.y);
      if(!reduceMotion)v.body.animate([{translate:`0 -${cell*1.2}px`,opacity:0},{translate:'0 0',opacity:1,offset:.6},{scale:'1.1 .86',offset:.72},{scale:'1 1'}],{duration:420,delay:b.y*110+b.x*30,easing:'ease-in',fill:'backwards'});
      FX.after(b.y*110+b.x*30+250,()=>tone(150+b.len*20,.06,'sine',0,.1));
    });
    FX.after(lv.start*110+cols*30+300,()=>{busy=false;refresh();layout()});
  }
  // 手機轉了方向：換成適合的盤子重新排一盤，坐上車的還在
  function rebuild(){
    wide=isWide();lv=wide?slideTurn(base):base;({cols,rows}=lv);
    views.forEach(v=>v.el.remove());views.clear();list=slideStart(lv);enter();
  }
  stage.append(root);
  enter();
  FX.loop(frame);
  idleHint(prefer=>{
    if(busy||held||finished||!plan||!valid())return;
    let m=plan;
    if(prefer){const id=[...views.values()].find(v=>v.el===prefer)?.id,k=id&&slideBest(list,cols,id);if(k&&k.step<3)m=k}
    const v=views.get(m.id);if(!v)return;
    const dx=m.x-v.x;
    return {from:v.el,to:pointTarget(()=>{const [x,y]=middle(v);return [x+dx*cell,y]})};
  });
  return layout;
};
GAMES.slide.lines=Object.values(SLIDE_SAY);
