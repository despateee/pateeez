/* PATEEEZ V2.1.0 Open-Source Flagship — Multi-Brain SSE (Gemini Web 0đ + Local Ollama/LM Studio + Cloud APIs),
 * 0.3s Zero-Click Alt+Q GTX Translator, Bilingual EN/VN, /Slash + Skills/ Vault, Custom Hotkeys & Living Star Orb.
 */
const {
  app,
  BrowserWindow,
  screen,
  ipcMain,
  globalShortcut,
  Tray,
  Menu,
  nativeImage,
  desktopCapturer,
  session,
  shell,
  dialog,
  clipboard,
} = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { spawn } = require('child_process');
const {
  ProactiveEngine,
  PERSONA_META,
  getPersonaDisplayLabel,
  getIdentity,
  buildPersonaSystemPrompt,
  getQuickGreetingReply,
} = require('./proactive_engine');
const { AiNewsEngine } = require('./ai_news_engine');
const {
  WinDaemonBridge,
  TimerManager,
  WindowsActionRouter,
  MemoryVaultManager,
  SkillsVaultManager,
  fastTranslateGtx,
  extractAndStripAiMemory,
  autoExtractMemoryFacts,
} = require('./actions_engine');
const { GITHUB_REPO, GITHUB_URL, normalizeLang } = require('./i18n');
const {
  classifyGameForeground,
  classifyRunningGames,
  detectOutcomeFromOcr,
  fetchLolLiveStats,
  mapLolChampionToShape,
  GameCoachManager,
  WATCHED_GAME_PROCS,
  LOL_LOBBY_SHAPES,
} = require('./game_coach');
const { LifeEngine } = require('./life_engine');
const {
  NaturalReminderEngine,
  SuperSmartVisionEngine,
  SilentCompanionEvolution,
} = require('./smart_core');

// Prevent multiple instances
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

// Global crash shield — log errors cleanly to disk instead of popping uncaught Electron dialogs
function logMainError(kind, err) {
  try {
    const dir = USER_DATA || (app && app.getPath ? app.getPath('userData') : '');
    if (!dir) return;
    fs.mkdirSync(dir, { recursive: true });
    const msg = `[${new Date().toISOString()}] [${kind}] ${err && err.stack ? err.stack : String(err)}\r\n`;
    fs.appendFileSync(path.join(dir, 'error.log'), msg, 'utf-8');
  } catch (_) {}
}
process.on('uncaughtException', (err) => logMainError('uncaughtException', err));
process.on('unhandledRejection', (err) => logMainError('unhandledRejection', err));

const UNPACKED_DIR = __dirname.replace('app.asar', 'app.asar.unpacked');
const WIN32_PATCH_PS1 = path.join(UNPACKED_DIR, 'win32_patch.ps1');
const WIN_CTL_PS1 = path.join(UNPACKED_DIR, 'win_ctl.ps1');
const CURSOR_TUG_PS1 = path.join(UNPACKED_DIR, 'cursor_tug.ps1');
const ICON_PATH = path.join(__dirname, 'assets', 'icon.png');
const GEMINI_CDP_PORT = 9338;

const DEFAULT_HOTKEYS = {
  summon: 'Alt+Space',
  snip: 'Alt+S',
  selection: 'Alt+Q',
  voice: 'Alt+V',
};

const ORB_W = 200;
const ORB_H = 200;
const ORB_MEDIA_W = 420;
const ORB_MEDIA_H = 420;
const TOAST_W = 478;
const TOAST_H = 268;
const HUD_W_BAR = 568;
const HUD_W_EXPAND = 640;
const HUD_H_BAR = 64;
const HUD_H_BAR_CTX = 114;
const HUD_H_MODEL = 278;
const HUD_H_MODEL_CTX = 328;
const HUD_H_EXPAND = 516;
let currentHudMode = 'bar'; // 'bar' | 'bar_ctx' | 'model' | 'model_ctx' | 'expand'

let USER_DATA = '';
let MEMORY_PATH = '';
let CONFIG_PATH = '';
let PROFILE_PATH = '';
let SESSIONS_PATH = '';
let NEWS_CACHE_PATH = '';
let GEMINI_PROFILE_DIR = '';
let SCREEN_TMP_DIR = '';
let MEMORY_VAULT_DIR = '';
let SKILLS_VAULT_DIR = '';
let GAME_HISTORY_PATH = '';

let orbWin = null;
let toastWin = null;
let hudWin = null;
let snipWin = null;
let tray = null;
let loopTimer = null;
let toastHideTimer = null;
let toastRevealTimer = null;
let toastClickWatcher = null;
let toastShownAt = 0;
let prevMouseMask = 0;
let returnCornerTimer = null;
let proactive = null;
let aiNews = null;
let geminiBrowser = null;
let winDaemon = null;
let timerManager = null;
let actionRouter = null;
let memoryVault = null;
let skillsVault = null;
let gameCoach = null;
let life = null;
let reminderEngine = null;
let smartVision = null;
let companionCore = null;
let cachedForegroundTitle = '';

let isInGame = false;
let activeGameSession = null;
let cachedRunningGames = { lolInGame: false, lolClientRunning: false, activeGameProc: '', activeGameName: '', activeLauncher: '', anyRunning: false };
let cachedGameContext = '';
let lastBgGameScanAt = 0;
let lastLolApiPollAt = 0;
let lastLolCycleAt = 0;
let lolCycleIdx = 0;
let lastLolAltTabGreetAt = 0;
let gameExitGraceTimer = null;
let lastMatchCelebratedAt = 0;
let lastLolGreetAt = 0;
let lastLauncherGreetAt = 0;
let matchReviewBusy = false;

let virtualBounds = { x: 0, y: 0, width: 1920, height: 1040, displays: [] };
let orbPos = { x: 1790, y: 920 };
let orbTarget = { x: 1790, y: 920 };
let orbVel = { x: 0, y: 0 };
let isDragging = false;
let isThrown = false;
let orbMediaOpen = false;
let isHudOpen = false;
let wasHudOpenBeforeSnip = false;
let isPinnedForLogin = false;
let isBusyThinking = false;
let lastHudResizeAt = 0;
let isToastVisible = false;
let isZenActive = false;
let manualZenOverride = false;
let edgeDockEnabled = true;
let isOrbEdgeDocked = false;
let lastOrbInteractAt = Date.now();
let lastOrbLumaProbeAt = 0;
let lastOrbLumaPos = { x: -999, y: -999 };
let lastOrbLightSurface = false;
let cachedForegroundApp = '';
let ttsPulseTimer = null;
let roamMode = 'smart';
let nextRoamAt = Date.now() + 30000;
let isSleeping = false;
let lastCursor = { x: 0, y: 0 };
let lastSentCursor = { dx: NaN, dy: NaN };
let lastDodgeAt = 0;
let lastCuteGlanceAt = 0;
let fastFlyUntil = 0;
let speechHoldUntil = 0;
let tugLockUntil = 0;
let cornerIdx = 0;
let currentShape = 'sphere';
let lastSelectedText = '';
let needsSessionContextSync = false;

function getCurrentLang() {
  if (proactive && proactive.profile && proactive.profile.lang) {
    return normalizeLang(proactive.profile.lang);
  }
  return normalizeLang('', app.getLocale ? app.getLocale() : 'vi');
}

function initPaths() {
  USER_DATA = app.getPath('userData');
  fs.mkdirSync(USER_DATA, { recursive: true });
  MEMORY_PATH = path.join(USER_DATA, 'user_memory.json');
  CONFIG_PATH = path.join(USER_DATA, 'config.json');
  PROFILE_PATH = path.join(USER_DATA, 'user_profile.json');
  SESSIONS_PATH = path.join(USER_DATA, 'chat_sessions.json');
  NEWS_CACHE_PATH = path.join(USER_DATA, 'ai_news_cache.json');
  GEMINI_PROFILE_DIR = path.join(USER_DATA, 'gemini-profile');
  SCREEN_TMP_DIR = path.join(USER_DATA, 'tmp_screens');
  MEMORY_VAULT_DIR = path.join(USER_DATA, 'Memory');
  SKILLS_VAULT_DIR = path.join(USER_DATA, 'Skills');
  GAME_HISTORY_PATH = path.join(USER_DATA, 'game_history.json');
  fs.mkdirSync(SCREEN_TMP_DIR, { recursive: true });
  fs.mkdirSync(MEMORY_VAULT_DIR, { recursive: true });
  fs.mkdirSync(SKILLS_VAULT_DIR, { recursive: true });
}

// Safe async clipboard helpers (Electron 45 clipboard.readText/writeText return Promises!)
async function readClipboardTextSafe() {
  try {
    const val = await Promise.resolve(clipboard.readText());
    return String(val ?? '');
  } catch (_) {
    return '';
  }
}

async function writeClipboardTextSafe(txt) {
  try {
    await Promise.resolve(clipboard.writeText(String(txt ?? '')));
  } catch (_) {}
}

function persistLearnedNotes(newFacts = []) {
  if (!proactive || !Array.isArray(newFacts) || !newFacts.length) return;
  const prof = proactive.loadProfile();
  const existing = new Set((prof.notes || []).map((x) => String(x || '').toLowerCase().trim()));
  let changed = false;
  for (const raw of newFacts) {
    const clean = String(raw || '').trim();
    if (!clean || existing.has(clean.toLowerCase())) continue;
    existing.add(clean.toLowerCase());
    proactive.addNote(clean);
    changed = true;
  }
  if (changed) {
    if (memoryVault) memoryVault.writeMarkdown(proactive.profile.notes || [], getCurrentLang());
    if (hudWin && !hudWin.isDestroyed()) {
      hudWin.webContents.send('hud:memory-updated', { notes: proactive.profile.notes || [] });
    }
  }
}

function cleanupTmpMedia(maxKeep = 14) {
  try {
    const files = fs
      .readdirSync(SCREEN_TMP_DIR)
      .map((name) => {
        const full = path.join(SCREEN_TMP_DIR, name);
        const st = fs.statSync(full);
        return { full, mtime: st.mtimeMs };
      })
      .sort((a, b) => a.mtime - b.mtime);
    while (files.length > maxKeep) {
      const old = files.shift();
      try { fs.unlinkSync(old.full); } catch (_) {}
    }
  } catch (_) {}
}

// --- Multi-Session Chat History Store ---
function defaultSessionTitle() {
  return getCurrentLang() === 'en' ? 'New Chat' : 'Đoạn chat mới';
}

function loadSessionsData() {
  const data = readJsonSafe(SESSIONS_PATH, { activeId: null, sessions: [] });
  if (!Array.isArray(data.sessions)) data.sessions = [];
  if (!data.sessions.length) {
    const id = `chat_${Date.now()}`;
    data.sessions.push({ id, title: defaultSessionTitle(), updatedAt: Date.now(), messages: [] });
    data.activeId = id;
  }
  if (!data.activeId || !data.sessions.find((s) => s.id === data.activeId)) {
    data.activeId = data.sessions[0].id;
  }
  return data;
}

function saveSessionsData(data) {
  if (data.sessions.length > 40) data.sessions = data.sessions.slice(0, 40);
  writeJsonSafe(SESSIONS_PATH, data);
  if (hudWin && !hudWin.isDestroyed()) {
    hudWin.webContents.send('hud:sessions-updated', data);
  }
}

function getRecentActiveSessionMessages(maxMessages = 6) {
  const data = loadSessionsData();
  const sess = data.sessions.find((s) => s.id === data.activeId);
  if (!sess || !Array.isArray(sess.messages)) return [];
  return sess.messages.slice(-maxMessages);
}

function appendTurnToActiveSession(userText, botReply, state = 'smile', previewDataUrl = null, images = []) {
  const data = loadSessionsData();
  let sess = data.sessions.find((s) => s.id === data.activeId);
  if (!sess) {
    sess = { id: `chat_${Date.now()}`, title: defaultSessionTitle(), updatedAt: Date.now(), messages: [] };
    data.sessions.unshift(sess);
    data.activeId = sess.id;
  }
  if (!sess.messages.length || sess.title === 'Đoạn chat mới' || sess.title === 'New Chat') {
    sess.title = String(userText || defaultSessionTitle()).replace(/\s+/g, ' ').trim().slice(0, 34);
  }
  sess.messages.push({ role: 'user', text: userText, thumb: Boolean(previewDataUrl), at: Date.now() });
  const savedImgs = Array.isArray(images)
    ? images.filter((im) => im && im.filePath).map((im) => ({ filePath: im.filePath, alt: im.alt || 'AI Image' }))
    : [];
  sess.messages.push({ role: 'bot', text: botReply, state, images: savedImgs, at: Date.now() });
  if (companionCore) {
    companionCore.observeTurn('user', userText, { activeApp: cachedForegroundApp, gameContext: cachedGameContext });
    companionCore.observeTurn('bot', botReply, { activeApp: cachedForegroundApp, gameContext: cachedGameContext });
  }
  if (sess.messages.length > 80) sess.messages = sess.messages.slice(-80);
  sess.updatedAt = Date.now();
  data.sessions = [sess, ...data.sessions.filter((s) => s.id !== sess.id)];
  saveSessionsData(data);
  return data;
}

// --- Rest-Break / Timer-Done Starlight Hand Cursor-Tug Animation ---
function playRestHandTug(msg) {
  const pt = screen.getCursorScreenPoint();
  const disp = screen.getDisplayNearestPoint(pt) || screen.getPrimaryDisplay();
  const wa = disp.workArea;

  const dx = pt.x > wa.x + wa.width * 0.55 ? -130 : 130;
  const dy = pt.y > wa.y + wa.height * 0.55 ? -90 : 80;
  const targetX = clamp(Math.round(pt.x + dx), wa.x + 120, wa.x + wa.width - 120);
  const targetY = clamp(Math.round(pt.y + dy), wa.y + 120, wa.y + wa.height - 120);

  if (life) {
    life.playSequence([{ shape: 'hand', hold: true, burst: true, stage: 'busy', holdPriority: 5 }], { priority: 5, tag: 'rest_tug' });
  } else {
    sendOrbState('hand', { durationMs: 0, burst: true });
  }
  orbTarget.x = pt.x;
  orbTarget.y = pt.y;
  isThrown = false;
  fastFlyUntil = Date.now() + 1800;
  speechHoldUntil = Date.now() + 14000;

  setTimeout(() => {
    tugLockUntil = Date.now() + 1350;
    if (process.platform === 'win32' && fs.existsSync(CURSOR_TUG_PS1)) {
      spawn(
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-WindowStyle',
          'Hidden',
          '-ExecutionPolicy',
          'Bypass',
          '-File',
          CURSOR_TUG_PS1,
          '-ToX',
          String(targetX),
          '-ToY',
          String(targetY),
          '-Steps',
          '22',
          '-HoldMs',
          '520',
        ],
        { windowsHide: true, stdio: 'ignore' }
      );
    }
    setTimeout(() => {
      tugLockUntil = 0;
      const endMood = msg.state || 'angry';
      if (life) {
        life.playSequence(
          [
            { shape: endMood, ms: 5500, burst: true, stage: 'awake' },
            { shape: 'coffee', ms: 4000, stage: 'awake' },
          ],
          { priority: 5, tag: 'rest_tug_done' }
        );
      } else {
        sendOrbState(endMood, { durationMs: 11000, burst: true });
      }
      showWhisperToast({
        text: msg.text,
        state: endMood,
        badge: msg.badge || (getCurrentLang() === 'en' ? 'REST BREAK' : 'TẠM DỪNG NGHỈ NGƠI'),
        proactiveFlag: true,
        durationMs: 13000,
        approachCursor: true,
        allowOverBar: true,
      });
    }, 1050);
  }, 260);
}

// --- Native Win32 WS_POPUP Hardening ---
function readHwndString(win) {
  if (!win || win.isDestroyed()) return null;
  try {
    const buf = win.getNativeWindowHandle();
    if (!buf || buf.length < 4) return null;
    return buf.length >= 8 ? buf.readBigUInt64LE(0).toString() : String(buf.readUInt32LE(0));
  } catch (_) {
    return null;
  }
}

async function hardenWindowsNative(wins = [orbWin, toastWin, hudWin]) {
  if (process.platform !== 'win32') return;
  const hwnds = wins.map(readHwndString).filter(Boolean);
  if (!hwnds.length) return;
  if (winDaemon) {
    const ok = await winDaemon.hardenWindows(hwnds);
    if (ok) return;
  }
  if (fs.existsSync(WIN32_PATCH_PS1)) {
    try {
      spawn(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-ExecutionPolicy', 'Bypass', '-File', WIN32_PATCH_PS1, '-Hwnds', hwnds.join(',')],
        { windowsHide: true, stdio: 'ignore' }
      );
    } catch (_) {}
  }
}

async function detectActiveWorkApp() {
  if (winDaemon) {
    const fg = await winDaemon.getForegroundInfo(process.pid);
    cachedForegroundApp = fg?.appName || '';
    return cachedForegroundApp;
  }
  return cachedForegroundApp;
}

// --- JSON Helpers ---
function readJsonSafe(filePath, fallback) {
  try {
    if (filePath && fs.existsSync(filePath)) return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch (_) {}
  return fallback;
}

function writeJsonSafe(filePath, data) {
  if (!filePath) return;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

function loadConfig() {
  const saved = readJsonSafe(CONFIG_PATH, {});
  const inferredBrain =
    saved.brainMode ||
    (saved.geminiApiKey && String(saved.geminiApiKey).trim().length > 12 ? 'api' : 'web');
  return {
    brainMode: inferredBrain, // 'web' | 'ollama' | 'api'
    ollamaUrl: 'http://127.0.0.1:11434',
    ollamaModel: '',
    apiProvider: 'gemini', // 'gemini' | 'openai' | 'deepseek' | 'openrouter' | 'custom'
    apiBaseUrl: '',
    geminiApiKey: '',
    openaiApiKey: '',
    apiModel: 'gemini-2.5-flash',
    roamMode: 'smart',
    palette: 'ice',
    customColor: '#7dd3fc',
    avatarForm: 'astra',
    orbSkin: 'astra',
    edgeDockEnabled: true,
    sfxEnabled: true,
    autoSpeak: false,
    zenFullscreen: true,
    gameCoachEnabled: true,
    smartVisionEnabled: false,
    smartVisionIntervalSec: 180,
    smartVisionModel: '',
    glassOpacity: 78,
    orbScale: 1.0,
    scatterStrength: 1.0,
    autoMood: true,
    autoLaunch: true,
    customSearchDirs: [],
    ...saved,
    hotkeys: {
      ...DEFAULT_HOTKEYS,
      ...(saved.hotkeys || {}),
    },
  };
}

function getEffectiveBrainMode(cfg) {
  if (cfg.brainMode === 'ollama') return 'ollama';
  if (cfg.brainMode === 'api') return 'api';
  return 'web';
}

function loadMemory() {
  return readJsonSafe(MEMORY_PATH, { notes: [], updated: new Date().toISOString() });
}

function sendOrbSfx(kind) {
  if (orbWin && !orbWin.isDestroyed()) {
    orbWin.webContents.send('orb:sfx', { kind });
  }
}

// --- Bug #3 Fixed: Multi-Monitor Mixed-DPI Screen Capture (`display_id` + display index fallback) ---
async function captureScreenJpeg(targetWidth = 1280, targetHeight = 720, asPng = false) {
  try {
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: targetWidth, height: targetHeight },
    });
    if (!sources.length) return null;
    const curDisp = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()) || screen.getPrimaryDisplay();
    const allDisps = screen.getAllDisplays();
    const dispIdx = allDisps.findIndex((d) => d.id === curDisp.id);
    const matched =
      sources.find((s) => String(s.display_id) === String(curDisp.id)) ||
      (dispIdx >= 0 && sources[dispIdx] ? sources[dispIdx] : sources[0]);

    const buf = asPng ? matched.thumbnail.toPNG() : matched.thumbnail.toJPEG(80);
    const ext = asPng ? 'png' : 'jpg';
    const mime = asPng ? 'image/png' : 'image/jpeg';
    const filePath = path.join(SCREEN_TMP_DIR, `screen_${Date.now()}.${ext}`);
    fs.writeFileSync(filePath, buf);
    cleanupTmpMedia(14);
    return {
      filePath,
      display: curDisp,
      base64: buf.toString('base64'),
      dataUrl: `data:${mime};base64,${buf.toString('base64')}`,
    };
  } catch (_) {
    return null;
  }
}

// =========================================================================
// REGION SNIPPING OVERLAY (Alt+S) & 0.3s ZERO-CLICK HYBRID TRANSLATOR (Alt+Q)
// =========================================================================
const THEME_ACCENTS = {
  ice:     { hex: '#7dd3fc', rgb: '125, 211, 252' },
  gold:    { hex: '#fbbf24', rgb: '251, 191, 36' },
  violet:  { hex: '#c084fc', rgb: '192, 132, 252' },
  rose:    { hex: '#fb7185', rgb: '251, 113, 133' },
  emerald: { hex: '#34d399', rgb: '52, 211, 153' },
  crimson: { hex: '#f87171', rgb: '248, 113, 113' },
};

function getCurrentAccentColors() {
  const cfg = loadConfig();
  if (cfg.palette === 'custom' && cfg.customColor) {
    const m = String(cfg.customColor).match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
    if (m) {
      return {
        hex: cfg.customColor,
        rgb: `${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}`,
      };
    }
  }
  return THEME_ACCENTS[cfg.palette] || THEME_ACCENTS.ice;
}

