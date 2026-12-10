/* 自動保存（IndexedDB） */
(function () {
  const U = VE.util;
  const DB = 'kirinuki-studio', VER = 2;
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, VER);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('media')) d.createObjectStore('media', { keyPath: 'id' }); if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if (!d.objectStoreNames.contains('mysounds')) d.createObjectStore('mysounds', { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (store, mode, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(store, mode); const s = t.objectStore(store); const out = fn(s); t.oncomplete = () => res(out instanceof IDBRequest ? out.result : out); t.onerror = () => rej(t.error); }); };
  const S = (VE.storage = {});
  S.putMedia = (rec) => tx('media', 'readwrite', (s) => s.put(rec)).catch((e) => { console.warn(e); VE.toast('メディアの保存に失敗しました（容量不足の可能性）'); });
  S.getMedia = (id) => tx('media', 'readonly', (s) => s.get(id)).catch(() => null);
  S.deleteMedia = (id) => tx('media', 'readwrite', (s) => s.delete(id)).catch(() => {});
  S.set = (k, v) => tx('kv', 'readwrite', (s) => s.put(v, k));
  S.get = (k) => tx('kv', 'readonly', (s) => s.get(k)).catch(() => null);
  // マイ効果音（プロジェクトとは別に保存。「新規」でも消えない）
  S.myAll = () => tx('mysounds', 'readonly', (s) => s.getAll()).then((r) => r || []).catch(() => []);
  S.myPut = (rec) => tx('mysounds', 'readwrite', (s) => s.put(rec));
  S.myDelete = (id) => tx('mysounds', 'readwrite', (s) => s.delete(id)).catch(() => {});
  S.clearAll = () => Promise.all([tx('media', 'readwrite', (s) => s.clear()), tx('kv', 'readwrite', (s) => s.clear())]).catch(() => {});

  const setState = (t) => { const e = document.getElementById('saveState'); if (e) e.textContent = t; };
  S.save = async () => {
    if (!VE.project.data) return;
    try {
      setState('保存中…');
      await S.set('library', VE.media.meta());
      await S.set('project', JSON.stringify(VE.project.data));
      setState('✓ 自動保存済み');
    } catch (e) { console.warn(e); setState('⚠ 保存できませんでした'); }
  };
  S.init = () => { VE.bus.on('dirty', U.debounce(S.save, 700)); VE.bus.on('media', U.debounce(S.save, 1500)); };
  S.restore = async () => {
    try {
      const pj = await S.get('project'); if (!pj) return false;
      const lib = (await S.get('library')) || [];
      setState('読み込み中…');
      await Promise.all(lib.map(async (m) => {
        try {
          if (m.gen) return VE.media.restoreGenerated(m);
          const rec = await S.getMedia(m.id); if (!rec || !rec.blob) return;
          const file = rec.blob instanceof File ? rec.blob : new File([rec.blob], rec.name, { type: rec.blob.type });
          await VE.media.importFile(file, m.id, false);
        } catch (e) { console.warn(e); }
      }));
      const data = JSON.parse(pj);
      VE.project.init(data);
      // 効果音をプリロード
      data.clips.filter((c) => c.type === 'se').forEach((c) => VE.SOUNDS.get(c.soundId));
      VE.bus.emit('media');
      setState('✓ 復元しました');
      return true;
    } catch (e) { console.warn(e); return false; }
  };
})();
