// 翻翻樂：翻開兩張一樣的貓掌卡，就飛到露比的收藏繩上掛起來；全部配完再一起飛回來跳舞
/* ---------- 題材：每一小組是顏色或樣子像的，前面的關卡一組只挑一張才好認 ---------- */
const MEM_THEMES=[
  {id:'animal',from:2,groups:[[['cat','小貓'],['lion','獅子']],[['rabbit','兔子'],['unicorn','獨角獸']],[['panda','熊貓']],[['frog','青蛙'],['turtle','烏龜']],[['pig','小豬']],[['chick','小雞']],[['whale','鯨魚'],['elephant','大象']],[['bear','小熊'],['monkey','猴子']],[['dog','小狗'],['giraffe','長頸鹿']]]},
  {id:'ride',from:2,groups:[[['fire_truck','消防車']],[['ambulance','救護車']],[['police_car','警車']],[['car','汽車']],[['helicopter','直升機']],[['rocket','火箭']],[['balloon','氣球']],[['soccer','足球']],[['teddy','玩具熊']],[['castle','城堡']]]},
  {id:'food',from:2,groups:[[['strawberry','草莓'],['apple','蘋果'],['cherries','櫻桃']],[['banana','香蕉']],[['watermelon','西瓜']],[['cookie','餅乾']],[['donut','甜甜圈']],[['cupcake','杯子蛋糕'],['chain_c5','蛋糕']],[['icecream','冰淇淋']],[['lollipop','棒棒糖']],[['chain_c6','生日蛋糕']]]},
  {id:'sea',from:2,groups:[[['sea_dolphin','海豚'],['whale','鯨魚'],['fish','小魚']],[['sea_octopus','章魚'],['sea_clam','貝殼']],[['sea_crab','螃蟹'],['sea_starfish','海星']],[['sea_jelly','水母']],[['turtle','烏龜']],[['sea_seahorse','海馬']],[['sea_chest','寶箱']],[['sea_bubble','泡泡']]]},
  {id:'garden',from:2,groups:[[['flower_tulip','鬱金香'],['flower_rose','玫瑰花']],[['flower_daisy','小雛菊']],[['sunflower','向日葵']],[['butterfly','蝴蝶']],[['bee','蜜蜂']],[['ladybug','瓢蟲']],[['mushroom','香菇']],[['clover','幸運草']],[['chain_a6','花車']],[['rainbow','彩虹']]]},
  // 全部都是小貓，要看花色和姿勢（後面的關卡才出現）
  {id:'kitty',from:6,groups:[[['kitten_full_orange','小貓'],['sleep_orange','小貓']],[['kitten_full_gray','小貓'],['sleep_gray','小貓']],[['kitten_full_black','小貓'],['sleep_black','小貓']],[['kitten_full_calico','小貓'],['sleep_calico','小貓']],[['kitten_full_white','小貓'],['sleep_white','小貓']],[['sleep_pink','小貓']]]}
];
const MEM_RUBY={id:'ruby_cheer',n:'露比',magic:true};
// 卡背配色：a→b 底色漸層、deep 貓掌、trim 花邊、mat 墊子、small 小花紋
const MEM_BACKS=[
  {a:'#FFB3D1',b:'#FF7FB0',deep:'#FF5E98',trim:'#FFE3EF',mat:['#FFF0F6','#FFD9E8'],small:'heart'},
  {a:'#A9E4FF',b:'#62BDF6',deep:'#3A9BE8',trim:'#E4F6FF',mat:['#EFF9FF','#CDEBFF'],small:'fish'},
  {a:'#D9C8FF',b:'#A98DF4',deep:'#8864E6',trim:'#F1EAFF',mat:['#F7F2FF','#E1D4FF'],small:'star'},
  {a:'#A8ECCF',b:'#5CCBA3',deep:'#2FAE83',trim:'#E5FAF0',mat:['#F0FCF6','#C9F1DF'],small:'fish'},
  {a:'#FFD3A6',b:'#FF9F68',deep:'#F47A3A',trim:'#FFF0E0',mat:['#FFF8EF','#FFE2C4'],small:'heart'},
  {a:'#FFEB9C',b:'#FFC845',deep:'#EF9F14',trim:'#FFF8DC',mat:['#FFFCEC','#FFEFB8'],small:'star'},
  {a:'#FFB7B0',b:'#F9766F',deep:'#E34C4C',trim:'#FFE9E6',mat:['#FFF4F2','#FFD6D1'],small:'heart'}
];
let memTurn=Math.floor(Math.random()*42);
/* ---------- 純邏輯 ---------- */
// pairs 幾對；preview 普通難度開場看多久；alike 會有樣子像的；magic 有露比卡（配到可以偷看）；swaps 會換幾次位置
function memoryLevel(L){
  const k=Math.max(0,Math.min(10,L-2));
  return {pairs:[3,4,4,5,6,6,7,8,8,9,10][k],preview:[2000,1800,1500,1500,1300,1200,1200,1100,1100,1000,1000][k],alike:k>=6,magic:k>=3,swaps:k>=9?2:k>=7?1:0};
}
// 這一關的卡：{theme, cards:[{id,n,magic}]}，每種剛好兩張
function memoryDeal(L,turn=0,rand=Math.random){
  const lv=memoryLevel(L),need=lv.pairs-(lv.magic?1:0);
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const themes=MEM_THEMES.filter(t=>L>=t.from&&t.groups.flat().length>=need),theme=themes[turn%themes.length];
  const groups=mix(theme.groups).map(mix),seconds=groups.flatMap(g=>g.slice(1));
  // 後面的關卡故意放兩組樣子像的
  const twins=lv.alike||theme.id==='kitty'?groups.filter(g=>g.length>1).slice(0,2).flat():[];
  const order=twins.concat(groups.map(g=>g[0]),seconds),faces=[];
  for(const f of order)if(faces.length<need&&!faces.includes(f))faces.push(f);
  const kinds=faces.map(([id,n])=>({id,n,magic:false}));
  if(lv.magic)kinds.push(MEM_RUBY);
  return {theme:theme.id,cards:mix(kinds.concat(kinds))};
}
// 卡片怎麼排最大：rows 每排幾張（差一張的排平均分散）
function memoryFit(n,W,H,gap=10){
  let best=null;
  for(let r=1;r<=n;r++){
    const base=Math.floor(n/r),extra=n%r,rows=Array(r).fill(base);
    for(let k=0;k<extra;k++)rows[Math.round((k+.5)*r/extra-.51)]++;
    const cols=Math.max(...rows);
    let w=(W-gap*(cols-1))/cols,h=(H-gap*(r-1))/r;
    w=Math.min(w,h*1.28,320);h=Math.min(h,w*1.4);
    if(!best||w*h>best.w*best.h)best={w,h,rows,cols};
  }
  const {w,h,rows}=best,th=rows.length*h+gap*(rows.length-1),spots=[];
  rows.forEach((c,y)=>{for(let x=0;x<c;x++)spots.push({x:(W-c*w-gap*(c-1))/2+x*(w+gap),y:(H-th)/2+y*(h+gap)})});
  return {...best,spots};
}
// 收藏格：n 格放進 W×H，格子接近正方形、越大越好
function memorySlots(n,W,H){
  let best=null;
  for(let rows=1;rows<=n;rows++){
    const cols=Math.ceil(n/rows),s=Math.min(W/cols,H/rows);
    if(!best||s>best.s+.01)best={s,rows,cols,cw:W/cols,ch:H/rows};
  }
  return Array.from({length:n},(_,i)=>{
    const r=Math.floor(i/best.cols),c=i%best.cols,m=Math.min(best.cols,n-r*best.cols);
    return {x:(W-m*best.cw)/2+(c+.5)*best.cw,y:(r+.5)*best.ch,s:best.s,row:r,cw:best.cw};
  });
}
// 下一步：翻開一張了就找另一半，不然隨便一張蓋著的
function memoryNext(cards,open){
  const free=cards.filter(c=>!c.gone&&!open.includes(c));
  return open.length===1?free.find(c=>c.id===open[0].id):free[0];
}
/* ---------- 圖 ---------- */
function memoryPaw(x,y,s,r,fill,extra=''){
  return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" fill="${fill}" ${extra}><path d="M0 1C8 1 15 9 15 16c0 7-7 7-15 7s-15 0-15-7C-15 9-8 1 0 1z"/><ellipse cx="-16" cy="-1" rx="5" ry="6.6" transform="rotate(-26 -16 -1)"/><ellipse cx="-6" cy="-10" rx="5.2" ry="7.2" transform="rotate(-8 -6 -10)"/><ellipse cx="6" cy="-10" rx="5.2" ry="7.2" transform="rotate(8 6 -10)"/><ellipse cx="16" cy="-1" rx="5" ry="6.6" transform="rotate(26 16 -1)"/></g>`;
}
const MEM_SMALL={
  heart:'<path d="M0 8C-13-1-10-10-5-10c3 0 5 2 5 5 0-3 2-5 5-5C10-10 13-1 0 8z"/>',
  star:'<path d="M0-10 3-3 10-3 5 2 7 9 0 5-7 9-5 2-10-3-3-3z"/>',
  fish:'<path d="M-11 0C-6-8 3-8 7 0l5-5v10L7 0C3 8-6 8-11 0z"/>'
};
function memoryBackArt(p){
  const tile=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${memoryPaw(30,30,.8,-18,'#fff','opacity=".58"')}${memoryPaw(90,90,.8,16,'#fff','opacity=".58"')}<g fill="#fff" opacity=".5"><g transform="translate(90 30) rotate(-12)">${MEM_SMALL[p.small]}</g><g transform="translate(30 90) rotate(14)">${MEM_SMALL[p.small]}</g></g></svg>`;
  const bumps=Array.from({length:14},(_,i)=>{const a=i*Math.PI/7;return `<circle cx="${50+Math.cos(a)*33}" cy="${57+Math.sin(a)*33}" r="9"/>`}).join('');
  // 貓耳朵圓牌：花邊＋貓掌
  const badge=`<svg viewBox="0 0 100 104" aria-hidden="true"><g fill="#2F3A68" stroke="#2F3A68" stroke-width="7" stroke-linejoin="round">${bumps}<path d="M14 46 17 8 46 25zM86 46 83 8 54 25z"/></g><g fill="${p.trim}">${bumps}<path d="M14 46 17 8 46 25zM86 46 83 8 54 25z"/></g><path d="M21 34 22 18 35 26zM79 34 78 18 65 26z" fill="${p.deep}" opacity=".55"/><circle cx="50" cy="57" r="32" fill="#FFFDF8"/><circle cx="50" cy="57" r="30" fill="none" stroke="${p.b}" stroke-width="2.6" stroke-dasharray="1 5.6" stroke-linecap="round"/>${memoryPaw(50,56,1.16,0,p.deep,'stroke="#2F3A68" stroke-width="2.6"')}<g fill="#fff" opacity=".75"><ellipse cx="43" cy="64" rx="4.6" ry="2.6" transform="rotate(-30 43 64)"/><ellipse cx="41.5" cy="41" rx="2" ry="2.6"/><ellipse cx="55.5" cy="41" rx="2" ry="2.6"/></g></svg>`;
  return {tile:`url("data:image/svg+xml,${encodeURIComponent(tile)}")`,badge};
}
GAMES.memory = function(stage,L,done){
  const lv=memoryLevel(L),turn=memTurn++,deal=memoryDeal(L,turn),pal=MEM_BACKS[turn%MEM_BACKS.length],look=memoryBackArt(pal),n=deal.cards.length;
  const root=div('g-memory is-'+deal.theme),mat=div('memory-mat'),rope=div('memory-rope'),ruby=div('memory-ruby');
  root.style.cssText=`--a:${pal.a};--b:${pal.b};--deep:${pal.deep};--trim:${pal.trim};--mat1:${pal.mat[0]};--mat2:${pal.mat[1]}`;
  ruby.innerHTML=`<div class="memory-ruby-in">${art('ruby','memory-calm')}${art('ruby_cheer','memory-joy')}</div>`;
  root.append(mat,rope,ruby);stage.append(root);
  const slots=Array.from({length:lv.pairs},()=>{const s=div('memory-slot');s.innerHTML=`<svg viewBox="-24 -22 48 50" aria-hidden="true">${memoryPaw(0,0,.82,0,'#fff')}</svg>`;root.append(s);
    // 配到了就夾上一支貓掌木夾
    s.peg=div('memory-peg');s.peg.innerHTML=`<svg viewBox="0 0 40 60" aria-hidden="true"><path d="M13 22V5q0-3 3-3h8q3 0 3 3v17l5 33q1 4-3 4h-4l-5-18-5 18h-4q-4 0-3-4z" fill="#FFD9A0" stroke="#2F3A68" stroke-width="4" stroke-linejoin="round"/><path d="M14 28h12" stroke="#2F3A68" stroke-width="4" stroke-linecap="round"/><path d="M17 7v10" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;
    root.append(s.peg);return s;
  });
  const spots=deal.cards.map(()=>{const s=div('memory-spot');s.innerHTML=`<svg viewBox="-24 -22 48 50" aria-hidden="true">${memoryPaw(0,0,1,0,pal.b)}</svg>`;mat.append(s);return s});
  const cards=deal.cards.map((d,i)=>{
    const el=div('memory-card'+(d.magic?' magic':''));el.dataset.tap='1';
    el.innerHTML=`<div class="memory-in"><i class="memory-edge"></i><i class="memory-edge"></i><i class="memory-edge"></i><div class="memory-face memory-back"><div class="memory-badge">${look.badge}</div></div><div class="memory-face memory-front">${art(d.id)}</div></div>`;
    el.querySelector('.memory-back').style.setProperty('--tile-img',look.tile);
    const c={...d,el,in:el.firstChild,spot:i,up:false,gone:false,slot:-1,side:0};
    el.mem=c;root.append(el);return c;
  });
  let geo=null,ready=false,finished=false,busy=false,open=[],missed=0,missAt=0,missToken=0,matched=0,swapsLeft=lv.swaps;
  const clock=()=>performance.now();
  const go=(el,frames,o)=>el.animate&&!reduceMotion?el.animate(frames,o):null;
  /* ---------- 翻面 ---------- */
  // 翻開或蓋回去：抬起來、轉過頭一點、再落下
  function turnCard(c,up,dir=1,soft=false){
    if(c.up===up)return;
    c.up=up;c.el.classList.toggle('up',up);c.el.classList.add('spin');
    const a=up?0:180*dir,b=up?180*dir:0,mid=(a+b)/2,over=b+(b-a)*.07;
    go(c.in,[{transform:`rotateY(${a}deg) scale(1)`},{transform:`rotateY(${mid}deg) scale(${soft?1.06:1.13})`,offset:.42},{transform:`rotateY(${over}deg) scale(1.07)`,offset:.74},{transform:`rotateY(${b}deg) scale(1)`}],{duration:soft?360:400,easing:'ease-out'});
    const id=c.spinId=(c.spinId||0)+1;
    FX.after(reduceMotion?40:410,()=>{if(c.spinId===id)c.el.classList.remove('spin')});
    if(up){const f=c.el.querySelector('.memory-front');f.classList.remove('flash');void f.offsetWidth;f.classList.add('flash')}
  }
  /* ---------- 點 ---------- */
  root.addEventListener('pointerdown',e=>{
    e.preventDefault();
    const c=e.target.closest?.('.memory-card')?.mem;
    if(finished){tickle(e);return}
    if(!c){tickle(e);return}
    if(c.gone){sfx.note(4+c.slot%6);FX.pop(c.in,1.3,320);FX.burst(c.el,{n:5,speed:120,size:4,life:.5});buzz(10);return}
    if(!ready){FX.wobble(c.in,5,260);sfx.click();return}
    if(open.includes(c)){tone(520,.07,'triangle',0,.12);FX.squash(c.in,260);return}
    if(missed){
      // 看過一下子了就可以直接翻下一張，不用等
      if(clock()-missAt<520){FX.wobble(c.in,4,240);sfx.click();return}
      closeMiss();
    }
    if(busy){FX.wobble(c.in,4,240);return}
    flip(c,e);
  });
  function tickle(e){
    if(e.target.closest?.('.memory-ruby')){sfx.bubble();buzz(15);FX.squash(ruby.firstChild,420);FX.burst(ruby,{n:8,shape:'heart',colors:['#FF7AA8','#FFB3CF','#FF5A8C'],speed:160,size:6});return}
    tone(300+Math.random()*60,.08,'sine',0,.12);FX.ring([e.clientX,e.clientY],{r:30,color:'#fff',w:5});
    // 在墊子上按一個貓掌印
    const r=root.getBoundingClientRect(),p=div('memory-stamp');
    p.innerHTML=`<svg viewBox="-24 -22 48 50">${memoryPaw(0,0,1,Math.random()*50-25,pal.deep)}</svg>`;p.style.cssText=`left:${e.clientX-r.left}px;top:${e.clientY-r.top}px`;
    root.append(p);FX.after(700,()=>p.remove());
  }
  function flip(c,e){
    const r=c.el.getBoundingClientRect(),dir=e&&e.clientX<r.left+r.width/2?-1:1;
    open.push(c);c.dir=dir;turnCard(c,true,dir);
    noise(.13,{type:'bandpass',from:700,to:2200,q:1.4,vol:.12});sfx.note(open.length===1?1:3,.18);buzz(15);
    FX.ring(c.el,{r:geo.w*.7,color:pal.trim,w:6});FX.burst(c.el,{n:6,speed:170,size:5,life:.5,colors:[pal.a,pal.trim,'#fff','#FFD35C']});
    if(open.length===1){assist(c);return}
    busy=true;
    FX.after(reduceMotion?120:360,()=>{busy=false;const [a,b]=open;a.id===b.id?match(a,b):miss(a,b)});
  }
  // 連續猜錯好幾次：另一半自己動一下，小小提示
  let streak=0;
  function assist(c){
    if(streak<[9,3,5,7][diff])return;
    FX.after(650,()=>{
      const m=open.length===1&&open[0]===c&&memoryNext(cards,open);
      if(m){FX.wobble(m.in,12,620);FX.ring(m.el,{r:geo.w*.75,color:'#FFD35C'});sfx.sparkle()}
    });
  }
  function miss(a,b){
    streak++;missed=1;missAt=clock();const id=++missToken;
    tone(240,.14,'sine',0,.12);tone(200,.18,'sine',.09,.1);buzz(10);
    [a,b].forEach(c=>{FX.shake(c.el,5,360);c.el.classList.add('oops')});
    FX.after(diff===1?1150:950,()=>{if(id===missToken&&missed)closeMiss()});
  }
  function closeMiss(){
    missed=0;missToken++;
    open.forEach((c,i)=>{c.el.classList.remove('oops');FX.after(i*70,()=>turnCard(c,false,c.dir,true))});
    open=[];sfx.slide();
  }
  function match(a,b){
    const no=matched++;open=[];streak=0;
    [a,b].forEach((c,i)=>{c.gone=true;c.slot=no;c.side=i?1:-1;c.el.classList.add('hit')});
    sfx.merge(Math.min(9,no));buzz(30);say(a.n);
    [a,b].forEach(c=>{
      FX.burst(c.el,{n:12,speed:280});FX.ring(c.el,{r:geo.w*.95,color:'#FFD35C',w:10});
      go(c.el,[{translate:'0 0',scale:1},{translate:'0 -14px',scale:1.12,offset:.35},{translate:'0 0',scale:'1.06 .95',offset:.7},{translate:'0 0',scale:1}],{duration:420,easing:'ease-out'});
    });
    cheerRuby();
    if(matched===lv.pairs){finale();return}
    FX.after(reduceMotion?200:430,()=>{
      sfx.whoosh();
      [a,b].forEach((c,i)=>flyTo(c,520,i*70,90));
      FX.after(reduceMotion?140:590,()=>{
        const s=slots[no];s.classList.add('full');s.peg.classList.add('on');sfx.note(3+Math.min(8,no));sfx.coin();buzz(20);
        FX.ring(s,{r:geo.slots[no].s*.8,color:'#fff'});FX.burst(s,{n:10,shape:'heart',colors:['#FF7AA8','#FFB3CF','#FFD35C'],speed:170,size:6});
        go(rope,[{rotate:'0deg'},{rotate:'-1.6deg'},{rotate:'1.2deg'},{rotate:'0deg'}],{duration:520,easing:'ease-out'});
        if(a.magic)whenCalm(peek);
        else if(swapsLeft&&matched>=2&&matched%2===0){swapsLeft--;whenCalm(swap)}
      });
    });
  }
  // 等小孩手上的兩張比完再做
  function whenCalm(fn){
    if(finished)return;
    if(busy||missed||!ready){FX.after(160,()=>whenCalm(fn));return}
    fn();
  }
  const down=()=>cards.filter(c=>!c.gone&&!open.includes(c));
  // 露比卡：剩下的全部翻開偷看一下
  function peek(){
    const list=down();if(!list.length)return;
    ready=false;sfx.chime(3);FX.ring(ruby,{r:120,color:'#FFD35C',w:12});cheerRuby(1500);
    showAll(list,Math.max(1000,900+list.length*60),()=>{ready=true});
  }
  function showAll(list,hold,then){
    const step=Math.min(70,700/list.length);
    list.forEach((c,i)=>FX.after(i*step,()=>{turnCard(c,true,1,true);if(i%2===0)sfx.note(Math.min(8,i>>1),.12)}));
    const total=list.length*step+400+hold;
    FX.after(total,()=>{sfx.slide();list.forEach((c,i)=>FX.after(i*step*.6,()=>turnCard(c,false,1,true)))});
    FX.after(total+list.length*step*.6+420,then);
  }
  // 兩張蓋著的交換位置（慢慢換，看得到）
  function swap(){
    const list=shuffle(down());if(list.length<3)return;
    const [a,b]=list;ready=false;
    say('換換位置！');sfx.bubble();
    [a,b].forEach(c=>{c.el.classList.add('moving');FX.wobble(c.in,8,420)});
    FX.after(450,()=>{
      sfx.whoosh();[a.spot,b.spot]=[b.spot,a.spot];
      flyTo(a,760,0,geo.h*.55);flyTo(b,760,0,-geo.h*.55);
      FX.after(reduceMotion?80:800,()=>{sfx.thud();buzz(15);[a,b].forEach(c=>{c.el.classList.remove('moving');FX.squash(c.in)});ready=true});
    });
  }
  let joy=0;
  function cheerRuby(ms=900){
    const id=++joy;ruby.classList.add('joy');FX.squash(ruby.firstChild,420);
    FX.after(ms,()=>{if(id===joy&&!finished)ruby.classList.remove('joy')});
  }
  /* ---------- 位置 ---------- */
  function home(c){
    if(c.gone&&!finished){
      const s=geo.slots[c.slot];
      return {x:s.cx+c.side*geo.w*geo.mini*.2,y:s.cy+(c.side>0?geo.h*geo.mini*.07:0),k:geo.mini,r:c.side*7};
    }
    const p=geo.spots[c.spot];return {x:p.x+geo.w/2,y:p.y+geo.h/2,k:1,r:0};
  }
  const css=p=>`translate(${p.x-geo.w/2}px,${p.y-geo.h/2}px) rotate(${p.r}deg) scale(${p.k})`;
  function seat(c){const p=c.at=home(c);c.el.style.transform=css(p);c.el.style.zIndex=c.gone&&!finished?60+c.slot*2+(c.side>0?1:0):10}
  // 拋物線飛到自己該在的地方
  function flyTo(c,ms,delay=0,arc=80,then){
    const p=c.at;seat(c);const q=c.at,frames=[];
    for(let i=0;i<=10;i++){
      const k=i/10,e=FX.ease.inOut(k);
      frames.push({transform:css({x:p.x+(q.x-p.x)*e,y:p.y+(q.y-p.y)*e-arc*4*k*(1-k),k:(p.k+(q.k-p.k)*e)*(1+.14*Math.sin(Math.PI*k)),r:p.r+(q.r-p.r)*e+Math.sin(Math.PI*k)*(c.side||1)*10}),offset:k});
    }
    const z=c.el.style.zIndex;c.el.style.zIndex=200;
    go(c.el,frames,{duration:ms,delay,fill:'backwards'});
    FX.after(reduceMotion?60:ms+delay,()=>{c.el.style.zIndex=z;FX.squash(c.in,260);then&&then()});
  }
  /* ---------- 開場、收尾 ---------- */
  function enter(){
    const c0={x:geo.mat.x+geo.mat.w/2,y:geo.mat.y+geo.mat.h/2},step=Math.min(70,620/n);
    cards.forEach((c,i)=>{
      const p=c.at,r=(i*47%30)-15;
      go(c.el,[{transform:css({...c0,k:.72,r}),opacity:0},{transform:css({...c0,k:.8,r}),opacity:1,offset:.18},{transform:css({x:p.x,y:p.y,k:1.06,r:0}),opacity:1,offset:.78},{transform:css(p),opacity:1}],{duration:430,delay:i*step,easing:'ease-out',fill:'backwards'});
      FX.after(i*step+300,()=>{if(i%2===0){noise(.05,{type:'bandpass',from:1800,to:900,q:2,vol:.14});tone(520+i*14,.05,'triangle',0,.1)}});
    });
    const t=reduceMotion?120:n*step+460;
    // 普通：先全部翻開看一看
    if(diff===1)FX.after(t,()=>showAll(cards,lv.preview,()=>{ready=true;invite()}));
    else FX.after(t,()=>{ready=true;invite()});
  }
  // 準備好了：一排一排跳一下，表示可以翻
  function invite(){
    sfx.chime(1);cards.forEach((c,i)=>FX.after(i*35,()=>FX.pop(c.in,1.07,300)));
  }
  function finale(){
    finished=true;root.classList.add('won');ruby.classList.add('joy');
    FX.after(reduceMotion?150:420,()=>{
      sfx.whoosh();
      cards.forEach((c,i)=>{if(c.slot<lv.pairs-1)flyTo(c,480,(i%6)*22,60)});
    });
    FX.after(reduceMotion?300:980,()=>{
      sfx.chime(4);buzz(30);FX.burst(ruby,{n:20,speed:340});FX.squash(ruby.firstChild,600);
      const order=cards.slice().sort((a,b)=>geo.spots[a.spot].x+geo.spots[a.spot].y-geo.spots[b.spot].x-geo.spots[b.spot].y),step=Math.min(60,480/n);
      order.forEach((c,i)=>FX.after(i*step,()=>{
        go(c.el,[{translate:'0 0',scale:1},{translate:`0 ${-geo.h*.16}px`,scale:'.96 1.06',offset:.4},{translate:'0 0',scale:'1.1 .9',offset:.72},{translate:'0 0',scale:1}],{duration:420,easing:'ease-out'});
        if(i%2===0){sfx.note(Math.min(11,i>>1),.12);FX.burst(c.el,{n:6,speed:200,size:6})}
      }));
    });
    FX.after(reduceMotion?600:1560,done);
  }
  // 等太久：一張卡歪一歪，像有小貓在後面動
  (function fidget(){FX.after(1900,()=>{
    if(finished)return;
    const c=ready&&!busy&&!missed&&pick(down(),1)[0];
    if(c)go(c.in,[{transform:'rotateY(0) rotate(0)'},{transform:'rotateY(26deg) rotate(-3deg) scale(1.05)',offset:.3},{transform:'rotateY(-20deg) rotate(3deg) scale(1.05)',offset:.65},{transform:'rotateY(0) rotate(0)'}],{duration:700,easing:'ease-in-out'});
    fidget();
  })})();
  idleHint(()=>{
    if(!ready||finished||busy||missed)return;
    const c=memoryNext(cards,open);
    return c?{tap:c.el}:undefined;
  });
  return ()=>{
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    const first=!geo,land=W>H*1.2,pad=Math.min(W,H)<330?8:12,gap=pad;
    // 直的：露比和收藏繩在上面；橫的：在左邊
    const band=land?{x:0,y:0,w:Math.max(112,Math.min(W*.24,230)),h:H}:{x:0,y:0,w:W,h:Math.max(64,Math.min(H*.17,170))};
    const m=land?{x:band.w+10,y:0,w:W-band.w-10,h:H-4}:{x:0,y:band.h,w:W,h:H-band.h-4};
    const fit=memoryFit(n,m.w-pad*2-8,m.h-pad*2-14,gap);
    const big=land?Math.min(band.w*.86,H*.44):Math.min(band.h*1.04,W*.3);
    const area=land?{x:0,y:4,w:band.w,h:H-big*.92}:{x:big*.86,y:2,w:W-big*.86,h:band.h-8};
    const sl=memorySlots(lv.pairs,area.w,area.h).map(s=>({...s,cx:area.x+s.x,cy:area.y+s.y+s.s*.05}));
    const s0=sl[0].s;
    geo={w:fit.w,h:fit.h,mat:m,slots:sl,mini:Math.min(s0*.78/fit.h,s0*.66/fit.w),
      spots:fit.spots.map(p=>({x:m.x+4+pad+p.x,y:m.y+4+pad+p.y}))};
    root.style.setProperty('--w',fit.w+'px');root.style.setProperty('--h',fit.h+'px');root.style.setProperty('--m',Math.min(fit.w,fit.h)+'px');
    mat.style.cssText=`left:${m.x}px;top:${m.y}px;width:${m.w}px;height:${m.h}px`;
    spots.forEach((s,i)=>{s.style.cssText=`left:${geo.spots[i].x-m.x-4}px;top:${geo.spots[i].y-m.y-4}px`});
    ruby.style.cssText=land?`left:${(band.w-big)/2}px;top:${H-big}px;width:${big}px;height:${big}px;font-size:${big}px`:`left:0;top:${band.h-big+6}px;width:${big}px;height:${big}px;font-size:${big}px`;
    // 收藏繩：一排一條，微微垂下來
    const rows=[...new Set(sl.map(s=>s.row))].map(r=>sl.filter(s=>s.row===r));
    const ends=r=>[r[0].cx-r[0].cw/2+7,r.at(-1).cx+r[0].cw/2-7,r[0].cy-s0*.4],line=r=>{const [l,e,y]=ends(r);return `M${l} ${y-4}Q${(l+e)/2} ${y+9} ${e} ${y-4}`};
    const knob=r=>{const [l,e,y]=ends(r);return [l,e].map(x=>`<g transform="translate(${x} ${y-4})"><path d="M0 9C-14-1-10-10-5-10c3 0 5 2 5 5 0-3 2-5 5-5C10-10 14-1 0 9z" fill="${pal.b}" stroke="#2F3A68" stroke-width="2.6" stroke-linejoin="round"/></g>`).join('')};
    rope.style.cssText=`left:0;top:0;width:${W}px;height:${land?H:band.h+6}px`;
    rope.innerHTML=`<svg width="100%" height="100%" aria-hidden="true">${rows.map(r=>`<path d="${line(r)}" fill="none" stroke="#2F3A68" stroke-width="6" stroke-linecap="round"/><path d="${line(r)}" fill="none" stroke="#FFE7A6" stroke-width="2.6" stroke-linecap="round"/>${knob(r)}`).join('')}</svg>`;
    slots.forEach((s,i)=>{const z=sl[i].s*.74;s.style.cssText=`left:${sl[i].cx-z*.42}px;top:${sl[i].cy-z/2}px;width:${z*.84}px;height:${z}px`;s.peg.style.cssText=`left:${sl[i].cx-z*.13}px;top:${sl[i].cy-s0*.4-z*.12}px;width:${z*.26}px`});
    cards.forEach(seat);
    if(first)enter();
  };
};
GAMES.memory.lines=[...new Set([...MEM_THEMES.flatMap(t=>t.groups.flat().map(f=>f[1])),'露比','換換位置！'])];
