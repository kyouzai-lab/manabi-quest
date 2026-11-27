// ドット絵を描く（色・敵の一覧・背景）。絵はすべてオリジナル
(function () {
  const MQ = window.MQ;

  const BASE = {
    k: '#1a1426', w: '#fff6d8', y: '#ffcc33', r: '#e8343b', p: '#ff8fa0', g: '#d7e0ec',
    s: '#ffcf9e', S: '#e09a6b', h: '#3b2a1f', b: '#3d6fe0', B: '#26449a', n: '#6b3f22', c: '#e8343b', C: '#9e1f2a'
  };
  MQ.BASEPAL = BASE;

  // 教科
  MQ.SUBJ = {
    kokugo: { name: '国語', color: '#ff5a5a' },
    sansu: { name: '算数', color: '#4c8dff' },
    rika: { name: '理科', color: '#39c26b' },
    shakai: { name: '社会', color: '#f0a830' }
  };
  MQ.SUBJ_KEYS = ['kokugo', 'sansu', 'rika', 'shakai'];

  // 敵（ステージごとに4種＋ボス）。pal の 1=からだ 2=かげ 3=色1 4=色2
  const E = (id, name, tpl, subj, pal) => ({ id, name, tpl, subj, pal });
  MQ.ENEMIES = [
    [ E('donguri', 'どんぐりボウズ', 'acorn', 'sansu', { 1: '#d9963f', 2: '#b0702a', 3: '#a0653a', 4: '#4a2a14' }),
      E('kinokoro', 'キノコロ', 'mush', 'kokugo', { 1: '#e8443b', 2: '#a8262a', 3: '#fff0d0', 4: '#e0c49a' }),
      E('piyodori', 'ピヨドリ', 'bird', 'rika', { 1: '#ffd84a', 2: '#e0a020', 3: '#ff8a2a', 4: '#7cc84a' }),
      E('happaobake', 'はっぱオバケ', 'ghost', 'shakai', { 1: '#8fe07a', 2: '#4caf50' }),
      E('kaerun', 'カエルン', 'frog', 'kokugo', { 1: '#6fd05a', 2: '#3f8f3a', 3: '#e8f0a0' }),
      E('kusahebi', 'くさヘビ', 'snake', 'sansu', { 1: '#8fd04a', 2: '#4f8a2a', 3: '#f0e890' }) ],
    [ E('magumakinoko', 'マグマキノコ', 'mush', 'rika', { 1: '#ff7a1a', 2: '#b23a12', 3: '#ffd8a8', 4: '#d89a6a' }),
      E('hinotori', 'ヒノトリ', 'bird', 'kokugo', { 1: '#ff5a3a', 2: '#c02a1a', 3: '#ffcc33', 4: '#ffcc33' }),
      E('honoobake', 'ほのおオバケ', 'ghost', 'sansu', { 1: '#ffb03a', 2: '#ff6a1a' }),
      E('youganiwa', 'ようがんイワ', 'golem', 'shakai', { 1: '#6a4040', 2: '#4a2a2a', 3: '#ff7a1a' }),
      E('hinotama', 'ひのたま', 'wisp', 'kokugo', { 1: '#ffe066', 3: '#ff5a1a' }),
      E('yougangani', 'ようがんガニ', 'crab', 'rika', { 1: '#e0402a', 2: '#8a1f12' }) ],
    [ E('yoroiknight', 'よろいナイト', 'armor', 'shakai', { 1: '#c9d3e0', 2: '#8a95a8', 3: '#3d6fe0', 4: '#2a2f45' }),
      E('koumorin', 'コウモリン', 'bat', 'rika', { 1: '#8f6bd8', 2: '#5a3fa0' }),
      E('ishigolem', 'いしゴーレム', 'golem', 'sansu', { 1: '#a8a6b8', 2: '#76738a', 3: '#7cc84a' }),
      E('oshirobake', 'おしろオバケ', 'ghost', 'kokugo', { 1: '#e8f0ff', 2: '#a8b8e0' }),
      E('madousho', 'まどうしょ', 'bookmon', 'rika', { 1: '#3d6fe0', 2: '#ffcc33' }),
      E('ishihebi', 'いしヘビ', 'snake', 'shakai', { 1: '#a8a6b8', 2: '#6a6788', 3: '#d8d6e4' }) ],
    [ E('maboroshi', 'まぼろしオバケ', 'ghost', 'rika', { 1: '#c99bff', 2: '#8a5ad8' }),
      E('yamikoumori', 'やみコウモリ', 'bat', 'shakai', { 1: '#4a3a5a', 2: '#2a1f36' }),
      E('akayoroi', 'あかよろい', 'armor', 'sansu', { 1: '#e05a5a', 2: '#a03030', 3: '#ffcc33', 4: '#2a1a1a' }),
      E('rousokudori', 'ろうそくどり', 'bird', 'kokugo', { 1: '#7ab8ff', 2: '#4a7ad8', 3: '#ffcc33', 4: '#ff7a1a' }),
      E('noroinohon', 'のろいの本', 'bookmon', 'shakai', { 1: '#7a2a8a', 2: '#ffcc33' }),
      E('aohinotama', 'あおいひのたま', 'wisp', 'sansu', { 1: '#c8f0ff', 3: '#3f8ae0' }) ],
    [ E('karasun', 'カラスン', 'bird', 'shakai', { 1: '#3a3a4a', 2: '#22222e', 3: '#ffcc33', 4: '#5a5a7a' }),
      E('neonkoumori', 'ネオンコウモリ', 'bat', 'sansu', { 1: '#3fd0ff', 2: '#2a8ab8' }),
      E('tetsugolem', 'てつゴーレム', 'golem', 'kokugo', { 1: '#7a90b0', 2: '#4f6080', 3: '#ffcc33' }),
      E('dorokinoko', 'どろキノコ', 'mush', 'rika', { 1: '#8a6a3a', 2: '#5a4224', 3: '#d8e8a0', 4: '#a8b870' }),
      E('minatogani', 'みなとガニ', 'crab', 'kokugo', { 1: '#ff8a3a', 2: '#b04a1a' }),
      E('amagaeru', 'あまガエル', 'frog', 'sansu', { 1: '#5ad0c0', 2: '#2a8a80', 3: '#f0f8d0' }) ]
  ];
  MQ.BOSSES = [
    E('donguriking', 'どんぐり大王', 'acorn', 'all', { 1: '#e0a848', 2: '#b07a2a', 3: '#ffcc33', 4: '#a06a10' }),
    E('magumagolem', 'マグマゴーレム', 'golem', 'all', { 1: '#b8402a', 2: '#7a2418', 3: '#ffcc33' }),
    E('kuroyoroi', 'くろよろい将軍', 'armor', 'all', { 1: '#3a3a4a', 2: '#22222e', 3: '#e8343b', 4: '#ffcc33' }),
    E('maboroshiqueen', 'まぼろしの女王', 'ghost', 'all', { 1: '#ffb8e0', 2: '#d870b0' }),
    E('kurodragon', 'くろドラゴン', 'dragon', 'all', { 1: '#3a6a5a', 2: '#22443a', 3: '#d8c87a', 4: '#5a3a7a' })
  ];
  // コスチュームの色（主人公の文字 h髪 r鉢巻 b/B服 c/Cマント n靴 g剣）と ぼうし
  MQ.COSTUME_LOOK = {
    aka: { pal: { b: '#d83a3a', B: '#8a1f1f', c: '#ffcc33', C: '#b08a10' } },
    mori: { pal: { b: '#3fa04a', B: '#24602c', c: '#8a6a3a', C: '#4a3418', r: '#3fa04a' } },
    umi: { pal: { b: '#3fb8e0', B: '#1f6a8a', c: '#1f3f8a', C: '#142a5a', r: '#3fd0ff' } },
    himawari: { pal: { b: '#ffcc33', B: '#c8901a', c: '#ff8a2a', C: '#b0501a', r: '#ff8a2a' } },
    sakura: { pal: { b: '#ff9ac0', B: '#c85a8a', c: '#fff6d8', C: '#d8c8b0', r: '#ff5a9a' } },
    yoru: { pal: { b: '#3a3a5a', B: '#22223a', c: '#6a3a9a', C: '#3a1f5a', r: '#6a3a9a' } },
    yuki: { pal: { b: '#e8f0ff', B: '#a8b8d8', c: '#8ac8ff', C: '#4a8ad8', h: '#c8e0ff', r: '#8ac8ff' } },
    honoo: { pal: { b: '#ff5a1a', B: '#a82a0a', c: '#ffcc33', C: '#ff7a1a', h: '#d8301a', r: '#ffcc33' } },
    ninja: { pal: { b: '#3a3a48', B: '#22222e', c: '#4a4a5a', C: '#22222e', r: '#22222e', q: '#22222e', n: '#22222e' }, mask: true },
    mahou: { pal: { b: '#7a4ad8', B: '#4a2a8a', c: '#3a2a6a', C: '#22184a', 3: '#7a4ad8' }, hat: 'hat_mahou' },
    kishi: { pal: { b: '#c9d3e0', B: '#7c8798', c: '#3d6fe0', C: '#26449a', g: '#e8f0ff', G: '#8a95a8' }, hat: 'hat_kishi' },
    ouji: { pal: { b: '#f0f0ff', B: '#a8b0d8', c: '#d83a3a', C: '#8a1f1f' }, hat: 'hat_ouji' },
    kin: { pal: { b: '#ffcc33', B: '#c8901a', c: '#ffe680', C: '#c8a030', r: '#ff5a5a', n: '#c8901a' } },
    kuro: { pal: { b: '#2a2a3a', B: '#14141e', c: '#a8283a', C: '#5a1020', h: '#e8e8f0', r: '#a8283a' } },
    niji: { pal: { b: '#ff5a5a', B: '#4c8dff', c: '#46d16a', C: '#ffcc33', r: '#c99bff', n: '#ff8a2a' } }
  };
  // コスチュームを着た主人公の 文字の並びと色
  MQ.heroLook = function (cid) {
    const L = MQ.COSTUME_LOOK[cid];
    let rows = MQ.SPR.hero.slice();
    if (L && L.hat) { const hat = MQ.SPR[L.hat]; rows = hat.concat(rows.slice(hat.length)); }
    if (L && L.mask) { const m = MQ.SPR.mask_ninja; rows[6] = m[0]; rows[7] = m[1]; }
    return { rows, pal: L ? L.pal : null };
  };
  MQ.heroCanvas = function (cid, scale, top) {
    const L = MQ.heroLook(cid);
    return MQ.drawSprite(document.createElement('canvas'), top ? L.rows.slice(0, top) : L.rows, scale, L.pal);
  };

  MQ.allEnemies = () => MQ.ENEMIES.flat().concat(MQ.BOSSES);

  // エリアの何体目の敵か
  MQ.enemyFor = function (s, a, i) {
    if (a === 4) return MQ.BOSSES[s];
    return MQ.ENEMIES[s][(a * 3 + i) % MQ.ENEMIES[s].length];
  };

  // 文字の並びを絵にする
  MQ.drawSprite = function (cv, rows, scale, pal, flip) {
    const w = rows[0].length, h = rows.length;
    cv.width = w; cv.height = h;
    cv.style.width = (w * scale) + 'px'; cv.style.height = (h * scale) + 'px';
    const x = cv.getContext('2d');
    x.clearRect(0, 0, w, h);
    const P = Object.assign({}, BASE, pal || {});
    rows.forEach((row, j) => { for (let i = 0; i < w; i++) {
      const ch = row[i]; if (ch === '.' || !P[ch]) continue;
      x.fillStyle = P[ch]; x.fillRect(flip ? w - 1 - i : i, j, 1, 1);
    } });
    return cv;
  };
  MQ.spriteCanvas = function (tpl, scale, pal, flip) {
    return MQ.drawSprite(document.createElement('canvas'), MQ.SPR[tpl], scale, pal, flip);
  };
  // 敵（ボスは王冠つき）
  MQ.enemyCanvas = function (en, scale, boss) {
    const rows = MQ.SPR[en.tpl].slice();
    if (boss) {
      const cr = MQ.SPR.crown, w = rows[0].length, off = Math.floor((w - cr[0].length) / 2);
      const pad = '.'.repeat(w);
      const top = cr.map(r => (pad.slice(0, off) + r + pad).slice(0, w));
      // 王冠を頭の上に重ねる（2行だけかぶせる）
      const merged = top.slice(0, top.length - 2);
      for (let j = 0; j < 2; j++) {
        const a = top[top.length - 2 + j], b = rows[j];
        merged.push([...b].map((c, i) => a[i] !== '.' ? a[i] : c).join(''));
      }
      return MQ.drawSprite(document.createElement('canvas'), merged.concat(rows.slice(2)), scale, en.pal);
    }
    return MQ.drawSprite(document.createElement('canvas'), rows, scale, en.pal);
  };

  // 薬
  MQ.POTION_COLORS = {
    heal: { 1: '#ff6a8a', 2: '#c83a5a', 3: '#a0653a' },
    atk: { 1: '#ff8a2a', 2: '#c8501a', 3: '#a0653a' },
    def: { 1: '#4c8dff', 2: '#2a56c0', 3: '#a0653a' },
    lv: { 1: '#ffcc33', 2: '#c8901a', 3: '#a0653a' },
    waza: { 1: '#3fd0ff', 2: '#1a8ab8', 3: '#a0653a' },
    crown: { 1: '#ffe066', 2: '#ff7ad8', 3: '#ffcc33' }
  };
  MQ.potionCanvas = (id, scale) => MQ.spriteCanvas('potion', scale, MQ.POTION_COLORS[MQ.ITEMS[id].color]);

  // 武器アイコン：ななめの刃＋まわりに輪かく
  MQ.drawSword = function (cv, len) {
    cv.width = 16; cv.height = 16;
    const x = cv.getContext('2d'), N = 16, grid = Array.from({ length: N }, () => Array(N).fill(null));
    const put = (i, j, c) => { if (i >= 0 && j >= 0 && i < N && j < N) grid[j][i] = c; };
    const sx = 3, sy = 12;
    for (let t = 0; t < len; t++) { put(sx + 1 + t, sy - 1 - t, 'g'); if (len > 6) put(sx + 2 + t, sy - 1 - t, t % 3 ? 'g' : 'w'); }
    put(sx + len, sy - len, 'w');
    put(sx - 1, sy + 1, 'y'); put(sx + 1, sy + 1, 'y'); put(sx + 2, sy + 1, 'y'); put(sx, sy - 1, 'y'); put(sx - 1, sy - 2, 'y');
    put(sx, sy, 'n'); put(sx - 1, sy + 1, 'n'); put(sx - 2, sy + 2, 'y');
    const out = grid.map(r => r.slice());
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (!grid[j][i]) {
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => grid[j + b] && grid[j + b][i + a])) out[j][i] = 'k';
    }
    out.forEach((r, j) => r.forEach((c, i) => { if (c) { x.fillStyle = BASE[c]; x.fillRect(i, j, 1, 1); } }));
    return cv;
  };

  // ---------- 背景：295×205に描いて4倍 ----------
  const STAGE_LOOK = {
    nohara: { sky: ['#3a8ee8', '#4d9ced', '#62aaf0', '#78b8f3', '#8ec6f6', '#a5d3f8', '#bfe6ff'], far: '#6fb3a0', near: '#4f9a6a', g1: '#4caf50', g2: '#2e7d32', g3: '#7ccf5a', deco: 'flower' },
    kazan: { sky: ['#2a0a12', '#3d0e16', '#55141a', '#72201f', '#922d22', '#b53a26', '#d8452a'], far: '#3a1c22', near: '#5a2a2a', g1: '#5a3a3a', g2: '#3a2226', g3: '#ff7a1a', deco: 'lava' },
    shiro: { sky: ['#22264d', '#2b3059', '#363a66', '#424573', '#4f5182', '#5c5890', '#6a5f9e'], far: '#3b3a66', near: '#4d4a7a', g1: '#8d8aa8', g2: '#6a6788', g3: '#b2b0c8', deco: 'stone' },
    hiroma: { sky: ['#2b1420', '#331826', '#3c1c2c', '#452032', '#4e2434', '#562737', '#5e2a3a'], far: '#3a1a28', near: '#4a2030', g1: '#b3263a', g2: '#7e1a2a', g3: '#ffcc33', deco: 'carpet' },
    machi: { sky: ['#ff8a4c', '#ff985a', '#ffa66a', '#ffb47c', '#ffc28c', '#ffcd97', '#ffd7a0'], far: '#c77a5a', near: '#a85a44', g1: '#b8643a', g2: '#8a4426', g3: '#e08a52', deco: 'brick' }
  };
  function rnd(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
  MQ.drawBG = function (cv, key, groundY) {
    const S = STAGE_LOOK[key], x = cv.getContext('2d'), W = 295, H = 205, R = rnd(7);
    cv.width = W; cv.height = H;
    groundY = groundY || 128;
    const band = Math.ceil(groundY / S.sky.length);
    S.sky.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * band, W, band + 1); });
    const cloud = (cx, cy, s, col) => { x.fillStyle = col; [[0, 2, 8, 3], [2, 0, 4, 2], [6, 1, 4, 2], [-2, 3, 12, 2]].forEach(([a, b, w, h]) => x.fillRect(cx + a * s, cy + b * s, w * s, h * s)); };
    if (key === 'nohara' || key === 'machi') { cloud(30, 18, 2, '#ffffff'); cloud(190, 32, 2, '#ffffff'); cloud(120, 10, 1, '#ffffffcc'); }
    if (key === 'kazan') { x.fillStyle = '#1a0609'; x.beginPath(); x.moveTo(150, 30); x.lineTo(100, groundY); x.lineTo(210, groundY); x.closePath(); x.fill(); x.fillStyle = '#ff7a1a'; x.fillRect(145, 30, 11, 3); cloud(138, 12, 2, '#55343a'); }
    if (key === 'shiro' || key === 'hiroma') { x.fillStyle = '#fff6d8'; for (let i = 0; i < 26; i++) x.fillRect(Math.floor(R() * W), Math.floor(R() * 90), 1, 1); }
    for (let i = 0; i < W; i++) {
      const h1 = Math.floor(18 + 10 * Math.sin(i / 23) + 6 * Math.sin(i / 9 + 1));
      x.fillStyle = S.far; x.fillRect(i, groundY - h1 - 12, 1, h1 + 12);
      const h2 = Math.floor(8 + 6 * Math.sin(i / 17 + 2));
      x.fillStyle = S.near; x.fillRect(i, groundY - h2, 1, h2);
    }
    if (key === 'shiro') { x.fillStyle = S.near; for (let b = 0; b < 4; b++) { const bx = 20 + b * 72; x.fillRect(bx, groundY - 48, 22, 48); for (let t = 0; t < 22; t += 6) x.fillRect(bx + t, groundY - 53, 3, 5); x.fillStyle = '#ffd76a'; x.fillRect(bx + 9, groundY - 36, 3, 5); x.fillStyle = S.near; } }
    if (key === 'hiroma') { for (let b = 0; b < 5; b++) { const bx = 14 + b * 62; x.fillStyle = '#3a1a28'; x.fillRect(bx, 20, 14, groundY - 20); x.fillStyle = '#6a2a3a'; x.fillRect(bx + 2, 20, 3, groundY - 20); x.fillStyle = '#ffcc33'; x.fillRect(bx + 4, 40, 6, 4); x.fillStyle = '#ff7a1a'; x.fillRect(bx + 6, 36, 2, 3); } }
    if (key === 'machi') { for (let b = 0; b < 6; b++) { const bx = 8 + b * 50, bh = 20 + Math.floor(R() * 22); x.fillStyle = S.near; x.fillRect(bx, groundY - bh, 26, bh); x.fillStyle = '#ffd76a'; x.fillRect(bx + 6, groundY - bh + 6, 3, 3); x.fillRect(bx + 16, groundY - bh + 12, 3, 3); } }
    x.fillStyle = S.g1; x.fillRect(0, groundY, W, H - groundY);
    x.fillStyle = S.g2; for (let i = 0; i < W; i += 2) x.fillRect(i, groundY + ((i / 2) % 2), 1, 1);
    x.fillRect(0, groundY, W, 1);
    for (let j = groundY + 6; j < H; j += 6) for (let i = (j % 12) ? 0 : 3; i < W; i += 6) { x.fillStyle = S.g2; x.fillRect(i, j, 2, 1); }
    if (S.deco === 'flower') { for (let i = 0; i < 40; i++) { const fx = Math.floor(R() * W), fy = groundY + 4 + Math.floor(R() * 70); x.fillStyle = ['#fff6d8', '#ffcc33', '#ff8fa0'][i % 3]; x.fillRect(fx, fy, 1, 1); x.fillStyle = S.g3; x.fillRect(fx, fy + 1, 1, 1); } }
    if (S.deco === 'lava') { x.fillStyle = S.g3; for (let i = 0; i < 14; i++) { const fx = Math.floor(R() * W), fy = groundY + 8 + Math.floor(R() * 65); x.fillRect(fx, fy, 6 + Math.floor(R() * 8), 1); } }
    if (S.deco === 'stone') { x.fillStyle = S.g3; for (let j = groundY + 5; j < H; j += 8) for (let i = ((j / 8) % 2) * 8; i < W; i += 16) x.fillRect(i, j, 10, 1); }
    if (S.deco === 'carpet') { x.fillStyle = S.g2; x.fillRect(0, groundY, W, 4); x.fillStyle = S.g3; x.fillRect(0, groundY + 4, W, 1); x.fillRect(0, H - 12, W, 1); }
    if (S.deco === 'brick') { x.fillStyle = S.g2; for (let j = groundY + 4; j < H; j += 5) { x.fillRect(0, j, W, 1); for (let i = ((j / 5) % 2) * 5; i < W; i += 10) x.fillRect(i, j - 4, 1, 4); } }
    return cv;
  };

  // ---------- マップ：上から見た地面（295×205を4倍） ----------
  MQ.AREA_NAMES = [
    ['はじまりの草原', 'どんぐりの森', '風の丘', '花畑の道', '大王の大木'],
    ['灰の道', 'ようがんの川', '赤い岩場', 'けむりの谷', '火口'],
    ['城門', '見張りの塔', '石の回廊', 'ぶき庫', '将軍の橋'],
    ['赤じゅうたんの間', '鏡の間', 'ろうそくの間', 'ぶとう会の間', '女王の間'],
    ['市場通り', '時計台', 'みなと', '屋根の上', '中央広場']
  ];
  const MAP_LOOK = {
    nohara: { base: '#5fb04a', d1: '#4c9a3c', d2: '#78c85a', road: '#dcbc7c', edge: '#8a6a3a', dot: '#c4a060',
      deco: ['tree', 'tree', 'pine', 'rock'], pal: { tree: { 1: '#6fd05a', 2: '#3f8f3a', 3: '#7a4a2a' }, pine: { 1: '#4fa84a', 2: '#2e6e34', 3: '#6a3f22' }, rock: { 1: '#c8c8c0', 2: '#88887e' } }, extra: 'pond' },
    kazan: { base: '#4a2e2e', d1: '#3a2224', d2: '#5e3a36', road: '#8a6a5a', edge: '#24121a', dot: '#ff7a1a',
      deco: ['rock', 'rock', 'pine'], pal: { rock: { 1: '#6e4e4a', 2: '#3a2226' }, pine: { 1: '#4a3a34', 2: '#2a1e1c', 3: '#1a1010' } }, extra: 'lava' },
    shiro: { base: '#76748e', d1: '#68667e', d2: '#86849e', road: '#c2bed4', edge: '#3d3a58', dot: '#a8a4bc',
      deco: ['pillar', 'pine', 'rock'], pal: { pillar: { 1: '#d8d6e4', 2: '#8d8aa8' }, pine: { 1: '#4a7a5a', 2: '#2e4e3a', 3: '#4a3a2a' }, rock: { 1: '#a8a6b8', 2: '#6a6788' } }, extra: 'tiles' },
    hiroma: { base: '#3a1a28', d1: '#2e1420', d2: '#4a2232', road: '#c8303e', edge: '#ffcc33', dot: '#a8283a',
      deco: ['pillar', 'candle', 'candle'], pal: { pillar: { 1: '#e8d8c8', 2: '#a8907a' } }, extra: 'checker' },
    machi: { base: '#b87a52', d1: '#a86a44', d2: '#c88a62', road: '#ecd2aa', edge: '#7a3a20', dot: '#d8b890',
      deco: ['house', 'house', 'lamp', 'tree'], pal: { house: { 1: '#e8343b', 2: '#9e1f2a', 3: '#fff0d8' }, tree: { 1: '#6fd05a', 2: '#3f8f3a', 3: '#7a4a2a' } }, extra: 'cobble' }
  };
  function stamp(x, rows, ox, oy, pal) {
    const P = Object.assign({}, BASE, pal || {});
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = row[i]; if (c === '.' || !P[c]) continue; x.fillStyle = P[c]; x.fillRect(ox + i, oy + j, 1, 1); } });
  }
  function disk(x, cx, cy, r, col) {
    x.fillStyle = col;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + r * 0.6) x.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
  }
  // 点の列をなめらかにつなぐ
  MQ.smoothPath = function (pts) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      for (let t = 0; t < 1; t += 1 / Math.max(8, len)) {
        const t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  };
  MQ.drawMapBG = function (cv, key, path, avoid, doneUntil) {
    const S = MAP_LOOK[key], x = cv.getContext('2d'), W = 295, H = 205, R = rnd(11 + key.length);
    cv.width = W; cv.height = H;
    avoid = (avoid || []).slice();
    x.fillStyle = S.base; x.fillRect(0, 0, W, H);
    if (S.extra === 'tiles') { x.fillStyle = S.d1; for (let j = 0; j < H; j += 10) x.fillRect(0, j, W, 1); for (let j = 0; j < H; j += 10) for (let i = (j / 10) % 2 * 10; i < W; i += 20) x.fillRect(i, j, 1, 10); }
    if (S.extra === 'checker') { for (let j = 0; j < H; j += 12) for (let i = 0; i < W; i += 12) if (((i + j) / 12) % 2) { x.fillStyle = S.d2; x.fillRect(i, j, 12, 12); } }
    if (S.extra === 'cobble') { x.fillStyle = S.d1; for (let j = 0; j < H; j += 6) for (let i = (j / 6) % 2 * 4; i < W; i += 8) { x.fillRect(i, j, 6, 1); x.fillRect(i, j, 1, 5); } }
    for (let n = 0; n < 900; n++) { x.fillStyle = R() < 0.5 ? S.d1 : S.d2; x.fillRect(Math.floor(R() * W), Math.floor(R() * H), 1, 1); }
    if (S.extra === 'pond') {
      const cx = 150, cy = 182;
      for (let dy = -12; dy <= 12; dy++) for (let dx = -26; dx <= 26; dx++) { const v = dx * dx / 676 + dy * dy / 144; if (v <= 1) { x.fillStyle = v > 0.8 ? '#2e6e9a' : v > 0.55 ? '#4c9ad8' : '#6ab8ee'; x.fillRect(cx + dx, cy + dy, 1, 1); } }
      x.fillStyle = '#e8f6ff'; x.fillRect(cx - 10, cy - 4, 5, 1); x.fillRect(cx + 4, cy + 2, 4, 1);
      avoid.push([cx - 30, cy - 15, 60, 30]);
    }
    if (S.extra === 'lava') {
      [[120, 0.06, 0], [36, 0.05, 1]].forEach(([sy, k, r]) => {
        for (let i = 0; i < W; i++) { const y = Math.round(sy + 12 * Math.sin(i * k + r) + i * 0.2); for (let w = -3; w <= 3; w++) { x.fillStyle = Math.abs(w) === 3 ? '#8a2a12' : Math.abs(w) === 2 ? '#ff5a1a' : '#ffb03a'; x.fillRect(i, y + w, 1, 1); } }
      });
    }
    // 道（ふち→道→つぶつぶ→行ける所までの点線）
    if (path && path.length) {
      path.forEach(([px, py]) => disk(x, px, py, 6, S.edge));
      path.forEach(([px, py]) => disk(x, px, py, 5, S.road));
      for (let i = 0; i < path.length; i += 3) { const [px, py] = path[i]; x.fillStyle = S.dot; x.fillRect(Math.round(px + (R() * 6 - 3)), Math.round(py + (R() * 6 - 3)), 1, 1); }
      for (let i = 0; i < path.length && i <= (doneUntil || 0); i += 6) { const [px, py] = path[i]; x.fillStyle = key === 'hiroma' ? '#ffcc33' : '#fff6d8'; x.fillRect(Math.round(px), Math.round(py), 2, 1); }
    }
    // かざり（道や よける所から はなして置く）
    const placed = [];
    const blocked = (px, py, w, h) => {
      if (px < 3 || py < 24 || px + w > W - 3 || py + h > H - 3) return true;
      if (avoid.some(([ax, ay, aw, ah]) => px < ax + aw && px + w > ax && py < ay + ah && py + h > ay)) return true;
      if (path && path.some(([qx, qy]) => qx > px - 8 && qx < px + w + 8 && qy > py - 6 && qy < py + h + 8)) return true;
      return placed.some(([qx, qy, qw, qh]) => px < qx + qw + 2 && px + w + 2 > qx && py < qy + qh + 1 && py + h + 1 > qy);
    };
    for (let n = 0; n < 500 && placed.length < 34; n++) {
      const kind = S.deco[Math.floor(R() * S.deco.length)], rows = MQ.SPR[kind];
      const w = rows[0].length, h = rows.length, px = Math.floor(R() * W), py = Math.floor(R() * H);
      if (blocked(px, py, w, h)) continue;
      placed.push([px, py, w, h, kind]);
    }
    placed.sort((a, b) => (a[1] + a[3]) - (b[1] + b[3])).forEach(([px, py, w, h, kind]) => {
      x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(px + 1, py + h - 1, w - 1, 2);
      stamp(x, MQ.SPR[kind], px, py, S.pal[kind]);
    });
    if (key === 'nohara') for (let n = 0; n < 60; n++) { const px = Math.floor(R() * W), py = 24 + Math.floor(R() * (H - 24)); if (blocked(px, py, 1, 1)) continue; x.fillStyle = ['#fff6d8', '#ffcc33', '#ff8fa0'][n % 3]; x.fillRect(px, py, 1, 1); }
    if (key === 'kazan') for (let n = 0; n < 30; n++) { x.fillStyle = n % 2 ? '#ffcc33' : '#ff7a1a'; x.fillRect(Math.floor(R() * W), 24 + Math.floor(R() * (H - 24)), 1, 1); }
    for (let r = 0; r < 4; r++) { x.fillStyle = `rgba(10,8,24,${0.32 - r * 0.07})`; x.fillRect(r, r, W - r * 2, 1); x.fillRect(r, H - 1 - r, W - r * 2, 1); x.fillRect(r, r, 1, H - r * 2); x.fillRect(W - 1 - r, r, 1, H - r * 2); }
    return cv;
  };

  // ---------- ガチャ（2026-11-28 画質アップ：その場で描く大きなガチャマシン） ----------
  const CAPS = ['#ff5a5a', '#ffcc33', '#3fd0ff', '#c99bff', '#6fd05a', '#ff8fd0'];
  function px(x, c, X, Y, w, h) { x.fillStyle = c; x.fillRect(X, Y, w || 1, h || 1); }
  function ring(x, cx, cy, r, inside) {
    for (let y = -r; y <= r; y++) for (let X = -r; X <= r; X++) { const d = X * X + y * y; if (d <= r * r + r * 0.8) inside(cx + X, cy + y, d); }
  }
  // 小さなカプセル（低い解像度の中に描く）
  function capsuleAt(x, cx, cy, r, col, open) {
    ring(x, cx, cy, r, (X, Y, d) => {
      const edge = d > (r - 1) * (r - 1) + (r - 1) * 0.8;
      px(x, edge ? '#1a1426' : (Y < cy ? col : (Y === cy ? '#1a1426' : '#f4f4f8')), X, Y);
    });
    px(x, '#ffffff', cx - Math.ceil(r / 2), cy - Math.ceil(r / 2));
  }
  // マシン本体。frame＝ハンドルの向き(0-3)、jig＝中のカプセルのゆれ
  MQ.drawMachine = function (cv, frame, jig) {
    const W = 52, H = 66; cv.width = W; cv.height = H;
    const x = cv.getContext('2d'); x.clearRect(0, 0, W, H);
    const R = rnd(5 + (jig || 0));
    // ドーム（ガラス）
    ring(x, 26, 23, 22, (X, Y, d) => {
      const edge = d > 21 * 21 + 17;
      px(x, edge ? '#1a1426' : ((X + Y) % 2 ? '#bfe0fa' : '#a8d2f2'), X, Y);
    });
    // 中のカプセル（下に たまっている）
    const spots = [[14, 34], [22, 36], [30, 35], [38, 33], [10, 27], [18, 28], [26, 29], [34, 27], [42, 25], [14, 20], [22, 21], [31, 21], [38, 17], [20, 13], [29, 12]];
    spots.forEach(([sx, sy], i) => {
      const j = jig ? Math.round(R() * 2 - 1) : 0;
      capsuleAt(x, sx + j, sy + (jig ? Math.round(R() * 2 - 1) : 0), 4, CAPS[i % CAPS.length]);
    });
    // ガラスの光
    for (let i = 0; i < 9; i++) { px(x, 'rgba(255,255,255,.85)', 10 + i, 12 - Math.round(Math.sqrt(i) * 3) + 6, 1, 2); }
    px(x, 'rgba(255,255,255,.6)', 40, 30, 2, 5);
    // 金の首わ
    px(x, '#1a1426', 6, 43, 40, 5); px(x, '#ffcc33', 7, 44, 38, 3); px(x, '#fff0a0', 7, 44, 38, 1); px(x, '#c8901a', 7, 46, 38, 1);
    // 本体
    px(x, '#1a1426', 4, 47, 44, 19);
    for (let Y = 48; Y < 65; Y++) for (let X = 5; X < 47; X++) px(x, X < 9 ? '#ff7a7a' : X > 42 ? '#a8262a' : (Y > 61 ? '#b8303a' : '#e8343b'), X, Y);
    px(x, '#ffb0b0', 5, 48, 41, 1);
    // ロゴの板
    px(x, '#1a1426', 14, 49, 24, 5); px(x, '#fff6d8', 15, 50, 22, 3);
    [[17, 'k'], [20, 'k'], [23, 'k'], [26, 'k'], [29, 'k'], [32, 'k']].forEach(([X], i) => px(x, ['#ff5a5a', '#ffcc33', '#3fd0ff', '#6fd05a', '#c99bff', '#ff8fd0'][i], X, 51, 2, 1));
    // コインの口
    px(x, '#1a1426', 37, 56, 7, 6); px(x, '#ffcc33', 38, 57, 5, 4); px(x, '#1a1426', 40, 57, 1, 4);
    // 出口
    px(x, '#1a1426', 20, 57, 12, 8); px(x, '#3a1418', 21, 58, 10, 6); px(x, '#5a2a30', 21, 58, 10, 1);
    // ハンドル（4つの向き）
    const hx = 12, hy = 58;
    ring(x, hx, hy, 5, (X, Y, d) => px(x, d > 16 + 3 ? '#1a1426' : '#e8e8f0', X, Y));
    const dirs = [[[0, -4], [0, 4]], [[-3, -3], [3, 3]], [[-4, 0], [4, 0]], [[-3, 3], [3, -3]]][(frame || 0) % 4];
    const [[ax, ay], [bx, by]] = dirs, n = 8;
    for (let t = 0; t <= n; t++) { const X = Math.round(hx + ax + (bx - ax) * t / n), Y = Math.round(hy + ay + (by - ay) * t / n); px(x, '#1a1426', X - 1, Y, 3, 1); px(x, '#6a6f8e', X, Y); }
    px(x, '#ffcc33', hx - 1, hy - 1, 2, 2);
    return cv;
  };
  // 出てくるカプセル（大きい）。open で 上下に分かれる
  MQ.capsuleCanvas = function (rank, open) {
    const c = document.createElement('canvas'); c.width = 24; c.height = 26; const x = c.getContext('2d');
    const top = { n: '#c9d3e0', r: '#8f7bff', sr: '#ff5a3a', s: '#ffcc33' }[rank];
    const cx = 12, cy = 14, r = 10, gap = open ? 5 : 0;
    ring(x, cx, cy, r, (X, Y, d) => {
      const edge = d > (r - 1) * (r - 1) + 8;
      if (Y === cy && !open) return px(x, '#1a1426', X, Y);
      let col = Y < cy ? top : '#f4f4f8';
      if (rank === 's' && Y < cy) col = CAPS[(X + 30) % CAPS.length];
      if (rank === 'sr' && Y < cy && (X + Y) % 5 === 0) col = '#ffcc33';
      const yy = Y < cy ? Y - gap : Y + Math.round(gap / 2);
      if (yy < 0 || yy > 25) return;
      px(x, edge ? '#1a1426' : col, X, yy);
    });
    if (!open) { px(x, '#ffffff', cx - 6, cy - 6, 2, 2); px(x, '#ffffff', cx - 4, cy - 7); }
    return c;
  };
  // ガチャ屋の かべと床
  MQ.drawShopBG = function (cv) {
    const x = cv.getContext('2d'), W = 295, H = 205, R = rnd(3); cv.width = W; cv.height = H;
    for (let y = 0; y < 150; y++) { px(x, y % 24 < 12 ? '#2a1f4a' : '#2e2252', 0, y, W, 1); }
    for (let n = 0; n < 70; n++) { const X = Math.floor(R() * W), Y = Math.floor(R() * 140); px(x, n % 3 ? '#4a3a7a' : '#ffcc33', X, Y); if (n % 7 === 0) { px(x, '#fff6d8', X - 1, Y); px(x, '#fff6d8', X + 1, Y); px(x, '#fff6d8', X, Y - 1); px(x, '#fff6d8', X, Y + 1); } }
    // たなのガチャ（小さい）
    [[22, 92], [52, 98], [236, 92], [266, 98]].forEach(([X, Y], i) => {
      ring(x, X, Y, 9, (a, b, d) => px(x, d > 72 ? '#1a1426' : '#a8d2f2', a, b));
      for (let k = 0; k < 4; k++) capsuleAt(x, X - 4 + (k % 2) * 7, Y + (k < 2 ? 1 : -4), 2, CAPS[(i + k) % 6]);
      px(x, '#1a1426', X - 8, Y + 8, 17, 12); px(x, ['#3d6fe0', '#46d16a', '#ff8a2a', '#c99bff'][i], X - 7, Y + 9, 15, 10);
    });
    // 床
    for (let y = 150; y < H; y++) for (let X = 0; X < W; X++) px(x, ((Math.floor(X / 12) + Math.floor((y - 150) / 8)) % 2) ? '#3a2a5a' : '#2a1f42', X, y);
    px(x, '#ffcc33', 0, 150, W, 1); px(x, '#1a1426', 0, 151, W, 1);
    // スポットライト
    for (let y = 0; y < 170; y++) { const w = 20 + y * 0.55; x.fillStyle = 'rgba(255,240,180,0.06)'; x.fillRect(Math.round(147 - w), y, Math.round(w * 2), 1); }
    for (let y = -4; y <= 4; y++) { const w = Math.round(46 * Math.sqrt(1 - y * y / 20)); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(147 - w, 153 + y, w * 2, 1); }
    return cv;
  };
})();
