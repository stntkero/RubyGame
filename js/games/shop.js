// 小小商店：先把東西放進購物車、看總價，再一次付清。露比是店員（會動的露比、可以拖的東西跟餵露比共用，在 feed.js）
// 跑腿（L<4）：買指定的東西，放好就自動結帳。自由（L≥4）：用錢包的錢（最多 10 個金幣）自己挑，按鈴鐺結帳，買不起別的了也會自動結帳
// 付錢：L<6 有格子提示要幾個；付滿總價就完成（使用者決定：加起來一次付清）。confirm:true 的「自己數好按鈴鐺、找錢」留著但不啟用
/* ---------- 關卡（純函式） ---------- */
function shopLevel(L){
  if(L<3)return {errand:true,targets:1,items:3,maxP:3,slots:true,confirm:false};
  if(L<4)return {errand:true,targets:2,items:4,maxP:4,slots:true,confirm:false};
  return {errand:false,targets:0,items:L<8?4:5,maxP:5,slots:L<6,confirm:false,money:L<5?[4,6]:L<6?[5,7]:L<7?[6,8]:L<8?[7,9]:L<10?[8,10]:[9,10]};
}
// 自由購物多幾樣東西可以挑（跑腿只用 SHOP，句子才不會太多）
const SHOP_MORE=[{id:'lollipop',n:'棒棒糖',p:1},{id:'cherries',n:'櫻桃',p:2},{id:'strawberry',n:'草莓',p:2},{id:'cupcake',n:'杯子蛋糕',p:3},{id:'ribbon',n:'蝴蝶結',p:3},{id:'watermelon',n:'西瓜',p:4},{id:'soccer',n:'足球',p:4},{id:'crown',n:'皇冠',p:5}];
function shopRound(L,rand=Math.random){
  const lv=shopLevel(L),any=n=>Math.floor(rand()*n);
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=any(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
  let items,targets=[],money;
  if(lv.errand){
    items=mix(SHOP.filter(x=>x.p<=lv.maxP)).slice(0,lv.items);
    targets=mix(items.map((_,i)=>i)).slice(0,lv.targets);
    money=Math.min(10,targets.reduce((s,i)=>s+items[i].p,0)+lv.targets);
  }else{
    money=lv.money[0]+any(lv.money[1]-lv.money[0]+1);
    items=mix([...SHOP,...SHOP_MORE]).slice(0,lv.items).sort((a,b)=>a.p-b.p);
    // 至少買得起兩樣
    if(items[0].p+items[1].p>money)[SHOP[0],mix([...SHOP,...SHOP_MORE].filter(x=>x.p===2))[0]].forEach((x,i)=>{if(!items.includes(x))items[i]=x});
    items=mix(items);
  }
  return {...lv,items,targets,money};
}
// 一關的規則：購物車、總價、付了幾個
function shopModel({items,targets,errand,money,confirm}){
  const cart=[];
  let phase='pick',paid=0;
  const sum=()=>cart.reduce((s,i)=>s+items[i].p,0);
  const fits=i=>!cart.includes(i)&&(errand?targets.includes(i):sum()+items[i].p<=money);
  const ready=()=>phase==='pick'&&cart.length>0&&(errand?targets.every(i=>cart.includes(i)):!items.some((_,i)=>fits(i)));
  return {
    cart,sum,fits,ready,
    get phase(){return phase},
    get paid(){return paid},
    toggle(i){
      if(phase!=='pick'||!items[i])return null;
      if(cart.includes(i)){cart.splice(cart.indexOf(i),1);return 'out'}
      if(errand&&!targets.includes(i))return 'list';
      if(!errand&&sum()+items[i].p>money)return 'poor';
      cart.push(i);return 'in';
    },
    checkout(){
      if(phase!=='pick'||!cart.length||(errand&&!ready()))return false;
      phase='pay';return true;
    },
    pay(){
      if(phase!=='pay'||paid>=money||(!confirm&&paid>=sum()))return false;
      paid++;if(!confirm&&paid===sum())phase='done';
      return true;
    },
    unpay(){if(phase!=='pay'||!paid)return false;paid--;return true},
    // 付好了按鈴鐺：回傳還差幾個（負的是要找回幾個）
    ring(){
      if(phase!=='pay'||!confirm)return null;
      const miss=sum()-paid;if(miss<=0)phase='done';
      return miss;
    },
    hint(){
      if(phase==='done')return null;
      if(phase==='pick'){
        const i=items.findIndex((_,k)=>fits(k));
        if(i>=0)return {item:i};
        return !errand&&cart.length?{bell:true}:null;
      }
      return paid<sum()?{coin:true}:confirm?{bell:true}:null;
    }
  };
}
// 排版（px，從螢幕最上面算起，top 是上排按鈕的高度）
function shopLayout(W,H,top,n,money,bell){
  const wide=W>H*1.15,y0=top,y1=H-(wide?12:16),h=y1-y0,m=10,lw=wide?Math.round(W*.46):W,awn=top+(wide?14:Math.min(26,h*.034));
  const rows=Math.ceil(money/5),coin=Math.min((lw-60)/5-4,h*(wide?.15:rows>1?.095:.115),96),pad=Math.max(28,Math.min(48,h*.062));
  const pw=Math.min(lw-12,5*(coin+10)+58),ph=rows*(coin+6)+pad+6,purse={x:(lw-pw)/2,y:y1-ph,w:pw,h:ph};
  const cx=wide?lw-4:0,cw=W-cx,A=(wide?y1:purse.y-8)-awn;
  const dishH=Math.max(50,Math.min(wide?h*.25:A*.175,130)),cy=(wide?y1+4:purse.y-8)-dishH-26-(wide?0:Math.max(6,h*.012));
  // 貨架：一層或兩層，看哪一種東西比較大
  const sx=m,sw=lw-m*2,B=cy-awn,maxS=wide?purse.y-awn-14:B*.6,fit=r=>{
    const cols=Math.ceil(n/r),iw=(sw-16)/cols,plank=12,tagOf=k=>Math.max(24,Math.min(44,k*.36));
    let it=iw*.9;while(it>28&&r*(it+tagOf(it)+plank+6)+10>maxS)it-=1;
    return {r,cols,iw,it,tag:tagOf(it),plank,row:it+tagOf(it)+plank+6};
  };
  const one=fit(1),two=fit(2),f=n>3&&two.it>=one.it*.92?two:one;
  const sh=Math.min(maxS,f.r*f.row+10+(wide?(maxS-f.r*f.row-10):0)),shelf={x:sx,y:awn+4,w:sw,h:sh,...f};
  const rowH=(sh-10)/f.r,base=r=>shelf.y+6+rowH*(r+1)-f.tag-f.plank*.4;
  const spot=i=>{const r=Math.floor(i/f.cols),len=Math.min(f.cols,n-r*f.cols);return {x:sx+sw/2+(i%f.cols-(len-1)/2)*f.iw,y:base(r)-f.it/2-2,base:base(r)}};
  // 櫃台：露比、購物車、收銀機
  const top2=wide?awn+2:shelf.y+sh,ch=cy-top2,big=wide?0:Math.max(0,Math.min(1,(ch-150)/110)),R=Math.min(ch/.76,cw*(.47+.08*big),400),ruby={x:cx+Math.max(5,R*.045),y:cy-R*.75,R};
  const rw=Math.min(cw*(.32+.04*big),ch*.86,230),reg={x:W-rw-m,y:cy+10-rw*1.0,w:rw,h:rw*1.0};
  const bl=ruby.x+R*.72,br=reg.x-4,bw=Math.min(br-bl+R*.06+cw*.07*big,ch*.78,230),cart={x:(bl+br)/2-bw/2,y:cy+dishH*.22-bw*.8,w:bw,h:bw*.8};
  const bs=bell?Math.max(60,Math.min(dishH*1.12,cw*.2)):0,dish={x:cx+m+4,y:cy+14,w:Math.min(cw-m*2-8-(bell?bs+10:0),620),h:dishH};
  if(!bell)dish.x=cx+(cw-dish.w)/2;
  const nw=Math.min(R*.62,br-bl+R*.22),note={x:ruby.x+R*.7,y:Math.max(top2+3,ruby.y-R*.02),w:nw,h:Math.max(44,Math.min(cart.y-Math.max(top2+3,ruby.y-R*.02)+bw*.1,R*.44))};
  return {wide,lw,awn,top2,purse,coin,cy,counter:{x:cx,w:cw},shelf,spot,ruby,reg,cart,bell:{x:W-m-bs,y:dish.y+dishH/2-bs/2,s:bs},dish,note,
    home:i=>{const r=Math.floor(i/5),len=Math.min(5,money-r*5),gx=Math.min(coin+10,(pw-40)/5);return {x:purse.x+pw/2+(i%5-(len-1)/2)*gx,y:purse.y+pad+(coin+6)*(r+.5)}}};
}
// n 個金幣在盤子裡的格子（中心座標和大小）
function shopDish(n,cap,d){
  const at=cols=>{const rows=Math.ceil(cap/cols);return {cols,s:Math.min((d.w-26)/cols,(d.h-14)/rows,64)}};
  const g=[5,1,2,3,4,6,7,8,9,10].filter(c=>c<=Math.max(cap,1)).map(at).reduce((a,b)=>b.s>a.s+.5?b:a),rows=Math.ceil(cap/g.cols);
  return Array.from({length:n},(_,i)=>{const r=Math.floor(i/g.cols),len=Math.min(g.cols,cap-r*g.cols);
    return {x:d.x+d.w/2+(i%g.cols-(len-1)/2)*g.s,y:d.y+d.h/2+(r-(rows-1)/2)*g.s,s:g.s*.9}});
}

/* ---------- 美術 ---------- */
const SHOP_THEMES=[
  {awn:['#FF8FB5','#FFF6F9'],wall:'#FFE9F1',wall2:'#FFD9E7',pat:'dot',back:'#FFF7EC',back2:'#FFEBD2',wood:['#FFD7A3','#E8B277','#B97F4B'],reg:['#8FE3CF','#5DC7AE','#E6FBF5'],hat:'#5FD0B6'},
  {awn:['#6FC6F2','#F4FBFF'],wall:'#E3F4FF',wall2:'#CFEBFF',pat:'stripe',back:'#FFFBEA',back2:'#FFF1C4',wood:['#FFDDB2','#EDBB84','#BE8652'],reg:['#FFB3CC','#F585AB','#FFEFF5'],hat:'#FF9EC0'},
  {awn:['#8AD6A0','#F7FFF6'],wall:'#E8F8E6',wall2:'#D5F0D4',pat:'dot',back:'#FFF4F8',back2:'#FFE1EC',wood:['#F7CFA4','#DDA875','#AE7747'],reg:['#FFD777','#F2B544','#FFF6DC'],hat:'#7ACB90'},
  {awn:['#B79CF2','#FAF7FF'],wall:'#F0EAFF',wall2:'#E2D8FF',pat:'heart',back:'#F2FBFF',back2:'#D9F1FF',wood:['#FFDCB8','#E9B78C','#B98258'],reg:['#9FD8FF','#66B8EE','#EEF8FF'],hat:'#A98BEB'},
  {awn:['#FFB65C','#FFFAF0'],wall:'#FFF3DC',wall2:'#FFE8BF',pat:'stripe',back:'#F3FFF6',back2:'#D8F5E0',wood:['#FBD3A8','#E3AD7A','#B37C4C'],reg:['#C5AFFB','#9F82EA','#F6F1FF'],hat:'#FF9F4A'}
];
let shopTurn=Math.floor(Math.random()*SHOP_THEMES.length);
function shopBack(W,H,l,t){
  const cols=['#FF9EC0','#FFD35C','#9FD8FF','#A8E6B8','#C9B5FF'];
  let s='';
  if(t.pat==='stripe')for(let x=0;x<W;x+=44)s+=`<rect x="${x}" width="22" height="${H}" fill="${t.wall2}"/>`;
  else for(let y=0,r=0;y<H;y+=38,r++)for(let x=0;x<=W+20;x+=44)s+=t.pat==='dot'?`<circle cx="${x+(r%2)*22}" cy="${y}" r="6" fill="${t.wall2}"/>`:`<path transform="translate(${x+(r%2)*22} ${y})" d="${FEED_HEART}" fill="${t.wall2}"/>`;
  s+=`<rect class="fd-dusk" width="${W}" height="${H}"/>`;
  const {shelf:b}=l,[w1,w2,w3]=t.wood;
  // 貨架：木框、有花紋的背板、一層一層的木板
  s+=`<rect x="${b.x-4}" y="${b.y-6}" width="${b.w+8}" height="${b.h+10}" rx="14" fill="${w2}" stroke="${FEED_INK}" stroke-width="4"/><rect x="${b.x+5}" y="${b.y}" width="${b.w-10}" height="${b.h-4}" rx="9" fill="${t.back}"/>`;
  for(let x=b.x+14;x<b.x+b.w-16;x+=34)s+=`<rect x="${x}" y="${b.y}" width="17" height="${b.h-4}" fill="${t.back2}" opacity=".75"/>`;
  s+=`<rect x="${b.x+5}" y="${b.y}" width="${b.w-10}" height="14" fill="${FEED_INK}" opacity=".1"/><rect x="${b.x+5}" y="${b.y}" width="${b.w-10}" height="${b.h-4}" rx="9" fill="none" stroke="${FEED_INK}" stroke-width="3"/>`;
  for(let r=0;r<b.r;r++){
    const y=l.spot(r*b.cols).base;
    s+=`<rect x="${b.x+6}" y="${y+b.plank}" width="${b.w-12}" height="9" fill="${FEED_INK}" opacity=".13"/><rect x="${b.x-2}" y="${y-2}" width="${b.w+4}" height="${b.plank+2}" rx="6" fill="${w1}" stroke="${FEED_INK}" stroke-width="3.500"/><path d="M${b.x+8} ${y+3}H${b.x+b.w-8}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/><path d="M${b.x+4} ${y+b.plank-2}H${b.x+b.w-4}" stroke="${w3}" stroke-width="3" opacity=".6"/>`;
  }
  const line=(x0,w,y0,n,sag)=>{let f='';for(let i=0;i<n;i++){const x=x0+w/n*(i+.5),y=y0+Math.sin((i+.5)/n*Math.PI)*sag;f+=`<path d="M${x-11} ${y}h22l-11 18Z" fill="${cols[i%5]}" stroke="${FEED_INK}" stroke-width="2.500" stroke-linejoin="round"/>`}return `<path d="M${x0} ${y0-2}Q${x0+w/2} ${y0+sag*2} ${x0+w} ${y0-2}" fill="none" stroke="${FEED_INK}" stroke-width="2.500"/>${f}`};
  if(b.h/b.r-b.row>30)s+=line(b.x+7,b.w-14,b.y+10,Math.round(b.w/42),8);
  // 貨架下面的牆：小旗子
  const {counter:c}=l,fy=l.wide?l.awn+8:b.y+b.h+9,n=Math.max(6,Math.round(c.w/44));
  s+=line(c.x,c.w,fy,n,10);
  // 牆上空的地方：垂下來的小燈
  const gap=l.ruby.y+l.ruby.R*.1-l.top2;
  if(gap>46)(l.bell.s?[.42,.62,.84]:[.84]).forEach((k,i)=>{
    const x=c.x+c.w*k,y=l.top2+gap*(.42+(i%2)*.22),u=Math.min(1.300,gap/90);
    s+=`<path d="M${x} ${l.top2+4}V${y}" stroke="${FEED_INK}" stroke-width="3"/><circle cx="${x}" cy="${y+22*u}" r="${30*u}" fill="#FFF3B0" opacity=".45"/><circle cx="${x}" cy="${y+17*u}" r="${8*u}" fill="#FFE27A" stroke="${FEED_INK}" stroke-width="2.500"/><path d="M${x-20*u} ${y+17*u}Q${x-18*u} ${y-5*u} ${x} ${y-5*u}T${x+20*u} ${y+17*u}Z" fill="${t.awn[0]}" stroke="${FEED_INK}" stroke-width="3" stroke-linejoin="round"/><path d="M${x-11*u} ${y+8*u}q2-${7*u} ${8*u}-${8*u}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
  });
  return feedSvg(W,H,`<rect width="${W}" height="${H}" fill="${t.wall}"/>${s}`);
}
function shopAwning(W,h,t){
  const n=Math.max(6,Math.round(W/48/2)*2),w=W/n,r=Math.min(w/2,18),b=h-r;let s='';
  for(let i=0;i<n;i++)s+=`<path d="M${i*w} -4H${(i+1)*w}V${b}a${w/2} ${r} 0 0 1 ${-w} 0Z" fill="${t.awn[i%2]}" stroke="${FEED_INK}" stroke-width="3.500" stroke-linejoin="round"/>`;
  return feedSvg(W,h,`<defs><linearGradient id="sp-aw" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".35"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="${FEED_INK}" stop-opacity=".14"/></linearGradient></defs><g class="sp-flaps">${s}</g><path class="fd-dusk" d="M0 -4H${W}V${b}${`a${w/2} ${r} 0 0 1 ${-w} 0`.repeat(n)}Z"/><rect width="${W}" height="${b}" fill="url(#sp-aw)"/><path d="M0 ${b-1}H${W}" stroke="${FEED_INK}" stroke-width="2.500" opacity=".35"/>`);
}
function shopCounter(W,H,l,t){
  const {counter:c,cy,dish:d}=l,[w1,w2,w3]=t.wood,lip=d.y+d.h+8;let s='';
  const q=Math.max(58,c.w/Math.round(c.w/84));
  for(let x=c.x;x<c.x+c.w;x+=q)s+=`<rect x="${x+5}" y="${lip+26}" width="${q-10}" height="${H}" rx="12" fill="${w1}" opacity=".45"/><path d="M${x} ${lip+14}V${H}" stroke="${w3}" stroke-width="3" opacity=".55"/>`;
  let left='';
  if(l.wide){const y=l.purse.y-12;left=`<rect x="-6" y="${y}" width="${c.x+12}" height="${H-y+10}" fill="${w2}" stroke="${FEED_INK}" stroke-width="4"/><path d="M0 ${y+8}H${c.x}" stroke="#fff" stroke-width="5" opacity=".45"/>`}
  return feedSvg(W,H,`${left}<rect x="${c.x-4}" y="${lip}" width="${c.w+8}" height="${H}" fill="${w2}" stroke="${FEED_INK}" stroke-width="4"/>${s}<rect x="${c.x}" y="${lip+14}" width="${c.w}" height="14" fill="${FEED_INK}" opacity=".12"/>
    <path d="M${c.x-4} ${cy}H${W+4}V${lip+4}H${c.x-4}Z" fill="${w1}" stroke="${FEED_INK}" stroke-width="4"/><path d="M${c.x} ${cy+7}H${W}" stroke="#fff" stroke-width="5" opacity=".6"/><path d="M${c.x+20} ${cy+d.h*.5}q60-8 130 0M${c.x+c.w*.6} ${cy+d.h*.75}q50 7 110 0" stroke="${w2}" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/>
    <rect x="${c.x-6}" y="${lip}" width="${c.w+12}" height="14" rx="7" fill="${w1}" stroke="${FEED_INK}" stroke-width="4"/><path d="M${c.x+8} ${lip+5}H${W-8}" stroke="#fff" stroke-width="3" opacity=".7" stroke-linecap="round"/><rect class="fd-dusk" x="${c.x}" y="${cy}" width="${c.w}" height="${H-cy}"/>${l.wide?`<rect class="fd-dusk" y="${l.purse.y-12}" width="${c.x}" height="${H}"/>`:''}`);
}
function shopRegister(t){
  const [a,b,c]=t.reg,st=`stroke="${FEED_INK}" stroke-width="3.500" stroke-linejoin="round"`,keys=['#FF8FB5','#FFD35C','#7CC4FF','#8EDBA0','#C9B5FF'];let k='';
  for(let r=0;r<2;r++)for(let i=0;i<5;i++)k+=`<rect class="sp-key" x="${28+i*13.500-r*1.500}" y="${43+r*11}" width="11" height="8" rx="3.500" fill="${keys[(i+r*2)%5]}" stroke="${FEED_INK}" stroke-width="2"/>`;
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="62" cy="115" rx="58" ry="8" fill="${FEED_INK}" opacity=".18"/>
    <g class="sp-paper"><path d="M42 30V4l4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3V30Z" fill="#fff" stroke="${FEED_INK}" stroke-width="2.500"/><path transform="translate(60 18)scale(.8)" d="${FEED_HEART}" fill="#FF7AA8"/></g>
    <g class="sp-drawer"><rect x="13" y="70" width="94" height="34" rx="6" fill="#54447A" ${st}/><g fill="#FFC93C" stroke="${FEED_INK}" stroke-width="2"><circle cx="32" cy="86" r="8"/><circle cx="52" cy="87" r="8"/><circle cx="72" cy="86" r="8"/><circle cx="90" cy="87" r="7"/></g><rect x="6" y="92" width="108" height="24" rx="9" fill="${b}" ${st}/><rect x="10" y="95" width="100" height="6" rx="3" fill="#fff" opacity=".4"/><rect x="48" y="101" width="24" height="8" rx="4" fill="#FFD35C" stroke="${FEED_INK}" stroke-width="2.500"/></g>
    <rect x="4" y="62" width="112" height="34" rx="11" fill="${a}" ${st}/><rect x="10" y="66" width="100" height="6" rx="3" fill="#fff" opacity=".55"/><path transform="translate(60 84)scale(1.300)" d="${FEED_HEART}" fill="#FF7AA8" stroke="${FEED_INK}" stroke-width="1.600"/>
    <path d="M17 64L26 38H94L103 64Z" fill="${c}" ${st}/>${k}
    <rect x="16" y="3" width="88" height="37" rx="11" fill="${a}" ${st}/><rect x="22" y="8" width="76" height="27" rx="7" fill="#2F3A68"/><path d="M27 13h10" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/></svg>`;
}
function shopCart(){
  const st=`stroke="${FEED_INK}" stroke-width="3.500" stroke-linejoin="round"`;let grid='';
  for(let i=0;i<5;i++)for(let r=0;r<2;r++)grid+=`<rect x="${24+i*15+(2-i)*r*1}" y="${51+r*14}" width="10" height="9.500" rx="3" fill="#2C9C80" stroke="${FEED_INK}" stroke-width="1.800"/>`;
  return [`<svg viewBox="0 0 120 96" aria-hidden="true"><ellipse cx="60" cy="90" rx="52" ry="6" fill="${FEED_INK}" opacity=".18"/><path d="M14 34C16 12 24 5 34 5H86C96 5 104 12 106 34" fill="none" stroke="${FEED_INK}" stroke-width="11" stroke-linecap="round"/><path d="M14 34C16 12 24 5 34 5H86C96 5 104 12 106 34" fill="none" stroke="#7FE3CC" stroke-width="5" stroke-linecap="round"/><path d="M8 30H112L104 62H16Z" fill="#2C9C80" ${st}/></svg>`,
    `<svg viewBox="0 0 120 96" aria-hidden="true"><g fill="#4A5386" stroke="${FEED_INK}" stroke-width="3"><circle cx="32" cy="87" r="7.500"/><circle cx="88" cy="87" r="7.500"/></g><g fill="#C9D2F2"><circle cx="32" cy="87" r="3"/><circle cx="88" cy="87" r="3"/></g><path d="M9 44H111L101 82H19Z" fill="#5FD0B6" ${st}/>${grid}<rect x="4" y="37" width="112" height="12" rx="6" fill="#8BEBD4" ${st}/><path d="M11 41H74" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></svg>`];
}
function shopPlate(w,h){
  const r=Math.min(h/2-2,30);
  return feedSvg(w,h,`<ellipse cx="${w/2}" cy="${h-2}" rx="${w*.47}" ry="7" fill="${FEED_INK}" opacity=".18"/><rect x="2" y="2" width="${w-4}" height="${h-6}" rx="${r}" fill="#FFF8E6" stroke="${FEED_INK}" stroke-width="4"/><rect x="9" y="8" width="${w-18}" height="${h-20}" rx="${r*.8}" fill="#F7A8C4" stroke="#E0789F" stroke-width="2.500"/><rect x="12" y="11" width="${w-24}" height="${h-26}" rx="${r*.7}" fill="#FFC6DA"/><path d="M${r} 15H${w*.4}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/><g class="sp-mark" transform="translate(${w/2} ${h/2-2})scale(${h/66})" opacity=".5"><circle r="19" fill="none" stroke="#E0789F" stroke-width="3" stroke-dasharray="6 5"/><path d="M0-10 3-3.500 10-3 4.500 1.500 6.500 9 0 5-6.500 9-4.500 1.500-10-3-3-3.500Z" fill="#E0789F"/></g>`);
}
function shopPurse(w,h){
  const st=`stroke="${FEED_INK}" stroke-width="4" stroke-linejoin="round"`;
  return feedSvg(w,h,`<path d="M18 22H${w-18}C${w-2} ${h*.4} ${w} ${h*.7} ${w-14} ${h-12}Q${w-18} ${h-3} ${w-34} ${h-3}H34Q18 ${h-3} 14 ${h-12}C0 ${h*.7} 2 ${h*.4} 18 22Z" fill="#FF6FA5" ${st}/><path d="M22 28H${w-22}C${w-9} ${h*.42} ${w-8} ${h*.68} ${w-20} ${h-16}Q${w-24} ${h-10} ${w-36} ${h-10}H36Q24 ${h-10} 20 ${h-16}C8 ${h*.68} 9 ${h*.42} 22 28Z" fill="#D84C88"/><path d="M26 34H${w-26}" stroke="#8E2457" stroke-width="10" stroke-linecap="round" opacity=".3"/><path d="M15 ${h*.42}Q10 ${h*.62} 19 ${h-18}" fill="none" stroke="#FFC0D8" stroke-width="5" stroke-linecap="round"/>
    <rect x="10" y="11" width="${w-20}" height="16" rx="8" fill="#FFCE4F" ${st}/><path d="M22 16H${w*.55}" stroke="#FFF2BE" stroke-width="4" stroke-linecap="round"/><g fill="#FFD95C" ${st}><circle cx="${w/2-11}" cy="10" r="8.500"/><circle cx="${w/2+11}" cy="10" r="8.500"/></g>`);
}
const SHOP_HAT=c=>`<svg class="sp-hat" viewBox="0 0 100 60" aria-hidden="true"><path d="M12 42C14 12 34 4 52 4S88 14 90 40C66 32 36 32 12 42Z" fill="${c}" stroke="${FEED_INK}" stroke-width="5" stroke-linejoin="round"/><path d="M6 46C32 32 70 31 96 43 98 52 90 57 82 54 60 46 38 47 18 56 8 58 3 52 6 46Z" fill="#FFFDF7" stroke="${FEED_INK}" stroke-width="5" stroke-linejoin="round"/><path transform="translate(51 21)scale(1.300)" d="${FEED_HEART}" fill="#FF5A86" stroke="${FEED_INK}" stroke-width="2"/></svg>`;
const shopDots=n=>'<i></i>'.repeat(n);

GAMES.shop=function(stage,L,done){
  const r=shopRound(L),{items,targets,errand,money,slots,confirm}=r,m=shopModel(r),t=SHOP_THEMES[shopTurn++%SHOP_THEMES.length];
  const root=div('g-shop is-pick'),back=div('sp-layer sp-wall'),ruby=feedPuppet(root,'sp-ruby'),counter=div('sp-layer sp-counter'),awning=div('sp-awning');
  const reg=div('sp-reg'),screen=div('sp-screen'),cartB=div('sp-cart sp-cart-b'),cartF=div('sp-cart sp-cart-f'),plate=div('sp-plate'),holes=div('sp-holes'),purse=div('sp-purse');
  ruby.el.querySelector?.('.fd-lean')?.insertAdjacentHTML('beforeend',SHOP_HAT(t.hat));
  reg.innerHTML=shopRegister(t);reg.append(screen);
  [cartB.innerHTML,cartF.innerHTML]=shopCart();
  const note=errand?document.createElement('button'):null;
  if(note){note.className='sp-note';note.setAttribute('aria-label','再聽一次');note.innerHTML=targets.map(i=>`<i>${art(items[i].id)}</i>`).join('')}
  const bell=errand?null:document.createElement('button');
  if(bell){bell.className='sp-bell is-off';bell.innerHTML=art('bell');bell.setAttribute('aria-label','結帳')}
  root.prepend(back);root.append(awning,counter,...(note?[note]:[]),reg,cartB,cartF,plate,holes,purse,...(bell?[bell]:[]));
  const g=gen,alive=()=>g===gen&&root.isConnected;
  let lay=null,finished=false,moving=0,asked=false;
  const order=[],client=o=>{const b=root.getBoundingClientRect();return [b.left+o.x,b.top+o.y]};
  const names=()=>targets.map(i=>items[i].n).join('和');
  const ask=()=>say(errand?'幫我買'+names():'你有'+NUMS[money-1]+'個金幣，想買什麼呢？');
  // 貨架：每樣東西下面掛價錢，拿走以後留下淡淡的影子
  const tags=items.map(it=>{const d=div('sp-tag');d.innerHTML=`<b>${it.p}</b><span>${shopDots(it.p)}</span>`;root.append(d);return d});
  const ghosts=items.map(it=>{const d=div('sp-ghost');d.innerHTML=art(it.id);root.append(d);return d});

  /* ---------- 商品 ---------- */
  const inCart=o=>m.cart.includes(o.i);
  const cartSpot=k=>{const c=lay.cart,n=m.cart.length,s=Math.min(c.w*.5,c.h*.58,lay.shelf.it),step=Math.min(s*.86,(c.w*.84-s)/Math.max(1,n-1));return {x:c.x+c.w/2+(k-(n-1)/2)*step,y:c.y+c.h*.31,s:s/lay.shelf.it}};
  function settleItem(o,opt){
    const k=m.cart.indexOf(o.i),p=k<0?{...lay.spot(o.i),s:1}:cartSpot(k);
    o.el.classList.toggle('in-cart',k>=0);
    o.go(p.x,p.y,{s:p.s,r:k<0?0:(k%2?7:-7),ms:300,ease:'back',...opt});
  }
  const tidyCart=()=>m.cart.forEach(i=>{const o=goods[i];if(!o.held&&!o.stop)settleItem(o)});
  const paint=()=>{
    const sum=m.sum();
    tags.forEach((d,i)=>{const on=m.cart.includes(i);d.classList.toggle('is-sold',on);d.classList.toggle('is-dear',!errand&&!on&&m.phase==='pick'&&!m.fits(i))});
    items.forEach((_,i)=>goods[i].el.classList.toggle('is-dear',tags[i].classList.contains('is-dear')));
    ghosts.forEach((d,i)=>d.classList.toggle('on',m.cart.includes(i)));
    if(note)[...note.querySelectorAll('i')].forEach((e,k)=>e.classList.toggle('on',m.cart.includes(targets[k])));
    bell?.classList.toggle('is-off',!(m.phase==='pick'?m.cart.length:m.phase==='pay'&&confirm));
    const key=sum?`<span>${shopDots(sum)}</span><b>${sum}</b>`:'';
    if(screen.dataset.v!==String(sum)){screen.dataset.v=sum;screen.innerHTML=key;FX.pop(screen,1.15)}
  };
  function toggle(o){
    const what=m.toggle(o.i),it=items[o.i];
    if(!what){FX.wobble(o.inner,8);sfx.click();settleItem(o);return}
    if(what==='list'||what==='poor'){
      sfx.bonk();settleItem(o,{then(){FX.shake(o.inner,9,380)}});ruby.no();
      if(what==='list'){say('要買'+names()+'喔');note&&FX.pop(note,1.14,360)}
      else{say('錢不夠喔');FX.shake(purse,6);FX.wobble(tags[o.i],10)}
      return;
    }
    buzz(18);ruby.look(...client(o),1);
    if(what==='out'){sfx.pop();paint();settleItem(o,{ms:380,arc:60,ease:'inOut',then(){FX.squash(o.inner);sfx.snap()}});tidyCart();return}
    moving++;sfx.whoosh();
    const n=m.cart.length,p=cartSpot(n-1);
    o.go(p.x,p.y,{s:p.s,ms:430,arc:Math.max(30,Math.min(110,Math.abs(o.y-p.y)*.3)),spin:p.x<o.x?-16:16,then(){
      moving--;if(!alive())return;
      o.el.classList.add('in-cart');
      FX.squash(cartB);FX.squash(cartF);FX.burst(client(o),{n:10,colors:['#FFD35C','#FF9EC0','#8BEBD4'],speed:180,size:6});FX.ring(client(o),{color:'#8BEBD4',r:lay.cart.w*.6,w:7});
      sfx.note(n+1);tone(1760,.06,'square',.05,.03);buzz(22);ruby.nod();FX.pop(reg,1.05,220);
      say(it.n+'要'+NUMS[it.p-1]+'個金幣');paint();tidyCart();
      if(m.ready())FX.after(1200,()=>{if(!finished&&m.ready()&&!moving)startPay()});
    }});
  }
  const goods=items.map((it,i)=>{
    const o=feedToken(root,art(it.id),'sp-item',{
      can:()=>!finished,
      lift(o){sfx.pop();buzz(10);ruby.look(...client(o),3)},
      move(o){ruby.look(...client(o),3);const near=o.y>lay.shelf.y+lay.shelf.h+10||(lay.wide&&o.x>lay.counter.x);cartB.classList.toggle('is-hot',near&&m.phase==='pick'&&!inCart(o))},
      drop(o){cartB.classList.remove('is-hot');if(finished){if(!inCart(o))settleItem(o);return}const low=o.y>lay.shelf.y+lay.shelf.h+6||(lay.wide&&o.x>lay.counter.x);if(low!==inCart(o))toggle(o);else{sfx.slide();settleItem(o)}},
      tap(o){if(!finished)toggle(o)},
      back(o){cartB.classList.remove('is-hot');if(!finished||!inCart(o))settleItem(o)}
    });
    o.i=i;o.inner.style.setProperty('--dl',-(i*.7%3)+'s');
    if(L<3&&targets.includes(i))o.el.classList.add('is-want');   // 第一關：要買的會一直輕輕跳
    return o;
  });

  /* ---------- 結帳 ---------- */
  function startPay(){
    if(finished||!m.checkout())return;
    root.classList.replace?.('is-pick','is-pay');
    feedBell();buzz(25);ruby.nod();FX.pop(reg,1.08);FX.ring(screen,{color:'#8BEBD4',r:lay.reg.w*.5});
    say('一共'+NUMS[m.sum()-1]+'個金幣');
    paint();paintHoles();FX.pop(plate,1.08,360);
    coins.forEach((o,k)=>{o.el.classList.add('is-on');if(o.inner.animate&&!reduceMotion)o.inner.animate([{translate:'0 0'},{translate:'0 -34%'},{translate:'0 0',scale:'1.1 .88',offset:.8},{translate:'0 0'}],{duration:430,delay:k*45,easing:'ease-out'})});
  }
  // 有格子的照總價排；沒有格子的放到第六個再改成兩排
  const dishSpots=n=>shopDish(n,slots?m.sum():m.paid>5?10:5,lay.dish);
  function paintHoles(){
    holes.innerHTML='';if(!slots||m.phase==='pick'||!lay)return;
    dishSpots(m.sum()).forEach((p,k)=>{const d=div('sp-hole'+(k<m.paid?' on':''));feedRect(d,p.x-p.s/2,p.y-p.s/2,p.s,p.s);holes.append(d)});
  }
  function settleCoin(o,opt){
    const k=order.indexOf(o),p=k<0?{...lay.home(o.i),s:lay.coin}:dishSpots(k+1)[k];
    o.el.classList.toggle('in-dish',k>=0);
    o.go(p.x,p.y,{s:p.s/lay.coin,ms:300,ease:'back',...opt});
  }
  function payOne(o){
    if(m.phase==='pick'){
      // 還沒輪到付錢：只提醒下一步，不算做錯
      say(m.cart.length?'先結帳喔':'先選要買的東西');sfx.click();settleCoin(o,{then(){FX.wobble(o.inner,9)}});
      if(m.cart.length&&bell)FX.wobble(bell,16);else goods.forEach((f,k)=>{if(m.fits(f.i)&&!f.stop)FX.after(k*70,()=>FX.squash(f.inner,420))});
      return;
    }
    if(!m.pay()){sfx.bonk();settleCoin(o,{then(){FX.wobble(o.inner)}});return}
    order.push(o);moving++;
    const n=m.paid,p=dishSpots(n)[n-1];
    sfx.whoosh();ruby.look(...client(o),1);
    o.go(p.x,p.y,{s:p.s/lay.coin,ms:Math.min(420,260+Math.abs(o.y-p.y)*.5),arc:Math.max(40,Math.min(110,Math.abs(o.y-p.y)*.4)),spin:360,then(){
      moving--;if(!alive())return;
      o.r=0;o.draw();o.el.classList.add('in-dish');
      const at=client(o);
      FX.burst(at,{n:12,colors:['#FFD35C','#FFF3B0','#FFB83C'],speed:200,size:6});FX.ring(at,{color:'#FFE27A',r:46,w:7});FX.text([at[0],at[1]-26],n,{size:38});
      sfx.coin();sfx.note(Math.min(11,n-1));buzz(22);FX.squash(o.inner);FX.squash(plate,260);
      if(n===m.paid||m.phase==='done')say(n===2?'二':NUMS[n-1]);
      paintHoles();tidyCoins();
      if(m.phase==='done'&&!moving)finish(0);
    }});
  }
  const tidyCoins=()=>order.forEach(o=>{if(!o.held&&!o.stop)settleCoin(o)});
  function takeBack(o){
    if(!m.unpay()){sfx.click();settleCoin(o);return}
    order.splice(order.indexOf(o),1);sfx.pop();buzz(15);
    settleCoin(o,{ms:360,arc:50,ease:'inOut',then(){FX.squash(o.inner);sfx.snap()}});tidyCoins();paintHoles();
  }
  const coins=Array.from({length:money},(_,i)=>{
    const o=feedToken(root,art('coin'),'sp-coin',{
      can:()=>!finished,
      lift(o){sfx.pop();buzz(10);ruby.look(...client(o),3)},
      move(o){ruby.look(...client(o),3);plate.classList.toggle('is-hot',m.phase==='pay'&&!order.includes(o)&&overDish(o))},
      drop(o){plate.classList.remove('is-hot');if(finished){if(!order.includes(o))settleCoin(o);return}const on=overDish(o);if(order.includes(o))on?settleCoin(o):takeBack(o);else if(on)payOne(o);else{sfx.slide();settleCoin(o)}},
      tap(o){if(!finished)order.includes(o)?takeBack(o):payOne(o)},
      back(o){plate.classList.remove('is-hot');if(!finished||!order.includes(o))settleCoin(o)}
    });
    o.i=i;o.inner.style.setProperty('--dl',-(i*.31%2.4)+'s');
    return o;
  });
  // 盤子、收銀機、櫃台都算放對
  const overDish=o=>lay.wide?o.x>lay.counter.x-10&&o.y>lay.cy-lay.reg.h*.8:o.y<lay.purse.y+10&&o.y>lay.cy-lay.reg.h*.8;
  if(bell)feedTap(bell,()=>{
    if(finished||moving)return;
    feedBell();buzz(25);FX.wobble(bell,14);FX.ring(bell,{color:'#FFD35C',r:lay.bell.s*.8});
    if(m.phase==='pick'){
      if(m.cart.length)startPay();else{say('先選要買的東西');goods.forEach((f,k)=>FX.after(k*70,()=>FX.squash(f.inner,420)))}
      return;
    }
    const miss=m.ring();
    if(miss===null)return;
    if(miss>0){sfx.bonk();ruby.set('ruby_comfort');ruby.no();say('還差'+NUMS[miss-1]+'個金幣');FX.shake(plate,6);FX.after(1300,()=>{if(!finished)ruby.set('ruby')});return}
    finish(-miss);
  });

  /* ---------- 付清了：抽屜彈開、找錢、裝袋 ---------- */
  function finish(change){
    if(finished||!alive())return;
    finished=true;m.cart.forEach(i=>goods[i].halt());
    root.classList.add('is-done');bell?.classList.add('is-off');
    const at=()=>{const b=root.getBoundingClientRect();return {x:lay.reg.x+lay.reg.w/2,y:lay.reg.y+lay.reg.h*.82,cx:b.left+lay.reg.x+lay.reg.w/2,cy:b.top+lay.reg.y+lay.reg.h*.8}};
    const a=at(),cash=order.slice(),extra=change?cash.slice(-change):[];
    reg.classList.add('is-open');feedBell();tone(1568,.1,'triangle',.02,.14);FX.after(90,()=>feedBell());sfx.snap();buzz(35);
    FX.shake(reg,5,260);FX.burst([a.cx,a.cy],{n:18,colors:['#FFD35C','#FFF3B0','#FF9EC0'],speed:260,size:8});FX.ring([a.cx,a.cy],{color:'#FFD35C',r:lay.reg.w*.8,w:10});
    ruby.set('ruby_eat');holes.innerHTML='';
    cash.forEach((o,k)=>FX.after(220+k*55,()=>o.go(a.x+(k%3-1)*lay.reg.w*.16,a.y,{s:.34,ms:270,arc:56,spin:200,then(){sfx.coin();FX.pop(reg,1.03,120);o.el.classList.add('is-gone')}})));
    let at2=220+cash.length*55+290;
    if(extra.length){
      FX.after(at2,()=>say('找你'+NUMS[extra.length-1]+'個金幣'));
      extra.forEach((o,k)=>FX.after(at2+k*170,()=>{
        const p=lay.home(o.i);o.el.classList.remove('is-gone','in-dish');sfx.coin();ruby.look(...client(o),.5);
        o.go(p.x,p.y,{s:1,ms:430,arc:70,spin:360,then(){o.r=0;o.draw();sfx.snap();FX.ring(client(o),{color:'#FFE27A',r:40,w:6});FX.squash(o.inner)}});
      }));
      at2+=extra.length*170+420;
    }
    const bag=div('sp-bag');bag.innerHTML=art('shoppingbag');
    FX.after(at2-120,()=>{
      const s=Math.min(lay.cart.w*1.05,lay.dish.h*1.700,190);
      feedRect(bag,lay.cart.x+lay.cart.w/2-s/2,lay.dish.y+lay.dish.h-s,s,s);bag.style.fontSize=s*.9+'px';root.append(bag);sfx.thud();
      bag.animate?.([{translate:'0 -60%',scale:'.4',opacity:0},{translate:'0 0',scale:'1.15 .85',opacity:1,offset:.6},{scale:'.95 1.08',offset:.8},{scale:'1 1'}],{duration:340,easing:'ease-out'});
      reg.classList.remove('is-open');reg.classList.add('is-paper');sfx.click();
    });
    const list=m.cart.map(i=>goods[i]);
    list.forEach((o,k)=>FX.after(at2+240+k*150,()=>{
      const s=parseFloat(bag.style.width)||90,x=lay.cart.x+lay.cart.w/2,y=lay.dish.y+lay.dish.h-s*.62;
      o.el.classList.remove('in-cart');o.el.classList.add('is-top');sfx.whoosh();
      o.go(x,y,{s:s*.4/lay.shelf.it,ms:280,arc:50,spin:20,then(){o.el.classList.add('is-gone');sfx.note(4+k);buzz(15);FX.squash(bag,240);FX.burst([a.cx-(lay.reg.x+lay.reg.w/2)+x,a.cy-(lay.reg.y+lay.reg.h*.8)+y],{n:7,colors:['#FFD35C','#FF9EC0'],speed:140,size:5})}});
    }));
    const at3=at2+240+list.length*150+260;
    FX.after(at3,()=>{
      ruby.set('ruby_cheer');ruby.nod(2);say('謝謝光臨！');sfx.chime(3);buzz(30);
      const f=ruby.face();FX.burst(f,{n:16,shape:'heart',colors:['#FF7AA8','#FFB3CF','#FFD35C'],speed:230,size:10,life:1.100,g:-40,up:120});
      // 提起袋子，晃兩下，提走
      bag.animate?.([{translate:'0 0',rotate:'0deg'},{translate:'0 6%',scale:'1.1 .9',offset:.1},{translate:'0 -46%',rotate:'-9deg',scale:'1 1.04',offset:.34},{translate:'0 -40%',rotate:'9deg',offset:.5},{translate:'0 -44%',rotate:'-6deg',offset:.64},{translate:'40% 60%',rotate:'0deg',scale:'1.25',opacity:1,offset:.86},{translate:'60% 130%',scale:'1.35',opacity:0}],{duration:1150,easing:'ease-in-out',fill:'forwards'});
      FX.after(340,()=>sfx.whoosh());FX.after(820,()=>{sfx.sparkle();FX.burst(bag,{n:12,speed:220})});
      FX.after(1050,done);
    });
  }

  /* ---------- 亂點也好玩 ---------- */
  feedTap(ruby.el,()=>{if(finished)return;FX.burst(ruby.face(),{n:5,shape:'heart',colors:['#FF7AA8','#FFB3CF'],speed:120,size:6});sfx.note(5);ruby.nod();m.phase==='pick'?ask():say('一共'+NUMS[m.sum()-1]+'個金幣')});
  if(note)feedTap(note,()=>{if(finished)return;sfx.bubble();FX.pop(note,1.1);ask()});
  feedTap(reg,e=>{if(finished)return;sfx.click();tone(1200+Math.random()*700,.06,'square',.02,.04);FX.pop(reg,1.04,180);FX.burst([e.clientX,e.clientY],{n:5,colors:['#8BEBD4','#FFD35C'],speed:110,size:5})});
  root.addEventListener('pointerdown',e=>{
    if(e.target?.closest?.('.sp-item,.sp-coin,button'))return;
    const p=[e.clientX,e.clientY];
    if(e.target?.closest?.('.sp-awning')){sfx.slide();awning.classList.remove('is-wind');void awning.offsetWidth;awning.classList.add('is-wind')}
    else if(e.target?.closest?.('.sp-purse')){sfx.click();FX.squash(purse,240)}
    else sfx.bubble();
    FX.burst(p,{n:5,shape:'heart',colors:['#FFB3CF','#fff','#FFD35C'],speed:100,size:5,g:120});ruby.look(...p,1);
  });

  /* ---------- 版面 ---------- */
  function relayout(){
    const [W,H,top]=feedFull(stage,root);if(!W||!H)return;
    lay=shopLayout(W,H,top,items.length,money,!errand);
    back.innerHTML=shopBack(W,H,lay,t);counter.innerHTML=shopCounter(W,H,lay,t);
    feedRect(awning,0,0,W,lay.awn);awning.innerHTML=shopAwning(W,lay.awn,t);
    feedRect(ruby.el,lay.ruby.x,lay.ruby.y,lay.ruby.R,lay.ruby.R);ruby.size(lay.ruby.R);
    feedRect(reg,lay.reg.x,lay.reg.y,lay.reg.w,lay.reg.h);reg.style.setProperty('--rw',lay.reg.w+'px');
    [cartB,cartF].forEach(e=>feedRect(e,lay.cart.x,lay.cart.y,lay.cart.w,lay.cart.h));
    feedRect(plate,lay.dish.x,lay.dish.y,lay.dish.w,lay.dish.h);plate.innerHTML=shopPlate(lay.dish.w,lay.dish.h);
    feedRect(purse,lay.purse.x,lay.purse.y,lay.purse.w,lay.purse.h);purse.innerHTML=shopPurse(lay.purse.w,lay.purse.h);
    if(bell){feedRect(bell,lay.bell.x,lay.bell.y,lay.bell.s,lay.bell.s);bell.style.fontSize=lay.bell.s*.9+'px'}
    if(note){
      const n=lay.note,k=targets.length,s=Math.min((n.w-18)/k,n.h-16,92);
      feedRect(note,n.x,n.y,s*k+18,s+16);note.style.setProperty('--s',s+'px');
    }
    const f=lay.shelf;
    items.forEach((it,i)=>{
      const p=lay.spot(i),tw=Math.min(f.iw-6,f.it*1.05,130);
      feedRect(tags[i],p.x-tw/2,p.base+f.plank*.5,tw,f.tag);tags[i].style.setProperty('--t',f.tag+'px');tags[i].style.setProperty('--dot',Math.max(4.5,Math.min(f.tag*(it.p>3?.3:.36),(tw-f.tag*.46-20)/Math.min(3,it.p)-1.5,14))+'px');
      feedRect(ghosts[i],p.x-f.it/2,p.y-f.it/2,f.it,f.it);ghosts[i].style.fontSize=f.it*.8+'px';
      const o=goods[i];o.size(f.it);
      if(finished||o.held)return;
      const k=m.cart.indexOf(i),q=k<0?{...p,s:1}:cartSpot(k);
      const was=o.stop;o.set(q.x,q.y,q.s,k<0?0:k%2?7:-7);o.el.classList.remove('is-fly');o.el.classList.toggle('in-cart',k>=0);
      if(was&&k>=0&&moving){moving--;if(m.ready())FX.after(1200,()=>{if(!finished&&m.ready()&&!moving)startPay()})}
    });
    let late=false;
    coins.forEach(o=>{
      o.size(lay.coin);
      if(finished||o.held)return;
      const k=order.indexOf(o),p=k<0?{...lay.home(o.i),s:lay.coin}:dishSpots(k+1)[k];
      const was=o.stop;o.set(p.x,p.y,p.s/lay.coin);o.el.classList.remove('is-fly');o.el.classList.toggle('in-dish',k>=0);
      if(was&&k>=0&&moving){moving--;late=true}
    });
    paintHoles();paint();
    if(late&&m.phase==='done'&&!moving)finish(0);
  }
  stage.append(root);
  FX.loop(dt=>{ruby.tick(dt)});
  FX.after(400,()=>{if(m.phase==='pick'&&!m.cart.length&&!asked)ask();asked=true});
  idleHint(prefer=>{
    if(finished||!lay)return;
    const h=m.hint();if(!h)return;
    if(h.item!==undefined){const o=goods.find(f=>f.el===prefer&&m.fits(f.i))||goods[h.item];return o.stop||o.held?undefined:{tap:o.el}}
    if(h.bell)return moving?undefined:{tap:bell};
    const o=coins.find(c=>!order.includes(c)&&!c.stop&&!c.held);
    return o&&{from:o.el,to:pointTarget(()=>client({x:lay.dish.x+lay.dish.w/2,y:lay.dish.y+lay.dish.h/2}))};
  });
  let first=true;
  return ()=>{
    relayout();
    if(!first||!lay)return;
    first=false;
    if(reduceMotion)return;
    // 開店：遮雨棚放下來、露比探出來、東西一樣一樣放上貨架
    awning.animate?.([{scale:'1 .2'},{scale:'1 1.06',offset:.7},{scale:'1 1'}],{duration:520,easing:'ease-out'});
    ruby.el.animate?.([{translate:'0 22%',scale:'1.05 .55'},{translate:'0 -4%',scale:'.97 1.04',offset:.7},{translate:'0 0',scale:'1 1'}],{duration:560,delay:160,easing:'ease-out',fill:'backwards'});
    goods.forEach((o,k)=>o.inner.animate?.([{translate:'0 -70%',scale:.3,opacity:0},{translate:'0 0',scale:'1.14 .84',opacity:1,offset:.6},{scale:'.95 1.08',offset:.8},{scale:1}],{duration:430,delay:240+k*80,easing:'ease-out',fill:'backwards'}));
    tags.forEach((d,k)=>d.animate?.([{scale:0},{scale:1.15,offset:.7},{scale:1}],{duration:300,delay:480+k*80,fill:'backwards'}));
    coins.forEach((o,k)=>o.inner.animate?.([{translate:'0 -50%',scale:.2,opacity:0},{translate:'0 0',scale:1.1,opacity:1,offset:.7},{scale:1}],{duration:320,delay:420+k*40,easing:'ease-out',fill:'backwards'}));
    note?.animate?.([{scale:.6,opacity:0,rotate:'-10deg'},{scale:1.04,offset:.7},{scale:1}],{duration:420,delay:620,fill:'backwards'});
  };
};
const SHOP_NUM=[...'一兩三四五六七八九十'];
GAMES.shop.lines=[...SHOP_MORE.map(it=>it.n+'要'+SHOP_NUM[it.p-1]+'個金幣')];
