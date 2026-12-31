/* PATEEEZ V2.1.0 Open-Source Flagship HUD — Bilingual EN/VN, Multi-Brain (Web 0đ + Ollama + Cloud SSE),
 * /Slash + Community Skills/, Custom Hotkey Recorder, 0.3s Alt+Q Polish, Live Voice Timer Pill & Rich Markdown 2.0
 */
(() => {
  const I18N = window.PTZ_I18N;

  const hudRoot = document.getElementById('hud-root');
  const commandBar = document.getElementById('command-bar');
  const upperPanel = document.getElementById('upper-panel');
  const panelTitle = document.getElementById('panel-title');
  const btnLangToggle = document.getElementById('btn-lang-toggle');
  const btnRefreshModels = document.getElementById('btn-refresh-models');
  const btnNew = document.getElementById('btn-new');
  const btnCollapsePanel = document.getElementById('btn-collapse-panel');

  const paneOnboard = document.getElementById('pane-onboard');
  const paneModels = document.getElementById('pane-models');
  const paneChat = document.getElementById('pane-chat');
  const paneSettings = document.getElementById('pane-settings');

  // Slash Menu, Context Strip & 26px Squad Bot Picker Pill
  const slashMenu = document.getElementById('slash-menu');
  const squadBar = document.getElementById('squad-bar');
  const btnSquadAdd = document.getElementById('btn-squad-add');
  const btnSqBanter = document.getElementById('btn-sq-banter');
  const btnSqStream = document.getElementById('btn-sq-stream');
  const btnSqAvoid = document.getElementById('btn-sq-avoid');
  const btnSqDemoHit = document.getElementById('btn-sq-demo-hit');
  const btnSqDemoOrbit = document.getElementById('btn-sq-demo-orbit');
  const btnSqDemoGravity = document.getElementById('btn-sq-demo-gravity');
  const btnSqDemoFlyby = document.getElementById('btn-sq-demo-flyby');
  const btnSqDemoTrain = document.getElementById('btn-sq-demo-train');
  const btnSqDemoScatter = document.getElementById('btn-sq-demo-scatter');
  const btnSqDemoBrand = document.getElementById('btn-sq-demo-brand');
  const btnSqDemoDock = document.getElementById('btn-sq-demo-dock');
  const squadRosterList = document.getElementById('squad-roster-list');
  const squadWarnMsg = document.getElementById('squad-warn-msg');
  const squadEditor = document.getElementById('squad-editor');
  const sqEdTitle = document.getElementById('sq-ed-title');
  const btnSqEdClose = document.getElementById('btn-sq-ed-close');
  const sqEdName = document.getElementById('sq-ed-name');
  const btnSqFunny = document.getElementById('btn-sq-funny');
  const sqFunnyChips = document.getElementById('sq-funny-chips');
  const sqEdBrain = document.getElementById('sq-ed-brain');
  const sqEdSelf = document.getElementById('sq-ed-self');
  const sqEdAddr = document.getElementById('sq-ed-addr');
  const sqEdPersona = document.getElementById('sq-ed-persona');
  const sqEdNote = document.getElementById('sq-ed-note');
  const sqEdWebRow = document.getElementById('sq-ed-web-row');
  const sqEdGeminiActions = document.getElementById('sq-ed-gemini-actions');
  const sqEdOtherWebActions = document.getElementById('sq-ed-other-web-actions');
  const btnSqEdHideWeb = document.getElementById('btn-sq-ed-hide-web');
  const sqEdOllamaRow = document.getElementById('sq-ed-ollama-row');
  const sqEdOllamaUrl = document.getElementById('sq-ed-ollama-url');
  const sqEdOllamaModel = document.getElementById('sq-ed-ollama-model');
  const sqEdApiRow = document.getElementById('sq-ed-api-row');
  const sqEdApiProvider = document.getElementById('sq-ed-api-provider');
  const sqEdApiModel = document.getElementById('sq-ed-api-model');
  const sqEdApiBase = document.getElementById('sq-ed-api-base');
  const sqEdCustomColor = document.getElementById('sq-ed-custom-color');
  const sqEdPalette = document.getElementById('sq-ed-palette');
  const sqEdSkin = document.getElementById('sq-ed-skin');
  const sqEdTalk = document.getElementById('sq-ed-talk');
  const sqEdScale = document.getElementById('sq-ed-scale');
  const sqEdScaleVal = document.getElementById('sq-ed-scale-val');
  const sqEdPosVal = document.getElementById('sq-ed-pos-val');
  const btnSqPinHere = document.getElementById('btn-sq-pin-here');
  const btnSqEdSv = document.getElementById('btn-sq-ed-sv');
  const btnSqEdSvTest = document.getElementById('btn-sq-ed-sv-test');
  const sqEdSvInterval = document.getElementById('sq-ed-sv-interval');
  const sqEdSvModel = document.getElementById('sq-ed-sv-model');
  const sqEdSvModelsList = document.getElementById('sq-ed-sv-models');
  const sqEdSvFields = document.getElementById('sq-ed-sv-fields');
  const sqEdKey = document.getElementById('sq-ed-key');
  const btnSqEdLogin = document.getElementById('btn-sq-ed-login');
  const btnSqEdSave = document.getElementById('btn-sq-ed-save');
  let currentSquad = null;
  let editingBotId = null;
  let editingOrigScale = null;
  let editingOrigLook = null;
  let editingForm = 'astra';
  let editingHomeZone = 'auto';
  let editingHomeRx = null;
  let editingHomeRy = null;
  let editingSvEnabled = false;
  let funnyPickIdx = 0;
  const ctxStrip = document.getElementById('ctx-strip');
  const ctxThumb = document.getElementById('ctx-thumb');
  const ctxLabel = document.getElementById('ctx-label');
  const btnCtxClear = document.getElementById('btn-ctx-clear');
  const ctxActions = document.getElementById('ctx-actions');

  // Bottom Command Bar & Inline Voice Recorder Pill
  const btnModelPill = document.getElementById('btn-model-pill');
  const engineDot = document.getElementById('engine-dot');
  const engineText = document.getElementById('engine-text');
  const btnAttach = document.getElementById('btn-attach');
  const btnSnip = document.getElementById('btn-snip');
  const btnCapVision = document.getElementById('btn-cap-vision');
  const cmdInput = document.getElementById('cmd-input');
  const voiceRecPill = document.getElementById('voice-rec-pill');
  const voiceClock = document.getElementById('voice-clock');
  const voiceHint = document.getElementById('voice-hint');
  const btnVoiceSend = document.getElementById('btn-voice-send');
  const btnVoiceCancel = document.getElementById('btn-voice-cancel');
  const btnMic = document.getElementById('btn-mic');
  const btnToggleChat = document.getElementById('btn-toggle-chat');
  const btnSettings = document.getElementById('btn-settings');
  const btnSend = document.getElementById('btn-send');
  const btnClose = document.getElementById('btn-close');

  // Onboarding
  const obBotName = document.getElementById('ob-bot-name');
  const obUserName = document.getElementById('ob-user-name');
  const obPronounRow = document.getElementById('ob-pronoun-row');
  const obSelf = document.getElementById('ob-self');
  const obAddr = document.getElementById('ob-addr');
  const obProf = document.getElementById('ob-prof');
  const obPersonaDesc = document.getElementById('ob-persona-desc');
  const btnObLogin = document.getElementById('btn-ob-login');
  const btnObHideDone = document.getElementById('btn-ob-hide-done');
  const btnObSkip = document.getElementById('btn-ob-skip');
  const obStatus = document.getElementById('ob-status');

  // Models pane
  const modelsMeta = document.getElementById('models-meta');
  const modelList = document.getElementById('model-list');
  const effortBar = document.getElementById('effort-bar');

  // Chat pane
  const btnNewSession = document.getElementById('btn-new-session');
  const sessionList = document.getElementById('session-list');
  const chatStream = document.getElementById('chat-stream');
  const thinkingBar = document.getElementById('thinking-bar');
  const thinkingText = document.getElementById('thinking-text');

  // Settings pane
  const valIdentityBadge = document.getElementById('val-identity-badge');
  const inpBotName = document.getElementById('inp-bot-name');
  const inpUserName = document.getElementById('inp-user-name');
  const setPronounGrid = document.getElementById('set-pronoun-grid');
  const inpSelfRef = document.getElementById('inp-self-ref');
  const inpAddr = document.getElementById('inp-addr');
  const identityPreview = document.getElementById('identity-preview');
  const valPersona = document.getElementById('val-persona');
  const setPersonaDesc = document.getElementById('set-persona-desc');
  const inpCustomPersona = document.getElementById('inp-custom-persona');
  const btnPreviewPersona = document.getElementById('btn-preview-persona');

  const valMemCount = document.getElementById('val-mem-count');
  const memSubHint = document.getElementById('mem-sub-hint');
  const btnOpenMemDir = document.getElementById('btn-open-mem-dir');
  const btnOpenSkillsDir = document.getElementById('btn-open-skills-dir');
  const btnClearMem = document.getElementById('btn-clear-mem');
  const notesList = document.getElementById('notes-list');
  const inpNewNote = document.getElementById('inp-new-note');
  const btnAddNote = document.getElementById('btn-add-note');

  const rngInterval = document.getElementById('rng-interval');
  const valInterval = document.getElementById('val-interval');
  const btnTestTalk = document.getElementById('btn-test-talk');
  const btnTestTug = document.getElementById('btn-test-tug');
  const btnSnooze1h = document.getElementById('btn-snooze-1h');
  const btnAiNews = document.getElementById('btn-ai-news');
  const btnAutoMood = document.getElementById('btn-auto-mood');
  const inpCustomColor = document.getElementById('inp-custom-color');
  const btnSfxToggle = document.getElementById('btn-sfx-toggle');
  const btnProactiveTtsToggle = document.getElementById('btn-proactive-tts-toggle');
  const btnTtsToggle = document.getElementById('btn-tts-toggle');
  const selTtsVoice = document.getElementById('sel-tts-voice');
  const btnTtsTest = document.getElementById('btn-tts-test');
  const btnZenToggle = document.getElementById('btn-zen-toggle');
  const btnGameToggle = document.getElementById('btn-game-toggle');
  const btnEdgeDockToggle = document.getElementById('btn-edgedock-toggle');
  const btnGreetToggle = document.getElementById('btn-greet-toggle');
  const rngOpacity = document.getElementById('rng-opacity');
  const valOpacity = document.getElementById('val-opacity');
  const selWorkStart = document.getElementById('sel-work-start');
  const selLunchHr = document.getElementById('sel-lunch-hr');
  const selWorkEnd = document.getElementById('sel-work-end');
  const selLateHr = document.getElementById('sel-late-hr');
  const selEyeMin = document.getElementById('sel-eye-min');
  const selMoveMin = document.getElementById('sel-move-min');
  const btnHkReset = document.getElementById('btn-hk-reset');

  // Custom Natural Reminders & Super-Smart Live Vision
  const valRemCount = document.getElementById('val-rem-count');
  const inpRemText = document.getElementById('inp-rem-text');
  const selRemMode = document.getElementById('sel-rem-mode');
  const inpRemTime = document.getElementById('inp-rem-time');
  const inpRemMin = document.getElementById('inp-rem-min');
  const btnAddRem = document.getElementById('btn-add-rem');
  const remList = document.getElementById('rem-list');
  const brainSvBadge = document.getElementById('brain-sv-badge');
  const brainSvSummary = document.getElementById('brain-sv-summary');
  const btnGotoSquadSv = document.getElementById('btn-goto-squad-sv');
  const btnSmartTest = document.getElementById('btn-smart-test');

  // Multi-Brain Inputs
  const stGw = document.getElementById('st-gw');
  const bsubWeb = document.getElementById('bsub-web');
  const bsubOllama = document.getElementById('bsub-ollama');
  const bsubApi = document.getElementById('bsub-api');
  const btnSetLogin = document.getElementById('btn-set-login');
  const btnSetHide = document.getElementById('btn-set-hide');
  const btnSetLogout = document.getElementById('btn-set-logout');
  const inpOllamaUrl = document.getElementById('inp-ollama-url');
  const inpOllamaModel = document.getElementById('inp-ollama-model');
  const btnScanOllama = document.getElementById('btn-scan-ollama');
  const btnSaveOllama = document.getElementById('btn-save-ollama');
  const selApiProvider = document.getElementById('sel-api-provider');
  const inpApiModel = document.getElementById('inp-api-model');
  const inpApiKey = document.getElementById('inp-api-key');
  const inpApiBase = document.getElementById('inp-api-base');
  const btnSaveKey = document.getElementById('btn-save-key');

  const settingsShapeGrid = document.getElementById('settings-shape-grid');
  const inpProf = document.getElementById('inp-prof');
  const btnAutoLaunch = document.getElementById('btn-autolaunch');
  const rngScale = document.getElementById('rng-scale');
  const valScale = document.getElementById('val-scale');
  const rngScatter = document.getElementById('rng-scatter');
  const valScatter = document.getElementById('val-scatter');
  const btnCheckUpdate = document.getElementById('btn-check-update');
  const btnOpenGithub = document.getElementById('btn-open-github');
  const updateStatusMsg = document.getElementById('update-status-msg');
  const btnQuit = document.getElementById('btn-quit');

  const THEMES = {
    ice:     { hex: '#7dd3fc', rgb: '125, 211, 252', light: '#bae6fd' },
    gold:    { hex: '#fbbf24', rgb: '251, 191, 36',  light: '#fde68a' },
    violet:  { hex: '#c084fc', rgb: '192, 132, 252', light: '#e9d5ff' },
    rose:    { hex: '#fb7185', rgb: '251, 113, 133', light: '#fecdd3' },
    emerald: { hex: '#34d399', rgb: '52, 211, 153',  light: '#a7f3d0' },
    crimson: { hex: '#f87171', rgb: '248, 113, 113', light: '#fecaca' },
  };

  const DEFAULT_HKS = { summon: 'Alt+Space', snip: 'Alt+S', selection: 'Alt+Q', voice: 'Alt+V' };

  let currentLang = 'vi';
  let visionOn = false;
  let activePane = 'none';
  let settingsView = 'control'; // 'control' (Apple-minimal Control Center) | 'advanced' (Full tabs)
  let currentMcpSnapshot = { servers: [], enabledCount: 0, runningCount: 0, totalCachedTools: 0, agyAvailable: false, agyAgents: [] };
  let currentAntiStatus = { antigravityDetected: false, linkEnabled: false, pluginInstalled: false, liveConnected: false };
  let autoSaveBotTimer = null;
  const busyBots = new Set(); // Per-bot concurrent lock: chatting with Bot A never blocks Bot B!
  let activeShape = 'sphere';
  let selectedPersona = 'bua';
  let selectedEffort = 'medium';
  let cachedModels = { ok: false, models: [], currentModel: '', hasEffort: false, mode: 'web' };
  let sessionsState = { activeId: null, sessions: [] };
  let communitySkills = [];
  let slashVisibleItems = [];
  let slashActiveIdx = 0;
  let recordingHkTarget = null;
  let currentConfig = { brainMode: 'web', hotkeys: { ...DEFAULT_HKS } };
  let currentProfile = {
    lang: 'vi',
    botName: 'PATEEEZ',
    userName: '',
    selfRef: 'tui',
    addressUser: 'bro',
    customPersonaNote: '',
    profession: 'Tổng hợp',
    notes: [],
    talkIntervalSec: 300,
    aiNewsEnabled: false,
    onboardingDone: false,
    persona: 'bua',
  };
  let loginPollTimer = null;
  let stagedCtx = null;
  let liveStreamMsgEl = null;

  function tr(key, vars = {}) {
    return I18N ? I18N.t(currentLang, key, vars) : key;
  }

  function isEn() {
    return currentLang === 'en';
  }

  function applyGlobalTheme(palette, customColor) {
    const p = palette || 'ice';
    const th = THEMES[p] || THEMES.ice;
    if (inpCustomColor) inpCustomColor.value = p === 'custom' && customColor ? customColor : th.hex;
  }

  function applySurfaceTone(isLight) {
    document.body.classList.toggle('theme-light', Boolean(isLight));
  }
  function applyFrostedBackdrop(dataUrl, w, h) {
    if (!dataUrl) {
      document.documentElement.style.setProperty('--frost-on', '0');
      return;
    }
    if (w) document.documentElement.style.setProperty('--frost-w', `${Math.round(w)}px`);
    if (h) document.documentElement.style.setProperty('--frost-h', `${Math.round(h)}px`);
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || 240;
        c.height = img.naturalHeight || 194;
        const cx = c.getContext('2d');
        cx.filter = 'blur(10px) saturate(155%)';
        cx.drawImage(img, -12, -12, c.width + 24, c.height + 24);
        const blurred = c.toDataURL('image/jpeg', 0.80);
        document.documentElement.style.setProperty('--frost-img', `url("${blurred}")`);
        document.documentElement.style.setProperty('--frost-on', '1');
      } catch (_) {}
    };
    img.src = dataUrl;
  }
  function applyGlassOpacity(pct) {
    const clamped = Math.max(15, Math.min(95, Math.round(Number(pct) || 78)));
    document.documentElement.style.setProperty('--glass-a', (clamped / 100).toFixed(2));
    if (rngOpacity) rngOpacity.value = String(clamped);
    if (valOpacity) valOpacity.textContent = `${clamped}%`;
    const ccRngOp = document.getElementById('cc-rng-opacity');
    const ccValOp = document.getElementById('cc-val-opacity');
    if (ccRngOp) ccRngOp.value = String(clamped);
    if (ccValOp) ccValOp.textContent = `${clamped}%`;
  }
  if (window.pateeez.onHudSurface) {
    window.pateeez.onHudSurface((d) => {
      applySurfaceTone(Boolean(d?.light));
      if (typeof d?.backdrop === 'string') applyFrostedBackdrop(d.backdrop, d.w, d.h);
    });
  }
  // VisionOS Specular Rim pointer sheen (0% GPU cost when idle)
  document.addEventListener('mousemove', (e) => {
    for (const el of [commandBar, upperPanel]) {
      if (!el || el.classList.contains('hidden')) continue;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${Math.round(e.clientX - r.left)}px`);
      el.style.setProperty('--my', `${Math.round(e.clientY - r.top)}px`);
    }
  }, { passive: true });

  // =========================================================================
  // BILINGUAL LIVE SWITCHER (VI <-> EN)
  // =========================================================================
  function renderPronounPresets() {
    const list = (I18N && I18N.PRONOUN_I18N[currentLang]) || [];
    const bindRow = (container, maxCount, isSquadEditor) => {
      if (!container) return;
      container.innerHTML = '';
      for (const item of list.slice(0, maxCount)) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-btn pronoun-opt';
        b.dataset.self = item.self;
        b.dataset.addr = item.addr;
        b.textContent = item.label;
        b.addEventListener('click', async () => {
          if (isSquadEditor) {
            if (sqEdSelf) sqEdSelf.value = item.self;
            if (sqEdAddr) sqEdAddr.value = item.addr;
            container.querySelectorAll('.pronoun-opt').forEach((el) => {
              el.classList.toggle('active', el.dataset.self === item.self && el.dataset.addr === item.addr);
            });
            return;
          }
          currentProfile.selfRef = item.self;
          currentProfile.addressUser = item.addr;
          if (obSelf) obSelf.value = item.self;
          if (obAddr) obAddr.value = item.addr;
          applyIdentityUI();
          await window.pateeez.saveProfile({ selfRef: item.self, addressUser: item.addr });
        });
        container.appendChild(b);
      }
    };
    bindRow(obPronounRow, 4, false);
    bindRow(setPronounGrid, 6, true);
  }

  function applyLanguageUI() {
    document.documentElement.lang = currentLang;
    if (btnLangToggle) {
      btnLangToggle.textContent = isEn() ? 'EN' : 'VN';
    }
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (k) el.textContent = tr(k);
    });
    document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
      const k = el.getAttribute('data-i18n-ph');
      if (k) el.setAttribute('placeholder', tr(k));
    });
    if (memSubHint) memSubHint.innerHTML = tr('memSubHint');
    if (voiceHint) voiceHint.textContent = tr('voiceListening');
    if (btnVoiceSend) btnVoiceSend.textContent = tr('voiceSend');
    if (btnVoiceCancel) btnVoiceCancel.textContent = tr('voiceCancel');

    const pDict = (I18N && I18N.PERSONA_I18N[currentLang]) || {};
    document.querySelectorAll('.persona-opt').forEach((b) => {
      const pk = b.dataset.persona;
      if (pDict[pk]) b.textContent = pDict[pk].label;
    });

    renderPronounPresets();
    syncPersonaUI(selectedPersona);
    renderShapeGrid();
    syncSmartToggles();
    applyIdentityUI();
    valInterval.textContent = formatInterval(currentProfile.talkIntervalSec || 300);
    if (stagedCtx) stageContext(stagedCtx);
    if (activePane === 'chat') renderSessionsUI(sessionsState);
  }

  if (btnLangToggle) {
    btnLangToggle.addEventListener('click', async () => {
      currentLang = currentLang === 'vi' ? 'en' : 'vi';
      currentProfile.lang = currentLang;
      if (currentLang === 'en' && ['tui', 'tôi', 'tao', 'em', 'mình'].includes((currentProfile.selfRef || '').toLowerCase())) {
        currentProfile.selfRef = 'I';
        if (inpSelfRef) inpSelfRef.value = 'I';
        if (obSelf) obSelf.value = 'I';
      } else if (currentLang === 'vi' && (currentProfile.selfRef || '') === 'I') {
        currentProfile.selfRef = 'tui';
        if (inpSelfRef) inpSelfRef.value = 'tui';
        if (obSelf) obSelf.value = 'tui';
      }
      applyLanguageUI();
      await window.pateeez.saveProfile({
        lang: currentLang,
        selfRef: currentProfile.selfRef,
      });
    });
  }

  const MIN_SEC = 5;
  const MAX_SEC = 3600;
  function sliderToSec(pos) {
    const t = Math.max(0, Math.min(100, Number(pos))) / 100;
    const raw = MIN_SEC * Math.pow(MAX_SEC / MIN_SEC, t);
    if (raw < 20) return Math.max(5, Math.round(raw));
    if (raw < 60) return Math.round(raw / 5) * 5;
    if (raw < 600) return Math.round(raw / 30) * 30;
    return Math.min(3600, Math.round(raw / 60) * 60);
  }
  function secToSlider(sec) {
    const s = Math.max(MIN_SEC, Math.min(MAX_SEC, Number(sec) || 300));
    return Math.round((Math.log(s / MIN_SEC) / Math.log(MAX_SEC / MIN_SEC)) * 100);
  }
  function formatInterval(sec) {
    if (isEn()) {
      if (sec < 60) return `Every ${sec}s`;
      if (sec === 3600) return 'Every 1 hr';
      const m = Math.floor(sec / 60);
      const rem = sec % 60;
      return rem ? `Every ${m}m ${rem}s` : `Every ${m} min`;
    }
    if (sec < 60) return `Mỗi ${sec} giây`;
    if (sec === 3600) return 'Mỗi 1 giờ';
    const m = Math.floor(sec / 60);
    const rem = sec % 60;
    return rem ? `Mỗi ${m}p ${rem}s` : `Mỗi ${m} phút`;
  }

  function syncHudWindowHeight() {
    const hasCtx = Boolean(stagedCtx);
    const hasSlash = !slashMenu.classList.contains('hidden');
    let winMode = 'bar';
    if (activePane === 'none') {
      if (hasSlash) winMode = hasCtx ? 'model_ctx' : 'model';
      else winMode = hasCtx ? 'bar_ctx' : 'bar';
    } else if (activePane === 'models') {
      winMode = hasCtx ? 'model_ctx' : 'model';
    } else if (activePane === 'settings' && settingsView === 'control') {
      winMode = 'control';
    } else {
      winMode = 'expand';
    }
    window.pateeez.setHudMode(winMode);
  }

  // =========================================================================
  // /SLASH COMMAND PALETTE + COMMUNITY SKILLS/*.MD INTEGRATION
  // =========================================================================
  async function refreshCommunitySkills() {
    if (!window.pateeez.listSkills) return;
    const res = await window.pateeez.listSkills().catch(() => null);
    if (res?.ok && Array.isArray(res.skills)) {
      communitySkills = res.skills;
    }
  }

  function getAllSlashItems() {
    const builtins = (I18N && I18N.SLASH_BUILTINS[currentLang]) || [];
    const skillItems = communitySkills.map((sk) => ({
      cmd: `${sk.cmd} `,
      title: `🧩 ${sk.title}`,
      desc: sk.desc,
      action: 'prefill',
      text: `${sk.cmd} `,
    }));
    return [...builtins, ...skillItems];
  }

  function hideSlashMenu() {
    if (!slashMenu.classList.contains('hidden')) {
      slashMenu.classList.add('hidden');
      slashMenu.innerHTML = '';
      slashVisibleItems = [];
      syncHudWindowHeight();
    }
  }

  function updateSlashMenu() {
    const val = cmdInput.value;
    let matches = [];
    if (val.startsWith('@') && !val.includes(' ')) {
      const q = val.slice(1).toLowerCase();
      const active = getEnabledSquadBots();
      const botItems = active.map((b) => ({
        cmd: `@${b.name} `,
        title: `● ${b.name}`,
        desc: BRAIN_LABELS[b.brain] || b.brain,
        action: 'prefill',
        text: `@${b.name} `,
      }));
      if (active.length >= 2) {
        botItems.push({
          cmd: '@all ',
          title: isEn() ? '✦ Whole Squad Debate' : '✦ Cả đội cùng tranh luận',
          desc: isEn() ? 'Ask all active bots together' : 'Gọi tất cả bot đang bật tung hứng',
          action: 'prefill',
          text: '@all ',
        });
      }
      matches = botItems.filter((it) => it.cmd.toLowerCase().includes(q) || it.title.toLowerCase().includes(q));
    } else if (val.startsWith('/') && !val.includes(' ')) {
      const q = val.toLowerCase();
      matches = getAllSlashItems().filter(
        (it) => it.cmd.toLowerCase().includes(q) || it.title.toLowerCase().includes(q)
      );
    } else {
      hideSlashMenu();
      return;
    }
    if (!matches.length) {
      hideSlashMenu();
      return;
    }
    slashVisibleItems = matches;
    slashActiveIdx = Math.min(slashActiveIdx, matches.length - 1);
    slashMenu.innerHTML = '';
    matches.forEach((it, idx) => {
      const row = document.createElement('div');
      row.className = `slash-item${idx === slashActiveIdx ? ' active' : ''}`;
      row.innerHTML =
        `<div class="slash-left"><span class="slash-cmd">${escapeHtml(it.cmd.trim())}</span>` +
        `<span class="slash-title">${escapeHtml(it.title)}</span></div>` +
        `<span class="slash-desc">${escapeHtml(it.desc || '')}</span>`;
      row.addEventListener('mousedown', (e) => {
        e.preventDefault();
        executeSlashItem(it);
      });
      slashMenu.appendChild(row);
    });
    slashMenu.classList.remove('hidden');
    syncHudWindowHeight();
  }

  async function executeSlashItem(it) {
    hideSlashMenu();
    if (!it) return;
    if (it.action === 'snip') {
      cmdInput.value = '';
      await window.pateeez.startRegionSnip();
    } else if (it.action === 'open_mem') {
      cmdInput.value = '';
      if (window.pateeez.openMemoryFolder) await window.pateeez.openMemoryFolder();
    } else if (it.action === 'open_skills') {
      cmdInput.value = '';
      if (window.pateeez.openSkillsFolder) await window.pateeez.openSkillsFolder();
    } else if (it.action === 'toggle_zen') {
      cmdInput.value = '';
      if (window.pateeez.toggleZenManual) await window.pateeez.toggleZenManual();
    } else if (it.action === 'toggle_smart') {
      cmdInput.value = '';
      if (window.pateeez.toggleSmartVision) {
        const res = await window.pateeez.toggleSmartVision();
        if (res && typeof res.enabled === 'boolean') {
          currentConfig.smartVisionEnabled = res.enabled;
          syncSmartToggles();
        }
      }
    } else if (it.action === 'review_match') {
      cmdInput.value = '';
      if (window.pateeez.reviewMatch) await window.pateeez.reviewMatch({});
    } else if (it.action === 'demo_fission') {
      cmdInput.value = '';
      if (window.pateeez.squadDemoAction) await window.pateeez.squadDemoAction('fission');
    } else if (it.action === 'new_chat') {
      cmdInput.value = '';
      const data = await window.pateeez.newSession();
      renderSessionsUI(data);
    } else if (it.action === 'prefill') {
      cmdInput.value = it.text;
      cmdInput.focus();
    } else if (it.action === 'fill') {
      cmdInput.value = it.text;
      await submitMessage();
    }
  }

  cmdInput.addEventListener('input', () => {
    slashActiveIdx = 0;
    updateSlashMenu();
  });

  // =========================================================================
  // STAGED CONTEXT & QUICK CHIPS (Selection + Snip + File)
  // =========================================================================
  function stageContext(ctx) {
    stagedCtx = ctx;
    if (!ctx) {
      ctxStrip.classList.add('hidden');
      ctxThumb.classList.add('hidden');
      ctxActions.innerHTML = '';
      syncHudWindowHeight();
      return;
    }

    ctxStrip.classList.remove('hidden');
    ctxLabel.textContent = ctx.label || (isEn() ? 'Attached' : 'Đính kèm');
    if (ctx.thumbDataUrl) {
      ctxThumb.src = ctx.thumbDataUrl;
      ctxThumb.classList.remove('hidden');
    } else {
      ctxThumb.classList.add('hidden');
    }

    let chips = [];
    if (ctx.kind === 'selection') {
      chips = isEn()
        ? [
            { label: '⚡ 0.3s Translate', fastGtx: true },
            { label: '✨ Polish Writing', prompt: 'Rewrite and polish this text naturally and professionally while keeping its core meaning:' },
            { label: 'Summarize', prompt: 'Summarize the key points of this text concisely:' },
            { label: 'Draft Reply', prompt: 'Draft a smart, tactful, and concise reply to this message:' },
            { label: 'Explain', prompt: 'Explain this text/code clearly and simply:' },
          ]
        : [
            { label: '⚡ Dịch 0.3s', fastGtx: true },
            { label: '✨ Viết lại mượt', prompt: 'Hãy viết lại đoạn này cho mạch lạc, tinh tế và chuyên nghiệp hơn (giữ nguyên ý chính):' },
            { label: 'Dịch sâu AI', prompt: 'Hãy dịch đoạn văn bản này thật tự nhiên, chuẩn thuật ngữ chuyên ngành:' },
            { label: 'Tóm tắt gọn', prompt: 'Hãy tóm tắt ngắn gọn các ý cốt lõi nhất của đoạn văn bản này:' },
            { label: 'Viết câu trả lời', prompt: 'Hãy gợi ý câu trả lời khéo léo, thông minh và đúng trọng tâm cho nội dung này:' },
          ];
    } else if (ctx.kind === 'snip' || ctx.isImage) {
      chips = isEn()
        ? [
            { label: 'Explain Region', prompt: 'Analyze this image carefully and explain its main content.' },
            { label: 'OCR & Translate', prompt: 'Extract all visible text from this image and translate it clearly into English.' },
            { label: 'Extract Numbers', prompt: 'Read all numbers, dimensions, or table values in this image accurately and summarize/calculate them.' },
            { label: 'Spot Bugs / Review', prompt: 'Audit this screenshot/drawing/UI and point out any bugs, issues, or improvements.' },
          ]
        : [
            { label: 'Giải thích vùng này', prompt: 'Hãy quan sát kỹ hình ảnh này và giải thích chi tiết nội dung chính.' },
            { label: 'Đọc & Dịch chữ', prompt: 'Hãy trích xuất toàn bộ chữ trong ảnh này và dịch sang tiếng Việt rõ ràng.' },
            { label: 'Trích số liệu / Tính', prompt: 'Hãy đọc chính xác các số liệu, kích thước hoặc bảng biểu trong ảnh và tổng hợp/tính toán giúp mình.' },
            { label: 'Soi lỗi / Phản biện', prompt: 'Hãy rà soát kỹ hình ảnh/bản vẽ/giao diện này, chỉ ra các điểm bất hợp lý hoặc lỗi cần sửa.' },
          ];
    } else {
      chips = isEn()
        ? [
            { label: 'Key Summary', prompt: 'Read the attached file and summarize the most important points concisely.' },
            { label: 'Deep Analysis', prompt: 'Provide a thorough technical analysis of the attached file.' },
            { label: 'Translate', prompt: 'Translate the main content of this attached file into natural English.' },
            { label: 'Audit & Optimize', prompt: 'Check the attached file for bugs, risks, or improvements.' },
          ]
        : [
            { label: 'Tóm tắt cốt lõi', prompt: 'Hãy đọc kỹ tệp đính kèm và tóm tắt các thông tin quan trọng nhất một cách súc tích.' },
            { label: 'Phân tích chi tiết', prompt: 'Hãy phân tích chuyên sâu nội dung tệp đính kèm, nêu rõ cấu trúc và các điểm mấu chốt.' },
            { label: 'Dịch Tiếng Việt', prompt: 'Hãy dịch nội dung chính của tệp đính kèm này sang tiếng Việt chuẩn xác.' },
            { label: 'Soát lỗi & Tối ưu', prompt: 'Hãy kiểm tra các lỗi, rủi ro hoặc điểm chưa tối ưu trong tệp đính kèm và đề xuất cách cải thiện.' },
          ];
    }

    ctxActions.innerHTML = '';
    for (const c of chips) {
      const b = document.createElement('button');
      b.className = 'ctx-chip';
      b.textContent = c.label;
      b.addEventListener('click', async () => {
        if (c.fastGtx && ctx.selectionText) {
          cmdInput.value = `/translate ${ctx.selectionText}`;
          stageContext(null);
          await submitMessage();
          return;
        }
        cmdInput.value = c.prompt;
        submitMessage();
      });
      ctxActions.appendChild(b);
    }
    syncHudWindowHeight();

    if (ctx.autoRunPolish && ctx.selectionText) {
      ctx.autoRunPolish = false;
      cmdInput.value = isEn()
        ? 'Translate and polish this text naturally with clear nuance:'
        : 'Hãy dịch sâu / trau chuốt lại đoạn văn bản này thật tự nhiên, chuẩn xác và mượt mà:';
      submitMessage();
      return;
    }
    setTimeout(() => cmdInput.focus(), 40);
  }

  btnCtxClear.addEventListener('click', () => stageContext(null));

  // --- Dynamic Bot Name & Pronoun Preview Sync ---
  function computeUserCall(addr, uName) {
    const a = String(addr || 'bro').trim() || 'bro';
    const n = String(uName || '').trim();
    if (!n) return a;
    const lowA = a.toLowerCase();
    const lowN = n.toLowerCase();
    if (lowA === lowN || lowA.includes(lowN)) return a;
    if (['mày', 'cậu', 'bạn', 'bro', 'sếp', 'đại ca', 'cưng', 'boss', 'buddy', 'chief'].includes(lowA)) return a;
    return `${a} ${n}`;
  }

  function applyIdentityUI() {
    const bot = (currentProfile.botName || 'PATEEEZ').trim() || 'PATEEEZ';
    const selfRef = (currentProfile.selfRef || (isEn() ? 'I' : 'tui')).trim();
    const addr = (currentProfile.addressUser || 'bro').trim() || 'bro';
    const uName = (currentProfile.userName || '').trim();
    const callText = computeUserCall(addr, uName);
    const hk = (currentConfig.hotkeys && currentConfig.hotkeys.summon) || 'Alt+Space';

    if (!isRecordingVoice) {
      const targetBot = getSelectedSquadBot();
      if (currentSquad && currentSquad.activeBotId === 'all' && getEnabledSquadBots().length >= 2) {
        cmdInput.placeholder = isEn() ? `Ask the whole Squad (${getEnabledSquadBots().length} bots)...` : `Hỏi cả đội (${getEnabledSquadBots().length} con tranh luận)...`;
      } else if (targetBot && !targetBot.isPrimary) {
        cmdInput.placeholder = isEn() ? `Ask ${targetBot.name}... (Tab to switch bot)` : `Hỏi ${targetBot.name}... (nhấn Tab đổi bot)`;
      } else {
        cmdInput.placeholder = tr('cmdPlaceholder', { BOT: bot, HK: hk });
      }
    }
    if (valIdentityBadge) valIdentityBadge.textContent = bot;
    if (btnQuit) btnQuit.textContent = tr('btnQuit', { BOT: bot });
    if (identityPreview) {
      const nameTag = uName && callText === addr ? ` (${uName})` : '';
      identityPreview.textContent = isEn()
        ? `→ ${bot} refers to itself as "${selfRef}", calls you "${callText}"${nameTag}`
        : `→ ${bot} tự xưng "${selfRef}", gọi bạn là "${callText}"${nameTag}`;
    }

    document.querySelectorAll('.pronoun-opt').forEach((b) => {
      const match =
        (b.dataset.self || '').toLowerCase() === selfRef.toLowerCase() &&
        (b.dataset.addr || '').toLowerCase() === addr.toLowerCase();
      b.classList.toggle('active', match);
    });

    updatePanelTitle(activePane);
  }

  function updatePanelTitle(pane) {
    const botUpper = ((currentProfile.botName || 'PATEEEZ').trim() || 'PATEEEZ').toUpperCase();
    const titles = {
      onboard: tr('onboardTitle', { BOT: botUpper }),
      models: tr('modelsTitle', { BOT: botUpper }),
      chat: tr('chatTitle', { BOT: botUpper }),
      settings: tr('settingsTitle', { BOT: botUpper }),
    };
    if (titles[pane]) panelTitle.textContent = titles[pane];
  }

  function setPane(pane) {
    activePane = pane;
    hideSlashMenu();
    const showUpper = pane !== 'none';
    upperPanel.classList.toggle('hidden', !showUpper);

    paneOnboard.classList.toggle('hidden', pane !== 'onboard');
    paneModels.classList.toggle('hidden', pane !== 'models');
    paneChat.classList.toggle('hidden', pane !== 'chat');
    paneSettings.classList.toggle('hidden', pane !== 'settings');

    btnModelPill.classList.toggle('active', pane === 'models');
    btnToggleChat.classList.toggle('active', pane === 'chat');
    btnSettings.classList.toggle('active', pane === 'settings');

    btnRefreshModels.classList.toggle('hidden', pane !== 'models');
    btnNew.classList.toggle('hidden', pane !== 'chat');

    updatePanelTitle(pane);
    syncHudWindowHeight();
    window.pateeez.pinLogin(pane === 'onboard');

    if (pane === 'settings') {
      setSettingsView('control', false);
      refreshHealth();
      refreshMemoryVaultUI();
      refreshMcpUI(false);
      refreshSquadUI().then(() => {
        const activeId = currentSquad?.activeBotId && currentSquad.activeBotId !== 'all' ? currentSquad.activeBotId : 'pateeez-prime';
        const target = (currentSquad?.companions || []).find((b) => b.id === activeId) || (currentSquad?.companions || [])[0];
        if (target && !editingBotId) openSquadEditor(target, false);
        renderControlCenter();
      });
    }
    if (pane === 'models') loadAccountModels(false);
    if (pane === 'chat') loadAndRenderSessions();
    if (pane === 'none' || pane === 'chat') setTimeout(() => cmdInput.focus(), 50);
  }

  function setSettingsView(nextView = 'control', resizeNow = true, advTab = null) {
    settingsView = nextView === 'advanced' ? 'advanced' : 'control';
    const ccEl = document.getElementById('settings-control-view');
    const advEl = document.getElementById('settings-advanced-view');
    if (ccEl) ccEl.classList.toggle('hidden', settingsView !== 'control');
    if (advEl) advEl.classList.toggle('hidden', settingsView !== 'advanced');
    if (advTab) activateSettingsTab(advTab);
    if (resizeNow && activePane === 'settings') syncHudWindowHeight();
    if (settingsView === 'control') renderControlCenter();
  }

  function activateSettingsTab(target) {
    document.querySelectorAll('.set-tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.stab === target));
    ['personal', 'mcp', 'schedule', 'visual'].forEach((k) => {
      const el = document.getElementById(`stab-${k}`);
      if (el) el.classList.toggle('hidden', k !== target);
    });
    if (target === 'personal') {
      refreshMemoryVaultUI();
      refreshSquadUI();
    } else if (target === 'mcp') {
      refreshMcpUI(false);
    }
  }

  // Unified 4-Tab Advanced Settings Switcher (Đội ngũ & Hồ sơ · Antigravity MCP · Nhắc nhở · Vật lý & Hệ thống)
  document.querySelectorAll('.set-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => activateSettingsTab(btn.dataset.stab || 'personal'));
  });

  // =========================================================================
  // PATEEEZ SQUAD — 26PX FLOATING PICKER PILL & ROSTER MANAGEMENT
  // =========================================================================
  const BRAIN_LABELS = {
    gemini_web: 'Gemini Web',
    claude_web: 'Claude Web',
    chatgpt_web: 'ChatGPT Web',
    ollama: 'Ollama Local',
    api: 'Cloud API',
  };
  const BRAIN_SHORT = {
    gemini_web: 'Gemini',
    claude_web: 'Claude',
    chatgpt_web: 'ChatGPT',
    ollama: 'Ollama',
    api: 'API',
  };

  function getEnabledSquadBots() {
    return (currentSquad?.companions || []).filter((b) => b.enabled);
  }
  function getSelectedSquadBot() {
    const id = currentSquad?.activeBotId || 'pateeez-prime';
    if (id === 'all') return null;
    return (currentSquad?.companions || []).find((b) => b.id === id) || null;
  }

  function syncSendBusyUI() {
    const curTarget = currentSquad?.activeBotId || 'pateeez-prime';
    const curBusy = busyBots.has(curTarget);
    if (btnSend) btnSend.disabled = curBusy;
    if (thinkingBar) {
      thinkingBar.classList.toggle('hidden', activePane !== 'chat' || busyBots.size === 0);
    }
    if (squadBar) {
      squadBar.querySelectorAll('.sq-pill[data-bot-id]').forEach((el) => {
        el.classList.toggle('thinking', busyBots.has(el.dataset.botId));
      });
    }
  }

  function renderSquadBar() {
    if (!squadBar) return;
    const active = getEnabledSquadBots();
    if (active.length < 2) {
      squadBar.classList.add('hidden');
      squadBar.innerHTML = '';
      syncSendBusyUI();
      return;
    }
    squadBar.classList.remove('hidden');
    squadBar.innerHTML = '';
    const selId = currentSquad?.activeBotId || 'pateeez-prime';

    for (const bot of active) {
      const pill = document.createElement('button');
      pill.dataset.botId = bot.id;
      pill.className = `sq-pill${selId === bot.id ? ' active' : ''}${busyBots.has(bot.id) ? ' thinking' : ''}`;
      pill.style.setProperty('--sq-col', bot.accentHex || '#7dd3fc');
      const tiredIcon = bot.isTired ? ' 😓' : '';
      pill.innerHTML = `<span class="sq-dot"></span><span>${escapeHtml(bot.name)}${tiredIcon}</span>`;
      pill.title = `${bot.name} (${BRAIN_LABELS[bot.brain] || bot.brain})${bot.isTired ? (isEn() ? ' — Rate limited / recharging' : ' — Hết lượt, đang hồi pin') : ''}`;
      pill.addEventListener('click', async () => {
        if (!window.pateeez.setActiveBot) return;
        currentSquad = await window.pateeez.setActiveBot(bot.id);
        renderSquadBar();
        applyIdentityUI();
        cachedModels = { ok: false, models: [] };
        await refreshHealth();
        if (activePane === 'models') loadAccountModels(false);
        if (activePane === 'settings') {
          const fresh = (currentSquad?.companions || []).find((b) => b.id === bot.id) || bot;
          openSquadEditor(fresh, false);
        }
        cmdInput.focus();
      });
      squadBar.appendChild(pill);
    }

    const allBtn = document.createElement('button');
    allBtn.dataset.botId = 'all';
    allBtn.className = `sq-pill${selId === 'all' ? ' active' : ''}${busyBots.has('all') ? ' thinking' : ''}`;
    allBtn.style.setProperty('--sq-col', '#e2e8f0');
    allBtn.innerHTML = `<span>✦ ${isEn() ? 'Squad' : 'Cả nhóm'}</span>`;
    allBtn.title = isEn() ? 'Ask all active bots to debate together (/debate)' : 'Hỏi cả đội cùng tranh luận (/debate)';
    allBtn.addEventListener('click', async () => {
      if (!window.pateeez.setActiveBot) return;
      currentSquad = await window.pateeez.setActiveBot('all');
      renderSquadBar();
      applyIdentityUI();
      await refreshHealth();
      cmdInput.focus();
    });
    squadBar.appendChild(allBtn);
    syncSendBusyUI();
  }

  function getFunnyPool() {
    const map = currentSquad?.funnyPresets || {};
    const list = Array.isArray(map[currentLang]) && map[currentLang].length ? map[currentLang] : (map.vi || []);
    const br = sqEdBrain ? sqEdBrain.value : '';
    const matched = list.filter((p) => p.brain === br);
    const others = list.filter((p) => p.brain !== br);
    return [...matched, ...others];
  }

  function applyFunnyPreset(preset, fillPersona = false) {
    if (!preset) return;
    if (sqEdName) sqEdName.value = preset.name;
    if (fillPersona || (!editingBotId && !(sqEdNote?.value || '').trim())) {
      if (sqEdSelf && preset.selfRef) sqEdSelf.value = preset.selfRef;
      if (sqEdAddr && preset.addressUser) sqEdAddr.value = preset.addressUser;
      if (sqEdPersona && preset.persona) sqEdPersona.value = preset.persona;
      if (sqEdNote && preset.note) sqEdNote.value = preset.note;
    }
  }

  function renderFunnyChips() {
    if (!sqFunnyChips) return;
    const pool = getFunnyPool();
    sqFunnyChips.innerHTML = '';
    if (!pool.length) return;
    const picks = [];
    for (let i = 0; i < Math.min(4, pool.length); i++) {
      picks.push(pool[(funnyPickIdx + i) % pool.length]);
    }
    for (const p of picks) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'sq-funny-chip';
      chip.textContent = `✦ ${p.name}`;
      chip.title = p.note || p.name;
      chip.addEventListener('click', () => applyFunnyPreset(p, !editingBotId));
      sqFunnyChips.appendChild(chip);
    }
  }

  function syncSqEditorSizeLabel(pct) {
    const p = Math.max(55, Math.min(150, Math.round(Number(pct) || 100)));
    const px = Math.round(Math.max(116, Math.min(300, 200 * (p / 100))) / 2) * 2;
    if (sqEdScale) sqEdScale.value = String(p);
    if (sqEdScaleVal) sqEdScaleVal.textContent = `${p}% · ${px}px`;
  }

  function zoneDisplayLabel(zone, rx = null, ry = null) {
    const vi = {
      auto: 'Tự né vùng làm việc',
      'top-left': 'Góc trên trái',
      'top-center': 'Mép trên giữa',
      'top-right': 'Góc trên phải',
      'mid-left': 'Mép trái giữa',
      'mid-right': 'Mép phải giữa',
      'bottom-left': 'Góc dưới trái',
      'bottom-center': 'Mép dưới giữa',
      'bottom-right': 'Góc dưới phải',
      custom: Number.isFinite(rx) && Number.isFinite(ry) ? `Đã ghim (${Math.round(rx * 100)}%, ${Math.round(ry * 100)}%)` : 'Vị trí tự ghim',
    };
    const en = {
      auto: 'Auto Avoid Work Area',
      'top-left': 'Top Left',
      'top-center': 'Top Center',
      'top-right': 'Top Right',
      'mid-left': 'Middle Left',
      'mid-right': 'Middle Right',
      'bottom-left': 'Bottom Left',
      'bottom-center': 'Bottom Center',
      'bottom-right': 'Bottom Right',
      custom: Number.isFinite(rx) && Number.isFinite(ry) ? `Pinned (${Math.round(rx * 100)}%, ${Math.round(ry * 100)}%)` : 'Custom Pinned',
    };
    return (isEn() ? en : vi)[zone] || (isEn() ? en.auto : vi.auto);
  }

  function syncSqEditorPosUI() {
    document.querySelectorAll('.sq-zone-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.zone === editingHomeZone);
    });
    if (sqEdPosVal) sqEdPosVal.textContent = zoneDisplayLabel(editingHomeZone, editingHomeRx, editingHomeRy);
    if (btnSqPinHere) btnSqPinHere.classList.toggle('active', editingHomeZone === 'custom');
  }

  function syncSqEditorFormUI() {
    document.querySelectorAll('.sq-form-opt').forEach((b) => {
      b.classList.toggle('active', b.dataset.form === editingForm);
    });
  }

  function previewEditingBotLook() {
    if (!editingBotId || !window.pateeez.squadPreviewLook) return;
    window.pateeez.squadPreviewLook({
      botId: editingBotId,
      avatarForm: editingForm,
      orbSkin: sqEdSkin?.value || 'astra',
      palette: sqEdPalette?.value || 'ice',
      customColor: sqEdCustomColor?.value || '#7dd3fc',
    });
  }

  function syncSqEditorSvUI() {
    const onTxt = tr('on');
    const offTxt = tr('off');
    if (btnSqEdSv) {
      btnSqEdSv.classList.toggle('on', editingSvEnabled);
      btnSqEdSv.textContent = editingSvEnabled ? onTxt : offTxt;
    }
    if (sqEdSvFields) sqEdSvFields.classList.toggle('hidden', !editingSvEnabled);
  }

  function syncSqEditorVisibility() {
    if (!sqEdBrain) return;
    const br = sqEdBrain.value;
    const isWeb = ['gemini_web', 'claude_web', 'chatgpt_web'].includes(br);
    const isGemini = br === 'gemini_web';
    if (sqEdWebRow) sqEdWebRow.classList.toggle('hidden', !isWeb);
    if (sqEdGeminiActions) sqEdGeminiActions.classList.toggle('hidden', !isGemini);
    if (sqEdOtherWebActions) sqEdOtherWebActions.classList.toggle('hidden', isGemini || !isWeb);
    if (sqEdOllamaRow) sqEdOllamaRow.classList.toggle('hidden', br !== 'ollama');
    if (sqEdApiRow) sqEdApiRow.classList.toggle('hidden', br !== 'api');
    renderFunnyChips();
  }

  async function populateSqEdSvModels(botId) {
    if (!sqEdSvModelsList || !botId) return;
    sqEdSvModelsList.innerHTML = '';
    const data = await window.pateeez.listModels({ force: false, botId }).catch(() => null);
    for (const m of (data?.models || [])) {
      const val = m.name || m.label;
      if (!val) continue;
      const opt = document.createElement('option');
      opt.value = val;
      if (m.desc) opt.label = m.desc;
      sqEdSvModelsList.appendChild(opt);
    }
  }

  function closeSquadEditor(restorePreview = true) {
    if (restorePreview && editingBotId) {
      if (typeof editingOrigScale === 'number' && window.pateeez.squadPreviewSize) {
        window.pateeez.squadPreviewSize(editingBotId, editingOrigScale);
      }
      if (editingOrigLook && window.pateeez.squadPreviewLook) {
        window.pateeez.squadPreviewLook({ botId: editingBotId, ...editingOrigLook });
      }
    }
    editingBotId = null;
    editingOrigScale = null;
    editingOrigLook = null;
    if (squadEditor) squadEditor.classList.add('hidden');
    renderSquadRoster();
  }

  function openSquadEditor(bot = null, shouldFocus = true) {
    if (!squadEditor) return;
    // Restore any unsaved live preview on previously inspected bot before switching
    if (editingBotId && (!bot || bot.id !== editingBotId)) {
      if (typeof editingOrigScale === 'number' && window.pateeez.squadPreviewSize) {
        window.pateeez.squadPreviewSize(editingBotId, editingOrigScale);
      }
      if (editingOrigLook && window.pateeez.squadPreviewLook) {
        window.pateeez.squadPreviewLook({ botId: editingBotId, ...editingOrigLook });
      }
    }
    editingBotId = bot ? bot.id : null;
    editingOrigScale = bot ? (Number(bot.scale) || (bot.isPrimary ? 1.0 : 0.85)) : null;
    editingForm = bot?.avatarForm || 'astra';
    editingOrigLook = bot
      ? {
          avatarForm: bot.avatarForm || 'astra',
          orbSkin: bot.orbSkin || 'astra',
          palette: bot.palette || 'ice',
          customColor: bot.customColor || '#7dd3fc',
        }
      : null;
    editingHomeZone = bot?.homeZone || 'auto';
    editingHomeRx = Number.isFinite(Number(bot?.homeRx)) ? Number(bot.homeRx) : null;
    editingHomeRy = Number.isFinite(Number(bot?.homeRy)) ? Number(bot.homeRy) : null;
    editingSvEnabled = Boolean(bot?.smartVisionEnabled);
    squadEditor.classList.remove('hidden');
    if (sqEdTitle) sqEdTitle.textContent = bot ? `${bot.name}${bot.isPrimary ? (isEn() ? ' (Main)' : ' (Chính)') : ''}` : (isEn() ? '+ New Companion' : '+ Tạo Bot mới');
    sqEdName.value = bot ? bot.name : '';
    sqEdBrain.value = bot ? bot.brain : 'claude_web';
    sqEdSelf.value = bot ? bot.selfRef : (isEn() ? 'I' : 'tui');
    sqEdAddr.value = bot ? bot.addressUser : 'bro';
    sqEdPersona.value = bot ? bot.persona : 'jarvis';
    sqEdNote.value = bot ? (bot.customPersonaNote || '') : '';
    sqEdPalette.value = bot ? (bot.palette || 'ice') : 'violet';
    if (sqEdCustomColor) sqEdCustomColor.value = bot?.customColor || (THEMES[bot?.palette]?.hex || '#7dd3fc');
    sqEdSkin.value = bot ? (bot.orbSkin || 'astra') : 'prism';
    sqEdTalk.value = bot ? (bot.talkLevel || 'normal') : 'normal';
    if (sqEdOllamaUrl) sqEdOllamaUrl.value = bot?.ollamaUrl || currentConfig.ollamaUrl || 'http://127.0.0.1:11434';
    if (sqEdOllamaModel) sqEdOllamaModel.value = bot?.ollamaModel || (bot?.brain === 'ollama' ? bot?.selectedModel : '') || '';
    if (sqEdApiProvider) sqEdApiProvider.value = bot?.apiProvider || (bot?.isPrimary ? currentConfig.apiProvider : 'openrouter') || 'gemini';
    if (sqEdApiModel) sqEdApiModel.value = bot?.apiModel || (bot?.brain === 'api' ? bot?.selectedModel : '') || 'gemini-2.5-flash';
    if (sqEdApiBase) sqEdApiBase.value = bot?.apiBaseUrl || '';
    sqEdKey.value = bot ? (bot.apiKey || '') : '';
    syncSqEditorFormUI();
    syncSqEditorSizeLabel(Math.round((bot ? (Number(bot.scale) || (bot.isPrimary ? 1.0 : 0.85)) : 0.85) * 100));
    syncSqEditorPosUI();
    if (sqEdSvInterval) sqEdSvInterval.value = String(bot?.smartVisionIntervalSec || 180);
    if (sqEdSvModel) sqEdSvModel.value = bot?.smartVisionModel || '';
    syncSqEditorSvUI();
    syncSqEditorVisibility();
    if (setPronounGrid) {
      setPronounGrid.querySelectorAll('.pronoun-opt').forEach((el) => {
        el.classList.toggle(
          'active',
          (el.dataset.self || '').toLowerCase() === sqEdSelf.value.toLowerCase() &&
            (el.dataset.addr || '').toLowerCase() === sqEdAddr.value.toLowerCase()
        );
      });
    }
    renderSquadRoster();
    const inspScroll = squadEditor.querySelector('.inspector-scroll');
    if (inspScroll) inspScroll.scrollTop = 0;
    if (bot?.id) populateSqEdSvModels(bot.id);
    if (shouldFocus) sqEdName.focus();
  }

  function renderBrainVisionSummary() {
    // Unified into per-bot roster tags (👁️ Live / 🪫 Hết lượt)
  }

  function renderSquadRoster() {
    if (!squadRosterList || !currentSquad) return;
    const onTxt = tr('on');
    const offTxt = tr('off');
    if (btnSqBanter) {
      const bOn = currentSquad.banterEnabled !== false;
      btnSqBanter.classList.toggle('on', bOn);
      btnSqBanter.textContent = bOn ? onTxt : offTxt;
    }
    if (btnSqStream) {
      const sOn = currentSquad.streamsEnabled !== false;
      btnSqStream.classList.toggle('on', sOn);
      btnSqStream.textContent = sOn ? onTxt : offTxt;
    }
    if (btnSqAvoid) {
      const aOn = currentSquad.avoidWorkArea !== false;
      btnSqAvoid.classList.toggle('on', aOn);
      btnSqAvoid.textContent = aOn ? onTxt : offTxt;
    }
    const activeCount = getEnabledSquadBots().length;
    if (squadWarnMsg) {
      const tooMany = activeCount > (currentSquad.maxRecommended || 4);
      squadWarnMsg.classList.toggle('hidden', !tooMany);
      if (tooMany) {
        squadWarnMsg.textContent = isEn()
          ? `⚠ ${activeCount} bots active simultaneously — keeping ≤4 active is recommended for smooth physics & low RAM.`
          : `⚠ Đang bật ${activeCount} con cùng lúc — khuyến nghị giữ ≤4 con để vật lý mượt và nhẹ máy nhất nhé!`;
      }
    }

    squadRosterList.innerHTML = '';
    const formLblMap = {
      astra: tr('formAstra'), saturn: tr('formSaturn'), prism: tr('formPrism'), atom: tr('formAtom'),
      lotus: tr('formLotus'), jarvis: tr('formJarvis'), quantum: tr('formQuantum'), fireflies: tr('formFireflies'),
    };
    for (const bot of currentSquad.companions || []) {
      const row = document.createElement('div');
      row.className = `squad-row${bot.enabled ? ' enabled' : ''}${editingBotId === bot.id ? ' sq-row-editing' : ''}`;
      const brainTag = BRAIN_SHORT[bot.brain] || bot.brain;
      const szPct = Math.round((Number(bot.scale) || (bot.isPrimary ? 1.0 : 0.85)) * 100);
      const formTag = formLblMap[bot.avatarForm || 'astra'] || 'Astra';
      const liveBadge = bot.smartVisionEnabled ? `<span class="sq-live-tag">👁️</span>` : '';
      const tiredBadge = bot.isTired ? `<span class="sq-tired-tag">😓</span>` : '';
      row.innerHTML = `
        <div class="squad-row-left">
          <span class="sq-dot" style="--sq-col:${escapeHtml(bot.accentHex || '#7dd3fc')}"></span>
          <div class="squad-row-info">
            <div class="squad-row-name">${escapeHtml(bot.name)}${liveBadge}${tiredBadge}</div>
            <div class="squad-row-meta">${escapeHtml(brainTag)} · ${escapeHtml(formTag)} · ${szPct}%</div>
          </div>
        </div>
        <div class="squad-row-actions"></div>
      `;
      row.addEventListener('click', () => openSquadEditor(bot, false));
      const acts = row.querySelector('.squad-row-actions');
      if (!bot.isPrimary) {
        const bTog = document.createElement('button');
        bTog.className = `switch-btn${bot.enabled ? ' on' : ''}`;
        bTog.textContent = bot.enabled ? onTxt : offTxt;
        bTog.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          const r = await window.pateeez.toggleSquadBot(bot.id, !bot.enabled);
          if (r?.squad) {
            currentSquad = r.squad;
            renderSquadBar();
            renderSquadRoster();
            applyIdentityUI();
          }
        });
        acts.appendChild(bTog);

        const bDel = document.createElement('button');
        bDel.className = 'note-del';
        bDel.textContent = '×';
        bDel.title = isEn() ? 'Delete profile' : 'Xóa profile';
        bDel.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          const r = await window.pateeez.deleteSquadBot(bot.id);
          if (r?.squad) {
            currentSquad = r.squad;
            if (editingBotId === bot.id) {
              const first = (currentSquad.companions || [])[0];
              if (first) openSquadEditor(first, false);
            }
            renderSquadBar();
            renderSquadRoster();
          }
        });
        acts.appendChild(bDel);
      } else {
        const badge = document.createElement('span');
        badge.className = 'conn-badge ok';
        badge.textContent = isEn() ? 'MAIN' : 'CHÍNH';
        acts.appendChild(badge);
      }
      squadRosterList.appendChild(row);
    }
  }

  async function refreshSquadUI() {
    if (!window.pateeez.getSquad) return;
    currentSquad = await window.pateeez.getSquad();
    renderSquadBar();
    renderSquadRoster();
  }

  function buildSquadEditorPayload() {
    const br = sqEdBrain.value;
    const sc = Math.max(0.55, Math.min(1.50, (Number(sqEdScale?.value) || 85) / 100));
    const oModel = (sqEdOllamaModel?.value || '').trim();
    const aModel = (sqEdApiModel?.value || '').trim();
    return {
      id: editingBotId || undefined,
      name: (sqEdName.value || '').trim(),
      brain: br,
      selfRef: sqEdSelf.value.trim() || 'tui',
      addressUser: sqEdAddr.value.trim() || 'bro',
      persona: sqEdPersona.value,
      customPersonaNote: sqEdNote.value.trim(),
      avatarForm: editingForm || 'astra',
      palette: sqEdPalette.value,
      customColor: sqEdCustomColor ? sqEdCustomColor.value : '#7dd3fc',
      orbSkin: sqEdSkin.value,
      talkLevel: sqEdTalk.value,
      scale: Number(sc.toFixed(2)),
      homeZone: editingHomeZone || 'auto',
      homeRx: editingHomeZone === 'custom' ? editingHomeRx : null,
      homeRy: editingHomeZone === 'custom' ? editingHomeRy : null,
      smartVisionEnabled: Boolean(editingSvEnabled),
      smartVisionIntervalSec: parseInt(sqEdSvInterval?.value, 10) || 180,
      smartVisionModel: (sqEdSvModel?.value || '').trim(),
      ollamaUrl: (sqEdOllamaUrl?.value || 'http://127.0.0.1:11434').trim(),
      ollamaModel: br === 'ollama' ? oModel : undefined,
      apiProvider: sqEdApiProvider ? sqEdApiProvider.value : 'gemini',
      apiModel: br === 'api' ? aModel : undefined,
      apiBaseUrl: sqEdApiBase ? sqEdApiBase.value.trim() : '',
      apiKey: br === 'api' ? sqEdKey.value.trim() : undefined,
      selectedModel: br === 'ollama' ? oModel : br === 'api' ? aModel : undefined,
    };
  }

  if (btnSquadAdd) btnSquadAdd.addEventListener('click', () => openSquadEditor(null));
  if (btnSqEdClose) btnSqEdClose.addEventListener('click', () => closeSquadEditor(true));
  if (sqEdBrain) sqEdBrain.addEventListener('change', syncSqEditorVisibility);
  if (btnSqFunny) {
    btnSqFunny.addEventListener('click', () => {
      const pool = getFunnyPool();
      if (!pool.length) return;
      const pick = pool[funnyPickIdx % pool.length];
      funnyPickIdx += 1;
      applyFunnyPreset(pick, !editingBotId);
      renderFunnyChips();
    });
  }
  document.querySelectorAll('.sq-form-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      editingForm = btn.dataset.form || 'astra';
      syncSqEditorFormUI();
      previewEditingBotLook();
    });
  });
  if (sqEdPalette) sqEdPalette.addEventListener('change', previewEditingBotLook);
  if (sqEdSkin) sqEdSkin.addEventListener('change', previewEditingBotLook);
  if (sqEdCustomColor) {
    sqEdCustomColor.addEventListener('input', () => {
      if (sqEdPalette) sqEdPalette.value = 'custom';
      previewEditingBotLook();
    });
  }
  if (sqEdApiProvider) {
    sqEdApiProvider.addEventListener('change', () => {
      const p = sqEdApiProvider.value;
      const defaults = { gemini: 'gemini-2.5-flash', openai: 'gpt-4o-mini', deepseek: 'deepseek-chat', openrouter: 'openai/gpt-4o-mini', custom: 'gpt-4o-mini' };
      if (sqEdApiModel) sqEdApiModel.value = defaults[p] || 'gpt-4o-mini';
    });
  }
  if (sqEdScale) {
    sqEdScale.addEventListener('input', () => {
      const pct = Number(sqEdScale.value) || 85;
      syncSqEditorSizeLabel(pct);
      if (editingBotId && window.pateeez.squadPreviewSize) {
        window.pateeez.squadPreviewSize(editingBotId, pct / 100);
      }
    });
  }
  document.querySelectorAll('.sq-sz-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pct = Number(btn.dataset.sz) || 100;
      syncSqEditorSizeLabel(pct);
      if (editingBotId && window.pateeez.squadPreviewSize) {
        window.pateeez.squadPreviewSize(editingBotId, pct / 100);
      }
    });
  });
  document.querySelectorAll('.sq-zone-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      editingHomeZone = btn.dataset.zone || 'auto';
      editingHomeRx = null;
      editingHomeRy = null;
      syncSqEditorPosUI();
      if (editingBotId && window.pateeez.squadPreviewPosition) {
        window.pateeez.squadPreviewPosition(editingBotId, editingHomeZone, null, null);
      }
    });
  });
  if (btnSqPinHere) {
    btnSqPinHere.addEventListener('click', async () => {
      if (!editingBotId || !window.pateeez.squadCapturePosition) return;
      const res = await window.pateeez.squadCapturePosition(editingBotId);
      if (res?.ok) {
        editingHomeZone = 'custom';
        editingHomeRx = res.rx;
        editingHomeRy = res.ry;
        if (res.squad) {
          currentSquad = res.squad;
          renderSquadRoster();
        }
        syncSqEditorPosUI();
      }
    });
  }
  if (btnSqEdSv) {
    btnSqEdSv.addEventListener('click', () => {
      editingSvEnabled = !editingSvEnabled;
      syncSqEditorSvUI();
    });
  }
  if (btnSqEdSvTest) {
    btnSqEdSvTest.addEventListener('click', async () => {
      const payload = buildSquadEditorPayload();
      let targetId = editingBotId;
      if (payload.name) {
        const res = await window.pateeez.saveSquadBot(payload);
        if (res?.squad) {
          currentSquad = res.squad;
          targetId = res.bot?.id || targetId;
          renderSquadBar();
          renderSquadRoster();
        }
      }
      if (window.pateeez.runSmartVisionNow) {
        await window.pateeez.runSmartVisionNow(targetId || 'pateeez-prime');
      }
    });
  }
  if (btnSqEdLogin) {
    btnSqEdLogin.addEventListener('click', () => {
      if (window.pateeez.squadLoginWeb) window.pateeez.squadLoginWeb(sqEdBrain.value);
    });
  }
  if (btnSqEdHideWeb) {
    btnSqEdHideWeb.addEventListener('click', () => window.pateeez.geminiHideBrowser());
  }
  if (btnSqEdSave) {
    btnSqEdSave.addEventListener('click', async () => {
      const payload = buildSquadEditorPayload();
      if (!payload.name) { sqEdName.focus(); return; }
      const res = await window.pateeez.saveSquadBot(payload);
      if (res?.squad) {
        currentSquad = res.squad;
        if (res.bot?.isPrimary) {
          currentProfile.botName = res.bot.name;
          currentProfile.selfRef = res.bot.selfRef;
          currentProfile.addressUser = res.bot.addressUser;
          currentProfile.persona = res.bot.persona;
          currentProfile.customPersonaNote = res.bot.customPersonaNote;
          currentConfig.orbScale = res.bot.scale;
          currentConfig.avatarForm = res.bot.avatarForm;
          currentConfig.orbSkin = res.bot.orbSkin;
          currentConfig.palette = res.bot.palette;
          currentConfig.customColor = res.bot.customColor;
        }
        if (res.bot) {
          editingBotId = res.bot.id;
          editingOrigScale = res.bot.scale;
          editingOrigLook = {
            avatarForm: res.bot.avatarForm,
            orbSkin: res.bot.orbSkin,
            palette: res.bot.palette,
            customColor: res.bot.customColor,
          };
        }
        renderSquadBar();
        renderSquadRoster();
        applyIdentityUI();
        if (btnSqEdSave) {
          const orig = btnSqEdSave.textContent;
          btnSqEdSave.textContent = '✓ Đã lưu';
          setTimeout(() => { btnSqEdSave.textContent = orig; }, 1100);
        }
        await refreshHealth();
      }
    });
  }
  if (btnSqBanter) {
    btnSqBanter.addEventListener('click', async () => {
      if (!currentSquad) return;
      currentSquad = await window.pateeez.setSquadOptions({ banterEnabled: currentSquad.banterEnabled === false });
      renderSquadRoster();
    });
  }
  if (btnSqStream) {
    btnSqStream.addEventListener('click', async () => {
      if (!currentSquad) return;
      currentSquad = await window.pateeez.setSquadOptions({ streamsEnabled: currentSquad.streamsEnabled === false });
      renderSquadRoster();
    });
  }
  if (btnSqAvoid) {
    btnSqAvoid.addEventListener('click', async () => {
      if (!currentSquad) return;
      currentSquad = await window.pateeez.setSquadOptions({ avoidWorkArea: currentSquad.avoidWorkArea === false });
      renderSquadRoster();
    });
  }
  if (btnSqDemoHit) btnSqDemoHit.addEventListener('click', () => window.pateeez.squadDemoAction('collision'));
  if (btnSqDemoOrbit) btnSqDemoOrbit.addEventListener('click', () => window.pateeez.squadDemoAction('orbit'));
  if (btnSqDemoGravity) btnSqDemoGravity.addEventListener('click', () => window.pateeez.squadDemoAction('gravity'));
  if (btnSqDemoFlyby) btnSqDemoFlyby.addEventListener('click', () => window.pateeez.squadDemoAction('flyby'));
  if (btnSqDemoTrain) btnSqDemoTrain.addEventListener('click', () => window.pateeez.squadDemoAction('train'));
  if (btnSqDemoScatter) btnSqDemoScatter.addEventListener('click', () => window.pateeez.squadDemoAction('scatter'));
  if (btnSqDemoBrand) btnSqDemoBrand.addEventListener('click', () => window.pateeez.squadDemoAction('brand_flex'));
  if (btnSqDemoDock) btnSqDemoDock.addEventListener('click', () => window.pateeez.squadDemoAction('dock'));

  if (window.pateeez.onHudSquadUpdated) {
    window.pateeez.onHudSquadUpdated((snap) => {
      if (!snap) return;
      currentSquad = snap;
      renderSquadBar();
      renderSquadRoster();
      renderControlCenter();
      applyIdentityUI();
      refreshHealth();
    });
  }

  async function refreshMemoryVaultUI() {
    if (!window.pateeez.getMemoryInfo) return;
    const info = await window.pateeez.getMemoryInfo().catch(() => null);
    if (!info) return;
    if (Array.isArray(info.notes)) {
      currentProfile.notes = info.notes;
      renderNotes(info.extraDocCount || 0, info.skillsCount || 0);
    }
    await refreshCommunitySkills();
  }

  // =========================================================================
  // HANDS-FREE VOICE INPUT ENGINE (Live MM:SS Clock + Send/Cancel Buttons!)
  // =========================================================================
  let isRecordingVoice = false;
  let isPttHold = false;
  let micStream = null;
  let micAudioCtx = null;
  let micProcessor = null;
  let micChunks = [];
  let micSampleRate = 16000;
  let speechDetected = false;
  let silenceSince = 0;
  let recordStartedAt = 0;
  let voiceClockTimer = null;

  function encodeMonoWav16k(floatChunks, inputRate) {
    let totalLen = 0;
    for (const c of floatChunks) totalLen += c.length;
    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (const c of floatChunks) {
      merged.set(c, offset);
      offset += c.length;
    }

    // Trim leading/trailing silence (keep ~90ms margin) & downsample to 10kHz mono so voice WAV is ~40% smaller & uploads/ingests much faster!
    const margin = Math.floor(inputRate * 0.09);
    let startIdx = 0;
    let endIdx = merged.length;
    const ampThresh = 0.011;
    for (let i = 0; i < merged.length; i += 64) {
      if (Math.abs(merged[i]) > ampThresh) { startIdx = Math.max(0, i - margin); break; }
    }
    for (let i = merged.length - 1; i >= startIdx; i -= 64) {
      if (Math.abs(merged[i]) > ampThresh) { endIdx = Math.min(merged.length, i + margin); break; }
    }
    const trimmed = endIdx - startIdx > inputRate * 0.18 ? merged.subarray(startIdx, endIdx) : merged;

    const targetRate = 10000;
    const ratio = inputRate / targetRate;
    const outLen = Math.max(1, Math.floor(trimmed.length / ratio));
    const pcm16 = new Int16Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const idx = Math.min(trimmed.length - 1, Math.floor(i * ratio));
      const s = Math.max(-1, Math.min(1, trimmed[idx]));
      pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }

    const byteLen = pcm16.length * 2;
    const buf = new ArrayBuffer(44 + byteLen);
    const view = new DataView(buf);
    const writeStr = (pos, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(pos + i, str.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + byteLen, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, targetRate, true);
    view.setUint32(28, targetRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, byteLen, true);
    new Uint8Array(buf, 44).set(new Uint8Array(pcm16.buffer));

    const bytes = new Uint8Array(buf);
    let binary = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    }
    return btoa(binary);
  }

  async function startVoiceRecording({ ptt = false } = {}) {
    const targetId = currentSquad?.activeBotId || 'pateeez-prime';
    if (isRecordingVoice || busyBots.has(targetId)) return;
    isPttHold = Boolean(ptt);
    try {
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      micAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
      micSampleRate = micAudioCtx.sampleRate || 44100;
      const source = micAudioCtx.createMediaStreamSource(micStream);
      micProcessor = micAudioCtx.createScriptProcessor(2048, 1, 1);

      micChunks = [];
      speechDetected = false;
      silenceSince = 0;
      recordStartedAt = performance.now();
      isRecordingVoice = true;

      btnMic.classList.add('recording');
      if (commandBar) commandBar.classList.add('ptt-active');
      cmdInput.classList.add('hidden');
      voiceRecPill.classList.remove('hidden');
      if (voiceHint) voiceHint.textContent = isPttHold ? tr('voiceHolding') : tr('voiceListening');
      const eqBars = Array.from(document.querySelectorAll('#voice-eq span'));
      const eqWeights = [0.45, 0.72, 0.95, 1.0, 0.92, 0.70, 0.44];
      voiceClock.textContent = '00:00';
      clearInterval(voiceClockTimer);
      voiceClockTimer = setInterval(() => {
        const sec = Math.floor((performance.now() - recordStartedAt) / 1000);
        const m = String(Math.floor(sec / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        voiceClock.textContent = `${m}:${s}`;
      }, 300);

      micProcessor.onaudioprocess = (ev) => {
        if (!isRecordingVoice) return;
        const ch = ev.inputBuffer.getChannelData(0);
        micChunks.push(new Float32Array(ch));

        let sumSq = 0;
        for (let i = 0; i < ch.length; i++) sumSq += ch[i] * ch[i];
        const rms = Math.sqrt(sumSq / ch.length);
        const normLevel = Math.min(1, rms * 8.5);
        window.pateeez.sendVoiceAudioLevel(normLevel);
        if (eqBars.length) {
          const tNow = performance.now() * 0.012;
          for (let k = 0; k < eqBars.length; k++) {
            const wave = 0.25 + 0.75 * Math.abs(Math.sin(tNow + k * 0.85));
            const px = Math.round(3 + (normLevel * 12.5 * wave + 1.5 * wave) * eqWeights[k]);
            eqBars[k].style.height = `${Math.max(3, Math.min(16, px))}px`;
          }
        }

        const now = performance.now();
        if (rms > 0.008) {
          speechDetected = true;
          silenceSince = 0;
        } else if (!isPttHold) {
          // Only silence-stop in hands-free/click mode; NEVER cut off while holding push-to-talk!
          if (speechDetected) {
            if (!silenceSince) silenceSince = now;
            else if (now - silenceSince > 1150 && now - recordStartedAt > 850) {
              stopAndSubmitVoice(true);
            }
          } else if (now - recordStartedAt > 10000) {
            stopAndSubmitVoice(false);
          }
        }
      };

      source.connect(micProcessor);
      micProcessor.connect(micAudioCtx.destination);
    } catch (_) {
      isRecordingVoice = false;
      isPttHold = false;
      btnMic.classList.remove('recording');
      if (commandBar) commandBar.classList.remove('ptt-active');
      voiceRecPill.classList.add('hidden');
      cmdInput.classList.remove('hidden');
      cmdInput.placeholder = tr('noMic');
      setTimeout(applyIdentityUI, 2500);
    }
  }

  async function stopAndSubmitVoice(shouldSend = true, { forceSend = false } = {}) {
    if (!isRecordingVoice) return;
    const heldMs = performance.now() - recordStartedAt;
    isRecordingVoice = false;
    isPttHold = false;
    clearInterval(voiceClockTimer);
    btnMic.classList.remove('recording');
    if (commandBar) commandBar.classList.remove('ptt-active');
    voiceRecPill.classList.add('hidden');
    cmdInput.classList.remove('hidden');
    document.querySelectorAll('#voice-eq span').forEach((el) => { el.style.height = '4px'; });
    window.pateeez.sendVoiceAudioLevel(0);
    applyIdentityUI();

    const chunks = micChunks.slice();
    const rate = micSampleRate;
    const hadSpeech = speechDetected;
    micChunks = [];

    try { if (micProcessor) micProcessor.disconnect(); } catch (_) {}
    try { if (micStream) micStream.getTracks().forEach((t) => t.stop()); } catch (_) {}
    try { if (micAudioCtx) await micAudioCtx.close(); } catch (_) {}
    micProcessor = null;
    micStream = null;
    micAudioCtx = null;

    if (!shouldSend || !chunks.length) return;
    if (!hadSpeech && !(forceSend && heldMs >= 200)) return;

    const wavBase64 = encodeMonoWav16k(chunks, rate);
    const saved = await window.pateeez.saveTempMedia({ ext: 'wav', base64: wavBase64, prefix: 'voice' });
    if (saved?.ok && saved.filePath) {
      await submitVoiceFile(saved.filePath);
    }
  }

  async function submitVoiceFile(wavPath) {
    const targetId = currentSquad?.activeBotId || 'pateeez-prime';
    if (busyBots.has(targetId)) return;
    const typedExtra = cmdInput.value.trim();
    cmdInput.value = '';
    const useBubbleMode = activePane !== 'chat';
    if (activePane === 'models' || activePane === 'settings') setPane('none');

    if (!useBubbleMode) {
      appendUserMessage(typedExtra ? `🎙️ ${typedExtra}` : (isEn() ? '🎙️ [Voice Message]' : '🎙️ [Tin nhắn giọng nói]'));
      const bot = (currentProfile.botName || 'PATEEEZ').trim() || 'PATEEEZ';
      thinkingText.textContent = isEn() ? `${bot} is listening...` : `${bot} đang nghe & phản hồi...`;
      thinkingBar.classList.remove('hidden');
    }

    busyBots.add(targetId);
    syncSendBusyUI();
    liveStreamMsgEl = null;

    let res = null;
    try {
      res = await window.pateeez.runCommand({
        text:
          typedExtra ||
          (isEn()
            ? 'Reply concisely to this voice clip.'
            : 'Trả lời ngắn gọn đoạn ghi âm này.'),
        displayLabel: typedExtra ? `🎙️ ${typedExtra}` : (isEn() ? '🎙️ [Voice]' : '🎙️ [Giọng nói]'),
        attachments: [wavPath],
        voiceInput: true,
        withScreen: visionOn,
        bubbleReply: useBubbleMode,
        targetBotId: targetId,
      });
    } catch (err) {
      res = { ok: false, state: 'alert', reply: err?.message || 'Voice error.' };
    } finally {
      busyBots.delete(targetId);
      syncSendBusyUI();
    }
    finalizeBotChatTurn(useBubbleMode, res, { forceSpeak: true });
    refreshHealth();
  }

  btnMic.addEventListener('click', () => {
    if (isRecordingVoice) stopAndSubmitVoice(true, { forceSend: true });
    else startVoiceRecording({ ptt: false });
  });
  if (btnVoiceSend) btnVoiceSend.addEventListener('click', () => stopAndSubmitVoice(true, { forceSend: true }));
  if (btnVoiceCancel) btnVoiceCancel.addEventListener('click', () => stopAndSubmitVoice(false));

  if (window.pateeez.onHudToggleVoice) {
    window.pateeez.onHudToggleVoice(() => {
      if (isRecordingVoice) stopAndSubmitVoice(true, { forceSend: true });
      else startVoiceRecording({ ptt: false });
    });
  }
  if (window.pateeez.onHudVoicePtt) {
    window.pateeez.onHudVoicePtt((data) => {
      const act = data?.action || '';
      if (act === 'start') {
        if (isRecordingVoice) stopAndSubmitVoice(true, { forceSend: true });
        else startVoiceRecording({ ptt: Boolean(data?.ptt) });
      } else if (act === 'stop') {
        if (isRecordingVoice) stopAndSubmitVoice(data?.shouldSend !== false, { forceSend: true });
      } else if (act === 'release-tap') {
        isPttHold = false;
        if (isRecordingVoice && voiceHint) voiceHint.textContent = tr('voiceListening');
      }
    });
  }

  // =========================================================================
  // ATTACHMENTS, SNIP (Alt+S), PASTE (Ctrl+V) & DRAG-DROP ON HUD
  // =========================================================================
  btnAttach.addEventListener('click', async () => {
    const res = await window.pateeez.pickAttachmentFiles();
    if (res?.ok && Array.isArray(res.files) && res.files.length) {
      const first = res.files[0];
      stageContext({
        kind: 'file',
        files: res.files.map((f) => f.filePath),
        isImage: Boolean(first.isImage),
        thumbDataUrl: first.thumbDataUrl || '',
        label: res.files.length > 1 ? `📎 ${first.name} (+${res.files.length - 1})` : `📎 ${first.name}`,
      });
    }
  });

  btnSnip.addEventListener('click', async () => {
    await window.pateeez.startRegionSnip();
  });

  window.addEventListener('paste', async (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imgItem = items.find((it) => it.type && it.type.startsWith('image/'));
    if (imgItem) {
      e.preventDefault();
      const file = imgItem.getAsFile();
      if (!file) return;
      const dataUrl = await new Promise((resolve) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result || ''));
        fr.onerror = () => resolve('');
        fr.readAsDataURL(file);
      });
      if (!dataUrl) return;
      const m = dataUrl.match(/^data:image\/([a-z0-9+.-]+);base64,(.+)$/i);
      if (!m) return;
      const saved = await window.pateeez.saveTempMedia({ ext: 'png', base64: m[2], prefix: 'clip' });
      if (saved?.ok) {
        stageContext({
          kind: 'snip',
          files: [saved.filePath],
          isImage: true,
          thumbDataUrl: dataUrl,
          label: isEn() ? '📋 Pasted Image (Ctrl+V)' : '📋 Ảnh vừa dán (Ctrl+V)',
        });
      }
    }
  });

  hudRoot.addEventListener('dragover', (e) => {
    e.preventDefault();
    commandBar.classList.add('drag-hover');
  });
  hudRoot.addEventListener('dragleave', () => commandBar.classList.remove('drag-hover'));
  hudRoot.addEventListener('drop', async (e) => {
    e.preventDefault();
    commandBar.classList.remove('drag-hover');
    const files = Array.from(e.dataTransfer?.files || []);
    const paths = [];
    for (const f of files) {
      const p = window.pateeez.getFilePath ? window.pateeez.getFilePath(f) : f.path || '';
      if (p) paths.push(p);
    }
    if (paths.length) {
      const name = paths[0].split(/[\\/]/).pop();
      const isImg = /\.(png|jpe?g|webp|gif|bmp)$/i.test(name);
      stageContext({
        kind: 'file',
        files: paths,
        isImage: isImg,
        thumbDataUrl: isImg ? `file:///${encodeURI(paths[0].replace(/\\/g, '/'))}` : '',
        label: paths.length > 1 ? `📎 ${name} (+${paths.length - 1})` : `📎 ${name}`,
      });
    }
  });

  if (window.pateeez.onHudStageContext) {
    window.pateeez.onHudStageContext((ctx) => stageContext(ctx));
  }

  // =========================================================================
  // MULTI-BRAIN MODEL PICKER & SETTINGS
  // =========================================================================
  function syncBrainModeUI(bmode) {
    const mode = ['web', 'ollama', 'api'].includes(bmode) ? bmode : 'web';
    currentConfig.brainMode = mode;
    document.querySelectorAll('.brain-mode-opt').forEach((b) => b.classList.toggle('active', b.dataset.bmode === mode));
    if (bsubWeb) bsubWeb.classList.toggle('hidden', mode !== 'web');
    if (bsubOllama) bsubOllama.classList.toggle('hidden', mode !== 'ollama');
    if (bsubApi) bsubApi.classList.toggle('hidden', mode !== 'api');
  }

  document.querySelectorAll('.brain-mode-opt').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mode = btn.dataset.bmode || 'web';
      syncBrainModeUI(mode);
      await window.pateeez.saveConfig({ brainMode: mode });
      await refreshHealth();
      loadAccountModels(true);
    });
  });

  if (btnScanOllama) {
    btnScanOllama.addEventListener('click', async () => {
      const url = ((sqEdOllamaUrl && sqEdOllamaUrl.value) || 'http://127.0.0.1:11434').trim();
      btnScanOllama.textContent = '...';
      const res = await window.pateeez.listOllamaModels(url);
      btnScanOllama.textContent = tr('btnScanLocal');
      if (res?.ok && res.models?.length) {
        if (sqEdOllamaModel) sqEdOllamaModel.value = res.models[0].name;
      } else if (stGw) {
        stGw.textContent = isEn() ? 'Offline / Not running' : 'Chưa bật Ollama';
        stGw.className = 'conn-badge warn';
      }
    });
  }

  if (btnSaveKey) {
    btnSaveKey.addEventListener('click', async () => {
      const prov = selApiProvider ? selApiProvider.value : 'gemini';
      const keyVal = inpApiKey ? inpApiKey.value.trim() : '';
      const patch = {
        brainMode: 'api',
        apiProvider: prov,
        apiModel: (inpApiModel && inpApiModel.value.trim()) || 'gemini-2.5-flash',
        apiBaseUrl: (inpApiBase && inpApiBase.value.trim()) || '',
      };
      if (prov === 'gemini') patch.geminiApiKey = keyVal;
      else patch.openaiApiKey = keyVal;
      currentConfig = { ...currentConfig, ...patch };
      await window.pateeez.saveConfig(patch);
      await refreshHealth();
      loadAccountModels(true);
    });
  }

  function renderModelsList(data) {
    modelList.innerHTML = '';
    const models = data?.models || [];
    if (!models.length) {
      if (data?.mode === 'ollama') {
        modelsMeta.textContent = isEn()
          ? 'No local models detected. Start Ollama or LM Studio on your PC, then click ↻.'
          : 'Chưa thấy Model Local. Hãy bật Ollama hoặc LM Studio trên máy rồi bấm làm mới ↻.';
      } else if (data?.mode === 'claude_web' || data?.mode === 'chatgpt_web') {
        const webLbl = data.mode === 'claude_web' ? 'Claude Web' : 'ChatGPT Web';
        modelsMeta.textContent = isEn()
          ? `Sign in once to ${webLbl} to auto-discover unlocked models in your plan.`
          : `Hãy đăng nhập ${webLbl} 1 lần để tự đọc đúng các Model gói tài khoản của bạn.`;
        const loginBtn = document.createElement('button');
        loginBtn.className = 'chip-btn accent';
        loginBtn.style.gridColumn = 'span 2';
        loginBtn.textContent = isEn() ? `🔑 Sign in ${webLbl}` : `🔑 Đăng nhập ${webLbl}`;
        loginBtn.addEventListener('click', () => window.pateeez.squadLoginWeb && window.pateeez.squadLoginWeb(data.mode));
        modelList.appendChild(loginBtn);
      } else {
        modelsMeta.textContent = isEn()
          ? 'Sign in once to Google Gemini to auto-discover models in your tier (or switch Brain in Settings).'
          : 'Hãy đăng nhập Google Gemini để tự quét đúng các Model thuộc gói của bạn (hoặc đổi Bộ não trong Cài đặt).';
        const loginBtn = document.createElement('button');
        loginBtn.className = 'chip-btn accent';
        loginBtn.style.gridColumn = 'span 2';
        loginBtn.textContent = tr('btnLoginGoogle');
        loginBtn.addEventListener('click', () => setPane('onboard'));
        modelList.appendChild(loginBtn);
      }
      effortBar.classList.add('hidden');
      return;
    }

    modelsMeta.textContent =
      data.mode === 'ollama'
        ? (isEn() ? `Local Offline Models (${models.length}):` : `Model AI Offline trên máy bạn (${models.length}):`)
        : data.mode === 'api'
        ? (isEn() ? 'Cloud SSE Streaming Models:' : 'Chọn Model Cloud API (SSE Streaming):')
        : data.mode === 'claude_web'
        ? (isEn() ? `Claude Web unlocked models (${models.length}):` : `Các Model khả dụng trong tài khoản Claude (${models.length}):`)
        : data.mode === 'chatgpt_web'
        ? (isEn() ? `ChatGPT Web unlocked models (${models.length}):` : `Các Model khả dụng trong tài khoản ChatGPT (${models.length}):`)
        : (isEn() ? `Detected ${models.length} models in your Google account:` : `Phát hiện ${models.length} Model trong tài khoản Google của bạn:`);

    for (const m of models) {
      const btn = document.createElement('button');
      btn.className = `model-item${m.selected ? ' active' : ''}`;
      const displayName = m.label || m.name;
      btn.innerHTML =
        `<div class="model-item-top"><span>${escapeHtml(displayName)}</span>${m.selected ? '<span style="color:#6ee7b7">●</span>' : ''}</div>` +
        (m.desc ? `<div class="model-item-desc">${escapeHtml(m.desc)}</div>` : '');
      btn.addEventListener('click', async () => {
        const res = await window.pateeez.selectModel({
          name: m.name,
          effort: data.hasEffort ? selectedEffort : null,
          botId: currentSquad?.activeBotId || 'pateeez-prime',
        });
        if (res.ok) {
          engineText.textContent = shortModelName(displayName);
          cachedModels.currentModel = m.name;
          cachedModels.models = models.map((x) => ({ ...x, selected: x.name === m.name }));
          renderModelsList(cachedModels);
        }
      });
      modelList.appendChild(btn);
    }

    effortBar.classList.toggle('hidden', !data.hasEffort);
  }

  function shortModelName(label) {
    const s = String(label || '').replace(/^gemini\s+/i, '').trim();
    return s.slice(0, 18) || 'Gemini';
  }

  async function loadAccountModels(force = false) {
    modelsMeta.textContent = isEn() ? 'Syncing available models...' : 'Đang đồng bộ danh sách Model...';
    const targetBotId = currentSquad?.activeBotId || 'pateeez-prime';
    const data = await window.pateeez.listModels({ force: Boolean(force), botId: targetBotId });
    cachedModels = data || { ok: false, models: [] };
    if (data?.currentModel) engineText.textContent = shortModelName(data.currentModel);
    populateSmartModelDatalist(cachedModels.models || []);
    if (activePane === 'models') renderModelsList(cachedModels);
  }

  function populateSmartModelDatalist(models = []) {
    if (!sqEdSvModelsList) return;
    sqEdSvModelsList.innerHTML = '';
    for (const m of models) {
      const val = m.name || m.label;
      if (!val) continue;
      const opt = document.createElement('option');
      opt.value = val;
      if (m.desc) opt.label = m.desc;
      sqEdSvModelsList.appendChild(opt);
    }
  }

  btnModelPill.addEventListener('click', () => setPane(activePane === 'models' ? 'none' : 'models'));
  btnRefreshModels.addEventListener('click', () => loadAccountModels(true));

  document.querySelectorAll('.effort-opt').forEach((btn) => {
    btn.addEventListener('click', async () => {
      selectedEffort = btn.dataset.effort;
      document.querySelectorAll('.effort-opt').forEach((b) => b.classList.toggle('active', b === btn));
      if (cachedModels.currentModel) {
        await window.pateeez.selectModel({ name: cachedModels.currentModel, effort: selectedEffort });
      }
    });
  });

  // =========================================================================
  // CUSTOM HOTKEY RECORDER (Click-to-Record Global Shortcuts)
  // =========================================================================
  function syncHotkeysUI() {
    const hks = { ...DEFAULT_HKS, ...(currentConfig.hotkeys || {}) };
    document.querySelectorAll('.hk-recorder').forEach((btn) => {
      const k = btn.dataset.hk;
      btn.classList.toggle('recording', recordingHkTarget === btn);
      btn.textContent = recordingHkTarget === btn ? tr('hkPressKey') : (hks[k] || DEFAULT_HKS[k]);
    });
  }

  function keyEventToAccelerator(e) {
    const mods = [];
    if (e.ctrlKey) mods.push('CommandOrControl');
    if (e.altKey) mods.push('Alt');
    if (e.shiftKey) mods.push('Shift');
    if (e.metaKey) mods.push('Super');

    const ignoreKeys = ['Control', 'Alt', 'Shift', 'Meta', 'OS'];
    if (ignoreKeys.includes(e.key)) return '';
    if (!mods.length) return '';

    let mainKey = '';
    if (e.code === 'Space' || e.key === ' ') mainKey = 'Space';
    else if (/^Key([A-Z])$/.test(e.code)) mainKey = e.code.slice(3);
    else if (/^Digit(\d)$/.test(e.code)) mainKey = e.code.slice(5);
    else if (/^F([1-9]|1[0-2])$/.test(e.key)) mainKey = e.key.toUpperCase();
    else if (e.key && e.key.length === 1) mainKey = e.key.toUpperCase();
    if (!mainKey) return '';
    return [...mods, mainKey].join('+');
  }

  document.querySelectorAll('.hk-recorder').forEach((btn) => {
    btn.addEventListener('click', () => {
      recordingHkTarget = recordingHkTarget === btn ? null : btn;
      syncHotkeysUI();
    });
  });

  if (btnHkReset) {
    btnHkReset.addEventListener('click', async () => {
      recordingHkTarget = null;
      currentConfig.hotkeys = { ...DEFAULT_HKS };
      await window.pateeez.updateHotkeys(DEFAULT_HKS);
      syncHotkeysUI();
      applyIdentityUI();
    });
  }

  window.addEventListener(
    'keydown',
    async (e) => {
      if (!recordingHkTarget) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        recordingHkTarget = null;
        syncHotkeysUI();
        return;
      }
      const accel = keyEventToAccelerator(e);
      if (!accel) return;
      const slot = recordingHkTarget.dataset.hk;
      recordingHkTarget = null;
      currentConfig.hotkeys = { ...DEFAULT_HKS, ...(currentConfig.hotkeys || {}), [slot]: accel };
      await window.pateeez.updateHotkeys(currentConfig.hotkeys);
      syncHotkeysUI();
      applyIdentityUI();
    },
    true
  );

  // =========================================================================
  // PERSONA, AVATAR FORM, SMART TOGGLES & GITHUB UPDATE CHECKER
  // =========================================================================
  function syncPersonaUI(key) {
    const pDict = (I18N && I18N.PERSONA_I18N[currentLang]) || I18N.PERSONA_I18N.vi;
    selectedPersona = pDict[key] ? key : 'bua';
    const meta = pDict[selectedPersona];
    document.querySelectorAll('.persona-opt').forEach((b) => b.classList.toggle('active', b.dataset.persona === selectedPersona));
    if (obPersonaDesc) obPersonaDesc.textContent = meta.desc;
    if (setPersonaDesc) setPersonaDesc.textContent = meta.desc;
    if (valPersona) valPersona.textContent = meta.label;
  }

  document.querySelectorAll('.persona-opt').forEach((btn) => {
    btn.addEventListener('click', async () => {
      syncPersonaUI(btn.dataset.persona);
      currentProfile.persona = selectedPersona;
      await window.pateeez.saveProfile({ persona: selectedPersona });
    });
  });

  document.querySelectorAll('.form-opt').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const f = btn.dataset.form || 'astra';
      currentConfig.avatarForm = f;
      document.querySelectorAll('.form-opt').forEach((b) => b.classList.toggle('active', b === btn));
      window.pateeez.setShape('sphere');
      await window.pateeez.saveConfig({ avatarForm: f });
    });
  });

  document.querySelectorAll('.skin-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const sk = btn.dataset.skin || 'astra';
      currentConfig.orbSkin = sk;
      document.querySelectorAll('.skin-btn').forEach((b) => b.classList.toggle('active', b === btn));
      await window.pateeez.saveConfig({ orbSkin: sk });
    });
  });

  let cachedTtsVoices = [];
  async function loadTtsVoicesSelect() {
    if (!selTtsVoice) return;
    if (!cachedTtsVoices.length && window.pateeez.ttsVoices) {
      const r = await window.pateeez.ttsVoices().catch(() => null);
      if (r?.ok && Array.isArray(r.voices)) cachedTtsVoices = r.voices;
    }
    const list = cachedTtsVoices.length
      ? cachedTtsVoices
      : [
          { id: 'gtts_vi', label: '🇻🇳 Việt · Nữ chuẩn (Siêu nhanh)', labelEn: '🇻🇳 Vietnamese · Crisp Female (Fast)' },
          { id: 'gtts_vi_bua', label: '🇻🇳 Việt · Lanh lợi Bựa duyên', labelEn: '🇻🇳 Vietnamese · Witty Fast Female' },
          { id: 'gtts_vi_cute', label: '🇻🇳 Việt · Dễ thương Chibi (Cao trong)', labelEn: '🇻🇳 Vietnamese · Cute Bright Chibi' },
          { id: 'emma_multi', label: '🇻🇳🇬🇧 Emma · Nữ AI Tự nhiên (Việt/Anh)', labelEn: '🇺🇸 Emma · Neural Natural Female' },
          { id: 'brian_multi', label: '🇻🇳🇬🇧 Brian · Nam AI Trầm ấm (JARVIS)', labelEn: '🇺🇸 Brian · Neural Deep Male JARVIS' },
        ];
    const curVal = currentConfig.ttsVoice || 'gtts_vi';
    selTtsVoice.innerHTML = '';
    for (const v of list) {
      const opt = document.createElement('option');
      opt.value = v.id;
      opt.textContent = isEn() ? (v.labelEn || v.label) : v.label;
      selTtsVoice.appendChild(opt);
    }
    selTtsVoice.value = list.some((v) => v.id === curVal) ? curVal : list[0].id;
    const ccVoice = document.getElementById('cc-tts-voice');
    if (ccVoice) {
      ccVoice.innerHTML = '';
      for (const v of list) {
        const opt = document.createElement('option');
        opt.value = v.id;
        opt.textContent = isEn() ? (v.labelEn || v.label) : v.label;
        ccVoice.appendChild(opt);
      }
      ccVoice.value = selTtsVoice.value;
    }
  }

  function syncSmartToggles() {
    const sfxOn = currentConfig.sfxEnabled !== false;
    const proTtsOn = Boolean(currentConfig.proactiveSpeak);
    const ttsOn = Boolean(currentConfig.autoSpeak);
    const zenOn = currentConfig.zenFullscreen !== false;
    const gameOn = currentConfig.gameCoachEnabled !== false;
    const edgeOn = currentConfig.edgeDockEnabled !== false;
    const greetOn = currentProfile?.schedule?.greetingsEnabled !== false;
    const onTxt = tr('on');
    const offTxt = tr('off');
    if (btnSfxToggle) { btnSfxToggle.classList.toggle('on', sfxOn); btnSfxToggle.textContent = sfxOn ? onTxt : offTxt; }
    if (btnProactiveTtsToggle) { btnProactiveTtsToggle.classList.toggle('on', proTtsOn); btnProactiveTtsToggle.textContent = proTtsOn ? onTxt : offTxt; }
    if (btnTtsToggle) { btnTtsToggle.classList.toggle('on', ttsOn); btnTtsToggle.textContent = ttsOn ? onTxt : offTxt; }
    if (btnZenToggle) { btnZenToggle.classList.toggle('on', zenOn); btnZenToggle.textContent = zenOn ? onTxt : offTxt; }
    if (btnGameToggle) { btnGameToggle.classList.toggle('on', gameOn); btnGameToggle.textContent = gameOn ? onTxt : offTxt; }
    if (btnEdgeDockToggle) { btnEdgeDockToggle.classList.toggle('on', edgeOn); btnEdgeDockToggle.textContent = edgeOn ? onTxt : offTxt; }
    if (btnGreetToggle) { btnGreetToggle.classList.toggle('on', greetOn); btnGreetToggle.textContent = greetOn ? onTxt : offTxt; }
    const newsOn = Boolean(currentProfile.aiNewsEnabled);
    if (btnAiNews) { btnAiNews.classList.toggle('on', newsOn); btnAiNews.textContent = newsOn ? onTxt : offTxt; }
    const launchOn = currentConfig.autoLaunch !== false;
    if (btnAutoLaunch) { btnAutoLaunch.classList.toggle('on', launchOn); btnAutoLaunch.textContent = launchOn ? onTxt : offTxt; }
    const autoOn = currentConfig.autoMood !== false;
    if (btnAutoMood) { btnAutoMood.classList.toggle('on', autoOn); btnAutoMood.textContent = autoOn ? tr('autoMoodOn') : tr('autoMoodOff'); }
    loadTtsVoicesSelect();
    renderBrainVisionSummary();
    renderControlCenter();
  }

  // =========================================================================
  // ULTRA-MINIMAL CONTROL CENTER + ANTIGRAVITY MCP HUB + FISSION MODE CONTROLS
  // =========================================================================
  function renderControlCenter() {
    const onTxt = tr('on');
    const offTxt = tr('off');

    // 1. Squad Mode (Fission vs Parallel) + Bot Quick Pills
    const dMode = currentSquad?.displayMode === 'parallel' ? 'parallel' : 'fission';
    const bFis = document.getElementById('btn-cc-mode-fission');
    const bPar = document.getElementById('btn-cc-mode-parallel');
    if (bFis) bFis.classList.toggle('active', dMode === 'fission');
    if (bPar) bPar.classList.toggle('active', dMode === 'parallel');
    const bAdvFis = document.getElementById('btn-adv-fission-mode');
    if (bAdvFis) {
      bAdvFis.classList.toggle('on', dMode === 'fission');
      bAdvFis.textContent = dMode === 'fission' ? onTxt : offTxt;
    }
    const bFisBanter = document.getElementById('btn-fission-banter');
    if (bFisBanter) {
      const fbOn = currentConfig.fissionAmbientBanter !== false;
      bFisBanter.classList.toggle('on', fbOn);
      bFisBanter.textContent = fbOn ? onTxt : offTxt;
    }

    const ccPills = document.getElementById('cc-squad-pills');
    if (ccPills && currentSquad?.companions) {
      ccPills.innerHTML = '';
      for (const bot of currentSquad.companions) {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `cc-pill${bot.enabled ? ' on' : ''}`;
        pill.innerHTML =
          `<span class="sq-dot" style="--sq-col:${escapeHtml(bot.accentHex || '#7dd3fc')};opacity:${bot.enabled ? 1 : 0.38}"></span>` +
          `<span>${escapeHtml(bot.name)}</span>` +
          `<span class="cc-pill-edit" title="${isEn() ? 'Edit bot' : 'Chỉnh bot'}">⚙</span>`;
        pill.addEventListener('click', async (ev) => {
          if (ev.target && ev.target.classList.contains('cc-pill-edit')) {
            setSettingsView('advanced', true, 'personal');
            openSquadEditor(bot, false);
            return;
          }
          if (bot.isPrimary) {
            setSettingsView('advanced', true, 'personal');
            openSquadEditor(bot, false);
            return;
          }
          const r = await window.pateeez.toggleSquadBot(bot.id, !bot.enabled);
          if (r?.squad) {
            currentSquad = r.squad;
            renderSquadBar();
            renderSquadRoster();
            renderControlCenter();
            applyIdentityUI();
          }
        });
        ccPills.appendChild(pill);
      }
      const addPill = document.createElement('button');
      addPill.type = 'button';
      addPill.className = 'cc-pill';
      addPill.textContent = isEn() ? '+ Add Bot' : '+ Thêm';
      addPill.addEventListener('click', () => {
        setSettingsView('advanced', true, 'personal');
        openSquadEditor(null, true);
      });
      ccPills.appendChild(addPill);
    }

    // 2. Voice & Focus Mode & Sliders & Footer
    const ttsOn = Boolean(currentConfig.autoSpeak);
    const bCcTts = document.getElementById('btn-cc-tts-toggle');
    if (bCcTts) {
      bCcTts.classList.toggle('on', ttsOn);
      bCcTts.textContent = isEn() ? (ttsOn ? 'Speak: ON' : 'Speak: OFF') : (ttsOn ? 'Đọc: BẬT' : 'Đọc: TẮT');
    }
    const focusOn =
      (currentSquad ? currentSquad.avoidWorkArea !== false : true) &&
      currentConfig.gameCoachEnabled !== false &&
      currentConfig.zenFullscreen !== false;
    const bCcFocus = document.getElementById('btn-cc-focus');
    const stFocus = document.getElementById('cc-focus-state');
    if (bCcFocus) bCcFocus.classList.toggle('active', focusOn);
    if (stFocus) stFocus.textContent = focusOn ? onTxt : offTxt;

    const ccRngInt = document.getElementById('cc-rng-interval');
    const ccValInt = document.getElementById('cc-val-interval');
    if (ccRngInt) ccRngInt.value = String(secToSlider(currentProfile.talkIntervalSec || 300));
    if (ccValInt) ccValInt.textContent = formatInterval(currentProfile.talkIntervalSec || 300);

    const bCcAuto = document.getElementById('btn-cc-autolaunch');
    const launchOn = currentConfig.autoLaunch !== false;
    if (bCcAuto) {
      bCcAuto.classList.toggle('accent', launchOn);
      bCcAuto.textContent = `Win: ${launchOn ? onTxt : offTxt}`;
    }

    renderMcpUI();
  }

  function renderMcpUI() {
    const onTxt = tr('on');
    const offTxt = tr('off');
    const mcpOn = currentConfig.mcpEnabled !== false;
    const autoOn = currentConfig.mcpAutoRoute !== false;
    const snap = currentMcpSnapshot || { servers: [], enabledCount: 0, totalCachedTools: 0, agyAvailable: false, agyAgents: [] };
    const anti = currentAntiStatus || {};
    const antiOn = Boolean(anti.linkEnabled);
    const antiTag = antiOn ? (anti.liveConnected ? 'Anti Live · ' : 'Anti ON · ') : '';
    const badgeTxt = !mcpOn && !antiOn
      ? (isEn() ? 'Disabled' : 'Đang tắt')
      : snap.totalCachedTools > 0
      ? `${antiTag}${snap.enabledCount} MCP · ${snap.totalCachedTools} tools`
      : `${antiTag}${snap.enabledCount} MCP ${isEn() ? 'ready' : 'sẵn sàng'}`;

    for (const id of ['cc-mcp-badge', 'adv-mcp-badge']) {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = badgeTxt;
        el.className = `conn-badge ${(mcpOn && snap.enabledCount > 0) || antiOn ? 'ok' : 'warn'}`;
      }
    }
    for (const id of ['btn-cc-mcp-toggle', 'btn-adv-mcp-toggle']) {
      const el = document.getElementById(id);
      if (el) {
        el.classList.toggle('on', mcpOn);
        el.textContent = mcpOn ? onTxt : offTxt;
      }
    }
    const bAuto = document.getElementById('btn-mcp-autoroute');
    if (bAuto) {
      bAuto.classList.toggle('on', autoOn);
      bAuto.textContent = autoOn ? onTxt : offTxt;
    }

    // Antigravity Neural Link (Optional Two-Way MCP + Expression Sync) controls
    const antiBadge = document.getElementById('adv-anti-badge');
    const antiSub = document.getElementById('adv-anti-sub');
    const bAntiLink = document.getElementById('btn-anti-link-toggle');
    const bAntiExpr = document.getElementById('btn-anti-expr-sync');
    const bAntiDone = document.getElementById('btn-anti-done-notify');
    if (bAntiLink) {
      bAntiLink.classList.toggle('on', antiOn);
      bAntiLink.textContent = antiOn ? onTxt : offTxt;
    }
    if (bAntiExpr) {
      const exprOn = currentConfig.antigravityExprSync !== false;
      bAntiExpr.classList.toggle('on', exprOn);
      bAntiExpr.textContent = exprOn ? onTxt : offTxt;
    }
    if (bAntiDone) {
      const doneOn = currentConfig.antigravityDoneNotify !== false;
      bAntiDone.classList.toggle('on', doneOn);
      bAntiDone.textContent = doneOn ? onTxt : offTxt;
    }
    if (antiBadge) {
      if (!antiOn) {
        antiBadge.textContent = isEn() ? 'Optional · OFF' : 'Tùy chọn · TẮT';
        antiBadge.className = 'conn-badge';
      } else if (anti.liveConnected) {
        antiBadge.textContent = isEn() ? `Live · ${anti.livePhase || 'sync'}` : `Live · đồng bộ`;
        antiBadge.className = 'conn-badge ok';
      } else if (anti.pluginInstalled) {
        antiBadge.textContent = isEn() ? `Plugin Ready · :${anti.port || ''}` : `Plugin sẵn sàng · :${anti.port || ''}`;
        antiBadge.className = 'conn-badge ok';
      } else {
        antiBadge.textContent = isEn() ? 'Antigravity not found' : 'Chưa thấy Antigravity';
        antiBadge.className = 'conn-badge warn';
      }
    }
    if (antiSub && anti.pluginInstalled) {
      antiSub.textContent = anti.liveConnected
        ? (isEn()
          ? `Connected live with Antigravity (port ${anti.port}, ${anti.totalEvents || 0} synced events). Expressions & Fission auto-sync in real time.`
          : `Đang kết nối trực tiếp với Antigravity (cổng ${anti.port}, đã đồng bộ ${anti.totalEvents || 0} sự kiện). Biểu cảm & Phân thân tự đồng bộ theo thời gian thực.`)
        : (isEn()
          ? `Plugin installed at ~/.gemini/config/plugins/pateeez (port ${anti.port || 'off'}). Reload Antigravity once to see MCP server "pateeez" and live expression sync.`
          : `Đã cài Plugin MCP "pateeez" vào ~/.gemini/config/plugins/pateeez (cổng ${anti.port || 'tắt'}). Mở/tải lại phiên Antigravity là thấy ngay MCP PATEEEZ & tự đồng bộ biểu cảm.`);
    }

    // Control Center compact clickable server pills (Antigravity Neural Link pill FIRST + MCP servers)
    const ccList = document.getElementById('cc-mcp-pills');
    if (ccList) {
      ccList.innerHTML = '';
      const antiPill = document.createElement('button');
      antiPill.type = 'button';
      antiPill.className = `cc-pill${antiOn ? ' on' : ''}`;
      antiPill.innerHTML = `<span class="${antiOn ? 'cc-dot-ok' : 'cc-dot-off'}"></span><span>✦ Antigravity${anti.liveConnected ? ' · Live' : ''}</span>`;
      antiPill.title = isEn()
        ? 'Toggle optional Antigravity MCP Plugin & live expression sync'
        : 'Bật/Tắt tùy chọn Kết nối MCP với Antigravity & tự đồng bộ biểu cảm';
      antiPill.addEventListener('click', async () => {
        if (!window.pateeez.antigravityToggle) return;
        const r = await window.pateeez.antigravityToggle(!antiOn);
        if (r?.status) {
          currentAntiStatus = r.status;
          currentConfig.antigravityLinkEnabled = Boolean(r.status.linkEnabled);
          renderMcpUI();
        }
      });
      ccList.appendChild(antiPill);

      if (!snap.servers.length) {
        const hint = document.createElement('span');
        hint.className = 'tiny-sub';
        hint.textContent = isEn() ? 'Add external MCPs in Advanced.' : 'Thêm MCP ngoài ở Nâng cao.';
        ccList.appendChild(hint);
      } else {
        for (const s of snap.servers) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `cc-pill${mcpOn && s.enabled ? ' on' : ''}`;
          const tHint = s.toolCount > 0 ? ` (${s.toolCount})` : '';
          b.innerHTML = `<span class="${mcpOn && s.enabled ? 'cc-dot-ok' : 'cc-dot-off'}"></span><span>${escapeHtml(s.name)}${tHint}</span>`;
          b.title = `${s.name} — ${s.command} ${(s.args || []).join(' ')}`;
          b.addEventListener('click', async () => {
            if (!window.pateeez.mcpToggleServer) return;
            const r = await window.pateeez.mcpToggleServer(s.name, !s.enabled);
            if (r?.snapshot) {
              currentMcpSnapshot = r.snapshot;
              renderMcpUI();
            }
          });
          ccList.appendChild(b);
        }
      }
    }

    // Advanced Tab detailed MCP list
    const advList = document.getElementById('adv-mcp-server-list');
    if (advList) {
      advList.innerHTML = '';
      for (const s of snap.servers) {
        const row = document.createElement('div');
        row.className = 'mcp-row';
        const statusMeta = s.lastError
          ? `⚠ ${s.lastError.slice(0, 60)}`
          : s.toolCount > 0
          ? `${s.toolCount} tools · ${s.toolsPreview.slice(0, 4).join(', ')}`
          : `${s.source === 'antigravity' ? 'Antigravity' : 'Custom'} · ${s.command}`;
        row.innerHTML = `
          <div class="mcp-row-left">
            <span class="${s.enabled ? 'cc-dot-ok' : 'cc-dot-off'}"></span>
            <div class="mcp-row-info">
              <div class="mcp-row-name">${escapeHtml(s.name)} ${s.running ? '<span class="sq-live-tag">LIVE</span>' : ''}</div>
              <div class="mcp-row-meta">${escapeHtml(statusMeta)}</div>
            </div>
          </div>
          <div class="squad-row-actions"></div>
        `;
        const acts = row.querySelector('.squad-row-actions');
        const tog = document.createElement('button');
        tog.type = 'button';
        tog.className = `switch-btn${s.enabled ? ' on' : ''}`;
        tog.textContent = s.enabled ? onTxt : offTxt;
        tog.addEventListener('click', async () => {
          const r = await window.pateeez.mcpToggleServer(s.name, !s.enabled);
          if (r?.snapshot) { currentMcpSnapshot = r.snapshot; renderMcpUI(); }
        });
        acts.appendChild(tog);
        if (s.source === 'custom') {
          const del = document.createElement('button');
          del.type = 'button';
          del.className = 'note-del';
          del.textContent = '×';
          del.addEventListener('click', async () => {
            const r = await window.pateeez.mcpRemoveServer(s.name);
            if (r?.snapshot) { currentMcpSnapshot = r.snapshot; renderMcpUI(); }
          });
          acts.appendChild(del);
        }
        advList.appendChild(row);
      }
    }

    const agyBadge = document.getElementById('adv-agy-badge');
    const agySub = document.getElementById('adv-agy-sub');
    if (agyBadge) {
      agyBadge.textContent = snap.agyAvailable
        ? `${(snap.agyAgents || []).length || 'CLI'} agents`
        : (isEn() ? 'Not installed' : 'Chưa cài agy');
      agyBadge.className = `conn-badge ${snap.agyAvailable ? 'ok' : 'warn'}`;
    }
    if (agySub && snap.agyAgents?.length) {
      agySub.textContent = isEn()
        ? `Ready agents: ${snap.agyAgents.slice(0, 7).join(', ')}. Use /agy <task> anytime.`
        : `Agents phát hiện: ${snap.agyAgents.slice(0, 7).join(', ')}. Gõ /agy <việc lớn> để giao việc ngay.`;
    }
  }

  async function refreshMcpUI(forceScan = false) {
    const [snap, antiSt] = await Promise.all([
      window.pateeez.mcpGetStatus
        ? (forceScan && window.pateeez.mcpRefresh
            ? window.pateeez.mcpRefresh(true).catch(() => null)
            : window.pateeez.mcpGetStatus().catch(() => null))
        : Promise.resolve(null),
      window.pateeez.antigravityStatus ? window.pateeez.antigravityStatus().catch(() => null) : Promise.resolve(null),
    ]);
    if (snap) currentMcpSnapshot = snap;
    if (antiSt) currentAntiStatus = antiSt;
    if (snap || antiSt) renderMcpUI();
  }

  if (window.pateeez.onHudAntigravityUpdated) {
    window.pateeez.onHudAntigravityUpdated((st) => {
      if (st) {
        currentAntiStatus = st;
        renderMcpUI();
      }
    });
  }

  // Wire Control Center & MCP Hub interactive listeners once
  const btnOpenAdv = document.getElementById('btn-open-advanced');
  const btnBackCc = document.getElementById('btn-back-control');
  if (btnOpenAdv) btnOpenAdv.addEventListener('click', () => setSettingsView('advanced', true));
  if (btnBackCc) btnBackCc.addEventListener('click', () => setSettingsView('control', true));

  const setSquadDisplayMode = async (mode) => {
    if (!window.pateeez.setSquadOptions) return;
    currentSquad = await window.pateeez.setSquadOptions({ displayMode: mode });
    renderSquadRoster();
    renderControlCenter();
  };
  const bCcModeFis = document.getElementById('btn-cc-mode-fission');
  const bCcModePar = document.getElementById('btn-cc-mode-parallel');
  if (bCcModeFis) bCcModeFis.addEventListener('click', () => setSquadDisplayMode('fission'));
  if (bCcModePar) bCcModePar.addEventListener('click', () => setSquadDisplayMode('parallel'));
  const bAdvFisMode = document.getElementById('btn-adv-fission-mode');
  if (bAdvFisMode) {
    bAdvFisMode.addEventListener('click', () => {
      const next = currentSquad?.displayMode === 'parallel' ? 'fission' : 'parallel';
      setSquadDisplayMode(next);
    });
  }
  const bFisBanter = document.getElementById('btn-fission-banter');
  if (bFisBanter) {
    bFisBanter.addEventListener('click', async () => {
      currentConfig.fissionAmbientBanter = currentConfig.fissionAmbientBanter === false;
      renderControlCenter();
      await window.pateeez.saveConfig({ fissionAmbientBanter: currentConfig.fissionAmbientBanter });
    });
  }
  const bCcFisDemo = document.getElementById('btn-cc-fission-demo');
  if (bCcFisDemo) bCcFisDemo.addEventListener('click', () => window.pateeez.squadDemoAction('fission'));
  const bDemoFis = document.getElementById('btn-sq-demo-fission');
  if (bDemoFis) bDemoFis.addEventListener('click', () => window.pateeez.squadDemoAction('fission'));
  const bDemoFus = document.getElementById('btn-sq-demo-fusion');
  if (bDemoFus) bDemoFus.addEventListener('click', () => window.pateeez.squadDemoAction('fusion'));

  const toggleMcpMaster = async () => {
    currentConfig.mcpEnabled = currentConfig.mcpEnabled === false;
    renderMcpUI();
    await window.pateeez.saveConfig({ mcpEnabled: currentConfig.mcpEnabled });
  };
  for (const id of ['btn-cc-mcp-toggle', 'btn-adv-mcp-toggle']) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', toggleMcpMaster);
  }
  for (const id of ['btn-cc-mcp-refresh', 'btn-adv-mcp-refresh']) {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('click', async () => {
        const orig = el.textContent;
        el.textContent = '⏳';
        await refreshMcpUI(true);
        el.textContent = orig;
      });
    }
  }
  const bMcpAuto = document.getElementById('btn-mcp-autoroute');
  if (bMcpAuto) {
    bMcpAuto.addEventListener('click', async () => {
      currentConfig.mcpAutoRoute = currentConfig.mcpAutoRoute === false;
      renderMcpUI();
      await window.pateeez.saveConfig({ mcpAutoRoute: currentConfig.mcpAutoRoute });
    });
  }
  const bAgyLogin = document.getElementById('btn-agy-login');
  if (bAgyLogin) bAgyLogin.addEventListener('click', () => window.pateeez.mcpOpenAgyLogin && window.pateeez.mcpOpenAgyLogin());

  const bAntiToggle = document.getElementById('btn-anti-link-toggle');
  if (bAntiToggle) {
    bAntiToggle.addEventListener('click', async () => {
      if (!window.pateeez.antigravityToggle) return;
      const next = !Boolean(currentAntiStatus?.linkEnabled);
      const r = await window.pateeez.antigravityToggle(next);
      if (r?.status) {
        currentAntiStatus = r.status;
        currentConfig.antigravityLinkEnabled = Boolean(r.status.linkEnabled);
        renderMcpUI();
      }
    });
  }
  const bAntiExpr = document.getElementById('btn-anti-expr-sync');
  if (bAntiExpr) {
    bAntiExpr.addEventListener('click', async () => {
      currentConfig.antigravityExprSync = currentConfig.antigravityExprSync === false;
      renderMcpUI();
      await window.pateeez.saveConfig({ antigravityExprSync: currentConfig.antigravityExprSync });
    });
  }
  const bAntiDone = document.getElementById('btn-anti-done-notify');
  if (bAntiDone) {
    bAntiDone.addEventListener('click', async () => {
      currentConfig.antigravityDoneNotify = currentConfig.antigravityDoneNotify === false;
      renderMcpUI();
      await window.pateeez.saveConfig({ antigravityDoneNotify: currentConfig.antigravityDoneNotify });
    });
  }
  const bAntiSync = document.getElementById('btn-anti-sync-plugin');
  if (bAntiSync) {
    bAntiSync.addEventListener('click', async () => {
      if (!window.pateeez.antigravitySyncPlugin) return;
      const orig = bAntiSync.textContent;
      bAntiSync.textContent = '⏳ Đang cài...';
      const r = await window.pateeez.antigravitySyncPlugin();
      if (r?.status) currentAntiStatus = r.status;
      renderMcpUI();
      bAntiSync.textContent = r?.ok ? '✓ Đã đồng bộ!' : '⚠ Lỗi cài';
      setTimeout(() => { bAntiSync.textContent = orig; }, 1800);
    });
  }
  const bAntiTest = document.getElementById('btn-anti-test-sync');
  if (bAntiTest) {
    bAntiTest.addEventListener('click', async () => {
      if (!window.pateeez.antigravityTestSync) return;
      window.pateeez.closeHud();
      await window.pateeez.antigravityTestSync();
    });
  }
  const bMcpTry = document.getElementById('btn-mcp-try-slash');
  if (bMcpTry) {
    bMcpTry.addEventListener('click', () => {
      setPane('none');
      cmdInput.value = '/mcp ';
      cmdInput.focus();
    });
  }
  const bMcpAdd = document.getElementById('btn-mcp-add');
  if (bMcpAdd) {
    bMcpAdd.addEventListener('click', async () => {
      const name = (document.getElementById('inp-mcp-name')?.value || '').trim();
      const command = (document.getElementById('inp-mcp-cmd')?.value || '').trim();
      const args = (document.getElementById('inp-mcp-args')?.value || '').trim();
      if (!name || !command || !window.pateeez.mcpAddServer) return;
      const r = await window.pateeez.mcpAddServer({ name, command, args });
      if (r?.snapshot) {
        currentMcpSnapshot = r.snapshot;
        document.getElementById('inp-mcp-name').value = '';
        document.getElementById('inp-mcp-cmd').value = '';
        document.getElementById('inp-mcp-args').value = '';
        renderMcpUI();
      }
    });
  }

  // Control Center mirrored voice, focus, sliders, startup & quit
  const ccVoiceSel = document.getElementById('cc-tts-voice');
  if (ccVoiceSel) {
    ccVoiceSel.addEventListener('change', async () => {
      stopHudSpeech();
      currentConfig.ttsVoice = ccVoiceSel.value || 'gtts_vi';
      if (selTtsVoice) selTtsVoice.value = currentConfig.ttsVoice;
      await window.pateeez.saveConfig({ ttsVoice: currentConfig.ttsVoice });
    });
  }
  const bCcVoiceTest = document.getElementById('btn-cc-tts-test');
  if (bCcVoiceTest) {
    bCcVoiceTest.addEventListener('click', () => {
      if (btnTtsTest) btnTtsTest.click();
    });
  }
  const bCcTts = document.getElementById('btn-cc-tts-toggle');
  if (bCcTts) {
    bCcTts.addEventListener('click', async () => {
      currentConfig.autoSpeak = !Boolean(currentConfig.autoSpeak);
      syncSmartToggles();
      await window.pateeez.saveConfig({ autoSpeak: currentConfig.autoSpeak });
    });
  }
  const bCcFocus = document.getElementById('btn-cc-focus');
  if (bCcFocus) {
    bCcFocus.addEventListener('click', async () => {
      const next = !(
        (currentSquad ? currentSquad.avoidWorkArea !== false : true) &&
        currentConfig.gameCoachEnabled !== false &&
        currentConfig.zenFullscreen !== false
      );
      currentConfig.gameCoachEnabled = next;
      currentConfig.zenFullscreen = next;
      currentConfig.edgeDockEnabled = next;
      await window.pateeez.saveConfig({ gameCoachEnabled: next, zenFullscreen: next, edgeDockEnabled: next });
      if (window.pateeez.setSquadOptions) {
        currentSquad = await window.pateeez.setSquadOptions({ avoidWorkArea: next });
      }
      syncSmartToggles();
      renderSquadRoster();
    });
  }
  const bCcSnooze = document.getElementById('btn-cc-snooze');
  if (bCcSnooze) {
    bCcSnooze.addEventListener('click', () => {
      window.pateeez.snooze(60);
      const st = document.getElementById('cc-snooze-state');
      if (st) {
        st.textContent = isEn() ? 'Muted 1h' : 'Đã im 1h';
        setTimeout(() => { st.textContent = isEn() ? 'Ready' : 'Sẵn sàng'; }, 3000);
      }
    });
  }
  const ccRngOp = document.getElementById('cc-rng-opacity');
  if (ccRngOp) {
    ccRngOp.addEventListener('input', () => applyGlassOpacity(ccRngOp.value));
    ccRngOp.addEventListener('change', async () => {
      currentConfig.glassOpacity = Number(ccRngOp.value) || 78;
      await window.pateeez.saveConfig({ glassOpacity: currentConfig.glassOpacity });
    });
  }
  const ccRngInt = document.getElementById('cc-rng-interval');
  if (ccRngInt) {
    ccRngInt.addEventListener('input', () => {
      const s = sliderToSec(ccRngInt.value);
      if (rngInterval) rngInterval.value = ccRngInt.value;
      if (valInterval) valInterval.textContent = formatInterval(s);
      const lbl = document.getElementById('cc-val-interval');
      if (lbl) lbl.textContent = formatInterval(s);
    });
    ccRngInt.addEventListener('change', async () => {
      const s = sliderToSec(ccRngInt.value);
      currentProfile.talkIntervalSec = s;
      await window.pateeez.saveProfile({ talkIntervalSec: s });
    });
  }
  const bCcAuto = document.getElementById('btn-cc-autolaunch');
  if (bCcAuto) {
    bCcAuto.addEventListener('click', async () => {
      currentConfig.autoLaunch = currentConfig.autoLaunch === false;
      syncSmartToggles();
      await window.pateeez.setAutoLaunch(currentConfig.autoLaunch);
    });
  }
  const bCcQuit = document.getElementById('btn-cc-quit');
  if (bCcQuit) bCcQuit.addEventListener('click', () => window.pateeez.quit());

  // Seamless Auto-Save inside Bot Inspector when editing an existing bot (Apple HIG — zero forgotten saves!)
  function scheduleBotAutoSave() {
    if (!editingBotId || !btnSqEdSave) return;
    clearTimeout(autoSaveBotTimer);
    autoSaveBotTimer = setTimeout(() => {
      if (editingBotId && (sqEdName?.value || '').trim()) {
        btnSqEdSave.click();
      }
    }, 520);
  }
  [sqEdName, sqEdBrain, sqEdSelf, sqEdAddr, sqEdPersona, sqEdNote, sqEdPalette, sqEdSkin, sqEdTalk, sqEdScale, sqEdSvInterval, sqEdSvModel].forEach((el) => {
    if (el) el.addEventListener('change', scheduleBotAutoSave);
  });
  document.querySelectorAll('.sq-form-opt, .sq-zone-btn, .sq-sz-preset').forEach((el) => {
    el.addEventListener('click', scheduleBotAutoSave);
  });

  // --- Custom Natural Reminders UI Handlers ---
  function syncRemModeInputs() {
    if (!selRemMode) return;
    const isInt = selRemMode.value === 'interval';
    if (inpRemTime) inpRemTime.classList.toggle('hidden', isInt);
    if (inpRemMin) inpRemMin.classList.toggle('hidden', !isInt);
  }
  if (selRemMode) selRemMode.addEventListener('change', syncRemModeInputs);

  function renderReminders() {
    if (!remList) return;
    const list = Array.isArray(currentProfile.customReminders) ? currentProfile.customReminders : [];
    if (valRemCount) valRemCount.textContent = String(list.length);
    remList.innerHTML = '';
    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'tiny-sub';
      empty.textContent = tr('remEmpty');
      remList.appendChild(empty);
      return;
    }
    for (const r of list) {
      const row = document.createElement('div');
      row.className = `note-item rem-item${r.enabled === false ? ' off' : ''}`;
      const badgeTxt =
        r.mode === 'interval'
          ? `${r.intervalMin || 60}m`
          : r.mode === 'once'
          ? `1× ${r.time || '09:00'}`
          : r.time || '09:00';
      row.innerHTML =
        `<div class="rem-item-left"><span class="rem-badge">${escapeHtml(badgeTxt)}</span>` +
        `<span class="rem-text" title="${escapeHtml(r.text)}">${escapeHtml(r.text)}</span></div>` +
        `<div class="rem-item-btns"><button class="mini-pill-btn rem-test-btn">${escapeHtml(tr('remTest'))}</button>` +
        `<button class="mini-pill-btn rem-tog-btn">${r.enabled === false ? tr('off') : tr('on')}</button>` +
        `<button class="note-del rem-del-btn">×</button></div>`;
      row.querySelector('.rem-test-btn').addEventListener('click', () => {
        if (window.pateeez.testReminder) window.pateeez.testReminder(r.id);
      });
      row.querySelector('.rem-tog-btn').addEventListener('click', async () => {
        const res = await window.pateeez.saveReminder({ action: 'toggle', id: r.id });
        if (res?.ok) { currentProfile.customReminders = res.list; renderReminders(); }
      });
      row.querySelector('.rem-del-btn').addEventListener('click', async () => {
        const res = await window.pateeez.saveReminder({ action: 'delete', id: r.id });
        if (res?.ok) { currentProfile.customReminders = res.list; renderReminders(); }
      });
      remList.appendChild(row);
    }
  }

  async function submitNewReminder() {
    if (!inpRemText || !window.pateeez.saveReminder) return;
    const text = inpRemText.value.trim();
    if (!text) return;
    const mode = selRemMode ? selRemMode.value : 'daily';
    const time = inpRemTime ? inpRemTime.value || '09:00' : '09:00';
    const intervalMin = inpRemMin ? parseInt(inpRemMin.value, 10) || 60 : 60;
    const res = await window.pateeez.saveReminder({ action: 'add', text, mode, time, intervalMin });
    if (res?.ok) {
      inpRemText.value = '';
      currentProfile.customReminders = res.list;
      renderReminders();
    }
  }
  if (btnAddRem) btnAddRem.addEventListener('click', submitNewReminder);
  if (inpRemText) {
    inpRemText.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' && !cmdInput.value.trim()) {
      const act = getEnabledSquadBots();
      if (act.length >= 2 && window.pateeez.setActiveBot) {
        e.preventDefault();
        const order = [...act.map((b) => b.id), 'all'];
        const cur = currentSquad?.activeBotId || 'pateeez-prime';
        const nextId = order[(order.indexOf(cur) + 1) % order.length];
        window.pateeez.setActiveBot(nextId).then((snap) => {
          currentSquad = snap;
          renderSquadBar();
          applyIdentityUI();
          refreshHealth();
        });
        return;
      }
    }

    if (e.key === 'Enter') { e.preventDefault(); submitNewReminder(); }
    });
  }

  // --- Super-Smart Live Vision Quick Test Button (runs on currently selected bot) ---
  if (btnSmartTest) {
    btnSmartTest.addEventListener('click', async () => {
      if (window.pateeez.runSmartVisionNow) {
        const activeId = currentSquad?.activeBotId && currentSquad.activeBotId !== 'all' ? currentSquad.activeBotId : 'pateeez-prime';
        await window.pateeez.runSmartVisionNow(activeId);
      }
    });
  }

  if (btnSfxToggle) {
    btnSfxToggle.addEventListener('click', async () => {
      currentConfig.sfxEnabled = currentConfig.sfxEnabled === false;
      syncSmartToggles();
      await window.pateeez.saveConfig({ sfxEnabled: currentConfig.sfxEnabled });
    });
  }
  if (btnProactiveTtsToggle) {
    btnProactiveTtsToggle.addEventListener('click', async () => {
      currentConfig.proactiveSpeak = !Boolean(currentConfig.proactiveSpeak);
      syncSmartToggles();
      await window.pateeez.saveConfig({ proactiveSpeak: currentConfig.proactiveSpeak });
    });
  }
  if (btnTtsToggle) {
    btnTtsToggle.addEventListener('click', async () => {
      currentConfig.autoSpeak = !Boolean(currentConfig.autoSpeak);
      syncSmartToggles();
      await window.pateeez.saveConfig({ autoSpeak: currentConfig.autoSpeak });
    });
  }
  if (selTtsVoice) {
    selTtsVoice.addEventListener('change', async () => {
      stopHudSpeech();
      currentConfig.ttsVoice = selTtsVoice.value || 'gtts_vi';
      await window.pateeez.saveConfig({ ttsVoice: currentConfig.ttsVoice });
    });
  }
  if (btnTtsTest) {
    btnTtsTest.addEventListener('click', () => {
      const bot = (currentProfile.botName || 'PATEEEZ').trim() || 'PATEEEZ';
      const sample = isEn()
        ? `Hey there! I'm ${bot} testing my voice right now.`
        : `Chào bro! Tui là ${bot}, giọng tiếng Việt này nghe mượt không nè?`;
      speakInHud(sample, btnTtsTest);
    });
  }
  if (btnZenToggle) {
    btnZenToggle.addEventListener('click', async () => {
      currentConfig.zenFullscreen = currentConfig.zenFullscreen === false;
      syncSmartToggles();
      await window.pateeez.saveConfig({ zenFullscreen: currentConfig.zenFullscreen });
    });
  }
  if (btnGameToggle) {
    btnGameToggle.addEventListener('click', async () => {
      currentConfig.gameCoachEnabled = currentConfig.gameCoachEnabled === false;
      syncSmartToggles();
      await window.pateeez.saveConfig({ gameCoachEnabled: currentConfig.gameCoachEnabled });
    });
  }
  if (btnEdgeDockToggle) {
    btnEdgeDockToggle.addEventListener('click', async () => {
      currentConfig.edgeDockEnabled = currentConfig.edgeDockEnabled === false;
      syncSmartToggles();
      await window.pateeez.saveConfig({ edgeDockEnabled: currentConfig.edgeDockEnabled });
    });
  }
  if (rngOpacity) {
    let opDebounce = null;
    rngOpacity.addEventListener('input', () => {
      const val = Number(rngOpacity.value) || 78;
      currentConfig.glassOpacity = val;
      applyGlassOpacity(val);
      clearTimeout(opDebounce);
      opDebounce = setTimeout(() => window.pateeez.saveConfig({ glassOpacity: val }), 120);
    });
  }
  if (btnGreetToggle) {
    btnGreetToggle.addEventListener('click', async () => {
      currentProfile.schedule = { ...(currentProfile.schedule || {}), greetingsEnabled: currentProfile?.schedule?.greetingsEnabled === false };
      syncSmartToggles();
      await window.pateeez.saveProfile({ schedule: currentProfile.schedule });
    });
  }
  const bindScheduleSelect = (el, section, field) => {
    if (!el) return;
    el.addEventListener('change', async () => {
      const val = parseInt(el.value, 10);
      if (!Number.isFinite(val)) return;
      currentProfile[section] = { ...(currentProfile[section] || {}), [field]: val };
      await window.pateeez.saveProfile({ [section]: currentProfile[section] });
    });
  };
  bindScheduleSelect(selWorkStart, 'schedule', 'workStartHour');
  bindScheduleSelect(selLunchHr, 'schedule', 'lunchHour');
  bindScheduleSelect(selWorkEnd, 'schedule', 'eveningHour');
  bindScheduleSelect(selLateHr, 'schedule', 'lateNightHour');
  bindScheduleSelect(selEyeMin, 'thresholds', 'eyeBreakMin');
  bindScheduleSelect(selMoveMin, 'thresholds', 'moveBreakMin');

  if (btnOpenGithub) {
    btnOpenGithub.addEventListener('click', () => {
      window.pateeez.openExternal(I18N ? I18N.GITHUB_URL : 'https://github.com/despateee/pateeez');
    });
  }

  if (btnCheckUpdate) {
    btnCheckUpdate.addEventListener('click', async () => {
      btnCheckUpdate.textContent = '...';
      const res = await window.pateeez.checkUpdate();
      btnCheckUpdate.textContent = tr('btnCheckUpdate');
      if (!updateStatusMsg) return;
      updateStatusMsg.classList.remove('hidden');
      if (!res?.ok) {
        updateStatusMsg.textContent = isEn()
          ? `Could not reach GitHub Releases right now (Current: v${res?.currentVersion || '2.1.0'}).`
          : `Chưa kết nối được GitHub Releases (Bản hiện tại: v${res?.currentVersion || '2.1.0'}).`;
        return;
      }
      if (res.upToDate) {
        updateStatusMsg.textContent = isEn()
          ? `✅ You're on the latest version (v${res.currentVersion}).`
          : `✅ Bạn đang dùng bản mới nhất (v${res.currentVersion}).`;
      } else {
        updateStatusMsg.innerHTML = isEn()
          ? `🚀 New version **v${escapeHtml(res.latestVersion)}** is out! Opening download page...`
          : `🚀 Đã có bản mới **v${escapeHtml(res.latestVersion)}**! Đang mở trang tải...`;
        window.pateeez.openExternal(res.downloadUrl || res.releaseUrl);
      }
    });
  }

  let idSaveTimer = null;
  function scheduleIdentitySave() {
    applyIdentityUI();
    clearTimeout(idSaveTimer);
    idSaveTimer = setTimeout(() => {
      window.pateeez.saveProfile({
        botName: currentProfile.botName,
        userName: currentProfile.userName,
        selfRef: currentProfile.selfRef,
        addressUser: currentProfile.addressUser,
        customPersonaNote: currentProfile.customPersonaNote,
      });
    }, 240);
  }

  if (inpBotName) {
    inpBotName.addEventListener('input', () => {
      currentProfile.botName = inpBotName.value.trim() || 'PATEEEZ';
      if (obBotName) obBotName.value = inpBotName.value;
      scheduleIdentitySave();
    });
  }
  if (inpUserName) {
    inpUserName.addEventListener('input', () => {
      currentProfile.userName = inpUserName.value.trim();
      if (obUserName) obUserName.value = inpUserName.value;
      scheduleIdentitySave();
    });
  }
  if (inpSelfRef) {
    inpSelfRef.addEventListener('input', () => {
      currentProfile.selfRef = inpSelfRef.value.trim() || (isEn() ? 'I' : 'tui');
      if (obSelf) obSelf.value = inpSelfRef.value;
      scheduleIdentitySave();
    });
  }
  if (inpAddr) {
    inpAddr.addEventListener('input', () => {
      currentProfile.addressUser = inpAddr.value.trim() || 'bro';
      if (obAddr) obAddr.value = inpAddr.value;
      scheduleIdentitySave();
    });
  }
  if (inpCustomPersona) {
    inpCustomPersona.addEventListener('input', () => {
      currentProfile.customPersonaNote = inpCustomPersona.value.trim();
      scheduleIdentitySave();
    });
  }

  if (btnPreviewPersona) {
    btnPreviewPersona.addEventListener('click', async () => {
      const payload = buildSquadEditorPayload();
      let targetId = editingBotId;
      if (payload.name) {
        const res = await window.pateeez.saveSquadBot(payload);
        if (res?.squad) {
          currentSquad = res.squad;
          targetId = res.bot?.id || targetId;
          renderSquadBar();
          renderSquadRoster();
        }
      }
      await window.pateeez.previewPersona(targetId || 'pateeez-prime');
    });
  }

  // --- Onboarding Flow ---
  async function finishOnboarding(hideBrowser = true) {
    clearInterval(loginPollTimer);
    window.pateeez.pinLogin(false);
    if (hideBrowser) await window.pateeez.geminiHideBrowser().catch(() => {});

    const botName = (obBotName.value || 'PATEEEZ').trim() || 'PATEEEZ';
    const userName = (obUserName.value || '').trim();
    const selfRef = (obSelf.value || (isEn() ? 'I' : 'tui')).trim();
    const addr = (obAddr.value || 'bro').trim() || 'bro';
    const prof = obProf.value || 'Tổng hợp';

    currentProfile.botName = botName;
    currentProfile.userName = userName;
    currentProfile.selfRef = selfRef;
    currentProfile.addressUser = addr;
    currentProfile.profession = prof;
    currentProfile.persona = selectedPersona;
    currentProfile.lang = currentLang;
    currentProfile.onboardingDone = true;

    await window.pateeez.saveProfile({
      lang: currentLang,
      botName,
      userName,
      selfRef,
      addressUser: addr,
      profession: prof,
      persona: selectedPersona,
      onboardingDone: true,
    });

    if (inpBotName) inpBotName.value = botName;
    if (inpUserName) inpUserName.value = userName;
    if (inpSelfRef) inpSelfRef.value = selfRef;
    if (inpAddr) inpAddr.value = addr;
    if (inpProf) inpProf.value = prof;
    applyIdentityUI();

    window.pateeez.setShape('crown');
    setPane('none');
    await window.pateeez.previewPersona();
    await refreshHealth();
    loadAccountModels(true);
  }

  btnObLogin.addEventListener('click', async () => {
    btnObLogin.disabled = true;
    window.pateeez.pinLogin(true);
    obStatus.textContent = isEn() ? 'Opening Google Gemini Sign-In...' : 'Đang mở trình duyệt đăng nhập Google Gemini...';
    const res = await window.pateeez.geminiLogin();
    btnObLogin.disabled = false;
    if (!res.ok) {
      obStatus.textContent = res.error || 'Browser not found.';
      return;
    }
    if (res.status?.ready) {
      await finishOnboarding(true);
      return;
    }
    obStatus.textContent = isEn()
      ? 'Browser opened! Sign in to Google — PATEEEZ will auto-hide the window and sync your models as soon as you finish.'
      : 'Trình duyệt đã mở! Hãy đăng nhập Gmail — Bot sẽ tự ẩn cửa sổ và quét Model của bạn ngay khi xong.';
    btnObHideDone.classList.remove('hidden');

    clearInterval(loginPollTimer);
    loginPollTimer = setInterval(async () => {
      const st = await window.pateeez.getStatus();
      if (st.ready) await finishOnboarding(true);
    }, 2000);
  });
  btnObHideDone.addEventListener('click', () => finishOnboarding(true));
  btnObSkip.addEventListener('click', () => finishOnboarding(false));

  // =========================================================================
  // RICH MARKDOWN 2.0 (Bug #8 Fixed: Safe 5-char HTML & Attribute Escaping)
  // =========================================================================
  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function stripMdPlain(md) {
    return String(md || '')
      .replace(/```[\w-]*\n([\s\S]*?)```/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .trim();
  }

  function renderMarkdown(md) {
    const blocks = [];
    const text = String(md || '').replace(/```([\w-]*)\n([\s\S]*?)```/g, (_m, lang, code) => {
      const idx = blocks.length;
      blocks.push({ lang: lang || 'code', code: code.trimEnd() });
      return `@@CODEBLOCK_${idx}@@`;
    });

    const inlineFmt = (line) =>
      escapeHtml(line)
        .replace(/\[([^\]]+)\]\(((?:https?|file):\/\/[^\s)&]+)\)/g, '<a class="chat-link" href="#" data-href="$2">$1 ↗</a>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>');

    const lines = text.split('\n');
    let html = '';
    let listTag = '';
    let tableRows = [];

    const flushList = () => { if (listTag) { html += `</${listTag}>`; listTag = ''; } };
    const flushTable = () => {
      if (!tableRows.length) return;
      let t = '<table>';
      tableRows.forEach((row, idx) => {
        if (/^[\s|:-]+$/.test(row)) return;
        const cells = row.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        const tag = idx === 0 ? 'th' : 'td';
        t += `<tr>${cells.map((c) => `<${tag}>${inlineFmt(c)}</${tag}>`).join('')}</tr>`;
      });
      t += '</table>';
      html += t;
      tableRows = [];
    };

    const pasteLbl = tr('toastPaste');
    for (const raw of lines) {
      const trLine = raw.trim();
      if (!trLine) { flushList(); flushTable(); continue; }
      if (trLine.startsWith('|') && trLine.endsWith('|')) {
        flushList();
        tableRows.push(trLine);
        continue;
      }
      flushTable();

      const mBlock = trLine.match(/^@@CODEBLOCK_(\d+)@@$/);
      if (mBlock) {
        flushList();
        const b = blocks[Number(mBlock[1])];
        const enc = encodeURIComponent(b.code);
        html +=
          `<div class="code-block"><div class="code-hdr"><span>${escapeHtml(b.lang)}</span>` +
          `<div style="display:flex;gap:4px;"><button class="copy-btn" data-copy="${enc}">Copy</button>` +
          `<button class="copy-btn" data-paste="${enc}">${escapeHtml(pasteLbl)}</button></div></div>` +
          `<pre>${escapeHtml(b.code)}</pre></div>`;
        continue;
      }
      const mHead = trLine.match(/^(#{1,4})\s+(.*)$/);
      if (mHead) {
        flushList();
        const hTag = mHead[1].length <= 2 ? 'h3' : 'h4';
        html += `<${hTag}>${inlineFmt(mHead[2])}</${hTag}>`;
        continue;
      }
      const mQuote = trLine.match(/^>\s+(.*)$/);
      if (mQuote) {
        flushList();
        html += `<blockquote>${inlineFmt(mQuote[1])}</blockquote>`;
        continue;
      }
      const mUl = raw.match(/^\s*[-*•]\s+(.*)$/);
      if (mUl) {
        if (listTag !== 'ul') { flushList(); html += '<ul>'; listTag = 'ul'; }
        html += `<li>${inlineFmt(mUl[1])}</li>`;
        continue;
      }
      const mOl = raw.match(/^\s*\d+[.)]\s+(.*)$/);
      if (mOl) {
        if (listTag !== 'ol') { flushList(); html += '<ol>'; listTag = 'ol'; }
        html += `<li>${inlineFmt(mOl[1])}</li>`;
        continue;
      }
      flushList();
      html += `<p>${inlineFmt(raw)}</p>`;
    }
    flushList();
    flushTable();
    return html || `<p>${escapeHtml(md)}</p>`;
  }

  let hudAudio = null;
  let hudTtsToken = 0;
  let hudActiveSpeakBtn = null;

  function stopHudSpeech() {
    hudTtsToken += 1;
    if (hudAudio) {
      try { hudAudio.pause(); hudAudio.src = ''; } catch (_) {}
      hudAudio = null;
    }
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
    if (hudActiveSpeakBtn) {
      hudActiveSpeakBtn.textContent = hudActiveSpeakBtn === btnTtsTest ? tr('btnTestVoice') : (isEn() ? '🔊 Speak' : '🔊 Nghe');
      hudActiveSpeakBtn = null;
    }
    window.pateeez.notifySpeaking(false);
  }

  function splitHudTtsChunks(text) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 800);
    if (!clean) return [];
    const parts = clean.split(/(?<=[.!?\n;])\s+/).map((s) => s.trim()).filter(Boolean);
    const out = [];
    for (const p of parts) {
      if (p.length <= 165) {
        if (out.length && out[out.length - 1].length + p.length + 1 <= 155) out[out.length - 1] += ' ' + p;
        else out.push(p);
      } else {
        const words = p.split(' ');
        let cur = '';
        for (const w of words) {
          if ((cur + ' ' + w).trim().length > 160 && cur) { out.push(cur); cur = w; }
          else cur = (cur + ' ' + w).trim();
        }
        if (cur) out.push(cur);
      }
    }
    return out.slice(0, 6);
  }

  async function speakInHud(raw, btn) {
    const stopLbl = isEn() ? '⏹ Stop' : '⏹ Dừng';
    if (hudActiveSpeakBtn || hudAudio || (window.speechSynthesis && window.speechSynthesis.speaking)) {
      const wasSameBtn = btn && hudActiveSpeakBtn === btn;
      stopHudSpeech();
      if (wasSameBtn) return;
    }
    const plain = stripMdPlain(raw).replace(/https?:\/\/\S+/g, '').trim();
    if (!plain) return;
    const token = hudTtsToken;
    const hasViChars = /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i.test(plain);
    const wantLang = hasViChars ? 'vi-VN' : (isEn() ? 'en-US' : 'vi-VN');

    const fallbackWeb = () => {
      if (!window.speechSynthesis || token !== hudTtsToken) { stopHudSpeech(); return; }
      const u = new SpeechSynthesisUtterance(plain.slice(0, 800));
      u.lang = wantLang;
      u.rate = 1.05;
      const baseCode = wantLang.split('-')[0].toLowerCase();
      const voices = window.speechSynthesis.getVoices() || [];
      const best = voices.find((v) => v.lang.toLowerCase().startsWith(baseCode));
      if (best) u.voice = best;
      u.onstart = () => {
        if (token !== hudTtsToken) return;
        hudActiveSpeakBtn = btn || null;
        if (btn) btn.textContent = stopLbl;
        window.pateeez.notifySpeaking(true);
      };
      u.onend = () => { if (token === hudTtsToken) stopHudSpeech(); };
      u.onerror = () => { if (token === hudTtsToken) stopHudSpeech(); };
      window.speechSynthesis.speak(u);
    };

    if (!window.pateeez.ttsSynthesize) {
      fallbackWeb();
      return;
    }

    const chunks = splitHudTtsChunks(plain);
    if (!chunks.length) return;
    hudActiveSpeakBtn = btn || null;
    if (btn) btn.textContent = '⏳ ...';
    window.pateeez.notifySpeaking(true);

    const voiceId = (selTtsVoice && selTtsVoice.value) || currentConfig.ttsVoice || 'gtts_vi';
    const fetchChunk = (c) =>
      window.pateeez.ttsSynthesize({ text: c, voiceId, lang: wantLang }).catch(() => ({ ok: false }));

    let nextPromise = fetchChunk(chunks[0]);
    for (let i = 0; i < chunks.length; i += 1) {
      if (token !== hudTtsToken) return;
      const curPromise = nextPromise;
      nextPromise = i + 1 < chunks.length ? fetchChunk(chunks[i + 1]) : null;
      const res = await curPromise;
      if (token !== hudTtsToken) return;
      if (!res?.ok || !res.dataUrl) {
        if (i === 0) fallbackWeb();
        else stopHudSpeech();
        return;
      }
      if (btn && i === 0) btn.textContent = stopLbl;
      await new Promise((resolve) => {
        const audio = new Audio(res.dataUrl);
        if (typeof res.preservesPitch === 'boolean') {
          audio.preservesPitch = res.preservesPitch;
          audio.webkitPreservesPitch = res.preservesPitch;
        }
        if (typeof res.playbackRate === 'number' && res.playbackRate > 0.5) {
          audio.playbackRate = res.playbackRate;
        }
        hudAudio = audio;
        audio.onended = resolve;
        audio.onerror = resolve;
        audio.play().catch(resolve);
      });
    }
    if (token === hudTtsToken) stopHudSpeech();
  }

  function wireBotElementInteractions(wrap, rawMd, images = []) {
    const contentEl = wrap.querySelector('.msg-content');
    if (Array.isArray(images) && images.length && contentEl) {
      const gal = document.createElement('div');
      gal.className = 'chat-img-grid';
      for (const im of images) {
        const src = im.dataUrl || (im.filePath ? `file:///${encodeURI(String(im.filePath).replace(/\\/g, '/'))}` : '');
        if (!src) continue;
        const card = document.createElement('div');
        card.className = 'chat-img-card';
        const img = document.createElement('img');
        img.src = src;
        img.alt = im.alt || 'AI Image';
        img.addEventListener('click', () => window.pateeez.showImagesInOrb && window.pateeez.showImagesInOrb(images));
        const bar = document.createElement('div');
        bar.className = 'chat-img-actions';
        const bOrb = document.createElement('button');
        bOrb.className = 'copy-btn';
        bOrb.textContent = isEn() ? 'Show in Orb' : 'Chiếu vào bóng';
        bOrb.addEventListener('click', () => window.pateeez.showImagesInOrb && window.pateeez.showImagesInOrb(images));
        const bOpen = document.createElement('button');
        bOpen.className = 'copy-btn';
        bOpen.textContent = isEn() ? 'Open' : 'Mở ảnh';
        bOpen.addEventListener('click', () => im.filePath && window.pateeez.orbMediaOpen && window.pateeez.orbMediaOpen(im.filePath));
        const bSave = document.createElement('button');
        bSave.className = 'copy-btn';
        bSave.textContent = isEn() ? 'Save' : 'Lưu';
        bSave.addEventListener('click', async () => {
          if (!im.filePath || !window.pateeez.orbMediaSave) return;
          const r = await window.pateeez.orbMediaSave(im.filePath);
          if (r?.ok) { bSave.textContent = '✓'; setTimeout(() => (bSave.textContent = isEn() ? 'Save' : 'Lưu'), 1400); }
        });
        bar.append(bOrb, bOpen, bSave);
        card.append(img, bar);
        gal.appendChild(card);
      }
      contentEl.appendChild(gal);
    }

    wrap.querySelectorAll('.copy-btn').forEach((btn) => {
      if (btn.dataset.copy) {
        btn.addEventListener('click', () => {
          navigator.clipboard.writeText(decodeURIComponent(btn.dataset.copy || ''));
          btn.textContent = tr('toastCopied');
          setTimeout(() => (btn.textContent = 'Copy'), 1200);
        });
      } else if (btn.dataset.paste) {
        btn.addEventListener('click', async () => {
          const code = decodeURIComponent(btn.dataset.paste || '');
          const r = await window.pateeez.pasteToLastApp(code);
          btn.textContent = r?.ok ? tr('toastPasted') : tr('toastCopied');
          setTimeout(() => (btn.textContent = tr('toastPaste')), 1400);
        });
      }
    });

    wrap.querySelectorAll('a.chat-link').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const href = a.dataset.href || '';
        if (href.startsWith('file:///')) {
          const local = decodeURI(href.replace(/^file:\/\/\//, '')).replace(/\//g, '\\');
          window.pateeez.openLocalPath(local);
        } else if (/^https?:\/\//i.test(href)) {
          window.pateeez.openExternal(href);
        }
      });
    });

    const bSpeak = wrap.querySelector('.act-speak');
    const bCopy = wrap.querySelector('.act-copy');
    const bPaste = wrap.querySelector('.act-paste');
    if (bSpeak) bSpeak.addEventListener('click', () => speakInHud(rawMd, bSpeak));
    if (bCopy) {
      bCopy.addEventListener('click', () => {
        navigator.clipboard.writeText(stripMdPlain(rawMd));
        bCopy.textContent = tr('toastCopied');
        setTimeout(() => (bCopy.textContent = `📋 ${tr('toastCopy')}`), 1300);
      });
    }
    if (bPaste) {
      bPaste.addEventListener('click', async () => {
        const r = await window.pateeez.pasteToLastApp(stripMdPlain(rawMd));
        bPaste.textContent = r?.ok ? tr('toastPasted') : tr('toastCopied');
        setTimeout(() => (bPaste.textContent = `📥 ${tr('toastPaste')}`), 1400);
      });
    }
  }

  function buildMsgToolsHtml() {
    const spk = isEn() ? '🔊 Speak' : '🔊 Nghe';
    return `<div class="msg-tools"><button class="tool-pill act-speak">${spk}</button><button class="tool-pill act-copy">📋 ${tr('toastCopy')}</button><button class="tool-pill act-paste">📥 ${tr('toastPaste')}</button></div>`;
  }

  function appendBotMessage(md, images = [], withTools = true) {
    const wrap = document.createElement('div');
    wrap.className = 'msg-bot';
    const toolsHtml = withTools ? buildMsgToolsHtml() : '';
    wrap.innerHTML = `<div class="bot-line"></div><div class="msg-col"><div class="msg-content">${renderMarkdown(md)}</div>${toolsHtml}</div>`;
    wireBotElementInteractions(wrap, md, images);
    chatStream.appendChild(wrap);
    chatStream.scrollTop = chatStream.scrollHeight;
    return wrap;
  }

  function finalizeBotChatTurn(useBubbleMode, res, { forceSpeak = false } = {}) {
    if (useBubbleMode) {
      liveStreamMsgEl = null;
      return;
    }
    const finalMd = res?.reply || (isEn() ? 'Completed.' : 'Hoàn tất.');
    const imgs = res?.images || [];
    if (liveStreamMsgEl && liveStreamMsgEl.parentNode === chatStream) {
      liveStreamMsgEl.innerHTML =
        `<div class="bot-line"></div><div class="msg-col"><div class="msg-content">${renderMarkdown(finalMd)}</div>${buildMsgToolsHtml()}</div>`;
      wireBotElementInteractions(liveStreamMsgEl, finalMd, imgs);
      liveStreamMsgEl = null;
      chatStream.scrollTop = chatStream.scrollHeight;
    } else {
      appendBotMessage(finalMd, imgs, true);
    }
    if ((forceSpeak || currentConfig.autoSpeak) && finalMd) {
      speakInHud(finalMd, null);
    }
  }

  if (window.pateeez.onHudStreamChunk) {
    window.pateeez.onHudStreamChunk((data) => {
      if (busyBots.size === 0 || activePane !== 'chat' || !data?.text) return;
      if (!liveStreamMsgEl || liveStreamMsgEl.parentNode !== chatStream) {
        liveStreamMsgEl = document.createElement('div');
        liveStreamMsgEl.className = 'msg-bot';
        liveStreamMsgEl.innerHTML = `<div class="bot-line"></div><div class="msg-col"><div class="msg-content"></div></div>`;
        chatStream.appendChild(liveStreamMsgEl);
      }
      const cEl = liveStreamMsgEl.querySelector('.msg-content');
      if (cEl) cEl.innerHTML = renderMarkdown(data.text);
      chatStream.scrollTop = chatStream.scrollHeight;
    });
  }

  function appendUserMessage(text, thumbUrl = null) {
    const div = document.createElement('div');
    div.className = 'msg-user';
    div.textContent = text;
    if (thumbUrl) {
      const img = document.createElement('img');
      img.className = 'msg-thumb';
      img.src = thumbUrl;
      div.appendChild(img);
    }
    chatStream.appendChild(div);
    chatStream.scrollTop = chatStream.scrollHeight;
    return div;
  }

  // --- 44 Scenario-Linked Living Expressions Grid with 4-Tab Filter & Live Trigger Bar ---
  const shapeScenarioHint = document.getElementById('shape-scenario-hint');
  let shapeCatFilter = 'all';
  document.querySelectorAll('.shape-cat-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      shapeCatFilter = btn.dataset.scat || 'all';
      document.querySelectorAll('.shape-cat-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderShapeGrid();
    });
  });

  function updateScenarioHint(sh) {
    if (!shapeScenarioHint || !sh) return;
    shapeScenarioHint.textContent = `${tr('scenarioPrefix')}${sh.trigger || sh.label}`;
  }

  function renderShapeGrid() {
    if (!settingsShapeGrid) return;
    settingsShapeGrid.innerHTML = '';
    const allList = (I18N && I18N.SHAPES_I18N[currentLang]) || [];
    const list = shapeCatFilter === 'all' ? allList : allList.filter((sh) => sh.cat === shapeCatFilter);
    const activeObj = allList.find((x) => x.id === activeShape) || list[0];
    if (activeObj) updateScenarioHint(activeObj);
    for (const sh of list) {
      const b = document.createElement('button');
      b.className = `chip-btn${activeShape === sh.id ? ' active' : ''}`;
      b.textContent = sh.label;
      b.title = sh.trigger || sh.label;
      b.dataset.shape = sh.id;
      b.addEventListener('mouseenter', () => updateScenarioHint(sh));
      b.addEventListener('click', () => {
        activeShape = sh.id;
        updateScenarioHint(sh);
        const selId = currentSquad?.activeBotId && currentSquad.activeBotId !== 'all' ? currentSquad.activeBotId : 'pateeez-prime';
        window.pateeez.setShape(sh.id, selId);
        updateActiveShapeBtns();
      });
      settingsShapeGrid.appendChild(b);
    }
  }
  function updateActiveShapeBtns() {
    document.querySelectorAll('[data-shape]').forEach((b) => b.classList.toggle('active', b.dataset.shape === activeShape));
  }

  // --- Bar & Panel Controls ---
  btnCapVision.addEventListener('click', () => {
    visionOn = !visionOn;
    btnCapVision.classList.toggle('active', visionOn);
  });
  btnToggleChat.addEventListener('click', () => setPane(activePane === 'chat' ? 'none' : 'chat'));
  btnSettings.addEventListener('click', () => setPane(activePane === 'settings' ? 'none' : 'settings'));
  btnCollapsePanel.addEventListener('click', () => setPane('none'));
  btnClose.addEventListener('click', () => {
    if (isRecordingVoice) stopAndSubmitVoice(false);
    window.pateeez.pinLogin(false);
    window.pateeez.closeHud();
  });

  // --- Multi-Session Chat History Rendering ---
  function renderSessionsUI(data) {
    sessionsState = data || { activeId: null, sessions: [] };
    sessionList.innerHTML = '';
    for (const s of sessionsState.sessions || []) {
      const row = document.createElement('div');
      row.className = `session-item${s.id === sessionsState.activeId ? ' active' : ''}`;
      const title = document.createElement('span');
      title.className = 'session-title';
      title.textContent = s.title || tr('newChatTitle');
      title.title = s.title || '';
      const del = document.createElement('button');
      del.className = 'session-del';
      del.textContent = '×';
      del.addEventListener('click', async (e) => {
        e.stopPropagation();
        const next = await window.pateeez.deleteSession(s.id);
        renderSessionsUI(next);
      });
      row.addEventListener('click', async () => {
        const next = await window.pateeez.selectSession(s.id);
        renderSessionsUI(next);
      });
      row.appendChild(title);
      row.appendChild(del);
      sessionList.appendChild(row);
    }

    const active = (sessionsState.sessions || []).find((x) => x.id === sessionsState.activeId);
    chatStream.innerHTML = '';
    const bot = (currentProfile.botName || 'PATEEEZ').trim() || 'PATEEEZ';
    const hks = { ...DEFAULT_HKS, ...(currentConfig.hotkeys || {}) };
    if (!active || !active.messages || !active.messages.length) {
      appendBotMessage(
        tr('welcomeChat', { BOT: bot, HKS: hks.snip, HKQ: hks.selection, HKV: hks.voice }),
        [],
        false
      );
      return;
    }
    for (const m of active.messages) {
      if (m.role === 'user') appendUserMessage(m.text);
      else appendBotMessage(m.text, m.images || [], true);
    }
  }

  async function loadAndRenderSessions() {
    const data = await window.pateeez.getSessions();
    renderSessionsUI(data);
  }

  if (btnNewSession) {
    btnNewSession.addEventListener('click', async () => {
      const data = await window.pateeez.newSession();
      renderSessionsUI(data);
      cmdInput.focus();
    });
  }
  btnNew.addEventListener('click', async () => {
    const data = await window.pateeez.newSession();
    renderSessionsUI(data);
    cmdInput.focus();
  });

  // --- Settings Controls ---
  let saveIntervalDebounce = null;
  rngInterval.addEventListener('input', () => {
    const sec = sliderToSec(rngInterval.value);
    valInterval.textContent = formatInterval(sec);
    currentProfile.talkIntervalSec = sec;
    clearTimeout(saveIntervalDebounce);
    saveIntervalDebounce = setTimeout(() => window.pateeez.saveProfile({ talkIntervalSec: sec }), 180);
  });
  btnTestTalk.addEventListener('click', () => window.pateeez.testTalk());
  if (btnTestTug) btnTestTug.addEventListener('click', () => window.pateeez.testRestTug());
  btnSnooze1h.addEventListener('click', () => {
    window.pateeez.snooze(60);
    btnSnooze1h.textContent = '✓ 1h';
    setTimeout(() => (btnSnooze1h.textContent = tr('btnMute1h')), 1500);
  });
  btnSetLogin.addEventListener('click', () => setPane('onboard'));
  btnSetHide.addEventListener('click', () => window.pateeez.geminiHideBrowser());
  btnSetLogout.addEventListener('click', async () => {
    btnSetLogout.textContent = '...';
    await window.pateeez.geminiLogout();
    btnSetLogout.textContent = tr('btnSwitchAcc');
    cachedModels = { ok: false, models: [] };
    setPane('onboard');
  });

  btnAiNews.addEventListener('click', async () => {
    currentProfile.aiNewsEnabled = !Boolean(currentProfile.aiNewsEnabled);
    syncSmartToggles();
    await window.pateeez.saveProfile({ aiNewsEnabled: currentProfile.aiNewsEnabled });
  });
  btnAutoMood.addEventListener('click', async () => {
    currentConfig.autoMood = !(currentConfig.autoMood !== false);
    syncSmartToggles();
    await window.pateeez.saveConfig({ autoMood: currentConfig.autoMood });
  });
  btnAutoLaunch.addEventListener('click', async () => {
    currentConfig.autoLaunch = !(currentConfig.autoLaunch !== false);
    syncSmartToggles();
    await window.pateeez.setAutoLaunch(currentConfig.autoLaunch);
  });
  if (inpProf) {
    inpProf.addEventListener('change', () => {
      currentProfile.profession = inpProf.value;
      window.pateeez.saveProfile({ profession: inpProf.value });
    });
  }

  document.querySelectorAll('.pal-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const pal = btn.dataset.palette;
      currentConfig.palette = pal;
      document.querySelectorAll('.pal-btn').forEach((b) => b.classList.toggle('active', b === btn));
      applyGlobalTheme(pal, currentConfig.customColor);
      await window.pateeez.saveConfig({ palette: pal });
    });
  });

  if (inpCustomColor) {
    let colorDebounce = null;
    inpCustomColor.addEventListener('input', () => {
      const hex = inpCustomColor.value;
      currentConfig.palette = 'custom';
      currentConfig.customColor = hex;
      document.querySelectorAll('.pal-btn').forEach((b) => b.classList.remove('active'));
      applyGlobalTheme('custom', hex);
      clearTimeout(colorDebounce);
      colorDebounce = setTimeout(() => window.pateeez.saveConfig({ palette: 'custom', customColor: hex }), 120);
    });
  }
  if (rngScale) {
    rngScale.addEventListener('input', () => {
      if (valScale) valScale.textContent = `${rngScale.value}%`;
      window.pateeez.saveConfig({ orbScale: Number(rngScale.value) / 100 });
    });
  }
  if (rngScatter) {
    rngScatter.addEventListener('input', () => {
      if (valScatter) valScatter.textContent = `${rngScatter.value}%`;
      window.pateeez.saveConfig({ scatterStrength: Number(rngScatter.value) / 100 });
    });
  }
  document.querySelectorAll('.mode-opt').forEach((btn) => {
    btn.addEventListener('click', async () => {
      document.querySelectorAll('.mode-opt').forEach((b) => b.classList.toggle('active', b === btn));
      await window.pateeez.saveConfig({ roamMode: btn.dataset.roam });
    });
  });

  function renderNotes(extraDocCount = 0, skillsCount = 0) {
    notesList.innerHTML = '';
    const notes = currentProfile.notes || [];
    const totalMem = notes.length + (Number(extraDocCount) || 0);
    const skTag = skillsCount > 0 ? ` · ${skillsCount} sk` : '';
    if (valMemCount) valMemCount.textContent = `${totalMem}${skTag}`;
    if (!notes.length) {
      notesList.innerHTML = `<div class="note-item" style="color:#94a3b8">${
        isEn()
          ? 'No custom memories yet — PATEEEZ learns passively as you work and chat.'
          : 'Chưa có mục nào — Bot sẽ tự động tích lũy khi bạn làm việc & trò chuyện.'
      }</div>`;
      return;
    }
    notes.forEach((n, idx) => {
      const row = document.createElement('div');
      row.className = 'note-item';
      const span = document.createElement('span');
      span.textContent = n;
      const del = document.createElement('button');
      del.className = 'note-del';
      del.textContent = '×';
      del.addEventListener('click', async () => {
        currentProfile.notes.splice(idx, 1);
        await window.pateeez.saveProfile({ notes: currentProfile.notes });
        renderNotes(extraDocCount, skillsCount);
      });
      row.appendChild(span);
      row.appendChild(del);
      notesList.appendChild(row);
    });
  }
  if (btnOpenMemDir) {
    btnOpenMemDir.addEventListener('click', () => window.pateeez.openMemoryFolder && window.pateeez.openMemoryFolder());
  }
  if (btnOpenSkillsDir) {
    btnOpenSkillsDir.addEventListener('click', () => window.pateeez.openSkillsFolder && window.pateeez.openSkillsFolder());
  }
  btnAddNote.addEventListener('click', async () => {
    const val = inpNewNote.value.trim();
    if (!val) return;
    inpNewNote.value = '';
    currentProfile.notes = currentProfile.notes || [];
    currentProfile.notes.push(val);
    await window.pateeez.saveProfile({ notes: currentProfile.notes });
    renderNotes();
  });
  if (btnClearMem) {
    btnClearMem.addEventListener('click', async () => {
      currentProfile.notes = [];
      await window.pateeez.clearAllMemories();
      renderNotes();
    });
  }
  if (window.pateeez.onHudMemoryUpdated) {
    window.pateeez.onHudMemoryUpdated((data) => {
      if (Array.isArray(data?.notes)) {
        currentProfile.notes = data.notes;
        renderNotes();
      }
    });
  }
  btnQuit.addEventListener('click', () => window.pateeez.quit());

  async function refreshHealth() {
    const targetBotId = currentSquad?.activeBotId || 'pateeez-prime';
    const st = await window.pateeez.getStatus(targetBotId);
    engineDot.classList.toggle('off', !st.ready);
    if (st.mode === 'squad') {
      engineText.textContent = st.currentModel || 'Squad';
      if (stGw) {
        stGw.textContent = st.currentModel || 'Squad';
        stGw.className = `conn-badge ${st.ready ? 'ok' : 'warn'}`;
      }
      return;
    }
    if (st.mode === 'claude_web' || st.mode === 'chatgpt_web') {
      const provLbl = st.mode === 'claude_web' ? 'Claude' : 'ChatGPT';
      engineText.textContent = shortModelName(st.currentModel || provLbl);
      if (stGw) {
        stGw.textContent = st.ready ? `${provLbl} OK` : (isEn() ? 'Sign In' : 'Chưa đăng nhập');
        stGw.className = `conn-badge ${st.ready ? 'ok' : 'warn'}`;
      }
      return;
    }
    if (st.mode === 'ollama') {
      engineText.textContent = shortModelName(st.currentModel || 'Ollama');
      if (stGw) {
        stGw.textContent = st.ready ? 'Ollama OK' : 'Ollama Offline';
        stGw.className = `conn-badge ${st.ready ? 'ok' : 'warn'}`;
      }
    } else if (st.mode === 'api') {
      engineText.textContent = shortModelName(st.currentModel || 'API');
      if (stGw) {
        stGw.textContent = st.ready ? `${(st.provider || 'API').toUpperCase()} OK` : 'Thiếu Key';
        stGw.className = `conn-badge ${st.ready ? 'ok' : 'warn'}`;
      }
    } else if (st.ready) {
      const curLabel = cachedModels.currentModel || st.browser?.detectedModel || 'Gemini';
      engineText.textContent = shortModelName(curLabel);
      if (stGw) {
        stGw.textContent = isEn() ? 'Gemini OK' : 'Đã đăng nhập';
        stGw.className = 'conn-badge ok';
      }
      if (!cachedModels.ok) loadAccountModels(false);
    } else {
      engineText.textContent = isEn() ? 'Sign In' : 'Đăng nhập';
      if (stGw) {
        stGw.textContent = isEn() ? 'Sign In' : 'Chưa đăng nhập';
        stGw.className = 'conn-badge warn';
      }
    }
  }

  // --- Submit Message & Slash Keyboard Navigation ---
  cmdInput.addEventListener('keydown', (e) => {
    if (!slashMenu.classList.contains('hidden') && slashVisibleItems.length) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        slashActiveIdx = (slashActiveIdx + 1) % slashVisibleItems.length;
        updateSlashMenu();
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        slashActiveIdx = (slashActiveIdx - 1 + slashVisibleItems.length) % slashVisibleItems.length;
        updateSlashMenu();
        return;
      }
      if (e.key === 'Tab' || (e.key === 'Enter' && cmdInput.value.trim() === slashVisibleItems[slashActiveIdx]?.cmd.trim())) {
        e.preventDefault();
        executeSlashItem(slashVisibleItems[slashActiveIdx]);
        return;
      }
      if (e.key === 'Enter' && !cmdInput.value.includes(' ')) {
        e.preventDefault();
        executeSlashItem(slashVisibleItems[slashActiveIdx]);
        return;
      }
    }

    if (e.key === 'Tab' && !cmdInput.value.trim()) {
      const act = getEnabledSquadBots();
      if (act.length >= 2 && window.pateeez.setActiveBot) {
        e.preventDefault();
        const order = [...act.map((b) => b.id), 'all'];
        const cur = currentSquad?.activeBotId || 'pateeez-prime';
        const nextId = order[(order.indexOf(cur) + 1) % order.length];
        window.pateeez.setActiveBot(nextId).then((snap) => {
          currentSquad = snap;
          renderSquadBar();
          applyIdentityUI();
          refreshHealth();
        });
        return;
      }
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      hideSlashMenu();
      if (isRecordingVoice) stopAndSubmitVoice(true);
      else submitMessage();
    } else if (e.key === 'Escape') {
      if (!slashMenu.classList.contains('hidden')) { hideSlashMenu(); return; }
      if (isRecordingVoice) { stopAndSubmitVoice(false); return; }
      if (stagedCtx) { stageContext(null); return; }
      if (activePane !== 'none') setPane('none');
      else { window.pateeez.pinLogin(false); window.pateeez.closeHud(); }
    }
  });
  window.addEventListener('keydown', (e) => {
    if (recordingHkTarget) return;
    if (e.key === 'Escape') {
      if (!slashMenu.classList.contains('hidden')) { hideSlashMenu(); return; }
      if (isRecordingVoice) { stopAndSubmitVoice(false); return; }
      if (activePane !== 'none' && activePane !== 'onboard') setPane('none');
      else { window.pateeez.pinLogin(false); window.pateeez.closeHud(); }
    }
  });
  btnSend.addEventListener('click', () => {
    hideSlashMenu();
    if (isRecordingVoice) stopAndSubmitVoice(true);
    else submitMessage();
  });

  function resolveSubmitTargetKey(rawTyped) {
    const s = String(rawTyped || '').trim();
    if (/^(?:\/debate|\/tranhluan|@all|@team|@squad|@nhom|@nhóm)\b/i.test(s)) return 'all';
    const mAt = s.match(/^@([^\s:,]+)/);
    if (mAt) {
      const tok = mAt[1].normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
      const hit = getEnabledSquadBots().find((b) =>
        b.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, '').startsWith(tok)
      );
      if (hit) return hit.id;
    }
    return currentSquad?.activeBotId || 'pateeez-prime';
  }

  async function submitMessage() {
    const rawTyped = cmdInput.value.trim();
    const ctx = stagedCtx;
    if (!rawTyped && !ctx) return;
    const targetKey = resolveSubmitTargetKey(rawTyped);
    if (busyBots.has(targetKey)) return;

    // Direct built-in slash shortcuts typed manually
    if (!ctx && rawTyped.toLowerCase() === '/clear') {
      cmdInput.value = '';
      chatStream.innerHTML = '';
      return;
    }
    if (!ctx && rawTyped.toLowerCase() === '/smart') {
      cmdInput.value = '';
      if (window.pateeez.toggleSmartVision) await window.pateeez.toggleSmartVision(targetKey);
      return;
    }
    if (!ctx && rawTyped.toLowerCase() === '/match') {
      cmdInput.value = '';
      if (window.pateeez.reviewMatch) await window.pateeez.reviewMatch({});
      return;
    }

    cmdInput.value = '';
    hideSlashMenu();
    stageContext(null);

    let fullPrompt = rawTyped;
    let displayLabel = rawTyped;
    let attachments = [];
    let thumbForChat = null;

    if (ctx) {
      if (ctx.kind === 'selection' && ctx.selectionText) {
        const ask = rawTyped || (isEn() ? 'Please explain or process this text:' : 'Hãy giải thích hoặc xử lý giúp mình đoạn văn bản này:');
        fullPrompt = `${ask}\n\n"""\n${ctx.selectionText}\n"""`;
        displayLabel = `${ask}\n❝ ${ctx.selectionText.slice(0, 90)}${ctx.selectionText.length > 90 ? '...' : ''} ❞`;
      } else if (Array.isArray(ctx.files) && ctx.files.length) {
        attachments = ctx.files;
        thumbForChat = ctx.thumbDataUrl || null;
        fullPrompt =
          rawTyped ||
          (ctx.isImage
            ? (isEn() ? 'Analyze this attached image carefully and explain its main content.' : 'Hãy quan sát kỹ hình ảnh đính kèm và phân tích chi tiết nội dung chính.')
            : (isEn() ? 'Read the attached file and summarize/analyze its key content.' : 'Hãy đọc kỹ tệp đính kèm và tóm tắt/phân tích nội dung quan trọng nhất.'));
        displayLabel = rawTyped ? `${ctx.label} — ${rawTyped}` : `${ctx.label} — ${isEn() ? 'Quick Analysis' : 'Phân tích nhanh'}`;
      }
    }

    const useBubbleMode = activePane !== 'chat';
    if (activePane === 'models' || activePane === 'settings') setPane('none');

    const targetBotObj = (currentSquad?.companions || []).find((b) => b.id === targetKey);
    const botLabel = targetKey === 'all' ? 'Squad' : (targetBotObj?.name || (currentProfile.botName || 'PATEEEZ').trim() || 'PATEEEZ');

    let userEl = null;
    if (!useBubbleMode) {
      userEl = appendUserMessage(displayLabel, thumbForChat);
      thinkingText.textContent = visionOn
        ? (isEn() ? 'Observing your screen...' : 'Đang quan sát màn hình...')
        : (isEn() ? `${botLabel} is thinking...` : `${botLabel} đang phân tích...`);
    }

    busyBots.add(targetKey);
    syncSendBusyUI();
    liveStreamMsgEl = null;

    let res = null;
    try {
      res = await window.pateeez.runCommand({
        text: fullPrompt,
        displayLabel,
        attachments,
        withScreen: visionOn && !attachments.length,
        bubbleReply: useBubbleMode,
        targetBotId: targetKey,
      });
      if (!useBubbleMode && res?.previewDataUrl && userEl && !thumbForChat) {
        const img = document.createElement('img');
        img.className = 'msg-thumb';
        img.src = res.previewDataUrl;
        userEl.appendChild(img);
      }
    } catch (err) {
      res = {
        ok: false,
        state: 'alert',
        reply: err?.message || (isEn() ? 'Could not reach AI backend. Please try again.' : 'Không gửi được tin nhắn sang AI. Hãy thử lại nhé.'),
      };
    } finally {
      busyBots.delete(targetKey);
      syncSendBusyUI();
    }
    finalizeBotChatTurn(useBubbleMode, res);
    refreshHealth();
    cmdInput.focus();
  }

  // --- IPC Events ---
  window.pateeez.onHudOpened(async (data) => {
    if (typeof data.light === 'boolean') applySurfaceTone(data.light);
    if (typeof data.backdrop === 'string') applyFrostedBackdrop(data.backdrop, data.backdropW, data.backdropH);
    if (data.squad) {
      currentSquad = data.squad;
      renderSquadBar();
      renderSquadRoster();
    }
    currentConfig = { hotkeys: { ...DEFAULT_HKS }, ...(data.config || {}) };
    currentProfile = {
      lang: 'vi',
      botName: 'PATEEEZ',
      userName: '',
      selfRef: 'tui',
      addressUser: 'bro',
      customPersonaNote: '',
      profession: 'Tổng hợp',
      notes: [],
      talkIntervalSec: 300,
      aiNewsEnabled: false,
      onboardingDone: false,
      persona: 'bua',
      ...(data.profile || {}),
    };
    currentLang = I18N ? I18N.normalizeLang(currentProfile.lang) : 'vi';
    if (currentLang === 'vi' && String(currentProfile.selfRef || '').toLowerCase() === 'i') {
      currentProfile.selfRef = 'tui';
    }
    activeShape = data.shape || 'sphere';

    obBotName.value = currentProfile.botName || 'PATEEEZ';
    obUserName.value = currentProfile.userName || '';
    obSelf.value = currentProfile.selfRef || (isEn() ? 'I' : 'tui');
    obAddr.value = currentProfile.addressUser || 'bro';
    obProf.value = currentProfile.profession || 'Tổng hợp';

    if (inpBotName) inpBotName.value = currentProfile.botName || 'PATEEEZ';
    if (inpUserName) inpUserName.value = currentProfile.userName || '';
    if (inpSelfRef) inpSelfRef.value = currentProfile.selfRef || (isEn() ? 'I' : 'tui');
    if (inpAddr) inpAddr.value = currentProfile.addressUser || 'bro';
    if (inpCustomPersona) inpCustomPersona.value = currentProfile.customPersonaNote || '';
    if (inpProf) inpProf.value = currentProfile.profession || 'Tổng hợp';

    const sec = currentProfile.talkIntervalSec || 300;
    if (rngInterval) rngInterval.value = secToSlider(sec);

    applyGlassOpacity(typeof currentConfig.glassOpacity === 'number' ? currentConfig.glassOpacity : 78);
    if (selWorkStart) selWorkStart.value = String(currentProfile?.schedule?.workStartHour ?? 8);
    if (selLunchHr) selLunchHr.value = String(currentProfile?.schedule?.lunchHour ?? 12);
    if (selWorkEnd) selWorkEnd.value = String(currentProfile?.schedule?.eveningHour ?? 18);
    if (selLateHr) selLateHr.value = String(currentProfile?.schedule?.lateNightHour ?? 23);
    if (selEyeMin) selEyeMin.value = String(currentProfile?.thresholds?.eyeBreakMin ?? 50);
    if (selMoveMin) selMoveMin.value = String(currentProfile?.thresholds?.moveBreakMin ?? 120);
    if (rngScale) rngScale.value = Math.round((currentConfig.orbScale || 1.0) * 100);
    if (valScale) valScale.textContent = `${Math.round((currentConfig.orbScale || 1.0) * 100)}%`;
    if (rngScatter) rngScatter.value = Math.round((currentConfig.scatterStrength || 1.0) * 100);
    if (valScatter) valScatter.textContent = `${Math.round((currentConfig.scatterStrength || 1.0) * 100)}%`;
    const rm = currentConfig.roamMode || 'smart';
    document.querySelectorAll('.mode-opt').forEach((b) => b.classList.toggle('active', b.dataset.roam === rm));

    // Multi-Brain Config Sync
    syncBrainModeUI(currentConfig.brainMode || 'web');
    if (inpOllamaUrl) inpOllamaUrl.value = currentConfig.ollamaUrl || 'http://127.0.0.1:11434';
    if (inpOllamaModel) inpOllamaModel.value = currentConfig.ollamaModel || '';
    const prov = currentConfig.apiProvider || 'gemini';
    if (selApiProvider) selApiProvider.value = prov;
    if (inpApiModel) inpApiModel.value = currentConfig.apiModel || 'gemini-2.5-flash';
    if (inpApiBase) inpApiBase.value = currentConfig.apiBaseUrl || '';
    if (inpApiKey) inpApiKey.value = prov === 'gemini' ? (currentConfig.geminiApiKey || '') : (currentConfig.openaiApiKey || '');
    syncRemModeInputs();
    renderBrainVisionSummary();

    syncHotkeysUI();
    applyLanguageUI();
    updateActiveShapeBtns();

    if (!data.keepPane) {
      setPane(currentProfile.onboardingDone ? 'none' : 'onboard');
    } else if (activePane === 'none' || activePane === 'chat') {
      setTimeout(() => { if (!isRecordingVoice) cmdInput.focus(); }, 50);
    }

    renderNotes();
    renderReminders();
    refreshHealth();
    refreshCommunitySkills();
  });

  window.pateeez.onHudStatus((data) => { if (data.text) thinkingText.textContent = data.text; });
  window.pateeez.onHudOrbShape((data) => { if (data.shape) { activeShape = data.shape; updateActiveShapeBtns(); } });
  window.pateeez.onHudProactive((msg) => {
    if (msg.text) {
      const linkSuffix = msg.url ? ` [${msg.urlLabel || tr('toastReadNews')}](${msg.url})` : '';
      appendBotMessage(`${msg.text}${linkSuffix}`, [], false);
    }
  });
  window.pateeez.onHudSwitchTab((data) => {
    if (data.tab === 'chat') setPane('chat');
    else if (data.tab === 'settings') setPane('settings');
    else if (data.tab === 'models') setPane('models');
    else setPane('none');
  });
  if (window.pateeez.onHudSessionsUpdated) {
    window.pateeez.onHudSessionsUpdated((data) => {
      if (activePane === 'chat') renderSessionsUI(data);
    });
  }
})();
