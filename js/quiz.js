// 問題を出す（作った問題＋算数の計算はその場で作る）
(function () {
  const MQ = window.MQ;
  MQ.QB = MQ.QB || {};

  // データ：1行＝「学年|難しさ(1-3)|問題|正解|まちがい|まちがい|まちがい」
  MQ.addQ = function (subj, text) {
    const B = MQ.QB[subj] = MQ.QB[subj] || {};
    text.split('\n').forEach(line => {
      line = line.trim(); if (!line || line.startsWith('#')) return;
      const f = line.split('|');
      if (f.length < 7) { console.warn('問題の形がちがう', subj, line); return; }
      const key = f[0] + '-' + (f[1] - 1);
      (B[key] = B[key] || []).push({ q: f[2].replace(/\\n/g, '\n'), a: f[3], w: f.slice(4, 7) });
    });
  };

  const R = () => Math.random();
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const pick = arr => arr[Math.floor(R() * arr.length)];
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const lcm = (a, b) => a / gcd(a, b) * b;
  MQ.shuffle = function (a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // 数の答えに、ありがちなまちがいを3つそえる
  function numQ(q, ans, cands, unit) {
    unit = unit || '';
    const fmt = v => String(Math.round(v * 1000) / 1000) + unit;
    const set = new Set([fmt(ans)]), w = [];
    const pool = (cands || []).concat([ans + 1, ans - 1, ans + 10, ans - 10, ans + 2, ans * 2, ans + 100]);
    for (const c of pool) {
      if (w.length >= 3) break;
      if (c < 0 || !isFinite(c)) continue;
      const s = fmt(c); if (set.has(s)) continue; set.add(s); w.push(s);
    }
    return { q, a: fmt(ans), w };
  }
  const fr = (n, d) => { const g = gcd(n, d); n /= g; d /= g; return d === 1 ? String(n) : n + '/' + d; };
  function fracQ(q, n, d, wrongs) {
    const a = fr(n, d), set = new Set([a]), w = [];
    for (const [x, y] of wrongs.concat([[n + 1, d], [n, d + 1], [n + d, d], [Math.max(1, n - 1), d]])) {
      if (w.length >= 3) break; if (y <= 0 || x <= 0) continue;
      const s = fr(x, y); if (set.has(s)) continue; set.add(s); w.push(s);
    }
    return { q, a, w };
  }

  // 学年・難しさごとの計算問題
  const GEN = {
    '3-0': [
      () => { const a = ri(15, 68), b = ri(15, 31); return numQ(`${a} ＋ ${b} ＝ ？`, a + b, [a + b - 10, a + b + 10, a + b + 1]); },
      () => { const a = ri(40, 95), b = ri(12, 38); return numQ(`${a} − ${b} ＝ ？`, a - b, [a - b + 10, a - b - 10, a + b]); },
      () => { const a = ri(3, 9), b = ri(3, 9); return numQ(`${a} × ${b} ＝ ？`, a * b, [a * b + a, a * b - b, a + b]); },
      () => { const a = ri(2, 9), b = ri(2, 9); return numQ(`${a * b} ÷ ${a} ＝ ？`, b, [b + 1, b - 1, a]); }
    ],
    '3-1': [
      () => { const a = ri(156, 488), b = ri(167, 455); return numQ(`${a} ＋ ${b} ＝ ？`, a + b, [a + b - 100, a + b - 10, a + b + 10]); },
      () => { const a = ri(402, 905), b = ri(158, 389); return numQ(`${a} − ${b} ＝ ？`, a - b, [a - b + 100, a - b + 10, a - b - 10]); },
      () => { const a = ri(12, 48), b = ri(3, 8); return numQ(`${a} × ${b} ＝ ？`, a * b, [a * b - b * 10 + b, a * b + b, a * b - 10]); },
      () => { const b = ri(3, 9), q = ri(3, 9), r = ri(1, b - 1), a = b * q + r;
        const s = (x, y) => `${x} あまり ${y}`;
        return { q: `${a} ÷ ${b} ＝ ？`, a: s(q, r), w: [s(q + 1, r), s(q, r + 1 < b ? r + 1 : r - 1 || 1), s(q - 1, r + b)].filter((v, i, ar) => v !== s(q, r) && ar.indexOf(v) === i).concat([s(q + 1, Math.max(0, r - 1))]).slice(0, 3) }; }
    ],
    '3-2': [
      () => { const a = ri(112, 389), b = ri(3, 9); return numQ(`${a} × ${b} ＝ ？`, a * b, [a * b + b * 10, a * b - b, a * b + 100]); },
      () => { const a = ri(13, 39), b = ri(12, 29); return numQ(`${a} × ${b} ＝ ？`, a * b, [a * (b % 10) + a * Math.floor(b / 10), a * b + a, a * b - 10]); },
      () => { const p = ri(3, 9) * 10 + pick([0, 5]), n = ri(3, 8); return numQ(`1こ ${p}円の ガムを ${n}こ 買って、1000円 はらいました。おつりは 何円？`, 1000 - p * n, [p * n, 1000 - p * n - 100, 1000 - p * (n - 1)], '円'); },
      () => { const h = ri(8, 11), m = pick([25, 35, 40, 45, 50]), d = pick([25, 30, 35, 45]);
        const t = h * 60 + m + d, f = x => `${Math.floor(x / 60)}時${x % 60 ? (x % 60) + '分' : ''}`;
        const w = [f(t - 60), f(t + 10), f(t - 10)];
        return { q: `${h}時${m}分の ${d}分後は 何時何分？`, a: f(t), w }; }
    ],
    '4-0': [
      () => { const b = ri(2, 9), q = ri(11, 32); return numQ(`${b * q} ÷ ${b} ＝ ？`, q, [q + 1, q - 1, q + 10]); },
      () => { const a = ri(11, 49) / 10, b = ri(11, 39) / 10; return numQ(`${a} ＋ ${b} ＝ ？`, Math.round((a + b) * 10) / 10, [Math.round((a + b) * 10) / 100, Math.round((a + b + 1) * 10) / 10, Math.round((a + b - 0.1) * 10) / 10]); },
      () => { const a = ri(3, 9) * 100, b = ri(2, 9) * 10; return numQ(`${a} ＋ ${b} × 2 ＝ ？`, a + b * 2, [(a + b) * 2, a + b, a + b * 2 + 10]); }
    ],
    '4-1': [
      () => { const b = ri(3, 9), q = ri(102, 189); return numQ(`${b * q} ÷ ${b} ＝ ？`, q, [q + 10, q - 1, q + 100]); },
      () => { const b = ri(12, 25), q = ri(3, 9); return numQ(`${b * q} ÷ ${b} ＝ ？`, q, [q + 1, q - 1, q * 10]); },
      () => { const a = ri(31, 89) / 10, b = ri(11, 29) / 10; return numQ(`${a} − ${b} ＝ ？`, Math.round((a - b) * 10) / 10, [Math.round((a - b + 1) * 10) / 10, Math.round((a - b - 0.1) * 10) / 10, Math.round((a + b) * 10) / 10]); },
      () => { const n = ri(12, 98) * 100 + ri(1, 99), r = Math.round(n / 1000) * 1000; return numQ(`${n} を 四捨五入して、千の位までの がい数に すると？`, r, [r === Math.floor(n / 1000) * 1000 ? r + 1000 : r - 1000, Math.round(n / 100) * 100, r + 100]); }
    ],
    '4-2': [
      () => { const b = ri(13, 29), q = ri(11, 35), r = ri(1, b - 1), a = b * q + r;
        const s = (x, y) => `${x} あまり ${y}`;
        return { q: `${a} ÷ ${b} ＝ ？`, a: s(q, r), w: [s(q + 1, r), s(q - 1, r + b), s(q, r + 1 >= b ? r - 1 : r + 1)] }; },
      () => { const a = ri(12, 48) / 10, b = ri(3, 8); return numQ(`${a} × ${b} ＝ ？`, Math.round(a * b * 10) / 10, [Math.round(a * b * 100) / 10, Math.round(a * b) / 10, Math.round((a * b + 1) * 10) / 10]); },
      () => { const w = ri(6, 15), h = ri(4, 12); return numQ(`たて ${h}cm、横 ${w}cm の 長方形の 面積は？`, w * h, [(w + h) * 2, w + h, w * h + 10], 'cm²'); },
      () => { const a = ri(2, 9) * 4, b = 4, c = ri(2, 5), d = ri(10, 40); return numQ(`${d} ＋ ${a} ÷ ${b} × ${c} ＝ ？`, d + a / b * c, [(d + a) / b * c, d + a / (b * c), d + a / b + c]); }
    ],
    '5-0': [
      () => { const a = ri(12, 89) / 10, b = ri(3, 9); return numQ(`${a} × ${b} ＝ ？`, Math.round(a * b * 10) / 10, [Math.round(a * b * 100) / 10, Math.round(a * b) / 10, Math.round((a * b - 1) * 10) / 10]); },
      () => { const a = pick([4, 6, 8, 9, 10, 12]), b = pick([3, 4, 6, 8, 9, 15]); if (a === b) return GEN['5-0'][1](); return numQ(`${a} と ${b} の 最小公倍数は？`, lcm(a, b), [a * b === lcm(a, b) ? lcm(a, b) * 2 : a * b, gcd(a, b), lcm(a, b) + a]); },
      () => { const n = pick([1, 3, 7, 9]); return fracQ(`0.${n} を 分数で あらわすと？`, n, 10, [[1, n], [n, 100], [10, n]]); }
    ],
    '5-1': [
      () => { const a = ri(12, 49) / 10, b = ri(2, 9) / 10; return numQ(`${a} × ${b} ＝ ？`, Math.round(a * b * 100) / 100, [Math.round(a * b * 1000) / 100, Math.round(a * b * 10) / 100, Math.round((a * b + 0.1) * 100) / 100]); },
      () => { const b = ri(2, 9) / 10, q = ri(2, 9); const a = Math.round(b * q * 10) / 10; return numQ(`${a} ÷ ${b} ＝ ？`, q, [q / 10, q * 10, q + 1]); },
      () => { const d1 = pick([2, 3, 4, 5]), d2 = pick([3, 4, 5, 6].filter(x => x !== d1)), n1 = 1, n2 = ri(1, d2 - 1);
        return fracQ(`${n1}/${d1} ＋ ${n2}/${d2} ＝ ？`, n1 * d2 + n2 * d1, d1 * d2, [[n1 + n2, d1 + d2], [n1 + n2, d1 * d2], [n1 * d2 + n2 * d1 + 1, d1 * d2]]); },
      () => { const xs = [ri(60, 95), ri(60, 95), ri(60, 95)]; const s = xs[0] + xs[1] + xs[2]; const ad = 3 - (s % 3); xs[2] += ad % 3; const t = xs.reduce((p, c) => p + c, 0); return numQ(`${xs.join('点、')}点の 平均は 何点？`, t / 3, [t, t / 3 + 1, t / 3 - 2], '点'); },
      () => { const b = ri(4, 14), h = ri(3, 12); const ans = b * h / 2; return numQ(`底辺 ${b}cm、高さ ${h}cm の 三角形の 面積は？`, ans, [b * h, ans + b, b + h], 'cm²'); }
    ],
    '5-2': [
      () => { const n = pick([200, 300, 400, 500, 800]), p = pick([10, 20, 25, 30, 40, 60]); return numQ(`${n}人の ${p}% は 何人？`, n * p / 100, [n * p / 10, n - n * p / 100, p], '人'); },
      () => { const a = ri(3, 9), b = ri(3, 9), c = ri(2, 8); return numQ(`たて ${a}cm、横 ${b}cm、高さ ${c}cm の 直方体の 体積は？`, a * b * c, [a * b + c, (a + b + c) * 4, a * b * c + a * b], 'cm³'); },
      () => { const x = ri(35, 80), y = ri(30, 75); return numQ(`三角形の 2つの角が ${x}°と ${y}°の とき、のこりの角は 何度？`, 180 - x - y, [360 - x - y, 180 - x, 90 - Math.min(x, y) > 0 ? 180 - x - y + 10 : 170 - x - y], '°'); },
      () => { const g = pick([4, 6, 8, 9, 12]), a = g * pick([2, 3, 5]), b = g * pick([3, 4, 7]); if (gcd(a, b) !== g) return GEN['5-2'][3](); return numQ(`${a} と ${b} の 最大公約数は？`, g, [g / 2, g * 2, lcm(a, b)]); }
    ],
    '6-0': [
      () => { const d = pick([3, 5, 7, 9]), n = ri(1, d - 1), m = ri(2, 4); return fracQ(`${n}/${d} × ${m} ＝ ？`, n * m, d, [[n, d * m], [n + m, d], [n * m, d * m]]); },
      () => { const g = ri(2, 6), a = ri(1, 4), b = ri(a + 1, 7); if (gcd(a, b) !== 1) return GEN['6-0'][1](); const s = (x, y) => `${x}:${y}`; return { q: `${a * g}:${b * g} を いちばん かんたんな 比に すると？`, a: s(a, b), w: [s(b, a), s(a * 2, b * 2 === b * g ? b * 3 : b * 2), s(a + 1, b + 1)] }; },
      () => { const d = pick([2, 3, 4, 5]), n = ri(1, d - 1), m = ri(2, 5); return fracQ(`${n}/${d} ÷ ${m} ＝ ？`, n, d * m, [[n * m, d], [n, d + m], [n * m, d * m]]); }
    ],
    '6-1': [
      () => { const a = ri(1, 4), b = pick([3, 5, 7]), c = ri(1, 4), d = pick([2, 3, 4, 5]); return fracQ(`${a}/${b} × ${c}/${d} ＝ ？`, a * c, b * d, [[a * d, b * c], [a + c, b + d], [a * c, b + d]]); },
      () => { const a = ri(1, 4), b = pick([3, 5, 7]), c = ri(1, 4), d = pick([2, 3, 5]); return fracQ(`${a}/${b} ÷ ${c}/${d} ＝ ？`, a * d, b * c, [[a * c, b * d], [b * c, a * d], [a + d, b + c]]); },
      () => { const r = pick([2, 3, 4, 5, 10]); return numQ(`半径 ${r}cm の 円の 面積は？（円周率は 3.14）`, Math.round(r * r * 314) / 100, [Math.round(r * 2 * 314) / 100, Math.round(r * 314) / 100, Math.round(r * r * 2 * 314) / 100], 'cm²'); },
      () => { const a = ri(2, 9), b = ri(2, 9); if (a === b) return GEN['6-1'][3](); return fracQ(`${a}:${b} の 比の値は？`, a, b, [[b, a], [a + b, b], [a, a + b]]); }
    ],
    '6-2': [
      () => { const v = pick([40, 45, 50, 60, 80]), t = pick([2, 3, 4]) ; return numQ(`時速 ${v}km で ${t}時間 走ると、道のりは 何km？`, v * t, [v + t, v / t, v * t + v], 'km'); },
      () => { const d = pick([120, 150, 180, 240]), t = pick([2, 3, 4, 6]); if (d % t) return GEN['6-2'][1](); return numQ(`${d}km を ${t}時間で 走る 車の 時速は？`, d / t, [d * t, d / t + 10, d - t], 'km'); },
      () => { const a = ri(2, 8), x = ri(3, 9); return numQ(`y が x に 比例し、x=1 のとき y=${a} です。x=${x} のとき y は？`, a * x, [a + x, a * x + a, x], ''); },
      () => { const d = pick([4, 6, 8, 10, 20]); return numQ(`直径 ${d}cm の 円の 面積は？（円周率は 3.14）`, Math.round((d / 2) ** 2 * 314) / 100, [Math.round(d * d * 314) / 100, Math.round(d * 314) / 100, Math.round(d / 2 * 314) / 100], 'cm²'); },
      () => { const a = ri(2, 6), x = pick([12, 18, 24, 36]); return numQ(`y が x に 反比例し、x=${a} のとき y=${x} です。x=${a * 2} のとき y は？`, x / 2, [x * 2, x - a, x], ''); }
    ]
  };
  MQ.genSansu = function (grade, level) {
    const list = GEN[grade + '-' + level];
    for (let t = 0; t < 10; t++) {
      const q = pick(list)();
      if (q && q.w && q.w.length === 3 && !q.w.includes(q.a)) return q;
    }
    return { q: '1 ＋ 1 ＝ ？', a: '2', w: ['1', '3', '11'] };
  };

  // 出す問題を1つ決める
  MQ.nextQuestion = function (p, subj, level) {
    const g = p.grade;
    let pool = null, key = g + '-' + level;
    if (subj === 'sansu' && (!MQ.QB.sansu || !MQ.QB.sansu[key] || R() < 0.6)) {
      return finish(MQ.genSansu(g, level), subj, level);
    }
    pool = MQ.QB[subj] && MQ.QB[subj][key];
    if (!pool || !pool.length) {
      if (subj === 'sansu') return finish(MQ.genSansu(g, level), subj, level);
      for (const k of [g + '-' + (level ? level - 1 : 1), g + '-0']) if (MQ.QB[subj] && MQ.QB[subj][k]) { key = k; pool = MQ.QB[subj][k]; break; }
      if (!pool) return finish({ q: '（問題がまだありません）答えは「ア」', a: 'ア', w: ['イ', 'ウ', 'エ'] }, subj, level);
    }
    // 出し切るまで同じ問題は出さない
    const dk = subj + ':' + key;
    let deck = p.decks[dk];
    if (!deck || !deck.length || deck.some(i => i >= pool.length)) deck = p.decks[dk] = MQ.shuffle(pool.map((_, i) => i));
    const q = pool[deck.pop()];
    return finish(q, subj, level);
  };
  function finish(q, subj, level) {
    const choices = MQ.shuffle([{ t: q.a, ok: true }].concat(q.w.map(t => ({ t, ok: false }))));
    return { text: q.q, choices, subj, level };
  }
})();
