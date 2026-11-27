// ルールと数字（子どもの案をもとに。数字は遊んで調整する）
(function (root) {
  const MQ = root.MQ = root.MQ || {};

  const CFG = MQ.CFG = {
    start: { lv: 3, atk: 5, def: 5, coins: 5, bag: { heal: 1 } },
    hpPerLv: 10,              // 最大HP = Lv × 10
    lvUp: { atk: 1, def: 1 },  // レベルアップ1回で増える強さ
    expNeed: lv => lv * 3,     // 次のLvまでに要るけいけんち
    mult: [1, 2, 3],           // かんたん・ふつう・むずかしい
    wrongMult: 1.5,            // まちがえたときの敵の攻撃
    gachaCost: 10,
    gauge: [20, 35, 50],       // 正解でたまる技ゲージ（100で満タン）
    areaEnemies: 3
  };

  // ステージ（敵のレベルの範囲はスコープどおり）
  MQ.STAGES = [
    { key: 'nohara', name: '野原', lv: [1, 6] },
    { key: 'kazan', name: '火山', lv: [8, 15] },
    { key: 'shiro', name: '城', lv: [18, 26] },
    { key: 'hiroma', name: '城の広間', lv: [30, 40] },
    { key: 'machi', name: 'まち', lv: [45, 60] }
  ];

  // エリア a(0-4)・何体目 i(0-2) の敵のレベル。エリア5(a=4)はボス
  MQ.enemyLevel = function (s, a, i) {
    const [lo, hi] = MQ.STAGES[s].lv;
    if (a === 4) return hi;
    const span = hi - 1 - lo;                       // ボスの1つ下まで
    const t = (a * CFG.areaEnemies + i) / (4 * CFG.areaEnemies - 1);
    return Math.round(lo + span * t);
  };

  // 敵の強さ（レベルから決める）
  // 敵の強さ。ガチャでどんどん強くなる主人公に合わせて、レベルの2乗で強くなる
  MQ.power = lv => 5 + 0.2 * lv + 0.095 * lv * lv + 0.0006 * lv * lv * lv;   // そのレベルの敵に出会うころの主人公の攻撃力の見こみ
  MQ.enemyStats = function (lv, boss) {
    const A = MQ.power(lv);
    const hp = Math.round(A * 3 + 3);
    const atk = Math.round(A * 0.92 + 1);
    const def = Math.floor(A * 0.2);
    return boss
      ? { hp: Math.round(hp * 1.8), atk: Math.round(atk * 1.1), def: def + 1 }
      : { hp, atk, def };
  };

  const cb = (p, k) => { const c = p && p.costume && MQ.COSTUMES && MQ.COSTUMES.find(x => x.id === p.costume); return (c && c[k]) || 0; };
  MQ.atkOf = p => p.atk + cb(p, 'atk');
  MQ.defOf = p => p.def + cb(p, 'def');
  MQ.maxHp = p => p.lv * CFG.hpPerLv + cb(p, 'hp');

  // こちらの攻撃
  MQ.playerDamage = function (p, e, level, buff) {
    let d = MQ.atkOf(p) * CFG.mult[level] - Math.floor(e.def / 2);
    d = Math.max(1, d);
    if (buff && buff.fire) d *= 2;
    if (buff && buff.double) d *= 2;
    return d;
  };
  // 敵の攻撃
  MQ.enemyDamage = function (p, e, wrong) {
    let d = e.atk - Math.floor(MQ.defOf(p) / 2);
    if (wrong) d = d * CFG.wrongMult;
    return Math.max(1, Math.round(d));
  };

  // 倒したときにもらえるもの（案どおり）
  MQ.reward = lv => ({ exp: Math.ceil(lv * 2 / 3), coins: lv });

  // レベルを n 上げる（けいけんちでも薬でも同じ増え方）
  MQ.levelUp = function (p, n) {
    p.lv += n;
    p.atk += CFG.lvUp.atk * n;
    p.def += CFG.lvUp.def * n;
    p.hp = Math.min(MQ.maxHp(p), p.hp + 5 * n);
  };
  // けいけんちを足す。上がったレベルの数を返す
  MQ.addExp = function (p, exp) {
    p.exp += exp; let up = 0;
    while (p.exp >= CFG.expNeed(p.lv)) { p.exp -= CFG.expNeed(p.lv); MQ.levelUp(p, 1); up++; }
    return up;
  };

  // ---------- 薬とガチャ（2026-11-28 子どものアップデート案） ----------
  // ノーマル70%：技・攻撃・守り・Lvアップ・コスチューム（持っている服が出たら回復の薬）
  // レア25%：2段階アップの薬ぜんぶ／スーパーレア4%：3段階アップの薬／スーパークラウンレア1%
  MQ.RANKS = {
    n: { name: 'ノーマル', p: 0.70, color: '#c9d3e0' },
    r: { name: 'レア', p: 0.25, color: '#8f7bff' },
    sr: { name: 'スーパーレア', p: 0.04, color: '#ff7a5a' },
    s: { name: 'スーパークラウンレア', p: 0.01, color: '#ffcc33' }
  };
  const IT = (name, rank, desc, color) => ({ name, rank, desc, color });
  MQ.ITEMS = {
    heal:  IT('回復の薬', 'n', 'HPが 20 回復する', 'heal'),
    atk:   IT('攻撃の薬', 'n', '攻撃力が 1 上がる', 'atk'),
    def:   IT('守りの薬', 'n', '防御力が 1 上がる', 'def'),
    lv:    IT('Lvアップの薬', 'n', 'レベルが 1 上がる', 'lv'),
    waza:  IT('技の薬', 'n', '新しい技を 1つ おぼえる', 'waza'),
    heal2: IT('回復の薬 2段階', 'r', 'HPが 40 回復する', 'heal'),
    atk2:  IT('攻撃の薬 2段階', 'r', '攻撃力が 2 上がる', 'atk'),
    def2:  IT('守りの薬 2段階', 'r', '防御力が 2 上がる', 'def'),
    lv2:   IT('Lvアップの薬 2段階', 'r', 'レベルが 2 上がる', 'lv'),
    waza2: IT('技の薬 2段階', 'r', '新しい技を 2つ おぼえる', 'waza'),
    heal3: IT('回復の薬 3段階', 'sr', 'HPが 60 回復する', 'heal'),
    atk3:  IT('攻撃の薬 3段階', 'sr', '攻撃力が 3 上がる', 'atk'),
    def3:  IT('守りの薬 3段階', 'sr', '防御力が 3 上がる', 'def'),
    lv3:   IT('Lvアップの薬 3段階', 'sr', 'レベルが 3 上がる', 'lv'),
    waza3: IT('技の薬 3段階', 'sr', '新しい技を 3つ おぼえる', 'waza'),
    crown: IT('クラウンの薬', 's', '攻撃・防御・レベルが 10 上がる！HP全回復・技も1つおぼえる', 'crown'),
    wazaR: IT('技の薬', 'n', '新しい技を 1つ おぼえる', 'waza')   // 前の版の記録のため
  };
  MQ.GACHA = {
    n: ['waza', 'atk', 'def', 'lv', 'costume'],
    r: ['heal2', 'atk2', 'def2', 'lv2', 'waza2'],
    sr: ['heal3', 'atk3', 'def3', 'lv3', 'waza3'],
    s: ['crown']
  };

  // コスチューム15こ（見た目＋少し強くなる）。絵の色は art.js
  MQ.COSTUMES = [
    { id: 'aka', name: '赤のよろい', atk: 1 },
    { id: 'mori', name: '森の服', def: 1 },
    { id: 'umi', name: '海の服', hp: 10 },
    { id: 'himawari', name: 'ひまわりの服', atk: 1 },
    { id: 'sakura', name: 'さくらの服', def: 1 },
    { id: 'yoru', name: '夜のマント', atk: 2 },
    { id: 'yuki', name: '雪の服', def: 2 },
    { id: 'honoo', name: 'ほのおの服', atk: 2 },
    { id: 'ninja', name: '忍者の服', atk: 1, def: 1 },
    { id: 'mahou', name: 'まほうつかいの服', hp: 20 },
    { id: 'kishi', name: '騎士のかぶと', def: 3 },
    { id: 'ouji', name: '王子の服', atk: 1, hp: 20 },
    { id: 'kin', name: '金のよろい', atk: 3 },
    { id: 'kuro', name: '黒の剣士', atk: 2, def: 2 },
    { id: 'niji', name: 'にじの服', atk: 3, def: 3 }
  ];
  MQ.costumeOf = p => MQ.COSTUMES.find(c => c.id === p.costume) || null;
  MQ.bonusText = c => [c.atk ? '攻撃+' + c.atk : '', c.def ? '防御+' + c.def : '', c.hp ? '最大HP+' + c.hp : ''].filter(Boolean).join('　');

  // ガチャを1回。{ id, rank, cos(コスチュームのとき), dup(かぶったとき) } を返す
  MQ.rollGacha = function (rand, p) {
    const r = rand();
    const rank = r < 0.70 ? 'n' : r < 0.95 ? 'r' : r < 0.99 ? 'sr' : 's';
    const list = MQ.GACHA[rank];
    const id = list[Math.floor(rand() * list.length)];
    if (id === 'costume') {
      const c = MQ.COSTUMES[Math.floor(rand() * MQ.COSTUMES.length)];
      if (p && (p.costumes || []).includes(c.id)) return { id: 'heal', rank, cos: c.id, dup: true };
      return { id: 'costume', rank, cos: c.id };
    }
    return { id, rank };
  };

  // ---------- 技 ----------
  MQ.WAZA = {
    fire:   { name: 'ほのおのいちげき', desc: '次に正解したら ダメージ2倍' },
    double: { name: 'れんぞくこうげき', desc: '次に正解したら 2回こうげき' },
    guard:  { name: 'まもりのかまえ', desc: '次の 敵のこうげきを 半分に' },
    heal:   { name: 'いやしのひかり', desc: 'HPが 半分 回復する' },
    eye:    { name: 'みきりの目', desc: '次の問題で まちがいを 2つ消す' },
    stop:   { name: 'じかんどめ', desc: '敵の 次のこうげきを なしに' }
  };
  MQ.WAZA_KEYS = Object.keys(MQ.WAZA);

  // 技をおぼえる。全部おぼえていたら技ゲージがたまりやすくなる
  MQ.learnWaza = function (p, rand) {
    const rest = MQ.WAZA_KEYS.filter(k => !p.waza.includes(k));
    if (!rest.length) { p.wazaBoost++; return null; }
    const k = rest[Math.floor(rand() * rest.length)];
    p.waza.push(k); return k;
  };
  MQ.gaugeGain = (p, level) => Math.round(CFG.gauge[level] * (1 + p.wazaBoost * 0.15));

  // 薬を使う（効き目のメッセージを返す）。heal/heal2/heal3 のように 数字が段階
  MQ.useItem = function (p, id, rand) {
    if (id === 'wazaR') id = 'waza';
    if (id === 'crown') {
      p.atk += 10; p.def += 10; MQ.levelUp(p, 10); p.hp = MQ.maxHp(p);
      const k = MQ.learnWaza(p, rand);
      return '攻撃・防御・レベルが 10 上がった！' + (k ? '技「' + MQ.WAZA[k].name + '」もおぼえた' : '');
    }
    const m = id.match(/^([a-z]+)(\d?)$/), kind = m[1], n = +(m[2] || 1);
    switch (kind) {
      case 'heal': p.hp = Math.min(MQ.maxHp(p), p.hp + 20 * n); return n > 1 ? 'HPが 大きく 回復した' : 'HPが 回復した';
      case 'atk': p.atk += n; return '攻撃力が ' + n + ' 上がった';
      case 'def': p.def += n; return '防御力が ' + n + ' 上がった';
      case 'lv': MQ.levelUp(p, n); return 'レベルが ' + n + ' 上がった';
      case 'waza': {
        const got = [];
        for (let i = 0; i < n; i++) { const k = MQ.learnWaza(p, rand); if (k) got.push(MQ.WAZA[k].name); }
        return got.length ? '技「' + got.join('」「') + '」をおぼえた！' : '技ゲージが たまりやすくなった';
      }
    }
    return '';
  };

  MQ.newPlayer = function (name, grade) {
    const s = CFG.start;
    const p = { name, grade, lv: s.lv, exp: 0, atk: s.atk, def: s.def, coins: s.coins,
      bag: Object.assign({}, s.bag), waza: [], wazaBoost: 0, gauge: 0, costumes: [], costume: null,
      cleared: [0, 0, 0, 0, 0],   // ステージごとにクリアしたエリアの数
      dex: [], stats: { solved: 0, correct: 0, hard: 0, bySubj: {} }, decks: {}, ended: false };
    p.hp = MQ.maxHp(p);
    return p;
  };

  if (typeof module !== 'undefined') module.exports = MQ;
})(typeof window !== 'undefined' ? window : globalThis);
