'use strict';
// 아린이의 오리 마을 — 집 안 가구와 벽 장식, 바닥·벽지 무늬
// 가구는 모두 앞면이 +z(아래쪽)를 보게 만들고, 가운데가 (0, 0)이에요. w·d는 칸 수예요.

const Furni = (() => {
  const { Kit, TAU, lam } = Kit3;
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  const W = { wood: '#C98E55', woodL: '#E2AE76', woodD: '#9A6438', white: '#FBF8F2', chrome: '#C9D3DC', dark: '#3A3A44' };
  const grp = (...kids) => { const g = new THREE.Group(); kids.forEach(k => k && g.add(k)); return g; };

  const B = {
    bed(w, d, o) {
      const hw = w / 2, hd = d / 2, col = o.color || '#FF9EC0';
      const k = new Kit()
        .rbox(W.wood, w - 0.1, 0.26, d - 0.1, 0.05, 0, 0.18, 0)
        .rbox(W.woodL, w - 0.06, 0.82, 0.1, 0.05, 0, 0.46, -hd + 0.07)
        .rbox(W.woodL, w - 0.06, 0.5, 0.08, 0.04, 0, 0.3, hd - 0.06)
        .rbox('#FFFFFF', w - 0.18, 0.14, d - 0.26, 0.06, 0, 0.37, 0);
      // 넓은 침대는 베개가 두 개
      const np = w >= 1.8 ? 2 : 1, pw = Math.min(0.72, (w - 0.3) / np - (np > 1 ? 0.06 : 0));
      for (let i = 0; i < np; i++) k.rbox('#FFFFFF', pw, 0.11, 0.32, 0.05, np > 1 ? (i ? 1 : -1) * w / 4 : 0, 0.49, -hd + 0.32);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(W.woodD, 0.045, 0.08, sx * (hw - 0.1), 0.04, sz * (hd - 0.1), 1, 8);
      const flat = new Kit().rbox(col, w - 0.14, 0.08, d * 0.6, 0.04, 0, 0.47, hd - d * 0.3 - 0.1)
        .rbox('#FFFFFF', w - 0.13, 0.09, 0.14, 0.04, 0, 0.475, hd - d * 0.6 - 0.04).mesh(true, true);
      const bump = new Kit().sph(col, 0, 0.47, 0.2, (w - 0.2) / 2, 0.28, d * 0.34, 0, 0, 0, 2)
        .rbox('#FFFFFF', w - 0.14, 0.1, 0.16, 0.05, 0, 0.56, -0.25).mesh(true, true);
      bump.visible = false;
      return { g: grp(k.mesh(true, true), flat, bump), dyn: { flat, bump }, pose: { mode: 'lie', x: 0, y: 0.69, z: -hd + 0.98 } };
    },
    wardrobe(w, d) {
      const k = new Kit().rbox(W.wood, w - 0.1, 1.72, d - 0.2, 0.05, 0, 0.88, -0.05)
        .rbox(W.woodD, w - 0.04, 0.08, d - 0.14, 0.03, 0, 1.77, -0.05);
      const dw = (w - 0.22) / 2;
      for (const s of [-1, 1]) k.rbox(W.woodL, dw, 1.5, 0.05, 0.03, s * (dw / 2 + 0.02), 0.9, d / 2 - 0.13).sph('#FFD23F', s * 0.08, 0.95, d / 2 - 0.09, 0.035);
      return { g: grp(k.mesh(true, true)) };
    },
    drawer(w, d) {
      const k = new Kit().rbox(W.woodL, w - 0.14, 0.86, d - 0.3, 0.04, 0, 0.45, -0.1);
      for (let i = 0; i < 3; i++) k.rbox(W.white, w - 0.24, 0.22, 0.04, 0.03, 0, 0.18 + i * 0.27, d / 2 - 0.24).sph(W.woodD, 0, 0.18 + i * 0.27, d / 2 - 0.21, 0.03);
      k.rbox('#7FC8A9', 0.2, 0.2, 0.2, 0.05, 0.2, 0.98, -0.15).sph('#FF8FBF', -0.2, 0.98, -0.15, 0.1);
      return { g: grp(k.mesh(true, true)) };
    },
    desk(w, d) {
      const k = new Kit().rbox(W.woodL, w - 0.12, 0.06, d - 0.2, 0.02, 0, 0.74, -0.05)
        .rbox(W.wood, 0.5, 0.7, d - 0.3, 0.03, w / 2 - 0.35, 0.36, -0.05)
        .rbox(W.white, 0.42, 0.18, 0.03, 0.02, w / 2 - 0.35, 0.55, d / 2 - 0.18)
        .rbox(W.white, 0.42, 0.18, 0.03, 0.02, w / 2 - 0.35, 0.3, d / 2 - 0.18);
      for (const s of [-1, 1]) k.cyl(W.woodD, 0.03, 0.72, -w / 2 + 0.15, 0.36, s * (d / 2 - 0.2), 1, 8);
      k.rbox('#4A90E2', 0.3, 0.05, 0.22, 0.01, -0.2, 0.8, -0.1).rbox('#E8505B', 0.28, 0.05, 0.2, 0.01, -0.2, 0.85, -0.1)
        .cyl('#FFD23F', 0.08, 0.02, 0.35, 0.78, -0.2, 1, 12).cyl(W.dark, 0.012, 0.34, 0.35, 0.95, -0.2, 1, 6)
        .cone('#FFE7A0', 0.11, 0.14, 0.35, 1.13, -0.2, 14);
      return { g: grp(k.mesh(true, true)) };
    },
    bookshelf(w, d) {
      const k = new Kit().rbox(W.wood, w - 0.1, 1.86, d - 0.5, 0.03, 0, 0.93, -0.2);
      const cols = ['#E8505B', '#4A90E2', '#F2C94C', '#5DBB4A', '#FF8FBF', '#9B7BD8', '#FF9A3C'];
      for (let r = 0; r < 4; r++) {
        const y = 0.12 + r * 0.44;
        k.rbox(W.woodL, w - 0.18, 0.04, d - 0.56, 0.01, 0, y, -0.18);
        let x = -w / 2 + 0.16;
        for (let i = 0; x < w / 2 - 0.2; i++) {
          const bw = 0.07 + ((r * 7 + i * 3) % 4) * 0.02, bh = 0.26 + ((r + i) % 3) * 0.05;
          k.rbox(cols[(r * 3 + i) % cols.length], bw, bh, 0.26, 0.01, x + bw / 2, y + 0.02 + bh / 2, -0.12);
          x += bw + 0.01;
        }
      }
      return { g: grp(k.mesh(true, true)) };
    },
    radio(w, d) {
      const k = new Kit().rbox(W.woodL, 0.7, 0.5, 0.6, 0.04, 0, 0.25, -0.15)
        .rbox('#E8636B', 0.54, 0.32, 0.24, 0.07, 0, 0.66, -0.17)
        .cyl('#5A3A3A', 0.09, 0.02, -0.12, 0.66, -0.05, 1, 16, Math.PI / 2, 0, 0)
        .rbox('#FFF2D0', 0.18, 0.08, 0.02, 0.02, 0.13, 0.7, -0.05)
        .cyl(W.chrome, 0.008, 0.36, 0.2, 0.95, -0.2, 1, 6, 0, 0, -0.5);
      const led = at(new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: '#5A3A3A' })), 0.13, 0.6, -0.045);
      return { g: grp(k.mesh(true, true), led), dyn: { led }, top: 0.95 };
    },
    tv(w, d) {
      const k = new Kit().rbox(W.wood, w - 0.3, 0.45, d - 0.45, 0.04, 0, 0.24, -0.15)
        .rbox(W.woodL, 0.5, 0.3, 0.03, 0.02, -0.4, 0.24, d / 2 - 0.37).rbox(W.woodL, 0.5, 0.3, 0.03, 0.02, 0.4, 0.24, d / 2 - 0.37)
        .rbox('#2B2E36', 1.3, 0.78, 0.08, 0.04, 0, 0.9, -0.2).box('#2B2E36', 0.08, 0.1, 0.06, 0, 0.5, -0.2);
      const scr = at(new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.66), new THREE.MeshBasicMaterial({ color: '#1D2430' })), 0, 0.9, -0.155);
      return { g: grp(k.mesh(true, true), scr), dyn: { scr }, top: 1.3 };
    },
    sofa(w, d, o) {
      const c = o.color || '#7FC8A9', c2 = o.color2 || '#A8DCC4';
      const k = new Kit().rbox(c, w - 0.1, 0.36, d - 0.15, 0.07, 0, 0.22, 0)
        .rbox(c, w - 0.1, 0.52, 0.24, 0.08, 0, 0.6, -d / 2 + 0.2)
        .rbox(c, 0.2, 0.52, d - 0.15, 0.08, -w / 2 + 0.15, 0.45, 0).rbox(c, 0.2, 0.52, d - 0.15, 0.08, w / 2 - 0.15, 0.45, 0);
      const n = Math.max(1, Math.round(w - 0.4)), cw = (w - 0.5) / n;
      for (let i = 0; i < n; i++) k.rbox(c2, cw - 0.04, 0.14, d - 0.42, 0.06, -w / 2 + 0.25 + cw * (i + 0.5), 0.45, 0.06);
      k.rbox('#FF9EC0', 0.3, 0.3, 0.1, 0.06, -w / 2 + 0.45, 0.62, -d / 2 + 0.36, -0.2, 0, 0.2);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(W.woodD, 0.035, 0.06, sx * (w / 2 - 0.15), 0.03, sz * (d / 2 - 0.15), 1, 8);
      return { g: grp(k.mesh(true, true)), pose: { mode: 'sit', x: w > 1.5 ? 0.35 : 0, y: 0.48, z: 0.08 } };
    },
    table(w, d, o) {
      const tw = Math.max(0.8, w - 0.9), k = new Kit()
        .rbox(W.woodL, tw, 0.07, d - 0.2, 0.03, 0, 0.72, 0)
        .rbox(o.color || '#FFFFFF', tw * 0.4, 0.01, d - 0.24, 0.005, 0, 0.76, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(W.woodD, 0.035, 0.7, sx * (tw / 2 - 0.08), 0.35, sz * (d / 2 - 0.18), 1, 8);
      k.cyl('#A0D8F0', 0.05, 0.14, 0, 0.83, 0, 0.8, 12).sph('#FF8FBF', 0, 0.94, 0, 0.05).sph('#FFD23F', 0.04, 0.92, 0.02, 0.035);
      // 양쪽 의자
      for (const s of [-1, 1]) {
        const x = s * (tw / 2 + 0.24);
        k.rbox(W.wood, 0.36, 0.05, 0.4, 0.02, x, 0.42, 0).rbox(W.wood, 0.05, 0.42, 0.4, 0.02, x + s * 0.17, 0.66, 0);
        for (const ox of [-1, 1]) for (const oz of [-1, 1]) k.cyl(W.woodD, 0.022, 0.42, x + ox * 0.14, 0.21, oz * 0.15, 1, 6);
      }
      return { g: grp(k.mesh(true, true)) };
    },
    chair(w, d) {
      const k = new Kit().rbox(W.wood, 0.4, 0.05, 0.4, 0.02, 0, 0.42, 0.05).rbox(W.wood, 0.4, 0.44, 0.05, 0.02, 0, 0.66, -0.15);
      for (const ox of [-1, 1]) for (const oz of [-1, 1]) k.cyl(W.woodD, 0.022, 0.42, ox * 0.16, 0.21, 0.05 + oz * 0.16, 1, 6);
      return { g: grp(k.mesh(true, true)) };
    },
    counter(w, d) {
      const k = cabinet(w, d)
        .rbox('#8C99A6', 0.46, 0.03, 0.36, 0.05, 0, 0.92, -0.05)
        .cyl(W.chrome, 0.025, 0.2, 0, 1.02, -0.3, 1, 8).cyl(W.chrome, 0.018, 0.16, 0, 1.11, -0.23, 1, 8, Math.PI / 2, 0, 0);
      return { g: grp(k.mesh(true, true)) };
    },
    stove(w, d) {
      const k = cabinet(w, d, '#F3EEE6')
        .rbox('#2E2E33', w - 0.12, 0.02, d - 0.16, 0.01, 0, 0.935, 0)
        .rbox('#3A3A44', 0.62, 0.38, 0.03, 0.03, 0, 0.42, d / 2 - 0.035);
      for (const x of [-0.2, 0.2]) k.torus('#55555E', 0.1, 0.018, x, 0.95, -0.05, Math.PI / 2, 0, 0);
      for (let i = 0; i < 3; i++) k.sph(W.dark, -0.2 + i * 0.2, 0.72, d / 2 - 0.02, 0.03);
      k.cyl('#4A4A52', 0.14, 0.05, -0.2, 0.98, -0.05, 1, 18).box('#4A4A52', 0.25, 0.025, 0.04, -0.47, 0.99, -0.05);
      const fire = new Kit();
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; fire.cone('#5AB0FF', 0.025, 0.07, -0.2 + Math.cos(a) * 0.1, 0.97, -0.05 + Math.sin(a) * 0.1, 6); }
      const flame = fire.mesh(false, false, new THREE.MeshBasicMaterial({ vertexColors: true }));
      flame.visible = false;
      return { g: grp(k.mesh(true, true), flame), dyn: { flame }, top: 1.05 };
    },
    fridge(w, d) {
      const k = new Kit().rbox('#E6F4FA', w - 0.12, 1.74, d - 0.14, 0.07, 0, 0.88, 0)
        .box('#B9CCD6', w - 0.14, 0.015, 0.02, 0, 1.2, d / 2 - 0.06)
        .rbox(W.chrome, 0.04, 0.3, 0.05, 0.02, w / 2 - 0.16, 1.42, d / 2 - 0.05)
        .rbox(W.chrome, 0.04, 0.45, 0.05, 0.02, w / 2 - 0.16, 0.85, d / 2 - 0.05)
        .cyl('#FF6F7F', 0.035, 0.02, -0.15, 1.45, d / 2 - 0.06, 1, 10, Math.PI / 2, 0, 0)
        .cyl('#FFD23F', 0.03, 0.02, -0.05, 1.35, d / 2 - 0.06, 1, 10, Math.PI / 2, 0, 0)
        .rbox('#FFFFFF', 0.16, 0.2, 0.01, 0.01, -0.1, 0.9, d / 2 - 0.065);
      return { g: grp(k.mesh(true, true)) };
    },
    toilet(w, d) {
      const k = new Kit().rbox(W.white, 0.3, 0.3, 0.36, 0.08, 0, 0.15, 0.02)
        .cyl(W.white, 0.22, 0.14, 0, 0.33, 0.04, 1.12, 20)
        .torus('#BFE6FF', 0.18, 0.04, 0, 0.41, 0.04, Math.PI / 2, 0, 0)
        .rbox(W.white, 0.46, 0.42, 0.18, 0.06, 0, 0.56, -0.28)
        .rbox('#BFE6FF', 0.42, 0.42, 0.04, 0.08, 0, 0.63, -0.17, -0.12, 0, 0)
        .rbox(W.chrome, 0.08, 0.03, 0.03, 0.01, 0.16, 0.72, -0.18);
      return { g: grp(k.mesh(true, true)), pose: { mode: 'sit', x: 0, y: 0.36, z: 0.0 }, inset: 0.18 };
    },
    washbasin(w, d) {
      const k = new Kit().cyl(W.white, 0.09, 0.66, 0, 0.33, -0.2, 0.8, 14)
        .rbox(W.white, 0.62, 0.16, 0.44, 0.07, 0, 0.72, -0.17)
        .rbox('#CFEAF5', 0.44, 0.02, 0.28, 0.05, 0, 0.8, -0.14)
        .cyl(W.chrome, 0.022, 0.14, 0, 0.86, -0.33, 1, 8).cyl(W.chrome, 0.016, 0.12, 0, 0.92, -0.28, 1, 8, Math.PI / 2, 0, 0)
        .rbox('#E8C48A', 0.56, 0.62, 0.04, 0.1, 0, 1.42, -d / 2 + 0.04)
        .rbox('#DDF3FF', 0.48, 0.54, 0.02, 0.08, 0, 1.42, -d / 2 + 0.065)
        .cyl('#FF9EC0', 0.035, 0.1, 0.22, 0.85, -0.3, 1, 10);
      return { g: grp(k.mesh(true, true)), top: 0.9, inset: 0.12 };
    },
    bathtub(w, d) {
      const L = w - 0.1, D = d - 0.12, H = 0.56, t = 0.08, k = new Kit();
      k.rbox(W.white, L, 0.1, D, 0.04, 0, 0.1, 0)
        .rbox(W.white, L, H, t, 0.04, 0, H / 2 + 0.05, D / 2 - t / 2).rbox(W.white, L, H, t, 0.04, 0, H / 2 + 0.05, -D / 2 + t / 2)
        .rbox(W.white, t, H, D, 0.04, L / 2 - t / 2, H / 2 + 0.05, 0).rbox(W.white, t, H, D, 0.04, -L / 2 + t / 2, H / 2 + 0.05, 0)
        .rbox('#BFE6FF', L + 0.02, 0.06, D + 0.02, 0.03, 0, H + 0.06, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.sph('#FFD23F', sx * (L / 2 - 0.12), 0.04, sz * (D / 2 - 0.1), 0.06);
      k.cyl(W.chrome, 0.025, 0.25, -L / 2 + 0.12, 0.72, 0, 1, 8).cyl(W.chrome, 0.02, 0.15, -L / 2 + 0.18, 0.82, 0, 1, 8, 0, 0, Math.PI / 2);
      const water = at(new THREE.Mesh(new THREE.PlaneGeometry(L - 2 * t, D - 2 * t), new THREE.MeshLambertMaterial({ color: '#A8DFF5', transparent: true, opacity: 0.9 })), 0, 0.46, 0);
      water.rotation.x = -Math.PI / 2;
      const fk = new Kit();
      for (let i = 0; i < 16; i++) fk.sph('#FFFFFF', (Math.random() - 0.5) * (L - 0.4), 0.47, (Math.random() - 0.5) * (D - 0.3), 0.06 + Math.random() * 0.06);
      const foam = fk.mesh(false);
      foam.visible = false;
      return { g: grp(k.mesh(true, true), water, foam), dyn: { foam }, top: 0.6, pose: { mode: 'bath', x: 0.15, y: -0.05, z: 0, rot: Math.PI / 2 } };
    },
    shower(w, d) {
      const k = new Kit().rbox('#DDF1F7', w - 0.1, 0.08, d - 0.1, 0.03, 0, 0.04, 0)
        .cyl(W.chrome, 0.02, 1.9, -w / 2 + 0.16, 0.95, -d / 2 + 0.12, 1, 8)
        .cyl(W.chrome, 0.015, 0.3, -w / 2 + 0.3, 1.88, -d / 2 + 0.12, 1, 8, 0, 0, Math.PI / 2)
        .cyl(W.chrome, 0.1, 0.04, -w / 2 + 0.44, 1.85, -d / 2 + 0.12, 0.6, 14)
        .rbox('#FFB3CC', 0.04, 1.4, d - 0.3, 0.02, w / 2 - 0.08, 1.2, 0);
      return { g: grp(k.mesh(true, true)), pose: { mode: 'stand', x: 0, y: 0.08, z: 0.05 }, solid: false, top: 1.85 };
    },
    washer(w, d) {
      const k = new Kit().rbox(W.white, w - 0.16, 0.9, d - 0.18, 0.07, 0, 0.46, 0)
        .rbox('#DDE6EE', w - 0.2, 0.12, 0.03, 0.02, 0, 0.8, d / 2 - 0.09)
        .torus(W.chrome, 0.22, 0.035, 0, 0.42, d / 2 - 0.09)
        .sph('#4A90E2', 0.25, 0.8, d / 2 - 0.08, 0.025);
      const drum = at(new THREE.Group(), 0, 0.42, d / 2 - 0.1);
      drum.add(new Kit().cyl('#A8C8E0', 0.2, 0.02, 0, 0, 0, 1, 20, Math.PI / 2, 0, 0).box('#FFFFFF', 0.25, 0.04, 0.03, 0, 0.05, 0.01).mesh(false));
      return { g: grp(k.mesh(true, true), drum), dyn: { drum }, top: 0.95 };
    },
    plant(w, d) {
      const k = new Kit().cyl('#D9774B', 0.22, 0.34, 0, 0.17, 0, 1.2, 16).cyl('#6B4A33', 0.25, 0.02, 0, 0.34, 0, 1, 16);
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4, h = 0.45 + (i % 3) * 0.15;
        k.cyl('#4F8A3A', 0.012, h, Math.cos(a) * 0.05, 0.34 + h / 2, Math.sin(a) * 0.05, 1, 5, Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
        k.sph(i % 2 ? '#4FAE5A' : '#5DBB66', Math.cos(a) * (0.08 + h * 0.3), 0.34 + h, Math.sin(a) * (0.08 + h * 0.3), 0.16, 0.05, 0.11, 0, -a, 0.4);
      }
      return { g: grp(k.mesh(true, true)), inset: 0.2, top: 1.0 };
    },
    lamp(w, d) {
      const k = new Kit().cyl('#8A6240', 0.16, 0.04, 0, 0.02, 0, 1, 16).cyl('#8A6240', 0.02, 1.2, 0, 0.62, 0, 1, 8);
      const shade = at(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.26, 18, 1, true), new THREE.MeshLambertMaterial({ color: '#FFF1C9', emissive: '#FFD27A', emissiveIntensity: 0, side: THREE.DoubleSide })), 0, 1.3, 0);
      return { g: grp(k.mesh(true, true), shade), dyn: { shade }, inset: 0.25 };
    },
    shoes(w, d) {
      const k = new Kit().rbox(W.white, w - 0.14, 0.86, d - 0.46, 0.04, 0, 0.44, -0.18)
        .rbox(W.woodL, w - 0.12, 0.04, d - 0.44, 0.02, 0, 0.89, -0.18);
      for (let i = 0; i < 2; i++) k.rbox('#E3D8C8', (w - 0.3) / 2, 0.76, 0.03, 0.02, (i ? 1 : -1) * (w - 0.3) / 4, 0.44, -d / 2 + 0.47);
      k.sph('#FF8A2A', -0.18, 0.95, -0.2, 0.08, 0.05, 0.12).sph('#FF8A2A', -0.02, 0.95, -0.2, 0.08, 0.05, 0.12);
      return { g: grp(k.mesh(true, true)) };
    },
    rug(w, d, o) {
      const c = o.color || '#F7C7D4';
      const k = new Kit().rbox(c, w - 0.1, 0.02, d - 0.1, 0.01, 0, 0.012, 0)
        .rbox(o.color2 || '#FFFFFF', w - 0.4, 0.022, d - 0.4, 0.01, 0, 0.014, 0);
      const m = k.mesh(false, true);
      return { g: grp(m), solid: false };
    },
    mat(w, d, o) { return B.rug(w, d, Object.assign({ color: '#C98E55', color2: '#E2AE76' }, o)); },
    // 창고 선반 (상자와 병이 놓여 있어요)
    shelf(w, d) {
      const k = new Kit(), cols = ['#E8C48A', '#D9A066', '#C9D3DC', '#7FC8A9', '#FF9EC0', '#F2C94C'];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(W.woodD, 0.05, 1.6, 0.05, sx * (w / 2 - 0.1), 0.8, -0.1 + sz * (d / 2 - 0.2));
      for (let r = 0; r < 4; r++) {
        const y = 0.08 + r * 0.48;
        k.rbox(W.woodL, w - 0.14, 0.04, d - 0.36, 0.01, 0, y, -0.1);
        if (r === 3) continue;
        let x = -w / 2 + 0.2;
        for (let i = 0; x < w / 2 - 0.3; i++) {
          const bw = 0.26 + ((r * 5 + i * 3) % 3) * 0.06, bh = 0.2 + ((r + i) % 3) * 0.06;
          if ((r + i) % 4 === 3) k.cyl(cols[(r + i) % cols.length], 0.08, bh, x + 0.1, y + 0.02 + bh / 2, -0.1, 1, 12);
          else k.rbox(cols[(r * 2 + i) % cols.length], bw, bh, 0.34, 0.02, x + bw / 2, y + 0.02 + bh / 2, -0.1);
          x += bw + 0.06;
        }
      }
      return { g: grp(k.mesh(true, true)), top: 1.6 };
    },
    // 쌓아 둔 상자
    boxes(w, d) {
      const k = new Kit()
        .rbox('#D9A066', 0.62, 0.42, 0.56, 0.03, -0.06, 0.21, 0.02)
        .box('#C48A50', 0.64, 0.02, 0.1, -0.06, 0.425, 0.02)
        .rbox('#E2B67F', 0.46, 0.32, 0.42, 0.03, 0.02, 0.58, -0.02, 0, 0.3, 0)
        .rbox('#CFEAF5', 0.3, 0.22, 0.3, 0.03, 0.24, 0.11, 0.32, 0, -0.2, 0);
      return { g: grp(k.mesh(true, true)), inset: 0.12 };
    },
  };
  function cabinet(w, d, top) {
    const k = new Kit().rbox(W.white, w - 0.04, 0.84, d - 0.12, 0.03, 0, 0.44, -0.02)
      .rbox(top || '#D9D2C5', w, 0.06, d - 0.06, 0.02, 0, 0.89, -0.02)
      .rbox('#4A3A33', w - 0.08, 0.06, d - 0.16, 0.02, 0, 0.03, -0.04);
    k.box('#E3DDD2', 0.01, 0.66, 0.02, 0, 0.45, d / 2 - 0.07).sph(W.chrome, -0.08, 0.6, d / 2 - 0.06, 0.025).sph(W.chrome, 0.08, 0.6, d / 2 - 0.06, 0.025);
    return k;
  }

  // ---------- 벽 장식 ----------
  function windowItem(glassMat) {
    const g = new THREE.Group();
    g.add(new Kit().rbox('#FFFFFF', 0.78, 0.78, 0.05, 0.03, 0, 0, 0)
      .box('#FFFFFF', 0.04, 0.62, 0.03, 0, 0, 0.035).box('#FFFFFF', 0.62, 0.04, 0.03, 0, 0, 0.035)
      .rbox('#FFFFFF', 0.86, 0.05, 0.12, 0.02, 0, -0.41, 0.05)
      .rbox('#FFB3C7', 0.16, 0.92, 0.04, 0.03, -0.47, 0.02, 0.05).rbox('#FFB3C7', 0.16, 0.92, 0.04, 0.03, 0.47, 0.02, 0.05)
      .rbox('#FF8FB0', 0.9 + 0.2, 0.1, 0.05, 0.03, 0, 0.46, 0.05)
      .mesh(false, true));
    g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.64), glassMat), 0, 0, 0.027));
    return g;
  }
  function clockItem() {
    const g = new THREE.Group();
    g.add(new Kit().cyl('#FF9A3C', 0.24, 0.05, 0, 0, 0, 1, 24, Math.PI / 2, 0, 0).cyl('#FFFFFF', 0.2, 0.06, 0, 0, 0.005, 1, 24, Math.PI / 2, 0, 0).mesh(false));
    const hand = (len, wd) => {
      const p = at(new THREE.Group(), 0, 0, 0.04);
      p.add(at(new THREE.Mesh(new THREE.BoxGeometry(wd, len, 0.01), Kit3.lam('#4A3424')), 0, len / 2 - 0.02, 0));
      g.add(p);
      return p;
    };
    const hh = hand(0.11, 0.025), mh = hand(0.16, 0.018);
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.01), Kit3.lam('#4A3424')), Math.sin(a) * 0.165, Math.cos(a) * 0.165, 0.04)); }
    return { g, hh, mh };
  }
  function pictureItem(seed) {
    const tex = Kit3.tex(Kit3.canvas(96, 72, (c, w, h) => {
      c.fillStyle = '#BFE7FF'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#FFE066'; c.beginPath(); c.arc(74, 18, 10, 0, TAU); c.fill();
      c.fillStyle = '#7ECB5E'; c.beginPath(); c.ellipse(30, 78, 60, 34, 0, 0, TAU); c.fill();
      c.fillStyle = '#5DB34A'; c.beginPath(); c.ellipse(86, 82, 50, 30, 0, 0, TAU); c.fill();
      c.fillStyle = '#FFD84A'; c.beginPath(); c.ellipse(46, 46, 12, 9, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(54, 38, 6, 0, TAU); c.fill();
      c.fillStyle = '#FF9636'; c.fillRect(59, 37, 6, 3);
      if (seed % 2) { c.fillStyle = '#FF8FBF'; c.beginPath(); c.arc(18, 52, 4, 0, TAU); c.fill(); }
    }));
    const g = new THREE.Group();
    g.add(new Kit().rbox('#B8743E', 0.6, 0.48, 0.04, 0.02, 0, 0, 0).mesh(false));
    g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), new THREE.MeshLambertMaterial({ map: tex })), 0, 0, 0.022));
    return g;
  }

  // ---------- 바닥과 벽지 ----------
  const FLOOR = {
    wood: ['#D9A066', '#D29A5E', '#DEA86F', '#CF955B'],
    wood2: ['#EBC48F', '#E6BD86', '#EFCB98', '#E2B67F'],
    tile: null, bath: null, carpet: null, stone: null,
  };
  const floorTexs = {};
  function floorTex(kind) {
    if (floorTexs[kind]) return floorTexs[kind];
    const cv = Kit3.canvas(256, 256, (c, w, h) => {
      if (FLOOR[kind]) {
        const cols = FLOOR[kind], r = Kit3.rng(kind.length * 31);
        for (let i = 0; i < 4; i++) {
          let x = -r() * 200;
          while (x < w) {
            const L = 120 + r() * 140;
            c.fillStyle = cols[Math.floor(r() * cols.length)]; c.fillRect(x, i * 64, L, 64);
            c.fillStyle = 'rgba(120,70,30,0.35)'; c.fillRect(x, i * 64, 2, 64);
            x += L;
          }
          c.fillStyle = 'rgba(120,70,30,0.3)'; c.fillRect(0, i * 64, w, 2);
          c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(0, i * 64 + 2, w, 6);
        }
      } else if (kind === 'tile' || kind === 'stone') {
        const a = kind === 'tile' ? ['#FFFDF6', '#F3E3C6'] : ['#D8D2C8', '#CBC4B8'];
        for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { c.fillStyle = a[(x + y) % 2]; c.fillRect(x * 128, y * 128, 128, 128); }
        c.strokeStyle = 'rgba(150,130,100,0.35)'; c.lineWidth = 3; c.strokeRect(0, 0, 128, 128); c.strokeRect(128, 128, 128, 128); c.strokeRect(128, 0, 128, 128); c.strokeRect(0, 128, 128, 128);
      } else if (kind === 'bath') {
        c.fillStyle = '#DDF1F7'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#FFFFFF'; c.lineWidth = 4;
        for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); }
      } else {
        c.fillStyle = '#F2C6D2'; c.fillRect(0, 0, w, h);
        const r = Kit3.rng(9);
        for (let i = 0; i < 900; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(200,120,140,0.12)'; c.fillRect(r() * w, r() * h, 2, 2); }
      }
    });
    return (floorTexs[kind] = Kit3.tex(cv, true));
  }
  let wallTexture = null;
  function wallTex() {
    if (wallTexture) return wallTexture;
    return (wallTexture = Kit3.tex(Kit3.canvas(128, 128, (c, w, h) => {
      c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(0,0,0,0.035)';
      for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 12, h);
      c.fillStyle = 'rgba(255,255,255,0.9)';
      for (let y = 16; y < h; y += 32) for (let x = 22; x < w; x += 32) { c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); }
    }), true));
  }

  return { B, windowItem, clockItem, pictureItem, floorTex, wallTex };
})();
