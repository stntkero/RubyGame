import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import vm from 'node:vm';
// 找找看：關卡表、四個場景的圖、版面（格子不重疊、圖不超出、夠大、填滿）、整關照提示玩得完（空的、重複點、語音、只過關一次、離開遊戲）
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const source = read('js/games/hide.js');
const pure = vm.createContext({GAMES: {}, Math});
vm.runInContext(read('js/assets.js') + source + ';this.A=ASSETS;this.SCENES=HIDE_SCENES;this.COVERS=HIDE_COVERS;this.SVG=HIDE_SVG;this.FLY=HIDE_FLY;this.COLORS=HIDE_COLORS;this.LIDS=HIDE_LIDS', pure);
const {hideLevel, hideLayout, hideRows, hideScene, hideFore, hideAmb, hideFall, hideCat, A, SCENES, COVERS, SVG, FLY, COLORS, LIDS, GAMES} = pure;
const NUMS = ['一', '兩', '三', '四', '五', '六'];

// 關卡表（跟原本一樣）
for (let L = 2; L <= 30; L++) {
  const kittens = L < 4 ? 2 : L < 6 ? 3 : L < 8 ? 4 : L < 10 ? 5 : 6, v = hideLevel(L);
  assert.equal(v.kittens, kittens); assert.equal(v.spots, kittens * 2); assert.equal(v.ears, L >= 8); assert.equal(v.tails, L >= 6);
}
// 場景：每個躲藏物、驚喜、小花都有圖或 SVG；小貓的全身、尾巴都有圖
const hasArt = id => A[id] && A[id].emoji && (!A[id].img || existsSync(new URL('../../' + A[id].img, import.meta.url)));
assert.deepEqual(Object.keys(SCENES).sort(), ['beach', 'garden', 'room', 'snow']);
for (const [k, s] of Object.entries(SCENES)) {
  assert.ok(s.covers.length >= 8 && new Set(s.covers).size === s.covers.length, k);
  for (const c of s.covers) { assert.ok(COVERS[c], c); assert.ok(SVG[c] ? !A[c] || true : hasArt(c) && A[c].img, c); }
  for (const id of [...s.gifts, ...s.props, ...FLY[k]]) assert.ok(hasArt(id), id);
  assert.ok(s.gifts.length >= 4 && s.bits.length >= 3);
}
for (const [id, c] of Object.entries(COVERS)) assert.ok(c.x > 0 && c.x < 1 && c.y >= 0 && c.y < .6 && c.w > .3 && c.w < .7 && (c.b || 1) > (c.t || 0) + .4, id);
for (const c of COLORS) { assert.ok(hasArt('kitten_full_' + c) && LIDS[c]); assert.ok(hideCat(c).includes('kitten_full_' + c)); }
for (const c of ['gray', 'black', 'orange']) assert.ok(hasArt('kitten_tail_' + c));
for (const id of ['bush', 'flower_pot', 'box', 'basket', 'tree_trunk', 'curtain', 'slide', 'sofa', 'barrel', 'umbrella', ...COLORS.flatMap(c => ['kitten_peek_head_' + c, 'kitten_full_' + c])]) assert.equal(A[id].img, `assets/game/hide/${id}.webp`);
assert.ok(hasArt('cat_bed'));
// 背景、前景畫得出來（沒有 NaN）
for (const k of Object.keys(SCENES)) for (const [W, H] of [[320, 488], [667, 295], [768, 944]]) {
  const svg = hideScene(k, W, H, H * .4, [H * .5, H * .8]), fore = hideFore(k, W, 34), amb = hideAmb(k, W, H, H * .4, 60), fall = hideFall(k, W);
  assert.ok(svg.length > 400 && !/NaN|undefined/.test(svg), k); assert.ok(fore.length > 60 && !/NaN|undefined/.test(fore + amb + fall), k);
}
for (let n = 4; n <= 12; n++) for (let r = 1; r <= 5 && r <= n; r++) { const a = hideRows(n, r); assert.equal(a.length, r); assert.equal(a.reduce((x, y) => x + y, 0), n); assert.ok(Math.max(...a) - Math.min(...a) <= 2); }

