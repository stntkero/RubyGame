// 顏色分類：把小球餵給一樣顏色的大嘴巴，吃進透明的肚子裡彈來彈去；吃飽了打嗝、鼓起來、跳走
/* ---------- 關卡（純函式） ---------- */
// n 幾種顏色、per 每種幾顆、mix 同一種顏色有幾種東西（紅色的可能是蘋果也可能是糖果）
function colorLevel(L){
  const k=Math.max(0,Math.min(L,11));
  return {n:[2,2,3,3,3,4,4,4,5,5,6,6][k],per:L>=4?3:2,mix:L>=9?3:L>=6?2:1};
}
// 出題：回傳每一顆球 {k:顏色, theme:樣子}，同色不會全部排在一起
function colorDeal(L,keys,themes,mix=shuffle){
  const {per}=colorLevel(L),all=keys.flatMap(k=>Array.from({length:per},(_,i)=>({k,theme:themes[i%themes.length]})));
  let best=mix(all),score=1e9;
  for(let t=0;t<12;t++){
    const a=mix(all),s=a.filter((b,i)=>i&&b.k===a[i-1].k).length;
    if(s<score){score=s;best=a}
  }
  return best;
}
// 版面：上面站幾個大嘴巴、下面的盤子放 m 顆球（q：還有人在盤子後面排隊）。全部用像素，原點是遊戲區左上角
function colorLayout(W,H,n,m,q=0){
  const wide=W>H*1.2;
  if(wide||n<4)return colorRows(W,H,n,m,q,1);
  // 一排站得下（夠寬）就一排，球可以比較大
  const a=colorRows(W,H,n,m,q,1),b=colorRows(W,H,n,m,q,2);
  return a.w>=80&&a.w*.8+a.s>b.w*.8+b.s?a:b;
}
function colorRows(W,H,n,m,q,rows){
  const pad=8,bottom=16,plank=16,wide=W>H*1.2,side=wide&&n<=3,per=Math.ceil(n/rows);
  const A=side?{x:pad,y:4,w:W*.55-pad,h:H-4-bottom}:{x:pad,y:4,w:W-pad*2,h:(H-4-bottom)*(wide?.58:rows>1?.6:.5)};
  let h=A.h/rows-plank,w=Math.min(A.w/per-(W<400?4:12),h/1.34,270);
  h=Math.min(h,w*1.86);
  // 站不滿就把空間讓給球
  if(!side)A.h=rows*(h+plank);
  const cellH=A.h/rows,cans=[],planks=[];
  for(let r=0;r<rows;r++){
    const list=r?n-per:Math.min(per,n),y=side?A.y+(A.h-h-plank)/2:A.y+r*cellH;
    planks.push({y:y+h,x:side?0:0,w:side?W*.55:W});
    for(let i=0;i<list;i++)cans.push({x:A.x+A.w*(i+.5)/list*(list/per)+A.w*(1-list/per)/2-w/2,y,w,h});
  }
  const T=side?{x:W*.55+8,y:10,w:W*.45-16,h:H-10-bottom}:{x:pad,y:A.y+A.h+(q?20:10),w:W-pad*2,h:H-bottom-(A.y+A.h+(q?20:10))};
  const inX=T.x+9,inY=T.y+11,inW=T.w-18,inH=T.h-20;
  let cols=1,s=0;
  for(let c=1;c<=m;c++){const v=Math.min(inW/c,inH/Math.ceil(m/c));if(v>s+.5){s=v;cols=c}}
  const lines=Math.ceil(m/cols),cw=inW/cols,ch=inH/lines;
  s=Math.min(s*.95,190);
  const balls=Array.from({length:m},(_,i)=>{
    const r=Math.floor(i/cols),left=r===lines-1?m-cols*(lines-1):cols;
    return {x:inX+inW/2+((i%cols)-(left-1)/2)*Math.min(cw,s*1.35),y:inY+ch*(r+.5)};
  });
  return {cans,planks,tray:T,balls,s,w,h};
}
// 盤子一次放幾顆：球太多會變很小，多的先在盤子後面排隊（至少放 6 顆）
function colorCap(W,H,n,m){
  for(let v=m;v>6;v--)if(colorLayout(W,H,n,v,m-v).s>=(W>H*1.2?56:60))return v;
  return Math.min(m,6);
}
// 肚子裡一顆球的半徑：全部裝得下又盡量大
function colorRadius(w,h,per){
  let best=Math.min(w/per,h);
  for(let d=best;d<=Math.min(w,h);d++){
    // 左右交錯往上疊；第三顆可能坐在前兩顆中間
    const gap=Math.min(w-d,d),step=Math.sqrt(d*d-gap*gap),up=Math.max((per-1)*step,per>2?Math.sqrt(d*d-gap*gap/4):0);
    if(d+up<=h*.97)best=d;
  }
  return best/2*.96;
}
// 肚子裡的小球：重力、圓角牆、互相碰撞。balls:{x,y,vx,vy,r,a,hit}，box:{w,h,r}。回傳真正移動的最快速度（卡住的不算）
function colorStep(balls,box,dt){
  const sub=4,h=dt/sub;let top=0;
  for(const b of balls){b.hit=0;b.x0=b.x;b.y0=b.y}
  for(let s=0;s<sub;s++){
    for(const b of balls){b.vy+=1900*h;b.x+=b.vx*h;b.y+=b.vy*h}
    for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
      const p=balls[i],q=balls[j];let dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);const min=p.r+q.r;
      if(d>=min)continue;
      if(d<.01){dx=.7;dy=.7;d=1}
      dx/=d;dy/=d;const push=(min-d)/2;
      p.x-=dx*push;p.y-=dy*push;q.x+=dx*push;q.y+=dy*push;
      const v=(q.vx-p.vx)*dx+(q.vy-p.vy)*dy;
      if(v<0){const e=-v*(v<-90?.72:.5);p.vx-=dx*e;p.vy-=dy*e;q.vx+=dx*e;q.vy+=dy*e;p.hit=Math.max(p.hit,-v);q.hit=Math.max(q.hit,-v)}
    }
    for(const b of balls){
      const bounce=(nx,ny)=>{ // 法線朝內
        const v=b.vx*nx+b.vy*ny;if(v>=0)return;
        const k=v<-110?1.5:1;b.vx-=nx*v*k;b.vy-=ny*v*k;b.hit=Math.max(b.hit,-v);
        b.vx*=.985;
      };
      if(b.x<b.r){b.x=b.r;bounce(1,0)}
      if(b.x>box.w-b.r){b.x=box.w-b.r;bounce(-1,0)}
      if(b.y>box.h-b.r){b.y=box.h-b.r;bounce(0,-1)}
      const R=Math.max(box.r,b.r),cx=b.x<R?R:b.x>box.w-R?box.w-R:b.x,cy=b.y>box.h-R?box.h-R:b.y,ox=b.x-cx,oy=b.y-cy,o=Math.hypot(ox,oy);
      if(oy>0&&o>R-b.r&&o>.001){b.x=cx+ox/o*(R-b.r);b.y=cy+oy/o*(R-b.r);bounce(-ox/o,-oy/o)}
    }
  }
  for(const b of balls){
    // 靠在別人身上、其實沒在動的：把重力累積的速度放掉，才會真的停下來
    const d=Math.hypot(b.x-b.x0,b.y-b.y0)/dt,v=Math.hypot(b.vx,b.vy);
    if(v<170&&d<v*.6){b.vx*=.5;b.vy*=.5}
    b.vx*=.99;b.a+=Math.max(-d,Math.min(d,b.vx))/b.r*dt;top=Math.max(top,d);
  }
  return top;
}

