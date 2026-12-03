/* 大廳、過五關獎勵畫面、派對模式 */
let lobbyTab=store.get('lobbyTab','all'),party=null;
if(lobbyTab!=='all'&&!CATS.some(c=>c.id===lobbyTab))lobbyTab='all';
const TAB_LIST=[{id:'all',n:'全部',icon:'tab_all',c:'#FFD35C'},...CATS];
// 玩過五關就得到那個難度的徽章：{遊戲:{難度:1}}
const badges=store.get('badges',{})||{};
const badgeCount=id=>Object.keys(badges[id]||{}).length;
function gameTile(g){
  const b=document.createElement('button');
  b.className='game-btn';b.dataset.game=g.id;b.style.setProperty('--c',g.c);b.setAttribute('aria-label',g.n);
  b.innerHTML=`<span class="tile-art"${g.k?` style="--k:${g.k}"`:''}>${art(g.icon)}</span><span class="tile-name">${g.n}</span><span class="tile-badge">${art('star').repeat(badgeCount(g.id))}</span>`;
  return b;
}
// 每排幾個：手機 3 個、平板和橫向 4 個；分類頁遊戲少的放大
function lobbyCols(n){
  const base=innerWidth>=620?4:3;
  return lobbyTab!=='all'&&n<=7?base-1:base;
}
// 最後一排不留空格：少幾個就把幾個方塊變成兩格寬，左右交錯、平均分在各排
function fitGrid(grid){
  const tiles=[...grid.children],n=tiles.length,cols=grid.dataset.recent?Math.max(3,lobbyCols(9)):lobbyCols(n);
  const rows=Math.ceil(n/cols),blanks=rows*cols-n,span=tiles.map(()=>1);
  if(rows===1)for(let b=0;b<blanks;b++)span[b%n]++;
  else{
    const perRow=Array(rows).fill(0);
    for(let b=0;b<blanks;b++)perRow[Math.floor(b*rows/blanks)]++;
    let at=0,side=0;
    perRow.forEach(w=>{
      const count=cols-w;
      for(let k=0;k<w;k++)span[side++%2?at+count-1-k:at+k]++;
      at+=count;
    });
  }
  grid.dataset.cols=cols;grid.style.gridTemplateColumns=`repeat(${cols},minmax(0,1fr))`;
  tiles.forEach((t,i)=>{t.style.gridColumn=span[i]>1?'span '+span[i]:'';t.classList.toggle('wide',span[i]>1)});
}
// 大廳的方塊重複使用：回首頁時不用重新載圖，不會閃也不會卡
const tileCache=new Map();
function menuTile(g,sec){
  let b=tileCache.get(sec+':'+g.id);
  if(!b){
    b=gameTile(g);const mine=b;tileCache.set(sec+':'+g.id,b);
    b.addEventListener('click',()=>launch(mine,g,()=>startGame(g.id)));
  }
  const badge=b.querySelector('.tile-badge'),n=badgeCount(g.id);
  if(badge.childElementCount!==n)badge.innerHTML=art('star').repeat(n);
  return b;
}
function menuSection(head,games,cat){
  const sec=div('menu-sec');sec.dataset.sec=cat.id;sec.style.setProperty('--c',cat.c);
  if(head){
    const h=div('menu-head');h.innerHTML=`<span>${art(cat.icon)}</span><b>${cat.n}</b>`;sec.append(h);
  }
  const grid=div('menu-grid');if(cat.id==='recent')grid.dataset.recent=1;
  grid.append(...games.map(g=>menuTile(g,cat.id)));
  fitGrid(grid);sec.append(grid);return sec;
}
function paintTabs(){
  const tabs=$('#lobbyTabs');
  if(!tabs.children.length)TAB_LIST.forEach(t=>{
    const b=document.createElement('button');b.dataset.tab=t.id;b.style.setProperty('--c',t.c);b.setAttribute('aria-label',t.n);
    b.innerHTML=art(t.icon);
    b.addEventListener('click',()=>{
      FX.squash(b.firstElementChild);
      if(lobbyTab===t.id){sfx.pop();$('#menu').scrollTo?.({top:0,behavior:'smooth'});return}
      lobbyTab=t.id;store.set('lobbyTab',t.id);sfx.note(TAB_LIST.indexOf(t)*2);buzz(12);
      FX.burst(b,{n:8,size:5,speed:170,colors:[t.c,'#fff','#FFD35C']});
      buildLobby();$('#menu').scrollTop=0;popTiles();
    });
    tabs.append(b);
  });
  [...tabs.children].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===lobbyTab)));
}
function buildLobby(){
  paintTabs();
  const menu=$('#menu'),keep=menu.scrollTop;
  const tip=menu.querySelector('.parent-tip');if(tip)parentTip=tip;
  menu.replaceChildren();
  if(lobbyTab==='all'){
    // 最近玩過的放最上面，小孩想再玩一次很好找
    const recent=store.get('recent',[]).map(gameInfo).filter(Boolean).slice(0,3);
    if(recent.length)menu.append(menuSection(true,recent,{id:'recent',n:'剛剛玩過',icon:'heart',c:'#FFB3CF'}));
    CATS.forEach(c=>menu.append(menuSection(true,CATALOG.filter(g=>g.cat===c.id),c)));
    // 給家長看的話放在最底下，分類頁不放
    if(parentTip)menu.append(parentTip);
  }else menu.append(menuSection(false,CATALOG.filter(g=>g.cat===lobbyTab),CATS.find(c=>c.id===lobbyTab)));
  menu.scrollTop=keep;
}
let parentTip=null;
function remember(id){store.set('recent',[id,...store.get('recent',[]).filter(x=>x!==id)].slice(0,6))}
// 轉方向、平板分割畫面：每排個數會變
addEventListener('resize',()=>document.querySelectorAll('#menu .menu-grid').forEach(fitGrid));

