// 餵露比：露比坐在廚房餐桌前，想吃幾條魚就放幾條進碗裡（點一下或拖都可以），數到 10
/* ---------- 關卡（純函式） ---------- */
// 普通 1～5、挑戰 3～7、超級挑戰 5～10，越後面越多；封頂在 L12
const FEED_RANGE=[[1,3],[2,4],[3,5],[3,6],[4,7],[5,7],[5,8],[6,9],[6,10],[7,10],[8,10]];
function feedLevel(L){
  const [min,max]=FEED_RANGE[Math.max(0,Math.min(FEED_RANGE.length-1,Math.floor(L)-2))];
  // guides：碗上的提示圈（只有最簡單的第一關）；auto：放夠了自動開動（之後要按鈴鐺）；pre：碗裡一開始就有魚（1 不夠、2 也可能太多）
  return {min,max,guides:L<3,auto:L<5,pre:L<7?0:L<10?1:2};
}
function feedRound(L,rand=Math.random,last=0){
  const {min,max,auto,guides,pre}=feedLevel(L),any=n=>Math.floor(rand()*n);
  let needed=min+any(max-min+1);
  if(needed===last)needed=needed<max?needed+1:min;   // 不要連續兩關一樣多
  let total=needed+1+any(3),start=0;
  if(pre){
    const k=rand();
    if(pre>1&&k<.3){start=needed+1+any(2);total=Math.max(total,start+1)}
    else if(k<.75)start=1+any(Math.min(3,needed-2));
  }
  return {needed,total,start,auto,guides};
}
// 一關的規則：哪幾條魚在碗裡、按鈴鐺對不對、下一步該做什麼
function feedModel({needed,total,start=0,auto}){
  const bowl=Array.from({length:start},(_,i)=>i);
  let over=false;
  return {
    bowl,needed,total,auto,
    get over(){return over},
    put(i){
      if(over||!(i>=0&&i<total)||bowl.includes(i))return false;
      bowl.push(i);if(auto&&bowl.length===needed)over=true;
      return true;
    },
    take(i){
      const k=bowl.indexOf(i);
      if(over||auto||k<0)return false;
      bowl.splice(k,1);return true;
    },
    // 回傳還差幾條（負的是太多）；剛好就結束
    ring(){if(over)return 0;const miss=needed-bowl.length;if(!miss)over=true;return miss},
    hint(){
      if(over)return null;
      if(bowl.length>needed)return {take:bowl[bowl.length-1]};
      if(bowl.length===needed)return {ring:true};
      return {put:Array.from({length:total},(_,i)=>i).find(i=>!bowl.includes(i))};
    }
  };
}
const FEED_MORE=['十一','十二','十三'];
const feedAsk=n=>'露比想吃'+NUMS[n-1]+'條魚';
const feedCount=n=>n===2?'二':NUMS[n-1]||FEED_MORE[n-11]||'';
const feedMiss=miss=>miss>0?'還要再'+NUMS[miss-1]+'條':'太多了，拿回去'+NUMS[-miss-1]+'條';
// 碗和泡泡用一樣的排法，小孩可以直接比對：一排幾條
const feedPerRow=n=>n===4?2:n<7?3:n<9?4:5;
// n 條魚在碗裡的位置（以水面中心為原點）；cap：碗裡最多會有幾條
function feedSlots(n,per,cap,w,h){
  const rows=Math.ceil(cap/per),fw=Math.min(w/per,h/rows/.7,w*.36),gy=Math.min(fw*.76,h/rows),used=Math.ceil(n/per),out=[];
  for(let i=0;i<n;i++){
    const row=Math.floor(i/per),len=Math.min(per,n-row*per);
    out.push({x:(i%per-(len-1)/2)*Math.min(fw,w/per),y:(row-(used-1)/2)*gy,w:fw*(per>4?1.14:1.04)});
  }
  return out;
}
// 排版：全部用畫面上的 px（root 從螢幕最上面開始，top 是上排按鈕的高度）
function feedLayout(W,H,top,total,bell){
  const wide=W>H*1.15,y0=top+4,y1=H-(wide?12:16),h=y1-y0,lw=wide?Math.round(W*.53):W,m=8;
  const tw=wide?W-lw-m-2:Math.min(W-m*2,620),maxT=wide?h:h*.385,PX=16,PY=60;
  let g=null;
  for(let cols=2;cols<=7;cols++){
    const rows=Math.ceil(total/cols),c=Math.min((tw-PX*2)/cols,(maxT-PY)/rows/.8,132);
    if(!g||c>g.c+.5)g={cols,rows,c};
  }
  const step=Math.min((tw-PX*2)/g.cols,g.c*1.5),th=Math.min(maxT,g.rows*g.c*.8+PY),tray={x:wide?lw:(W-tw)/2,y:y1-th,w:tw,h:th};
  const foot=wide?y1+6:tray.y-5,bs=bell?Math.max(62,Math.min(lw*.22,h*.15,130)):0,gap=bell?lw*.02+4:0;
  let bh=Math.min(h*(wide?.43:.31),(lw-m*2-bs-gap)*.64),bw=Math.min(lw-m*2-bs-gap,bh*(wide?2:1.62),520);
  const bx=(lw-bw-bs-gap)/2,bowl={x:bx,y:foot-bh,w:bw,h:bh};
  const table=bowl.y+bh*.13,R=Math.min((table-y0)/.87,lw*.64),ruby={x:lw*.35-R/2,y:table-R*.87,R};
  ruby.x=Math.max(5,R*.045,ruby.x);
  const bub={x:lw*.595,y:Math.max(y0+4,ruby.y+R*.02),w:lw*.405-m,h:Math.max(84,Math.min(R*.62,table-y0-20))};
  return {wide,top,lw,tray,cols:g.cols,rows:g.rows,cell:g.c,
    home:i=>{const row=Math.floor(i/g.cols),len=Math.min(g.cols,total-row*g.cols);
      return {x:tray.x+tray.w/2+(i%g.cols-(len-1)/2)*step,y:tray.y+18+(th-PY)/g.rows*(row+.5)}},
    bowl,water:{x:bx+bw/2,y:bowl.y+bh*.4,w:bw*.8,h:bh*.56},
    bell:{x:bx+bw+gap,y:bowl.y+bh*.62-bs/2,s:bs},ruby,bub,table};
}

