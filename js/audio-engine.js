/* オーディオ再生エンジン（Web Audio でタイムライン同期） */
(function () {
  const U = VE.util;
  const A = (VE.audioEngine = { _ctx: null, master: null, sources: [], t0: 0, ctxStart: 0, previewSrc: null });
  A.ctx = () => {
    if (!A._ctx) {
      A._ctx = new (window.AudioContext || window.webkitAudioContext)();
      A.master = A._ctx.createGain();
      A.out = A._ctx.createGain();
      A.master.connect(A.out); A.out.connect(A._ctx.destination);
    }
    return A._ctx;
  };
  A.bufferFor = (c) => (c.type === 'se' ? VE.SOUNDS.cached(c.soundId) : (VE.media.get(c.mediaId) || {}).buffer);
  const volAt = (c, off) => {
    const v = c.volume == null ? 1 : c.volume;
    if (c.fadeIn > 0 && off < c.fadeIn) return v * (off / c.fadeIn);
    if (c.fadeOut > 0 && off > c.duration - c.fadeOut) return v * Math.max(0, (c.duration - off) / c.fadeOut);
    return v;
  };
  A.start = (t0) => {
    const ctx = A.ctx(); if (ctx.state === 'suspended') ctx.resume();
    A.stop();
    const P = VE.project.data; const now = ctx.currentTime + 0.06;
    A.t0 = t0; A.ctxStart = now;
    for (const c of P.clips) {
      if (c.type !== 'video' && c.type !== 'audio' && c.type !== 'se') continue;
      const tr = VE.project.track(c.trackId); if (tr && (tr.muted || (c.type === 'video' && tr.hidden))) continue;
      if ((c.volume == null ? 1 : c.volume) <= 0) continue;
      const buf = A.bufferFor(c); if (!buf) continue;
      const end = c.start + c.duration; if (end <= t0 + 0.01) continue;
      const sp = c.speed || 1;
      const off = Math.max(0, t0 - c.start);
      const when = now + Math.max(0, c.start - t0);
      const srcOff = (c.in || 0) + off * sp;
      if (srcOff >= buf.duration - 0.01) continue;
      const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = sp;
      const g = ctx.createGain();
      const cs = now + (c.start - t0), ce = cs + c.duration, vol = c.volume == null ? 1 : c.volume;
      g.gain.setValueAtTime(volAt(c, off), when);
      if (c.fadeIn > 0 && off < c.fadeIn) g.gain.linearRampToValueAtTime(vol, cs + c.fadeIn);
      if (c.fadeOut > 0) { const fs = ce - c.fadeOut; if (fs > when) g.gain.setValueAtTime(vol, fs); g.gain.linearRampToValueAtTime(0.0001, ce); }
      src.connect(g).connect(A.master);
      const remain = Math.min(c.duration - off, (buf.duration - srcOff) / sp);
      try { src.start(when, srcOff, Math.max(0.01, remain * sp)); } catch (e) { continue; }
      A.sources.push(src);
    }
  };
  A.stop = () => { A.sources.forEach((s) => { try { s.stop(); } catch (e) {} try { s.disconnect(); } catch (e) {} }); A.sources = []; };
  A.time = () => (A._ctx ? Math.max(A.t0, A.t0 + (A._ctx.currentTime - A.ctxStart)) : A.t0);
  A.preview = (buf) => {
    A.stopPreview(); if (!buf) return;
    const ctx = A.ctx(); if (ctx.state === 'suspended') ctx.resume();
    const s = ctx.createBufferSource(); s.buffer = buf; s.connect(ctx.destination); s.start();
    A.previewSrc = s; s.onended = () => { if (A.previewSrc === s) A.previewSrc = null; VE.bus.emit('previewEnd'); };
  };
  A.stopPreview = () => { if (A.previewSrc) { try { A.previewSrc.stop(); } catch (e) {} A.previewSrc = null; } };
})();
