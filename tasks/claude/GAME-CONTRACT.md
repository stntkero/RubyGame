# 遊戲規格書（每款遊戲的作者與審查者都要遵守）

玩家是 **3 歲、不識字** 的小孩，用手機直向單手玩。喜歡貓咪、粉紅色、救援車。目標品質：像一款上架的療癒小遊戲合集，每次碰到畫面都有「好摸」的回饋，**不用懂規則也能玩、不會輸、不會卡死**。

題材、關卡、美術、名稱都是我們自己的原創，只取「玩法類型」。不可模仿任何現有遊戲的畫面、角色、關卡或名稱。

## 專案環境
- 純靜態網站：傳統 `<script defer>` 全域變數，沒有模組、沒有打包、沒有外部套件。程式風格看 `js/games/maze.js`、`js/games/fire.js`（緊湊、繁中註解）。
- 共用：`js/core.js`（`div shuffle pick store say tone sfx buzz makeDraggable hitTarget idleHint pointTarget wrong sizeFor`）、`js/fx.js`（`FX.*`、`noise`、擴充的 `sfx.*`）、`js/assets.js`（`art(id,cls)`）、`js/data.js`（`THINGS COLORS SHOP NUMS`）、`js/catalog.js`。**動手前先讀 core.js、fx.js。**
- 你只能改自己遊戲的檔案：`js/games/<id>.js`、`css/games/<id>.css`、`scripts/games/<id>-test.mjs`（merge/numball 另有 `js/games/merge-core.js`）。**不要改** index.html、sw.js、core.js、fx.js、main.js、lobby.*、style.css、catalog.js、assets.js；真的需要共用檔改動，寫在回報的 `sharedRequests`，不要自己改。不要 git commit、不要動別人的檔案、不要開 git branch/worktree。
- 同時還有別的代理在同一個資料夾改別的遊戲，這是正常的。

## 遊戲介面
```js
GAMES.id = function(stage,L,done){ ...; stage.append(root); idleHint(getPair); return relayout; };
GAMES.id.lines=['會念出來的句子', ...];   // 除了 NUMS/顏色/物品名/PRAISE 以外，你會 say() 的所有句子（有變數的要全部列舉）
```
- `L = round + 難度*2`：普通 2,3,4,5,6…、挑戰 4,5,6…、超級挑戰 6,7,8…，會一直加；難度曲線到 L≈12 封頂。`diff`（1/2/3）也可以用。**L=2 要 3 歲小孩第一次就會**；L 越大不可以變簡單。把關卡表寫成純函式（如 `pourLevel(L)`），測試才測得到。
- 完成一關呼叫一次 `done()`（只呼叫一次）。呼叫前先放 0.6～1.2 秒的收尾動畫（例如全部跳一下、噴星星），`done()` 之後外面會放歡呼。
- 一關長度：普通 15～45 秒、超級挑戰最多 90 秒。
- 回傳 `relayout()`：視窗大小改變時重算；一開始也會被呼叫一次。遊戲根元素加 `g-<id>` class，CSS 全部用它當前綴；動畫名稱也加前綴。
- 計時全部用 `FX.after / FX.loop / FX.tween`（離開遊戲自動停）。自己用 setTimeout 一定要檢查 `gen` 沒變。**離開遊戲後不可以再出聲、改畫面、丟錯誤**。掛在 document/window 的監聽要清掉（用 `stage` 內的元素掛監聽就不用清）。
- 輸入用 pointer 事件＋`setPointerCapture`；`pointercancel` 要處理（放回原位）。可玩區域設 `touch-action:none`。多指同時按不可以壞掉。
- 重新開始鈕（右上角）由外面提供，會重新呼叫 GAMES.id 產生新的一關。

## idleHint：同時是「示範」也是「自動試玩」
`idleHint(getPair)`：`getPair()` 必須**隨時**回傳「目前正確的下一步」，直到過關（過關後或動畫進行中回傳 undefined）。回傳：
- `{tap:元素}`：點一下；`{from:元素,to:元素}`：拖；`{path:[元素…],hold?:毫秒}`：沿路拖。元素可以用 `pointTarget(()=>[clientX,clientY])` 代替（畫布遊戲）。
- 需要時機的遊戲：`getPair` 給示範用的位置，另外設 `getPair.auto=()=>（時機對才回傳 {tap}，不然 undefined）` 給自動試玩。
- 自動試玩（`tools/e2e/play.mjs`）只照 `getPair` 用真的觸控玩，**普通／挑戰／超級挑戰都要能玩到過關**，所以提示要保證往過關前進、不會來回繞圈（需要時自己寫解題搜尋）。

