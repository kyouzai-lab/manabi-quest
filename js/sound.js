// 効果音（ピコピコ音をその場で作る。音のファイルはない）
(function () {
  const MQ = window.MQ;
  let ctx = null;
  MQ.soundOn = true;
  try { MQ.soundOn = localStorage.getItem('manabiquest.sound') !== 'off'; } catch (e) {}
  MQ.setSound = function (on) {
    MQ.soundOn = on;
    try { localStorage.setItem('manabiquest.sound', on ? 'on' : 'off'); } catch (e) {}
  };
  function tone(freq, start, dur, type, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.07, ctx.currentTime + start);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(ctx.currentTime + start); o.stop(ctx.currentTime + start + dur + 0.02);
  }
  function noise(start, dur, vol) {
    const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = vol || 0.08;
    s.buffer = b; s.connect(g); g.connect(ctx.destination); s.start(ctx.currentTime + start);
  }
  const SEQ = {
    select: () => tone(880, 0, 0.06),
    ok: () => { tone(988, 0, 0.08); tone(1319, 0.08, 0.14); },
    ng: () => { tone(220, 0, 0.12, 'sawtooth'); tone(180, 0.12, 0.2, 'sawtooth'); },
    hit: () => { noise(0, 0.15, 0.12); tone(160, 0, 0.12); },
    hurt: () => { noise(0, 0.22, 0.1); tone(110, 0, 0.2, 'sawtooth'); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.16)),
    lvup: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.07, 0.12, 'triangle', 0.1)),
    lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.22, 'triangle', 0.1)),
    gacha: () => { for (let i = 0; i < 8; i++) tone(400 + i * 60, i * 0.08, 0.05); },
    n: () => [659, 784].forEach((f, i) => tone(f, i * 0.1, 0.16)),
    r: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, i * 0.08, 0.18, 'triangle', 0.1)),
    s: () => { [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => tone(f, i * 0.07, 0.2, 'triangle', 0.1)); noise(0.5, 0.4, 0.05); },
    waza: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, i * 0.05, 0.1, 'triangle', 0.09)),
    heal: () => [523, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.2, 'sine', 0.12))
  };
  MQ.sfx = function (name) {
    if (!MQ.soundOn) return;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      SEQ[name] && SEQ[name]();
    } catch (e) {}
  };
})();
