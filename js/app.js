// Quel's Book Nook · Fase 1 · Base do dia a dia
import * as db from './db.js';
import { GOOGLE_BOOKS_KEY, AMAZON_STORE } from './config.js';
import { nightOf, addDays, streakInfo, greeting, backupDue, daysSince, esc, spineColor, spineSize, GENRES, TROPES, ymd, PACES, ENDINGS, paceLabel, endingLabel, ratingTxt, tapStar, goalInfo, nextInSeries, seriesSlots, matchFilter, filterActive } from './logic.js';

const VERSION = '0.2.0';
const NAME = 'Quel';
const GOAL_YEAR = 2027;

/* ---------------- estado ---------------- */
const S = {
  tab: 'hoje', shelfList: 'lendo',
  books: new Map(), readings: new Map(), series: new Map(), reviews: new Map(), logs: [], goals: new Map(), filter: null,
  set: {}, backupSnoozed: false, lastNewMoon: -1
};

async function load() {
  const [books, readings, series, logs, goals, settings, reviews] = await Promise.all(['books', 'readings', 'series', 'logs', 'goals', 'settings', 'reviews'].map(db.all));
  S.reviews = new Map(reviews.map(r => [r.bookId, r]));
  S.books = new Map(books.map(b => [b.id, b]));
  S.readings = new Map(readings.map(r => [r.bookId, r]));
  S.series = new Map(series.map(s => [s.id, s]));
  S.logs = logs;
  S.goals = new Map(goals.map(g => [g.year, g]));
  S.set = Object.fromEntries(settings.map(s => [s.key, s.value]));
  applyIcon(S.set.icon);
}

const today = () => nightOf(new Date());
function streak() {
  return streakInfo(S.logs.map(l => l.night), today(), S.set.initialStreak || null, S.set.record || 0);
}
const byList = list => [...S.readings.values()].filter(r => r.list === list && S.books.has(r.bookId));
const reading = () => byList('lendo').sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
const seriesOf = b => b.seriesId ? S.series.get(b.seriesId) : null;

/* ---------------- ícones ---------------- */
const IC = {
  hoje: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  estante: '<path d="M4 4h4v16H4zM10 6h4v14h-4zM15.5 6.2l3.4-.9 3.6 13.9-3.4.9z"/>',
  autoras: '<circle cx="12" cy="12" r="10" stroke-dasharray="3 2"/><circle cx="12" cy="10" r="3"/><path d="M7 17.5c1.2-2 3-3 5-3s3.8 1 5 3"/>',
  descobrir: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
  eu: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
  flame: '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 2 1.3 3 2.5 3-.5-3 0-5.5 0-8z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20h4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  save: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  chev: '<path d="M9 6l6 6-6 6"/>'
};
const ic = (n, s = 22, c = 'currentColor', fill = 'none') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;

// Logo A: vela sobre livro.
const mark = (c1 = '#F3E6CF', c2 = '#E8A23B') => `<path d="M8 46c8-4 16-4 24 0 8-4 16-4 24 0v7c-8-4-16-4-24 0-8-4-16-4-24 0z" fill="${c1}"/><rect x="27" y="22" width="10" height="22" rx="2.5" fill="${c1}"/><circle cx="32" cy="14" r="10" fill="${c2}" opacity=".22"/><path d="M32 4c2 5 6 7 6 11a6 6 0 0 1-12 0c0-4 4-6 6-11z" fill="${c2}"/><circle cx="12" cy="14" r="1.6" fill="${c2}"/><circle cx="52" cy="22" r="1.2" fill="${c2}"/>`;
// Selo de cera com a vela gravada.
function seal(size = 120) {
  const pts = []; for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2, r = 44 + 2.6 * Math.sin(a * 7 + .6) + 1.6 * Math.sin(a * 3 + 2); pts.push((55 + r * Math.cos(a)).toFixed(1) + ',' + (55 + r * Math.sin(a)).toFixed(1)); }
  return `<svg width="${size}" height="${size}" viewBox="0 0 110 110" aria-hidden="true"><polygon points="${pts.join(' ')}" fill="#E8A23B"/><circle cx="55" cy="55" r="33" fill="#000" opacity=".1"/><circle cx="55" cy="55" r="33" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.2"/><path d="M30 40a30 30 0 0 1 22-16" stroke="#fff" stroke-opacity=".45" stroke-width="3" fill="none" stroke-linecap="round"/><g transform="translate(34,34) scale(.66)">${mark('#17110D', '#17110D')}</g></svg>`;
}
// Estampa A · Chama e Constelação
function pattern(h = 110, id = 'p') {
  return `<svg viewBox="0 0 600 ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="${id}" width="72" height="72" patternUnits="userSpaceOnUse"><path d="M20 8c1 3 4 4.5 4 7.5a4 4 0 0 1-8 0c0-2 1.5-3.5 4-7.5z" fill="#E8A23B"/><rect x="17" y="17" width="6" height="11" rx="1.5" fill="#F1E5CC" opacity=".9"/><circle cx="20" cy="13" r="7" fill="#E8A23B" opacity=".15"/><path d="M62 44l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="#C9A05A"/><circle cx="44" cy="20" r="1.2" fill="#F3E6CF" opacity=".7"/><circle cx="8" cy="54" r="1" fill="#F3E6CF" opacity=".6"/><circle cx="34" cy="50" r="1" fill="#C9A05A"/></pattern></defs><rect width="600" height="${h}" fill="#17110D"/><rect width="600" height="${h}" fill="url(#${id})"/></svg>`;
}

// Lua: fração iluminada de 0 a 1.
let moonN = 0;
function moon(frac, isNew = false) {
  const id = 'm' + (moonN++);
  const off = frac * 2 * 13; // sombra se afasta conforme a lua enche
  return `<svg viewBox="0 0 30 30" class="${isNew ? 'new' : ''}" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="15" cy="15" r="13"/></clipPath></defs><circle cx="15" cy="15" r="13" fill="${frac > 0 ? '#E8A23B' : '#3D2F23'}"/>${frac > 0 && frac < 1 ? `<circle cx="${15 - off}" cy="15" r="13" fill="#3D2F23" clip-path="url(#${id})"/>` : ''}</svg>`;
}
function moons(st, animate = false) {
  let s = '';
  for (let i = 0; i < 7; i++) s += moon(i < st.phase ? (i + 1) / 7 : 0, animate && i === st.phase - 1);
  return `<div class="moons" role="img" aria-label="${st.phase} de 7 fases da lua">${s}</div>`;
}

function cover(b, w = 56, h = 84) {
  const src = b.customCover || b.coverUrl || (b.coverId ? `https://covers.openlibrary.org/b/id/${encodeURIComponent(b.coverId)}-M.jpg` : '');
  const img = src ? `<img src="${esc(src)}" alt="" loading="lazy" class="cv">` : '';
  return `<div class="cover" style="width:${w}px;height:${h}px;--c:${spineColor(b.id)}"><span class="ct">${esc(b.title)}</span>${img}</div>`;
}
// Capa (Google Books ou Open Library) que não carrega (sem internet, sem capa): fica a capa desenhada.
document.addEventListener('error', e => { if (e.target.classList?.contains('cv')) e.target.remove(); }, true);

const authorsTxt = b => (b.authors || []).join(', ') || 'Autora desconhecida';
function seriesTxt(b) { const s = seriesOf(b); return s ? `${esc(s.name)}${b.seriesNumber ? ' · nº ' + esc(b.seriesNumber) : ''}` : ''; }
function whenTxt(t) {
  if (!t) return '';
  const d = daysSince(new Date(nightOf(new Date(t)) + 'T12:00').getTime(), new Date(today() + 'T12:00').getTime());
  return d <= 0 ? 'registrado hoje' : d === 1 ? 'registrado ontem' : `registrado há ${d} dias`;
}

/* ---------------- aviso, toast e diálogos ---------------- */
let toastT;
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800); }

function dialog({ title, text, ok = 'Confirmar', cancel = 'Cancelar', danger = false }) {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'dialog'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = `<div class="box"><h3>${esc(title)}</h3><p>${esc(text)}</p><div class="row">${cancel ? `<button class="btn quiet" data-r="0">${esc(cancel)}</button>` : ''}<button class="btn ${danger ? 'danger' : 'primary'}" data-r="1">${esc(ok)}</button></div></div>`;
    d.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { d.remove(); res(b.dataset.r === '1'); } });
    document.body.appendChild(d); d.querySelector('[data-r="1"]').focus();
  });
}

/* ---------------- painéis (sheets) ---------------- */
function openSheet(html, mount, label = 'Painel') {
  closeSheet();
  const bd = document.createElement('div'); bd.className = 'backdrop';
  bd.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}"><div class="grab"></div>${html}</div>`;
  bd.addEventListener('click', e => { if (e.target === bd || e.target.closest('[data-close]')) closeSheet(); });
  document.getElementById('sheets').appendChild(bd);
  mount && mount(bd.querySelector('.sheet'));
  return bd.querySelector('.sheet');
}
function closeSheet() { document.getElementById('sheets').innerHTML = ''; }
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.querySelector('.dialog')) return; closeSheet(); } });
const sheetHead = t => `<div class="head"><h2>${t}</h2><button class="iconbtn" data-close aria-label="Fechar">${ic('close', 20)}</button></div>`;

/* ---------------- abas ---------------- */
const TABS = [['hoje', 'Hoje'], ['estante', 'Estante'], ['autoras', 'Autoras'], ['descobrir', 'Descobrir'], ['eu', 'Eu']];
function renderTabs() {
  document.getElementById('tabbar').innerHTML = TABS.map(([k, l]) => `<button data-tab="${k}" ${S.tab === k ? 'aria-current="page"' : ''}>${ic(k, 22)}<span>${l}</span></button>`).join('');
}
document.getElementById('tabbar').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { S.tab = b.dataset.tab; render(); window.scrollTo(0, 0); } });

