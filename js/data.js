'use strict';
// 아린이의 오리 마을 — 게임 데이터 (지도, 아이템, 작물, 동물, 요리, 편지)

const T = 32; // 그림(아이콘, 땅 무늬)을 그릴 때 한 칸의 픽셀 크기

// 마당 지도 (30 x 22)
// . 잔디  = 길  s 밭  w 연못  T 덤불  f 울타리  g 문(울타리)  c 닭장
// H 아린이네 집  P 하린이네 집  D 현관문  M 우편함  S 상점  A 사과나무  l 가로등
const OUT_MAP = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'T............................T',
  'T.PPPPP.A...HHHHH.......A....T',
  'T.PPPPP.....HHHHH............T',
  'T.PPPPP.....HHHHH............T',
  'T.PPDPP.....HHDHHM...........T',
  'T..l=........l=..............T',
  'T...===========....fffffffff.T',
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

const MAPS = { out: { rows: OUT_MAP, w: OUT_MAP[0].length, h: OUT_MAP.length } };

// 우리(동물 울타리) 안쪽 — 동물이 돌아다니는 곳 (단위: 칸, 동물 크기만큼 더 안쪽으로 들어가요)
// 울타리 기둥은 x 19.5와 27.5, z 7.5와 12.5에 서 있어요. 위쪽은 닭장 아래부터예요.
const PEN = { x0: 19.75, x1: 27.25, z0: 9.2, z1: 12.25 };

