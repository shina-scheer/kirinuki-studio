/* テキスト : デフォルト / スタイルプリセット / テンプレート */
(function () {
  const U = VE.util;
  VE.TEXT_DEFAULT = {
    content: 'テキストを入力', font: 'Noto Sans JP', size: 56, color: '#ffffff', bold: true, italic: false, align: 'center',
    letterSpacing: 0, lineHeight: 1.25,
    strokes: [],
    shadow: { on: false, color: '#000000', blur: 8, x: 3, y: 3, alpha: 0.6 },
    bg: { on: false, color: '#000000', alpha: 0.6, padX: 18, padY: 8, radius: 8 },
    gradient: { on: false, c1: '#ff6ec4', c2: '#7873f5', angle: 0 },
    glow: { on: false, color: '#00e5ff', blur: 20 },
  };
  const off = { strokes: [], shadow: { on: false }, bg: { on: false }, gradient: { on: false }, glow: { on: false } };
  const st = (o) => Object.assign({}, off, o);
  const S = (c, w) => ({ color: c, width: w });
  const shadow = (o) => Object.assign({ on: true, color: '#000000', blur: 8, x: 3, y: 3, alpha: 0.6 }, o);
  const bg = (o) => Object.assign({ on: true, color: '#000000', alpha: 0.7, padX: 18, padY: 8, radius: 8 }, o);
  const grad = (c1, c2, angle = 90) => ({ on: true, c1, c2, angle });
  const glow = (color, blur = 22) => ({ on: true, color, blur });

  VE.TEXT_STYLES = [
    { id: 's_plain', name: 'シンプル', s: st({ color: '#ffffff' }) },
    { id: 's_wk', name: '白×黒フチ', s: st({ color: '#ffffff', strokes: [S('#000000', 6)] }) },
    { id: 's_yk', name: '黄×黒フチ', s: st({ color: '#ffe600', strokes: [S('#000000', 7)] }) },
    { id: 's_rw', name: '赤×白フチ', s: st({ color: '#ff2d2d', strokes: [S('#ffffff', 7)] }) },
    { id: 's_bw', name: '青×白フチ', s: st({ color: '#1e6cff', strokes: [S('#ffffff', 7)] }) },
    { id: 's_kw', name: '黒×白フチ', s: st({ color: '#111111', strokes: [S('#ffffff', 7)] }) },
    { id: 's_wpk', name: '白×ピンク二重', s: st({ color: '#ffffff', strokes: [S('#ff3c8e', 13), S('#ffffff', 6)] }) },
    { id: 's_wkw', name: '白×黒×白', s: st({ color: '#ffffff', strokes: [S('#ffffff', 14), S('#111111', 8)] }) },
    { id: 's_ykr', name: '黄×赤二重', s: st({ color: '#ffe600', strokes: [S('#ffffff', 14), S('#e60012', 8)] }) },
    { id: 's_pop', name: 'ポップ', s: st({ color: '#ffffff', strokes: [S('#ff7a00', 8)], shadow: shadow({ blur: 0, x: 5, y: 5, alpha: 1, color: '#7a2e00' }) }) },
    { id: 's_shadow', name: '影付き', s: st({ color: '#ffffff', shadow: shadow({ blur: 10, x: 3, y: 4, alpha: 0.8 }) }) },
    { id: 's_hard', name: 'ハードシャドウ', s: st({ color: '#ffffff', shadow: shadow({ blur: 0, x: 6, y: 6, alpha: 1, color: '#ff2d55' }) }) },
    { id: 's_neonP', name: 'ネオンピンク', s: st({ color: '#ffe6f4', strokes: [S('#ff2ea6', 2)], glow: glow('#ff2ea6', 26) }) },
    { id: 's_neonB', name: 'ネオンブルー', s: st({ color: '#e0fbff', strokes: [S('#00d0ff', 2)], glow: glow('#00d0ff', 26) }) },
    { id: 's_neonG', name: 'ネオングリーン', s: st({ color: '#eaffe0', strokes: [S('#39ff14', 2)], glow: glow('#39ff14', 26) }) },
    { id: 's_neonY', name: 'ネオンイエロー', s: st({ color: '#fffbe0', strokes: [S('#ffd400', 2)], glow: glow('#ffb400', 26) }) },
    { id: 's_bgK', name: '黒背景', s: st({ color: '#ffffff', bg: bg({ color: '#000000', alpha: 0.75 }) }) },
    { id: 's_bgW', name: '白背景', s: st({ color: '#111111', bg: bg({ color: '#ffffff', alpha: 0.95, radius: 12 }) }) },
    { id: 's_bgY', name: '黄背景', s: st({ color: '#111111', bg: bg({ color: '#ffe600', alpha: 1, radius: 4 }) }) },
    { id: 's_bgR', name: '赤背景', s: st({ color: '#ffffff', bg: bg({ color: '#e60023', alpha: 1, radius: 6 }) }) },
    { id: 's_bgB', name: '青背景', s: st({ color: '#ffffff', bg: bg({ color: '#1e5bff', alpha: 1, radius: 30 }) }) },
    { id: 's_bgP', name: 'ピンク丸背景', s: st({ color: '#ffffff', bg: bg({ color: '#ff5fa2', alpha: 1, radius: 40, padX: 26 }) }) },
    { id: 's_gPink', name: 'グラデ（ピンク）', s: st({ color: '#ffffff', gradient: grad('#ff6ec4', '#7873f5'), strokes: [S('#ffffff', 5)] }) },
    { id: 's_gGold', name: 'グラデ（ゴールド）', s: st({ color: '#ffffff', gradient: grad('#fff3b0', '#d4a017'), strokes: [S('#5a3a00', 6)] }) },
    { id: 's_gSoda', name: 'グラデ（サイダー）', s: st({ color: '#ffffff', gradient: grad('#00f2fe', '#4facfe'), strokes: [S('#ffffff', 5)] }) },
    { id: 's_gSunset', name: 'グラデ（夕焼け）', s: st({ color: '#ffffff', gradient: grad('#ffc371', '#ff5f6d'), strokes: [S('#3b0a2a', 6)] }) },
    { id: 's_gFire', name: 'グラデ（炎）', s: st({ color: '#ffffff', gradient: grad('#fff200', '#ff3d00'), strokes: [S('#2b0000', 6)], glow: glow('#ff5500', 14) }) },
    { id: 's_gMint', name: 'グラデ（ミント）', s: st({ color: '#ffffff', gradient: grad('#d4fc79', '#96e6a1'), strokes: [S('#1d5c3a', 5)] }) },
    { id: 's_outline', name: 'アウトライン', s: st({ color: 'transparent', strokes: [S('#ffffff', 3)] }) },
    { id: 's_horror', name: 'ホラー', s: st({ color: '#b00000', strokes: [S('#000000', 4)], glow: glow('#ff0000', 18) }) },
    { id: 's_retro', name: 'レトロ', s: st({ color: '#ffd23f', strokes: [S('#3a1c71', 6)], shadow: shadow({ blur: 0, x: 5, y: 5, alpha: 1, color: '#ee4266' }) }) },
    { id: 's_cream', name: 'クリーム', s: st({ color: '#fff8e7', strokes: [S('#8b5e34', 6)] }) },
    { id: 's_mint', name: 'ミント', s: st({ color: '#e8fff6', strokes: [S('#00a884', 7)] }) },
    { id: 's_lav', name: 'ラベンダー', s: st({ color: '#ffffff', strokes: [S('#9b6bff', 8)], shadow: shadow({ blur: 0, x: 0, y: 5, alpha: 1, color: '#5b2fb8' }) }) },
    { id: 's_sub', name: '字幕（白・影）', s: st({ color: '#ffffff', bold: false, shadow: shadow({ blur: 6, x: 2, y: 2, alpha: 0.85 }) }) },
    { id: 's_ink', name: '墨', s: st({ color: '#111111', strokes: [S('#ffffff', 4)] }) },
  ];

  const T = (name, cat, text, anim = {}, extra = {}) => ({ name, cat, text, anim, ...extra });
  const A = (inId, outId, loopId, inDur = 0.6, outDur = 0.5) => ({
    in: inId ? { id: inId, dur: inDur } : null,
    out: outId ? { id: outId, dur: outDur } : null,
    loop: loopId ? { id: loopId, speed: 1 } : null,
  });
  VE.TEXT_TEMPLATES = [
    // バラエティ
    T('衝撃テロップ', 'バラエティ', { content: '衝撃の事実！', font: 'Dela Gothic One', size: 74, color: '#ffe600', strokes: [S('#ffffff', 16), S('#e60012', 10)] }, A('bounceIn', 'zoomIn', 'jitter')),
    T('ツッコミ', 'バラエティ', { content: 'なんでやねん！', font: 'Mochiy Pop One', size: 64, color: '#ffffff', strokes: [S('#1e5bff', 9)] }, A('pop', 'fade', 'shake')),
    T('爆笑', 'バラエティ', { content: 'ｗｗｗ', font: 'Dela Gothic One', size: 90, color: '#39d353', strokes: [S('#ffffff', 10)] }, A('charPop', 'fade', 'charJump')),
    T('ガーン', 'バラエティ', { content: 'ガーン…', font: 'Rampart One', size: 80, color: '#7aa6ff', strokes: [S('#0b1f4d', 6)] }, A('drop', 'fade', null, 0.9)),
    T('ドッキリ成功', 'バラエティ', { content: 'ドッキリ大成功', font: 'Mochiy Pop One', size: 62, color: '#ffffff', gradient: grad('#ff9a9e', '#fe2c55'), strokes: [S('#ffffff', 10), S('#7a0020', 4)] }, A('charPop', 'pop', 'charScale')),
    T('心の声', 'バラエティ', { content: '（心の声）', font: 'Zen Kurenaido', size: 48, color: '#d8d8d8', italic: true, shadow: shadow({ blur: 6 }) }, A('fade', 'fade', 'float')),
    T('ナレーション', 'バラエティ', { content: '――そして3年後。', font: 'Shippori Mincho', size: 50, color: '#ffffff', bold: true, shadow: shadow({ blur: 10, alpha: 0.9 }) }, A('typewriter', 'fade', null, 1.2)),
    T('ピー音', 'バラエティ', { content: '※ピー', font: 'Noto Sans JP', size: 56, color: '#ffffff', bg: bg({ color: '#ff1f3d', alpha: 1, radius: 4 }) }, A('flash', 'fade', null, 0.3)),
    T('なるほど', 'バラエティ', { content: 'なるほど〜', font: 'Kosugi Maru', size: 60, color: '#ffffff', strokes: [S('#00a884', 9)] }, A('charRise', 'fade', 'float')),
    T('注目', 'バラエティ', { content: '注目！', font: 'Dela Gothic One', size: 80, color: '#ff2d2d', strokes: [S('#ffffff', 12)], shadow: shadow({ blur: 0, x: 6, y: 6, alpha: 1 }) }, A('zoomOut', 'fade', 'heartbeat')),
    // タイトル
    T('シネマタイトル', 'タイトル', { content: 'THE STORY', font: 'Bebas Neue', size: 110, letterSpacing: 24, color: '#ffffff', bold: false, shadow: shadow({ blur: 20, alpha: 0.8 }) }, A('charFade', 'blurIn', null, 1.4, 0.8)),
    T('VLOGタイトル', 'タイトル', { content: 'my vlog', font: 'Pacifico', size: 96, color: '#ffffff', bold: false, shadow: shadow({ blur: 12, alpha: 0.6 }) }, A('rise', 'fade', null, 0.9)),
    T('ネオンサイン', 'タイトル', { content: 'OPEN', font: 'Monoton', size: 120, color: '#ffe6f4', bold: false, strokes: [S('#ff2ea6', 2)], glow: glow('#ff2ea6', 30) }, A('flash', 'fade', 'neon')),
    T('ゴールドタイトル', 'タイトル', { content: 'PREMIUM', font: 'Abril Fatface', size: 100, color: '#ffffff', bold: false, gradient: grad('#fff3b0', '#c88a10'), shadow: shadow({ blur: 14, alpha: 0.7 }) }, A('zoomOut', 'fade', 'breathe', 0.9)),
    T('グリッチタイトル', 'タイトル', { content: 'GLITCH', font: 'Orbitron', size: 100, color: '#ffffff', letterSpacing: 8, strokes: [S('#00f0ff', 2)] }, A('glitchIn', 'glitchIn', 'glitchLoop', 0.8)),
    T('レトロゲーム', 'タイトル', { content: 'GAME START', font: 'Press Start 2P', size: 46, color: '#ffffff', bold: false, shadow: shadow({ blur: 0, x: 4, y: 4, alpha: 1, color: '#ff2d55' }) }, A('typewriter', 'fade', 'blink', 1)),
    T('和風タイトル', 'タイトル', { content: '侍', font: 'Yuji Syuku', size: 220, color: '#ffffff', bold: false, shadow: shadow({ blur: 25, alpha: 0.9 }) }, A('blurIn', 'blurIn', null, 1.2, 0.8)),
    T('ニュースペーパー', 'タイトル', { content: 'BREAKING', font: 'Playfair Display', size: 96, color: '#111111', bold: true, bg: bg({ color: '#f4efe2', alpha: 1, radius: 0, padX: 30, padY: 14 }) }, A('spin', 'fade', null, 0.9)),
    T('サイバー', 'タイトル', { content: 'CYBER', font: 'Russo One', size: 110, color: '#ffffff', bold: false, gradient: grad('#00f0ff', '#ff00c8', 0), glow: glow('#9a00ff', 24) }, A('zoomBlur', 'zoomBlur', 'rainbow')),
    T('手書きメモ', 'タイトル', { content: 'memo：', font: 'Yomogi', size: 64, color: '#2b2b2b', bold: false, bg: bg({ color: '#fff7a8', alpha: 1, radius: 4, padX: 24, padY: 14 }) }, A('typewriter', 'fade', null, 1)),
    // 字幕
    T('標準字幕', '字幕', { content: 'ここに字幕を入力', font: 'Noto Sans JP', size: 44, color: '#ffffff', strokes: [S('#000000', 5)] }, A(null, null, null), { y: 0.3 }),
    T('背景付き字幕', '字幕', { content: 'ここに字幕を入力', font: 'Noto Sans JP', size: 42, color: '#ffffff', bold: false, bg: bg({ color: '#000000', alpha: 0.6, radius: 6 }) }, A('fade', 'fade', null, 0.2, 0.2), { y: 0.3 }),
    T('インタビュー', '字幕', { content: '「本当に驚きました」', font: 'Zen Maru Gothic', size: 46, color: '#ffffff', strokes: [S('#333333', 6)] }, A('fade', 'fade', null, 0.3, 0.3), { y: 0.28 }),
    T('黄色字幕', '字幕', { content: 'ポイントはここ！', font: 'M PLUS Rounded 1c', size: 50, color: '#ffe600', strokes: [S('#000000', 7)] }, A('pop', null, null, 0.3), { y: 0.3 }),
    T('カラオケ風', '字幕', { content: '歌詞をここに入れよう', font: 'M PLUS Rounded 1c', size: 50, color: '#ffffff', strokes: [S('#ff3c8e', 8)] }, A('charFade', 'fade', null, 1.5), { y: 0.32 }),
    // SNS
    T('チャンネル登録', 'SNS', { content: 'チャンネル登録よろしく！', font: 'Mochiy Pop One', size: 46, color: '#ffffff', bg: bg({ color: '#e60012', alpha: 1, radius: 40, padX: 28, padY: 14 }) }, A('pop', 'pop', 'pulse')),
    T('高評価', 'SNS', { content: '高評価お願いします👍', font: 'M PLUS Rounded 1c', size: 46, color: '#ffffff', strokes: [S('#2f6bff', 8)] }, A('slideU', 'fade', 'jump')),
    T('コメントしてね', 'SNS', { content: 'コメントしてね💬', font: 'Zen Maru Gothic', size: 46, color: '#111111', bg: bg({ color: '#ffffff', alpha: 1, radius: 40, padX: 28, padY: 14 }) }, A('bounceIn', 'fade', 'swingLoop')),
    T('フォロー', 'SNS', { content: 'フォローしてね♡', font: 'Hachi Maru Pop', size: 56, color: '#ffffff', gradient: grad('#ff9a9e', '#fad0c4'), strokes: [S('#ff4d88', 8)] }, A('charPop', 'fade', 'heartbeat')),
    T('ハッシュタグ', 'SNS', { content: '#おすすめ', font: 'Noto Sans JP', size: 50, color: '#ffffff', bg: bg({ color: '#1e5bff', alpha: 1, radius: 10 }) }, A('wipeR', 'wipeL', null)),
    T('続きはプロフ', 'SNS', { content: '続きはプロフから👆', font: 'Mochiy Pop One', size: 46, color: '#ffe600', strokes: [S('#000000', 7)] }, A('slideD', 'fade', 'jump')),
    T('保存推奨', 'SNS', { content: '保存して見返してね', font: 'Kiwi Maru', size: 46, color: '#3b2a1a', bg: bg({ color: '#ffe9c7', alpha: 1, radius: 16 }) }, A('rise', 'fade', null)),
    // ニュース
    T('速報', 'ニュース', { content: '【速報】', font: 'Noto Sans JP', size: 60, color: '#ffffff', bg: bg({ color: '#d0001b', alpha: 1, radius: 0, padX: 24, padY: 10 }) }, A('wipeR', 'wipeL', 'neon', 0.5)),
    T('ローワーサード', 'ニュース', { content: '名前を入力\n肩書き・説明', font: 'Noto Sans JP', size: 40, align: 'left', color: '#ffffff', bg: bg({ color: '#0b2a5b', alpha: 0.9, radius: 0, padX: 26, padY: 14 }) }, A('slideL', 'slideL', null), { y: 0.28, x: -0.1 }),
    T('テロップ帯', 'ニュース', { content: '今日のトピック', font: 'Noto Sans JP', size: 46, color: '#111111', bg: bg({ color: '#ffd400', alpha: 1, radius: 0, padX: 40, padY: 12 }) }, A('openH', 'openH', null)),
    T('BREAKING NEWS', 'ニュース', { content: 'BREAKING NEWS', font: 'Anton', size: 70, bold: false, color: '#ffffff', bg: bg({ color: '#c8102e', alpha: 1, radius: 0, padX: 26, padY: 6 }) }, A('slideR', 'slideL', null)),
    // かわいい
    T('ゆめかわ', 'かわいい', { content: 'ゆめかわ♡', font: 'Hachi Maru Pop', size: 70, color: '#ffffff', gradient: grad('#a1c4fd', '#fbc2eb'), strokes: [S('#ffffff', 8)], glow: glow('#ffb6e6', 14) }, A('charWave', 'fade', 'float')),
    T('だいすき', 'かわいい', { content: 'だいすき♡', font: 'Mochiy Pop One', size: 70, color: '#ffffff', strokes: [S('#ff4d88', 10)] }, A('charPop', 'pop', 'heartbeat')),
    T('もこもこ', 'かわいい', { content: 'もこもこ', font: 'Kiwi Maru', size: 72, color: '#fff8e7', strokes: [S('#c49a6c', 10)], shadow: shadow({ blur: 0, x: 0, y: 6, alpha: 1, color: '#8b5e34' }) }, A('bounceIn', 'fade', 'jelly')),
    T('キラキラ', 'かわいい', { content: '✨Happy✨', font: 'Pacifico', size: 80, bold: false, color: '#ffffff', gradient: grad('#fff3b0', '#ffb347'), glow: glow('#ffe066', 20) }, A('zoomIn', 'fade', 'charRainbow')),
    T('ありがとう', 'かわいい', { content: 'ありがとう！', font: 'Zen Maru Gothic', size: 66, color: '#ffffff', strokes: [S('#ff9f1c', 10)] }, A('charRise', 'fade', 'wave')),
    // ゲーム
    T('LEVEL UP', 'ゲーム', { content: 'LEVEL UP!', font: 'Press Start 2P', size: 50, bold: false, color: '#ffe600', strokes: [S('#000000', 6)] }, A('pop', 'slideU', 'jump')),
    T('GAME OVER', 'ゲーム', { content: 'GAME OVER', font: 'Press Start 2P', size: 52, bold: false, color: '#ff2a2a', strokes: [S('#000000', 6)] }, A('drop', 'fade', 'blink', 1)),
    T('WIN!', 'ゲーム', { content: 'WINNER!', font: 'Bangers', size: 120, bold: false, letterSpacing: 4, color: '#ffffff', gradient: grad('#fff200', '#ff8c00'), strokes: [S('#7a2e00', 8)] }, A('bounceIn', 'zoomIn', 'heartbeat')),
    T('KO', 'ゲーム', { content: 'K.O.', font: 'Bungee', size: 140, bold: false, color: '#ff2a2a', strokes: [S('#ffffff', 10)], shadow: shadow({ blur: 0, x: 8, y: 8, alpha: 1 }) }, A('zoomOut', 'fade', 'shake', 0.3)),
    T('カウントダウン', 'ゲーム', { content: '3', font: 'Dela Gothic One', size: 220, color: '#ffffff', strokes: [S('#000000', 10)] }, A('zoomOut', 'zoomIn', null, 0.3, 0.3), { dur: 1 }),
    // 季節
    T('メリークリスマス', '季節', { content: 'Merry Christmas', font: 'Dancing Script', size: 90, color: '#ffffff', glow: glow('#ff2a2a', 20), strokes: [S('#0f7a3d', 4)] }, A('charFade', 'fade', 'breathe', 1.2)),
    T('ハッピーバースデー', '季節', { content: 'HAPPY BIRTHDAY', font: 'Lobster', size: 84, bold: false, color: '#ffffff', gradient: grad('#ff9a9e', '#fecfef'), strokes: [S('#c2185b', 6)] }, A('charDrop', 'fade', 'wave', 1.2)),
    T('謹賀新年', '季節', { content: '謹賀新年', font: 'Yuji Syuku', size: 110, color: '#ffffff', bold: false, gradient: grad('#fff3b0', '#d4a017'), strokes: [S('#8b0000', 6)] }, A('blurIn', 'fade', null, 1)),
    T('夏', '季節', { content: 'SUMMER', font: 'Righteous', size: 110, color: '#ffffff', gradient: grad('#00f2fe', '#4facfe'), shadow: shadow({ blur: 0, x: 6, y: 6, alpha: 1, color: '#ff7a00' }) }, A('slideD', 'fade', 'float')),
    T('ハロウィン', '季節', { content: 'Happy Halloween', font: 'Bangers', size: 90, bold: false, color: '#ff8c00', strokes: [S('#2b0a3d', 8)], glow: glow('#9b30ff', 18) }, A('swing', 'fade', 'swingLoop')),
  ].map((t, i) => {
    t.id = 'tpl' + i;
    t.text = Object.assign(U.clone(VE.TEXT_DEFAULT), U.clone(t.text));
    return t;
  });
  VE.TEXT_TEMPLATE_CATS = [...new Set(VE.TEXT_TEMPLATES.map((t) => t.cat))];

  // スタイル適用（content・size・フォントは維持）
  VE.applyTextStyle = (tx, style) => {
    const s = U.clone(style);
    for (const k of ['shadow', 'bg', 'gradient', 'glow']) tx[k] = Object.assign(U.clone(VE.TEXT_DEFAULT[k]), s[k] || { on: false });
    tx.strokes = s.strokes || [];
    if (s.color) tx.color = s.color;
    if (s.bold != null) tx.bold = s.bold;
    if (s.font) tx.font = s.font;
  };
})();
