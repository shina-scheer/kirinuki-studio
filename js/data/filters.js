/* フィルター : b=明るさ c=コントラスト s=彩度 h=色相 sep=セピア g=グレースケール inv=反転
   ov=[色, ブレンド, 強さ] vig=ビネット */
(function () {
  const F = [
    // ポートレート
    { id: 'natural', name: 'ナチュラル', cat: 'ポートレート', b: 1.05, c: 1.03, s: 1.06 },
    { id: 'clear', name: '透明感', cat: 'ポートレート', b: 1.1, c: 0.94, s: 0.9, ov: [['#cfe8ff', 'soft-light', 0.4]] },
    { id: 'fair', name: '美白', cat: 'ポートレート', b: 1.15, c: 0.92, s: 0.9, ov: [['#fff0f0', 'screen', 0.14]] },
    { id: 'peach', name: 'ピーチ', cat: 'ポートレート', s: 1.05, ov: [['#ffb0a0', 'soft-light', 0.45]] },
    { id: 'milktea', name: 'ミルクティー', cat: 'ポートレート', sep: 0.25, b: 1.05, c: 0.9, ov: [['#e8d0b0', 'soft-light', 0.35]] },
    { id: 'sakura', name: '桜', cat: 'ポートレート', b: 1.05, ov: [['#ffc0d8', 'soft-light', 0.5]] },
    { id: 'rosy', name: 'ローズ', cat: 'ポートレート', c: 1.05, ov: [['#ff6f91', 'soft-light', 0.3]] },
    { id: 'soft', name: 'ソフト', cat: 'ポートレート', b: 1.08, c: 0.85, s: 0.95, ov: [['#ffffff', 'soft-light', 0.2]] },
    { id: 'idol', name: 'アイドル', cat: 'ポートレート', b: 1.12, s: 1.1, ov: [['#ffd6e8', 'screen', 0.15]] },
    // ライフ
    { id: 'vivid', name: '鮮やか', cat: 'ライフ', s: 1.45, c: 1.12 },
    { id: 'food', name: 'フード', cat: 'ライフ', s: 1.3, b: 1.05, ov: [['#ffb060', 'soft-light', 0.3]] },
    { id: 'summer', name: '夏', cat: 'ライフ', s: 1.3, b: 1.08, ov: [['#00c8ff', 'soft-light', 0.22]] },
    { id: 'autumn', name: '秋', cat: 'ライフ', s: 1.1, sep: 0.1, ov: [['#ff8020', 'soft-light', 0.4]] },
    { id: 'winter', name: '冬', cat: 'ライフ', s: 0.8, b: 1.05, ov: [['#7fb0ff', 'soft-light', 0.4]] },
    { id: 'warm', name: '暖かい', cat: 'ライフ', ov: [['#ff9a40', 'soft-light', 0.4]] },
    { id: 'cool', name: 'クール', cat: 'ライフ', ov: [['#40a0ff', 'soft-light', 0.4]] },
    { id: 'sunset', name: '夕焼け', cat: 'ライフ', c: 1.05, ov: [['#ff5a20', 'soft-light', 0.45], ['#ffd080', 'multiply', 0.15]] },
    { id: 'matcha', name: '抹茶', cat: 'ライフ', s: 0.9, ov: [['#a0d080', 'soft-light', 0.4]] },
    { id: 'ocean', name: 'オーシャン', cat: 'ライフ', ov: [['#00a0b0', 'soft-light', 0.45]] },
    { id: 'landscape', name: '風景', cat: 'ライフ', s: 1.25, c: 1.1, ov: [['#40c060', 'soft-light', 0.15]] },
    { id: 'bright', name: 'ブライト', cat: 'ライフ', b: 1.2, c: 1.05, s: 1.1 },
    // 映画
    { id: 'cinema', name: 'シネマ', cat: '映画', c: 1.15, s: 0.9, ov: [['#008080', 'soft-light', 0.3], ['#ff8030', 'overlay', 0.1]], vig: 0.25 },
    { id: 'tealOrange', name: 'ティール&オレンジ', cat: '映画', c: 1.2, s: 1.1, ov: [['#00808a', 'soft-light', 0.35], ['#ff9040', 'soft-light', 0.2]] },
    { id: 'blockbuster', name: 'ブロックバスター', cat: '映画', c: 1.25, s: 1.1, ov: [['#0050a0', 'soft-light', 0.3]] },
    { id: 'moody', name: 'ムーディー', cat: '映画', b: 0.85, c: 1.1, s: 0.75, ov: [['#203040', 'soft-light', 0.4]], vig: 0.3 },
    { id: 'hongkong', name: '香港', cat: '映画', c: 1.1, ov: [['#00a080', 'soft-light', 0.3], ['#ff4060', 'soft-light', 0.15]] },
    { id: 'scifi', name: 'SF', cat: '映画', h: -15, c: 1.15, ov: [['#00e0ff', 'soft-light', 0.3]] },
    { id: 'western', name: 'ウエスタン', cat: '映画', sep: 0.5, c: 1.2, s: 1.1 },
    { id: 'noir', name: 'ノワール', cat: '映画', g: 1, c: 1.4, b: 0.9, vig: 0.4 },
    { id: 'bleach', name: 'ブリーチバイパス', cat: '映画', s: 0.45, c: 1.35, b: 0.95 },
    // レトロ
    { id: 'vintage', name: 'ビンテージ', cat: 'レトロ', sep: 0.35, c: 0.9, b: 1.05, vig: 0.4 },
    { id: 'film', name: 'フィルム', cat: 'レトロ', c: 1.05, s: 0.85, ov: [['#e0c090', 'soft-light', 0.35], ['#202840', 'lighten', 0.15]] },
    { id: 'polaroid', name: 'ポラロイド', cat: 'レトロ', b: 1.1, c: 0.9, s: 0.85, ov: [['#ffe0b0', 'soft-light', 0.35]], vig: 0.25 },
    { id: 'seventies', name: '70年代', cat: 'レトロ', sep: 0.4, s: 1.3, h: -10, ov: [['#ff8040', 'soft-light', 0.2]] },
    { id: 'eighties', name: '80年代', cat: 'レトロ', s: 1.3, ov: [['#ff00a0', 'soft-light', 0.22], ['#00c0ff', 'soft-light', 0.12]] },
    { id: 'faded', name: '褪色', cat: 'レトロ', c: 0.8, s: 0.75, ov: [['#606060', 'lighten', 0.3]] },
    { id: 'sepia', name: 'セピア', cat: 'レトロ', sep: 0.9 },
    { id: 'gold', name: 'ゴールド', cat: 'レトロ', c: 1.05, s: 1.1, ov: [['#ffc030', 'soft-light', 0.4]] },
    { id: 'lomo', name: 'ロモ', cat: 'レトロ', c: 1.3, s: 1.2, vig: 0.6 },
    { id: 'showa', name: '昭和', cat: 'レトロ', sep: 0.3, s: 0.8, c: 0.9, ov: [['#c8a060', 'soft-light', 0.35]], vig: 0.35 },
    // モノクロ
    { id: 'mono', name: 'モノクロ', cat: 'モノクロ', g: 1 },
    { id: 'monoHigh', name: 'ハイコントラスト', cat: 'モノクロ', g: 1, c: 1.5 },
    { id: 'monoSoft', name: 'ソフト白黒', cat: 'モノクロ', g: 1, c: 0.85, b: 1.1 },
    { id: 'blueTone', name: 'ブルートーン', cat: 'モノクロ', g: 1, ov: [['#2050c0', 'color', 0.55]] },
    { id: 'redTone', name: 'レッドトーン', cat: 'モノクロ', g: 1, ov: [['#c02030', 'color', 0.5]] },
    { id: 'duotone', name: 'デュオトーン', cat: 'モノクロ', g: 1, c: 1.2, ov: [['#ff2080', 'multiply', 0.5], ['#2040ff', 'screen', 0.35]] },
    // ナイト・アート
    { id: 'night', name: '夜景', cat: 'アート', c: 1.2, s: 1.2, b: 0.95, ov: [['#3040ff', 'soft-light', 0.3]] },
    { id: 'cyber', name: 'サイバーパンク', cat: 'アート', c: 1.2, s: 1.3, ov: [['#ff00c8', 'soft-light', 0.35], ['#00f0ff', 'soft-light', 0.2]] },
    { id: 'neon', name: 'ネオン', cat: 'アート', s: 1.6, c: 1.2, h: 20 },
    { id: 'dreamy', name: 'ドリーミー', cat: 'アート', b: 1.1, c: 0.85, ov: [['#e0c0ff', 'screen', 0.22]] },
    { id: 'pastel', name: 'パステル', cat: 'アート', s: 0.7, b: 1.15, c: 0.85, ov: [['#ffd0f0', 'soft-light', 0.3]] },
    { id: 'invert', name: 'ネガ', cat: 'アート', inv: 1 },
    { id: 'thermal', name: 'サーマル', cat: 'アート', inv: 1, h: 180, s: 2.2, c: 1.2 },
    { id: 'infrared', name: '赤外線', cat: 'アート', h: 180, s: 1.4, ov: [['#ff3070', 'soft-light', 0.3]] },
    { id: 'matrix', name: 'マトリックス', cat: 'アート', s: 0.6, c: 1.2, ov: [['#00ff60', 'soft-light', 0.45]] },
  ];

  VE.filterCss = (f, I = 1) => {
    if (!f) return '';
    const L = (v, d) => d + (v - d) * I;
    const p = [];
    if (f.b != null) p.push(`brightness(${L(f.b, 1).toFixed(3)})`);
    if (f.c != null) p.push(`contrast(${L(f.c, 1).toFixed(3)})`);
    if (f.s != null) p.push(`saturate(${L(f.s, 1).toFixed(3)})`);
    if (f.sep) p.push(`sepia(${(f.sep * I).toFixed(3)})`);
    if (f.g) p.push(`grayscale(${(f.g * I).toFixed(3)})`);
    if (f.inv) p.push(`invert(${(f.inv * I).toFixed(3)})`);
    if (f.h) p.push(`hue-rotate(${(f.h * I).toFixed(1)}deg)`);
    return p.join(' ');
  };
  VE.FILTERS = { list: F, byId: Object.fromEntries(F.map((f) => [f.id, f])), cats: [...new Set(F.map((f) => f.cat))] };
})();