/* ---------- 大廳的小動作 ---------- */
const menuView=()=>$('#menu').getBoundingClientRect();
function visibleTiles(){
  const m=menuView();
  return [...document.querySelectorAll('#menu .game-btn')].filter(b=>{const r=b.getBoundingClientRect();return r.height&&r.top>m.top-20&&r.bottom<m.bottom+20});
}
// 換分類時方塊一個一個彈出來
function popTiles(){
  if(reduceMotion)return;
  visibleTiles().forEach((b,i)=>b.animate?.([{transform:'scale(.5)',opacity:0},{transform:'scale(1.06)',opacity:1,offset:.7},{transform:'scale(1)',opacity:1}],{duration:300,delay:i*28,easing:'ease-out',fill:'backwards'}));
}
function hopTile(b){
  const a=b.querySelector('.tile-art');
  a?.animate?.([{transform:'none'},{transform:'translateY(3px) scale(1.1,.88)',offset:.18},{transform:'translateY(-15px) scale(.95,1.07) rotate(-4deg)',offset:.45},{transform:'translateY(0) scale(1.08,.92)',offset:.7},{transform:'translateY(-4px) scale(.98,1.03)',offset:.85},{transform:'none'}],{duration:720,easing:'ease-in-out'});
}
// 方塊輪流小跳，一看就知道可以按；手指在動的時候不跳
let lobbyTouched=0,hopLast=null,lobbyNudges=0;
['pointerdown','scroll'].forEach(t=>document.addEventListener(t,()=>{lobbyTouched=performance.now();lobbyPaw?.()},{capture:true,passive:true}));
document.addEventListener('pointerdown',()=>{lobbyNudges=0},{capture:true,passive:true});
let lobbyPaw=null;
setInterval(()=>{
  const still=performance.now()-lobbyTouched;
  if(document.hidden||$('#home').hidden||launchEl||still<900)return;
  const tiles=visibleTiles();if(!tiles.length)return;
  if(!reduceMotion){const list=tiles.filter(t=>t!==hopLast);hopLast=pick(list.length?list:tiles,1)[0];hopTile(hopLast)}
  // 很久沒碰：露比的手示範點一下（只示範三次，不要一直吵）
  if(still>9000&&lobbyNudges<3&&!lobbyPaw){
    lobbyNudges++;lobbyTouched=performance.now();
    const t=hopLast||tiles[0],stop=hintTap(t);
    lobbyPaw=()=>{stop();lobbyPaw=null};
    setTimeout(()=>{lobbyPaw=null},2300);
  }
},1150);

