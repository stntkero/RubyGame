import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
const root=new URL('../',import.meta.url);
const source=readFileSync(new URL('sw.js',root),'utf8');
const BASE='https://example.test/play/';
const fontCss='https://fonts.googleapis.com/css2?family=Huninn&display=swap',fontFile='https://fonts.gstatic.com/s/huninn/a.woff2',oldFont='https://fonts.gstatic.com/s/huninn/old.woff2';

// 假的瀏覽器：快取可以跨版本共用（stores），網路可以斷線、缺檔、改大小
function worker({stores=new Map(),base=BASE,version,server={}}={}){
  const net={offline:false,log:[],missing:new Set(),sizes:{},body:{},modified:null,failWrites:false,flaky:new Map(),...server};
  const key=r=>new URL(typeof r==='string'?r:r.url,base).href;
  const cacheApi=entries=>({
    async match(r){return entries.get(key(r))?.clone()},
    async put(r,response){if(net.failWrites)throw Error('Quota');entries.set(key(r),response)},
    async keys(){return [...entries.keys()].map(url=>({url}))}
  });
  const caches={
    async has(name){return stores.has(name)},
    async open(name){if(net.brokenCaches)throw Error('Storage');if(!stores.has(name))stores.set(name,new Map());return cacheApi(stores.get(name))},
    async keys(){return [...stores.keys()]},
    async delete(name){return stores.delete(name)}
  };
  const handlers={},state={skipped:0,claimed:0};
  const ctx=vm.createContext({URL,Request,Response,Headers,caches,Date,setTimeout:fn=>setTimeout(fn,0),
    self:{location:{origin:new URL(base).origin,href:base+'sw.js'},addEventListener(type,fn){handlers[type]=fn},skipWaiting(){state.skipped++},clients:{async claim(){state.claimed++}}},
    async fetch(request){
      const url=key(request),method=request.method||'GET',path=url.startsWith(base)?url.slice(base.length):url;
      net.log.push({method,url,path,cache:request.cache,mode:request.mode});
      if(net.offline)throw Error('Offline');
      if(net.flaky.get(path)>0){net.flaky.set(path,net.flaky.get(path)-1);throw Error('Dropped')}
      if(net.missing.has(path))return new Response('missing',{status:404});
      const body=net.body[path]??'net:'+path,headers={'content-length':String(net.sizes[path]??body.length)};
      if(net.modified)headers['last-modified']=new Date(net.modified(path)).toUTCString();
      return new Response(method==='HEAD'?null:body,{headers});
    }
  });
  vm.runInContext(version?source.replace(/const SW_VERSION = '[^']+'/,`const SW_VERSION = '${version}'`):source,ctx);
  const run=code=>vm.runInContext(code,ctx);
  return {net,stores,state,run,handlers,ctx,
    async lifecycle(type){let work;handlers[type]({waitUntil(p){work=p}});await work},
    async request(path,{method='GET',mode='cors',headers}={}){
      let response;const pending=[];
      handlers.fetch({request:{url:new URL(path,base).href,method,mode,headers:new Headers(headers)},respondWith(p){response=p},waitUntil(p){pending.push(p)}});
      return {handled:!!response,get response(){return response},settled:()=>Promise.all(pending)};
    },
    async text(path,o){const r=await this.request(path,o),out=await (await r.response).text();await r.settled();return out},
    async ask(type,urls){
      let answer;const pending=[];
      handlers.message({data:{type,urls:urls.map(u=>new URL(u,base).href)},ports:[{postMessage(a){answer=a}}],waitUntil(p){pending.push(p)}});
      await Promise.all(pending);return answer;
    },
    cache(){return stores.get(run('CACHE_NAME'))}
  };
}

/* 1. 安裝、離線開啟、首頁 */
const w=worker();
await w.lifecycle('install');
const shell=w.run('APP_SHELL');
assert.equal(new Set(shell).size,shell.length,'No duplicate shell files');
for(const path of shell)assert.ok(existsSync(new URL(path,root)),`Missing shell ${path}`);
const html=readFileSync(new URL('index.html',root),'utf8');
for(const [,path] of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css|webmanifest))"/g)){
  if(!path.startsWith('http'))assert.ok(shell.includes('./'+path),`Not precached: ${path}`);
}
assert.ok(w.net.log.every(x=>x.cache==='no-cache'),'Shell files are always revalidated');
w.net.offline=true;
for(const path of ['./','index.html','./?source=pwa','index.html?utm=1#x'])assert.equal(await w.text(path,{mode:'navigate'}),'net:index.html',path);
assert.equal(await w.text('js/voice-map.js'),'net:js/voice-map.js');
assert.equal(await w.text('original/index.html',{mode:'navigate'}),'net:index.html','Other pages fall back to the app when offline');
assert.equal(w.cache().size,shell.length,'Query strings do not add cache entries');
w.net.offline=false;

