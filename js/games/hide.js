// 找找看：花園、房間、海邊、雪地裡藏著小貓。找到了就跳出來轉圈圈，飛到上面的貓窩排排坐；空的會跑出小驚喜
/* ---------- 關卡和版面（純函式） ---------- */
function hideLevel(L){
  const kittens=L<4?2:L<6?3:L<8?4:L<10?5:6;
  return {spots:kittens*2,kittens,ears:L>=8,tails:L>=6};
}
// 每一排放幾個：遠的（上面）多一點比較小，近的少一點比較大
function hideRows(n,rows){
  const base=Math.floor(n/rows),extra=n-base*rows;
  return Array.from({length:rows},(_,i)=>base+(i<extra?1:0));
}
// 場地 W×H：每個躲藏處一個互不重疊的格子 {x,y,w,h}，圖的邊長 s、中心 cx、腳底 base。
// 越前面越大，前一排會稍微擋住後一排的腳，看起來有前後層次；第一排上面留一點給探出來的貓頭
function hideLayout(L,W,H){
  const {spots}=hideLevel(L),depth=(i,r)=>r>1?.86+.28*i/(r-1):1,step=.9,head=.2;let best=null;
  for(let r=1;r<=5&&r<=spots;r++){
    const counts=hideRows(spots,r),units=counts.reduce((a,_,i)=>a+depth(i,r)*(i?step:1+head),0),S=H/units,sizes=counts.map((c,i)=>Math.min(S*depth(i,r),W/c*.97));
    const area=sizes.reduce((a,v,i)=>a+v*v*counts[i],0)+Math.min(...sizes)**2*spots;
    if(!best||area>best.area*1.02)best={area,counts,r,sizes};
  }
  const {counts,sizes}=best,need=sizes.reduce((a,v,i)=>a+v*(i?step:1+head),0),spare=(H-need)/counts.length,cells=[],rows=[];
  let y=0,k=0;
  counts.forEach((c,i)=>{
    const s0=sizes[i],h=s0*(i?step:1+head)+spare,base=y+h;
    // 同一排寬度也有大有小
    const ws=Array.from({length:c},(_,j)=>c>1?1+((i+j)%2?-.06:.06):.8),all=c>1?ws.reduce((a,b)=>a+b,0):1;
    let x=c>1?0:W*.1;
    ws.forEach(w=>{
      const cw=W*w/all,s=Math.min(cw*.98,s0*(1+Math.min(.12,spare/s0))),up=((k*7+3)%5)/4*(i?.07*s0+spare*.35:spare*.5);
      cells.push({x,y,w:cw,h,row:i,s,cx:x+cw/2,base:base-up});
      x+=cw;k++;
    });
    rows.push({y,h,base});y+=h;
  });
  return {cells,rows};
}

