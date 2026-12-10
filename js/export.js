/* 書き出し（MediaRecorder でリアルタイム録画） */
(function () {
  const U = VE.util, el = U.el;
  const X = (VE.exporter = {});
  const FORMATS = [
    ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'MP4（H.264）', 'mp4'],
    ['video/mp4;codecs=avc1,mp4a.40.2', 'MP4（H.264）', 'mp4'],
    ['video/webm;codecs=vp9,opus', 'WebM（VP9）', 'webm'],
    ['video/webm;codecs=vp8,opus', 'WebM（VP8）', 'webm'],
    ['video/webm', 'WebM', 'webm'],
    ['video/mp4', 'MP4', 'mp4'],
  ];
  const supported = () => {
    if (!window.MediaRecorder) return [];
    const seen = new Set(), out = [];
    for (const f of FORMATS) if (MediaRecorder.isTypeSupported(f[0]) && !seen.has(f[1])) { seen.add(f[1]); out.push(f); }
    return out;
  };

  X.open = () => {
    const D = VE.project.data, dur = VE.project.duration();
    if (dur <= 0) return VE.toast('タイムラインにクリップがありません');
    VE.player.pause();
    const fmts = supported();
    const modal = el('div', { class: 'modal' });
    const close = () => modal.remove();
    const res = el('select', {}, el('option', { value: '1' }, `720p（${D.width}×${D.height}）`), el('option', { value: '1.5', selected: true }, `1080p（${D.width * 1.5}×${D.height * 1.5}）`), el('option', { value: '0.75' }, `540p（${D.width * 0.75}×${D.height * 0.75}）`));
    const fps = el('select', {}, el('option', { value: '24' }, '24 fps'), el('option', { value: '30', selected: true }, '30 fps'), el('option', { value: '60' }, '60 fps'));
    const fmt = el('select', {}, fmts.map((f, i) => el('option', { value: i }, f[1])));
    const q = el('select', {}, el('option', { value: '4' }, '標準'), el('option', { value: '8', selected: true }, '高画質'), el('option', { value: '16' }, '最高画質'));
    const d8 = new Date(), stamp = `${d8.getFullYear()}${String(d8.getMonth() + 1).padStart(2, '0')}${String(d8.getDate()).padStart(2, '0')}_${String(d8.getHours()).padStart(2, '0')}${String(d8.getMinutes()).padStart(2, '0')}`;
    const name = el('input', { type: 'text', value: !D.name || D.name === '無題のプロジェクト' ? `video_${stamp}` : D.name });
    const mon = el('input', { type: 'checkbox' });
    const bar = el('div', { class: 'progress' }, el('i'));
    const status = el('div', { class: 'status' });
    const go = el('button', { class: 'primary' }, '書き出し開始');
    const cancel = el('button', {}, 'キャンセル');
    const png = el('button', {}, '🖼 現在のフレームをPNG保存');
    modal.append(el('div', { class: 'dialog' },
      el('h3', {}, 'エクスポート'),
      el('div', { class: 'form' },
        el('label', {}, 'ファイル名'), name, el('label', {}, '解像度'), res, el('label', {}, 'フレームレート'), fps,
        el('label', {}, '形式'), fmts.length ? fmt : el('span', { class: 'warn' }, 'このブラウザは動画の書き出しに対応していません'),
        el('label', {}, '画質'), q, el('label', {}, ''), el('label', { class: 'tog' }, mon, el('span', {}, '書き出し中に音を再生する'))),
      el('p', { class: 'hint' }, `長さ ${U.fmt(dur)}。書き出しは実時間で行われます（約${Math.ceil(dur)}秒）。完了までこのタブを表示したままにしてください。`),
      bar, status,
      el('div', { class: 'dialog-btns' }, png, el('span', { class: 'flex' }), cancel, go)));
    document.getElementById('modalRoot').append(modal);
    png.onclick = () => VE.player.snapshotPNG();
    let job = null;
    cancel.onclick = () => { if (job) job.cancel = true; else close(); };
    go.onclick = async () => {
      if (!fmts.length) return;
      go.disabled = true; [res, fps, fmt, q, name].forEach((x) => (x.disabled = true));
      job = { cancel: false };
      try {
        const blob = await X.run({ scale: +res.value, fps: +fps.value, fmt: fmts[+fmt.value], mbps: +q.value, monitor: mon.checked, job,
          onProgress: (p, t) => { bar.firstChild.style.width = (p * 100).toFixed(1) + '%'; status.textContent = `書き出し中… ${U.fmt(t)} / ${U.fmt(dur)}（${Math.floor(p * 100)}%）`; } });
        if (blob) {
          const fname = `${(name.value || 'video').replace(/[\\/:*?"<>|]/g, '_')}.${fmts[+fmt.value][2]}`;
          U.download(blob, fname);
          status.textContent = `完了しました！ ${fname}（${(blob.size / 1048576).toFixed(1)} MB）`;
          bar.firstChild.style.width = '100%';
          cancel.textContent = '閉じる'; job = null;
        } else { status.textContent = 'キャンセルしました'; job = null; cancel.textContent = '閉じる'; go.disabled = false; }
      } catch (e) {
        console.error(e); status.textContent = 'エラー: ' + e.message; job = null; cancel.textContent = '閉じる';
      }
    };
  };

  X.run = async ({ scale, fps, fmt, mbps, monitor, job, onProgress }) => {
    const D = VE.project.data, dur = VE.project.duration();
    const W = Math.round((D.width * scale) / 2) * 2, H = Math.round((D.height * scale) / 2) * 2;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const A = VE.audioEngine, actx = A.ctx(); await actx.resume();
    // 効果音・音声をあらかじめ準備
    await Promise.all(D.clips.filter((c) => c.type === 'se').map((c) => VE.SOUNDS.get(c.soundId)));
    const dest = actx.createMediaStreamDestination();
    A.master.connect(dest);
    if (!monitor) A.out.gain.value = 0;
    VE.player.exporting = true;
    const stream = cv.captureStream(fps);
    const tracks = [...stream.getVideoTracks(), ...dest.stream.getAudioTracks()];
    const rec = new MediaRecorder(new MediaStream(tracks), { mimeType: fmt[0], videoBitsPerSecond: Math.round(mbps * 1e6 * scale * scale), audioBitsPerSecond: 192000 });
    const chunks = [];
    rec.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
    const stopped = new Promise((r) => (rec.onstop = r));
    const cleanup = () => {
      A.stop(); VE.media.pauseAll();
      try { A.master.disconnect(dest); } catch (e) {}
      A.out.gain.value = 1; VE.player.exporting = false; VE.player.requestRender();
    };
    try {
      // プリロール（動画のシークを待つ）
      for (let i = 0; i < 8; i++) { VE.renderer.render(ctx, W, H, 0, { exporting: true }); await U.sleep(80); }
      rec.start(500);
      A.start(0);
      await new Promise((resolve) => {
        const frameMs = 1000 / fps; let last = 0;
        const step = (now) => {
          if (job.cancel) return resolve();
          const t = A.time();
          if (t >= dur) { VE.renderer.render(ctx, W, H, Math.max(0, dur - 0.001), { playing: true, exporting: true }); return resolve(); }
          if (now - last >= frameMs * 0.9) { last = now; VE.renderer.render(ctx, W, H, t, { playing: true, exporting: true }); onProgress(t / dur, t); }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
      await U.sleep(150);
      rec.stop(); await stopped;
    } finally { cleanup(); }
    if (job.cancel) return null;
    return new Blob(chunks, { type: fmt[0].split(';')[0] });
  };
})();
