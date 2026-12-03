// 數字合合：用手指把相鄰的同數字連起來（或點一個再點旁邊一樣的），就滑到最後一格合成下一個數字；毛毛蟲一節一節長到目標，就變成蝴蝶飛去讓花開
const NM_SAY=['一','二','三','四','五','六','七','八','九','十'];
const NM_COLORS=['#FF8FB8','#FFA45C','#FFD04A','#86D86F','#4FCBBE','#63B3FF','#A98BFA','#F07BD0'];
// 每一關換一塊草地的顏色和會開的花：[亮, 暗, 洞]
const NM_FIELDS=[['#BEE8A0','#8FCF7C','#245E3233'],['#D9EFFF','#97CBF4','#1F4E7A33'],['#E6DDFF','#B7A5F0','#47318A33'],['#FFEBC4','#F3CB85','#7A4A1633']];
const NM_BLOOMS=['chain_a4','flower_tulip','flower_daisy','flower_rose'];
let nmRound=Math.floor(Math.random()*4);
// [幾乘幾, 目標數字, 要長大幾隻毛毛蟲, 掉下來的數字的比例, 好朋友會靠過來的最小數字（0＝每一種都會）]
const NM_LEVELS=[
  [4,3,2,{1:1},0],
  [5,4,1,{1:1},0],
  [5,4,2,{1:.8,2:.2},0],
  [5,5,1,{1:.8,2:.2},0],
  [5,5,2,{1:.55,2:.35,3:.1},4],
  [5,6,1,{1:.5,2:.4,3:.1},4],
  [5,6,1,{1:.55,2:.4,3:.05},4],
  [5,7,1,{2:.55,3:.4,4:.05},5],
  [5,7,1,{2:.6,3:.38,4:.02},5],
  [5,8,1,{3:.6,4:.38,5:.02},6],
  [5,8,1,{3:.64,4:.35,5:.01},6]
];
function nmLevel(L){
  const [size,goal,worms,spawn,friend]=NM_LEVELS[Math.max(0,Math.min(NM_LEVELS.length-1,L-2))];
  return {size,goal,worms,spawn,friend};
}
function nmRoll(spawn,rand=Math.random){
  let r=rand();const list=Object.entries(spawn);
  for(const [n,p] of list){r-=p;if(r<0)return +n}
  return +list.at(-1)[0];
}
function nmTouch(size,a,b){const dx=Math.abs(a%size-b%size),dy=Math.abs(Math.floor(a/size)-Math.floor(b/size));return a!==b&&dx<2&&dy<2}
const NM_NEAR={};
function nmAround(size,i){
  const near=NM_NEAR[size]||(NM_NEAR[size]=Array.from({length:size*size},(_,a)=>Array.from({length:size*size},(_,b)=>b).filter(b=>nmTouch(size,a,b))));
  return near[i];
}
// 所有相鄰的同數字（cells 是 {n} 的陣列）
function nmPairs(cells,size){
  const out=[];
  cells.forEach((t,i)=>{if(t)for(const j of nmAround(size,i))if(j>i&&cells[j]?.n===t.n)out.push([i,j])});
  return out;
}
// 下一步：連數字最大的那一對；放手的那一格旁邊最好就有合出來的數字
function nmPlan(cells,size){
  let best=null,score=-1;
  for(const [i,j] of nmPairs(cells,size))for(const path of [[i,j],[j,i]]){
    const n=cells[i].n,next=nmAround(size,path[1]).some(k=>cells[k]?.n===n+1);
    const s=n*10+(next?5:0)+Math.floor(path[1]/size)*.1;
    if(s>score){score=s;best=path}
  }
  return best;
}
// 合起來：整條線收進最後一格，變成下一個數字；其他格子空出來
function nmMerge(cells,path){
  const end=path.at(-1);
  path.slice(0,-1).forEach(i=>{cells[i]=null});
  cells[end].n++;
  return end;
}
// 往下掉、上面補新的：回傳 [{t,from,to}]，from 是負的代表從畫面上面掉下來的第幾格
function nmFall(cells,size,make){
  const moves=[];
  for(let c=0;c<size;c++){
    let hole=size-1;
    for(let r=size-1;r>=0;r--){
      const t=cells[r*size+c];if(!t)continue;
      if(r!==hole){cells[hole*size+c]=t;cells[r*size+c]=null;moves.push({t,from:r,to:hole,c})}
      hole--;
    }
    for(let k=1;hole>=0;hole--,k++){
      const t=make();cells[hole*size+c]=t;moves.push({t,from:-k,to:hole,c});
    }
  }
  return moves;
}
// 合出來的數字如果旁邊沒有一樣的，遠處的好朋友就跳過來跟旁邊的換位子：回傳 [好朋友, 讓位的格子]
function nmFriend(cells,size,i,min){
  const n=cells[i].n,near=nmAround(size,i);
  if(n<min||near.some(j=>cells[j].n===n))return null;
  const far=cells.findIndex((t,j)=>j!==i&&t.n===n);
  if(far<0)return null;
  const side=j=>(j%size===i%size||Math.floor(j/size)===Math.floor(i/size)?0:.5);
  const to=near.reduce((a,b)=>cells[b].n+side(b)<cells[a].n+side(a)?b:a);
  [cells[far],cells[to]]=[cells[to],cells[far]];
  return [to,far];
}
// 沒得連：重新排，保證至少有一對；湊不出一對就把一個變成跟旁邊一樣
function nmShuffle(cells,size,rand=Math.random){
  for(let i=cells.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]]}
  if(nmPairs(cells,size).length)return;
  const i=cells.findIndex((t,x)=>cells.some((o,y)=>y!==x&&o.n===t.n));
  if(i>=0){
    const j=cells.findIndex((o,y)=>y!==i&&o.n===cells[i].n),k=nmAround(size,i)[0];
    [cells[j],cells[k]]=[cells[k],cells[j]];
  }else{
    const low=cells.reduce((a,t,x)=>t.n<cells[a].n?x:a,0);
    cells[nmAround(size,low)[0]].n=cells[low].n;
  }
}
function nmStart(lv,rand=Math.random){
  const cells=Array.from({length:lv.size**2},()=>({n:nmRoll(lv.spawn,rand)}));
  while(!nmPairs(cells,lv.size).length)nmShuffle(cells,lv.size,rand);
  return cells;
}
const NM_FACE='<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="#2F3A68" stroke-width="5" stroke-linecap="round"><path d="M36 18C30 2 18 0 14 8M64 18C70 2 82 0 86 8" stroke="#FFFDF7" stroke-width="10"/><path d="M36 16C30 2 18 0 14 8M64 16C70 2 82 0 86 8"/><circle cx="14" cy="9" r="6" fill="#FFD35C" stroke-width="4"/><circle cx="86" cy="9" r="6" fill="#FFD35C" stroke-width="4"/><circle cx="50" cy="56" r="40" fill="url(#nmhead)"/><defs><radialGradient id="nmhead" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#E6FBB8"/><stop offset="1" stop-color="#9BDB6C"/></radialGradient></defs><ellipse cx="36" cy="30" rx="9" ry="5" fill="#fff" stroke="none" opacity=".8" transform="rotate(-24 36 30)"/><g fill="#2F3A68" stroke="none"><circle cx="34" cy="53" r="7.5"/><circle cx="66" cy="53" r="7.5"/></g><g fill="#fff" stroke="none"><circle cx="36.5" cy="50" r="2.8"/><circle cx="68.5" cy="50" r="2.8"/></g><g fill="#FF9EC0" stroke="none" opacity=".9"><ellipse cx="22" cy="66" rx="7" ry="5"/><ellipse cx="78" cy="66" rx="7" ry="5"/></g><path d="M40 68q10 12 20 0z" fill="#FF5A7A" stroke-width="4" stroke-linejoin="round"/></svg>';
// 毛毛蟲的身體怎麼彎：[每節往右幾個身寬, 上下起伏（一節一節輪流）]，挑能讓毛毛蟲最大的
const NM_WAVES=[[.86,[0,.15,.1,-.09,-.15]],[.72,[-.2,.2]],[.62,[0,.56,0,-.56]]];
// w×h 裡毛毛蟲（n 節）能多大、每一節的位子（都以身寬為 1）
function nmWorm(n,w,h){
  return NM_WAVES.map(([dx,ys])=>{
    const y=k=>ys[k%ys.length],list=ys.slice(0,n),top=Math.max(.1-Math.min(...list),.26-ys[0]),tall=top+Math.max(...list)+1.12,wide=(n-1)*dx+1.08;
    return {d:Math.min(w/wide,h/tall,104),wide,tall,at:k=>[k*dx,top+y(k)]};
  }).reduce((a,b)=>b.d>a.d*1.06?b:a);
}
// 數字磚的內容：大數字＋一樣多的點點（五個一排）
function nmFaceOf(n){return `<b>${n}</b><span class="nm-dots">${'<i></i>'.repeat(n)}</span>`}

