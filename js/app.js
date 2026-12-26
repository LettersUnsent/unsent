(() => {
  'use strict';

  const STORAGE_LETTERS = 'unsent.letters.v1';
  const STORAGE_DRAFT = 'unsent.draft.v1';
  const STORAGE_PREFS = 'unsent.prefs.v1';
  const STORAGE_ASHES = 'unsent.ashes.v1';

  const WAX_COLORS = [
    { key: 'cinnabar', name: '暗砖红', main: '#9c372b', light: '#b84d3f', dark: '#6c2219' },
    { key: 'pine', name: '冷杉绿', main: '#385445', light: '#4e715e', dark: '#23362c' },
    { key: 'prussian', name: '普鲁士蓝', main: '#2e4761', light: '#446587', dark: '#1c2e42' },
    { key: 'ink', name: '松烟墨', main: '#38342f', light: '#544e47', dark: '#1e1c19' },
    { key: 'bronze', name: '古铜金', main: '#93703a', light: '#b38d4f', dark: '#634922' }
  ];

  const WAX_EMBLEMS = [
    { key: 'snow', label: '雪' },
    { key: 'moon', label: '月' },
    { key: 'star', label: '星' },
    { key: 'bird', label: '鸟' },
    { key: 'leaf', label: '叶' }
  ];

  const WEATHER_LABELS = {
    clear: '晴',
    cloud: '多云',
    rain: '雨',
    snow: '雪',
    wind: '风',
    night: '深夜'
  };

  const WEATHER_STAMPS = {
    clear: '晴',
    cloud: '云',
    rain: '雨',
    snow: '雪',
    wind: '风',
    night: '夜'
  };

  const SAMPLE_LETTER = {
    id: 'sample-winter-letter',
    to: '明年冬天的自己',
    body: [
      '下午把信纸和火漆都调顺了，干脆留一封示例信放在抽屉里。',
      '平时挺常遇到那种话打到一半又删掉的时候，拿张本地信纸装着，不想留就烧掉，想过阵子再看就盖个火漆折起来。',
      '',
      '明年冬天要是再翻到这页，希望那时候比今年从容一点。'
    ].join('\n'),
    from: '去年的我',
    writtenDate: '2026-12-26',
    unlockDate: null,
    weather: 'snow',
    paper: 'xuan',
    vertical: false,
    seal: { color: 'cinnabar', emblem: 'snow', char: '' },
    postscripts: [
      {
        id: 'sample-ps-1',
        date: '2026-12-26',
        text: '拆开旧信后可以在这里添一句后来的回看附言，和写信那天留个照应。'
      }
    ],
    createdAt: '2026-12-26T20:00:00',
    isSample: true
  };

  const state = {
    view: 'write',
    returnView: 'drawer',
    letters: [],
    ashes: [],
    prefs: {
      paper: 'xuan',
      ruling: 'lined',
      vertical: false,
      snow: false,
      penSound: false
    },
    weather: '',
    soundMode: 'off',
    sealDays: '0',
    capsuleDays: '30',
    wax: { color: 'cinnabar', emblem: 'snow', char: '' },
    drawerLayout: 'grid',
    drawerFilter: 'all',
    drawerSearch: '',
    activeReading: null,
    readVerticalOverride: null,
    pendingCapsule: null
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    snowCanvas: $('snow-canvas'),
    brandHome: $('brand-home'),
    navBtns: document.querySelectorAll('.nav-btn'),
    drawerCount: $('drawer-count'),
    btnAmbientToggle: $('btn-ambient-toggle'),
    ambientDot: $('ambient-dot'),
    ambientPopover: $('ambient-popover'),
    paperChoices: $('paper-choices'),
    soundChoices: $('sound-choices'),
    togglePenSound: $('toggle-pen-sound'),
    toggleSnow: $('toggle-snow'),
    views: {
      write: $('view-write'),
      drawer: $('view-drawer'),
      open: $('view-open'),
      read: $('view-read')
    },
    rulingBtns: document.querySelectorAll('[data-ruling]'),
    btnVerticalToggle: $('btn-vertical-toggle'),
    weatherBar: $('weather-bar'),
    headWeatherTag: $('head-weather-tag'),
    wordCount: $('word-count'),
    sheet: $('letter-sheet'),
    burnCanvas: $('burn-canvas'),
    stampRitual: $('stamp-ritual'),
    stampRitualSeal: $('stamp-ritual-seal'),
    stampRitualText: $('stamp-ritual-text'),
    ashNote: $('ash-note'),
    ashNoteText: $('ash-note-text'),
    deskFootnote: $('desk-footnote'),
    btnNewSheet: $('btn-new-sheet'),
    inputTo: $('input-to'),
    inputBody: $('input-body'),
    inputFrom: $('input-from'),
    inputDate: $('input-date'),
    btnSealToggle: $('btn-seal-toggle'),
    btnCapsuleToggle: $('btn-capsule-toggle'),
    btnEditorPoster: $('btn-editor-poster'),
    btnBurn: $('btn-burn'),
    burnConfirmBar: $('burn-confirm-bar'),
    burnKeepAsh: $('burn-keep-ash'),
    btnBurnCancel: $('btn-burn-cancel'),
    btnBurnConfirm: $('btn-burn-confirm'),
    panelSeal: $('panel-seal'),
    sealPresets: $('seal-presets'),
    sealCustomRow: $('seal-custom-row'),
    sealUnlockDate: $('seal-unlock-date'),
    sealWaxColors: $('seal-wax-colors'),
    sealWaxEmblems: $('seal-wax-emblems'),
    sealWaxChar: $('seal-wax-char'),
    sealWaxPreview: $('seal-wax-preview'),
    sealHint: $('seal-hint'),
    btnSealConfirm: $('btn-seal-confirm'),
    panelCapsule: $('panel-capsule'),
    capsulePresets: $('capsule-presets'),
    capsuleCustomRow: $('capsule-custom-row'),
    capsuleUnlockDate: $('capsule-unlock-date'),
    capsuleWaxColors: $('capsule-wax-colors'),
    capsuleWaxPreview: $('capsule-wax-preview'),
    capsulePassphrase: $('capsule-passphrase'),
    capsuleHint: $('capsule-hint'),
    btnCapsuleLink: $('btn-capsule-link'),
    btnCapsuleExport: $('btn-capsule-export'),
    drawerSummary: $('drawer-summary'),
    layoutBtns: document.querySelectorAll('[data-layout]'),
    drawerControls: $('drawer-controls'),
    drawerFilters: $('drawer-filters'),
    drawerSearch: $('drawer-search'),
    envelopeList: $('envelope-list'),
    emptyDrawer: $('empty-drawer'),
    emptyDrawerText: $('empty-drawer-text'),
    btnGoWrite: $('btn-go-write'),
    btnReadSample: $('btn-read-sample'),
    btnBackupExport: $('btn-backup-export'),
    inputBackupImport: $('input-backup-import'),
    ashLog: $('ash-log'),
    ashLogTitle: $('ash-log-title'),
    ashLogList: $('ash-log-list'),
    btnClearAshes: $('btn-clear-ashes'),
    dropzone: $('dropzone'),
    inputCapsuleFile: $('input-capsule-file'),
    linkOpenForm: $('link-open-form'),
    inputCapsuleLink: $('input-capsule-link'),
    capsuleGate: $('capsule-gate'),
    btnReadBack: $('btn-read-back'),
    readActions: $('read-actions'),
    readContainer: $('read-container'),
    toast: $('toast')
  };

  // 日期按本地日历天解析，避免 YYYY-MM-DD 按 UTC 计算跨日偏移

  function todayYMD() {
    return formatYMD(new Date());
  }

  function formatYMD(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDaysYMD(days) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return formatYMD(d);
  }

  function parseLocalDate(ymd) {
    if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
    const [y, m, d] = ymd.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function daysUntil(ymd) {
    const target = parseLocalDate(ymd);
    if (!target) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((target - today) / 86400000);
  }

  function formatStampDate(ymd) {
    return (ymd || todayYMD()).replace(/-/g, '.');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function countChars(text) {
    return String(text || '').replace(/\s+/g, '').length;
  }

  function makeId() {
    if (window.crypto && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().slice(0, 12);
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, 2600);
  }

  function downloadFile(filename, content, mime = 'application/json;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // SVG 邮戳与实体火漆印章渲染

  function buildPostmarkSvg(dateText, label = 'UNSENT POST') {
    const safeDate = escapeHtml(formatStampDate(dateText));
    const safeLabel = escapeHtml(label);
    return `
      <svg class="postmark" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="44" fill="none" stroke="var(--stamp)" stroke-width="1.7" stroke-dasharray="1.8 0.9"/>
        <circle cx="50" cy="50" r="36" fill="none" stroke="var(--stamp)" stroke-width="0.95"/>
        <line x1="16" y1="39" x2="84" y2="39" stroke="var(--stamp)" stroke-width="0.9"/>
        <line x1="16" y1="61" x2="84" y2="61" stroke="var(--stamp)" stroke-width="0.9"/>
        <text x="50" y="31" text-anchor="middle" fill="var(--stamp)" font-family="monospace" font-size="7.4" letter-spacing="1.2">${safeLabel}</text>
        <text x="50" y="53.5" text-anchor="middle" fill="var(--stamp)" font-family="monospace" font-size="10.4" font-weight="600" letter-spacing="0.5">${safeDate}</text>
        <text x="50" y="74" text-anchor="middle" fill="var(--stamp)" font-family="serif" font-size="8.5" letter-spacing="2">未寄出</text>
      </svg>
    `;
  }

  function getWaxPalette(colorKey) {
    return WAX_COLORS.find((c) => c.key === colorKey) || WAX_COLORS[0];
  }

  let waxSvgUid = 0;

  function buildWaxSealSvg(seal, size = 46) {
    const s = seal || { color: 'cinnabar', emblem: 'snow', char: '' };
    const palette = getWaxPalette(s.color);
    waxSvgUid += 1;
    const gid = `wax-${palette.key}-${waxSvgUid}`;

    let mark = '';
    if (s.char && s.char.trim()) {
      mark = `<text x="50" y="53" text-anchor="middle" dominant-baseline="middle" fill="#fcf4e8" fill-opacity="0.9" font-family="serif" font-size="30" font-weight="600">${escapeHtml(s.char.trim().slice(0, 1))}</text>`;
    } else if (s.emblem === 'moon') {
      mark = `<path d="M57 32 C41 34 35 51 45 62 C51 69 61 69 67 64 C56 65 48 58 49 48 C50 40 53 35 57 32 Z" fill="#fcf4e8" fill-opacity="0.88"/>`;
    } else if (s.emblem === 'star') {
      mark = `<polygon points="50,29 54,46 71,50 54,54 50,71 46,54 29,50 46,46" fill="#fcf4e8" fill-opacity="0.88"/>`;
    } else if (s.emblem === 'leaf') {
      mark = `<path d="M36 64 C35 42 46 34 65 34 C64 53 56 64 36 64 Z M34 66 L58 42" fill="none" stroke="#fcf4e8" stroke-opacity="0.88" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (s.emblem === 'bird') {
      mark = `<path d="M32 54 C42 38 56 35 69 40 C58 48 56 54 61 65 C51 56 42 54 32 54 Z" fill="none" stroke="#fcf4e8" stroke-opacity="0.88" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else {
      mark = `
        <g stroke="#fcf4e8" stroke-opacity="0.88" stroke-width="2.4" stroke-linecap="round">
          <line x1="50" y1="32" x2="50" y2="68"/>
          <line x1="34.4" y1="41" x2="65.6" y2="59"/>
          <line x1="65.6" y1="41" x2="34.4" y2="59"/>
          <circle cx="50" cy="50" r="3.2" fill="#fcf4e8"/>
        </g>
      `;
    }

    return `
      <svg class="wax-svg" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <radialGradient id="${gid}" cx="35%" cy="32%" r="72%">
            <stop offset="0%" stop-color="${palette.light}"/>
            <stop offset="65%" stop-color="${palette.main}"/>
            <stop offset="100%" stop-color="${palette.dark}"/>
          </radialGradient>
        </defs>
        <path d="M50 5 C62 4 74 9 82 18 C91 27 96 38 94 51 C93 64 88 76 78 84 C68 92 56 96 44 94 C31 93 19 88 12 78 C5 68 4 55 6 43 C8 30 15 19 25 12 C34 6 41 6 50 5 Z" fill="url(#${gid})"/>
        <circle cx="50" cy="50" r="34" fill="none" stroke="rgba(255,246,236,0.28)" stroke-width="1.8"/>
        <circle cx="50" cy="50" r="30.5" fill="none" stroke="rgba(0,0,0,0.2)" stroke-width="1.2"/>
        ${mark}
      </svg>
    `;
  }

  // 本地存储兼容读写

  function normalizeLetter(item) {
    return {
      id: typeof item.id === 'string' && item.id ? item.id : makeId(),
      to: typeof item.to === 'string' && item.to.trim() ? item.to : '给未来的自己',
      body: typeof item.body === 'string' ? item.body : '',
      from: typeof item.from === 'string' ? item.from : '',
      writtenDate: item.writtenDate || todayYMD(),
      unlockDate: item.unlockDate || null,
      openedEarly: Boolean(item.openedEarly),
      starred: Boolean(item.starred),
      weather: item.weather || '',
      paper: item.paper || 'xuan',
      vertical: Boolean(item.vertical),
      seal: item.seal && item.seal.color
        ? { color: item.seal.color, emblem: item.seal.emblem || 'snow', char: item.seal.char || '' }
        : { color: 'cinnabar', emblem: 'snow', char: '' },
      postscripts: Array.isArray(item.postscripts) ? item.postscripts : [],
      createdAt: item.createdAt || new Date().toISOString()
    };
  }

  function loadStorage() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_LETTERS) || '[]');
      state.letters = Array.isArray(saved) ? saved.map(normalizeLetter) : [];
    } catch {
      state.letters = [];
    }

    try {
      const ashes = JSON.parse(localStorage.getItem(STORAGE_ASHES) || '[]');
      state.ashes = Array.isArray(ashes) ? ashes : [];
    } catch {
      state.ashes = [];
    }

    try {
      const prefs = JSON.parse(localStorage.getItem(STORAGE_PREFS) || '{}');
      if (['xuan', 'kraft', 'night'].includes(prefs.paper)) state.prefs.paper = prefs.paper;
      if (['lined', 'plain', 'grid', 'red'].includes(prefs.ruling)) {
        state.prefs.ruling = prefs.ruling;
      } else if (prefs.lined === false) {
        state.prefs.ruling = 'plain';
      }
      state.prefs.vertical = Boolean(prefs.vertical);
      state.prefs.snow = Boolean(prefs.snow);
      state.prefs.penSound = Boolean(prefs.penSound);
    } catch {
      // 保留默认设置
    }
  }

  function saveLetters() {
    localStorage.setItem(STORAGE_LETTERS, JSON.stringify(state.letters));
    updateDrawerCount();
  }

  function saveAshes() {
    localStorage.setItem(STORAGE_ASHES, JSON.stringify(state.ashes));
  }

  function savePrefs() {
    localStorage.setItem(STORAGE_PREFS, JSON.stringify(state.prefs));
  }

  function saveDraft() {
    const draft = {
      to: els.inputTo.value,
      body: els.inputBody.value,
      from: els.inputFrom.value,
      writtenDate: els.inputDate.value,
      weather: state.weather
    };
    localStorage.setItem(STORAGE_DRAFT, JSON.stringify(draft));
  }

  function restoreDraft() {
    els.inputDate.value = todayYMD();
    try {
      const raw = localStorage.getItem(STORAGE_DRAFT);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (typeof draft.to === 'string') els.inputTo.value = draft.to;
      if (typeof draft.body === 'string') els.inputBody.value = draft.body;
      if (typeof draft.from === 'string') els.inputFrom.value = draft.from;
      if (draft.writtenDate) els.inputDate.value = draft.writtenDate;
      if (draft.weather && WEATHER_LABELS[draft.weather]) state.weather = draft.weather;
    } catch {
      // 忽略损坏草稿
    }
  }

  function autoResizeBody() {
    if (state.prefs.vertical) {
      els.inputBody.style.height = '';
      return;
    }
    els.inputBody.style.height = 'auto';
    els.inputBody.style.height = `${Math.max(274, els.inputBody.scrollHeight)}px`;
  }

  function clearEditor() {
    els.inputTo.value = '';
    els.inputBody.value = '';
    els.inputFrom.value = '';
    els.inputDate.value = todayYMD();
    state.weather = '';
    state.wax.char = '';
    els.sealWaxChar.value = '';
    localStorage.removeItem(STORAGE_DRAFT);
    updateWordCount();
    syncWeatherUI();
    renderWaxControls();
    autoResizeBody();
    closePanels();
  }

  function updateWordCount() {
    els.wordCount.textContent = `${countChars(els.inputBody.value)} 字`;
  }

  function updateDrawerCount() {
    els.drawerCount.textContent = String(state.letters.length);
  }

  // 纸张主题、格线、竖排与天气 UI 同步

  function applyPreferencesUI() {
    document.body.dataset.paper = state.prefs.paper;

    els.paperChoices.querySelectorAll('[data-paper]').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.paper === state.prefs.paper);
    });

    els.sheet.classList.remove('ruling-lined', 'ruling-plain', 'ruling-grid', 'ruling-red');
    els.sheet.classList.add(`ruling-${state.prefs.ruling}`);
    els.rulingBtns.forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.ruling === state.prefs.ruling);
    });

    els.sheet.classList.toggle('is-vertical', state.prefs.vertical);
    els.btnVerticalToggle.classList.toggle('is-selected', state.prefs.vertical);
    els.btnVerticalToggle.textContent = state.prefs.vertical ? '横排' : '竖排';
    autoResizeBody();

    els.toggleSnow.checked = state.prefs.snow;
    els.togglePenSound.checked = state.prefs.penSound;
    window.UnsentAudio.setPenSound(state.prefs.penSound);
    toggleSnowLoop(state.prefs.snow);
    updateAmbientDot();
  }

  function updateAmbientDot() {
    const active = state.soundMode !== 'off' || state.prefs.snow || state.prefs.penSound;
    els.ambientDot.classList.toggle('is-on', active);
  }

  function syncWeatherUI() {
    els.weatherBar.querySelectorAll('.weather-btn').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.weather === state.weather);
    });
    if (state.weather && WEATHER_LABELS[state.weather]) {
      els.headWeatherTag.textContent = WEATHER_LABELS[state.weather];
      els.headWeatherTag.hidden = false;
    } else {
      els.headWeatherTag.hidden = true;
    }
  }

  // 可选窗外飘雪 Canvas（极淡极慢，不抢视觉焦点）

  let snowRaf = null;
  let snowFlakes = [];

  function resizeSnow() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    els.snowCanvas.width = Math.floor(window.innerWidth * dpr);
    els.snowCanvas.height = Math.floor(window.innerHeight * dpr);
    const ctx = els.snowCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function toggleSnowLoop(enabled) {
    if (snowRaf) {
      cancelAnimationFrame(snowRaf);
      snowRaf = null;
    }
    const ctx = els.snowCanvas.getContext('2d');
    if (!enabled) {
      ctx.clearRect(0, 0, els.snowCanvas.width, els.snowCanvas.height);
      return;
    }

    resizeSnow();
    const count = Math.min(42, Math.max(20, Math.floor(window.innerWidth / 34)));
    snowFlakes = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.1 + Math.random() * 1.9,
      vy: 0.28 + Math.random() * 0.45,
      vx: -0.15 + Math.random() * 0.3,
      phase: Math.random() * Math.PI * 2
    }));

    function tick() {
      if (!state.prefs.snow) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const isNight = state.prefs.paper === 'night';
      ctx.fillStyle = isNight ? 'rgba(235, 229, 218, 0.34)' : 'rgba(130, 122, 110, 0.24)';

      for (const f of snowFlakes) {
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.phase) * 0.2;
        f.phase += 0.012;
        if (f.y > h + 6) {
          f.y = -6;
          f.x = Math.random() * w;
        }
        if (f.x < -6) f.x = w + 6;
        if (f.x > w + 6) f.x = -6;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      snowRaf = requestAnimationFrame(tick);
    }
    snowRaf = requestAnimationFrame(tick);
  }

  // 火漆定制控件初始化

  function renderWaxControls() {
    const buildSwatches = (container) => {
      container.innerHTML = WAX_COLORS.map(
        (c) =>
          `<button type="button" class="wax-swatch ${state.wax.color === c.key ? 'is-selected' : ''}" data-wax-color="${c.key}" title="${c.name}" style="background:${c.main}"></button>`
      ).join('');
    };

    buildSwatches(els.sealWaxColors);
    buildSwatches(els.capsuleWaxColors);

    els.sealWaxEmblems.innerHTML = WAX_EMBLEMS.map(
      (e) =>
        `<button type="button" class="chip ${!state.wax.char && state.wax.emblem === e.key ? 'is-selected' : ''}" data-wax-emblem="${e.key}">${e.label}</button>`
    ).join('');

    els.sealWaxPreview.innerHTML = buildWaxSealSvg(state.wax, 58);
    els.capsuleWaxPreview.innerHTML = buildWaxSealSvg(state.wax, 58);
  }

  // 视图切换

  function switchView(viewName) {
    state.view = viewName;
    Object.entries(els.views).forEach(([key, node]) => {
      node.classList.toggle('is-active', key === viewName);
    });

    const navTarget = viewName === 'read' ? state.returnView : viewName;
    els.navBtns.forEach((btn) => {
      const active = btn.dataset.view === navTarget;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (viewName === 'drawer') {
      renderDrawer();
    }
    if (viewName === 'write') {
      resetBurnState(false);
    }
  }

  function closePanels() {
    els.panelSeal.hidden = true;
    els.panelCapsule.hidden = true;
    els.burnConfirmBar.hidden = true;
  }

  function resolveUnlockDate(daysChoice, customInput) {
    if (daysChoice === '0') return null;
    if (daysChoice === 'custom') return customInput.value || null;
    const n = Number(daysChoice);
    return Number.isFinite(n) && n > 0 ? addDaysYMD(n) : null;
  }

  function updateSealHint() {
    const unlock = resolveUnlockDate(state.sealDays, els.sealUnlockDate);
    if (!unlock) {
      els.sealHint.textContent = '不设时间锁，随时都能从抽屉里翻出来看。';
      return;
    }
    const left = daysUntil(unlock);
    els.sealHint.textContent =
      left <= 0
        ? `设在 ${unlock}，存进去后立即可看。`
        : `信会封存到 ${unlock}（还差 ${left} 天）。`;
  }

  function updateCapsuleHint() {
    const unlock = resolveUnlockDate(state.capsuleDays, els.capsuleUnlockDate);
    const hasPass = els.capsulePassphrase.value.trim().length > 0;
    const parts = [];
    parts.push(unlock && daysUntil(unlock) > 0 ? `约定 ${unlock} 后拆封` : '不限拆封日期');
    parts.push(hasPass ? '带 AES-GCM 口令加密' : '未设口令');
    els.capsuleHint.textContent = `${parts.join('，')}。可复制链接发给朋友，或下载 .unsent 存档。`;
  }

  function getCurrentLetterDraft() {
    const body = els.inputBody.value.trim();
    if (!body) {
      showToast('信纸还是空的');
      els.inputBody.focus();
      return null;
    }
    return {
      to: els.inputTo.value.trim() || '给未来的自己',
      body: els.inputBody.value.replace(/\s+$/, ''),
      from: els.inputFrom.value.trim(),
      writtenDate: els.inputDate.value || todayYMD(),
      weather: state.weather,
      paper: state.prefs.paper,
      vertical: state.prefs.vertical,
      seal: { ...state.wax },
      postscripts: []
    };
  }

  function sealToDrawer() {
    const draft = getCurrentLetterDraft();
    if (!draft) return;

    const unlockDate = resolveUnlockDate(state.sealDays, els.sealUnlockDate);
    const letter = normalizeLetter({
      id: makeId(),
      ...draft,
      unlockDate,
      openedEarly: false,
      starred: false,
      createdAt: new Date().toISOString()
    });

    closePanels();
    els.stampRitualSeal.innerHTML = buildWaxSealSvg(letter.seal, 78);
    els.stampRitualText.textContent =
      unlockDate && daysUntil(unlockDate) > 0
        ? `落印封存至 ${unlockDate}`
        : '折好落印，收进抽屉';
    els.stampRitual.hidden = false;

    setTimeout(() => {
      state.letters.unshift(letter);
      saveLetters();
      clearEditor();
      els.stampRitual.hidden = true;
      showToast(unlockDate && daysUntil(unlockDate) > 0 ? `已封存至 ${unlockDate}` : '已折好收进抽屉');
      switchView('drawer');
    }, 680);
  }

  async function copyLinkCapsuleFromLetter(letter, unlockDate, passphrase) {
    try {
      const token = await window.UnsentCrypto.encodeLinkCapsule(letter, unlockDate, passphrase);
      const base = `${window.location.origin}${window.location.pathname}`;
      const url = `${base}#capsule=${token}`;
      if (url.length > 8200) {
        showToast('这封信字数较多，链接太长了，建议改用 .unsent 文件导出');
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        showToast('胶囊链接已复制，发给朋友就能拆封');
      } else {
        window.prompt('复制下面的胶囊链接：', url);
      }
    } catch (err) {
      if (err && err.message === 'NO_SUBTLE') {
        showToast('当前环境不支持口令加密，请留空口令或在 HTTPS / localhost 下打开');
      } else {
        showToast('生成链接失败，请重试');
      }
    }
  }

  async function exportCapsuleFromEditor(asLink) {
    const draft = getCurrentLetterDraft();
    if (!draft) return;

    const unlockDate = resolveUnlockDate(state.capsuleDays, els.capsuleUnlockDate);
    const passphrase = els.capsulePassphrase.value.trim();

    if (asLink) {
      await copyLinkCapsuleFromLetter(draft, unlockDate, passphrase);
      els.capsulePassphrase.value = '';
      closePanels();
      return;
    }

    try {
      const json = await window.UnsentCrypto.buildCapsuleJson(draft, unlockDate, passphrase);
      const stamp = draft.writtenDate.replace(/-/g, '');
      const filename = `unsent-${stamp}-${makeId().slice(0, 4)}.unsent`;
      downloadFile(filename, json);
      els.capsulePassphrase.value = '';
      closePanels();
      showToast(`已导出 ${filename}`);
    } catch (err) {
      if (err && err.message === 'NO_SUBTLE') {
        showToast('当前环境不支持口令加密，请留空口令或在 HTTPS / localhost 下打开');
      } else {
        showToast('导出失败，请重试');
      }
    }
  }

  // 焚毁动画与灰烬记录

  function resetBurnState(focusBody = true) {
    els.burnConfirmBar.hidden = true;
    els.sheet.classList.remove('is-burning');
    els.ashNote.hidden = true;
    els.deskFootnote.hidden = false;
    const ctx = els.burnCanvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, els.burnCanvas.width, els.burnCanvas.height);
    if (focusBody) els.inputBody.focus();
  }

  function runBurnEffect(keepAshRecord) {
    const words = countChars(els.inputBody.value);
    const rect = els.sheet.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const canvas = els.burnCanvas;
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    els.sheet.classList.add('is-burning');

    const w = rect.width;
    const h = rect.height;
    const particles = [];
    for (let i = 0; i < 96; i++) {
      const bias = Math.random();
      particles.push({
        x: w * (0.12 + bias * 0.84),
        y: h * (0.18 + Math.random() * 0.78),
        vx: -0.45 - Math.random() * 1.15,
        vy: -0.8 - Math.random() * 1.65,
        size: 1.5 + Math.random() * 3.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.08,
        delay: (1 - bias) * 320 + Math.random() * 180,
        life: 650 + Math.random() * 550,
        ember: Math.random() < 0.26
      });
    }

    const start = performance.now();
    const duration = 1260;

    function frame(now) {
      const elapsed = now - start;
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        const age = elapsed - p.delay;
        if (age < 0 || age > p.life) continue;
        const t = age / p.life;
        const px = p.x + p.vx * (age / 16) + Math.sin(age * 0.008 + p.rot) * 4;
        const py = p.y + p.vy * (age / 16);
        const alpha = (1 - t) * 0.8;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.rot + p.vrot * (age / 16));
        ctx.fillStyle =
          p.ember && t < 0.4
            ? `rgba(180, 62, 42, ${alpha})`
            : `rgba(54, 49, 43, ${alpha * 0.85})`;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
        ctx.restore();
      }

      if (elapsed < duration) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, w, h);
        if (keepAshRecord && words > 0) {
          state.ashes.unshift({
            date: todayYMD(),
            words
          });
          if (state.ashes.length > 60) state.ashes.length = 60;
          saveAshes();
          els.ashNoteText.textContent = `已烧掉 ${words} 字，原文没有留下，只在灰烬记里留了一行日期。`;
        } else {
          els.ashNoteText.textContent = '已烧掉，没留下记录。';
        }
        clearEditor();
        els.deskFootnote.hidden = true;
        els.ashNote.hidden = false;
      }
    }

    requestAnimationFrame(frame);
  }

  // 抽屉视图：实体信封卡片 + 时间轴 + 搜索筛选 + 灰烬记

  function isLetterLocked(letter) {
    if (!letter.unlockDate || letter.openedEarly) return false;
    return daysUntil(letter.unlockDate) > 0;
  }

  function getFilteredLetters() {
    const q = state.drawerSearch.trim().toLowerCase();
    return state.letters.filter((letter) => {
      const locked = isLetterLocked(letter);
      if (state.drawerFilter === 'sealed' && !locked) return false;
      if (state.drawerFilter === 'open' && locked) return false;
      if (state.drawerFilter === 'starred' && !letter.starred) return false;
      if (!q) return true;
      if (letter.to.toLowerCase().includes(q)) return true;
      if (letter.from && letter.from.toLowerCase().includes(q)) return true;
      if (!locked && letter.body.toLowerCase().includes(q)) return true;
      return false;
    });
  }

  function renderAshLog() {
    if (state.ashes.length === 0) {
      els.ashLog.hidden = true;
      return;
    }
    els.ashLog.hidden = false;
    els.ashLogTitle.textContent = `灰烬记（${state.ashes.length}）`;
    els.ashLogList.innerHTML = state.ashes
      .map((a) => `<li>${escapeHtml(a.date)} · 烧掉了 ${a.words} 字</li>`)
      .join('');
  }

  function renderEnvelopeCard(letter) {
    const locked = isLetterLocked(letter);
    const left = locked ? daysUntil(letter.unlockDate) : 0;
    const preview = locked
      ? `封口中 · 约定 ${letter.unlockDate} 拆封`
      : letter.body.replace(/\s+/g, ' ').slice(0, 44);
    const badge = locked
      ? `<span class="badge badge-sealed">还差 ${left} 天</span>`
      : `<span class="badge">${countChars(letter.body)} 字</span>`;
    const monthNum = (letter.writtenDate || todayYMD()).slice(5, 7);
    const weatherChar = letter.weather && WEATHER_STAMPS[letter.weather]
      ? WEATHER_STAMPS[letter.weather]
      : '信';

    return `
      <article class="envelope-card ${locked ? 'is-locked' : ''}" data-open-id="${escapeHtml(letter.id)}" tabindex="0" role="button">
        <div class="envelope-flap">
          <svg class="envelope-flap-svg" viewBox="0 0 360 66" preserveAspectRatio="none" aria-hidden="true">
            <polyline points="0,0 180,58 360,0" fill="none" stroke="var(--paper-edge)" stroke-width="1.2"/>
          </svg>
          <div class="envelope-wax">${buildWaxSealSvg(letter.seal, 40)}</div>
          <div class="envelope-stamp-mini" aria-hidden="true">
            <span class="stamp-w">${escapeHtml(weatherChar)}</span>
            <span>${escapeHtml(monthNum)}月</span>
          </div>
        </div>
        <div class="envelope-body">
          <p class="envelope-to">致 ${escapeHtml(letter.to)}</p>
          <p class="envelope-preview">${escapeHtml(preview)}</p>
          <div class="envelope-foot">
            <span class="envelope-date">${escapeHtml(letter.writtenDate)}</span>
            <div class="envelope-foot-right">
              ${badge}
              <button type="button" class="star-btn ${letter.starred ? 'is-starred' : ''}" data-star-id="${escapeHtml(letter.id)}" title="${letter.starred ? '取消收藏' : '收藏'}" aria-label="收藏">${letter.starred ? '★' : '☆'}</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function renderTimeline(filtered) {
    const groups = new Map();
    for (const letter of filtered) {
      const ym = (letter.writtenDate || todayYMD()).slice(0, 7).replace('-', ' · ');
      if (!groups.has(ym)) groups.set(ym, []);
      groups.get(ym).push(letter);
    }

    let html = '';
    for (const [ym, items] of groups.entries()) {
      const rows = items
        .map((letter) => {
          const locked = isLetterLocked(letter);
          const left = locked ? daysUntil(letter.unlockDate) : 0;
          const sub = locked
            ? `约定 ${letter.unlockDate} 拆封（还差 ${left} 天）`
            : letter.body.replace(/\s+/g, ' ').slice(0, 56);
          return `
            <div class="timeline-row" data-open-id="${escapeHtml(letter.id)}" tabindex="0" role="button">
              <div class="timeline-row-main">
                <p class="timeline-row-title">致 ${escapeHtml(letter.to)}</p>
                <p class="timeline-row-sub">${escapeHtml(sub)}</p>
              </div>
              <div class="timeline-row-meta">
                <span class="envelope-date">${escapeHtml(letter.writtenDate)}</span>
                ${buildWaxSealSvg(letter.seal, 26)}
                <button type="button" class="star-btn ${letter.starred ? 'is-starred' : ''}" data-star-id="${escapeHtml(letter.id)}" aria-label="收藏">${letter.starred ? '★' : '☆'}</button>
              </div>
            </div>
          `;
        })
        .join('');

      html += `
        <div class="timeline-group">
          <h3 class="timeline-month">${escapeHtml(ym)}</h3>
          <div class="timeline-items">${rows}</div>
        </div>
      `;
    }
    return html;
  }

  function renderDrawer() {
    updateDrawerCount();
    renderAshLog();

    const total = state.letters.length;
    if (total === 0) {
      els.drawerSummary.textContent = '抽屉里还没有信。';
      els.drawerControls.hidden = true;
      els.envelopeList.innerHTML = '';
      els.emptyDrawer.hidden = false;
      els.emptyDrawerText.textContent = '写完封好的信会叠放在这里。';
      return;
    }

    els.drawerControls.hidden = false;
    const totalWords = state.letters.reduce((sum, l) => sum + countChars(l.body), 0);
    const lockedCount = state.letters.filter(isLetterLocked).length;
    els.drawerSummary.textContent =
      lockedCount > 0
        ? `共 ${total} 封信，累计 ${totalWords} 字，其中 ${lockedCount} 封封口中。`
        : `共 ${total} 封信，累计 ${totalWords} 字，都可以随时翻看。`;

    const filtered = getFilteredLetters();
    els.envelopeList.classList.toggle('is-timeline', state.drawerLayout === 'timeline');

    if (filtered.length === 0) {
      els.envelopeList.innerHTML = '';
      els.emptyDrawer.hidden = false;
      els.emptyDrawerText.textContent = '当前筛选条件下没有找到信件。';
      return;
    }

    els.emptyDrawer.hidden = true;
    els.envelopeList.innerHTML =
      state.drawerLayout === 'timeline'
        ? renderTimeline(filtered)
        : filtered.map(renderEnvelopeCard).join('');
  }

  function exportBackup() {
    if (state.letters.length === 0 && state.ashes.length === 0) {
      showToast('抽屉是空的，暂时没有可备份的内容');
      return;
    }
    const payload = {
      format: 'unsent-drawer-backup',
      version: 2,
      exportedAt: new Date().toISOString(),
      letters: state.letters,
      ashes: state.ashes
    };
    downloadFile(`unsent-backup-${todayYMD().replace(/-/g, '')}.json`, JSON.stringify(payload, null, 2));
    showToast(`已备份 ${state.letters.length} 封信`);
  }

  async function importBackup(file) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const incoming = Array.isArray(parsed)
        ? parsed
        : parsed && Array.isArray(parsed.letters)
          ? parsed.letters
          : null;

      if (!incoming) {
        showToast('这个文件不是抽屉备份格式');
        return;
      }

      const existingIds = new Set(state.letters.map((item) => item.id));
      let added = 0;
      for (const raw of incoming) {
        if (!raw || typeof raw.body !== 'string') continue;
        const item = normalizeLetter(raw);
        if (existingIds.has(item.id)) item.id = makeId();
        existingIds.add(item.id);
        state.letters.push(item);
        added++;
      }

      if (parsed && Array.isArray(parsed.ashes)) {
        state.ashes = [...parsed.ashes, ...state.ashes].slice(0, 60);
        saveAshes();
      }

      state.letters.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      saveLetters();
      renderDrawer();
      showToast(added > 0 ? `已导入 ${added} 封信` : '没有找到新的信件');
    } catch {
      showToast('备份文件解析失败');
    }
  }

  // 阅读视图：未到期封口、正文阅读、横竖切换、回看附言、高清长图与信封图导出

  function openLetterFromDrawer(id) {
    const letter = state.letters.find((item) => item.id === id);
    if (!letter) return;
    state.returnView = 'drawer';
    state.activeReading = { source: 'drawer', letter };
    state.readVerticalOverride = null;
    renderReadView();
    switchView('read');
  }

  function openSampleLetter() {
    state.returnView = 'drawer';
    state.activeReading = { source: 'sample', letter: SAMPLE_LETTER };
    state.readVerticalOverride = null;
    renderReadView();
    switchView('read');
  }

  function renderReadView() {
    const current = state.activeReading;
    if (!current) return;
    const { source, letter } = current;

    if (source === 'drawer' && isLetterLocked(letter)) {
      const left = daysUntil(letter.unlockDate);
      els.readActions.innerHTML = `
        <button type="button" class="text-btn" id="btn-envelope-poster">存封口信封图</button>
        <span class="meta-dot" aria-hidden="true">·</span>
        <button type="button" class="text-btn is-danger" id="btn-delete-letter">移出抽屉</button>
      `;
      els.readContainer.innerHTML = `
        <div class="sealed-card">
          <div class="sheet-paper-grain" aria-hidden="true"></div>
          <div class="sealed-card-visual">
            ${buildWaxSealSvg(letter.seal, 62)}
            ${buildPostmarkSvg(letter.writtenDate, 'SEALED')}
          </div>
          <h2 class="sealed-to">致 ${escapeHtml(letter.to)}</h2>
          <p class="sealed-meta">写于 ${escapeHtml(letter.writtenDate)} · 约定 ${escapeHtml(letter.unlockDate)} 拆封（还差 ${left} 天）</p>
          <p class="sealed-note">这封信还没到当初约好的日子，暂时盖着火漆封在信封里。</p>
          <div class="sealed-early">
            <span>如果今天实在想看，也可以</span>
            <button type="button" class="text-btn is-danger" id="btn-open-early">现在提前拆开</button>
          </div>
        </div>
      `;

      $('btn-open-early').addEventListener('click', () => {
        letter.openedEarly = true;
        saveLetters();
        renderReadView();
        showToast('火漆已启封');
      });

      $('btn-envelope-poster').addEventListener('click', () => {
        window.UnsentPoster.renderEnvelopePoster(letter, { paper: state.prefs.paper });
        showToast('封口信封图已生成');
      });

      bindDeleteButton(letter.id);
      return;
    }

    const isVertical =
      state.readVerticalOverride !== null ? state.readVerticalOverride : Boolean(letter.vertical);

    const actionParts = [];
    if (source === 'drawer') {
      actionParts.push(
        `<button type="button" class="text-btn ${letter.starred ? 'is-starred' : ''}" id="btn-read-star">${letter.starred ? '已收藏' : '收藏'}</button>`
      );
    }
    if (source === 'capsule') {
      actionParts.push(`<button type="button" class="text-btn" id="btn-save-capsule-to-drawer">收入抽屉</button>`);
    }
    actionParts.push(`<button type="button" class="text-btn" id="btn-read-vertical">${isVertical ? '切横排' : '切竖排'}</button>`);
    actionParts.push(`<button type="button" class="text-btn" id="btn-read-poster">存信笺图</button>`);
    actionParts.push(`<button type="button" class="text-btn" id="btn-read-envelope-img">存信封图</button>`);
    if (source !== 'sample') {
      actionParts.push(`<button type="button" class="text-btn" id="btn-read-copy-link">复制链接</button>`);
      actionParts.push(`<button type="button" class="text-btn" id="btn-export-this">导出 .unsent</button>`);
    }
    actionParts.push(`<button type="button" class="text-btn" id="btn-print-letter">打印</button>`);
    if (source === 'drawer') {
      actionParts.push(`<button type="button" class="text-btn is-danger" id="btn-delete-letter">删掉</button>`);
    }
    els.readActions.innerHTML = actionParts.join('<span class="meta-dot" aria-hidden="true">·</span>');

    const weatherWord =
      letter.weather && WEATHER_LABELS[letter.weather] ? ` · ${WEATHER_LABELS[letter.weather]}` : '';
    const tagNote =
      source === 'sample'
        ? '<div class="read-tag">示例信件，不会写入你的抽屉</div>'
        : letter.unlockDate
          ? `<div class="read-tag">原定拆封日：${escapeHtml(letter.unlockDate)}</div>`
          : '';

    const psList = Array.isArray(letter.postscripts) ? letter.postscripts : [];
    const psHtml =
      psList.length > 0 || source === 'drawer'
        ? `
        <div class="ps-section">
          ${
            psList.length > 0
              ? `<div class="ps-list">
                  ${psList
                    .map(
                      (ps) => `
                    <div class="ps-item">
                      <div class="ps-head">
                        <span class="ps-date">P.S. · ${escapeHtml(ps.date)}</span>
                        ${
                          source === 'drawer'
                            ? `<button type="button" class="text-btn ps-del-btn" data-del-ps="${escapeHtml(ps.id)}">移除</button>`
                            : ''
                        }
                      </div>
                      <p class="ps-text">${escapeHtml(ps.text)}</p>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
              : ''
          }
          ${
            source === 'drawer'
              ? `<div class="ps-add-wrap">
                  <button type="button" class="text-btn" id="btn-ps-toggle">+ 添一条回看附言</button>
                  <form class="ps-form" id="ps-form" hidden>
                    <textarea id="ps-input" placeholder="隔了一段时间再看这封信，想补一句什么？"></textarea>
                    <div class="ps-form-actions">
                      <button type="button" class="text-btn" id="btn-ps-cancel">取消</button>
                      <button type="submit" class="btn btn-primary">写下附言</button>
                    </div>
                  </form>
                </div>`
              : ''
          }
        </div>
      `
        : '';

    els.readContainer.innerHTML = `
      <article class="read-sheet ${isVertical ? 'is-vertical' : ''}">
        <div class="sheet-paper-grain" aria-hidden="true"></div>
        <div class="sheet-creases" aria-hidden="true"></div>
        <div class="read-stamp">${buildPostmarkSvg(letter.writtenDate)}</div>
        <div class="read-content">
          <h2 class="read-to">致 ${escapeHtml(letter.to)}：</h2>
          <div class="read-body">${escapeHtml(letter.body)}</div>
          <div class="read-foot">
            <div class="read-foot-wax">${buildWaxSealSvg(letter.seal, 44)}</div>
            <div class="read-foot-right">
              ${letter.from ? `<span>${escapeHtml(letter.from)}</span>` : ''}
              <span class="read-date">${escapeHtml(letter.writtenDate)}${escapeHtml(weatherWord)}</span>
              ${tagNote}
            </div>
          </div>
        </div>
        ${psHtml}
      </article>
    `;

    const btnStar = $('btn-read-star');
    if (btnStar) {
      btnStar.addEventListener('click', () => {
        letter.starred = !letter.starred;
        saveLetters();
        renderReadView();
      });
    }

    $('btn-read-vertical').addEventListener('click', () => {
      state.readVerticalOverride = !isVertical;
      renderReadView();
    });

    $('btn-read-poster').addEventListener('click', () => {
      window.UnsentPoster.renderLetterPoster(letter, {
        paper: state.prefs.paper,
        vertical: isVertical
      });
      showToast('高清信笺图已生成');
    });

    $('btn-read-envelope-img').addEventListener('click', () => {
      window.UnsentPoster.renderEnvelopePoster(letter, { paper: state.prefs.paper });
      showToast('封口信封图已生成');
    });

    $('btn-print-letter').addEventListener('click', () => window.print());

    const btnCopyLink = $('btn-read-copy-link');
    if (btnCopyLink) {
      btnCopyLink.addEventListener('click', () => {
        copyLinkCapsuleFromLetter(letter, letter.unlockDate, '');
      });
    }

    const btnExport = $('btn-export-this');
    if (btnExport) {
      btnExport.addEventListener('click', async () => {
        const json = await window.UnsentCrypto.buildCapsuleJson(letter, letter.unlockDate, '');
        const stamp = (letter.writtenDate || todayYMD()).replace(/-/g, '');
        const filename = `unsent-${stamp}-${makeId().slice(0, 4)}.unsent`;
        downloadFile(filename, json);
        showToast(`已导出 ${filename}`);
      });
    }

    const btnSaveToDrawer = $('btn-save-capsule-to-drawer');
    if (btnSaveToDrawer) {
      btnSaveToDrawer.addEventListener('click', () => {
        state.letters.unshift(
          normalizeLetter({
            ...letter,
            id: makeId(),
            openedEarly: true,
            createdAt: new Date().toISOString()
          })
        );
        saveLetters();
        btnSaveToDrawer.disabled = true;
        btnSaveToDrawer.textContent = '已收入抽屉';
        showToast('已存入本地抽屉');
      });
    }

    // 回看附言交互
    const btnPsToggle = $('btn-ps-toggle');
    const psForm = $('ps-form');
    const psInput = $('ps-input');
    if (btnPsToggle && psForm && psInput) {
      btnPsToggle.addEventListener('click', () => {
        btnPsToggle.hidden = true;
        psForm.hidden = false;
        psInput.focus();
      });
      $('btn-ps-cancel').addEventListener('click', () => {
        psInput.value = '';
        psForm.hidden = true;
        btnPsToggle.hidden = false;
      });
      psForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = psInput.value.trim();
        if (!text) return;
        letter.postscripts = Array.isArray(letter.postscripts) ? letter.postscripts : [];
        letter.postscripts.push({
          id: makeId(),
          date: todayYMD(),
          text
        });
        saveLetters();
        renderReadView();
        showToast('已记下一条回看附言');
      });
    }

    els.readContainer.querySelectorAll('[data-del-ps]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.delPs;
        letter.postscripts = (letter.postscripts || []).filter((p) => p.id !== pid);
        saveLetters();
        renderReadView();
      });
    });

    if (source === 'drawer') {
      bindDeleteButton(letter.id);
    }
  }

  function bindDeleteButton(id) {
    const btn = $('btn-delete-letter');
    if (!btn) return;
    let armed = false;
    let timer = null;

    btn.addEventListener('click', () => {
      if (!armed) {
        armed = true;
        btn.textContent = '再点一次确认删除';
        timer = setTimeout(() => {
          armed = false;
          btn.textContent = '删掉';
        }, 3500);
        return;
      }
      clearTimeout(timer);
      state.letters = state.letters.filter((item) => item.id !== id);
      saveLetters();
      showToast('已从抽屉移出');
      switchView('drawer');
    });
  }

  // 拆封 .unsent 文件与 #capsule= 链接

  async function handleCapsuleFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const capsule = JSON.parse(text);
      if (!capsule || capsule.format !== window.UnsentCrypto.CAPSULE_FORMAT) {
        showToast('这不是一个有效的 .unsent 胶囊文件');
        return;
      }
      state.pendingCapsule = { capsule, allowEarly: false };
      renderCapsuleGate();
    } catch {
      showToast('文件读取失败，可能已损坏或格式不对');
    }
  }

  async function handleCapsuleLinkString(raw) {
    const text = String(raw || '').trim();
    if (!text) return;
    const match = text.match(/#?capsule=([A-Za-z0-9._-]+)/);
    const token = match ? match[1] : text;
    try {
      const capsule = await window.UnsentCrypto.decodeLinkCapsule(token);
      state.pendingCapsule = { capsule, allowEarly: false };
      switchView('open');
      renderCapsuleGate();
    } catch {
      showToast('胶囊链接格式不对或已截断');
    }
  }

  function renderCapsuleGate(errorText = '') {
    const pending = state.pendingCapsule;
    if (!pending) {
      els.capsuleGate.hidden = true;
      els.capsuleGate.innerHTML = '';
      return;
    }

    const { capsule, allowEarly } = pending;
    const left = capsule.unlockDate ? daysUntil(capsule.unlockDate) : 0;
    const timeLocked = left > 0 && !allowEarly;

    if (!timeLocked && !capsule.encrypted) {
      try {
        const letter = window.UnsentCrypto.decodePlainCapsule(capsule);
        openDecryptedCapsule(letter);
      } catch {
        showToast('胶囊正文解码失败');
      }
      return;
    }

    els.capsuleGate.hidden = false;
    const sealVisual = buildWaxSealSvg(capsule.seal || { color: 'cinnabar', emblem: 'snow' }, 62);

    if (timeLocked) {
      els.capsuleGate.innerHTML = `
        <div class="sealed-card">
          <div class="sheet-paper-grain" aria-hidden="true"></div>
          <div class="sealed-card-visual">
            ${sealVisual}
            ${buildPostmarkSvg(capsule.writtenDate, 'CAPSULE')}
          </div>
          <h2 class="sealed-to">致 ${escapeHtml(capsule.to || '未署名')}</h2>
          <p class="sealed-meta">写于 ${escapeHtml(capsule.writtenDate || '未知日期')} · 约定 ${escapeHtml(capsule.unlockDate)} 拆封（还差 ${left} 天）</p>
          <p class="sealed-note">还没到这封时间胶囊约定的拆封日期。</p>
          <div class="sealed-early">
            <span>如果要提前看，</span>
            <button type="button" class="text-btn is-danger" id="btn-capsule-early">现在拆开</button>
          </div>
        </div>
      `;
      $('btn-capsule-early').addEventListener('click', () => {
        state.pendingCapsule.allowEarly = true;
        renderCapsuleGate();
      });
      return;
    }

    els.capsuleGate.innerHTML = `
      <div class="sealed-card">
        <div class="sheet-paper-grain" aria-hidden="true"></div>
        <div class="sealed-card-visual">
          ${sealVisual}
          ${buildPostmarkSvg(capsule.writtenDate, 'LOCKED')}
        </div>
        <h2 class="sealed-to">致 ${escapeHtml(capsule.to || '未署名')}</h2>
        <p class="sealed-meta">写于 ${escapeHtml(capsule.writtenDate || '未知日期')}${capsule.unlockDate ? ` · 约定日 ${escapeHtml(capsule.unlockDate)}` : ''}</p>
        <p class="sealed-note">这封胶囊设了口令，输入口令即可在本地解密打开。</p>
        <form class="unlock-form" id="capsule-unlock-form">
          <input type="password" id="capsule-unlock-input" placeholder="输入拆封口令" autocomplete="off" required>
          <button type="submit" class="btn btn-primary">拆开</button>
        </form>
        ${errorText ? `<p class="unlock-error">${escapeHtml(errorText)}</p>` : ''}
      </div>
    `;

    const form = $('capsule-unlock-form');
    const input = $('capsule-unlock-input');
    input.focus();
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pass = input.value.trim();
      if (!pass) return;
      try {
        const letter = await window.UnsentCrypto.decryptCapsule(capsule, pass);
        openDecryptedCapsule(letter);
      } catch (err) {
        if (err && err.message === 'NO_SUBTLE') {
          renderCapsuleGate('当前环境无法调用浏览器解密接口，请在 HTTPS 或 localhost 下打开。');
        } else {
          renderCapsuleGate('口令不对，信封没能拆开。');
        }
      }
    });
  }

  function openDecryptedCapsule(letter) {
    state.pendingCapsule = null;
    els.capsuleGate.hidden = true;
    els.capsuleGate.innerHTML = '';
    if (window.location.hash.startsWith('#capsule=')) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    state.returnView = 'open';
    state.activeReading = { source: 'capsule', letter: normalizeLetter(letter) };
    state.readVerticalOverride = null;
    renderReadView();
    switchView('read');
  }

  function checkHashCapsule() {
    if (window.location.hash && window.location.hash.startsWith('#capsule=')) {
      handleCapsuleLinkString(window.location.hash);
    }
  }

  // 事件绑定

  function bindChipGroup(container, customRow, customInput, onChange) {
    container.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      container.querySelectorAll('.chip').forEach((c) => c.classList.remove('is-selected'));
      chip.classList.add('is-selected');
      const val = chip.dataset.days;
      const isCustom = val === 'custom';
      customRow.hidden = !isCustom;
      if (isCustom && !customInput.value) {
        customInput.value = addDaysYMD(14);
      }
      onChange(val);
    });
  }

  function bindEvents() {
    els.brandHome.addEventListener('click', (e) => {
      e.preventDefault();
      switchView('write');
    });

    els.navBtns.forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // 书桌氛围浮层
    els.btnAmbientToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = els.ambientPopover.hidden;
      els.ambientPopover.hidden = !willOpen;
      els.btnAmbientToggle.setAttribute('aria-expanded', String(willOpen));
    });

    document.addEventListener('click', (e) => {
      if (!els.ambientPopover.hidden && !e.target.closest('.ambient-wrap')) {
        els.ambientPopover.hidden = true;
        els.btnAmbientToggle.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !els.ambientPopover.hidden) {
        els.ambientPopover.hidden = true;
        els.btnAmbientToggle.setAttribute('aria-expanded', 'false');
      }
    });

    els.paperChoices.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-paper]');
      if (!btn) return;
      state.prefs.paper = btn.dataset.paper;
      savePrefs();
      applyPreferencesUI();
    });

    els.soundChoices.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sound]');
      if (!btn) return;
      state.soundMode = btn.dataset.sound;
      els.soundChoices.querySelectorAll('[data-sound]').forEach((b) => {
        b.classList.toggle('is-selected', b.dataset.sound === state.soundMode);
      });
      window.UnsentAudio.setMode(state.soundMode);
      updateAmbientDot();
    });

    els.togglePenSound.addEventListener('change', () => {
      state.prefs.penSound = els.togglePenSound.checked;
      savePrefs();
      window.UnsentAudio.setPenSound(state.prefs.penSound);
      updateAmbientDot();
    });

    els.toggleSnow.addEventListener('change', () => {
      state.prefs.snow = els.toggleSnow.checked;
      savePrefs();
      toggleSnowLoop(state.prefs.snow);
      updateAmbientDot();
    });

    window.addEventListener('resize', () => {
      if (state.prefs.snow) resizeSnow();
    });

    // 格线、竖排、天气
    els.rulingBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.prefs.ruling = btn.dataset.ruling;
        savePrefs();
        applyPreferencesUI();
      });
    });

    els.btnVerticalToggle.addEventListener('click', () => {
      state.prefs.vertical = !state.prefs.vertical;
      savePrefs();
      applyPreferencesUI();
    });

    els.weatherBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.weather-btn');
      if (!btn) return;
      const w = btn.dataset.weather;
      state.weather = state.weather === w ? '' : w;
      syncWeatherUI();
      saveDraft();
    });

    // 写信输入
    [els.inputTo, els.inputBody, els.inputFrom, els.inputDate].forEach((input) => {
      input.addEventListener('input', () => {
        updateWordCount();
        autoResizeBody();
        saveDraft();
      });
    });

    els.inputBody.addEventListener('keydown', (e) => {
      if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') {
        window.UnsentAudio.playPenStroke();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (!els.inputBody.value.trim()) {
          showToast('信纸还是空的');
          return;
        }
        closePanels();
        els.panelSeal.hidden = false;
        updateSealHint();
        requestAnimationFrame(() => els.panelSeal.scrollIntoView({ behavior: 'smooth', block: 'end' }));
      }
    });

    // 面板切换
    els.btnSealToggle.addEventListener('click', () => {
      const willOpen = els.panelSeal.hidden;
      closePanels();
      els.panelSeal.hidden = !willOpen;
      if (willOpen) {
        updateSealHint();
        requestAnimationFrame(() => els.panelSeal.scrollIntoView({ behavior: 'smooth', block: 'end' }));
      }
    });

    els.btnCapsuleToggle.addEventListener('click', () => {
      const willOpen = els.panelCapsule.hidden;
      closePanels();
      els.panelCapsule.hidden = !willOpen;
      if (willOpen) {
        updateCapsuleHint();
        requestAnimationFrame(() => els.panelCapsule.scrollIntoView({ behavior: 'smooth', block: 'end' }));
      }
    });

    els.btnEditorPoster.addEventListener('click', () => {
      const draft = getCurrentLetterDraft();
      if (!draft) return;
      window.UnsentPoster.renderLetterPoster(draft, {
        paper: state.prefs.paper,
        vertical: state.prefs.vertical
      });
      showToast('高清信笺图已生成');
    });

    document.querySelectorAll('[data-close-panel]').forEach((btn) => {
      btn.addEventListener('click', closePanels);
    });

    // 烧掉流程
    els.btnBurn.addEventListener('click', () => {
      if (!els.inputBody.value.trim() && !els.inputTo.value.trim()) {
        showToast('纸上还没写字');
        return;
      }
      const willOpen = els.burnConfirmBar.hidden;
      closePanels();
      els.burnConfirmBar.hidden = !willOpen;
      if (willOpen) {
        requestAnimationFrame(() => els.burnConfirmBar.scrollIntoView({ behavior: 'smooth', block: 'end' }));
      }
    });

    els.btnBurnCancel.addEventListener('click', () => {
      els.burnConfirmBar.hidden = true;
    });

    els.btnBurnConfirm.addEventListener('click', () => {
      const keepAsh = els.burnKeepAsh.checked;
      closePanels();
      runBurnEffect(keepAsh);
    });

    els.btnNewSheet.addEventListener('click', () => resetBurnState(true));

    // 日期与火漆选择
    bindChipGroup(els.sealPresets, els.sealCustomRow, els.sealUnlockDate, (val) => {
      state.sealDays = val;
      updateSealHint();
    });

    bindChipGroup(els.capsulePresets, els.capsuleCustomRow, els.capsuleUnlockDate, (val) => {
      state.capsuleDays = val;
      updateCapsuleHint();
    });

    [els.sealWaxColors, els.capsuleWaxColors].forEach((box) => {
      box.addEventListener('click', (e) => {
        const sw = e.target.closest('[data-wax-color]');
        if (!sw) return;
        state.wax.color = sw.dataset.waxColor;
        renderWaxControls();
      });
    });

    els.sealWaxEmblems.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-wax-emblem]');
      if (!chip) return;
      state.wax.emblem = chip.dataset.waxEmblem;
      state.wax.char = '';
      els.sealWaxChar.value = '';
      renderWaxControls();
    });

    els.sealWaxChar.addEventListener('input', () => {
      state.wax.char = els.sealWaxChar.value.trim().slice(0, 1);
      renderWaxControls();
    });

    els.sealUnlockDate.addEventListener('input', updateSealHint);
    els.capsuleUnlockDate.addEventListener('input', updateCapsuleHint);
    els.capsulePassphrase.addEventListener('input', updateCapsuleHint);

    els.btnSealConfirm.addEventListener('click', sealToDrawer);
    els.btnCapsuleLink.addEventListener('click', () => exportCapsuleFromEditor(true));
    els.btnCapsuleExport.addEventListener('click', () => exportCapsuleFromEditor(false));

    // 抽屉交互
    els.layoutBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.drawerLayout = btn.dataset.layout;
        els.layoutBtns.forEach((b) => b.classList.toggle('is-selected', b.dataset.layout === state.drawerLayout));
        renderDrawer();
      });
    });

    els.drawerFilters.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      state.drawerFilter = btn.dataset.filter;
      els.drawerFilters.querySelectorAll('[data-filter]').forEach((b) => {
        b.classList.toggle('is-selected', b.dataset.filter === state.drawerFilter);
      });
      renderDrawer();
    });

    els.drawerSearch.addEventListener('input', () => {
      state.drawerSearch = els.drawerSearch.value;
      renderDrawer();
    });

    els.envelopeList.addEventListener('click', (e) => {
      const starBtn = e.target.closest('[data-star-id]');
      if (starBtn) {
        e.stopPropagation();
        const item = state.letters.find((l) => l.id === starBtn.dataset.starId);
        if (item) {
          item.starred = !item.starred;
          saveLetters();
          renderDrawer();
        }
        return;
      }
      const card = e.target.closest('[data-open-id]');
      if (card) openLetterFromDrawer(card.dataset.openId);
    });

    els.envelopeList.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const card = e.target.closest('[data-open-id]');
        if (card) {
          e.preventDefault();
          openLetterFromDrawer(card.dataset.openId);
        }
      }
    });

    els.btnGoWrite.addEventListener('click', () => switchView('write'));
    els.btnReadSample.addEventListener('click', openSampleLetter);
    els.btnBackupExport.addEventListener('click', exportBackup);
    els.inputBackupImport.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) importBackup(file);
      e.target.value = '';
    });

    els.btnClearAshes.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      state.ashes = [];
      saveAshes();
      renderAshLog();
      showToast('已清空灰烬记');
    });

    els.btnReadBack.addEventListener('click', () => switchView(state.returnView));

    // 拆封文件与粘贴链接
    els.dropzone.addEventListener('click', () => els.inputCapsuleFile.click());
    els.dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        els.inputCapsuleFile.click();
      }
    });
    els.inputCapsuleFile.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleCapsuleFile(file);
      e.target.value = '';
    });

    ['dragenter', 'dragover'].forEach((evt) => {
      els.dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.dropzone.classList.add('is-dragover');
      });
    });

    ['dragleave', 'drop'].forEach((evt) => {
      els.dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.dropzone.classList.remove('is-dragover');
      });
    });

    els.dropzone.addEventListener('drop', (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleCapsuleFile(file);
    });

    els.linkOpenForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleCapsuleLinkString(els.inputCapsuleLink.value);
      els.inputCapsuleLink.value = '';
    });

    window.addEventListener('hashchange', checkHashCapsule);
  }

  function init() {
    loadStorage();
    restoreDraft();
    applyPreferencesUI();
    syncWeatherUI();
    renderWaxControls();
    updateWordCount();
    updateDrawerCount();
    els.sealUnlockDate.min = todayYMD();
    els.capsuleUnlockDate.min = todayYMD();
    bindEvents();
    checkHashCapsule();
  }

  init();
})();
