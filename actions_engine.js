/* PATEEEZ V2.1 Open-Source Engine — Persistent Win32 Bridge, 0.3s Zero-Click GTX Translator, Community Skills Vault, Auto-Memory & Bilingual Smart Windows Actions */
const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline');
const { spawn } = require('child_process');
const { getIdentity } = require('./proactive_engine');
const { normalizeLang } = require('./i18n');

// ============================================================================
// 1. PERSISTENT WIN32 DAEMON BRIDGE (<3ms Foreground, Fullscreen, Copy/Paste, Media)
// ============================================================================
class WinDaemonBridge {
  constructor(scriptPath) {
    this.scriptPath = scriptPath;
    this.proc = null;
    this.queue = [];
    this.lastExternalHwnd = 0;
    this.lastExternalApp = { hwnd: 0, pid: 0, proc: '', title: '', appName: '', fullscreen: false };
  }

  ensureStarted() {
    if (process.platform !== 'win32' || !fs.existsSync(this.scriptPath)) return;
    if (this.proc && !this.proc.killed && this.proc.exitCode === null) return;
    const p = spawn(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', this.scriptPath],
      { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true }
    );
    this.proc = p;
    const rl = readline.createInterface({ input: p.stdout, crlfDelay: Infinity });
    rl.on('line', (line) => {
      const next = this.queue.shift();
      if (next) next.resolve(line);
    });
    const failAll = () => {
      this.proc = null;
      while (this.queue.length) {
        const item = this.queue.shift();
        item.reject(new Error('WinDaemon stopped'));
      }
    };
    p.on('exit', failAll);
    p.on('error', failAll);
  }

  send(...parts) {
    if (process.platform !== 'win32' || !fs.existsSync(this.scriptPath)) {
      return Promise.resolve('OK');
    }
    this.ensureStarted();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const idx = this.queue.findIndex((q) => q.timer === timer);
        if (idx >= 0) this.queue.splice(idx, 1);
        reject(new Error(`WinDaemon timeout: ${parts[0]}`));
      }, 6000);
      this.queue.push({
        timer,
        resolve: (line) => {
          clearTimeout(timer);
          resolve(line);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        },
      });
      try {
        this.proc.stdin.write(parts.join('\t') + '\n', 'utf8');
      } catch (err) {
        clearTimeout(timer);
        reject(err);
      }
    });
  }

  async getForegroundInfo(ownPid = process.pid) {
    try {
      const raw = await this.send('FG_INFO', String(ownPid));
      if (!raw || !raw.startsWith('OK ')) return this.lastExternalApp;
      const info = JSON.parse(raw.slice(3));
      const appName = classifyWorkApp(info.proc, info.title);
      const enriched = { ...info, appName };
      if (
        !info.isSelf &&
        info.hwnd > 0 &&
        !['Progman', 'WorkerW', 'Shell_TrayWnd', 'Shell_SecondaryTrayWnd'].includes(info.cls)
      ) {
        this.lastExternalHwnd = info.hwnd;
        this.lastExternalApp = enriched;
      }
      return enriched;
    } catch (_) {
      return this.lastExternalApp;
    }
  }

  async copySelection() {
    const raw = await this.send('COPY_SEL');
    if (raw && raw.startsWith('OK ')) {
      const h = Number(raw.slice(3).trim()) || 0;
      if (h > 0) this.lastExternalHwnd = h;
      return h;
    }
    return 0;
  }

  async pasteToLastWindow(targetHwnd = 0) {
    const h = targetHwnd || this.lastExternalHwnd;
    if (!h) return false;
    const raw = await this.send('PASTE_TO', String(h)).catch(() => 'ERR');
    return Boolean(raw && raw.startsWith('OK'));
  }

  async mediaKey(vk, repeat = 1) {
    const raw = await this.send('MEDIA_KEY', String(vk), String(repeat)).catch(() => 'ERR');
    return Boolean(raw && raw.startsWith('OK'));
  }

  async hardenWindows(hwndList = []) {
    const clean = hwndList.filter(Boolean);
    if (!clean.length) return false;
    const raw = await this.send('HARDEN', clean.join(',')).catch(() => 'ERR');
    return Boolean(raw && raw.startsWith('OK'));
  }

  async ensureTopmost(hwndList = []) {
    const clean = hwndList.filter(Boolean);
    if (!clean.length) return false;
    const raw = await this.send('TOPMOST', clean.join(',')).catch(() => 'ERR');
    return Boolean(raw && raw.startsWith('OK'));
  }

  async getMouseButtons() {
    const raw = await this.send('MOUSE_BTN').catch(() => 'OK 0');
    if (raw && raw.startsWith('OK ')) return parseInt(raw.slice(3).trim(), 10) || 0;
    return 0;
  }

  async areKeysDown(vks = []) {
    const clean = (Array.isArray(vks) ? vks : []).filter((n) => Number.isFinite(n) && n > 0);
    if (!clean.length) return false;
    const raw = await this.send('KEYS_DOWN', clean.join(',')).catch(() => 'OK 0');
    return Boolean(raw && raw.trim() === 'OK 1');
  }

  async sampleRectLuma(x, y, w, h) {
    const raw = await this.send('LUMA', String(Math.round(x)), String(Math.round(y)), String(Math.max(8, Math.round(w))), String(Math.max(8, Math.round(h)))).catch(() => 'OK 30');
    if (raw && raw.startsWith('OK ')) {
      const v = parseInt(raw.slice(3).trim(), 10);
      return Number.isFinite(v) ? v : 30;
    }
    return 30;
  }

  async sampleRingSurface(cx, cy, radius = 78) {
    const raw = await this.send(
      'SURFACE',
      String(Math.round(cx)),
      String(Math.round(cy)),
      String(Math.max(36, Math.round(radius)))
    ).catch(() => 'OK 30 18 22 36');
    if (raw && raw.startsWith('OK ')) {
      const parts = raw.slice(3).trim().split(/\s+/).map((n) => parseInt(n, 10));
      if (parts.length >= 4 && parts.every(Number.isFinite)) {
        return { luma: parts[0], r: parts[1], g: parts[2], b: parts[3] };
      }
      if (Number.isFinite(parts[0])) {
        return { luma: parts[0], r: parts[0], g: parts[0], b: parts[0] };
      }
    }
    return { luma: 30, r: 18, g: 22, b: 36 };
  }

  async captureBackdrop(x, y, w, h, maxW = 240) {
    const raw = await this.send(
      'BACKDROP',
      String(Math.round(x)),
      String(Math.round(y)),
      String(Math.max(16, Math.round(w))),
      String(Math.max(16, Math.round(h))),
      String(Math.max(32, Math.round(maxW)))
    ).catch(() => 'OK 30 ');
    if (raw && raw.startsWith('OK ')) {
      const body = raw.slice(3);
      const sp = body.indexOf(' ');
      const luma = parseInt(sp >= 0 ? body.slice(0, sp) : body, 10);
      const dataUrl = sp >= 0 ? body.slice(sp + 1).trim() : '';
      return {
        luma: Number.isFinite(luma) ? luma : 30,
        dataUrl: dataUrl.startsWith('data:image/') ? dataUrl : '',
      };
    }
    return { luma: 30, dataUrl: '' };
  }

  async snapScreenToFile(x, y, w, h, outBmpPath) {
    if (!outBmpPath) return { ok: false, w: 0, h: 0 };
    const raw = await this.send(
      'SNAP_FILE',
      String(Math.round(x)),
      String(Math.round(y)),
      String(Math.max(16, Math.round(w))),
      String(Math.max(16, Math.round(h))),
      String(outBmpPath)
    ).catch(() => 'ERR');
    if (raw && raw.startsWith('OK ')) {
      const [rw, rh] = raw.slice(3).trim().split(/\s+/).map((n) => parseInt(n, 10));
      if (rw > 0 && rh > 0) return { ok: true, w: rw, h: rh };
    }
    return { ok: false, w: 0, h: 0 };
  }

  async cropSnipToFile(sx, sy, sw, sh, outPngPath) {
    if (!outPngPath) return { ok: false, thumbDataUrl: '' };
    const raw = await this.send(
      'CROP_SNAP',
      String(Math.max(0, Math.round(sx))),
      String(Math.max(0, Math.round(sy))),
      String(Math.max(1, Math.round(sw))),
      String(Math.max(1, Math.round(sh))),
      String(outPngPath)
    ).catch(() => 'ERR');
    if (raw && raw.startsWith('OK ')) {
      const thumb = raw.slice(3).trim();
      return { ok: true, thumbDataUrl: thumb.startsWith('data:image/') ? thumb : '' };
    }
    return { ok: false, thumbDataUrl: '' };
  }

  async clearSnipCache() {
    await this.send('CLEAR_SNAP').catch(() => {});
  }

  async ocrFile(filePath) {
    if (!filePath || !fs.existsSync(filePath)) return '';
    const raw = await this.send('OCR_FILE', filePath).catch(() => 'OK ');
    return raw && raw.startsWith('OK ') ? raw.slice(3).trim() : '';
  }

  async matchRunningProcs(procNames = []) {
    if (!Array.isArray(procNames) || !procNames.length) return [];
    const raw = await this.send('PROC_MATCH', procNames.join(',')).catch(() => 'OK ');
    if (!raw || !raw.startsWith('OK ')) return [];
    return raw
      .slice(3)
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }

  quit() {
    if (this.proc) {
      try { this.proc.stdin.write('QUIT\n', 'utf8'); } catch (_) {}
      try { this.proc.stdin.end(); } catch (_) {}
      try { this.proc.unref(); } catch (_) {}
      this.proc = null;
    }
  }
}