async function startRegionSnip() {
  if (isBusyThinking) return { ok: false };
  wasHudOpenBeforeSnip = isHudOpen;
  if (hudWin && !hudWin.isDestroyed()) hudWin.hide();
  if (toastWin && !toastWin.isDestroyed()) toastWin.hide();
  isHudOpen = false;

  await new Promise((r) => setTimeout(r, 95));

  const curDisp = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()) || screen.getPrimaryDisplay();
  const sf = curDisp.scaleFactor || 1;
  const capW = Math.min(3840, Math.round(curDisp.bounds.width * sf));
  const capH = Math.min(2160, Math.round(curDisp.bounds.height * sf));
  const shot = await captureScreenJpeg(capW, capH, true);
  if (!shot) {
    if (wasHudOpenBeforeSnip) openHud({ keepPane: true });
    return { ok: false };
  }

  if (!snipWin || snipWin.isDestroyed()) {
    snipWin = new BrowserWindow({
      title: '',
      transparent: true,
      frame: false,
      thickFrame: false,
      roundedCorners: false,
      resizable: false,
      movable: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      hasShadow: false,
      fullscreenable: false,
      backgroundColor: '#00000000',
      x: curDisp.bounds.x,
      y: curDisp.bounds.y,
      width: curDisp.bounds.width,
      height: curDisp.bounds.height,
      show: false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    snipWin.setAlwaysOnTop(true, 'screen-saver');
    await snipWin.loadFile(path.join(__dirname, 'snip.html'));
    await hardenWindowsNative([snipWin]);
  } else {
    snipWin.setBounds(curDisp.bounds, false);
  }

  const acc = getCurrentAccentColors();
  snipWin.snipDisplayBounds = curDisp.bounds;
  snipWin.webContents.send('snip:init', {
    dataUrl: shot.dataUrl,
    accentHex: acc.hex,
    accentRgb: acc.rgb,
    lang: getCurrentLang(),
  });
  snipWin.show();
  snipWin.focus();
  sendOrbSfx('snip');
  return { ok: true };
}

async function triggerMagicSelection() {
  if (!winDaemon) {
    summonToCursor();
    return;
  }
  const lang = getCurrentLang();
  const isEn = lang === 'en';
  const prevText = await readClipboardTextSafe();
  const sentinel = `__PTZ_EMPTY_${Date.now()}__`;
  await writeClipboardTextSafe(sentinel);
  await winDaemon.copySelection().catch(() => {});

  // Poll up to 245ms so heavy apps (Chrome, Word, PDF, AutoCAD) finish flushing WM_COPY to clipboard
  let selected = '';
  for (let i = 0; i < 7; i++) {
    const cur = (await readClipboardTextSafe()).trim();
    if (cur && cur !== sentinel) {
      selected = cur;
      break;
    }
    await new Promise((r) => setTimeout(r, 35));
  }

  // Restore user's original clipboard text cleanly so Alt+Q never pollutes their clipboard!
  await writeClipboardTextSafe(prevText);

  if (!selected) {
    const id = getIdentity(proactive ? proactive.loadProfile() : {});
    if (life) life.playSequence([{ shape: 'peek_cursor', ms: 3200, burst: true }], { priority: 4, tag: 'altq_empty' });
    showWhisperToast({
      text: isEn
        ? 'Highlight any text in Chrome, PDF, Word, or IDE first, then press **Alt+Q** for **0.3s instant translation**!'
        : 'Hãy bôi đen một đoạn chữ trên bất kỳ ứng dụng nào rồi nhấn **Alt+Q** để **dịch tức thì 0.3 giây** nhé!',
      state: 'peek_cursor',
      badge: `${id.botUpper} · ALT+Q`,
      isAnswer: false,
      proactiveFlag: false,
      allowOverBar: true,
      approachCursor: true,
      durationMs: 6500,
    });
    return;
  }

  lastSelectedText = selected;
  const near = computeNearCursorOrbPos();
  isSleeping = false;
  isThrown = false;
  orbTarget.x = near.x;
  orbTarget.y = near.y;
  fastFlyUntil = Date.now() + 1400;
  if (life) life.onFastTranslate();
  else sendOrbState('spark', { durationMs: 4200, burst: true });
  sendOrbSfx('summon');

  // Tier 1: Zero-Click 0.3s GTX Instant Translation right beside cursor!
  const tr = await fastTranslateGtx(selected, lang);
  if (tr.ok && tr.translated) {
    if (isHudOpen && ['bar', 'bar_ctx'].includes(currentHudMode)) {
      closeHud();
    }
    const secStr = `${(tr.ms / 1000).toFixed(2)}s`;
    showWhisperToast({
      text: tr.translated,
      state: 'spark',
      badge: `⚡ ${tr.srcLang.toUpperCase()} → ${tr.targetLang.toUpperCase()} · ${secStr}`,
      isAnswer: true,
      isInstantTranslate: true,
      ttsLang: tr.targetLang === 'en' ? 'en-US' : 'vi-VN',
      speakNow: Boolean(loadConfig().autoSpeak),
      allowOverBar: true,
      approachCursor: true,
      durationMs: 36000,
    });
    return;
  }

  // Fallback (offline): open HUD with selection staged for Local Ollama / AI
  openHud();
  setTimeout(() => {
    if (hudWin && !hudWin.isDestroyed()) {
      hudWin.webContents.send('hud:stage-context', {
        kind: 'selection',
        selectionText: selected,
        label: isEn ? `✨ Selection (${selected.length} chars)` : `✨ Đoạn bôi đen (${selected.length} ký tự)`,
      });
    }
  }, 60);
}

function triggerVoiceHotkey() {
  if (!isHudOpen) {
    const near = computeNearCursorOrbPos();
    isSleeping = false;
    isThrown = false;
    orbTarget.x = near.x;
    orbTarget.y = near.y;
    fastFlyUntil = Date.now() + 1400;
    sendOrbState('music', { durationMs: 0, burst: true });
    openHud();
    setTimeout(() => {
      if (hudWin && !hudWin.isDestroyed()) {
        hudWin.webContents.send('hud:toggle-voice', {});
      }
    }, 170);
  } else if (hudWin && !hudWin.isDestroyed()) {
    hudWin.focus();
    hudWin.webContents.send('hud:toggle-voice', {});
  }
}

// =========================================================================
// MULTI-BRAIN ENGINE: GEMINI WEB CDP (0đ) + LOCAL OLLAMA/LM STUDIO + CLOUD SSE STREAMING APIS
// =========================================================================
function mimeForExt(ext) {
  const map = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
    wav: 'audio/wav',
    mp3: 'audio/mp3',
    ogg: 'audio/ogg',
    m4a: 'audio/mp4',
    webm: 'audio/webm',
    pdf: 'application/pdf',
  };
  return map[ext] || '';
}

function collectAttachmentsPayload(screenObj = null, attachments = []) {
  const files = [...(Array.isArray(attachments) ? attachments : [])];
  if (screenObj?.filePath && !files.includes(screenObj.filePath)) {
    files.push(screenObj.filePath);
  }
  const binaryItems = [];
  let extraTextBlocks = '';
  for (const fp of files) {
    if (!fp || !fs.existsSync(fp)) continue;
    const ext = path.extname(fp).toLowerCase().replace('.', '');
    const mime = mimeForExt(ext);
    const stat = fs.statSync(fp);
    if (mime && stat.size <= 18 * 1024 * 1024) {
      binaryItems.push({
        mime,
        ext,
        base64: fs.readFileSync(fp).toString('base64'),
      });
    } else if (stat.size <= 512 * 1024) {
      try {
        const txt = fs.readFileSync(fp, 'utf-8');
        extraTextBlocks += `\n\n--- File ${path.basename(fp)} ---\n${txt.slice(0, 45000)}\n`;
      } catch (_) {}
    }
  }
  return { binaryItems, extraTextBlocks };
}

// 1. Gemini Cloud API with Real-Time SSE Streaming (:streamGenerateContent?alt=sse)
async function askGeminiApiStream(apiKey, systemPrefix, userText, screenObj, attachments, modelId = 'gemini-2.5-flash', onPartial = null) {
  const { binaryItems, extraTextBlocks } = collectAttachmentsPayload(screenObj, attachments);
  const history = getRecentActiveSessionMessages(6);
  const contents = [];
  for (const h of history) {
    if (!h.text) continue;
    contents.push({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: String(h.text).slice(0, 2400) }],
    });
  }

  const curParts = [{ text: `${systemPrefix}${userText}${extraTextBlocks}` }];
  for (const item of binaryItems) {
    curParts.push({ inline_data: { mime_type: item.mime, data: item.base64 } });
  }
  contents.push({ role: 'user', parts: curParts });

  const safeModel = /^[a-z0-9._-]+$/i.test(String(modelId || '')) ? modelId : 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${safeModel}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents }),
    signal: AbortSignal.timeout(75000),
  });
  if (!r.ok) {
    const errJson = await r.json().catch(() => ({}));
    throw new Error(errJson?.error?.message || `Gemini API HTTP ${r.status}`);
  }

  let full = '';
  const reader = r.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() || '';
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const j = JSON.parse(payload);
        const chunk = (j?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
        if (chunk) {
          full += chunk;
          if (typeof onPartial === 'function') onPartial(full);
        }
      } catch (_) {}
    }
  }
  return full.trim() || 'Done.';
}

// 2. OpenAI-Compatible SSE Streaming (OpenAI / DeepSeek / OpenRouter / LM Studio / Groq)
function resolveOpenAiEndpoint(provider, customBase = '') {
  const cleanCustom = String(customBase || '').trim().replace(/\/+$/, '');
  if (cleanCustom) return cleanCustom.endsWith('/chat/completions') ? cleanCustom : `${cleanCustom}/chat/completions`;
  const map = {
    openai: 'https://api.openai.com/v1/chat/completions',
    deepseek: 'https://api.deepseek.com/v1/chat/completions',
    openrouter: 'https://openrouter.ai/api/v1/chat/completions',
  };
  return map[provider] || map.openai;
}

async function askOpenAiCompatStream({ endpoint, apiKey, modelId, systemPrefix, userText, screenObj, attachments, onPartial }) {
  const { binaryItems, extraTextBlocks } = collectAttachmentsPayload(screenObj, attachments);
  const messages = [];
  if (systemPrefix) {
    messages.push({ role: 'system', content: systemPrefix.trim() });
  }
  for (const h of getRecentActiveSessionMessages(6)) {
    if (!h.text) continue;
    messages.push({ role: h.role === 'user' ? 'user' : 'assistant', content: String(h.text).slice(0, 2400) });
  }

  const images = binaryItems.filter((b) => b.mime.startsWith('image/'));
  if (images.length) {
    const contentArr = [{ type: 'text', text: `${userText}${extraTextBlocks}` }];
    for (const im of images) {
      contentArr.push({ type: 'image_url', image_url: { url: `data:${im.mime};base64,${im.base64}` } });
    }
    messages.push({ role: 'user', content: contentArr });
  } else {
    messages.push({ role: 'user', content: `${userText}${extraTextBlocks}` });
  }

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  if (endpoint.includes('openrouter.ai')) {
    headers['HTTP-Referer'] = GITHUB_URL;
    headers['X-Title'] = 'PATEEEZ Desktop';
  }

  const r = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: modelId || 'gpt-4o-mini',
      messages,
      stream: true,
    }),
    signal: AbortSignal.timeout(90000),
  });
  if (!r.ok) {
    const errTxt = await r.text().catch(() => '');
    throw new Error(`API HTTP ${r.status}: ${errTxt.slice(0, 180)}`);
  }

  let full = '';
  const reader = r.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() || '';
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const j = JSON.parse(payload);
        const delta = j?.choices?.[0]?.delta?.content || '';
        if (delta) {
          full += delta;
          if (typeof onPartial === 'function') onPartial(full);
        }
      } catch (_) {}
    }
  }
  return full.trim() || 'Done.';
}

// 3. Local 100% Offline Ollama / LM Studio Streaming
async function listLocalModels(baseUrl = 'http://127.0.0.1:11434') {
  const clean = String(baseUrl || 'http://127.0.0.1:11434').trim().replace(/\/+$/, '');
  // Try Ollama /api/tags first
  try {
    const r = await fetch(`${clean}/api/tags`, { signal: AbortSignal.timeout(2200) });
    if (r.ok) {
      const j = await r.json();
      const models = (j?.models || []).map((m) => ({
        name: m.name,
        label: m.name,
        desc: m.details?.parameter_size ? `Local Ollama · ${m.details.parameter_size}` : 'Local Ollama Offline',
      }));
      return { ok: true, kind: 'ollama', models };
    }
  } catch (_) {}
  // Try LM Studio / Local OpenAI-compatible /v1/models
  try {
    const v1Base = clean.endsWith('/v1') ? clean : `${clean}/v1`;
    const r = await fetch(`${v1Base}/models`, { signal: AbortSignal.timeout(2200) });
    if (r.ok) {
      const j = await r.json();
      const models = (j?.data || []).map((m) => ({
        name: m.id,
        label: m.id,
        desc: 'Local OpenAI-Compatible (LM Studio / llama.cpp)',
      }));
      return { ok: true, kind: 'lmstudio', models };
    }
  } catch (_) {}
  return { ok: false, models: [] };
}

