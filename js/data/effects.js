/* 画面エフェクト : apply(c, W, H, t, I, sp, R, dur)
   t=エフェクト開始からの秒 I=強さ(0-1) sp=速度 */
(function () {
  const U = VE.util, E = U.ease, PI = Math.PI, Hs = U.hash;
  const FX = [];
  const add = (id, name, cat, apply) => FX.push({ id, name, cat, apply });

  const zoomDraw = (c, R, k, ox = 0, oy = 0, rot = 0) => {
    const W = R.W, H = R.H, src = R.snap();
    c.save(); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    c.translate(W / 2 + ox, H / 2 + oy); c.rotate(rot); c.scale(k, k); c.drawImage(src, -W / 2, -H / 2); c.restore();
  };
  const overlay = (c, W, H, col, a, mode = 'source-over') => { c.save(); c.globalCompositeOperation = mode; c.globalAlpha = U.clamp(a, 0, 1); c.fillStyle = col; c.fillRect(0, 0, W, H); c.restore(); };
  const vignette = (c, W, H, a, col = '0,0,0') => {
    const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.55);
    g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${U.clamp(a, 0, 1)})`);
    c.save(); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  };
  const drawCover = (c, src, x, y, w, h, W, H) => {
    const k = Math.max(w / W, h / H), sw = w / k, sh = h / k;
    c.drawImage(src, (W - sw) / 2, (H - sh) / 2, sw, sh, x, y, w, h);
  };
  const each = (n, fn) => { for (let i = 0; i < n; i++) fn(i, Hs(i * 1.17 + 0.3), Hs(i * 2.31 + 0.7), Hs(i * 3.77 + 0.1), Hs(i * 5.13 + 0.9)); };

  // ── 基本 ──
  add('zoomBeat', 'ズームビート', '基本', (c, W, H, t, I, sp, R) => { const ph = (t * sp * 2) % 1; zoomDraw(c, R, 1 + 0.15 * I * Math.pow(1 - ph, 3)); });
  add('heartbeat', '心拍', '基本', (c, W, H, t, I, sp, R) => { const ph = (t * sp) % 1; zoomDraw(c, R, 1 + 0.1 * I * (Math.exp(-Math.pow((ph - 0.1) / 0.05, 2)) + 0.7 * Math.exp(-Math.pow((ph - 0.3) / 0.05, 2)))); });
  add('shake', '揺れ', '基本', (c, W, H, t, I, sp, R) => { const k = Math.floor(t * 24 * sp), a = W * 0.025 * I; zoomDraw(c, R, 1 + 0.05 * I, (Hs(k) - 0.5) * 2 * a, (Hs(k + 0.5) - 0.5) * 2 * a); });
  add('quake', '地震', '基本', (c, W, H, t, I, sp, R) => { const k = Math.floor(t * 30 * sp), a = W * 0.06 * I; zoomDraw(c, R, 1 + 0.12 * I, (Hs(k) - 0.5) * 2 * a, (Hs(k + 0.5) - 0.5) * 2 * a, (Hs(k + 0.7) - 0.5) * 0.08 * I); });
  add('sway', 'ゆらぎカメラ', '基本', (c, W, H, t, I, sp, R) => { zoomDraw(c, R, 1.06 + 0.02 * Math.sin(t * sp), Math.sin(t * 1.3 * sp) * W * 0.015 * I, Math.cos(t * 1.1 * sp) * H * 0.01 * I, Math.sin(t * 0.9 * sp) * 0.02 * I); });
  add('flash', 'フラッシュ', '基本', (c, W, H, t, I, sp) => { const ph = (t * sp * 2) % 1; overlay(c, W, H, '#fff', Math.pow(1 - ph, 4) * I * 0.9); });
  add('strobe', 'ストロボ', '基本', (c, W, H, t, I, sp) => { if (Math.floor(t * 12 * sp) % 2) overlay(c, W, H, '#000', I * 0.85); });
  add('fadeInBlack', 'フェードイン（黒）', '基本', (c, W, H, t, I, sp, R, d) => overlay(c, W, H, '#000', 1 - U.clamp(t / (d || 1), 0, 1)));
  add('fadeOutBlack', 'フェードアウト（黒）', '基本', (c, W, H, t, I, sp, R, d) => overlay(c, W, H, '#000', U.clamp(t / (d || 1), 0, 1)));
  add('fadeOutWhite', 'ホワイトアウト', '基本', (c, W, H, t, I, sp, R, d) => overlay(c, W, H, '#fff', U.clamp(t / (d || 1), 0, 1)));
  add('blur', 'ぼかし', '基本', (c, W, H, t, I, sp, R) => { const src = R.snap(); c.save(); c.filter = `blur(${18 * I * R.S}px)`; c.drawImage(src, 0, 0); c.restore(); });
  add('zoomBlur', 'ズームブラー', '基本', (c, W, H, t, I, sp, R) => {
    const src = R.snap(); c.save();
    for (let i = 1; i <= 6; i++) { c.globalAlpha = 0.2; const k = 1 + i * 0.025 * I; c.setTransform(k, 0, 0, k, W / 2 * (1 - k), H / 2 * (1 - k)); c.drawImage(src, 0, 0); }
    c.restore();
  });
  add('motionBlur', 'モーションブラー', '基本', (c, W, H, t, I, sp, R) => { const src = R.snap(); c.save(); for (let i = -3; i <= 3; i++) { if (!i) continue; c.globalAlpha = 0.18; c.drawImage(src, i * 6 * I * R.S, 0); } c.restore(); });
  add('glow', 'ソフトグロー', '基本', (c, W, H, t, I, sp, R) => { const src = R.snap(); c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.65 * I; c.filter = `blur(${16 * R.S}px)`; c.drawImage(src, 0, 0); c.restore(); });
  add('vignette', 'ビネット', '基本', (c, W, H, t, I) => vignette(c, W, H, 0.9 * I));
  add('letterbox', 'シネマ黒帯', '基本', (c, W, H, t, I) => { const h = H * 0.12 * I * E.outCubic(U.clamp(t * 1.5, 0, 1)); c.fillStyle = '#000'; c.fillRect(0, 0, W, h); c.fillRect(0, H - h, W, h); });
  add('wave', 'ゆらぎ', '基本', (c, W, H, t, I, sp, R) => {
    const src = R.snap(), step = Math.max(2, Math.round(3 * R.S));
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += step) c.drawImage(src, 0, y, W, step, Math.sin(y * 0.03 / R.S + t * 4 * sp) * W * 0.02 * I, y, W, step);
  });
  add('spotlight', 'スポットライト', '基本', (c, W, H, t, I, sp) => {
    const x = W * (0.5 + 0.3 * Math.sin(t * 0.8 * sp)), y = H * (0.5 + 0.2 * Math.cos(t * 0.6 * sp)), r = Math.min(W, H) * 0.35;
    const g = c.createRadialGradient(x, y, r * 0.6, x, y, r * 1.2);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.85 * I})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  });
  add('tiltShift', 'ミニチュア', '基本', (c, W, H, t, I, sp, R) => {
    const src = R.snap(), b = R.tmp(1), x = b.getContext('2d');
    x.save(); x.clearRect(0, 0, W, H); x.filter = `blur(${10 * I * R.S}px)`; x.drawImage(src, 0, 0); x.filter = 'none';
    x.globalCompositeOperation = 'destination-out';
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.35, 'rgba(0,0,0,1)'); g.addColorStop(0.65, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore();
    c.save(); c.filter = 'saturate(1.3)'; c.drawImage(src, 0, 0); c.filter = 'none'; c.drawImage(b, 0, 0); c.restore();
  });
  add('afterimage', '残像', '基本', (c, W, H, t, I, sp, R) => {
    const src = R.snap(), h = R.cv('afterHist'), x = h.getContext('2d');
    if (R._afterT == null || Math.abs(R.t - R._afterT) > 0.25) { x.globalAlpha = 1; x.drawImage(src, 0, 0); }
    else { x.globalAlpha = 0.25 + (1 - I) * 0.5; x.drawImage(src, 0, 0); x.globalAlpha = 1; }
    R._afterT = R.t;
    c.save(); c.globalAlpha = 0.65 * I; c.drawImage(h, 0, 0); c.restore();
  });

  // ── レトロ ──
  add('vhs', 'VHS', 'レトロ', (c, W, H, t, I, sp, R) => {
    const S = R.S;
    R.rgbSplit(c, R.snap(), 4 * I * S, 0);
    const src = R.snap();
    const by = ((t * 0.3 * sp) % 1.2 - 0.1) * H, bh = H * 0.05;
    c.drawImage(src, 0, by, W, bh, (Hs(Math.floor(t * 20)) - 0.5) * 20 * S * I, by, W, bh);
    c.save(); c.globalAlpha = 0.18 * I; c.fillStyle = '#000';
    for (let y = 0; y < H; y += 3 * S) c.fillRect(0, y, W, 1.2 * S);
    c.globalAlpha = 0.12 * I; c.globalCompositeOperation = 'screen'; c.fillStyle = R.noisePattern(c, t); c.fillRect(0, 0, W, H);
    c.restore();
    c.save(); c.font = `bold ${28 * S}px "DotGothic16", monospace`; c.fillStyle = '#fff'; c.shadowColor = '#000'; c.shadowBlur = 4 * S;
    c.globalAlpha = 0.9; c.fillText('PLAY ▶', 30 * S, 50 * S);
    const tt = R.t; c.fillText(`${String(Math.floor(tt / 3600)).padStart(2, '0')}:${String(Math.floor(tt / 60) % 60).padStart(2, '0')}:${String(Math.floor(tt) % 60).padStart(2, '0')}`, 30 * S, H - 40 * S);
    c.restore();
  });
  add('oldFilm', '古いフィルム', 'レトロ', (c, W, H, t, I, sp, R) => {
    const src = R.snap(), k = Math.floor(t * 18 * sp), fl = 0.92 + Hs(k) * 0.12;
    c.save(); c.filter = `sepia(${0.8 * I}) contrast(1.1) brightness(${fl})`; c.drawImage(src, 0, 0, W, H, (Hs(k + 3) - 0.5) * 3 * R.S, (Hs(k + 4) - 0.5) * 4 * R.S, W, H); c.restore();
    c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.35 * I; c.fillStyle = R.noisePattern(c, t); c.fillRect(0, 0, W, H); c.restore();
    c.save(); c.strokeStyle = 'rgba(30,20,10,0.5)'; c.lineWidth = 1.5 * R.S;
    for (let i = 0; i < 3; i++) if (Hs(k * 3 + i) > 0.5) { const x = Hs(k * 7 + i) * W; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + (Hs(i + k) - 0.5) * 20, H); c.stroke(); }
    c.fillStyle = 'rgba(20,10,0,0.6)';
    for (let i = 0; i < 6; i++) if (Hs(k * 5 + i * 9) > 0.6) { c.beginPath(); c.arc(Hs(k + i * 2.2) * W, Hs(k + i * 3.3) * H, (1 + Hs(i * k) * 3) * R.S, 0, PI * 2); c.fill(); }
    c.restore();
    vignette(c, W, H, 0.7 * I, '30,15,0');
  });
  add('grain', 'フィルムグレイン', 'レトロ', (c, W, H, t, I, sp, R) => { c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.6 * I; c.fillStyle = R.noisePattern(c, t); c.fillRect(0, 0, W, H); c.restore(); });
  add('scanlines', '走査線', 'レトロ', (c, W, H, t, I, sp, R) => { c.save(); c.fillStyle = `rgba(0,0,0,${0.35 * I})`; for (let y = ((t * 20 * sp) % 4) * R.S; y < H; y += 4 * R.S) c.fillRect(0, y, W, 1.6 * R.S); c.restore(); });
  add('crt', 'ブラウン管', 'レトロ', (c, W, H, t, I, sp, R) => {
    R.rgbSplit(c, R.snap(), 2.5 * R.S * I, 0);
    c.save(); c.fillStyle = `rgba(0,0,0,${0.3 * I})`; for (let y = 0; y < H; y += 3 * R.S) c.fillRect(0, y, W, 1.2 * R.S); c.restore();
    overlay(c, W, H, '#fff', 0.03 * Math.sin(t * 60), 'screen');
    vignette(c, W, H, 0.85 * I);
  });
  add('camcorder', 'ビデオカメラ', 'レトロ', (c, W, H, t, I, sp, R) => {
    const S = R.S, m = 36 * S, L = 50 * S;
    c.save(); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3 * S;
    [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(([x, y, dx, dy]) => { c.beginPath(); c.moveTo(x, y + dy * L); c.lineTo(x, y); c.lineTo(x + dx * L, y); c.stroke(); });
    c.beginPath(); c.moveTo(W / 2 - 15 * S, H / 2); c.lineTo(W / 2 + 15 * S, H / 2); c.moveTo(W / 2, H / 2 - 15 * S); c.lineTo(W / 2, H / 2 + 15 * S); c.stroke();
    c.font = `bold ${26 * S}px monospace`; c.fillStyle = '#fff'; c.textBaseline = 'middle';
    if (Math.floor(R.t * 2) % 2 === 0) { c.fillStyle = '#ff2a2a'; c.beginPath(); c.arc(m + 22 * S, m + 40 * S, 9 * S, 0, PI * 2); c.fill(); }
    c.fillStyle = '#fff'; c.fillText('REC', m + 40 * S, m + 40 * S);
    const tt = R.t; c.fillText(`${String(Math.floor(tt / 60)).padStart(2, '0')}:${String(Math.floor(tt) % 60).padStart(2, '0')}:${String(Math.floor((tt % 1) * 30)).padStart(2, '0')}`, m + 18 * S, H - m - 40 * S);
    c.strokeRect(W - m - 80 * S, m + 28 * S, 56 * S, 24 * S); c.fillRect(W - m - 76 * S, m + 32 * S, 36 * S, 16 * S); c.fillRect(W - m - 24 * S, m + 35 * S, 5 * S, 10 * S);
    c.restore();
  });

  // ── グリッチ ──
  add('rgbSplit', 'RGB分離', 'グリッチ', (c, W, H, t, I, sp, R) => R.rgbSplit(c, R.snap(), 10 * I * R.S * (1 + 0.5 * Math.sin(t * 3 * sp)), 2 * R.S * I));
  add('glitch', 'グリッチ', 'グリッチ', (c, W, H, t, I, sp, R) => {
    const src = R.snap(), k = Math.floor(t * 15 * sp);
    const n = Math.round(4 + 10 * I);
    for (let j = 0; j < n; j++) {
      if (Hs(k * 3 + j) > 0.4 + 0.5 * I) continue;
      const y = Hs(k * 31 + j) * H, h = (Hs(k * 17 + j) * 0.08 + 0.01) * H, off = (Hs(k * 13 + j) - 0.5) * W * 0.15 * I;
      c.drawImage(src, 0, y, W, h, off, y, W, h);
    }
    if (Hs(k + 0.77) > 0.5) R.rgbSplit(c, R.snap(), (6 + Hs(k) * 10) * I * R.S, 0);
  });
  add('digital', 'デジタルノイズ', 'グリッチ', (c, W, H, t, I, sp, R) => {
    const k = Math.floor(t * 12 * sp), cols = ['#ff00ff', '#00ffff', '#ffff00', '#ffffff', '#000000', '#00ff00'];
    c.save();
    for (let j = 0; j < 30 * I; j++) { if (Hs(k * 9 + j) > 0.6) continue; c.globalAlpha = 0.5 + Hs(j + k) * 0.5; c.fillStyle = cols[Math.floor(Hs(k + j * 3) * cols.length)]; c.fillRect(Hs(k * 5 + j) * W, Hs(k * 7 + j) * H, Hs(k * 11 + j) * W * 0.3, Hs(k * 13 + j) * 12 * R.S + 2); }
    c.restore();
  });
  add('pixelate', 'モザイク', 'グリッチ', (c, W, H, t, I, sp, R) => {
    const bs = Math.max(2, Math.round((4 + 36 * I) * R.S)), sw = Math.max(1, Math.round(W / bs)), sh = Math.max(1, Math.round(H / bs));
    const src = R.snap(), sm = R.cv('fxpx', sw, sh), x = sm.getContext('2d'); x.drawImage(src, 0, 0, sw, sh);
    c.save(); c.imageSmoothingEnabled = false; c.drawImage(sm, 0, 0, sw, sh, 0, 0, W, H); c.restore();
  });
  add('invertFlash', 'ネガ反転', 'グリッチ', (c, W, H, t, I, sp, R) => { if (Math.floor(t * 4 * sp) % 2) { const src = R.snap(); c.save(); c.filter = 'invert(1)'; c.drawImage(src, 0, 0); c.restore(); } });
  add('rainbow', 'レインボー', 'グリッチ', (c, W, H, t, I, sp, R) => { const src = R.snap(); c.save(); c.filter = `hue-rotate(${(t * 180 * sp) % 360}deg) saturate(${1 + I})`; c.drawImage(src, 0, 0); c.restore(); });
  add('neonEdge', 'ネオン', 'グリッチ', (c, W, H, t, I, sp, R) => {
    const src = R.snap(); c.save(); c.filter = `contrast(1.6) saturate(2.5) hue-rotate(${(t * 90 * sp) % 360}deg)`; c.drawImage(src, 0, 0);
    c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.6 * I; c.filter = `blur(${10 * R.S}px) saturate(3)`; c.drawImage(src, 0, 0); c.restore();
  });

  // ── 分割 ──
  add('mirror', 'ミラー（左右）', '分割', (c, W, H, t, I, sp, R) => { const src = R.snap(); c.save(); c.translate(W, 0); c.scale(-1, 1); c.drawImage(src, 0, 0, W / 2, H, 0, 0, W / 2, H); c.restore(); });
  add('mirrorV', 'ミラー（上下）', '分割', (c, W, H, t, I, sp, R) => { const src = R.snap(); c.save(); c.translate(0, H); c.scale(1, -1); c.drawImage(src, 0, 0, W, H / 2, 0, 0, W, H / 2); c.restore(); });
  const grid = (cols, rows) => (c, W, H, t, I, sp, R) => {
    const src = R.snap(), w = W / cols, h = H / rows;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) drawCover(c, src, x * w, y * h, w, h, W, H);
  };
  add('split2', '2分割', '分割', (c, W, H, ...a) => (W > H ? grid(2, 1) : grid(1, 2))(c, W, H, ...a));
  add('split3', '3分割', '分割', (c, W, H, ...a) => (W > H ? grid(3, 1) : grid(1, 3))(c, W, H, ...a));
  add('split4', '4分割', '分割', grid(2, 2));
  add('split9', '9分割', '分割', grid(3, 3));
  add('kaleido', '万華鏡', '分割', (c, W, H, t, I, sp, R) => {
    const src = R.snap(), w = W / 2, h = H / 2;
    c.save();
    c.translate(W / 2, H / 2); c.rotate(t * 0.3 * sp * I);
    for (let i = 0; i < 4; i++) { c.save(); c.scale(i % 2 ? -1 : 1, i > 1 ? -1 : 1); c.drawImage(src, W / 4, H / 4, w, h, -w * 1.2, -h * 1.2, w * 1.2, h * 1.2); c.restore(); }
    c.restore();
  });

  // ── パーティクル ──
  add('snow', '雪', 'パーティクル', (c, W, H, t, I, sp, R) => {
    const S = R.S; c.save(); c.fillStyle = '#fff';
    each(Math.round(40 + 160 * I), (i, r1, r2, r3, r4) => {
      const v = (0.04 + 0.08 * r2) * H * sp, y = ((r4 * H + t * v) % (H + 40)) - 20, x = r1 * W + Math.sin(t * (0.5 + r3) + i) * 30 * S;
      c.globalAlpha = 0.5 + 0.5 * r2; c.beginPath(); c.arc(x, y, (1.5 + 3.5 * r3) * S, 0, PI * 2); c.fill();
    });
    c.restore();
  });
  add('rain', '雨', 'パーティクル', (c, W, H, t, I, sp, R) => {
    const S = R.S; overlay(c, W, H, '#102030', 0.2 * I); c.save(); c.strokeStyle = 'rgba(200,220,255,0.55)'; c.lineWidth = 1.5 * S;
    each(Math.round(60 + 200 * I), (i, r1, r2, r3, r4) => {
      const v = (1.2 + r2) * H * sp, y = ((r4 * H + t * v) % (H + 100)) - 50, x = ((r1 * W + y * 0.15) % W), l = (15 + 25 * r3) * S;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + l * 0.15, y + l); c.stroke();
    });
    c.restore();
  });
  const petals = (cols) => (c, W, H, t, I, sp, R) => {
    const S = R.S; c.save();
    each(Math.round(15 + 60 * I), (i, r1, r2, r3, r4) => {
      const v = (0.05 + 0.08 * r2) * H * sp, y = ((r4 * H + t * v) % (H + 60)) - 30, x = (r1 * W + t * 25 * S * sp + Math.sin(t * (0.7 + r3) + i) * 40 * S) % (W + 40) - 20;
      c.save(); c.translate(x, y); c.rotate(t * (1 + r3) * 2 + i); c.scale(Math.cos(t * 3 * r2 + i), 1);
      c.fillStyle = cols[i % cols.length]; c.globalAlpha = 0.9; c.beginPath(); c.ellipse(0, 0, (6 + 6 * r3) * S, (4 + 3 * r3) * S, 0, 0, PI * 2); c.fill(); c.restore();
    });
    c.restore();
  };
  add('sakura', '桜吹雪', 'パーティクル', petals(['#ffc0d4', '#ffb0c8', '#ffd6e4', '#ff9ec0']));
  add('leaves', '落ち葉', 'パーティクル', petals(['#e8792b', '#d9481c', '#f2b134', '#b8541a']));
  add('confetti', '紙吹雪', 'パーティクル', (c, W, H, t, I, sp, R) => {
    const S = R.S, cols = ['#ff4d6d', '#ffd60a', '#4cc9f0', '#80ed99', '#c77dff', '#ff8fab'];
    c.save();
    each(Math.round(30 + 120 * I), (i, r1, r2, r3, r4) => {
      const v = (0.12 + 0.15 * r2) * H * sp, y = ((r4 * H + t * v) % (H + 40)) - 20, x = r1 * W + Math.sin(t * 2 + i) * 20 * S;
      c.save(); c.translate(x, y); c.rotate(t * 4 * r3 + i); c.scale(1, Math.cos(t * 6 * r2 + i)); c.fillStyle = cols[i % cols.length]; c.fillRect(-6 * S, -3.5 * S, 12 * S, 7 * S); c.restore();
    });
    c.restore();
  });
  add('hearts', 'ハート', 'パーティクル', (c, W, H, t, I, sp, R) => {
    const S = R.S, cols = ['#ff4d6d', '#ff8fab', '#ffb3c6', '#ff0a54']; c.save();
    each(Math.round(10 + 40 * I), (i, r1, r2, r3, r4) => {
      const v = (0.08 + 0.1 * r2) * H * sp, y = H + 40 - ((r4 * (H + 80) + t * v) % (H + 80)), x = r1 * W + Math.sin(t * 1.5 + i) * 25 * S;
      c.globalAlpha = U.clamp(y / H, 0, 1) * 0.9; c.fillStyle = cols[i % cols.length]; U.heartPath(c, x, y, (14 + 18 * r3) * S); c.fill();
    });
    c.restore();
  });
  add('bubbles', '泡', 'パーティクル', (c, W, H, t, I, sp, R) => {
    const S = R.S; c.save(); c.lineWidth = 1.5 * S;
    each(Math.round(10 + 40 * I), (i, r1, r2, r3, r4) => {
      const v = (0.06 + 0.08 * r2) * H * sp, y = H + 40 - ((r4 * (H + 80) + t * v) % (H + 80)), x = r1 * W + Math.sin(t * 1.2 + i) * 20 * S, r = (6 + 18 * r3) * S;
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.fillStyle = 'rgba(180,230,255,0.15)'; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.35, r * 0.18, 0, PI * 2); c.fill();
    });
    c.restore();
  });
  const sparkleShape = (c, x, y, s) => { c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill(); };
  add('sparkle', 'キラキラ', 'パーティクル', (c, W, H, t, I, sp, R) => {
    const S = R.S; c.save(); c.globalCompositeOperation = 'lighter'; c.shadowColor = '#fff7c2'; c.shadowBlur = 12 * S;
    each(Math.round(8 + 30 * I), (i, r1, r2, r3, r4) => {
      const per = 1.2 + r2, cyc = Math.floor(t * sp / per + r4), ph = (t * sp / per + r4) % 1;
      const x = Hs(i * 7 + cyc * 13.1) * W, y = Hs(i * 3 + cyc * 7.7) * H, s = Math.sin(ph * PI) * (8 + 16 * r3) * S;
      c.fillStyle = i % 3 ? '#fffbe0' : '#ffe27a'; sparkleShape(c, x, y, s);
    });
    c.restore();
  });
  add('stars', '星空', 'パーティクル', (c, W, H, t, I, sp, R) => {
    const S = R.S; c.save(); c.fillStyle = '#fff';
    each(Math.round(40 + 120 * I), (i, r1, r2, r3) => { c.globalAlpha = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 3 * (0.5 + r3) * sp + i * 7)); c.beginPath(); c.arc(r1 * W, r2 * H, (0.8 + 1.8 * r3) * S, 0, PI * 2); c.fill(); });
    c.restore();
  });
  add('fireworks', '花火', 'パーティクル', (c, W, H, t, I, sp, R) => {
    const S = R.S; c.save(); c.globalCompositeOperation = 'lighter';
    const nb = Math.round(2 + 4 * I);
    for (let b = 0; b < nb; b++) {
      const per = 2.2, tt = t * sp + b * (per / nb), cyc = Math.floor(tt / per), ph = (tt % per) / per;
      const cx = W * (0.15 + 0.7 * Hs(cyc * 3 + b)), cy = H * (0.15 + 0.35 * Hs(cyc * 5 + b)), hue = Math.floor(Hs(cyc * 7 + b) * 360);
      const rad = E.outCubic(ph) * Math.min(W, H) * (0.2 + 0.1 * Hs(b + cyc));
      c.fillStyle = `hsla(${hue},100%,65%,${1 - ph})`;
      for (let k = 0; k < 40; k++) { const a = (k / 40) * PI * 2; c.beginPath(); c.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad + ph * ph * 60 * S, 2.5 * S * (1 - ph * 0.5), 0, PI * 2); c.fill(); }
    }
    c.restore();
  });
  add('bokeh', '光の粒', 'パーティクル', (c, W, H, t, I, sp, R) => {
    const S = R.S; c.save(); c.globalCompositeOperation = 'screen';
    const cols = ['255,200,120', '255,140,180', '150,200,255', '255,255,200'];
    each(Math.round(8 + 25 * I), (i, r1, r2, r3) => {
      const x = (r1 * W + Math.sin(t * 0.3 * sp + i) * 60 * S), y = (r2 * H + Math.cos(t * 0.25 * sp + i * 2) * 60 * S), r = (20 + 50 * r3) * S;
      const g = c.createRadialGradient(x, y, 0, x, y, r); const col = cols[i % 4];
      g.addColorStop(0, `rgba(${col},0.55)`); g.addColorStop(0.7, `rgba(${col},0.25)`); g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill();
    });
    c.restore();
  });

  // ── 光 ──
  add('lightLeak', '光漏れ', '光', (c, W, H, t, I, sp) => {
    c.save(); c.globalCompositeOperation = 'screen';
    [['255,140,40', 0], ['255,60,80', 2], ['255,220,120', 4]].forEach(([col, o]) => {
      const x = W * (0.5 + 0.6 * Math.sin(t * 0.5 * sp + o)), y = H * (0.5 + 0.5 * Math.cos(t * 0.4 * sp + o * 1.3)), r = Math.max(W, H) * 0.6;
      const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${0.7 * I})`); g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    });
    c.restore();
  });
  add('lensFlare', 'レンズフレア', '光', (c, W, H, t, I, sp) => {
    const x = W * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.3 * sp))), y = H * 0.22, R0 = Math.min(W, H);
    c.save(); c.globalCompositeOperation = 'screen';
    let g = c.createRadialGradient(x, y, 0, x, y, R0 * 0.35); g.addColorStop(0, `rgba(255,255,240,${I})`); g.addColorStop(0.2, `rgba(255,220,160,${0.6 * I})`); g.addColorStop(1, 'rgba(255,180,100,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const dx = W / 2 - x, dy = H / 2 - y;
    [[0.5, 0.05, '120,200,255'], [0.8, 0.09, '255,160,220'], [1.2, 0.04, '200,255,180'], [1.6, 0.12, '255,200,120']].forEach(([k, r, col]) => {
      const gx = x + dx * k * 2, gy = y + dy * k * 2;
      const gg = c.createRadialGradient(gx, gy, 0, gx, gy, R0 * r); gg.addColorStop(0, `rgba(${col},${0.35 * I})`); gg.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = gg; c.beginPath(); c.arc(gx, gy, R0 * r, 0, PI * 2); c.fill();
    });
    c.restore();
  });
  add('rays', '光芒', '光', (c, W, H, t, I, sp) => {
    c.save(); c.globalCompositeOperation = 'screen';
    const ox = W * 0.15, oy = -H * 0.05, L = Math.hypot(W, H) * 1.2;
    for (let i = 0; i < 7; i++) {
      const a = 0.5 + i * 0.12 + Math.sin(t * 0.5 * sp + i) * 0.03, w = 0.03 + Hs(i) * 0.04;
      const g = c.createLinearGradient(ox, oy, ox + Math.cos(a) * L, oy + Math.sin(a) * L);
      g.addColorStop(0, `rgba(255,240,200,${0.45 * I * (0.6 + 0.4 * Math.sin(t * 2 * sp + i * 2))})`); g.addColorStop(1, 'rgba(255,240,200,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + Math.cos(a - w) * L, oy + Math.sin(a - w) * L); c.lineTo(ox + Math.cos(a + w) * L, oy + Math.sin(a + w) * L); c.closePath(); c.fill();
    }
    c.restore();
  });
  add('neonFrame', 'ネオンフレーム', '光', (c, W, H, t, I, sp, R) => {
    const S = R.S, m = 26 * S, col = `hsl(${(t * 120 * sp) % 360},100%,60%)`;
    c.save(); c.strokeStyle = col; c.lineWidth = 6 * S; c.shadowColor = col; c.shadowBlur = 25 * S * I;
    for (let k = 0; k < 2; k++) { U.roundRect(c, m, m, W - m * 2, H - m * 2, 24 * S); c.stroke(); }
    c.restore();
  });
  add('sunGlow', 'サンライト', '光', (c, W, H, t, I) => {
    c.save(); c.globalCompositeOperation = 'soft-light';
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, `rgba(255,200,80,${0.9 * I})`); g.addColorStop(1, 'rgba(255,120,40,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  });

  // ── マンガ ──
  add('speedLines', '集中線', 'マンガ', (c, W, H, t, I, sp, R) => {
    const k = Math.floor(t * 12 * sp), cx = W / 2, cy = H / 2, L = Math.hypot(W, H), n = Math.round(60 + 100 * I);
    c.save(); c.fillStyle = 'rgba(0,0,0,0.85)';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2 + (Hs(k * 3 + i) - 0.5) * 0.05, r0 = Math.min(W, H) * (0.28 + 0.2 * Hs(k + i * 1.7)), w = 0.004 + Hs(i * 3 + k) * 0.01;
      c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a - w) * L, cy + Math.sin(a - w) * L); c.lineTo(cx + Math.cos(a + w) * L, cy + Math.sin(a + w) * L); c.closePath(); c.fill();
    }
    c.restore();
  });
  add('speedLinesW', '集中線（白）', 'マンガ', (c, W, H, t, I, sp, R) => {
    const k = Math.floor(t * 12 * sp), cx = W / 2, cy = H / 2, L = Math.hypot(W, H), n = Math.round(60 + 100 * I);
    c.save(); c.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2 + (Hs(k * 3 + i) - 0.5) * 0.05, r0 = Math.min(W, H) * (0.28 + 0.2 * Hs(k + i * 1.7)), w = 0.004 + Hs(i * 3 + k) * 0.01;
      c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a - w) * L, cy + Math.sin(a - w) * L); c.lineTo(cx + Math.cos(a + w) * L, cy + Math.sin(a + w) * L); c.closePath(); c.fill();
    }
    c.restore();
  });
  add('shockFlash', '衝撃', 'マンガ', (c, W, H, t, I, sp, R) => {
    const ph = (t * sp * 1.5) % 1; zoomDraw(c, R, 1 + 0.1 * I * Math.pow(1 - ph, 4), (Hs(Math.floor(t * 30)) - 0.5) * 20 * R.S * (1 - ph));
    if (ph < 0.15) { const src = R.snap(); c.save(); c.filter = 'invert(1) grayscale(1) contrast(2)'; c.globalAlpha = I; c.drawImage(src, 0, 0); c.restore(); }
  });
  add('halftone', 'ハーフトーン', 'マンガ', (c, W, H, t, I, sp, R) => {
    const step = Math.max(4, Math.round(9 * R.S)), sw = Math.ceil(W / step), sh = Math.ceil(H / step);
    const src = R.snap(), sm = R.cv('halft', sw, sh), x = sm.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, sw, sh);
    const d = x.getImageData(0, 0, sw, sh).data;
    c.save(); c.globalAlpha = I; c.fillStyle = '#f4efe2'; c.fillRect(0, 0, W, H); c.fillStyle = '#1a1a1a';
    for (let yy = 0; yy < sh; yy++) for (let xx = 0; xx < sw; xx++) {
      const i = (yy * sw + xx) * 4, l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, r = (1 - l) * step * 0.62;
      if (r > 0.3) { c.beginPath(); c.arc(xx * step + step / 2, yy * step + step / 2, r, 0, PI * 2); c.fill(); }
    }
    c.restore();
  });

  VE.EFFECTS = { list: FX, byId: Object.fromEntries(FX.map((f) => [f.id, f])), cats: [...new Set(FX.map((f) => f.cat))] };
})();
