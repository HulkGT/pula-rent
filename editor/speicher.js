// Merkt sich angefangene Änderungen und neue Fotos auf diesem Gerät,
// damit nichts verloren geht, wenn das Handy die App zwischendurch schließt.
const NAME = 'pula-editor';
let db = null;
const ersatz = { kv: new Map(), fotos: new Map() };    // falls der Browser keinen Speicher erlaubt

const oeffnen = () => new Promise(fertig => {
  try {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('fotos'); };
    r.onsuccess = () => { db = r.result; fertig(); };
    r.onerror = r.onblocked = () => fertig();
  } catch (e) { fertig(); }
});
const bereit = oeffnen();

async function ruf(lager, art, fn, sonst) {
  await bereit;
  if (!db) return sonst(ersatz[lager]);
  try {
    return await new Promise((ok, nein) => {
      const t = db.transaction(lager, art), r = fn(t.objectStore(lager));
      t.oncomplete = () => ok(r?.result);
      t.onerror = t.onabort = () => nein(t.error);
    });
  } catch (e) { return sonst(ersatz[lager]); }
}
export const lesen = k => ruf('kv', 'readonly', s => s.get(k), m => m.get(k));
export const schreiben = (k, v) => ruf('kv', 'readwrite', s => s.put(v, k), m => { m.set(k, v); });
export const loeschen = k => ruf('kv', 'readwrite', s => s.delete(k), m => { m.delete(k); });
export const fotoSchreiben = (p, blob) => ruf('fotos', 'readwrite', s => s.put(blob, p), m => { m.set(p, blob); });
export const fotoLesen = p => ruf('fotos', 'readonly', s => s.get(p), m => m.get(p));
export const fotoLoeschen = p => ruf('fotos', 'readwrite', s => s.delete(p), m => { m.delete(p); });
export const fotoPfade = () => ruf('fotos', 'readonly', s => s.getAllKeys(), m => [...m.keys()]);
