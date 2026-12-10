/* プロジェクトモデル / 履歴 / 編集操作 */
(function () {
  const U = VE.util;
  VE.ASPECTS = { '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [720, 720], '4:5': [720, 900], '3:4': [720, 960], '4:3': [960, 720], '21:9': [1680, 720] };
  VE.ASPECT_NAMES = { '9:16': '9:16（TikTok・ショート）', '16:9': '16:9（YouTube）', '1:1': '1:1（正方形）', '4:5': '4:5（Instagram）', '3:4': '3:4', '4:3': '4:3', '21:9': '21:9（シネマ）' };
  VE.kindOf = (type) => ({ video: 'visual', image: 'visual', text: 'visual', sticker: 'visual', effect: 'fx', filter: 'fx', audio: 'audio', se: 'audio' })[type];
  VE.compatible = (trackKind, type) => trackKind === 'main' ? type === 'video' || type === 'image' : trackKind === VE.kindOf(type);
  VE.state = { time: 0, selectedId: null, clipboard: null };

  const P = (VE.project = { data: null, history: [], future: [], last: null });

  P.blank = (aspect = '9:16') => {
    const [w, h] = VE.ASPECTS[aspect];
    return { version: 1, name: '無題のプロジェクト', aspect, width: w, height: h, background: { mode: 'blur', color: '#000000' }, tracks: [{ id: 'main', kind: 'main', muted: false, hidden: false }], clips: [] };
  };
  P.init = (data) => {
    P.data = data; P.last = JSON.stringify(data); P.history = []; P.future = [];
    VE.state.selectedId = null; VE.state.time = 0;
    VE.bus.emit('projectLoaded'); P.emit();
  };
  P.emit = () => VE.bus.emit('project');
  P.commit = () => {
    P.cleanTracks();
    const s = JSON.stringify(P.data);
    if (s === P.last) { P.emit(); return; }
    P.history.push(P.last); if (P.history.length > 200) P.history.shift();
    P.last = s; P.future = [];
    P.emit(); VE.bus.emit('dirty');
  };
  const restore = (s) => {
    const prevAspect = P.data && P.data.aspect;
    P.data = JSON.parse(s); P.last = s;
    if (VE.state.selectedId && !P.clip(VE.state.selectedId)) VE.state.selectedId = null;
    if (prevAspect !== P.data.aspect) VE.bus.emit('aspect');
    P.emit(); VE.bus.emit('dirty');
  };
  P.undo = () => { if (!P.history.length) return VE.toast('これ以上元に戻せません'); P.future.push(P.last); restore(P.history.pop()); };
  P.redo = () => { if (!P.future.length) return; P.history.push(P.last); restore(P.future.pop()); };

  P.clip = (id) => P.data.clips.find((c) => c.id === id);
  P.track = (id) => P.data.tracks.find((t) => t.id === id);
  P.clipsOn = (tid) => P.data.clips.filter((c) => c.trackId === tid);
  P.mainClips = () => P.clipsOn('main').sort((a, b) => a.start - b.start);
  P.layoutMain = (order) => { let t = 0; (order || P.mainClips()).forEach((c) => { c.trackId = 'main'; c.start = t; t += c.duration; }); };
  P.insertMain = (c, idx) => { const o = P.mainClips().filter((x) => x.id !== c.id); idx = U.clamp(idx, 0, o.length); o.splice(idx, 0, c); P.layoutMain(o); };
  P.mainIndexAt = (time, excludeId) => {
    const o = P.mainClips().filter((x) => x.id !== excludeId); let acc = 0;
    for (let i = 0; i < o.length; i++) { if (time < acc + o[i].duration / 2) return i; acc += o[i].duration; }
    return o.length;
  };
  P.duration = () => (P.data ? P.data.clips.reduce((m, c) => Math.max(m, c.start + c.duration), 0) : 0);
  P.overlaps = (tid, start, dur, exceptId) => P.clipsOn(tid).some((c) => c.id !== exceptId && c.start < start + dur - 1e-4 && start < c.start + c.duration - 1e-4);
  P.addTrack = (kind, index) => { const tr = { id: U.uid(), kind, muted: false, hidden: false }; if (index == null) P.data.tracks.push(tr); else P.data.tracks.splice(index, 0, tr); return tr.id; };
  P.findTrack = (kind, start, dur, exceptId) => {
    for (const tr of P.data.tracks) if (tr.kind === kind && !P.overlaps(tr.id, start, dur, exceptId)) return tr.id;
    return P.addTrack(kind);
  };
  P.cleanTracks = () => { P.data.tracks = P.data.tracks.filter((t) => t.kind === 'main' || P.data.clips.some((c) => c.trackId === t.id)); };

  // ── クリップ生成 ──
  P.newTransform = (scale = 1) => ({ x: 0, y: 0, scale, rotation: 0, opacity: 1 });
  P.defaultAdjust = () => ({ brightness: 0, contrast: 0, saturation: 0, temperature: 0, tint: 0, hue: 0, fade: 0, vignette: 0, blur: 0 });
  P.makeClip = (type, o = {}) => {
    const c = { id: U.uid(), type, trackId: null, start: 0, duration: 3, transform: P.newTransform(), keyframes: [], anim: { in: null, out: null, loop: null }, blend: 'normal' };
    if (type === 'video' || type === 'image') Object.assign(c, { mediaId: null, in: 0, speed: 1, filter: { id: null, intensity: 1 }, adjust: P.defaultAdjust(), mask: { type: 'none', size: 0.8, feather: 0, invert: false, rotation: 0 }, flipX: false, flipY: false, transition: null });
    if (type === 'video') Object.assign(c, { volume: 1, fadeIn: 0, fadeOut: 0 });
    if (type === 'audio' || type === 'se') Object.assign(c, { mediaId: null, soundId: null, in: 0, speed: 1, volume: 1, fadeIn: 0, fadeOut: 0 });
    if (type === 'text') c.text = U.clone(VE.TEXT_DEFAULT);
    if (type === 'sticker') { c.sticker = { kind: 'emoji', value: '😀' }; c.transform.scale = 1; }
    if (type === 'effect') Object.assign(c, { effectId: 'zoomBeat', intensity: 0.6, speed: 1 });
    if (type === 'filter') Object.assign(c, { filterId: 'vivid', intensity: 1 });
    return Object.assign(c, o);
  };
  P.select = (id) => { VE.state.selectedId = id; VE.bus.emit('select'); };
  P.selected = () => (VE.state.selectedId ? P.clip(VE.state.selectedId) : null);

  // 非メイン：タイムライン位置に配置
  P.place = (c, at, trackId) => {
    c.start = Math.max(0, at);
    const kind = VE.kindOf(c.type);
    if (trackId && P.track(trackId) && P.track(trackId).kind === kind && !P.overlaps(trackId, c.start, c.duration, c.id)) c.trackId = trackId;
    else c.trackId = P.findTrack(kind, c.start, c.duration, c.id);
    if (!P.data.clips.includes(c)) P.data.clips.push(c);
  };
  P.addMediaClip = (mediaId, where = 'main', at = VE.state.time, trackId) => {
    const m = VE.media.get(mediaId); if (!m) return null;
    if (m.type === 'audio') {
      const c = P.makeClip('audio', { mediaId, duration: Math.max(0.1, m.duration) });
      P.place(c, at, trackId); P.select(c.id); P.commit(); return c;
    }
    const c = P.makeClip(m.type, { mediaId, duration: m.type === 'image' ? 4 : Math.max(0.1, m.duration) });
    if (where === 'main') {
      P.data.clips.push(c);
      P.insertMain(c, P.mainIndexAt(at, c.id));
    } else { c.transform.scale = 0.6; P.place(c, at, trackId); }
    P.select(c.id); P.commit();
    return c;
  };

  // ── キーフレーム ──
  const KF = ['x', 'y', 'scale', 'rotation', 'opacity'];
  P.transformAt = (c, tl) => {
    const kf = c.keyframes;
    if (!kf || !kf.length) return c.transform;
    if (tl <= kf[0].t) return Object.assign({}, c.transform, pick(kf[0]));
    const last = kf[kf.length - 1];
    if (tl >= last.t) return Object.assign({}, c.transform, pick(last));
    for (let i = 0; i < kf.length - 1; i++) {
      const a = kf[i], b = kf[i + 1];
      if (tl >= a.t && tl <= b.t) {
        const e = U.ease.inOutSine((tl - a.t) / Math.max(1e-6, b.t - a.t));
        const o = Object.assign({}, c.transform);
        KF.forEach((k) => (o[k] = U.lerp(a[k], b[k], e)));
        return o;
      }
    }
    return c.transform;
  };
  const pick = (k) => { const o = {}; KF.forEach((p) => (o[p] = k[p])); return o; };
  P.kfAt = (c, tl) => (c.keyframes || []).find((k) => Math.abs(k.t - tl) < 0.02);
  P.setProp = (c, prop, v, tl) => {
    if (c.keyframes && c.keyframes.length && KF.includes(prop)) {
      tl = U.clamp(tl, 0, c.duration);
      let k = P.kfAt(c, tl);
      if (!k) { k = Object.assign({ t: tl }, pick(P.transformAt(c, tl))); c.keyframes.push(k); c.keyframes.sort((a, b) => a.t - b.t); }
      k[prop] = v;
    } else c.transform[prop] = v;
  };
  P.toggleKeyframe = (c, tl) => {
    c.keyframes = c.keyframes || [];
    tl = U.clamp(tl, 0, c.duration);
    const k = P.kfAt(c, tl);
    if (k) {
      if (c.keyframes.length === 1) Object.assign(c.transform, pick(k));
      c.keyframes.splice(c.keyframes.indexOf(k), 1);
    } else {
      c.keyframes.push(Object.assign({ t: tl }, pick(P.transformAt(c, tl))));
      c.keyframes.sort((a, b) => a.t - b.t);
    }
  };

  // ── 編集操作 ──
  const ops = (VE.ops = {});
  const target = () => {
    const s = P.selected(); if (s) return s;
    const t = VE.state.time;
    return P.mainClips().find((c) => t >= c.start && t < c.start + c.duration) || null;
  };
  ops.split = () => {
    const c = target(); const t = VE.state.time;
    if (!c) return VE.toast('分割するクリップを選択してください');
    if (t <= c.start + 0.05 || t >= c.start + c.duration - 0.05) return VE.toast('再生ヘッドをクリップの内側に置いてください');
    const off = t - c.start;
    if (c.keyframes && c.keyframes.length) { const T = P.transformAt(c, off); c.keyframes.push(Object.assign({ t: off }, pick(T))); c.keyframes.sort((a, b) => a.t - b.t); }
    const b = U.clone(c); b.id = U.uid();
    c.duration = off; b.start = t; b.duration -= off;
    if ('in' in b) b.in += off * (b.speed || 1);
    c.keyframes = (c.keyframes || []).filter((k) => k.t <= off + 1e-6);
    b.keyframes = (b.keyframes || []).filter((k) => k.t >= off - 1e-6).map((k) => Object.assign(k, { t: Math.max(0, k.t - off) }));
    if (c.anim) c.anim.out = null; if (b.anim) b.anim.in = null;
    if ('fadeOut' in c) { c.fadeOut = 0; b.fadeIn = 0; }
    if ('transition' in c) c.transition = null;
    P.data.clips.push(b);
    if (c.trackId === 'main') P.layoutMain();
    P.select(b.id); P.commit();
  };
  ops.remove = () => {
    const c = P.selected(); if (!c) return;
    P.data.clips.splice(P.data.clips.indexOf(c), 1);
    if (c.trackId === 'main') P.layoutMain();
    VE.state.selectedId = null; VE.bus.emit('select'); P.commit();
  };
  ops.duplicate = () => {
    const c = P.selected(); if (!c) return VE.toast('複製するクリップを選択してください');
    const d = U.clone(c); d.id = U.uid();
    P.data.clips.push(d);
    if (c.trackId === 'main') { const idx = P.mainClips().filter((x) => x.id !== d.id).indexOf(c); P.insertMain(d, idx + 1); }
    else { d.trackId = null; P.place(d, c.start + c.duration, c.trackId); }
    P.select(d.id); P.commit();
  };
  ops.trimTo = (side) => {
    const c = target(); const t = VE.state.time;
    if (!c || t <= c.start + 0.03 || t >= c.start + c.duration - 0.03) return VE.toast('再生ヘッドをクリップの内側に置いてください');
    if (side === 'left') {
      const off = t - c.start;
      if ('in' in c) c.in += off * (c.speed || 1);
      c.duration -= off; c.keyframes = (c.keyframes || []).filter((k) => k.t >= off).map((k) => Object.assign(k, { t: k.t - off }));
      if (c.trackId !== 'main') c.start = t;
    } else { c.duration = t - c.start; c.keyframes = (c.keyframes || []).filter((k) => k.t <= c.duration); }
    if (c.trackId === 'main') { P.layoutMain(); if (side === 'left') VE.player.seek(c.start); }
    P.commit();
  };
  ops.copy = () => { const c = P.selected(); if (c) { VE.state.clipboard = U.clone(c); VE.toast('コピーしました'); } };
  ops.paste = () => {
    const src = VE.state.clipboard; if (!src) return;
    const d = U.clone(src); d.id = U.uid();
    P.data.clips.push(d);
    if (src.trackId === 'main') P.insertMain(d, P.mainIndexAt(VE.state.time, d.id));
    else { d.trackId = null; P.place(d, VE.state.time); }
    P.select(d.id); P.commit();
  };
  ops.setSpeed = (c, sp) => {
    sp = U.clamp(sp, 0.1, 10);
    const srcLen = c.duration * (c.speed || 1);
    const ratio = (c.speed || 1) / sp;
    c.speed = sp; c.duration = Math.max(0.05, srcLen / sp);
    (c.keyframes || []).forEach((k) => (k.t *= ratio));
    if (c.trackId === 'main') P.layoutMain();
  };
  ops.addText = (tpl, at = VE.state.time, trackId) => {
    const c = P.makeClip('text');
    if (tpl) {
      c.text = U.clone(tpl.text);
      c.anim = U.clone(tpl.anim || { in: null, out: null, loop: null });
      if (tpl.y != null) c.transform.y = tpl.y;
      if (tpl.x != null) c.transform.x = tpl.x;
      if (tpl.dur) c.duration = tpl.dur;
      if (P.data.width > P.data.height && c.transform.y) c.transform.y *= 1.15;
    }
    P.place(c, at, trackId); P.select(c.id); P.commit();
    return c;
  };
  ops.addSticker = (kind, value, at = VE.state.time, trackId) => {
    const c = P.makeClip('sticker', { sticker: { kind, value } });
    c.anim = { in: { id: 'pop', dur: 0.4 }, out: null, loop: null };
    P.place(c, at, trackId); P.select(c.id); P.commit();
  };
  ops.addEffect = (effectId, at = VE.state.time, trackId) => {
    const c = P.makeClip('effect', { effectId, duration: 3 });
    P.place(c, at, trackId); P.select(c.id); P.commit();
  };
  ops.addFilterClip = (filterId, at = VE.state.time, trackId) => {
    const c = P.makeClip('filter', { filterId, duration: 3 });
    P.place(c, at, trackId); P.select(c.id); P.commit();
  };
  ops.addSound = async (soundId, at = VE.state.time, trackId) => {
    const buf = await VE.SOUNDS.get(soundId); if (!buf) return;
    const c = P.makeClip('se', { soundId, duration: buf.duration });
    P.place(c, at, trackId); P.select(c.id); P.commit();
  };
  ops.addBgm = async (bgmId, at = VE.state.time, trackId) => {
    VE.toast('BGMを生成しています…', 4000);
    const m = await VE.media.addBgm(bgmId);
    if (m) P.addMediaClip(m.id, 'audio', at, trackId);
  };
  ops.applyTransition = (c, id, dur = 0.6) => {
    const mains = P.mainClips(); const i = mains.indexOf(c);
    if (i < 0 || i === mains.length - 1) return false;
    c.transition = id ? { id, dur: (c.transition && c.transition.dur) || dur } : null;
    return true;
  };
  ops.transitionAll = (id) => { const m = P.mainClips(); m.slice(0, -1).forEach((c) => (c.transition = id ? { id, dur: (c.transition && c.transition.dur) || 0.6 } : null)); P.commit(); };
  ops.detachAudio = (c) => {
    const m = VE.media.get(c.mediaId);
    if (!m || !m.buffer) return VE.toast('この動画には分離できる音声がありません');
    const a = P.makeClip('audio', { mediaId: c.mediaId, in: c.in, speed: c.speed, duration: c.duration, volume: c.volume, fadeIn: c.fadeIn, fadeOut: c.fadeOut });
    P.place(a, c.start);
    c.volume = 0;
    P.commit(); VE.toast('音声を分離しました');
  };
  ops.freeze = async () => {
    const c = target();
    if (!c || c.type !== 'video') return VE.toast('動画クリップを選択してください');
    const t = VE.state.time; if (t <= c.start || t >= c.start + c.duration) return VE.toast('再生ヘッドを動画の上に置いてください');
    const m = VE.media.get(c.mediaId);
    const v = VE.media.videoFor(c);
    const cv = document.createElement('canvas'); cv.width = m.w; cv.height = m.h;
    cv.getContext('2d').drawImage(v, 0, 0, m.w, m.h);
    const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.92));
    const item = await VE.media.importFile(new File([blob], `フリーズ_${U.fmt(t).replace(/:/g, '-')}.jpg`, { type: 'image/jpeg' }));
    if (c.trackId === 'main') {
      if (t > c.start + 0.05 && t < c.start + c.duration - 0.05) { P.select(c.id); ops.split(); }
      const fc = P.makeClip('image', { mediaId: item.id, duration: 3, filter: U.clone(c.filter), adjust: U.clone(c.adjust), transform: U.clone(P.transformAt(c, t - c.start)) });
      P.data.clips.push(fc);
      P.insertMain(fc, P.mainIndexAt(t + 0.001, fc.id));
      P.select(fc.id); P.commit();
    } else {
      const fc = P.makeClip('image', { mediaId: item.id, duration: 3, transform: U.clone(c.transform) });
      P.place(fc, t); P.select(fc.id); P.commit();
    }
    VE.toast('フリーズフレームを追加しました');
  };
  ops.selectTarget = target;
})();