// 版面：格子不重疊、在場地裡、圖夠大、越前面越大、填滿
const fields = [[312, 402], [367, 486], [382, 650], [760, 830], [659, 220], [994, 620]];
for (let L = 2; L <= 30; L++) for (const [W, H] of fields) {
  const {cells, rows} = hideLayout(L, W, H), at = `L${L} ${W}x${H}`; assert.equal(cells.length, hideLevel(L).spots);
  let area = 0;
  cells.forEach((a, i) => {
    assert.ok(a.x >= -.01 && a.y >= -.01 && a.x + a.w <= W + .01 && a.y + a.h <= H + .01, at + ' cell in field');
    cells.forEach((b, j) => { if (i !== j) assert.ok(a.x + a.w <= b.x + .01 || b.x + b.w <= a.x + .01 || a.y + a.h <= b.y + .01 || b.y + b.h <= a.y + .01, `${at} cells overlap`); });
    assert.ok(a.s >= 62, `${at} art ${a.s}`); assert.ok(a.s <= a.w + .01, at + ' art fits its column'); assert.ok(a.base <= H + .01 && a.base > a.y, at + ' stands in its row');
    assert.ok(a.base - a.s >= -.01, `${at} art below the kitten beds`);
    area += a.s * a.s;
    // 前一排最多擋住後一排的下面三分之一，貓頭一定看得到
    if (a.row) for (const b of cells.filter(b => b.row === a.row - 1)) assert.ok(a.base - a.s >= b.base - b.s * .36, `${at} covers the row behind too much ${a.base - a.s} ${b.base - b.s}`);
  });
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i].y >= rows[i - 1].y + rows[i - 1].h - .01);
  assert.ok(area > W * H * .38, `${at} too empty ${(area / W / H).toFixed(2)}`);
}

