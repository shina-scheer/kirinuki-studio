/* ステッカー（絵文字 + 描画図形） */
(function () {
  const U = VE.util, PI = Math.PI;
  const EMOJI = {
    '顔': '😀 😂 🤣 😊 😍 🥰 😘 😎 🤩 🥳 😭 😱 😡 🤔 🙄 😴 🤯 🥺 😳 🤗 😇 😏 😬 🤤 😜 🤪 😋 😢 😤 🫡 🙃 😅 😆 🥲 😮 🤫 🤭 😈 👻 💀 🤖 👽 💩'.split(' '),
    'ハート': '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💖 💗 💓 💕 💞 💘 💝 💔 ❣️ 💌'.split(' '),
    '記号': '💯 ✨ ⭐ 🌟 💫 🔥 💥 💢 💦 💨 💤 ❗ ❓ ‼️ ⁉️ ✅ ❌ ⭕ 🆗 🆕 🆙 🎵 🎶 👑 💎 ⚠️ 🚫 ♻️ 🔴 🟡 🟢 🔵 ➡️ ⬅️ ⬆️ ⬇️ 🔝'.split(' '),
    '手': '👍 👎 👏 🙌 🙏 👋 ✌️ 🤞 👌 👉 👈 👆 👇 💪 🤝 ✊ 🤙 🫶 ☝️ ✋'.split(' '),
    '動物': '🐶 🐱 🐰 🐻 🐼 🐨 🐯 🦁 🐸 🐷 🐵 🐧 🐤 🦄 🐟 🐳 🦋 🐝 🐢 🦊 🐹 🐮'.split(' '),
    '食べ物': '🍎 🍓 🍑 🍒 🍌 🍉 🍔 🍕 🍟 🍣 🍜 🍰 🎂 🍩 🍪 🍫 🍦 ☕ 🍺 🍷 🍙 🍡 🧋 🍿'.split(' '),
    'イベント': '🎉 🎊 🎁 🎈 🎄 🎃 🎆 🎇 🌸 🌺 🌻 🍀 🍁 ☀️ 🌙 ⛄ 🌈 ⚡ ☔ 🎍 🎏 🎐 🎑'.split(' '),
    'モノ': '📷 🎥 📱 💻 🎮 🎧 🎤 💰 💡 📌 📢 🔔 ⏰ ✈️ 🚀 🏆 ⚽ 🎯 🎬 📝 🔍 🛒 💸 🎀'.split(' '),
  };

  const txt = (c, s, str, font, fill, stroke, sw) => {
    c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw; c.strokeText(str, 0, 0); }
    c.fillStyle = fill; c.fillText(str, 0, 0);
  };
  // draw(c, w, h) : 中心 (0,0)、幅 w 高さ h
  const SHAPES = [
    { id: 'bubble', name: '吹き出し', a: 1.4, draw(c, w, h) {
      c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = h * 0.04;
      c.beginPath(); c.ellipse(0, -h * 0.08, w * 0.46, h * 0.36, 0, 0, PI * 2); c.moveTo(-w * 0.12, h * 0.2); c.lineTo(-w * 0.3, h * 0.46); c.lineTo(w * 0.02, h * 0.25);
      c.fill(); c.stroke(); c.beginPath(); c.ellipse(0, -h * 0.08, w * 0.44, h * 0.34, 0, 0, PI * 2); c.fill();
    } },
    { id: 'think', name: '考え中', a: 1.4, draw(c, w, h) {
      c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = h * 0.035;
      const pts = [[-0.3, -0.12, 0.2], [-0.05, -0.25, 0.23], [0.25, -0.15, 0.2], [0.28, 0.08, 0.17], [0, 0.12, 0.2], [-0.28, 0.08, 0.18]];
      c.beginPath(); pts.forEach(([x, y, r]) => { c.moveTo(w * x + h * r, h * y); c.arc(w * x, h * y, h * r, 0, PI * 2); }); c.stroke(); c.fill();
      [[-0.32, 0.33, 0.06], [-0.4, 0.44, 0.035]].forEach(([x, y, r]) => { c.beginPath(); c.arc(w * x, h * y, h * r, 0, PI * 2); c.fill(); c.stroke(); });
    } },
    { id: 'shout', name: '叫び', a: 1.3, draw(c, w, h) {
      c.save(); c.scale(w / h, 1); U.starPath(c, 0, 0, h * 0.5, h * 0.33, 14); c.restore();
      c.fillStyle = '#ffe600'; c.fill(); c.strokeStyle = '#e60012'; c.lineWidth = h * 0.05; c.stroke();
    } },
    { id: 'arrowRed', name: '矢印（赤）', a: 1.6, draw(c, w, h) {
      c.beginPath(); c.moveTo(-w * 0.48, -h * 0.16); c.lineTo(w * 0.1, -h * 0.16); c.lineTo(w * 0.1, -h * 0.42); c.lineTo(w * 0.48, 0); c.lineTo(w * 0.1, h * 0.42); c.lineTo(w * 0.1, h * 0.16); c.lineTo(-w * 0.48, h * 0.16); c.closePath();
      c.fillStyle = '#ff2a2a'; c.strokeStyle = '#fff'; c.lineWidth = h * 0.06; c.lineJoin = 'round'; c.stroke(); c.fill();
    } },
    { id: 'arrowYellow', name: '矢印（黄）', a: 1.6, draw(c, w, h) { SHAPES[3].draw.call(this, c, w, h); c.fillStyle = '#ffd400'; c.fill(); } },
    { id: 'ringRed', name: '赤丸', a: 1.3, draw(c, w, h) { c.strokeStyle = '#ff2020'; c.lineWidth = h * 0.08; c.beginPath(); c.ellipse(0, 0, w * 0.44, h * 0.42, -0.08, 0.1, PI * 2.05); c.stroke(); } },
    { id: 'maru', name: '〇（正解）', a: 1, draw(c, w, h) { c.strokeStyle = '#ff2a2a'; c.lineWidth = h * 0.14; c.beginPath(); c.arc(0, 0, h * 0.38, 0, PI * 2); c.stroke(); } },
    { id: 'batsu', name: '✕（不正解）', a: 1, draw(c, w, h) { c.strokeStyle = '#1e5bff'; c.lineWidth = h * 0.15; c.lineCap = 'round'; c.beginPath(); c.moveTo(-h * 0.36, -h * 0.36); c.lineTo(h * 0.36, h * 0.36); c.moveTo(h * 0.36, -h * 0.36); c.lineTo(-h * 0.36, h * 0.36); c.stroke(); } },
    { id: 'marker', name: 'マーカー線', a: 3, draw(c, w, h) { c.fillStyle = 'rgba(255,230,0,0.75)'; c.beginPath(); c.moveTo(-w * 0.48, -h * 0.2); c.lineTo(w * 0.5, -h * 0.28); c.lineTo(w * 0.48, h * 0.25); c.lineTo(-w * 0.5, h * 0.3); c.closePath(); c.fill(); } },
    { id: 'subscribe', name: 'チャンネル登録', a: 2.8, draw(c, w, h) {
      U.roundRect(c, -w * 0.48, -h * 0.4, w * 0.96, h * 0.8, h * 0.18); c.fillStyle = '#e60012'; c.fill();
      txt(c, 0, 'チャンネル登録', `900 ${h * 0.36}px "Noto Sans JP", sans-serif`, '#fff');
    } },
    { id: 'like', name: '高評価', a: 2.2, draw(c, w, h) {
      U.roundRect(c, -w * 0.48, -h * 0.4, w * 0.96, h * 0.8, h * 0.4); c.fillStyle = '#2f6bff'; c.fill();
      txt(c, 0, '👍 高評価', `900 ${h * 0.34}px "Noto Sans JP", sans-serif`, '#fff');
    } },
    { id: 'bell', name: '通知ON', a: 2.2, draw(c, w, h) {
      U.roundRect(c, -w * 0.48, -h * 0.4, w * 0.96, h * 0.8, h * 0.4); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = '#222'; c.lineWidth = h * 0.04; c.stroke();
      txt(c, 0, '🔔 通知ON', `900 ${h * 0.32}px "Noto Sans JP", sans-serif`, '#222');
    } },
    { id: 'newBadge', name: 'NEW', a: 1, draw(c, w, h) {
      U.starPath(c, 0, 0, h * 0.5, h * 0.4, 16); c.fillStyle = '#ff2d55'; c.fill();
      txt(c, 0, 'NEW', `900 ${h * 0.28}px "Russo One", sans-serif`, '#fff');
    } },
    { id: 'live', name: 'LIVE', a: 2.2, draw(c, w, h) {
      U.roundRect(c, -w * 0.48, -h * 0.35, w * 0.96, h * 0.7, h * 0.12); c.fillStyle = '#ff1f3d'; c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-w * 0.28, 0, h * 0.12, 0, PI * 2); c.fill();
      c.save(); c.translate(w * 0.08, 0); txt(c, 0, 'LIVE', `900 ${h * 0.38}px "Russo One", sans-serif`, '#fff'); c.restore();
    } },
    { id: 'sale', name: 'SALE', a: 1.8, draw(c, w, h) {
      c.beginPath(); c.moveTo(-w * 0.5, 0); c.lineTo(-w * 0.3, -h * 0.4); c.lineTo(w * 0.48, -h * 0.4); c.lineTo(w * 0.48, h * 0.4); c.lineTo(-w * 0.3, h * 0.4); c.closePath(); c.fillStyle = '#ffcc00'; c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-w * 0.3, 0, h * 0.07, 0, PI * 2); c.fill();
      c.save(); c.translate(w * 0.1, 0); txt(c, 0, 'SALE', `900 ${h * 0.4}px "Anton", sans-serif`, '#d00000'); c.restore();
    } },
    { id: 'point', name: 'POINT', a: 2, draw(c, w, h) {
      U.roundRect(c, -w * 0.48, -h * 0.35, w * 0.96, h * 0.7, h * 0.35); c.fillStyle = '#00b894'; c.fill();
      txt(c, 0, 'POINT', `900 ${h * 0.38}px "Russo One", sans-serif`, '#fff');
    } },
    { id: 'check', name: 'チェック', a: 1, draw(c, w, h) {
      c.fillStyle = '#22c55e'; c.beginPath(); c.arc(0, 0, h * 0.46, 0, PI * 2); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = h * 0.1; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-h * 0.22, 0); c.lineTo(-h * 0.05, h * 0.18); c.lineTo(h * 0.24, -h * 0.16); c.stroke();
    } },
    { id: 'ng', name: '禁止', a: 1, draw(c, w, h) { c.strokeStyle = '#ff2a2a'; c.lineWidth = h * 0.1; c.beginPath(); c.arc(0, 0, h * 0.4, 0, PI * 2); c.moveTo(-h * 0.28, -h * 0.28); c.lineTo(h * 0.28, h * 0.28); c.stroke(); } },
    { id: 'exclaim', name: '！？', a: 1, draw(c, w, h) { txt(c, 0, '!?', `900 ${h * 0.9}px "Bangers", sans-serif`, '#ffe600', '#e60012', h * 0.08); } },
    { id: 'question', name: '？', a: 0.8, draw(c, w, h) { txt(c, 0, '?', `900 ${h * 0.95}px "Dela Gothic One", sans-serif`, '#fff', '#2f6bff', h * 0.09); } },
    { id: 'frame', name: 'フレーム', a: 1, draw(c, w, h) { c.strokeStyle = '#fff'; c.lineWidth = h * 0.05; U.roundRect(c, -w * 0.46, -h * 0.46, w * 0.92, h * 0.92, h * 0.08); c.stroke(); } },
    { id: 'sparkleY', name: 'キラッ', a: 1, draw(c, w, h) {
      c.fillStyle = '#ffd400'; const s = h * 0.48; c.beginPath(); c.moveTo(0, -s); c.quadraticCurveTo(0, 0, s, 0); c.quadraticCurveTo(0, 0, 0, s); c.quadraticCurveTo(0, 0, -s, 0); c.quadraticCurveTo(0, 0, 0, -s); c.fill();
    } },
    { id: 'heartRed', name: 'ハート', a: 1, draw(c, w, h) { U.heartPath(c, 0, h * 0.04, h * 0.95); c.fillStyle = '#ff2d6f'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = h * 0.04; c.stroke(); } },
    { id: 'speech', name: '角吹き出し', a: 1.6, draw(c, w, h) {
      c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = h * 0.04;
      U.roundRect(c, -w * 0.46, -h * 0.4, w * 0.92, h * 0.62, h * 0.1); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(w * 0.1, h * 0.2); c.lineTo(w * 0.22, h * 0.45); c.lineTo(w * 0.28, h * 0.2); c.fill(); c.stroke();
      c.fillRect(w * 0.08, h * 0.15, w * 0.22, h * 0.06);
    } },
  ];

  VE.STICKERS = { emoji: EMOJI, shapes: SHAPES, shapeById: Object.fromEntries(SHAPES.map((s) => [s.id, s])) };
  VE.EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
})();
