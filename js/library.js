/* 左パネル：素材ライブラリ */
(function () {
  const U = VE.util;
  const LB = (VE.library = { tab: 'media', sub: {} });
  const TABS = [
    ['media', '🎞', 'メディア'], ['audio', '🎵', 'オーディオ'], ['text', 'T', 'テキスト'], ['sticker', '😀', 'ステッカー'],
    ['effect', '✨', 'エフェクト'], ['transition', '⧓', 'トランジション'], ['filter', '🎨', 'フィルター'],
  ];
  let nav, body, thumbR, sampleCanvas, sampleCanvas2;

  LB.init = () => {
    nav = document.getElementById('libTabs'); body = document.getElementById('libBody');
    TABS.forEach(([id, ic, nm]) => nav.append(U.el('button', { 'data-tab': id, onclick: () => LB.show(id) }, U.el('span', { class: 'ic' }, ic), U.el('span', { class: 'nm' }, nm))));
    thumbR = new VE.Renderer();
    VE.bus.on('media', () => { if (LB.tab === 'media' || (LB.tab === 'audio' && LB.sub.audio === 'import')) LB.render(); });
    VE.bus.on('mysounds', () => { if (LB.tab === 'audio' && LB.sub.audio === 'se') LB.render(); });
    VE.bus.on('fontloaded', U.debounce(() => { if (LB.tab === 'text') LB.render(); }, 300));
    VE.bus.on('select', () => { if (['filter', 'transition'].includes(LB.tab)) markActive(); });
    VE.bus.on('previewEnd', () => body.querySelectorAll('.playing').forEach((b) => b.classList.remove('playing')));
    LB.show('media');
  };
  LB.show = (tab) => { LB.tab = tab; nav.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab)); LB.render(); };
  LB.render = () => { const st = body.scrollTop; body.innerHTML = ''; ({ media, audio, text, sticker, effect, transition, filter })[LB.tab](); body.scrollTop = st; };

  const dragPayload = (node, payload) => {
    node.draggable = true;
    node.addEventListener('dragstart', (e) => { e.dataTransfer.setData('application/x-ve', JSON.stringify(payload)); e.dataTransfer.effectAllowed = 'copy'; });
  };
  const chips = (key, list, def) => {
    const cur = LB.sub[key] || def; LB.sub[key] = cur;
    return U.el('div', { class: 'chips' }, list.map(([v, l]) => U.el('button', { class: v === cur ? 'chip active' : 'chip', onclick: () => { LB.sub[key] = v; LB.render(); } }, l)));
  };
  const section = (title, ...kids) => U.el('div', { class: 'lib-sec' }, title ? U.el('h4', {}, title) : null, ...kids);
  const card = (o) => {
    const c = U.el('div', { class: 'card' + (o.cls ? ' ' + o.cls : ''), title: o.title || o.name, onclick: o.onclick },
      o.thumb, U.el('div', { class: 'card-name' }, o.name),
      o.add ? U.el('button', { class: 'card-add', title: 'タイムラインに追加', onclick: (e) => { e.stopPropagation(); o.add(); } }, '+') : null);
    if (o.payload) dragPayload(c, o.payload);
    if (o.id) c.dataset.id = o.id;
    return c;
  };
  const sample = () => {
    if (!sampleCanvas) { sampleCanvas = document.createElement('canvas'); sampleCanvas.width = 192; sampleCanvas.height = 120; VE.drawScene(sampleCanvas.getContext('2d'), 192, 120); }
    return sampleCanvas;
  };
  const sample2 = () => {
    if (!sampleCanvas2) {
      sampleCanvas2 = document.createElement('canvas'); sampleCanvas2.width = 192; sampleCanvas2.height = 120;
      const x = sampleCanvas2.getContext('2d'), g = x.createLinearGradient(0, 0, 192, 120); g.addColorStop(0, '#ff6ec4'); g.addColorStop(1, '#7873f5');
      x.fillStyle = g; x.fillRect(0, 0, 192, 120); x.font = '900 46px "Dela Gothic One", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('B', 96, 62);
    }
    return sampleCanvas2;
  };
  const sampleA = () => {
    if (!LB._sa) { const c = document.createElement('canvas'); c.width = 192; c.height = 120; const x = c.getContext('2d'); x.drawImage(sample(), 0, 0); x.font = '900 46px "Dela Gothic One", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 6; x.strokeText('A', 96, 62); x.fillText('A', 96, 62); LB._sa = c; }
    return LB._sa;
  };

  // ── メディア ──
  function media() {
    const drop = U.el('div', { class: 'importzone', onclick: () => document.getElementById('fileInput').click() },
      U.el('div', { class: 'big' }, '＋'), U.el('div', {}, 'メディアを読み込む'), U.el('small', {}, '動画・画像・音声をクリックで選択、またはドラッグ＆ドロップ'));
    body.append(drop);
    const items = VE.media.list().filter((m) => !m.gen || m.gen.startsWith('sample'));
    if (items.length) {
      const grid = U.el('div', { class: 'grid media-grid' });
      items.forEach((m) => {
        const thumb = U.el('div', { class: 'thumb' + (m.type === 'audio' ? ' audio' : '') });
        if (m.thumb) thumb.style.backgroundImage = `url(${m.thumb})`; else thumb.textContent = m.type === 'audio' ? '♪' : '…';
        if (m.type !== 'image') thumb.append(U.el('span', { class: 'dur' }, U.fmtDur(m.duration)));
        const c = card({ name: m.name, thumb, payload: { kind: 'media', id: m.id }, title: `${m.name}\nクリックでメイントラックに追加／ドラッグでタイムラインに配置` });
        c.onclick = () => m.ready && VE.project.addMediaClip(m.id, m.type === 'audio' ? 'audio' : 'main');
        const acts = U.el('div', { class: 'card-acts' });
        if (m.type !== 'audio') acts.append(U.el('button', { title: 'オーバーレイ（ピクチャインピクチャ）として追加', onclick: (e) => { e.stopPropagation(); VE.project.addMediaClip(m.id, 'overlay'); } }, 'PiP'));
        acts.append(U.el('button', { title: 'ライブラリから削除', onclick: (e) => { e.stopPropagation(); VE.media.remove(m.id); } }, '✕'));
        c.append(acts);
        if (!m.ready) c.classList.add('loading');
        grid.append(c);
      });
      body.append(section(`読み込み済み（${items.length}）`, grid));
    }
    const sg = U.el('div', { class: 'grid swatch-grid' });
    VE.media.SAMPLES.forEach(([kind, val, name]) => {
      const cv = document.createElement('canvas'); cv.width = 96; cv.height = 96; VE.media.drawSample(cv, kind, val);
      const c = card({ name, thumb: U.el('div', { class: 'thumb' }, cv), title: `${name}（クリックでメイントラックに追加）` });
      c.onclick = () => { const it = VE.media.addSample(kind, val, name); VE.project.addMediaClip(it.id, 'main'); };
      c.append(U.el('div', { class: 'card-acts' }, U.el('button', { title: 'オーバーレイとして追加', onclick: (e) => { e.stopPropagation(); const it = VE.media.addSample(kind, val, name); VE.project.addMediaClip(it.id, 'overlay'); } }, 'PiP')));
      sg.append(c);
    });
    body.append(section('サンプル素材（背景・カラー）', sg));
  }

  // ── オーディオ ──
  const playBtn = (getBuf) => {
    const b = U.el('button', { class: 'play', title: '試聴' }, '▶');
    b.onclick = async (e) => {
      e.stopPropagation();
      if (b.classList.contains('playing')) { VE.audioEngine.stopPreview(); b.classList.remove('playing'); return; }
      body.querySelectorAll('.playing').forEach((x) => x.classList.remove('playing'));
      b.classList.add('loading'); const buf = await getBuf(); b.classList.remove('loading');
      if (VE.player.playing) VE.player.pause();
      VE.audioEngine.preview(buf); b.classList.add('playing');
    };
    return b;
  };
  function audio() {
    body.append(chips('audio', [['bgm', '🎼 BGM'], ['se', '🔔 効果音'], ['import', '📁 読み込み']], 'bgm'));
    const sub = LB.sub.audio;
    if (sub === 'bgm') {
      body.append(U.el('p', { class: 'hint' }, 'すべてブラウザ内で自動生成されるオリジナル曲です（著作権フリー）。'));
      const list = U.el('div', { class: 'alist' });
      VE.BGM.list.forEach((b) => {
        const row = U.el('div', { class: 'arow' }, playBtn(() => VE.BGM.get(b.id)),
          U.el('div', { class: 'ainfo' }, U.el('b', {}, b.name), U.el('small', {}, `${b.desc} ・ ${b.bpm}BPM ・ ${U.fmtDur(VE.BGM.durationOf(b.id))}`)),
          U.el('button', { class: 'add', title: '再生ヘッド位置に追加', onclick: () => VE.ops.addBgm(b.id) }, '+'));
        dragPayload(row, { kind: 'bgm', id: b.id });
        list.append(row);
      });
      body.append(list);
    } else if (sub === 'se') {
      const MY = VE.SOUNDS.MY;
      const cats = VE.SOUNDS.cats.filter((c) => c !== MY);
      body.append(chips('secat', [['all', 'すべて'], [MY, '⭐ ' + MY], ...cats.map((c) => [c, c])], 'all'));
      const isMy = LB.sub.secat === MY;
      if (isMy) {
        const zone = U.el('div', { class: 'importzone small', onclick: () => VE.mySounds.pick() },
          U.el('div', {}, '＋ 効果音ファイルを追加（複数OK）'), U.el('small', {}, 'MP3 / WAV / M4A / OGG など ・ ここにドラッグ＆ドロップもできます'));
        zone.ondragover = (e) => { e.preventDefault(); e.stopPropagation(); zone.classList.add('over'); };
        zone.ondragleave = () => zone.classList.remove('over');
        zone.ondrop = (e) => { e.preventDefault(); e.stopPropagation(); zone.classList.remove('over'); VE.mySounds.importFiles(e.dataTransfer.files); };
        body.append(zone, U.el('p', { class: 'hint' }, '自分で用意した効果音を登録して、どのプロジェクトからでも使えます。音はこのブラウザの中にだけ保存され、サーバーや他の人には送られません。素材サイトの音は、そのサイトの利用規約を確認して使ってください。'));
        if (!VE.SOUNDS.mine().length) body.append(U.el('p', { class: 'hint' }, 'まだ登録された効果音はありません。'));
      }
      const list = U.el('div', { class: 'alist' });
      const q = U.el('input', { type: 'search', class: 'lib-search', placeholder: '効果音を検索（例：パンチ、ドン、クリック）', value: LB.seq || '' });
      const filt = () => { const v = (LB.seq = q.value.trim()); list.querySelectorAll('.arow').forEach((r) => (r.style.display = !v || r.dataset.k.includes(v) ? '' : 'none')); };
      q.oninput = filt;
      body.append(q);
      VE.SOUNDS.list.filter((s) => LB.sub.secat === 'all' || s.cat === LB.sub.secat).forEach((s) => {
        const row = U.el('div', { class: 'arow' }, playBtn(() => VE.SOUNDS.get(s.id)),
          U.el('div', { class: 'ainfo' }, U.el('b', {}, s.name), U.el('small', {}, `${s.cat} ・ ${s.dur.toFixed(1)}s${s.url ? ' ・ 録音素材' : ''}`)),
          s.mine ? U.el('button', { class: 'mini', title: '名前を変更', onclick: (e) => { e.stopPropagation(); const n = prompt('効果音の名前', s.name); if (n && n.trim()) VE.mySounds.rename(s.id, n.trim()); } }, '✎') : null,
          s.mine ? U.el('button', { class: 'mini', title: 'マイ効果音から削除', onclick: (e) => { e.stopPropagation(); VE.mySounds.remove(s.id); } }, '🗑') : null,
          U.el('button', { class: 'add', title: '再生ヘッド位置に追加', onclick: () => VE.ops.addSound(s.id) }, '+'));
        row.dataset.k = s.name + s.cat;
        dragPayload(row, { kind: 'se', id: s.id });
        list.append(row);
      });
      body.append(list);
      filt();
      body.append(U.el('p', { class: 'lib-credit' }, '録音素材の一部は Kenney（www.kenney.nl）の CC0 素材を使用しています。'));
    } else {
      body.append(U.el('div', { class: 'importzone small', onclick: () => document.getElementById('fileInput').click() }, U.el('div', {}, '＋ 音声ファイルを読み込む'), U.el('small', {}, 'MP3 / WAV / M4A / OGG など')));
      const list = U.el('div', { class: 'alist' });
      VE.media.list().filter((m) => m.type === 'audio').forEach((m) => {
        const row = U.el('div', { class: 'arow' }, playBtn(async () => m.buffer),
          U.el('div', { class: 'ainfo' }, U.el('b', {}, m.name), U.el('small', {}, U.fmtDur(m.duration))),
          U.el('button', { class: 'add', onclick: () => VE.project.addMediaClip(m.id, 'audio') }, '+'));
        dragPayload(row, { kind: 'media', id: m.id });
        list.append(row);
      });
      body.append(list);
    }
  }

  // ── テキスト ──
  function text() {
    body.append(U.el('button', { class: 'bigbtn', onclick: () => { VE.ops.addText(); VE.inspector.focusText(); } }, 'T＋ デフォルトテキストを追加'));
    body.append(chips('text', [['tpl', 'テンプレート'], ['style', 'スタイル']], 'tpl'));
    if (LB.sub.text === 'tpl') {
      body.append(chips('tplcat', [['all', 'すべて'], ...VE.TEXT_TEMPLATE_CATS.map((c) => [c, c])], 'all'));
      const grid = U.el('div', { class: 'grid tpl-grid' });
      VE.TEXT_TEMPLATES.filter((t) => LB.sub.tplcat === 'all' || t.cat === LB.sub.tplcat).forEach((t) => {
        const cv = document.createElement('canvas'); cv.width = 240; cv.height = 130;
        thumbR.textThumb(cv, t.text);
        const th = U.el('div', { class: 'thumb dark' }, cv);
        const c = card({ name: t.name, thumb: th, payload: { kind: 'tpl', id: t.id }, onclick: () => VE.ops.addText(t), title: `${t.name}（クリックで追加／ドラッグで配置）` });
        let raf = null, t0 = 0;
        c.onmouseenter = () => {
          t0 = performance.now();
          const fake = { duration: 2.2, anim: t.anim };
          const tick = () => {
            const tt = ((performance.now() - t0) / 1000) % 2.6;
            const s = VE.ANIM.newState(), x = cv.getContext('2d');
            x.clearRect(0, 0, cv.width, cv.height);
            const L = thumbR.layoutText(x, t.text, 1), k = Math.min((cv.width * 0.9) / L.boxW, (cv.height * 0.82) / L.boxH, 1.4);
            if (tt < 2.2) {
              VE.ANIM.apply(s, fake, tt, { W: cv.width / k, H: cv.height / k, S: 1, w: L.boxW, h: L.boxH, dur: 2.2, fs: L.fs, n: L.n });
              x.save(); x.translate(cv.width / 2 + s.x * k, cv.height / 2 + s.y * k); x.rotate(s.rot); x.scale(k * s.sx, k * s.sy);
              x.globalAlpha = U.clamp(s.alpha, 0, 1); if (s.blur > 0.5) x.filter = `blur(${s.blur * k * 0.5}px)`;
              thumbR.drawText(x, L, t.text, s, 1); x.restore();
            }
            raf = requestAnimationFrame(tick);
          };
          tick();
        };
        c.onmouseleave = () => { cancelAnimationFrame(raf); thumbR.textThumb(cv, t.text); };
        grid.append(c);
      });
      body.append(grid);
    } else {
      body.append(U.el('p', { class: 'hint' }, '選択中のテキストにスタイルを適用します（未選択なら新規作成）。'));
      const grid = U.el('div', { class: 'grid style-grid' });
      VE.TEXT_STYLES.forEach((st) => {
        const tx = Object.assign(U.clone(VE.TEXT_DEFAULT), { content: 'あAa', font: 'M PLUS Rounded 1c', size: 56 }); VE.applyTextStyle(tx, st.s);
        const cv = document.createElement('canvas'); cv.width = 150; cv.height = 90; thumbR.textThumb(cv, tx);
        grid.append(card({ name: st.name, thumb: U.el('div', { class: 'thumb dark' }, cv), payload: { kind: 'style', id: st.id }, onclick: () => LB.applyStyle(st) }));
      });
      body.append(grid);
    }
  }
  LB.applyStyle = (st) => {
    let c = VE.project.selected();
    if (!c || c.type !== 'text') { c = VE.ops.addText(); }
    VE.applyTextStyle(c.text, st.s); VE.project.commit();
  };

  // ── ステッカー ──
  function sticker() {
    const cats = [['shape', '図形・ラベル'], ...Object.keys(VE.STICKERS.emoji).map((k) => [k, k])];
    body.append(chips('stk', cats, 'shape'));
    const cat = LB.sub.stk;
    if (cat === 'shape') {
      const grid = U.el('div', { class: 'grid stk-grid' });
      VE.STICKERS.shapes.forEach((s) => {
        const cv = document.createElement('canvas'); cv.width = 120; cv.height = 90; const x = cv.getContext('2d');
        const h = Math.min(70, 100 / (s.a || 1)), w = h * (s.a || 1);
        x.translate(60, 45); s.draw(x, w, h);
        grid.append(card({ name: s.name, thumb: U.el('div', { class: 'thumb dark' }, cv), payload: { kind: 'sticker', sk: 'shape', id: s.id }, onclick: () => VE.ops.addSticker('shape', s.id) }));
      });
      body.append(grid);
    } else {
      const grid = U.el('div', { class: 'emoji-grid' });
      VE.STICKERS.emoji[cat].forEach((e) => {
        const b = U.el('button', { class: 'emoji', title: 'クリックで追加／ドラッグで配置', onclick: () => VE.ops.addSticker('emoji', e) }, e);
        dragPayload(b, { kind: 'sticker', sk: 'emoji', id: e });
        grid.append(b);
      });
      body.append(grid);
    }
  }

  // ── エフェクト ──
  function effect() {
    body.append(chips('fxcat', [['all', 'すべて'], ...VE.EFFECTS.cats.map((c) => [c, c])], 'all'));
    body.append(U.el('p', { class: 'hint' }, 'クリックで再生ヘッド位置に追加（エフェクトクリップ選択中は差し替え）。ホバーでプレビュー。'));
    const grid = U.el('div', { class: 'grid fx-grid' });
    VE.EFFECTS.list.filter((f) => LB.sub.fxcat === 'all' || f.cat === LB.sub.fxcat).forEach((f) => {
      const cv = document.createElement('canvas'); cv.width = 160; cv.height = 100;
      const paint = (t) => {
        const x = cv.getContext('2d');
        thumbR.ctx = x; thumbR.W = 160; thumbR.H = 100; thumbR.S = 100 / 720 * 1.6; thumbR.t = t;
        x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none';
        x.drawImage(sample(), 0, 0, 160, 100);
        try { f.apply(x, 160, 100, t, 0.8, 1, thumbR, 3); } catch (e) {}
        x.restore();
      };
      paint(0.9);
      const c = card({ name: f.name, thumb: U.el('div', { class: 'thumb' }, cv), payload: { kind: 'effect', id: f.id }, onclick: () => {
        const s = VE.project.selected();
        if (s && s.type === 'effect') { s.effectId = f.id; VE.project.commit(); } else VE.ops.addEffect(f.id);
      } });
      let raf, t0;
      c.onmouseenter = () => { t0 = performance.now(); const tick = () => { paint(((performance.now() - t0) / 1000) % 3); raf = requestAnimationFrame(tick); }; tick(); };
      c.onmouseleave = () => { cancelAnimationFrame(raf); paint(0.9); };
      grid.append(c);
    });
    body.append(grid);
  }

  // ── トランジション ──
  function transition() {
    const s = VE.project.selected();
    const info = s && s.trackId === 'main' ? (VE.project.mainClips().indexOf(s) < VE.project.mainClips().length - 1 ? '選択中のクリップと次のクリップの間に適用されます。' : '最後のクリップにはトランジションを付けられません。') : 'メイントラックのクリップを選択するか、クリップ間の「+」をクリックしてください。';
    body.append(U.el('p', { class: 'hint' }, info));
    body.append(U.el('div', { class: 'row-btns' },
      U.el('button', { onclick: () => { const c = VE.project.selected(); if (c && c.transition) { c.transition = null; VE.project.commit(); markActive(); } } }, 'トランジションを外す'),
      U.el('button', { onclick: () => { const c = VE.project.selected(); const id = c && c.transition ? c.transition.id : 'dissolve'; VE.ops.transitionAll(id); VE.toast('すべてのクリップ間に適用しました'); } }, 'すべてに適用')));
    const cats = [...new Set(VE.TRANSITIONS.list.map((t) => t.cat))];
    body.append(chips('trcat', [['all', 'すべて'], ...cats.map((c) => [c, c])], 'all'));
    const grid = U.el('div', { class: 'grid fx-grid' });
    VE.TRANSITIONS.list.filter((t) => LB.sub.trcat === 'all' || t.cat === LB.sub.trcat).forEach((tr) => {
      const cv = document.createElement('canvas'); cv.width = 160; cv.height = 100;
      const paint = (p) => {
        const x = cv.getContext('2d');
        const A = thumbR.cv('trA', 160, 100), B = thumbR.cv('trB', 160, 100);
        A.getContext('2d').drawImage(sampleA(), 0, 0, 160, 100); B.getContext('2d').drawImage(sample2(), 0, 0, 160, 100);
        thumbR.ctx = x; thumbR.W = 160; thumbR.H = 100; thumbR.S = 0.22;
        x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none';
        x.fillStyle = '#000'; x.fillRect(0, 0, 160, 100);
        try { tr.draw(x, A, B, p, 160, 100, thumbR); } catch (e) {}
        x.restore();
      };
      paint(0.38);
      const c = card({ name: tr.name, id: tr.id, thumb: U.el('div', { class: 'thumb' }, cv), onclick: () => applyTransition(tr.id) });
      let raf, t0;
      c.onmouseenter = () => { t0 = performance.now(); const tick = () => { const ph = ((performance.now() - t0) / 1000) % 2; paint(ph < 0.3 ? 0 : ph > 1.5 ? 1 : (ph - 0.3) / 1.2); raf = requestAnimationFrame(tick); }; tick(); };
      c.onmouseleave = () => { cancelAnimationFrame(raf); paint(0.38); };
      grid.append(c);
    });
    body.append(grid); markActive();
  }
  const applyTransition = (id) => {
    let c = VE.project.selected();
    const mains = VE.project.mainClips();
    if (!c || c.trackId !== 'main') {
      const t = VE.state.time; let best = null, bd = 1e9;
      mains.slice(0, -1).forEach((m) => { const d = Math.abs(m.start + m.duration - t); if (d < bd) { bd = d; best = m; } });
      c = best;
    }
    if (!c) return VE.toast('メイントラックにクリップを2つ以上並べてください');
    if (!VE.ops.applyTransition(c, id)) return VE.toast('最後のクリップにはトランジションを付けられません');
    VE.project.select(c.id); VE.project.commit(); markActive();
    const d = Math.min(c.transition.dur, c.duration, mains[mains.indexOf(c) + 1].duration), b = c.start + c.duration;
    VE.player.playRange(Math.max(0, b - d / 2 - 0.5), b + d / 2 + 0.5);
  };

  // ── フィルター ──
  function filter() {
    body.append(U.el('p', { class: 'hint' }, '動画・画像クリップ選択中はそのクリップに適用。未選択ならフィルタークリップとして追加します（＋ボタンで常にクリップ追加）。'));
    body.append(chips('flcat', [['all', 'すべて'], ...VE.FILTERS.cats.map((c) => [c, c])], 'all'));
    const grid = U.el('div', { class: 'grid fx-grid' });
    const none = U.el('canvas', { width: 160, height: 100 }); none.getContext('2d').drawImage(sample(), 0, 0, 160, 100);
    grid.append(card({ name: 'なし', id: '', thumb: U.el('div', { class: 'thumb' }, none), onclick: () => applyFilter(null) }));
    VE.FILTERS.list.filter((f) => LB.sub.flcat === 'all' || f.cat === LB.sub.flcat).forEach((f) => {
      const cv = document.createElement('canvas'); cv.width = 160; cv.height = 100;
      const fake = VE.project.makeClip('image', { filter: { id: f.id, intensity: 1 } });
      const x = cv.getContext('2d'); x.filter = VE.filterCss(f, 1) || 'none'; x.drawImage(sample(), 0, 0, 160, 100); x.filter = 'none';
      thumbR.W = 160; thumbR.H = 100; thumbR.S = 0.22; thumbR.bounds[fake.id] = { cx: 80, cy: 50, w: 160, h: 100, rot: 0 };
      thumbR.postColor(x, fake);
      grid.append(card({ name: f.name, id: f.id, thumb: U.el('div', { class: 'thumb' }, cv), payload: { kind: 'filter', id: f.id }, onclick: () => applyFilter(f.id), add: () => VE.ops.addFilterClip(f.id) }));
    });
    body.append(grid); markActive();
  }
  const applyFilter = (id) => {
    const c = VE.project.selected();
    if (c && (c.type === 'video' || c.type === 'image')) { c.filter = { id, intensity: c.filter && c.filter.intensity != null ? c.filter.intensity : 1 }; VE.project.commit(); markActive(); return; }
    if (c && c.type === 'filter') { if (id) { c.filterId = id; VE.project.commit(); markActive(); } return; }
    if (id) VE.ops.addFilterClip(id);
  };
  function markActive() {
    const c = VE.project.selected();
    let cur = null;
    if (LB.tab === 'filter') cur = c ? (c.type === 'filter' ? c.filterId : c.filter ? c.filter.id || '' : null) : null;
    if (LB.tab === 'transition') cur = c && c.transition ? c.transition.id : null;
    body.querySelectorAll('.card[data-id]').forEach((n) => n.classList.toggle('active', cur != null && n.dataset.id === cur));
  }

  // ドロップされたペイロードを追加
  LB.addPayload = (p, t, track) => {
    const P = VE.project, tid = track ? track.id : null;
    if (p.kind === 'media') {
      const m = VE.media.get(p.id); if (!m || !m.ready) return;
      if (m.type === 'audio') return P.addMediaClip(m.id, 'audio', t, track && track.kind === 'audio' ? tid : null);
      const onMain = !track || track.kind === 'main' || (!P.mainClips().length && (!track || track.kind !== 'visual'));
      return P.addMediaClip(m.id, onMain ? 'main' : 'overlay', t, track && track.kind === 'visual' ? tid : null);
    }
    if (p.kind === 'se') return VE.ops.addSound(p.id, t, tid);
    if (p.kind === 'bgm') return VE.ops.addBgm(p.id, t, tid);
    if (p.kind === 'tpl') return VE.ops.addText(VE.TEXT_TEMPLATES.find((x) => x.id === p.id), t, tid);
    if (p.kind === 'style') { const st = VE.TEXT_STYLES.find((x) => x.id === p.id); const c = VE.ops.addText(null, t, tid); VE.applyTextStyle(c.text, st.s); return P.commit(); }
    if (p.kind === 'sticker') return VE.ops.addSticker(p.sk, p.id, t, tid);
    if (p.kind === 'effect') return VE.ops.addEffect(p.id, t, tid);
    if (p.kind === 'filter') return VE.ops.addFilterClip(p.id, t, tid);
  };
})();
