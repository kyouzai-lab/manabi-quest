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
  MQ.power = lv => 5 + 0.2 * lv + 0.12 * lv * lv + 0.001 * lv * lv * lv;   // そのレベルの敵に出会うころの主人公の攻撃力の見こみ
  MQ.enemyStats = function (lv, boss) {
    const A = MQ.power(lv);
    const hp = Math.round(A * 3 + 3);
    const atk = Math.round(A * 0.92 + 1);
    const def = Math.floor(A * 0.2);
    return boss
      ? { hp: Math.round(hp * 1.8), atk: Math.round(atk * 1.1), def: def + 1 }
      : { hp, atk, def };
  };

  MQ.maxHp = p => p.lv * CFG.hpPerLv;

  // こちらの攻撃
  MQ.playerDamage = function (p, e, level, buff) {
    let d = p.atk * CFG.mult[level] - Math.floor(e.def / 2);
    d = Math.max(1, d);
    if (buff && buff.fire) d *= 2;
    if (buff && buff.double) d *= 2;
    return d;
  };
  // 敵の攻撃
  MQ.enemyDamage = function (p, e, wrong) {
    let d = e.atk - Math.floor(p.def / 2);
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

  // ---------- 薬とガチャ ----------
  MQ.ITEMS = {
    heal:   { name: '回復の薬',  rank: 'n', desc: 'HPが 20 回復する',      color: 'heal' },
    atk:    { name: '力の薬',    rank: 'n', desc: '攻撃力が 1 上がる',      color: 'atk' },
    def:    { name: '守りの薬',  rank: 'n', desc: '防御力が 1 上がる',      color: 'def' },
    lv:     { name: 'LVアップの薬', rank: 'n', desc: 'レベルが 1 上がる',   color: 'lv' },
    waza:   { name: '技の薬',    rank: 'n', desc: '新しい技を 1つ おぼえる', color: 'waza' },
    heal2:  { name: '回復の薬 2段階',  rank: 'r', desc: 'HPが 40 回復する',  color: 'heal' },
    atk2:   { name: '力の薬 2段階',    rank: 'r', desc: '攻撃力が 2 上がる',  color: 'atk' },
    def2:   { name: '守りの薬 2段階',  rank: 'r', desc: '防御力が 2 上がる',  color: 'def' },
    lv2:    { name: 'LVアップの薬 2段階', rank: 'r', desc: 'レベルが 2 上がる', color: 'lv' },
    wazaR:  { name: '技の薬',    rank: 'r', desc: '新しい技を 1つ おぼえる', color: 'waza' },
    crown:  { name: 'クラウンの薬', rank: 's', desc: '攻撃・防御・レベルが 10 上がる！HP全回復・技も1つおぼえる', color: 'crown' }
  };
  MQ.GACHA = {
    n: ['heal', 'atk', 'def', 'lv', 'waza'],
    r: ['heal2', 'atk2', 'def2', 'lv2', 'wazaR'],
    s: ['crown']
  };
  MQ.rollGacha = function (rand) {
    const r = rand();
    const rank = r < 0.6 ? 'n' : r < 0.9 ? 'r' : 's';
    const list = MQ.GACHA[rank];
    return list[Math.floor(rand() * list.length)];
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

  // 薬を使う（効き目のメッセージを返す）
  MQ.useItem = function (p, id, rand) {
    const add = (k, n) => { p[k] += n; };
    switch (id) {
      case 'heal': p.hp = Math.min(MQ.maxHp(p), p.hp + 20); return 'HPが回復した';
      case 'heal2': p.hp = Math.min(MQ.maxHp(p), p.hp + 40); return 'HPが大きく回復した';
      case 'atk': add('atk', 1); return '攻撃力が 1 上がった';
      case 'atk2': add('atk', 2); return '攻撃力が 2 上がった';
      case 'def': add('def', 1); return '防御力が 1 上がった';
      case 'def2': add('def', 2); return '防御力が 2 上がった';
      case 'lv': MQ.levelUp(p, 1); return 'レベルが 1 上がった';
      case 'lv2': MQ.levelUp(p, 2); return 'レベルが 2 上がった';
      case 'waza': case 'wazaR': {
        const k = MQ.learnWaza(p, rand);
        return k ? '技「' + MQ.WAZA[k].name + '」をおぼえた！' : '技ゲージが たまりやすくなった';
      }
      case 'crown': {
        p.atk += 10; p.def += 10; MQ.levelUp(p, 10); p.hp = MQ.maxHp(p);
        const k = MQ.learnWaza(p, rand);
        return '攻撃・防御・レベルが 10 上がった！' + (k ? '技「' + MQ.WAZA[k].name + '」もおぼえた' : '');
      }
    }
    return '';
  };

  MQ.newPlayer = function (name, grade) {
    const s = CFG.start;
    const p = { name, grade, lv: s.lv, exp: 0, atk: s.atk, def: s.def, coins: s.coins,
      bag: Object.assign({}, s.bag), waza: [], wazaBoost: 0, gauge: 0,
      cleared: [0, 0, 0, 0, 0],   // ステージごとにクリアしたエリアの数
      dex: [], stats: { solved: 0, correct: 0, hard: 0, bySubj: {} }, decks: {}, ended: false };
    p.hp = MQ.maxHp(p);
    return p;
  };

  if (typeof module !== 'undefined') module.exports = MQ;
})(typeof window !== 'undefined' ? window : globalThis);
