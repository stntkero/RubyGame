import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import vm from 'node:vm';
// 顏色分類：關卡不變簡單、球數對、版面不重疊又夠大、肚子裝得下、物理不會掉出去、整關照提示玩得完（含放錯、亂點、排隊、離開）
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const source = read('js/games/color.js');
const pure = vm.createContext({GAMES: {}, Math, encodeURIComponent, shuffle: a => a.slice()});
vm.runInContext(read('js/assets.js') + read('js/data.js') + source + ';this.A=ASSETS;this.C=COLORS;this.LOOK=COLOR_LOOK;this.THEMES=COLOR_THEMES;this.PETS=COLOR_PETS;this.FRUIT=COLOR_FRUIT;this.FAMILIES=COLOR_FAMILIES', pure);
const {colorLevel, colorDeal, colorLayout, colorCap, colorRadius, colorStep, colorBall, colorCan, A, C, LOOK, THEMES, PETS, FRUIT, FAMILIES} = pure;
let seed = 7; const rand = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
const mixed = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 關卡表：跟原本一樣多色、一樣多顆，只增不減
let prev = null;
for (let L = 2; L <= 24; L++) {
  const v = colorLevel(L);
  assert.equal(v.n, [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6][Math.min(L, 11)], 'same number of colours as before');
  assert.equal(v.per, L >= 4 ? 3 : 2, 'same number of balls as before');
  if (prev) assert.ok(v.n >= prev.n && v.per >= prev.per && v.mix >= prev.mix, `L${L} must not get easier`);
  prev = v;
}
// 美術：每個顏色都有自己的圖案、每種樣子都畫得出來
for (const c of C) {
  assert.ok(LOOK[c.k] && FRUIT[c.k] && A[PETS[c.k]] && A['candy_' + c.k], c.k);
  assert.ok(existsSync(new URL('../../' + A[PETS[c.k]].img, import.meta.url)));
  for (const t of THEMES) { const html = colorBall(c.k, t); assert.ok(html.includes('co-badge') && html.includes(LOOK[c.k].p), 'every ball carries its colour symbol'); }
  for (const f of FAMILIES) for (let i = 0; i < 6; i++) assert.ok(colorCan(c.k, f, i).includes(LOOK[c.k].p), 'every basket carries its colour symbol');
}
assert.equal(new Set(C.map(c => LOOK[c.k].p)).size, C.length, 'symbols differ');
assert.ok(THEMES.length >= 4 && FAMILIES.length >= 4);

// 發球：每色剛好 per 顆；同一種顏色不會排成一長串
for (let L = 2; L <= 14; L++) for (let t = 0; t < 20; t++) {
  const {n, per, mix} = colorLevel(L), keys = mixed(C).slice(0, n).map(c => c.k), list = colorDeal(L, keys, mixed(THEMES).slice(0, mix), mixed), count = {};
  list.forEach(b => count[b.k] = (count[b.k] || 0) + 1);
  assert.equal(list.length, n * per); assert.equal(Object.keys(count).length, n); assert.ok(Object.values(count).every(v => v === per));
  for (const k of keys) assert.equal(new Set(list.filter(b => b.k === k).map(b => b.theme)).size, Math.min(mix, per), 'each colour shows every look');
}
// 版面：五種尺寸、每一關、籃子少了幾個、球少了幾顆都不超出、不重疊、夠大
const SIZES = [[320, 488], [375, 587], [390, 764], [768, 944], [667, 295]];
const overlap = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > .5 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > .5;
for (const [W, H] of SIZES) for (let L = 2; L <= 12; L++) {
  const lv = colorLevel(L);
  for (let n = 1; n <= lv.n; n++) for (const rest of new Set([1, 2, n * lv.per, lv.n * lv.per])) {
    const cap = colorCap(W, H, n, rest), l = colorLayout(W, H, n, Math.min(cap, rest), Math.max(0, rest - cap)), at = `${W}x${H} L${L} n${n} m${rest}`;
    assert.ok(cap >= 1 && cap <= rest && cap >= Math.min(6, rest), at);
    assert.equal(l.cans.length, n); assert.equal(l.balls.length, Math.min(cap, rest));
    const t = l.tray; assert.ok(t.x >= 0 && t.x + t.w <= W && t.y + t.h <= H - 8 && t.w > 0 && t.h > 0, at + ' tray');
    for (const c of l.cans) { assert.ok(c.x >= -1 && c.x + c.w <= W + 1 && c.y >= 0 && c.y + c.h <= H, at + ' can'); assert.ok(c.w >= 56, at + ' can is big'); assert.ok(!overlap(c, t), at + ' can over tray'); }
    for (const c of l.cans) for (const d of l.cans) if (c !== d) assert.ok(!overlap(c, d), at + ' cans overlap');
    assert.ok(l.s >= 55, `${at} ball ${l.s}`);
    const boxes = l.balls.map(b => ({x: b.x - l.s / 2, y: b.y - l.s / 2, w: l.s, h: l.s}));
    for (const b of boxes) assert.ok(b.x >= t.x && b.x + b.w <= t.x + t.w && b.y >= t.y && b.y + b.h <= t.y + t.h + 1, at + ' ball inside tray');
    for (let i = 0; i < boxes.length; i++) for (let j = 0; j < i; j++) assert.ok(!overlap(boxes[i], boxes[j]), at + ' balls overlap');
  }
}
// 肚子：全部裝得下；物理 200 次都停得下來、留在肚子裡、不會疊在一起
for (let t = 0; t < 200; t++) {
  const w = 50 + rand() * 150, h = 34 + rand() * 180, per = rand() < .5 ? 2 : 3, r = colorRadius(w, h, per), box = {w, h, r: Math.min(w, h) * .3}, balls = [];
  assert.ok(r > 8 && r * 2 <= Math.min(w, h));
  let calm = 0, i = 0;
  for (; i < 2400 && calm < 30; i++) {
    if (i % 25 === 0 && balls.length < per) balls.push({x: w / 2 + rand() * 8 - 4, y: -r * .6, vx: (rand() - .5) * 160, vy: 120, r, a: 0, hit: 0});
    if (i === 200) balls.forEach(b => { b.vy -= 400 * rand(); b.vx += (rand() - .5) * 400; });
    const v = colorStep(balls, box, 1 / 60);
    calm = balls.length === per && i > 260 && v < 26 ? calm + 1 : 0;
  }
  assert.ok(calm >= 30, 'balls come to rest');
  for (const b of balls) {
    assert.ok([b.x, b.y, b.a].every(Number.isFinite)); assert.ok(b.x > r * .7 && b.x < w - r * .7 && b.y > 0 && b.y < h - r * .7, 'stays in the belly '+[w,h,per,r,b.x,b.y].map(v=>v.toFixed(1)));
    for (const q of balls) if (q !== b) assert.ok(Math.hypot(b.x - q.x, b.y - q.y) > r * 1.55, 'balls keep apart');
  }
}

