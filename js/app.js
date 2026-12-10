/* アプリ起動・トップバー・ショートカット */
(function () {
  const U = VE.util;
  const app = (VE.app = {});

  app.importFiles = async (files, opt = {}) => {
    const list = Array.from(files);
    if (!list.length) return;
    VE.toast(`${list.length}件のファイルを読み込み中…`);
    let at = opt.at != null ? opt.at : VE.state.time;
    for (const f of list) {
      const item = await VE.media.importFile(f);
      if (!item || opt.noAdd) continue;
      const row = opt.row;
      if (item.type === 'audio') VE.project.addMediaClip(item.id, 'audio', at, row && row.tr.kind === 'audio' ? row.tr.id : null);
      else if (row && row.tr.kind === 'visual') VE.project.addMediaClip(item.id, 'overlay', at, row.tr.id);
      else if (opt.at != null || !VE.project.mainClips().length || opt.add) { VE.project.addMediaClip(item.id, 'main', at); }
      if (opt.at != null) at += item.duration || 4;
    }
    VE.library.show('media');
  };

  app.setAspect = (a) => {
    const D = VE.project.data; if (!VE.ASPECTS[a] || D.aspect === a) return;
    [D.width, D.height] = VE.ASPECTS[a]; D.aspect = a;
    VE.project.commit(); VE.bus.emit('aspect'); app.syncTop();
  };
  app.syncTop = () => {
    const D = VE.project.data; if (!D) return;
    document.getElementById('projName').value = D.name;
    document.getElementById('aspectSel').value = D.aspect;
  };

  const init = async () => {
    VE.injectFonts();
    VE.ensureFont('Noto Sans JP'); VE.ensureFont('M PLUS Rounded 1c'); VE.ensureFont('Dela Gothic One');
    VE.timeline.init(); VE.library.init(); VE.inspector.init(); VE.player.init(); VE.storage.init();
    VE.bus.on('project', () => { VE.timeline.render(); VE.player.requestRender(); app.syncTop(); });
    VE.bus.on('select', () => { VE.timeline.render(); VE.player.requestRender(); });

    // トップバー
    const asp = document.getElementById('aspectSel');
    Object.keys(VE.ASPECTS).forEach((a) => asp.append(U.el('option', { value: a }, VE.ASPECT_NAMES[a])));
    asp.onchange = () => app.setAspect(asp.value);
    const nm = document.getElementById('projName');
    nm.onchange = () => { VE.project.data.name = nm.value || '無題のプロジェクト'; VE.project.commit(); };
    document.getElementById('btnImport').onclick = () => document.getElementById('fileInput').click();
    document.getElementById('fileInput').onchange = (e) => { app.importFiles(e.target.files, { add: !VE.project.mainClips().length }); e.target.value = ''; };
    document.getElementById('btnExport').onclick = () => VE.exporter.open();
    document.getElementById('btnNew').onclick = async () => {
      if (!confirm('新しいプロジェクトを作成しますか？\n現在のプロジェクトと読み込んだメディアは削除されます。')) return;
      VE.player.pause();
      await VE.storage.clearAll();
      VE.media.items.clear(); VE.bus.emit('media');
      VE.project.init(VE.project.blank(VE.project.data.aspect));
      VE.storage.save();
    };
    document.getElementById('btnSaveFrame').onclick = () => VE.player.snapshotPNG();

    // ページ全体へのドロップ
    window.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); document.body.classList.add('dropping'); } });
    window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
    window.addEventListener('drop', (e) => {
      document.body.classList.remove('dropping');
      if (e.defaultPrevented) return;
      if (e.dataTransfer.files && e.dataTransfer.files.length) { e.preventDefault(); app.importFiles(e.dataTransfer.files, { add: true }); }
    });

    // タイムライン高さのリサイズ
    const sp = document.getElementById('splitter');
    sp.addEventListener('pointerdown', (e) => {
      e.preventDefault(); const y0 = e.clientY, h0 = document.getElementById('timeline').offsetHeight;
      const mv = (ev) => { document.documentElement.style.setProperty('--tl-h', U.clamp(h0 - (ev.clientY - y0), 160, window.innerHeight - 260) + 'px'); };
      const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); VE.timeline.render(); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });

    // キーボード
    window.addEventListener('keydown', (e) => {
      const tg = e.target;
      if (tg && (tg.tagName === 'INPUT' && !['range', 'checkbox', 'color'].includes(tg.type) || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
      if (document.querySelector('.modal')) return;
      const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), ops = VE.ops;
      const fps = 1 / 30;
      const map = () => {
        if (k === ' ') return VE.player.toggle();
        if (mod && k === 'z') return e.shiftKey ? VE.project.redo() : VE.project.undo();
        if (mod && k === 'y') return VE.project.redo();
        if (mod && k === 'b') return ops.split();
        if (mod && k === 'd') return ops.duplicate();
        if (mod && k === 'c') return ops.copy();
        if (mod && k === 'v') return ops.paste();
        if (mod && k === 's') { VE.storage.save(); return VE.toast('保存しました'); }
        if (mod && k === 'e') return VE.exporter.open();
        if (mod) return 'skip';
        if (k === 's') return ops.split();
        if (k === 'delete' || k === 'backspace') return ops.remove();
        if (k === 'q') return ops.trimTo('left');
        if (k === 'w') return ops.trimTo('right');
        if (k === 't') { ops.addText(); return VE.inspector.focusText(); }
        if (k === 'arrowleft') return VE.player.seek(VE.state.time - (e.shiftKey ? 1 : fps));
        if (k === 'arrowright') return VE.player.seek(VE.state.time + (e.shiftKey ? 1 : fps));
        if (k === 'home') return VE.player.seek(0);
        if (k === 'end') return VE.player.seek(VE.project.duration());
        if (k === '+' || k === '=') return VE.timeline.setZoom(VE.timeline.pps * 1.3);
        if (k === '-') return VE.timeline.setZoom(VE.timeline.pps / 1.3);
        if (k === 'escape') return VE.project.select(null);
        return 'skip';
      };
      if (map() !== 'skip') e.preventDefault();
    });
    window.addEventListener('beforeunload', () => { VE.storage.save(); });

    await VE.mySounds.load();
    const restored = await VE.storage.restore();
    if (!restored) { VE.project.init(VE.project.blank('9:16')); showWelcome(); }
    app.syncTop();
    setTimeout(() => VE.timeline.fitAll(), 50);
  };

  const showWelcome = () => {
    const el = U.el;
    const m = el('div', { class: 'modal' });
    const close = () => m.remove();
    const pick = (a) => { app.setAspect(a); VE.project.history = []; close(); };
    m.append(el('div', { class: 'dialog welcome' },
      el('h2', {}, '✂ Kirinuki Studio へようこそ'),
      el('p', {}, 'ブラウザだけで動く動画編集ツールです。ファイルはサーバーに送られず、すべてお使いの端末内で処理・自動保存されます。'),
      el('h4', {}, 'キャンバスの比率を選んでください'),
      el('div', { class: 'ratio-pick' }, [['9:16', '📱', 'ショート・リール'], ['16:9', '🖥', 'YouTube'], ['1:1', '⬛', '正方形'], ['4:5', '📷', 'Instagram']].map(([a, ic, l]) =>
        el('button', { onclick: () => pick(a) }, el('div', { class: 'ic' }, ic), el('b', {}, a), el('small', {}, l)))),
      el('div', { class: 'dialog-btns' },
        el('button', { onclick: () => { close(); demo(); } }, '🎬 サンプルで試す'),
        el('span', { class: 'flex' }),
        el('button', { class: 'primary', onclick: () => { close(); document.getElementById('fileInput').click(); } }, '＋ メディアを読み込む'))));
    document.getElementById('modalRoot').append(m);
  };

  // サンプルプロジェクト
  const demo = async () => {
    const P = VE.project;
    const a = VE.media.addSample('scene', 'sky', '青空の風景'), b = VE.media.addSample('grad', '#fa709a,#fee140', 'サンセット'), c = VE.media.addSample('scene', 'night', '夜空');
    const cls = [a, b, c].map((m) => P.makeClip('image', { mediaId: m.id, duration: 4 }));
    cls.forEach((cl) => P.data.clips.push(cl));
    P.layoutMain(cls);
    const mains = P.mainClips();
    mains[0].transition = { id: 'circle', dur: 0.8 }; mains[1].transition = { id: 'whipL', dur: 0.6 };
    mains[0].anim.loop = { id: 'kenIn', speed: 1 }; mains[2].anim.loop = { id: 'kenOut', speed: 1 };
    const t1 = P.makeClip('text', { start: 0.3, duration: 3.4 }); t1.text = VE.util.clone(VE.TEXT_TEMPLATES.find((t) => t.name === 'VLOGタイトル').text); t1.anim = VE.util.clone(VE.TEXT_TEMPLATES.find((t) => t.name === 'VLOGタイトル').anim); P.place(t1, 0.3);
    const tp2 = VE.TEXT_TEMPLATES.find((t) => t.name === '衝撃テロップ'); const t2 = P.makeClip('text', { duration: 3 }); t2.text = VE.util.clone(tp2.text); t2.anim = VE.util.clone(tp2.anim); P.place(t2, 4.5);
    const tp3 = VE.TEXT_TEMPLATES.find((t) => t.name === 'チャンネル登録'); const t3 = P.makeClip('text', { duration: 3.5 }); t3.text = VE.util.clone(tp3.text); t3.anim = VE.util.clone(tp3.anim); t3.transform.y = 0.3; P.place(t3, 8.3);
    const st = P.makeClip('sticker', { sticker: { kind: 'emoji', value: '✨' }, duration: 3 }); st.transform = { x: 0.28, y: -0.25, scale: 0.8, rotation: 0, opacity: 1 }; st.anim = { in: { id: 'pop', dur: 0.4 }, out: null, loop: { id: 'pulse', speed: 1 } }; P.place(st, 4.5);
    const fx = P.makeClip('effect', { effectId: 'sparkle', duration: 4, intensity: 0.6 }); P.place(fx, 8);
    const fx2 = P.makeClip('effect', { effectId: 'shake', duration: 0.6, intensity: 0.7 }); P.place(fx2, 4.5);
    const se = await VE.SOUNDS.get('whoosh'); const s1 = P.makeClip('se', { soundId: 'whoosh', duration: se.duration }); P.place(s1, 3.7);
    const se2 = await VE.SOUNDS.get('doon'); const s2 = P.makeClip('se', { soundId: 'doon', duration: se2.duration }); P.place(s2, 4.5);
    P.commit();
    VE.ops.addBgm('pop', 0).then(() => {
      const bg = P.data.clips.find((x) => x.type === 'audio');
      if (bg) { bg.duration = Math.min(bg.duration, P.mainClips().reduce((s, x) => s + x.duration, 0)); bg.volume = 0.5; bg.fadeOut = 1.5; P.select(null); P.commit(); }
      VE.timeline.fitAll(); VE.player.seek(0);
    });
    VE.timeline.fitAll();
  };
  app.demo = demo;

  window.addEventListener('DOMContentLoaded', init);
})();
