'use strict';
/* CineCatalog public showcase — read-only static site. */
const GENRE_ORDER = ['Action','Adventure','Animation','Biographical','Comedy','Crime',
  'Documentary','Drama','Family','Fantasy','Historical','Horror','Music','Musical',
  'Mystery','Romance','Sci Fi','Sports','Superhero','Survival','Suspense','Thriller','War'];
const UNKNOWN = 'Unknown genre';

let DATA = null, ENTRIES = [], BY_ID = new Map(), GENRES = [];
let scrollBeforeGenre = 0;

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const genreOf = e => e.genre || UNKNOWN;
const fmt = n => n.toLocaleString('en-US');

function colsForWidth(w){
  if (w >= 1920) return 8;
  if (w >= 1536) return 7;
  if (w >= 1280) return 6;
  if (w >= 768) return 5;
  if (w >= 480) return 4;
  return 3;
}

function sortEntries(list, mode){
  const a = [...list];
  if (mode === 'az') a.sort((x,y) => x.t.localeCompare(y.t, undefined, {sensitivity:'base'}));
  else if (mode === 'rating') a.sort((x,y) => (y.rating ?? -1) - (x.rating ?? -1) || (y.pop ?? 0) - (x.pop ?? 0));
  else if (mode === 'year') a.sort((x,y) => (y.year ?? 0) - (x.year ?? 0) || (y.pop ?? 0) - (x.pop ?? 0));
  else a.sort((x,y) => (y.pop ?? 0) - (x.pop ?? 0) || x.t.localeCompare(y.t));
  return a;
}