/* ---------- 美術 ---------- */
// 每個顏色的深淺＋專屬圖案（色弱也分得出來）：紅愛心、黃星星、藍水滴、綠葉子、紫六角、橘三角
const COLOR_LOOK={
  red:{c:'#FF7377',d:'#D63F4B',l:'#FFC2C0',p:'<path d="M12 21C4 15 2 11 2 8 2 4.500 4.500 3 7 3 9.500 3 11 4.500 12 6.500 13 4.500 14.500 3 17 3 19.500 3 22 4.500 22 8 22 11 20 15 12 21Z"/>'},
  yellow:{c:'#FFD34E',d:'#DE9C14',l:'#FFF0B3',p:'<path d="M12 1.500L15.200 8.600 22.800 9.400 17.100 14.500 18.700 22 12 18.100 5.300 22 6.900 14.500 1.200 9.400 8.800 8.600Z"/>'},
  blue:{c:'#5FB6FA',d:'#237FCB',l:'#C6E6FF',p:'<path d="M12 1.500C17 8 20 11.500 20 15 20 19.500 16.500 22.500 12 22.500 7.500 22.500 4 19.500 4 15 4 11.500 7 8 12 1.500Z"/>'},
  green:{c:'#6AD29C',d:'#2C9464',l:'#C5F3D8',p:'<path d="M12 11.500C5 8.500 6 1.500 9.500 1.500 11.200 1.500 12 3 12 3.600 12 3 12.800 1.500 14.500 1.500 18 1.500 19 8.500 12 11.500 15 4.800 22.500 5.800 22.500 9.500 22.500 11.200 21 12 20.400 12 21 12 22.500 12.800 22.500 14.500 22.500 18 15.500 19 12.500 12.500Q13 17.500 16 22L12.500 23Q10.500 18.500 11.500 12.500C8.500 19 1.500 18 1.500 14.500 1.500 12.800 3 12 3.600 12 3 12 1.500 11.200 1.500 9.500 1.500 5.800 9 4.800 12 11.500Z"/>'},
  purple:{c:'#AE88FF',d:'#6E43D0',l:'#E2D4FF',p:'<path d="M7 2.500H17L22.500 12 17 21.500H7L1.500 12Z"/>'},
  orange:{c:'#FFA25C',d:'#D9671C',l:'#FFDCBD',p:'<path d="M10 3.200Q12 .5 14 3.200L22.400 18Q23.500 21.500 20 21.500H4Q.5 21.500 1.600 18Z"/>'}
};
const COLOR_THEMES=['jelly','candy','pet','fruit','yarn'];
const COLOR_PETS={red:'orb_1',yellow:'orb_2',blue:'orb_7',green:'orb_3',purple:'orb_4',orange:'orb_6'};
const COLOR_FAMILIES=['zoo','robot','monster','mail'];
const COLOR_SAY={full:'吃飽了！'};
const colorMark=(k,fill)=>`<svg class="co-sym" viewBox="0 0 24 24" aria-hidden="true"><g fill="${fill}" stroke="#2F3A68" stroke-width="1.600" stroke-linejoin="round">${COLOR_LOOK[k].p}</g></svg>`;
// 肚皮上的花紋
const colorTile=k=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 60'><g fill='#fff' opacity='.34'><g transform='translate(4 4) scale(.8)'>${COLOR_LOOK[k].p.replace(/"/g,"'")}</g><g transform='translate(34 34) scale(.8)'>${COLOR_LOOK[k].p.replace(/"/g,"'")}</g></g></svg>`)}")`;
const COLOR_INK='stroke="#2F3A68" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
// 小臉
const colorSmile=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><circle cx="-13" cy="0" r="5.500" fill="#2F3A68"/><circle cx="13" cy="0" r="5.500" fill="#2F3A68"/><circle cx="-11.200" cy="-2" r="1.900" fill="#fff"/><circle cx="14.800" cy="-2" r="1.900" fill="#fff"/><path d="M-7 7Q0 15 7 7" fill="none" stroke="#2F3A68" stroke-width="4" stroke-linecap="round"/><ellipse cx="-23" cy="8" rx="6" ry="3.800" fill="#FF6F91" opacity=".5"/><ellipse cx="23" cy="8" rx="6" ry="3.800" fill="#FF6F91" opacity=".5"/></g>`;
const COLOR_FRUIT={
  red:(c,d)=>`<path d="M50 30C62 18 94 22 93 54 92 80 74 96 62 94 56 93 54 92 50 92 46 92 44 93 38 94 26 96 8 80 7 54 6 22 38 18 50 30Z" fill="${c}" ${COLOR_INK}/><path d="M12 62C16 84 30 92 40 90 50 87 52 90 62 90 76 88 88 74 88 58 84 76 68 82 50 80 32 80 18 76 12 62Z" fill="${d}" opacity=".5"/><path d="M50 30Q48 16 54 7" fill="none" stroke="#2F3A68" stroke-width="7" stroke-linecap="round"/><path d="M55 18C64 4 80 6 86 10 80 22 68 26 55 18Z" fill="#6AD29C" ${COLOR_INK}/>`,
  yellow:(c,d)=>`<path d="M50 12C72 12 84 26 89 40 99 44 99 56 89 60 84 78 70 90 50 90 30 90 16 78 11 60 1 56 1 44 11 40 16 26 28 12 50 12Z" fill="${c}" ${COLOR_INK}/><path d="M15 60C22 78 36 86 50 86 66 86 80 76 86 60 76 72 64 77 50 77 36 77 24 72 15 60Z" fill="${d}" opacity=".45"/><path d="M52 12C58 2 72 2 80 8 74 18 62 20 52 12Z" fill="#6AD29C" ${COLOR_INK}/>`,
  blue:(c,d)=>`<circle cx="50" cy="54" r="42" fill="${c}" ${COLOR_INK}/><path d="M12 64C20 86 36 94 50 94 66 94 82 84 88 64 78 78 64 84 50 84 36 84 22 78 12 64Z" fill="${d}" opacity=".5"/><path d="M28 20L35 8 43 17 50 5 57 17 65 8 72 20Q50 34 28 20Z" fill="${d}" ${COLOR_INK}/>`,
  green:(c,d)=>`<path d="M50 16C62 16 66 28 70 42 76 50 88 56 88 70 88 86 70 95 50 95 30 95 12 86 12 70 12 56 24 50 30 42 34 28 38 16 50 16Z" fill="${c}" ${COLOR_INK}/><path d="M15 74C20 88 36 92 50 92 66 92 80 88 85 74 76 82 64 85 50 85 36 85 24 82 15 74Z" fill="${d}" opacity=".5"/><path d="M50 18Q48 10 52 4" fill="none" stroke="#2F3A68" stroke-width="7" stroke-linecap="round"/><path d="M54 12C62 2 76 4 82 10 74 18 62 20 54 12Z" fill="#8FE0B2" ${COLOR_INK}/>`,
  purple:(c,d)=>`<g fill="${c}" ${COLOR_INK}><circle cx="28" cy="38" r="19"/><circle cx="72" cy="38" r="19"/><circle cx="20" cy="62" r="17"/><circle cx="80" cy="62" r="17"/><circle cx="36" cy="80" r="17"/><circle cx="64" cy="80" r="17"/><circle cx="50" cy="55" r="31"/></g><path d="M22 64A31 31 0 0 0 78 64 32 32 0 0 1 22 64Z" fill="${d}" opacity=".5"/><path d="M50 26Q49 14 54 5" fill="none" stroke="#2F3A68" stroke-width="7" stroke-linecap="round"/><path d="M50 20C38 22 26 16 22 6 36 2 48 8 50 20Z" fill="#6AD29C" ${COLOR_INK}/>`,
  orange:(c,d)=>`<circle cx="50" cy="54" r="42" fill="${c}" ${COLOR_INK}/><path d="M12 64C20 86 36 94 50 94 66 94 82 84 88 64 78 78 64 84 50 84 36 84 22 78 12 64Z" fill="${d}" opacity=".45"/><g fill="${d}" opacity=".5"><circle cx="24" cy="42" r="2.500"/><circle cx="76" cy="44" r="2.500"/><circle cx="62" cy="28" r="2.500"/><circle cx="36" cy="84" r="2.500"/></g><path d="M50 16C56 2 74 2 82 8 76 20 62 24 50 16Z" fill="#6AD29C" ${COLOR_INK}/>`
};
// 一顆球的圖
function colorBall(k,theme){
  const {c,d,l}=COLOR_LOOK[k],shine='<ellipse cx="32" cy="27" rx="12" ry="7.500" fill="#fff" opacity=".85" transform="rotate(-32 32 27)"/><circle cx="50" cy="17" r="3.500" fill="#fff" opacity=".8"/>';
  let body;
  if(theme==='candy')body=art('candy_'+k);
  else if(theme==='pet')body=art(COLOR_PETS[k]);
  else if(theme==='fruit')body=`<svg viewBox="0 0 100 100" aria-hidden="true">${COLOR_FRUIT[k](c,d)}<ellipse cx="${k==='green'?40:30}" cy="${k==='green'?36:42}" rx="${k==='green'?5:8}" ry="5" fill="#fff" opacity=".75" transform="rotate(-32 30 42)"/>${colorSmile(50,58,.95)}</svg>`;
  else if(theme==='yarn')body=`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M74 86Q92 84 92 94" fill="none" stroke="#2F3A68" stroke-width="11" stroke-linecap="round"/><path d="M74 86Q92 84 92 94" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/><path d="M14 40L16 8 42 22Z M86 40L84 8 58 22Z" fill="${c}" ${COLOR_INK}/><path d="M22 30L22 17 33 23Z M78 30L78 17 67 23Z" fill="${l}"/><circle cx="50" cy="55" r="40" fill="${c}" ${COLOR_INK}/><g fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round" opacity=".75"><path d="M18 42Q40 24 74 28"/><path d="M28 28Q50 18 66 20"/><path d="M14 66Q40 92 76 84"/><path d="M22 76Q44 94 64 92"/><path d="M84 44Q90 62 78 78"/></g><path d="M16 50Q42 30 80 36" fill="none" stroke="${l}" stroke-width="4" stroke-linecap="round"/><ellipse cx="50" cy="60" rx="31" ry="20" fill="${l}" opacity=".9"/>${colorSmile(50,58)}</svg>`;
  else body=`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 7C80 7 93 30 93 56 93 82 76 93 50 93 24 93 7 82 7 56 7 30 20 7 50 7Z" fill="${c}" ${COLOR_INK}/><path d="M50 13C72 13 86 30 87 50 70 40 30 40 13 50 14 30 28 13 50 13Z" fill="${l}" opacity=".75"/><path d="M11 62C14 82 30 89 50 89 70 89 86 82 89 62 82 76 66 80 50 80 34 80 18 76 11 62Z" fill="${d}" opacity=".55"/>${shine}${colorSmile(50,58)}</svg>`;
  return `<div class="co-in co-${theme}">${body}<i class="co-badge">${colorMark(k,c)}</i></div>`;
}
/* 大嘴巴：耳朵（頭頂）＋臉＋透明肚子 */
const COLOR_EARS={
  cat:(c,d,l)=>`<path d="M10 40L13 6Q15 1 20 4L44 24Z M90 40L87 6Q85 1 80 4L56 24Z" fill="${c}"/><path d="M19 27L19 14 31 23Z M81 27L81 14 69 23Z" fill="${l}" stroke="none"/>`,
  bear:(c,d,l)=>`<circle cx="19" cy="20" r="15" fill="${c}"/><circle cx="81" cy="20" r="15" fill="${c}"/><circle cx="19" cy="20" r="7" fill="${l}" stroke="none"/><circle cx="81" cy="20" r="7" fill="${l}" stroke="none"/>`,
  dog:(c,d)=>`<path d="M24 16C10 10 1 26 2 46 3 62 14 62 17 48Z M76 16C90 10 99 26 98 46 97 62 86 62 83 48Z" fill="${d}"/><path d="M44 22Q46 8 56 10 52 14 56 22" fill="${c}"/>`,
  mouse:(c,d,l)=>`<circle cx="18" cy="20" r="18" fill="${c}"/><circle cx="82" cy="20" r="18" fill="${c}"/><circle cx="18" cy="20" r="10" fill="${l}" stroke="none"/><circle cx="82" cy="20" r="10" fill="${l}" stroke="none"/>`,
  bunny:(c,d,l)=>`<path d="M26 34C14 22 14 0 25 1 35 2 38 18 37 32Z M74 34C86 22 86 0 75 1 65 2 62 18 63 32Z" fill="${c}"/><path d="M28 28C22 18 22 7 26 7 31 8 33 18 32 28Z M72 28C78 18 78 7 74 7 69 8 67 18 68 28Z" fill="${l}" stroke="none"/>`,
  chick:(c,d)=>`<path d="M40 26C34 14 38 6 45 8 46 0 56 0 57 8 64 6 66 16 60 26Z" fill="${d}"/><path d="M4 46C-3 56 2 70 10 72Z M96 46C103 56 98 70 90 72Z" fill="${c}"/>`
};
const COLOR_ROBOT=[
  (c,d,l)=>`<path d="M50 28V12" fill="none"/><circle cx="50" cy="9" r="8" fill="${l}"/><path d="M5 52H-1V72H5Z M95 52H101V72H95Z" fill="${d}"/>`,
  (c,d,l)=>`<path d="M32 28L26 12M68 28L74 12" fill="none"/><circle cx="25" cy="10" r="7" fill="${l}"/><circle cx="75" cy="10" r="7" fill="${l}"/><path d="M5 52H-1V72H5Z M95 52H101V72H95Z" fill="${d}"/>`,
  (c,d,l)=>`<path d="M34 26V16H66V26Z" fill="${d}"/><path d="M42 16Q50 2 58 16Z" fill="${l}"/><path d="M5 52H-1V72H5Z M95 52H101V72H95Z" fill="${d}"/>`
];
const COLOR_MONSTER=[
  (c,d,l)=>`<path d="M14 36C6 26 8 8 16 3 20 12 26 20 34 24Z M86 36C94 26 92 8 84 3 80 12 74 20 66 24Z" fill="${l}"/>`,
  (c,d,l)=>`<path d="M50 28V14" fill="none"/><circle cx="50" cy="9" r="8" fill="${l}"/><path d="M16 34L12 16 30 24Z M84 34L88 16 70 24Z" fill="${d}"/>`,
  (c,d)=>`<path d="M14 36L20 12 32 24 41 5 50 21 59 5 68 24 80 12 86 36Z" fill="${d}"/>`
];
function colorCan(k,family,i){
  const {c,d,l}=COLOR_LOOK[k],zoo=Object.keys(COLOR_EARS),kind=family==='zoo'?zoo[i%zoo.length]:family;
  const ears=family==='zoo'?COLOR_EARS[kind](c,d,l):family==='robot'?COLOR_ROBOT[i%3](c,d,l):family==='monster'?COLOR_MONSTER[i%3](c,d,l)
    :`<path d="M94 64V30" fill="none"/><path d="M94 30H112L107 37 112 44H94Z" fill="${l}" class="co-flag"/>`;
  const one=family==='monster'&&i%3===1;
  const eye=(x,y,r)=>`<g transform="translate(${x} ${y})"><g class="co-eye"><circle r="${r}" fill="#fff" stroke="#2F3A68" stroke-width="3"/><g class="co-pupil"><circle r="${r*.62}" fill="#2F3A68"/><circle cx="${r*.22}" cy="${-r*.26}" r="${r*.22}" fill="#fff"/></g></g><path class="co-shut" d="M${-r} ${r*.3}Q0 ${-r*.9} ${r} ${r*.3}" fill="none" stroke="#2F3A68" stroke-width="4" stroke-linecap="round"/></g>`;
  const plate=family==='robot'?`<rect x="7" y="2" width="86" height="32" rx="16" fill="${l}" stroke="#2F3A68" stroke-width="3"/>`:'';
  const muzzle=kind==='bear'||kind==='dog'?`<ellipse cx="50" cy="41" rx="31" ry="20" fill="${l}" opacity=".85"/><path d="M43 26H57Q56 33 50 34 44 33 43 26Z" fill="#2F3A68"/>`
    :kind==='cat'||kind==='mouse'||kind==='bunny'?`<path d="M44.500 27.500H55.500L50 33.500Z" fill="#FF7AA8" stroke="#2F3A68" stroke-width="2" stroke-linejoin="round"/><g stroke="#2F3A68" stroke-width="2" stroke-linecap="round" opacity=".7"><path d="M4 33L17 35M4 43L17 41M96 33L83 35M96 43L83 41"/></g>`
    :kind==='chick'?`<path d="M32 35Q50 21 68 35 50 42 32 35Z" fill="#FF9F45" stroke="#2F3A68" stroke-width="3" stroke-linejoin="round"/>`:'';
  const mouth=family==='mail'?'M22 34H78Q83 34 83 39V53Q83 59 77 59H23Q17 59 17 53V39Q17 34 22 34Z':'M27 35Q50 40 73 35 73 60 50 60 27 60 27 35Z';
  return `<div class="co-shade"></div><div class="co-bod"><svg class="co-ears" viewBox="0 0 100 80" aria-hidden="true"><g stroke="#2F3A68" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round">${ears}</g></svg>
<i class="co-foot"></i><i class="co-foot co-right"></i><div class="co-shell co-${family}"><div class="co-win"><div class="co-load"></div></div></div>
<svg class="co-face" viewBox="0 0 100 62" aria-hidden="true">${plate}<ellipse cx="9" cy="39" rx="8" ry="5" fill="#FF6F91" opacity=".5"/><ellipse cx="91" cy="39" rx="8" ry="5" fill="#FF6F91" opacity=".5"/>${one?eye(50,23,12):eye(26,18,12.500)+eye(74,18,12.500)}${muzzle}<g class="co-mouth"><path d="${mouth}" fill="#8A2848" stroke="#2F3A68" stroke-width="3.200" stroke-linejoin="round"/><path d="M35 53Q50 42 65 53 60 58.300 50 58.300 40 58.300 35 53Z" fill="#FF8FA8"/></g></svg>
<div class="co-tag">${colorMark(k,c)}</div></div>`;
}