## 品質門檻（審查會逐條看）
1. **一看就懂**：不靠文字。第一眼就知道要碰哪裡（可碰的東西有立體感、會微微動；目標有明確造型）。畫面上不放說明文字；數字遊戲的數字可以。
2. **每個動作都有 4 層回饋**：立刻的視覺反應（<50ms）＋音效＋粒子/光圈（`FX.burst/ring`）＋輕震動 `buzz(15~30)`。成功的連續動作音高遞升（`sfx.note(n)`/`sfx.merge(n)`）。
3. **動得漂亮**：移動用補間和彈性（squash & stretch、回彈、拋物線），不要瞬間出現/消失。物件落地有重量感。60fps：動 transform/opacity，畫布遊戲每格不要配置大量物件。
4. **不會輸、不會卡死**：點錯只是輕輕晃＋`sfx.bonk()`（不要一直用 wrong() 的大聲錯誤）。會走進死路的玩法要自動偵測並溫柔救援（例如多給一個空杯、自動洗牌、小貓幫忙），或一步復原。隨便亂點也要有好玩的反應。
5. **好點**：可點目標 ≥ 56px（格子很多時 ≥ 44px），判定範圍比看到的大；拖曳物浮在手指上方（makeDraggable 已處理）。
6. **版面**：320×568、375×667、390×844、768×1024、667×375（橫向）都不可以超出、重疊、被切掉；主要內容填滿畫面 70% 以上，不要小小一團。底部留 16px。畫面上方 80px 是外面的按鈕列，不在你的 stage 裡。
7. **深色模式**：背景會變暗；你的方塊/卡片固定用淺色底（`var(--tile)`、`var(--tile-edge)`，文字用 `#2F3A68`），不要用 `var(--paper)`/`var(--ink)` 當放圖的底。
8. **美術**：一律柔和粉彩、深藍描邊 `#2F3A68`、貼紙風、漸層＋高光＋陰影做出立體感。優先用 `art(id)`（圖還沒畫好會先顯示 emoji，Codex 正在背景畫，畫好自動換上，所以**尺寸要同時適合圖與 emoji**）。容器、瓶子、螺絲、六角等用 CSS／inline SVG 畫到漂亮。
9. **變化**：每關有新的組合（動物、顏色、題材輪替），不要每關長一樣。
10. `prefers-reduced-motion`（全域 `reduceMotion`）時仍可玩。
11. 聲音不要連珠炮：同一時間只念一句；`say()` 只用在鼓勵、數數、物品名，不要每個動作都念。

## 可用圖片 id（都已註冊，沒有圖時是 emoji）
- 動物/物品（已有圖）：THINGS 裡的 28 個（dog cat rabbit bear panda lion frog monkey pig chick unicorn turtle elephant giraffe whale apple banana strawberry watermelon car fire_truck ambulance police_car helicopter rocket balloon star sunflower）；SHOP（candy cookie donut icecream teddy…）；貼紙類（lollipop cupcake cherries blossom butterfly ladybug mushroom bee crown castle soccer ribbon rainbow heart gem…，查 assets.js）；ruby ruby_cheer ruby_comfort ruby_eat ruby_sleep fish bowl bell；happy_heart bone dog_house paw_print
- 陸續畫好：orb_1~orb_11（正圓動物球，由小到大）、candy_red/yellow/blue/green/purple/orange（六種形狀）、goo_green/purple/orange/blue、flower_tulip/daisy/rose、chain_a1~a6 / b1~b6 / c1~c6 / d1~d6（合成鏈）、sea_octopus/crab/seahorse/starfish/dolphin/jelly/clam/chest/bubble、ruby_rocket space_rock space_rock2 planet_pink planet_blue space_ufo space_gem、sleep_orange/white/gray/black/calico/pink、cat_bed paw_no、slide_1~slide_4（1～4 格寬的長條動物，寬高比 N:1，沒有圖時要用 CSS 畫一個 N 格寬的圓角動物塊＋emoji）
- 看圖：`assets/game/**`（webp）可以用 Read 直接看。

## 驗證（交件前一定要做，貼出結果）
1. `node scripts/games/<id>-test.mjs`：純邏輯測試（關卡不變簡單、關卡一定有解、提示走得完、亂數 200+ 次）。寫法參考 `scripts/rescue-test.mjs`（vm 載入）。
2. `node tools/e2e/play.mjs <id> --diff 1,2,3 --rounds 4 --shots <你的暫存資料夾>`：`"ok": true`（errors 空、每關 done、audit 沒有 offscreen/stage-overflow）。再跑 `--size 320x568 --rounds 2`、`--size 667x375 --rounds 1`、`--size 768x1024 --rounds 1`、`--dark --rounds 1`。
3. **用 Read 親眼看截圖**（start/mid 都看），用挑剔的美術總監眼光找問題並改到好：太小、太空、醜、看不懂、沒有立體感、emoji 走位。至少改兩輪。需要抓特定瞬間可以自己寫腳本用 `tools/e2e/harness.mjs`（`launch/playRound/page.tap/drag/shot/eval`），放在暫存資料夾。
4. 亂玩測試：寫一段亂點亂拖 15 秒的腳本（含多指、快速連點、玩到一半 `goHome()` 再進來），`page.errors` 必須是空的，而且之後還能玩到過關。
