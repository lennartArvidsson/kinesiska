'use strict';

// ── STATE ──
const state = {
  mode: 'glosor',
  glosor: [],
  morfem: [],
  meningar: [],
  filtered: [],
  index: 0,
  flipped: false,
  cardStates: {},
  allFlipped: false,
  // Ankare settings
  ankareUrval: 'alla',
  ankareFran: null,
  ankareTom: null,
  ankareOrdning: 'bok',
  visaUppkomst: false,
  // Glosor settings
  kapitelFilter: '',
  riktning: 'kinesiska-svenska',
  ordning: 'bok',
  visaPinyin: true,
  visaAnkar: false,
  // Meningar settings
  meningarFilter: '',
  meningarOrdning: 'bok',
};

// ── LOAD DATA ──
async function loadData() {
  try {
    const [gRes, mRes, senRes] = await Promise.all([
      fetch('data/glosor.json'),
      fetch('data/ankarmorfem.json'),
      fetch('data/meningar.json'),
    ]);
    state.glosor = await gRes.json();
    state.morfem = await mRes.json();
    state.meningar = await senRes.json();
    applyFilter();
    render();
  } catch (e) {
    console.error('Kunde inte ladda data:', e);
  }
}

// ── FILTER ──
function parseKapitelFilter(str) {
  if (!str.trim()) return null;
  const parts = str.split(',').map(s => s.trim()).filter(Boolean);
  const allowed = new Set();
  for (const part of parts) {
    const range = part.match(/^z(\d+)-z(\d+)$/i);
    if (range) {
      const from = parseInt(range[1]);
      const to = parseInt(range[2]);
      for (let i = from; i <= to; i++) allowed.add('z' + i);
    } else {
      allowed.add(part.toLowerCase());
    }
  }
  return allowed;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function applyFilter() {
  let src = [];

  if (state.mode === 'morfem') {
    src = [...state.morfem];
    // Intervall filter (1-based position)
    if (state.ankareUrval === 'intervall') {
      const fran = state.ankareFran ? parseInt(state.ankareFran) - 1 : 0;
      const tom  = state.ankareTom  ? parseInt(state.ankareTom)      : src.length;
      src = src.slice(fran, tom);
      // Update info label
      const info = document.getElementById('ankare-intervall-info');
      if (info) info.textContent = `${src.length} kort valda`;
    }
    if (state.ankareOrdning === 'slump') shuffle(src);

  } else if (state.mode === 'glosor') {
    const allowed = parseKapitelFilter(state.kapitelFilter);
    src = allowed
      ? state.glosor.filter(item => allowed.has((item.källa || '').toLowerCase()))
      : [...state.glosor];
    if (state.ordning === 'slump') shuffle(src);

  } else {
    const allowed = parseKapitelFilter(state.meningarFilter);
    src = allowed
      ? state.meningar.filter(item => allowed.has((item.källa || '').toLowerCase()))
      : [...state.meningar];
    if (state.meningarOrdning === 'slump') shuffle(src);
  }

  state.filtered = src;
  state.index = 0;
  state.flipped = false;
  state.cardStates = {};
}

// ── TONE UTILS ──
function getTone(pinyin_raw) {
  if (!pinyin_raw) return 0;
  const last = pinyin_raw.match(/\d/g);
  if (!last) return 0;
  return parseInt(last[last.length - 1]);
}

function toneLabel(n) {
  const labels = ['neutral', '— (1)', '/ (2)', 'v (3)', '\\ (4)'];
  return labels[n] || '';
}

function toneClass(n) {
  return ['tone-0','tone-1','tone-2','tone-3','tone-4'][n] || 'tone-0';
}

// ── RENDER ──
function render() {
  renderProgress();
  if (state.mode === 'meningar') renderSentence();
  else renderFlashcard();
  renderAside();
}

function renderProgress() {
  const total = state.filtered.length;
  const cur = total ? state.index + 1 : 0;
  document.getElementById('progress-text-left').textContent = `${cur} / ${total}`;
  const pct = total ? (cur / total) * 100 : 0;
  document.getElementById('progress-fill').style.width = pct + '%';
  let label = '';
  if (state.mode === 'glosor') label = state.kapitelFilter || 'alla kapitel';
  else if (state.mode === 'meningar') label = state.meningarFilter || 'alla kapitel';
  else if (state.ankareUrval === 'intervall' && (state.ankareFran || state.ankareTom))
    label = (state.ankareFran || '1') + '–' + (state.ankareTom || '');
  document.getElementById('progress-text-right').textContent = label;
}

// Strip tone numbers from pinyin_raw: shan1 -> shan, shi2 -> shi
function stripTones(str) {
  return (str || '').replace(/[1-5]/g, '');
}

function renderFlashcard() {
  const item = state.filtered[state.index];
  const cardEl = document.getElementById('flashcard');
  const sentenceView = document.getElementById('sentence-view');
  if (cardEl) cardEl.style.display = '';
  if (sentenceView) sentenceView.style.display = 'none';

  const hanziEl   = document.getElementById('card-hanzi');
  const pinyinEl  = document.getElementById('card-pinyin');
  const backEl    = document.getElementById('card-svenska');
  const uppkEl    = document.getElementById('card-pinyin-back');
  const anchorEl  = document.getElementById('card-anchor-chip');
  const dotEl     = document.getElementById('tone-dot');

  if (!item) {
    hanziEl.textContent = '—';
    pinyinEl.textContent = '';
    backEl.textContent = 'Inga kort matchar filtret.';
    backEl.classList.remove('hidden');
    return;
  }

  const isMorfem = state.mode === 'morfem';
  const tone = getTone(item.pinyin_raw);

  // ── FRONT content ──
  let frontBig, frontSub;
  if (isMorfem) {
    frontBig = (item.symbol || '').toUpperCase();
    frontSub = state.visaUppkomst ? (item.uppkomst || '') : '';
  } else {
    if (state.riktning === 'kinesiska-svenska' ||
        (state.riktning === 'blandad' && Math.random() > 0.5)) {
      frontBig = item.kinesiska || '';
      frontSub = state.visaPinyin ? (item.pinyin || '') : '';
    } else {
      frontBig = item.svenska || '';
      frontSub = '';
    }
  }

  // ── BACK content ──
  let backMain, backSub;
  if (isMorfem) {
    backMain = stripTones(item.pinyin_raw);
    backSub  = '';
  } else {
    if (state.riktning === 'kinesiska-svenska') {
      backMain = item.svenska || '';
      backSub  = '';
    } else {
      backMain = item.kinesiska || '';
      backSub  = state.visaPinyin ? (item.pinyin || '') : '';
    }
  }

  // ── Card background: red when showing pinyin back ──
  if (isMorfem) {
    const resting = state.cardStates[item.id] || 'front';
    cardEl.classList.toggle('card-resting-back', resting === 'back');
    cardEl.classList.toggle('card-pinyin-side', state.flipped);
  } else {
    cardEl.classList.remove('card-resting-back');
    cardEl.classList.remove('card-pinyin-side');
  }

  // ── Tone dot (glosor only) ──
  if (tone && !isMorfem) {
    dotEl.className = 'tone-dot ' + toneClass(tone);
    dotEl.style.display = 'inline-block';
  } else {
    dotEl.style.display = 'none';
  }

  // ── Render front or back ──
  if (!state.flipped) {
    // Show front
    hanziEl.textContent = frontBig;
    hanziEl.className = isMorfem ? 'card-morfem-front' : 'card-hanzi';
    pinyinEl.textContent = isMorfem ? '' : frontSub;
    backEl.style.display = 'none';
    // Show uppkomst on front (symbol side) for morfem
    if (isMorfem && frontSub) {
      uppkEl.textContent = frontSub;
      uppkEl.style.display = 'block';
    } else {
      uppkEl.style.display = 'none';
    }
    anchorEl.style.display = 'none';
  } else {
    // Show back — clear front, show back content
    hanziEl.textContent = '';
    pinyinEl.textContent = '';

    backEl.textContent = backMain;
    backEl.className = isMorfem ? 'card-morfem-back' : 'card-svenska';
    backEl.style.display = 'block';
    backEl.style.margin = '';

    if (backSub) {
      uppkEl.textContent = backSub;
      uppkEl.style.display = 'block';
    } else {
      uppkEl.style.display = 'none';
    }

    // Anchor chip (glosor only)
    if (state.visaAnkar && !isMorfem && item.morfem_ref) {
      const morf = state.morfem.find(m => m.id === item.morfem_ref);
      if (morf) {
        anchorEl.textContent = '⚓ ' + morf.symbol;
        anchorEl.style.display = 'inline-flex';
      } else {
        anchorEl.style.display = 'none';
      }
    } else {
      anchorEl.style.display = 'none';
    }
  }
}

function renderSentence() {
  const card = document.getElementById('flashcard');
  const sentenceView = document.getElementById('sentence-view');
  if (card) card.style.display = 'none';
  if (sentenceView) sentenceView.style.display = '';

  const item = state.filtered[state.index];
  if (!item) return;

  document.getElementById('sen-hanzi').textContent = item.kinesiska || '';
  document.getElementById('sen-pinyin').textContent = item.pinyin || '';
  document.getElementById('sen-svenska').textContent = state.flipped ? (item.svenska || '') : '';
}

function renderAside() {
  // aside-ankar panel removed — no dynamic aside content needed currently
}

// ── NAVIGATION ──
function nav(dir) {
  const total = state.filtered.length;
  if (!total) return;
  // Save current card's flipped state as its new resting side
  const cur = state.filtered[state.index];
  if (cur) state.cardStates[cur.id] = state.flipped ? 'back' : 'front';
  state.index = (state.index + dir + total) % total;
  // Load next card's resting side
  const next = state.filtered[state.index];
  state.flipped = next ? (state.cardStates[next.id] === 'back') : false;
  render();
}

function flip() {
  state.flipped = !state.flipped;
  render();
}

function toggleAllCards() {
  state.allFlipped = !state.allFlipped;
  state.filtered.forEach(item => {
    state.cardStates[item.id] = state.allFlipped ? 'back' : 'front';
  });
  state.flipped = state.allFlipped;
  render();
}

function ordnaKort() {
  // Save current card state before reordering
  const cur = state.filtered[state.index];
  if (cur) state.cardStates[cur.id] = state.flipped ? 'back' : 'front';

  // Split into missed (back) and cleared (front)
  const missed  = state.filtered.filter(item => (state.cardStates[item.id] || 'front') === 'back');
  const cleared = state.filtered.filter(item => (state.cardStates[item.id] || 'front') === 'front');

  state.filtered = [...missed, ...cleared];
  state.index = 0;
  state.flipped = (state.cardStates[state.filtered[0]?.id] || 'front') === 'back';
  render();
}

function playSound() {
  const item = state.filtered[state.index];
  if (!item || !item.ljud) return;
  const folder = state.mode === 'meningar' ? 'ljud/meningar/' : 'ljud/';
  const audio = new Audio(folder + item.ljud);
  audio.play().catch(() => console.log('Ingen ljudfil hittades: ' + item.ljud));
}

// ── MODE SWITCH ──
function setMode(mode) {
  state.mode = mode;
  state.flipped = false;

  // Update aside module tabs
  document.querySelectorAll('.aside-module-tab').forEach(b => {
    b.classList.toggle('active', b.dataset.mode === mode);
  });

  // Show/hide aside panels
  document.getElementById('panel-ankare').style.display  = mode === 'morfem'   ? 'flex' : 'none';
  document.getElementById('panel-glosor').style.display  = mode === 'glosor'   ? 'flex' : 'none';
  document.getElementById('panel-meningar').style.display = mode === 'meningar' ? 'flex' : 'none';

  // Show/hide control groups
  document.getElementById('ctrl-ankare').style.display  = mode === 'morfem'   ? 'flex' : 'none';
  document.getElementById('ctrl-glosor').style.display  = mode === 'glosor'   ? 'flex' : 'none';
  document.getElementById('ctrl-meningar').style.display = mode === 'meningar' ? 'flex' : 'none';

  applyFilter();
  render();
}



// ── SETTINGS EVENTS ──
function setAnkareUrval(val) {
  state.ankareUrval = val;
  const el = document.getElementById('ankare-intervall');
  el.style.display = val === 'intervall' ? 'flex' : 'none';
  if (val === 'alla') {
    document.getElementById('ankare-intervall-info').textContent = '';
  }
  applyFilter();
  render();
}

function bindSettings() {
  // Ankare
  document.getElementById('ankare-ordning').addEventListener('change', e => {
    state.ankareOrdning = e.target.value;
    applyFilter(); render();
  });

  document.getElementById('ankare-fran').addEventListener('input', e => {
    state.ankareFran = e.target.value;
    applyFilter(); render();
  });
  document.getElementById('ankare-tom').addEventListener('input', e => {
    state.ankareTom = e.target.value;
    applyFilter(); render();
  });
  document.getElementById('toggle-uppkomst').addEventListener('click', function() {
    state.visaUppkomst = !state.visaUppkomst;
    this.classList.toggle('on', state.visaUppkomst);
    render();
  });

  // Glosor
  document.getElementById('filter-kapitel').addEventListener('input', e => {
    state.kapitelFilter = e.target.value;
    applyFilter(); render();
  });
  document.getElementById('select-riktning').addEventListener('change', e => {
    state.riktning = e.target.value;
    state.flipped = false; render();
  });
  document.getElementById('select-ordning').addEventListener('change', e => {
    state.ordning = e.target.value;
    applyFilter(); render();
  });
  document.getElementById('toggle-pinyin').addEventListener('click', function() {
    state.visaPinyin = !state.visaPinyin;
    this.classList.toggle('on', state.visaPinyin);
    render();
  });
  document.getElementById('toggle-ankar').addEventListener('click', function() {
    state.visaAnkar = !state.visaAnkar;
    this.classList.toggle('on', state.visaAnkar);
    render();
  });

  // Meningar
  document.getElementById('filter-meningar').addEventListener('input', e => {
    state.meningarFilter = e.target.value;
    applyFilter(); render();
  });
  document.getElementById('meningar-ordning').addEventListener('change', e => {
    state.meningarOrdning = e.target.value;
    applyFilter(); render();
  });
}

// ── KEYBOARD ──
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  if (e.key === 'ArrowRight' || e.key === 'l') nav(1);
  else if (e.key === 'ArrowLeft' || e.key === 'h') nav(-1);
  else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
  else if (e.key === 'p') playSound();
});

// ── INIT ──
document.addEventListener('DOMContentLoaded', () => {
  bindSettings();
  document.querySelectorAll('.aside-module-tab').forEach(btn => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });
  loadData();
});
