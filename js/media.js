/* メディア管理（読み込み・サムネイル・波形・動画要素） */
(function () {
  const U = VE.util;
  const M = (VE.media = { items: new Map(), clipVideos: new Map() });
  M.get = (id) => M.items.get(id);
  M.list = () => Array.from(M.items.values());

  const typeOf = (file) => {
    const t = file.type || '';
    if (t.startsWith('video')) return 'video';
    if (t.startsWith('image')) return 'image';
    if (t.startsWith('audio')) return 'audio';
    const ext = (file.name || '').split('.').pop().toLowerCase();
    if (['mp4', 'mov', 'webm', 'mkv', 'm4v', 'avi'].includes(ext)) return 'video';
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'avif'].includes(ext)) return 'image';
    if (['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'opus'].includes(ext)) return 'audio';
    return null;
  };
  const once = (el, ev, ms = 8000) => new Promise((res) => { let done = false; const f = () => { if (done) return; done = true; el.removeEventListener(ev, f); res(); }; el.addEventListener(ev, f); setTimeout(f, ms); });
  const seek = (v, t) => { const p = once(v, 'seeked', 3000); v.currentTime = t; return p; };

  const makeThumbUrl = (src, sw, sh, size = 160) => {
    const k = Math.min(size / sw, size / sh);
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  };

  M.importFile = async (file, id = U.uid(), persist = true) => {
    const type = typeOf(file);
    if (!type) { VE.toast(`未対応のファイル形式です: ${file.name}`); return null; }
    const url = URL.createObjectURL(file);
    const item = { id, name: file.name || type, type, url, blob: file, duration: 0, w: 0, h: 0, ready: false };
    M.items.set(id, item); VE.bus.emit('media');
    try {
      if (type === 'image') {
        const img = new Image(); img.src = url; await img.decode();
        Object.assign(item, { el: img, w: img.naturalWidth || 1080, h: img.naturalHeight || 1080, duration: 4 });
        item.thumb = makeThumbUrl(img, item.w, item.h);
        item.strip = img; item.stripN = 1; item.tw = item.w; item.th = item.h;
      } else if (type === 'video') {
        const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.playsInline = true; v.src = url;
        await once(v, 'loadedmetadata');
        if (!isFinite(v.duration)) { v.currentTime = 1e7; await once(v, 'seeked', 4000); }
        Object.assign(item, { w: v.videoWidth || 1280, h: v.videoHeight || 720, duration: isFinite(v.duration) ? v.duration : 10 });
        if (v.readyState < 2) await once(v, 'loadeddata', 4000);
        await seek(v, Math.min(0.1, item.duration / 2));
        item.thumb = makeThumbUrl(v, item.w, item.h);
        item.ready = true; VE.bus.emit('media');
        M.decodeAudio(item);
        await M.makeStrip(item, v);
        v.removeAttribute('src'); v.load();
      } else {
        await M.decodeAudio(item);
        item.duration = item.buffer ? item.buffer.duration : 0;
        if (!item.buffer) throw new Error('decode');
      }
      item.ready = true;
      if (persist && VE.storage) VE.storage.putMedia({ id, name: item.name, type, blob: file });
    } catch (e) {
      console.warn(e);
      VE.toast(`読み込みに失敗しました: ${file.name}`);
      M.items.delete(id);
    }
    VE.bus.emit('media'); VE.timeline && VE.timeline.render(); VE.player && VE.player.requestRender();
    return M.items.get(id) || null;
  };

  M.decodeAudio = async (item) => {
    try {
      const ab = await item.blob.arrayBuffer();
      item.buffer = await VE.audioEngine.ctx().decodeAudioData(ab);
      item.peaks = VE.computePeaks(item.buffer);
      VE.timeline && VE.timeline.render();
    } catch (e) { item.buffer = null; }
  };

  M.makeStrip = async (item, v) => {
    const N = U.clamp(Math.ceil(item.duration / 1.5), 3, 40);
    const th = 72, tw = Math.max(20, Math.round(th * (item.w / item.h)));
    const c = document.createElement('canvas'); c.width = tw * N; c.height = th;
    const x = c.getContext('2d');
    for (let k = 0; k < N; k++) {
      await seek(v, Math.min(item.duration - 0.05, ((k + 0.5) / N) * item.duration));
      try { x.drawImage(v, k * tw, 0, tw, th); } catch (e) {}
    }
    Object.assign(item, { strip: c, stripN: N, tw, th, thumbsReady: true });
    VE.timeline && VE.timeline.render();
  };

  // サンプル素材（カラー・グラデーション）
  M.SAMPLES = [
    ['solid', '#000000', 'ブラック'], ['solid', '#ffffff', 'ホワイト'], ['solid', '#ff4d6d', 'レッド'], ['solid', '#ffd60a', 'イエロー'],
    ['solid', '#22c55e', 'グリーン'], ['solid', '#00b140', 'クロマキー'], ['solid', '#2f6bff', 'ブルー'], ['solid', '#8b5cf6', 'パープル'],
    ['grad', '#ff9a9e,#fad0c4', 'ピーチ'], ['grad', '#a18cd1,#fbc2eb', 'ラベンダー'], ['grad', '#43e97b,#38f9d7', 'ミント'], ['grad', '#4facfe,#00f2fe', 'スカイ'],
    ['grad', '#fa709a,#fee140', 'サンセット'], ['grad', '#30cfd0,#330867', 'ディープ'], ['grad', '#0f2027,#2c5364', 'ナイト'], ['grad', '#f6d365,#fda085', 'オレンジ'],
    ['scene', 'sky', '青空の風景'], ['scene', 'night', '夜空'], ['scene', 'stripes', 'ストライプ'], ['scene', 'dots', 'ドット'],
  ];
  M.drawSample = (c, kind, val) => {
    const x = c.getContext('2d'), W = c.width, H = c.height;
    if (kind === 'solid') { x.fillStyle = val; x.fillRect(0, 0, W, H); }
    else if (kind === 'grad') { const [a, b] = val.split(','); const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    else if (val === 'sky') VE.drawScene(x, W, H);
    else if (val === 'night') {
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1026'); g.addColorStop(1, '#2b1b4a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = '#fff'; for (let i = 0; i < 300; i++) { x.globalAlpha = Math.random(); x.fillRect(Math.random() * W, Math.random() * H * 0.8, 2, 2); }
      x.globalAlpha = 1; x.fillStyle = '#fff6d0'; x.beginPath(); x.arc(W * 0.75, H * 0.2, Math.min(W, H) * 0.08, 0, Math.PI * 2); x.fill();
    } else if (val === 'stripes') { for (let i = 0; i < 20; i++) { x.fillStyle = i % 2 ? '#ffd6e0' : '#fff0f5'; x.fillRect(i * W / 20, 0, W / 20, H); } }
    else if (val === 'dots') { x.fillStyle = '#fff4d6'; x.fillRect(0, 0, W, H); x.fillStyle = '#ffb347'; const s = W / 12; for (let yy = 0; yy < H / s + 1; yy++) for (let xx = 0; xx < 13; xx++) { x.beginPath(); x.arc(xx * s + (yy % 2) * s / 2, yy * s, s * 0.18, 0, Math.PI * 2); x.fill(); } }
  };
  M.addSample = (kind, val, name) => {
    const gen = `sample:${kind}:${val}`;
    const exist = M.list().find((m) => m.gen === gen); if (exist) return exist;
    const id = U.uid();
    const [w, h] = VE.project.data ? [VE.project.data.width * 1.5, VE.project.data.height * 1.5] : [1080, 1920];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    M.drawSample(c, kind, val);
    const item = { id, name, type: 'image', gen, el: c, w, h, duration: 4, ready: true, thumb: makeThumbUrl(c, w, h), strip: c, stripN: 1, tw: w, th: h };
    M.items.set(id, item); VE.bus.emit('media'); VE.bus.emit('dirty');
    return item;
  };
  M.addBgm = async (bgmId, id = U.uid()) => {
    const gen = `bgm:${bgmId}`;
    const exist = M.list().find((m) => m.gen === gen); if (exist) return exist;
    const def = VE.BGM.byId[bgmId]; if (!def) return null;
    const buf = await VE.BGM.get(bgmId);
    const item = { id, name: `♪ ${def.name}`, type: 'audio', gen, buffer: buf, duration: buf.duration, ready: true, peaks: VE.computePeaks(buf) };
    M.items.set(id, item); VE.bus.emit('media'); VE.bus.emit('dirty');
    return item;
  };
  M.restoreGenerated = async (meta) => {
    const [kind, a, b] = meta.gen.split(':');
    if (kind === 'bgm') {
      const def = VE.BGM.byId[a]; if (!def) return;
      const buf = await VE.BGM.get(a);
      M.items.set(meta.id, { id: meta.id, name: meta.name, type: 'audio', gen: meta.gen, buffer: buf, duration: buf.duration, ready: true, peaks: VE.computePeaks(buf) });
    } else if (kind === 'sample') {
      const c = document.createElement('canvas'); c.width = meta.w || 1080; c.height = meta.h || 1920;
      M.drawSample(c, a, b);
      M.items.set(meta.id, { id: meta.id, name: meta.name, type: 'image', gen: meta.gen, el: c, w: c.width, h: c.height, duration: 4, ready: true, thumb: makeThumbUrl(c, c.width, c.height), strip: c, stripN: 1, tw: c.width, th: c.height });
    }
  };
  M.remove = (id) => {
    const used = VE.project.data.clips.some((c) => c.mediaId === id);
    if (used && !confirm('このメディアはタイムラインで使用中です。使用中のクリップも削除しますか？')) return;
    VE.project.data.clips = VE.project.data.clips.filter((c) => c.mediaId !== id);
    VE.project.layoutMain();
    const it = M.items.get(id); if (it && it.url) URL.revokeObjectURL(it.url);
    M.items.delete(id);
    VE.storage && VE.storage.deleteMedia(id);
    VE.bus.emit('media'); VE.project.commit(); VE.bus.emit('dirty');
  };
  M.meta = () => M.list().filter((m) => m.ready).map((m) => ({ id: m.id, name: m.name, type: m.type, gen: m.gen || null, w: m.gen ? m.w : undefined, h: m.gen ? m.h : undefined }));

  // ── クリップごとの動画要素 ──
  M.videoFor = (clip) => {
    const item = M.get(clip.mediaId); if (!item || item.type !== 'video') return null;
    let v = M.clipVideos.get(clip.id);
    if (!v || v._src !== item.url) {
      v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = item.url; v._src = item.url;
      v.addEventListener('seeked', () => {
        if (v._pending != null) { const p = v._pending; v._pending = null; if (Math.abs(v.currentTime - p) > 0.02) { v.currentTime = p; return; } }
        VE.player.requestRender();
      });
      v.addEventListener('loadeddata', () => VE.player.requestRender());
      M.clipVideos.set(clip.id, v);
    }
    v._lastUse = performance.now();
    return v;
  };
  M.syncVideo = (v, target, play, rate) => {
    if (play) {
      if (v.playbackRate !== rate) v.playbackRate = rate;
      if (v.paused) { v.currentTime = target; const p = v.play(); if (p) p.catch(() => {}); }
      else if (Math.abs(v.currentTime - target) > 0.3) v.currentTime = target;
    } else {
      if (!v.paused) v.pause();
      if (v.seeking) v._pending = target;
      else if (Math.abs(v.currentTime - target) > 0.015) v.currentTime = target;
    }
  };
  M.afterFrame = (used) => {
    const now = performance.now();
    for (const [id, v] of M.clipVideos) {
      if (used.has(id)) continue;
      if (!v.paused) v.pause();
      const exists = VE.project.clip(id);
      if (!exists || now - v._lastUse > 20000) { v.removeAttribute('src'); v.load(); M.clipVideos.delete(id); }
    }
  };
  M.pauseAll = () => { for (const v of M.clipVideos.values()) if (!v.paused) v.pause(); };

  // サムネイル用の風景画
  VE.drawScene = (x, W, H) => {
    let g = x.createLinearGradient(0, 0, 0, H * 0.6); g.addColorStop(0, '#3d8bfd'); g.addColorStop(1, '#ffd3a5');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(W * 0.72, H * 0.3, Math.min(W, H) * 0.12, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#2f6b4f'; x.beginPath(); x.moveTo(0, H * 0.62); x.lineTo(W * 0.25, H * 0.38); x.lineTo(W * 0.5, H * 0.6); x.lineTo(W * 0.72, H * 0.42); x.lineTo(W, H * 0.62); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    g = x.createLinearGradient(0, H * 0.65, 0, H); g.addColorStop(0, '#2aa1c9'); g.addColorStop(1, '#0c4a6e');
    x.fillStyle = g; x.fillRect(0, H * 0.68, W, H * 0.32);
    x.fillStyle = '#e0457b'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(W * (0.05 + i * 0.11), H * 0.66, Math.min(W, H) * 0.025, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = '#f2c9a0'; x.beginPath(); x.arc(W * 0.3, H * 0.5, Math.min(W, H) * 0.07, 0, Math.PI * 2); x.fill();
  };
})();
