// 消防車滅火：按住畫面噴水，水柱從雲梯弧形噴到手指的地方（拖到哪噴到哪、點一下也行）；
// 火焰被噴就縮小、冒蒸氣，熄了窗戶就打開、小動物探頭；全部熄掉小動物跳出來道謝。不會輸
/* ---------- 關卡表 ---------- */
// flames：一開始幾團火；hits：每團噴幾下；late：噴到一半又冒出來的；relight：全滅以後又復燃的；mud：熄了留下的黑煙灰要沖幾下才乾淨
function fireLevel(L){
  if(L<3)return {flames:3,hits:4,late:0,relight:0,mud:0};
  if(L<4)return {flames:3,hits:4,late:0,relight:0,mud:2};
  if(L<5)return {flames:4,hits:5,late:0,relight:0,mud:2};
  if(L<6)return {flames:4,hits:5,late:1,relight:0,mud:2};
  if(L<8)return {flames:5,hits:5,late:1,relight:0,mud:3};
  if(L<10)return {flames:6,hits:5,late:2,relight:1,mud:3};
  if(L<12)return {flames:6,hits:6,late:3,relight:2,mud:3};
  return {flames:7,hits:6,late:3,relight:2,mud:3};
}
// 從可以著火的位置挑 n 個，離已經有火的越遠越好（火才不會擠在一起）
function fireSpots(list,n,taken=[],rand=Math.random){
  const out=[];
  for(let k=0;k<n;k++){
    const near=[...taken,...out],free=list.filter(s=>!near.includes(s));
    if(!free.length)break;
    const far=s=>(near.length?Math.min(...near.map(o=>Math.hypot(o[0]-s[0],o[1]-s[1]))):0)+rand()*50;
    out.push(free.map(s=>[far(s),s]).sort((a,b)=>b[0]-a[0])[0][1]);
  }
  return out;
}
// 手指附近最近的一團火：點火焰附近也算（list 是 [{x,y,r}]，pad 是多給的寬容範圍）
function fireNear(list,x,y,pad=26){
  let best=null,bd=1e9;
  for(const f of list){const d=Math.hypot(f.x-x,f.y-y);if(d<f.r+pad&&d<bd){bd=d;best=f}}
  return best;
}
// 水柱的弧線：從噴嘴 a 到目標 b，中間拱起來；回傳控制點
function fireArc(a,b){return {x:a.x+(b.x-a.x)*.42,y:Math.min(a.y,b.y)-26-Math.abs(b.x-a.x)*.3}}