/* ---------- 美術 ---------- */
const FEED_INK='#2F3A68';
const FEED_THEMES=[
  {wall:'#FFE4EE',wall2:'#FFD3E3',pat:'stripe',tile:'#FFF6F9',curtain:'#FF9EC0',curtain2:'#F27FA8',cloth:['#FFF9FB','#FFB9D3'],lace:'#fff',wood:['#FFD9A8','#E0A368'],box:'ice',tint:['#EAF9FF','#8CD3F2'],scene:'day'},
  {wall:'#DDF5EA',wall2:'#C9EEDD',pat:'dot',tile:'#F6FFFA',curtain:'#FFD978',curtain2:'#F0B94A',cloth:['#FFFDF2','#FFE08A'],lace:'#fff',wood:['#F7C9A0','#D2945F'],box:'basket',tint:['#FFE9C8','#E9B477'],scene:'sunset'},
  {wall:'#E9E2FF',wall2:'#DCD1FF',pat:'heart',tile:'#FAF8FF',curtain:'#9FD8FF',curtain2:'#6CB9EE',cloth:['#FAF8FF','#CDBBFF'],lace:'#fff',wood:['#FFDDB0','#DDA56C'],box:'ice',tint:['#FBEFFF','#C9A8F0'],scene:'rain'},
  {wall:'#D9EEFF',wall2:'#C7E4FF',pat:'stripe',tile:'#F5FBFF',curtain:'#C9B5FF',curtain2:'#A78BEF',cloth:['#F6FBFF','#A9D8FF'],lace:'#fff',wood:['#FFD3B5','#DB9870'],box:'basket',tint:['#FFE3D3','#E7A587'],scene:'night'},
  {wall:'#FFEFD2',wall2:'#FFE4B8',pat:'dot',tile:'#FFFBF2',curtain:'#A8E6B8',curtain2:'#6FCB8B',cloth:['#FBFFF8','#B6E7C1'],lace:'#fff',wood:['#F4C69B','#CF9160'],box:'ice',tint:['#E9FFF4','#86DDB5'],scene:'snow'}
];
let feedTurn=Math.floor(Math.random()*FEED_THEMES.length),feedLast=0;
const feedSvg=(w,h,body)=>`<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;
// 每次都一樣的亂數，重排版時圖案不會跳來跳去
const feedSeed=s=>()=>((s=s*16807%2147483647)/2147483647);
const FEED_HEART='M0 5C-9-2-7-9-3-9-1-9 0-7.500 0-6.500 0-7.500 1-9 3-9 7-9 9-2 0 5Z';
function feedRoom(W,H,l,t){
  let s='';
  const n=Math.ceil(W/46);
  if(t.pat==='stripe')for(let i=0;i<n;i++)s+=`<rect x="${i*46}" width="23" height="${l.table}" fill="${t.wall2}"/>`;
  else for(let y=0;y*40<l.table;y++)for(let x=0;x<=n;x++){
    const px=x*46+(y%2)*23,py=y*40+14;
    s+=t.pat==='dot'?`<circle cx="${px}" cy="${py}" r="6" fill="${t.wall2}"/>`:`<path transform="translate(${px} ${py})scale(1.1)" d="${FEED_HEART}" fill="${t.wall2}"/>`;
  }
  // 牆裙：一排小磁磚
  const wy=l.table-34;
  s+=`<rect y="${wy}" width="${W}" height="60" fill="${t.tile}"/><path d="M0 ${wy}H${W}" stroke="${FEED_INK}" stroke-width="3" opacity=".9"/><path d="M0 ${wy+6}H${W}" stroke="${t.curtain}" stroke-width="5"/>`;
  for(let x=0;x*34<W+34;x++)s+=`<path d="M${x*34} ${wy+9}V${wy+60}" stroke="${t.wall2}" stroke-width="2"/>`;
  // 橫的畫面魚少的時候，牆上掛一個放杯子的架子
  const room=l.tray.y-l.top;
  if(l.wide&&room>90){
    const w=Math.min(l.tray.w*.72,300),x=l.tray.x+l.tray.w/2,y=l.top+room*.74,u=Math.min(1.500,room/130),st=`stroke="${FEED_INK}" stroke-width="${3/u}" stroke-linejoin="round"`;
    const put=(k,body)=>`<g transform="translate(${x+w*k} ${y})scale(${u})">${body}</g>`;
    s+=put(-.3,`<path d="M-17-34H17V-6Q17 0 11 0H-11Q-17 0-17-6Z" fill="#BFEAF8" ${st}/><rect x="-20" y="-42" width="40" height="11" rx="5" fill="${t.curtain}" ${st}/><path d="M-13-16H13V-6Q13-3 10-3H-10Q-13-3-13-6Z" fill="#FFB86B"/><path d="M-10-28v10" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`)
      +put(0,`<path d="M16-24h7q7 0 7 7t-7 7h-7" fill="none" ${st}/><path d="M-18-30H18V-6Q18 0 12 0H-12Q-18 0-18-6Z" fill="#FF9EC0" ${st}/><path transform="translate(0 -13)scale(1.200)" d="${FEED_HEART}" fill="#fff"/>`)
      +put(.3,`<path d="M0-20Q-26-30-20-48 0-46 0-20ZM0-20Q26-30 20-50 0-46 0-20ZM0-20Q-9-44 1-58 12-42 0-20Z" fill="#7CCB8E" ${st}/><path d="M-16-22H16L12 0H-12Z" fill="#FFC46B" ${st}/>`)
      +`<rect x="${x-w/2}" y="${y}" width="${w}" height="13" rx="6" fill="${t.wood[0]}" stroke="${FEED_INK}" stroke-width="3.500"/><path d="M${x-w/2+10} ${y+4}H${x+w/2-12}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
  }
  // 椅背
  const {ruby:r}=l,cw=r.R*.58,cx=r.x+r.R*.46,cy=r.y+r.R*.4,ch=l.table-cy+6;
  s+=`<g stroke="${FEED_INK}" stroke-width="4" stroke-linejoin="round"><rect x="${cx-cw/2}" y="${cy}" width="${cw}" height="${ch}" rx="${cw*.28}" fill="${t.wood[0]}"/><rect x="${cx-cw*.36}" y="${cy+cw*.13}" width="${cw*.72}" height="${ch}" rx="${cw*.2}" fill="${t.wood[1]}"/></g><path d="M${cx-cw*.42} ${cy+cw*.34}q2-${cw*.2} ${cw*.2}-${cw*.24}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>`;
  return feedSvg(W,H,`<rect width="${W}" height="${H}" fill="${t.wall}"/>${s}`);
}
// 窗外的風景（300×180）：base 是不動的底圖；bits 是會動的小東西 [x,y,寬,高,class,圖,延遲]，各自一層才不會拖慢手機
const FEED_CLOUD='M8 44a12 12 0 0 1 4-23 17 17 0 0 1 32-1 13 13 0 0 1 8 24Z';
function feedView(scene){
  const bits=[],rnd=feedSeed(77);let base='';
  const sky=(a,b)=>`<defs><linearGradient id="fd-sky" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect x="-60" y="-60" width="420" height="300" fill="url(#fd-sky)"/>`;
  const hills=(a,b)=>`<path d="M0 140Q60 96 130 132T300 112V180H0Z" fill="${a}"/><path d="M0 164Q90 124 170 154T300 148V180H0Z" fill="${b}"/>`;
  const tree=(x,y,c)=>`<rect x="${x-4}" y="${y}" width="8" height="20" rx="3" fill="#B98A5E"/><circle cx="${x}" cy="${y-6}" r="16" fill="${c}"/><circle cx="${x-6}" cy="${y-12}" r="5" fill="#fff" opacity=".35"/>`;
  const cloud=(x,y,k,c,slow)=>bits.push([x,y-18*k,62*k,46*k,'fd-drift'+(slow?' fd-slow':''),`<svg viewBox="0 0 62 46"><path d="${FEED_CLOUD}" fill="${c}"/></svg>`]);
  const dot=(x,y,r,c,cls)=>bits.push([x-r,y-r,r*2,r*2,cls,`<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="${c}"/></svg>`]);
  if(scene==='day'){
    let rays='';for(let i=0;i<10;i++)rays+=`<path transform="rotate(${i*36})" d="M0-27V-36" stroke="#FFC93C" stroke-width="5" stroke-linecap="round"/>`;
    bits.push([18,6,80,80,'fd-spin',`<svg viewBox="-40 -40 80 80">${rays}</svg>`],[18,6,80,80,'fd-sun',`<svg viewBox="-40 -40 80 80"><circle r="21" fill="#FFD95C"/><circle r="21" fill="none" stroke="#FFC23C" stroke-width="3"/><path d="M-7 -2v3M7 -2v3M-6 7q6 6 12 0" fill="none" stroke="#C47A1B" stroke-width="3" stroke-linecap="round"/></svg>`]);
    base=sky('#9FDCFF','#E8F8FF')+hills('#A6E0AC','#82CF93')+tree(252,132,'#6FC486')+tree(28,146,'#7FCE93');
    cloud(196,24,1.15,'#fff');cloud(112,62,.7,'#ffffffd0',1);
  }else if(scene==='sunset'){
    let shine='';for(let i=0;i<9;i++)shine+=`<path d="M${30+rnd()*230} ${132+rnd()*42}h${16+rnd()*24}" stroke="#FFF3C4" stroke-width="4" stroke-linecap="round" opacity=".8"/>`;
    base=sky('#FFB38A','#FFE6B0')+`<circle cx="150" cy="118" r="34" fill="#FF8A66"/><rect x="-60" y="122" width="420" height="120" fill="#6FC3DD"/>`+shine;
    cloud(40,30,.9,'#FFDCC8');cloud(220,52,.7,'#FFE9D6',1);
    bits.push([204,84,64,66,'fd-boat',`<svg viewBox="204 84 64 66"><path d="M208 130h56l-10 16h-38Z" fill="#FF7AA8" stroke="${FEED_INK}" stroke-width="3" stroke-linejoin="round"/><path d="M234 126V88l28 36Z" fill="#fff" stroke="${FEED_INK}" stroke-width="3" stroke-linejoin="round"/></svg>`]);
  }else if(scene==='rain'){
    const bow=['#FF8FA3','#FFD35C','#8EDBA0','#7CC4FF','#C0A4FF'].map((c,i)=>`<path d="M${40+i*8} 160a${104-i*8} ${104-i*8} 0 0 1 ${208-i*16} 0" fill="none" stroke="${c}" stroke-width="8" opacity=".75"/>`).join('');
    base=sky('#B9C9EE','#E6EDFB')+bow+hills('#A9D9BC','#86C9A0');
    cloud(30,16,1.3,'#F5F7FF');cloud(176,22,1.5,'#E3E8FA',1);
    for(let i=0;i<10;i++)bits.push([12+i*28,44+rnd()*66,7,17,'fd-rain',`<svg viewBox="0 0 7 17"><path d="M5 2l-3 13" stroke="#7FB6F0" stroke-width="4" stroke-linecap="round"/></svg>`]);
  }else if(scene==='night'){
    base=sky('#39407F','#8C7FCB')+`<path d="M236 22a32 32 0 1 0 30 46 26 26 0 1 1-30-46Z" fill="#FFE79A"/>`+hills('#5B6FB0','#4A5D9B')+tree(50,140,'#56699F');
    for(let i=0;i<12;i++)dot(12+rnd()*276,12+rnd()*86,2+rnd()*1.800,'#FFF3B0','fd-twinkle');
    cloud(60,60,.9,'#B3A8E4',1);
  }else{
    base=sky('#A9CDF2','#EAF4FF')+hills('#E4EFFB','#fff')+tree(250,128,'#8FC7B5')+`<g stroke="${FEED_INK}" stroke-width="3"><circle cx="64" cy="146" r="22" fill="#fff"/><circle cx="64" cy="112" r="16" fill="#fff"/><path d="M50 122q14 9 28 0l3 9q-17 9-34 0Z" fill="#FF7AA8"/></g><path d="M58 108v4M70 108v4" stroke="${FEED_INK}" stroke-width="3.500" stroke-linecap="round"/><path d="M64 114l12 3-12 3Z" fill="#FF9A4D"/>`;
    for(let i=0;i<12;i++)dot(10+rnd()*280,20+rnd()*90,2.500+rnd()*2.500,'#fff','fd-snow');
  }
  return {base,bits:bits.map(b=>[...b,-rnd()*4])};
}
function feedWindow(w,h,t){
  const x=w*.09,fw=w*.82,y=15,fh=h-38,mid=x+fw/2,my=y+fh*.5,k=Math.max(fw/300,fh/180);
  const bar=(d,a,b)=>`<path d="${d}" stroke="${FEED_INK}" stroke-width="${a}" fill="none"/><path d="${d}" stroke="#FFFDF7" stroke-width="${b}" fill="none"/>`;
  const drape=`M${w*.015} 12H${w*.24}C${w*.235} ${h*.4} ${w*.15} ${h*.52} ${w*.085} ${h*.6}C${w*.12} ${h*.72} ${w*.135} ${h*.84} ${w*.14} ${h-9}H${w*.005}C${w*.02} ${h*.8} ${w*.03} ${h*.4} ${w*.015} 12Z`;
  const side=`<g class="fd-drape"><path d="${drape}" fill="${t.curtain}" stroke="${FEED_INK}" stroke-width="4" stroke-linejoin="round"/><path d="M${w*.075} 20C${w*.08} ${h*.3} ${w*.07} ${h*.45} ${w*.055} ${h*.56}M${w*.15} 20C${w*.15} ${h*.28} ${w*.11} ${h*.42} ${w*.075} ${h*.56}M${w*.07} ${h*.66}Q${w*.085} ${h*.8} ${w*.085} ${h-18}" fill="none" stroke="${t.curtain2}" stroke-width="5" stroke-linecap="round"/><rect x="${w*.018}" y="${h*.565}" width="${w*.085}" height="14" rx="7" fill="#FFF3B0" stroke="${FEED_INK}" stroke-width="3"/></g>`;
  const n=Math.max(5,Math.round(w/52)),vw=w*.96/n;let val=`M${w*.02} 10`;
  for(let i=0;i<n;i++)val+=`v14a${vw/2} 13 0 0 0 ${vw} 0v-14`;
  let dots='';for(let i=0;i<n;i++)dots+=`<circle cx="${w*.02+vw*(i+.5)}" cy="21" r="4" fill="#fff" opacity=".75"/>`;
  const v=feedView(t.scene),ox=fw/2-150*k,oy=fh-180*k+(180*k-fh)*.3;
  const bits=v.bits.map(([bx,by,bw,bh,cls,svg,dl])=>`<i class="${cls}" style="left:${cls==='fd-boat'?ox+bx*k:Math.max(bw*k*.24,Math.min(fw-bw*k*1.3,(bx/300)*fw))}px;top:${oy+by*k}px;width:${bw*k}px;height:${bh*k}px;animation-delay:${dl}s">${svg}</i>`).join('');
  return `<div class="fd-sky" style="left:${x}px;top:${y}px;width:${fw}px;height:${fh}px">${feedSvg(fw,fh,`<g transform="translate(${ox} ${oy})scale(${k})">${v.base}</g>`)}${bits}</div>`+feedSvg(w,h,'<g/>'
    +`<path d="M${x+fw*.1} ${y+fh*.3}L${x+fw*.28} ${y+8}M${x+fw*.14} ${y+fh*.42}L${x+fw*.4} ${y+8}" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".35"/>`
    +bar(`M${mid} ${y}V${y+fh}M${x} ${my}H${x+fw}`,11,5)
    +`<rect x="${x}" y="${y}" width="${fw}" height="${fh}" rx="14" fill="none" stroke="${FEED_INK}" stroke-width="18"/><rect x="${x}" y="${y}" width="${fw}" height="${fh}" rx="14" fill="none" stroke="#FFFDF7" stroke-width="11"/>`
    +`<rect x="${x-13}" y="${y+fh+4}" width="${fw+26}" height="17" rx="8" fill="#FFFDF7" stroke="${FEED_INK}" stroke-width="4"/>`
    +side+`<g transform="translate(${w} 0)scale(-1 1)">${side}</g>`
    +`<rect x="4" y="5" width="${w-8}" height="10" rx="5" fill="#F6C469" stroke="${FEED_INK}" stroke-width="3"/><path d="${val}Z" fill="${t.curtain}" stroke="${FEED_INK}" stroke-width="4" stroke-linejoin="round"/>${dots}`);
}
function feedTable(W,H,l,t){
  const y=l.table,q=Math.max(26,Math.min(46,W/12)),[a,b]=t.cloth;let s='';
  for(let i=0;i*q*2<W+q;i++)s+=`<rect x="${i*q*2}" y="${y}" width="${q}" height="${H-y}" fill="${b}" opacity=".5"/>`;
  for(let i=0;y+i*q*2<H;i++)s+=`<rect y="${y+i*q*2+q*.6}" width="${W}" height="${q}" fill="${b}" opacity=".5"/>`;
  let lace='';const n=Math.ceil(W/26);
  for(let i=0;i<=n;i++)lace+=`<circle cx="${i*26}" cy="${y+9}" r="15" fill="${t.lace}" stroke="${b}" stroke-width="3"/>`;
  for(let i=0;i<=n;i++)lace+=`<circle cx="${i*26}" cy="${y+12}" r="4" fill="${b}"/>`;
  return feedSvg(W,H,`<defs><linearGradient id="fd-shade" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".55"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#7a4a8a" stop-opacity=".16"/></linearGradient><clipPath id="fd-cloth"><rect y="${y}" width="${W}" height="${H-y}"/></clipPath></defs>`
    +`<rect y="${y}" width="${W}" height="${H-y}" fill="${a}"/>${s}<rect y="${y}" width="${W}" height="${H-y}" fill="url(#fd-shade)"/><g clip-path="url(#fd-cloth)">${lace}<rect y="${y}" width="${W}" height="5" fill="${t.lace}"/></g><path d="M0 ${y}H${W}" stroke="${FEED_INK}" stroke-width="4"/><rect class="fd-dusk" y="${y}" width="${W}" height="${H-y}"/>`);
}
// 碗：後半（碗口、水）和前半（碗身）分開，魚夾在中間
function feedBowl(w,h){
  const cx=w/2,rx=w/2-3,ry=h*.37,cy=ry+3,ix=rx*.87,iy=ry*.8,wx=ix*.95,wy=iy*.86;
  const st=`stroke="${FEED_INK}" stroke-width="4" stroke-linejoin="round"`;
  const back=`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#FFB0C8" ${st}/><ellipse cx="${cx}" cy="${cy-1}" rx="${ix}" ry="${iy}" fill="#EBD8BC" stroke="#E8668F" stroke-width="3"/><ellipse cx="${cx}" cy="${cy+iy*.12}" rx="${wx}" ry="${wy}" fill="#A9E4FB"/><ellipse cx="${cx}" cy="${cy+iy*.18}" rx="${wx*.9}" ry="${wy*.8}" fill="#C6F0FF"/>
    <g class="fd-ripple" fill="none" stroke="#fff" stroke-width="3" opacity=".9"><ellipse cx="${cx}" cy="${cy+iy*.15}" rx="${wx*.7}" ry="${wy*.6}"/><ellipse cx="${cx}" cy="${cy+iy*.15}" rx="${wx*.36}" ry="${wy*.3}"/></g><path d="M${cx-ix*.78} ${cy-iy*.1}q${ix*.1} -${iy*.36} ${ix*.36} -${iy*.46}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>`;
  // 碗身：從碗口兩端往下，內緣沿著碗口的下半圈
  const body=`M3 ${cy}C6 ${h*.72} ${w*.09} ${h*.93} ${w*.2} ${h-7}Q${cx} ${h+3} ${w*.8} ${h-7}C${w*.91} ${h*.93} ${w-6} ${h*.72} ${w-3} ${cy}A${rx} ${ry} 0 0 1 3 ${cy}Z`;
  const lip=`M3 ${cy}A${rx} ${ry} 0 0 0 ${w-3} ${cy}L${cx+ix} ${cy-1}A${ix} ${iy} 0 0 1 ${cx-ix} ${cy-1}Z`;
  const k=h/150,hy=cy+ry+(h-cy-ry)*.5;
  const front=`<defs><linearGradient id="fd-bowl" x2="0" y2="1"><stop stop-color="#FF8CAF"/><stop offset="1" stop-color="#EF5F8D"/></linearGradient></defs><path d="${body}" fill="url(#fd-bowl)" ${st}/><path d="M${w*.07} ${h*.66}Q${w*.1} ${h*.82} ${w*.16} ${h*.88}" fill="none" stroke="#fff" stroke-width="${8*k}" stroke-linecap="round" opacity=".65"/><path d="${lip}" fill="#FFB0C8"/><path d="M${cx-ix} ${cy-1}A${ix} ${iy} 0 0 0 ${cx+ix} ${cy-1}" fill="none" stroke="#E8668F" stroke-width="3"/><path d="M3 ${cy}A${rx} ${ry} 0 0 0 ${w-3} ${cy}" fill="none" stroke="${FEED_INK}" stroke-width="2.500" opacity=".55"/>
    <path transform="translate(${cx} ${hy+1*k})scale(${1.900*k})" d="${FEED_HEART}" fill="#FF2F45" stroke="${FEED_INK}" stroke-width="1.500"/><ellipse cx="${cx-7*k}" cy="${hy-9*k}" rx="${3*k}" ry="${2.2*k}" fill="#fff" opacity=".85"/>`;
  return [feedSvg(w,h,back),feedSvg(w,h,front)];
}
// 魚的家：冰塊盤或魚籃
function feedTray(w,h,t){
  const [a,b]=t.tint,rnd=feedSeed(Math.round(w)),ih=h-50,st=`stroke="${FEED_INK}" stroke-width="4" stroke-linejoin="round"`;let s='';
  if(t.box==='ice'){
    for(let i=0;i<Math.round(w*ih/900);i++){
      const x=24+rnd()*(w-48),y=20+rnd()*(ih-16),k=11+rnd()*12,r=rnd()*90;
      s+=`<g transform="translate(${x} ${y})rotate(${r})"><rect x="${-k}" y="${-k}" width="${k*2}" height="${k*2}" rx="6" fill="#fff" opacity=".62" stroke="#8CCBEA" stroke-width="2"/><path d="M${-k*.5} ${k*.1}V${-k*.5}H${k*.2}" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/></g>`;
    }
    return feedSvg(w,h,`<defs><linearGradient id="fd-ice" x2="0" y2="1"><stop stop-color="#BFEBFF"/><stop offset="1" stop-color="#93D3F5"/></linearGradient><clipPath id="fd-in"><rect x="12" y="10" width="${w-24}" height="${ih}" rx="18"/></clipPath></defs>
      <rect x="2" y="2" width="${w-4}" height="${h-4}" rx="26" fill="${b}" ${st}/><rect x="5" y="4" width="${w-10}" height="${h-18}" rx="23" fill="${a}"/><rect x="12" y="10" width="${w-24}" height="${ih}" rx="18" fill="url(#fd-ice)"/><g clip-path="url(#fd-in)">${s}<rect x="12" y="10" width="${w-24}" height="12" fill="${FEED_INK}" opacity=".16"/></g><rect x="12" y="10" width="${w-24}" height="${ih}" rx="18" fill="none" ${st}/>
      <g transform="translate(${w/2} ${h-21})"><rect x="-58" y="-9" width="116" height="17" rx="8" fill="#fff" opacity=".75"/><path d="M-26 0q12-9 24 0 5-5 9-5-2 5 0 10-4 0-9-5-12 9-24 0Z" fill="#6EC1F2" stroke="${FEED_INK}" stroke-width="2.500" stroke-linejoin="round"/><circle cx="-18" cy="-1" r="1.800" fill="${FEED_INK}"/><path transform="translate(26 1)" d="${FEED_HEART}" fill="#FF7AA8"/></g>
      <g fill="#FFD35C" stroke="${FEED_INK}" stroke-width="3"><rect x="${w*.1}" y="${h-32}" width="26" height="19" rx="7"/><rect x="${w*.9-26}" y="${h-32}" width="26" height="19" rx="7"/></g>`);
  }
  // 藤編魚籃，裡面鋪大葉子
  for(let i=0;i<Math.round(w*ih/1500);i++){
    const x=20+rnd()*(w-40),y=16+rnd()*(ih-8),r=rnd()*360,k=.9+rnd()*.5,c=rnd()<.5?'#8FD69B':'#A6E2A6';
    s+=`<g transform="translate(${x} ${y})rotate(${r})scale(${k})"><path d="M-30 0Q0-22 34 0 0 22-30 0Z" fill="${c}" stroke="#5FB07A" stroke-width="2.500"/><path d="M-24 0H28M-8 0l8-9M6 0l8-7M-8 0l8 9M6 0l8 7" stroke="#5FB07A" stroke-width="2" fill="none"/></g>`;
  }
  let weave='';const n=Math.round(w/26),cw=(w-12)/n;
  for(let r=0;r<2;r++)for(let i=-1;i<n;i++)weave+=`<rect x="${6+(i+r*.5)*cw+1}" y="${h-32+r*14}" width="${cw-2}" height="13" rx="6" fill="${(i+r)%2?t.wood[0]:t.wood[1]}" stroke="${FEED_INK}" stroke-width="2"/>`;
  let rim='';const m=Math.round((w-20)/22),rw=(w-20)/m;
  for(let i=0;i<m;i++)rim+=`<path d="M${10+i*rw+rw*.2} 4l${rw*.5} 12" stroke="${t.wood[1]}" stroke-width="5" stroke-linecap="round"/>`;
  for(let i=0;i<m;i++)rim+=`<path d="M${10+i*rw+rw*.2} ${h-40}l${rw*.4} 7" stroke="${t.wood[1]}" stroke-width="5" stroke-linecap="round"/>`;
  return feedSvg(w,h,`<defs><clipPath id="fd-in"><rect x="12" y="12" width="${w-24}" height="${ih-2}" rx="16"/></clipPath><clipPath id="fd-out"><rect x="4" y="4" width="${w-8}" height="${h-8}" rx="24"/></clipPath></defs>
    <rect x="2" y="2" width="${w-4}" height="${h-4}" rx="26" fill="${t.wood[1]}" ${st}/><g clip-path="url(#fd-out)">${weave}</g><rect x="2" y="2" width="${w-4}" height="${h-32}" rx="24" fill="${t.wood[0]}" ${st}/>${rim}<rect x="13" y="13" width="${w-26}" height="${ih-3}" rx="16" fill="#7CC98F"/><g clip-path="url(#fd-in)">${s}<rect x="12" y="12" width="${w-24}" height="12" fill="${FEED_INK}" opacity=".18"/></g><rect x="13" y="13" width="${w-26}" height="${ih-3}" rx="16" fill="none" ${st}/>`);
}

