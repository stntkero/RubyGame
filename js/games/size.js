// 大小排排站：從小排到大。上台階（每一階是一個音）、俄羅斯貓娃娃、動物疊羅漢
/* ---------- 關卡和版面（純函式） ---------- */
// n 幾個；hint 2 有影子、1 只有剛好大小的圈圈、0 只有腳印（看位置想）
function sizeLevel(L){
  return {n:L<2?3:L<5?4:L<8?5:L<10?6:7,hint:L<4?2:L<8?1:0};
}
// 每一個的大小（最大的是 1），差距看得出來
function sizeKs(n){
  const min={3:.46,4:.42,5:.38,6:.36,7:.34}[n];
  return Array.from({length:n},(_,i)=>min+(1-min)*i/(n-1));
}
// 把還沒放的分成幾排：大的先挑最空的那一排，排和排、同一排裡都照 order 的順序（不會剛好由大到小）
function sizeRows(ks,rows,order){
  const list=Array.from({length:rows},()=>[]),sum=r=>r.reduce((a,i)=>a+ks[i],0);
  ks.map((_,i)=>i).sort((a,b)=>ks[b]-ks[a]).forEach(i=>list.reduce((a,b)=>sum(b)<sum(a)?b:a).push(i));
  const at=i=>order.indexOf(i);
  return list.map(r=>r.sort((a,b)=>at(a)-at(b))).sort((a,b)=>at(a[0])-at(b[0]));
}
// mode：stairs 台階、shelf 架子、tower 疊羅漢；vh：東西看得到的高度比例；order：還沒放的排列順序
// 回傳 M 最大的邊長、slots/pieces（照大小排，x 中心、y 腳底）、steps、tray
function sizeLayout(W,H,n,mode,vh=1,order=[...Array(n).keys()]){
  const ks=sizeKs(n),wide=W>H*1.15,kind=mode==='tower'&&wide?'stairs':mode,gap=Math.max(5,Math.min(16,W*.014)),top=10,bottom=16,pad=10;
  const total=(a,b)=>ks.slice(a,b).reduce((x,y)=>x+y,0);
  let best=null;
  const consider=c=>{if(c.M>0&&(!best||c.score>best.score))best=c};
  // 一排東西（pieces）需要的寬和高：係數*M＋常數
  const trays=rows=>{
    const list=sizeRows(ks,rows,order);
    return {list,w:Math.max(...list.map(r=>r.reduce((a,i)=>a+ks[i],0))),wc:(Math.max(...list.map(r=>r.length))+1)*gap+14,h:list.reduce((a,r)=>a+Math.max(...r.map(i=>ks[i]))*vh,0),hc:rows*12+20};
  };
  if(kind==='tower'){
    // 左邊疊羅漢、右邊放東西
    const stack=ks.reduce((a,k,i)=>a+k*vh*(i?.88:1),0),base=Math.max(40,H*.09);
    for(let rows=1;rows<=n;rows++){
      const t=trays(rows),M=Math.min((H-top-bottom-base)/stack,(W-30-t.wc)/(1+t.w),(H-top-bottom-t.hc)/t.h,340);
      consider({M,score:M,t,base,side:true,rows:1});
    }
  }else for(const side of wide?[true,false]:[false])for(let sr=1;sr<=(side?1:Math.min(2,n-3));sr++)for(let pr=1;pr<=3;pr++){
    // sr 幾排台階：把最小的幾個放上面一排
    let cut=0,w=total(0,n);
    if(sr>1){w=9;for(let c=2;c<n-1;c++){const v=Math.max(total(0,c),total(c,n));if(v<w){w=v;cut=c}}}
    const t=trays(pr),cnt=sr>1?Math.max(cut,n-cut):n,rise=kind==='stairs'?(sr>1?6:10):sr>1?0:10,plinth=kind==='stairs'?26:22,head=kind==='shelf'&&sr>1?26:0;
    const sh=(sr>1?ks[cut-1]:0)*vh+vh,shc=sr*plinth+rise*(sr>1?n-2:n-1)+(sr>1?16:8)+head*sr,wc=(cnt+1)*gap+8;
    const M=side?Math.min((W-pad*3-wc-t.wc)/(w+t.w),(H-top-bottom-shc)/sh,(H-top-bottom-t.hc)/t.h,340)
      :Math.min((W-wc)/w,(W-pad*2-t.wc)/t.w,(H-top-bottom-12-shc-t.hc)/(sh+t.h),340);
    consider({M,score:M*(sr<2?1.12:1)*(pr<2?1.1:1),t,cut,side,rows:sr,rise,plinth,head,w,wc});
  }
  const M=best.M,S=ks.map(k=>k*M),slots=[],steps=[],pieces=[],rows=[];
  let area=null;
  let tray;
  const t=best.t,trayH=t.h*M+t.hc;
  if(kind==='tower'){
    const pw=W-30-M,cx=M/2+16;let y=H-bottom-best.base;
    for(let i=n-1;i>=0;i--){slots[i]={x:cx,y,s:S[i]};y-=S[i]*vh*.88}
    tray={x:M+24,y:top,w:pw-2,h:H-top-bottom};
    const bw=Math.min(M*1.12,(cx-5)*2);steps.push({x:cx-bw/2,y:H-bottom-best.base,w:bw,h:best.base});
  }else{
    const aw=best.side?best.w*M+best.wc+pad:W,areaH=best.side?H-top-bottom:H-top-bottom-12-trayH;
    tray=best.side?{x:aw+pad,y:top,w:W-aw-pad*2,h:H-top-bottom}:{x:pad,y:top+areaH+12,w:W-pad*2,h:trayH};
    const groups=best.rows>1?[[0,best.cut],[best.cut,n]]:[[0,n]];
    // 多出來的高度分給每一階
    const need=groups.reduce((a,[f,l])=>a+S[l-1]*vh+best.plinth+best.head,0),gaps=groups.reduce((a,[f,l])=>a+l-f-1,0),spare=Math.max(0,areaH-need-(best.rows>1?16:8));
    const climb=kind==='stairs'||best.rows<2,rise=climb?Math.min(spare/gaps*.82,M*(best.rows>1?.3:.62)):0;
    let y=top+areaH;
    area={x:0,y:top,w:aw,h:areaH};
    const extra=Math.max(0,spare-rise*gaps)/(best.rows+(climb?1:.4));
    for(const [f,l] of groups.slice().reverse()){
      const used=S.slice(f,l).reduce((a,b)=>a+b,0),g2=Math.min((aw-used)/(l-f+1),Math.max(gap,M*.16));
      let x=(aw-used-g2*(l-f-1))/2;
      rows.unshift({y:kind==='stairs'?y:y-best.plinth});
      for(let i=f;i<l;i++){
        const py=y-best.plinth-(climb?extra*.5:0)-rise*(i-f);
        slots[i]={x:x+S[i]/2,y:py,s:S[i]};
        steps[i]={x:x-g2/2,y:py,w:S[i]+g2,h:y-py,row:f?1:0};
        x+=S[i]+g2;
      }
      y-=S[l-1]*vh+best.plinth+best.head+rise*(l-f-1)+extra+(best.rows>1?8:0);
    }
  }
  // 還沒放的
  const rowsH=t.list.map(r=>Math.max(...r.map(i=>S[i]))*vh),spareY=(tray.h-rowsH.reduce((a,b)=>a+b,0))/(t.list.length+1);
  let y=tray.y;
  t.list.forEach((r,k)=>{
    y+=rowsH[k]+spareY;
    const used=r.reduce((a,i)=>a+S[i],0),g2=Math.min((tray.w-used)/(r.length+1),M*.3);let x=tray.x+(tray.w-used-g2*(r.length-1))/2;
    r.forEach(i=>{pieces[i]={x:x+S[i]/2,y,s:S[i]};x+=S[i]+g2});
  });
  return {M,kind,slots,steps,pieces,tray,rows,area};
}

