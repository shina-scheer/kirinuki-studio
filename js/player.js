/* プレビュー再生と画面上での直接操作 */
(function () {
  const U = VE.util;
  const PL = (VE.player = { playing: false, needs: true, exporting: false, stopAt: null });
  let cv, ctx, wrap, stage, overlay, box, guides, k = 1;

  PL.init = () => {
    cv = document.getElementById('preview'); ctx = cv.getContext('2d');
    wrap = document.getElementById('canvasWrap'); stage = document.getElementById('previewStage'); overlay = document.getElementById('overlay');
    box = U.el('div', { class: 'selbox' },
      U.el('div', { class: 'hdl tl', 'data-h': 'scale' }), U.el('div', { class: 'hdl tr', 'data-h': 'scale' }),
      U.el('div', { class: 'hdl bl', 'data-h': 'scale' }), U.el('div', { class: 'hdl br', 'data-h': 'scale' }),
      U.el('div', { class: 'hdl rot', 'data-h': 'rotate', title: '回転' }, '⟳'));
    guides = { v: U.el('div', { class: 'guide v' }), h: U.el('div', { class: 'guide h' }) };
    overlay.append(box, guides.v, guides.h);
    new ResizeObserver(() => PL.fit()).observe(stage);
    PL.applySize();
    overlay.addEventListener('pointerdown', onDown);
    overlay.addEventListener('dblclick', (e) => { const c = VE.project.selected(); if (c && c.type === 'text') VE.inspector.focusText(); });
    document.getElementById('btnPlay').onclick = () => PL.toggle();
    document.getElementById('btnStart').onclick = () => PL.seek(0);
    document.getElementById('btnEnd').onclick = () => PL.seek(VE.project.duration());
    document.getElementById('btnPrevF').onclick = () => PL.seek(VE.state.time - 1 / 30);
    document.getElementById('btnNextF').onclick = () => PL.seek(VE.state.time + 1 / 30);
    document.getElementById('btnFull').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else stage.requestFullscreen && stage.requestFullscreen(); };
    VE.bus.on('aspect', () => PL.applySize());
    VE.bus.on('projectLoaded', () => PL.applySize());
    VE.bus.on('fontloaded', () => PL.requestRender());
    requestAnimationFrame(loop);
  };
  PL.applySize = () => {
    const P = VE.project.data; if (!P || !cv) return;
    cv.width = P.width; cv.height = P.height; PL.fit(); PL.requestRender();
  };
  PL.fit = () => {
    const P = VE.project.data; if (!P || !stage) return;
    const sw = stage.clientWidth - 16, sh = stage.clientHeight - 16;
    k = Math.max(0.05, Math.min(sw / P.width, sh / P.height));
    wrap.style.width = Math.floor(P.width * k) + 'px'; wrap.style.height = Math.floor(P.height * k) + 'px';
    PL.requestRender();
  };
  PL.requestRender = () => { PL.needs = true; };
  const loop = () => {
    requestAnimationFrame(loop);
    if (PL.exporting) return;
    if (PL.playing) {
      let t = VE.audioEngine.time();
      const end = PL.stopAt != null ? PL.stopAt : VE.project.duration();
      if (t >= end) { t = end; PL.pause(); VE.state.time = t; if (PL.stopAt != null) { PL.stopAt = null; } }
      VE.state.time = t; PL.needs = true;
      VE.timeline.updatePlayhead(true);
    }
    if (PL.needs) { PL.needs = false; draw(); }
  };
  const draw = () => {
    try { VE.renderer.render(ctx, cv.width, cv.height, VE.state.time, { playing: PL.playing }); } catch (e) { console.error(e); }
    updateBox();
    document.getElementById('timeCur').textContent = U.fmt(VE.state.time);
    document.getElementById('timeDur').textContent = U.fmt(VE.project.duration());
  };
  PL.play = () => {
    const dur = VE.project.duration(); if (dur <= 0) return VE.toast('タイムラインにクリップがありません');
    if (VE.state.time >= dur - 0.02) VE.state.time = 0;
    VE.audioEngine.stopPreview();
    PL.playing = true; VE.audioEngine.start(VE.state.time);
    document.getElementById('btnPlay').innerHTML = '❚❚'; document.body.classList.add('is-playing');
  };
  PL.pause = () => {
    PL.playing = false; VE.audioEngine.stop(); VE.media.pauseAll();
    document.getElementById('btnPlay').innerHTML = '▶'; document.body.classList.remove('is-playing');
    PL.requestRender(); VE.timeline.updatePlayhead();
  };
  PL.toggle = () => (PL.playing ? PL.pause() : PL.play());
  PL.playRange = (a, b) => { PL.seek(a); PL.stopAt = b; PL.play(); };
  PL.seek = (t) => {
    t = U.clamp(t, 0, Math.max(0, VE.project.duration()));
    VE.state.time = t; PL.stopAt = null;
    if (PL.playing) VE.audioEngine.start(t);
    PL.needs = true; VE.timeline.updatePlayhead();
    VE.bus.emit('time');
  };
  PL.snapshotPNG = () => { cv.toBlob((b) => U.download(b, `${VE.project.data.name || 'frame'}_${U.fmt(VE.state.time).replace(/:/g, '-')}.png`), 'image/png'); };

  // ── 選択ボックス ──
  const isVisual = (c) => c && ['video', 'image', 'text', 'sticker'].includes(c.type);
  const activeAt = (c, t) => t >= c.start && t < c.start + c.duration;
  const updateBox = () => {
    const c = VE.project.selected();
    const b = c && VE.renderer.bounds[c.id];
    if (!isVisual(c) || !b || !activeAt(c, VE.state.time) || PL.playing) { box.style.display = 'none'; return; }
    box.style.display = 'block';
    box.style.width = b.w * k + 'px'; box.style.height = b.h * k + 'px';
    box.style.transform = `translate(${b.cx * k - (b.w * k) / 2}px, ${b.cy * k - (b.h * k) / 2}px) rotate(${b.rot}deg)`;
  };
  const hit = (b, px, py) => {
    const a = (-b.rot * Math.PI) / 180, dx = px - b.cx, dy = py - b.cy;
    const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
    return Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2;
  };
  const hitTest = (px, py) => {
    const P = VE.project.data, t = VE.state.time, list = [];
    for (const tr of P.tracks) {
      if (tr.hidden) continue;
      if (tr.kind === 'main') { const m = VE.project.mainClips().find((c) => activeAt(c, t)); if (m) list.push(m); }
    }
    for (const tr of P.tracks) if (tr.kind === 'visual' && !tr.hidden) P.clips.filter((c) => c.trackId === tr.id && activeAt(c, t)).forEach((c) => list.push(c));
    for (let i = list.length - 1; i >= 0; i--) { const b = VE.renderer.bounds[list[i].id]; if (b && hit(b, px, py)) return list[i]; }
    return null;
  };
  let drag = null;
  function onDown(e) {
    if (PL.playing) PL.pause();
    const r = wrap.getBoundingClientRect();
    const px = (e.clientX - r.left) / k, py = (e.clientY - r.top) / k;
    const h = e.target.dataset && e.target.dataset.h;
    let c = VE.project.selected();
    if (!h) {
      const sel = c && isVisual(c) && activeAt(c, VE.state.time) && VE.renderer.bounds[c.id] && hit(VE.renderer.bounds[c.id], px, py);
      if (!sel) { c = hitTest(px, py); VE.project.select(c ? c.id : null); }
      if (!c) return;
    }
    if (!isVisual(c)) return;
    const tl = VE.state.time - c.start, T = Object.assign({}, VE.project.transformAt(c, tl)), b = VE.renderer.bounds[c.id];
    if (!b) return;
    drag = { mode: h || 'move', c, tl, T, px, py, b, moved: false };
    overlay.setPointerCapture(e.pointerId);
    overlay.addEventListener('pointermove', onMove);
    overlay.addEventListener('pointerup', onUp, { once: true });
    e.preventDefault();
  }
  function onMove(e) {
    if (!drag) return;
    const P = VE.project.data, r = wrap.getBoundingClientRect();
    const px = (e.clientX - r.left) / k, py = (e.clientY - r.top) / k;
    const { c, T, b, tl } = drag; drag.moved = true;
    guides.v.style.display = guides.h.style.display = 'none';
    if (drag.mode === 'move') {
      let nx = T.x + (px - drag.px) / P.width, ny = T.y + (py - drag.py) / P.height;
      const th = 8 / k;
      if (Math.abs(nx * P.width) < th) { nx = 0; guides.v.style.display = 'block'; }
      if (Math.abs(ny * P.height) < th) { ny = 0; guides.h.style.display = 'block'; }
      VE.project.setProp(c, 'x', nx, tl); VE.project.setProp(c, 'y', ny, tl);
    } else if (drag.mode === 'scale') {
      const d0 = Math.hypot(drag.px - b.cx, drag.py - b.cy), d1 = Math.hypot(px - b.cx, py - b.cy);
      VE.project.setProp(c, 'scale', U.clamp(T.scale * (d1 / Math.max(1, d0)), 0.02, 20), tl);
    } else if (drag.mode === 'rotate') {
      const a0 = Math.atan2(drag.py - b.cy, drag.px - b.cx), a1 = Math.atan2(py - b.cy, px - b.cx);
      let rot = T.rotation + ((a1 - a0) * 180) / Math.PI;
      rot = ((rot + 540) % 360) - 180;
      for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(rot - s) < 4) rot = s;
      VE.project.setProp(c, 'rotation', rot, tl);
    }
    PL.requestRender(); VE.inspector.refreshValues();
  }
  function onUp() {
    overlay.removeEventListener('pointermove', onMove);
    guides.v.style.display = guides.h.style.display = 'none';
    if (drag && drag.moved) VE.project.commit();
    drag = null;
  }
})();
