'use strict';
// 아린이의 오리 마을 — 마당 짓기 (땅, 연못, 밭, 나무, 울타리, 집, 상점, 꽃)
// OUT_MAP 지도의 칸 하나가 3D 세상의 1이에요. (x, z) 칸의 가운데는 (x + 0.5, z + 0.5)예요.

const Yard = (() => {
  const { Kit, TAU, lam } = Kit3;
  const MW = MAPS.out.w, MH = MAPS.out.h, ROWS = MAPS.out.rows;
  const tile = (x, z) => (ROWS[z] || '')[x] || 'X';
  const hash = Art.hash;
  const POND = { x: 6, z: 17.5, rx: 3.0, rz: 2.5, water: -0.14 };
  const PROFILE = [[1.0, 0], [0.97, -0.08], [0.9, -0.2], [0.78, -0.36], [0.6, -0.52], [0.35, -0.66], [0, -0.72]];
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

  function pondR(x, z) { return Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz); }
  function pondDepth(r) {
    if (r >= 1) return 0;
    for (let i = 1; i < PROFILE.length; i++) {
      const [r0, y0] = PROFILE[i - 1], [r1, y1] = PROFILE[i];
      if (r >= r1) return y1 + (y0 - y1) * (r - r1) / (r0 - r1);
    }
    return PROFILE[PROFILE.length - 1][1];
  }

  // ---------- 땅 그림 ----------
  const PX = 40, M = 4;
  function paintGround() {
    const W = (MW + 2 * M) * PX, H = (MH + 2 * M) * PX;
    return Kit3.canvas(W, H, (c) => {
      // 모래빛 땅에 올리브색 풀밭 얼룩
      c.fillStyle = '#D3CC92'; c.fillRect(0, 0, W, H);
      const r = Kit3.rng(5);
      for (let i = 0; i < 1500; i++) {
        const rad = 16 + r() * 60, x = 30 + rad + r() * (W - 60 - rad * 2), y = 30 + rad + r() * (H - 60 - rad * 2);
        const k = r(), base = k < 0.45 ? '233,223,172' : k < 0.85 ? '166,180,104' : '190,170,112';
        const g = c.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, `rgba(${base},${k < 0.45 ? 0.3 : 0.2})`); g.addColorStop(1, `rgba(${base},0)`);
        c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      c.save(); c.translate(M * PX, M * PX); c.scale(PX / T, PX / T);
      // 우리 안 풀밭과 지푸라기
      c.fillStyle = 'rgba(214,214,120,0.28)'; Art.rr(c, 19.6 * T, 7.6 * T, 7.8 * T, 4.8 * T, 20); c.fill();
      c.strokeStyle = 'rgba(232,200,110,0.8)'; c.lineWidth = 1.2; c.lineCap = 'round';
      for (let i = 0; i < 70; i++) {
        const x = (22.5 + r() * 4.7) * T, y = (8.9 + r() * 2.2) * T, a = r() * Math.PI;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 4); c.stroke();
      }
      // 밭 둘레 (갈아 놓은 흙빛이 살짝)
      c.fillStyle = 'rgba(150,108,62,0.16)'; Art.rr(c, 2.7 * T, 7.7 * T, 6.6 * T, 4.6 * T, 16); c.fill();
      c.fillStyle = 'rgba(150,108,62,0.12)'; Art.rr(c, 2.85 * T, 7.85 * T, 6.3 * T, 4.3 * T, 12); c.fill();
      // 연못 둘레 모래
      c.fillStyle = 'rgba(80,120,50,0.18)'; Art.ell(c, POND.x * T + 2, POND.z * T + 4, 3.42 * T, 2.92 * T); c.fill();
      c.fillStyle = '#EED9A2'; Art.ell(c, POND.x * T, POND.z * T, 3.35 * T, 2.85 * T); c.fill();
      c.fillStyle = '#E2C98C'; Art.ell(c, POND.x * T, POND.z * T, 3.1 * T, 2.6 * T); c.fill();
      // 길
      for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) {
        const ch = ROWS[z][x];
        if (ch === '=' || ch === 'g' || ch === 'D') Art.pathTile(c, MAPS.out, x, z);
      }
      // 풀 무늬: 올리브색 짧은 풀잎이 드문드문 (가장 바깥 줄은 비워서 늘어나도 티가 안 나게)
      c.lineCap = 'round';
      for (let z = -M + 1; z < MH + M - 1; z++) for (let x = -M + 1; x < MW + M - 1; x++) {
        const ch = tile(x, z);
        if (ch !== '.' && ch !== 'X' && ch !== 'T') continue;
        const h = hash(x, z, 61);
        if (h < 0.34) {
          const px = x * T + 5 + hash(x, z, 62) * 22, py = z * T + 8 + hash(x, z, 63) * 20;
          c.strokeStyle = h < 0.17 ? '#A2AD66' : '#B4AE74'; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(px - 2, py); c.lineTo(px - 3.2, py - 4); c.moveTo(px, py); c.lineTo(px, py - 5); c.moveTo(px + 2, py); c.lineTo(px + 3.2, py - 4); c.stroke();
        } else if (h > 0.95) {
          c.fillStyle = 'rgba(255,255,255,0.75)';
          Art.circ(c, x * T + 6 + hash(x, z, 64) * 20, z * T + 6 + hash(x, z, 65) * 20, 1.6); c.fill();
        }
      }
      c.restore();
    });
  }

  function build(ctx) {
    const root = new THREE.Group();
    const col = [], inter = [], fade = [], lamps = [];
    const box = (x0, z0, x1, z1) => col.push({ x0, z0, x1, z1 });
    const circle = (x, z, r) => col.push({ x, z, r });

    // ---------- 땅 ----------
    const shape = new THREE.Shape();
    const E = 60;
    shape.moveTo(-E, E); shape.lineTo(MW + E, E); shape.lineTo(MW + E, -(MH + E)); shape.lineTo(-E, -(MH + E)); shape.closePath();
    const hole = new THREE.Path();
    hole.absellipse(POND.x, -POND.z, POND.rx, POND.rz, 0, TAU, false, 0);
    shape.holes.push(hole);
    const gg = new THREE.ShapeGeometry(shape, 48);
    const P = gg.attributes.position, UV = gg.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), z = -P.getY(i);
      UV.setXY(i, (x + M) / (MW + 2 * M), 1 - (z + M) / (MH + 2 * M));
    }
    const groundTex = Kit3.tex(paintGround());
    const ground = new THREE.Mesh(gg, new THREE.MeshPhongMaterial({ map: groundTex, specular: '#000000', shininess: 0 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    root.add(ground);

    // ---------- 연못 ----------
    const lathe = new THREE.LatheGeometry(PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), 96);
    const LP = lathe.attributes.position, lc = new Float32Array(LP.count * 3);
    const sand = new THREE.Color('#E6CF96'), mid = new THREE.Color('#86C9D6'), deep = new THREE.Color('#3E9EC0'), tmp = new THREE.Color();
    for (let i = 0; i < LP.count; i++) {
      const y = LP.getY(i);
      if (y > -0.1) tmp.copy(sand); else if (y > -0.3) tmp.copy(sand).lerp(mid, (-0.1 - y) / 0.2); else tmp.copy(mid).lerp(deep, Math.min(1, (-0.3 - y) / 0.4));
      lc[i * 3] = tmp.r; lc[i * 3 + 1] = tmp.g; lc[i * 3 + 2] = tmp.b;
    }
    lathe.setAttribute('color', new THREE.BufferAttribute(lc, 3));
    const basin = new THREE.Mesh(lathe, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    basin.scale.set(POND.rx, 1, POND.rz);
    basin.position.set(POND.x, 0, POND.z);
    basin.receiveShadow = true;
    root.add(basin);
    const water = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshPhongMaterial({ color: '#5EC2EA', transparent: true, opacity: 0.8, shininess: 90, specular: '#9FE0F5', depthWrite: false }));
    water.rotation.x = -Math.PI / 2;
    water.scale.set(POND.rx * 0.95, POND.rz * 0.95, 1);
    water.position.set(POND.x, POND.water, POND.z);
    water.receiveShadow = true;
    water.renderOrder = 1;
    root.add(water);
    const rippleTex = Kit3.tex(Kit3.canvas(128, 128, (c) => {
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2.2; c.lineCap = 'round';
      const r = Kit3.rng(3);
      for (let i = 0; i < 14; i++) { const x = r() * 128, y = r() * 128, L = 6 + r() * 12; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y - 2, x + L, y); c.stroke(); }
    }), true);
    rippleTex.repeat.set(3, 2.5);
    const ripple = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ map: rippleTex, transparent: true, opacity: 0.6, depthWrite: false }));
    ripple.rotation.x = -Math.PI / 2;
    ripple.scale.copy(water.scale);
    ripple.position.set(POND.x, POND.water + 0.004, POND.z);
    ripple.renderOrder = 2;
    root.add(ripple);
    const lilies = [[-1.5, -0.7, 1], [1.3, 0.9, 0], [1.6, -1.0, 0], [-0.9, 1.2, 1], [0.2, -1.6, 0]].map(([x, z, f], i) => {
      const l = Props.lily(f);
      l.position.set(POND.x + x, POND.water + 0.01, POND.z + z);
      l.rotation.y = i * 1.7;
      root.add(l);
      return l;
    });
    const rocks = new THREE.InstancedMesh(Props.rockGeo(), Kit3.VCM, 7);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    [0.35, 0.9, 2.3, 2.6, 3.7, 4.5, 5.6].forEach((a, i) => {
      const s = 0.7 + hash(i, 4) * 0.6;
      m4.compose(v.set(POND.x + Math.cos(a) * POND.rx * 1.1, 0, POND.z + Math.sin(a) * POND.rz * 1.12), q.setFromAxisAngle(up, a * 3), sc.set(s, s, s));
      rocks.setMatrixAt(i, m4);
    });
    rocks.castShadow = true; rocks.receiveShadow = true;
    root.add(rocks);

    // ---------- 밭 ----------
    // 테라코타 빛 흙 상자. 씨앗을 심으면 이랑(볼록한 줄 세 개)이 생겨요.
    const dry = lam('#B5653D'), wet = lam('#7C4229');
    const soilGeo = Kit3.rboxGeo(0.88, 0.14, 0.88, 0.05);
    const ridgeGeo = new Kit().rbox('#FFFFFF', 0.76, 0.08, 0.15, 0.035, 0, 0, -0.25).rbox('#FFFFFF', 0.76, 0.08, 0.15, 0.035, 0, 0, 0).rbox('#FFFFFF', 0.76, 0.08, 0.15, 0.035, 0, 0, 0.25).geometry();
    const plots = {};
    for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) {
      if (tile(x, z) !== 's') continue;
      const soil = at(new THREE.Mesh(soilGeo, dry), x + 0.5, 0.06, z + 0.5);
      soil.receiveShadow = true; soil.castShadow = true;
      const ridges = at(new THREE.Mesh(ridgeGeo, dry), 0, 0.08, 0);
      ridges.receiveShadow = true; ridges.castShadow = true; ridges.visible = false;
      soil.add(ridges);
      root.add(soil);
      plots[x + ',' + z] = { soil, ridges, crop: null, ck: '' };
    }

    // ---------- 덤불과 숲 ----------
    const bushes = [], trees = [], pines = [];
    for (let z = -5; z < MH + 5; z++) for (let x = -5; x < MW + 5; x++) {
      const inside = x >= 0 && z >= 0 && x < MW && z < MH;
      if (inside && tile(x, z) !== 'T') continue;
      const h = hash(x, z, 7), jx = (hash(x, z, 8) - 0.5) * 0.3, jz = (hash(x, z, 9) - 0.5) * 0.3;
      if (inside) { bushes.push([x + 0.5 + jx, z + 0.5 + jz, 0.95 + h * 0.35, h * 6]); continue; }
      const ring = Math.max(-x, -z, x - MW + 1, z - MH + 1);
      if (ring <= 1 || h < 0.25) bushes.push([x + 0.5 + jx, z + 0.5 + jz, 1 + h * 0.4, h * 6]);
      if (ring >= 2 && h > 0.35) (h > 0.72 ? pines : trees).push([x + 0.5 + jx * 2, z + 0.5 + jz * 2, 0.85 + hash(x, z, 10) * 0.5, h * 6]);
    }
    const inst = (geo, list, cast) => {
      const im = new THREE.InstancedMesh(geo, Kit3.VCM, list.length);
      const tint = new THREE.Color();
      list.forEach(([x, z, s, ry], i) => {
        m4.compose(v.set(x, 0, z), q.setFromAxisAngle(up, ry), sc.set(s, s, s));
        im.setMatrixAt(i, m4);
        im.setColorAt(i, tint.setHSL(0, 0, 0.88 + hash(i, 3, 1) * 0.2));
      });
      im.castShadow = cast; im.receiveShadow = true;
      root.add(im);
      return im;
    };
    inst(Props.bushGeo(), bushes, true);
    inst(Props.roundTreeGeo(), trees, true);
    inst(Props.pineGeo(), pines, true);

    // ---------- 꽃과 풀 ----------
    const flowers = [], tufts = [];
    const PET = ['#FFFFFF', '#F4C3CF', '#F5DC86', '#D6CAF0', '#FFFFFF'];
    for (let z = 1; z < MH - 1; z++) for (let x = 1; x < MW - 1; x++) {
      if (tile(x, z) !== '.') continue;
      if (hash(x, z, 21) > 0.9) for (let i = 0; i < 1 + Math.floor(hash(x, z, 22) * 3); i++) flowers.push([x + 0.2 + hash(x, z, 30 + i) * 0.6, z + 0.2 + hash(x, z, 40 + i) * 0.6, PET[Math.floor(hash(x, z, 23) * PET.length)]]);
      if (hash(x, z, 24) < 0.32) tufts.push([x + 0.15 + hash(x, z, 25) * 0.7, z + 0.15 + hash(x, z, 26) * 0.7]);
    }
    const petals = new THREE.InstancedMesh(Props.petalGeo(), Kit3.VCM, flowers.length);
    const stems = new THREE.InstancedMesh(Props.stemGeo(), Kit3.VCM, flowers.length);
    const pc = new THREE.Color();
    flowers.forEach(([x, z, c], i) => {
      m4.compose(v.set(x, 0, z), q.setFromAxisAngle(up, i), sc.set(1, 1, 1));
      petals.setMatrixAt(i, m4); stems.setMatrixAt(i, m4);
      petals.setColorAt(i, pc.set(c));
    });
    root.add(petals, stems);
    const tuftIM = new THREE.InstancedMesh(Props.tuftGeo(), Kit3.VCM, tufts.length);
    tufts.forEach(([x, z], i) => { const s = 0.8 + hash(i, 2) * 0.6; m4.compose(v.set(x, 0, z), q.setFromAxisAngle(up, i * 2.1), sc.set(s, s, s)); tuftIM.setMatrixAt(i, m4); });
    root.add(tuftIM);

    // ---------- 울타리 ----------
    const fk = new Kit(), POST = '#E2B57E', RAIL = '#EDC890';
    const fenceLike = (x, z) => { const c = tile(x, z); return c === 'f' || c === 'g'; };
    for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) {
      const ch = tile(x, z);
      if (ch === 'f') fk.rbox(POST, 0.13, 0.6, 0.13, 0.03, x + 0.5, 0.3, z + 0.5).sph(POST, x + 0.5, 0.62, z + 0.5, 0.075);
      if (ch !== 'f' && ch !== 'g') continue;
      for (const [dx, dz] of [[1, 0], [0, 1]]) {
        if (!fenceLike(x + dx, z + dz)) continue;
        const n = tile(x + dx, z + dz);
        if (ch === 'g' && n === 'g') continue;
        let a = 0.5, b = 1.5;
        if (ch === 'g') a = 1.0;
        if (n === 'g') b = 1.0;
        const ax = x + 0.5 * (1 - dx) + dx * a, az = z + 0.5 * (1 - dz) + dz * a, bx = x + 0.5 * (1 - dx) + dx * b, bz = z + 0.5 * (1 - dz) + dz * b;
        const cx = (ax + bx) / 2, cz = (az + bz) / 2, L = Math.hypot(bx - ax, bz - az);
        for (const y of [0.2, 0.43]) fk.rbox(RAIL, dx ? L : 0.06, 0.07, dz ? L : 0.06, 0.02, cx, y, cz);
        box(Math.min(ax, bx) - (dz ? 0.09 : 0), Math.min(az, bz) - (dx ? 0.09 : 0), Math.max(ax, bx) + (dz ? 0.09 : 0), Math.max(az, bz) + (dx ? 0.09 : 0));
      }
      if (ch === 'g') {
        const vert = fenceLike(x, z - 1) || fenceLike(x, z + 1);
        for (const s of [0, 1]) {
          const px = vert ? x + 0.5 : x + s, pz = vert ? z + s : z + 0.5;
          fk.rbox(POST, 0.16, 1.25, 0.16, 0.04, px, 0.625, pz).sph('#FF8FBF', px, 1.3, pz, 0.08);
          circle(px, pz, 0.12);
        }
        fk.rbox(POST, vert ? 0.12 : 1.1, 0.12, vert ? 1.1 : 0.12, 0.04, x + 0.5, 1.2, z + 0.5);
      }
    }
    root.add(fk.mesh(true, true));

    // ---------- 사과나무, 가로등, 우편함, 닭장 ----------
    const appleTrees = {};
    for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) {
      const ch = tile(x, z), cx = x + 0.5, cz = z + 0.5;
      if (ch === 'A') {
        const t = Props.appleTree();
        at(t.root, cx, 0, cz);
        root.add(t.root);
        const k = x + ',' + z;
        appleTrees[k] = t;
        circle(cx, cz, 0.3);
        inter.push({ kind: 'tree', key: k, x: cx, z: cz, r: 0.5, at: [cx, 2.9, cz] });
        fade.push({ obj: t.canopy, x0: cx - 1.1, x1: cx + 1.1, z0: cz - 2.6, z1: cz - 0.2 });
      } else if (ch === 'l') {
        const l = Props.lamp();
        at(l.root, cx, 0, cz);
        root.add(l.root);
        circle(cx, cz, 0.14);
        const pl = new THREE.PointLight('#FFC870', 0, 7, 1.6);
        pl.position.set(cx, l.lightY, cz);
        root.add(pl);
        lamps.push(pl);
      }
    }
    const mb = Props.mailbox();
    at(mb.root, 17.5, 0, 5.5);
    root.add(mb.root);
    box(17.3, 5.25, 17.7, 5.75);
    inter.push({ kind: 'mail', box: [17.25, 5.2, 17.75, 5.8], at: [17.5, 1.75, 5.5] });
    const coopM = at(Props.coop(), 26, 0, 8.45);
    root.add(coopM);
    box(25.1, 7.6, 26.9, 8.95);
    inter.push({ kind: 'coop', box: [25.05, 7.6, 26.95, 9.0], at: [26, 1.75, 8.6] });

    // ---------- 집 (아린이네 노란 집, 하린이네 분홍 집) ----------
    // HOMES의 현관문 자리마다 집을 세워요. 집 가운데는 현관문에서 2칸 위예요.
    const LOOK = {
      아린: { sign: ['아린이네', '#E9A23B'] },
      하린: { wall: '#FFF0F3', roof: '#EE8AA5', ridge: '#D06C88', tile: '#D7728E', chimney: '#E58BA0', chimTop: '#B85E77', door: '#E58FA8', sign: ['하린이네', '#E0708F'] },
    };
    const houses = [];
    for (const [scene, h] of Object.entries(HOMES)) {
      const look = LOOK[h.owner] || {}, x = h.door.x, cz = h.door.z - 2;
      const hp = Props.house(look);
      at(hp.root, x, 0, cz);
      root.add(hp.root);
      box(x - 2.5, cz - 2, x + 2.5, cz + 1.92);
      inter.push({ kind: 'door', scene, box: [x - 0.5, cz + 1.85, x + 0.5, cz + 2.1], at: [x, 2.35, cz + 2] });
      fade.push({ obj: hp.root, x0: x - 2.9, x1: x + 2.9, z0: -1, z1: cz - 1.6 });
      if (look.sign) {
        const sg = Props.signpost(look.sign[0], look.sign[1]);
        at(sg.root, x + 1.25, 0, cz + 2.35);
        root.add(sg.root);
        circle(x + 1.25, cz + 2.35, 0.12);
      }
      houses.push({ scene, x, z: cz + 2.15, door: hp.door, smoke: [x + hp.smoke[0], hp.smoke[1], cz + hp.smoke[2]] });
    }

    // ---------- 상점 ----------
    const shop = Props.stall();
    at(shop.root, 23, 0, 17);
    root.add(shop.root);
    const frog = Models.frog();
    at(frog.root, 23, 0.12, 17.08);
    root.add(frog.root);
    box(21.05, 16.0, 24.95, 17.95);
    inter.push({ kind: 'shop', box: [21.0, 16.0, 25.0, 18.0], at: [23, 2.0, 17.95] });
    fade.push({ obj: shop.root, x0: 20.6, x1: 25.4, z0: 13.2, z1: 16.1 });
    fade.push({ obj: frog.root, x0: 20.6, x1: 25.4, z0: 13.2, z1: 16.1 });

    // ---------- 나비 ----------
    const flies = ['#FFB3C7', '#FFE066', '#B8D8FF', '#FFFFFF'].map((c, i) => {
      const b = Props.butterfly(c);
      root.add(b.g);
      return Object.assign(b, { x: 6 + i * 5, z: 6 + (i % 2) * 8, vx: 0, vz: 0, ph: i * 1.3 });
    });

    // ---------- 매 장면 ----------
    function sync(S, G, t, dt, night) {
      const rain = S.weather === 'rain';
      for (const k in plots) {
        const p = plots[k], f = S.farm[k];
        p.soil.material = p.ridges.material = f && (f.w || rain) ? wet : dry;
        p.ridges.visible = !!(f && f.c);
        let ck = '';
        if (f && f.c) {
          const st = f.r ? 3 : Math.min(3, Math.floor(f.g / (CROPS[f.c].h * 60) * 4));
          ck = f.c + st + (f.r ? 'r' : '');
          if (ck !== p.ck) {
            if (p.crop) root.remove(p.crop);
            p.crop = new THREE.Mesh(Models.cropGeo(f.c, st, f.r), Kit3.VCM);
            p.crop.castShadow = true;
            p.crop.position.copy(p.soil.position).setY(0.15);
            p.crop.rotation.y = hash(p.soil.position.x * 7, p.soil.position.z * 7) * TAU;
            root.add(p.crop);
          }
          if (f.r) p.crop.scale.setScalar(1 + Math.sin(t * 3 + p.soil.position.x) * 0.03);
        } else if (p.crop) { root.remove(p.crop); p.crop = null; }
        p.ck = ck;
      }
      for (const k in appleTrees) {
        const tr = appleTrees[k], n = S.trees[k] || 0, w = G.wob[k] || 0;
        tr.apples.forEach((a, i) => { a.visible = i < n; });
        tr.canopy.rotation.z = Math.sin(t * 22) * 0.07 * w;
        tr.canopy.rotation.x = Math.cos(t * 19) * 0.04 * w;
      }
      mb.flag.rotation.x = S.letter.unread ? Math.sin(t * 3) * 0.08 : -1.45;
      mb.letter.visible = S.letter.unread;
      const open = ctx.shopOpen();
      shop.signOpen.visible = open; shop.signShut.visible = !open;
      Models.poseFrog(frog, { t, sleep: !open, blink: t % 4.3 < 0.15 });
      for (const pl of lamps) pl.intensity = night * 1.5;
      Props.lampGlass.emissiveIntensity = night;
      Props.houseGlass.emissiveIntensity = night * 0.9;
      rippleTex.offset.set((t * 0.02) % 1, (t * 0.013) % 1);
      lilies.forEach((l, i) => { l.position.y = POND.water + 0.012 + Math.sin(t * 1.3 + i) * 0.006; l.rotation.y += dt * 0.03 * (i % 2 ? 1 : -1); });
      for (const h of houses) h.door.rotation.y = ((G.doorT && G.doorT[h.scene]) || 0) * 1.25;
      const showFly = !rain && night < 0.3;
      for (const b of flies) {
        b.g.visible = showFly;
        if (!showFly) continue;
        b.ph += dt * 18;
        b.vx = Math.max(-0.6, Math.min(0.6, b.vx + (Math.random() - 0.5) * dt * 4));
        b.vz = Math.max(-0.5, Math.min(0.5, b.vz + (Math.random() - 0.5) * dt * 4));
        b.x += b.vx * dt; b.z += b.vz * dt;
        if (b.x < 2 || b.x > 28) b.vx = -b.vx;
        if (b.z < 3 || b.z > 20) b.vz = -b.vz;
        b.g.position.set(b.x, 0.7 + Math.sin(b.ph * 0.13) * 0.25, b.z);
        b.g.rotation.y = Math.atan2(b.vx, b.vz);
        const f = Math.sin(b.ph) * 1.1;
        b.wings[0].rotation.z = f; b.wings[1].rotation.z = -f;
      }
    }

    return {
      root, col, inter, fade, sync, houses,
      bounds: { x0: 1.25, z0: 1.25, x1: MW - 1.25, z1: MH - 1.25 },
      cam: { x0: 6, x1: MW - 6, z0: 3.4, z1: MH - 2.6 },
      groundY: (x, z) => pondDepth(pondR(x, z)),
      inWater: (x, z) => pondR(x, z) < 0.86,
      pondR,
      water: POND.water,
    };
  }
  return { build, POND };
})();