// ================= 집 구조 =================
// 집 주인이 그려 준 그림대로 만든 집이에요.
// plan: 집을 위에서 내려다본 칸 지도예요. 한 칸 = 1m(아린이 키가 약 1m). 왼쪽 위가 (0, 0)이에요.
//   같은 글자끼리 한 방이 되고, 글자가 바뀌는 곳에 벽이 생겨요. 공백(' ')은 집 바깥이에요.
// rooms: 글자마다 방 이름, 바닥(wood, wood2, tile, bath, carpet, stone), 벽지 색
// open: 벽 없이 트여 있는 방끼리 (두 글자). 'HL'이면 복도와 거실 사이에 벽이 없어요.
// doors: 방과 방 사이의 문. { x, z, side } = (x, z) 칸의 어느 쪽 벽인지 (N 위, S 아래, W 왼쪽, E 오른쪽)
// entrance: 마당으로 나가는 현관문 (집 바깥쪽 벽에 있어야 해요)
// onWalls: 벽에 붙이는 창문(window), 시계(clock), 그림(picture). side 쪽 벽의 방 안쪽 면에 붙어요.
// furniture: { type, x, z, face } — (x, z)는 가구의 왼쪽 위 칸, face는 가구 앞면이 보는 쪽 (기본 S).
//   크기는 FURNI에 있어요. face가 E나 W면 가로와 세로가 바뀌어요. w, d로 크기를, color로 색을 바꿀 수 있어요.
//   who를 쓰면 그 식구의 침대예요. who가 없는 침대는 아린이 침대(아린방)이고, who가 '하린'이면 하린이 침대예요.
//   use: ''이면 아무 일도 안 해요.
const HOUSE = {
  plan: [
    '          LLLLLL      ',
    '          LLLLLL      ',
    '  SSS AAA LLLLLL      ',
    '  SSS AAA LLLLLL      ',
    '  SSS AAA LLLLLL      ',
    '  SSS AAA LLLLLLMMMMMM',
    'CCHHHHHHHHLLLLLLMMMMMM',
    'CCHHHHHHHHLLLLLLMMMMMM',
    'CC TTT  EE KKKKKMMMMMM',
    'CC TTT  EE KKKKKUUURRM',
    '   TTT     KKKKKUUURRM',
    '           BBBBBUUURRM',
    '           BBBBBUUURRM',
  ],
  rooms: {
    S: { name: '석원방', floor: 'wood', wall: '#DCEBFA' },
    A: { name: '아린방', floor: 'carpet', wall: '#FBE0E8' },
    C: { name: '창고', floor: 'stone', wall: '#E9E1D3' },
    H: { name: '복도', floor: 'wood2', wall: '#F4EBDD' },
    T: { name: '화장실', floor: 'bath', wall: '#D6EEF7' },
    E: { name: '현관', floor: 'stone', wall: '#F1E6D4' },
    L: { name: '거실', floor: 'wood2', wall: '#E4F2D8' },
    K: { name: '부엌', floor: 'tile', wall: '#FFF1C9' },
    B: { name: '욕실', floor: 'bath', wall: '#D2ECF2' },
    M: { name: '안방', floor: 'wood', wall: '#F3E4D0' },
    U: { name: '세탁실', floor: 'tile', wall: '#E3EEF4' },
    R: { name: '안방 화장실', floor: 'bath', wall: '#D6EEF7' },
  },
  open: ['HL', 'EH', 'LK'],
  doors: [
    { x: 3, z: 5, side: 'S' },    // 석원방 - 복도
    { x: 7, z: 5, side: 'S' },    // 아린방 - 복도
    { x: 1, z: 6, side: 'E' },    // 창고 - 복도
    { x: 4, z: 8, side: 'N' },    // 화장실 - 복도
    { x: 16, z: 6, side: 'W' },   // 안방 - 거실
    { x: 11, z: 11, side: 'N' },  // 욕실 - 부엌
    { x: 16, z: 10, side: 'W' },  // 세탁실 - 부엌 (가스레인지 바로 뒤)
    { x: 21, z: 10, side: 'W' },  // 안방 오른쪽 통로 - 안방 화장실
  ],
  entrance: { x: 8, z: 9, side: 'S' },
  onWalls: [
    { type: 'window', x: 2, z: 2, side: 'N' },
    { type: 'picture', x: 2, z: 4, side: 'W' },
    { type: 'window', x: 7, z: 2, side: 'N' },
    { type: 'picture', x: 8, z: 4, side: 'E' },
    { type: 'window', x: 0, z: 7, side: 'W' },
    { type: 'window', x: 3, z: 9, side: 'W' },
    { type: 'window', x: 11, z: 0, side: 'N' },
    { type: 'clock', x: 12, z: 0, side: 'N' },
    { type: 'window', x: 13, z: 0, side: 'N' },
    { type: 'window', x: 15, z: 1, side: 'E' },
    { type: 'picture', x: 10, z: 4, side: 'W' },
    { type: 'window', x: 11, z: 9, side: 'W' },
    { type: 'window', x: 11, z: 12, side: 'W' },
    { type: 'window', x: 17, z: 5, side: 'N' },
    { type: 'picture', x: 20, z: 5, side: 'N' },
    { type: 'window', x: 21, z: 6, side: 'E' },
    { type: 'window', x: 21, z: 11, side: 'E' },
  ],
  furniture: [
    // 아린방
    { type: 'bed', x: 6, z: 2 },
    { type: 'radio', x: 7, z: 2 },
    { type: 'desk', x: 8, z: 3, face: 'W' },
    { type: 'rug', x: 6, z: 4, w: 2, d: 2, color: '#F7C7D4' },
    { type: 'plant', x: 8, z: 5 },
    // 석원방
    { type: 'bed', x: 2, z: 2, who: '석원이', color: '#8FD19E' },
    { type: 'bookshelf', x: 3, z: 2 },
    { type: 'lamp', x: 4, z: 3 },
    { type: 'rug', x: 2, z: 4, w: 2, d: 1, color: '#BFE3F5' },
    { type: 'drawer', x: 4, z: 5 },
    // 창고
    { type: 'shelf', x: 0, z: 7, face: 'E' },
    { type: 'boxes', x: 0, z: 6 },
    { type: 'boxes', x: 0, z: 9 },
    // 화장실 (현관 옆)
    { type: 'toilet', x: 3, z: 8 },
    { type: 'washbasin', x: 5, z: 8 },
    { type: 'mat', x: 4, z: 9, w: 1, d: 1, color: '#BFE3F5', color2: '#FFFFFF' },
    // 현관
    { type: 'shoes', x: 9, z: 9, face: 'W' },
    { type: 'mat', x: 8, z: 9, w: 1, d: 1 },
    // 거실
    { type: 'tv', x: 10, z: 1, face: 'E' },
    { type: 'sofa', x: 15, z: 0, face: 'W', w: 4 },
    { type: 'rug', x: 11, z: 1, w: 3, d: 2, color: '#BFE3F5' },
    { type: 'plant', x: 10, z: 0 },
    { type: 'plant', x: 15, z: 4 },
    // 부엌 (식탁, 오른쪽 벽에 싱크대와 가스레인지 — 그 벽 바로 뒤가 세탁실)
    { type: 'table', x: 11, z: 8 },
    { type: 'counter', x: 15, z: 8, face: 'W' },
    { type: 'stove', x: 15, z: 9, face: 'W' },
    { type: 'counter', x: 12, z: 10, face: 'N' },
    { type: 'fridge', x: 13, z: 10, face: 'N' },
    // 욕실
    { type: 'washbasin', x: 12, z: 12, face: 'N' },
    { type: 'bathtub', x: 13, z: 12, face: 'N' },
    { type: 'shower', x: 15, z: 12, face: 'N' },
    { type: 'mat', x: 11, z: 12, w: 1, d: 1, color: '#BFE3F5', color2: '#FFFFFF' },
    // 안방 (오른쪽 끝 통로로만 안방 화장실에 가요. 통로 끝에 옷장)
    { type: 'bed', x: 19, z: 5, w: 2, d: 2, who: '안방', color: '#9EC9FF' },
    { type: 'lamp', x: 18, z: 5 },
    { type: 'drawer', x: 21, z: 5 },
    { type: 'plant', x: 16, z: 5 },
    { type: 'rug', x: 17, z: 7, w: 3, d: 2, color: '#F3D9B5' },
    { type: 'drawer', x: 16, z: 8, face: 'E' },
    { type: 'wardrobe', x: 21, z: 12, w: 1, face: 'N' },
    // 세탁실 (부엌 가스레인지 바로 뒤, 부엌으로 드나들어요)
    { type: 'washer', x: 16, z: 9 },
    { type: 'washer', x: 17, z: 9 },
    { type: 'boxes', x: 18, z: 9 },
    { type: 'boxes', x: 18, z: 12 },
    // 안방 화장실 (안방 오른쪽 통로로 들어가요)
    { type: 'toilet', x: 19, z: 9 },
    { type: 'washbasin', x: 20, z: 9 },
    { type: 'mat', x: 19, z: 10, w: 1, d: 1, color: '#BFE3F5', color2: '#FFFFFF' },
    { type: 'shower', x: 19, z: 12, face: 'N' },
  ],
};