/* ---------- 進遊戲的轉場：方塊變成圓，圖跳到中間，蓋滿畫面後換成遊戲 ---------- */
let launchEl=null;
function launch(from,g,go){
  if(launchEl)return;
  sfx.pop();buzz(18);
  // 記住這個方塊在畫面上的位置，回來時還在原地
  const sec=from.closest('.menu-sec');
  lobbyAt=sec&&{sec:sec.dataset.sec,id:from.dataset.game,y:from.getBoundingClientRect().top-menuView().top};
  if(reduceMotion||!from.animate){go();return}
  const {x,y,w}=FX.center(from),W=innerWidth,H=innerHeight,R=Math.hypot(Math.max(x,W-x),Math.max(y,H-y));
  const o=div('launch'),disc=div('launch-disc'),pic=div('launch-art'),mine=gen,D=R/2;
  disc.style.cssText=`left:${x-D/2}px;top:${y-D/2}px;width:${D}px;height:${D}px;background:${g.c}`;
  pic.innerHTML=art(g.icon);o.append(disc,pic);document.body.append(o);launchEl=o;
  FX.burst([x,y],{n:16,size:7,speed:330,colors:[g.c,'#FFD35C','#fff','#FF7AA8']});
  FX.ring([x,y],{color:'#fff',r:w||90,w:10});
  disc.animate([{transform:`scale(${(w||60)/D})`},{transform:'scale(4.2)'}],{duration:270,easing:'cubic-bezier(.45,0,.6,1)',fill:'forwards'});
  const at=(px,py,s,r)=>({transform:`translate(${px}px,${py}px) translate(-50%,-50%) scale(${s}) rotate(${r}deg)`});
  pic.animate([at(x,y,.5,0),{...at(W/2,H*.46,1.12,-8),offset:.75},at(W/2,H*.46,1,0)],{duration:300,easing:'ease-out',fill:'forwards'});
  setTimeout(()=>{
    if(launchEl!==o)return;
    // 這段時間已經被別的事情換掉畫面（例如更新）就不進去
    if(mine!==gen){endLaunch();return}
    go();
    // 等遊戲排好再淡出，才不會卡一下
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      o.style.pointerEvents='none';
      if(launchEl===o)launchEl=null;
      o.animate([{opacity:1},{opacity:0}],{duration:240,easing:'ease-in',fill:'forwards'});
      setTimeout(()=>o.remove(),250);
    }));
  },270);
}
function endLaunch(){launchEl=null;document.querySelectorAll('.launch').forEach(e=>e.remove())}

