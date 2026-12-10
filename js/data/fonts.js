/* フォント一覧（Google Fonts） */
(function () {
  VE.FONTS = [
    { f: 'Noto Sans JP', n: 'Noto Sans JP（ゴシック）', w: '400;700;900' },
    { f: 'M PLUS Rounded 1c', n: 'M PLUS Rounded（丸ゴシック）', w: '400;700;800' },
    { f: 'Dela Gothic One', n: 'Dela Gothic（極太）' },
    { f: 'Zen Maru Gothic', n: 'Zen Maru Gothic（やさしい丸）', w: '400;700' },
    { f: 'Kosugi Maru', n: '小杉丸ゴシック' },
    { f: 'Mochiy Pop One', n: 'Mochiy Pop（ポップ）' },
    { f: 'Hachi Maru Pop', n: 'はちまるポップ（かわいい）' },
    { f: 'RocknRoll One', n: 'RocknRoll（ロック）' },
    { f: 'Reggae One', n: 'Reggae（レゲエ）' },
    { f: 'Potta One', n: 'Potta One（筆ポップ）' },
    { f: 'Train One', n: 'Train One（二重線）' },
    { f: 'Rampart One', n: 'Rampart One（立体）' },
    { f: 'Stick', n: 'Stick（細ゴシック）' },
    { f: 'DotGothic16', n: 'ドットゴシック（ゲーム）' },
    { f: 'Yusei Magic', n: 'Yusei Magic（マジック）' },
    { f: 'Kiwi Maru', n: 'Kiwi Maru（明朝丸）' },
    { f: 'Klee One', n: 'Klee One（手書き風）' },
    { f: 'Yomogi', n: 'よもぎ（手書き）' },
    { f: 'Zen Kurenaido', n: 'Zen Kurenaido（ペン字）' },
    { f: 'Kaisei Decol', n: '解星デコール' },
    { f: 'Shippori Mincho', n: 'しっぽり明朝', w: '400;700' },
    { f: 'Noto Serif JP', n: 'Noto Serif JP（明朝）', w: '400;700;900' },
    { f: 'Yuji Syuku', n: '佑字 粛（毛筆）' },
    { f: 'Sawarabi Gothic', n: 'さわらびゴシック' },
    { f: 'Bebas Neue', n: 'Bebas Neue' },
    { f: 'Anton', n: 'Anton' },
    { f: 'Bangers', n: 'Bangers' },
    { f: 'Bungee', n: 'Bungee' },
    { f: 'Russo One', n: 'Russo One' },
    { f: 'Righteous', n: 'Righteous' },
    { f: 'Orbitron', n: 'Orbitron' },
    { f: 'Monoton', n: 'Monoton' },
    { f: 'Press Start 2P', n: 'Press Start 2P' },
    { f: 'Pacifico', n: 'Pacifico' },
    { f: 'Lobster', n: 'Lobster' },
    { f: 'Dancing Script', n: 'Dancing Script' },
    { f: 'Caveat', n: 'Caveat' },
    { f: 'Permanent Marker', n: 'Permanent Marker' },
    { f: 'Abril Fatface', n: 'Abril Fatface' },
    { f: 'Playfair Display', n: 'Playfair Display', w: '400;700' },
  ];

  // フォント CSS を個別に読み込み（1つ失敗しても他に影響しない）
  VE.injectFonts = () => {
    const pre = document.createElement('link');
    pre.rel = 'preconnect';
    pre.href = 'https://fonts.gstatic.com';
    pre.crossOrigin = '';
    document.head.appendChild(pre);
    for (const f of VE.FONTS) {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f.f).replace(/%20/g, '+')}${f.w ? ':wght@' + f.w : ''}&display=swap`;
      document.head.appendChild(l);
    }
  };

  const requested = new Set();
  VE.ensureFont = (family) => {
    if (!family || requested.has(family) || !document.fonts) return;
    requested.add(family);
    Promise.all([
      document.fonts.load(`400 32px "${family}"`, 'あ漢A1'),
      document.fonts.load(`700 32px "${family}"`, 'あ漢A1'),
    ]).then(() => VE.bus.emit('fontloaded', family)).catch(() => {});
  };
})();
