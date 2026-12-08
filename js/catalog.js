// 遊戲目錄：首頁大廳、派對模式、背景、開場語音都從這裡來。新增遊戲＝在這裡加一行＋js/games/<id>.js＋css/games/<id>.css
// cat：分類；icon：圖；k：圖放大幾倍（扁長的圖才不會小小一條）；c：方塊底色；say：進遊戲念的一句話；every：每一關都念；bg：指定背景（不寫就用分類的背景）
const CATS=[
  {id:'relax',n:'療癒',icon:'tab_relax',c:'#FFB3CF'},
  {id:'brain',n:'動腦',icon:'tab_brain',c:'#A8E6B8'},
  {id:'number',n:'數數',icon:'tab_number',c:'#FFE08A'},
  {id:'action',n:'冒險',icon:'tab_action',c:'#9FD8FF'}
];
const CATALOG=[
  // 療癒：沒有輸贏、摸了就有反應
  {id:'pour',n:'倒果汁',cat:'relax',icon:'icon_pour',c:'#FFC2D9',say:'把一樣的果汁倒在一起'},
  {id:'screw',n:'轉螺絲',cat:'relax',icon:'icon_screw',c:'#FFD9A8',say:'把螺絲轉下來'},
  {id:'merge',n:'動物泡泡',cat:'relax',icon:'icon_merge',c:'#FFE59A',say:'一樣的動物碰在一起會變大喔'},
  {id:'mergeboard',n:'合合屋',cat:'relax',icon:'icon_mergeboard',k:1.32,c:'#C9EFC0',say:'把一樣的合在一起'},
  {id:'shelf',n:'收玩具',cat:'relax',icon:'icon_shelf',k:1.12,c:'#D7C4FF',say:'三個一樣的放在一起'},
  {id:'pop',n:'糖果爆爆',cat:'relax',icon:'icon_pop',c:'#FFB8C6',say:'點一樣的糖果'},
  {id:'link',n:'泡泡連線',cat:'relax',icon:'icon_link',c:'#B5E3FF',say:'把一樣顏色的連起來'},
  // 動腦
  {id:'jam',n:'積木回家',cat:'brain',icon:'icon_jam',c:'#FFC0B5',say:'把積木推到一樣顏色的門'},
  {id:'blocks',n:'方塊拼拼',cat:'brain',icon:'icon_blocks',c:'#B8E0FF',say:'把方塊放滿一整排'},
  {id:'hex',n:'疊疊六角',cat:'brain',icon:'icon_hex',c:'#E0CCFF',say:'一樣顏色的疊在一起'},
  {id:'slide',n:'動物滑滑',cat:'brain',icon:'icon_slide',k:1.36,c:'#FFE0A8',say:'左右滑動，把一排排滿'},
  {id:'tiles',n:'翻牌配對',cat:'brain',icon:'icon_tiles',c:'#C8F0E0',say:'找出兩張一樣的牌'},
  {id:'sleepy',n:'小貓找床',cat:'brain',icon:'icon_sleepy',c:'#D5D0FF',say:'小貓睡在哪一張床呢？'},
  {id:'odd',n:'誰不一樣',cat:'brain',icon:'icon_odd',c:'#FFF0A8',say:'找出不一樣的那一個',every:1},
  {id:'shadow',n:'找影子',cat:'brain',icon:'elephant',c:'#FFD35C',say:'幫它們找到影子'},
  {id:'memory',n:'翻翻樂',cat:'brain',icon:'cards',c:'#FF9EC0',say:'找出一樣的兩張'},
  {id:'color',n:'顏色分類',cat:'brain',icon:'palette',c:'#9FD8FF',say:'把球放進一樣顏色的籃子'},
  {id:'pattern',n:'規律接龍',cat:'brain',icon:'repeat',c:'#C9B5FF',say:'下一個是什麼呢？',every:1},
  {id:'puzzle',n:'拼圖',cat:'brain',icon:'puzzle',c:'#B5E3FF',say:'把拼圖拼起來'},
  // 數數
  {id:'numball',n:'數字泡泡',cat:'number',icon:'icon_numball',c:'#BFE8FF',say:'一樣的數字碰在一起'},
  {id:'nummerge',n:'數字合合',cat:'number',icon:'icon_nummerge',c:'#FFD0B5',say:'把一樣的數字合起來'},
  {id:'cards',n:'數字接龍',cat:'number',icon:'icon_cards',c:'#CDEBC0',say:'找前一個或後一個數字'},
  {id:'feed',n:'餵露比',cat:'number',icon:'fish',k:1.12,c:'#FFB3CF',say:''},
  {id:'shop',n:'小小商店',cat:'number',icon:'store',c:'#FFB77A',say:''},
  {id:'size',n:'大小排排站',cat:'number',icon:'ruler',k:1.12,c:'#A8E6B8',say:'從小排到大',every:1},
  // 冒險
  {id:'rocket',n:'太空露比',cat:'action',icon:'icon_rocket',c:'#B9B5FF',say:'拖著露比去撿星星',bg:'space'},
  {id:'hole',n:'魔法洞洞',cat:'action',icon:'icon_hole',c:'#E3C2FF',say:'拖著洞洞把東西吃掉'},
  {id:'tower',n:'疊蛋糕',cat:'action',icon:'icon_tower',c:'#FFC9DC',say:'點一下，把蛋糕疊高高'},
  {id:'candle',n:'插蠟燭',cat:'action',icon:'icon_candle',c:'#FFE2B0',say:'點一下，把蠟燭插到蛋糕上'},
  {id:'garden',n:'拍拍軟糖怪',cat:'action',icon:'icon_garden',c:'#C4F0B5',say:'拍拍軟糖怪，變成花'},
  {id:'sea',n:'海底尋寶',cat:'action',icon:'icon_sea',c:'#A5E6EA',say:'點一點，找出躲起來的小魚',bg:'sea'},
  {id:'fire',n:'消防車滅火',cat:'action',icon:'fire_truck',k:1.12,c:'#FFB3A7',say:''},
  {id:'bandage',n:'救護車OK繃',cat:'action',icon:'ambulance',k:1.12,c:'#FFD6E7',say:''},
  {id:'maze',n:'警車走迷宮',cat:'action',icon:'police_car',k:1.14,c:'#B5E3FF',say:''},
  {id:'hide',n:'找找看',cat:'action',icon:'kitten_peek_head_orange',k:1.15,c:'#D7C4FF',say:''}
];
// 第幾關（round 0–4）在這個難度是 L 多少。2026-12-09 整體往上推兩階：普通 4–8、挑戰 6–10、超級挑戰 8–12
function gameLevel(round,diff){return round+diff*2+2}
const gameInfo=id=>CATALOG.find(g=>g.id===id);