// ================= 하린이네 집 (투룸) =================
// 분홍 돼지 하린이가 사는 방 두 개짜리 집이에요. 마당 왼쪽 분홍 지붕 집으로 들어가요.
// 위쪽에 하린방과 작은방, 가운데 거실, 왼쪽 아래 부엌, 오른쪽에 화장실이 있어요. 현관은 아래 가운데예요.
const HOUSE2 = {
  plan: [
    'PPPPPQQQQQQ',
    'PPPPPQQQQQQ',
    'PPPPPQQQQQQ',
    'LLLLLLLLBBB',
    'LLLLLLLLBBB',
    'KKKKLLLLBBB',
    'KKKKLEELBBB',
  ],
  rooms: {
    P: { name: '하린방', floor: 'carpet', wall: '#FFE0EA' },
    Q: { name: '작은방', floor: 'wood', wall: '#E3F0FF' },
    L: { name: '거실', floor: 'wood2', wall: '#FFF3D6' },
    K: { name: '부엌', floor: 'tile', wall: '#FFF1C9' },
    B: { name: '화장실', floor: 'bath', wall: '#D6EEF7' },
    E: { name: '현관', floor: 'stone', wall: '#F1E6D4' },
  },
  open: ['LK', 'LE'],
  doors: [
    { x: 2, z: 2, side: 'S' },  // 하린방 - 거실
    { x: 7, z: 2, side: 'S' },  // 작은방 - 거실
    { x: 8, z: 4, side: 'W' },  // 화장실 - 거실
  ],
  entrance: { x: 5, z: 6, side: 'S' },
  onWalls: [
    { type: 'window', x: 2, z: 0, side: 'N' },
    { type: 'picture', x: 0, z: 2, side: 'W' },
    { type: 'window', x: 7, z: 0, side: 'N' },
    { type: 'clock', x: 8, z: 0, side: 'N' },
    { type: 'window', x: 10, z: 1, side: 'E' },
    { type: 'clock', x: 1, z: 3, side: 'N' },
    { type: 'picture', x: 5, z: 3, side: 'N' },
    { type: 'window', x: 0, z: 5, side: 'W' },
    { type: 'window', x: 10, z: 4, side: 'E' },
  ],
  furniture: [
    // 하린방
    { type: 'bed', x: 0, z: 0, who: '하린', color: '#FFB3C7' },
    { type: 'lamp', x: 1, z: 0 },
    { type: 'wardrobe', x: 3, z: 0 },
    { type: 'rug', x: 1, z: 1, w: 3, d: 1, color: '#FFD3E0' },
    { type: 'plant', x: 4, z: 2 },
    // 작은방
    { type: 'bookshelf', x: 5, z: 0 },
    { type: 'radio', x: 8, z: 0 },
    { type: 'desk', x: 9, z: 0 },
    { type: 'rug', x: 6, z: 1, w: 3, d: 1, color: '#BFE3F5' },
    { type: 'plant', x: 10, z: 2 },
    // 거실 (텔레비전과 소파, 식탁)
    { type: 'tv', x: 0, z: 3, face: 'E' },
    { type: 'rug', x: 1, z: 3, w: 2, d: 2, color: '#FFE7A8' },
    { type: 'sofa', x: 3, z: 3, face: 'W', color: '#F7A8BE', color2: '#FFD0DC' },
    { type: 'table', x: 5, z: 4 },
    { type: 'plant', x: 6, z: 3 },
    // 부엌
    { type: 'fridge', x: 0, z: 6, face: 'N' },
    { type: 'counter', x: 1, z: 6, face: 'N' },
    { type: 'stove', x: 2, z: 6, face: 'N' },
    { type: 'plant', x: 3, z: 6 },
    // 화장실
    { type: 'toilet', x: 9, z: 3 },
    { type: 'washbasin', x: 10, z: 3 },
    { type: 'mat', x: 9, z: 4, w: 1, d: 1, color: '#BFE3F5', color2: '#FFFFFF' },
    { type: 'bathtub', x: 8, z: 6, face: 'N' },
    { type: 'shower', x: 10, z: 6, face: 'N' },
    // 현관
    { type: 'shoes', x: 6, z: 6, face: 'W' },
    { type: 'mat', x: 5, z: 6, w: 1, d: 1 },
  ],
};

