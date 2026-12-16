'use strict';
// 아린이의 오리 마을 — 게임 데이터 (지도, 아이템, 작물, 동물, 요리, 편지)

const T = 32; // 타일 크기(월드 픽셀)

// 마당 지도 (30 x 22)
// . 잔디  = 길  s 밭  w 연못  T 덤불  f 울타리  g 문(울타리)  c 닭장
// H 집  D 현관문  M 우편함  S 상점  A 사과나무  l 가로등
const OUT_MAP = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'T............................T',
  'T.......A...HHHHH.......A....T',
  'T...........HHHHH............T',
  'T...........HHHHH............T',
  'T...........HHDHHM...........T',
  'T............l=..............T',
  'T.............=....fffffffff.T',
  'T..ssssss.....=....f.....ccf.T',
  'T..ssssss.....=....f.......f.T',
  'T..ssssss.....=...=g.......f.T',
  'T..ssssss.....=...=f.......f.T',
  'T........l....=...=fffffffff.T',
  'T..==================........T',
  'T...................=l.......T',
  'T...wwww............=........T',
  'T..wwwwww...........=SSSS....T',
  'T..wwwwww...........=SSSS....T',
  'T..wwwwww....A......======...T',
  'T...wwww.....................T',
  'T............................T',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
];

// 집 안 지도 (16 x 12)
// W 벽  I 안쪽 벽  D 현관  B 침대  O 옷장  Y 라디오  C 조리대  K 가스레인지  R 냉장고
// E 식탁  L 변기  N 세면대  U 욕조  F 소파  P 화분
const IN_MAP = [
  'WWWWWWWWWWWWWWWW',
  'WBB.O.Y...CCKKRW',
  'WBB............W',
  'W.........EE...W',
  'W.............PW',
  'W..............W',
  'W.........IIIIIW',
  'W.........IL..NW',
  'W..............W',
  'W.FFF.....I..UUW',
  'WP........I..UUW',
  'WWWWWWWDDWWWWWWW',
];

const MAPS = {
  out: { rows: OUT_MAP, w: OUT_MAP[0].length, h: OUT_MAP.length,
    solid: 'TfcHMSAl' },
  in: { rows: IN_MAP, w: IN_MAP[0].length, h: IN_MAP.length,
    solid: 'WIBOYCKREPLNUF' },
};

// 우리(동물 울타리) 안쪽 범위 — 동물이 돌아다니는 곳
const PEN = { x0: 20 * T + 12, x1: 27 * T - 12, y0: 9 * T + 14, y1: 12 * T - 6 };