/* ---------- 美術 ---------- */
// 躲藏物：x,y 貓頭露出來的位置（y 以上看得到）、w 貓的大小；side：從旁邊探頭；front：前面這一片蓋在貓前面；soft：會被風吹；k：大小；t,b 圖裡東西的上緣、下緣
const HIDE_COVERS={
  bush:{x:.5,y:.27,w:.46,soft:1,t:.13,b:.87},flower_pot:{x:.5,y:.5,w:.5,soft:1,k:.9},tree_trunk:{x:.5,y:.19,w:.5,t:.12,b:.88},barrel:{x:.5,y:.07,w:.54,k:.88},basket:{x:.5,y:.23,w:.48,k:.94,t:.15,b:.85},
  box:{x:.5,y:.46,w:.5,front:.4,t:.09,b:.9},slide:{x:.46,y:.22,w:.4,b:.98},umbrella:{side:1,x:.48,y:.42,w:.54,soft:.6,b:.95},mushroom:{x:.5,y:.14,w:.46,soft:.4,k:.94,b:.98},chain_a6:{x:.5,y:.08,w:.44,b:.97},
  sofa:{x:.36,y:.27,w:.42,t:.19,b:.81},curtain:{side:1,x:.6,y:.42,w:.56,soft:.8},room_plant:{x:.5,y:.36,w:.5,soft:1,b:.97},bookshelf:{x:.5,y:.12,w:.48,b:.95},teddy:{side:1,x:.52,y:.4,w:.5,k:.92},chain_d6:{x:.36,y:.16,w:.42,k:.96},party_gift:{x:.5,y:.16,w:.46,k:.84},castle:{x:.5,y:.22,w:.42},
  sea_chest:{x:.5,y:.1,w:.5,k:.9},sea_clam:{x:.5,y:.14,w:.5,k:.9},sandcastle:{x:.5,y:.3,w:.46,t:.06,b:.98},rock:{x:.46,y:.34,w:.5,t:.32,b:.98},tent:{side:1,x:.53,y:.42,w:.54,soft:.4,b:.98},
  pine:{side:1,x:.54,y:.44,w:.52,soft:.6,b:.98},snowman:{side:1,x:.52,y:.42,w:.54,b:.98},igloo:{x:.48,y:.3,w:.46,t:.26,b:.98},snowpile:{x:.5,y:.44,w:.5,t:.42,b:.98}
};
const HIDE_INK='stroke="#2F3A68" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
// 沒有圖的躲藏物用 SVG 畫
const HIDE_SVG={
  sandcastle:`<defs><linearGradient id="hdsa" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFE9BC"/><stop offset=".45" stop-color="#F6CF8E"/><stop offset="1" stop-color="#DDA65C"/></linearGradient></defs><path d="M40 60V30H46V23H54V30H60V60Z" fill="url(#hdsa)" ${HIDE_INK}/><path d="M50 23V5L68 10.500 50 17" fill="#FF8FB4" ${HIDE_INK}/><path d="M50 7L60 10 50 13Z" fill="#FFC4D8"/><path d="M27 96V58H33V52H41V58H46V52H54V58H59V52H67V58H73V96Z" fill="url(#hdsa)" ${HIDE_INK}/><path d="M5 96V52H11V44H19V52H25V44H33V96ZM67 96V44H75V52H81V44H89V52H95V96Z" fill="url(#hdsa)" ${HIDE_INK}/><g fill="#8A5A2E" stroke="#2F3A68" stroke-width="2.500"><path d="M15 70V64Q19 59 23 64V70ZM77 70V64Q81 59 85 64V70ZM46.500 46V41Q50 37 53.500 41V46Z"/><path d="M41 97V82Q41 73 50 73 59 73 59 82V97Z"/></g><path d="M2 97Q14 88 26 93 38 99 50 94 64 89 76 94 90 88 98 97Z" fill="#EFC27E" ${HIDE_INK}/><g fill="#C88F48" opacity=".7"><circle cx="12" cy="82" r="1.800"/><circle cx="27" cy="78" r="1.500"/><circle cx="73" cy="80" r="1.800"/><circle cx="88" cy="84" r="1.500"/><circle cx="35" cy="68" r="1.800"/><circle cx="64" cy="66" r="1.500"/><circle cx="49" cy="64" r="1.500"/></g><path d="M10 56V80M32 62V80M72 52V78M44 33V48" stroke="#FFF6DE" stroke-width="3" stroke-linecap="round" opacity=".9"/><path d="M62 88L64.500 92.500 69 92 66 96H58L55.500 92 60 92.500Z" fill="#FF9F8A" stroke="#2F3A68" stroke-width="2" stroke-linejoin="round"/>`,
  rock:`<defs><radialGradient id="hdrk" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#DAD6E8"/><stop offset=".55" stop-color="#B4AECB"/><stop offset="1" stop-color="#867EA8"/></radialGradient></defs><path d="M4 94C0 74 10 60 22 52 28 36 46 28 58 34 74 32 86 48 88 60 98 70 100 84 96 94 70 100 30 100 4 94Z" fill="url(#hdrk)" ${HIDE_INK}/><path d="M4 94C2 84 4 76 8 70 20 84 70 90 97 78 99 84 98 90 96 94 70 100 30 100 4 94Z" fill="#6F6894" opacity=".38"/><path d="M26 56Q33 43 50 41" fill="none" stroke="#F6F4FC" stroke-width="5.500" stroke-linecap="round"/><circle cx="58" cy="41.500" r="2.800" fill="#F6F4FC"/><path d="M62 52L69 60 64 67M34 66L40 73M20 74L25 79" fill="none" stroke="#6F6894" stroke-width="2.600" stroke-linecap="round"/><path d="M62 37.500Q58 46 66 49 72 48 74 54 80 54 81 60 87 62 85.500 54 81 41 72 35.500 62 37.500Z" fill="#8FD3A0" opacity=".9"/><circle cx="63" cy="54" r="2" fill="#8FD3A0"/><path d="M14 92L18 81 23 85 28 79 31 87 36 87 32 92Z" fill="#FF9FB7" ${HIDE_INK}/>`,
  tent:`<defs><linearGradient id="hdta" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB3CB"/><stop offset="1" stop-color="#F57FA6"/></linearGradient><linearGradient id="hdtb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF5"/><stop offset="1" stop-color="#F0DDBE"/></linearGradient></defs><path d="M50 10L96 94Q50 101 4 94Z" fill="url(#hdtb)" ${HIDE_INK}/><path d="M50 10L27 96.500Q14 96 4 94ZM50 10L96 94Q86 96 73 96.500Z" fill="url(#hdta)"/><path d="M50 10L96 94Q50 101 4 94Z" fill="none" ${HIDE_INK}/><path d="M50 46L66 97Q50 98.500 34 97Z" fill="#7A5283" ${HIDE_INK}/><path d="M50 60L58 96Q50 97 42 96Z" fill="#5D3C6B"/><path d="M50 46L34 97Q27 97 23 96 40 80 50 46Z" fill="#FFD6E2" ${HIDE_INK}/><path d="M50 10V1L64 5 50 9" fill="#FFD35C" ${HIDE_INK}/><path d="M42 30L24 64" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".75"/><path d="M4 94L0 97M96 94L100 97" ${HIDE_INK}/>`,
  pine:`<defs><linearGradient id="hdpa" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9BE3BC"/><stop offset=".45" stop-color="#6CC596"/><stop offset="1" stop-color="#46996E"/></linearGradient></defs><path d="M43 84H57V98H43Z" fill="#B27A4B" ${HIDE_INK}/><path d="M50 98V86" stroke="#8A5730" stroke-width="3"/><path d="M50 40L92 80Q94 86 86 86H14Q6 86 8 80Z" fill="url(#hdpa)" ${HIDE_INK}/><path d="M12 84Q50 74 88 84Q88 86 84 86H16Q12 86 12 84Z" fill="#2F7A55" opacity=".35"/><path d="M50 22L84 56Q86 62 78 62H22Q14 62 16 56Z" fill="url(#hdpa)" ${HIDE_INK}/><path d="M20 60Q50 52 80 60Q80 62 76 62H24Q20 62 20 60Z" fill="#2F7A55" opacity=".35"/><path d="M50 4L74 34Q76 40 68 40H32Q24 40 26 34Z" fill="url(#hdpa)" ${HIDE_INK}/><path d="M50 4L66 24Q60 31 55 25 50 32 45 25 40 31 34 24Z" fill="#fff" stroke="#2F3A68" stroke-width="2" stroke-linejoin="round"/><path d="M22 50L31 41Q36 52 42 46 49 55 56 46 63 53 69 41L78 50Q81 55 76 57 68 60 62 55 55 62 49 56 42 62 36 55 29 60 24 57 19 55 22 50Z" fill="#fff" opacity=".97"/><path d="M14 74L24 64Q30 75 38 68 45 78 53 69 60 78 68 68 74 75 77 65L86 74Q89 79 84 81 76 86 68 79 60 86 52 80 44 86 36 80 28 86 20 80 11 81 14 74Z" fill="#fff" opacity=".97"/><path d="M24 80Q38 77 46 81M30 57Q40 54 46 58" stroke="#CFE2F7" stroke-width="2.500" fill="none" stroke-linecap="round"/><g stroke="#2F3A68" stroke-width="1.800"><circle cx="40" cy="36" r="3.600" fill="#FF8FB4"/><circle cx="62" cy="59" r="3.600" fill="#FFD35C"/><circle cx="30" cy="83" r="3.600" fill="#7CC4F7"/><circle cx="70" cy="83.500" r="3.600" fill="#FF8FB4"/></g>`,
  snowman:`<defs><radialGradient id="hdsm" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#F6FAFF"/><stop offset="1" stop-color="#BCD5F2"/></radialGradient></defs><path d="M24 64L8 52M8 52L4 55M8 52L9 46M76 64L92 54M92 54L96 58M92 54L92 48" fill="none" stroke="#2F3A68" stroke-width="6.500" stroke-linecap="round"/><path d="M24 64L8 52M8 52L4 55M8 52L9 46M76 64L92 54M92 54L96 58M92 54L92 48" fill="none" stroke="#B27A4B" stroke-width="2.600" stroke-linecap="round"/><circle cx="50" cy="71" r="27" fill="url(#hdsm)" ${HIDE_INK}/><circle cx="50" cy="34" r="19" fill="url(#hdsm)" ${HIDE_INK}/><path d="M30 18Q50 23 70 18V22Q50 28 30 22ZM37 20V4Q50 0 63 4V20Q50 23 37 20Z" fill="#7C8BE0" ${HIDE_INK}/><path d="M37 13Q50 17 63 13V19Q50 23 37 19Z" fill="#FFD35C" stroke="#2F3A68" stroke-width="2"/><path d="M41 5V12" stroke="#B7C1FA" stroke-width="3" stroke-linecap="round"/><path d="M32 46Q50 56 68 46L70 53Q50 63 30 53Z" fill="#FF8FB4" ${HIDE_INK}/><path d="M61 55L70 74 61 76 55 57Z" fill="#FF8FB4" ${HIDE_INK}/><path d="M60 71L68 69" stroke="#fff" stroke-width="3"/><circle cx="43" cy="32" r="3" fill="#2F3A68"/><circle cx="57" cy="32" r="3" fill="#2F3A68"/><circle cx="44" cy="31" r="1" fill="#fff"/><circle cx="58" cy="31" r="1" fill="#fff"/><ellipse cx="37" cy="39" rx="3.500" ry="2.200" fill="#FF8FA8" opacity=".7"/><ellipse cx="63" cy="39" rx="3.500" ry="2.200" fill="#FF8FA8" opacity=".7"/><path d="M49 35L63 38.500 49 41Z" fill="#FF9F45" ${HIDE_INK}/><circle cx="48" cy="69" r="3" fill="#FF8FB4" stroke="#2F3A68" stroke-width="1.800"/><circle cx="48" cy="82" r="3" fill="#FF8FB4" stroke="#2F3A68" stroke-width="1.800"/>`,
  igloo:`<defs><radialGradient id="hdig" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#E3F0FF"/><stop offset="1" stop-color="#A9C8EA"/></radialGradient></defs><path d="M4 94C4 52 24 26 50 26 76 26 96 52 96 94Q50 100 4 94Z" fill="url(#hdig)"/><path d="M7 74Q50 80 93 74M14 54Q50 60 86 54M26 38Q50 42 74 38M28 77V96M72 77V96M20 56L17 75M50 58V77M80 56L83 75M36 41L34 57M64 41L66 57" fill="none" stroke="#8FB4DE" stroke-width="2.600" stroke-linecap="round"/><path d="M4 94C4 52 24 26 50 26 76 26 96 52 96 94Q50 100 4 94Z" fill="none" ${HIDE_INK}/><path d="M30 97V80C30 66 38 58 50 58 62 58 70 66 70 80V97Z" fill="#F3F9FF" ${HIDE_INK}/><path d="M38 97V82C38 72 43 67 50 67 57 67 62 72 62 82V97Z" fill="#5F78B8" ${HIDE_INK}/><path d="M43 97V86Q43 76 50 75V97Z" fill="#4A609C"/><path d="M13 62Q19 43 34 34" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M28 34Q38 24 50 24 62 24 72 34 66 33 62 37 57 31 51 37 45 31 40 38 34 32 28 34Z" fill="#fff" stroke="#2F3A68" stroke-width="2.400" stroke-linejoin="round"/>`,
  snowpile:`<defs><radialGradient id="hdsp" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#F4F9FF"/><stop offset="1" stop-color="#B4CFF0"/></radialGradient></defs><path d="M2 94C0 78 12 70 20 70 22 52 38 42 52 44 66 40 80 52 82 66 94 66 100 82 98 94 70 100 30 100 2 94Z" fill="url(#hdsp)" ${HIDE_INK}/><path d="M2 94C1 88 3 82 6 78 24 92 74 94 95 78 98 83 99 89 98 94 70 100 30 100 2 94Z" fill="#9DBEE8" opacity=".5"/><path d="M27 66Q33 53 48 52" fill="none" stroke="#fff" stroke-width="5.500" stroke-linecap="round"/><path d="M20 70Q30 70 34 78M82 66Q72 68 68 76" fill="none" stroke="#B4CFF0" stroke-width="3" stroke-linecap="round"/><g fill="#fff" stroke="#8FB4DE" stroke-width="1.400" stroke-linejoin="round"><path transform="translate(62 60) scale(.8)" d="M0 -8L2 -2 8 0 2 2 0 8-2 2-8 0-2 -2Z"/><path transform="translate(44 72) scale(.6)" d="M0 -8L2 -2 8 0 2 2 0 8-2 2-8 0-2 -2Z"/></g>`
};
const HIDE_SCENES={
  garden:{covers:['bush','flower_pot','tree_trunk','barrel','basket','mushroom','slide','chain_a6','umbrella','box'],gifts:['butterfly','ladybug','bee','chick','hatchingchick'],props:['flower_tulip','flower_daisy','flower_rose','sunflower'],bits:['#8FD68A','#C9EFA0','#FFB7D1']},
  room:{covers:['sofa','curtain','box','room_plant','bookshelf','teddy','basket','party_gift','castle','chain_d6'],gifts:['balloon','butterfly','music','heart','star'],props:['room_ball','chain_d1','soccer','chain_d2'],bits:['#FFB7D1','#FFE38A','#C9B5FF']},
  beach:{covers:['umbrella','sea_chest','sandcastle','rock','tent','sea_clam','barrel','basket','box'],gifts:['sea_crab','sea_bubble','fish','butterfly','sea_bubble'],props:['sea_starfish','watermelon','soccer','icecream'],bits:['#F6CF8E','#FFEBC6','#9FE0F5']},
  snow:{covers:['pine','snowman','igloo','snowpile','barrel','tree_trunk','party_gift','box'],gifts:['hatchingchick','star','heart','glowingstar','candy'],props:['chain_d2','lollipop','chain_d1','candy'],bits:['#FFFFFF','#D6EAFF','#BFD9FF']}
};
const HIDE_FLY={garden:['butterfly','bee'],room:['balloon'],beach:['balloon','butterfly'],snow:['glowingstar']};
const HIDE_COLORS=['white','gray','black','calico','orange'];
const HIDE_LIDS={white:'#F4F2F6',gray:'#C9CAD6',black:'#2A2A30',calico:'#F7F2F0',orange:'#F5B25C'};
// 一張圖或 SVG
const hidePic=id=>HIDE_SVG[id]?`<svg viewBox="0 0 100 100" aria-hidden="true">${HIDE_SVG[id]}</svg>`:art(id);
// 躲著的小貓：整隻貓被躲藏物擋住，會眨眼、耳朵會動
function hideCat(color){
  const pic=art('kitten_full_'+color);
  return `${pic}<div class="hd-ear">${pic}</div><div class="hd-ear hd-ear2">${pic}</div><svg class="hd-lids" viewBox="0 0 100 100" aria-hidden="true"><g fill="${HIDE_LIDS[color]}"><ellipse cx="30.300" cy="37.500" rx="8.800" ry="8.400"/><ellipse cx="61.200" cy="37.500" rx="8.800" ry="8.400"/></g><g fill="none" stroke="${color==='black'?'#8790C8':'#2F3A68'}" stroke-width="2.200" stroke-linecap="round"><path d="M23 38Q30 43 37.500 38"/><path d="M54 38Q61 43 68.500 38"/></g></svg>`;
}
// 整片背景：畫在和遊戲區一樣大的 SVG（天空、牆壁在 CSS）。hz 地平線，bases 每一排的腳底，side 貓窩兩邊空多少
function hideScene(kind,W,H,hz,bases,side=W*.3){
  const hill=(y,a,b,c,fill)=>`<path d="M0 ${y+a}Q${W*.25} ${y+b} ${W*.5} ${y+c}T${W} ${y+a*.6}V${H}H0Z" fill="${fill}"/>`;
  const rnd=i=>{const v=Math.sin(i*127.1+W*.013)*43758.5;return v-Math.floor(v)};
  const each=(n,fn)=>Array.from({length:n},(_,i)=>fn(i,rnd(i+1),rnd(i+41),rnd(i+83))).join('');
  const ground=(fills)=>bases.slice(0,-1).map((b,i)=>hill(b+6,4,i%2?-12:14,i%2?10:-8,fills[i%fills.length])).join('');
  if(kind==='room'){
    const fl=hz,plank=44;let floor='';
    for(let x=-W;x<W*2;x+=plank)floor+=`M${W/2+(x-W/2)*.7} ${fl}L${W/2+(x-W/2)*1.5} ${H}`;
    const ww=Math.min(W*.26,130),wh=Math.max(46,Math.min(fl*.5,ww*1.1)),wy=Math.max(8,fl-wh-26);
    const frame=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${c}" stroke="#2F3A68" stroke-width="3.500"/><rect x="${x+7}" y="${y+7}" width="${w-14}" height="${h-14}" rx="4" fill="#fff" opacity=".75"/>`;
    const flags=(x0,x1,y,dip)=>{let a=`<path d="M${x0} ${y}Q${(x0+x1)/2} ${y+dip*2} ${x1} ${y}" fill="none" stroke="#2F3A68" stroke-width="3"/>`;const n=Math.max(2,Math.round(Math.abs(x1-x0)/30));for(let i=0;i<n;i++){const t=(i+.5)/n,x=x0+(x1-x0)*t,yy=y+dip*4*t*(1-t);a+=`<path d="M${x-10} ${yy}H${x+10}L${x} ${yy+20}Z" fill="${['#FFB7D1','#FFE38A','#AEDFFF','#C4EDB4','#CBC2FF'][i%5]}" stroke="#2F3A68" stroke-width="2.600" stroke-linejoin="round"/>`}return a};
    return `${side>70?flags(-4,Math.min(side,W*.36),2,14)+flags(W-Math.min(side,W*.36),W+4,2,14):''}<rect x="0" y="${fl-16}" width="${W}" height="${H}" fill="#EFC79B"/><path d="${floor}" stroke="#C9925F" stroke-width="3" opacity=".55" fill="none"/><path d="M0 ${fl+(H-fl)*.3}H${W}M0 ${fl+(H-fl)*.66}H${W}" stroke="#C9925F" stroke-width="2.500" opacity=".28"/><rect x="-4" y="${fl-18}" width="${W+8}" height="16" fill="#FFFDF7" stroke="#2F3A68" stroke-width="3.500"/>
      <ellipse cx="${W/2}" cy="${fl+(H-fl)*.56}" rx="${W*.47}" ry="${(H-fl)*.3}" fill="#FFC4DC" stroke="#fff" stroke-width="7" opacity=".85"/><ellipse cx="${W/2}" cy="${fl+(H-fl)*.56}" rx="${W*.33}" ry="${(H-fl)*.2}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="3 14" stroke-linecap="round" opacity=".9"/>
      ${wh>50?`<g transform="translate(${W*.06} ${wy})"><rect width="${ww}" height="${wh}" rx="12" fill="#BFE6FF" stroke="#2F3A68" stroke-width="4"/><path transform="translate(${ww*.2} ${wh*.2}) scale(${ww/170})" d="M20 40C6 40 4 24 18 22 18 8 38 4 44 16 54 8 70 16 66 28 78 28 78 40 66 40Z" fill="#fff" opacity=".92"/><path d="M2 ${wh*.8}Q${ww*.4} ${wh*.56} ${ww-2} ${wh*.76}V${wh-12}Q${ww-2} ${wh-2} ${ww-12} ${wh-2}H12Q2 ${wh-2} 2 ${wh-12}Z" fill="#BDE8AE"/><path d="M${ww/2} 2V${wh-2}M2 ${wh/2}H${ww-2}" stroke="#FFFDF7" stroke-width="6"/><rect width="${ww}" height="${wh}" rx="12" fill="none" stroke="#2F3A68" stroke-width="4"/></g>${frame(W*.8,wy+4,Math.min(56,W*.14),Math.min(50,wh*.8),'#FFD98E')}`:''}`;
  }
  if(kind==='beach'){
    return `${hill(hz,6,-8,8,'#FBE3B4')}${ground(['#F8D9A0','#F5CF90'])}
      ${each(16,(i,a,b,c)=>{const x=a*W,y=hz+20+b*(H-hz-30);return i%4===0?`<path transform="translate(${x} ${y}) scale(${.5+c*.3}) rotate(${c*60})" d="M0 -14L4 -4 14 -4 6 3 9 13 0 7-9 13-6 3-14 -4-4 -4Z" fill="#FF9F8A" stroke="#2F3A68" stroke-width="2.500" stroke-linejoin="round" opacity=".9"/>`:i%4===1?`<path transform="translate(${x} ${y}) scale(${.6+c*.3})" d="M-10 6Q-12 -8 0 -10 12 -8 10 6Q0 12 -10 6ZM-4 -8L-3 8M4 -8L3 8" fill="#FFD6E2" stroke="#2F3A68" stroke-width="2.400" stroke-linejoin="round"/>`:`<ellipse cx="${x}" cy="${y}" rx="${4+c*8}" ry="2.500" fill="#E0AC62" opacity=".4"/>`})}`;
  }
  if(kind==='snow'){
    const peak=(x,y,w,c)=>`<path d="M${x-w} ${hz+20}L${x} ${y}L${x+w} ${hz+20}Z" fill="${c}"/><path d="M${x} ${y}L${x+w*.34} ${y+(hz+20-y)*.34}Q${x+w*.16} ${y+(hz-y)*.3} ${x+w*.06} ${y+(hz-y)*.42} ${x-w*.08} ${y+(hz-y)*.28} ${x-w*.32} ${y+(hz+20-y)*.32}Z" fill="#fff"/>`;
    return `${peak(W*.22,hz*.34,W*.34,'#A9BDEB')}${peak(W*.74,hz*.22,W*.42,'#B9CBF2')}${peak(W*.5,hz*.5,W*.3,'#C7D6F7')}
      ${each(7,(i,a,b)=>`<g transform="translate(${(i+.3+a*.5)*W/7} ${hz+4}) scale(${.5+b*.35})"><path d="M0 -50L18 -22H10L24 0H-24L-10 -22H-18Z" fill="#8FC7B4"/><path d="M0 -50L9 -36Q4 -30 0 -36-4 -30-9 -36Z" fill="#fff"/></g>`)}
      ${hill(hz,4,-14,8,'#F3F9FF')}${ground(['#E4F0FF','#F3F9FF'])}
      ${each(14,(i,a,b,c)=>`<path transform="translate(${a*W} ${hz+24+b*(H-hz-34)}) scale(${.6+c*.5})" d="M-16 0Q-8 -7 0 -3 8 -8 16 0" fill="none" stroke="#BCD5F2" stroke-width="3.500" stroke-linecap="round"/>`)}`;
  }
  // 花園
  let fence='';const step=30;
  for(let x=-6;x<W+step;x+=step)fence+=`<path d="M${x} ${hz+8}V${hz-30}L${x+9} ${hz-40}L${x+18} ${hz-30}V${hz+8}Z" fill="#FFFDF7" stroke="#2F3A68" stroke-width="3" stroke-linejoin="round"/>`;
  const flower=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0V14" stroke="#5DB56B" stroke-width="3.500" stroke-linecap="round"/><g fill="${c}" stroke="#2F3A68" stroke-width="1.800"><circle cx="0" cy="-6" r="4.500"/><circle cx="6" cy="-1" r="4.500"/><circle cx="4" cy="6" r="4.500"/><circle cx="-4" cy="6" r="4.500"/><circle cx="-6" cy="-1" r="4.500"/></g><circle r="4" fill="#FFD35C" stroke="#2F3A68" stroke-width="1.800"/></g>`;
  return `${hill(hz-40,10,-34,20,'#CDEFC0')}${hill(hz-16,0,-30,10,'#BDE8AE')}${fence}<path d="M0 ${hz-22}H${W}M0 ${hz-8}H${W}" stroke="#2F3A68" stroke-width="9"/><path d="M0 ${hz-22}H${W}M0 ${hz-8}H${W}" stroke="#FFFDF7" stroke-width="4"/>
    ${hill(hz+4,4,-10,8,'#A9DF98')}${ground(['#B7E6A4','#A3DA92'])}
    ${each(20,(i,a,b,c)=>{const x=a*W,y=hz+24+b*(H-hz-44);return i%2?flower(x,y,.7+c*.4,['#FFB7D1','#FFFFFF','#C9B5FF','#FFD98E'][i%4]):`<path transform="translate(${x} ${y}) scale(${.8+c*.5})" d="M-9 4Q-9 -5 -5 -9M0 4V-12M9 4Q9 -5 5 -9" fill="none" stroke="#6CBF66" stroke-width="3.500" stroke-linecap="round"/>`})}`;
}

