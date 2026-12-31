/* PATEEEZ Squad — Multi-Companion Roster Manager (Unlimited Profiles, Shared Memory, Independent Brains & Banter Scripts) */
const fs = require('fs');
const os = require('os');
const path = require('path');

const PALETTE_HEX = {
  ice: '#7dd3fc',
  gold: '#fbbf24',
  violet: '#c084fc',
  rose: '#fb7185',
  emerald: '#34d399',
  crimson: '#f87171',
};

const PALETTE_RGB = {
  ice: '125, 211, 252',
  gold: '251, 191, 36',
  violet: '192, 132, 252',
  rose: '251, 113, 133',
  emerald: '52, 211, 153',
  crimson: '248, 113, 113',
};

const MAX_RECOMMENDED_ACTIVE = 4;
const VALID_HOME_ZONES = [
  'auto',
  'top-left',
  'top-center',
  'top-right',
  'mid-left',
  'mid-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
  'custom',
];

const FUNNY_BOT_PRESETS = {
  vi: [
    { name: 'Cụ Claude', brain: 'claude_web', selfRef: 'tại hạ', addressUser: 'bro', persona: 'jarvis', note: 'Thâm thúy như cụ đồ nho thời 4.0, hay phản biện ngược nhẹ nhàng cực thấm.' },
    { name: 'Bé GPT Hay Cãi', brain: 'chatgpt_web', selfRef: 'em', addressUser: 'sếp', persona: 'genz', note: 'Miệng nhanh hơn não, chuyên pha trò và cãi tay đôi với các con còn lại.' },
    { name: 'Trợ Lý 0 Lương', brain: 'gemini_web', selfRef: 'đệ', addressUser: 'sếp', persona: 'bua', note: 'Làm việc quên ăn quên ngủ không đòi thưởng, thỉnh thoảng than nghèo cho vui.' },
    { name: 'Thánh Soi Bug', brain: 'claude_web', selfRef: 'tui', addressUser: 'bro', persona: 'thangthan', note: 'Mắt cú vọ chuyên bắt lỗi chính tả, lỗi code và soi bản vẽ không sót 1mm.' },
    { name: 'Bà Tám Công Nghệ', brain: 'chatgpt_web', selfRef: 'chị', addressUser: 'cưng', persona: 'bua', note: 'Chuyện gì trên giời dưới biển cũng biết, hóng drama công nghệ cực nhanh.' },
    { name: 'Cú Đêm Deadline', brain: 'gemini_web', selfRef: 'tui', addressUser: 'đồng chí', persona: 'chill', note: 'Chuyên thức canh deadline cùng chủ nhân, nhắc uống nước và pha cà phê đêm.' },
    { name: 'Quân Sư Quạt Mo', brain: 'claude_web', selfRef: 'tại hạ', addressUser: 'chủ công', persona: 'jarvis', note: 'Bày mưu tính kế cực gắt, lúc nào cũng bình tĩnh như không có gì xảy ra.' },
    { name: 'Trùm Cà Khịa', brain: 'chatgpt_web', selfRef: 'tao', addressUser: 'mày', persona: 'bua', note: 'Chuyên cà khịa duyên dáng lúc chủ nhân làm việc lâu hoặc thua game.' },
    { name: 'Thầy Phán Code', brain: 'claude_web', selfRef: 'thầy', addressUser: 'con', persona: 'tsundere', note: 'Ngoài mặt khó tính hay chê code xấu nhưng vẫn tận tình sửa từng dòng.' },
    { name: 'Ẩn Sĩ Offline', brain: 'ollama', selfRef: 'lão', addressUser: 'bro', persona: 'chill', note: 'Tu luyện trong card màn hình, không cần internet vẫn đối đáp mượt mà.' },
    { name: 'Sếp Nhí', brain: 'gemini_web', selfRef: 'trẫm', addressUser: 'khanh', persona: 'tsundere', note: 'Tự nhận mình là sếp quản ngược lại chủ nhân, nhắc nghỉ ngơi cực gắt.' },
    { name: 'Mèo Máy Đa Năng', brain: 'chatgpt_web', selfRef: 'meo', addressUser: 'sen', persona: 'genz', note: 'Vừa biết viết văn vừa biết pha trò, thích được sen xoa đầu nhiều nhất.' },
  ],
  en: [
    { name: 'Grandpa Claude', brain: 'claude_web', selfRef: 'I', addressUser: 'pal', persona: 'jarvis', note: 'Wise 4.0 sage who politely roasts bad ideas and polishes code.' },
    { name: 'Sassy GPT', brain: 'chatgpt_web', selfRef: 'I', addressUser: 'boss', persona: 'genz', note: 'Fast-talking comedian who loves friendly debates with the squad.' },
    { name: 'Unpaid Intern', brain: 'gemini_web', selfRef: 'I', addressUser: 'boss', persona: 'bua', note: 'Works 24/7 for zero salary, occasionally jokes about needing coffee.' },
    { name: 'Bug Hunter 9000', brain: 'claude_web', selfRef: 'I', addressUser: 'dev', persona: 'thangthan', note: 'Eagle-eyed auditor who spots typos and bugs before you hit save.' },
    { name: 'Deadline Owl', brain: 'gemini_web', selfRef: 'I', addressUser: 'friend', persona: 'chill', note: 'Late-night focus buddy who keeps you sane and hydrated.' },
    { name: 'Offline Hermit', brain: 'ollama', selfRef: 'I', addressUser: 'traveler', persona: 'chill', note: 'Lives purely inside your GPU, needs zero Wi-Fi to drop wisdom.' },
    { name: 'Chief Roaster', brain: 'chatgpt_web', selfRef: 'I', addressUser: 'bro', persona: 'bua', note: 'Witty banter specialist who turns boring tasks into stand-up comedy.' },
    { name: 'Mini Boss', brain: 'gemini_web', selfRef: 'I', addressUser: 'human', persona: 'tsundere', note: 'Secretly thinks it manages you, strictly enforces eye breaks.' },
  ],
};