/* ---------- 整關 ---------- */
class Element {
  constructor(cls = '') {
    this.className = cls; this.children = []; this.events = {}; this.connected = true; this.kids = {}; this.offsetWidth = 1;
    this.style = {setProperty: (k, v) => { this.style[k] = v; }};
    const has = n => this.className.split(' ').includes(n);
    this.classList = {contains: has, add: (...a) => a.forEach(n => { if (!has(n)) this.className += ' ' + n; }), remove: (...a) => { this.className = this.className.split(' ').filter(c => !a.includes(c)).join(' '); }, toggle: (n, on) => { on ? this.classList.add(n) : this.classList.remove(n); }};
  }
  get isConnected() { return this.connected && (!this.parent || this.parent.isConnected); }
  get firstElementChild() { return this.querySelector(':first'); }
  querySelector(s) { if (s === '.dragging') return null; return this.kids[s] ??= Object.assign(new Element(s), {parent: this}); }
  append(...cs) { for (const c of cs) { c.parent = this; this.children.push(c); } }
  setAttribute(k, v) { this['@' + k] = v; }
  addEventListener(n, f) { (this.events[n] ??= []).push(f); }
  fire(n, e = {}) { for (const f of this.events[n] || []) f({type: n, target: this, clientX: 5, clientY: 5, preventDefault() {}, ...e}); }
  get clientWidth() { return this.W ?? (parseFloat(this.style.width) || 60); }
  get clientHeight() { return this.H ?? (parseFloat(this.style.height) || 60); }
  getBoundingClientRect() { const s = this.style, left = parseFloat(s.left) || 0, top = parseFloat(s.top) || 0, width = this.clientWidth, height = this.clientHeight; return {left, top, width, height, right: left + width, bottom: top + height}; }
}
function setup(L, {W = 375, H = 587, diff = 1} = {}) {
  let now = 0, id = 0, timers = [], hint, completed = 0; const drags = [], said = [], nudged = [], hinted = [];
  const later = (ms, fn) => { timers.push({at: now + ms, fn, id: ++id}); return id; };
  const ctx = vm.createContext({GAMES: {}, gen: 3, diff, round: 0, Math, encodeURIComponent, performance: {now: () => now}, reduceMotion: true,
    shuffle: mixed, pick: (a, n) => mixed(a).slice(0, n), art: i => `[${i}]`, say: s => said.push(s), buzz() {}, tone() {}, noise() {}, nudge: el => nudged.push(el), hintNow: el => hinted.push(el),
    makeDraggable: (el, onDrop, o) => drags.push({el, onDrop, ...o}), idleHint: f => { hint = f; }});
  ctx.div = c => { const e = new Element(c); if (/^g-color/.test(c)) { e.W = W; e.H = H; ctx.root = e; } return e; };
  const sound = new Proxy({}, {get: (_, k) => () => { (ctx.sounds ??= []).push(k); }});
  const center = o => { if (Array.isArray(o)) return {x: o[0], y: o[1]}; const r = o.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; };
  Object.assign(ctx, {sfx: sound, FX: {burst() {}, ring() {}, squash() {}, pop() {}, wobble() {}, center, after: (ms, fn) => { const g = ctx.gen; return later(ms, () => { if (g === ctx.gen) fn(); }); },
    fly: (a, b, c, {ms = 400, then} = {}) => { const g = ctx.gen; later(ms, () => { if (g === ctx.gen && then) then(); }); }, loop: fn => { const g = ctx.gen, step = () => { if (g === ctx.gen && fn(.033) !== false) later(33, step); }; later(16, step); return () => {}; }}});
  vm.runInContext(read('js/data.js') + source, ctx);
  const stage = new Element(), relayout = ctx.GAMES.color(stage, L, () => completed++); relayout();
  const advance = ms => { const end = now + ms; for (;;) { const n = timers.filter(t => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0]; if (!n) break; timers = timers.filter(t => t !== n); now = n.at; n.fn(); } now = end; };
  const drop = (from, to) => { const d = drags.find(d => d.el === from), c = center(to), ok = d.onDrop(from, c.x, c.y); if (ok) from.classList.add('placed'); return ok; };
  return {ctx, stage, root: ctx.root, drags, said, nudged, hinted, advance, drop, relayout, hint: el => hint(el), done: () => completed, timers: () => timers.length,
    cans: ctx.root.children.filter(c => c.className.startsWith('co-can')), balls: drags.map(d => d.el)};
}
for (const L of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14]) for (const size of [{}, [{W: 320, H: 488}, {W: 667, H: 295}, {W: 768, H: 944}][L % 3]]) {
  const t = setup(L, size), {n, per} = colorLevel(L);
  assert.equal(t.cans.length, n); assert.equal(t.balls.length, n * per);
  let moves = 0;
  while (t.hint()) {
    assert.ok(++moves <= n * per, 'the hint always makes progress');
    const {from, to} = t.hint();
    assert.ok(!from.hidden && !from.classList.contains('placed'), 'hint points at a ball on the tray');
    // 放錯籃子、放在空地：都只是彈回來
    const other = t.cans.find(c => c !== to && c.style.visibility !== 'hidden' && !c.classList.contains('is-gone'));
    if (other && moves % 3 === 1) { assert.equal(t.drop(from, other), false, 'a wrong basket refuses'); assert.equal(t.hint(from).from, from); }
    const d = t.drags.find(d => d.el === from);
    assert.equal(d.onDrop(from, -500, -500), false);
    // 點一下不會自己跳進籃子
    assert.equal(d.tap(from), false); assert.equal(t.nudged.at(-1), from);
    assert.equal(t.drop(from, to), true);
    assert.equal(d.onDrop(from, 0, 0), true, 'dropping the same ball twice is harmless');
    if (moves % 2) t.advance(400); else t.advance(2600);
    if (moves % 4 === 0) t.relayout();
  }
  assert.equal(moves, n * per, 'every ball is eaten exactly once');
  assert.equal(t.done(), 0, 'celebration first');
  t.cans.forEach(c => c.fire('pointerdown')); t.advance(8000);
  assert.equal(t.done(), 1); t.advance(8000); assert.equal(t.done(), 1, 'done only once'); assert.equal(t.timers(), 0, 'nothing keeps running');
  for (const c of C) if (t.said.includes(c.n)) assert.equal(t.said.filter(s => s === c.n).length, per, 'says each colour name');
}
// 挑戰：點兩下同一顆才示範
{ const t = setup(5, {diff: 2}), b = t.hint().from, d = t.drags.find(d => d.el === b); d.tap(b); assert.equal(t.hinted.length, 0); d.tap(b); assert.deepEqual(t.hinted, [b]); }
// 離開遊戲：不再出聲、不會過關
{
  const t = setup(2); let i = 0; while (t.hint() && i++ < 5) { const {from, to} = t.hint(); t.drop(from, to); t.advance(900); }
  const h = t.hint(); if (h) t.drop(h.from, h.to);
  t.ctx.gen++; const n = t.said.length, s = t.ctx.sounds.length; t.advance(9000);
  assert.equal(t.done(), 0); assert.equal(t.said.length, n); assert.equal(t.ctx.sounds.length, s);
}
assert.ok(Array.isArray(pure.GAMES.color.lines) && pure.GAMES.color.lines.includes('吃飽了！'));
console.log('Color tests passed: levels, symbols, layouts in 5 sizes, belly physics, queue, wrong drops, full play-through, stale callbacks.');
