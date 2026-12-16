'use strict';
// 아린이의 오리 마을 — 캔버스 그림 (모든 그림은 코드로 그립니다)

const Art = (() => {
  const TAU = Math.PI * 2;
  const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); };
  const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0.01, r), 0, TAU); };
  function rr(c, x, y, w, h, r) {
    let a = r, b = r, d = r, e = r;
    if (Array.isArray(r)) [a, b, d, e] = r;
    const m = Math.min(w, h) / 2;
    a = Math.min(a, m); b = Math.min(b, m); d = Math.min(d, m); e = Math.min(e, m);
    c.beginPath();
    c.moveTo(x + a, y);
    c.arcTo(x + w, y, x + w, y + h, b);
    c.arcTo(x + w, y + h, x, y + h, d);
    c.arcTo(x, y + h, x, y, e);
    c.arcTo(x, y, x + w, y, a);
    c.closePath();
  }
  function paint(c, fill, line, lw) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (line) { c.strokeStyle = line; c.lineWidth = lw || 1.2; c.stroke(); }
  }
  function hash(x, y, s = 0) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 982451653);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function shadow(c, x, y, rx, ry, a = 0.18) { c.fillStyle = `rgba(40,50,20,${a})`; ell(c, x, y, rx, ry); c.fill(); }
  function leaf(c, x, y, len, ang, w, col) {
    c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col;
    c.beginPath(); c.moveTo(0, 0);
    c.quadraticCurveTo(w, -len * 0.5, 0, -len);
    c.quadraticCurveTo(-w, -len * 0.5, 0, 0);
    c.fill(); c.restore();
  }
  function star(c, x, y, r, col) {
    c.fillStyle = col; c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, rad = i % 2 ? r * 0.35 : r;
      c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    c.closePath(); c.fill();
  }
  function heart(c, x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col;
    c.beginPath(); c.moveTo(0, 3);
    c.bezierCurveTo(-6, -1, -4, -6, 0, -3);
    c.bezierCurveTo(4, -6, 6, -1, 0, 3);
    c.fill(); c.restore();
  }

  // ---------------- 오리 아린이 ----------------
  const D = { body: '#FFD84A', shade: '#F3BC2E', light: '#FFF3B8', line: '#C98E12', beak: '#FF9636', beakD: '#E06A1B', feet: '#FF8A2A', eye: '#2B1D14', cheek: 'rgba(255,110,140,0.5)' };
  const HATS = { straw: 1, beanie: 1, crown: 1 };

  function tuft(c, x, y) {
    c.fillStyle = D.body; c.strokeStyle = D.line; c.lineWidth = 1.1;
    for (const [dx, a] of [[-2.6, -0.55], [0, 0], [2.6, 0.55]]) {
      c.save(); c.translate(x + dx, y + 2); c.rotate(a); ell(c, 0, -2.6, 1.7, 3.6); c.fill(); c.stroke(); c.restore();
    }
  }
  function eyes(c, o, pts) {
    for (const [x, y] of pts) {
      if (o.happy) {
        c.strokeStyle = D.eye; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y + 1, 2.2, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      } else if (o.blink || o.sleepy) {
        c.strokeStyle = D.eye; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 2, y + (o.sleepy ? 0.5 : 0)); c.lineTo(x + 2, y + (o.sleepy ? 0.5 : 0)); c.stroke();
      } else {
        c.fillStyle = D.eye; ell(c, x, y, 1.9, 2.6); c.fill();
        c.fillStyle = '#fff'; circ(c, x + 0.6, y - 1, 0.85); c.fill();
      }
    }
  }
  function accessory(c, id, view) {
    if (!id || id === 'none') return;
    c.save();
    if (id === 'bow' || id === 'ribbon') {
      const x = view === 'front' ? 7 : view === 'side' ? -1 : -7;
      const [c1, c2, c3] = id === 'bow' ? ['#FF5FA2', '#D93F80', '#FF8DC0'] : ['#6FC3F0', '#3E9AD6', '#A6DBF7'];
      c.translate(x, -35); c.rotate(view === 'front' ? 0.3 : view === 'back' ? -0.3 : 0);
      c.fillStyle = c1; c.strokeStyle = c2; c.lineWidth = 1;
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(7 * s, -6.5, 7.6 * s, 0); c.quadraticCurveTo(7 * s, 6.5, 0, 0); c.fill(); c.stroke();
      }
      circ(c, 0, 0, 2.3); paint(c, c3, c2, 1);
    } else if (id === 'flower') {
      const x = view === 'front' ? -8 : view === 'side' ? 0 : 8;
      c.translate(x, -32);
      c.fillStyle = '#FFFFFF';
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; circ(c, Math.cos(a) * 3, Math.sin(a) * 3, 2.4); c.fill(); }
      c.strokeStyle = '#F2A7C3'; c.lineWidth = 0.8;
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; circ(c, Math.cos(a) * 3, Math.sin(a) * 3, 2.4); c.stroke(); }
      circ(c, 0, 0, 2); c.fillStyle = '#FFCB2E'; c.fill();
    } else if (id === 'straw') {
      c.translate(view === 'side' ? 2 : 0, -33);
      ell(c, 0, 1, 16.5, 4.6); paint(c, '#F2D27A', '#C9A14A', 1);
      c.beginPath(); c.ellipse(0, 0.5, 9, 8.5, 0, Math.PI, 0); c.closePath(); paint(c, '#F6DC8C', '#C9A14A', 1);
      c.fillStyle = '#E8505B'; c.fillRect(-9, -2.6, 18, 2.8);
      c.strokeStyle = 'rgba(160,120,40,0.35)'; c.lineWidth = 0.7;
      c.beginPath(); c.moveTo(-5, -6); c.lineTo(-4, -1); c.moveTo(0, -8); c.lineTo(0, -3); c.moveTo(5, -6); c.lineTo(4, -1); c.stroke();
    } else if (id === 'beanie') {
      c.translate(view === 'side' ? 3 : 0, 0);
      c.beginPath(); c.ellipse(0, -30, 12.6, 9.6, 0, Math.PI, 0); c.closePath(); paint(c, '#6CB4EE', '#3E86C6', 1);
      rr(c, -12.8, -32, 25.6, 5, 2.4); paint(c, '#4A94D4', '#3E86C6', 1);
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1;
      for (let i = -9; i <= 9; i += 4.5) { c.beginPath(); c.moveTo(i, -31); c.lineTo(i, -28); c.stroke(); }
      circ(c, 0, -40.5, 3.8); paint(c, '#FFFFFF', '#C9D6E2', 1);
    } else if (id === 'glasses') {
      if (view === 'front') {
        c.fillStyle = '#2A2430';
        rr(c, -8.4, -29, 7.2, 5.6, 2.4); c.fill(); rr(c, 1.2, -29, 7.2, 5.6, 2.4); c.fill();
        c.strokeStyle = '#2A2430'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-1.4, -27.5); c.lineTo(1.4, -27.5); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(-7, -28, 2, 1.2); c.fillRect(2.6, -28, 2, 1.2);
      } else if (view === 'side') {
        c.fillStyle = '#2A2430'; rr(c, 4.6, -30, 7, 5.6, 2.4); c.fill();
        c.strokeStyle = '#2A2430'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(4.6, -28); c.lineTo(-6, -27); c.stroke();
      } else {
        c.strokeStyle = '#2A2430'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, -25, 11.6, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      }
    } else if (id === 'crown') {
      c.translate(view === 'side' ? 3 : 0, -34);
      c.beginPath(); c.moveTo(-7.5, 2); c.lineTo(-8, -6); c.lineTo(-4, -2.5); c.lineTo(0, -8.5); c.lineTo(4, -2.5); c.lineTo(8, -6); c.lineTo(7.5, 2); c.closePath();
      paint(c, '#FFC93C', '#D69A12', 1);
      circ(c, 0, -1, 1.5); c.fillStyle = '#E8394B'; c.fill();
      circ(c, -4.6, 0, 1.1); c.fillStyle = '#4A90E2'; c.fill();
      circ(c, 4.6, 0, 1.1); c.fill();
    }
    c.restore();
  }

  function duckFront(c, o) {
    const w = o.moving ? Math.sin(o.walk) : 0;
    c.fillStyle = D.feet;
    ell(c, -5, -1 - Math.max(0, w) * 1.6, 4, 2.4); c.fill();
    ell(c, 5, -1 - Math.max(0, -w) * 1.6, 4, 2.4); c.fill();
    ell(c, 0, -10, 11.5, 10); paint(c, D.body, D.line, 1.3);
    ell(c, 0, -7.5, 7, 6); c.fillStyle = D.light; c.fill();
    const fl = o.flap ? Math.sin(o.t * 30) * 0.5 : 0;
    for (const s of [-1, 1]) {
      c.save(); c.translate(10 * s, -11); c.rotate((0.5 + fl) * -s); ell(c, 0, 3, 3.6, 6.5); paint(c, D.shade, D.line, 1); c.restore();
    }
    if (!HATS[o.acc]) tuft(c, 0, -36);
    circ(c, 0, -25, 12); paint(c, D.body, D.line, 1.3);
    c.fillStyle = 'rgba(255,255,255,0.35)'; ell(c, -4.5, -31, 4, 2.4, -0.4); c.fill();
    eyes(c, o, [[-4.3, -26], [4.3, -26]]);
    c.fillStyle = D.cheek; ell(c, -8, -21, 2.8, 1.7); c.fill(); ell(c, 8, -21, 2.8, 1.7); c.fill();
    const op = o.quack ? 3 : 0;
    c.fillStyle = D.beakD; ell(c, 0, -18.6 + op * 0.6, 4.2, 1.9 + op * 0.4); c.fill();
    if (op) { c.fillStyle = '#8A2E1A'; ell(c, 0, -19.4 + op * 0.3, 3.2, op * 0.6); c.fill(); }
    ell(c, 0, -20.6, 5.4, 2.6); paint(c, D.beak, D.beakD, 0.8);
    c.fillStyle = 'rgba(255,255,255,0.5)'; ell(c, -1.5, -21.4, 1.8, 0.7); c.fill();
    accessory(c, o.acc, 'front');
  }
  function duckSide(c, o) {
    const w = o.moving ? Math.sin(o.walk) : 0;
    c.fillStyle = D.beakD; ell(c, -3 - w * 3, -1, 4, 2); c.fill();
    c.beginPath(); c.moveTo(-9, -15); c.quadraticCurveTo(-18, -21, -16.5, -13); c.quadraticCurveTo(-14, -8, -8, -7); c.closePath(); paint(c, D.body, D.line, 1.2);
    ell(c, -1, -10, 12.5, 9.8); paint(c, D.body, D.line, 1.3);
    ell(c, 2, -7, 8, 5.5); c.fillStyle = D.light; c.fill();
    c.fillStyle = D.feet; ell(c, 2 + w * 3, 0, 4.6, 2.2); c.fill();
    c.save(); c.translate(-3, -11); c.rotate(-0.15 - (o.flap ? Math.abs(Math.sin(o.t * 30)) * 0.7 : 0)); ell(c, 0, 0, 7, 4.6); paint(c, D.shade, D.line, 1); c.restore();
    if (!HATS[o.acc]) tuft(c, 2, -36);
    circ(c, 3, -25, 11.5); paint(c, D.body, D.line, 1.3);
    c.fillStyle = 'rgba(255,255,255,0.35)'; ell(c, -1, -31, 4, 2.4, -0.3); c.fill();
    eyes(c, o, [[7.6, -27]]);
    c.fillStyle = D.cheek; ell(c, 5.5, -21.5, 2.6, 1.6); c.fill();
    const op = o.quack ? 3 : 0;
    c.fillStyle = D.beakD; ell(c, 13.4, -19.6 + op * 0.7, 4.6, 1.7 + op * 0.2, op * 0.08); c.fill();
    ell(c, 14.6, -21.8, 6, 2.7, -op * 0.04); paint(c, D.beak, D.beakD, 0.8);
    c.fillStyle = 'rgba(255,255,255,0.5)'; ell(c, 14, -22.8, 2.2, 0.7); c.fill();
    accessory(c, o.acc, 'side');
  }
  function duckBack(c, o) {
    const w = o.moving ? Math.sin(o.walk) : 0;
    c.fillStyle = D.feet;
    ell(c, -5, -0.6 + Math.max(0, w), 3.6, 2); c.fill(); ell(c, 5, -0.6 + Math.max(0, -w), 3.6, 2); c.fill();
    ell(c, 0, -10, 11.5, 10); paint(c, D.body, D.line, 1.3);
    for (const s of [-1, 1]) {
      c.save(); c.translate(9.5 * s, -11); c.rotate(0.25 * s); ell(c, 0, 1, 4, 7); paint(c, D.shade, D.line, 1); c.restore();
    }
    c.beginPath(); c.moveTo(-4.5, -6); c.quadraticCurveTo(0, -17, 4.5, -6); c.closePath(); paint(c, D.light, D.line, 1);
    if (!HATS[o.acc]) tuft(c, 0, -36);
    circ(c, 0, -25, 12); paint(c, D.body, D.line, 1.3);
    c.fillStyle = 'rgba(200,140,20,0.22)'; ell(c, 0, -17.5, 8, 3); c.fill();
    accessory(c, o.acc, 'back');
  }

  // o: { t, dir, moving, walk, quack, blink, acc, swim, flap, happy, sleepy, sit }
  function duck(c, x, y, o) {
    c.save(); c.translate(x, y);
    let dir = o.dir;
    if (!o.swim && !o.sit) shadow(c, 1, 0.5, 11, 4);
    if (o.swim) {
      c.save(); c.beginPath(); c.rect(-40, -80, 80, 79); c.clip();
      c.translate(0, 8 + Math.sin(o.t * 3) * 0.8);
    }
    c.save();
    const bob = o.moving ? Math.abs(Math.sin(o.walk)) * 1.7 : Math.sin(o.t * 2) * 0.4;
    c.rotate(o.moving ? Math.sin(o.walk) * 0.09 : 0);
    c.translate(0, -bob);
    if (dir === 'left') { c.scale(-1, 1); dir = 'right'; }
    if (dir === 'down') duckFront(c, o); else if (dir === 'up') duckBack(c, o); else duckSide(c, o);
    c.restore();
    if (o.swim) {
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 1.6; ell(c, 0, -1, 15, 4.6); c.stroke();
      const k = (o.t * 0.8) % 1;
      c.strokeStyle = `rgba(255,255,255,${0.5 * (1 - k)})`; c.lineWidth = 1.2; ell(c, 0, -1, 15 + k * 12, 4.6 + k * 4); c.stroke();
    }
    c.restore();
  }
  // 침대/욕조 속 얼굴만
  function duckHead(c, x, y, o) {
    c.save(); c.translate(x, y);
    if (!HATS[o.acc]) tuft(c, 0, -11);
    circ(c, 0, 0, 11); paint(c, D.body, D.line, 1.3);
    eyes(c, { blink: o.closed, happy: o.happy }, [[-4, -1], [4, -1]]);
    c.fillStyle = D.cheek; ell(c, -7.5, 3.5, 2.6, 1.6); c.fill(); ell(c, 7.5, 3.5, 2.6, 1.6); c.fill();
    ell(c, 0, 4.4, 5, 2.4); paint(c, D.beak, D.beakD, 0.8);
    c.save(); c.translate(0, 25); accessory(c, o.acc, 'front'); c.restore();
    c.restore();
  }

  // ---------------- 돼지 하린이 (얼굴만) ----------------
  function pigHead(c, x, y, o) {
    c.save(); c.translate(x, y);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 4.5, -8.5); c.lineTo(s * 11, -14); c.lineTo(s * 10.5, -3.5); c.closePath(); paint(c, '#F59AB1', '#D9879C', 1); }
    circ(c, 0, 0, 11); paint(c, '#FFB8C9', '#D9879C', 1.3);
    eyes(c, { blink: o.closed, happy: o.happy }, [[-4.4, -2.6], [4.4, -2.6]]);
    c.fillStyle = 'rgba(255,110,140,0.55)'; ell(c, -7.6, 3.4, 2.5, 1.5); c.fill(); ell(c, 7.6, 3.4, 2.5, 1.5); c.fill();
    ell(c, 0, 3.8, 4.8, 3.3); paint(c, '#FF97AF', '#D9879C', 1);
    c.fillStyle = '#C9607C'; ell(c, -1.7, 3.8, 0.8, 1.25); c.fill(); ell(c, 1.7, 3.8, 0.8, 1.25); c.fill();
    c.save(); c.translate(0, 25); accessory(c, o.acc, 'front'); c.restore();
    c.restore();
  }

  // ---------------- 동물 ----------------
  function pig(c, x, y, o) {
    c.save(); c.translate(x, y - (o.hop || 0));
    shadow(c, 0, 1 + (o.hop || 0), 13, 4);
    if (o.face < 0) c.scale(-1, 1);
    const w = o.moving ? Math.sin(o.walk) : 0;
    for (const [lx, k] of [[-8, w], [-3, -w], [4, -w], [8, w]]) {
      const lift = Math.max(0, k) * 1.2;
      rr(c, lx - 1.8, -7, 3.6, 7 - lift, 1.2); paint(c, '#FFB8C9', '#D9879C', 0.8);
      c.fillStyle = '#C46F86'; c.fillRect(lx - 1.8, -1.6 - lift, 3.6, 1.6);
    }
    c.strokeStyle = '#E58DA4'; c.lineWidth = 1.5; c.lineCap = 'round';
    c.beginPath(); c.arc(-13.6, -13.5, 2.3, 0.2, Math.PI * 1.7); c.stroke();
    ell(c, 0, -12, 12.5, 8); paint(c, '#FFB8C9', '#D9879C', 1.1);
    ell(c, 1, -8.5, 8, 4.2); c.fillStyle = '#FFD3DE'; c.fill();
    c.save(); c.translate(0, o.eat ? Math.max(0, Math.sin(o.t * 6)) * 2.5 : 0);
    c.beginPath(); c.moveTo(6.5, -20.5); c.lineTo(9, -27); c.lineTo(12, -20); c.closePath(); paint(c, '#F59AB1', '#D9879C', 0.9);
    circ(c, 11, -15.5, 6.6); paint(c, '#FFB8C9', '#D9879C', 1.1);
    ell(c, 17.2, -14.2, 2.7, 3.5); paint(c, '#FF97AF', '#D9879C', 0.9);
    c.fillStyle = '#C9607C'; ell(c, 17.7, -15.4, 0.7, 1); c.fill(); ell(c, 17.7, -13, 0.7, 1); c.fill();
    c.fillStyle = '#2B1D14'; circ(c, 13, -17.6, 1.1); c.fill();
    c.fillStyle = 'rgba(255,110,140,0.5)'; ell(c, 11.6, -13, 2, 1.3); c.fill();
    c.restore();
    c.restore();
  }
  function chicken(c, x, y, o) {
    c.save(); c.translate(x, y - (o.hop || 0));
    shadow(c, 0, 1 + (o.hop || 0), 8, 3);
    if (o.face < 0) c.scale(-1, 1);
    const w = o.moving ? Math.sin(o.walk) : 0;
    c.strokeStyle = '#F0902A'; c.lineWidth = 1.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-2, -5); c.lineTo(-2 - w * 2, 0); c.moveTo(2, -5); c.lineTo(2 + w * 2, 0); c.stroke();
    c.beginPath(); c.moveTo(-6, -10); c.quadraticCurveTo(-14, -19, -11, -7); c.closePath(); paint(c, '#FFFFFF', '#D8CDBE', 1);
    ell(c, 0, -9, 8, 6.5); paint(c, '#FFFDF7', '#D8CDBE', 1);
    ell(c, -1, -9.5, 4.6, 3, 0.2); c.fillStyle = '#EFE7DA'; c.fill();
    c.save();
    const hp = o.peck ? Math.max(0, Math.sin(o.t * 10)) * 4 : 0;
    c.translate(hp * 0.6, hp);
    circ(c, 3.5, -19.5, 1.6); c.fillStyle = '#F0453A'; c.fill();
    circ(c, 5.3, -20.4, 1.8); c.fill(); circ(c, 7.1, -19.7, 1.5); c.fill();
    circ(c, 5, -15, 4.6); paint(c, '#FFFFFF', '#D8CDBE', 1);
    c.beginPath(); c.moveTo(9, -16); c.lineTo(12.4, -14.6); c.lineTo(9, -13.2); c.closePath(); c.fillStyle = '#FFB52E'; c.fill();
    ell(c, 8.6, -12.2, 1.1, 1.8); c.fillStyle = '#F0453A'; c.fill();
    circ(c, 6.4, -16, 0.95); c.fillStyle = '#2B1D14'; c.fill();
    c.restore();
    c.restore();
  }
  function cow(c, x, y, o) {
    c.save(); c.translate(x, y - (o.hop || 0));
    shadow(c, 0, 1 + (o.hop || 0), 17, 5);
    if (o.face < 0) c.scale(-1, 1);
    const w = o.moving ? Math.sin(o.walk) : 0;
    const legs = [[-12, w], [-6, -w], [6, -w], [11, w]];
    for (const [lx, k] of legs) {
      const lift = Math.max(0, k) * 1.5;
      rr(c, lx - 2, -10, 4.5, 10 - lift, 1.5); paint(c, '#F6F1E8', '#BDAF9E', 0.9);
      c.fillStyle = '#5A4636'; c.fillRect(lx - 2, -2.4 - lift, 4.5, 2.4);
    }
    c.strokeStyle = '#BDAF9E'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-15, -20); c.quadraticCurveTo(-20 + Math.sin(o.t * 3) * 2, -14, -19, -9); c.stroke();
    circ(c, -19, -8.5, 2); c.fillStyle = '#5A4636'; c.fill();
    rr(c, -16, -25, 30, 17, 8); paint(c, '#FFFDF8', '#BDAF9E', 1.1);
    c.fillStyle = '#6B4A3A';
    ell(c, -7, -19, 5, 3.6, 0.3); c.fill(); ell(c, 4, -13.5, 4, 2.8, -0.4); c.fill(); ell(c, -12, -12, 2.4, 2); c.fill();
    ell(c, 2, -7.6, 4, 2.2); c.fillStyle = '#FFB3C1'; c.fill();
    c.save(); c.translate(0, o.eat ? Math.max(0, Math.sin(o.t * 6)) * 3 : 0);
    ell(c, 11, -33, 1.6, 2.6, -0.5); paint(c, '#FFF1CF', '#CDB98F', 0.8);
    ell(c, 20, -33, 1.6, 2.6, 0.5); paint(c, '#FFF1CF', '#CDB98F', 0.8);
    ell(c, 8.5, -28.5, 3.2, 1.7, 0.4); paint(c, '#F7E7DA', '#BDAF9E', 0.8);
    ell(c, 23, -28.5, 3.2, 1.7, -0.4); paint(c, '#F7E7DA', '#BDAF9E', 0.8);
    rr(c, 9.5, -33, 13, 15, 6); paint(c, '#FFFDF8', '#BDAF9E', 1);
    ell(c, 13.5, -30, 2.8, 2.2); c.fillStyle = '#6B4A3A'; c.fill();
    rr(c, 10.5, -24.5, 11, 7, 3.5); paint(c, '#FFC2CF', '#E59AAA', 0.8);
    c.fillStyle = '#C46F82'; circ(c, 13.8, -21, 0.8); c.fill(); circ(c, 18.2, -21, 0.8); c.fill();
    c.fillStyle = '#2B1D14'; circ(c, 13.2, -27.4, 1.1); c.fill(); circ(c, 18.8, -27.4, 1.1); c.fill();
    c.restore();
    circ(c, 9, -15.5, 2); paint(c, '#FFC93C', '#C99A1E', 0.8);
    c.restore();
  }
  function sheep(c, x, y, o) {
    c.save(); c.translate(x, y - (o.hop || 0));
    shadow(c, 0, 1 + (o.hop || 0), 13, 4);
    if (o.face < 0) c.scale(-1, 1);
    const w = o.moving ? Math.sin(o.walk) : 0;
    c.fillStyle = '#4E4545';
    for (const [lx, k] of [[-8, w], [-3, -w], [4, -w], [8, w]]) c.fillRect(lx - 1.4, -8, 2.8, 8 - Math.max(0, k) * 1.4);
    if (o.sheared) {
      ell(c, 0, -12, 10.5, 6.8); paint(c, '#F6F0E4', '#D9D0C0', 1);
    } else {
      c.fillStyle = '#FFFFFF'; c.strokeStyle = '#D9D4CC'; c.lineWidth = 1;
      const puffs = [[-9, -12, 5.5], [-4, -17, 6], [3, -17, 6], [8, -12, 5.5], [3, -8.5, 6], [-4, -8.5, 6]];
      for (const [px, py, r] of puffs) { circ(c, px, py, r); c.fill(); c.stroke(); }
      ell(c, -0.5, -12.5, 9, 6); c.fill();
    }
    c.save(); c.translate(0, o.eat ? Math.max(0, Math.sin(o.t * 6)) * 2.5 : 0);
    ell(c, 8, -19, 3.2, 1.6, -0.5); c.fillStyle = '#4E4545'; c.fill();
    ell(c, 11.5, -16, 4.6, 5.6); c.fill();
    circ(c, 10.5, -21.5, 3.2); c.fillStyle = '#FFFFFF'; c.fill();
    c.fillStyle = '#FFFFFF'; circ(c, 13, -17, 1.3); c.fill();
    c.fillStyle = '#2B1D14'; circ(c, 13.3, -17, 0.7); c.fill();
    c.restore();
    c.restore();
  }
  function animal(c, kind, x, y, o) {
    if (kind === 'chicken') chicken(c, x, y, o); else if (kind === 'cow') cow(c, x, y, o); else if (kind === 'pig') pig(c, x, y, o); else sheep(c, x, y, o);
  }

  function frog(c, x, y, o) {
    c.save(); c.translate(x, y);
    ell(c, 0, -6, 12, 10); paint(c, '#7CC56A', '#4F9446', 1.2);
    rr(c, -7, -12, 14, 13, 4); paint(c, '#FFFFFF', '#D3D3C8', 1);
    c.fillStyle = '#E8505B'; c.beginPath(); c.moveTo(0, -14); c.lineTo(-5, -17); c.lineTo(-5, -11); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(0, -14); c.lineTo(5, -17); c.lineTo(5, -11); c.closePath(); c.fill();
    circ(c, 0, -14, 1.6); c.fill();
    ell(c, 0, -22, 13.5, 9); paint(c, '#86CF73', '#4F9446', 1.2);
    for (const s of [-1, 1]) {
      circ(c, 7 * s, -29.5, 5.2); paint(c, '#86CF73', '#4F9446', 1.2);
      circ(c, 7 * s, -29.5, 3.6); c.fillStyle = '#FFFFFF'; c.fill();
      if (o.blink) { c.strokeStyle = '#2B1D14'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(7 * s - 2.5, -29.5); c.lineTo(7 * s + 2.5, -29.5); c.stroke(); }
      else { circ(c, 7 * s + 0.4, -29, 1.9); c.fillStyle = '#2B1D14'; c.fill(); }
    }
    c.fillStyle = 'rgba(255,120,140,0.45)'; ell(c, -8.5, -19.5, 2.6, 1.5); c.fill(); ell(c, 8.5, -19.5, 2.6, 1.5); c.fill();
    c.strokeStyle = '#2F5E2A'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, -21, 6, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
    c.restore();
  }

  // ---------------- 마당 바닥 ----------------
  const G = { a: '#9DD66C', b: '#97D166', tuft: '#7BBB50', path: '#EBD5A4', pathEdge: '#D8BE88', pebble: '#D2B47C',
    soil: '#C38D5E', soilWet: '#8B5A3C', soilEdge: '#9C6A43', soilEdgeWet: '#64402A',
    sand: '#F1DFA8', water: '#67C3E8', waterDeep: '#52B2DE' };

  function blob(c, x, y, n, e, s, w, r, inset) {
    const x0 = x + (w ? 0 : inset), y0 = y + (n ? 0 : inset), x1 = x + T - (e ? 0 : inset), y1 = y + T - (s ? 0 : inset);
    const tl = !n && !w ? r : 0, tr = !n && !e ? r : 0, br = !s && !e ? r : 0, bl = !s && !w ? r : 0;
    c.beginPath(); c.moveTo(x0 + tl, y0);
    c.arcTo(x1, y0, x1, y1, tr); c.arcTo(x1, y1, x0, y1, br); c.arcTo(x0, y1, x0, y0, bl); c.arcTo(x0, y0, x1, y0, tl);
    c.closePath(); c.fill();
  }
  function grassTile(c, tx, ty) {
    const x = tx * T, y = ty * T;
    c.fillStyle = (tx + ty) & 1 ? G.a : G.b; c.fillRect(x, y, T + 0.6, T + 0.6);
  }
  function grassDecor(c, tx, ty) {
    const x = tx * T, y = ty * T, h = hash(tx, ty);
    if (h < 0.42) {
      c.strokeStyle = G.tuft; c.lineWidth = 1.3; c.lineCap = 'round';
      const px = x + 5 + hash(tx, ty, 1) * 22, py = y + 8 + hash(tx, ty, 2) * 20;
      c.beginPath(); c.moveTo(px - 2, py); c.lineTo(px - 3.4, py - 4); c.moveTo(px, py); c.lineTo(px, py - 5); c.moveTo(px + 2, py); c.lineTo(px + 3.4, py - 4); c.stroke();
    }
    if (h > 0.84) {
      const cols = ['#FFFFFF', '#FFB3C7', '#FFE066', '#C7B6FF'];
      const col = cols[Math.floor(hash(tx, ty, 3) * 4)];
      const px = x + 6 + hash(tx, ty, 4) * 20, py = y + 6 + hash(tx, ty, 5) * 20;
      c.fillStyle = col;
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; circ(c, px + Math.cos(a) * 2.3, py + Math.sin(a) * 2.3, 1.9); c.fill(); }
      circ(c, px, py, 1.4); c.fillStyle = col === '#FFE066' ? '#F59E2E' : '#FFCB2E'; c.fill();
    }
  }
  function pathTile(c, map, tx, ty) {
    const like = (x, y) => { const ch = (map.rows[y] || '')[x]; return ch === '=' || ch === 'D' || ch === 'g'; };
    const n = like(tx, ty - 1), e = like(tx + 1, ty), s = like(tx, ty + 1), w = like(tx - 1, ty);
    const x = tx * T, y = ty * T;
    c.fillStyle = G.pathEdge; blob(c, x, y, n, e, s, w, 11, 2);
    c.fillStyle = G.path; blob(c, x, y, n, e, s, w, 10, 3.5);
    c.fillStyle = G.pebble;
    if (hash(tx, ty, 8) > 0.35) { ell(c, x + 8 + hash(tx, ty, 9) * 16, y + 9 + hash(tx, ty, 10) * 14, 2, 1.4); c.fill(); }
    if (hash(tx, ty, 11) > 0.6) { ell(c, x + 8 + hash(tx, ty, 12) * 16, y + 9 + hash(tx, ty, 13) * 14, 1.4, 1); c.fill(); }
  }
  function pondDetails(c, x0, y0, t) {
    // 둥근 연못: 모래 테두리, 물, 깊은 물, 반짝임, 연잎
    c.save();
    c.fillStyle = 'rgba(60,110,40,0.18)'; ell(c, x0 + 3, y0 + 4, 106, 90); c.fill();
    c.fillStyle = G.sand; ell(c, x0, y0, 105, 89); c.fill();
    c.fillStyle = '#E2CB8B'; ell(c, x0, y0 + 3, 98, 82); c.fill();
    c.fillStyle = G.water; ell(c, x0, y0, 97, 81); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x0, y0, 91, 75, 0, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
    c.fillStyle = G.waterDeep; ell(c, x0, y0 + 4, 64, 46); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.3; c.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const px = x0 - 70 + hash(i, 1, 2) * 140 + Math.sin(t * 0.7 + i) * 4, py = y0 - 50 + hash(i, 2, 3) * 100;
      const a = (Math.sin(t * 1.5 + i * 2) + 1) / 2;
      c.globalAlpha = 0.3 + a * 0.6;
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + 7, py); c.stroke();
    }
    c.globalAlpha = 1;
    for (const [lx, ly, r, fl] of [[-48, -22, 9, 1], [40, 26, 8, 0], [52, -30, 7, 0], [-30, 34, 7, 1]]) {
      const bx = x0 + lx + Math.sin(t * 0.5 + lx) * 1.5, by = y0 + ly;
      c.fillStyle = '#5DB34A'; c.beginPath(); c.moveTo(bx, by); c.arc(bx, by, r, 0.3, TAU - 0.1); c.closePath(); c.fill();
      c.fillStyle = '#7CCB5E'; ell(c, bx - 2, by - 2, r * 0.5, r * 0.35); c.fill();
      if (fl) { c.fillStyle = '#FF9EC4'; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - Math.PI / 2; ell(c, bx + Math.cos(a) * 2.6, by - 3 + Math.sin(a) * 2.6, 2, 2.6, a + Math.PI / 2); c.fill(); } circ(c, bx, by - 3, 1.5); c.fillStyle = '#FFE066'; c.fill(); }
    }
    c.restore();
  }
  function soilTile(c, tx, ty, wet) {
    const x = tx * T, y = ty * T;
    rr(c, x + 2, y + 4, T - 4, T - 5, 7); c.fillStyle = wet ? G.soilEdgeWet : G.soilEdge; c.fill();
    rr(c, x + 2, y + 2, T - 4, T - 6, 7); c.fillStyle = wet ? G.soilWet : G.soil; c.fill();
    c.strokeStyle = wet ? 'rgba(40,20,10,0.28)' : 'rgba(110,70,40,0.32)'; c.lineWidth = 1.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + 8, y + 10); c.lineTo(x + T - 8, y + 10); c.moveTo(x + 8, y + 18); c.lineTo(x + T - 8, y + 18); c.stroke();
    if (wet) { c.fillStyle = 'rgba(255,255,255,0.16)'; ell(c, x + 10, y + 7, 5, 1.5); c.fill(); }
  }

  // ---------------- 작물 ----------------
  function crop(c, id, stage, ripe, cx, by, t) {
    const sw = Math.sin(t * 2 + cx * 0.13) * 0.06;
    if (stage === 0 && !ripe) {
      c.fillStyle = '#7A4B2C'; ell(c, cx, by - 3, 5.5, 2.6); c.fill();
      c.fillStyle = '#E9D3A0'; circ(c, cx - 1.6, by - 3.6, 0.9); c.fill(); circ(c, cx + 1.8, by - 3, 0.9); c.fill();
      return;
    }
    if (stage === 1 && !ripe) {
      c.strokeStyle = '#5FAE45'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(cx, by - 2); c.lineTo(cx, by - 7); c.stroke();
      leaf(c, cx, by - 6, 7, -0.9 + sw, 3, '#7ED957'); leaf(c, cx, by - 6, 7, 0.9 + sw, 3, '#7ED957');
      return;
    }
    const big = ripe ? 1 : stage === 2 ? 0.65 : 0.85;
    if (id === 'radish') {
      if (ripe) { ell(c, cx, by - 4, 6.5, 5.5); paint(c, '#FAFAF2', '#D3D3C2', 1); c.fillStyle = '#CDE8A6'; ell(c, cx, by - 7.5, 5, 2); c.fill(); }
      for (const a of [-0.8, -0.3, 0.25, 0.8]) leaf(c, cx, by - (ripe ? 8 : 3), 13 * big, a + sw, 4.2 * big, a > 0 ? '#5DBB4A' : '#6CC955');
    } else if (id === 'carrot') {
      if (ripe) { ell(c, cx, by - 3.5, 4.8, 3.6); paint(c, '#FF8C2E', '#D96A16', 1); }
      c.strokeStyle = '#4FAE3E'; c.lineWidth = 1.3; c.lineCap = 'round';
      for (const a of [-0.7, -0.25, 0.2, 0.65]) {
        const ex = cx + Math.sin(a + sw) * 14 * big, ey = by - 5 - Math.cos(a) * 14 * big;
        c.beginPath(); c.moveTo(cx, by - 5); c.lineTo(ex, ey); c.stroke();
        c.fillStyle = '#5EC04A'; circ(c, ex, ey, 2.2 * big); c.fill(); circ(c, (cx + ex) / 2 + 1.5, (by - 5 + ey) / 2, 1.6 * big); c.fill();
      }
    } else if (id === 'wheat') {
      const col = ripe ? '#E2B33C' : stage === 3 ? '#C9D46A' : '#8BC34A';
      c.strokeStyle = col; c.lineWidth = 1.6; c.lineCap = 'round';
      for (const dx of [-6, -3, 0, 3, 6]) {
        const top = by - 4 - (18 + Math.abs(dx) * -0.6) * big, sx = dx + sw * 20;
        c.beginPath(); c.moveTo(cx + dx * 0.6, by - 3); c.quadraticCurveTo(cx + dx, by - 10, cx + sx, top); c.stroke();
        if (stage === 3 || ripe) { c.fillStyle = ripe ? '#F2C94C' : '#D8DB7A'; ell(c, cx + sx, top - 2, 1.8, 4.2, sw); c.fill(); }
      }
    } else if (id === 'strawberry') {
      for (const a of [-1.1, -0.4, 0.4, 1.1]) {
        const lx = cx + Math.sin(a) * 7 * big, ly = by - 6 - Math.cos(a) * 5 * big;
        c.fillStyle = '#4CAF50'; circ(c, lx, ly, 4.2 * big); c.fill(); c.fillStyle = '#62C266'; circ(c, lx - 1, ly - 1, 2.2 * big); c.fill();
      }
      if (stage === 3 && !ripe) { c.fillStyle = '#FFFFFF'; for (const dx of [-5, 4]) { circ(c, cx + dx, by - 9, 2); c.fill(); } c.fillStyle = '#FFCB2E'; circ(c, cx - 5, by - 9, 0.8); c.fill(); circ(c, cx + 4, by - 9, 0.8); c.fill(); }
      if (ripe) for (const [dx, dy] of [[-6, -3], [5, -4], [0, -9]]) berry(c, cx + dx, by + dy);
    } else if (id === 'tomato') {
      c.fillStyle = '#B98A5A'; c.fillRect(cx - 1.2, by - 26 * big - 2, 2.5, 26 * big);
      for (const [dx, dy, a] of [[-5, -7, -0.9], [5, -11, 0.9], [-5, -16, -0.9], [5, -20, 0.9]]) {
        leaf(c, cx, by + dy * big, 9 * big, a + sw, 4 * big, '#55A845');
      }
      if (stage === 3 && !ripe) { c.fillStyle = '#8FD06A'; circ(c, cx - 4, by - 12, 2.8); c.fill(); circ(c, cx + 4, by - 17, 2.6); c.fill(); }
      if (ripe) for (const [dx, dy] of [[-5, -10], [5, -16], [-3, -21]]) { circ(c, cx + dx, by + dy, 4); paint(c, '#F04A3A', '#C22E22', 0.8); c.fillStyle = '#3E9A3A'; star(c, cx + dx, by + dy - 3.4, 2.2, '#3E9A3A'); c.fillStyle = 'rgba(255,255,255,0.5)'; circ(c, cx + dx - 1.4, by + dy - 1.2, 1); c.fill(); }
    } else if (id === 'pumpkin') {
      c.strokeStyle = '#4E9A3A'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(cx - 12 * big, by - 4); c.quadraticCurveTo(cx, by - 12 * big, cx + 12 * big, by - 5); c.stroke();
      for (const [dx, dy, r] of [[-10, -6, 5.5], [9, -8, 5], [0, -12, 6]]) { c.fillStyle = '#5DAA46'; circ(c, cx + dx * big, by + dy * big, r * big); c.fill(); c.fillStyle = '#74BE5B'; circ(c, cx + dx * big - 1, by + dy * big - 1, r * big * 0.5); c.fill(); }
      if (stage === 3 && !ripe) { ell(c, cx + 2, by - 5, 5.5, 4.2); paint(c, '#C7D46A', '#97A04A', 0.8); }
      if (ripe) pumpkinShape(c, cx + 1, by - 7, 1);
    }
    if (ripe) {
      const k = (Math.sin(t * 4 + cx) + 1) / 2;
      star(c, cx + 9, by - 22 + k * 2, 2.4 + k * 1.4, `rgba(255,255,220,${0.5 + k * 0.5})`);
    }
  }
  function berry(c, x, y) {
    c.beginPath(); c.moveTo(x - 3.6, y - 2.4); c.quadraticCurveTo(x - 3.6, y + 3, x, y + 4.4); c.quadraticCurveTo(x + 3.6, y + 3, x + 3.6, y - 2.4); c.quadraticCurveTo(x, y - 4, x - 3.6, y - 2.4); c.closePath();
    paint(c, '#E8394B', '#B52234', 0.8);
    c.fillStyle = '#FFE27A'; circ(c, x - 1.2, y - 0.4, 0.5); c.fill(); circ(c, x + 1.3, y + 0.3, 0.5); c.fill(); circ(c, x, y + 2, 0.5); c.fill();
    star(c, x, y - 3.2, 2.2, '#3E9A3A');
  }
  function pumpkinShape(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = '#7A5A2A'; c.fillRect(-1.2, -11, 2.6, 4.5);
    for (const [dx, rx] of [[-6, 5.5], [6, 5.5], [0, 6.5]]) { ell(c, dx, 0, rx, 7.8); paint(c, '#FF9A2E', '#D9701A', 1); }
    c.fillStyle = 'rgba(255,255,255,0.35)'; ell(c, -2, -3.5, 2, 3, 0.2); c.fill();
    c.restore();
  }

  // ---------------- 마당 사물 ----------------
  function bush(c, tx, ty) {
    const x = tx * T + 16, y = ty * T + T, h = hash(tx, ty, 7);
    shadow(c, x + 2, y - 3, 17, 5, 0.16);
    if (h > 0.7) {
      c.fillStyle = '#8B5A2B'; c.beginPath(); c.moveTo(x - 4, y - 2); c.lineTo(x - 2.5, y - 18); c.lineTo(x + 2.5, y - 18); c.lineTo(x + 4, y - 2); c.closePath(); c.fill();
      c.fillStyle = '#3F8536'; for (const [dx, dy, r] of [[-10, -24, 12], [10, -24, 12], [0, -34, 14]]) { circ(c, x + dx, y + dy + 2, r); c.fill(); }
      c.fillStyle = '#56A146'; for (const [dx, dy, r] of [[-10, -25, 11], [10, -25, 11], [0, -35, 13]]) { circ(c, x + dx, y + dy, r); c.fill(); }
      c.fillStyle = '#78BE5A'; circ(c, x - 5, y - 41, 5); c.fill(); circ(c, x - 13, y - 29, 3.5); c.fill();
    } else {
      c.fillStyle = '#3F8536'; for (const [dx, dy, r] of [[-8, -9, 10], [8, -9, 10], [0, -16, 12]]) { circ(c, x + dx, y + dy + 2, r); c.fill(); }
      c.fillStyle = '#5AA548'; for (const [dx, dy, r] of [[-8, -10, 9.5], [8, -10, 9.5], [0, -17, 11]]) { circ(c, x + dx, y + dy, r); c.fill(); }
      c.fillStyle = '#7FC25F'; circ(c, x - 4, y - 22, 4); c.fill(); circ(c, x - 11, y - 13, 2.6); c.fill();
      if (h < 0.18) { c.fillStyle = '#F25C69'; for (const [dx, dy] of [[-6, -14], [5, -18], [9, -8], [-2, -7]]) { circ(c, x + dx, y + dy, 1.7); c.fill(); } }
    }
  }
  function appleTree(c, tx, ty, apples, wob, t) {
    const x = tx * T + 16, y = ty * T + T - 2, sx = Math.sin(wob * 40) * wob * 6;
    shadow(c, x + 3, y - 1, 22, 6);
    c.fillStyle = '#9A6235'; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x - 3, y - 26); c.lineTo(x + 3, y - 26); c.lineTo(x + 5, y); c.closePath(); c.fill();
    c.fillStyle = '#7C4C27'; c.fillRect(x + 1, y - 24, 2, 22);
    c.fillStyle = '#3F8536'; for (const [dx, dy, r] of [[-13, -32, 14], [13, -32, 14], [0, -45, 17], [0, -28, 15]]) { circ(c, x + dx + sx, y + dy + 2, r); c.fill(); }
    c.fillStyle = '#5AA548'; for (const [dx, dy, r] of [[-13, -33, 13], [13, -33, 13], [0, -46, 16], [0, -30, 14]]) { circ(c, x + dx + sx, y + dy, r); c.fill(); }
    c.fillStyle = '#80C561'; circ(c, x - 8 + sx, y - 53, 6); c.fill(); circ(c, x - 19 + sx, y - 37, 4); c.fill();
    const spots = [[-12, -32], [10, -40], [-3, -50], [13, -27]];
    for (let i = 0; i < Math.min(apples, 4); i++) {
      const [ax, ay] = spots[i];
      circ(c, x + ax + sx, y + ay, 3.8); paint(c, '#E8423A', '#B72B24', 0.8);
      c.fillStyle = 'rgba(255,255,255,0.55)'; circ(c, x + ax + sx - 1.2, y + ay - 1.2, 1); c.fill();
    }
  }
  function lamp(c, tx, ty, night) {
    const x = tx * T + 16, y = ty * T + 28;
    shadow(c, x + 2, y, 7, 2.4);
    rr(c, x - 4.5, y - 5, 9, 5, 2); c.fillStyle = '#4C5163'; c.fill();
    rr(c, x - 2, y - 36, 4, 34, 2); c.fillStyle = '#5D6375'; c.fill();
    rr(c, x - 6.5, y - 47, 13, 12, 3); paint(c, night ? '#FFE9A3' : '#F4F0E4', '#4C5163', 1.4);
    c.fillStyle = '#4C5163'; c.beginPath(); c.moveTo(x - 8, y - 46); c.lineTo(x, y - 52); c.lineTo(x + 8, y - 46); c.closePath(); c.fill();
  }
  function mailbox(c, tx, ty, unread, t) {
    const x = tx * T + 16, y = ty * T + 28;
    shadow(c, x + 2, y, 8, 2.5);
    c.fillStyle = '#9A6235'; c.fillRect(x - 2, y - 17, 4, 17);
    rr(c, x - 10, y - 30, 20, 14, [7, 7, 2, 2]); paint(c, '#4FA3E0', '#2F78B0', 1.2);
    c.fillStyle = '#2F78B0'; c.fillRect(x - 6, y - 24, 12, 1.6);
    if (unread) {
      const wv = Math.sin(t * 5) * 1.2;
      c.fillStyle = '#7B7F8C'; c.fillRect(x + 10, y - 36, 1.8, 13);
      c.fillStyle = '#F04A3A'; c.beginPath(); c.moveTo(x + 11.8, y - 36); c.lineTo(x + 19, y - 34 + wv); c.lineTo(x + 11.8, y - 31); c.closePath(); c.fill();
    } else {
      c.fillStyle = '#F04A3A'; c.fillRect(x + 10, y - 22, 8, 2);
    }
  }
  function fence(c, map, tx, ty) {
    const ch = (x, y) => (map.rows[y] || '')[x];
    const x = tx * T + 16, y = ty * T;
    const wood = '#CC9058', dark = '#94622F', light = '#E7B47B';
    if (ch(tx + 1, ty) === 'f') {
      c.fillStyle = dark; c.fillRect(x, y + 10, T, 4); c.fillRect(x, y + 18, T, 4);
      c.fillStyle = light; c.fillRect(x, y + 10, T, 1.6); c.fillRect(x, y + 18, T, 1.6);
    }
    if (ch(tx, ty + 1) === 'f') { c.fillStyle = dark; c.fillRect(x - 2, y + 14, 4, T); c.fillStyle = light; c.fillRect(x - 2, y + 14, 1.4, T); }
    shadow(c, x + 2, y + 26, 5, 2);
    rr(c, x - 3.5, y + 3, 7, 23, 2); paint(c, wood, dark, 1);
    c.fillStyle = light; c.fillRect(x - 2.5, y + 4, 2, 20);
  }
  function coop(c, x, y) {
    shadow(c, x + 34, y + 30, 34, 6);
    rr(c, x + 5, y - 12, 54, 42, 4); paint(c, '#E25C4F', '#A93D33', 1.3);
    c.strokeStyle = 'rgba(120,30,20,0.25)'; c.lineWidth = 1;
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x + 5, y - 12 + i * 7); c.lineTo(x + 59, y - 12 + i * 7); c.stroke(); }
    c.beginPath(); c.moveTo(x - 1, y - 10); c.lineTo(x + 32, y - 34); c.lineTo(x + 65, y - 10); c.closePath(); paint(c, '#FFF4E0', '#C9B28C', 1.3);
    c.strokeStyle = '#E25C4F'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 6, y - 14); c.lineTo(x + 32, y - 31); c.lineTo(x + 58, y - 14); c.stroke();
    rr(c, x + 24, y + 6, 16, 24, [8, 8, 0, 0]); paint(c, '#6E2A22', '#A93D33', 1);
    c.fillStyle = '#E8C66A'; ell(c, x + 32, y + 28, 7, 2.2); c.fill();
    circ(c, x + 32, y - 18, 5); paint(c, '#FFF4E0', '#C9B28C', 1);
    c.fillStyle = '#E8C66A'; ell(c, x + 32, y - 16.5, 3.4, 1.8); c.fill();
  }
  function house(c, x0, y0, night, t) {
    // x0 = 12T, y0 = 2T, 크기 5T x 4T
    shadow(c, x0 + 82, y0 + 128, 84, 8, 0.2);
    rr(c, x0 + 2, y0 + 116, 156, 14, 5); c.fillStyle = '#C9B08C'; c.fill();
    rr(c, x0 + 8, y0 + 50, 144, 72, 6); paint(c, '#FFF3DA', '#D9BE95', 1.4);
    c.strokeStyle = 'rgba(200,170,120,0.35)'; c.lineWidth = 1;
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x0 + 9, y0 + 50 + i * 12); c.lineTo(x0 + 151, y0 + 50 + i * 12); c.stroke(); }
    // 굴뚝
    rr(c, x0 + 116, y0 - 12, 18, 34, 3); paint(c, '#C7664F', '#9E4A39', 1.2);
    rr(c, x0 + 113, y0 - 16, 24, 7, 2); paint(c, '#B05542', '#8A3C2E', 1);
    // 지붕
    c.beginPath(); c.moveTo(x0 - 6, y0 + 62); c.lineTo(x0 + 22, y0 + 4); c.quadraticCurveTo(x0 + 80, y0 - 4, x0 + 138, y0 + 4); c.lineTo(x0 + 166, y0 + 62); c.closePath();
    paint(c, '#E8735E', '#B9513F', 1.6);
    c.save(); c.clip();
    c.strokeStyle = '#D35F4A'; c.lineWidth = 1.4;
    for (let row = 0; row < 6; row++) {
      const yy = y0 + 14 + row * 10;
      for (let i = -1; i < 18; i++) { const xx = x0 - 6 + i * 11 + (row % 2) * 5.5; c.beginPath(); c.arc(xx, yy, 5.5, 0, Math.PI); c.stroke(); }
    }
    c.restore();
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(x0 + 24, y0 + 7); c.quadraticCurveTo(x0 + 80, y0, x0 + 136, y0 + 7); c.lineTo(x0 + 132, y0 + 12); c.quadraticCurveTo(x0 + 80, y0 + 6, x0 + 28, y0 + 12); c.closePath(); c.fill();
    // 처마 그림자
    c.fillStyle = 'rgba(120,80,40,0.18)'; c.fillRect(x0 + 8, y0 + 62, 144, 5);
    // 창문
    for (const wx of [x0 + 20, x0 + 112]) {
      rr(c, wx - 2, y0 + 72, 32, 28, 5); paint(c, '#FFFFFF', '#C9AE86', 1.2);
      rr(c, wx + 1, y0 + 75, 26, 22, 3); c.fillStyle = night ? '#FFE08A' : '#BFE6F5'; c.fill();
      if (!night) { c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.moveTo(wx + 4, y0 + 94); c.lineTo(wx + 14, y0 + 77); c.lineTo(wx + 18, y0 + 77); c.lineTo(wx + 8, y0 + 94); c.closePath(); c.fill(); }
      c.fillStyle = '#FFFFFF'; c.fillRect(wx + 13, y0 + 75, 2, 22); c.fillRect(wx + 1, y0 + 85, 26, 2);
      rr(c, wx - 3, y0 + 100, 34, 7, 2); c.fillStyle = '#A8693A'; c.fill();
      for (let i = 0; i < 5; i++) { circ(c, wx + 2 + i * 6.5, y0 + 99, 2.6); c.fillStyle = ['#FF7FA8', '#FFD84A', '#FFFFFF', '#FF7FA8', '#C7B6FF'][i]; c.fill(); }
    }
    // 문
    rr(c, x0 + 66, y0 + 80, 28, 44, [14, 14, 2, 2]); paint(c, '#B9773F', '#86532A', 1.4);
    c.strokeStyle = 'rgba(80,40,10,0.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0 + 80, y0 + 100); c.lineTo(x0 + 80, y0 + 123); c.stroke();
    circ(c, x0 + 80, y0 + 92, 5.5); paint(c, night ? '#FFE08A' : '#BFE6F5', '#86532A', 1.2);
    circ(c, x0 + 89, y0 + 106, 1.9); c.fillStyle = '#FFD24A'; c.fill();
    rr(c, x0 + 60, y0 + 123, 40, 7, 3); c.fillStyle = '#D8CBB3'; c.fill();
    // 문패
    rr(c, x0 + 57, y0 + 64, 46, 13, 5); paint(c, '#FFE7A6', '#C9A14A', 1);
    c.fillStyle = '#7A4E1E'; c.font = '9px Jua, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('아린이네', x0 + 80, y0 + 71);
  }
  function stall(c, x0, y0, open, t, blink) {
    // x0 = 21T, y0 = 16T, 크기 4T x 2T
    shadow(c, x0 + 64, y0 + 64, 66, 7, 0.2);
    c.fillStyle = '#A8733F'; rr(c, x0 + 5, y0 - 20, 6, 82, 2); c.fill(); rr(c, x0 + 117, y0 - 20, 6, 82, 2); c.fill();
    // 간판
    rr(c, x0 + 32, y0 - 50, 64, 19, 7); paint(c, '#FFF6E5', '#C98D58', 1.4);
    c.fillStyle = '#4F9446'; c.font = '11px Jua, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('개굴 상점', x0 + 64, y0 - 40);
    // 차양
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? '#FFF6E5' : '#FF8A3D';
      c.fillRect(x0 + i * 16, y0 - 30, 16, 22);
      c.beginPath(); c.arc(x0 + i * 16 + 8, y0 - 8, 8, 0, Math.PI); c.fill();
    }
    c.strokeStyle = '#D96A2A'; c.lineWidth = 1.2; c.strokeRect(x0, y0 - 30, 128, 22);
    if (open) frog(c, x0 + 64, y0 + 30, { blink });
    // 계산대
    rr(c, x0 + 2, y0 + 28, 124, 36, 6); paint(c, '#D9A066', '#A8733F', 1.4);
    c.strokeStyle = 'rgba(140,90,40,0.35)'; c.lineWidth = 1;
    for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x0 + 4, y0 + 28 + i * 9); c.lineTo(x0 + 124, y0 + 28 + i * 9); c.stroke(); }
    rr(c, x0, y0 + 24, 128, 9, 4); paint(c, '#EBC08A', '#A8733F', 1.2);
    // 상자
    const crate = (cx, items) => {
      rr(c, cx - 13, y0 + 14, 26, 12, 2); paint(c, '#C98D58', '#94622F', 1);
      for (let i = 0; i < 4; i++) items(cx - 8 + i * 5.3, y0 + 14);
    };
    crate(x0 + 22, (x, y) => { circ(c, x, y, 3); paint(c, '#F04A3A', '#C22E22', 0.6); });
    crate(x0 + 106, (x, y) => { ell(c, x, y, 2.4, 3.2); paint(c, '#FFF5E1', '#D9C7A0', 0.6); });
    if (!open) {
      rr(c, x0 + 40, y0 + 30, 48, 18, 5); paint(c, '#FFFFFF', '#94622F', 1.2);
      c.fillStyle = '#C0392B'; c.font = '11px Jua, sans-serif'; c.fillText('준비 중', x0 + 64, y0 + 39.5);
    }
  }

  // ---------------- 집 안 ----------------
  function floorIn(c, tx, ty) {
    const x = tx * T, y = ty * T;
    if (tx >= 11 && tx <= 14 && ty >= 7 && ty <= 10) {
      c.fillStyle = '#DDF1F6'; c.fillRect(x, y, T, T);
      c.fillStyle = '#C8E6EE'; c.fillRect(x, y, 16, 16); c.fillRect(x + 16, y + 16, 16, 16);
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
    } else if (tx >= 10 && tx <= 14 && ty >= 1 && ty <= 5) {
      c.fillStyle = (tx + ty) & 1 ? '#FFF3DF' : '#F5DFC0'; c.fillRect(x, y, T, T);
    } else {
      c.fillStyle = '#EBC995'; c.fillRect(x, y, T, T);
      c.strokeStyle = '#D9B47C'; c.lineWidth = 1;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x, y + i * 8 + 0.5); c.lineTo(x + T, y + i * 8 + 0.5); c.stroke(); }
      for (let i = 0; i < 4; i++) { const sx = x + ((hash(tx, ty * 4 + i, 3) * 32) | 0); c.beginPath(); c.moveTo(sx + 0.5, y + i * 8); c.lineTo(sx + 0.5, y + i * 8 + 8); c.stroke(); }
    }
  }
  function wallIn(c, map, tx, ty) {
    const x = tx * T, y = ty * T;
    const ch = (a, b) => (map.rows[b] || '')[a];
    if (ty === 0) {
      c.fillStyle = '#FFE8C2'; c.fillRect(x, y, T, T);
      c.fillStyle = '#FADBA8'; for (let i = 4; i < T; i += 10) c.fillRect(x + i, y, 3, 20);
      c.fillStyle = '#E3AF7C'; c.fillRect(x, y + 20, T, 12);
      c.fillStyle = '#C98D58'; c.fillRect(x, y + 19, T, 2.5); c.fillRect(x, y + 30, T, 2);
      return;
    }
    if (ch(tx, ty) === 'I') {
      const below = ch(tx, ty + 1);
      const face = below !== 'I' && below !== 'W';
      c.fillStyle = '#F2D7B0'; c.fillRect(x, y, T, face ? 20 : T);
      if (face) { c.fillStyle = '#DDB68A'; c.fillRect(x, y + 20, T, 12); c.fillStyle = '#C49A6C'; c.fillRect(x, y + 30, T, 2); }
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x, y, T, 2);
      return;
    }
    if (ch(tx, ty) === 'D') {
      c.fillStyle = '#EBC995'; c.fillRect(x, y, T, T);
      rr(c, x + 2, y + 2, T - 4, 18, 4); c.fillStyle = '#C76B4A'; c.fill();
      c.fillStyle = '#E3896A'; for (let i = 0; i < 3; i++) c.fillRect(x + 4, y + 6 + i * 5, T - 8, 1.6);
      return;
    }
    c.fillStyle = '#B47B4E'; c.fillRect(x, y, T, T);
    c.fillStyle = '#C99063'; c.fillRect(x + (tx === 0 ? 20 : 0), y, tx === 0 || tx === 15 ? 12 : T, ty === 11 ? 12 : T);
  }
  function skyCol(min) {
    const h = ((min / 60) % 24 + 24) % 24;
    if (h >= 7 && h < 17) return '#9FDDF7';
    if (h >= 5 && h < 7) return '#FFC79A';
    if (h >= 17 && h < 19.5) return '#FFAA80';
    return '#26336A';
  }
  function windowIn(c, x, y, w, h, min, rain) {
    rr(c, x - 3, y - 3, w + 6, h + 6, 4); c.fillStyle = '#FFFFFF'; c.fill();
    c.fillStyle = skyCol(min); c.fillRect(x, y, w, h);
    const night = skyCol(min) === '#26336A';
    if (night) { c.fillStyle = '#FFFFFF'; for (let i = 0; i < 5; i++) { circ(c, x + 4 + hash(i, x | 0) * (w - 8), y + 3 + hash(i, 9) * (h - 6), 0.9); c.fill(); } }
    else if (!rain) { c.fillStyle = 'rgba(255,255,255,0.85)'; ell(c, x + w * 0.35, y + h * 0.4, 6, 2.6); c.fill(); }
    if (rain) { c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1; for (let i = 0; i < 6; i++) { const rx = x + hash(i, 4) * w; c.beginPath(); c.moveTo(rx, y + 2); c.lineTo(rx - 2, y + 8); c.stroke(); } }
    c.fillStyle = '#FFFFFF'; c.fillRect(x + w / 2 - 1, y, 2, h);
    c.fillStyle = '#FF9EB5'; c.fillRect(x - 4, y - 4, 6, h + 8); c.fillRect(x + w - 2, y - 4, 6, h + 8);
  }
  function clockIn(c, x, y, min) {
    circ(c, x, y, 9); paint(c, '#FFFFFF', '#B9773F', 2);
    const h = (min / 60) % 12, m = min % 60;
    c.strokeStyle = '#4A3424'; c.lineCap = 'round';
    c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(h / 12 * TAU) * 4.5, y - Math.cos(h / 12 * TAU) * 4.5); c.stroke();
    c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(m / 60 * TAU) * 7, y - Math.cos(m / 60 * TAU) * 7); c.stroke();
    circ(c, x, y, 1.2); c.fillStyle = '#E8505B'; c.fill();
  }
  function pictureIn(c, x, y) {
    rr(c, x, y, 30, 20, 2); paint(c, '#FFF6E5', '#B9773F', 2.2);
    c.fillStyle = '#BFE6F5'; c.fillRect(x + 3, y + 3, 24, 14);
    c.fillStyle = '#9DD66C'; c.fillRect(x + 3, y + 13, 24, 4);
    for (const [dx, r] of [[9, 4.2], [17, 3], [22.5, 2.6]]) { circ(c, x + dx, y + 11 - r * 0.2, r); c.fillStyle = '#FFD84A'; c.fill(); c.fillStyle = '#FF9636'; ell(c, x + dx + r * 0.8, y + 11.6 - r * 0.2, r * 0.5, r * 0.25); c.fill(); }
  }
  function rug(c, cx, cy) {
    ell(c, cx, cy, 78, 44); c.fillStyle = '#F4A3A0'; c.fill();
    ell(c, cx, cy, 66, 34); c.strokeStyle = '#FFD7D2'; c.lineWidth = 3; c.stroke();
    ell(c, cx, cy, 44, 20); c.strokeStyle = '#FFE9A8'; c.lineWidth = 2.5; c.stroke();
  }
  function bed(c, x, y, sleeping, acc, t) {
    // x,y = 침대 왼쪽 위 (1T,1T), 2T x 2T
    shadow(c, x + 32, y + 62, 32, 5);
    rr(c, x + 1, y - 10, 62, 22, 8); paint(c, '#C98D58', '#94622F', 1.4);
    rr(c, x + 3, y + 4, 58, 56, 6); paint(c, '#FFFFFF', '#CFC6B8', 1.2);
    rr(c, x + 13, y + 7, 38, 15, 7); paint(c, '#FFFFFF', '#D9D2C6', 1.2);
    if (sleeping) duckHead(c, x + 32, y + 15, { closed: true, acc });
    rr(c, x + 3, y + 24, 58, 36, 6); paint(c, '#7EC8E3', '#5AA9C8', 1.2);
    if (sleeping) { c.fillStyle = 'rgba(255,255,255,0.25)'; ell(c, x + 32, y + 36 + Math.sin(t * 2) * 0.8, 18, 8); c.fill(); }
    c.fillStyle = '#FFE066';
    for (const [dx, dy] of [[12, 34], [30, 44], [48, 32], [20, 53], [44, 53]]) star(c, x + dx, y + dy, 3, '#FFE066');
    rr(c, x + 3, y + 24, 58, 6, 3); c.fillStyle = '#B5E3F2'; c.fill();
    rr(c, x + 1, y + 56, 62, 8, 3); paint(c, '#C98D58', '#94622F', 1.2);
  }
  function wardrobe(c, x, y) {
    shadow(c, x + 16, y + 30, 15, 3);
    rr(c, x + 2, y - 20, 28, 50, 4); paint(c, '#B97A4A', '#86532A', 1.4);
    c.strokeStyle = '#86532A'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 16, y - 16); c.lineTo(x + 16, y + 26); c.stroke();
    c.fillStyle = '#FFD24A'; circ(c, x + 13, y + 4, 1.6); c.fill(); circ(c, x + 19, y + 4, 1.6); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x + 5, y - 17, 3, 40);
    rr(c, x, y - 23, 32, 6, 2); c.fillStyle = '#A2683C'; c.fill();
  }
  function radio(c, x, y, on, t) {
    shadow(c, x + 16, y + 30, 13, 3);
    rr(c, x + 5, y + 12, 22, 18, 3); paint(c, '#D9A066', '#A8733F', 1.2);
    c.strokeStyle = '#7B7F8C'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 22, y + 2); c.lineTo(x + 27, y - 12); c.stroke();
    rr(c, x + 4, y - 1 + (on ? Math.sin(t * 12) * 0.6 : 0), 24, 15, 4); paint(c, '#E8505B', '#B5333D', 1.2);
    circ(c, x + 11, y + 6.5, 4.4); paint(c, '#FFE6CF', '#B5333D', 1);
    c.fillStyle = '#B5333D'; circ(c, x + 11, y + 6.5, 1.6); c.fill();
    c.fillStyle = '#FFE066'; c.fillRect(x + 18, y + 3, 7, 3);
    c.fillStyle = on ? '#7CFC9A' : '#8A8A8A'; circ(c, x + 21.5, y + 10, 1.4); c.fill();
  }
  function counter(c, x, y) {
    shadow(c, x + 32, y + 30, 32, 3);
    rr(c, x + 1, y - 2, 62, 32, 3); paint(c, '#8FD3C1', '#5FA894', 1.4);
    c.strokeStyle = '#5FA894'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 32, y + 8); c.lineTo(x + 32, y + 28); c.stroke();
    c.fillStyle = '#FFFFFF'; circ(c, x + 27, y + 18, 1.4); c.fill(); circ(c, x + 37, y + 18, 1.4); c.fill();
    rr(c, x, y - 6, 64, 12, 3); paint(c, '#FAFAF7', '#C9C9C0', 1.2);
    ell(c, x + 18, y, 10, 4); paint(c, '#C7D3DA', '#9AA8B0', 1);
    c.strokeStyle = '#9AA8B0'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 18, y - 6); c.quadraticCurveTo(x + 18, y - 12, x + 23, y - 10); c.stroke();
    rr(c, x + 38, y - 5, 18, 9, 2); paint(c, '#E2B27A', '#B07E48', 1);
    c.save(); c.translate(x + 47, y - 1); c.rotate(-0.4); ell(c, 0, 0, 5, 1.8); c.fillStyle = '#FF8C2E'; c.fill(); c.restore();
  }
  function stove(c, x, y, cooking, t) {
    shadow(c, x + 32, y + 30, 32, 3);
    rr(c, x + 1, y - 2, 62, 32, 3); paint(c, '#F4F4F2', '#B9B9B0', 1.4);
    rr(c, x + 14, y + 10, 36, 16, 3); paint(c, '#3A3A40', '#2A2A30', 1);
    c.fillStyle = cooking ? `rgba(255,150,60,${0.5 + Math.sin(t * 20) * 0.2})` : 'rgba(255,255,255,0.12)'; c.fillRect(x + 17, y + 13, 30, 10);
    for (let i = 0; i < 4; i++) { circ(c, x + 10 + i * 14.5, y + 5, 2); c.fillStyle = '#7B7F8C'; c.fill(); }
    rr(c, x, y - 7, 64, 12, 3); paint(c, '#E6E6E2', '#B9B9B0', 1.2);
    for (const bx of [x + 16, x + 46]) { ell(c, bx, y - 1, 8, 3.4); paint(c, '#3A3A40', null); }
    if (cooking) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 6; c.fillStyle = i % 2 ? '#FFB13B' : '#4FA3FF'; ell(c, x + 16 + Math.cos(a) * 6, y - 1 + Math.sin(a) * 2.4, 1.6, 1.2); c.fill(); } }
    ell(c, x + 16, y - 4, 9, 4); paint(c, '#5A5F6E', '#3E424D', 1);
    c.fillStyle = '#3E424D'; c.fillRect(x + 24, y - 5, 10, 2.2);
    if (cooking) { ell(c, x + 16, y - 4.5, 6, 2.4); c.fillStyle = '#FFE066'; c.fill(); }
    ell(c, x + 46, y - 6, 8, 3.4); paint(c, '#F06B5B', '#B9473A', 1);
    rr(c, x + 38, y - 14, 16, 9, 3); paint(c, '#F06B5B', '#B9473A', 1);
  }
  function fridge(c, x, y) {
    shadow(c, x + 16, y + 30, 15, 3);
    rr(c, x + 2, y - 24, 28, 54, 5); paint(c, '#F4FAFF', '#B8C7D3', 1.4);
    c.strokeStyle = '#B8C7D3'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 2, y - 4); c.lineTo(x + 30, y - 4); c.stroke();
    c.fillStyle = '#9FB1C0'; c.fillRect(x + 24, y - 18, 2, 10); c.fillRect(x + 24, y + 2, 2, 14);
    c.fillStyle = '#FF7FA8'; circ(c, x + 9, y - 16, 2); c.fill();
    c.fillStyle = '#FFD84A'; circ(c, x + 14, y - 12, 2); c.fill();
    rr(c, x + 6, y + 4, 12, 9, 1); c.fillStyle = '#FFFFFF'; c.fill(); c.strokeStyle = '#E0E6EC'; c.stroke();
    c.fillStyle = '#FFD84A'; circ(c, x + 12, y + 8.5, 2.6); c.fill(); c.fillStyle = '#FF9636'; ell(c, x + 14.6, y + 9, 1.4, 0.8); c.fill();
  }
  function table(c, x, y) {
    shadow(c, x + 32, y + 30, 30, 4);
    for (const cx of [x - 6, x + 58]) { rr(c, cx, y + 6, 12, 14, 4); paint(c, '#D9A066', '#A8733F', 1.2); }
    rr(c, x + 2, y + 4, 60, 24, 10); paint(c, '#C98D58', '#94622F', 1.4);
    rr(c, x + 6, y + 6, 52, 18, 8); c.fillStyle = '#FFFFFF'; c.fill();
    c.fillStyle = 'rgba(232,80,91,0.35)'; for (let i = 0; i < 5; i++) c.fillRect(x + 8 + i * 10, y + 6, 5, 18);
    rr(c, x + 27, y + 2, 10, 12, 4); paint(c, '#BFE6F5', '#8BBFD3', 1);
    c.strokeStyle = '#5DAA46'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 32, y + 4); c.lineTo(x + 32, y - 6); c.stroke();
    c.fillStyle = '#FF7FA8'; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; circ(c, x + 32 + Math.cos(a) * 2.6, y - 8 + Math.sin(a) * 2.6, 2); c.fill(); }
    circ(c, x + 32, y - 8, 1.4); c.fillStyle = '#FFE066'; c.fill();
  }
  function toilet(c, x, y) {
    shadow(c, x + 16, y + 28, 11, 3);
    rr(c, x + 7, y - 6, 18, 13, 3); paint(c, '#FFFFFF', '#B8C7D3', 1.3);
    c.fillStyle = '#B8C7D3'; c.fillRect(x + 18, y - 3, 4, 2);
    ell(c, x + 16, y + 16, 10, 11); paint(c, '#FFFFFF', '#B8C7D3', 1.3);
    ell(c, x + 16, y + 16, 6.5, 7.5); paint(c, '#CFEAF5', '#B8C7D3', 1);
  }
  function toiletFront(c, x, y) {
    c.beginPath(); c.ellipse(x + 16, y + 17, 10.5, 10, 0, 0, Math.PI); c.closePath(); paint(c, '#FFFFFF', '#B8C7D3', 1.3);
  }
  function sinkBath(c, x, y) {
    rr(c, x + 7, y - 30, 18, 20, 5); paint(c, '#D9F1FA', '#B8C7D3', 1.4);
    c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.moveTo(x + 11, y - 14); c.lineTo(x + 18, y - 27); c.lineTo(x + 21, y - 27); c.lineTo(x + 14, y - 14); c.closePath(); c.fill();
    shadow(c, x + 16, y + 28, 10, 3);
    rr(c, x + 13, y + 6, 6, 20, 2); paint(c, '#FFFFFF', '#B8C7D3', 1);
    ell(c, x + 16, y + 4, 12, 7); paint(c, '#FFFFFF', '#B8C7D3', 1.3);
    ell(c, x + 16, y + 4, 8, 4); paint(c, '#CFEAF5', null);
    c.fillStyle = '#9AA8B0'; c.fillRect(x + 15, y - 5, 2.4, 5);
    c.fillStyle = '#FF7FA8'; rr(c, x + 24, y - 4, 5, 6, 1.5); c.fill();
  }
  function bathtub(c, x, y, bathing, acc, t) {
    shadow(c, x + 32, y + 62, 32, 4);
    rr(c, x + 2, y + 2, 60, 60, 16); paint(c, '#FFFFFF', '#B8C7D3', 1.5);
    rr(c, x + 8, y + 8, 48, 48, 12); c.fillStyle = '#9EDDF2'; c.fill();
    c.fillStyle = '#9AA8B0'; c.fillRect(x + 28, y, 8, 8); circ(c, x + 32, y + 9, 2); c.fill();
    if (bathing) {
      duckHead(c, x + 30, y + 34, { closed: false, happy: true, acc });
      c.fillStyle = 'rgba(255,255,255,0.92)';
      for (let i = 0; i < 9; i++) { circ(c, x + 14 + (i % 5) * 9, y + 44 + Math.floor(i / 5) * 6 + Math.sin(t * 3 + i) * 1, 4 + (i % 3)); c.fill(); }
    }
    const bx = x + 46 + Math.sin(t * 1.2) * 3, by = y + 22 + Math.sin(t * 2) * 1.2;
    ell(c, bx, by + 2, 5.5, 3.6); paint(c, '#FFD84A', '#C98E12', 0.8);
    circ(c, bx + 2.5, by - 2, 3); paint(c, '#FFD84A', '#C98E12', 0.8);
    c.fillStyle = '#FF9636'; ell(c, bx + 5.6, by - 1.6, 1.8, 1); c.fill();
    c.fillStyle = '#2B1D14'; circ(c, bx + 3, by - 2.8, 0.6); c.fill();
  }
  function sofa(c, x, y) {
    shadow(c, x + 48, y + 30, 46, 4);
    rr(c, x + 2, y - 6, 92, 20, 9); paint(c, '#F28E96', '#C9616B', 1.4);
    rr(c, x + 2, y + 8, 92, 20, 7); paint(c, '#F7A7AE', '#C9616B', 1.4);
    c.strokeStyle = '#C9616B'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 33, y + 9); c.lineTo(x + 33, y + 26); c.moveTo(x + 63, y + 9); c.lineTo(x + 63, y + 26); c.stroke();
    rr(c, x - 2, y - 2, 11, 30, 5); paint(c, '#F28E96', '#C9616B', 1.3);
    rr(c, x + 87, y - 2, 11, 30, 5); paint(c, '#F28E96', '#C9616B', 1.3);
    rr(c, x + 12, y - 2, 14, 11, 4); paint(c, '#FFE066', '#D9B42E', 1);
  }
  function plant(c, x, y, t) {
    shadow(c, x + 16, y + 29, 10, 3);
    rr(c, x + 8, y + 12, 16, 16, [2, 2, 6, 6]); paint(c, '#E3896A', '#B5634A', 1.2);
    const s = Math.sin(t * 1.5) * 0.05;
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) leaf(c, x + 16, y + 13, 17, a + s, 5, a === 0 ? '#6CC955' : '#4FAE3E');
  }

  // ---------------- 아이템 아이콘 ----------------
  function plate(c) { ell(c, 0, 6, 14.5, 6.5); paint(c, '#FFFFFF', '#C8D1DC', 1.2); ell(c, 0, 5.5, 10, 4); c.fillStyle = '#EEF3F8'; c.fill(); }
  function bowl(c, soup) {
    ell(c, 0, -1, 12.5, 4.6); c.fillStyle = soup; c.fill();
    c.beginPath(); c.moveTo(-13, -1); c.quadraticCurveTo(-12, 11, 0, 11); c.quadraticCurveTo(12, 11, 13, -1); c.closePath(); paint(c, '#FFFFFF', '#C8D1DC', 1.2);
    c.fillStyle = '#7EC8E3'; c.fillRect(-10, 3, 20, 2);
    ell(c, 0, -1, 12.5, 4.6); c.strokeStyle = '#C8D1DC'; c.lineWidth = 1.2; c.stroke();
  }
  function packet(c, col, inner) {
    rr(c, -11, -14, 22, 28, 3); paint(c, '#FFF6E2', '#C9A877', 1.2);
    rr(c, -11, -14, 22, 7, [3, 3, 0, 0]); c.fillStyle = col; c.fill();
    c.save(); c.translate(0, 4); c.scale(0.6, 0.6); inner(); c.restore();
  }
  const ICON = {
    radish(c) {
      for (const a of [-0.5, 0, 0.5]) leaf(c, 0, -5, 11, a, 3.6, '#5DBB4A');
      ell(c, 0, 4, 7.5, 8.5); paint(c, '#FAFAF2', '#CFCFBF', 1.1);
      c.fillStyle = '#CDE8A6'; ell(c, 0, -2, 6, 2.6); c.fill();
      c.strokeStyle = '#CFCFBF'; c.beginPath(); c.moveTo(0, 12.5); c.lineTo(1, 15); c.stroke();
    },
    carrot(c) {
      for (const a of [-0.45, 0, 0.45]) leaf(c, 0, -6, 10, a, 3, '#4FAE3E');
      c.beginPath(); c.moveTo(-6.5, -5); c.quadraticCurveTo(0, -8, 6.5, -5); c.lineTo(1, 14); c.quadraticCurveTo(0, 15, -1, 14); c.closePath(); paint(c, '#FF8C2E', '#D96A16', 1.1);
      c.strokeStyle = '#D96A16'; c.lineWidth = 1; c.beginPath(); c.moveTo(-3, 0); c.lineTo(0, 0); c.moveTo(1, 5); c.lineTo(3, 5); c.stroke();
    },
    wheat(c) {
      c.strokeStyle = '#C9962E'; c.lineWidth = 1.6; c.lineCap = 'round';
      for (const a of [-0.35, 0, 0.35]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -4); c.stroke(); for (let i = 0; i < 4; i++) { ell(c, -2, -4 - i * 3.4, 1.8, 2.8, -0.5); c.fillStyle = '#F2C94C'; c.fill(); ell(c, 2, -4 - i * 3.4, 1.8, 2.8, 0.5); c.fill(); } c.restore(); }
      c.fillStyle = '#E8505B'; c.fillRect(-4, 6, 8, 3);
    },
    strawberry(c) { c.save(); c.scale(2, 2); berry(c, 0, 0.5); c.restore(); },
    tomato(c) { circ(c, 0, 2, 10); paint(c, '#F04A3A', '#C22E22', 1.1); star(c, 0, -7, 5, '#3E9A3A'); c.fillStyle = 'rgba(255,255,255,0.5)'; ell(c, -4, -1, 2.5, 1.6, -0.5); c.fill(); },
    pumpkin(c) { pumpkinShape(c, 0, 3, 1.25); },
    apple(c) {
      circ(c, -3.5, 2, 8.5); c.fillStyle = '#E8423A'; c.fill(); circ(c, 3.5, 2, 8.5); c.fill();
      c.fillStyle = '#7C4C27'; c.fillRect(-0.8, -11, 1.8, 6);
      leaf(c, 1, -7, 8, 1.1, 3, '#5DBB4A');
      c.fillStyle = 'rgba(255,255,255,0.5)'; ell(c, -5, -1, 2.4, 1.6, -0.5); c.fill();
    },
    egg(c) { ell(c, 0, 1, 8.5, 11); paint(c, '#FFF5E1', '#D9C7A0', 1.2); c.fillStyle = 'rgba(255,255,255,0.8)'; ell(c, -3, -3, 2, 3, -0.3); c.fill(); },
    milk(c) {
      rr(c, -7, -5, 14, 19, 3); paint(c, '#FFFFFF', '#AFC2D6', 1.2);
      rr(c, -4.5, -12, 9, 8, 2); paint(c, '#FFFFFF', '#AFC2D6', 1.2);
      rr(c, -5, -14.5, 10, 4, 1.5); c.fillStyle = '#4A90E2'; c.fill();
      rr(c, -7, 1, 14, 7, 0); c.fillStyle = '#4A90E2'; c.fill();
      c.fillStyle = '#FFFFFF'; circ(c, 0, 4.5, 2); c.fill();
    },
    wool(c) { c.fillStyle = '#FFFFFF'; c.strokeStyle = '#CFC8BC'; c.lineWidth = 1.1; for (const [x, y, r] of [[-6, 2, 6], [6, 2, 6], [0, -4, 7], [0, 5, 6.5]]) { circ(c, x, y, r); c.fill(); c.stroke(); } ell(c, 0, 1, 8, 5); c.fill(); },
    mushroom(c) {
      c.beginPath(); c.moveTo(-4.2, 0); c.quadraticCurveTo(-5.4, 11, 0, 12.5); c.quadraticCurveTo(5.4, 11, 4.2, 0); c.closePath(); paint(c, '#F6EAD2', '#C9B48C', 1.1);
      c.beginPath(); c.moveTo(-13, 1.5); c.quadraticCurveTo(-13.5, -13, 0, -13); c.quadraticCurveTo(13.5, -13, 13, 1.5); c.quadraticCurveTo(0, 4.5, -13, 1.5); c.closePath(); paint(c, '#C07A3E', '#8E5426', 1.2);
      c.fillStyle = '#E8B47A'; for (const [x, y, r] of [[-6, -6, 2], [3, -9, 1.6], [7, -3, 1.8], [-1, -2, 1.3]]) { circ(c, x, y, r); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,0.35)'; ell(c, -5, -9, 3, 1.4, -0.5); c.fill();
    },
    feed(c) {
      c.beginPath(); c.moveTo(-9, -6); c.quadraticCurveTo(-12, 13, 0, 13); c.quadraticCurveTo(12, 13, 9, -6); c.closePath(); paint(c, '#D9B27C', '#A8804F', 1.2);
      ell(c, 0, -7, 9, 3.4); paint(c, '#E8C66A', '#A8804F', 1);
      c.fillStyle = '#C9962E'; for (const [x, y] of [[-3, -8], [2, -7], [5, -8.5], [-6, -6.6]]) { ell(c, x, y, 1.4, 0.9); c.fill(); }
      c.fillStyle = '#A8804F'; c.font = 'bold 7px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FEED', 0, 4);
    },
    // 말풍선용 감정 아이콘
    emo_toilet(c) {
      c.beginPath(); c.moveTo(-3, -12); c.quadraticCurveTo(7, 1, -3, 11); c.quadraticCurveTo(-13, 1, -3, -12); c.closePath(); paint(c, '#5FB2EE', '#2F7FC0', 1.2);
      c.fillStyle = 'rgba(255,255,255,0.7)'; ell(c, -6, 2, 1.6, 3, 0.3); c.fill();
      rr(c, 7, -12, 4.6, 14, 2.3); c.fillStyle = '#E8505B'; c.fill();
      circ(c, 9.3, 7.5, 2.6); c.fill();
    },
    emo_sleep(c) {
      c.strokeStyle = '#4A6FD0'; c.lineWidth = 2.6; c.lineCap = 'round'; c.lineJoin = 'round';
      const z = (x, y, s) => { c.beginPath(); c.moveTo(x - s, y - s); c.lineTo(x + s, y - s); c.lineTo(x - s, y + s); c.lineTo(x + s, y + s); c.stroke(); };
      z(-4, 4, 6.5); c.lineWidth = 2; z(8, -8, 4);
    },
    emo_dirty(c) {
      c.strokeStyle = '#7BAF3A'; c.lineWidth = 2.6; c.lineCap = 'round';
      for (const dx of [-7, 0, 7]) { c.beginPath(); c.moveTo(dx, 11); c.quadraticCurveTo(dx - 5, 5, dx, -1); c.quadraticCurveTo(dx + 5, -6, dx, -12); c.stroke(); }
    },
    fried_egg(c) { plate(c); c.fillStyle = '#FFFFFF'; for (const [x, y, r] of [[-4, 3, 6], [3, 4, 6.5], [0, 0, 6]]) { circ(c, x, y, r); c.fill(); } circ(c, 0, 2.5, 3.6); paint(c, '#FFC22E', '#F0A01E', 1); c.fillStyle = 'rgba(255,255,255,0.7)'; circ(c, -1, 1.5, 1); c.fill(); },
    bread(c) { rr(c, -12, -6, 24, 16, 7); paint(c, '#E8A860', '#B97733', 1.2); ell(c, 0, -6, 11, 5); paint(c, '#F2BE7A', '#B97733', 1.2); c.strokeStyle = '#B97733'; c.lineWidth = 1.2; for (const x of [-5, 0, 5]) { c.beginPath(); c.moveTo(x - 1.5, -8); c.lineTo(x + 1.5, -4); c.stroke(); } },
    pancake(c) {
      plate(c);
      for (let i = 0; i < 3; i++) { ell(c, 0, 3 - i * 4, 11, 4); paint(c, '#F2BE7A', '#C98C4A', 1); }
      ell(c, 0, -6, 9, 3); c.fillStyle = '#B8641E'; c.fill();
      rr(c, -3, -10, 6, 4, 1); c.fillStyle = '#FFF1A6'; c.fill();
    },
    omelet(c) { plate(c); ell(c, 0, 1, 11, 6.5); paint(c, '#FFD24A', '#E0A82A', 1.2); c.strokeStyle = '#E8394B'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-6, 1); for (let i = 0; i < 6; i++) c.lineTo(-6 + i * 2.4 + 1.2, i % 2 ? 2.5 : -0.5); c.stroke(); },
    carrot_soup(c) { bowl(c, '#FF9A3C'); c.fillStyle = '#FFFFFF'; ell(c, -2, -1.5, 3, 1.2); c.fill(); c.fillStyle = '#5DBB4A'; circ(c, 3, -1, 1.2); c.fill(); },
    salad(c) { bowl(c, '#6CC955'); for (const [x, y, col] of [[-6, -3, '#4FAE3E'], [0, -4.5, '#7ED957'], [5, -3, '#4FAE3E'], [-2, -1, '#F04A3A'], [4, -1, '#FF8C2E'], [-6, 0, '#FAFAF2']]) { circ(c, x, y, 2.6); c.fillStyle = col; c.fill(); } },
    tomato_pasta(c) {
      plate(c); c.strokeStyle = '#F5D27A'; c.lineWidth = 1.6;
      for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-4 + i * 2, 3, 6 - i * 0.6, Math.PI * 1.1, Math.PI * 1.95); c.stroke(); }
      ell(c, 0, 0, 5.5, 3.2); c.fillStyle = '#E8423A'; c.fill(); leaf(c, 2, -1, 5, 1, 2, '#3E9A3A');
    },
    strawberry_milk(c) {
      c.strokeStyle = '#4A90E2'; c.lineWidth = 2; c.beginPath(); c.moveTo(2, -10); c.lineTo(6, -16); c.stroke();
      c.beginPath(); c.moveTo(-7, -10); c.lineTo(7, -10); c.lineTo(5.5, 13); c.lineTo(-5.5, 13); c.closePath(); paint(c, '#FFB3CC', '#D88AA6', 1.2);
      c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(-5, -8, 2, 18);
      c.save(); c.translate(-6, -10); c.scale(0.9, 0.9); berry(c, 0, 0); c.restore();
    },
    apple_pie(c) {
      ell(c, 0, 4, 14, 7); paint(c, '#E8A860', '#B97733', 1.2);
      ell(c, 0, 2, 12, 5.6); c.fillStyle = '#C9562E'; c.fill();
      c.strokeStyle = '#F2BE7A'; c.lineWidth = 2;
      for (const x of [-6, 0, 6]) { c.beginPath(); c.moveTo(x - 2, -3); c.lineTo(x + 2, 7); c.stroke(); }
      for (const y of [0, 4]) { c.beginPath(); c.moveTo(-10, y); c.lineTo(10, y); c.stroke(); }
    },
    mushroom_soup(c) {
      bowl(c, '#EAD7AE');
      c.fillStyle = '#B9773E';
      for (const [x, y] of [[-5.5, -1.2], [1, -2.4], [6, -0.6]]) { c.beginPath(); c.ellipse(x, y, 2.6, 1.7, 0, Math.PI, 0); c.closePath(); c.fill(); c.fillRect(x - 0.6, y - 0.1, 1.2, 1.5); }
      c.fillStyle = '#5DBB4A'; circ(c, -1.8, 0.3, 0.9); c.fill(); circ(c, 3.5, 0.5, 0.8); c.fill();
    },
    pumpkin_soup(c) { bowl(c, '#FFC44A'); c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, -1, 3.4, 0, Math.PI * 1.5); c.stroke(); c.fillStyle = '#9A6235'; circ(c, 6, -1.5, 1); c.fill(); circ(c, -6, -1, 1); c.fill(); },
  };
  for (const [sid, col, base] of [['seed_radish', '#7ED957', 'radish'], ['seed_wheat', '#F2C94C', 'wheat'], ['seed_carrot', '#FF8C2E', 'carrot'], ['seed_strawberry', '#E8394B', 'strawberry'], ['seed_tomato', '#F04A3A', 'tomato'], ['seed_pumpkin', '#FF9A2E', 'pumpkin']]) {
    ICON[sid] = c => packet(c, col, () => ICON[base](c));
  }
  const ACC_ANCHOR = { bow: [7, -35, 1.7], ribbon: [7, -35, 1.7], flower: [-8, -32, 2], straw: [0, -33, 1.15], beanie: [0, -33, 1.1], glasses: [0, -27, 1.6], crown: [0, -37, 1.5] };
  function accIcon(c, id) {
    const a = ACC_ANCHOR[id];
    if (!a) { duckHead(c, 0, 2, { acc: 'none' }); return; }
    c.save(); c.scale(a[2], a[2]); c.translate(-a[0], -a[1]);
    accessory(c, id, 'front'); c.restore();
  }

  // 아이콘 캐시 (data URL)
  const cache = {};
  function iconURL(id) {
    if (cache[id]) return cache[id];
    const cv = document.createElement('canvas'); cv.width = cv.height = 72;
    const c = cv.getContext('2d');
    c.translate(36, 36); c.scale(2, 2);
    try { drawIcon(c, id); } catch (e) { /* 아이콘 실패시 빈칸 */ }
    return (cache[id] = cv.toDataURL());
  }
  function drawIcon(c, id) {
    if (ICON[id]) ICON[id](c);
    else if (id.startsWith('acc_')) accIcon(c, id.slice(4));
    else if (id.startsWith('ani_')) { const k = id.slice(4); c.save(); c.translate(k === 'cow' ? -4 : -2, k === 'cow' ? 14 : 10); const s = k === 'cow' ? 0.75 : 1; c.scale(s, s); animal(c, k, 0, 0, { face: 1, t: 0 }); c.restore(); }
    else if (id === 'frog') { c.save(); c.translate(0, 18); frog(c, 0, 0, {}); c.restore(); }
    else if (id === 'arin') { duckHead(c, 0, 2, { acc: 'bow' }); }
    else if (id === 'harin') { pigHead(c, 0, 2, { acc: 'ribbon' }); }
  }

  return { ell, circ, rr, paint, hash, shadow, star, heart, leaf,
    duck, duckHead, pigHead, animal, frog,
    grassTile, grassDecor, pathTile, pondDetails, soilTile, crop,
    bush, appleTree, lamp, mailbox, fence, coop, house, stall,
    floorIn, wallIn, windowIn, clockIn, pictureIn, rug, bed, wardrobe, radio, counter, stove, fridge, table, toilet, toiletFront, sinkBath, bathtub, sofa, plant,
    drawIcon, iconURL, skyCol };
})();