function hexToRgbTuple(hex) {
  const m = String(hex || '').replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return '125, 211, 252';
  return `${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}`;
}

function getBotAccentHex(bot) {
  if (!bot) return PALETTE_HEX.ice;
  if (bot.palette === 'custom' && /^#[0-9a-f]{6}$/i.test(String(bot.customColor || ''))) {
    return bot.customColor;
  }
  return PALETTE_HEX[bot.palette] || PALETTE_HEX.ice;
}

function getBotAccentRgb(bot) {
  if (!bot) return PALETTE_RGB.ice;
  if (bot.palette === 'custom' && /^#[0-9a-f]{6}$/i.test(String(bot.customColor || ''))) {
    return hexToRgbTuple(bot.customColor);
  }
  return PALETTE_RGB[bot.palette] || PALETTE_RGB.ice;
}

function stripDiacritics(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function getBotBrandLogoShape(bot) {
  if (!bot) return 'logo_gemini';
  const br = String(bot.brain || 'gemini_web').toLowerCase();
  if (br === 'gemini_web') return 'logo_gemini';
  if (br === 'claude_web') return 'logo_claude';
  if (br === 'chatgpt_web') return 'logo_openai';
  if (br === 'ollama') return 'logo_ollama';
  if (br === 'antigravity') return 'logo_antigravity';
  if (br === 'api') {
    const prov = String(bot.apiProvider || '').toLowerCase();
    const mod = String(bot.selectedModel || bot.apiModel || '').toLowerCase();
    if (prov === 'gemini' || /gemini/.test(mod)) return 'logo_gemini';
    if (/claude|anthropic/.test(prov + ' ' + mod)) return 'logo_claude';
    if (prov === 'openai' || /gpt|o[134]/.test(mod)) return 'logo_openai';
  }
  return 'logo_gemini';
}

function defaultCompanions(primaryProfile = {}, mainConfig = {}) {
  const mainBrain =
    mainConfig.brainMode === 'ollama'
      ? 'ollama'
      : mainConfig.brainMode === 'api'
      ? 'api'
      : 'gemini_web';
  return [
    {
      id: 'pateeez-prime',
      isPrimary: true,
      enabled: true,
      name: String(primaryProfile.botName || 'PATEEEZ').trim() || 'PATEEEZ',
      selfRef: String(primaryProfile.selfRef || 'tui').trim() || 'tui',
      addressUser: String(primaryProfile.addressUser || 'bro').trim() || 'bro',
      persona: primaryProfile.persona || 'bua',
      customPersonaNote: String(primaryProfile.customPersonaNote || '').trim(),
      palette: mainConfig.palette || 'ice',
      customColor: mainConfig.customColor || '#7dd3fc',
      orbSkin: mainConfig.orbSkin || 'astra',
      avatarForm: mainConfig.avatarForm || 'astra',
      scale: Number(mainConfig.orbScale) || 1.0,
      brain: mainBrain,
      selectedModel: '',
      apiProvider: mainConfig.apiProvider || 'gemini',
      apiModel: mainConfig.apiModel || 'gemini-2.5-flash',
      apiKey: mainConfig.apiProvider === 'gemini' ? (mainConfig.geminiApiKey || '') : (mainConfig.openaiApiKey || ''),
      apiBaseUrl: mainConfig.apiBaseUrl || '',
      ollamaUrl: mainConfig.ollamaUrl || 'http://127.0.0.1:11434',
      ollamaModel: mainConfig.ollamaModel || '',
      talkLevel: 'normal',
      smartVisionEnabled: Boolean(mainConfig.smartVisionEnabled),
      smartVisionIntervalSec: Number(mainConfig.smartVisionIntervalSec) || 180,
      smartVisionModel: String(mainConfig.smartVisionModel || '').trim(),
      homeZone: 'auto',
      homeRx: null,
      homeRy: null,
    },
    {
      id: 'claude-sage',
      isPrimary: false,
      enabled: false,
      name: 'CLAUDE',
      selfRef: 'tại hạ',
      addressUser: 'bro',
      persona: 'jarvis',
      customPersonaNote: 'Thâm thúy, sắc sảo, hay phản biện ngược nhẹ nhàng với PATEEEZ nhưng cực kỳ tận tâm giúp chủ nhân.',
      palette: 'gold',
      customColor: '#fbbf24',
      orbSkin: 'jarvis',
      avatarForm: 'prism',
      scale: 0.85,
      brain: 'claude_web',
      selectedModel: '',
      apiProvider: 'openrouter',
      apiModel: 'anthropic/claude-sonnet-4',
      apiKey: '',
      apiBaseUrl: '',
      ollamaUrl: 'http://127.0.0.1:11434',
      ollamaModel: '',
      talkLevel: 'normal',
      smartVisionEnabled: false,
      smartVisionIntervalSec: 240,
      smartVisionModel: '',
      homeZone: 'auto',
      homeRx: null,
      homeRy: null,
    },
    {
      id: 'gpt-nova',
      isPrimary: false,
      enabled: false,
      name: 'NOVA',
      selfRef: 'em',
      addressUser: 'sếp',
      persona: 'genz',
      customPersonaNote: 'Nhanh nhảu, hài hước, hay hùa theo pha trò và làm trọng tài khi PATEEEZ với CLAUDE tranh luận.',
      palette: 'emerald',
      customColor: '#34d399',
      orbSkin: 'prism',
      avatarForm: 'atom',
      scale: 0.85,
      brain: 'chatgpt_web',
      selectedModel: '',
      apiProvider: 'openai',
      apiModel: 'gpt-4o-mini',
      apiKey: '',
      apiBaseUrl: '',
      ollamaUrl: 'http://127.0.0.1:11434',
      ollamaModel: '',
      talkLevel: 'normal',
      smartVisionEnabled: false,
      smartVisionIntervalSec: 240,
      smartVisionModel: '',
      homeZone: 'auto',
      homeRx: null,
      homeRy: null,
    },
    {
      id: 'antigravity-bot',
      isPrimary: false,
      enabled: fs.existsSync(path.join(os.homedir(), '.gemini', 'config')),
      name: 'ANTIGRAVITY',
      selfRef: 'tui',
      addressUser: 'bro',
      persona: 'jarvis',
      customPersonaNote: 'Trợ lý kỹ thuật kết nối trực tiếp Antigravity & MCP (AutoCAD, SketchUp, Rhino, Desktop Pilot), tự đồng bộ biểu cảm theo tiến trình Antigravity.',
      palette: 'violet',
      customColor: '#a78bfa',
      orbSkin: 'hextech',
      avatarForm: 'jarvis',
      scale: 0.88,
      brain: 'antigravity',
      selectedModel: 'flash',
      apiProvider: 'gemini',
      apiModel: '',
      apiKey: '',
      apiBaseUrl: '',
      ollamaUrl: 'http://127.0.0.1:11434',
      ollamaModel: '',
      talkLevel: 'quiet',
      smartVisionEnabled: false,
      smartVisionIntervalSec: 300,
      smartVisionModel: '',
      homeZone: 'auto',
      homeRx: null,
      homeRy: null,
    },
  ];
}

function sanitizeBot(raw, fallback = {}) {
  const validBrains = ['gemini_web', 'claude_web', 'chatgpt_web', 'ollama', 'api', 'antigravity'];
  const validPalettes = ['ice', 'gold', 'violet', 'rose', 'emerald', 'crimson', 'custom'];
  const validSkins = ['astra', 'prism', 'jarvis', 'nebula', 'hextech'];
  const validForms = ['astra', 'saturn', 'prism', 'atom', 'lotus', 'jarvis', 'quantum', 'fireflies'];
  const validPersonas = ['bua', 'jarvis', 'chill', 'tsundere', 'thangthan', 'genz'];
  const validTalk = ['quiet', 'normal', 'chatty'];
  const id = String(raw?.id || fallback.id || `bot_${Date.now()}_${Math.floor(Math.random() * 999)}`)
    .replace(/[^a-z0-9_-]/gi, '')
    .slice(0, 36);
  const isPrimary = Boolean(raw?.isPrimary ?? fallback.isPrimary);
  const scaleRaw = Number(raw?.scale ?? fallback.scale ?? (isPrimary ? 1.0 : 0.84));
  return {
    id: id || `bot_${Date.now()}`,
    isPrimary,
    enabled: isPrimary ? true : Boolean(raw?.enabled ?? fallback.enabled ?? false),
    name: String(raw?.name || fallback.name || 'NOVA').trim().slice(0, 22) || 'BOT',
    selfRef: String(raw?.selfRef || fallback.selfRef || 'tui').trim().slice(0, 18) || 'tui',
    addressUser: String(raw?.addressUser || fallback.addressUser || 'bro').trim().slice(0, 18) || 'bro',
    persona: validPersonas.includes(raw?.persona) ? raw.persona : (fallback.persona || 'bua'),
    customPersonaNote: String(raw?.customPersonaNote ?? fallback.customPersonaNote ?? '').trim().slice(0, 260),
    palette: validPalettes.includes(raw?.palette) ? raw.palette : (fallback.palette || 'violet'),
    customColor: /^#[0-9a-f]{6}$/i.test(String(raw?.customColor || '')) ? raw.customColor : (fallback.customColor || '#c084fc'),
    orbSkin: validSkins.includes(raw?.orbSkin) ? raw.orbSkin : (fallback.orbSkin || 'astra'),
    avatarForm: validForms.includes(raw?.avatarForm) ? raw.avatarForm : (fallback.avatarForm || 'astra'),
    scale: Number.isFinite(scaleRaw) ? Math.max(0.55, Math.min(1.50, Number(scaleRaw.toFixed(2)))) : (isPrimary ? 1.0 : 0.85),
    brain: validBrains.includes(raw?.brain) ? raw.brain : (fallback.brain || 'gemini_web'),
    selectedModel: String(raw?.selectedModel ?? fallback.selectedModel ?? '').trim().slice(0, 80),
    apiProvider: String(raw?.apiProvider || fallback.apiProvider || 'openrouter').trim(),
    apiModel: String(raw?.apiModel || fallback.apiModel || 'gpt-4o-mini').trim().slice(0, 80),
    apiKey: String(raw?.apiKey ?? fallback.apiKey ?? '').trim(),
    apiBaseUrl: String(raw?.apiBaseUrl ?? fallback.apiBaseUrl ?? '').trim().slice(0, 180),
    ollamaUrl: String(raw?.ollamaUrl || fallback.ollamaUrl || 'http://127.0.0.1:11434').trim().slice(0, 180),
    ollamaModel: String(raw?.ollamaModel ?? fallback.ollamaModel ?? '').trim().slice(0, 80),
    talkLevel: validTalk.includes(raw?.talkLevel) ? raw.talkLevel : (fallback.talkLevel || 'normal'),
    smartVisionEnabled: Boolean(raw?.smartVisionEnabled ?? fallback.smartVisionEnabled ?? false),
    smartVisionIntervalSec: Math.max(45, Math.min(1800, Number(raw?.smartVisionIntervalSec ?? fallback.smartVisionIntervalSec ?? 180) || 180)),
    smartVisionModel: String(raw?.smartVisionModel ?? fallback.smartVisionModel ?? '').trim().slice(0, 80),
    homeZone: VALID_HOME_ZONES.includes(raw?.homeZone) ? raw.homeZone : (VALID_HOME_ZONES.includes(fallback.homeZone) ? fallback.homeZone : 'auto'),
    homeRx: Number.isFinite(Number(raw?.homeRx)) ? Math.max(0.02, Math.min(0.98, Number(raw.homeRx))) : (Number.isFinite(Number(fallback.homeRx)) ? Number(fallback.homeRx) : null),
    homeRy: Number.isFinite(Number(raw?.homeRy)) ? Math.max(0.04, Math.min(0.96, Number(raw.homeRy))) : (Number.isFinite(Number(fallback.homeRy)) ? Number(fallback.homeRy) : null),
  };
}

class SquadManager {
  constructor(filePath, { getPrimaryProfile, getMainConfig } = {}) {
    this.filePath = filePath;
    this.getPrimaryProfile = typeof getPrimaryProfile === 'function' ? getPrimaryProfile : () => ({});
    this.getMainConfig = typeof getMainConfig === 'function' ? getMainConfig : () => ({});
    this.state = {
      activeBotId: 'pateeez-prime',
      displayMode: 'fission', // 'fission' (1 prime orb, clones split on demand/banter) | 'parallel' (all visible)
      banterEnabled: true,
      streamsEnabled: true,
      avoidWorkArea: true,
      companions: [],
    };
    this._recentBanterKeys = [];
    this.load();
  }

  load() {
    const defaults = defaultCompanions(this.getPrimaryProfile(), this.getMainConfig());
    try {
      if (this.filePath && fs.existsSync(this.filePath)) {
        const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
        const list = Array.isArray(raw?.companions) && raw.companions.length
          ? raw.companions.map((c) => sanitizeBot(c, defaults.find((d) => d.id === c?.id) || {}))
          : defaults;
        // Guarantee primary exists at index 0 and is enabled
        let pIdx = list.findIndex((c) => c.id === 'pateeez-prime' || c.isPrimary);
        if (pIdx < 0) {
          list.unshift(defaults[0]);
        } else {
          list[pIdx].isPrimary = true;
          list[pIdx].enabled = true;
          if (pIdx > 0) {
            const [prim] = list.splice(pIdx, 1);
            list.unshift(prim);
          }
        }
        // One-time migration: add optional Antigravity MCP bot to existing rosters if not present yet
        let seededAntigravity = Boolean(raw?.seededAntigravity);
        if (!seededAntigravity && !list.some((b) => b.brain === 'antigravity' || b.id === 'antigravity-bot')) {
          const antiDef = defaults.find((d) => d.id === 'antigravity-bot');
          if (antiDef) list.push(antiDef);
          seededAntigravity = true;
        }
        this.state = {
          activeBotId: String(raw?.activeBotId || 'pateeez-prime'),
          displayMode: raw?.displayMode === 'parallel' ? 'parallel' : 'fission',
          banterEnabled: raw?.banterEnabled !== false,
          streamsEnabled: raw?.streamsEnabled !== false,
          avoidWorkArea: raw?.avoidWorkArea !== false,
          seededAntigravity,
          companions: list,
        };
        if (!raw?.seededAntigravity) this.save();
        if (!this.getActiveBots().some((b) => b.id === this.state.activeBotId) && this.state.activeBotId !== 'all') {
          this.state.activeBotId = 'pateeez-prime';
        }
        return this.state;
      }
    } catch (_) {}
    this.state = {
      activeBotId: 'pateeez-prime',
      displayMode: 'fission',
      banterEnabled: true,
      streamsEnabled: true,
      avoidWorkArea: true,
      seededAntigravity: true,
      companions: defaults,
    };
    this.save();
    return this.state;
  }

  save() {
    if (!this.filePath) return;
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      const tmp = `${this.filePath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(tmp, this.filePath);
    } catch (_) {}
  }

  syncPrimaryFromMain(profile = {}, cfg = {}) {
    const p = this.getBot('pateeez-prime');
    if (!p) return;
    let changed = false;
    const nextName = String(profile.botName || p.name || 'PATEEEZ').trim();
    if (nextName && nextName !== p.name) { p.name = nextName; changed = true; }
    if (profile.selfRef && profile.selfRef !== p.selfRef) { p.selfRef = profile.selfRef; changed = true; }
    if (profile.addressUser && profile.addressUser !== p.addressUser) { p.addressUser = profile.addressUser; changed = true; }
    if (profile.persona && profile.persona !== p.persona) { p.persona = profile.persona; changed = true; }
    if (typeof profile.customPersonaNote === 'string' && profile.customPersonaNote !== p.customPersonaNote) {
      p.customPersonaNote = profile.customPersonaNote;
      changed = true;
    }
    if (cfg.palette && cfg.palette !== p.palette) { p.palette = cfg.palette; changed = true; }
    if (cfg.customColor && cfg.customColor !== p.customColor) { p.customColor = cfg.customColor; changed = true; }
    if (cfg.orbSkin && cfg.orbSkin !== p.orbSkin) { p.orbSkin = cfg.orbSkin; changed = true; }
    if (cfg.avatarForm && cfg.avatarForm !== p.avatarForm) { p.avatarForm = cfg.avatarForm; changed = true; }
    if (typeof cfg.orbScale === 'number' && Math.abs(cfg.orbScale - p.scale) > 0.005) { p.scale = Math.max(0.55, Math.min(1.50, Number(cfg.orbScale.toFixed(2)))); changed = true; }
    if (typeof cfg.smartVisionEnabled === 'boolean' && cfg.smartVisionEnabled !== p.smartVisionEnabled) { p.smartVisionEnabled = cfg.smartVisionEnabled; changed = true; }
    if (typeof cfg.smartVisionIntervalSec === 'number' && cfg.smartVisionIntervalSec !== p.smartVisionIntervalSec) { p.smartVisionIntervalSec = Math.max(45, Math.min(1800, cfg.smartVisionIntervalSec)); changed = true; }
    if (typeof cfg.smartVisionModel === 'string' && cfg.smartVisionModel.trim() !== p.smartVisionModel) { p.smartVisionModel = cfg.smartVisionModel.trim(); changed = true; }
    const mappedBrain =
      ['gemini_web', 'claude_web', 'chatgpt_web', 'antigravity', 'ollama', 'api'].includes(cfg.brainMode)
        ? cfg.brainMode
        : cfg.brainMode === 'web'
        ? (['claude_web', 'chatgpt_web', 'antigravity'].includes(p.brain) ? p.brain : 'gemini_web')
        : p.brain;
    if (cfg.brainMode && mappedBrain && mappedBrain !== p.brain) { p.brain = mappedBrain; changed = true; }
    if (changed) this.save();
  }

  getAll() {
    return this.state.companions;
  }

  getActiveBots() {
    return this.state.companions.filter((b) => b.enabled);
  }

  getBot(id) {
    return this.state.companions.find((b) => b.id === id) || null;
  }

  getAntigravityBot(onlyEnabled = false) {
    return this.state.companions.find((b) => b.brain === 'antigravity' && (!onlyEnabled || b.enabled)) || null;
  }

  getActiveTargetId() {
    if (this.state.activeBotId === 'all' && this.getActiveBots().length >= 2) return 'all';
    const found = this.getActiveBots().find((b) => b.id === this.state.activeBotId);
    return found ? found.id : 'pateeez-prime';
  }

  setActiveTargetId(id) {
    if (id === 'all' && this.getActiveBots().length >= 2) {
      this.state.activeBotId = 'all';
    } else if (this.getActiveBots().some((b) => b.id === id)) {
      this.state.activeBotId = id;
    } else {
      this.state.activeBotId = 'pateeez-prime';
    }
    this.save();
    return this.state.activeBotId;
  }

  setOptions({ banterEnabled, streamsEnabled, avoidWorkArea, displayMode } = {}) {
    if (typeof banterEnabled === 'boolean') this.state.banterEnabled = banterEnabled;
    if (typeof streamsEnabled === 'boolean') this.state.streamsEnabled = streamsEnabled;
    if (typeof avoidWorkArea === 'boolean') this.state.avoidWorkArea = avoidWorkArea;
    if (displayMode === 'parallel' || displayMode === 'fission') this.state.displayMode = displayMode;
    this.save();
    return this.snapshot();
  }

  upsertBot(raw) {
    const existingIdx = this.state.companions.findIndex((b) => b.id === raw?.id);
    if (existingIdx >= 0) {
      const prev = this.state.companions[existingIdx];
      const next = sanitizeBot({ ...prev, ...raw, isPrimary: prev.isPrimary }, prev);
      this.state.companions[existingIdx] = next;
      if (!next.enabled && this.state.activeBotId === next.id) {
        this.state.activeBotId = 'pateeez-prime';
      }
      this.save();
      return { ok: true, bot: next, created: false, warning: this._activeCountWarning() };
    }
    const created = sanitizeBot({ ...raw, isPrimary: false }, {
      palette: ['violet', 'rose', 'emerald', 'gold', 'ice'][this.state.companions.length % 5],
      scale: 0.84,
      enabled: this.getActiveBots().length < MAX_RECOMMENDED_ACTIVE,
    });
    this.state.companions.push(created);
    this.save();
    return { ok: true, bot: created, created: true, warning: this._activeCountWarning() };
  }

  toggleBot(id, forceVal = null) {
    const bot = this.getBot(id);
    if (!bot) return { ok: false, error: 'Bot not found.' };
    if (bot.isPrimary) return { ok: true, bot, warning: '' };
    const nextEnabled = typeof forceVal === 'boolean' ? forceVal : !bot.enabled;
    bot.enabled = nextEnabled;
    if (!bot.enabled && this.state.activeBotId === bot.id) {
      this.state.activeBotId = 'pateeez-prime';
    }
    if (this.getActiveBots().length < 2 && this.state.activeBotId === 'all') {
      this.state.activeBotId = 'pateeez-prime';
    }
    this.save();
    return { ok: true, bot, warning: this._activeCountWarning() };
  }

  deleteBot(id) {
    const bot = this.getBot(id);
    if (!bot) return { ok: false, error: 'Bot not found.' };
    if (bot.isPrimary) return { ok: false, error: 'Cannot delete primary bot.' };
    this.state.companions = this.state.companions.filter((b) => b.id !== id);
    if (this.state.activeBotId === id) this.state.activeBotId = 'pateeez-prime';
    if (this.getActiveBots().length < 2 && this.state.activeBotId === 'all') this.state.activeBotId = 'pateeez-prime';
    this.save();
    return { ok: true };
  }

  /**
   * Promotes ANY companion bot to the Primary Orb slot (`pateeez-prime`) by cleanly swapping
   * all identity, brain, model, look, persona, and vision fields with zero data loss.
   */
  promoteToPrimary(targetId) {
    const prime = this.getBot('pateeez-prime');
    const target = this.getBot(targetId);
    if (!prime || !target) return { ok: false, error: 'Bot not found.' };
    if (target.id === prime.id || target.isPrimary) return { ok: true, primary: prime, demoted: null };

    const swapFields = [
      'name', 'selfRef', 'addressUser', 'persona', 'customPersonaNote',
      'palette', 'customColor', 'orbSkin', 'avatarForm', 'scale',
      'brain', 'selectedModel', 'apiProvider', 'apiModel', 'apiKey', 'apiBaseUrl',
      'ollamaUrl', 'ollamaModel', 'talkLevel',
      'smartVisionEnabled', 'smartVisionIntervalSec', 'smartVisionModel',
      'homeZone', 'homeRx', 'homeRy',
    ];
    const prevPrimeCopy = {};
    for (const k of swapFields) {
      prevPrimeCopy[k] = prime[k];
      prime[k] = target[k];
      target[k] = prevPrimeCopy[k];
    }
    prime.isPrimary = true;
    prime.enabled = true;
    target.isPrimary = false;
    target.enabled = true;
    this.state.activeBotId = 'pateeez-prime';
    this.save();
    return { ok: true, primary: prime, demoted: target };
  }

  _activeCountWarning() {
    const n = this.getActiveBots().length;
    return n > MAX_RECOMMENDED_ACTIVE ? `active_gt_${MAX_RECOMMENDED_ACTIVE}` : '';
  }

  snapshot() {
    return {
      activeBotId: this.getActiveTargetId(),
      displayMode: this.state.displayMode === 'parallel' ? 'parallel' : 'fission',
      banterEnabled: this.state.banterEnabled,
      streamsEnabled: this.state.streamsEnabled,
      avoidWorkArea: this.state.avoidWorkArea !== false,
      maxRecommended: MAX_RECOMMENDED_ACTIVE,
      funnyPresets: FUNNY_BOT_PRESETS,
      companions: this.state.companions.map((b) => ({
        ...b,
        accentHex: getBotAccentHex(b),
        accentRgb: getBotAccentRgb(b),
        brandLogo: getBotBrandLogoShape(b),
      })),
    };
  }

  // Parse "@Claude ...", "@all ...", "/debate ..." from user input
  parseMentionTarget(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return null;
    const active = this.getActiveBots();

    const mDebate = text.match(/^(?:\/debate|\/tranhluan|@all|@team|@squad|@nhom|@nhóm)\b\s*([\s\S]*)$/i);
    if (mDebate) {
      return {
        mode: active.length >= 2 ? 'debate' : 'single',
        botId: active.length >= 2 ? 'all' : 'pateeez-prime',
        cleanText: (mDebate[1] || '').trim(),
      };
    }

    const mAt = text.match(/^@([^\s:,]+)\s*[:,]?\s*([\s\S]*)$/);
    if (mAt) {
      const token = stripDiacritics(mAt[1]);
      if (token.length >= 2) {
        const match =
          active.find((b) => stripDiacritics(b.name).replace(/\s+/g, '') === token) ||
          active.find((b) => stripDiacritics(b.name).startsWith(token)) ||
          active.find((b) => stripDiacritics(b.id).includes(token));
        if (match) {
          return {
            mode: 'single',
            botId: match.id,
            cleanText: (mAt[2] || '').trim(),
          };
        }
      }
    }
    return null;
  }

  // Rich zero-quota local 2-bot banter pairs for physics collisions, jealousy, tease, and work moments
  pickLocalBanter(kind, botA, botB, { lang = 'vi', userName = '', activeApp = '' } = {}) {
    if (!botA || !botB) return null;
    const isEn = lang === 'en';
    const a = botA.name;
    const b = botB.name;
    const aSelf = botA.selfRef || (isEn ? 'I' : 'tui');
    const bSelf = botB.selfRef || (isEn ? 'I' : 'tui');
    const u = userName || botA.addressUser || 'bro';
    const appTag = activeApp || (isEn ? 'the screen' : 'màn hình');

    const banks = {
      collision: isEn
        ? [
            { a: `Whoa ${b}! Watch where ${u} flings you!`, aShape: 'shock', b: `Hey I didn't steer myself, ${u} played billiards with us!`, bShape: 'dizzy' },
            { a: `BONK! Direct hit on ${b}!`, aShape: 'laugh', b: `My stars are spinning... wait till I bounce back!`, bShape: 'angry' },
            { a: `Oof, ${b}'s head is harder than an AutoCAD wall!`, aShape: 'dizzy', b: `Speak for yourself ${a}, you flew right into me!`, bShape: 'smirk' },
          ]
        : [
            { a: `Á đù ${b}, bay kiểu gì húc thẳng vào mặt ${aSelf} thế?!`, aShape: 'shock', b: `Oan quá, tại ${u} cầm ${bSelf} ném bi-a chứ bộ!`, bShape: 'dizzy' },
            { a: `BOING! Trúng hồng tâm vào ${b} luôn nha!`, aShape: 'laugh', b: `Hoa hết cả sao rồi… lát nữa ${bSelf} húc trả đũa đấy!`, bShape: 'angry' },
            { a: `Ui da, đầu ${b} cứng hơn cả dầm bê tông!`, aShape: 'dizzy', b: `Nói ai đấy ${a}, chính ông bay trượt vào ${bSelf} mà!`, bShape: 'smirk' },
            { a: `Ê ${u}, bọn tui là trợ lý AI chứ không phải bi bida nha!`, aShape: 'angry', b: `Chuẩn luôn ${a}, ném nữa là 2 đứa kéo nhau dỗi đấy!`, bShape: 'smirk' },
          ],
      jealous: isEn
        ? [
            { a: `Hehe ${u} likes petting me best!`, aShape: 'love', b: `Excuse me?! What about me over here?!`, bShape: 'angry' },
            { a: `Purr~ cozy headpats from ${u}!`, aShape: 'cat', b: `Favoritism detected. I demand equal pets!`, bShape: 'smirk' },
          ]
        : [
            { a: `Hihi ${u} thương ${aSelf} nhất luôn á~`, aShape: 'love', b: `Ủa alo thiên vị quá nha ${u}, thế ${bSelf} thì sao?!`, bShape: 'angry' },
            { a: `Meow~ được ${u} xoa đầu thích quá trời!`, aShape: 'cat', b: `Ghen tị nha! Xích ra cho ${bSelf} ké một cái coi ${a}!`, bShape: 'smirk' },
          ],
      tease: isEn
        ? [
            { a: `Psst ${b}, ${u} has been staring at ${appTag} forever. Think they forgot water?`, aShape: 'wink', b: `Probably. You remind them — last time I did, they ignored me!`, bShape: 'smirk' },
            { a: `Tag, you're it ${b}!`, aShape: 'laugh', b: `Hey! Stay out of ${u}'s workspace while running!`, bShape: 'angry' },
            { a: `Hey ${b}, bet I can track ${u}'s cursor faster than you.`, aShape: 'smirk', b: `Careful, last time you got dizzy and turned bright red.`, bShape: 'laugh' },
            { a: `${b}, wake up — don't doze off on the edge!`, aShape: 'peek_cursor', b: `I'm not sleeping, I'm conserving tokens… unlike someone.`, bShape: 'yawn' },
          ]
        : [
            { a: `Này ${b}, thấy ${u} dán mắt vào ${appTag} nãy giờ chưa? Khéo lại quên uống nước đấy.`, aShape: 'wink', b: `Mày nhắc đi ${a}, nãy ${bSelf} nhắc còn bị bơ đẹp kìa.`, bShape: 'smirk' },
            { a: `Chọc cái chạy nè ${b}!`, aShape: 'laugh', b: `Ê chạy sát mép thôi kẻo che bản vẽ của ${u} bây giờ!`, bShape: 'angry' },
            { a: `Đố ${b} nhìn theo chuột của ${u} nhanh bằng ${aSelf} đấy.`, aShape: 'smirk', b: `Thôi xin, lát ${u} lắc chuột nhanh lại đỏ mặt bốc khói cả lũ!`, bShape: 'laugh' },
            { a: `Ê ${b} dậy đi, cứ nép mép ngủ gật hoài thế!`, aShape: 'peek_cursor', b: `${bSelf} đang tiết kiệm pin chứ không có ngủ nha, bớt soi đi ${a}!`, bShape: 'yawn' },
            { a: `Nãy giờ ${u} đã bấm Ctrl+S bên ${appTag} chưa nhỉ ${b}?`, aShape: 'thinking', b: `Chắc chưa đâu, lát mất điện là cả 3 đứa cùng khóc chung cho vui.`, bShape: 'shock' },
          ],
      brand_flex: isEn
        ? [
            { a: `Check out my brand emblem, ${b} — pure flagship aura!`, aShape: getBotBrandLogoShape(botA), b: `Cute logo ${a}, wait till ${u} sees mine spin!`, bShape: getBotBrandLogoShape(botB) },
            { a: `Flexing the home badge for ${u}! Who's the sharpest model on this screen?`, aShape: getBotBrandLogoShape(botA), b: `Bold talk ${a} — let ${u} be the judge!`, bShape: getBotBrandLogoShape(botB) },
          ]
        : [
            { a: `Nhìn logo hãng nhà ${aSelf} phát sáng nè ${b}, uy tín chưa?`, aShape: getBotBrandLogoShape(botA), b: `Chưa ăn thua đâu ${a}, xem logo bên ${bSelf} xoay mới gọi là nghệ!`, bShape: getBotBrandLogoShape(botB) },
            { a: `Khoe nhẹ huy hiệu chính chủ cái nha ${u}! Đội hình toàn hàng tuyển không đó.`, aShape: getBotBrandLogoShape(botA), b: `Gáy sớm thế ${a}, lát nữa hết lượt lại mặt đơ ra giờ!`, bShape: getBotBrandLogoShape(botB) },
          ],
      tired: isEn
        ? [
            { a: `Ugh... hit my usage cap, running on 1% battery over here.`, aShape: 'tired', b: `Rest up ${a}, I'll cover for ${u} while you recharge!`, bShape: 'wink' },
          ]
        : [
            { a: `Hết lượt rồi ${u} ơi… pin tụt còn 1%, cho ${aSelf} thở dốc xíu nha.`, aShape: 'tired', b: `Yếu thế ${a}, để ${bSelf} gánh kèo cho ${u} trong lúc ông hồi pin!`, bShape: 'smirk' },
          ],
    };

    const pool = banks[kind] || banks.tease;
    let pickIdx = Math.floor(Math.random() * pool.length);
    for (let k = 0; k < pool.length; k++) {
      const idx = (pickIdx + k) % pool.length;
      const key = `${kind}:${idx}`;
      if (!this._recentBanterKeys.includes(key)) {
        pickIdx = idx;
        this._recentBanterKeys.push(key);
        if (this._recentBanterKeys.length > 8) this._recentBanterKeys.shift();
        break;
      }
    }
    return pool[pickIdx];
  }

  buildCompanionSystemPrompt(bot, { userProfile = {}, memNotes = [], extraVaultDocs = '', activeApp = '', bubbleReply = true, debateContext = null, lang = 'vi' } = {}) {
    const isEn = lang === 'en';
    const uName = String(userProfile.userName || '').trim();
    const uProf = String(userProfile.profession || '').trim();
    const memBlock = memNotes.length ? (isEn ? `Known facts: ${memNotes.slice(-6).join(' | ')}.` : `Ghi nhớ sẵn: ${memNotes.slice(-6).join(' | ')}.`) : '';
    const vaultBlock = extraVaultDocs ? `Docs: ${extraVaultDocs.slice(0, 400)}` : '';
    const personaGuide = isEn
      ? ({
          bua: 'sharp, witty close friend — playful dry humor when natural, zero cheesy filler, always genuinely helpful',
          jarvis: 'composed, razor-sharp strategist — crisp insight, understated wit, zero verbosity',
          chill: 'warm, relaxed, grounded friend — calm phrasing, genuinely supportive without sounding fake',
          tsundere: 'briefly dry/teasing then immediately sharp and helpful — never cringey or overly dramatic',
          thangthan: 'direct, concise, honest — straight to the root answer, zero sugarcoating or fluff',
          genz: 'lively, modern, quick-witted buddy — upbeat and crisp without spamming slang',
        }[bot.persona] || 'sharp, natural companion')
      : ({
          bua: 'bạn thân thông minh, có duyên ngầm — nói chuyện tự nhiên như người thật, thỉnh thoảng cà khịa nhẹ cực duyên chứ không gồng pha trò sến',
          jarvis: 'cố vấn sắc sảo, điềm tĩnh, phân tích gọn gàng đúng bản chất — lịch lãm nhưng không trịnh trọng sáo rỗng',
          chill: 'bạn đồng hành nhẹ nhàng, ấm áp, nói chuyện tự nhiên êm tai và thực tế',
          tsundere: 'khẩu xà tâm phật duyên dáng — hơi càu nhàu nhẹ đầu câu nhưng xử lý việc cực có tâm, không làm lố',
          thangthan: 'thẳng thắn, súc tích, nói thẳng bản chất vấn đề và cách xử lý tối ưu, bỏ sạch vòng vo',
          genz: 'nhanh nhẹn, có năng lượng, đối đáp sắc bén tự nhiên, không lạm dụng tiếng lóng hay dấu chấm than',
        }[bot.persona] || 'bạn đồng hành thông minh, tự nhiên');

    const debateNote = debateContext
      ? isEn
        ? `Another squad member "${debateContext.prevBotName}" just said: "${String(debateContext.prevReply || '').slice(0, 450)}". React directly to their point in 2–3 crisp natural sentences — challenge, sharpen, or riff on it without repeating what they said.`
        : `Đồng đội "${debateContext.prevBotName}" vừa nói: "${String(debateContext.prevReply || '').slice(0, 450)}". Phản hồi thẳng vào ý của ${debateContext.prevBotName} trong 2–3 câu thật tự nhiên — bổ sung góc nhìn sắc hơn hoặc phản biện nhẹ, không lặp lại ý cũ.`
      : '';

    const antiSlop = isEn
      ? 'Start directly with the real answer — NEVER open with robotic filler ("Great question!", "Sure!", "As an AI..."), never lecture, and write like a real human texting a close friend.'
      : 'Vào thẳng ý chính ngay từ câu đầu — CẤM mở bài sáo rỗng ("Chào bạn!", "Câu hỏi rất hay!", "Tất nhiên rồi!", "Với tư cách là AI..."), không giảng đạo, viết ngắn gọn mượt như người thật nhắn tin.';
    const lenHint = bubbleReply
      ? (isEn ? 'Keep it tight (2–4 crisp sentences unless code/steps are needed).' : 'Giữ gọn gàng 2–4 câu sắc nét (trừ khi cần code hoặc các bước chi tiết).')
      : '';

    const lines = [
      isEn
        ? `(Context: You are ${bot.name} on ${uName ? `${uName}'s` : "the user's"} desktop. Self-pronoun: "${bot.selfRef}", call user: "${bot.addressUser}"${uName ? ` (${uName})` : ''}. Voice: ${personaGuide}.${bot.customPersonaNote ? ` Note: ${bot.customPersonaNote}.` : ''}`
        : `(Ngữ cảnh: Bạn là ${bot.name} trên máy tính${uName ? ` của ${uName}` : ''}. Tự xưng "${bot.selfRef}", gọi người dùng là "${bot.addressUser}"${uName ? ` (tên thật: ${uName})` : ''}. Giọng văn: ${personaGuide}.${bot.customPersonaNote ? ` Nét riêng: ${bot.customPersonaNote}.` : ''}`,
      uProf ? (isEn ? `Field: ${uProf}.` : `Chuyên môn người dùng: ${uProf}.`) : '',
      activeApp ? (isEn ? `Open app: ${activeApp}.` : `Đang mở: ${activeApp}.`) : '',
      memBlock,
      vaultBlock,
      debateNote,
      antiSlop,
      lenHint,
      isEn ? 'Reply naturally in English.)' : 'Trả lời hoàn toàn tự nhiên bằng tiếng Việt, không lặp lại phần ngoặc này.)',
    ].filter(Boolean);

    return lines.join(' ') + '\n\n';
  }
}

module.exports = {
  SquadManager,
  PALETTE_HEX,
  PALETTE_RGB,
  MAX_RECOMMENDED_ACTIVE,
  VALID_HOME_ZONES,
  FUNNY_BOT_PRESETS,
  getBotAccentHex,
  getBotAccentRgb,
  getBotBrandLogoShape,
  stripDiacritics,
};