/* ---------- 離開與回到大廳：捲回原本的位置、賺到的星星飛進星星數 ---------- */
let lobbyAt=null,lobbyLeft={stars,badges:null,at:null,top:0};
const badgeCounts=()=>Object.fromEntries(Object.keys(badges).map(id=>[id,badgeCount(id)]));
function lobbyLeave(){
  if($('#home').hidden)return;
  lobbyPaw?.();
  lobbyLeft={stars,badges:badgeCounts(),top:$('#menu').scrollTop,at:lobbyAt};lobbyAt=null;
}
function lobbyEnter(){
  const menu=$('#menu'),counter=$('#starCount'),won=Math.max(0,stars-lobbyLeft.stars);
  // 「剛剛玩過」可能多了一排：以剛剛點的方塊為準，看到的位置不要跑掉
  menu.scrollTop=lobbyLeft.top;
  const at=lobbyLeft.at,tile=at&&at.sec!=='recent'&&document.querySelector(`#menu [data-sec="${at.sec}"] [data-game="${at.id}"]`);
  if(tile&&lobbyLeft.top>0)menu.scrollTop+=tile.getBoundingClientRect().top-menuView().top-at.y;
  lobbyTouched=performance.now();lobbyNudges=0;
  // 剛拿到的徽章跳一下
  const before=lobbyLeft.badges;
  if(before)setTimeout(()=>visibleTiles().forEach(t=>{
    if($('#home').hidden||badgeCount(t.dataset.game)<=(before[t.dataset.game]||0))return;
    const b=t.querySelector('.tile-badge');FX.pop(b,1.6,520);FX.burst(b,{n:12,size:5,speed:180});
  }),450);
  lobbyLeft={...lobbyLeft,stars,badges:null};
  if(!won||reduceMotion){counter.textContent=stars;return}
  // 一顆一顆飛進去，數字跟著跳
  const n=Math.min(8,won),g=gen,total=stars;let shown=total-won;
  counter.textContent=shown;
  for(let i=0;i<n;i++)setTimeout(()=>{
    if(g!==gen||$('#home').hidden)return;
    FX.fly(art('star'),[innerWidth/2+(Math.random()-.5)*90,innerHeight*.5],$('#starsBtn'),{size:54,toScale:.5,ms:520,arc:50,spin:360,then(){
      if($('#home').hidden)return;
      shown=i===n-1?total:Math.min(total,shown+Math.ceil(won/n));
      // 期間若買了東西，以真正的星星數為準
      counter.textContent=Math.min(shown,stars);sfx.coin();FX.pop($('#starsBtn'),1.12,200);FX.burst($('#starsBtn'),{n:5,size:5,speed:150});
    }});
  },260+i*130);
}
// 過一關：一顆星從畫面中間飛到上面的進度（派對則飛到那款遊戲的圖）
function flyProgress(){
  const p=$('#progress'),dot=p.children[party?party.i:(round-1)%5];if(!dot||reduceMotion)return;
  FX.fly(art('star'),[innerWidth/2,innerHeight*.46],dot,{size:70,toScale:.42,ms:430,arc:40,spin:360,then(){
    dot.classList.remove('new');void dot.offsetWidth;dot.classList.add('new');FX.burst(dot,{n:10,size:5,speed:190});sfx.coin();
  }});
}

/* ---------- 過五關：換一個玩或再玩一次（全部用圖選） ---------- */
function showEnd(afterParty=false){
  const g=gameInfo(current),panel=$('#endPanel');
  // 遊戲到此為止：獎勵畫面底下不可以還在跑、還在出聲
  stopHints();gen++;relayout=null;FX.sweep();hidePeek();endParty();stage.innerHTML='';
  const fresh=list=>list.sort((a,b)=>badgeCount(a.id)-badgeCount(b.id)||Math.random()-.5)[0];
  // 派對每款只玩一關，不算過五關，沒有徽章
  const newBadge=!afterParty&&!badges[current]?.[diff];
  if(!afterParty){badges[current]={...(badges[current]||{}),[diff]:1};store.set('badges',badges)}
  panel.replaceChildren();panel.classList.toggle('after-party',afterParty);
  const ruby=div('end-ruby');ruby.innerHTML=art('ruby_cheer')+(afterParty?art('trophy','end-trophy'):'');
  // 五關五顆星；派對多送的兩顆用禮物表示
  const starsRow=div('end-stars'),total=afterParty?7:5;
  for(let i=0;i<total;i++){const s=div(i>4?'bonus':'');s.style.animationDelay=.25+i*.13+'s';s.innerHTML=art('star');starsRow.append(s)}
  const row=div('end-row');
  let again;
  if(afterParty){
    again=gameTile({id:'',n:'再一次派對',icon:'party_gift',c:'#FFD35C'});again.removeAttribute('data-game');
    again.querySelector('.tile-name').remove();
    again.addEventListener('click',()=>{sfx.pop();hideEnd();startParty()});
  }else{
    again=gameTile(g);
    again.addEventListener('click',()=>{sfx.pop();buzz(18);hideEnd();nextRound()});
  }
  again.classList.add('end-again');
  again.style.setProperty('--refresh',ASSETS.refresh.img?`url(${new URL(ASSETS.refresh.img,document.baseURI).href})`:'none');
  // 推薦：一個同類、一個別類，優先沒玩過的
  const other=CATALOG.filter(x=>x.id!==current),same=fresh(other.filter(x=>x.cat===g.cat)),diffCat=fresh(other.filter(x=>x.cat!==g.cat));
  row.append(again,...[same,diffCat].map(x=>{const b=gameTile(x);b.addEventListener('click',()=>launch(b,x,()=>{hideEnd();startGame(x.id)}));return b}));
  [...row.children].forEach((b,i)=>b.style.setProperty('--i',i));
  const home=document.createElement('button');home.className='icon-btn end-home';home.setAttribute('aria-label','回首頁');home.innerHTML=art('home');
  home.addEventListener('click',()=>{sfx.pop();goHome()});
  const main=div('end-main');main.append(row,home);
  const top=div('end-top');top.append(ruby,starsRow);
  panel.append(top,main);panel.hidden=false;sfx.fanfare();
  // 小孩常常還在連點：先讓他看一下獎勵，按鈕晚一點才能按（還在點就再等一下，最多三秒）
  armStart=performance.now();armUntil=armStart+950;panel.classList.add('arming');armCheck();
  starsRow.childNodes.forEach((s,i)=>FX.after(330+i*130,()=>{sfx.note(i+2,.12);FX.burst(s,{n:5,size:5,speed:140})}));
  if(newBadge)FX.after(1100,()=>{const b=again.querySelector('.tile-badge');FX.pop(b,1.7,560);FX.burst(b,{n:14,size:6,speed:200});FX.ring(b,{r:46});sfx.sparkle()});
  if(!reduceMotion)confetti(120);
}
let armStart=0,armUntil=0;
function armCheck(){
  const left=armUntil-performance.now();
  if(left<=0)$('#endPanel').classList.remove('arming');else FX.after(left+10,armCheck);
}
// 等的時候亂點也有反應：點哪裡噴哪裡
$('#endPanel').addEventListener('pointerdown',e=>{
  if(!$('#endPanel').classList.contains('arming')&&e.target.closest('button'))return;
  armUntil=Math.min(armStart+3000,Math.max(armUntil,performance.now()+450));
  FX.burst([e.clientX,e.clientY],{n:7,size:6,speed:200});sfx.note(2+Math.random()*7|0,.1);
});
function hideEnd(){const p=$('#endPanel');p.hidden=true;p.classList.remove('arming')}