GAMES.nummerge=function(stage,L,done){
  const lv=nmLevel(L),{size,goal}=lv,cells=nmStart(lv);
  const root=div('g-nummerge'),side=div('nm-side'),worm=div('nm-worm'),garden=div('nm-garden'),board=div('nm-board'),next=div('nm-next');
  let geo=null,busy=true,finished=false,made=0,trace=null,idle=0,grown=0,chosen=null,early=null;
  const field=NM_FIELDS[nmRound++%NM_FIELDS.length],blooms=shuffle(NM_BLOOMS);
  field.forEach((c,i)=>root.style.setProperty('--f'+i,c));
  const color=n=>NM_COLORS[(n-1)%NM_COLORS.length];
  const ms=v=>reduceMotion?Math.min(v,80):v;
  const anim=(el,frames,t,easing='ease-out')=>el.animate(frames,{duration:ms(t),easing});

  /* ---------- 毛毛蟲：1～目標，做到哪裡亮到哪裡 ---------- */
  const head=div('nm-seg nm-head');head.innerHTML=NM_FACE;
  const segs=Array.from({length:goal},(_,k)=>{const s=div('nm-seg');s.style.setProperty('--c',color(k+1));s.innerHTML=`<b>${k+1}</b>`;return s});
  const parts=[head,...segs];
  parts.forEach((s,k)=>{s.style.setProperty('--d',-k*.16+'s');worm.prepend(s)});
  segs[goal-1].classList.add('goal');
  segs[goal-1].insertAdjacentHTML('beforeend',art('star','nm-crown'));
  const light=n=>{made=n;segs.forEach((s,k)=>{s.classList.toggle('on',k<n);s.classList.toggle('now',k===n)})};
  const most=()=>Math.max(...cells.map(t=>t?t.n:0));
  const buds=Array.from({length:lv.worms},()=>{const f=div('nm-bud');f.innerHTML=art('chain_a3');garden.append(f);return f});

  /* ---------- 磚塊 ---------- */
  for(let i=0;i<size*size;i++)board.append(div('nm-hole'));
  board.insertAdjacentHTML('beforeend','<svg class="nm-line" aria-hidden="true"><path class="nm-glow"/><path class="nm-core"/></svg>');
  const [glow,core]=board.querySelectorAll('path');
  side.append(worm,garden);root.append(side,board,next);stage.append(root);
  const xy=(r,c)=>[geo.pad+c*geo.cell,geo.pad+r*geo.cell],spot=i=>xy(Math.floor(i/size),i%size);
  const put=(t,i)=>{const [x,y]=spot(i);t.el.style.translate=`${x}px ${y}px`};
  function dress(t){
    t.el=t.el||board.appendChild(div('nm-tile'));
    if(!t.body){t.body=div('nm-body');t.el.append(t.body);t.el.dataset.tap='1'}
    t.el.style.setProperty('--c',color(t.n));t.body.innerHTML=nmFaceOf(t.n);
    return t;
  }
  cells.forEach(dress);light(most());
  const hop=(t,h=.18)=>{if(!reduceMotion)anim(t.body,[{translate:'0 0',scale:'1 1'},{translate:'0 0',scale:'1.1 .88',offset:.2},{translate:`0 ${-geo.cell*h}px`,scale:'.95 1.06',offset:.5},{translate:'0 0',scale:'1.08 .92',offset:.82},{translate:'0 0',scale:'1 1'}],400)};
  // 掉下來：越遠越久，落地扁一下
  function fall(moves,then){
    let last=0;
    moves.forEach(({t,from,to,c},k)=>{
      const [x,y]=xy(to,c),y0=from<0?geo.pad+(from-.4)*geo.cell:xy(from,c)[1],time=140+Math.sqrt(Math.abs(y-y0)/geo.cell)*110,delay=c*14;
      if(!t.el)dress(t);
      t.el.style.translate=`${x}px ${y}px`;
      t.el.animate([{translate:`${x}px ${y0}px`,opacity:from<0?0:1},{opacity:1,offset:.25},{translate:`${x}px ${y}px`}],{duration:ms(time),delay:ms(delay),easing:'cubic-bezier(.5,0,.9,.6)',fill:'backwards'});
      const end=ms(delay)+ms(time);last=Math.max(last,end);
      FX.after(end,()=>{FX.squash(t.body,300);if(k%3===0)tone(150+c*18,.08,'sine',0,.1)});
    });
    FX.after(last+30,then);
  }

  /* ---------- 連線 ---------- */
  const cellAt=(x,y,reach)=>{
    const c=Math.floor((x-geo.pad)/geo.cell),r=Math.floor((y-geo.pad)/geo.cell);
    if(c<0||r<0||c>=size||r>=size)return -1;
    return Math.hypot(x-geo.pad-(c+.5)*geo.cell,y-geo.pad-(r+.5)*geo.cell)<geo.cell*reach?r*size+c:-1;
  };
  const local=e=>{const r=board.getBoundingClientRect();return [e.clientX-r.left-board.clientLeft,e.clientY-r.top-board.clientTop]};
  const mid=i=>spot(i).map(v=>v+geo.cell/2);
  function draw(){
    if(!trace){glow.setAttribute('d','');core.setAttribute('d','');next.classList.remove('show');return}
    const pts=trace.path.map(mid),last=pts.at(-1),n=cells[trace.path[0]].n;
    let [fx,fy]=[trace.x-last[0],trace.y-last[1]];const far=Math.hypot(fx,fy)||1,k=Math.min(1,geo.cell*.75/far);
    const d='M'+pts.map(p=>p.join(' ')).join('L');
    glow.setAttribute('d',d);core.setAttribute('d',d+`L${last[0]+fx*k} ${last[1]+fy*k}`);
    board.style.setProperty('--line',color(n));
    // 手指上方先看到會變成幾
    const show=trace.path.length>1;
    next.classList.toggle('show',show);
    if(show){
      const b=board.getBoundingClientRect(),r=root.getBoundingClientRect(),w=geo.cell*.8;
      next.style.setProperty('--c',color(n+1));
      if(next.dataset.n!==String(n+1)){next.dataset.n=n+1;next.innerHTML=`<b>${n+1}</b>`}
      const x=b.left-r.left+last[0],y=b.top-r.top+last[1]-geo.cell*1.25;
      next.style.translate=`${Math.max(0,Math.min(r.width-w,x-w/2))}px ${Math.max(0,y-w/2)}px`;
    }
  }
  function select(i){
    trace.path.push(i);const t=cells[i],k=trace.path.length-1;
    t.el.classList.add('on');
    anim(t.body,[{scale:1},{scale:1.2,offset:.4},{scale:1}],240);
    sfx.note(k+cells[i].n-1);buzz(12);
    FX.ring(t.el,{color:'#FFFDF7',r:geo.cell*.6,w:5,life:.28});
  }
  function reachTo(x,y){
    const i=cellAt(x,y,.46),p=trace.path,last=p.at(-1);
    if(i<0||i===last)return;
    if(i===p.at(-2)){
      cells[last].el.classList.remove('on');p.pop();sfx.note(p.length+cells[i].n-2);
      return;
    }
    if(!p.includes(i)&&nmTouch(size,last,i)){
      if(cells[i].n===cells[last].n){select(i);trace.no=-1}
      else if(trace.no!==i&&cellAt(x,y,.3)===i){trace.no=i;FX.wobble(cells[i].body,7,300);tone(200,.07,'sine',0,.1)}
    }
  }
  const begin=(e,x,y,i)=>{early=null;trace={id:e.pointerId,path:[],x,y,no:-1};select(i);draw()};
  board.addEventListener('pointerdown',e=>{
    e.preventDefault();calm();
    const [x,y]=local(e),i=cellAt(x,y,.72);
    if(finished||trace||i<0)return;
    try{board.setPointerCapture(e.pointerId)}catch(_){}
    if(busy){early=e.pointerId;FX.pop(cells[i]?.body,1.1,200);buzz(8);return}
    begin(e,x,y,i);
  });
  board.addEventListener('pointermove',e=>{
    // 磚塊還在掉就先按住的：一停穩就接著連
    if(!trace&&early===e.pointerId&&!busy&&!finished){const [x,y]=local(e),i=cellAt(x,y,.6);if(i>=0)begin(e,x,y,i)}
    if(!trace||e.pointerId!==trace.id)return;
    // 手指滑很快也一格一格補起來
    const [x,y]=local(e),x0=trace.x,y0=trace.y,n=Math.max(1,Math.ceil(Math.hypot(x-x0,y-y0)/(geo.cell*.2)));
    for(let k=1;k<=n;k++)reachTo(x0+(x-x0)*k/n,y0+(y-y0)*k/n);
    trace.x=x;trace.y=y;draw();
  });
  const release=e=>{
    if(e.pointerId===early)early=null;
    if(!trace||e.pointerId!==trace.id)return;
    const path=trace.path;trace=null;draw();
    path.forEach(i=>cells[i].el.classList.remove('on'));
    if(e.type==='pointerup'&&path.length>1)merge(path);
    else if(e.type==='pointerup')tap(path[0]);
    else path.forEach(i=>FX.squash(cells[i].body));
  };
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>board.addEventListener(n,release));
  // 不會拖也能玩：點一個、再點旁邊一樣的就合；同一個點兩下，旁邊一樣的自己跳過來
  function tap(i){
    const mates=nmAround(size,i).filter(j=>cells[j].n===cells[i].n),from=chosen?cells.indexOf(chosen):-1;
    choose(null);
    if(from===i&&mates.length){merge([mates.at(-1),i]);return}
    if(mates.includes(from)){merge([from,i]);return}
    poke(i,mates);
    if(mates.length)choose(cells[i]);
  }
  function choose(t){chosen?.el.classList.remove('pick');chosen=t;t?.el.classList.add('pick')}
  // 只點一下：跳一下，旁邊一樣的也跟著跳
  function poke(i,mates){
    hop(cells[i],.24);say(NM_SAY[cells[i].n-1]);FX.burst(cells[i].el,{n:5,size:4,speed:110,life:.4,colors:[color(cells[i].n),'#fff']});
    mates.forEach((j,k)=>FX.after(120+k*60,()=>{if(cells[j]){hop(cells[j]);sfx.note(cells[j].n+k)}}));
    if(diff===1)hintNow();
  }
  function merge(path){
    busy=true;choose(null);
    const end=path.at(-1),tile=cells[end],n=tile.n,step=Math.min(85,380/(path.length-1));
    tile.el.classList.add('eat');
    sfx.slide();
    path.slice(0,-1).forEach((i,k)=>{
      const t=cells[i],way=path.slice(k).map(j=>{const [x,y]=spot(j);return {translate:`${x}px ${y}px`}}),time=step*(way.length-1);
      way.at(-1).scale=.7;
      t.el.classList.add('go');put(t,end);
      anim(t.el,way,time,'linear');
      FX.after(ms(time),()=>{
        t.el.remove();FX.squash(tile.body,220);tone(420+(path.length-1-k)*70,.09,'triangle');
        FX.burst(tile.el,{n:4,shape:'dot',size:5,speed:150,life:.35,colors:[color(n),'#fff']});
      });
    });
    FX.after(ms(step*(path.length-1))+50,()=>{
      nmMerge(cells,path);dress(tile);tile.el.classList.remove('eat');
      const v=tile.n,first=v>made;
      anim(tile.body,[{scale:.6,rotate:'-10deg'},{scale:1.36,rotate:'5deg',offset:.4},{scale:.92,rotate:'-2deg',offset:.7},{scale:1,rotate:'0deg'}],440);
      FX.ring(tile.el,{color:color(v),r:geo.cell*1.1,w:10});FX.ring(tile.el,{color:'#FFFFFF',r:geo.cell*.7,w:5,life:.3});
      FX.burst(tile.el,{n:8+path.length*2+v,size:6+v*.5,speed:210+v*14,colors:[color(v),color(n),'#FFD35C','#FFFFFF']});
      sfx.merge(v);if(path.length>3)sfx.sparkle();buzz(16+path.length*4);say(NM_SAY[v-1]);
      if(first)grow(v,tile);
      if(v===goal){tile.el.classList.add('win');FX.after(ms(620),()=>fly(tile));return}
      FX.after(130,()=>fall(nmFall(cells,size,()=>({n:nmRoll(lv.spawn)})),()=>settle(tile)));
    });
  }
  // 毛毛蟲長一節：數字從磚塊飛上去
  function grow(v,tile){
    const s=segs[v-1];
    FX.fly(`<span class="nm-mini" style="--c:${color(v)}">${v}</span>`,tile.el,s,{size:geo.cell*.7,ms:520,arc:30,toScale:.7,then:()=>{
      light(v);FX.pop(s,1.5,380);FX.ring(s,{color:color(v),r:50});FX.burst(s,{n:8,colors:[color(v),'#FFD35C']});sfx.chime(v-1);
      parts.forEach((p,k)=>FX.after(k*40,()=>FX.squash(p,300)));
    }});
  }
  // 長大了：毛毛蟲變成蝴蝶，飛去讓花苞開花；還有花苞就再來一隻毛毛蟲
  function fly(tile){
    const bud=buds[grown++],last=grown===buds.length,c=FX.center(parts[parts.length>>1]);
    sfx.sparkle();
    parts.forEach((p,k)=>FX.after(k*50,()=>{
      FX.burst(p,{n:6,size:6,colors:[k?color(k):'#9BDB6C','#FFD35C']});sfx.note(k+2);
      p.style.visibility='hidden';
    }));
    FX.after(ms(parts.length*50+80),()=>FX.fly(art('butterfly'),c,bud,{size:92,ms:820,arc:70,toScale:.5,then:()=>{
      bud.innerHTML=art(blooms[buds.indexOf(bud)])+art('butterfly','nm-fly');
      FX.pop(bud,1.5,420);FX.burst(bud,{n:16,shape:'heart',colors:['#FF7AA8','#FFB3CF','#FFD35C']});FX.ring(bud,{color:'#FF7AA8',r:70});
      sfx.chime(4);buzz(30);
      if(last)finish();
    }}));
    if(last)return;
    anim(tile.el,[{scale:1},{scale:1.2,offset:.3},{scale:.2,opacity:0}],260);
    FX.after(ms(250),()=>{
      const i=cells.indexOf(tile);
      FX.burst(tile.el,{n:10});tile.el.remove();cells[i]=null;
      fall(nmFall(cells,size,()=>({n:nmRoll(lv.spawn)})),rest);
      FX.after(ms(500),crawlIn);
    });
  }
  // 新的毛毛蟲一節一節爬進來
  function crawlIn(){
    light(most());
    parts.forEach((p,k)=>FX.after(k*55,()=>{
      p.style.visibility='';tone(380+k*45,.07,'triangle',0,.12);
      anim(p,[{translate:'-60px 0',opacity:0,scale:.6},{translate:'6px 0',opacity:1,scale:1.08,offset:.7},{translate:'0 0',scale:1}],320);
    }));
  }
  // 停穩之後：好朋友跳過來，或是沒得連就洗牌
  function settle(tile){
    const i=cells.indexOf(tile),pair=nmFriend(cells,size,i,lv.friend);
    if(pair){
      const [a,b]=pair;jump(cells[a],b,a,.9);jump(cells[b],a,b,.15);
      sfx.whoosh();
      FX.after(ms(380),()=>{hop(cells[a],.14);hop(tile,.14);sfx.note(tile.n+1);FX.burst(cells[a].el,{n:6,shape:'heart',size:6,speed:130,colors:['#FF7AA8','#FFB3CF']});rest()});
    }else rest();
  }
  function jump(t,from,to,h){
    const [x0,y0]=spot(from),[x1,y1]=spot(to),f=[];
    for(let k=0;k<=10;k++){const u=k/10;f.push({translate:`${x0+(x1-x0)*u}px ${y0+(y1-y0)*u-geo.cell*h*4*u*(1-u)}px`})}
    t.el.classList.add('leap');put(t,to);anim(t.el,f,380,'ease-in-out');
    FX.after(ms(380),()=>{t.el.classList.remove('leap');FX.squash(t.body,260)});
  }
  function rest(){
    if(nmPairs(cells,size).length){busy=false;calm();return}
    const before=new Map(cells.map((t,i)=>[t,i]));
    nmShuffle(cells,size);sfx.whoosh();
    cells.forEach((t,i)=>{dress(t);jump(t,before.get(t),i,.35)});
    FX.after(ms(420),rest);
  }
  function calm(){
    clearTimeout(idle);board.querySelectorAll('.lean').forEach(e=>e.classList.remove('lean'));
    if(!finished)idle=FX.after(2600,()=>{if(!busy&&!trace)nmPlan(cells,size).forEach(i=>cells[i].el.classList.add('lean'))});
  }
  // 過關：大家跳舞，每朵花飛出蝴蝶
  function finish(){
    finished=true;calm();
    cells.forEach((t,i)=>{if(t)FX.after(((i%size)+Math.floor(i/size))*55,()=>hop(t,.24))});
    buds.forEach((f,k)=>FX.after(k*120,()=>{
      FX.squash(f);sfx.note(5+k*2);
      for(let j=-1;j<2;j++){const c=FX.center(f);FX.fly(art('butterfly'),c,[c.x+j*90,Math.max(24,c.y-120+Math.abs(j)*36)],{size:40,ms:850,arc:20,spin:j*26})}
    }));
    FX.after(1000,done);
  }

  root.addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(e.target.closest('.nm-board,.nm-worm'))return;
    const bud=e.target.closest('.nm-bud');
    if(bud){FX.wobble(bud,12);sfx.note(4);buzz(12);FX.burst(bud,{n:6,shape:'heart',size:6,speed:130,colors:['#FF7AA8','#FFB3CF']})}
    else{sfx.drip();FX.ring([e.clientX,e.clientY],{color:'#FFFFFF',r:34,w:5,life:.3})}
  });
  worm.addEventListener('pointerdown',e=>{
    e.preventDefault();const p=e.target.closest('.nm-seg');if(!p)return;
    FX.squash(p);sfx.note(parts.indexOf(p)+1);buzz(12);FX.burst(p,{n:5,size:5,speed:120});
    const k=segs.indexOf(p);if(k>=0)say(NM_SAY[k]);
  });
  idleHint(()=>{
    if(busy||finished||trace)return;
    return {path:nmPlan(cells,size).map(i=>cells[i].el)};
  });
  // 開場：磚塊一個一個蹦出來
  cells.forEach((t,i)=>{
    const wait=((i%size)+Math.floor(i/size))*45;
    t.body.animate([{scale:.5,opacity:0},{scale:1.14,opacity:1,offset:.6},{scale:1}],{duration:ms(300),delay:ms(wait),fill:'backwards',easing:'ease-out'});
    if(i%size===Math.floor(i/size))FX.after(wait+100,()=>sfx.note(i%size));
  });
  FX.after(ms(size*90+260),rest);

  // 毛毛蟲從左到右排一行小波浪，1、2、3 一看就是順序
  function layWorm(w,h){
    const {d,wide,tall,at}=nmWorm(parts.length,w,h);
    worm.style.width=w+'px';worm.style.height=d*tall+'px';worm.style.setProperty('--seg',d+'px');
    parts.forEach((p,k)=>{
      const [x,y]=at(k);
      p.style.left=(w-(wide-.08)*d)/2+x*d+'px';p.style.top=y*d+'px';
    });
  }
  return ()=>{
    const W=root.clientWidth,H=root.clientHeight,wide=W>H*1.25,pad=10,gap=14;
    root.classList.toggle('wide',wide);
    const cell=Math.floor(Math.min((wide?W*.58:W)-pad*2,H-(wide?0:Math.max(136,H*.25))-pad*2)/size),full=cell*size+pad*2;
    const budH=Math.max(44,Math.min((wide?H:H-full)*.4,150));
    geo={cell,pad};
    root.style.setProperty('--cell',cell+'px');root.style.setProperty('--bud',budH+'px');
    board.style.width=board.style.height=full+'px';
    layWorm(wide?Math.min(W-full-gap*2,440):W,(wide?H:H-full-gap*2)-budH);
    board.querySelectorAll('.nm-hole').forEach((e,i)=>{const [x,y]=spot(i);e.style.translate=`${x}px ${y}px`});
    cells.forEach((t,i)=>{if(t)put(t,i)});
    next.style.translate='0 0';draw();
  };
};
GAMES.nummerge.lines=NM_SAY;
