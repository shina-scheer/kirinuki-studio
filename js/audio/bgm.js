/* BGM（オリジナル曲をその場で自動生成・著作権フリー） */
(function () {
  const Sy = VE.synth, T = Sy.tone, N = Sy.noise, m2f = Sy.mtof, U = VE.util;

  // ── 楽器 ──
  const kick = (o, d, t, a = 0.9) => { T(o, d, { f: 150, f2: 42, glide: 0.12, t, d: 0.38, a }); N(o, d, { t, type: 'highpass', f: 3000, d: 0.012, a: a * 0.25 }); };
  const snare = (o, d, t, a = 0.5) => { N(o, d, { t, type: 'highpass', f: 1500, d: 0.18, a }); T(o, d, { type: 'triangle', f: 200, f2: 150, t, d: 0.1, a: a * 0.6 }); };
  const clap = (o, d, t, a = 0.45) => { [0, 0.012, 0.024].forEach((k) => N(o, d, { t: t + k, type: 'bandpass', f: 1300, q: 1.5, d: 0.12, a })); };
  const hat = (o, d, t, a = 0.15, open = false) => N(o, d, { t, type: 'highpass', f: 7500, d: open ? 0.25 : 0.04, a });
  const bass = (o, d, t, m, du, a = 0.35, type = 'sawtooth', lp = 600) => T(o, d, { type, f: m2f(m), t, d: du, a, lp, atk: 0.01, env: 'flat' });
  const sub = (o, d, t, m, du, a = 0.5) => T(o, d, { f: m2f(m), t, d: du, a, atk: 0.01, env: 'flat' });
  const pad = (o, d, t, notes, du, a = 0.05, lp = 1400) => notes.forEach((m) => { T(o, d, { type: 'sawtooth', f: m2f(m), t, d: du, a, lp, atk: 0.25, env: 'flat', detune: -8 }); T(o, d, { type: 'sawtooth', f: m2f(m), t, d: du, a, lp, atk: 0.25, env: 'flat', detune: 8 }); });
  const piano = (o, d, t, m, du = 1.2, a = 0.16) => { T(o, d, { type: 'triangle', f: m2f(m), t, d: du, a, atk: 0.004 }); T(o, d, { f: m2f(m + 12), t, d: du * 0.6, a: a * 0.3, atk: 0.004 }); };
  const rhodes = (o, d, t, m, du, a = 0.12) => { T(o, d, { f: m2f(m), t, d: du, a, atk: 0.01, vib: { rate: 5, depth: 1.5 } }); T(o, d, { f: m2f(m) * 2, t, d: du * 0.5, a: a * 0.25, atk: 0.005 }); };
  const pluck = (o, d, t, m, du = 0.35, a = 0.13, type = 'triangle') => T(o, d, { type, f: m2f(m), t, d: du, a, atk: 0.003 });
  const lead = (o, d, t, m, du, a = 0.09, type = 'square', lp = 3000) => T(o, d, { type, f: m2f(m), t, d: du, a, lp, atk: 0.01, env: 'flat' });

  const melody = (rng, chordTones, scale, steps) => {
    const out = []; let last = chordTones[0] + 12;
    for (let i = 0; i < steps; i++) {
      if (rng() < (i % 2 ? 0.45 : 0.2)) { out.push(null); continue; }
      const pool = i % 4 === 0 ? chordTones.map((x) => x + 12) : scale;
      let best = pool[0], bd = 1e9;
      const target = last + Math.round((rng() - 0.5) * 7);
      for (const n of pool) { const dd = Math.abs(n - target) + rng() * 2; if (dd < bd) { bd = dd; best = n; } }
      last = best; out.push(best);
    }
    return out;
  };

  const STYLES = [
    { id: 'pop', name: 'ハッピーポップ', desc: '明るく元気・Vlogに', bpm: 118, bars: 16, build(o, d, b, B) {
      const prog = [[60, 64, 67, 48], [59, 62, 67, 43], [57, 60, 64, 45], [57, 60, 65, 41]];
      const scale = [72, 74, 76, 79, 81, 84]; const rng = U.rng(7);
      for (let bar = 0; bar < B; bar++) {
        const t0 = bar * 4 * b, [c1, c2, c3, root] = prog[bar % 4];
        pad(o, d, t0, [c1, c2, c3], 4 * b, 0.035);
        for (let k = 0; k < 8; k++) bass(o, d, t0 + k * b / 2, root, b * 0.45, 0.22, 'square', 500);
        if (bar >= 2) {
          [0, 2, 2.5].forEach((x) => kick(o, d, t0 + x * b, 0.7)); [1, 3].forEach((x) => snare(o, d, t0 + x * b, 0.35));
          for (let k = 0; k < 8; k++) hat(o, d, t0 + k * b / 2, k % 2 ? 0.08 : 0.12);
        }
        if (bar >= 4) melody(rng, [c1, c2, c3], scale, 8).forEach((m, k) => m && pluck(o, d, t0 + k * b / 2, m, b * 0.6, 0.12, 'square'));
      }
    } },
    { id: 'lofi', name: 'ローファイ', desc: 'チル・勉強・作業用', bpm: 80, bars: 12, build(o, d, b, B) {
      const prog = [[53, 57, 60, 64, 41], [52, 55, 59, 62, 40], [50, 53, 57, 60, 38], [48, 52, 55, 59, 36]];
      const rng = U.rng(3);
      for (let bar = 0; bar < B; bar++) {
        const t0 = bar * 4 * b, ch = prog[bar % 4];
        ch.slice(0, 4).forEach((m, i) => rhodes(o, d, t0 + i * 0.02, m, 3.6 * b, 0.09));
        sub(o, d, t0, ch[4], 1.5 * b, 0.35); sub(o, d, t0 + 2.5 * b, ch[4] + 7, 1.2 * b, 0.3);
        [0, 1.75, 2.5].forEach((x) => kick(o, d, t0 + x * b, 0.6)); [1, 3].forEach((x) => snare(o, d, t0 + x * b, 0.22));
        for (let k = 0; k < 8; k++) hat(o, d, t0 + (k + (k % 2 ? 0.18 : 0)) * b / 2, 0.06);
        if (bar % 2 === 1) [0, 0.75, 1.5, 2].forEach((x, i) => rng() > 0.3 && rhodes(o, d, t0 + x * b, ch[i % 4] + 12, 0.6 * b, 0.05));
      }
      const dur = B * 4 * b;
      for (let i = 0; i < dur * 6; i++) N(o, d, { t: Math.random() * dur, type: 'highpass', f: 2000, d: 0.01, a: 0.04 });
      N(o, d, { type: 'bandpass', f: 4000, q: 0.5, d: dur, a: 0.01, env: 'flat' });
    } },
    { id: 'edm', name: 'EDM', desc: 'ノリノリ・ダンス', bpm: 128, bars: 16, build(o, d, b, B) {
      const prog = [[57, 60, 64, 33], [53, 57, 60, 29], [55, 60, 64, 36], [55, 59, 62, 31]];
      for (let bar = 0; bar < B; bar++) {
        const t0 = bar * 4 * b, [c1, c2, c3, root] = prog[bar % 4], drop = bar >= 4;
        for (let beat = 0; beat < 4; beat++) {
          const tb = t0 + beat * b;
          [c1, c2, c3].forEach((m) => { T(o, d, { type: 'sawtooth', f: m2f(m + 12), t: tb + b * 0.12, d: b * 0.8, a: drop ? 0.045 : 0.03, lp: drop ? 4000 : 1200, atk: 0.04, env: 'flat', detune: 10 }); T(o, d, { type: 'sawtooth', f: m2f(m + 12), t: tb + b * 0.12, d: b * 0.8, a: drop ? 0.045 : 0.03, lp: drop ? 4000 : 1200, atk: 0.04, env: 'flat', detune: -10 }); });
          if (drop) { kick(o, d, tb, 0.85); bass(o, d, tb + b / 2, root + 12, b * 0.4, 0.25, 'sawtooth', 900); hat(o, d, tb + b / 2, 0.12, true); if (beat % 2) clap(o, d, tb, 0.4); }
          else hat(o, d, tb + b / 2, 0.08);
        }
        if (drop) for (let k = 0; k < 16; k++) pluck(o, d, t0 + k * b / 4, [c1, c2, c3, c2][k % 4] + 24, b * 0.25, 0.05, 'square');
      }
    } },
    { id: 'piano', name: '感動ピアノ', desc: 'エモい・思い出・感動', bpm: 72, bars: 16, build(o, d, b, B) {
      const prog = [[48, 55, 60, 64], [47, 55, 59, 62], [45, 52, 57, 60], [40, 52, 55, 59], [41, 53, 57, 60], [40, 52, 55, 60], [38, 53, 57, 62], [43, 55, 59, 62]];
      const rng = U.rng(11), scale = [72, 74, 76, 77, 79, 81, 83, 84];
      for (let bar = 0; bar < B; bar++) {
        const t0 = bar * 4 * b, ch = prog[bar % 8];
        [0, 1, 2, 3, 2, 1, 2, 3].forEach((k, i) => piano(o, d, t0 + i * b / 2, ch[k] + (i === 0 ? 0 : 0), 1.6, i === 0 ? 0.18 : 0.1));
        if (bar >= 4) melody(rng, ch.slice(1), scale, 4).forEach((m, k) => m && piano(o, d, t0 + k * b, m, 2.0, 0.13));
        if (bar >= 8) pad(o, d, t0, ch.slice(1).map((x) => x + 12), 4 * b, 0.015, 900);
      }
    } },
    { id: 'chiptune', name: '8bitゲーム', desc: 'レトロゲーム風', bpm: 140, bars: 16, build(o, d, b, B) {
      const prog = [[60, 64, 67, 48], [57, 60, 64, 45], [53, 57, 60, 41], [55, 59, 62, 43]];
      const rng = U.rng(21), scale = [72, 74, 76, 79, 81, 84, 86];
      const mel = []; for (let i = 0; i < 4; i++) mel.push(melody(rng, prog[i].slice(0, 3), scale, 8));
      for (let bar = 0; bar < B; bar++) {
        const t0 = bar * 4 * b, [c1, c2, c3, root] = prog[bar % 4];
        for (let k = 0; k < 8; k++) T(o, d, { type: 'triangle', f: m2f(root + (k % 2 ? 12 : 0)), t: t0 + k * b / 2, d: b * 0.45, a: 0.3, env: 'flat' });
        for (let k = 0; k < 16; k++) T(o, d, { type: 'square', f: m2f([c1, c2, c3][k % 3] + 12), t: t0 + k * b / 4, d: b * 0.2, a: 0.03, env: 'flat' });
        if (bar >= 2) mel[bar % 4].forEach((m, k) => m && lead(o, d, t0 + k * b / 2, m, b * 0.45, 0.07, 'square', 6000));
        [0, 2].forEach((x) => N(o, d, { t: t0 + x * b, type: 'lowpass', f: 400, d: 0.1, a: 0.5 }));
        [1, 3].forEach((x) => N(o, d, { t: t0 + x * b, type: 'highpass', f: 2000, d: 0.12, a: 0.25 }));
      }
    } },
    { id: 'hiphop', name: 'ヒップホップ', desc: 'ブーンバップ・クール', bpm: 88, bars: 12, build(o, d, b, B) {
      const prog = [[57, 60, 64, 67, 33], [50, 53, 57, 60, 38]];
      for (let bar = 0; bar < B; bar++) {
        const t0 = bar * 4 * b, ch = prog[Math.floor(bar / 2) % 2];
        [0, 0.75, 2.5].forEach((x) => kick(o, d, t0 + x * b, 0.85)); [1, 3].forEach((x) => snare(o, d, t0 + x * b, 0.45));
        for (let k = 0; k < 8; k++) hat(o, d, t0 + (k + (k % 2 ? 0.2 : 0)) * b / 2, k % 2 ? 0.06 : 0.1);
        T(o, d, { f: m2f(ch[4]), t: t0, d: 1.4 * b, a: 0.55, env: 'flat', atk: 0.01 }); T(o, d, { f: m2f(ch[4]), t: t0 + 2.5 * b, d: 1.2 * b, a: 0.5, env: 'flat', atk: 0.01 });
        if (bar % 2 === 0) ch.slice(0, 4).forEach((m) => rhodes(o, d, t0, m, 3 * b, 0.07));
      }
    } },
    { id: 'happy', name: 'ほのぼの', desc: 'ゆるい・日常・ペット', bpm: 104, bars: 16, build(o, d, b, B) {
      const prog = [[53, 57, 60, 41], [48, 52, 55, 48], [50, 53, 57, 38], [46, 50, 53, 46]];
      const rng = U.rng(5), scale = [77, 79, 81, 84, 86];
      for (let bar = 0; bar < B; bar++) {
        const t0 = bar * 4 * b, [c1, c2, c3, root] = prog[bar % 4];
        [0, 1.5, 2, 3].forEach((x) => [c1, c2, c3].forEach((m, i) => pluck(o, d, t0 + x * b + i * 0.012, m + 12, 0.5, 0.06)));
        [0, 2].forEach((x) => pluck(o, d, t0 + x * b, root, 0.6, 0.25, 'sine'));
        [0, 2].forEach((x) => kick(o, d, t0 + x * b, 0.35)); [1, 3].forEach((x) => N(o, d, { t: t0 + x * b, type: 'highpass', f: 3000, d: 0.06, a: 0.2 }));
        for (let k = 0; k < 16; k++) N(o, d, { t: t0 + k * b / 4, type: 'highpass', f: 6000, d: 0.03, a: 0.04 });
        if (bar >= 4) melody(rng, [c1, c2, c3], scale, 8).forEach((m, k) => m && T(o, d, { f: m2f(m), t: t0 + k * b / 2, d: b * 0.45, a: 0.09, atk: 0.02, env: 'flat', vib: { rate: 6, depth: 4 } }));
      }
    } },
    { id: 'horror', name: 'ホラー', desc: '不気味・ミステリー', bpm: 60, bars: 10, build(o, d, b, B) {
      const dur = B * 4 * b;
      T(o, d, { f: 55, d: dur, a: 0.25, atk: 2, env: 'flat' }); T(o, d, { f: 56.6, d: dur, a: 0.2, atk: 2, env: 'flat' });
      T(o, d, { type: 'sawtooth', f: 27.5, d: dur, a: 0.15, lp: 200, atk: 3, env: 'flat' });
      const rng = U.rng(13);
      for (let i = 0; i < B; i++) {
        const t0 = i * 4 * b;
        if (i % 2) { kick(o, d, t0, 0.5); kick(o, d, t0 + 0.25, 0.35); }
        T(o, d, { f: m2f([81, 82, 75, 76][i % 4]), t: t0 + rng() * 2, d: 3, a: 0.04, atk: 1.2, vib: { rate: 4, depth: 6 } });
        if (i % 3 === 2) N(o, d, { t: t0, type: 'highpass', f: 3000, d: 2.5, a: 0.12, env: 'rise' });
      }
    } },
    { id: 'cinematic', name: 'シネマティック', desc: '壮大・トレーラー風', bpm: 90, bars: 12, build(o, d, b, B) {
      const prog = [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]];
      for (let bar = 0; bar < B; bar++) {
        const t0 = bar * 4 * b, ch = prog[bar % 4];
        pad(o, d, t0, ch, 4 * b, 0.04, 1200);
        T(o, d, { f: m2f(ch[0] - 12), t: t0, d: 4 * b, a: 0.35, atk: 0.3, env: 'flat' });
        if (bar >= 4) [0, 1.5, 2].forEach((x) => { T(o, d, { f: 80, f2: 35, t: t0 + x * b, d: 1.0, a: 0.8 }); N(o, d, { t: t0 + x * b, type: 'lowpass', f: 800, d: 0.5, a: 0.4 }); });
        if (bar >= 8) for (let k = 0; k < 8; k++) T(o, d, { type: 'sawtooth', f: m2f(ch[k % 4] + 12), t: t0 + k * b / 2, d: b * 0.4, a: 0.04, lp: 2500 });
      }
    } },
  ];

  const cache = {};
  VE.BGM = {
    list: STYLES,
    byId: Object.fromEntries(STYLES.map((s) => [s.id, s])),
    get(id) {
      if (!cache[id]) {
        const s = this.byId[id];
        if (!s) return Promise.resolve(null);
        const b = 60 / s.bpm, dur = s.bars * 4 * b + 1.5;
        cache[id] = Sy.render(dur, (o, d) => s.build(o, d, b, s.bars), 0.85);
      }
      return cache[id];
    },
    durationOf(id) { const s = this.byId[id]; return s ? s.bars * 4 * (60 / s.bpm) + 1.5 : 0; },
  };
})();