// ---------- 아이템 ----------
// t: seed 씨앗 / crop 작물 / fruit 과일 / animal 동물 생산물 / feed 사료 / dish 요리
const ITEMS = {
  seed_radish:     { n: '무 씨앗', t: 'seed', crop: 'radish', buy: 10, d: '물을 주면 6시간 만에 자라요.' },
  seed_wheat:      { n: '밀 씨앗', t: 'seed', crop: 'wheat', buy: 10, d: '8시간. 빵과 파스타의 재료예요.' },
  seed_carrot:     { n: '당근 씨앗', t: 'seed', crop: 'carrot', buy: 15, d: '10시간. 수프에 넣으면 맛있어요.' },
  seed_strawberry: { n: '딸기 씨앗', t: 'seed', crop: 'strawberry', buy: 30, d: '12시간. 한 번 심으면 여러 번 따요.' },
  seed_tomato:     { n: '토마토 씨앗', t: 'seed', crop: 'tomato', buy: 25, d: '14시간. 한 번 심으면 여러 번 따요.' },
  seed_pumpkin:    { n: '호박 씨앗', t: 'seed', crop: 'pumpkin', buy: 50, d: '26시간. 오래 걸리지만 비싸게 팔려요.' },

  radish:     { n: '무', t: 'crop', sell: 25, food: 8, d: '아삭아삭한 하얀 무.' },
  wheat:      { n: '밀', t: 'crop', sell: 20, d: '황금빛 밀. 요리 재료예요.' },
  carrot:     { n: '당근', t: 'crop', sell: 35, food: 10, d: '달콤한 주황 당근.' },
  strawberry: { n: '딸기', t: 'crop', sell: 40, food: 8, d: '새콤달콤 빨간 딸기.' },
  tomato:     { n: '토마토', t: 'crop', sell: 38, food: 10, d: '햇볕을 듬뿍 받은 토마토.' },
  pumpkin:    { n: '호박', t: 'crop', sell: 180, d: '커다랗고 무거운 호박.' },
  apple:      { n: '사과', t: 'fruit', sell: 20, food: 12, d: '마당 사과나무에서 딴 사과.' },

  egg:  { n: '달걀', t: 'animal', sell: 30, d: '닭이 낳은 따끈한 달걀.' },
  milk: { n: '우유', t: 'animal', sell: 45, food: 8, drink: 1, d: '소에게서 짠 고소한 우유.' },
  wool: { n: '양털', t: 'animal', sell: 90, d: '몽실몽실 부드러운 양털.' },
  feed: { n: '동물 사료', t: 'feed', buy: 5, d: '닭, 소, 양에게 주는 먹이.' },

  fried_egg:       { n: '달걀프라이', t: 'dish', sell: 55, food: 25, en: 5, d: '노른자가 동그란 달걀프라이.' },
  bread:           { n: '갓 구운 빵', t: 'dish', sell: 65, food: 30, en: 5, d: '밀로 구운 폭신한 빵.' },
  pancake:         { n: '팬케이크', t: 'dish', sell: 150, food: 45, en: 10, d: '세 겹으로 쌓은 팬케이크.' },
  omelet:          { n: '오믈렛', t: 'dish', sell: 140, food: 45, en: 10, d: '우유를 넣어 부드러운 오믈렛.' },
  carrot_soup:     { n: '당근 수프', t: 'dish', sell: 150, food: 40, en: 10, d: '따뜻한 주황색 수프.' },
  salad:           { n: '채소 샐러드', t: 'dish', sell: 150, food: 35, en: 15, d: '밭에서 딴 채소로 만든 샐러드.' },
  tomato_pasta:    { n: '토마토 파스타', t: 'dish', sell: 150, food: 50, en: 10, d: '새콤한 토마토 소스 파스타.' },
  strawberry_milk: { n: '딸기 우유', t: 'dish', sell: 170, food: 20, en: 20, drink: 1, d: '분홍빛 딸기 우유.' },
  apple_pie:       { n: '사과 파이', t: 'dish', sell: 190, food: 60, en: 15, d: '바삭하고 달콤한 사과 파이.' },
  pumpkin_soup:    { n: '호박죽', t: 'dish', sell: 300, food: 60, en: 20, d: '노랗고 부드러운 호박죽.' },
};

const ITEM_ORDER = Object.keys(ITEMS);

// ---------- 작물 ----------
// h: 물을 준 상태로 자라야 하는 시간, regrow: 다시 열매가 열리는 시간, y: 수확량
const CROPS = {
  radish:     { h: 6,  y: 1 },
  wheat:      { h: 8,  y: 2 },
  carrot:     { h: 10, y: 1 },
  strawberry: { h: 12, y: 2, regrow: 6 },
  tomato:     { h: 14, y: 2, regrow: 7 },
  pumpkin:    { h: 26, y: 1 },
};

// ---------- 동물 ----------
const ANIMALS = {
  chicken: { n: '닭', prod: 'egg', h: 5, price: 80, verb: '달걀 줍기',
    names: ['꼬꼬', '삐약이', '깜순이', '노랑이', '콩콩이', '토실이'] },
  cow:     { n: '소', prod: 'milk', h: 8, price: 400, verb: '우유 짜기',
    names: ['음메', '얼룩이', '초코', '두부'] },
  sheep:   { n: '양', prod: 'wool', h: 10, price: 300, verb: '양털 깎기',
    names: ['몽실이', '뭉게', '구름이', '솜사탕'] },
};
const MAX_ANIMALS = 8;

// ---------- 요리 ----------
const RECIPES = [
  { id: 'fried_egg', need: { egg: 1 } },
  { id: 'bread', need: { wheat: 2 } },
  { id: 'pancake', need: { wheat: 1, egg: 1, milk: 1 } },
  { id: 'omelet', need: { egg: 2, milk: 1 } },
  { id: 'carrot_soup', need: { carrot: 2, milk: 1 } },
  { id: 'salad', need: { radish: 1, carrot: 1, tomato: 1 } },
  { id: 'tomato_pasta', need: { tomato: 2, wheat: 1 } },
  { id: 'strawberry_milk', need: { strawberry: 2, milk: 1 } },
  { id: 'apple_pie', need: { apple: 2, wheat: 1, egg: 1 } },
  { id: 'pumpkin_soup', need: { pumpkin: 1, milk: 1 } },
];

