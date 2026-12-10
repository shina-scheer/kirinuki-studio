/* レンダラー：1フレームを合成する */
(function () {
  const U = VE.util, PI = Math.PI;
  const BLEND = { normal: 'source-over', multiply: 'multiply', screen: 'screen', overlay: 'overlay', darken: 'darken', lighten: 'lighten', 'color-dodge': 'color-dodge', 'color-burn': 'color-burn', 'hard-light': 'hard-light', 'soft-light': 'soft-light', difference: 'difference', exclusion: 'exclusion', add: 'lighter', color: 'color', luminosity: 'luminosity' };
  VE.BLEND_NAMES = { normal: '通常', multiply: '乗算', screen: 'スクリーン', overlay: 'オーバーレイ', darken: '比較（暗）', lighten: '比較（明）', 'color-dodge': '覆い焼き', 'color-burn': '焼き込み', 'hard-light': 'ハードライト', 'soft-light': 'ソフトライト', difference: '差の絶対値', exclusion: '除外', add: '加算', color: 'カラー', luminosity: '輝度' };
  VE.MASKS = [['none', 'なし'], ['circle', '円'], ['rect', '長方形'], ['heart', 'ハート'], ['star', '星'], ['linear', '線形'], ['mirror', 'ミラー']];

  class Renderer {
    constructor() { this.pool = {}; this.bounds = {}; this.S = 1; this.W = 720; this.H = 1280; this.t = 0; this.noise = null; }
    cv(key, W = this.W, H = this.H) {
      let c = this.pool[key];
      if (!c) c = this.pool[key] = document.createElement('canvas');
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      return c;
    }
    tmp(i) { return this.cv('tmp' + i); }
    snap() {
      const c = this.tmp(0), x = c.getContext('2d');
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.filter = 'none'; x.globalCompositeOperation = 'copy';
      x.drawImage(this.ctx.canvas, 0, 0); x.restore();
      return c;
    }
    noisePattern(ctx, t) {
      if (!this.noise) {
        this.noise = [];
        for (let k = 0; k < 4; k++) {
          const c = document.createElement('canvas'); c.width = c.height = 200;
          const x = c.getContext('2d'), id = x.createImageData(200, 200);
          for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
          x.putImageData(id, 0, 0); this.noise.push(c);
        }
      }
      const p = ctx.createPattern(this.noise[Math.floor(t * 24) % 4], 'repeat');
      if (p.setTransform) p.setTransform(new DOMMatrix().scale(Math.max(1, this.S)));
      return p;
    }
    // 不透明フレーム用 RGB 分離
    rgbSplit(c, src, dx, dy) {
      const W = this.W, H = this.H;
      const ch = (key, col) => {
        const cc = this.cv(key), x = cc.getContext('2d');
        x.save(); x.globalCompositeOperation = 'copy'; x.drawImage(src, 0, 0);
        x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, W, H);
        x.globalCompositeOperation = 'destination-in'; x.drawImage(src, 0, 0); x.restore();
        return cc;
      };
      const r = ch('chR', '#ff0000'), g = ch('chG', '#00ff00'), b = ch('chB', '#0000ff');
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = 'none';
      c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter'; c.drawImage(r, dx, dy); c.drawImage(g, 0, 0); c.drawImage(b, -dx, -dy);
      c.restore();
    }

    render(ctx, W, H, t, opt = {}) {
      const P = VE.project.data; if (!P) return;
      this.ctx = ctx; this.W = W; this.H = H; this.S = Math.min(W, H) / 720; this.t = t;
      this.playing = !!opt.playing; this.exporting = !!opt.exporting; this.used = new Set();
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      const hidden = (id) => { const tr = VE.project.track(id); return tr && tr.hidden; };
      const mains = hidden('main') ? [] : VE.project.mainClips();
      let A = null, B = null, tp = 0, trans = null;
      for (let i = 0; i < mains.length; i++) {
        const c = mains[i], n = mains[i + 1], end = c.start + c.duration;
        if (n && c.transition && VE.TRANSITIONS.byId[c.transition.id]) {
          const d = Math.min(c.transition.dur || 0.6, c.duration, n.duration);
          if (t >= end - d / 2 && t < end + d / 2) { A = c; B = n; tp = (t - (end - d / 2)) / d; trans = VE.TRANSITIONS.byId[c.transition.id]; break; }
        }
        if (t >= c.start && t < end) { A = c; break; }
      }
      if (trans) {
        const fa = this.fullFrame(A, t, 'FA'), fb = this.fullFrame(B, t, 'FB');
        ctx.save(); trans.draw(ctx, fa, fb, U.clamp(tp, 0, 1), W, H, this); ctx.restore();
      } else {
        this.drawBackground(ctx, A, t);
        if (A) this.composite(ctx, this.renderClip(A, t, 'L0'));
      }
      for (const tr of P.tracks) {
        if (tr.kind !== 'visual' || tr.hidden) continue;
        for (const c of P.clips) if (c.trackId === tr.id && t >= c.start && t < c.start + c.duration) this.composite(ctx, this.renderClip(c, t, 'L0'));
      }
      for (const tr of P.tracks) {
        if (tr.kind !== 'fx' || tr.hidden) continue;
        for (const c of P.clips) {
          if (c.trackId !== tr.id || t < c.start || t >= c.start + c.duration) continue;
          ctx.save();
          try { if (c.type === 'filter') this.globalFilter(ctx, c); else { const fx = VE.EFFECTS.byId[c.effectId]; if (fx) fx.apply(ctx, W, H, t - c.start, c.intensity == null ? 0.6 : c.intensity, c.speed || 1, this, c.duration); } }
          catch (e) { console.warn(e); }
          ctx.restore();
        }
      }
      ctx.restore();
      if (!opt.thumb) VE.media.afterFrame(this.used);
    }

    fullFrame(c, t, key) {
      const cv = this.cv(key), x = cv.getContext('2d');
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none';
      x.fillStyle = '#000'; x.fillRect(0, 0, this.W, this.H);
      this.drawBackground(x, c, t);
      this.composite(x, this.renderClip(c, t, 'L0'));
      x.restore();
      return cv;
    }

    drawBackground(ctx, c, t) {
      const bg = VE.project.data.background || {};
      const W = this.W, H = this.H;
      if (bg.mode === 'blur' && c) {
        const el = this.sourceFor(c, t); const m = VE.media.get(c.mediaId);
        if (el && m && (c.type !== 'video' || el.readyState >= 2)) {
          const sw = Math.max(8, Math.round(W / 12)), sh = Math.max(8, Math.round(H / 12));
          const sm = this.cv('bgsmall', sw, sh), x = sm.getContext('2d');
          const k = Math.max(sw / m.w, sh / m.h);
          x.save(); x.filter = 'blur(1.5px) brightness(0.8)'; x.drawImage(el, (sw - m.w * k) / 2 - 2, (sh - m.h * k) / 2 - 2, m.w * k + 4, m.h * k + 4); x.restore();
          ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(sm, 1, 1, sw - 2, sh - 2, 0, 0, W, H); ctx.restore();
          return;
        }
      }
      ctx.fillStyle = bg.mode === 'color' ? bg.color || '#000' : '#000';
      ctx.fillRect(0, 0, W, H);
    }

    sourceFor(c, t) {
      const m = VE.media.get(c.mediaId); if (!m) return null;
      if (c.type === 'image') return m.el;
      const v = VE.media.videoFor(c); if (!v) return null;
      this.used.add(c.id);
      const dur = m.duration || v.duration || 0;
      const target = U.clamp((c.in || 0) + (t - c.start) * (c.speed || 1), 0, Math.max(0, dur - 0.04));
      VE.media.syncVideo(v, target, this.playing && t >= c.start && t < c.start + c.duration, c.speed || 1);
      return v;
    }

    composite(ctx, L) {
      if (!L) return;
      ctx.save(); ctx.globalAlpha = U.clamp(L.alpha, 0, 1); ctx.globalCompositeOperation = BLEND[L.blend] || 'source-over';
      if (L.rgb > 0.5) {
        const r = this.cv('rgbL'), x = r.getContext('2d');
        x.save(); x.globalCompositeOperation = 'copy'; x.drawImage(L.canvas, 0, 0); x.restore();
        const off = L.rgb * this.S;
        ctx.globalAlpha *= 0.6; ctx.drawImage(r, off, 0); ctx.drawImage(r, -off, 0); ctx.globalAlpha = U.clamp(L.alpha, 0, 1);
        ctx.drawImage(L.canvas, 0, 0);
      } else ctx.drawImage(L.canvas, 0, 0);
      ctx.restore();
    }

    filterString(c, s) {
      const p = [];
      if (c.filter && c.filter.id) { const f = VE.FILTERS.byId[c.filter.id]; if (f) p.push(VE.filterCss(f, c.filter.intensity == null ? 1 : c.filter.intensity)); }
      const a = c.adjust;
      if (a) {
        if (a.brightness) p.push(`brightness(${(1 + a.brightness * 0.6).toFixed(3)})`);
        if (a.contrast) p.push(`contrast(${(1 + a.contrast * 0.6).toFixed(3)})`);
        if (a.saturation) p.push(`saturate(${(1 + a.saturation).toFixed(3)})`);
        if (a.hue) p.push(`hue-rotate(${(a.hue * 180).toFixed(1)}deg)`);
        if (a.blur) p.push(`blur(${(a.blur * 20 * this.S).toFixed(2)}px)`);
      }
      if (s.blur > 0.1) p.push(`blur(${(s.blur * this.S).toFixed(2)}px)`);
      if (s.hue) p.push(`hue-rotate(${(s.hue % 360).toFixed(1)}deg)`);
      return p.join(' ');
    }

    renderClip(c, t, key) {
      const W = this.W, H = this.H, S = this.S;
      const tl = t - c.start;
      const T = VE.project.transformAt(c, U.clamp(tl, 0, c.duration));
      const s = VE.ANIM.newState();
      const cvs = this.cv(key), x = cvs.getContext('2d');
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none';
      x.clearRect(0, 0, W, H);
      let cw = 0, ch = 0, L = null, el = null, sticker = null;
      if (c.type === 'video' || c.type === 'image') {
        el = this.sourceFor(c, t); const m = VE.media.get(c.mediaId);
        if (!el || !m || !m.w) return null;
        const fit = Math.min(W / m.w, H / m.h); cw = m.w * fit; ch = m.h * fit;
      } else if (c.type === 'text') {
        L = this.layoutText(x, c.text, S); cw = L.boxW; ch = L.boxH;
      } else if (c.type === 'sticker') {
        const base = 200 * S;
        if (c.sticker.kind === 'shape') { sticker = VE.STICKERS.shapeById[c.sticker.value]; if (!sticker) return null; ch = base; cw = base * (sticker.a || 1); }
        else { cw = ch = base; }
      } else return null;
      const cx = W / 2 + T.x * W, cy = H / 2 + T.y * H;
      this.bounds[c.id] = { cx, cy, w: cw * T.scale, h: ch * T.scale, rot: T.rotation || 0 };
      const env = { W, H, S, w: cw * T.scale, h: ch * T.scale, dur: c.duration, fs: L ? L.fs : 40 * S, n: L ? L.n : 0 };
      VE.ANIM.apply(s, c, tl, env);
      const alpha = (T.opacity == null ? 1 : T.opacity) * s.alpha;
      if (alpha <= 0.002 || Math.abs(s.sx) < 1e-4 || Math.abs(s.sy) < 1e-4) return null;
      x.save();
      x.translate(cx + s.x, cy + s.y);
      x.rotate(((T.rotation || 0) * PI) / 180 + s.rot);
      if (s.skew) x.transform(1, 0, s.skew, 1, 0, 0);
      x.scale(T.scale * s.sx * (c.flipX ? -1 : 1), T.scale * s.sy * (c.flipY ? -1 : 1));
      const M = x.getTransform();
      if (s.wipe) {
        const m = Math.max(cw, ch) * 0.3, p = s.wipe.p, X = -cw / 2 - m, Y = -ch / 2 - m, FW = cw + 2 * m, FH = ch + 2 * m;
        x.beginPath();
        if (s.wipe.dir === 'r') x.rect(X, Y, FW * p, FH);
        else if (s.wipe.dir === 'l') x.rect(X + FW * (1 - p), Y, FW * p, FH);
        else if (s.wipe.dir === 'd') x.rect(X, Y, FW, FH * p);
        else x.rect(X, Y + FH * (1 - p), FW, FH * p);
        x.clip();
      }
      const fl = this.filterString(c, s); if (fl) x.filter = fl;
      if (L) this.drawText(x, L, c.text, s, S);
      else if (c.type === 'sticker') {
        if (sticker) { x.save(); sticker.draw(x, cw, ch); x.restore(); }
        else { x.font = `${ch * 0.86}px ${VE.EMOJI_FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.sticker.value, 0, ch * 0.04); }
      } else if (el && (c.type !== 'video' || el.readyState >= 2)) x.drawImage(el, -cw / 2, -ch / 2, cw, ch);
      x.restore();
      if (c.type === 'video' || c.type === 'image') { this.postColor(x, c); if (c.mask && c.mask.type !== 'none') this.applyMask(x, c, M, cw, ch); }
      return { canvas: cvs, alpha, blend: c.blend || 'normal', rgb: s.rgb };
    }

    postColor(x, c) {
      const ov = [];
      const f = c.filter && c.filter.id && VE.FILTERS.byId[c.filter.id];
      const I = c.filter && c.filter.intensity != null ? c.filter.intensity : 1;
      if (f && f.ov) f.ov.forEach(([col, mode, a]) => ov.push([col, mode, a * I]));
      const a = c.adjust || {};
      if (a.temperature) ov.push([a.temperature > 0 ? '#ff8a1e' : '#1e8aff', 'soft-light', Math.abs(a.temperature) * 0.7]);
      if (a.tint) ov.push([a.tint > 0 ? '#ff1ef0' : '#1eff5a', 'soft-light', Math.abs(a.tint) * 0.5]);
      if (a.fade > 0) ov.push(['#808080', 'lighten', a.fade * 0.5]);
      const vig = ((f && f.vig) || 0) * I + (a.vignette || 0);
      if (!ov.length && !vig) return;
      const W = this.W, H = this.H, keep = this.cv('keep'), k = keep.getContext('2d');
      k.save(); k.globalCompositeOperation = 'copy'; k.drawImage(x.canvas, 0, 0); k.restore();
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'none';
      for (const [col, mode, al] of ov) { x.globalCompositeOperation = mode; x.globalAlpha = U.clamp(al, 0, 1); x.fillStyle = col; x.fillRect(0, 0, W, H); }
      if (vig > 0) {
        const b = this.bounds[c.id];
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = U.clamp(vig, 0, 1);
        const g = x.createRadialGradient(b.cx, b.cy, Math.min(b.w, b.h) * 0.25, b.cx, b.cy, Math.hypot(b.w, b.h) * 0.55);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      }
      x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(keep, 0, 0);
      x.restore();
    }

    applyMask(x, c, M, cw, ch) {
      const mk = c.mask, W = this.W, H = this.H;
      const mc = this.cv('mask'), m = mc.getContext('2d');
      m.save(); m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, W, H);
      if (mk.feather > 0) m.filter = `blur(${mk.feather * 40 * this.S}px)`;
      m.setTransform(M);
      const sz = mk.size == null ? 0.8 : mk.size, r = (Math.min(cw, ch) / 2) * sz, big = Math.max(cw, ch) * 4;
      m.beginPath();
      if (mk.invert) m.rect(-big, -big, big * 2, big * 2);
      if (mk.type === 'circle') { m.moveTo(r, 0); m.arc(0, 0, r, 0, PI * 2); }
      else if (mk.type === 'rect') { const w = cw * sz, h = ch * sz, rr = Math.min(w, h) * 0.06; m.moveTo(-w / 2 + rr, -h / 2); m.arcTo(w / 2, -h / 2, w / 2, h / 2, rr); m.arcTo(w / 2, h / 2, -w / 2, h / 2, rr); m.arcTo(-w / 2, h / 2, -w / 2, -h / 2, rr); m.arcTo(-w / 2, -h / 2, w / 2, -h / 2, rr); m.closePath(); }
      else if (mk.type === 'heart') U.heartPath(m, 0, r * 0.1, r * 2.2, false);
      else if (mk.type === 'star') U.starPath(m, 0, 0, r * 1.1, r * 0.48, 5, -PI / 2, false);
      else {
        const a = ((mk.rotation || 0) * PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
        const pts = mk.type === 'linear'
          ? [[-big, (0.5 - sz) * ch], [big, (0.5 - sz) * ch], [big, big], [-big, big]]
          : [[-big, -(ch * sz) / 2], [big, -(ch * sz) / 2], [big, (ch * sz) / 2], [-big, (ch * sz) / 2]];
        pts.forEach(([px, py], i) => { const X = px * ca - py * sa, Y = px * sa + py * ca; i ? m.lineTo(X, Y) : m.moveTo(X, Y); });
        m.closePath();
      }
      m.fillStyle = '#fff'; m.fill(mk.invert ? 'evenodd' : 'nonzero');
      m.restore();
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'none'; x.globalCompositeOperation = 'destination-in'; x.drawImage(mc, 0, 0); x.restore();
    }

    globalFilter(ctx, c) {
      const f = VE.FILTERS.byId[c.filterId]; if (!f) return;
      const I = c.intensity == null ? 1 : c.intensity, W = this.W, H = this.H;
      const css = VE.filterCss(f, I);
      if (css) { const src = this.snap(); ctx.filter = css; ctx.globalCompositeOperation = 'copy'; ctx.drawImage(src, 0, 0); ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over'; }
      (f.ov || []).forEach(([col, mode, a]) => { ctx.globalCompositeOperation = mode; ctx.globalAlpha = U.clamp(a * I, 0, 1); ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); });
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (f.vig) {
        const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.55);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${U.clamp(f.vig * I, 0, 1)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
    }

    // ── テキスト ──
    layoutText(x, tx, S) {
      const fs = Math.max(4, (tx.size || 56) * S);
      VE.ensureFont(tx.font);
      const font = `${tx.italic ? 'italic ' : ''}${tx.bold ? '700' : '400'} ${fs}px "${tx.font || 'Noto Sans JP'}", "Noto Sans JP", sans-serif`;
      x.font = font;
      if ('letterSpacing' in x) x.letterSpacing = '0px';
      const ls = (tx.letterSpacing || 0) * S;
      const lines = String(tx.content == null ? '' : tx.content).split('\n').map((line) => {
        const chars = U.graphemes(line); const ws = chars.map((c) => x.measureText(c).width);
        return { chars, ws, w: ws.reduce((a, b) => a + b, 0) + ls * Math.max(0, chars.length - 1) };
      });
      const lh = fs * (tx.lineHeight || 1.25);
      const w = Math.max(fs * 0.5, ...lines.map((l) => l.w)), h = lh * lines.length;
      const n = lines.reduce((a, l) => a + l.chars.length, 0);
      const ms = Math.max(0, ...(tx.strokes || []).map((s) => s.width || 0)) * S;
      const bg = tx.bg && tx.bg.on;
      const padX = bg ? (tx.bg.padX == null ? 18 : tx.bg.padX) * S : ms + fs * 0.05, padY = bg ? (tx.bg.padY == null ? 8 : tx.bg.padY) * S : ms + fs * 0.05;
      return { font, fs, ls, lines, lh, w, h, n, boxW: w + padX * 2, boxH: h + padY * 2 };
    }
    drawText(x, L, tx, s, S) {
      x.font = L.font; x.textBaseline = 'middle'; x.textAlign = 'center'; x.lineJoin = 'round'; x.miterLimit = 2;
      if ('letterSpacing' in x) x.letterSpacing = '0px';
      if (tx.bg && tx.bg.on) {
        x.save(); x.globalAlpha *= tx.bg.alpha == null ? 1 : tx.bg.alpha; x.fillStyle = tx.bg.color;
        U.roundRect(x, -L.boxW / 2, -L.boxH / 2, L.boxW, L.boxH, (tx.bg.radius || 0) * S); x.fill(); x.restore();
      }
      const items = []; let idx = 0;
      L.lines.forEach((ln, li) => {
        let px = tx.align === 'left' ? -L.w / 2 : tx.align === 'right' ? L.w / 2 - ln.w : -ln.w / 2;
        const py = -L.h / 2 + L.lh * (li + 0.5);
        ln.chars.forEach((chr, ci) => { items.push({ c: chr, x: px + ln.ws[ci] / 2, y: py, i: idx++ }); px += ln.ws[ci] + L.ls; });
      });
      const n = idx, vis = s.visible < 1 ? Math.floor(s.visible * n + 1e-6) : n;
      const mods = items.map((it) => {
        const m = { dx: 0, dy: 0, sc: 1, rot: 0, a: it.i < vis ? 1 : 0, hue: null };
        if (s.charFns) for (const fn of s.charFns) {
          const r = fn(it.i, n); if (!r) continue;
          if (r.dx) m.dx += r.dx; if (r.dy) m.dy += r.dy; if (r.sc != null) m.sc *= r.sc; if (r.rot) m.rot += r.rot; if (r.a != null) m.a *= r.a; if (r.hue != null) m.hue = r.hue;
        }
        return m;
      });
      const grad = tx.gradient && tx.gradient.on;
      const fillFor = (it, m) => {
        if (m.hue != null) return `hsl(${m.hue},90%,62%)`;
        if (grad) {
          const a = ((tx.gradient.angle || 0) * PI) / 180, gx = (Math.cos(a) * L.w) / 2, gy = (Math.sin(a) * L.h) / 2, ox = it.x + m.dx, oy = it.y + m.dy;
          const g = x.createLinearGradient(-gx - ox, -gy - oy, gx - ox, gy - oy);
          g.addColorStop(0, tx.gradient.c1); g.addColorStop(1, tx.gradient.c2); return g;
        }
        return tx.color;
      };
      const pass = (kind, setup) => {
        for (const it of items) {
          const m = mods[it.i]; if (m.a <= 0.001 || m.sc <= 0.001) continue;
          x.save(); x.globalAlpha *= U.clamp(m.a, 0, 1); x.translate(it.x + m.dx, it.y + m.dy);
          if (m.rot) x.rotate(m.rot); if (m.sc !== 1) x.scale(m.sc, m.sc);
          setup(it, m);
          if (kind === 'stroke') x.strokeText(it.c, 0, 0); else x.fillText(it.c, 0, 0);
          x.restore();
        }
      };
      const strokes = (tx.strokes || []).filter((st) => st.width > 0).slice().sort((a, b) => b.width - a.width);
      if (tx.shadow && tx.shadow.on) {
        x.save();
        x.shadowColor = U.rgba(tx.shadow.color || '#000000', tx.shadow.alpha == null ? 0.6 : tx.shadow.alpha);
        x.shadowBlur = (tx.shadow.blur || 0) * S; x.shadowOffsetX = (tx.shadow.x || 0) * S; x.shadowOffsetY = (tx.shadow.y || 0) * S;
        if (strokes.length) { x.lineWidth = strokes[0].width * 2 * S; pass('stroke', () => { x.strokeStyle = strokes[0].color; }); }
        else pass('fill', (it, m) => { x.fillStyle = tx.color === 'transparent' ? '#000' : fillFor(it, m); });
        x.restore();
      }
      for (const st of strokes) { x.lineWidth = st.width * 2 * S; pass('stroke', () => { x.strokeStyle = st.color; }); }
      if (tx.glow && tx.glow.on) {
        x.save(); x.shadowColor = tx.glow.color; x.shadowBlur = (tx.glow.blur || 20) * S;
        for (let k = 0; k < 2; k++) pass('fill', (it, m) => { x.fillStyle = tx.color === 'transparent' ? tx.glow.color : fillFor(it, m); });
        x.restore();
      }
      pass('fill', (it, m) => { x.fillStyle = fillFor(it, m); });
    }

    // テンプレート用サムネイル
    textThumb(cv, tx) {
      const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
      const L = this.layoutText(x, tx, 1);
      const k = Math.min((cv.width * 0.9) / L.boxW, (cv.height * 0.82) / L.boxH, 1.4);
      x.save(); x.translate(cv.width / 2, cv.height / 2); x.scale(k, k);
      this.drawText(x, L, tx, VE.ANIM.newState(), 1); x.restore();
    }
  }
  VE.Renderer = Renderer;
  VE.renderer = new Renderer();
})();
