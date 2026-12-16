'use strict';
// 아린이의 오리 마을 — 마당 소품 (나무, 덤불, 가로등, 우편함, 닭장, 집, 상점, 꽃, 돌, 연잎)

const Props = (() => {
  const { Kit, TAU, lam } = Kit3;
  const FONT = "'Jua', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  // 밤이면 빛나는 유리
  const houseGlass = new THREE.MeshLambertMaterial({ color: '#BFE7FF', emissive: '#FFC861', emissiveIntensity: 0 });
  const lampGlass = new THREE.MeshLambertMaterial({ color: '#FFF4D6', emissive: '#FFCF70', emissiveIntensity: 0 });

  // 나무와 덤불은 각진 로우폴리 모양이에요 (붉은 갈색 줄기, 올리브빛 잎)
  const TRUNK = '#8A4A2E', TRUNK2 = '#6E3A24';
  function appleTree() {
    const root = new THREE.Group();
    root.add(new Kit()
      .lcyl(TRUNK, 0.16, 1.15, 0, 0.575, 0, 0.7, 7)
      .lcone(TRUNK2, 0.26, 0.3, 0, 0.15, 0, 7)
      .mesh(true, true));
    const canopy = at(new THREE.Group(), 0, 1.05, 0);
    canopy.add(new Kit()
      .ico('#7BA653', 0, 0.6, 0, 0.84, 0.72, 0.82, 11)
      .ico('#8AB35E', 0.48, 0.42, 0.16, 0.5, 0.44, 0.5, 13)
      .ico('#86AF5A', -0.48, 0.4, 0.1, 0.5, 0.42, 0.5, 17)
      .ico('#6E9A4A', 0.06, 0.98, -0.12, 0.52, 0.42, 0.5, 19)
      .mesh(true, true));
    root.add(canopy);
    const apples = [[-0.3, 0.5, 0.66], [0.36, 0.3, 0.58], [0.05, 0.82, 0.5]].map(([x, y, z]) => {
      const m = at(new Kit().ico('#D94336', 0, 0, 0, 0.1, 0.1, 0.1, 0).lcyl('#5A3420', 0.012, 0.06, 0, 0.1, 0, 1, 5).mesh(false), x, y, z);
      canopy.add(m);
      return m;
    });
    return { root, canopy, apples };
  }
  const bushGeo = () => new Kit()
    .ico('#7AA150', 0, 0.36, 0, 0.52, 0.42, 0.5, 23)
    .ico('#86AD5A', 0.3, 0.28, 0.18, 0.34, 0.3, 0.32, 29)
    .ico('#6F9748', -0.3, 0.27, 0.12, 0.33, 0.28, 0.3, 31)
    .geometry();
  const roundTreeGeo = () => new Kit()
    .lcyl(TRUNK, 0.15, 1.6, 0, 0.8, 0, 0.65, 7)
    .lcone(TRUNK2, 0.25, 0.3, 0, 0.15, 0, 7)
    .ico('#78A250', 0, 2.05, 0, 0.92, 0.82, 0.92, 37)
    .ico('#86AE5B', 0.42, 1.85, 0.3, 0.55, 0.5, 0.55, 41)
    .ico('#6A9546', -0.36, 2.35, 0.05, 0.56, 0.48, 0.56, 43)
    .geometry();
  const pineGeo = () => new Kit()
    .lcyl(TRUNK, 0.12, 0.8, 0, 0.4, 0, 0.7, 6)
    .lcone('#5E8C48', 0.78, 0.95, 0, 1.05, 0, 7)
    .lcone('#6A9851', 0.62, 0.85, 0, 1.6, 0, 7, 0.4)
    .lcone('#76A35B', 0.44, 0.72, 0, 2.08, 0, 7, 0.8)
    .geometry();
  function lamp() {
    const root = new THREE.Group();
    root.add(new Kit()
      .cyl('#3F4B45', 0.11, 0.14, 0, 0.07, 0, 0.8, 12)
      .cyl('#4A5A52', 0.045, 1.45, 0, 0.8, 0, 1, 8)
      .rbox('#3F4B45', 0.3, 0.05, 0.3, 0.02, 0, 1.47, 0)
      .cone('#3F4B45', 0.22, 0.16, 0, 1.86, 0, 4, 0, Math.PI / 4, 0)
      .sph('#3F4B45', 0, 1.96, 0, 0.035)
      .mesh(true));
    const glass = new THREE.Mesh(Kit3.rboxGeo(0.22, 0.3, 0.22, 0.03), lampGlass);
    root.add(at(glass, 0, 1.64, 0));
    return { root, lightY: 1.64 };
  }
  function mailbox() {
    const root = new THREE.Group();
    root.add(new Kit()
      .rbox('#A8703F', 0.09, 0.85, 0.09, 0.02, 0, 0.42, 0)
      .rbox('#4A90E2', 0.3, 0.24, 0.44, 0.06, 0, 0.94, 0)
      .cyl('#4A90E2', 0.15, 0.44, 0, 1.05, 0, 1, 16, Math.PI / 2, 0, 0)
      .rbox('#2F6FBF', 0.2, 0.03, 0.02, 0.01, 0, 0.98, 0.225)
      .mesh(true));
    const flag = at(new THREE.Group(), 0.17, 0.92, -0.05);
    flag.add(new Kit().box('#5A5A5A', 0.02, 0.32, 0.02, 0, 0.16, 0).rbox('#E8423A', 0.02, 0.12, 0.16, 0.01, 0, 0.27, 0.08).mesh(false));
    root.add(flag);
    const letter = at(new Kit().box('#FFFFFF', 0.16, 0.1, 0.012, 0, 0, 0).box('#E8505B', 0.03, 0.03, 0.014, 0, 0, 0).mesh(false), 0, 1.03, 0.23);
    letter.rotation.z = 0.12;
    root.add(letter);
    return { root, flag, letter };
  }
  function coop() {
    const k = new Kit(), wall = '#E46A4E', roof = '#8A5A3B';
    for (const x of [-0.75, 0.75]) for (const z of [-0.35, 0.35]) k.box('#8A5A3B', 0.08, 0.3, 0.08, x, 0.15, z);
    k.rbox(wall, 1.7, 0.7, 0.9, 0.05, 0, 0.62, 0)
      .rbox('#FFFFFF', 1.76, 0.06, 0.96, 0.02, 0, 0.3, 0)
      .prism(wall, 0.9, 0.42, 1.68, -0.84, 0.97, 0, 0, Math.PI / 2, 0)
      .rbox(roof, 1.9, 0.08, 0.6, 0.03, 0, 1.18, 0.24, 0.75, 0, 0)
      .rbox(roof, 1.9, 0.08, 0.6, 0.03, 0, 1.18, -0.24, -0.75, 0, 0)
      .rbox('#4A2E22', 0.32, 0.36, 0.04, 0.12, 0.3, 0.58, 0.44)
      .rbox('#E8C48A', 0.3, 0.03, 0.55, 0.01, 0.3, 0.2, 0.7, 0.55, 0, 0)
      .rbox('#FFF2A0', 0.26, 0.22, 0.04, 0.05, -0.4, 0.68, 0.45)
      .box('#FFFFFF', 0.03, 0.22, 0.05, -0.4, 0.68, 0.46).box('#FFFFFF', 0.26, 0.03, 0.05, -0.4, 0.68, 0.46);
    return k.mesh(true, true);
  }
  // o: 색 바꾸기 (wall 벽, roof 지붕, ridge 용마루, tile 기와 줄, chimney 굴뚝, chimTop 굴뚝 뚜껑, door 문)
  function house(o = {}) {
    const root = new THREE.Group();
    const wall = o.wall || '#FFF4DE', trim = '#FFFFFF', wood = '#B8743E', roof = o.roof || '#E2775A', stone = '#CDBFAE';
    const k = new Kit()
      .rbox(stone, 5.0, 0.24, 4.0, 0.06, 0, 0.12, 0)
      .rbox(wall, 4.8, 1.92, 3.8, 0.05, 0, 1.18, 0)
      .rbox(wood, 4.9, 0.14, 3.9, 0.03, 0, 2.16, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.rbox(wood, 0.16, 1.96, 0.16, 0.03, sx * 2.38, 1.18, sz * 1.88);
    const pitch = Math.atan2(1.3, 2.25), len = Math.hypot(1.3, 2.25) + 0.16;
    k.prism(wall, 3.8, 1.25, 4.72, -2.36, 2.22, 0, 0, Math.PI / 2, 0)
      .rbox(roof, 5.5, 0.16, len, 0.05, 0, 2.87, 1.125, pitch, 0, 0)
      .rbox(roof, 5.5, 0.16, len, 0.05, 0, 2.87, -1.125, -pitch, 0, 0)
      .rbox(o.ridge || '#C95E40', 5.6, 0.14, 0.26, 0.06, 0, 3.53, 0)
      .rbox(o.chimney || '#C9704E', 0.42, 1.0, 0.42, 0.04, 1.4, 3.35, -0.6)
      .rbox(o.chimTop || '#9C553A', 0.52, 0.1, 0.52, 0.03, 1.4, 3.88, -0.6)
      .rbox(trim, 1.06, 1.62, 0.08, 0.03, 0, 1.0, 1.92)
      .rbox(stone, 1.3, 0.1, 0.55, 0.04, 0, 0.05, 2.3)
      .rbox(roof, 1.3, 0.08, 0.5, 0.03, 0, 1.95, 2.12, 0.25, 0, 0);
    // 기와 줄무늬 (지붕 양쪽 비탈에 네 줄씩)
    for (const sg of [1, -1]) for (let i = 1; i <= 4; i++) {
      const u = i / 5, nz = Math.sin(pitch) * sg, ny = Math.cos(pitch);
      k.rbox(o.tile || '#C9603F', 5.52, 0.05, 0.07, 0.02, 0, 3.52 - 1.3 * u + ny * 0.09, sg * 2.25 * u + nz * 0.09, sg * pitch, 0, 0);
    }
    // 창문 (앞 둘, 옆 둘)
    const wins = [[-1.45, 1.93, 0], [1.45, 1.93, 0], [-2.41, 0, -Math.PI / 2], [2.41, 0, Math.PI / 2]];
    for (const [x, z, ry] of wins) {
      const ox = Math.sin(ry), oz = Math.cos(ry);
      k.rbox(trim, 0.86, 0.86, 0.08, 0.04, x, 1.35, z, 0, ry, 0)
        .box(trim, 0.05, 0.66, 0.03, x + ox * 0.055, 1.35, z + oz * 0.055, 0, ry, 0)
        .box(trim, 0.66, 0.05, 0.03, x + ox * 0.055, 1.35, z + oz * 0.055, 0, ry, 0)
        .rbox(wood, 0.92, 0.16, 0.22, 0.04, x + ox * 0.08, 0.86, z + oz * 0.08, 0, ry, 0);
      for (let i = 0; i < 5; i++) {
        const lx = -0.32 + i * 0.16;
        k.sph(['#FF8FBF', '#FFD23F', '#FFFFFF', '#FF6F7F', '#C7A6FF'][i], x + Math.cos(ry) * lx + ox * 0.08, 0.98, z - Math.sin(ry) * lx + oz * 0.08, 0.055);
      }
      const g = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), houseGlass);
      g.position.set(x + ox * 0.045, 1.35, z + oz * 0.045);
      g.rotation.y = ry;
      root.add(g);
    }
    root.add(k.mesh(true, true));
    // 문 (돌쩌귀를 중심으로 열려요)
    const door = at(new THREE.Group(), -0.43, 0, 1.94);
    door.add(new Kit()
      .rbox(o.door || wood, 0.86, 1.46, 0.07, 0.03, 0.43, 0.93, 0)
      .cyl('#6FA8DC', 0.13, 0.02, 0.43, 1.33, 0.04, 1, 16, Math.PI / 2, 0, 0)
      .sph('#FFD23F', 0.74, 0.88, 0.05, 0.045)
      .mesh(true));
    root.add(door);
    const wl = new THREE.Mesh(Kit3.rboxGeo(0.14, 0.2, 0.14, 0.03), lampGlass);
    root.add(at(wl, 0.72, 1.65, 2.02));
    return { root, door, smoke: [1.4, 3.95, -0.6] };
  }
  // 상점 간판 글씨
  function signTex(text, bg) {
    return Kit3.textTex(256, 72, (c, w, h) => {
      c.fillStyle = bg; c.beginPath(); c.roundRect ? c.roundRect(4, 4, w - 8, h - 8, 16) : c.rect(4, 4, w - 8, h - 8); c.fill();
      c.strokeStyle = '#FFFFFF'; c.lineWidth = 4; c.stroke();
      c.fillStyle = '#FFFFFF'; c.font = `40px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, w / 2, h / 2 + 2);
    });
  }
  // 이름 팻말 (기둥 위 나무판에 글씨)
  function signpost(text, bg) {
    const root = new THREE.Group();
    root.add(new Kit().rbox('#B8743E', 0.09, 1.0, 0.09, 0.03, 0, 0.5, 0).rbox('#9A6438', 0.98, 0.36, 0.07, 0.04, 0, 1.02, 0).mesh(true, true));
    root.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.27), new THREE.MeshBasicMaterial({ map: signTex(text, bg) })), 0, 1.02, 0.04));
    return { root };
  }
  function stall() {
    const root = new THREE.Group();
    const k = new Kit().rbox('#D9A86C', 4.0, 0.12, 2.0, 0.04, 0, 0.06, 0);
    k.rbox('#E8B57A', 3.8, 0.8, 0.5, 0.05, 0, 0.5, 0.68)
      .rbox('#7FC8A9', 3.82, 0.22, 0.52, 0.04, 0, 0.42, 0.69)
      .rbox('#C98E55', 3.95, 0.08, 0.62, 0.03, 0, 0.93, 0.68)
      .rbox('#C98E55', 3.6, 1.2, 0.32, 0.04, 0, 0.7, -0.82)
      .rbox('#E8B57A', 3.5, 0.05, 0.36, 0.02, 0, 0.75, -0.72)
      .rbox('#E8B57A', 3.5, 0.05, 0.36, 0.02, 0, 1.15, -0.72);
    for (const x of [-1.9, 1.9]) { k.cyl('#B8743E', 0.07, 1.85, x, 0.925, 0.9, 1, 10); k.cyl('#B8743E', 0.07, 2.45, x, 1.225, -0.9, 1, 10); }
    // 줄무늬 차양
    for (let i = 0; i < 8; i++) {
      const x = -1.82 + i * 0.52, c = i % 2 ? '#FFFFFF' : '#FF7A7A';
      k.rbox(c, 0.53, 0.06, 2.1, 0.02, x, 2.12, 0.1, 0.32, 0, 0);
      k.sph(c, x, 1.77, 1.18, 0.26, 0.14, 0.06);
    }
    // 진열 상자와 물건
    const goods = [['#E8423A', -1.4], ['#FF8C2E', -0.5], ['#F2C94C', 0.45], ['#7ED957', 1.35]];
    for (const [c, x] of goods) {
      k.rbox('#B8743E', 0.62, 0.16, 0.36, 0.03, x, 1.04, 0.66);
      for (let j = 0; j < 5; j++) k.sph(c, x - 0.2 + j * 0.1, 1.15, 0.6 + (j % 2) * 0.1, 0.07);
    }
    for (const [c, x] of [['#FFFFFF', -1.2], ['#F2C94C', -0.4], ['#E8423A', 0.6], ['#A0D8F0', 1.3]]) {
      k.rbox(c, 0.25, 0.3, 0.2, 0.04, x, 0.93, -0.72);
      k.rbox(c, 0.2, 0.22, 0.18, 0.04, x + 0.2, 1.29, -0.72);
    }
    k.rbox('#8A5A3B', 2.3, 0.56, 0.1, 0.04, 0, 2.62, 0.35)
      .box('#8A5A3B', 0.06, 0.4, 0.06, -0.8, 2.2, 0.35).box('#8A5A3B', 0.06, 0.4, 0.06, 0.8, 2.2, 0.35);
    root.add(k.mesh(true, true));
    const signOpen = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.5), new THREE.MeshBasicMaterial({ map: signTex('개굴 상점', '#4FA34A') }));
    const signShut = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.5), new THREE.MeshBasicMaterial({ map: signTex('준비 중', '#8A6240') }));
    for (const s of [signOpen, signShut]) root.add(at(s, 0, 2.62, 0.41));
    signShut.visible = false;
    return { root, signOpen, signShut, frogAt: [0, 0.12, 0.05] };
  }
  // 작은 꽃 (꽃잎은 그루마다 색을 바꿔요)
  const petalGeo = () => {
    const k = new Kit();
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5; k.sph('#FFFFFF', Math.cos(a) * 0.045, 0.2, Math.sin(a) * 0.045, 0.04, 0.018, 0.04); }
    return k.geometry();
  };
  const stemGeo = () => new Kit().cyl('#7E9A4C', 0.012, 0.2, 0, 0.1, 0, 1, 5).sph('#7E9A4C', 0.03, 0.06, 0, 0.04, 0.012, 0.02, 0, 0, 0.5).sph('#F2C443', 0, 0.215, 0, 0.026).geometry();
  // 풀 뾰족이 (로우폴리 원뿔 세 개)
  const tuftGeo = () => new Kit()
    .lcone('#9AB262', 0.04, 0.24, 0, 0.12, 0, 4)
    .lcone('#A9BD6F', 0.035, 0.19, 0.06, 0.095, 0.03, 4, 0.5)
    .lcone('#8DA758', 0.035, 0.17, -0.05, 0.085, -0.02, 4, 1.1)
    .geometry();
  const rockGeo = () => new Kit().ico('#B3AC9A', 0, 0.07, 0, 0.24, 0.16, 0.2, 47, 0).ico('#C6BFAD', 0.1, 0.09, 0.06, 0.12, 0.09, 0.1, 53, 0).geometry();
  function lily(flower) {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.24, 20, 0.35, TAU - 0.7), lam('#5DB34A', { side: THREE.DoubleSide }));
    pad.rotation.x = -Math.PI / 2;
    const g = new THREE.Group();
    g.add(pad);
    if (flower) {
      const k = new Kit();
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; k.sph('#FF9EC4', Math.cos(a) * 0.05, 0.05, Math.sin(a) * 0.05, 0.05, 0.025, 0.028, 0, -a, 0.6); }
      k.sph('#FFE066', 0, 0.06, 0, 0.03);
      g.add(at(k.mesh(false), -0.02, 0, 0.02));
    }
    return g;
  }
  // 나비
  function butterfly(col) {
    const g = new THREE.Group();
    const tex = Kit3.tex(Kit3.canvas(64, 64, (c) => {
      c.fillStyle = col; c.beginPath(); c.ellipse(30, 22, 26, 18, -0.3, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(26, 46, 18, 13, 0.4, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.arc(34, 20, 6, 0, TAU); c.fill();
    }));
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const wings = [-1, 1].map(s => {
      const geo = new THREE.PlaneGeometry(0.16, 0.16);
      geo.translate(0.08, 0, 0);
      const m = new THREE.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2;
      const w = new THREE.Group();
      if (s < 0) w.scale.x = -1;
      w.add(m);
      g.add(w);
      return w;
    });
    g.add(new Kit().sph('#4A3424', 0, 0, 0, 0.012, 0.012, 0.06).mesh(false));
    return { g, wings };
  }
  return { appleTree, bushGeo, roundTreeGeo, pineGeo, lamp, mailbox, coop, house, signpost, stall, petalGeo, stemGeo, tuftGeo, rockGeo, lily, butterfly, houseGlass, lampGlass, FONT };
})();
