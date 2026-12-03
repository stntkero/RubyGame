// 翻牌配對：點兩張一樣的牌，撞在一起變成星星；牌都拿完，睡在墊子上的露比就醒來
// 每一組顏色接近，同一關從不同組挑，才好認
const TILES_PICS=[['cat','lion'],['rabbit'],['panda'],['frog','turtle'],['pig'],['chick'],['whale','elephant'],['strawberry','apple'],['banana','star'],['watermelon'],['sunflower'],['unicorn'],['monkey','bear'],['dog','giraffe']];
const TILES_MAT={flower:['#FFE08A','#FFF3C4'],heart:['#FF9EC0','#FFC9DC'],house:['#FFB98A','#FFDCBF'],owl:['#C3ABF7','#DFD0FF']};
// 牌的形狀：base 一排一排寫（數字是橫的位置，可以有半格），tops 是一對一對往上疊的 x,y,層
const TILES_SHAPES={
  S:{
    flower:{base:'0 1 2/0 2/0 1 2'},
    heart:{base:'0 2/0 1 2/.5 1.5/1'},
    house:{base:'1/.5 1.5/0 1 2'},
    owl:{base:'0 2/0 1 2/0 1 2'}
  },
  M:{
    flower:{base:'1 2/0 1 2 3/0 1 2 3/1 2',tops:'.5,1.5,1 2.5,1.5,1|1.5,.5,1 1.5,2.5,1|1.5,1.5,1 1.5,1.5,2'},
    heart:{base:'.5 2.5/0 1 2 3/.5 1.5 2.5/1 2/1.5',tops:'.5,1.5,1 2.5,1.5,1|1.5,1.5,1 1.5,2.5,1|1,1.5,2 2,1.5,2'},
    house:{base:'1 2/0 1 2 3/.5 1.5 2.5/.5 1.5 2.5',tops:'.5,2.5,1 2.5,2.5,1|1.5,.5,1 1.5,1.5,1|.5,1.5,1 2.5,1.5,1'},
    owl:{base:'0 3/0 1 2 3/0 1 2 3/1 2',tops:'.5,1.5,1 2.5,1.5,1|1.5,1.5,1 1.5,2.5,1|.5,1.5,2 2.5,1.5,2'}
  },
  // 直的手機：四張寬、五六張高，牌比較大
  T:{
    flower:{base:'1 2/0 1 2 3/0 1 2 3/0 1 2 3/1 2',tops:'.5,1.5,1 2.5,1.5,1|.5,2.5,1 2.5,2.5,1|1.5,.5,1 1.5,3.5,1|1.5,1.5,1 1.5,2.5,1|1,2,2 2,2,2|.5,.5,1 2.5,.5,1|.5,3.5,1 2.5,3.5,1'},
    heart:{base:'.5 2.5/0 1 2 3/0 1 2 3/.5 1.5 2.5/1 2/1.5',tops:'.5,1.5,1 2.5,1.5,1|1.5,1.5,1 1.5,2.5,1|.5,2.5,1 2.5,2.5,1|1,3.5,1 2,3.5,1|1,2,2 2,2,2|.5,.5,1 2.5,.5,1|1.5,4.5,1 1.5,3,2'},
    house:{base:'1.5/1 2/0 1 2 3/.5 1.5 2.5/.5 1.5 2.5/.5 1.5 2.5',tops:'1,3.5,1 2,3.5,1|1.5,1.5,1 1.5,2.5,1|.5,2.5,1 2.5,2.5,1|1,4.5,1 2,4.5,1|1,3,2 2,3,2|1.5,.5,1 1.5,4,2|.5,1.5,1 2.5,1.5,1'},
    owl:{base:'0 3/0 1 2 3/0 1 2 3/0 1 2 3/1 2',tops:'.5,1.5,1 2.5,1.5,1|1.5,1.5,1 1.5,2.5,1|.5,2.5,1 2.5,2.5,1|1,2,2 2,2,2|.5,3.5,1 2.5,3.5,1|1.5,3.5,1 1.5,3,2|0,.5,1 3,.5,1'}
  },
  // 橫的畫面用：五張寬、四張高
  X:{
    flower:{base:'1 2 3/0 1 2 3 4/0 1 2 3 4/1 2 3',tops:'1.5,1.5,1 2.5,1.5,1|.5,1.5,1 3.5,1.5,1|1.5,.5,1 2.5,.5,1|1.5,2.5,1 2.5,2.5,1|2,1,2 2,2,2|.5,.5,1 3.5,.5,1|.5,2.5,1 3.5,2.5,1'},
    heart:{base:'0 1 3 4/0 1 2 3 4/.5 1.5 2.5 3.5/1.5 2.5/2',tops:'.5,1.5,1 3.5,1.5,1|1.5,1.5,1 2.5,1.5,1|1.5,2.5,1 2.5,2.5,1|1.5,2,2 2.5,2,2|.5,.5,1 3.5,.5,1|.5,1,2 3.5,1,2|1.5,.5,1 2.5,.5,1'},
    house:{base:'1 2 3/0 1 2 3 4/.5 1.5 2.5 3.5/.5 1.5 2.5 3.5',tops:'.5,2.5,1 3.5,2.5,1|1.5,1.5,1 2.5,1.5,1|1.5,2.5,1 2.5,2.5,1|.5,1.5,1 3.5,1.5,1|.5,2,2 3.5,2,2|1.5,.5,1 2.5,.5,1|1.5,1,2 2.5,1,2'},
    owl:{base:'0 4/0 1 2 3 4/0 1 2 3 4/.5 1.5 2.5 3.5',tops:'.5,1.5,1 3.5,1.5,1|1.5,1.5,1 2.5,1.5,1|.5,1.5,2 3.5,1.5,2|1.5,2.5,1 2.5,2.5,1|.5,2.5,1 3.5,2.5,1|0,.5,1 4,.5,1|1.5,2,2 2.5,2,2'}
  }
};
// size：形狀大小；tops：往上疊幾對；kinds：最多幾種圖案（超過就有四張一樣的）
function tilesLevel(L){
  if(L<3)return {size:'S',tops:0,kinds:4};
  if(L<7)return {size:'M',tops:L-3,kinds:9};
  return {size:'X',tops:Math.min(7,L-5),kinds:L<9?9:10};
}
function tilesLayout(L,rand=Math.random,avoid='',tall=false){
  const lv=tilesLevel(L),set=TILES_SHAPES[tall&&lv.size==='X'?'T':lv.size],names=Object.keys(set).filter(n=>n!==avoid);
  const name=names[Math.floor(rand()*names.length)],{base,tops=''}=set[name],pos=[];
  base.split('/').forEach((row,y)=>row.split(' ').forEach(x=>pos.push({x:+x,y,z:0})));
  tops.split('|').slice(0,lv.tops).forEach(p=>p.split(' ').forEach(t=>{const [x,y,z]=t.split(',').map(Number);pos.push({x,y,z})}));
  return {name,pos};
}
function tilesCovers(a,b){return a.z>b.z&&Math.abs(a.x-b.x)<1&&Math.abs(a.y-b.y)<1}
function tilesFree(list,t){return !list.some(o=>tilesCovers(o,t))}
// 發牌：從解答反過來，每次拿走兩張沒被壓住的，給它們同一個圖案，所以一定拿得完。發不出來回傳 null
function tilesDeal(pos,bag,rand=Math.random){
  const take=a=>a.splice(Math.floor(rand()*a.length),1)[0];
  for(let tries=0;tries<60;tries++){
    const left=pos.slice(),pics=bag.slice(),out=new Map();
    while(left.length){
      const free=left.filter(t=>tilesFree(left,t));
      if(free.length<2)break;
      const k=take(pics);
      [take(free),take(free)].forEach(t=>{out.set(t,k);left.splice(left.indexOf(t),1)});
    }
    if(!left.length)return pos.map(t=>out.get(t));
  }
  return null;
}
// 現在拿得到的一對（先拿上面的，下面才會露出來）
function tilesPair(list){
  const free=list.filter(t=>tilesFree(list,t)).sort((a,b)=>b.z-a.z),seen=new Map();
  for(const t of free){if(seen.has(t.k))return [seen.get(t.k),t];seen.set(t.k,t)}
  return null;
}
// 牌多大：寬高比 1～1.38，越大越好
function tilesFit(cols,rows,depth,W,H){
  let tw=Math.min(W/cols,190),th=Math.min(tw*1.38,(H-depth*tw*.13)/rows);
  if(th<tw){th=H/(rows+depth*.13);tw=th}
  return {tw,th,d:Math.max(6,tw*.13)};
}
// 墊子旁邊的小裝飾：花有莖和葉子、貓頭鷹有腳、房子有煙囪、愛心旁邊有小愛心。up／down＝上下要多留幾張牌寬
const TILES_DECO={flower:{up:0,down:.46},owl:{up:0,down:.34},house:{up:.36,down:0},heart:{up:0,down:0}};
function tilesDeco(name,{x,y,w,h,u,th}){
  const cx=x+w/2,b=y+h,ink='stroke="#2F3A68" stroke-width="3" stroke-linejoin="round"';
  const heart=(px,py,k,c)=>`<path transform="translate(${px} ${py}) scale(${k})" d="M0 16C-22 0-18-18-8-18c5 0 8 4 8 8 0-4 3-8 8-8 10 0 14 18-8 34z" fill="${c}" ${ink}/>`;
  if(name==='flower')return `<path d="M${cx} ${b-u*.2}V${b+u*.46}" fill="none" stroke="#2F3A68" stroke-width="${u*.17}" stroke-linecap="round"/><path d="M${cx} ${b-u*.2}V${b+u*.46}" fill="none" stroke="#7FD08A" stroke-width="${u*.17-6}" stroke-linecap="round"/>`+[-1,1].map(s=>`<path d="M${cx} ${b+u*.4}c${s*u*.1} ${-u*.28} ${s*u*.55} ${-u*.22} ${s*u*.72} ${-u*.1}c${-s*u*.1} ${u*.26} ${-s*u*.5} ${u*.3} ${-s*u*.72} ${u*.1}z" fill="#8FDC97" ${ink}/>`).join('');
  if(name==='owl')return [-1,1].map(s=>`<g transform="translate(${cx+s*u*.62} ${b+u*.13})" fill="#FFB45C" ${ink}><ellipse cx="${-u*.15}" cy="${u*.06}" rx="${u*.12}" ry="${u*.17}"/><ellipse cx="${u*.15}" cy="${u*.06}" rx="${u*.12}" ry="${u*.17}"/><ellipse cy="${u*.08}" rx="${u*.12}" ry="${u*.19}"/></g>`).join('');
  if(name==='house')return `<g ${ink}><circle cx="${cx+u*.98}" cy="${y-u*.2}" r="${u*.13}" fill="#fff"/><circle cx="${cx+u*1.22}" cy="${y-u*.3}" r="${u*.1}" fill="#fff"/><rect x="${cx+u*.62}" y="${y-u*.14}" width="${u*.36}" height="${th*1.2}" rx="5" fill="#FF8F7A"/><rect x="${cx+u*.54}" y="${y-u*.2}" width="${u*.52}" height="${u*.18}" rx="5" fill="#FFC2B0"/></g>`;
  return heart(x+u*.3,b-u*.3,u/62,'#FFB3CF')+heart(x+w-u*.3,b-u*.3,u/62,'#FFB3CF')+heart(x+u*.62,b-u*.02,u/110,'#FFD9E6')+heart(x+w-u*.62,b-u*.02,u/110,'#FFD9E6');
}
let tilesLast='';
GAMES.tiles=function(stage,L,done){
  const {name,pos}=tilesLayout(L,Math.random,tilesLast,stage.clientWidth<stage.clientHeight),lv=tilesLevel(L),pairs=pos.length/2;
  tilesLast=name;
  const pics=pick(TILES_PICS,Math.min(lv.kinds,pairs)).map(a=>pick(a,1)[0]);
  const deal=tilesDeal(pos,Array.from({length:pairs},(_,i)=>i%pics.length));
  const root=div('g-tiles'),mat=div('tiles-mat'),ruby=div('tiles-ruby'),board=div('tiles-board');
  root.append(board);board.append(mat,ruby);stage.append(root);
  ruby.innerHTML=art('ruby_sleep');ruby.classList.add('under');
  let tiles=[],sel=null,geo=null,ready=false,finished=false,shuffling=false,matched=0,selAt=0;
  const go=(el,frames,o)=>el.animate&&!reduceMotion?el.animate(frames,o):null;
  pos.forEach((p,i)=>{
    const t={...p,k:deal[i],el:div('tiles-tile')};
    t.el.innerHTML='<div class="tiles-in"><div class="tiles-face"></div></div>';t.in=t.el.firstChild;t.face=t.in.firstChild;t.el.tile=t;t.el.dataset.tap='1';
    t.face.innerHTML=art(pics[t.k]);board.append(t.el);tiles.push(t);
  });
  const all=tiles.slice();
  const paint=()=>tiles.forEach(t=>t.el.classList.toggle('dim',!tilesFree(tiles,t)));
  const clack=(f=1)=>{noise(.05,{type:'bandpass',from:2400*f,to:1400*f,q:3,vol:.22});tone(820*f,.05,'triangle',0,.14)};
  const select=t=>{sel?.el.classList.remove('sel');sel=t;selAt=performance.now();t?.el.classList.add('sel')};
  // 點牌：整個墊子一起聽，點到哪一張就是哪一張
  root.addEventListener('pointerdown',e=>{
    const t=e.target.closest?.('.tiles-tile')?.tile;
    e.preventDefault();
    if(finished||shuffling||!ready||!t||t.gone){poke(e);return}
    const over=tiles.filter(o=>tilesCovers(o,t));
    if(over.length){blocked(t,over);return}
    clack();buzz(15);
    // 小手常常連點兩下：剛拿起來的不要馬上放回去
    if(t===sel){if(performance.now()-selAt<450)FX.wobble(t.in,6);else select(null);return}
    if(sel&&sel.k===t.k){match(sel,t);return}
    if(sel){
      // 不一樣：兩張輕輕晃，新的那張留在手上
      const old=sel;sfx.bonk();FX.shake(old.in,6);FX.shake(t.in,6);select(t);return;
    }
    select(t);sfx.note(2);FX.ring(t.el,{r:geo.tw*.75,color:'#FFD35C'});FX.burst(t.el,{n:5,speed:120,size:4,life:.5});
  });
  function poke(e){
    tone(300,.08,'sine',0,.14);FX.ring([e.clientX,e.clientY],{r:34,color:'#fff',w:5});
    if(e.target.closest?.('.tiles-ruby')){FX.squash(ruby.firstChild);sfx.bubble()}
  }
  // 被壓住：自己晃一晃，壓在上面的亮起來跳一下
  function blocked(t,over){
    sfx.bonk();buzz(10);FX.shake(t.in,4);
    over.forEach((o,i)=>FX.after(i*70,()=>{
      o.el.classList.remove('alert');void o.el.offsetWidth;o.el.classList.add('alert');
      FX.after(650,()=>o.el.classList.remove('alert'));
    }));
  }
  // 兩張飛到中間撞在一起
  function match(a,b){
    const no=matched++,two=a.x<=b.x?[a,b]:[b,a];
    select(null);
    tiles=tiles.filter(t=>t!==a&&t!==b);
    if(tiles.length<=pos.length*.6)ruby.classList.remove('under');
    const before=new Set(tiles.filter(t=>!t.el.classList.contains('dim')));
    two.forEach(t=>{t.gone=true;t.el.classList.add('gone')});
    sfx.whoosh();say(THINGS.find(t=>t.id===pics[a.k]).n);
    const at=two.map(t=>FX.center(t.el)),r=board.getBoundingClientRect(),half=geo.tw*.52;
    const mx=Math.max(r.left+half*2,Math.min(r.right-half*2,(at[0].x+at[1].x)/2)),my=(at[0].y+at[1].y)/2;
    two.forEach((t,i)=>{
      const dx=mx-at[i].x,dy=my-at[i].y,s=i?1:-1;
      go(t.el,[{transform:'none'},{transform:`translate(${s*18}px,-16px) scale(1.14) rotate(${s*5}deg)`,offset:.3,easing:'ease-in'},{transform:`translate(${dx+s*half}px,${dy}px) scale(1.12) rotate(${s*-7}deg)`,offset:.86},{transform:`translate(${dx+s*half*.86}px,${dy}px) scale(1.06,1.16)`}],{duration:430,fill:'forwards'});
    });
    // 壓在下面的牌亮起來
    FX.after(170,()=>{paint();tiles.forEach(t=>{if(!before.has(t)&&tilesFree(tiles,t)){FX.pop(t.in,1.12,300);sfx.click()}})});
    FX.after(reduceMotion?120:430,()=>{
      clack(1.3);sfx.merge(Math.min(9,no));buzz(30);
      FX.burst([mx,my],{n:20,speed:320});FX.burst([mx,my],{n:6,shape:'heart',colors:['#FF7AA8','#FFB3CF'],speed:180});FX.ring([mx,my],{r:geo.tw*1.3,color:'#FFD35C',w:10});
      two.forEach(t=>t.el.remove());
      const p=div('tiles-pop');p.innerHTML=art(pics[a.k]);p.style.cssText=`left:${mx-r.left}px;top:${my-r.top}px`;board.append(p);
      go(p,[{transform:'translate(-50%,-50%) scale(.7)',opacity:1},{transform:'translate(-50%,-50%) scale(1.5)',opacity:1,offset:.35},{transform:'translate(-50%,-50%) scale(1.3)',opacity:1,offset:.6},{transform:'translate(-50%,-90%) scale(.2)',opacity:0}],{duration:620,easing:'ease-out'});
      FX.after(reduceMotion?200:600,()=>p.remove());
      if(no===pairs-1)finale();
    });
    if(tiles.length&&!tilesPair(tiles)){shuffling=true;FX.after(900,reshuffle)}
  }
  // 沒有一樣的可以拿了：全部收到中間洗一洗，再發一次
  function reshuffle(){
    select(null);say('洗牌囉！');sfx.whoosh();
    const bag=[],rest=tiles.map(t=>t.k).sort((a,b)=>a-b);
    for(let i=0;i<rest.length;i+=2)bag.push(rest[i]);
    let next=tilesDeal(tiles,bag);
    if(!next){
      // 疊得太高發不出來：攤平成一層
      const cols=Math.min(geo.cols,Math.ceil(Math.sqrt(tiles.length*1.3))),rows=Math.ceil(tiles.length/cols);
      tiles.forEach((t,i)=>{const r=Math.floor(i/cols),n=Math.min(cols,tiles.length-r*cols);t.x=(geo.cols-n)/2+i-r*cols;t.y=(geo.rows-rows)/2+r;t.z=0});
      next=tilesDeal(tiles,bag);
    }
    const c=FX.center(board),old=tiles.map(t=>FX.center(t.el));
    // 收成鬆鬆的一堆，每張歪的角度都不同
    const gather=(p,i)=>`translate(${c.x-p.x+(i*53%9-4)*geo.tw*.11}px,${c.y-p.y+(i*31%7-3)*geo.tw*.11}px) rotate(${i*47%70-35}deg) scale(.85)`;
    tiles.forEach(t=>t.el.classList.remove('dim'));
    tiles.forEach((t,i)=>go(t.el,[{transform:'none'},{transform:gather(old[i],i)}],{duration:380,easing:'ease-in',fill:'forwards'}));
    FX.after(440,()=>{
      [0,90,180,270].forEach(ms=>FX.after(ms,()=>clack(.8+ms/500)));
      FX.ring(board,{r:geo.tw*2});
      tiles.forEach((t,i)=>{t.k=next[i];t.face.innerHTML=art(pics[t.k])});
    });
    FX.after(800,()=>{
      tiles.forEach((t,i)=>{
        t.el.getAnimations?.().forEach(a=>a.cancel());seat(t);
        go(t.el,[{transform:gather(FX.center(t.el),i)},{transform:'translateY(-14px) scale(1.04)',offset:.75},{transform:'none'}],{duration:460,delay:i*16,easing:'ease-out',fill:'backwards'});
      });
      paint();sfx.slide();FX.after(520,()=>{shuffling=false});
    });
  }
  function finale(){
    finished=true;
    FX.after(380,()=>{
      ruby.innerHTML=art('ruby_cheer');ruby.classList.add('awake');sfx.chime(4);say('露比醒來了！');buzz(30);
      FX.pop(ruby,1.25,480);FX.pop(mat,1.05,480);
      FX.burst(ruby,{n:26,speed:380});FX.ring(ruby,{r:geo.tw*2,color:'#fff',w:12});
      FX.after(350,()=>FX.burst(ruby,{n:14,shape:'heart',colors:['#FF7AA8','#FFB3CF','#FFD35C'],speed:300}));
      FX.after(1150,done);
    });
  }
  function seat(t){
    t.el.style.cssText=`left:${t.x*geo.tw+geo.x}px;top:${t.y*geo.th-t.z*geo.d+geo.y}px;z-index:${10+t.z*200+Math.round(t.y*20+t.x)}`;
  }
  (function fidget(){FX.after(2000,()=>{if(finished)return;const t=pick(tiles.filter(o=>tilesFree(tiles,o)&&o!==sel),1)[0];if(t&&ready&&!shuffling)FX.wobble(t.in,5);fidget()})})();
  idleHint(()=>{
    if(!ready||finished||shuffling)return;
    const mate=sel&&tiles.find(t=>t!==sel&&t.k===sel.k&&tilesFree(tiles,t));
    if(mate)return {tap:mate.el};
    const p=tilesPair(tiles);
    return p?{tap:p[0]===sel?p[1].el:p[0].el}:undefined;
  });
  // 進場：一層一層從上面放下來
  function enter(){
    all.slice().sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x).forEach((t,i)=>{
      const wait=i*Math.min(60,900/all.length);
      go(t.el,[{transform:'translateY(-70px) scale(.7)',opacity:0},{transform:'translateY(4px) scale(1.04,.96)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:360,delay:wait,easing:'ease-out',fill:'backwards'});
      if(i%2===0)FX.after(wait+240,()=>clack(.9+i*.015));
    });
    FX.after(reduceMotion?100:500+Math.min(60*all.length,900),()=>{ready=true});
  }
  return ()=>{
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    const cols=Math.max(...pos.map(p=>p.x))+1,rows=Math.max(...pos.map(p=>p.y))+1,depth=Math.max(...pos.map(p=>p.z));
    const pad=H<320?7:12,first=!geo,deco=H<320?{up:0,down:0}:TILES_DECO[name],u=Math.min(Math.min(W,640)/cols,190);
    geo={...tilesFit(cols,rows,depth,Math.min(W,640)-pad*2,H-pad*2-(deco.up+deco.down)*u),cols,rows};
    const bw=cols*geo.tw,bh=rows*geo.th;
    geo.x=pad;geo.y=pad+Math.max(depth*geo.d,deco.up*u);
    board.style.cssText=`width:${bw+pad*2}px;height:${bh+geo.y+pad+deco.down*u}px;--tw:${geo.tw}px;--th:${geo.th}px;--d:${geo.d}px`;
    // 墊子＝每張底牌的格子往外擴一點，合起來就是花、愛心、房子、貓頭鷹的形狀
    const [edge,fill]=TILES_MAT[name],flat=pos.filter(p=>!p.z);
    const rects=(m,extra)=>flat.map(p=>`<rect x="${geo.x+p.x*geo.tw-m}" y="${geo.y+p.y*geo.th-m}" width="${geo.tw+m*2}" height="${geo.th+m*2}" rx="${geo.tw*.2+m}" ${extra}/>`).join('');
    const w=bw+pad*2,h=bh+geo.y+pad,cx=(cols-1)/2,cy=(rows-1)/2,hole=!flat.some(p=>Math.abs(p.x-cx)<.6&&Math.abs(p.y-cy)<.6);
    if(hole)flat.push({x:cx,y:cy});
    mat.innerHTML=`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${deco.up||deco.down||name==='heart'?tilesDeco(name,{x:geo.x,y:geo.y,w:bw,h:bh,u:geo.tw,th:geo.th}):''}<g fill="rgba(47,58,104,.28)" transform="translate(0 6)">${rects(pad*.8,'')}</g><g fill="#2F3A68">${rects(pad*.8,'')}</g><g fill="${edge}">${rects(pad*.8-3,'')}</g><g fill="${fill}">${rects(-2,'')}</g><g fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="5 6" stroke-linecap="round" opacity=".7">${rects(-6,'')}</g></svg>`;
    // 露比睡在中間；中間有洞的花，剛好從洞裡看得到她
    const size=Math.min(geo.tw,geo.th)*(hole?1.02:Math.min(2,rows*.5));
    if(hole)ruby.classList.remove('under');
    ruby.style.cssText=`left:${geo.x+(cx+.5)*geo.tw}px;top:${geo.y+(cy+.5)*geo.th}px;--ruby:${size}px;--big:${Math.min(bw,bh)*.8}px`;
    tiles.forEach(seat);paint();
    if(first)enter();
  };
};
GAMES.tiles.lines=['洗牌囉！','露比醒來了！'];
