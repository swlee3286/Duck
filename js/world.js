'use strict';
// 아린이의 오리 마을 — 3D 세상 (빛과 하루, 카메라, 부딪힘, 아린이·하린이와 동물 보여 주기)
// 게임 규칙은 game.js가 맡고, 여기서는 상태(S, G)를 읽어서 화면에 그리기만 해요.
// 집 안 장면은 HOMES마다 하나씩 있어요 ('in' 아린이네, 'in2' 하린이네). 둘이 할 때는 같은 장면에 함께 있어요.

const World = (() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  let renderer = null, scene = null, camera = null, sun = null, hemi = null, ok = false;
  let yard = null, house = null, cur = 'out', BLOB = null;
  const houses = {}, chars = [];
  const ctx = {}, view = { w: 1, h: 1, aspect: 1, s: 1 }, herd = [];
  const inside = () => cur !== 'out';
  const actives = G => (G.duo ? G.pl : G.pl.slice(0, 1));
  const camT = new THREE.Vector3(14.5, 0, 9), goal = new THREE.Vector3(), SUNV = new THREE.Vector3(0, 1, 0);
  let smokeT = 0, noteT = 0;

  // ---------- 빛과 하루 ----------
  // [시각, 햇빛 색, 햇빛 세기, 하늘빛, 땅빛, 둘레빛 세기]
  const KEYS = [
    [0, '#8FA2F0', 0.25, '#4A5BA0', '#233048', 0.42],
    [4.5, '#8FA2F0', 0.25, '#4A5BA0', '#233048', 0.42],
    [6.2, '#FFB27A', 0.55, '#F7CDB5', '#6F8F5A', 0.5],
    [8, '#FFEED4', 0.95, '#EEF1FA', '#A0A66E', 0.54],
    [16.5, '#FFEED4', 0.95, '#EEF1FA', '#A0A66E', 0.54],
    [18.2, '#FFA066', 0.7, '#FFD3B8', '#7C8E5A', 0.5],
    [19.8, '#9C98E0', 0.32, '#5A64AC', '#2A3550', 0.42],
    [24, '#8FA2F0', 0.25, '#4A5BA0', '#233048', 0.42],
  ].map(([h, sc, si, hs, hg, hi]) => ({ h, sc: new THREE.Color(sc), si, hs: new THREE.Color(hs), hg: new THREE.Color(hg), hi }));
  const C = s => new THREE.Color(s);
  const SKY = { day: C('#BFE7FF'), dusk: C('#FFC9A0'), night: C('#2B3A78'), rain: C('#AFC0CC') };
  const GREY = { s: C('#A9B4BF'), g: C('#6E7F62') };
  const IN = { s: C('#FFF4E6'), g: C('#B89070'), sN: C('#FFE2BC'), gN: C('#7A5A44'), sun: C('#FFF6EA'), sunN: C('#FFD49A') };
  const L = { h: 12, night: 0, si: 1, hi: 1, sc: C('#FFFFFF'), hs: C('#FFFFFF'), hg: C('#FFFFFF'), sky: C('#BFE7FF') };

  function nightOf(h) {
    if (h >= 6.5 && h < 17.5) return 0;
    if (h >= 17.5 && h < 20) return (h - 17.5) / 2.5;
    if (h >= 20 || h < 4.5) return 1;
    return (6.5 - h) / 2;
  }
  function daylight(S) {
    const h = (((S.min / 60) % 24) + 24) % 24;
    let i = 1;
    while (i < KEYS.length - 1 && KEYS[i].h <= h) i++;
    const a = KEYS[i - 1], b = KEYS[i], k = (h - a.h) / (b.h - a.h);
    L.sc.copy(a.sc).lerp(b.sc, k); L.hs.copy(a.hs).lerp(b.hs, k); L.hg.copy(a.hg).lerp(b.hg, k);
    L.si = a.si + (b.si - a.si) * k; L.hi = a.hi + (b.hi - a.hi) * k;
    L.h = h; L.night = nightOf(h);
    const rain = S.weather === 'rain';
    const dusk = Math.max(0, 1 - Math.abs(h - 18.3) / 1.3, 1 - Math.abs(h - 6.2) / 1.1);
    L.sky.copy(rain ? SKY.rain : SKY.day).lerp(SKY.dusk, rain ? 0 : dusk * 0.8).lerp(SKY.night, L.night * 0.9);
    if (rain) { L.si *= 0.45; L.hs.lerp(GREY.s, 0.55); L.hg.lerp(GREY.g, 0.4); }
  }
  // 해는 동쪽(+x)에서 떠서 서쪽으로 지고, 밤에는 달빛이 비춰요
  function lightDir(h) {
    // 해는 살짝 뒤쪽(북쪽)에 있어서 그림자가 화면 아래로 길게 드리워요
    const sunAt = hh => { const u = clamp((hh - 5.5) / 14, 0, 1); SUNV.set(Math.cos(u * Math.PI) * 9, 4.5 + Math.sin(u * Math.PI) * 7, -4.5); };
    const mx = -4, my = 12, mz = 7;
    if (h >= 5.5 && h <= 19.5) sunAt(h);
    else {
      let k = 0;
      if (h > 19.5 && h < 20.5) { sunAt(19.5); k = 20.5 - h; }
      else if (h > 4.5 && h < 5.5) { sunAt(5.5); k = h - 4.5; }
      if (k > 0) SUNV.set(mx + (SUNV.x - mx) * k, my + (SUNV.y - my) * k, mz + (SUNV.z - mz) * k);
      else SUNV.set(mx, my, mz);
    }
    return SUNV.normalize();
  }
  function applyLights() {
    if (!inside()) {
      sun.color.copy(L.sc); sun.intensity = L.si;
      hemi.color.copy(L.hs); hemi.groundColor.copy(L.hg); hemi.intensity = L.hi;
      lightDir(L.h);
      scene.background.copy(L.sky);
    } else {
      const n = L.night;
      sun.color.copy(IN.sun).lerp(IN.sunN, n); sun.intensity = 0.5 - n * 0.06;
      hemi.color.copy(IN.s).lerp(IN.sN, n); hemi.groundColor.copy(IN.g).lerp(IN.gN, n); hemi.intensity = 0.62 - n * 0.07;
      SUNV.set(2.5, 10, 5).normalize();
      scene.background.set('#2A201A');
    }
  }

  // ---------- 그림자 동그라미 ----------
  function blob(r) {
    const m = new THREE.Mesh(BLOB.geo, BLOB.mat);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(r, r, 1);
    m.renderOrder = 1;
    return m;
  }

  // ---------- 아린이와 하린이 ----------
  const POSED = { sleep: 1, faint: 1, toilet: 1, sofa: 1, bath: 1, shower: 1 };
  const SIT = { tv: 1, read: 1, faint: 1 };
  const RELAX = { bath: 1, sofa: 1, shower: 1, tv: 1, read: 1 };
  function syncChar(S, G, i, t, dt) {
    const p = G.pl[i], ch = chars[i], on = i === 0 || G.duo;
    ch.m.root.visible = on; ch.sh.visible = on;
    if (!on || !p.needs) { for (const g of ch.gnats) g.visible = false; return; }
    const duck = ch.m, pShadow = ch.sh, gnats = ch.gnats;
    const b = p.busy, out = cur === 'out';
    if (out) {
      const gy = yard.groundY(p.x, p.z), want = p.swim ? Math.max(yard.water - 0.2, gy - 0.03) : gy;
      p.y = typeof p.y === 'number' ? p.y + (want - p.y) * Math.min(1, dt * 10) : want;
    } else p.y = 0;
    const ps = b && b.f && b.f.pose && POSED[b.type] ? b.f.pose : null;
    let mode = 'stand', x = p.x, y = p.y, z = p.z, rot = p.rot;
    if (ps) { mode = ps.mode; x = ps.x; y = ps.y; z = ps.z; rot = ps.rot; }
    else if (b && SIT[b.type]) mode = 'sit';
    duck.root.position.set(x, y, z);
    duck.root.rotation.set(mode === 'lie' ? -Math.PI / 2 : 0, rot, 0);
    Models.poseDuck(duck, {
      t, walk: p.walk, moving: p.moving, swim: p.swim && out, quack: p.quackT > 0, flap: p.flapT > 0,
      happy: p.happyT > 0 || !!(b && RELAX[b.type]), blink: t % 3.7 < 0.12,
      sleepy: p.needs.energy < 20 && !p.moving && !b, mode, acc: i ? S.harin.wear : S.acc.wear, can: !!(b && b.type === 'water'),
      closed: !!(b && (b.type === 'faint' || b.type === 'sleep')),
    });
    pShadow.visible = !ps && !(p.swim && out);
    pShadow.position.set(x, (out ? yard.groundY(x, z) : 0) + 0.012, z);
    const dirty = p.needs.hygiene <= 25 && !b && !G.ui.title;
    gnats.forEach((g, i) => {
      g.visible = dirty;
      if (!dirty) return;
      const a = t * 5 + i * Math.PI;
      g.position.set(x + Math.cos(a) * 0.42, y + 1.0 + Math.sin(a * 1.3) * 0.12, z + Math.sin(a) * 0.3);
    });
  }

  // ---------- 동물 ----------
  const LONG = { chicken: 1.25, sheep: 1.5, cow: 1.9, pig: 1.5 };
  function syncHerd(S, G, t) {
    const list = S.animals;
    while (herd.length > list.length) { const h = herd.pop(); yard.root.remove(h.m.root, h.sh); }
    for (let i = 0; i < list.length; i++) {
      const a = list[i], r = G.art[i] || {};
      let h = herd[i];
      if (!h || h.kind !== a.kind) {
        if (h) yard.root.remove(h.m.root, h.sh);
        const m = Models.ANIMAL_MODEL[a.kind]();
        h = herd[i] = { m, kind: a.kind, sh: blob(1) };
        yard.root.add(m.root, h.sh);
      }
      const rot = r.rot || 0;
      h.m.root.position.set(a.x, 0, a.z);
      h.m.root.rotation.y = rot;
      Models.poseAnimal(h.m, { t: t + i * 1.7, moving: !!r.moving, walk: r.walk || 0, peck: r.peckT > 0, eat: r.eat > 0, hop: r.hop || 0, sheared: !!a.sheared });
      h.sh.position.set(a.x, 0.012, a.z);
      h.sh.scale.set(h.m.r * 1.1, h.m.r * LONG[a.kind], 1);
      h.sh.rotation.set(-Math.PI / 2, 0, rot);
    }
  }
  const bubList = [];
  function bubbles(S, G, t) {
    bubList.length = 0;
    const ps = actives(G);
    if (cur === 'out') S.animals.forEach((a, i) => {
      const icon = a.ready ? ANIMALS[a.kind].prod : !a.fed ? 'feed' : null, h = herd[i];
      if (!icon || !h || ps.some(p => p.target && p.target.animal === i)) return;
      const r = G.art[i] || {};
      bubList.push({ icon, x: a.x, y: h.m.top + 0.3 + (r.hop || 0) + Math.sin(t * 3 + i) * 0.03, z: a.z, faint: !a.ready });
    });
    for (const p of ps) {
      const n = p.needs;
      if (!n || p.busy || G.ui.title || G.fade) continue;
      const k = n.bladder >= 80 ? 'emo_toilet' : n.hunger <= 20 ? 'apple' : n.energy <= 20 ? 'emo_sleep' : n.hygiene <= 20 ? 'emo_dirty' : null;
      if (k) bubList.push({ icon: k, x: p.x + 0.2, y: (p.y || 0) + 1.38 + Math.sin(t * 4) * 0.03, z: p.z });
    }
    Fx.bubbles(bubList);
  }

  // ---------- 가리는 물건은 반투명하게 ----------
  function fadeIn(f) {
    f.on = true; f.mats = []; f.orig = [];
    const one = m => {
      if (m === Props.lampGlass) return m;
      if (m === Props.houseGlass) { m.transparent = true; m.needsUpdate = true; f.mats.push(m); return m; }
      const c = m.clone(); c.transparent = true; f.mats.push(c); return c;
    };
    f.obj.traverse(o => {
      if (!o.isMesh) return;
      f.orig.push([o, o.material]);
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    });
  }
  function fadeOut(f) {
    for (const [o, m] of f.orig) o.material = m;
    for (const m of f.mats) {
      if (m === Props.houseGlass) { m.transparent = false; m.opacity = 1; m.needsUpdate = true; } else m.dispose();
    }
    f.on = false; f.mats = f.orig = null;
  }
  function fadeSync(list, ps, dt) {
    for (const f of list) {
      const hid = ps.some(p => p.x > f.x0 && p.x < f.x1 && p.z > f.z0 && p.z < f.z1), want = hid ? 0.32 : 1;
      if (f.o === undefined) f.o = 1;
      if (f.o === want && (want < 1 || !f.on)) continue;
      f.o += (want - f.o) * Math.min(1, dt * 8);
      if (Math.abs(f.o - want) < 0.01) f.o = want;
      if (!f.on) fadeIn(f);
      for (const m of f.mats) m.opacity = f.o;
      if (f.o === 1) fadeOut(f);
    }
  }

  // ---------- 카메라 ----------
  // 카메라 방향 (조금 위에서 내려다봐요). 거리는 화면 크기에 맞춰 resize에서 정해요.
  const OFF = { out: new THREE.Vector3(0, 11.0, 7.4), in: new THREE.Vector3(0, 8.4, 5.4) };
  const offNow = () => (inside() ? OFF.in : OFF.out);
  // 둘이 멀어지면 카메라를 뒤로 빼서(zx배, 많아야 ZMAX배) 둘 다 보여요.
  // MT 위쪽 아이 머리 위 여유, MB 아래쪽 아이 발밑 여유(아래 단추들), MX 옆 여유
  const ZMAX = 1.6, MT = 2.3, MB = 1.7, MX = 1.5;
  let zx = 1, shadowE = 0;
  const baseZoom = () => (inside() ? view.sIn : view.sOut) || 1;
  // 바닥에서 보이는 범위 (카메라가 보는 곳에서 위쪽으로 far, 아래쪽으로 near, 옆으로 hw)
  function floorSpan(off, k = zx) {
    const s = baseZoom() * k, H = off.y * s, D = off.z * s, pitch = Math.atan2(H, D), hf = camera.fov * Math.PI / 360;
    return { far: H / Math.tan(pitch - hf) - D, near: D - H / Math.tan(pitch + hf), hw: Math.hypot(H, D) * Math.tan(hf) * view.aspect };
  }
  function frameGoal(G, dt, snap) {
    const ps = actives(G), off = offNow();
    let px, pz, want = 1;
    if (ps.length === 1) { px = ps[0].x; pz = ps[0].z - 0.45; }
    else {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const p of ps) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
      const s1 = floorSpan(off, 1);
      px = (x0 + x1) / 2;
      pz = (z0 + z1) / 2 - 0.45;
      const fits = (x1 - x0) / 2 + MX <= s1.hw && pz - z0 + MT <= s1.far && z1 - pz + MB <= s1.near;
      if (!fits) {
        // 위아래 여유가 같은 비율이 되는 자리를 보고, 모자라면 뒤로 물러나요
        pz = ((z1 + MB) * s1.far + (z0 - MT) * s1.near) / (s1.far + s1.near);
        want = clamp(Math.max(((x1 - x0) / 2 + MX) / s1.hw, (pz - z0 + MT) / s1.far), 1, ZMAX);
      }
    }
    zx = snap ? want : zx + (want - zx) * Math.min(1, dt * 3);
    const sp = floorSpan(off);
    const lim = !inside()
      ? { x0: -1.6, x1: MAPS.out.w + 1.6, z0: -1.6, z1: MAPS.out.h + 1.2 }
      : { x0: house.bounds.x0 - 0.7, x1: house.bounds.x1 + 0.7, z0: house.bounds.z0 - 2.6, z1: house.bounds.z1 + 0.7 };
    const ax = lim.x0 + sp.hw, bx = lim.x1 - sp.hw, az = lim.z0 + sp.far, bz = lim.z1 - sp.near;
    // 집이 화면보다 작으면 집 전체가 보이는 범위 안에서 아이 쪽으로 살짝 따라가요 (위쪽 상태 카드에 가리지 않게)
    const x = ax > bx ? clamp(px, bx, ax) : clamp(px, ax, bx);
    const z = az > bz ? clamp(pz, bz, az) : clamp(pz, az, bz);
    goal.set(x, 0, z);
  }
  function follow(G, dt, snap) {
    frameGoal(G, dt, snap);
    if (snap) camT.copy(goal); else camT.lerp(goal, Math.min(1, dt * 5));
    const off = offNow(), s = baseZoom() * zx;
    camera.position.set(camT.x + off.x * s, off.y * s, camT.z + off.z * s);
    camera.lookAt(camT.x, 0.3, camT.z);
    sun.target.position.set(camT.x, 0, camT.z - 1.5);
    sun.position.copy(sun.target.position).addScaledVector(SUNV, 30);
    // 멀리 볼수록 그림자를 넓게
    const e = (inside() ? 9 : 13) * zx;
    if (Math.abs(e - shadowE) > 0.3) {
      shadowE = e;
      const c = sun.shadow.camera;
      c.left = -e; c.right = e; c.top = e; c.bottom = -e;
      c.updateProjectionMatrix();
    }
  }
  // 둘이 함께 화면에 보이려면 얼마나 떨어져 있어도 되나 (가로 x칸, 세로 z칸)
  function reach() {
    if (!ok) return { x: 99, z: 99 };
    const s = floorSpan(offNow(), ZMAX);
    return { x: Math.max(3, 2 * (s.hw - MX)), z: Math.max(3, s.far + s.near - MT - MB) };
  }

  // ---------- 부딪힘 ----------
  const layer = () => (inside() ? house : yard);
  // extra: 함께 피할 동그라미들 (예: 동물)
  function collide(x, z, r, extra) {
    const lists = extra ? [layer().col, extra] : [layer().col];
    for (let it = 0; it < 3; it++) {
      let hit = false;
      for (const list of lists) for (const c of list) {
        if (c.r !== undefined) {
          const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
          if (d >= m) continue;
          hit = true;
          if (d < 1e-6) x = c.x + m; else { x = c.x + dx / d * m; z = c.z + dz / d * m; }
        } else {
          const cx = clamp(x, c.x0, c.x1), cz = clamp(z, c.z0, c.z1), dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          hit = true;
          if (d2 > 1e-12) { const d = Math.sqrt(d2); x = cx + dx / d * r; z = cz + dz / d * r; }
          else {
            const l = x - c.x0, rt = c.x1 - x, tp = z - c.z0, bt = c.z1 - z, m = Math.min(l, rt, tp, bt);
            if (m === l) x = c.x0 - r; else if (m === rt) x = c.x1 + r; else if (m === tp) z = c.z0 - r; else z = c.z1 + r;
          }
        }
      }
      if (!hit) break;
    }
    const B = !inside() ? yard.bounds : { x0: house.bounds.x0 - 1, z0: house.bounds.z0 - 1, x1: house.bounds.x1 + 1, z1: house.bounds.z1 + 1 };
    return [clamp(x, B.x0, B.x1), clamp(z, B.z0, B.z1)];
  }
  // 앞에 있는 물건 (qx, qz는 아이 앞쪽 점, px, pz는 아이 자리). 집 안에서는 벽 너머 물건은 고르지 않아요.
  function pick(qx, qz, px, pz) {
    let best = null, bs = 0.32;
    const zone = inside() ? house.zoneAt(px, pz) : '';
    for (const it of layer().inter) {
      if (zone && it.zone && it.zone !== zone) continue;
      let d, cd;
      if (it.box) {
        const b = it.box;
        d = Math.hypot(Math.max(b[0] - qx, 0, qx - b[2]), Math.max(b[1] - qz, 0, qz - b[3]));
        cd = Math.hypot((b[0] + b[2]) / 2 - qx, (b[1] + b[3]) / 2 - qz);
      } else { cd = Math.hypot(qx - it.x, qz - it.z); d = Math.max(0, cd - (it.r || 0.4)); }
      const sc = d + cd * 0.01;
      if (sc < bs) { bs = sc; best = it; }
    }
    return best;
  }

  // ---------- 매 장면 ----------
  const rippleY = (x, z) => (yard.pondR(x, z) < 0.95 ? yard.water : 0.01);
  function update(S, G, dt) {
    if (!ok) return;
    const t = G.t, ps = actives(G);
    daylight(S);
    applyLights();
    if (cur === 'out') {
      // 현관문은 누가 가까이 오거나 들어가는 중이면 열려요
      for (const h of yard.houses) {
        const near = ps.some(p => Math.hypot(p.x - h.x, p.z - h.z) < 1.3);
        G.doorT[h.scene] = clamp((G.doorT[h.scene] || 0) + (G.doorOpen === h.scene || near ? dt : -dt) * 3, 0, 1);
      }
      yard.sync(S, G, t, dt, L.night);
      syncHerd(S, G, t);
      fadeSync(yard.fade, ps, dt);
      smokeT -= dt;
      if (smokeT <= 0) {
        smokeT = 0.45;
        if ((L.h >= 6 && L.h < 9) || (L.h >= 17 && L.h < 21.5)) for (const h of yard.houses) Fx.burst('smoke', h.smoke[0], h.smoke[1], h.smoke[2], 1);
      }
    } else {
      house.sync(S, G, t, dt, L.night, L.sky, camera.position);
      fadeSync(house.fade, ps, dt);
      noteT -= dt;
      if (S.music && noteT <= 0) {
        noteT = 0.9;
        const r = house.furn.find(f => f.use === 'radio');
        if (r) Fx.burst('note', r.top[0], r.top[1] + 0.15, r.top[2], 1);
      }
    }
    for (let i = 0; i < chars.length; i++) syncChar(S, G, i, t, dt);
    bubbles(S, G, t);
    follow(G, dt, false);
    Fx.weather(dt, t, cur === 'out', camT, L.night, S.weather === 'rain', rippleY);
    Fx.update(dt, t);
    G.pl.forEach((p, i) => {
      const tg = (i === 0 || G.duo) ? p.target : null;
      Fx.mark(i, tg && tg.mark);
      Fx.showPrompt(i, tg);
    });
  }
  function render() { if (ok) renderer.render(scene, camera); }
  function resize(w, h) {
    if (!ok || w < 2 || h < 2) return;
    view.w = w; view.h = h; view.aspect = w / h;
    // 화면 너비에 따라 보이는 땅의 너비(칸)를 정해요: 휴대폰은 6칸쯤, 큰 화면은 15칸쯤
    const fov = view.aspect < 1 ? 38 : 35, t2 = 2 * Math.tan(fov * Math.PI / 360);
    const dist = (wide, minH) => Math.max(wide / (t2 * view.aspect), minH / t2);
    view.sOut = dist(clamp(w / 88, 6.2, 16), 7) / OFF.out.length();
    view.sIn = dist(clamp(w / 100, 6, 13.5), 6.2) / OFF.in.length();
    // 화면 전체를 쓰니까 너무 큰 화면에서는 픽셀 수를 줄여서 부드럽게 돌아가게 해요
    renderer.setPixelRatio(Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (w * h)))));
    renderer.setSize(w, h, false);
    camera.aspect = view.aspect;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    Fx.size.w = w; Fx.size.h = h;
  }
  function setScene(name) {
    cur = houses[name] ? name : 'out';
    if (inside()) house = houses[cur];
    yard.root.visible = !inside();
    for (const k in houses) houses[k].root.visible = k === cur;
    shadowE = 0;
    const e = inside() ? 9 : 13, c = sun.shadow.camera;
    c.left = -e; c.right = e; c.top = e; c.bottom = -e;
    c.updateProjectionMatrix();
    Fx.clear();
  }

  function init(canvas, overlay, hooks) {
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (e) { renderer = null; return false; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene();
    scene.background = new THREE.Color('#BFE7FF');
    camera = new THREE.PerspectiveCamera(35, 1, 0.5, 140);
    hemi = new THREE.HemisphereLight('#E6F4FF', '#8AB868', 0.58);
    sun = new THREE.DirectionalLight('#FFF3DE', 0.85);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.025;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 70;
    scene.add(hemi, sun, sun.target);
    BLOB = {
      geo: new THREE.PlaneGeometry(2, 2),
      mat: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.34, map: Kit3.tex(Kit3.canvas(64, 64, c => {
        const g = c.createRadialGradient(32, 32, 0, 32, 32, 31);
        g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(0.55, 'rgba(0,0,0,0.65)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(0, 0, 64, 64);
      })) }),
    };
    ctx.shopOpen = hooks.shopOpen;
    yard = Yard.build(ctx);
    scene.add(yard.root);
    for (const [k, h] of Object.entries(HOMES)) { houses[k] = House.build(ctx, h.plan); scene.add(houses[k].root); }
    house = houses.in;
    // 0: 아린이(오리), 1: 하린이(돼지)
    const gg = new THREE.SphereGeometry(0.024, 6, 4), gm = new THREE.MeshBasicMaterial({ color: '#2A2A2A' });
    for (const make of [Models.duck, Models.pigChar]) {
      const m = make();
      m.root.rotation.order = 'YXZ';
      const sh = blob(0.33), gnats = [];
      scene.add(m.root, sh);
      for (let i = 0; i < 2; i++) { const g = new THREE.Mesh(gg, gm); g.visible = false; scene.add(g); gnats.push(g); }
      chars.push({ m, sh, gnats });
    }
    Fx.init(scene, camera, overlay);
    ok = true;
    setScene('out');
    return true;
  }

  return {
    init, update, render, resize, setScene, collide, pick, reach,
    snap: G => { if (ok) follow(G, 0, true); },
    get ok() { return ok; },
    get scene() { return cur; },
    get yard() { return yard; },
    get house() { return house; },
    get houses() { return houses; },
    get night() { return L.night; },
    inWater: (x, z) => yard.inWater(x, z),
    nearWater: (x, z) => yard.pondR(x, z) < 1.0,
    burst: (type, x, y, z, n) => Fx.burst(type, x, y, z, n),
    float: (text, x, y, z) => Fx.float(text, x, y, z),
    ring: (x, y, z, big) => Fx.ring(x, y, z, big),
    spill: (x, y, z) => Fx.spill(x, y, z),
    clearFx: () => Fx.clear(),
  };
})();