// 집 목록 — 집 안 장면 이름, 집 구조, 주인, 마당 현관문 자리(door)와 나오면 서는 곳(out)
const HOMES = {
  in: { plan: HOUSE, owner: '아린', name: '아린이네 집', door: { x: 14.5, z: 6.0 }, out: { x: 14.5, z: 6.7 } },
  in2: { plan: HOUSE2, owner: '하린', name: '하린이네 집', door: { x: 4.5, z: 6.0 }, out: { x: 4.5, z: 6.7 } },
};

// 가구 목록 — n 이름, w·d 크기(앞면이 S일 때 가로·세로 칸), h 높이, use 할 수 있는 일
// use: bed 잠, closet 옷장, radio 라디오, tv 텔레비전, cook 요리, eat 냉장고, table 식탁, toilet 변기,
//      wash 손 씻기, bath 목욕, shower 샤워, sofa 쉬기, pot 화분, desk 일기, books 책, laundry 빨래, store 창고
const FURNI = {
  bed:       { n: '침대', w: 1, d: 2, h: 0.8, use: 'bed' },
  wardrobe:  { n: '옷장', w: 2, d: 1, h: 1.8, use: 'closet' },
  drawer:    { n: '서랍장', w: 1, d: 1, h: 1.0 },
  desk:      { n: '책상', w: 2, d: 1, h: 0.9, use: 'desk' },
  bookshelf: { n: '책장', w: 2, d: 1, h: 1.9, use: 'books' },
  radio:     { n: '라디오', w: 1, d: 1, h: 0.95, use: 'radio' },
  tv:        { n: '텔레비전', w: 2, d: 1, h: 1.3, use: 'tv' },
  sofa:      { n: '소파', w: 2, d: 1, h: 0.85, use: 'sofa' },
  table:     { n: '식탁', w: 2, d: 1, h: 0.8, use: 'table' },
  chair:     { n: '의자', w: 1, d: 1, h: 0.9 },
  counter:   { n: '싱크대', w: 1, d: 1, h: 0.95, use: 'cook' },
  stove:     { n: '가스레인지', w: 1, d: 1, h: 0.95, use: 'cook' },
  fridge:    { n: '냉장고', w: 1, d: 1, h: 1.8, use: 'eat' },
  toilet:    { n: '변기', w: 1, d: 1, h: 0.8, use: 'toilet' },
  washbasin: { n: '세면대', w: 1, d: 1, h: 1.0, use: 'wash' },
  bathtub:   { n: '욕조', w: 2, d: 1, h: 0.6, use: 'bath' },
  shower:    { n: '샤워기', w: 1, d: 1, h: 2.0, use: 'shower' },
  washer:    { n: '세탁기', w: 1, d: 1, h: 0.95, use: 'laundry' },
  plant:     { n: '화분', w: 1, d: 1, h: 1.0, use: 'pot' },
  lamp:      { n: '스탠드', w: 1, d: 1, h: 1.5 },
  shoes:     { n: '신발장', w: 1, d: 1, h: 0.95 },
  rug:       { n: '러그', w: 2, d: 2, h: 0.02 },
  mat:       { n: '발매트', w: 1, d: 1, h: 0.02 },
  shelf:     { n: '창고 선반', w: 2, d: 1, h: 1.6, use: 'store' },
  boxes:     { n: '상자', w: 1, d: 1, h: 0.75 },
};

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
  mushroom: { n: '버섯', t: 'animal', sell: 70, d: '돼지가 코로 킁킁 찾아낸 향긋한 버섯.' },
  feed: { n: '동물 사료', t: 'feed', buy: 5, d: '닭, 소, 양, 돼지에게 주는 먹이.' },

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
  mushroom_soup:   { n: '버섯 수프', t: 'dish', sell: 220, food: 45, en: 12, d: '돼지가 찾은 버섯으로 끓인 크림 수프.' },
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
  pig:     { n: '돼지', prod: 'mushroom', h: 9, price: 250, verb: '버섯 받기',
    names: ['꿀꿀이', '분홍이', '도토리', '말랑이', '포동이'] },
};
const MAX_ANIMALS = 10;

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
  { id: 'mushroom_soup', need: { mushroom: 2, milk: 1 } },
];

