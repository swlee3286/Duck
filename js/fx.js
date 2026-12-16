'use strict';
// 아린이의 오리 마을 — 효과 (반짝이, 하트, 물방울, 비, 반딧불이, 고르기 표시, 화면 위 글씨)

const Fx = (() => {
  const { TAU } = Kit3;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  let scene = null, cam = null, ovl = null, size = { w: 1, h: 1 };

  // ---------- 작은 그림 ----------
  const TEX = {};
  function makeTex() {
    const mk = (draw) => Kit3.tex(Kit3.canvas(64, 64, draw));
    TEX.dot = mk(c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, '#fff'); g.addColorStop(0.7, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    TEX.soft = mk(c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    TEX.heart = mk(c => { c.fillStyle = '#fff'; c.translate(32, 34); c.scale(4.6, 4.6); c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-7, -1, -4.5, -7, 0, -3.5); c.bezierCurveTo(4.5, -7, 7, -1, 0, 4); c.fill(); });
    TEX.star = mk(c => { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 9 : 30; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } c.fill(); });
    TEX.leaf = mk(c => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(32, 32, 26, 12, 0.5, 0, TAU); c.fill(); });
    TEX.bubble = mk(c => { c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(32, 32, 26, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(23, 22, 6, 0, TAU); c.fill(); });
    const txt = (s) => mk(c => { c.fillStyle = '#fff'; c.font = `52px ${Props.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 32, 36); });
    TEX.z = txt('Z'); TEX.note = txt('♪');
  }

  // ---------- 알갱이 ----------
  const PT = {
    dirt: () => ({ tex: 'dot', col: pick(['#8B5A3C', '#A9744A', '#6B4129']), v: [rnd(-1.2, 1.2), rnd(1.5, 2.6), rnd(-1.2, 1.2)], g: 9, life: 0.5, size: rnd(0.06, 0.09) }),
    drop: () => ({ tex: 'dot', col: '#7FD3F5', v: [rnd(-0.4, 0.4), rnd(-0.6, 0.4), rnd(-0.4, 0.4)], g: 9, life: 0.45, size: rnd(0.05, 0.07) }),
    splash: () => ({ tex: 'dot', col: '#E3F7FF', v: [rnd(-1.4, 1.4), rnd(2, 3.4), rnd(-1.4, 1.4)], g: 10, life: 0.6, size: rnd(0.06, 0.1) }),
    apple: () => ({ tex: 'dot', col: '#E8423A', v: [rnd(-0.6, 0.6), rnd(0, 1), rnd(0.2, 0.9)], g: 11, life: 0.65, size: 0.16, floor: 0.08 }),
    heart: () => ({ tex: 'heart', col: '#FF6F9A', v: [rnd(-0.5, 0.5), rnd(0.8, 1.2), rnd(-0.2, 0.2)], g: 0, life: 1.1, size: rnd(0.18, 0.24) }),
    spark: () => ({ tex: 'star', col: '#FFF1A0', v: [rnd(-1.3, 1.3), rnd(0.4, 1.8), rnd(-1.3, 1.3)], g: 1.6, life: 0.7, size: rnd(0.14, 0.22), spin: rnd(-4, 4) }),
    leaf: () => ({ tex: 'leaf', col: pick(['#5AA548', '#7FC25F', '#3F8536']), v: [rnd(-1, 1), rnd(-0.2, 0.8), rnd(-0.4, 1)], g: 1.2, life: 1.4, size: 0.15, spin: rnd(-5, 5) }),
    bubble: () => ({ tex: 'bubble', col: '#FFFFFF', v: [rnd(-0.25, 0.25), rnd(0.35, 0.8), rnd(-0.25, 0.25)], g: 0, life: 1.2, size: rnd(0.07, 0.15) }),
    steam: () => ({ tex: 'soft', col: '#FFFFFF', alpha: 0.65, v: [rnd(-0.12, 0.12), rnd(0.4, 0.65), rnd(-0.12, 0.12)], g: 0, life: 1.4, size: rnd(0.14, 0.22), grow: 0.25 }),
    smoke: () => ({ tex: 'soft', col: '#EDEDED', alpha: 0.7, v: [rnd(0.1, 0.3), rnd(0.5, 0.8), rnd(-0.1, 0.1)], g: 0, life: 2.6, size: rnd(0.22, 0.32), grow: 0.3 }),
    z: () => ({ tex: 'z', col: '#5A7BD8', v: [rnd(0.12, 0.3), 0.42, 0], g: 0, life: 1.8, size: rnd(0.24, 0.32) }),
    note: () => ({ tex: 'note', col: pick(['#FF5FA2', '#4A90E2', '#5DBB4A']), v: [rnd(-0.25, 0.25), 0.5, 0], g: 0, life: 1.8, size: 0.28 }),
    crumb: () => ({ tex: 'dot', col: pick(['#F2BE7A', '#FFE7A0', '#E8A860']), v: [rnd(-0.6, 0.6), rnd(0.5, 1.2), rnd(0, 0.8)], g: 8, life: 0.5, size: 0.05 }),
  };
  const sprites = [], live = [];
  function burst(type, x, y, z, n = 1) {
    if (!scene || !PT[type]) return;
    for (let i = 0; i < n; i++) {
      const s = sprites.find(q => !q.visible);
      if (!s) return;
      const d = PT[type]();
      s.material.map = TEX[d.tex];
      s.material.color.set(d.col);
      s.material.rotation = Math.random() * (d.spin ? TAU : 0);
      s.position.set(x + rnd(-0.08, 0.08), y + rnd(-0.05, 0.05), z + rnd(-0.08, 0.08));
      s.scale.setScalar(d.size);
      s.visible = true;
      d.s = s; d.max = d.life; d.alpha = d.alpha || 1;
      live.push(d);
    }
  }
  // 물 위의 동그란 물결
  const rings = [];
  function ring(x, y, z, big) {
    const r = rings.find(q => !q.visible);
    if (!r) return;
    r.visible = true; r.position.set(x, y, z); r.userData = { life: big ? 1 : 0.8, max: big ? 1 : 0.8, grow: big ? 1.4 : 0.8 };
    r.scale.setScalar(0.05);
  }
  let puddle = null;
  function spill(x, y, z) { puddle.visible = true; puddle.position.set(x, y + 0.015, z); puddle.userData.life = 4; }

  // ---------- 고르기 표시 (아이마다 하나: 0 아린이 흰색, 1 하린이 분홍) ----------
  const markers = [], markKeys = [];
  function rrPath(p, w, d, r) {
    p.moveTo(-w / 2 + r, -d / 2); p.lineTo(w / 2 - r, -d / 2); p.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
    p.lineTo(w / 2, d / 2 - r); p.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2); p.lineTo(-w / 2 + r, d / 2);
    p.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r); p.lineTo(-w / 2, -d / 2 + r); p.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
    return p;
  }
  function mark(i, m) {
    const marker = markers[i];
    if (!marker) return;
    if (!m) { marker.visible = false; markKeys[i] = ''; return; }
    const key = [m.round ? 'o' : 'r', m.w.toFixed(2), m.d.toFixed(2)].join(':');
    if (key !== markKeys[i]) {
      markKeys[i] = key;
      marker.geometry.dispose();
      if (m.round) marker.geometry = new THREE.RingGeometry(m.w / 2 - 0.05, m.w / 2 + 0.02, 40);
      else {
        const r = Math.min(0.16, m.w / 2, m.d / 2), s = rrPath(new THREE.Shape(), m.w + 0.08, m.d + 0.08, r + 0.04);
        s.holes.push(rrPath(new THREE.Path(), m.w - 0.02, m.d - 0.02, Math.max(0.01, r - 0.01)));
        marker.geometry = new THREE.ShapeGeometry(s, 6);
      }
    }
    marker.visible = true;
    marker.position.set(m.x, m.y + 0.015 + i * 0.004, m.z);
  }

  // ---------- 비와 반딧불이 ----------
  const RAIN = 520;
  let rain = null, rainPos = null, flies = null, flyData = [];
  function makeWeather() {
    rainPos = new Float32Array(RAIN * 6);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#D8E8FF', transparent: true, opacity: 0.55, depthWrite: false }));
    rain.frustumCulled = false;
    rain.visible = false;
    rain.userData.drops = Array.from({ length: RAIN }, () => [rnd(-12, 12), rnd(0, 10), rnd(-10, 10), rnd(0.8, 1.2)]);
    scene.add(rain);
    const fp = new Float32Array(26 * 3);
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    flies = new THREE.Points(fg, new THREE.PointsMaterial({ color: '#FFF3A0', size: 0.2, map: TEX.soft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    flies.frustumCulled = false;
    flies.visible = false;
    flyData = Array.from({ length: 26 }, () => ({ x: rnd(2, 28), y: rnd(0.3, 1.4), z: rnd(3, 20), ph: rnd(0, TAU) }));
    scene.add(flies);
  }
  function weather(dt, t, on, center, night, rainOn, rippleY) {
    rain.visible = on && rainOn;
    if (rain.visible) {
      const d = rain.userData.drops;
      for (let i = 0; i < RAIN; i++) {
        const q = d[i];
        q[1] -= dt * 13 * q[3]; q[0] += dt * 1.6;
        if (q[1] < 0) {
          if (Math.random() < 0.05) ring(center.x + q[0], rippleY(center.x + q[0], center.z + q[2]) + 0.02, center.z + q[2]);
          q[1] += 10; q[0] = rnd(-12, 12); q[2] = rnd(-10, 10);
        }
        const x = center.x + q[0], y = q[1], z = center.z + q[2], o = i * 6;
        rainPos[o] = x; rainPos[o + 1] = y; rainPos[o + 2] = z;
        rainPos[o + 3] = x - 0.06; rainPos[o + 4] = y + 0.42 * q[3]; rainPos[o + 5] = z;
      }
      rain.geometry.attributes.position.needsUpdate = true;
    }
    flies.visible = on && night > 0.5 && !rainOn;
    if (flies.visible) {
      const P = flies.geometry.attributes.position;
      flyData.forEach((f, i) => {
        f.ph += dt;
        f.x += Math.cos(f.ph * 0.7 + i) * 0.25 * dt; f.z += Math.sin(f.ph * 1.1 + i) * 0.2 * dt;
        P.setXYZ(i, f.x, f.y + Math.sin(f.ph * 1.7) * 0.15, f.z);
      });
      P.needsUpdate = true;
      flies.material.opacity = (night - 0.5) * 2 * (0.6 + Math.sin(t * 3) * 0.2);
    }
  }

  // ---------- 화면 위 글씨 (HTML) ----------
  const _v = new THREE.Vector3();
  function project(x, y, z) {
    _v.set(x, y, z).project(cam);
    return { x: (_v.x + 1) / 2 * size.w, y: (1 - _v.y) / 2 * size.h, on: _v.z < 1 };
  }
  const floats = [];
  function float(text, x, y, z) {
    const el = document.createElement('div');
    el.className = 'float';
    el.textContent = text;
    ovl.appendChild(el);
    floats.push({ el, x, y, z, life: 1.4 });
  }
  // 앞에 있는 것 이름표 (아이마다 하나). 둘이 같은 자리면 하린이 것을 조금 아래로 내려요.
  const prompts = [];
  function showPrompt(i, tg) {
    const P = prompts[i];
    if (!P) return;
    if (!tg || !tg.at) { P.el.hidden = true; P.on = false; return; }
    if (tg.label !== P.text) {
      P.text = tg.label;
      P.el.querySelector('span').textContent = tg.label;
      P.el.hidden = false;
      P.w = P.el.offsetWidth;
    }
    P.el.hidden = false;
    const p = project(tg.at[0], tg.at[1], tg.at[2]);
    const x = Math.max(P.w / 2 + 6, Math.min(size.w - P.w / 2 - 6, p.x));
    let y = Math.max(96, Math.min(size.h - 44, p.y));
    const o = prompts[0];
    if (i > 0 && o.on && Math.abs(o.x - x) < (o.w + P.w) / 2 && Math.abs(o.y - y) < 30) y = o.y + 32;
    P.on = true; P.x = x; P.y = y;
    P.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
  }
  const bubs = [];
  // 말풍선: list = [{ icon, x, y, z, faint }]
  function bubbles(list) {
    while (bubs.length < list.length) {
      const el = document.createElement('div');
      el.className = 'bub';
      el.innerHTML = '<img alt="">';
      ovl.appendChild(el);
      bubs.push({ el, icon: '' });
    }
    bubs.forEach((b, i) => {
      const it = list[i];
      if (!it) { b.el.hidden = true; return; }
      if (b.icon !== it.icon) { b.icon = it.icon; b.el.firstChild.src = Art.iconURL(it.icon); }
      const p = project(it.x, it.y, it.z);
      b.el.hidden = !p.on;
      b.el.classList.toggle('faint', !!it.faint);
      b.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
    });
  }

  function update(dt, t) {
    for (let i = live.length - 1; i >= 0; i--) {
      const d = live[i], s = d.s;
      d.life -= dt;
      if (d.life <= 0) { s.visible = false; live.splice(i, 1); continue; }
      d.v[1] -= d.g * dt;
      s.position.x += d.v[0] * dt; s.position.y += d.v[1] * dt; s.position.z += d.v[2] * dt;
      if (d.floor !== undefined && s.position.y < d.floor) { s.position.y = d.floor; d.v[0] *= 0.5; d.v[1] = 0; d.v[2] *= 0.5; }
      if (d.grow) s.scale.setScalar(s.scale.x + d.grow * dt);
      if (d.spin) s.material.rotation += d.spin * dt;
      if (d.tex === 'bubble') s.position.x += Math.sin(d.life * 9) * 0.004;
      s.material.opacity = Math.min(1, d.life / d.max * 1.8) * d.alpha;
    }
    for (const r of rings) {
      if (!r.visible) continue;
      const u = r.userData;
      u.life -= dt;
      if (u.life <= 0) { r.visible = false; continue; }
      r.scale.setScalar(r.scale.x + u.grow * dt);
      r.material.opacity = u.life / u.max * 0.75;
    }
    if (puddle.visible) {
      puddle.userData.life -= dt;
      puddle.material.opacity = Math.min(0.6, puddle.userData.life / 2);
      if (puddle.userData.life <= 0) puddle.visible = false;
    }
    for (const m of markers) if (m.visible) m.material.opacity = 0.55 + Math.sin(t * 6) * 0.3;
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life -= dt; f.y += dt * 0.55;
      if (f.life <= 0) { f.el.remove(); floats.splice(i, 1); continue; }
      const p = project(f.x, f.y, f.z);
      f.el.style.opacity = Math.min(1, f.life / 0.5).toFixed(2);
      f.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`;
    }
  }
  function clear() {
    for (const d of live) d.s.visible = false;
    live.length = 0;
    for (const r of rings) r.visible = false;
    for (const f of floats) f.el.remove();
    floats.length = 0;
    puddle.visible = false;
  }
  function init(sc, camera, overlay) {
    scene = sc; cam = camera; ovl = overlay;
    makeTex();
    for (let i = 0; i < 240; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.dot, transparent: true, depthWrite: false }));
      s.visible = false;
      s.renderOrder = 5;
      scene.add(s);
      sprites.push(s);
    }
    const rg = new THREE.RingGeometry(0.8, 1, 28);
    for (let i = 0; i < 20; i++) {
      const r = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, depthWrite: false }));
      r.rotation.x = -Math.PI / 2;
      r.visible = false;
      r.renderOrder = 3;
      scene.add(r);
      rings.push(r);
    }
    puddle = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: '#F5D860', transparent: true, depthWrite: false }));
    puddle.rotation.x = -Math.PI / 2; puddle.scale.set(1, 0.6, 1); puddle.visible = false; puddle.userData = {};
    scene.add(puddle);
    for (const col of ['#FFFFFF', '#FF9DB8']) {
      const marker = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.45, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false }));
      marker.rotation.x = -Math.PI / 2;
      marker.visible = false;
      marker.renderOrder = 4;
      scene.add(marker);
      markers.push(marker);
      markKeys.push('');
    }
    makeWeather();
    for (let i = 0; i < 2; i++) {
      const el = document.createElement('div');
      el.className = i ? 'prompt p2' : 'prompt';
      el.hidden = true;
      el.innerHTML = '<i>A</i><span></span>';
      ovl.appendChild(el);
      prompts.push({ el, text: '', w: 0, x: 0, y: 0, on: false });
    }
  }
  return { init, burst, ring, spill, mark, weather, float, showPrompt, bubbles, update, clear, project, size, TEX };
})();