// ---------- 꾸미기 ----------
const ACCS = {
  none:    { n: '안 꾸미기', price: 0 },
  bow:     { n: '분홍 리본', price: 0 },
  flower:  { n: '꽃 머리핀', price: 80 },
  straw:   { n: '밀짚모자', price: 120 },
  beanie:  { n: '털모자', price: 150 },
  glasses: { n: '선글라스', price: 180 },
  crown:   { n: '반짝 왕관', price: 600 },
};

// ---------- 상점 ----------
const SHOP_SEEDS = ['seed_radish', 'seed_wheat', 'seed_carrot', 'seed_strawberry', 'seed_tomato', 'seed_pumpkin', 'feed'];
const SHOP_OPEN = 8 * 60, SHOP_CLOSE = 20 * 60;

// ---------- 편지 ----------
const LETTERS = [
  { from: '엄마 오리', text: '아린아, 새 집은 마음에 드니? 밭 앞에서 씨앗을 심고 꼭 물을 주렴. 무는 금방 자란단다. 당근 씨앗을 조금 보낼게!', gift: { seed_carrot: 3 } },
  { from: '개굴 아저씨', text: '개굴! 내 상점은 아침 8시부터 저녁 8시까지 열어요. 재료를 요리해서 팔면 훨씬 비싸게 사 줄게요. 개굴개굴!', gift: { coins: 50 } },
  { from: '엄마 오리', text: '동물들은 매일 먹이를 줘야 해. 먹이를 먹고 몇 시간이 지나면 달걀이나 우유를 준단다. 쓰다듬어 주는 것도 잊지 마!', gift: { feed: 4 } },
  { from: '엄마 오리', text: '화장실에 다녀온 다음에는 세면대에서 손을 꼭 씻자. 깨끗한 오리가 건강한 오리란다!', gift: { coins: 30 } },
  { from: '개굴 아저씨', text: '비 오는 날에는 물을 안 줘도 작물이 쑥쑥 자라요. 딸기와 토마토는 한 번 심으면 여러 번 딸 수 있어요. 개굴!', gift: { seed_tomato: 2 } },
  { from: '엄마 오리', text: '사랑을 많이 받은 동물은 가끔 선물을 두 개씩 준대. 매일 쓰다듬어 주렴. 딸기 씨앗도 넣었어!', gift: { seed_strawberry: 2 } },
  { from: '개굴 아저씨', text: '호박은 오래 걸리지만 아주 비싸게 팔려요. 호박죽을 만들면 더 비싸지요! 씨앗 하나 선물이에요.', gift: { seed_pumpkin: 1 } },
  { from: '엄마 오리', text: '밤늦게까지 깨어 있으면 피곤해진단다. 졸리면 침대에서 푹 자렴. 사과 파이는 엄마가 제일 좋아하는 요리야!', gift: { apple: 2 } },
];
const LETTER_EXTRA = [
  { from: '엄마 오리', text: '오늘도 씩씩하게! 아침밥은 꼭 챙겨 먹으렴.', gift: { egg: 1 } },
  { from: '개굴 아저씨', text: '개굴~ 오늘의 추천 씨앗은 당근이에요. 당근 수프가 인기 만점이랍니다.', gift: { seed_carrot: 2 } },
  { from: '엄마 오리', text: '연못에서 수영하면 몸도 마음도 개운해진단다. 물장구도 쳐 보렴!', gift: { coins: 40 } },
  { from: '개굴 아저씨', text: '사료가 떨어지면 언제든 들러요. 오늘은 덤으로 조금 보내요!', gift: { feed: 3 } },
  { from: '엄마 오리', text: '목욕하고 나면 기분이 좋아지지? 아린이가 깨끗하면 동물들도 좋아한단다.', gift: { seed_wheat: 3 } },
];

// ---------- 도움말 ----------
const TUTORIAL = [
  { t: '현관(아래쪽 문)으로 나가 마당을 둘러봐요', k: 'out' },
  { t: '밭 앞에 서서 A 버튼으로 씨앗을 심어요', k: 'planted' },
  { t: '심은 씨앗 앞에서 A 버튼으로 물을 줘요', k: 'watered' },
  { t: '울타리 안 동물에게 먹이를 줘요', k: 'fed' },
  { t: '집 옆 우편함의 편지를 읽어요', k: 'letters' },
  { t: '오른쪽 아래 개굴 상점에 가 봐요', k: 'shop' },
  { t: '집 부엌(가스레인지)에서 요리해요', k: 'cooked' },
  { t: '밤이 되면 침대에서 푹 자요', k: 'slept' },
];