// ---------- 꾸미기 ----------
const ACCS = {
  none:    { n: '안 꾸미기', price: 0 },
  bow:     { n: '분홍 리본', price: 0 },
  ribbon:  { n: '하늘 리본', price: 0 },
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
  { from: '하린', text: '아린아, 마당 왼쪽 분홍 지붕 집이 우리 집이야. 놀러 와! 울타리 안 돼지들은 코로 버섯을 잘 찾아. 꿀꿀!', gift: { feed: 3 } },
  { from: '엄마 오리', text: '오늘도 씩씩하게! 아침밥은 꼭 챙겨 먹으렴.', gift: { egg: 1 } },
  { from: '개굴 아저씨', text: '개굴~ 오늘의 추천 씨앗은 당근이에요. 당근 수프가 인기 만점이랍니다.', gift: { seed_carrot: 2 } },
  { from: '엄마 오리', text: '연못에서 수영하면 몸도 마음도 개운해진단다. 물장구도 쳐 보렴!', gift: { coins: 40 } },
  { from: '개굴 아저씨', text: '사료가 떨어지면 언제든 들러요. 오늘은 덤으로 조금 보내요!', gift: { feed: 3 } },
  { from: '엄마 오리', text: '목욕하고 나면 기분이 좋아지지? 아린이가 깨끗하면 동물들도 좋아한단다.', gift: { seed_wheat: 3 } },
];

// ---------- 도움말 ----------
const TUTORIAL = [
  { t: '현관문으로 나가 마당을 둘러봐요', k: 'out' },
  { t: '밭 앞에 서서 A 버튼으로 씨앗을 심어요', k: 'planted' },
  { t: '심은 씨앗 앞에서 A 버튼으로 물을 줘요', k: 'watered' },
  { t: '울타리 안 동물에게 먹이를 줘요', k: 'fed' },
  { t: '집 옆 우편함의 편지를 읽어요', k: 'letters' },
  { t: '오른쪽 아래 개굴 상점에 가 봐요', k: 'shop' },
  { t: '집 부엌의 가스레인지에서 요리해요', k: 'cooked' },
  { t: '밤이 되면 침대에서 푹 자요', k: 'slept' },
];