function classifyWorkApp(proc = '', title = '') {
  const p = String(proc || '').toLowerCase();
  const t = String(title || '').toLowerCase();
  if (p === 'league of legends' || t.includes('league of legends')) return 'League of Legends';
  if (p === 'leagueclientux' || p === 'leagueclient') return 'League of Legends';
  if (p.includes('valorant') || t === 'valorant') return 'VALORANT';
  if (p === 'cs2' || p === 'csgo' || t.includes('counter-strike')) return 'Counter-Strike 2';
  if (p === 'dota2' || t === 'dota 2') return 'Dota 2';
  if (p === 'genshinimpact' || p === 'yuanshen' || t.includes('genshin impact')) return 'Genshin Impact';
  if (p === 'tslgame' || t.includes('pubg')) return 'PUBG';
  if (p === 'fczf' || p === 'fifa4zf' || p === 'fconline' || t.includes('fc online')) return 'FC Online';
  if (p === 'steam' || p === 'epicgameslauncher' || p === 'riotclientux') return 'Gaming Launcher';
  if (p.includes('acad') || t.includes('autocad') || t.includes('.dwg')) return 'AutoCAD';
  if (p.includes('sketchup') || t.includes('sketchup') || t.includes('.skp')) return 'SketchUp';
  if (p.includes('rhino') || t.includes('rhinoceros')) return 'Rhino';
  if (p.includes('revit') || t.includes('autodesk revit')) return 'Revit';
  if (p.includes('blender')) return 'Blender';
  if (p === 'code' || t.includes('visual studio code')) return 'VS Code';
  if (p.includes('photoshop')) return 'Photoshop';
  if (p.includes('illustrator')) return 'Illustrator';
  if (p.includes('zalo')) return 'Zalo';
  if (p.includes('discord')) return 'Discord';
  if (p.includes('slack')) return 'Slack';
  if (p.includes('winword') || t.includes(' - word')) return 'Word';
  if (p.includes('excel') || t.includes(' - excel')) return 'Excel';
  if (p.includes('powerpnt') || t.includes('powerpoint')) return 'PowerPoint';
  if (p.includes('chrome')) return 'Chrome';
  if (p.includes('msedge')) return 'Edge';
  if (p.includes('browser') && t.includes('cốc cốc')) return 'Cốc Cốc';
  return '';
}

