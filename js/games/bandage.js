// 救護車 OK 繃：救護車載受傷的小動物到診療室，一步一步照顧牠（聽心跳、量體溫、擦一擦、貼 OK 繃、吃點心）。
// 工具可以拖過去，也可以點一下就飛過去；每做好一步小動物就開心一點，全部做完就不痛了
const BANDAGE_PATIENTS=['rabbit','bear','cat','dog','panda'];
/* ---------- 關卡表 ---------- */
// cuts：幾個傷口；extras：貼 OK 繃以外還有幾個步驟；match：要貼牠想要的那一種花色
function bandageLevel(L){
  if(L<3)return {cuts:2,extras:0,match:false};
  if(L<4)return {cuts:2,extras:1,match:false};
  if(L<5)return {cuts:3,extras:1,match:false};
  if(L<6)return {cuts:3,extras:2,match:false};
  if(L<8)return {cuts:3,extras:2,match:true};
  if(L<10)return {cuts:4,extras:3,match:true};
  if(L<12)return {cuts:5,extras:3,match:true};
  return {cuts:5,extras:4,match:true};
}
const BANDAGE_STEPS=['steth','thermo','clean','plaster','treat'];
// 這一關要做哪些步驟（順序固定，一定有貼 OK 繃）；last 是上一關的，盡量換不一樣的
function bandageSteps(extras,last=[],rand=Math.random){
  const pool=BANDAGE_STEPS.filter(s=>s!=='plaster').map(s=>[rand()+(last.includes(s)?1:0),s]).sort((a,b)=>a[0]-b[0]).slice(0,extras).map(x=>x[1]);
  return BANDAGE_STEPS.filter(s=>s==='plaster'||pool.includes(s));
}
// 每個傷口想要的花色：不會一直同一種
function bandageWants(n,kinds,rand=Math.random){
  const out=[];
  while(out.length<n){const k=Math.floor(rand()*kinds),m=out.length;if(kinds>1&&m>0&&out[m-1]===k)continue;out.push(k)}
  return out;
}
// 有 Codex 畫的「受傷版」就用它（貼好換成笑臉版），沒有就用一般的小動物圖；
// 傷口位置由 tools/img/spots.mjs 依每張圖的身體範圍算好（BANDAGE_SPOTS_BY）
function bandagePatient(id){
  const hurt='patient_'+id,useHurt=!!(ASSETS[hurt]?.img&&BANDAGE_SPOTS_BY[hurt]);
  const pic=useHurt?hurt:id;
  return {pic,happy:useHurt&&ASSETS[hurt+'_happy']?.img?hurt+'_happy':null,spots:BANDAGE_SPOTS_BY[pic]||[]};
}
// 嘴巴和胸口在圖上的位置（%）
const BANDAGE_BODY={rabbit:{mouth:[50,55],chest:[50,71]},bear:{mouth:[50,42],chest:[50,64]},cat:{mouth:[44,46],chest:[44,66]},dog:{mouth:[45,43],chest:[45,64]},panda:{mouth:[49,45],chest:[49,66]}};