/* 2. 圖和配音用到才存，之後不碰網路；不該管的請求不管 */
for(const path of ['assets/game/ruby/ruby-cheer.webp','assets/voice/test.mp3','icons/icon-192.png']){
  assert.equal(await w.text(path),'net:'+path);
  const before=w.net.log.length;w.net.offline=true;assert.equal(await w.text(path),'net:'+path);assert.equal(w.net.log.length,before);w.net.offline=false;
}
assert.equal((await w.request('index.html',{method:'POST'})).handled,false);
assert.equal((await w.request('https://other.test/test.js')).handled,false);
assert.equal((await w.request('notes.txt')).handled,false);
assert.equal((await w.request('assets/voice/x.mp3',{headers:{range:'bytes=0-1'}})).handled,false);
w.net.missing.add('assets/none.webp');
assert.equal(await w.text('assets/none.webp'),'missing');assert.ok(!w.cache().has(BASE+'assets/none.webp'),'Errors are never cached');

/* 3. 空間滿了、快取壞掉：照樣能玩 */
w.net.failWrites=true;assert.equal(await w.text('assets/new.webp'),'net:assets/new.webp');w.net.failWrites=false;
w.net.brokenCaches=true;
assert.equal(await w.text('./',{mode:'navigate'}),'net:index.html');assert.equal(await w.text('js/core.js'),'net:js/core.js');
w.net.brokenCaches=false;

/* 4. 字型：用 cors 抓（不會存到錯誤頁），離線用存的；字型檔不重抓 */
w.net.missing.add(fontFile);await w.text(fontFile);assert.ok(!w.cache().has(fontFile));w.net.missing.delete(fontFile);
await w.text(fontCss,{mode:'no-cors'});await w.text(fontFile);
assert.ok(w.net.log.filter(x=>x.url.includes('fonts.')).every(x=>x.mode==='cors'));
const fontFetches=w.net.log.length;await w.text(fontFile);assert.equal(w.net.log.length,fontFetches);
await w.text(fontCss);assert.equal(w.net.log.length,fontFetches+1,'The stylesheet refreshes in the background');
w.net.offline=true;
assert.equal(await w.text(fontCss),'net:'+fontCss);
assert.equal((await (await w.request('https://fonts.gstatic.com/uncached.woff2')).response).type,'error');
w.net.offline=false;

/* 5. 頁面請 SW 慢慢存離線包 */
const media=['assets/a.webp','assets/b.webp','assets/voice/c.mp3'];
assert.deepEqual([...await w.ask('missing',[...media,'icons/icon-192.png'])],media.map(m=>BASE+m));
w.net.missing.add('assets/b.webp');
assert.equal(await w.ask('fill',[...media,'js/evil.js','https://other.test/x.webp']),2,'Only our media and fonts are stored');
assert.deepEqual([...await w.ask('missing',media)],[BASE+'assets/b.webp']);
assert.ok(!w.cache().has('https://other.test/x.webp'));
w.net.offline=true;assert.equal(await w.ask('fill',['assets/d.webp']),0);assert.equal(await w.text('assets/voice/c.mp3'),'net:assets/voice/c.mp3');w.net.offline=false;
assert.equal(await w.ask('nothing',media),undefined);
w.handlers.message({data:'hello',ports:[],waitUntil(){assert.fail()}});assert.equal(w.state.skipped,0);
w.handlers.message({data:'skipWaiting',ports:[]});assert.equal(w.state.skipped,1);

/* 6. 安裝失敗：缺一個檔案就整個不換版，舊版快取完全不動；短暫斷線會重試 */
{
  const stores=new Map([['ruby-pwa-old',new Map([[BASE+'index.html',new Response('old')]])]]);
  const bad=worker({stores,version:'new'});bad.net.missing.add('js/core.js');
  await assert.rejects(bad.lifecycle('install'));
  assert.deepEqual([...stores.keys()],['ruby-pwa-old'],'A failed install leaves nothing behind');
  const full=worker({stores,version:'new'});full.net.failWrites=true;
  await assert.rejects(full.lifecycle('install'));assert.deepEqual([...stores.keys()],['ruby-pwa-old']);
  const shaky=worker({stores,version:'new'});shaky.net.flaky.set('js/core.js',2);shaky.net.flaky.set('index.html',1);
  await shaky.lifecycle('install');assert.ok(stores.get('ruby-pwa-new').has(BASE+'js/core.js'));
}

