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
const { SquadManager, getBotAccentHex, getBotAccentRgb, getBotBrandLogoShape } = require('./squad_manager');
const { SquadPhysics } = require('./squad_physics');
const { TTS_VOICES, LEGACY_VOICE_ALIAS, synthesizeSpeech } = require('./tts_engine');
const { AntigravityMcpHub } = require('./mcp_bridge');
const { AntigravityNeuralLink } = require('./antigravity_link');
const superAgent = require('./super_agent');

// Allow background speech-bubble BrowserWindows (toastWin / toastWin2) to play TTS audio without requiring a prior user click
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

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
const COMP_ORB_W = 166;
const COMP_ORB_H = 166;
const ORB_MEDIA_W = 420;
const ORB_MEDIA_H = 420;
const TOAST_W = 478;
const TOAST_H = 268;
const HUD_W_BAR = 568;
const HUD_W_EXPAND = 684;
const HUD_H_BAR = 64;
const HUD_H_BAR_CTX = 114;
const HUD_H_MODEL = 278;
const HUD_H_MODEL_CTX = 328;
const HUD_H_CONTROL = 386;
const HUD_H_EXPAND = 540;
let currentHudMode = 'bar'; // 'bar' | 'bar_ctx' | 'model' | 'model_ctx' | 'control' | 'expand'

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
let COMPANIONS_PATH = '';

let orbWin = null;
let companionWins = new Map(); // botId -> BrowserWindow (Lite WebGL2 companion orbs)
let botWinSizes = new Map(); // botId -> current window side px (116..300)
let orbLightMap = new Map(); // botId -> boolean (independent per-orb light surface detection)
let surfaceProbeIdx = 0;
let activeToastBotId = 'pateeez-prime';
let activeToast2BotId = null;
let lastToastBounds = { x: NaN, y: NaN, tailSide: '' };
let lastToast2Bounds = { x: NaN, y: NaN, tailSide: '' };
let toastArrivalPoll = null;
let busyBotIds = new Set();
let botTiredMap = new Map(); // botId -> { until, reason, lastPulseAt }
let mcpHub = null;
let antigravityLink = null;
let antiRecallTimer = null;
let antiSeqTimer = null;
let fissionedBots = new Map(); // botId -> { state: 'splitting'|'active'|'merging', spawnedAt, autoMergeAt }
const antiAgentClones = new Map(); // agentId -> { win, agentId, agent, slotIdx, state, x, y, tx, ty, size, shape, badgeText, lastActiveAt, animTimer, idleTimer }
const MAX_ANTI_AGENT_CLONES = 3;
let antiAgentRecallTimer = null;

async function syncAntigravityLinkWithSquad() {
  if (!antigravityLink || !squad) return;
  const activeAntiBot = squad.getAntigravityBot(true);
  if (activeAntiBot) {
    writeJsonSafe(CONFIG_PATH, { ...loadConfig(), antigravityLinkEnabled: true });
    if (!antigravityLink.enabled) {
      await antigravityLink.start({ syncPlugin: true }).catch(() => {});
    }
  } else {
    recallAntigravityAgentClones({ immediate: true });
    writeJsonSafe(CONFIG_PATH, { ...loadConfig(), antigravityLinkEnabled: false });
    if (antigravityLink.enabled) {
      antigravityLink.stop({ disablePlugin: true });
    } else {
      antigravityLink.setPluginEnabledInAntigravity(false);
    }
  }
}
let lastAmbientFissionAt = Date.now();
let toastWin = null;
let toastWin2 = null;
let toast2HideTimer = null;
let isToast2Visible = false;
let streamWin = null;
let streamHideTimer = null;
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
let webSquad = null;
let squad = null;
let squadPhysics = null;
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
let isStealthHidden = false;
let fullscreenDisplayId = null;
let blockedGameDisplayId = null;
let lastGameDisplayId = null;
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
let isSnipping = false;
let snipSession = null;
let isPinnedForLogin = false;
let isBusyThinking = false;
let lastHudResizeAt = 0;
let isToastVisible = false;
let isZenActive = false;
let manualZenOverride = false;
let edgeDockEnabled = true;
let isOrbEdgeDocked = false;
const companionEdgeDockedMap = new Map();
let lastOrbInteractAt = Date.now();
let lastOrbLumaProbeAt = 0;
let lastOrbLumaPos = { x: -999, y: -999 };
let lastOrbLightSurface = false;
let cachedForegroundApp = '';
let activeWorkRect = null; // DIP rect { x, y, w, h } of user's active working window
let activeWorkDisplayWa = null; // workArea of the monitor currently containing the active working window
let ttsPulseTimer = null;
let voicePttWatcher = null;
let voicePttActive = false;
let voicePttStartedAt = 0;
let lastGeminiSeedKey = '';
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
  COMPANIONS_PATH = path.join(USER_DATA, 'companions.json');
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
  const pBody = squadPhysics ? squadPhysics.get('pateeez-prime') : null;
  orbTarget.x = pt.x;
  orbTarget.y = pt.y;
  isThrown = false;
  fastFlyUntil = Date.now() + 1800;
  speechHoldUntil = Date.now() + 14000;
  if (pBody) {
    pBody.tx = pt.x; pBody.ty = pt.y; pBody.thrown = false; pBody.docked = false; pBody.flyBy = null;
    pBody.fastFlyUntil = fastFlyUntil; pBody.speechHoldUntil = speechHoldUntil;
  }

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
  const rawVoice = saved.ttsVoice || 'gtts_vi';
  const normalizedVoice = LEGACY_VOICE_ALIAS[rawVoice] || rawVoice;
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
    proactiveSpeak: false,
    ttsVoice: 'gtts_vi',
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
    mcpEnabled: true,
    mcpAutoRoute: true,
    antigravityLinkEnabled: null, // null = auto-enable only when Antigravity (~/.gemini/config) is detected
    antigravityExprSync: true,
    antigravityDoneNotify: true,
    antigravityHiddenMode: 'ephemeral', // 'ephemeral' (auto-delete Q&A, archive tool runs) | 'archive' | 'visible'
    fissionAmbientBanter: true,
    customSearchDirs: [],
    ...saved,
    ttsVoice: normalizedVoice,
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
async function captureScreenJpeg(targetWidth = 1280, targetHeight = 720, asPng = false, targetDisplayId = null) {
  try {
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: targetWidth, height: targetHeight },
    });
    if (!sources.length) return null;
    const allDisps = screen.getAllDisplays();
    const curDisp =
      (targetDisplayId != null ? allDisps.find((d) => d.id === targetDisplayId) : null) ||
      screen.getDisplayNearestPoint(screen.getCursorScreenPoint()) ||
      screen.getPrimaryDisplay();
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

function cleanupSnipTempFile(fp) {
  if (!fp) return;
  // Delay slightly so Chromium finishes releasing the BMP file handle on Windows
  setTimeout(() => fs.promises.unlink(fp).catch(() => {}), 350);
}

function endSnipSession({ clearDaemonCache = false } = {}) {
  const prev = snipSession;
  snipSession = null;
  isSnipping = false;
  if (prev?.readyTimer) {
    clearTimeout(prev.readyTimer);
    prev.readyTimer = null;
  }
  if (prev?.bmpPath) cleanupSnipTempFile(prev.bmpPath);
  if (clearDaemonCache && winDaemon) {
    winDaemon.clearSnipCache().catch(() => {});
  }
}