async function askLocalOllamaStream({ baseUrl, modelId, systemPrefix, userText, screenObj, attachments, onPartial }) {
  const clean = String(baseUrl || 'http://127.0.0.1:11434').trim().replace(/\/+$/, '');
  let targetModel = String(modelId || '').trim();
  const probe = await listLocalModels(clean);
  if (!targetModel && probe.models.length) {
    targetModel = probe.models[0].name;
  }
  if (!targetModel) {
    throw new Error(
      getCurrentLang() === 'en'
        ? `Cannot reach Local AI at ${clean}. Make sure Ollama or LM Studio is running.`
        : `Chưa kết nối được Local AI tại ${clean}. Hãy bật Ollama hoặc LM Studio trước nhé.`
    );
  }

  if (probe.kind === 'lmstudio' || clean.endsWith('/v1')) {
    const v1Base = clean.endsWith('/v1') ? clean : `${clean}/v1`;
    return await askOpenAiCompatStream({
      endpoint: `${v1Base}/chat/completions`,
      apiKey: 'local',
      modelId: targetModel,
      systemPrefix,
      userText,
      screenObj,
      attachments,
      onPartial,
    });
  }

  const { binaryItems, extraTextBlocks } = collectAttachmentsPayload(screenObj, attachments);
  const messages = [];
  if (systemPrefix) messages.push({ role: 'system', content: systemPrefix.trim() });
  for (const h of getRecentActiveSessionMessages(6)) {
    if (!h.text) continue;
    messages.push({ role: h.role === 'user' ? 'user' : 'assistant', content: String(h.text).slice(0, 2400) });
  }
  const userMsg = { role: 'user', content: `${userText}${extraTextBlocks}` };
  const imgs = binaryItems.filter((b) => b.mime.startsWith('image/')).map((b) => b.base64);
  if (imgs.length) userMsg.images = imgs;
  messages.push(userMsg);

  const r = await fetch(`${clean}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: targetModel, messages, stream: true }),
    signal: AbortSignal.timeout(120000),
  });
  if (!r.ok) {
    const t = await r.text().catch(() => '');
    throw new Error(`Ollama HTTP ${r.status}: ${t.slice(0, 160)}`);
  }

  let full = '';
  const reader = r.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() || '';
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      try {
        const j = JSON.parse(line);
        const chunk = j?.message?.content || '';
        if (chunk) {
          full += chunk;
          if (typeof onPartial === 'function') onPartial(full);
        }
      } catch (_) {}
    }
  }
  return full.trim() || 'Done.';
}

async function askGeminiBrain(
  text,
  { withScreen = false, bubbleReply = false, attachments = [], voiceInput = false, onPartial = null } = {}
) {
  const cfg = loadConfig();
  const mode = getEffectiveBrainMode(cfg);
  const mem = loadMemory();
  const prof = proactive ? proactive.loadProfile() : {};
  const lang = normalizeLang(prof.lang);
  const isEn = lang === 'en';
  const id = getIdentity(prof);
  const memNotes = (mem.notes || []).slice(-6).map((n) => n.text);
  const validAttachments = (Array.isArray(attachments) ? attachments : []).filter((p) => p && fs.existsSync(p));

  // Expand /skill:<id> prefix from Community Skills/ Vault if present!
  let promptBody = text;
  const mSkill = promptBody.match(/^\/skill:([a-z0-9_-]+)(?:\s+([\s\S]*))?$/i);
  if (mSkill && skillsVault) {
    const skId = mSkill[1].toLowerCase();
    const rest = (mSkill[2] || '').trim();
    const found = skillsVault.listSkills().find((s) => s.id === skId);
    if (found) {
      promptBody = `[Skill — ${found.title}: ${found.prompt}]\n\n${rest || (isEn ? 'Apply this skill to help me.' : 'Hãy áp dụng kỹ năng này để hỗ trợ mình.')}`;
    }
  }

  const lower = promptBody.toLowerCase();
  const autoLook =
    !validAttachments.length &&
    (withScreen ||
      lower.includes('nhìn màn hình') ||
      lower.includes('xem màn hình') ||
      lower.includes('trên màn hình') ||
      lower.includes('look at my screen') ||
      lower.includes('on my screen'));

  if (!autoLook && !validAttachments.length && !voiceInput && !mSkill) {
    const quick = getQuickGreetingReply(promptBody, prof);
    if (quick) {
      if (life) life.onAiComplete(quick.state || 'wink', { ok: true });
      else sendOrbState(quick.state || 'wink', { durationMs: 5500, burst: true });
      return { ok: true, state: quick.state || 'wink', reply: quick.text, previewDataUrl: null };
    }
  }

  let screenObj = null;
  if (autoLook) {
    if (life) life.onAiStart('vision');
    else sendOrbState('scanning', { durationMs: 0, burst: true });
    sendHudStatus(isEn ? 'Observing your active screen...' : 'Đang quan sát màn hình hiện tại...');
    const isCadApp = ['AutoCAD', 'SketchUp', 'Rhino', 'Revit', 'Blender'].includes(cachedForegroundApp);
    screenObj = isCadApp ? await captureScreenJpeg(1536, 864, false) : await captureScreenJpeg();
  }

  const isImageRequest =
    mode === 'web' &&
    !voiceInput &&
    /(tạo|vẽ|sinh|thiết kế|generate|draw|create|render).*(ảnh|hình|tranh|logo|poster|image|picture|photo|illustration|icon|wallpaper)/i.test(promptBody);
  const isCalcRequest =
    /(tính|cộng|trừ|nhân|chia|diện tích|m2|m²|khối lượng|boq|code|script|lập trình|calculate|compute|equation|formula|\d+\s*[\+\-\*\/x]\s*\d+)/i.test(promptBody);

  // Sync 2-way with real disk folder (%APPDATA%\pateeez\Memory\KY_UC_TU_DONG.md + extra .txt/.md files!)
  let extraVaultDocs = '';
  if (memoryVault && proactive) {
    const synced = memoryVault.syncNotesWithDisk(prof.notes || [], lang);
    if (synced.length !== (prof.notes || []).length) {
      proactive.profile.notes = synced;
      proactive.saveProfile();
      prof.notes = synced;
    }
    extraVaultDocs = memoryVault.readExtraVaultDocs().summary;
  }

  // Bug #5 Fixed: Inject compact 3-turn context when resuming a switched older session in Gemini Web!
  let sessionContext = '';
  if (mode === 'web' && needsSessionContextSync) {
    needsSessionContextSync = false;
    const recent = getRecentActiveSessionMessages(6);
    if (recent.length) {
      sessionContext = recent
        .map((m) => `${m.role === 'user' ? 'User' : id.botName}: ${String(m.text || '').replace(/\s+/g, ' ').slice(0, 180)}`)
        .join(' | ');
    }
  }

  const activeApp = await detectActiveWorkApp();
  const soulHint = companionCore ? companionCore.getSilentPromptBlock(lang) : '';
  const personaPrefix = isImageRequest
    ? ''
    : buildPersonaSystemPrompt(prof, memNotes, { bubbleReply, activeApp, gameContext: cachedGameContext, voiceInput, extraVaultDocs, sessionContext, soulHint });

  if (life) {
    life.onAiStart(autoLook ? 'vision' : isImageRequest ? 'image' : isCalcRequest ? 'calc' : 'chat');
  } else {
    sendOrbState(autoLook ? 'scanning' : isCalcRequest ? 'calculating' : 'thinking', { durationMs: 0, burst: true });
  }

  const allAttach = [...validAttachments];
  if (screenObj?.filePath) allAttach.push(screenObj.filePath);

  let reply = '';
  let generatedImages = [];
  if (mode === 'ollama') {
    sendHudStatus(isEn ? `${id.botName} is thinking locally (Offline)...` : `${id.botName} đang xử lý Offline qua Local AI...`);
    reply = await askLocalOllamaStream({
      baseUrl: cfg.ollamaUrl || 'http://127.0.0.1:11434',
      modelId: cfg.ollamaModel || '',
      systemPrefix: personaPrefix,
      userText: promptBody,
      screenObj,
      attachments: validAttachments,
      onPartial,
    });
  } else if (mode === 'api') {
    const prov = cfg.apiProvider || 'gemini';
    sendHudStatus(isEn ? `${id.botName} is streaming via ${prov.toUpperCase()}...` : `${id.botName} đang phản hồi qua ${prov.toUpperCase()} API...`);
    if (prov === 'gemini') {
      const key = String(cfg.geminiApiKey || '').trim();
      if (!key) throw new Error(isEn ? 'Missing Gemini API Key in Settings.' : 'Bạn chưa nhập Gemini API Key trong Cài đặt.');
      reply = await askGeminiApiStream(key, personaPrefix, promptBody, screenObj, validAttachments, cfg.apiModel || 'gemini-2.5-flash', onPartial);
    } else {
      const key = String(cfg.openaiApiKey || cfg.geminiApiKey || '').trim();
      if (!key && !cfg.apiBaseUrl) {
        throw new Error(isEn ? `Missing API Key for ${prov}.` : `Bạn chưa nhập API Key cho ${prov}.`);
      }
      const endpoint = resolveOpenAiEndpoint(prov, cfg.apiBaseUrl);
      const defModel = prov === 'deepseek' ? 'deepseek-chat' : prov === 'openrouter' ? 'openai/gpt-4o-mini' : 'gpt-4o-mini';
      reply = await askOpenAiCompatStream({
        endpoint,
        apiKey: key,
        modelId: cfg.apiModel || defModel,
        systemPrefix: personaPrefix,
        userText: promptBody,
        screenObj,
        attachments: validAttachments,
        onPartial,
      });
    }
  } else {
    if (!geminiBrowser) {
      if (life) life.onAiComplete('alert', { ok: false });
      else sendOrbState('alert', { durationMs: 2800 });
      return {
        ok: false,
        state: 'alert',
        reply: isEn ? 'Gemini Web core is starting, try again in 2 seconds.' : 'Lõi Gemini Web đang khởi động, thử lại sau 2 giây nhé.',
      };
    }
    sendHudStatus(
      voiceInput
        ? isEn ? `${id.botName} is listening to your voice clip...` : `${id.botName} đang nghe đoạn ghi âm của ${id.userCall}...`
        : allAttach.length
        ? isEn ? 'Sending attachment to your Gemini...' : 'Đang gửi tệp sang Gemini của bạn...'
        : isImageRequest
        ? isEn ? `${id.botName} is sketching & generating your image...` : `${id.botName} đang phác thảo & vẽ hình ảnh cho ${id.userCall}...`
        : isEn ? `${id.botName} is asking your Gemini...` : `${id.botName} đang hỏi Gemini của bạn...`
    );
    const res = await geminiBrowser.sendAndWait(`${personaPrefix}${promptBody}`, {
      attachments: allAttach,
      expectImage: isImageRequest,
      onStatus: (s) => sendHudStatus(s),
      onPartial: typeof onPartial === 'function' ? onPartial : undefined,
      timeoutMs: 180000,
    });
    if (!res.ok) {
      if (life) life.onAiComplete('alert', { ok: false });
      else sendOrbState('alert', { durationMs: 3200 });
      if (res.needLogin) {
        return {
          ok: false,
          needLogin: true,
          state: 'alert',
          reply: isEn
            ? 'Please sign in once to Google Gemini in the browser window that just opened (or switch to Local Ollama / API Key in Settings)!'
            : 'Bạn chưa đăng nhập tài khoản Google trên Gemini. Đã mở sẵn cửa sổ trình duyệt — hãy đăng nhập 1 lần rồi quay lại nhắn tin nhé!',
        };
      }
      return {
        ok: false,
        state: 'alert',
        reply: res.error || (isEn ? 'Gemini Web did not respond, please try again.' : 'Gemini Web chưa phản hồi, thử gửi lại nhé.'),
      };
    }
    reply = String(res.reply || '').trim();
    generatedImages = Array.isArray(res.images) ? res.images : [];
    if (!generatedImages.length && /mô hình ngôn ngữ.*nằm ngoài mục đích|as a language model/i.test(reply)) {
      await geminiBrowser.newChat({ onlyIfRunning: true }).catch(() => {});
      const retry = await geminiBrowser.sendAndWait(`${personaPrefix}${promptBody}`, {
        attachments: allAttach,
        expectImage: isImageRequest,
        onStatus: (s) => sendHudStatus(s),
        onPartial: typeof onPartial === 'function' ? onPartial : undefined,
        timeoutMs: 120000,
      });
      if (retry.ok) {
        if (retry.reply) reply = String(retry.reply).trim();
        if (Array.isArray(retry.images) && retry.images.length) generatedImages = retry.images;
      }
    }
  }

  if (actionRouter && reply) {
    reply = actionRouter.processAiActionTags(reply);
  }
  if (reply) {
    const memParsed = extractAndStripAiMemory(reply);
    reply = memParsed.cleanText;
    if (memParsed.learned.length) {
      persistLearnedNotes(memParsed.learned);
    }
  }

  if (generatedImages.length > 0) {
    openOrbMedia(generatedImages);
    const isBoilerplate = !reply || reply.length < 70 || /bạn cũng có thể\s*:?\s*$|hình ảnh của bạn đã sẵn sàng|here is your image/i.test(reply);
    const defaultCaption = isEn
      ? `Your image is ready, ${id.userCall}! I expanded my star sphere right beside you — use the buttons below the orb to Fit, Open, or Save!`
      : `Xong ảnh rồi nè ${id.userCall}! ${id.selfCap} đã nở quả bóng hiển thị ngay bên cạnh — bấm nút dưới quả bóng để xem Đủ khung, Mở ảnh gốc hoặc Lưu nhé!`;
    return {
      ok: true,
      state: 'spark',
      reply: isBoilerplate ? defaultCaption : reply,
      images: generatedImages,
      previewDataUrl: screenObj?.dataUrl || null,
    };
  }

  const pMeta = PERSONA_META[prof.persona] || PERSONA_META.bua;
  let endState = autoLook || validAttachments.length ? 'spark' : pMeta.defaultMood || 'smile';
  const lowQ = promptBody.toLowerCase();
  const lowA = reply.toLowerCase();
  if (/(yasuo|hasagi|bão kiếm|lốc xoáy|da sua)/.test(lowQ)) endState = /(tường gió|wind wall)/.test(lowQ) ? 'yasuo_w' : 'yasuo_q';
  else if (/(lee sin|nộ long cước|insec)/.test(lowQ)) endState = 'leesin_r';
  else if (/(zed|dấu ấn tử thần|shuriken)/.test(lowQ)) endState = 'zed_r';
  else if (/(lux|cầu vồng tối thượng|final spark)/.test(lowQ)) endState = 'lux_r';
  else if (/(pentakill|penta)/.test(lowQ)) endState = 'lol_penta';
  else if (/(thông thạo|mastery)/.test(lowQ)) endState = 'lol_mastery';
  else if (/(ping \?|chấm hỏi|mất tích|feed|0\/10)/.test(lowQ)) endState = 'lol_ping';
  else if (/(liên minh|lmht|lol|league of legends|summoner)/.test(lowQ)) endState = 'lol';
  else if (/(tức|bực|cáu|giận|điên|ức chế|angry|mad|annoyed|wtf)/.test(lowQ)) endState = 'angry';
  else if (/(cảm ơn|yêu|thích quá|dễ thương|thank|thanks|love|cute)/.test(lowQ)) endState = 'love';
  else if (/(mèo|cat|meow)/.test(lowQ)) endState = 'cat';
  else if (/(tuyệt|đỉnh|ngon quá|xịn|giỏi|awesome|great|amazing|nice)/.test(lowQ)) endState = 'proud';
  else if (/(ý tưởng|gợi ý|đề xuất|phương án|concept|thiết kế|idea|brainstorm|suggest)/.test(lowQ)) endState = 'idea';
  else if (/(haha|hehe|hihi|lmao|mắc cười|buồn cười)/.test(lowQ)) endState = 'laugh';
  else if (/(cà khịa|khịa|smirk|đùa|vui|ok bro)/.test(lowQ)) endState = 'smirk';
  else if (/(buồn|khóc|chán quá|sad|cry)/.test(lowQ)) endState = 'cry';
  else if (/(sốc|trời ơi|vãi|shock|omg|what)/.test(lowQ)) endState = 'shock';
  else if (/(autocad|sketchup|rhino|bản vẽ|mặt bằng|mặt cắt|kiến trúc|floorplan|cad)/.test(lowQ)) endState = 'compass';
  else if (/(chốt|xong rồi|hoàn tất|done|shipped)/.test(lowQ)) endState = 'trophy';
  else if (/(lỗi|cảnh báo|nguy hiểm|không thể|thất bại|error|warning|failed)/.test(lowA)) endState = 'alert';
  else if (/(nhạc|video|youtube|nghe|music|song)/.test(lowQ)) endState = 'music';

  if (life) life.onAiComplete(endState, { ok: true });
  else sendOrbState(endState, { durationMs: 5500, burst: true });
  return {
    ok: true,
    state: endState,
    reply: reply || (isEn ? 'Completed.' : 'Đã hoàn tất xử lý.'),
    previewDataUrl: screenObj?.dataUrl || null,
  };
}

async function askBackgroundBrain(prompt, { attachments = [], modelOverride = '', timeoutMs = 42000 } = {}) {
  const cfg = loadConfig();
  const mode = getEffectiveBrainMode(cfg);
  const attach = Array.isArray(attachments) ? attachments.filter((p) => p && fs.existsSync(p)) : [];
  const screenObj = attach.length ? { filePath: attach[0] } : null;

  try {
    if (mode === 'ollama') {
      const reply = await askLocalOllamaStream({
        baseUrl: cfg.ollamaUrl || 'http://127.0.0.1:11434',
        modelId: modelOverride || cfg.ollamaModel || '',
        systemPrefix: '',
        userText: prompt,
        screenObj,
        attachments: attach,
      });
      return { ok: Boolean(reply), reply };
    }
    if (mode === 'api') {
      const prov = cfg.apiProvider || 'gemini';
      if (prov === 'gemini') {
        const key = String(cfg.geminiApiKey || '').trim();
        if (!key) return { ok: false, error: 'Missing API Key' };
        const reply = await askGeminiApiStream(key, '', prompt, screenObj, attach, modelOverride || cfg.apiModel || 'gemini-2.5-flash');
        return { ok: Boolean(reply), reply };
      }
      const key = String(cfg.openaiApiKey || cfg.geminiApiKey || '').trim();
      if (!key && !cfg.apiBaseUrl) return { ok: false, error: 'Missing API Key' };
      const endpoint = resolveOpenAiEndpoint(prov, cfg.apiBaseUrl);
      const defModel = prov === 'deepseek' ? 'deepseek-chat' : prov === 'openrouter' ? 'openai/gpt-4o-mini' : 'gpt-4o-mini';
      const reply = await askOpenAiCompatStream({
        endpoint,
        apiKey: key,
        modelId: modelOverride || cfg.apiModel || defModel,
        systemPrefix: '',
        userText: prompt,
        screenObj,
        attachments: attach,
      });
      return { ok: Boolean(reply), reply };
    }
    if (geminiBrowser) {
      const alive = await geminiBrowser.cdpAlive().catch(() => false);
      if (!alive && !fs.existsSync(path.join(GEMINI_PROFILE_DIR, 'Default'))) {
        return { ok: false, needLogin: true };
      }
      return await geminiBrowser.sendAmbient(prompt, {
        attachments: attach,
        modelName: modelOverride || '',
        timeoutMs,
      });
    }
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
  return { ok: false };
}

async function askQuickProactiveLine(prompt) {
  const cfg = loadConfig();
  const mode = getEffectiveBrainMode(cfg);
  if (mode === 'api' && cfg.apiProvider === 'gemini' && cfg.geminiApiKey && cfg.geminiApiKey.trim().length > 12) {
    const out = await askGeminiApiStream(cfg.geminiApiKey.trim(), '', prompt, null, [], cfg.smartVisionModel || cfg.apiModel || 'gemini-2.5-flash');
    return out.split('\n')[0].replace(/^["'“”]+|["'“”]+$/g, '').trim();
  }
  return '';
}

function addOrUpdateCustomReminder(remInput) {
  if (!proactive || !reminderEngine) return null;
  const prof = proactive.loadProfile();
  const list = reminderEngine.sanitizeList(prof.customReminders || []);
  const item = {
    id: String(remInput.id || `rem_${Date.now()}_${Math.floor(Math.random() * 999)}`),
    text: String(remInput.text || '').trim().slice(0, 120),
    mode: ['daily', 'interval', 'once'].includes(remInput.mode) ? remInput.mode : 'daily',
    time: /^\d{1,2}:\d{2}$/.test(String(remInput.time || '')) ? String(remInput.time) : '09:00',
    intervalMin: clamp(Number(remInput.intervalMin || 60), 5, 720),
    enabled: remInput.enabled !== false,
    lastFiredAt: remInput.mode === 'interval' ? Date.now() : Number(remInput.lastFiredAt || 0),
    lastFiredDate: String(remInput.lastFiredDate || ''),
  };
  if (!item.text) return null;
  const idx = list.findIndex((x) => x.id === item.id);
  if (idx >= 0) list[idx] = item;
  else list.unshift(item);
  prof.customReminders = list.slice(0, 30);
  proactive.profile = prof;
  proactive.saveProfile();
  return { item, list: prof.customReminders };
}

async function fireNaturalReminder(rem, { manualTest = false } = {}) {
  if (!proactive || !reminderEngine || !rem) return { ok: false };
  const prof = proactive.loadProfile();
  const id = getIdentity(prof);
  const cfg = loadConfig();
  const soulHint = companionCore ? companionCore.getSilentPromptBlock(id.lang) : '';

  const askAiFn = !isBusyThinking
    ? async (prompt) => {
        const res = await askBackgroundBrain(prompt, {
          modelOverride: cfg.smartVisionModel || '',
          timeoutMs: 22000,
        });
        return res?.ok ? res.reply : '';
      }
    : null;

  const composed = await reminderEngine.composeNaturalReminder(rem, prof, {
    askAiFn,
    soulHint,
    activeApp: cachedForegroundApp,
  });
  if (life) {
    life.playSequence(
      [
        { shape: composed.state || 'wink', ms: 5800, burst: true, stage: 'awake' },
        { shape: 'smile', ms: 2000, stage: 'awake' },
      ],
      { priority: 4, tag: 'custom_reminder' }
    );
  } else {
    sendOrbState(composed.state || 'wink', { durationMs: 7500, burst: true });
  }
  sendOrbSfx('summon');
  showWhisperToast({
    text: composed.text,
    state: composed.state || 'wink',
    badge: `${id.botUpper} · ${id.lang === 'en' ? 'REMINDER' : 'NHẮC VIỆC'}`,
    proactiveFlag: true,
    compact: true,
    speakNow: Boolean(cfg.autoSpeak) || manualTest,
    dockSideEdge: true,
    allowOverBar: true,
    durationMs: 14000,
    approachCursor: false,
  });
  return { ok: true, text: composed.text, state: composed.state, viaAi: composed.viaAi };
}

async function runSuperSmartObservation({ manual = false } = {}) {
  if (!smartVision || !proactive || smartVision.busy) return { ok: false, skipped: true };
  const cfg = loadConfig();
  if (!manual) {
    if (!cfg.smartVisionEnabled) return { ok: false, skipped: true };
    if (isBusyThinking || isInGame || isHudOpen || isDragging || orbMediaOpen || isZenActive || isToastVisible) {
      return { ok: false, skipped: true };
    }
    const idleMs = Date.now() - (proactive.lastActivityMs || Date.now());
    if (idleMs > 3 * 60000 || Date.now() < (proactive.snoozeUntilMs || 0)) {
      return { ok: false, skipped: true };
    }
  }

  smartVision.busy = true;
  try {
    const shot = await captureScreenJpeg(1024, 576, false);
    if (!shot?.filePath) return { ok: false, error: 'capture_failed' };

    const ctxKey = `${cachedForegroundApp}|${String(cachedForegroundTitle || '').slice(0, 60)}`;
    const delta = smartVision.hasScreenChanged(shot.base64, ctxKey);
    if (!manual && !delta.changed) {
      smartVision.lastRunAt = Date.now();
      return { ok: false, skipped: true, reason: 'unchanged' };
    }

    if (manual && life) {
      life.playSequence([{ shape: 'scanning', hold: true, burst: true, stage: 'busy', holdPriority: 4 }], { priority: 4, tag: 'smart_scan' });
    }

    const prof = proactive.loadProfile();
    const id = getIdentity(prof);
    const soulHint = companionCore ? companionCore.getSilentPromptBlock(id.lang) : '';
    const prompt = smartVision.buildObservePrompt({
      profile: prof,
      activeApp: cachedForegroundApp,
      windowTitle: cachedForegroundTitle,
      gameContext: cachedGameContext,
      soulHint,
    });

    const res = await askBackgroundBrain(prompt, {
      attachments: [shot.filePath],
      modelOverride: String(cfg.smartVisionModel || '').trim(),
      timeoutMs: 48000,
    });

    if (!res?.ok || !res.reply) {
      if (manual) {
        if (life) life.onAiComplete('alert', { ok: false });
        showWhisperToast({
          text: id.lang === 'en'
            ? 'Super-Smart Vision could not reach your AI model right now. Check your Brain / Model selection in Settings!'
            : 'Chế độ Siêu Thông Minh chưa kết nối được với Model AI đã chọn. Bạn kiểm tra lại Bộ não / Model trong Cài đặt nhé!',
          state: 'alert',
          badge: `${id.botUpper} · LIVE`,
          compact: true,
          dockSideEdge: true,
          allowOverBar: true,
          durationMs: 7500,
        });
      }
      return { ok: false, error: res?.error || 'no_reply' };
    }

    const parsed = smartVision.parseResponse(res.reply, cachedForegroundApp);
    smartVision.markObserved(delta.fp, parsed.say);

    if (life) {
      life.playSequence(
        [
          { shape: parsed.mood, ms: 6800, burst: true, stage: 'curious' },
          { shape: 'peek_cursor', ms: 2600, stage: 'curious' },
        ],
        { priority: 4, tag: 'smart_vision' }
      );
    } else {
      sendOrbState(parsed.mood, { durationMs: 7500, burst: true });
    }

    if (parsed.say && !isInGame) {
      sendOrbSfx('summon');
      showWhisperToast({
        text: parsed.say,
        state: parsed.mood,
        badge: `${id.botUpper} · LIVE`,
        proactiveFlag: true,
        compact: true,
        speakNow: Boolean(cfg.autoSpeak),
        dockSideEdge: true,
        allowOverBar: true,
        durationMs: 14000,
        approachCursor: false,
      });
    }
    return { ok: true, mood: parsed.mood, say: parsed.say };
  } finally {
    smartVision.busy = false;
  }
}

// 100% Hidden periodic background companion reflection (ZERO UI / ZERO orb / ZERO toast!)
async function runSilentCompanionReflection() {
  if (!companionCore || !proactive || companionCore.reflectBusy) return;
  if (isBusyThinking || isInGame || !companionCore.shouldReflect(Date.now())) return;
  companionCore.reflectBusy = true;
  try {
    const prof = proactive.loadProfile();
    const prompt = companionCore.buildReflectionPrompt({
      profile: prof,
      existingNotes: prof.notes || [],
    });
    const cfg = loadConfig();
    const res = await askBackgroundBrain(prompt, {
      modelOverride: String(cfg.smartVisionModel || '').trim(),
      timeoutMs: 42000,
    }).catch(() => ({ ok: false }));
    const out = companionCore.applyEvolutionPatch(res?.ok ? res.reply : '', prof.notes || []);
    if (out.updatedNotes && out.updatedNotes.length) {
      proactive.profile.notes = out.updatedNotes;
      proactive.saveProfile();
      if (memoryVault) memoryVault.writeMarkdown(out.updatedNotes, prof.lang);
    }
  } catch (_) {
    // Strictly silent on any background error
  } finally {
    companionCore.reflectBusy = false;
  }
}

// =========================================================================
// COMMAND ROUTER (Auto-Learning Memory + Instant Windows Actions + Multi-Brain)
// =========================================================================
function tryAutoLearnFacts(rawText) {
  if (!proactive) return;
  const prof = proactive.loadProfile();
  const newFacts = autoExtractMemoryFacts(rawText, prof.notes || []);
  if (newFacts.length) persistLearnedNotes(newFacts);
}

async function executeCommand(rawText, opts = {}) {
  const text = String(rawText || '').trim();
  const attachments = Array.isArray(opts.attachments) ? opts.attachments : [];
  const isEn = getCurrentLang() === 'en';
  if (!text && !attachments.length) {
    return { ok: false, reply: isEn ? 'Please enter a message.' : 'Bạn chưa nhập yêu cầu.' };
  }
  const lower = text.toLowerCase();

  // Manual explicit memory command
  if (!attachments.length && (lower.startsWith('nhớ:') || lower.startsWith('ghi nhớ:') || lower.startsWith('remember:'))) {
    const note = text.replace(/^(nhớ|ghi nhớ|remember)\s*:\s*/i, '').trim();
    const mem = loadMemory();
    mem.notes = mem.notes || [];
    mem.notes.push({ text: note, at: new Date().toISOString() });
    mem.updated = new Date().toISOString();
    writeJsonSafe(MEMORY_PATH, mem);
    if (proactive) persistLearnedNotes([note]);
    if (life) life.playSequence([{ shape: 'love', ms: 3200, burst: true }, { shape: 'smile', ms: 1600 }], { priority: 4, tag: 'mem_saved' });
    else sendOrbState('love', { durationMs: 3200, burst: true });
    return {
      ok: true,
      state: 'love',
      reply: isEn
        ? `🧠 Saved to long-term memory:\n- **${note}**`
        : `🧠 Đã lưu vào kho ký ức dài hạn:\n- **${note}**`,
    };
  }

  if (!attachments.length && !opts.voiceInput) {
    tryAutoLearnFacts(text);
  }

  if (!attachments.length && !opts.withScreen && actionRouter) {
    const act = await actionRouter.tryHandle(text);
    if (act && act.handled) {
      if (life) life.onAiComplete(act.state || 'spark', { ok: act.ok !== false });
      else sendOrbState(act.state || 'spark', { durationMs: 4200, burst: true });
      return { ok: act.ok !== false, state: act.state || 'spark', reply: act.reply };
    }
  }

  const shapeAliases = {
    'quả cầu': 'sphere', sphere: 'sphere',
    'ngó chuột': 'peek_cursor', 'nhìn chuột': 'peek_cursor', peek: 'peek_cursor',
    'mắt long lanh': 'uwu_gaze', uwu: 'uwu_gaze', 'long lanh': 'uwu_gaze',
    'lén nhìn': 'shy_peek', 'nhìn lén': 'shy_peek', shy: 'shy_peek',
    'cười': 'smile', 'mỉm cười': 'smile', smile: 'smile',
    'nháy mắt': 'wink', wink: 'wink',
    'cười lớn': 'laugh', laugh: 'laugh', xd: 'laugh',
    'cà khịa': 'smirk', smirk: 'smirk',
    'trái tim': 'love', tim: 'love', love: 'love',
    'mèo': 'cat', cat: 'cat',
    'sốc': 'shock', 'giật mình': 'shock', shock: 'shock',
    'chóng mặt': 'dizzy', dizzy: 'dizzy',
    'hú hồn': 'sweat', 'mồ hôi': 'sweat', sweat: 'sweat',
    'khóc': 'cry', 'buồn': 'cry', cry: 'cry',
    'tức giận': 'angry', giận: 'angry', angry: 'angry',
    ngầu: 'proud', 'kính râm': 'proud', proud: 'proud',
    'suy nghĩ': 'thinking', thinking: 'thinking',
    'khó nghĩ': 'overthink', 'nóng não': 'overthink', overthink: 'overthink',
    'đang vẽ': 'painting', vẽ: 'painting', painting: 'painting',
    'tính toán': 'calculating', tính: 'calculating', calculating: 'calculating',
    quét: 'scanning', scanning: 'scanning',
    'cổng hút': 'blackhole', 'hút tệp': 'blackhole', blackhole: 'blackhole',
    'tia sáng': 'spark', spark: 'spark',
    'ý tưởng': 'idea', idea: 'idea',
    'kiến trúc': 'compass', compa: 'compass', compass: 'compass',
    'sóng âm': 'music', nhạc: 'music', music: 'music',
    'cà phê': 'coffee', coffee: 'coffee',
    'mặt trời': 'sun', 'buổi sáng': 'sun', sun: 'sun',
    trăng: 'moon', 'buổi tối': 'moon', moon: 'moon',
    'ngáp': 'yawn', yawn: 'yawn',
    'buồn ngủ': 'sleepy', 'ngủ gật': 'sleepy', sleepy: 'sleepy',
    'bàn tay': 'hand', 'kéo chuột': 'hand', hand: 'hand',
    'cảnh báo': 'alert', alert: 'alert',
    'chơi game': 'gaming', game: 'gaming', gaming: 'gaming',
    'cúp': 'trophy', trophy: 'trophy',
    'liên minh': 'lol', lmht: 'lol', lol: 'lol', league: 'lol',
    yasuo: 'yasuo_q', hasagi: 'yasuo_q', 'bão kiếm': 'yasuo_q', lốc: 'yasuo_q',
    'tường gió': 'yasuo_w', 'wind wall': 'yasuo_w',
    'lee sin': 'leesin_r', 'nộ long cước': 'leesin_r', insec: 'leesin_r',
    zed: 'zed_r', 'dấu ấn tử thần': 'zed_r', shuriken: 'zed_r',
    lux: 'lux_r', 'cầu vồng tối thượng': 'lux_r', 'final spark': 'lux_r',
    'thông thạo': 'lol_mastery', 'thông thạo 7': 'lol_mastery', mastery: 'lol_mastery',
    'ping ?': 'lol_ping', 'ping chấm hỏi': 'lol_ping',
    pentakill: 'lol_penta', penta: 'lol_penta',
  };
  if (!attachments.length && shapeAliases[lower]) {
    const st = shapeAliases[lower];
    if (life) life.setManualShape(st, { burst: true });
    else sendOrbState(st, { durationMs: 0, burst: true });
    return {
      ok: true,
      state: st,
      reply: isEn ? `Switched star constellation to **${st}**.` : `Đã chuyển chòm sao sang đội hình **${st}**.`,
    };
  }

  if (!attachments.length && ['tin ai', 'tin hot', 'ai news', 'update ai', 'tin tức ai'].includes(lower)) {
    sendOrbState('idea', { durationMs: 4200, burst: true });
    const items = aiNews ? await aiNews.getTopDigest(5) : [];
    if (!items.length) {
      return {
        ok: false,
        state: 'alert',
        reply: isEn ? 'AI Radar could not reach feeds right now. Check your connection.' : 'Radar AI chưa bắt được sóng tin mới. Hãy kiểm tra mạng rồi thử lại nhé.',
      };
    }
    const lines = items.map((it, idx) => `- **${idx + 1}. [${it.source}]** [${it.title}](${it.url})`);
    return {
      ok: true,
      state: 'idea',
      reply: isEn
        ? `**Today's AI Radar — Top ${items.length} stories:**\n${lines.join('\n')}`
        : `**Radar AI hôm nay — Top ${items.length} điểm nóng đáng chú ý:**\n${lines.join('\n')}`,
    };
  }

  if (!attachments.length && (lower === 'ngủ đi' || lower === 'sleep')) {
    isSleeping = true;
    if (life) {
      life.playSequence(
        [
          { shape: 'yawn', ms: 1800, burst: true, stage: 'drowsy' },
          { shape: 'sleepy', hold: true, stage: 'sleeping', holdPriority: 3 },
        ],
        { priority: 4, tag: 'manual_sleep' }
      );
    } else {
      sendOrbState('sleepy', { durationMs: 0 });
    }
    return {
      ok: true,
      state: 'sleepy',
      reply: isEn ? 'Entering quiet rest mode. Press `Alt+Space` anytime.' : 'Tôi chuyển sang chế độ nghỉ ngơi yên tĩnh. Cần gì nhấn `Alt+Space`.',
    };
  }

  return await askGeminiBrain(text, {
    withScreen: Boolean(opts.withScreen),
    bubbleReply: Boolean(opts.bubbleReply),
    attachments,
    voiceInput: Boolean(opts.voiceInput),
    onPartial: opts.onPartial || null,
  });
}

