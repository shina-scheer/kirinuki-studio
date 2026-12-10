/* 効果音（Web Audio でリアルタイム合成・著作権フリー） */
(function () {
  const SR = 44100;
  const Sy = (VE.synth = {});
  let NB = null;
  const noiseBuf = () => {
    if (NB) return NB;
    NB = new AudioBuffer({ length: SR * 2, sampleRate: SR, numberOfChannels: 1 });
    const d = NB.getChannelData(0);
    let s = 12345;
    for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
    return NB;
  };
  const env = (p, t, d, a, atk, kind) => {
    p.setValueAtTime(0.0001, t);
    if (kind === 'swell') { p.exponentialRampToValueAtTime(a, t + d * 0.7); p.exponentialRampToValueAtTime(0.0001, t + d); return; }
    if (kind === 'rise') { p.exponentialRampToValueAtTime(a, t + d * 0.97); p.linearRampToValueAtTime(0.0001, t + d); return; }
    p.linearRampToValueAtTime(a, t + atk);
    if (kind === 'flat') { p.setValueAtTime(a, Math.max(t + atk, t + d - 0.03)); p.linearRampToValueAtTime(0.0001, t + d); }
    else if (kind === 'lin') p.linearRampToValueAtTime(0.0001, t + d);
    else p.exponentialRampToValueAtTime(0.0001, t + d);
  };
  Sy.tone = (oc, dest, o) => {
    const { type = 'sine', f = 440, f2 = null, t = 0, d = 0.3, a = 0.3, atk = 0.005, env: kind = 'exp', vib = null, lp = null, detune = 0, pan = 0 } = o;
    const osc = oc.createOscillator();
    osc.type = type; osc.detune.value = detune;
    osc.frequency.setValueAtTime(f, t);
    if (f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + (o.glide || d));
    if (vib) { const l = oc.createOscillator(); l.frequency.value = vib.rate; const lg = oc.createGain(); lg.gain.value = vib.depth; l.connect(lg).connect(osc.frequency); l.start(t); l.stop(t + d + 0.1); }
    const g = oc.createGain(); env(g.gain, t, d, a, atk, kind);
    let node = osc;
    if (lp) { const fl = oc.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; fl.Q.value = o.q || 0.7; osc.connect(fl); node = fl; }
    node.connect(g);
    if (pan) { const p = oc.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(dest); } else g.connect(dest);
    osc.start(t); osc.stop(t + d + 0.05);
    return g;
  };
  Sy.noise = (oc, dest, o) => {
    const { t = 0, d = 0.3, a = 0.3, type = 'bandpass', f = 1000, f2 = null, q = 1, atk = 0.005, env: kind = 'exp', pan = 0 } = o;
    const src = oc.createBufferSource(); src.buffer = noiseBuf(); src.loop = true;
    const fl = oc.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); fl.Q.value = q;
    const g = oc.createGain(); env(g.gain, t, d, a, atk, kind);
    src.connect(fl).connect(g);
    if (pan) { const p = oc.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(dest); } else g.connect(dest);
    src.start(t, (t * 0.37) % 1.5); src.stop(t + d + 0.05);
    return g;
  };
  Sy.render = async (dur, build, gain = 0.9) => {
    const oc = new OfflineAudioContext(2, Math.ceil(dur * SR), SR);
    const comp = oc.createDynamicsCompressor(); comp.threshold.value = -6; comp.ratio.value = 4;
    const out = oc.createGain(); out.gain.value = gain; out.connect(comp).connect(oc.destination);
    build(oc, out);
    return oc.startRendering();
  };
  Sy.mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const T = Sy.tone, N = Sy.noise;

  const L = [];
  const add = (id, name, cat, dur, build) => L.push({ id, name, cat, dur, build });
  // ── バラエティ ──
  add('pinpon', 'ピンポン（正解）', 'バラエティ', 1.5, (o, d) => { T(o, d, { f: 1318.5, d: 0.6, a: 0.45 }); T(o, d, { type: 'triangle', f: 2637, d: 0.4, a: 0.06 }); T(o, d, { f: 1046.5, t: 0.33, d: 1.1, a: 0.45 }); T(o, d, { type: 'triangle', f: 2093, t: 0.33, d: 0.6, a: 0.06 }); });
  add('buzzer', 'ブブー（不正解）', 'バラエティ', 1.0, (o, d) => { T(o, d, { type: 'square', f: 155, d: 0.32, a: 0.22, env: 'flat', lp: 1800 }); T(o, d, { type: 'square', f: 155, t: 0.4, d: 0.5, a: 0.22, env: 'flat', lp: 1800 }); });
  add('pikon', 'ピコーン（ひらめき）', 'バラエティ', 0.9, (o, d) => { T(o, d, { f: 900, f2: 2400, d: 0.08, a: 0.35, env: 'flat' }); T(o, d, { f: 2400, t: 0.08, d: 0.7, a: 0.4 }); T(o, d, { f: 3600, t: 0.08, d: 0.4, a: 0.12 }); });
  add('chin', 'チーン', 'バラエティ', 3.0, (o, d) => { [[1, 0.5], [2.0, 0.22], [2.76, 0.2], [4.07, 0.12], [5.4, 0.08]].forEach(([r, a]) => T(o, d, { f: 1568 * r / 2, d: 2.9, a, atk: 0.002 })); });
  add('doon', 'ドーン', 'バラエティ', 2.0, (o, d) => { T(o, d, { f: 110, f2: 32, d: 1.6, a: 0.9 }); N(o, d, { type: 'lowpass', f: 500, d: 0.9, a: 0.6 }); T(o, d, { type: 'triangle', f: 55, d: 1.9, a: 0.4 }); });
  add('zukoo', 'ズコー', 'バラエティ', 1.2, (o, d) => { T(o, d, { type: 'triangle', f: 1400, f2: 160, d: 1.0, a: 0.4, env: 'flat', vib: { rate: 7, depth: 35 } }); });
  add('kiran', 'キラーン', 'バラエティ', 1.4, (o, d) => { [2093, 2637, 3136, 4186, 5274].forEach((f, i) => T(o, d, { f, t: i * 0.05, d: 0.9, a: 0.18 })); N(o, d, { type: 'highpass', f: 7000, d: 1.0, a: 0.05 }); });
  add('shakin', 'シャキーン', 'バラエティ', 1.3, (o, d) => { N(o, d, { type: 'highpass', f: 1500, f2: 9000, d: 0.3, a: 0.4 }); [3010, 4410, 5930].forEach((f) => T(o, d, { f, t: 0.12, d: 1.1, a: 0.09 })); });
  add('pon', 'ポン', 'バラエティ', 0.4, (o, d) => { T(o, d, { f: 560, f2: 380, d: 0.25, a: 0.6 }); });
  add('pop', 'ポップ（泡）', 'バラエティ', 0.2, (o, d) => { T(o, d, { f: 300, f2: 1300, d: 0.08, a: 0.6 }); });
  add('jajaan', 'ジャジャーン', 'バラエティ', 2.0, (o, d) => { [60, 64, 67, 72].forEach((m) => { const f = Sy.mtof(m); T(o, d, { type: 'sawtooth', f, d: 0.16, a: 0.1, lp: 2500 }); T(o, d, { type: 'sawtooth', f, t: 0.22, d: 1.7, a: 0.1, lp: 2500, atk: 0.02 }); T(o, d, { type: 'sawtooth', f, t: 0.22, d: 1.7, a: 0.05, lp: 2500, detune: 12 }); }); });
  add('hyuu', 'ヒュー（落下）', 'バラエティ', 1.4, (o, d) => { T(o, d, { f: 2600, f2: 300, d: 1.3, a: 0.25, env: 'flat' }); });
  add('boyon', 'ボヨヨン', 'バラエティ', 1.0, (o, d) => { T(o, d, { f: 220, d: 0.9, a: 0.5, vib: { rate: 11, depth: 120 } }); });
  add('gaan', 'ガーン', 'バラエティ', 2.2, (o, d) => { [65.4, 69.3, 98, 103.8, 130.8].forEach((f) => T(o, d, { type: 'sawtooth', f, d: 2.1, a: 0.12, lp: 900, atk: 0.01 })); N(o, d, { type: 'lowpass', f: 300, d: 0.5, a: 0.4 }); });
  add('applause', '拍手', 'バラエティ', 3.0, (o, d) => { for (let i = 0; i < 260; i++) { const t = Math.random() * 2.6; N(o, d, { t, d: 0.04, a: 0.12 * (1 - t / 3.2), type: 'bandpass', f: 1200 + Math.random() * 2000, q: 1.2, pan: Math.random() * 1.6 - 0.8 }); } });
  add('fanfare', 'テッテレー', 'バラエティ', 1.4, (o, d) => { [[784, 0, 0.11], [784, 0.13, 0.11], [1047, 0.26, 0.9]].forEach(([f, t, du]) => { T(o, d, { type: 'square', f, t, d: du, a: 0.14, env: 'flat', lp: 4000 }); T(o, d, { type: 'triangle', f: f / 2, t, d: du, a: 0.2, env: 'flat' }); }); });
  add('deden', 'デデン', 'バラエティ', 1.0, (o, d) => { T(o, d, { type: 'sawtooth', f: 146.8, d: 0.18, a: 0.4, lp: 1200, env: 'flat' }); T(o, d, { type: 'sawtooth', f: 110, t: 0.22, d: 0.6, a: 0.45, lp: 1000 }); T(o, d, { f: 55, t: 0.22, d: 0.6, a: 0.5 }); });
  add('hatena', 'ハテナ？', 'バラエティ', 0.8, (o, d) => { T(o, d, { f: 600, f2: 700, d: 0.18, a: 0.4, env: 'flat' }); T(o, d, { f: 700, f2: 1100, t: 0.22, d: 0.35, a: 0.4 }); });
  add('kyupin', 'キュピーン', 'バラエティ', 0.9, (o, d) => { T(o, d, { f: 1200, f2: 4200, d: 0.12, a: 0.3, env: 'flat' }); [4200, 5600, 6300].forEach((f, i) => T(o, d, { f, t: 0.12 + i * 0.04, d: 0.6, a: 0.12 })); });
  add('chanchan', 'チャンチャン♪', 'バラエティ', 1.0, (o, d) => { [0, 0.24].forEach((t, k) => [72, 76, 79].forEach((m) => T(o, d, { type: 'triangle', f: Sy.mtof(m), t, d: k ? 0.6 : 0.14, a: 0.18 }))); });
  add('glass', 'ガシャーン', 'バラエティ', 1.6, (o, d) => { N(o, d, { type: 'highpass', f: 3000, d: 0.6, a: 0.6 }); for (let i = 0; i < 18; i++) T(o, d, { f: 2500 + Math.random() * 5000, t: Math.random() * 0.4, d: 0.3 + Math.random() * 0.8, a: 0.06 }); });
  add('magic', '魔法', 'バラエティ', 1.4, (o, d) => { T(o, d, { f: 600, f2: 2400, d: 1.2, a: 0.2, vib: { rate: 18, depth: 300 } }); for (let i = 0; i < 10; i++) T(o, d, { f: 2000 + i * 300, t: i * 0.1, d: 0.4, a: 0.06 }); });
  add('squeak', 'キュッ', 'バラエティ', 0.2, (o, d) => { T(o, d, { f: 1500, f2: 2600, d: 0.09, a: 0.35, env: 'flat' }); });
  add('bonk', 'ポコッ', 'バラエティ', 0.2, (o, d) => { T(o, d, { f: 900, f2: 480, d: 0.08, a: 0.6 }); T(o, d, { type: 'triangle', f: 1800, f2: 900, d: 0.05, a: 0.15 }); });
  add('rumble', 'ゴゴゴゴ', 'バラエティ', 3.0, (o, d) => { const g = N(o, d, { type: 'lowpass', f: 140, d: 2.9, a: 1.0, atk: 0.4, env: 'flat' }); const l = o.createOscillator(); l.frequency.value = 9; const lg = o.createGain(); lg.gain.value = 0.4; l.connect(lg).connect(g.gain); l.start(0); l.stop(3); });
  // ── トランジション ──
  add('whoosh', 'シュッ', 'トランジション', 0.6, (o, d) => { N(o, d, { type: 'bandpass', f: 400, f2: 2800, q: 1.5, d: 0.5, a: 0.6, env: 'swell' }); });
  add('swoosh', 'スウッシュ（長）', 'トランジション', 1.3, (o, d) => { N(o, d, { type: 'bandpass', f: 250, f2: 2000, q: 1.2, d: 1.2, a: 0.55, env: 'swell' }); });
  add('riser', 'ライザー', 'トランジション', 3.2, (o, d) => { N(o, d, { type: 'highpass', f: 200, f2: 7000, d: 3.0, a: 0.4, env: 'rise' }); T(o, d, { type: 'sawtooth', f: 100, f2: 900, d: 3.0, a: 0.08, lp: 2500, env: 'rise' }); });
  add('impact', 'インパクト', 'トランジション', 1.6, (o, d) => { T(o, d, { f: 130, f2: 30, d: 1.3, a: 1.0 }); N(o, d, { type: 'lowpass', f: 1500, d: 0.45, a: 0.6 }); N(o, d, { type: 'highpass', f: 5000, d: 0.15, a: 0.3 }); });
  add('revCymbal', 'リバースシンバル', 'トランジション', 2.0, (o, d) => { N(o, d, { type: 'highpass', f: 3500, d: 1.9, a: 0.4, env: 'rise' }); });
  add('glitchSE', 'グリッチ音', 'トランジション', 0.7, (o, d) => { for (let i = 0; i < 14; i++) T(o, d, { type: 'square', f: 100 + Math.random() * 2500, t: i * 0.045, d: 0.035, a: 0.12, env: 'flat' }); N(o, d, { type: 'bandpass', f: 3000, d: 0.6, a: 0.1, env: 'flat' }); });
  add('tapeStop', 'テープストップ', 'トランジション', 1.2, (o, d) => { [220, 277, 330].forEach((f) => T(o, d, { type: 'sawtooth', f, f2: 25, d: 1.1, a: 0.12, lp: 1800, env: 'flat', glide: 1.0 })); });
  add('drop', 'ドロップ', 'トランジション', 1.5, (o, d) => { T(o, d, { type: 'sawtooth', f: 800, f2: 40, d: 1.2, a: 0.25, lp: 1500 }); T(o, d, { f: 60, f2: 30, d: 1.4, a: 0.7 }); });
  add('zap', 'ザップ', 'トランジション', 0.4, (o, d) => { T(o, d, { type: 'sawtooth', f: 3000, f2: 200, d: 0.3, a: 0.2, lp: 5000 }); N(o, d, { type: 'highpass', f: 4000, d: 0.1, a: 0.2 }); });
  // ── UI・電子音 ──
  add('click', 'クリック', 'UI・電子音', 0.1, (o, d) => { N(o, d, { type: 'highpass', f: 2000, d: 0.02, a: 0.6 }); T(o, d, { f: 1800, d: 0.03, a: 0.2 }); });
  add('notify', '通知', 'UI・電子音', 0.7, (o, d) => { T(o, d, { f: 880, d: 0.15, a: 0.35 }); T(o, d, { f: 1320, t: 0.12, d: 0.5, a: 0.35 }); });
  add('coin', 'コイン', 'UI・電子音', 0.6, (o, d) => { T(o, d, { type: 'square', f: 988, d: 0.08, a: 0.15, env: 'flat' }); T(o, d, { type: 'square', f: 1319, t: 0.08, d: 0.45, a: 0.15 }); });
  add('levelup', 'レベルアップ', 'UI・電子音', 1.0, (o, d) => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => T(o, d, { type: 'square', f, t: i * 0.07, d: i === 5 ? 0.45 : 0.12, a: 0.12, lp: 5000 })); });
  add('error', 'エラー', 'UI・電子音', 0.6, (o, d) => { T(o, d, { type: 'square', f: 220, d: 0.14, a: 0.18, env: 'flat', lp: 2000 }); T(o, d, { type: 'square', f: 196, t: 0.18, d: 0.3, a: 0.18, env: 'flat', lp: 2000 }); });
  add('typing', 'タイピング', 'UI・電子音', 1.6, (o, d) => { let t = 0; for (let i = 0; i < 16; i++) { N(o, d, { t, type: 'bandpass', f: 2500 + Math.random() * 1500, q: 2, d: 0.03, a: 0.5 }); T(o, d, { f: 300, t, d: 0.02, a: 0.1 }); t += 0.06 + Math.random() * 0.06; } });
  add('shutter', 'シャッター', 'UI・電子音', 0.4, (o, d) => { N(o, d, { type: 'highpass', f: 1500, d: 0.05, a: 0.8 }); N(o, d, { t: 0.09, type: 'highpass', f: 1200, d: 0.08, a: 0.6 }); });
  add('laser', 'レーザー', 'UI・電子音', 0.4, (o, d) => { T(o, d, { type: 'square', f: 1800, f2: 120, d: 0.28, a: 0.18 }); });
  add('jump', 'ジャンプ', 'UI・電子音', 0.3, (o, d) => { T(o, d, { type: 'square', f: 280, f2: 900, d: 0.18, a: 0.15 }); });
  add('pirorin', 'ピロリン', 'UI・電子音', 0.8, (o, d) => { [1047, 1319, 1568, 2093].forEach((f, i) => T(o, d, { f, t: i * 0.08, d: 0.35, a: 0.25 })); });
  add('beep', 'ピー音（規制）', 'UI・電子音', 1.0, (o, d) => { T(o, d, { f: 1000, d: 1.0, a: 0.3, env: 'flat' }); });
  add('phone', '電話の着信', 'UI・電子音', 2.0, (o, d) => { for (let i = 0; i < 2; i++) for (let k = 0; k < 16; k++) T(o, d, { f: k % 2 ? 1300 : 1600, t: i * 1.0 + k * 0.05, d: 0.05, a: 0.12, env: 'flat' }); });
  add('powerup', 'パワーアップ', 'UI・電子音', 1.0, (o, d) => { for (let i = 0; i < 12; i++) T(o, d, { type: 'square', f: 300 + i * 90, f2: 600 + i * 90, t: i * 0.06, d: 0.06, a: 0.1, env: 'flat' }); });
  add('select', '決定', 'UI・電子音', 0.4, (o, d) => { T(o, d, { type: 'triangle', f: 1046, d: 0.08, a: 0.3 }); T(o, d, { type: 'triangle', f: 1568, t: 0.07, d: 0.25, a: 0.3 }); });
  // ── 環境・その他 ──
  add('heartbeat', '心臓の鼓動', 'その他', 2.0, (o, d) => { [0, 0.24, 1.0, 1.24].forEach((t, i) => T(o, d, { f: 70, f2: 40, t, d: 0.18, a: i % 2 ? 0.6 : 0.9, lp: 200 })); });
  add('tick', '時計チクタク', 'その他', 2.0, (o, d) => { for (let i = 0; i < 4; i++) N(o, d, { t: i * 0.5, type: 'bandpass', f: i % 2 ? 1800 : 3200, q: 8, d: 0.03, a: 0.8 }); });
  add('drumroll', 'ドラムロール', 'その他', 3.4, (o, d) => { for (let t = 0; t < 1.9; t += 0.035) N(o, d, { t, type: 'bandpass', f: 1800, q: 0.8, d: 0.05, a: 0.1 + 0.25 * (t / 1.9) }); N(o, d, { t: 1.95, type: 'highpass', f: 5000, d: 1.4, a: 0.5 }); T(o, d, { f: 90, f2: 50, t: 1.95, d: 0.4, a: 0.8 }); });
  add('cymbal', 'シンバル', 'その他', 2.2, (o, d) => { N(o, d, { type: 'highpass', f: 6000, d: 2.0, a: 0.4 }); N(o, d, { type: 'bandpass', f: 9000, q: 2, d: 1.2, a: 0.2 }); });
  add('explosion', '爆発', 'その他', 2.8, (o, d) => { N(o, d, { type: 'lowpass', f: 900, f2: 80, d: 2.6, a: 1.0 }); T(o, d, { f: 60, f2: 25, d: 1.6, a: 0.8 }); N(o, d, { type: 'highpass', f: 3000, d: 0.3, a: 0.3 }); });
  add('thunder', '雷', 'その他', 3.0, (o, d) => { N(o, d, { type: 'highpass', f: 2500, d: 0.25, a: 0.6 }); for (let i = 0; i < 12; i++) N(o, d, { t: 0.1 + i * 0.2 + Math.random() * 0.1, type: 'lowpass', f: 300 + Math.random() * 300, d: 0.6, a: 0.5 * (1 - i / 14) }); });
  add('waterdrop', '水滴', 'その他', 0.6, (o, d) => { T(o, d, { f: 600, f2: 1900, d: 0.08, a: 0.5 }); T(o, d, { f: 700, f2: 2000, t: 0.22, d: 0.06, a: 0.15 }); });
  add('wind', '風', 'その他', 3.0, (o, d) => { N(o, d, { type: 'bandpass', f: 300, f2: 900, q: 0.6, d: 2.9, a: 0.5, env: 'swell' }); });
  add('bell', 'ベル', 'その他', 3.0, (o, d) => { [[0.5, 0.25], [1, 0.4], [1.19, 0.15], [1.56, 0.15], [2, 0.12], [2.51, 0.08], [3, 0.05]].forEach(([r, a]) => T(o, d, { f: 523 * r, d: 2.9, a, atk: 0.002 })); });
  add('whistle', 'ホイッスル', 'その他', 0.8, (o, d) => { T(o, d, { f: 2800, d: 0.7, a: 0.25, env: 'flat', vib: { rate: 32, depth: 160 } }); N(o, d, { type: 'bandpass', f: 2800, q: 4, d: 0.7, a: 0.08, env: 'flat' }); });
  add('countdown', 'カウントダウン', 'その他', 4.0, (o, d) => { [0, 1, 2].forEach((t) => T(o, d, { f: 880, t, d: 0.15, a: 0.35, env: 'flat' })); T(o, d, { f: 1760, t: 3, d: 0.7, a: 0.35, env: 'flat' }); });
  add('footsteps', '足音', 'その他', 2.0, (o, d) => { for (let i = 0; i < 4; i++) { N(o, d, { t: i * 0.45, type: 'lowpass', f: 600, d: 0.08, a: 0.7 }); T(o, d, { f: 90, f2: 60, t: i * 0.45, d: 0.08, a: 0.4 }); } });
  add('knock', 'ノック', 'その他', 1.0, (o, d) => { [0, 0.18, 0.45].forEach((t) => { N(o, d, { t, type: 'bandpass', f: 400, q: 2, d: 0.07, a: 0.9 }); T(o, d, { f: 180, f2: 140, t, d: 0.07, a: 0.5 }); }); });
  add('crowdLaugh', '笑い声（効果）', 'その他', 2.2, (o, d) => { for (let i = 0; i < 40; i++) { const t = Math.random() * 1.6; T(o, d, { type: 'sawtooth', f: 200 + Math.random() * 300, f2: 150 + Math.random() * 200, t, d: 0.12, a: 0.03, lp: 1500, pan: Math.random() - 0.5 }); } for (let i = 0; i < 30; i++) N(o, d, { t: Math.random() * 1.8, type: 'bandpass', f: 800 + Math.random() * 800, q: 3, d: 0.1, a: 0.06 }); });

  const cache = {}, peaksCache = {};
  VE.SOUNDS = {
    list: L,
    byId: Object.fromEntries(L.map((s) => [s.id, s])),
    cats: [...new Set(L.map((s) => s.cat))],
    get(id) {
      if (!cache[id]) {
        const s = this.byId[id];
        if (!s) return Promise.resolve(null);
        cache[id] = Sy.render(s.dur, s.build).then((buf) => { cache[id].buf = buf; peaksCache[id] = VE.computePeaks(buf); VE.bus.emit('soundready', id); return buf; });
      }
      return cache[id];
    },
    cached(id) { return cache[id] && cache[id].buf; },
    peaks(id) { return peaksCache[id]; },
  };

  VE.computePeaks = (buf, perSec = 100) => {
    const n = Math.max(1, Math.ceil(buf.duration * perSec));
    const out = new Float32Array(n);
    const chs = [];
    for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) chs.push(buf.getChannelData(c));
    const step = buf.sampleRate / perSec;
    let max = 0.0001;
    for (let i = 0; i < n; i++) {
      let m = 0;
      const s0 = Math.floor(i * step), s1 = Math.min(buf.length, Math.floor((i + 1) * step));
      for (const d of chs) for (let j = s0; j < s1; j += 4) { const v = Math.abs(d[j]); if (v > m) m = v; }
      out[i] = m; if (m > max) max = m;
    }
    for (let i = 0; i < n; i++) out[i] /= max;
    return out;
  };
})();
