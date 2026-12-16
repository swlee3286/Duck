'use strict';
// 아린이의 오리 마을 — 3D 캐릭터 (아린이, 하린이, 닭, 소, 양, 돼지, 개굴 아저씨)와 작물

const Models = (() => {
  const { Kit, VCM, lam, TAU } = Kit3;
  const grp = (...kids) => { const g = new THREE.Group(); kids.forEach(k => k && g.add(k)); return g; };
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

  // ================= 아린이 =================
  const D = { body: '#FFD84A', light: '#FFF2B0', shade: '#F5C232', beak: '#FF9636', beakD: '#E8742A', feet: '#FF8A2A', eye: '#2B1D14', cheek: '#FF9AB0' };
  const HAT = { straw: 1, beanie: 1, crown: 1 };
  const bowOf = (c1, c2) => () => at(grp(new Kit()
    .sph(c1, -0.07, 0, 0, 0.075, 0.05, 0.035, 0, 0, 0.35)
    .sph(c1, 0.07, 0, 0, 0.075, 0.05, 0.035, 0, 0, -0.35)
    .sph(c2, 0, 0, 0.012, 0.032, 0.034, 0.03).mesh(false)), 0.12, 0.19, 0.07);
  const ACC = {
    bow: bowOf('#FF6FA5', '#E04E86'),
    ribbon: bowOf('#6FC3F0', '#3E9AD6'),
    flower: () => {
      const k = new Kit();
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; k.sph('#FF8FBF', Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0, 0.034, 0.034, 0.016); }
      k.sph('#FFD23F', 0, 0, 0.014, 0.026, 0.026, 0.016);
      const g = at(grp(k.mesh(false)), -0.17, 0.13, 0.12);
      g.rotation.set(-0.3, -0.8, 0.2);
      return g;
    },
    straw: () => at(grp(new Kit()
      .cyl('#F3D27C', 0.37, 0.025, 0, 0, 0, 1, 28)
      .cyl('#EBC468', 0.19, 0.15, 0, 0.085, 0, 0.88, 24)
      .cyl('#E8505B', 0.196, 0.04, 0, 0.035, 0, 1, 24).mesh(false)), 0, 0.19, -0.01),
    beanie: () => at(grp(new Kit()
      .hemi('#4FA3E0', 0, 0, 0, 0.258, 0.23, 0.252)
      .torus('#3B87C4', 0.245, 0.032, 0, 0.012, 0, Math.PI / 2)
      .sph('#FFFFFF', 0, 0.25, 0, 0.065).mesh(false)), 0, 0.085, 0),
    glasses: () => {
      const k = new Kit();
      for (const s of [-1, 1]) {
        k.cyl('#2B2B3A', 0.062, 0.02, s * 0.095, 0.035, 0.232, 1, 18, Math.PI / 2, s * 0.38, 0);
        k.box('#2B2B3A', 0.014, 0.014, 0.2, s * 0.2, 0.05, 0.12, 0, s * -0.5, 0);
      }
      k.box('#2B2B3A', 0.07, 0.016, 0.016, 0, 0.05, 0.25);
      return grp(k.mesh(false));
    },
    crown: () => {
      const k = new Kit().cyl('#FFD23F', 0.13, 0.08, 0, 0, 0, 1.08, 20);
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; k.cone('#FFD23F', 0.034, 0.08, Math.sin(a) * 0.125, 0.075, Math.cos(a) * 0.125, 8); }
      k.sph('#E8394B', 0, 0, 0.14, 0.024).sph('#4A90E2', 0.1, 0, 0.1, 0.018).sph('#4A90E2', -0.1, 0, 0.1, 0.018);
      const g = at(grp(k.mesh(false)), 0, 0.235, -0.01);
      g.rotation.set(-0.12, 0, 0.1);
      return g;
    },
  };

  function duck() {
    const root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    const torso = new Kit()
      .sph(D.body, 0, 0.3, -0.02, 0.3, 0.27, 0.33, 0, 0, 0, 2)
      .sph(D.light, 0, 0.27, 0.09, 0.25, 0.21, 0.25, 0, 0, 0, 2)
      .cone(D.body, 0.1, 0.2, 0, 0.43, -0.33, 12, -0.9, 0, 0)
      .mesh(false);
    body.add(torso);
    const wings = [-1, 1].map(s => {
      const g = at(new THREE.Group(), s * 0.27, 0.42, -0.02);
      g.add(new Kit().sph(D.shade, s * 0.02, -0.1, 0, 0.075, 0.16, 0.19, 0, 0, s * 0.12).mesh(false));
      body.add(g);
      return g;
    });
    const head = at(new THREE.Group(), 0, 0.66, 0.03);
    body.add(head);
    head.add(new Kit()
      .sph(D.body, 0, 0, 0, 0.25, 0.235, 0.235, 0, 0, 0, 2)
      .sph(D.cheek, -0.158, -0.05, 0.168, 0.05, 0.035, 0.025, 0, -0.75, 0)
      .sph(D.cheek, 0.158, -0.05, 0.168, 0.05, 0.035, 0.025, 0, 0.75, 0)
      .sph(D.beak, 0, -0.045, 0.24, 0.12, 0.048, 0.11)
      .mesh(false));
    const tuft = new Kit()
      .sph(D.body, 0, 0.245, -0.03, 0.045, 0.085, 0.045, -0.35, 0, 0)
      .sph(D.body, -0.055, 0.225, -0.02, 0.032, 0.065, 0.032, -0.2, 0, 0.55)
      .sph(D.body, 0.055, 0.225, -0.02, 0.032, 0.065, 0.032, -0.2, 0, -0.55)
      .mesh(false);
    head.add(tuft);
    const jaw = at(new THREE.Group(), 0, -0.075, 0.17);
    jaw.add(new Kit().sph(D.beakD, 0, -0.008, 0.07, 0.1, 0.03, 0.095).mesh(false));
    head.add(jaw);
    const { eyes, arcs } = eyesOf(head, 0.03, 0.205);
    const footGeo = new Kit().sph(D.feet, 0, 0.03, 0.05, 0.085, 0.032, 0.13).geometry();
    const feet = [-1, 1].map(s => { const m = at(new THREE.Mesh(footGeo, VCM), s * 0.12, 0, 0); root.add(m); return m; });
    const can = wateringCan(root);
    return { root, body, head, jaw, wings, feet, eyes, arcs, torso, tuft, can, setAcc: accSlot(head, tuft), eyeY: 0.02 };
  }
  // 눈 (뜬 눈과 웃는/감은 눈 반달). y, z는 머리 가운데에서 눈까지
  function eyesOf(head, y, z) {
    const eyeGeo = new Kit().sph(D.eye, 0, 0, 0, 0.04, 0.056, 0.028).sph('#FFFFFF', 0.012, 0.022, 0.022, 0.013, 0.013, 0.008).geometry();
    const eyes = [-1, 1].map(s => {
      const m = at(new THREE.Mesh(eyeGeo, VCM), s * 0.095, y, z);
      m.rotation.y = s * 0.38;
      head.add(m);
      return m;
    });
    const arcGeo = new THREE.TorusGeometry(0.036, 0.011, 6, 12, Math.PI);
    const arcs = [-1, 1].map(s => {
      const m = at(new THREE.Mesh(arcGeo, lam(D.eye)), s * 0.095, y - 0.01, z + 0.009);
      m.rotation.y = s * 0.38;
      m.visible = false;
      head.add(m);
      return m;
    });
    return { eyes, arcs };
  }
  // 물뿌리개
  function wateringCan(root) {
    const can = at(new THREE.Group(), 0.2, 0.3, 0.3);
    can.add(new Kit()
      .cyl('#5BB4E5', 0.075, 0.12, 0, 0, 0, 1, 16)
      .cyl('#5BB4E5', 0.016, 0.17, 0, 0.04, 0.1, 1, 8, 0.9, 0, 0)
      .torus('#2F78B0', 0.06, 0.012, 0, 0.08, -0.03, 0, Math.PI / 2, 0)
      .mesh(false));
    can.visible = false;
    root.add(can);
    return can;
  }
  // 머리에 쓰는 꾸미기 (모자를 쓰면 머리 깃털은 숨겨요)
  function accSlot(head, tuft) {
    const accG = new THREE.Group();
    head.add(accG);
    const accs = {};
    let curAcc = null;
    return function setAcc(id) {
      if (id === curAcc) return;
      curAcc = id;
      for (const k in accs) accs[k].visible = false;
      if (ACC[id]) { if (!accs[id]) accG.add(accs[id] = ACC[id]()); accs[id].visible = true; }
      tuft.visible = !HAT[id];
    };
  }

  // ================= 하린이 (두 발로 걷는 분홍 돼지) =================
  // 아린이와 같은 부품(몸, 팔, 머리, 입, 눈, 발)을 써서 poseDuck으로 똑같이 움직여요.
  const PG = { body: '#FFB8C9', light: '#FFD9E2', shade: '#F7A0B6', snout: '#FF97AF', nose: '#C9607C', hoof: '#E58DA4', ear: '#F59AB1', earIn: '#FFD0DC', cheek: '#FF7F9F' };
  function pigChar() {
    const root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    const torso = new Kit()
      .sph(PG.body, 0, 0.3, -0.02, 0.3, 0.27, 0.31, 0, 0, 0, 2)
      .sph(PG.light, 0, 0.27, 0.1, 0.24, 0.2, 0.23, 0, 0, 0, 2)
      .torus(PG.shade, 0.055, 0.017, 0, 0.36, -0.34, 0, 0, 0, Math.PI * 1.6)
      .mesh(false);
    body.add(torso);
    const wings = [-1, 1].map(s => {
      const g = at(new THREE.Group(), s * 0.27, 0.44, 0.0);
      g.add(new Kit().sph(PG.shade, s * 0.03, -0.12, 0.02, 0.075, 0.15, 0.085, 0, 0, s * 0.15)
        .sph(PG.hoof, s * 0.05, -0.25, 0.03, 0.06, 0.045, 0.065).mesh(false));
      body.add(g);
      return g;
    });
    const head = at(new THREE.Group(), 0, 0.66, 0.03);
    body.add(head);
    const hk = new Kit()
      .sph(PG.body, 0, 0, 0, 0.255, 0.235, 0.235, 0, 0, 0, 2)
      .cyl(PG.snout, 0.09, 0.09, 0, -0.075, 0.225, 1, 18, Math.PI / 2, 0, 0)
      .sph(PG.nose, -0.032, -0.075, 0.272, 0.017, 0.026, 0.008).sph(PG.nose, 0.032, -0.075, 0.272, 0.017, 0.026, 0.008)
      .sph(PG.cheek, -0.165, -0.06, 0.16, 0.05, 0.035, 0.025, 0, -0.75, 0)
      .sph(PG.cheek, 0.165, -0.06, 0.16, 0.05, 0.035, 0.025, 0, 0.75, 0);
    // 세모난 귀
    for (const s of [-1, 1]) {
      hk.put(Kit3.cylGeo(0, 4), PG.ear, s * 0.175, 0.19, -0.03, 0.085, 0.15, 0.035, 0.35, s * 0.25, -s * 0.6)
        .put(Kit3.cylGeo(0, 4), PG.earIn, s * 0.172, 0.18, -0.005, 0.055, 0.1, 0.02, 0.35, s * 0.25, -s * 0.6);
    }
    head.add(hk.mesh(false));
    const tuft = new Kit()
      .sph(PG.shade, 0, 0.24, 0.02, 0.045, 0.07, 0.045, 0.4, 0, 0)
      .sph(PG.shade, 0.04, 0.255, -0.03, 0.03, 0.05, 0.03, 0.2, 0, -0.6)
      .mesh(false);
    head.add(tuft);
    const jaw = at(new THREE.Group(), 0, -0.145, 0.17);
    jaw.add(new Kit().sph('#E0607E', 0, 0, 0.05, 0.05, 0.02, 0.04).mesh(false));
    head.add(jaw);
    const { eyes, arcs } = eyesOf(head, 0.045, 0.2);
    const footGeo = new Kit().sph(PG.hoof, 0, 0.035, 0.04, 0.08, 0.04, 0.11).geometry();
    const feet = [-1, 1].map(s => { const m = at(new THREE.Mesh(footGeo, VCM), s * 0.12, 0, 0); root.add(m); return m; });
    const can = wateringCan(root);
    return { root, body, head, jaw, wings, feet, eyes, arcs, torso, tuft, can, setAcc: accSlot(head, tuft), eyeY: 0.035 };
  }

  // o: t, walk, moving, swim, quack, flap, happy, blink, sleepy, mode(stand/sit/lie/bath), acc, can
  function poseDuck(d, o) {
    const t = o.t, mode = o.mode || 'stand';
    d.setAcc(o.acc);
    const show = mode !== 'lie' && mode !== 'bath';
    d.torso.visible = show;
    d.wings[0].visible = d.wings[1].visible = show;
    d.feet[0].visible = d.feet[1].visible = show && !o.swim;
    const walking = o.moving && !o.swim && mode === 'stand';
    const sw = walking ? Math.sin(o.walk) : 0;
    d.body.rotation.z = sw * 0.12;
    d.body.rotation.x = mode === 'sit' ? -0.14 : o.swim && o.moving ? 0.1 : 0;
    d.body.position.y = walking ? Math.abs(Math.cos(o.walk)) * 0.035 : o.swim ? Math.sin(t * 3) * 0.015 : Math.sin(t * 2.2) * 0.006;
    for (let i = 0; i < 2; i++) {
      const f = d.feet[i], s = i ? 1 : -1;
      if (mode === 'sit') { f.position.set(s * 0.12, 0.1, 0.18); f.rotation.x = -0.7; }
      else {
        const ph = walking ? Math.sin(o.walk + i * Math.PI) : 0;
        f.position.set(s * 0.12, Math.max(0, ph) * 0.05, ph * 0.08);
        f.rotation.x = 0;
      }
    }
    const flap = o.flap ? Math.sin(t * 34) * 0.5 + 0.7 : o.happy ? Math.sin(t * 16) * 0.25 + 0.3 : walking ? 0.08 + sw * 0.06 : 0.04;
    d.wings[0].rotation.z = -flap;
    d.wings[1].rotation.z = flap;
    d.jaw.rotation.x = o.quack ? 0.5 : 0;
    d.head.rotation.x = o.sleepy ? 0.2 + Math.sin(t * 1.5) * 0.05 : 0;
    d.head.rotation.z = o.happy && mode === 'stand' ? Math.sin(t * 9) * 0.08 : 0;
    const closed = mode === 'lie' || o.closed;
    const happy = !closed && o.happy;
    for (const e of d.eyes) { e.visible = !closed && !happy; e.scale.y = o.blink ? 0.12 : 1; }
    const ey = d.eyeY === undefined ? 0.02 : d.eyeY;
    for (const a of d.arcs) { a.visible = closed || happy; a.rotation.z = closed ? Math.PI : 0; a.position.y = closed ? ey + 0.025 : ey; }
    d.can.visible = !!o.can;
    d.can.rotation.x = o.can ? 0.75 + Math.sin(t * 10) * 0.06 : 0;
  }

  // ================= 동물 =================
  function legs(parent, col, pts, r, h, foot) {
    return pts.map(([x, z]) => {
      const g = at(new THREE.Group(), x, h, z);
      const k = new Kit().cyl(col, r, h, 0, -h / 2, 0, 1, 8);
      if (foot) k.cyl(foot, r * 1.15, 0.05, 0, -h + 0.025, 0, 1, 8);
      g.add(k.mesh(false));
      parent.add(g);
      return g;
    });
  }
  function chicken() {
    const root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    body.add(new Kit()
      .sph('#FFFFFF', 0, 0.27, -0.02, 0.2, 0.18, 0.23, 0, 0, 0, 2)
      .sph('#F2EEE5', 0, 0.37, -0.2, 0.07, 0.11, 0.06, -0.5, 0, 0)
      .sph('#F2EEE5', 0.05, 0.34, -0.22, 0.05, 0.09, 0.05, -0.7, 0, 0.3)
      .sph('#F2EEE5', -0.05, 0.34, -0.22, 0.05, 0.09, 0.05, -0.7, 0, -0.3)
      .sph('#EFEAE0', 0.19, 0.28, -0.02, 0.045, 0.1, 0.14)
      .sph('#EFEAE0', -0.19, 0.28, -0.02, 0.045, 0.1, 0.14)
      .mesh(false));
    const head = at(new THREE.Group(), 0, 0.42, 0.13);
    head.add(new Kit()
      .sph('#FFFFFF', 0, 0.03, 0.02, 0.11, 0.115, 0.11, 0, 0, 0, 2)
      .sph('#E8423A', 0, 0.15, 0, 0.03, 0.04, 0.03).sph('#E8423A', 0, 0.155, 0.045, 0.027, 0.036, 0.027).sph('#E8423A', 0, 0.14, -0.04, 0.025, 0.033, 0.025)
      .cone('#FFB52E', 0.035, 0.07, 0, 0.02, 0.145, 8, Math.PI / 2, 0, 0)
      .sph('#E8423A', 0, -0.04, 0.1, 0.022, 0.035, 0.02)
      .sph('#2B1D14', 0.072, 0.055, 0.08, 0.017, 0.022, 0.012).sph('#2B1D14', -0.072, 0.055, 0.08, 0.017, 0.022, 0.012)
      .mesh(false));
    body.add(head);
    const lg = legs(root, '#FFA62E', [[-0.07, 0], [0.07, 0]], 0.018, 0.12, '#FFA62E');
    return { kind: 'chicken', root, body, head, legs: lg, top: 0.66, r: 0.2 };
  }
  function cow() {
    const root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    const W = '#FFFFFF', S = '#6B4A3A';
    body.add(new Kit()
      .sph(W, 0, 0.56, 0, 0.34, 0.3, 0.52, 0, 0, 0, 2)
      .sph(S, 0.22, 0.66, 0.12, 0.14, 0.13, 0.17)
      .sph(S, -0.25, 0.6, -0.18, 0.12, 0.13, 0.15)
      .sph(S, 0.05, 0.84, -0.22, 0.15, 0.06, 0.14)
      .sph('#FFB8C0', 0, 0.3, -0.16, 0.1, 0.07, 0.1)
      .cyl(W, 0.025, 0.36, 0, 0.6, -0.55, 1, 6, 0.4, 0, 0)
      .sph(S, 0, 0.44, -0.63, 0.05, 0.07, 0.05)
      .mesh(false));
    const head = at(new THREE.Group(), 0, 0.78, 0.5);
    head.add(new Kit()
      .sph(W, 0, 0, 0.04, 0.2, 0.19, 0.22, 0, 0, 0, 2)
      .sph(S, 0.1, 0.06, 0.12, 0.09, 0.08, 0.07)
      .sph('#FFB3B3', 0, -0.07, 0.21, 0.15, 0.1, 0.09)
      .sph('#8A4A4A', -0.05, -0.06, 0.29, 0.018, 0.022, 0.01).sph('#8A4A4A', 0.05, -0.06, 0.29, 0.018, 0.022, 0.01)
      .sph('#2B1D14', 0.105, 0.05, 0.18, 0.024, 0.03, 0.015).sph('#2B1D14', -0.105, 0.05, 0.18, 0.024, 0.03, 0.015)
      .sph(W, 0.21, 0.07, 0, 0.1, 0.04, 0.06, 0, 0, -0.35).sph(W, -0.21, 0.07, 0, 0.1, 0.04, 0.06, 0, 0, 0.35)
      .cone('#F3E6C4', 0.035, 0.12, 0.1, 0.2, -0.02, 8, 0, 0, -0.35).cone('#F3E6C4', 0.035, 0.12, -0.1, 0.2, -0.02, 8, 0, 0, 0.35)
      .torus('#E8505B', 0.15, 0.025, 0, -0.17, -0.05, Math.PI / 2 - 0.4, 0, 0)
      .sph('#FFD23F', 0, -0.25, 0.08, 0.05)
      .mesh(false));
    body.add(head);
    const lg = legs(root, W, [[-0.18, 0.3], [0.18, 0.3], [-0.18, -0.3], [0.18, -0.3]], 0.065, 0.36, '#4A3A33');
    root.scale.setScalar(1.12);
    return { kind: 'cow', root, body, head, legs: lg, top: 1.25, r: 0.42 };
  }
  function sheep() {
    const root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    body.add(new Kit().sph('#F2D7C9', 0, 0.45, -0.02, 0.24, 0.21, 0.3).mesh(false));
    const wool = at(new THREE.Group(), 0, 0.46, -0.02);
    const wk = new Kit().sph('#F8F5EF', 0, 0, 0, 0.3, 0.27, 0.34, 0, 0, 0, 2);
    for (const [x, y, z, r] of [[0.2, 0.04, 0.14, 0.18], [-0.2, 0.04, 0.14, 0.18], [0.2, 0.04, -0.16, 0.19], [-0.2, 0.04, -0.16, 0.19], [0, 0.2, 0.05, 0.2], [0, 0.18, -0.18, 0.18], [0, 0.02, 0.28, 0.17], [0, 0, -0.32, 0.16]]) wk.sph('#FFFFFF', x, y, z, r);
    wool.add(wk.mesh(false));
    body.add(wool);
    const head = at(new THREE.Group(), 0, 0.56, 0.33);
    head.add(new Kit()
      .sph('#3A302C', 0, -0.02, 0.04, 0.12, 0.14, 0.13, 0, 0, 0, 2)
      .sph('#3A302C', 0.14, 0.02, 0, 0.09, 0.035, 0.05, 0, 0, -0.4).sph('#3A302C', -0.14, 0.02, 0, 0.09, 0.035, 0.05, 0, 0, 0.4)
      .sph('#FFFFFF', 0.055, 0.02, 0.14, 0.03, 0.03, 0.015).sph('#FFFFFF', -0.055, 0.02, 0.14, 0.03, 0.03, 0.015)
      .sph('#1A1412', 0.058, 0.015, 0.152, 0.015, 0.018, 0.008).sph('#1A1412', -0.052, 0.015, 0.152, 0.015, 0.018, 0.008)
      .sph('#FFFFFF', 0, 0.12, 0.0, 0.09).sph('#FFFFFF', 0.06, 0.1, 0.04, 0.06).sph('#FFFFFF', -0.06, 0.1, 0.04, 0.06)
      .mesh(false));
    body.add(head);
    const lg = legs(root, '#3A302C', [[-0.13, 0.17], [0.13, 0.17], [-0.13, -0.17], [0.13, -0.17]], 0.045, 0.3);
    return { kind: 'sheep', root, body, head, legs: lg, wool, top: 0.95, r: 0.34 };
  }
  function pig() {
    const root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    body.add(new Kit()
      .sph(PG.body, 0, 0.37, -0.02, 0.27, 0.24, 0.36, 0, 0, 0, 2)
      .sph(PG.light, 0, 0.3, 0.04, 0.2, 0.15, 0.27)
      .mesh(false));
    const tail = at(new THREE.Group(), 0, 0.44, -0.37);
    tail.add(new Kit().torus(PG.shade, 0.05, 0.016, 0, 0.0, -0.03, 0, Math.PI / 2, 0, Math.PI * 1.6).mesh(false));
    body.add(tail);
    const head = at(new THREE.Group(), 0, 0.47, 0.33);
    const hk = new Kit()
      .sph(PG.body, 0, 0.02, 0.02, 0.2, 0.19, 0.19, 0, 0, 0, 2)
      .cyl(PG.snout, 0.08, 0.08, 0, -0.03, 0.2, 1, 14, Math.PI / 2, 0, 0)
      .sph(PG.nose, -0.028, -0.03, 0.242, 0.014, 0.021, 0.007).sph(PG.nose, 0.028, -0.03, 0.242, 0.014, 0.021, 0.007)
      .sph('#2B1D14', 0.085, 0.07, 0.155, 0.022, 0.028, 0.014).sph('#2B1D14', -0.085, 0.07, 0.155, 0.022, 0.028, 0.014)
      .sph(PG.cheek, 0.13, -0.03, 0.12, 0.035, 0.022, 0.015, 0, 0.7, 0).sph(PG.cheek, -0.13, -0.03, 0.12, 0.035, 0.022, 0.015, 0, -0.7, 0);
    for (const s of [-1, 1]) hk.put(Kit3.cylGeo(0, 4), PG.ear, s * 0.13, 0.17, 0.0, 0.07, 0.12, 0.03, 0.5, s * 0.2, -s * 0.55);
    head.add(hk.mesh(false));
    body.add(head);
    const lg = legs(root, PG.body, [[-0.14, 0.2], [0.14, 0.2], [-0.14, -0.2], [0.14, -0.2]], 0.06, 0.2, PG.hoof);
    return { kind: 'pig', root, body, head, legs: lg, tail, top: 0.8, r: 0.34 };
  }
  const ANIMAL_MODEL = { chicken, cow, sheep, pig };
  // o: t, moving, walk, peck, eat, hop, sheared
  function poseAnimal(m, o) {
    const sw = o.moving ? Math.sin(o.walk) : 0;
    m.root.position.y += o.hop || 0;
    if (m.kind === 'chicken') {
      m.body.rotation.x = o.moving ? 0.08 : 0;
      m.body.position.y = o.moving ? Math.abs(sw) * 0.03 : 0;
      m.head.rotation.x = o.peck || o.eat ? 0.95 * Math.abs(Math.sin(o.t * 12)) + 0.2 : Math.sin(o.t * 1.7) * 0.06;
      m.legs[0].rotation.x = sw * 0.5; m.legs[1].rotation.x = -sw * 0.5;
    } else {
      m.body.rotation.z = sw * 0.03;
      m.head.rotation.x = o.eat || o.peck ? 0.55 + Math.sin(o.t * (o.peck ? 9 : 6)) * 0.08 : Math.sin(o.t * 1.3) * 0.05;
      if (m.tail) m.tail.rotation.z = Math.sin(o.t * (o.moving ? 14 : 5)) * 0.45;
      m.legs.forEach((l, i) => { l.rotation.x = (i === 0 || i === 3 ? sw : -sw) * 0.35; });
      if (m.wool) { const s = o.sheared ? 0.72 : 1; m.wool.scale.setScalar(s); m.wool.position.y = o.sheared ? 0.44 : 0.46; }
    }
  }

  // ================= 개굴 아저씨 =================
  function frog() {
    const root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    const G = '#6CC24A';
    body.add(new Kit()
      .sph(G, 0, 0.32, 0, 0.3, 0.3, 0.27, 0, 0, 0, 2)
      .sph('#DDF2B0', 0, 0.3, 0.13, 0.22, 0.22, 0.15)
      .rbox('#FFFFFF', 0.36, 0.34, 0.06, 0.05, 0, 0.27, 0.24, -0.1, 0, 0)
      .sph('#E8505B', -0.06, 0.52, 0.25, 0.06, 0.04, 0.03, 0, 0, 0.3).sph('#E8505B', 0.06, 0.52, 0.25, 0.06, 0.04, 0.03, 0, 0, -0.3).sph('#C93A45', 0, 0.52, 0.27, 0.025)
      .sph(G, 0.3, 0.35, 0.05, 0.08, 0.16, 0.08, 0, 0, 0.5).sph(G, -0.3, 0.35, 0.05, 0.08, 0.16, 0.08, 0, 0, -0.5)
      .sph(G, 0.14, 0.04, 0.08, 0.12, 0.05, 0.16).sph(G, -0.14, 0.04, 0.08, 0.12, 0.05, 0.16)
      .mesh(false));
    const head = at(new THREE.Group(), 0, 0.7, 0.02);
    head.add(new Kit()
      .sph(G, 0, 0, 0, 0.3, 0.21, 0.26, 0, 0, 0, 2)
      .sph(G, 0.15, 0.15, 0.06, 0.11).sph(G, -0.15, 0.15, 0.06, 0.11)
      .sph('#FF9AB0', 0.2, -0.05, 0.19, 0.05, 0.035, 0.02, 0, 0.6, 0).sph('#FF9AB0', -0.2, -0.05, 0.19, 0.05, 0.035, 0.02, 0, -0.6, 0)
      .torus('#2E5E22', 0.12, 0.014, 0, -0.02, 0.235, 0.3, 0, Math.PI, Math.PI)
      .mesh(false));
    const open = new Kit();
    for (const s of [-1, 1]) open.sph('#FFFFFF', s * 0.15, 0.17, 0.14, 0.075).sph('#1A1A1A', s * 0.15, 0.17, 0.205, 0.038, 0.045, 0.02).sph('#FFFFFF', s * 0.15 + 0.012, 0.185, 0.222, 0.012, 0.012, 0.006);
    const eyesOpen = open.mesh(false);
    const shut = new Kit();
    for (const s of [-1, 1]) shut.sph(G, s * 0.15, 0.17, 0.15, 0.08).torus('#2E5E22', 0.045, 0.01, s * 0.15, 0.17, 0.225, 0, 0, Math.PI, Math.PI);
    const eyesShut = shut.mesh(false);
    eyesShut.visible = false;
    head.add(eyesOpen, eyesShut);
    body.add(head);
    return { root, body, head, eyesOpen, eyesShut };
  }
  function poseFrog(f, o) {
    f.body.position.y = Math.sin(o.t * (o.sleep ? 1.2 : 2.4)) * 0.015;
    f.head.rotation.x = o.sleep ? 0.18 : 0;
    f.head.rotation.z = o.sleep ? 0.1 : Math.sin(o.t * 0.9) * 0.05;
    const shut = o.sleep || o.blink;
    f.eyesOpen.visible = !shut;
    f.eyesShut.visible = shut;
  }

  // ================= 작물 =================
  const LEAF = '#5DBB4A', LEAF2 = '#7ED957', LEAF3 = '#3F9A3A';
  function leafRing(k, col, n, r, y, len, wid, tilt, ph = 0) {
    for (let i = 0; i < n; i++) {
      const a = ph + i * TAU / n;
      k.sph(col, Math.cos(a) * r, y, Math.sin(a) * r, len, wid * 0.45, wid, 0, -a, tilt);
    }
  }
  function berry(k, x, y, z, s = 1) {
    k.sph('#E8394B', x, y, z, 0.045 * s, 0.055 * s, 0.045 * s).sph('#4FAE3E', x, y + 0.05 * s, z, 0.035 * s, 0.012 * s, 0.035 * s);
  }
  function pumpkin(k, x, y, z, s, col) {
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; k.sph(i % 2 ? col : '#F28C1E', x + Math.cos(a) * 0.07 * s, y, z + Math.sin(a) * 0.07 * s, 0.1 * s, 0.11 * s, 0.1 * s); }
    k.cyl('#7A5230', 0.022 * s, 0.08 * s, x, y + 0.12 * s, z, 0.8, 6);
  }
  const CROP = {
    radish(k, st, ripe) {
      leafRing(k, st > 2 ? LEAF : LEAF2, st > 2 ? 5 : 4, 0.06, 0.13, 0.1 + st * 0.02, 0.05, 0.9);
      if (st >= 3) k.sph('#FAFAF2', 0, 0.03, 0, ripe ? 0.11 : 0.07, ripe ? 0.1 : 0.06, ripe ? 0.11 : 0.07).sph('#CDE8A6', 0, ripe ? 0.11 : 0.07, 0, ripe ? 0.085 : 0.05, 0.025, ripe ? 0.085 : 0.05);
    },
    carrot(k, st, ripe) {
      for (let i = 0; i < (st > 2 ? 7 : 4); i++) { const a = i * TAU / 7; k.cone(st > 2 ? '#4FAE3E' : LEAF2, 0.018, 0.22 + st * 0.03, Math.cos(a) * 0.04, 0.14, Math.sin(a) * 0.04, 6, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); }
      if (st >= 3) k.cone('#FF8C2E', ripe ? 0.075 : 0.05, ripe ? 0.18 : 0.1, 0, 0.0, 0, 10, Math.PI, 0, 0);
    },
    wheat(k, st, ripe) {
      const col = ripe ? '#F2C94C' : st > 2 ? '#C8D86A' : LEAF2, stem = ripe ? '#D9B54A' : '#8CC152';
      const n = st > 1 ? 7 : 4, h = 0.16 + st * 0.07 + (ripe ? 0.06 : 0);
      for (let i = 0; i < n; i++) {
        const a = i * 2.4, r = i ? 0.05 + (i % 3) * 0.025 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, lean = (i % 2 ? 1 : -1) * 0.12;
        k.cyl(stem, 0.012, h, x, h / 2, z, 1, 5, 0, 0, lean);
        if (st >= 3) k.sph(col, x - Math.sin(lean) * h, h + 0.04, z, 0.03, 0.075, 0.03, 0, 0, lean);
      }
    },
    strawberry(k, st, ripe) {
      leafRing(k, LEAF3, st > 1 ? 6 : 4, 0.07, 0.07, 0.09 + st * 0.012, 0.06, 0.35);
      if (st === 3 && !ripe) for (const [x, z] of [[0.08, 0.06], [-0.07, 0.05]]) k.sph('#FFFFFF', x, 0.14, z, 0.03, 0.015, 0.03).sph('#FFD23F', x, 0.15, z, 0.012);
      if (ripe) { berry(k, 0.1, 0.07, 0.07); berry(k, -0.09, 0.07, 0.08); berry(k, 0.0, 0.08, -0.1); }
    },
    tomato(k, st, ripe) {
      if (st >= 2) k.cyl('#9A6B3F', 0.015, 0.55, 0.12, 0.27, -0.1, 1, 6);
      leafRing(k, LEAF, st > 1 ? 5 : 3, 0.06, 0.08 + st * 0.03, 0.1, 0.06, 0.5);
      if (st >= 2) leafRing(k, LEAF3, 4, 0.05, 0.22 + st * 0.04, 0.08, 0.05, 0.4, 0.6);
      if (st >= 3) {
        const c = ripe ? '#F04A3A' : '#8CCB5E', r = ripe ? 0.065 : 0.045;
        for (const [x, y, z] of [[0.08, 0.26, 0.08], [-0.08, 0.3, 0.06], [0.02, 0.4, 0.1]]) k.sph(c, x, y, z, r);
      }
    },
    pumpkin(k, st, ripe) {
      leafRing(k, LEAF, st > 1 ? 4 : 3, 0.12, 0.06, 0.1 + st * 0.02, 0.09, 0.15, 0.3);
      if (st >= 3) pumpkin(k, 0, 0.12, 0.02, ripe ? 1.2 : 0.6, ripe ? '#FFA23A' : '#9CCB5E');
    },
  };
  const cropCache = {};
  // 단계: 0 씨앗, 1 새싹, 2 잎, 3 거의 다 자람, ripe 수확할 때
  function cropGeo(id, st, ripe) {
    const key = id + st + (ripe ? 'r' : '');
    if (cropCache[key]) return cropCache[key];
    const k = new Kit();
    k.sph('#7A4A2E', 0, 0, 0, 0.15, 0.04, 0.15);
    if (st === 0) k.sph(LEAF2, -0.025, 0.05, 0, 0.03, 0.045, 0.015, 0, 0, 0.6).sph(LEAF2, 0.025, 0.05, 0, 0.03, 0.045, 0.015, 0, 0, -0.6);
    else if (st === 1) k.cyl(LEAF3, 0.012, 0.1, 0, 0.05, 0, 1, 5).sph(LEAF2, -0.055, 0.1, 0, 0.065, 0.022, 0.04, 0, 0, 0.45).sph(LEAF2, 0.055, 0.1, 0, 0.065, 0.022, 0.04, 0, 0, -0.45);
    else CROP[id](k, st, ripe);
    return (cropCache[key] = k.geometry());
  }

  return { duck, pigChar, poseDuck, ANIMAL_MODEL, poseAnimal, frog, poseFrog, cropGeo, HAT };
})();