// 最前面一條：草、沙、雪堆、地毯邊，讓畫面有近景
function hideFore(kind,W,h){
  const rnd=i=>{const v=Math.sin(i*91.7+W*.02)*43758.5;return v-Math.floor(v)},n=Math.ceil(W/15);
  const mound=(a,c,line,seed)=>{let d=`M0 ${h}V${a}`;const m=Math.max(3,Math.round(W/120)),w=W/m;for(let i=0;i<m;i++)d+=`Q${(i+.5)*w} ${a-12+rnd(i+seed)*14} ${(i+1)*w} ${a+rnd(i+seed+9)*5}`;return `<path d="${d}V${h}Z" fill="${c}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>`};
  if(kind==='garden'){
    const layer=['','',''];let b='';
    for(let i=-1;i<=n;i++){const x=i*15+rnd(i+2)*8,t=h-12-rnd(i+50)*(h-18);layer[(i+3)%3]+=`<path d="M${x} ${h}Q${x+2} ${t+8} ${x+rnd(i+3)*14-5} ${t}Q${x+11} ${t+10} ${x+12} ${h}Z" fill="${i%2?'#6CBF66':'#86CF78'}"/>`;b+=`M${x-6} ${h}Q${x-1} ${h-13} ${x+6} ${h}`}
    return [...layer.map((d,i)=>[d,i*1.1]),[`<path d="${b}" fill="#5BAF5C"/>`,-1]].map(([d,v])=>`<div class="${v<0?'':'hd-sway'}" style="--dl:${-v}s"><svg width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" aria-hidden="true">${d}</svg></div>`).join('');
  }
  const svg=d=>`<svg width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" aria-hidden="true">${d}</svg>`;
  if(kind==='beach')return svg(mound(h-15,'#F3CB8A','#E3B36A',3)+Array.from({length:5},(_,i)=>`<path transform="translate(${(i+.2+rnd(i+20)*.6)*W/5} ${h-7-rnd(i+30)*6}) scale(${.7+rnd(i+40)*.4}) rotate(${rnd(i+60)*40-20})" d="M-10 6Q-12 -8 0 -10 12 -8 10 6Q0 12 -10 6ZM-4 -8L-3 8M4 -8L3 8" fill="${i%2?'#FFD6E2':'#FFF6E6'}" stroke="#2F3A68" stroke-width="2.600" stroke-linejoin="round"/>`).join(''));
  if(kind==='snow')return svg(mound(h-16,'#FFFFFF','#CFE2F7',5)+Array.from({length:8},(_,i)=>`<path transform="translate(${(i+rnd(i+20))*W/8} ${h-6-rnd(i+30)*7}) scale(${.5+rnd(i+4)*.5})" d="M0 -7L1.800 -1.800 7 0 1.800 1.800 0 7-1.800 1.800-7 0-1.800 -1.800Z" fill="#BCD5F2"/>`).join(''));
  let t='';for(let x=4;x<W;x+=11)t+=`M${x} ${h-6}V${h-1}`;
  return svg(`<path d="${t}" stroke="#FFF3F8" stroke-width="5" stroke-linecap="round"/><rect x="-6" y="${h-19}" width="${W+12}" height="13" fill="#FF9CC0" stroke="#2F3A68" stroke-width="3"/><path d="M0 ${h-12.5}H${W}" stroke="#fff" stroke-width="4" stroke-dasharray="2 14" stroke-linecap="round"/>`);
}
// 最後面會動的：太陽、雲、海浪、帆船（各自一層，手機才不會整片重畫）
function hideAmb(kind,W,H,hz,nh){
  const cloud=(x,y,s)=>`<svg class="hd-cloud" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${78*s}px;height:${44*s}px;--dl:${-(x%9).toFixed(1)}s" viewBox="0 0 78 44" aria-hidden="true"><path d="M20 40C6 40 4 24 18 22 18 8 38 4 44 16 54 8 70 16 66 28 78 28 78 40 66 40Z" fill="#fff" opacity=".92"/></svg>`;
  const sun=(x,y)=>`<svg class="hd-sun" style="left:${(x-31).toFixed(1)}px;top:${(y-31).toFixed(1)}px" viewBox="0 0 62 62" aria-hidden="true"><circle cx="31" cy="31" r="30" fill="#FFF3B0" opacity=".75"/><circle cx="31" cy="31" r="21" fill="#FFE27A" stroke="#2F3A68" stroke-width="3"/></svg>`;
  if(kind==='garden')return sun(W-36,nh+38+Math.max(0,(hz-nh-90)*.3))+cloud(W*.05,hz*.14,.85)+cloud(W*.46,hz*.34,.66);
  if(kind!=='beach')return '';
  const sea=hz-Math.min(64,hz*.42),wave=(y,c,i)=>`<div class="hd-wave" style="top:${(y-8).toFixed(1)}px;height:${(hz+30-y+8).toFixed(1)}px;--c:${c};--dl:${-i*1.1}s"></div>`;
  return sun(W-36,nh+36+Math.max(0,(sea-nh-74)*.4))+cloud(W*.06,sea*.16,.8)+cloud(W*.5,sea*.42,.62)
    +`<div class="hd-sea" style="top:${sea.toFixed(1)}px;height:${(hz-sea+30).toFixed(1)}px"></div><svg class="hd-boat" style="left:${(W*.24).toFixed(1)}px;top:${(sea-34).toFixed(1)}px" viewBox="-26 -38 56 50" aria-hidden="true"><path d="M0 -4V-34L20 -8Z" fill="#fff" stroke="#2F3A68" stroke-width="3" stroke-linejoin="round"/><path d="M-4 -8L-18 -8 -4 -28Z" fill="#FF9AB9" stroke="#2F3A68" stroke-width="3" stroke-linejoin="round"/><path d="M-24 -4H26L18 8H-16Z" fill="#FFD98E" stroke="#2F3A68" stroke-width="3" stroke-linejoin="round"/></svg>${wave(sea+14,'#A5E4F3',0)}${wave(sea+30,'#C9F1F7',1)}${wave(hz-12,'#FFFFFF',2)}`;
}
// 最前面飄的：雪、花瓣
function hideFall(kind,W){
  const n=kind==='snow'?14:kind==='garden'?6:0;
  return Array.from({length:n},(_,i)=>{const a=i*.618%1,b=i*.37%1,d=kind==='snow'?5+b*7:12;return `<div class="hd-flake${kind==='snow'?'':' hd-petal'}" style="left:${(4+a*(W-28)).toFixed(0)}px;width:${d.toFixed(1)}px;height:${d.toFixed(1)}px;--dl:${(-b*11).toFixed(2)}s;--dr:${(7+a*5).toFixed(2)}s;--c:${kind==='snow'?'#FFFFFF':i%2?'#FFB7D1':'#9ADB8D'}"></div>`}).join('');
}