function render(opts = {}) {
  const app = document.getElementById('app');
  if (!S.set.onboarded) { document.body.classList.add('onb'); app.innerHTML = viewOnboarding(); return; }
  document.body.classList.remove('onb');
  renderTabs();
  app.innerHTML = ({ hoje: viewHoje, estante: viewEstante, autoras: viewAutoras, descobrir: viewDescobrir, eu: viewEu })[S.tab](opts);
}

/* ---------------- primeiro uso ---------------- */
function viewOnboarding() {
  return `<div class="onb-wrap">
    <div>${seal(128)}</div>
    <h1>Quel's Book Nook</h1>
    <p class="it" style="font-size:22px;color:var(--act);margin:0">Mais um capítulo?</p>
    <p class="mu" style="margin:0">Seu cantinho de leitura noturno. Tudo fica guardado só neste iPhone, sem login.</p>
    <form id="onbForm" class="card" style="padding:18px">
      <label class="field"><span>Meta de livros em ${GOAL_YEAR}</span><input class="inp" name="goal" type="number" inputmode="numeric" min="1" max="999" value="20" required></label>
      <label class="field"><span>Já tem uma sequência de noites lendo?</span><input class="inp" name="streak" type="number" inputmode="numeric" min="0" max="3650" value="0"><small class="mu xs">Deixe 0 para começar do zero.</small></label>
      <button class="btn primary block big" type="submit">${ic('flame', 20)} Acender a primeira vela</button>
    </form>
    <label class="btn quiet block" style="cursor:pointer">${ic('upload', 20)} Tenho um backup: restaurar<input type="file" id="restoreFile" accept="application/json,.json" class="sr"></label>
  </div>`;
}

/* ---------------- Hoje ---------------- */
function viewHoje(opts) {
  const now = new Date();
  const dateRaw = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const dateTxt = dateRaw.charAt(0).toUpperCase() + dateRaw.slice(1);
  const st = streak();
  const lendo = reading();
  const due = !S.backupSnoozed && backupDue(S.set.lastBackup, S.set.firstUse, S.books.size > 0);

  let stTitle = st.current === 0 ? 'Lua nova' : st.current === 1 ? '1 noite' : `${st.current} noites seguidas`;
  let stSub;
  if (st.current === 0) stSub = 'Registre a leitura de hoje para a primeira lua aparecer.';
  else if (!st.loggedToday) stSub = 'Registre hoje para a lua continuar crescendo.';
  else if (st.phase === 7) stSub = `Lua cheia! ${st.fullMoons > 1 ? st.fullMoons + ' luas cheias até agora.' : 'A primeira de muitas.'}`;
  else stSub = `${st.toFull === 1 ? 'Falta 1 noite' : `Faltam ${st.toFull} noites`} para a lua cheia.`;

  let bookHtml;
  if (lendo.length) {
    const r = lendo[0], b = S.books.get(r.bookId);
    bookHtml = `<button class="card book" data-act="ficha" data-id="${esc(b.id)}">${cover(b)}<div style="flex:1">
      <div class="label">Lendo agora</div><div class="t">${esc(b.title)}</div>
      <div class="sm mu">${esc(authorsTxt(b))}${seriesTxt(b) ? ' · ' + seriesTxt(b) : ''}</div>
      <div class="bar" style="margin:10px 0 6px"><i style="width:${r.percent || 0}%"></i></div>
      <div class="sm"><b>${r.percent || 0}%</b> <span class="mu">${r.lastLogAt ? '· ' + whenTxt(r.lastLogAt) : '· ainda sem registro'}</span></div></div></button>
      ${lendo.length > 1 ? `<div class="sm mu" style="padding:0 4px">Também lendo: ${lendo.slice(1).map(x => `<button class="chip sm" data-act="ficha" data-id="${esc(x.bookId)}">${esc(S.books.get(x.bookId).title)}</button>`).join(' ')}</div>` : ''}`;
  } else {
    const q = byList('quero').length;
    bookHtml = `<div class="card empty"><h2>Nada em Lendo agora</h2><p>Escolha o livro que está no seu Kindle.</p>
      <div class="stack"><button class="btn primary block" data-act="busca" data-list="lendo">${ic('search', 20)} Escolher o que estou lendo</button>
      ${q ? `<button class="btn quiet block" data-act="goshelf" data-list="quero">Ver minha lista Quero ler (${q})</button>` : ''}</div></div>`;
  }

  const goalHtml = goalCard(now);

  return `<header class="top"><p class="date">${esc(dateTxt)}</p><h1>${greeting(now)}, ${NAME}</h1></header>
    ${due ? `<div class="alert" role="note">${ic('bell', 22, 'var(--act)')}<div><p><b>Faça uma cópia de segurança.</b> ${S.set.lastBackup ? `Faz ${daysSince(S.set.lastBackup)} dias desde a última.` : 'Você ainda não fez nenhuma.'} Seus dados ficam só neste iPhone.</p><div class="row"><button class="btn primary" data-act="backup">${ic('save', 18)} Fazer backup</button><button class="btn quiet" data-act="snooze">Depois</button></div></div></div>` : ''}
    ${moonWindow(st, stTitle, stSub, opts.newMoon)}
    ${bookHtml}
    ${goalHtml}
    <button class="btn quiet block" data-act="busca">${ic('search', 20)} Adicionar livro</button>
    <button class="fab" data-act="registrar" aria-label="Registrar leitura">${ic('plus', 30)}</button>`;
}

// Opção 2 · Janela de lua: a lua do céu é a sequência de noites.
function moonWindow(st, title, sub, isNew) {
  const stars = [[4, 6], [30, 5], [47, 8], [56, 18], [62, 6], [92, 10], [95, 60], [58, 52], [70, 72], [44, 64]]
    .map(([x, y], i) => `<i class="st" style="left:${x}%;top:${y}%;opacity:${i % 2 ? .5 : .9}"></i>`).join('');
  const spines = [...S.books.values()].slice(0, 5).map((b, i) => `<i style="background:${spineColor(b.id)};height:${22 + (i * 7) % 16}px"></i>`).join('')
    || ['#5A2E1E', '#33402F', '#7A4A26', '#4A2C34'].map((c, i) => `<i style="background:${c};height:${24 + (i * 7) % 14}px"></i>`).join('');
  const big = moon(st.phase / 7, isNew).replace('<svg ', '<svg class="bigmoon' + (isNew ? ' new' : '') + '" ').replace(' class="new"', '').replace(' class=""', '');
  return `<button class="streak win" data-act="streakinfo" aria-label="Sequência: ${esc(title)}. ${esc(sub)}">
    <span class="sky" aria-hidden="true">${stars}<span class="glow"></span>${big}<span class="mullion"></span><span class="sill"></span><span class="wcandle"></span><span class="wbooks">${spines}</span></span>
    <span class="wtxt"><h2>${title}</h2><span class="wsub">${sub}</span><span class="rec">recorde ${st.record}</span></span>
  </button>`;
}

