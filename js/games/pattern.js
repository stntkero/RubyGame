// 規律接龍：小火車、毛毛蟲、珠珠項鍊輪流出場。規律會一個一個跳起來唱歌，把缺的補上，整串就一起跳舞
/* ---------- 題材：每一小組樣子或顏色像，前面的關卡一組只挑一個 ---------- */
const PAT_ITEMS={
  animal:[[['cat','小貓'],['lion','獅子']],[['rabbit','兔子']],[['panda','熊貓']],[['frog','青蛙'],['turtle','烏龜']],[['pig','小豬']],[['chick','小雞']],[['elephant','大象'],['whale','鯨魚']],[['monkey','猴子'],['bear','小熊']],[['unicorn','獨角獸']]],
  food:[[['strawberry','草莓'],['apple','蘋果']],[['banana','香蕉']],[['watermelon','西瓜']],[['cupcake','杯子蛋糕']],[['donut','甜甜圈']],[['sunflower','向日葵']],[['cookie','餅乾']]],
  orb:[[['orb_1','瓢蟲']],[['orb_2','小雞'],['orb_10','獅子']],[['orb_3','青蛙']],[['orb_4','小老鼠']],[['orb_7','小鳥']],[['orb_9','熊貓']],[['orb_6','小貓']],[['orb_8','小豬'],['orb_11','露比']]],
  candy:[[['candy_red','紅色']],[['candy_yellow','黃色'],['candy_orange','橘色']],[['candy_green','綠色']],[['candy_blue','藍色'],['candy_purple','紫色']]],
  jewel:[[['star','星星']],[['clover','幸運草']],[['heart','愛心'],['diamond','鑽石'],['sea_clam','貝殼']],[['sea_starfish','海星']],[['planet_blue','星球']],[['blossom','小花']]]
};
// 三種場景各有兩套題材
const PAT_SCENES=[
  {id:'train',sets:['animal','food'],left:1.02,right:.04},
  {id:'worm',sets:['orb','orb'],left:.96,right:.1},
  {id:'beads',sets:['candy','jewel'],left:.6,right:.3}
];
const PAT_TALL=1.36; // 一格的高度是寬度的幾倍
let patTurn=Math.floor(Math.random()*3)*3;
/* ---------- 純邏輯 ---------- */
// tpls 規律；gaps 要補幾個；mode 缺口在哪裡（end 最後面、mix 下面兩排、any 到處）；maxRows 最多幾排；
// units 用兩種顏色標出重複單位；beat 播放的速度；alike 選項會有樣子像的
function patternLevel(L){
  const k=Math.max(2,L);
  const tpls=k<3?['AB']:k<4?['AB','AAB','ABB']:k<5?['AAB','ABB','ABC']:k<6?['ABC','AABB','ABB']:k<8?['ABC','AABB','ABBC','AABC']:k<10?['AABB','AABC','ABBC','ABCD']:['ABCD','AABC','ABAC','ABCB','AABBC'];
  return {tpls,gaps:k<5?2:3,mode:k<5?'end':k<8?'mix':'any',maxRows:k<4?3:4,units:k<8,beat:Math.max(190,300-(k-2)*14),alike:k>=7,choices:k<4?3:4};
}
// 一排幾格：剛好是重複單位的倍數，所以每一排上下對齊（橫的畫面放得下比較多）
function patternPer(tpl,wide=false){return tpl.length*Math.max(1,Math.floor((wide?6:4)/tpl.length))}
// 出題：seq 每一格是第幾個字母；gaps 要補的位置（照順序）。至少有一整排是完整的，看得出規律
function patternMake(tpl,rows,lv,rand=Math.random,per=patternPer(tpl)){
  const n=per*rows,letters=[...new Set(tpl)],seq=Array.from({length:n},(_,i)=>letters.indexOf(tpl[i%tpl.length]));
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  let gaps;
  if(lv.mode==='end')gaps=Array.from({length:lv.gaps},(_,i)=>n-lv.gaps+i);
  else{
    const safe=lv.mode==='mix'?0:Math.floor(rand()*rows),from=lv.mode==='mix'?n-per*2:0,left=Array(rows).fill(2);
    gaps=[];
    for(const i of mix(Array.from({length:n},(_,x)=>x))){
      const r=Math.floor(i/per);
      if(gaps.length<lv.gaps&&i>=from&&r!==safe&&left[r]>0){left[r]--;gaps.push(i)}
    }
    gaps.sort((a,b)=>a-b);
  }
  return {tpl,per,rows,n,letters:letters.length,seq,gaps};
}
// 挑圖：items[字母]，options 下面的選項（包含多出來的）
function patternItems(set,letters,lv,rand=Math.random){
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const groups=mix(PAT_ITEMS[set]).map(mix),seconds=groups.flatMap(g=>g.slice(1));
  const twins=lv.alike?groups.filter(g=>g.length>1).slice(0,1).flat():[];
  const pool=[];
  for(const it of twins.concat(groups.map(g=>g[0]),seconds))if(!pool.includes(it))pool.push(it);
  const list=pool.slice(0,Math.max(letters,Math.min(lv.choices,letters+1))).map(([id,n])=>({id,n}));
  return {items:list.slice(0,letters),options:mix(list)};
}
// 幾排最剛好：每一排的高度接近一串的高度
function patternRows(per,lv,W,H){
  if(W>H*1.15)return 3;
  const cell=W/(per+1.2);
  return Math.max(3,Math.min(lv.maxRows,Math.round(H*.74/(cell*1.62))));
}
// 版面：場景、選項盤、每格多大（外框 4px 已經扣掉）
function patternFit(W,H,per,rows,k,sc){
  const land=W>H*1.15;let p,cols=k,tray,scene;
  if(land){
    let best=null;
    for(const c of [1,2]){
      const r=Math.ceil(k/c),s=Math.min(118,(H-34-12*(r-1))/r,(W*.36-30-12*(c-1))/c);
      if(!best||s>best.s)best={s,c};
    }
    p=best.s;cols=best.c;
    const w=cols*p+12*(cols-1)+34;
    tray={x:W-w,y:0,w,h:H-6};scene={x:0,y:0,w:W-w-10,h:H-6};
  }else{
    p=Math.min((W-32-12*(k-1))/k,H*.2,176);
    const h=p+34;
    tray={x:0,y:H-h-6,w:W,h};scene={x:0,y:0,w:W,h:H-h-18};
  }
  const iw=scene.w-8,ih=scene.h-8,rowH=ih/rows,span=per+sc.left+sc.right;
  const cell=Math.min((iw-14)/span,rowH/(PAT_TALL+.06));
  const sag=cell*Math.max(.2,Math.min(.56,(rowH/cell-1.3)*.5));
  // 項鍊：排得開的時候，下面再掛一串小珍珠，整串往上移一點
  const swag=sc.id==='beads'&&rowH>sag*.6+cell*1.62?sag*.6+cell*.6:0;
  const bases=Array.from({length:rows},(_,r)=>Math.min(rowH*(r+1)-cell*.07,rowH*(r+.5)+cell*PAT_TALL*.54)-(swag?cell*.3:0));
  return {land,p,cols,tray,scene,iw,ih,rowH,cell,bases,sag,swag,x0:(iw-span*cell)/2,span};
}
/* ---------- 畫 ---------- */
const PAT_INK='stroke="#2F3A68" stroke-linejoin="round" stroke-linecap="round"';
const PAT_CARS=[['#FF9EC4','#E9679B','#FFD3E4'],['#7CCBFA','#3F9BDD','#D3EEFF'],['#FFD466','#EFA727','#FFF0BE'],['#8FE0B4','#46B781','#D6F7E4'],['#C3A8FA','#8E6BE0','#E9DEFF']];
const patWheel=(x,y,r)=>`<g class="pattern-wheel" style="transform-origin:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="${r}" fill="#55608F" ${PAT_INK} stroke-width="3.5"/><circle cx="${x}" cy="${y}" r="${r*.62}" fill="#FFF6E0"/><path d="M${x-r*.6} ${y}h${r*1.2}M${x} ${y-r*.6}v${r*1.2}" stroke="#55608F" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r*.22}" fill="#FF8FB5" ${PAT_INK} stroke-width="2"/></g>`;
const patSvg=(body,cls)=>`<svg class="${cls}" viewBox="0 0 100 136" aria-hidden="true">${body}</svg>`;
// 車廂：後面的牆、前面的牆（乘客坐在中間）
const patCarBack=([a,b])=>patSvg(`<path d="M-9 108H8" stroke="#2F3A68" stroke-width="7" stroke-linecap="round"/><path d="M8 78h84v30H8z" fill="${b}" ${PAT_INK} stroke-width="3.5"/>`,'pattern-back');
const patCarFront=([a,b,c])=>patSvg(`<path d="M3 86q0-5 5-5 7 0 7 4t7 4 7-4 7-4 7 4 7 4 7-4 7-4 7 4 7 4 7-4 7-4q5 0 5 5l-4 28q-1 5-6 5H13q-5 0-6-5z" fill="${a}" ${PAT_INK} stroke-width="3.5"/><path d="M8 105h84l-1.5 8q-1 3-4 3H14q-3 0-4-3z" fill="${b}"/><path d="M11 93q4 3 8 1" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/><path transform="translate(50 101) scale(.62)" d="M0 12C-19-1-15-14-7-14c4 0 7 3 7 7 0-4 3-7 7-7 8 0 12 13-7 26z" fill="${c}" ${PAT_INK} stroke-width="3.5"/>${patWheel(27,121,12.5)}${patWheel(73,121,12.5)}`,'pattern-front');
// 火車頭：有貓耳朵的屋頂，往左開
const patLoco=([a,b,c])=>patSvg(`<path d="M88 108h16" stroke="#2F3A68" stroke-width="7" stroke-linecap="round"/><path d="M14 70 10 50h30l-4 20z" fill="${b}" ${PAT_INK} stroke-width="3.5"/><rect x="6" y="42" width="38" height="11" rx="5.5" fill="${c}" ${PAT_INK} stroke-width="3.5"/><path d="M6 80q0-13 13-13h42v43H6z" fill="${a}" ${PAT_INK} stroke-width="3.5"/><path d="M13 77q2-4 8-4h22" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity=".8"/><path d="M30 68v42M46 68v42" stroke="${c}" stroke-width="5"/><path d="M53 30h41v80H53z" fill="${a}" ${PAT_INK} stroke-width="3.5"/><path d="M54 90h39v19H54z" fill="${b}"/><path d="M51 22 53 3 69 18M97 22 95 3 79 18" fill="${a}" ${PAT_INK} stroke-width="3.5"/><path d="M55.5 16 56.5 9.5 62 15zM92.5 16 91.5 9.5 86 15z" fill="${b}"/><rect x="47" y="18" width="53" height="14" rx="7" fill="${c}" ${PAT_INK} stroke-width="3.5"/><circle cx="73.5" cy="61" r="19" fill="#E5F6FF" ${PAT_INK} stroke-width="3.5"/><circle cx="8" cy="88" r="8" fill="#FFE27A" ${PAT_INK} stroke-width="3.5"/><path d="M6 108-1 124h18z" fill="${b}" ${PAT_INK} stroke-width="3.5"/><path d="M5 108h91" stroke="#2F3A68" stroke-width="6" stroke-linecap="round"/>${patWheel(30,121,12.5)}${patWheel(76,117,16.5)}`,'pattern-front');
// 毛毛蟲：身體是一圈一圈，動物球鑲在中間
const patWormBody=([a,b,c])=>patSvg(`<ellipse cx="32" cy="127" rx="11" ry="8" fill="${b}" ${PAT_INK} stroke-width="3.5"/><ellipse cx="68" cy="127" rx="11" ry="8" fill="${b}" ${PAT_INK} stroke-width="3.5"/><circle cx="50" cy="75" r="51" fill="${a}" ${PAT_INK} stroke-width="3.5"/><path d="M9 92a45 45 0 0 0 82 0 50 50 0 0 1-82 0z" fill="${b}" opacity=".75"/><path d="M20 47q8-13 20-16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/>`,'pattern-back');
const patWormHead=([a,b,c])=>patSvg(`<path d="M34 30Q30 10 18 8M66 29Q70 10 82 8" fill="none" stroke="#2F3A68" stroke-width="5" stroke-linecap="round"/><circle cx="17" cy="8" r="7.5" fill="#FFD35C" ${PAT_INK} stroke-width="3.5"/><circle cx="83" cy="8" r="7.5" fill="#FFD35C" ${PAT_INK} stroke-width="3.5"/><ellipse cx="34" cy="127" rx="11" ry="8" fill="${b}" ${PAT_INK} stroke-width="3.5"/><ellipse cx="66" cy="127" rx="11" ry="8" fill="${b}" ${PAT_INK} stroke-width="3.5"/><circle cx="50" cy="75" r="53" fill="${a}" ${PAT_INK} stroke-width="3.5"/><path d="M7 93a47 47 0 0 0 86 0 52 52 0 0 1-86 0z" fill="${b}" opacity=".6"/><path d="M18 46q8-13 20-16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/><g class="pattern-eyes"><circle cx="32" cy="68" r="13" fill="#fff" ${PAT_INK} stroke-width="3"/><circle cx="68" cy="68" r="13" fill="#fff" ${PAT_INK} stroke-width="3"/><circle cx="31" cy="70" r="8" fill="#2F3A68"/><circle cx="67" cy="70" r="8" fill="#2F3A68"/><circle cx="28" cy="66" r="3.2" fill="#fff"/><circle cx="64" cy="66" r="3.2" fill="#fff"/></g><circle cx="17" cy="88" r="7.5" fill="#FF8FB5" opacity=".8"/><circle cx="83" cy="88" r="7.5" fill="#FF8FB5" opacity=".8"/><path d="M36 90q14 16 28 0z" fill="#C2405F" ${PAT_INK} stroke-width="3.5"/>`,'pattern-front');
// 場景背景（依畫面大小重畫）
const PAT_SKIES=[['#BFE7FF','#FFF6E4','#CDEFB2','#A9DE9A'],['#FFD3E2','#FFF3D6','#C9EDC9','#A5DDB6'],['#D8D2FF','#FFE9F3','#D5F0B8','#B4E0A0']];
function patTrainBg(g,v){
  const [s1,s2,h1,h2]=PAT_SKIES[v%3],{iw:w,ih:h,rowH,cell,bases}=g,u=Math.min(rowH,cell*1.7);
  const cloud=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})" fill="#fff" opacity=".92"><circle cx="-22" r="15"/><circle cx="0" cy="-8" r="21"/><circle cx="24" r="16"/><rect x="-36" y="-2" width="74" height="17" rx="8.5"/></g>`;
  const tree=(x,y,k,c)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M-4 0v-22h8V0z" fill="#C98F5E" ${PAT_INK} stroke-width="3"/><path d="M0-62c14 0 17 11 15 15 9 4 8 20-5 21h-20c-13-1-14-17-5-21-2-4 1-15 15-15z" fill="${c}" ${PAT_INK} stroke-width="3"/><path d="M-7-50q2-5 8-5" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".8"/></g>`;
  const bush=(x,y,k,c)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M-30 0c-9 0-10-16 1-17 0-13 18-16 23-6 9-10 24-3 22 8 13-1 14 15 3 15z" fill="${c}" ${PAT_INK} stroke-width="3"/><g fill="#FF8FB5"><circle cx="-14" cy="-9" r="3"/><circle cx="2" cy="-14" r="3"/><circle cx="12" cy="-6" r="3"/></g></g>`;
  const bloom=(x,y,c,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0v9" stroke="#4FA85F" stroke-width="2.5"/><g fill="${c}" stroke="#2F3A68" stroke-width="1.4"><circle cx="-4" r="3.6"/><circle cx="4" r="3.6"/><circle cy="-4" r="3.6"/><circle cy="4" r="3.6"/></g><circle r="2.6" fill="#FFD35C"/></g>`;
  let out=`<defs><linearGradient id="pat-sky" x2="0" y2="1"><stop stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient></defs><rect width="${w}" height="${Math.min(h,rowH*1.4)}" fill="url(#pat-sky)"/>`;
  out+=`<g transform="translate(${w*.86} ${rowH*.24})"><circle r="${u*.2}" fill="#fff" opacity=".5"/><circle r="${u*.14}" fill="#FFE27A"/></g>${cloud(w*.24,rowH*.2,u/150)}${cloud(w*.6,rowH*.13,u/210)}`;
  out+=`<path d="M0 ${rowH*.62}Q${w*.18} ${rowH*.28} ${w*.38} ${rowH*.56}T${w*.72} ${rowH*.5}T${w} ${rowH*.4}V${rowH*1.4}H0z" fill="${h2}" opacity=".55"/>`;
  const petals=['#FF9EC4','#fff','#FFD466','#B79CF5'];
  bases.forEach((b,r)=>{
    // 山坡的頂端露在火車後面，上面長樹、草叢、柵欄
    const top=Math.max(rowH*r+cell*.3,b-cell*1.02),f=r%2?1:-1,fill=r%2?h2:h1;
    out+=`<path d="M0 ${top+f*u*.05}C${w*.25} ${top-u*.12*f-u*.03} ${w*.45} ${top+u*.1*f} ${w*.62} ${top}S${w*.9} ${top-u*.08*f} ${w} ${top+u*.03}V${h}H0z" fill="${fill}" stroke="#2F3A68" stroke-opacity=".16" stroke-width="3"/>`;
    const fx=w*(r%2?.36:.62);
    if(u>60)out+=`<g transform="translate(${fx} ${top+u*.04}) scale(${u/170})" fill="#FFF6E4" ${PAT_INK} stroke-width="3"><path d="M-34-12h92v7h-92zM-34-26h92v7h-92z"/><path d="M-28 4v-34l6-7 6 7V4zM6 4v-34l6-7 6 7V4zM40 4v-34l6-7 6 7V4z"/></g>`+tree(w*(r%2?.09:.92),top+u*.1,u/112,r%2?'#7CCB86':'#93D68C')+tree(w*(r%2?.8:.3),top+u*.06,u/150,'#8AD09A')+bush(w*(r%2?.2:.1),top+u*.1,u/150,'#A3DD9B')+bush(w*(r%2?.94:.8),top+u*.08,u/170,'#8FD59A');
    // 枕木和鐵軌
    const step=cell*.24;
    for(let x=-step*.3;x<w;x+=step)out+=`<rect x="${x}" y="${b-3}" width="${step*.46}" height="${cell*.11}" rx="3" fill="#C99A6B" stroke="#2F3A68" stroke-width="2"/>`;
    out+=`<path d="M0 ${b}H${w}" stroke="#2F3A68" stroke-width="7"/><path d="M0 ${b-.5}H${w}" stroke="#DCE4F7" stroke-width="2.6"/>`;
    const low=b+cell*.2;
    if(low<rowH*(r+1)+cell*.3)[.06,.3,.55,.83].forEach((k,i)=>{if(low<h-10)out+=bloom(w*((k+r*.11)%1),low+(i%2)*7,petals[(i+r)%4],u/105)});
  });
  return out;
}
function patWormBg(g,v){
  const {iw:w,ih:h,rowH,cell,bases}=g,[a,b,leaf,dark]=[['#F3FFDF','#C5EFC4','#8FD58A','#5DB878'],['#FFF6DF','#FFE0D0','#A5DC93','#69BC7C'],['#E6FAFF','#CBEBF5','#92D9A6','#57B78E']][v%3];
  const bigLeaf=(x,y,s,r,o)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" opacity="${o}"><path d="M0 0C20-50 80-60 130-30 100 30 40 40 0 0z" fill="${leaf}"/><path d="M4 0Q60-12 118-26M36-6 52-28M62-12 80-34M40-5 66 10M70-13 92-4" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/></g>`;
  const small=(x,y,s,r)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0C8-20 32-24 52-12 40 12 16 16 0 0z" fill="${leaf}" ${PAT_INK} stroke-width="3.5"/><path d="M6-1Q26-6 44-11" fill="none" stroke="${dark}" stroke-width="3" stroke-linecap="round"/><path d="M12-9q7-6 16-6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/></g>`;
  const berry=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="${cell*.085}" fill="${c}" stroke="#2F3A68" stroke-width="2.5"/><circle cx="${x-cell*.025}" cy="${y-cell*.03}" r="${cell*.025}" fill="#fff" opacity=".9"/>`;
  let out=`<defs><linearGradient id="pat-leaf" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#pat-leaf)"/>`;
  const k=Math.min(w,h)/230;
  out+=bigLeaf(-12,h*.2,k,-28,.35)+bigLeaf(w+10,h*.16,k,205,.3)+bigLeaf(-16,h*.66,k*1.1,-8,.32)+bigLeaf(w+16,h*.78,k*1.15,190,.34);
  for(let i=0;i<9;i++)out+=`<circle cx="${w*((i*.37+.08)%1)}" cy="${h*((i*.61+.1)%1)}" r="${6+i%3*5}" fill="#fff" opacity=".55"/>`;
  bases.forEach((y,r)=>{
    const f=r%2?1:-1,t=Math.max(9,cell*.15),d=`M-10 ${y+t*.55+f*3}C${w*.3} ${y+t*.55-f*4} ${w*.65} ${y+t*.55+f*5} ${w+10} ${y+t*.55-f*2}`,s=cell/92;
    const lx=r%2?w*.06:w*.9;
    out+=small(w*(r%2?.8:.16),y+t*.7,s,r%2?28:150)+small(w*(r%2?.3:.58),y+t*.7,s*.85,r%2?152:34)+`<path d="${d}" fill="none" stroke="#2F3A68" stroke-width="${t+6}"/><path d="${d}" fill="none" stroke="#BE8A5E" stroke-width="${t}"/><path d="${d}" transform="translate(0 ${-t*.22})" fill="none" stroke="#DDAF82" stroke-width="${t*.3}" stroke-dasharray="46 18 20 30" stroke-linecap="round"/>`;
    out+=small(lx,y+2,s*.9,r%2?-62:-118)+berry(w*(r%2?.46:.36),y+t*1.2,'#FF7AA8')+berry(w*(r%2?.46:.36)+cell*.13,y+t*1.45,'#FF9EC4');
  });
  return out;
}
function patBeadsBg(g,v){
  const {iw:w,ih:h,cell}=g,[a,b,line,frame]=[['#FFE8F1','#FBA9CB','#fff','#FFD98A'],['#EFE6FF','#B9A0F2','#fff','#FFE3A0'],['#E0FAF3','#83D6C0','#fff','#FFD98A']][v%3],q=Math.max(40,cell*.72);
  let out=`<defs><radialGradient id="pat-velvet" r=".8"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient><pattern id="pat-quilt" width="${q}" height="${q}" patternUnits="userSpaceOnUse"><path d="M0 0 ${q} ${q}M${q} 0 0 ${q}" stroke="${line}" stroke-width="2.5" opacity=".5"/><circle cx="${q/2}" cy="${q/2}" r="3.8" fill="${line}" opacity=".85"/><circle r="3.8" fill="${line}" opacity=".85"/><circle cx="${q}" r="3.8" fill="${line}" opacity=".85"/><circle cy="${q}" r="3.8" fill="${line}" opacity=".85"/><circle cx="${q}" cy="${q}" r="3.8" fill="${line}" opacity=".85"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#pat-velvet)"/><rect width="${w}" height="${h}" fill="url(#pat-quilt)"/>`;
  return out+`<rect x="4" y="4" width="${w-8}" height="${h-8}" rx="20" fill="none" stroke="#2F3A68" stroke-width="9"/><rect x="4" y="4" width="${w-8}" height="${h-8}" rx="20" fill="none" stroke="${frame}" stroke-width="4"/>`;
}
const PAT_BG={train:patTrainBg,worm:patWormBg,beads:patBeadsBg};
GAMES.pattern = function(stage,L,done){
  const lv=patternLevel(L),turn=patTurn++,sc=PAT_SCENES[turn%3],v=Math.floor(turn/3),tpl=pick(lv.tpls,1)[0],per=patternPer(tpl,stage.clientWidth>stage.clientHeight*1.15);
  const q=patternMake(tpl,patternRows(per,lv,stage.clientWidth-24,stage.clientHeight-22),lv,Math.random,per);
  const {items,options}=patternItems(sc.sets[v%sc.sets.length],q.letters,lv);
  const root=div('g-pattern is-'+sc.id+(q.rows>3?' many':'')),scene=div('pattern-scene'),bg=div('pattern-bg'),tray=div('pattern-tray');
  root.append(scene,tray);scene.append(bg);stage.append(root);
  const skins=shuffle(PAT_CARS),go=(el,frames,o)=>el.animate&&!reduceMotion?el.animate(frames,o):null,clock=()=>performance.now();
  let geo=null,ready=false,finished=false,playing=0,playEnd=0,lastTouch=clock(),misses=0,filledCount=0;
  /* ---------- 一排一串 ---------- */
  const drivers=['orb_11','orb_6','orb_5','orb_9'],rows=[],cells=[];
  for(let r=0;r<q.rows;r++){
    const el=div('pattern-row'),head=div('pattern-head');
    if(sc.id==='train')head.innerHTML=patLoco(skins[r%skins.length])+`<div class="pattern-driver">${art(drivers[r%4])}</div>`;
    else if(sc.id==='worm')head.innerHTML=patWormHead(skins[r%skins.length]);
    else{head.innerHTML=`<div class="pattern-bow">${art('ribbon')}</div>`;const end=div('pattern-end');end.innerHTML=art('ribbon');el.append(end)}
    el.prepend(head);scene.append(el);
    const row={el,head,cells:[],r};head.row=row;rows.push(row);
    if(sc.id==='beads'){row.string=div('pattern-string');el.prepend(row.string)}
    for(let i=0;i<per;i++){
      const k=r*per+i,gap=q.gaps.includes(k),item=items[q.seq[k]],c={el:div('pattern-cell'+(gap?' gap':'')),k,i,row,item,letter:q.seq[k],gap,filled:!gap,flying:false};
      // 重複單位輪流用兩種顏色，規律看得更清楚
      const unit=Math.floor(i/tpl.length)+r*(per/tpl.length),skin=sc.id==='worm'?skins[r%skins.length]:lv.units?skins[(unit%2)+(q.rows>4?0:1)]:skins[(r+1)%skins.length];
      const inner=`<div class="pattern-item">${gap?'':art(item.id)}</div>${gap?'<div class="pattern-hole"><b>?</b></div>':''}`;
      c.el.innerHTML=`<div class="pattern-body">${sc.id==='train'?patCarBack(skin)+inner+patCarFront(skin):sc.id==='worm'?patWormBody(skin)+inner:'<i class="pattern-pearl"></i>'+inner}</div>`;
      c.body=c.el.firstChild;c.itemEl=c.el.querySelector('.pattern-item');c.hole=c.el.querySelector('.pattern-hole');
      c.el.style.zIndex=20-i;c.el.cell=c;row.cells.push(c);cells.push(c);el.append(c.el);
    }
  }
  const gaps=q.gaps.map(k=>cells[k]),next=()=>gaps.find(c=>!c.filled&&!c.flying);
  const mark=()=>{const n=next();gaps.forEach(c=>c.el.classList.toggle('now',c===n))};
  /* ---------- 聲音和跳 ---------- */
  // 每一種東西有自己的音高，聽得到規律；三個場景音色不同
  function note(letter,vol=1,delay=0){
    const f=SCALE[[0,2,4,7,9][letter]];
    if(sc.id==='train'){tone(f,.2,'triangle',delay,.2*vol);tone(f*2,.1,'sine',delay,.05*vol)}
    else if(sc.id==='worm'){tone(f,.15,'sine',delay,.26*vol);tone(f*4,.04,'sine',delay,.05*vol)}
    else{tone(f*2,.4,'sine',delay,.13*vol);tone(f*3,.25,'sine',delay+.02,.04*vol)}
  }
  function jump(c,k=1,ms=340){
    const u=geo.cell,el=sc.id==='train'?c.itemEl:c.body;
    go(el,[{translate:'0 0',scale:1},{translate:`0 ${-u*.2*k}px`,scale:'.95 1.08',offset:.35},{translate:'0 0',scale:'1.1 .9',offset:.72},{translate:'0 0',scale:1}],{duration:ms,easing:'ease-out'});
    if(sc.id==='train')go(c.body,[{scale:1},{scale:'1.03 .97',offset:.75},{scale:1}],{duration:ms});
  }
  function sing(c,vol=1){
    if(c.filled){jump(c);note(c.letter,vol);FX.burst(center(c),{n:2,speed:110,size:4,life:.45,up:120,colors:['#fff','#FFD35C','#FF9EC4']});return}
    go(c.hole,[{scale:1},{scale:1.22,offset:.4},{scale:1}],{duration:340,easing:'ease-out'});tone(150,.05,'sine',0,.1);
  }
  const center=c=>{const b=c.itemEl.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]};
  // 從頭唱一遍
  function play(list=cells,beat=lv.beat,wait=0){
    const id=++playing;playEnd=clock()+wait+list.length*beat+200;
    list.forEach((c,i)=>FX.after(wait+i*beat,()=>{if(id===playing&&!finished)sing(c)}));
  }
  /* ---------- 選項：點一下自己跳過去，也可以拖 ---------- */
  const pieces=options.map(item=>{
    const p={item,el:div('pattern-piece'),drag:null,busy:false};
    p.el.dataset.tap='1';p.el.innerHTML=`<div class="pattern-chip">${art(item.id)}</div>`;p.chip=p.el.firstChild;
    tray.append(p.el);bind(p);return p;
  });
  const right=c=>pieces.find(p=>p.item.id===c.item.id);
  function nearGap(x,y){
    let best=null,bd=Math.max(54,geo.cell*.9);
    for(const c of gaps)if(!c.filled&&!c.flying){const [cx,cy]=center(c),d=Math.hypot(cx-x,cy-y);if(d<bd){bd=d;best=c}}
    return best;
  }
  function bind(p){
    const el=p.el;
    const hot=c=>{const d=p.drag;if(d.hot===c)return;d.hot?.el.classList.remove('hot');d.hot=c;el.classList.toggle('over',!!c);if(c){c.el.classList.add('hot');sfx.click();buzz(8)}};
    const place=(dx,dy,t)=>{el.style.transform=`translate(${dx}px,${dy-DRAG_LIFT}px) rotate(${t}deg) scale(1.14)`};
    el.addEventListener('pointerdown',e=>{
      e.preventDefault();
      if(finished||p.busy||p.drag)return;
      try{el.setPointerCapture(e.pointerId)}catch(_){}
      p.drag={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,tilt:0,moved:false,hot:null};
      el.classList.add('held');sfx.pop();buzz(12);place(0,0,0);
    });
    el.addEventListener('pointermove',e=>{
      const d=p.drag;if(!d||e.pointerId!==d.id)return;
      const dx=e.clientX-d.x,dy=e.clientY-d.y;
      if(Math.hypot(dx,dy)>=TAP_SLOP)d.moved=true;
      d.tilt+=(Math.max(-16,Math.min(16,(e.clientX-d.lx)*1.6))-d.tilt)*.35;d.lx=e.clientX;place(dx,dy,d.tilt);
      if(d.moved){const b=el.getBoundingClientRect();hot(nearGap(b.left+b.width/2,b.top+b.height/2))}
    });
    const up=e=>{
      const d=p.drag;if(!d||e.pointerId!==d.id)return;
      const target=d.hot;hot(null);p.drag=null;el.classList.remove('held');
      if(e.type==='pointerup'&&!finished){
        if(d.moved&&target){answer(target,p,true);return}
        if(!d.moved){el.style.transform='';answer(next(),p,false);return}
        FX.after(230,()=>FX.squash(p.chip,260));
      }
      // 拖到別的地方放開：滑回去，不算答錯
      el.style.transform='';sfx.slide();
    };
    el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  }
  function answer(c,p,dragged){
    if(!c){p.el.style.transform='';FX.pop(p.chip);return}
    ++playing;
    if(p.item.id===c.item.id)put(c,p,dragged);else spit(c,p,dragged);
  }
  // 對了：飛進缺口
  function put(c,p,dragged){
    misses=0;c.flying=true;mark();
    const a=FX.center(p.el),size=c.itemEl.getBoundingClientRect().width;
    p.el.style.transform='';p.el.classList.add('used');
    FX.after(380,()=>p.el.classList.remove('used'));
    sfx.whoosh();
    FX.fly(art(c.item.id),a,center(c),{size,arc:dragged?14:geo.cell*1.1,ms:dragged?170:430,spin:dragged?0:360,then:()=>land(c)});
  }
  function land(c){
    c.filled=true;c.flying=false;const no=filledCount++;
    c.itemEl.innerHTML=art(c.item.id);c.el.classList.remove('gap','now','hot');c.el.classList.add('filled');c.hole.remove();
    note(c.letter,1);sfx.merge(2+no*2);buzz(30);say(c.item.n);
    const at=center(c);FX.ring(at,{r:geo.cell*1.05,color:'#FFD35C',w:10});FX.burst(at,{n:16,speed:290});FX.burst(at,{n:6,shape:'heart',colors:['#FF7AA8','#FFB3CF'],speed:190});
    FX.squash(c.body,420);
    c.row.cells.filter(o=>Math.abs(o.i-c.i)===1&&o.filled).forEach(o=>go(o.body,[{translate:'0 0'},{translate:`${(o.i-c.i)*geo.cell*.06}px 0`,offset:.35},{translate:'0 0'}],{duration:380,easing:'ease-out'}));
    go(c.row.head,[{translate:'0 0',rotate:'0deg'},{translate:`0 ${-geo.cell*.06}px`,rotate:'-4deg',offset:.4},{translate:'0 0',rotate:'0deg'}],{duration:420,easing:'ease-out'});
    mark();
    if(gaps.every(o=>o.filled))finale();
    else play(c.row.cells,Math.min(150,lv.beat*.6),420);
  }
  // 不對：飛過去咬一下，被彈回來
  function spit(c,p,dragged){
    misses++;p.busy=true;
    const el=p.el,a=FX.center(el),b=center(c),nudge=()=>{sfx.bonk();buzz(10);FX.shake(c.hole,7,340);FX.ring(b,{r:geo.cell*.55,color:'#C9CFF0',w:5})};
    const free=()=>{p.busy=false;FX.squash(p.chip,280);sfx.bubble();help()};
    el.classList.add('back');
    if(dragged){
      const now=el.style.transform;el.style.transform='';nudge();
      go(el,[{transform:now},{transform:now+' rotate(14deg)',offset:.16},{transform:now+' rotate(-14deg)',offset:.32},{transform:now,offset:.45},{transform:'translate(0,-18px)',offset:.86},{transform:'none'}],{duration:640,easing:'ease-in-out'});
      FX.after(reduceMotion?60:650,()=>{el.classList.remove('back');free()});return;
    }
    const dx=b[0]-a.x,dy=b[1]-a.y,k=Math.max(.4,Math.min(1,geo.cell*.8/geo.p)),lift=geo.cell*.5;
    go(el,[{transform:'none'},{transform:`translate(${dx*.5}px,${dy*.5-lift}px) scale(${(1+k)/2}) rotate(-20deg)`,offset:.22},{transform:`translate(${dx}px,${dy}px) scale(${k})`,offset:.42},{transform:`translate(${dx-8}px,${dy}px) scale(${k}) rotate(-10deg)`,offset:.5},{transform:`translate(${dx+8}px,${dy}px) scale(${k}) rotate(10deg)`,offset:.58},{transform:`translate(${dx*.45}px,${dy*.45-lift}px) scale(${(1+k)/2}) rotate(160deg)`,offset:.8},{transform:'translate(0,0) rotate(360deg)'}],{duration:820,easing:'ease-in-out'});
    FX.after(reduceMotion?20:345,nudge);
    FX.after(reduceMotion?120:830,()=>{el.classList.remove('back');free()});
  }
  // 錯了好幾次：再唱一次那一排，對的選項自己晃一晃
  function help(){
    if(finished||misses<[9,2,4,6][diff])return;
    const c=next();if(!c)return;misses=0;
    const example=rows.find(r=>r.cells.every(o=>o.filled))||c.row;
    play(example.cells,220,100);
    FX.after(100+example.cells.length*220+250,()=>{const n=next(),p=n&&right(n);if(p&&!p.busy&&!p.drag){FX.wobble(p.chip,12,700);FX.ring(p.el,{r:geo.p*.75,color:'#FFD35C'});sfx.sparkle()}});
  }
  /* ---------- 摸場景：每一格都是樂器 ---------- */
  root.addEventListener('pointerdown',()=>{lastTouch=clock()},true);
  scene.addEventListener('pointerdown',e=>{
    e.preventDefault();
    const c=e.target.closest?.('.pattern-cell')?.cell,row=e.target.closest?.('.pattern-head')?.row;
    if(row){
      buzz(15);FX.squash(row.head,380);FX.ring(row.head,{r:geo.cell*.7,color:'#fff'});
      if(sc.id==='train')toot();else if(sc.id==='worm')sfx.bubble();else sfx.sparkle();
      if(!finished)play(cells,lv.beat,260);
      return;
    }
    if(c&&c.filled){buzz(12);sing(c);return}
    if(c){
      // 點缺口：缺口跳一下，下面的選項也跳，表示要從下面選
      buzz(10);sing(c);sfx.pop();if(!finished)pieces.forEach((p,i)=>FX.after(i*70,()=>{if(!p.drag&&!p.busy)FX.pop(p.chip,1.14,300)}));return;
    }
    tone(330,.08,'sine',0,.1);FX.ring([e.clientX,e.clientY],{r:34,color:'#fff',w:5});FX.burst([e.clientX,e.clientY],{n:4,shape:sc.id==='beads'?'star':'heart',speed:100,size:5,life:.5});
  });
  function toot(){tone(740,.18,'triangle',0,.14);tone(932,.18,'triangle',0,.12);tone(740,.32,'triangle',.22,.14);tone(932,.32,'triangle',.22,.12)}
  function puff(row,n=1){
    const b=row.head.getBoundingClientRect();
    FX.burst([b.left+b.width*.25,b.top+b.height*.3],{n,shape:'smoke',colors:['#FFFFFF','#EEF3FF','#FFE9F2'],speed:46,size:geo.cell*.1,life:.9,g:-90,up:60});
  }
  /* ---------- 收尾 ---------- */
  function finale(){
    finished=true;++playing;root.classList.add('won');
    const step=Math.min(48,560/cells.length);
    // 整串波浪跳舞，再唱一遍規律
    cells.forEach((c,i)=>FX.after(180+i*step,()=>{jump(c,1.5,460);if(i%Math.ceil(cells.length/12)===0)note(c.letter,.8);if(i%3===0)FX.burst(center(c),{n:4,speed:190,size:6})}));
    FX.after(180+cells.length*step+150,leave);
    FX.after(reduceMotion?500:1380,done);
  }
  function leave(){
    buzz(30);if(sc.id!=='train')sfx.fanfare();
    if(sc.id==='train'){
      // 汽笛、冒煙、火車一台接一台開走
      toot();say('火車出發囉！');root.classList.add('rolling');
      for(let i=0;i<9;i++)FX.after(350+i*(200-i*9),()=>noise(.1,{type:'bandpass',from:700,to:300,q:1.2,vol:.1}));
      rows.forEach((row,r)=>go(row.el,[{translate:'0 0'},{translate:`${geo.cell*.12}px 0`,offset:.14},{translate:`${-(geo.x0+geo.span*geo.cell+40)}px 0`}],{duration:1300,delay:r*130,easing:'cubic-bezier(.6,0,.8,.6)',fill:'forwards'}));
      let t=0;FX.loop(dt=>{t+=dt;if(t>1.6)return false;if(Math.random()<.4)rows.forEach((r,i)=>{if(t<1.2+i*.13)puff(r)})});
    }else if(sc.id==='worm'){
      // 毛毛蟲扭一扭，變出蝴蝶飛走
      root.classList.add('dance');
      rows.forEach((row,r)=>{
        FX.burst(row.head,{n:14,shape:'heart',colors:['#FF7AA8','#FFD35C','#B79CF5','#7CCBFA'],speed:260});
        [0,1].forEach(j=>FX.after(r*110+j*180,()=>{const a=center(row.cells[(j*2+1)%per]),s=FX.center(scene);sfx.sparkle();FX.fly(art('butterfly'),a,[s.x+(j?1:-1)*geo.iw*(.14+.1*r),s.y-geo.ih*(.36-.08*r)],{size:geo.cell*.9,arc:geo.cell*(.8+r*.3),ms:1000,spin:j?14:-14})}));
      });
    }else{
      // 項鍊搖一搖發光，兩隻小貓跑出來看
      root.classList.add('dance');
      const s=Math.min(geo.iw*.4,geo.ih*.5);
      pick(['orange','gray','calico','white','black'],2).forEach((k,i)=>FX.after(i*140,()=>{
        const cat=div('pattern-cat');cat.innerHTML=art('kitten_full_'+k);
        cat.style.cssText=`width:${s}px;height:${s}px;font-size:${s}px;${i?'right':'left'}:${geo.iw*.04}px`;scene.append(cat);
        sfx.bubble();FX.after(260,()=>FX.burst(cat,{n:12,shape:'heart',colors:['#FF7AA8','#FFB3CF','#FFD35C'],speed:260}));
      }));
      cells.forEach((c,i)=>{if(i%2===0)FX.after(i*30,()=>FX.burst(center(c),{n:4,speed:150,size:6,colors:['#fff','#FFE27A','#FFB3CF']}))});
      FX.after(160,()=>{sfx.sparkle();FX.ring(scene,{r:geo.iw*.5,color:'#fff',w:12})});
    }
  }
  /* ---------- 開場 ---------- */
  function enter(){
    sfx.whoosh();
    if(sc.id==='train'){root.classList.add('rolling');toot();FX.after(800,()=>root.classList.remove('rolling'))}
    rows.forEach((row,r)=>{
      // 從頭的地方一節一節伸展開來
      go(row.el,[{translate:`0 ${-geo.cell*.12}px`,opacity:0},{translate:'0 0',opacity:1}],{duration:200,delay:r*40,fill:'backwards'});
      row.cells.forEach((c,i)=>go(c.el,[{translate:`${-(i*.98+.5)*geo.cell}px 0`},{translate:'0 0'}],{duration:640,delay:r*40,easing:'cubic-bezier(.2,.9,.3,1)',fill:'backwards'}));
      FX.after(560+r*50,()=>{sfx.click();FX.squash(row.head,360);const last=row.cells.at(-1);go(last.body,[{translate:'0 0'},{translate:`${-geo.cell*.07}px 0`,offset:.4},{translate:'0 0'}],{duration:320})});
      if(sc.id==='train')FX.after(350+r*60,()=>puff(row,3));
    });
    pieces.forEach((p,i)=>go(p.el,[{transform:'translateY(16px) scale(.82)',opacity:0},{transform:'translateY(-8px) scale(1.08)',opacity:1,offset:.65},{transform:'none',opacity:1}],{duration:380,delay:60+i*70,easing:'ease-out',fill:'backwards'}));
    FX.after(reduceMotion?60:320,()=>{ready=true});
    // 先唱一次規律給小孩聽
    play(cells,lv.beat,900);
  }
  // 普通：發呆太久就再唱一次
  (function again(){FX.after(1000,()=>{
    if(finished)return;
    if(diff===1&&clock()-lastTouch>9000&&clock()>playEnd){lastTouch=clock();play()}
    if(sc.id==='train'&&Math.random()<.5)puff(rows[Math.floor(Math.random()*rows.length)]);
    again();
  })})();
  mark();
  idleHint(()=>{
    if(!ready||finished)return;
    const c=next(),p=c&&right(c);
    return p&&!p.busy?{tap:p.el}:undefined;
  });
  return ()=>{
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    const first=!geo,g=geo=patternFit(W,H,per,q.rows,pieces.length,sc),u=g.cell,px=(e,b)=>{e.style.left=b.x+'px';e.style.top=b.y+'px';e.style.width=b.w+'px';e.style.height=b.h+'px'};
    px(scene,g.scene);px(tray,g.tray);
    root.style.setProperty('--c',u+'px');root.style.setProperty('--p',g.p+'px');root.style.setProperty('--k',Math.min(1,u*.8/g.p));
    tray.style.padding=g.land?`0 ${(g.tray.w-8-g.cols*g.p-12*(g.cols-1))/2-1}px`:'0 4px';
    bg.innerHTML=`<svg width="${g.iw}" height="${g.ih}" viewBox="0 0 ${g.iw} ${g.ih}" aria-hidden="true">${PAT_BG[sc.id](g,v)}</svg>`;
    rows.forEach((row,r)=>{
      px(row.el,{x:g.x0,y:g.bases[r]-u*PAT_TALL,w:u*g.span,h:u*PAT_TALL});
      const sag=i=>{const t=(i+.5)/per;return sc.id==='beads'?g.sag*4*t*(1-t)-g.sag*.4:0};
      row.cells.forEach((c,i)=>{c.el.style.left=u*(sc.left+i)+'px';c.el.style.top=sag(i)+'px'});
      if(row.string){
        const y=u*PAT_TALL*.5,l=u*.42,e=u*(g.span-.3),m=(l+e)/2,d=`M${l} ${y-g.sag*.4}Q${m} ${y+g.sag*1.56} ${e} ${y-g.sag*.4}`;
        let swag='';
        if(g.swag){
          const drop=g.swag*2,top=y+u*.06,n=Math.round(per*3.4),cy=top+drop*.5+u*.14;
          for(let i=1;i<n;i++){const t=i/n,x=(1-t)*(1-t)*l+2*t*(1-t)*m+t*t*e,yy=top+2*t*(1-t)*drop;swag+=`<circle cx="${x}" cy="${yy}" r="${u*(i%2?.068:.095)}" fill="${i%2?'#FFF6E8':'#fff'}" stroke="#2F3A68" stroke-width="2.4"/><circle cx="${x-u*.025}" cy="${yy-u*.03}" r="${u*.022}" fill="#fff"/>`}
          swag+=`<path transform="translate(${m} ${cy}) scale(${u/52})" d="M0 15C-22-1-17-16-8-16c5 0 8 4 8 8 0-4 3-8 8-8 9 0 14 15-8 31z" fill="#FF6F9F" ${PAT_INK} stroke-width="2.2"/><ellipse cx="${m-u*.13}" cy="${cy-u*.13}" rx="${u*.07}" ry="${u*.045}" fill="#fff" opacity=".85" transform="rotate(-30 ${m-u*.13} ${cy-u*.13})"/>`;
        }
        row.string.innerHTML=`<svg width="${u*g.span}" height="${u*PAT_TALL}" aria-hidden="true">${swag}<path d="${d}" fill="none" stroke="#2F3A68" stroke-width="7" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#FFE7A6" stroke-width="3" stroke-linecap="round"/></svg>`;
      }
    });
    if(first)enter();
  };
};
GAMES.pattern.lines=[...new Set([...Object.values(PAT_ITEMS).flat(2).map(i=>i[1]),'火車出發囉！'])];