/* 7. 剛部署完 CDN 新舊檔混在一起：先不裝；過了快取時間或在別的主機就照常裝 */
{
  const gh='https://someone.github.io/play/',now=Date.now();
  const mixed=at=>path=>path==='js/core.js'?at-3*3600000:at;
  await assert.rejects(worker({base:gh,version:'m',server:{modified:mixed(now-60000)}}).lifecycle('install'),/spreading/);
  await worker({base:gh,version:'m',server:{modified:mixed(now-30*60000)}}).lifecycle('install');
  await worker({base:gh,version:'m',server:{modified:()=>now-1000}}).lifecycle('install');
  await worker({base:gh,version:'m'}).lifecycle('install');
  await worker({version:'m',server:{modified:mixed(now-60000)}}).lifecycle('install');
}

/* 8. 更新：圖、配音、字型從舊版搬過來；改過的重抓；不用的、刪掉的、看不到內容的不搬；舊快取刪掉 */
{
  const R=(body,size)=>new Response(body,{headers:{'content-length':String(size??body.length)}});
  const opaque={type:'opaque',clone(){return this},async text(){return ''}};
  const entry=(path,r)=>[new URL(path,BASE).href,r];
  const stores=new Map([
    ['another-app',new Map()],
    ['ruby-pwa-1',new Map([entry('assets/only-in-1.webp',R('one'))])],
    ['ruby-pwa-2',new Map([
      entry('index.html',R('old index')),entry('js/core.js',R('old core')),
      entry('assets/same.webp',R('old same',17)),entry('assets/changed.webp',R('old changed',5)),entry('assets/gone.webp',R('old')),entry('assets/down.webp',R('old down',3)),
      entry('assets/voice/aaaaaaaaaa.mp3',R('voice a',9)),entry('assets/voice/bbbbbbbbbb.mp3',R('voice b')),
      [fontCss,opaque],[fontFile,R('font')]
    ])]
  ]);
  const server={body:{'js/voice-map.js':'const VOICE_FILES={"x":"aaaaaaaaaa"};'},sizes:{'assets/same.webp':17,'assets/changed.webp':99,'assets/voice/aaaaaaaaaa.mp3':9,'assets/only-in-1.webp':3},missing:new Set(['assets/gone.webp'])};
  const up=worker({stores,version:'3',server});
  up.net.flaky.set('assets/down.webp',9);
  await up.lifecycle('install');
  const now=up.cache(),body=async p=>(await now.get(new URL(p,BASE).href)?.clone().text());
  assert.equal(await body('index.html'),'net:index.html','New shell never reuses old files');
  assert.equal(await body('js/core.js'),'net:js/core.js');
  assert.equal(await body('assets/same.webp'),'old same','Unchanged pictures are not downloaded again');
  assert.equal(await body('assets/changed.webp'),'net:assets/changed.webp','Changed pictures are refreshed');
  assert.equal(await body('assets/gone.webp'),undefined);
  assert.equal(await body('assets/down.webp'),'old down','Keep the old picture when the check fails');
  assert.equal(await body('assets/only-in-1.webp'),'one');
  assert.equal(await body('assets/voice/aaaaaaaaaa.mp3'),'voice a');assert.equal(await body('assets/voice/bbbbbbbbbb.mp3'),undefined,'Unused voices are dropped');
  assert.equal(await body(fontCss),undefined,'Opaque styles are not kept');assert.equal(await body(fontFile),'font');
  assert.equal(await (await stores.get('ruby-pwa-2').get(BASE+'index.html')).clone().text(),'old index','Old version is untouched until activation');
  assert.ok(!up.net.log.some(x=>x.method==='GET'&&/same\.webp|voice\/aaa/.test(x.path)));
  await up.lifecycle('activate');
  assert.deepEqual([...stores.keys()].sort(),['another-app','ruby-pwa-3']);assert.equal(up.state.claimed,1);
  // 下一版：看得到樣式表內容時，只留用得到的字型檔
  now.set(fontCss,R(`src:url(${fontFile})`));now.set(oldFont,R('old font'));
  const next=worker({stores,version:'4',server});await next.lifecycle('install');
  assert.ok(next.cache().has(fontFile));assert.ok(next.cache().has(fontCss));assert.ok(!next.cache().has(oldFont));
  // 斷線時完全搬不動也不會壞：檔案照舊
  next.net.offline=true;assert.equal(await next.text('assets/same.webp'),'old same');
  assert.equal(await next.text('./',{mode:'navigate'}),'net:index.html');
}
assert.ok(source.includes("if(event.data === 'skipWaiting') self.skipWaiting();"),'Only the page (when on the home screen) may trigger skipWaiting');
console.log('SW tests passed: shell offline launch, runtime caching, offline fill, fonts, failed installs, mixed deploys, carry-over on update, storage failure, and old-cache cleanup.');