// =========================================================================
// DISPLAY GEOMETRY, THROW PHYSICS & SAFE WINDOW PLACEMENT
// =========================================================================
function computeVirtualBounds() {
  const displays = screen.getAllDisplays();
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const d of displays) {
    const wa = d.workArea;
    minX = Math.min(minX, wa.x);
    minY = Math.min(minY, wa.y);
    maxX = Math.max(maxX, wa.x + wa.width);
    maxY = Math.max(maxY, wa.y + wa.height);
  }
  virtualBounds = {
    x: minX,
    y: minY,
    width: Math.max(800, maxX - minX),
    height: Math.max(600, maxY - minY),
    displays: displays.map((d) => ({
      id: d.id,
      primary: d.id === screen.getPrimaryDisplay().id,
      workArea: d.workArea,
    })),
  };
  return virtualBounds;
}

function clamp(v, min, max) {
  const lo = Number.isFinite(min) ? min : 0;
  const hi = Number.isFinite(max) ? max : lo;
  if (lo > hi) return (lo + hi) / 2;
  const num = Number(v);
  if (!Number.isFinite(num)) return (lo + hi) / 2;
  return Math.max(lo, Math.min(hi, num));
}

function recoverOrbPosSafe() {
  const disp = screen.getPrimaryDisplay();
  const wa = (disp && disp.workArea) || { x: 0, y: 0, width: 1920, height: 1040 };
  orbPos.x = wa.x + wa.width - 115;
  orbPos.y = wa.y + wa.height - 110;
  orbTarget.x = orbPos.x;
  orbTarget.y = orbPos.y;
  orbVel.x = 0;
  orbVel.y = 0;
  isThrown = false;
}

function setOrbPosition(cx, cy) {
  if (!orbWin || orbWin.isDestroyed()) return;
  if (!Number.isFinite(cx) || !Number.isFinite(cy)) {
    recoverOrbPosSafe();
    cx = orbPos.x;
    cy = orbPos.y;
  }
  const w = orbMediaOpen ? ORB_MEDIA_W : ORB_W;
  const h = orbMediaOpen ? ORB_MEDIA_H : ORB_H;
  const px = Math.round(cx - w / 2);
  const py = Math.round(cy - h / 2);
  if (!Number.isFinite(px) || !Number.isFinite(py)) return;
  try {
    orbWin.setPosition(px, py, false);
  } catch (_) {}
}

function reassertTopmostWindows() {
  if (process.platform !== 'win32') return;
  if (isInGame && !isHudOpen) return;
  const wins = [];
  if (orbWin && !orbWin.isDestroyed() && orbWin.isVisible()) {
    try { orbWin.setAlwaysOnTop(true, 'screen-saver'); } catch (_) {}
    wins.push(orbWin);
  }
  if (toastWin && !toastWin.isDestroyed() && toastWin.isVisible()) {
    try { toastWin.setAlwaysOnTop(true, 'screen-saver'); } catch (_) {}
    wins.push(toastWin);
  }
  if (hudWin && !hudWin.isDestroyed() && hudWin.isVisible()) {
    try { hudWin.setAlwaysOnTop(true, 'screen-saver'); } catch (_) {}
    wins.push(hudWin);
  }
  if (snipWin && !snipWin.isDestroyed() && snipWin.isVisible()) {
    try { snipWin.setAlwaysOnTop(true, 'screen-saver'); } catch (_) {}
    wins.push(snipWin);
  }
  if (!wins.length || !winDaemon) return;
  const hwnds = wins.map(readHwndString).filter(Boolean);
  if (hwnds.length) {
    winDaemon.ensureTopmost(hwnds).catch(() => {});
  }
}

function hydrateMediaItems(images = []) {
  return (Array.isArray(images) ? images : [])
    .filter((im) => im && (im.dataUrl || im.filePath))
    .map((im) => {
      let dataUrl = im.dataUrl || '';
      if (!dataUrl && im.filePath && fs.existsSync(im.filePath)) {
        try {
          const ext = path.extname(im.filePath).toLowerCase().replace('.', '') || 'png';
          const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png';
          dataUrl = `data:${mime};base64,${fs.readFileSync(im.filePath).toString('base64')}`;
        } catch (_) {}
      }
      return { filePath: im.filePath || '', dataUrl, alt: im.alt || 'AI Image' };
    })
    .filter((im) => Boolean(im.dataUrl));
}

function openOrbMedia(images) {
  if (!orbWin || orbWin.isDestroyed()) return false;
  const readyImgs = hydrateMediaItems(images);
  if (!readyImgs.length) return false;

  const disp = screen.getDisplayNearestPoint({ x: Math.round(orbPos.x), y: Math.round(orbPos.y) }) || screen.getPrimaryDisplay();
  const wa = disp.workArea;
  orbPos.x = clamp(Math.round(orbPos.x), wa.x + ORB_MEDIA_W / 2 + 8, wa.x + wa.width - ORB_MEDIA_W / 2 - 8);
  orbPos.y = clamp(Math.round(orbPos.y), wa.y + ORB_MEDIA_H / 2 + 8, wa.y + wa.height - ORB_MEDIA_H / 2 - 8);
  orbTarget.x = orbPos.x;
  orbTarget.y = orbPos.y;
  orbVel.x = 0;
  orbVel.y = 0;
  isThrown = false;
  orbMediaOpen = true;
  if (life) life.cancelSequence();
  speechHoldUntil = Date.now() + 600000;
  hideWhisperToast(false);

  orbWin.setBounds(
    {
      x: Math.round(orbPos.x - ORB_MEDIA_W / 2),
      y: Math.round(orbPos.y - ORB_MEDIA_H / 2),
      width: ORB_MEDIA_W,
      height: ORB_MEDIA_H,
    },
    false
  );
  orbWin.showInactive();
  orbWin.webContents.send('orb:media', { open: true, images: readyImgs });
  return true;
}

function closeOrbMedia() {
  if (!orbWin || orbWin.isDestroyed()) return;
  orbMediaOpen = false;
  speechHoldUntil = 0;
  const disp = screen.getDisplayNearestPoint({ x: Math.round(orbPos.x), y: Math.round(orbPos.y) }) || screen.getPrimaryDisplay();
  const wa = disp.workArea;
  orbPos.x = clamp(orbPos.x, wa.x + ORB_W / 2 + 12, wa.x + wa.width - ORB_W / 2 - 12);
  orbPos.y = clamp(orbPos.y, wa.y + ORB_H / 2 + 12, wa.y + wa.height - ORB_H / 2 - 12);
  orbTarget.x = orbPos.x;
  orbTarget.y = orbPos.y;
  orbWin.setBounds(
    {
      x: Math.round(orbPos.x - ORB_W / 2),
      y: Math.round(orbPos.y - ORB_H / 2),
      width: ORB_W,
      height: ORB_H,
    },
    false
  );
  if (life) life.setManualShape('sphere', { burst: false, priority: 5 });
  else sendOrbState('sphere', { durationMs: 0 });
}

function getSafeCorners() {
  const displays = (virtualBounds.displays || []).map((d) => d.workArea);
  if (!displays.length) return [{ x: 1790, y: 925 }];
  const corners = [];
  for (const wa of displays) {
    corners.push({ x: wa.x + wa.width - 115, y: wa.y + wa.height - 110 });
    corners.push({ x: wa.x + wa.width - 115, y: wa.y + 130 });
    corners.push({ x: wa.x + 115, y: wa.y + wa.height - 110 });
  }
  return corners;
}

function pickNextRoamTarget(avoidPt = null) {
  const corners = getSafeCorners();
  if (!corners.length) return;
  if (roamMode === 'dock') {
    const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()) || screen.getPrimaryDisplay();
    orbTarget.x = d.workArea.x + d.workArea.width - 115;
    orbTarget.y = d.workArea.y + d.workArea.height - 110;
    return;
  }
  if (roamMode !== 'smart' && roamMode !== 'roam') return;

  let candidates = corners.filter((c) => {
    const farSelf = Math.hypot(c.x - orbPos.x, c.y - orbPos.y) > 180;
    const farCursor = !avoidPt || Math.hypot(c.x - avoidPt.x, c.y - avoidPt.y) > 420;
    return farSelf && farCursor;
  });
  if (!candidates.length) candidates = corners;
  cornerIdx = (cornerIdx + 1) % candidates.length;
  orbTarget.x = candidates[cornerIdx].x;
  orbTarget.y = candidates[cornerIdx].y;
}

function computeNearCursorOrbPos() {
  const pt = screen.getCursorScreenPoint();
  const disp = screen.getDisplayNearestPoint(pt) || screen.getPrimaryDisplay();
  const wa = disp.workArea;
  const spaceRight = wa.x + wa.width - pt.x;
  const sideOffset = spaceRight > 260 ? 145 : -145;
  const yOffset = pt.y - wa.y > 240 ? -24 : 72;
  return {
    x: clamp(Math.round(pt.x + sideOffset), wa.x + 115, wa.x + wa.width - 115),
    y: clamp(Math.round(pt.y + yOffset), wa.y + 115, wa.y + wa.height - 115),
  };
}

let orbShapeRevertTimer = null;
function sendOrbState(shape, opts = {}) {
  currentShape = shape || 'sphere';
  clearTimeout(orbShapeRevertTimer);
  if (opts.durationMs && opts.durationMs > 0 && currentShape !== 'moon') {
    orbShapeRevertTimer = setTimeout(() => {
      if (!orbMediaOpen) currentShape = 'sphere';
    }, opts.durationMs + 60);
  }
  if (orbWin && !orbWin.isDestroyed()) {
    orbWin.webContents.send('orb:state', { shape: currentShape, ...opts });
  }
  if (hudWin && !hudWin.isDestroyed()) {
    hudWin.webContents.send('hud:orb-shape', { shape: currentShape });
  }
}

function sendHudStatus(text) {
  if (hudWin && !hudWin.isDestroyed()) {
    hudWin.webContents.send('hud:status', { text });
  }
}

function computeRightMiddleDockPos() {
  const pt = screen.getCursorScreenPoint();
  const disp = screen.getDisplayNearestPoint(pt) || screen.getPrimaryDisplay();
  const wa = disp.workArea;
  return {
    x: wa.x + wa.width - 110,
    y: Math.round(wa.y + wa.height * 0.43),
  };
}

function computeSafeEdgeDockPos() {
  const pt = screen.getCursorScreenPoint();
  const disp = screen.getDisplayNearestPoint(pt) || screen.getPrimaryDisplay();
  const wa = disp.workArea;
  // Dock quietly at the right screen edge away from the user's cursor vertical half (never blocks center workspace!)
  const cursorInLowerHalf = pt.y > wa.y + wa.height * 0.52;
  return {
    x: wa.x + wa.width - 102,
    y: cursorInLowerHalf ? wa.y + 136 : wa.y + wa.height - 136,
  };
}

function isPointInsideWin(win, pt, pad = 6) {
  if (!win || win.isDestroyed() || !win.isVisible()) return false;
  try {
    const b = win.getBounds();
    return pt.x >= b.x - pad && pt.x <= b.x + b.width + pad && pt.y >= b.y - pad && pt.y <= b.y + b.height + pad;
  } catch (_) {
    return false;
  }
}

function stopToastClickAwayWatcher() {
  if (toastClickWatcher) {
    clearInterval(toastClickWatcher);
    toastClickWatcher = null;
  }
  prevMouseMask = 0;
}

function startToastClickAwayWatcher() {
  stopToastClickAwayWatcher();
  if (process.platform !== 'win32' || !winDaemon) return;
  toastShownAt = Date.now();
  prevMouseMask = 0;
  let busyPoll = false;
  toastClickWatcher = setInterval(async () => {
    if (!isToastVisible || !toastWin || toastWin.isDestroyed()) {
      stopToastClickAwayWatcher();
      return;
    }
    if (busyPoll || Date.now() - toastShownAt < 380) return;
    busyPoll = true;
    try {
      const mask = await winDaemon.getMouseButtons();
      if (mask !== 0 && prevMouseMask === 0) {
        const pt = screen.getCursorScreenPoint();
        const hitToast = isPointInsideWin(toastWin, pt, 4);
        const hitOrb = isPointInsideWin(orbWin, pt, 4);
        const hitHud = isHudOpen && isPointInsideWin(hudWin, pt, 4);
        if (!hitToast && !hitOrb && !hitHud) {
          hideWhisperToast(false);
        }
      }
      prevMouseMask = mask;
    } catch (_) {
    } finally {
      busyPoll = false;
    }
  }, 70);
}

function computeSpeechBubblePos(w, h, refCenter = orbPos) {
  const disp = screen.getDisplayNearestPoint({ x: Math.round(refCenter.x), y: Math.round(refCenter.y) }) || screen.getPrimaryDisplay();
  const wa = disp.workArea;
  const gap = orbMediaOpen ? 168 : 34;
  const spaceLeft = refCenter.x - wa.x;
  let tailSide = 'right';
  let x;
  if (spaceLeft >= w + gap + 10) {
    x = Math.round(refCenter.x - w - gap);
    tailSide = 'right';
  } else {
    x = Math.round(refCenter.x + gap);
    tailSide = 'left';
  }
  x = clamp(x, wa.x + 12, wa.x + wa.width - w - 12);
  const y = clamp(Math.round(refCenter.y - h / 2), wa.y + 16, wa.y + wa.height - h - 16);
  return { x, y, tailSide };
}

function showWhisperToast({
  text,
  state = 'coffee',
  badge = 'PATEEEZ',
  url = '',
  urlLabel = '',
  proactiveFlag = false,
  compact = false,
  isGameReview = false,
  isAnswer = false,
  isInstantTranslate = false,
  ttsLang = '',
  streaming = false,
  speakNow = false,
  allowOverBar = false,
  parkRightMiddle = false,
  dockSideEdge = false,
  durationMs = 11000,
  approachCursor = false,
}) {
  if (!toastWin || toastWin.isDestroyed()) return;
  if (isInGame && !isGameReview && !isAnswer) return;
  if (isHudOpen && !allowOverBar && !['bar', 'bar_ctx'].includes(currentHudMode)) return;
  clearTimeout(toastHideTimer);
  clearTimeout(toastRevealTimer);
  clearTimeout(returnCornerTimer);

  const intervalSec = proactive?.profile?.talkIntervalSec || 300;
  const effDuration =
    isAnswer || isGameReview || streaming
      ? durationMs
      : intervalSec <= 15
      ? Math.max(3600, Math.min(durationMs, intervalSec * 820))
      : durationMs;

  let anchorRef = { x: orbPos.x, y: orbPos.y };
  if (dockSideEdge && !isDragging) {
    anchorRef = computeSafeEdgeDockPos();
    orbTarget.x = anchorRef.x;
    orbTarget.y = anchorRef.y;
    isThrown = false;
    fastFlyUntil = Date.now() + 1400;
  } else if (parkRightMiddle && !isDragging) {
    anchorRef = computeRightMiddleDockPos();
    orbTarget.x = anchorRef.x;
    orbTarget.y = anchorRef.y;
    isThrown = false;
    fastFlyUntil = Date.now() + 1800;
  } else if (approachCursor && !isDragging) {
    anchorRef = computeNearCursorOrbPos();
    orbTarget.x = anchorRef.x;
    orbTarget.y = anchorRef.y;
    isThrown = false;
    fastFlyUntil = Date.now() + 1800;
  }

  speechHoldUntil = Date.now() + Math.max(effDuration || 60000, 4500) + 1200;
  isToastVisible = true;

  const pos = computeSpeechBubblePos(TOAST_W, TOAST_H, anchorRef);
  toastWin.setPosition(pos.x, pos.y, false);
  const sendPayload = (isLight) => {
    if (!toastWin || toastWin.isDestroyed()) return;
    toastWin.webContents.send('toast:show', {
      text,
      state,
      badge,
      url,
      urlLabel,
      tailSide: pos.tailSide,
      proactive: proactiveFlag,
      compact,
      isGameReview,
      isAnswer,
      isInstantTranslate,
      ttsLang,
      lang: getCurrentLang(),
      streaming,
      speakNow,
      light: isLight,
    });
  };
  sendPayload(false);
  if (winDaemon) {
    captureDipBackdrop({ x: pos.x, y: pos.y, width: TOAST_W, height: TOAST_H }, 220).then((res) => {
      if (toastWin && !toastWin.isDestroyed()) {
        toastWin.webContents.send('toast:surface', { light: res.luma >= 145, backdrop: res.dataUrl });
      }
    }).catch(() => {});
  }

  const revealDelay =
    (dockSideEdge || parkRightMiddle || approachCursor) && Math.hypot(anchorRef.x - orbPos.x, anchorRef.y - orbPos.y) > 90 ? 170 : 0;
  toastRevealTimer = setTimeout(() => {
    if (!toastWin || toastWin.isDestroyed()) return;
    if (isHudOpen && !allowOverBar && !['bar', 'bar_ctx'].includes(currentHudMode)) return;
    toastWin.showInactive();
    startToastClickAwayWatcher();
    reassertTopmostWindows();
  }, revealDelay);

  if (effDuration > 0 && !streaming) {
    toastHideTimer = setTimeout(
      () => hideWhisperToast(intervalSec > 20 && !parkRightMiddle && !dockSideEdge),
      effDuration + revealDelay
    );
  }
}

function hideWhisperToast(glideBackToCorner = false) {
  clearTimeout(toastHideTimer);
  clearTimeout(toastRevealTimer);
  stopToastClickAwayWatcher();
  isToastVisible = false;
  speechHoldUntil = 0;
  if (toastWin && !toastWin.isDestroyed()) toastWin.hide();
  if (glideBackToCorner && (roamMode === 'smart' || roamMode === 'dock') && !isHudOpen && !isDragging) {
    clearTimeout(returnCornerTimer);
    returnCornerTimer = setTimeout(() => {
      if (!isToastVisible && !isHudOpen && !isDragging) {
        pickNextRoamTarget(screen.getCursorScreenPoint());
        nextRoamAt = Date.now() + 26000;
      }
    }, 1400);
  }
}

function computeBottomCenterHudBounds(mode = 'bar') {
  const pt = screen.getCursorScreenPoint();
  const disp = screen.getDisplayNearestPoint(pt) || screen.getPrimaryDisplay();
  const wa = disp.workArea;
  const hMap = {
    bar: HUD_H_BAR,
    bar_ctx: HUD_H_BAR_CTX,
    model: HUD_H_MODEL,
    model_ctx: HUD_H_MODEL_CTX,
    expand: HUD_H_EXPAND,
  };
  const h = hMap[mode] || HUD_H_BAR;
  const targetW = mode === 'expand' ? HUD_W_EXPAND : HUD_W_BAR;
  const w = Math.min(targetW, wa.width - 32);
  const x = Math.round(wa.x + (wa.width - w) / 2);
  const bottomMargin = 20;
  const y = clamp(Math.round(wa.y + wa.height - h - bottomMargin), wa.y + 16, wa.y + wa.height - h - 8);
  return { x, y, width: w, height: h };
}

function applyHudBounds(mode = currentHudMode) {
  currentHudMode = mode || 'bar';
  if (!hudWin || hudWin.isDestroyed()) return;
  lastHudResizeAt = Date.now();
  const b = computeBottomCenterHudBounds(currentHudMode);
  hudWin.setBounds(b, false);
}

function captureDipBackdrop(dipRect, maxW = 240) {
  if (!winDaemon) return Promise.resolve({ luma: 30, dataUrl: '' });
  try {
    const clean = {
      x: Math.round(dipRect.x || 0),
      y: Math.round(dipRect.y || 0),
      width: Math.max(16, Math.round(dipRect.width || 64)),
      height: Math.max(16, Math.round(dipRect.height || 64)),
    };
    const phys = typeof screen.dipToScreenRect === 'function' ? screen.dipToScreenRect(null, clean) : clean;
    return winDaemon.captureBackdrop(phys.x, phys.y, phys.width, phys.height, maxW);
  } catch (_) {
    return Promise.resolve({ luma: 30, dataUrl: '' });
  }
}

function sampleDipLuma(dipRect) {
  if (!winDaemon) return Promise.resolve(30);
  try {
    const clean = {
      x: Math.round(dipRect.x || 0),
      y: Math.round(dipRect.y || 0),
      width: Math.max(16, Math.round(dipRect.width || 48)),
      height: Math.max(16, Math.round(dipRect.height || 48)),
    };
    const phys = typeof screen.dipToScreenRect === 'function' ? screen.dipToScreenRect(null, clean) : clean;
    return winDaemon.sampleRectLuma(phys.x, phys.y, phys.width, phys.height);
  } catch (_) {
    return Promise.resolve(30);
  }
}

function setOrbEdgeDocked(nextDocked) {
  const val = Boolean(nextDocked);
  if (isOrbEdgeDocked === val) return;
  isOrbEdgeDocked = val;
  if (orbWin && !orbWin.isDestroyed()) {
    orbWin.webContents.send('orb:dock', { docked: val, side: 'right' });
  }
}

function openHud(opts = {}) {
  if (!hudWin || hudWin.isDestroyed()) return;
  hideWhisperToast(false);
  setOrbEdgeDocked(false);
  lastOrbInteractAt = Date.now();
  isHudOpen = true;
  isSleeping = false;
  if (isZenActive && !manualZenOverride && orbWin && !orbWin.isDestroyed()) {
    orbWin.webContents.send('orb:zen', { zen: false });
  }
  const prof = proactive ? proactive.loadProfile() : {};
  const initMode = !prof.onboardingDone ? 'expand' : opts.keepPane ? currentHudMode : 'bar';
  const expandB = computeBottomCenterHudBounds('expand');
  const revealHud = (isLight, backdropUrl = '') => {
    if (!hudWin || hudWin.isDestroyed() || !isHudOpen) return;
    applyHudBounds(initMode);
    hudWin.setAlwaysOnTop(true, 'screen-saver');
    hudWin.webContents.send('hud:opened', {
      config: loadConfig(),
      profile: prof,
      shape: currentShape,
      mode: initMode,
      keepPane: Boolean(opts.keepPane),
      version: app.getVersion(),
      light: isLight,
      backdrop: backdropUrl,
      backdropW: expandB.width,
      backdropH: expandB.height,
    });
    hudWin.show();
    hudWin.moveTop();
    hudWin.focus();
    reassertTopmostWindows();
  };
  // Capture full expand-size desktop slice BEFORE showing (capped at 180ms so HUD always opens instantaneously!)
  if (winDaemon && !hudWin.isVisible()) {
    Promise.race([
      captureDipBackdrop(expandB, 240),
      new Promise((resolve) => setTimeout(() => resolve({ luma: 30, dataUrl: '' }), 180)),
    ])
      .then((res) => revealHud(res.luma >= 145, res.dataUrl))
      .catch(() => revealHud(false, ''));
  } else {
    revealHud(false, '');
  }
}

