'use strict';
// 아린이의 오리 마을 — 게임 진행 (상태, 조작, 시뮬레이션, 행동, 창)
// 3D 화면은 world.js가 그리고, 여기서는 규칙과 상태를 맡아요. 길이 단위는 칸(1칸 = 1m)이에요.
// 둘이 하기: 한 화면에서 아린이(오리)와 하린이(돼지)를 두 사람이 따로 움직여요.
//   G.pl[0] 아린이, G.pl[1] 하린이. G.p는 지금 무언가를 하고 있는 아이예요(행동, 창, 대화가 이 아이 기준이에요).
{
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const SAVE_KEY = 'arin-duck-village-3d-v1';
  const TIME_SCALE = 2; // 실제 1초 = 게임 2분
  const NEED_DEF = [['energy', '기력'], ['hunger', '배부름'], ['bladder', '화장실'], ['hygiene', '청결']];
  // 움직이는 키: 1은 아린이(WASD), 2는 하린이(방향키). 혼자 할 때는 둘 다 아린이를 움직여요.
  const MOVE = { KeyW: [1, 0, -1], KeyS: [1, 0, 1], KeyA: [1, -1, 0], KeyD: [1, 1, 0], ArrowUp: [2, 0, -1], ArrowDown: [2, 0, 1], ArrowLeft: [2, -1, 0], ArrowRight: [2, 1, 0] };
  const ACT1 = ['Space', 'KeyE', 'KeyF', 'KeyZ'], ACT2 = ['Enter', 'NumpadEnter', 'Slash', 'Numpad0'];
  const CRY1 = ['KeyQ', 'KeyX'], CRY2 = ['Period', 'ShiftRight', 'NumpadDecimal'];
  const WALK = 2.4, SWIM = 1.7, R = 0.22;
  const SLEEPY = { sleep: 1, faint: 1 };
  const A_TOP = { chicken: 0.66, cow: 1.25, sheep: 0.95, pig: 0.8 }, A_RAD = { chicken: 0.22, cow: 0.5, sheep: 0.38, pig: 0.38 };
  const A_SPD = { chicken: 0.7, cow: 0.4, sheep: 0.5, pig: 0.45 }, A_REACH = { chicken: 0.3, sheep: 0.5, cow: 0.75, pig: 0.55 };

  function josa(w, a, b) {
    const c = w.charCodeAt(w.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return w + b;
    return w + ((c - 0xAC00) % 28 ? a : b);
  }
  const iconImg = id => `<img src="${Art.iconURL(id)}" alt="">`;
  const coinHTML = n => `<span class="coin"><i></i><b>${n}</b></span>`;

  // ---------------- 상태 ----------------
  let S = null;
  const mkPlayer = (id, name, called) => ({
    id, name, called, x: 0, z: 0, y: 0, rot: 0, vx: 0, vz: 0, moving: false, walk: 0, busy: null, swim: false, quackT: 0, flapT: 0, happyT: 0,
    needs: null, joy: { x: 0, y: 0, active: false }, target: null, warned: {},
  });
  const P1 = mkPlayer('arin', '아린', '아린이'), P2 = mkPlayer('harin', '하린', '하린이');
  const G = {
    t: 0, pl: [P1, P2], p: P1, duo: false, wantDuo: false, down: new Set(),
    ui: { title: true, panel: null, who: 0, dialog: null, queue: [], shopTab: 'buy', bagSel: null, resetArm: false, newArm: false },
    fade: null, wob: {}, art: [], doorT: {}, doorOpen: null, bedF: null, cookF: null,
    hudT: 0, saveT: 0, waitT: -9, loaded: null, started: false, gl: false,
  };
  const actives = () => (G.duo ? G.pl : [P1]);
  const otherOf = p => (p === P1 ? P2 : P1);
  const homeOf = p => (p === P2 ? 'in2' : 'in');
  const wearOf = p => (p === P2 ? S.harin.wear : S.acc.wear);
  const own = p => (p === P2 ? S.harin : S); // 아이마다 따로 두는 값 (washDue)
  // 아이 몫 알림: 둘이 할 때는 누구 이야기인지 이름을 붙여요
  const ptoast = msg => toast(G.duo ? `${G.p.name} · ${msg}` : msg);
  function bindPlayers() {
    P1.needs = S.needs; P2.needs = S.harin.needs;
    G.duo = !!S.harin.on;
  }
  const penX = k => [PEN.x0 + A_REACH[k], PEN.x1 - A_REACH[k]];
  const penZ = k => [PEN.z0 + A_REACH[k] * 0.5, PEN.z1 - A_REACH[k]];

  function mkAnimal(kind, counters) {
    const A = ANIMALS[kind], i = counters[kind] || 0;
    counters[kind] = i + 1;
    const extra = i >= A.names.length ? ' ' + (Math.floor(i / A.names.length) + 1) : '';
    const [x0, x1] = penX(kind), [z0, z1] = penZ(kind);
    return { kind, name: A.names[i % A.names.length] + extra, x: rnd(x0, x1), z: rnd(z0, z1),
      fed: false, ready: false, timer: 0, love: 0, petted: false, sheared: false };
  }
  function newState() {
    const farm = {}, trees = {}, m = MAPS.out;
    for (let z = 0; z < m.h; z++) for (let x = 0; x < m.w; x++) {
      const ch = m.rows[z][x];
      if (ch === 's') farm[x + ',' + z] = { c: null, g: 0, w: false, r: false };
      if (ch === 'A') trees[x + ',' + z] = 3;
    }
    const names = {};
    return {
      v: 3, savedAt: 0, day: 1, min: 7 * 60, coins: 150,
      needs: { energy: 90, hunger: 65, bladder: 35, hygiene: 85 },
      // 하린이: on 둘이 하기 켜짐, met 인사했나요, 자리(px, pz, rot, scene)와 꾸미기
      harin: { on: false, met: false, needs: { energy: 90, hunger: 65, bladder: 30, hygiene: 85 }, wear: 'ribbon', px: null, pz: null, rot: 0, scene: '', washDue: 0 },
      inv: { seed_radish: 5, seed_wheat: 3, feed: 6, egg: 2, apple: 1 },
      seed: 'seed_radish', farm, trees,
      animals: [mkAnimal('chicken', names), mkAnimal('chicken', names), mkAnimal('cow', names), mkAnimal('pig', names), mkAnimal('pig', names)],
      names,
      acc: { owned: ['none', 'bow', 'ribbon'], wear: 'bow' },
      stats: { out: 0, planted: 0, watered: 0, fed: 0, letters: 0, shop: 0, cooked: 0, slept: 0, pets: 0, wash: 0, earned: 0, hi5: 0, harvest: {}, dishes: {} },
      letter: { unread: true, n: 0 },
      weather: 'sun', scene: 'in', px: null, pz: null, rot: 0,
      music: false, washDue: 0, intro: false,
    };
  }
  function migrate(s) {
    if (!s || typeof s !== 'object' || !s.needs || !s.inv) return null;
    if (!(s.v >= 2)) { // 예전(2D) 저장은 자리만 새로 정해요
      s.v = 2; s.scene = 'in'; s.px = s.pz = null; s.rot = 0;
      if (Array.isArray(s.animals)) for (const a of s.animals) if (a && typeof a.y === 'number') { a.z = a.y / 32; a.x = a.x / 32; }
    }
    const d = newState();
    for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
    for (const k of Object.keys(d.needs)) if (typeof s.needs[k] !== 'number') s.needs[k] = d.needs[k];
    if (!s.stats || typeof s.stats !== 'object') s.stats = d.stats;
    for (const k of Object.keys(d.stats)) if (s.stats[k] === undefined) s.stats[k] = d.stats[k];
    if (!s.farm || typeof s.farm !== 'object') s.farm = d.farm;
    for (const k of Object.keys(d.farm)) if (!s.farm[k]) s.farm[k] = d.farm[k];
    if (!s.trees || typeof s.trees !== 'object') s.trees = d.trees;
    for (const k of Object.keys(d.trees)) if (s.trees[k] === undefined) s.trees[k] = d.trees[k];
    if (!Array.isArray(s.animals)) s.animals = d.animals;
    s.animals = s.animals.filter(a => a && ANIMALS[a.kind]);
    for (const a of s.animals) {
      const [x0, x1] = penX(a.kind), [z0, z1] = penZ(a.kind);
      if (!Number.isFinite(a.x) || !Number.isFinite(a.z)) { a.x = rnd(x0, x1); a.z = rnd(z0, z1); }
      a.x = clamp(a.x, x0, x1); a.z = clamp(a.z, z0, z1);
    }
    if (s.scene !== 'out' && !HOMES[s.scene]) s.scene = 'in';
    if (!s.acc || !Array.isArray(s.acc.owned)) s.acc = d.acc;
    if (!s.letter || typeof s.letter !== 'object') s.letter = d.letter;
    if (!s.names || typeof s.names !== 'object') s.names = {};
    if (!s.harin || typeof s.harin !== 'object') s.harin = d.harin;
    for (const k of Object.keys(d.harin)) if (s.harin[k] === undefined) s.harin[k] = d.harin[k];
    if (!s.harin.needs || typeof s.harin.needs !== 'object') s.harin.needs = d.harin.needs;
    for (const k of Object.keys(d.harin.needs)) if (typeof s.harin.needs[k] !== 'number') s.harin.needs[k] = d.harin.needs[k];
    if (s.v < 3) { // 돼지와 하린이가 오기 전 저장: 울타리에 돼지 두 마리와 하늘 리본을 넣어 줘요
      s.v = 3;
      for (let i = 0; i < 2 && s.animals.length < MAX_ANIMALS; i++) s.animals.push(mkAnimal('pig', s.names));
      if (!s.acc.owned.includes('ribbon')) s.acc.owned.push('ribbon');
    }
    if (!ACCS[s.acc.wear]) s.acc.wear = 'bow';
    if (!ACCS[s.harin.wear]) s.harin.wear = 'ribbon';
    return s;
  }

  // ---------------- 시간 ----------------
  const shopOpen = () => { const m = S.min % 1440; return m >= SHOP_OPEN && m < SHOP_CLOSE; };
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
    const nd = G.p.needs;
    if (nd.energy < n) { ptoast('기력이 없어요… 침대에서 쉬어요'); Snd.nope(); return false; }
    nd.energy -= n;
    return true;
  }

  // ---------------- 시뮬레이션 ----------------
  // 시간은 둘이 함께 흘러요. 배고픔, 화장실, 청결, 기력은 아이마다 따로 변해요.
  function simulate(mins, sleeping) {
    if (!(mins > 0)) return;
    const h = mins / 60;
    for (const p of actives()) {
      const n = p.needs, swim = p.swim && S.scene === 'out';
      if (sleeping) { n.hunger -= 1.6 * h; n.bladder += 2.2 * h; n.hygiene -= 0.8 * h; }
      else {
        n.hunger -= 5 * h;
        n.bladder += 4.5 * h;
        n.hygiene += (swim ? 6 : -2.2) * h;
        n.energy -= (1.2 + (n.hunger <= 0 ? 4 : 0) + (swim ? 1.5 : 0)) * h;
      }
      for (const k in n) n[k] = clamp(n[k], 0, 100);
    }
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
    S.washDue = 0; S.harin.washDue = 0;
  }
  function checkNeeds() {
    for (const p of actives()) {
      const n = p.needs, w = p.warned, who = G.duo ? p.name + ' · ' : '';
      const warn = (key, cond, msg) => { if (cond && !w[key]) { w[key] = true; toast(who + msg); } else if (!cond) w[key] = false; };
      warn('bl', n.bladder >= 80, '화장실이 급해요!');
      warn('hu', n.hunger <= 20, '배가 고파요…');
      warn('en', n.energy <= 20, '너무 졸려요…');
      warn('hy', n.hygiene <= 20, '꼬질꼬질해졌어요');
    }
    if (G.fade) return;
    for (const p of actives()) {
      if (p.busy) continue;
      G.p = p;
      if (p.needs.bladder >= 100) accident();
      else if (p.needs.energy <= 0) { passOut(`${josa(p.called, '이', '가')} 너무 지쳐서 그만 쓰러져 잠들었어요… 다음엔 일찍 쉬어요!`, p); return; }
    }
    G.p = P1;
    if (S.min >= 25 * 60 && !actives().some(p => p.busy)) {
      passOut(`너무 늦었어요! ${G.duo ? '아린이와 하린이가' : '아린이가'} 꾸벅꾸벅 졸다가 잠들었어요. 다음엔 일찍 자요.`, null);
    }
  }
  function accident() {
    const p = G.p;
    p.needs.bladder = 0;
    p.needs.hygiene = Math.max(0, p.needs.hygiene - 35);
    World.spill(p.x, p.y || 0, p.z);
    Snd.nope();
    say(p.name, '앗… 화장실이 너무 급해서 참지 못했어요. 다음엔 미리 화장실에 가요! 목욕하면 다시 깨끗해져요.');
  }

  // ---------------- 장면과 자리 ----------------
  function fadeTo(mid, after) { G.fade = { t: 0, mid, after, done: false }; }
  function updateFade(dt) {
    const f = G.fade;
    if (!f) return;
    f.t += dt;
    if (!f.done && f.t >= 0.45) { f.done = true; if (f.mid) f.mid(); World.clearFx(); World.snap(G); }
    if (f.t >= 1.2) { G.fade = null; if (f.after) f.after(); }
  }
  function fadeAlpha() {
    const f = G.fade;
    if (!f) return 0;
    return f.t < 0.45 ? f.t / 0.45 : f.t < 0.75 ? 1 : Math.max(0, 1 - (f.t - 0.75) / 0.45);
  }
  function setScene(name) { S.scene = name; World.setScene(name); }
  function placeAt(x, z, rot, p = G.p) {
    p.x = x; p.z = z; p.rot = rot || 0; p.vx = p.vz = 0;
    p.swim = false; p.moving = false; p.y = undefined;
  }
  // 이 자리에 서도 되나요? (벽이나 가구 속이 아니고, 집 안이면 방 안, 마당이면 dry일 때 물 밖)
  function spotOK(x, z, dry, tol = 0.05) {
    const [cx, cz] = World.collide(x, z, R);
    if (Math.hypot(cx - x, cz - z) > tol) return false;
    return S.scene === 'out' ? !(dry && World.inWater(x, z)) : !!World.house.roomAt(x, z);
  }
  // (x, z)에 선 아이의 옆이나 앞뒤에서 다른 아이가 설 자리를 찾아요
  function spotNear(x, z, rot) {
    const fx = Math.sin(rot), fz = Math.cos(rot), rx = fz, rz = -fx;
    for (const [dx, dz] of [[rx * 0.6, rz * 0.6], [-rx * 0.6, -rz * 0.6], [fx * 0.7, fz * 0.7], [-fx * 0.6, -fz * 0.6], [fx * 1.2, fz * 1.2], [rx * 1.1, rz * 1.1], [-rx * 1.1, -rz * 1.1]]) {
      if (spotOK(x + dx, z + dz, true)) return [x + dx, z + dz];
    }
    return [x, z];
  }
  // 집 안에서 일어나요: 그 집에 자기 침대가 있으면 침대 앞, 없으면 친구 옆(없으면 현관 앞)
  function wakeAll(scene) {
    setScene(scene);
    const H = World.house, done = [];
    for (const p of actives()) { const b = H.bedOf(p.name); if (b) { placeAt(b.x, b.z, b.rot, p); done.push(p); } }
    for (const p of actives()) {
      if (done.includes(p)) continue;
      const ref = done[0];
      if (ref) { const [x, z] = spotNear(ref.x, ref.z, ref.rot); placeAt(x, z, ref.rot, p); }
      else placeAt(H.entry.x, H.entry.z, H.entry.rot, p);
      done.push(p);
    }
  }
  // 둘이 함께 문을 지나요. 친구가 아직 무언가를 하고 있으면 기다려요.
  function waitOthers() {
    const o = G.duo && actives().find(p => p !== G.p && p.busy);
    if (!o) return false;
    if (G.t - G.waitT > 2) { G.waitT = G.t; toast(`${josa(o.called, '을', '를')} 기다려요`); }
    return true;
  }
  function enterHouse(scene) {
    if (G.fade || waitOthers()) return;
    const me = G.p;
    Snd.door();
    G.doorOpen = scene;
    fadeTo(() => {
      setScene(scene);
      const e = World.house.entry;
      placeAt(e.x, e.z, e.rot, me);
      if (G.duo) { const [x, z] = spotNear(e.x, e.z, e.rot); placeAt(x, z, e.rot, otherOf(me)); }
      G.doorOpen = null;
    }, null);
  }
  function exitHouse() {
    if (G.fade || waitOthers()) return;
    const me = G.p, from = S.scene, o = (HOMES[from] || HOMES.in).out;
    Snd.door();
    fadeTo(() => {
      setScene('out');
      placeAt(o.x, o.z, 0, me);
      if (G.duo) { const [x, z] = spotNear(o.x, o.z, 0); placeAt(x, z, 0, otherOf(me)); }
      G.doorT[from] = 1; S.stats.out++;
    }, null);
  }
  // 하던 일을 바로 끝내요 (친구가 잠들어 밤이 지나갈 때)
  function finishBusy(p) {
    const b = p.busy;
    if (!b) return;
    p.busy = null;
    if (b.done && b.dur < 1e8) { const keep = G.p; G.p = p; b.done(); G.p = keep; }
  }

  // ---------------- 행동 ----------------
  function busy(type, dur, done, extra) {
    G.p.busy = Object.assign({ type, t: 0, dur, done, pt: 0 }, extra || {});
    G.p.moving = false; G.p.vx = G.p.vz = 0;
  }
  function updateBusy(dt) {
    const p = G.p, b = p.busy, f = b.f, top = f && f.top;
    b.t += dt;
    b.pt -= dt;
    if (b.pt <= 0) {
      b.pt = 0.1;
      const ps = f && f.pose;
      if (b.type === 'water' && b.at) World.burst('drop', b.at[0] + rnd(-0.15, 0.15), 0.5, b.at[1] + rnd(-0.15, 0.15), 2);
      else if (b.type === 'cook' && top) World.burst('steam', top[0] + rnd(-0.15, 0.15), top[1], top[2], 1);
      else if (b.type === 'bath' && ps && Math.random() < 0.5) World.burst('bubble', ps.x + rnd(-0.35, 0.35), 0.55, ps.z + rnd(-0.25, 0.25), 1);
      else if (b.type === 'wash' && top) World.burst('bubble', top[0] + rnd(-0.1, 0.1), top[1] - 0.05, top[2] + rnd(-0.05, 0.1), 1);
      else if (b.type === 'shower' && ps) World.burst('drop', ps.x + rnd(-0.2, 0.2), 1.75, ps.z + rnd(-0.2, 0.2), 3);
      else if (b.type === 'laundry' && top && Math.random() < 0.4) World.burst('bubble', top[0] + rnd(-0.15, 0.15), top[1] - 0.3, top[2], 1);
      else if ((b.type === 'sleep' || b.type === 'faint') && Math.random() < 0.15) World.burst('z', ps && b.type === 'sleep' ? ps.x : p.x, 1.15, ps && b.type === 'sleep' ? ps.z : p.z, 1);
      else if ((b.type === 'sofa' || b.type === 'tv') && Math.random() < 0.2) World.burst('note', (ps || p).x, 1.5, (ps || p).z, 1);
      else if (b.type === 'read' && Math.random() < 0.12) World.burst('spark', p.x, 1.25, p.z, 1);
    }
    if (b.t >= b.dur) { p.busy = null; if (b.done) b.done(); }
  }
  // 가구 쪽으로 돌아서기
  function faceTo(x, z) { const p = G.p; p.rot = Math.atan2(x - p.x, z - p.z); }
  const cellC = k => { const [x, z] = k.split(',').map(Number); return [x + 0.5, z + 0.5]; };

  function plant(k, seed) {
    if (!hasItem(seed) || !useEnergy(1.5)) return;
    const f = S.farm[k], [cx, cz] = cellC(k);
    takeItem(seed);
    f.c = ITEMS[seed].crop; f.g = 0; f.r = false; f.w = f.w || S.weather === 'rain';
    G.p.needs.hygiene = Math.max(0, G.p.needs.hygiene - 0.5);
    S.stats.planted++;
    World.burst('dirt', cx, 0.18, cz, 8);
    Snd.plant();
    busy('plant', 0.3);
    if (!hasItem(seed)) toast(`${josa(ITEMS[seed].n, '을', '를')} 다 심었어요`);
  }
  function water(k) {
    if (!useEnergy(1)) return;
    S.farm[k].w = true;
    S.stats.watered++;
    Snd.water();
    busy('water', 0.6, null, { at: cellC(k) });
  }
  function harvest(k) {
    if (!useEnergy(1)) return;
    const f = S.farm[k], id = f.c, cr = CROPS[id], [cx, cz] = cellC(k);
    addItem(id, cr.y);
    S.stats.harvest[id] = (S.stats.harvest[id] || 0) + cr.y;
    if (cr.regrow) { f.g = (cr.h - cr.regrow) * 60; f.r = false; }
    else { f.c = null; f.g = 0; f.r = false; }
    G.p.needs.hygiene = Math.max(0, G.p.needs.hygiene - 0.5);
    World.burst('spark', cx, 0.4, cz, 6); World.burst('dirt', cx, 0.18, cz, 5);
    World.float(`+${cr.y} ${ITEMS[id].n}`, cx, 0.9, cz);
    Snd.harvest();
    G.p.happyT = 0.6;
    busy('harvest', 0.3);
  }
  function shakeTree(it) {
    const k = it.key, n = S.trees[k] || 0;
    if (!n) { G.wob[k] = 0.6; Snd.shake(); toast('사과가 다 떨어졌어요. 내일 다시 열려요'); busy('shake', 0.4); return; }
    if (!useEnergy(2)) return;
    G.wob[k] = 1;
    Snd.shake();
    World.burst('leaf', it.x, 2.3, it.z, 7);
    for (let i = 0; i < n; i++) World.burst('apple', it.x + rnd(-0.6, 0.6), 2.1, it.z + rnd(0, 0.5), 1);
    addItem('apple', n);
    S.trees[k] = 0;
    World.float(`+${n} 사과`, it.x, 2.6, it.z);
    busy('shake', 0.6);
  }
  function feedAnimal(i) {
    const a = S.animals[i], A = ANIMALS[a.kind], r = G.art[i];
    if (hasItem('feed')) takeItem('feed');
    else if (hasItem('wheat')) { takeItem('wheat'); toast('사료 대신 밀을 줬어요'); }
    else { Snd.nope(); say(G.p.name, '사료가 없어요! 개굴 상점에서 동물 사료를 사 와야 해요.'); return; }
    a.fed = true;
    if (!a.ready) a.timer = A.h * 60;
    S.stats.fed++;
    if (r) { r.eat = 2.5; r.idle = 3; r.moving = false; }
    Snd[a.kind]();
    World.burst('heart', a.x, A_TOP[a.kind] + 0.1, a.z, 2);
    World.float('냠냠!', a.x, A_TOP[a.kind] + 0.45, a.z);
    busy('feed', 0.4);
  }
  function petAnimal(i, again) {
    const a = S.animals[i], r = G.art[i];
    if (!again) { a.love = Math.min(10, a.love + 1); a.petted = true; S.stats.pets++; toast(`${a.name}의 하트 ${a.love}/10`); }
    if (r) { r.hv = 2.6; r.idle = 2; r.moving = false; r.want = Math.atan2(G.p.x - a.x, G.p.z - a.z); }
    World.burst('heart', a.x, A_TOP[a.kind] + 0.1, a.z, again ? 2 : 4);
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
    if (a.kind === 'pig') { World.burst('dirt', a.x + Math.sin(G.art[i] ? G.art[i].rot : 0) * 0.45, 0.15, a.z + Math.cos(G.art[i] ? G.art[i].rot : 0) * 0.45, 7); }
    World.float(`+${n} ${ITEMS[A.prod].n}${n > 1 ? ' (사랑 보너스!)' : ''}`, a.x, A_TOP[a.kind] + 0.45, a.z);
    World.burst('spark', a.x, A_TOP[a.kind], a.z, 5);
    Snd.pop();
    busy('collect', 0.3);
  }
  function jumpIn() {
    const p = G.p, P = Yard.POND, dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz) || 1;
    for (let s = 0.2; s < 3; s += 0.1) {
      const x = p.x + dx / d * s, z = p.z + dz / d * s;
      if (World.inWater(x, z)) { p.x = x + dx / d * 0.25; p.z = z + dz / d * 0.25; break; }
    }
    p.rot = Math.atan2(dx, dz);
    p.swim = true;
    World.burst('splash', p.x, P.water + 0.05, p.z, 10);
    World.ring(p.x, P.water + 0.01, p.z, true);
    Snd.splash();
    G.p.flapT = 0.4;
  }
  function paddle() {
    if (!useEnergy(0.5)) return;
    const p = G.p;
    p.needs.hygiene = Math.min(100, p.needs.hygiene + 4);
    World.burst('splash', p.x, Yard.POND.water + 0.05, p.z, 12);
    World.ring(p.x, Yard.POND.water + 0.01, p.z, true);
    Snd.splash();
    p.flapT = 0.5; p.happyT = 0.6;
    if (!p.warned.paddle) { p.warned.paddle = true; ptoast('첨벙첨벙! 물놀이를 하면 깨끗해져요'); }
    busy('paddle', 0.5);
  }
  // 아린이는 꽥, 하린이는 꿀꿀. 둘이 가까이에서 거의 같이 울면 하이파이브!
  function quack() {
    const p = G.p;
    if (p.busy) return;
    if (G.duo && highFive(p)) return;
    p.cryT = G.t;
    p.quackT = 0.35; p.flapT = 0.45;
    if (p === P2) Snd.oink(); else Snd.quack();
    World.float(p === P2 ? '꿀꿀!' : '꽥!', p.x + Math.sin(p.rot) * 0.3, (p.y || 0) + 1.3, p.z + Math.cos(p.rot) * 0.3);
    if (S.scene === 'out') S.animals.forEach((a, i) => {
      const r = G.art[i];
      if (r && !r.hop && Math.hypot(a.x - p.x, a.z - p.z) < 3.4) r.hv = 3;
    });
  }
  function highFive(p) {
    const o = otherOf(p);
    if (o.busy || p.swim || o.swim || !(G.t - (o.cryT || -9) < 0.9) || Math.hypot(o.x - p.x, o.z - p.z) > 1.6) return false;
    o.cryT = -9; p.cryT = -9;
    const mx = (p.x + o.x) / 2, mz = (p.z + o.z) / 2, y = Math.max(p.y || 0, o.y || 0);
    p.rot = Math.atan2(o.x - p.x, o.z - p.z); o.rot = Math.atan2(p.x - o.x, p.z - o.z);
    for (const q of [p, o]) { q.happyT = 1.6; q.flapT = 0.7; q.quackT = 0.3; }
    World.burst('heart', mx, y + 1.1, mz, 8);
    World.burst('spark', mx, y + 0.9, mz, 8);
    World.float('하이파이브!', mx, y + 1.7, mz);
    Snd.quack(); Snd.oink(); Snd.chime();
    S.stats.hi5 = (S.stats.hi5 || 0) + 1;
    if (S.stats.hi5 === 1) toast('아린이와 하린이가 하이파이브! 가까이에서 같이 울면 또 할 수 있어요');
    return true;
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
      say('개굴 아저씨', `개굴! 어서 와요, ${G.p.called}. 씨앗과 사료도 팔고, 동물 친구도 데려다줄게요. 키운 것과 요리는 내가 사 줄게요!`, { then: () => openPanel('shop') });
      return;
    }
    S.stats.shop++;
    openPanel('shop');
  }
  function useToilet(f) {
    const p = G.p;
    if (p.needs.bladder < 20) { say(p.name, '아직 화장실에 안 가도 괜찮아요.'); return; }
    busy('toilet', 2.4, () => {
      p.needs.bladder = 0;
      simulate(10, false);
      Snd.flush();
      own(p).washDue = S.min + 90;
      ptoast('시원해요! 이제 세면대에서 손을 씻어요');
    }, { f });
  }
  function washHands(f) {
    const p = G.p;
    faceTo(f.cx, f.cz);
    Snd.bubble();
    busy('wash', 1.4, () => {
      p.needs.hygiene = Math.min(100, p.needs.hygiene + 10);
      simulate(5, false);
      const o = own(p);
      if (o.washDue && S.min <= o.washDue) {
        p.needs.hygiene = Math.min(100, p.needs.hygiene + 8);
        S.stats.wash++; o.washDue = 0; p.happyT = 1.2;
        ptoast(p === P2 ? '손 씻기 최고! 깨끗한 돼지 습관이에요' : '손 씻기 최고! 깨끗한 오리 습관이에요');
        Snd.heart();
      } else ptoast('뽀득뽀득 손을 씻었어요');
    }, { f });
  }
  function takeBath(f) {
    const p = G.p;
    Snd.splash();
    busy('bath', 3.2, () => {
      p.needs.hygiene = 100;
      p.needs.energy = Math.min(100, p.needs.energy + 6);
      simulate(40, false);
      p.happyT = 1.5;
      ptoast('목욕 끝! 반짝반짝 깨끗해요');
      Snd.chime();
    }, { f });
  }
  function takeShower(f) {
    const p = G.p;
    Snd.water();
    busy('shower', 2.2, () => {
      p.needs.hygiene = Math.min(100, p.needs.hygiene + 60);
      simulate(20, false);
      p.happyT = 1.2;
      ptoast('샤워 끝! 상쾌해요');
      Snd.chime();
    }, { f });
  }
  function restSofa(f) {
    const p = G.p;
    if (p.needs.energy >= 96) { say(p.name, '지금은 기운이 넘쳐요!'); return; }
    busy('sofa', 2, () => {
      p.needs.energy = Math.min(100, p.needs.energy + 10);
      simulate(30, false);
      ptoast('소파에서 쉬었어요 (기력 +10)');
    }, { f });
  }
  const SHOWS = ['요리 방송에서 팬케이크 굽는 법을 봤어요', '동물 다큐멘터리에 오리 가족이 나왔어요!', '날씨 예보를 봤어요. 내일은 어떤 날씨일까요?', '만화 영화를 보고 깔깔 웃었어요', '농사 방송에서 호박 키우는 법을 배웠어요'];
  function watchTV(f) {
    const p = G.p;
    faceTo(f.cx, f.cz);
    Snd.pop();
    busy('tv', 2.6, () => {
      p.needs.energy = Math.min(100, p.needs.energy + 4);
      simulate(40, false);
      p.happyT = 1;
      toast(SHOWS[Math.floor(Math.random() * SHOWS.length)]);
    }, { f });
  }
  const BOOK_TIPS = [
    '물을 준 작물만 자라요. 비 오는 날은 하늘이 대신 물을 줘요.',
    '딸기와 토마토는 한 번 심으면 여러 번 딸 수 있어요.',
    '동물에게 매일 먹이를 주고 쓰다듬어 주면 하트가 쌓여요. 하트가 많으면 선물을 두 개 줄 때도 있어요.',
    '요리는 재료보다 훨씬 비싸게 팔려요. 호박죽은 300코인이나 해요!',
    '화장실에 다녀오면 손을 씻어요. 깨끗한 습관은 청결을 더 많이 올려 줘요.',
    '새벽 1시가 넘도록 깨어 있으면 저절로 잠들어요. 일찍 자요!',
  ];
  function readBook(f) {
    faceTo(f.cx, f.cz);
    Snd.pop();
    busy('read', 2, () => {
      simulate(30, false);
      G.p.happyT = 1;
      say('책', BOOK_TIPS[Math.floor(Math.random() * BOOK_TIPS.length)]);
    }, { f });
  }
  function doLaundry(f) {
    const p = G.p;
    faceTo(f.cx, f.cz);
    Snd.bubble();
    busy('laundry', 1.8, () => {
      p.needs.hygiene = Math.min(100, p.needs.hygiene + 6);
      simulate(30, false);
      toast('빨래를 돌렸어요. 옷이 보송보송해졌어요');
    }, { f });
  }
  function waterPot(f) {
    const t = f.top;
    World.burst('drop', t[0], t[1], t[2], 6);
    World.burst('spark', t[0], t[1] + 0.1, t[2], 3);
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
    const f = G.cookF, p = G.p;
    if (f) faceTo(f.cx, f.cz);
    busy('cook', 2.2, () => {
      addItem(id, 1);
      S.stats.cooked++;
      const first = !S.stats.dishes[id];
      S.stats.dishes[id] = (S.stats.dishes[id] || 0) + 1;
      simulate(30, false);
      Snd.chime();
      p.happyT = 1.2;
      World.float(`${ITEMS[id].n} 완성!`, p.x, 1.4, p.z);
      if (first) toast('요리 도감에 새 요리가 생겼어요!');
    }, { f });
  }
  function eat(id) {
    const it = ITEMS[id], p = G.p;
    if (!it || !it.food || !hasItem(id)) return;
    if (p.needs.hunger >= 97) { ptoast('배가 불러요!'); Snd.nope(); return; }
    takeItem(id);
    p.needs.hunger = Math.min(100, p.needs.hunger + it.food);
    p.needs.energy = Math.min(100, p.needs.energy + (it.en || 0));
    p.needs.bladder = Math.min(100, p.needs.bladder + it.food * 0.22 + (it.drink ? 12 : 0));
    simulate(10, false);
    Snd.munch();
    World.burst('crumb', p.x + Math.sin(p.rot) * 0.25, 0.75, p.z + Math.cos(p.rot) * 0.25, 5);
    p.happyT = 1.2;
    ptoast(`${josa(it.n, '을', '를')} 먹었어요 (배부름 +${it.food})`);
    refreshPanel();
  }
  // 자기 침대에서 자요. 푹 자면 밤이 지나가서 친구도 함께 아침을 맞아요.
  function goSleep(full) {
    closePanel();
    const me = G.p, f = G.bedF, o = actives().find(p => p !== me && p.busy && SLEEPY[p.busy.type]);
    if (o) { ptoast(`${josa(o.called, '이', '가')} 벌써 자고 있어요. 곧 아침이 와요`); return; }
    if (G.fade) return;
    Snd.snore();
    busy('sleep', 1.6, () => {
      if (full) for (const p of actives()) if (p !== me) finishBusy(p);
      busy('sleep', 1e9, null, { f });
      fadeTo(() => doSleep(full, me), () => {
        me.busy = null;
        if (full) wakeAll(S.scene);
        else { const b = World.house.bedOf(me.name); if (b) placeAt(b.x, b.z, b.rot, me); }
        me.happyT = 1.5;
        if (full) morningNote(); else toast(`${josa(me.called, '이', '가')} 낮잠을 잤어요 (기력 +30)`);
      });
    }, { f });
  }
  function doSleep(full, me) {
    if (full) {
      const mins = Math.max(60, 1800 - S.min);
      simulate(mins, true);
      for (const p of actives()) p.needs.energy = clamp(p.needs.energy + mins / 60 * 12, 0, 100);
      S.day++; S.min = 360;
      newDay();
      S.stats.slept++;
      save(true);
    } else {
      simulate(120, true);
      me.needs.energy = Math.min(100, me.needs.energy + 30);
    }
  }
  // 쓰러지거나 너무 늦으면 밤이 지나가요. 집 안이면 그 집에서, 마당이면 쓰러진 아이의 집(둘 다면 아린이네)에서 일어나요.
  function passOut(msg, who) {
    const ps = actives(), scene = S.scene !== 'out' ? S.scene : who ? homeOf(who) : 'in';
    for (const p of ps) { finishBusy(p); G.p = p; busy('faint', 1e9); }
    G.p = P1;
    closePanel();
    fadeTo(() => { wakeAll(scene); for (const p of ps) { G.p = p; busy('faint', 1e9); } G.p = P1; doSleep(true); }, () => {
      for (const p of ps) p.busy = null;
      wakeAll(scene);
      say((who || P1).name, msg);
      morningNote();
    });
  }
  function morningNote() {
    const w = S.weather === 'rain' ? '오늘은 비가 와요. 작물에 물을 안 줘도 쑥쑥 자라요.' : '오늘은 해가 쨍쨍한 맑은 날이에요.';
    say('아린', `${S.day}일째 아침이에요! ${w} 우편함에 새 편지가 와 있어요.`);
  }

  // ---------------- 무엇과 마주 보고 있나 ----------------
  function farmTarget(k) {
    const f = S.farm[k], [cx, cz] = cellC(k);
    const T = (label, act) => ({ label, act, at: [cx, 0.8, cz], mark: { x: cx, y: 0.11, z: cz, w: 0.92, d: 0.92 } });
    if (!f.c) {
      const seed = currentSeed();
      if (!seed) return T('씨앗이 없어요', () => say(G.p.name, '씨앗이 없어요. 개굴 상점에서 씨앗을 사 와요!'));
      return T(`${ITEMS[seed].n} 심기`, () => plant(k, seed));
    }
    if (f.r) return T(`${ITEMS[f.c].n} 수확하기`, () => harvest(k));
    if (!f.w && S.weather !== 'rain') return T('물 주기', () => water(k));
    const pct = Math.floor(f.g / (CROPS[f.c].h * 60) * 100);
    return T(`${ITEMS[f.c].n} 자라는 중 ${pct}%`, () => toast(`물을 먹고 쑥쑥 자라는 중이에요 (${pct}%)`));
  }
  function animalTarget(i) {
    const a = S.animals[i], A = ANIMALS[a.kind];
    const base = { animal: i, at: [a.x, A_TOP[a.kind] + 0.4, a.z], mark: { x: a.x, y: 0.02, z: a.z, w: A_RAD[a.kind] * 2 + 0.3, d: 0, round: true } };
    if (a.ready) return Object.assign(base, { label: `${a.name}: ${A.verb}`, act: () => collect(i) });
    if (!a.fed) return Object.assign(base, { label: `${a.name}에게 먹이 주기`, act: () => feedAnimal(i) });
    if (!a.petted) return Object.assign(base, { label: `${a.name} 쓰다듬기`, act: () => petAnimal(i, false) });
    return Object.assign(base, { label: `${a.name} · 선물까지 ${Math.max(1, Math.ceil(a.timer / 60))}시간`, act: () => petAnimal(i, true) });
  }
  const FURN_USE = {
    // 침대는 주인이 있어요: who가 없으면 아린이, '하린'이면 하린이 침대
    bed: f => {
      const me = G.p, owner = f.who || '아린';
      if (owner === me.name) return ['침대에 눕기', () => { G.bedF = f; openPanel('bed', `${me.called} 침대`); }];
      const nm = owner === '아린' ? '아린이' : owner === '하린' ? '하린이' : owner;
      const mine = me === P2 ? '하린이 침대는 하린이네 집 하린방에 있어요!' : '아린이 침대는 아린이네 집 아린방에 있어요!';
      return ['침대', () => say(me.name, `${nm} 침대예요. ${mine}`)];
    },
    closet: () => ['옷장 열기', () => openPanel('closet')],
    radio: () => [S.music ? '라디오 끄기' : '라디오 켜기', toggleRadio],
    tv: f => ['텔레비전 보기', () => watchTV(f)],
    cook: f => ['요리하기', () => { G.cookF = f; openPanel('cook'); }],
    eat: () => ['냉장고 열기', () => openPanel('eat', '냉장고')],
    table: () => ['식탁에서 먹기', () => openPanel('eat', '식탁')],
    toilet: f => ['화장실 가기', () => useToilet(f)],
    wash: f => ['손 씻기', () => washHands(f)],
    bath: f => ['목욕하기', () => takeBath(f)],
    shower: f => ['샤워하기', () => takeShower(f)],
    sofa: f => ['소파에서 쉬기', () => restSofa(f)],
    pot: f => ['화분에 물 주기', () => waterPot(f)],
    desk: () => ['일기장 보기', () => openPanel('diary')],
    books: f => ['책 읽기', () => readBook(f)],
    laundry: f => ['빨래하기', () => doLaundry(f)],
    store: () => ['창고 선반 보기', () => openPanel('bag', '창고 선반')],
  };
  function furnTarget(f) {
    const u = FURN_USE[f.use];
    if (!u) return null;
    const b = f.box, mark = { x: (b[0] + b[2]) / 2, y: 0.006, z: (b[1] + b[3]) / 2, w: b[2] - b[0] - 0.1, d: b[3] - b[1] - 0.1 };
    // 친구가 쓰고 있는 가구는 기다려요
    const o = G.duo && actives().find(q => q !== G.p && q.busy && q.busy.f === f);
    if (o) return { label: `${josa(o.called, '이', '가')} 쓰는 중`, act: () => ptoast(`${josa(o.called, '이', '가')} 다 쓸 때까지 기다려요`), at: f.at, mark };
    const [label, act] = u(f);
    return { label, act, at: f.at, mark };
  }
  function placeTarget(it) {
    switch (it.kind) {
      case 'furn': return furnTarget(it);
      case 'tree': { const n = S.trees[it.key] || 0; return { label: n ? '사과나무 흔들기' : '사과나무', act: () => shakeTree(it), at: it.at, mark: { x: it.x, y: 0.02, z: it.z, w: 1.1, d: 0, round: true } }; }
      case 'mail': return { label: S.letter.unread ? '편지 읽기' : '우편함', act: readLetter, at: it.at };
      case 'coop': return { label: '닭장', act: () => say(G.p.name, '닭들이 쉬는 작은 닭장이에요. 꼬꼬댁!'), at: it.at };
      case 'door': {
        const sc = it.scene || 'in';
        return { label: sc === homeOf(G.p) ? '집에 들어가기' : `${HOMES[sc].name}에 놀러 가기`, act: () => enterHouse(sc), at: it.at };
      }
      case 'shop': return { label: shopOpen() ? '개굴 상점' : '개굴 상점 (준비 중)', act: visitShop, at: it.at };
      case 'exit': return { label: '마당으로 나가기', act: exitHouse, at: it.at };
    }
    return null;
  }
  function getTarget() {
    const p = G.p, fx = Math.sin(p.rot), fz = Math.cos(p.rot);
    const qx = p.x + fx * 0.55, qz = p.z + fz * 0.55;
    if (S.scene === 'out') {
      if (p.swim) return { label: '물장구 치기', act: paddle, at: [p.x, 1.25, p.z] };
      let best = -1, bd = 0.45;
      S.animals.forEach((a, i) => {
        const d = Math.hypot(a.x - qx, a.z - qz) - A_RAD[a.kind];
        if (d < bd) { bd = d; best = i; }
      });
      if (best >= 0) return animalTarget(best);
      const k = Math.floor(p.x + fx * 0.75) + ',' + Math.floor(p.z + fz * 0.75);
      if (S.farm[k]) return farmTarget(k);
      const it = World.pick(qx, qz, p.x, p.z);
      if (it) return placeTarget(it);
      const wx = p.x + fx * 0.9, wz = p.z + fz * 0.9;
      if (World.inWater(wx, wz)) return { label: '연못에 뛰어들기', act: jumpIn, at: [wx, 0.8, wz] };
      return null;
    }
    const it = World.pick(qx, qz, p.x, p.z);
    return it ? placeTarget(it) : null;
  }
  // i번째 아이가 A 버튼을 눌렀어요 (0 아린이, 1 하린이)
  function doAction(i = 0) {
    if (G.ui.title) return;
    if (G.ui.dialog) { advanceDialog(); return; }
    const p = G.pl[i];
    if (G.ui.panel || G.fade || !p || (i && !G.duo) || p.busy) return;
    G.p = p;
    const tg = getTarget();
    if (tg && tg.act) tg.act(); else quack();
    G.p = P1;
  }
  // 꽥(아린이) / 꿀꿀(하린이)
  function cry(i = 0) {
    if (G.ui.title || G.ui.panel || G.fade) return;
    if (G.ui.dialog) { advanceDialog(); return; }
    if (i && !G.duo) return;
    G.p = G.pl[i]; quack(); G.p = P1;
  }

  // ---------------- 움직임 ----------------
  const herdCircles = [];
  // 누르고 있는 키와 조이스틱으로 가고 싶은 쪽을 구해요. 혼자 할 때는 WASD와 방향키 모두 아린이 거예요.
  function inputOf(p) {
    const grp = p === P2 ? 2 : 1;
    let ix = 0, iz = 0;
    for (const c of G.down) {
      const m = MOVE[c];
      if (m && (m[0] === grp || (!G.duo && grp === 1))) { ix += m[1]; iz += m[2]; }
    }
    ix = clamp(ix, -1, 1); iz = clamp(iz, -1, 1);
    if (p.joy.active) { ix += p.joy.x; iz += p.joy.y; }
    return [ix, iz];
  }
  function updatePlayer(dt) {
    const p = G.p, out = S.scene === 'out';
    let [ix, iz] = inputOf(p);
    let len = Math.hypot(ix, iz);
    if (len > 1) { ix /= len; iz /= len; len = 1; }
    const go = len > 0.12, sp = (p.swim ? SWIM : WALK) * (p.needs.energy < 15 ? 0.6 : 1) * Math.min(1, len * 1.25);
    const k2 = Math.min(1, dt * (go ? 10 : 14));
    p.vx += ((go ? ix / len * sp : 0) - p.vx) * k2;
    p.vz += ((go ? iz / len * sp : 0) - p.vz) * k2;
    const v = Math.hypot(p.vx, p.vz);
    if (v > 0.02) {
      herdCircles.length = 0;
      if (out) S.animals.forEach(a => herdCircles.push({ x: a.x, z: a.z, r: A_RAD[a.kind] * 0.8 }));
      let tx = p.x + p.vx * dt, tz = p.z + p.vz * dt;
      // 둘이 할 때는 한 화면에 함께 보이도록 친구에게서 너무 멀어지지 않아요
      if (G.duo) {
        const o = otherOf(p), lim = World.reach();
        if (Math.abs(tx - o.x) > lim.x && Math.abs(tx - o.x) > Math.abs(p.x - o.x)) tx = p.x;
        if (Math.abs(tz - o.z) > lim.z && Math.abs(tz - o.z) > Math.abs(p.z - o.z)) tz = p.z;
      }
      const [nx, nz] = World.collide(tx, tz, R, herdCircles);
      p.x = nx; p.z = nz;
    }
    if (go) {
      let d = Math.atan2(ix, iz) - p.rot;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      p.rot += d * Math.min(1, dt * 14);
    }
    p.moving = v > 0.3;
    p.walk += dt * (p.swim ? 7 : 12) * Math.min(1, v / WALK + 0.2);
    if (out) {
      const sw = World.inWater(p.x, p.z);
      if (sw !== p.swim) {
        World.burst('splash', p.x, Yard.POND.water + 0.05, p.z, 8);
        World.ring(p.x, Yard.POND.water + 0.01, p.z, false);
        Snd.splash();
        if (sw && !p.warned.swim) { p.warned.swim = true; toast(`첨벙! ${josa(p.called, '은', '는')} 수영을 잘해요`); }
      }
      p.swim = sw;
      if (p.swim && p.moving && Math.random() < dt * 3) World.ring(p.x, Yard.POND.water + 0.01, p.z, false);
      // 집 현관문으로 걸어 들어가요 (아린이네, 하린이네)
      if (iz < -0.3) for (const sc in HOMES) {
        const d = HOMES[sc].door;
        if (Math.abs(p.x - d.x) < 0.42 && p.z < d.z + 0.3) { enterHouse(sc); break; }
      }
    } else if (World.house.exitTest(p.x, p.z)) exitHouse();
  }
  function updateAnimals(dt) {
    S.animals.forEach((a, i) => {
      let r = G.art[i];
      if (!r) r = G.art[i] = { tx: a.x, tz: a.z, idle: rnd(0, 2), walk: 0, moving: false, rot: rnd(-3, 3), want: null, hop: 0, hv: 0, peckT: 0, eat: 0 };
      const [x0, x1] = penX(a.kind), [z0, z1] = penZ(a.kind);
      if (r.idle > 0) {
        r.idle -= dt; r.moving = false;
        if (r.idle <= 0) { r.tx = rnd(x0, x1); r.tz = rnd(z0, z1); }
        if (a.kind === 'chicken' && r.peckT <= 0 && Math.random() < dt * 0.6) r.peckT = 0.9;
        else if (a.kind === 'pig' && r.peckT <= 0 && Math.random() < dt * 0.25) r.peckT = 1.4; // 코로 땅을 킁킁
      } else {
        const dx = r.tx - a.x, dz = r.tz - a.z, d = Math.hypot(dx, dz);
        if (d < 0.08) r.idle = rnd(1.5, 5);
        else {
          const sp = A_SPD[a.kind];
          a.x += dx / d * Math.min(d, sp * dt); a.z += dz / d * Math.min(d, sp * dt);
          r.want = Math.atan2(dx, dz);
          r.moving = true;
          r.walk += dt * (a.kind === 'chicken' ? 14 : 8);
        }
      }
      a.x = clamp(a.x, x0, x1); a.z = clamp(a.z, z0, z1);
      if (r.want !== null) { let dd = r.want - r.rot; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); r.rot += dd * Math.min(1, dt * 6); }
      if (r.hv || r.hop > 0) { r.hv -= 13 * dt; r.hop += r.hv * dt; if (r.hop <= 0) { r.hop = 0; r.hv = 0; } }
      r.peckT = Math.max(0, r.peckT - dt);
      r.eat = Math.max(0, r.eat - dt);
    });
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
  // 대화는 말을 건 아이(actor)를 기억했다가, 다음 일(then, 고르기)도 그 아이 기준으로 해요
  function say(who, text, opt) {
    G.ui.queue.push(Object.assign({ who, text, actor: G.p }, opt || {}));
    if (!G.ui.dialog) nextDialog();
  }
  function clearInput(joys) {
    G.down.clear();
    if (joys) for (const p of G.pl) p.joy.active = false;
  }
  function nextDialog() {
    const d = G.ui.queue.shift();
    if (!d) { G.ui.dialog = null; $('dialog').hidden = true; return; }
    G.ui.dialog = d; clearInput(false);
    $('dWho').textContent = d.who;
    $('dWho').classList.toggle('pink', d.who === '하린');
    $('dText').textContent = d.text;
    $('dBtns').innerHTML = d.choices ? d.choices.map((ch, i) => `<button type="button" data-i="${i}">${esc(ch.t)}</button>`).join('') : '<span class="more">▼ 눌러서 계속</span>';
    $('dialog').hidden = false;
  }
  function advanceDialog() {
    const d = G.ui.dialog;
    if (!d || d.choices) return;
    nextDialog();
    if (d.then) { G.p = d.actor || P1; d.then(); G.p = P1; }
  }
  function chooseDialog(i) {
    const d = G.ui.dialog;
    if (!d || !d.choices) return;
    const ch = d.choices[i];
    nextDialog();
    if (ch && ch.f) { G.p = d.actor || P1; ch.f(); G.p = P1; }
  }

  const PANEL = {
    shop: { title: '개굴 상점', icon: 'frog' },
    cook: { title: '부엌 · 요리하기', icon: 'pancake' },
    eat: { title: '냉장고', icon: 'apple' },
    bag: { title: '가방', icon: 'seed_radish' },
    closet: { title: '옷장', icon: 'acc_bow', icon2: 'acc_ribbon' },
    diary: { title: '아린이의 일기장', icon: 'arin' },
    bed: { title: '아린이 침대', icon: 'arin', icon2: 'harin' },
    help: { title: '도움말', icon: 'arin' },
  };
  // 창은 연 아이(G.ui.who) 기준이에요. 창이 열려 있는 동안은 둘 다 잠깐 멈춰요.
  const panelMe = () => G.pl[G.ui.who] || P1;
  function openPanel(kind, title) {
    if (G.ui.title || G.ui.dialog) return;
    const P = PANEL[kind];
    G.ui.panel = kind; G.ui.who = G.p === P2 ? 1 : 0; clearInput(true);
    G.ui.resetArm = false;
    const tag = G.duo && (kind === 'eat' || kind === 'closet') ? ` · ${G.p.called}` : '';
    $('pTitle').textContent = (title || (kind === 'diary' && G.duo ? '아린이와 하린이의 일기장' : P.title)) + tag;
    $('pIcon').src = Art.iconURL(G.ui.who && P.icon2 ? P.icon2 : P.icon);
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
      const ids = ITEM_ORDER.filter(id => ITEMS[id].food && (S.inv[id] || 0) > 0), me = panelMe();
      const head = `<p class="lead">${G.duo ? me.called + ' · ' : ''}배부름 ${Math.round(me.needs.hunger)} / 100 · 화장실 ${Math.round(me.needs.bladder)} / 100</p>`;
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
      if (it.food) acts += G.duo ? btn('eat', `data-id="${sel}" data-who="0"`, '아린이가 먹기') + btn('eat', `data-id="${sel}" data-who="1"`, '하린이가 먹기') : btn('eat', `data-id="${sel}"`, '먹기');
      if (it.t === 'seed') acts += btn('seed', `data-id="${sel}"`, S.seed === sel ? '심을 씨앗으로 골랐어요' : '이 씨앗 심기', S.seed === sel);
      const info = [it.d];
      if (it.food) info.push(`배부름 +${it.food}${it.en ? ' · 기력 +' + it.en : ''}`);
      if (it.sell) info.push(`판매 ${it.sell}코인`);
      return `<div class="detail">${iconImg(sel)}<div><b>${it.n} ×${S.inv[sel]}</b><small>${info.join(' · ')}</small><div class="acts">${acts}</div></div></div>` +
        `<div class="grid">${ids.map(id => `<button type="button" class="slot ${id === sel ? 'on' : ''}" data-act="sel" data-id="${id}" aria-label="${ITEMS[id].n} ${S.inv[id]}개">${iconImg(id)}<span>${S.inv[id]}</span></button>`).join('')}</div>`;
    },
    closet() {
      const me = panelMe(), wear = wearOf(me);
      return `<p class="lead">${G.duo ? josa(me.called, '이', '가') + ' ' : ''}입고 싶은 것을 골라요. 개굴 상점에서 더 살 수 있어요.</p><div class="grid big">` + Object.entries(ACCS).map(([id, a]) => {
        const own = S.acc.owned.includes(id);
        return `<button type="button" class="slot ${wear === id ? 'on' : ''}" data-act="wear" data-id="${id}" ${own ? '' : 'disabled'}>${iconImg('acc_' + id)}<em>${a.n}</em>${own ? '' : `<small>상점 ${a.price}코인</small>`}</button>`;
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
      h += `<h3>생활 기록</h3><p class="note">푹 잔 밤 ${S.stats.slept}번 · 손 씻기 ${S.stats.wash}번 · 쓰다듬기 ${S.stats.pets}번 · 읽은 편지 ${S.stats.letters}통${S.stats.hi5 ? ` · 하이파이브 ${S.stats.hi5}번` : ''}</p>`;
      return h;
    },
    bed() {
      const me = panelMe(), m = S.min % 1440;
      const canFull = S.min >= 18 * 60 || me.needs.energy < 25;
      return `<p class="lead">지금은 ${fmtTime(m)} · ${G.duo ? me.called + ' ' : ''}기력 ${Math.round(me.needs.energy)} / 100</p><div class="choices">${btn('sleep', 'data-v="full"', '푹 자기 — 다음 날 아침 6시까지', !canFull)}${btn('sleep', 'data-v="nap"', '낮잠 자기 — 2시간 (기력 +30)')}</div>` +
        (canFull ? `<p class="note">자는 동안에도 물을 준 작물은 자라요.${G.duo ? ' 푹 자면 밤이 지나가서 친구도 함께 아침을 맞아요.' : ''} 아침에 자동으로 저장돼요.</p>` : '<p class="note">푹 자기는 저녁 6시부터 할 수 있어요. 피곤하면 낮잠을 자요.</p>');
    },
    help() {
      return `<h3>조작</h3><ul class="list">
        <li><b>이동</b> 방향키·WASD, 또는 왼쪽 동그란 조이스틱 (살짝 밀면 천천히 걸어요)</li>
        <li><b>A 버튼</b> Space·Z — 앞에 있는 것과 하기 (심기, 물 주기, 수확, 먹이, 문, 가구…)</li>
        <li><b>꽥 버튼</b> Q — 아린이가 꽥! 하고 울어요</li>
        <li><b>가방</b> I · <b>씨앗 바꾸기</b> C · <b>일기장</b> J · <b>닫기</b> Esc</li></ul>
        <h3>둘이 하기 (분홍 돼지 하린이)</h3><ul class="list">
        <li>아래 도구 막대의 <b>🐷 둘이 하기</b>를 누르면 한 화면에서 두 사람이 함께 해요. 다시 누르면 혼자 하기로 돌아가요.</li>
        <li><b>컴퓨터</b> 아린이는 WASD로 걷고 Space(E)로 하기, Q로 꽥. 하린이는 방향키로 걷고 Enter(/)로 하기, 오른쪽 Shift(.)로 꿀꿀.</li>
        <li><b>태블릿</b> 왼쪽 조이스틱과 노란 버튼은 아린이, 오른쪽 조이스틱과 분홍 버튼은 하린이예요.</li>
        <li>둘은 언제나 같은 곳에 있어요. 한 명이 문을 지나면 함께 들어가고, 너무 멀리 떨어지면 더 못 가요.</li>
        <li>코인, 가방, 밭과 동물은 함께 써요. 기력·배부름·화장실·청결은 각자 따로예요.</li>
        <li>한 명이 침대에서 푹 자면 밤이 지나가서 둘 다 아침을 맞아요.</li>
        <li>둘이 가까이 서서 거의 같이 꽥, 꿀꿀 하면 하이파이브를 해요!</li></ul>
        <h3>아린이네 집</h3><ul class="list">
        <li>현관으로 들어오면 복도가 거실과 부엌으로 이어져요. 복도 위쪽에 석원방과 아린방, 맨 왼쪽에 창고가 있어요.</li>
        <li>아린이는 아린방 침대에서 자요. 세탁실은 부엌 가스레인지 바로 뒤에 있고, 부엌에서 들어가요.</li>
        <li>화장실은 현관 옆과 안방에 두 곳이에요. 안방 화장실은 안방 오른쪽 통로로만 들어가고, 샤워기가 있어요. 통로 끝에는 옷장이 있어요.</li>
        <li>부엌은 넓어요. 위쪽에 식탁, 오른쪽 벽에 싱크대와 가스레인지, 아래쪽 벽에 싱크대와 냉장고가 있어요.</li></ul>
        <h3>하린이네 집 (마당 왼쪽 분홍 지붕)</h3><ul class="list">
        <li>방이 두 개인 투룸 집이에요. 위쪽에 하린방과 작은방이 나란히 있고, 아래쪽에 거실과 부엌, 오른쪽에 욕조와 샤워기가 있는 화장실이 있어요.</li>
        <li>하린이는 하린방 침대에서 자요. 아린이도 놀러 가서 부엌과 화장실을 쓸 수 있어요.</li></ul>
        <h3>아린이 돌보기</h3><ul class="list">
        <li><b>기력</b> 일하면 줄어요. 침대에서 자거나 소파에서 쉬어요.</li>
        <li><b>배부름</b> 시간이 지나면 줄어요. 냉장고나 식탁에서 먹어요.</li>
        <li><b>화장실</b> 먹고 마시면 차요. 가득 차기 전에 화장실에 가고, 손도 씻어요.</li>
        <li><b>청결</b> 샤워나 목욕을 하거나 연못에서 물장구를 쳐요. 아린이네 샤워기는 안방 화장실에, 욕조는 하린이네 화장실에 있어요.</li></ul>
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
    eat: d => {
      if (d.who !== undefined) G.p = G.pl[Number(d.who)] || P1;
      if (G.p.busy && SLEEPY[G.p.busy.type]) { toast(`${josa(G.p.called, '은', '는')} 자고 있어요`); return; }
      eat(d.id);
    },
    sel: d => { G.ui.bagSel = d.id; refreshPanel(); },
    seed: d => { S.seed = d.id; toast(`${josa(ITEMS[d.id].n, '을', '를')} 심을게요`); refreshPanel(); },
    wear: d => { if (G.p === P2) S.harin.wear = d.id; else S.acc.wear = d.id; G.p.happyT = 1; Snd.pop(); refreshPanel(); },
    sleep: d => goSleep(d.v === 'full'),
    save: () => { save(true); toast('저장했어요'); },
    reset: () => {
      if (!G.ui.resetArm) { G.ui.resetArm = true; refreshPanel(); return; }
      G.ui.resetArm = false;
      closePanel();
      const duo = G.duo;
      S = newState(); G.art = [];
      S.harin.on = duo;
      placeFromState();
      updateDuoUI();
      S.intro = true;
      introDialog();
      if (duo) introHarin();
      save(true);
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
  // 상태 카드: 아린이(#needs)와 하린이(#needs2, 둘이 할 때만)
  function buildHUD() {
    const card = nm => `<b class="nm">${nm}</b>` + NEED_DEF.map(([k, l]) => `<div class="need ${k}"><span>${l}</span><i><b></b></i></div>`).join('');
    $('needs').innerHTML = card('아린이');
    $('needs2').innerHTML = card('하린이');
  }
  function fillNeeds(box, nd) {
    for (const [k] of NEED_DEF) {
      const v = nd[k], el = box.querySelector('.need.' + k);
      el.querySelector('b').style.width = v.toFixed(1) + '%';
      el.classList.toggle('bad', k === 'bladder' ? v >= 75 : v <= 25);
      el.title = `${Math.round(v)} / 100`;
    }
  }
  let lastSeedIcon = '';
  function placeName() {
    if (S.scene === 'out') return '마당';
    if (G.duo) return HOMES[S.scene].name;
    const r = World.house.roomAt(P1.x, P1.z) || '집';
    return S.scene === 'in2' ? '하린이네 ' + r : r;
  }
  function updateHUD() {
    if (!S || !P1.needs) return;
    fillNeeds($('needs'), P1.needs);
    if (G.duo) fillNeeds($('needs2'), P2.needs);
    $('hDay').textContent = `${S.day}일째`;
    $('hTime').textContent = fmtTime(S.min);
    $('hWeather').textContent = S.weather === 'rain' ? '비' : World.night > 0.5 ? '밤' : '맑음';
    $('hPlace').textContent = placeName();
    $('hCoins').textContent = S.coins;
    const sd = currentSeed();
    const icon = sd || 'seed_radish';
    if (icon !== lastSeedIcon) { $('seedImg').src = Art.iconURL(icon); lastSeedIcon = icon; }
    $('seedImg').style.opacity = sd ? '1' : '0.4';
    $('seedTxt').textContent = sd ? `${ITEMS[sd].n.replace(' 씨앗', '')} ${S.inv[sd]}` : '씨앗 0';
    $('btnSound').textContent = Snd.st.on ? '🔊' : '🔇';
    $('btnSound').setAttribute('aria-pressed', String(Snd.st.on));
    $('btnSound').setAttribute('aria-label', Snd.st.on ? '소리 끄기' : '소리 켜기');
  }
  const tutDone = k => (S.stats[k] || 0) > 0;
  function needHint(p) {
    const n = p.needs, h2 = S.scene === 'in2' || (S.scene === 'out' && p === P2);
    if (n.bladder >= 80) return h2 ? '화장실이 급해요! 하린이네 화장실로 가요' : '화장실이 급해요! 현관 옆 화장실이나 안방 화장실로 가요';
    if (n.hunger <= 20) return '배고파요. 부엌 냉장고나 식탁에서 먹어요';
    if (n.energy <= 20) return p === P2 ? '졸려요. 하린이네 집 하린방 침대에서 자거나 소파에서 쉬어요' : '졸려요. 아린방 침대에서 자거나 거실 소파에서 쉬어요';
    if (n.hygiene <= 20) return h2 ? '꼬질꼬질해요. 하린이네 화장실에서 목욕하거나 샤워해요' : '꼬질꼬질해요. 안방 화장실에서 샤워하거나 연못에서 물장구를 쳐요';
    return '';
  }
  function updateHint() {
    const el = $('hint');
    if (G.ui.title || G.ui.panel || G.ui.dialog) { el.hidden = true; return; }
    let t = '', warn = false;
    for (const p of actives()) {
      const h = needHint(p);
      if (h) { t = (G.duo ? p.called + ' · ' : '') + h; warn = true; break; }
    }
    if (!t) {
      const st = TUTORIAL.find(x => !tutDone(x.k));
      if (st) t = '할 일 · ' + st.t;
      else if (S.min % 1440 >= 21 * 60 || S.min >= 1440) t = G.duo ? '밤이 깊었어요. 아린이는 아린방, 하린이는 하린이네 하린방 침대에서 푹 자요' : '밤이 깊었어요. 아린방 침대에서 푹 자요';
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
    S.px = P1.x; S.pz = P1.z; S.rot = P1.rot;
    if (G.duo) { const h = S.harin; h.px = P2.x; h.pz = P2.z; h.rot = P2.rot; h.scene = S.scene; }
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
      if (cs.savedAt > localT) { G.loaded = cs; G.wantDuo = !!cs.harin.on; S = JSON.parse(JSON.stringify(cs)); G.art = []; placeFromState(); showTitle(); }
    } else if (cs.savedAt > (S.savedAt || 0) + 60000) {
      say('아린', '다른 곳에서 더 나중에 저장한 하루가 있어요. 그 하루를 불러올까요?', { choices: [
        { t: '불러오기', f: () => { S = cs; G.art = []; placeFromState(); updateDuoUI(); toast('불러왔어요'); } },
        { t: '지금 하루 계속하기', f: () => save(true) },
      ] });
    }
  }
  function placeFromState() {
    for (const p of G.pl) { p.busy = null; p.target = null; p.joy.active = false; }
    G.p = P1; G.fade = null; G.doorOpen = null;
    bindPlayers();
    const sc = S.scene === 'out' || HOMES[S.scene] ? S.scene : 'in';
    setScene(sc);
    // 저장된 자리가 벽이나 가구 속이면 침대 앞에서 일어나요
    const fine = (x, z) => Number.isFinite(x) && Number.isFinite(z) && spotOK(x, z, false, 0.3);
    const ok1 = fine(S.px, S.pz);
    if (ok1) placeAt(S.px, S.pz, Number.isFinite(S.rot) ? S.rot : 0, P1);
    else wakeAll(sc === 'out' ? 'in' : sc);
    if (G.duo && ok1) {
      const h = S.harin;
      if (h.scene === S.scene && fine(h.px, h.pz)) placeAt(h.px, h.pz, Number.isFinite(h.rot) ? h.rot : 0, P2);
      else { const [x, z] = spotNear(P1.x, P1.z, P1.rot); placeAt(x, z, P1.rot, P2); }
    }
    if (S.scene === 'out') for (const p of actives()) p.swim = World.inWater(p.x, p.z);
    Snd.setMusic(!!S.music);
    World.clearFx();
    World.snap(G);
  }

  // ---------------- 시작 화면 ----------------
  function showTitle() {
    G.ui.title = true;
    $('title').hidden = false;
    const has = !!G.loaded, nb = $('btnNew');
    $('btnContinue').hidden = !has;
    nb.className = has ? 'reset' + (G.ui.newArm ? ' arm' : '') : 'go';
    nb.textContent = has ? (G.ui.newArm ? '한 번 더 누르면 저장이 지워져요' : '🔄 처음부터 시작 (저장 초기화)') : '마을로 들어가기 🌳';
    $('saveInfo').textContent = has ? `저장된 하루: ${G.loaded.day}일째 · ${G.loaded.coins}코인` : '';
    for (const [id, on] of [['mSolo', !G.wantDuo], ['mDuo', G.wantDuo]]) {
      $(id).classList.toggle('on', on);
      $(id).setAttribute('aria-pressed', String(on));
    }
  }
  function beginGame(fresh) {
    if (!G.gl) return;
    Snd.init();
    if (fresh || !G.loaded) { S = newState(); G.art = []; }
    else S = migrate(JSON.parse(JSON.stringify(G.loaded))) || newState();
    S.harin.on = G.wantDuo;
    G.ui.title = false; G.ui.newArm = false;
    $('title').hidden = true;
    placeFromState();
    updateDuoUI();
    if (!S.intro) { S.intro = true; introDialog(); }
    if (G.duo && !S.harin.met) introHarin();
    save(false);
  }
  function introDialog() {
    say('아린', '꽥! 안녕? 나는 노란 오리 아린이야. 우리 집에 온 걸 환영해!');
    say('아린', '집 안에는 내 방(아린방)이랑 석원방, 거실, 넓은 부엌, 안방, 화장실이 있고, 마당에는 밭이랑 동물 친구들, 연못이 있어. 울타리 안에는 닭이랑 소, 돼지들이 살아.');
    say('아린', '조이스틱이나 방향키로 걷고, A 버튼으로 앞에 있는 것과 무엇이든 해 봐. 화면 아래 "할 일"을 따라가면 쉬워!');
  }
  function introHarin() {
    S.harin.met = true;
    say('하린', '꿀꿀! 안녕, 나는 분홍 돼지 하린이야. 마당 왼쪽 분홍 지붕 집이 우리 집이야. 방이 두 개나 있어!');
    say('하린', '컴퓨터에서는 아린이는 WASD와 스페이스, 나는 방향키와 Enter로 움직여. 태블릿에서는 오른쪽 조이스틱과 분홍 버튼이 내 거야!');
  }
  // 둘이 하기 켜고 끄기: 하린이는 아린이 옆에 나타나요
  function setDuo(on) {
    if (G.ui.title || on === G.duo || G.fade || G.ui.dialog) return;
    if (!on && P2.busy) { toast('하린이가 하던 일을 마치면 바꿀 수 있어요'); return; }
    if (G.ui.panel) closePanel();
    S.harin.on = on; G.duo = on;
    if (on) {
      const [x, z] = spotNear(P1.x, P1.z, P1.rot);
      placeAt(x, z, 0, P2);
      P2.busy = null; P2.target = null;
      if (S.scene === 'out') P2.swim = World.inWater(x, z);
      P2.happyT = 1.2; P2.quackT = 0.35;
      World.burst('heart', x, 1.1, z, 5);
      Snd.oink();
      if (!S.harin.met) introHarin();
      else toast('하린이가 왔어요! 둘이 함께 놀아요');
    } else {
      P2.target = null;
      toast('하린이는 집에 쉬러 갔어요. 이제 혼자 해요');
    }
    updateDuoUI(); updateHUD();
    save(false);
  }
  function updateDuoUI() {
    const on = G.duo, b = $('btnDuo');
    $('screen').classList.toggle('duo', on);
    $('needsBox').classList.toggle('duo', on);
    $('needs2').hidden = !on;
    b.querySelector('em').textContent = on ? '혼자 하기' : '둘이 하기';
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? '혼자 하기로 바꾸기' : '하린이와 둘이 하기');
  }

  // ---------------- 입력 ----------------
  const paused = () => G.ui.title || !!G.ui.panel || !!G.ui.dialog;
  const blocked = () => G.ui.title || !!G.ui.dialog || !!G.fade || actives().some(p => p.busy && SLEEPY[p.busy.type]);
  function onKey(e) {
    Snd.init();
    const code = e.code;
    if (G.ui.title) {
      // 시작 화면의 버튼에 초점이 있으면 그 버튼이 알아서 해요
      if ((code === 'Enter' || code === 'Space') && !(e.target && e.target.closest && e.target.closest('button'))) { e.preventDefault(); beginGame(!G.loaded); }
      return;
    }
    if (G.ui.dialog) {
      if (ACT1.includes(code) || ACT2.includes(code) || code === 'KeyX' || code === 'Escape') {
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
    if (MOVE[code]) { G.down.add(code); e.preventDefault(); return; }
    if (e.repeat) { if (ACT1.includes(code) || ACT2.includes(code) || CRY2.includes(code)) e.preventDefault(); return; }
    if (ACT1.includes(code) || (!G.duo && ACT2.includes(code))) { e.preventDefault(); doAction(0); }
    else if (ACT2.includes(code)) { e.preventDefault(); doAction(1); }
    else if (CRY1.includes(code)) cry(0);
    else if (CRY2.includes(code)) { if (G.duo) { e.preventDefault(); cry(1); } }
    else if (code === 'KeyI' || code === 'KeyB') { if (!blocked()) openPanel('bag'); }
    else if (code === 'KeyC') cycleSeed();
    else if (code === 'KeyJ') { if (!blocked()) openPanel('diary'); }
  }
  function bindUI() {
    addEventListener('keydown', onKey);
    addEventListener('keyup', e => { G.down.delete(e.code); });
    addEventListener('blur', () => clearInput(false));
    const tap = (id, f) => $(id).addEventListener('click', e => { Snd.init(); e.currentTarget.blur(); f(); });
    tap('btnA', () => doAction(0));
    tap('btnB', () => cry(0));
    tap('btnA2', () => doAction(1));
    tap('btnB2', () => cry(1));
    tap('btnDuo', () => setDuo(!G.duo));
    for (const [id, on] of [['mSolo', false], ['mDuo', true]]) {
      $(id).addEventListener('click', e => { if (!G.gl) return; Snd.init(); G.wantDuo = on; showTitle(); if (e.detail) e.currentTarget.blur(); });
    }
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
      if (f) { G.p = panelMe(); f(b.dataset); G.p = P1; }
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
    $('cv').addEventListener('click', () => { if (G.ui.dialog) advanceDialog(); });
    // 조이스틱: 왼쪽은 아린이, 오른쪽(둘이 할 때)은 하린이
    bindStick($('stick'), $('knob'), P1.joy);
    bindStick($('stick2'), $('knob2'), P2.joy);
    new ResizeObserver(resize).observe($('screen'));
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });
  }
  function bindStick(stick, knob, joy) {
    let jid = null;
    const move = e => {
      const r = stick.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const max = r.width * 0.36, d = Math.hypot(dx, dy);
      if (d > max) { dx = dx / d * max; dy = dy / d * max; }
      joy.x = dx / max; joy.y = dy / max; joy.active = d > max * 0.15;
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    const end = e => {
      if (e.pointerId !== jid) return;
      jid = null; joy.active = false; joy.x = joy.y = 0; knob.style.transform = '';
    };
    stick.addEventListener('pointerdown', e => { Snd.init(); jid = e.pointerId; try { stick.setPointerCapture(jid); } catch (er) { /* 무시 */ } move(e); e.preventDefault(); });
    stick.addEventListener('pointermove', e => { if (e.pointerId === jid) move(e); });
    stick.addEventListener('pointerup', end);
    stick.addEventListener('pointercancel', end);
    stick.addEventListener('lostpointercapture', end);
  }
  function resize() {
    const r = $('screen').getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    World.resize(r.width, r.height);
    if (S) World.snap(G);
  }

  // ---------------- 반복 ----------------
  let fadeEl = null, lastFade = -1;
  function update(dt) {
    for (const p of G.pl) { p.quackT = Math.max(0, p.quackT - dt); p.flapT = Math.max(0, p.flapT - dt); p.happyT = Math.max(0, p.happyT - dt); }
    for (const k in G.wob) G.wob[k] = Math.max(0, G.wob[k] - dt * 1.5);
    updateFade(dt);
    const fa = fadeAlpha();
    if (fa !== lastFade) { lastFade = fa; fadeEl.style.opacity = fa.toFixed(3); }
    const ps = actives();
    if (!paused()) {
      for (const p of ps) {
        G.p = p;
        if (p.busy) updateBusy(dt);
        else if (!G.fade) updatePlayer(dt);
        else { p.moving = false; p.vx = p.vz = 0; }
      }
      G.p = P1;
      separate(dt);
      const asleep = ps.some(p => p.busy && SLEEPY[p.busy.type]);
      if (!G.fade && !asleep) { simulate(dt * TIME_SCALE, false); checkNeeds(); }
    } else for (const p of G.pl) { p.moving = false; p.vx = p.vz = 0; }
    updateAnimals(dt);
    for (const p of G.pl) { G.p = p; p.target = ps.includes(p) && !paused() && !p.busy && !G.fade ? getTarget() : null; }
    G.p = P1;
    World.update(S, G, dt);
    G.hudT -= dt;
    if (G.hudT <= 0) { G.hudT = 0.25; updateHUD(); updateHint(); }
    if (!G.ui.title) { G.saveT += dt; if (G.saveT > 20) { G.saveT = 0; save(false); } }
  }
  // 둘이 한자리에 겹치면 천천히 밀어서 떨어뜨려요. 미는 힘이 걷는 것보다 약해서 좁은 복도에서도 비켜 지나갈 수 있어요.
  // 무언가를 하는 중인 아이는 그대로 두고 다른 아이만 밀어요.
  function separate(dt) {
    if (!G.duo || G.fade || (P1.busy && P2.busy)) return;
    const dx = P2.x - P1.x, dz = P2.z - P1.z, d = Math.hypot(dx, dz);
    const MIN = 0.5, PUSH = 1.2;
    if (d >= MIN) return;
    // 딱 같은 자리면 옆(x쪽)으로 밀어요
    const nx = d < 1e-3 ? 1 : dx / d, nz = d < 1e-3 ? 0 : dz / d;
    const k = Math.min(MIN - d, PUSH * dt);
    const wa = P1.busy ? 0 : P2.busy ? 1 : 0.5;
    if (wa) [P1.x, P1.z] = World.collide(P1.x - nx * k * wa, P1.z - nz * k * wa, R);
    if (wa < 1) [P2.x, P2.z] = World.collide(P2.x + nx * k * (1 - wa), P2.z + nz * k * (1 - wa), R);
  }
  let last = 0;
  function frame(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    G.t += dt;
    try { update(dt); World.render(); } catch (e) { console.error(e); }
    requestAnimationFrame(frame);
  }

  function start(data) {
    if (G.started) return;
    G.started = true;
    fadeEl = $('fade');
    buildHUD(); bindUI();
    G.gl = World.init($('cv'), $('ovl'), { shopOpen: () => !!S && shopOpen() });
    if (!G.gl) {
      $('title').hidden = false;
      $('btnContinue').hidden = true; $('btnNew').hidden = true; $('mSolo').parentElement.hidden = true;
      $('saveInfo').textContent = '이 브라우저에서는 3D 화면을 열 수 없어요. 크롬이나 사파리 같은 다른 브라우저에서 열어 주세요.';
      return;
    }
    resize();
    const hot = data && data.save ? migrate(data.save) : null;
    G.loaded = hot || migrate(loadLocal());
    G.wantDuo = !!(G.loaded && G.loaded.harin.on);
    S = G.loaded ? JSON.parse(JSON.stringify(G.loaded)) : newState();
    placeFromState();
    updateDuoUI();
    if (hot) beginGame(false); else showTitle();
    updateHUD();
    Cloud.init();
    if (document.fonts && document.fonts.load) document.fonts.load('16px Jua').catch(() => {});
    if (location.hash === '#debug') window.arinDebug = { G, get S() { return S; }, P1, P2, save, simulate, newDay, getTarget, doAction, cry, setDuo, enterHouse, exitHouse, openPanel, closePanel, placeFromState, placeAt, setScene, spotNear, World };
    requestAnimationFrame(frame);
  }
  try {
    const hot = window.claude && window.claude.hot;
    if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => (S && !G.ui.title ? { save: S } : {}));
    if (hot && typeof hot.ready === 'function') hot.ready(start);
    else start((hot && hot.data) || {});
  } catch (e) { start({}); }
}
