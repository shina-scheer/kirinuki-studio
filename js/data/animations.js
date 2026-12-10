/* アニメーション（入場 / 退場 / ループ） */
(function () {
  const U = VE.util, E = U.ease, PI = Math.PI, cl = U.clamp, H = U.hash;
  const ch = (s, fn) => (s.charFns || (s.charFns = [])).push(fn);
  const stag = (p, i, n, spread = 0.55) => {
    if (n <= 1) return p;
    const st = (i / (n - 1)) * spread;
    return cl((p - st) / (1 - spread), 0, 1);
  };
  const sc = (s, k) => { s.sx *= k; s.sy *= k; };

  // f(s, p, env) : p は 0→1 の進行度（p=1 で通常状態）
  const IN = [
    { id: 'fade', name: 'フェードイン', out: 'フェードアウト', f: (s, p) => { s.alpha *= E.outQuad(p); } },
    { id: 'zoomIn', name: 'ズームイン', out: '縮小して消える', f: (s, p) => { sc(s, 0.3 + 0.7 * E.outCubic(p)); s.alpha *= cl(p * 2, 0, 1); } },
    { id: 'zoomOut', name: '縮小イン', out: '拡大して消える', f: (s, p) => { sc(s, 2.2 - 1.2 * E.outCubic(p)); s.alpha *= cl(p * 2, 0, 1); } },
    { id: 'pop', name: 'ポップ', out: 'ポップアウト', f: (s, p) => { sc(s, Math.max(0, E.outBack(p))); s.alpha *= cl(p * 4, 0, 1); } },
    { id: 'bounceIn', name: 'バウンス', out: 'バウンスアウト', f: (s, p) => { sc(s, Math.max(0, E.outElastic(p))); s.alpha *= cl(p * 4, 0, 1); } },
    { id: 'slideL', name: '左からスライド', out: '左へスライド', f: (s, p, e) => { s.x -= (1 - E.outCubic(p)) * e.W * 0.6; s.alpha *= cl(p * 2, 0, 1); } },
    { id: 'slideR', name: '右からスライド', out: '右へスライド', f: (s, p, e) => { s.x += (1 - E.outCubic(p)) * e.W * 0.6; s.alpha *= cl(p * 2, 0, 1); } },
    { id: 'slideU', name: '上からスライド', out: '上へスライド', f: (s, p, e) => { s.y -= (1 - E.outCubic(p)) * e.H * 0.45; s.alpha *= cl(p * 2, 0, 1); } },
    { id: 'slideD', name: '下からスライド', out: '下へスライド', f: (s, p, e) => { s.y += (1 - E.outCubic(p)) * e.H * 0.45; s.alpha *= cl(p * 2, 0, 1); } },
    { id: 'rise', name: '浮かび上がる', out: '沈む', f: (s, p, e) => { const k = E.outCubic(p); s.y += (1 - k) * e.H * 0.06; s.alpha *= k; } },
    { id: 'drop', name: '落下', out: '跳ね上がる', f: (s, p, e) => { s.y -= (1 - E.outBounce(p)) * e.H * 0.5; s.alpha *= cl(p * 4, 0, 1); } },
    { id: 'rotateIn', name: '回転', out: '回転アウト', f: (s, p) => { const k = E.outCubic(p); s.rot -= (1 - k) * PI; sc(s, Math.max(0.01, k)); s.alpha *= p; } },
    { id: 'spin', name: 'スピン', out: 'スピンアウト', f: (s, p) => { const k = E.outCubic(p); s.rot += (1 - k) * PI * 2; sc(s, 0.2 + 0.8 * k); s.alpha *= cl(p * 2, 0, 1); } },
    { id: 'tumble', name: '転がり', out: '転がりアウト', f: (s, p, e) => { const k = E.outCubic(p); s.x -= (1 - k) * e.W * 0.6; s.rot -= (1 - k) * PI * 2; s.alpha *= cl(p * 2, 0, 1); } },
    { id: 'blurIn', name: 'ぼかし', out: 'ぼかしアウト', f: (s, p) => { const k = E.outCubic(p); s.blur += (1 - k) * 30; s.alpha *= k; } },
    { id: 'zoomBlur', name: 'ズームブラー', out: 'ズームブラーアウト', f: (s, p) => { const k = E.outCubic(p); sc(s, 1.8 - 0.8 * k); s.blur += (1 - k) * 20; s.alpha *= k; } },
    { id: 'wipeR', name: 'ワイプ（右へ）', out: 'ワイプ消去（左へ）', f: (s, p) => { s.wipe = { dir: 'r', p: E.inOutCubic(p) }; } },
    { id: 'wipeL', name: 'ワイプ（左へ）', out: 'ワイプ消去（右へ）', f: (s, p) => { s.wipe = { dir: 'l', p: E.inOutCubic(p) }; } },
    { id: 'wipeD', name: 'ワイプ（下へ）', out: 'ワイプ消去（上へ）', f: (s, p) => { s.wipe = { dir: 'd', p: E.inOutCubic(p) }; } },
    { id: 'wipeU', name: 'ワイプ（上へ）', out: 'ワイプ消去（下へ）', f: (s, p) => { s.wipe = { dir: 'u', p: E.inOutCubic(p) }; } },
    { id: 'openV', name: '縦に開く', out: '縦に閉じる', f: (s, p) => { s.sy *= Math.max(0.001, E.outCubic(p)); } },
    { id: 'openH', name: '横に開く', out: '横に閉じる', f: (s, p) => { s.sx *= Math.max(0.001, E.outCubic(p)); } },
    { id: 'flip', name: 'フリップ', out: 'フリップアウト', f: (s, p) => { s.sx *= Math.cos((1 - E.outBack(p)) * PI / 2); s.alpha *= cl(p * 3, 0, 1); } },
    { id: 'swing', name: 'スイング', out: 'スイングアウト', f: (s, p) => { s.rot += (1 - E.outElastic(p)) * 0.9; s.alpha *= cl(p * 3, 0, 1); } },
    { id: 'shakeIn', name: '揺れ', out: '揺れて消える', f: (s, p, e) => { s.x += Math.sin(p * PI * 10) * (1 - p) * e.W * 0.05; s.alpha *= cl(p * 3, 0, 1); } },
    { id: 'stretch', name: '伸縮', out: '伸縮アウト', f: (s, p) => { const k = Math.max(0.001, E.outElastic(p)); s.sy *= k; s.sx *= cl(2 - k, 0.5, 2); s.alpha *= cl(p * 4, 0, 1); } },
    { id: 'skewIn', name: '斜めスライド', out: '斜めスライドアウト', f: (s, p, e) => { const k = E.outCubic(p); s.x -= (1 - k) * e.W * 0.5; s.skew += (1 - k) * 0.7; s.alpha *= cl(p * 2, 0, 1); } },
    { id: 'glitchIn', name: 'グリッチ', out: 'グリッチアウト', f: (s, p, e) => { if (p >= 1) return; const k = Math.floor(p * 24); s.x += (H(k) - 0.5) * e.W * 0.12 * (1 - p); s.rgb += (1 - p) * 14; s.alpha *= H(k + 9) > 0.25 ? 1 : 0.15; } },
    { id: 'flash', name: 'フラッシュ', out: '点滅して消える', f: (s, p) => { if (p < 1) s.alpha *= Math.floor(p * 8) % 2 ? 1 : 0.12; } },
    { id: 'hueIn', name: 'カラフル', out: 'カラフルアウト', f: (s, p) => { s.hue += (1 - p) * 360; s.alpha *= cl(p * 2, 0, 1); } },
    // ── テキスト専用 ──
    { id: 'typewriter', name: 'タイプライター', out: 'タイプ消去', text: true, f: (s, p) => { s.visible = Math.min(s.visible, p); } },
    { id: 'charFade', name: '文字ごとフェード', out: '文字ごとフェードアウト', text: true, f: (s, p) => ch(s, (i, n) => ({ a: E.outQuad(stag(p, i, n, 0.6)) })) },
    { id: 'charRise', name: '文字ごと上昇', out: '文字ごと下降', text: true, f: (s, p, e) => ch(s, (i, n) => { const q = E.outCubic(stag(p, i, n, 0.6)); return { dy: (1 - q) * e.fs * 1.2, a: q }; }) },
    { id: 'charDrop', name: '文字ごと落下', out: '文字ごと跳ねる', text: true, f: (s, p, e) => ch(s, (i, n) => { const q = stag(p, i, n, 0.6); return { dy: -(1 - E.outBounce(q)) * e.fs * 2.5, a: cl(q * 4, 0, 1) }; }) },
    { id: 'charPop', name: '文字ごとポップ', out: '文字ごとポップアウト', text: true, f: (s, p) => ch(s, (i, n) => { const q = stag(p, i, n, 0.6); return { sc: Math.max(0, E.outBack(q)), a: cl(q * 4, 0, 1) }; }) },
    { id: 'charZoom', name: '文字ごと縮小', out: '文字ごと拡大', text: true, f: (s, p) => ch(s, (i, n) => { const q = E.outCubic(stag(p, i, n, 0.6)); return { sc: 3 - 2 * q, a: q }; }) },
    { id: 'charRotate', name: '文字ごと回転', out: '文字ごと回転アウト', text: true, f: (s, p) => ch(s, (i, n) => { const q = E.outCubic(stag(p, i, n, 0.6)); return { rot: (1 - q) * PI * 1.5, sc: Math.max(0.01, q), a: q }; }) },
    { id: 'charRandom', name: 'ランダム出現', out: 'ランダム消去', text: true, f: (s, p) => ch(s, (i) => ({ a: cl((p - H(i * 7.7 + 1) * 0.6) / 0.4, 0, 1) })) },
    { id: 'charWave', name: 'ウェーブ入場', out: 'ウェーブ退場', text: true, f: (s, p, e) => ch(s, (i, n) => { const q = stag(p, i, n, 0.6); return { dy: -Math.sin(q * PI) * e.fs * 0.8, a: cl(q * 3, 0, 1) }; }) },
    { id: 'charSlide', name: '文字ごとスライド', out: '文字ごとスライドアウト', text: true, f: (s, p, e) => ch(s, (i, n) => { const q = E.outCubic(stag(p, i, n, 0.6)); return { dx: -(1 - q) * e.fs * 3, a: q }; }) },
    { id: 'charScatter', name: '集合', out: '飛散', text: true, f: (s, p, e) => ch(s, (i) => { const q = E.outCubic(p); return { dx: (H(i * 3.1) - 0.5) * e.W * 0.8 * (1 - q), dy: (H(i * 5.3) - 0.5) * e.H * 0.6 * (1 - q), rot: (H(i * 9.2) - 0.5) * PI * 2 * (1 - q), a: cl(p * 2, 0, 1) }; }) },
    { id: 'charBlink', name: '文字ごと点滅', out: '文字ごと点滅アウト', text: true, f: (s, p) => ch(s, (i, n) => { const q = stag(p, i, n, 0.7); return { a: q >= 1 ? 1 : q <= 0 ? 0 : Math.floor(q * 6) % 2 ? 1 : 0.1 }; }) },
  ];
  const OUT = IN.map((a) => ({ id: a.id, name: a.out, text: a.text, f: a.f }));

  // ループ / コンボ : f(s, t, env)  t=クリップ開始からの秒
  const LOOP = [
    { id: 'blink', name: '点滅', f: (s, t, e) => { s.alpha *= Math.sin(t * PI * 2 * e.sp) > -0.3 ? 1 : 0.15; } },
    { id: 'breathe', name: '呼吸', f: (s, t, e) => { s.alpha *= 0.55 + 0.45 * (0.5 + 0.5 * Math.cos(t * PI * 1.4 * e.sp)); } },
    { id: 'pulse', name: '拡大縮小', f: (s, t, e) => { sc(s, 1 + 0.08 * Math.sin(t * PI * 2 * e.sp)); } },
    { id: 'heartbeat', name: '心拍', f: (s, t, e) => { const ph = (t * e.sp) % 1; sc(s, 1 + 0.12 * (Math.exp(-Math.pow((ph - 0.1) / 0.05, 2)) + 0.7 * Math.exp(-Math.pow((ph - 0.3) / 0.05, 2)))); } },
    { id: 'float', name: '浮遊', f: (s, t, e) => { s.y += Math.sin(t * PI * e.sp) * e.H * 0.015; } },
    { id: 'swingLoop', name: '振り子', f: (s, t, e) => { s.rot += Math.sin(t * PI * 1.2 * e.sp) * 0.22; } },
    { id: 'shake', name: '揺れ', f: (s, t, e) => { s.x += Math.sin(t * 30 * e.sp) * e.W * 0.008; s.y += Math.cos(t * 23 * e.sp) * e.W * 0.004; } },
    { id: 'jitter', name: '震え', f: (s, t, e) => { const k = Math.floor(t * 30 * e.sp); s.x += (H(k) - 0.5) * e.W * 0.012; s.y += (H(k + 0.5) - 0.5) * e.W * 0.012; } },
    { id: 'rotate', name: '回転', f: (s, t, e) => { s.rot += t * PI * 0.5 * e.sp; } },
    { id: 'jelly', name: 'ジェリー', f: (s, t, e) => { const w = Math.sin(t * 8 * e.sp); s.sx *= 1 + 0.08 * w; s.sy *= 1 - 0.08 * w; } },
    { id: 'wobble', name: 'ゆらゆら', f: (s, t, e) => { s.skew += Math.sin(t * 3 * e.sp) * 0.15; } },
    { id: 'jump', name: 'ジャンプ', f: (s, t, e) => { s.y -= Math.abs(Math.sin(t * PI * 1.5 * e.sp)) * e.H * 0.03; } },
    { id: 'glitchLoop', name: 'グリッチ', f: (s, t, e) => { const k = Math.floor(t * 12 * e.sp); if (H(k) > 0.72) { s.x += (H(k + 3) - 0.5) * e.W * 0.06; s.rgb += 8; } } },
    { id: 'rainbow', name: 'レインボー', f: (s, t, e) => { s.hue += t * 180 * e.sp; } },
    { id: 'neon', name: 'ネオン点滅', f: (s, t, e) => { const k = Math.floor(t * 15 * e.sp); s.alpha *= H(k) > 0.86 ? 0.25 : 1; } },
    { id: 'zoomBeat', name: 'ズームビート', f: (s, t, e) => { const ph = (t * 2 * e.sp) % 1; sc(s, 1 + 0.1 * Math.pow(1 - ph, 3)); } },
    { id: 'kenIn', name: 'ゆっくりズームイン', f: (s, t, e) => { sc(s, 1 + 0.25 * cl(t / e.dur, 0, 1)); } },
    { id: 'kenOut', name: 'ゆっくりズームアウト', f: (s, t, e) => { sc(s, 1.25 - 0.25 * cl(t / e.dur, 0, 1)); } },
    { id: 'panLR', name: 'パン（左→右）', f: (s, t, e) => { sc(s, 1.2); s.x += (-0.5 + cl(t / e.dur, 0, 1)) * e.W * 0.15; } },
    { id: 'panRL', name: 'パン（右→左）', f: (s, t, e) => { sc(s, 1.2); s.x -= (-0.5 + cl(t / e.dur, 0, 1)) * e.W * 0.15; } },
    { id: 'tiltUD', name: 'ティルト（上→下）', f: (s, t, e) => { sc(s, 1.2); s.y += (-0.5 + cl(t / e.dur, 0, 1)) * e.H * 0.12; } },
    { id: 'spinZoom', name: '回転ズーム', f: (s, t, e) => { s.rot += Math.sin(t * 2 * e.sp) * 0.08; sc(s, 1.08 + 0.06 * Math.sin(t * 3 * e.sp)); } },
    { id: 'orbit', name: '旋回', f: (s, t, e) => { s.x += Math.cos(t * 2 * e.sp) * e.W * 0.02; s.y += Math.sin(t * 2 * e.sp) * e.W * 0.02; } },
    // ── テキスト専用 ──
    { id: 'wave', name: '文字ウェーブ', text: true, f: (s, t, e) => ch(s, (i) => ({ dy: Math.sin(t * 6 * e.sp - i * 0.6) * e.fs * 0.2 })) },
    { id: 'charJump', name: '文字ジャンプ', text: true, f: (s, t, e) => ch(s, (i, n) => { const k = (((t * e.sp * 0.8 - i / Math.max(1, n)) % 1) + 1) % 1; return { dy: -e.fs * 0.45 * Math.max(0, Math.sin(k * PI * 4)) * (k < 0.25 ? 1 : 0) }; }) },
    { id: 'charRainbow', name: '文字レインボー', text: true, f: (s, t, e) => ch(s, (i) => ({ hue: (t * 200 * e.sp + i * 30) % 360 })) },
    { id: 'charShake', name: '文字ごと震え', text: true, f: (s, t, e) => ch(s, (i) => { const k = Math.floor(t * 20 * e.sp); return { dx: (H(k + i * 13) - 0.5) * e.fs * 0.12, dy: (H(k + i * 7 + 0.3) - 0.5) * e.fs * 0.12 }; }) },
    { id: 'charScale', name: '文字ごと拡縮', text: true, f: (s, t, e) => ch(s, (i) => ({ sc: 1 + 0.25 * Math.sin(t * 6 * e.sp - i * 0.7) })) },
    { id: 'charSway', name: '文字ごとスイング', text: true, f: (s, t, e) => ch(s, (i) => ({ rot: Math.sin(t * 4 * e.sp - i * 0.8) * 0.3 })) },
  ];

  const byId = (arr) => Object.fromEntries(arr.map((a) => [a.id, a]));
  const inById = byId(IN), outById = byId(OUT), loopById = byId(LOOP);

  VE.ANIM = {
    IN, OUT, LOOP, inById, outById, loopById,
    newState: () => ({ x: 0, y: 0, sx: 1, sy: 1, rot: 0, alpha: 1, blur: 0, skew: 0, hue: 0, rgb: 0, wipe: null, charFns: null, visible: 1 }),
    apply(s, clip, tl, env) {
      const a = clip.anim || {};
      const D = clip.duration;
      if (a.in && inById[a.in.id]) {
        const d = Math.min(a.in.dur || 0.5, D);
        if (tl < d) inById[a.in.id].f(s, cl(tl / d, 0, 1), env);
      }
      if (a.out && outById[a.out.id]) {
        const d = Math.min(a.out.dur || 0.5, D);
        const st = D - d;
        if (tl > st) outById[a.out.id].f(s, cl(1 - (tl - st) / d, 0, 1), env);
      }
      if (a.loop && loopById[a.loop.id]) loopById[a.loop.id].f(s, Math.max(0, tl), Object.assign({}, env, { sp: a.loop.speed || 1 }));
    },
  };
})();