/* ---------- 會看東西的露比（畫布）：眼睛、眨眼、圓肚子。小小商店也用 ---------- */
// 眼睛的形狀量自 512×512 的圖；座標是從 (90,90) 放大四倍量的
const FEED_EYES={
  ruby:[{d:'M213 372C215 300 255 219 332 216 396 216 440 262 443 320 443 372 425 412 386 440 340 450 290 440 258 412 232 396 213 386 213 372Z',c:[350,345,93,100],s:[[398,302,27]]},
    {d:'M637 505C637 440 690 366 780 363 850 363 895 420 895 490 893 545 870 580 815 592 760 592 704 571 672 556 655 540 640 530 637 505Z',c:[782,490,110,102],s:[[820,451,26]]}],
  ruby_eat:[{d:'M173 372C176 300 230 210 318 208 385 208 428 260 428 318 428 365 410 415 372 443 320 447 250 440 222 428 195 412 174 395 173 372Z',c:[322,338,102,104],s:[[300,283,27],[374,326,25],[310,356,17],[365,405,12]]},
    {d:'M640 520C640 430 700 351 778 349 860 351 910 420 910 490 908 550 880 595 800 607 760 605 700 580 668 560 650 548 642 540 640 520Z',c:[755,487,108,120],s:[[735,427,31],[814,468,26],[745,501,18],[806,552,13]]}]
};
// 肚子變圓時要撐開的範圍：[左,右,中心高度,範圍]
const FEED_TUMMY={ruby:[140,322,390,72],ruby_eat:[122,318,405,70],ruby_cheer:[146,330,365,66]};
function feedPuppet(parent,cls){
  const el=div(cls),lean=div('fd-lean'),cvs=document.createElement('canvas');
  lean.append(cvs);el.append(lean);parent.append(el);
  const c=cvs.getContext?.('2d'),o={el,R:0,pose:'ruby',belly:0};
  let x=0,y=0,tx=0,ty=0,lid=0,hold=0,t=0,blinkAt=1.6,peekAt=1,drawn='',paths=null,k=1;
  o.size=R=>{o.R=R;k=R*Math.min(2,devicePixelRatio||1)/512;cvs.width=cvs.height=Math.max(1,Math.round(512*k));drawn='';paint()};
  o.set=pose=>{o.pose=pose;paint()};
  // 看向螢幕上的一點，secs 秒後自己東張西望
  o.look=(cx,cy,secs=1.1)=>{
    const b=el.getBoundingClientRect(),dx=(cx-b.left-b.width*.45)/(b.width*.6),dy=(cy-b.top-b.height*.4)/(b.width*.6),d=Math.max(1,Math.hypot(dx,dy));
    tx=dx/d;ty=dy/d;hold=secs;
  };
  o.face=()=>{const b=el.getBoundingClientRect();return {x:b.left+b.width*.395,y:b.top+b.height*.5}};
  o.nod=(n=1)=>{if(lean.animate&&!reduceMotion)lean.animate([{translate:'0 0',rotate:'0deg'},{translate:'0 5%',rotate:'3deg',offset:.3},{translate:'0 -2%',rotate:'-1deg',offset:.65},{translate:'0 0',rotate:'0deg'}],{duration:380,iterations:n,easing:'ease-in-out'})};
  o.hop=(px=14)=>{if(lean.animate&&!reduceMotion)lean.animate([{translate:'0 0',scale:'1 1'},{translate:'0 0',scale:'1.07 .9',offset:.18},{translate:`0 ${-px}px`,scale:'.95 1.06',offset:.5},{translate:'0 0',scale:'1.05 .94',offset:.82},{translate:'0 0',scale:'1 1'}],{duration:430,easing:'ease-out'})};
  o.no=()=>{if(lean.animate&&!reduceMotion)lean.animate([0,-1,1,-1,.6,0].map(v=>({rotate:v*6+'deg',translate:v*3+'% 0'})),{duration:620,easing:'ease-in-out'})};
  o.tick=dt=>{
    t+=dt;hold-=dt;
    if(hold<=0&&t>peekAt){peekAt=t+1.4+Math.random()*1.800;tx=(Math.random()-.5)*1.4;ty=Math.random()*1.1-.2}
    if(t>blinkAt)blinkAt=t+2+Math.random()*3,lid=.16;
    lid=Math.max(0,lid-dt);
    const f=Math.min(1,dt*11);x+=(tx-x)*f;y+=(ty-y)*f;
    if(!reduceMotion)lean.style.transform=`translate(${(x*2.2).toFixed(2)}%,${(y*1.2).toFixed(2)}%) rotate(${(x*2.4).toFixed(2)}deg)`;
    paint();
  };
  function paint(){
    if(!c||!o.R)return;
    const sp=FX.sprite(o.pose),key=[o.pose,o.belly.toFixed(2),x.toFixed(1),y.toFixed(1),lid>0,sp.ready].join();
    if(key===drawn||(!sp.ready&&t<1.500))return;   // 圖還沒載好先不畫，免得閃一下
    drawn=key;
    const im=sp.img,u=(im.naturalWidth||im.width)/512,z=FEED_TUMMY[o.pose];
    c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,512,512);
    if(!sp.ready){c.drawImage(im,56,56,400,400);return}
    if(o.belly>.01&&z){
      const [l,r,cy,ch]=z,hw=(r-l)/2,step=4;
      for(let j=0;j<512;j+=step){
        const g=hw*o.belly*Math.exp(-(((j-cy)/ch)**2));
        if(g<.3){c.drawImage(im,0,j*u,512*u,step*u,0,j,512,step+.6);continue}
        c.drawImage(im,0,j*u,l*u,step*u,-g,j,l,step+.6);
        c.drawImage(im,r*u,j*u,(512-r)*u,step*u,r+g,j,512-r,step+.6);
        c.drawImage(im,l*u,j*u,(r-l)*u,step*u,l-g-.6,j,r-l+g*2+1.2,step+.6);
      }
    }else c.drawImage(im,0,0,512,512);
    const eyes=FEED_EYES[o.pose];if(!eyes)return;
    paths=paths||{};
    eyes.forEach((e,i)=>{
      const p=paths[o.pose+i]||(paths[o.pose+i]=new Path2D(e.d)),[ex,ey,rx,ry]=e.c,ox=x*30,oy=y*24;
      c.save();c.setTransform(k/4,0,0,k/4,90*k,90*k);c.clip(p);
      c.fillStyle='#fff';c.fillRect(0,0,1300,1000);
      if(lid>0){c.fillStyle='#FB8399';c.fillRect(0,0,1300,1000);c.strokeStyle='#140806';c.lineWidth=20;c.lineCap='round';c.beginPath();c.arc(ex,ey-ry*.15,rx*.95,.35,2.800);c.stroke()}
      else{
        c.fillStyle='#4A2828';c.beginPath();c.ellipse(ex+ox,ey+oy,rx,ry,0,0,7);c.fill();
        c.fillStyle='#130807';c.beginPath();c.ellipse(ex+ox+rx*.16,ey+oy-ry*.13,rx*.86,ry*.86,0,0,7);c.fill();
        c.fillStyle='#fff';for(const [sx,sy,sr] of e.s){c.beginPath();c.arc(sx+ox*.8,sy+oy*.8,sr,0,7);c.fill()}
      }
      c.restore();
    });
  }
  return o;
}

