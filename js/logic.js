// Regras puras do app (sem tela, sem banco): fáceis de testar.

// A "noite" vira às 4h (ESCOLHAS.md, decisão 2): ler à 1h da manhã conta para a noite anterior.
export const NIGHT_CUTOFF_HOUR = 4;

const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Data local (AAAA-MM-DD) da noite a que um momento pertence.
export function nightOf(date = new Date(), cutoff = NIGHT_CUTOFF_HOUR) {
  const d = new Date(date.getTime());
  d.setHours(d.getHours() - cutoff);
  return ymd(d);
}

// Soma dias a uma data "AAAA-MM-DD" (meio-dia evita problemas de horário de verão).
export function addDays(night, n) {
  const [y, m, d] = night.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 12);
  dt.setDate(dt.getDate() + n);
  return ymd(dt);
}

// Sequência em noites.
// nights: lista de noites com registro. initial: {count, endNight} = sequência trazida no primeiro uso.
export function streakInfo(nights, today, initial = null, storedRecord = 0) {
  const set = new Set(nights);
  if (initial && initial.count > 0 && initial.endNight) {
    for (let i = 0; i < initial.count; i++) set.add(addDays(initial.endNight, -i));
  }
  // Sequência atual: termina hoje, ou ontem se hoje ainda não teve registro.
  let end = set.has(today) ? today : (set.has(addDays(today, -1)) ? addDays(today, -1) : null);
  let current = 0;
  if (end) { let n = end; while (set.has(n)) { current++; n = addDays(n, -1); } }
  // Recorde: maior sequência já feita.
  let record = 0;
  const sorted = [...set].sort();
  let run = 0, prev = null;
  for (const n of sorted) { run = (prev && addDays(prev, 1) === n) ? run + 1 : 1; prev = n; if (run > record) record = run; }
  record = Math.max(record, storedRecord || 0, current);
  const phase = current === 0 ? 0 : (current % 7 === 0 ? 7 : current % 7);
  return {
    current, record, phase,
    fullMoons: Math.floor(current / 7),
    loggedToday: set.has(today),
    toFull: current === 0 ? 7 : (phase === 7 ? 0 : 7 - phase)
  };
}

// Saudação pela hora.
export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

// Precisa lembrar do backup? A cada 14 dias desde o último backup (ou desde o primeiro uso).
export const BACKUP_EVERY_DAYS = 14;
export function backupDue(lastBackup, firstUse, hasBooks, now = Date.now()) {
  if (!hasBooks) return false;
  const since = lastBackup || firstUse;
  if (!since) return true;
  return (now - since) >= BACKUP_EVERY_DAYS * 86400000;
}

export const daysSince = (t, now = Date.now()) => Math.floor((now - t) / 86400000);

// Escapa texto vindo de fora (Open Library, digitação) antes de ir para o HTML.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Cor de lombada estável para cada livro.
const SPINES = ['#5A2E1E', '#7A4A26', '#33402F', '#7A5632', '#4A2C34', '#80602F', '#2E2A3A', '#6B3A2A']; // todas com contraste AA para o título
export function spineColor(id) { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return SPINES[h % SPINES.length]; }
export function spineSize(id) { let h = 7; for (const c of String(id)) h = (h * 17 + c.charCodeAt(0)) >>> 0; return { h: 92 + (h % 26), w: 44 + ((h >>> 5) % 10) }; } // largura mínima de 44 px para o toque

export const GENRES = ['romance', 'romantasia', 'fantasia', 'why choose'];
export const TROPES = ['shifters', 'fated mates', 'enemies to lovers', 'morally grey', 'found family', 'slow burn', 'forced proximity', 'touch her and die', 'dark romance', 'vampiros', 'fae'];

