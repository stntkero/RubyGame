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
  b.innerHTML=`<span class="tile-art">${art(g.icon)}</span><span class="tile-name">${g.n}</span><span class="tile-badge">${art('star').repeat(badgeCount(g.id))}</span>`;
  return b;
}
function menuSection(head,games){
  const frag=document.createDocumentFragment();
  if(head){
    const h=div('menu-head');h.style.setProperty('--c',head.c);h.innerHTML=`<span>${art(head.icon)}</span><b>${head.n}</b>`;frag.append(h);
  }
  const grid=div('menu-grid');
  games.forEach(g=>{const b=gameTile(g);b.addEventListener('click',()=>{sfx.pop();startGame(g.id)});grid.append(b)});
  frag.append(grid);return frag;
}
function buildLobby(){
  const tabs=$('#lobbyTabs'),menu=$('#menu');
  tabs.replaceChildren(...TAB_LIST.map(t=>{
    const b=document.createElement('button');b.style.setProperty('--c',t.c);b.setAttribute('aria-label',t.n);b.setAttribute('aria-pressed',String(t.id===lobbyTab));
    b.innerHTML=art(t.icon);
    b.addEventListener('click',()=>{if(lobbyTab===t.id)return;lobbyTab=t.id;store.set('lobbyTab',t.id);sfx.pop();buildLobby();menu.scrollTop=0});
    return b;
  }));
  const keep=menu.scrollTop,tip=menu.querySelector('.parent-tip');
  menu.replaceChildren();
  if(lobbyTab==='all'){
    // 最近玩過的放最上面，小孩想再玩一次很好找
    const recent=store.get('recent',[]).map(gameInfo).filter(Boolean).slice(0,3);
    if(recent.length)menu.append(menuSection({n:'剛剛玩過',icon:'heart',c:'#FFB3CF'},recent));
    CATS.forEach(c=>menu.append(menuSection(c,CATALOG.filter(g=>g.cat===c.id))));
  }else menu.append(menuSection(null,CATALOG.filter(g=>g.cat===lobbyTab)));
  if(tip)menu.append(tip);
  menu.scrollTop=keep;
}
function remember(id){store.set('recent',[id,...store.get('recent',[]).filter(x=>x!==id)].slice(0,6))}

/* ---------- 過五關：換一個玩或再玩一次（全部用圖選） ---------- */
function showEnd(){
  const g=gameInfo(current);
  badges[current]={...(badges[current]||{}),[diff]:1};store.set('badges',badges);
  const panel=$('#endPanel');panel.replaceChildren();
  const ruby=div('end-ruby');ruby.innerHTML=art('ruby_cheer');
  const starsRow=div('end-stars');for(let i=0;i<5;i++){const s=div('');s.style.animationDelay=i*.12+'s';s.innerHTML=art('star');starsRow.append(s)}
  const row=div('end-row');
  const again=gameTile(g);again.classList.add('end-again');
  again.style.setProperty('--refresh',ASSETS.refresh.img?`url(${new URL(ASSETS.refresh.img,document.baseURI).href})`:'none');
  again.addEventListener('click',()=>{sfx.pop();hideEnd();nextRound()});
  // 推薦：一個同類、一個別類，優先沒玩過的
  const fresh=list=>list.sort((a,b)=>badgeCount(a.id)-badgeCount(b.id)||Math.random()-.5)[0];
  const other=CATALOG.filter(x=>x.id!==current),same=fresh(other.filter(x=>x.cat===g.cat)),diffCat=fresh(other.filter(x=>x.cat!==g.cat));
  row.append(again,...[same,diffCat].map(x=>{const b=gameTile(x);b.addEventListener('click',()=>{sfx.pop();hideEnd();startGame(x.id)});return b}));
  const home=document.createElement('button');home.className='icon-btn end-home';home.setAttribute('aria-label','回首頁');home.innerHTML=art('home');
  home.addEventListener('click',()=>{hideEnd();goHome()});
  panel.append(ruby,starsRow,row,home);panel.hidden=false;sfx.fanfare();
  if(!reduceMotion)confetti(120);
}
function hideEnd(){$('#endPanel').hidden=true}

/* ---------- 派對模式：連玩五款不同的遊戲，每款一關 ---------- */
function startParty(){
  // 每個分類至少一款，剩下隨機
  const firsts=shuffle(CATS).map(c=>pick(CATALOG.filter(g=>g.cat===c.id),1)[0]);
  const rest=pick(CATALOG.filter(g=>!firsts.includes(g)),1);
  party={list:shuffle([...firsts,...rest]).map(g=>g.id),i:0};
  partyCard();
}
function partyCard(){
  const g=gameInfo(party.list[party.i]),card=$('#partyCard'),p=party;
  stopHints();gen++;
  card.style.setProperty('--c',g.c);
  card.innerHTML=`<div class="tile-art">${art(g.icon)}</div><b>${g.n}</b>`;
  card.hidden=false;sfx.chime(party.i);
  if(current===null)show('game');
  stage.innerHTML='';
  const mine=gen;
  setTimeout(()=>{card.hidden=true;if(party===p&&gen===mine)startGame(g.id,true)},1500);
}
function partyNext(){
  party.i++;
  if(party.i<party.list.length){partyCard();return}
  // 五款都玩完：多送兩顆星
  stars+=2;store.set('stars',stars);
  party=null;showEnd();
  const row=$('#endPanel .end-row'),again=document.createElement('button');
  again.className='game-btn end-again';again.style.setProperty('--c','#FFD35C');again.setAttribute('aria-label','再一次派對');
  again.innerHTML=`<span class="tile-art">${art('party_gift')}</span>`;
  again.addEventListener('click',()=>{sfx.pop();hideEnd();startParty()});
  row.firstElementChild.replaceWith(again);
}
function endParty(){party=null;$('#partyCard').hidden=true}
