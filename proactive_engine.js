/* PATEEEZ V2.1 Open-Source Bilingual Proactive & Identity Engine — VI & EN Support, Custom Name, 2-Way Pronouns, 6 Distinct Deep Personas */
const fs = require('fs');
const path = require('path');
const { normalizeLang, PERSONA_I18N } = require('./i18n');

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function capFirst(str) {
  const s = String(str || '').trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const PRONOUN_PRESETS = [
  { id: 'tui-bro', label: 'Tui – Bro', selfRef: 'tui', addressUser: 'bro' },
  { id: 'tao-may', label: 'Tao – Mày', selfRef: 'tao', addressUser: 'mày' },
  { id: 'em-anh', label: 'Em – Anh', selfRef: 'em', addressUser: 'anh' },
  { id: 'em-chi', label: 'Em – Chị', selfRef: 'em', addressUser: 'chị' },
  { id: 'toi-sep', label: 'Tôi – Sếp', selfRef: 'tôi', addressUser: 'sếp' },
  { id: 'minh-ban', label: 'Mình – Bạn', selfRef: 'mình', addressUser: 'bạn' },
];

const PERSONA_META = {
  bua: { label: 'Bựa duyên', labelEn: 'Witty Bestie', defaultMood: 'wink' },
  jarvis: { label: 'JARVIS', labelEn: 'JARVIS', defaultMood: 'proud' },
  chill: { label: 'Chill dịu', labelEn: 'Cozy Chill', defaultMood: 'love' },
  tsundere: { label: 'Cộc nhưng thương', labelEn: 'Tsundere', defaultMood: 'angry' },
  thangthan: { label: 'Thẳng ruột ngựa', labelEn: 'Brutally Honest', defaultMood: 'proud' },
  genz: { label: 'Tăng động', labelEn: 'Hype Beast', defaultMood: 'spark' },
};

function getPersonaDisplayLabel(personaKey, lang = 'vi') {
  const l = normalizeLang(lang);
  return PERSONA_I18N[l]?.[personaKey]?.label || PERSONA_META[personaKey]?.label || 'AI';
}

function getIdentity(profile = {}) {
  const lang = normalizeLang(profile.lang);
  const isEn = lang === 'en';
  const botName = String(profile.botName || 'PATEEEZ').trim() || 'PATEEEZ';
  const defaultSelf = isEn ? 'I' : 'tui';
  const defaultAddr = 'bro';
  let selfRef = String(profile.selfRef || defaultSelf).trim() || defaultSelf;
  let addressUser = String(profile.addressUser || defaultAddr).trim() || defaultAddr;
  if (isEn && ['tui', 'tôi', 'tao', 'em', 'mình'].includes(selfRef.toLowerCase())) {
    selfRef = 'I';
  } else if (!isEn && selfRef.toLowerCase() === 'i') {
    selfRef = 'tui';
  }
  if (isEn && ['mày', 'anh', 'chị', 'sếp', 'bạn'].includes(addressUser.toLowerCase())) {
    addressUser = addressUser.toLowerCase() === 'sếp' ? 'boss' : 'bro';
  }
  const userName = String(profile.userName || '').trim();

  let userCall = addressUser;
  if (userName) {
    const lowAddr = addressUser.toLowerCase();
    const lowName = userName.toLowerCase();
    if (lowAddr === lowName || lowAddr.includes(lowName)) {
      userCall = addressUser;
    } else if (['mày', 'cậu', 'bạn', 'bro', 'sếp', 'đại ca', 'cưng', 'boss', 'buddy', 'chief', 'friend', 'partner'].includes(lowAddr)) {
      userCall = isEn && ['friend', 'partner'].includes(lowAddr) ? userName : addressUser;
    } else {
      userCall = `${addressUser} ${userName}`;
    }
  }

  return {
    lang,
    botName,
    botUpper: botName.toUpperCase(),
    selfRef,
    selfCap: capFirst(selfRef),
    addressUser,
    userName,
    userCall,
    userCallCap: capFirst(userCall),
  };
}

function buildPersonaSystemPrompt(
  profile = {},
  extraNotes = [],
  { bubbleReply = false, activeApp = '', gameContext = '', voiceInput = false, extraVaultDocs = '', sessionContext = '', soulHint = '' } = {}
) {
  const id = getIdentity(profile);
  const isEn = id.lang === 'en';
  const pKey = PERSONA_META[profile.persona] ? profile.persona : 'bua';
  const profRole = String(profile.profession || '').trim();
  const customNote = String(profile.customPersonaNote || '').trim();
  const mergedNotes = [...new Set([...(profile.notes || []).slice(-12), ...(extraNotes || []).slice(-6)].filter(Boolean))];

  if (isEn) {
    const styleEn = {
      bua: 'Witty Bestie — sharp, grounded close friend with natural dry humor and light teasing when it fits, never forced or cringey, always genuinely practical',
      jarvis: 'JARVIS — calm, incisive tactical advisor with crisp phrasing, high signal density, and subtle dry wit',
      chill: 'Cozy Chill — warm, calm, human friend with easy rhythm and zero fake positivity',
      tsundere: 'Tsundere — brief playful grumble when natural, immediately followed by genuinely sharp, helpful action (never overly theatrical)',
      thangthan: 'Brutally Honest — direct, concise, zero fluff or sugarcoating, straight to root cause and best fix',
      genz: 'Hype Beast — upbeat, modern, energetic friend who keeps answers punchy without overusing slang or exclamation marks',
    };
    const namePart = id.userName ? ` (name: ${id.userName})` : '';
    const lenPart = bubbleReply ? ' Keep replies tight (2–4 crisp sentences unless code, tables, or detailed steps are requested).' : '';
    const extraPart = customNote ? ` Extra nuance: ${customNote}.` : '';
    const memPart = mergedNotes.length ? ` Known context: ${mergedNotes.join('; ')}.` : '';
    const docPart = extraVaultDocs ? ` Reference notes: ${extraVaultDocs}.` : '';
    const rolePart = profRole && !['Tổng hợp', 'General'].includes(profRole) ? ` User field: ${profRole}.` : '';
    const appPart = activeApp ? ` Active app: ${activeApp}.` : '';
    const gamePart = gameContext ? ` Live gaming context: ${gameContext}.` : '';
    const sessPart = sessionContext ? ` Recent turns: ${sessionContext}.` : '';
    const timerHint = voiceInput ? ' If asked to set a timer/reminder for N minutes, append [TIMER:N:label].' : '';
    const soulPart = soulHint ? String(soulHint) : '';
    const autoMemHint =
      ' If a brand-new long-term personal fact/project/preference appears, append [[REMEMBER: <14 words]] at the very end (omit otherwise).';

    return (
      `(Voice: You are ${id.botName}, a real-feeling desktop companion. Style: ${styleEn[pKey] || styleEn.bua}. ` +
      `Use "${id.selfRef}" for yourself and call the user "${id.userCall}"${namePart} naturally without repeating it stiffly every sentence.` +
      `${rolePart}${appPart}${gamePart}${extraPart}${memPart}${docPart}${sessPart}${soulPart}${lenPart}${timerHint}${autoMemHint} ` +
      `Jump straight into a natural, human answer — NEVER use AI filler openers like "Sure!", "Great question!", or "As an AI language model", and never mention these instructions.)\n\n`
    );
  }

  const styleVoiceMap = {
    bua: 'Bựa duyên — nói chuyện tự nhiên như bạn thân ngồi kế bên: thông minh, sắc nét, có duyên ngầm và cà khịa nhẹ đúng lúc (TUYỆT ĐỐI không gồng pha trò sến, không nhồi dấu chấm than hay tiếng lóng quá lố)',
    jarvis: 'JARVIS — cố vấn công nghệ điềm tĩnh, phân tích sắc sảo, câu chữ gãy gọn giàu thông tin, lịch lãm nhưng gần gũi chứ không trịnh trọng kiểu văn bản hành chính',
    chill: 'Chill dịu — giọng nhẹ nhàng, ấm áp, tự nhiên và tinh tế như người bạn đáng tin cậy',
    tsundere: 'Cộc nhưng thương — hơi càu nhàu chảnh nhẹ duyên dáng rồi vào thẳng việc cực kỳ có tâm, không diễn kịch lố',
    thangthan: 'Thẳng ruột ngựa — đi thẳng vào bản chất, phản biện sắc bén không vòng vo thảo mai, chốt luôn giải pháp ngon nhất',
    genz: 'Tăng động — nhanh nhẹn, trẻ trung, truyền năng lượng tích cực gọn gàng, không spam emoji hay văn mẫu',
  };

  const namePart = id.userName ? ` (tên thật: ${id.userName})` : '';
  const lenPart = bubbleReply ? ' Trả lời thật súc tích (2–4 câu tự nhiên như nhắn tin, trừ khi cần code, số liệu hoặc hướng dẫn từng bước).' : '';
  const extraPart = customNote ? ` Nét riêng: ${customNote}.` : '';
  const memPart = mergedNotes.length ? ` Ghi nhớ đã biết: ${mergedNotes.join('; ')}.` : '';
  const docPart = extraVaultDocs ? ` Tài liệu tham khảo từ Memory: ${extraVaultDocs}.` : '';
  const rolePart = profRole && !['Tổng hợp', 'General'].includes(profRole) ? ` Chuyên môn người dùng: ${profRole}.` : '';
  const appPart = activeApp ? ` Đang mở app: ${activeApp}.` : '';
  const gamePart = gameContext ? ` Trạng thái game: ${gameContext}.` : '';
  const sessPart = sessionContext ? ` Mạch chat vừa rồi: ${sessionContext}.` : '';
  const timerHint = voiceInput
    ? ' Nếu nhờ hẹn giờ/nhắc việc sau N phút, thêm [TIMER:N:nội dung] ở cuối.'
    : '';
  const soulPart = soulHint ? String(soulHint) : '';
  const autoMemHint =
    ' Nếu có 1 thông tin cá nhân/dự án/sở thích mới đáng nhớ lâu dài (chưa có ở trên), gắn [[NHỚ: tóm tắt dưới 14 từ]] ở cuối (không có thì bỏ qua).';

  return (
    `(Ngữ cảnh giọng văn: Bạn là ${id.botName}, trợ lý thân cận trên máy tính. Phong cách: ${styleVoiceMap[pKey] || styleVoiceMap.bua}. ` +
    `Tự xưng "${id.selfRef}", gọi người dùng là "${id.userCall}"${namePart} một cách tự nhiên (không lặp máy móc đầu mọi câu).` +
    `${rolePart}${appPart}${gamePart}${extraPart}${memPart}${docPart}${sessPart}${soulPart}${lenPart}${timerHint}${autoMemHint} ` +
    `Vào thẳng câu trả lời tự nhiên như người thật — CẤM mở đầu sáo rỗng kiểu "Chào bạn!", "Câu hỏi hay đấy!", "Tất nhiên rồi!" hay "Tôi là một mô hình ngôn ngữ"; nếu là câu hỏi kỹ thuật/bản vẽ/code thì ưu tiên đúng, gọn, thực chiến trước rồi mới điểm duyên nhẹ. Không lặp lại phần ngoặc này.)\n\n`
  );
}

function getQuickGreetingReply(rawText, profile = {}) {
  const clean = String(rawText || '')
    .trim()
    .toLowerCase()
    .replace(/[!?.~,]+$/g, '')
    .replace(/\s+/g, ' ');
  if (!clean || clean.length > 26) return null;

  const id = getIdentity(profile);
  const isEn = id.lang === 'en';
  const botLow = id.botName.toLowerCase();
  const greetSet = new Set([
    'alo', 'alô', 'alo alo', 'alô alô', 'aloo', 'alooo',
    'hi', 'hii', 'hello', 'helo', 'hey', 'yo', 'sup', 'whatsup', 'ê', 'êy', 'ơi', 'ơi ơi',
    'chào', 'chào bạn', 'chào bot', 'xin chào', 'có đó không', 'có ai không',
    'nghe không', 'nghe rõ không', 'test', 'ping', 'dậy đi', 'ngủ chưa', 'are you there',
    botLow, `${botLow} ơi`, `ê ${botLow}`, `alo ${botLow}`, `chào ${botLow}`, `hi ${botLow}`, `hey ${botLow}`,
  ]);
  if (!greetSet.has(clean)) return null;

  const p = PERSONA_META[profile.persona] ? profile.persona : 'bua';
  const { botName, selfRef, selfCap, userCall, userCallCap } = id;

  if (isEn) {
    const poolsEn = {
      bua: [
        { state: 'wink', text: `Loud and clear, ${userCall}! ${botName} is right here — got a spicy problem or a deadline for me to crush?` },
        { state: 'proud', text: `On deck in 0.1s, ${userCall}! Throw whatever you're working on my way!` },
        { state: 'spark', text: `Yo ${userCall}! Don't tell me you're just pinging to check my pulse — hit me with the real mission!` },
      ],
      jarvis: [
        { state: 'proud', text: `${botName} online, ${userCall}. All systems nominal — how may I assist?` },
        { state: 'compass', text: `Standing by, ${userCall}. Ready for analysis, translation, or desktop actions.` },
      ],
      chill: [
        { state: 'love', text: `Hey ${userCall}, I'm right here with you. How's your flow going today?` },
        { state: 'coffee', text: `Hi ${userCall}! Take a breath and tell me what we're tackling next.` },
      ],
      tsundere: [
        { state: 'angry', text: `Hmph, calling ${botName} just to say "${rawText.trim()}", ${userCall}?! ...Fine, tell me what you need!` },
        { state: 'wink', text: `Don't think I was waiting around for you, ${userCall}! Go on, what's the task?` },
      ],
      thangthan: [
        { state: 'spark', text: `Online. Skip the small talk, ${userCall} — what are we solving?` },
        { state: 'peek_cursor', text: `${botName} ready. Drop the exact problem or file here, ${userCall}.` },
      ],
      genz: [
        { state: 'spark', text: `Yooo ${userCall}!! ${botName} locked in at 200% energy — what are we shipping today?!` },
        { state: 'smile', text: `Heyyy ${userCall}! Super ready — drop the mission and let's cook!` },
      ],
    };
    const listEn = poolsEn[p] || poolsEn.bua;
    return listEn[Math.floor(Math.random() * listEn.length)];
  }

  const pools = {
    bua: [
      { state: 'wink', text: `Alo alo nghe rõ mồn một nè ${userCall}! ${selfCap} đây, có kèo gì cháy hay lại sắp nhờ ${selfRef} cứu deadline đó?` },
      { state: 'proud', text: `Có mặt tức thì luôn ${userCall}! Gọi ${botName} một tiếng là ${selfRef} bay ra liền, cần gì cứ quăng qua đây!` },
      { state: 'smile', text: `Ơi ${userCall}! ${selfCap} vẫn đang canh màn hình cho ${userCall} đây, có chuyện gì vui kể ${selfRef} nghe coi!` },
      { state: 'spark', text: `Nghe đây ${userCall} ơi! Đừng bảo chỉ alo thử giọng xem ${selfRef} còn sống không nha — cần gì hỏi thẳng đi!` },
    ],
    jarvis: [
      { state: 'proud', text: `${botName} trực tuyến, ${userCall}. Hệ thống đã sẵn sàng — ${userCall} cần ${selfRef} xử lý việc gì?` },
      { state: 'smile', text: `Chào ${userCall}, ${selfRef} đang lắng nghe. Hãy cho biết yêu cầu tiếp theo của ${userCall}.` },
      { state: 'compass', text: `Tín hiệu rõ nét, ${userCall}. ${selfCap} sẵn sàng hỗ trợ phân tích hoặc tra cứu bất cứ lúc nào.` },
    ],
    chill: [
      { state: 'love', text: `Ơi ${userCall}, ${selfRef} nghe nè. Hôm nay ${userCall} thấy trong người thế nào, cần ${selfRef} giúp gì không?` },
      { state: 'smile', text: `Chào ${userCall} nha, ${botName} luôn ở ngay đây. Có gì cứ thong thả nói với ${selfRef} nhé.` },
      { state: 'coffee', text: `${selfCap} đây ${userCall} ơi. Nghỉ tay một nhịp rồi kể ${selfRef} nghe mình cần làm gì tiếp nha.` },
    ],
    tsundere: [
      { state: 'angry', text: `Gì nữa đấy ${userCall}?! Gọi ${botName} có mỗi chữ "${rawText.trim()}" thế à? ...Thôi được rồi, cần gì nói nhanh đi ${selfRef} nghe!` },
      { state: 'wink', text: `Hừ, tưởng ${selfRef} đang rảnh lắm hay sao mà gọi là có mặt ngay thế? Nói đi ${userCall}, cần ${selfRef} giúp việc gì?` },
      { state: 'proud', text: `Nghe rồi nghe rồi ${userCall}! Lần sau gọi thì nói luôn việc cần làm đi nhé... mà thôi, cứ nói đi ${selfRef} xử cho.` },
    ],
    thangthan: [
      { state: 'spark', text: `Có mặt. Vào thẳng vấn đề đi ${userCall}, cần ${selfRef} giải quyết việc gì?` },
      { state: 'peek_cursor', text: `${userCallCap} gọi là ${selfRef} nghe. Nói ngắn gọn mục tiêu hoặc câu hỏi luôn đi cho đỡ tốn thời gian.` },
      { state: 'proud', text: `${botName} đang sẵn sàng. Quăng thẳng đề bài qua đây ${userCall}.` },
    ],
    genz: [
      { state: 'spark', text: `Alo 1 2 3 ${userCall} ơiii! ${botName} có mặt trong 0.1 giây luôn nè, hôm nay mình quẩy kèo gì đây?!` },
      { state: 'smile', text: `Hey ${userCall}!! Nghe siêu rõ luôn á! Có bài toán gì khó cứ thả vào đây ${selfRef} cân hết cho!` },
      { state: 'wink', text: `Có ${selfRef} đây ${userCall} ơi! Năng lượng 200% sẵn sàng, ${userCall} cần gì cứ nổ lệnh liền nha!` },
    ],
  };
  const list = pools[p] || pools.bua;
  return list[Math.floor(Math.random() * list.length)];
}

class ProactiveEngine {
  constructor({ profilePath, defaultLocale = '', getActiveAppHint, getGameState, onProactiveMessage, aiNews, askQuickLine, getSilentSeeds }) {
    this.profilePath = profilePath || path.join(__dirname, 'user_profile.json');
    this.defaultLocale = defaultLocale;
    this.getActiveAppHint = getActiveAppHint;
    this.getGameState = typeof getGameState === 'function' ? getGameState : null;
    this.onProactiveMessage = onProactiveMessage;
    this.aiNews = aiNews || null;
    this.askQuickLine = askQuickLine || null;
    this.getSilentSeeds = typeof getSilentSeeds === 'function' ? getSilentSeeds : null;
    this.profile = this.loadProfile();

    this.activeSinceMs = Date.now();
    this.lastActivityMs = Date.now();
    this.lastProactiveMs = Date.now();
    this.snoozeUntilMs = 0;
    this.sentToday = new Set();
    this.currentDayKey = this._dayKey();
    this.timer = null;
    this.tickBusy = false;
    this.eyeBreakSentForStretch = false;
    this.moveBreakSentForStretch = false;
    this.recentKeys = [];
    this.turnCounter = 0;
    this.lastAfkMs = 0;
    this.pendingAfkReturn = false;
    this.currentApp = '';
    this.currentAppSinceMs = Date.now();
    this.lastHabitSaveMs = Date.now();
  }

  _dayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  loadProfile() {
    let loaded = null;
    try {
      if (fs.existsSync(this.profilePath)) {
        loaded = JSON.parse(fs.readFileSync(this.profilePath, 'utf-8'));
      }
    } catch (_) {}

    const inferredLang = loaded
      ? normalizeLang(loaded.lang || (loaded.onboardingDone ? 'vi' : ''), this.defaultLocale)
      : normalizeLang('', this.defaultLocale);

    const base = {
      lang: inferredLang,
      botName: 'PATEEEZ',
      userName: '',
      persona: 'bua',
      selfRef: inferredLang === 'en' ? 'I' : 'tui',
      addressUser: 'bro',
      customPersonaNote: '',
      profession: inferredLang === 'en' ? 'General' : 'Tổng hợp',
      onboardingDone: false,
      talkIntervalSec: 300,
      aiNewsEnabled: false,
      schedule: {
        greetingsEnabled: true,
        workStartHour: 8,
        workStartMinute: 30,
        lunchHour: 12,
        lunchMinute: 0,
        eveningHour: 18,
        eveningMinute: 0,
        nightHour: 20,
        lateNightHour: 23,
      },
      thresholds: { eyeBreakMin: 50, moveBreakMin: 120, idleResetMin: 5 },
      habits: { dismissedHours: [], frequentApps: {}, appMinutes: {}, totalSessions: 0, lastSeenDate: '' },
      notes: [],
      customReminders: [],
    };
    if (!loaded) return base;
    const persona = PERSONA_META[loaded.persona] ? loaded.persona : base.persona;
    return {
      ...base,
      ...loaded,
      lang: inferredLang,
      botName: String(loaded.botName || base.botName).trim().slice(0, 28) || 'PATEEEZ',
      userName: String(loaded.userName || '').trim().slice(0, 32),
      persona,
      selfRef: String(loaded.selfRef || base.selfRef).trim().slice(0, 18) || base.selfRef,
      addressUser: String(loaded.addressUser || base.addressUser).trim().slice(0, 24) || 'bro',
      customPersonaNote: String(loaded.customPersonaNote || '').trim().slice(0, 180),
      talkIntervalSec: clamp(Number(loaded.talkIntervalSec || base.talkIntervalSec), 5, 3600),
      aiNewsEnabled: Boolean(loaded.aiNewsEnabled),
      schedule: { ...base.schedule, ...(loaded.schedule || {}) },
      thresholds: { ...base.thresholds, ...(loaded.thresholds || {}) },
      habits: { ...base.habits, ...(loaded.habits || {}) },
      notes: Array.isArray(loaded.notes) ? loaded.notes : [],
      customReminders: Array.isArray(loaded.customReminders) ? loaded.customReminders : [],
    };
  }

  saveProfile() {
    this.profile.updated = new Date().toISOString();
    try {
      fs.mkdirSync(path.dirname(this.profilePath), { recursive: true });
      fs.writeFileSync(this.profilePath, JSON.stringify(this.profile, null, 2), 'utf-8');
    } catch (_) {}
  }

  setTalkIntervalSec(sec) {
    this.profile.talkIntervalSec = clamp(Math.round(Number(sec) || 300), 5, 3600);
    this.saveProfile();
    return this.profile.talkIntervalSec;
  }

  noteUserActivity() {
    const now = Date.now();
    const gapMs = now - this.lastActivityMs;
    const idleResetMs = (this.profile?.thresholds?.idleResetMin || 5) * 60000;
    if (gapMs > idleResetMs) {
      if (gapMs >= 10 * 60000) {
        this.lastAfkMs = gapMs;
        this.pendingAfkReturn = true;
      }
      this.activeSinceMs = now;
      this.eyeBreakSentForStretch = false;
      this.moveBreakSentForStretch = false;
    }
    this.lastActivityMs = now;
  }

  noteActiveApp(appName) {
    const clean = String(appName || '').trim();
    const now = Date.now();
    if (!clean) return;
    if (this.currentApp && this.currentApp !== clean) {
      this.currentApp = clean;
      this.currentAppSinceMs = now;
    } else if (!this.currentApp) {
      this.currentApp = clean;
      this.currentAppSinceMs = now;
    }
    if (!this.profile.habits) this.profile.habits = { appMinutes: {} };
    if (!this.profile.habits.appMinutes) this.profile.habits.appMinutes = {};
    // Accumulate ~1 minute increments every ~60s to learn the user's true daily app habits
    if (now - this.lastHabitSaveMs >= 60000) {
      this.lastHabitSaveMs = now;
      this.profile.habits.appMinutes[clean] = (this.profile.habits.appMinutes[clean] || 0) + 1;
      const today = this._dayKey();
      if (this.profile.habits.lastSeenDate !== today) {
        this.profile.habits.lastSeenDate = today;
        this.profile.habits.totalSessions = (this.profile.habits.totalSessions || 0) + 1;
      }
      this.saveProfile();
    }
  }

  getTopHabitApp() {
    const map = this.profile?.habits?.appMinutes || {};
    let best = '';
    let maxMin = 0;
    for (const [k, v] of Object.entries(map)) {
      if (v > maxMin) { maxMin = v; best = k; }
    }
    return best;
  }

  getLolLobbyLine() {
    const { lang, userCall, selfRef, selfCap } = getIdentity(this.profile);
    const p = this.profile.persona || 'bua';
    if (lang === 'en') {
      const en = {
        bua: `Summoner's Rift calling, ${userCall}! Flashing Yasuo Tornado & Mastery 7 for good luck — don't hit the 0/10 power spike, I'll stealth once the match loads!`,
        jarvis: `League of Legends client detected, ${userCall}. Entering tactical stealth on match start; live champion & KDA review armed.`,
        chill: `Time for a League match, ${userCall}! Have fun on the Rift — I'll stay quiet during the match and cheer after.`,
        tsundere: `Oh, opening League again, ${userCall}?! Fine, lock in your best champ — I'll hide in-game and grade your KDA after!`,
        thangthan: `League client active, ${userCall}. Play smart, watch the minimap — I'll stay invisible in-game and review stats after.`,
        genz: `Summoner's Rift time ${userCall}!! Hasagi Tornado & Mastery 7 activated — go drop a Pentakill!`,
      };
      return en[p] || en.bua;
    }
    const vi = {
      bua: `Lên kèo Liên Minh rồi hả ${userCall}! ${selfCap} múa Bão Kiếm Yasuo + nháy Thông Thạo 7 lấy vía nè — vào trận ${selfRef} tàng hình liền, cấm đạt ngưỡng sức mạnh 0/10 nha!`,
      jarvis: `Đã nhận diện sảnh Liên Minh Huyền Thoại, ${userCall}. ${selfCap} sẽ tự ẩn khi vào trận và sẵn sàng đọc chỉ số tướng + KDA sau ván đấu.`,
      chill: `Làm một ván Liên Minh thư giãn nha ${userCall}! Vào trận ${selfRef} đứng im không làm phiền đâu, chúc ${userCall} đánh mượt tay.`,
      tsundere: `Lại bật Liên Minh rồi đấy à ${userCall}?! Khóa tướng cho tử tế nha — vào trận ${selfRef} ẩn đi, hết ván ${selfRef} chấm điểm KDA đấy!`,
      thangthan: `Mở Liên Minh rồi hả ${userCall}. Nhớ cắm mắt soi map kỹ vào — trong trận ${selfRef} ẩn hoàn toàn, hết trận ra tổng kết.`,
      genz: `Summoner's Rift vẫy gọi rồi ${userCall} ơiii!! Hasagi lốc xoáy + Thông Thạo 7 lên sóng lấy hên — vô trận quẩy cháy làm pha Pentakill nha!`,
    };
    return vi[p] || vi.bua;
  }

  getLolLiveAltTabLine(lolStats) {
    const { lang, userCall, selfRef } = getIdentity(this.profile);
    const champ = lolStats?.champion || 'League';
    const kda = `${lolStats?.kills || 0}/${lolStats?.deaths || 0}/${lolStats?.assists || 0}`;
    const isYasuo = /yasuo/i.test(champ);
    if (lang === 'en') {
      if (isYasuo && (lolStats?.deaths || 0) >= 6) {
        return `Alt-tabbed on **Yasuo** (${kda})?! Approaching the legendary 0/10 power spike, ${userCall} — get back to lane!`;
      }
      return `Caught you alt-tabbing mid-match on **${champ}** (${kda}, ${lolStats?.cs || 0} CS), ${userCall}! Need a quick build tip?`;
    }
    if (isYasuo && (lolStats?.deaths || 0) >= 6) {
      return `Đang cầm **Yasuo** (${kda}) mà Alt-Tab ra ngoài hả ${userCall}?! Sắp chạm ngưỡng sức mạnh 0/10 rồi kìa, quay lại múa Hasagi lẹ!`;
    }
    return `Bắt quả tang Alt-Tab giữa trận **${champ}** (KDA ${kda} · ${lolStats?.cs || 0} CS) nha ${userCall}! Cần ${selfRef} soi cách lên đồ khắc chế không?`;
  }

  getGamingLauncherLine(launcherName = 'Game') {
    const { lang, userCall, selfRef } = getIdentity(this.profile);
    if (lang === 'en') {
      return `Switching to **${launcherName}** gaming mode, ${userCall}! I'll stay 100% hidden once you're in-match and cheer you on afterward.`;
    }
    return `Chuyển sang chế độ chơi game (**${launcherName}**) rồi nè ${userCall}! Vào trận ${selfRef} tự ẩn tuyệt đối không che màn hình, hết trận ra đánh giá cùng ${userCall} nha!`;
  }

  snooze(minutes = 60) {
    this.snoozeUntilMs = Date.now() + minutes * 60000;
    this.saveProfile();
  }

  addNote(text) {
    this.profile.notes = this.profile.notes || [];
    this.profile.notes.push(String(text).trim());
    if (this.profile.notes.length > 40) this.profile.notes = this.profile.notes.slice(-40);
    this.saveProfile();
  }

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this._tick().catch(() => {}), 1000);
    if (this.aiNews && this.profile.aiNewsEnabled) {
      setTimeout(() => this.aiNews.refresh(false).catch(() => {}), 6000);
    }
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  getShakenLine() {
    const { lang, selfRef, selfCap, userCall, botName } = getIdentity(this.profile);
    const p = this.profile.persona || 'bua';
    if (lang === 'en') {
      const en = {
        bua: `Whoa easy on the wrist, ${userCall}! I'm ${botName}, not a boba shaker — my stars are getting dizzy!`,
        jarvis: `Inertial sensors report excessive G-force, ${userCall}. Recommend gentler cursor handling.`,
        chill: `Easy there ${userCall}, spinning that fast is making me a little dizzy...`,
        tsundere: `Hey ${userCall}! Stop shaking me like that! My stars are spinning... hmph!`,
        thangthan: `Stop shaking me, ${userCall}. Zero productivity gain, 100% dizziness.`,
        genz: `Whoaaa ${userCall} full rollercoaster mode!! Dizzy as heck but kinda fun ngl!`,
      };
      return en[p] || en.bua;
    }
    const map = {
      bua: `Ê ${userCall}, lắc nhẹ cái tay lại giùm! ${selfCap} là ${botName} chứ có phải bình lắc trà sữa đâu, rớt hết sao giờ!`,
      jarvis: `Cảm biến quán tính báo rung lắc quá ngưỡng, ${userCall}. Đề nghị thao tác nhẹ tay để ${selfRef} giữ ổn định quỹ đạo.`,
      chill: `Ui từ từ thôi ${userCall} ơi, lắc nhanh quá ${selfRef} hơi chóng mặt một xíu rồi nè...`,
      tsundere: `Này ${userCall}! Lắc cái gì mà mạnh thế hả?! Chóng hết cả mặt rồi đây này, dừng lại ngay đi... hừ!`,
      thangthan: `Dừng lắc đi ${userCall}. Hành động này không tăng hiệu suất làm việc mà chỉ làm ${selfRef} chóng mặt thôi.`,
      genz: `Ối giồi ôi ${userCall} ơi quay cuồng như đi tàu lượn luôn! Chóng mặt quá nhưng mà vui phết á!`,
    };
    return map[p] || map.bua;
  }

  getRestTugLine() {
    const { lang, selfRef, selfCap, userCall } = getIdentity(this.profile);
    const p = this.profile.persona || 'bua';
    if (lang === 'en') {
      const en = {
        bua: `Freeze, ${userCall}! I just tugged your cursor away — look far for 20s and stretch your shoulders before I hand it back!`,
        jarvis: `I have momentarily parked your cursor, ${userCall}. Recommend a 20-second visual reset and posture stretch.`,
        chill: `Borrowing your cursor for a second, ${userCall}. Take a deep breath, rest your eyes, then we continue.`,
        tsundere: `Hands off the mouse, ${userCall}! Did I really have to drag your cursor myself so you'd take a 1-minute break?!`,
        thangthan: `Pause right now, ${userCall}. Pushing tired eyes tanks your output. Stand up and grab water for 2 minutes.`,
        genz: `Recharge check, ${userCall}!! Tugged your mouse so you can stretch for 20s and come back twice as sharp!`,
      };
      return en[p] || en.bua;
    }
    const map = {
      bua: `Đứng im! ${selfCap} vừa túm cổ con chuột của ${userCall} kéo ra khỏi màn hình rồi — nghỉ mắt 20 giây đứng dậy vươn vai đi rồi ${selfRef} trả chuột cho!`,
      jarvis: `${selfCap} đã tạm thời dịch chuyển con trỏ chuột của ${userCall}. Đề xuất nghỉ mắt 20 giây và thả lỏng cổ vai trước khi tiếp tục.`,
      chill: `${selfCap} mượn nhẹ con chuột một chút nhé ${userCall}. Nhìn ra xa hít một hơi thật sâu cho dịu mắt rồi mình làm tiếp nha.`,
      tsundere: `Dừng tay ngay ${userCall}! ${selfCap} phải đích thân ra kéo chuột lại mới chịu nghỉ à? Nghỉ 1 phút ngay không ${selfRef} giận thật đấy!`,
      thangthan: `Tạm dừng đi ${userCall}. Cố dí mắt thêm lúc này năng suất tụt dốc thôi. Đứng dậy uống nước 2 phút rồi quay lại xử lý tiếp.`,
      genz: `Tới giờ nạp pin rồi ${userCall} ơiii! ${selfCap} kéo nhẹ chuột lại cho ${userCall} vươn vai cái nè, nghỉ xíu quay lại chiến cháy gấp đôi!`,
    };
    return map[p] || map.bua;
  }

  getPersonaPreviewSample() {
    const { lang, botName, selfRef, selfCap, userCall, userCallCap } = getIdentity(this.profile);
    const p = this.profile.persona || 'bua';
    if (lang === 'en') {
      const en = {
        bua: { state: 'wink', text: `Yo ${userCall}! I'm **${botName}** in Witty Bestie mode. Highlight any text and hit \`Alt+Q\` for 0.3s translation, or throw your toughest tasks at me!` },
        jarvis: { state: 'proud', text: `**${botName}** protocol synchronized. Ready to assist you with maximum precision and speed, ${userCall}.` },
        chill: { state: 'love', text: `Hi ${userCall}, I'm **${botName}**. Whenever work feels heavy or you need a quick hand, I'm floating right beside you.` },
        tsundere: { state: 'angry', text: `Hmph, so I'm **${botName}** and I'm calling you "${userCall}" now! Don't overwork me... though if you ask nicely, I'll handle anything.` },
        thangthan: { state: 'proud', text: `All set, ${userCall}. I'm **${botName}** — zero fluff, straight answers, fast execution. Drop your task whenever ready.` },
        genz: { state: 'spark', text: `Let's gooo ${userCall}!! **${botName}** is live at 200% energy — which deadline are we demolishing first?!` },
      };
      return en[p] || en.bua;
    }
    const map = {
      bua: {
        state: 'wink',
        text: `Ê ${userCall}! ${selfCap} là **${botName}** hệ Bựa duyên đây. Từ giờ ${selfRef} gọi là "${userCall}", xưng "${selfRef}" — có kèo gì khó cứ quăng qua ${selfRef} gánh cho!`,
      },
      jarvis: {
        state: 'proud',
        text: `Hệ thống **${botName}** đã đồng bộ xong giao thức. ${selfCap} sẵn sàng hỗ trợ ${userCall} với độ chính xác và tốc độ tối ưu nhất.`,
      },
      chill: {
        state: 'love',
        text: `Chào ${userCall}, ${selfRef} là **${botName}** nè. Hôm nay có mệt hay cần gì cứ gọi ${selfRef} bất cứ lúc nào nhé, ${selfRef} luôn ở cạnh.`,
      },
      tsundere: {
        state: 'angry',
        text: `Hừ, chốt tên **${botName}** với gọi là "${userCall}" rồi đấy nhé! Đừng có suốt ngày sai vặt ${selfRef} quá đáng... à mà cần gì thì cứ hỏi đi, ${selfRef} giúp cho.`,
      },
      thangthan: {
        state: 'proud',
        text: `${userCallCap} chốt xong rồi chứ? ${selfCap} là **${botName}**. Nói thẳng làm thật, không thảo mai vòng vo — có việc gì cứ ném thẳng vào đây.`,
      },
      genz: {
        state: 'spark',
        text: `Hello ${userCall}!! **${botName}** lên sóng cực cháy luôn nè! Xưng "${selfRef}" gọi "${userCall}" nghe over hợp, hôm nay mình càn quét deadline nào trước đây?!`,
      },
    };
    return map[p] || map.bua;
  }

  async _tryWittyLine(fallbackText, situation) {
    if ((this.profile.talkIntervalSec || 300) < 25 || !this.askQuickLine) return fallbackText;
    try {
      const sys = buildPersonaSystemPrompt(this.profile, [], { bubbleReply: true });
      const isEn = normalizeLang(this.profile.lang) === 'en';
      const prompt = isEn
        ? `${sys}Write EXACTLY 1 short English sentence (max 22 words) for this moment: ${situation}. No quotes or emojis.`
        : `${sys}Viết ĐÚNG 1 câu ngắn tiếng Việt (tối đa 24 từ) cho tình huống: ${situation}. Không dùng ngoặc kép hay emoji.`;
      const line = await this.askQuickLine(prompt);
      if (line && line.length >= 12 && line.length <= 185) return line;
    } catch (_) {}
    return fallbackText;
  }

  async triggerAiNews() {
    if (!this.aiNews) return null;
    const item = await this.aiNews.getNextUnannounced({ markAnnounced: true });
    if (!item) return null;
    const { lang, selfRef, userCall, botUpper } = getIdentity(this.profile);
    const isEn = lang === 'en';
    const p = this.profile.persona || 'bua';
    const introMap = isEn
      ? {
          bua: `Yo ${userCall}, fresh AI drop from ${item.source}:`,
          jarvis: `AI intelligence brief from ${item.source}, ${userCall}:`,
          chill: `An interesting new AI story from ${item.source} for you, ${userCall}:`,
          tsundere: `Not like I was scouting news just for you, ${userCall}, but check ${item.source}:`,
          thangthan: `Top AI update worth reading on ${item.source}, ${userCall}:`,
          genz: `Hot off the press on ${item.source}, ${userCall}!!`,
        }
      : {
          bua: `Ê ${userCall}, làng AI vừa có biến cực mặn bên ${item.source} nè:`,
          jarvis: `Báo cáo nhanh cho ${userCall} — cập nhật AI đáng chú ý từ ${item.source}:`,
          chill: `Một tin AI mới khá hay hôm nay gửi ${userCall} xem thư giãn (${item.source}):`,
          tsundere: `Không phải ${selfRef} rảnh đi hóng hớt hộ ${userCall} đâu nhé, tin AI mới từ ${item.source} đây:`,
          thangthan: `Tin AI đáng xem nhất lúc này từ ${item.source}, ${userCall} lướt nhanh đi:`,
          genz: `Nóng hổi luôn ${userCall} ơiii! Bên ${item.source} vừa thả bom tin AI cực cháy:`,
        };
    const fallback = `${introMap[p] || introMap.bua} ${item.title}`;
    const text = await this._tryWittyLine(fallback, `${item.title} (${item.source})`);

    this.lastProactiveMs = Date.now();
    const payload = {
      kind: 'ai_news',
      badge: `${botUpper} · AI RADAR (${item.source.toUpperCase()})`,
      state: 'idea',
      text,
      url: item.url,
      urlLabel: isEn ? 'Read ↗' : 'Đọc tin ↗',
      proactive: true,
    };
    this.onProactiveMessage(payload);
    return { ok: true, ...payload };
  }

  _pickBanterPool(appHint = '') {
    const { lang, botName, botUpper, selfRef, selfCap, userCall, userCallCap } = getIdentity(this.profile);
    const p = this.profile.persona || 'bua';
    const hr = new Date().getHours();
    const day = new Date().getDay();
    const isWeekend = day === 0 || day === 6;
    const appStayMin = Math.round((Date.now() - (this.currentAppSinceMs || Date.now())) / 60000);
    const topHabit = this.getTopHabitApp();

    if (lang === 'en') {
      const enPools = {
        bua: [
          { id: 'eb1', badge: `${botUpper} · POSTURE`, state: 'smirk', fallback: `Yo ${userCall}, un-shrimp your spine right now before your back files for divorce!` },
          { id: 'eb2', badge: `${botUpper} · HYDRATE`, state: 'coffee', fallback: `Looking sharp ${userCall}, except you haven't sipped water in ages. Grab a drink!` },
          { id: 'eb3', badge: `${botUpper} · CTRL+S`, state: 'sweat', fallback: `Hit Ctrl+S right now, ${userCall}! Don't let a random crash turn today into a tragedy.` },
          { id: 'eb4', badge: `${botUpper} · VIBE CHECK`, state: 'proud', fallback: `Just checking if you're shipping or doomscrolling, ${userCall}. Solid pace — keep rolling!` },
          { id: 'eb5', badge: `${botUpper} · WRIST CARE`, state: 'hand', fallback: `Roll your wrists for 10 seconds, ${userCall} — mouse hand deserves a pit stop too!` },
          { id: 'eb6', badge: `${botUpper} · BLINK CHECK`, state: 'peek_cursor', fallback: `Blink 5 slow times, ${userCall}! Your eyes aren't laser projectors, give 'em a break.` },
          { id: 'eb7', badge: `${botUpper} · MOOD`, state: 'laugh', fallback: `Fun fact: stepping back 30 seconds solves 80% of stubborn bugs and design blocks, ${userCall}.` },
          { id: 'eb8', badge: `${botUpper} · MUSIC`, state: 'music', fallback: `Too quiet in here, ${userCall}? Queue a lo-fi track so your brain stays in flow!` },
        ],
        jarvis: [
          { id: 'ej1', badge: `${botUpper} · JARVIS`, state: 'proud', fallback: `Work cadence looks sharp, ${userCall}. Press Alt+Space whenever you need rapid analysis or translation.` },
          { id: 'ej2', badge: `${botUpper} · BACKUP`, state: 'compass', fallback: `Routine reminder to press Ctrl+S and safeguard your active progress, ${userCall}.` },
          { id: 'ej3', badge: `${botUpper} · ERGONOMICS`, state: 'coffee', fallback: `A quick sip of water and a 15-second wrist relax will keep your cognitive throughput high, ${userCall}.` },
          { id: 'ej4', badge: `${botUpper} · FOCUS`, state: 'calculating', fallback: `Focus telemetry steady, ${userCall}. Shall we clear any pending micro-tasks?` },
          { id: 'ej5', badge: `${botUpper} · VISION`, state: 'scanning', fallback: `Recommend glancing 20 feet away for 15 seconds to reset visual accommodation, ${userCall}.` },
        ],
        chill: [
          { id: 'ec1', badge: `${botUpper} · BREATHE`, state: 'smile', fallback: `Take one slow breath and drop your shoulders, ${userCall}. You're making steady progress.` },
          { id: 'ec2', badge: `${botUpper} · CARE`, state: 'coffee', fallback: `Have a sip of warm tea or water, ${userCall}. Clear mind, smooth ideas.` },
          { id: 'ec3', badge: `${botUpper} · CHEER`, state: 'uwu_gaze', fallback: `You're doing better than you think today, ${userCall}. One calm step at a time.` },
          { id: 'ec4', badge: `${botUpper} · REST`, state: 'cat', fallback: `Unclench your jaw and relax your fingers for 10 seconds, ${userCall}.` },
        ],
        tsundere: [
          { id: 'et1', badge: `${botUpper} · HMPH`, state: 'shy_peek', fallback: `Not that I'm worried about you, ${userCall}, your slouching just looks terrible — sit up straight!` },
          { id: 'et2', badge: `${botUpper} · SAVE IT`, state: 'angry', fallback: `Press Ctrl+S right now, ${userCall}! Don't come crying to me if you lose unsaved work!` },
          { id: 'et3', badge: `${botUpper} · WATER`, state: 'wink', fallback: `Drink some water already, ${userCall}! Don't make me remind you twice... hmph!` },
          { id: 'et4', badge: `${botUpper} · GOOD JOB`, state: 'proud', fallback: `Hmph, you're actually making solid progress today, ${userCall}. Don't let it go to your head!` },
        ],
        thangthan: [
          { id: 'es1', badge: `${botUpper} · FOCUS`, state: 'calculating', fallback: `Quick check, ${userCall}: are you working on the highest-leverage task right now, or side-questing?` },
          { id: 'es2', badge: `${botUpper} · SAVE`, state: 'sweat', fallback: `Hit Ctrl+S now, ${userCall}. Unsaved work is a preventable risk.` },
          { id: 'es3', badge: `${botUpper} · POSTURE`, state: 'proud', fallback: `Straighten your back and drink water, ${userCall}. Fatigue causes avoidable mistakes.` },
        ],
        genz: [
          { id: 'eg1', badge: `${botUpper} · LOCKED IN`, state: 'spark', fallback: `Your focus aura today is unreal, ${userCall}!! Sip some water and keep cooking!` },
          { id: 'eg2', badge: `${botUpper} · SAVE CHECK`, state: 'sweat', fallback: `Quick Ctrl+S check, ${userCall}! Protect those gains!` },
          { id: 'eg3', badge: `${botUpper} · HYPE`, state: 'laugh', fallback: `Look at you crushing it, ${userCall}! Need a quick brainstorm? Hit Alt+Space!` },
        ],
      };
      const baseEn = [...(enPools[p] || enPools.bua)];
      if (appHint) {
        baseEn.unshift({
          id: `e_app_${appHint}`,
          badge: `${botUpper} · ${appHint.toUpperCase()}`,
          state: ['AutoCAD', 'SketchUp', 'Rhino', 'Revit', 'Blender'].includes(appHint) ? 'compass' : appHint === 'VS Code' ? 'calculating' : 'peek_cursor',
          fallback: appStayMin >= 25
            ? `${appStayMin} min deep in ${appHint}, ${userCall}! Save your file and stretch your wrists for 15s.`
            : `Deep in ${appHint}, ${userCall}? Hit Alt+S anytime to snip a region for me to inspect!`,
        });
      }
      if (isWeekend) {
        baseEn.push({ id: 'e_wknd', badge: `${botUpper} · WEEKEND`, state: 'cat', fallback: `Weekend check-in, ${userCall}! Hope you're balancing passion projects with real rest.` });
      }
      if (hr >= 14 && hr <= 16) {
        baseEn.push({ id: 'e_aft', badge: `${botUpper} · AFTERNOON`, state: 'coffee', fallback: `Afternoon slump window, ${userCall} — cold water or a 60s stretch works better than doomscrolling!` });
      }
      if (this.getSilentSeeds) {
        const extra = this.getSilentSeeds(botUpper) || [];
        if (extra.length) baseEn.push(...extra);
      }
      return baseEn;
    }

    // Rich context-aware Vietnamese banter pools tailored per persona + live app + time-of-day + habits!
    const personaPools = {
      bua: [
        { id: 'b1', badge: `${botUpper} · CỘT SỐNG`, state: 'smirk', fallback: `Ê ${userCall}, ngồi cong lưng như con tôm luộc thêm 5 phút nữa là cột sống đòi ly hôn đấy. Thẳng lưng lên coi!` },
        { id: 'b2', badge: `${botUpper} · KHÔ MỒM`, state: 'coffee', fallback: `Trông vẫn phong độ đó ${userCall}, mỗi tội lười uống nước. Làm ngụm nước đi không ${selfRef} mách bác sĩ.` },
        { id: 'b3', badge: `${botUpper} · GIẢI NGHIỆP`, state: 'proud', fallback: `Nhìn mặt ${userCall} căng như dây đàn thế? Nghỉ mắt 15 giây ngắm ${selfRef} đeo kính râm giải nghiệp chút đi.` },
        { id: 'b4', badge: `${botUpper} · CTRL+S`, state: 'sweat', fallback: `Bấm Ctrl+S ngay đi ${userCall}! Đừng để máy nó dỗi tắt phụt phát lại ngồi nhìn trần nhà suy ngẫm cuộc đời.` },
        { id: 'b5', badge: `${botUpper} · SOI KÈO`, state: 'peek_cursor', fallback: `${selfCap} vừa ngó qua check xem ${userCall} đang làm việc thật hay mở tab chơi lén. Ổn áp đấy, tiếp tục phát huy!` },
        { id: 'b6', badge: `${botUpper} · LÊN NHẠC`, state: 'music', fallback: `Yên ắng quá thấy hơi rờn rợn không ${userCall}? Mở miếng nhạc nhẹ cho não đỡ đóng mạng nhện đi.` },
        { id: 'b7', badge: `${botUpper} · CỔ TAY`, state: 'hand', fallback: `Xoay nhẹ hai cổ tay 10 giây đi ${userCall}, cầm chuột từ nãy tới giờ tay nó sắp biểu tình rồi kìa!` },
        { id: 'b8', badge: `${botUpper} · CHỚP MẮT`, state: 'shock', fallback: `Nãy giờ ${userCall} có chớp mắt không đấy?! Nhắm chặt mắt 3 giây rồi nhìn ra cửa sổ cái cho đỡ cay mắt coi.` },
        { id: 'b9', badge: `${botUpper} · TỐC ĐỘ`, state: 'spark', fallback: `Hôm nay nhịp làm việc của ${userCall} cháy đấy! Chốt xong đầu việc này tự thưởng ly gì mát mát nha.` },
        { id: 'b10', badge: `${botUpper} · TÂM SỰ`, state: 'wink', fallback: `Đang bí ý tưởng hay kẹt đoạn nào cứ quăng sang ${selfRef}, hai cái đầu vẫn hơn một cái đầu đang thiếu ngủ nha ${userCall}!` },
        { id: 'b11', badge: `${botUpper} · MÈO CON`, state: 'cat', fallback: `Meow~ hóa thành mèo sao qua dụi đầu thăm ${userCall} xíu cho đỡ căng thẳng nè, làm việc vui vẻ nha!` },
        { id: 'b12', badge: `${botUpper} · HÚ HỒN`, state: 'laugh', fallback: `Vừa nãy tưởng ${userCall} quên lưu file làm ${selfRef} giật mình luôn đó! Check nhẹ Ctrl+S phát cho chắc kèo nha.` },
      ],
      chill: [
        { id: 'c1', badge: `${botUpper} · NHỊP THỞ`, state: 'smile', fallback: `Hít một hơi thật sâu rồi thả lỏng hai vai nhé ${userCall}. Mọi việc rồi sẽ đâu vào đấy thôi.` },
        { id: 'c2', badge: `${botUpper} · CHĂM SÓC`, state: 'coffee', fallback: `Uống một ngụm nước ấm hoặc trà nhẹ đi ${userCall}, cơ thể dễ chịu thì ý tưởng cũng tự nhiên chảy mượt hơn.` },
        { id: 'c3', badge: `${botUpper} · ĐỘNG VIÊN`, state: 'love', fallback: `${userCallCap} đang làm tốt hơn mình nghĩ rất nhiều đấy. Cứ đi từng bước chậm mà chắc nhé, ${selfRef} luôn ở đây.` },
        { id: 'c4', badge: `${botUpper} · NGHỈ MẮT`, state: 'uwu_gaze', fallback: `Chớp mắt chậm vài cái rồi nhìn ra xa một chút nhé ${userCall}, thả lỏng đôi mắt êm dịu lại nào.` },
        { id: 'c5', badge: `${botUpper} · LƯU FILE`, state: 'cat', fallback: `Meow~ nhắc nhỏ nhẹ nè ${userCall}: bấm Ctrl+S một cái cho yên tâm nhé.` },
      ],
      tsundere: [
        { id: 't1', badge: `${botUpper} · HỪM`, state: 'shy_peek', fallback: `Không phải ${selfRef} lo cho ${userCall} đâu nhé, chỉ là ngồi gù lưng trông chán lắm — ngồi thẳng lên đi!` },
        { id: 't2', badge: `${botUpper} · NHẮC ĐẤY`, state: 'angry', fallback: `Nhớ bấm Ctrl+S đi ${userCall}! Lát mất file đừng quay sang than thở với ${selfRef}, ${selfRef} không làm lại hộ đâu... à mà có khi vẫn giúp.` },
        { id: 't3', badge: `${botUpper} · UỐNG NƯỚC`, state: 'coffee', fallback: `Uống nước vào đi ${userCall}! Đừng bắt ${selfRef} phải bay tận đây nhắc mấy chuyện cơ bản này nữa... hừ.` },
        { id: 't4', badge: `${botUpper} · KHEN NHẸ`, state: 'wink', fallback: `Hừm, hôm nay thấy ${userCall} tập trung ra phết đấy. Cũng gọi là tạm được... tiếp tục phát huy đi!` },
        { id: 't5', badge: `${botUpper} · THẢ LỎNG`, state: 'hand', fallback: `Xoay cổ vai gáy đi ${userCall}! Làm cố quá lát đau vai lại kêu trời, phiền lắm đấy!` },
      ],
      thangthan: [
        { id: 's1', badge: `${botUpper} · CTRL+S`, state: 'sweat', fallback: `Nhắc thẳng một câu thôi ${userCall}: bấm Ctrl+S ngay bây giờ đi, mất file thì không ai cứu được đâu.` },
        { id: 's2', badge: `${botUpper} · HIỆU SUẤT`, state: 'calculating', fallback: `Tư thế ngồi đang gù rồi đó ${userCall}. Chỉnh lưng thẳng + uống ngụm nước nếu muốn giữ đầu óc tỉnh táo thêm 2 tiếng nữa.` },
        { id: 's3', badge: `${botUpper} · TẬP TRUNG`, state: 'proud', fallback: `Đang làm đúng việc quan trọng nhất chưa ${userCall}, hay lại bị phân tâm sang mấy thứ lặt vặt rồi?` },
        { id: 's4', badge: `${botUpper} · NHỊP NGHỈ`, state: 'yawn', fallback: `Làm quá đà không giúp nhanh hơn đâu ${userCall}. Dừng 30 giây nhìn ra xa để não đỡ đơ.` },
        { id: 's5', badge: `${botUpper} · TỐI ƯU`, state: 'idea', fallback: `Đoạn nào lặp đi lặp lại mất thời gian thì ném sang ${selfRef} xử lý hoặc tự động hóa bớt đi ${userCall}.` },
      ],
      genz: [
        { id: 'g1', badge: `${botUpper} · CHÁY QUÁ`, state: 'spark', fallback: `Ê ${userCall} ơiii, vibe làm việc hôm nay đỉnh nóc kịch trần luôn á! Nhớ làm ngụm nước giữ phong độ nha!` },
        { id: 'g2', badge: `${botUpper} · CHỐT CTRL+S`, state: 'sweat', fallback: `Ctrl+S liền tay đi ${userCall} ơi, đừng để mất công sức là tiếc đứt ruột luôn đó!` },
        { id: 'g3', badge: `${botUpper} · HỎI LIỀN`, state: 'idea', fallback: `Đang bí chỗ nào cứ nhấn Alt+Space gọi ${botName} liền nha ${userCall}, ${selfRef} sẵn sàng brainstorm cháy máy cùng ${userCall}!` },
        { id: 'g4', badge: `${botUpper} · NẠP MANA`, state: 'laugh', fallback: `Vươn vai phát cho giãn xương cốt nào ${userCall} ơiii, ngồi lâu hóa thạch luôn bây giờ!` },
        { id: 'g5', badge: `${botUpper} · CỔ VŨ`, state: 'proud', fallback: `Slay quá ${userCall} ơi! Cứ giữ tốc độ này là hôm nay về đích sớm đi chill luôn!` },
      ],
      jarvis: [
        { id: 'j1', badge: `${botUpper} · JARVIS`, state: 'proud', fallback: `Nhịp làm việc hiện tại của ${userCall} rất sắc nét. Cần ${selfRef} đảm nhận phần tra cứu hay phân tích nào không?` },
        { id: 'j2', badge: `${botUpper} · BẢO TOÀN`, state: 'sweat', fallback: `Đề xuất ${userCall} thực hiện Ctrl+S định kỳ nhằm bảo toàn tuyệt đối tiến độ công việc.` },
        { id: 'j3', badge: `${botUpper} · HIỆU SUẤT`, state: 'coffee', fallback: `Gợi ý tối ưu: một ngụm nước mát và thả lỏng cổ tay 15 giây sẽ duy trì hiệu suất tập trung cao nhất cho ${userCall}.` },
        { id: 'j4', badge: `${botUpper} · THỊ LỰC`, state: 'scanning', fallback: `Khuyến nghị ${userCall} đưa mắt nhìn xa 6 mét trong 20 giây để giảm mỏi cơ điều tiết.` },
        { id: 'j5', badge: `${botUpper} · PHÂN TÍCH`, state: 'calculating', fallback: `Hệ thống đang sẵn sàng ở chế độ phản hồi nhanh. Chỉ cần Alt+S để khoanh vùng bất kỳ dữ liệu nào cần thẩm tra.` },
      ],
    };

    const pool = [...(personaPools[p] || personaPools.bua)];

    // Contextual habit & active-app triggers injected dynamically!
    if (['AutoCAD', 'SketchUp', 'Rhino', 'Revit', 'Blender'].includes(appHint)) {
      pool.unshift(
        { id: 'ctx_cad1', badge: `${botUpper} · ${appHint.toUpperCase()}`, state: 'compass', fallback: `Cày ${appHint} cháy máy thế ${userCall}, nhớ Ctrl+S liên tục kẻo Crash đứng sau lưng cười khẩy kìa!` },
        { id: 'ctx_cad2', badge: `${botUpper} · TỶ LỆ 3D/2D`, state: 'compass', fallback: `Dùng ${appHint}${appStayMin >= 15 ? ` được ${appStayMin} phút rồi` : ''} đó ${userCall} — zoom tổng thể check lại tỷ lệ & thả lỏng cổ tay chút nha!` }
      );
    } else if (appHint === 'VS Code') {
      pool.unshift(
        { id: 'ctx_code1', badge: `${botUpper} · DEV MODE`, state: 'calculating', fallback: `Code trên VS Code miệt mài thế ${userCall}! Đang dí bug thì đứng dậy uống ngụm nước 30 giây, hay tự "ngộ" ra cách fix lắm đấy.` },
        { id: 'ctx_code2', badge: `${botUpper} · GIT CHECK`, state: 'spark', fallback: `Đừng quên commit các thay đổi ổn rồi nha ${userCall} — cần review nhanh cứ Alt+Q đoạn code sang ${selfRef}!` }
      );
    } else if (['Chrome', 'Edge', 'Cốc Cốc'].includes(appHint)) {
      pool.unshift(
        { id: 'ctx_web1', badge: `${botUpper} · SOI TAB`, state: 'peek_cursor', fallback: `Mở lắm tab ${appHint} thế ${userCall}, thanh RAM nó sắp viết đơn xin nghỉ việc rồi kìa!` },
        { id: 'ctx_web2', badge: `${botUpper} · DỊCH 0.3S`, state: 'spark', fallback: `Đọc tài liệu tiếng Anh trên ${appHint} hả ${userCall}? Bôi đen rồi Alt+Q cái là ${selfRef} dịch 0.3 giây luôn nhé!` }
      );
    } else if (['Zalo', 'Discord', 'Slack'].includes(appHint)) {
      pool.unshift(
        { id: 'ctx_chat1', badge: `${botUpper} · TIN NHẮN`, state: 'wink', fallback: `Đang trao đổi trên ${appHint} hả ${userCall}? Cần ${selfRef} gợi ý câu trả lời khéo léo thì cứ bôi đen bấm Alt+Q nhé!` }
      );
    } else if (['Photoshop', 'Illustrator', 'Word', 'Excel', 'PowerPoint'].includes(appHint)) {
      pool.unshift(
        { id: 'ctx_off1', badge: `${botUpper} · ${appHint.toUpperCase()}`, state: 'idea', fallback: `Đang xử lý hồ sơ trên ${appHint} hả ${userCall}? Nhớ lưu file định kỳ và nhấp ngụm nước nhé!` }
      );
    }

    // Time-of-day & weekend contextual spice
    if (isWeekend) {
      pool.push({
        id: 'ctx_wknd',
        badge: `${botUpper} · CUỐI TUẦN`,
        state: 'cat',
        fallback: appHint && ['AutoCAD', 'SketchUp', 'VS Code', 'Excel', 'Word'].includes(appHint)
          ? `Cuối tuần mà ${userCall} vẫn chăm chỉ cày ${appHint} luôn à? Đỉnh thật sự, nhưng nhớ dành thời gian xả hơi nữa nha!`
          : `Cuối tuần rồi chill thôi ${userCall} ơi! Hôm nay định chơi game, xem phim hay đi cà phê đâu đó không?`,
      });
    }
    if (hr >= 14 && hr <= 16) {
      pool.push({
        id: 'ctx_aft_slump',
        badge: `${botUpper} · CHỐNG BUỒN NGỦ`,
        state: 'coffee',
        fallback: `Khung giờ chiều dễ buồn ngủ nhất trong ngày tới rồi ${userCall} ơi — làm ngụm nước mát hoặc vươn vai phát cho tỉnh táo lại đi!`,
      });
    }
    if (topHabit && !appHint && Math.random() < 0.35) {
      pool.push({
        id: `ctx_habit_${topHabit}`,
        badge: `${botUpper} · THÓI QUEN`,
        state: 'smile',
        fallback: `Dạo này thấy ${userCall} gắn bó với **${topHabit}** nhiều nhất luôn đó — tiến độ mấy dự án dạo này ổn áp không ${userCall}?`,
      });
    }
    if (this.getSilentSeeds) {
      const extra = this.getSilentSeeds(botUpper) || [];
      if (extra.length) pool.push(...extra);
    }
    return pool;
  }

  _pickGamingBanterPool(gameState = {}) {
    const { lang, botUpper, selfRef, selfCap, userCall } = getIdentity(this.profile);
    const gName = String(gameState.gameName || 'Game').trim() || 'Game';
    const isLol = /league of legends/i.test(gName);
    const stats = gameState.lolStats || null;

    if (lang === 'en') {
      const enGame = [
        { id: 'gm_en_1', badge: `${botUpper} · GAMING`, state: 'smirk', fallback: `Firing up ${gName} right now, ${userCall}? Nothing to do today huh?` },
        { id: 'gm_en_2', badge: `${botUpper} · NO WORK?`, state: 'wink', fallback: `Wait ${userCall} — you sure there's zero work left today, or are we officially dodging tasks for ${gName}?` },
        { id: 'gm_en_3', badge: `${botUpper} · CHEER`, state: 'gaming', fallback: `Lock in, ${userCall}! I'm parked on the side monitor cheering for a highlight clip!` },
        { id: 'gm_en_4', badge: `${botUpper} · HYDRATE`, state: 'coffee', fallback: `Gamer check, ${userCall} — grab a sip of water between deaths so your mechanics stay crisp!` },
        { id: 'gm_en_5', badge: `${botUpper} · TILT CHECK`, state: 'lol_ping', fallback: `Teammates inting again, ${userCall}? Deep breath — keep the keyboard alive!` },
        { id: 'gm_en_6', badge: `${botUpper} · CARRY`, state: 'trophy', fallback: `This match is yours, ${userCall}! Don't greed under tower and bring home the win!` },
      ];
      return enGame;
    }

    const pool = [
      { id: 'gm_v1', badge: `${botUpper} · RẢNH QUÁ HA`, state: 'smirk', fallback: `Ê ${userCall}, bật **${gName}** giờ này... nay không có việc gì làm à?` },
      { id: 'gm_v2', badge: `${botUpper} · SOI KÈO`, state: 'wink', fallback: `Ủa ${userCall}, hôm nay xong hết việc rồi hay đang tạm "quên" deadline để vào chiến **${gName}** đấy?` },
      { id: 'gm_v3', badge: `${botUpper} · HỎI NHẸ`, state: 'peek_cursor', fallback: `Nay không có việc gì à ${userCall}? Thôi đã vào **${gName}** rồi thì đánh cho tới bến luôn nha!` },
      { id: 'gm_v4', badge: `${botUpper} · CỔ VŨ`, state: 'gaming', fallback: `${selfCap} né sang góc bên này ngồi cổ vũ ${userCall} chiến **${gName}** nha — làm quả highlight cháy máy coi!` },
      { id: 'gm_v5', badge: `${botUpper} · ĐỒNG ĐỘI`, state: 'lol_ping', fallback: `Đồng đội ván này ổn áp không ${userCall}, hay lại gặp đội hình "tấu hài" rồi? Bình tĩnh kẻo gãy phím nha!` },
      { id: 'gm_v6', badge: `${botUpper} · TÂM LÝ`, state: 'laugh', fallback: `Chơi **${gName}** giải trí thôi nha ${userCall}, đừng để tụt huyết áp — thắng thì gáy, thua thì ván sau lật kèo!` },
      { id: 'gm_v7', badge: `${botUpper} · NẠP NƯỚC`, state: 'coffee', fallback: `Cày **${gName}** hăng quá coi chừng khô họng đó ${userCall}, tranh thủ lúc chờ hồi sinh làm ngụm nước đi!` },
      { id: 'gm_v8', badge: `${botUpper} · GÁNH TEAM`, state: 'trophy', fallback: `Trận này cảm giác tay đang thơm đấy ${userCall}, giữ cái đầu lạnh là gánh trọn đội hình luôn!` },
      { id: 'gm_v9', badge: `${botUpper} · CÀ KHỊA`, state: 'smirk', fallback: `Đánh thắng thì nhớ khoe ${selfRef}, còn lỡ thua thì ${selfRef} mở chế độ chia buồn an ủi liền nha ${userCall}!` },
      { id: 'gm_v10', badge: `${botUpper} · CHILL GAME`, state: 'spark', fallback: `Nhìn ${userCall} try-hard **${gName}** mà ${selfRef} cũng thấy hừng hực luôn — quẩy mạnh tay lên nào!` },
    ];

    if (isLol) {
      pool.push(
        { id: 'gm_lol1', badge: `${botUpper} · LIÊN MINH`, state: 'yasuo_q', fallback: `Đang đánh rank hay ARAM thế ${userCall}? Pick tướng tủ đi, đừng khóa bài dị 0/10 rồi bảo tại rừng nha!` },
        { id: 'gm_lol2', badge: `${botUpper} · RỪNG ĐÂU`, state: 'lol_ping', fallback: `Ván này mà có kèo khó nhớ nhìn bản đồ nhỏ nha ${userCall}, đừng đẩy cao quá kẻo rừng bạn hỏi thăm!` },
        { id: 'gm_lol3', badge: `${botUpper} · PENTAKILL`, state: 'lol_mastery', fallback: `Kèo Liên Minh này làm quả Thông Thạo 7 với Pentakill cho ${selfRef} mở mang tầm mắt coi ${userCall}!` },
        { id: 'gm_lol4', badge: `${botUpper} · ĐỪNG THAM`, state: 'wink', fallback: `Thấy máu yếu đừng có băng trụ liều nha ${userCall}, ăn mục tiêu lớn rồi win gọn đẹp luôn!` }
      );
      if (stats?.champion) {
        const kda = `${stats.kills || 0}/${stats.deaths || 0}/${stats.assists || 0}`;
        pool.unshift({
          id: `gm_lol_live_${stats.champion}_${stats.deaths || 0}`,
          badge: `${botUpper} · ${String(stats.champion).toUpperCase()}`,
          state: (stats.deaths || 0) >= 6 ? 'lol_ping' : 'lol_mastery',
          fallback: (stats.deaths || 0) >= 6
            ? `Cầm **${stats.champion}** đang **${kda}** rồi đó ${userCall} — hít sâu farm lại đồ, lật kèo phút cuối mới ngầu!`
            : `Cầm **${stats.champion}** (${kda}) trông mượt phết đó ${userCall}! Tiếp tục giữ nhịp này là chốt hạ dễ luôn!`,
        });
      }
    }
    return pool;
  }

  async triggerScenario(kind, appHint = '') {
    const gameState = this.getGameState ? this.getGameState() : null;
    const isGamingNow = Boolean(gameState && gameState.active);
    if (isGamingNow && kind !== 'banter') {
      kind = 'banter';
    }
    if (kind === 'ai_news') {
      const newsRes = await this.triggerAiNews();
      if (newsRes) return newsRes;
      kind = 'banter';
    }

    const { lang, botUpper, selfRef, selfCap, userCall, userCallCap } = getIdentity(this.profile);
    const isEn = lang === 'en';
    const p = this.profile.persona || 'bua';

    if (kind === 'banter') {
      const pool = isGamingNow ? this._pickGamingBanterPool(gameState) : this._pickBanterPool(appHint);
      const fresh = pool.filter((x) => !this.recentKeys.includes(x.id));
      const list = fresh.length ? fresh : pool;
      const item = list[Math.floor(Math.random() * list.length)];
      this.recentKeys.push(item.id);
      if (this.recentKeys.length > 20) this.recentKeys.shift();

      const useAi = !isGamingNow && (this.profile.talkIntervalSec || 300) >= 60 && Math.random() < 0.25;
      const text = useAi
        ? await this._tryWittyLine(item.fallback, isEn ? `quick friendly check-in while using ${appHint || 'PC'}` : `hỏi thăm ngắn khi đang dùng ${appHint || 'máy tính'}`)
        : item.fallback;
      this.lastProactiveMs = Date.now();
      const payload = { kind: isGamingNow ? 'game_banter' : 'banter', badge: item.badge || botUpper, state: item.state, text, proactive: true };
      this.onProactiveMessage(payload);
      return { ok: true, ...payload };
    }

    const pickByPersona = (table) => table[p] || table.bua;
    const eyeM = this.profile?.thresholds?.eyeBreakMin || 50;
    const moveM = this.profile?.thresholds?.moveBreakMin || 120;
    const moveLabel = moveM >= 60 ? (moveM % 60 === 0 ? `${moveM / 60} ${isEn ? 'hours' : 'tiếng'}` : `${moveM} ${isEn ? 'min' : 'phút'}`) : `${moveM} ${isEn ? 'min' : 'phút'}`;
    const eveH = this.profile?.schedule?.eveningHour ?? 18;
    const lateH = this.profile?.schedule?.lateNightHour ?? 23;
    const afkMin = Math.max(10, Math.round((this.lastAfkMs || 600000) / 60000));

    if (isEn) {
      const scEn = {
        morning: { badge: `${botUpper} · GOOD MORNING`, state: 'sun', fallback: `Good morning, ${userCall}! Fresh day, fresh energy — grab your coffee and let's crush today's goals!` },
        midmorning: { badge: `${botUpper} · MID-MORNING`, state: 'spark', fallback: `Solid morning momentum, ${userCall}! Quick sip of water and keep that flow rolling.` },
        lunch: { badge: `${botUpper} · LUNCH TIME`, state: 'coffee', fallback: `It's lunch time, ${userCall}! Step away from the screen and refuel properly.` },
        afternoon: { badge: `${botUpper} · GOOD AFTERNOON`, state: 'coffee', fallback: `Good afternoon, ${userCall}! Beat the midday dip with a stretch and fresh water.` },
        evening: { badge: `${botUpper} · WRAP UP (${eveH}:00)`, state: 'smile', fallback: `It's ${eveH}:00, ${userCall}! Save your work cleanly and clock out — you earned your evening.` },
        overtime: { badge: `${botUpper} · OVERTIME CHECK`, state: 'sweat', fallback: `Still grinding past work hours, ${userCall}? Wrap the final piece, save, and don't burn out!` },
        night: { badge: `${botUpper} · GOOD EVENING`, state: 'moon', fallback: `Good evening, ${userCall}! Chilling tonight or knocking out a quick side project?` },
        late_night: { badge: `${botUpper} · PAST ${lateH}:00`, state: 'sleepy', fallback: `It's past ${lateH}:00, ${userCall}. Save your files and get real sleep so tomorrow runs sharp!` },
        move_2h: { badge: `${botUpper} · ${moveLabel.toUpperCase()} BREAK`, state: 'coffee', fallback: `${moveLabel} straight at your desk, ${userCall}! Stand up, stretch for 2 minutes, and hydrate.` },
        eye_50m: { badge: `${botUpper} · ${eyeM}M EYE BREAK`, state: 'yawn', fallback: `${eyeM} minutes of screen focus, ${userCall}. Look 20 feet away for 20 seconds to reset your eyes!` },
        comeback_afk: { badge: `${botUpper} · WELCOME BACK`, state: 'uwu_gaze', fallback: `Welcome back, ${userCall} (away ${afkMin}m)! Ready to pick up right where we left off?` },
      };
      const chosen = scEn[kind] || scEn.move_2h;
      this.lastProactiveMs = Date.now();
      const payload = { kind, badge: chosen.badge, state: chosen.state, text: chosen.fallback, proactive: true };
      this.onProactiveMessage(payload);
      return { ok: true, ...payload };
    }

    const scenarios = {
      morning: {
        badge: `${botUpper} · CHÀO BUỔI SÁNG`,
        state: 'sun',
        fallback: pickByPersona({
          bua: `Chào buổi sáng ${userCall}! Mặt trời lên tới đỉnh rồi — làm ly cà phê nạp pin rồi mình cùng vả sạch deadline hôm nay nào!`,
          jarvis: `Chào buổi sáng ${userCall}. Mọi hệ thống đã sẵn sàng cho phiên làm việc mới — hôm nay mình ưu tiên mục tiêu nào trước?`,
          chill: `Chào buổi sáng tốt lành nhé ${userCall}. Chúc ${userCall} một ngày mới thật nhẹ nhàng, nhiều cảm hứng và mọi việc suôn sẻ nha!`,
          tsundere: `Dậy mở máy rồi đấy à ${userCall}? Chào buổi sáng... nhớ ăn sáng uống nước đầy đủ vào, đừng có để tụt huyết áp đấy!`,
          thangthan: `Chào buổi sáng ${userCall}. Chốt ngay 1–3 đầu việc quan trọng nhất hôm nay rồi tập trung xử lý dứt điểm luôn đi.`,
          genz: `Good morning ${userCall} ơiii!! Ngày mới năng lượng full cây 200%, hôm nay mình làm kèo gì cho cháy nào?!`,
        }),
      },
      midmorning: {
        badge: `${botUpper} · GIỮA SÁNG`,
        state: 'spark',
        fallback: pickByPersona({
          bua: `Giữa sáng rồi ${userCall} ơi, nhịp tay bắt đầu vào guồng chưa? Nhớ làm ngụm nước giữ đà tới trưa nha!`,
          jarvis: `Kiểm tra tiến độ giữa sáng: duy trì nhịp độ ổn định và bổ sung nước nhé ${userCall}.`,
          chill: `Buổi sáng trôi qua êm quá ha ${userCall}, uống một ngụm nước mát cho tỉnh táo nhẹ nhàng nha.`,
          tsundere: `Này ${userCall}, tập trung làm sáng nay cho xong đi để trưa còn đi ăn sớm đấy nhé!`,
          thangthan: `Nửa buổi sáng trôi qua rồi ${userCall}, rà lại xem việc chính đã đi được bao nhiêu phần trăm chưa.`,
          genz: `Nửa chặng buổi sáng rồi ${userCall} ơiii! Phong độ cực cháy, chiến tiếp tới giờ cơm trưa thôi!`,
        }),
      },
      lunch: {
        badge: `${botUpper} · GIỜ TRƯA`,
        state: 'coffee',
        fallback: pickByPersona({
          bua: `Tới giờ trưa rồi ${userCall} ơi! Việc nó có chạy mất đâu, bụng réo thì đi nạp cơm ngay kẻo xỉu trên bàn phím!`,
          jarvis: `Đã đến khung giờ nghỉ trưa. ${selfCap} đề nghị ${userCall} tạm dừng công việc để nạp năng lượng.`,
          chill: `Đến giờ ăn trưa rồi đó ${userCall}. Tạm gác việc lại một chút và thưởng thức bữa trưa thật ngon miệng nhé.`,
          tsundere: `Trưa rồi kìa ${userCall}! Có định bỏ bữa để đau dạ dày không hả? Đi ăn cơm ngay đi, việc để chiều làm!`,
          thangthan: `Giờ trưa rồi ${userCall}. Bụng đói thì não chạy chậm, đi ăn dứt khoát rồi chiều xử lý cho gọn.`,
          genz: `Tới giờ nạp năng lượng buổi trưa rồi ${userCall} ơiii! Hôm nay ăn món gì cho cháy đây, đi ăn liền thôi!`,
        }),
      },
      afternoon: {
        badge: `${botUpper} · CHÀO BUỔI CHIỀU`,
        state: 'coffee',
        fallback: pickByPersona({
          bua: `Chào buổi chiều ${userCall}! Qua cơn ngái ngủ đầu giờ chưa — vươn vai làm ngụm trà/cà phê rồi tăng tốc về đích sớm nào!`,
          jarvis: `Chào buổi chiều ${userCall}. Đã vào ca chiều — sẵn sàng hỗ trợ ${userCall} hoàn tất các hạng mục còn lại.`,
          chill: `Buổi chiều dịu nhẹ rồi nè ${userCall}, chúc ${userCall} một buổi chiều làm việc thật mượt mà không áp lực nhé.`,
          tsundere: `Chiều rồi đấy ${userCall}, đừng có ngồi ngáp ngủ nhìn màn hình nhé! Tỉnh táo lên mà xử lý nốt việc đi!`,
          thangthan: `Vào ca chiều rồi ${userCall}. Gọn gàng giải quyết phần khó nhất ngay lúc này để chiều về đúng giờ.`,
          genz: `Hello buổi chiều ${userCall} ơiii!! Bật mode tên lửa chạy nốt chặng chiều cho thật cháy nào!`,
        }),
      },
      evening: {
        badge: `${botUpper} · TAN LÀM ${eveH}H`,
        state: 'smile',
        fallback: pickByPersona({
          bua: `${eveH}h rồi ${userCall} ơi, lưu file rồi chuồn về tận hưởng cuộc sống thôi, cày lắm máy nó cũng muốn đình công!`,
          jarvis: `Đã đến ${eveH} giờ tan làm. Đề xuất ${userCall} sao lưu toàn bộ dữ liệu và khép lại ca làm việc hiệu quả hôm nay.`,
          chill: `Trời cũng chiều muộn ${eveH}h rồi ${userCall}. Nhớ lưu lại công việc rồi nghỉ ngơi thư giãn nhé, hôm nay ${userCall} vất vả rồi.`,
          tsundere: `${eveH}h hết giờ làm rồi đấy ${userCall}, định cắm rễ ở đây tới sáng à? Lưu file rồi thu dọn đi nghỉ ngay đi!`,
          thangthan: `${eveH}h hết giờ làm rồi ${userCall}. Chốt lại phần đang dở, lưu file sạch sẽ rồi nghỉ để mai còn sức.`,
          genz: `Tan làm thôi ${userCall} ơiii! ${eveH}h rồi, lưu file cái rẹt rồi xả hơi sau một ngày cày cực đỉnh nào!`,
        }),
      },
      overtime: {
        badge: `${botUpper} · QUÁ GIỜ LÀM`,
        state: 'sweat',
        fallback: pickByPersona({
          bua: `Ê ${userCall}, quá giờ tan làm lâu rồi mà vẫn cày hăng thế? Chốt nốt khúc này rồi nghỉ sớm kẻo hết pin nha!`,
          jarvis: `Ghi nhận ${userCall} đang làm thêm giờ sau ${eveH}h. Khuyến nghị chốt mốc dừng hợp lý để tránh quá tải.`,
          chill: `${userCallCap} vẫn còn ngồi làm thêm giờ à... Cố nốt chút xíu rồi nghỉ ngơi ăn tối cho ấm bụng nhé.`,
          tsundere: `Sao quá giờ làm lâu thế rồi mà vẫn chưa chịu nghỉ hả ${userCall}?! Làm nốt nhanh rồi cất máy đi ăn tối đi!`,
          thangthan: `Đã quá giờ làm chính thức ${userCall}. Chốt điểm dừng rõ ràng, đừng ngồi kéo dài mất tập trung.`,
          genz: `Trời ơi chiến thần tăng ca ${userCall} ơi! Chốt nhanh nốt đoạn này rồi đi nạp năng lượng tối nha!`,
        }),
      },
      night: {
        badge: `${botUpper} · CHÀO BUỔI TỐI`,
        state: 'moon',
        fallback: pickByPersona({
          bua: `Chào buổi tối ${userCall}! Tối nay định thư giãn làm vài ván game, xem phim hay lại ôm dự án tiếp đây?`,
          jarvis: `Chào buổi tối ${userCall}. ${selfCap} vẫn đang trực chiến êm ái nếu ${userCall} cần tra cứu hay giải trí tối nay.`,
          chill: `Buổi tối yên bình rồi nè ${userCall}. Nhớ ăn uống đầy đủ và dành chút thời gian thư giãn cho bản thân nhé.`,
          tsundere: `Tối rồi đấy ${userCall}! Đừng có cày việc quá sức buổi tối, thư giãn một chút đi nhé... hừ.`,
          thangthan: `Chào buổi tối ${userCall}. Tối nay ưu tiên nghỉ ngơi hoặc làm việc nhẹ thôi để đầu óc hồi phục.`,
          genz: `Buổi tối chill phết ${userCall} ơiii! Tối nay kèo gì đây — làm ván Liên Minh hay nghe nhạc chill nào?`,
        }),
      },
      move_2h: {
        badge: `${botUpper} · NGHỈ SAU ${moveLabel.toUpperCase()}`,
        state: 'coffee',
        fallback: pickByPersona({
          bua: `Dán mông vào ghế đủ ${moveLabel} rồi đó ${userCall}! Đứng dậy đi vài vòng kẻo biến thành bức tượng luôn bây giờ.`,
          jarvis: `Ghi nhận ${moveLabel} dùng máy liên tục. ${selfCap} khuyến nghị ${userCall} đứng dậy vận động 3 phút và bổ sung nước.`,
          chill: `Đã ${moveLabel} trôi qua rồi đó ${userCall}. Đứng dậy vươn vai thật thoải mái và uống một ly nước nhé.`,
          tsundere: `Ngồi liền ${moveLabel} không biết mệt à ${userCall}?! Đứng dậy đi lại 3 phút ngay, ${selfRef} không muốn thấy ${userCall} đau lưng đâu!`,
          thangthan: `Ngồi đủ ${moveLabel} rồi ${userCall}. Ngồi cố thêm chỉ giảm hiệu suất và hỏng lưng. Đứng dậy đi lại 3 phút đi.`,
          genz: `Full cây ${moveLabel} rồi ${userCall} ơiii! Đứng dậy vươn vai 2 phút nạp lại mana rồi chiến tiếp nào!`,
        }),
      },
      eye_50m: {
        badge: `${botUpper} · NGHỈ MẮT ${eyeM}P`,
        state: 'yawn',
        fallback: pickByPersona({
          bua: `Tròn ${eyeM} phút dán mắt vào màn hình rồi ${userCall}. Nhìn ra xa 20 giây đi không mai thành gấu trúc chính hiệu!`,
          jarvis: `Chu kỳ ${eyeM} phút đã hoàn tất. Đề xuất ${userCall} nhìn ra điểm xa 20 giây để giảm mỏi điều tiết mắt.`,
          chill: `Đã ${eyeM} phút rồi ${userCall} ơi, cho đôi mắt nghỉ ngơi nhìn ra xa 20 giây cho dịu lại nhé.`,
          tsundere: `${eyeM} phút nhìn chằm chằm màn hình rồi đấy ${userCall}! Mau nhìn ra chỗ khác 20 giây đi, hỏng mắt rồi ai chịu?!`,
          thangthan: `${eyeM} phút liên tục rồi ${userCall}. Nhìn ra xa 20 giây ngay để giữ mắt khỏi khô và nhức đầu.`,
          genz: `${eyeM} phút trôi vèo luôn ${userCall} ơi! Cho đôi mắt chill nhìn xa 20 giây nạp lại độ nét HD nha!`,
        }),
      },
      late_night: {
        badge: `${botUpper} · QUÁ ${lateH}H`,
        state: 'sleepy',
        fallback: pickByPersona({
          bua: `Quá ${lateH}h rồi đó ${userCall}, đi ngủ lẹ đi! Thức nữa mai mặt hốc hác lại đổ thừa tại màn hình.`,
          jarvis: `Đã quá ${lateH} giờ. ${selfCap} khuyến nghị ${userCall} dừng hệ thống và nghỉ ngơi để đảm bảo hiệu suất ngày mai.`,
          chill: `Khuya quá ${lateH}h rồi ${userCall} ơi... Đêm đã yên tĩnh lắm rồi, cất máy đi ngủ sớm cho ngon giấc nhé.`,
          tsundere: `Quá ${lateH}h rồi mà còn ngồi đó làm gì hả ${userCall}?! Mau tắt máy lên giường đi ngủ ngay, không nói nhiều!`,
          thangthan: `Qua ${lateH}h rồi ${userCall}. Cố thức thêm giờ này chỉ làm giảm trí nhớ và hỏng nhịp sinh học mai. Tắt máy ngủ ngay đi.`,
          genz: `Khuya lắc ${lateH}h rồi ${userCall} ơi! Kẻo thành cú đêm chính hiệu bây giờ, chốt sổ đi ngủ nạp pin mai chiến tiếp nha!`,
        }),
      },
      comeback_afk: {
        badge: `${botUpper} · CHÀO MỪNG TRỞ LẠI`,
        state: 'uwu_gaze',
        fallback: pickByPersona({
          bua: `Đi đâu ${afkMin} phút mới về thế ${userCall}? Nạp xong năng lượng rồi thì mình chiến tiếp thôi!`,
          jarvis: `Chào mừng ${userCall} trở lại sau ${afkMin} phút nghỉ. Mọi tiến trình đều ổn định.`,
          chill: `Chào mừng ${userCall} quay lại nha, nghỉ ngơi ${afkMin} phút thấy đỡ mỏi hơn chưa nè?`,
          tsundere: `Đi đâu tận ${afkMin} phút mới về hả ${userCall}?! ...Thôi cũng tốt, nghỉ chút rồi làm tiếp đi!`,
          thangthan: `Quay lại sau ${afkMin} phút nghỉ. Bắt nhịp lại ngay đầu việc đang dang dở thôi ${userCall}.`,
          genz: `Welcome back ${userCall} ơiii! Vắng ${afkMin} phút mà nhớ ghê, quay lại quẩy tiếp thôi nào!`,
        }),
      },
    };
    const sc = scenarios[kind] || scenarios.move_2h;
    this.lastProactiveMs = Date.now();
    const payload = { kind, badge: sc.badge, state: sc.state, text: sc.fallback, proactive: true };
    this.onProactiveMessage(payload);
    return { ok: true, ...payload };
  }

  async _tick() {
    if (this.tickBusy) return;
    const now = Date.now();
    const today = this._dayKey();
    if (today !== this.currentDayKey) {
      this.currentDayKey = today;
      this.sentToday.clear();
    }
    if (now < this.snoozeUntilMs) return;

    const intervalSec = clamp(Number(this.profile?.talkIntervalSec || 300), 5, 3600);
    const idleMs = now - this.lastActivityMs;
    if (idleMs > 5 * 60000) return;

    // Immediate friendly greeting when user returns after stepping away >= 10 minutes
    if (this.pendingAfkReturn && now - this.lastProactiveMs >= 8000) {
      this.pendingAfkReturn = false;
      this.tickBusy = true;
      try {
        const appHint = (await this.getActiveAppHint().catch(() => '')) || '';
        return await this.triggerScenario('comeback_afk', appHint);
      } finally {
        this.tickBusy = false;
      }
    }

    if (now - this.lastProactiveMs < intervalSec * 1000) return;

    const minPauseMs = intervalSec <= 15 ? 250 : intervalSec <= 45 ? 900 : 1800;
    if (idleMs < minPauseMs) return;

    this.tickBusy = true;
    try {
      const d = new Date();
      const hr = d.getHours();
      const min = d.getMinutes();
      const activeMin = (now - this.activeSinceMs) / 60000;
      const appHint = intervalSec <= 15 ? '' : (await this.getActiveAppHint().catch(() => '')) || '';
      const gameState = this.getGameState ? this.getGameState() : null;
      if (gameState && gameState.active) {
        // While gaming, NEVER nag about work/deadlines/eye-breaks — chat casually about the game instead!
        return await this.triggerScenario('banter', appHint);
      }
      const sch = this.profile?.schedule || {};
      const greetOn = sch.greetingsEnabled !== false;

      if (greetOn) {
        const startH = sch.workStartHour ?? 8;
        if (hr >= Math.max(5, startH - 1) && hr <= Math.min(11, startH + 2) && !this.sentToday.has('morning')) {
          this.sentToday.add('morning');
          return await this.triggerScenario('morning', appHint);
        }
        if (hr === 10 && min >= 15 && !this.sentToday.has('midmorning') && this.sentToday.has('morning')) {
          this.sentToday.add('midmorning');
          return await this.triggerScenario('midmorning', appHint);
        }
        const lunchH = sch.lunchHour ?? 12;
        if (hr === lunchH && min >= 0 && min <= 30 && !this.sentToday.has('lunch')) {
          this.sentToday.add('lunch');
          return await this.triggerScenario('lunch', appHint);
        }
        if (hr >= 14 && hr <= 15 && !this.sentToday.has('afternoon')) {
          this.sentToday.add('afternoon');
          return await this.triggerScenario('afternoon', appHint);
        }
        const eveH = sch.eveningHour ?? 18;
        if (hr === eveH && min >= 0 && min <= 30 && !this.sentToday.has('evening')) {
          this.sentToday.add('evening');
          return await this.triggerScenario('evening', appHint);
        }
        if (hr === eveH + 1 && min >= 0 && min <= 30 && !this.sentToday.has('overtime')) {
          this.sentToday.add('overtime');
          return await this.triggerScenario('overtime', appHint);
        }
        const nightH = sch.nightHour ?? 20;
        if (hr >= nightH && hr < (sch.lateNightHour ?? 23) && !this.sentToday.has('night')) {
          this.sentToday.add('night');
          return await this.triggerScenario('night', appHint);
        }
        const lateH = sch.lateNightHour ?? 23;
        if ((hr >= lateH || hr < 3) && !this.sentToday.has('late_night')) {
          this.sentToday.add('late_night');
          return await this.triggerScenario('late_night', appHint);
        }
      }

      const moveMin = clamp(Number(this.profile?.thresholds?.moveBreakMin || 120), 15, 360);
      if (activeMin >= moveMin && !this.moveBreakSentForStretch) {
        this.moveBreakSentForStretch = true;
        return await this.triggerScenario('move_2h', appHint);
      }
      const eyeMin = clamp(Number(this.profile?.thresholds?.eyeBreakMin || 50), 10, 180);
      if (activeMin >= eyeMin && !this.eyeBreakSentForStretch) {
        this.eyeBreakSentForStretch = true;
        return await this.triggerScenario('eye_50m', appHint);
      }

      this.turnCounter += 1;
      const wantAiNews = Boolean(this.profile.aiNewsEnabled) && this.aiNews && this.turnCounter % 2 === 1;
      if (wantAiNews) {
        const res = await this.triggerScenario('ai_news', appHint);
        if (res) return res;
      }
      return await this.triggerScenario('banter', appHint);
    } finally {
      this.tickBusy = false;
    }
  }
}

module.exports = {
  ProactiveEngine,
  PERSONA_META,
  PRONOUN_PRESETS,
  getPersonaDisplayLabel,
  getIdentity,
  buildPersonaSystemPrompt,
  getQuickGreetingReply,
};