/* ---------- 整關 ---------- */
class Element {
  constructor(cls = '') {
    this.className = cls; this.children = []; this.events = {}; this.attrs = {}; this.connected = true; this.kids = {}; this.offsetWidth = 1; this.W = 345; this.H = 511;
    this.style = {setProperty: (k, v) => { this.style[k] = v; }};
    const has = n => this.className.split(' ').includes(n);
    this.classList = {contains: has, add: n => { if (!has(n)) this.className += ' ' + n; }, remove: n => { this.className = this.className.split(' ').filter(c => c !== n).join(' '); }, toggle: (n, on) => { on ? this.classList.add(n) : this.classList.remove(n); }};
  }
  get isConnected() { return this.connected && (!this.parent || this.parent.isConnected); }
  get clientWidth() { return this.W; }
  get clientHeight() { return this.H; }
  querySelector(s) { return this.kids[s] ??= Object.assign(new Element(s), {parent: this}); }
  get firstElementChild() { return this.querySelector('first'); }
  append(...cs) { for (const c of cs) { c.parent = this; this.children.push(c); } }
  remove() { this.connected = false; if (this.parent) this.parent.children = this.parent.children.filter(c => c !== this); }
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener(n, f) { (this.events[n] ??= []).push(f); }
  fire(n, e = {}) { for (const f of this.events[n] || []) f({type: n, target: this, clientX: 5, clientY: 5, preventDefault() {}, stopPropagation() {}, ...e}); }
  click() { this.fire('click'); }
  getBoundingClientRect() { return {left: 20, top: 40, width: 80, height: 80, right: 100, bottom: 120}; }
}
function setup(L, rnd) {
  let now = 0, id = 0, timers = [], hint, completed = 0; const speech = [], flies = [], count = {};
  const later = (ms, fn) => { timers.push({at: now + ms, fn, id: ++id}); return id; };
  const mix = rnd ? a => a.map(v => [rnd(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]) : a => a.slice();
  const ctx = vm.createContext({GAMES: {}, gen: 5, diff: 1, round: 0, NUMS, Math, reduceMotion: true, innerWidth: 375,
    document: {createElement: () => new Element(), querySelectorAll: () => []}, art: i => `[${i}]`, shuffle: mix, pick: (a, n) => mix(a).slice(0, n),
    say: s => speech.push(s), tone() {}, noise() {}, buzz() {}, idleHint: f => { hint = f; }});
  ctx.div = c => { const e = new Element(c); (ctx.made ??= []).push(e); return e; };
  Object.assign(ctx, {sfx: new Proxy({}, {get: (_, k) => () => { count[k] = (count[k] || 0) + 1; }}), FX: {burst() {}, ring() {}, squash() {}, pop() {}, wobble() {}, center: () => ({x: 60, y: 80, w: 40, h: 40}),
    after: (ms, fn) => { const g = ctx.gen; return later(ms, () => { if (g === ctx.gen) fn(); }); }, fly: (html, a, b, {ms = 400, then} = {}) => { const g = ctx.gen; flies.push(html); later(ms, () => { if (g === ctx.gen && then) then(); }); }}});
  vm.runInContext(source, ctx);
  const stage = new Element(), resize = ctx.GAMES.hide(stage, L, () => completed++); resize();
  const root = stage.children[0], by = c => ctx.made.filter(e => e.className.split(' ').includes(c)), field = by('hd-field')[0];
  const advance = ms => { const end = now + ms; for (;;) { const n = timers.filter(t => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0]; if (!n) break; timers = timers.filter(t => t !== n); now = n.at; n.fn(); } now = end; };
  return {ctx, stage, root, field, spots: field.children, beds: by('hd-bed'), nest: by('hd-nest')[0], speech, flies, count, advance, resize, hint: () => hint(), done: () => completed};
}
for (const L of [2, 3, 4, 5, 6, 7, 8, 9, 10, 14]) {
  const t = setup(L), k = hideLevel(L).kittens;
  assert.equal(t.speech[0], '找出' + NUMS[k - 1] + '隻小貓'); assert.equal(t.beds.length, k); assert.equal(t.spots.length, k * 2);
  assert.equal(t.spots.filter(b => /hd-peek|hd-tail/.test(b.innerHTML)).length, k, 'exactly the right number of kittens hide');
  if (L < 6) assert.ok(t.spots.every(b => !b.innerHTML.includes('hd-tail')));
  else assert.ok(t.spots.some(b => b.innerHTML.includes('hd-tail')));
  // 空的：有小驚喜、不會算找到
  const empty = t.spots.find(b => !/hd-peek|hd-tail/.test(b.innerHTML));
  empty.click(); empty.click(); assert.equal(t.count.ok || 0, 0); assert.equal(t.flies.length, 2, 'something cute pops out'); assert.equal(t.count.bubble, 2);
  assert.ok(new Set(t.flies).size === 2, 'a different surprise each time');
  for (let i = 0; i < k; i++) {
    const button = t.hint().tap; assert.ok(/hd-peek|hd-tail/.test(button.innerHTML) && !button.classList.contains('is-found'), 'hint is a hidden kitten');
    button.click(); button.click(); assert.equal(t.count.ok, i + 1, 'finding twice counts once');
    assert.ok(button.classList.contains('is-found'));
    t.advance(860); assert.equal(t.speech.at(-1), i === 1 ? '二' : NUMS[i], 'counts aloud');
    t.advance(500); assert.ok(t.beds[i].classList.contains('filled'), 'the kitten sits in its bed');
    assert.equal(t.nest.attrs['aria-label'], `找到${i + 1}隻，共${k}隻小貓`);
  }
  assert.ok(!t.hint()); assert.equal(t.done(), 0, 'celebration first');
  t.spots.forEach(b => b.click()); assert.equal(t.count.ok, k);
  t.advance(9000); assert.equal(t.done(), 1); assert.ok(t.speech.includes('全部找到了！')); t.advance(9000); assert.equal(t.done(), 1, 'done only once');
  // 轉成橫的會重算
  const before = t.spots[1].style.left; t.root.W = 994; t.root.H = 620; t.resize(); assert.notEqual(t.spots[1].style.left, before);
  for (const b of t.spots) assert.ok(parseFloat(b.style.width) >= 56 && parseFloat(b.style.height) >= 56 && parseFloat(b.style.left) >= -1 && parseFloat(b.style.left) + parseFloat(b.style.width) <= 996, 'easy to tap and on screen');
}
// 離開遊戲（換代或畫面拿掉）：計時都不再動
for (const stale of ['generation', 'detached']) {
  const t = setup(2); t.hint().tap.click(); t.hint().tap.click();
  if (stale === 'generation') t.ctx.gen++; else t.stage.connected = false;
  const n = t.speech.length; t.advance(9000);
  assert.equal(t.done(), 0); assert.equal(t.speech.length, n);
  assert.ok(!t.hint()); const f = t.flies.length, b = t.count.bubble; t.spots.at(-1).click(); assert.equal(t.flies.length, f); assert.equal(t.count.bubble, b);
}
// 連點很快：不會念出過時的數字，只過關一次
{ const t = setup(4); t.hint().tap.click(); t.hint().tap.click(); t.hint().tap.click(); t.advance(9000); assert.equal(t.speech.filter(s => s === '一' || s === '二').length, 0); assert.equal(t.done(), 1); }
// 亂數 200 局：照提示都玩得完，連續兩關場景不同，四個場景都會出現
let seed = 3; const rand = () => ((seed = seed * 16807 % 2147483647) / 2147483647), kinds = new Set();
for (let i = 0; i < 200; i++) {
  const t = setup(2 + i % 12, rand); let moves = 0; while (t.hint()) { assert.ok(++moves <= 6); t.hint().tap.click(); if (i % 2) t.advance(300); }
  kinds.add(t.ctx.made.find(e => /hd-sky/.test(e.className)).className); t.advance(9000); assert.equal(t.done(), 1);
}
assert.equal(kinds.size, 4);
for (const n of NUMS.slice(1)) assert.ok(GAMES.hide.lines.includes('找出' + n + '隻小貓'));
console.log('Hide tests passed: levels, scenes, layered layouts, hints, surprises, repeated taps, speech, completion once, stale callbacks.');
