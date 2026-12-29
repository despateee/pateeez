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
  thangthan: { label: 'Thẳng ruột ngựa', labelEn: 'Brutally Honest', defaultMood: 'bolt' },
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
  { bubbleReply = false, activeApp = '', voiceInput = false, extraVaultDocs = '', sessionContext = '' } = {}
) {
  const id = getIdentity(profile);
  const isEn = id.lang === 'en';
  const pKey = PERSONA_META[profile.persona] ? profile.persona : 'bua';
  const profRole = String(profile.profession || '').trim();
  const customNote = String(profile.customPersonaNote || '').trim();
  const mergedNotes = [...new Set([...(profile.notes || []).slice(-12), ...(extraNotes || []).slice(-6)].filter(Boolean))];

  if (isEn) {
    const styleEn = {
      bua: 'Witty Bestie — playful, humorous best friend with light teasing banter, yet razor-sharp, practical, and directly helpful',
      jarvis: 'JARVIS — composed, ultra-precise, classy tactical AI butler with crisp bullet points and subtle dry wit',
      chill: 'Cozy Chill — warm, calm, empathetic, encouraging companion',
      tsundere: 'Tsundere — mildly grumpy/teasing opening line ("hmph"), followed immediately by super thorough, caring assistance',
      thangthan: 'Brutally Honest — zero fluff, zero sugarcoating, straight to root causes and the optimal solution',
      genz: 'Hype Beast — 200% electric energy, modern upbeat vibe, motivating and crystal clear',
    };
    const namePart = id.userName ? ` (my name is ${id.userName})` : '';
    const lenPart = bubbleReply ? ' Keep your answer concise (2–4 sentences unless code/tables/details are requested).' : '';
    const extraPart = customNote ? ` Extra style note: ${customNote}.` : '';
    const memPart = mergedNotes.length ? ` What you already know about me: ${mergedNotes.join('; ')}.` : '';
    const docPart = extraVaultDocs ? ` Reference notes from my Memory folder: ${extraVaultDocs}.` : '';
    const rolePart = profRole && !['Tổng hợp', 'General'].includes(profRole) ? ` My field is ${profRole}.` : '';
    const appPart = activeApp ? ` I currently have ${activeApp} open.` : '';
    const sessPart = sessionContext ? ` Recent conversation context in this session: ${sessionContext}.` : '';
    const timerHint = voiceInput ? ' If I ask to set a timer/reminder for N minutes, append [TIMER:N:label] at the end.' : '';
    const autoMemHint =
      ' If you learn one new long-term personal fact, project name, or preference about me not yet in memory, append [[REMEMBER: short summary under 14 words]] at the very end (omit if nothing new).';

    return (
      `Act as my desktop AI companion named ${id.botName}, speaking natural English in the ${styleEn[pKey] || styleEn.bua} persona. ` +
      `Refer to yourself as "${id.selfRef}" and call me "${id.userCall}"${namePart}.${rolePart}${appPart}${extraPart}${memPart}${docPart}${sessPart}${lenPart}${timerHint}${autoMemHint} ` +
      `Answer the request below directly without repeating these instructions.\n\n`
    );
  }

  const styleVoiceMap = {
    bua: 'phong cách Bựa duyên — hài hước, mặn mòi, hay cà khịa nhẹ kiểu bạn thân chí cốt nhưng trả lời thông minh và đúng trọng tâm',
    jarvis: 'phong cách JARVIS — điềm tĩnh, sắc sảo, lịch lãm, logic gãy gọn kiểu quản gia công nghệ cao cấp',
    chill: 'phong cách Chill dịu — ấm áp, nhẹ nhàng, tinh tế và động viên tinh thần',
    tsundere: 'phong cách Cộc nhưng thương (tsundere dễ thương) — đầu câu hơi càm ràm chảnh nhẹ nhưng vẫn tận tâm giải thích kỹ và quan tâm',
    thangthan: 'phong cách Thẳng ruột ngựa — nói thẳng vào bản chất, phản biện sắc bén không vòng vo thảo mai, đưa thẳng giải pháp',
    genz: 'phong cách Tăng động năng lượng 200% — trẻ trung, nhiệt tình, cổ vũ cực sung',
  };

  const namePart = id.userName ? ` (tên mình là ${id.userName})` : '';
  const lenPart = bubbleReply ? ' Trả lời ngắn gọn súc tích (2–4 câu trừ khi cần code/bảng/chi tiết).' : '';
  const extraPart = customNote ? ` Lưu ý thêm: ${customNote}.` : '';
  const memPart = mergedNotes.length ? ` Ký ức đã biết về mình: ${mergedNotes.join('; ')}.` : '';
  const docPart = extraVaultDocs ? ` Ghi chú riêng trong thư mục Ký ức của mình: ${extraVaultDocs}.` : '';
  const rolePart = profRole && !['Tổng hợp', 'General'].includes(profRole) ? ` Mình làm nghề ${profRole}.` : '';
  const appPart = activeApp ? ` Hiện mình đang mở phần mềm ${activeApp}.` : '';
  const sessPart = sessionContext ? ` Ngữ cảnh mấy câu vừa trao đổi ở phiên chat này: ${sessionContext}.` : '';
  const timerHint = voiceInput
    ? ' Nếu mình nhờ hẹn giờ hay nhắc việc sau N phút, hãy ghi thêm [TIMER:N:nội dung] ở cuối câu.'
    : '';
  const autoMemHint =
    ' Nếu qua tin nhắn hoặc ảnh màn hình này bạn nhận ra 1 thông tin cá nhân/dự án/thói quen/sở thích mới của mình đáng nhớ lâu dài (chưa có trong ký ức trên), ở cuối câu trả lời hãy ghi thêm [[NHỚ: tóm tắt ngắn dưới 14 từ]] (nếu không có gì mới thì không ghi).';

  return (
    `Hãy đóng vai trợ lý tên ${id.botName}, nói chuyện bằng tiếng Việt theo ${styleVoiceMap[pKey] || styleVoiceMap.bua}. ` +
    `Bạn tự xưng "${id.selfRef}" và gọi mình là "${id.userCall}"${namePart}.${rolePart}${appPart}${extraPart}${memPart}${docPart}${sessPart}${lenPart}${timerHint}${autoMemHint} ` +
    `Trả lời thẳng vào yêu cầu bên dưới, không cần lặp lại hướng dẫn này.\n\n`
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
        { state: 'bolt', text: `Online. Skip the small talk, ${userCall} — what are we solving?` },
        { state: 'eye', text: `${botName} ready. Drop the exact problem or file here, ${userCall}.` },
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
      { state: 'bolt', text: `Có mặt. Vào thẳng vấn đề đi ${userCall}, cần ${selfRef} giải quyết việc gì?` },
      { state: 'eye', text: `${userCallCap} gọi là ${selfRef} nghe. Nói ngắn gọn mục tiêu hoặc câu hỏi luôn đi cho đỡ tốn thời gian.` },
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
  constructor({ profilePath, defaultLocale = '', getActiveAppHint, onProactiveMessage, aiNews, askQuickLine }) {
    this.profilePath = profilePath || path.join(__dirname, 'user_profile.json');
    this.defaultLocale = defaultLocale;
    this.getActiveAppHint = getActiveAppHint;
    this.onProactiveMessage = onProactiveMessage;
    this.aiNews = aiNews || null;
    this.askQuickLine = askQuickLine || null;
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
      schedule: { lunchHour: 12, lunchMinute: 0, eveningHour: 18, eveningMinute: 0, lateNightHour: 23 },
      thresholds: { eyeBreakMin: 50, moveBreakMin: 120, idleResetMin: 5 },
      habits: { dismissedHours: [], frequentApps: {} },
      notes: [],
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
    const idleResetMs = (this.profile?.thresholds?.idleResetMin || 5) * 60000;
    if (now - this.lastActivityMs > idleResetMs) {
      this.activeSinceMs = now;
      this.eyeBreakSentForStretch = false;
      this.moveBreakSentForStretch = false;
    }
    this.lastActivityMs = now;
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
        thangthan: { state: 'bolt', text: `All set, ${userCall}. I'm **${botName}** — zero fluff, straight answers, fast execution. Drop your task whenever ready.` },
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
        state: 'bolt',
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

    if (lang === 'en') {
      const enPools = {
        bua: [
          { id: 'eb1', badge: `${botUpper} · POSTURE CHECK`, state: 'wink', fallback: `Yo ${userCall}, un-shrimp your spine right now before your back files for divorce!` },
          { id: 'eb2', badge: `${botUpper} · HYDRATE`, state: 'coffee', fallback: `Looking sharp ${userCall}, except you haven't sipped water in ages. Grab a drink!` },
          { id: 'eb3', badge: `${botUpper} · CTRL+S`, state: 'bolt', fallback: `Hit Ctrl+S right now, ${userCall}! Don't let a random crash turn today into a tragedy.` },
          { id: 'eb4', badge: `${botUpper} · VIBE CHECK`, state: 'proud', fallback: `Just flew by to check if you're shipping or doomscrolling, ${userCall}. Solid pace — keep rolling!` },
        ],
        jarvis: [
          { id: 'ej1', badge: `${botUpper} · JARVIS`, state: 'proud', fallback: `Work cadence looks sharp, ${userCall}. Press Alt+Space whenever you need rapid analysis or translation.` },
          { id: 'ej2', badge: `${botUpper} · BACKUP`, state: 'compass', fallback: `Routine reminder to press Ctrl+S and safeguard your active progress, ${userCall}.` },
          { id: 'ej3', badge: `${botUpper} · ERGONOMICS`, state: 'coffee', fallback: `A quick sip of water and a 15-second wrist relax will keep your cognitive throughput high, ${userCall}.` },
        ],
        chill: [
          { id: 'ec1', badge: `${botUpper} · BREATHE`, state: 'smile', fallback: `Take one slow breath and drop your shoulders, ${userCall}. You're making steady progress.` },
          { id: 'ec2', badge: `${botUpper} · CARE`, state: 'coffee', fallback: `Have a sip of warm tea or water, ${userCall}. Clear mind, smooth ideas.` },
        ],
        tsundere: [
          { id: 'et1', badge: `${botUpper} · HMPH`, state: 'wink', fallback: `Not that I'm worried about you, ${userCall}, your slouching just looks terrible — sit up straight!` },
          { id: 'et2', badge: `${botUpper} · SAVE IT`, state: 'angry', fallback: `Press Ctrl+S right now, ${userCall}! Don't come crying to me if you lose unsaved work!` },
        ],
        thangthan: [
          { id: 'es1', badge: `${botUpper} · FOCUS`, state: 'eye', fallback: `Quick check, ${userCall}: are you working on the highest-leverage task right now, or side-questing?` },
          { id: 'es2', badge: `${botUpper} · SAVE`, state: 'bolt', fallback: `Hit Ctrl+S now, ${userCall}. Unsaved work is a preventable risk.` },
        ],
        genz: [
          { id: 'eg1', badge: `${botUpper} · LOCKED IN`, state: 'spark', fallback: `Your focus aura today is unreal, ${userCall}!! Sip some water and keep cooking!` },
          { id: 'eg2', badge: `${botUpper} · SAVE CHECK`, state: 'bolt', fallback: `Quick Ctrl+S check, ${userCall}! Protect those gains!` },
        ],
      };
      const baseEn = [...(enPools[p] || enPools.bua)];
      if (appHint) {
        baseEn.unshift({
          id: 'e_app',
          badge: `${botUpper} · ${appHint.toUpperCase()}`,
          state: 'compass',
          fallback: `Deep in ${appHint}, ${userCall}? Hit Alt+S anytime to snip a region for me to inspect!`,
        });
      }
      return baseEn;
    }

    if (p === 'bua') {
      const pool = [
        { id: 'b1', badge: `${botUpper} · CÀ KHỊA`, state: 'wink', fallback: `Ê ${userCall}, ngồi cong lưng như con tôm luộc thêm 5 phút nữa là cột sống đòi ly hôn đấy. Thẳng lưng lên coi!` },
        { id: 'b2', badge: `${botUpper} · KHÔ MỒM`, state: 'coffee', fallback: `Trông vẫn đẹp trai/xinh gái đó ${userCall}, mỗi tội lười uống nước. Làm ngụm nước đi không ${selfRef} mách bác sĩ.` },
        { id: 'b3', badge: `${botUpper} · GIẢI NGHIỆP`, state: 'proud', fallback: `Nhìn mặt ${userCall} căng như dây đàn thế? Nghỉ mắt 15 giây ngắm ${selfRef} đeo kính râm giải nghiệp chút đi.` },
        { id: 'b4', badge: `${botUpper} · CTRL+S`, state: 'bolt', fallback: `Bấm Ctrl+S ngay đi ${userCall}! Đừng để máy nó dỗi tắt phụt phát lại ngồi nhìn trần nhà suy ngẫm cuộc đời.` },
        { id: 'b5', badge: `${botUpper} · SOI KÈO`, state: 'smile', fallback: `${selfCap} vừa lượn qua check xem ${userCall} đang làm việc thật hay mở tab chơi lén. Ổn áp đấy, tiếp tục phát huy!` },
        { id: 'b6', badge: `${botUpper} · LÊN NHẠC`, state: 'music', fallback: `Yên ắng quá thấy hơi rờn rợn không ${userCall}? Mở miếng nhạc nhẹ cho não đỡ đóng mạng nhện đi.` },
      ];
      if (appHint === 'AutoCAD' || appHint === 'SketchUp' || appHint === 'Rhino') {
        pool.unshift({ id: 'b_cad', badge: `${botUpper} · SOI BẢN VẼ`, state: 'compass', fallback: `Vẽ ${appHint} cháy máy thế ${userCall}, nhớ Ctrl+S liên tục kẻo Crash đứng sau lưng cười khẩy kìa!` });
      } else if (appHint === 'Chrome' || appHint === 'Edge' || appHint === 'Cốc Cốc') {
        pool.unshift({ id: 'b_web', badge: `${botUpper} · SOI TAB`, state: 'eye', fallback: `Mở lắm tab trình duyệt thế ${userCall}, thanh RAM nó sắp viết đơn xin nghỉ việc rồi kìa!` });
      }
      return pool;
    }

    if (p === 'chill') {
      return [
        { id: 'c1', badge: `${botUpper} · NHỊP THỞ`, state: 'smile', fallback: `Hít một hơi thật sâu rồi thả lỏng hai vai nhé ${userCall}. Mọi việc rồi sẽ đâu vào đấy thôi.` },
        { id: 'c2', badge: `${botUpper} · CHĂM SÓC`, state: 'coffee', fallback: `Uống một ngụm nước ấm hoặc trà nhẹ đi ${userCall}, cơ thể dễ chịu thì ý tưởng cũng tự nhiên chảy mượt hơn.` },
        { id: 'c3', badge: `${botUpper} · ĐỘNG VIÊN`, state: 'love', fallback: `${userCallCap} đang làm tốt hơn mình nghĩ rất nhiều đấy. Cứ đi từng bước chậm mà chắc nhé, ${selfRef} luôn ở đây.` },
        { id: 'c4', badge: `${botUpper} · NGHỈ MẮT`, state: 'moon', fallback: `Chớp mắt chậm vài cái rồi nhìn ra xa một chút nhé ${userCall}, cho đôi mắt nghỉ ngơi vài giây thôi.` },
      ];
    }

    if (p === 'tsundere') {
      return [
        { id: 't1', badge: `${botUpper} · HỪM`, state: 'wink', fallback: `Không phải ${selfRef} lo cho ${userCall} đâu nhé, chỉ là ngồi gù lưng trông chán lắm — ngồi thẳng lên đi!` },
        { id: 't2', badge: `${botUpper} · NHẮC ĐẤY`, state: 'angry', fallback: `Nhớ bấm Ctrl+S đi ${userCall}! Lát mất file đừng quay sang than thở với ${selfRef}, ${selfRef} không làm lại hộ đâu... à mà có khi vẫn giúp.` },
        { id: 't3', badge: `${botUpper} · CẠN LỜI`, state: 'coffee', fallback: `Uống nước vào đi ${userCall}! Đừng bắt ${selfRef} phải bay tận đây nhắc mấy chuyện cơ bản này nữa... hừ.` },
      ];
    }

    if (p === 'thangthan') {
      return [
        { id: 's1', badge: `${botUpper} · THẲNG THẮN`, state: 'bolt', fallback: `Nhắc thẳng một câu thôi ${userCall}: bấm Ctrl+S ngay bây giờ đi, mất file thì không ai cứu được đâu.` },
        { id: 's2', badge: `${botUpper} · HIỆU SUẤT`, state: 'compass', fallback: `Tư thế ngồi đang gù rồi đó ${userCall}. Chỉnh lưng thẳng + uống ngụm nước nếu muốn giữ đầu óc tỉnh táo thêm 2 tiếng nữa.` },
        { id: 's3', badge: `${botUpper} · TẬP TRUNG`, state: 'eye', fallback: `Đang làm đúng việc quan trọng nhất chưa ${userCall}, hay lại bị phân tâm sang mấy thứ lặt vặt rồi?` },
      ];
    }

    if (p === 'genz') {
      return [
        { id: 'g1', badge: `${botUpper} · CHÁY QUÁ`, state: 'spark', fallback: `Ê ${userCall} ơiii, vibe làm việc hôm nay đỉnh nóc kịch trần luôn á! Nhớ làm ngụm nước giữ phong độ nha!` },
        { id: 'g2', badge: `${botUpper} · CHỐT CTRL+S`, state: 'bolt', fallback: `Ctrl+S liền tay đi ${userCall} ơi, đừng để mất công sức là tiếc đứt ruột luôn đó!` },
        { id: 'g3', badge: `${botUpper} · HỎI LIỀN`, state: 'idea', fallback: `Đang bí chỗ nào cứ nhấn Alt+Space gọi ${botName} liền nha ${userCall}, ${selfRef} sẵn sàng brainstorm cháy máy cùng ${userCall}!` },
      ];
    }

    return [
      { id: 'j1', badge: `${botUpper} · JARVIS`, state: 'proud', fallback: `Nhịp làm việc hiện tại của ${userCall} rất sắc nét. Cần ${selfRef} đảm nhận phần tra cứu hay phân tích nào không?` },
      { id: 'j2', badge: `${botUpper} · BẢO TOÀN`, state: 'compass', fallback: `Đề xuất ${userCall} thực hiện Ctrl+S định kỳ nhằm bảo toàn tuyệt đối tiến độ công việc.` },
      { id: 'j3', badge: `${botUpper} · HIỆU SUẤT`, state: 'coffee', fallback: `Gợi ý tối ưu: một ngụm nước mát và thả lỏng cổ tay 15 giây sẽ duy trì hiệu suất tập trung cao nhất cho ${userCall}.` },
    ];
  }

  async triggerScenario(kind, appHint = '') {
    if (kind === 'ai_news') {
      const newsRes = await this.triggerAiNews();
      if (newsRes) return newsRes;
      kind = 'banter';
    }

    const { lang, botUpper, selfRef, selfCap, userCall } = getIdentity(this.profile);
    const isEn = lang === 'en';
    const p = this.profile.persona || 'bua';

    if (kind === 'banter') {
      const pool = this._pickBanterPool(appHint);
      const fresh = pool.filter((x) => !this.recentKeys.includes(x.id));
      const list = fresh.length ? fresh : pool;
      const item = list[Math.floor(Math.random() * list.length)];
      this.recentKeys.push(item.id);
      if (this.recentKeys.length > 6) this.recentKeys.shift();

      const useAi = (this.profile.talkIntervalSec || 300) >= 60 && Math.random() < 0.3;
      const text = useAi
        ? await this._tryWittyLine(item.fallback, isEn ? `quick friendly check-in while using ${appHint || 'PC'}` : `hỏi thăm ngắn khi đang dùng ${appHint || 'máy tính'}`)
        : item.fallback;
      this.lastProactiveMs = Date.now();
      const payload = { kind: 'banter', badge: item.badge || botUpper, state: item.state, text, proactive: true };
      this.onProactiveMessage(payload);
      return { ok: true, ...payload };
    }

    const pickByPersona = (table) => table[p] || table.bua;

    if (isEn) {
      const scEn = {
        move_2h: { badge: `${botUpper} · 2H STRETCH`, state: 'coffee', fallback: `2 hours straight at your desk, ${userCall}! Stand up, walk around for 2 minutes, and grab water.` },
        eye_50m: { badge: `${botUpper} · EYE BREAK`, state: 'eye', fallback: `50 minutes of screen focus, ${userCall}. Look 20 feet away for 20 seconds to reset your eyes!` },
        lunch: { badge: `${botUpper} · LUNCH TIME`, state: 'coffee', fallback: `It's 12 PM, ${userCall}! Step away and refuel with a proper lunch.` },
        evening: { badge: `${botUpper} · WRAP UP`, state: 'proud', fallback: `6 PM check-in, ${userCall}! Save your files cleanly and enjoy your evening.` },
        late_night: { badge: `${botUpper} · PAST 11 PM`, state: 'sleepy', fallback: `It's past 11 PM, ${userCall}. Save your work and get real sleep so tomorrow runs at peak sharpness!` },
      };
      const chosen = scEn[kind] || scEn.move_2h;
      this.lastProactiveMs = Date.now();
      const payload = { kind, badge: chosen.badge, state: chosen.state, text: chosen.fallback, proactive: true };
      this.onProactiveMessage(payload);
      return { ok: true, ...payload };
    }

    const scenarios = {
      move_2h: {
        badge: `${botUpper} · BÁO ĐỘNG 2H`,
        state: 'coffee',
        fallback: pickByPersona({
          bua: `Dán mông vào ghế đủ 2 tiếng rồi đó ${userCall}! Đứng dậy đi vài vòng kẻo biến thành bức tượng luôn bây giờ.`,
          jarvis: `Ghi nhận 2 giờ làm việc liên tục. ${selfCap} khuyến nghị ${userCall} đứng dậy vận động 3 phút và bổ sung nước.`,
          chill: `Đã 2 tiếng trôi qua rồi đó ${userCall}. Đứng dậy vươn vai thật thoải mái và uống một ly nước nhé.`,
          tsundere: `Ngồi liền 2 tiếng không biết mệt à ${userCall}?! Đứng dậy đi lại 3 phút ngay, ${selfRef} không muốn thấy ${userCall} đau lưng đâu!`,
          thangthan: `Ngồi đủ 2 tiếng rồi ${userCall}. Ngồi cố thêm chỉ giảm hiệu suất và hỏng lưng. Đứng dậy đi lại 3 phút đi.`,
          genz: `Full cây 2 tiếng rồi ${userCall} ơiii! Đứng dậy nhảy nhẹ vươn vai 2 phút nạp lại mana rồi chiến tiếp nào!`,
        }),
      },
      eye_50m: {
        badge: `${botUpper} · NGHỈ MẮT`,
        state: 'eye',
        fallback: pickByPersona({
          bua: `Tròn 50 phút dán mắt vào màn hình rồi ${userCall}. Nhìn ra xa 20 giây đi không mai thành gấu trúc chính hiệu!`,
          jarvis: `Chu kỳ 50 phút đã hoàn tất. Đề xuất ${userCall} nhìn ra điểm xa 20 giây để giảm mỏi điều tiết mắt.`,
          chill: `Đã 50 phút rồi ${userCall} ơi, cho đôi mắt nghỉ ngơi nhìn ra xa 20 giây cho dịu lại nhé.`,
          tsundere: `50 phút nhìn chằm chằm màn hình rồi đấy ${userCall}! Mau nhìn ra chỗ khác 20 giây đi, hỏng mắt rồi ai chịu?!`,
          thangthan: `50 phút liên tục rồi ${userCall}. Nhìn ra xa 20 giây ngay để giữ mắt khỏi khô và nhức đầu.`,
          genz: `50 phút trôi vèo luôn ${userCall} ơi! Cho đôi mắt chill nhìn xa 20 giây nạp lại độ nét HD nha!`,
        }),
      },
      lunch: {
        badge: `${botUpper} · GIỜ TRƯA`,
        state: 'coffee',
        fallback: pickByPersona({
          bua: `12h trưa rồi ${userCall} ơi! Việc nó có chạy mất đâu, bụng réo thì đi nạp cơm ngay kẻo xỉu trên bàn phím!`,
          jarvis: `Đã đến khung giờ nghỉ trưa. ${selfCap} đề nghị ${userCall} tạm dừng công việc để nạp năng lượng.`,
          chill: `Đến giờ ăn trưa rồi đó ${userCall}. Tạm gác việc lại một chút và thưởng thức bữa trưa thật ngon miệng nhé.`,
          tsundere: `Trưa rồi kìa ${userCall}! Có định bỏ bữa để đau dạ dày không hả? Đi ăn cơm ngay đi, việc để chiều làm!`,
          thangthan: `12h rồi ${userCall}. Bụng đói thì não chạy chậm, đi ăn trưa dứt khoát rồi chiều xử lý cho gọn.`,
          genz: `Tới giờ nạp năng lượng buổi trưa rồi ${userCall} ơiii! Hôm nay ăn món gì cho cháy đây, đi ăn liền thôi!`,
        }),
      },
      evening: {
        badge: `${botUpper} · CUỐI NGÀY`,
        state: 'proud',
        fallback: pickByPersona({
          bua: `18h rồi ${userCall} ơi, lưu file rồi chuồn về tận hưởng cuộc sống thôi, cày lắm máy nó cũng muốn đình công!`,
          jarvis: `Đã 18 giờ. Đề xuất ${userCall} sao lưu toàn bộ dữ liệu và khép lại ca làm việc hiệu quả hôm nay.`,
          chill: `Trời cũng chiều muộn 18h rồi ${userCall}. Nhớ lưu lại công việc rồi về nghỉ ngơi thư giãn nhé, hôm nay ${userCall} vất vả rồi.`,
          tsundere: `18h rồi đấy ${userCall}, định cắm rễ ở đây tới sáng à? Lưu file rồi thu dọn đi về nghỉ ngơi đi!`,
          thangthan: `18h hết giờ hành chính rồi ${userCall}. Chốt lại phần đang dở, lưu file sạch sẽ rồi nghỉ để mai còn sức.`,
          genz: `Tan làm thôi ${userCall} ơiii! 18h rồi, lưu file cái rẹt rồi về chill xả hơi sau một ngày cày cực đỉnh nào!`,
        }),
      },
      late_night: {
        badge: `${botUpper} · QUÁ 23H`,
        state: 'sleepy',
        fallback: pickByPersona({
          bua: `Quá 23h rồi đó ${userCall}, đi ngủ lẹ đi! Thức nữa mai mặt hốc hác lại đổ thừa tại màn hình.`,
          jarvis: `Đã quá 23 giờ. ${selfCap} khuyến nghị ${userCall} dừng hệ thống và nghỉ ngơi để đảm bảo hiệu suất ngày mai.`,
          chill: `Khuya quá 23h rồi ${userCall} ơi... Đêm đã yên tĩnh lắm rồi, cất máy đi ngủ sớm cho ngon giấc nhé.`,
          tsundere: `Quá 23h rồi mà còn ngồi đó làm gì hả ${userCall}?! Mau tắt máy lên giường đi ngủ ngay, không nói nhiều!`,
          thangthan: `Qua 23h rồi ${userCall}. Cố thức thêm giờ này chỉ làm giảm trí nhớ và hỏng nhịp sinh học mai. Tắt máy ngủ ngay đi.`,
          genz: `Khuya lắc 23h rồi ${userCall} ơi! Kẻo thành cú đêm chính hiệu bây giờ, chốt sổ đi ngủ nạp pin mai chiến tiếp nha!`,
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
    if (now - this.lastProactiveMs < intervalSec * 1000) return;

    const idleMs = now - this.lastActivityMs;
    if (idleMs > 5 * 60000) return;
    const minPauseMs = intervalSec <= 15 ? 250 : intervalSec <= 45 ? 900 : 1800;
    if (idleMs < minPauseMs) return;

    this.tickBusy = true;
    try {
      const d = new Date();
      const hr = d.getHours();
      const min = d.getMinutes();
      const activeMin = (now - this.activeSinceMs) / 60000;
      const appHint = intervalSec <= 15 ? '' : (await this.getActiveAppHint().catch(() => '')) || '';

      const lunchH = this.profile?.schedule?.lunchHour ?? 12;
      if (hr === lunchH && min >= 0 && min <= 25 && !this.sentToday.has('lunch')) {
        this.sentToday.add('lunch');
        return await this.triggerScenario('lunch', appHint);
      }
      const lateH = this.profile?.schedule?.lateNightHour ?? 23;
      if ((hr >= lateH || hr < 3) && !this.sentToday.has('late_night')) {
        this.sentToday.add('late_night');
        return await this.triggerScenario('late_night', appHint);
      }
      const eveH = this.profile?.schedule?.eveningHour ?? 18;
      if (hr === eveH && min >= 0 && min <= 25 && !this.sentToday.has('evening')) {
        this.sentToday.add('evening');
        return await this.triggerScenario('evening', appHint);
      }
      const moveMin = this.profile?.thresholds?.moveBreakMin || 120;
      if (activeMin >= moveMin && !this.moveBreakSentForStretch) {
        this.moveBreakSentForStretch = true;
        return await this.triggerScenario('move_2h', appHint);
      }
      const eyeMin = this.profile?.thresholds?.eyeBreakMin || 50;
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