/* ---------- 可以點、可以拖、會飛的東西（魚、金幣、商品）。小小商店也用 ---------- */
// on：{can(o),lift(o),move(o),drop(o),tap(o),back(o)}
function feedToken(root,html,cls,on){
  const el=div(cls),inner=div('tk-in');inner.innerHTML=html;el.append(inner);root.append(el);
  const o={el,inner,x:0,y:0,s:1,r:0,w:0,h:0,held:false,stop:null};
  o.size=(w,h=w)=>{o.w=w;o.h=h;el.style.width=w+'px';el.style.height=h+'px';el.style.fontSize=h*.8+'px'};
  o.draw=()=>{el.style.transform=`translate(${o.x-o.w/2}px,${o.y-o.h/2}px) rotate(${o.r}deg) scale(${o.s})`};
  o.halt=()=>{o.stop?.();o.stop=null};
  o.set=(x,y,s=1,r=0)=>{o.halt();o.x=x;o.y=y;o.s=s;o.r=r;o.draw()};
  o.go=(x,y,{s=1,r=0,ms=360,arc=0,spin=0,ease='inOut',then}={})=>{
    o.halt();
    const a=o.x,b=o.y,c=o.s,d=o.r;
    el.classList.add('is-fly');
    o.stop=FX.tween(ms,k=>{o.x=a+(x-a)*k;o.y=b+(y-b)*k-arc*4*k*(1-k);o.s=c+(s-c)*k;o.r=d+(r+spin-d)*k;o.draw()},
      {ease,then(){o.stop=null;o.r=r;o.draw();el.classList.remove('is-fly');then&&then()}});
  };
  el.addEventListener('pointerdown',e=>{
    if(o.held||o.stop||!on.can(o))return;
    e.preventDefault();
    try{el.setPointerCapture(e.pointerId)}catch(_){}
    const id=e.pointerId,b=root.getBoundingClientRect(),ox=o.x-(e.clientX-b.left),oy=o.y-(e.clientY-b.top),sx=e.clientX,sy=e.clientY,s0=o.s;
    let moved=false,lx=e.clientX;
    o.held=true;o.from=s0;o.s=s0*1.14;el.classList.add('is-held');o.draw();on.lift?.(o);
    const move=ev=>{
      if(ev.pointerId!==id)return;
      if(!moved&&Math.hypot(ev.clientX-sx,ev.clientY-sy)<TAP_SLOP)return;
      moved=true;
      o.x=ev.clientX-b.left+ox;o.y=ev.clientY-b.top+oy-DRAG_LIFT;
      o.r+=(Math.max(-24,Math.min(24,(ev.clientX-lx)*2.500))-o.r)*.35;lx=ev.clientX;
      o.draw();on.move?.(o);
    };
    const end=ev=>{
      if(ev.pointerId!==id)return;
      ['pointermove','pointerup','pointercancel','lostpointercapture'].forEach(n=>el.removeEventListener(n,n==='pointermove'?move:end));
      o.held=false;el.classList.remove('is-held');o.s=s0;o.draw();
      if(!root.isConnected)return;
      if(ev.type!=='pointerup')on.back(o);
      else if(moved)on.drop(o);
      else on.tap(o);
    };
    el.addEventListener('pointermove',move);['pointerup','pointercancel','lostpointercapture'].forEach(n=>el.addEventListener(n,end));
  });
  return o;
}
const feedNight=()=>typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme: dark)').matches&&document.documentElement?.dataset?.theme!=='light';
const feedRect=(el,x,y,w,h)=>{const s=el.style;s.left=x+'px';s.top=y+'px';s.width=w+'px';s.height=h+'px'};
// 鋪滿整個螢幕（延伸到上排按鈕後面），回傳 [寬,高,上排按鈕高]
function feedFull(stage,root){
  const top=stage.offsetTop||0;root.style.marginTop=-(top+6)+'px';
  return [root.clientWidth,root.clientHeight,top];
}
// 按下去馬上有反應
const feedTap=(el,fn)=>el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation?.();fn(e)});
const feedBell=()=>{tone(2093,.5,'sine',0,.16);tone(2637,.4,'sine',.02,.08);tone(4186,.25,'sine',0,.04)};

