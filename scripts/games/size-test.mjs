import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import vm from 'node:vm';
// 大小排排站：關卡不變簡單、大小差得出來、版面在五種尺寸都不超出不重疊、音高隨大小、整關照提示玩得完（含放錯、點一下、離開）
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const source = read('js/games/size.js');
const pure = vm.createContext({GAMES: {}, Math, encodeURIComponent, shuffle: a => a.slice()});
vm.runInContext(read('js/assets.js') + read('js/data.js') + source + ';this.A=ASSETS;this.T=THINGS;this.MODES=SIZE_MODES;this.BOX=SIZE_BOX;this.DOLLS=SIZE_DOLLS', pure);
const {sizeLevel, sizeKs, sizeRows, sizeLayout, sizeRuby, sizeScene, sizeSky, sizeDoll, A, T, MODES, BOX, DOLLS} = pure;
let seed = 5; const rand = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
const mixed = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 關卡表：跟原本一樣多個；影子提示只會越來越少
let prev = null;
for (let L = 2; L <= 24; L++) {
  const v = sizeLevel(L);
  assert.equal(v.n, L < 5 ? 4 : L < 8 ? 5 : L < 10 ? 6 : 7); assert.equal(v.hint === 2, L < 4, 'silhouettes only in the first levels');
  if (prev) assert.ok(v.n >= prev.n && v.hint <= prev.hint, `L${L} must not get easier`);
  prev = v;
}
// 大小：由小到大、每一級都差最大的 10% 以上、最小不到最大的一半
for (const n of [3, 4, 5, 6, 7]) {
  const ks = sizeKs(n); assert.equal(ks.length, n); assert.ok(Math.abs(ks.at(-1) - 1) < 1e-9 && ks[0] < .5);
  for (let i = 1; i < n; i++) assert.ok(ks[i] - ks[i - 1] > .1 && ks[i] / ks[i - 1] > 1.1, 'neighbours look different');
}
// 題材：每張圖都有、底部位置有登記；疊羅漢只用站得穩的
for (const [m, list] of Object.entries(MODES)) for (const id of list) if (id !== 'doll') { assert.ok(A[id] && existsSync(new URL('../../' + A[id].img, import.meta.url)), m + id); assert.ok(BOX[id], 'box ' + id); }
assert.ok(T.every(t => BOX[t.id]), 'every thing has a foot line');
assert.ok(MODES.stairs.length >= 20 && MODES.tower.length >= 8 && MODES.shelf.includes('doll'));
for (let i = 0; i < 9; i++) assert.ok(sizeDoll(DOLLS[i % 7], i).includes(DOLLS[i % 7][0]));

