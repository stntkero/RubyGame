// 遊戲裡所有會念出來的台詞。新增遊戲或台詞時加在這裡，然後跑 `node gen.mjs`
import {readFileSync, readdirSync} from 'node:fs';
import vm from 'node:vm';

// 直接讀 js/data.js 拿到 THINGS / COLORS / SHOP / NUMS / PRAISE，資料改了台詞自動跟著變
const ctx = {};
vm.runInNewContext(readFileSync(new URL('../../js/data.js', import.meta.url), 'utf8') +
  ';Object.assign(this,{THINGS,COLORS,SHOP,NUMS,PRAISE})', ctx);
const {THINGS, COLORS, SHOP, NUMS, PRAISE} = ctx;
const N = i => NUMS[i - 1];

export function allLines() {
  const L = new Set();
  const add = s => L.add(s);
  // 每個遊戲開場提示
  ['幫它們找到影子', '找出一樣的兩張', '把球放進一樣顏色的籃子', '下一個是什麼呢？', '從小排到大', '把拼圖拼起來', '從大排到小'].forEach(add);
  // 物品、顏色名稱（找影子、翻翻樂、規律、顏色分類）
  THINGS.forEach(t => add(t.n));
  COLORS.forEach(c => add(c.n));
  PRAISE.forEach(add);
  // 數數（商店付錢念「二」，存錢豬念「兩」以外的 NUMS）
  NUMS.forEach(add); add('二');
  // 商店
  // 商店：先選好再一起結帳（任務：加起來付錢）
  for (const it of SHOP) add(it.n + '要' + N(it.p) + '個金幣');
  const errandPool = SHOP.filter(it => it.p <= 4);
  for (const a of errandPool) {
    add('幫我買' + a.n); add('要買' + a.n + '喔');
    for (const b of errandPool) if (a !== b) { add('幫我買' + a.n + '和' + b.n); add('要買' + a.n + '和' + b.n + '喔'); }
  }
  for (let m = 1; m <= 10; m++) add('一共' + N(m) + '個金幣');
  ['錢不夠喔', '先結帳喔'].forEach(add);
  for (let m = 1; m <= 10; m++) add('你有' + N(m) + '個金幣，想買什麼呢？');
  ['先選要買的東西', '謝謝光臨！'].forEach(add);
  // 存錢豬
  ['星星不夠了，去玩遊戲賺星星吧', '換到一張貼紙', '存滿了！得到超級大獎！'].forEach(add);
  // 餵露比吃魚（任務 05）
  for (let n = 1; n <= 10; n++) add('露比想吃' + N(n) + '條魚');
  for (let n = 1; n <= 10; n++) add('還要再' + N(n) + '條');
  for (let n = 1; n <= 10; n++) add('太多了，拿回去' + N(n) + '條');
  add('好好吃！謝謝你！');
  // THINGS 會自動包含救援車輛（任務 15）
  // 露比的家（任務 10）
  ['買到了！', '星星不夠，再去玩遊戲吧', '把家具拖進房間', '去商店買家具吧'].forEach(add);
  // 扭蛋機＋貼紙簿
  ['轉轉看！', '哇！新的貼紙！', '閃亮亮的貼紙！', '又一張！', '這一頁集滿了！', '貼紙簿全部集滿了！', '金色的貼紙！', '彩虹貼紙！好厲害！'].forEach(add);
  // 救援大隊：選車＋三個小遊戲
  ['房子失火了！快噴水！', '又燒起來了！快噴水！', '火都滅了！謝謝消防車！',
   '不痛不痛了！謝謝救護車！', '小狗迷路了，帶牠回家吧！', '回到家了！謝謝警車！', '骨頭！'].forEach(add);
  for (let n = 1; n <= 9; n++) add('還有' + N(n) + '個');
  for (const id of ['rabbit','bear','dog','cat','panda','pig','monkey','lion','chick']) add(THINGS.find(t => t.id === id).n + '受傷了，幫牠貼OK繃');
  // 找找看（任務 28）
  for (let n = 2; n <= 6; n++) add('找出' + N(n) + '隻小貓');
  ['找到了！', '全部找到了！'].forEach(add);
  // 遊戲目錄的開場句、每款遊戲自己列出的句子（GAMES.<id>.lines）
  const g = {GAMES: {}};
  vm.createContext(g);
  vm.runInContext(readFileSync(new URL('../../js/data.js', import.meta.url), 'utf8') + readFileSync(new URL('../../js/catalog.js', import.meta.url), 'utf8') + ';this.CATALOG=CATALOG', g);
  g.CATALOG.forEach(x => x.say && add(x.say));
  const dir = new URL('../../js/games/', import.meta.url);
  for (const file of readdirSync(dir).filter(x => x.endsWith('.js'))) vm.runInContext(readFileSync(new URL(file, dir), 'utf8'), g);
  Object.values(g.GAMES).forEach(fn => (fn.lines || []).forEach(add));
  return [...L];
}

// 破音字修正：只改送去合成的文字，遊戲裡顯示/比對用的字不變
// 每一條都用聲音比對確認過（念出來的音高跟同音字比）。換的字要只有一種念法。
export const PRONOUNCE = [
  ['露比', '路比'],
  ['把螺絲轉下來', '把螺絲竱下來'], // 台灣口語念 ㄓㄨㄢˇ，原本念成 ㄓㄨㄢˋ（像「賺」）
  ['量一量', '良一良'],             // 量體溫念 ㄌㄧㄤˊ，原本念成 ㄌㄧㄤˋ
  ['吃好吃的', '吃郝吃的'],         // 好吃 ㄏㄠˇ，原本念成 ㄏㄠˋ（喜好）
  ['哇！', '襪！'],                 // 開心的「哇！」念 ㄨㄚˋ（家長聽過：「挖」「娃」都怪）
];

// 拉長音：開頭是這些字的台詞，第一個字放慢（數字是 ffmpeg atempo，0.5＝拉長一倍）。TTS 不認「～」，只能事後拉
export const STRETCH = [
  ['哇！', 0.5],                    // 「襪～！」
];
