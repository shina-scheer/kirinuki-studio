/* 右パネル：プロパティ */
(function () {
  const U = VE.util, el = U.el;
  const I = (VE.inspector = { tabs: {}, binds: [] });
  let root, bodyEl;
  const P = () => VE.project;
  const live = (o = {}) => { VE.player.requestRender(); if (o.tl) VE.timeline.render(); };
  const commit = () => VE.project.commit();

  I.init = () => {
    root = document.getElementById('inspector');
    VE.bus.on('project', () => I.render());
    VE.bus.on('select', () => I.render());
    VE.bus.on('time', U.debounce(() => { const c = P().selected(); if (c && c.keyframes && c.keyframes.length) I.render(); else I.refreshValues(); }, 60));
  };

  // ── コントロール ──
  const row = (label, ...ctrl) => el('div', { class: 'prow' }, el('label', {}, label), el('div', { class: 'pctrl' }, ...ctrl));
  const slider = (label, get, set, o = {}) => {
    const { min = 0, max = 1, step = 0.01, toUI = (v) => v, fromUI = (v) => v, unit = '', tl = false, dec = 0 } = o;
    const r = el('input', { type: 'range', min, max, step });
    const n = el('input', { type: 'number', min, max, step, class: 'num' });
    const upd = () => { const v = toUI(get()); r.value = v; n.value = (+v).toFixed(dec); };
    upd(); I.binds.push(upd);
    r.oninput = () => { set(fromUI(+r.value)); n.value = (+r.value).toFixed(dec); live({ tl }); };
    r.onchange = commit;
    n.onchange = () => { const v = U.clamp(+n.value, min, max); set(fromUI(v)); r.value = v; live({ tl }); commit(); };
    r.ondblclick = () => { if (o.def != null) { set(o.def); upd(); live({ tl }); commit(); } };
    return row(label, r, n, unit ? el('span', { class: 'unit' }, unit) : null);
  };
  const color = (label, get, set) => {
    const v = get();
    const inp = el('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(v) ? v : '#ffffff' });
    inp.oninput = () => { set(inp.value); live(); }; inp.onchange = commit;
    return label ? row(label, inp) : inp;
  };
  const select = (label, opts, get, set, o = {}) => {
    const s = el('select', {}, opts.map(([v, l, style]) => el('option', { value: v, style }, l)));
    s.value = get(); s.onchange = () => { set(s.value); live(o); commit(); };
    return label ? row(label, s) : s;
  };
  const toggle = (label, get, set) => {
    const b = el('input', { type: 'checkbox' }); b.checked = !!get();
    b.onchange = () => { set(b.checked); live(); commit(); };
    return el('label', { class: 'tog' }, b, el('span', {}, label));
  };
  const btns = (...b) => el('div', { class: 'row-btns' }, ...b);
  const btn = (txt, fn, cls) => el('button', { class: cls, onclick: fn }, txt);
  const sec = (title, ...kids) => el('div', { class: 'psec' }, title ? el('h4', {}, title) : null, ...kids);
  const grid = (items, cur, onPick, cls = '') => el('div', { class: 'pick-grid ' + cls }, items.map(([v, l]) => el('button', { class: v === cur ? 'active' : '', onclick: () => onPick(v) }, l)));

  I.refreshValues = () => I.binds.forEach((f) => { try { f(); } catch (e) {} });
  I.focusText = () => setTimeout(() => { I.showTab('テキスト'); const ta = root.querySelector('textarea'); if (ta) { ta.focus(); ta.select(); } }, 30);
  I.showTab = (name) => { const c = P().selected(); if (!c) return; I.tabs[c.type] = name; I.render(); };

  const TYPE_NAME = { video: '動画', image: '画像', text: 'テキスト', sticker: 'ステッカー', audio: 'オーディオ', se: '効果音', effect: 'エフェクト', filter: 'フィルター' };
  const tabsFor = (c) => {
    const isMain = c.trackId === 'main';
    const hasNext = isMain && VE.project.mainClips().indexOf(c) < VE.project.mainClips().length - 1;
    switch (c.type) {
      case 'video': return ['基本', '調整', 'アニメ', '速度', '音声', 'マスク', ...(hasNext ? ['トランジション'] : [])];
      case 'image': return ['基本', '調整', 'アニメ', 'マスク', ...(hasNext ? ['トランジション'] : [])];
      case 'text': return ['テキスト', '基本', 'アニメ'];
      case 'sticker': return ['基本', 'アニメ'];
      case 'audio': case 'se': return ['音声', '速度'];
      case 'effect': return ['エフェクト'];
      case 'filter': return ['フィルター'];
    }
    return [];
  };

  I.render = () => {
    if (!root || !VE.project.data) return;
    const scroll = bodyEl ? bodyEl.scrollTop : 0;
    I.binds = []; root.innerHTML = '';
    const c = P().selected();
    if (!c) { root.append(el('div', { class: 'insp-head' }, el('b', {}, 'プロジェクト設定'))); bodyEl = el('div', { class: 'insp-body' }); root.append(bodyEl); projectPanel(); bodyEl.scrollTop = scroll; return; }
    const tabs = tabsFor(c);
    let tab = I.tabs[c.type]; if (!tabs.includes(tab)) tab = I.tabs[c.type] = tabs[0];
    root.append(el('div', { class: 'insp-head' }, el('b', {}, TYPE_NAME[c.type]), el('span', { class: 'meta' }, `${U.fmt(c.start)} ・ ${U.fmtDur(c.duration)}`),
      el('button', { class: 'x', title: '選択解除 (Esc)', onclick: () => VE.project.select(null) }, '✕')));
    root.append(el('div', { class: 'insp-tabs' }, tabs.map((t) => el('button', { class: t === tab ? 'active' : '', onclick: () => { I.tabs[c.type] = t; I.render(); } }, t))));
    bodyEl = el('div', { class: 'insp-body' }); root.append(bodyEl);
    ({ 基本: basic, 調整: adjust, アニメ: anim, 速度: speed, 音声: audio, マスク: mask, トランジション: transition, テキスト: text, エフェクト: effect, フィルター: filterClip })[tab](c);
    bodyEl.scrollTop = scroll;
  };
  const add = (...n) => bodyEl.append(...n);

  // ── プロジェクト ──
  function projectPanel() {
    const D = VE.project.data;
    const name = el('input', { type: 'text', value: D.name }); name.onchange = () => { D.name = name.value; commit(); VE.app.syncTop(); };
    add(sec('基本', row('名前', name),
      row('アスペクト比', grid(Object.keys(VE.ASPECTS).map((a) => [a, a]), D.aspect, (a) => VE.app.setAspect(a), 'ratio'))));
    add(sec('キャンバス背景',
      row('種類', grid([['blur', 'ぼかし'], ['color', 'カラー']], D.background.mode, (m) => { D.background.mode = m; commit(); })),
      D.background.mode === 'color' ? color('色', () => D.background.color, (v) => (D.background.color = v)) : el('p', { class: 'hint' }, 'メイン映像をぼかして余白を埋めます。'),
      D.background.mode === 'color' ? el('div', { class: 'swatches' }, ['#000000', '#ffffff', '#ff4d6d', '#ffd60a', '#22c55e', '#2f6bff', '#8b5cf6', '#1f2937'].map((cc) => el('button', { style: { background: cc }, onclick: () => { D.background.color = cc; commit(); } }))) : null));
    const dur = VE.project.duration();
    add(sec('情報', el('div', { class: 'kv' }, el('span', {}, '長さ'), el('b', {}, U.fmt(dur)), el('span', {}, '解像度'), el('b', {}, `${D.width}×${D.height}`), el('span', {}, 'クリップ数'), el('b', {}, D.clips.length + ''))));
    add(sec('ショートカット', el('div', { class: 'keys' }, [
      ['Space', '再生／一時停止'], ['Ctrl+B / S', '分割'], ['Delete', '削除'], ['Ctrl+D', '複製'], ['Ctrl+C / V', 'コピー／貼り付け'],
      ['Ctrl+Z / Shift+Z', '元に戻す／やり直し'], ['Q / W', '左側／右側を削除'], ['← →', '1フレーム移動（Shift: 1秒）'], ['Home / End', '先頭／末尾へ'], ['T', 'テキスト追加'], ['+ / -', 'タイムライン拡大／縮小'], ['Esc', '選択解除'],
    ].map(([k, v]) => el('div', {}, el('kbd', {}, k), el('span', {}, v))))));
  }

  // ── 基本（トランスフォーム + キーフレーム） ──
  function basic(c) {
    const tl = () => U.clamp(VE.state.time - c.start, 0, c.duration);
    const g = (k) => () => VE.project.transformAt(c, tl())[k];
    const s = (k) => (v) => VE.project.setProp(c, k, v, tl());
    const inClip = VE.state.time >= c.start && VE.state.time <= c.start + c.duration;
    const kf = c.keyframes || [], atKf = VE.project.kfAt(c, tl());
    const kfBar = el('div', { class: 'kfbar' },
      btn('◀', () => { const p = kf.filter((k) => k.t < tl() - 0.02).pop(); if (p) VE.player.seek(c.start + p.t); }),
      el('button', { class: 'kfbtn' + (atKf ? ' on' : ''), disabled: !inClip, title: '現在位置にキーフレームを追加／削除', onclick: () => { VE.project.toggleKeyframe(c, tl()); commit(); } }, atKf ? '◆ キーフレーム削除' : '◇ キーフレーム追加'),
      btn('▶', () => { const n = kf.find((k) => k.t > tl() + 0.02); if (n) VE.player.seek(c.start + n.t); }),
      el('span', { class: 'meta' }, kf.length ? `${kf.length}個` : ''));
    add(sec('キーフレーム', kfBar, kf.length ? el('p', { class: 'hint' }, 'キーフレームがある場合、値を変えると現在位置に自動でキーフレームが追加されます。') : el('p', { class: 'hint' }, '位置・拡大・回転・不透明度を時間で変化させられます。'),
      kf.length ? btns(btn('すべてのキーフレームを削除', () => { Object.assign(c.transform, VE.project.transformAt(c, tl())); c.keyframes = []; commit(); })) : null));
    add(sec('トランスフォーム',
      slider('拡大縮小', g('scale'), s('scale'), { min: 1, max: 500, step: 1, toUI: (v) => v * 100, fromUI: (v) => v / 100, unit: '%', def: 1 }),
      slider('位置 X', g('x'), s('x'), { min: -150, max: 150, step: 0.5, toUI: (v) => v * 100, fromUI: (v) => v / 100, dec: 1, def: 0 }),
      slider('位置 Y', g('y'), s('y'), { min: -150, max: 150, step: 0.5, toUI: (v) => v * 100, fromUI: (v) => v / 100, dec: 1, def: 0 }),
      slider('回転', g('rotation'), s('rotation'), { min: -180, max: 180, step: 1, unit: '°', def: 0 }),
      slider('不透明度', g('opacity'), s('opacity'), { min: 0, max: 100, step: 1, toUI: (v) => v * 100, fromUI: (v) => v / 100, unit: '%', def: 1 }),
      btns(btn('中央に配置', () => { s('x')(0); s('y')(0); commit(); }), btn('リセット', () => { c.keyframes = []; c.transform = VE.project.newTransform(c.trackId === 'main' || c.type === 'text' || c.type === 'sticker' ? 1 : 0.6); commit(); }),
        (c.type === 'video' || c.type === 'image') ? btn('画面いっぱい', () => { const m = VE.media.get(c.mediaId), D = VE.project.data; if (!m) return; s('scale')(Math.max(D.width / m.w, D.height / m.h) / Math.min(D.width / m.w, D.height / m.h)); s('x')(0); s('y')(0); commit(); }) : null),
      btns(btn('⇋ 左右反転', () => { c.flipX = !c.flipX; commit(); }, c.flipX ? 'on' : ''), btn('⇵ 上下反転', () => { c.flipY = !c.flipY; commit(); }, c.flipY ? 'on' : ''))));
    add(sec('合成', select('描画モード', Object.entries(VE.BLEND_NAMES), () => c.blend || 'normal', (v) => (c.blend = v))));
    if (c.type === 'sticker' && c.sticker.kind === 'emoji') {
      add(sec('絵文字を変更', el('div', { class: 'emoji-grid small' }, Object.values(VE.STICKERS.emoji).flat().slice(0, 60).map((e) => el('button', { class: 'emoji', onclick: () => { c.sticker.value = e; commit(); } }, e)))));
    }
  }

  // ── 調整 ──
  function adjust(c) {
    const f = c.filter && c.filter.id ? VE.FILTERS.byId[c.filter.id] : null;
    add(sec('フィルター', f ? el('div', { class: 'cur' }, el('b', {}, f.name), btn('外す', () => { c.filter.id = null; commit(); })) : el('p', { class: 'hint' }, 'なし（左の「フィルター」タブから選択）'),
      f ? slider('強さ', () => c.filter.intensity, (v) => (c.filter.intensity = v), { min: 0, max: 100, step: 1, toUI: (v) => v * 100, fromUI: (v) => v / 100, unit: '%', def: 1 }) : null,
      btns(btn('フィルター一覧を開く', () => VE.library.show('filter')))));
    const a = c.adjust || (c.adjust = VE.project.defaultAdjust());
    const S = (label, k, min = -100, max = 100) => slider(label, () => a[k], (v) => (a[k] = v), { min, max, step: 1, toUI: (v) => v * 100, fromUI: (v) => v / 100, def: 0 });
    add(sec('調整', S('明るさ', 'brightness'), S('コントラスト', 'contrast'), S('彩度', 'saturation'), S('色温度', 'temperature'), S('色合い', 'tint'), S('色相', 'hue'),
      S('フェード', 'fade', 0, 100), S('ビネット', 'vignette', 0, 100), S('ぼかし', 'blur', 0, 100),
      btns(btn('調整をリセット', () => { c.adjust = VE.project.defaultAdjust(); commit(); }))));
  }

  // ── アニメ ──
  function anim(c) {
    const kind = I.animKind || 'in';
    const isText = c.type === 'text';
    add(el('div', { class: 'subtabs' }, [['in', '入場'], ['out', '退場'], ['loop', c.type === 'text' || c.type === 'sticker' ? 'ループ' : 'コンボ']].map(([k, l]) =>
      el('button', { class: k === kind ? 'active' : '', onclick: () => { I.animKind = k; I.render(); } }, l, c.anim && c.anim[k] ? ' ●' : ''))));
    const list = (kind === 'in' ? VE.ANIM.IN : kind === 'out' ? VE.ANIM.OUT : VE.ANIM.LOOP).filter((a) => isText || !a.text);
    const cur = c.anim[kind] ? c.anim[kind].id : null;
    const preview = () => {
      if (kind === 'in') VE.player.playRange(c.start, c.start + Math.min(c.duration, (c.anim.in ? c.anim.in.dur : 0.5) + 0.4));
      else if (kind === 'out') { const d = c.anim.out ? c.anim.out.dur : 0.5; VE.player.playRange(Math.max(c.start, c.start + c.duration - d - 0.4), c.start + c.duration - 0.001); }
      else VE.player.playRange(c.start, c.start + Math.min(c.duration, 3));
    };
    const pick = (id) => {
      if (!id) c.anim[kind] = null;
      else if (kind === 'loop') c.anim.loop = { id, speed: (c.anim.loop && c.anim.loop.speed) || 1 };
      else c.anim[kind] = { id, dur: (c.anim[kind] && c.anim[kind].dur) || Math.min(kind === 'in' && isText ? 0.8 : 0.5, c.duration / 2) };
      commit(); if (id) preview();
    };
    if (c.anim[kind]) {
      if (kind === 'loop') add(sec(null, slider('速度', () => c.anim.loop.speed, (v) => (c.anim.loop.speed = v), { min: 0.1, max: 4, step: 0.1, dec: 1, unit: 'x', def: 1 })));
      else add(sec(null, slider('長さ', () => c.anim[kind].dur, (v) => (c.anim[kind].dur = v), { min: 0.1, max: Math.max(0.2, Math.min(10, c.duration)), step: 0.05, dec: 2, unit: '秒' })));
      add(btns(btn('▶ プレビュー', preview)));
    }
    add(el('div', { class: 'anim-grid' }, el('button', { class: !cur ? 'active' : '', onclick: () => pick(null) }, el('i', {}, '⊘'), el('span', {}, 'なし')),
      list.map((a) => el('button', { class: a.id === cur ? 'active' : '', title: a.name, onclick: () => pick(a.id) }, el('i', {}, a.text ? 'あ' : '◎'), el('span', {}, a.name)))));
  }

  // ── 速度 ──
  function speed(c) {
    add(sec('標準速度',
      slider('速度', () => c.speed || 1, (v) => VE.ops.setSpeed(c, v), { min: -2, max: 2, step: 0.01, toUI: (v) => Math.log(v) / Math.log(4), fromUI: (v) => +Math.pow(4, v).toFixed(2), tl: true }),
      el('div', { class: 'speed-read' }, el('b', {}, `${(c.speed || 1).toFixed(2)}x`), el('span', {}, ` 長さ ${U.fmtDur(c.duration)}`)),
      btns(...[0.25, 0.5, 1, 1.5, 2, 3, 5].map((v) => btn(v + 'x', () => { VE.ops.setSpeed(c, v); commit(); }, Math.abs((c.speed || 1) - v) < 0.001 ? 'on' : '')))));
    add(el('p', { class: 'hint' }, '速度を変えると、音声のピッチも変化します。'));
  }

  // ── 音声 ──
  function audio(c) {
    add(sec('音量',
      slider('音量', () => (c.volume == null ? 1 : c.volume), (v) => (c.volume = v), { min: 0, max: 200, step: 1, toUI: (v) => v * 100, fromUI: (v) => v / 100, unit: '%', def: 1, tl: true }),
      btns(btn(c.volume === 0 ? '🔊 ミュート解除' : '🔇 ミュート', () => { c.volume = c.volume === 0 ? 1 : 0; commit(); }))));
    add(sec('フェード',
      slider('フェードイン', () => c.fadeIn || 0, (v) => (c.fadeIn = v), { min: 0, max: Math.min(10, c.duration), step: 0.1, dec: 1, unit: '秒' }),
      slider('フェードアウト', () => c.fadeOut || 0, (v) => (c.fadeOut = v), { min: 0, max: Math.min(10, c.duration), step: 0.1, dec: 1, unit: '秒' })));
    if (c.type === 'video') add(sec('音声分離', el('p', { class: 'hint' }, '動画の音声を別のオーディオクリップに分離します。'), btns(btn('音声を分離', () => VE.ops.detachAudio(c)))));
    if (c.type === 'se') add(sec('効果音', select('種類', VE.SOUNDS.list.map((s) => [s.id, `${s.cat}｜${s.name}`]), () => c.soundId, async (v) => { const b = await VE.SOUNDS.get(v); c.soundId = v; c.duration = b.duration / (c.speed || 1); c.in = 0; commit(); })));
  }

  // ── マスク ──
  function mask(c) {
    const m = c.mask || (c.mask = { type: 'none', size: 0.8, feather: 0, invert: false, rotation: 0 });
    add(el('div', { class: 'pick-grid mask' }, VE.MASKS.map(([v, l]) => el('button', { class: m.type === v ? 'active' : '', onclick: () => { m.type = v; commit(); } }, l))));
    if (m.type !== 'none') {
      add(sec(null,
        slider('サイズ', () => m.size, (v) => (m.size = v), { min: 5, max: 200, step: 1, toUI: (v) => v * 100, fromUI: (v) => v / 100, unit: '%' }),
        slider('ぼかし', () => m.feather, (v) => (m.feather = v), { min: 0, max: 100, step: 1, toUI: (v) => v * 100, fromUI: (v) => v / 100 }),
        m.type === 'linear' || m.type === 'mirror' ? slider('角度', () => m.rotation || 0, (v) => (m.rotation = v), { min: -180, max: 180, step: 1, unit: '°' }) : null,
        toggle('反転', () => m.invert, (v) => (m.invert = v))));
    }
  }

  // ── トランジション ──
  function transition(c) {
    const cur = c.transition ? c.transition.id : null;
    if (c.transition) add(sec(null, el('div', { class: 'cur' }, el('b', {}, VE.TRANSITIONS.byId[cur].name), btn('外す', () => { c.transition = null; commit(); })),
      slider('長さ', () => c.transition.dur, (v) => (c.transition.dur = v), { min: 0.1, max: 3, step: 0.05, dec: 2, unit: '秒' }),
      btns(btn('▶ プレビュー', () => { const b = c.start + c.duration; VE.player.playRange(Math.max(0, b - c.transition.dur / 2 - 0.5), b + c.transition.dur / 2 + 0.5); }), btn('すべてに適用', () => VE.ops.transitionAll(cur)))));
    add(el('div', { class: 'anim-grid' }, VE.TRANSITIONS.list.map((t) => el('button', { class: t.id === cur ? 'active' : '', onclick: () => { VE.ops.applyTransition(c, t.id); commit(); const b = c.start + c.duration; VE.player.playRange(Math.max(0, b - c.transition.dur / 2 - 0.5), b + c.transition.dur / 2 + 0.5); } }, el('i', {}, '⧓'), el('span', {}, t.name)))));
  }

  // ── テキスト ──
  function text(c) {
    const tx = c.text;
    const ta = el('textarea', { rows: 3 }); ta.value = tx.content;
    ta.oninput = () => { tx.content = ta.value; live(); VE.timeline.render(); };
    ta.onchange = commit;
    add(sec('テキスト', ta));
    const fontSel = select(null, VE.FONTS.map((f) => [f.f, f.n, `font-family:"${f.f}"`]), () => tx.font, (v) => { tx.font = v; VE.ensureFont(v); });
    fontSel.style.fontFamily = `"${tx.font}"`;
    add(sec('フォント', fontSel,
      slider('サイズ', () => tx.size, (v) => (tx.size = v), { min: 8, max: 300, step: 1 }),
      row('色', color(null, () => tx.color, (v) => (tx.color = v)), el('div', { class: 'swatches inline' }, ['#ffffff', '#000000', '#ffe600', '#ff2d2d', '#ff5fa2', '#2f6bff', '#22c55e', '#ff9f1c'].map((cc) => el('button', { style: { background: cc }, onclick: () => { tx.color = cc; commit(); } })))),
      btns(btn('B 太字', () => { tx.bold = !tx.bold; commit(); }, tx.bold ? 'on' : ''), btn('I 斜体', () => { tx.italic = !tx.italic; commit(); }, tx.italic ? 'on' : ''),
        ...[['left', '左揃え'], ['center', '中央'], ['right', '右揃え']].map(([a, l]) => btn(l, () => { tx.align = a; commit(); }, tx.align === a ? 'on' : ''))),
      slider('文字間隔', () => tx.letterSpacing || 0, (v) => (tx.letterSpacing = v), { min: -20, max: 80, step: 1, def: 0 }),
      slider('行間', () => tx.lineHeight || 1.25, (v) => (tx.lineHeight = v), { min: 0.7, max: 3, step: 0.05, dec: 2, def: 1.25 })));
    // スタイルプリセット
    const sg = el('div', { class: 'style-mini' });
    VE.TEXT_STYLES.forEach((st) => {
      const t2 = Object.assign(U.clone(VE.TEXT_DEFAULT), { content: 'Aa', font: tx.font, size: 50, bold: true }); VE.applyTextStyle(t2, st.s);
      const cv = el('canvas', { width: 72, height: 46 }); VE.renderer.textThumb(cv, t2);
      sg.append(el('button', { title: st.name, onclick: () => { VE.applyTextStyle(tx, st.s); commit(); } }, cv));
    });
    add(sec('スタイルプリセット', sg));
    // 縁取り
    const strokes = tx.strokes || (tx.strokes = []);
    add(sec('縁取り',
      ...strokes.map((st, i) => el('div', { class: 'stroke-row' }, color(null, () => st.color, (v) => (st.color = v)),
        slider(`線${i + 1}`, () => st.width, (v) => (st.width = v), { min: 0, max: 30, step: 0.5, dec: 1 }),
        btn('✕', () => { strokes.splice(i, 1); commit(); }, 'mini'))),
      strokes.length < 3 ? btns(btn('＋ 縁取りを追加', () => { strokes.push({ color: strokes.length ? '#ffffff' : '#000000', width: strokes.length ? (strokes[0].width || 6) + 6 : 6 }); commit(); })) : null));
    const part = (title, key, build) => {
      const o = tx[key] || (tx[key] = U.clone(VE.TEXT_DEFAULT[key]));
      return sec(null, el('div', { class: 'part-head' }, toggle(title, () => o.on, (v) => { o.on = v; commit(); })), o.on ? build(o) : null);
    };
    add(part('影', 'shadow', (o) => el('div', {}, row('色', color(null, () => o.color, (v) => (o.color = v))),
      slider('不透明度', () => o.alpha, (v) => (o.alpha = v), { min: 0, max: 100, step: 1, toUI: (v) => v * 100, fromUI: (v) => v / 100 }),
      slider('ぼかし', () => o.blur, (v) => (o.blur = v), { min: 0, max: 60, step: 1 }),
      slider('距離 X', () => o.x, (v) => (o.x = v), { min: -40, max: 40, step: 1 }), slider('距離 Y', () => o.y, (v) => (o.y = v), { min: -40, max: 40, step: 1 }))));
    add(part('背景', 'bg', (o) => el('div', {}, row('色', color(null, () => o.color, (v) => (o.color = v))),
      slider('不透明度', () => o.alpha, (v) => (o.alpha = v), { min: 0, max: 100, step: 1, toUI: (v) => v * 100, fromUI: (v) => v / 100 }),
      slider('角丸', () => o.radius, (v) => (o.radius = v), { min: 0, max: 80, step: 1 }),
      slider('余白 横', () => o.padX, (v) => (o.padX = v), { min: 0, max: 80, step: 1 }), slider('余白 縦', () => o.padY, (v) => (o.padY = v), { min: 0, max: 60, step: 1 }))));
    add(part('グラデーション', 'gradient', (o) => el('div', {}, row('色1 / 色2', color(null, () => o.c1, (v) => (o.c1 = v)), color(null, () => o.c2, (v) => (o.c2 = v))),
      slider('角度', () => o.angle, (v) => (o.angle = v), { min: 0, max: 360, step: 1, unit: '°' }))));
    add(part('グロー（発光）', 'glow', (o) => el('div', {}, row('色', color(null, () => o.color, (v) => (o.color = v))), slider('強さ', () => o.blur, (v) => (o.blur = v), { min: 1, max: 80, step: 1 }))));
  }

  // ── エフェクトクリップ ──
  function effect(c) {
    const cats = VE.EFFECTS.cats;
    add(sec('エフェクト', select(null, cats.flatMap((cat) => VE.EFFECTS.list.filter((f) => f.cat === cat).map((f) => [f.id, `${cat}｜${f.name}`])), () => c.effectId, (v) => (c.effectId = v), { tl: true }),
      slider('強さ', () => (c.intensity == null ? 0.6 : c.intensity), (v) => (c.intensity = v), { min: 0, max: 100, step: 1, toUI: (v) => v * 100, fromUI: (v) => v / 100, unit: '%' }),
      slider('速度', () => c.speed || 1, (v) => (c.speed = v), { min: 0.1, max: 4, step: 0.1, dec: 1, unit: 'x', def: 1 }),
      btns(btn('▶ プレビュー', () => VE.player.playRange(c.start, c.start + c.duration)), btn('エフェクト一覧', () => VE.library.show('effect')))));
    add(el('p', { class: 'hint' }, 'エフェクトトラックのクリップは、その時間の画面全体に適用されます。'));
  }
  function filterClip(c) {
    add(sec('フィルター', select(null, VE.FILTERS.list.map((f) => [f.id, `${f.cat}｜${f.name}`]), () => c.filterId, (v) => (c.filterId = v), { tl: true }),
      slider('強さ', () => (c.intensity == null ? 1 : c.intensity), (v) => (c.intensity = v), { min: 0, max: 100, step: 1, toUI: (v) => v * 100, fromUI: (v) => v / 100, unit: '%' }),
      btns(btn('フィルター一覧', () => VE.library.show('filter')))));
  }
})();