// 指揮的露比站哪裡：架子底下的地板、或台階左上方的雲；放不下（太小）就不放。{x 中心,y 腳底,s}
function sizeRuby(lay,vh=1){
  const {kind,steps,slots,area,rows}=lay;let best=null;
  if(kind==='tower'||!area||rows.length>1)return null;
  const n=slots.length,floor=area.y+area.h-16;
  for(let k=0;k<n;k++){
    let w,h,x,y;
    if(kind==='shelf'){
      const left=steps[k].x+6;w=area.x+area.w-left-8;h=floor-(steps[k].y+steps[k].w*.2+24);x=left+w/2;y=floor;
    }else{
      const right=steps[k].x+steps[k].w-4,bottom=Math.min(...slots.slice(0,k+1).map(s=>s.y-s.s*vh))-16,sun=Math.max(34,(steps[0].y+steps[0].h)*.09)+44;
      w=right-6;h=(bottom-sun)*.8;x=Math.max(w/2,0)+4;y=sun+(bottom-sun)*.86;
    }
    const s=Math.min(w*(kind==='stairs'?.84:.94),h,200);
    if(!best||s>best.s)best={x,y,s};
  }
  return best&&best.s>=64?best:null;
}

/* ---------- 美術 ---------- */
// 圖裡東西的上緣、下緣（%），站在地上才不會浮起來
const SIZE_BOX={fire_truck:[13,87],ambulance:[16,84],police_car:[19,81],helicopter:[20,80],dog:[0,100],cat:[0,100],rabbit:[0,100],bear:[0,100],panda:[0,100],lion:[0,100],frog:[10,90],monkey:[0,100],pig:[0,100],chick:[0,100],unicorn:[0,100],turtle:[15,85],elephant:[6,94],giraffe:[0,100],whale:[8,92],apple:[0,100],banana:[7,92],strawberry:[0,100],watermelon:[2,98],car:[20,80],rocket:[15,85],balloon:[0,100],star:[3,97],sunflower:[0,100]};
const SIZE_MODES={
  stairs:['dog','cat','rabbit','bear','panda','lion','frog','monkey','pig','chick','unicorn','turtle','elephant','giraffe','whale','fire_truck','ambulance','police_car','helicopter','car','apple','strawberry','watermelon','star','sunflower'],
  tower:['dog','cat','bear','panda','lion','frog','monkey','pig','chick','elephant','turtle','unicorn'],
  shelf:['doll','doll','cat','chick','apple','strawberry']
};
const SIZE_STEPS=['#FFB7D1','#FFD2A1','#FFEFA0','#C4EDB4','#AEDFFF','#CBC2FF','#F3C0EE'];
const SIZE_DOLLS=[['#FF9CC0','#E2689A','#FFE0EC'],['#B79CFF','#8764DE','#E9E0FF'],['#7FD6B0','#45A982','#D8F6E8'],['#7CC4F7','#3F92D4','#D9EFFF'],['#FFB877','#E0873C','#FFE9D2'],['#F9D45C','#D9A423','#FFF5CC'],['#F58D8D','#D25C62','#FFE1DF']];
const SIZE_INK='stroke="#2F3A68" stroke-linejoin="round" stroke-linecap="round"';
// 俄羅斯貓娃娃
function sizeDoll([c,d,l],mark){
  const deco=mark%3===0?'<path d="M50 90C37 81 35 75 35 71 35 66 39 64 43 64 47 64 49 67 50 69 51 67 53 64 57 64 61 64 65 66 65 71 65 75 63 81 50 90Z" fill="#FF7AA8" stroke="#2F3A68" stroke-width="2.500"/>'
    :mark%3===1?'<g fill="#fff" stroke="#2F3A68" stroke-width="2.500"><circle cx="50" cy="66" r="6"/><circle cx="60" cy="74" r="6"/><circle cx="56" cy="85" r="6"/><circle cx="44" cy="85" r="6"/><circle cx="40" cy="74" r="6"/></g><circle cx="50" cy="76" r="6.500" fill="#FFD35C" stroke="#2F3A68" stroke-width="2.500"/>'
    :'<path d="M50 62L54.500 72 65.500 73 57 80.500 59.500 91 50 85.500 40.500 91 43 80.500 34.500 73 45.500 72Z" fill="#FFD35C" stroke="#2F3A68" stroke-width="2.500" stroke-linejoin="round"/>';
  return `<svg class="sz-doll" viewBox="0 0 100 100" aria-hidden="true"><path d="M22 32L21 6Q21 2 25 4L40 12Q50 9 60 12L75 4Q79 2 79 6L78 32C80 44 89 54 89 72 89 92 72 98 50 98 28 98 11 92 11 72 11 54 20 44 22 32Z" fill="${c}" stroke-width="4" ${SIZE_INK}/><path d="M14 66C14 88 30 95 50 95 70 95 86 88 86 66 84 86 68 90 50 90 32 90 16 86 14 66Z" fill="${d}" opacity=".55"/><path d="M27 18L27 9 36 14Z M73 18L73 9 64 14Z" fill="${l}"/><circle cx="50" cy="34" r="21" fill="#FFF6EA" stroke="#2F3A68" stroke-width="2.500"/><ellipse cx="50" cy="76" rx="25" ry="18.500" fill="${l}" stroke="#2F3A68" stroke-width="2.500"/>${deco}<path d="M13 60Q50 54 87 60" fill="none" stroke="${d}" stroke-width="3.500" opacity=".0"/><path d="M33 26Q50 10 67 26 60 19 50 22 40 19 33 26Z" fill="${d}"/><circle cx="42" cy="33" r="3.600" fill="#2F3A68"/><circle cx="58" cy="33" r="3.600" fill="#2F3A68"/><circle cx="43.200" cy="31.700" r="1.200" fill="#fff"/><circle cx="59.200" cy="31.700" r="1.200" fill="#fff"/><path d="M46 40Q48 43 50 40 52 43 54 40" fill="none" stroke-width="2.400" ${SIZE_INK}/><ellipse cx="36" cy="40" rx="4.200" ry="2.800" fill="#FF8FA8" opacity=".7"/><ellipse cx="64" cy="40" rx="4.200" ry="2.800" fill="#FF8FA8" opacity=".7"/><ellipse cx="24" cy="52" rx="4" ry="9" fill="#fff" opacity=".65" transform="rotate(28 24 52)"/></svg>`;
}
// 背景（畫在和遊戲區一樣大的 SVG 裡）
const sizeGrass=(W,c)=>{let d='M0 16';const n=Math.ceil(W/18),w=W/n;for(let i=0;i<n;i++)d+=`Q${i*w+w*.2} ${i%3?3:-1} ${i*w+w*.42} 9Q${i*w+w*.7} ${i%2?4:0} ${(i+1)*w} 12`;return `<svg width="${W}" height="30" viewBox="0 0 ${W} 30" aria-hidden="true"><path d="${d}V30H0Z" fill="${c}"/></svg>`};
// 會動的太陽和雲（各自一層，不用整片重畫）
function sizeSky(W,lay){
  const g=lay.steps.reduce((a,s)=>Math.max(a,s.y+s.h),0),x=Math.max(47,W*.12),y=Math.max(34,g*.09);
  const cloud=(x,y,s,o)=>`<svg class="sz-cloud" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${78*s}px;height:${44*s}px;--dl:${-(x%7).toFixed(1)}s" viewBox="0 0 78 44" aria-hidden="true"><path d="M20 40C6 40 4 24 18 22 18 8 38 4 44 16 54 8 70 16 66 28 78 28 78 40 66 40Z" fill="#fff" opacity="${o}"/></svg>`;
  return `<svg class="sz-sun" style="left:${(x-40).toFixed(1)}px;top:${(y-40).toFixed(1)}px" viewBox="-40 -40 80 80" aria-hidden="true"><g class="sz-rays"><path d="${Array.from({length:10},(_,i)=>{const a=i*Math.PI/5;return `M${Math.cos(a)*27} ${Math.sin(a)*27}L${Math.cos(a)*36} ${Math.sin(a)*36}`}).join('')}" stroke="#FFC23D" stroke-width="6" stroke-linecap="round"/></g><circle r="22" fill="#FFE27A" stroke="#2F3A68" stroke-width="3.500"/><circle cx="-7" cy="-2" r="2.600" fill="#2F3A68"/><circle cx="7" cy="-2" r="2.600" fill="#2F3A68"/><path d="M-5 5Q0 10 5 5" fill="none" stroke="#2F3A68" stroke-width="2.600" stroke-linecap="round"/></svg>${cloud(W*.3,g*.05,.9,.95)}${cloud(W*.62,g*.02,1.15,.8)}${cloud(W*.05,g*.3,.8,.85)}${cloud(W*.4,g*.28,.7,.7)}`;
}
function sizeScene(kind,W,H,lay,look){
  const cloud=(x,y,s,o=1)=>`<g><path transform="translate(${x} ${y}) scale(${s})" d="M20 40C6 40 4 24 18 22 18 8 38 4 44 16 54 8 70 16 66 28 78 28 78 40 66 40Z" fill="#fff" opacity="${o}"/></g>`;
  if(kind==='shelf'){
    let s='';
    for(let y=26;y<H;y+=58)for(let x=24+(Math.round(y/58)%2)*34;x<W;x+=68)s+=`<path transform="translate(${x} ${y}) scale(.8)" d="M0 6C-9 0-10-5-10-8-10-12-7-13-5-13-2-13 0-11 0-9 0-11 2-13 5-13 7-13 10-12 10-8 10-5 9 0 0 6Z" fill="#fff" opacity=".5"/>`;
    const A=lay.area;
    if(lay.rows.length<2){
      // 一個人一塊小木板，越來越高；左上角有窗戶
      const st=lay.steps,ww=Math.min(A.w*.42,170),wx=Math.max(14,A.w*.05),wy=A.y+10,wh=Math.min(ww*.95,st[0].y-lay.slots[0].s-wy-30),f=A.y+A.h;
      if(wh>60)s+=`<rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" rx="16" fill="#BFE6FF" stroke="#2F3A68" stroke-width="4"/><circle cx="${wx+ww*.75}" cy="${wy+wh*.3}" r="${ww*.11}" fill="#FFE27A"/><path d="M${wx+3} ${wy+wh*.78}Q${wx+ww*.35} ${wy+wh*.55} ${wx+ww*.6} ${wy+wh*.76}T${wx+ww-3} ${wy+wh*.7}V${wy+wh-14}Q${wx+ww-3} ${wy+wh-3} ${wx+ww-14} ${wy+wh-3}H${wx+14}Q${wx+3} ${wy+wh-3} ${wx+3} ${wy+wh-14}Z" fill="#BDE8AE"/>${cloud(wx+ww*.12,wy+wh*.14,ww/190,.95)}<path d="M${wx+ww/2} ${wy}V${wy+wh}M${wx} ${wy+wh*.52}H${wx+ww}" stroke="#FFFDF7" stroke-width="7"/><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" rx="16" fill="none" stroke="#FFFDF7" stroke-width="9"/><rect x="${wx-5}" y="${wy-5}" width="${ww+10}" height="${wh+10}" rx="20" fill="none" stroke="#2F3A68" stroke-width="4"/><path d="M${wx-6} ${wy-6}H${wx+ww*.3}Q${wx+ww*.26} ${wy+wh*.4} ${wx-6} ${wy+wh*.66}ZM${wx+ww+6} ${wy-6}H${wx+ww*.7}Q${wx+ww*.74} ${wy+wh*.4} ${wx+ww+6} ${wy+wh*.66}Z" fill="${SIZE_STEPS[(look+3)%7]}" stroke="#2F3A68" stroke-width="4" stroke-linejoin="round"/><rect x="${wx-14}" y="${wy-12}" width="${ww+28}" height="11" rx="5.500" fill="#EDB57C" stroke="#2F3A68" stroke-width="3.500"/>`;
      s+=`<rect x="0" y="${f-14}" width="${W}" height="${H}" fill="#F0C596"/><rect x="0" y="${f-22}" width="${A.w}" height="14" fill="#FFFDF7" stroke="#2F3A68" stroke-width="4"/>`;
      return s+st.map((p,i)=>`<path d="M${p.x+p.w*.22} ${p.y+14}V${p.y+14+p.w*.2}Q${p.x+p.w*.22} ${p.y+14+p.w*.06} ${p.x+p.w*.38} ${p.y+14}M${p.x+p.w*.78} ${p.y+14}V${p.y+14+p.w*.2}Q${p.x+p.w*.78} ${p.y+14+p.w*.06} ${p.x+p.w*.62} ${p.y+14}" fill="#D69455" stroke="#2F3A68" stroke-width="3.500" stroke-linejoin="round"/><rect x="${p.x+1}" y="${p.y}" width="${p.w-2}" height="17" rx="8" fill="${SIZE_STEPS[(i+look)%7]}" stroke="#2F3A68" stroke-width="4"/><rect x="${p.x+8}" y="${p.y+4}" width="${p.w-16}" height="4" rx="2" fill="#fff" opacity=".75"/>`).join('');
    }
    // 木頭櫃子：一排一格
    const x=A.x+8,w=A.w-16,bot=lay.rows.at(-1).y+18,top=A.y;
    s+=`<rect x="${x}" y="${top}" width="${w}" height="${bot-top}" rx="24" fill="#E9B27C" stroke="#2F3A68" stroke-width="4"/><rect x="${x+5}" y="${top+5}" width="${w-10}" height="12" rx="6" fill="#FFE0BA"/><path d="M${x+20} ${bot}V${bot+6}H${x+46}V${bot}M${x+w-46} ${bot}V${bot+6}H${x+w-20}V${bot}" fill="#C98B55" stroke="#2F3A68" stroke-width="4" stroke-linejoin="round"/>`;
    lay.rows.forEach((r,i)=>{
      const t=i?lay.rows[i-1].y+20:top+20,c=['#FFF1D6','#E4F4FF','#FFE8F1','#EAF8E6'][(i+look)%4];
      s+=`<rect x="${x+14}" y="${t}" width="${w-28}" height="${r.y-t}" rx="14" fill="${c}" stroke="#2F3A68" stroke-width="4"/><rect x="${x+18}" y="${t+4}" width="${w-36}" height="14" rx="7" fill="#2F3A68" opacity=".1"/>`;
      for(let px=x+40;px<x+w-30;px+=34)for(let py=t+34;py<r.y-16;py+=34)s+=`<circle cx="${px+(Math.round((py-t)/34)%2)*17}" cy="${py}" r="3.500" fill="#fff" opacity=".85"/>`;
      s+=`<rect x="${x+4}" y="${r.y}" width="${w-8}" height="16" rx="7" fill="#FFD9A8" stroke="#2F3A68" stroke-width="4"/><rect x="${x+10}" y="${r.y+4}" width="${w-20}" height="4" rx="2" fill="#FFF2DE"/>`;
    });
    return s;
  }
  if(kind==='tower'){
    const cx=lay.slots[0].x,cy=H*.46,R=Math.hypot(W,H);let rays='';
    for(let i=0;i<14;i++){const a=i*Math.PI/7,b=a+Math.PI/14;rays+=`M${cx} ${cy}L${cx+Math.cos(a)*R} ${cy+Math.sin(a)*R}L${cx+Math.cos(b)*R} ${cy+Math.sin(b)*R}Z`}
    let flags='';const n=Math.ceil(W/44);
    for(let i=0;i<n;i++){const x=i*W/n,w=W/n;flags+=`<path d="M${x+3} ${4+Math.sin(i*1.3)*2}H${x+w-3}L${x+w/2} 30Z" fill="${SIZE_STEPS[(i*2+look)%7]}" stroke="#2F3A68" stroke-width="3" stroke-linejoin="round"/>`}
    return `<path d="${rays}" fill="#fff" opacity=".42"/><ellipse cx="${cx}" cy="${H-10}" rx="${W*.7}" ry="${H*.12}" fill="#FFC88F" opacity=".75"/><path d="M0 3H${W}" stroke="#2F3A68" stroke-width="4"/>${flags}`;
  }
  // 台階：天空、彩虹、雲、小山
  const g=lay.steps.reduce((a,s)=>Math.max(a,s.y+s.h),0),r=Math.min(W*.46,g*.6),rx=W*.3,ry=g*.62;
  const arc=(k,c)=>`<path d="M${rx-r*k} ${g+20}V${ry}A${r*k} ${r*k} 0 0 1 ${rx+r*k} ${ry}V${g+20}" fill="none" stroke="${c}" stroke-width="${r*.085}" opacity=".75"/>`;
  return `${['#FF9DB8','#FFC58A','#FFF09A','#B5E8AE','#A6D8FF','#CDBBFF'].map((c,i)=>arc(1-i*.082,c)).join('')}
    ${lay.rows.map((r,i)=>{const b=r.y,c=lay.rows.length>1?['#D3F1C5','#B2E4A6'][i]:'#B2E4A6';return (i?'':`<path d="M0 ${b-34}Q${W*.2} ${b-112} ${W*.45} ${b-44}T${W} ${b-74}V${H}H0Z" fill="#DDF5D0"/>`)+`<path d="M0 ${b-14}Q${W*.3} ${b-52} ${W*.6} ${b-20}T${W} ${b-24}V${H}H0Z" fill="${c}"/>`}).join('')}`;
}