// ============================================================================
// 2. ZERO-CLICK 0.3s HYBRID INSTANT TRANSLATOR (Google GTX Endpoint — 0 VND, No API Key)
// ============================================================================
async function gtxRequest(text, targetLang) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
    targetLang
  )}&dt=t&q=${encodeURIComponent(text)}`;
  const r = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(4800),
  });
  if (!r.ok) throw new Error(`GTX HTTP ${r.status}`);
  const j = await r.json();
  const segments = Array.isArray(j?.[0]) ? j[0].map((seg) => (Array.isArray(seg) ? seg[0] || '' : '')).join('') : '';
  const detected = String(j?.[2] || 'auto').toLowerCase();
  return { translated: segments.trim(), srcLang: detected };
}

async function fastTranslateGtx(rawText, uiLang = 'vi', explicitTarget = '') {
  const clipped = String(rawText || '').trim().slice(0, 3600);
  if (!clipped) return { ok: false, error: 'Empty text' };
  const t0 = Date.now();
  const homeLang = normalizeLang(uiLang);

  try {
    if (explicitTarget) {
      const res = await gtxRequest(clipped, explicitTarget);
      return {
        ok: Boolean(res.translated),
        translated: res.translated,
        srcLang: res.srcLang,
        targetLang: explicitTarget,
        ms: Date.now() - t0,
      };
    }

    // Smart Auto-Flip: Foreign -> Home Language; Home Language -> Opposite (VI <-> EN)
    const firstTarget = homeLang;
    const first = await gtxRequest(clipped, firstTarget);
    const srcBase = first.srcLang.split('-')[0];
    if (srcBase === homeLang) {
      const flipTarget = homeLang === 'vi' ? 'en' : 'vi';
      const flipped = await gtxRequest(clipped, flipTarget);
      return {
        ok: Boolean(flipped.translated),
        translated: flipped.translated,
        srcLang: first.srcLang,
        targetLang: flipTarget,
        ms: Date.now() - t0,
      };
    }

    return {
      ok: Boolean(first.translated),
      translated: first.translated,
      srcLang: first.srcLang,
      targetLang: firstTarget,
      ms: Date.now() - t0,
    };
  } catch (err) {
    return { ok: false, error: err.message, ms: Date.now() - t0 };
  }
}

// ============================================================================
// 3. FOLDER-BACKED 2-WAY MEMORY VAULT & COMMUNITY SKILLS VAULT (Skills/*.md)
// ============================================================================
class MemoryVaultManager {
  constructor(vaultDir) {
    this.vaultDir = vaultDir;
    this.autoFile = path.join(vaultDir, 'KY_UC_TU_DONG.md');
    this.seenProjectFiles = new Set();
    this.ensureVault();
  }

  ensureVault(initialNotes = [], lang = 'vi') {
    try {
      fs.mkdirSync(this.vaultDir, { recursive: true });
      if (!fs.existsSync(this.autoFile)) {
        this.writeMarkdown(initialNotes, lang);
      }
    } catch (_) {}
  }

  writeMarkdown(notes = [], lang = 'vi') {
    try {
      fs.mkdirSync(this.vaultDir, { recursive: true });
      const clean = [...new Set((Array.isArray(notes) ? notes : []).map((s) => String(s || '').trim()).filter(Boolean))];
      const isEn = normalizeLang(lang) === 'en';
      const lines = isEn
        ? [
            '# PATEEEZ AUTO-MEMORY VAULT',
            '',
            '> Your companion passively records long-term context about your projects, work style, and preferences here.',
            '> Edit any bullet below in Notepad, or **drop any `.txt` / `.md` reference file** into this `Memory` folder — PATEEEZ reads them automatically!',
            '',
            '## Learned Memories',
            ...(clean.length ? clean.map((n) => `- ${n}`) : ['- (No memories yet — PATEEEZ learns naturally as you work and chat)']),
            '',
          ]
        : [
            '# KHO KÝ ỨC TỰ ĐỘNG CỦA PATEEEZ',
            '',
            '> Bot tự động ghi nhớ thông tin về bạn, công việc, bản vẽ/dự án và thói quen tại đây.',
            '> Bạn có thể sửa trực tiếp các gạch đầu dòng bên dưới bằng Notepad, hoặc **thả bất kỳ file `.txt` / `.md` nào** vào thư mục `Memory` này — Bot sẽ tự đọc hiểu mà không cần dạy chay!',
            '',
            '## Ký ức đã ghi nhận',
            ...(clean.length ? clean.map((n) => `- ${n}`) : ['- (Chưa có ký ức — Bot sẽ tự động tích lũy khi bạn dùng máy và trò chuyện)']),
            '',
          ];
      fs.writeFileSync(this.autoFile, lines.join('\r\n'), 'utf-8');
    } catch (_) {}
  }

  syncNotesWithDisk(profileNotes = [], lang = 'vi') {
    this.ensureVault(profileNotes, lang);
    let diskBullets = [];
    try {
      if (fs.existsSync(this.autoFile)) {
        const raw = fs.readFileSync(this.autoFile, 'utf-8');
        diskBullets = raw
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => /^[-*]\s+/.test(l) && !l.includes('(Chưa có ký ức') && !l.includes('(No memories yet'))
          .map((l) => l.replace(/^[-*]\s+/, '').trim())
          .filter(Boolean);
      }
    } catch (_) {}

    const merged = [...new Set([...diskBullets, ...(profileNotes || []).map((x) => String(x || '').trim()).filter(Boolean)])].slice(-40);
    if (merged.length !== diskBullets.length) {
      this.writeMarkdown(merged, lang);
    }
    return merged;
  }

  readExtraVaultDocs(maxChars = 2400) {
    try {
      if (!fs.existsSync(this.vaultDir)) return { docCount: 0, summary: '' };
      const files = fs
        .readdirSync(this.vaultDir)
        .filter((f) => /\.(md|txt)$/i.test(f) && f.toLowerCase() !== 'ky_uc_tu_dong.md');
      if (!files.length) return { docCount: 0, summary: '' };
      let combined = '';
      for (const f of files.slice(0, 6)) {
        const txt = fs.readFileSync(path.join(this.vaultDir, f), 'utf-8').replace(/\s+/g, ' ').trim();
        if (txt) {
          combined += `[${f}: ${txt.slice(0, 600)}] `;
          if (combined.length >= maxChars) break;
        }
      }
      return { docCount: files.length, summary: combined.slice(0, maxChars).trim() };
    } catch (_) {
      return { docCount: 0, summary: '' };
    }
  }

  observeWindowProject(appName, rawTitle, currentNotes = [], lang = 'vi') {
    if (!appName || !rawTitle) return null;
    const t = String(rawTitle).trim();
    let projectTag = '';
    const mCad = t.match(/([A-Za-z0-9_.\-\sÀ-ỹ]+\.(?:dwg|dxf|skp|3dm|rvt|blend|psd|ai|xlsx|docx|py|ts|tsx|rs))\b/i);
    if (mCad && mCad[1]) {
      const fn = mCad[1].trim().split(/[\\/]/).pop();
      if (fn && fn.length >= 4 && !/^drawing\d|^untitled/i.test(fn)) {
        projectTag =
          normalizeLang(lang) === 'en'
            ? `Recently worked on ${fn} in ${appName}`
            : `Gần đây làm việc với file ${fn} trên ${appName}`;
      }
    }
    if (!projectTag || this.seenProjectFiles.has(projectTag.toLowerCase())) return null;
    this.seenProjectFiles.add(projectTag.toLowerCase());
    const exists = (currentNotes || []).some((n) => String(n).toLowerCase() === projectTag.toLowerCase());
    return exists ? null : projectTag;
  }
}

// Community Skills Vault (%APPDATA%\pateeez\Skills\*.md)
class SkillsVaultManager {
  constructor(skillsDir) {
    this.skillsDir = skillsDir;
    this.ensureDefaultSkills();
  }

  ensureDefaultSkills() {
    try {
      fs.mkdirSync(this.skillsDir, { recursive: true });
      const existing = fs.readdirSync(this.skillsDir).filter((f) => /\.md$/i.test(f));
      if (existing.length > 0) return;

      const starters = {
        'code_reviewer.md': [
          '# Senior Code Reviewer',
          '> Finds real bugs, edge cases, security flaws, and performance bottlenecks.',
          '',
          'Act as a pragmatic Principal Engineer. Review the provided code or question with zero fluff: point out concrete bugs, race conditions, security risks, and provide the cleanest minimal fix.',
        ].join('\r\n'),
        'english_polisher.md': [
          '# Native English Polisher',
          '> Rewrites emails, docs, or messages into crisp, natural native English.',
          '',
          'Rewrite and polish the user text into natural, clear, idiomatic English. Provide: 1) Professional/Clean version, and 2) Friendly/Casual version.',
        ].join('\r\n'),
        'architect_advisor.md': [
          '# Architect & CAD/3D Advisor',
          '> Spatial layout, building codes, AutoCAD/SketchUp workflow & BOQ consultant.',
          '',
          'Act as a Senior Architect & BIM/3D Specialist. Give practical, dimension-accurate advice on floorplans, ergonomics, CAD/SketchUp modeling, materials, and construction feasibility.',
        ].join('\r\n'),
      };
      for (const [name, content] of Object.entries(starters)) {
        fs.writeFileSync(path.join(this.skillsDir, name), content, 'utf-8');
      }
    } catch (_) {}
  }

  listSkills() {
    this.ensureDefaultSkills();
    try {
      const files = fs.readdirSync(this.skillsDir).filter((f) => /\.md$/i.test(f));
      return files.map((file) => {
        const id = file.replace(/\.md$/i, '').toLowerCase().replace(/[^a-z0-9_-]/g, '_');
        const raw = fs.readFileSync(path.join(this.skillsDir, file), 'utf-8').trim();
        const lines = raw.split(/\r?\n/);
        let title = id;
        let desc = '';
        const bodyLines = [];
        for (const l of lines) {
          const tr = l.trim();
          if (tr.startsWith('# ') && title === id) {
            title = tr.slice(2).trim();
          } else if (tr.startsWith('> ') && !desc) {
            desc = tr.slice(2).trim();
          } else {
            bodyLines.push(l);
          }
        }
        return {
          id,
          cmd: `/skill:${id}`,
          file,
          title,
          desc: desc || bodyLines.join(' ').trim().slice(0, 80),
          prompt: bodyLines.join('\n').trim() || raw,
        };
      });
    } catch (_) {
      return [];
    }
  }
}

// Strip [[NHỚ: ...]] and [[REMEMBER: ...]] tags emitted autonomously by AI
function extractAndStripAiMemory(rawText) {
  let text = String(rawText || '');
  const learned = [];
  text = text.replace(/\[\[\s*(?:NHỚ|REMEMBER)\s*:\s*([^\]]+?)\s*\]\]/gi, (_m, fact) => {
    const cleanFact = String(fact || '').trim().replace(/^[-*•]+\s*/, '');
    if (cleanFact.length >= 3 && cleanFact.length <= 140) learned.push(cleanFact);
    return '';
  });
  text = text.replace(/\[\[\s*(?:NHỚ|REMEMBER)\s*:[^\]]*$/gi, '');
  return { cleanText: text.trim(), learned };
}

function autoExtractMemoryFacts(userText, existingNotes = []) {
  const s = String(userText || '').trim();
  if (s.length < 10 || s.length > 320 || s.includes('?')) return [];

  const patterns = [
    { re: /(?:mình|tôi|tui|tao|em|anh)\s+tên\s+(?:là\s+)?([A-ZÀ-Ỹ][\wÀ-ỹ\s]{1,24})/i, prefix: 'Tên chủ nhân: ' },
    { re: /(?:mình|tôi|tui|tao|em|anh)\s+làm\s+(?:nghề\s+|ở\s+|bên\s+)([^.,!;\n]{3,65})/i, prefix: 'Công việc: ' },
    { re: /(?:đang\s+làm|đang\s+chạy|đang\s+vẽ|đang\s+thiết\s+kế)\s+(?:dự\s+án|công\s+trình|hồ\s+sơ|app|phần\s+mềm)\s+([^.,!;\n]{2,70})/i, prefix: 'Dự án đang làm: ' },
    { re: /(?:deadline|hạn\s+nộp|phải\s+nộp|bàn\s+giao)\s+([^.,!;\n]{3,75})/i, prefix: 'Deadline: ' },
    { re: /(?:mình|tôi|tui|tao|em|anh)\s+(?:rất\s+)?thích\s+([^.,!;\n]{3,70})/i, prefix: 'Sở thích: ' },
    { re: /(?:mình|tôi|tui|tao|em|anh)\s+(?:không\s+thích|ghét)\s+([^.,!;\n]{3,70})/i, prefix: 'Không thích: ' },
    { re: /(?:từ\s+giờ|lần\s+sau)\s+(?:hãy|nhớ|đừng)\s+([^.,!;\n]{4,80})/i, prefix: 'Quy ước riêng: ' },
    { re: /\bmy\s+name\s+is\s+([A-Z][\w\s]{1,24})/i, prefix: 'User name: ' },
    { re: /\bi\s+(?:work\s+as|am\s+a|am\s+an)\s+([^.,!;\n]{3,65})/i, prefix: 'Role: ' },
    { re: /\bi(?:'m|\s+am)\s+(?:building|working\s+on|designing)\s+([^.,!;\n]{3,70})/i, prefix: 'Active project: ' },
    { re: /\b(?:from\s+now\s+on|always\s+remember\s+to)\s+([^.,!;\n]{4,80})/i, prefix: 'Preference: ' },
  ];

  const existingLower = new Set((existingNotes || []).map((n) => String(n || '').toLowerCase().trim()));
  const found = [];
  for (const pat of patterns) {
    const m = s.match(pat.re);
    if (m && m[1]) {
      const cleanVal = m[1].trim().replace(/\s+/g, ' ');
      if (cleanVal.length < 2) continue;
      const fact = `${pat.prefix}${cleanVal}`;
      if (!existingLower.has(fact.toLowerCase())) {
        existingLower.add(fact.toLowerCase());
        found.push(fact);
      }
    }
  }
  return found;
}

// ============================================================================
// 4. LIVE POMODORO & COUNTDOWN TIMER MANAGER (Visual Ring on Star Orb!)
// ============================================================================
class TimerManager {
  constructor({ onTick, onDone }) {
    this.onTick = onTick || (() => {});
    this.onDone = onDone || (() => {});
    this.activeTimer = null;
    this.interval = null;
  }

  start(durationSec, label = 'Timer') {
    this.cancel(false);
    const totalSec = Math.max(3, Math.min(12 * 3600, Math.round(durationSec)));
    const now = Date.now();
    this.activeTimer = {
      label: String(label || 'Timer').trim() || 'Timer',
      totalSec,
      startMs: now,
      endMs: now + totalSec * 1000,
    };
    this._emitTick();
    this.interval = setInterval(() => this._step(), 1000);
    return this.getStatus();
  }

  cancel(emit = true) {
    const had = Boolean(this.activeTimer);
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.activeTimer = null;
    if (emit) this.onTick({ active: false });
    return had;
  }

  getStatus() {
    if (!this.activeTimer) return { active: false };
    const remMs = Math.max(0, this.activeTimer.endMs - Date.now());
    const remainingSec = Math.ceil(remMs / 1000);
    const progress = 1 - remMs / (this.activeTimer.totalSec * 1000);
    return {
      active: true,
      label: this.activeTimer.label,
      totalSec: this.activeTimer.totalSec,
      remainingSec,
      formatted: formatMmSs(remainingSec),
      progress: Math.max(0, Math.min(1, progress)),
    };
  }

  _emitTick() {
    this.onTick(this.getStatus());
  }

  _step() {
    if (!this.activeTimer) return;
    const st = this.getStatus();
    if (st.remainingSec <= 0) {
      const doneTimer = { ...this.activeTimer };
      this.cancel(true);
      this.onDone(doneTimer);
    } else {
      this.onTick(st);
    }
  }
}

function formatMmSs(sec) {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function humanDuration(sec, lang = 'vi') {
  const isEn = normalizeLang(lang) === 'en';
  if (sec < 60) return isEn ? `${sec}s` : `${sec} giây`;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const parts = [];
  if (h) parts.push(isEn ? `${h}h` : `${h} giờ`);
  if (m) parts.push(isEn ? `${m}m` : `${m} phút`);
  if (s) parts.push(isEn ? `${s}s` : `${s} giây`);
  return parts.join(' ');
}

// ============================================================================
// 5. BILINGUAL WINDOWS SMART ACTION ROUTER (Apps, Folders, File Search, Volume, Timers, System Info)
// ============================================================================
class WindowsActionRouter {
  constructor({ winDaemon, timerManager, shell, app, getProfile, getConfig, getMemory, saveMemory, generatedImagesDir, onAddCustomReminder }) {
    this.winDaemon = winDaemon;
    this.timerManager = timerManager;
    this.shell = shell;
    this.app = app;
    this.getProfile = getProfile;
    this.getConfig = getConfig;
    this.getMemory = getMemory;
    this.saveMemory = saveMemory;
    this.generatedImagesDir = generatedImagesDir;
    this.onAddCustomReminder = typeof onAddCustomReminder === 'function' ? onAddCustomReminder : null;
    this.shortcutIndex = null;
  }

  _buildShortcutIndex() {
    if (this.shortcutIndex) return this.shortcutIndex;
    const map = [];
    const roots = [
      process.env.ProgramData && path.join(process.env.ProgramData, 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
      process.env.APPDATA && path.join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
      path.join(os.homedir(), 'Desktop'),
    ].filter((p) => p && fs.existsSync(p));

    const walk = (dir, depth = 0) => {
      if (depth > 3) return;
      let entries = [];
      try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return; }
      for (const ent of entries) {
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(full, depth + 1);
        else if (/\.(lnk|url|exe)$/i.test(ent.name)) {
          const base = ent.name.replace(/\.(lnk|url|exe)$/i, '').toLowerCase();
          map.push({ name: base, display: ent.name.replace(/\.(lnk|url|exe)$/i, ''), fullPath: full });
        }
      }
    };
    for (const r of roots) walk(r, 0);
    this.shortcutIndex = map;
    return map;
  }

  processAiActionTags(replyText) {
    let clean = String(replyText || '');
    const mTimer = clean.match(/\[TIMER\s*:\s*(\d+(?:\.\d+)?)\s*:\s*([^\]]+)\]/i);
    if (mTimer) {
      const mins = parseFloat(mTimer[1]);
      const label = mTimer[2].trim();
      if (mins > 0 && mins <= 720) {
        this.timerManager.start(Math.round(mins * 60), label);
      }
      clean = clean.replace(mTimer[0], '').trim();
    }
    return clean;
  }

  async tryHandle(rawText) {
    const text = String(rawText || '').trim();
    const low = text.toLowerCase().replace(/\s+/g, ' ');
    const prof = this.getProfile ? this.getProfile() : {};
    const cfg = this.getConfig ? this.getConfig() : {};
    const lang = normalizeLang(prof.lang);
    const isEn = lang === 'en';
    const id = getIdentity(prof);

    // --- 0. INSTANT /TRANSLATE COMMAND (0.3s GTX) ---
    const mFastTr = text.match(/^(?:\/translate|\/tr|dịch nhanh)\s+([\s\S]+)$/i);
    if (mFastTr) {
      const src = mFastTr[1].trim();
      const tr = await fastTranslateGtx(src, lang);
      if (tr.ok) {
        return {
          handled: true,
          ok: true,
          state: 'spark',
          reply: `⚡ **${tr.srcLang.toUpperCase()} → ${tr.targetLang.toUpperCase()} (${(tr.ms / 1000).toFixed(2)}s):**\n${tr.translated}`,
        };
      }
    }

    // --- A0. NATURAL PERSISTENT CUSTOM REMINDERS (Daily HH:MM or Every N min) ---
    if (this.onAddCustomReminder) {
      const mDaily = text.match(
        /^(?:nhắc|hẹn|thêm nhắc nhở|remind(?:\s+me)?)\s+(?:mỗi ngày|hằng ngày|hàng ngày|daily|lúc|at)\s+(\d{1,2})(?:[:hH](\d{1,2}))?\s+(.+)$/i
      );
      if (mDaily) {
        const hh = Math.min(23, Math.max(0, parseInt(mDaily[1], 10) || 0));
        const mm = Math.min(59, Math.max(0, parseInt(mDaily[2] || '0', 10) || 0));
        const timeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        const note = mDaily[3].trim();
        const isOnce = /^(?:nhắc|hẹn|remind)\s+(?:lúc|at)\b/i.test(text);
        const saved = this.onAddCustomReminder({ text: note, mode: isOnce ? 'once' : 'daily', time: timeStr });
        if (saved) {
          return {
            handled: true,
            ok: true,
            state: 'love',
            reply: isEn
              ? `🔔 Saved ${isOnce ? 'one-time' : 'daily'} reminder at **${timeStr}**: **${note}** — I'll phrase it naturally when it's time!`
              : `🔔 Đã lưu lịch nhắc ${isOnce ? 'một lần' : 'hằng ngày'} lúc **${timeStr}**: **${note}** — tới giờ ${id.selfRef} sẽ tự biến tấu câu nhắc thật tự nhiên nha!`,
          };
        }
      }
      const mEvery = text.match(
        /^(?:nhắc|hẹn|remind(?:\s+me)?)\s+(?:mỗi|cứ|every)\s+(\d+)\s*(phút|p|giờ|tiếng|minutes?|mins?|m|hours?|hrs?|h)\s+(.+)$/i
      );
      if (mEvery) {
        const val = parseInt(mEvery[1], 10) || 60;
        const unit = mEvery[2].toLowerCase();
        const mins = /^(giờ|tiếng|hours?|hrs?|h)$/.test(unit) ? val * 60 : val;
        const note = mEvery[3].trim();
        const saved = this.onAddCustomReminder({ text: note, mode: 'interval', intervalMin: mins });
        if (saved) {
          return {
            handled: true,
            ok: true,
            state: 'love',
            reply: isEn
              ? `🔔 Saved recurring reminder every **${mins} min**: **${note}** — I'll keep it fresh and human every time!`
              : `🔔 Chốt lịch nhắc định kỳ mỗi **${mins} phút**: **${note}** — mỗi lần nhắc ${id.selfRef} sẽ đổi câu tự nhiên không bị nhàm nhé!`,
          };
        }
      }
    }

    // --- A. TIMER / POMODORO / REMINDER COMMANDS ---
    if (/^(hủy|tắt|dừng|xóa|cancel|stop|clear)\s+(hẹn giờ|báo thức|đếm ngược|pomodoro|nhắc việc|timer|alarm)/i.test(low)) {
      const had = this.timerManager.cancel(true);
      return {
        handled: true,
        ok: true,
        state: 'wink',
        reply: isEn
          ? had ? `Countdown star ring cancelled, ${id.userCall}!` : `No active timer is running right now, ${id.userCall}.`
          : had ? `Đã hủy vòng sao đếm ngược cho ${id.userCall} rồi nhé!` : `Hiện không có bộ đếm giờ nào đang chạy đâu ${id.userCall}.`,
      };
    }

    if (/^(xem|kiểm tra|check|status)\s+(hẹn giờ|đếm ngược|pomodoro|timer)/i.test(low) || low === 'còn bao lâu' || low === 'time left') {
      const st = this.timerManager.getStatus();
      return {
        handled: true,
        ok: true,
        state: st.active ? 'compass' : 'smile',
        reply: st.active
          ? isEn
            ? `⏱️ **${st.label}** has **${st.formatted}** remaining (${Math.round(st.progress * 100)}%).`
            : `⏱️ Bộ đếm **${st.label}** còn **${st.formatted}** nữa (${Math.round(st.progress * 100)}%).`
          : isEn
          ? `No active timer. Try \`pomodoro 25m\` or \`timer 15m send email\`!`
          : `Chưa có hẹn giờ nào đang chạy. Gõ kiểu \`hẹn 25 phút nộp bản vẽ\` hoặc \`pomodoro\` để bật vòng sao đếm ngược nhé!`,
      };
    }

    if (/^pomodoro(\s+\d+\s*(phút|p|min|mins|minute|minutes|m|giây|sec|s))?$/i.test(low)) {
      const mNum = low.match(/(\d+)\s*(phút|p|min|mins|minute|minutes|m|giây|sec|s)/i);
      const sec = mNum ? Number(mNum[1]) * (/giây|sec|^s$/i.test(mNum[2]) ? 1 : 60) : 25 * 60;
      this.timerManager.start(sec, isEn ? 'Focus Pomodoro' : 'Pomodoro Tập Trung');
      return {
        handled: true,
        ok: true,
        state: 'spark',
        reply: isEn
          ? `🍅 **Pomodoro ${humanDuration(sec, 'en')}** started! Live countdown ring is glowing around me — deep focus mode on, ${id.userCall}!`
          : `🍅 Đã bật **Pomodoro ${humanDuration(sec, 'vi')}**! Vòng sao đếm ngược đã sáng quanh người ${id.selfRef} — tập trung chiến hết tốc lực nha ${id.userCall}!`,
      };
    }

    const mRemind = text.match(
      /^(?:hẹn(?:\s+giờ)?|nhắc(?:\s+\S+)?(?:\s+sau)?|đặt\s+báo\s+thức|bấm\s+giờ|đếm\s+ngược|timer|remind(?:\s+me)?(?:\s+in)?)\s+(\d+(?:[.,]\d+)?)\s*(giờ|tiếng|hours?|hrs?|h|phút|p|minutes?|mins?|m|giây|seconds?|secs?|s)\b(?:\s*(?:nữa|to)?\s*(.*))?$/i
    );
    if (mRemind) {
      const val = parseFloat(mRemind[1].replace(',', '.'));
      const unit = mRemind[2].toLowerCase();
      const mult = /^(giờ|tiếng|hours?|hrs?|h)$/.test(unit) ? 3600 : /^(giây|seconds?|secs?|s)$/.test(unit) ? 1 : 60;
      const sec = Math.round(val * mult);
      const rawNote = (mRemind[3] || '').replace(/^(là|để|nhắc|rằng|to)\s+/i, '').trim();
      const label = rawNote || (isEn ? 'PATEEEZ Reminder' : 'Nhắc việc từ PATEEEZ');
      this.timerManager.start(sec, label);
      return {
        handled: true,
        ok: true,
        state: 'spark',
        reply: isEn
          ? `⏱️ Timer set for **${humanDuration(sec, 'en')}**${rawNote ? ` (**${rawNote}**)` : ''}! I'll tug your cursor when time's up.`
          : `⏱️ Chốt kèo! ${id.selfCap} đã bật vòng sao đếm ngược **${humanDuration(sec, 'vi')}**${rawNote ? ` để nhắc **${rawNote}**` : ''}. Hết giờ ${id.selfRef} kéo chuột báo liền!`,
      };
    }

    // --- B. MEMORY VAULT INSPECTION ---
    if (/^(xem ký ức|ký ức|bộ nhớ|bạn nhớ gì về (tui|tôi|mình|tao|anh|em)|mày nhớ gì về tao|memories|what do you remember)\??$/i.test(low)) {
      const profNotes = (prof.notes || []).filter(Boolean);
      const memNotes = ((this.getMemory && this.getMemory().notes) || []).map((x) => x.text).filter(Boolean);
      const all = [...new Set([...profNotes, ...memNotes])];
      if (!all.length) {
        return {
          handled: true,
          ok: true,
          state: 'idea',
          reply: isEn
            ? `No custom memories saved yet, ${id.userCall}. Type \`remember: ...\` or just chat naturally — I learn automatically!`
            : `${id.selfCap} chưa lưu ký ức riêng nào về ${id.userCall}. ${id.userCallCap} có thể gõ \`nhớ: ...\` hoặc cứ trò chuyện tự nhiên, ${id.selfRef} sẽ tự học dần!`,
        };
      }
      return {
        handled: true,
        ok: true,
        state: 'love',
        reply: isEn
          ? `🧠 **${id.botName}'s Long-Term Memory (${all.length} items):**\n${all.map((n) => `- ${n}`).join('\n')}`
          : `🧠 **Kho ký ức dài hạn của ${id.botName} (${all.length} mục):**\n${all.map((n) => `- ${n}`).join('\n')}`,
      };
    }

    // --- C. MEDIA & VOLUME CONTROL ---
    if (/^(tăng âm lượng|to lên|bật to lên|volume up|louder)$/i.test(low)) {
      await this.winDaemon.mediaKey(175, 5);
      return { handled: true, ok: true, state: 'music', reply: isEn ? `🔊 System volume increased (+10%).` : `🔊 Đã tăng âm lượng hệ thống (+10%).` };
    }
    if (/^(giảm âm lượng|nhỏ xuống|vặn nhỏ lại|volume down|quieter)$/i.test(low)) {
      await this.winDaemon.mediaKey(174, 5);
      return { handled: true, ok: true, state: 'music', reply: isEn ? `🔉 System volume decreased (-10%).` : `🔉 Đã giảm âm lượng hệ thống (-10%).` };
    }
    if (/^(tắt tiếng|bật tiếng|mute|unmute)$/i.test(low)) {
      await this.winDaemon.mediaKey(173, 1);
      return { handled: true, ok: true, state: 'music', reply: isEn ? `🔇 Toggled system mute.` : `🔇 Đã chuyển trạng thái Tắt / Bật tiếng hệ thống.` };
    }
    if (/^(dừng nhạc|tạm dừng nhạc|phát nhạc|tiếp tục nhạc|play|pause|play music|pause music)$/i.test(low)) {
      await this.winDaemon.mediaKey(179, 1);
      return { handled: true, ok: true, state: 'music', reply: isEn ? `⏯️ Sent Media Play / Pause.` : `⏯️ Đã gửi lệnh Phát / Tạm dừng Media.` };
    }
    if (/^(bài tiếp|bài tiếp theo|qua bài|next track|next song)$/i.test(low)) {
      await this.winDaemon.mediaKey(176, 1);
      return { handled: true, ok: true, state: 'music', reply: isEn ? `⏭️ Skipped to next track.` : `⏭️ Đã chuyển sang bài tiếp theo.` };
    }

    // --- D. SYSTEM HARDWARE TELEMETRY ---
    if (/^(kiểm tra (ram|cpu|máy|cấu hình)|thông tin máy|tình trạng máy|ram bao nhiêu|check (ram|cpu|pc|system)|system info)$/i.test(low)) {
      const totalGb = (os.totalmem() / 1073741824).toFixed(1);
      const freeGb = (os.freemem() / 1073741824).toFixed(1);
      const usedGb = (totalGb - freeGb).toFixed(1);
      const pct = Math.round(((os.totalmem() - os.freemem()) / os.totalmem()) * 100);
      const cpus = os.cpus() || [];
      const cpuModel = (cpus[0]?.model || 'CPU').trim();
      const upHrs = (os.uptime() / 3600).toFixed(1);
      return {
        handled: true,
        ok: true,
        state: 'calculating',
        reply: isEn
          ? `⚡ **Live System Telemetry:**\n- **CPU:** ${cpuModel} (${cpus.length} threads)\n- **RAM:** **${usedGb} GB / ${totalGb} GB** (${pct}%) — **${freeGb} GB** free\n- **Uptime:** ${upHrs} hours`
          : `⚡ **Trạng thái hệ thống hiện tại:**\n- **CPU:** ${cpuModel} (${cpus.length} luồng)\n- **RAM:** Đang dùng **${usedGb} GB / ${totalGb} GB** (${pct}%) — còn trống **${freeGb} GB**\n- **Thời gian máy chạy:** ${upHrs} giờ liên tục`,
      };
    }

    // --- E. INSTANT WEB SEARCH ---
    const mSearch = text.match(/^(?:tìm\s+google|tra\s+google|search\s+google|google)\s+(.+)$/i);
    if (mSearch) {
      const q = mSearch[1].trim();
      this.shell.openExternal(`https://www.google.com/search?q=${encodeURIComponent(q)}`);
      return { handled: true, ok: true, state: 'spark', reply: isEn ? `🌐 Opened Google Search: **${q}**` : `🌐 Đã mở Google tìm kiếm: **${q}**` };
    }
    const mYt = text.match(/^(?:tìm\s+youtube|mở\s+nhạc|nghe\s+nhạc|youtube)\s+(.+)$/i);
    if (mYt) {
      const q = mYt[1].trim();
      this.shell.openExternal(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`);
      return { handled: true, ok: true, state: 'music', reply: isEn ? `🎵 Opened YouTube for: **${q}**` : `🎵 Đã mở YouTube với từ khóa: **${q}**` };
    }

    // --- F. FAST READ-ONLY LOCAL FILE SEARCH (Zero hardcoded personal paths!) ---
    const mFind = text.match(/^(?:tìm\s+file|tìm\s+tệp|tìm\s+bản\s+vẽ|kiếm\s+file|find\s+file|search\s+file)\s+(.+)$/i);
    if (mFind) {
      const kw = mFind[1].trim().toLowerCase();
      const extraDirs = Array.isArray(cfg.customSearchDirs) ? cfg.customSearchDirs : [];
      const searchDirs = [
        path.join(os.homedir(), 'Desktop'),
        path.join(os.homedir(), 'Downloads'),
        path.join(os.homedir(), 'Documents'),
        path.join(os.homedir(), 'Pictures'),
        ...extraDirs,
      ].filter((d) => d && fs.existsSync(d));

      const hits = [];
      const scan = (dir, depth = 0) => {
        if (depth > 3 || hits.length >= 10) return;
        let list = [];
        try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return; }
        for (const ent of list) {
          if (hits.length >= 10) break;
          if (ent.name.startsWith('.') || ent.name === 'node_modules') continue;
          const full = path.join(dir, ent.name);
          if (ent.name.toLowerCase().includes(kw)) {
            hits.push({ name: ent.name, full, isDir: ent.isDirectory() });
          }
          if (ent.isDirectory()) scan(full, depth + 1);
        }
      };
      for (const d of searchDirs) scan(d, 0);

      if (!hits.length) {
        return {
          handled: true,
          ok: true,
          state: 'thinking',
          reply: isEn
            ? `🔍 No files matching **"${mFind[1].trim()}"** found in Desktop, Downloads, Documents, or Pictures.`
            : `🔍 Chưa thấy tệp nào khớp với **"${mFind[1].trim()}"** trong Desktop, Downloads, Documents hay Pictures.`,
        };
      }
      const lines = hits.slice(0, 8).map((h) => {
        const icon = h.isDir ? '📁' : '📄';
        const url = `file:///${encodeURI(h.full.replace(/\\/g, '/'))}`;
        return `- ${icon} [${h.name}](${url})`;
      });
      return {
        handled: true,
        ok: true,
        state: 'compass',
        reply: isEn
          ? `🔍 Found **${hits.length}** match(es) for **"${mFind[1].trim()}"** (click to reveal):\n${lines.join('\n')}`
          : `🔍 Tìm thấy **${hits.length}** kết quả cho **"${mFind[1].trim()}"** (bấm vào để mở ngay):\n${lines.join('\n')}`,
      };
    }

    // --- G. OPEN APPS, FOLDERS & WEBSITES ---
    const mOpen = text.match(/^(?:mở|bật|khởi động|open|launch)\s+(.+)$/i);
    if (mOpen && text.length <= 48) {
      const target = mOpen[1].trim().replace(/^(ứng dụng|phần mềm|app|chương trình|trang)\s+/i, '').trim();
      const tLow = target.toLowerCase();

      if (/^(đầu|rộng|khóa|lời|bài|cửa|mắt|lòng|đường|ra|hàng|source|question)/.test(tLow)) {
        return { handled: false };
      }

      const folderMap = {
        downloads: this.app.getPath('downloads'),
        'tải về': this.app.getPath('downloads'),
        'thư mục tải về': this.app.getPath('downloads'),
        desktop: this.app.getPath('desktop'),
        'màn hình chính': this.app.getPath('desktop'),
        documents: this.app.getPath('documents'),
        'tài liệu': this.app.getPath('documents'),
        pictures: this.app.getPath('pictures'),
        'thư mục ảnh': this.app.getPath('pictures'),
        'ảnh ai': this.generatedImagesDir,
        'ai images': this.generatedImagesDir,
        'thư mục ảnh ai': this.generatedImagesDir,
      };
      if (folderMap[tLow] && fs.existsSync(folderMap[tLow])) {
        await this.shell.openPath(folderMap[tLow]);
        return {
          handled: true,
          ok: true,
          state: 'spark',
          reply: isEn ? `📂 Opened **${target}** folder!` : `📂 Đã mở thư mục **${target}** cho ${id.userCall}!`,
        };
      }

      const webMap = {
        youtube: 'https://www.youtube.com',
        gmail: 'https://mail.google.com',
        mail: 'https://mail.google.com',
        'google drive': 'https://drive.google.com',
        drive: 'https://drive.google.com',
        google: 'https://www.google.com',
        facebook: 'https://www.facebook.com',
        fb: 'https://www.facebook.com',
        github: 'https://github.com',
        gemini: 'https://gemini.google.com/app',
        chatgpt: 'https://chatgpt.com',
        maps: 'https://maps.google.com',
        'google maps': 'https://maps.google.com',
      };
      if (webMap[tLow]) {
        await this.shell.openExternal(webMap[tLow]);
        return {
          handled: true,
          ok: true,
          state: 'spark',
          reply: isEn ? `🌐 Opened **${target}** in your browser!` : `🌐 Đã mở **${target}** trên trình duyệt!`,
        };
      }

      const sysExecMap = {
        'máy tính': 'calc.exe',
        calc: 'calc.exe',
        calculator: 'calc.exe',
        notepad: 'notepad.exe',
        'ghi chú': 'notepad.exe',
        paint: 'mspaint.exe',
        explorer: 'explorer.exe',
        'file explorer': 'explorer.exe',
        'task manager': 'taskmgr.exe',
        'quản lý tác vụ': 'taskmgr.exe',
        cmd: 'cmd.exe',
        terminal: 'wt.exe',
        'cài đặt windows': 'ms-settings:',
        settings: 'ms-settings:',
      };
      if (sysExecMap[tLow]) {
        if (sysExecMap[tLow].startsWith('ms-')) {
          await this.shell.openExternal(sysExecMap[tLow]);
        } else {
          spawn(sysExecMap[tLow], [], { detached: true, stdio: 'ignore' }).unref();
        }
        return {
          handled: true,
          ok: true,
          state: 'spark',
          reply: isEn ? `🚀 Launched **${target}**!` : `🚀 Đã bật **${target}** ngay lập tức!`,
        };
      }

      const aliasKeywords = {
        autocad: ['autocad', 'acad'],
        cad: ['autocad'],
        sketchup: ['sketchup'],
        su: ['sketchup'],
        rhino: ['rhino'],
        revit: ['revit'],
        blender: ['blender'],
        vscode: ['visual studio code'],
        'vs code': ['visual studio code'],
        code: ['visual studio code'],
        photoshop: ['photoshop'],
        pts: ['photoshop'],
        illustrator: ['illustrator'],
        zalo: ['zalo'],
        discord: ['discord'],
        chrome: ['google chrome', 'chrome'],
        edge: ['microsoft edge', 'edge'],
        word: ['word'],
        excel: ['excel'],
        powerpoint: ['powerpoint'],
      };
      const kws = aliasKeywords[tLow] || [tLow];
      const idx = this._buildShortcutIndex();
      let best = null;
      for (const kw of kws) {
        best =
          idx.find((it) => it.name === kw) ||
          idx.find((it) => it.name.startsWith(kw) && !/uninstall|gỡ|help|readme/i.test(it.name)) ||
          idx.find((it) => it.name.includes(kw) && !/uninstall|gỡ|help|readme/i.test(it.name));
        if (best) break;
      }
      if (best) {
        await this.shell.openPath(best.fullPath);
        return {
          handled: true,
          ok: true,
          state: 'spark',
          reply: isEn ? `🚀 Launched **${best.display}**!` : `🚀 Đã khởi động **${best.display}** cho ${id.userCall}!`,
        };
      }
    }

    return { handled: false };
  }
}

module.exports = {
  WinDaemonBridge,
  TimerManager,
  WindowsActionRouter,
  MemoryVaultManager,
  SkillsVaultManager,
  fastTranslateGtx,
  extractAndStripAiMemory,
  autoExtractMemoryFacts,
  classifyWorkApp,
};
