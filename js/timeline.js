/* タイムライン */
(function () {
  const U = VE.util;
  const TL = (VE.timeline = { pps: 60, snap: true });
  const ROW_H = { main: 66, visual: 36, fx: 30, audio: 44 };
  const KIND_LABEL = { main: ['🎬', 'メイン'], visual: ['▣', 'レイヤー'], fx: ['✨', 'エフェクト'], audio: ['♪', 'オーディオ'] };
  const TYPE_ICON = { video: '🎞', image: '🖼', text: 'T', sticker: '😀', effect: '✨', filter: '🎨', audio: '♪', se: '🔔' };
  let el = {}, clipEls = new Map(), rows = [];

  TL.init = () => {
    const root = document.getElementById('timeline');
    root.innerHTML = `
      <div class="tl-toolbar">
        <button data-act="undo" title="元に戻す (Ctrl+Z)">↶</button>
        <button data-act="redo" title="やり直し (Ctrl+Shift+Z)">↷</button>
        <span class="sep"></span>
        <button data-act="split" title="分割 (Ctrl+B / S)">✂ 分割</button>
        <button data-act="trimLeft" title="再生ヘッドより左を削除 (Q)">⇤ 左を削除</button>
        <button data-act="trimRight" title="再生ヘッドより右を削除 (W)">⇥ 右を削除</button>
        <button data-act="duplicate" title="複製 (Ctrl+D)">⧉ 複製</button>
        <button data-act="freeze" title="フリーズフレーム">❄ フリーズ</button>
        <button data-act="delete" title="削除 (Delete)">🗑 削除</button>
        <span class="sep"></span>
        <button data-act="addText" title="テキスト追加 (T)">T＋ テキスト</button>
        <span class="flex"></span>
        <label class="chk" title="スナップ"><input type="checkbox" id="tlSnap" checked> 🧲 スナップ</label>
        <button data-act="zoomOut" title="縮小 (-)">－</button>
        <input type="range" id="tlZoom" min="0" max="100" value="45">
        <button data-act="zoomIn" title="拡大 (+)">＋</button>
        <button data-act="fit" title="全体を表示">⤢ 全体</button>
      </div>
      <div class="tl-body">
        <div class="tl-corner"></div>
        <div class="tl-ruler"><canvas></canvas></div>
        <div class="tl-heads"><div class="tl-heads-inner"></div></div>
        <div class="tl-scroll"><div class="tl-content"><div class="tl-rows"></div><div class="tl-playhead"><div class="knob"></div></div><div class="tl-snapline"></div><div class="tl-drop"></div></div></div>
      </div>`;
    el = {
      root, ruler: root.querySelector('.tl-ruler'), rulerCv: root.querySelector('.tl-ruler canvas'),
      heads: root.querySelector('.tl-heads'), headsInner: root.querySelector('.tl-heads-inner'),
      scroll: root.querySelector('.tl-scroll'), content: root.querySelector('.tl-content'), rows: root.querySelector('.tl-rows'),
      playhead: root.querySelector('.tl-playhead'), snapline: root.querySelector('.tl-snapline'), drop: root.querySelector('.tl-drop'),
      zoom: root.querySelector('#tlZoom'),
    };
    root.querySelector('.tl-toolbar').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const a = b.dataset.act, ops = VE.ops;
      ({ undo: VE.project.undo, redo: VE.project.redo, split: ops.split, duplicate: ops.duplicate, delete: ops.remove, freeze: ops.freeze,
        trimLeft: () => ops.trimTo('left'), trimRight: () => ops.trimTo('right'), addText: () => { ops.addText(); VE.inspector.focusText(); },
        zoomIn: () => TL.setZoom(TL.pps * 1.4), zoomOut: () => TL.setZoom(TL.pps / 1.4), fit: TL.fitAll })[a]?.();
    });
    root.querySelector('#tlSnap').onchange = (e) => (TL.snap = e.target.checked);
    el.zoom.oninput = () => TL.setZoom(2 * Math.pow(300, el.zoom.value / 100), true);
    el.scroll.addEventListener('scroll', () => { el.heads.scrollTop = el.scroll.scrollTop; TL.renderRuler(); });
    el.scroll.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const r = el.scroll.getBoundingClientRect(), x = e.clientX - r.left, t = (x + el.scroll.scrollLeft) / TL.pps;
        TL.setZoom(TL.pps * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
        el.scroll.scrollLeft = t * TL.pps - x;
      } else if (!e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scroll.scrollHeight <= el.scroll.clientHeight + 2) {
        e.preventDefault(); el.scroll.scrollLeft += e.deltaY;
      }
    }, { passive: false });
    el.ruler.addEventListener('pointerdown', onRulerDown);
    el.playhead.querySelector('.knob').addEventListener('pointerdown', onRulerDown);
    el.content.addEventListener('pointerdown', onContentDown);
    el.content.addEventListener('dragover', onDragOver);
    el.content.addEventListener('dragleave', () => { el.drop.style.display = 'none'; });
    el.content.addEventListener('drop', onDrop);
    new ResizeObserver(() => { TL.render(); }).observe(el.scroll);
    VE.bus.on('soundready', () => TL.render());
    TL.syncZoomSlider();
  };

  TL.setZoom = (pps, fromSlider) => {
    const r = el.scroll.getBoundingClientRect();
    const phx = VE.state.time * TL.pps - el.scroll.scrollLeft;
    TL.pps = U.clamp(pps, 2, 600);
    TL.render();
    if (phx >= 0 && phx <= r.width) el.scroll.scrollLeft = VE.state.time * TL.pps - phx;
    if (!fromSlider) TL.syncZoomSlider();
  };
  TL.syncZoomSlider = () => { el.zoom.value = (Math.log(TL.pps / 2) / Math.log(300)) * 100; };
  TL.fitAll = () => { const d = Math.max(5, VE.project.duration()); TL.setZoom((el.scroll.clientWidth - 60) / d); el.scroll.scrollLeft = 0; };

  TL.computeRows = () => {
    const T = VE.project.data.tracks;
    const order = [...T.filter((t) => t.kind === 'fx').reverse(), ...T.filter((t) => t.kind === 'visual').reverse(), ...T.filter((t) => t.kind === 'main'), ...T.filter((t) => t.kind === 'audio')];
    let y = 10;
    return order.map((tr) => { const h = ROW_H[tr.kind]; const r = { tr, top: y, h }; y += h + 5; return r; });
  };

  TL.render = () => {
    const P = VE.project.data; if (!P || !el.content) return;
    rows = TL.computeRows();
    const dur = VE.project.duration();
    const width = Math.max(dur * TL.pps + 600, el.scroll.clientWidth);
    const last = rows[rows.length - 1];
    const height = Math.max(last.top + last.h + 30, el.scroll.clientHeight);
    el.content.style.width = width + 'px'; el.content.style.height = height + 'px';
    el.headsInner.style.height = height + 'px';
    el.rows.innerHTML = ''; el.headsInner.innerHTML = '';
    for (const r of rows) {
      el.rows.append(U.el('div', { class: `tl-row kind-${r.tr.kind}`, style: { top: r.top + 'px', height: r.h + 'px' } }));
      const [ic, lb] = KIND_LABEL[r.tr.kind];
      const head = U.el('div', { class: `tl-head kind-${r.tr.kind}`, style: { top: r.top + 'px', height: r.h + 'px' } },
        U.el('span', { class: 'ic' }, ic), U.el('span', { class: 'lb' }, lb));
      const btns = U.el('span', { class: 'btns' });
      if (r.tr.kind !== 'audio') btns.append(U.el('button', { class: r.tr.hidden ? 'off' : '', title: r.tr.hidden ? '表示' : '非表示', onclick: () => { r.tr.hidden = !r.tr.hidden; VE.project.commit(); } }, r.tr.hidden ? '🙈' : '👁'));
      if (r.tr.kind === 'main' || r.tr.kind === 'audio') btns.append(U.el('button', { class: r.tr.muted ? 'off' : '', title: r.tr.muted ? 'ミュート解除' : 'ミュート', onclick: () => { r.tr.muted = !r.tr.muted; VE.project.commit(); if (VE.player.playing) VE.audioEngine.start(VE.state.time); } }, r.tr.muted ? '🔇' : '🔊'));
      head.append(btns); el.headsInner.append(head);
    }
    const seen = new Set();
    for (const c of P.clips) {
      const r = rows.find((x) => x.tr.id === c.trackId); if (!r) continue;
      let d = clipEls.get(c.id);
      if (!d) { d = makeClipEl(c); clipEls.set(c.id, d); }
      updateClipEl(d, c, r);
      el.rows.append(d); seen.add(c.id);
    }
    for (const id of [...clipEls.keys()]) if (!seen.has(id)) clipEls.delete(id);
    // メイン上のトランジションボタン
    const mr = rows.find((r) => r.tr.kind === 'main'); const mains = VE.project.mainClips();
    mains.slice(0, -1).forEach((c) => {
      const x = (c.start + c.duration) * TL.pps;
      const has = c.transition && VE.TRANSITIONS.byId[c.transition.id];
      const b = U.el('button', { class: 'tl-trans' + (has ? ' on' : ''), title: has ? `トランジション: ${VE.TRANSITIONS.byId[c.transition.id].name}` : 'トランジションを追加', style: { left: x - 11 + 'px', top: mr.top + mr.h / 2 - 11 + 'px' } }, has ? '⧓' : '+');
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.onclick = () => { VE.project.select(c.id); VE.library.show('transition'); VE.inspector.showTab('トランジション'); };
      el.rows.append(b);
    });
    TL.renderRuler(); TL.updatePlayhead();
  };

  const label = (c) => {
    if (c.type === 'text') return (c.text.content || '').replace(/\n/g, ' ');
    if (c.type === 'sticker') return c.sticker.kind === 'emoji' ? c.sticker.value : (VE.STICKERS.shapeById[c.sticker.value] || {}).name || 'ステッカー';
    if (c.type === 'effect') return (VE.EFFECTS.byId[c.effectId] || {}).name || 'エフェクト';
    if (c.type === 'filter') return (VE.FILTERS.byId[c.filterId] || {}).name || 'フィルター';
    if (c.type === 'se') return (VE.SOUNDS.byId[c.soundId] || {}).name || '効果音';
    const m = VE.media.get(c.mediaId); return m ? m.name : '(メディアなし)';
  };
  const makeClipEl = (c) => {
    const d = U.el('div', { class: `clip type-${c.type}` },
      U.el('canvas', { class: 'strip' }),
      U.el('div', { class: 'clip-label' }, U.el('span', { class: 'ti' }, TYPE_ICON[c.type]), U.el('span', { class: 'nm' })),
      U.el('div', { class: 'badges' }),
      U.el('div', { class: 'kfs' }),
      U.el('div', { class: 'h l', title: 'ドラッグで長さ調整' }), U.el('div', { class: 'h r', title: 'ドラッグで長さ調整' }));
    d.dataset.id = c.id;
    return d;
  };
  const updateClipEl = (d, c, r) => {
    const w = Math.max(3, c.duration * TL.pps);
    d.style.left = c.start * TL.pps + 'px'; d.style.top = r.top + 'px'; d.style.width = w + 'px'; d.style.height = r.h + 'px';
    d.classList.toggle('selected', c.id === VE.state.selectedId);
    d.classList.toggle('narrow', w < 40);
    d.querySelector('.nm').textContent = label(c);
    const badges = [];
    if (c.speed && c.speed !== 1) badges.push(`${+c.speed.toFixed(2)}x`);
    if (c.anim && (c.anim.in || c.anim.out || c.anim.loop)) badges.push('◎');
    if (c.filter && c.filter.id) badges.push('🎨');
    if (c.mask && c.mask.type !== 'none') badges.push('◐');
    if (c.volume === 0 && (c.type === 'video' || c.type === 'audio' || c.type === 'se')) badges.push('🔇');
    d.querySelector('.badges').textContent = badges.join(' ');
    const kfs = d.querySelector('.kfs'); kfs.innerHTML = '';
    if (c.id === VE.state.selectedId && c.keyframes) c.keyframes.forEach((k) => kfs.append(U.el('i', { style: { left: k.t * TL.pps + 'px' } })));
    drawStrip(d, c, w, r.h);
  };
  const drawStrip = (d, c, w, h) => {
    const cv = d.querySelector('canvas.strip');
    const m = c.mediaId ? VE.media.get(c.mediaId) : null;
    const peaks = c.type === 'se' ? VE.SOUNDS.peaks(c.soundId) : m && m.peaks;
    const key = [Math.round(w), h, c.in, c.speed, m && m.thumbsReady, peaks ? 1 : 0, m && m.id, c.volume].join('|');
    if (cv._key === key) return; cv._key = key;
    const hasStrip = m && m.strip && (c.type === 'video' || c.type === 'image');
    if (!hasStrip && !peaks) { cv.width = 1; cv.height = 1; cv.style.display = 'none'; return; }
    cv.style.display = 'block';
    const CW = Math.min(Math.round(w), 6000), kx = CW / w;
    cv.width = CW; cv.height = h;
    const x = cv.getContext('2d'); x.clearRect(0, 0, CW, h);
    if (hasStrip) {
      const slot = Math.max(10, h * (m.w / m.h)) * kx;
      for (let sx = 0; sx < CW; sx += slot) {
        let idx = 0;
        if (c.type === 'video') { const st = (c.in || 0) + (sx / kx / TL.pps) * (c.speed || 1); idx = U.clamp(Math.floor((st / m.duration) * m.stripN), 0, m.stripN - 1); }
        try { x.drawImage(m.strip, idx * m.tw, 0, m.tw, m.th, sx, 0, slot, h); } catch (e) {}
      }
    }
    if (peaks) {
      const top = hasStrip ? h * 0.62 : 0, hh = hasStrip ? h * 0.38 : h;
      if (hasStrip) { x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, top, CW, hh); }
      x.fillStyle = hasStrip ? 'rgba(120,230,255,0.9)' : 'rgba(255,255,255,0.55)';
      const vol = Math.min(1.5, c.volume == null ? 1 : c.volume);
      for (let px = 0; px < CW; px++) {
        const st = (c.in || 0) + (px / kx / TL.pps) * (c.speed || 1);
        const v = (peaks[Math.floor(st * 100)] || 0) * vol;
        const bh = Math.max(1, v * hh * 0.9);
        x.fillRect(px, top + (hh - bh) / 2, 1, bh);
      }
    }
  };

  // ── ルーラー ──
  TL.renderRuler = () => {
    const cv = el.rulerCv; if (!cv) return;
    const w = el.ruler.clientWidth, h = el.ruler.clientHeight, dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    const sl = el.scroll.scrollLeft, pps = TL.pps;
    const steps = [1 / 30, 1 / 15, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
    const major = steps.find((s) => s * pps >= 80) || 600;
    const minor = major / (major >= 1 && major % 5 === 0 ? 5 : 2);
    x.strokeStyle = '#5a5d66'; x.fillStyle = '#9aa0ab'; x.font = '10px system-ui, sans-serif'; x.textBaseline = 'top';
    const t0 = Math.floor(sl / pps / minor) * minor;
    for (let t = t0; (t * pps) - sl < w + 2; t += minor) {
      const px = Math.round(t * pps - sl) + 0.5; if (px < -1) continue;
      const isMajor = Math.abs(t / major - Math.round(t / major)) < 1e-6;
      x.beginPath(); x.moveTo(px, h); x.lineTo(px, h - (isMajor ? 10 : 5)); x.stroke();
      if (isMajor) {
        let s;
        if (major < 1) { const f = Math.round((t % 1) * 30); s = f === 0 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : `${f}f`; }
        else s = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
        x.fillText(s, px + 3, 3);
      }
    }
    const php = VE.state.time * pps - sl;
    if (php >= -8 && php <= w + 8) {
      x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(php - 6, h - 12); x.lineTo(php + 6, h - 12); x.lineTo(php, h); x.closePath(); x.fill();
    }
  };
  TL.updatePlayhead = (follow) => {
    if (!el.playhead) return;
    const x = VE.state.time * TL.pps;
    el.playhead.style.transform = `translateX(${x}px)`;
    if (follow) {
      const sl = el.scroll.scrollLeft, w = el.scroll.clientWidth;
      if (x > sl + w - 40 || x < sl) el.scroll.scrollLeft = Math.max(0, x - 80);
    }
    TL.renderRuler();
  };

  const timeAt = (clientX) => { const r = el.scroll.getBoundingClientRect(); return Math.max(0, (clientX - r.left + el.scroll.scrollLeft) / TL.pps); };
  const yAt = (clientY) => { const r = el.scroll.getBoundingClientRect(); return clientY - r.top + el.scroll.scrollTop; };
  const rowAt = (y) => rows.find((r) => y >= r.top - 3 && y < r.top + r.h + 3) || null;

  function onRulerDown(e) {
    e.preventDefault(); e.stopPropagation();
    const wasPlaying = VE.player.playing; if (wasPlaying) VE.player.pause();
    VE.player.seek(timeAt(e.clientX));
    const mv = (ev) => VE.player.seek(timeAt(ev.clientX));
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  }

  const snapPoints = (exceptId) => {
    const pts = [0, VE.state.time];
    for (const c of VE.project.data.clips) if (c.id !== exceptId) pts.push(c.start, c.start + c.duration);
    return pts;
  };
  const snapTo = (vals, exceptId) => {
    if (!TL.snap) return { d: 0, at: null };
    const th = 8 / TL.pps; let best = { d: 0, at: null, dist: th };
    for (const p of snapPoints(exceptId)) for (const v of vals) { const dd = Math.abs(p - v); if (dd < best.dist) best = { d: p - v, at: p, dist: dd }; }
    return best;
  };
  const showSnap = (at) => { if (at == null) { el.snapline.style.display = 'none'; return; } el.snapline.style.display = 'block'; el.snapline.style.transform = `translateX(${at * TL.pps}px)`; };

  function onContentDown(e) {
    if (e.button !== 0) return;
    const ce = e.target.closest('.clip');
    if (!ce) {
      VE.project.select(null);
      if (VE.player.playing) VE.player.pause();
      VE.player.seek(timeAt(e.clientX));
      return;
    }
    const c = VE.project.clip(ce.dataset.id); if (!c) return;
    if (VE.state.selectedId !== c.id) VE.project.select(c.id);
    const mode = e.target.classList.contains('h') ? (e.target.classList.contains('l') ? 'left' : 'right') : 'move';
    const m = c.mediaId ? VE.media.get(c.mediaId) : null;
    const seBuf = c.type === 'se' ? VE.SOUNDS.cached(c.soundId) : null;
    const srcDur = c.type === 'video' || c.type === 'audio' ? (m ? m.duration : null) : c.type === 'se' && seBuf ? seBuf.duration : null;
    const st = { mode, c, sx: e.clientX, sy: e.clientY, orig: U.clone(c), wasMain: c.trackId === 'main', moved: false, srcDur };
    const mv = (ev) => onDragMove(ev, st);
    const up = (ev) => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); onDragEnd(ev, st); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    e.preventDefault();
  }

  function onDragMove(e, st) {
    const dxp = e.clientX - st.sx, dyp = e.clientY - st.sy;
    if (!st.moved && Math.abs(dxp) < 3 && Math.abs(dyp) < 3) return;
    st.moved = true;
    const { c, orig } = st, P = VE.project, dt = dxp / TL.pps, sp = c.speed || 1;
    if (st.mode === 'move') {
      const y = yAt(e.clientY), row = rowAt(y), tAt = timeAt(e.clientX);
      let ns = Math.max(0, orig.start + dt);
      if (row && row.tr.kind === 'main' && VE.compatible('main', c.type)) {
        P.insertMain(c, P.mainIndexAt(tAt, c.id)); showSnap(null);
      } else {
        const sn = snapTo([ns, ns + c.duration], c.id); ns = Math.max(0, ns + sn.d); showSnap(sn.at);
        const wasOnMain = c.trackId === 'main';
        c.start = ns;
        if (row && row.tr.kind !== 'main' && VE.compatible(row.tr.kind, c.type)) c.trackId = row.tr.id;
        else if (wasOnMain || st.wasMain) { if (wasOnMain || !c.trackId || c.trackId === 'main') c.trackId = P.findTrack('visual', ns, c.duration, c.id); }
        if (wasOnMain) P.layoutMain();
      }
    } else if (st.mode === 'left') {
      let d = dt;
      const minD = orig.in != null && st.srcDur != null ? -orig.in / sp : -Infinity;
      d = Math.max(d, minD, st.wasMain ? -Infinity : -orig.start);
      d = Math.min(d, orig.duration - 0.1);
      if (!st.wasMain) { const sn = snapTo([orig.start + d], c.id); if (sn.at != null && sn.d + d <= orig.duration - 0.1) { d += sn.d; } showSnap(sn.at); }
      if (orig.in != null) c.in = Math.max(0, orig.in + d * sp);
      c.duration = orig.duration - d;
      if (!st.wasMain) c.start = orig.start + d;
      c.keyframes = (orig.keyframes || []).map((k) => Object.assign({}, k, { t: k.t - d })).filter((k) => k.t >= -1e-6 && k.t <= c.duration + 1e-6);
      if (st.wasMain) P.layoutMain();
    } else {
      let nd = orig.duration + dt;
      if (!st.wasMain) { const sn = snapTo([orig.start + nd], c.id); nd += sn.d; showSnap(sn.at); }
      if (st.srcDur != null) nd = Math.min(nd, (st.srcDur - (orig.in || 0)) / sp);
      c.duration = Math.max(0.1, nd);
      c.keyframes = (orig.keyframes || []).filter((k) => k.t <= c.duration + 1e-6);
      if (st.wasMain) P.layoutMain();
    }
    TL.render(); VE.player.requestRender();
  }
  function onDragEnd(e, st) {
    showSnap(null);
    if (!st.moved) return;
    const c = st.c, P = VE.project;
    if (c.trackId !== 'main' && P.overlaps(c.trackId, c.start, c.duration, c.id)) {
      const tr = P.track(c.trackId), idx = P.data.tracks.indexOf(tr);
      const free = P.data.tracks.find((t) => t.kind === tr.kind && !P.overlaps(t.id, c.start, c.duration, c.id));
      c.trackId = free ? free.id : P.addTrack(tr.kind, tr.kind === 'audio' ? idx + 1 : idx + 1);
    }
    P.layoutMain(); P.commit();
  }

  // ── ライブラリからのドラッグ＆ドロップ ──
  function onDragOver(e) {
    if (!e.dataTransfer.types.includes('application/x-ve') && !e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    const t = timeAt(e.clientX), row = rowAt(yAt(e.clientY));
    el.drop.style.display = 'block';
    el.drop.style.transform = `translateX(${t * TL.pps}px)`;
    el.drop.style.top = (row ? row.top : 0) + 'px'; el.drop.style.height = (row ? row.h : el.content.clientHeight) + 'px';
  }
  function onDrop(e) {
    e.preventDefault(); el.drop.style.display = 'none';
    const t = timeAt(e.clientX), row = rowAt(yAt(e.clientY));
    if (e.dataTransfer.files && e.dataTransfer.files.length) { VE.app.importFiles(e.dataTransfer.files, { at: t, row }); return; }
    const raw = e.dataTransfer.getData('application/x-ve'); if (!raw) return;
    try { VE.library.addPayload(JSON.parse(raw), t, row ? row.tr : null); } catch (err) { console.warn(err); }
  }
  TL.scrollEl = () => el.scroll;
})();