/* ---------------- Meta anual (F07) ---------------- */
function goalData(now = new Date()) {
  const year = Math.max(GOAL_YEAR, now.getFullYear());
  const target = S.goals.get(year)?.target || S.goals.get(GOAL_YEAR)?.target || 20;
  const finished = byList('lido').map(r => r.finishedAt);
  return { year, ...goalInfo(year, target, finished, now) };
}
function goalRing(g, size = 64) {
  const c = 2 * Math.PI * 26, frac = Math.min(1, g.done / g.target);
  const col = g.state === 'batida' ? '#E8C25A' : '#9DBB86';
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="#3D2F23" stroke-width="7"/>${frac > 0 ? `<circle cx="32" cy="32" r="26" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(frac * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/>` : ''}${g.state === 'batida' ? '<path d="M32 20c1.4 3 4 4.3 4 7a4 4 0 0 1-8 0c0-2.3 2.6-3.8 4-7z" fill="#E8C25A"/><rect x="29" y="33" width="6" height="12" rx="1.5" fill="#F1E5CC"/>' : ''}</svg>`;
}
function goalCard(now = new Date()) {
  const g = goalData(now);
  return `<div class="card goal goalring" role="group" aria-label="Meta ${g.year}: ${g.done} de ${g.target} livros, ${g.text}">${goalRing(g)}<div style="flex:1"><div class="label">Meta ${g.year}</div><div class="gnum"><b>${g.done}</b> de ${g.target} livros</div><div class="sm ${g.state === 'atras' ? 'hi' : 'ok'}">${g.text}</div></div></div>`;
}

/* ---------------- Estante ---------------- */
const LISTS = [['lendo', 'Lendo'], ['quero', 'Quero ler'], ['lido', 'Lidos']];
function shelfSky() {
  return `<svg class="sky" viewBox="0 0 360 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[[22, 18], [60, 40], [96, 14], [140, 30], [178, 12], [214, 44], [250, 22], [300, 52], [330, 16], [120, 60], [40, 66], [280, 70]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1 : 1.6}" fill="#F3E6CF" opacity="${i % 2 ? .5 : .85}"/>`).join('')}<path d="M60 40L96 14L140 30L178 12" stroke="#C9A05A" stroke-width=".6" fill="none" opacity=".6"/><path d="M318 26a14 14 0 1 0 10 22A11 11 0 1 1 318 26z" fill="#C9A05A"/></svg>`;
}
const candle = () => `<svg class="deco" width="22" height="46" viewBox="0 0 22 46" aria-hidden="true"><circle cx="11" cy="14" r="11" fill="#E8A23B" opacity=".16"/><path d="M11 4c1.4 3 4 4.3 4 7a4 4 0 0 1-8 0c0-2.3 2.6-3.8 4-7z" fill="#E8A23B"/><rect x="6" y="18" width="10" height="28" rx="2" fill="#F1E5CC"/></svg>`;
function sortList(list, arr) {
  const k = list === 'lendo' ? 'updatedAt' : list === 'lido' ? 'finishedAt' : 'addedAt';
  return arr.sort((a, b) => (b[k] || 0) - (a[k] || 0));
}
function viewEstante() {
  const counts = Object.fromEntries(LISTS.map(([k]) => [k, byList(k).length]));
  const all = sortList(S.shelfList, byList(S.shelfList)).map(r => S.books.get(r.bookId));
  const items = all.filter(b => matchFilter(b, S.reviews.get(b.id), S.filter));
  const fOn = filterActive(S.filter);
  const perRow = Math.max(4, Math.floor((Math.min(window.innerWidth, 560) - 90) / 52));
  let shelf;
  if (!items.length && fOn && all.length) {
    shelf = `<div class="card empty"><h2>Nenhum livro com esses filtros</h2><p>Ritmo e spice vêm das reviews: só aparecem livros que você já avaliou.</p><button class="btn quiet" data-act="clearfilter">Limpar filtros</button></div>`;
  } else if (!items.length) {
    const msg = { lendo: ['Nada em Lendo agora', 'Escolha o livro que está no seu Kindle.'], quero: ['Sua lista Quero ler está vazia', 'Guarde aqui os livros que você quer ler depois.'], lido: ['Nenhum livro lido ainda', 'Os livros que você terminar aparecem aqui.'] }[S.shelfList];
    shelf = `<div class="shelf">${shelfSky()}<div class="srow" style="justify-content:center">${candle().replace('#E8A23B" opacity=".16"', '#E8A23B" opacity="0"').replace('fill="#E8A23B"/><rect', 'fill="#3D2F23"/><rect')}</div><div class="board"></div>
      <div class="empty"><h2>${msg[0]}</h2><p>${msg[1]}</p><button class="btn primary" data-act="busca" data-list="${S.shelfList}">${ic('search', 20)} Buscar livro</button></div></div>`;
  } else {
    let rows = '';
    for (let i = 0; i < items.length; i += perRow) {
      const chunk = items.slice(i, i + perRow);
      const sp = chunk.map((b, j) => { const z = spineSize(b.id); return `<button class="spine${(i + j) % 9 === 4 && j === chunk.length - 1 ? ' tilt' : ''}" style="--c:${spineColor(b.id)};--h:${z.h}px;--w:${z.w}px" data-act="ficha" data-id="${esc(b.id)}" aria-label="${esc(b.title)}, ${esc(authorsTxt(b))}"><span>${esc(b.title)}</span></button>`; }).join('');
      rows += `<div class="srow">${sp}${(i / perRow) % 2 === 0 && chunk.length < perRow ? candle() : ''}</div><div class="board"></div>`;
    }
    shelf = `<div class="shelf">${shelfSky()}${rows}</div>
      <div class="list" aria-label="Livros em ${LISTS.find(l => l[0] === S.shelfList)[1]}">${items.map(b => { const r = S.readings.get(b.id); return `<button data-act="ficha" data-id="${esc(b.id)}">${cover(b, 40, 60)}<div style="flex:1"><div class="lt">${esc(b.title)}</div><div class="xs mu">${esc(authorsTxt(b))}${seriesTxt(b) ? ' · ' + seriesTxt(b) : ''}</div></div>${S.shelfList === 'lendo' ? `<b class="sm">${r.percent || 0}%</b>` : ''}</button>`; }).join('')}</div>`;
  }
  return `<header class="row between"><h1>Minha estante</h1><button class="iconbtn" data-act="busca" aria-label="Adicionar livro">${ic('plus', 22)}</button></header>
    <div class="row" style="gap:8px;align-items:flex-start"><div class="chips" role="group" aria-label="Listas" style="flex:1">${LISTS.map(([k, l]) => `<button class="chip" data-act="list" data-list="${k}" aria-pressed="${S.shelfList === k}">${l} · ${counts[k]}</button>`).join('')}</div><button class="iconbtn filt${fOn ? ' on' : ''}" data-act="filtros" aria-label="Filtrar por ritmo, spice e tropes">${ic('filter', 22)}</button></div>
    ${fOn ? `<div class="chips static fbar" aria-label="Filtros ativos">${filterChips()}<button class="chip sm" data-act="clearfilter">Limpar</button></div><p class="xs mu" style="margin:-4px 0 0">${items.length} de ${all.length} ${all.length === 1 ? 'livro' : 'livros'}</p>` : ''}
    ${shelf}`;
}
function filterChips() {
  const f = S.filter || {}, out = [];
  if (f.pace) out.push(`Ritmo ${paceLabel(f.pace).toLowerCase()}`);
  if (f.spiceMin != null) out.push(f.spiceMin === 0 ? 'Sem spice' : `Spice ${f.spiceMin}+`);
  (f.tropes || []).forEach(t => out.push(t));
  return out.map(t => `<span class="chip sm on">${esc(t)}</span>`).join('');
}
function allTropes() {
  const t = new Set([...TROPES, ...(S.set.customTropes || [])]);
  S.books.forEach(b => (b.tropes || []).forEach(x => t.add(x)));
  S.reviews.forEach(r => (r.tropes || []).forEach(x => t.add(x)));
  return [...t];
}
function openFiltros() {
  const f = S.filter || {};
  openSheet(`${sheetHead('Filtrar estante')}
    <div class="field"><span>Ritmo</span><div class="chips">${PACES.map(([k, l]) => `<button type="button" class="chip" data-fpace="${k}" aria-pressed="${f.pace === k}">${l}</button>`).join('')}</div></div>
    <div class="field"><span>Spice</span><div class="chips">${[0, 1, 2, 3, 4, 5].map(n => `<button type="button" class="chip sm" data-fspice="${n}" aria-pressed="${f.spiceMin === n}">${n === 0 ? 'Qualquer' : n === 5 ? `${ic('flame', 16)} 5` : `${ic('flame', 16)} ${n}+`}</button>`).join('')}</div></div>
    <div class="field"><span>Tropes e temas (o livro precisa ter todas as marcadas)</span><div class="chips">${allTropes().map(t => `<button type="button" class="chip sm" data-multi="ftropes" data-v="${esc(t)}" aria-pressed="${(f.tropes || []).includes(t)}">${esc(t)}</button>`).join('')}</div></div>
    <div class="row"><button class="btn quiet" style="flex:1" data-act="clearfilter">Limpar</button><button class="btn primary" style="flex:2" data-act="applyfilter">Mostrar livros</button></div>`, sh => { sh.dataset.fpace = f.pace || ''; sh.dataset.fspice = f.spiceMin != null && f.spiceMin > 0 ? f.spiceMin : ''; }, 'Filtrar estante');
}
function applyFilter(sh) {
  const tropes = [...sh.querySelectorAll('[data-multi="ftropes"][aria-pressed="true"]')].map(b => b.dataset.v);
  const f = { pace: sh.dataset.fpace || null, spiceMin: sh.dataset.fspice ? Number(sh.dataset.fspice) : null, tropes };
  S.filter = filterActive(f) ? f : null; closeSheet(); render();
}

/* ---------------- abas "em breve" ---------------- */
const soon = (title, phase, text) => `<header><h1>${title}</h1></header><div class="soon">${pattern(110, 'ps' + phase)}<div class="in"><span class="seal">EM BREVE · FASE ${phase}</span><h2 style="margin:10px 0 6px">${title}</h2><p class="mu" style="margin:0">${text}</p></div></div>`;
const viewAutoras = () => soon('Minhas autoras', 3, 'Círculos no estilo stories com os livros novos das autoras que você escolher, um botão para o Instagram de cada uma e contagem regressiva para os lançamentos.');
const viewDescobrir = () => soon('Descobrir', 4, 'Indicações a partir das suas reviews (tropes, spice e autoras dos livros que você amou), cada uma explicando o porquê, e o botão Não curti.');

/* ---------------- Eu (backup e ajustes) ---------------- */
function viewEu() {
  const lb = S.set.lastBackup;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return `<header><h1>Eu</h1></header>
    <section class="card stack" aria-labelledby="bk"><h2 id="bk">Backup e restaurar</h2>
      <p class="mu sm" style="margin:0">Seus dados ficam só neste iPhone. Faça um backup e guarde o arquivo no app Arquivos (ou no iCloud Drive). Se trocar de iPhone ou apagar o app, é com ele que você recupera tudo.</p>
      <p style="margin:0">Último backup: <b>${lb ? `${new Date(lb).toLocaleDateString('pt-BR')} (${daysSince(lb) === 0 ? 'hoje' : 'há ' + daysSince(lb) + ' dias'})` : 'nunca'}</b></p>
      <button class="btn primary block" data-act="backup">${ic('save', 20)} Fazer backup</button>
      <label class="btn ghost block" style="cursor:pointer">${ic('upload', 20)} Restaurar de um arquivo<input type="file" id="restoreFile" accept="application/json,.json" class="sr"></label>
    </section>
    ${standalone ? `<section class="card stack"><h2>Ícone do app</h2>${iconPicker()}<p class="xs mu" style="margin:0">O iPhone grava o ícone na hora da instalação. Para trocar: <b>faça um backup antes</b> (apagar o app da Tela de Início apaga os dados dele), escolha o ícone no Safari, adicione de novo e use Restaurar.</p></section>` : `<section class="card stack"><h2>Instalar no iPhone</h2><p class="sm" style="margin:0"><b>1. Escolha o ícone</b></p>${iconPicker()}<ol class="sm" start="2" style="margin:0;padding-left:20px"><li>Toque em <b>Compartilhar</b> (o quadrado com a seta) no <b>Safari</b>.</li><li>Escolha <b>Adicionar à Tela de Início</b>.</li><li>Abra sempre pelo ícone: assim ele funciona sem internet e seus dados ficam mais protegidos.</li></ol></section>`}
    ${goalCard()}
    <form class="card stack" id="goalForm"><label class="field" style="margin:0"><span>Quantos livros em ${goalData().year}?</span><div class="search"><input class="inp" name="target" type="number" inputmode="numeric" min="1" max="999" value="${goalData().target}"><button class="btn ghost" type="submit">Salvar meta</button></div></label></form>
    <div class="soon">${pattern(90, 'pw')}<div class="in"><span class="seal">EM BREVE · FASE 5</span><h2 style="margin:10px 0 6px">Wrapped</h2><p class="mu" style="margin:0">Todo dia 1º, o seu mês em livros; em janeiro de 2028, o seu 2027 inteiro. Só aqui no app.</p></div></div>
    <section class="card stack"><h2>Cuidado</h2><p class="mu sm" style="margin:0">Apaga todos os livros, registros e a sequência deste iPhone. Faça um backup antes.</p><button class="btn danger block" data-act="wipe">Apagar todos os dados</button></section>
    <p class="xs mu" style="text-align:center">Quel's Book Nook · versão ${VERSION} · Fase 2</p>`;
}