let hideLast='';
GAMES.hide=function(stage,L,done){
  const level=hideLevel(L),g=gen,kind=shuffle(Object.keys(HIDE_SCENES)).find(k=>k!==hideLast),set=HIDE_SCENES[kind];
  hideLast=kind;
  const root=div('g-hide'),sky=div('hd-sky hd-'+kind),scene=div('hd-scene'),nest=div('hd-nest'),field=div('hd-field'),props=div('hd-props'),fore=div('hd-fore'),amb=div('hd-amb'),rain=div('hd-rain');
  nest.setAttribute('role','img');nest.style.setProperty('--n',level.kittens);
  root.append(sky,amb,scene,props,field,rain,fore,nest);
  let types=shuffle(set.covers);while(types.length<level.spots)types=types.concat(shuffle(set.covers));
  const occupied=new Set(pick(Array.from({length:level.spots},(_,i)=>i),level.kittens));
  const coats=[...shuffle(HIDE_COLORS),...shuffle(HIDE_COLORS)],tailCoats=shuffle(['gray','black','orange']);
  const spots=[],beds=[];
  let found=0,finished=false,voice=0,kittenIndex=0,lay=null;
  const valid=()=>g===gen&&root.isConnected;
  const count=()=>nest.setAttribute('aria-label',`找到${found}隻，共${level.kittens}隻小貓`);
  // 散落的花、玩具：點了會彈一下
  const toys=Array.from({length:level.spots+4},(_,i)=>{
    const el=div('hd-prop');el.innerHTML=art(set.props[(i*3+(i>>2))%set.props.length]);el.style.setProperty('--wd',-(i*.37)+'s');props.append(el);
    el.addEventListener('pointerdown',e=>{e.stopPropagation();if(!valid())return;sfx.note(i%8,.12);buzz(10);FX.squash(el,380);FX.burst(el,{n:5,shape:'dot',colors:set.bits,speed:110,size:5,up:60,life:.5})});
    return el;
  });
  // 在天空飛的：點了會轉圈
  const flyers=HIDE_FLY[kind].map((id,i)=>{
    const el=div('hd-flyer');el.innerHTML=`<div class="hd-flap">${art(id)}</div>`;el.style.setProperty('--wd',-(i*4.3+Math.random()*3)+'s');props.append(el);
    el.addEventListener('pointerdown',e=>{e.stopPropagation();if(!valid())return;sfx.sparkle();buzz(10);FX.burst(el,{n:8,shape:'star',speed:150,size:6,up:40,life:.6});if(!reduceMotion&&el.animate)el.animate([{rotate:'0deg',scale:1},{rotate:'360deg',scale:1.35,offset:.6},{rotate:'360deg',scale:1}],{duration:620,easing:'ease-out'})});
    return el;
  });
  // 上面一排貓窩
  for(let i=0;i<level.kittens;i++){
    const bed=div('hd-bed');
    bed.innerHTML=`<div class="hd-back">${art('cat_bed')}</div><div class="hd-seat">${art('kitten_peek_head_white')}</div><div class="hd-rim">${art('cat_bed')}</div>`;
    bed.style.setProperty('--wd',-i*.3+'s');nest.append(bed);beds.push({el:bed,seat:bed.querySelector('.hd-seat')});
  }
  for(let i=0;i<level.spots;i++){
    const hasKitten=occupied.has(i),tail=hasKitten&&level.tails&&kittenIndex%2===0,color=!hasKitten?'':tail?tailCoats[(kittenIndex>>1)%3]:coats[kittenIndex];
    if(hasKitten)kittenIndex++;
    const type=types[i],c=HIDE_COVERS[type],button=document.createElement('button');
    button.type='button';button.className='hd-spot';button.setAttribute('aria-label','找找看');
    const show=level.ears?.27:.5,left=c.side?c.x-(level.ears?.07:0):c.x-c.w/2,top=c.side?c.y:c.y-show*c.w;
    const pos=`left:${(left*100).toFixed(1)}%;top:${(top*100).toFixed(1)}%;width:${c.w*100}%;height:${c.w*100}%;--bl:${(-Math.random()*5).toFixed(2)}s`;
    const peek=!hasKitten?'':tail?`<div class="hd-tail">${art('kitten_tail_'+color)}</div>`:`<div class="hd-peek${c.side?' hd-side':''}" style="${pos}"><div class="hd-cat">${hideCat(color)}</div></div>`;
    const front=c.front&&!tail&&hasKitten?`<div class="hd-front" style="clip-path:inset(${c.front*100}% -10% -10% -10%)">${hidePic(type)}</div>`:'';
    button.innerHTML=`<div class="hd-art"><div class="hd-shade"></div>${c.front&&!tail?'':peek}<div class="hd-cover"><div class="hd-wind">${hidePic(type)}</div></div>${c.front&&!tail?peek:''}${front}</div>`;
    field.append(button);
    const spot={button,art:button.firstElementChild,cover:c,hasKitten,color,type,tail,side:tail||hasKitten&&c.side,found:false,gift:0};spots.push(spot);
    // 一碰就有反應；小孩按著滑一下也算。click 留給鍵盤，剛碰過的不要算兩次
    let touched=0;
    button.addEventListener('pointerdown',()=>{touched=Date.now();tap(spot)});
    button.addEventListener('click',()=>{if(Date.now()-touched>800)tap(spot)});
  }
  /* ---------- 點 ---------- */
  function tap(s){
    if(!valid())return;
    if(finished||!s.hasKitten||s.found){surprise(s);return}
    s.found=true;found++;
    const v=++voice,n=found,{color}=s,bed=beds[n-1];
    s.button.classList.add('is-found');s.button.setAttribute('aria-label','找到了！');
    count();sfx.ok();sfx.note(Math.min(11,n*2),.2);buzz(25);say('找到了！');
    FX.ring(s.art,{color:'#FFE38A',r:s.art.clientWidth*.7,w:10});
    FX.burst(s.art,{n:16,shape:'star',speed:300,size:8,up:140});
    FX.burst(s.art,{n:8,shape:'dot',colors:set.bits,speed:200,size:7,up:120});
    open(s);
    leap(s,color,bed);
    FX.after(850,()=>{if(v===voice&&valid())say(n===2?'二':NUMS[n-1])});
    if(found===level.kittens){finished=true;FX.after(1750,party)}
  }
  // 躲藏物跳起來歪一邊
  function open(s){
    if(reduceMotion||!s.art.animate)return;
    s.art.querySelector('.hd-cover')?.animate([{rotate:'0deg',translate:'0 0'},{rotate:'-16deg',translate:'-6% -16%',offset:.3},{rotate:'9deg',translate:'3% 0',offset:.65},{rotate:'0deg',translate:'0 0'}],{duration:560,easing:'ease-out'});
  }
  // 小貓跳出來、轉一圈，再飛到貓窩
  function leap(s,color,bed){
    const r=s.art.getBoundingClientRect(),o=root.getBoundingClientRect(),size=r.width*.82,el=div('hd-leap');
    el.innerHTML=art('kitten_full_'+color);
    const x=r.left-o.left+(r.width-size)/2,y=Math.max(4,r.top-o.top+r.height*.16-size*.2);
    el.style.cssText=`left:${x}px;top:${y}px;width:${size}px;height:${size}px;font-size:${size*.8}px`;
    root.append(el);sfx.whoosh();
    if(!reduceMotion&&el.animate)el.animate([{translate:'0 30%',scale:'.4 .4',rotate:'0deg'},{translate:'0 -34%',scale:'.96 1.1',rotate:'200deg',offset:.42},{translate:'0 0',scale:'1.16 .82',rotate:'360deg',offset:.72},{translate:'0 -8%',scale:'.95 1.06',rotate:'360deg',offset:.86},{translate:'0 0',scale:'1 1',rotate:'360deg'}],{duration:620,easing:'ease-out',fill:'both'});
    FX.after(360,()=>{sfx.sparkle();FX.burst(el,{n:7,shape:'heart',colors:['#FF8FB8','#FFD0E1','#FFFFFF'],speed:150,size:7,g:-60,life:.9})});
    FX.after(700,()=>{
      const from=FX.center(el),to=FX.center(bed.seat);el.remove();sfx.whoosh();
      FX.fly(art('kitten_full_'+color),from,to,{size,ms:430,arc:40,spin:360,toScale:Math.max(.2,to.w/size),then:()=>{if(valid())sit(bed,color)}});
    });
  }
  function sit(bed,color){
    bed.seat.innerHTML=art('kitten_full_'+color);bed.el.classList.add('filled');
    FX.squash(bed.el,420);sfx.thud();sfx.note(Math.min(11,2+found*2),.22);buzz(15);
    FX.ring(bed.el,{color:'#FFB7D1',r:bed.el.clientWidth*.7,w:7});FX.burst(bed.el,{n:8,shape:'heart',colors:['#FF8FB8','#FFD0E1','#FFFFFF'],speed:140,size:6,g:-40,life:.8});
  }
  // 空的（或已經找到的）：搖一搖，跑出蝴蝶、小鳥、泡泡…
  function surprise(s){
    const c=FX.center(s.art),id=set.gifts[(s.gift+++spots.indexOf(s))%set.gifts.length],W=root.clientWidth,left=c.x<innerWidth/2;
    open(s);sfx.bubble();tone(400+s.gift%5*60,.12,'sine',0,.06);buzz(12);
    FX.burst(s.art,{n:8,shape:'dot',colors:set.bits,speed:170,size:6,up:110});
    if(document.querySelectorAll('.fx-fly').length>8)return;
    const size=Math.max(40,s.art.clientWidth*.42),to=[c.x+(left?1:-1)*W*(.18+Math.random()*.3),c.y-root.clientHeight*(.3+Math.random()*.25)];
    FX.fly(art(id),[c.x,c.y-s.art.clientHeight*.15],to,{size,ms:950,arc:60,spin:left?24:-24,toScale:.5});
    FX.after(300,()=>sfx.note((s.gift*2)%8,.12));
    FX.after(930,()=>FX.burst(to,{n:5,shape:'star',colors:['#FFE38A','#FFFFFF'],speed:90,size:5,life:.5}));
  }
  // 全部找到：貓窩裡的小貓一起跳
  function party(){
    if(!valid())return;
    say('全部找到了！');sfx.fanfare();root.classList.add('is-won');
    beds.forEach((b,i)=>FX.after(i*120,()=>{
      sfx.note(3+i,.22);FX.burst(b.el,{n:10,shape:i%2?'heart':'star',speed:220,size:7,up:60});
      if(!reduceMotion&&b.seat.animate)b.seat.animate([{translate:'0 0',scale:'1 1'},{translate:'0 0',scale:'1.12 .86',offset:.15},{translate:'0 -32%',scale:'.95 1.06',rotate:(i%2?8:-8)+'deg',offset:.5},{translate:'0 0',scale:'1.1 .88',offset:.85},{translate:'0 0',scale:'1 1'}],{duration:520,iterations:2,easing:'ease-in-out'});
    }));
    spots.forEach((s,i)=>FX.after(200+i*50,()=>{FX.squash(s.art,420);FX.burst(s.art,{n:3,shape:'dot',colors:set.bits,speed:140,size:6,up:120})}));
    FX.after(1250,done);
  }
  root.addEventListener('pointerdown',e=>{
    if(!valid()||e.target.closest?.('.hd-spot'))return;
    const bed=e.target.closest?.('.hd-bed');
    if(bed){FX.squash(bed,360);sfx.bubble();return}
    sfx.drip();FX.ring([e.clientX,e.clientY],{color:'#FFFFFF',r:34,w:6});FX.burst([e.clientX,e.clientY],{n:5,shape:'dot',colors:set.bits,speed:100,size:5,life:.5});
  });
  // 一陣風吹過：從左到右大家一起搖
  function wind(){
    if(!valid()||finished)return;
    field.classList.remove('is-gust');void field.offsetWidth;field.classList.add('is-gust');
    FX.after(4200+Math.random()*2500,wind);
  }

  function layout(){
    if(!valid())return;
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    const bw=Math.min((W-28)/level.kittens,Math.max(56,Math.min(104,H*.145))),nh=Math.round(bw*.9),top=nh+6,fh=H-top-16;
    root.style.setProperty('--bw',bw+'px');root.style.setProperty('--nh',nh+'px');
    lay=hideLayout(L,W-8,fh);
    lay.cells.forEach((c,i)=>{
      const b=spots[i],k=b.cover,st=b.button.style,a=b.art.style,s=c.s*(k.k||1),bt=k.b||1,tp=k.t||0,free=Math.max(0,c.w-s)/2;
      // 中心稍微左右錯開，腳底對齊地面
      const x=Math.min(W-s/2-4,Math.max(s/2+4,c.cx+4+(((i*5+2)%7)/6-.5)*free*1.2)),y=Math.min(H+1,top+c.base+(1-bt)*s)-s,top0=Math.max(0,tp*s-8);
      // 按鈕是圖看得到的那一塊（至少 56）
      const bh=Math.max(56,(bt-tp)*s+10),bw2=Math.max(56,s*.98);
      st.left=x-bw2/2+'px';st.top=y+top0+'px';st.width=bw2+'px';st.height=bh+'px';st.zIndex=10+Math.round(c.base);
      st.setProperty('--flip',b.side?(c.cx>W/2?-1:1):i%3===1?-1:1);
      // 風吹：越大的搖得角度越小，不會甩出畫面
      st.setProperty('--sw',Math.min((k.soft||.18)*3.2,Math.atan(9/s)*57.3/2.4).toFixed(2)+'deg');
      st.setProperty('--wd',(c.x/W*.5).toFixed(2)+'s');st.setProperty('--bt',((1-bt)*100).toFixed(0)+'%');
      a.width=a.height=s+'px';a.left=(bw2-s)/2+'px';a.top=-top0+'px';a.fontSize=s*.8+'px';
    });
    // 小花小玩具放在躲藏物之間的空隙
    const rnd=i=>{const v=Math.sin(i*53.3+1)*43758.5;return v-Math.floor(v)},gaps=[];
    lay.rows.forEach((r,i)=>{
      const row=lay.cells.filter(c=>c.row===i);
      [...row.slice(1).map(c=>c.x+4),...(i%2?[W*.07,W*.93]:[])].forEach((x,j)=>gaps.push({x:x+(rnd(i*7+j)-.5)*16,y:top+r.base+(rnd(i*5+j+30)-.2)*12,z:row[0].s}));
    });
    toys.forEach((el,i)=>{
      const p=gaps[i];el.hidden=!p;if(!p)return;
      const d=Math.max(26,Math.min(58,p.z*(.24+rnd(i+80)*.1)));
      Object.assign(el.style,{left:Math.min(W-d-4,Math.max(4,p.x-d/2))+'px',top:Math.min(H-d-20,p.y-d)+'px',width:d+'px',height:d+'px',fontSize:d*.8+'px'});
    });
    // 飛的活動範圍：貓窩和第一排中間
    const sky0=top+6,sky1=Math.max(sky0+44,top+lay.rows[0].base-lay.cells[0].s*1.05);
    flyers.forEach((el,i)=>{
      const d=Math.max(32,Math.min(60,W*.12,H*.13));
      Object.assign(el.style,{left:W*(i?.62:.2)+'px',top:sky0+Math.max(0,sky1-sky0-d)*(i?.25:.6)+'px',width:d+'px',height:d+'px',fontSize:d*.8+'px'});
      el.style.setProperty('--fx',W*.11+'px');el.style.setProperty('--fy',Math.min(34,(sky1-sky0)*.2)+'px');
    });
    const fb=Math.round(Math.max(30,Math.min(46,H*.055)));
    fore.style.height=fb+'px';fore.innerHTML=hideFore(kind,W,fb);
    const bases=lay.rows.map(r=>top+r.base),hz=top+lay.rows[0].base-lay.cells[0].s*.42;
    amb.innerHTML=hideAmb(kind,W,H,hz,nh);rain.innerHTML=hideFall(kind,W);rain.style.setProperty('--hh',H+30+'px');
    scene.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${hideScene(kind,W,H,hz,bases,(W-bw*level.kittens)/2-18)}</svg>`;
  }
  stage.append(root);count();layout();
  say('找出'+NUMS[level.kittens-1]+'隻小貓');
  if(!reduceMotion&&root.animate){
    spots.forEach((s,i)=>s.art.animate([{scale:'.3 .2',opacity:0},{scale:'.95 1.1',opacity:1,offset:.6},{scale:'1.04 .95',offset:.8},{scale:'1 1'}],{duration:440,delay:100+i*50,easing:'ease-out',fill:'backwards'}));
    beds.forEach((b,i)=>b.el.animate([{translate:'0 -60px',opacity:0},{translate:'0 5px',opacity:1,offset:.7},{translate:'0 0'}],{duration:380,delay:i*70,easing:'ease-out',fill:'backwards'}));
  }
  FX.after(2200,wind);
  idleHint(()=>{
    if(!valid()||finished)return;
    const next=spots.find(s=>s.hasKitten&&!s.found);
    if(next)return {tap:next.button};
  });
  return layout;
};
GAMES.hide.lines=['找出兩隻小貓','找出三隻小貓','找出四隻小貓','找出五隻小貓','找出六隻小貓','找到了！','全部找到了！'];