// 版面
const SIZES = [[320, 488], [375, 587], [390, 764], [768, 944], [667, 295]];
const over = (a, b, tol = 1) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > tol && Math.min(a.b, b.b) - Math.max(a.t, b.t) > tol;
let seen = 0, rubies = 0;
for (const [W, H] of SIZES) for (let L = 2; L <= 12; L++) for (const mode of Object.keys(MODES)) for (const vh of [1, .84, .6]) {
  const {n} = sizeLevel(L); if (mode === 'tower' && n > 5) continue;
  const order = mixed([...Array(n).keys()]), l = sizeLayout(W, H, n, mode, vh, order), at = `${W}x${H} L${L} ${mode} vh${vh}`; seen++;
  const box = p => ({l: p.x - p.s / 2, r: p.x + p.s / 2, t: p.y - p.s * vh, b: p.y});
  assert.equal(l.slots.length, n); assert.equal(l.pieces.length, n);
  const S = l.slots.map(s => s.s);
  for (let i = 1; i < n; i++) assert.ok(S[i] - S[i - 1] >= 7, `${at} sizes differ on screen ${S}`);
  // 影子和要拖的東西一樣大；最大的至少佔短邊的兩成
  l.pieces.forEach((p, i) => assert.ok(Math.abs(p.s - S[i]) < .01));
  assert.ok(l.M >= Math.min(W, H) * .2, `${at} M ${l.M}`); assert.ok(S[0] >= 20, at);
  const t = {l: l.tray.x, r: l.tray.x + l.tray.w, t: l.tray.y, b: l.tray.y + l.tray.h};
  assert.ok(t.l >= 0 && t.r <= W + 1 && t.b <= H - 8, at + ' tray');
  const slots = l.slots.map(box), pieces = l.pieces.map(box);
  for (const s of slots) assert.ok(s.l >= -1 && s.r <= W + 1 && s.t >= 0 && s.b <= H, `${at} slot ${JSON.stringify(s)}`);
  for (const p of pieces) assert.ok(p.l >= t.l && p.r <= t.r && p.t >= t.t - 2 && p.b <= t.b, `${at} piece in tray`);
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { assert.ok(!over(pieces[i], pieces[j]), at + ' pieces overlap'); if (l.kind !== 'tower') assert.ok(!over(slots[i], slots[j]), at + ' slots overlap'); }
  for (const s of slots) for (const p of pieces) assert.ok(!over(s, p, 3), at + ' slot over piece');
  // 按在每一隻的正中間，不會拿到別隻（和 CSS 的 ::after 一樣大）
  const hit = p => ({l: p.x - Math.max(62, p.s + 16) / 2, r: p.x + Math.max(62, p.s + 16) / 2, t: p.y + 8 - Math.max(62, p.s * vh + 16), b: p.y + 8});
  l.pieces.forEach((p, i) => l.pieces.forEach((q, j) => { const b = hit(q), cy = p.y - p.s / 2; if (i !== j) assert.ok(!(p.x > b.l && p.x < b.r && cy > b.t && cy < b.b), `${at} piece ${j} covers the middle of piece ${i}`); }));
  if (l.kind === 'tower') for (let i = 1; i < n; i++) assert.ok(l.slots[i - 1].y < l.slots[i].y, 'small ones on top');
  else for (let i = 1; i < n; i++) if (l.steps[i].row === l.steps[i - 1].row) assert.ok(l.slots[i - 1].x < l.slots[i].x && l.slots[i - 1].y >= l.slots[i].y - .01, 'left to right, small to big, going up');
  const svg = sizeScene(l.kind, W, H, l, seen % 7) + (l.kind === 'stairs' ? sizeSky(W, l) : ''); assert.ok(svg.length > 200 && !/NaN|undefined/.test(svg), at);
  // 露比：在畫面裡、不會擋住影子格和盤子
  const r = sizeRuby(l, vh);
  if (r) { rubies++; const b = {l: r.x - r.s / 2, r: r.x + r.s / 2, t: r.y - r.s, b: r.y}; assert.ok(b.l >= -2 && b.r <= W + 2 && b.t >= 0 && b.b <= H, at + ' ruby on screen'); assert.ok(!over(b, t) && slots.every(s => !over(b, s, 4)), `${at} ruby blocks ${JSON.stringify(b)}`); }
}
assert.ok(seen > 300 && rubies > 40);
// 排成幾排：每個都在、不會剛好由大到小排好
for (let k = 0; k < 200; k++) {
  const n = 4 + k % 4, rows = 1 + k % 3, order = mixed([...Array(n).keys()]), list = sizeRows(sizeKs(n), rows, order);
  assert.deepEqual([...list.flat()].sort(), [...Array(n).keys()]);
  for (const r of list) for (let i = 1; i < r.length; i++) assert.ok(order.indexOf(r[i - 1]) < order.indexOf(r[i]));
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
  kid(s) { return this.kids[s] ??= Object.assign(new Element(s), {parent: this}); }
  get firstElementChild() { return this.kid('first'); }
  get lastElementChild() { return this.kid('last'); }
  append(...cs) { for (const c of cs) { c.parent = this; this.children.push(c); } }
  addEventListener(n, f) { (this.events[n] ??= []).push(f); }
  fire(n, e = {}) { for (const f of this.events[n] || []) f({type: n, target: this, clientX: 5, clientY: 5, preventDefault() {}, ...e}); }
  get clientWidth() { return this.W ?? (parseFloat(this.style.width) || 60); }
  get clientHeight() { return this.H ?? (parseFloat(this.style.height) || 60); }
  getBoundingClientRect() { const s = this.style, left = parseFloat(s.left) || 0, top = parseFloat(s.top) || 0, width = this.clientWidth, height = this.clientHeight; return {left, top, width, height, right: left + width, bottom: top + height}; }
}
function setup(L, {W = 375, H = 587, mode = ''} = {}) {
  let now = 0, id = 0, timers = [], hint, completed = 0; const drags = [], notes = [], nudged = [];
  const later = (ms, fn) => { timers.push({at: now + ms, fn, id: ++id}); return id; };
  const ctx = vm.createContext({GAMES: {}, gen: 3, diff: 1, round: 0, Math, reduceMotion: true, SCALE: [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319, 1397, 1568], bonks: 0,
    shuffle: a => mode && a.includes('stairs') ? [mode, ...a.filter(x => x !== mode)] : mixed(a), art: i => `[${i}]`, say() {}, buzz() {}, tone() {}, noise() {}, nudge: el => nudged.push(el),
    makeDraggable: (el, onDrop, o) => drags.push({el, onDrop, ...o}), idleHint: f => { hint = f; }});
  ctx.div = c => { const e = new Element(c); if (/^g-size/.test(c)) { e.W = W; e.H = H; ctx.root = e; } return e; };
  const sound = new Proxy({}, {get: (_, k) => a => { if (k === 'note') notes.push(a); if (k === 'bonk') ctx.bonks++; }});
  const center = o => { if (Array.isArray(o)) return {x: o[0], y: o[1]}; const r = o.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; };
  Object.assign(ctx, {sfx: sound, FX: {burst() {}, ring() {}, squash() {}, pop() {}, wobble() {}, fly() {}, center, after: (ms, fn) => { const g = ctx.gen; return later(ms, () => { if (g === ctx.gen) fn(); }); }}});
  vm.runInContext(source, ctx);
  const stage = new Element(), relayout = ctx.GAMES.size(stage, L, () => completed++); relayout();
  const advance = ms => { const end = now + ms; for (;;) { const n = timers.filter(t => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0]; if (!n) break; timers = timers.filter(t => t !== n); now = n.at; n.fn(); } now = end; };
  const drop = (from, to) => { const d = drags.find(d => d.el === from), c = center(to), ok = d.onDrop(from, c.x, c.y); if (ok) from.classList.add('placed'); return ok; };
  return {ctx, root: ctx.root, drags, notes, nudged, advance, drop, relayout, hint: el => hint(el), done: () => completed, timers: () => timers.length, slots: ctx.root.children.filter(c => /^sz-slot/.test(c.className))};
}
for (const L of [2, 3, 4, 5, 6, 7, 8, 9, 10, 12]) for (const mode of ['stairs', 'tower', 'shelf']) {
  const {n} = sizeLevel(L); if (mode === 'tower' && n > 5) continue;
  const t = setup(L, {mode, ...(L % 3 ? {} : {W: 667, H: 295})});
  assert.equal(t.slots.length, n); assert.equal(t.drags.length, n);
  let moves = 0;
  while (t.hint()) {
    assert.ok(++moves <= n, 'the hint always makes progress');
    const {from, to} = t.hint(), d = t.drags.find(d => d.el === from), wrong = t.slots.find(s => s !== to && !s.classList.contains('is-full'));
    assert.ok(!from.classList.contains('placed') && !to.classList.contains('is-full'));
    if (wrong) { const b = t.ctx.bonks; assert.equal(t.drop(from, wrong), false, 'too big or too small bounces back'); assert.ok(t.ctx.bonks > b); assert.equal(t.hint(from).from, from); }
    assert.equal(d.onDrop(from, -900, -900), false);
    assert.equal(d.tap(from), false); assert.equal(t.nudged.at(-1), from, 'a tap hops and shows how, it never solves');
    assert.equal(t.drop(from, to), true); assert.ok(to.classList.contains('is-full'));
    assert.equal(d.onDrop(from, 0, 0), true, 'dropping twice is harmless');
    t.notes.length = 0; t.advance(300);
    // 落地的音：越大越高（提示由小到大放）
    if (moves > 1) assert.ok(t.notes[0] > t.last, 'pitch follows size'); t.last = t.notes[0];
    if (moves === 2) t.relayout();
    to.fire('pointerdown');
  }
  assert.equal(moves, n); assert.equal(t.done(), 0, 'parade first');
  t.notes.length = 0; t.advance(12000);
  const song = t.notes.slice(0, n); assert.deepEqual(song, [...song].sort((a, b) => a - b), 'sings from small to big'); assert.equal(new Set(song).size, n);
  assert.equal(t.done(), 1); t.advance(12000); assert.equal(t.done(), 1, 'done only once'); assert.equal(t.timers(), 0);
}
// 亂放順序也玩得完；離開遊戲後不再出聲、不會過關
for (let k = 0; k < 60; k++) {
  const t = setup(2 + k % 11); for (const d of mixed(t.drags)) { const {from, to} = t.hint(d.el); assert.equal(from, d.el); assert.equal(t.drop(from, to), true); if (k % 2) t.advance(90); }
  assert.ok(!t.hint());
  if (k % 3) { t.advance(12000); assert.equal(t.done(), 1); } else { t.ctx.gen++; t.notes.length = 0; t.advance(12000); assert.equal(t.done(), 0); assert.equal(t.notes.length, 0); t.slots[0].fire('pointerdown'); assert.equal(t.notes.length, 0); }
}
assert.ok(Array.isArray(pure.GAMES.size.lines));
console.log('Size tests passed: levels, sizes, layouts in 5 sizes, Ruby never in the way, pitch by size, full play-through, stale callbacks.');