/* ---------------- painel: buscar livro ---------------- */
function openBusca(list = null, q = '') {
  const sh = openSheet(`${sheetHead('Adicionar livro')}
    <form class="search" id="sForm" role="search"><label class="sr" for="q">Título ou autora</label><input class="inp" id="q" type="search" placeholder="Título e autora" enterkeyhint="search" autocomplete="off" autocapitalize="none"><button class="btn primary" type="submit" aria-label="Buscar">${ic('search', 20)}</button></form>
    <div id="sRes" style="margin:10px 0"></div>
    <button class="btn quiet block" data-act="manual">Não achei: adicionar à mão</button>`, null, 'Adicionar livro');
  sh.dataset.list = list || '';
  if (q) { sh.querySelector('#q').value = q; doSearch(q, sh.querySelector('#sRes')); } else sh.querySelector('#q').focus();
}
let searchCtl;
/* Busca em duas fontes ao mesmo tempo: Google Books (se houver chave) e Open Library.
   Os resultados são juntados; quando o mesmo livro aparece nas duas, fica um só, com a melhor capa. */
const normTxt = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const bookKey = d => normTxt(d.title).replace(/^(the|a|an) /, '') + '|' + normTxt((d.author_name || [])[0]).split(' ').pop();

async function searchOpenLibrary(q, signal) {
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=15&fields=key,title,author_name,first_publish_year,cover_i,number_of_pages_median`;
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error('openlibrary ' + r.status);
  const data = await r.json();
  return (data.docs || []).filter(d => d.title).map(d => ({ ...d, olKey: d.key }));
}

export function gbToDoc(it) {
  const v = it.volumeInfo || {};
  const img = v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || '';
  const coverUrl = img ? img.replace(/^http:/, 'https:').replace('&edge=curl', '') : null;
  const title = v.subtitle && v.subtitle.length < 40 ? `${v.title}: ${v.subtitle}` : v.title;
  return { key: 'gb:' + it.id, gbId: it.id, title, author_name: v.authors || [], first_publish_year: v.publishedDate ? Number(String(v.publishedDate).slice(0, 4)) || null : null, number_of_pages_median: v.pageCount || null, coverUrl };
}

async function searchGoogle(q, signal) {
  if (!GOOGLE_BOOKS_KEY) return [];
  // Duas perguntas ao mesmo tempo: a busca normal e uma só no título exato.
  // A ordem do Google muda de uma busca para outra; assim, o título que a Quel digitou sempre entra na lista.
  const ask = async (query, n) => {
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=${n}&printType=books&orderBy=relevance&country=BR&key=${encodeURIComponent(GOOGLE_BOOKS_KEY)}&fields=items(id,volumeInfo(title,subtitle,authors,publishedDate,pageCount,imageLinks,language))`;
    const r = await fetch(url, { signal });
    if (!r.ok) throw new Error('google ' + r.status);
    return (await r.json()).items || [];
  };
  const plain = q.trim().replace(/"/g, '');
  const [a, b] = await Promise.allSettled([ask(plain, 20), plain.split(/\s+/).length <= 8 ? ask(`intitle:"${plain}"`, 10) : Promise.resolve([])]);
  if (a.status === 'rejected' && b.status === 'rejected') throw a.reason;
  const seen = new Set();
  return [...(a.value || []), ...(b.value || [])].filter(it => it.volumeInfo?.title && !seen.has(it.id) && seen.add(it.id)).map(gbToDoc);
}

// Apple Books: grátis e sem chave. Tem ótimas capas, mas não tem os e-books exclusivos do KU.
export function appleToDoc(r) {
  const art = r.artworkUrl100 || r.artworkUrl60 || '';
  return { key: 'ap:' + r.trackId, apId: String(r.trackId), title: r.trackName, author_name: r.artistName ? r.artistName.split(/\s*&\s*|,\s*/).filter(Boolean) : [], first_publish_year: r.releaseDate ? Number(String(r.releaseDate).slice(0, 4)) || null : null, number_of_pages_median: null, coverUrl: art ? art.replace(/\/\d+x\d+bb\./, '/600x600bb.') : null };
}

async function searchApple(q, signal) {
  const url = `https://itunes.apple.com/search?media=ebook&entity=ebook&country=br&limit=15&term=${encodeURIComponent(q)}`;
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error('apple ' + r.status);
  const data = await r.json();
  return (data.results || []).filter(x => x.trackName).map(appleToDoc);
}

// Nome de autora em maiúsculas ("HANNAH. HAZE") vira "Hannah Haze".
export function tidyAuthor(n) {
  n = String(n || '').replace(/\s+/g, ' ').trim();
  if (n && n === n.toUpperCase() && /[A-Z]/.test(n)) n = n.toLowerCase().replace(/(\p{L}{2,})\.(?=\s)/gu, '$1').replace(/(^|[\s'.-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  return n;
}

// Reordena: primeiro o que bate com o que a Quel digitou (as fontes mudam a ordem de uma busca para outra).
export function rankResults(q, docs) {
  const art = t => t.replace(/^(the|a|an) /, '');
  const qn = art(normTxt(q)); const toks = qn.split(' ').filter(Boolean);
  const score = d => {
    const t = art(normTxt(d.title)), tw = new Set(t.split(' ')), aw = new Set(normTxt((d.author_name || []).join(' ')).split(' '));
    const inTitle = toks.filter(k => tw.has(k)), rest = toks.filter(k => !tw.has(k));
    let sc;
    if (t === qn) sc = 100;
    else if (t.startsWith(qn + ' ') || t.startsWith(qn + ':')) sc = 70;
    else if (!rest.length) sc = 50;                                  // todas as palavras no título
    else if (rest.every(k => aw.has(k))) sc = (qn.startsWith(t) ? 140 : 45 + 5 * (inTitle.length > 0)); // "título + autora"
    else sc = 20 * toks.filter(k => tw.has(k) || aw.has(k)).length / (toks.length || 1);
    if (normTxt(d.title) === normTxt(q)) sc += 5;                    // exatamente o que foi digitado (sem "The" a mais)
    if (d.coverUrl || d.cover_i) sc += 3;
    if (d.first_publish_year > 1900) sc += Math.min(d.first_publish_year - 1900, 200) / 100; // desempate: mais recente antes
    return sc;
  };
  return docs.map((d, i) => ({ d, i, s: score(d) })).sort((x, y) => y.s - x.s || x.i - y.i).map(x => x.d);
}

export function mergeResults(google, open, apple = []) {
  const out = [], idx = new Map();
  for (const d0 of [...google, ...apple, ...open]) {
    const d = { ...d0, author_name: (d0.author_name || []).map(tidyAuthor).filter(Boolean) };
    const k = bookKey(d);
    const ex = idx.get(k);
    if (!ex) { idx.set(k, d); out.push(d); continue; }
    // mesmo livro nas duas fontes: completa o que faltar
    if (d.apId && d.coverUrl) ex.coverUrl = d.coverUrl; // capa da Apple é a de maior resolução
    ex.coverUrl ||= d.coverUrl; ex.cover_i ||= d.cover_i; ex.olKey ||= d.olKey; ex.gbId ||= d.gbId; ex.apId ||= d.apId;
    ex.number_of_pages_median ||= d.number_of_pages_median;
    if (d.first_publish_year && (!ex.first_publish_year || d.first_publish_year < ex.first_publish_year)) ex.first_publish_year = d.first_publish_year;
  }
  return out;
}

async function doSearch(q, box) {
  q = q.trim(); if (!q) return;
  searchCtl?.abort(); searchCtl = new AbortController();
  const timer = setTimeout(() => searchCtl.abort(), 10000);
  box.innerHTML = '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
  try {
    if (!navigator.onLine) throw new Error('sem internet');
    // Cada fonte tem até 6 s; se uma travar, os resultados da outra aparecem do mesmo jeito.
    const limit = (fn) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), 6000); searchCtl.signal.addEventListener('abort', () => c.abort()); return fn(q, c.signal).finally(() => clearTimeout(t)); };
    const [g, a, o] = await Promise.allSettled([limit(searchGoogle), limit(searchApple), limit(searchOpenLibrary)]);
    if (searchCtl.signal.aborted && box.isConnected === false) return;
    const ok = (GOOGLE_BOOKS_KEY && g.status === 'fulfilled') || a.status === 'fulfilled' || o.status === 'fulfilled';
    if (!ok) throw new Error('nenhuma fonte respondeu');
    const fonte = (nome, r, on = true) => !on ? `${nome}: sem chave` : r.status === 'fulfilled' ? `${nome}: ${r.value.length}` : `${nome}: não respondeu${/\d{3}/.test(r.reason?.message) ? ' (' + r.reason.message.match(/\d{3}/)[0] + ')' : ''}`;
    box._fontes = `${fonte('Google Books', g, !!GOOGLE_BOOKS_KEY)} · ${fonte('Apple Books', a)} · ${fonte('Open Library', o)} · versão ${VERSION}`;
    showResults(q, rankResults(q, mergeResults(g.value || [], o.value || [], a.value || [])).slice(0, 20), box);
  } catch (e) {
    // Só na prévia: sem acesso às fontes, usa a amostra de livros reais guardada em js/demo-catalog.js
    if (typeof window.__nookDemo === 'function') { showResults(q, window.__nookDemo(q).map(d => ({ ...d, olKey: d.key })), box, true); return; }
    box.innerHTML = `<div class="msg">${!navigator.onLine ? 'Sem internet agora. A busca volta quando a conexão voltar; enquanto isso, dá para adicionar à mão.' : 'A busca não respondeu. Tente de novo ou use “adicionar à mão” logo abaixo: o título que você digitou já vai junto.'}</div>`;
  } finally { clearTimeout(timer); }
}

