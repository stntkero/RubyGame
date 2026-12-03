// 誰不一樣：一群一樣的動物裡找出不一樣的那一個，一關三題，每題不一樣的方式都不同
// 頭頂和眼睛的位置（圖的寬高 %）：戴帽子、蝴蝶結、眼鏡用
const ODD_HEADS={
  patient_cat_happy:[46,12,45,31],patient_dog_happy:[45,5,45,28],patient_panda_happy:[48,6,48,31],patient_bear_happy:[49,7,48,31],
  kitten_full_white:[44,12,44,37],kitten_full_gray:[44,12,44,37],kitten_full_orange:[44,12,44,37],kitten_full_calico:[44,12,44,37]
};
// 每一組顏色接近；「動物不一樣」的題目從兩組各挑一個，才會完全不同
const ODD_ANIMALS=[['cat','lion','monkey','bear','dog','giraffe'],['rabbit','patient_rabbit_happy'],['panda','patient_panda_happy'],['frog','turtle'],['pig','sea_octopus'],['chick','bee'],['whale','elephant'],['unicorn']];
const ODD_THINGS=['strawberry','banana','watermelon','car','fire_truck','balloon','sunflower','icecream','cupcake','mushroom','rocket','apple'];
// 變色以後還是漂亮的角度：[完全不同的顏色],[只差一點的顏色]
const ODD_HUES={frog:[[110,200],[50]],pig:[[140,230],[-50]],whale:[[110,140],[50]],chick:[[140,230],[-50]],sea_octopus:[[170,260],[-50,50]],car:[[260],[-50]],strawberry:[[230],[-50]],balloon:[[170,260],[-50,50]],candy:[[170,260],[-50]],sea_crab:[[140,230],[-50]]};
const ODD_FACING=['car','fire_truck','ambulance','police_car','helicopter','rocket','turtle','fish','unicorn','whale','sea_dolphin','pig','elephant','ladybug'];
const ODD_FURS=[['kitten_full_white','kitten_full_orange','kitten_full_black'],['sleep_orange','sleep_white','sleep_pink','sleep_black'],['goo_green','goo_purple','goo_orange','goo_blue']];
const oddAny=(a,r)=>a[Math.floor(r()*a.length)];
const oddTwo=(a,r)=>{const x=oddAny(a,r);return [x,oddAny(a.filter(y=>y!==x),r)]};
const oddPaint=(near,r)=>{const id=oddAny(Object.keys(ODD_HUES),r);return [{id},{id,hue:oddAny(ODD_HUES[id][near],r)}]};
const oddAnimal=r=>oddAny(oddAny(ODD_ANIMALS,r),r);
// 熊貓的黑眼圈戴眼鏡看不清楚
const oddWear=(wear,r,both)=>{const id=oddAny(Object.keys(ODD_HEADS).filter(h=>wear!=='glasses'||h!=='patient_panda_happy'),r);return both?[{id,wear},{id}]:[{id},{id,wear}]};
// d：難度；make：[一般的樣子, 不一樣的樣子]。樣子＝{id, hue 變色, flip 轉向, turn 歪幾度, scale 大小, wear 配件}
const ODD_WAYS={
  thing:{d:1,make:r=>[{id:oddAnimal(r)},{id:oddAny(ODD_THINGS,r)}]},
  animal:{d:1,make:r=>oddTwo(ODD_ANIMALS,r).map(g=>({id:oddAny(g,r)}))},
  fur:{d:1,make:r=>oddTwo(oddAny(ODD_FURS,r),r).map(id=>({id}))},
  paint:{d:1,make:r=>oddPaint(0,r)},
  upside:{d:2,make:r=>{const id=oddAnimal(r);return [{id},{id,turn:180}]}},
  size:{d:2,make:r=>{const id=oddAnimal(r);return [{id},{id,scale:.55}]}},
  big:{d:2,make:r=>{const id=oddAnimal(r);return [{id,scale:.6},{id,scale:1.06}]}},
  hat:{d:2,make:r=>oddWear('party_hat',r)},
  flip:{d:3,make:r=>{const id=oddAny(ODD_FACING,r),flip=r()<.5;return [{id,flip},{id,flip:!flip}]}},
  face:{d:3,make:r=>{const id=oddAny(['cat','dog','panda','bear','rabbit'],r);return [{id:`patient_${id}_happy`},{id:'patient_'+id}]}},
  nobow:{d:3,make:r=>oddWear('pink_bow',r,true)},
  nohat:{d:3,make:r=>oddWear('royal_crown',r,true)},
  glasses:{d:3,make:r=>oddWear('glasses',r)},
  hue:{d:4,make:r=>oddPaint(1,r)},
  little:{d:4,make:r=>{const id=oddAnimal(r);return [{id},{id,scale:.74}]}},
  tilt:{d:4,make:r=>{const id=oddAnimal(r);return [{id,scale:.88},{id,scale:.88,turn:oddAny([38,-38],r)}]}},
  noglasses:{d:4,make:r=>oddWear('glasses',r,true)}
};
// n：三題各幾張；lo～hi：不一樣的方式有多難
const ODD_LEVELS=[[[4,4,6],1,1],[[4,6,6],1,2],[[6,6,9],1,2],[[6,9,9],2,3],[[9,9,12],2,3],[[9,12,12],3,3],[[12,12,16],3,4],[[12,16,16],3,4],[[16,16,20],3,4],[[16,20,20],3,4],[[20,20,20],3,4]];
function oddLevel(L){const [n,lo,hi]=ODD_LEVELS[Math.max(0,Math.min(ODD_LEVELS.length-1,L-2))];return {n,lo,hi}}
function oddRound(L,rand=Math.random){
  const {n,lo,hi}=oddLevel(L),left=Object.keys(ODD_WAYS).filter(w=>ODD_WAYS[w].d>=lo&&ODD_WAYS[w].d<=hi),ways=[],used=new Set();
  while(ways.length<n.length)ways.push(left.splice(Math.floor(rand()*left.length),1)[0]);
  ways.sort((a,b)=>ODD_WAYS[a].d-ODD_WAYS[b].d);
  return ways.map((way,i)=>{
    let q;
    for(let k=0;k<12;k++){q=ODD_WAYS[way].make(rand);if(!used.has(q[0].id)&&!used.has(q[1].id))break}
    q.forEach(l=>used.add(l.id));
    return {way,n:n[i],base:q[0],odd:q[1],at:Math.floor(rand()*n[i])};
  });
}
// n 張卡在 W×H 裡怎麼排最大（排得剛好整齊的優先）
function oddGrid(n,W,H){
  let best=null;
  for(let cols=1;cols<=n;cols++){
    const rows=Math.ceil(n/cols),gap=n>9?8:12,edge=n>9?6:8;
    let w=Math.min((W-gap*(cols-1))/cols,250),h=Math.min((H-(gap+edge)*rows+gap)/rows,w*1.24);
    w=Math.min(w,h*1.15);
    const score=Math.min(w,h)*(n%cols?.9:1);
    if(!best||score>best.score)best={cols,rows,w,h,gap,edge,score};
  }
  return best;
}
// 一個樣子畫成 HTML；room：要戴高高的帽子，身體縮小留位置
function oddLook({id,hue=0,flip,turn=0,scale=1,wear},room){
  let acc='';
  if(wear){
    const [hx,hy,ex,ey]=ODD_HEADS[id],size={party_hat:54,pink_bow:44,royal_crown:54,glasses:56}[wear];
    const [x,y]=wear==='glasses'?[ex,ey]:[hx,hy+{party_hat:-17,pink_bow:2,royal_crown:-9}[wear]];
    acc=`<span class="odd-wear" style="left:${x}%;top:${y}%;--k:${size/100}">${art(wear)}</span>`;
  }
  return `<div class="odd-pic${room?' room':''}" style="transform:scaleX(${flip?-1:1}) rotate(${turn}deg) scale(${scale});${hue?`filter:hue-rotate(${hue}deg)`:''}">${art(id)}${acc}</div>`;
}
const ODD_GLASS='<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M36 36l16 16" stroke="#2F3A68" stroke-width="13" stroke-linecap="round"/><path d="M38 38l14 14" stroke="#B28BF2" stroke-width="7" stroke-linecap="round"/><circle cx="23" cy="23" r="18" fill="#E4F6FF" fill-opacity=".85" stroke="#2F3A68" stroke-width="9"/><circle cx="23" cy="23" r="18" fill="none" stroke="#FF8FB8" stroke-width="4"/><path d="M13 21c1-5 4-8 9-9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>';
const ODD_TINTS=['#FFD9E6','#CFEBFF','#FFEBA8','#D3F3C8','#E3D6FF','#FFDDC2'];
const ODD_SAY=['找到了！','就是它！','眼睛好亮！'];
GAMES.odd=function(stage,L,done){
  const quiz=oddRound(L),tints=pick(ODD_TINTS,quiz.length);
  const root=div('g-odd'),top=div('odd-top'),ruby=div('odd-ruby'),lamps=div('odd-lamps'),grid=div('odd-grid');
  ruby.innerHTML=`<div class="odd-cat">${art('ruby')}</div><div class="odd-glass">${ODD_GLASS}</div>`;
  const lampEls=quiz.map(()=>{const l=div('odd-lamp');l.innerHTML=art('star');lamps.append(l);return l});
  top.append(ruby,lamps);root.append(top,grid);stage.append(root);
  let no=0,cards=[],locked=true,misses=0,mood=0;
  const go=(el,frames,o)=>el.animate&&!reduceMotion?el.animate(frames,o):null;
  const cat=ruby.firstChild;
  function face(id,ms){
    const turn=++mood;cat.innerHTML=art(id);FX.squash(cat);
    if(ms)FX.after(ms,()=>{if(turn===mood)cat.innerHTML=art('ruby')});
  }
  function layout(){
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    const land=W>H*1.2;
    root.classList.toggle('side',land);
    const th=land?Math.min(W*.16,120):Math.max(62,Math.min(H*.14,120));
    root.style.setProperty('--top',th+'px');
    const gw=Math.min(land?W-th-14:W,land?900:620),gh=land?H-4:H-th-14,g=oddGrid(quiz[no].n,gw,gh);
    grid.style.cssText=`width:${Math.ceil(g.cols*g.w+(g.cols-1)*g.gap)+1}px;gap:${g.gap+g.edge}px ${g.gap}px;--w:${g.w}px;--h:${g.h}px;--edge:${g.edge}px;--pic:${Math.min(g.w*.83,g.h*.83)}px;--tint:${tints[no]}`;
  }
  function deal(){
    const q=quiz[no],room=/hat|crown/.test(q.base.wear||q.odd.wear);
    misses=0;locked=true;layout();grid.replaceChildren();
    cards=Array.from({length:q.n},(_,i)=>{
      const el=div('odd-tile'),odd=i===q.at;
      el.dataset.tap='1';
      el.innerHTML=`<div class="odd-in">${oddLook(odd?q.odd:q.base,room)}</div>`;
      const c={el,in:el.firstChild,odd};
      el.addEventListener('pointerdown',e=>{e.preventDefault();tap(c)});
      grid.append(el);return c;
    });
    const gap=Math.min(55,600/q.n);
    cards.forEach((c,i)=>{
      go(c.in,[{transform:'translateY(30px) scale(.2) rotate(-12deg)',opacity:0},{transform:'translateY(-6px) scale(1.07) rotate(3deg)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:330,delay:i*gap,easing:'ease-out',fill:'backwards'});
      if(i%Math.ceil(q.n/6)===0)FX.after(i*gap+120,()=>tone(480+i*(360/q.n),.07,'triangle',0,.12));
    });
    FX.after(reduceMotion?120:q.n*gap+240,()=>{locked=false});
  }
  function tap(c){
    if(locked)return;
    if(!c.odd){miss(c);return}
    locked=true;found(c);
  }
  // 點錯：搖搖頭，點過的變淡；錯兩次以後，正確的那張會偷偷動一下
  function miss(c){
    misses++;sfx.bonk();buzz(12);face('ruby_comfort',900);
    c.el.classList.add('tried');
    go(c.in,[0,-1,1,-1,1,-.5,0].map(v=>({transform:`translateX(${v*9}px) rotate(${v*5}deg)`})),{duration:460,easing:'ease-in-out'});
    if(misses%2===0){const o=cards.find(x=>x.odd);FX.after(520,()=>{if(!locked)FX.wobble(o.in,9,600)})}
  }
  function found(c){
    const last=no===quiz.length-1,q=quiz[no];
    c.el.classList.add('found');buzz(35);sfx.chime(no*2);say(ODD_SAY[no%ODD_SAY.length]);face('ruby_cheer',1500);
    FX.burst(c.el,{n:24,speed:360});FX.ring(c.el,{r:c.el.clientWidth*.95,color:'#FFD35C',w:12});
    // 跳出來轉一圈
    go(c.in,[{transform:'none'},{transform:'translateY(6px) scale(1.08,.86)',offset:.12},{transform:'translateY(-34px) scale(1.2) rotate(180deg)',offset:.42},{transform:'translateY(-30px) scale(1.2) rotate(360deg)',offset:.7},{transform:'translateY(0) scale(1.14,.92) rotate(360deg)',offset:.84},{transform:'scale(1.06) rotate(360deg)'}],{duration:900,easing:'ease-in-out',fill:'forwards'});
    // 哭哭的被找到就笑了
    if(q.way==='face')FX.after(400,()=>{c.in.innerHTML=oddLook(q.base);FX.burst(c.el,{n:10,shape:'heart',colors:['#FF7AA8','#FFB3CF'],speed:200})});
    // 大家從近到遠轉身、揮揮手
    const at=FX.center(c.el);
    cards.filter(o=>o!==c).map(o=>{const p=FX.center(o.el);return [Math.hypot(p.x-at.x,p.y-at.y),o]}).sort((a,b)=>a[0]-b[0]).forEach(([,o],i,all)=>{
      const wait=220+i*Math.min(70,420/all.length);
      o.el.classList.remove('tried');
      go(o.in,[{transform:'perspective(400px) rotateY(0)'},{transform:'perspective(400px) translateY(-10px) rotateY(360deg)',offset:.5},{transform:'rotate(-9deg)',offset:.64},{transform:'rotate(9deg)',offset:.78},{transform:'rotate(-5deg)',offset:.9},{transform:'none'}],{duration:850,delay:wait,easing:'ease-in-out'});
      if(i<6)FX.after(wait,()=>sfx.note(Math.min(11,i+2),.1));
    });
    const lamp=lampEls[no];
    FX.after(500,()=>FX.fly(art('star'),c.el,lamp,{size:44,arc:90,spin:360,then(){lamp.classList.add('on');FX.pop(lamp,1.5,420);sfx.coin();FX.burst(lamp,{n:10,speed:160,size:5})}}));
    FX.after(1500,()=>{
      if(last){finale();return}
      cards.forEach((o,i)=>go(o.in,[{transform:'none',opacity:1},{transform:`translateY(${o.odd?-40:24}px) scale(.1) rotate(${i%2?24:-24}deg)`,opacity:0}],{duration:240,delay:i*Math.min(22,200/cards.length),easing:'ease-in',fill:'forwards'}));
      sfx.whoosh();
      FX.after(reduceMotion?60:480,()=>{no++;deal()});
    });
  }
  function finale(){
    face('ruby_cheer');cat.classList.add('yay');sfx.chime(5);
    lampEls.forEach((l,i)=>FX.after(i*130,()=>{FX.pop(l,1.5,420);sfx.note(5+i*2);FX.burst(l,{n:8,speed:170,size:5})}));
    cards.forEach((c,i)=>go(c.el,[{translate:'0 0'},{translate:'0 -22px',offset:.4},{translate:'0 4px',offset:.75},{translate:'0 0'}],{duration:440,delay:i*Math.min(60,400/cards.length),easing:'ease-out'}));
    FX.after(350,()=>FX.burst(ruby,{n:22,speed:300,shape:'heart',colors:['#FF7AA8','#FFB3CF','#FFD35C']}));
    FX.after(1000,done);
  }
  // 點哪裡都有小光圈
  root.addEventListener('pointerdown',e=>FX.ring([e.clientX,e.clientY],{r:32,color:'#fff',w:5}));
  ruby.addEventListener('pointerdown',e=>{e.preventDefault();FX.squash(cat);sfx.bubble();FX.burst(ruby,{n:6,shape:'heart',colors:['#FF7AA8','#FFB3CF'],speed:150})});
  (function fidget(){FX.after(2300,()=>{if(!locked){const c=pick(cards,1)[0];go(c.in,[{translate:'0 0'},{translate:'0 -7px',offset:.4},{translate:'0 2px',offset:.75},{translate:'0 0'}],{duration:420,easing:'ease-out'})}fidget()})})();
  idleHint(()=>{const c=cards.find(x=>x.odd);return locked||!c?undefined:{tap:c.el}});
  deal();
  return layout;
};
GAMES.odd.lines=ODD_SAY;
