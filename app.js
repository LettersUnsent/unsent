(() => {
  'use strict';

  const STORAGE_LETTERS = 'unsent.letters.v1';
  const STORAGE_DRAFT = 'unsent.draft.v1';
  const STORAGE_PREFS = 'unsent.prefs.v1';
  const CAPSULE_FORMAT = 'unsent-letter';

  const SAMPLE_LETTER = {
    id: 'sample-winter-letter',
    to: '明年冬天的自己',
    body: [
      '下午写完页面顺手试了一下抽屉功能，干脆留一封示例信在这里。',
      '平时挺常遇到那种话打到一半又删掉的时候，拿张本地信纸装着，不想留就烧掉，想过阵子再看就折起来。',
      '',
      '明年冬天要是再翻到这页，希望那时候比今年从容一点。'
    ].join('\n'),
    from: '去年的我',
    writtenDate: '2026-12-26',
    unlockDate: null,
    createdAt: '2026-12-26T20:00:00',
    isSample: true
  };

  const state = {
    view: 'write',
    returnView: 'drawer',
    letters: [],
    prefs: { lined: true },
    sealDays: '0',
    capsuleDays: '30',
    burnConfirmTimer: null,
    activeReading: null,
    pendingCapsule: null
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    brandHome: $('brand-home'),
    navBtns: document.querySelectorAll('.nav-btn'),
    drawerCount: $('drawer-count'),
    views: {
      write: $('view-write'),
      drawer: $('view-drawer'),
      open: $('view-open'),
      read: $('view-read')
    },
    sheet: $('letter-sheet'),
    burnCanvas: $('burn-canvas'),
    ashNote: $('ash-note'),
    deskFootnote: $('desk-footnote'),
    btnNewSheet: $('btn-new-sheet'),
    inputTo: $('input-to'),
    inputBody: $('input-body'),
    inputFrom: $('input-from'),
    inputDate: $('input-date'),
    toggleLines: $('toggle-lines'),
    wordCount: $('word-count'),
    btnSealToggle: $('btn-seal-toggle'),
    btnCapsuleToggle: $('btn-capsule-toggle'),
    btnBurn: $('btn-burn'),
    panelSeal: $('panel-seal'),
    sealPresets: $('seal-presets'),
    sealCustomRow: $('seal-custom-row'),
    sealUnlockDate: $('seal-unlock-date'),
    sealHint: $('seal-hint'),
    btnSealConfirm: $('btn-seal-confirm'),
    panelCapsule: $('panel-capsule'),
    capsulePresets: $('capsule-presets'),
    capsuleCustomRow: $('capsule-custom-row'),
    capsuleUnlockDate: $('capsule-unlock-date'),
    capsulePassphrase: $('capsule-passphrase'),
    capsuleHint: $('capsule-hint'),
    btnCapsuleExport: $('btn-capsule-export'),
    drawerSummary: $('drawer-summary'),
    envelopeList: $('envelope-list'),
    emptyDrawer: $('empty-drawer'),
    btnGoWrite: $('btn-go-write'),
    btnReadSample: $('btn-read-sample'),
    btnBackupExport: $('btn-backup-export'),
    inputBackupImport: $('input-backup-import'),
    dropzone: $('dropzone'),
    inputCapsuleFile: $('input-capsule-file'),
    capsuleGate: $('capsule-gate'),
    btnReadBack: $('btn-read-back'),
    readActions: $('read-actions'),
    readContainer: $('read-container'),
    toast: $('toast')
  };

  // 按本地日历天解析，直接用 new Date("YYYY-MM-DD") 会按 UTC 算，某些时区会差一天

  function todayYMD() {
    const now = new Date();
    return formatYMD(now);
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

  // 编码与加密，直接用浏览器自带的 Web Crypto

  function bytesToBase64(bytes) {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function base64ToBytes(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function encodeUTF8Base64(text) {
    return bytesToBase64(new TextEncoder().encode(text));
  }

  function decodeUTF8Base64(b64) {
    return new TextDecoder().decode(base64ToBytes(b64));
  }

  async function deriveAesKey(passphrase, salt) {
    const rawKey = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(passphrase),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
      rawKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptText(plainText, passphrase) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('NO_SUBTLE');
    }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKey(passphrase, salt);
    const cipherBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(plainText)
    );
    return {
      alg: 'AES-GCM',
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      data: bytesToBase64(new Uint8Array(cipherBuf))
    };
  }

  async function decryptText(payload, passphrase) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('NO_SUBTLE');
    }
    const salt = base64ToBytes(payload.salt);
    const iv = base64ToBytes(payload.iv);
    const data = base64ToBytes(payload.data);
    const key = await deriveAesKey(passphrase, salt);
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      data
    );
    return new TextDecoder().decode(plainBuf);
  }

  // 本地读写与小工具

  function loadStorage() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_LETTERS) || '[]');
      state.letters = Array.isArray(saved) ? saved : [];
    } catch {
      state.letters = [];
    }

    try {
      const prefs = JSON.parse(localStorage.getItem(STORAGE_PREFS) || '{}');
      state.prefs.lined = prefs.lined !== false;
    } catch {
      state.prefs.lined = true;
    }
  }

  function saveLetters() {
    localStorage.setItem(STORAGE_LETTERS, JSON.stringify(state.letters));
    updateDrawerCount();
  }

  function savePrefs() {
    localStorage.setItem(STORAGE_PREFS, JSON.stringify(state.prefs));
  }

  function saveDraft() {
    const draft = {
      to: els.inputTo.value,
      body: els.inputBody.value,
      from: els.inputFrom.value,
      writtenDate: els.inputDate.value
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
    } catch {
      // 草稿损坏就直接按空纸处理
    }
  }

  function clearEditor() {
    els.inputTo.value = '';
    els.inputBody.value = '';
    els.inputFrom.value = '';
    els.inputDate.value = todayYMD();
    localStorage.removeItem(STORAGE_DRAFT);
    updateWordCount();
    closePanels();
  }

  function countChars(text) {
    return text.replace(/\s+/g, '').length;
  }

  function updateWordCount() {
    els.wordCount.textContent = `${countChars(els.inputBody.value)} 字`;
  }

  function updateDrawerCount() {
    els.drawerCount.textContent = String(state.letters.length);
  }

  function applyPaperLines() {
    els.sheet.classList.toggle('is-lined', state.prefs.lined);
    els.toggleLines.textContent = state.prefs.lined ? '无格纸' : '横格纸';
  }

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, 2400);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function makeId() {
    if (window.crypto && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().slice(0, 12);
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function buildPostmarkSvg(dateText, label = 'UNSENT POST') {
    const safeDate = escapeHtml(formatStampDate(dateText));
    const safeLabel = escapeHtml(label);
    return `
      <svg class="postmark" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="44" fill="none" stroke="#9e3a2e" stroke-width="1.8" stroke-dasharray="1.5 0.8"/>
        <circle cx="50" cy="50" r="36" fill="none" stroke="#9e3a2e" stroke-width="1"/>
        <line x1="16" y1="39" x2="84" y2="39" stroke="#9e3a2e" stroke-width="0.9"/>
        <line x1="16" y1="61" x2="84" y2="61" stroke="#9e3a2e" stroke-width="0.9"/>
        <text x="50" y="31" text-anchor="middle" fill="#9e3a2e" font-family="monospace" font-size="7.5" letter-spacing="1.2">${safeLabel}</text>
        <text x="50" y="53.5" text-anchor="middle" fill="#9e3a2e" font-family="monospace" font-size="10.5" font-weight="600" letter-spacing="0.6">${safeDate}</text>
        <text x="50" y="74" text-anchor="middle" fill="#9e3a2e" font-family="serif" font-size="8.5" letter-spacing="2">未寄出</text>
      </svg>
    `;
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

  // 写信与面板逻辑

  function closePanels() {
    els.panelSeal.hidden = true;
    els.panelCapsule.hidden = true;
  }

  function resolveUnlockDate(daysChoice, customInput) {
    if (daysChoice === '0') return null;
    if (daysChoice === 'custom') {
      return customInput.value || null;
    }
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
    if (left <= 0) {
      els.sealHint.textContent = `设在 ${unlock}，存进去后立即可看。`;
    } else {
      els.sealHint.textContent = `信会封存到 ${unlock}（还差 ${left} 天）。`;
    }
  }

  function updateCapsuleHint() {
    const unlock = resolveUnlockDate(state.capsuleDays, els.capsuleUnlockDate);
    const hasPass = els.capsulePassphrase.value.trim().length > 0;
    const parts = [];
    if (unlock && daysUntil(unlock) > 0) {
      parts.push(`约定 ${unlock} 后拆封`);
    } else {
      parts.push('不限拆封日期');
    }
    if (hasPass) {
      parts.push('带口令加密');
    } else {
      parts.push('未设口令');
    }
    els.capsuleHint.textContent = `${parts.join('，')}。导出的 .unsent 文件可本地留存或发给别人。`;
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
      writtenDate: els.inputDate.value || todayYMD()
    };
  }

  function sealToDrawer() {
    const draft = getCurrentLetterDraft();
    if (!draft) return;

    const unlockDate = resolveUnlockDate(state.sealDays, els.sealUnlockDate);
    const letter = {
      id: makeId(),
      ...draft,
      unlockDate,
      openedEarly: false,
      createdAt: new Date().toISOString()
    };

    state.letters.unshift(letter);
    saveLetters();
    clearEditor();

    if (unlockDate && daysUntil(unlockDate) > 0) {
      showToast(`已封存，约定 ${unlockDate} 拆封`);
    } else {
      showToast('已折好放进抽屉');
    }
    switchView('drawer');
  }

  async function buildCapsuleJson(letter, unlockDate, passphrase) {
    const inner = JSON.stringify({
      to: letter.to,
      body: letter.body,
      from: letter.from,
      writtenDate: letter.writtenDate
    });

    const capsule = {
      format: CAPSULE_FORMAT,
      version: 1,
      to: letter.to,
      writtenDate: letter.writtenDate,
      unlockDate: unlockDate || null,
      createdAt: new Date().toISOString(),
      encrypted: Boolean(passphrase)
    };

    if (passphrase) {
      capsule.crypto = await encryptText(inner, passphrase);
    } else {
      capsule.payload = encodeUTF8Base64(inner);
    }
    return JSON.stringify(capsule, null, 2);
  }

  async function exportFromEditor() {
    const draft = getCurrentLetterDraft();
    if (!draft) return;

    const unlockDate = resolveUnlockDate(state.capsuleDays, els.capsuleUnlockDate);
    const passphrase = els.capsulePassphrase.value.trim();

    try {
      const json = await buildCapsuleJson(draft, unlockDate, passphrase);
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

  // 烧掉动画：焦边余烬加纸灰飘散

  function resetBurnState(focusBody = true) {
    clearTimeout(state.burnConfirmTimer);
    els.btnBurn.classList.remove('is-confirming');
    els.btnBurn.textContent = '烧掉';
    els.sheet.classList.remove('is-burning');
    els.ashNote.hidden = true;
    els.deskFootnote.hidden = false;
    const ctx = els.burnCanvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, els.burnCanvas.width, els.burnCanvas.height);
    if (focusBody) els.inputBody.focus();
  }

  function handleBurnClick() {
    const hasContent = els.inputBody.value.trim() || els.inputTo.value.trim();
    if (!hasContent) {
      showToast('纸上还没写字');
      return;
    }

    if (!els.btnBurn.classList.contains('is-confirming')) {
      els.btnBurn.classList.add('is-confirming');
      els.btnBurn.textContent = '确定烧掉？';
      clearTimeout(state.burnConfirmTimer);
      state.burnConfirmTimer = setTimeout(() => {
        els.btnBurn.classList.remove('is-confirming');
        els.btnBurn.textContent = '烧掉';
      }, 3600);
      return;
    }

    clearTimeout(state.burnConfirmTimer);
    els.btnBurn.classList.remove('is-confirming');
    els.btnBurn.textContent = '烧掉';
    closePanels();
    runBurnEffect();
  }

  function runBurnEffect() {
    const rect = els.sheet.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const canvas = els.burnCanvas;
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    els.sheet.classList.add('is-burning');

    const w = rect.width;
    const h = rect.height;
    const particles = [];
    const total = 90;

    for (let i = 0; i < total; i++) {
      const progressBias = Math.random();
      particles.push({
        x: w * (0.15 + progressBias * 0.82),
        y: h * (0.2 + Math.random() * 0.76),
        vx: -0.45 - Math.random() * 1.1,
        vy: -0.8 - Math.random() * 1.6,
        size: 1.5 + Math.random() * 3.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.08,
        delay: (1 - progressBias) * 320 + Math.random() * 180,
        life: 650 + Math.random() * 550,
        ember: Math.random() < 0.24
      });
    }

    const start = performance.now();
    const duration = 1280;

    function frame(now) {
      const elapsed = now - start;
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        const age = elapsed - p.delay;
        if (age < 0 || age > p.life) continue;
        const t = age / p.life;
        const px = p.x + p.vx * (age / 16) + Math.sin(age * 0.008 + p.rot) * 4;
        const py = p.y + p.vy * (age / 16);
        const alpha = (1 - t) * 0.78;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.rot + p.vrot * (age / 16));
        if (p.ember && t < 0.38) {
          ctx.fillStyle = `rgba(176, 62, 42, ${alpha})`;
        } else {
          ctx.fillStyle = `rgba(54, 49, 43, ${alpha * 0.85})`;
        }
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
        ctx.restore();
      }

      if (elapsed < duration) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, w, h);
        clearEditor();
        els.deskFootnote.hidden = true;
        els.ashNote.hidden = false;
      }
    }

    requestAnimationFrame(frame);
  }

  // 抽屉列表与备份

  function isLetterLocked(letter) {
    if (!letter.unlockDate || letter.openedEarly) return false;
    return daysUntil(letter.unlockDate) > 0;
  }

  function renderDrawer() {
    const list = state.letters;
    updateDrawerCount();

    if (list.length === 0) {
      els.drawerSummary.textContent = '抽屉里还没有信。';
      els.envelopeList.innerHTML = '';
      els.emptyDrawer.hidden = false;
      return;
    }

    els.emptyDrawer.hidden = true;
    const lockedCount = list.filter(isLetterLocked).length;
    els.drawerSummary.textContent =
      lockedCount > 0
        ? `抽屉里有 ${list.length} 封信，其中 ${lockedCount} 封还没到拆封日期。`
        : `抽屉里有 ${list.length} 封信，都可以随时翻看。`;

    els.envelopeList.innerHTML = list
      .map((letter) => {
        const locked = isLetterLocked(letter);
        const left = locked ? daysUntil(letter.unlockDate) : 0;
        const preview = locked
          ? `封口中，约定 ${letter.unlockDate} 拆封`
          : letter.body.replace(/\s+/g, ' ').slice(0, 56);
        const badge = locked
          ? `<span class="badge badge-sealed">还差 ${left} 天</span>`
          : `<span class="badge">${countChars(letter.body)} 字</span>`;

        return `
          <button type="button" class="envelope ${locked ? 'is-locked' : ''}" data-open-id="${escapeHtml(letter.id)}">
            <div class="envelope-main">
              <p class="envelope-to">致 ${escapeHtml(letter.to)}</p>
              <p class="envelope-preview">${escapeHtml(preview)}</p>
            </div>
            <div class="envelope-meta">
              <span class="envelope-date">${escapeHtml(letter.writtenDate)}</span>
              ${badge}
            </div>
          </button>
        `;
      })
      .join('');
  }

  function exportBackup() {
    if (state.letters.length === 0) {
      showToast('抽屉是空的，暂时没有可备份的内容');
      return;
    }
    const payload = {
      format: 'unsent-drawer-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      letters: state.letters
    };
    const filename = `unsent-backup-${todayYMD().replace(/-/g, '')}.json`;
    downloadFile(filename, JSON.stringify(payload, null, 2));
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

      for (const item of incoming) {
        if (!item || typeof item.body !== 'string') continue;
        const id = typeof item.id === 'string' && !existingIds.has(item.id) ? item.id : makeId();
        existingIds.add(id);
        state.letters.push({
          id,
          to: typeof item.to === 'string' && item.to.trim() ? item.to : '给未来的自己',
          body: item.body,
          from: typeof item.from === 'string' ? item.from : '',
          writtenDate: item.writtenDate || todayYMD(),
          unlockDate: item.unlockDate || null,
          openedEarly: Boolean(item.openedEarly),
          createdAt: item.createdAt || new Date().toISOString()
        });
        added++;
      }

      state.letters.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      saveLetters();
      renderDrawer();
      showToast(added > 0 ? `已导入 ${added} 封信` : '没有找到新的信件');
    } catch {
      showToast('备份文件解析失败');
    }
  }

  // 阅读视图

  function openLetterFromDrawer(id) {
    const letter = state.letters.find((item) => item.id === id);
    if (!letter) return;
    state.returnView = 'drawer';
    state.activeReading = { source: 'drawer', letter };
    renderReadView();
    switchView('read');
  }

  function openSampleLetter() {
    state.returnView = 'drawer';
    state.activeReading = { source: 'sample', letter: SAMPLE_LETTER };
    renderReadView();
    switchView('read');
  }

  function renderReadView() {
    const current = state.activeReading;
    if (!current) return;
    const { source, letter } = current;

    if (source === 'drawer' && isLetterLocked(letter)) {
      const left = daysUntil(letter.unlockDate);
      els.readActions.innerHTML = `<button type="button" class="text-btn is-danger" id="btn-delete-letter">移出抽屉</button>`;
      els.readContainer.innerHTML = `
        <div class="sealed-card">
          ${buildPostmarkSvg(letter.writtenDate, 'SEALED')}
          <h2 class="sealed-to">致 ${escapeHtml(letter.to)}</h2>
          <p class="sealed-meta">写于 ${escapeHtml(letter.writtenDate)} · 约定 ${escapeHtml(letter.unlockDate)} 拆封（还差 ${left} 天）</p>
          <p class="sealed-note">这封信还没到当初约好的日子，暂时封在信封里。</p>
          <div class="sealed-early">
            <span>如果今天实在想看，也可以</span>
            <button type="button" class="text-btn is-danger" id="btn-open-early">现在提前拆开</button>
          </div>
        </div>
      `;

      const btnEarly = $('btn-open-early');
      if (btnEarly) {
        btnEarly.addEventListener('click', () => {
          letter.openedEarly = true;
          saveLetters();
          renderReadView();
          showToast('信封已拆开');
        });
      }
      bindDeleteButton(letter.id);
      return;
    }

    const actionParts = [];
    if (source === 'capsule') {
      actionParts.push(`<button type="button" class="text-btn" id="btn-save-capsule-to-drawer">收入抽屉</button>`);
    }
    if (source !== 'sample') {
      actionParts.push(`<button type="button" class="text-btn" id="btn-export-this">导出 .unsent</button>`);
    }
    actionParts.push(`<button type="button" class="text-btn" id="btn-print-letter">打印信纸</button>`);
    if (source === 'drawer') {
      actionParts.push(`<button type="button" class="text-btn is-danger" id="btn-delete-letter">删掉</button>`);
    }
    els.readActions.innerHTML = actionParts.join('<span class="meta-dot" aria-hidden="true">·</span>');

    const tagNote =
      source === 'sample'
        ? '<div class="read-tag">示例信件，不会写入你的抽屉</div>'
        : letter.unlockDate
          ? `<div class="read-tag">原定拆封日：${escapeHtml(letter.unlockDate)}</div>`
          : '';

    els.readContainer.innerHTML = `
      <article class="read-sheet">
        <div class="read-stamp">${buildPostmarkSvg(letter.writtenDate)}</div>
        <h2 class="read-to">致 ${escapeHtml(letter.to)}：</h2>
        <div class="read-body">${escapeHtml(letter.body)}</div>
        <div class="read-foot">
          ${letter.from ? `<span>${escapeHtml(letter.from)}</span>` : ''}
          <span class="read-date">${escapeHtml(letter.writtenDate)}</span>
          ${tagNote}
        </div>
      </article>
    `;

    const btnPrint = $('btn-print-letter');
    if (btnPrint) {
      btnPrint.addEventListener('click', () => window.print());
    }

    const btnExport = $('btn-export-this');
    if (btnExport) {
      btnExport.addEventListener('click', async () => {
        const json = await buildCapsuleJson(letter, letter.unlockDate, '');
        const stamp = (letter.writtenDate || todayYMD()).replace(/-/g, '');
        const filename = `unsent-${stamp}-${makeId().slice(0, 4)}.unsent`;
        downloadFile(filename, json);
        showToast(`已导出 ${filename}`);
      });
    }

    const btnSaveToDrawer = $('btn-save-capsule-to-drawer');
    if (btnSaveToDrawer) {
      btnSaveToDrawer.addEventListener('click', () => {
        state.letters.unshift({
          id: makeId(),
          to: letter.to,
          body: letter.body,
          from: letter.from,
          writtenDate: letter.writtenDate,
          unlockDate: letter.unlockDate || null,
          openedEarly: true,
          createdAt: new Date().toISOString()
        });
        saveLetters();
        btnSaveToDrawer.disabled = true;
        btnSaveToDrawer.textContent = '已收入抽屉';
        showToast('已存入本地抽屉');
      });
    }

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

  // 拆封 .unsent 胶囊文件

  async function handleCapsuleFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const capsule = JSON.parse(text);
      if (!capsule || capsule.format !== CAPSULE_FORMAT) {
        showToast('这不是一个有效的 .unsent 胶囊文件');
        return;
      }
      state.pendingCapsule = { capsule, allowEarly: false };
      renderCapsuleGate();
    } catch {
      showToast('文件读取失败，可能已损坏或格式不对');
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

    // 既没到时间限制、又没设口令，直接展开阅读
    if (!timeLocked && !capsule.encrypted) {
      openPlainCapsule(capsule);
      return;
    }

    els.capsuleGate.hidden = false;

    if (timeLocked) {
      els.capsuleGate.innerHTML = `
        <div class="sealed-card">
          ${buildPostmarkSvg(capsule.writtenDate, 'CAPSULE')}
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

    // 需要口令解密
    els.capsuleGate.innerHTML = `
      <div class="sealed-card">
        ${buildPostmarkSvg(capsule.writtenDate, 'LOCKED')}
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
        const plainJson = await decryptText(capsule.crypto, pass);
        const letter = JSON.parse(plainJson);
        openDecryptedCapsule(letter, capsule.unlockDate);
      } catch (err) {
        if (err && err.message === 'NO_SUBTLE') {
          renderCapsuleGate('当前环境无法调用浏览器解密接口，请在 HTTPS 或 localhost 下打开。');
        } else {
          renderCapsuleGate('口令不对，信封没能拆开。');
        }
      }
    });
  }

  function openPlainCapsule(capsule) {
    try {
      const decoded = JSON.parse(decodeUTF8Base64(capsule.payload));
      openDecryptedCapsule(decoded, capsule.unlockDate);
    } catch {
      showToast('胶囊正文解码失败');
    }
  }

  function openDecryptedCapsule(letter, unlockDate) {
    state.pendingCapsule = null;
    els.capsuleGate.hidden = true;
    els.capsuleGate.innerHTML = '';
    state.returnView = 'open';
    state.activeReading = {
      source: 'capsule',
      letter: {
        to: letter.to || '未署名',
        body: letter.body || '',
        from: letter.from || '',
        writtenDate: letter.writtenDate || todayYMD(),
        unlockDate: unlockDate || null
      }
    };
    renderReadView();
    switchView('read');
  }

  // 事件绑定与初始化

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

    els.toggleLines.addEventListener('click', () => {
      state.prefs.lined = !state.prefs.lined;
      savePrefs();
      applyPaperLines();
    });

    [els.inputTo, els.inputBody, els.inputFrom, els.inputDate].forEach((input) => {
      input.addEventListener('input', () => {
        updateWordCount();
        saveDraft();
      });
    });

    els.inputBody.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (!els.inputBody.value.trim()) {
          showToast('信纸还是空的');
          return;
        }
        els.panelCapsule.hidden = true;
        els.panelSeal.hidden = false;
        updateSealHint();
        els.panelSeal.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    els.btnSealToggle.addEventListener('click', () => {
      const willOpen = els.panelSeal.hidden;
      closePanels();
      els.panelSeal.hidden = !willOpen;
      if (willOpen) {
        updateSealHint();
        els.panelSeal.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    els.btnCapsuleToggle.addEventListener('click', () => {
      const willOpen = els.panelCapsule.hidden;
      closePanels();
      els.panelCapsule.hidden = !willOpen;
      if (willOpen) {
        updateCapsuleHint();
        els.panelCapsule.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    document.querySelectorAll('[data-close-panel]').forEach((btn) => {
      btn.addEventListener('click', closePanels);
    });

    bindChipGroup(els.sealPresets, els.sealCustomRow, els.sealUnlockDate, (val) => {
      state.sealDays = val;
      updateSealHint();
    });

    bindChipGroup(els.capsulePresets, els.capsuleCustomRow, els.capsuleUnlockDate, (val) => {
      state.capsuleDays = val;
      updateCapsuleHint();
    });

    els.sealUnlockDate.addEventListener('input', updateSealHint);
    els.capsuleUnlockDate.addEventListener('input', updateCapsuleHint);
    els.capsulePassphrase.addEventListener('input', updateCapsuleHint);

    els.btnSealConfirm.addEventListener('click', sealToDrawer);
    els.btnCapsuleExport.addEventListener('click', exportFromEditor);
    els.btnBurn.addEventListener('click', handleBurnClick);
    els.btnNewSheet.addEventListener('click', () => resetBurnState(true));

    els.envelopeList.addEventListener('click', (e) => {
      const card = e.target.closest('[data-open-id]');
      if (!card) return;
      openLetterFromDrawer(card.dataset.openId);
    });

    els.btnGoWrite.addEventListener('click', () => switchView('write'));
    els.btnReadSample.addEventListener('click', openSampleLetter);
    els.btnBackupExport.addEventListener('click', exportBackup);
    els.inputBackupImport.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) importBackup(file);
      e.target.value = '';
    });

    els.btnReadBack.addEventListener('click', () => switchView(state.returnView));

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
  }

  function init() {
    loadStorage();
    restoreDraft();
    applyPaperLines();
    updateWordCount();
    updateDrawerCount();
    els.sealUnlockDate.min = todayYMD();
    els.capsuleUnlockDate.min = todayYMD();
    bindEvents();
  }

  init();
})();