/* ---------- OK 繃花色 ---------- */
const BANDAGE_KINDS=[
  {a:'#FFC4DA',b:'#FF8FB6',pad:'#FFF0F6',ico:'<path d="M0 9C-14-1-11-12-5-12-2-12 0-9 0-7 0-9 2-12 5-12 11-12 14-1 0 9z" fill="#FF5A8C"/>'},
  {a:'#BFE6FF',b:'#6FBBF5',pad:'#F0FAFF',ico:'<path d="M0-12l3.6 7.4 8.2 1.1-6 5.7 1.5 8.1L0 6.4l-7.3 3.9 1.5-8.1-6-5.7 8.2-1.1z" fill="#FFC93C"/>'},
  {a:'#FFEBA6',b:'#FFC54D',pad:'#FFFBEA',ico:'<g fill="#E8843C"><ellipse cy="4" rx="7.5" ry="6"/><circle cx="-8" cy="-3" r="3.1"/><circle cx="-3" cy="-8.5" r="3.1"/><circle cx="3" cy="-8.5" r="3.1"/><circle cx="8" cy="-3" r="3.1"/></g>'},
  {a:'#CDF5D6',b:'#7FD89C',pad:'#F3FFF6',ico:'<g fill="#FF9EC0"><circle cy="-7" r="5"/><circle cx="6.7" cy="-2" r="5"/><circle cx="4" cy="6" r="5"/><circle cx="-4" cy="6" r="5"/><circle cx="-6.7" cy="-2" r="5"/></g><circle r="4" fill="#FFD35C"/>'},
  {a:'#E2D4FF',b:'#AE90F2',pad:'#FAF6FF',ico:'<path d="M3-11A11 11 0 1 0 10 6 9 9 0 0 1 3-11z" fill="#FFD35C"/><path d="M8-9l1.4 3 3 1.4-3 1.4L8 0 6.600-3.200l-3-1.400 3-1.400z" fill="#FF9EC0"/>'}
];
function bandageStrip(k){
  const c=BANDAGE_KINDS[k],id='g-bandage-k'+k,s='stroke="#2F3A68" stroke-linejoin="round"';
  return `<svg class="g-bandage-strip" viewBox="0 0 120 54" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${c.a}"/><stop offset="1" stop-color="${c.b}"/></linearGradient></defs>
    <rect x="3" y="5" width="114" height="44" rx="22" fill="url(#${id})" ${s} stroke-width="4.5"/><path d="M18 14h84" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>
    <g fill="#2F3A68" opacity=".16"><circle cx="20" cy="27" r="2.6"/><circle cx="32" cy="27" r="2.6"/><circle cx="26" cy="36" r="2.6"/><circle cx="88" cy="27" r="2.6"/><circle cx="100" cy="27" r="2.6"/><circle cx="94" cy="36" r="2.6"/></g>
    <rect x="39" y="9" width="42" height="36" rx="9" fill="${c.pad}" ${s} stroke-width="3"/><g transform="translate(60 27)" stroke="#2F3A68" stroke-width="1.8" stroke-linejoin="round">${c.ico}</g></svg>`;
}
/* ---------- 工具（ax,ay 是工具「尖端」在圖上的位置）---------- */
const BANDAGE_TOOLS={
  steth:{ax:.5,ay:.79,k:1,svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M22 10v16q0 26 28 26t28-26V10M50 52v12" stroke="#2F3A68" stroke-width="14"/><path d="M22 10v16q0 26 28 26t28-26V10M50 52v12" stroke="#FF8DB5" stroke-width="7.500"/><path d="M20 12v14q0 12 7 19" stroke="#FFC9DD" stroke-width="3"/></g><g stroke="#2F3A68" stroke-width="3.500"><circle cx="22" cy="9" r="7" fill="#FFF6E0"/><circle cx="78" cy="9" r="7" fill="#FFF6E0"/><circle cx="50" cy="79" r="18.500" fill="#DDE5F5"/><circle cx="50" cy="79" r="11.500" fill="#FFFDF7"/></g><path d="M50 87c-9-6-9-14-4.500-14 2.500 0 4.500 2.500 4.500 4 0-1.500 2-4 4.500-4 4.500 0 4.500 8-4.500 14z" fill="#FF5A8C"/><path d="M38 70q4-6 11-6" stroke="#fff" stroke-width="3.500" fill="none" stroke-linecap="round"/></svg>'},
  thermo:{ax:.2,ay:.8,k:1,svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(45 20 80)"><rect x="8" y="-8" width="24" height="84" rx="12" fill="#FFFDF7" stroke="#2F3A68" stroke-width="4"/><circle cx="20" cy="80" r="17" fill="#FF7A8C" stroke="#2F3A68" stroke-width="4"/><rect x="15.500" y="2" width="9" height="70" rx="4.500" fill="#E4EAF6"/><rect class="g-bandage-merc" x="15.500" y="2" width="9" height="76" rx="4.500" fill="#FF7A8C"/><g stroke="#2F3A68" stroke-width="2.500" stroke-linecap="round"><path d="M27 12h4M27 24h4M27 36h4M27 48h4"/></g><circle cx="20" cy="80" r="11" fill="#FF7A8C"/><circle cx="15" cy="75" r="4" fill="#fff" opacity=".8"/></g></svg>'},
  clean:{ax:.24,ay:.26,k:1,svg:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M34 36L88 90" stroke="#2F3A68" stroke-width="13" stroke-linecap="round"/><path d="M34 36L88 90" stroke="#A9DBFF" stroke-width="6.500" stroke-linecap="round"/><path d="M40 40L70 70" stroke="#E6F6FF" stroke-width="2.500" stroke-linecap="round"/><path d="M8 30q-6-12 6-17 0-11 12-9 10-6 16 3 11 1 10 12 5 10-5 15-2 11-13 9-9 6-16-2-11 0-10-11z" fill="#fff" stroke="#2F3A68" stroke-width="4" stroke-linejoin="round"/><path d="M15 34q3 6 10 4M37 34q6-2 6-8" stroke="#D9E2F2" stroke-width="3.500" fill="none" stroke-linecap="round"/><g fill="#2F3A68"><circle cx="21" cy="22" r="2.600"/><circle cx="33" cy="22" r="2.600"/></g><path d="M24 27q3 3.500 6 0" stroke="#2F3A68" stroke-width="2.200" fill="none" stroke-linecap="round"/></svg>'},
  treat:{ax:.5,ay:.42,k:1}
};
const BANDAGE_TREATS=['lollipop','icecream','strawberry','cupcake','cookie','donut'];
const BANDAGE_DIRT='<svg viewBox="0 0 100 80" aria-hidden="true"><g fill="#A9A2BE" opacity=".5"><path d="M10 46q-8-16 12-20 2-16 24-12 14-12 28 2 22 0 18 18 8 14-10 20-6 14-24 8-14 8-26-2-18 4-22-14z"/><circle cx="95" cy="62" r="4"/><circle cx="8" cy="66" r="5"/></g><g fill="none" stroke="#7E789C" stroke-width="5" stroke-linecap="round" opacity=".75"><path d="M22 34q8-8 16 0t16 0 16 0 14-2"/><path d="M18 48q8-8 16 0t16 0 16 0 14-2"/><path d="M34 61q7-6 14 0t14 0 10-2"/></g><g fill="#fff" opacity=".5"><circle cx="30" cy="24" r="3"/><circle cx="62" cy="20" r="4"/></g></svg>';
/* ---------- 診療室 ---------- */
const BANDAGE_ROOMS=[
  {wall:['#FFE0EC','#FFF4F8'],mark:'#FFC6DA',shape:'heart',rail:'#FF9EC0',floor:['#F9E2CF','#EFCBAE'],bed:['#A5E9D3','#6FCDB0'],tray:['#FFE3EC','#FFB9D0'],curtain:'#FF9EC0',balloon:['#FF8FB6','#FFD35C','#8FD0FF']},
  {wall:['#D7F6EA','#F2FFFA'],mark:'#B5E9D5',shape:'cloud',rail:'#7FD8BC',floor:['#F4EBD8','#E6D5B6'],bed:['#FFC9DC','#FF9EC0'],tray:['#DDF8EC','#A9E8CF'],curtain:'#FFD98A',balloon:['#FFD35C','#FF9EC0','#B394F5']},
  {wall:['#E6DCFF','#F8F4FF'],mark:'#CDBDF7',shape:'star',rail:'#B394F5',floor:['#EFE0F5','#DCC7EA'],bed:['#FFE6A3','#FFCB66'],tray:['#ECE3FF','#CDB9FA'],curtain:'#FF9EC0',balloon:['#8FD0FF','#FF8FB6','#FFD35C']},
  {wall:['#FFF0C4','#FFFBEA'],mark:'#FBDF97',shape:'flower',rail:'#FFC54D',floor:['#E8F3D6','#CFE5B3'],bed:['#AEDCFF','#74BDF5'],tray:['#FFF3CF','#FFDF8F'],curtain:'#7FD8BC',balloon:['#FF8FB6','#8FD0FF','#8EDDA0']},
  {wall:['#CFEBFF','#F0FAFF'],mark:'#ABDCFB',shape:'paw',rail:'#6FBBF5',floor:['#F6E3EA','#EAC9D6'],bed:['#D9C6FF','#B394F5'],tray:['#DDF1FF','#A9DAFB'],curtain:'#FF9EC0',balloon:['#FFD35C','#FF9EC0','#8EDDA0']}
];
const BANDAGE_MARKS={
  heart:'M0 11C-17-1-13-14-6-14-2-14 0-11 0-8 0-11 2-14 6-14 13-14 17-1 0 11z',star:'M0-13l4 8 9 1.200-6.500 6.200 1.600 9L0 7l-8.100 4.400 1.600-9L-13-3.800l9-1.200z',cloud:'M-12 8q-9-1-7-9 2-6 8-5 2-9 11-8 8 1 8 8 9 0 9 7 0 7-8 7z',
  flower:'M0-5a6 6 0 1 1 5 4 6 6 0 1 1-3 8 6 6 0 1 1-6-2 6 6 0 1 1-3-9 6 6 0 1 1 7-1z',paw:'M0 0q9 0 9 8 0 6-9 5-9 1-9-5 0-8 9-8zM-10-7a3.500 4 0 1 1 0 .1zM-4-13a3.500 4 0 1 1 0 .1zM11-7a3.500 4 0 1 1 0 .1zM5-13a3.500 4 0 1 1 0 .1z'
};
function bandageRoom(t,g){
  const {W,H,wide,floorY,cx,by,pet,win}=g,ink='stroke="#2F3A68" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  let tiles='';
  for(let i=1;i<4;i++)tiles+=`<path d="M0 ${floorY+(H-floorY)*i/4}H${W}" stroke="#2F3A68" stroke-width="3" opacity=".1"/>`;
  for(let i=-6;i<=6;i++)tiles+=`<path d="M${W/2+i*54} ${floorY}L${W/2+i*104} ${H}" stroke="#2F3A68" stroke-width="3" opacity=".08"/>`;
  // 床：椅背＋床墊＋床腳（小動物坐在上面）
  const u=pet/100,bx=cx;
  const bed=`<ellipse cx="${bx}" cy="${by+14*u}" rx="${62*u}" ry="${8*u}" fill="#2F3A68" opacity=".16"/>
    <path d="M${bx-43*u} ${by}V${by-48*u}q0-${18*u} ${18*u}-${18*u}h${50*u}q${18*u} 0 ${18*u} ${18*u}V${by}z" fill="url(#g-bandage-bed)" ${ink}/><path d="M${bx-36*u} ${by-8*u}V${by-46*u}q0-${12*u} ${12*u}-${12*u}" stroke="#fff" stroke-width="${2.4*u}" opacity=".55" fill="none" stroke-linecap="round"/>
 <path d="M${bx-37*u} ${by}V${by-46*u}q0-${14*u} ${14*u}-${14*u}h${46*u}q${14*u} 0 ${14*u} ${14*u}V${by}" fill="none" stroke="#fff" stroke-width="${1.1*u}" stroke-dasharray="${3*u} ${2.6*u}" opacity=".75"/><g fill="#FFFDF7" stroke="#2F3A68" stroke-width="3">${[[-31,-52],[31,-52],[-33,-22],[33,-22]].map(([x,y])=>`<circle cx="${bx+x*u}" cy="${by+y*u}" r="${2.2*u}"/>`).join('')}</g>
    <g fill="#FFFDF7" ${ink}><rect x="${bx-48*u}" y="${by+6*u}" width="${9*u}" height="${16*u}" rx="${3*u}"/><rect x="${bx+39*u}" y="${by+6*u}" width="${9*u}" height="${16*u}" rx="${3*u}"/></g>
    <rect x="${bx-54*u}" y="${by-11*u}" width="${108*u}" height="${21*u}" rx="${9*u}" fill="url(#g-bandage-bed)" ${ink}/>
    <path d="M${bx-54*u} ${by-2*u}q0-${9*u} ${9*u}-${9*u}h${90*u}q${9*u} 0 ${9*u} ${9*u}q-${5.4*u} ${7*u}-${10.8*u} 0${`q-${5.400*u} ${7*u}-${10.800*u} 0`.repeat(8)}q-${5.4*u} ${7*u}-${10.8*u} 0z" fill="#FFFDF7" ${ink}/>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><defs>
      <linearGradient id="g-bandage-wall" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${t.wall[0]}"/><stop offset="1" stop-color="${t.wall[1]}"/></linearGradient>
      <linearGradient id="g-bandage-floor" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${t.floor[0]}"/><stop offset="1" stop-color="${t.floor[1]}"/></linearGradient>
      <linearGradient id="g-bandage-bed" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${t.bed[0]}"/><stop offset="1" stop-color="${t.bed[1]}"/></linearGradient>
      <pattern id="g-bandage-mark" width="72" height="72" patternUnits="userSpaceOnUse"><g fill="${t.mark}"><path d="${BANDAGE_MARKS[t.shape]}" transform="translate(18 20)"/><path d="${BANDAGE_MARKS[t.shape]}" transform="translate(54 56) scale(.8)"/></g></pattern></defs>
    <rect width="${W}" height="${floorY+2}" fill="url(#g-bandage-wall)"/><rect width="${W}" height="${floorY}" fill="url(#g-bandage-mark)" opacity=".75"/>
    <rect y="${floorY}" width="${W}" height="${H-floorY}" fill="url(#g-bandage-floor)"/>${tiles}
    <rect x="-6" y="${floorY-16}" width="${W+12}" height="18" fill="${t.rail}" stroke="#2F3A68" stroke-width="4"/><path d="M0 ${floorY-10}H${W}" stroke="#fff" stroke-width="3" opacity=".5"/>
    ${bed}</svg>`;
}
// 窗外：天空、草地、馬路；救護車在裡面開（.g-bandage-amb）
function bandageWindow(t,w,h,amb){
  const ink='stroke="#2F3A68" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"',s=h*.86;
  const car=ASSETS.ambulance.img?`<image href="${ASSETS.ambulance.img}" x="${-s/2}" y="${-s*.86}" width="${s}" height="${s}"/>`:`<text x="0" y="0" font-size="${s*.8}" text-anchor="middle">${ASSETS.ambulance.emoji}</text>`;
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><defs><clipPath id="g-bandage-clip"><rect x="8" y="8" width="${w-16}" height="${h-16}" rx="16"/></clipPath><radialGradient id="g-bandage-lamp"><stop stop-color="#FF4D5E"/><stop offset="1" stop-color="#FF8A8A" stop-opacity="0"/></radialGradient><linearGradient id="g-bandage-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8FD6FF"/><stop offset="1" stop-color="#E9F8FF"/></linearGradient></defs>
    <rect x="3" y="3" width="${w-6}" height="${h-6}" rx="22" fill="#FFFDF7" ${ink}/>
    <g clip-path="url(#g-bandage-clip)"><rect width="${w}" height="${h}" fill="url(#g-bandage-sky)"/><circle cx="${w*.86}" cy="${h*.28}" r="${h*.13}" fill="#FFDB6B" ${ink} stroke-width="3"/>
      <g fill="#fff"><path d="M${w*.36} ${h*.36}q-14 0-12-11 2-9 11-8 3-12 16-9 9 3 9 11 13 0 13 9t-12 8z"/><path d="M${w*.64} ${h*.24}q-9 0-8-8 1-6 8-6 2-8 11-6 6 2 6 8 9 0 9 6t-8 6z" opacity=".8"/></g>
      <path d="M0 ${h}V${h*.62}q${w*.16}-${h*.2} ${w*.36}-${h*.02}t${w*.34}-${h*.02}T${w} ${h*.56}V${h}z" fill="#A9E3AE"/><path d="M0 ${h}V${h*.7}q${w*.25}-${h*.1} ${w*.5} 0t${w*.5} 0V${h}z" fill="#8BD494"/>
      <rect y="${h*.76}" width="${w}" height="${h*.3}" fill="#9BA3C8"/><path d="M0 ${h*.77}H${w}" ${ink} stroke-width="3"/><path d="M0 ${h*.89}H${w}" stroke="#FFF3C9" stroke-width="4" stroke-dasharray="20 14"/>
      <g class="g-bandage-amb" style="transform:translate(${amb}px,${h*.92}px)"><g class="g-bandage-car">${car}<circle class="g-bandage-lamp" cx="${s*.17}" cy="${-s*.66}" r="${s*.24}" fill="url(#g-bandage-lamp)"/></g></g></g>
    <path d="M8 8h${w*.1}q-2 ${h*.34}-${w*.1} ${h*.52}zM${w-8} 8h-${w*.1}q2 ${h*.34} ${w*.1} ${h*.52}z" fill="${t.curtain}" ${ink}/>
    <rect x="8" y="8" width="${w-16}" height="${h-16}" rx="16" fill="none" ${ink}/><rect x="0" y="${h-13}" width="${w}" height="13" rx="6.500" fill="${t.rail}" ${ink}/></svg>`;
}
const BANDAGE_BALLOON=c=>`<svg viewBox="0 0 60 110" aria-hidden="true"><path d="M30 66q-6 14 2 24t-2 20" stroke="#2F3A68" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="M30 64l-6 8h12z" fill="${c}" stroke="#2F3A68" stroke-width="3" stroke-linejoin="round"/><path d="M30 64C12 56 4 42 4 29 4 13 16 4 30 4s26 9 26 25c0 13-8 27-26 35z" fill="${c}" stroke="#2F3A68" stroke-width="3.500"/><path d="M14 30q0-14 12-17" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".75"/></svg>`;

let bandageLast=null,bandageRoomAt=Math.floor(Math.random()*BANDAGE_ROOMS.length),bandageDid=[];
const BANDAGE_SAY={steth:'聽一聽心跳',thermo:'量一量體溫',clean:'擦一擦傷口',plaster:'貼上OK繃',treat:'給牠吃好吃的'};
GAMES.bandage=function(stage,L,done){
  const lv=bandageLevel(L),g=gen,room=BANDAGE_ROOMS[bandageRoomAt=(bandageRoomAt+1)%BANDAGE_ROOMS.length];
  const able=BANDAGE_PATIENTS.filter(id=>bandagePatient(id).spots.length>=2);
  const whoId=pick(able.filter(id=>id!==bandageLast),1)[0]||able[0];bandageLast=whoId;
  const who=THINGS.find(t=>t.id===whoId),p=bandagePatient(whoId),parts=BANDAGE_BODY[whoId]||{mouth:[50,44],chest:[50,66]};
  if(p.happy)new Image().src=ASSETS[p.happy].img;
  const steps=bandageDid=bandageSteps(lv.extras,bandageDid);
  const kinds=pick([0,1,2,3,4],3),treat=pick(BANDAGE_TREATS,1)[0];
  const root=div('g-bandage'),view=div('g-bandage-view'),back=div('g-bandage-back'),winEl=div('g-bandage-win'),pat=div('g-bandage-patient'),tray=div('g-bandage-tray'),kit=div('g-bandage-kit'),bubble=div('g-bandage-bubble');
  const valid=()=>g===gen&&root.isConnected;
  // 補間：用真正的時間算，手機很慢時也不會變慢動作
  const glide=(ms,fn,then)=>{const s=performance.now();if(reduceMotion)ms=Math.min(ms,60);FX.loop(()=>{if(!valid())return false;const k=Math.min(1,(performance.now()-s)/ms);fn(k);if(k>=1){then();return false}})};
  const balloons=room.balloon.map((c,i)=>{const b=div('g-bandage-balloon');b.style.setProperty('--i',i);b.innerHTML=BANDAGE_BALLOON(c);b.color=c;return b});
  pat.innerHTML=`<div class="g-bandage-body"><div class="g-bandage-pose">${art(p.pic,'g-bandage-sad')}${p.happy?art(p.happy,'g-bandage-happy'):''}</div></div>`;
  const bodyEl=pat.firstElementChild,pose=bodyEl.firstElementChild;
  kit.innerHTML=art('first_aid_kit');
  view.append(back,winEl,...balloons,pat,bubble,tray,kit);root.append(view);stage.append(root);

  /* ---------- 傷口、髒髒 ---------- */
  const total=Math.min(lv.cuts,p.spots.length),wants=bandageWants(total,kinds.length);
  const cuts=pick(p.spots,total).map(([x,y])=>{
    const c=div('g-bandage-cut');c.style.left=x+'%';c.style.top=y+'%';c.innerHTML=`<span class="g-bandage-sore">${art('booboo')}</span>`;
    pose.append(c);return c;
  });
  const dirts=steps.includes('clean')?cuts.map(c=>{const d=div('g-bandage-dirt');d.innerHTML=BANDAGE_DIRT;d.amt=1;c.append(d);return d}):[];
  const open=()=>cuts.filter(c=>!c.classList.contains('healed')&&!c.classList.contains('healing'));
  const dirty=()=>dirts.filter(d=>d.amt>0);

  /* ---------- 狀態 ---------- */
  let geo=null,si=-1,step='',ready=false,busy=true,finished=false,sel=0,healed=0,t0=performance.now();
  let pid=null,sx=0,sy=0,moved=false,finger=null,arrived=false;
  const tool={el:null,x:0,y:0,hx:0,hy:0,s:80,ax:.5,ay:.5,held:false,lock:null,pop:0};
  const stacks=[];

  /* ---------- 版面（螢幕座標）---------- */
  function relayout(){
    const b=root.getBoundingClientRect(),W=b.width,top=b.top,bottom=b.bottom,H=innerHeight;
    if(W<10||b.height<10)return;
    const wide=W>b.height*1.15;
    let pet,cx,by,win,trayR,floorY;
    if(wide){
      const tw=Math.max(118,Math.min(170,W*.2));
      trayR={x:W-tw-10,y:top+2,w:tw,h:b.height-14};
      pet=Math.min(b.height*.9,(W-tw)*.5);by=bottom-pet*.09;win={w:Math.min(W*.29,230),h:Math.min(b.height*.42,150)};
      win.x=14;win.y=top+4;cx=Math.max(win.x+win.w*.72+pet*.45,(W-tw)*.56);cx=Math.min(cx,trayR.x-pet*.52-4);
    }else{
      const th=Math.max(96,Math.min(176,b.height*.2));
      trayR={x:8,y:bottom-th-13,w:W-16,h:th};
      const wh=Math.max(72,Math.min(200,b.height*.205));win={w:Math.min(W*.92,620),h:wh,y:top+2};win.x=(W-win.w)/2;
      pet=Math.min(W*.95,trayR.y-top-wh*.66,680);by=trayR.y-pet*.06;cx=W/2;
      // 高的手機：中間多出來的空間分給上下
      const gap=by-pet-(top+wh*.9);if(gap>0){win.y+=gap*.25;by-=gap*.2}
    }
    floorY=by-pet*.1;
    geo={W,H,top,bottom,wide,pet,cx,by,win,trayR,floorY};
    back.innerHTML=bandageRoom(room,geo);
    geo.ambX=win.w*.3;
    winEl.innerHTML=bandageWindow(room,win.w,win.h,arrived?geo.ambX:-win.h);
    winEl.style.cssText=`left:${win.x}px;top:${win.y}px;width:${win.w}px;height:${win.h}px`;
    winEl.classList.toggle('is-on',arrived);
    pat.style.cssText=`left:${cx-pet/2}px;top:${by-pet}px;width:${pet}px;height:${pet}px;--pet:${pet}px`;
    const bs=Math.min(pet*.2,wide?56:84);
    const spots=wide?[[cx-pet*.62,top+b.height*.52],[cx+pet*.5,top+6],[cx-pet*.46,top+b.height*.1]]:[[Math.max(6,cx-pet*.5),win.y+win.h+6],[Math.min(W-bs-6,cx+pet*.5-bs),win.y+win.h+(lv.match?pet*.2:2)],[Math.max(6,cx-pet*.5)+bs*.62,win.y+win.h+bs*.5]];
    balloons.forEach((el,i)=>{el.style.left=spots[i][0]+'px';el.style.top=spots[i][1]+'px';el.style.width=bs+'px';el.style.setProperty('--i',i);el.hidden=i===2&&whoId!=='rabbit'});
    tray.style.cssText=`left:${trayR.x}px;top:${trayR.y}px;width:${trayR.w}px;height:${trayR.h}px;--t0:${room.tray[0]};--t1:${room.tray[1]}`;
    tray.classList.toggle('is-wide',wide);
    const ks=wide?Math.min(trayR.w*.6,trayR.h*.26):Math.min(trayR.h*.76,trayR.w*.2);
    geo.kit={x:wide?trayR.x+trayR.w/2:trayR.x+ks*.5+14,y:wide?trayR.y+trayR.h-ks*.58:trayR.y+trayR.h*.5,s:ks};
    kit.style.cssText=`left:${geo.kit.x-ks/2}px;top:${geo.kit.y-ks/2}px;width:${ks}px;height:${ks}px;font-size:${ks*.8}px`;
    const bw=pet*.27;bubble.style.cssText=`left:${Math.min(W-bw-6,cx+pet*.5-bw*(wide?.5:.86))}px;top:${Math.max(top,by-pet*(wide?.99:1.02))}px;width:${bw}px;height:${bw*.8}px`;
    layTools();
  }
  // 工具放的位置：醫藥箱旁邊
  function slot(i,n){
    const r=geo.trayR,k=geo.kit;
    if(geo.wide){const h=r.h-k.s*1.2;return {x:r.x+r.w/2,y:r.y+h*(i+.5)/n,w:r.w*.86,h:h/n}}
    const x0=k.x+k.s*.56,w=(r.x+r.w-x0-6)/n;return {x:x0+w*(i+.5),y:r.y+r.h*.5,w,h:r.h};
  }
  function layTools(){
    if(!geo)return;
    stacks.forEach((s,i)=>{const q=slot(i,stacks.length),w=Math.min(q.w*.94,q.h*1.5,150);s.q=q;s.w=w;s.el.style.cssText=`left:${q.x-w/2}px;top:${q.y-w*.36}px;width:${w}px;height:${w*.72}px`});
    if(!tool.el)return;
    if(step==='plaster'){
      const s=stacks[sel];tool.s=geo.pet*.31;tool.ax=tool.ay=.5;tool.hx=s.q.x;tool.hy=s.q.y;
    }else{
      const q=slot(0,1),d=BANDAGE_TOOLS[step];tool.s=Math.min(q.h*.96,q.w*.9,geo.pet*.42);tool.ax=d.ax;tool.ay=d.ay;
      tool.hx=q.x+(d.ax-.5)*tool.s;tool.hy=q.y+(d.ay-.5)*tool.s;
    }
    tool.el.style.width=tool.s+'px';tool.el.style.height=(step==='plaster'?tool.s*.45:tool.s)+'px';tool.el.style.fontSize=tool.s*.8+'px';
  }
  const spotXY=([x,y])=>({x:geo.cx-geo.pet/2+geo.pet*x/100,y:geo.by-geo.pet+geo.pet*y/100});
  const mid=el=>{const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}};
  const aim=()=>step==='steth'?spotXY(parts.chest):spotXY(parts.mouth);
  const nearest=(list,x,y,R)=>{let best=null,bd=R;for(const el of list){const m=mid(el),d=Math.hypot(m.x-x,m.y-y);if(d<bd){bd=d;best=el}}return best};

  /* ---------- 心情 ---------- */
  function cheer(ms=900){
    pat.classList.add('is-happy');FX.squash(pose,420);
    const h=spotXY([50,8]);
    FX.burst([h.x,h.y+geo.pet*.12],{n:6,shape:'heart',colors:['#FF7AA8','#FF9EC0','#FF5A8C'],speed:150,size:9,g:-120,life:1.1});
    if(!reduceMotion)pose.animate([{translate:'0 0'},{translate:'0 -7%',offset:.35},{translate:'0 0',offset:.7},{translate:'0 -2%',offset:.85},{translate:'0 0'}],{duration:520,easing:'ease-out'});
    const k=cheer.n=(cheer.n||0)+1;
    FX.after(ms,()=>{if(!finished&&k===cheer.n)pat.classList.remove('is-happy')});
  }
  cheer.n=0;
  function giggle(x,y){FX.squash(pose,300);FX.burst([x,y],{n:4,shape:'heart',colors:['#FFB3CF'],speed:90,size:6,g:-60});tone(780+Math.random()*200,.07,'triangle');tone(980+Math.random()*200,.08,'triangle',.07);buzz(12)}
  function siren(n=2){for(let i=0;i<n;i++){tone(880,.17,'triangle',i*.36,.08);tone(660,.17,'triangle',i*.36+.18,.08)}const c=winEl.querySelector('.g-bandage-car');if(c&&c.animate&&!reduceMotion)c.animate([{transform:'translateY(0)'},{transform:'translateY(-6%)'},{transform:'translateY(0)'},{transform:'translateY(-3%)'},{transform:'translateY(0)'}],{duration:500})}

  /* ---------- 步驟 ---------- */
  function nextStep(){
    if(finished)return;
    si++;tool.held=false;tool.lock=null;finger=null;ready=false;busy=true;
    if(si>=steps.length){finish();return}
    step=steps[si];
    tool.el?.remove();tool.el=null;stacks.splice(0).forEach(s=>s.el.remove());
    if(step==='plaster'){
      kinds.forEach((k,i)=>{
        const el=div('g-bandage-stack');el.style.setProperty('--i',i);el.innerHTML=`<i></i>${bandageStrip(k)+bandageStrip(k)+bandageStrip(k)}`;
        view.append(el);stacks.push({el,k});
      });
      sel=lv.match?(wants[0]+1)%kinds.length:0;
    }
    const el=tool.el=div('g-bandage-tool');
    el.innerHTML=step==='plaster'?bandageStrip(kinds[sel]):step==='treat'?art(treat):BANDAGE_TOOLS[step].svg;
    el.classList.toggle('is-strip',step==='plaster');view.append(el);
    layTools();tool.x=geo.kit.x;tool.y=geo.kit.y;tool.pop=0;
    FX.squash(kit,360);sfx.bubble();
    if(step==='plaster'){paintStacks();if(lv.match){bubble.classList.add('is-on');paintBubble()}}
    FX.after(380,()=>{ready=true;busy=false;sfx.pop()});
    // 第一步等開場那句講完再說
    const wait=Math.max(150,3000-(performance.now()-t0)),my=si;
    FX.after(wait,()=>{if(si===my&&!finished&&(my>0||steps.length>1))say(BANDAGE_SAY[step])});
  }
  const stepDone=()=>{busy=true;ready=false;sfx.chime(si*2);cheer(1100);FX.after(750,nextStep)};
  function paintStacks(){stacks.forEach((s,i)=>s.el.classList.toggle('is-on',i===sel))}
  function paintBubble(){if(healed<total){bubble.innerHTML=`<i></i><i></i><span>${bandageStrip(kinds[wants[healed]])}</span>`;FX.pop(bubble,1.2)}else bubble.classList.remove('is-on')}
  function choose(i){
    if(sel===i)return;
    sel=i;tool.el.innerHTML=bandageStrip(kinds[i]);layTools();paintStacks();tool.x=tool.hx;tool.y=tool.hy;
    sfx.note(i*2+2);buzz(15);FX.squash(stacks[i].el,300);FX.burst(stacks[i].el,{n:6,shape:'dot',colors:[BANDAGE_KINDS[kinds[i]].b,'#FFFFFF'],speed:120,size:5,life:.5});
  }
  // 聽心跳：貼在胸口，撲通撲通
  function doSteth(){
    busy=true;tool.held=false;tool.lock=aim;
    [0,620,1240].forEach((ms,i)=>FX.after(ms+180,()=>{
      const c=aim();tone(95,.12,'sine',0,.34);tone(72,.14,'sine',.17,.3);buzz(20);
      FX.burst([c.x,c.y-geo.pet*.08],{n:3+i,shape:'heart',colors:['#FF5A8C','#FF9EC0'],speed:110,size:9+i*2,g:-110,life:1});
      FX.pop(pose,1.035,320);FX.squash(tool.el,300);
    }));
    FX.after(2000,()=>{tool.lock=null;stepDone()});
  }
  // 量體溫：水銀往上爬，叮
  function doThermo(){
    busy=true;tool.held=false;tool.lock=aim;let n=-1;
    const m=tool.el.querySelector('.g-bandage-merc');
    glide(1300,t=>{
      const k=FX.ease.inOut(t);m.style.transform=`scaleY(${.12+.62*k})`;
      if(Math.floor(k*7)>n){n=Math.floor(k*7);sfx.note(n,.08)}
    },()=>{
      tool.el.classList.add('is-ok');tone(1568,.3,'sine',0,.18);tone(2093,.4,'sine',.12,.14);buzz(30);
      const c=aim();FX.burst([c.x+tool.s*.5,c.y-tool.s*.5],{n:12,shape:'star',colors:['#8EDDA0','#FFD35C','#FFFFFF'],speed:200});
      FX.after(500,()=>{tool.lock=null;stepDone()});
    });
  }
  // 吃點心：三口吃完
  function doTreat(){
    busy=true;tool.held=false;tool.lock=aim;pat.classList.add('is-happy');
    [300,680,1060].forEach((ms,i)=>FX.after(ms,()=>{
      const c=aim();noise(.09,{type:'bandpass',from:2200,to:900,q:1.4,vol:.18});sfx.note(i*2+3);buzz(20);FX.squash(pose,240);
      FX.burst([c.x,c.y],{n:8,shape:'dot',colors:['#FF9EC0','#FFD35C','#8FD0FF','#FFFFFF'],speed:150,size:5,life:.6});
      tool.bite=1-(i+1)/3;
    }));
    FX.after(1400,()=>{tool.lock=null;tool.el.style.opacity=0;stepDone()});
  }
  const act=()=>({steth:doSteth,thermo:doThermo,treat:doTreat})[step]();
  // 擦一擦：擦掉泥巴、冒泡泡
  let foamAt=0,rubN=0;
  function rub(d,amt){
    if(d.amt<=0)return;
    d.amt=Math.max(0,d.amt-amt);d.style.opacity=.25+.75*d.amt;d.style.scale=.7+.3*d.amt;
    const t=performance.now();
    if(t-foamAt>90){
      foamAt=t;const m=mid(d);rubN++;
      FX.burst([m.x,m.y],{n:3,shape:'dot',colors:['#FFFFFF','#DDF3FF','#FFE3EE'],speed:110,size:8,g:-90,life:.7});
      noise(.08,{type:'bandpass',from:1500+rubN%3*300,to:900,q:1.5,vol:.07});buzz(10);
    }
    if(d.amt<=0){
      d.amt=0;d.classList.add('is-gone');const m=mid(d);
      sfx.note(2+dirts.length-dirty().length*1);sfx.sparkle();buzz(25);
      FX.burst([m.x,m.y],{n:10,shape:'star',colors:['#FFFFFF','#BFE9FF','#FFD35C'],speed:170,size:6,life:.7});FX.squash(pose,300);
      if(!dirty().length){tool.held=false;tool.lock=null;stepDone()}
    }
  }
  // 點一下泥巴：棉花棒飛過去自己擦幾下
  function autoRub(d){
    if(busy||!d||d.amt<=0)return;
    const my=si;tool.held=false;tool.lock=()=>{const m=mid(d),t=performance.now()/60;return {x:m.x+Math.sin(t)*geo.pet*.05,y:m.y+Math.cos(t*.7)*geo.pet*.02}};
    const lock=tool.lock;
    for(let i=1;i<=5;i++)FX.after(130+i*70,()=>{if(si===my&&tool.lock===lock)rub(d,.11)});
    FX.after(560,()=>{if(si===my&&tool.lock===lock)tool.lock=null});
  }
  /* ---------- 貼 OK 繃 ---------- */
  const fits=()=>!lv.match||sel===wants[Math.min(total-1,healed+cuts.filter(c=>c.classList.contains('healing')).length)];
  function refuse(){
    sfx.bonk();buzz(12);FX.shake(pose,6);FX.shake(bubble,9);FX.pop(bubble,1.18);
    const w=stacks[wants[Math.min(total-1,healed)]];if(w)FX.wobble(w.el,8);
  }
  function fly(c){
    if(!c)return;
    if(!fits()){refuse();return}
    c.classList.add('healing');sfx.whoosh();
    const s=geo.pet*.31,k=kinds[sel],box=`<div style="width:${s}px;height:${s}px;display:grid;place-items:center">${bandageStrip(k)}</div>`;
    FX.fly(box,[stacks[sel].q.x,stacks[sel].q.y],mid(c),{size:s,ms:380,arc:70,spin:-14,then:()=>{if(valid())stick(c,k)}});
    FX.squash(stacks[sel].el,300);
  }
  function stick(c,k){
    if(finished||!valid()||c.classList.contains('healed'))return;
    c.classList.remove('healing','is-near');c.classList.add('healed');
    c.style.setProperty('--r',(Math.random()*50-25).toFixed(0)+'deg');
    c.innerHTML=bandageStrip(k);
    healed++;
    const m=mid(c);
    sfx.snap();sfx.note(healed*2);buzz(22);
    FX.burst([m.x,m.y],{n:12,shape:healed%2?'heart':'star',colors:[BANDAGE_KINDS[k].a,BANDAGE_KINDS[k].b,'#FFFFFF','#FFD35C'],speed:190,size:7});
    say(healed===2?'二':NUMS[healed-1]);cheer(850);
    if(lv.match)paintBubble();
    if(healed>=total){busy=true;ready=false;FX.after(900,nextStep)}
  }
  function finish(){
    finished=true;pid=null;tool.el?.remove();tool.el=null;stacks.splice(0).forEach(s=>s.el.remove());
    bubble.classList.remove('is-on');pat.classList.add('is-happy','is-well');
    sfx.fanfare();siren(2);
    FX.after(150,()=>say('不痛不痛了！謝謝救護車！'));
    const h=spotXY([50,20]);
    for(let i=0;i<4;i++)FX.after(i*260,()=>{FX.burst([h.x+(i%2?1:-1)*geo.pet*.28,h.y],{n:10,shape:i%2?'heart':'star',colors:['#FF7AA8','#FFD35C','#8FD0FF','#8EDDA0'],speed:220,size:9,g:120,life:1.1});sfx.note(i*2+3);buzz(15)});
    FX.ring([h.x,h.y+geo.pet*.3],{color:'#FFD35C',r:geo.pet*.7,w:12,life:.6});
    FX.after(2100,done);
  }

  /* ---------- 手指 ---------- */
  const inside=(el,x,y,pad=0)=>{const r=el.getBoundingClientRect();return x>r.left-pad&&x<r.right+pad&&y>r.top-pad&&y<r.bottom+pad};
  const stackAt=(x,y)=>stacks.findIndex(s=>Math.abs(x-s.q.x)<s.q.w/2&&Math.abs(y-s.q.y)<Math.min(s.q.h/2,s.w*.6));
  // 沒有要做的事也有好玩的反應：氣球、救護車、醫藥箱、小動物
  function poke(x,y){
    const b=balloons.find(b=>!b.hidden&&!b.classList.contains('is-popped')&&inside(b,x,y,6));
    if(b){
      const m=mid(b);sfx.pop();noise(.1,{type:'highpass',from:2400,to:1200,vol:.16});buzz(20);b.classList.add('is-popped');
      FX.burst([m.x,m.y-m.y*.02],{n:16,shape:'rect',colors:[b.color,'#FFFFFF','#FFD35C'],speed:240,size:5});
      FX.after(1600,()=>{b.classList.remove('is-popped');FX.pop(b,1.2);sfx.bubble()});return;
    }
    if(inside(winEl,x,y)&&!inside(pat,x,y,-geo.pet*.2)){siren(1);buzz(15);FX.ring([x,y],{color:'#BFE9FF',r:36,w:6});return}
    if(inside(kit,x,y,4)){FX.wobble(kit,9);sfx.bubble();buzz(12);FX.burst(kit,{n:5,shape:'heart',colors:['#FF9EC0','#FFFFFF'],speed:110,size:6});return}
    if(arrived&&inside(pat,x,y,-geo.pet*.04)){giggle(x,y);return}
    FX.ring([x,y],{color:'#FFFFFF',r:26,w:5,life:.35});sfx.drip();
  }
  root.addEventListener('pointerdown',e=>{
    if(!valid()||finished||!geo)return;
    e.preventDefault();try{root.setPointerCapture(e.pointerId)}catch(_){}
    const x=e.clientX,y=e.clientY;
    if(pid!==null||!ready||busy){poke(x,y);return}
    pid=e.pointerId;sx=x;sy=y;moved=false;finger={x,y};root.job='';
    const onTool=inside(tool.el,x,y,10),R=geo.pet*.15+16;
    if(step==='plaster'){
      const i=stackAt(x,y),c=nearest(open(),x,y,geo.pet*.13+20);
      if(i>=0){root.job=i===sel?'same':'pick';choose(i);sfx.pop()}
      else if(c){fly(c);root.job='none'}
      else if(onTool){sfx.pop();root.job='same'}
      else if(inside(kit,x,y,4)){FX.squash(kit,300);sfx.pop();fly(open()[0]);root.job='none'}
      else{poke(x,y);root.job='any'}
      return;
    }
    if(onTool||inside(tray,x,y)){sfx.pop();buzz(15);tool.held=onTool;root.job=onTool?'tool':'any';if(!onTool)FX.ring([x,y],{color:'#FFFFFF',r:26,w:5});return}
    if(step==='clean'){
      const d=nearest(dirty(),x,y,R);
      if(d){tool.held=true;root.job='rub';root.dirt=d;sfx.pop();buzz(12);return}
    }else{
      const a=aim();
      if(Math.hypot(a.x-x,a.y-y)<R){sfx.pop();buzz(15);act();root.job='none';return}
    }
    poke(x,y);root.job='any';
  });
  root.addEventListener('pointermove',e=>{
    if(e.pointerId!==pid||!finger)return;
    const x=e.clientX,y=e.clientY;
    if(!moved&&Math.hypot(x-sx,y-sy)>=TAP_SLOP){moved=true;if(!busy&&ready&&root.job!=='none')tool.held=true}
    const dist=Math.hypot(x-finger.x,y-finger.y);finger.x=x;finger.y=y;
    if(!tool.held||busy||!ready)return;
    const fy=y-DRAG_LIFT;
    if(step==='plaster'){
      const c=nearest(open(),x,fy,geo.pet*.15+14);cuts.forEach(k=>k.classList.toggle('is-near',k===c));
    }else if(step==='clean'){
      // 手指或棉花棒碰到都算
      const d=nearest(dirty(),x,fy,geo.pet*.12+18)||nearest(dirty(),x,y,geo.pet*.12+18);
      if(d&&moved)rub(d,dist/(geo.pet*.85));
    }else{const a=aim();if(Math.hypot(a.x-x,a.y-fy)<geo.pet*.13+16||Math.hypot(a.x-x,a.y-y)<geo.pet*.1)act()}
  });
  function lift(e){
    if(e.pointerId!==pid)return;
    pid=null;const held=tool.held,f=finger;finger=null;tool.held=false;cuts.forEach(k=>k.classList.remove('is-near'));
    if(e.type!=='pointerup'||busy||!ready||finished)return;
    if(step==='plaster'){
      if(moved&&held&&f){
        const c=nearest(open(),f.x,f.y-DRAG_LIFT,geo.pet*.15+18)||nearest(open(),f.x,f.y,geo.pet*.12+14);
        if(c){if(fits()){tool.x=tool.hx;tool.y=tool.hy;tool.pop=0;stick(c,kinds[sel])}else refuse()}else sfx.slide();
      }else if(!moved&&root.job==='same')fly(open()[0]);   // 點一下 OK 繃就放好
      else if(!moved&&root.job==='pick')hop(stacks[sel].el);
      return;
    }
    if(moved)return;
    if(root.job==='rub')autoRub(root.dirt);
    else if(root.job==='tool'){hop(tool.el);if(step==='clean')autoRub(dirty()[0]);else act()}
  }
  const hop=el=>{el.classList.remove('hop');void el.offsetWidth;el.classList.add('hop')};
  root.addEventListener('pointerup',lift);root.addEventListener('pointercancel',lift);

  /* ---------- 每一格：工具跟著手指、目標、或回家 ---------- */
  FX.loop(dt=>{
    if(!geo||!tool.el)return;
    tool.pop=Math.min(1,tool.pop+dt*3.2);
    let tx=tool.hx,ty=tool.hy,sp=12;
    if(tool.lock){const a=tool.lock();tx=a.x;ty=a.y;sp=16}
    else if(tool.held&&finger){tx=finger.x;ty=finger.y-DRAG_LIFT;sp=26}
    const k=1-Math.exp(-dt*sp);tool.x+=(tx-tool.x)*k;tool.y+=(ty-tool.y)*k;
    const away=tool.lock||tool.held,h=step==='plaster'?tool.s*.45:tool.s;
    let s=FX.ease.back(tool.pop)*(tool.bite??1)*(tool.held?1.08:tool.lock?.86:1);
    if(step==='treat'&&tool.bite!==undefined)s=Math.max(0,FX.ease.back(tool.pop)*(.25+.75*tool.bite));
    const bob=away||reduceMotion?0:Math.sin(performance.now()/330)*3,rot=away?0:Math.sin(performance.now()/420)*3;
    tool.el.style.transform=`translate(${tool.x-tool.ax*tool.s}px,${tool.y-tool.ay*h+bob}px) rotate(${step==='plaster'?rot*1.5-10:rot}deg) scale(${s.toFixed(3)})`;
    if(step==='plaster')tool.el.classList.toggle('is-home',!away);
  });

  /* ---------- 開場：救護車開到窗外，小動物跳到床上 ---------- */
  pat.classList.add('is-away');
  function arrive(){
    siren(2);winEl.classList.add('is-on');
    glide(1000,t=>{const k=FX.ease.out(t),a=winEl.querySelector('.g-bandage-amb');if(a)a.style.transform=`translate(${-geo.win.h+(geo.ambX+geo.win.h)*k}px,${geo.win.h*.92+Math.sin(k*40)*1.2*(1-k)}px)`},()=>{
      arrived=true;sfx.thud();buzz(20);FX.burst([geo.win.x+geo.ambX,geo.win.y+geo.win.h*.85],{n:6,shape:'smoke',colors:['#FFFFFF','#E6E0F2'],speed:80,size:6,g:0});
      FX.after(160,jump);
    });
  }
  function jump(){
    const x0=geo.win.x+geo.ambX-geo.cx,y0=geo.win.y+geo.win.h*.62-(geo.by-geo.pet/2);
    pat.classList.remove('is-away');sfx.whoosh();
    bodyEl.style.transform=`translate(${x0}px,${y0}px) scale(.12)`;
    glide(640,t=>{const k=FX.ease.inOut(t),arc=-geo.pet*.35*4*k*(1-k);bodyEl.style.transform=`translate(${x0*(1-k)}px,${y0*(1-k)+arc*.6}px) scale(${.12+.88*k}) rotate(${(1-k)*-18}deg)`},()=>{
      bodyEl.style.transform='';sfx.thud();buzz(25);FX.squash(pose,460);
      FX.burst([geo.cx,geo.by-geo.pet*.04],{n:12,shape:'smoke',colors:['#FFFFFF','#FFE6EF','#E6F6FF'],speed:150,size:8,g:0,up:20});
      FX.after(420,nextStep);
    });
  }
  say(who.n+'受傷了，幫牠貼OK繃');
  FX.after(150,()=>{if(geo)arrive()});
  const dot=(x,y)=>pointTarget(()=>[x,y]);
  idleHint(()=>{
    if(finished||!valid()||!ready||busy||!geo||!tool.el||tool.lock)return;
    if(step==='plaster'){
      const c=open()[0];if(!c||cuts.some(k=>k.classList.contains('healing')))return;
      if(lv.match&&sel!==wants[healed])return {tap:stacks[wants[healed]].el};
      return L<4?{tap:c}:{from:stacks[sel].el,to:pointTarget(()=>{const m=mid(c);return [m.x,m.y+DRAG_LIFT]})};
    }
    const home=dot(tool.hx,tool.hy);
    if(step==='clean'){
      const d=dirty()[0];if(!d)return;
      const m=mid(d),w=geo.pet*.11,o=DRAG_LIFT*.6;
      return {path:[home,dot(m.x,m.y+o),dot(m.x-w,m.y+o),dot(m.x+w,m.y+o),dot(m.x-w,m.y+o),dot(m.x+w,m.y+o)]};
    }
    const a=aim();return {from:home,to:dot(a.x,a.y+DRAG_LIFT)};
  });
  return relayout;
};
GAMES.bandage.lines=[...['兔子','小熊','小貓','小狗','熊貓'].map(n=>n+'受傷了，幫牠貼OK繃'),'一','二','三','四','五','不痛不痛了！謝謝救護車！',...Object.values(BANDAGE_SAY)];