function showResults(q, docs, box, demo = false) {
    const note = demo ? '<div class="msg" style="margin-bottom:8px">Prévia: resultados de uma amostra de livros reais da Open Library guardada aqui. No app publicado, a busca usa a Open Library inteira.</div>' : '';
    const fontes = box._fontes ? `<p class="xs mu" style="margin:8px 2px 0">${esc(box._fontes)}</p>` : ''; box._fontes = '';
    if (!docs.length) { box.innerHTML = note + `<div class="msg">Nada encontrado para “${esc(q)}”. Tente título + autora (ex.: “Gild Raven Kennedy”) ou adicione à mão.</div>` + fontes; return; }
    const have = new Set([...S.books.values()].flatMap(b => [b.olKey, b.gbId, b.apId]).filter(Boolean));
    box._docs = docs;
    box.innerHTML = note + docs.map((d, i) => `<button class="result" data-act="pick" data-i="${i}">${cover({ id: d.key, title: d.title, coverId: d.cover_i, coverUrl: d.coverUrl }, 44, 66)}<div style="flex:1"><div class="rt">${esc(d.title)}</div><div class="xs mu">${esc((d.author_name || []).slice(0, 2).join(', ') || 'Autora desconhecida')}${d.first_publish_year ? ' · ' + d.first_publish_year : ''}</div>${(have.has(d.olKey) || have.has(d.gbId) || have.has(d.apId)) ? '<span class="seal ok" style="margin-top:4px">JÁ ESTÁ NA ESTANTE</span>' : ''}</div></button>`).join('') + fontes;
}

/* ---------------- painel: formulário do livro ---------------- */
/* Capa no formulário: a da busca ou uma foto escolhida pela Quel */
function coverBlock(pre, custom) {
  const names = [pre.gbId && 'Google Books', pre.apId && 'Apple Books', pre.olKey && 'Open Library'].filter(Boolean);
  const src = names.length ? 'de ' + names.join(' + ') : '';
  const hasSearch = !!(pre.coverId || pre.coverUrl);
  const txt = custom ? 'Capa: sua foto.' : hasSearch ? `Capa e dados ${src}. Dá para corrigir tudo abaixo.` : src ? `Dados ${src}, sem capa. Você pode pôr uma foto.` : 'Sem capa ainda. Você pode pôr uma foto.';
  return `<div class="row" style="margin-bottom:12px;align-items:flex-start;gap:14px">${cover({ id: pre.id || pre.olKey || pre.gbId || 'x', title: pre.title || 'Capa', coverId: pre.coverId, coverUrl: pre.coverUrl, customCover: custom }, 64, 96)}
    <div class="stack" style="flex:1;gap:6px"><span class="xs mu">${txt}</span>
      <label class="btn ghost" style="cursor:pointer">${ic('edit', 18)} ${custom ? 'Trocar foto' : 'Pôr foto da capa'}<input type="file" id="coverFile" accept="image/*" hidden></label>
      ${custom ? `<button type="button" class="btn quiet" data-act="coverclear">${hasSearch ? 'Voltar para a capa da busca' : 'Tirar a foto'}</button>` : ''}</div></div>`;
}

// Reduz a foto (até 480 px de altura, JPEG) para ocupar pouco espaço e caber no backup.
async function photoToCover(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = url; });
    const scale = Math.min(1, 480 / img.naturalHeight, 320 / img.naturalWidth);
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}

function refreshCoverBlock(sh) {
  const pre = sh._pre || {};
  const custom = sh._custom === undefined ? (pre.customCover || null) : sh._custom;
  const t = sh.querySelector('#bForm [name=title]')?.value.trim();
  sh.querySelector('#bCover').innerHTML = coverBlock({ ...pre, title: t || pre.title }, custom);
}

function openBookForm(pre = {}, mode = 'add') {
  const hasLendo = reading().length > 0;
  const list = pre.list || (hasLendo ? 'quero' : 'lendo');
  const ser = pre.seriesId ? S.series.get(pre.seriesId) : null;
  const tropes = [...new Set([...TROPES, ...(S.set.customTropes || []), ...(pre.tropes || [])])];
  const sel = (arr, v) => (arr || []).includes(v);
  openSheet(`${sheetHead(mode === 'add' ? 'Confirmar livro' : 'Editar livro')}
    <form id="bForm" data-mode="${mode}" data-id="${esc(pre.id || '')}">
      <div id="bCover">${coverBlock(pre, pre.customCover || null)}</div>
      <label class="field"><span>Título</span><input class="inp" name="title" required value="${esc(pre.title || '')}"></label>
      <label class="field"><span>Autora (se forem várias, separe por vírgula)</span><input class="inp" name="authors" value="${esc((pre.authors || []).join(', '))}"></label>
      ${mode === 'add' ? `<div class="field"><span>Lista</span><div class="chips" role="radiogroup" aria-label="Lista">${LISTS.map(([k, l]) => `<button type="button" class="chip" data-radio="list" data-v="${k}" role="radio" aria-checked="${k === list}" aria-pressed="${k === list}">${l}</button>`).join('')}</div></div>` : ''}
      <div class="grid2"><label class="field"><span>Série</span><input class="inp" name="series" list="seriesList" value="${esc(ser?.name || '')}" placeholder="Opcional"></label><label class="field"><span>Nº</span><input class="inp" name="seriesNumber" inputmode="decimal" value="${esc(pre.seriesNumber || '')}"></label></div>
      <datalist id="seriesList">${[...S.series.values()].map(s => `<option value="${esc(s.name)}">`).join('')}</datalist>
      <label class="field"><span>Páginas</span><input class="inp" name="pages" type="number" inputmode="numeric" min="1" value="${esc(pre.pages || '')}" placeholder="Opcional"></label>
      <div class="field"><span>Gêneros</span><div class="chips">${GENRES.map(g => `<button type="button" class="chip sm" data-multi="genres" data-v="${esc(g)}" aria-pressed="${sel(pre.genres, g)}">${esc(g)}</button>`).join('')}</div></div>
      <div class="field"><span>Tropes e temas</span><div class="chips" id="tropeChips">${tropes.map(t => `<button type="button" class="chip sm" data-multi="tropes" data-v="${esc(t)}" aria-pressed="${sel(pre.tropes, t)}">${esc(t)}</button>`).join('')}</div>
        <div class="search" style="margin-top:8px"><input class="inp" id="newTrope" placeholder="Criar trope (ex.: rejected mate)" autocapitalize="none"><button type="button" class="btn ghost" data-act="addtrope">Criar</button></div></div>
      <label class="toggle"><input type="checkbox" name="ku" ${pre.ku === false ? '' : 'checked'}> Está no Kindle Unlimited</label>
      <button class="btn primary block big" type="submit" style="margin-top:8px">${mode === 'add' ? 'Salvar na estante' : 'Salvar mudanças'}</button>
    </form>`, sh => { sh._pre = pre; sh.dataset.list = list; }, 'Livro');
}

async function saveBookForm(form) {
  const sh = form.closest('.sheet'); const pre = sh._pre || {};
  const f = new FormData(form);
  const title = f.get('title').trim(); if (!title) return;
  const picked = k => [...form.querySelectorAll(`[data-multi="${k}"][aria-pressed="true"]`)].map(b => b.dataset.v);
  const ops = [];
  let seriesId = null; const sname = (f.get('series') || '').trim();
  if (sname) {
    const ex = [...S.series.values()].find(s => s.name.toLowerCase() === sname.toLowerCase());
    if (ex) seriesId = ex.id; else { seriesId = db.uid(); ops.push({ store: 'series', value: { id: seriesId, name: sname, author: (f.get('authors') || '').split(',')[0].trim() || null, total: null } }); }
  }
  const mode = form.dataset.mode, now = Date.now();
  const id = mode === 'edit' ? form.dataset.id : db.uid();
  const old = S.books.get(id) || {};
  const book = { ...old, id, title, authors: (f.get('authors') || '').split(',').map(s => s.trim()).filter(Boolean), seriesId, seriesNumber: (f.get('seriesNumber') || '').trim() || null, pages: Number(f.get('pages')) || null, genres: picked('genres'), tropes: picked('tropes'), ku: !!f.get('ku'), olKey: pre.olKey || old.olKey || null, gbId: pre.gbId || old.gbId || null, apId: pre.apId || old.apId || null, coverId: pre.coverId || old.coverId || null, coverUrl: pre.coverUrl || old.coverUrl || null, customCover: sh._custom === undefined ? (old.customCover || pre.customCover || null) : sh._custom, addedAt: old.addedAt || now, updatedAt: now };
  ops.push({ store: 'books', value: book });
  if (mode === 'add') {
    const list = sh.dataset.list;
    ops.push({ store: 'readings', value: { bookId: id, list, percent: list === 'lido' ? 100 : 0, startedAt: list === 'quero' ? null : now, finishedAt: list === 'lido' ? now : null, addedAt: now, updatedAt: now, lastLogAt: null, hasReview: false } });
  }
  await db.batch(ops); await load(); closeSheet();
  toast(mode === 'add' ? `“${title}” está na estante.` : 'Livro atualizado.');
  render();
}

