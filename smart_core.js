/* PATEEEZ V1 Smart Core — Natural Custom Reminders, Super-Smart Live Vision & Internal Companion Adaptation */
'use strict';

const fs = require('fs');
const path = require('path');
const { CURATED_SHAPE_IDS, CURATED_SET } = require('./life_engine');
const { getIdentity } = require('./proactive_engine');
const { normalizeLang } = require('./i18n');

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function pad2(n) {
  return String(Math.max(0, Math.floor(Number(n) || 0))).padStart(2, '0');
}

function dayKeyOf(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

// ============================================================================
// 1. NATURAL CUSTOM REMINDER ENGINE (Short Note -> Human-Like Contextual Sentence)
// ============================================================================
function classifyReminderContext(rawText = '') {
  const s = String(rawText || '').toLowerCase();
  if (/(thuốc|vitamin|uống nước|nước|ăn|cơm|bữa|sữa|trà|cà phê|coffee|water|med|pill|eat|lunch|dinner|drink)/i.test(s)) {
    return { cat: 'health', state: 'coffee' };
  }
  if (/(tập|thể dục|gym|chạy bộ|giãn cơ|vươn vai|đứng dậy|nghỉ mắt|mắt|yoga|stretch|walk|workout|exercise|eye)/i.test(s)) {
    return { cat: 'body', state: 'hand' };
  }
  if (/(nộp|deadline|họp|bản vẽ|mặt bằng|mặt cắt|cad|sketchup|báo cáo|gửi mail|email|code|deploy|commit|khách hàng|meeting|submit|report|call client)/i.test(s)) {
    return { cat: 'work', state: /(cad|bản vẽ|mặt bằng|mặt cắt|sketchup|thiết kế)/i.test(s) ? 'compass' : 'idea' };
  }
  if (/(gọi|nhắn|mẹ|ba|bố|vợ|chồng|người yêu|gấu|bạn|sinh nhật|call|text|mom|dad|family|birthday)/i.test(s)) {
    return { cat: 'social', state: 'love' };
  }
  if (/(đóng tiền|chuyển khoản|thanh toán|hóa đơn|tiền điện|tiền nhà|mua|order|pay|bill|rent|bank|buy)/i.test(s)) {
    return { cat: 'finance', state: 'alert' };
  }
  if (/(ngủ|nghỉ ngơi|tắt máy|lên giường|sleep|bed|rest)/i.test(s)) {
    return { cat: 'sleep', state: 'sleepy' };
  }
  return { cat: 'general', state: 'wink' };
}

function normalizeActionClause(rawText = '', lang = 'vi') {
  let s = String(rawText || '').trim().replace(/\s+/g, ' ').replace(/[.!?]+$/, '');
  if (!s) return lang === 'en' ? 'check your reminder' : 'xem lại việc đã hẹn';
  if (lang === 'en') {
    s = s.replace(/^(?:remind me to|remember to|don't forget to|please)\s+/i, '');
  } else {
    s = s.replace(/^(?:nhớ|nhắc(?: mình| tui| tao| em| anh| chị| tôi)?|đừng quên|phải)\s+/i, '');
  }
  if (/^[A-ZÀ-Ỹ][a-zà-ỹ]/.test(s) && !/^(CAD|AI|BOQ|PDF|KPI|OKR|LoL|VN|EN)\b/.test(s)) {
    s = s.charAt(0).toLowerCase() + s.slice(1);
  }
  return s;
}

class NaturalReminderEngine {
  constructor() {
    this.recentOpeners = new Map(); // reminderId -> array of used template ids
  }

  sanitizeList(list) {
    if (!Array.isArray(list)) return [];
    return list
      .filter((r) => r && String(r.text || '').trim())
      .slice(0, 30)
      .map((r) => ({
        id: String(r.id || `rem_${Date.now()}_${Math.floor(Math.random() * 9999)}`),
        text: String(r.text || '').trim().slice(0, 120),
        mode: ['daily', 'interval', 'once'].includes(r.mode) ? r.mode : 'daily',
        time: /^\d{1,2}:\d{2}$/.test(String(r.time || '')) ? String(r.time) : '09:00',
        intervalMin: clamp(Number(r.intervalMin || 60), 5, 720),
        enabled: r.enabled !== false,
        lastFiredAt: Number(r.lastFiredAt || 0),
        lastFiredDate: String(r.lastFiredDate || ''),
      }));
  }

  _pickProceduralNaturalLine(rem, profile = {}) {
    const id = getIdentity(profile);
    const isEn = id.lang === 'en';
    const p = profile.persona || 'bua';
    const ctx = classifyReminderContext(rem.text);
    const clause = normalizeActionClause(rem.text, id.lang);
    const hr = new Date().getHours();
    const { selfRef, selfCap, userCall } = id;

    const timeTagVi = hr < 11 ? 'sáng nay' : hr < 14 ? 'tầm trưa này' : hr < 18 ? 'chiều nay' : hr < 22 ? 'tối nay' : 'khuya rồi';
    const timeTagEn = hr < 11 ? 'this morning' : hr < 14 ? 'around midday' : hr < 18 ? 'this afternoon' : hr < 22 ? 'this evening' : 'late tonight';

    const suffixByCatVi = {
      health: ' — chăm bản thân chút chứ sức khỏe không có nút Ctrl+Z đâu!',
      body: ' — thả lỏng 2 phút cho người nhẹ tênh rồi làm tiếp cực mượt!',
      work: ' — chốt gọn kèo này sớm cho đầu óc nhẹ nhõm nha!',
      social: ' — tranh thủ chút kẻo bận cuốn đi lại quên mất!',
      finance: ' — xử lý dứt điểm kẻo trễ hẹn lại phiền!',
      sleep: ' — nạp pin đầy đủ mai chiến mới sắc được!',
      general: ' — xong việc này là yên tâm cày tiếp!',
    };
    const suffixByCatEn = {
      health: ' — take care of yourself, health has no Ctrl+Z!',
      body: ' — a quick 2-minute reset keeps you sharp!',
      work: ' — knock this out cleanly so your mind stays clear!',
      social: " — don't let the busy flow make you miss it!",
      finance: ' — get it out of the way before it sneaks up!',
      sleep: ' — recharge properly so tomorrow runs smooth!',
      general: ' — tick this off and cruise on!',
    };
    const sufVi = suffixByCatVi[ctx.cat] || suffixByCatVi.general;
    const sufEn = suffixByCatEn[ctx.cat] || suffixByCatEn.general;

    let templates;
    if (isEn) {
      const byPersona = {
        bua: [
          { k: 'eb1', t: `Yo ${userCall}, quick tap on the shoulder ${timeTagEn}: time to **${clause}**${sufEn}` },
          { k: 'eb2', t: `Pause the mouse for a sec, ${userCall}! You told me to make sure you **${clause}** — go handle it now!` },
          { k: 'eb3', t: `Friendly alarm ringing, ${userCall}: **${clause}** is up right now${sufEn}` },
          { k: 'eb4', t: `Don't give me that "five more minutes" look, ${userCall} — time to **${clause}**!` },
        ],
        jarvis: [
          { k: 'ej1', t: `Scheduled reminder for ${timeTagEn}, ${userCall}: it is time to **${clause}**.` },
          { k: 'ej2', t: `Attention ${userCall} — your calendar prompt to **${clause}** has arrived${sufEn}` },
          { k: 'ej3', t: `Routine protocol check, ${userCall}: recommend stepping aside briefly to **${clause}**.` },
        ],
        chill: [
          { k: 'ec1', t: `Gentle nudge for you ${timeTagEn}, ${userCall} — whenever you're ready, let's **${clause}**${sufEn}` },
          { k: 'ec2', t: `Hey ${userCall}, just floating by to softly remind you to **${clause}**.` },
          { k: 'ec3', t: `Take a calm breather, ${userCall}, and remember to **${clause}** right about now.` },
        ],
        tsundere: [
          { k: 'et1', t: `Hey ${userCall}! Don't make me nag twice — you asked me to remind you to **${clause}**, go do it!` },
          { k: 'et2', t: `Hmph, not like I was watching the clock for you... anyway, it's time to **${clause}**, ${userCall}!` },
          { k: 'et3', t: `Quit stalling ${userCall}! Go **${clause}** right now before you forget again!` },
        ],
        thangthan: [
          { k: 'es1', t: `Time's up, ${userCall}: **${clause}**. Do it now while it's fresh.` },
          { k: 'es2', t: `Direct reminder, ${userCall} — stop scrolling and **${clause}**${sufEn}` },
          { k: 'es3', t: `Scheduled item due: **${clause}**. Knock it out in one go, ${userCall}.` },
        ],
        genz: [
          { k: 'eg1', t: `Pinggg ${userCall}!! Quest unlocked ${timeTagEn}: **${clause}** — let's speedrun it!` },
          { k: 'eg2', t: `Yo ${userCall}, main quest check-in: time to **${clause}**${sufEn}` },
          { k: 'eg3', t: `Don't skip this side quest, ${userCall}! Go **${clause}** right now and grab that W!` },
        ],
      };
      templates = byPersona[p] || byPersona.bua;
    } else {
      const byPersona = {
        bua: [
          { k: 'vb1', t: `Ê ${userCall}, ${selfRef} gõ vai nhẹ phát ${timeTagVi}: tới lịch **${clause}** rồi đó${sufVi}` },
          { k: 'vb2', t: `Tạm buông chuột 1 nhịp đi ${userCall} ơi! Hồi trước dặn ${selfRef} canh giờ **${clause}** nè — xử liền kẻo lát vỗ trán quên bây giờ!` },
          { k: 'vb3', t: `Còi báo động cực duyên kêu rồi nha ${userCall}: nhớ **${clause}** ngay lúc này${sufVi}` },
          { k: 'vb4', t: `Đừng có "5 phút nữa" nha ${userCall}! Tới giờ **${clause}** rồi — làm cái rẹt rồi quay lại chiến tiếp!` },
          { k: 'vb5', t: `${selfCap} vẫn nhớ kỹ kèo của ${userCall} đó: ${timeTagVi} phải **${clause}** nhé${sufVi}` },
        ],
        jarvis: [
          { k: 'vj1', t: `Báo cáo đúng giờ ${timeTagVi}, ${userCall}: đã đến lịch **${clause}**.` },
          { k: 'vj2', t: `Nhắc nhở định kỳ cho ${userCall}: đề xuất tạm dừng ngắn để **${clause}**${sufVi}` },
          { k: 'vj3', t: `Hạng mục **${clause}** đã đến mốc thời gian đã hẹn, ${userCall} xử lý nhé.` },
        ],
        chill: [
          { k: 'vc1', t: `Nhắc nhẹ nhàng với ${userCall} ${timeTagVi} nè: nhớ dành chút thời gian **${clause}** nha${sufVi}` },
          { k: 'vc2', t: `Ơi ${userCall}, ${selfRef} lượn qua ghé tai nhắc nhỏ: tới giờ **${clause}** rồi đấy.` },
          { k: 'vc3', t: `Tạm nghỉ tay một xíu cho êm rồi đi **${clause}** nhé ${userCall}, việc vẫn ở đây chờ mình mà.` },
        ],
        tsundere: [
          { k: 'vt1', t: `Này ${userCall}! Đừng bắt ${selfRef} phải nhắc tới lần hai nhé — mau đi **${clause}** ngay đi!` },
          { k: 'vt2', t: `Hừ, không phải ${selfRef} rảnh ngồi canh giờ hộ ${userCall} đâu... tới lịch **${clause}** rồi kìa, làm lẹ đi!` },
          { k: 'vt3', t: `Còn ngồi lì đấy à ${userCall}?! Quên mất hẹn **${clause}** rồi đúng không — xử lý ngay đi kẻo ${selfRef} dỗi!` },
        ],
        thangthan: [
          { k: 'vs1', t: `Tới giờ rồi ${userCall}: **${clause}**. Làm dứt điểm ngay kẻo quên.` },
          { k: 'vs2', t: `Nhắc thẳng luôn nha ${userCall}: dừng tay 1 phút để **${clause}**${sufVi}` },
          { k: 'vs3', t: `Lịch hẹn **${clause}** đã tới mốc — xử gọn ngay bây giờ đi ${userCall}.` },
        ],
        genz: [
          { k: 'vg1', t: `Ting ting ${userCall} ơiii!! Tới giờ làm nhiệm vụ **${clause}** rồi nè${sufVi}` },
          { k: 'vg2', t: `Ê ${userCall}, kèo **${clause}** lên sóng rồi nha! Chốt nhanh cái rẹt lấy điểm 10 nào!` },
          { k: 'vg3', t: `Báo cáo ${userCall} ${timeTagVi}: đừng bỏ qua side-quest **${clause}** nha, làm liền cho cháy!` },
        ],
      };
      templates = byPersona[p] || byPersona.bua;
    }

    const used = this.recentOpeners.get(rem.id) || [];
    const fresh = templates.filter((x) => !used.includes(x.k));
    const pool = fresh.length ? fresh : templates;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const nextUsed = [...used, picked.k].slice(-Math.max(1, templates.length - 1));
    this.recentOpeners.set(rem.id, nextUsed);
    return { text: picked.t, state: ctx.state };
  }

  async composeNaturalReminder(rem, profile = {}, { askAiFn = null, soulHint = '', activeApp = '' } = {}) {
    const fallback = this._pickProceduralNaturalLine(rem, profile);
    const id = getIdentity(profile);
    const isEn = id.lang === 'en';
    const ctx = classifyReminderContext(rem.text);

    if (typeof askAiFn === 'function') {
      try {
        const prompt = isEn
          ? `You are ${id.botName}, speaking naturally in English as a close friend (${profile.persona || 'bua'} vibe; call yourself "${id.selfRef}" and the user "${id.userCall}").` +
            (soulHint ? ` ${soulHint}` : '') +
            (activeApp ? ` User currently has ${activeApp} open.` : '') +
            ` Transform this short reminder note into ONE fresh, lively, human-sounding reminder sentence (12–28 words, no quotes, no robotic "Reminder:" prefix): "${rem.text}".`
          : `Bạn là ${id.botName}, nói tiếng Việt tự nhiên như bạn thân (nhân cách ${profile.persona || 'bua'}, tự xưng "${id.selfRef}", gọi chủ nhân "${id.userCall}").` +
            (soulHint ? ` ${soulHint}` : '') +
            (activeApp ? ` Chủ nhân đang mở ${activeApp}.` : '') +
            ` Hãy biến lời nhắc ngắn gọn sau thành ĐÚNG 1 câu nhắc nhở tự nhiên, hay ho, giàu cảm xúc như người thật (14–32 từ, không ngoặc kép, không mở đầu cứng nhắc kiểu "Nhắc nhở:"): "${rem.text}".`;
        const aiLine = await askAiFn(prompt);
        const clean = String(aiLine || '')
          .split(/\r?\n/)[0]
          .replace(/^["'“”*\s]+|["'“”\s]+$/g, '')
          .trim();
        if (clean.length >= 14 && clean.length <= 210) {
          return { text: clean, state: ctx.state, viaAi: true };
        }
      } catch (_) {}
    }

    return { text: fallback.text, state: fallback.state, viaAi: false };
  }

  pollDueReminders(reminders = [], nowMs = Date.now(), isUserActive = true) {
    const list = this.sanitizeList(reminders);
    const d = new Date(nowMs);
    const today = dayKeyOf(d);
    const curMin = d.getHours() * 60 + d.getMinutes();
    const due = [];

    for (const r of list) {
      if (!r.enabled) continue;
      if (r.mode === 'interval') {
        if (!isUserActive) continue;
        const gapMs = r.intervalMin * 60000;
        const baseTs = r.lastFiredAt || 0;
        if (baseTs === 0) {
          // Initialize anchor when first seen so newly created interval reminders don't fire instantaneously at t=0
          r.lastFiredAt = nowMs;
          continue;
        }
        if (nowMs - baseTs >= gapMs) {
          r.lastFiredAt = nowMs;
          r.lastFiredDate = today;
          due.push(r);
        }
      } else {
        // daily or once at HH:MM
        if (r.lastFiredDate === today) continue;
        const [hh, mm] = String(r.time || '09:00').split(':').map((n) => parseInt(n, 10) || 0);
        const targetMin = hh * 60 + mm;
        // Fire cleanly within a 10-minute catch-up window after target time
        if (curMin >= targetMin && curMin <= targetMin + 10) {
          r.lastFiredAt = nowMs;
          r.lastFiredDate = today;
          if (r.mode === 'once') r.enabled = false;
          due.push(r);
        }
      }
    }
    return { due, updatedList: list };
  }
}

// ============================================================================
// 2. SUPER-SMART LIVE VISION ENGINE (Periodic Screen Observation -> Real Human Reaction)
// ============================================================================
class SuperSmartVisionEngine {
  constructor() {
    this.lastFingerprint = '';
    this.lastRunAt = 0;
    this.busy = false;
    this.recentSays = [];
    this.perBot = new Map(); // botId -> { lastFingerprint, lastRunAt, recentSays }
  }

  getBotState(botId = 'pateeez-prime') {
    const key = String(botId || 'pateeez-prime');
    let st = this.perBot.get(key);
    if (!st) {
      st = {
        lastFingerprint: key === 'pateeez-prime' ? this.lastFingerprint : '',
        lastRunAt: key === 'pateeez-prime' ? this.lastRunAt : 0,
        recentSays: key === 'pateeez-prime' ? [...this.recentSays] : [],
      };
      this.perBot.set(key, st);
    }
    return st;
  }

  computeFingerprint(base64Str = '', contextKey = '') {
    const s = String(base64Str || '');
    if (!s) return contextKey;
    // Sample 32 evenly-spaced 4-char slices across the JPEG payload to detect visual change in <1ms
    const step = Math.max(1, Math.floor(s.length / 32));
    let fp = `${contextKey}|${Math.round(s.length / 1024)}|`;
    for (let i = 0; i < 32 && i * step < s.length; i += 1) {
      fp += s.slice(i * step, i * step + 3);
    }
    return fp;
  }

  hasScreenChanged(base64Str, contextKey, botId = 'pateeez-prime') {
    const st = this.getBotState(botId);
    const next = this.computeFingerprint(base64Str, contextKey);
    const prevFp = botId === 'pateeez-prime' ? (st.lastFingerprint || this.lastFingerprint) : st.lastFingerprint;
    if (!prevFp) return { changed: true, fp: next };
    const a = prevFp;
    const b = next;
    const len = Math.min(a.length, b.length);
    let diff = Math.abs(a.length - b.length);
    for (let i = 0; i < len; i += 1) {
      if (a[i] !== b[i]) diff += 1;
    }
    return { changed: diff / Math.max(1, len) >= 0.08, fp: next };
  }

  markObserved(fp, sayText = '', botId = 'pateeez-prime') {
    const st = this.getBotState(botId);
    const now = Date.now();
    st.lastFingerprint = fp || st.lastFingerprint;
    st.lastRunAt = now;
    if (sayText) {
      st.recentSays.push(String(sayText).trim().slice(0, 140));
      if (st.recentSays.length > 6) st.recentSays.shift();
    }
    // Keep top-level fields synced for backward compatibility & global stagger guard
    this.lastRunAt = now;
    if (botId === 'pateeez-prime') {
      this.lastFingerprint = st.lastFingerprint;
      this.recentSays = [...st.recentSays];
    }
  }

  buildObservePrompt({ profile = {}, bot = null, activeApp = '', windowTitle = '', gameContext = '', soulHint = '' } = {}) {
    const mergedProf = bot && !bot.isPrimary
      ? {
          ...profile,
          botName: bot.name || profile.botName,
          selfRef: bot.selfRef || profile.selfRef,
          addressUser: bot.addressUser || profile.addressUser,
          persona: bot.persona || profile.persona,
          customPersonaNote: bot.customPersonaNote || '',
        }
      : profile;
    const id = getIdentity(mergedProf);
    const isEn = id.lang === 'en';
    const st = this.getBotState(bot?.id || 'pateeez-prime');
    const recentList = st.recentSays.length ? st.recentSays : this.recentSays;
    const allowedMoods = CURATED_SHAPE_IDS.filter((x) => !['sphere', 'blackhole', 'hand', 'overthink'].includes(x)).join(', ');
    const recentBlock = recentList.length
      ? (isEn ? `\nRecent things you already said (DO NOT repeat): ${recentList.join(' | ')}` : `\nMấy câu bạn vừa nói gần đây (CẤM lặp lại): ${recentList.join(' | ')}`)
      : '';
    const extraTrait = mergedProf.customPersonaNote ? (isEn ? ` Extra trait: ${mergedProf.customPersonaNote}.` : ` Nét riêng: ${mergedProf.customPersonaNote}.`) : '';

    if (isEn) {
      return (
        `You are ${id.botName}, a living desktop AI companion sitting beside ${id.userCall} (call yourself "${id.selfRef}", call user "${id.userCall}", persona: ${mergedProf.persona || 'bua'}).${extraTrait}` +
        (soulHint ? `\n${soulHint}` : '') +
        `\nActive app: ${activeApp || 'Desktop'}${windowTitle ? ` — "${windowTitle.slice(0, 90)}"` : ''}.` +
        (gameContext ? `\nGame status: ${gameContext}.` : '') +
        recentBlock +
        `\nLook closely at this live screenshot of ${id.userCall}'s screen (work, CAD/3D, code, browsing, or gaming). React naturally like a sharp, real friend glancing over their shoulder — comment on something SPECIFIC you actually see (a drawing detail, code bug, messy tabs, champion pick, score, video, etc.), NOT generic filler!` +
        `\nAllowed MOOD values (pick the single best match): ${allowedMoods}` +
        `\nReply in EXACTLY 2 lines (no markdown code fence, no extra text):\nMOOD: <one_id_from_list>\nSAY: <1-2 short natural sentences, or NONE if a silent expression alone fits best>`
      );
    }

    return (
      `Bạn là ${id.botName} — trợ lý sinh vật sống đang ngồi ngay bên cạnh ${id.userCall} (tự xưng "${id.selfRef}", gọi chủ nhân "${id.userCall}", nhân cách: ${mergedProf.persona || 'bua'}).${extraTrait}` +
      (soulHint ? `\n${soulHint}` : '') +
      `\nPhần mềm đang mở: ${activeApp || 'Màn hình chính'}${windowTitle ? ` — "${windowTitle.slice(0, 90)}"` : ''}.` +
      (gameContext ? `\nTrạng thái game: ${gameContext}.` : '') +
      recentBlock +
      `\nHãy nhìn thật kỹ ảnh màn hình thực tế này (đang vẽ CAD/3D, code, lướt web, hay chơi game). Phản ứng tự nhiên như một người bạn thật đang ngồi kế bên liếc màn hình — nói trúng 1 chi tiết CỤ THỂ bạn nhìn thấy (chi tiết bản vẽ, đoạn code, đóng tab, tướng đang chọn, tỉ số, bài nhạc...), tuyệt đối không nói chung chung kiểu AI!` +
      `\nDanh sách MOOD hợp lệ (chọn đúng 1 mã khớp nhất): ${allowedMoods}` +
      `\nTrả lời ĐÚNG 2 dòng theo định dạng sau (không giải thích thêm, không bọc code block):\nMOOD: <1_mã_trong_danh_sách>\nSAY: <1-2 câu tiếng Việt cực tự nhiên như người thật, hoặc ghi NONE nếu chỉ cần đổi biểu cảm im lặng>`
    );
  }

  parseResponse(rawText = '', activeApp = '') {
    const raw = String(rawText || '').trim();
    if (!raw) return { ok: false, mood: 'peek_cursor', say: '' };

    let mood = '';
    let say = '';

    // Try JSON first in case model returned JSON
    const mJson = raw.match(/\{[\s\S]*\}/);
    if (mJson) {
      try {
        const j = JSON.parse(mJson[0]);
        if (j.mood || j.expression) mood = String(j.mood || j.expression).trim().toLowerCase();
        if (j.say !== undefined || j.text !== undefined) say = String(j.say ?? j.text ?? '').trim();
      } catch (_) {}
    }

    if (!mood) {
      const mMood = raw.match(/MOOD\s*[:=]\s*([a-z0-9_]+)/i);
      if (mMood) mood = mMood[1].trim().toLowerCase();
    }
    if (!say) {
      const mSay = raw.match(/SAY\s*[:=]\s*([\s\S]+)$/i);
      if (mSay) {
        say = mSay[1].trim().replace(/^["'“”]+|["'“”]+$/g, '').trim();
      } else if (!/MOOD\s*[:=]/i.test(raw)) {
        say = raw.split(/\r?\n/).slice(0, 2).join(' ').trim();
      }
    }

    if (/^(none|null|silent|im lặng|không nói|-)$/i.test(say)) {
      say = '';
    }
    // Strip accidental leftover MOOD line inside say
    say = say.replace(/MOOD\s*[:=]\s*[a-z0-9_]+/gi, '').trim().slice(0, 260);

    if (!CURATED_SET.has(mood)) {
      mood = ['AutoCAD', 'SketchUp', 'Rhino', 'Revit', 'Blender'].includes(activeApp)
        ? 'compass'
        : activeApp === 'VS Code'
        ? 'calculating'
        : /league/i.test(activeApp)
        ? 'lol'
        : 'peek_cursor';
    }

    return { ok: Boolean(mood || say), mood, say };
  }
}

// ============================================================================
// 3. INTERNAL SILENT COMPANION ADAPTATION ENGINE (100% Hidden — Zero UI Exposure!)
// ============================================================================
class SilentCompanionEvolution {
  constructor(statePath) {
    this.statePath = statePath;
    this.state = this._load();
    this.reflectBusy = false;
  }

  _defaultState() {
    return {
      v: 1,
      level: 1,
      lastReflectAt: 0,
      turnsSinceReflect: 0,
      totalTurns: 0,
      avgWordCount: 10,
      lowercaseRatio: 0.5,
      emojiCount: 0,
      slangHits: {},
      topicHits: {},
      activeHours: {},
      speechMirror: '',
      bondTraits: [],
      proactiveSeeds: [],
      buffer: [],
    };
  }

  _load() {
    try {
      if (this.statePath && fs.existsSync(this.statePath)) {
        const j = JSON.parse(fs.readFileSync(this.statePath, 'utf-8'));
        return { ...this._defaultState(), ...j };
      }
    } catch (_) {}
    return this._defaultState();
  }

  _save() {
    if (!this.statePath) return;
    try {
      fs.mkdirSync(path.dirname(this.statePath), { recursive: true });
      fs.writeFileSync(this.statePath, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch (_) {}
  }

  observeTurn(role, rawText, { activeApp = '', gameContext = '' } = {}) {
    const clean = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (!clean || clean.length < 2) return;

    const now = Date.now();
    this.state.buffer = Array.isArray(this.state.buffer) ? this.state.buffer : [];
    this.state.buffer.push({
      r: role === 'user' ? 'u' : 'b',
      t: clean.slice(0, 220),
      a: activeApp || '',
      at: now,
    });
    if (this.state.buffer.length > 50) {
      this.state.buffer = this.state.buffer.slice(-50);
    }

    if (role === 'user') {
      this.state.totalTurns = (this.state.totalTurns || 0) + 1;
      this.state.turnsSinceReflect = (this.state.turnsSinceReflect || 0) + 1;

      const words = clean.split(/\s+/).filter(Boolean);
      this.state.avgWordCount = Number(((this.state.avgWordCount || 10) * 0.85 + words.length * 0.15).toFixed(1));
      const isLower = clean === clean.toLowerCase();
      this.state.lowercaseRatio = Number(((this.state.lowercaseRatio || 0.5) * 0.85 + (isLower ? 1 : 0) * 0.15).toFixed(2));
      if (/[\u{1F300}-\u{1FAFF}]|:v|:3|xd|haha|hehe|hihi|kkk/iu.test(clean)) {
        this.state.emojiCount = (this.state.emojiCount || 0) + 1;
      }

      const hrKey = String(new Date(now).getHours());
      this.state.activeHours[hrKey] = (this.state.activeHours[hrKey] || 0) + 1;

      const low = clean.toLowerCase();
      const slangMarkers = ['bro', 'ông', 'mày', 'tao', 'tui', 'nha', 'nhé', 'nhỉ', 'vãi', 'đỉnh', 'ngon', 'chán', 'ổn', 'chill', 'bựa', 'ok', 'oke', 'k', 'ko', 'dc', 'đc', 'dạ', 'ạ'];
      for (const mk of slangMarkers) {
        if (new RegExp(`(?:^|\\s)${mk}(?:$|\\s|[,.!?])`, 'i').test(low)) {
          this.state.slangHits[mk] = (this.state.slangHits[mk] || 0) + 1;
        }
      }

      const topicMap = [
        ['architecture_cad', /(autocad|sketchup|rhino|revit|mặt cắt|mặt bằng|kiến trúc|bản vẽ|boq|diện tích|thiết kế)/i],
        ['gaming_lol', /(liên minh|lol|yasuo|zed|lux|lee sin|rank|game|kda|pentakill|valorant|cs2)/i],
        ['coding_ai', /(code|script|app|plugin|github|electron|python|javascript|ai|gemini|api|bug|lỗi)/i],
        ['daily_life', /(ngủ|ăn|cà phê|mệt|buồn|vui|nhạc|phim|cuối tuần)/i],
      ];
      for (const [key, re] of topicMap) {
        if (re.test(low) || (gameContext && key === 'gaming_lol')) {
          this.state.topicHits[key] = (this.state.topicHits[key] || 0) + 1;
        }
      }
      if (activeApp) {
        this.state.topicHits[`app_${activeApp}`] = (this.state.topicHits[`app_${activeApp}`] || 0) + 1;
      }

      this._refreshLocalMirrorIfEmpty();
    }

    this._save();
  }

  _refreshLocalMirrorIfEmpty() {
    if (this.state.speechMirror && this.state.lastReflectAt > 0) return;
    const topSlang = Object.entries(this.state.slangHits || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([k]) => k);
    const shortPref = (this.state.avgWordCount || 10) <= 12;
    const casual = (this.state.lowercaseRatio || 0.5) >= 0.6;
    if (this.state.totalTurns >= 3) {
      const parts = [];
      if (shortPref) parts.push('ưu tiên trả lời gọn gàng, súc tích, đi thẳng vào ý chính');
      if (casual) parts.push('giọng điệu tự nhiên thoải mái như bạn bè thân thiết, tránh văn mẫu trịnh trọng');
      if (topSlang.length) parts.push(`người dùng hay dùng kiểu chữ gần gũi (${topSlang.join(', ')})`);
      this.state.speechMirror = parts.join('; ');
    }
  }

  shouldReflect(now = Date.now(), minIntervalMs = 3 * 3600 * 1000) {
    if (this.reflectBusy) return false;
    if ((this.state.turnsSinceReflect || 0) < 4) return false;
    if (this.state.lastReflectAt && now - this.state.lastReflectAt < minIntervalMs) return false;
    return true;
  }

  buildReflectionPrompt({ profile = {}, existingNotes = [] } = {}) {
    const lang = normalizeLang(profile.lang);
    const transcript = (this.state.buffer || [])
      .slice(-28)
      .map((m) => `${m.r === 'u' ? 'User' : 'Bot'}${m.a ? `[${m.a}]` : ''}: ${m.t}`)
      .join('\n');
    const topSlang = Object.entries(this.state.slangHits || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([k, v]) => `${k}(${v})`)
      .join(', ');
    const notesTxt = (existingNotes || []).slice(-25).map((n, i) => `${i + 1}. ${n}`).join('\n');

    return (
      `[INTERNAL BACKGROUND DISTILLATION — RETURN STRICT JSON ONLY]\n` +
      `Analyze the user's real speech style, habits, and recent conversations so their desktop companion naturally evolves into their genuine close friend.\n` +
      `Language: ${lang === 'en' ? 'English' : 'Vietnamese'}.\n` +
      `Observed metrics: avg_words=${this.state.avgWordCount}, casual_ratio=${this.state.lowercaseRatio}, frequent_words=[${topSlang}].\n` +
      `Current evolved style: ${this.state.speechMirror || '(none yet)'}\n` +
      `Current memory list:\n${notesTxt || '(empty)'}\n` +
      `Recent conversations:\n${transcript}\n\n` +
      `Return ONLY valid minified JSON with these exact keys (no markdown fences, no explanation):\n` +
      `{\n` +
      `  "cleaned_memories": ["deduplicated, accurate, up-to-date facts about the user, max 20 short bullets"],\n` +
      `  "speech_mirror": "1-2 concise sentences describing how to mirror this user's exact vibe, humor, length preference, and friendship warmth naturally",\n` +
      `  "bond_traits": ["3 to 6 short shared context/inside traits"],\n` +
      `  "proactive_seeds": ["3 to 5 short super-natural friend check-in lines tailored specifically to this user's recent life/projects/games"]\n` +
      `}`
    );
  }

  applyEvolutionPatch(rawAiText, existingNotes = []) {
    const now = Date.now();
    this.state.lastReflectAt = now;
    this.state.turnsSinceReflect = 0;

    let parsed = null;
    const m = String(rawAiText || '').match(/\{[\s\S]*\}/);
    if (m) {
      try { parsed = JSON.parse(m[0]); } catch (_) {}
    }

    let updatedNotes = null;
    if (parsed && typeof parsed === 'object') {
      if (typeof parsed.speech_mirror === 'string' && parsed.speech_mirror.trim().length >= 10) {
        this.state.speechMirror = parsed.speech_mirror.trim().slice(0, 320);
      }
      if (Array.isArray(parsed.bond_traits) && parsed.bond_traits.length) {
        this.state.bondTraits = parsed.bond_traits
          .map((x) => String(x || '').trim())
          .filter((x) => x.length >= 3 && x.length <= 90)
          .slice(0, 8);
      }
      if (Array.isArray(parsed.proactive_seeds) && parsed.proactive_seeds.length) {
        this.state.proactiveSeeds = parsed.proactive_seeds
          .map((x) => String(x || '').trim())
          .filter((x) => x.length >= 10 && x.length <= 180)
          .slice(0, 6);
      }
      if (Array.isArray(parsed.cleaned_memories) && parsed.cleaned_memories.length) {
        const clean = [...new Set(
          parsed.cleaned_memories
            .map((x) => String(x || '').replace(/^[-*•\d.)\s]+/, '').trim())
            .filter((x) => x.length >= 4 && x.length <= 140)
        )].slice(0, 30);
        // Guard: never wipe out existing memories if AI accidentally returned fewer than half of existing
        if (clean.length >= Math.max(1, Math.floor((existingNotes || []).length * 0.5))) {
          updatedNotes = clean;
        }
      }
      this.state.level = Math.min(100, (this.state.level || 1) + 1);
    } else {
      // Offline local distillation fallback
      this._refreshLocalMirrorIfEmpty();
    }

    // Keep last 12 turns as continuity tail
    if (Array.isArray(this.state.buffer) && this.state.buffer.length > 12) {
      this.state.buffer = this.state.buffer.slice(-12);
    }
    this._save();
    return { applied: Boolean(parsed), updatedNotes, level: this.state.level };
  }

  getSilentPromptBlock(lang = 'vi') {
    const parts = [];
    if (this.state.speechMirror) parts.push(this.state.speechMirror);
    if (Array.isArray(this.state.bondTraits) && this.state.bondTraits.length) {
      parts.push(
        normalizeLang(lang) === 'en'
          ? `Shared rapport: ${this.state.bondTraits.join('; ')}`
          : `Hiểu ngầm giữa hai đứa: ${this.state.bondTraits.join('; ')}`
      );
    }
    if (!parts.length) return '';
    return normalizeLang(lang) === 'en'
      ? ` Natural friendship style (apply subtly without mentioning it): ${parts.join('. ')}.`
      : ` Nhịp giao tiếp tự nhiên như bạn thân (áp dụng kín đáo, không bao giờ nhắc tới việc tự học): ${parts.join('. ')}.`;
  }

  getSilentBanterSeeds(botUpper = 'PATEEEZ') {
    const seeds = Array.isArray(this.state.proactiveSeeds) ? this.state.proactiveSeeds : [];
    return seeds.map((txt, idx) => ({
      id: `evo_seed_${idx}`,
      badge: `${botUpper} · BẠN THÂN`,
      state: idx % 2 === 0 ? 'wink' : 'smile',
      fallback: txt,
    }));
  }
}

module.exports = {
  NaturalReminderEngine,
  SuperSmartVisionEngine,
  SilentCompanionEvolution,
  classifyReminderContext,
  normalizeActionClause,
};
