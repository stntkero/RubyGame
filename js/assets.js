// Add an img path to replace an emoji. Classic scripts share plain globals.
const ASSETS = {
  dog: { emoji: '🐶', img: 'assets/game/things/dog.webp' },
  cat: { emoji: '🐱', img: 'assets/game/things/cat.webp' },
  rabbit: { emoji: '🐰', img: 'assets/game/things/rabbit.webp' },
  bear: { emoji: '🐻', img: 'assets/game/things/bear.webp' },
  panda: { emoji: '🐼', img: 'assets/game/things/panda.webp' },
  lion: { emoji: '🦁', img: 'assets/game/things/lion.webp' },
  frog: { emoji: '🐸', img: 'assets/game/things/frog.webp' },
  monkey: { emoji: '🐵', img: 'assets/game/things/monkey.webp' },
  pig: { emoji: '🐷', img: 'assets/game/things/pig.webp' },
  chick: { emoji: '🐥', img: 'assets/game/things/chick.webp' },
  unicorn: { emoji: '🦄', img: 'assets/game/things/unicorn.webp' },
  turtle: { emoji: '🐢', img: 'assets/game/things/turtle.webp' },
  elephant: { emoji: '🐘', img: 'assets/game/things/elephant.webp' },
  giraffe: { emoji: '🦒', img: 'assets/game/things/giraffe.webp' },
  whale: { emoji: '🐳', img: 'assets/game/things/whale.webp' },
  apple: { emoji: '🍎', img: 'assets/game/things/apple.webp' },
  banana: { emoji: '🍌', img: 'assets/game/things/banana.webp' },
  strawberry: { emoji: '🍓', img: 'assets/game/things/strawberry.webp' },
  watermelon: { emoji: '🍉', img: 'assets/game/things/watermelon.webp' },
  car: { emoji: '🚗', img: 'assets/game/things/car.webp' },
  fire_truck: { emoji: '🚒', img: 'assets/game/things/fire_truck.webp' },
  ambulance: { emoji: '🚑', img: 'assets/game/things/ambulance.webp' },
  police_car: { emoji: '🚓', img: 'assets/game/things/police_car.webp' },
  helicopter: { emoji: '🚁', img: 'assets/game/things/helicopter.webp' },
  // Rescue illustrations are pending; artFallback keeps the game playable.
  fire_house: { emoji: '🔥', img: 'assets/game/rescue/fire_house.webp' },
  fire_tree: { emoji: '🌳', img: 'assets/game/rescue/fire_tree.webp' },
  hurt_bunny: { emoji: '🐰', img: 'assets/game/rescue/hurt_bunny.webp' },
  sick_bear: { emoji: '🐻', img: 'assets/game/rescue/sick_bear.webp' },
  lost_puppy: { emoji: '🐶', img: 'assets/game/rescue/lost_puppy.webp' },
  lost_duckling: { emoji: '🐥', img: 'assets/game/rescue/lost_duckling.webp' },
  cat_on_cliff: { emoji: '🐱', img: 'assets/game/rescue/cat_on_cliff.webp' },
  sheep_on_island: { emoji: '🐑', img: 'assets/game/rescue/sheep_on_island.webp' },
  done_happy: { emoji: '👍', img: 'assets/game/rescue/done_happy.webp' },
  rocket: { emoji: '🚀', img: 'assets/game/things/rocket.webp' },
  balloon: { emoji: '🎈', img: 'assets/game/things/balloon.webp' },
  star: { emoji: '⭐', img: 'assets/game/things/star.webp' },
  sunflower: { emoji: '🌻', img: 'assets/game/things/sunflower.webp' },
  candy: { emoji: '🍬', img: 'assets/game/ui/candy.webp' },
  cookie: { emoji: '🍪', img: 'assets/game/ui/cookie.webp' },
  donut: { emoji: '🍩', img: 'assets/game/ui/donut.webp' },
  icecream: { emoji: '🍦', img: 'assets/game/ui/icecream.webp' },
  teddy: { emoji: '🧸', img: 'assets/game/ui/teddy.webp' },
  party: { emoji: '🎉', img: 'assets/game/stickers/party.webp' },
  glowingstar: { emoji: '🌟', img: 'assets/game/stickers/glowingstar.webp' },
  partyface: { emoji: '🥳' },
  rainbow: { emoji: '🌈', img: 'assets/game/stickers/rainbow.webp' },
  clap: { emoji: '👏', img: 'assets/game/stickers/clap.webp' },
  heart: { emoji: '💖', img: 'assets/game/stickers/heart.webp' },
  lollipop: { emoji: '🍭', img: 'assets/game/stickers/lollipop.webp' },
  blossom: { emoji: '🌸', img: 'assets/game/stickers/blossom.webp' },
  ladybug: { emoji: '🐞', img: 'assets/game/stickers/ladybug.webp' },
  butterfly: { emoji: '🦋', img: 'assets/game/stickers/butterfly.webp' },
  clover: { emoji: '🍀', img: 'assets/game/stickers/clover.webp' },
  ribbon: { emoji: '🎀', img: 'assets/game/stickers/ribbon.webp' },
  cupcake: { emoji: '🧁', img: 'assets/game/stickers/cupcake.webp' },
  hatchingchick: { emoji: '🐣', img: 'assets/game/stickers/hatchingchick.webp' },
  daisy: { emoji: '🌼', img: 'assets/game/stickers/daisy.webp' },
  cherries: { emoji: '🍒', img: 'assets/game/stickers/cherries.webp' },
  soccer: { emoji: '⚽', img: 'assets/game/stickers/soccer.webp' },
  music: { emoji: '🎵', img: 'assets/game/ui/music.webp' },
  music_off: { emoji: '🔕', img: 'assets/game/ui/music_off.webp' },
  fish: { emoji: '🐟', img: 'assets/game/feed/fish.webp' },
  mushroom: { emoji: '🍄', img: 'assets/game/stickers/mushroom.webp' },
  bee: { emoji: '🐝', img: 'assets/game/stickers/bee.webp' },
  crown: { emoji: '👑', img: 'assets/game/stickers/crown.webp' },
  castle: { emoji: '🏰', img: 'assets/game/stickers/castle.webp' },
  carousel: { emoji: '🎠', img: 'assets/game/stickers/carousel.webp' },
  fairy: { emoji: '🧚', img: 'assets/game/stickers/fairy.webp' },
  dragon: { emoji: '🐉', img: 'assets/game/stickers/dragon.webp' },
  diamond: { emoji: '💎', img: 'assets/game/stickers/diamond.webp' },
  ferriswheel: { emoji: '🎡', img: 'assets/game/stickers/ferriswheel.webp' },
  peacock: { emoji: '🦚', img: 'assets/game/stickers/peacock.webp' },
  hint_paw: { emoji: '??', img: 'assets/game/ui/hint_paw.webp' }, // Future image: assets/game/ui/hint_paw.webp
  home: { emoji: '🏠', img: 'assets/game/ui/home.webp' },
  soundon: { emoji: '🔊', img: 'assets/game/ui/soundon.webp' },
  soundoff: { emoji: '🔇', img: 'assets/game/ui/soundoff.webp' },
  cards: { emoji: '🃏', img: 'assets/game/ui/cards.webp' },
  puzzle: { emoji: '🧩', img: 'assets/game/ui/puzzle.webp' },
  palette: { emoji: '🎨', img: 'assets/game/ui/palette.webp' },
  store: { emoji: '🏪', img: 'assets/game/ui/store.webp' },
  repeat: { emoji: '🔁', img: 'assets/game/ui/repeat.webp' },
  ruler: { emoji: '📏', img: 'assets/game/ui/ruler.webp' },
  cart: { emoji: '🛒', img: 'assets/game/ui/cart.webp' },
  purse: { emoji: '👛', img: 'assets/game/ui/purse.webp' },
  shoppingbag: { emoji: '🛍️', img: 'assets/game/ui/shoppingbag.webp' },
  trophy: { emoji: '🏆', img: 'assets/game/ui/trophy.webp' },
  arrow: { emoji: '➜', img: 'assets/game/ui/arrow.webp' },
  basket: { emoji: '🧺', img: 'assets/game/hide/basket.webp' },
  coin: { emoji: '🪙', img: 'assets/game/ui/coin.webp' },
  ruby: { emoji: '🐱', img: 'assets/game/ruby/ruby-main.webp' },
  ruby_cheer: { emoji: '🐱', img: 'assets/game/ruby/ruby-cheer.webp' },
  ruby_comfort: { emoji: '🐱', img: 'assets/game/ruby/ruby-comfort.webp' },
  ruby_eat: { emoji: '🐱', img: 'assets/game/ruby/ruby-eat.webp' },
  ruby_sleep: { emoji: '🐱', img: 'assets/game/ruby/ruby-sleep.webp' },
  walk_1: { emoji: '🐱', img: 'assets/game/ruby/walk-1.webp' }, walk_2: { emoji: '🐱', img: 'assets/game/ruby/walk-2.webp' }, walk_3: { emoji: '🐱', img: 'assets/game/ruby/walk-3.webp' }, walk_4: { emoji: '🐱', img: 'assets/game/ruby/walk-4.webp' },
  bowl: { emoji: '🥣', img: 'assets/game/feed/bowl.webp' },
  bell: { emoji: '🔔', img: 'assets/game/feed/bell.webp' },
  ruby_house: { emoji: '🏡', img: 'assets/game/ui/ruby_house.webp' }, wardrobe: { emoji: '👗' }, room_tab: { emoji: '🛋️' }, sticker_album: { emoji: '📒' },
  flower_crown: { emoji: '🌸', img: 'assets/game/wear/flower_crown.webp' }, party_hat: { emoji: '🥳', img: 'assets/game/wear/party_hat.webp' }, royal_crown: { emoji: '👑', img: 'assets/game/wear/royal_crown.webp' },
  pink_bow: { emoji: '🎀', img: 'assets/game/wear/pink_bow.webp' }, star_clip: { emoji: '🌟', img: 'assets/game/wear/star_clip.webp' }, cape: { emoji: '🦸', img: 'assets/game/wear/cape.webp' }, glasses: { emoji: '👓', img: 'assets/game/wear/glasses.webp' }, scarf: { emoji: '🧣', img: 'assets/game/wear/scarf.webp' },
  room_bed: { emoji: '🛏️', img: 'assets/game/room/room_bed.webp' }, room_rug: { emoji: '🟠', img: 'assets/game/room/room_rug.webp' }, room_lamp: { emoji: '💡', img: 'assets/game/room/room_lamp.webp' }, room_plant: { emoji: '🪴', img: 'assets/game/room/room_plant.webp' },
  room_ball: { emoji: '🏀', img: 'assets/game/room/room_ball.webp' }, scratching_post: { emoji: '🪵', img: 'assets/game/room/scratching_post.webp' }, bookshelf: { emoji: '📚', img: 'assets/game/room/bookshelf.webp' }, curtains: { emoji: '🪟', img: 'assets/game/room/curtains.webp' },
  fish_tank: { emoji: '🐠', img: 'assets/game/room/fish_tank.webp' }, star_mobile: { emoji: '💫', img: 'assets/game/room/star_mobile.webp' }, close: { emoji: '❌' }, store_tray: { emoji: '📦' },
  // Future hide artwork uses the standard emoji fallback.
  bush: { emoji: '🌳', img: 'assets/game/hide/bush.webp' },
  flower_pot: { emoji: '🌷', img: 'assets/game/hide/flower_pot.webp' },
  box: { emoji: '📦', img: 'assets/game/hide/box.webp' },
  tree_trunk: { emoji: '🪵', img: 'assets/game/hide/tree_trunk.webp' },
  curtain: { emoji: '🪟', img: 'assets/game/hide/curtain.webp' },
  slide: { emoji: '🛝', img: 'assets/game/hide/slide.webp' },
  sofa: { emoji: '🛋️', img: 'assets/game/hide/sofa.webp' },
  barrel: { emoji: '🛢️', img: 'assets/game/hide/barrel.webp' },
  umbrella: { emoji: '⛱️', img: 'assets/game/hide/umbrella.webp' },
  kitten_peek_head_white: { emoji: '🐱', img: 'assets/game/hide/kitten_peek_head_white.webp' },
  kitten_peek_head_gray: { emoji: '🐱', img: 'assets/game/hide/kitten_peek_head_gray.webp' },
  kitten_peek_head_black: { emoji: '🐱', img: 'assets/game/hide/kitten_peek_head_black.webp' },
  kitten_peek_head_calico: { emoji: '🐱', img: 'assets/game/hide/kitten_peek_head_calico.webp' },
  kitten_peek_head_orange: { emoji: '🐱', img: 'assets/game/hide/kitten_peek_head_orange.webp' },
  kitten_tail_gray: { emoji: '🐱', img: 'assets/game/hide/kitten_tail_gray.webp' },
  kitten_tail_black: { emoji: '🐱', img: 'assets/game/hide/kitten_tail_black.webp' },
  kitten_tail_orange: { emoji: '🐱', img: 'assets/game/hide/kitten_tail_orange.webp' },
  kitten_full_white: { emoji: '🐱', img: 'assets/game/hide/kitten_full_white.webp' },
  kitten_full_gray: { emoji: '🐱', img: 'assets/game/hide/kitten_full_gray.webp' },
  kitten_full_black: { emoji: '🐱', img: 'assets/game/hide/kitten_full_black.webp' },
  kitten_full_calico: { emoji: '🐱', img: 'assets/game/hide/kitten_full_calico.webp' },
  kitten_full_orange: { emoji: '🐱', img: 'assets/game/hide/kitten_full_orange.webp' },
  // 救援大隊三個小遊戲（Claude 用 SVG 畫的，tools/img/svg/）
  flame: { emoji: '🔥', img: 'assets/game/mini/flame.webp' }, smoke_puff: { emoji: '☁️', img: 'assets/game/mini/smoke_puff.webp' }, water_splash: { emoji: '💦', img: 'assets/game/mini/water_splash.webp' }, booboo: { emoji: '🩹', img: 'assets/game/mini/booboo.webp' }, bandage: { emoji: '🩹', img: 'assets/game/mini/bandage.webp' }, happy_heart: { emoji: '💖', img: 'assets/game/mini/happy_heart.webp' }, paw_print: { emoji: '🐾', img: 'assets/game/mini/paw_print.webp' }, bone: { emoji: '🦴', img: 'assets/game/mini/bone.webp' }, dog_house: { emoji: '🛖', img: 'assets/game/mini/dog_house.webp' }, maze_bush: { emoji: '🌳', img: 'assets/game/mini/maze_bush.webp' },
  // 救護車貼 OK 繃：受傷的小病人（Codex 畫，哭哭／笑笑兩張）＋醫藥箱（Claude 畫）
  first_aid_kit: { emoji: '🧰', img: 'assets/game/mini/first_aid_kit.webp' },
  patient_rabbit: { emoji: '🐰', img: 'assets/game/mini/patient_rabbit.webp' }, patient_rabbit_happy: { emoji: '🐰', img: 'assets/game/mini/patient_rabbit_happy.webp' }, patient_bear: { emoji: '🐻', img: 'assets/game/mini/patient_bear.webp' }, patient_bear_happy: { emoji: '🐻', img: 'assets/game/mini/patient_bear_happy.webp' }, patient_cat: { emoji: '🐱', img: 'assets/game/mini/patient_cat.webp' }, patient_cat_happy: { emoji: '🐱', img: 'assets/game/mini/patient_cat_happy.webp' }, patient_dog: { emoji: '🐶', img: 'assets/game/mini/patient_dog.webp' }, patient_dog_happy: { emoji: '🐶', img: 'assets/game/mini/patient_dog_happy.webp' }, patient_panda: { emoji: '🐼', img: 'assets/game/mini/patient_panda.webp' }, patient_panda_happy: { emoji: '🐼', img: 'assets/game/mini/patient_panda_happy.webp' },
  // 派對樂園（任務 31～35）：圖畫好後跑 tools/img 的 build、register 會自動補上 img
  icon_pour: { emoji: '🥤', img: 'assets/game/icons/icon_pour.webp' }, icon_screw: { emoji: '🔩', img: 'assets/game/icons/icon_screw.webp' }, icon_merge: { emoji: '🐥', img: 'assets/game/icons/icon_merge.webp' }, icon_numball: { emoji: '🔢', img: 'assets/game/icons/icon_numball.webp' },
  icon_mergeboard: { emoji: '🥚', img: 'assets/game/icons/icon_mergeboard.webp' }, icon_nummerge: { emoji: '➕', img: 'assets/game/icons/icon_nummerge.webp' }, icon_shelf: { emoji: '🧸', img: 'assets/game/icons/icon_shelf.webp' }, icon_blocks: { emoji: '🧱', img: 'assets/game/icons/icon_blocks.webp' },
  icon_tower: { emoji: '🎂', img: 'assets/game/icons/icon_tower.webp' }, icon_link: { emoji: '🔗', img: 'assets/game/icons/icon_link.webp' }, icon_candle: { emoji: '🕯️', img: 'assets/game/icons/icon_candle.webp' }, icon_hole: { emoji: '🌀', img: 'assets/game/icons/icon_hole.webp' },
  icon_cards: { emoji: '🃏', img: 'assets/game/icons/icon_cards.webp' }, icon_sleepy: { emoji: '😴', img: 'assets/game/icons/icon_sleepy.webp' }, icon_jam: { emoji: '🚪', img: 'assets/game/icons/icon_jam.webp' }, icon_rocket: { emoji: '🚀', img: 'assets/game/icons/icon_rocket.webp' },
  icon_slide: { emoji: '🐕', img: 'assets/game/icons/icon_slide.webp' }, icon_hex: { emoji: '⬡', img: 'assets/game/icons/icon_hex.webp' }, icon_sea: { emoji: '🔍', img: 'assets/game/icons/icon_sea.webp' }, icon_garden: { emoji: '👾', img: 'assets/game/icons/icon_garden.webp' },
  icon_pop: { emoji: '🍬', img: 'assets/game/icons/icon_pop.webp' }, icon_tiles: { emoji: '🀄', img: 'assets/game/icons/icon_tiles.webp' }, icon_odd: { emoji: '🔎', img: 'assets/game/icons/icon_odd.webp' }, tab_all: { emoji: '🌈', img: 'assets/game/icons/tab_all.webp' },
  tab_relax: { emoji: '🫧', img: 'assets/game/icons/tab_relax.webp' }, tab_brain: { emoji: '🧩', img: 'assets/game/icons/tab_brain.webp' }, tab_number: { emoji: '🧮', img: 'assets/game/icons/tab_number.webp' }, tab_action: { emoji: '🦸', img: 'assets/game/icons/tab_action.webp' },
  party_gift: { emoji: '🎁', img: 'assets/game/icons/party_gift.webp' }, refresh: { emoji: '🔄', img: 'assets/game/icons/refresh.webp' }, orb_1: { emoji: '🐞', img: 'assets/game/party/orb_1.webp' }, orb_2: { emoji: '🐥', img: 'assets/game/party/orb_2.webp' },
  orb_3: { emoji: '🐸', img: 'assets/game/party/orb_3.webp' }, orb_4: { emoji: '🐭', img: 'assets/game/party/orb_4.webp' }, orb_5: { emoji: '🐰', img: 'assets/game/party/orb_5.webp' }, orb_6: { emoji: '🐱', img: 'assets/game/party/orb_6.webp' },
  orb_7: { emoji: '🐦', img: 'assets/game/party/orb_7.webp' }, orb_8: { emoji: '🐷', img: 'assets/game/party/orb_8.webp' }, orb_9: { emoji: '🐼', img: 'assets/game/party/orb_9.webp' }, orb_10: { emoji: '🦁', img: 'assets/game/party/orb_10.webp' },
  orb_11: { emoji: '🐱', img: 'assets/game/party/orb_11.webp' }, candy_red: { emoji: '🍭', img: 'assets/game/party/candy_red.webp' }, candy_yellow: { emoji: '⭐', img: 'assets/game/party/candy_yellow.webp' }, candy_blue: { emoji: '💧', img: 'assets/game/party/candy_blue.webp' },
  candy_green: { emoji: '🍀', img: 'assets/game/party/candy_green.webp' }, candy_purple: { emoji: '💜', img: 'assets/game/party/candy_purple.webp' }, candy_orange: { emoji: '🍬', img: 'assets/game/party/candy_orange.webp' }, goo_green: { emoji: '👾', img: 'assets/game/party/goo_green.webp' },
  goo_purple: { emoji: '👾', img: 'assets/game/party/goo_purple.webp' }, goo_orange: { emoji: '👾', img: 'assets/game/party/goo_orange.webp' }, goo_blue: { emoji: '👾', img: 'assets/game/party/goo_blue.webp' }, flower_tulip: { emoji: '🌷', img: 'assets/game/party/flower_tulip.webp' },
  flower_daisy: { emoji: '🌼', img: 'assets/game/party/flower_daisy.webp' }, flower_rose: { emoji: '🌹', img: 'assets/game/party/flower_rose.webp' }, chain_a1: { emoji: '🌰', img: 'assets/game/party/chain_a1.webp' }, chain_a2: { emoji: '🌱', img: 'assets/game/party/chain_a2.webp' },
  chain_a3: { emoji: '🌿', img: 'assets/game/party/chain_a3.webp' }, chain_a4: { emoji: '🌸', img: 'assets/game/party/chain_a4.webp' }, chain_a5: { emoji: '💐', img: 'assets/game/party/chain_a5.webp' }, chain_a6: { emoji: '🌺', img: 'assets/game/party/chain_a6.webp' },
  chain_b1: { emoji: '🥚', img: 'assets/game/party/chain_b1.webp' }, chain_b2: { emoji: '🐣', img: 'assets/game/party/chain_b2.webp' }, chain_b3: { emoji: '🐥', img: 'assets/game/party/chain_b3.webp' }, chain_b4: { emoji: '🐤', img: 'assets/game/party/chain_b4.webp' },
  chain_b5: { emoji: '🐔', img: 'assets/game/party/chain_b5.webp' }, chain_b6: { emoji: '🏠', img: 'assets/game/party/chain_b6.webp' }, chain_c1: { emoji: '🫓', img: 'assets/game/party/chain_c1.webp' }, chain_c2: { emoji: '🍪', img: 'assets/game/party/chain_c2.webp' },
  chain_c3: { emoji: '🧁', img: 'assets/game/party/chain_c3.webp' }, chain_c4: { emoji: '🍰', img: 'assets/game/party/chain_c4.webp' }, chain_c5: { emoji: '🎂', img: 'assets/game/party/chain_c5.webp' }, chain_c6: { emoji: '🏰', img: 'assets/game/party/chain_c6.webp' },
  chain_d1: { emoji: '🧶', img: 'assets/game/party/chain_d1.webp' }, chain_d2: { emoji: '🧤', img: 'assets/game/party/chain_d2.webp' }, chain_d3: { emoji: '🧣', img: 'assets/game/party/chain_d3.webp' }, chain_d4: { emoji: '👚', img: 'assets/game/party/chain_d4.webp' },
  chain_d5: { emoji: '🧸', img: 'assets/game/party/chain_d5.webp' }, chain_d6: { emoji: '🧺', img: 'assets/game/party/chain_d6.webp' }, sea_octopus: { emoji: '🐙', img: 'assets/game/party/sea_octopus.webp' }, sea_crab: { emoji: '🦀', img: 'assets/game/party/sea_crab.webp' },
  sea_seahorse: { emoji: '🐠', img: 'assets/game/party/sea_seahorse.webp' }, sea_starfish: { emoji: '⭐', img: 'assets/game/party/sea_starfish.webp' }, sea_dolphin: { emoji: '🐬', img: 'assets/game/party/sea_dolphin.webp' }, sea_jelly: { emoji: '🪼', img: 'assets/game/party/sea_jelly.webp' },
  sea_clam: { emoji: '🐚', img: 'assets/game/party/sea_clam.webp' }, sea_chest: { emoji: '🧰', img: 'assets/game/party/sea_chest.webp' }, sea_bubble: { emoji: '🫧', img: 'assets/game/party/sea_bubble.webp' }, ruby_rocket: { emoji: '🚀', img: 'assets/game/party/ruby_rocket.webp' },
  space_rock: { emoji: '🪨', img: 'assets/game/party/space_rock.webp' }, space_rock2: { emoji: '☄️', img: 'assets/game/party/space_rock2.webp' }, planet_pink: { emoji: '🪐', img: 'assets/game/party/planet_pink.webp' }, planet_blue: { emoji: '🌍', img: 'assets/game/party/planet_blue.webp' },
  space_ufo: { emoji: '🛸', img: 'assets/game/party/space_ufo.webp' }, space_gem: { emoji: '💎', img: 'assets/game/party/space_gem.webp' }, sleep_orange: { emoji: '🐱', img: 'assets/game/party/sleep_orange.webp' }, sleep_white: { emoji: '🐱', img: 'assets/game/party/sleep_white.webp' },
  sleep_gray: { emoji: '🐱', img: 'assets/game/party/sleep_gray.webp' }, sleep_black: { emoji: '🐱', img: 'assets/game/party/sleep_black.webp' }, sleep_calico: { emoji: '🐱', img: 'assets/game/party/sleep_calico.webp' }, sleep_pink: { emoji: '🐱', img: 'assets/game/party/sleep_pink.webp' },
  cat_bed: { emoji: '🛏️', img: 'assets/game/party/cat_bed.webp' }, paw_no: { emoji: '🐾', img: 'assets/game/party/paw_no.webp' }, slide_1: { emoji: '🐹', img: 'assets/game/wide/slide_1.webp' }, slide_2: { emoji: '🐱', img: 'assets/game/wide/slide_2.webp' },
  slide_3: { emoji: '🐶', img: 'assets/game/wide/slide_3.webp' }, slide_4: { emoji: '🐊', img: 'assets/game/wide/slide_4.webp' },
  // 扭蛋機和貼紙簿（js/gacha.js）
  stk_cat_wave: { emoji: '🐱', img: 'assets/game/album/stk_cat_wave.webp' },   stk_cat_sleep: { emoji: '😴', img: 'assets/game/album/stk_cat_sleep.webp' },   stk_cat_yarn: { emoji: '🧶', img: 'assets/game/album/stk_cat_yarn.webp' },   stk_cat_box: { emoji: '📦', img: 'assets/game/album/stk_cat_box.webp' },
  stk_cat_fish: { emoji: '🐟', img: 'assets/game/album/stk_cat_fish.webp' },   stk_cat_ballet: { emoji: '🩰', img: 'assets/game/album/stk_cat_ballet.webp' },   stk_cat_bath: { emoji: '🛁', img: 'assets/game/album/stk_cat_bath.webp' },   stk_cat_wand: { emoji: '🪄', img: 'assets/game/album/stk_cat_wand.webp' },
  stk_cake: { emoji: '🍰', img: 'assets/game/album/stk_cake.webp' },   stk_macaron: { emoji: '🍪', img: 'assets/game/album/stk_macaron.webp' },   stk_pudding: { emoji: '🍮', img: 'assets/game/album/stk_pudding.webp' },   stk_donut: { emoji: '🍩', img: 'assets/game/album/stk_donut.webp' },
  stk_icecream: { emoji: '🍨', img: 'assets/game/album/stk_icecream.webp' },   stk_bubbletea: { emoji: '🧋', img: 'assets/game/album/stk_bubbletea.webp' },   stk_pancake: { emoji: '🥞', img: 'assets/game/album/stk_pancake.webp' },   stk_lollipop: { emoji: '🍭', img: 'assets/game/album/stk_lollipop.webp' },
  stk_firetruck: { emoji: '🚒', img: 'assets/game/album/stk_firetruck.webp' },   stk_ambulance: { emoji: '🚑', img: 'assets/game/album/stk_ambulance.webp' },   stk_policecar: { emoji: '🚓', img: 'assets/game/album/stk_policecar.webp' },   stk_helicopter: { emoji: '🚁', img: 'assets/game/album/stk_helicopter.webp' },
  stk_bus: { emoji: '🚌', img: 'assets/game/album/stk_bus.webp' },   stk_digger: { emoji: '🚜', img: 'assets/game/album/stk_digger.webp' },   stk_train: { emoji: '🚂', img: 'assets/game/album/stk_train.webp' },   stk_towtruck: { emoji: '🛻', img: 'assets/game/album/stk_towtruck.webp' },
  stk_whale: { emoji: '🐳', img: 'assets/game/album/stk_whale.webp' },   stk_octopus: { emoji: '🐙', img: 'assets/game/album/stk_octopus.webp' },   stk_turtle: { emoji: '🐢', img: 'assets/game/album/stk_turtle.webp' },   stk_clownfish: { emoji: '🐠', img: 'assets/game/album/stk_clownfish.webp' },
  stk_puffer: { emoji: '🐡', img: 'assets/game/album/stk_puffer.webp' },   stk_seal: { emoji: '🦭', img: 'assets/game/album/stk_seal.webp' },   stk_jelly: { emoji: '🪼', img: 'assets/game/album/stk_jelly.webp' },   stk_crab: { emoji: '🦀', img: 'assets/game/album/stk_crab.webp' },
  stk_rocket: { emoji: '🚀', img: 'assets/game/album/stk_rocket.webp' },   stk_planet: { emoji: '🪐', img: 'assets/game/album/stk_planet.webp' },   stk_moon: { emoji: '🌙', img: 'assets/game/album/stk_moon.webp' },   stk_astro: { emoji: '👩‍🚀', img: 'assets/game/album/stk_astro.webp' },
  stk_ufo: { emoji: '🛸', img: 'assets/game/album/stk_ufo.webp' },   stk_star: { emoji: '🌠', img: 'assets/game/album/stk_star.webp' },   stk_comet: { emoji: '☄️', img: 'assets/game/album/stk_comet.webp' },   stk_telescope: { emoji: '🔭', img: 'assets/game/album/stk_telescope.webp' },
  stk_butterfly: { emoji: '🦋', img: 'assets/game/album/stk_butterfly.webp' },   stk_ladybug: { emoji: '🐞', img: 'assets/game/album/stk_ladybug.webp' },   stk_bee: { emoji: '🐝', img: 'assets/game/album/stk_bee.webp' },   stk_snail: { emoji: '🐌', img: 'assets/game/album/stk_snail.webp' },
  stk_caterpillar: { emoji: '🐛', img: 'assets/game/album/stk_caterpillar.webp' },   stk_rainbow: { emoji: '🌈', img: 'assets/game/album/stk_rainbow.webp' },   stk_sunflower: { emoji: '🌻', img: 'assets/game/album/stk_sunflower.webp' },   stk_mushroom: { emoji: '🍄', img: 'assets/game/album/stk_mushroom.webp' },
  stk_dog_ball: { emoji: '🐶', img: 'assets/game/album/stk_dog_ball.webp' },   stk_dog_bone: { emoji: '🦴', img: 'assets/game/album/stk_dog_bone.webp' },   stk_dog_sleep: { emoji: '💤', img: 'assets/game/album/stk_dog_sleep.webp' },   stk_dog_puddle: { emoji: '💦', img: 'assets/game/album/stk_dog_puddle.webp' },
  stk_dog_frisbee: { emoji: '🥏', img: 'assets/game/album/stk_dog_frisbee.webp' },   stk_dog_house: { emoji: '🏠', img: 'assets/game/album/stk_dog_house.webp' },   stk_dog_balloon: { emoji: '🎈', img: 'assets/game/album/stk_dog_balloon.webp' },   stk_dog_flower: { emoji: '🌼', img: 'assets/game/album/stk_dog_flower.webp' },
  stk_strawberry: { emoji: '🍓', img: 'assets/game/album/stk_strawberry.webp' },   stk_watermelon: { emoji: '🍉', img: 'assets/game/album/stk_watermelon.webp' },   stk_banana: { emoji: '🍌', img: 'assets/game/album/stk_banana.webp' },   stk_grapes: { emoji: '🍇', img: 'assets/game/album/stk_grapes.webp' },
  stk_peach: { emoji: '🍑', img: 'assets/game/album/stk_peach.webp' },   stk_pineapple: { emoji: '🍍', img: 'assets/game/album/stk_pineapple.webp' },   stk_cherry: { emoji: '🍒', img: 'assets/game/album/stk_cherry.webp' },   stk_orange: { emoji: '🍊', img: 'assets/game/album/stk_orange.webp' },
  stk_dino_trex: { emoji: '🦖', img: 'assets/game/album/stk_dino_trex.webp' },   stk_dino_long: { emoji: '🦕', img: 'assets/game/album/stk_dino_long.webp' },   stk_dino_tri: { emoji: '🦏', img: 'assets/game/album/stk_dino_tri.webp' },   stk_dino_steg: { emoji: '🦎', img: 'assets/game/album/stk_dino_steg.webp' },
  stk_dino_ptero: { emoji: '🪽', img: 'assets/game/album/stk_dino_ptero.webp' },   stk_dino_egg: { emoji: '🥚', img: 'assets/game/album/stk_dino_egg.webp' },   stk_dino_ankylo: { emoji: '🐢', img: 'assets/game/album/stk_dino_ankylo.webp' },   stk_volcano: { emoji: '🌋', img: 'assets/game/album/stk_volcano.webp' },
  stk_cow: { emoji: '🐮', img: 'assets/game/album/stk_cow.webp' },   stk_pig: { emoji: '🐷', img: 'assets/game/album/stk_pig.webp' },   stk_sheep: { emoji: '🐑', img: 'assets/game/album/stk_sheep.webp' },   stk_chick: { emoji: '🐥', img: 'assets/game/album/stk_chick.webp' },
  stk_duck: { emoji: '🦆', img: 'assets/game/album/stk_duck.webp' },   stk_pony: { emoji: '🐴', img: 'assets/game/album/stk_pony.webp' },   stk_bunny: { emoji: '🐰', img: 'assets/game/album/stk_bunny.webp' },   stk_tractor: { emoji: '🚜', img: 'assets/game/album/stk_tractor.webp' },
  stk_teddy: { emoji: '🧸', img: 'assets/game/album/stk_teddy.webp' },   stk_blocks: { emoji: '🧱', img: 'assets/game/album/stk_blocks.webp' },   stk_kite: { emoji: '🪁', img: 'assets/game/album/stk_kite.webp' },   stk_drum: { emoji: '🥁', img: 'assets/game/album/stk_drum.webp' },
  stk_top: { emoji: '🌀', img: 'assets/game/album/stk_top.webp' },   stk_beachball: { emoji: '🏐', img: 'assets/game/album/stk_beachball.webp' },   stk_pinwheel: { emoji: '🎐', img: 'assets/game/album/stk_pinwheel.webp' },   stk_xylophone: { emoji: '🎹', img: 'assets/game/album/stk_xylophone.webp' },
  stk_crown: { emoji: '👑', img: 'assets/game/album/stk_crown.webp' },   stk_castle: { emoji: '🏰', img: 'assets/game/album/stk_castle.webp' },   stk_unicorn: { emoji: '🦄', img: 'assets/game/album/stk_unicorn.webp' },   stk_dress: { emoji: '👗', img: 'assets/game/album/stk_dress.webp' },
  stk_mirror: { emoji: '🪞', img: 'assets/game/album/stk_mirror.webp' },   stk_bow: { emoji: '🎀', img: 'assets/game/album/stk_bow.webp' },   stk_gem: { emoji: '💎', img: 'assets/game/album/stk_gem.webp' },   stk_teapot: { emoji: '🫖', img: 'assets/game/album/stk_teapot.webp' },
  gacha_machine: { emoji: '🎰', img: 'assets/game/gacha/gacha_machine.webp' },   gacha_crank: { emoji: '⚙️', img: 'assets/game/gacha/gacha_crank.webp' },   gacha_book: { emoji: '📒', img: 'assets/game/gacha/gacha_book.webp' },   gacha_icon: { emoji: '🎰', img: 'assets/game/gacha/gacha_icon.webp' },
};
// Legacy sticker saves contain emoji strings. Keep their storage format intact.
// Aliases (Ruby shares cat's fallback) keep the original sticker id.
const EMOJI_IDS = Object.entries(ASSETS).reduce((ids,[id,asset])=>{
  if(!ids[asset.emoji])ids[asset.emoji]=id;
  return ids;
},{});
function escapeArt(value){
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function art(id, extraClass=''){
  const asset=ASSETS[id];
  const cls=extraClass?' '+escapeArt(extraClass):'';
  if(asset.img)return `<img class="art${cls}" src="${escapeArt(asset.img)}" alt="" draggable="false" data-art-id="${escapeArt(id)}" onerror="artFallback(this)">`;
  return `<span class="emoji${cls}">${escapeArt(asset.emoji)}</span>`;
}
function artFallback(img){
  const span=document.createElement('span');
  // Preserve context sizing, animation classes, ids, and inline styles on failure.
  for(const attr of img.attributes){
    if(!['src','alt','draggable','data-art-id','onerror','class'].includes(attr.name))span.setAttribute(attr.name,attr.value);
  }
  span.className=img.className.replace(/\bart\b/,'emoji');
  span.textContent=ASSETS[img.dataset.artId].emoji;
  img.replaceWith(span);
}
function renderStaticArt(){
  document.querySelectorAll('[data-art]').forEach(el=>{
    const template=document.createElement('template');
    template.innerHTML=art(el.dataset.art,el.className);
    const replacement=template.content.firstElementChild;
    for(const attr of el.attributes){
      if(!['class','data-art'].includes(attr.name))replacement.setAttribute(attr.name,attr.value);
    }
    el.replaceWith(replacement);
  });
}
