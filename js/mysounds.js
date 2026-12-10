/* マイ効果音：ユーザーが自分で用意した効果音を登録し、どのプロジェクトからも使えるようにする。
   音声はこのブラウザの IndexedDB にだけ保存され、サーバーや他の人には送られない。 */
(function () {
  const U = VE.util;
  const M = (VE.mySounds = {});
  const ACCEPT = /^audio\//;
  const EXT = /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|webm|caf|aif|aiff)$/i;

  M.load = async () => {
    const recs = await VE.storage.myAll();
    recs.sort((a, b) => (a.created || 0) - (b.created || 0)).forEach((r) => VE.SOUNDS.addMine(r));
    return recs.length;
  };

  M.importFiles = async (files) => {
    const list = [...files].filter((f) => ACCEPT.test(f.type) || EXT.test(f.name));
    if (!list.length) { VE.toast('音声ファイル（MP3・WAV など）を選んでください'); return 0; }
    let ok = 0;
    for (const f of list) {
      try {
        const buf = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await f.arrayBuffer());
        const rec = { id: 'my_' + U.uid(), name: f.name.replace(/\.[^.]+$/, ''), dur: +buf.duration.toFixed(2), blob: f, created: Date.now() + ok };
        await VE.storage.myPut(rec);
        VE.SOUNDS.addMine(rec);
        ok++;
      } catch (e) { console.warn(e); VE.toast(`「${f.name}」は読み込めませんでした`); }
    }
    if (ok) VE.toast(`マイ効果音に ${ok} 件追加しました`);
    VE.bus.emit('mysounds');
    return ok;
  };

  M.rename = async (id, name) => {
    const s = VE.SOUNDS.byId[id]; if (!s || !s.mine || !name) return;
    s.name = name;
    await VE.storage.myPut({ id, name, dur: s.dur, blob: s.blob, created: s.created || Date.now() });
    VE.bus.emit('mysounds'); VE.bus.emit('dirty');
  };

  M.remove = async (id) => {
    const s = VE.SOUNDS.byId[id]; if (!s || !s.mine) return;
    const used = VE.project.data.clips.filter((c) => c.soundId === id).length;
    if (!confirm(`「${s.name}」をマイ効果音から削除しますか？` + (used ? `\nタイムライン上の ${used} 個のクリップは音が鳴らなくなります。` : ''))) return;
    await VE.storage.myDelete(id);
    VE.SOUNDS.removeMine(id);
    VE.bus.emit('mysounds'); VE.bus.emit('dirty');
  };

  M.pick = () => {
    const inp = U.el('input', { type: 'file', multiple: true, accept: 'audio/*,.mp3,.wav,.m4a,.ogg,.flac' });
    inp.onchange = () => M.importFiles(inp.files);
    inp.click();
  };
})();