function initials(title){
  const words = title.replace(/[^A-Za-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);
  return (words.slice(0,2).map(w => w[0]).join('') || '?').toUpperCase();
}
function hue(title){
  let h = 0; for (const c of title) h = (h * 31 + c.charCodeAt(0)) % 360; return h;
}
function posterHTML(e, eager){
  if (e.poster)
    return `<img src="${esc(e.poster)}" alt="${esc(e.t)} poster" loading="${eager ? 'eager' : 'lazy'}" referrerpolicy="no-referrer" onerror="this.outerHTML=window.__ph(this.dataset.t)" data-t="${esc(e.t)}">`;
  return placeholderHTML(e.t);
}
function placeholderHTML(title){
  const h = hue(title);
  return `<div class="placeholder" style="background:linear-gradient(150deg,hsl(${h},45%,26%),hsl(${(h+50)%360},50%,14%))">
    <div><div class="initials">${esc(initials(title))}</div><div class="ph-title">${esc(title)}</div></div></div>`;
}
window.__ph = title => placeholderHTML(title);

function cardHTML(e){
  const meta = [];
  if (e.year) meta.push(`<span>${e.year}</span>`);
  if (e.rating != null) meta.push(`<span class="rating">★ ${Number(e.rating).toFixed(1)}</span>`);
  if (e.pop != null) meta.push(`<span title="Popularity score">🔥 ${e.pop}</span>`);
  return `<button class="card" data-id="${e.id}" aria-label="${esc(e.t)}">
    <div class="poster">${posterHTML(e)}
      ${e.watched ? '<span class="badge-watched">✓ Watched</span>' : ''}
      <span class="badge-type">${e.type === 'series' ? 'TV' : 'Movie'}</span>
    </div>
    <div class="card-info">
      <div class="card-title">${esc(e.t)}</div>
      ${e.b && e.b !== e.t ? `<div class="card-bangla">${esc(e.b)}</div>` : ''}
      <div class="card-meta">${meta.join('')}</div>
    </div>
  </button>`;
}

function currentFilters(){
  return {
    q: $('search').value.trim().toLowerCase(),
    type: $('fType').value, genre: $('fGenre').value,
    decade: $('fDecade').value, lang: $('fLang').value,
    watched: $('fWatched').value, sort: $('fSort').value,
  };
}
function filtersActive(f){
  return !!(f.q || f.type || f.genre || f.decade || f.lang || f.watched);
}
function applyFilters(list, f, ignoreGenre){
  return list.filter(e => {
    if (f.type && e.type !== f.type) return false;
    if (!ignoreGenre && f.genre && genreOf(e) !== f.genre) return false;
    if (f.decade && (!e.year || Math.floor(e.year/10)*10 !== +f.decade)) return false;
    if (f.lang && e.lang !== f.lang) return false;
    if (f.watched === 'watched' && !e.watched) return false;
    if (f.watched === 'not_watched' && e.watched) return false;
    if (f.q && !(e.t.toLowerCase().includes(f.q) || (e.b || '').toLowerCase().includes(f.q))) return false;
    return true;
  });
}

function renderRows(){
  const f = currentFilters();
  const cols = colsForWidth(window.innerWidth);
  const byGenre = new Map(GENRES.map(g => [g, []]));
  for (const e of ENTRIES) byGenre.get(genreOf(e)).push(e);
  $('rows').innerHTML = GENRES.map(g => {
    const items = sortEntries(byGenre.get(g), f.sort);
    if (!items.length) return '';
    const shown = items.slice(0, cols);
    return `<section class="genre-row" id="genre-${esc(g.replace(/\s+/g,'-'))}">
      <div class="row-head">
        <h2><a href="#/genre/${encodeURIComponent(g)}">${esc(g)}</a></h2>
        <span class="row-count">${fmt(items.length)} titles</span>
        ${items.length > shown.length ? `<a class="show-more" href="#/genre/${encodeURIComponent(g)}">Show more →</a>` : ''}
      </div>
      <div class="row-grid">${shown.map(cardHTML).join('')}</div>
    </section>`;
  }).join('');
}

function renderFlat(title, items){
  $('rows').hidden = true;
  $('flatView').hidden = false;
  $('flatTitle').textContent = title;
  $('flatCount').textContent = `${fmt(items.length)} titles`;
  $('flatGrid').innerHTML = items.map(cardHTML).join('');
  $('flatEmpty').hidden = items.length > 0;
}

function route(){
  const hash = location.hash || '#/';
  const f = currentFilters();
  $('clearFilters').hidden = !filtersActive(f);
  const genreMatch = hash.match(/^#\/genre\/(.+)$/);
  if (genreMatch){
    const g = decodeURIComponent(genreMatch[1]);
    const items = sortEntries(applyFilters(ENTRIES.filter(e => genreOf(e) === g), f, true), f.sort);
    renderFlat(g, items);
    window.scrollTo(0, 0);
    return;
  }
  if (filtersActive(f)){
    const items = sortEntries(applyFilters(ENTRIES, f, false), f.sort);
    renderFlat('Search results', items);
    return;
  }
  $('flatView').hidden = true;
  $('rows').hidden = false;
  renderRows();
  if (scrollBeforeGenre) { window.scrollTo(0, scrollBeforeGenre); scrollBeforeGenre = 0; }
}

/* Detail modal */
function openDetail(id){
  const e = BY_ID.get(id); if (!e) return;
  $('modalPoster').innerHTML = e.poster
    ? `<img src="${esc(e.poster)}" alt="${esc(e.t)} poster" referrerpolicy="no-referrer" onerror="this.outerHTML=window.__ph(this.dataset.t)" data-t="${esc(e.t)}">`
    : placeholderHTML(e.t);
  $('modalTitle').textContent = e.t + (e.year ? ` (${e.year})` : '');
  $('modalBangla').textContent = (e.b && e.b !== e.t) ? e.b : '';
  const meta = [e.type === 'series' ? 'TV Series' : 'Movie'];
  if (e.rating != null) meta.push(`★ ${Number(e.rating).toFixed(1)}`);
  if (e.pop != null) meta.push(`Popularity ${e.pop}`);
  if (e.runtime) meta.push(`${e.runtime} min`);
  if (e.lang) meta.push(e.lang);
  if (e.country) meta.push(e.country);
  if (e.watched) meta.push('✓ Watched');
  $('modalMeta').textContent = meta.join('  ·  ');
  const genres = (e.genres && e.genres.length) ? e.genres : (e.genre ? [e.genre] : []);
  $('modalGenres').innerHTML = genres.length
    ? genres.map(g => `<span class="${g === e.genre ? 'primary' : ''}">${esc(g)}</span>`).join('')
    : `<span>${UNKNOWN}</span>`;
  $('modalOverview').textContent = e.overview || '';
  $('modalSource').innerHTML = e.source
    ? `More info: <a href="${esc(e.source)}" target="_blank" rel="noopener">${esc(e.sourceName || 'Source')}</a>` : '';
  $('modal').hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeDetail(){
  $('modal').hidden = true;
  document.body.style.overflow = '';
}

function buildFilterOptions(){
  const genreSel = $('fGenre');
  for (const g of GENRES){
    const n = ENTRIES.filter(e => genreOf(e) === g).length;
    if (n) genreSel.insertAdjacentHTML('beforeend', `<option value="${esc(g)}">${esc(g)} (${fmt(n)})</option>`);
  }
  const decades = [...new Set(ENTRIES.filter(e => e.year).map(e => Math.floor(e.year/10)*10))].sort((a,b) => b-a);
  for (const d of decades)
    $('fDecade').insertAdjacentHTML('beforeend', `<option value="${d}">${d}s</option>`);
  const langs = [...new Set(ENTRIES.map(e => e.lang).filter(Boolean))].sort();
  for (const l of langs)
    $('fLang').insertAdjacentHTML('beforeend', `<option value="${esc(l)}">${esc(l)}</option>`);
  $('genreChips').innerHTML = GENRES
    .filter(g => ENTRIES.some(e => genreOf(e) === g))
    .map(g => `<a href="#/genre/${encodeURIComponent(g)}">${esc(g)}</a>`).join('');
}

async function init(){
  DATA = window.CATALOG || await (await fetch('data.json')).json();
  ENTRIES = DATA.entries;
  BY_ID = new Map(ENTRIES.map(e => [e.id, e]));
  const present = new Set(ENTRIES.map(genreOf));
  GENRES = [...GENRE_ORDER.filter(g => present.has(g)),
            ...[...present].filter(g => !GENRE_ORDER.includes(g) && g !== UNKNOWN).sort(),
            ...(present.has(UNKNOWN) ? [UNKNOWN] : [])];
  const movies = ENTRIES.filter(e => e.type === 'movie').length;
  const series = ENTRIES.length - movies;
  $('counts').textContent = `${fmt(ENTRIES.length)} titles · ${fmt(movies)} movies · ${fmt(series)} TV series`;
  $('heroSub').textContent = `Browse ${fmt(ENTRIES.length)} titles by genre, search in English or Bangla, and explore the catalog.`;
  if (DATA.snapshotDate) $('snapshotDate').textContent = `Catalog snapshot: ${DATA.snapshotDate}.`;
  buildFilterOptions();

  let debounce;
  $('search').addEventListener('input', () => { clearTimeout(debounce); debounce = setTimeout(route, 180); });
  for (const id of ['fType','fGenre','fDecade','fLang','fWatched','fSort'])
    $(id).addEventListener('change', route);
  $('clearFilters').addEventListener('click', () => {
    $('search').value = '';
    for (const id of ['fType','fGenre','fDecade','fLang','fWatched']) $(id).value = '';
    if (location.hash.startsWith('#/genre/')) location.hash = '#/';
    route();
  });
  $('backBtn').addEventListener('click', () => {
    if (location.hash.startsWith('#/genre/')) location.hash = '#/';
    else { $('search').value=''; for (const id of ['fType','fGenre','fDecade','fLang','fWatched']) $(id).value=''; route(); }
  });
  document.addEventListener('click', ev => {
    const card = ev.target.closest('.card');
    if (card) { openDetail(+card.dataset.id); return; }
    const link = ev.target.closest('a[href^="#/genre/"]');
    if (link && !$('rows').hidden) scrollBeforeGenre = window.scrollY;
    if (ev.target.closest('[data-close]')) closeDetail();
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') closeDetail(); });
  window.addEventListener('hashchange', route);
  let lastCols = colsForWidth(window.innerWidth), rDeb;
  window.addEventListener('resize', () => {
    clearTimeout(rDeb);
    rDeb = setTimeout(() => {
      const c = colsForWidth(window.innerWidth);
      if (c !== lastCols) { lastCols = c; if (!$('rows').hidden) renderRows(); }
    }, 150);
  });
  route();
}
init().catch(err => {
  $('counts').textContent = 'Failed to load catalog data.';
  console.error(err);
});
