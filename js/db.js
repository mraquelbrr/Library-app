// Banco de dados no próprio iPhone (IndexedDB). Nada sai do aparelho.
// As "gavetas" seguem a seção 8 do Plano mestre: as da Fase 2 em diante já existem, vazias,
// para que as próximas fases não precisem mudar o que já está salvo.

const DB_NAME = 'quels-book-nook';
const DB_VERSION = 1;

export const STORES = {
  books: { keyPath: 'id' },        // livro: título, autoras, capa, série, gêneros, tropes...
  readings: { keyPath: 'bookId' }, // leitura: lista (lendo/quero/lido), %, datas
  logs: { keyPath: 'id' },         // registro de cada noite: livro, % de → %
  reviews: { keyPath: 'bookId' },  // Fase 2
  series: { keyPath: 'id' },       // séries (nome digitado à mão na Fase 1)
  authors: { keyPath: 'id' },      // Fase 3
  dislikes: { keyPath: 'id' },     // Fase 4 (Não curti)
  goals: { keyPath: 'year' },      // meta anual
  settings: { keyPath: 'key' }     // ajustes: primeiro uso, sequência inicial, último backup...
};

let dbp = null;
export function openDB() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const [name, opt] of Object.entries(STORES)) {
        if (!db.objectStoreNames.contains(name)) {
          const st = db.createObjectStore(name, opt);
          if (name === 'logs') { st.createIndex('night', 'night'); st.createIndex('bookId', 'bookId'); }
          if (name === 'readings') st.createIndex('list', 'list');
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

const done = tx => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); });
const val = req => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });

export async function all(store) { const db = await openDB(); return val(db.transaction(store).objectStore(store).getAll()); }
export async function get(store, key) { const db = await openDB(); return val(db.transaction(store).objectStore(store).get(key)); }
export async function put(store, obj) { const db = await openDB(); const tx = db.transaction(store, 'readwrite'); tx.objectStore(store).put(obj); return done(tx); }
export async function del(store, key) { const db = await openDB(); const tx = db.transaction(store, 'readwrite'); tx.objectStore(store).delete(key); return done(tx); }

// Grava várias coisas de uma vez: ou tudo, ou nada.
export async function batch(ops) {
  const db = await openDB();
  const names = [...new Set(ops.map(o => o.store))];
  const tx = db.transaction(names, 'readwrite');
  for (const o of ops) o.del ? tx.objectStore(o.store).delete(o.key) : tx.objectStore(o.store).put(o.value);
  return done(tx);
}

export async function getSetting(key, fallback = null) { const r = await get('settings', key); return r ? r.value : fallback; }
export const setSetting = (key, value) => put('settings', { key, value });

// Backup: tudo num só objeto.
export async function exportAll() {
  const data = {};
  for (const s of Object.keys(STORES)) data[s] = await all(s);
  return { app: 'quels-book-nook', format: 1, exportedAt: new Date().toISOString(), data };
}

// Confere se um arquivo é mesmo um backup do Book Nook antes de tocar em qualquer coisa.
export function validateBackup(obj) {
  if (!obj || obj.app !== 'quels-book-nook' || typeof obj.data !== 'object') return 'Esse arquivo não é um backup do Quel\'s Book Nook.';
  for (const s of Object.keys(obj.data)) {
    if (!STORES[s]) return `O backup tem uma parte desconhecida (${s}).`;
    if (!Array.isArray(obj.data[s])) return 'O backup está incompleto ou corrompido.';
    const kp = STORES[s].keyPath;
    if (obj.data[s].some(r => !r || r[kp] === undefined)) return 'O backup está incompleto ou corrompido.';
  }
  if (!obj.data.books) return 'O backup não tem livros.';
  return null;
}

// Restaura: limpa e regrava tudo numa só transação (se der erro, nada muda).
export async function importAll(obj) {
  const db = await openDB();
  const names = Object.keys(STORES);
  const tx = db.transaction(names, 'readwrite');
  for (const s of names) {
    const st = tx.objectStore(s);
    st.clear();
    for (const r of (obj.data[s] || [])) st.put(r);
  }
  return done(tx);
}

export async function wipeAll() {
  const db = await openDB();
  const names = Object.keys(STORES);
  const tx = db.transaction(names, 'readwrite');
  for (const s of names) tx.objectStore(s).clear();
  return done(tx);
}

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