/* ---------- 房子（畫在 400×440 的框裡，地面 y=430）---------- */
// win：窗戶 [x,y,w,h,圓角]，小動物會從這裡探頭；spots：可以著火的地方
const FIRE_INK='stroke="#2F3A68" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"';
const FIRE_SCALLOP=(rows,color)=>`<g fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round">`+rows.map(([y,x0,n,w])=>`<path d="M${x0} ${y}${`q${w/2} 15 ${w} 0`.repeat(n)}"/>`).join('')+'</g>';
const FIRE_GRAD=(id,a,b)=>`<linearGradient id="g-fire-${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
// 窗台花盆
const FIRE_BOX=(x,y,w,c)=>`<g ${FIRE_INK} stroke-width="5">${Array.from({length:Math.round(w/24)},(_,i)=>{const k=x+w*(i+.5)/Math.round(w/24);return `<circle cx="${k}" cy="${y-5}" r="10" fill="${['#FFD35C','#FFFDF7','#FF9EC0'][i%3]}"/>`}).join('')}<rect x="${x}" y="${y}" width="${w}" height="20" rx="8" fill="${c}"/></g>`;
const FIRE_HOUSES={
  // 粉紅小屋
  cottage:{
    win:[[166,104,68,68,'50%'],[76,238,104,92,'26% 26% 10% 10%'],[222,238,104,92,'26% 26% 10% 10%']],
    spots:[[200,92],[104,200],[300,206],[164,330],[276,322],[200,236],[344,268],[306,96],[316,400],[238,404]],
    svg:()=>`<defs>${FIRE_GRAD('w','#FFF6EA','#FFE0EC')+FIRE_GRAD('r','#FFA9C9','#EE6C9F')+FIRE_GRAD('d','#FF9EC0','#E0608F')}</defs>
      <rect x="286" y="50" width="46" height="120" rx="6" fill="#FFC7AE" ${FIRE_INK}/><rect x="276" y="36" width="66" height="26" rx="9" fill="#FF9E86" ${FIRE_INK}/>
      <rect x="50" y="186" width="300" height="244" rx="14" fill="url(#g-fire-w)" ${FIRE_INK}/><path d="M330 220V396" stroke="#F3C3D6" stroke-width="12" stroke-linecap="round"/>
      <path d="M47 392h306v26q0 12-12 12H59q-12 0-12-12z" fill="#FFB9D2" ${FIRE_INK}/><path d="M62 404h200" stroke="#FFDCE8" stroke-width="7" stroke-linecap="round"/>
      <path d="M187 25q13-12 26 0L389 196q8 24-16 24H27q-24 0-16-24z" fill="url(#g-fire-r)" ${FIRE_INK}/>${FIRE_SCALLOP([[92,140,3,40],[138,92,5,43.2],[184,50,7,42.9]],'#D9548A')}
      <path d="M176 52L64 160" stroke="#FFD3E3" stroke-width="10" stroke-linecap="round" opacity=".9"/>
      <circle cx="200" cy="138" r="46" fill="#FFFDF7" ${FIRE_INK}/>
      <g ${FIRE_INK}><rect x="64" y="226" width="128" height="112" rx="20" fill="#FFFDF7"/><rect x="210" y="226" width="128" height="112" rx="20" fill="#FFFDF7"/></g>
      ${FIRE_BOX(62,340,132,'#7FD8BC')+FIRE_BOX(208,340,132,'#7FD8BC')}
      <path d="M162 430V386q0-40 38-40t38 40v44z" fill="url(#g-fire-d)" ${FIRE_INK}/><path d="M200 396c-13-16-34-4-24 12 5 8 24 18 24 18s19-10 24-18c10-16-11-28-24-12z" transform="translate(50 92) scale(.75)" fill="#FFF3F8"/><circle cx="225" cy="396" r="5" fill="#FFD35C" stroke="#2F3A68" stroke-width="3"/>`
  },
  // 蛋糕店
  bakery:{
    win:[[66,146,76,88,'50% 50% 12% 12%'],[162,146,76,88,'50% 50% 12% 12%'],[258,146,76,88,'50% 50% 12% 12%']],
    spots:[[104,222],[200,230],[298,230],[70,128],[330,128],[200,106],[166,376],[290,352],[346,276],[214,312]],
    svg:()=>`<defs>${FIRE_GRAD('w','#F2FFF8','#C5F1DE')+FIRE_GRAD('d','#FFD9A8','#F2B27C')}</defs>
      ${ASSETS.cupcake.img?`<image href="${ASSETS.cupcake.img}" x="142" y="-12" width="116" height="116"/>`:''}
      <rect x="46" y="96" width="308" height="334" rx="12" fill="url(#g-fire-w)" ${FIRE_INK}/><path d="M334 134V396" stroke="#A6E0C8" stroke-width="12" stroke-linecap="round"/>
      <rect x="28" y="82" width="344" height="38" rx="14" fill="#7FD8BC" ${FIRE_INK}/><path d="M46 94h190" stroke="#C9F5E6" stroke-width="8" stroke-linecap="round"/>
      <g ${FIRE_INK} fill="#FFFDF7"><path d="M54 246V186q0-52 50-52t50 52v60z"/><path d="M150 246V186q0-52 50-52t50 52v60z"/><path d="M246 246V186q0-52 50-52t50 52v60z"/></g>
      <g ${FIRE_INK} fill="#FFB3CF"><rect x="50" y="238" width="108" height="16" rx="8"/><rect x="146" y="238" width="108" height="16" rx="8"/><rect x="242" y="238" width="108" height="16" rx="8"/></g>
      <rect x="70" y="316" width="140" height="84" rx="12" fill="#BFE9FF" ${FIRE_INK}/><path d="M84 330l26 0-20 34z" fill="#fff" opacity=".7"/>
      <g ${FIRE_INK} stroke-width="5"><path d="M92 396v-22h36v22z" fill="#FFE0B5"/><path d="M88 376q22-30 44 0z" fill="#FF9EC0"/><path d="M152 396v-26h40v26z" fill="#C9B5FF"/><path d="M148 372q24-26 48 0z" fill="#FFFDF7"/><circle cx="110" cy="358" r="6" fill="#FF5A7A"/><circle cx="172" cy="356" r="6" fill="#FF5A7A"/></g>
      <path d="M242 430V330q0-12 12-12h62q12 0 12 12v100z" fill="url(#g-fire-d)" ${FIRE_INK}/><rect x="258" y="334" width="54" height="44" rx="10" fill="#FFF6E0" ${FIRE_INK} stroke-width="5"/><circle cx="312" cy="398" r="5" fill="#FFD35C" stroke="#2F3A68" stroke-width="3"/>
      <g ${FIRE_INK}>${[0,1,2,3,4,5,6,7].map(i=>`<path d="M${40+i*40} 264h40v40q0 20-20 20t-20-20z" fill="${i%2?'#FFFDF7':'#FF9EC0'}"/>`).join('')}<rect x="34" y="256" width="332" height="16" rx="8" fill="#F0709F"/></g>`
  },
  // 農場穀倉
  barn:{
    win:[[156,122,88,76,'46% 46% 10% 10%'],[76,246,86,76,'12%'],[238,246,86,76,'12%']],
    spots:[[200,100],[122,220],[290,238],[164,334],[284,322],[206,226],[338,300],[84,160],[318,180],[300,408]],
    svg:()=>`<defs>${FIRE_GRAD('w','#FF9C8C','#EE7267')+FIRE_GRAD('d','#FFE9CF','#F7CFA2')}</defs>
      <path d="M54 430V208L108 104 200 48 292 104 346 208V430z" fill="url(#g-fire-w)" ${FIRE_INK}/>
      <g stroke="#D95B55" stroke-width="5" stroke-linecap="round"><path d="M92 220V420M128 340V420M308 220V420M272 340V420M200 210V290M160 210V240M240 210V240"/></g>
      <path d="M200 18q8-4 16 2l96 58q6 4 9 10l56 116q6 14-8 20l-10 4q-12 4-18-8L290 108 200 56 110 108 59 220q-6 12-18 8l-10-4q-14-6-8-20L79 88q3-6 9-10l96-58q8-5 16-2z" fill="#FFF6E6" ${FIRE_INK}/><path d="M186 36L98 88 40 206" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>
      <path d="M142 210V168q0-58 58-58t58 58v42z" fill="#FFFDF7" ${FIRE_INK}/>
      <g fill="#FFFDF7" ${FIRE_INK}><rect x="64" y="234" width="110" height="100" rx="16"/><rect x="226" y="234" width="110" height="100" rx="16"/></g>
      <g ${FIRE_INK}><rect x="136" y="346" width="128" height="84" rx="10" fill="url(#g-fire-d)"/><path d="M200 346v84M136 354l64 70M264 354l-64 70" fill="none" stroke-width="5"/></g>
      <g transform="translate(330 380)"><path d="M-34 50q-6-52 34-52t34 52z" fill="#FFDF7E" ${FIRE_INK} stroke-width="5"/><path d="M-18 44q4-28 18-36M4 46q2-22 10-32M20 46q0-12 2-18" fill="none" stroke="#D9A63C" stroke-width="4" stroke-linecap="round"/></g>`
  },
  // 海邊燈塔小屋
  lighthouse:{
    win:[[64,292,74,74,'50%'],[158,292,74,74,'50%'],[268,172,62,78,'50% 50% 12% 12%'],[262,300,74,78,'50% 50% 12% 12%']],
    spots:[[300,130],[300,262],[126,272],[206,296],[300,392],[146,206],[168,392],[242,180],[356,330],[236,402]],
    svg:()=>`<defs>${FIRE_GRAD('w','#FFFFFF','#E3F3FF')+FIRE_GRAD('r','#8FC9FF','#4E9CE8')}</defs>
      <path d="M228 430L258 112h84l30 318z" fill="#FFFDF7" ${FIRE_INK}/><path d="M251 180h98l6 62H245zM240 300h120l6 62H234z" fill="#FF8F9C"/><path d="M330 120l24 296" stroke="#2F3A68" stroke-width="10" opacity=".1"/><path d="M228 430L258 112h84l30 318z" fill="none" ${FIRE_INK}/>
      <rect x="262" y="58" width="76" height="46" rx="8" fill="#FFF2A8" ${FIRE_INK}/><path d="M282 58v46M318 58v46" stroke="#2F3A68" stroke-width="5"/><rect x="244" y="98" width="112" height="22" rx="10" fill="#7FB8F0" ${FIRE_INK}/><path d="M254 62q10-50 46-50t46 50z" fill="#FF7F92" ${FIRE_INK}/><circle cx="300" cy="10" r="8" fill="#FFD35C" ${FIRE_INK} stroke-width="5"/>
      <g fill="#FFFDF7" ${FIRE_INK}><path d="M256 262V206q0-46 43-46t43 46v56z"/><path d="M250 390V336q0-48 49-48t49 48v54z"/></g>
      <rect x="34" y="256" width="224" height="174" rx="12" fill="url(#g-fire-w)" ${FIRE_INK}/><g stroke="#C6E2F7" stroke-width="5" stroke-linecap="round"><path d="M46 276h200M46 382h200M46 408h200"/></g>
      <path d="M146 168q8-6 16 0l106 84q8 18-12 18H36q-20 0-12-18z" fill="url(#g-fire-r)" ${FIRE_INK}/>${FIRE_SCALLOP([[206,118,2,36],[240,72,4,39]],'#2F78C4')}<path d="M140 188L62 248" stroke="#CBE7FF" stroke-width="8" stroke-linecap="round"/>
      <g fill="#FFFDF7" ${FIRE_INK}><circle cx="101" cy="329" r="46"/><circle cx="195" cy="329" r="46"/></g>
      <path d="M122 430v-24q0-20 26-20t26 20v24z" fill="#FFC36B" ${FIRE_INK}/><circle cx="164" cy="414" r="4" fill="#2F3A68"/>`
  },
  // 夜晚城堡
  castle:{
    win:[[58,232,60,76,'50% 50% 10% 10%'],[158,236,84,86,'50% 50% 10% 10%'],[282,232,60,76,'50% 50% 10% 10%']],
    spots:[[88,208],[312,222],[200,214],[160,342],[312,314],[236,318],[84,122],[316,128],[344,404],[262,404]],
    svg:()=>`<defs>${FIRE_GRAD('w','#FBF3FF','#DCCBF7')+FIRE_GRAD('r','#FF9EC8','#D9669F')+FIRE_GRAD('d','#B98CE8','#8A5FC4')}</defs>
      <path d="M200 120V58" ${FIRE_INK}/><path d="M203 60q24-12 46 2-12 10 0 20-22-10-46 2z" fill="#FFD35C" ${FIRE_INK} stroke-width="5"/>
      <path d="M104 430V176h30v-26q0-8 8-8h24q8 0 8 8v22h52v-22q0-8 8-8h24q8 0 8 8v26h30v254z" fill="url(#g-fire-w)" ${FIRE_INK}/>
      <path d="M128 200h144" stroke="#C3A9EA" stroke-width="7" stroke-linecap="round"/>
      ${[[24,0],[248,0]].map(([x])=>`<g transform="translate(${x})"><rect x="8" y="176" width="112" height="254" rx="12" fill="url(#g-fire-w)" ${FIRE_INK}/><path d="M106 214V404" stroke="#C3A9EA" stroke-width="10" stroke-linecap="round"/><path d="M58 30q6-10 12 0l62 138q6 18-12 18H8q-18 0-12-18z" fill="url(#g-fire-r)" ${FIRE_INK}/>${FIRE_SCALLOP([[104,36,2,30],[146,18,3,30]],'#C2508A')}<path d="M54 62L22 138" stroke="#FFD3E6" stroke-width="8" stroke-linecap="round"/><circle cx="64" cy="20" r="9" fill="#FFD35C" ${FIRE_INK} stroke-width="5"/></g>`).join('')}
      <g fill="#FFFDF7" ${FIRE_INK}><path d="M48 320V262q0-42 40-42t40 42v58z"/><path d="M146 334V276q0-52 54-52t54 52v58z"/><path d="M272 320V262q0-42 40-42t40 42v58z"/></g>
      <path d="M158 430v-34q0-44 42-44t42 44v34z" fill="url(#g-fire-d)" ${FIRE_INK}/><path d="M180 366v60M200 358v68M220 366v60" stroke="#6E47A8" stroke-width="5"/><circle cx="226" cy="404" r="5" fill="#FFD35C" stroke="#2F3A68" stroke-width="3"/>`
  },
  // 雪地木屋
  cabin:{
    win:[[164,122,72,66,'46% 46% 10% 10%'],[72,252,98,82,'14%'],[230,252,98,82,'14%']],
    spots:[[200,112],[104,218],[298,226],[164,334],[280,330],[200,246],[346,280],[92,150],[314,120],[312,404]],
    svg:()=>`<defs>${FIRE_GRAD('w','#E7B98B','#C98E5F')+FIRE_GRAD('r','#FFFFFF','#DCEBFA')}</defs>
      <rect x="72" y="60" width="48" height="120" rx="6" fill="#C9C3DC" ${FIRE_INK}/><path d="M62 62q0-22 34-22t34 22q0 12-12 12H74q-12 0-12-12z" fill="#fff" ${FIRE_INK}/>
      <rect x="48" y="190" width="304" height="240" rx="14" fill="url(#g-fire-w)" ${FIRE_INK}/><g stroke="#A66E43" stroke-width="5" stroke-linecap="round"><path d="M62 238H338M62 278H338M62 318H338M62 358H338M62 398H338"/></g>
      <path d="M70 220L200 88 330 220z" fill="#D9A273" ${FIRE_INK}/>
      <path d="M186 32q14-14 28 0L392 208q10 22-10 32-12 5-20-6-9 18-24 10-12-6-18-20L200 108 80 224q-6 14-18 20-15 8-24-10-8 11-20 6-20-10-10-32z" fill="url(#g-fire-r)" ${FIRE_INK}/><path d="M180 58L48 186" stroke="#fff" stroke-width="12" stroke-linecap="round"/><path d="M232 84l104 104" stroke="#C4DAF0" stroke-width="10" stroke-linecap="round"/>
      <path d="M152 198V164q0-52 48-52t48 52v34z" fill="#FFFDF7" ${FIRE_INK}/>
      <g fill="#FFFDF7" ${FIRE_INK}><rect x="60" y="240" width="122" height="106" rx="16"/><rect x="218" y="240" width="122" height="106" rx="16"/></g>
      <g fill="#fff" ${FIRE_INK} stroke-width="5"><path d="M52 352q0-14 14-14h110q14 0 14 14 0 10-10 10-8 10-18 2-12 10-24 0-12 8-22 0-12 8-22-2-10 6-20-4-22 4-22-6z"/><path d="M210 352q0-14 14-14h110q14 0 14 14 0 10-10 10-8 10-18 2-12 10-24 0-12 8-22 0-12 8-22-2-10 6-20-4-22 4-22-6z"/></g>
      <path d="M160 430v-36q0-12 12-12h56q12 0 12 12v36z" fill="#FF8F86" ${FIRE_INK}/><circle cx="200" cy="404" r="14" fill="#7FCB8C" ${FIRE_INK} stroke-width="5"/><circle cx="200" cy="404" r="5" fill="#FFF3F0"/>
      <path d="M36 430q4-22 34-16 14-16 34 0 18-8 26 16z" fill="#fff" ${FIRE_INK} stroke-width="5"/><path d="M270 430q6-24 34-14 18-18 36 4 22-4 26 10z" fill="#fff" ${FIRE_INK} stroke-width="5"/>`
  }
};
// 地點：房子＋天空、遠山、草地、馬路、樹的顏色
const FIRE_PLACES=[
  {house:'cottage',sky:['#8FD6FF','#E6F8FF'],far:'#B5E9BD',mid:'#94DA9E',lawn:['#A9E48D','#86CC72'],walk:'#EDE7F5',road:'#8E97C0',line:'#FFF3C9',tree:'round',leaf:['#7FD08A','#5DB871'],back:'hills',orb:'sun'},
  {house:'bakery',sky:['#FFB79B','#FFF1D2'],far:'#F3B6C1',mid:'#E79FB4',lawn:['#FFE3BF','#F6CFA0'],walk:'#FFF4E6',road:'#A898BE',line:'#FFF6E0',tree:'round',leaf:['#FFB3CF','#F28FB5'],back:'city',orb:'sun'},
  {house:'barn',sky:['#9EDCFF','#FFF9DD'],far:'#F8E39A',mid:'#F0D175',lawn:['#C6E68A','#A5D06C'],walk:'#F3DFC0',road:'#CFAE8B',line:'#F3DFC0',tree:'round',leaf:['#FFC07A','#F09C56'],back:'hills',orb:'sun'},
  {house:'lighthouse',sky:['#7CD3FF','#DDF7FF'],far:'#6FD0E8',mid:'#4DBBDD',lawn:['#FBEBC0','#F0D59A'],walk:'#FFF8E3',road:'#BCAED2',line:'#FFFDF7',tree:'palm',leaf:['#7FD08A','#4FB06A'],back:'sea',orb:'sun'},
  {house:'castle',sky:['#3A3A8C','#B79BE8'],far:'#8A7FD6',mid:'#7468C4',lawn:['#8E8BDD','#7370C6'],walk:'#B9B2EA',road:'#5F5CA6',line:'#FFE9A8',tree:'round',leaf:['#8C7BDC','#6E5CC4'],back:'hills',orb:'moon'},
  {house:'cabin',sky:['#A9D8FF','#F2FAFF'],far:'#E3F0FB',mid:'#D0E4F5',lawn:['#FFFFFF','#DDEBF8'],walk:'#EEF5FC',road:'#AFC0DC',line:'#FFFFFF',tree:'pine',leaf:['#7CC2A0','#5AA586'],back:'hills',orb:'sun'}
];
const FIRE_PETS=['cat','rabbit','bear','panda','chick','pig','monkey','frog','lion','dog'];
const FIRE_FLOWERS=['flower_tulip','flower_daisy','flower_rose'];

/* ---------- 街景 ---------- */
function fireTree(kind,x,y,s,leaf,snow){
  const ink='stroke="#2F3A68" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const inner=kind==='palm'?`<path d="M-6 0Q-12-50 6-96l14 2Q2-50 10 0z" fill="#D9A273" ${ink}/><g fill="${leaf[0]}" ${ink}><path d="M12-96q-50-30-70 14 34-18 70-14z"/><path d="M12-96q50-34 72 10-36-18-72-10z"/><path d="M12-96q-34-58-60-40 34 10 60 40z"/><path d="M12-96q34-56 62-36-36 8-62 36z"/></g><circle cx="6" cy="-90" r="8" fill="#B97C4C" ${ink}/><circle cx="20" cy="-90" r="8" fill="#B97C4C" ${ink}/>`
    :kind==='pine'?`<rect x="-8" y="-22" width="16" height="24" fill="#B98358" ${ink}/><g fill="${leaf[0]}" ${ink}><path d="M-50-18L0-74 50-18q-50 16-100 0z"/><path d="M-40-54L0-104 40-54q-40 14-80 0z"/><path d="M-28-86L0-132 28-86q-28 10-56 0z"/></g><g fill="#fff"><path d="M-28-86L0-132 28-86q-14-2-20-12-8 12-14 0-8 10-22 12z"/><path d="M-40-54q18-2 26-16 8 14 16 2 8 12 14 0 8 12 24 14-40 14-80 0z" opacity=".95"/></g>`
    :`<path d="M-9 2Q-4-30-8-52h16q-4 22 1 54z" fill="#C08A60" ${ink}/><path d="M-12-40q-38 4-38-30 0-22 22-28 0-34 30-34t32 32q24 6 22 30-2 32-38 30z" fill="${leaf[0]}" ${ink}/><path d="M34-60q8 14-10 16-34 4-56-2 18 2 34-4 26 4 32-10z" fill="${leaf[1]}" opacity=".7"/><path d="M-34-74q2-20 22-22" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".55"/>${snow?'':`<g fill="#FF8FA8" stroke="#2F3A68" stroke-width="2.5"><circle cx="-16" cy="-64" r="5"/><circle cx="16" cy="-84" r="5"/><circle cx="26" cy="-58" r="5"/></g>`}`;
  return `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
}
// 整條街：天空、遠景、草地、人行道、馬路、消防栓。g 是版面數字（螢幕座標）
function fireScene(p,g){
  const {W,H,gy,roadY,hx,hw}=g,ink='stroke="#2F3A68" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"',cx=hx+hw/2,hz=gy-hw*.12,k=Math.min(1.5,hw/330);
  const orb=p.orb==='moon'?`<g transform="translate(${W*.84} ${g.top+36})"><circle r="${30*k}" fill="#FFF3C4" ${ink}/><circle cx="${-9*k}" cy="${-7*k}" r="${6*k}" fill="#F0DC9A"/><circle cx="${9*k}" cy="${9*k}" r="${4*k}" fill="#F0DC9A"/></g>`
    :`<g transform="translate(${W*.86} ${g.top+38})"><circle r="${44*k}" fill="#FFE9A0" opacity=".45"/><circle r="${29*k}" fill="#FFDB6B" ${ink}/><path d="M${-16*k} ${-8*k}q${6*k}-${12*k} ${18*k}-${11*k}" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
  let sky='',back='';
  if(p.orb==='moon')for(let i=0;i<26;i++){const x=(i*97.3)%W,y=12+(i*53.7)%Math.max(60,hz-80);sky+=`<circle cx="${x}" cy="${y}" r="${1.2+i%3*.7}" fill="#FFF6D0" opacity="${.5+i%2*.4}"/>`}
  if(p.back==='city'){
    for(let i=0,x=-10;x<W+20;i++){const w=46+(i*37)%34,h=70+(i*61)%110;back+=`<path d="M${x} ${hz+20}V${hz-h}q0-8 8-8h${w-16}q8 0 8 8V${hz+20}z" fill="${i%2?p.far:p.mid}"/>`;for(let r=0;r<Math.floor(h/34);r++)back+=`<rect x="${x+w*.22}" y="${hz-h+14+r*30}" width="${w*.2}" height="13" rx="3" fill="#FFF1C4" opacity=".75"/><rect x="${x+w*.58}" y="${hz-h+14+r*30}" width="${w*.2}" height="13" rx="3" fill="#FFF1C4" opacity=".55"/>`;x+=w+4}
  }else if(p.back==='sea'){
    back=`<rect x="0" y="${hz-hw*.2}" width="${W}" height="${hw*.4}" fill="${p.far}"/><path d="M0 ${hz-hw*.2}${'q20 -8 40 0 t40 0'.repeat(Math.ceil(W/80)+1)}V${hz+40}H0z" fill="${p.mid}" opacity=".5" transform="translate(0 ${hw*.08})"/><g stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"><path d="M${W*.06} ${hz-hw*.12}h30M${W*.8} ${hz-hw*.1}h36M${W*.5} ${hz-hw*.16}h24"/></g><g transform="translate(${W*.1} ${hz-hw*.19}) scale(${k*.8})"><path d="M-26 0h52q-6 18-20 18h-14q-14 0-18-18z" fill="#FF9EAE" ${ink}/><path d="M2-4V-46q26 14 26 38z" fill="#FFFDF7" ${ink}/><path d="M-4-4V-36q-20 12-20 28z" fill="#FFE6A8" ${ink}/></g>`;
  }else back=`<path d="M0 ${hz+30}V${hz-hw*.16}q${W*.16}-${hw*.2} ${W*.34}-${hw*.04}t${W*.36}-${hw*.04}T${W} ${hz-hw*.2}V${hz+30}z" fill="${p.far}"/><path d="M0 ${hz+30}V${hz-hw*.05}q${W*.2}-${hw*.12} ${W*.42} 0t${W*.58}-${hw*.04}V${hz+30}z" fill="${p.mid}"/>`;
  // 圍籬
  let fence='';
  for(let x=-4;x<W;x+=26*k)fence+=`<path d="M${x} ${gy-4}v-${30*k}l${7*k}-${9*k} ${7*k} ${9*k}v${30*k}z" fill="#FFFDF7" stroke="#2F3A68" stroke-width="3" stroke-linejoin="round"/>`;
  fence=`<path d="M0 ${gy-24*k}H${W}M0 ${gy-11*k}H${W}" stroke="#2F3A68" stroke-width="9"/><path d="M0 ${gy-24*k}H${W}M0 ${gy-11*k}H${W}" stroke="#FFFDF7" stroke-width="4.5"/>`+fence;
  let tufts='';
  for(let i=0;i<9;i++){const x=(i*61.7+18)%W,y=gy+8+(i*17)%Math.max(8,roadY-gy-26);tufts+=`<path d="M${x-6} ${y}q2-9 4-9t2 9q2-13 4-13t2 13" stroke="#2F3A68" stroke-width="3" fill="none" stroke-linecap="round" opacity=".28"/>`}
  // 房子前面的院子夠大：石頭小路、花叢
  const yard=roadY-14-gy;let garden='';
  if(yard>44){
    const n=Math.max(2,Math.round(yard/34));
    for(let i=0;i<n;i++){const t=(i+.6)/n;garden+=`<ellipse cx="${cx+(i%2?20:-4)*k+i*9*k}" cy="${gy+4+(yard-8)*t}" rx="${(17+7*t)*k}" ry="${(7+3*t)*k}" fill="${p.walk}" stroke="#2F3A68" stroke-width="2.5" opacity=".85"/>`}
    const bush=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-34 2q-12-16 6-22 2-18 20-14 14-10 24 4 18 0 18 18 8 10-4 14z" fill="${p.leaf[0]}" ${ink}/><g stroke="#2F3A68" stroke-width="2.5">${[[-18,-8],[2,-20],[20,-8],[0,-2]].map(([a,b],i)=>`<circle cx="${a}" cy="${b}" r="6" fill="${i%2?'#FFFDF7':c}"/>`).join('')}</g></g>`;
    const s=Math.min(1.5,yard/70);
    garden+=bush(W*.9,gy+yard*.5,s,'#FF9EC0')+bush(W*.1,gy+yard*.46,s*.9,'#FFD35C')+bush(W*.74,gy+yard*.86,s*.8,'#C9B5FF');
  }
  let dash='';
  for(let x=-20;x<W;x+=62)dash+=`<rect x="${x}" y="${(roadY+H)/2+4}" width="36" height="7" rx="3.5" fill="${p.line}" opacity=".9"/>`;
  const hyd=`<g transform="translate(${g.hyd.x} ${g.hyd.y}) scale(${g.hyd.s})"><ellipse cy="2" rx="34" ry="8" fill="#2F3A68" opacity=".18"/><rect x="-26" y="-12" width="52" height="14" rx="5" fill="#E24B4B" ${ink}/><path d="M-18-10V-56q0-18 18-18t18 18v46z" fill="#FF6B62" ${ink}/><path d="M-10-18V-54" stroke="#FFB3AB" stroke-width="7" stroke-linecap="round"/><rect x="-24" y="-62" width="48" height="10" rx="5" fill="#FFD35C" ${ink}/><rect x="-33" y="-42" width="16" height="18" rx="5" fill="#FFD35C" ${ink}/><rect x="17" y="-42" width="16" height="18" rx="5" fill="#FFD35C" ${ink}/><circle cy="-33" r="8" fill="#FFD35C" ${ink}/><path d="M-6-74q0-10 6-10t6 10z" fill="#FFD35C" ${ink}/></g>`;
  const trees=g.wide?fireTree(p.tree,hx-hw*.28,gy-2,k*.95,p.leaf)+fireTree(p.tree,Math.min(W-30,hx+hw*1.16),gy-2,k*1.15,p.leaf)+fireTree(p.tree,hx-hw*.72,gy-6,k*.75,p.leaf)
    :fireTree(p.tree,Math.max(16,hx+hw*.02),gy-6,k*.9,p.leaf)+fireTree(p.tree,Math.min(W-14,hx+hw*.99),gy-6,k*1.05,p.leaf);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><defs><linearGradient id="g-fire-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${p.sky[0]}"/><stop offset="1" stop-color="${p.sky[1]}"/></linearGradient><linearGradient id="g-fire-lawn" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${p.lawn[0]}"/><stop offset="1" stop-color="${p.lawn[1]}"/></linearGradient></defs>
    <rect width="${W}" height="${hz+40}" fill="url(#g-fire-sky)"/>${sky+orb+back}
    <rect x="0" y="${hz+18}" width="${W}" height="${H-hz}" fill="url(#g-fire-lawn)"/>${trees+fence+tufts+garden}
    <ellipse cx="${cx}" cy="${gy+2}" rx="${hw*.5}" ry="${hw*.035}" fill="#2F3A68" opacity=".16"/>
    <rect x="0" y="${roadY-14}" width="${W}" height="16" fill="${p.walk}"/><path d="M0 ${roadY-14}H${W}" stroke="#2F3A68" stroke-width="3.5" opacity=".55"/><rect x="0" y="${roadY+2}" width="${W}" height="${H-roadY}" fill="${p.road}"/><path d="M0 ${roadY+2}H${W}" stroke="#2F3A68" stroke-width="5"/><path d="M0 ${roadY+9}H${W}" stroke="#2F3A68" stroke-width="7" opacity=".14"/>${dash+hyd}</svg>`;
}

let firePlace=Math.floor(Math.random()*FIRE_PLACES.length);
GAMES.fire=function(stage,L,done){
  const lv=fireLevel(L),g=gen,place=FIRE_PLACES[firePlace=(firePlace+1)%FIRE_PLACES.length],house=FIRE_HOUSES[place.house];
  const root=div('g-fire'),view=div('g-fire-view'),back=div('g-fire-back'),box=div('g-fire-house'),haze=div('g-fire-haze');
  const clouds=[0,1,2].map(i=>{const c=div('g-fire-cloud');c.style.setProperty('--i',i);c.innerHTML='<svg viewBox="0 0 120 64" aria-hidden="true"><path d="M26 58Q4 58 4 40 4 25 20 24 22 6 44 6 60 6 66 20 92 10 98 34 116 36 115 48 113 58 98 58z" fill="#fff" stroke="#2F3A68" stroke-width="4" stroke-linejoin="round"/><path d="M24 38q2-10 14-10" stroke="#DCEBFA" stroke-width="5" fill="none" stroke-linecap="round"/></svg>';return c});
  const valid=()=>g===gen&&root.isConnected;
  box.innerHTML=`<svg viewBox="0 0 400 440" aria-hidden="true">${house.svg()}</svg>`;
  const pets=pick(FIRE_PETS,house.win.length);
  // 窗戶：燒的時候裡面紅紅的，熄一團就開一扇，小動物探出頭
  const wins=house.win.map(([x,y,w,h,r],i)=>{
    const el=div('g-fire-win');
    el.style.cssText=`left:${x/4}%;top:${y/4.4}%;width:${w/4}%;height:${h/4.4}%;border-radius:${r}`;
    el.innerHTML=`<i class="g-fire-pane"></i><span class="g-fire-pet">${art(pets[i])}</span>`;
    box.append(el);return {el,id:pets[i],cx:x+w/2,cy:y+h/2,open:false};
  });
  view.append(back,...clouds,box,haze);root.append(view);stage.append(root);
  const C=FX.canvas(view,'g-fire-canvas'),ctx=C.ctx;

  /* ---------- 狀態 ---------- */
  let geo=null,now=0,finished=false,late=lv.late,relights=lv.relight,pending=0,total=0,outs=0;
  const flames=[],parts=[],guests=[],plants=[];
  const truck={k:0,lift:0,bump:0,aim:-1.28,honk:0};
  const jet={until:0,head:0,tail:1,x:0,y:0,tx:0,ty:0,tick:0,kick:0,live:false};
  const hyd={t:0};
  const pointers=new Map();
  const burning=()=>flames.filter(f=>f.hp>0),muddy=()=>flames.filter(f=>f.mud>0);
  const ready=()=>truck.lift>=1;
  const ignite=(spot,hits,delay=0)=>{const f={spot,hp:hits,max:hits,mud:0,wash:0,ma:0,s:0,vs:0,t:-delay,hit:0,soot:0,seed:Math.random()*9,out:0,smoke:Math.random()*.4};flames.push(f);total++;return f};
  fireSpots(house.spots,lv.flames).forEach((s,i)=>ignite(s,lv.hits,.15+i*.12));
  // 火團多的時候小一點
  const size=()=>geo.hw*(lv.flames+Math.min(1,lv.late)>6?.235:lv.flames>4?.255:.29);
  const at=s=>({x:geo.hx+s[0]/400*geo.hw,y:geo.hy+s[1]/440*geo.hh});
  const body=f=>{const p=at(f.spot),r=size()*(.5+.5*f.hp/f.max);return {x:p.x,y:p.y-r*.45,r:r*.5,f}};

  /* ---------- 粒子（水珠、蒸氣、煙、火星）---------- */
  const puffs={};
  const puff=(c)=>{if(puffs[c])return puffs[c];const k=document.createElement('canvas');k.width=k.height=64;const x=k.getContext('2d'),gr=x.createRadialGradient(32,32,4,32,32,31);gr.addColorStop(0,c+'E0');gr.addColorStop(.72,c+'C8');gr.addColorStop(1,c+'00');x.fillStyle=gr;x.fillRect(0,0,64,64);return puffs[c]=k};
  const softs={},soft=c=>{if(softs[c])return softs[c];const k=document.createElement('canvas');k.width=k.height=64;const x=k.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,c+'F0');gr.addColorStop(.5,c+'80');gr.addColorStop(1,c+'00');x.fillStyle=gr;x.fillRect(0,0,64,64);return softs[c]=k};
  const addPart=p=>{if(parts.length>190)parts.shift();p.t=0;parts.push(p)};
  const steam=(x,y,n,c='#FFFFFF',s=16)=>{for(let i=0;i<n;i++)addPart({kind:'puff',c,x:x+(Math.random()-.5)*s*2,y:y+(Math.random()-.5)*s,vx:(Math.random()-.5)*40+10,vy:-50-Math.random()*70,g:0,r:s*(.7+Math.random()*.6),grow:1.2,life:.6+Math.random()*.5,a:.55})};
  const drops=(x,y,n,v=190)=>{for(let i=0;i<n;i++){const a=-Math.PI*Math.random(),s=v*(.4+Math.random()*.8);addPart({kind:'drop',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-30,g:620,r:2.5+Math.random()*4,grow:-.4,life:.45+Math.random()*.35,a:1})}};
  const ember=(x,y)=>addPart({kind:'ember',x,y,vx:(Math.random()-.5)*36,vy:-60-Math.random()*70,g:-30,r:2+Math.random()*2.6,grow:-.7,life:.8+Math.random()*.6,a:1});

  /* ---------- 版面（螢幕座標）---------- */
  function relayout(){
    const b=root.getBoundingClientRect(),W=b.width,top=b.top,bottom=b.bottom,H=innerHeight;
    if(W<10||b.height<10)return;
    const wide=W>b.height*1.15;
    let tw,roadY,gy,hw,hh,hx;
    if(wide){
      tw=Math.min(W*.33,b.height*.66,420);roadY=bottom-Math.max(36,tw*.17);gy=roadY-18;
      hh=gy-top+12;hw=Math.min(W*.5,hh/1.1);hh=hw*1.1;hx=Math.max(tw*.98,W*.66-hw/2);hx=Math.min(hx,W-hw-10);
    }else{
      tw=Math.min(W*.62,b.height*.36,340);roadY=bottom-tw*.4;gy=roadY-20;
      hw=Math.min(W*.955,(gy-top-8)/1.1,820);hh=hw*1.1;hx=(W-hw)/2;
    }
    // 房子上面還有空位就讓草地高一點、房子往上一點，畫面才不會空
    const spare=wide?0:Math.max(0,gy-hh-top-Math.min(70,b.height*.09));gy-=spare*.68;
    const hy=gy-hh*(430/440);
    geo={W,H,top,bottom,wide,tw,roadY,gy,hw,hh,hx,hy,tx:wide?Math.max(10,W*.03):8,ty:bottom-16-tw*.872,
      hyd:wide?{x:W-34,y:bottom-14,s:.62}:{x:W*.8,y:bottom-tw*.1,s:Math.min(1.5,tw/230)}};
    if(wide)geo.hyd.x=Math.min(W-34,hx+hw*.95);
    back.innerHTML=fireScene(place,geo);
    box.style.cssText=`left:${hx}px;top:${hy}px;width:${hw}px;height:${hh}px`;
    clouds.forEach((c,i)=>{const w=Math.min(130,W*.24)*(1-i*.16);c.style.cssText=`--i:${i};width:${w}px;left:${[.06,.46,.7][i]*W}px;top:${top+[6,26,64][i]*(wide?.5:1)}px`;c.hidden=place.orb==='moon'&&i>0});
    C.fit();
  }

  /* ---------- 雲梯和水柱 ---------- */
  const truckX=()=>geo.tx-(1-truck.k)*(geo.tx+geo.tw*1.15);
  const pivot=()=>({x:truckX()+geo.tw*.177,y:geo.ty+geo.tw*.312+truck.bump});
  const armLen=()=>geo.tw*(.62+.08*truck.lift);
  const armAngle=()=>-.165+(truck.aim+.165)*truck.lift;
  const nozzle=()=>{const p=pivot(),a=armAngle(),l=armLen()+geo.tw*.06;return {x:p.x+Math.cos(a)*l,y:p.y+Math.sin(a)*l}};
  // 手指旁邊有火就對準那團火
  const dirt=f=>{const p=at(f.spot),r=size()*.4;return {x:p.x,y:p.y-r*.75,r,f}};
  const aimAt=(x,y)=>{
    const f=fireNear(burning().filter(f=>f.t>0).map(body),x,y);if(f)return {x:f.x,y:f.y+f.r*.3,f:f.f};
    const m=fireNear(muddy().map(dirt),x,y,14);return m?{x:m.x,y:m.y,m:m.f}:{x,y};
  };
  function spray(x,y){
    const t=aimAt(x,y);
    if(!jet.live){jet.head=0;jet.tail=0;jet.x=t.x;jet.y=t.y;jet.live=true}
    jet.tx=t.x;jet.ty=t.y;jet.tail=0;jet.until=now+.4;jet.kick=1;jet.tick=0;
    noise(.3,{type:'bandpass',from:700,to:1900,q:1.1,vol:.09});buzz(15);
    FX.ring([x,y],{color:'#BFE9FF',r:34,w:6,life:.35});
    FX.after(90,()=>strike(x,y));
  }
  // 水打到什麼：火、地上（長出小花）、其他（濺開）
  function strike(x,y){
    if(finished)return;
    const t=aimAt(x,y);
    if(t.f){hitFlame(t.f);return}
    if(t.m){washOff(t.m);return}
    sfx.drip();drops(x,y,5);
    if(y>geo.gy-6&&y<geo.bottom-24&&plants.length<12&&!plants.some(p=>Math.hypot(p.x-x,p.y-y)<38)&&!(x<geo.tx+geo.tw&&y>geo.ty+geo.tw*.4)){
      plants.push({x,y,s:0,id:FIRE_FLOWERS[plants.length%3]});sfx.note(plants.length%8);FX.burst([x,y],{n:6,shape:'dot',colors:['#A9E48D','#FFD35C'],speed:120,size:5});
    }
  }
  function hitFlame(f){
    if(f.hp<=0||finished)return;
    f.hp--;f.hit=1;f.vs-=3.2;
    const b=body(f);
    steam(b.x,b.y-b.r*.6,3,'#FFFFFF',13);drops(b.x,b.y,4);buzz(18);
    FX.burst([b.x,b.y],{n:5,shape:'dot',colors:['#BFE9FF','#FFFFFF','#FFB86B'],speed:170,size:5,life:.5});
    sfx.note(Math.min(11,f.max-f.hp+1),.12);sfx.drip();
    if(f.hp<=0)putOut(f,b);
  }
  // 沖掉黑黑的煙灰，牆壁變乾淨
  function washOff(f){
    f.mud--;f.wash=1;const b=dirt(f);
    sfx.drip();buzz(14);drops(b.x,b.y,6);FX.burst([b.x,b.y],{n:5,shape:'dot',colors:['#FFFFFF','#DDF3FF','#BFE9FF'],speed:130,size:8,g:-60,life:.6});sfx.note(lv.mud-f.mud+2,.1);
    if(f.mud>0)return;
    sfx.sparkle();FX.ring([b.x,b.y],{color:'#FFFFFF',r:size()*.6,w:7});FX.burst([b.x,b.y],{n:9,shape:'star',colors:['#FFFFFF','#FFE08A','#BFE9FF'],speed:170,size:6});
    settle();
  }
  function putOut(f,b){
    f.out=.001;outs++;
    if(!flames.some(o=>o!==f&&o.spot===f.spot&&o.mud>0))f.mud=lv.mud;
    steam(b.x,b.y-b.r*.4,7,'#FFFFFF',15);
    noise(.5,{type:'highpass',from:2600,to:900,vol:.09});sfx.chime(Math.min(7,outs));buzz(30);
    FX.ring([b.x,b.y],{color:'#FFE08A',r:size()*.7,w:9});FX.burst([b.x,b.y],{n:14,shape:'star',colors:['#FFD35C','#FFFDF7','#9FD8FF','#FF9EC0'],speed:270});
    openWindow(b);
    if(late>0&&burning().length<=Math.max(1,lv.flames-2)){late--;spread()}
    const left=burning().length+late+pending;
    if(left){say('還有'+NUMS[left-1]+'個');return}
    if(relights>0){
      relights--;pending++;
      // 超級挑戰：有一團火又燒起來了
      FX.after(800,()=>{pending--;const s=freeSpot();if(!s){settle();return}ignite(s,lv.hits);flare(s);say('又燒起來了！快噴水！')});
      return;
    }
    if(muddy().length)say('把房子沖乾淨');
    settle();
  }
  // 火都滅了、牆也乾淨了才算完成
  function settle(){if(!finished&&!burning().length&&!pending&&!late&&!relights&&!muddy().length)finish()}
  const freeSpot=()=>{const used=burning().map(f=>f.spot);return fireSpots(house.spots,1,used)[0]};
  // 火星跳到別的地方
  function spread(){
    const s=freeSpot();if(!s)return;
    pending++;
    const from=burning()[0],a=from?body(from):{x:geo.hx+geo.hw/2,y:geo.hy+geo.hh*.2},b=at(s);
    FX.fly(art('flame'),[a.x,a.y],[b.x,b.y-size()*.3],{size:size()*.42,arc:70,ms:620,spin:360,then:()=>{pending--;ignite(s,lv.hits);flare(s)}});
  }
  function flare(s){const b=at(s);noise(.4,{type:'lowpass',from:300,to:1400,vol:.14});FX.ring([b.x,b.y-size()*.4],{color:'#FFB04C',r:size()*.7,w:9});FX.burst([b.x,b.y-size()*.3],{n:10,shape:'dot',colors:['#FFB04C','#FF7A3D','#FFE08A'],speed:170,size:6,g:-60})}
  function openWindow(b){
    const w=wins.filter(w=>!w.open).sort((p,q)=>{const a=at([p.cx,p.cy]),c=at([q.cx,q.cy]);return Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(c.x-b.x,c.y-b.y)})[0];
    if(!w)return;
    // 火比窗戶多：平均分配，最後一團熄了才全開
    const need=Math.ceil(outs/(lv.flames+lv.late+lv.relight)*wins.length);
    if(wins.filter(w=>w.open).length>=need)return;
    w.open=true;w.el.classList.add('is-open');FX.after(160,()=>{sfx.bubble();FX.burst(w.el,{n:6,shape:'heart',colors:['#FF7AA8','#FF9EC0'],speed:120,size:6,g:-60})});
  }
  function finish(){
    finished=true;pointers.clear();
    root.classList.add('is-safe');
    wins.forEach((w,i)=>FX.after(i*90,()=>{w.open=true;w.el.classList.add('is-open')}));
    // 小動物從窗戶跳出來，排成一排揮手
    const n=wins.length,x0=geo.wide?geo.hx+geo.hw*.08:geo.W*.36,x1=geo.wide?geo.hx+geo.hw*.95:geo.W*.98,s=Math.min(geo.hw*.26,(x1-x0)/(n-.2)*1.1);
    wins.map((w,i)=>({w,i})).sort((a,b)=>a.w.cx-b.w.cx).forEach(({w},k)=>FX.after(430+k*130,()=>{
      w.el.classList.add('is-gone');const a=at([w.cx,w.cy]);
      guests.push({id:w.id,x0:a.x,y0:a.y+s*.3,x1:x0+s*.4+(x1-x0-s*.8)*k/(n-1),y1:geo.gy+10,s,t:0,land:false,k});sfx.whoosh();
    }));
    FX.after(360,()=>say('火都滅了！謝謝消防車！'));
    FX.after(500,honk);
    FX.after(1150,()=>{sfx.fanfare();for(let i=0;i<3;i++)FX.after(i*160,()=>FX.burst([geo.W*(.25+i*.25),geo.top+60+i%2*50],{n:18,speed:300}))});
    FX.after(2000,done);
  }
  function honk(){truck.honk=1;tone(392,.16,'square',0,.06);tone(494,.16,'square',.18,.06);tone(392,.16,'square',.36,.06);buzz(25)}

  /* ---------- 手指 ---------- */
  const onTruck=(x,y)=>x>truckX()&&x<truckX()+geo.tw&&y>geo.ty+geo.tw*.34&&y<geo.ty+geo.tw*.9;
  const onHyd=(x,y)=>Math.abs(x-geo.hyd.x)<42*geo.hyd.s&&y>geo.hyd.y-92*geo.hyd.s&&y<geo.hyd.y+14;
  root.addEventListener('pointerdown',e=>{
    if(!valid()||finished||!geo)return;
    e.preventDefault();try{root.setPointerCapture(e.pointerId)}catch(_){}
    const x=e.clientX,y=e.clientY,aim=aimAt(x,y),fire=aim.f||aim.m;
    if(!fire&&onTruck(x,y)){honk();FX.ring([x,y],{color:'#FFD35C',r:44});truck.vb=-160;return}
    if(!fire&&onHyd(x,y)){hyd.t=1.1;sfx.pour(500);buzz(20);FX.ring([x,y],{color:'#BFE9FF',r:44});return}
    if(!ready()){truck.hurry=true;sfx.pop();FX.ring([x,y],{color:'#BFE9FF',r:30,w:5});return}
    pointers.delete(e.pointerId);pointers.set(e.pointerId,[x,y]);spray(x,y);
  });
  root.addEventListener('pointermove',e=>{if(pointers.has(e.pointerId))pointers.set(e.pointerId,[e.clientX,e.clientY])});
  const lift=e=>pointers.delete(e.pointerId);
  root.addEventListener('pointerup',lift);root.addEventListener('pointercancel',lift);

  /* ---------- 每一格 ---------- */
  function step(dt,real){
    now+=dt;
    // 消防車開進來、煞車、雲梯伸出來
    if(truck.k<1){
      truck.go=(truck.go||0)+real*(truck.hurry?2.2:1);
      truck.k=FX.ease.out(Math.min(1,truck.go/1));truck.bump=Math.sin(truck.go*34)*1.6*(1-truck.k);
      if(truck.k>=1){truck.vb=120;sfx.thud();steam(geo.tx+geo.tw*.1,geo.bottom-18,5,'#D8D2E8',12)}
    }else if(truck.lift<1){
      truck.lg=(truck.lg||0)+real*(truck.hurry?2:1);truck.lift=Math.max(0,FX.ease.back(Math.min(1,truck.lg/.6)));
      if(truck.lg>=.6){truck.lift=1;sfx.snap();buzz(20)}
      if(Math.floor(truck.lg/.12)!==truck.lc){truck.lc=Math.floor(truck.lg/.12);sfx.click()}
    }
    truck.vb=(truck.vb||0)+(-truck.bump*260-(truck.vb||0)*9)*dt;if(truck.k>=1)truck.bump+=truck.vb*dt;
    truck.honk=Math.max(0,truck.honk-dt*1.4);hyd.t=Math.max(0,hyd.t-dt);
    // 水柱跟著最後按下的手指
    const p=[...pointers.values()].pop();
    if(p&&ready()&&!finished){
      const t=aimAt(p[0],p[1]);jet.tx=t.x;jet.ty=t.y;jet.until=Math.max(jet.until,now+.05);jet.tail=0;
      if(!jet.live){jet.live=true;jet.head=0;jet.tail=0;jet.x=t.x;jet.y=t.y}
      jet.tick+=real;
      if(jet.tick>=.25){jet.tick-=.25;noise(.3,{type:'bandpass',from:900,to:1700,q:1.1,vol:.07});strike(p[0],p[1])}
    }
    if(jet.live){
      const k=Math.min(1,dt*16);jet.x+=(jet.tx-jet.x)*k;jet.y+=(jet.ty-jet.y)*k;
      jet.head=Math.min(1,jet.head+dt*9);jet.kick=Math.max(0,jet.kick-dt*6);
      if(now>jet.until&&!p){jet.tail+=dt*5;if(jet.tail>=1){jet.live=false;jet.tail=1}}
      if(jet.head>=1&&jet.tail<.9){if(Math.random()<dt*55)drops(jet.x,jet.y,1,150);if(Math.random()<dt*9)steam(jet.x,jet.y,1,'#E6F6FF',9)}
      const pv=pivot(),want=Math.max(-1.5,Math.min(-1.04,Math.atan2(jet.y-pv.y,(jet.x-pv.x)*1.4+30)));
      truck.aim+=(want-truck.aim)*Math.min(1,dt*6);
    }else truck.aim+=(-1.28+Math.sin(now*1.4)*.03-truck.aim)*Math.min(1,dt*3);
    // 火焰：彈簧大小
    for(const f of flames){
      f.t+=dt;f.hit=Math.max(0,f.hit-dt*2.6);
      const want=f.t<0?0:f.hp>0?.5+.5*f.hp/f.max:0;
      f.vs+=((want-f.s)*90-f.vs*9)*dt;f.s+=f.vs*dt;if(f.s<0){f.s=0;f.vs=0}
      f.wash=Math.max(0,f.wash-dt*4);f.ma+=((f.mud>0?.35+.65*f.mud/Math.max(1,lv.mud):0)-f.ma)*Math.min(1,dt*9);
      f.soot+=((f.hp>0&&f.t>0?1:0)-f.soot)*Math.min(1,dt*(f.hp>0?1.6:1.2));
      if(f.hp>0&&f.t>0){
        f.smoke-=dt;const b=body(f);
        if(f.smoke<0){f.smoke=.15+Math.random()*.12;addPart({kind:'puff',c:'#6F6A8C',x:b.x+(Math.random()-.5)*b.r,y:b.y-b.r*1.1,vx:6+Math.random()*30,vy:-60-Math.random()*46,g:-6,r:geo.hw*.03*(.7+Math.random()*.6),grow:2.2,life:1.5+Math.random()*.7,a:.5});if(Math.random()<.45)ember(b.x+(Math.random()-.5)*b.r*1.4,b.y-b.r*.5)}
      }
    }
    for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.t+=dt;if(q.t>=q.life){parts.splice(i,1);continue}q.vy+=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt}
    if(hyd.t>0)drops(geo.hyd.x,geo.hyd.y-84*geo.hyd.s,2,330);
    for(const q of plants)q.s+=(1-q.s)*Math.min(1,dt*7);
    for(const q of guests){
      q.t+=dt;
      if(!q.land&&q.t>=.55){q.land=true;q.lt=0;sfx.thud();sfx.note(q.k*2);FX.burst([q.x1,q.y1-4],{n:7,shape:'smoke',colors:['#FFFDF7','#E6DDF2'],speed:110,size:6,g:0});FX.burst([q.x1,q.y1-q.s],{n:5,shape:'heart',colors:['#FF7AA8','#FF5A8C'],speed:110,size:8,g:-80,life:1.1})}
      if(q.land)q.lt+=dt;
    }
  }

  /* ---------- 畫 ---------- */
  // 火焰的形狀（單位座標：底 y=0、尖端 y=-1）
  const fillA=ctx.createLinearGradient(0,-1,0,0);fillA.addColorStop(0,'#FF5E3A');fillA.addColorStop(.55,'#FF8A3D');fillA.addColorStop(1,'#FFA64A');
  const fillB=ctx.createLinearGradient(0,-1,0,0);fillB.addColorStop(0,'#FFB13D');fillB.addColorStop(1,'#FFE873');
  function tongue(sw,tip,w){
    ctx.beginPath();ctx.moveTo(0,0);
    ctx.bezierCurveTo(-.3*w,0,-.41*w,-.2,-.36*w,-.4);ctx.bezierCurveTo(-.33*w,-.52,-.24*w+sw*.3,-.58,-.23*w+sw*.5,-.76-tip*.5);
    ctx.bezierCurveTo(-.15*w+sw*.4,-.68,-.12*w,-.62,-.08*w,-.58);ctx.bezierCurveTo(-.07*w+sw*.4,-.78,-.01+sw,-.9,.03+sw,-1-tip);
    ctx.bezierCurveTo(.1*w+sw*.6,-.8,.39*w+sw*.2,-.62,.38*w,-.35);ctx.bezierCurveTo(.37*w,-.12,.24*w,0,0,0);ctx.closePath();
  }
  function drawFlame(f){
    const p=at(f.spot),s=size()*f.s;if(s<3)return;
    const t=now*1.0+f.seed,sw=Math.sin(t*6.1)*.05+Math.sin(t*9.7)*.025+(f.hit?(Math.random()-.5)*.1*f.hit:0),tip=Math.sin(t*7.3)*.05;
    ctx.globalAlpha=.55+.12*Math.sin(t*8);ctx.globalCompositeOperation='lighter';ctx.drawImage(soft('#FF9A3D'),p.x-s*.85,p.y-s*1.3,s*1.7,s*1.7);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(sw*.5);ctx.scale(s*(1+Math.sin(t*8.4)*.03),s*(1+Math.sin(t*8.4+1.6)*.04));
    // 兩旁的小火苗
    for(const d of [-1,1]){ctx.save();ctx.translate(d*.27,.0);ctx.rotate(d*.18);const k=.46+.06*Math.sin(t*7+d*2);ctx.scale(k*d,k);tongue(sw,tip,1);ctx.lineWidth=.085/k*.55;ctx.lineJoin='round';ctx.strokeStyle='#2F3A68';ctx.stroke();ctx.fillStyle=fillA;ctx.fill();ctx.restore()}
    tongue(sw,tip,1);ctx.lineWidth=.07;ctx.lineJoin='round';ctx.strokeStyle='#2F3A68';ctx.stroke();ctx.fillStyle=fillA;ctx.fill();
    ctx.save();ctx.translate(0,-.03);ctx.scale(.64,.62);tongue(-sw,-tip,1);ctx.fillStyle=fillB;ctx.fill();ctx.restore();
    ctx.fillStyle='#FFFFFF99';ctx.beginPath();ctx.ellipse(-.25,-.3,.035,.1,.25,0,7);ctx.fill();
    // 臉：平常笑笑，被噴到瞇眼張嘴
    const ow=f.hit>.15;ctx.strokeStyle=ctx.fillStyle='#2F3A68';ctx.lineWidth=.035;ctx.lineCap='round';
    if(ow){
      ctx.beginPath();ctx.moveTo(-.15,-.3);ctx.lineTo(-.08,-.26);ctx.lineTo(-.15,-.22);ctx.moveTo(.15,-.3);ctx.lineTo(.08,-.26);ctx.lineTo(.15,-.22);ctx.stroke();
      ctx.beginPath();ctx.ellipse(0,-.13,.04,.055,0,0,7);ctx.fill();
    }else{
      const bl=(t*.7%3)<.12?.15:1;
      ctx.beginPath();ctx.ellipse(-.11,-.26,.036,.048*bl,0,0,7);ctx.ellipse(.11,-.26,.036,.048*bl,0,0,7);ctx.fill();
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-.1,-.277,.014*bl,0,7);ctx.arc(.12,-.277,.014*bl,0,7);ctx.fill();
      ctx.beginPath();ctx.arc(0,-.18,.055,.35,Math.PI-.35);ctx.stroke();
    }
    ctx.fillStyle='#FF6F91AA';ctx.beginPath();ctx.ellipse(-.19,-.17,.045,.028,0,0,7);ctx.ellipse(.19,-.17,.045,.028,0,0,7);ctx.fill();
    ctx.restore();
  }
  // 煙灰：一團圓圓的黑漬，越沖越淡
  function drawMud(f){
    const b=dirt(f),r=b.r*(.86+.14*f.ma)*(1+f.wash*.08);
    ctx.save();ctx.translate(b.x,b.y);ctx.globalAlpha=f.ma*.62;
    ctx.fillStyle='#57516E';ctx.beginPath();
    for(let i=0;i<7;i++){const a=i/7*Math.PI*2,k=.52+.12*Math.sin(f.seed*3+i*2.3);ctx.moveTo(Math.cos(a)*r*.55+k*r,Math.sin(a)*r*.5);ctx.arc(Math.cos(a)*r*.55,Math.sin(a)*r*.5,k*r,0,7)}
    ctx.fill('nonzero');
    ctx.globalAlpha=f.ma;ctx.strokeStyle='#37324E';ctx.lineWidth=Math.max(3,r*.11);ctx.lineCap=ctx.lineJoin='round';
    for(let j=-1;j<2;j++){ctx.beginPath();const w=r*(j?.62:.85);for(let i=0;i<=6;i++){const x=-w+w*2*i/6,y=j*r*.42+(i%2?-1:1)*r*.1;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()}
    ctx.restore();ctx.globalAlpha=1;
  }
  // 雲梯：兩根橫桿＋斜撐，伸縮兩節
  function rail(len,w,x0,seg){
    ctx.beginPath();ctx.moveTo(x0,-w);ctx.lineTo(x0+len,-w);ctx.moveTo(x0,w);ctx.lineTo(x0+len,w);
    for(let i=0;i<seg;i++){const a=x0+len*i/seg,b=x0+len*(i+1)/seg;ctx.moveTo(a,i%2?w:-w);ctx.lineTo(b,i%2?-w:w)}
    ctx.moveTo(x0+len,-w);ctx.lineTo(x0+len,w);
  }
  // 水管：從消防栓接到車上、再沿著雲梯到噴嘴，噴水時會一鼓一鼓
  function hose(x0,y0,cx,cy,x1,y1,u){
    ctx.lineCap='round';
    const put=(w,c)=>{ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo(cx,cy,x1,y1);ctx.lineWidth=w*u;ctx.strokeStyle=c;ctx.stroke()};
    put(10,'#2F3A68');put(5.6,'#FF9A5C');
    if(jet.live){ctx.setLineDash([7*u,17*u]);ctx.lineDashOffset=-now*130*u;put(6.6,'#FFC48F');ctx.setLineDash([])}
  }
  function drawArm(){
    const p=pivot(),a=armAngle(),u=geo.tw/210,L1=geo.tw*.62,len=armLen(),e=nozzle();
    if(truck.lift>.5)hose(p.x+12*u,p.y+6*u,p.x+Math.cos(a)*len*.5+30*u,p.y+Math.sin(a)*len*.5+26*u,e.x-Math.cos(a)*12*u,e.y-Math.sin(a)*12*u,u*.8);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a);ctx.lineCap='round';ctx.lineJoin='round';
    for(const [l,w,x0,seg] of [[L1,7*u,len-L1,7],[L1*.92,10.5*u,0,6]]){
      rail(l,w,x0,seg);ctx.strokeStyle='#2F3A68';ctx.lineWidth=9.5*u;ctx.stroke();ctx.strokeStyle='#C9D1E4';ctx.lineWidth=4.6*u;ctx.stroke();
      ctx.beginPath();ctx.moveTo(x0+3*u,-w-1.2*u);ctx.lineTo(x0+l-3*u,-w-1.2*u);ctx.strokeStyle='#F4F7FF';ctx.lineWidth=1.8*u;ctx.stroke();
    }
    ctx.restore();
    // 噴嘴
    const n=nozzle(),c=fireArc(n,jet.live?{x:jet.x,y:jet.y}:{x:n.x+90*u,y:n.y-40*u}),d=truck.lift<1?a:Math.atan2(c.y-n.y,c.x-n.x),kick=jet.kick*5*u;
    ctx.save();ctx.translate(n.x,n.y);ctx.rotate(d);ctx.translate(-kick,0);
    ctx.lineWidth=4*u;ctx.strokeStyle='#2F3A68';ctx.lineJoin='round';
    ctx.fillStyle='#FF6B62';FX.round(ctx,-17*u,-11*u,22*u,22*u,8*u);ctx.fill();ctx.stroke();
    ctx.fillStyle='#FFD35C';ctx.beginPath();ctx.moveTo(4*u,-7*u);ctx.lineTo(22*u,-10*u);ctx.lineTo(22*u,10*u);ctx.lineTo(4*u,7*u);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#FFFFFF90';ctx.fillRect(-12*u,-7*u,10*u,4*u);
    ctx.restore();
  }
  function drawTruck(){
    const im=FX.sprite('fire_truck').img,x=truckX(),y=geo.ty+truck.bump,w=geo.tw,q=(a,b)=>[x+a*w,y+b*w];
    const path=list=>{ctx.beginPath();list.forEach(([a,b],i)=>i?ctx.lineTo(...q(a,b)):ctx.moveTo(...q(a,b)));ctx.closePath()};
    ctx.fillStyle='#2F3A6840';ctx.beginPath();ctx.ellipse(x+w*.5,geo.ty+w*.872,w*.5,w*.035,0,0,7);ctx.fill();
    if(truck.k>=1){const s=geo.hyd.s,hx=geo.hyd.x-(geo.wide?0:30*s),hy=geo.hyd.y-(geo.wide?6:33*s),ex=x+w*.965,ey=y+w*.75;hose(ex,ey,(hx+ex)/2,Math.min(geo.bottom-4,Math.max(hy,ey)+w*.16),hx,hy,w/210)}
    // 車身（原圖的雲梯切掉，換成會動的雲梯）
    ctx.save();path([[0,.36],[.09,.36],[.09,.2],[.2,.22],[.318,.352],[.36,.372],[.6,.38],[.62,.343],[.745,.343],[.76,.31],[.86,.31],[.885,.343],[.96,.36],[1,.36],[1,1],[0,1]]);ctx.clip();ctx.drawImage(im,x,y,w,w);ctx.restore();
    drawArm();
    // 轉軸蓋在雲梯根部上面
    ctx.save();path([[.09,.2],[.2,.22],[.305,.345],[.35,.375],[.35,.42],[.09,.42]]);ctx.clip();ctx.drawImage(im,x,y,w,w);ctx.restore();
    ctx.fillStyle='#D9E0EE';ctx.strokeStyle='#2F3A68';ctx.lineWidth=w*.018;ctx.beginPath();ctx.arc(...q(.177,.312),w*.032,0,7);ctx.fill();ctx.stroke();
    // 警示燈
    const on=(Math.sin(now*9)>0),lit=truck.k<1||truck.lift<1||burning().length||truck.honk>0;
    ctx.beginPath();const [bx,by]=q(.812,.342);ctx.moveTo(bx-w*.048,by);ctx.arc(bx,by-w*.008,w*.048,Math.PI,0);ctx.lineTo(bx+w*.048,by);ctx.closePath();
    ctx.fillStyle=lit&&on?'#FF8A7A':'#F23A3A';ctx.fill();ctx.lineWidth=w*.016;ctx.stroke();
    ctx.fillStyle='#FFFFFFB0';ctx.beginPath();ctx.ellipse(bx+w*.015,by-w*.034,w*.014,w*.008,.5,0,7);ctx.fill();
    if(lit&&on){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.55;ctx.drawImage(soft('#FF6A5A'),bx-w*.2,by-w*.22,w*.4,w*.4);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
    if(truck.honk>.35){const r=w*(.06+.05*Math.sin(now*30));ctx.strokeStyle='#FFD35C';ctx.lineWidth=w*.018;ctx.lineCap='round';for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(...q(.97,.6),r+i*w*.045,-.6,.6);ctx.stroke()}}
  }
  // 水柱：沿弧線取點、兩邊撐出寬度，前細後粗
  const ptsL=Array.from({length:21},()=>({x:0,y:0})),ptsR=ptsL.map(()=>({x:0,y:0})),mid=ptsL.map(()=>({x:0,y:0}));
  function drawJet(){
    if(!jet.live)return;
    const n=nozzle(),b={x:jet.x,y:jet.y},c=fireArc(n,b),u=Math.max(.75,Math.min(1.7,geo.tw/210)),N=20,t0=Math.min(.98,jet.tail),t1=Math.max(t0+.02,jet.head);
    const a0=Math.atan2(c.y-n.y,c.x-n.x),sx=n.x+Math.cos(a0)*20*u,sy=n.y+Math.sin(a0)*20*u;
    for(let i=0;i<=N;i++){
      const t=t0+(t1-t0)*i/N,k=1-t,x=k*k*sx+2*k*t*c.x+t*t*b.x,y=k*k*sy+2*k*t*c.y+t*t*b.y;
      const dx=2*k*(c.x-sx)+2*t*(b.x-c.x),dy=2*k*(c.y-sy)+2*t*(b.y-c.y),d=Math.hypot(dx,dy)||1;
      const w=(5+7.5*t+Math.sin(t*26-now*34)*1.3)*u*(i===0&&t0>0?.4:1);
      mid[i].x=x;mid[i].y=y;ptsL[i].x=x-dy/d*w;ptsL[i].y=y+dx/d*w;ptsR[i].x=x+dy/d*w;ptsR[i].y=y-dx/d*w;
    }
    ctx.beginPath();ctx.moveTo(ptsL[0].x,ptsL[0].y);for(let i=1;i<=N;i++)ctx.lineTo(ptsL[i].x,ptsL[i].y);
    ctx.quadraticCurveTo(mid[N].x+(mid[N].x-mid[N-1].x),mid[N].y+(mid[N].y-mid[N-1].y),ptsR[N].x,ptsR[N].y);
    for(let i=N-1;i>=0;i--)ctx.lineTo(ptsR[i].x,ptsR[i].y);ctx.closePath();
    ctx.lineJoin='round';ctx.strokeStyle='#2F3A68';ctx.lineWidth=5*u;ctx.stroke();ctx.fillStyle='#6FC5FA';ctx.fill();
    ctx.lineCap='round';
    ctx.beginPath();for(let i=0;i<=N;i++){const x=mid[i].x*.55+ptsR[i].x*.45,y=mid[i].y*.55+ptsR[i].y*.45;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}
    ctx.strokeStyle='#C8ECFF';ctx.lineWidth=7*u;ctx.stroke();
    ctx.beginPath();for(let i=0;i<=N;i++)i?ctx.lineTo(mid[i].x,mid[i].y):ctx.moveTo(mid[i].x,mid[i].y);
    ctx.setLineDash([16*u,22*u]);ctx.lineDashOffset=-now*520*u;ctx.strokeStyle='#FFFFFFE0';ctx.lineWidth=3.2*u;ctx.stroke();ctx.setLineDash([]);
    // 打到的地方：一圈水花
    if(jet.head>=1&&jet.tail<.85){
      const R=13*u,tt=now*13;
      for(const pass of [0,1]){
        ctx.beginPath();
        for(let i=0;i<7;i++){const a=i/7*Math.PI*2+now*2,r=R*(.75+.3*Math.sin(tt+i*2.4)),q=R*(.42+.12*Math.sin(tt*1.3+i));ctx.moveTo(b.x+Math.cos(a)*r+q,b.y+Math.sin(a)*r);ctx.arc(b.x+Math.cos(a)*r,b.y+Math.sin(a)*r,q,0,7)}
        ctx.moveTo(b.x+R*.8,b.y);ctx.arc(b.x,b.y,R*.8,0,7);
        if(!pass){ctx.strokeStyle='#2F3A68';ctx.lineWidth=5*u;ctx.stroke()}else{ctx.fillStyle='#9ED9FF';ctx.fill()}
      }
      ctx.fillStyle='#EAF8FF';ctx.beginPath();ctx.arc(b.x-R*.15,b.y-R*.2,R*.62,0,7);ctx.fill();
    }
  }
  function drawParts(kind,front){
    for(const q of parts){
      if((q.kind==='puff'&&q.c==='#6F6A8C')===front)continue;
      const k=q.t/q.life,r=Math.max(.3,q.r*(1+q.grow*k));
      if(q.kind==='puff'){ctx.globalAlpha=q.a*(k<.15?k/.15:1-(k-.15)/.85);ctx.drawImage(puff(q.c),q.x-r*1.4,q.y-r*1.4,r*2.8,r*2.8)}
      else if(q.kind==='drop'){
        ctx.globalAlpha=k<.7?1:1-(k-.7)/.3;ctx.fillStyle='#2F3A68';ctx.beginPath();ctx.arc(q.x,q.y,r+1.6,0,7);ctx.fill();ctx.fillStyle='#8FD3FF';ctx.beginPath();ctx.arc(q.x,q.y,r,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(q.x-r*.3,q.y-r*.35,r*.35,0,7);ctx.fill();
      }else{ctx.globalAlpha=1-k;ctx.fillStyle=k<.5?'#FFD35C':'#FF8A3D';ctx.beginPath();ctx.arc(q.x,q.y,r,0,7);ctx.fill()}
    }
    ctx.globalAlpha=1;
  }
  function draw(){
    ctx.clearRect(0,0,C.w,C.h);
    for(const f of flames)if(f.soot>.02){const p=at(f.spot),s=size();ctx.globalAlpha=f.soot*.36;ctx.drawImage(soft('#4A4462'),p.x-s*.7,p.y-s*1.1,s*1.4,s*1.4)}
    ctx.globalAlpha=1;
    for(const f of flames)if(f.ma>.02)drawMud(f);
    drawParts('smoke',false);
    for(const f of flames)drawFlame(f);
    for(const q of plants){const s=geo.hw*.12*q.s*(1+.2*Math.sin(Math.min(1,q.s)*Math.PI));ctx.save();ctx.translate(q.x,q.y);ctx.rotate(Math.sin(now*2+q.x)*.06);FX.draw(ctx,q.id,0,-s*.42,s);ctx.restore()}
    for(const q of guests){
      if(!q.land){const k=q.t/.55,x=q.x0+(q.x1-q.x0)*k,y=q.y0+(q.y1-q.y0)*k*k-70*4*k*(1-k)*.5,s=q.s*(.6+.4*k);FX.draw(ctx,q.id,x,y-s*.45,s,(1-k)*.6)}
      else{
        const t=q.lt,sq=t<.22?Math.sin(t/.22*Math.PI)*.22:0,hop=t<.25?0:Math.abs(Math.sin((t-.25)*7+q.k*.6))*q.s*.16,rot=t<.25?0:Math.sin((t-.25)*9+q.k)*.16;
        ctx.fillStyle='#2F3A6830';ctx.beginPath();ctx.ellipse(q.x1,q.y1-1,q.s*.34*(1-hop/q.s),q.s*.06,0,0,7);ctx.fill();
        ctx.save();ctx.translate(q.x1,q.y1-hop);ctx.rotate(rot);ctx.scale(1+sq,1-sq);FX.draw(ctx,q.id,0,-q.s*.47,q.s);ctx.restore();
      }
    }
    drawTruck();drawJet();drawParts('fx',true);
  }
  let last=0;
  FX.loop((dt,t)=>{if(!geo||!root.isConnected)return;const real=last?Math.min(.3,t-last):.016;last=t;step(dt,real);draw()});

  say('房子失火了！快噴水！');
  sfx.whoosh();
  FX.after(120,()=>{[660,880,660,880].forEach((f,i)=>tone(f,.16,'triangle',i*.17,.08))});
  idleHint(()=>{
    if(finished||!valid()||!geo||!ready())return;
    const f=burning().find(f=>f.t>0),m=!f&&!burning().length&&!pending&&muddy()[0];
    if(f||m)return {tap:pointTarget(()=>{const b=f?body(f):dirt(m);return [b.x,b.y]})};
  });
  return relayout;
};
GAMES.fire.lines=['房子失火了！快噴水！','把房子沖乾淨','又燒起來了！快噴水！','火都滅了！謝謝消防車！',...['一','兩','三','四','五','六','七','八','九','十'].map(n=>'還有'+n+'個')];
