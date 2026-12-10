/* トランジション : draw(ctx, A, B, p, W, H, R) */
(function () {
  const U = VE.util, E = U.ease, PI = Math.PI;
  const T = [];
  const add = (id, name, cat, draw) => T.push({ id, name, cat, draw });
  const clipDraw = (c, img, path) => { c.save(); c.beginPath(); path(); c.clip(); c.drawImage(img, 0, 0); c.restore(); };
  const fill = (c, W, H, col, a) => { c.save(); c.globalAlpha = U.clamp(a, 0, 1); c.fillStyle = col; c.fillRect(0, 0, W, H); c.restore(); };
  const scaled = (c, img, W, H, k, a = 1, rot = 0, ox = 0, oy = 0) => {
    c.save(); c.globalAlpha = a; c.translate(W / 2 + ox, H / 2 + oy); c.rotate(rot); c.scale(k, k); c.drawImage(img, -W / 2, -H / 2); c.restore();
  };
  const black = (c, W, H) => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); };

  // ── 基本 ──
  add('dissolve', 'ディゾルブ', '基本', (c, A, B, p) => { c.drawImage(A, 0, 0); c.globalAlpha = p; c.drawImage(B, 0, 0); c.globalAlpha = 1; });
  add('fadeBlack', '暗転', '基本', (c, A, B, p, W, H) => { if (p < 0.5) { c.drawImage(A, 0, 0); fill(c, W, H, '#000', p * 2); } else { c.drawImage(B, 0, 0); fill(c, W, H, '#000', (1 - p) * 2); } });
  add('fadeWhite', 'ホワイトアウト', '基本', (c, A, B, p, W, H) => { if (p < 0.5) { c.drawImage(A, 0, 0); fill(c, W, H, '#fff', p * 2); } else { c.drawImage(B, 0, 0); fill(c, W, H, '#fff', (1 - p) * 2); } });
  add('flash', 'フラッシュ', '基本', (c, A, B, p, W, H) => { c.drawImage(p < 0.5 ? A : B, 0, 0); fill(c, W, H, '#fff', Math.pow(1 - Math.abs(p - 0.5) * 2, 2)); });
  add('blur', 'ブラー', '基本', (c, A, B, p, W, H, R) => {
    const b = (1 - Math.abs(p - 0.5) * 2) * 30 * R.S;
    c.save(); c.filter = `blur(${b}px)`; c.drawImage(A, 0, 0); c.globalAlpha = E.inOutCubic(p); c.drawImage(B, 0, 0); c.restore();
  });
  add('lightLeak', '光漏れ', '基本', (c, A, B, p, W, H) => {
    c.drawImage(A, 0, 0); c.globalAlpha = E.inOutCubic(p); c.drawImage(B, 0, 0); c.globalAlpha = 1;
    const a = Math.sin(p * PI);
    c.save(); c.globalCompositeOperation = 'screen';
    const g = c.createRadialGradient(W * (0.2 + p * 0.6), H * 0.3, 0, W * (0.2 + p * 0.6), H * 0.3, Math.max(W, H) * 0.8);
    g.addColorStop(0, `rgba(255,220,150,${a})`); g.addColorStop(0.4, `rgba(255,120,40,${a * 0.8})`); g.addColorStop(1, 'rgba(255,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  });
  add('burn', 'フィルムバーン', '基本', (c, A, B, p, W, H) => {
    c.drawImage(p < 0.5 ? A : B, 0, 0);
    const a = Math.pow(Math.sin(p * PI), 1.5);
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createLinearGradient(0, H, W, 0);
    g.addColorStop(0, `rgba(255,80,0,${a})`); g.addColorStop(0.5, `rgba(255,200,80,${a})`); g.addColorStop(1, `rgba(255,255,230,${a})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  });

  // ── スライド ──
  const push = (dx, dy) => (c, A, B, p, W, H) => { const e = E.inOutCubic(p); black(c, W, H); c.drawImage(A, -dx * e * W, -dy * e * H); c.drawImage(B, dx * (1 - e) * W, dy * (1 - e) * H); };
  add('pushL', 'プッシュ（左）', 'スライド', push(1, 0));
  add('pushR', 'プッシュ（右）', 'スライド', push(-1, 0));
  add('pushU', 'プッシュ（上）', 'スライド', push(0, 1));
  add('pushD', 'プッシュ（下）', 'スライド', push(0, -1));
  const slide = (dx, dy) => (c, A, B, p, W, H) => { const e = E.outCubic(p); c.drawImage(A, 0, 0); c.drawImage(B, dx * (1 - e) * W, dy * (1 - e) * H); };
  add('slideL', 'スライド（左）', 'スライド', slide(1, 0));
  add('slideR', 'スライド（右）', 'スライド', slide(-1, 0));
  add('slideU', 'スライド（上）', 'スライド', slide(0, 1));
  add('slideD', 'スライド（下）', 'スライド', slide(0, -1));
  const whip = (dx, dy) => (c, A, B, p, W, H) => {
    const e = E.inOutCubic(p); black(c, W, H);
    for (let k = 0; k < 6; k++) {
      const off = e - k * 0.03 * Math.sin(p * PI);
      c.globalAlpha = k === 0 ? 1 : 0.25;
      c.drawImage(A, -dx * off * W, -dy * off * H);
      c.drawImage(B, dx * (1 - off) * W, dy * (1 - off) * H);
    }
    c.globalAlpha = 1;
  };
  add('whipL', 'ホイップパン', 'スライド', whip(1, 0));
  add('whipU', 'ホイップパン（縦）', 'スライド', whip(0, 1));
  add('cube', 'キューブ', 'スライド', (c, A, B, p, W, H) => {
    const e = E.inOutCubic(p); black(c, W, H);
    const wa = W * (1 - e), wb = W * e;
    if (wa > 1) { c.drawImage(A, 0, 0, W, H, 0, 0, wa, H); fill(c, wa, H, '#000', e * 0.6); }
    if (wb > 1) { c.save(); c.drawImage(B, 0, 0, W, H, wa, 0, wb, H); c.globalAlpha = (1 - e) * 0.6; c.fillStyle = '#000'; c.fillRect(wa, 0, wb, H); c.restore(); }
  });
  add('doors', '扉が開く', 'スライド', (c, A, B, p, W, H) => {
    const e = E.inOutCubic(p); c.drawImage(B, 0, 0);
    c.drawImage(A, 0, 0, W / 2, H, -e * W / 2, 0, W / 2, H);
    c.drawImage(A, W / 2, 0, W / 2, H, W / 2 + e * W / 2, 0, W / 2, H);
  });
  add('splitV', '上下分割', 'スライド', (c, A, B, p, W, H) => {
    const e = E.inOutCubic(p); c.drawImage(B, 0, 0);
    c.drawImage(A, 0, 0, W, H / 2, 0, -e * H / 2, W, H / 2);
    c.drawImage(A, 0, H / 2, W, H / 2, 0, H / 2 + e * H / 2, W, H / 2);
  });

  // ── ワイプ ──
  const wipe = (dir) => (c, A, B, p, W, H) => {
    const e = E.inOutCubic(p); c.drawImage(A, 0, 0);
    clipDraw(c, B, () => {
      if (dir === 'l') c.rect(W * (1 - e), 0, W * e, H);
      else if (dir === 'r') c.rect(0, 0, W * e, H);
      else if (dir === 'u') c.rect(0, H * (1 - e), W, H * e);
      else c.rect(0, 0, W, H * e);
    });
  };
  add('wipeL', 'ワイプ（左）', 'ワイプ', wipe('l'));
  add('wipeR', 'ワイプ（右）', 'ワイプ', wipe('r'));
  add('wipeU', 'ワイプ（上）', 'ワイプ', wipe('u'));
  add('wipeD', 'ワイプ（下）', 'ワイプ', wipe('d'));
  add('diag', '斜めワイプ', 'ワイプ', (c, A, B, p, W, H) => {
    const e = E.inOutCubic(p) * 2; c.drawImage(A, 0, 0);
    clipDraw(c, B, () => { c.moveTo(0, 0); c.lineTo(W * e, 0); c.lineTo(W * e - W, H); c.lineTo(0, H); c.lineTo(0, 0); });
  });
  add('circle', '円形', 'ワイプ', (c, A, B, p, W, H) => { c.drawImage(A, 0, 0); const r = E.inOutCubic(p) * Math.hypot(W, H) / 2; clipDraw(c, B, () => c.arc(W / 2, H / 2, Math.max(0.1, r), 0, PI * 2)); });
  add('circleClose', '円形（閉じる）', 'ワイプ', (c, A, B, p, W, H) => { c.drawImage(B, 0, 0); const r = (1 - E.inOutCubic(p)) * Math.hypot(W, H) / 2; clipDraw(c, A, () => c.arc(W / 2, H / 2, Math.max(0.1, r), 0, PI * 2)); });
  add('diamond', 'ダイヤ', 'ワイプ', (c, A, B, p, W, H) => {
    c.drawImage(A, 0, 0); const r = E.inOutCubic(p) * (W + H) / 1.6;
    clipDraw(c, B, () => { c.moveTo(W / 2, H / 2 - r); c.lineTo(W / 2 + r, H / 2); c.lineTo(W / 2, H / 2 + r); c.lineTo(W / 2 - r, H / 2); c.closePath(); });
  });
  add('heart', 'ハート', 'ワイプ', (c, A, B, p, W, H) => { c.drawImage(A, 0, 0); const s = E.inCubic(p) * Math.max(W, H) * 3; clipDraw(c, B, () => U.heartPath(c, W / 2, H / 2, Math.max(0.1, s), false)); });
  add('star', 'スター', 'ワイプ', (c, A, B, p, W, H) => { c.drawImage(A, 0, 0); const r = E.inCubic(p) * Math.max(W, H) * 1.8; clipDraw(c, B, () => U.starPath(c, W / 2, H / 2, Math.max(0.1, r), r * 0.45, 5, -PI / 2, false)); });
  add('clock', '時計回り', 'ワイプ', (c, A, B, p, W, H) => {
    c.drawImage(A, 0, 0); const a = E.inOutCubic(p) * PI * 2; const R = Math.hypot(W, H);
    if (a > 0.001) clipDraw(c, B, () => { c.moveTo(W / 2, H / 2); c.arc(W / 2, H / 2, R, -PI / 2, -PI / 2 + a); c.closePath(); });
  });
  add('blinds', 'ブラインド', 'ワイプ', (c, A, B, p, W, H) => {
    c.drawImage(A, 0, 0); const n = 10, h = H / n, e = E.inOutCubic(p);
    clipDraw(c, B, () => { for (let i = 0; i < n; i++) c.rect(0, i * h, W, h * e); });
  });
  add('blindsV', '縦ブラインド', 'ワイプ', (c, A, B, p, W, H) => {
    c.drawImage(A, 0, 0); const n = 8, w = W / n, e = E.inOutCubic(p);
    clipDraw(c, B, () => { for (let i = 0; i < n; i++) c.rect(i * w, 0, w * e, H); });
  });
  add('checker', 'チェッカー', 'ワイプ', (c, A, B, p, W, H) => {
    c.drawImage(A, 0, 0); const n = 6, s = Math.max(W, H) / n;
    clipDraw(c, B, () => {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const d = ((x + y) % 2) * 0.4; const q = U.clamp((p - d) / 0.6, 0, 1);
        if (q > 0) c.rect(x * s + s / 2 * (1 - q), y * s + s / 2 * (1 - q), s * q, s * q);
      }
    });
  });

  // ── ズーム・回転 ──
  add('zoomIn', 'ズームイン', 'ズーム', (c, A, B, p, W, H) => {
    black(c, W, H);
    if (p < 0.5) { const q = p * 2; for (let k = 0; k < 5; k++) scaled(c, A, W, H, 1 + E.inCubic(q) * 1.5 + k * 0.04 * q, k ? 0.2 : 1); }
    else { const q = (p - 0.5) * 2; for (let k = 0; k < 5; k++) scaled(c, B, W, H, 1 + (1 - E.outCubic(q)) * 0.8 + k * 0.04 * (1 - q), k ? 0.2 : 1); }
  });
  add('zoomOut', 'ズームアウト', 'ズーム', (c, A, B, p, W, H) => {
    c.drawImage(B, 0, 0); const e = E.inCubic(p); if (e < 0.99) scaled(c, A, W, H, 1 - e, 1 - e * 0.3);
  });
  add('zoomCross', 'クロスズーム', 'ズーム', (c, A, B, p, W, H) => {
    black(c, W, H); const e = E.inOutCubic(p);
    scaled(c, A, W, H, 1 + e * 0.8, 1); scaled(c, B, W, H, 1.8 - e * 0.8, e);
  });
  add('spin', 'スピン', 'ズーム', (c, A, B, p, W, H) => {
    black(c, W, H);
    if (p < 0.5) { const q = E.inCubic(p * 2); scaled(c, A, W, H, 1 + q * 0.5, 1, q * PI); }
    else { const q = E.outCubic((p - 0.5) * 2); scaled(c, B, W, H, 1.5 - q * 0.5, 1, -(1 - q) * PI); }
  });
  add('rotateOut', '回転', 'ズーム', (c, A, B, p, W, H) => {
    c.drawImage(B, 0, 0); const e = E.inCubic(p); if (e < 0.99) scaled(c, A, W, H, 1 - e, 1, e * PI * 1.5);
  });
  add('squeeze', 'スクイーズ', 'ズーム', (c, A, B, p, W, H) => {
    black(c, W, H);
    if (p < 0.5) { const k = Math.max(0.001, 1 - E.inCubic(p * 2)); c.save(); c.translate(W / 2, 0); c.scale(k, 1); c.drawImage(A, -W / 2, 0); c.restore(); }
    else { const k = Math.max(0.001, E.outCubic((p - 0.5) * 2)); c.save(); c.translate(W / 2, 0); c.scale(k, 1); c.drawImage(B, -W / 2, 0); c.restore(); }
  });
  add('flipV', '縦フリップ', 'ズーム', (c, A, B, p, W, H) => {
    black(c, W, H);
    if (p < 0.5) { const k = Math.max(0.001, Math.cos(p * PI)); c.save(); c.translate(0, H / 2); c.scale(1, k); c.drawImage(A, 0, -H / 2); c.restore(); }
    else { const k = Math.max(0.001, -Math.cos(p * PI)); c.save(); c.translate(0, H / 2); c.scale(1, k); c.drawImage(B, 0, -H / 2); c.restore(); }
  });

  // ── 特殊 ──
  add('pixelate', 'モザイク', '特殊', (c, A, B, p, W, H, R) => {
    const src = p < 0.5 ? A : B; const k = 1 - Math.abs(p - 0.5) * 2; const bs = Math.max(1, Math.round(1 + k * 40 * R.S));
    if (bs <= 1) { c.drawImage(src, 0, 0); return; }
    const sw = Math.max(1, Math.round(W / bs)), sh = Math.max(1, Math.round(H / bs));
    const sm = R.cv('pxsmall', sw, sh); const x = sm.getContext('2d'); x.clearRect(0, 0, sw, sh); x.drawImage(src, 0, 0, sw, sh);
    c.save(); c.imageSmoothingEnabled = false; c.drawImage(sm, 0, 0, sw, sh, 0, 0, W, H); c.restore();
  });
  add('glitch', 'グリッチ', '特殊', (c, A, B, p, W, H, R) => {
    const base = p < 0.5 ? A : B, other = p < 0.5 ? B : A; c.drawImage(base, 0, 0);
    const k = Math.sin(p * PI); const seed = Math.floor(p * 30);
    for (let j = 0; j < 12; j++) {
      if (U.hash(seed * 7 + j) > k) continue;
      const y = U.hash(seed * 31 + j) * H, h = (U.hash(seed * 17 + j) * 0.1 + 0.01) * H, off = (U.hash(seed * 13 + j) - 0.5) * W * 0.3 * k;
      c.drawImage(U.hash(j + seed) > 0.5 ? other : base, 0, y, W, h, off, y, W, h);
    }
    if (k > 0.3) R.rgbSplit(c, R.snap(), 10 * k * R.S, 0);
  });
  add('rgb', 'RGBスプリット', '特殊', (c, A, B, p, W, H, R) => {
    c.drawImage(A, 0, 0); c.globalAlpha = E.inOutCubic(p); c.drawImage(B, 0, 0); c.globalAlpha = 1;
    const k = Math.sin(p * PI); if (k > 0.05) R.rgbSplit(c, R.snap(), 24 * k * R.S, 4 * k * R.S);
  });
  add('shake', 'シェイク', '特殊', (c, A, B, p, W, H, R) => {
    black(c, W, H); const k = Math.sin(p * PI); const f = Math.floor(p * 40);
    scaled(c, p < 0.5 ? A : B, W, H, 1 + k * 0.1, 1, (U.hash(f + 2) - 0.5) * 0.06 * k, (U.hash(f) - 0.5) * W * 0.08 * k, (U.hash(f + 1) - 0.5) * H * 0.05 * k);
  });
  add('wave', '波紋', '特殊', (c, A, B, p, W, H, R) => {
    const src = p < 0.5 ? A : B; const k = Math.sin(p * PI); black(c, W, H);
    const step = Math.max(2, Math.round(4 * R.S));
    for (let y = 0; y < H; y += step) { const off = Math.sin(y * 0.04 / R.S + p * 20) * W * 0.05 * k; c.drawImage(src, 0, y, W, step, off, y, W, step); }
  });
  add('inkDrop', 'インク', '特殊', (c, A, B, p, W, H) => {
    c.drawImage(A, 0, 0); const e = E.inOutCubic(p); const R0 = Math.hypot(W, H) / 2;
    clipDraw(c, B, () => {
      for (let i = 0; i < 7; i++) {
        const cx = W * U.hash(i * 3.3), cy = H * U.hash(i * 5.1); const r = Math.max(0.1, e * R0 * (0.5 + U.hash(i) * 0.9));
        c.moveTo(cx + r, cy); c.arc(cx, cy, r, 0, PI * 2);
      }
    });
  });

  VE.TRANSITIONS = { list: T, byId: Object.fromEntries(T.map((t) => [t.id, t])) };
})();