function closeHud() {
  if (!hudWin || hudWin.isDestroyed()) return;
  isHudOpen = false;
  hudWin.hide();
}

function toggleHud() {
  if (isHudOpen) closeHud();
  else openHud();
}

// --- Create the 3 Core Windows ---
function createWindows() {
  computeVirtualBounds();
  const cfg = loadConfig();
  roamMode = cfg.roamMode || 'smart';
  edgeDockEnabled = cfg.edgeDockEnabled !== false;

  const curPt = screen.getCursorScreenPoint();
  const activeDisp = screen.getDisplayNearestPoint(curPt) || screen.getPrimaryDisplay();
  orbPos.x = activeDisp.workArea.x + activeDisp.workArea.width - 115;
  orbPos.y = activeDisp.workArea.y + activeDisp.workArea.height - 110;
  orbTarget.x = orbPos.x;
  orbTarget.y = orbPos.y;

  const baseWindowOpts = {
    title: '',
    transparent: true,
    frame: false,
    thickFrame: false,
    roundedCorners: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  };

  orbWin = new BrowserWindow({
    ...baseWindowOpts,
    x: Math.round(orbPos.x - ORB_W / 2),
    y: Math.round(orbPos.y - ORB_H / 2),
    width: ORB_W,
    height: ORB_H,
    focusable: false,
  });
  orbWin.setTitle('');
  orbWin.setAlwaysOnTop(true, 'screen-saver');
  orbWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  orbWin.loadFile(path.join(__dirname, 'orb.html'));
  orbWin.webContents.on('did-finish-load', () => {
    hardenWindowsNative([orbWin, toastWin, hudWin]);
    orbWin.webContents.send('orb:config', { ...cfg, lang: getCurrentLang() });
    if (life) life.onStartup();
    else sendOrbState('smile', { durationMs: 2800, burst: true });
    reassertTopmostWindows();
  });

  toastWin = new BrowserWindow({
    ...baseWindowOpts,
    x: Math.round(orbPos.x - TOAST_W),
    y: Math.round(orbPos.y - TOAST_H - 80),
    width: TOAST_W,
    height: TOAST_H,
    focusable: false,
    show: false,
  });
  toastWin.setTitle('');
  toastWin.setAlwaysOnTop(true, 'screen-saver');
  toastWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  toastWin.loadFile(path.join(__dirname, 'toast.html'));
  toastWin.webContents.on('did-finish-load', () => {
    toastWin.webContents.send('toast:config', { ...cfg, lang: getCurrentLang() });
  });

  const initHudBounds = computeBottomCenterHudBounds('bar');
  hudWin = new BrowserWindow({
    ...baseWindowOpts,
    x: initHudBounds.x,
    y: initHudBounds.y,
    width: initHudBounds.width,
    height: initHudBounds.height,
    focusable: true,
    show: false,
  });
  hudWin.setTitle('');
  hudWin.setAlwaysOnTop(true, 'screen-saver');
  hudWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  hudWin.loadFile(path.join(__dirname, 'hud.html'));
  hudWin.on('blur', () => {
    if (!isHudOpen || isPinnedForLogin || isBusyThinking) return;
    if (Date.now() - lastHudResizeAt < 650) return;
    if (currentHudMode !== 'bar') return;
    setTimeout(() => {
      if (
        hudWin &&
        !hudWin.isDestroyed() &&
        !hudWin.isFocused() &&
        !isPinnedForLogin &&
        !isBusyThinking &&
        currentHudMode === 'bar' &&
        Date.now() - lastHudResizeAt >= 650
      ) {
        closeHud();
      }
    }, 220);
  });

  hardenWindowsNative([orbWin, toastWin, hudWin]);

  loopTimer = setInterval(() => {
    if (!orbWin || orbWin.isDestroyed()) return;
    if (!Number.isFinite(orbPos.x) || !Number.isFinite(orbPos.y) || !Number.isFinite(orbTarget.x) || !Number.isFinite(orbTarget.y)) {
      recoverOrbPosSafe();
    }
    if (!Number.isFinite(orbVel.x) || !Number.isFinite(orbVel.y)) {
      orbVel.x = 0;
      orbVel.y = 0;
      isThrown = false;
    }
    const now = Date.now();
    const pt = screen.getCursorScreenPoint();
    const cursorSpeed = Math.hypot(pt.x - lastCursor.x, pt.y - lastCursor.y);
    const distToOrb = Math.hypot(pt.x - orbPos.x, pt.y - orbPos.y);
    if (cursorSpeed > 2 && proactive) proactive.noteUserActivity();
    lastCursor = { x: pt.x, y: pt.y };

    if (now < tugLockUntil) {
      orbPos.x = pt.x + 12;
      orbPos.y = pt.y + 18;
      orbTarget.x = orbPos.x;
      orbTarget.y = orbPos.y;
      setOrbPosition(orbPos.x, orbPos.y);
      orbWin.webContents.send('orb:cursor', { dx: 0, dy: 0, vx: 0, vy: 0 });
      lastSentCursor = { dx: 0, dy: 0 };
      return;
    }

    if (isThrown && !isDragging) {
      const disp = screen.getDisplayNearestPoint({ x: Math.round(orbPos.x), y: Math.round(orbPos.y) }) || screen.getPrimaryDisplay();
      const wa = disp.workArea;
      const pad = orbMediaOpen ? ORB_MEDIA_W / 2 - 12 : 76;
      orbPos.x += orbVel.x;
      orbPos.y += orbVel.y;
      let bounced = false;
      if (orbPos.x < wa.x + pad) { orbPos.x = wa.x + pad; orbVel.x = Math.abs(orbVel.x) * 0.78; bounced = true; }
      else if (orbPos.x > wa.x + wa.width - pad) { orbPos.x = wa.x + wa.width - pad; orbVel.x = -Math.abs(orbVel.x) * 0.78; bounced = true; }
      if (orbPos.y < wa.y + pad) { orbPos.y = wa.y + pad; orbVel.y = Math.abs(orbVel.y) * 0.78; bounced = true; }
      else if (orbPos.y > wa.y + wa.height - pad) { orbPos.y = wa.y + wa.height - pad; orbVel.y = -Math.abs(orbVel.y) * 0.78; bounced = true; }
      if (bounced) {
        sendOrbSfx('bounce');
        const impactSpeed = Math.hypot(orbVel.x, orbVel.y);
        if (life) life.onWallBounce(impactSpeed);
        else sendOrbState(currentShape, { burst: true, durationMs: 1800 });
      }
      orbVel.x *= 0.935;
      orbVel.y *= 0.935;
      orbTarget.x = orbPos.x;
      orbTarget.y = orbPos.y;
      setOrbPosition(orbPos.x, orbPos.y);
      if (Math.hypot(orbVel.x, orbVel.y) < 0.55) {
        orbVel.x = 0;
        orbVel.y = 0;
        isThrown = false;
        nextRoamAt = now + 30000;
      }
      const cdx = pt.x - orbPos.x;
      const cdy = pt.y - orbPos.y;
      orbWin.webContents.send('orb:cursor', { dx: cdx, dy: cdy, vx: orbVel.x, vy: orbVel.y });
      lastSentCursor = { dx: cdx, dy: cdy };
      return;
    }

    const holdingForSpeech = isToastVisible || orbMediaOpen || now < speechHoldUntil;

    // Edge-Dock Ambient Crescent: gently tuck to right screen edge while focused on CAD/Code, bloom on approach!
    if (distToOrb < 130 || isDragging || isHudOpen || holdingForSpeech || orbMediaOpen || isBusyThinking) {
      lastOrbInteractAt = now;
      if (isOrbEdgeDocked) {
        setOrbEdgeDocked(false);
        const disp = screen.getDisplayNearestPoint({ x: Math.round(orbPos.x), y: Math.round(orbPos.y) }) || screen.getPrimaryDisplay();
        const wa = disp.workArea;
        orbTarget.x = Math.min(orbPos.x, wa.x + wa.width - 96);
        fastFlyUntil = now + 900;
      }
    } else if (
      edgeDockEnabled &&
      (roamMode === 'smart' || roamMode === 'dock') &&
      !isOrbEdgeDocked &&
      !isInGame &&
      !isZenActive &&
      !isSleeping &&
      currentShape === 'sphere' &&
      now - lastOrbInteractAt > 45000
    ) {
      const disp = screen.getDisplayNearestPoint({ x: Math.round(orbPos.x), y: Math.round(orbPos.y) }) || screen.getPrimaryDisplay();
      const wa = disp.workArea;
      orbTarget.x = wa.x + wa.width - 14;
      orbTarget.y = clamp(orbPos.y, wa.y + 120, wa.y + wa.height - 130);
      setOrbEdgeDocked(true);
    }

    // Periodic lightweight Orb Surface Luma Probe (auto-switches Dark Nebula <-> White-BG Sapphire Crystal!)
    if (
      winDaemon &&
      !isInGame &&
      !isDragging &&
      !orbMediaOpen &&
      orbWin.isVisible() &&
      (now - lastOrbLumaProbeAt > 2600 || (now - lastOrbLumaProbeAt > 900 && Math.hypot(orbPos.x - lastOrbLumaPos.x, orbPos.y - lastOrbLumaPos.y) > 48))
    ) {
      lastOrbLumaProbeAt = now;
      lastOrbLumaPos = { x: orbPos.x, y: orbPos.y };
      const probeX = orbPos.x > 160 ? orbPos.x - 135 : orbPos.x + 105;
      const probeY = Math.max(8, orbPos.y - 24);
      sampleDipLuma({ x: probeX, y: probeY, width: 32, height: 48 }).then((luma) => {
        const isLight = luma >= 152;
        if (isLight !== lastOrbLightSurface && orbWin && !orbWin.isDestroyed()) {
          lastOrbLightSurface = isLight;
          orbWin.webContents.send('orb:surface', { light: isLight, luma });
        }
      }).catch(() => {});
    }

    // Curious living glance when mouse glides gently near the resting orb!
    if (
      life &&
      !isDragging &&
      !isHudOpen &&
      !holdingForSpeech &&
      !isSleeping &&
      !isInGame &&
      !isZenActive &&
      distToOrb >= 110 &&
      distToOrb <= 285 &&
      cursorSpeed >= 2.5 &&
      cursorSpeed <= 28
    ) {
      life.onCursorApproach(now);
    }

    const dodgeDist = currentShape === 'peek_cursor' ? 68 : 105;
    if (
      (roamMode === 'smart' || roamMode === 'roam') &&
      !isDragging &&
      !isHudOpen &&
      !holdingForSpeech &&
      distToOrb < dodgeDist &&
      cursorSpeed > 34 &&
      now - lastDodgeAt > 3000
    ) {
      lastDodgeAt = now;
      pickNextRoamTarget(pt);
      nextRoamAt = now + 28000;
    } else if (
      (roamMode === 'smart' || roamMode === 'roam') &&
      !isDragging &&
      !isHudOpen &&
      !holdingForSpeech &&
      !isSleeping &&
      !isOrbEdgeDocked &&
      now > nextRoamAt
    ) {
      pickNextRoamTarget(pt);
      nextRoamAt = now + 28000 + Math.random() * 14000;
    }

    if (!isDragging) {
      const dx = orbTarget.x - orbPos.x;
      const dy = orbTarget.y - orbPos.y;
      if (Math.abs(dx) > 0.6 || Math.abs(dy) > 0.6 || Math.abs(orbVel.x) > 0.2 || Math.abs(orbVel.y) > 0.2) {
        const spring = now < fastFlyUntil ? 0.145 : 0.045;
        const damp = now < fastFlyUntil ? 0.72 : 0.80;
        orbVel.x = (orbVel.x + dx * spring) * damp;
        orbVel.y = (orbVel.y + dy * spring) * damp;
        orbPos.x += orbVel.x;
        orbPos.y += orbVel.y;
        setOrbPosition(orbPos.x, orbPos.y);
      } else {
        orbVel.x = 0;
        orbVel.y = 0;
      }
    }

    // Bug #2 Fixed: Only send orb:cursor IPC when cursor/orb moved OR speed changed (so orb detects stop cleanly)
    const cdx = pt.x - orbPos.x;
    const cdy = pt.y - orbPos.y;
    const prevSpd = Number(lastSentCursor.speed) || 0;
    if (
      !Number.isFinite(lastSentCursor.dx) ||
      Math.abs(cdx - lastSentCursor.dx) > 0.5 ||
      Math.abs(cdy - lastSentCursor.dy) > 0.5 ||
      Math.abs(orbVel.x) > 0.08 ||
      Math.abs(orbVel.y) > 0.08 ||
      (prevSpd > 0.5 && cursorSpeed <= 0.5)
    ) {
      lastSentCursor = { dx: cdx, dy: cdy, speed: cursorSpeed };
      orbWin.webContents.send('orb:cursor', {
        dx: cdx,
        dy: cdy,
        vx: orbVel.x,
        vy: orbVel.y,
        speed: cursorSpeed,
      });
    }
  }, 33);
}

// --- Configurable Global Hotkey Registration ---
function registerAllHotkeys(cfg = loadConfig()) {
  globalShortcut.unregisterAll();
  const hks = { ...DEFAULT_HOTKEYS, ...(cfg.hotkeys || {}) };
  const activeShortcuts = [];
  const registerSafe = (accel, fn) => {
    const clean = String(accel || '').trim();
    if (!clean) return false;
    try {
      if (globalShortcut.register(clean, fn)) {
        activeShortcuts.push(clean);
        return true;
      }
    } catch (_) {}
    return false;
  };

  registerSafe(hks.summon, toggleSummon);
  for (const fallback of ['Super+Y', 'CommandOrControl+Shift+Space']) {
    if (fallback.toLowerCase() !== String(hks.summon).toLowerCase()) {
      registerSafe(fallback, toggleSummon);
    }
  }
  registerSafe(hks.snip, () => startRegionSnip());
  registerSafe(hks.selection, () => triggerMagicSelection());
  registerSafe(hks.voice, () => triggerVoiceHotkey());

  try {
    writeJsonSafe(path.join(USER_DATA, 'hotkeys.json'), {
      configured: hks,
      active: activeShortcuts,
      updated: new Date().toISOString(),
    });
  } catch (_) {}
  refreshTrayIdentity();
  return activeShortcuts;
}

function refreshTrayIdentity() {
  if (!tray) return;
  const prof = proactive ? proactive.loadProfile() : {};
  const id = getIdentity(prof);
  const isEn = id.lang === 'en';
  const hks = loadConfig().hotkeys || DEFAULT_HOTKEYS;

  tray.setToolTip(
    isEn
      ? `${id.botName} V1 — Living Star AI Desktop Companion`
      : `${id.botName} V1 — Trợ lý Chòm Sao AI Hệ Điều Hành`
  );
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: isEn ? `Summon ${id.botName} (${hks.summon})` : `Gọi nhanh ${id.botName} (${hks.summon})`, click: () => toggleSummon() },
      { label: isEn ? `Snip Screen Region (${hks.snip})` : `Khoanh vùng màn hình (${hks.snip})`, click: () => startRegionSnip() },
      { label: isEn ? `0.3s Instant Translate (${hks.selection})` : `Dịch nhanh chữ bôi đen 0.3s (${hks.selection})`, click: () => triggerMagicSelection() },
      { label: isEn ? `Hands-Free Voice (${hks.voice})` : `Nói chuyện rảnh tay (${hks.voice})`, click: () => triggerVoiceHotkey() },
      { type: 'separator' },
      {
        label: isEn ? 'Start 25m Focus Pomodoro' : 'Bật Pomodoro 25 phút',
        click: () => {
          if (timerManager) timerManager.start(25 * 60, isEn ? 'Focus Pomodoro' : 'Pomodoro Tập Trung');
          if (life) life.playSequence([{ shape: 'spark', ms: 3200, burst: true }], { priority: 4, tag: 'pomo_start' });
          showWhisperToast({
            text: isEn ? '🍅 25-minute Pomodoro star ring started!' : '🍅 Đã bật vòng sao Pomodoro 25 phút!',
            state: 'spark',
            badge: id.botUpper,
            durationMs: 4200,
          });
        },
      },
      {
        label: isEn ? 'Open Memory Folder (Memory/)' : 'Mở thư mục Ký ức (Memory/)',
        click: () => { if (MEMORY_VAULT_DIR) shell.openPath(MEMORY_VAULT_DIR).catch(() => {}); },
      },
      {
        label: isEn ? 'Open Community Skills (Skills/)' : 'Mở thư mục Kỹ năng (Skills/)',
        click: () => { if (SKILLS_VAULT_DIR) shell.openPath(SKILLS_VAULT_DIR).catch(() => {}); },
      },
      {
        label: isEn ? 'Google Gemini Window' : 'Đăng nhập / Xem cửa sổ Gemini',
        click: async () => {
          if (geminiBrowser) await geminiBrowser.launch({ visible: true }).catch(() => {});
        },
      },
      { type: 'separator' },
      {
        label: isEn ? 'Mute Proactive 1 Hour' : 'Tập trung 1 giờ (Im lặng)',
        click: () => {
          if (proactive) proactive.snooze(60);
          showWhisperToast({
            text: isEn ? 'Muted proactive check-ins for 1 hour.' : 'Đã bật chế độ im lặng 1 giờ.',
            state: 'sphere',
            badge: id.botUpper,
            durationMs: 3200,
          });
        },
      },
      { label: '⭐ GitHub (despateee/pateeez)', click: () => shell.openExternal(GITHUB_URL).catch(() => {}) },
      { type: 'separator' },
      { label: isEn ? `Quit ${id.botName}` : `Tắt ${id.botName}`, click: () => app.quit() },
    ])
  );
}