GAMES.feed=function(stage,L,done){
  const r=feedRound(L,Math.random,feedLast),{needed,total,auto,guides}=r,m=feedModel(r),t={...FEED_THEMES[feedTurn++%FEED_THEMES.length]};
  feedLast=needed;
  if(feedNight())t.scene='night';   // 晚上的廚房，窗外是月亮
  const root=div('g-feed'),room=div('fd-layer fd-room'),win=div('fd-window'),ruby=feedPuppet(root,'fd-ruby');
  const table=div('fd-layer fd-table'),bowlBack=div('fd-bowl fd-back'),bowlFront=div('fd-bowl fd-front'),rings=div('fd-rings'),tray=div('fd-tray');
  const bubble=document.createElement('button');bubble.className='fd-bubble';bubble.setAttribute('aria-label','再聽一次');
  const per=feedPerRow(needed),cap=auto?needed:total,bper=Math.min(per,needed);
  bubble.innerHTML=`<b>${needed}</b><span class="fd-want" style="--per:${bper}">${`<i>${art('fish')}</i>`.repeat(needed)}</span>`;
  const bell=auto?null:document.createElement('button');
  if(bell){bell.className='fd-bell';bell.innerHTML=art('bell');bell.setAttribute('aria-label','餵好了')}
  root.prepend(room,win);root.append(table,bubble,tray,bowlBack,rings,bowlFront,...(bell?[bell]:[]));
  let lay=null,finished=false,interacted=false,flying=0,fishW=60,saidAt=0;
  const g=gen,alive=()=>g===gen&&root.isConnected;
  const ask=()=>say(feedAsk(needed));
  const mark=()=>{if(auto)[...bubble.querySelectorAll('i')].forEach((e,k)=>{if(k<m.bowl.length&&!e.classList.contains('on')){e.classList.add('on');FX.pop(e,1.4)}})};

  /* ---------- 魚 ---------- */
  const client=o=>{const b=root.getBoundingClientRect();return [b.left+o.x,b.top+o.y]};
  const slots=n=>feedSlots(guides?needed:n,per,cap,lay.water.w,lay.water.h).slice(0,n).map(p=>({x:lay.water.x+p.x,y:lay.water.y+p.y,s:p.w/fishW}));
  const nearBowl=o=>{
    const {bowl:b,ruby:p}=lay;
    return (o.x>b.x-26&&o.x<b.x+b.w+26&&o.y>b.y-40&&o.y<b.y+b.h+20)||(o.x>p.x+p.R*.08&&o.x<p.x+p.R*.8&&o.y>p.y&&o.y<lay.table);
  };
  const hot=on=>[bowlBack,bowlFront].forEach(e=>e.classList.toggle('is-hot',on));
  const inBowl=o=>m.bowl.includes(o.i);
  // 回到該在的地方：碗裡的排整齊、其他的回盤子
  function settle(o,opt){
    const k=m.bowl.indexOf(o.i),p=k<0?{...lay.home(o.i),s:1}:slots(m.bowl.length)[k];
    o.el.classList.toggle('in-bowl',k>=0);
    o.go(p.x,p.y,{s:p.s,r:k<0?o.tilt:0,ms:300,ease:'back',...opt});
  }
  const tidy=()=>m.bowl.forEach((i,k)=>{const o=fish[i],p=slots(m.bowl.length)[k];if(!o.held&&!o.stop&&Math.hypot(o.x-p.x,o.y-p.y)>1)settle(o)});
  function feedOne(o){
    if(finished||!alive()||!m.put(o.i)){sfx.bonk();settle(o);FX.wobble(o.inner);return}
    interacted=true;flying++;
    const n=m.bowl.length,p=slots(n)[n-1],far=Math.abs(o.y-p.y);
    ruby.set('ruby_eat');sfx.whoosh();
    o.go(p.x,p.y,{s:p.s,ms:Math.min(430,250+far*.6),arc:Math.max(34,Math.min(120,far*.35)),spin:o.x<p.x?-8:8,then(){flying--;land(o,n)}});
  }
  function land(o,n){
    if(!alive())return;
    const at=client(o);
    o.el.classList.add('in-bowl');
    FX.burst(at,{n:16,shape:'dot',colors:['#8FD8FF','#FFFFFF','#5BB8F5','#C6F0FF'],speed:230,size:6,life:.7,g:1100,up:190});
    FX.ring(at,{color:'#BDEBFF',r:lay.bowl.w*.36,w:7});
    sfx.note(Math.min(11,n-1));sfx.bubble();noise(.2,{type:'bandpass',from:1600,to:500,q:1.200,vol:.1});buzz(22);
    FX.text([at[0],at[1]-fishW*.4],n,{color:'#FFE27A',size:Math.max(38,lay.bowl.h*.3)});
    [bowlBack,bowlFront].forEach(e=>FX.squash(e,340));
    m.bowl.forEach(i=>{const f=fish[i];if(f!==o&&f.inner.animate&&!reduceMotion)f.inner.animate([{translate:'0 0'},{translate:'0 12%'},{translate:'0 -14%'},{translate:'0 0'}],{duration:360,easing:'ease-out'})});
    bowlBack.classList.remove('is-wave');void bowlBack.offsetWidth;bowlBack.classList.add('is-wave');
    say(feedCount(n));mark();tidy();paintRings();ruby.hop(8);
    FX.after(420,()=>{if(!finished&&!flying&&!fish.some(f=>f.held))ruby.set('ruby')});
    if(m.over&&!flying)celebrate();
  }
  function takeOne(o){
    if(!m.take(o.i)){hopIn(o);return}
    interacted=true;sfx.pop();buzz(15);FX.burst(client(o),{n:8,shape:'dot',colors:['#8FD8FF','#fff'],speed:140,size:4,g:900});
    settle(o,{ms:380,arc:46,ease:'inOut',then(){FX.squash(o.inner);sfx.snap()}});tidy();
  }
  // 現在不能拿出來：在碗裡開心跳一下
  function hopIn(o){sfx.drip();FX.burst(client(o),{n:6,shape:'dot',colors:['#8FD8FF','#fff'],speed:130,size:4,g:900});FX.pop(o.inner,1.2);settle(o)}
  const fish=Array.from({length:total},(_,i)=>{
    const o=feedToken(root,art('fish'),'fd-fish',{
      can:()=>!finished,
      lift(o){sfx.pop();buzz(10);ruby.look(...client(o),3);o.inner.style.animation='none'},
      move(o){ruby.look(...client(o),3);const near=nearBowl(o);if(near!==o.near){o.near=near;hot(near&&!inBowl(o));ruby.set(near?'ruby_eat':'ruby');if(near)sfx.click()}},
      drop(o){o.near=false;hot(false);if(finished){if(!inBowl(o))settle(o);return}if(inBowl(o))nearBowl(o)?settle(o):takeOne(o);else if(nearBowl(o))feedOne(o);else{ruby.set('ruby');sfx.slide();settle(o,{ms:340,then(){FX.squash(o.inner)}})}rest(o)},
      tap(o){if(!finished)inBowl(o)?takeOne(o):feedOne(o);rest(o)},
      back(o){o.near=false;hot(false);rest(o);if(finished&&inBowl(o))return;if(!finished)ruby.set('ruby');settle(o)}
    });
    o.i=i;o.tilt=(i*53%17-8)*.8;o.inner.style.setProperty('--dl',-(i*1.37%4)+'s');
    return o;
  });
  const rest=o=>{o.inner.style.animation=''};
  const paintRings=()=>{
    rings.innerHTML='';if(!guides||!lay)return;
    slots(needed).forEach((p,k)=>{
      const d=div('fd-ring'+(k<m.bowl.length?' on':'')),q=p.s*fishW*.92;feedRect(d,p.x-q/2,p.y-q*.4,q,q*.8);rings.append(d);
    });
  };

  /* ---------- 鈴鐺、露比、泡泡 ---------- */
  const confirm=()=>{
    if(finished||flying)return;
    interacted=true;
    if(auto){ask();ruby.hop();return}
    const miss=m.ring();
    if(!miss){celebrate();return}
    ruby.set('ruby_comfort');ruby.no();sfx.bonk();say(feedMiss(miss));
    if(miss>0)[...bubble.querySelectorAll('i')].slice(-miss).forEach((e,k)=>FX.after(k*110,()=>FX.pop(e,1.5,420)));
    else m.bowl.slice(miss).forEach((i,k)=>FX.after(k*120,()=>fish[i].inner.animate?.([{translate:'0 0'},{translate:'0 -46%'},{translate:'0 0'},{translate:'0 -24%'},{translate:'0 0'}],{duration:620,easing:'ease-out'})));
    FX.after(1300,()=>{if(!finished&&ruby.pose==='ruby_comfort')ruby.set('ruby')});
  };
  if(bell)feedTap(bell,()=>{if(finished)return;feedBell();buzz(25);FX.wobble(bell,14);FX.ring(bell,{color:'#FFD35C',r:lay.bell.s*.8});confirm()});
  feedTap(ruby.el,()=>{if(finished)return;FX.burst(ruby.face(),{n:5,shape:'heart',colors:['#FF7AA8','#FFB3CF'],speed:120,size:6});sfx.note(5);confirm()});
  feedTap(bubble,()=>{if(finished)return;interacted=true;sfx.bubble();FX.pop(bubble,1.06);ruby.hop();ask()});
  // 碗很大，點到碗裡的縫也算點到最近的魚
  feedTap(bowlBack,e=>{
    const b=root.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
    const o=m.bowl.map(i=>fish[i]).filter(f=>!f.held&&!f.stop).sort((p,q)=>Math.hypot(p.x-x,p.y-y)-Math.hypot(q.x-x,q.y-y))[0];
    if(o&&!finished&&!auto&&Math.hypot(o.x-x,o.y-y)<48){takeOne(o);return}
    splash(e);
  });
  const splash=e=>{sfx.drip();FX.ring([e.clientX,e.clientY],{color:'#BDEBFF',r:36,w:5});FX.burst([e.clientX,e.clientY],{n:6,shape:'dot',colors:['#8FD8FF','#fff','#C6F0FF'],speed:130,size:4,g:900})};
  // 亂點：窗戶會吹風、冰塊會亮、桌布會冒小星星
  root.addEventListener('pointerdown',e=>{
    if(e.target?.closest?.('.fd-fish,button'))return;
    const p=[e.clientX,e.clientY];
    if(e.target?.closest?.('.fd-window')){sfx.sparkle();win.classList.remove('is-wind');void win.offsetWidth;win.classList.add('is-wind');FX.burst(p,{n:6,colors:['#FFF3B0','#fff'],speed:110,size:5,g:80});ruby.look(...p,1);return}
    if(e.target?.closest?.('.fd-tray')){sfx.click();FX.burst(p,{n:6,shape:'rect',colors:['#fff','#CFEFFF','#A9DDF7'],speed:120,size:4,g:700});return}
    sfx.bubble();FX.burst(p,{n:5,shape:'heart',colors:['#FFB3CF','#fff','#FFD35C'],speed:100,size:5,g:120});ruby.look(...p,1);
  });

  /* ---------- 開動 ---------- */
  function celebrate(){
    if(finished||!alive())return;
    finished=true;hot(false);
    const list=m.bowl.map(i=>fish[i]),step=Math.max(95,Math.min(240,1150/list.length));
    root.classList.add('is-eat');bell?.classList.add('is-gone');sfx.ok();rings.innerHTML='';
    ruby.set('ruby_eat');
    FX.after(260,()=>{sfx.whoosh();say('好好吃！謝謝你！')});
    list.forEach((o,k)=>FX.after(480+k*step,()=>{
      const f=ruby.face(),b=root.getBoundingClientRect();
      o.el.classList.remove('in-bowl');ruby.set('ruby_eat');ruby.look(...client(o),.3);
      o.go(f.x-b.left,f.y-b.top,{s:o.s*.42,ms:250,arc:46,spin:-40,then(){
        o.el.classList.add('is-gone');
        sfx.note(Math.min(11,k+2));noise(.07,{type:'bandpass',from:1900,to:800,q:1.500,vol:.12});buzz(12);
        ruby.belly=.46*(k+1)/list.length;ruby.set(k%2?'ruby_eat':'ruby');ruby.hop(6);
        FX.burst(f,{n:6,shape:'dot',colors:['#FFD35C','#FFF3B0','#8FD8FF'],speed:150,size:4,g:500});
      }});
    }));
    FX.after(480+list.length*step+330,()=>{
      // 打嗝：圓圓的肚子彈一下，冒出愛心
      ruby.set('ruby_cheer');ruby.hop(20);buzz(40);
      fish.forEach((o,k)=>{if(!list.includes(o))FX.after(k*60,()=>FX.squash(o.inner,520))});
      tone(150,.2,'sawtooth',0,.05);tone(112,.3,'sine',.06,.22);noise(.26,{from:420,to:120,q:2,vol:.08});
      const f=ruby.face(),c=[f.x,f.y-ruby.R*.1];
      FX.burst(c,{n:20,shape:'heart',colors:['#FF7AA8','#FF5A5F','#FFB3CF','#FFD35C'],speed:270,size:11,life:1.200,g:-60,up:150});
      FX.ring(c,{color:'#FFB3CF',r:ruby.R*.6,w:10});sfx.chime(4);
      for(let k=0;k<3;k++)FX.after(k*130,()=>FX.fly(art('happy_heart'),c,[c[0]+(k-1)*ruby.R*.34,c[1]-ruby.R*(.2+.06*(k%2))],{size:ruby.R*.24,ms:640,arc:20,toScale:1.25}));
      FX.after(950,done);
    });
  }

  /* ---------- 版面 ---------- */
  function relayout(){
    const [W,H,top]=feedFull(stage,root);if(!W||!H)return;
    lay=feedLayout(W,H,top,total,!auto);fishW=lay.cell*.95;
    room.innerHTML=feedRoom(W,H,lay,t);table.innerHTML=feedTable(W,H,lay,t);
    const ww=lay.lw*.96,wh=Math.max(90,lay.table-top-16);feedRect(win,lay.lw*.02,top+2,ww,wh);win.innerHTML=feedWindow(ww,wh,t);
    feedRect(ruby.el,lay.ruby.x,lay.ruby.y,lay.ruby.R,lay.ruby.R);ruby.size(lay.ruby.R);
    const b=lay.bowl,[back,front]=feedBowl(b.w,b.h);
    feedRect(bowlBack,b.x,b.y,b.w,b.h);feedRect(bowlFront,b.x,b.y,b.w,b.h);bowlBack.innerHTML=back;bowlFront.innerHTML=front;
    feedRect(tray,lay.tray.x,lay.tray.y,lay.tray.w,lay.tray.h);tray.innerHTML=feedTray(lay.tray.w,lay.tray.h,t);
    if(bell){feedRect(bell,lay.bell.x,lay.bell.y,lay.bell.s,lay.bell.s);bell.style.fontSize=lay.bell.s*.9+'px'}
    const u=lay.bub,rows=Math.ceil(needed/bper),pad=20,num=Math.min(u.h*.36,u.w*.34,64),fw=Math.min((u.w-pad)/bper,(u.h-num-18)/rows/.76,u.w*.46);
    bubble.style.cssText+=`;--num:${num}px;--fw:${fw}px`;
    const bubW=Math.min(u.w,Math.max(fw*bper+pad,74)),bubH=num+fw*.76*rows+22;
    feedRect(bubble,u.x+(u.w-bubW)/2,u.y,bubW,bubH);
    fish.forEach(o=>{
      o.size(fishW,fishW*.74);
      if(finished)return;
      const k=m.bowl.indexOf(o.i),p=k<0?{...lay.home(o.i),s:1}:slots(m.bowl.length)[k];
      if(o.held)return;
      const was=o.stop;o.set(p.x,p.y,p.s,k<0?o.tilt:0);
      if(was){o.el.classList.remove('is-fly');if(k>=0&&flying){flying--;land(o,k+1)}}
      o.el.classList.toggle('in-bowl',k>=0);
    });
    paintRings();
  }
  stage.append(root);
  let first=true;
  FX.loop(dt=>{ruby.tick(dt)});
  FX.after(1000,()=>{if(!interacted&&!finished)ask()});
  idleHint(prefer=>{
    if(finished||!lay)return;
    const h=m.hint();if(!h)return;
    if(h.ring)return flying?undefined:{tap:bell};
    if(h.take!==undefined){const o=fish[h.take];return o.stop?undefined:{tap:o.el}}
    const o=fish.find(f=>f.el===prefer&&!inBowl(f))||fish[h.put];
    return o.stop||o.held?undefined:{from:o.el,to:pointTarget(()=>client(lay.water))};
  });
  return ()=>{
    relayout();
    if(!first||!lay)return;
    first=false;
    if(reduceMotion)return;
    // 開場：露比從桌子後面探出來、魚一條一條跳上盤子
    ruby.el.animate?.([{translate:'0 22%',scale:'1.05 .55'},{translate:'0 -5%',scale:'.97 1.04',offset:.7},{translate:'0 0',scale:'1 1'}],{duration:620,easing:'ease-out'});
    bubble.animate?.([{scale:.6,opacity:0,rotate:'-12deg'},{scale:1.03,offset:.7},{scale:1}],{duration:460,delay:380,easing:'ease-out',fill:'backwards'});
    fish.forEach((o,k)=>o.inner.animate?.([{translate:'0 -60%',scale:.2,opacity:0},{translate:'0 0',scale:'1.15 .8',opacity:1,offset:.6},{scale:'.94 1.1',offset:.8},{scale:1}],{duration:430,delay:150+k*45,easing:'ease-out',fill:'backwards'}));
  };
};
GAMES.feed.lines=[...FEED_MORE];
