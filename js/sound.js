// 効果音（ピコピコ音をその場で作る。音のファイルはない）
(function () {
  const MQ = window.MQ;
  let ctx = null;
  MQ.soundOn = true;
  try { MQ.soundOn = localStorage.getItem('manabiquest.sound') !== 'off'; } catch (e) {}
  MQ.setSound = function (on) {
    MQ.soundOn = on;
    try { localStorage.setItem('manabiquest.sound', on ? 'on' : 'off'); } catch (e) {}
    MQ.bgmRefresh && MQ.bgmRefresh();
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

  // ---------- BGM（2026-11-28 子どものアップデート案。曲はすべてオリジナル） ----------
  // 1文字ずつ 8分音符。「-」はのばす、「.」は休み。| は小節の区切り（読みやすさのため）
  const TR = {
    map: { bpm: 116, lead:
      'E5 - G5 E5 C5 - D5 E5 | F5 - A5 F5 D5 - E5 F5 | G5 - E5 C5 D5 - B4 G4 | C5 - - - . . G4 - |' +
      'E5 - G5 E5 C5 - D5 E5 | F5 - A5 F5 D5 - C6 B5 | A5 - G5 F5 E5 - D5 B4 | C5 - - - . . . . |',
      bass: 'C3 . G2 . C3 . G2 . | F2 . C3 . F2 . C3 . | G2 . D3 . G2 . B2 . | C3 . G2 . C3 . . . |' +
            'C3 . G2 . C3 . G2 . | F2 . C3 . D3 . A2 . | F2 . C3 . G2 . G2 . | C3 . G2 . C3 . . . |' },
    battle: { bpm: 150, lead:
      'A4 C5 E5 C5 A4 C5 E5 G5 | F5 E5 D5 E5 C5 - A4 - | G4 B4 D5 B4 G4 B4 D5 F5 | E5 D5 C5 B4 A4 - E4 - |' +
      'A4 C5 E5 A5 G5 E5 C5 E5 | F5 A5 G5 F5 E5 - C5 - | D5 F5 E5 D5 C5 B4 A4 G4 | A4 - - - E4 - A4 - |',
      bass: 'A2 A2 A3 A2 A2 A2 A3 A2 | F2 F2 F3 F2 F2 F2 F3 F2 | G2 G2 G3 G2 G2 G2 G3 G2 | E2 E2 E3 E2 E2 E2 E3 E2 |' +
            'A2 A2 A3 A2 A2 A2 A3 A2 | F2 F2 F3 F2 F2 F2 F3 F2 | D2 D2 D3 D2 G2 G2 G3 G2 | A2 A2 A3 A2 A2 . A2 . |' },
    boss: { bpm: 168, lead:
      'D5 . D5 F5 . E5 D5 C5 | A4 . A4 C5 . D5 E5 . | F5 . F5 A5 . G5 F5 E5 | D5 E5 F5 G5 A5 - - - |' +
      'G5 . G5 A#5 . A5 G5 F5 | E5 . C5 . E5 F5 G5 . | A5 G5 F5 E5 D5 C5 A#4 A4 | D5 - - - D4 - - - |',
      bass: 'D2 D3 D2 D3 D2 D3 D2 D3 | A1 A2 A1 A2 A1 A2 A1 A2 | F2 F3 F2 F3 F2 F3 F2 F3 | A1 A2 A1 A2 C2 C3 C#2 C#3 |' +
            'G2 G3 G2 G3 G2 G3 G2 G3 | C2 C3 C2 C3 C2 C3 C2 C3 | A#1 A#2 A#1 A#2 A1 A2 A1 A2 | D2 D3 D2 D3 D2 . D2 . |' },
    gacha: { bpm: 132, lead:
      'G5 E5 C5 E5 G5 C6 G5 E5 | F5 D5 B4 D5 F5 A5 G5 - | E5 C5 A4 C5 E5 A5 G5 E5 | D5 E5 F5 D5 G5 - . . |',
      bass: 'C3 . E3 . G3 . E3 . | G2 . B2 . D3 . B2 . | A2 . C3 . E3 . C3 . | G2 . G2 . G2 . . . |' },
    ending: { bpm: 96, lead:
      'C5 - E5 - G5 - - E5 | F5 - A5 - C6 - - - | B5 - A5 - G5 - E5 - | F5 - - D5 G5 - - - |' +
      'C5 - E5 - G5 - - C6 | A5 - G5 - F5 - E5 - | D5 - E5 F5 G5 - B4 - | C5 - - - - - . . |',
      bass: 'C3 - G2 - C3 - G2 - | F2 - C3 - F2 - C3 - | G2 - D3 - G2 - D3 - | G2 - B2 - G2 - . . |' +
            'C3 - G2 - C3 - G2 - | F2 - C3 - F2 - A2 - | G2 - D3 - G2 - G2 - | C3 - G2 - C3 - . . |' }
  };
  const NOTE = { C: -9, 'C#': -8, D: -7, 'D#': -6, E: -5, F: -4, 'F#': -3, G: -2, 'G#': -1, A: 0, 'A#': 1, B: 2 };
  const freq = n => { const m = n.match(/^([A-G]#?)(\d)$/); return 440 * Math.pow(2, (NOTE[m[1]] + (m[2] - 4) * 12) / 12); };
  const parse = str => str.replace(/\|/g, ' ').trim().split(/\s+/);
  MQ.bgmOn = true;
  try { MQ.bgmOn = localStorage.getItem('manabiquest.bgm') !== 'off'; } catch (e) {}
  let want = null, cur = null, timer = null, step = 0, nextT = 0, master = null;
  function ensure() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; } }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  function play(name) {
    stopNow();
    const T = TR[name]; if (!T || !MQ.bgmOn || !MQ.soundOn || !ensure()) return;
    cur = name; step = 0; nextT = ctx.currentTime + 0.08;
    master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
    const lead = parse(T.lead), bass = parse(T.bass), dur = 60 / T.bpm / 2, len = Math.max(lead.length, bass.length);
    const voice = (seq, i, t, type, vol, oct) => {
      const n = seq[i % seq.length]; if (n === '.' || n === '-') return;
      let k = 1; while (seq[(i + k) % seq.length] === '-' && k < 8) k++;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq(n) * (oct || 1);
      const len2 = dur * k * 0.92;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.setValueAtTime(vol, t + Math.max(0.02, len2 - 0.05)); g.gain.linearRampToValueAtTime(0.0001, t + len2);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + len2 + 0.02);
    };
    timer = setInterval(() => {
      while (nextT < ctx.currentTime + 0.15) {
        voice(lead, step, nextT, 'square', 0.028);
        voice(bass, step, nextT, 'triangle', 0.075);
        if (cur === 'battle' || cur === 'boss') { if (step % 2 === 0) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = step % 4 ? 2400 : 120; g.gain.setValueAtTime(step % 4 ? 0.006 : 0.03, nextT); g.gain.exponentialRampToValueAtTime(0.0001, nextT + 0.05); o.connect(g); g.connect(master); o.start(nextT); o.stop(nextT + 0.06); } }
        nextT += dur; step = (step + 1) % len;
      }
    }, 30);
  }
  function stopNow() {
    if (timer) clearInterval(timer); timer = null;
    if (master) { try { master.gain.setValueAtTime(0.0001, ctx.currentTime); master.disconnect(); } catch (e) {} master = null; }
    cur = null;
  }
  // 曲を かえる（同じ曲なら そのまま）
  MQ.bgm = function (name) {
    want = name;
    if (cur === name && timer) return;
    if (!ctx) return;              // まだ一度も画面を さわっていない → さわったら流す
    play(name);
  };
  MQ.setBgm = function (on) {
    MQ.bgmOn = on;
    try { localStorage.setItem('manabiquest.bgm', on ? 'on' : 'off'); } catch (e) {}
    if (on) { if (ensure() && want) play(want); } else stopNow();
  };
  MQ.bgmRefresh = function () { if (MQ.soundOn && MQ.bgmOn && want) { if (ensure()) play(want); } else stopNow(); };
  // iPad は さわるまで音が出せないので、さいしょに さわったときに はじめる
  addEventListener('pointerdown', function first() {
    removeEventListener('pointerdown', first);
    if (ensure() && want && !timer) play(want);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopNow(); else if (want && ctx) MQ.bgmRefresh(); });
})();