function createTray() {
  let icon = null;
  if (fs.existsSync(ICON_PATH)) {
    icon = nativeImage.createFromPath(ICON_PATH).resize({ width: 16, height: 16 });
  } else {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="12" fill="#09101f"/><path d="M16 4L18 14L28 16L18 18L16 28L14 18L4 16L14 14Z" fill="#e0f2fe"/></svg>`;
    icon = nativeImage.createFromDataURL('data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')).resize({ width: 16, height: 16 });
  }
  tray = new Tray(icon);
  tray.on('click', () => summonToCursor());
  refreshTrayIdentity();
}

function summonToCursor() {
  const near = computeNearCursorOrbPos();
  isSleeping = false;
  isThrown = false;
  orbTarget.x = near.x;
  orbTarget.y = near.y;
  fastFlyUntil = Date.now() + 1400;
  if (life) life.playSequence([{ shape: 'wink', ms: 2200, burst: true }], { priority: 4, tag: 'summon' });
  else sendOrbState('wink', { durationMs: 2200, burst: true });
  sendOrbSfx('summon');
  openHud();
}

function toggleSummon() {
  if (isHudOpen) closeHud();
  else summonToCursor();
}

// =========================================================================
// IPC HANDLERS (V2.1 OPEN-SOURCE FLAGSHIP SUITE)
// =========================================================================
ipcMain.on('orb:click', () => toggleHud());

ipcMain.on('orb:drag', (_e, data) => {
  if (!data || typeof data !== 'object') return;
  isDragging = Boolean(data.dragging);
  if (isDragging) {
    isThrown = false;
    if (Number.isFinite(data.screenX) && Number.isFinite(data.screenY)) {
      const pad = orbMediaOpen ? ORB_MEDIA_W / 2 : 90;
      orbPos.x = clamp(data.screenX, virtualBounds.x + pad, virtualBounds.x + virtualBounds.width - pad);
      orbPos.y = clamp(data.screenY, virtualBounds.y + pad, virtualBounds.y + virtualBounds.height - pad);
      orbTarget.x = orbPos.x;
      orbTarget.y = orbPos.y;
      setOrbPosition(orbPos.x, orbPos.y);
    }
  } else {
    const rawVx = Number(data.vx);
    const rawVy = Number(data.vy);
    const vx = Number.isFinite(rawVx) ? clamp(rawVx, -38, 38) : 0;
    const vy = Number.isFinite(rawVy) ? clamp(rawVy, -38, 38) : 0;
    const speed = Math.hypot(vx, vy);
    if (speed > 3.2) {
      isThrown = true;
      orbVel.x = vx;
      orbVel.y = vy;
      if (life) life.onThrowLaunched(speed);
    } else {
      nextRoamAt = Date.now() + 26000;
    }
  }
});

ipcMain.handle('orb:files-dropped', async (_e, payload) => {
  const isEn = getCurrentLang() === 'en';
  const paths = Array.isArray(payload?.paths) ? payload.paths.filter((p) => p && fs.existsSync(p)) : [];
  const blobs = Array.isArray(payload?.blobs) ? payload.blobs : [];
  const droppedText = String(payload?.text || '').trim();

  for (const b of blobs) {
    const m = String(b.dataUrl || '').match(/^data:([a-z0-9/+.-]+);base64,(.+)$/i);
    if (!m) continue;
    const ext = (b.name && path.extname(b.name).replace('.', '')) || (m[1].includes('png') ? 'png' : 'jpg');
    const fp = path.join(SCREEN_TMP_DIR, `drop_${Date.now()}_${Math.floor(Math.random() * 999)}.${ext}`);
    fs.writeFileSync(fp, Buffer.from(m[2], 'base64'));
    paths.push(fp);
  }
  cleanupTmpMedia(14);

  if (!paths.length && !droppedText) return { ok: false };
  if (life) life.onFileDropped();

  openHud();
  setTimeout(() => {
    if (!hudWin || hudWin.isDestroyed()) return;
    if (paths.length) {
      const first = paths[0];
      const name = path.basename(first);
      const isImg = /\.(png|jpe?g|webp|gif|bmp)$/i.test(name);
      let thumbDataUrl = '';
      if (isImg) {
        try {
          const ext = path.extname(first).toLowerCase().replace('.', '') || 'png';
          const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : `image/${ext}`;
          thumbDataUrl = `data:${mime};base64,${fs.readFileSync(first).toString('base64')}`;
        } catch (_) {}
      }
      hudWin.webContents.send('hud:stage-context', {
        kind: 'file',
        files: paths,
        isImage: isImg,
        thumbDataUrl,
        label: paths.length > 1 ? `📎 ${name} (+${paths.length - 1})` : `📎 ${name}`,
      });
    } else if (droppedText) {
      lastSelectedText = droppedText;
      hudWin.webContents.send('hud:stage-context', {
        kind: 'selection',
        selectionText: droppedText,
        label: isEn ? `✨ Dropped Text (${droppedText.length} chars)` : `✨ Văn bản thả (${droppedText.length} ký tự)`,
      });
    }
  }, 65);
  return { ok: true };
});

ipcMain.handle('hud:start-snip', () => startRegionSnip());

ipcMain.on('snip:cancel', () => {
  if (snipWin && !snipWin.isDestroyed()) snipWin.hide();
  if (wasHudOpenBeforeSnip) openHud({ keepPane: true });
});

ipcMain.on('snip:done', (_e, data) => {
  const isEn = getCurrentLang() === 'en';
  const dispBounds = (snipWin && snipWin.snipDisplayBounds) || screen.getPrimaryDisplay().bounds;
  if (snipWin && !snipWin.isDestroyed()) snipWin.hide();
  const m = String(data?.dataUrl || '').match(/^data:image\/png;base64,(.+)$/i);
  if (!m) {
    if (wasHudOpenBeforeSnip) openHud({ keepPane: true });
    return;
  }
  const fp = path.join(SCREEN_TMP_DIR, `snip_${Date.now()}.png`);
  fs.writeFileSync(fp, Buffer.from(m[1], 'base64'));
  cleanupTmpMedia(14);

  const rect = data.rect || { x: 200, y: 200, w: 200, h: 200 };
  const targetDisp = screen.getDisplayNearestPoint({ x: dispBounds.x + rect.x, y: dispBounds.y + rect.y }) || screen.getPrimaryDisplay();
  const wa = targetDisp.workArea;
  const wantX = dispBounds.x + rect.x + rect.w + 95;
  const fallbackX = dispBounds.x + rect.x - 95;
  orbTarget.x = wantX <= wa.x + wa.width - 95 ? wantX : clamp(fallbackX, wa.x + 95, wa.x + wa.width - 95);
  orbTarget.y = clamp(dispBounds.y + rect.y + Math.round(rect.h / 2), wa.y + 100, wa.y + wa.height - 100);
  isThrown = false;
  fastFlyUntil = Date.now() + 1400;
  sendOrbState('spark', { durationMs: 2800, burst: true });
  sendOrbSfx('drop');

  openHud();
  setTimeout(() => {
    if (hudWin && !hudWin.isDestroyed()) {
      hudWin.webContents.send('hud:stage-context', {
        kind: 'snip',
        files: [fp],
        isImage: true,
        thumbDataUrl: data.dataUrl,
        label: isEn ? `✂️ Snip (${rect.w}×${rect.h})` : `✂️ Vùng chụp (${rect.w}×${rect.h})`,
      });
    }
  }, 65);
});

ipcMain.handle('hud:pick-files', async () => {
  const isEn = getCurrentLang() === 'en';
  isPinnedForLogin = true;
  try {
    const res = await dialog.showOpenDialog({
      title: isEn ? 'Select files for PATEEEZ' : 'Chọn tệp gửi cho PATEEEZ phân tích',
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: isEn ? 'Supported Files' : 'Mọi tệp hỗ trợ', extensions: ['png', 'jpg', 'jpeg', 'webp', 'pdf', 'txt', 'md', 'csv', 'json', 'js', 'ts', 'py', 'html', 'css', 'docx', 'xlsx', 'wav', 'mp3'] },
        { name: isEn ? 'All Files' : 'Tất cả tệp', extensions: ['*'] },
      ],
    });
    if (res.canceled || !res.filePaths.length) return { ok: false, canceled: true };
    const files = res.filePaths.slice(0, 4).map((fp) => {
      const name = path.basename(fp);
      const isImage = /\.(png|jpe?g|webp|gif|bmp)$/i.test(name);
      let thumbDataUrl = '';
      if (isImage) {
        try {
          const ext = path.extname(fp).toLowerCase().replace('.', '') || 'png';
          const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : `image/${ext}`;
          thumbDataUrl = `data:${mime};base64,${fs.readFileSync(fp).toString('base64')}`;
        } catch (_) {}
      }
      return { filePath: fp, name, isImage, thumbDataUrl };
    });
    return { ok: true, files };
  } finally {
    isPinnedForLogin = false;
  }
});

ipcMain.handle('hud:save-temp-media', (_e, payload) => {
  try {
    const ext = String(payload?.ext || 'bin').replace(/[^a-z0-9]/gi, '') || 'bin';
    const prefix = String(payload?.prefix || 'media').replace(/[^a-z0-9_-]/gi, '') || 'media';
    const b64 = String(payload?.base64 || '');
    if (!b64) return { ok: false };
    const filePath = path.join(SCREEN_TMP_DIR, `${prefix}_${Date.now()}.${ext}`);
    fs.writeFileSync(filePath, Buffer.from(b64, 'base64'));
    cleanupTmpMedia(14);
    return { ok: true, filePath };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.on('hud:voice-level', (_e, level) => {
  const lvl = clamp(Number(level) || 0, 0, 1);
  if (orbWin && !orbWin.isDestroyed()) {
    orbWin.webContents.send('orb:audio', { level: lvl });
  }
});

ipcMain.on('voice:speaking', (_e, speaking) => {
  clearInterval(ttsPulseTimer);
  if (speaking) {
    sendOrbState('music', { durationMs: 0 });
    ttsPulseTimer = setInterval(() => {
      if (orbWin && !orbWin.isDestroyed()) {
        orbWin.webContents.send('orb:audio', { level: 0.25 + Math.random() * 0.55 });
      }
    }, 90);
  } else {
    if (orbWin && !orbWin.isDestroyed()) {
      orbWin.webContents.send('orb:audio', { level: 0 });
    }
    if (currentShape === 'music') sendOrbState('smile', { durationMs: 2500 });
  }
});

ipcMain.handle('win:paste-back', async (_e, text) => {
  const clean = String(text || '');
  if (!clean) return { ok: false };
  await writeClipboardTextSafe(clean);
  if (!winDaemon || !winDaemon.lastExternalHwnd) return { ok: false, copiedOnly: true };
  if (isHudOpen) closeHud();
  const ok = await winDaemon.pasteToLastWindow();
  return { ok };
});

ipcMain.on('open:local-path', (_e, localPath) => {
  const p = String(localPath || '').trim();
  if (!p || !fs.existsSync(p)) return;
  try {
    const st = fs.statSync(p);
    if (st.isDirectory()) shell.openPath(p).catch(() => {});
    else shell.showItemInFolder(p);
  } catch (_) {}
});

ipcMain.on('orb:media-close', () => closeOrbMedia());

ipcMain.on('orb:media-open', (_e, filePath) => {
  const p = String(filePath || '').trim();
  if (p && fs.existsSync(p)) shell.openPath(p).catch(() => {});
});

ipcMain.handle('orb:media-save', async (_e, filePath) => {
  const isEn = getCurrentLang() === 'en';
  const src = String(filePath || '').trim();
  if (!src || !fs.existsSync(src)) return { ok: false, error: isEn ? 'Source image not found.' : 'Không tìm thấy file ảnh gốc.' };
  const ext = path.extname(src).replace('.', '') || 'png';
  const defaultName = `PATEEEZ_AI_${Date.now()}.${ext}`;
  const res = await dialog.showSaveDialog({
    title: isEn ? 'Save AI Image' : 'Lưu hình ảnh AI',
    defaultPath: path.join(app.getPath('pictures'), defaultName),
    filters: [{ name: isEn ? 'Images' : 'Hình ảnh', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
  });
  if (res.canceled || !res.filePath) return { ok: false, canceled: true };
  try {
    fs.copyFileSync(src, res.filePath);
    return { ok: true, savedPath: res.filePath };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('hud:show-images-in-orb', (_e, images) => {
  const ok = openOrbMedia(images);
  return { ok };
});

ipcMain.on('orb:petted', () => {
  if (!life || isHudOpen || isInGame || isBusyThinking || orbMediaOpen) return;
  isSleeping = false;
  life.onPetted();
});

ipcMain.on('orb:startled', () => {
  if (!life || isHudOpen || isInGame || isBusyThinking || orbMediaOpen) return;
  isSleeping = false;
  life.onStartled();
});

ipcMain.on('orb:cursor-annoyed', () => {
  if (!life || isInGame || isBusyThinking || orbMediaOpen) return;
  isSleeping = false;
  life.onCursorAnnoyed();
  if (!isHudOpen && !isZenActive && !isToastVisible) {
    const id = getIdentity(proactive ? proactive.loadProfile() : {});
    const isEn = id.lang === 'en';
    const lines = isEn
      ? [
          `Slow down ${id.userCall}, my eyes can't keep up with that mouse!`,
          `Hey ${id.userCall}, stop whipping the cursor so fast — getting dizzy!`,
          `Whoa easy on the mouse ${id.userCall}, slow down a bit!`,
        ]
      : [
          `Ê ${id.userCall}, di chuột từ từ thôi — nhìn theo hoa hết cả mắt rồi!`,
          `Vẩy chuột nhanh thế ${id.userCall}, chóng hết cả mặt ${id.self} bây giờ!`,
          `Nhanh quá mức cho phép rồi nha ${id.userCall}, chậm lại chút cho ${id.self} nhìn kịp!`,
        ];
    const text = lines[Math.floor(Math.random() * lines.length)];
    showWhisperToast({
      text,
      state: 'peek_cursor',
      badge: `${id.botUpper} · ${isEn ? 'TOO FAST!' : 'NHANH QUÁ!'}`,
      proactiveFlag: false,
      compact: true,
      durationMs: 3800,
      approachCursor: false,
    });
  }
});

ipcMain.on('orb:shaken', () => {
  isSleeping = false;
  const res = life ? life.onShaken() : { angry: false, shape: 'dizzy' };
  if (!isHudOpen) {
    const id = getIdentity(proactive ? proactive.loadProfile() : {});
    const isEn = id.lang === 'en';
    const text = res.angry
      ? isEn
        ? `Hey ${id.userCall}, twice in a row?! I'm dodging over here until you calm down!`
        : `Ê ${id.userCall}, lắc liền 2 phát luôn à?! ${id.selfCap} dỗi bay qua góc kia trốn đấy!`
      : proactive
      ? proactive.getShakenLine()
      : isEn
      ? 'Easy there, getting dizzy!'
      : 'Lắc nhẹ tay thôi, chóng mặt rồi đấy!';
    showWhisperToast({
      text,
      state: res.shape || 'dizzy',
      badge: `${id.botUpper} · ${res.angry ? (isEn ? 'GRUMPY' : 'DỖI RỒI') : isEn ? 'DIZZY' : 'CHÓNG MẶT'}`,
      proactiveFlag: false,
      compact: true,
      durationMs: 4800,
      approachCursor: false,
    });
  }
});

ipcMain.on('toast:dismiss', () => {
  hideWhisperToast(true);
  sendOrbState('wink', { durationMs: 1800 });
});

ipcMain.on('toast:snooze', (_e, mins) => {
  if (proactive) proactive.snooze(Number(mins) || 60);
  hideWhisperToast(true);
  if (life) life.setManualShape('sphere', { burst: false, priority: 5 });
  else sendOrbState('sphere', { durationMs: 0 });
});

ipcMain.on('toast:open-hud', () => openHud());
ipcMain.on('toast:open-chat', () => {
  hideWhisperToast(false);
  if (!isHudOpen) openHud();
  applyHudBounds('expand');
  if (hudWin && !hudWin.isDestroyed()) {
    hudWin.webContents.send('hud:switch-tab', { tab: 'chat' });
    hudWin.focus();
  }
});

// Tier 2 of Hybrid Alt+Q: 1-Click "✨ AI Polish" from the 0.3s Instant Translation Bubble!
ipcMain.on('toast:ai-polish', () => {
  const isEn = getCurrentLang() === 'en';
  hideWhisperToast(false);
  openHud();
  if (lastSelectedText) {
    setTimeout(() => {
      if (hudWin && !hudWin.isDestroyed()) {
        hudWin.webContents.send('hud:stage-context', {
          kind: 'selection',
          selectionText: lastSelectedText,
          autoRunPolish: true,
          label: isEn ? `✨ Selection (${lastSelectedText.length} chars)` : `✨ Đoạn bôi đen (${lastSelectedText.length} ký tự)`,
        });
      }
    }, 65);
  }
});

ipcMain.handle('hud:fast-translate', async (_e, payload) => {
  const txt = String(payload?.text || '');
  const target = String(payload?.targetLang || '');
  return await fastTranslateGtx(txt, getCurrentLang(), target);
});

ipcMain.on('hud:close', () => closeHud());
ipcMain.on('hud:set-shape', (_e, shape) => {
  if (life) life.setManualShape(shape, { burst: true });
  else sendOrbState(shape, { durationMs: 0, burst: true });
});
ipcMain.on('hud:snooze', (_e, mins) => {
  if (proactive) proactive.snooze(Number(mins) || 60);
});

ipcMain.on('open:external', (_e, url) => {
  const s = String(url || '').trim();
  if (/^https?:\/\//i.test(s)) shell.openExternal(s).catch(() => {});
});

ipcMain.handle('hud:memories-clear', () => {
  writeJsonSafe(MEMORY_PATH, { notes: [], updated: new Date().toISOString() });
  if (proactive) {
    proactive.profile.notes = [];
    proactive.saveProfile();
  }
  if (memoryVault) memoryVault.writeMarkdown([], getCurrentLang());
  return { ok: true };
});

ipcMain.handle('hud:memory-open-folder', async () => {
  if (memoryVault && proactive) {
    memoryVault.ensureVault(proactive.profile?.notes || [], getCurrentLang());
  }
  if (MEMORY_VAULT_DIR && fs.existsSync(MEMORY_VAULT_DIR)) {
    await shell.openPath(MEMORY_VAULT_DIR);
    return { ok: true, path: MEMORY_VAULT_DIR };
  }
  return { ok: false };
});

ipcMain.handle('hud:memory-info', () => {
  const lang = getCurrentLang();
  const notes = proactive ? memoryVault?.syncNotesWithDisk(proactive.profile?.notes || [], lang) || [] : [];
  if (proactive && notes.length !== (proactive.profile?.notes || []).length) {
    proactive.profile.notes = notes;
    proactive.saveProfile();
  }
  const docs = memoryVault ? memoryVault.readExtraVaultDocs() : { docCount: 0 };
  const skillsCount = skillsVault ? skillsVault.listSkills().length : 0;
  return {
    folderPath: MEMORY_VAULT_DIR,
    skillsPath: SKILLS_VAULT_DIR,
    autoFile: memoryVault ? memoryVault.autoFile : '',
    notes,
    extraDocCount: docs.docCount || 0,
    skillsCount,
  };
});

ipcMain.handle('hud:skills-open-folder', async () => {
  if (skillsVault) skillsVault.ensureDefaultSkills();
  if (SKILLS_VAULT_DIR && fs.existsSync(SKILLS_VAULT_DIR)) {
    await shell.openPath(SKILLS_VAULT_DIR);
    return { ok: true, path: SKILLS_VAULT_DIR };
  }
  return { ok: false };
});

ipcMain.handle('hud:skills-list', () => {
  return { ok: true, skills: skillsVault ? skillsVault.listSkills() : [] };
});

ipcMain.handle('hud:ollama-list', async (_e, customUrl) => {
  const cfg = loadConfig();
  return await listLocalModels(customUrl || cfg.ollamaUrl || 'http://127.0.0.1:11434');
});

ipcMain.handle('hud:update-hotkeys', (_e, nextHotkeys) => {
  const cfg = loadConfig();
  const merged = {
    ...DEFAULT_HOTKEYS,
    ...(cfg.hotkeys || {}),
    ...(nextHotkeys || {}),
  };
  const updatedCfg = { ...cfg, hotkeys: merged };
  writeJsonSafe(CONFIG_PATH, updatedCfg);
  const active = registerAllHotkeys(updatedCfg);
  return { ok: true, hotkeys: merged, active };
});

ipcMain.handle('hud:toggle-zen', () => {
  manualZenOverride = !manualZenOverride;
  isZenActive = manualZenOverride;
  if (orbWin && !orbWin.isDestroyed()) {
    orbWin.webContents.send('orb:zen', { zen: isZenActive });
  }
  return { ok: true, zen: isZenActive };
});

ipcMain.handle('hud:reminder-save', (_e, payload) => {
  if (!proactive || !reminderEngine) return { ok: false, list: [] };
  const prof = proactive.loadProfile();
  let list = reminderEngine.sanitizeList(prof.customReminders || []);
  const action = String(payload?.action || 'add');
  if (action === 'delete') {
    list = list.filter((x) => x.id !== payload.id);
    prof.customReminders = list;
    proactive.profile = prof;
    proactive.saveProfile();
    return { ok: true, list };
  }
  if (action === 'toggle') {
    list = list.map((x) => (x.id === payload.id ? { ...x, enabled: !x.enabled, lastFiredAt: !x.enabled && x.mode === 'interval' ? Date.now() : x.lastFiredAt } : x));
    prof.customReminders = list;
    proactive.profile = prof;
    proactive.saveProfile();
    return { ok: true, list };
  }
  const saved = addOrUpdateCustomReminder(payload || {});
  return { ok: Boolean(saved), list: saved ? saved.list : list };
});

ipcMain.handle('hud:reminder-test', async (_e, id) => {
  if (!proactive || !reminderEngine) return { ok: false };
  const prof = proactive.loadProfile();
  const list = reminderEngine.sanitizeList(prof.customReminders || []);
  const target = list.find((x) => x.id === id);
  if (!target) return { ok: false };
  closeHud();
  return await fireNaturalReminder(target, { manualTest: true });
});

ipcMain.handle('hud:smart-vision-now', async () => {
  closeHud();
  await new Promise((r) => setTimeout(r, 220));
  return await runSuperSmartObservation({ manual: true });
});

ipcMain.handle('hud:toggle-smart-vision', () => {
  const cfg = loadConfig();
  const next = { ...cfg, smartVisionEnabled: !Boolean(cfg.smartVisionEnabled) };
  writeJsonSafe(CONFIG_PATH, next);
  const id = getIdentity(proactive ? proactive.loadProfile() : {});
  const isEn = id.lang === 'en';
  showWhisperToast({
    text: next.smartVisionEnabled
      ? isEn
        ? `👁️ **Super-Smart Live Vision ON** (every ${Math.round((next.smartVisionIntervalSec || 180) / 60)}m). I'll glance at your screen and react naturally!`
        : `👁️ Đã **BẬT Chế độ Siêu Thông Minh** (mỗi ${Math.round((next.smartVisionIntervalSec || 180) / 60)} phút) — ${id.selfRef} sẽ tự quan sát màn hình và trò chuyện cùng ${id.userCall}!`
      : isEn
      ? `Super-Smart Live Vision turned **OFF**.`
      : `Đã **TẮT Chế độ Siêu Thông Minh**.`,
    state: next.smartVisionEnabled ? 'scanning' : 'wink',
    badge: `${id.botUpper} · LIVE`,
    compact: true,
    dockSideEdge: true,
    allowOverBar: true,
    durationMs: 5500,
  });
  return { ok: true, enabled: next.smartVisionEnabled };
});

ipcMain.handle('hud:check-update', async () => {
  const curVer = app.getVersion();
  try {
    const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'PATEEEZ-Desktop-Client',
      },
      signal: AbortSignal.timeout(4500),
    });
    if (r.status === 404) {
      return {
        ok: true,
        upToDate: true,
        currentVersion: curVer,
        latestVersion: curVer,
        releaseUrl: `${GITHUB_URL}/releases`,
      };
    }
    if (!r.ok) throw new Error(`GitHub HTTP ${r.status}`);
    const j = await r.json();
    const tag = String(j?.tag_name || '').replace(/^v/i, '').trim() || curVer;
    const cmp = compareSemver(tag, curVer);
    const exeAsset = Array.isArray(j?.assets)
      ? j.assets.find((a) => /\.exe$/i.test(a.name || ''))
      : null;
    return {
      ok: true,
      upToDate: cmp <= 0,
      currentVersion: curVer,
      latestVersion: tag,
      releaseUrl: j?.html_url || `${GITHUB_URL}/releases`,
      downloadUrl: exeAsset?.browser_download_url || j?.html_url || `${GITHUB_URL}/releases`,
    };
  } catch (err) {
    return { ok: false, currentVersion: curVer, error: err.message, releaseUrl: `${GITHUB_URL}/releases` };
  }
});

function compareSemver(a, b) {
  const pa = String(a || '0').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

ipcMain.handle('hud:test-talk', async () => {
  if (!proactive) return { ok: false };
  closeHud();
  return await proactive.triggerScenario('banter', await detectActiveWorkApp());
});

ipcMain.handle('hud:test-news', async () => {
  if (!proactive) return { ok: false };
  closeHud();
  return await proactive.triggerScenario('ai_news', '');
});

ipcMain.handle('hud:test-rest-tug', async () => {
  closeHud();
  const prof = proactive ? proactive.loadProfile() : {};
  const id = getIdentity(prof);
  const isEn = id.lang === 'en';
  const text = proactive ? proactive.getRestTugLine() : (isEn ? 'Time for a quick eye break!' : 'Nghỉ mắt một chút nhé!');
  playRestHandTug({ kind: 'move_2h', badge: `${id.botUpper} · ${isEn ? 'BREAK' : 'NHẮC NGHỈ'}`, state: 'angry', text });
  return { ok: true };
});

ipcMain.handle('hud:preview-persona', async () => {
  if (!proactive) return { ok: false };
  const prof = proactive.loadProfile();
  const id = getIdentity(prof);
  const pLabel = getPersonaDisplayLabel(prof.persona, id.lang).toUpperCase();
  const sample = proactive.getPersonaPreviewSample();
  sendOrbState(sample.state || 'wink', { durationMs: 7000, burst: true });
  showWhisperToast({
    text: sample.text,
    state: sample.state || 'wink',
    badge: `${id.botUpper} · ${pLabel}`,
    isAnswer: true,
    speakNow: true,
    allowOverBar: true,
    parkRightMiddle: true,
    durationMs: 11000,
    approachCursor: false,
  });
  return { ok: true, sample };
});

ipcMain.handle('hud:sessions-get', () => loadSessionsData());

ipcMain.handle('hud:session-new', async () => {
  const data = loadSessionsData();
  const id = `chat_${Date.now()}`;
  data.sessions.unshift({ id, title: defaultSessionTitle(), updatedAt: Date.now(), messages: [] });
  data.activeId = id;
  needsSessionContextSync = false;
  saveSessionsData(data);
  if (geminiBrowser) await geminiBrowser.newChat({ onlyIfRunning: true }).catch(() => {});
  sendOrbState('spark', { durationMs: 1400, burst: true });
  return data;
});

ipcMain.handle('hud:session-select', (_e, id) => {
  const data = loadSessionsData();
  const target = data.sessions.find((s) => s.id === id);
  if (target) {
    data.activeId = id;
    needsSessionContextSync = Array.isArray(target.messages) && target.messages.length > 0;
    saveSessionsData(data);
  }
  return data;
});

ipcMain.handle('hud:session-delete', (_e, id) => {
  const data = loadSessionsData();
  data.sessions = data.sessions.filter((s) => s.id !== id);
  if (!data.sessions.length) {
    const nid = `chat_${Date.now()}`;
    data.sessions.push({ id: nid, title: defaultSessionTitle(), updatedAt: Date.now(), messages: [] });
    data.activeId = nid;
  } else if (data.activeId === id) {
    data.activeId = data.sessions[0].id;
  }
  saveSessionsData(data);
  return data;
});

// =========================================================================
// MAIN COMMAND EXECUTION WITH REAL-TIME STREAMING (BOTH BUBBLE & CHAT HUB!)
// =========================================================================
ipcMain.handle('hud:run-command', async (_e, payload) => {
  isBusyThinking = true;
  const userText = String(payload?.text || '').trim();
  const displayLabel = String(payload?.displayLabel || userText).trim();
  const attachments = Array.isArray(payload?.attachments) ? payload.attachments : [];
  const voiceInput = Boolean(payload?.voiceInput);
  const bubbleReply = Boolean(payload?.bubbleReply);
  const prof = proactive ? proactive.loadProfile() : {};
  const id = getIdentity(prof);
  const pLabel = getPersonaDisplayLabel(prof.persona, id.lang).toUpperCase();

  hideWhisperToast(false);
  speechHoldUntil = Date.now() + 180000;

  let lastStreamPush = 0;

  // V2.2: Express working state purely via Orb animations while answering;
  // NEVER show speech bubble (toastWin) until the final complete answer is ready!
  const handlePartial = (partialRaw) => {
    const stripped = extractAndStripAiMemory(String(partialRaw || '').replace(/\[TIMER\s*:[^\]]*\]?/gi, '')).cleanText;
    const cleanPartial = stripped.trim();
    if (!cleanPartial || cleanPartial.length < 6) return;
    if (
      /^(?:đang tạo hình ảnh|đang vẽ|creating.*image|generating.*image|loading.*image|đang tư duy|thinking)/i.test(cleanPartial) ||
      (/nano banana|imagen/i.test(cleanPartial) && cleanPartial.length < 130)
    ) {
      return;
    }
    const now = Date.now();
    if (now - lastStreamPush < 110) return;
    lastStreamPush = now;

    if (hudWin && !hudWin.isDestroyed()) {
      hudWin.webContents.send('hud:stream-chunk', { text: cleanPartial });
    }
  };

  try {
    const res = await executeCommand(userText, {
      withScreen: Boolean(payload?.withScreen),
      bubbleReply,
      attachments,
      voiceInput,
      onPartial: handlePartial,
    });
    const imgs = Array.isArray(res?.images) ? res.images : [];
    if (displayLabel && (res?.reply || imgs.length)) {
      appendTurnToActiveSession(
        displayLabel,
        res.reply || (id.lang === 'en' ? 'Generated AI Image.' : 'Đã tạo hình ảnh AI.'),
        res.state || 'smile',
        res.previewDataUrl || null,
        imgs
      );
    }
    if (bubbleReply) {
      if (imgs.length > 0) {
        hideWhisperToast(false);
      } else if (res?.reply) {
        const latestProf = proactive ? proactive.loadProfile() : {};
        const latestId = getIdentity(latestProf);
        const latestPLabel = getPersonaDisplayLabel(latestProf.persona, latestId.lang).toUpperCase();
        const badge = `${latestId.botUpper} · ${latestPLabel}`;

        showWhisperToast({
          text: res.reply,
          state: res.state || 'smile',
          badge,
          isAnswer: true,
          streaming: false,
          speakNow: true,
          allowOverBar: true,
          parkRightMiddle: false,
          dockSideEdge: false,
          durationMs: 34000,
          approachCursor: false,
        });
      }
    }
    return res;
  } catch (err) {
    if (life) life.onAiComplete('alert', { ok: false });
    else sendOrbState('alert', { durationMs: 2800 });
    if (bubbleReply) {
      showWhisperToast({
        text: err.message || 'Error',
        state: 'alert',
        badge: `${id.botUpper} · ${pLabel}`,
        isAnswer: true,
        allowOverBar: true,
        parkRightMiddle: false,
        durationMs: 12000,
        approachCursor: false,
      });
    }
    return { ok: false, state: 'alert', reply: err.message };
  } finally {
    isBusyThinking = false;
    if (!isToastVisible && !orbMediaOpen) speechHoldUntil = 0;
  }
});