let colorLast={theme:'',family:''};
GAMES.color=function(stage,L,done){
  const lv=colorLevel(L),g=gen,cols=pick(COLORS,lv.n),total=lv.n*lv.per;
  const fresh=(list,old)=>{const a=shuffle(list);return a[0]===old?[...a.slice(1),a[0]]:a};
  // 普通第一關先用最好懂的：一樣的小球
  const themes=fresh(COLOR_THEMES,colorLast.theme).slice(0,lv.mix),family=fresh(COLOR_FAMILIES,colorLast.family)[0];
  colorLast={theme:themes[0],family};
  const root=div('g-color'),scene=div('co-scene co-bg-'+themes[0]),shelf=div('co-shelf'),tray=div('co-tray'),line=div('co-line'),valid=()=>g===gen&&root.isConnected;
  root.append(scene,shelf,line,tray);
  const planks=[0,1].map(()=>{const p=div('co-plank');shelf.append(p);return p});
  let eaten=0,fulls=0,finished=false,lay=null,busyVoice=0;

  /* ---------- 大嘴巴 ---------- */
  const start=Math.random()*6|0;
  const cans=cols.map((c,i)=>{
    const el=div('co-can'),k=COLOR_LOOK[c.k];
    el.style.cssText=`--c:${k.c};--d:${k.d};--l:${k.l};--dl:${-(i*.37)}s;--bl:${-Math.random()*4}s`;
    el.style.setProperty('--tile-mark',colorTile(c.k));
    el.innerHTML=colorCan(c.k,family,start+i);el.setAttribute('aria-label',c.n);
    root.append(el);
    const q=s=>el.querySelector(s);
    const can={el,k:c.k,n:c.n,bod:q('.co-bod'),win:q('.co-win'),load:q('.co-load'),face:q('.co-face'),got:0,balls:[],box:{w:60,h:60,r:20},awake:null,full:false,gone:false};
    el.addEventListener('pointerdown',e=>{e.preventDefault();tickle(can)});
    return can;
  });
  const mouth=can=>{const r=can.face.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height*.74]};

  /* ---------- 球 ---------- */
  const balls=colorDeal(L,cols.map(c=>c.k),themes).map((b,i)=>{
    const el=div('co-ball co-t-'+b.theme);el.style.setProperty('--dl',-(i*.31%2.4)+'s');el.setAttribute('aria-label',cols.find(c=>c.k===b.k).n);
    el.innerHTML=colorBall(b.k,b.theme);root.append(el);
    const ball={...b,el,inner:el.firstElementChild,can:cans.find(c=>c.k===b.k),gone:false,slot:-1,taps:0};
    makeDraggable(el,(_,x,y)=>drop(ball,x,y),{over:(x,y)=>{look(x,y);const c=near(x,y);el.classList.toggle('is-near',!!c);return c?.el},tap(){
      // 點一下：果凍一樣彈一下，普通難度再示範要拖去哪裡
      sfx.bubble();buzz(12);FX.squash(ball.inner);FX.burst(el,{n:5,shape:'dot',colors:[COLOR_LOOK[b.k].c,'#FFFFFF'],speed:120,size:5,up:40,life:.5});
      nudge(el);if(diff>1&&++ball.taps%2===0)hintNow(el);return false;
    }});
    const calm=()=>{look();el.classList.remove('is-near')};
    el.addEventListener('pointerup',calm);el.addEventListener('pointercancel',calm);
    return ball;
  });
  // 手指最近的大嘴巴
  function near(x,y){
    let best=null,bd=1e9;
    for(const c of cans){
      if(c.gone)continue;
      const r=c.el.getBoundingClientRect();
      if(x<r.left-24||x>r.right+24||y<r.top-30||y>r.bottom+34)continue;
      const d=Math.hypot(x-(r.left+r.right)/2,(y-(r.top+r.bottom)/2)*.6);
      if(d<bd){bd=d;best=c}
    }
    return best;
  }
  // 大家的眼睛跟著手上的球
  function look(x,y){
    for(const c of cans){
      if(x===undefined){c.el.style.setProperty('--ex','0px');c.el.style.setProperty('--ey','0px');continue}
      const r=c.el.getBoundingClientRect(),dx=x-(r.left+r.width/2),dy=y-(r.top+r.height*.25),d=Math.hypot(dx,dy)||1;
      c.el.style.setProperty('--ex',(dx/d*3).toFixed(1)+'px');c.el.style.setProperty('--ey',(dy/d*3).toFixed(1)+'px');
    }
  }
  function drop(ball,x,y){
    if(ball.gone)return true;
    if(!valid()||finished)return false;
    const can=near(x,y);
    if(!can){sfx.slide();return false}
    if(can.k!==ball.k){refuse(can);return false}
    ball.gone=true;ball.el.style.zIndex='';
    const s=lay?lay.s:60,to=mouth(can);
    can.el.classList.add('is-open');
    FX.after(260,()=>refill(ball));
    FX.fly(ball.el.innerHTML,[x,y],to,{size:s*1.1,ms:240,arc:46,toScale:Math.min(.62,can.el.clientWidth*.42/s),then:()=>{if(valid())eat(can,ball)}});
    sfx.whoosh();buzz(15);
    return true;
  }
  // 盤子後面排隊的下一顆跳進空位
  function refill(old){
    const next=balls.find(b=>!b.gone&&b.slot<0),p=lay&&lay.balls[old.slot];
    if(finished||!next||!p||old.slot<0)return;
    const slot=old.slot;old.slot=-1;
    if(balls.some(b=>!b.gone&&b.slot===slot))return;
    enter(next,slot,0);queue();
  }
  function enter(b,slot,delay){
    const p=lay.balls[slot],st=b.el.style,s=lay.s,t=lay.tray;
    b.slot=slot;b.el.hidden=false;st.setProperty('--s',s+'px');st.left=p.x-s/2+'px';st.top=p.y-s/2+'px';st.width=st.height=s+'px';
    if(!reduceMotion&&b.inner.animate)b.inner.animate([{translate:`${t.x+t.w/2-p.x}px ${t.y-p.y-s*.2}px`,scale:.42},{translate:`${(t.x+t.w/2-p.x)*.45}px ${t.y-p.y-s*.55}px`,scale:.8,offset:.4},{translate:'0 0',scale:'1 1',offset:.75},{translate:'0 0',scale:'1.16 .82',offset:.85},{translate:'0 0',scale:'1 1'}],{duration:520,delay,easing:'ease-in',fill:'backwards'});
    FX.after(delay+390,()=>{if(b.gone)return;sfx.drip();FX.burst([FX.center(b.el).x,FX.center(b.el).y+s*.4],{n:4,shape:'smoke',colors:['#FFFFFF','#FFF2DC'],speed:60,size:6,g:0,up:6,life:.4})});
  }
  // 排隊的從盤子後面探頭
  function queue(){
    const wait=balls.filter(b=>!b.gone&&b.slot<0).slice(0,7),t=lay.tray,d=Math.max(26,Math.min(44,lay.s*.5)),step=Math.min(d*1.08,(t.w-70)/Math.max(1,wait.length));
    line.innerHTML=wait.map((b,i)=>`<div class="co-mini" style="left:${(t.x+t.w/2+(i-(wait.length-1)/2)*step-d/2).toFixed(1)}px;top:${(t.y-d*.56).toFixed(1)}px;width:${d}px;height:${d}px;--s:${d}px;--dl:${-(i*.29).toFixed(2)}s">${colorBall(b.k,b.theme)}</div>`).join('');
  }
  // 不是這個顏色：搖搖頭、嘴巴閉緊
  function refuse(can){
    sfx.bonk();buzz(20);FX.wobble(can.bod,7,460);
    can.el.classList.remove('is-no');void can.el.offsetWidth;can.el.classList.add('is-no');
    FX.after(520,()=>can.el.classList.remove('is-no'));
  }
  // 戳一下會笑、肚子裡的球跳起來
  function tickle(can){
    if(!valid()||can.gone)return;
    sfx.bubble();buzz(15);FX.squash(can.bod,380);FX.burst(mouth(can),{n:5,shape:'heart',colors:[COLOR_LOOK[can.k].c,'#FFFFFF'],speed:110,size:6,g:-60,life:.7});
    can.el.classList.add('is-open');FX.after(260,()=>can.el.classList.remove('is-open'));
    kick(can,360);
  }
  function kick(can,v){
    can.balls.forEach(b=>{b.vy-=v*(.7+Math.random()*.5);b.vx+=(Math.random()-.5)*v*.8});
    wake(can);
  }
  function eat(can,ball){
    const m=mouth(can),n=eaten++,c=COLOR_LOOK[ball.k];
    can.got++;
    can.el.classList.remove('is-open');can.el.classList.remove('is-chew');void can.el.offsetWidth;can.el.classList.add('is-chew');
    FX.after(420,()=>can.el.classList.remove('is-chew'));
    sfx.note(Math.round(n*11/Math.max(1,total-1)),.22);tone(260,.07,'square',0,.04);buzz(25);
    FX.squash(can.bod,360);FX.ring(m,{color:c.c,r:can.el.clientWidth*.6,w:8});
    FX.burst(m,{n:12,shape:'star',colors:[c.c,c.l,'#FFFFFF'],speed:220,size:7});
    busyVoice=performance.now();say(can.n);
    FX.after(130,()=>swallow(can,ball));
    if(can.got===lv.per){can.full=true;FX.after(720,()=>full(can))}
  }
  // 從嘴巴掉進透明肚子
  function swallow(can,ball){
    const r=colorRadius(can.box.w,can.box.h,lv.per),el=div('co-inside');
    el.innerHTML=ball.inner.outerHTML;can.load.append(el);
    const b={el,r,x:can.box.w/2+(Math.random()-.5)*8,y:-r*.6,vx:(Math.random()-.5)*160,vy:120,a:0,hit:0};
    el.style.width=el.style.height=r*2+'px';
    can.balls.push(b);paint(can);wake(can);
  }
  const paint=can=>can.balls.forEach(b=>{b.el.style.transform=`translate(${b.x-b.r}px,${b.y-b.r}px) rotate(${b.a}rad)`});
  function wake(can){
    can.calm=0;
    if(can.awake||!can.balls.length)return;
    can.awake=FX.loop(dt=>{
      const v=colorStep(can.balls,can.box,Math.min(dt,.033));
      for(const b of can.balls)if(b.hit>240&&!(b.mute>0)){b.mute=.12;sfx.drip();noise(.06,{from:420,to:120,vol:Math.min(.12,b.hit/5000)})}
      can.balls.forEach(b=>{if(b.mute>0)b.mute-=dt});
      paint(can);
      can.calm=v<26?can.calm+dt:0;
      if(can.calm>.5){can.awake=null;return false}
    });
  }
  /* ---------- 吃飽了：打嗝、鼓起來、跳走 ---------- */
  function full(can){
    const m=mouth(can);fulls++;
    can.el.classList.add('is-open','is-full');
    tone(170,.1,'sawtooth',0,.06);tone(112,.26,'sawtooth',.09,.07);noise(.2,{from:300,to:120,vol:.08});buzz(30);
    FX.burst(m,{n:9,shape:'smoke',colors:[COLOR_LOOK[can.k].l,'#FFFFFF'],speed:90,size:11,g:-160,up:70,life:.9});
    kick(can,300);
    if(!reduceMotion)can.bod.animate([{scale:'1 1'},{scale:'1.06 .9',offset:.2},{scale:'1.17 1.1',offset:.45},{scale:'1.08 1.12',offset:.7},{scale:'1.1 1.07'}],{duration:620,easing:'ease-out',fill:'forwards'});
    FX.after(300,()=>{
      can.el.classList.remove('is-open');sfx.chime(Math.min(7,fulls));
      FX.burst(can.el,{n:16,shape:'star',colors:[COLOR_LOOK[can.k].c,COLOR_LOOK[can.k].l,'#FFE38A','#FFFFFF'],speed:300,size:8,up:140});
      if(fulls<cans.length&&performance.now()-busyVoice>900)say(COLOR_SAY.full);
    });
    if(fulls===cans.length){finished=true;FX.after(620,party);return}
    FX.after(900,()=>leave(can));
  }
  function leave(can){
    const r=can.el.getBoundingClientRect(),o=root.getBoundingClientRect(),w=o.width,x=r.left-o.left;
    const left=x+r.width/2<w/2,dx=left?-(x+r.width*1.5):w-x+r.width*.5;
    can.gone=true;can.el.classList.add('is-gone');can.side=dx;
    if(reduceMotion||!can.el.animate){can.el.style.visibility='hidden';tidy();return}
    const frames=[],N=24,hops=3;
    for(let i=0;i<=N;i++){const t=i/N,u=t*hops%1;frames.push({translate:`${dx*t}px ${-Math.sin(u*Math.PI)*r.height*.28}px`,rotate:(left?-1:1)*Math.sin(u*Math.PI)*7+'deg'})}
    can.el.animate(frames,{duration:820,easing:'linear',fill:'forwards'});
    for(let i=0;i<hops;i++)FX.after(i*270,()=>{tone(300+i*90,.1,'triangle',0,.14);sfx.slide()});
    FX.after(840,()=>{can.el.style.visibility='hidden';tidy()});
  }
  // 有人跳走了：剩下的往中間站、球變大重新排（正在拖的時候先不要動）
  function tidy(){
    if(finished)return;
    if(root.querySelector('.dragging')){FX.after(300,tidy);return}
    layout(true);
  }
  // 全部吃飽：大家跳回來一起跳舞
  function party(){
    tray.classList.add('is-done');sfx.fanfare();
    const away=cans.map(c=>c.gone);
    cans.forEach(c=>{c.gone=false});layout(true);
    cans.forEach((c,i)=>{
      c.el.style.visibility='';
      if(away[i]&&!reduceMotion){
        c.el.getAnimations?.().forEach(a=>a.cancel());
        c.el.animate([{translate:`${c.side}px 0`},{translate:`${c.side*.45}px -${c.el.clientHeight*.5}px`,offset:.5},{translate:'0 0',offset:.82},{translate:'0 -10px',offset:.91},{translate:'0 0'}],{duration:560,easing:'ease-out'});
      }
      c.el.classList.add('is-full');
      FX.after(560+i*90,()=>{
        sfx.note(3+i,.22);kick(c,420);
        FX.burst(c.el,{n:9,shape:i%2?'heart':'star',colors:[COLOR_LOOK[c.k].c,COLOR_LOOK[c.k].l,'#FFFFFF'],speed:260,size:8,up:140});
        if(!reduceMotion&&c.el.animate)c.el.animate([{translate:'0 0',scale:'1 1'},{scale:'1.1 .86',offset:.15},{translate:`0 ${-c.el.clientHeight*.22}px`,scale:'.94 1.08',rotate:(i%2?6:-6)+'deg',offset:.5},{translate:'0 0',scale:'1.08 .9',offset:.82},{translate:'0 0',scale:'1 1'}],{duration:560,easing:'ease-in-out',iterations:2});
      });
    });
    FX.after(1250+cans.length*90,done);
  }

  /* ---------- 亂點也有反應 ---------- */
  root.addEventListener('pointerdown',e=>{
    if(e.target!==root&&e.target!==tray&&e.target!==shelf)return;
    sfx.drip();FX.ring([e.clientX,e.clientY],{color:'#FFFFFF',r:34,w:6});FX.burst([e.clientX,e.clientY],{n:5,shape:'dot',colors:['#FFFFFF','#FFE38A','#FFC2D9'],speed:100,size:5,life:.5});
  });

  // move：從舊位置滑到新位置（FLIP）
  function layout(move){
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    const here=cans.filter(c=>!c.gone),rest=balls.filter(b=>!b.gone);
    // 已經在盤子上的優先，放不下的去排隊
    const cans0=Math.max(1,here.length),cap=colorCap(W,H,cans0,Math.max(1,rest.length)),held=rest.filter(b=>b.el.classList.contains('dragging'));
    rest.sort((a,b)=>(held.includes(b)-held.includes(a))||((a.slot<0)-(b.slot<0))||a.slot-b.slot);
    lay=colorLayout(W,H,cans0,Math.max(1,Math.min(cap,rest.length)),Math.max(0,rest.length-cap));
    const place=(el,p)=>{
      const s=el.style,o=move===true&&!reduceMotion&&el.animate&&s.width&&{x:parseFloat(s.left),y:parseFloat(s.top),w:parseFloat(s.width),h:parseFloat(s.height)};
      s.left=p.x+'px';s.top=p.y+'px';s.width=p.w+'px';s.height=p.h+'px';
      if(o&&(Math.abs(o.x-p.x)>1||Math.abs(o.w-p.w)>1))el.animate([{translate:`${o.x+o.w/2-p.x-p.w/2}px ${o.y+o.h-p.y-p.h}px`,scale:o.w/p.w},{translate:'0 0',scale:1.04,offset:.7},{translate:'0 0',scale:1}],{duration:440,easing:'ease-out'});
    };
    here.forEach((c,i)=>{
      const p=lay.cans[i];c.el.style.setProperty('--w',p.w+'px');place(c.el,p);
      const w=c.win.clientWidth||p.w*.7,h=c.win.clientHeight||p.h*.4,old=c.box;
      c.box={w,h,r:Math.min(w,h)*.3};
      const r=colorRadius(w,h,lv.per);
      c.balls.forEach(b=>{b.x*=w/old.w;b.y*=h/old.h;b.r=r;b.el.style.width=b.el.style.height=r*2+'px'});
      if(c.balls.length){paint(c);wake(c)}
    });
    planks.forEach((el,i)=>{const p=lay.planks[i];el.hidden=!p;if(p)el.style.cssText=`left:${p.x}px;top:${p.y}px;width:${p.w}px`});
    const t=lay.tray;tray.style.cssText=`left:${t.x}px;top:${t.y}px;width:${t.w}px;height:${t.h}px`;
    rest.forEach((b,i)=>{
      if(i>=cap){b.slot=-1;b.el.hidden=true;return}
      if(b.slot<0&&move===true){enter(b,i,200+i*40);return}
      b.slot=i;b.el.hidden=false;
      const p=lay.balls[i];b.el.style.setProperty('--s',lay.s+'px');place(b.el,{x:p.x-lay.s/2,y:p.y-lay.s/2,w:lay.s,h:lay.s});
    });
    queue();
  }
  stage.append(root);layout();
  // 開場：大嘴巴彈上來、球一顆一顆掉進盤子
  if(!reduceMotion&&root.animate){
    cans.forEach((c,i)=>c.el.animate([{translate:'0 40px',scale:'.7 .4',opacity:0},{translate:'0 -10px',scale:'.95 1.1',opacity:1,offset:.6},{translate:'0 0',scale:'1 1'}],{duration:420,delay:i*70,easing:'ease-out',fill:'backwards'}));
    balls.forEach((b,i)=>b.slot>=0&&b.inner.animate([{translate:'0 -90px',scale:'.8 1.1',opacity:0},{translate:'0 0',scale:'1.15 .8',opacity:1,offset:.55},{translate:'0 -14px',scale:'.97 1.04',offset:.75},{translate:'0 0',scale:'1 1'}],{duration:480,delay:220+i*45,easing:'ease-in',fill:'backwards'}));
  }
  idleHint(el=>{
    if(finished)return;
    const b=balls.find(b=>b.el===el&&!b.gone)||balls.find(b=>!b.gone&&b.slot>=0&&!b.el.classList.contains('dragging'));
    return b&&{from:b.el,to:b.can.el};
  });
  return ()=>layout();
};
GAMES.color.lines=Object.values(COLOR_SAY);
