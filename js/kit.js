'use strict';
// 아린이의 오리 마을 — 3D 도구 상자
// 여러 도형을 한 덩어리로 합쳐 빠르게 그리는 도구, 둥근 상자, 재질, 그림 텍스처를 만들어요.
// 단위: 1 = 마당 한 칸(약 1m). 모든 모양은 +z(화면 아래쪽)를 앞으로 보고 만들어요.

THREE.ColorManagement.legacyMode = false;

const Kit3 = (() => {
  const TAU = Math.PI * 2;
  const store = {};
  const once = (k, f) => store[k] || (store[k] = f());

  // ---------- 재질 ----------
  const VCM = new THREE.MeshLambertMaterial({ vertexColors: true });
  const lam = (hex, opt) => once('m' + hex + JSON.stringify(opt || 0), () => new THREE.MeshLambertMaterial(Object.assign({ color: hex }, opt)));
  const basic = (hex, opt) => once('b' + hex + JSON.stringify(opt || 0), () => new THREE.MeshBasicMaterial(Object.assign({ color: hex }, opt)));

  // ---------- 기본 도형 (크기 1짜리를 늘이고 줄여서 같이 써요) ----------
  const sphereGeo = (q = 1) => once('s' + q, () => new THREE.SphereGeometry(1, [10, 16, 26][q], [7, 12, 18][q]));
  const hemiGeo = () => once('hemi', () => new THREE.SphereGeometry(1, 22, 8, 0, TAU, 0, Math.PI / 2));
  const boxGeo = () => once('box', () => new THREE.BoxGeometry(1, 1, 1));
  const cylGeo = (top = 1, seg = 16) => once(`c${top}_${seg}`, () => new THREE.CylinderGeometry(top, 1, 1, seg));
  const torusGeo = (tube = 0.25, arc = TAU, seg = 24) => once(`t${tube}_${arc.toFixed(3)}_${seg}`, () => new THREE.TorusGeometry(1, tube, 8, seg, arc));
  // 모서리가 둥근 상자 (three.js RoundedBoxGeometry와 같은 방법)
  function rboxGeo(w, h, d, r = 0.05) {
    return once(`r${w}_${h}_${d}_${r}`, () => {
      r = Math.max(0.002, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
      const n = 5, half = 0.5 / n;
      const g = new THREE.BoxGeometry(1, 1, 1, n, n, n);
      const P = g.attributes.position, N = g.attributes.normal;
      const bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        const sx = Math.sign(x), sy = Math.sign(y), sz = Math.sign(z);
        let nx = x - sx * half, ny = y - sy * half, nz = z - sz * half;
        const L = Math.hypot(nx, ny, nz) || 1;
        nx /= L; ny /= L; nz /= L;
        P.setXYZ(i, bx * sx + nx * r, by * sy + ny * r, bz * sz + nz * r);
        N.setXYZ(i, nx, ny, nz);
      }
      return g;
    });
  }
  // ---------- 로우폴리 (각진 면) ----------
  // 면마다 법선을 따로 둬서 각진 느낌으로 보여요. 같은 자리 꼭짓점은 같이 움직여서 틈이 안 생겨요.
  function flatten(g) {
    const ng = g.index ? g.toNonIndexed() : g;
    ng.computeVertexNormals();
    return ng;
  }
  function icoGeo(detail = 1, seed = 0, amt = 0.14) {
    return once(`i${detail}_${seed}_${amt}`, () => {
      const g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position;
      if (seed) {
        const r = rng(seed), map = {};
        for (let i = 0; i < P.count; i++) {
          const k = `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`;
          const f = map[k] || (map[k] = 1 + (r() - 0.5) * 2 * amt);
          P.setXYZ(i, P.getX(i) * f, P.getY(i) * f, P.getZ(i) * f);
        }
      }
      return flatten(g);
    });
  }
  const lcylGeo = (top = 1, seg = 7) => once(`lc${top}_${seg}`, () => flatten(new THREE.CylinderGeometry(top, 1, 1, seg)));

  // 세모 기둥 (지붕 박공)
  function prismGeo(w, h, depth) {
    return once(`p${w}_${h}_${depth}`, () => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    });
  }

  // ---------- 합치기 ----------
  const _v = new THREE.Vector3(), _n3 = new THREE.Matrix3();
  function merge(parts) {
    let nv = 0, ni = 0;
    for (const p of parts) { const n = p.geo.attributes.position.count; nv += n; ni += p.geo.index ? p.geo.index.count : n; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
    const idx = nv > 65000 ? new Uint32Array(ni) : new Uint16Array(ni);
    let vo = 0, io = 0;
    for (const p of parts) {
      const P = p.geo.attributes.position, N = p.geo.attributes.normal, I = p.geo.index;
      _n3.getNormalMatrix(p.m);
      for (let i = 0; i < P.count; i++) {
        const o = (vo + i) * 3;
        _v.fromBufferAttribute(P, i).applyMatrix4(p.m);
        pos[o] = _v.x; pos[o + 1] = _v.y; pos[o + 2] = _v.z;
        _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize();
        nor[o] = _v.x; nor[o + 1] = _v.y; nor[o + 2] = _v.z;
        col[o] = p.c.r; col[o + 1] = p.c.g; col[o + 2] = p.c.b;
      }
      if (I) for (let i = 0; i < I.count; i++) idx[io + i] = I.getX(i) + vo;
      else for (let i = 0; i < P.count; i++) idx[io + i] = vo + i;
      io += I ? I.count : P.count;
      vo += P.count;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    return g;
  }

  // 도형을 차곡차곡 모아서 한 번에 그리는 묶음으로 만들어요.
  // 회전은 (x, y, z) 라디안, 순서는 YXZ — 먼저 기울이고 나중에 돌려요.
  const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
  class Kit {
    constructor() { this.parts = []; }
    put(geo, hex, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, ax = 0, ay = 0, az = 0) {
      const m = new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(ax, ay, az, 'YXZ')), _s.set(sx, sy, sz));
      this.parts.push({ geo, c: new THREE.Color(hex), m });
      return this;
    }
    sph(hex, x, y, z, rx, ry = rx, rz = rx, ax = 0, ay = 0, az = 0, q = 1) { return this.put(sphereGeo(q), hex, x, y, z, rx, ry, rz, ax, ay, az); }
    hemi(hex, x, y, z, rx, ry = rx, rz = rx, ax = 0, ay = 0, az = 0) { return this.put(hemiGeo(), hex, x, y, z, rx, ry, rz, ax, ay, az); }
    box(hex, w, h, d, x, y, z, ax = 0, ay = 0, az = 0) { return this.put(boxGeo(), hex, x, y, z, w, h, d, ax, ay, az); }
    rbox(hex, w, h, d, r, x, y, z, ax = 0, ay = 0, az = 0) { return this.put(rboxGeo(w, h, d, r), hex, x, y, z, 1, 1, 1, ax, ay, az); }
    cyl(hex, r, h, x, y, z, top = 1, seg = 16, ax = 0, ay = 0, az = 0) { return this.put(cylGeo(top, seg), hex, x, y, z, r, h, r, ax, ay, az); }
    cone(hex, r, h, x, y, z, seg = 12, ax = 0, ay = 0, az = 0) { return this.put(cylGeo(0, seg), hex, x, y, z, r, h, r, ax, ay, az); }
    torus(hex, R, tube, x, y, z, ax = 0, ay = 0, az = 0, arc = TAU) { return this.put(torusGeo(tube / R, arc), hex, x, y, z, R, R, R, ax, ay, az); }
    prism(hex, w, h, depth, x, y, z, ax = 0, ay = 0, az = 0) { return this.put(prismGeo(w, h, depth), hex, x, y, z, 1, 1, 1, ax, ay, az); }
    // 로우폴리: 울퉁불퉁한 다면체, 각진 기둥과 원뿔
    ico(hex, x, y, z, rx, ry = rx, rz = rx, seed = 1, detail = 1, ay = 0) { return this.put(icoGeo(detail, seed), hex, x, y, z, rx, ry, rz, 0, ay, 0); }
    lcyl(hex, r, h, x, y, z, top = 1, seg = 7, ax = 0, ay = 0, az = 0) { return this.put(lcylGeo(top, seg), hex, x, y, z, r, h, r, ax, ay, az); }
    lcone(hex, r, h, x, y, z, seg = 7, ay = 0) { return this.put(lcylGeo(0, seg), hex, x, y, z, r, h, r, 0, ay, 0); }
    geometry() { return merge(this.parts); }
    mesh(cast = true, recv = false, mat = VCM) {
      const m = new THREE.Mesh(this.geometry(), mat);
      m.castShadow = cast; m.receiveShadow = recv;
      return m;
    }
  }

  // ---------- 그림 텍스처 ----------
  function canvas(w, h, draw) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    return cv;
  }
  function tex(cv, repeat) {
    const t = new THREE.CanvasTexture(cv);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    return t;
  }
  // 글씨 텍스처 (글꼴을 늦게 받아도 다시 그릴 수 있게 그리는 함수를 함께 둬요)
  const textTexs = [];
  function textTex(w, h, draw) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const t = tex(cv);
    const redraw = () => { const c = cv.getContext('2d'); c.clearRect(0, 0, w, h); draw(c, w, h); t.needsUpdate = true; };
    redraw();
    textTexs.push(redraw);
    return t;
  }
  function redrawText() { for (const f of textTexs) f(); }

  // 작은 무늬 생성기 (같은 씨앗이면 같은 무늬)
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  return { TAU, VCM, lam, basic, Kit, merge, sphereGeo, hemiGeo, boxGeo, cylGeo, torusGeo, rboxGeo, prismGeo, icoGeo, lcylGeo, flatten, canvas, tex, textTex, redrawText, rng };
})();