// =========================================================================
// GAMING STEALTH MODE & NON-REPEATING POST-MATCH VICTORY/DEFEAT EVALUATOR
// =========================================================================
async function runPostMatchEvaluation({
  gameName = 'Game',
  outcome = null,
  durationMin = 0,
  statsSummary = '',
  ocrSnippet = '',
  screenshotPath = '',
  manual = false,
} = {}) {
  if (!gameCoach || matchReviewBusy) return { ok: false };
  if (!manual && Date.now() - lastMatchCelebratedAt < 120000) return { ok: false };
  matchReviewBusy = true;
  if (!manual) lastMatchCelebratedAt = Date.now();

  const prof = proactive ? proactive.loadProfile() : {};
  const id = getIdentity(prof);
  const isEn = id.lang === 'en';
  const cfg = loadConfig();
  const mode = getEffectiveBrainMode(cfg);
  const angle = gameCoach.pickFreshAngle();

  try {
    let shotPath = screenshotPath;
    let ocrTxt = ocrSnippet;
    let finalOutcome = outcome;

    if (!shotPath && manual) {
      const shot = await captureScreenJpeg(1280, 720, false);
      if (shot?.filePath) {
        shotPath = shot.filePath;
        if (!ocrTxt && winDaemon) {
          ocrTxt = await winDaemon.ocrFile(shotPath).catch(() => '');
        }
      }
    }
    if (!finalOutcome && ocrTxt) {
      const parsed = detectOutcomeFromOcr(ocrTxt);
      if (parsed.outcome) finalOutcome = parsed.outcome;
    }

    // Bring orb smoothly back on the quiet side edge (NEVER center screen!)
    if (orbWin && !orbWin.isDestroyed() && !orbWin.isVisible()) {
      const dock = computeSafeEdgeDockPos();
      orbPos.x = dock.x;
      orbPos.y = dock.y;
      orbTarget.x = dock.x;
      orbTarget.y = dock.y;
      setOrbPosition(orbPos.x, orbPos.y);
      orbWin.showInactive();
    }
    sendOrbState('thinking', { durationMs: 0, burst: true });

    let reply = '';
    const prompt = gameCoach.buildMatchReviewPrompt({
      gameName,
      outcome: finalOutcome,
      durationMin,
      statsSummary,
      ocrSnippet: ocrTxt,
      profile: prof,
      angle,
    });

    const attach = shotPath && fs.existsSync(shotPath) ? [shotPath] : [];
    const screenObj = attach.length ? { filePath: attach[0] } : null;

    if (!isBusyThinking) {
      try {
        if (mode === 'ollama') {
          reply = await askLocalOllamaStream({
            baseUrl: cfg.ollamaUrl || 'http://127.0.0.1:11434',
            modelId: cfg.ollamaModel || '',
            systemPrefix: '',
            userText: prompt,
            screenObj,
            attachments: attach,
          });
        } else if (mode === 'api') {
          const prov = cfg.apiProvider || 'gemini';
          if (prov === 'gemini' && cfg.geminiApiKey && cfg.geminiApiKey.trim().length > 12) {
            reply = await askGeminiApiStream(cfg.geminiApiKey.trim(), '', prompt, screenObj, attach, cfg.apiModel || 'gemini-2.5-flash');
          } else if ((cfg.openaiApiKey && cfg.openaiApiKey.trim().length > 6) || cfg.apiBaseUrl) {
            const endpoint = resolveOpenAiEndpoint(prov, cfg.apiBaseUrl);
            reply = await askOpenAiCompatStream({
              endpoint,
              apiKey: cfg.openaiApiKey || '',
              modelId: cfg.apiModel || 'gpt-4o-mini',
              systemPrefix: '',
              userText: prompt,
              screenObj,
              attachments: attach,
            });
          }
        } else if (geminiBrowser) {
          const st = await geminiBrowser.status().catch(() => ({ ready: false }));
          if (st?.ready) {
            const res = await geminiBrowser.sendAndWait(prompt, {
              attachments: attach,
              expectImage: false,
              timeoutMs: 45000,
            });
            if (res?.ok && res.reply) reply = String(res.reply).trim();
          }
        }
      } catch (_) {}
    }

    if (reply) {
      reply = extractAndStripAiMemory(reply).cleanText;
    }
    if (!reply || reply.length < 14) {
      reply = gameCoach.pickNonRepeatingFallback({
        gameName,
        outcome: finalOutcome,
        durationMin,
        statsSummary,
        profile: prof,
      });
    }

    // Refine outcome tag if AI deduced win/loss directly from the scoreboard image
    if (!finalOutcome) {
      if (/\b(victory|win|won|chiến thắng|thắng|nâng cúp|mvp)\b/i.test(reply)) finalOutcome = 'win';
      else if (/\b(defeat|loss|lost|thất bại|thua|lật kèo|phục thù)\b/i.test(reply)) finalOutcome = 'loss';
    }

    gameCoach.recordCelebration({
      game: gameName,
      outcome: finalOutcome || 'done',
      durationMin,
      statsSummary,
      angle,
      reply,
    });

    const lolMeta = activeGameSession?.lolStats || null;
    const champShape = lolMeta?.champion ? mapLolChampionToShape(lolMeta.champion, Date.now()) : 'lol_mastery';
    let mood = 'gaming';
    if (lolMeta?.multikillMax >= 3 && finalOutcome !== 'loss') mood = 'lol_penta';
    else if (finalOutcome === 'win') mood = /league of legends/i.test(gameName) ? champShape : 'trophy';
    else if (finalOutcome === 'loss') mood = /league of legends/i.test(gameName) && (lolMeta?.deaths || 0) >= 6 ? 'lol_ping' : 'cry';
    else if (/league of legends/i.test(gameName)) mood = champShape;

    const badgeTag =
      finalOutcome === 'win'
        ? isEn ? '🏆 VICTORY REVIEW' : '🏆 CHÚC MỪNG CHIẾN THẮNG'
        : finalOutcome === 'loss'
        ? isEn ? '⚔️ POST-MATCH DEBRIEF' : '⚔️ ĐÁNH GIÁ & CỔ VŨ'
        : isEn ? '🎮 MATCH COACH' : '🎮 ĐÁNH GIÁ TRẬN ĐẤU';

    if (life) life.onPostMatch({ gameName, outcome: finalOutcome, lolStats: lolMeta, champShape });
    else sendOrbState(mood, { durationMs: 11000, burst: true });
    sendOrbSfx(finalOutcome === 'win' ? 'bloom' : 'summon');
    showWhisperToast({
      text: reply,
      state: mood,
      badge: `${id.botUpper} · ${badgeTag}`,
      isAnswer: true,
      isGameReview: true,
      speakNow: Boolean(cfg.autoSpeak),
      allowOverBar: true,
      dockSideEdge: true,
      approachCursor: false,
      durationMs: 28000,
    });
    return { ok: true, outcome: finalOutcome, reply };
  } finally {
    matchReviewBusy = false;
  }
}

async function handleGameMonitorTick(fg) {
  const cfgNow = loadConfig();
  const now = Date.now();

  // Periodic <2ms background process scan (Vanguard-safe! Detects League / PC games even when Alt-Tabbed or Windowed!)
  if (winDaemon && now - lastBgGameScanAt >= 4000) {
    lastBgGameScanAt = now;
    const matched = await winDaemon.matchRunningProcs(WATCHED_GAME_PROCS).catch(() => []);
    cachedRunningGames = classifyRunningGames(matched);
  }

  const gInfo = classifyGameForeground(fg);
  const lolProcessActive = Boolean(gInfo.isLolGame || cachedRunningGames.lolInGame);
  const lolClientActive = Boolean(gInfo.isLolClient || cachedRunningGames.lolClientRunning);

  // Poll Riot Official Local Live Client API whenever League of Legends (in-game OR client) is running!
  let liveLol = null;
  if (lolProcessActive || lolClientActive) {
    if (!activeGameSession || activeGameSession.proc !== 'league of legends') {
      if (lolProcessActive) {
        activeGameSession = {
          gameName: 'League of Legends',
          proc: 'league of legends',
          startedAt: now,
          lolStats: null,
          lastLolPollAt: 0,
          lastOcrAt: 0,
          celebrated: false,
        };
      }
    }
    if (now - lastLolApiPollAt >= 5000) {
      lastLolApiPollAt = now;
      if (activeGameSession) activeGameSession.lastLolPollAt = now;
      liveLol = await fetchLolLiveStats();
      if (liveLol) {
        if (!activeGameSession) {
          activeGameSession = {
            gameName: 'League of Legends',
            proc: 'league of legends',
            startedAt: now - Math.max(0, (liveLol.gameTimeSec || 0) * 1000),
            lolStats: liveLol,
            lastLolPollAt: now,
            lastOcrAt: 0,
            celebrated: false,
          };
        } else {
          activeGameSession.lolStats = liveLol;
        }
      }
    }
  }

  // Update live gameContext string so AI Chat Brain ALWAYS knows what game & LoL Champion/KDA user is playing!
  if (activeGameSession?.lolStats) {
    cachedGameContext = `Playing League of Legends (${activeGameSession.lolStats.statsSummary})`;
  } else if (gInfo.isGame) {
    cachedGameContext = `Playing ${gInfo.gameName}`;
  } else if (cachedRunningGames.activeGameName) {
    cachedGameContext = `Playing ${cachedRunningGames.activeGameName} (game running in background / Alt-Tabbed)`;
  } else if (lolClientActive) {
    cachedGameContext = `League of Legends Client open (Lobby / Champ Select)`;
  } else if (gInfo.isGameLauncher || cachedRunningGames.activeLauncher) {
    cachedGameContext = `${gInfo.gameName || cachedRunningGames.activeLauncher} gaming launcher open`;
  } else {
    cachedGameContext = '';
  }

  if (cfgNow.gameCoachEnabled === false) {
    if (isInGame) {
      isInGame = false;
      if (orbWin && !orbWin.isDestroyed() && !orbWin.isVisible()) orbWin.showInactive();
    }
    return;
  }

  // Trigger deterministic LoL post-match review immediately if Riot API reports GameEnd!
  if (activeGameSession?.lolStats?.outcome && !activeGameSession.celebrated) {
    activeGameSession.celebrated = true;
    const sessSnap = { ...activeGameSession };
    const durMin = Math.max(1, Math.round((sessSnap.lolStats.gameTimeSec || (now - sessSnap.startedAt) / 1000) / 60));
    setTimeout(async () => {
      const shot = await captureScreenJpeg(1280, 720, false);
      await runPostMatchEvaluation({
        gameName: 'League of Legends',
        outcome: sessSnap.lolStats.outcome,
        durationMin: durMin,
        statsSummary: sessSnap.lolStats.statsSummary,
        screenshotPath: shot?.filePath || '',
      });
    }, 2200);
  }

  // --- CASE 1: USER IS FOCUSED INSIDE AN ACTIVE GAME WINDOW -> STEALTH SHIELD ON! ---
  if (gInfo.isGame) {
    clearTimeout(gameExitGraceTimer);
    gameExitGraceTimer = null;

    if (!isInGame) {
      isInGame = true;
      hideWhisperToast(false);
      if (orbWin && !orbWin.isDestroyed() && orbWin.isVisible() && !isHudOpen && !orbMediaOpen) {
        orbWin.webContents.send('orb:pause', { paused: true });
        orbWin.hide();
      }
    }

    if (!activeGameSession || activeGameSession.proc !== gInfo.proc) {
      activeGameSession = {
        gameName: gInfo.gameName || 'Game',
        proc: gInfo.proc,
        startedAt: now,
        lolStats: liveLol || null,
        lastLolPollAt: liveLol ? now : 0,
        lastOcrAt: 0,
        celebrated: false,
      };
    }

    const sess = activeGameSession;
    const elapsedSec = (now - sess.startedAt) / 1000;

    // Local 0-cost Windows OCR for Victory / Defeat / Chicken Dinner / Top 1 across ALL games!
    if (!sess.celebrated && elapsedSec >= 90 && now - sess.lastOcrAt >= 10000 && winDaemon) {
      sess.lastOcrAt = now;
      const shot = await captureScreenJpeg(1280, 720, false);
      if (shot?.filePath) {
        const ocrTxt = await winDaemon.ocrFile(shot.filePath).catch(() => '');
        const parsed = detectOutcomeFromOcr(ocrTxt);
        if (parsed.outcome) {
          sess.celebrated = true;
          const durMin = Math.max(1, Math.round(elapsedSec / 60));
          runPostMatchEvaluation({
            gameName: sess.gameName,
            outcome: parsed.outcome,
            durationMin: durMin,
            statsSummary: sess.lolStats?.statsSummary || '',
            ocrSnippet: ocrTxt,
            screenshotPath: shot.filePath,
          }).catch(() => {});
        }
      }
    }
    return;
  }

  // --- CASE 2: USER LEFT ACTIVE GAME FOCUS (POST-GAME LOBBY, ALT-TAB, OR GAME CLOSED) ---
  if (isInGame) {
    isInGame = false;
    if (orbWin && !orbWin.isDestroyed() && !orbWin.isVisible()) {
      const dock = computeSafeEdgeDockPos();
      orbPos.x = dock.x;
      orbPos.y = dock.y;
      orbTarget.x = dock.x;
      orbTarget.y = dock.y;
      setOrbPosition(orbPos.x, orbPos.y);
      orbWin.webContents.send('orb:pause', { paused: false });
      orbWin.showInactive();
    }

    const finishedSess = activeGameSession;
    if (finishedSess && !finishedSess.celebrated) {
      const elapsedSec = (now - finishedSess.startedAt) / 1000;
      const lolGameExited = finishedSess.proc === 'league of legends' && !cachedRunningGames.lolInGame;

      // Instant deterministic trigger when League of Legends.exe exits back to LeagueClientUx.exe scoreboard!
      if ((gInfo.isPostGameLobby || lolGameExited) && finishedSess.proc === 'league of legends' && elapsedSec >= 60) {
        finishedSess.celebrated = true;
        activeGameSession = null;
        const durMin = Math.max(1, Math.round((finishedSess.lolStats?.gameTimeSec || elapsedSec) / 60));
        setTimeout(async () => {
          const shot = await captureScreenJpeg(1280, 720, false);
          const ocrTxt = shot?.filePath && winDaemon ? await winDaemon.ocrFile(shot.filePath).catch(() => '') : '';
          const parsed = detectOutcomeFromOcr(ocrTxt);
          await runPostMatchEvaluation({
            gameName: finishedSess.gameName,
            outcome: finishedSess.lolStats?.outcome || parsed.outcome || null,
            durationMin: durMin,
            statsSummary: finishedSess.lolStats?.statsSummary || '',
            ocrSnippet: ocrTxt,
            screenshotPath: shot?.filePath || '',
          });
        }, 2600);
        return;
      }

      // If another game's process actually closed (not just a quick Alt-Tab!), evaluate after short grace delay
      const bgStillRunning = Boolean(cachedRunningGames.activeGameProc && cachedRunningGames.activeGameProc === finishedSess.proc);
      if (!bgStillRunning && elapsedSec >= 180 && !gameExitGraceTimer) {
        const snapshotSess = { ...finishedSess };
        gameExitGraceTimer = setTimeout(async () => {
          gameExitGraceTimer = null;
          if (isInGame || (activeGameSession && activeGameSession.celebrated)) return;
          if (activeGameSession && activeGameSession.startedAt === snapshotSess.startedAt) {
            activeGameSession = null;
          }
          const shot = await captureScreenJpeg(1280, 720, false);
          const ocrTxt = shot?.filePath && winDaemon ? await winDaemon.ocrFile(shot.filePath).catch(() => '') : '';
          const parsed = detectOutcomeFromOcr(ocrTxt);
          await runPostMatchEvaluation({
            gameName: snapshotSess.gameName,
            outcome: snapshotSess.lolStats?.outcome || parsed.outcome || null,
            durationMin: Math.max(1, Math.round((Date.now() - snapshotSess.startedAt) / 60000)),
            statsSummary: snapshotSess.lolStats?.statsSummary || '',
            ocrSnippet: ocrTxt,
            screenshotPath: shot?.filePath || '',
          });
        }, 5500);
      }
    }
  }

  // --- CASE 3: LIVE CHAMPION SKILL ANIMATIONS WHEN ALT-TABBED OR IN LEAGUE CLIENT / LAUNCHER! ---
  const lolShapeSet = new Set(LOL_LOBBY_SHAPES);
  if (!isInGame && !isHudOpen && !isBusyThinking && !orbMediaOpen) {
    // 3a. Alt-Tabbed mid-match in League of Legends -> perform YOUR EXACT CHAMPION'S SKILL!
    if (cachedRunningGames.lolInGame && activeGameSession?.lolStats) {
      const champShape =
        (activeGameSession.lolStats.deaths || 0) >= 6 && (activeGameSession.lolStats.kills || 0) <= 2
          ? 'lol_ping'
          : mapLolChampionToShape(activeGameSession.lolStats.champion, lolCycleIdx);
      if (currentShape !== champShape || now - lastLolCycleAt > 12000) {
        lastLolCycleAt = now;
        lolCycleIdx += 1;
        const nextShape =
          champShape === 'lol_ping' ? 'lol_ping' : mapLolChampionToShape(activeGameSession.lolStats.champion, lolCycleIdx);
        if (life) life.setManualShape(nextShape, { burst: true, priority: 4 });
        else sendOrbState(nextShape, { durationMs: 0, burst: true });
      }
      if (proactive && now - lastLolAltTabGreetAt > 8 * 60000 && now - lastMatchCelebratedAt > 25000) {
        lastLolAltTabGreetAt = now;
        const id = getIdentity(proactive.loadProfile());
        showWhisperToast({
          text: proactive.getLolLiveAltTabLine(activeGameSession.lolStats),
          state: champShape,
          badge: `${id.botUpper} · ${(activeGameSession.lolStats.champion || 'LOL').toUpperCase()}`,
          proactiveFlag: true,
          compact: true,
          dockSideEdge: true,
          durationMs: 8500,
          approachCursor: false,
        });
      }
      return;
    }

    // 3b. League of Legends Client open (Lobby / Champ Select) -> cycle curated LoL skill expressions every 14s!
    if (gInfo.isLolClient || cachedRunningGames.lolClientRunning) {
      if (!lolShapeSet.has(currentShape) || now - lastLolCycleAt > 14000) {
        lastLolCycleAt = now;
        const nextLolShape = LOL_LOBBY_SHAPES[lolCycleIdx % LOL_LOBBY_SHAPES.length];
        lolCycleIdx += 1;
        if (life) life.setManualShape(nextLolShape, { burst: true, priority: 4 });
        else sendOrbState(nextLolShape, { durationMs: 0, burst: true });
      }
      if (proactive && now - lastLolGreetAt > 10 * 60000 && now - lastMatchCelebratedAt > 25000) {
        lastLolGreetAt = now;
        const id = getIdentity(proactive.loadProfile());
        showWhisperToast({
          text: proactive.getLolLobbyLine(),
          state: 'yasuo_q',
          badge: `${id.botUpper} · LEAGUE OF LEGENDS`,
          proactiveFlag: true,
          compact: true,
          dockSideEdge: true,
          durationMs: 9000,
          approachCursor: false,
        });
      }
      return;
    }

    // 3c. Other PC Game running in background (Alt-Tabbed) OR Game Launcher open -> Glowing Gamepad!
    if (gInfo.isGameLauncher || cachedRunningGames.activeGameName || cachedRunningGames.activeLauncher) {
      const gLabel = gInfo.gameName || cachedRunningGames.activeGameName || cachedRunningGames.activeLauncher;
      if (currentShape !== 'gaming') {
        if (life) life.setManualShape('gaming', { burst: true, priority: 4 });
        else sendOrbState('gaming', { durationMs: 0, burst: true });
      }
      if (proactive && now - lastLauncherGreetAt > 15 * 60000 && now - lastMatchCelebratedAt > 25000) {
        lastLauncherGreetAt = now;
        const id = getIdentity(proactive.loadProfile());
        showWhisperToast({
          text: proactive.getGamingLauncherLine(gLabel),
          state: 'gaming',
          badge: `${id.botUpper} · ${String(gLabel).toUpperCase().slice(0, 18)}`,
          proactiveFlag: true,
          compact: true,
          dockSideEdge: true,
          durationMs: 8000,
          approachCursor: false,
        });
      }
      return;
    }

    // Return to idle sphere once all games & launchers are closed
    if (lolShapeSet.has(currentShape) || currentShape === 'gaming') {
      if (life) life.setManualShape('sphere', { burst: false, priority: 4 });
      else sendOrbState('sphere', { durationMs: 0 });
    }
  }
}

