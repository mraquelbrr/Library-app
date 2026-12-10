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
