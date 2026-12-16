'use strict';
// 아린이의 오리 마을 — 집 안 짓기
// data.js의 집 구조(HOUSE, HOUSE2: 칸 지도, 방, 문, 현관, 벽 장식, 가구)를 읽어서 바닥, 벽, 가구를 세워요.
// 카메라 쪽(아래쪽)에 있거나 아이들을 가리는 벽은 낮아지고, 키 큰 가구는 반투명해져서 방 안이 잘 보여요.

const House = (() => {
  const { Kit, TAU, lam } = Kit3;
  const WH = 2.1, LOW = 0.42, TH = 0.12, DOOR_W = 0.8, DOOR_H = 1.6;
  const FACE = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };
  const ITEM_Y = { window: 1.25, clock: 1.6, picture: 1.45 };

  const wallMats = {}, floorMats = {};
  const wallMat = hex => wallMats[hex] || (wallMats[hex] = new THREE.MeshLambertMaterial({ color: hex, map: Furni.wallTex() }));
  const floorMat = kind => floorMats[kind] || (floorMats[kind] = new THREE.MeshPhongMaterial({ map: Furni.floorTex(kind), specular: '#1A1A1A', shininess: 18 }));
  const TOP = lam('#7A5238'), TRIM = lam('#FFFFFF'), FRAME = lam('#C98E55'), EXT = lam('#EAD9BB');

  // 상자 (면마다 무늬 크기를 실제 길이에 맞춰요)
  function wallBox(sx, sy, sz, mats) {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    const uv = g.attributes.uv, dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
    const m = new THREE.Mesh(g, mats);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  function build(ctx, H = HOUSE) {
    const rows = H.plan, NZ = rows.length, NX = Math.max(...rows.map(r => r.length));
    const cell = (x, z) => { if (x < 0 || z < 0 || z >= NZ || x >= NX) return null; const ch = rows[z][x]; return ch && ch !== ' ' && ch !== '.' ? ch : null; };
    const room = ch => (H.rooms && H.rooms[ch]) || { name: '방', floor: 'wood', wall: '#F4EBDD' };
    const root = new THREE.Group(), col = [], inter = [], walls = [], furn = [], clocks = [], fade = [];
    // open: 벽 없이 트여 있는 방끼리 (예: 'HL'은 복도와 거실 사이에 벽이 없어요)
    const OPEN = new Set(), zoneOf = {};
    const find = c => (zoneOf[c] === undefined || zoneOf[c] === c ? c : (zoneOf[c] = find(zoneOf[c])));
    for (const pr of H.open || []) {
      if (typeof pr !== 'string' || pr.length !== 2) continue;
      OPEN.add(pr); OPEN.add(pr[1] + pr[0]);
      const a = find(pr[0]), b = find(pr[1]);
      if (a !== b) zoneOf[a] = b;
    }
    const zone = ch => (ch ? find(ch) : '');
    const wallBetween = (a, b) => a !== b && !(a && b && OPEN.has(a + b));
    const glass = new THREE.MeshBasicMaterial({ color: '#BFE7FF' });
    let entrance = null;

    const voidM = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshBasicMaterial({ color: '#2A201A' }));
    voidM.rotation.x = -Math.PI / 2;
    voidM.position.set(NX / 2, -0.03, NZ / 2);
    root.add(voidM);

    // ---------- 바닥 ----------
    const byRoom = {};
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) { const ch = cell(x, z); if (ch) (byRoom[ch] = byRoom[ch] || []).push([x, z]); }
    for (const ch in byRoom) {
      const pos = [], uv = [], nor = [], idx = [];
      byRoom[ch].forEach(([x, z], i) => {
        pos.push(x, 0, z, x + 1, 0, z, x + 1, 0, z + 1, x, 0, z + 1);
        uv.push(x, -z, x + 1, -z, x + 1, -z - 1, x, -z - 1);
        nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
        const o = i * 4;
        idx.push(o, o + 3, o + 1, o + 1, o + 3, o + 2);
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, floorMat(room(ch).floor || 'wood'));
      m.receiveShadow = true;
      root.add(m);
    }

    // ---------- 벽 ----------
    const mark = {}, items = {};
    const ek = (x, z, side) => side === 'N' ? `h:${x}:${z}` : side === 'S' ? `h:${x}:${z + 1}` : side === 'W' ? `v:${x}:${z}` : `v:${x + 1}:${z}`;
    for (const d of H.doors || []) mark[ek(d.x, d.z, d.side)] = 'door';
    if (H.entrance) mark[ek(H.entrance.x, H.entrance.z, H.entrance.side)] = 'entrance';
    for (const w of H.onWalls || []) { const k = ek(w.x, w.z, w.side); (items[k] = items[k] || []).push(w); }
    const segs = [];
    const scan = (o, outerN, innerN, ab) => {
      for (let j = 0; j <= outerN; j++) {
        let run = null;
        for (let i = 0; i <= innerN; i++) {
          const [a, b] = ab(i, j), key = o === 'h' ? `h:${i}:${j}` : `v:${j}:${i}`;
          const has = i < innerN && wallBetween(a, b);
          const special = has && (mark[key] || items[key]);
          if (run && (!has || special || a !== run.a || b !== run.b)) { segs.push(run); run = null; }
          if (!has) continue;
          if (special) { segs.push({ o, s0: i, s1: i + 1, j, a, b, mark: mark[key], items: items[key] }); continue; }
          if (!run) run = { o, s0: i, s1: i + 1, j, a, b };
          else run.s1 = i + 1;
        }
      }
    };
    scan('h', NZ, NX, (i, j) => [cell(i, j - 1), cell(i, j)]);
    scan('v', NX, NZ, (i, j) => [cell(j - 1, i), cell(j, i)]);

    for (const s of segs) {
      const h = s.o === 'h', L = s.s1 - s.s0, mid = (s.s0 + s.s1) / 2;
      const ma = s.a ? wallMat(room(s.a).wall) : EXT, mb = s.b ? wallMat(room(s.b).wall) : EXT;
      const mats = h ? [TRIM, TRIM, TOP, TOP, mb, ma] : [mb, ma, TOP, TOP, TRIM, TRIM];
      const g = new THREE.Group();
      if (h) g.position.set(mid, 0, s.j); else g.position.set(s.j, 0, mid);
      root.add(g);
      // 길이 방향(along)으로 놓는 조각
      const piece = (len, ph, y, off, mt) => {
        const m = wallBox(h ? len : TH, ph, h ? TH : len, mt || mats);
        if (h) m.position.set(off, y, 0); else m.position.set(0, y, off);
        g.add(m);
        return m;
      };
      const addCol = (len, off) => {
        if (h) col.push({ x0: mid + off - len / 2, z0: s.j - TH / 2, x1: mid + off + len / 2, z1: s.j + TH / 2 });
        else col.push({ x0: s.j - TH / 2, z0: mid + off - len / 2, x1: s.j + TH / 2, z1: mid + off + len / 2 });
      };
      const tops = [];
      if (s.mark) {
        const pw = (1 - DOOR_W) / 2 + TH / 2, po = 0.5 + TH / 2 - pw / 2;
        for (const sg of [-1, 1]) {
          piece(pw, WH, WH / 2, sg * po); addCol(pw, sg * po);
          piece(0.06, DOOR_H, DOOR_H / 2, sg * (DOOR_W / 2 + 0.01), [FRAME, FRAME, FRAME, FRAME, FRAME, FRAME]).scale.set(h ? 1 : 1.4, 1, h ? 1.4 : 1);
        }
        tops.push(piece(DOOR_W, WH - DOOR_H, DOOR_H + (WH - DOOR_H) / 2, 0));
        const fr = piece(DOOR_W + 0.14, 0.07, DOOR_H, 0, [FRAME, FRAME, FRAME, FRAME, FRAME, FRAME]);
        fr.scale.set(h ? 1 : 1.4, 1, h ? 1.4 : 1);
        tops.push(fr);
        if (s.mark === 'entrance') {
          const e = H.entrance, n = { S: [0, 1], N: [0, -1], W: [-1, 0], E: [1, 0] }[e.side];
          const ex = h ? mid : s.j, ez = h ? s.j : mid;
          const porch = new Kit().rbox('#CDBFAE', h ? 1.2 : 0.7, 0.06, h ? 0.7 : 1.2, 0.03, ex + n[0] * 0.4, 0.0, ez + n[1] * 0.4).mesh(false, true);
          root.add(porch);
          entrance = { x: ex, z: ez, nx: n[0], nz: n[1] };
          inter.push({ kind: 'exit', box: h ? [ex - 0.4, ez - 0.12, ex + 0.4, ez + 0.12] : [ex - 0.12, ez - 0.4, ex + 0.12, ez + 0.4], at: [ex, 1.95, ez], zone: zone(cell(e.x, e.z)) });
        }
      } else {
        piece(L + TH, WH, WH / 2, 0);
        addCol(L + TH, 0);
        piece(L, 0.1, 0.05, 0, [TRIM, TRIM, TRIM, TRIM, TRIM, TRIM]).scale.set(h ? 1 : 1.3, 1, h ? 1.3 : 1);
      }
      for (const it of s.items || []) {
        let obj = null;
        if (it.type === 'window') obj = Furni.windowItem(glass);
        else if (it.type === 'clock') { const c = Furni.clockItem(); clocks.push(c); obj = c.g; }
        else if (it.type === 'picture') obj = Furni.pictureItem(it.x + it.z);
        if (!obj) continue;
        // 물건이 붙은 칸이 벽의 어느 쪽인지
        const intoB = h ? it.z === s.j : it.x === s.j;
        const sg = intoB ? 1 : -1, off = sg * (TH / 2 + 0.02);
        if (h) { obj.position.set(0, ITEM_Y[it.type] || 1.3, off); obj.rotation.y = intoB ? 0 : Math.PI; }
        else { obj.position.set(off, ITEM_Y[it.type] || 1.3, 0); obj.rotation.y = intoB ? Math.PI / 2 : -Math.PI / 2; }
        g.add(obj);
      }
      walls.push({ g, h, j: s.j, z0: s.s0, z1: s.s1, tops, s: 0 });
    }

    // ---------- 가구 ----------
    for (const it of H.furniture || []) {
      const cat = FURNI[it.type], make = Furni.B[it.type];
      if (!cat || !make) continue;
      const w = it.w || cat.w, d = it.d || cat.d, face = FACE[it.face] !== undefined ? it.face : 'S', ry = FACE[face];
      const swap = face === 'E' || face === 'W';
      const x0 = it.x, z0 = it.z, x1 = x0 + (swap ? d : w), z1 = z0 + (swap ? w : d);
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const b = make(w, d, it);
      b.g.position.set(cx, 0, cz);
      b.g.rotation.y = ry;
      root.add(b.g);
      const fx = Math.sin(ry), fz = Math.cos(ry), cs = Math.cos(ry), sn = Math.sin(ry);
      const toW = (px, pz) => [cx + px * cs + pz * sn, cz - px * sn + pz * cs];
      const use = it.use !== undefined ? it.use : cat.use, rm = cell(Math.floor(cx), Math.floor(cz));
      const rec = {
        kind: 'furn', type: it.type, use, who: it.who || '', name: it.name || cat.n, cx, cz, ry, box: [x0, z0, x1, z1],
        dyn: b.dyn || {}, g: b.g, room: rm, zone: zone(rm),
        stand: { x: cx + fx * (d / 2 + 0.42), z: cz + fz * (d / 2 + 0.42), rot: ry + Math.PI },
        top: [cx, b.top || cat.h, cz], at: [cx, cat.h + 0.5, cz],
      };
      if (b.pose) {
        const [px, pz] = toW(b.pose.x, b.pose.z);
        rec.pose = { mode: b.pose.mode, x: px, y: b.pose.y, z: pz, rot: ry + (b.pose.rot || 0) };
      }
      if (b.solid !== false && cat.solid !== false && it.type !== 'rug' && it.type !== 'mat') {
        const ins = b.inset || 0.06;
        col.push({ x0: x0 + ins, z0: z0 + ins, x1: x1 - ins, z1: z1 - ins });
      }
      if (use) inter.push(rec);
      furn.push(rec);
      // 키 큰 가구 뒤(북쪽)에 아린이가 있으면 반투명하게
      if (cat.h >= 1.2) fade.push({ obj: b.g, x0: x0 - 0.2, x1: x1 + 0.2, z0: z0 - cat.h * 0.8, z1: z1 });
    }

    // ---------- 자리 ----------
    const e = entrance || { x: NX / 2, z: NZ, nx: 0, nz: 1 };
    const entry = { x: e.x - e.nx * 0.62, z: e.z - e.nz * 0.62, rot: Math.atan2(-e.nx, -e.nz) };
    // 침대 주인: who가 없으면 아린이 침대예요. 일어나면 침대 앞에 서요.
    const bedOf = name => {
      const bed = furn.find(f => f.use === 'bed' && (f.who || '아린') === name);
      return bed ? { x: bed.stand.x, z: bed.stand.z, rot: bed.ry } : null;
    };
    const wake = bedOf('아린') || entry;

    // 세로 벽이 카메라와 아린이 사이를 가리나요? (발과 머리 두 점으로 봐요)
    function blocks(w, p, cam) {
      const dx = p.x - cam.x;
      if (Math.abs(dx) < 1e-4) return false;
      const t = (w.j - cam.x) / dx;
      if (t <= 0 || t >= 1) return false;
      const zc = cam.z + t * (p.z - cam.z);
      if (zc < w.z0 - 0.15 || zc > w.z1 + 0.15) return false;
      return cam.y + t * (0.15 - cam.y) < WH + 0.05 || cam.y + t * (0.8 - cam.y) < WH + 0.05;
    }
    function sync(S, G, t, dt, night, sky, cam) {
      const ps = G.duo ? G.pl : G.pl.slice(0, 1);
      for (const w of walls) {
        // 가로 벽은 아이보다 아래(카메라 쪽)에 있으면, 세로 벽은 통째로 아래에 있거나 아이를 가리면 낮아져요 (둘 중 하나라도)
        let target = 0;
        for (const p of ps) if (w.h ? w.j > p.z + 0.3 : w.z0 > p.z + 0.3 || (cam && blocks(w, p, cam))) { target = 1; break; }
        w.s += (target - w.s) * Math.min(1, dt * 7);
        w.g.position.y = -w.s * (WH - LOW);
        for (const tp of w.tops) tp.visible = w.s < 0.3;
      }
      const m = ((S.min % 1440) + 1440) % 1440;
      for (const c of clocks) { c.hh.rotation.z = -(m / 720) * TAU; c.mh.rotation.z = -((m % 60) / 60) * TAU; }
      glass.color.copy(sky);
      for (const f of furn) {
        // 이 가구를 쓰고 있는 아이의 할 일
        let b = null;
        for (const p of ps) if (p.busy && p.busy.f === f) b = p.busy;
        const d = f.dyn, ty = b ? b.type : '';
        if (d.flame) d.flame.visible = ty === 'cook';
        if (d.bump) { const on = ty === 'sleep' || ty === 'faint'; d.bump.visible = on; d.flat.visible = !on; }
        if (d.foam) d.foam.visible = ty === 'bath';
        if (d.scr) d.scr.material.color.setHSL(ty === 'tv' ? (t * 0.15) % 1 : 0.6, ty === 'tv' ? 0.55 : 0.15, ty === 'tv' ? 0.6 : 0.12);
        if (d.led) d.led.material.color.set(S.music ? (t % 0.8 < 0.4 ? '#7CFF7A' : '#3FD13C') : '#5A3A3A');
        if (d.drum) d.drum.rotation.z += ty === 'laundry' ? dt * 12 : 0;
        if (d.shade) d.shade.material.emissiveIntensity = 0.3 + night * 0.9;
      }
    }

    return {
      root, col, inter, furn, fade, sync, entry, wake, bedOf,
      bounds: { x0: 0, z0: 0, x1: NX, z1: NZ },
      roomAt: (x, z) => { const ch = cell(Math.floor(x), Math.floor(z)); return ch ? room(ch).name : ''; },
      zoneAt: (x, z) => zone(cell(Math.floor(x), Math.floor(z))),
      exitTest: (x, z) => {
        if (!entrance) return false;
        const dx = x - e.x, dz = z - e.z;
        return dx * e.nx + dz * e.nz > 0.1 && Math.abs(dx * e.nz - dz * e.nx) < 0.5;
      },
    };
  }
  return { build, WH };
})();
