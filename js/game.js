'use strict';
// 아린이의 오리 마을 — 게임 진행 (상태, 조작, 시뮬레이션, 화면 그리기, 창)
{
  const $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  const lc = document.createElement('canvas'), lctx = lc.getContext('2d');
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const SAVE_KEY = 'arin-duck-village-v1';
  const TIME_SCALE = 2; // 실제 1초 = 게임 2분
  const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const NEED_DEF = [['energy', '기력'], ['hunger', '배부름'], ['bladder', '화장실'], ['hygiene', '청결']];
  const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };

  function josa(w, a, b) {
    const c = w.charCodeAt(w.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return w + b;
    return w + ((c - 0xAC00) % 28 ? a : b);
  }
  const iconImg = id => `<img src="${Art.iconURL(id)}" alt="">`;
  const coinHTML = n => `<span class="coin"><i></i><b>${n}</b></span>`;

  // ---------------- 상태 ----------------
  let S = null;
  const G = {
    t: 0, view: { w: 480, h: 360, scale: 1 }, cam: { x: 0, y: 0 },
    p: { x: 0, y: 0, dir: 'down', moving: false, walk: 0, busy: null, swim: false, quackT: 0, flapT: 0, happyT: 0 },
    keys: {}, joy: { x: 0, y: 0, active: false },
    ui: { title: true, panel: null, dialog: null, queue: [], shopTab: 'buy', bagSel: null, resetArm: false, newArm: false },
    fade: null, parts: [], floats: [], art: [], wob: {},
    bugs: [], flies: [], drops: [],
    target: null, hudT: 0, saveT: 0, smokeT: 0, noteT: 0, ringT: 0, warned: {}, loaded: null, started: false,
  };

  function mkAnimal(kind, counters) {
    const A = ANIMALS[kind];
    const i = counters[kind] || 0;
    counters[kind] = i + 1;
    const extra = i >= A.names.length ? ' ' + (Math.floor(i / A.names.length) + 1) : '';
    return { kind, name: A.names[i % A.names.length] + extra, x: rnd(PEN.x0, PEN.x1), y: rnd(PEN.y0, PEN.y1),
      fed: false, ready: false, timer: 0, love: 0, petted: false, sheared: false };
  }
  function newState() {
    const farm = {}, trees = {}, m = MAPS.out;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const ch = m.rows[y][x];
      if (ch === 's') farm[x + ',' + y] = { c: null, g: 0, w: false, r: false };
      if (ch === 'A') trees[x + ',' + y] = 3;
    }
    const names = {};
    return {
      v: 1, savedAt: 0, day: 1, min: 7 * 60, coins: 150,
      needs: { energy: 90, hunger: 65, bladder: 35, hygiene: 85 },
      inv: { seed_radish: 5, seed_wheat: 3, feed: 6, egg: 2, apple: 1 },
      seed: 'seed_radish', farm, trees,
      animals: [mkAnimal('chicken', names), mkAnimal('chicken', names), mkAnimal('cow', names)],
      names,
      acc: { owned: ['none', 'bow'], wear: 'bow' },
      stats: { out: 0, planted: 0, watered: 0, fed: 0, letters: 0, shop: 0, cooked: 0, slept: 0, pets: 0, wash: 0, earned: 0, harvest: {}, dishes: {} },
      letter: { unread: true, n: 0 },
      weather: 'sun', scene: 'in', px: 3.5 * T, py: 3.6 * T, dir: 'down',
      music: false, washDue: 0, intro: false,
    };
  }
  function migrate(s) {
    if (!s || typeof s !== 'object' || !s.needs || !s.inv) return null;
    const d = newState();
    for (const k of Object.keys(d)) if (s[k] === undefined || s[k] === null) s[k] = d[k];
    for (const k of Object.keys(d.needs)) if (typeof s.needs[k] !== 'number') s.needs[k] = d.needs[k];
    for (const k of Object.keys(d.stats)) if (s.stats[k] === undefined) s.stats[k] = d.stats[k];
    for (const k of Object.keys(d.farm)) if (!s.farm[k]) s.farm[k] = d.farm[k];
    for (const k of Object.keys(d.trees)) if (s.trees[k] === undefined) s.trees[k] = d.trees[k];
    if (!Array.isArray(s.animals)) s.animals = d.animals;
    s.animals = s.animals.filter(a => a && ANIMALS[a.kind]);
    if (!MAPS[s.scene]) s.scene = 'in';
    if (!s.acc || !Array.isArray(s.acc.owned)) s.acc = d.acc;
    return s;
  }

  // ---------------- 지도 ----------------
  function tileAt(sc, tx, ty) {
    const m = MAPS[sc];
    if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return 'X';
    return m.rows[ty][tx];
  }
  function solidAt(sc, tx, ty) {
    const ch = tileAt(sc, tx, ty);
    return ch === 'X' || MAPS[sc].solid.includes(ch);
  }
  function canStand(x, y) {
    for (const [ox, oy] of [[-6, -6], [6, -6], [-6, 0], [6, 0]]) {
      if (solidAt(S.scene, Math.floor((x + ox) / T), Math.floor((y + oy) / T))) return false;
    }
    return true;
  }
  const shopOpen = () => { const m = S.min % 1440; return m >= SHOP_OPEN && m < SHOP_CLOSE; };
  function darkness(min) {
    const h = ((min / 60) % 24 + 24) % 24;
    if (h >= 6.5 && h < 17.5) return 0;
    if (h >= 17.5 && h < 20) return (h - 17.5) / 2.5 * 0.6;
    if (h >= 20 || h < 4.5) return 0.6;
    return (6.5 - h) / 2 * 0.6;
  }
  function fmtTime(min) {
    const m = ((Math.floor(min) % 1440) + 1440) % 1440;
    const h = Math.floor(m / 60), mm = m % 60 - (m % 5);
    const hh = h % 12 === 0 ? 12 : h % 12;
    return `${h < 12 ? '오전' : '오후'} ${hh}:${String(mm).padStart(2, '0')}`;
  }

  // ---------------- 아이템 ----------------
  const hasItem = (id, n = 1) => (S.inv[id] || 0) >= n;
  const addItem = (id, n) => { S.inv[id] = (S.inv[id] || 0) + n; };
  const takeItem = (id, n = 1) => { S.inv[id] = Math.max(0, (S.inv[id] || 0) - n); };
  const seedList = () => ITEM_ORDER.filter(id => ITEMS[id].t === 'seed' && hasItem(id));
  function currentSeed() {
    if (S.seed && hasItem(S.seed)) return S.seed;
    const l = seedList();
    if (l.length) S.seed = l[0];
    return l[0] || null;
  }
  function useEnergy(n) {
    if (S.needs.energy < n) { toast('기력이 없어요… 침대에서 쉬어요'); Snd.nope(); return false; }
    S.needs.energy -= n;
    return true;
  }

  // ---------------- 시뮬레이션 ----------------
  function simulate(mins, sleeping) {
    if (!(mins > 0)) return;
    const h = mins / 60, n = S.needs, swim = G.p.swim && S.scene === 'out';
    if (sleeping) { n.hunger -= 1.6 * h; n.bladder += 2.2 * h; n.hygiene -= 0.8 * h; }
    else {
      n.hunger -= 5 * h;
      n.bladder += 4.5 * h;
      n.hygiene += (swim ? 6 : -2.2) * h;
      n.energy -= (1.2 + (n.hunger <= 0 ? 4 : 0) + (swim ? 1.5 : 0)) * h;
    }
    for (const k in n) n[k] = clamp(n[k], 0, 100);
    const rain = S.weather === 'rain';
    for (const f of Object.values(S.farm)) {
      if (f.c && !f.r && (f.w || rain)) {
        f.g += mins;
        if (f.g >= CROPS[f.c].h * 60) { f.g = CROPS[f.c].h * 60; f.r = true; }
      }
    }
    for (const a of S.animals) {
      if (a.fed && !a.ready) {
        a.timer -= mins;
        if (a.timer <= 0) { a.ready = true; a.timer = 0; if (a.kind === 'sheep') a.sheared = false; }
      }
    }
    S.min += mins;
  }
  function newDay() {
    S.weather = Math.random() < 0.22 ? 'rain' : 'sun';
    for (const f of Object.values(S.farm)) f.w = S.weather === 'rain';
    for (const a of S.animals) {
      if (!a.fed) a.love = Math.max(0, a.love - 1);
      a.fed = false; a.petted = false;
    }
    for (const k of Object.keys(S.trees)) S.trees[k] = 3;
    S.letter.unread = true;
    S.washDue = 0;
  }
  function checkNeeds() {
    const n = S.needs, w = G.warned;
    const warn = (key, cond, msg) => { if (cond && !w[key]) { w[key] = true; toast(msg); } else if (!cond) w[key] = false; };
    warn('bl', n.bladder >= 80, '화장실이 급해요!');
    warn('hu', n.hunger <= 20, '배가 고파요…');
    warn('en', n.energy <= 20, '너무 졸려요…');
    warn('hy', n.hygiene <= 20, '꼬질꼬질해졌어요');
    if (G.p.busy || G.fade) return;
    if (n.bladder >= 100) accident();
    else if (n.energy <= 0) passOut('아린이가 너무 지쳐서 그만 쓰러져 잠들었어요… 다음엔 일찍 쉬어요!');
    else if (S.min >= 25 * 60) passOut('너무 늦었어요! 아린이가 꾸벅꾸벅 졸다가 잠들었어요. 다음엔 일찍 자요.');
  }
  function accident() {
    S.needs.bladder = 0;
    S.needs.hygiene = Math.max(0, S.needs.hygiene - 35);
    burst('puddle', G.p.x, G.p.y, 1);
    Snd.nope();
    say('아린', '앗… 화장실이 너무 급해서 참지 못했어요. 다음엔 미리 화장실에 가요! 목욕하면 다시 깨끗해져요.');
  }

  // ---------------- 화면 전환 ----------------
  function fadeTo(mid, after) { G.fade = { t: 0, mid, after, done: false }; }
  function updateFade(dt) {
    const f = G.fade;
    if (!f) return;
    f.t += dt;
    if (!f.done && f.t >= 0.45) { f.done = true; if (f.mid) f.mid(); G.parts = []; G.floats = []; snapCam(); }
    if (f.t >= 1.2) { G.fade = null; if (f.after) f.after(); }
  }
  function fadeAlpha() {
    const f = G.fade;
    if (!f) return 0;
    return f.t < 0.45 ? f.t / 0.45 : f.t < 0.75 ? 1 : Math.max(0, 1 - (f.t - 0.75) / 0.45);
  }
  function enterHouse() {
    if (G.fade) return;
    Snd.door();
    G.p.busy = { type: 'fade', t: 0, dur: 1e9 };
    fadeTo(() => { S.scene = 'in'; G.p.x = 8 * T; G.p.y = 10.6 * T; G.p.dir = 'up'; G.p.swim = false; }, () => { G.p.busy = null; });
  }
  function exitHouse() {
    if (G.fade) return;
    Snd.door();
    G.p.busy = { type: 'fade', t: 0, dur: 1e9 };
    fadeTo(() => { S.scene = 'out'; G.p.x = 14.5 * T; G.p.y = 6.75 * T; G.p.dir = 'down'; S.stats.out++; }, () => { G.p.busy = null; });
  }
  function placeAfterWake() {
    S.scene = 'in';
    G.p.x = 3.5 * T; G.p.y = 3.5 * T; G.p.dir = 'down'; G.p.swim = false;
  }

  // ---------------- 행동 ----------------
  function busy(type, dur, done, extra) {
    G.p.busy = Object.assign({ type, t: 0, dur, done, pt: 0 }, extra || {});
    G.p.moving = false;
  }
  function updateBusy(dt) {
    const b = G.p.busy;
    b.t += dt;
    b.pt -= dt;
    if (b.pt <= 0) {
      b.pt = 0.1;
      if (b.type === 'water' && b.tx != null) burst('drop', b.tx * T + 16 + rnd(-6, 6), b.ty * T + 12, 2);
      else if (b.type === 'cook') burst('steam', 12 * T + 16, T - 8, 1);
      else if (b.type === 'bath' && Math.random() < 0.5) burst('bubble', 13 * T + 30 + rnd(-14, 14), 9 * T + 30, 1);
      else if (b.type === 'wash') burst('bubble', 14 * T + 16 + rnd(-5, 5), 7 * T + 4, 1);
      else if ((b.type === 'sleep' || b.type === 'faint') && Math.random() < 0.15) burst('z', T + 40, T + 4, 1);
      else if (b.type === 'sofa' && Math.random() < 0.2) burst('note', 3.5 * T, 9 * T - 24, 1);
    }
    if (b.t >= b.dur) { G.p.busy = null; if (b.done) b.done(); }
  }
  const tileC = (x, y) => [x * T + 16, y * T + 18];

  function plant(x, y, seed) {
    if (!hasItem(seed) || !useEnergy(1.5)) return;
    const f = S.farm[x + ',' + y];
    takeItem(seed);
    f.c = ITEMS[seed].crop; f.g = 0; f.r = false; f.w = f.w || S.weather === 'rain';
    S.needs.hygiene = Math.max(0, S.needs.hygiene - 0.5);
    S.stats.planted++;
    const [cx, cy] = tileC(x, y);
    burst('dirt', cx, cy, 8);
    Snd.plant();
    busy('plant', 0.3);
    if (!hasItem(seed)) toast(`${josa(ITEMS[seed].n, '을', '를')} 다 심었어요`);
  }
  function water(x, y) {
    if (!useEnergy(1)) return;
    S.farm[x + ',' + y].w = true;
    S.stats.watered++;
    Snd.water();
    busy('water', 0.6, null, { tx: x, ty: y });
  }
  function harvest(x, y) {
    if (!useEnergy(1)) return;
    const f = S.farm[x + ',' + y], id = f.c, cr = CROPS[id];
    addItem(id, cr.y);
    S.stats.harvest[id] = (S.stats.harvest[id] || 0) + cr.y;
    if (cr.regrow) { f.g = (cr.h - cr.regrow) * 60; f.r = false; }
    else { f.c = null; f.g = 0; f.r = false; }
    S.needs.hygiene = Math.max(0, S.needs.hygiene - 0.5);
    const [cx, cy] = tileC(x, y);
    burst('spark', cx, cy - 6, 6); burst('dirt', cx, cy, 5);
    floatText(`+${cr.y} ${ITEMS[id].n}`, cx, cy - 18);
    Snd.harvest();
    G.p.happyT = 0.6;
    busy('harvest', 0.3);
  }
  function shakeTree(k) {
    const n = S.trees[k] || 0;
    const [tx, ty] = k.split(',').map(Number);
    if (!n) { G.wob[k] = 0.6; Snd.shake(); toast('사과가 다 떨어졌어요. 내일 다시 열려요'); busy('shake', 0.4); return; }
    if (!useEnergy(2)) return;
    G.wob[k] = 1;
    Snd.shake();
    burst('leaf', tx * T + 16, ty * T - 20, 7);
    for (let i = 0; i < n; i++) burst('apple', tx * T + 16 + rnd(-14, 14), ty * T - 20, 1);
    addItem('apple', n);
    S.trees[k] = 0;
    floatText(`+${n} 사과`, tx * T + 16, ty * T - 34);
    busy('shake', 0.6);
  }
  function feedAnimal(i) {
    const a = S.animals[i], A = ANIMALS[a.kind], r = G.art[i];
    if (hasItem('feed')) takeItem('feed');
    else if (hasItem('wheat')) { takeItem('wheat'); toast('사료 대신 밀을 줬어요'); }
    else { Snd.nope(); say('아린', '사료가 없어요! 개굴 상점에서 동물 사료를 사 와야 해요.'); return; }
    a.fed = true;
    if (!a.ready) a.timer = A.h * 60;
    S.stats.fed++;
    if (r) { r.eat = 2.5; r.idle = 3; r.moving = false; }
    Snd[a.kind]();
    burst('heart', a.x, a.y - 24, 2);
    floatText('냠냠!', a.x, a.y - 40);
    busy('feed', 0.4);
  }
  function petAnimal(i, again) {
    const a = S.animals[i], r = G.art[i];
    if (!again) { a.love = Math.min(10, a.love + 1); a.petted = true; S.stats.pets++; toast(`${a.name}의 하트 ${a.love}/10`); }
    if (r) { r.hv = 90; r.idle = 2; r.moving = false; r.face = G.p.x < a.x ? -1 : 1; }
    burst('heart', a.x, a.y - 26, again ? 2 : 4);
    Snd[a.kind](); Snd.heart();
    G.p.happyT = 0.8;
    busy('pet', 0.5);
  }
  function collect(i) {
    const a = S.animals[i], A = ANIMALS[a.kind];
    let n = 1;
    if (a.love >= 6 && Math.random() < 0.35) n = 2;
    addItem(A.prod, n);
    a.ready = false;
    if (a.kind === 'sheep') a.sheared = true;
    floatText(`+${n} ${ITEMS[A.prod].n}${n > 1 ? ' (사랑 보너스!)' : ''}`, a.x, a.y - 40);
    burst('spark', a.x, a.y - 20, 5);
    Snd.pop();
    busy('collect', 0.3);
  }
  function jumpIn(x, y) {
    G.p.x = x * T + 16; G.p.y = y * T + 20;
    burst('splash', G.p.x, G.p.y - 4, 10);
  }
  function paddle() {
    if (!useEnergy(0.5)) return;
    S.needs.hygiene = Math.min(100, S.needs.hygiene + 4);
    burst('splash', G.p.x, G.p.y - 4, 12);
    Snd.splash();
    G.p.flapT = 0.5; G.p.happyT = 0.6;
    if (!G.warned.paddle) { G.warned.paddle = true; toast('첨벙첨벙! 물놀이를 하면 깨끗해져요'); }
    busy('paddle', 0.5);
  }
  function quack() {
    const p = G.p;
    if (p.busy) return;
    p.quackT = 0.35; p.flapT = 0.45;
    Snd.quack();
    floatText('꽥!', p.x + (p.dir === 'left' ? -14 : p.dir === 'right' ? 14 : 0), p.y - 50);
    if (S.scene === 'out') S.animals.forEach((a, i) => {
      const r = G.art[i];
      if (r && !r.hop && Math.hypot(a.x - p.x, a.y - p.y) < 110) r.hv = 110;
    });
  }
  function readLetter() {
    if (!S.letter.unread) { say('우편함', '편지가 없어요. 새 편지는 내일 아침에 와요.'); return; }
    const n = S.letter.n;
    const L = n < LETTERS.length ? LETTERS[n] : LETTER_EXTRA[(n - LETTERS.length) % LETTER_EXTRA.length];
    S.letter.unread = false; S.letter.n++; S.stats.letters++;
    const gifts = [];
    for (const [k, v] of Object.entries(L.gift || {})) {
      if (k === 'coins') { S.coins += v; gifts.push(`${v}코인`); }
      else { addItem(k, v); gifts.push(`${ITEMS[k].n} ${v}개`); }
    }
    Snd.chime();
    say(`편지 · ${L.from}`, L.text);
    if (gifts.length) say('선물', `편지 봉투 안에 ${josa(gifts.join(', '), '이', '가')} 들어 있었어요!`);
  }
  function visitShop() {
    if (!shopOpen()) { say('개굴 아저씨', '쿨… 쿨… (개굴 아저씨가 자고 있어요. 상점은 아침 8시부터 저녁 8시까지 열어요.)'); return; }
    Snd.pop();
    if (!S.stats.shop) {
      S.stats.shop++;
      say('개굴 아저씨', '개굴! 어서 와요, 아린이. 씨앗과 사료도 팔고, 동물 친구도 데려다줄게요. 키운 것과 요리는 내가 사 줄게요!', { then: () => openPanel('shop') });
      return;
    }
    S.stats.shop++;
    openPanel('shop');
  }
  function useToilet() {
    if (S.needs.bladder < 20) { say('아린', '아직 화장실에 안 가도 괜찮아요.'); return; }
    busy('toilet', 2.4, () => {
      S.needs.bladder = 0;
      simulate(10, false);
      Snd.flush();
      S.washDue = S.min + 90;
      toast('시원해요! 이제 세면대에서 손을 씻어요');
    });
  }
  function washHands() {
    Snd.bubble();
    busy('wash', 1.4, () => {
      S.needs.hygiene = Math.min(100, S.needs.hygiene + 10);
      simulate(5, false);
      if (S.washDue && S.min <= S.washDue) {
        S.needs.hygiene = Math.min(100, S.needs.hygiene + 8);
        S.stats.wash++; S.washDue = 0; G.p.happyT = 1.2;
        toast('손 씻기 최고! 깨끗한 오리 습관이에요');
        Snd.heart();
      } else toast('뽀득뽀득 손을 씻었어요');
    });
  }
  function takeBath() {
    Snd.splash();
    busy('bath', 3.2, () => {
      S.needs.hygiene = 100;
      S.needs.energy = Math.min(100, S.needs.energy + 6);
      simulate(40, false);
      G.p.happyT = 1.5;
      toast('목욕 끝! 반짝반짝 깨끗해요');
      Snd.chime();
    });
  }
  function restSofa() {
    if (S.needs.energy >= 96) { say('아린', '지금은 기운이 넘쳐요!'); return; }
    busy('sofa', 2, () => {
      S.needs.energy = Math.min(100, S.needs.energy + 10);
      simulate(30, false);
      toast('소파에서 쉬었어요 (기력 +10)');
    });
  }
  function waterPot() {
    burst('drop', 14.5 * T, 4 * T + 8, 6);
    burst('spark', 14.5 * T, 4 * T - 4, 3);
    Snd.water();
    toast('화분이 싱그러워졌어요');
    busy('pot', 0.4);
  }
  function toggleRadio() {
    S.music = !S.music;
    Snd.init();
    Snd.setMusic(S.music);
    toast(S.music ? '라디오에서 노래가 흘러나와요' : '라디오를 껐어요');
  }
  function cook(id) {
    const r = RECIPES.find(x => x.id === id);
    if (!r) return;
    for (const [k, n] of Object.entries(r.need)) if (!hasItem(k, n)) { Snd.nope(); return; }
    for (const [k, n] of Object.entries(r.need)) takeItem(k, n);
    closePanel();
    Snd.sizzle();
    busy('cook', 2.2, () => {
      addItem(id, 1);
      S.stats.cooked++;
      const first = !S.stats.dishes[id];
      S.stats.dishes[id] = (S.stats.dishes[id] || 0) + 1;
      simulate(30, false);
      Snd.chime();
      G.p.happyT = 1.2;
      floatText(`${ITEMS[id].n} 완성!`, G.p.x, G.p.y - 52);
      if (first) toast('요리 도감에 새 요리가 생겼어요!');
    });
  }
  function eat(id) {
    const it = ITEMS[id];
    if (!it || !it.food || !hasItem(id)) return;
    if (S.needs.hunger >= 97) { toast('배가 불러요!'); Snd.nope(); return; }
    takeItem(id);
    S.needs.hunger = Math.min(100, S.needs.hunger + it.food);
    S.needs.energy = Math.min(100, S.needs.energy + (it.en || 0));
    S.needs.bladder = Math.min(100, S.needs.bladder + it.food * 0.22 + (it.drink ? 12 : 0));
    simulate(10, false);
    Snd.munch();
    G.p.happyT = 1.2;
    toast(`${josa(it.n, '을', '를')} 먹었어요 (배부름 +${it.food})`);
    refreshPanel();
  }
  function goSleep(full) {
    closePanel();
    Snd.snore();
    busy('sleep', 1.6, () => {
      G.p.busy = { type: 'sleep', t: 0, dur: 1e9, pt: 0 };
      fadeTo(() => doSleep(full), () => {
        G.p.busy = null;
        placeAfterWake();
        G.p.happyT = 1.5;
        if (full) morningNote(); else toast('낮잠을 잤어요 (기력 +30)');
      });
    });
  }
  function doSleep(full) {
    if (full) {
      const mins = Math.max(60, 1800 - S.min);
      simulate(mins, true);
      S.needs.energy = clamp(S.needs.energy + mins / 60 * 12, 0, 100);
      S.day++; S.min = 360;
      newDay();
      S.stats.slept++;
      save(true);
    } else {
      simulate(120, true);
      S.needs.energy = Math.min(100, S.needs.energy + 30);
    }
  }
  function passOut(msg) {
    G.p.busy = { type: 'faint', t: 0, dur: 1e9, pt: 0 };
    closePanel();
    fadeTo(() => { placeAfterWake(); G.p.busy = { type: 'faint', t: 0, dur: 1e9, pt: 0 }; doSleep(true); }, () => {
      G.p.busy = null;
      placeAfterWake();
      say('아린', msg);
      morningNote();
    });
  }
  function morningNote() {
    const w = S.weather === 'rain' ? '오늘은 비가 와요. 작물에 물을 안 줘도 쑥쑥 자라요.' : '오늘은 해가 쨍쨍한 맑은 날이에요.';
    say('아린', `${S.day}일째 아침이에요! ${w} 우편함에 새 편지가 와 있어요.`);
  }

  // ---------------- 무엇과 마주 보고 있나 ----------------
  function tileTarget(x, y, label, act, lyOff = 0) {
    return { label, act, tile: [x, y], lx: x * T + 16, ly: y * T - 2 + lyOff };
  }
  function farmTarget(x, y) {
    const f = S.farm[x + ',' + y];
    if (!f) return null;
    if (!f.c) {
      const seed = currentSeed();
      if (!seed) return tileTarget(x, y, '씨앗이 없어요', () => say('아린', '씨앗이 없어요. 개굴 상점에서 씨앗을 사 와요!'));
      return tileTarget(x, y, `${ITEMS[seed].n} 심기`, () => plant(x, y, seed));
    }
    if (f.r) return tileTarget(x, y, `${ITEMS[f.c].n} 수확하기`, () => harvest(x, y));
    if (!f.w && S.weather !== 'rain') return tileTarget(x, y, '물 주기', () => water(x, y));
    const pct = Math.floor(f.g / (CROPS[f.c].h * 60) * 100);
    return tileTarget(x, y, `${ITEMS[f.c].n} 자라는 중 ${pct}%`, () => toast(`물을 먹고 쑥쑥 자라는 중이에요 (${pct}%)`));
  }
  function animalTarget(i) {
    const a = S.animals[i], A = ANIMALS[a.kind];
    const base = { animal: i, lx: a.x, ly: a.y - (a.kind === 'cow' ? 46 : a.kind === 'sheep' ? 34 : 30) };
    if (a.ready) return Object.assign(base, { label: `${a.name}: ${A.verb}`, act: () => collect(i) });
    if (!a.fed) return Object.assign(base, { label: `${a.name}에게 먹이 주기`, act: () => feedAnimal(i) });
    if (!a.petted) return Object.assign(base, { label: `${a.name} 쓰다듬기`, act: () => petAnimal(i, false) });
    return Object.assign(base, { label: `${a.name} · 선물까지 ${Math.max(1, Math.ceil(a.timer / 60))}시간`, act: () => petAnimal(i, true) });
  }
  const INDOOR = {
    B: () => ['침대에 눕기', () => openPanel('bed')],
    O: () => ['옷장 열기', () => openPanel('closet')],
    Y: () => [S.music ? '라디오 끄기' : '라디오 켜기', toggleRadio],
    C: () => ['요리하기', () => openPanel('cook')],
    K: () => ['요리하기', () => openPanel('cook')],
    R: () => ['냉장고 열기', () => openPanel('eat', '냉장고')],
    E: () => ['식탁에서 먹기', () => openPanel('eat', '식탁')],
    L: () => ['화장실 가기', useToilet],
    N: () => ['손 씻기', washHands],
    U: () => ['목욕하기', takeBath],
    F: () => ['소파에서 쉬기', restSofa],
    P: () => ['화분에 물 주기', waterPot],
  };
  function getTarget() {
    const p = G.p;
    const [dx, dy] = DIRV[p.dir];
    const tx = Math.floor(p.x / T), ty = Math.floor((p.y - 4) / T);
    const ax = tx + dx, ay = ty + dy;
    if (S.scene === 'out') {
      if (p.swim) return { label: '물장구 치기', act: paddle, lx: p.x, ly: p.y - 44 };
      const fx = p.x + dx * 18, fy = p.y - 6 + dy * 18;
      let best = -1, bd = 24;
      S.animals.forEach((a, i) => {
        const d = Math.hypot(a.x - fx, a.y - 8 - fy) - (a.kind === 'cow' ? 8 : 0);
        if (d < bd) { bd = d; best = i; }
      });
      if (best >= 0) return animalTarget(best);
      const ch = tileAt('out', ax, ay);
      if (ch === 's') return farmTarget(ax, ay);
      if (ch === 'A') { const k = ax + ',' + ay; return tileTarget(ax, ay, (S.trees[k] || 0) ? '사과나무 흔들기' : '사과나무', () => shakeTree(k), -52); }
      if (ch === 'M') return tileTarget(ax, ay, S.letter.unread ? '편지 읽기' : '우편함', readLetter, -10);
      if (ch === 'S') return { label: shopOpen() ? '개굴 상점' : '개굴 상점 (준비 중)', act: visitShop, lx: 23 * T, ly: 16 * T + 6 };
      if (ch === 'D' || (ch === 'H' && ay === 5)) return { label: '집에 들어가기', act: enterHouse, lx: 14.5 * T, ly: 4.6 * T };
      if (ch === 'c') return tileTarget(ax, ay, '닭장', () => say('아린', '닭들이 쉬는 작은 닭장이에요. 꼬꼬댁!'), -34);
      if (ch === 'w') return tileTarget(ax, ay, '연못에 뛰어들기', () => jumpIn(ax, ay));
      return null;
    }
    const ch = tileAt('in', ax, ay);
    const fn = INDOOR[ch];
    if (!fn) return null;
    const [label, act] = fn();
    return tileTarget(ax, ay, label, act, { R: -26, O: -24, Y: -8, C: -8, K: -8, N: -30 }[ch] || 0);
  }
  function doAction() {
    if (G.ui.title) return;
    if (G.ui.dialog) { advanceDialog(); return; }
    if (G.ui.panel || G.p.busy || G.fade) return;
    const tg = getTarget();
    if (tg && tg.act) tg.act(); else quack();
  }

  // ---------------- 움직임 ----------------
  function updatePlayer(dt) {
    const p = G.p, k = G.keys;
    let ix = (k.right ? 1 : 0) - (k.left ? 1 : 0), iy = (k.down ? 1 : 0) - (k.up ? 1 : 0);
    if (G.joy.active) { ix += G.joy.x; iy += G.joy.y; }
    const len = Math.hypot(ix, iy);
    if (len > 0.15) {
      if (len > 1) { ix /= len; iy /= len; }
      if (Math.abs(ix) > Math.abs(iy) * 1.05) p.dir = ix > 0 ? 'right' : 'left';
      else if (iy) p.dir = iy > 0 ? 'down' : 'up';
      let sp = p.swim ? 64 : 96;
      if (S.needs.energy < 15) sp *= 0.6;
      const mx = ix * sp * dt, my = iy * sp * dt;
      const bigX = Math.abs(ix) > 0.3, bigY = Math.abs(iy) > 0.3;
      if (mx) { if (canStand(p.x + mx, p.y)) p.x += mx; else if (!bigY) slide(0, mx); }
      if (my) { if (canStand(p.x, p.y + my)) p.y += my; else if (!bigX) slide(1, my); }
      p.moving = true;
      p.walk += dt * (p.swim ? 7 : 13);
    } else p.moving = false;
    const ch = tileAt(S.scene, Math.floor(p.x / T), Math.floor((p.y - 3) / T));
    const sw = S.scene === 'out' && ch === 'w';
    if (sw !== p.swim) {
      burst('splash', p.x, p.y - 4, 8);
      Snd.splash();
      if (sw && !G.warned.swim) { G.warned.swim = true; toast('첨벙! 아린이는 수영을 잘해요'); }
    }
    p.swim = sw;
    if (S.scene === 'out' && ch === 'D') enterHouse();
    else if (S.scene === 'in' && ch === 'D') exitHouse();
  }
  // 벽 모서리에 걸리면 살짝 옆으로 비켜 줌
  function slide(axis, d) {
    const p = G.p, step = Math.abs(d) + 0.4;
    for (let k = 1; k <= 12; k++) for (const s of [-1, 1]) {
      const ok = axis === 1 ? canStand(p.x + s * k, p.y + d) : canStand(p.x + d, p.y + s * k);
      if (!ok) continue;
      if (axis === 1) { const nx = p.x + s * Math.min(k, step); if (canStand(nx, p.y)) p.x = nx; }
      else { const ny = p.y + s * Math.min(k, step); if (canStand(p.x, ny)) p.y = ny; }
      return;
    }
  }
  function updateAnimals(dt) {
    S.animals.forEach((a, i) => {
      let r = G.art[i];
      if (!r) r = G.art[i] = { tx: a.x, ty: a.y, idle: rnd(0, 2), walk: 0, moving: false, face: Math.random() < 0.5 ? -1 : 1, hop: 0, hv: 0, peckT: 0, eat: 0 };
      if (r.idle > 0) {
        r.idle -= dt; r.moving = false;
        if (r.idle <= 0) { r.tx = rnd(PEN.x0, PEN.x1); r.ty = rnd(PEN.y0, PEN.y1); }
        if (a.kind === 'chicken' && r.peckT <= 0 && Math.random() < dt * 0.6) r.peckT = 0.9;
      } else {
        const dx = r.tx - a.x, dy = r.ty - a.y, d = Math.hypot(dx, dy);
        const sp = a.kind === 'chicken' ? 22 : a.kind === 'cow' ? 13 : 16;
        if (d < 2) r.idle = rnd(1.5, 5);
        else {
          a.x += dx / d * sp * dt; a.y += dy / d * sp * dt;
          if (Math.abs(dx) > 0.5) r.face = dx > 0 ? 1 : -1;
          r.moving = true; r.walk += dt * 10;
        }
      }
      a.x = clamp(a.x, PEN.x0, PEN.x1); a.y = clamp(a.y, PEN.y0, PEN.y1);
      if (r.hv || r.hop > 0) { r.hv -= 420 * dt; r.hop += r.hv * dt; if (r.hop <= 0) { r.hop = 0; r.hv = 0; } }
      r.peckT = Math.max(0, r.peckT - dt);
      r.eat = Math.max(0, r.eat - dt);
    });
  }

  // ---------------- 파티클 ----------------
  const PT = {
    dirt: () => ({ vx: rnd(-40, 40), vy: rnd(-90, -40), g: 300, life: 0.5, size: rnd(1.5, 2.6), col: pick(['#8B5A3C', '#A9744A', '#6B4129']) }),
    drop: () => ({ vx: rnd(-20, 20), vy: rnd(-40, 10), g: 300, life: 0.45, size: rnd(1.2, 2), col: '#7FD3F5' }),
    splash: () => ({ vx: rnd(-50, 50), vy: rnd(-110, -60), g: 320, life: 0.6, size: rnd(1.5, 2.8), col: '#D3F2FC' }),
    apple: () => ({ vx: rnd(-20, 20), vy: rnd(-30, 0), g: 380, life: 0.55, size: 3.6, col: '#E8423A' }),
    heart: () => ({ vx: rnd(-18, 18), vy: rnd(-40, -25), g: 0, life: 1.1, size: rnd(0.9, 1.3) }),
    spark: () => ({ vx: rnd(-50, 50), vy: rnd(-60, -10), g: 60, life: 0.7, size: rnd(2.5, 4) }),
    leaf: () => ({ vx: rnd(-35, 35), vy: rnd(-20, 25), g: 40, life: 1.4, size: 1, rot: rnd(0, 6), col: pick(['#5AA548', '#7FC25F', '#3F8536']) }),
    bubble: () => ({ vx: rnd(-10, 10), vy: rnd(-30, -15), g: 0, life: 1.2, size: rnd(2, 4.5) }),
    steam: () => ({ vx: rnd(-6, 6), vy: rnd(-22, -14), g: 0, life: 1.4, size: rnd(3, 5), grow: 4 }),
    smoke: () => ({ vx: rnd(4, 9), vy: rnd(-16, -10), g: 0, life: 2.6, size: rnd(4, 6), grow: 3 }),
    z: () => ({ vx: rnd(6, 12), vy: -14, g: 0, life: 1.8, size: rnd(9, 12) }),
    note: () => ({ vx: rnd(-8, 8), vy: -16, g: 0, life: 1.8, size: 11, col: pick(['#FF5FA2', '#4A90E2', '#5DBB4A']) }),
    ring: () => ({ vx: 0, vy: 0, g: 0, life: 0.8, size: 1.5, grow: 12 }),
    puddle: () => ({ vx: 0, vy: 0, g: 0, life: 4, size: 12 }),
  };
  function burst(type, x, y, n = 1) {
    for (let i = 0; i < n; i++) {
      const q = Object.assign({ type, x: x + rnd(-3, 3), y: y + rnd(-2, 2) }, PT[type]());
      q.max = q.life;
      G.parts.push(q);
    }
    if (G.parts.length > 400) G.parts.splice(0, G.parts.length - 400);
  }
  function floatText(text, x, y) { G.floats.push({ text, x, y, life: 1.4 }); }
  function updateParts(dt) {
    for (const q of G.parts) {
      q.life -= dt;
      q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.rot != null) q.rot += dt * 3;
      if (q.grow) q.size += q.grow * dt;
    }
    G.parts = G.parts.filter(q => q.life > 0);
    for (const f of G.floats) { f.life -= dt; f.y -= 18 * dt; }
    G.floats = G.floats.filter(f => f.life > 0);
  }
  function initAmbient() {
    G.bugs = Array.from({ length: 4 }, () => ({ x: rnd(3 * T, 27 * T), y: rnd(6 * T, 20 * T), vx: 0, vy: 0, ph: rnd(0, 6), col: pick(['#FFFFFF', '#FFB3C7', '#FFE066', '#B8D8FF']) }));
    G.flies = Array.from({ length: 14 }, () => ({ x: rnd(2 * T, 28 * T), y: rnd(3 * T, 20 * T), ph: rnd(0, 6) }));
    G.drops = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(0.6, 1) }));
  }
  function updateAmbient(dt) {
    if (S.scene !== 'out') {
      if (S.music) { G.noteT -= dt; if (G.noteT <= 0) { G.noteT = 0.9; burst('note', 6 * T + 12, T - 4, 1); } }
      return;
    }
    G.smokeT -= dt;
    if (G.smokeT <= 0) {
      G.smokeT = 0.5;
      const h = (S.min / 60) % 24;
      if ((h >= 6 && h < 9) || (h >= 17 && h < 21)) burst('smoke', 12 * T + 125, 2 * T - 18, 1);
    }
    for (const b of G.bugs) {
      b.ph += dt * 14;
      b.vx = clamp(b.vx + rnd(-70, 70) * dt, -26, 26); b.vy = clamp(b.vy + rnd(-70, 70) * dt, -18, 18);
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < 2 * T || b.x > 28 * T) b.vx *= -1;
      if (b.y < 3 * T || b.y > 20 * T) b.vy *= -1;
      b.x = clamp(b.x, 2 * T, 28 * T); b.y = clamp(b.y, 3 * T, 20 * T);
    }
    for (const f of G.flies) { f.ph += dt; f.x += Math.cos(f.ph * 0.7) * 9 * dt; f.y += Math.sin(f.ph * 1.1) * 7 * dt; }
    if (S.weather === 'rain') {
      for (const d of G.drops) { d.y += dt * 1.5 * d.s; d.x -= dt * 0.2 * d.s; if (d.y > 1) { d.y -= 1; d.x = Math.random(); } if (d.x < 0) d.x += 1; }
      G.ringT -= dt;
      if (G.ringT <= 0) { G.ringT = 0.07; burst('ring', G.cam.x + rnd(0, G.view.w), G.cam.y + rnd(0, G.view.h), 1); }
    }
  }

  // ---------------- 카메라 ----------------
  function camTarget() {
    // 집 안에서는 위쪽 벽 장식이 상태 표시에 가리지 않도록 조금 더 위까지 보여 줘요
    const m = MAPS[S.scene], top = S.scene === 'in' ? -30 : 0;
    const W = m.w * T, H = m.h * T - top, { w, h } = G.view;
    return [W <= w ? (W - w) / 2 : clamp(G.p.x - w / 2, 0, W - w), top + (H <= h ? (H - h) / 2 : clamp(G.p.y - 16 - h / 2 - top, 0, H - h))];
  }
  function snapCam() { const [x, y] = camTarget(); G.cam.x = x; G.cam.y = y; }
  function updateCam(dt) {
    const [x, y] = camTarget(), k = Math.min(1, dt * 8);
    G.cam.x += (x - G.cam.x) * k; G.cam.y += (y - G.cam.y) * k;
  }

  // ---------------- 그리기 ----------------
  function duckOpts(extra) {
    const p = G.p;
    return Object.assign({ t: G.t, dir: p.dir, moving: p.moving, walk: p.walk, quack: p.quackT > 0, blink: G.t % 3.7 < 0.12, acc: S.acc.wear,
      swim: p.swim && S.scene === 'out', flap: p.flapT > 0, happy: p.happyT > 0, sleepy: S.needs.energy < 20 && !p.moving }, extra);
  }
  function drawCan(c) {
    const p = G.p, [dx, dy] = DIRV[p.dir];
    c.save();
    c.translate(p.x + dx * 14, p.y - 12 + dy * 6);
    if (dx < 0) c.scale(-1, 1);
    c.rotate(0.5);
    Art.rr(c, -6, -5, 12, 10, 3); Art.paint(c, '#5BB4E5', '#2F78B0', 1);
    c.strokeStyle = '#2F78B0'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(5, -2); c.lineTo(11, -6); c.stroke();
    c.beginPath(); c.arc(-1, -6, 4, Math.PI, 0); c.stroke();
    c.restore();
  }
  function drawPlayer(c) {
    const p = G.p, b = p.busy;
    if (b && (b.type === 'sleep' || b.type === 'bath' || b.type === 'faint')) return;
    Art.duck(c, p.x, p.y, duckOpts());
    if (b && b.type === 'water') drawCan(c);
  }
  function bubble(c, x, y, fill) {
    Art.rr(c, x - 10, y - 10, 20, 19, 8); c.fillStyle = fill; c.fill();
    c.strokeStyle = '#B9946A'; c.lineWidth = 1; c.stroke();
    c.beginPath(); c.moveTo(x - 3, y + 8.4); c.lineTo(x, y + 13); c.lineTo(x + 3, y + 8.4); c.closePath(); c.fillStyle = fill; c.fill();
  }
  function drawAnimal(c, a, i) {
    const r = G.art[i] || {};
    Art.animal(c, a.kind, a.x, a.y, { face: r.face || 1, t: G.t + i, moving: r.moving, walk: r.walk || 0, peck: r.peckT > 0, hop: r.hop || 0, eat: r.eat > 0, sheared: a.sheared });
  }
  function drawAnimalBubble(c, a, i) {
    const r = G.art[i] || {};
    let icon = null;
    if (a.ready) icon = ANIMALS[a.kind].prod; else if (!a.fed) icon = 'feed';
    if (!icon) return;
    const top = a.kind === 'cow' ? 42 : a.kind === 'sheep' ? 30 : 26;
    const x = a.x + (a.kind === 'cow' ? (r.face || 1) * 9 : 0), y = a.y - top - 12 - (r.hop || 0) + Math.sin(G.t * 3 + i) * 1.2;
    bubble(c, x, y, a.ready ? '#FFFFFF' : 'rgba(255,255,255,0.78)');
    c.save(); c.translate(x, y - 0.5); c.scale(0.42, 0.42); Art.drawIcon(c, icon); c.restore();
  }
  function drawEmote(c) {
    const p = G.p;
    if (p.busy || G.ui.title) return;
    const n = S.needs;
    if (n.hygiene <= 25) {
      for (let i = 0; i < 2; i++) {
        const a = G.t * 5 + i * Math.PI;
        Art.circ(c, p.x + Math.cos(a) * 14, p.y - 30 + Math.sin(a * 1.3) * 6, 1.3); c.fillStyle = '#3A3A3A'; c.fill();
      }
    }
    let k = null;
    if (n.bladder >= 80) k = 'toilet'; else if (n.hunger <= 20) k = 'food'; else if (n.energy <= 20) k = 'sleep'; else if (n.hygiene <= 20) k = 'dirty';
    if (!k) return;
    const x = p.x + 15, y = p.y - 52 + Math.sin(G.t * 4) * 1.5 + (p.swim ? 8 : 0);
    bubble(c, x, y, '#FFFFFF');
    c.save(); c.translate(x, y);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (k === 'toilet') {
      c.fillStyle = '#4FA3E0'; c.beginPath(); c.moveTo(-1, -6); c.quadraticCurveTo(4, 1, -1, 5); c.quadraticCurveTo(-6, 1, -1, -6); c.fill();
      c.fillStyle = '#E8505B'; c.font = '10px Jua, sans-serif'; c.fillText('!', 5.5, -2);
    } else if (k === 'food') { c.scale(0.42, 0.42); Art.drawIcon(c, 'apple'); }
    else if (k === 'sleep') { c.fillStyle = '#4A6FD0'; c.font = '10px Jua, sans-serif'; c.fillText('Zz', 0, 0.5); }
    else {
      c.strokeStyle = '#7BAF3A'; c.lineWidth = 1.4;
      for (const dx of [-3.5, 0, 3.5]) { c.beginPath(); c.moveTo(dx, 5); c.quadraticCurveTo(dx - 2.5, 2, dx, -1); c.quadraticCurveTo(dx + 2.5, -3, dx, -6); c.stroke(); }
    }
    c.restore();
  }
  function drawBug(c, b) {
    const f = Math.abs(Math.sin(b.ph));
    c.save(); c.translate(b.x, b.y - 18);
    c.fillStyle = b.col; c.strokeStyle = 'rgba(80,60,40,0.5)'; c.lineWidth = 0.6;
    for (const s of [-1, 1]) {
      Art.ell(c, s * 3 * f, -1, 3 * f + 0.5, 2.6, s * 0.4); c.fill(); c.stroke();
      Art.ell(c, s * 2.2 * f, 2, 2 * f + 0.4, 1.8, s * 0.3); c.fill();
    }
    c.fillStyle = '#4A3424'; c.fillRect(-0.6, -2.5, 1.2, 5.5);
    c.restore();
  }
  function drawParts(c) {
    for (const q of G.parts) {
      const a = Math.min(1, q.life / q.max * 1.6);
      c.globalAlpha = a;
      switch (q.type) {
        case 'dirt': case 'drop': case 'splash': case 'apple':
          Art.circ(c, q.x, q.y, q.size); c.fillStyle = q.col; c.fill(); break;
        case 'heart': Art.heart(c, q.x, q.y, q.size, '#FF5F8F'); break;
        case 'spark': Art.star(c, q.x, q.y, q.size * (0.6 + Math.sin(q.life * 20) * 0.4), '#FFF3A0'); break;
        case 'leaf': c.save(); c.translate(q.x, q.y); c.rotate(q.rot); Art.ell(c, 0, 0, 3.2, 1.6); c.fillStyle = q.col; c.fill(); c.restore(); break;
        case 'bubble': Art.circ(c, q.x + Math.sin(q.life * 8) * 2, q.y, q.size); c.fillStyle = 'rgba(255,255,255,0.45)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 0.8; c.stroke(); break;
        case 'steam': Art.circ(c, q.x, q.y, q.size); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fill(); break;
        case 'smoke': Art.circ(c, q.x, q.y, q.size); c.fillStyle = 'rgba(235,235,235,0.6)'; c.fill(); break;
        case 'z': c.fillStyle = '#5A7BD8'; c.font = `${q.size}px Jua, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Z', q.x, q.y); break;
        case 'note': c.fillStyle = q.col; c.font = `${q.size}px Jua, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♪', q.x + Math.sin(q.life * 4) * 3, q.y); break;
        case 'ring': c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 0.9; Art.ell(c, q.x, q.y, q.size, q.size * 0.4); c.stroke(); break;
        case 'puddle': c.fillStyle = 'rgba(250,222,96,0.55)'; Art.ell(c, q.x, q.y + 2, q.size + 4, q.size * 0.4); c.fill(); break;
      }
    }
    c.globalAlpha = 1;
  }
  function drawFloats(c) {
    c.save();
    c.font = '11px Jua, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const f of G.floats) {
      c.globalAlpha = Math.min(1, f.life / 0.5);
      c.lineWidth = 3; c.strokeStyle = 'rgba(74,52,36,0.85)'; c.strokeText(f.text, f.x, f.y);
      c.fillStyle = '#FFFFFF'; c.fillText(f.text, f.x, f.y);
    }
    c.restore();
  }
  function drawPrompt(c) {
    const tg = G.target;
    if (!tg) return;
    c.save();
    c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 1.6; c.setLineDash([4, 3]); c.lineDashOffset = -G.t * 10;
    if (tg.tile) { const [x, y] = tg.tile; Art.rr(c, x * T + 2, y * T + 2, T - 4, T - 4, 7); c.stroke(); }
    if (tg.animal != null) { const a = S.animals[tg.animal]; if (a) { Art.ell(c, a.x, a.y, a.kind === 'cow' ? 20 : 13, a.kind === 'cow' ? 7 : 5); c.stroke(); } }
    c.setLineDash([]);
    c.font = '11px Jua, sans-serif';
    const w = c.measureText(tg.label).width + 26, h = 18;
    const lx = clamp(tg.lx - w / 2, G.cam.x + 4, G.cam.x + G.view.w - w - 4);
    const ly = clamp(tg.ly - h, G.cam.y + 60, G.cam.y + G.view.h - h - 30);
    Art.rr(c, lx, ly, w, h, 9); c.fillStyle = 'rgba(255,250,238,0.96)'; c.fill();
    c.strokeStyle = '#B9773F'; c.lineWidth = 1.2; c.stroke();
    Art.circ(c, lx + 10, ly + h / 2, 6.5); c.fillStyle = '#FF8A2A'; c.fill();
    c.textBaseline = 'middle';
    c.fillStyle = '#FFFFFF'; c.font = '9px Jua, sans-serif'; c.textAlign = 'center'; c.fillText('A', lx + 10, ly + h / 2 + 0.5);
    c.fillStyle = '#4A3424'; c.font = '11px Jua, sans-serif'; c.textAlign = 'left'; c.fillText(tg.label, lx + 19, ly + h / 2 + 0.5);
    c.restore();
  }

  function drawOut(c, x0, x1, y0, y1) {
    const m = MAPS.out, t = G.t, dk = darkness(S.min), rain = S.weather === 'rain';
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const ch = m.rows[ty][tx];
      Art.grassTile(c, tx, ty);
      if (ch === '.') Art.grassDecor(c, tx, ty);
      else if (ch === '=' || ch === 'g' || ch === 'D') Art.pathTile(c, m, tx, ty);
      else if (ch === 's') { const f = S.farm[tx + ',' + ty]; Art.soilTile(c, tx, ty, !!f && (f.w || rain)); }
    }
    Art.pondDetails(c, 6 * T, 17.5 * T + 2, t);
    for (const k in S.farm) {
      const f = S.farm[k];
      if (!f.c) continue;
      const [tx, ty] = k.split(',').map(Number);
      if (tx < x0 || tx > x1 || ty < y0 || ty > y1) continue;
      const st = f.r ? 4 : Math.min(3, Math.floor(f.g / (CROPS[f.c].h * 60) * 4));
      Art.crop(c, f.c, st, f.r, tx * T + 16, ty * T + 25, t);
    }
    for (const q of G.parts) if (q.type === 'puddle') { c.fillStyle = 'rgba(250,222,96,0.5)'; Art.ell(c, q.x, q.y + 2, 16, 5); c.fill(); }
    const objs = [];
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const ch = m.rows[ty][tx];
      if (ch === 'T') objs.push([ty * T + T, () => Art.bush(c, tx, ty)]);
      else if (ch === 'A') { const k = tx + ',' + ty; objs.push([ty * T + T - 2, () => Art.appleTree(c, tx, ty, S.trees[k] || 0, G.wob[k] || 0, t)]); }
      else if (ch === 'f') objs.push([ty * T + 26, () => Art.fence(c, m, tx, ty)]);
      else if (ch === 'l') objs.push([ty * T + 28, () => Art.lamp(c, tx, ty, dk > 0.15)]);
      else if (ch === 'M') objs.push([ty * T + 28, () => Art.mailbox(c, tx, ty, S.letter.unread, t)]);
    }
    objs.push([6 * T, () => Art.house(c, 12 * T, 2 * T, dk > 0.15, t)]);
    objs.push([8 * T + 30, () => Art.coop(c, 25 * T, 8 * T)]);
    objs.push([18 * T, () => Art.stall(c, 21 * T, 16 * T, shopOpen(), t, G.t % 4.3 < 0.15)]);
    S.animals.forEach((a, i) => objs.push([a.y, () => drawAnimal(c, a, i)]));
    objs.push([G.p.y, () => drawPlayer(c)]);
    objs.sort((a, b) => a[0] - b[0]);
    for (const o of objs) o[1]();
    S.animals.forEach((a, i) => drawAnimalBubble(c, a, i));
    if (!rain && dk < 0.3) for (const b of G.bugs) drawBug(c, b);
  }
  function drawIn(c, x0, x1, y0, y1) {
    const m = MAPS.in, t = G.t, rain = S.weather === 'rain', b = G.p.busy;
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const ch = m.rows[ty][tx];
      if (ch === 'W' || ch === 'I' || ch === 'D') Art.wallIn(c, m, tx, ty); else Art.floorIn(c, tx, ty);
    }
    Art.rug(c, 6 * T, 5.6 * T);
    Art.rr(c, 11.15 * T, 8.2 * T, 42, 14, 6); c.fillStyle = '#FFB3C7'; c.fill();
    Art.pictureIn(c, 1.55 * T, 1);
    Art.clockIn(c, 5.5 * T, 13, S.min);
    Art.windowIn(c, 7.4 * T, 5, 1.8 * T, 16, S.min, rain);
    Art.windowIn(c, 10.35 * T, 4, 1.3 * T, 14, S.min, rain);
    for (const q of G.parts) if (q.type === 'puddle') { c.fillStyle = 'rgba(250,222,96,0.5)'; Art.ell(c, q.x, q.y + 2, 16, 5); c.fill(); }
    const objs = [];
    const add = (y, f) => objs.push([y, f]);
    const sleeping = b && (b.type === 'sleep' || b.type === 'faint');
    add(3 * T, () => Art.bed(c, T, T, sleeping, S.acc.wear, t));
    add(2 * T, () => Art.wardrobe(c, 4 * T, T));
    add(2 * T, () => Art.radio(c, 6 * T, T, S.music, t));
    add(2 * T, () => Art.counter(c, 10 * T, T));
    add(2 * T, () => Art.stove(c, 12 * T, T, b && b.type === 'cook', t));
    add(2 * T, () => Art.fridge(c, 14 * T, T));
    add(4 * T, () => Art.table(c, 10 * T, 3 * T));
    add(5 * T, () => Art.plant(c, 14 * T, 4 * T, t));
    add(11 * T, () => Art.plant(c, T, 10 * T, t));
    add(8 * T, () => Art.toilet(c, 11 * T, 7 * T));
    add(8 * T, () => Art.sinkBath(c, 14 * T, 7 * T));
    add(11 * T, () => Art.bathtub(c, 13 * T, 9 * T, b && b.type === 'bath', S.acc.wear, t));
    add(10 * T, () => Art.sofa(c, 2 * T, 9 * T));
    if (b && b.type === 'toilet') add(8 * T + 1, () => { Art.duck(c, 11.5 * T, 7 * T + 20, duckOpts({ dir: 'down', moving: false, sit: true, happy: b.t > 1.4 })); Art.toiletFront(c, 11 * T, 7 * T); });
    else if (b && b.type === 'sofa') add(10 * T + 1, () => Art.duck(c, 3.5 * T, 9 * T + 16, duckOpts({ dir: 'down', moving: false, sit: true, happy: true })));
    else add(G.p.y, () => drawPlayer(c));
    objs.sort((a, b2) => a[0] - b2[0]);
    for (const o of objs) o[1]();
  }
  function drawNight(c, dk, cx, cy, s) {
    const W = cv.width, H = cv.height;
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, W, H);
    lctx.fillStyle = `rgba(16,22,64,${dk})`;
    lctx.fillRect(0, 0, W, H);
    lctx.globalCompositeOperation = 'destination-out';
    const lamps = [[13 * T + 16, 6 * T - 13, 74], [9 * T + 16, 12 * T - 13, 74], [21 * T + 16, 14 * T - 13, 74]];
    const lights = [[G.p.x, G.p.y - 14, 62], ...lamps, [12 * T + 34, 2 * T + 86, 50], [12 * T + 126, 2 * T + 86, 50], [14.5 * T, 2 * T + 92, 34]];
    for (const [wx, wy, r] of lights) {
      const x = (wx - cx) * s, y = (wy - cy) * s, R = r * s;
      if (x < -R || y < -R || x > W + R || y > H + R) continue;
      const g = lctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(0.5, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g; lctx.fillRect(x - R, y - R, R * 2, R * 2);
    }
    lctx.globalCompositeOperation = 'source-over';
    c.drawImage(lc, 0, 0);
    for (const [wx, wy, r] of lamps) {
      const x = (wx - cx) * s, y = (wy - cy) * s, R = r * 0.6 * s;
      if (x < -R || y < -R || x > W + R || y > H + R) continue;
      const g = c.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, `rgba(255,214,120,${0.35 * dk / 0.6})`); g.addColorStop(1, 'rgba(255,214,120,0)');
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2);
    }
    if (dk > 0.3) {
      for (const f of G.flies) {
        const x = (f.x - cx) * s, y = (f.y - cy) * s;
        if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
        const a = (Math.sin(G.t * 3 + f.ph * 7) + 1) / 2;
        c.fillStyle = `rgba(255,240,140,${0.18 * a})`; Art.circ(c, x, y, 5 * s); c.fill();
        c.fillStyle = `rgba(255,250,190,${0.5 + a * 0.5})`; Art.circ(c, x, y, 1.3 * s); c.fill();
      }
    }
  }
  function drawWeather(c, cx, cy, s) {
    const W = cv.width, H = cv.height, dk = darkness(S.min);
    if (S.scene === 'out') {
      const h = (S.min / 60) % 24;
      const warm = h >= 16.5 && h < 20 ? Math.sin((h - 16.5) / 3.5 * Math.PI) * 0.16 : h >= 5 && h < 7.5 ? Math.sin((h - 5) / 2.5 * Math.PI) * 0.12 : 0;
      if (warm > 0) { c.fillStyle = `rgba(255,140,70,${warm})`; c.fillRect(0, 0, W, H); }
      if (S.weather === 'rain') { c.fillStyle = 'rgba(60,80,110,0.18)'; c.fillRect(0, 0, W, H); }
      if (dk > 0.01) drawNight(c, dk, cx, cy, s);
      if (S.weather === 'rain') {
        c.strokeStyle = 'rgba(225,238,255,0.55)'; c.lineWidth = Math.max(1, s * 0.6); c.lineCap = 'round';
        c.beginPath();
        for (const d of G.drops) { const x = d.x * W, y = d.y * H, L = 12 * s * d.s; c.moveTo(x, y); c.lineTo(x + L * 0.18, y - L); }
        c.stroke();
      }
    } else if (dk > 0.01) {
      c.fillStyle = `rgba(40,30,90,${dk * 0.32})`; c.fillRect(0, 0, W, H);
    }
  }
  function render() {
    const { w: VW, h: VH, scale: s } = G.view, c = ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = S.scene === 'out' ? '#3F8536' : '#3B2A1F';
    c.fillRect(0, 0, cv.width, cv.height);
    const cx = Math.round(G.cam.x * s) / s, cy = Math.round(G.cam.y * s) / s;
    c.setTransform(s, 0, 0, s, -cx * s, -cy * s);
    const m = MAPS[S.scene];
    const x0 = Math.max(0, Math.floor(cx / T) - 1), x1 = Math.min(m.w - 1, Math.floor((cx + VW) / T) + 1);
    const y0 = Math.max(0, Math.floor(cy / T) - 1), y1 = Math.min(m.h - 1, Math.floor((cy + VH) / T) + 3);
    if (S.scene === 'out') drawOut(c, x0, x1, y0, y1); else drawIn(c, x0, x1, y0, y1);
    drawParts(c);
    drawEmote(c);
    drawFloats(c);
    if (!G.ui.title && !G.ui.panel && !G.ui.dialog && !G.p.busy && !G.fade) drawPrompt(c);
    c.setTransform(1, 0, 0, 1, 0, 0);
    drawWeather(c, cx, cy, s);
    const fa = fadeAlpha();
    if (fa > 0) { c.fillStyle = `rgba(20,14,30,${fa})`; c.fillRect(0, 0, cv.width, cv.height); }
  }

  // ---------------- 알림, 대화, 창 ----------------
  function toast(msg) {
    const box = $('toasts');
    const el = document.createElement('div');
    el.className = 'toast'; el.textContent = msg;
    box.prepend(el);
    while (box.children.length > 3) box.lastChild.remove();
    setTimeout(() => el.classList.add('out'), 1900);
    setTimeout(() => el.remove(), 2400);
  }
  function say(who, text, opt) {
    G.ui.queue.push(Object.assign({ who, text }, opt || {}));
    if (!G.ui.dialog) nextDialog();
  }
  function nextDialog() {
    const d = G.ui.queue.shift();
    if (!d) { G.ui.dialog = null; $('dialog').hidden = true; return; }
    G.ui.dialog = d; G.keys = {};
    $('dWho').textContent = d.who;
    $('dText').textContent = d.text;
    $('dBtns').innerHTML = d.choices ? d.choices.map((ch, i) => `<button type="button" data-i="${i}">${esc(ch.t)}</button>`).join('') : '<span class="more">▼ 눌러서 계속</span>';
    $('dialog').hidden = false;
  }
  function advanceDialog() {
    const d = G.ui.dialog;
    if (!d || d.choices) return;
    nextDialog();
    if (d.then) d.then();
  }
  function chooseDialog(i) {
    const d = G.ui.dialog;
    if (!d || !d.choices) return;
    const ch = d.choices[i];
    nextDialog();
    if (ch && ch.f) ch.f();
  }

  const PANEL = {
    shop: { title: '개굴 상점', icon: 'frog' },
    cook: { title: '부엌 · 요리하기', icon: 'pancake' },
    eat: { title: '냉장고', icon: 'apple' },
    bag: { title: '가방', icon: 'seed_radish' },
    closet: { title: '옷장', icon: 'acc_bow' },
    diary: { title: '아린이의 일기장', icon: 'arin' },
    bed: { title: '침대', icon: 'arin' },
    help: { title: '도움말', icon: 'arin' },
  };
  function openPanel(kind, title) {
    if (G.ui.title || G.ui.dialog) return;
    G.ui.panel = kind; G.keys = {}; G.joy.active = false;
    G.ui.resetArm = false;
    $('pTitle').textContent = title || PANEL[kind].title;
    $('pIcon').src = Art.iconURL(PANEL[kind].icon);
    $('pBody').scrollTop = 0;
    refreshPanel();
    $('panel').hidden = false;
    $('hint').hidden = true;
  }
  function closePanel() {
    if (!G.ui.panel) return;
    G.ui.panel = null;
    $('panel').hidden = true;
  }
  function refreshPanel() {
    if (!G.ui.panel) return;
    const body = $('pBody'), st = body.scrollTop;
    body.innerHTML = RENDER[G.ui.panel]();
    body.scrollTop = st;
    updateHUD();
  }
  const row = (icon, name, sub, right, acts) => `<div class="row">${iconImg(icon)}<div class="info"><b>${name}</b><small>${sub}</small></div>${right || ''}<div class="acts">${acts || ''}</div></div>`;
  const btn = (act, attrs, label, dis) => `<button type="button" data-act="${act}" ${attrs} ${dis ? 'disabled' : ''}>${label}</button>`;

  const RENDER = {
    shop() {
      const tab = G.ui.shopTab;
      let h = `<div class="tabs"><button type="button" data-act="tab" data-v="buy" class="${tab === 'buy' ? 'on' : ''}">사기</button><button type="button" data-act="tab" data-v="sell" class="${tab === 'sell' ? 'on' : ''}">팔기</button><span class="wallet">${coinHTML(S.coins)}</span></div>`;
      if (tab === 'buy') {
        h += '<h3>씨앗과 사료</h3>' + SHOP_SEEDS.map(id => {
          const it = ITEMS[id];
          return row(id, it.n, `${it.d} · 가방에 ${S.inv[id] || 0}개`, coinHTML(it.buy),
            btn('buy', `data-id="${id}" data-n="1"`, '1개', S.coins < it.buy) + btn('buy', `data-id="${id}" data-n="5"`, '5개', S.coins < it.buy * 5));
        }).join('');
        h += '<h3>동물 친구</h3>' + Object.entries(ANIMALS).map(([k, A]) => {
          const cnt = S.animals.filter(a => a.kind === k).length;
          return row('ani_' + k, A.n, `${josa(ITEMS[A.prod].n, '을', '를')} 줘요 · 우리에 ${cnt}마리 (모두 ${S.animals.length}/${MAX_ANIMALS})`, coinHTML(A.price),
            btn('animal', `data-id="${k}"`, '데려오기', S.coins < A.price || S.animals.length >= MAX_ANIMALS));
        }).join('');
        h += '<h3>꾸미기</h3>' + Object.entries(ACCS).filter(([, a]) => a.price > 0).map(([k, a]) => {
          const own = S.acc.owned.includes(k);
          return row('acc_' + k, a.n, own ? '옷장에 있어요' : '집 옷장에서 입을 수 있어요', coinHTML(a.price), own ? '<span class="tag">보유</span>' : btn('acc', `data-id="${k}"`, '사기', S.coins < a.price));
        }).join('');
      } else {
        const ids = ITEM_ORDER.filter(id => ITEMS[id].sell && (S.inv[id] || 0) > 0);
        h += ids.length ? ids.map(id => row(id, `${ITEMS[id].n} ×${S.inv[id]}`, ITEMS[id].d, coinHTML(ITEMS[id].sell),
          btn('sell', `data-id="${id}" data-n="1"`, '1개') + btn('sell', `data-id="${id}" data-n="all"`, '모두'))).join('')
          : '<p class="empty">팔 물건이 없어요. 밭과 동물에게서 모아 오거나 요리를 해 봐요!</p>';
      }
      return h;
    },
    cook() {
      const can = r => Object.entries(r.need).every(([k, n]) => hasItem(k, n));
      const list = RECIPES.slice().sort((a, b) => can(b) - can(a));
      return '<p class="lead">재료가 모두 있으면 요리할 수 있어요. 요리는 재료보다 비싸게 팔려요!</p>' + list.map(r => {
        const it = ITEMS[r.id], ok = can(r);
        const chips = Object.entries(r.need).map(([k, n]) => `<span class="${hasItem(k, n) ? 'ok' : 'no'}">${iconImg(k)}${ITEMS[k].n} ${S.inv[k] || 0}/${n}</span>`).join('');
        return `<div class="row">${iconImg(r.id)}<div class="info"><b>${it.n}${S.stats.dishes[r.id] ? '' : '<em>처음</em>'}</b><small>배부름 +${it.food} · 기력 +${it.en} · 판매 ${it.sell}코인</small><div class="chips">${chips}</div></div><div class="acts">${btn('cook', `data-id="${r.id}"`, '요리하기', !ok)}</div></div>`;
      }).join('');
    },
    eat() {
      const ids = ITEM_ORDER.filter(id => ITEMS[id].food && (S.inv[id] || 0) > 0);
      const head = `<p class="lead">배부름 ${Math.round(S.needs.hunger)} / 100 · 화장실 ${Math.round(S.needs.bladder)} / 100</p>`;
      if (!ids.length) return head + '<p class="empty">먹을 것이 없어요. 사과를 따거나 부엌에서 요리해 봐요!</p>';
      return head + ids.map(id => {
        const it = ITEMS[id];
        return row(id, `${it.n} ×${S.inv[id]}`, `배부름 +${it.food}${it.en ? ' · 기력 +' + it.en : ''}${it.drink ? ' · 마시면 화장실이 가까워져요' : ''}`, '', btn('eat', `data-id="${id}"`, '먹기'));
      }).join('');
    },
    bag() {
      const ids = ITEM_ORDER.filter(id => (S.inv[id] || 0) > 0);
      if (!ids.length) return '<p class="empty">가방이 비어 있어요.</p>';
      const sel = ids.includes(G.ui.bagSel) ? G.ui.bagSel : ids[0];
      const it = ITEMS[sel];
      let acts = '';
      if (it.food) acts += btn('eat', `data-id="${sel}"`, '먹기');
      if (it.t === 'seed') acts += btn('seed', `data-id="${sel}"`, S.seed === sel ? '심을 씨앗으로 골랐어요' : '이 씨앗 심기', S.seed === sel);
      const info = [it.d];
      if (it.food) info.push(`배부름 +${it.food}${it.en ? ' · 기력 +' + it.en : ''}`);
      if (it.sell) info.push(`판매 ${it.sell}코인`);
      return `<div class="detail">${iconImg(sel)}<div><b>${it.n} ×${S.inv[sel]}</b><small>${info.join(' · ')}</small><div class="acts">${acts}</div></div></div>` +
        `<div class="grid">${ids.map(id => `<button type="button" class="slot ${id === sel ? 'on' : ''}" data-act="sel" data-id="${id}" aria-label="${ITEMS[id].n} ${S.inv[id]}개">${iconImg(id)}<span>${S.inv[id]}</span></button>`).join('')}</div>`;
    },
    closet() {
      return '<p class="lead">입고 싶은 것을 골라요. 개굴 상점에서 더 살 수 있어요.</p><div class="grid big">' + Object.entries(ACCS).map(([id, a]) => {
        const own = S.acc.owned.includes(id);
        return `<button type="button" class="slot ${S.acc.wear === id ? 'on' : ''}" data-act="wear" data-id="${id}" ${own ? '' : 'disabled'}>${iconImg('acc_' + id)}<em>${a.n}</em>${own ? '' : `<small>상점 ${a.price}코인</small>`}</button>`;
      }).join('') + '</div>';
    },
    diary() {
      const dishes = RECIPES.filter(r => S.stats.dishes[r.id]).length;
      const harvest = Object.values(S.stats.harvest).reduce((a, b) => a + b, 0);
      let h = `<div class="big4"><div><b>${S.day}</b><small>일째</small></div><div><b>${S.stats.earned}</b><small>번 코인</small></div><div><b>${harvest}</b><small>수확</small></div><div><b>${dishes}/${RECIPES.length}</b><small>요리 도감</small></div></div>`;
      h += '<h3>요리 도감</h3><div class="grid">' + RECIPES.map(r => `<div class="slot ${S.stats.dishes[r.id] ? '' : 'locked'}">${iconImg(r.id)}<em>${ITEMS[r.id].n}</em></div>`).join('') + '</div>';
      h += '<h3>동물 친구</h3>' + S.animals.map(a => row('ani_' + a.kind, esc(a.name), `${ANIMALS[a.kind].n} · ${a.ready ? '선물이 준비됐어요!' : a.fed ? '배불러요' : '배고파요'}`,
        `<span class="hearts" aria-label="하트 ${a.love}개">${'♥'.repeat(a.love)}<i>${'♥'.repeat(10 - a.love)}</i></span>`, '')).join('');
      h += '<h3>수확 기록</h3><div class="chips">' + Object.keys(CROPS).map(k => `<span>${iconImg(k)}${ITEMS[k].n} ${S.stats.harvest[k] || 0}</span>`).join('') + '</div>';
      h += `<h3>생활 기록</h3><p class="note">푹 잔 밤 ${S.stats.slept}번 · 손 씻기 ${S.stats.wash}번 · 쓰다듬기 ${S.stats.pets}번 · 읽은 편지 ${S.stats.letters}통</p>`;
      return h;
    },
    bed() {
      const m = S.min % 1440;
      const canFull = S.min >= 18 * 60 || S.needs.energy < 25;
      return `<p class="lead">지금은 ${fmtTime(m)} · 기력 ${Math.round(S.needs.energy)} / 100</p><div class="choices">${btn('sleep', 'data-v="full"', '푹 자기 — 다음 날 아침 6시까지', !canFull)}${btn('sleep', 'data-v="nap"', '낮잠 자기 — 2시간 (기력 +30)')}</div>` +
        (canFull ? '<p class="note">자는 동안에도 물을 준 작물은 자라요. 아침에 자동으로 저장돼요.</p>' : '<p class="note">푹 자기는 저녁 6시부터 할 수 있어요. 피곤하면 낮잠을 자요.</p>');
    },
    help() {
      return `<h3>조작</h3><ul class="list">
        <li><b>이동</b> 방향키·WASD, 또는 왼쪽 동그란 조이스틱</li>
        <li><b>A 버튼</b> Space·Z — 앞에 있는 것과 하기 (심기, 물 주기, 수확, 먹이, 문, 가구…)</li>
        <li><b>꽥 버튼</b> Q — 아린이가 꽥! 하고 울어요</li>
        <li><b>가방</b> I · <b>씨앗 바꾸기</b> C · <b>일기장</b> J · <b>닫기</b> Esc</li></ul>
        <h3>아린이 돌보기</h3><ul class="list">
        <li><b>기력</b> 일하면 줄어요. 침대에서 자거나 소파에서 쉬어요.</li>
        <li><b>배부름</b> 시간이 지나면 줄어요. 냉장고나 식탁에서 먹어요.</li>
        <li><b>화장실</b> 먹고 마시면 차요. 가득 차기 전에 화장실에 가고, 손도 씻어요.</li>
        <li><b>청결</b> 욕조에서 목욕하거나 연못에서 물장구를 쳐요.</li></ul>
        <h3>하루</h3><ul class="list">
        <li>시간은 1초에 2분씩 흘러요. 새벽 1시가 넘으면 저절로 잠들어요.</li>
        <li>물을 준 작물만 자라요. 비 오는 날은 물을 안 줘도 돼요.</li>
        <li>동물은 하루 한 번 먹이를 주면 몇 시간 뒤 선물을 줘요.</li>
        <li>게임은 이 브라우저에 자동으로 저장돼요.</li></ul>
        <div class="choices">${btn('save', '', '지금 저장하기')}${btn('reset', '', G.ui.resetArm ? '정말 처음부터 할까요? 한 번 더 누르기' : '처음부터 다시 하기')}</div>`;
    },
  };
  const ACTS = {
    tab: d => { G.ui.shopTab = d.v; $('pBody').scrollTop = 0; refreshPanel(); },
    buy: d => {
      const n = Number(d.n), it = ITEMS[d.id], cost = it.buy * n;
      if (S.coins < cost) { Snd.nope(); toast('코인이 부족해요'); return; }
      S.coins -= cost; addItem(d.id, n); Snd.coin();
      toast(`${it.n} ${n}개를 샀어요`);
      if (it.t === 'seed' && !hasItem(S.seed)) S.seed = d.id;
      refreshPanel();
    },
    animal: d => {
      const A = ANIMALS[d.id];
      if (S.animals.length >= MAX_ANIMALS) { toast('우리가 꽉 찼어요'); Snd.nope(); return; }
      if (S.coins < A.price) { toast('코인이 부족해요'); Snd.nope(); return; }
      S.coins -= A.price;
      const a = mkAnimal(d.id, S.names);
      S.animals.push(a);
      Snd.coin(); Snd[d.id]();
      toast(`${josa(a.name, '이', '가')} 우리에 왔어요!`);
      refreshPanel();
    },
    acc: d => {
      const a = ACCS[d.id];
      if (S.coins < a.price) { toast('코인이 부족해요'); Snd.nope(); return; }
      S.coins -= a.price; S.acc.owned.push(d.id); Snd.coin();
      toast(`${josa(a.n, '을', '를')} 샀어요! 집 옷장에서 입어 봐요`);
      refreshPanel();
    },
    sell: d => {
      const have = S.inv[d.id] || 0, n = d.n === 'all' ? have : Math.min(1, have);
      if (!n) return;
      const gain = ITEMS[d.id].sell * n;
      takeItem(d.id, n); S.coins += gain; S.stats.earned += gain;
      Snd.coin();
      toast(`${ITEMS[d.id].n} ${n}개를 팔았어요 (+${gain}코인)`);
      refreshPanel();
    },
    cook: d => cook(d.id),
    eat: d => eat(d.id),
    sel: d => { G.ui.bagSel = d.id; refreshPanel(); },
    seed: d => { S.seed = d.id; toast(`${josa(ITEMS[d.id].n, '을', '를')} 심을게요`); refreshPanel(); },
    wear: d => { S.acc.wear = d.id; G.p.happyT = 1; Snd.pop(); refreshPanel(); },
    sleep: d => goSleep(d.v === 'full'),
    save: () => { save(true); toast('저장했어요'); },
    reset: () => {
      if (!G.ui.resetArm) { G.ui.resetArm = true; refreshPanel(); return; }
      G.ui.resetArm = false;
      closePanel();
      S = newState(); G.art = []; G.parts = []; G.floats = [];
      placeFromState();
      S.intro = true;
      save(true);
      introDialog();
    },
  };
  function cycleSeed() {
    const l = seedList();
    if (!l.length) { toast('씨앗이 없어요. 개굴 상점에서 사요'); Snd.nope(); return; }
    const i = l.indexOf(S.seed);
    S.seed = l[(i + 1) % l.length];
    toast(`${ITEMS[S.seed].n} ${S.inv[S.seed]}개 · 이 씨앗을 심어요`);
    updateHUD();
  }

  // ---------------- 상태 표시 ----------------
  function buildHUD() {
    $('needs').innerHTML = NEED_DEF.map(([k, l]) => `<div class="need" id="n_${k}"><span>${l}</span><i><b></b></i></div>`).join('');
  }
  let lastSeedIcon = '';
  function updateHUD() {
    if (!S) return;
    for (const [k] of NEED_DEF) {
      const v = S.needs[k], el = $('n_' + k);
      el.querySelector('b').style.width = v.toFixed(1) + '%';
      el.classList.toggle('bad', k === 'bladder' ? v >= 75 : v <= 25);
      el.title = `${Math.round(v)} / 100`;
    }
    $('hDay').textContent = `${S.day}일째`;
    $('hTime').textContent = fmtTime(S.min);
    $('hWeather').textContent = S.weather === 'rain' ? '비' : darkness(S.min) > 0.3 ? '밤' : '맑음';
    $('hCoins').textContent = S.coins;
    const sd = currentSeed();
    const icon = sd || 'seed_radish';
    if (icon !== lastSeedIcon) { $('seedImg').src = Art.iconURL(icon); lastSeedIcon = icon; }
    $('seedImg').style.opacity = sd ? '1' : '0.4';
    $('seedTxt').textContent = sd ? `${ITEMS[sd].n.replace(' 씨앗', '')} ${S.inv[sd]}` : '씨앗 0';
    $('btnSound').textContent = Snd.st.on ? '소리 켜짐' : '소리 꺼짐';
    $('btnSound').setAttribute('aria-pressed', String(Snd.st.on));
  }
  const tutDone = k => (S.stats[k] || 0) > 0;
  function updateHint() {
    const el = $('hint');
    if (G.ui.title || G.ui.panel || G.ui.dialog) { el.hidden = true; return; }
    const n = S.needs;
    let t = '', warn = false;
    if (n.bladder >= 80) { t = '화장실이 급해요! 집 안 오른쪽 아래 화장실로 가요'; warn = true; }
    else if (n.hunger <= 20) { t = '배고파요. 냉장고나 식탁에서 먹어요'; warn = true; }
    else if (n.energy <= 20) { t = '졸려요. 침대에서 자거나 소파에서 쉬어요'; warn = true; }
    else if (n.hygiene <= 20) { t = '꼬질꼬질해요. 욕조에서 목욕해요'; warn = true; }
    else {
      const st = TUTORIAL.find(x => !tutDone(x.k));
      if (st) t = '할 일 · ' + st.t;
      else if (S.min % 1440 >= 21 * 60 || S.min >= 1440) t = '밤이 깊었어요. 침대에서 푹 자요';
    }
    el.hidden = !t;
    el.textContent = t;
    el.classList.toggle('warn', warn);
  }

  // ---------------- 저장 ----------------
  function loadLocal() {
    try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  }
  function save(force) {
    if (!S || G.ui.title) return;
    S.savedAt = Date.now();
    S.px = G.p.x; S.py = G.p.y; S.dir = G.p.dir;
    const json = JSON.stringify(S);
    try { localStorage.setItem(SAVE_KEY, json); } catch (e) { /* 저장 공간이 없으면 넘어가요 */ }
    Cloud.save(json, force);
  }
  // claude.ai 안에서는 계정별 저장(db)도 함께 써요. 없으면 조용히 넘어가요.
  const Cloud = {
    doc: null, ready: false, writing: false, pending: null, lastJson: '', lastT: -1e9,
    async init() {
      try {
        const cl = window.claude;
        if (!cl || typeof cl.use !== 'function') return;
        const [db, user] = await Promise.all([cl.use('db'), cl.use('user')]);
        if (!db || !user) return;
        const id = await user.id();
        if (!id) return;
        this.doc = db.doc('data/users/' + id + '/save');
        const snap = await Promise.race([this.doc.get(), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 10000))]);
        if (!snap) return;
        if (!snap.exists && snap.metadata && snap.metadata.fromCache) return;
        this.ready = true;
        if (snap.exists) {
          const d = snap.data();
          if (d && typeof d.json === 'string') { this.lastJson = d.json; onCloud(JSON.parse(d.json)); }
        }
      } catch (e) { /* 클라우드 저장 없이 계속해요 */ }
    },
    save(json, force) {
      if (!this.ready || !this.doc || json === this.lastJson) return;
      const now = performance.now();
      if (!force && now - this.lastT < 60000) return;
      this.write(json);
    },
    write(json) {
      if (this.writing) { this.pending = json; return; }
      this.writing = true; this.lastT = performance.now(); this.lastJson = json;
      Promise.resolve().then(() => this.doc.set({ json, savedAt: Date.now() })).catch(() => {}).finally(() => {
        this.writing = false;
        if (this.pending) { const j = this.pending; this.pending = null; this.write(j); }
      });
    },
  };
  function onCloud(raw) {
    const cs = migrate(raw);
    if (!cs) return;
    if (G.ui.title) {
      const localT = (G.loaded && G.loaded.savedAt) || 0;
      if (cs.savedAt > localT) { G.loaded = cs; S = JSON.parse(JSON.stringify(cs)); placeFromState(); showTitle(); }
    } else if (cs.savedAt > (S.savedAt || 0) + 60000) {
      say('아린', '다른 곳에서 더 나중에 저장한 하루가 있어요. 그 하루를 불러올까요?', { choices: [
        { t: '불러오기', f: () => { S = cs; G.art = []; placeFromState(); toast('불러왔어요'); } },
        { t: '지금 하루 계속하기', f: () => save(true) },
      ] });
    }
  }
  function placeFromState() {
    G.p.x = S.px; G.p.y = S.py; G.p.dir = S.dir || 'down'; G.p.busy = null; G.p.swim = false;
    if (!canStand(G.p.x, G.p.y)) { S.scene = 'in'; placeAfterWake(); }
    Snd.setMusic(!!S.music);
    snapCam();
  }

  // ---------------- 시작 화면 ----------------
  function showTitle() {
    G.ui.title = true;
    $('title').hidden = false;
    const has = !!G.loaded;
    $('btnContinue').hidden = !has;
    $('btnNew').textContent = has ? (G.ui.newArm ? '정말 새로 시작할까요?' : '새로 시작') : '시작하기';
    $('saveInfo').textContent = has ? `저장된 하루: ${G.loaded.day}일째 · ${G.loaded.coins}코인` : '처음 왔다면 시작하기를 눌러요.';
  }
  function beginGame(fresh) {
    Snd.init();
    if (fresh || !G.loaded) { S = newState(); G.art = []; }
    else S = migrate(JSON.parse(JSON.stringify(G.loaded))) || newState();
    G.ui.title = false; G.ui.newArm = false;
    $('title').hidden = true;
    G.parts = []; G.floats = [];
    placeFromState();
    if (!S.intro) { S.intro = true; introDialog(); }
    save(false);
  }
  function introDialog() {
    say('아린', '꽥! 안녕? 나는 노란 오리 아린이야. 오늘부터 이 작은 집에서 살게 됐어!');
    say('아린', '마당에는 밭이랑 동물 친구들, 연못이 있고, 집 안에는 침대, 부엌, 화장실, 욕조가 있어.');
    say('아린', '조이스틱이나 방향키로 걷고, A 버튼으로 앞에 있는 것과 무엇이든 해 봐. 화면 아래 "할 일"을 따라가면 쉬워!');
  }

  // ---------------- 입력 ----------------
  const paused = () => G.ui.title || !!G.ui.panel || !!G.ui.dialog;
  const blocked = () => G.ui.title || !!G.ui.dialog || !!G.p.busy || !!G.fade;
  function onKey(e) {
    Snd.init();
    const code = e.code;
    if (G.ui.title) {
      if (code === 'Enter' || code === 'Space') { e.preventDefault(); beginGame(!G.loaded); }
      return;
    }
    if (G.ui.dialog) {
      if (['Space', 'Enter', 'KeyZ', 'KeyE', 'KeyX', 'Escape'].includes(code)) {
        e.preventDefault();
        if (e.repeat) return;
        if (G.ui.dialog.choices) chooseDialog(code === 'Escape' || code === 'KeyX' ? G.ui.dialog.choices.length - 1 : 0);
        else advanceDialog();
      }
      return;
    }
    if (G.ui.panel) {
      if (code === 'Escape' || code === 'KeyX' || (code === 'KeyI' && G.ui.panel === 'bag') || (code === 'KeyJ' && G.ui.panel === 'diary')) { e.preventDefault(); closePanel(); }
      return;
    }
    const d = KEYMAP[code];
    if (d) { G.keys[d] = true; e.preventDefault(); return; }
    if (e.repeat) return;
    if (code === 'Space' || code === 'Enter' || code === 'KeyZ' || code === 'KeyE') { e.preventDefault(); doAction(); }
    else if (code === 'KeyQ' || code === 'KeyX') quack();
    else if (code === 'KeyI' || code === 'KeyB') { if (!blocked()) openPanel('bag'); }
    else if (code === 'KeyC') cycleSeed();
    else if (code === 'KeyJ') { if (!blocked()) openPanel('diary'); }
  }
  function bindUI() {
    addEventListener('keydown', onKey);
    addEventListener('keyup', e => { const d = KEYMAP[e.code]; if (d) G.keys[d] = false; });
    addEventListener('blur', () => { G.keys = {}; });
    const tap = (id, f) => $(id).addEventListener('click', e => { Snd.init(); e.currentTarget.blur(); f(); });
    tap('btnA', doAction);
    tap('btnB', () => { if (G.ui.dialog) advanceDialog(); else if (!paused()) quack(); });
    tap('btnBag', () => { if (!blocked()) openPanel('bag'); });
    tap('btnDiary', () => { if (!blocked()) openPanel('diary'); });
    tap('btnSeed', () => { if (!G.ui.title) cycleSeed(); });
    tap('btnHelp', () => { if (!G.ui.title && !G.ui.dialog) openPanel('help'); });
    tap('btnSound', () => { Snd.setOn(!Snd.st.on); updateHUD(); if (Snd.st.on) Snd.pop(); });
    $('pClose').addEventListener('click', closePanel);
    $('pBody').addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b || b.disabled) return;
      Snd.init();
      const f = ACTS[b.dataset.act];
      if (f) f(b.dataset);
    });
    $('dialog').addEventListener('click', e => {
      const b = e.target.closest('button[data-i]');
      if (b) chooseDialog(Number(b.dataset.i)); else advanceDialog();
    });
    $('btnContinue').addEventListener('click', () => beginGame(false));
    $('btnNew').addEventListener('click', () => {
      if (G.loaded && !G.ui.newArm) { G.ui.newArm = true; showTitle(); return; }
      beginGame(true);
    });
    cv.addEventListener('click', () => { if (G.ui.dialog) advanceDialog(); });
    // 조이스틱
    const stick = $('stick'), knob = $('knob');
    let jid = null;
    const move = e => {
      const r = stick.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const max = r.width * 0.36, d = Math.hypot(dx, dy);
      if (d > max) { dx = dx / d * max; dy = dy / d * max; }
      G.joy.x = dx / max; G.joy.y = dy / max; G.joy.active = d > max * 0.22;
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    const end = e => {
      if (e.pointerId !== jid) return;
      jid = null; G.joy.active = false; G.joy.x = G.joy.y = 0; knob.style.transform = '';
    };
    stick.addEventListener('pointerdown', e => { Snd.init(); jid = e.pointerId; try { stick.setPointerCapture(jid); } catch (er) { /* 무시 */ } move(e); e.preventDefault(); });
    stick.addEventListener('pointermove', e => { if (e.pointerId === jid) move(e); });
    stick.addEventListener('pointerup', end);
    stick.addEventListener('pointercancel', end);
    stick.addEventListener('lostpointercapture', end);
    const ro = new ResizeObserver(resize);
    ro.observe($('screen'));
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });
  }
  function resize() {
    const r = $('screen').getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    lc.width = cv.width; lc.height = cv.height;
    const vw = clamp(r.width / 1.25, 300, 480);
    G.view.w = vw; G.view.h = vw * r.height / r.width; G.view.scale = cv.width / vw;
    if (S) snapCam();
  }

  // ---------------- 반복 ----------------
  function update(dt) {
    const p = G.p;
    p.quackT = Math.max(0, p.quackT - dt); p.flapT = Math.max(0, p.flapT - dt); p.happyT = Math.max(0, p.happyT - dt);
    for (const k in G.wob) G.wob[k] = Math.max(0, G.wob[k] - dt * 1.5);
    updateFade(dt);
    if (!paused()) {
      if (p.busy) updateBusy(dt);
      else if (!G.fade) updatePlayer(dt);
      const asleep = p.busy && (p.busy.type === 'sleep' || p.busy.type === 'faint');
      if (!G.fade && !asleep) { simulate(dt * TIME_SCALE, false); checkNeeds(); }
    } else p.moving = false;
    updateAnimals(dt);
    updateParts(dt);
    updateAmbient(dt);
    updateCam(dt);
    G.target = !paused() && !p.busy && !G.fade ? getTarget() : null;
    G.hudT -= dt;
    if (G.hudT <= 0) { G.hudT = 0.25; updateHUD(); updateHint(); }
    if (!G.ui.title) { G.saveT += dt; if (G.saveT > 20) { G.saveT = 0; save(false); } }
  }
  let last = 0;
  function frame(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    G.t += dt;
    try { update(dt); render(); } catch (e) { console.error(e); }
    requestAnimationFrame(frame);
  }

  function start(data) {
    if (G.started) return;
    G.started = true;
    buildHUD(); bindUI(); initAmbient(); resize();
    const hot = data && data.save ? migrate(data.save) : null;
    G.loaded = hot || migrate(loadLocal());
    S = G.loaded ? JSON.parse(JSON.stringify(G.loaded)) : newState();
    placeFromState();
    if (hot) beginGame(false); else showTitle();
    updateHUD();
    Cloud.init();
    if (document.fonts && document.fonts.load) document.fonts.load('16px Jua').catch(() => {});
    if (location.hash === '#debug') window.arinDebug = { G, get S() { return S; }, simulate, newDay, getTarget, doAction, openPanel, closePanel, placeFromState, snapCam };
    requestAnimationFrame(frame);
  }
  try {
    const hot = window.claude && window.claude.hot;
    if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => (S && !G.ui.title ? { save: S } : {}));
    if (hot && typeof hot.ready === 'function') hot.ready(start);
    else start((hot && hot.data) || {});
  } catch (e) { start({}); }
}