let sizeLast={mode:'',id:''};
GAMES.size=function(stage,L,done){
  const {n,hint}=sizeLevel(L),g=gen,ks=sizeKs(n);
  const modes=shuffle(n<6?['stairs','tower','shelf']:['stairs','shelf']).filter(m=>m!==sizeLast.mode),mode=modes[0];
  const id=shuffle(SIZE_MODES[mode]).find(x=>x!==sizeLast.id);
  sizeLast={mode,id};
  const look=Math.random()*7|0,dolls=shuffle(SIZE_DOLLS),box=SIZE_BOX[id]||[2,98],vh=(box[1]-box[0])/100,order=shuffle([...Array(n).keys()]);
  // 一開始不要剛好排對
  if(order.every((v,i)=>v===i))order.reverse();
  const pic=i=>id==='doll'?sizeDoll(dolls[i%7],i+look):art(id);
  const root=div('g-size sz-'+mode),scene=div('sz-scene'),deco=div('sz-deco'),tray=div('sz-tray'),ruby=div('sz-ruby'),valid=()=>g===gen&&root.isConnected;
  root.style.setProperty('--sink',(100-box[1])+'%');root.style.setProperty('--vh',vh*100+'%');
  const grass=[0,1].map(()=>{const el=div('sz-grass');root.append(el);return el});
  root.append(scene,deco,ruby,tray);
  // 露比當指揮：放對了會歡呼，點她會轉圈
  ruby.innerHTML=`<svg class="sz-perch" viewBox="0 0 100 40" aria-hidden="true"><path d="M14 38C0 38 0 22 13 21 14 8 34 4 42 13 52 2 72 6 72 17 90 14 98 36 84 38Z" fill="#fff" stroke="#2F3A68" stroke-width="2.500" stroke-linejoin="round"/></svg><div class="sz-rb">${art('ruby')}${art('ruby_cheer')}</div>`;
  const rb=ruby.lastElementChild;let cheerN=0;
  function cheerUp(ms){const v=++cheerN;ruby.classList.add('is-cheer');if(!reduceMotion&&rb.animate)rb.animate([{translate:'0 0',scale:'1 1'},{scale:'1.1 .88',offset:.18},{translate:'0 -12%',scale:'.96 1.06',offset:.5},{translate:'0 0',scale:'1.07 .92',offset:.82},{translate:'0 0',scale:'1 1'}],{duration:460,easing:'ease-in-out'});FX.after(ms,()=>{if(v===cheerN&&!finished)ruby.classList.remove('is-cheer')})}
  ruby.addEventListener('pointerdown',()=>{if(!valid())return;sfx.bubble();buzz(12);FX.burst(ruby,{n:6,shape:'heart',colors:['#FF8FB8','#FFFFFF'],speed:140,size:7,g:-60,life:.7});cheerUp(900)});
  let left=n,finished=false,lay=null;

  /* ---------- 台階、影子格、東西 ---------- */
  const note=i=>Math.round(i*7/(n-1));
  const steps=ks.map((k,i)=>{
    const el=div('sz-step');el.style.setProperty('--c',SIZE_STEPS[(i+look)%7]);el.innerHTML='<i></i>';root.append(el);
    el.addEventListener('pointerdown',()=>{if(valid()&&!finished){sing(i);press(i)}});
    return el;
  });
  const slots=ks.map((k,i)=>{
    const el=div('sz-slot sz-hint'+hint);
    el.innerHTML=hint===2?`<div class="sz-shadow">${pic(i)}</div>`:hint===1?'<div class="sz-ring"></div>':`<div class="sz-paw">${art('paw_print')}</div>`;
    root.append(el);
    const slot={el,i,item:null};
    el.addEventListener('pointerdown',()=>{
      if(!valid()||finished)return;
      sing(i);press(i);
      if(slot.item){jump(slot,.28);FX.burst(slot.item,{n:5,shape:'heart',colors:['#FF8FB8','#FFFFFF'],speed:120,size:6,g:-60,life:.7})}
      else FX.pop(el.firstElementChild,1.12);
    });
    return slot;
  });
  const pieces=order.map((r,j)=>{
    const el=div('sz-piece');el.innerHTML=`<div class="sz-in">${pic(r)}</div>`;el.style.setProperty('--dl',-(j*.43)+'s');
    root.append(el);
    const p={el,r,inner:el.firstElementChild,gone:false};
    makeDraggable(el,(_,x,y)=>drop(p,x,y),{over:(x,y)=>near(x,y,r)?.el,tap(){
      sing(r);buzz(12);FX.squash(p.inner);FX.burst(el,{n:5,shape:'star',speed:130,size:5,up:60,life:.5});nudge(el);return false;
    }});
    return p;
  });
  function sing(i){sfx.note(note(i),.24)}
  function press(i){const el=steps[mode==='tower'?0:i];if(!el||reduceMotion||!el.animate)return;el.animate([{translate:'0 0'},{translate:'0 5px',offset:.3},{translate:'0 -2px',offset:.65},{translate:'0 0'}],{duration:320,easing:'ease-out'})}
  // 最近的空格。對的那一格（i）只要差不多近就算它，手指蓋住看不準也放得進去
  function near(x,y,i=-1){
    let best=null,bd=1e9;
    for(const s of slots){
      if(s.item)continue;
      const r=s.el.getBoundingClientRect(),d=Math.hypot(x-(r.left+r.right)/2,y-(r.top+r.bottom)/2),k=d-(s.i===i?24:0);
      if(d<Math.max(r.width/2,30)+26&&k<bd){bd=k;best=s}
    }
    return best;
  }
  function drop(p,x,y){
    if(p.gone)return true;
    if(!valid()||finished)return false;
    const s=near(x,y,p.r);
    if(!s){sfx.slide();return false}
    if(s.i!==p.r){
      // 太大或太小：影子格搖一搖
      sfx.bonk();buzz(18);FX.wobble(s.el.firstElementChild,p.r>s.i?8:5,420);FX.ring(s.el,{color:'#FFFFFF',r:s.el.clientWidth*.6,w:6});
      return false;
    }
    p.gone=true;left--;
    const r=s.el.getBoundingClientRect(),dx=x-(r.left+r.width/2),dy=y-(r.top+r.height/2);
    const item=div('sz-item');item.innerHTML=pic(p.r);item.style.setProperty('--dl',-Math.random()*2+'s');s.el.append(item);s.item=item;s.el.classList.add('is-full');
    const k=ks[p.r];
    if(!reduceMotion&&item.animate)item.animate([{translate:`${dx}px ${dy}px`,scale:1.15},{translate:`${dx*.3}px ${dy*.3-18}px`,scale:1.08,offset:.5},{translate:'0 0',scale:'1 1',offset:.8},{translate:'0 0',scale:`${1+.14*k} ${1-.16*k}`,offset:.9},{translate:'0 0',scale:'1 1'}],{duration:330,easing:'ease-in'});
    sfx.snap();
    FX.after(220,()=>land(s,k));
    if(!left){finished=true;FX.after(760,parade)}
    return true;
  }
  // 落地：越大越重
  function land(s,k){
    sing(s.i);tone(SCALE[note(s.i)]*2,.3,'sine',.02,.08);buzz(15+Math.round(k*20));press(s.i);cheerUp(900);
    if(k>.65){sfx.thud();if(!reduceMotion&&root.animate)root.animate([{translate:'0 0'},{translate:`0 ${k*5}px`},{translate:`0 ${-k*2}px`},{translate:'0 0'}],{duration:220})}
    const r=s.el.getBoundingClientRect();
    FX.ring(s.el,{color:'#FFE38A',r:r.width*.8,w:8});
    FX.burst(s.el,{n:Math.round(7+k*9),shape:'star',speed:140+k*140,size:5+k*4,up:100});
    FX.burst([r.left+r.width/2,r.bottom],{n:Math.round(3+k*4),shape:'smoke',colors:['#FFFFFF','#FFF2DC'],speed:90+k*60,size:5+k*7,g:0,up:8,life:.5});
  }
  function jump(s,h,ms=420){
    if(reduceMotion||!s.item?.animate)return;
    s.item.animate([{translate:'0 0',scale:'1 1'},{translate:'0 0',scale:'1.14 .84',offset:.18},{translate:`0 ${-h*lay.M}px`,scale:'.94 1.08',offset:.5},{translate:'0 0',scale:'1.1 .88',offset:.82},{translate:'0 0',scale:'1 1'}],{duration:ms,easing:'ease-in-out'});
  }
  /* ---------- 全部排好：由小到大唱歌跳起來 ---------- */
  function parade(){
    const gap=n>5?150:190;
    ruby.classList.add('is-cheer','is-party');cheerUp(9e3);
    slots.forEach((s,i)=>FX.after(i*gap,()=>{
      sfx.note(note(i),.4);tone(SCALE[note(i)]/2,.4,'triangle',0,.12);buzz(15);
      jump(s,.34);press(i);steps[i].classList.add('is-lit');
      const r=s.el.getBoundingClientRect(),o=root.getBoundingClientRect();
      FX.fly(art('music'),[r.left+r.width/2,r.top+6],[r.left+r.width/2+(i%2?26:-26),Math.max(o.top+20,r.top-64)],{size:34,ms:620,arc:10,spin:i%2?24:-24});
      FX.burst(s.el,{n:6,shape:'star',speed:170,size:6,up:120});
    }));
    const t=n*gap+260;
    if(id==='doll'&&!reduceMotion)FX.after(t,nest);
    else FX.after(t,()=>{
      sfx.fanfare();buzz(30);
      slots.forEach((s,i)=>FX.after(i*35,()=>{jump(s,.5,560);FX.burst(s.el,{n:8,shape:i%2?'heart':'star',speed:260,size:8,up:140})}));
    });
    FX.after(t+(id==='doll'?n*110+520:900),done);
  }
  // 娃娃：小的跳進大的裡面
  function nest(){
    for(let i=0;i<n-1;i++)FX.after(i*110,()=>{
      const a=slots[i].item,p=FX.center(slots[i].el),q=FX.center(slots[i+1].el);
      slots[i].item.animate([{translate:'0 0',scale:1,opacity:1},{translate:`${(q.x-p.x)*.6}px ${Math.min(0,q.y-p.y)-lay.M*.3}px`,scale:.9,opacity:1,offset:.5},{translate:`${q.x-p.x}px ${q.y-p.y}px`,scale:.4,opacity:0}],{duration:260,easing:'ease-in-out',fill:'forwards'});
      FX.after(210,()=>{sfx.bubble();sfx.note(note(i+1));FX.pop(slots[i+1].item,1.14,200)});
    });
    FX.after((n-1)*110+230,()=>{
      const s=slots[n-1];sfx.chime(4);sfx.thud();buzz(30);FX.squash(s.item,420);FX.ring(s.el,{color:'#FFE38A',r:lay.M,w:12});
      FX.burst(s.el,{n:26,shape:'heart',colors:['#FF8FB8','#FFD0E1','#FFE38A','#FFFFFF'],speed:360,size:9,up:160});
    });
  }
  root.addEventListener('pointerdown',e=>{
    if(e.target!==root&&e.target!==tray)return;
    sfx.drip();FX.ring([e.clientX,e.clientY],{color:'#FFFFFF',r:34,w:6});FX.burst([e.clientX,e.clientY],{n:5,shape:'dot',colors:['#FFFFFF','#FFE38A','#FFC2D9'],speed:100,size:5,life:.5});
  });

  function layout(){
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    lay=sizeLayout(W,H,n,mode,vh,order);
    root.style.setProperty('--m',lay.M+'px');
    root.classList.toggle('is-tower',lay.kind==='tower');root.classList.toggle('is-stairs',lay.kind==='stairs');root.classList.toggle('is-shelf',lay.kind==='shelf');
    scene.className=`sz-scene sz-look${look%3} sz-bg-${lay.kind}`;
    deco.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${sizeScene(lay.kind,W,H,lay,look)}</svg>${lay.kind==='stairs'?sizeSky(W,lay):''}`;
    grass.forEach((el,i)=>{const r=lay.kind==='stairs'&&lay.rows[i];el.hidden=!r;if(r){el.innerHTML=sizeGrass(Math.ceil(lay.area.w),lay.rows.length>1&&!i?'#D3F1C5':'#B2E4A6');el.style.top=r.y-16+'px'}});
    steps.forEach((el,i)=>{const s=lay.kind!=='shelf'&&lay.steps[i];el.hidden=!s;if(s)Object.assign(el.style,{left:s.x+'px',top:s.y+'px',width:s.w+'px',height:s.h+'px'})});
    const box=(el,p)=>{Object.assign(el.style,{left:p.x-p.s/2+'px',top:p.y-p.s+'px',width:p.s+'px',height:p.s+'px'});el.style.setProperty('--s',p.s+'px')};
    slots.forEach((s,i)=>{box(s.el,lay.slots[i]);s.el.style.zIndex=lay.kind==='tower'?2+n-i:2});
    pieces.forEach(p=>box(p.el,lay.pieces[p.r]));
    const r=sizeRuby(lay,vh);ruby.hidden=!r;ruby.classList.toggle('on-cloud',lay.kind==='stairs');
    if(r)Object.assign(ruby.style,{left:r.x-r.s/2+'px',top:r.y-r.s+'px',width:r.s+'px',height:r.s+'px',fontSize:r.s*.8+'px'});
    const t=lay.tray;Object.assign(tray.style,{left:t.x+'px',top:t.y+'px',width:t.w+'px',height:t.h+'px'});
  }
  stage.append(root);layout();
  if(!reduceMotion&&root.animate){
    slots.forEach((s,i)=>s.el.firstElementChild.animate([{scale:0},{scale:1.1,offset:.7},{scale:1}],{duration:340,delay:120+i*70,easing:'ease-out',fill:'backwards'}));
    pieces.forEach((p,i)=>p.inner.animate([{translate:'0 -70px',scale:'.9 1.1',opacity:0},{translate:'0 0',scale:'1.14 .84',opacity:1,offset:.6},{translate:'0 -10px',scale:'.97 1.04',offset:.8},{translate:'0 0',scale:'1 1'}],{duration:460,delay:260+i*70,easing:'ease-in',fill:'backwards'}));
  }
  idleHint(el=>{
    if(finished)return;
    const p=pieces.find(p=>p.el===el&&!p.gone)||pieces.filter(p=>!p.gone).sort((a,b)=>a.r-b.r)[0];
    return p&&{from:p.el,to:slots[p.r].el};
  });
  return layout;
};
GAMES.size.lines=[];