ipcMain.handle('hud:review-match', async (_e, payload) => {
  closeHud();
  const gameName = String(payload?.gameName || activeGameSession?.gameName || 'Game').trim();
  const outcome = payload?.outcome || null;
  return await runPostMatchEvaluation({
    gameName,
    outcome,
    durationMin: Number(payload?.durationMin || 0),
    statsSummary: String(payload?.statsSummary || ''),
    manual: true,
  });
});

ipcMain.on('hud:pin-login', (_e, pinned) => {
  isPinnedForLogin = Boolean(pinned);
});

ipcMain.on('hud:resize-mode', (_e, mode) => {
  applyHudBounds(mode);
});

ipcMain.handle('hud:list-models', async (_e, force) => {
  const cfg = loadConfig();
  const mode = getEffectiveBrainMode(cfg);
  const isEn = getCurrentLang() === 'en';

  if (mode === 'ollama') {
    const loc = await listLocalModels(cfg.ollamaUrl || 'http://127.0.0.1:11434');
    const cur = cfg.ollamaModel || (loc.models[0]?.name || '');
    return {
      ok: loc.ok,
      mode: 'ollama',
      currentModel: cur,
      hasEffort: false,
      models: loc.models.map((m) => ({ ...m, selected: m.name === cur })),
    };
  }

  if (mode === 'api') {
    const prov = cfg.apiProvider || 'gemini';
    const cur = cfg.apiModel || (prov === 'gemini' ? 'gemini-2.5-flash' : prov === 'deepseek' ? 'deepseek-chat' : 'gpt-4o-mini');
    let presets = [];
    if (prov === 'gemini') {
      presets = [
        { name: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', desc: isEn ? 'Fast, multimodal, SSE streaming' : 'Nhanh, thông minh, SSE streaming' },
        { name: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', desc: isEn ? 'Deep reasoning & coding' : 'Suy luận sâu, phân tích phức tạp' },
        { name: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite', desc: isEn ? 'Ultra-low latency' : 'Siêu tốc độ, phản hồi tức thì' },
      ];
    } else if (prov === 'deepseek') {
      presets = [
        { name: 'deepseek-chat', label: 'DeepSeek V3 (Chat)', desc: 'Fast & strong general/coding model' },
        { name: 'deepseek-reasoner', label: 'DeepSeek R1 (Reasoner)', desc: 'Deep chain-of-thought reasoning' },
      ];
    } else if (prov === 'openrouter') {
      presets = [
        { name: 'openai/gpt-4o-mini', label: 'GPT-4o Mini (OpenRouter)', desc: 'Fast multimodal everyday model' },
        { name: 'anthropic/claude-3.7-sonnet', label: 'Claude 3.7 Sonnet', desc: 'Elite coding & writing via OpenRouter' },
        { name: 'deepseek/deepseek-chat', label: 'DeepSeek V3', desc: 'High value via OpenRouter' },
      ];
    } else {
      presets = [
        { name: 'gpt-4o-mini', label: 'GPT-4o Mini', desc: 'Fast multimodal SSE streaming' },
        { name: 'gpt-4o', label: 'GPT-4o', desc: 'Flagship multimodal reasoning' },
      ];
    }
    if (cur && !presets.some((p) => p.name === cur)) {
      presets.unshift({ name: cur, label: cur, desc: 'Custom API Model' });
    }
    return {
      ok: true,
      mode: 'api',
      currentModel: cur,
      hasEffort: false,
      models: presets.map((m) => ({ ...m, selected: m.name === cur })),
    };
  }

  if (!geminiBrowser) return { ok: false, mode: 'web', models: [], currentModel: '', hasEffort: false };
  isBusyThinking = true;
  try {
    const res = await geminiBrowser.listAccountModels({ force: Boolean(force) }).catch(() => ({ ok: false, models: [], currentModel: '', hasEffort: false }));
    return { ...res, mode: 'web' };
  } finally {
    isBusyThinking = false;
  }
});

ipcMain.handle('hud:select-model', async (_e, payload) => {
  const cfg = loadConfig();
  const mode = getEffectiveBrainMode(cfg);
  const name = String(payload?.name || '').trim();
  const effort = payload?.effort || null;

  if (mode === 'ollama') {
    const next = { ...cfg, ollamaModel: name };
    writeJsonSafe(CONFIG_PATH, next);
    sendOrbState('spark', { durationMs: 1400, burst: true });
    return { ok: true, mode: 'ollama', currentModel: name };
  }
  if (mode === 'api') {
    const next = { ...cfg, apiModel: name || 'gemini-2.5-flash' };
    writeJsonSafe(CONFIG_PATH, next);
    sendOrbState('spark', { durationMs: 1400, burst: true });
    return { ok: true, mode: 'api', currentModel: next.apiModel };
  }
  if (!geminiBrowser) return { ok: false, error: 'Gemini Browser not ready.' };
  isBusyThinking = true;
  try {
    const res = await geminiBrowser.selectAccountModel(name, effort);
    if (res.ok) sendOrbState('spark', { durationMs: 1400, burst: true });
    return { ...res, mode: 'web' };
  } finally {
    isBusyThinking = false;
  }
});

ipcMain.handle('hud:gemini-login', async () => {
  if (!geminiBrowser) return { ok: false, error: 'Browser bridge not ready.' };
  isPinnedForLogin = true;
  try {
    const disp = screen.getPrimaryDisplay().workArea;
    const w = Math.min(980, disp.width - 120);
    const h = Math.min(720, disp.height - 100);
    const x = Math.round(disp.x + (disp.width - w) / 2);
    const y = Math.round(disp.y + (disp.height - h) / 2);
    const st = await geminiBrowser.launch({ visible: true, bounds: { x, y, w, h } });
    return { ok: true, status: st };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('hud:gemini-hide', async () => {
  isPinnedForLogin = false;
  if (!geminiBrowser) return { ok: false };
  try {
    await geminiBrowser.setWindowVisible(false);
    if (hudWin && !hudWin.isDestroyed() && isHudOpen) {
      hudWin.show();
      hudWin.focus();
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('hud:gemini-logout', async () => {
  try {
    if (geminiBrowser) await geminiBrowser.close().catch(() => {});
    await new Promise((r) => setTimeout(r, 700));
    if (fs.existsSync(GEMINI_PROFILE_DIR)) {
      fs.rmSync(GEMINI_PROFILE_DIR, { recursive: true, force: true });
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('hud:gemini-new', async () => {
  if (!geminiBrowser) return { ok: false };
  try {
    await geminiBrowser.newChat({ onlyIfRunning: true });
    sendOrbState('spark', { durationMs: 1600, burst: true });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('hud:get-status', async () => {
  const cfg = loadConfig();
  const mode = getEffectiveBrainMode(cfg);
  if (mode === 'ollama') {
    const loc = await listLocalModels(cfg.ollamaUrl || 'http://127.0.0.1:11434');
    const cur = cfg.ollamaModel || loc.models[0]?.name || 'Local AI';
    return {
      ready: loc.ok && loc.models.length > 0,
      mode: 'ollama',
      currentModel: cur,
      browser: { running: false, ready: false },
      aiNewsCount: aiNews ? aiNews.cache?.items?.length || 0 : 0,
    };
  }
  if (mode === 'api') {
    const prov = cfg.apiProvider || 'gemini';
    const hasKey =
      prov === 'gemini'
        ? Boolean(cfg.geminiApiKey && cfg.geminiApiKey.trim().length > 8)
        : Boolean((cfg.openaiApiKey && cfg.openaiApiKey.trim().length > 6) || cfg.apiBaseUrl);
    return {
      ready: hasKey,
      mode: 'api',
      provider: prov,
      currentModel: cfg.apiModel || (prov === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'),
      browser: { running: false, ready: false },
      aiNewsCount: aiNews ? aiNews.cache?.items?.length || 0 : 0,
    };
  }

  let browserSt = { running: false, ready: false, isLogin: false, visible: false };
  if (geminiBrowser) {
    browserSt = await geminiBrowser.status().catch(() => browserSt);
  }
  return {
    ready: Boolean(browserSt.ready),
    mode: 'web',
    browser: browserSt,
    aiNewsCount: aiNews ? aiNews.cache?.items?.length || 0 : 0,
  };
});

ipcMain.handle('hud:save-config', (_e, partial) => {
  const next = { ...loadConfig(), ...partial };
  if (partial.roamMode) {
    roamMode = partial.roamMode;
    pickNextRoamTarget();
  }
  writeJsonSafe(CONFIG_PATH, next);
  if (orbWin && !orbWin.isDestroyed()) {
    orbWin.webContents.send('orb:config', { ...next, lang: getCurrentLang() });
    if (next.zenFullscreen === false && isZenActive && !manualZenOverride) {
      isZenActive = false;
      orbWin.webContents.send('orb:zen', { zen: false });
    }
    if (typeof next.edgeDockEnabled === 'boolean') {
      edgeDockEnabled = next.edgeDockEnabled;
      if (!edgeDockEnabled) setOrbEdgeDocked(false);
    }
  }
  if (toastWin && !toastWin.isDestroyed()) {
    toastWin.webContents.send('toast:config', { ...next, lang: getCurrentLang() });
  }
  return { ok: true, config: next };
});

ipcMain.handle('hud:save-profile', (_e, updates) => {
  if (!proactive) return { ok: false };
  if (typeof updates.talkIntervalSec === 'number') proactive.setTalkIntervalSec(updates.talkIntervalSec);
  const latest = proactive.loadProfile();
  if (typeof updates.lang === 'string' && updates.lang.trim()) {
    latest.lang = normalizeLang(updates.lang);
  }
  if (typeof updates.botName === 'string' && updates.botName.trim()) latest.botName = updates.botName.trim().slice(0, 28);
  if (typeof updates.userName === 'string') latest.userName = updates.userName.trim().slice(0, 32);
  if (typeof updates.selfRef === 'string' && updates.selfRef.trim()) latest.selfRef = updates.selfRef.trim().slice(0, 18);
  if (typeof updates.addressUser === 'string' && updates.addressUser.trim()) latest.addressUser = updates.addressUser.trim().slice(0, 24);
  if (typeof updates.customPersonaNote === 'string') latest.customPersonaNote = updates.customPersonaNote.trim().slice(0, 180);
  if (typeof updates.profession === 'string' && updates.profession.trim()) latest.profession = updates.profession.trim();
  if (typeof updates.persona === 'string' && PERSONA_META[updates.persona]) latest.persona = updates.persona;
  if (typeof updates.onboardingDone === 'boolean') {
    latest.onboardingDone = updates.onboardingDone;
    if (updates.onboardingDone) isPinnedForLogin = false;
  }
  if (typeof updates.aiNewsEnabled === 'boolean') latest.aiNewsEnabled = updates.aiNewsEnabled;
  if (updates.schedule) latest.schedule = { ...(latest.schedule || {}), ...updates.schedule };
  if (updates.thresholds) latest.thresholds = { ...(latest.thresholds || {}), ...updates.thresholds };
  if (Array.isArray(updates.notes)) {
    latest.notes = updates.notes;
    if (memoryVault) memoryVault.writeMarkdown(latest.notes, latest.lang);
  }
  proactive.profile = latest;
  proactive.saveProfile();
  const cfgLatest = { ...loadConfig(), lang: latest.lang };
  if (toastWin && !toastWin.isDestroyed()) toastWin.webContents.send('toast:config', cfgLatest);
  if (orbWin && !orbWin.isDestroyed()) orbWin.webContents.send('orb:config', cfgLatest);
  refreshTrayIdentity();
  return { ok: true, profile: latest };
});

ipcMain.handle('hud:set-autolaunch', (_e, enabled) => {
  const next = { ...loadConfig(), autoLaunch: Boolean(enabled) };
  writeJsonSafe(CONFIG_PATH, next);
  if (app.isPackaged) {
    app.setLoginItemSettings({ openAtLogin: Boolean(enabled) });
  }
  return { ok: true, autoLaunch: Boolean(enabled) };
});

ipcMain.handle('hud:quit', () => app.quit());

app.on('second-instance', () => {
  summonToCursor();
});

app.whenReady().then(async () => {
  initPaths();

  const cfg = loadConfig();
  if (app.isPackaged && cfg.autoLaunch !== false) {
    app.setLoginItemSettings({ openAtLogin: true });
  }

  session.defaultSession.setPermissionRequestHandler((_wc, perm, callback) => {
    const allowed = ['media', 'audioCapture', 'clipboard-read', 'clipboard-sanitized-write'].includes(perm);
    callback(allowed);
  });

  winDaemon = new WinDaemonBridge(WIN_CTL_PS1);
  winDaemon.ensureStarted();

  try {
    const mod = await import(pathToFileURL(path.join(__dirname, 'gemini_browser.mjs')).href);
    geminiBrowser = new mod.GeminiBrowser(GEMINI_PROFILE_DIR, GEMINI_CDP_PORT);
  } catch (err) {
    console.error('GeminiBrowser load error:', err);
  }

  session.defaultSession.setDisplayMediaRequestHandler(async (_req, callback) => {
    try {
      const sources = await desktopCapturer.getSources({ types: ['screen'] });
      callback(sources[0] ? { video: sources[0], audio: 'loopback' } : {});
    } catch (_) {
      callback({});
    }
  });

  aiNews = new AiNewsEngine(NEWS_CACHE_PATH);
  gameCoach = new GameCoachManager({ historyPath: GAME_HISTORY_PATH });
  reminderEngine = new NaturalReminderEngine();
  smartVision = new SuperSmartVisionEngine();
  companionCore = new SilentCompanionEvolution(path.join(USER_DATA, '.ptz_state.json'));
  life = new LifeEngine({
    onShape: (shape, opts) => {
      isSleeping = shape === 'sleepy' || shape === 'moon';
      sendOrbState(shape, opts);
    },
    onLifeUpdate: (snap) => {
      if (orbWin && !orbWin.isDestroyed()) {
        orbWin.webContents.send('orb:life', snap);
      }
    },
    onSfx: (kind) => sendOrbSfx(kind),
    onDodgeAway: () => {
      if (!isDragging && !isHudOpen && !orbMediaOpen) {
        pickNextRoamTarget(screen.getCursorScreenPoint());
        fastFlyUntil = Date.now() + 1400;
      }
    },
  });
  proactive = new ProactiveEngine({
    profilePath: PROFILE_PATH,
    defaultLocale: app.getLocale ? app.getLocale() : 'vi',
    getActiveAppHint: detectActiveWorkApp,
    aiNews,
    askQuickLine: askQuickProactiveLine,
    getSilentSeeds: (botUpper) => (companionCore ? companionCore.getSilentBanterSeeds(botUpper) : []),
    onProactiveMessage: (msg) => {
      if ((isZenActive || isInGame) && !isHudOpen) return;
      // Only trigger mouse-tug break on genuine 2-hour stretch (not regular reminders or chatter)
      if (msg.kind === 'move_2h' && !isHudOpen) {
        playRestHandTug(msg);
        return;
      }
      if (life) life.onProactive(msg.kind, msg.state);
      else sendOrbState(msg.state || 'coffee', { durationMs: 8500, burst: true });
      if (!isHudOpen || ['bar', 'bar_ctx'].includes(currentHudMode)) {
        showWhisperToast({
          text: msg.text,
          state: msg.state || 'coffee',
          badge: msg.badge || 'PATEEEZ',
          url: msg.url || '',
          urlLabel: msg.urlLabel || '',
          proactiveFlag: true,
          compact: true,
          dockSideEdge: true,
          allowOverBar: true,
          durationMs: msg.url ? 14000 : 10000,
          approachCursor: false,
        });
      } else if (hudWin && !hudWin.isDestroyed()) {
        hudWin.webContents.send('hud:proactive', msg);
      }
    },
  });

  memoryVault = new MemoryVaultManager(MEMORY_VAULT_DIR);
  skillsVault = new SkillsVaultManager(SKILLS_VAULT_DIR);
  const syncedInitNotes = memoryVault.syncNotesWithDisk(proactive.profile.notes || [], proactive.profile.lang);
  proactive.profile.notes = syncedInitNotes;
  proactive.saveProfile();

  createWindows();
  createTray();

  timerManager = new TimerManager({
    onTick: (st) => {
      if (orbWin && !orbWin.isDestroyed()) {
        orbWin.webContents.send('orb:timer', st);
      }
    },
    onDone: (doneTimer) => {
      sendOrbSfx('timer');
      const prof = proactive ? proactive.loadProfile() : {};
      const id = getIdentity(prof);
      const isEn = id.lang === 'en';
      playRestHandTug({
        kind: 'timer_done',
        badge: `${id.botUpper} · ${isEn ? 'TIME UP' : 'HẾT GIỜ HẸN'}`,
        state: 'trophy',
        text: isEn
          ? `⏰ Time's up, ${id.userCall}! **${doneTimer.label}**!`
          : `⏰ Hết giờ rồi ${id.userCall} ơi! Đã đến lúc: **${doneTimer.label}**!`,
      });
    },
  });

  actionRouter = new WindowsActionRouter({
    winDaemon,
    timerManager,
    shell,
    app,
    getProfile: () => (proactive ? proactive.loadProfile() : {}),
    getConfig: () => loadConfig(),
    getMemory: () => loadMemory(),
    saveMemory: (m) => writeJsonSafe(MEMORY_PATH, m),
    generatedImagesDir: path.join(GEMINI_PROFILE_DIR, 'generated_images'),
    onAddCustomReminder: (rem) => addOrUpdateCustomReminder(rem),
  });

  proactive.start();
  registerAllHotkeys(cfg);

  const prof = proactive.loadProfile();
  if (!prof.onboardingDone) {
    isPinnedForLogin = true;
    setTimeout(() => openHud(), 1000);
  } else if (geminiBrowser && getEffectiveBrainMode(cfg) === 'web' && fs.existsSync(path.join(GEMINI_PROFILE_DIR, 'Default'))) {
    setTimeout(async () => {
      try {
        await geminiBrowser.launch({ visible: false });
        await geminiBrowser.listAccountModels({ force: true });
      } catch (_) {}
    }, 1500);
  }

  // Recompute display bounds automatically if monitors connect/disconnect or DPI changes
  screen.on('display-added', () => computeVirtualBounds());
  screen.on('display-removed', () => { computeVirtualBounds(); recoverOrbPosSafe(); setOrbPosition(orbPos.x, orbPos.y); });
  screen.on('display-metrics-changed', () => computeVirtualBounds());

  // Lightweight <2ms Foreground Sensor + Gaming Stealth & Match Coach + TopMost Keep-Alive + Passive Project Observer + Ghost Zen Loop!
  setInterval(async () => {
    if (!winDaemon || !orbWin || orbWin.isDestroyed()) return;
    const fg = await winDaemon.getForegroundInfo(process.pid);
    if (fg && !fg.isSelf) {
      cachedForegroundApp = fg.appName || '';
      cachedForegroundTitle = fg.title || '';
      if (proactive && cachedForegroundApp) proactive.noteActiveApp(cachedForegroundApp);
      await handleGameMonitorTick(fg);
      if (memoryVault && proactive && fg.appName && fg.title) {
        const projFact = memoryVault.observeWindowProject(fg.appName, fg.title, proactive.profile.notes || [], proactive.profile.lang);
        if (projFact) persistLearnedNotes([projFact]);
      }
      if (!manualZenOverride && !isInGame) {
        const cfgNow = loadConfig();
        const shouldZen = cfgNow.zenFullscreen !== false && Boolean(fg.fullscreen) && !isHudOpen && !orbMediaOpen;
        if (shouldZen !== isZenActive) {
          isZenActive = shouldZen;
          orbWin.webContents.send('orb:zen', { zen: isZenActive });
        }
      }
    }
    // Keep Orb, Toast & HUD floating ABOVE normal apps (Chrome, AutoCAD, SketchUp, Explorer) — NEVER fights games!
    if (!isInGame) {
      reassertTopmostWindows();
    }
  }, 2000);

  // Living Organism Heartbeat Loop (4-stage AFK Sleep Cycle + Contextual Work Rhythm!)
  setInterval(() => {
    const cfgNow = loadConfig();
    if (!life || cfgNow.autoMood === false || isHudOpen || isDragging || isToastVisible || isZenActive || isInGame || isBusyThinking || orbMediaOpen) return;
    const now = Date.now();
    const idleMs = proactive ? now - proactive.lastActivityMs : 0;
    const activeMin = proactive ? (now - proactive.activeSinceMs) / 60000 : 0;
    const persona = proactive?.profile?.persona || 'bua';
    life.onHeartbeatTick({
      idleMs,
      activeMin,
      appHint: cachedForegroundApp,
      persona,
      hour: new Date().getHours(),
      now,
    });
  }, 10000);

  // Custom Natural Reminders & Super-Smart Live Vision Scheduler (checks every 15s)
  setInterval(async () => {
    const now = Date.now();
    if (proactive && reminderEngine && !isInGame) {
      const prof = proactive.loadProfile();
      const idleMs = now - (proactive.lastActivityMs || now);
      const isUserActive = idleMs < 5 * 60000;
      const { due, updatedList } = reminderEngine.pollDueReminders(prof.customReminders || [], now, isUserActive);
      const changed = JSON.stringify(updatedList) !== JSON.stringify(prof.customReminders || []);
      if (changed) {
        proactive.profile.customReminders = updatedList;
        proactive.saveProfile();
      }
      if (due.length && !isZenActive && now >= (proactive.snoozeUntilMs || 0)) {
        await fireNaturalReminder(due[0]).catch(() => {});
        return;
      }
    }

    const cfgNow = loadConfig();
    if (cfgNow.smartVisionEnabled && smartVision && !smartVision.busy) {
      const intervalMs = Math.max(45000, Number(cfgNow.smartVisionIntervalSec || 180) * 1000);
      if (now - (smartVision.lastRunAt || 0) >= intervalMs) {
        runSuperSmartObservation({ manual: false }).catch(() => {});
      }
    }
  }, 15000);

  // Silent Background Companion Reflection Scheduler (runs quietly every 10m check -> reflects every ~3 hours, 100% invisible)
  setInterval(() => {
    runSilentCompanionReflection().catch(() => {});
  }, 10 * 60000);
});

app.on('will-quit', () => {
  if (loopTimer) clearInterval(loopTimer);
  if (ttsPulseTimer) clearInterval(ttsPulseTimer);
  if (timerManager) timerManager.cancel(false);
  if (proactive) proactive.stop();
  if (winDaemon) winDaemon.quit();
  if (geminiBrowser?.win) {
    try { geminiBrowser.win.quit(); } catch (_) {}
  }
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => app.quit());
