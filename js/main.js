// 画面の動き（タイトル〜エンディング）
(function () {
  const MQ = window.MQ, CFG = MQ.CFG;
  const app = document.getElementById('app');
  const KEY = 'manabiquest.v1';
  const rand = Math.random;
  const $ = (sel, root) => (root || app).querySelector(sel);
  const h = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // ---------- 保存 ----------
  let store = { slots: [null, null, null] }, canSave = true, slotNo = 0, P = null;
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.slots) store = s; localStorage.setItem(KEY + '.t', '1'); } catch (e) { canSave = false; }
  function save() {
    if (P) store.slots[slotNo] = P;
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { canSave = false; }
  }

  // ---------- 画面の大きさ ----------
  function fit() {
    const s = Math.min(innerWidth / 1180, innerHeight / 820);
    app.style.transform = 'scale(' + s + ')';
  }
  addEventListener('resize', fit); fit();

  function screen(cls, html) {
    app.innerHTML = '';
    const el = h(`<div class="scr ${cls}">${html}</div>`);
    app.appendChild(el);
    return el;
  }
  function bgCanvas(key, gy) { const c = document.createElement('canvas'); c.className = 'bg'; MQ.drawBG(c, key, gy); return c; }
  function hpClass(hp, max) { const r = hp / max; return r <= 0.2 ? 'low' : r <= 0.5 ? 'mid' : ''; }
  function stageOf(p) { let s = 0; while (s < 4 && p.cleared[s] >= 5) s++; return s; }
  function canEnterStage(p, s) { return s === 0 || p.cleared[s - 1] >= 5; }

  // ---------- タイトル ----------
  function title() {
    MQ.bgm('map');
    const el = screen('title', `
      <div class="title-logo"><h1>まなびクエスト</h1><p>こたえて たたかう 4教科の ぼうけん</p></div>
      <div class="title-menu">
        <button class="btn gold" id="go">あそぶ</button>
        <button class="btn" id="snd">音 ${MQ.soundOn ? 'ON' : 'OFF'}</button>
      </div>
      ${canSave ? '' : '<div class="warn">このままだと 記録が のこりません（プライベートブラウズを やめてね）</div>'}`);
    el.prepend(bgCanvas('nohara', 150));
    const hero = MQ.spriteCanvas('hero', 9); hero.className = 'sp'; hero.style.left = '300px'; hero.style.top = '352px';
    const en = MQ.enemyCanvas(MQ.ENEMIES[0][0], 9); en.className = 'sp e'; en.style.left = '700px'; en.style.top = '370px';
    el.append(hero, en);
    $('#go').onclick = () => { MQ.sfx('select'); slots(); };
    $('#snd').onclick = e => { MQ.setSound(!MQ.soundOn); e.target.textContent = '音 ' + (MQ.soundOn ? 'ON' : 'OFF'); MQ.sfx('select'); };
  }

  // ---------- セーブ枠 ----------
  function slots() {
    const el = screen('slotscr', `<div class="win panel"><h2>ぼうけんの 記録を えらぶ</h2><div class="slots"></div>
      <div style="margin-top:26px"><button class="btn small" id="back">◀ もどる</button></div></div>`);
    el.prepend(bgCanvas('nohara', 150));
    const box = $('.slots');
    store.slots.forEach((s, i) => {
      const c = h(`<div class="slot"><div class="no">きろく ${i + 1}</div></div>`);
      if (s) {
        const fc = h('<div class="sface"></div>'); fc.append(MQ.heroCanvas(s.costume, 7));
        const done = s.cleared.reduce((p, v) => p + v, 0);
        c.append(fc, h(`<div class="nm">${esc(s.name)}</div>`), h(`<div class="sline"><span class="lvb">Lv${s.lv}</span> ${s.grade}年</div>`),
          h(`<div class="sprog">${MQ.STAGES.map((t, k) => `<i class="${s.cleared[k] >= 5 ? 'on' : s.cleared[k] ? 'half' : ''}"></i>`).join('')}</div>`),
          h(`<div class="muted">いま：${MQ.STAGES[stageOf(s)].name}${s.ended ? '　👑クリア' : ''}</div>`));
        const del = h(`<button class="btn small del">けす</button>`);
        del.onclick = ev => { ev.stopPropagation(); confirmBox(`「${esc(s.name)}」の 記録を けしますか？`, 'けす', () =>
          confirmBox('ほんとうに けしますか？ もとに もどせません。', 'けす', () => { store.slots[i] = null; save(); slots(); })); };
        c.append(del);
        c.onclick = () => { MQ.sfx('select'); slotNo = i; P = store.slots[i]; fixup(P); viewStage = null; selArea = null; map(); };
      } else {
        c.classList.add('emptyslot');
        c.append(h(`<div class="plus">＋</div>`), h(`<div class="empty">あたらしく はじめる</div>`));
        c.onclick = () => { MQ.sfx('select'); slotNo = i; setup(); };
      }
      box.append(c);
    });
    $('#back').onclick = title;
  }
  function fixup(p) { // 古い記録に足りないものを足す
    p.decks = p.decks || {}; p.dex = p.dex || []; p.waza = p.waza || []; p.stats = p.stats || { solved: 0, correct: 0, hard: 0, bySubj: {} };
    p.stats.bySubj = p.stats.bySubj || {}; p.wazaBoost = p.wazaBoost || 0; p.gauge = p.gauge || 0; p.costumes = p.costumes || []; if (p.costume === undefined) p.costume = null;
    if (p.bag.wazaR) { p.bag.waza = (p.bag.waza || 0) + p.bag.wazaR; delete p.bag.wazaR; }
    if (p.hp > MQ.maxHp(p)) p.hp = MQ.maxHp(p);
  }

  // ---------- はじめの設定 ----------
  function setup() {
    let grade = 0;
    const el = screen('setup', `<div class="win panel setpanel"><h2>あたらしい ぼうけん</h2>
      <div class="preview"><div class="pvname" id="pvn">？？？</div><div class="pvhero" id="pvh"></div><div class="pvbase"></div></div>
      <div class="field"><label>主人公の 名前（6文字まで）</label><input class="nameinput" id="nm" maxlength="6" placeholder="なまえ" autocomplete="off"></div>
      <div class="field"><label>学年</label><div class="grades">${[3, 4, 5, 6].map(g => `<button class="btn" data-g="${g}">${g}年</button>`).join('')}</div></div>
      <div style="display:flex;gap:20px;margin:60px 0 0 330px"><button class="btn small" id="back">◀ もどる</button>
      <button class="btn gold" id="go" disabled style="margin-left:auto;min-width:340px">ぼうけんに 出る ▶</button></div></div>`);
    el.prepend(bgCanvas('nohara', 150));
    const nm = $('#nm'), go = $('#go');
    $('#pvh').append(MQ.drawSprite(document.createElement('canvas'), MQ.SPR.hero, 12));
    const check = () => { go.disabled = !(nm.value.trim() && grade); $('#pvn').textContent = (nm.value.trim() || '？？？') + (grade ? '　' + grade + '年' : ''); };
    nm.oninput = check;
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
      MQ.sfx('select'); grade = +b.dataset.g; el.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b)); nm.blur(); check();
    });
    $('#back').onclick = slots;
    go.onclick = () => {
      P = MQ.newPlayer(nm.value.trim().slice(0, 6), grade); save(); MQ.sfx('win');
      message('ぼうけんの はじまり', [`${esc(P.name)}の ぼうけんが はじまる！`, '問題に 正解すると こうげき。', 'むずかしい問題ほど 大きな ダメージ！'], [['マップへ', map]]);
    };
  }

  // ---------- マップ ----------
  let viewStage = null, selArea = null;
  const NODES = [[120, 640], [340, 576], [190, 446], [430, 380], [660, 300]];
  function hudHtml() {
    const max = MQ.maxHp(P), need = CFG.expNeed(P.lv);
    return `<div class="hud2">
      <div class="face" id="face"></div>
      <div class="who"><div class="nm">${esc(P.name)} <span class="lvb">Lv${P.lv}</span><span class="gr">${P.grade}年</span></div>
        <div class="row2"><span class="lb">HP</span><div class="bar"><i class="${hpClass(P.hp, max)}" style="width:${P.hp / max * 100}%"></i></div><span class="num">${P.hp}/${max}</span></div>
        <div class="row2"><span class="lb x">EXP</span><div class="bar x"><i style="width:${P.exp / need * 100}%"></i></div><span class="num">あと ${need - P.exp}</span></div></div>
      <div class="coinbox" id="coinbox">${P.coins}</div></div>`;
  }
  function fillHud(el) {
    const f = $('#face', el); if (f) { const c = MQ.heroCanvas(P.costume, 6, 9); f.append(c); }
    const cb = $('#coinbox', el); if (cb) cb.prepend(MQ.spriteCanvas('coin', 4));
  }
  function map() {
    MQ.bgm('map');
    if (viewStage === null) viewStage = stageOf(P);
    const s = viewStage, st = MQ.STAGES[s], cl = P.cleared[s];
    if (selArea === null || selArea > Math.min(cl, 4)) selArea = Math.min(cl, 4);
    const tabs = MQ.STAGES.map((t, i) => {
      const ok = canEnterStage(P, i), c = P.cleared[i];
      return `<button class="stab ${i === s ? 'on' : ''} ${ok ? '' : 'lock'}" data-s="${i}" ${ok ? '' : 'disabled'}>
        <span class="sn">${i + 1}</span><span class="st2">${ok ? t.name : '？？？'}</span>
        <span class="pips">${[0, 1, 2, 3, 4].map(k => `<i class="${k < c ? 'on' : ''}"></i>`).join('')}</span></button>`;
    }).join('');
    const el = screen('map', `${hudHtml()}<div class="stabs">${tabs}</div>
      <div class="win areacard" id="card"></div>
      <div class="mapmenu2">
        <button class="btn" id="bag"><span class="ic" data-ic="potion"></span>かばん</button>
        <button class="btn ${P.coins >= CFG.gachaCost ? 'glow' : ''}" id="gacha"><span class="ic" data-ic="machine"></span>ガチャ${P.coins >= CFG.gachaCost ? '<span class="nbadge">ひける！</span>' : ''}</button>
        <button class="btn" id="cls"><span class="ic" data-ic="cos"></span>きがえ</button>
        <button class="btn" id="dex"><span class="ic" data-ic="book"></span>図鑑</button>
        <button class="btn" id="set"><span class="ic" data-ic="gear"></span>設定</button>
      </div>`);
    fillHud(el);
    // 地面と道
    const pts = [[-10, 205]].concat(NODES.map(([x, y]) => [x / 4, y / 4]));
    const path = MQ.smoothPath(pts);
    const idxOf = NODES.map(([x, y]) => { let b = 0, bd = 1e9; path.forEach(([px, py], i) => { const d = (px - x / 4) ** 2 + (py - y / 4) ** 2; if (d < bd) { bd = d; b = i; } }); return b; });
    const cv = document.createElement('canvas'); cv.className = 'bg';
    MQ.drawMapBG(cv, st.key, path, [[203, 40, 95, 150], [0, 176, 205, 30], [0, 0, 295, 44]], idxOf[Math.min(cl, 4)]);
    el.prepend(cv);
    // エリア
    NODES.forEach(([x, y], a) => {
      const boss = a === 4, done = a < cl, next = a === cl, lock = a > cl;
      const sz = boss ? 112 : 84;
      const n = h(`<button class="node ${boss ? 'boss' : ''} ${done ? 'done' : ''} ${next ? 'next' : ''} ${lock ? 'lock' : ''} ${a === selArea ? 'sel' : ''}" style="left:${x - sz / 2}px;top:${y - sz / 2}px;width:${sz}px;height:${sz}px"><span class="no">${boss ? '' : a + 1}</span></button>`);
      if (done) { const c = MQ.spriteCanvas('star', 4); c.className = 'nstar'; n.append(c); }
      if (lock) { const c = MQ.spriteCanvas('lock', 4); c.className = 'nlock'; n.append(c); }
      n.onclick = () => { MQ.sfx(lock ? 'ng' : 'select'); selArea = a; el.querySelectorAll('.node').forEach(m => m.classList.toggle('sel', m === n)); card(); if (lock) anim(n, 'shake', 320); };
      el.append(n);
      el.append(h(`<div class="nlabel" style="left:${x}px;top:${y + sz / 2 + 6}px">${lock ? '？？？' : MQ.AREA_NAMES[s][a]}</div>`));
      if (boss) { const b = MQ.enemyCanvas(MQ.BOSSES[s], 4, true); b.className = 'mini bossmini' + (done ? ' beaten' : ''); b.style.left = (x - b.width * 2) + 'px'; b.style.top = (y - sz / 2 - b.height * 4 + 18) + 'px'; el.append(b); }
      if (next || (cl >= 5 && boss)) {
        const hr = MQ.heroCanvas(P.costume, 4); hr.className = 'mini heromini'; hr.style.left = (x - sz / 2 - 66) + 'px'; hr.style.top = (y - 70) + 'px'; el.append(hr);
        if (next) { const ar = MQ.spriteCanvas('arrow', 5); ar.className = 'mini narrow'; ar.style.left = (x - 22) + 'px'; ar.style.top = (y - sz / 2 - 40 - (boss ? 70 : 0)) + 'px'; el.append(ar); }
      }
    });
    el.querySelectorAll('[data-ic]').forEach(sp => { const k = sp.dataset.ic; sp.append(k === 'cos' ? MQ.heroCanvas(P.costume, 2.4, 9) : k === 'potion' ? MQ.potionCanvas('heal', 4) : k === 'machine' ? MQ.spriteCanvas('machine', 2, { c: '#3fd0ff', 1: '#e8343b', 2: '#9e1f2a', 3: '#ffcc33', g: '#cfe8ff' }) : MQ.spriteCanvas(k, 4, k === 'book' ? { 1: '#ff5a5a', 2: '#a8283a' } : null)); });
    el.querySelectorAll('.stab').forEach(b => b.onclick = () => { MQ.sfx('select'); viewStage = +b.dataset.s; selArea = null; map(); });
    $('#bag').onclick = () => { MQ.sfx('select'); bag(map); };
    $('#gacha').onclick = () => { MQ.sfx('select'); gacha(); };
    $('#dex').onclick = () => { MQ.sfx('select'); dex(); };
    $('#cls').onclick = () => { MQ.sfx('select'); closet(map); };
    $('#set').onclick = () => { MQ.sfx('select'); settings(); };

    function card() {
      const a = selArea, boss = a === 4, done = a < cl, lock = a > cl, c = $('#card');
      const head = `<div class="ctop"><span class="cno">${boss ? 'BOSS' : 'エリア ' + (a + 1)}</span><span class="cst ${done ? 'done' : ''}">${lock ? 'まだ 行けない' : done ? '★ クリア' : 'つぎは ここ！'}</span></div>
        <div class="cname">${lock ? '？？？' : MQ.AREA_NAMES[s][a]}</div>`;
      if (lock) { c.innerHTML = head + `<div class="clock"></div><div class="cnote">前の エリアを クリアすると 行けるよ</div><button class="btn gold cgo" disabled>たたかう</button>`; $('.clock', c).append(MQ.spriteCanvas('lock', 10)); return; }
      let list = '';
      if (boss) {
        const lv = MQ.enemyLevel(s, 4, 0);
        list = `<div class="cboss"><div class="cbsp"></div><div><div class="ename">${MQ.BOSSES[s].name}</div><div class="elv">Lv${lv}</div><div class="subjs">${MQ.SUBJ_KEYS.map(k => `<span class="tag" style="background:${MQ.SUBJ[k].color}">${MQ.SUBJ[k].name}</span>`).join('')}</div></div></div><div class="cnote">4教科の 問題が じゅんばんに 出る！</div>`;
      } else {
        list = '<div class="clist">' + [0, 1, 2].map(i => { const en = MQ.enemyFor(s, a, i), sj = MQ.SUBJ[en.subj], seen = P.dex.includes(en.id);
          return `<div class="crow"><div class="csp" data-i="${i}"></div><div class="ctx"><div class="ename">${seen ? en.name : '？？？'}</div><div class="elv">Lv${MQ.enemyLevel(s, a, i)}</div></div><span class="tag" style="background:${sj.color}">${sj.name}</span></div>`; }).join('') + '</div>';
      }
      c.innerHTML = head + list + `<button class="btn gold cgo">たたかう ▶</button>`;
      if (boss) $('.cbsp', c).append(MQ.enemyCanvas(MQ.BOSSES[s], 4, true));
      else c.querySelectorAll('.csp').forEach(d => { const en = MQ.enemyFor(s, a, +d.dataset.i); const cv2 = MQ.enemyCanvas(en, 3); if (!P.dex.includes(en.id)) cv2.style.filter = 'brightness(0)'; d.append(cv2); });
      $('.cgo', c).onclick = () => { MQ.sfx('select'); startArea(s, a); };
    }
    card();
  }

  // ---------- 闘い ----------
  let B = null; // いまの闘い
  function startArea(s, a) {
    P.hp = MQ.maxHp(P); P.gauge = P.gauge || 0;
    B = { s, a, i: 0, n: a === 4 ? 1 : CFG.areaEnemies, buff: {}, turn: 0 };
    battle();
  }
  function battle() {
    const { s, a, i } = B, boss = a === 4;
    MQ.bgm(boss ? 'boss' : 'battle');
    const en = MQ.enemyFor(s, a, i), lv = MQ.enemyLevel(s, a, i), es = MQ.enemyStats(lv, boss);
    Object.assign(B, { en, lv, es, ehp: es.hp, boss, hpAtStart: P.hp, subj: boss ? MQ.SUBJ_KEYS[0] : en.subj, buff: {} });
    const dots = boss ? '<span class="bossb">BOSS</span>' : [0, 1, 2].map(k => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('');
    const el = screen('battle', `
      <div class="bplate bhero">
        <div class="face" id="bface"></div>
        <div class="pin"><div class="nm">${esc(P.name)} <span class="lvb" id="plv">Lv${P.lv}</span></div>
          <div class="row2"><span class="lb">HP</span><div class="bar"><i id="php"></i></div><span class="num" id="phpt"></span></div>
          <div class="row2"><span class="lb w">技</span><div class="bar w" id="pgauge"><i></i></div><span class="num" id="pgt"></span></div></div>
      </div>
      <div class="bplate benemy">
        <div class="pin"><div class="nm"><span class="enm">${en.name}</span> <span class="lvb">Lv${lv}</span></div>
          <div class="row2"><span class="lb">HP</span><div class="bar"><i id="ehp"></i></div><span class="num" id="ehpt"></span></div></div>
        <div class="subjbig" id="esubj"></div>
      </div>
      <div class="areapill"><span>${boss ? '' : 'エリア' + (a + 1) + '　'}${MQ.AREA_NAMES[s][a]}</span><span class="edots">${dots}</span></div>
      <div class="buffs" id="buffs"></div>
      <div class="console"><div class="chint">どの むずかしさで こうげきする？</div></div>
      <div class="cmds" id="cmds"></div>
      <div class="side">
        <button class="btn" id="waza">技</button>
        <button class="btn" id="bagb">かばん</button>
        <button class="btn" id="flee">にげる</button>
      </div>
      <div class="win curtain" id="curtain"></div>
      <div class="fx" id="fx"></div>`);
    const bg = bgCanvas(MQ.STAGES[s].key, 128);
    const x = bg.getContext('2d'); x.fillStyle = 'rgba(0,0,0,.28)';
    [[62, 137, 26], [232, 138, boss ? 40 : 32]].forEach(([cx, cy, rw]) => { for (let dy = -3; dy <= 3; dy++) { const w = Math.round(rw * Math.sqrt(1 - dy * dy / 10)); x.fillRect(cx - w, cy + dy, w * 2, 1); } });
    el.prepend(bg);
    $('#bface').append(MQ.heroCanvas(P.costume, 6, 9));
    const hero = MQ.heroCanvas(P.costume, 10); hero.className = 'sp'; hero.id = 'hero'; hero.style.left = '150px'; hero.style.top = '350px';
    const sc = boss ? 15 : 13;
    const ec = MQ.enemyCanvas(en, sc, boss); ec.className = 'sp e'; ec.id = 'enemy';
    ec.style.left = (930 - ec.width * sc / 2) + 'px'; ec.style.top = (556 - ec.height * sc) + 'px';
    el.append(hero, ec);
    $('#waza').onclick = openWaza;
    $('#bagb').onclick = () => { MQ.sfx('select'); bagOverlay(); };
    $('#flee').onclick = () => confirmBox('にげると エリアの はじめから やりなおしです。にげますか？', 'にげる', () => { P.hp = MQ.maxHp(P); save(); B = null; map(); });
    refresh();
    if (i === 0 || boss) turnMsg(`${en.name}が あらわれた！`);
  }
  function turnMsg(t, ms) {
    const old = $('.turnmsg'); if (old) old.remove();
    const m = h(`<div class="win turnmsg">${t}</div>`); app.firstElementChild.append(m);
    setTimeout(() => m.remove(), ms || 1300);
  }
  const SUBJ_CH = { kokugo: '国', sansu: '算', rika: '理', shakai: '社' };
  function refresh() {
    const max = MQ.maxHp(P);
    const php = $('#php'); php.style.width = Math.max(0, P.hp / max * 100) + '%'; php.className = hpClass(P.hp, max);
    $('#phpt').textContent = `${Math.max(0, P.hp)}/${max}`;
    $('#plv').textContent = 'Lv' + P.lv;
    const g = $('#pgauge'); g.firstElementChild.style.width = Math.min(100, P.gauge) + '%'; g.classList.toggle('full', P.gauge >= 100);
    $('#pgt').textContent = P.waza.length ? (P.gauge >= 100 ? 'まんたん！' : P.gauge + '%') : 'まだ';
    const ehp = $('#ehp'); ehp.style.width = Math.max(0, B.ehp / B.es.hp * 100) + '%'; ehp.className = hpClass(B.ehp, B.es.hp);
    $('#ehpt').textContent = `${Math.max(0, B.ehp)}/${B.es.hp}`;
    const sj = MQ.SUBJ[B.subj], tg = $('#esubj');
    tg.innerHTML = `<b>${SUBJ_CH[B.subj]}</b><span>${sj.name}</span>`; tg.style.background = sj.color;
    // 技ボタン
    const wb = $('#waza');
    if (!P.waza.length) { wb.innerHTML = '技 <span class="pip">🔒 技の薬で</span>'; wb.classList.remove('ready'); }
    else if (P.gauge >= 100) { wb.innerHTML = '技 <span class="pip">つかえる！</span>'; wb.classList.add('ready'); }
    else { wb.innerHTML = `技 <span class="pip">あと ${100 - P.gauge}</span>`; wb.classList.remove('ready'); }
    const bf = []; const W = MQ.WAZA;
    for (const k of ['fire', 'double', 'guard', 'eye', 'stop']) if (B.buff[k]) bf.push(`<span>✦ ${W[k].name}</span>`);
    $('#buffs').innerHTML = bf.join('');
    // 武器のカード
    const names = ['かんたん', 'ふつう', 'むずかしい'], heights = [160, 186, 214], lens = [5, 8, 11], sz = [44, 52, 60];
    const cmds = $('#cmds'); cmds.innerHTML = '';
    names.forEach((nm, lvl) => {
      const d = MQ.playerDamage(P, B.es, lvl, B.buff), kill = d >= B.ehp;
      const stars = '★'.repeat(lvl + 1) + '<i>' + '★'.repeat(2 - lvl) + '</i>';
      const b = h(`<button class="wb lv${lvl} ${kill ? 'kill' : ''}" style="height:${heights[lvl]}px">${kill ? '<span class="badge">たおせる！</span>' : ''}
        <div class="face"><div class="wtop"><span class="stars">${stars}</span><span class="mul">×${lvl + 1}</span></div>
        <div class="wmid"><canvas style="width:${sz[lvl]}px;height:${sz[lvl]}px"></canvas><span class="dmg">${d}</span></div>
        <div class="wbot">${nm}<small>ダメージ</small></div></div></button>`);
      MQ.drawSword(b.querySelector('canvas'), lens[lvl]);
      b.onclick = () => ask(lvl);
      cmds.append(b);
    });
  }
  function pop(text, x, y, cls) {
    const p = h(`<div class="pop ${cls || ''}" style="left:${x}px;top:${y}px">${text}</div>`);
    app.firstElementChild.append(p); setTimeout(() => p.remove(), 900);
  }
  function anim(el, cls, ms) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms || 400); }
  // 斬る光（ななめの3本線）
  function slash(big) {
    const c = document.createElement('canvas'); c.width = 24; c.height = 24; const x = c.getContext('2d');
    for (const off of big ? [-5, 0, 5] : [-3, 3]) for (let t = 2; t < 22; t++) {
      const px = 22 - t + off, py = t; if (px < 0 || px > 23) continue;
      x.fillStyle = '#ffcc33'; x.fillRect(px - 1, py, 3, 1); x.fillStyle = '#ffffff'; x.fillRect(px, py, 1, 1);
    }
    c.className = 'slash'; c.style.left = '834px'; c.style.top = '300px';
    app.firstElementChild.append(c); setTimeout(() => c.remove(), 420);
  }
  function flash(color) { const f = $('#fx'); if (!f) return; f.style.background = color; anim(f, 'on', 360); }

  // 問題を出す
  function ask(level) {
    MQ.sfx('select');
    const q = MQ.nextQuestion(P, B.subj, level), sj = MQ.SUBJ[B.subj];
    B.q = q;
    const dmg = MQ.playerDamage(P, B.es, level, B.buff);
    const cur = $('#curtain');
    cur.innerHTML = `<div class="qhead" style="background:${sj.color}"><span class="qsub"><b>${SUBJ_CH[B.subj]}</b>${sj.name}</span><span class="qlv">${'★'.repeat(level + 1)} ${['かんたん', 'ふつう', 'むずかしい'][level]}</span><span class="qdmg">当たれば ${dmg}ダメージ</span></div>
      <div class="qt">${esc(q.text).replace(/\n/g, '<br>')}</div><div class="ans"></div><div class="feedback"></div>`;
    const ans = $('.ans', cur);
    let removed = 0;
    q.choices.forEach((c, idx) => {
      const b = h(`<button class="${c.t.length > 10 ? 'longer' : c.t.length > 5 ? 'long' : ''}"><b class="ak">${'アイウエ'[idx]}</b><span>${esc(c.t)}</span></button>`);
      if (B.buff.eye && !c.ok && removed < 2) { b.classList.add('gone'); removed++; }
      b.onclick = () => answer(q, c, b, level);
      ans.append(b);
    });
    B.buff.eye = false;
    app.firstElementChild.classList.add('q');
  }

  async function answer(q, c, btn, level) {
    const scr = app.firstElementChild;
    if (scr.classList.contains('busy')) return;
    scr.classList.add('busy');
    const st = P.stats; st.solved++;
    const bs = st.bySubj[q.subj] = st.bySubj[q.subj] || [0, 0]; bs[0]++;
    $('.ans').querySelectorAll('button').forEach(b => b.disabled = true);
    const cur = $('#curtain');
    if (c.ok) {
      st.correct++; bs[1]++; if (level === 2) st.hard++;
      btn.classList.add('ok'); MQ.sfx('ok');
      cur.append(h('<div class="stamp ok">正解！</div>'));
      await wait(650);
      scr.classList.remove('q');
      P.gauge = Math.min(100, P.gauge + MQ.gaugeGain(P, level));
      const dmg = MQ.playerDamage(P, B.es, level, { fire: B.buff.fire });
      const hits = B.buff.double ? 2 : 1;
      B.buff.fire = false; B.buff.double = false;
      await wait(150);
      for (let t = 0; t < hits; t++) {
        anim($('#hero'), 'dash', 360); await wait(180);
        MQ.sfx('hit'); slash(level === 2); anim($('#enemy'), 'shake', 320); anim($('#enemy'), 'flash', 300);
        if (level === 2) { flash('rgba(255,255,255,.75)'); anim(scr, 'quake', 320); }
        B.ehp -= dmg; pop(dmg, 880, 300, ['', 'mid', 'big'][level]);
        refresh(); await wait(480);
        if (B.ehp <= 0) break;
      }
      if (B.ehp <= 0) { scr.classList.remove('busy'); return win(); }
      await enemyTurn(false);
    } else {
      btn.classList.add('ng'); MQ.sfx('ng');
      const okBtn = [...$('.ans').children].find((b, i) => q.choices[i].ok);
      okBtn.classList.add('ok'); okBtn.append(h('<span class="mark">正しい答え</span>'));
      cur.append(h('<div class="stamp ng">ざんねん</div>'));
      $('.feedback').textContent = `正しい答えは「${q.choices.find(x => x.ok).t}」`;
      await wait(2300);
      scr.classList.remove('q');
      await wait(300);
      await enemyTurn(true);
    }
    scr.classList.remove('busy');
  }

  async function enemyTurn(wrong) {
    if (B.buff.stop) { B.buff.stop = false; turnMsg(`${B.en.name}は うごけない！`); refresh(); await wait(900); return afterEnemy(); }
    let d = MQ.enemyDamage(P, B.es, wrong);
    if (B.buff.guard) { d = Math.max(1, Math.ceil(d / 2)); B.buff.guard = false; }
    anim($('#enemy'), 'lunge', 360); await wait(180);
    MQ.sfx('hurt'); anim($('#hero'), 'shake', 320); anim($('#hero'), 'flash', 400);
    flash('rgba(255,40,40,.35)');
    P.hp -= d; pop(d, 220, 320, 'hurt'); if (wrong) turnMsg('まちがえたので つよい こうげき！', 1000);
    refresh(); await wait(500);
    if (P.hp <= 0) { P.hp = 0; return lose(); }
    afterEnemy();
  }
  function afterEnemy() {
    B.turn++;
    if (B.boss) { B.subj = MQ.SUBJ_KEYS[B.turn % 4]; turnMsg(`つぎは ${MQ.SUBJ[B.subj].name}の 問題！`, 1000); }
    refresh();
  }

  function win() {
    MQ.sfx('win');
    const ee = $('#enemy'); ee.style.animation = 'none'; ee.classList.add('fade');
    const rw = MQ.reward(B.lv);
    const beforeLv = P.lv, before = { atk: P.atk, def: P.def, hp: MQ.maxHp(P) };
    const up = MQ.addExp(P, rw.exp);
    P.coins += rw.coins;
    if (!P.dex.includes(B.en.id)) P.dex.push(B.en.id);
    const lines = [`けいけんち <b>+${rw.exp}</b>　　<span class="coin"></span>コイン <b>+${rw.coins}</b>`];
    if (up) lines.push(`<span class="up">レベルアップ！ Lv${beforeLv} → Lv${P.lv}</span>`, `<span class="up">最大HP +${MQ.maxHp(P) - before.hp}　攻撃 +${P.atk - before.atk}　防御 +${P.def - before.def}</span>`);
    lines.push(`<span class="muted">次のLvまで あと ${CFG.expNeed(P.lv) - P.exp}</span>`);
    const last = B.i + 1 >= B.n;
    save();
    setTimeout(() => {
      if (up) MQ.sfx('lvup');
      message(`${B.en.name}を たおした！`, lines, [[last ? (B.boss ? 'つぎへ' : 'エリア クリア！') : 'つぎの 敵へ ▶', () => {
        if (!last) { B.i++; return battle(); }
        areaClear();
      }]]);
    }, 700);
  }
  function areaClear() {
    const { s, a } = B;
    const first = P.cleared[s] <= a;
    if (first) P.cleared[s] = a + 1;
    P.hp = MQ.maxHp(P); B = null; selArea = null;
    save();
    if (a === 4) {
      MQ.sfx('lvup');
      const st = P.stats, rate = st.solved ? Math.round(st.correct / st.solved * 100) : 0;
      const lines = [`${MQ.STAGES[s].name}の ボスを たおした！`, `これまでに ${st.solved}問 とき、正解は ${st.correct}問（${rate}%）`, `むずかしい問題の 正解 ${st.hard}問`];
      if (s < 4 && first) lines.push(`<span class="up">つぎは「${MQ.STAGES[s + 1].name}」へ！</span>`);
      if (s === 4 && first) return message(`${MQ.STAGES[s].name} クリア！`, lines, [['つぎへ ▶', ending]]);
      viewStage = first && s < 4 ? s + 1 : s;
      return message(`${MQ.STAGES[s].name} クリア！`, lines, [['マップへ', map]]);
    }
    viewStage = s;
    message('エリア クリア！', ['HPが ぜんぶ 回復した。', a + 1 < 4 ? `エリア${a + 2}へ 行けるように なった！` : 'つぎは いよいよ ボス！'], [['マップへ', map]]);
  }
  function lose() {
    MQ.sfx('lose');
    const { s, a } = B;
    save();
    message('やられてしまった…', ['エリアの はじめから やりなおし。', 'けいけんち・コイン・薬は そのまま のこるよ。', '<span class="muted">ガチャで 薬を 引くと つよくなれる</span>'],
      [['もう一度', () => { startArea(s, a); }], ['マップへ', () => { P.hp = MQ.maxHp(P); save(); B = null; map(); }]]);
  }

  // 技
  function openWaza() {
    if (!P.waza.length) { MQ.sfx('ng'); turnMsg('技の薬で 技を おぼえよう'); return; }
    if (P.gauge < 100) { MQ.sfx('ng'); turnMsg('正解して 技ゲージを ためよう'); return; }
    MQ.sfx('select');
    const ov = overlay(`<div class="win box"><h2>どの技を つかう？</h2><div class="row" style="flex-direction:column;align-items:stretch;gap:12px" id="wl"></div>
      <div class="row" style="margin-top:20px"><button class="btn small" id="cl">やめる</button></div></div>`);
    P.waza.forEach(k => {
      const w = MQ.WAZA[k];
      const b = h(`<button class="btn" style="justify-content:space-between;text-align:left">${w.name}<span class="muted" style="font-size:20px">${w.desc}</span></button>`);
      b.onclick = () => { ov.remove(); useWaza(k); };
      $('#wl', ov).append(b);
    });
    $('#cl', ov).onclick = () => ov.remove();
  }
  function useWaza(k) {
    MQ.sfx('waza'); P.gauge = 0;
    if (k === 'heal') { const before = P.hp; P.hp = Math.min(MQ.maxHp(P), P.hp + Math.ceil(MQ.maxHp(P) / 2)); pop('+' + (P.hp - before), 200, 330, 'heal'); MQ.sfx('heal'); }
    else B.buff[k] = true;
    turnMsg(`${MQ.WAZA[k].name}！`);
    refresh();
  }

  // ---------- かばん ----------
  function itemRows(container, after) {
    const ids = Object.keys(MQ.ITEMS).filter(id => P.bag[id] > 0);
    if (!ids.length) { container.innerHTML = '<div class="empty">薬は まだ ない。<br>コインを ためて ガチャを 引こう。</div>'; return; }
    container.innerHTML = '';
    ids.forEach(id => {
      const it = MQ.ITEMS[id];
      const row = h(`<div class="item"><div class="px"></div><div class="tx"><span class="rankdot" style="background:${{ n: '#c9d3e0', r: '#8f7bff', s: '#ffcc33' }[it.rank]}"></span>${it.name}<small>${it.desc}</small></div><div class="ct">×${P.bag[id]}</div><button class="btn">つかう</button></div>`);
      row.querySelector('.px').append(MQ.potionCanvas(id, 4));
      row.querySelector('button').onclick = () => {
        const full = (id === 'heal' || id === 'heal2') && P.hp >= MQ.maxHp(P);
        if (full) { MQ.sfx('ng'); toast('HPは まんたん'); return; }
        P.bag[id]--; const msg = MQ.useItem(P, id, rand);
        MQ.sfx(id.startsWith('heal') ? 'heal' : 'lvup'); toast(msg); save(); after();
      };
      container.append(row);
    });
  }
  function statusHtml() {
    return `<div class="st">レベル<b>Lv${P.lv}</b></div>
      <div class="st">HP<b>${P.hp} / ${MQ.maxHp(P)}</b></div>
      <div class="st">攻撃力<b>${MQ.atkOf(P)}${MQ.atkOf(P) > P.atk ? `<small>（服+${MQ.atkOf(P) - P.atk}）</small>` : ''}</b></div>
      <div class="st">防御力<b>${MQ.defOf(P)}${MQ.defOf(P) > P.def ? `<small>（服+${MQ.defOf(P) - P.def}）</small>` : ''}</b></div>
      <div class="st">コスチューム<b>${(P.costumes || []).length}/${MQ.COSTUMES.length}</b></div>
      <div class="st">けいけんち<b>あと ${CFG.expNeed(P.lv) - P.exp}</b></div>
      <div class="st">コイン<b>${P.coins}</b></div>
      <div class="st">学年<b>${P.grade}年</b></div>
      <div class="st">といた問題<b>${P.stats.solved}問</b></div>
      <div class="st">むずかしい正解<b>${P.stats.hard}問</b></div>`;
  }
  function wazaHtml() {
    return MQ.WAZA_KEYS.map(k => P.waza.includes(k)
      ? `<div class="waza">${MQ.WAZA[k].name}<small>${MQ.WAZA[k].desc}</small></div>`
      : `<div class="waza lock">？？？<small>技の薬で おぼえる</small></div>`).join('') +
      (P.wazaBoost ? `<div class="waza" style="color:var(--waza)">技ゲージ たまりやすさ +${P.wazaBoost}</div>` : '');
  }
  function bag(back) {
    const el = screen('bagscr', `<div class="win bag"><h2>かばん・つよさ <button class="btn small" id="toc" style="margin-left:auto">きがえ ▶</button><button class="btn small" id="back" style="margin-left:0">◀ もどる</button></h2>
      <div class="bagcols"><div class="bagcol" style="flex:.95"><h3>つよさ</h3><div id="stat"></div></div>
      <div class="bagcol" style="flex:1.7"><h3>薬</h3><div id="items"></div></div>
      <div class="bagcol"><h3>おぼえた技</h3><div id="wz"></div></div></div></div>`);
    el.prepend(bgCanvas(MQ.STAGES[viewStage || 0].key, 128));
    const draw = () => { $('#stat').innerHTML = statusHtml(); $('#wz').innerHTML = wazaHtml(); itemRows($('#items'), draw); };
    draw();
    $('#back').onclick = () => { MQ.sfx('select'); back(); };
    $('#toc').onclick = () => { MQ.sfx('select'); closet(() => bag(back)); };
  }
  function bagOverlay() {
    const ov = overlay(`<div class="win box" style="width:760px;text-align:left"><h2>かばん <span class="muted" style="font-size:22px">（つかっても ターンは へらない）</span></h2>
      <div id="items" style="max-height:420px;overflow:auto"></div><div class="row" style="margin-top:20px"><button class="btn small" id="cl">とじる</button></div></div>`);
    const draw = () => { itemRows($('#items', ov), () => { draw(); refresh(); }); };
    draw();
    $('#cl', ov).onclick = () => ov.remove();
  }

  // ---------- ガチャ（2026-11-28 作りなおし） ----------
  function gacha() {
    MQ.bgm('gacha');
    const RK = MQ.RANKS;
    const el = screen('gachascr', `
      <div class="gsign"><span>ガチャ屋</span></div>
      <div class="coinbox gcoins" id="gcoin"><span id="coins">${P.coins}</span></div>
      <button class="btn small abs" id="back" style="left:24px;top:24px">◀ もどる</button>
      <div class="win oddtable2"><div class="ot">10コインで 1回</div>
        <div class="orow"><i style="background:${RK.n.color}"></i>ノーマル<b>70%</b></div><div class="osub">技・攻撃・守り・Lvアップの薬、コスチューム</div>
        <div class="orow"><i style="background:${RK.r.color}"></i>レア<b>25%</b></div><div class="osub">2段階アップの薬</div>
        <div class="orow"><i style="background:${RK.sr.color}"></i>スーパーレア<b>4%</b></div><div class="osub">3段階アップの薬</div>
        <div class="orow"><i class="rb"></i>スーパー<br>クラウンレア<b>1%</b></div><div class="osub">ぜんぶ +10</div>
        <div class="ocos">コスチューム ${(P.costumes || []).length} / ${MQ.COSTUMES.length}</div></div>
      <div class="gmachine" id="mc"></div>
      <button class="btn gold pullbtn2" id="pull">10コインで 1回 ひく</button>`);
    const bg = document.createElement('canvas'); bg.className = 'bg'; MQ.drawShopBG(bg); el.prepend(bg);
    $('#gcoin').prepend(MQ.spriteCanvas('coin', 4));
    const mcv = document.createElement('canvas'); MQ.drawMachine(mcv, 0, 0); mcv.style.width = (52 * 7) + 'px'; mcv.style.height = (66 * 7) + 'px';
    $('#mc').append(mcv);
    const upd = () => {
      $('#coins').textContent = P.coins; const pb = $('#pull'); if (!pb) return;
      pb.disabled = P.coins < CFG.gachaCost; pb.textContent = P.coins < CFG.gachaCost ? `あと ${CFG.gachaCost - P.coins}コイン` : '10コインで 1回 ひく';
      $('.ocos').textContent = `コスチューム ${(P.costumes || []).length} / ${MQ.COSTUMES.length}`;
    };
    upd();
    $('#back').onclick = () => { MQ.sfx('select'); map(); };
    let busy = false;
    $('#pull').onclick = async () => {
      if (busy || P.coins < CFG.gachaCost) return;
      busy = true;
      P.coins -= CFG.gachaCost;
      const g = MQ.rollGacha(rand, P);
      if (g.id === 'costume') P.costumes.push(g.cos); else P.bag[g.id] = (P.bag[g.id] || 0) + 1;
      save(); upd(); $('#pull').disabled = true;
      // ハンドルを回す → カプセルが ころがり出る
      MQ.sfx('gacha'); MQ.bgmDuck && MQ.bgmDuck();
      for (let f = 1; f <= 8; f++) { MQ.drawMachine(mcv, f, f); await wait(95); }
      MQ.drawMachine(mcv, 0, 0);
      const cap = MQ.capsuleCanvas(g.rank); cap.className = 'gcap'; el.append(cap);
      await wait(900);
      for (let k = 0; k < 3; k++) { anim(cap, 'shake', 300); MQ.sfx('select'); await wait(g.rank === 'n' ? 260 : 380); }
      const op = MQ.capsuleCanvas(g.rank, true); op.className = 'gcap open'; cap.replaceWith(op);
      MQ.sfx(g.rank === 'sr' ? 'r' : g.rank);
      if (g.rank === 's' || g.rank === 'sr') { const f = h('<div class="fx on" style="background:#fff;opacity:1"></div>'); el.append(f); setTimeout(() => f.remove(), 400); }
      await wait(350);
      op.remove();
      reveal(g);
      busy = false;
    };
    function reveal(g) {
      const it = MQ.ITEMS[g.id], cos = g.cos && MQ.COSTUMES.find(c => c.id === g.cos);
      const rname = { n: 'ノーマル', r: '★ レア ★', sr: '★★ スーパーレア ★★', s: '★★★ スーパークラウンレア ★★★' }[g.rank];
      let title, desc, extra = '';
      if (g.id === 'costume') { title = 'コスチューム「' + cos.name + '」'; desc = MQ.bonusText(cos) + '<br>きがえで いつでも 着られるよ'; extra = '<button class="btn gold" id="wear">すぐ 着る</button>'; }
      else if (g.dup) { title = it.name; desc = `「${cos.name}」は もう 持っていたので<br>かわりに 回復の薬を もらったよ`; }
      else { title = it.name; desc = it.desc + '<br>かばんに 入れたよ'; }
      const rv = h(`<div class="reveal ${g.rank}"><div class="light"></div><div class="rank">${rname}</div>
        <div class="pot"></div><div class="win box"><b>${title}</b><span>${desc}</span></div>
        <div class="row">${extra}<button class="btn" id="again">もう1回</button><button class="btn" id="ok">とじる</button></div></div>`);
      rv.querySelector('.pot').append(g.id === 'costume' ? MQ.heroCanvas(g.cos, 11) : MQ.potionCanvas(g.id, 16));
      if (g.rank === 's' || g.rank === 'sr') for (let i = 0; i < 14; i++) rv.append(h(`<i class="spark" style="left:${200 + Math.random() * 780}px;top:${120 + Math.random() * 520}px;animation-delay:${(Math.random() * 0.8).toFixed(2)}s"></i>`));
      el.append(rv);
      rv.querySelector('#again').disabled = P.coins < CFG.gachaCost;
      rv.querySelector('#again').onclick = () => { rv.remove(); upd(); $('#pull').click(); };
      rv.querySelector('#ok').onclick = () => { rv.remove(); upd(); };
      const w = rv.querySelector('#wear'); if (w) w.onclick = () => { P.costume = g.cos; P.hp = Math.min(P.hp, MQ.maxHp(P)); save(); MQ.sfx('lvup'); w.disabled = true; w.textContent = '着た！'; };
    }
  }

  // ---------- きがえ（コスチューム） ----------
  function closet(back) {
    let pick = P.costume;
    const el = screen('closetscr', `<div class="win bag"><h2>きがえ <span class="muted" style="font-size:22px">コスチュームを 着ると 見た目が かわって 少し 強くなる</span><button class="btn small" id="back">◀ もどる</button></h2>
      <div class="bagcols"><div class="bagcol cpreview"><div class="cstage" id="cst"></div><div class="cnm" id="cnm"></div><div class="cbn" id="cbn"></div>
        <button class="btn gold" id="wear">着る</button></div>
        <div class="bagcol" style="flex:2"><div class="cgrid" id="cg"></div></div></div></div>`);
    el.prepend(bgCanvas('shiro', 128));
    const draw = () => {
      const c = MQ.COSTUMES.find(x => x.id === pick);
      $('#cst').innerHTML = ''; $('#cst').append(MQ.heroCanvas(pick, 11));
      $('#cnm').textContent = c ? c.name : 'いつもの 服';
      $('#cbn').textContent = c ? MQ.bonusText(c) : 'おまけ なし';
      const wear = $('#wear'); wear.disabled = pick === P.costume; wear.textContent = pick === P.costume ? '着ている' : '着る';
      const g = $('#cg'); g.innerHTML = '';
      [null].concat(MQ.COSTUMES.map(x => x.id)).forEach(id => {
        const have = id === null || P.costumes.includes(id);
        const cell = h(`<button class="ccell ${id === pick ? 'sel' : ''} ${id === P.costume ? 'on' : ''} ${have ? '' : 'lock'}"></button>`);
        if (have) { cell.append(MQ.heroCanvas(id, 3)); cell.append(h(`<span>${id ? MQ.COSTUMES.find(x => x.id === id).name : 'いつもの服'}</span>`)); }
        else cell.append(h('<b>？</b>'), h('<span>ガチャで 出る</span>'));
        cell.onclick = () => { if (!have) { MQ.sfx('ng'); return; } MQ.sfx('select'); pick = id; draw(); };
        g.append(cell);
      });
    };
    draw();
    $('#wear').onclick = () => { P.costume = pick; P.hp = Math.min(P.hp, MQ.maxHp(P)); save(); MQ.sfx('lvup'); draw(); };
    $('#back').onclick = () => { MQ.sfx('select'); back(); };
  }

  // ---------- 図鑑 ----------
  function dex() {
    const el = screen('dexscr', `<div class="win bag"><h2>モンスター図鑑 <span class="muted" style="font-size:24px" id="ct"></span><button class="btn small" id="back">◀ もどる</button></h2><div class="dexgrid" id="g"></div></div>`);
    el.prepend(bgCanvas('shiro', 128));
    const all = [];
    MQ.STAGES.forEach((st, s) => { MQ.ENEMIES[s].forEach(e => all.push([e, false, s])); all.push([MQ.BOSSES[s], true, s]); });
    let n = 0;
    all.forEach(([e, boss, s]) => {
      const seen = P.dex.includes(e.id); if (seen) n++;
      const c = h(`<div class="dexcell"></div>`);
      if (seen) {
        const cv = MQ.enemyCanvas(e, boss ? 4 : 5, boss); c.append(cv);
        c.append(h(`<div>${e.name}</div>`), h(`<div class="muted" style="font-size:16px">${st(s)}・${boss ? '4教科' : MQ.SUBJ[e.subj].name}</div>`));
      } else c.append(h(`<div class="q">？</div>`), h(`<div class="muted" style="font-size:16px">${st(s)}${boss ? 'のボス' : ''}</div>`));
      $('#g').append(c);
    });
    function st(s) { return MQ.STAGES[s].name; }
    $('#ct').textContent = `${n} / ${all.length}`;
    $('#back').onclick = () => { MQ.sfx('select'); map(); };
  }

  // ---------- 設定 ----------
  function settings() {
    const el = screen('setscr', `<div class="win panel"><h2>設定</h2>
      <div class="setrow"><span class="lbl">学年</span>${[3, 4, 5, 6].map(g => `<button class="btn ${P.grade === g ? 'gold' : ''}" data-g="${g}" style="width:130px">${g}年</button>`).join('')}</div>
      <div class="setrow"><span class="lbl">効果音</span><button class="btn" id="snd">${MQ.soundOn ? 'ON' : 'OFF'}</button></div>
      <div class="setrow"><span class="lbl">BGM</span><button class="btn" id="bgm">${MQ.bgmOn ? 'ON' : 'OFF'}</button></div>
      <div class="setrow"><span class="lbl">記録</span><button class="btn" id="del">この記録を けす</button></div>
      <div style="display:flex;gap:20px;margin-top:40px"><button class="btn small" id="back">◀ マップへ</button><button class="btn small" id="ttl" style="margin-left:auto">タイトルへ</button></div></div>`);
    el.prepend(bgCanvas('shiro', 150));
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { P.grade = +b.dataset.g; save(); MQ.sfx('select'); settings(); });
    $('#snd').onclick = e => { MQ.setSound(!MQ.soundOn); e.target.textContent = MQ.soundOn ? 'ON' : 'OFF'; MQ.sfx('select'); };
    $('#bgm').onclick = e => { MQ.setBgm(!MQ.bgmOn); e.target.textContent = MQ.bgmOn ? 'ON' : 'OFF'; MQ.sfx('select'); };
    $('#del').onclick = () => confirmBox(`「${esc(P.name)}」の 記録を けしますか？`, 'けす', () => confirmBox('ほんとうに けしますか？ もとに もどせません。', 'けす', () => { store.slots[slotNo] = null; P = null; viewStage = null; try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} title(); }));
    $('#back').onclick = () => { MQ.sfx('select'); map(); };
    $('#ttl').onclick = () => { MQ.sfx('select'); viewStage = null; selArea = null; title(); };
  }

  // ---------- エンディング ----------
  function ending() {
    MQ.bgm('ending');
    P.ended = true; save(); MQ.sfx('lvup');
    const st = P.stats, rate = st.solved ? Math.round(st.correct / st.solved * 100) : 0;
    const subjLines = MQ.SUBJ_KEYS.map(k => { const v = st.bySubj[k] || [0, 0]; return `${MQ.SUBJ[k].name} ${v[1]}/${v[0]}問`; }).join('　');
    const el = screen('endscr', `<div class="ending"><h1>まちに へいわが もどった！</h1>
      <div class="win box">${esc(P.name)}の ぼうけん　Lv${P.lv}<br>といた問題 ${st.solved}問（正解 ${rate}%）<br>${subjLines}<br>むずかしい問題の 正解 ${st.hard}問</div>
      <div class="row" style="display:flex;gap:20px"><button class="btn gold" id="m">マップへ</button><button class="btn" id="t">タイトルへ</button></div></div>`);
    el.prepend(bgCanvas('machi', 150));
    const hero = MQ.heroCanvas(P.costume, 8); hero.className = 'sp'; hero.style.left = '120px'; hero.style.top = '560px'; el.append(hero);
    $('#m').onclick = () => { viewStage = 4; map(); };
    $('#t').onclick = () => { viewStage = null; title(); };
  }

  // ---------- 重ねる画面 ----------
  function overlay(html) { const ov = h(`<div class="ov">${html}</div>`); app.firstElementChild.append(ov); return ov; }
  function message(title, lines, buttons) {
    const ov = overlay(`<div class="win box"><h2>${title}</h2><div class="lines">${lines.join('<br>')}</div><div class="row"></div></div>`);
    buttons.forEach(([t, fn], i) => { const b = h(`<button class="btn ${i === 0 ? 'gold' : ''}">${t}</button>`); b.onclick = () => { MQ.sfx('select'); ov.remove(); fn(); }; $('.row', ov).append(b); });
    return ov;
  }
  function confirmBox(text, yes, fn) {
    const ov = overlay(`<div class="win box"><div class="lines">${text}</div><div class="row"><button class="btn" id="no">やめる</button><button class="btn gold" id="yes">${yes}</button></div></div>`);
    $('#no', ov).onclick = () => { MQ.sfx('select'); ov.remove(); };
    $('#yes', ov).onclick = () => { MQ.sfx('select'); ov.remove(); fn(); };
  }
  function toast(t) { app.querySelectorAll('.toast').forEach(x => x.remove()); const m = h(`<div class="win turnmsg toast" style="z-index:30">${t}</div>`); app.firstElementChild.append(m); setTimeout(() => m.remove(), 1500); }

  // 確認用
  window.__mq = { get P() { return P; }, get B() { return B; }, map, title, battle: () => B && battle(), save };
  title();
})();
