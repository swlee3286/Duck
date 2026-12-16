'use strict';
// 온라인 연결 — 다른 기기에 있는 친구와 같은 마을에서 놀아요.
// claude.ai 안에서는 claude의 room(지금 이 페이지를 함께 보고 있는 사람들)으로,
// 그 밖(GitHub Pages 같은 곳)에서는 PeerJS(WebRTC)로 두 기기를 이어요.
// 주고받는 것은 '지금 내 상태' 한 덩어리예요. 마지막 것만 중요하고, 한 번에 4KB를 넘지 않아요.
const Net = (() => {
  const MAX = 3900;                // 한 번에 보내는 상태의 최대 크기 (바이트)
  const PEER_LIB = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js'];
  const enc = new TextEncoder();
  const size = str => enc.encode(str).length;
  const bytes = o => size(JSON.stringify(o));
  const st = { phase: 'off', role: '', code: '', err: '' };
  const cbs = { msg: null, leave: null, status: null };
  let tr = null, gen = 0;

  const inArtifact = () => !!(window.claude && typeof window.claude.use === 'function');
  const kind = () => (inArtifact() ? 'room' : 'peer');
  const newCode = () => String(Math.floor(100000 + Math.random() * 900000));
  function set(patch) { Object.assign(st, patch); if (cbs.status) cbs.status(st); }

  // ---------- claude.ai: room ----------
  // 방의 약속: 키는 영어 낱말, 글은 한 줄에 1KB까지, 보이지 않는 글자와 줄바꿈 같은 제어 문자는 안 돼요.
  // 하나라도 어기면 한 덩어리 전체가 거절되니까, 보내기 전에 다듬어요.
  const KEY = /^[A-Za-z_][A-Za-z0-9_-]*$/;
  const BAD_CH = /[\u0000-\u001F\u007F-\u009F\u00AD\u200B\u200E\u200F\u2028-\u202E\u2060-\u2064\u2066-\u2069\uFEFF\uFFF9-\uFFFB\uE000-\uF8FF]/g;
  function cleanStr(s) {
    s = s.replace(/[\n\r\t]+/g, ' ').replace(BAD_CH, '');
    if (size(s) <= 1000) return s;
    let out = '', n = 0;
    for (const ch of s) { n += size(ch); if (n > 1000) break; out += ch; }
    return out;
  }
  function clean(v, depth) {
    if (typeof v === 'string') return cleanStr(v);
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (typeof v === 'boolean' || v === null) return v;
    if (depth > 6 || typeof v !== 'object') return null;
    if (Array.isArray(v)) return v.map(x => (x === undefined ? null : clean(x, depth + 1)));
    const o = {};
    for (const k of Object.keys(v)) if (KEY.test(k) && !(k in Object.prototype) && v[k] !== undefined) o[k] = clean(v[k], depth + 1);
    return o;
  }
  // 방 코드마다 이름 붙은 방(join)에 들어가요. 이름 붙은 방을 못 쓰면 모두가 있는 방에서 코드로 골라요.
  async function viaRoom(code, cb) {
    const room = await window.claude.use('room');
    if (!room) throw Object.assign(new Error('no-room'), { type: 'no-room' });
    let named = null;
    try { named = await room.join('arin-' + code); } catch (e) { if (!e || e.code !== 'not_permitted') throw Object.assign(new Error('room'), { type: (e && e.code) || 'room' }); }
    const sc = named || room, lobby = !named;
    const last = new Map();
    const unPeers = sc.onPeers(ch => {
      for (const p of ch.joined.concat(ch.updated)) {
        if (p.sameTab) continue;
        const g = p.presence && p.presence.g;
        if (!g || typeof g !== 'object' || (lobby && g.code !== code)) continue;
        if (last.get(p.peer) === g) continue;
        last.set(p.peer, g);
        cb.msg(g, p.peer);
      }
      for (const p of ch.left) if (last.has(p.peer)) { last.delete(p.peer); cb.leave(p.peer); }
    }, e => cb.error((e && e.code) || 'upstream_error', true));
    let warned = false;
    return {
      send(o) {
        sc.presence({ g: clean(lobby ? Object.assign({ code }, o) : o, 1) }).catch(e => {
          // 거절된 덩어리는 버리고 다음 것을 보내요 (0.1초 뒤). 무엇이 문제였는지 한 번만 적어 둬요.
          if (!warned && e && e.code === 'invalid_argument') { warned = true; console.warn('room presence refused:', e.message); }
        });
      },
      close() {
        try { unPeers(); } catch (e) { /* 이미 끊겼어요 */ }
        if (named) named.leave().catch(() => {});
        else room.presence({ g: null }).catch(() => {});
      },
    };
  }

  // ---------- 그 밖: PeerJS ----------
  let libP = null;
  function loadPeer() {
    if (window.Peer) return Promise.resolve();
    if (libP) return libP;
    libP = new Promise((ok, no) => {
      const one = i => {
        if (i >= PEER_LIB.length) { libP = null; no(Object.assign(new Error('no-lib'), { type: 'no-lib' })); return; }
        const s = document.createElement('script');
        s.src = PEER_LIB[i]; s.async = true; s.crossOrigin = 'anonymous';
        s.onload = () => (window.Peer ? ok() : one(i + 1));
        s.onerror = () => { s.remove(); one(i + 1); };
        document.head.appendChild(s);
      };
      one(0);
    });
    return libP;
  }
  // 시험할 때는 주소 뒤에 ?peer=127.0.0.1:9000 처럼 다른 연결 서버를 쓸 수 있어요
  function peerOpts() {
    let q = '';
    try { q = new URLSearchParams(location.search).get('peer') || ''; } catch (e) { q = ''; }
    const m = /^([\w.-]+):(\d{2,5})$/.exec(q);
    return m ? { host: m[1], port: Number(m[2]), path: '/', secure: false, config: { iceServers: [] }, debug: 0 } : { debug: 0 };
  }
  async function viaPeer(role, code, cb) {
    await loadPeer();
    const id = 'arinduck-' + code;
    return new Promise((resolve, reject) => {
      let settled = false, conn = null;
      const peer = role === 'host' ? new window.Peer(id, peerOpts()) : new window.Peer(peerOpts());
      const t = {
        send(o) { if (conn && conn.open) { try { conn.send(o); } catch (e) { /* 보내지 못하면 다음에 다시 보내요 */ } } },
        close() { try { peer.destroy(); } catch (e) { /* 이미 닫혔어요 */ } },
      };
      const fail = type => { if (settled) { cb.error(type, false); return; } settled = true; t.close(); reject(Object.assign(new Error(type), { type })); };
      const wire = c => {
        c.last = performance.now();
        c.on('data', d => { c.last = performance.now(); if (d && typeof d === 'object') cb.msg(d, c.peer); });
        c.on('close', () => { if (conn === c) { conn = null; cb.leave(c.peer); } });
        c.on('error', () => {});
      };
      peer.on('open', () => {
        if (role === 'host') { settled = true; resolve(t); return; }
        const c = peer.connect(id, { reliable: true, serialization: 'json' });
        const timer = setTimeout(() => fail('timeout'), 20000);
        c.on('open', () => { clearTimeout(timer); conn = c; wire(c); if (!settled) { settled = true; resolve(t); } });
        c.on('error', () => {});
      });
      // 방장은 친구 한 명만 받아요. 두 번째 사람에게는 '꽉 찼어요'를 알리고 닫아요.
      // 먼저 온 친구가 4초 넘게 조용하면(창을 닫았거나 끊겼으면) 새 친구를 받아요.
      peer.on('connection', c => {
        if (role !== 'host') { c.close(); return; }
        c.on('open', () => {
          if (conn && conn.open && performance.now() - conn.last < 4000) { try { c.send({ full: 1 }); } catch (e) { /* 무시 */ } setTimeout(() => c.close(), 500); return; }
          const old = conn;
          conn = c; wire(c);
          if (old) { try { old.close(); } catch (e) { /* 이미 닫혔어요 */ } cb.leave(old.peer); }
        });
      });
      peer.on('error', e => fail((e && e.type) || 'error'));
      peer.on('disconnected', () => { if (settled) { try { peer.reconnect(); } catch (e) { /* 다음에 다시 */ } } });
    });
  }

  // ---------- 열고 닫기 ----------
  async function open(role, code) {
    close();
    const my = ++gen, k = kind();
    set({ phase: 'connecting', role, code, err: '' });
    const cb = {
      msg: (o, from) => { if (my === gen && cbs.msg) cbs.msg(o, from); },
      leave: from => { if (my === gen && cbs.leave) cbs.leave(from); },
      // fatal이면 연결이 끝난 거예요(방에서 나가졌어요). 아니면 잠깐 문제가 있었다고만 적어 둬요.
      error: (type, fatal) => { if (my === gen) set(fatal ? { phase: 'error', err: type } : { err: type }); },
    };
    try {
      let t = null;
      if (k === 'room') t = await viaRoom(code, cb);
      else {
        for (let i = 0; ; i++) {
          try { t = await viaPeer(role, code, cb); break; } catch (e) {
            // 이미 누가 쓰는 코드면 새 코드로 다시 만들어요
            if (role === 'host' && e.type === 'unavailable-id' && i < 4 && my === gen) { code = newCode(); set({ code }); continue; }
            throw e;
          }
        }
      }
      if (my !== gen) { t.close(); return; }
      tr = t;
      set({ phase: 'open', code });
    } catch (e) {
      if (my === gen) set({ phase: 'error', err: (e && e.type) || 'error' });
    }
  }
  function close() {
    gen++;
    if (tr) { try { tr.close(); } catch (e) { /* 이미 닫혔어요 */ } }
    tr = null;
    if (st.phase !== 'off') set({ phase: 'off', err: '' });
  }
  function send(o) { if (tr && st.phase === 'open') tr.send(o); }

  return {
    MAX, size, bytes, kind, newCode, open, close, send, st,
    on(name, f) { cbs[name] = f; },
  };
})();