/* ---------- 派對模式：連玩五款不同的遊戲，每款一關 ---------- */
let partyTimer=0,cardSeq=0; // cardSeq：上一張卡片的收尾不可以把新的卡片關掉
function startParty(){
  // 每個分類至少一款，剩下隨機
  const firsts=shuffle(CATS).map(c=>pick(CATALOG.filter(g=>g.cat===c.id),1)[0]);
  const rest=pick(CATALOG.filter(g=>!firsts.includes(g)),1);
  party={list:shuffle([...firsts,...rest]).map(g=>g.id),i:0};
  partyCard();
}
function partyCard(){
  const g=gameInfo(party.list[party.i]),card=$('#partyCard'),p=party;
  stopHints();gen++;relayout=null;FX.sweep();hidePeek();
  card.style.setProperty('--c',g.c);
  // 下面一排是五款遊戲：玩過的打星星，這一款放大
  const path=party.list.map((id,i)=>`<i class="${i<party.i?'on':i===party.i?'now':''}">${art(gameInfo(id).icon)}${i<party.i?art('star','party-done'):''}</i>`).join('');
  card.innerHTML=`<div class="tile-art">${art(g.icon)}</div><b>${g.n}</b><div class="party-path">${path}</div>`;
  const seq=++cardSeq;
  card.style.pointerEvents='';card.hidden=false;sfx.chime(party.i);
  if(current===null)show('game');
  stage.innerHTML='';
  const mine=gen;clearTimeout(partyTimer);
  partyTimer=setTimeout(()=>{
    if(party!==p||gen!==mine)return;
    startGame(g.id,true);
    // 卡片放大淡出，露出遊戲
    if(reduceMotion||!card.animate){card.hidden=true;return}
    card.style.pointerEvents='none';
    card.animate([{transform:'none',opacity:1},{transform:'scale(1.15)',opacity:0}],{duration:260,easing:'ease-in'});
    setTimeout(()=>{if(seq===cardSeq)card.hidden=true},250);
  },1500);
}
function partyNext(){
  party.i++;
  if(party.i<party.list.length){partyCard();return}
  // 五款都玩完：多送兩顆星
  stars+=2;store.set('stars',stars);
  party=null;showEnd(true);
}
function endParty(){party=null;cardSeq++;clearTimeout(partyTimer);$('#partyCard').hidden=true}