/* ---------------- Fase 2 · review, séries, meta, filtros ---------------- */
export const PACES = [['lento', 'Lento'], ['medio', 'Médio'], ['rapido', 'Rápido']];
export const ENDINGS = [['hea', 'HEA', 'felizes para sempre'], ['hfn', 'HFN', 'felizes por agora'], ['cliff', 'Cliffhanger', 'termina no suspense'], ['aberto', 'Aberto', 'fica em aberto'], ['triste', 'Triste', 'final triste']];
export const paceLabel = k => (PACES.find(p => p[0] === k) || [])[1] || '';
export const endingLabel = k => (ENDINGS.find(p => p[0] === k) || [])[1] || '';

// Nota com meia estrela: "4,5".
export const ratingTxt = r => String(r).replace('.', ',');

// Toque na estrela i: marca i; tocar de novo na mesma deixa meia (i - 0,5); de novo volta a i.
export function tapStar(current, i) {
  if (current === i) return i - 0.5;
  return i;
}

// Meta do ano. finished: datas (ms) em que livros foram terminados.
export function goalInfo(year, target, finished, now = new Date()) {
  const y = now.getFullYear();
  const done = finished.filter(t => t && new Date(t).getFullYear() === year).length;
  if (y < year) return { state: 'antes', done: 0, target, diff: 0, text: 'começa em 1º de janeiro' };
  if (done >= target) return { state: 'batida', done, target, diff: done - target, text: 'meta batida!' };
  if (y > year) return { state: 'encerrada', done, target, diff: done - target, text: `faltaram ${target - done}` };
  const start = new Date(year, 0, 1).getTime(), end = new Date(year + 1, 0, 1).getTime();
  const expected = Math.floor(target * (now.getTime() - start) / (end - start));
  const diff = done - expected;
  const text = diff === 0 ? 'no ritmo' : diff > 0 ? `${diff} à frente do ritmo` : `${-diff} atrás do ritmo`;
  return { state: diff >= 0 ? 'ritmo' : 'atras', done, target, diff, text };
}

// Número do livro na série ("2", "2.5") → número ou null.
export const seriesNum = n => { const v = parseFloat(String(n ?? '').replace(',', '.')); return Number.isFinite(v) ? v : null; };

// Próximo da série: o livro de número inteiro seguinte. books: todos os livros.
export function nextInSeries(book, books, total = null) {
  const cur = seriesNum(book.seriesNumber);
  if (!book.seriesId || cur === null) return null;
  const num = Math.floor(cur) + 1;
  if (total && num > total) return { num, last: true, book: null };
  const found = books.find(b => b.id !== book.id && b.seriesId === book.seriesId && seriesNum(b.seriesNumber) === num) || null;
  return { num, last: false, book: found };
}

// Vagas da série: 1..total (ou até o maior número que você tem); vaga sem livro = lacuna.
export function seriesSlots(seriesId, books, total = null) {
  const mine = books.filter(b => b.seriesId === seriesId);
  const nums = mine.map(b => seriesNum(b.seriesNumber)).filter(n => n !== null);
  const max = Math.max(total || 0, ...nums.map(Math.ceil), 0);
  const slots = [];
  for (let i = 1; i <= max; i++) slots.push({ num: i, books: mine.filter(b => seriesNum(b.seriesNumber) === i) });
  // números quebrados (ex.: 2.5) e livros sem número entram no fim
  const extra = mine.filter(b => { const n = seriesNum(b.seriesNumber); return n === null || !Number.isInteger(n) || n > max; });
  return { slots, extra };
}

// Filtros da estante. f = { pace, spiceMin, tropes: [] }. Ritmo e spice vêm da review.
export function matchFilter(book, review, f) {
  if (!f) return true;
  if (f.pace && review?.pace !== f.pace) return false;
  if (f.spiceMin != null && !(review && review.spice != null && review.spice >= f.spiceMin)) return false;
  if (f.tropes?.length) {
    const has = new Set([...(book.tropes || []), ...(review?.tropes || [])]);
    if (!f.tropes.every(t => has.has(t))) return false;
  }
  return true;
}
export const filterActive = f => !!f && (!!f.pace || f.spiceMin != null || (f.tropes?.length > 0));