/* ---------------- painel: ficha do livro ---------------- */
function openFicha(id) {
  const b = S.books.get(id); if (!b) return;
  const r = S.readings.get(id) || { list: 'quero', percent: 0 };
  openSheet(`${sheetHead('')}
    <div class="row" style="align-items:flex-start;gap:16px">${cover(b, 96, 144)}<div style="flex:1"><h2 style="font-size:26px">${esc(b.title)}</h2><p class="mu sm" style="margin:4px 0">${esc(authorsTxt(b))}</p>${seriesOf(b) ? `<button class="linkbtn sm" data-act="serie" data-id="${esc(b.seriesId)}">${seriesTxt(b)}${seriesOf(b).total ? ` de ${seriesOf(b).total}` : ''} ${ic('chev', 14)}</button>` : ''}<div class="row" style="margin-top:8px;flex-wrap:wrap">${b.ku ? '<span class="seal">KU</span>' : ''}${b.pages ? `<span class="xs mu">${b.pages} páginas</span>` : ''}</div></div></div>
    ${(b.genres?.length || b.tropes?.length) ? `<div class="chips static" style="margin-top:14px">${[...(b.genres || []), ...(b.tropes || [])].map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>` : ''}
    <div class="field" style="margin-top:16px"><span>Lista</span><div class="chips" role="radiogroup">${LISTS.map(([k, l]) => `<button class="chip" role="radio" data-act="move" data-id="${esc(id)}" data-list="${k}" aria-checked="${r.list === k}" aria-pressed="${r.list === k}">${l}</button>`).join('')}</div></div>
    ${r.list === 'lendo' ? `<div class="card" style="margin-bottom:12px"><div class="row between"><span class="label">Progresso</span><b>${r.percent || 0}%</b></div><div class="bar" style="margin:8px 0"><i style="width:${r.percent || 0}%"></i></div><button class="btn primary block" data-act="registrar" data-id="${esc(id)}">${ic('flame', 18)} Registrar leitura</button></div>` : ''}
    ${r.list === 'lido' ? reviewBlock(b, r) : ''}
    ${nextBlock(b)}
    <a class="btn ghost block" style="margin-top:6px" href="${amazonUrl(b)}" target="_blank" rel="noopener">${ic('search', 18)} Abrir na Amazon</a>
    <div class="row" style="margin-top:6px"><button class="btn quiet" style="flex:1" data-act="edit" data-id="${esc(id)}">${ic('edit', 18)} Editar</button><button class="btn danger" style="flex:1" data-act="remove" data-id="${esc(id)}">Remover</button></div>`, null, b.title);
}

function stars(v, size = 18) {
  let o = '';
  for (let i = 1; i <= 5; i++) { const f = v >= i ? 1 : v >= i - 0.5 ? .5 : 0; o += starSvg(f, size); }
  return o;
}
let starN = 0;
function starSvg(f, size) {
  const id = 'sg' + (starN++);
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="${id}"><stop offset="${f * 100}%" stop-color="#E8A23B"/><stop offset="${f * 100}%" stop-color="#3D2F23"/></linearGradient></defs><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" fill="url(#${id})" stroke="#E8A23B" stroke-width="${f ? 0 : 1.2}"/></svg>`;
}
const flames = (n, size = 16) => [1, 2, 3, 4, 5].map(i => ic('flame', size, i <= n ? '#E08A5E' : '#3D2F23', i <= n ? '#E08A5E' : 'none')).join('');
function reviewBlock(b, r) {
  const rv = S.reviews.get(b.id);
  const fin = r.finishedAt ? `Terminado em ${new Date(r.finishedAt).toLocaleDateString('pt-BR')}.` : '';
  if (!rv) return `<div class="card rvnone"><p class="sm" style="margin:0 0 10px">${fin} <span class="mu">Ainda sem review. Leva menos de um minuto, só com toques.</span></p><button class="btn primary block" data-act="review" data-id="${esc(b.id)}">${ic('edit', 18)} Fazer review</button></div>`;
  return `<div class="card rv"><div class="row between"><span class="label">Sua review</span><button class="linkbtn sm" data-act="review" data-id="${esc(b.id)}">Editar</button></div>
    ${rv.rating ? `<div class="row" style="gap:6px;margin-top:6px">${stars(rv.rating)}<b>${ratingTxt(rv.rating)}</b></div>` : ''}
    <div class="rvgrid">${rv.pace ? `<span><small>Ritmo</small>${paceLabel(rv.pace)}</span>` : ''}${rv.spice != null ? `<span><small>Spice</small><span class="fl">${flames(rv.spice)}</span></span>` : ''}${rv.ending ? `<span><small>Final</small>${endingLabel(rv.ending)}</span>` : ''}</div>
    ${rv.tropes?.length ? `<div class="chips static" style="margin-top:8px">${rv.tropes.map(t => `<span class="chip sm">${esc(t)}</span>`).join('')}</div>` : ''}
    ${rv.notes ? `<p class="it" style="margin:10px 0 0;font-size:18px">“${esc(rv.notes)}”</p>` : ''}
    <p class="xs mu" style="margin:8px 0 0">${fin}</p></div>`;
}
function nextBlock(b) {
  const ser = seriesOf(b); if (!ser) return '';
  const n = nextInSeries(b, [...S.books.values()], ser.total);
  if (!n) return '';
  if (n.last) return `<p class="sm mu" style="margin:0 0 10px">Último livro de ${esc(ser.name)}.</p>`;
  if (n.book) { const r2 = S.readings.get(n.book.id); const lst = r2 ? LISTS.find(l => l[0] === r2.list)?.[1] : ''; return `<button class="card next" data-act="ficha" data-id="${esc(n.book.id)}">${cover(n.book, 40, 60)}<div style="flex:1;text-align:left"><div class="label">Próximo da série · nº ${n.num}</div><div class="lt">${esc(n.book.title)}</div><div class="xs mu">${esc(lst)}${r2?.list === 'lendo' ? ` · ${r2.percent || 0}%` : ''}</div></div>${ic('chev', 18)}</button>`; }
  return `<div class="card next gap"><div style="flex:1"><div class="label">Próximo da série · nº ${n.num}</div><div class="sm mu">Ainda não está na sua estante.</div></div><button class="btn ghost" data-act="buscanext" data-id="${esc(b.id)}">${ic('search', 18)} Buscar</button></div>`;
}

/* ---------------- painel: série (F06) ---------------- */
function openSerie(sid) {
  const ser = S.series.get(sid); if (!ser) return;
  const { slots, extra } = seriesSlots(sid, [...S.books.values()], ser.total);
  const row = (num, b) => {
    if (!b) return `<li class="slot gap"><span class="n">${num}</span><span class="mu" style="flex:1">Falta na estante</span><button class="btn ghost sm2" data-act="buscaserie" data-id="${esc(sid)}">${ic('search', 16)} Buscar</button></li>`;
    const r = S.readings.get(b.id); const st = r ? (r.list === 'lido' ? `<span class="ok">Lido${S.reviews.get(b.id)?.rating ? ' · ' + ratingTxt(S.reviews.get(b.id).rating) + '★' : ''}</span>` : r.list === 'lendo' ? `Lendo · ${r.percent || 0}%` : 'Quero ler') : '';
    return `<li><button class="slot" data-act="ficha" data-id="${esc(b.id)}"><span class="n">${num}</span>${cover(b, 34, 51)}<span style="flex:1;text-align:left"><span class="lt">${esc(b.title)}</span><span class="xs mu" style="display:block">${st}</span></span></button></li>`;
  };
  const lidos = [...S.books.values()].filter(b => b.seriesId === sid && S.readings.get(b.id)?.list === 'lido').length;
  openSheet(`${sheetHead(esc(ser.name))}
    <p class="mu sm" style="margin:-6px 0 12px">${ser.author ? esc(ser.author) + ' · ' : ''}${lidos} ${lidos === 1 ? 'lido' : 'lidos'}${ser.total ? ` de ${ser.total}` : ''}</p>
    <ol class="slots">${slots.map(s => s.books.length ? s.books.map(b => row(s.num, b)).join('') : row(s.num, null)).join('')}${extra.map(b => row(b.seriesNumber || '·', b)).join('')}</ol>
    <form id="serieForm" data-id="${esc(sid)}" class="card" style="margin-top:12px"><label class="field" style="margin:0"><span>Quantos livros a série tem? (deixe vazio se não souber)</span><div class="search"><input class="inp" name="total" type="number" inputmode="numeric" min="1" max="99" value="${ser.total || ''}"><button class="btn ghost" type="submit">Salvar</button></div></label></form>`, null, ser.name);
}

/* ---------------- painel: review (F05) ---------------- */
function openReview(bookId, afterFinish = false) {
  const b = S.books.get(bookId); if (!b) return;
  const rv = S.reviews.get(bookId) || {};
  const pre = rv.tropes || b.tropes || [];
  const tropes = [...new Set([...pre, ...allTropes()])];
  openSheet(`${sheetHead(afterFinish ? 'Livro terminado!' : 'Sua review')}
    <p class="it" style="font-size:21px;margin:-4px 0 14px;text-align:center">${esc(b.title)}</p>
    <div class="field"><span>Nota <b id="rvNota" class="tx">${rv.rating ? ratingTxt(rv.rating) : ''}</b></span><div class="starrow" role="group" aria-label="Nota de 0,5 a 5. Toque de novo na mesma estrela para meia.">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-star="${i}" aria-label="${i} ${i === 1 ? 'estrela' : 'estrelas'}"></button>`).join('')}</div><small class="xs mu">Toque duas vezes na mesma estrela para meia estrela.</small></div>
    <div class="field"><span>Ritmo</span><div class="chips" role="radiogroup" aria-label="Ritmo">${PACES.map(([k, l]) => `<button type="button" class="chip" data-radio="pace" data-v="${k}" role="radio" aria-checked="${rv.pace === k}" aria-pressed="${rv.pace === k}">${l}</button>`).join('')}</div></div>
    <div class="field"><span>Spice</span><div class="flamerow" role="group" aria-label="Spice de 0 a 5"><button type="button" class="chip sm" data-spice="0">Zero</button>${[1, 2, 3, 4, 5].map(i => `<button type="button" class="fb" data-spice="${i}" aria-label="Spice ${i}"></button>`).join('')}</div></div>
    <div class="field"><span>Tropes e temas</span><div class="chips" id="tropeChips">${tropes.map(t => `<button type="button" class="chip sm" data-multi="tropes" data-v="${esc(t)}" aria-pressed="${pre.includes(t)}">${esc(t)}</button>`).join('')}</div>
      <div class="search" style="margin-top:8px"><input class="inp" id="newTrope" placeholder="Criar trope (ex.: rejected mate)" autocapitalize="none"><button type="button" class="btn ghost" data-act="addtrope">Criar</button></div></div>
    <div class="field"><span>Final</span><div class="chips" role="radiogroup" aria-label="Final">${ENDINGS.map(([k, l, d]) => `<button type="button" class="chip" data-radio="ending" data-v="${k}" role="radio" title="${d}" aria-checked="${rv.ending === k}" aria-pressed="${rv.ending === k}">${l}</button>`).join('')}</div></div>
    <details class="field" ${rv.notes ? 'open' : ''}><summary>Anotações (opcional)</summary><textarea class="inp" id="rvNotes" rows="3" placeholder="O que você quer lembrar deste livro?">${esc(rv.notes || '')}</textarea></details>
    <button class="btn primary block big" data-act="savereview" data-id="${esc(bookId)}">${ic('flame', 20)} Salvar review</button>
    ${S.reviews.has(bookId) ? '' : `<button class="btn quiet block" style="margin-top:8px" data-act="skipreview" data-id="${esc(bookId)}">Agora não</button>`}`,
  sh => { sh.dataset.rating = rv.rating || ''; sh.dataset.spice = rv.spice ?? ''; sh.dataset.pace = rv.pace || ''; sh.dataset.ending = rv.ending || ''; paintReview(sh); }, 'Review');
}
function paintReview(sh) {
  const r = Number(sh.dataset.rating) || 0, sp = sh.dataset.spice === '' ? null : Number(sh.dataset.spice);
  sh.querySelectorAll('[data-star]').forEach(btn => { const i = Number(btn.dataset.star); const f = r >= i ? 1 : r >= i - 0.5 ? .5 : 0; btn.innerHTML = starSvg(f, 34); btn.setAttribute('aria-pressed', r >= i - 0.5); });
  sh.querySelector('#rvNota').textContent = r ? ratingTxt(r) + ' ★' : '';
  sh.querySelectorAll('.fb').forEach(btn => { const i = Number(btn.dataset.spice); btn.innerHTML = ic('flame', 30, sp >= i ? '#E08A5E' : '#7A6450', sp >= i ? '#E08A5E' : 'none'); btn.setAttribute('aria-pressed', sp !== null && sp >= i); });
  sh.querySelector('[data-spice="0"]').setAttribute('aria-pressed', sp === 0);
}
async function saveReview(sh, bookId) {
  const now = Date.now(), old = S.reviews.get(bookId) || {};
  const tropes = [...sh.querySelectorAll('[data-multi="tropes"][aria-pressed="true"]')].map(x => x.dataset.v);
  const rv = { bookId, rating: Number(sh.dataset.rating) || null, pace: sh.dataset.pace || null, spice: sh.dataset.spice === '' ? null : Number(sh.dataset.spice), ending: sh.dataset.ending || null, tropes, notes: sh.querySelector('#rvNotes').value.trim() || null, createdAt: old.createdAt || now, updatedAt: now };
  const b = S.books.get(bookId), r = S.readings.get(bookId);
  const ops = [{ store: 'reviews', value: rv }, { store: 'books', value: { ...b, tropes: [...new Set([...(b.tropes || []), ...tropes])], updatedAt: now } }];
  if (r) ops.push({ store: 'readings', value: { ...r, hasReview: true, reviewSkipped: false } });
  await db.batch(ops); await load(); closeSheet(); render();
  toast('Review salva.'); openFicha(bookId);
}

function amazonUrl(b) {
  const q = [b.title, (b.authors || [])[0]].filter(Boolean).join(' ');
  return `${AMAZON_STORE}/s?k=${encodeURIComponent(q)}&i=digital-text`;
}

/* Ícone do app: o iPhone grava o ícone na hora de "Adicionar à Tela de Início". */
const ICONS = [['vela', 'Vela', 'icons/icon-180.png', 'manifest.webmanifest'], ['lua', 'Lua', 'icons/icon-lua-180.png', 'manifest-lua.webmanifest'], ['selo', 'Selo de cera', 'icons/icon-selo-180.png', 'manifest-selo.webmanifest']];
function applyIcon(key) {
  const ic = ICONS.find(i => i[0] === key) || ICONS[0];
  document.getElementById('lnkIcon')?.setAttribute('href', ic[2]);
  document.getElementById('lnkManifest')?.setAttribute('href', ic[3]);
}
function iconPicker() {
  const cur = S.set.icon || 'vela';
  return `<div class="row" role="radiogroup" aria-label="Ícone do app" style="gap:12px;justify-content:space-between">${ICONS.map(([k, l, src]) => `<button type="button" class="iconpick" role="radio" data-act="icon" data-v="${k}" aria-checked="${k === cur}" aria-pressed="${k === cur}"><img src="${src}" alt="" width="64" height="64"><span>${l}</span></button>`).join('')}</div>`;
}

async function moveList(id, list) {
  const r = { ...(S.readings.get(id) || { bookId: id, percent: 0 }) }, now = Date.now();
  if (r.list === list) return;
  r.list = list; r.updatedAt = now;
  if (list === 'lendo' && !r.startedAt) r.startedAt = now;
  if (list === 'lido') { r.percent = 100; r.finishedAt = r.finishedAt || now; if (!r.startedAt) r.startedAt = now; }
  if (list !== 'lido') r.finishedAt = null;
  await db.put('readings', r); await load();
  toast(`Movido para ${LISTS.find(l => l[0] === list)[1]}.`);
  render();
  if (list === 'lido' && !S.reviews.has(id)) return openReview(id, true);
  openFicha(id);
}

/* ---------------- painel: registrar leitura ---------------- */
function openRegistrar(bookId = null) {
  const lendo = reading();
  if (!lendo.length) { openBusca('lendo'); toast('Primeiro, escolha o livro que você está lendo.'); return; }
  const cur = bookId && S.readings.get(bookId)?.list === 'lendo' ? bookId : lendo[0].bookId;
  const r = S.readings.get(cur), b = S.books.get(cur);
  openSheet(`${sheetHead('Onde você parou?')}
    ${lendo.length > 1 ? `<div class="chips" role="radiogroup" aria-label="Livro" style="margin-bottom:8px">${lendo.map(x => `<button class="chip sm" data-act="regbook" data-id="${esc(x.bookId)}" role="radio" aria-checked="${x.bookId === cur}" aria-pressed="${x.bookId === cur}">${esc(S.books.get(x.bookId).title)}</button>`).join('')}</div>` : `<p class="it" style="font-size:20px;margin:0;text-align:center">${esc(b.title)}</p>`}
    <div class="pct" aria-live="polite"><span id="pv">${r.percent || 0}</span><small>%</small></div>
    <label class="sr" for="pr">Porcentagem lida no Kindle</label><input type="range" id="pr" min="0" max="100" step="1" value="${r.percent || 0}">
    <div class="inc"><button class="chip" data-inc="1">+1%</button><button class="chip" data-inc="5">+5%</button><button class="chip" data-inc="10">+10%</button><button class="chip" data-inc="100">Terminei</button></div>
    <p class="xs mu" style="text-align:center;margin:0 0 12px">Antes: ${r.percent || 0}%${r.lastLogAt ? ' · ' + whenTxt(r.lastLogAt) : ''}</p>
    <button class="btn primary block big" id="regSave">${ic('flame', 20)} Registrar</button>`, sh => { sh.dataset.book = cur; sh.dataset.prev = r.percent || 0; }, 'Registrar leitura');
}
function setPct(sh, v) { v = Math.max(0, Math.min(100, Math.round(v))); sh.querySelector('#pr').value = v; sh.querySelector('#pv').textContent = v; }

async function saveRegistro(sh) {
  const bookId = sh.dataset.book, prev = Number(sh.dataset.prev), val = Number(sh.querySelector('#pr').value);
  if (val < prev && !(await dialog({ title: 'Voltar a porcentagem?', text: `Antes estava em ${prev}%. Quer corrigir para ${val}%?`, ok: `Corrigir para ${val}%` }))) return;
  const before = streak();
  const now = Date.now(), night = nightOf(new Date(now));
  const r = { ...S.readings.get(bookId), percent: val, updatedAt: now, lastLogAt: now };
  if (!r.startedAt) r.startedAt = now;
  const finished = val === 100;
  if (finished) { r.list = 'lido'; r.finishedAt = now; }
  await db.batch([{ store: 'logs', value: { id: db.uid(), night, bookId, from: prev, to: val, at: now } }, { store: 'readings', value: r }]);
  await load();
  const st = streak();
  if (st.record > (S.set.record || 0)) { await db.setSetting('record', st.record); S.set.record = st.record; }
  closeSheet();
  const grew = st.current > before.current;
  render({ newMoon: grew });
  if (finished) { toast(`“${S.books.get(bookId).title}” foi para Lidos.`); return openReview(bookId, true); }
  const t = grew ? `Noite registrada · ${st.current} ${st.current === 1 ? 'noite' : 'noites'}${st.phase === 7 ? ' · lua cheia!' : ''}` : `Leitura atualizada: ${val}%.`;
  toast(t);
}

/* ---------------- backup ---------------- */
async function doBackup() {
  try {
    const data = await db.exportAll();
    const name = `quels-book-nook-backup-${ymd(new Date())}.json`;
    const file = new File([JSON.stringify(data, null, 1)], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "Backup do Quel's Book Nook" });
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
    const t = Date.now(); await db.setSetting('lastBackup', t); S.set.lastBackup = t;
    render(); toast('Backup pronto. Guarde o arquivo no app Arquivos.');
  } catch (e) {
    toast(e && e.name === 'AbortError' ? 'Backup cancelado.' : 'Não deu para gerar o backup. Tente de novo.');
  }
}
async function doRestore(file) {
  let obj;
  try { obj = JSON.parse(await file.text()); } catch { await dialog({ title: 'Arquivo inválido', text: 'Esse arquivo não é um backup do Quel\'s Book Nook. Nada foi apagado.', ok: 'Entendi', cancel: null }); return; }
  const err = db.validateBackup(obj);
  if (err) { await dialog({ title: 'Não deu para restaurar', text: err + ' Nada foi apagado.', ok: 'Entendi', cancel: null }); return; }
  const n = obj.data.books.length, when = obj.exportedAt ? new Date(obj.exportedAt).toLocaleDateString('pt-BR') : 'data desconhecida';
  const ok = await dialog({ title: 'Restaurar este backup?', text: `O backup de ${when} tem ${n} ${n === 1 ? 'livro' : 'livros'}. Ele substitui o que está agora neste iPhone (${S.books.size} ${S.books.size === 1 ? 'livro' : 'livros'}).`, ok: 'Restaurar' });
  if (!ok) return;
  await db.importAll(obj); await load(); render();
  toast(`Dados restaurados: ${n} ${n === 1 ? 'livro' : 'livros'}.`);
}

/* ---------------- cliques ---------------- */
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act],[data-inc],[data-radio],[data-multi],[data-star],[data-spice],[data-fpace],[data-fspice],#regSave');
  if (!el) return;
  const sh = el.closest('.sheet');
  if (el.id === 'regSave') return saveRegistro(sh);
  if (el.dataset.inc) { const v = Number(el.dataset.inc); setPct(sh, v === 100 ? 100 : Number(sh.querySelector('#pr').value) + v); return; }
  if (el.dataset.radio) { sh.dataset[el.dataset.radio] = el.dataset.v; el.parentElement.querySelectorAll('[data-radio]').forEach(b => { const on = b === el; b.setAttribute('aria-pressed', on); b.setAttribute('aria-checked', on); }); return; }
  if (el.dataset.star) { sh.dataset.rating = tapStar(Number(sh.dataset.rating) || 0, Number(el.dataset.star)); return paintReview(sh); }
  if (el.dataset.spice) { const v = Number(el.dataset.spice); sh.dataset.spice = sh.dataset.spice === String(v) && v > 0 ? v - 1 : v; return paintReview(sh); }
  if (el.dataset.fpace) { const on = sh.dataset.fpace === el.dataset.fpace; sh.dataset.fpace = on ? '' : el.dataset.fpace; sh.querySelectorAll('[data-fpace]').forEach(x => x.setAttribute('aria-pressed', !on && x === el)); return; }
  if (el.dataset.fspice) { const v = Number(el.dataset.fspice); sh.dataset.fspice = v || ''; sh.querySelectorAll('[data-fspice]').forEach(x => x.setAttribute('aria-pressed', x === el && v > 0)); return; }
  if (el.dataset.multi) { el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true'); return; }
  const a = el.dataset.act, id = el.dataset.id;
  switch (a) {
    case 'registrar': return openRegistrar(id || null);
    case 'regbook': return openRegistrar(id);
    case 'busca': return openBusca(el.dataset.list || null);
    case 'ficha': return openFicha(id);
    case 'goshelf': S.tab = 'estante'; S.shelfList = el.dataset.list; return render();
    case 'list': S.shelfList = el.dataset.list; return render();
    case 'move': return moveList(id, el.dataset.list);
    case 'icon': { S.set.icon = el.dataset.v; await db.setSetting('icon', el.dataset.v); applyIcon(el.dataset.v); render(); return toast(`Ícone “${ICONS.find(i => i[0] === el.dataset.v)[1]}” escolhido. Agora é só adicionar à Tela de Início.`); }
    case 'coverclear': sh._custom = null; return refreshCoverBlock(sh);
    case 'edit': { const b = S.books.get(id); return openBookForm({ ...b }, 'edit'); }
    case 'remove': {
      const b = S.books.get(id);
      if (await dialog({ title: 'Remover da estante?', text: `“${b.title}” sai da estante. As noites que você já registrou continuam contando na sequência.`, ok: 'Remover', danger: true })) {
        await db.batch([{ store: 'books', del: true, key: id }, { store: 'readings', del: true, key: id }, { store: 'reviews', del: true, key: id }]);
        await load(); closeSheet(); render(); toast('Livro removido.');
      }
      return;
    }
    case 'manual': { const list = sh?.dataset.list || null; const typed = sh?.querySelector('#q')?.value.trim() || ''; return openBookForm({ list: list || undefined, title: typed || undefined }); }
    case 'pick': {
      const d = sh.querySelector('#sRes')._docs[Number(el.dataset.i)];
      const exist = [...S.books.values()].find(b => (d.olKey && b.olKey === d.olKey) || (d.gbId && b.gbId === d.gbId) || (d.apId && b.apId === d.apId));
      if (exist) return openFicha(exist.id);
      return openBookForm({ title: d.title, authors: (d.author_name || []).slice(0, 3), coverId: d.cover_i || null, coverUrl: d.coverUrl || null, olKey: d.olKey || null, gbId: d.gbId || null, apId: d.apId || null, pages: d.number_of_pages_median || '', list: sh.dataset.list || undefined });
    }
    case 'addtrope': {
      const inp = sh.querySelector('#newTrope'); const t = inp.value.trim().toLowerCase(); if (!t) return;
      const custom = [...new Set([...(S.set.customTropes || []), t])]; await db.setSetting('customTropes', custom); S.set.customTropes = custom;
      const box = sh.querySelector('#tropeChips'); let chip = [...box.children].find(c => c.dataset.v === t);
      if (!chip) { box.insertAdjacentHTML('beforeend', `<button type="button" class="chip sm" data-multi="tropes" data-v="${esc(t)}" aria-pressed="true">${esc(t)}</button>`); } else chip.setAttribute('aria-pressed', 'true');
      inp.value = ''; toast(`Trope “${t}” criada.`); return;
    }
    case 'review': return openReview(id);
    case 'savereview': return saveReview(sh, id);
    case 'skipreview': { const r = S.readings.get(id); if (r) { await db.put('readings', { ...r, reviewSkipped: true }); await load(); } closeSheet(); render(); toast('Tudo bem. A review fica esperando na ficha do livro.'); return; }
    case 'serie': return openSerie(id);
    case 'buscanext': { const b = S.books.get(id); return openBusca('quero', (b.authors || [])[0] || seriesOf(b)?.name || ''); }
    case 'buscaserie': { const ser = S.series.get(id); return openBusca('quero', ser.author || ser.name); }
    case 'filtros': return openFiltros();
    case 'applyfilter': return applyFilter(sh);
    case 'clearfilter': S.filter = null; closeSheet(); return render();
    case 'backup': return doBackup();
    case 'snooze': S.backupSnoozed = true; return render();
    case 'streakinfo': { const st = streak(); return dialog({ title: 'Fases da lua', text: `Cada noite com leitura registrada faz a lua crescer; 7 noites seguidas fecham uma lua cheia. A noite vira às 4h, então ler depois da meia-noite conta para a noite anterior. Sequência atual: ${st.current}. Recorde: ${st.record}. Luas cheias nesta sequência: ${st.fullMoons}.`, ok: 'Fechar', cancel: null }); }
    case 'wipe': {
      if (!(await dialog({ title: 'Apagar todos os dados?', text: 'Livros, registros, sequência e ajustes deste iPhone serão apagados. Isso não tem volta, a não ser por um backup.', ok: 'Continuar', danger: true }))) return;
      if (!(await dialog({ title: 'Tem certeza?', text: S.set.lastBackup ? `Seu último backup é de ${new Date(S.set.lastBackup).toLocaleDateString('pt-BR')}.` : 'Você nunca fez backup. Tudo será perdido.', ok: 'Apagar tudo', danger: true }))) return;
      await db.wipeAll(); await load(); S.tab = 'hoje'; render(); toast('Dados apagados.'); return;
    }
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'pr') document.getElementById('pv').textContent = e.target.value;
});
document.addEventListener('change', async e => {
  if (e.target.id === 'restoreFile' && e.target.files[0]) { doRestore(e.target.files[0]); e.target.value = ''; }
  if (e.target.id === 'coverFile' && e.target.files[0]) {
    const sh = e.target.closest('.sheet'), file = e.target.files[0]; e.target.value = '';
    try { sh._custom = await photoToCover(file); refreshCoverBlock(sh); }
    catch { toast('Não consegui abrir essa foto. Tente outra.'); }
  }
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'sForm') return doSearch(f.querySelector('#q').value, f.parentElement.querySelector('#sRes'));
  if (f.id === 'bForm') return saveBookForm(f);
  if (f.id === 'serieForm') {
    const ser = S.series.get(f.dataset.id), total = Math.floor(Number(f.total.value)) || null;
    await db.put('series', { ...ser, total }); await load(); render(); toast(total ? `Série com ${total} livros.` : 'Total da série apagado.'); return openSerie(ser.id);
  }
  if (f.id === 'goalForm') {
    const y = goalData().year, target = Math.max(1, Math.floor(Number(f.target.value)) || 20);
    await db.put('goals', { year: y, target }); await load(); render(); toast(`Meta de ${y}: ${target} livros.`); return;
  }
  if (f.id === 'onbForm') {
    const goal = Math.max(1, Number(f.goal.value) || 20), count = Math.max(0, Math.floor(Number(f.streak.value) || 0));
    const now = Date.now();
    await db.batch([
      { store: 'settings', value: { key: 'onboarded', value: true } },
      { store: 'settings', value: { key: 'firstUse', value: now } },
      { store: 'settings', value: { key: 'initialStreak', value: count ? { count, endNight: addDays(today(), -1) } : null } },
      { store: 'settings', value: { key: 'record', value: count } },
      { store: 'goals', value: { year: GOAL_YEAR, target: goal } }
    ]);
    navigator.storage?.persist?.().catch(() => { });
    await load(); render(); toast('A vela está acesa. Bem-vinda ao seu cantinho.');
  }
});
let resizeT; window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (S.tab === 'estante' && !document.querySelector('.sheet')) render(); }, 200); });
// Voltando ao app depois de horas (ex.: virou a noite): atualiza Hoje.
document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.querySelector('.sheet,.dialog')) render(); });

/* ---------------- início ---------------- */
(async () => {
  try { await load(); render(); }
  catch (e) { document.getElementById('app').innerHTML = `<div class="msg">Não deu para abrir os dados deste iPhone. Se estiver numa aba anônima do Safari, abra numa aba normal. (${esc(e.message || e)})</div>`; }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
})();

// Para os testes automáticos.
window.__nook = { S, load, render, db, streak, goalData, openReview };
