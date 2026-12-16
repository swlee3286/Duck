'use strict';
// 아린이의 오리 마을 — 소리 (Web Audio로 직접 만든 효과음과 배경 음악)

const Snd = (() => {
  let ctx = null, master = null, musicGain = null, musicTimer = null, step = 0;
  const st = { on: true, music: false };

  function init() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
        musicGain = ctx.createGain(); musicGain.gain.value = 0.0; musicGain.connect(master);
      } catch (e) { ctx = null; return; }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function ok() { return ctx && st.on; }

  function tone(freq, dur, { type = 'sine', vol = 0.18, to = null, delay = 0, out = null } = {}) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(out || master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, { vol = 0.15, f = 1200, q = 1, type = 'bandpass', delay = 0, to = null } = {}) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q;
    if (to) fl.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(fl); fl.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }
  function quackOne(delay, pitch) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(520 * pitch, t0); o.frequency.exponentialRampToValueAtTime(330 * pitch, t0 + 0.16);
    f.type = 'bandpass'; f.frequency.setValueAtTime(1300, t0); f.Q.value = 2.2;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.32, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);
    o.connect(f); f.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.25);
  }

  // 꿀꿀: 코맹맹이 소리 (톱니파를 낮은 대역으로 걸러요)
  function oink(delay, pitch) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(150 * pitch, t0); o.frequency.linearRampToValueAtTime(210 * pitch, t0 + 0.05); o.frequency.exponentialRampToValueAtTime(120 * pitch, t0 + 0.14);
    f.type = 'bandpass'; f.frequency.setValueAtTime(700, t0); f.Q.value = 3.5;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15);
    o.connect(f); f.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.2);
  }

  const fx = {
    quack() { if (!ok()) return; quackOne(0, 1 + Math.random() * 0.08); },
    pop() { if (!ok()) return; tone(420, 0.09, { type: 'triangle', to: 820, vol: 0.16 }); },
    plant() { if (!ok()) return; noise(0.12, { f: 500, vol: 0.12 }); tone(300, 0.1, { type: 'triangle', to: 500, vol: 0.08, delay: 0.05 }); },
    water() { if (!ok()) return; noise(0.45, { f: 2400, q: 0.8, vol: 0.09, to: 1400 }); },
    harvest() { if (!ok()) return; tone(660, 0.1, { type: 'triangle', vol: 0.14 }); tone(990, 0.14, { type: 'triangle', vol: 0.12, delay: 0.08 }); },
    coin() { if (!ok()) return; tone(988, 0.08, { type: 'square', vol: 0.06 }); tone(1319, 0.2, { type: 'square', vol: 0.06, delay: 0.07 }); },
    nope() { if (!ok()) return; tone(220, 0.15, { type: 'triangle', vol: 0.12, to: 180 }); },
    splash() { if (!ok()) return; noise(0.35, { f: 900, q: 0.7, vol: 0.18, to: 400 }); },
    flush() { if (!ok()) return; noise(1.2, { f: 600, q: 0.6, vol: 0.16, to: 2200 }); noise(0.8, { f: 2000, q: 0.5, vol: 0.06, delay: 0.5, to: 300 }); },
    sizzle() { if (!ok()) return; noise(1.4, { f: 5000, q: 0.6, vol: 0.06, type: 'highpass' }); },
    chime() { if (!ok()) return; [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, { type: 'sine', vol: 0.12, delay: i * 0.09 })); },
    door() { if (!ok()) return; tone(180, 0.08, { type: 'square', vol: 0.05 }); tone(140, 0.1, { type: 'square', vol: 0.05, delay: 0.07 }); },
    munch() { if (!ok()) return; for (let i = 0; i < 3; i++) noise(0.07, { f: 1500, vol: 0.1, delay: i * 0.16 }); },
    bubble() { if (!ok()) return; for (let i = 0; i < 4; i++) tone(500 + Math.random() * 500, 0.08, { type: 'sine', vol: 0.07, to: 1200, delay: i * 0.12 }); },
    heart() { if (!ok()) return; tone(784, 0.12, { type: 'sine', vol: 0.12 }); tone(1047, 0.2, { type: 'sine', vol: 0.1, delay: 0.1 }); },
    shake() { if (!ok()) return; noise(0.5, { f: 3000, q: 0.5, vol: 0.08 }); },
    chicken() { if (!ok()) return; tone(900, 0.07, { type: 'square', vol: 0.05, to: 1200 }); tone(1100, 0.09, { type: 'square', vol: 0.05, to: 800, delay: 0.1 }); },
    cow() { if (!ok()) return; tone(170, 0.7, { type: 'sawtooth', vol: 0.08, to: 120 }); },
    sheep() { if (!ok()) return; for (let i = 0; i < 5; i++) tone(420 + (i % 2) * 30, 0.08, { type: 'sawtooth', vol: 0.04, delay: i * 0.07 }); },
    pig() { if (!ok()) return; oink(0, 1); oink(0.17, 1.08); },
    oink() { if (!ok()) return; oink(0, 1.25 + Math.random() * 0.08); oink(0.15, 1.35); },
    snore() { if (!ok()) return; noise(0.9, { f: 300, q: 1.5, vol: 0.06 }); },
  };

  // 배경 음악: 느긋한 오음계 멜로디
  const MEL = [72, 0, 74, 76, 79, 0, 76, 74, 72, 0, 69, 72, 74, 0, 0, 0, 76, 0, 79, 81, 79, 0, 76, 74, 72, 74, 76, 0, 72, 0, 0, 0];
  const BASS = [48, 55, 52, 55, 45, 52, 50, 55];
  const mf = n => 440 * Math.pow(2, (n - 69) / 12);
  function musicTick() {
    if (!ctx || !st.music || !st.on) return;
    const n = MEL[step % MEL.length];
    if (n) tone(mf(n), 0.42, { type: 'triangle', vol: 0.09, out: musicGain });
    if (step % 4 === 0) tone(mf(BASS[(step / 4) % BASS.length]), 0.8, { type: 'sine', vol: 0.11, out: musicGain });
    step++;
  }
  function setMusic(onOff) {
    st.music = onOff;
    if (!ctx && !onOff) return;
    if (!ctx) init();
    if (!ctx) return;
    musicGain.gain.setTargetAtTime(onOff && st.on ? 0.9 : 0, ctx.currentTime, 0.2);
    if (onOff && !musicTimer) musicTimer = setInterval(musicTick, 260);
    if (!onOff && musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }
  function setOn(v) {
    st.on = v;
    if (ctx && musicGain) musicGain.gain.setTargetAtTime(v && st.music ? 0.9 : 0, ctx.currentTime, 0.2);
  }
  return Object.assign(fx, { init, setMusic, setOn, st });
})();