async function ensureSnipWindow(bounds) {
  if (!snipWin || snipWin.isDestroyed()) {
    // Opaque fullscreen BrowserWindow = hardware DirectComposition flip (0% DWM alpha drag!)
    snipWin = new BrowserWindow({
      title: '',
      transparent: false,
      frame: false,
      thickFrame: false,
      roundedCorners: false,
      resizable: false,
      movable: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      hasShadow: false,
      fullscreenable: false,
      enableLargerThanScreen: true,
      backgroundColor: '#040812',
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      show: false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    snipWin.setAlwaysOnTop(true, 'screen-saver');
    snipWin.on('blur', () => {
      // Never allow an opaque fullscreen overlay to stay stuck if user Alt+Tabs / hits Win key
      setTimeout(() => {
        const openedAgo = Date.now() - (snipSession?.shownAt || 0);
        if (openedAgo > 250 && isSnipping && snipWin && !snipWin.isDestroyed() && snipWin.isVisible() && !snipWin.isFocused()) {
          snipWin.hide();
          endSnipSession({ clearDaemonCache: true });
        }
      }, 80);
    });
    snipWin.on('closed', () => {
      endSnipSession({ clearDaemonCache: true });
      snipWin = null;
    });
    await snipWin.loadFile(path.join(__dirname, 'snip.html'));
    await hardenWindowsNative([snipWin]);
  }
  snipWin.setBounds(bounds, false);
  return snipWin;
}

async function startRegionSnip() {
  if (isBusyThinking) return { ok: false };
  // Pressing Alt+S again while snipping toggles/cancels cleanly
  if (isSnipping) {
    if (snipWin && !snipWin.isDestroyed()) snipWin.hide();
    endSnipSession({ clearDaemonCache: true });
    if (wasHudOpenBeforeSnip) openHud({ keepPane: true });
    return { ok: false, canceled: true };
  }

  wasHudOpenBeforeSnip = isHudOpen;
  const needHideWait = Boolean(
    (hudWin && !hudWin.isDestroyed() && hudWin.isVisible()) ||
    (toastWin && !toastWin.isDestroyed() && toastWin.isVisible()) ||
    (toastWin2 && !toastWin2.isDestroyed() && toastWin2.isVisible())
  );
  if (hudWin && !hudWin.isDestroyed()) hudWin.hide();
  if (toastWin && !toastWin.isDestroyed()) toastWin.hide();
  if (toastWin2 && !toastWin2.isDestroyed()) toastWin2.hide();
  isHudOpen = false;
  isSnipping = true;

  // Only wait 2 DWM frames if HUD/Toast actually had to disappear first; otherwise 0ms!
  if (needHideWait) {
    await new Promise((r) => setTimeout(r, 34));
  }

  const cursorPt = screen.getCursorScreenPoint();
  const curDisp = screen.getDisplayNearestPoint(cursorPt) || screen.getPrimaryDisplay();
  const sf = curDisp.scaleFactor || 1;
  const physRect =
    typeof screen.dipToScreenRect === 'function'
      ? screen.dipToScreenRect(null, curDisp.bounds)
      : {
          x: Math.round(curDisp.bounds.x * sf),
          y: Math.round(curDisp.bounds.y * sf),
          width: Math.round(curDisp.bounds.width * sf),
          height: Math.round(curDisp.bounds.height * sf),
        };

  let imgUrl = '';
  let bmpPath = '';
  let physW = physRect.width;
  let physH = physRect.height;
  let fallbackMode = false;

  // Fast path (~25-45ms): single native Win32 GDI CopyFromScreen -> lossless BMP + RAM cache (zero PNG/base64/IPC bloat)
  if (winDaemon && process.platform === 'win32') {
    bmpPath = path.join(SCREEN_TMP_DIR, `snip_src_${Date.now()}.bmp`);
    const snap = await winDaemon.snapScreenToFile(
      physRect.x,
      physRect.y,
      physRect.width,
      physRect.height,
      bmpPath
    );
    if (snap && snap.ok && fs.existsSync(bmpPath)) {
      imgUrl = pathToFileURL(bmpPath).href;
      physW = snap.w;
      physH = snap.h;
    } else {
      cleanupSnipTempFile(bmpPath);
      bmpPath = '';
    }
  }

  if (!imgUrl) {
    fallbackMode = true;
    const capW = Math.min(3840, physRect.width);
    const capH = Math.min(2160, physRect.height);
    const shot = await captureScreenJpeg(capW, capH, false, curDisp.id);
    if (!shot) {
      endSnipSession({ clearDaemonCache: true });
      if (wasHudOpenBeforeSnip) openHud({ keepPane: true });
      return { ok: false };
    }
    imgUrl = shot.dataUrl;
  }

  await ensureSnipWindow(curDisp.bounds);
  if (!isSnipping || !snipWin || snipWin.isDestroyed()) {
    cleanupSnipTempFile(bmpPath);
    return { ok: false };
  }

  const acc = getCurrentAccentColors();
  const showSnipNow = () => {
    if (!isSnipping || !snipWin || snipWin.isDestroyed()) return;
    if (snipSession?.readyTimer) {
      clearTimeout(snipSession.readyTimer);
      snipSession.readyTimer = null;
    }
    if (!snipWin.isVisible()) {
      if (snipSession) snipSession.shownAt = Date.now();
      snipWin.setBounds(curDisp.bounds, false);
      snipWin.show();
      snipWin.focus();
      sendOrbSfx('snip');
    }
  };

  snipSession = {
    bmpPath,
    dispBounds: curDisp.bounds,
    physW,
    physH,
    fallbackMode,
    showSnipNow,
    readyTimer: setTimeout(showSnipNow, 220),
  };
  snipWin.snipDisplayBounds = curDisp.bounds;
  snipWin.webContents.send('snip:init', {
    imgUrl,
    physW,
    physH,
    cursorX: Math.round(cursorPt.x - curDisp.bounds.x),
    cursorY: Math.round(cursorPt.y - curDisp.bounds.y),
    accentHex: acc.hex,
    accentRgb: acc.rgb,
    lang: getCurrentLang(),
    fallbackMode,
  });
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

function acceleratorToVks(accel) {
  const parts = String(accel || '').split('+').map((p) => p.trim().toLowerCase()).filter(Boolean);
  const vks = [];
  for (const p of parts) {
    if (p === 'alt' || p === 'option') vks.push(0x12);
    else if (p === 'ctrl' || p === 'control' || p === 'commandorcontrol' || p === 'cmdorctrl') vks.push(0x11);
    else if (p === 'shift') vks.push(0x10);
    else if (p === 'space') vks.push(0x20);
    else if (p === 'tab') vks.push(0x09);
    else if (p === 'enter' || p === 'return') vks.push(0x0d);
    else if (/^[a-z]$/.test(p)) vks.push(p.toUpperCase().charCodeAt(0));
    else if (/^[0-9]$/.test(p)) vks.push(p.charCodeAt(0));
    else if (/^f([1-9]|1[0-2])$/.test(p)) vks.push(0x6f + parseInt(p.slice(1), 10));
  }
  return [...new Set(vks)];
}

function stopVoicePttWatcher() {
  if (voicePttWatcher) {
    clearInterval(voicePttWatcher);
    voicePttWatcher = null;
  }
  voicePttActive = false;
}

function triggerVoiceHotkey() {
  // Ignore OS key-repeat while user is holding push-to-talk
  if (voicePttActive) return;

  const hks = { ...DEFAULT_HOTKEYS, ...(loadConfig().hotkeys || {}) };
  const vks = acceleratorToVks(hks.voice || 'Alt+V');
  const canPollPtt = Boolean(winDaemon && vks.length > 0);
  const activeVoiceBotId = squad && squad.getActiveTargetId() !== 'all' ? squad.getActiveTargetId() : 'pateeez-prime';

  if (isFissionMode() && activeVoiceBotId !== 'pateeez-prime' && !isStealthHidden) {
    materializeFissionBot(activeVoiceBotId, { slotIdx: 0, totalSlots: 1, holdMs: 32000 }).catch(() => {});
  }

  if (!isHudOpen) {
    const near = computeNearCursorOrbPos();
    isSleeping = false;
    isThrown = false;
    orbTarget.x = near.x;
    orbTarget.y = near.y;
    fastFlyUntil = Date.now() + 1400;
    openHud();
  } else if (hudWin && !hudWin.isDestroyed()) {
    hudWin.focus();
  }

  // Distinct Alt+V Push-In Signature: 3D Sonic Vortex constellation + Glass Acoustic Lock SFX + Expanding Sonar Rings!
  sendBotState(activeVoiceBotId, 'voice_ptt', { durationMs: 0, burst: true });
  sendBotSfx(activeVoiceBotId, 'ptt_start');
  const vCenter = getBotOrbCenter(activeVoiceBotId);
  fireStarlightStreams([
    {
      type: 'ptt_pulse',
      x0: vCenter.x,
      y0: vCenter.y,
      x1: vCenter.x,
      y1: vCenter.y,
      colorFrom: '34, 211, 238',
      colorTo: '168, 85, 247',
      durationMs: 760,
    },
  ]);

  // Send start IMMEDIATELY (hudWin is preloaded in memory — zero 170ms lag)
  if (hudWin && !hudWin.isDestroyed()) {
    hudWin.webContents.send('hud:voice-ptt', { action: 'start', ptt: canPollPtt });
  }

  if (!canPollPtt) return;

  voicePttActive = true;
  voicePttStartedAt = Date.now();
  let polling = false;
  voicePttWatcher = setInterval(async () => {
    if (!voicePttActive || polling) return;
    const elapsed = Date.now() - voicePttStartedAt;
    if (elapsed < 120) return;
    if (elapsed > 60000) {
      stopVoicePttWatcher();
      sendBotSfx(activeVoiceBotId, 'ptt_send');
      const vc = getBotOrbCenter(activeVoiceBotId);
      fireStarlightStreams([{ type: 'ptt_launch', x0: vc.x, y0: vc.y, x1: vc.x, y1: vc.y, colorFrom: '34, 211, 238', colorTo: '244, 63, 94', durationMs: 520 }]);
      if (hudWin && !hudWin.isDestroyed()) {
        hudWin.webContents.send('hud:voice-ptt', { action: 'stop', shouldSend: true });
      }
      return;
    }
    polling = true;
    try {
      const stillDown = await winDaemon.areKeysDown(vks);
      if (!stillDown && voicePttActive) {
        const heldMs = Date.now() - voicePttStartedAt;
        stopVoicePttWatcher();
        if (hudWin && !hudWin.isDestroyed()) {
          if (heldMs >= 200) {
            sendBotSfx(activeVoiceBotId, 'ptt_send');
            const vc = getBotOrbCenter(activeVoiceBotId);
            fireStarlightStreams([{ type: 'ptt_launch', x0: vc.x, y0: vc.y, x1: vc.x, y1: vc.y, colorFrom: '34, 211, 238', colorTo: '244, 63, 94', durationMs: 520 }]);
            hudWin.webContents.send('hud:voice-ptt', { action: 'stop', shouldSend: true });
          } else {
            // Super quick tap (<200ms): keep hands-free mic active so silence or 2nd press sends
            hudWin.webContents.send('hud:voice-ptt', { action: 'release-tap' });
          }
        }
      }
    } catch (_) {
    } finally {
      polling = false;
    }
  }, 40);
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

  const seedSig = `${lang}|${prof.persona || 'bua'}|${id.botName}|${id.selfRef}|${id.userCall}`;
  const isWarmWebTurn = mode === 'web' && !sessionContext && lastGeminiSeedKey && lastGeminiSeedKey.startsWith(`${seedSig}|`);

  // Skip synchronous vault disk I/O & PowerShell foreground IPC on warm follow-up turns for instant dispatch!
  let extraVaultDocs = '';
  if (!isWarmWebTurn && memoryVault && proactive) {
    const synced = memoryVault.syncNotesWithDisk(prof.notes || [], lang);
    if (synced.length !== (prof.notes || []).length) {
      proactive.profile.notes = synced;
      proactive.saveProfile();
      prof.notes = synced;
    }
    extraVaultDocs = memoryVault.readExtraVaultDocs().summary;
  }

  const activeApp = cachedForegroundApp || '';
  if (!activeApp) detectActiveWorkApp().catch(() => {});
  const soulHint = !isWarmWebTurn && companionCore ? companionCore.getSilentPromptBlock(lang) : '';
  let personaPrefix = '';
  if (!isImageRequest) {
    if (isWarmWebTurn) {
      personaPrefix = isEn
        ? `(${id.botName}, use "${id.selfRef}"/"${id.userCall}"${bubbleReply ? ', 1-3 crisp sentences' : ''}${activeApp ? `, app: ${activeApp}` : ''})\n`
        : `(${id.botName}, xưng "${id.selfRef}", gọi "${id.userCall}", tiếng Việt tự nhiên${bubbleReply ? ', ngắn gọn 1-3 câu' : ''}${activeApp ? `, đang mở ${activeApp}` : ''})\n`;
    } else {
      personaPrefix = buildPersonaSystemPrompt(prof, memNotes, { bubbleReply, activeApp, gameContext: cachedGameContext, voiceInput, extraVaultDocs, sessionContext, soulHint });
    }
  }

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
      if (res.rateLimited || isQuotaLimitText(res.error)) {
        markBotTired('pateeez-prime', res.error || 'rate_limit');
        return {
          ok: false,
          rateLimited: true,
          state: 'tired',
          reply: res.error || (isEn ? 'Hit my Gemini usage limit — resting a bit to recharge!' : 'Chạm giới hạn lượt Gemini rồi — cho tui thở dốc hồi pin chút nhé!'),
        };
      }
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
    clearBotTired('pateeez-prime');
    if (res.url && /\/app\/[^/?#]+/i.test(res.url)) {
      lastGeminiSeedKey = `${seedSig}|${res.url}`;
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
    speakNow: Boolean(cfg.proactiveSpeak),
    dockSideEdge: true,
    allowOverBar: true,
    durationMs: 14000,
    approachCursor: false,
  });
  return { ok: true, text: composed.text, state: composed.state, viaAi: composed.viaAi };
}

function setBotBusy(botId, busy) {
  const k = String(botId || 'pateeez-prime');
  if (busy) busyBotIds.add(k);
  else busyBotIds.delete(k);
  isBusyThinking = busyBotIds.size > 0;
}

function computeOrbWinSize(scale = 1.0) {
  const s = clamp(Number(scale) || 1.0, 0.55, 1.50);
  return Math.round(clamp(200 * s, 116, 300) / 2) * 2;
}

function getBotWindowSize(botId = 'pateeez-prime') {
  const k = String(botId || 'pateeez-prime');
  const cached = botWinSizes.get(k);
  if (Number.isFinite(cached) && cached >= 100) return cached;
  const bot = squad ? squad.getBot(k) : null;
  const sz = computeOrbWinSize(bot ? bot.scale : (k === 'pateeez-prime' ? loadConfig().orbScale || 1.0 : 0.85));
  botWinSizes.set(k, sz);
  return sz;
}

function applyBotWindowSize(botId = 'pateeez-prime', scale = 1.0) {
  const k = String(botId || 'pateeez-prime');
  const sz = computeOrbWinSize(scale);
  const prev = botWinSizes.get(k);
  botWinSizes.set(k, sz);
  if (k === 'pateeez-prime' && orbMediaOpen) return sz;
  const win = getBotWindow(k);
  if (!win || win.isDestroyed()) return sz;
  if (prev === sz) {
    const b = win.getBounds();
    if (b.width === sz && b.height === sz) return sz;
  }
  const c = getBotOrbCenter(k);
  moveWindowPreserveSize(win, Math.round(c.x - sz / 2), Math.round(c.y - sz / 2), sz, sz);
  return sz;
}

const orbSurfaceMap = new Map(); // botId -> { light, luma, lightRatio, bgRgb }

function sampleDipRingSurface(cx, cy, ringRadius = 78) {
  if (!winDaemon) return Promise.resolve({ luma: 30, r: 18, g: 22, b: 36 });
  try {
    const dipPt = { x: Math.round(cx || 0), y: Math.round(cy || 0) };
    const disp = screen.getDisplayNearestPoint(dipPt) || screen.getPrimaryDisplay();
    const sf = Number(disp?.scaleFactor) || 1;
    const physPt = typeof screen.dipToScreenPoint === 'function' ? screen.dipToScreenPoint(dipPt) : dipPt;
    const physR = Math.max(42, Math.round((ringRadius || 78) * sf));
    return winDaemon.sampleRingSurface(physPt.x, physPt.y, physR);
  } catch (_) {
    return Promise.resolve({ luma: 30, r: 18, g: 22, b: 36 });
  }
}

function probeOrbSurface(botId, cx, cy, force = false) {
  if (!winDaemon || isInGame) return;
  const k = String(botId || 'pateeez-prime');
  const isMiniClone = k.startsWith('anti-agent:');
  const win = isMiniClone ? (antiAgentClones.get(k.slice(11))?.win || null) : getBotWindow(k);
  if (!win || win.isDestroyed() || !win.isVisible()) return;
  const sz = isMiniClone ? 186 : getBotWindowSize(k);
  // Sample an 8-point perimeter ring just outside the floating stars so we read TRUE background RGB/luma around the orb!
  const ringR = Math.max(54, Math.round(sz * 0.44));
  sampleDipRingSurface(cx, cy, ringR).then(({ luma, r, g, b }) => {
    const prevObj = orbSurfaceMap.get(k);
    const prevLight = Boolean(orbLightMap.get(k));
    const isLight = prevLight ? luma >= 118 : luma >= 134;
    const lightRatio = Number(clamp((luma - 82) / 108, 0, 1).toFixed(3));
    const lumaDelta = prevObj ? Math.abs(prevObj.luma - luma) : 999;
    const rgbDelta = prevObj ? (Math.abs(prevObj.bgRgb[0] - r) + Math.abs(prevObj.bgRgb[1] - g) + Math.abs(prevObj.bgRgb[2] - b)) : 999;
    if (force || isLight !== prevLight || !prevObj || lumaDelta >= 8 || rgbDelta >= 22) {
      const surfacePayload = { light: isLight, luma, lightRatio, bgRgb: [r, g, b] };
      orbLightMap.set(k, isLight);
      orbSurfaceMap.set(k, surfacePayload);
      if (k === 'pateeez-prime') lastOrbLightSurface = isLight;
      const w = isMiniClone ? (antiAgentClones.get(k.slice(11))?.win || null) : getBotWindow(k);
      if (w && !w.isDestroyed()) {
        w.webContents.send('orb:surface', surfacePayload);
      }
    }
  }).catch(() => {});
}

async function askBotBackgroundVision(bot, prompt, { attachments = [], modelOverride = '', timeoutMs = 45000 } = {}) {
  const attach = Array.isArray(attachments) ? attachments.filter((p) => p && fs.existsSync(p)) : [];
  if (!bot || bot.isPrimary || bot.brain === 'gemini_web') {
    return await askBackgroundBrain(prompt, { attachments: attach, modelOverride, timeoutMs });
  }
  const cfg = loadConfig();
  const screenObj = attach.length ? { filePath: attach[0] } : null;
  try {
    if (bot.brain === 'claude_web' || bot.brain === 'chatgpt_web') {
      if (!webSquad) return { ok: false, error: 'Web Squad Bridge not ready.' };
      return await webSquad.sendAndWait(bot.brain, prompt, {
        attachments: attach,
        modelName: modelOverride || bot.selectedModel || '',
        timeoutMs,
      });
    }
    if (bot.brain === 'ollama') {
      const reply = await askLocalOllamaStream({
        baseUrl: bot.ollamaUrl || cfg.ollamaUrl || 'http://127.0.0.1:11434',
        modelId: modelOverride || bot.selectedModel || bot.ollamaModel || cfg.ollamaModel || '',
        systemPrefix: '',
        userText: prompt,
        screenObj,
        attachments: attach,
      });
      return { ok: Boolean(reply), reply };
    }
    if (bot.brain === 'api') {
      const prov = bot.apiProvider || cfg.apiProvider || 'openrouter';
      const key = bot.apiKey || (prov === 'gemini' ? cfg.geminiApiKey : cfg.openaiApiKey) || '';
      const model = modelOverride || bot.selectedModel || bot.apiModel || cfg.apiModel || (prov === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini');
      if (prov === 'gemini') {
        if (!key) return { ok: false, error: 'Missing Gemini API Key' };
        const reply = await askGeminiApiStream(key, '', prompt, screenObj, attach, model);
        return { ok: Boolean(reply), reply };
      }
      if (!key && !bot.apiBaseUrl) return { ok: false, error: 'Missing API Key' };
      const endpoint = resolveOpenAiEndpoint(prov, bot.apiBaseUrl || cfg.apiBaseUrl || '');
      const reply = await askOpenAiCompatStream({ endpoint, apiKey: key, modelId: model, systemPrefix: '', userText: prompt, screenObj, attachments: attach });
      return { ok: Boolean(reply), reply };
    }
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
  return { ok: false };
}

async function runSuperSmartObservation({ manual = false, botId = null } = {}) {
  if (!smartVision || !proactive || smartVision.busy) return { ok: false, skipped: true };
  const cfg = loadConfig();
  const targetId = String(botId || 'pateeez-prime');
  const bot = squad ? (squad.getBot(targetId) || squad.getBot('pateeez-prime')) : null;
  const effectiveBotId = bot ? bot.id : 'pateeez-prime';
  const isPrimaryBot = !bot || bot.isPrimary;
  const enabledForBot = bot ? Boolean(bot.smartVisionEnabled) : Boolean(cfg.smartVisionEnabled);
  const modelForBot = String((bot ? bot.smartVisionModel : '') || (isPrimaryBot ? cfg.smartVisionModel : '') || '').trim();

  if (!manual) {
    if (!enabledForBot || (bot && !bot.enabled)) return { ok: false, skipped: true };
    if (busyBotIds.has(effectiveBotId) || isInGame || isHudOpen || isDragging || orbMediaOpen || isZenActive || isToastVisible) {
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
    const delta = smartVision.hasScreenChanged(shot.base64, ctxKey, effectiveBotId);
    if (!manual && !delta.changed) {
      smartVision.getBotState(effectiveBotId).lastRunAt = Date.now();
      return { ok: false, skipped: true, reason: 'unchanged' };
    }

    if (manual) {
      if (isPrimaryBot && life) {
        life.playSequence([{ shape: 'scanning', hold: true, burst: true, stage: 'busy', holdPriority: 4 }], { priority: 4, tag: 'smart_scan' });
      } else {
        sendBotState(effectiveBotId, 'scanning', { durationMs: 0, burst: true });
      }
    }

    const prof = proactive.loadProfile();
    const id = getIdentity(prof);
    const botLabel = bot ? bot.name.toUpperCase() : id.botUpper;
    const soulHint = companionCore ? companionCore.getSilentPromptBlock(id.lang) : '';
    const prompt = smartVision.buildObservePrompt({
      profile: prof,
      bot,
      activeApp: cachedForegroundApp,
      windowTitle: cachedForegroundTitle,
      gameContext: cachedGameContext,
      soulHint,
    });

    const res = await askBotBackgroundVision(bot, prompt, {
      attachments: [shot.filePath],
      modelOverride: modelForBot,
      timeoutMs: 48000,
    });

    if (!res?.ok || !res.reply) {
      if (manual) {
        if (isPrimaryBot && life) life.onAiComplete('alert', { ok: false });
        else sendBotState(effectiveBotId, 'alert', { durationMs: 2800 });
        showWhisperToast({
          text: res?.error || (id.lang === 'en'
            ? `Super-Smart Vision for ${botLabel} could not reach its AI model right now. Check its Brain / Sign-In in Squad Settings!`
            : `Chế độ Siêu Thông Minh của ${botLabel} chưa kết nối được với Model AI. Bạn kiểm tra lại đăng nhập / Model trong Cài đặt → Đội ngũ nhé!`),
          state: 'alert',
          badge: `${botLabel} · LIVE`,
          anchorBotId: effectiveBotId,
          compact: true,
          dockSideEdge: isPrimaryBot,
          allowOverBar: true,
          durationMs: 7500,
        });
      }
      return { ok: false, error: res?.error || 'no_reply' };
    }

    const parsed = smartVision.parseResponse(res.reply, cachedForegroundApp);
    smartVision.markObserved(delta.fp, parsed.say, effectiveBotId);

    if (isPrimaryBot && life) {
      life.playSequence(
        [
          { shape: parsed.mood, ms: 6800, burst: true, stage: 'curious' },
          { shape: 'peek_cursor', ms: 2600, stage: 'curious' },
        ],
        { priority: 4, tag: 'smart_vision' }
      );
    } else {
      sendBotState(effectiveBotId, parsed.mood, { durationMs: 7500, burst: true });
    }

    if (parsed.say && !isInGame) {
      sendBotSfx(effectiveBotId, 'summon');
      showWhisperToast({
        text: parsed.say,
        state: parsed.mood,
        badge: `${botLabel} · LIVE`,
        anchorBotId: effectiveBotId,
        proactiveFlag: true,
        compact: true,
        speakNow: Boolean(cfg.proactiveSpeak),
        dockSideEdge: isPrimaryBot,
        allowOverBar: true,
        durationMs: 14000,
        approachCursor: false,
      });
    }
    return { ok: true, botId: effectiveBotId, mood: parsed.mood, say: parsed.say };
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
    'mệt': 'tired', 'hết lượt': 'tired', tired: 'tired',
    'logo gemini': 'logo_gemini', 'logo claude': 'logo_claude',
    'logo openai': 'logo_openai', 'logo chatgpt': 'logo_openai', 'logo ollama': 'logo_ollama',
  };
  if (!attachments.length && (lower === 'khoe logo' || lower === 'logo' || lower === 'brand logo')) {
    const activeList = squad ? squad.getActiveBots() : [{ id: 'pateeez-prime', brain: 'gemini_web' }];
    for (const b of activeList) {
      const sh = getBotBrandLogoShape(b);
      if (b.isPrimary && life) life.setManualShape(sh, { durationMs: 5200, burst: true });
      else sendBotState(b.id, sh, { durationMs: 5200, burst: true });
    }
    return {
      ok: true,
      state: getBotBrandLogoShape(activeList[0]),
      reply: isEn ? 'Brand logos deployed across the squad!' : 'Cả đội đã bật chế độ khoe logo hãng chính chủ!',
    };
  }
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

  // --- SUPER-INTELLIGENCE LAYER: ANTIGRAVITY CLI (`/agy`) & LIVE MCP TOOL LOOP ---
  const cfgNow = loadConfig();
  if (mcpHub && cfgNow.mcpEnabled !== false) {
    const explicitCmd = superAgent.parseExplicitCommand(text);
    if (explicitCmd?.kind === 'agy') {
      if (life) life.onAiThinking('calculating');
      else sendOrbState('calculating', { durationMs: 0, burst: true });
      if (hudWin && !hudWin.isDestroyed()) {
        hudWin.webContents.send('hud:status', {
          text: isEn ? '✦ Connecting directly to Antigravity...' : '✦ Đang gửi trực tiếp sang Antigravity...',
        });
      }
      // 1. Prefer live Antigravity desktop ConversationService (zero extra login, live expression sync & hidden chat!)
      let agyRes = null;
      if (antigravityLink && antigravityLink.enabled && antigravityLink.getPluginStatus().hasLiveLsSession) {
        const antiBotNow = squad ? squad.getAntigravityBot(false) : null;
        const liveRes = await antigravityLink.askAntigravityLive({
          prompt: explicitCmd.prompt,
          model: explicitCmd.agent ? 'gemini-4-carbon-medium' : (antiBotNow?.selectedModel || 'auto'),
          hiddenMode: explicitCmd.agent ? 'visible' : (cfgNow.antigravityHiddenMode || 'ephemeral'),
          botMeta: antiBotNow,
          onPartial: opts.onPartial || null,
          onProgress: (ev) => {
            if (ev.kind === 'tool' && hudWin && !hudWin.isDestroyed()) {
              hudWin.webContents.send('hud:status', { text: `✦ Antigravity: ${ev.tool}...` });
            } else if (ev.kind === 'status' && hudWin && !hudWin.isDestroyed()) {
              hudWin.webContents.send('hud:status', { text: ev.text });
            }
          },
        });
        if (!liveRes.fallbackCli) agyRes = liveRes;
      }
      // 2. Graceful fallback to `agy` CLI when Antigravity desktop session hasn't synced yet
      if (!agyRes) {
        const antiBotNow = squad ? squad.getAntigravityBot(false) : null;
        if (mcpHub.isQuotaUsageQuestion(explicitCmd.prompt)) {
          const uRes = await mcpHub.getAntigravityUsage({ lang: getCurrentLang(), botMeta: antiBotNow });
          if (uRes?.ok && uRes.reply) agyRes = uRes;
        }
        if (!agyRes) {
          agyRes = await mcpHub.runAntigravityMission({
            prompt: explicitCmd.prompt,
            agent: explicitCmd.agent || '',
            model: explicitCmd.agent ? 'gemini-4-carbon-medium' : (antiBotNow?.selectedModel || 'auto'),
            isHeavy: Boolean(explicitCmd.agent) || AntigravityNeuralLink.isHeavyOrToolPrompt(explicitCmd.prompt),
            botMeta: antiBotNow,
            lang: getCurrentLang(),
            onProgress: (ev) => {
              if (ev.kind === 'tool' && hudWin && !hudWin.isDestroyed()) {
                hudWin.webContents.send('hud:status', { text: `⚡ Antigravity: ${ev.tool}...` });
                sendOrbState('scanning', { durationMs: 2800 });
              } else if (ev.kind === 'text' && opts.onPartial) {
                opts.onPartial(ev.text);
              }
            },
          });
        }
      }
      if (life) life.onAiComplete(agyRes.ok ? 'spark' : 'alert', { ok: agyRes.ok });
      else sendOrbState(agyRes.ok ? 'spark' : 'alert', { durationMs: 3600, burst: true });
      return { ok: agyRes.ok, state: agyRes.ok ? 'spark' : 'alert', reply: agyRes.reply };
    }

    const shouldTryMcp = explicitCmd?.kind === 'mcp' || (cfgNow.mcpAutoRoute !== false && !attachments.length);
    if (shouldTryMcp) {
      const superRes = await superAgent.runSuperAgentLoop({
        userText: explicitCmd?.kind === 'mcp' ? explicitCmd.prompt : text,
        mcpHub,
        activeWindowTitle: cachedForegroundApp || '',
        forcedServer: explicitCmd?.kind === 'mcp' ? explicitCmd.serverHint : '',
        lang: isEn ? 'en' : 'vi',
        maxSteps: 4,
        onStep: (st) => {
          if (st.shape) sendOrbState(st.shape, { durationMs: 4200, burst: st.phase === 'call' });
          if (st.statusText && hudWin && !hudWin.isDestroyed()) {
            hudWin.webContents.send('hud:status', { text: st.statusText });
          }
        },
        askBrainFn: (stepPrompt) =>
          askGeminiBrain(stepPrompt, {
            withScreen: false,
            bubbleReply: false,
            attachments: [],
            voiceInput: false,
            onPartial: null,
          }),
      });
      if (superRes?.handled) {
        if (Array.isArray(superRes.images) && superRes.images.length) {
          openOrbMedia(superRes.images.map((fp) => ({ filePath: fp })));
        }
        if (life) life.onAiComplete(superRes.state || 'spark', { ok: superRes.ok });
        else sendOrbState(superRes.state || 'spark', { durationMs: 4200, burst: true });
        return {
          ok: superRes.ok,
          state: superRes.state || 'spark',
          reply: superRes.reply,
          images: superRes.images || [],
        };
      }
    }
  }

  // If user promoted Claude / ChatGPT / Antigravity to be the Primary Bot, delegate seamlessly to its native brain!
  const primeBotNow = squad ? squad.getBot('pateeez-prime') : null;
  if (primeBotNow && ['claude_web', 'chatgpt_web', 'antigravity'].includes(primeBotNow.brain)) {
    return await askCompanionBotBrain(primeBotNow, text, {
      attachments,
      withScreen: Boolean(opts.withScreen),
      bubbleReply: Boolean(opts.bubbleReply),
      onPartial: opts.onPartial || null,
    });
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

function commandPrimaryFlight(tx, ty, { fastMs = 1400, holdMs = 0 } = {}) {
  orbTarget.x = tx;
  orbTarget.y = ty;
  isThrown = false;
  setOrbEdgeDocked(false);
  const now = Date.now();
  if (fastMs > 0) fastFlyUntil = now + fastMs;
  if (holdMs > 0) speechHoldUntil = Math.max(speechHoldUntil, now + holdMs);
  const pBody = squadPhysics ? squadPhysics.get('pateeez-prime') : null;
  if (pBody) {
    pBody.tx = tx;
    pBody.ty = ty;
    pBody.thrown = false;
    pBody.docked = false;
    pBody.flyBy = null;
    if (fastMs > 0) pBody.fastFlyUntil = now + fastMs;
    if (holdMs > 0) pBody.speechHoldUntil = Math.max(pBody.speechHoldUntil || 0, now + holdMs);
  }
}

function getAllDisplayWorkAreas() {
  return screen.getAllDisplays().map((d) => d.workArea).filter(Boolean);
}

function getDisplayForRect(dipRect) {
  const all = screen.getAllDisplays();
  if (!all.length) return screen.getPrimaryDisplay();
  if (dipRect && Number.isFinite(dipRect.x) && Number.isFinite(dipRect.w) && dipRect.w > 0) {
    const cx = Math.round(dipRect.x + dipRect.w / 2);
    const cy = Math.round(dipRect.y + dipRect.h / 2);
    return screen.getDisplayNearestPoint({ x: cx, y: cy }) || screen.getPrimaryDisplay();
  }
  return screen.getDisplayNearestPoint(screen.getCursorScreenPoint()) || screen.getPrimaryDisplay();
}

function getBlockedDisplayIds() {
  const ids = new Set();
  if (fullscreenDisplayId != null) ids.add(fullscreenDisplayId);
  if (blockedGameDisplayId != null) ids.add(blockedGameDisplayId);
  return ids;
}

function isDisplayBlocked(disp) {
  if (!disp) return false;
  return getBlockedDisplayIds().has(disp.id);
}

function getSafeDisplays(excludeId = null) {
  const all = screen.getAllDisplays();
  const blocked = getBlockedDisplayIds();
  if (excludeId != null) blocked.add(excludeId);
  if (!blocked.size) return all;
  return all.filter((d) => !blocked.has(d.id));
}

function getBlockedDisplayRects() {
  const safe = getSafeDisplays();
  if (!safe.length) return []; // Single-monitor fallback has no alternate screen
  const blocked = getBlockedDisplayIds();
  if (!blocked.size) return [];
  return screen.getAllDisplays()
    .filter((d) => blocked.has(d.id) && d.bounds)
    .map((d) => d.bounds);
}

function getRoamWorkAreas() {
  const safe = getSafeDisplays();
  const list = safe.length ? safe : screen.getAllDisplays();
  return list.map((d) => d.workArea).filter(Boolean);
}

function getPreferredSafeDisplay() {
  const safe = getSafeDisplays();
  const hasBlocked = getBlockedDisplayIds().size > 0;
  if (hasBlocked && safe.length) {
    // Pick the largest free monitor when any monitor is gaming / fullscreen
    return [...safe].sort((a, b) => (b.workArea.width * b.workArea.height) - (a.workArea.width * a.workArea.height))[0];
  }
  const nearOrb = screen.getDisplayNearestPoint({ x: Math.round(orbPos.x), y: Math.round(orbPos.y) });
  if (nearOrb && !isDisplayBlocked(nearOrb)) return nearOrb;
  const nearCur = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  if (nearCur && !isDisplayBlocked(nearCur)) return nearCur;
  return safe[0] || screen.getPrimaryDisplay();
}

// Bulletproof Windows Per-Monitor DPI Move: prevents WS_POPUP windows from ballooning/stretching across 100% <-> 150% DPI monitors!
function moveWindowPreserveSize(win, x, y, width, height) {
  if (!win || win.isDestroyed()) return;
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.max(40, Math.round(width));
  const rh = Math.max(40, Math.round(height));
  if (!Number.isFinite(rx) || !Number.isFinite(ry) || !Number.isFinite(rw) || !Number.isFinite(rh)) return;
  // Skip redundant Win32 SetWindowPos calls when pixel coords & size haven't changed (zero micro-stutter!)
  if (win._lastMoveX === rx && win._lastMoveY === ry && win._lockedW === rw && win._lockedH === rh) return;
  try {
    const sizeChanged = win._lockedW !== rw || win._lockedH !== rh;
    if (sizeChanged) {
      win._lockedW = rw;
      win._lockedH = rh;
      win.setMinimumSize(rw, rh);
      win.setMaximumSize(rw, rh);
    }
    win._lastMoveX = rx;
    win._lastMoveY = ry;
    if (!sizeChanged) {
      // Fast pure-position move avoids Chromium WM_SIZE reflow when window size didn't change!
      win.setPosition(rx, ry, false);
    } else {
      win.setBounds({ x: rx, y: ry, width: rw, height: rh }, false);
    }
    // Check DPI scale-factor drift only when crossing between different monitors or resizing
    const curDispId = screen.getDisplayNearestPoint({ x: rx + (rw >> 1), y: ry + (rh >> 1) })?.id || 0;
    if (sizeChanged || win._lastDispId !== curDispId) {
      win._lastDispId = curDispId;
      const after = win.getBounds();
      if (Math.abs(after.width - rw) > 1 || Math.abs(after.height - rh) > 1) {
        win.setResizable(true);
        win.setBounds({ x: rx, y: ry, width: rw, height: rh }, false);
        win.setContentSize(rw, rh, false);
        win.setBounds({ x: rx, y: ry, width: rw, height: rh }, false);
        win.setResizable(false);
      }
    }
  } catch (_) {}
}

function computeSpeakingStagePos() {
  const disp = getPreferredSafeDisplay();
  const wa = (disp && disp.workArea) || { x: 0, y: 0, width: 1920, height: 1040 };
  const pt = screen.getCursorScreenPoint();
  const cursorOnSameDisp = pt.x >= wa.x && pt.x <= wa.x + wa.width && pt.y >= wa.y && pt.y <= wa.y + wa.height;
  // Jump out toward mid-screen (slightly offset right or left of center so speech bubble fits cleanly!)
  const preferLeft = cursorOnSameDisp && pt.x > wa.x + wa.width * 0.54;
  const rx = preferLeft ? 0.36 : 0.64;
  const ry = cursorOnSameDisp && pt.y > wa.y + wa.height * 0.56 ? 0.38 : 0.46;
  return {
    x: clamp(Math.round(wa.x + wa.width * rx), wa.x + 120, wa.x + wa.width - 120),
    y: clamp(Math.round(wa.y + wa.height * ry), wa.y + 120, wa.y + wa.height - 120),
  };
}

function syncVisibleToastsToOrbs() {
  if (isToastVisible && toastWin && !toastWin.isDestroyed() && toastWin.isVisible()) {
    const center = getBotOrbCenter(activeToastBotId || 'pateeez-prime');
    const pos = computeSpeechBubblePos(TOAST_W, TOAST_H, center);
    if (!Number.isFinite(lastToastBounds.x) || Math.abs(pos.x - lastToastBounds.x) >= 2 || Math.abs(pos.y - lastToastBounds.y) >= 2) {
      lastToastBounds.x = pos.x;
      lastToastBounds.y = pos.y;
      moveWindowPreserveSize(toastWin, pos.x, pos.y, TOAST_W, TOAST_H);
    }
    if (lastToastBounds.tailSide !== pos.tailSide) {
      lastToastBounds.tailSide = pos.tailSide;
      try { toastWin.webContents.send('toast:tail', { tailSide: pos.tailSide }); } catch (_) {}
    }
  }
  if (isToast2Visible && toastWin2 && !toastWin2.isDestroyed() && toastWin2.isVisible() && activeToast2BotId) {
    const center2 = getBotOrbCenter(activeToast2BotId);
    const pos2 = computeSpeechBubblePos(TOAST_W, TOAST_H, center2);
    if (!Number.isFinite(lastToast2Bounds.x) || Math.abs(pos2.x - lastToast2Bounds.x) >= 2 || Math.abs(pos2.y - lastToast2Bounds.y) >= 2) {
      lastToast2Bounds.x = pos2.x;
      lastToast2Bounds.y = pos2.y;
      moveWindowPreserveSize(toastWin2, pos2.x, pos2.y, TOAST_W, TOAST_H);
    }
    if (lastToast2Bounds.tailSide !== pos2.tailSide) {
      lastToast2Bounds.tailSide = pos2.tailSide;
      try { toastWin2.webContents.send('toast:tail', { tailSide: pos2.tailSide }); } catch (_) {}
    }
  }
}

function recoverOrbPosSafe() {
  const disp = screen.getPrimaryDisplay();
  const wa = (disp && disp.workArea) || { x: 0, y: 0, width: 1920, height: 1040 };
  orbPos.x = wa.x + wa.width - 96;
  orbPos.y = wa.y + wa.height - 108;
  orbTarget.x = orbPos.x;
  orbTarget.y = orbPos.y;
  orbVel.x = 0;
  orbVel.y = 0;
  isThrown = false;
  setOrbEdgeDocked(false);
  if (squadPhysics) {
    squadPhysics.setPrimaryPosition(orbPos.x, orbPos.y, orbPos.x, orbPos.y, 0, 0, { thrown: false, docked: false });
  }
}

function setOrbPosition(cx, cy) {
  if (!orbWin || orbWin.isDestroyed()) return;
  if (!Number.isFinite(cx) || !Number.isFinite(cy)) {
    recoverOrbPosSafe();
    cx = orbPos.x;
    cy = orbPos.y;
  }
  const sz = getBotWindowSize('pateeez-prime');
  const w = orbMediaOpen ? ORB_MEDIA_W : sz;
  const h = orbMediaOpen ? ORB_MEDIA_H : sz;
  const px = Math.round(cx - w / 2);
  const py = Math.round(cy - h / 2);
  if (!Number.isFinite(px) || !Number.isFinite(py)) return;
  moveWindowPreserveSize(orbWin, px, py, w, h);
}

function reassertTopmostWindows(forceElectronTopmost = false) {
  if (process.platform !== 'win32') return;
  if (isSnipping) return;
  if (isStealthHidden && !isHudOpen) return;
  const wins = [];
  const collect = (w) => {
    if (w && !w.isDestroyed() && w.isVisible()) {
      if (forceElectronTopmost) {
        try { w.setAlwaysOnTop(true, 'screen-saver'); } catch (_) {}
      }
      wins.push(w);
    }
  };
  collect(orbWin);
  for (const cw of companionWins.values()) collect(cw);
  for (const ac of antiAgentClones.values()) collect(ac?.win);
  collect(toastWin);
  collect(toastWin2);
  collect(hudWin);
  collect(snipWin);
  if (!wins.length || !winDaemon) return;
  const hwnds = wins.map(readHwndString).filter(Boolean);
  if (hwnds.length) {
    winDaemon.ensureTopmost(hwnds).catch(() => {});
  }
}

// =========================================================================
// PATEEEZ SQUAD RUNTIME: MULTI-ORB WINDOWS, STARLIGHT DATA STREAMS & PARALLEL BANTER
// =========================================================================
function getBotOrbCenter(botId) {
  if (!botId || botId === 'pateeez-prime') {
    return { x: orbPos.x, y: orbPos.y };
  }
  const b = squadPhysics ? squadPhysics.get(botId) : null;
  if (b && Number.isFinite(b.x) && Number.isFinite(b.y)) return { x: b.x, y: b.y };
  return { x: orbPos.x, y: orbPos.y };
}

function getBotWindow(botId) {
  if (!botId || botId === 'pateeez-prime') return orbWin;
  return companionWins.get(botId) || null;
}

function isQuotaLimitText(text = '') {
  return /\b429\b|rate.?limit|usage.?limit|quota|resource_exhausted|insufficient_quota|reached (?:your|the) .*limit|message limit|too many requests|limit resets|hết lượt|đạt giới hạn|chạm giới hạn|quá nhiều yêu cầu/i.test(
    String(text || '')
  );
}

function getEnrichedSquadSnapshot() {
  if (!squad) return null;
  const snap = squad.snapshot();
  const now = Date.now();
  snap.companions = (snap.companions || []).map((b) => {
    const t = botTiredMap.get(b.id);
    const isTired = Boolean(t && now < t.until);
    return { ...b, isTired, tiredUntil: isTired ? t.until : 0 };
  });
  return snap;
}

function broadcastSquadSnapshot() {
  if (!squad || !hudWin || hudWin.isDestroyed()) return;
  hudWin.webContents.send('hud:squad-updated', getEnrichedSquadSnapshot());
}

function markBotTired(botId, reason = '', cooldownMs = 45 * 60000) {
  const id = String(botId || 'pateeez-prime');
  const now = Date.now();
  botTiredMap.set(id, { until: now + cooldownMs, reason: String(reason || '').slice(0, 140), lastPulseAt: now });
  if (squadPhysics) squadPhysics.setBotTired(id, true);
  if (id === 'pateeez-prime' && life) {
    life.playSequence([{ shape: 'tired', ms: 6800, burst: true, stage: 'drowsy' }], { priority: 5, tag: 'quota_tired' });
  } else {
    sendBotState(id, 'tired', { durationMs: 6800, burst: true });
  }
  broadcastSquadSnapshot();
}

function clearBotTired(botId) {
  const id = String(botId || 'pateeez-prime');
  if (!botTiredMap.has(id)) return;
  botTiredMap.delete(id);
  if (squadPhysics) squadPhysics.setBotTired(id, false);
  broadcastSquadSnapshot();
}

function sendBotState(botId, shape, opts = {}) {
  if (!botId || botId === 'pateeez-prime') {
    sendOrbState(shape, opts);
    return;
  }
  const cw = companionWins.get(botId);
  if (cw && !cw.isDestroyed()) {
    cw.webContents.send('orb:state', { shape: shape || 'sphere', ...opts });
  }
}

function sendBotSfx(botId, kind) {
  const w = getBotWindow(botId);
  if (w && !w.isDestroyed()) w.webContents.send('orb:sfx', { kind });
}

function setCompanionPosition(botId, cx, cy) {
  const cw = companionWins.get(botId);
  if (!cw || cw.isDestroyed() || !Number.isFinite(cx) || !Number.isFinite(cy)) return;
  const sz = getBotWindowSize(botId);
  moveWindowPreserveSize(cw, Math.round(cx - sz / 2), Math.round(cy - sz / 2), sz, sz);
}

function pushBotConfigToWin(bot) {
  const cfg = loadConfig();
  const lang = getCurrentLang();
  const multi = squad ? squad.getActiveBots().length >= 2 : false;
  const scale = clamp(Number(bot.scale ?? (bot.isPrimary ? cfg.orbScale : 0.85)) || 1.0, 0.55, 1.50);
  applyBotWindowSize(bot.id, scale);
  const payload = {
    lang,
    palette: bot.palette || 'ice',
    customColor: bot.customColor || '#7dd3fc',
    orbSkin: bot.orbSkin || 'astra',
    avatarForm: bot.avatarForm || 'astra',
    sfxEnabled: cfg.sfxEnabled !== false,
    // Electron window itself scales cleanly (116px-300px) so internal orb canvas stays 1.0 with zero clipping!
    orbScale: 1.0,
    scatterStrength: cfg.scatterStrength || 1.0,
    botDisplayName: bot.name,
    showHoverTag: multi,
  };
  const w = getBotWindow(bot.id);
  if (w && !w.isDestroyed()) {
    w.webContents.send('orb:config', payload);
  }
}

function isFissionMode() {
  return Boolean(squad && squad.state.displayMode !== 'parallel');
}

function sendBotFissionFx(botId, payload) {
  const win = botId === 'pateeez-prime' ? orbWin : companionWins.get(botId);
  if (win && !win.isDestroyed()) {
    try { win.webContents.send('orb:fission', payload); } catch (_) {}
  }
}

function computeFissionTarget(slotIdx = 0, totalSlots = 1, excludeBotId = '') {
  const disp = screen.getDisplayNearestPoint({ x: Math.round(orbPos.x || 960), y: Math.round(orbPos.y || 540) }) || getPreferredSafeDisplay() || screen.getPrimaryDisplay();
  const wa = disp?.workArea || { x: 0, y: 0, width: 1920, height: 1040 };
  const px = Number.isFinite(orbPos.x) ? orbPos.x : wa.x + wa.width - 115;
  const py = Number.isFinite(orbPos.y) ? orbPos.y : wa.y + wa.height - 120;

  // Gather currently visible & reserved split targets so simultaneous clones NEVER pick the same spot!
  const occupied = [{ x: px, y: py }];
  for (const [bid, st] of fissionedBots.entries()) {
    if (bid === excludeBotId || st?.state === 'merging') continue;
    if (Number.isFinite(st?.tx) && Number.isFinite(st?.ty)) {
      occupied.push({ x: st.tx, y: st.ty });
    } else if (squadPhysics) {
      const b = squadPhysics.get(bid);
      if (b && !b.dormant) occupied.push({ x: b.tx || b.x, y: b.ty || b.y });
    }
  }

  // Speech bubbles extend horizontally (478px wide), so stagger clones along generous VERTICAL arc lanes!
  const inwardX = (px - wa.x) >= (wa.x + wa.width - px) ? -1 : 1;
  const openUp = (py - wa.y) >= (wa.y + wa.height - py);
  const vDir = openUp ? -1 : 1;
  const candidateOffsets = [
    { dx: inwardX * 92, dy: vDir * 242 },
    { dx: inwardX * 76, dy: -vDir * 242 },
    { dx: inwardX * 138, dy: vDir * 448 },
    { dx: inwardX * 124, dy: -vDir * 448 },
    { dx: inwardX * 226, dy: vDir * 140 },
    { dx: inwardX * 226, dy: -vDir * 140 },
  ];

  // Start checking from slotIdx so multi-bot splits fan out cleanly
  let best = null;
  let bestMinDist = -1;
  for (let i = 0; i < candidateOffsets.length; i++) {
    const off = candidateOffsets[(slotIdx + i) % candidateOffsets.length];
    const tx = clamp(Math.round(px + off.dx), wa.x + 92, wa.x + wa.width - 92);
    const ty = clamp(Math.round(py + off.dy), wa.y + 92, wa.y + wa.height - 92);
    let minD = Infinity;
    for (const o of occupied) {
      const d = Math.hypot(tx - o.x, ty - o.y);
      if (d < minD) minD = d;
    }
    if (minD >= 210) {
      return { x: tx, y: ty, angle: Math.atan2(ty - py, tx - px) };
    }
    if (minD > bestMinDist) {
      bestMinDist = minD;
      best = { x: tx, y: ty, angle: Math.atan2(ty - py, tx - px) };
    }
  }
  return best || {
    x: clamp(Math.round(px + inwardX * 120), wa.x + 92, wa.x + wa.width - 92),
    y: clamp(Math.round(py + vDir * 235), wa.y + 92, wa.y + wa.height - 92),
    angle: Math.atan2(vDir * 235, inwardX * 120),
  };
}

function materializeFissionBot(botId, { slotIdx = 0, totalSlots = 1, holdMs = 24000, showLogo = false, force = false } = {}) {
  return new Promise((resolve) => {
    if (!squad || !squadPhysics || botId === 'pateeez-prime') return resolve(false);
    if (!force && !isFissionMode()) return resolve(true);
    const bot = squad.getBot(botId);
    if (!bot || !bot.enabled) return resolve(false);

    const existing = fissionedBots.get(botId);
    if (existing && (existing.state === 'active' || existing.state === 'splitting')) {
      existing.autoMergeAt = Math.max(existing.autoMergeAt, Date.now() + holdMs);
      if (existing.state === 'splitting' && existing.promise) return existing.promise.then(() => resolve(true));
      return resolve(true);
    }

    let cw = companionWins.get(botId);
    if (!cw || cw.isDestroyed()) {
      syncSquadWindows();
      cw = companionWins.get(botId);
    }
    if (!cw || cw.isDestroyed()) return resolve(false);

    const primeBot = squad.getBot('pateeez-prime');
    const primeRgb = getBotAccentRgb(primeBot);
    const cloneRgb = getBotAccentRgb(bot);
    const activeSplitIdx = Math.max(slotIdx, fissionedBots.size);
    const target = computeFissionTarget(activeSplitIdx, Math.max(totalSlots, activeSplitIdx + 1), botId);
    const CHARGE_MS = 280;
    const FLIGHT_MS = 760;

    let finishSplit = () => {};
    const splitPromise = new Promise((res) => { finishSplit = res; });

    fissionedBots.set(botId, {
      state: 'splitting',
      spawnedAt: Date.now(),
      autoMergeAt: Date.now() + Math.max(7000, holdMs),
      tx: target.x,
      ty: target.y,
      promise: splitPromise,
    });

    // Phase 1 (0 -> 280ms): Prime Core Charge & Chromatic Harmonic Vibration!
    setOrbEdgeDocked(false);
    sendBotFissionFx('pateeez-prime', {
      kind: 'charge',
      angle: target.angle,
      colorRgb: cloneRgb,
      durationMs: CHARGE_MS + 40,
      sfx: slotIdx === 0 ? 'fission' : '',
    });

    // Phase 2 (280ms -> 1040ms): Dipole Mitosis Stretch + Clone Quantum Birth + Elastic Hourglass Plasma Tether!
    setTimeout(() => {
      if (!cw || cw.isDestroyed() || isStealthHidden) {
        finishSplit(false);
        return resolve(false);
      }
      const sx = orbPos.x;
      const sy = orbPos.y;
      const ang = Math.atan2(target.y - sy, target.x - sx);
      setCompanionPosition(botId, sx, sy);
      try { cw.webContents.send('orb:pause', { paused: false }); } catch (_) {}
      sendBotFissionFx(botId, { kind: 'split_child', angle: ang, colorRgb: cloneRgb, durationMs: FLIGHT_MS + 100 });
      try { cw.showInactive(); } catch (_) {}
      reassertTopmostWindows();

      sendBotFissionFx('pateeez-prime', { kind: 'split_host', angle: ang, colorRgb: cloneRgb, durationMs: FLIGHT_MS });
      fireStarlightStreams([
        {
          type: 'mitosis',
          x0: sx,
          y0: sy,
          x1: target.x,
          y1: target.y,
          colorFrom: primeRgb,
          colorTo: cloneRgb,
          durationMs: FLIGHT_MS,
        },
      ]);
      squadPhysics.startFissionFlight(botId, {
        mode: 'split',
        sx,
        sy,
        ex: target.x,
        ey: target.y,
        dur: FLIGHT_MS,
        holdMs: Math.max(10000, holdMs),
      });

      setTimeout(() => {
        const st = fissionedBots.get(botId);
        if (st && st.state === 'splitting') {
          st.state = 'active';
          st.promise = null;
        }
        if (showLogo) {
          sendBotState(botId, getBotBrandLogoShape(bot), { durationMs: 3600, burst: true });
        }
        finishSplit(true);
        resolve(true);
      }, FLIGHT_MS + 20);
    }, CHARGE_MS);
  });
}

async function ensureBotSplitForSpeech(botId, { holdMs = 28000, showLogo = false } = {}) {
  if (!botId || botId === 'pateeez-prime' || !isFissionMode() || isStealthHidden) return true;
  return await materializeFissionBot(botId, { slotIdx: 0, totalSlots: 1, holdMs, showLogo });
}

function recallFissionBot(botId) {
  if (!squad || !squadPhysics || botId === 'pateeez-prime') return false;
  const cw = companionWins.get(botId);
  if (!cw || cw.isDestroyed() || !cw.isVisible()) {
    fissionedBots.delete(botId);
    squadPhysics.setDormant(botId, true);
    return false;
  }
  const st = fissionedBots.get(botId);
  if (st && st.state === 'merging') return false;
  fissionedBots.set(botId, { state: 'merging', spawnedAt: st?.spawnedAt || Date.now(), autoMergeAt: 0 });

  const bot = squad.getBot(botId);
  const primeBot = squad.getBot('pateeez-prime');
  const cloneRgb = getBotAccentRgb(bot);
  const primeRgb = getBotAccentRgb(primeBot);
  const cur = getBotOrbCenter(botId);
  const ang = Math.atan2(orbPos.y - cur.y, orbPos.x - cur.x);

  sendBotFissionFx(botId, { kind: 'merge_child', angle: ang, colorRgb: cloneRgb, durationMs: 540 });
  fireStarlightStreams([
    {
      type: 'fusion',
      x0: cur.x,
      y0: cur.y,
      x1: orbPos.x,
      y1: orbPos.y,
      colorFrom: cloneRgb,
      colorTo: primeRgb,
      durationMs: 560,
    },
  ]);
  squadPhysics.startFissionFlight(botId, {
    mode: 'merge',
    sx: cur.x,
    sy: cur.y,
    ex: orbPos.x,
    ey: orbPos.y,
    dur: 520,
  });
  return true;
}

function recallAllFissionBots() {
  if (!squad) return 0;
  let count = 0;
  for (const b of squad.getActiveBots()) {
    if (b.isPrimary) continue;
    if (recallFissionBot(b.id)) count += 1;
  }
  return count;
}

// =========================================================================
// ANTIGRAVITY EXCLUSIVE MINI-AGENT FISSION ENGINE (8 AA ARCH v3.0 AGENTS)
// Splits lightweight click-through hologram mini-orbs directly out of the
// ANTIGRAVITY orb whenever Antigravity runs matching CAD/3D/Code/Render/QA/etc.
// =========================================================================
function getAntigravityHostId() {
  if (!squad) return null;
  const ab = squad.getAntigravityBot(true);
  return ab ? ab.id : null;
}

function getAntigravityHostRgb(hostId) {
  const bot = squad && hostId ? squad.getBot(hostId) : null;
  return bot ? getBotAccentRgb(bot) : '167, 139, 250';
}

function setAntiAgentPosition(clone, cx, cy) {
  if (!clone || !clone.win || clone.win.isDestroyed()) return;
  if (!Number.isFinite(cx) || !Number.isFinite(cy)) return;
  const half = Math.round((clone.size || 184) / 2);
  clone.x = cx;
  clone.y = cy;
  try {
    clone.win.setPosition(Math.round(cx - half), Math.round(cy - half));
  } catch (_) {}
}

function computeAntiAgentOrbitTarget(slotIdx, hostCenter, hostId) {
  const disp = screen.getDisplayNearestPoint({ x: Math.round(hostCenter.x), y: Math.round(hostCenter.y) }) || screen.getPrimaryDisplay();
  const wa = disp?.workArea || { x: 0, y: 0, width: 1920, height: 1040 };
  const margin = 96;
  const nearRight = hostCenter.x > wa.x + wa.width * 0.56;
  const nearBottom = hostCenter.y > wa.y + wa.height * 0.62;
  const nearTop = hostCenter.y < wa.y + wa.height * 0.32;

  const hSign = nearRight ? -1 : 1;
  const vSign = nearBottom ? -1 : nearTop ? 1 : -1;
  // Staggered orbital arc around ANTIGRAVITY orb (guaranteed non-overlapping with host & siblings!)
  const presets = [
    { dx: hSign * 144, dy: vSign * 86 },
    { dx: hSign * 64,  dy: vSign * 168 },
    { dx: hSign * 178, dy: -vSign * 72 },
    { dx: -hSign * 136, dy: vSign * 110 },
  ];
  const base = presets[slotIdx % presets.length];
  let tx = clamp(hostCenter.x + base.dx, wa.x + margin, wa.x + wa.width - margin);
  let ty = clamp(hostCenter.y + base.dy, wa.y + margin, wa.y + wa.height - margin);

  // De-collide against active sibling mini-agents and host orb
  for (let pass = 0; pass < 3; pass++) {
    for (const other of antiAgentClones.values()) {
      if (!other || other.state === 'hidden' || other.state === 'merging') continue;
      const ox = Number.isFinite(other.tx) ? other.tx : other.x;
      const oy = Number.isFinite(other.ty) ? other.ty : other.y;
      if (!Number.isFinite(ox) || !Number.isFinite(oy)) continue;
      const dist = Math.hypot(tx - ox, ty - oy);
      if (dist < 134) {
        const ang = dist > 1 ? Math.atan2(ty - oy, tx - ox) : (slotIdx * 1.3 + 0.6);
        tx = clamp(ox + Math.cos(ang) * 140, wa.x + margin, wa.x + wa.width - margin);
        ty = clamp(oy + Math.sin(ang) * 140, wa.y + margin, wa.y + wa.height - margin);
      }
    }
    const dh = Math.hypot(tx - hostCenter.x, ty - hostCenter.y);
    if (dh < 136) {
      const ang = dh > 1 ? Math.atan2(ty - hostCenter.y, tx - hostCenter.x) : (hSign < 0 ? Math.PI * 0.78 : -Math.PI * 0.22);
      tx = clamp(hostCenter.x + Math.cos(ang) * 146, wa.x + margin, wa.x + wa.width - margin);
      ty = clamp(hostCenter.y + Math.sin(ang) * 146, wa.y + margin, wa.y + wa.height - margin);
    }
  }

  return { x: Math.round(tx), y: Math.round(ty), angle: Math.atan2(ty - hostCenter.y, tx - hostCenter.x), hostId };
}

function pushAntiAgentConfig(clone) {
  if (!clone || !clone.win || clone.win.isDestroyed()) return;
  const cfg = loadConfig();
  const ag = clone.agent || {};
  try {
    clone.win.webContents.send('orb:config', {
      lang: getCurrentLang(),
      palette: ag.palette || 'custom',
      customColor: ag.hex || '#818cf8',
      orbSkin: ag.orbSkin || 'jarvis',
      avatarForm: ag.avatarForm || 'astra',
      orbScale: 0.78,
      scatterStrength: 0.85,
      sfxEnabled: false,
      botDisplayName: clone.badgeText || ag.shortName || 'AA AGENT',
      showHoverTag: true,
      pinBadge: true,
    });
    const initSurf = orbSurfaceMap.get('pateeez-prime') || { light: Boolean(lastOrbLightSurface) };
    clone.win.webContents.send('orb:surface', initSurf);
    clone.win.webContents.send('orb:zen', { zen: Boolean(isZenActive) });
    clone.win.webContents.send('orb:state', {
      shape: clone.shape || ag.shape || 'agent_arch',
      durationMs: 0,
      burst: true,
      badgeText: clone.badgeText || ag.shortName || 'AA AGENT',
    });
  } catch (_) {}
}

function ensureAntiAgentClone(agentId, agent, startX, startY, slotIdx, shape, badgeText) {
  let clone = antiAgentClones.get(agentId);
  if (clone && clone.win && !clone.win.isDestroyed()) {
    clone.agent = agent;
    clone.shape = shape || agent.shape || 'agent_arch';
    clone.badgeText = badgeText || agent.shortName || agentId;
    clone.lastActiveAt = Date.now();
    return clone;
  }
  const sz = 186;
  const win = new BrowserWindow({
    title: '',
    x: Math.round(startX - sz / 2),
    y: Math.round(startY - sz / 2),
    width: sz,
    height: sz,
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
    focusable: false,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.setTitle('');
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  // Click-through hologram so Antigravity mini-agents NEVER block clicks in AutoCAD / SketchUp / VS Code!
  try { win.setIgnoreMouseEvents(true); } catch (_) {}

  clone = {
    win,
    agentId,
    agent,
    slotIdx,
    state: 'loading',
    loaded: false,
    x: startX,
    y: startY,
    tx: startX,
    ty: startY,
    size: sz,
    shape: shape || agent.shape || 'agent_arch',
    badgeText: badgeText || agent.shortName || agentId,
    lastActiveAt: Date.now(),
    animTimer: null,
    idleTimer: null,
    pendingSplitFn: null,
  };
  antiAgentClones.set(agentId, clone);

  win.loadFile(path.join(__dirname, 'orb.html'), { query: { botId: `anti-agent-${agentId}`, lite: '1' } });
  win.webContents.on('did-finish-load', () => {
    clone.loaded = true;
    hardenWindowsNative([win]);
    pushAntiAgentConfig(clone);
    if (typeof clone.pendingSplitFn === 'function') {
      const fn = clone.pendingSplitFn;
      clone.pendingSplitFn = null;
      fn();
    }
  });
  return clone;
}

function animateAntiAgentFlight(clone, sx, sy, ex, ey, durMs, onDone) {
  if (!clone) return;
  if (clone.animTimer) {
    clearInterval(clone.animTimer);
    clone.animTimer = null;
  }
  const t0 = Date.now();
  const dx = ex - sx;
  const dy = ey - sy;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;
  const curveAmp = Math.min(34, dist * 0.16) * (clone.slotIdx % 2 === 0 ? 1 : -1);

  clone.animTimer = setInterval(() => {
    if (!clone.win || clone.win.isDestroyed()) {
      clearInterval(clone.animTimer);
      clone.animTimer = null;
      return;
    }
    const p = Math.min(1, (Date.now() - t0) / Math.max(120, durMs));
    const ease = 1 - Math.pow(1 - p, 3);
    const arc = Math.sin(p * Math.PI) * curveAmp;
    const cx = sx + dx * ease + nx * arc;
    const cy = sy + dy * ease + ny * arc;
    setAntiAgentPosition(clone, cx, cy);
    if (p >= 1) {
      clearInterval(clone.animTimer);
      clone.animTimer = null;
      if (typeof onDone === 'function') onDone();
    }
  }, 16);
}

function startAntiAgentOrbitBob(clone) {
  if (!clone || !clone.win || clone.win.isDestroyed()) return;
  if (clone.animTimer) clearInterval(clone.animTimer);
  const baseTx = clone.tx;
  const baseTy = clone.ty;
  const phase0 = clone.slotIdx * 2.1;
  const t0 = Date.now();
  clone.animTimer = setInterval(() => {
    if (!clone.win || clone.win.isDestroyed() || clone.state !== 'active') {
      clearInterval(clone.animTimer);
      clone.animTimer = null;
      return;
    }
    const sec = (Date.now() - t0) / 1000;
    const bx = baseTx + Math.cos(sec * 1.15 + phase0) * 5.5;
    const by = baseTy + Math.sin(sec * 1.65 + phase0) * 6.5;
    setAntiAgentPosition(clone, bx, by);
  }, 45);
}

async function spawnAntigravityAgentClone({ agentId, agent, shape, statusText } = {}) {
  if (!agentId || !agent || isInGame || isStealthHidden) return false;
  const cfg = loadConfig();
  if (cfg.antigravityExprSync === false) return false;

  const hostId = getAntigravityHostId();
  if (!hostId) return false;
  clearTimeout(antiAgentRecallTimer);

  // If ANTIGRAVITY is currently a dormant companion bot in Fission mode, split ANTIGRAVITY itself first!
  if (hostId !== 'pateeez-prime' && isFissionMode() && !fissionedBots.has(hostId)) {
    await materializeFissionBot(hostId, { slotIdx: 0, totalSlots: 1, holdMs: 65000, showLogo: false }).catch(() => {});
  }

  const hostCenter = getBotOrbCenter(hostId);
  const hostRgb = getAntigravityHostRgb(hostId);
  const agentRgb = agent.rgb || '129, 140, 248';
  const cleanStatus = String(statusText || agent.defaultAction || '').trim().slice(0, 16);
  const badgeText = cleanStatus ? `${agent.shortName} · ${cleanStatus}` : agent.shortName;
  const targetShape = shape || agent.shape || 'agent_arch';

  const existing = antiAgentClones.get(agentId);
  if (existing && existing.win && !existing.win.isDestroyed() && (existing.state === 'active' || existing.state === 'splitting')) {
    existing.shape = targetShape;
    existing.badgeText = badgeText;
    existing.lastActiveAt = Date.now();
    clearTimeout(existing.idleTimer);
    existing.idleTimer = setTimeout(() => recallSingleAntiAgentClone(agentId, { immediate: false }), 34000);
    try {
      existing.win.webContents.send('orb:state', { shape: targetShape, durationMs: 0, burst: true, badgeText });
    } catch (_) {}
    // Pulse a quick starlight data link from ANTIGRAVITY host -> active mini-agent
    fireStarlightStreams([
      {
        type: 'stream',
        x0: hostCenter.x,
        y0: hostCenter.y,
        x1: existing.x,
        y1: existing.y,
        colorFrom: hostRgb,
        colorTo: agentRgb,
        durationMs: 520,
      },
    ]);
    return true;
  }

  // Cap concurrent mini-agent clones at MAX_ANTI_AGENT_CLONES (3): recycle oldest if full
  const liveEntries = Array.from(antiAgentClones.values()).filter((c) => c.state === 'active' || c.state === 'splitting');
  if (liveEntries.length >= MAX_ANTI_AGENT_CLONES) {
    liveEntries.sort((a, b) => (a.lastActiveAt || 0) - (b.lastActiveAt || 0));
    recallSingleAntiAgentClone(liveEntries[0].agentId, { immediate: true });
  }

  // Pick first free orbital slot 0..2
  const usedSlots = new Set(
    Array.from(antiAgentClones.values())
      .filter((c) => c.state === 'active' || c.state === 'splitting')
      .map((c) => c.slotIdx)
  );
  let slotIdx = 0;
  while (usedSlots.has(slotIdx) && slotIdx < 4) slotIdx += 1;

  const target = computeAntiAgentOrbitTarget(slotIdx, hostCenter, hostId);
  const clone = ensureAntiAgentClone(agentId, agent, hostCenter.x, hostCenter.y, slotIdx, targetShape, badgeText);
  clone.slotIdx = slotIdx;
  clone.tx = target.x;
  clone.ty = target.y;
  clone.shape = targetShape;
  clone.badgeText = badgeText;
  clone.lastActiveAt = Date.now();
  clearTimeout(clone.idleTimer);
  clone.idleTimer = setTimeout(() => recallSingleAntiAgentClone(agentId, { immediate: false }), 34000);

  const launchSplit = () => {
    if (!clone.win || clone.win.isDestroyed() || isStealthHidden || isInGame) return;
    clone.state = 'splitting';
    const hc = getBotOrbCenter(hostId);
    const ang = Math.atan2(clone.ty - hc.y, clone.tx - hc.x);
    const FLIGHT_MS = 580;

    setAntiAgentPosition(clone, hc.x, hc.y);
    pushAntiAgentConfig(clone);
    try {
      clone.win.webContents.send('orb:pause', { paused: false });
      clone.win.webContents.send('orb:fission', { kind: 'split_child', angle: ang, colorRgb: agentRgb, durationMs: FLIGHT_MS + 90 });
      clone.win.showInactive();
    } catch (_) {}
    reassertTopmostWindows();

    sendBotFissionFx(hostId, { kind: 'split_host', angle: ang, colorRgb: agentRgb, durationMs: FLIGHT_MS, sfx: slotIdx === 0 ? 'fission' : '' });
    fireStarlightStreams([
      {
        type: 'mitosis',
        x0: hc.x,
        y0: hc.y,
        x1: clone.tx,
        y1: clone.ty,
        colorFrom: hostRgb,
        colorTo: agentRgb,
        durationMs: FLIGHT_MS,
      },
    ]);

    animateAntiAgentFlight(clone, hc.x, hc.y, clone.tx, clone.ty, FLIGHT_MS, () => {
      if (clone.state !== 'splitting') return;
      clone.state = 'active';
      probeOrbSurface(`anti-agent:${agentId}`, clone.tx, clone.ty, true);
      try {
        clone.win.webContents.send('orb:state', { shape: clone.shape, durationMs: 0, burst: true, badgeText: clone.badgeText });
      } catch (_) {}
      startAntiAgentOrbitBob(clone);
    });
  };

  if (clone.loaded) {
    launchSplit();
  } else {
    clone.pendingSplitFn = launchSplit;
  }
  return true;
}

function recallSingleAntiAgentClone(agentId, { immediate = false, hadError = false } = {}) {
  const clone = antiAgentClones.get(agentId);
  if (!clone || clone.state === 'hidden' || clone.state === 'merging') return false;
  clearTimeout(clone.idleTimer);
  clone.pendingSplitFn = null;

  if (!clone.win || clone.win.isDestroyed() || !clone.win.isVisible()) {
    if (clone.animTimer) clearInterval(clone.animTimer);
    clone.animTimer = null;
    clone.state = 'hidden';
    return false;
  }

  clone.state = 'merging';
  if (clone.animTimer) {
    clearInterval(clone.animTimer);
    clone.animTimer = null;
  }

  const hostId = getAntigravityHostId() || 'pateeez-prime';
  const hc = getBotOrbCenter(hostId);
  const hostRgb = getAntigravityHostRgb(hostId);
  const agentRgb = clone.agent?.rgb || '129, 140, 248';
  const ang = Math.atan2(hc.y - clone.y, hc.x - clone.x);

  if (immediate) {
    try {
      clone.win.webContents.send('orb:pause', { paused: true });
      clone.win.hide();
    } catch (_) {}
    clone.state = 'hidden';
    return true;
  }

  try {
    clone.win.webContents.send('orb:fission', { kind: 'merge_child', angle: ang, colorRgb: agentRgb, durationMs: 460 });
  } catch (_) {}
  fireStarlightStreams([
    {
      type: 'fusion',
      x0: clone.x,
      y0: clone.y,
      x1: hc.x,
      y1: hc.y,
      colorFrom: agentRgb,
      colorTo: hostRgb,
      durationMs: 480,
    },
  ]);

  animateAntiAgentFlight(clone, clone.x, clone.y, hc.x, hc.y, 460, () => {
    try {
      clone.win.webContents.send('orb:pause', { paused: true });
      clone.win.hide();
    } catch (_) {}
    clone.state = 'hidden';
    sendBotFissionFx(hostId, { kind: 'merge_host', angle: ang + Math.PI, colorRgb: agentRgb, durationMs: 360, sfx: hadError ? '' : 'fusion' });
  });
  return true;
}

function recallAntigravityAgentClones({ immediate = false, hadError = false, isHeavy = false } = {}) {
  clearTimeout(antiAgentRecallTimer);
  const active = Array.from(antiAgentClones.values()).filter((c) => c.state === 'active' || c.state === 'splitting');
  if (!active.length) return 0;

  if (immediate) {
    let n = 0;
    for (const c of active) {
      if (recallSingleAntiAgentClone(c.agentId, { immediate: true, hadError })) n += 1;
    }
    return n;
  }

  // Brief celebratory shimmer (spark/trophy or sweat on error) before fusing smoothly back into ANTIGRAVITY!
  const finishShape = hadError ? 'sweat' : (isHeavy ? 'trophy' : 'spark');
  for (const c of active) {
    try {
      if (c.win && !c.win.isDestroyed()) {
        c.win.webContents.send('orb:state', {
          shape: finishShape,
          durationMs: 0,
          burst: true,
          badgeText: hadError ? `${c.agent.shortName} · Lỗi` : `${c.agent.shortName} · Xong ✓`,
        });
      }
    } catch (_) {}
  }

  antiAgentRecallTimer = setTimeout(() => {
    for (const c of active) {
      recallSingleAntiAgentClone(c.agentId, { immediate: false, hadError });
    }
  }, 950);
  return active.length;
}

function destroyAntigravityAgentClones() {
  clearTimeout(antiAgentRecallTimer);
  for (const c of antiAgentClones.values()) {
    clearTimeout(c.idleTimer);
    if (c.animTimer) clearInterval(c.animTimer);
    try { if (c.win && !c.win.isDestroyed()) c.win.destroy(); } catch (_) {}
  }
  antiAgentClones.clear();
}

function syncSquadWindows() {
  if (!squad || !squadPhysics) return;
  const disp = screen.getPrimaryDisplay();
  const wa = (disp && disp.workArea) || { x: 0, y: 0, width: 1920, height: 1040 };
  const activeBots = squad.getActiveBots();
  const fissionOn = isFissionMode();
  squadPhysics.syncActiveBots(activeBots, wa);
  squadPhysics.setPrimaryPosition(orbPos.x, orbPos.y, orbTarget.x, orbTarget.y, orbVel.x, orbVel.y, {
    dragging: isDragging,
    thrown: isThrown,
    docked: isOrbEdgeDocked,
  });

  const activeNonPrimaryIds = new Set(activeBots.filter((b) => !b.isPrimary).map((b) => b.id));
  for (const [id, win] of Array.from(companionWins.entries())) {
    if (!activeNonPrimaryIds.has(id)) {
      try { if (win && !win.isDestroyed()) win.destroy(); } catch (_) {}
      companionWins.delete(id);
      companionEdgeDockedMap.delete(id);
      fissionedBots.delete(id);
    }
  }

  for (const bot of activeBots) {
    if (bot.isPrimary) {
      pushBotConfigToWin(bot);
      continue;
    }
    const body = squadPhysics.get(bot.id);
    const existing = companionWins.get(bot.id);
    const isMaterialized = fissionedBots.has(bot.id);
    if (existing && !existing.isDestroyed()) {
      pushBotConfigToWin(bot);
      if (fissionOn && !isMaterialized) {
        squadPhysics.setDormant(bot.id, true);
        try { existing.webContents.send('orb:pause', { paused: true }); } catch (_) {}
        if (existing.isVisible()) {
          try { existing.hide(); } catch (_) {}
        }
      } else if (!fissionOn) {
        squadPhysics.setDormant(bot.id, false);
        try { existing.webContents.send('orb:pause', { paused: isStealthHidden }); } catch (_) {}
        if (!isStealthHidden && !existing.isVisible()) {
          try { existing.showInactive(); } catch (_) {}
        }
      }
      continue;
    }
    const sz = computeOrbWinSize(bot.scale || 0.85);
    botWinSizes.set(bot.id, sz);
    const startX = Math.round((body ? body.x : wa.x + wa.width - 108) - sz / 2);
    const startY = Math.round((body ? body.y : wa.y + wa.height - 240) - sz / 2);
    const showInitially = !isInGame && !fissionOn;
    if (fissionOn) squadPhysics.setDormant(bot.id, true);
    const cw = new BrowserWindow({
      title: '',
      x: startX,
      y: startY,
      width: sz,
      height: sz,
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
      focusable: false,
      show: showInitially,
      backgroundColor: '#00000000',
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    cw.setTitle('');
    cw.setAlwaysOnTop(true, 'screen-saver');
    cw.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    cw.loadFile(path.join(__dirname, 'orb.html'), { query: { botId: bot.id, lite: '1' } });
    cw.webContents.on('did-finish-load', () => {
      hardenWindowsNative([cw]);
      pushBotConfigToWin(bot);
      cw.webContents.send('orb:surface', { light: Boolean(orbLightMap.get(bot.id) ?? lastOrbLightSurface) });
      if (isFissionMode() && !fissionedBots.has(bot.id)) {
        cw.webContents.send('orb:pause', { paused: true });
      } else {
        cw.webContents.send('orb:state', { shape: getBotBrandLogoShape(bot), durationMs: 3200, burst: true });
        const bNow = squadPhysics ? squadPhysics.get(bot.id) : null;
        if (bNow) setTimeout(() => probeOrbSurface(bot.id, bNow.x, bNow.y, true), 260);
        if (isInGame) cw.webContents.send('orb:pause', { paused: true });
      }
      reassertTopmostWindows();
    });
    companionWins.set(bot.id, cw);
  }

  // Close unused Claude/ChatGPT tabs in shared Chrome when no active bot uses them
  if (webSquad) {
    const neededBrains = new Set(activeBots.map((b) => b.brain));
    webSquad.closeUnusedTabs(neededBrains).catch(() => {});
  }

  if (hudWin && !hudWin.isDestroyed()) {
    if (isHudOpen) applyHudBounds(currentHudMode);
    hudWin.webContents.send('hud:squad-updated', getEnrichedSquadSnapshot());
  }
}

function ensureStreamWin(disp) {
  const b = (disp && disp.bounds) || { x: 0, y: 0, width: 1920, height: 1080 };
  if (streamWin && !streamWin.isDestroyed()) {
    streamWin.setBounds(b, false);
    return streamWin;
  }
  streamWin = new BrowserWindow({
    title: '',
    x: b.x,
    y: b.y,
    width: b.width,
    height: b.height,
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
    focusable: false,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  streamWin.setIgnoreMouseEvents(true);
  streamWin.setAlwaysOnTop(true, 'screen-saver');
  streamWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  streamWin.loadFile(path.join(__dirname, 'stream.html'));
  return streamWin;
}

function fireStarlightStreams(beams = []) {
  if (!Array.isArray(beams) || !beams.length || isInGame) return;
  const isCriticalFx = beams.some((b) => ['mitosis', 'fusion', 'ptt_pulse', 'ptt_launch'].includes(b?.type));
  if (!isCriticalFx && squad && squad.state.streamsEnabled === false) return;
  const refPt = { x: Math.round(beams[0].x1 || orbPos.x), y: Math.round(beams[0].y1 || orbPos.y) };
  const disp = screen.getDisplayNearestPoint(refPt) || screen.getPrimaryDisplay();
  const ox = disp.bounds.x || 0;
  const oy = disp.bounds.y || 0;
  const win = ensureStreamWin(disp);
  const localBeams = beams.map((bm) => ({
    ...bm,
    x0: Math.round((bm.x0 || 0) - ox),
    y0: Math.round((bm.y0 || 0) - oy),
    x1: Math.round((bm.x1 || 0) - ox),
    y1: Math.round((bm.y1 || 0) - oy),
  }));
  const dispatch = () => {
    if (!win || win.isDestroyed()) return;
    win.showInactive();
    win.webContents.send('stream:fire', { beams: localBeams });
    clearTimeout(streamHideTimer);
    streamHideTimer = setTimeout(() => {
      if (streamWin && !streamWin.isDestroyed()) streamWin.hide();
    }, 3000);
  };
  if (win.webContents.isLoading()) {
    win.webContents.once('did-finish-load', dispatch);
  } else {
    dispatch();
  }
}

function fireHudToBotsStream(botIds = []) {
  if (!botIds.length) return;
  const hudB = hudWin && !hudWin.isDestroyed() && hudWin.isVisible()
    ? hudWin.getBounds()
    : computeBottomCenterHudBounds('bar');
  const sx = hudB.x + hudB.width - 54;
  const sy = hudB.y + hudB.height - 28;
  const beams = [];
  botIds.forEach((id, idx) => {
    const bot = squad ? squad.getBot(id) : null;
    const dst = getBotOrbCenter(id);
    const rgb = getBotAccentRgb(bot);
    beams.push({
      x0: sx,
      y0: sy,
      x1: dst.x,
      y1: dst.y,
      colorFrom: '224, 242, 254',
      colorTo: rgb,
      durationMs: 1120 + idx * 90,
      delayMs: idx * 85,
      arcSign: idx % 2 === 0 ? -1 : 1,
    });
    if (id !== 'pateeez-prime') {
      setTimeout(() => sendBotState(id, 'thinking', { durationMs: 0, burst: false }), 720 + idx * 85);
    }
  });
  fireStarlightStreams(beams);
}

function fireBotToBotStream(fromId, toId) {
  const fromBot = squad ? squad.getBot(fromId) : null;
  const toBot = squad ? squad.getBot(toId) : null;
  const src = getBotOrbCenter(fromId);
  const dst = getBotOrbCenter(toId);
  if (Math.hypot(dst.x - src.x, dst.y - src.y) < 30) return;
  fireStarlightStreams([
    {
      x0: src.x,
      y0: src.y,
      x1: dst.x,
      y1: dst.y,
      colorFrom: getBotAccentRgb(fromBot),
      colorTo: getBotAccentRgb(toBot),
      durationMs: 860,
      arcSign: src.y >= dst.y ? -1 : 1,
    },
  ]);
}

function ensureToastWin2() {
  if (toastWin2 && !toastWin2.isDestroyed()) return toastWin2;
  toastWin2 = new BrowserWindow({
    title: '',
    x: Math.round(orbPos.x - TOAST_W),
    y: Math.round(orbPos.y - TOAST_H - 180),
    width: TOAST_W,
    height: TOAST_H,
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
    focusable: false,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  toastWin2.setTitle('');
  toastWin2.setAlwaysOnTop(true, 'screen-saver');
  toastWin2.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  toastWin2.loadFile(path.join(__dirname, 'toast.html'));
  toastWin2.webContents.on('did-finish-load', () => {
    hardenWindowsNative([toastWin2]);
    toastWin2.webContents.send('toast:config', { ...loadConfig(), lang: getCurrentLang() });
  });
  return toastWin2;
}

function hideSecondaryToast() {
  clearTimeout(toast2HideTimer);
  isToast2Visible = false;
  activeToast2BotId = null;
  lastToast2Bounds = { x: NaN, y: NaN, tailSide: '' };
  if (toastWin2 && !toastWin2.isDestroyed()) toastWin2.hide();
}

let lastToastSurface = { light: false, luma: 30, bgRgb: [28, 30, 36] };

async function probeToastSurfaceBeforeShow(pos, fallbackSurface = lastToastSurface) {
  if (!winDaemon || !pos) return fallbackSurface;
  try {
    // Sample real background RGB & luma BEFORE toast moves/shows (0% self-capture, ~18ms, capped at 85ms)
    const cx = pos.x + Math.round(TOAST_W / 2);
    const cy = pos.y + Math.round(TOAST_H / 2);
    const res = await Promise.race([
      sampleDipRingSurface(cx, cy, 112),
      new Promise((resolve) => setTimeout(() => resolve(null), 85)),
    ]);
    if (res && Number.isFinite(res.luma)) {
      return {
        light: res.luma >= 140,
        luma: res.luma,
        bgRgb: [res.r, res.g, res.b],
      };
    }
  } catch (_) {}
  return fallbackSurface;
}

function showSecondaryToast({ text, state = 'wink', badge = 'CLAUDE', anchorBotId = null, compact = true, isAnswer = false, speakNow = false, forceSpeak = false, durationMs = 11000 }) {
  if (isStealthHidden && !isAnswer) return;
  const w2 = ensureToastWin2();
  const refCenter = getBotOrbCenter(anchorBotId);
  const pos = computeSpeechBubblePos(TOAST_W, TOAST_H, refCenter);
  // Avoid overlapping toastWin #1 vertically using real TOAST_H clearance!
  if (isToastVisible && toastWin && !toastWin.isDestroyed() && toastWin.isVisible()) {
    const b1 = toastWin.getBounds();
    const minGapY = Math.max(216, TOAST_H - 36);
    const xOverlap = Math.abs(pos.x - b1.x) < TOAST_W - 24;
    if (xOverlap && Math.abs(pos.y - b1.y) < minGapY) {
      const disp = screen.getDisplayNearestPoint({ x: Math.round(refCenter.x), y: Math.round(refCenter.y) }) || screen.getPrimaryDisplay();
      const wa = disp.workArea;
      const above = b1.y - minGapY;
      const below = b1.y + minGapY;
      if (above >= wa.y + 12) pos.y = above;
      else if (below + TOAST_H <= wa.y + wa.height - 12) pos.y = below;
      else pos.y = clamp(pos.y < b1.y ? above : below, wa.y + 12, wa.y + wa.height - TOAST_H - 12);
    }
  }
  const alreadyVisibleHere =
    w2.isVisible() &&
    Number.isFinite(lastToast2Bounds.x) &&
    Math.hypot(pos.x - lastToast2Bounds.x, pos.y - lastToast2Bounds.y) < 48;
  isToast2Visible = true;
  activeToast2BotId = anchorBotId || null;
  clearTimeout(toast2HideTimer);

  const push = async () => {
    if (!w2 || w2.isDestroyed() || !isToast2Visible) return;
    const surface = alreadyVisibleHere
      ? lastToastSurface
      : await probeToastSurfaceBeforeShow(pos, { light: lastOrbLightSurface, luma: lastOrbLightSurface ? 210 : 30, bgRgb: lastOrbLightSurface ? [238, 242, 248] : [28, 30, 36] });
    if (!w2 || w2.isDestroyed() || !isToast2Visible) return;
    lastToast2Bounds = { x: pos.x, y: pos.y, tailSide: pos.tailSide };
    moveWindowPreserveSize(w2, pos.x, pos.y, TOAST_W, TOAST_H);
    w2.webContents.send('toast:show', {
      text,
      state,
      badge,
      tailSide: pos.tailSide,
      proactive: !isAnswer,
      compact,
      isAnswer,
      lang: getCurrentLang(),
      streaming: false,
      speakNow,
      forceSpeak,
      ttsVoice: loadConfig().ttsVoice,
      glassOpacity: loadConfig().glassOpacity,
      light: surface.light,
      surface,
    });
    w2.showInactive();
    startToastClickAwayWatcher();
    reassertTopmostWindows();
  };
  if (w2.webContents.isLoading()) w2.webContents.once('did-finish-load', push);
  else push();

  if (durationMs > 0) {
    toast2HideTimer = setTimeout(() => hideSecondaryToast(), durationMs);
  }
}

let lastBanterRelayAt = 0;
async function playBanterRelay(botA, botB, banter, { force = false } = {}) {
  if (!botA || !botB || !banter || isInGame) return;
  const now = Date.now();
  if (!force && now - lastBanterRelayAt < 7500) return;
  lastBanterRelayAt = now;

  // In Fission mode, ALWAYS visibly split each non-primary speaker out BEFORE popping its speech bubble!
  if (isFissionMode()) {
    if (!botA.isPrimary) await ensureBotSplitForSpeech(botA.id, { holdMs: 22000 });
    if (!botB.isPrimary) await ensureBotSplitForSpeech(botB.id, { holdMs: 22000 });
  }

  sendBotState(botA.id, banter.aShape || 'wink', { durationMs: 6500, burst: true });
  sendBotSfx(botA.id, 'summon');
  showWhisperToast({
    text: banter.a,
    state: banter.aShape || 'wink',
    badge: botA.name.toUpperCase(),
    anchorBotId: botA.id,
    proactiveFlag: true,
    compact: true,
    allowOverBar: true,
    durationMs: 9500,
    approachCursor: false,
  });

  setTimeout(() => {
    if (isInGame) return;
    fireBotToBotStream(botA.id, botB.id);
    setTimeout(() => {
      if (isInGame) return;
      sendBotState(botB.id, banter.bShape || 'smirk', { durationMs: 6500, burst: true });
      sendBotSfx(botB.id, 'bounce');
      showSecondaryToast({
        text: banter.b,
        state: banter.bShape || 'smirk',
        badge: botB.name.toUpperCase(),
        anchorBotId: botB.id,
        compact: true,
        isAnswer: false,
        durationMs: 9000,
      });
    }, 520);
  }, 1350);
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
  setOrbEdgeDocked(false);
  if (life) life.cancelSequence();
  speechHoldUntil = Date.now() + 600000;
  hideWhisperToast(false);

  moveWindowPreserveSize(
    orbWin,
    Math.round(orbPos.x - ORB_MEDIA_W / 2),
    Math.round(orbPos.y - ORB_MEDIA_H / 2),
    ORB_MEDIA_W,
    ORB_MEDIA_H
  );
  orbWin.showInactive();
  orbWin.webContents.send('orb:media', { open: true, images: readyImgs });
  return true;
}

function closeOrbMedia() {
  if (!orbWin || orbWin.isDestroyed()) return;
  orbMediaOpen = false;
  speechHoldUntil = 0;
  const sz = getBotWindowSize('pateeez-prime');
  const disp = screen.getDisplayNearestPoint({ x: Math.round(orbPos.x), y: Math.round(orbPos.y) }) || screen.getPrimaryDisplay();
  const wa = disp.workArea;
  orbPos.x = clamp(orbPos.x, wa.x + sz / 2 + 12, wa.x + wa.width - sz / 2 - 12);
  orbPos.y = clamp(orbPos.y, wa.y + sz / 2 + 12, wa.y + wa.height - sz / 2 - 12);
  orbTarget.x = orbPos.x;
  orbTarget.y = orbPos.y;
  moveWindowPreserveSize(
    orbWin,
    Math.round(orbPos.x - sz / 2),
    Math.round(orbPos.y - sz / 2),
    sz,
    sz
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
    const d = getPreferredSafeDisplay();
    orbTarget.x = d.workArea.x + d.workArea.width - 115;
    orbTarget.y = d.workArea.y + d.workArea.height - 110;
    return;
  }
  if (roamMode !== 'smart' && roamMode !== 'roam') return;

  const pBody = squadPhysics ? squadPhysics.get('pateeez-prime') : null;
  if (pBody && squadPhysics) {
    const hasBlocked = getBlockedDisplayIds().size > 0;
    const workWa = hasBlocked
      ? (getPreferredSafeDisplay()?.workArea || { x: 0, y: 0, width: 1920, height: 1040 })
      : (activeWorkDisplayWa || (screen.getDisplayNearestPoint(avoidPt || screen.getCursorScreenPoint()) || screen.getPrimaryDisplay()).workArea);
    squadPhysics.pickSafeEdgeTarget(pBody, avoidPt, workWa, {
      allWorkAreas: getRoamWorkAreas(),
      blockedRects: getBlockedDisplayRects(),
      activeWorkRect: hasBlocked ? null : activeWorkRect,
      avoidWorkArea: hasBlocked ? false : (squad ? squad.state.avoidWorkArea !== false : true),
    });
    orbTarget.x = pBody.tx;
    orbTarget.y = pBody.ty;
    return;
  }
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
  if (isDisplayBlocked(disp)) return computeSpeakingStagePos();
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
    if ((!isToastVisible && !isToast2Visible) || !toastWin || toastWin.isDestroyed()) {
      stopToastClickAwayWatcher();
      return;
    }
    if (busyPoll || Date.now() - toastShownAt < 380) return;
    busyPoll = true;
    try {
      const mask = await winDaemon.getMouseButtons();
      if (mask !== 0 && prevMouseMask === 0) {
        const pt = screen.getCursorScreenPoint();
        const hitToast = isPointInsideWin(toastWin, pt, 4) || (isToast2Visible && isPointInsideWin(toastWin2, pt, 4));
        let hitOrb = isPointInsideWin(orbWin, pt, 4);
        if (!hitOrb) {
          for (const cw of companionWins.values()) {
            if (isPointInsideWin(cw, pt, 4)) { hitOrb = true; break; }
          }
        }
        const hitHud = isHudOpen && isPointInsideWin(hudWin, pt, 4);
        if (!hitToast && !hitOrb && !hitHud) {
          hideWhisperToast(false);
          hideSecondaryToast();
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
  forceSpeak = false,
  allowOverBar = false,
  parkRightMiddle = false,
  dockSideEdge = false,
  anchorBotId = null,
  durationMs = 11000,
  approachCursor = false,
}) {
  if (!toastWin || toastWin.isDestroyed()) return;
  if (isStealthHidden && !isGameReview && !isAnswer) return;
  if (isHudOpen && !allowOverBar && !['bar', 'bar_ctx'].includes(currentHudMode)) return;
  clearTimeout(toastHideTimer);
  clearTimeout(toastRevealTimer);
  if (toastArrivalPoll) { clearInterval(toastArrivalPoll); toastArrivalPoll = null; }
  clearTimeout(returnCornerTimer);

  const intervalSec = proactive?.profile?.talkIntervalSec || 300;
  const effDuration =
    isAnswer || isGameReview || streaming
      ? durationMs
      : intervalSec <= 15
      ? Math.max(3600, Math.min(durationMs, intervalSec * 820))
      : durationMs;

  const alreadyShowingSameAnchor = Boolean(
    isToastVisible &&
    toastWin.isVisible() &&
    activeToastBotId === (anchorBotId || 'pateeez-prime')
  );
  let anchorRef = anchorBotId ? getBotOrbCenter(anchorBotId) : { x: orbPos.x, y: orbPos.y };
  const isAnchorPrimary = !anchorBotId || anchorBotId === 'pateeez-prime';
  let needArrivalFlight = false;
  if (isAnchorPrimary && !isDragging && (dockSideEdge || parkRightMiddle || proactiveFlag || isGameReview || (isAnswer && !approachCursor))) {
    // Jump out toward near-center of the safe monitor before showing the speech bubble (skip re-hiding if already parked & streaming!)
    if (alreadyShowingSameAnchor && isAnswer) {
      anchorRef = { x: orbPos.x, y: orbPos.y };
      speechHoldUntil = Date.now() + Math.max(effDuration || 60000, 4500) + 1600;
    } else {
      anchorRef = computeSpeakingStagePos();
      commandPrimaryFlight(anchorRef.x, anchorRef.y, { fastMs: 1400, holdMs: Math.max(effDuration || 60000, 4500) + 1600 });
      needArrivalFlight = !streaming && Math.hypot(anchorRef.x - orbPos.x, anchorRef.y - orbPos.y) > 48;
    }
  } else if (approachCursor && !isDragging) {
    const pt = screen.getCursorScreenPoint();
    const disp = getPreferredSafeDisplay();
    if (isAnchorPrimary) {
      anchorRef = getBlockedDisplayIds().size > 0 ? computeSpeakingStagePos() : computeNearCursorOrbPos();
      commandPrimaryFlight(anchorRef.x, anchorRef.y, { fastMs: 1600, holdMs: Math.max(effDuration || 60000, 4500) + 1600 });
      needArrivalFlight = Math.hypot(anchorRef.x - orbPos.x, anchorRef.y - orbPos.y) > 42;
    } else if (squadPhysics) {
      const moved = squadPhysics.approachForSpeech(anchorBotId, pt, disp?.workArea, Math.max(effDuration || 60000, 4500) + 1600);
      if (moved) {
        anchorRef = moved;
        const curC = getBotOrbCenter(anchorBotId);
        needArrivalFlight = Math.hypot(anchorRef.x - curC.x, anchorRef.y - curC.y) > 42;
      }
    }
  } else if (squadPhysics && anchorBotId) {
    const bHold = squadPhysics.get(anchorBotId);
    if (bHold) {
      bHold.speechHoldUntil = Date.now() + Math.max(effDuration || 60000, 4500) + 1600;
      bHold.docked = false;
    }
  }

  speechHoldUntil = Date.now() + Math.max(effDuration || 60000, 4500) + 1600;
  isToastVisible = true;
  activeToastBotId = anchorBotId || 'pateeez-prime';

  const revealBubbleNow = async () => {
    if (toastArrivalPoll) { clearInterval(toastArrivalPoll); toastArrivalPoll = null; }
    if (!toastWin || toastWin.isDestroyed() || !isToastVisible) return;
    if (isHudOpen && !allowOverBar && !['bar', 'bar_ctx'].includes(currentHudMode)) return;
    const liveCenter = getBotOrbCenter(activeToastBotId);
    const pos = computeSpeechBubblePos(TOAST_W, TOAST_H, liveCenter);

    // Sample true surface RGB & luma BEFORE moving/showing toastWin (0% self-capture, instant live see-through)
    const alreadyVisibleHere =
      toastWin.isVisible() &&
      Number.isFinite(lastToastBounds.x) &&
      Math.hypot(pos.x - lastToastBounds.x, pos.y - lastToastBounds.y) < 48;
    const surface = alreadyVisibleHere
      ? lastToastSurface
      : await probeToastSurfaceBeforeShow(pos, lastToastSurface);
    lastToastSurface = surface;

    if (!toastWin || toastWin.isDestroyed() || !isToastVisible) return;
    if (isHudOpen && !allowOverBar && !['bar', 'bar_ctx'].includes(currentHudMode)) return;
    lastToastBounds = { x: pos.x, y: pos.y, tailSide: pos.tailSide };
    moveWindowPreserveSize(toastWin, pos.x, pos.y, TOAST_W, TOAST_H);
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
      forceSpeak,
      ttsVoice: loadConfig().ttsVoice,
      glassOpacity: loadConfig().glassOpacity,
      light: surface.light,
      surface,
    });
    toastWin.showInactive();
    startToastClickAwayWatcher();
    reassertTopmostWindows();
    if (effDuration > 0 && !streaming) {
      toastHideTimer = setTimeout(
        () => hideWhisperToast(intervalSec > 20 && !parkRightMiddle),
        effDuration
      );
    }
  };

  // Arrive-then-pop: let the orb physically glide to its speaking spot before popping the bubble!
  if (needArrivalFlight && !streaming) {
    if (toastWin.isVisible()) toastWin.hide();
    const waitStart = Date.now();
    toastArrivalPoll = setInterval(() => {
      if (!isToastVisible || !toastWin || toastWin.isDestroyed()) {
        if (toastArrivalPoll) { clearInterval(toastArrivalPoll); toastArrivalPoll = null; }
        return;
      }
      const curCenter = getBotOrbCenter(activeToastBotId);
      const dist = Math.hypot(curCenter.x - anchorRef.x, curCenter.y - anchorRef.y);
      if (dist <= 36 || Date.now() - waitStart >= 760) {
        revealBubbleNow();
      }
    }, 30);
  } else {
    revealBubbleNow();
  }
}

function hideWhisperToast(glideBackToCorner = false) {
  clearTimeout(toastHideTimer);
  clearTimeout(toastRevealTimer);
  if (toastArrivalPoll) { clearInterval(toastArrivalPoll); toastArrivalPoll = null; }
  hideSecondaryToast();
  stopToastClickAwayWatcher();
  isToastVisible = false;
  lastToastBounds = { x: NaN, y: NaN, tailSide: '' };
  speechHoldUntil = 0;
  if (squadPhysics) {
    for (const b of squadPhysics.all()) b.speechHoldUntil = 0;
  }
  if (toastWin && !toastWin.isDestroyed()) toastWin.hide();
  if (glideBackToCorner && (roamMode === 'smart' || roamMode === 'dock') && !isHudOpen && !isDragging) {
    clearTimeout(returnCornerTimer);
    returnCornerTimer = setTimeout(() => {
      if (!isToastVisible && !isHudOpen && !isDragging) {
        pickNextRoamTarget(screen.getCursorScreenPoint());
        nextRoamAt = Date.now() + 26000;
      }
    }, 1100);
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
    control: HUD_H_CONTROL,
    expand: HUD_H_EXPAND,
  };
  const squadExtra = squad && squad.getActiveBots().length >= 2 ? 32 : 0;
  const h = (hMap[mode] || HUD_H_BAR) + squadExtra;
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
  try {
    hudWin.setMinimumSize(1, 1);
    hudWin.setBounds(b, false);
    hudWin.setContentSize(b.width, b.height, false);
  } catch (_) {
    try { hudWin.setBounds(b, false); } catch (__) {}
  }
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

function setCompanionEdgeDocked(botId, nextDocked) {
  const val = Boolean(nextDocked);
  if (Boolean(companionEdgeDockedMap.get(botId)) === val) return;
  companionEdgeDockedMap.set(botId, val);
  const cw = companionWins.get(botId);
  if (cw && !cw.isDestroyed()) {
    cw.webContents.send('orb:dock', { docked: val, side: 'right' });
  }
}

// Single source of truth for visual edge-crescent compression: ONLY when docked AND physically parked on a true outer right monitor edge (never mid-screen or on monitor seams!)
function shouldBotRenderDocked(body) {
  if (!body || !body.docked || body.dragging || body.thrown || isHudOpen || isInGame || isStealthHidden || orbMediaOpen) return false;
  if (getBlockedDisplayIds().size > 0) return false;
  const all = screen.getAllDisplays();
  const d = screen.getDisplayNearestPoint({ x: Math.round(body.x), y: Math.round(body.y) });
  if (!d || !d.workArea || !d.bounds) return false;
  const rightEdge = d.workArea.x + d.workArea.width;
  if (Math.abs(rightEdge - body.x) > 28) return false;
  // Never compress along an internal seam adjoining another display on the right!
  const hasDisplayOnRight = all.some(
    (o) =>
      o.id !== d.id &&
      o.bounds &&
      o.bounds.x >= d.bounds.x + d.bounds.width - 24 &&
      o.bounds.x <= d.bounds.x + d.bounds.width + 80 &&
      o.bounds.y < d.bounds.y + d.bounds.height &&
      o.bounds.y + o.bounds.height > d.bounds.y
  );
  return !hasDisplayOnRight;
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
      squad: squad ? getEnrichedSquadSnapshot() : null,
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

  const initPrimeSz = computeOrbWinSize(cfg.orbScale || 1.0);
  botWinSizes.set('pateeez-prime', initPrimeSz);
  orbWin = new BrowserWindow({
    ...baseWindowOpts,
    x: Math.round(orbPos.x - initPrimeSz / 2),
    y: Math.round(orbPos.y - initPrimeSz / 2),
    width: initPrimeSz,
    height: initPrimeSz,
    focusable: false,
  });
  orbWin.setTitle('');
  orbWin.setAlwaysOnTop(true, 'screen-saver');
  orbWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  orbWin.loadFile(path.join(__dirname, 'orb.html'));
  orbWin.webContents.on('did-finish-load', () => {
    hardenWindowsNative([orbWin, toastWin, hudWin]);
    orbWin.webContents.send('orb:config', { ...cfg, orbScale: 1.0, lang: getCurrentLang() });
    setTimeout(() => probeOrbSurface('pateeez-prime', orbPos.x, orbPos.y, true), 260);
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

  let physicsTickParity = 0;
  const interpPrevPos = new Map(); // botId -> { x, y }
  const interpTargetPos = new Map(); // botId -> { x, y }

  loopTimer = setInterval(() => {
    if (!orbWin || orbWin.isDestroyed() || isSnipping) return;
    if (!Number.isFinite(orbPos.x) || !Number.isFinite(orbPos.y) || !Number.isFinite(orbTarget.x) || !Number.isFinite(orbTarget.y)) {
      recoverOrbPosSafe();
    }
    if (!Number.isFinite(orbVel.x) || !Number.isFinite(orbVel.y)) {
      orbVel.x = 0;
      orbVel.y = 0;
      isThrown = false;
    }
    const now = Date.now();
    const isPhysicsStep = (physicsTickParity++ % 2) === 0;
    const pt = screen.getCursorScreenPoint();
    const cursorVx = pt.x - lastCursor.x;
    const cursorVy = pt.y - lastCursor.y;
    const cursorSpeed = Math.hypot(cursorVx, cursorVy);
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

    const holdingForSpeech = isToastVisible || orbMediaOpen || now < speechHoldUntil;

    // Fast Real-RGB Perimeter Surface Probe (works EVEN while dragging/gliding! 180ms when moving, 650ms stationary)
    const movedSinceProbe = Math.hypot(orbPos.x - lastOrbLumaPos.x, orbPos.y - lastOrbLumaPos.y);
    const probeDue =
      now - lastOrbLumaProbeAt > 650 ||
      (now - lastOrbLumaProbeAt > 180 && (movedSinceProbe >= 18 || isDragging));
    if (
      winDaemon &&
      !isStealthHidden &&
      !orbMediaOpen &&
      orbWin.isVisible() &&
      probeDue
    ) {
      lastOrbLumaProbeAt = now;
      lastOrbLumaPos = { x: orbPos.x, y: orbPos.y };
      const probeTargets = [{ id: 'pateeez-prime', x: orbPos.x, y: orbPos.y }];
      for (const cid of companionWins.keys()) {
        const cb = squadPhysics ? squadPhysics.get(cid) : null;
        if (cb && !cb.dormant && Number.isFinite(cb.x) && Number.isFinite(cb.y)) {
          probeTargets.push({ id: cid, x: cb.x, y: cb.y });
        }
      }
      for (const [aid, ac] of antiAgentClones.entries()) {
        if (ac && ac.state === 'active' && ac.win && !ac.win.isDestroyed() && ac.win.isVisible()) {
          probeTargets.push({ id: `anti-agent:${aid}`, x: ac.x, y: ac.y });
        }
      }
      const picked = isDragging ? probeTargets[0] : probeTargets[surfaceProbeIdx % probeTargets.length];
      if (!isDragging) surfaceProbeIdx = (surfaceProbeIdx + 1) % probeTargets.length;
      if (picked) probeOrbSurface(picked.id, picked.x, picked.y, false);
    }

    // Odd 60Hz frame: arrive cleanly at the full target position computed on the previous even 30Hz physics step!
    // Sequence across 16ms ticks: X0 -> (X0+X1)/2 -> X1 -> (X1+X2)/2 -> X2 (100% monotonic forward, zero jitter!)
    if (!isPhysicsStep) {
      if (!isDragging && !orbMediaOpen) {
        const nextP = interpTargetPos.get('pateeez-prime');
        if (nextP) setOrbPosition(nextP.x, nextP.y);
      }
      for (const [cid, cw] of companionWins.entries()) {
        if (!cw || cw.isDestroyed()) continue;
        const cb = squadPhysics ? squadPhysics.get(cid) : null;
        if (!cb || cb.dormant || cb.dragging) continue;
        const nextC = interpTargetPos.get(cid);
        if (nextC) setCompanionPosition(cid, nextC.x, nextC.y);
      }
      syncVisibleToastsToOrbs();
      return;
    }

    // Snapshot pre-step positions for 60Hz midpoint interpolation on the next 16ms frame
    if (squadPhysics) {
      for (const b of squadPhysics.all()) {
        interpPrevPos.set(b.id, { x: b.x, y: b.y });
      }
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

    // Unified 30Hz Living Physics Engine (Primary + Companions: Mass Billiards, Work-Area Avoidance, Slipstream Wake & Fly-Bys!)
    if (squad && squadPhysics && squad.getActiveBots().length >= 1) {
      const allWas = getRoamWorkAreas();
      const blockedRects = getBlockedDisplayRects();
      const hasBlocked = getBlockedDisplayIds().size > 0;
      const prefDisp = getPreferredSafeDisplay();
      const dispNow =
        hasBlocked
          ? (prefDisp && prefDisp.workArea) || allWas[0] || { x: 0, y: 0, width: 1920, height: 1040 }
          : activeWorkDisplayWa || (screen.getDisplayNearestPoint(pt) || screen.getPrimaryDisplay()).workArea || { x: 0, y: 0, width: 1920, height: 1040 };
      const pBefore = squadPhysics.get('pateeez-prime');
      if (pBefore && orbMediaOpen) {
        squadPhysics.setPrimaryPosition(orbPos.x, orbPos.y, orbTarget.x, orbTarget.y, orbVel.x, orbVel.y, {
          dragging: isDragging,
          thrown: isThrown,
          docked: false,
          speechHoldUntil,
        });
      }
      const sqEvents = squadPhysics.step({
        now,
        cursor: pt,
        cursorVx,
        cursorVy,
        cursorSpeed,
        workArea: dispNow,
        allWorkAreas: allWas,
        blockedRects,
        activeWorkRect: hasBlocked ? null : activeWorkRect,
        roamMode,
        edgeDockEnabled,
        banterEnabled: squad.state.banterEnabled,
        avoidWorkArea: hasBlocked ? false : squad.state.avoidWorkArea !== false,
        isHudOpen,
        isInGame: isStealthHidden,
        isZenActive,
        isBusyThinking,
        skipPrimaryIntegration: orbMediaOpen,
      });

      const impactByBot = new Map();
      for (const ev of sqEvents) {
        if (ev.type === 'impact') {
          impactByBot.set(ev.id, { impact: ev.strength, impactAngle: ev.angle });
        }
      }

      // Sync Primary Orb from Unified Physics (render midpoint on even 60Hz tick, exact target on odd tick!)
      const pBody = squadPhysics.get('pateeez-prime');
      if (pBody && !orbMediaOpen) {
        const prevP = interpPrevPos.get('pateeez-prime') || { x: pBody.x, y: pBody.y };
        interpTargetPos.set('pateeez-prime', { x: pBody.x, y: pBody.y });
        const moved = Math.hypot(pBody.x - orbPos.x, pBody.y - orbPos.y) > 0.20;
        orbPos.x = pBody.x;
        orbPos.y = pBody.y;
        orbTarget.x = pBody.tx;
        orbTarget.y = pBody.ty;
        orbVel.x = pBody.vx;
        orbVel.y = pBody.vy;
        isThrown = Boolean(pBody.thrown);
        if (moved && !isDragging) {
          setOrbPosition((prevP.x + pBody.x) * 0.5, (prevP.y + pBody.y) * 0.5);
        }
      }
      setOrbEdgeDocked(shouldBotRenderDocked(pBody));

      // Send cursor + motion stretch + impact squash to Primary Orb
      const cdx = pt.x - orbPos.x;
      const cdy = pt.y - orbPos.y;
      const prevSpd = Number(lastSentCursor.speed) || 0;
      const pImp = impactByBot.get('pateeez-prime');
      if (
        pImp ||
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
          spin: pBody ? (pBody.spinVel || 0) : 0,
          ...(pImp || {}),
        });
      }

      // Sync all active companion window positions, motion stretch, impact & cursor gaze
      for (const [cid, cw] of companionWins.entries()) {
        if (!cw || cw.isDestroyed()) continue;
        const cb = squadPhysics.get(cid);
        if (!cb || cb.dormant) continue;
        const prevC = interpPrevPos.get(cid) || { x: cb.x, y: cb.y };
        interpTargetPos.set(cid, { x: cb.x, y: cb.y });
        if (!cb.dragging) {
          setCompanionPosition(cid, (prevC.x + cb.x) * 0.5, (prevC.y + cb.y) * 0.5);
        }
        setCompanionEdgeDocked(cid, shouldBotRenderDocked(cb));
        const cImp = impactByBot.get(cid);
        if (cImp || cursorSpeed > 0.5 || Math.hypot(cb.vx, cb.vy) > 0.20) {
          cw.webContents.send('orb:cursor', {
            dx: pt.x - cb.x,
            dy: pt.y - cb.y,
            vx: cb.vx,
            vy: cb.vy,
            speed: cursorSpeed,
            spin: cb.spinVel || 0,
            ...(cImp || {}),
          });
        }
      }

      // Dispatch physics/social events (Collisions, Wall Bounces, Playful Fly-Bys, Fission/Fusion & Teases)
      for (const ev of sqEvents) {
        if (ev.type === 'fission_merged') {
          fissionedBots.delete(ev.id);
          const cw = companionWins.get(ev.id);
          if (cw && !cw.isDestroyed()) {
            try { cw.webContents.send('orb:pause', { paused: true }); } catch (_) {}
            try { cw.hide(); } catch (_) {}
          }
          const mergedBot = squad.getBot(ev.id);
          sendBotFissionFx('pateeez-prime', {
            kind: 'merge_host',
            colorRgb: getBotAccentRgb(mergedBot),
            durationMs: 620,
            sfx: 'fusion',
          });
        } else if (ev.type === 'dock') {
          if (ev.id === 'pateeez-prime') {
            setOrbEdgeDocked(shouldBotRenderDocked(pBody));
          } else {
            setCompanionEdgeDocked(ev.id, shouldBotRenderDocked(squadPhysics.get(ev.id)));
          }
        } else if (ev.type === 'bounce') {
          sendBotSfx(ev.id, 'bounce');
          if (ev.id === 'pateeez-prime' && life) life.onWallBounce(ev.speed || 12);
          else sendBotState(ev.id, 'shock', { durationMs: 1400, burst: true });
        } else if (ev.type === 'flyby') {
          sendBotState(ev.leadId, 'wink', { durationMs: 2400, burst: true });
          sendBotSfx(ev.leadId, 'summon');
          if (ev.buddyId) {
            sendBotState(ev.buddyId, 'laugh', { durationMs: 2400, burst: true });
            setTimeout(() => fireBotToBotStream(ev.leadId, ev.buddyId), 260);
          }
        } else if (ev.type === 'orbit') {
          const bA = squad.getBot(ev.aId);
          const bB = ev.bId ? squad.getBot(ev.bId) : null;
          if (bA) sendBotState(bA.id, getBotBrandLogoShape(bA), { durationMs: 4200, burst: true });
          if (bB) {
            sendBotState(bB.id, getBotBrandLogoShape(bB), { durationMs: 4200, burst: true });
            setTimeout(() => fireBotToBotStream(bA.id, bB.id), 320);
          }
        } else if (ev.type === 'train') {
          (ev.ids || []).forEach((tid, k) => {
            sendBotState(tid, k === 0 ? 'spark' : 'wink', { durationMs: 3000, burst: k === 0 });
          });
        } else if (ev.type === 'collision') {
          sendBotSfx(ev.strikerId, 'bounce');
          sendBotSfx(ev.victimId, 'bounce');
          fireBotToBotStream(ev.strikerId, ev.victimId);
          sendBotState(ev.strikerId, 'laugh', { durationMs: 3200, burst: true });
          sendBotState(ev.victimId, 'dizzy', { durationMs: 3600, burst: true });
          const botA = squad.getBot(ev.victimId);
          const botB = squad.getBot(ev.strikerId);
          if (squad.state.banterEnabled && !isHudOpen && !isToastVisible && botA && botB) {
            const prof = proactive ? proactive.loadProfile() : {};
            const banter = squad.pickLocalBanter('collision', botA, botB, { lang: getCurrentLang(), userName: prof.userName, activeApp: cachedForegroundApp });
            if (banter) playBanterRelay(botA, botB, banter);
          }
        } else if (ev.type === 'tease') {
          const botA = squad.getBot(ev.fromId);
          const botB = squad.getBot(ev.toId);
          if (botA && botB) {
            const diffBrand = getBotBrandLogoShape(botA) !== getBotBrandLogoShape(botB);
            const useBrandFlex = diffBrand && Math.random() < 0.34;
            sendBotState(botA.id, useBrandFlex ? getBotBrandLogoShape(botA) : 'wink', { durationMs: 3400, burst: true });
            sendBotState(botB.id, useBrandFlex ? getBotBrandLogoShape(botB) : 'peek_cursor', { durationMs: 3400, burst: useBrandFlex });
            if (squad.state.banterEnabled && !isToastVisible && !isHudOpen && Math.random() < 0.72) {
              const prof = proactive ? proactive.loadProfile() : {};
              const banter = squad.pickLocalBanter(useBrandFlex ? 'brand_flex' : 'tease', botA, botB, { lang: getCurrentLang(), userName: prof.userName, activeApp: cachedForegroundApp });
              if (banter) playBanterRelay(botA, botB, banter);
            }
          }
        }
      }
      // Keep speech bubbles dynamically glued to their speaking orb!
      syncVisibleToastsToOrbs();
    }
  }, 16);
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
  commandPrimaryFlight(near.x, near.y, { fastMs: 1400 });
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
ipcMain.on('orb:click', (_e, botId) => {
  const targetId = typeof botId === 'string' && botId ? botId : 'pateeez-prime';
  if (squad && squad.getBot(targetId)) {
    const prevTarget = squad.getActiveTargetId();
    squad.setActiveTargetId(targetId);
    if (isHudOpen && prevTarget !== targetId) {
      if (hudWin && !hudWin.isDestroyed()) hudWin.webContents.send('hud:squad-updated', squad.snapshot());
      return;
    }
  }
  toggleHud();
});

ipcMain.on('orb:drag', (_e, data) => {
  if (!data || typeof data !== 'object') return;
  const botId = typeof data.botId === 'string' && data.botId ? data.botId : 'pateeez-prime';
  const persistIfCustom = (id, bx, by, speed) => {
    if (speed > 3.0 || !squad) return;
    const bot = squad.getBot(id);
    if (!bot || bot.homeZone !== 'custom') return;
    const d = screen.getDisplayNearestPoint({ x: Math.round(bx), y: Math.round(by) }) || screen.getPrimaryDisplay();
    const wa = d.workArea;
    const rx = clamp((bx - wa.x) / Math.max(1, wa.width), 0.03, 0.97);
    const ry = clamp((by - wa.y) / Math.max(1, wa.height), 0.04, 0.96);
    squad.upsertBot({ id, homeZone: 'custom', homeRx: Number(rx.toFixed(3)), homeRy: Number(ry.toFixed(3)) });
  };

  if (botId !== 'pateeez-prime' && squadPhysics) {
    squadPhysics.handleDrag(botId, data, virtualBounds);
    const cb = squadPhysics.get(botId);
    if (cb) {
      setCompanionPosition(botId, cb.x, cb.y);
      syncVisibleToastsToOrbs();
      if (!data.dragging) persistIfCustom(botId, cb.x, cb.y, Math.hypot(Number(data.vx) || 0, Number(data.vy) || 0));
    }
    return;
  }
  isDragging = Boolean(data.dragging);
  if (squadPhysics && !orbMediaOpen) {
    squadPhysics.handleDrag('pateeez-prime', data, virtualBounds);
    const pb = squadPhysics.get('pateeez-prime');
    if (pb) {
      orbPos.x = pb.x; orbPos.y = pb.y; orbTarget.x = pb.tx; orbTarget.y = pb.ty;
      orbVel.x = pb.vx; orbVel.y = pb.vy; isThrown = Boolean(pb.thrown);
      setOrbPosition(orbPos.x, orbPos.y);
      syncVisibleToastsToOrbs();
      const spd = Math.hypot(Number(data.vx) || 0, Number(data.vy) || 0);
      if (!isDragging) {
        if (spd > 3.2 && life) life.onThrowLaunched(spd);
        persistIfCustom('pateeez-prime', pb.x, pb.y, spd);
      }
      return;
    }
  }
  if (isDragging) {
    isThrown = false;
    if (Number.isFinite(data.screenX) && Number.isFinite(data.screenY)) {
      const pad = orbMediaOpen ? ORB_MEDIA_W / 2 : 90;
      orbPos.x = clamp(data.screenX, virtualBounds.x + pad, virtualBounds.x + virtualBounds.width - pad);
      orbPos.y = clamp(data.screenY, virtualBounds.y + pad, virtualBounds.y + virtualBounds.height - pad);
      orbTarget.x = orbPos.x;
      orbTarget.y = orbPos.y;
      setOrbPosition(orbPos.x, orbPos.y);
      syncVisibleToastsToOrbs();
    }
  } else {
    const rawVx = Number(data.vx);
    const rawVy = Number(data.vy);
    const vx = Number.isFinite(rawVx) ? clamp(rawVx, -42, 42) : 0;
    const vy = Number.isFinite(rawVy) ? clamp(rawVy, -42, 42) : 0;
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

ipcMain.on('snip:ready', () => {
  if (snipSession && typeof snipSession.showSnipNow === 'function') {
    snipSession.showSnipNow();
  }
});

ipcMain.on('snip:cancel', () => {
  if (snipWin && !snipWin.isDestroyed()) snipWin.hide();
  endSnipSession({ clearDaemonCache: true });
  if (wasHudOpenBeforeSnip) openHud({ keepPane: true });
});

ipcMain.on('snip:done', async (_e, data) => {
  const isEn = getCurrentLang() === 'en';
  const prevSess = snipSession;
  const dispBounds = (prevSess && prevSess.dispBounds) || (snipWin && snipWin.snipDisplayBounds) || screen.getPrimaryDisplay().bounds;
  // Dismiss overlay immediately (0ms visual latency)
  if (snipWin && !snipWin.isDestroyed()) snipWin.hide();
  endSnipSession({ clearDaemonCache: false });

  const fp = path.join(SCREEN_TMP_DIR, `snip_${Date.now()}.png`);
  let thumbDataUrl = '';
  let savedOk = false;

  if (!prevSess?.fallbackMode && winDaemon && Number.isFinite(data?.sw) && Number.isFinite(data?.sh)) {
    const cropped = await winDaemon.cropSnipToFile(data.sx, data.sy, data.sw, data.sh, fp);
    if (cropped && cropped.ok && fs.existsSync(fp)) {
      savedOk = true;
      thumbDataUrl = cropped.thumbDataUrl || '';
    }
  } else {
    if (winDaemon) winDaemon.clearSnipCache().catch(() => {});
    const m = String(data?.dataUrl || '').match(/^data:image\/png;base64,(.+)$/i);
    if (m) {
      fs.writeFileSync(fp, Buffer.from(m[1], 'base64'));
      savedOk = true;
      thumbDataUrl = data.dataUrl;
    }
  }

  if (!savedOk) {
    if (wasHudOpenBeforeSnip) openHud({ keepPane: true });
    return;
  }
  cleanupTmpMedia(14);

  const rect = data?.rect || { x: 200, y: 200, w: 200, h: 200 };
  const pxW = Number.isFinite(data?.sw) && data.sw > 0 ? Math.round(data.sw) : Math.round(rect.w);
  const pxH = Number.isFinite(data?.sh) && data.sh > 0 ? Math.round(data.sh) : Math.round(rect.h);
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
        thumbDataUrl,
        label: isEn ? `✂️ Snip (${pxW}×${pxH})` : `✂️ Vùng chụp (${pxW}×${pxH})`,
      });
    }
  }, 45);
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
  const activeId = squad ? squad.getActiveTargetId() : 'pateeez-prime';
  if (activeId && activeId !== 'pateeez-prime' && activeId !== 'all') {
    const cw = companionWins.get(activeId);
    if (cw && !cw.isDestroyed()) {
      cw.webContents.send('orb:audio', { level: lvl });
    }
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

ipcMain.handle('tts:voices', () => ({ ok: true, voices: TTS_VOICES }));

ipcMain.handle('tts:synthesize', async (_e, payload) => {
  const cfg = loadConfig();
  return await synthesizeSpeech({
    text: payload?.text || '',
    voiceId: payload?.voiceId || cfg.ttsVoice || 'gtts_vi',
    lang: payload?.lang || getCurrentLang(),
  });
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

ipcMain.on('orb:petted', (_e, botId) => {
  const tid = typeof botId === 'string' && botId ? botId : 'pateeez-prime';
  if (isHudOpen || isInGame || isBusyThinking || orbMediaOpen) return;
  if (tid === 'pateeez-prime') {
    if (!life) return;
    isSleeping = false;
    life.onPetted();
  } else {
    sendBotState(tid, 'love', { durationMs: 3600, burst: true });
    sendBotSfx(tid, 'bloom');
  }
  // Multi-Bot Pet Jealousy: closest buddy swoops in playfully demanding equal pets!
  if (squad && squadPhysics && squad.getActiveBots().length >= 2) {
    const disp = screen.getPrimaryDisplay();
    const jeal = squadPhysics.triggerPetJealousy(tid, disp?.workArea);
    if (jeal) {
      sendBotState(jeal.jealousId, 'angry', { durationMs: 3800, burst: true });
      if (squad.state.banterEnabled && !isToastVisible) {
        const botA = squad.getBot(tid);
        const botB = squad.getBot(jeal.jealousId);
        const prof = proactive ? proactive.loadProfile() : {};
        const banter = squad.pickLocalBanter('jealous', botA, botB, { lang: getCurrentLang(), userName: prof.userName });
        if (banter) playBanterRelay(botA, botB, banter);
      }
    }
  }
});

ipcMain.on('orb:startled', (_e, botId) => {
  const tid = typeof botId === 'string' && botId ? botId : 'pateeez-prime';
  if (isHudOpen || isInGame || isBusyThinking || orbMediaOpen) return;
  if (tid !== 'pateeez-prime') {
    sendBotState(tid, 'shock', { durationMs: 1900, burst: true });
    return;
  }
  if (!life) return;
  isSleeping = false;
  life.onStartled();
});

ipcMain.on('orb:cursor-annoyed', (_e, botId) => {
  const tid = typeof botId === 'string' && botId ? botId : 'pateeez-prime';
  if (isInGame || isBusyThinking || orbMediaOpen) return;
  if (tid !== 'pateeez-prime') {
    sendBotState(tid, 'angry', { durationMs: 3200, burst: true });
    return;
  }
  if (!life) return;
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

ipcMain.on('orb:shaken', (_e, botId) => {
  const tid = typeof botId === 'string' && botId ? botId : 'pateeez-prime';
  if (tid !== 'pateeez-prime') {
    sendBotState(tid, 'dizzy', { durationMs: 3400, burst: true });
    const bot = squad ? squad.getBot(tid) : null;
    if (bot && !isHudOpen) {
      showWhisperToast({
        text: getCurrentLang() === 'en' ? `Whoa ${bot.addressUser}, stop shaking me!` : `Ối ${bot.addressUser}, lắc nhẹ tay thôi hoa mắt ${bot.selfRef} rồi!`,
        state: 'dizzy',
        badge: bot.name.toUpperCase(),
        anchorBotId: tid,
        compact: true,
        durationMs: 4200,
      });
    }
    return;
  }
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
ipcMain.on('hud:set-shape', (_e, payload) => {
  const shape = typeof payload === 'string' ? payload : String(payload?.shape || 'sphere');
  const reqBotId = typeof payload === 'object' && payload?.botId ? payload.botId : (squad ? squad.getActiveTargetId() : 'pateeez-prime');
  const targetId = reqBotId === 'all' ? 'pateeez-prime' : reqBotId;
  if (targetId === 'pateeez-prime') {
    if (life) life.setManualShape(shape, { burst: true });
    else sendOrbState(shape, { durationMs: 0, burst: true });
  } else {
    sendBotState(targetId, shape, { durationMs: 0, burst: true });
  }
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

ipcMain.handle('hud:smart-vision-now', async (_e, botIdArg) => {
  const targetId = typeof botIdArg === 'string' && botIdArg ? botIdArg : (squad ? squad.getActiveTargetId() : 'pateeez-prime');
  const effId = targetId === 'all' ? 'pateeez-prime' : targetId;
  closeHud();
  await new Promise((r) => setTimeout(r, 220));
  return await runSuperSmartObservation({ manual: true, botId: effId });
});

ipcMain.handle('hud:toggle-smart-vision', (_e, botIdArg) => {
  const targetId = typeof botIdArg === 'string' && botIdArg ? botIdArg : (squad ? squad.getActiveTargetId() : 'pateeez-prime');
  const effId = targetId === 'all' ? 'pateeez-prime' : targetId;
  const bot = squad ? squad.getBot(effId) : null;
  const cfg = loadConfig();
  const nextEnabled = bot ? !Boolean(bot.smartVisionEnabled) : !Boolean(cfg.smartVisionEnabled);
  const intervalSec = bot ? (bot.smartVisionIntervalSec || 180) : (cfg.smartVisionIntervalSec || 180);
  if (bot && squad) {
    squad.upsertBot({ id: bot.id, smartVisionEnabled: nextEnabled });
    if (hudWin && !hudWin.isDestroyed()) hudWin.webContents.send('hud:squad-updated', squad.snapshot());
  }
  if (!bot || bot.isPrimary) {
    writeJsonSafe(CONFIG_PATH, { ...cfg, smartVisionEnabled: nextEnabled });
  }
  const id = getIdentity(proactive ? proactive.loadProfile() : {});
  const botUpper = bot ? bot.name.toUpperCase() : id.botUpper;
  const selfRef = bot ? (bot.selfRef || id.selfRef) : id.selfRef;
  const userCall = bot ? (bot.addressUser || id.userCall) : id.userCall;
  const isEn = id.lang === 'en';
  showWhisperToast({
    text: nextEnabled
      ? isEn
        ? `👁️ **${botUpper} Live Vision ON** (every ${Math.round(intervalSec / 60)}m). I'll glance at your screen and react naturally!`
        : `👁️ Đã **BẬT Siêu Thông Minh cho ${botUpper}** (mỗi ${Math.round(intervalSec / 60)} phút) — ${selfRef} sẽ tự quan sát màn hình và trò chuyện cùng ${userCall}!`
      : isEn
      ? `${botUpper} Live Vision turned **OFF**.`
      : `Đã **TẮT Siêu Thông Minh cho ${botUpper}**.`,
    state: nextEnabled ? 'scanning' : 'wink',
    badge: `${botUpper} · LIVE`,
    anchorBotId: effId,
    compact: true,
    dockSideEdge: !bot || bot.isPrimary,
    allowOverBar: true,
    durationMs: 5500,
  });
  return { ok: true, botId: effId, enabled: nextEnabled };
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

ipcMain.handle('hud:preview-persona', async (_e, botIdArg) => {
  if (!proactive) return { ok: false };
  const baseProf = proactive.loadProfile();
  const bot = squad && typeof botIdArg === 'string' && botIdArg ? squad.getBot(botIdArg) : null;
  const effProf = bot && !bot.isPrimary
    ? {
        ...baseProf,
        botName: bot.name,
        selfRef: bot.selfRef,
        addressUser: bot.addressUser,
        persona: bot.persona,
        customPersonaNote: bot.customPersonaNote,
      }
    : baseProf;
  const id = getIdentity(effProf);
  const pLabel = getPersonaDisplayLabel(effProf.persona, id.lang).toUpperCase();
  const origProf = proactive.profile;
  proactive.profile = effProf;
  const sample = proactive.getPersonaPreviewSample();
  proactive.profile = origProf;
  const anchorId = bot ? bot.id : 'pateeez-prime';
  const showShape = bot ? getBotBrandLogoShape(bot) : (sample.state || 'wink');
  sendBotState(anchorId, showShape, { durationMs: 6500, burst: true });
  showWhisperToast({
    text: sample.text,
    state: showShape,
    badge: `${id.botUpper} · ${pLabel}`,
    anchorBotId: anchorId,
    isAnswer: true,
    speakNow: true,
    forceSpeak: true,
    allowOverBar: true,
    parkRightMiddle: anchorId === 'pateeez-prime',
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
  lastGeminiSeedKey = '';
  saveSessionsData(data);
  if (geminiBrowser) await geminiBrowser.newChat({ onlyIfRunning: true }).catch(() => {});
  if (antigravityLink) antigravityLink.resetHiddenHistory();
  if (mcpHub) mcpHub.resetCliConversation();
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
// PER-COMPANION AI BRAIN ROUTER & MULTI-BOT /debate CHAIN
// =========================================================================
async function askCompanionBotBrain(bot, promptBody, { attachments = [], withScreen = false, bubbleReply = true, onPartial = null, debateContext = null } = {}) {
  const lang = getCurrentLang();
  const isEn = lang === 'en';
  const cfg = loadConfig();
  const prof = proactive ? proactive.loadProfile() : {};
  const memNotes = (loadMemory().notes || []).slice(-6).map((n) => n.text);
  const extraVaultDocs = memoryVault ? memoryVault.readExtraVaultDocs().summary : '';
  const activeApp = await detectActiveWorkApp();
  const validAttach = (Array.isArray(attachments) ? attachments : []).filter((p) => p && fs.existsSync(p));
  let screenObj = null;
  if (withScreen && !validAttach.length) {
    sendBotState(bot.id, 'scanning', { durationMs: 0, burst: true });
    screenObj = await captureScreenJpeg(1280, 720, false);
  }
  const allAttach = [...validAttach];
  if (screenObj?.filePath) allAttach.push(screenObj.filePath);

  const sysPrefix = squad.buildCompanionSystemPrompt(bot, {
    userProfile: prof,
    memNotes,
    extraVaultDocs,
    activeApp,
    bubbleReply,
    debateContext,
    lang,
  });

  sendBotState(bot.id, 'thinking', { durationMs: 0, burst: true });
  sendHudStatus(isEn ? `${bot.name} is thinking...` : `${bot.name} đang suy nghĩ...`);

  let reply = '';
  const brain = bot.brain || 'gemini_web';
  if (brain === 'antigravity') {
    const antiTargetPrompt = debateContext
      ? `[Bối cảnh thảo luận: ${debateContext.prevBotName} vừa nói: "${String(debateContext.prevReply || '').slice(0, 320)}"]\n${promptBody}`
      : promptBody;
    // 0. Zero-quota instant shortcut for account quota/usage questions (<0.5s via official `agy usage`)
    if (mcpHub && !validAttach.length && mcpHub.isQuotaUsageQuestion(promptBody)) {
      const uRes = await mcpHub.getAntigravityUsage({ lang, botMeta: bot });
      if (uRes?.ok && uRes.reply) {
        sendBotState(bot.id, 'spark', { durationMs: 3600, burst: true });
        return { ok: true, state: 'spark', reply: uRes.reply };
      }
    }
    const liveAntiReady = Boolean(antigravityLink && antigravityLink.enabled && antigravityLink.getPluginStatus().hasLiveLsSession);
    const explicitCmd = superAgent.parseExplicitCommand(promptBody);
    // 1. Only detour through local Gemini-Web MCP loop when user explicitly typed /mcp|/cad|/su... OR when live Antigravity is offline!
    // (When live Antigravity is online, Antigravity itself already has all MCP servers natively mounted — zero double-hop lag!)
    if (mcpHub && cfg.mcpEnabled !== false && (explicitCmd?.kind === 'mcp' || (!liveAntiReady && cfg.mcpAutoRoute !== false && !validAttach.length && AntigravityNeuralLink.isHeavyOrToolPrompt(promptBody)))) {
      const superRes = await superAgent.runSuperAgentLoop({
        userText: explicitCmd?.kind === 'mcp' ? explicitCmd.prompt : promptBody,
        mcpHub,
        activeWindowTitle: cachedForegroundApp || '',
        forcedServer: explicitCmd?.kind === 'mcp' ? explicitCmd.serverHint : '',
        lang: isEn ? 'en' : 'vi',
        maxSteps: 4,
        onStep: (st) => {
          if (st.shape) sendBotState(bot.id, st.shape, { durationMs: 4200, burst: st.phase === 'call' });
          if (st.statusText) sendHudStatus(st.statusText);
        },
        askBrainFn: (stepPrompt) =>
          askGeminiBrain(stepPrompt, {
            withScreen: false,
            bubbleReply: false,
            attachments: [],
            voiceInput: false,
            onPartial: null,
          }),
      });
      if (superRes?.handled) {
        if (Array.isArray(superRes.images) && superRes.images.length) {
          openOrbMedia(superRes.images.map((fp) => ({ filePath: fp })));
        }
        sendBotState(bot.id, superRes.state || 'spark', { durationMs: 4200, burst: true });
        return { ok: superRes.ok, state: superRes.state || 'spark', reply: superRes.reply, images: superRes.images || [] };
      }
    }
    // 2. Dispatch directly to live Antigravity desktop session with fast transcript completion + Stealth Hidden Chat!
    sendBotState(bot.id, 'calculating', { durationMs: 0, burst: true });
    let agyRes = null;
    if (liveAntiReady) {
      const liveRes = await antigravityLink.askAntigravityLive({
        prompt: antiTargetPrompt,
        model: bot.selectedModel || 'auto',
        hiddenMode: cfg.antigravityHiddenMode || 'ephemeral',
        botMeta: bot,
        onPartial,
        onProgress: (ev) => {
          if (ev.kind === 'tool') sendHudStatus(`✦ ${bot.name}: ${ev.tool}...`);
          else if (ev.kind === 'status') sendHudStatus(ev.text);
        },
      });
      if (!liveRes.fallbackCli) agyRes = liveRes;
    }
    if (!agyRes && mcpHub) {
      agyRes = await mcpHub.runAntigravityMission({
        prompt: antiTargetPrompt,
        model: bot.selectedModel || 'auto',
        isHeavy: AntigravityNeuralLink.isHeavyOrToolPrompt(antiTargetPrompt),
        botMeta: bot,
        lang,
        onProgress: (ev) => {
          if (ev.kind === 'tool') {
            sendHudStatus(`⚡ ${bot.name}: ${ev.tool}...`);
            sendBotState(bot.id, 'scanning', { durationMs: 2800 });
          } else if (ev.kind === 'text' && onPartial) {
            onPartial(ev.text);
          }
        },
      });
    }
    const okAnti = Boolean(agyRes?.ok);
    sendBotState(bot.id, okAnti ? 'spark' : 'alert', { durationMs: 3600, burst: true });
    return {
      ok: okAnti,
      state: okAnti ? 'spark' : 'alert',
      reply:
        agyRes?.reply ||
        (isEn
          ? 'Antigravity is not connected yet — reload Antigravity once (plugin `pateeez` is ready) or click **Login agy CLI** inside this bot settings.'
          : 'Antigravity chưa đồng bộ phiên live — hãy tải lại cửa sổ Antigravity 1 lần (plugin `pateeez` đã cài sẵn) hoặc bấm **Đăng nhập agy CLI** trong cài đặt bot này nhé!'),
    };
  }
  if (brain === 'claude_web' || brain === 'chatgpt_web') {
    if (!webSquad) throw new Error('Web Squad Bridge not ready.');
    const res = await webSquad.sendAndWait(brain, `${sysPrefix}${promptBody}`, {
      attachments: allAttach,
      timeoutMs: 120000,
      onPartial,
    });
    if (!res?.ok) {
      if (res?.rateLimited || isQuotaLimitText(res?.error)) {
        markBotTired(bot.id, res?.error || 'rate_limit');
        return { ok: false, rateLimited: true, provider: brain, state: 'tired', reply: res?.error || `${bot.name} đang hết lượt — nghỉ hồi pin chút nhé!` };
      }
      sendBotState(bot.id, 'alert', { durationMs: 3200 });
      return { ok: false, needLogin: Boolean(res?.needLogin), provider: brain, state: 'alert', reply: res?.error || `${bot.name} could not reply.` };
    }
    clearBotTired(bot.id);
    reply = String(res.reply || '').trim();
  } else if (brain === 'ollama') {
    reply = await askLocalOllamaStream({
      baseUrl: bot.ollamaUrl || cfg.ollamaUrl || 'http://127.0.0.1:11434',
      modelId: bot.selectedModel || bot.ollamaModel || cfg.ollamaModel || '',
      systemPrefix: sysPrefix,
      userText: promptBody,
      screenObj,
      attachments: validAttach,
      onPartial,
    });
  } else if (brain === 'api') {
    const prov = bot.apiProvider || cfg.apiProvider || 'openrouter';
    const key = bot.apiKey || (prov === 'gemini' ? cfg.geminiApiKey : cfg.openaiApiKey) || '';
    const model = bot.selectedModel || bot.apiModel || cfg.apiModel || (prov === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini');
    if (prov === 'gemini') {
      if (!key) throw new Error(isEn ? `Missing Gemini API key for ${bot.name}.` : `Chưa nhập Gemini API Key cho ${bot.name}.`);
      reply = await askGeminiApiStream(key, sysPrefix, promptBody, screenObj, validAttach, model, onPartial);
    } else {
      const endpoint = resolveOpenAiEndpoint(prov, bot.apiBaseUrl || cfg.apiBaseUrl || '');
      if (!key && !bot.apiBaseUrl) throw new Error(isEn ? `Missing API key for ${bot.name}.` : `Chưa nhập API Key cho ${bot.name}.`);
      reply = await askOpenAiCompatStream({ endpoint, apiKey: key, modelId: model, systemPrefix: sysPrefix, userText: promptBody, screenObj, attachments: validAttach, onPartial });
    }
  } else {
    if (!geminiBrowser) throw new Error('Gemini Web not ready.');
    const res = await geminiBrowser.sendAndWait(`${sysPrefix}${promptBody}`, {
      attachments: allAttach,
      timeoutMs: 120000,
      onPartial,
    });
    if (!res?.ok) {
      if (res?.rateLimited || isQuotaLimitText(res?.error)) {
        markBotTired(bot.id, res?.error || 'rate_limit');
        return { ok: false, rateLimited: true, provider: brain, state: 'tired', reply: res?.error || `${bot.name} chạm giới hạn lượt rồi, cho nghỉ xíu nha!` };
      }
      sendBotState(bot.id, 'alert', { durationMs: 3200 });
      return { ok: false, needLogin: Boolean(res?.needLogin), state: 'alert', reply: res?.error || 'Gemini Web error.' };
    }
    clearBotTired(bot.id);
    reply = String(res.reply || '').trim();
  }

  clearBotTired(bot.id);
  const endShape = Math.random() < 0.28
    ? getBotBrandLogoShape(bot)
    : (bot.persona === 'jarvis' ? 'idea' : bot.persona === 'genz' ? 'laugh' : 'wink');
  sendBotState(bot.id, endShape, { durationMs: 5500, burst: true });
  return { ok: true, state: endShape, reply: reply || 'Done.', previewDataUrl: screenObj?.dataUrl || null, botId: bot.id, botName: bot.name };
}

// =========================================================================
// MAIN COMMAND EXECUTION WITH CONCURRENT MULTI-BOT CHAT & REAL-TIME STREAMING
// =========================================================================
function showConcurrentAnswerBubble({ botId, text, state, badge, speakNow = false, forceSpeak = false, durationMs = 34000 }) {
  const targetId = botId || 'pateeez-prime';
  const showNow = () => {
    const pt = screen.getCursorScreenPoint();
    const c = getBotOrbCenter(targetId);
    const farFromUser = Math.hypot(c.x - pt.x, c.y - pt.y) > 760;

    // If another bot's bubble is already visible on screen, show this bot's answer in toastWin2 simultaneously!
    if (isToastVisible && activeToastBotId && activeToastBotId !== targetId) {
      if (farFromUser && squadPhysics && !isFissionMode()) {
        const disp = getPreferredSafeDisplay();
        squadPhysics.approachForSpeech(targetId, pt, disp?.workArea, durationMs);
      }
      showSecondaryToast({
        text,
        state,
        badge,
        anchorBotId: targetId,
        compact: false,
        isAnswer: true,
        speakNow,
        forceSpeak,
        durationMs,
      });
      return;
    }
    showWhisperToast({
      text,
      state,
      badge,
      anchorBotId: targetId,
      isAnswer: true,
      streaming: false,
      speakNow,
      forceSpeak,
      allowOverBar: true,
      parkRightMiddle: false,
      dockSideEdge: false,
      durationMs,
      approachCursor: farFromUser && !isFissionMode(),
    });
  };
  if (targetId !== 'pateeez-prime' && isFissionMode() && !fissionedBots.has(targetId)) {
    ensureBotSplitForSpeech(targetId, { holdMs: Math.max(28000, durationMs + 4000) }).then(showNow).catch(showNow);
    return;
  }
  showNow();
}

ipcMain.handle('hud:run-command', async (_e, payload) => {
  const rawUserText = String(payload?.text || '').trim();
  const displayLabel = String(payload?.displayLabel || rawUserText).trim();
  const attachments = Array.isArray(payload?.attachments) ? payload.attachments : [];
  const voiceInput = Boolean(payload?.voiceInput);
  const bubbleReply = Boolean(payload?.bubbleReply);
  const prof = proactive ? proactive.loadProfile() : {};
  const id = getIdentity(prof);
  const pLabel = getPersonaDisplayLabel(prof.persona, id.lang).toUpperCase();

  // Resolve target bot from @mention, /debate, payload.targetBotId, or Squad active target
  const mention = squad ? squad.parseMentionTarget(rawUserText) : null;
  let targetBotId = String(payload?.targetBotId || (squad ? squad.getActiveTargetId() : 'pateeez-prime'));
  let userText = rawUserText;
  if (mention) {
    targetBotId = mention.botId;
    userText = mention.cleanText || rawUserText;
  }
  const activeBots = squad ? squad.getActiveBots() : [];
  const isDebateMode = (targetBotId === 'all' || mention?.mode === 'debate') && activeBots.length >= 2;
  const targetBot = !isDebateMode && squad ? (squad.getBot(targetBotId) || squad.getBot('pateeez-prime')) : null;
  const lockKey = isDebateMode ? 'all' : (targetBot?.id || 'pateeez-prime');

  // Per-bot concurrency guard: NEVER blocks chatting with Bot B while Bot A is still thinking!
  if (busyBotIds.has(lockKey)) {
    const busyName = isDebateMode ? 'Squad' : (targetBot?.name || id.botName);
    return {
      ok: false,
      busy: true,
      botId: lockKey,
      state: 'thinking',
      reply: id.lang === 'en'
        ? `${busyName} is still answering your previous message — feel free to switch to another bot while waiting!`
        : `${busyName} vẫn đang xử lý câu trước — bạn có thể chọn con khác trên thanh Squad để hỏi song song nhé!`,
    };
  }
  setBotBusy(lockKey, true);

  if (isToastVisible && activeToastBotId === lockKey) {
    hideWhisperToast(false);
  }
  speechHoldUntil = Date.now() + 180000;

  // Pre-glide primary orb toward speaking stage WHILE Gemini thinks so bubble pops with 0ms arrival lag!
  if (bubbleReply && !isDragging && (isDebateMode || !targetBot || targetBot.isPrimary)) {
    const stagePt = computeSpeakingStagePos();
    if (Math.hypot(stagePt.x - orbPos.x, stagePt.y - orbPos.y) > 48) {
      commandPrimaryFlight(stagePt.x, stagePt.y, { fastMs: 1200, holdMs: 180000 });
    }
  }

  // Quantum Fission Mode: materialize target companion(s) straight out of Prime with mitosis animation!
  if (isFissionMode() && !isStealthHidden) {
    if (isDebateMode) {
      const subs = activeBots.filter((b) => !b.isPrimary).slice(0, 3);
      if (subs.length) {
        await Promise.all(
          subs.map((b, idx) => materializeFissionBot(b.id, { slotIdx: idx, totalSlots: subs.length, holdMs: 42000 }))
        );
      }
    } else if (targetBot && !targetBot.isPrimary) {
      await materializeFissionBot(targetBot.id, { slotIdx: 0, totalSlots: 1, holdMs: 32000 });
    }
  }

  // Fire Starlight Data Stream beam(s) from HUD Spotlight right into target orb(s)!
  if (isDebateMode) {
    fireHudToBotsStream(activeBots.slice(0, 3).map((b) => b.id));
  } else {
    fireHudToBotsStream([targetBot?.id || 'pateeez-prime']);
  }

  let lastStreamPush = 0;
  let bubbleStreamOpened = false;
  const streamBotId = targetBot?.id || 'pateeez-prime';
  const streamBadge = targetBot && !targetBot.isPrimary ? targetBot.name.toUpperCase() : `${id.botUpper} · ${pLabel}`;
  const handlePartial = (partialRaw) => {
    const stripped = extractAndStripAiMemory(String(partialRaw || '').replace(/\[TIMER\s*:[^\]]*\]?/gi, '')).cleanText;
    const cleanPartial = stripped.trim();
    if (!cleanPartial || cleanPartial.length < 4) return;
    if (
      /^(?:đang tạo hình ảnh|đang vẽ|creating.*image|generating.*image|loading.*image|đang tư duy|thinking)/i.test(cleanPartial) ||
      (/nano banana|imagen/i.test(cleanPartial) && cleanPartial.length < 130)
    ) {
      return;
    }
    const now = Date.now();
    if (now - lastStreamPush < 85) return;
    lastStreamPush = now;

    if (hudWin && !hudWin.isDestroyed()) {
      hudWin.webContents.send('hud:stream-chunk', { text: cleanPartial, botId: lockKey });
    }
    if (bubbleReply && !isDebateMode && toastWin && !toastWin.isDestroyed()) {
      if (!bubbleStreamOpened) {
        bubbleStreamOpened = true;
        showWhisperToast({
          text: cleanPartial,
          state: 'smile',
          badge: streamBadge,
          anchorBotId: streamBotId,
          isAnswer: true,
          streaming: true,
          speakNow: false,
          allowOverBar: true,
          durationMs: 60000,
        });
      } else {
        toastWin.webContents.send('toast:stream', { text: cleanPartial });
      }
    }
  };

  try {
    // --- MULTI-BOT GROUP /debate CHAIN (Bot #1 -> Star Stream -> Bot #2 -> Bot #3) ---
    if (isDebateMode) {
      const participants = activeBots.slice(0, 3);
      const turns = [];
      let prevTurn = null;
      for (let i = 0; i < participants.length; i += 1) {
        const b = participants[i];
        if (i > 0 && prevTurn) {
          fireBotToBotStream(participants[i - 1].id, b.id);
          await new Promise((r) => setTimeout(r, 420));
        }
        let r;
        if (b.isPrimary && i === 0) {
          r = await executeCommand(userText, {
            withScreen: Boolean(payload?.withScreen),
            bubbleReply: true,
            attachments,
            voiceInput,
            onPartial: (txt) => handlePartial(`**${b.name}:** ${txt}`),
          });
        } else {
          r = await askCompanionBotBrain(b, userText, {
            attachments: i === 0 ? attachments : [],
            withScreen: i === 0 && Boolean(payload?.withScreen),
            bubbleReply: true,
            debateContext: prevTurn,
            onPartial: (txt) => {
              const joined = turns.map((t) => `**● ${t.name}:** ${t.reply}`).concat(`**● ${b.name}:** ${txt}`).join('\n\n---\n\n');
              handlePartial(joined);
            },
          });
        }
        const ans = String(r?.reply || '').trim();
        if (ans) {
          turns.push({ botId: b.id, name: b.name, reply: ans, state: r?.state || 'wink' });
          prevTurn = { prevBotName: b.name, prevReply: ans };
          if (bubbleReply) {
            if (i === 0) {
              showWhisperToast({
                text: ans,
                state: r?.state || 'wink',
                badge: `${b.name.toUpperCase()} · SQUAD`,
                anchorBotId: b.id,
                isAnswer: true,
                speakNow: voiceInput || Boolean(loadConfig().autoSpeak),
                forceSpeak: voiceInput,
                allowOverBar: true,
                durationMs: 36000,
              });
            } else {
              showSecondaryToast({
                text: ans,
                state: r?.state || 'smirk',
                badge: `${b.name.toUpperCase()} · SQUAD`,
                anchorBotId: b.id,
                compact: false,
                isAnswer: true,
                durationMs: 36000,
              });
            }
          }
        }
      }
      const combinedMd = turns.map((t) => `**● ${t.name}:**\n${t.reply}`).join('\n\n---\n\n') || (id.lang === 'en' ? 'No bots replied.' : 'Chưa có bot nào phản hồi.');
      if (displayLabel && turns.length) {
        appendTurnToActiveSession(displayLabel, combinedMd, 'spark', null, []);
      }
      return { ok: turns.length > 0, state: 'spark', reply: combinedMd, botName: 'SQUAD', botId: 'all', turns };
    }

    // --- NON-PRIMARY COMPANION BOT SINGLE CHAT ---
    if (targetBot && !targetBot.isPrimary) {
      if (squadPhysics && !isFissionMode()) {
        const disp = getPreferredSafeDisplay();
        squadPhysics.huddleNearSpeaker(targetBot.id, disp?.workArea);
      }
      const res = await askCompanionBotBrain(targetBot, userText, {
        attachments,
        withScreen: Boolean(payload?.withScreen),
        bubbleReply,
        onPartial: handlePartial,
      });
      const taggedReply = res?.reply ? `**● ${targetBot.name}:** ${res.reply}` : '';
      if (displayLabel && res?.reply) {
        appendTurnToActiveSession(displayLabel, taggedReply, res.state || 'wink', res.previewDataUrl || null, []);
      }
      if (bubbleReply && res?.reply) {
        showConcurrentAnswerBubble({
          botId: targetBot.id,
          text: res.reply,
          state: res.state || 'wink',
          badge: `${targetBot.name.toUpperCase()}`,
          speakNow: voiceInput || Boolean(loadConfig().autoSpeak),
          forceSpeak: voiceInput,
          durationMs: 34000,
        });
      }
      return { ...res, reply: bubbleReply ? res.reply : taggedReply, botId: targetBot.id, botName: targetBot.name };
    }

    // --- PRIMARY BOT (PATEEEZ) — 100% ORIGINAL FULL POWER ---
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

        showConcurrentAnswerBubble({
          botId: 'pateeez-prime',
          text: res.reply,
          state: res.state || 'smile',
          badge,
          speakNow: voiceInput || Boolean(loadConfig().autoSpeak),
          forceSpeak: voiceInput,
          durationMs: 34000,
        });
      }
    }
    return { ...res, botId: 'pateeez-prime' };
  } catch (err) {
    const errId = targetBot?.id || 'pateeez-prime';
    const isLim = isQuotaLimitText(err?.message);
    if (isLim) {
      markBotTired(errId, err?.message || 'rate_limit');
    } else if (targetBot && !targetBot.isPrimary) {
      sendBotState(targetBot.id, 'alert', { durationMs: 2800 });
    } else if (life) {
      life.onAiComplete('alert', { ok: false });
    } else {
      sendOrbState('alert', { durationMs: 2800 });
    }
    if (bubbleReply) {
      showConcurrentAnswerBubble({
        botId: errId,
        text: err.message || 'Error',
        state: isLim ? 'tired' : 'alert',
        badge: targetBot ? targetBot.name.toUpperCase() : `${id.botUpper} · ${pLabel}`,
        speakNow: false,
        durationMs: 12000,
      });
    }
    return { ok: false, state: 'alert', reply: err.message, botId: lockKey };
  } finally {
    setBotBusy(lockKey, false);
    if (!isToastVisible && !orbMediaOpen && busyBotIds.size === 0) speechHoldUntil = 0;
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
    else if (finalOutcome === 'loss') mood = 'lol_defeat';
    else if (/league of legends/i.test(gameName)) mood = champShape;

    const badgeTag =
      finalOutcome === 'win'
        ? isEn ? '🏆 VICTORY REVIEW' : '🏆 CHÚC MỪNG CHIẾN THẮNG'
        : finalOutcome === 'loss'
        ? isEn ? '💔 DEFEAT COMFORT' : '💔 CHIA BUỒN & CỔ VŨ'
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
    if (isInGame || isStealthHidden || blockedGameDisplayId != null) {
      isInGame = false;
      isStealthHidden = false;
      fullscreenDisplayId = null;
      blockedGameDisplayId = null;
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
      const shot = await captureScreenJpeg(1280, 720, false, lastGameDisplayId);
      await runPostMatchEvaluation({
        gameName: 'League of Legends',
        outcome: sessSnap.lolStats.outcome,
        durationMin: durMin,
        statsSummary: sessSnap.lolStats.statsSummary,
        screenshotPath: shot?.filePath || '',
      });
    }, 2200);
  }

  // --- CASE 1: USER IS FOCUSED INSIDE AN ACTIVE GAME WINDOW ---
  // Multi-monitor: HOP orbs onto a free monitor & keep them alive cheering! Single-monitor: Stealth Hide!
  if (gInfo.isGame) {
    clearTimeout(gameExitGraceTimer);
    gameExitGraceTimer = null;

    const gameDisp = getDisplayForRect(activeWorkRect);
    if (gameDisp) {
      lastGameDisplayId = gameDisp.id;
      blockedGameDisplayId = gameDisp.id;
    }
    const safeDisps = screen.getAllDisplays().filter((d) => !gameDisp || d.id !== gameDisp.id);
    const hasSideMonitor = safeDisps.length >= 1;
    const enteringGame = !isInGame;
    isInGame = true;

    if (hasSideMonitor) {
      isStealthHidden = false;
      fullscreenDisplayId = gameDisp ? gameDisp.id : null;
      // Ensure orb stays alive and immediately evacuates off the game monitor in 1 frame!
      if (orbWin && !orbWin.isDestroyed() && !orbWin.isVisible()) {
        orbWin.webContents.send('orb:pause', { paused: false });
        orbWin.showInactive();
      }
      for (const cw of companionWins.values()) {
        if (cw && !cw.isDestroyed() && !cw.isVisible()) {
          cw.webContents.send('orb:pause', { paused: false });
          cw.showInactive();
        }
      }
      if (squadPhysics && gameDisp?.bounds) {
        const safeWas = safeDisps.map((d) => d.workArea).filter(Boolean);
        const evacuated = squadPhysics.evacuateDisplay(gameDisp.bounds, safeWas, now);
        if (evacuated || enteringGame) {
          const pBody = squadPhysics.get('pateeez-prime');
          if (pBody) {
            orbPos.x = pBody.x;
            orbPos.y = pBody.y;
            orbTarget.x = pBody.tx;
            orbTarget.y = pBody.ty;
            setOrbPosition(orbPos.x, orbPos.y);
            fastFlyUntil = now + 1800;
          }
          if (enteringGame && !isToastVisible && !isHudOpen) {
            if (life) life.setManualShape(lolProcessActive ? 'yasuo_q' : 'gaming', { burst: true, priority: 4 });
            else sendOrbState(lolProcessActive ? 'yasuo_q' : 'gaming', { durationMs: 0, burst: true });
          }
        }
      }
    } else if (!isStealthHidden) {
      isStealthHidden = true;
      fullscreenDisplayId = gameDisp ? gameDisp.id : null;
      hideWhisperToast(false);
      if (orbWin && !orbWin.isDestroyed() && orbWin.isVisible() && !isHudOpen && !orbMediaOpen) {
        orbWin.webContents.send('orb:pause', { paused: true });
        orbWin.hide();
      }
      for (const cw of companionWins.values()) {
        if (cw && !cw.isDestroyed()) {
          cw.webContents.send('orb:pause', { paused: true });
          cw.hide();
        }
      }
      recallAntigravityAgentClones({ immediate: true });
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

    // Local 0-cost Windows OCR for Victory / Defeat / Chicken Dinner / Top 1 across ALL games (explicitly capturing the game monitor!)
    if (!sess.celebrated && elapsedSec >= 90 && now - sess.lastOcrAt >= 10000 && winDaemon) {
      sess.lastOcrAt = now;
      const shot = await captureScreenJpeg(1280, 720, false, gameDisp?.id || lastGameDisplayId);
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

  // Keep game monitor strictly blocked even if user briefly Alt-Tabs to Discord/browser on another screen while the match is still running!
  const activeGameStillOpen = Boolean(cachedRunningGames.lolInGame || cachedRunningGames.activeGameProc);
  if (activeGameStillOpen && lastGameDisplayId != null) {
    blockedGameDisplayId = lastGameDisplayId;
  } else if (!activeGameStillOpen) {
    blockedGameDisplayId = null;
  }

  // --- CASE 2: USER LEFT ACTIVE GAME FOCUS (POST-GAME LOBBY, ALT-TAB, OR GAME CLOSED) ---
  if (isInGame) {
    isInGame = false;
    isStealthHidden = false;
    fullscreenDisplayId = null;
    if (orbWin && !orbWin.isDestroyed() && !orbWin.isVisible()) {
      const dock = computeSpeakingStagePos();
      orbPos.x = dock.x;
      orbPos.y = dock.y;
      orbTarget.x = dock.x;
      orbTarget.y = dock.y;
      setOrbPosition(orbPos.x, orbPos.y);
      orbWin.webContents.send('orb:pause', { paused: false });
      orbWin.showInactive();
    }
    for (const cw of companionWins.values()) {
      if (cw && !cw.isDestroyed()) {
        cw.webContents.send('orb:pause', { paused: false });
        cw.showInactive();
      }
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
          const shot = await captureScreenJpeg(1280, 720, false, lastGameDisplayId);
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
          const shot = await captureScreenJpeg(1280, 720, false, lastGameDisplayId);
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
          speakNow: Boolean(loadConfig().proactiveSpeak),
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
          speakNow: Boolean(loadConfig().proactiveSpeak),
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
          speakNow: Boolean(loadConfig().proactiveSpeak),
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

// =========================================================================
// SQUAD IPC HANDLERS & STARLIGHT STREAM LIFECYCLE
// =========================================================================
ipcMain.on('stream:idle', () => {
  clearTimeout(streamHideTimer);
  if (streamWin && !streamWin.isDestroyed()) streamWin.hide();
});

ipcMain.handle('squad:get', () => getEnrichedSquadSnapshot());

ipcMain.handle('squad:set-active', (_e, botId) => {
  if (!squad) return null;
  const nextId = squad.setActiveTargetId(String(botId || 'pateeez-prime'));
  const sel = nextId !== 'all' ? squad.getBot(nextId) : null;
  if (sel) {
    const logo = getBotBrandLogoShape(sel);
    if (sel.isPrimary) {
      if (life) life.playSequence([{ shape: logo, ms: 2200, burst: true }], { priority: 3, tag: 'brand_pick' });
    } else if (isFissionMode() && !isStealthHidden) {
      // Switching to a companion in Fission mode splits it out dramatically with its brand logo!
      materializeFissionBot(sel.id, { slotIdx: 0, totalSlots: 1, holdMs: 28000, showLogo: true }).catch(() => {});
    } else {
      sendBotState(sel.id, logo, { durationMs: 2200, burst: true });
    }
  }
  const snap = getEnrichedSquadSnapshot();
  if (hudWin && !hudWin.isDestroyed()) hudWin.webContents.send('hud:squad-updated', snap);
  return snap;
});

ipcMain.on('squad:preview-look', (_e, payload) => {
  const id = String(payload?.botId || '');
  if (!id) return;
  const w = getBotWindow(id);
  if (!w || w.isDestroyed()) return;
  const patch = {};
  if (payload.avatarForm) patch.avatarForm = payload.avatarForm;
  if (payload.orbSkin) patch.orbSkin = payload.orbSkin;
  if (payload.palette) patch.palette = payload.palette;
  if (payload.customColor) patch.customColor = payload.customColor;
  w.webContents.send('orb:config', patch);
  if (payload.avatarForm) {
    if (id === 'pateeez-prime' && life) life.setManualShape('sphere', { burst: true });
    else sendBotState(id, 'sphere', { durationMs: 0, burst: true });
  }
});

ipcMain.on('squad:preview-size', (_e, payload) => {
  const id = String(payload?.botId || '');
  const sc = Number(payload?.scale);
  if (!id || !Number.isFinite(sc)) return;
  applyBotWindowSize(id, sc);
  if (squadPhysics) {
    const b = squadPhysics.get(id);
    if (b) {
      b.r = Math.round(54 * clamp(sc, 0.55, 1.50));
      b.mass = Math.max(0.30, Number((sc * sc).toFixed(3)));
    }
  }
});

ipcMain.on('squad:preview-position', (_e, payload) => {
  const id = String(payload?.botId || '');
  const zone = String(payload?.zone || 'auto');
  if (!id || !squadPhysics) return;
  const disp = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()) || screen.getPrimaryDisplay();
  const wa = disp?.workArea || { x: 0, y: 0, width: 1920, height: 1040 };
  squadPhysics.previewHomeZone(id, zone, wa, payload?.rx ?? null, payload?.ry ?? null);
  sendBotState(id, 'wink', { durationMs: 1800, burst: true });
});

ipcMain.handle('squad:capture-position', (_e, botId) => {
  const id = String(botId || '');
  if (!id || !squad) return { ok: false };
  const c = getBotOrbCenter(id);
  const disp = screen.getDisplayNearestPoint({ x: Math.round(c.x), y: Math.round(c.y) }) || screen.getPrimaryDisplay();
  const wa = disp?.workArea || { x: 0, y: 0, width: 1920, height: 1040 };
  const rx = Number(clamp((c.x - wa.x) / Math.max(1, wa.width), 0.03, 0.97).toFixed(3));
  const ry = Number(clamp((c.y - wa.y) / Math.max(1, wa.height), 0.04, 0.96).toFixed(3));
  const res = squad.upsertBot({ id, homeZone: 'custom', homeRx: rx, homeRy: ry });
  syncSquadWindows();
  sendBotState(id, 'spark', { durationMs: 1800, burst: true });
  return { ...res, rx, ry, squad: getEnrichedSquadSnapshot() };
});

function applyPrimaryBotToMainConfig(bot) {
  if (!bot) return;
  if (proactive) {
    proactive.profile.botName = bot.name;
    proactive.profile.selfRef = bot.selfRef;
    proactive.profile.addressUser = bot.addressUser;
    proactive.profile.persona = bot.persona;
    proactive.profile.customPersonaNote = bot.customPersonaNote;
    proactive.saveProfile();
  }
  const cfg = loadConfig();
  const mappedMode =
    ['claude_web', 'chatgpt_web', 'antigravity', 'ollama', 'api'].includes(bot.brain)
      ? bot.brain
      : 'web';
  const nextCfg = {
    ...cfg,
    brainMode: mappedMode,
    palette: bot.palette,
    customColor: bot.customColor,
    orbSkin: bot.orbSkin,
    avatarForm: bot.avatarForm,
    orbScale: bot.scale,
    smartVisionEnabled: Boolean(bot.smartVisionEnabled),
    smartVisionIntervalSec: Number(bot.smartVisionIntervalSec) || 180,
    smartVisionModel: String(bot.smartVisionModel || '').trim(),
  };
  if (bot.ollamaUrl) nextCfg.ollamaUrl = bot.ollamaUrl;
  if (bot.ollamaModel) nextCfg.ollamaModel = bot.ollamaModel;
  if (bot.apiProvider) nextCfg.apiProvider = bot.apiProvider;
  if (bot.apiModel) nextCfg.apiModel = bot.apiModel;
  if (typeof bot.apiBaseUrl === 'string') nextCfg.apiBaseUrl = bot.apiBaseUrl;
  if (bot.apiKey) {
    if (bot.apiProvider === 'gemini') nextCfg.geminiApiKey = bot.apiKey;
    else nextCfg.openaiApiKey = bot.apiKey;
  }
  writeJsonSafe(CONFIG_PATH, nextCfg);
  refreshTrayIdentity();
}

ipcMain.handle('squad:save-bot', (_e, rawBot) => {
  if (!squad) return { ok: false };
  const res = squad.upsertBot(rawBot || {});
  if (res.ok && res.bot?.isPrimary) {
    applyPrimaryBotToMainConfig(res.bot);
  }
  syncSquadWindows();
  syncAntigravityLinkWithSquad().catch(() => {});
  return { ...res, squad: getEnrichedSquadSnapshot(), antiStatus: antigravityLink ? antigravityLink.getPluginStatus() : null };
});

ipcMain.handle('squad:set-primary', async (_e, targetId) => {
  if (!squad) return { ok: false };
  const res = squad.promoteToPrimary(String(targetId || ''));
  if (!res.ok) return res;
  applyPrimaryBotToMainConfig(res.primary);
  syncSquadWindows();
  await syncAntigravityLinkWithSquad().catch(() => {});
  const logo = getBotBrandLogoShape(res.primary);
  if (life) life.playSequence([{ shape: logo, ms: 2600, burst: true }], { priority: 4, tag: 'primary_swap' });
  else sendOrbState(logo, { durationMs: 2600, burst: true });
  sendOrbSfx('summon');
  const snap = getEnrichedSquadSnapshot();
  if (hudWin && !hudWin.isDestroyed()) hudWin.webContents.send('hud:squad-updated', snap);
  return {
    ok: true,
    primary: res.primary,
    squad: snap,
    profile: proactive ? proactive.loadProfile() : null,
    config: loadConfig(),
    antiStatus: antigravityLink ? antigravityLink.getPluginStatus() : null,
  };
});

ipcMain.handle('squad:toggle-bot', async (_e, payload) => {
  if (!squad) return { ok: false };
  const res = squad.toggleBot(payload?.id, typeof payload?.enabled === 'boolean' ? payload.enabled : null);
  syncSquadWindows();
  await syncAntigravityLinkWithSquad().catch(() => {});
  if (res.ok && res.bot?.enabled && !res.bot.isPrimary) {
    setTimeout(() => fireBotToBotStream('pateeez-prime', res.bot.id), 320);
  }
  return { ...res, squad: getEnrichedSquadSnapshot(), antiStatus: antigravityLink ? antigravityLink.getPluginStatus() : null };
});

ipcMain.handle('squad:delete-bot', async (_e, id) => {
  if (!squad) return { ok: false };
  botTiredMap.delete(id);
  const res = squad.deleteBot(id);
  syncSquadWindows();
  await syncAntigravityLinkWithSquad().catch(() => {});
  return { ...res, squad: getEnrichedSquadSnapshot(), antiStatus: antigravityLink ? antigravityLink.getPluginStatus() : null };
});

ipcMain.handle('squad:set-options', async (_e, opts) => {
  if (!squad) return null;
  const prevMode = squad.state.displayMode;
  squad.setOptions(opts || {});
  const nextMode = squad.state.displayMode;
  if (prevMode !== nextMode) {
    if (nextMode === 'fission') {
      recallAllFissionBots();
    } else {
      // Transitioning Fission -> Parallel: fan out all sleeping companions with Quantum Mitosis!
      const subs = squad.getActiveBots().filter((b) => !b.isPrimary);
      subs.forEach((b, idx) => {
        if (!fissionedBots.has(b.id)) {
          materializeFissionBot(b.id, { slotIdx: idx, totalSlots: subs.length, holdMs: 60000, showLogo: true, force: true });
        }
      });
      setTimeout(() => {
        fissionedBots.clear();
        syncSquadWindows();
      }, 950);
    }
  }
  const snap = getEnrichedSquadSnapshot();
  if (hudWin && !hudWin.isDestroyed()) hudWin.webContents.send('hud:squad-updated', snap);
  return snap;
});

ipcMain.handle('squad:fission-recall', () => {
  const count = recallAllFissionBots();
  return { ok: true, recalled: count };
});

// =========================================================================
// ANTIGRAVITY MCP HUB & `agy` CLI IPC HANDLERS
// =========================================================================
ipcMain.handle('mcp:status', () => {
  if (!mcpHub) return { servers: [], enabledCount: 0, runningCount: 0, totalCachedTools: 0, agyAvailable: false, agyAgents: [] };
  mcpHub.reloadRegistry();
  return mcpHub.getSnapshot();
});

ipcMain.handle('mcp:refresh', async (_e, force = false) => {
  if (!mcpHub) return { servers: [], enabledCount: 0, runningCount: 0, totalCachedTools: 0 };
  return await mcpHub.discoverAllEnabled(Boolean(force));
});

ipcMain.handle('mcp:toggle-server', (_e, { name, enabled } = {}) => {
  if (!mcpHub) return { ok: false };
  return mcpHub.setServerEnabled(String(name || ''), Boolean(enabled));
});

ipcMain.handle('mcp:add-server', (_e, payload) => {
  if (!mcpHub) return { ok: false };
  return mcpHub.addCustomServer(payload || {});
});

ipcMain.handle('mcp:remove-server', (_e, name) => {
  if (!mcpHub) return { ok: false };
  return mcpHub.removeCustomServer(String(name || ''));
});

ipcMain.handle('mcp:agy-login', () => {
  if (!mcpHub) return { ok: false };
  return { ok: mcpHub.openAgyLoginTerminal() };
});

// =========================================================================
// ANTIGRAVITY TWO-WAY NEURAL LINK IPC (OPTIONAL PLUGIN + LIVE EXPRESSION SYNC)
// =========================================================================
ipcMain.handle('antigravity:status', () => {
  if (!antigravityLink) return { antigravityDetected: false, linkEnabled: false, pluginInstalled: false };
  return antigravityLink.getPluginStatus();
});

ipcMain.handle('antigravity:toggle', async (_e, { enabled } = {}) => {
  const next = Boolean(enabled);
  if (squad) {
    const ab = squad.getAntigravityBot(false);
    if (ab && !ab.isPrimary) {
      squad.toggleBot(ab.id, next);
      syncSquadWindows();
      if (hudWin && !hudWin.isDestroyed()) {
        hudWin.webContents.send('hud:squad-updated', getEnrichedSquadSnapshot());
      }
    }
  }
  await syncAntigravityLinkWithSquad().catch(() => {});
  return { ok: true, status: antigravityLink ? antigravityLink.getPluginStatus() : null, squad: getEnrichedSquadSnapshot() };
});

ipcMain.handle('antigravity:sync-plugin', async () => {
  if (!antigravityLink) return { ok: false, error: 'Bridge chưa sẵn sàng.' };
  const activeAntiBot = squad ? squad.getAntigravityBot(true) : null;
  const enable = Boolean(activeAntiBot);
  const res = antigravityLink.installOrSyncPlugin({ enable });
  if (enable && !antigravityLink.enabled) {
    await antigravityLink.start({ syncPlugin: false });
  }
  return { ok: res.ok, error: res.error, status: antigravityLink.getPluginStatus() };
});

ipcMain.handle('antigravity:test-sync', async () => {
  if (!antigravityLink) return { ok: false };
  if (!antigravityLink.enabled && squad) {
    const ab = squad.getAntigravityBot(false);
    if (ab && !ab.enabled) {
      squad.toggleBot(ab.id, true);
      syncSquadWindows();
      await syncAntigravityLinkWithSquad().catch(() => {});
    }
  }
  if (!antigravityLink.enabled) return { ok: false, error: 'Hãy bật bot ANTIGRAVITY trước nhé!' };
  // Choreographed multi-agent Antigravity fission showcase: splits AA CAD -> AA 3D -> AA CODE right out of ANTIGRAVITY, then fuses back!
  antigravityLink.handleHookEvent({ hookEventName: 'PreInvocation', invocationNum: 0, modelName: 'antigravity-preview' });
  setTimeout(() => {
    if (!antigravityLink?.enabled) return;
    antigravityLink.handleHookEvent({ hookEventName: 'PreToolUse', toolCall: { name: 'autocad-pro', args: { action: 'drawing_info' } } });
  }, 450);
  setTimeout(() => {
    if (!antigravityLink?.enabled) return;
    antigravityLink.handleHookEvent({ hookEventName: 'PreToolUse', toolCall: { name: 'sketchup', args: { action: 'create_room' } } });
  }, 1550);
  setTimeout(() => {
    if (!antigravityLink?.enabled) return;
    antigravityLink.handleHookEvent({ hookEventName: 'PreToolUse', toolCall: { name: 'edit_file', args: { Path: 'orb.js' } } });
  }, 2650);
  setTimeout(() => {
    if (!antigravityLink?.enabled) return;
    antigravityLink.handleHookEvent({ hookEventName: 'Stop', terminationReason: 'NO_TOOL_CALL' });
  }, 5400);
  return { ok: true };
});

ipcMain.handle('antigravity:cleanup-chats', async (_e, opts = {}) => {
  if (!antigravityLink) return { ok: false, count: 0 };
  return await antigravityLink.cleanupOldPateeezChats({ deleteEmpty: Boolean(opts?.deleteEmpty) });
});

ipcMain.handle('squad:login-web', async (_e, provider) => {
  const prov = String(provider || 'gemini_web');
  isPinnedForLogin = true;
  const disp = screen.getPrimaryDisplay().workArea;
  const bounds = {
    x: Math.round(disp.x + (disp.width - Math.min(980, disp.width - 120)) / 2),
    y: Math.round(disp.y + (disp.height - Math.min(720, disp.height - 100)) / 2),
    w: Math.min(980, disp.width - 120),
    h: Math.min(720, disp.height - 100),
  };
  if (prov === 'gemini_web' && geminiBrowser) {
    const st = await geminiBrowser.launch({ visible: true, bounds }).catch((e) => ({ error: e.message }));
    return { ok: !st?.error, status: st };
  }
  if (webSquad && webSquad.isSupported(prov)) {
    return await webSquad.openLogin(prov, bounds);
  }
  return { ok: false, error: 'Unsupported provider.' };
});

ipcMain.handle('squad:demo', async (_e, action) => {
  if (!squad || !squadPhysics) return { ok: false };
  const active = squad.getActiveBots();
  const disp = screen.getPrimaryDisplay();
  const wa = disp?.workArea || { x: 0, y: 0, width: 1920, height: 1040 };
  if (action === 'fission') {
    closeHud();
    const subs = active.filter((b) => !b.isPrimary);
    if (!subs.length) return { ok: false, error: 'Need at least 2 active bots.' };
    // Full 4-phase Quantum Fission Showcase: Split -> Brand Logo Flex -> Merge back!
    const wasParallel = !isFissionMode();
    if (wasParallel) {
      subs.forEach((b) => {
        const cw = companionWins.get(b.id);
        if (cw && !cw.isDestroyed()) { try { cw.hide(); } catch (_) {} }
        squadPhysics.setDormant(b.id, true);
      });
    }
    await Promise.all(
      subs.map((b, idx) => materializeFissionBot(b.id, { slotIdx: idx, totalSlots: subs.length, holdMs: 5200, showLogo: true, force: true }))
    );
    if (subs.length >= 1) {
      const prof = proactive ? proactive.loadProfile() : {};
      const banter = squad.pickLocalBanter('brand_flex', active[0], subs[0], { lang: getCurrentLang(), userName: prof.userName });
      if (banter) setTimeout(() => playBanterRelay(active[0], subs[0], banter, { force: true }), 550);
    }
    if (!wasParallel) {
      setTimeout(() => {
        subs.forEach((b) => {
          if (!busyBotIds.has(b.id)) recallFissionBot(b.id);
        });
      }, 6200);
    } else {
      setTimeout(() => {
        fissionedBots.clear();
        syncSquadWindows();
      }, 4800);
    }
    return { ok: true };
  }
  if (action === 'fusion') {
    recallAllFissionBots();
    return { ok: true };
  }
  // Ensure clones are materialized before running multi-bot physics demos while in Fission mode
  if (isFissionMode() && ['brand_flex', 'orbit', 'gravity', 'train', 'scatter', 'flyby', 'collision', 'banter'].includes(action)) {
    const subs = active.filter((b) => !b.isPrimary);
    if (subs.length) {
      await Promise.all(
        subs.map((b, idx) => materializeFissionBot(b.id, { slotIdx: idx, totalSlots: subs.length, holdMs: 12000 }))
      );
    }
  }
  if (action === 'dock') {
    squadPhysics.forceEdgeFormation(wa);
    return { ok: true };
  }
  if (action === 'stream') {
    fireHudToBotsStream(active.map((b) => b.id));
    return { ok: true };
  }
  if (action === 'brand_flex') {
    closeHud();
    active.forEach((b, idx) => {
      const sh = getBotBrandLogoShape(b);
      setTimeout(() => {
        if (b.isPrimary && life) life.playSequence([{ shape: sh, ms: 5200, burst: true }], { priority: 5, tag: 'brand_flex' });
        else sendBotState(b.id, sh, { durationMs: 5200, burst: true });
        sendBotSfx(b.id, 'bloom');
      }, idx * 140);
    });
    if (active.length >= 2) {
      const prof = proactive ? proactive.loadProfile() : {};
      const banter = squad.pickLocalBanter('brand_flex', active[0], active[1], { lang: getCurrentLang(), userName: prof.userName });
      if (banter) setTimeout(() => playBanterRelay(active[0], active[1], banter, { force: true }), 420);
    }
    return { ok: true };
  }
  if (action === 'orbit') {
    closeHud();
    const ob = squadPhysics.triggerBinaryOrbit(wa, Date.now(), { force: true });
    if (ob) {
      const bA = squad.getBot(ob.aId);
      const bB = ob.bId ? squad.getBot(ob.bId) : null;
      if (bA) sendBotState(bA.id, getBotBrandLogoShape(bA), { durationMs: 4600, burst: true });
      if (bB) {
        sendBotState(bB.id, getBotBrandLogoShape(bB), { durationMs: 4600, burst: true });
        setTimeout(() => fireBotToBotStream(bA.id, bB.id), 300);
      }
    }
    return { ok: Boolean(ob) };
  }
  if (action === 'gravity') {
    closeHud();
    const gd = squadPhysics.triggerGravityBounce(wa, Date.now());
    if (gd) {
      gd.ids.forEach((id) => sendBotState(id, 'shock', { durationMs: 1600, burst: true }));
    }
    return { ok: Boolean(gd) };
  }
  if (action === 'train') {
    closeHud();
    const tr = squadPhysics.triggerFollowTrain(wa, Date.now(), { force: true });
    if (tr) {
      tr.ids.forEach((id, k) => sendBotState(id, k === 0 ? 'spark' : 'wink', { durationMs: 3200, burst: k === 0 }));
    }
    return { ok: Boolean(tr) };
  }
  if (action === 'scatter') {
    closeHud();
    const sc = squadPhysics.triggerScatterBurst(wa, Date.now());
    if (sc) {
      sc.ids.forEach((id) => {
        sendBotState(id, 'laugh', { durationMs: 2400, burst: true });
        sendBotSfx(id, 'bounce');
      });
    }
    return { ok: Boolean(sc) };
  }
  if (action === 'flyby') {
    closeHud();
    const fb = squadPhysics.triggerFlyBy(wa, Date.now());
    if (fb) {
      sendBotState(fb.leadId, 'wink', { durationMs: 2400, burst: true });
      sendBotSfx(fb.leadId, 'summon');
      if (fb.buddyId) {
        sendBotState(fb.buddyId, 'laugh', { durationMs: 2400, burst: true });
        setTimeout(() => fireBotToBotStream(fb.leadId, fb.buddyId), 260);
      }
    }
    return { ok: Boolean(fb) };
  }
  if (active.length < 2) return { ok: false, error: 'Need at least 2 active bots.' };
  if (action === 'collision') {
    closeHud();
    const hit = squadPhysics.triggerDemoCollision(wa);
    if (hit) {
      const pBody = squadPhysics.get('pateeez-prime');
      if (pBody) {
        orbPos.x = pBody.x; orbPos.y = pBody.y;
        orbVel.x = pBody.vx; orbVel.y = pBody.vy;
        isThrown = true;
        setOrbPosition(orbPos.x, orbPos.y);
      }
    }
    return { ok: true };
  }
  if (action === 'banter') {
    closeHud();
    const prof = proactive ? proactive.loadProfile() : {};
    const banter = squad.pickLocalBanter('tease', active[0], active[1], { lang: getCurrentLang(), userName: prof.userName, activeApp: cachedForegroundApp });
    if (banter) playBanterRelay(active[0], active[1], banter, { force: true });
    return { ok: true };
  }
  return { ok: false };
});

ipcMain.handle('hud:list-models', async (_e, arg) => {
  const force = typeof arg === 'object' ? Boolean(arg?.force) : Boolean(arg);
  const reqBotId = typeof arg === 'object' && arg?.botId ? String(arg.botId) : (squad ? squad.getActiveTargetId() : 'pateeez-prime');
  const activeBot = squad && reqBotId !== 'all' ? squad.getBot(reqBotId) : null;
  const cfg = loadConfig();
  const isEn = getCurrentLang() === 'en';

  // Non-primary companion OR promoted primary using Claude/ChatGPT/Antigravity -> read real models from THAT bot's brain!
  if (activeBot && (!activeBot.isPrimary || ['claude_web', 'chatgpt_web', 'antigravity'].includes(activeBot.brain))) {
    if (activeBot.brain === 'antigravity') {
      const rawCur = activeBot.selectedModel || 'auto';
      const cur = rawCur === 'flash' ? 'auto' : rawCur === 'flash_lite' ? 'gemini-3.5-flash-lite' : rawCur === 'pro' ? 'gemini-4-carbon-medium' : rawCur;
      const presets = [
        { name: 'auto', label: isEn ? '⚡ Auto Fast' : '⚡ Auto Nhanh', desc: isEn ? 'Flash Lite (~1.4s) for chat · Hydrogen Med for heavy/MCP tasks' : 'Flash Lite (~1.4s) cho chat · Tự nâng Hydrogen khi chạy MCP/code' },
        { name: 'gemini-3.5-flash-lite', label: '⚡ Flash Lite (~1.4s)', desc: isEn ? 'Ultra-fast instant replies' : 'Siêu tốc · hỏi đáp tức thì (~1.4s)' },
        { name: 'gemini-4-hydrogen-low', label: '🚀 Hydrogen Low (~2.3s)', desc: isEn ? 'Fast & smart · minimal thinking delay' : 'Nhanh & thông minh · ít độ trễ (~2.3s)' },
        { name: 'gemini-4-carbon-low', label: '🧠 Carbon Low (~3.8s)', desc: isEn ? 'Fast coding & architecture' : 'Code & kiến trúc nhanh (~3.8s)' },
        { name: 'gemini-4-carbon-medium', label: '🧠 Carbon Medium', desc: isEn ? 'Deep coding, CAD & multi-step MCP' : 'Chuyên sâu code, CAD & đa bước MCP' },
        { name: 'claude-sonnet-5-5-medium', label: '✦ Claude Sonnet 5.5', desc: isEn ? 'Sharp analysis & coding via Antigravity' : 'Phân tích & code sắc bén qua Antigravity' },
        { name: 'gemini-4-neon-medium', label: '🌟 Neon Medium', desc: isEn ? 'Maximum reasoning power' : 'Suy luận tối đa' },
      ];
      return { ok: true, mode: 'antigravity', currentModel: cur, hasEffort: false, models: presets.map((m) => ({ ...m, selected: m.name === cur })) };
    }
    if (activeBot.brain === 'claude_web' || activeBot.brain === 'chatgpt_web') {
      if (!webSquad) return { ok: false, mode: activeBot.brain, models: [], currentModel: '', hasEffort: false };
      return await webSquad.listModels(activeBot.brain, { force });
    }
    if (activeBot.brain === 'ollama') {
      const loc = await listLocalModels(activeBot.ollamaUrl || cfg.ollamaUrl || 'http://127.0.0.1:11434');
      const cur = activeBot.selectedModel || activeBot.ollamaModel || loc.models[0]?.name || '';
      return { ok: loc.ok, mode: 'ollama', currentModel: cur, hasEffort: false, models: loc.models.map((m) => ({ ...m, selected: m.name === cur })) };
    }
    if (activeBot.brain === 'api') {
      const prov = activeBot.apiProvider || 'openrouter';
      const cur = activeBot.selectedModel || activeBot.apiModel || 'gpt-4o-mini';
      const presets = prov === 'openrouter'
        ? [
            { name: 'anthropic/claude-sonnet-4', label: 'Claude Sonnet 4', desc: 'OpenRouter · Deep & witty' },
            { name: 'openai/gpt-4o-mini', label: 'GPT-4o Mini', desc: 'OpenRouter · Fast' },
            { name: 'deepseek/deepseek-chat', label: 'DeepSeek V3', desc: 'OpenRouter · Coding' },
          ]
        : [
            { name: 'gpt-4o-mini', label: 'GPT-4o Mini', desc: 'Fast API' },
            { name: 'gpt-4o', label: 'GPT-4o', desc: 'Flagship API' },
          ];
      if (cur && !presets.some((p) => p.name === cur)) presets.unshift({ name: cur, label: cur, desc: 'Custom Model' });
      return { ok: true, mode: 'api', currentModel: cur, hasEffort: false, models: presets.map((m) => ({ ...m, selected: m.name === cur })) };
    }
  }

  const mode = getEffectiveBrainMode(cfg);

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
  setBotBusy('_models', true);
  try {
    const res = await geminiBrowser.listAccountModels({ force: Boolean(force) }).catch(() => ({ ok: false, models: [], currentModel: '', hasEffort: false }));
    return { ...res, mode: 'web' };
  } finally {
    setBotBusy('_models', false);
  }
});

ipcMain.handle('hud:select-model', async (_e, payload) => {
  const cfg = loadConfig();
  const reqBotId = payload?.botId || (squad ? squad.getActiveTargetId() : 'pateeez-prime');
  const activeBot = squad && reqBotId !== 'all' ? squad.getBot(reqBotId) : null;
  const name = String(payload?.name || '').trim();
  const effort = payload?.effort || null;

  if (activeBot && (!activeBot.isPrimary || ['claude_web', 'chatgpt_web', 'antigravity'].includes(activeBot.brain))) {
    if (activeBot.brain === 'claude_web' || activeBot.brain === 'chatgpt_web') {
      const res = webSquad ? await webSquad.selectModel(activeBot.brain, name) : { ok: false };
      if (res?.ok) {
        squad.upsertBot({ id: activeBot.id, selectedModel: name });
        sendBotState(activeBot.id, 'spark', { durationMs: 1400, burst: true });
      }
      return res;
    }
    squad.upsertBot({ id: activeBot.id, selectedModel: name, ...(activeBot.brain === 'ollama' ? { ollamaModel: name } : { apiModel: name }) });
    sendBotState(activeBot.id, 'spark', { durationMs: 1400, burst: true });
    return { ok: true, mode: activeBot.brain, currentModel: name };
  }

  const mode = getEffectiveBrainMode(cfg);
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
  setBotBusy('_models', true);
  try {
    const res = await geminiBrowser.selectAccountModel(name, effort);
    if (res.ok) sendOrbState('spark', { durationMs: 1400, burst: true });
    return { ...res, mode: 'web' };
  } finally {
    setBotBusy('_models', false);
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
  lastGeminiSeedKey = '';
  if (!geminiBrowser) return { ok: false };
  try {
    await geminiBrowser.newChat({ onlyIfRunning: true });
    sendOrbState('spark', { durationMs: 1600, burst: true });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('hud:get-status', async (_e, botIdArg) => {
  const cfg = loadConfig();
  const reqBotId = typeof botIdArg === 'string' && botIdArg ? botIdArg : (squad ? squad.getActiveTargetId() : 'pateeez-prime');
  const activeBot = squad && reqBotId !== 'all' ? squad.getBot(reqBotId) : null;

  if (reqBotId === 'all' && squad) {
    const n = squad.getActiveBots().length;
    return { ready: n >= 2, mode: 'squad', currentModel: `Squad (${n})`, browser: { running: true, ready: true } };
  }
  if (activeBot && (!activeBot.isPrimary || ['claude_web', 'chatgpt_web', 'antigravity'].includes(activeBot.brain))) {
    if (activeBot.brain === 'antigravity') {
      const antiSt = antigravityLink ? antigravityLink.getPluginStatus() : {};
      const mcpSnap = mcpHub ? mcpHub.getSnapshot() : { enabledCount: 0 };
      const sm = String(activeBot.selectedModel || 'auto').toLowerCase();
      const shortMod =
        sm === 'auto' ? 'Auto'
        : sm.includes('lite') ? 'Lite'
        : sm.includes('hydrogen') || sm === 'flash' ? 'Hydro'
        : sm.includes('carbon') || sm === 'pro' ? 'Carbon'
        : sm.includes('claude') ? 'Sonnet'
        : sm.includes('neon') ? 'Neon'
        : 'Live';
      const lbl = antiSt.liveConnected
        ? `⚡ ${shortMod}`
        : antiSt.pluginInstalled
        ? `Anti · ${shortMod}`
        : (activeBot.selectedModel || 'Antigravity');
      return {
        ready: Boolean(antiSt.linkEnabled && (antiSt.liveConnected || antiSt.pluginInstalled || mcpSnap.enabledCount > 0)),
        mode: 'antigravity',
        currentModel: lbl,
      };
    }
    if (activeBot.brain === 'claude_web' || activeBot.brain === 'chatgpt_web') {
      const st = webSquad ? await webSquad.status(activeBot.brain).catch(() => ({ ready: false })) : { ready: false };
      return {
        ready: Boolean(st.ready),
        mode: activeBot.brain,
        currentModel: activeBot.selectedModel || st.detectedModel || (activeBot.brain === 'claude_web' ? 'Claude' : 'ChatGPT'),
        browser: st,
      };
    }
    if (activeBot.brain === 'ollama') {
      const loc = await listLocalModels(activeBot.ollamaUrl || cfg.ollamaUrl || 'http://127.0.0.1:11434');
      return { ready: loc.ok && loc.models.length > 0, mode: 'ollama', currentModel: activeBot.selectedModel || activeBot.ollamaModel || loc.models[0]?.name || 'Ollama' };
    }
    if (activeBot.brain === 'api') {
      const prov = activeBot.apiProvider || 'openrouter';
      const key = activeBot.apiKey || (prov === 'gemini' ? cfg.geminiApiKey : cfg.openaiApiKey) || '';
      return { ready: Boolean(key || activeBot.apiBaseUrl), mode: 'api', provider: prov, currentModel: activeBot.selectedModel || activeBot.apiModel || 'API' };
    }
  }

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
  if (partial.antigravityExprSync === false) {
    recallAntigravityAgentClones({ immediate: true });
  }
  if (orbWin && !orbWin.isDestroyed()) {
    if (typeof partial.orbScale === 'number') {
      applyBotWindowSize('pateeez-prime', next.orbScale);
    }
    orbWin.webContents.send('orb:config', { ...next, orbScale: 1.0, lang: getCurrentLang() });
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
  if (toastWin2 && !toastWin2.isDestroyed()) {
    toastWin2.webContents.send('toast:config', { ...next, lang: getCurrentLang() });
  }
  if (squad) {
    squad.syncPrimaryFromMain(proactive ? proactive.loadProfile() : {}, next);
    for (const b of squad.getActiveBots()) pushBotConfigToWin(b);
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
  if (toastWin2 && !toastWin2.isDestroyed()) toastWin2.webContents.send('toast:config', cfgLatest);
  if (orbWin && !orbWin.isDestroyed()) orbWin.webContents.send('orb:config', { ...cfgLatest, orbScale: 1.0 });
  if (squad) {
    squad.syncPrimaryFromMain(latest, cfgLatest);
    for (const b of squad.getActiveBots()) pushBotConfigToWin(b);
    if (hudWin && !hudWin.isDestroyed()) hudWin.webContents.send('hud:squad-updated', squad.snapshot());
  }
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
    const sqMod = await import(pathToFileURL(path.join(__dirname, 'web_squad_bridge.mjs')).href);
    webSquad = new sqMod.WebSquadBridge(geminiBrowser);
  } catch (err) {
    console.error('GeminiBrowser/WebSquad load error:', err);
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
    getGameState: () => {
      const fgGame = Boolean(cachedForegroundApp && /league|valorant|cs2|dota|pubg|genshin|steam|epic|riot|overwatch|apex|minecraft|roblox|game/i.test(cachedForegroundApp));
      const active = Boolean(isInGame || cachedRunningGames.anyRunning || cachedRunningGames.lolClientRunning || fgGame);
      const gameName =
        activeGameSession?.gameName ||
        cachedRunningGames.activeGameName ||
        (cachedRunningGames.lolClientRunning ? 'League of Legends' : '') ||
        cachedRunningGames.activeLauncher ||
        (fgGame ? cachedForegroundApp : '');
      return {
        active,
        inMatch: Boolean(isInGame || cachedRunningGames.lolInGame),
        gameName,
        lolStats: activeGameSession?.lolStats || null,
      };
    },
    aiNews,
    askQuickLine: askQuickProactiveLine,
    getSilentSeeds: (botUpper) => (companionCore ? companionCore.getSilentBanterSeeds(botUpper) : []),
    onProactiveMessage: (msg) => {
      if ((isZenActive || isStealthHidden) && !isHudOpen) return;
      // Only trigger mouse-tug break on genuine 2-hour stretch (NEVER during a game!)
      if (msg.kind === 'move_2h' && !isHudOpen && !isInGame) {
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
          speakNow: Boolean(loadConfig().proactiveSpeak),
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

  squadPhysics = new SquadPhysics();
  squad = new SquadManager(COMPANIONS_PATH, {
    getPrimaryProfile: () => (proactive ? proactive.loadProfile() : {}),
    getMainConfig: () => loadConfig(),
  });
  squad.syncPrimaryFromMain(proactive ? proactive.loadProfile() : {}, cfg);
  syncSquadWindows();

  mcpHub = new AntigravityMcpHub({
    userDataDir: USER_DATA,
    tempMediaDir: SCREEN_TMP_DIR,
  });

  // Optional Two-Way Antigravity Neural Link (MCP Server + Live Expression & Fission Sync)
  antigravityLink = new AntigravityNeuralLink({
    userDataDir: USER_DATA,
    templateDir: path.join(__dirname, 'antigravity-plugin'),
    getConfig: () => loadConfig(),
    getHealthData: () => {
      const prof = proactive ? proactive.loadProfile() : {};
      const activeId = squad ? squad.getActiveTargetId() : 'pateeez-prime';
      const activeBot = squad ? (squad.getBot(activeId) || squad.getBot('pateeez-prime')) : null;
      return {
        app: 'PATEEEZ V1',
        lang: getCurrentLang(),
        activeBot: activeBot ? { id: activeBot.id, name: activeBot.name, brain: activeBot.brain } : null,
        squadMode: isFissionMode() ? 'fission' : 'parallel',
        squadBots: squad ? squad.getActiveBots().map((b) => ({ id: b.id, name: b.name, brain: b.brain, isPrimary: b.isPrimary })) : [],
        currentShape,
        vitality: life ? life.getSnapshot() : null,
        foregroundApp: cachedForegroundApp || '',
        foregroundTitle: cachedForegroundTitle || '',
        inGame: Boolean(isInGame),
        zenMode: Boolean(isZenActive),
        memoryCount: Array.isArray(prof.notes) ? prof.notes.length : 0,
      };
    },
    isAntigravityFocused: () => /antigravity|agy/i.test(`${cachedForegroundApp} ${cachedForegroundTitle}`),
    isQuietMode: () => Boolean(isInGame || isStealthHidden || (proactive && Date.now() < (proactive.snoozeUntilMs || 0))),
    onExpress: (args = {}) => {
      const antiBot = squad ? squad.getAntigravityBot(true) : null;
      const defaultTarget = antiBot ? antiBot.id : 'pateeez-prime';
      const targetId = String(args.botId || defaultTarget);
      const shape = String(args.shape || 'spark');
      const durationMs = args.hold ? 0 : (Number.isFinite(Number(args.durationMs)) ? Number(args.durationMs) : 4500);
      const burst = Boolean(args.burst);
      if (args.sfx) sendOrbSfx(String(args.sfx));

      // Cancel any pending auto-fusion recall when fresh Antigravity activity arrives
      if (shape !== 'sphere') clearTimeout(antiRecallTimer);

      if (targetId !== 'pateeez-prime' && squad && squad.getBot(targetId)) {
        const applyOnCompanion = () => {
          clearTimeout(antiSeqTimer);
          if (Array.isArray(args.sequence) && args.sequence.length) {
            let idx = 0;
            const runNext = () => {
              if (idx >= args.sequence.length) {
                sendBotState(targetId, 'sphere', { durationMs: 0, burst: false });
                return;
              }
              const step = args.sequence[idx++];
              sendBotState(targetId, step.shape || 'spark', { durationMs: 0, burst: Boolean(step.burst) });
              antiSeqTimer = setTimeout(runNext, Math.max(400, Number(step.ms) || 1800));
            };
            runNext();
          } else {
            sendBotState(targetId, shape, { durationMs: args.hold ? 0 : (durationMs || 4500), burst });
          }
        };
        // In Fission mode, split the Antigravity bot out of Prime automatically when it wakes up!
        if (isFissionMode() && !isStealthHidden && shape !== 'sphere' && !fissionedBots.has(targetId)) {
          materializeFissionBot(targetId, { slotIdx: 0, totalSlots: 1, holdMs: 60000, showLogo: false })
            .then(() => applyOnCompanion())
            .catch(() => applyOnCompanion());
        } else {
          applyOnCompanion();
        }
        return { ok: true, botId: targetId, shape };
      }

      if (Array.isArray(args.sequence) && args.sequence.length && life) {
        life.playSequence(args.sequence, { priority: 4, tag: args.source || 'antigravity' });
        return { ok: true, botId: 'pateeez-prime', sequence: args.sequence.map((s) => s.shape) };
      }
      if (life) {
        life.setManualShape(shape, { durationMs, burst, priority: 4 });
      } else {
        sendOrbState(shape, { durationMs, burst });
      }
      return { ok: true, botId: 'pateeez-prime', shape };
    },
    onNotify: (args = {}) => {
      const txt = String(args.text || '').trim();
      if (!txt) return { ok: false, error: 'Missing notification text.' };
      const antiBot = squad ? squad.getAntigravityBot(true) : null;
      const anchorId = args.botId || (antiBot ? antiBot.id : null);
      const shape = String(args.shape || 'spark');
      const badge = String(args.badge || `${antiBot ? antiBot.name : 'ANTIGRAVITY'} · MCP`).toUpperCase().slice(0, 36);
      const speak = Boolean(args.speak);
      const durationMs = clamp(Number(args.durationMs) || 10500, 3000, 45000);
      const deliver = () => {
        if (anchorId && anchorId !== 'pateeez-prime') {
          sendBotState(anchorId, shape, { durationMs: Math.min(durationMs, 6500), burst: true });
        } else if (life) {
          life.setManualShape(shape, { durationMs: Math.min(durationMs, 6500), burst: true, priority: 4 });
        } else {
          sendOrbState(shape, { durationMs: Math.min(durationMs, 6500), burst: true });
        }
        if (!speak) sendOrbSfx('summon');
        showWhisperToast({
          text: txt,
          state: shape,
          badge,
          url: String(args.url || ''),
          proactiveFlag: true,
          compact: args.compact !== false,
          speakNow: speak,
          forceSpeak: speak,
          dockSideEdge: true,
          allowOverBar: true,
          anchorBotId: anchorId,
          durationMs,
          approachCursor: false,
        });
      };
      if (anchorId && anchorId !== 'pateeez-prime' && isFissionMode() && !fissionedBots.has(anchorId)) {
        ensureBotSplitForSpeech(anchorId, { holdMs: Math.max(22000, durationMs + 5000) }).then(deliver).catch(deliver);
      } else {
        deliver();
      }
      return { ok: true, shown: true, shape, speak, botId: anchorId || 'pateeez-prime' };
    },
    onShowMedia: (args = {}) => {
      const list = Array.isArray(args.filePaths) ? args.filePaths.filter((p) => p && fs.existsSync(String(p))) : [];
      if (!list.length) return { ok: false, error: 'No valid local image filePaths found.' };
      const ok = openOrbMedia(list.map((fp) => ({ filePath: String(fp) })));
      if (ok && args.caption) {
        showWhisperToast({
          text: String(args.caption).trim(),
          state: 'spark',
          badge: 'ANTIGRAVITY · MEDIA',
          compact: true,
          allowOverBar: true,
          durationMs: 11000,
        });
      }
      return { ok, count: list.length };
    },
    onSquadAction: async (args = {}) => {
      if (!squad) return { ok: false, error: 'Squad not initialized.' };
      const act = String(args.action || 'status');
      const subs = squad.getActiveBots().filter((b) => !b.isPrimary);
      if (act === 'status') {
        return {
          ok: true,
          displayMode: isFissionMode() ? 'fission' : 'parallel',
          bots: squad.getActiveBots().map((b) => ({ id: b.id, name: b.name, brain: b.brain, isPrimary: b.isPrimary })),
          fissioned: Array.from(fissionedBots.keys()),
        };
      }
      if (act === 'fission_split') {
        const target = args.botId
          ? subs.find((b) => b.id === args.botId || b.name.toLowerCase() === String(args.botId).toLowerCase())
          : subs[0];
        if (!target) return { ok: false, error: 'No enabled companion bot available to split.' };
        const ok = await materializeFissionBot(target.id, { slotIdx: 0, totalSlots: 1, holdMs: 22000, showLogo: Boolean(args.showLogo), force: true });
        return { ok, botId: target.id, name: target.name };
      }
      if (act === 'fission_recall') {
        const count = recallAllFissionBots();
        return { ok: true, recalled: count };
      }
      if (act === 'beam') {
        const target = subs[0];
        if (!target) return { ok: false, error: 'No companion bot visible for beam.' };
        const c1 = getBotOrbCenter('pateeez-prime');
        const c2 = getBotOrbCenter(target.id);
        fireStarlightStreams([{ x0: c1.x, y0: c1.y, x1: c2.x, y1: c2.y, colorFrom: getBotAccentRgb(squad.getBot('pateeez-prime')), colorTo: getBotAccentRgb(target), durationMs: 750 }]);
        return { ok: true, target: target.name };
      }
      return { ok: false, error: `Unknown squad action: ${act}` };
    },
    onMemoryAction: (args = {}) => {
      const act = String(args.action || 'read');
      const prof = proactive ? proactive.loadProfile() : { notes: [] };
      if (act === 'add') {
        const fact = String(args.fact || '').trim().slice(0, 240);
        if (!fact) return { ok: false, error: 'Empty fact.' };
        persistLearnedNotes([fact]);
        if (life) life.setManualShape('love', { durationMs: 2400, burst: true, priority: 3 });
        return { ok: true, added: fact, total: (proactive?.profile?.notes || []).length };
      }
      return {
        ok: true,
        memoryDir: MEMORY_VAULT_DIR,
        notes: Array.isArray(prof.notes) ? prof.notes : [],
      };
    },
    onHookFissionSplit: () => {
      if (!squad || !isFissionMode() || isInGame || isStealthHidden) return;
      const antiBot = squad.getAntigravityBot(true);
      // Only materialize the ANTIGRAVITY orb itself if dormant (its own specialist AA Agents split via onHookAgentSpawn!)
      if (antiBot && !antiBot.isPrimary && !fissionedBots.has(antiBot.id)) {
        materializeFissionBot(antiBot.id, { slotIdx: fissionedBots.size, totalSlots: Math.max(1, fissionedBots.size + 1), holdMs: 60000, showLogo: false }).catch(() => {});
      }
    },
    onHookFissionRecall: ({ immediate = false, delayMs = 3600 } = {}) => {
      clearTimeout(antiRecallTimer);
      if (fissionedBots.size === 0) return;
      if (immediate) {
        recallAllFissionBots();
      } else {
        antiRecallTimer = setTimeout(() => {
          if (fissionedBots.size > 0) recallAllFissionBots();
        }, Math.max(1200, Number(delayMs) || 3600));
      }
    },
    onHookAgentSpawn: (ev) => {
      spawnAntigravityAgentClone(ev).catch(() => {});
    },
    onHookAgentRecall: (ev) => {
      recallAntigravityAgentClones(ev);
    },
    onStatusChanged: (st) => {
      if (hudWin && !hudWin.isDestroyed()) {
        hudWin.webContents.send('hud:antigravity-updated', st);
      }
    },
  });

  // Single Source of Truth: Antigravity Neural Link follows whether the optional ANTIGRAVITY bot is enabled!
  syncAntigravityLinkWithSquad().catch(() => {});
  // Pre-warm transparent Starlight/Mitosis overlay silently (0% CPU hidden) so the very first split animation has 0ms lag!
  setTimeout(() => {
    try { ensureStreamWin(screen.getPrimaryDisplay()); } catch (_) {}
  }, 1500);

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
      if (fg.rect && Number.isFinite(fg.rect.w) && fg.rect.w >= 160 && fg.rect.h >= 120) {
        const physR = { x: Math.round(fg.rect.x), y: Math.round(fg.rect.y), width: Math.round(fg.rect.w), height: Math.round(fg.rect.h) };
        const dipR = typeof screen.screenToDipRect === 'function' ? screen.screenToDipRect(null, physR) : physR;
        activeWorkRect = { x: dipR.x, y: dipR.y, w: dipR.width, h: dipR.height };
        const midDisp = screen.getDisplayNearestPoint({ x: Math.round(dipR.x + dipR.width / 2), y: Math.round(dipR.y + dipR.height / 2) });
        if (midDisp && midDisp.workArea) activeWorkDisplayWa = midDisp.workArea;
      } else {
        activeWorkRect = null;
        const curDisp = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
        if (curDisp && curDisp.workArea) activeWorkDisplayWa = curDisp.workArea;
      }
      if (proactive && cachedForegroundApp) proactive.noteActiveApp(cachedForegroundApp);
      await handleGameMonitorTick(fg);
      if (memoryVault && proactive && fg.appName && fg.title) {
        const projFact = memoryVault.observeWindowProject(fg.appName, fg.title, proactive.profile.notes || [], proactive.profile.lang);
        if (projFact) persistLearnedNotes([projFact]);
      }
      if (!manualZenOverride && !isInGame) {
        const cfgNow = loadConfig();
        const isFs = cfgNow.zenFullscreen !== false && Boolean(fg.fullscreen) && !isHudOpen && !orbMediaOpen;
        let shouldZen = false;
        if (isFs) {
          const fsDisp = getDisplayForRect(activeWorkRect);
          const freeDisps = screen.getAllDisplays().filter((d) => !fsDisp || d.id !== fsDisp.id);
          if (freeDisps.length >= 1) {
            // Multi-monitor fullscreen (video/game): hop orbs onto a free monitor instead of fading out!
            fullscreenDisplayId = fsDisp ? fsDisp.id : null;
            if (squadPhysics && fsDisp?.bounds) {
              squadPhysics.evacuateDisplay(fsDisp.bounds, freeDisps.map((d) => d.workArea).filter(Boolean), Date.now());
              const pBody = squadPhysics.get('pateeez-prime');
              if (pBody) {
                orbPos.x = pBody.x;
                orbPos.y = pBody.y;
                orbTarget.x = pBody.tx;
                orbTarget.y = pBody.ty;
                setOrbPosition(orbPos.x, orbPos.y);
              }
            }
            shouldZen = false;
          } else {
            fullscreenDisplayId = fsDisp ? fsDisp.id : null;
            shouldZen = true;
          }
        } else {
          fullscreenDisplayId = null;
        }
        if (shouldZen !== isZenActive) {
          isZenActive = shouldZen;
          orbWin.webContents.send('orb:zen', { zen: isZenActive });
          for (const cw of companionWins.values()) {
            if (cw && !cw.isDestroyed()) cw.webContents.send('orb:zen', { zen: isZenActive });
          }
        }
      }
    }
    // Keep Orb, Toast & HUD floating ABOVE normal apps (Chrome, AutoCAD, SketchUp, Explorer) — NEVER fights games!
    if (!isStealthHidden) {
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

  // Periodic Rate-Limit Tired Expression Pulse, Fission Auto-Recall/Banter, Reminders & Live Vision (every 15s)
  setInterval(async () => {
    const now = Date.now();
    // -1. Quantum Fission Auto-Recall & Spontaneous Ambient Fission Banter
    if (isFissionMode() && squad) {
      for (const [bid, st] of Array.from(fissionedBots.entries())) {
        if (st.state !== 'active') continue;
        const holdingToast = (isToastVisible && activeToastBotId === bid) || (isToast2Visible && activeToast2BotId === bid);
        if (!busyBotIds.has(bid) && !holdingToast && now >= st.autoMergeAt) {
          recallFissionBot(bid);
        }
      }
      const cfgFis = loadConfig();
      const subs = squad.getActiveBots().filter((b) => !b.isPrimary);
      if (
        subs.length > 0 &&
        fissionedBots.size === 0 &&
        squad.state.banterEnabled !== false &&
        cfgFis.fissionAmbientBanter !== false &&
        !isInGame &&
        !isStealthHidden &&
        !isHudOpen &&
        !isZenActive &&
        !isSleeping &&
        !isToastVisible &&
        busyBotIds.size === 0 &&
        now - lastAmbientFissionAt > 270000 + Math.random() * 120000
      ) {
        lastAmbientFissionAt = now;
        const guest = subs[Math.floor(Math.random() * subs.length)];
        const prime = squad.getBot('pateeez-prime');
        const prof = proactive ? proactive.loadProfile() : {};
        materializeFissionBot(guest.id, { slotIdx: 0, totalSlots: 1, holdMs: 11500, showLogo: false }).then((ok) => {
          if (!ok || !prime) return;
          const btr = squad.pickLocalBanter('tease', guest, prime, {
            lang: getCurrentLang(),
            userName: prof.userName,
            activeApp: cachedForegroundApp,
          });
          if (btr) setTimeout(() => playBanterRelay(guest, prime, btr, { force: false }), 550);
        });
      }
    }

    // 0. Rate-limited bots occasionally sigh & show their tired/low-battery face until cooldown finishes!
    if (botTiredMap.size > 0 && !isInGame && !isHudOpen && !isZenActive) {
      let stateChanged = false;
      for (const [bid, st] of Array.from(botTiredMap.entries())) {
        if (now >= st.until) {
          botTiredMap.delete(bid);
          if (squadPhysics) squadPhysics.setBotTired(bid, false);
          sendBotState(bid, 'spark', { durationMs: 2800, burst: true });
          stateChanged = true;
          continue;
        }
        const nextGap = 24000 + Math.random() * 22000;
        if (!busyBotIds.has(bid) && now - (st.lastPulseAt || 0) >= nextGap) {
          st.lastPulseAt = now;
          if (bid === 'pateeez-prime' && life) {
            life.playSequence([{ shape: 'tired', ms: 6200, burst: false, stage: 'drowsy' }], { priority: 2, tag: 'quota_tired_pulse' });
          } else {
            sendBotState(bid, 'tired', { durationMs: 6200, burst: false });
          }
        }
      }
      if (stateChanged) broadcastSquadSnapshot();
    }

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

    if (smartVision && !smartVision.busy) {
      // Polite 25s stagger between different bots so multi-bot Live Vision never spams or spikes CPU
      if (now - (smartVision.lastRunAt || 0) >= 25000) {
        const activeList = squad ? squad.getActiveBots() : [{ id: 'pateeez-prime', isPrimary: true, enabled: true, smartVisionEnabled: loadConfig().smartVisionEnabled, smartVisionIntervalSec: loadConfig().smartVisionIntervalSec }];
        for (const b of activeList) {
          if (!b.smartVisionEnabled) continue;
          const bState = smartVision.getBotState(b.id);
          const intervalMs = Math.max(45000, Number(b.smartVisionIntervalSec || 180) * 1000);
          if (now - (bState.lastRunAt || 0) >= intervalMs) {
            runSuperSmartObservation({ manual: false, botId: b.id }).catch(() => {});
            break;
          }
        }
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
  stopVoicePttWatcher();
  if (timerManager) timerManager.cancel(false);
  if (mcpHub) mcpHub.shutdownAll();
  destroyAntigravityAgentClones();
  if (antigravityLink) antigravityLink.stop({ disablePlugin: false });
  if (proactive) proactive.stop();
  if (winDaemon) winDaemon.quit();
  if (geminiBrowser?.win) {
    try { geminiBrowser.win.quit(); } catch (_) {}
  }
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => app.quit());
