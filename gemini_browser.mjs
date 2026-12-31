import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import readline from "node:readline";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WIN_CTL_SCRIPT = path.join(__dirname.replace("app.asar", "app.asar.unpacked"), "win_ctl.ps1");
const GEMINI_URL = "https://gemini.google.com/app";
const DEFAULT_CDP_PORT = 9338;

function findChromeBinary() {
  const local = process.env.LOCALAPPDATA || "";
  const candidates = [
    process.env.PATEEEZ_BROWSER_PATH,
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    local && path.join(local, "Google", "Chrome", "Application", "chrome.exe"),
    local && path.join(local, "CocCoc", "Browser", "Application", "browser.exe"),
    "C:\\Program Files\\CocCoc\\Browser\\Application\\browser.exe",
    "C:\\Program Files (x86)\\CocCoc\\Browser\\Application\\browser.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    local && path.join(local, "Microsoft", "Edge", "Application", "msedge.exe"),
    "C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe",
    local && path.join(local, "BraveSoftware", "Brave-Browser", "Application", "brave.exe"),
    local && path.join(local, "Vivaldi", "Application", "vivaldi.exe"),
    "C:\\Program Files\\Vivaldi\\Application\\vivaldi.exe",
    local && path.join(local, "Chromium", "Application", "chrome.exe"),
    local && path.join(local, "Programs", "Opera GX", "opera.exe"),
    local && path.join(local, "Programs", "Opera", "opera.exe"),
  ].filter(Boolean);
  for (const p of candidates) {
    try {
      if (fs.statSync(p).isFile()) return p;
    } catch {
      // skip
    }
  }
  return null;
}

function isTcpPortFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once("error", () => resolve(false));
    srv.once("listening", () => {
      srv.close(() => resolve(true));
    });
    srv.listen(port, "127.0.0.1");
  });
}

async function pickFreeCdpPort(preferred = DEFAULT_CDP_PORT) {
  for (let p = preferred; p <= preferred + 12; p += 1) {
    if (await isTcpPortFree(p)) return p;
  }
  return preferred;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class WinHelper {
  constructor() {
    this.proc = null;
    this.queue = [];
  }

  ensureStarted() {
    if (process.platform !== "win32") return;
    if (this.proc && !this.proc.killed && this.proc.exitCode === null) return;
    const p = spawn(
      "powershell.exe",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", WIN_CTL_SCRIPT],
      { stdio: ["pipe", "pipe", "ignore"], windowsHide: true }
    );
    this.proc = p;
    const rl = readline.createInterface({ input: p.stdout, crlfDelay: Infinity });
    rl.on("line", (line) => {
      const next = this.queue.shift();
      if (next) next.resolve(line);
    });
    const failAll = () => {
      this.proc = null;
      while (this.queue.length) {
        const item = this.queue.shift();
        item.reject(new Error("WinHelper đã đóng."));
      }
    };
    p.on("exit", failAll);
    p.on("error", failAll);
  }

  send(...parts) {
    if (process.platform !== "win32") return Promise.resolve("OK");
    this.ensureStarted();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const idx = this.queue.findIndex((q) => q.timer === timer);
        if (idx >= 0) this.queue.splice(idx, 1);
        reject(new Error(`WinHelper timeout: ${parts[0]}`));
      }, 16000);
      this.queue.push({
        timer,
        resolve: (line) => { clearTimeout(timer); resolve(line); },
        reject: (err) => { clearTimeout(timer); reject(err); },
      });
      try {
        this.proc.stdin.write(parts.join("\t") + "\n", "utf8");
      } catch (err) {
        clearTimeout(timer);
        reject(err);
      }
    });
  }

  quit() {
    if (this.proc) {
      try { this.proc.stdin.write("QUIT\n", "utf8"); } catch { /* ignore */ }
      try { this.proc.stdin.end(); } catch { /* ignore */ }
      try { this.proc.unref(); } catch { /* ignore */ }
      this.proc = null;
    }
  }
}

const GEMINI_INSPECT_EXPR = `(() => {
  const url = location.href || "";
  const isLogin = /accounts\\.google\\.com/i.test(url) ||
    Boolean(document.querySelector('a[href*="accounts.google.com/ServiceLogin"]')) ||
    Boolean(Array.from(document.querySelectorAll('a, button')).find((el) => /^(sign in|đăng nhập)$/i.test((el.textContent || "").trim())));
  const isVis = (el) => {
    if (!el || !el.getBoundingClientRect) return false;
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden";
  };
  const composerSels = [
    '[contenteditable="true"][role="textbox"]',
    'rich-textarea .ql-editor[contenteditable="true"]',
    'div.ql-editor[contenteditable="true"]',
    'rich-textarea [contenteditable="true"]',
    'textarea[aria-label]'
  ];
  let box = null;
  for (const sel of composerSels) {
    const el = document.querySelector(sel);
    if (el && isVis(el)) { box = el; break; }
  }
  const stopSels = [
    'button[data-test-id="stop-button"]',
    'button[data-testid="stop-button"]',
    'button[aria-label*="Stop" i]',
    'button[aria-label*="Dừng" i]',
    'button[aria-label*="Ngừng" i]',
    'button.stop-button'
  ];
  const stopBtn = Array.from(document.querySelectorAll(stopSels.join(", "))).find(isVis) || null;
  const extractCleanText = (el) => {
    // Prefer real answer markdown container first AND strictly skip <model-thoughts> so Neon thinking never pollutes the answer!
    const mdNodes = Array.from(el.querySelectorAll('message-content .markdown, .model-response-text .markdown, .markdown'))
      .filter((m) => !m.closest('model-thoughts'));
    if (mdNodes.length) {
      const mdText = mdNodes.map((m) => {
        const clone = m.cloneNode(true);
        clone.querySelectorAll('button, [role="toolbar"], [role="menu"], svg, style, script, model-thoughts').forEach((n) => n.remove());
        return (clone.innerText || clone.textContent || "").replace(/\\n{3,}/g, "\\n\\n").trim();
      }).filter(Boolean).join("\\n\\n").trim();
      if (mdText) return mdText;
    }
    const isNoiseChild = (child) => {
      const txt = (child.innerText || child.textContent || "").trim();
      if (!txt) return true;
      if (/^(thumb_up|thumb_down|content_copy|more_horiz|share|volume_up)([\\s\\n]+(thumb_up|thumb_down|content_copy|more_horiz|share|volume_up))*$/i.test(txt)) return true;
      if (/mcp_tool_call|internal_tool_trace/i.test(txt)) return true;
      if (/keyboard_arrow_(down|up)/i.test(txt) && txt.length < 400) return true;
      if (child.querySelector('[aria-expanded]') && txt.length < 400) return true;
      return false;
    };
    const kids = Array.from(el.children || []);
    const answerKids = kids.length > 1 ? kids.filter((c) => !isNoiseChild(c)) : [];
    const targets = answerKids.length ? answerKids : [el];
    const parts = targets.map((tEl) => {
      const clone = tEl.cloneNode(true);
      clone.querySelectorAll('button, [role="toolbar"], [role="menu"], svg, style, script, model-thoughts, [class*="thought"]').forEach((n) => n.remove());
      return (clone.innerText || clone.textContent || "").replace(/\\n{3,}/g, "\\n\\n").trim();
    }).filter(Boolean);
    const joined = parts.join("\\n\\n").trim();
    if (/^(gemini\\s*(đã nói|said)|[\\s\\S]{0,80}\\ngemini\\s*(đã nói|said))$/i.test(joined)) return "";
    return joined;
  };
  const isPermissionText = (t) =>
    /cho phép gemini sử dụng|allow gemini to use|xem xét quyền|review permissions|không cần hỏi lại|without asking again/i.test(t || "");
  const isThinkingPlaceholder = (t) => {
    const s = (t || "").trim();
    if (!s) return false;
    return (
      /^(đang tư duy|thinking|đang suy nghĩ|show thinking|hiện quá trình tư duy|đang xử lý|generating|gemini đã nói|gemini said|đang kết nối.*|đang tạo hình ảnh.*|đang vẽ.*|creating.*image.*|generating.*image.*|loading.*image.*)[\\s.…!]*$/i.test(s) ||
      (/nano banana|imagen/i.test(s) && s.length < 120) ||
      /^[*•·.\\s…]+$/.test(s)
    );
  };
  const isToolLogGarbage = (t) =>
    /mcp_tool_call/i.test(t || "");
  let respEls = Array.from(document.querySelectorAll('section[data-test-id="model-response"], [data-testid="model-response"]'));
  if (!respEls.length) {
    respEls = Array.from(document.querySelectorAll('model-response'));
  }
  if (!respEls.length) {
    respEls = Array.from(document.querySelectorAll('.model-response-text, response-container .markdown, message-content .markdown'));
  }
  // Chỉ trích xuất text từ 1–2 phản hồi cuối thay vì cloneNode(true) toàn bộ lịch sử hội thoại
  const lastRespEl = respEls.length ? respEls[respEls.length - 1] : null;
  const lastRaw = lastRespEl ? extractCleanText(lastRespEl) : "";
  // Do NOT match permanent static "has-thoughts" wrapper class — only match real active spinners/progress/thinking state!
  const hasActiveThought = Boolean(
    lastRespEl &&
    !lastRaw &&
    lastRespEl.querySelector('mat-progress-bar, mat-spinner, [role="progressbar"], [aria-busy="true"], [class*="thinking-indicator"], model-thoughts')
  );
  const isThinking = isThinkingPlaceholder(lastRaw) || isToolLogGarbage(lastRaw) || hasActiveThought;
  const hasVisibleAllowBtn = (root) => {
    if (!root) return false;
    return Array.from(root.querySelectorAll('button')).some((b) => {
      if (!isVis(b) || b.disabled || b.getAttribute('aria-disabled') === 'true') return false;
      const t = (b.innerText || b.getAttribute('aria-label') || '').trim();
      return /^(luôn cho phép|cho phép|cho phép một lần|allow|always allow|allow once|xác nhận|confirm|approve|tiếp tục và cho phép)$/i.test(t);
    });
  };
  let permissionTool = "";
  const extractPermTool = (txt) => {
    const m = String(txt || "").match(/(?:cho phép gemini sử dụng|allow gemini to use)\\s+([^?\\n]{1,60})/i);
    return m ? m[1].trim() : "";
  };
  let permissionPrompt = false;
  const dialogPerm = Array.from(document.querySelectorAll('[role="dialog"], [role="alertdialog"]'))
    .find((el) => isVis(el) && isPermissionText(el.innerText || "") && hasVisibleAllowBtn(el));
  if (dialogPerm) {
    permissionPrompt = true;
    permissionTool = extractPermTool(dialogPerm.innerText || "");
  }
  if (!permissionPrompt) {
    const recentResps = respEls.slice(-2);
    for (let i = recentResps.length - 1; i >= 0; i -= 1) {
      const el = recentResps[i];
      if (!el || !isVis(el)) continue;
      const fullTxt = el.innerText || "";
      if (isPermissionText(fullTxt) && hasVisibleAllowBtn(el)) {
        permissionPrompt = true;
        permissionTool = extractPermTool(fullTxt);
        break;
      }
    }
  }
  if (!permissionPrompt) {
    const allowBtn = Array.from(document.querySelectorAll('button')).find((b) => {
      if (!isVis(b) || b.disabled || b.getAttribute('aria-disabled') === 'true') return false;
      const t = (b.innerText || b.getAttribute('aria-label') || '').trim();
      if (!/^(luôn cho phép|always allow|cho phép một lần|allow once)$/i.test(t)) return false;
      let cur = b.parentElement;
      for (let d = 0; d < 6 && cur; d += 1) {
        if (isPermissionText(cur.innerText || "")) return true;
        cur = cur.parentElement;
      }
      return false;
    });
    if (allowBtn) {
      permissionPrompt = true;
      permissionTool = extractPermTool(allowBtn.closest('model-response, [role="dialog"], section, div')?.innerText || "");
    }
  }
  const errorBanner = Array.from(document.querySelectorAll('[role="alert"], .error-message, snack-bar-container, simple-snack-bar'))
    .map((e) => (isVis(e) ? (e.innerText || "").trim() : ""))
    .find((t) => /đã xảy ra lỗi|something went wrong|không thể tạo phản hồi|unable to process|rate limit|usage limit|reached .*limit|quota|quá nhiều yêu cầu|hết lượt|đạt giới hạn|thử lại sau|too many requests|capacity/i.test(t)) || "";
  const rateLimitRe = /rate limit|usage limit|reached .*limit|quota|quá nhiều yêu cầu|hết lượt|đạt giới hạn|too many requests|try again later|thử lại sau|limit reached/i;
  const rateLimited = Boolean(errorBanner && rateLimitRe.test(errorBanner));
  let lastText = "";
  let validTailOffset = 0;
  for (let i = respEls.length - 1; i >= Math.max(0, respEls.length - 3); i -= 1) {
    const t = i === respEls.length - 1 ? lastRaw : extractCleanText(respEls[i]);
    if (t && !isPermissionText(t) && !isThinkingPlaceholder(t) && !isToolLogGarbage(t)) {
      lastText = t;
      break;
    }
    validTailOffset += 1;
  }
  const responseCount = Math.max(0, respEls.length - validTailOffset);
  const modeBtn = document.querySelector('button[data-test-id="bard-mode-menu-button"]') ||
    Array.from(document.querySelectorAll('button')).find((b) => {
      const al = (b.getAttribute('aria-label') || '').toLowerCase();
      const r = b.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && (/công cụ chọn chế độ|mode picker|choose.*model|chọn.*mô hình/i.test(al) || (r.top < 100 && /gemini\\s*(neon|helium|carbon)/i.test((b.innerText || '').replace(/\\s+/g, ' '))));
    }) || null;
  const modeLabel = modeBtn ? ((modeBtn.getAttribute('aria-label') || '') + ' ' + (modeBtn.innerText || '')).trim() : '';
  const taskPillBtn = Array.from(document.querySelectorAll('button')).find((b) => /^(nhiệm vụ|tasks?)$/i.test((b.innerText || '').trim()));
  const taskSelected = Boolean(taskPillBtn && (taskPillBtn.getAttribute('aria-pressed') === 'true' || taskPillBtn.getAttribute('aria-selected') === 'true'));
  const baseDetected = /neon/i.test(modeLabel) ? 'neon' : /helium/i.test(modeLabel) ? 'helium' : '';
  const hasModePills = Boolean(taskPillBtn);
  const isExistingConv = /\\/app\\/[^/?#]+/i.test(url);
  const labelIsTask = /nhiệm vụ|\\btask\\b/i.test(modeLabel);
  const detectedModel = baseDetected ? ((taskSelected || labelIsTask) ? baseDetected + '_task' : baseDetected) : '';
  const hasGenImage = Boolean(
    lastRespEl &&
    lastRespEl.querySelector('generated-image, single-image, img[src*="googleusercontent.com/gg"], img[src*="lh3.googleusercontent.com"]')
  );
  return {
    url,
    isGemini: /gemini\\.google\\.com/i.test(url),
    isLogin,
    ready: Boolean(box) && !isLogin,
    inputLen: box ? (box.innerText || box.value || "").trim().length : 0,
    generating: Boolean(stopBtn) || isThinking,
    permissionPrompt,
    permissionTool,
    errorText: errorBanner,
    rateLimited,
    detectedModel,
    hasModePills,
    isExistingConv,
    hasGenImage,
    responseCount,
    lastText,
  };
})()`;

const GEMINI_FOCUS_EXPR = `(() => {
  const isVis = (el) => {
    if (!el || !el.getBoundingClientRect) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const sels = [
    '[contenteditable="true"][role="textbox"]',
    'rich-textarea .ql-editor[contenteditable="true"]',
    'div.ql-editor[contenteditable="true"]',
    'rich-textarea [contenteditable="true"]'
  ];
  for (const sel of sels) {
    const el = document.querySelector(sel);
    if (el && isVis(el)) {
      el.focus();
      const range = document.createRange();
      range.selectNodeContents(el);
      const selObj = window.getSelection();
      selObj.removeAllRanges();
      selObj.addRange(range);
      document.execCommand("delete");
      return true;
    }
  }
  return false;
})()`;

const GEMINI_CLICK_SEND_EXPR = `(() => {
  const isVis = (el) => {
    if (!el || !el.getBoundingClientRect) return false;
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden";
  };
  const isEnabled = (el) => el && !el.disabled && el.getAttribute("aria-disabled") !== "true";
  const sels = [
    'button[data-test-id="send-button"]',
    'button[data-testid="send-button"]',
    'button.send-button',
    'button[aria-label*="Gửi tin nhắn" i]',
    'button[aria-label*="Send message" i]',
    'button[aria-label*="Send" i]',
    'button[aria-label*="Gửi" i]'
  ];
  for (const sel of sels) {
    const list = Array.from(document.querySelectorAll(sel));
    const btn = list.find((el) => isVis(el) && isEnabled(el));
    if (btn) {
      btn.click();
      return true;
    }
  }
  return false;
})()`;

const isGeminiChatUrl = (u) => {
  try {
    const parsed = new URL(String(u || ""));
    if (!/^gemini\.google\.com$/i.test(parsed.hostname)) return false;
    const p = parsed.pathname || "/";
    return p === "/" || /^\/app(?:\/|$)/i.test(p) || /^\/u\/\d+\/app(?:\/|$)/i.test(p);
  } catch {
    return false;
  }
};

export class GeminiBrowser {
  constructor(profileDir, port = DEFAULT_CDP_PORT) {
    this.profileDir = profileDir;
    this.port = port;
    this.proc = null;
    this.hwnd = null;
    this._mainPageObj = null;
    this.visible = false;
    this.busy = false;
    this._busySince = 0;
    this._ambientBusy = false;
    this._ambientBusySince = 0;
    this._mainPageId = null;
    this._mainPageObj = null;
    this._ambientPageId = null;
    this._ambientModel = "";
    this._ambientTurns = 0;
    this.preserveSquadTabs = true;
    this.win = new WinHelper();
  }

  async cdpAlive() {
    try {
      const r = await fetch(`http://127.0.0.1:${this.port}/json/version`, {
        signal: AbortSignal.timeout(1500),
      });
      return r.ok;
    } catch {
      return false;
    }
  }

  async listPages() {
    const r = await fetch(`http://127.0.0.1:${this.port}/json/list`, {
      signal: AbortSignal.timeout(2500),
    });
    if (!r.ok) throw new Error(`CDP HTTP ${r.status}`);
    const list = await r.json();
    return list.filter((t) => t.type === "page" && !String(t.url || "").startsWith("devtools://"));
  }

  async withSocket(wsUrl, fn, timeoutMs = 10000) {
    const ws = new WebSocket(wsUrl);
    let nextId = 0;
    const pending = new Map();

    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("WebSocket kết nối timeout")), 5000);
      ws.addEventListener("open", () => { clearTimeout(t); resolve(); }, { once: true });
      ws.addEventListener("error", (e) => { clearTimeout(t); reject(new Error(e?.message || "WebSocket lỗi")); }, { once: true });
    });

    ws.addEventListener("message", (ev) => {
      let msg;
      try { msg = JSON.parse(String(ev.data)); } catch { return; }
      if (!msg.id || !pending.has(msg.id)) return;
      const entry = pending.get(msg.id);
      pending.delete(msg.id);
      clearTimeout(entry.timer);
      if (msg.error) entry.reject(new Error(msg.error.message || "Lỗi CDP"));
      else entry.resolve(msg.result || {});
    });

    ws.addEventListener("close", () => {
      for (const [, entry] of pending) {
        clearTimeout(entry.timer);
        entry.reject(new Error("Kết nối Chrome đã đóng."));
      }
      pending.clear();
    });

    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++nextId;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, timeoutMs);
      pending.set(id, { resolve, reject, timer });
      try {
        ws.send(JSON.stringify({ id, method, params }));
      } catch (err) {
        pending.delete(id);
        clearTimeout(timer);
        reject(err);
      }
    });

    try {
      return await fn(send, ws);
    } finally {
      try { ws.close(); } catch { /* ignore */ }
    }
  }

  async evalOnPage(page, expression) {
    return this.withSocket(page.webSocketDebuggerUrl, async (send) => {
      const res = await send("Runtime.evaluate", {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (res.exceptionDetails) {
        throw new Error(res.exceptionDetails.text || "Lỗi evaluate trên trang Gemini");
      }
      return res.result ? res.result.value : undefined;
    });
  }

  async resolveHwnd() {
    if (process.platform !== "win32") return null;
    if (this.hwnd) {
      const check = await this.win.send("STATE", this.hwnd).catch(() => "ERR");
      if (check.startsWith("OK ")) return this.hwnd;
      this.hwnd = null;
    }
    const res = await this.win.send("FIND", this.profileDir);
    if (!res.startsWith("OK ")) {
      throw new Error(res.replace(/^ERR\s*/, "") || "Không tìm thấy cửa sổ Chrome.");
    }
    this.hwnd = res.slice(3).trim();
    return this.hwnd;
  }

  async setWindowVisible(visible, bounds = null) {
    this.visible = Boolean(visible);
    if (!(await this.cdpAlive())) return;
    const x = Number.isFinite(bounds?.x) ? Math.round(bounds.x) : 140;
    const y = Number.isFinite(bounds?.y) ? Math.round(bounds.y) : 70;
    const w = Number.isFinite(bounds?.w) ? Math.max(360, Math.round(bounds.w)) : 1120;
    const h = Number.isFinite(bounds?.h) ? Math.max(420, Math.round(bounds.h)) : 820;
    if (process.platform === "win32") {
      const hwnd = await this.resolveHwnd();
      if (visible) {
        const r = await this.win.send("SHOW", hwnd, x, y, w, h);
        if (!r.startsWith("OK")) throw new Error(r);
      } else {
        const r = await this.win.send("HIDE", hwnd);
        if (!r.startsWith("OK")) throw new Error(r);
      }
      return;
    }
    const pages = await this.listPages();
    const target = pages[0];
    if (!target) return;
    const ver = await fetch(`http://127.0.0.1:${this.port}/json/version`).then((r) => r.json());
    if (!ver.webSocketDebuggerUrl) return;
    await this.withSocket(ver.webSocketDebuggerUrl, async (send) => {
      const win = await send("Browser.getWindowForTarget", { targetId: target.id });
      if (!win || win.windowId === undefined) return;
      await send("Browser.setWindowBounds", {
        windowId: win.windowId,
        bounds: visible
          ? { windowState: "normal", left: x, top: y, width: w, height: h }
          : { windowState: "normal", left: -30000, top: -30000, width: 1080, height: 820 },
      });
    });
  }

  async launch({ visible = false, bounds = null } = {}) {
    let alive = await this.cdpAlive();
    if (alive) {
      const pages = await this.listPages().catch(() => []);
      if (pages.length === 0) {
        await this.close().catch(() => {});
        alive = false;
      }
    }

    if (alive) {
      await this.setWindowVisible(visible, bounds);
      return await this.status();
    }

    const bin = findChromeBinary();
    if (!bin) {
      throw new Error("Không tìm thấy trình duyệt Chromium (Chrome / Edge / Cốc Cốc / Brave / Vivaldi).");
    }

    if (!(await isTcpPortFree(this.port))) {
      this.port = await pickFreeCdpPort(this.port);
    }

    fs.mkdirSync(this.profileDir, { recursive: true });
    this.visible = Boolean(visible);
    this.hwnd = null;

    const args = [
      `--user-data-dir=${this.profileDir}`,
      `--remote-debugging-port=${this.port}`,
      "--remote-debugging-address=127.0.0.1",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
      "--disable-features=CalculateNativeWinOcclusion,IntensiveWakeUpThrottling",
      "--disable-component-update",
      "--disable-domain-reliability",
      "--disable-sync",
      "--metrics-recording-only",
      visible ? "--window-position=140,70" : "--window-position=-30000,-30000",
      "--window-size=1120,820",
      "--new-window",
      GEMINI_URL,
    ];

    const child = spawn(bin, args, {
      detached: true,
      stdio: "ignore",
      windowsHide: !visible,
    });
    child.unref();
    this.proc = child;

    for (let i = 0; i < 40; i += 1) {
      await sleep(300);
      if (await this.cdpAlive()) break;
    }
    if (!(await this.cdpAlive())) {
      throw new Error("Không thể khởi động Chrome với cổng debug 127.0.0.1:" + this.port);
    }

    // Gắn Win32 HWND và đặt đúng trạng thái ẩn/hiện thật (ưu tiên ẩn tuyệt đối khi visible=false)
    try {
      await this.setWindowVisible(visible, bounds);
    } catch {
      await sleep(700);
      await this.setWindowVisible(visible, bounds).catch(() => {});
    }

    await sleep(600);
    return await this.status();
  }

  async browserCall(method, params = {}) {
    const ver = await fetch(`http://127.0.0.1:${this.port}/json/version`, { signal: AbortSignal.timeout(2500) }).then((r) => r.json());
    if (!ver?.webSocketDebuggerUrl) throw new Error("Không có browser WebSocket.");
    return await this.withSocket(ver.webSocketDebuggerUrl, async (send) => await send(method, params), 8000);
  }

  async closeNonGeminiTabs() {
    if (this.preserveSquadTabs) return;
    if (!(await this.cdpAlive())) return;
    const pages = await this.listPages().catch(() => []);
    const extras = pages.filter((p) => /chatgpt\.com|chat\.openai\.com/i.test(p.url || ""));
    for (const ex of extras) {
      if (pages.length > 1 && ex.id) {
        await this.browserCall("Target.closeTarget", { targetId: ex.id }).catch(() => {});
      }
    }
  }

  async ensureGeminiPage(opts = {}) {
    const ensureChatRoute = opts.ensureChatRoute !== false;
    if (opts.fast && this._mainPageObj?.webSocketDebuggerUrl && !this._ambientBusy) {
      return this._mainPageObj;
    }
    if (!(await this.cdpAlive())) {
      this._mainPageObj = null;
      await this.launch({ visible: false });
    }
    await this.closeNonGeminiTabs().catch(() => {});
    let pages = await this.listPages();
    let gemPages = pages.filter((p) => /gemini\.google\.com/i.test(p.url || ""));

    // Separate user main chat tab from leftover ambient Live Vision ("MOOD: ... SAY: ...") tabs across restarts
    let page = this._mainPageId ? gemPages.find((p) => p.id === this._mainPageId && p.id !== this._ambientPageId) : null;
    if (!page && gemPages.length > 1) {
      const ambientCandidates = [];
      for (const p of gemPages) {
        if (p.id === this._ambientPageId) {
          ambientCandidates.push(p);
          continue;
        }
        const info = await this.evalOnPage(p, GEMINI_INSPECT_EXPR).catch(() => null);
        if (info?.lastText && /^\s*MOOD\s*:/im.test(info.lastText)) {
          ambientCandidates.push(p);
        } else if (!page) {
          page = p;
        }
      }
      if (ambientCandidates.length) {
        if (!this._ambientPageId || !gemPages.some((p) => p.id === this._ambientPageId)) {
          this._ambientPageId = ambientCandidates[0].id;
        }
        // Close duplicate leaked ambient tabs so Chrome stays lean (max 1 main + 1 ambient)
        for (const dup of ambientCandidates) {
          if (dup.id !== this._ambientPageId && dup.id !== page?.id) {
            await this.browserCall("Target.closeTarget", { targetId: dup.id }).catch(() => {});
          }
        }
      }
    }
    if (!page) {
      page = gemPages.find((p) => p.id !== this._ambientPageId) || gemPages[0];
    }
    if (!page) {
      await this.browserCall("Target.createTarget", { url: GEMINI_URL }).catch(() => {});
      await sleep(1400);
      pages = await this.listPages();
      page = pages.find((p) => /gemini\.google\.com|accounts\.google\.com/i.test(p.url || "")) || pages[0];
    }
    if (page?.id) {
      const changedMain = this._mainPageId !== page.id;
      this._mainPageId = page.id;
      this._mainPageObj = page;
      if (changedMain && !this._ambientBusy) {
        await this.browserCall("Target.activateTarget", { targetId: page.id }).catch(() => {});
      }
    }
    const isAuth = /accounts\.google\.com/i.test(page?.url || "");
    if (page && ensureChatRoute && !isAuth && !isGeminiChatUrl(page.url || "")) {
      await this.withSocket(page.webSocketDebuggerUrl, async (send) => {
        await send("Page.navigate", { url: GEMINI_URL });
      }, 8000).catch(() => {});
      for (let i = 0; i < 16; i += 1) {
        await sleep(300);
        const info = await this.evalOnPage(page, GEMINI_INSPECT_EXPR).catch(() => null);
        if (info && (info.ready || info.isLogin)) break;
      }
      const refreshed = await this.listPages().catch(() => []);
      page = refreshed.find((p) => p.id === page.id) || page;
    }
    return page;
  }

  async status() {
    const alive = await this.cdpAlive();
    if (!alive) {
      this.hwnd = null;
      this.visible = false;
      return {
        running: false,
        visible: false,
        port: this.port,
        ready: false,
        isLogin: false,
        generating: false,
        url: "",
        busy: this.busy,
      };
    }

    if (process.platform === "win32") {
      try {
        const h = await this.resolveHwnd();
        const st = await this.win.send("STATE", h);
        if (st.startsWith("OK ")) {
          const parts = st.split(" ");
          this.visible = parts[1] === "1" && Number(parts[2]) > -20000;
        }
      } catch {
        // ignore
      }
    }

    try {
      const pages = await this.listPages();
      const page =
        (this._mainPageId && pages.find((p) => p.id === this._mainPageId)) ||
        pages.find((p) => /gemini\.google\.com|accounts\.google\.com/i.test(p.url || "") && p.id !== this._ambientPageId) ||
        pages.find((p) => /gemini\.google\.com|accounts\.google\.com/i.test(p.url || "")) ||
        pages[0];
      if (!page) {
        return {
          running: true,
          visible: this.visible,
          port: this.port,
          ready: false,
          isLogin: false,
          generating: false,
          url: "",
          busy: this.busy,
        };
      }
      const info = await this.evalOnPage(page, GEMINI_INSPECT_EXPR);
      let detectedModel = info?.detectedModel || "";
      if (
        detectedModel &&
        !detectedModel.endsWith("_task") &&
        !info?.hasModePills &&
        info?.isExistingConv &&
        this._lastSelectedModel === `${detectedModel}_task`
      ) {
        detectedModel = this._lastSelectedModel;
      }
      return {
        running: true,
        visible: this.visible,
        port: this.port,
        ready: Boolean(info?.ready),
        isLogin: Boolean(info?.isLogin),
        generating: Boolean(info?.generating),
        detectedModel,
        url: info?.url || page.url || "",
        responseCount: info?.responseCount || 0,
        busy: this.busy,
      };
    } catch (err) {
      return {
        running: true,
        visible: this.visible,
        port: this.port,
        ready: false,
        isLogin: false,
        generating: false,
        url: "",
        busy: this.busy,
        error: err?.message || String(err),
      };
    }
  }

  async getUsage(opts = {}) {
    const force = Boolean(opts && opts.force);
    const now = Date.now();
    if (!force && this._usageCache && now - this._usageCacheAt < 60000) {
      return { ...this._usageCache, cached: true };
    }
    if (!(await this.cdpAlive())) {
      return this._usageCache
        ? { ...this._usageCache, cached: true, stale: true }
        : { ok: false, error: "Chrome Gemini Web chưa chạy." };
    }

    const ver = await fetch(`http://127.0.0.1:${this.port}/json/version`).then((r) => r.json()).catch(() => null);
    if (!ver || !ver.webSocketDebuggerUrl) {
      return { ok: false, error: "Không kết nối được CDP trình duyệt." };
    }

    // Tạo target ẩn hoàn toàn (hidden: true) + attach trực tiếp qua flatten session trên browser WS
    // -> KHÔNG bao giờ bật cửa sổ Chrome và KHÔNG đụng vào tab chat đang mở!
    let createdTargetId = null;
    try {
      const parsed = await this.withSocket(ver.webSocketDebuggerUrl, async (send, ws) => {
        let sessSeq = 50000;
        const sendInSession = (sessionId, method, params = {}, callTimeoutMs = 8000) =>
          new Promise((resolve, reject) => {
            const cid = sessSeq++;
            const cleanup = () => {
              clearTimeout(timer);
              ws.removeEventListener("message", onMsg);
              ws.removeEventListener("close", onClose);
              ws.removeEventListener("error", onErr);
            };
            const timer = setTimeout(() => {
              cleanup();
              reject(new Error(`CDP session timeout: ${method}`));
            }, callTimeoutMs);
            const onClose = () => {
              cleanup();
              reject(new Error("WebSocket đã đóng khi đọc hạn mức."));
            };
            const onErr = (e) => {
              cleanup();
              reject(new Error(e?.message || "Lỗi WebSocket khi đọc hạn mức."));
            };
            const onMsg = (ev) => {
              let msg;
              try { msg = JSON.parse(typeof ev.data === "string" ? ev.data : ev.data.toString("utf8")); } catch { return; }
              if (msg.id === cid) {
                cleanup();
                if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
                else resolve(msg.result);
              }
            };
            ws.addEventListener("message", onMsg);
            ws.addEventListener("close", onClose, { once: true });
            ws.addEventListener("error", onErr, { once: true });
            try {
              ws.send(JSON.stringify({ id: cid, sessionId, method, params }));
            } catch (err) {
              cleanup();
              reject(err);
            }
          });

        const created = await send("Target.createTarget", {
          url: "https://gemini.google.com/usage",
          hidden: true,
        });
        createdTargetId = created?.targetId || null;
        if (!createdTargetId) throw new Error("Không tạo được target ẩn đọc hạn mức.");

        const attached = await send("Target.attachToTarget", {
          targetId: createdTargetId,
          flatten: true,
        });
        const sessionId = attached?.sessionId;
        if (!sessionId) throw new Error("Không attach được vào target ẩn.");

        await sleep(1000);
        const evalExpr = `(() => {
          const text = String((document.body && document.body.innerText) || "");
          const lines = text.split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);
          const findSection = (titleRe) => {
            const idx = lines.findIndex((l) => titleRe.test(l));
            if (idx < 0) return null;
            const win = lines.slice(idx, idx + 8).join(" | ");
            const usedMatch = win.match(/(?:đã sử dụng|used)\\s*(\\d{1,3})\\s*%/i) || win.match(/(\\d{1,3})\\s*%\\s*(?:đã sử dụng|used)/i);
            const leftMatch = win.match(/(\\d{1,3})\\s*%\\s*(?:left|còn lại)/i);
            const resetMatch = win.match(/(đặt lại[^|]+|resets?[^|]+)/i);
            let usedPct = null;
            let leftPct = null;
            if (usedMatch) {
              usedPct = Math.max(0, Math.min(100, Number(usedMatch[1])));
              leftPct = Math.max(0, 100 - usedPct);
            } else if (leftMatch) {
              leftPct = Math.max(0, Math.min(100, Number(leftMatch[1])));
              usedPct = Math.max(0, 100 - leftPct);
            }
            return {
              found: usedPct !== null,
              usedPct,
              leftPct,
              resetText: resetMatch ? resetMatch[1].trim() : "",
            };
          };
          const current = findSection(/^(mức sử dụng hiện tại|current usage)/i);
          const weekly = findSection(/^(hạn mức hằng tuần|weekly limit)/i);
          const planMatch = text.match(/\\b(ULTRA|PRO|PLUS)\\b/);
          const updatedMatch = text.match(/(vừa cập nhật|just updated|cập nhật[^\\n]+)/i);
          return {
            ready: Boolean((current && current.found) || (weekly && weekly.found)),
            plan: planMatch ? ("Google AI " + planMatch[1].charAt(0) + planMatch[1].slice(1).toLowerCase()) : "Google AI",
            updatedText: updatedMatch ? updatedMatch[1].trim() : "",
            current,
            weekly,
          };
        })()`;

        for (let i = 0; i < 20; i += 1) {
          const r = await sendInSession(sessionId, "Runtime.evaluate", { expression: evalExpr, returnByValue: true }).catch(() => null);
          const v = r?.result?.value;
          if (v && v.ready) return v;
          await sleep(300);
        }
        const finalR = await sendInSession(sessionId, "Runtime.evaluate", { expression: evalExpr, returnByValue: true }).catch(() => null);
        return finalR?.result?.value || { ready: false };
      }, 16000);

      if (!parsed || !parsed.ready) {
        return { ok: false, error: "Chưa đọc được số % từ gemini.google.com/usage (hãy kiểm tra đã đăng nhập chưa)." };
      }

      const payload = {
        ok: true,
        plan: parsed.plan || "Google AI",
        updatedText: parsed.updatedText || "",
        current: parsed.current && parsed.current.found ? parsed.current : null,
        weekly: parsed.weekly && parsed.weekly.found ? parsed.weekly : null,
        fetchedAt: Date.now(),
      };
      this._usageCache = payload;
      this._usageCacheAt = Date.now();
      return payload;
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    } finally {
      if (createdTargetId) {
        await this.withSocket(ver.webSocketDebuggerUrl, async (send) => {
          await send("Target.closeTarget", { targetId: createdTargetId });
        }, 4000).catch(() => {});
      }
    }
  }

  async newChat(opts = {}) {
    const onlyIfRunning = Boolean(opts && opts.onlyIfRunning);
    if (onlyIfRunning && !(await this.cdpAlive())) {
      return { running: false, skipped: true };
    }
    this._lastMirroredText = "";
    const page = await this.ensureGeminiPage();
    await this.withSocket(page.webSocketDebuggerUrl, async (send) => {
      await send("Page.navigate", { url: GEMINI_URL });
    });
    await sleep(1400);
    return await this.status();
  }

  async syncDraft(fullText = "") {
    const targetText = String(fullText || "");
    if (this.busy || this._modelSwitchBusy) {
      return { ok: false, skipped: true, reason: "busy" };
    }
    if (!(await this.cdpAlive())) {
      return { ok: false, skipped: true, reason: "not_running" };
    }
    if (this._draftSyncBusy) {
      this._pendingDraftText = targetText;
      return { ok: true, queued: true };
    }
    this._draftSyncBusy = true;
    try {
      let cur = targetText;
      while (true) {
        if (this.busy || this._modelSwitchBusy) break;
        await this._applyDraftOnce(cur);
        if (this._pendingDraftText !== undefined && this._pendingDraftText !== null) {
          cur = this._pendingDraftText;
          this._pendingDraftText = null;
        } else {
          break;
        }
      }
      return { ok: true, mirroredLen: (this._lastMirroredText || "").length };
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    } finally {
      this._draftSyncBusy = false;
      this._pendingDraftText = null;
    }
  }

  async _applyDraftOnce(targetText) {
    const pages = await this.listPages().catch(() => []);
    const page =
      (this._mainPageId && pages.find((p) => p.id === this._mainPageId && isGeminiChatUrl(p.url || ""))) ||
      pages.find((p) => p.type === "page" && p.id !== this._ambientPageId && isGeminiChatUrl(p.url || ""));
    if (!page || !page.webSocketDebuggerUrl) return;

    const prev = (this._lastMirroredText || "").replace(/\r\n/g, "\n");
    const normTarget = String(targetText || "").replace(/\r\n/g, "\n");
    const prevChars = Array.from(prev);
    const targetChars = Array.from(normTarget);
    let commonLen = 0;
    const minLen = Math.min(prevChars.length, targetChars.length);
    while (commonLen < minLen && prevChars[commonLen] === targetChars[commonLen]) {
      commonLen += 1;
    }
    const toDelete = prevChars.length - commonLen;
    const toInsert = targetChars.slice(commonLen).join("");
    const prevTrimLen = prev.replace(/\u00a0/g, " ").trim().length;
    // Chỉ dùng Backspace + insertText khi phần chung đủ dài, không lệch độ dài và sửa ở cuối (gõ tiếp, nhấn Backspace, gõ dấu Telex)
    const canTailPatch = Boolean(prev && commonLen >= 16 && toDelete <= 24);

    await this.withSocket(page.webSocketDebuggerUrl, async (send) => {
      // BẮT BUỘC trên cửa sổ Chrome ẩn (SW_HIDE): bật Focus Emulation để Blink xử lý phím Backspace & Ctrl+A!
      await send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
      const sendKey = async (key, code, vk, modifiers = 0) => {
        await send("Input.dispatchKeyEvent", {
          type: "keyDown",
          key,
          code,
          windowsVirtualKeyCode: vk,
          nativeVirtualKeyCode: vk,
          modifiers,
        });
        await send("Input.dispatchKeyEvent", {
          type: "keyUp",
          key,
          code,
          windowsVirtualKeyCode: vk,
          nativeVirtualKeyCode: vk,
          modifiers,
        });
      };

      const focusEnd = async () => {
        const r = await send("Runtime.evaluate", {
          returnByValue: true,
          expression: `(() => {
            const sels = [
              '[contenteditable="true"][role="textbox"]',
              'rich-textarea .ql-editor[contenteditable="true"]',
              'div.ql-editor[contenteditable="true"]',
              'rich-textarea [contenteditable="true"]'
            ];
            const el = sels.map((s) => document.querySelector(s)).find((e) => e && e.getBoundingClientRect().width > 0);
            if (!el) return { ok: false, len: 0 };
            const curTxt = (el.innerText || "").replace(/\\u00a0/g, " ").trim();
            el.focus();
            const range = document.createRange();
            range.selectNodeContents(el);
            range.collapse(false);
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
            return { ok: true, len: curTxt.length };
          })()`,
        });
        return r?.result?.value || { ok: false, len: 0 };
      };

      const insertSafe = async (str) => {
        if (!str) return;
        await send("Input.insertText", { text: str });
      };

      const clearAllHard = async () => {
        const f = await focusEnd();
        if (!f.ok) return false;
        if (f.len > 0) {
          // Ctrl+A + Backspace xóa sạch 100% mọi đoạn nhiều dòng (không bị sót như execCommand("delete"))
          await sendKey("a", "KeyA", 65, 2);
          await sleep(25);
          await sendKey("Backspace", "Backspace", 8, 0);
          await sleep(35);
        }
        return true;
      };

      if (canTailPatch) {
        const f = await focusEnd();
        if (f.ok && f.len > 0 && Math.abs(f.len - prevTrimLen) <= 2) {
          for (let i = 0; i < toDelete; i += 1) {
            await sendKey("Backspace", "Backspace", 8, 0);
          }
          if (toInsert) {
            await insertSafe(toInsert);
          }
          this._lastMirroredText = normTarget;
          return;
        }
      }

      if (!(await clearAllHard())) return;
      if (normTarget) {
        await insertSafe(normTarget);
      }
      this._lastMirroredText = normTarget;
    }, 8000);
  }

  async selectModel(model = "helium", effort = "medium", opts = {}) {
    const raw = String(model || "helium").toLowerCase().trim();
    const validModels = ["neon", "helium", "carbon", "neon_task", "helium_task", "carbon_task"];
    const wantModel = validModels.includes(raw) ? raw : "helium";
    const isTask = wantModel.endsWith("_task");
    const wantEffort = isTask
      ? "task"
      : (["low", "medium", "high"].includes(String(effort || "").toLowerCase())
          ? String(effort).toLowerCase()
          : "medium");

    if (this._modelSwitchBusy) {
      return await new Promise((resolve) => {
        if (this._pendingModelSwitch) {
          this._pendingModelSwitch.resolve({ ok: true, superseded: true, model: wantModel, effort: wantEffort });
        }
        this._pendingModelSwitch = { model: wantModel, effort: wantEffort, opts, resolve };
      });
    }

    this._modelSwitchBusy = true;
    try {
      let result = await this._runSelectModel(wantModel, wantEffort, opts);
      if (result && result.ok) this._lastSelectedModel = wantModel;
      while (this._pendingModelSwitch) {
        const next = this._pendingModelSwitch;
        this._pendingModelSwitch = null;
        try {
          const nextRes = await this._runSelectModel(next.model, next.effort, next.opts || {});
          if (nextRes && nextRes.ok) this._lastSelectedModel = next.model;
          next.resolve(nextRes);
          result = nextRes;
        } catch (err) {
          next.resolve({ ok: false, error: err?.message || String(err) });
        }
      }
      return result;
    } finally {
      this._modelSwitchBusy = false;
    }
  }

  async _runSelectModel(wantModel, wantEffort, opts = {}) {
    this._lastMirroredText = "";
    const isTask = wantModel.endsWith("_task");
    const baseModel = wantModel.startsWith("neon") ? "neon" : (wantModel.startsWith("carbon") ? "carbon" : "helium");
    const page = await this.ensureGeminiPage();

    const result = await this.withSocket(page.webSocketDebuggerUrl, async (send) => {
      // Bật focus emulation NGAY TỪ ĐẦU để click pill Nhiệm vụ / Cuộc trò chuyện không bao giờ bị hụt khi vừa chuyển từ tab ChatGPT sang!
      await send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
      const evl = async (expression) => {
        const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
        return r?.result?.value;
      };
      const clickAt = async (x, y) => {
        await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
        await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
        await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
      };
      const pressEsc = async () => {
        await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
      };

      const readModePills = async () =>
        await evl(`(() => {
          const btns = Array.from(document.querySelectorAll("button"));
          const findPill = (re) => {
            const b = btns.find((el) => re.test((el.innerText || "").trim()));
            if (!b) return null;
            const r = b.getBoundingClientRect();
            if (!r.width || !r.height) return null;
            return {
              selected: b.getAttribute("aria-selected") === "true" || b.getAttribute("aria-pressed") === "true",
              x: r.left + r.width / 2,
              y: r.top + r.height / 2,
            };
          };
          return {
            url: location.href,
            chat: findPill(/^(cuộc trò chuyện|chat)$/i),
            task: findPill(/^(nhiệm vụ|tasks?)$/i),
          };
        })()`);

      const selectPillReliable = async (kind) => {
        const reStr = kind === "task" ? "/^(nhiệm vụ|tasks?)$/i" : "/^(cuộc trò chuyện|chat)$/i";
        let p = await readModePills();
        if (!p || !p[kind]) return false;
        if (p[kind].selected) return true;
        await clickAt(p[kind].x, p[kind].y);
        for (let i = 0; i < 6; i += 1) {
          await sleep(100);
          p = await readModePills();
          if (p?.[kind]?.selected) return true;
        }
        // Fallback DOM .click() nếu clickAt bị nuốt lúc mới đổi tab từ chatgpt.com sang
        await evl(`(() => {
          const b = Array.from(document.querySelectorAll("button")).find((el) => ${reStr}.test((el.innerText || "").trim()));
          if (b) b.click();
        })()`).catch(() => {});
        for (let i = 0; i < 10; i += 1) {
          await sleep(100);
          p = await readModePills();
          if (p?.[kind]?.selected) return true;
        }
        return Boolean(p?.[kind]?.selected);
      };

      const goNewChatAndWaitPills = async () => {
        await send("Page.navigate", { url: GEMINI_URL });
        for (let i = 0; i < 30; i += 1) {
          await sleep(150);
          const p = await readModePills();
          if (p && p.chat && p.task) return p;
        }
        return await readModePills();
      };

      const openModelMenu = async () => {
        const findBtnExpr = `(() => {
          return document.querySelector('button[data-test-id="bard-mode-menu-button"]') ||
            Array.from(document.querySelectorAll("button")).find((el) => {
              const al = (el.getAttribute("aria-label") || "").toLowerCase();
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0 && (
                /công cụ chọn chế độ|mode picker|choose.*model|chọn.*mô hình/i.test(al) ||
                (r.top < 100 && /gemini\\s*(neon|helium|carbon)/i.test((el.innerText || "").replace(/\\s+/g, " ")))
              );
            }) || null;
        })()`;
        const pt = await evl(`(() => {
          const b = ${findBtnExpr};
          if (!b) return null;
          const r = b.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        })()`);
        if (!pt) return false;
        await clickAt(pt.x, pt.y);
        for (let i = 0; i < 8; i += 1) {
          await sleep(90);
          const ready = await evl(`Boolean(document.querySelector('[role="menu"] [role="menuitemradio"]'))`);
          if (ready) return true;
        }
        // Fallback DOM .click() khi tab vừa chuyển từ chatgpt.com sang gemini.google.com lúc Chrome ẩn
        await evl(`(() => { const b = ${findBtnExpr}; if (b) b.click(); })()`).catch(() => {});
        for (let i = 0; i < 12; i += 1) {
          await sleep(100);
          const ready = await evl(`Boolean(document.querySelector('[role="menu"] [role="menuitemradio"]'))`);
          if (ready) return true;
        }
        return false;
      };

      // Đảm bảo đúng chế độ Nhiệm vụ (Task) hoặc Cuộc trò chuyện (Chat)
      let pills = await readModePills();
      let taskModeActive = false;

      if (isTask) {
        // Nếu đang bật lại Gemini Web (preserveConversation) khi đã ở trong 1 hội thoại /app/<id> -> giữ nguyên hội thoại, không reset sang New Chat
        const isExistingConv = /\/app\/[^/?#]+/i.test(pills?.url || "");
        if (isExistingConv && opts && opts.preserveConversation) {
          return { ok: true, preserved: true, model: wantModel, effort: "task", isTask: true, taskModeActive: true, modelPicked: true, effortPicked: false };
        }
        // Luôn mở New Conversation (hoặc dùng /app hiện tại) rồi chọn chế độ Nhiệm vụ
        if (isExistingConv || !pills?.task) {
          pills = await goNewChatAndWaitPills();
        }
        if (pills?.task) {
          taskModeActive = await selectPillReliable("task");
        }
      } else {
        // Chuyển về chế độ Chat thường (có Effort) nếu đang ở chế độ Nhiệm vụ
        if (pills?.task?.selected && pills?.chat) {
          await selectPillReliable("chat");
        } else if (!pills?.chat && !pills?.task) {
          // Đang ở trong 1 cuộc trò chuyện đã gửi tin; kiểm tra xem menu model có "Cấp độ tư duy" không
          if (await openModelMenu()) {
            const hasEffort = await evl(`Boolean(Array.from(document.querySelectorAll('[role="menu"] [role="menuitem"]')).find((e) => /cấp độ tư duy|thinking level|effort/i.test(e.innerText || "")))`);
            await pressEsc();
            await sleep(120);
            if (!hasEffort) {
              // Cuộc trò chuyện cũ là Task -> mở New Conversation để thoát sang Chat có Effort
              pills = await goNewChatAndWaitPills();
              if (pills?.chat && !pills.chat.selected) {
                await selectPillReliable("chat");
              }
            }
          }
        }
      }

      if (!(await openModelMenu())) {
        return { ok: false, error: "Không tìm thấy nút chọn model trên Gemini Web." };
      }

      // 1. Chọn Model (Helium / Neon / Carbon)
      const modelMatch = await evl(`(() => {
        const re = ${baseModel === "neon" ? "/\\bneon\\b/i" : (baseModel === "carbon" ? "/\\bcarbon\\b/i" : "/\\bhelium\\b/i")};
        const items = Array.from(document.querySelectorAll('[role="menu"] [role="menuitemradio"]'));
        const target = items.find((el) => re.test(el.innerText || ""));
        if (!target) return null;
        const r = target.getBoundingClientRect();
        return {
          already: target.getAttribute("aria-checked") === "true",
          x: r.left + r.width / 2,
          y: r.top + r.height / 2,
        };
      })()`);

      let modelPicked = false;
      if (modelMatch) {
        if (!modelMatch.already) {
          await clickAt(modelMatch.x, modelMatch.y);
          await sleep(420);
          // Kiểm tra chắc chắn model đã được chọn; nếu chưa, fallback DOM .click()
          const stillUnchecked = await evl(`(() => {
            const re = ${baseModel === "neon" ? "/\\bneon\\b/i" : (baseModel === "carbon" ? "/\\bcarbon\\b/i" : "/\\bhelium\\b/i")};
            const t = Array.from(document.querySelectorAll('[role="menu"] [role="menuitemradio"]')).find((el) => re.test(el.innerText || ""));
            if (t && t.getAttribute("aria-checked") !== "true") { t.click(); return true; }
            return false;
          })()`).catch(() => false);
          if (stillUnchecked) await sleep(350);
        }
        modelPicked = true;
      }

      const closeMenusOnly = async () => {
        for (let k = 0; k < 2; k += 1) {
          const open = await evl(`Boolean(document.querySelector('[role="menu"]'))`).catch(() => false);
          if (!open) break;
          await pressEsc();
          await sleep(120);
        }
      };

      // Task mode không có mức effort -> đóng menu và XÁC NHẬN LẠI pill Nhiệm vụ đang thực sự bật!
      if (isTask) {
        await closeMenusOnly();
        taskModeActive = await selectPillReliable("task");
        return { ok: modelPicked && taskModeActive, model: wantModel, effort: "task", isTask: true, taskModeActive, modelPicked, effortPicked: false };
      }

      // Kiểm tra nếu menu tự đóng sau khi chọn model thì mở lại để chọn Cấp độ tư duy
      const menuStillOpen = await evl(`Boolean(document.querySelector('[role="menu"] [role="menuitem"]'))`);
      if (!menuStillOpen) {
        await openModelMenu();
      }

      // 2. Hover vào "Cấp độ tư duy" / "Thinking level" để mở submenu effort
      const effortTrigger = await evl(`(() => {
        const el = Array.from(document.querySelectorAll('[role="menu"] [role="menuitem"]'))
          .find((e) => /cấp độ tư duy|thinking level|effort/i.test(e.innerText || ""));
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      })()`);

      let effortPicked = false;
      if (effortTrigger) {
        await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: effortTrigger.x, y: effortTrigger.y });
        await sleep(360);
        await clickAt(effortTrigger.x, effortTrigger.y);
        await sleep(320);

        const effortRe =
          wantEffort === "low"
            ? "/\\b(thấp|low)\\b/i"
            : wantEffort === "high"
              ? "/\\b(cao|high)\\b/i"
              : "/\\b(trung bình|medium)\\b/i";

        const effortTarget = await evl(`(() => {
          const menus = Array.from(document.querySelectorAll('[role="menu"]'));
          const sub = menus.length > 1 ? menus[menus.length - 1] : document;
          const items = Array.from(sub.querySelectorAll('[role="menuitemradio"], [role="option"]'));
          const target = items.find((el) => ${effortRe}.test(el.innerText || ""));
          if (!target) return null;
          const r = target.getBoundingClientRect();
          return {
            already: target.getAttribute("aria-checked") === "true",
            x: r.left + r.width / 2,
            y: r.top + r.height / 2,
            text: (target.innerText || "").trim().split(/[\\r\\n]+/)[0],
          };
        })()`);

        if (effortTarget) {
          if (!effortTarget.already) {
            await clickAt(effortTarget.x, effortTarget.y);
            await sleep(320);
          }
          effortPicked = true;
        }
      }

      await closeMenusOnly();
      return { ok: modelPicked || effortPicked, model: wantModel, effort: wantEffort, isTask: false, modelPicked, effortPicked };
    }, 20000);

    return result;
  }

  async listAccountModels(opts = {}) {
    const force = Boolean(opts && opts.force);
    const now = Date.now();
    if (!force && this._accountModelsCache && now - this._accountModelsCacheAt < 300000) {
      return this._accountModelsCache;
    }
    if (this.busy || this._modelSwitchBusy) {
      return this._accountModelsCache || { ok: false, models: [], currentModel: "", hasEffort: false };
    }
    if (!(await this.cdpAlive())) {
      // Auto-launch hidden Chrome transparently if user already logged in once before!
      const hasProfile = fs.existsSync(path.join(this.profileDir, "Default"));
      if (hasProfile) {
        await this.launch({ visible: false }).catch(() => {});
      }
      if (!(await this.cdpAlive())) {
        return this._accountModelsCache || { ok: false, models: [], currentModel: "", hasEffort: false, notRunning: true };
      }
    }
    this._modelSwitchBusy = true;
    try {
      const page = await this.ensureGeminiPage({ ensureChatRoute: false });
      const info = await this.evalOnPage(page, GEMINI_INSPECT_EXPR).catch(() => null);
      if (!info?.ready || info?.isLogin) {
        return { ok: false, needLogin: true, models: [], currentModel: "", hasEffort: false };
      }

      const data = await this.withSocket(page.webSocketDebuggerUrl, async (send) => {
        await send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
        const evl = async (expression) => {
          const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
          return r?.result?.value;
        };
        const clickAt = async (x, y) => {
          await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
          await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
          await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
        };
        const pressEsc = async () => {
          await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
          await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        };

        const btnInfo = await evl(`(() => {
          const b = document.querySelector('button[data-test-id="bard-mode-menu-button"]') ||
            Array.from(document.querySelectorAll("button")).find((el) => {
              const al = (el.getAttribute("aria-label") || "").toLowerCase();
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0 && /công cụ chọn chế độ|mode picker|choose.*model|chọn.*mô hình|model selector/i.test(al);
            }) || null;
          if (!b) return null;
          const r = b.getBoundingClientRect();
          const label = (b.innerText || "").replace(/\\s+/g, " ").replace(/arrow_drop_down|keyboard_arrow_down|expand_more/gi, "").trim();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2, label };
        })()`);

        if (!btnInfo) return { ok: false, models: [], currentModel: "", hasEffort: false };

        await clickAt(btnInfo.x, btnInfo.y);
        let menuOpen = false;
        for (let i = 0; i < 12; i += 1) {
          await sleep(90);
          menuOpen = Boolean(await evl(`Boolean(document.querySelector('.cdk-overlay-pane [role="menuitemradio"], .cdk-overlay-pane [role="option"]'))`));
          if (menuOpen) break;
        }
        if (!menuOpen) {
          await evl(`(() => {
            const b = document.querySelector('button[data-test-id="bard-mode-menu-button"]');
            if (b) b.click();
          })()`).catch(() => {});
          for (let i = 0; i < 12; i += 1) {
            await sleep(90);
            menuOpen = Boolean(await evl(`Boolean(document.querySelector('.cdk-overlay-pane [role="menuitemradio"], .cdk-overlay-pane [role="option"]'))`));
            if (menuOpen) break;
          }
        }

        if (!menuOpen) {
          return {
            ok: Boolean(btnInfo.label),
            models: btnInfo.label ? [{ name: btnInfo.label, label: btnInfo.label, desc: "", selected: true }] : [],
            currentModel: btnInfo.label || "",
            hasEffort: false,
          };
        }

        const parsed = await evl(`(() => {
          const panes = Array.from(document.querySelectorAll('.cdk-overlay-pane'));
          const menuPane = panes.find((p) => p.querySelector('[role="menuitemradio"], [role="option"]')) || document;
          const rawItems = Array.from(menuPane.querySelectorAll('[role="menuitemradio"], [role="option"], [role="menuitem"]'));
          const seen = new Set();
          const models = [];
          let hasEffort = false;
          for (const el of rawItems) {
            const r = el.getBoundingClientRect();
            if (r.width < 60 || r.height < 20) continue;
            const fullText = (el.innerText || "").replace(/\\u00a0/g, " ").trim();
            if (!fullText) continue;
            if (/cấp độ tư duy|thinking level|effort/i.test(fullText)) { hasEffort = true; continue; }
            if (/^(nâng cấp|upgrade|manage|quản lý|tìm hiểu thêm|learn more)/i.test(fullText)) continue;

            // Filter out locked/upgrade-required items so ONLY unlocked plan models appear!
            const isDisabled = el.disabled || el.getAttribute("aria-disabled") === "true";
            const hasUpgradeCta = /\\b(upgrade|nâng cấp|subscribe|đăng ký gói|unlock|trả phí)\\b/i.test(fullText) ||
              Boolean(el.querySelector('a[href*="upgrade"], a[href*="plans"]'));
            const hasLockIcon = Boolean(Array.from(el.querySelectorAll('mat-icon')).find((ic) => /lock/i.test((ic.textContent || "") + " " + (ic.getAttribute("data-mat-icon-name") || ""))));
            if (isDisabled || hasUpgradeCta || hasLockIcon) continue;

            const lines = fullText
              .split(/\\r?\\n/)
              .map((s) => s.replace(/^(check|check_circle|done|lock|chevron_right|auto_awesome|bolt|spark)\\b/i, "").trim())
              .filter((s) => s && !/^(check|check_circle|done|lock|chevron_right|auto_awesome|new|mới|beta)$/i.test(s));
            if (!lines.length) continue;

            // Gemini shows either "ShortName\\nLong Description" OR "Long Description\\nShortModelName" (e.g. "Phân tích sâu hơn\\nNeon")
            let label = lines[0];
            let desc = lines.slice(1).join(" · ");
            if (lines.length >= 2 && lines[1].length <= 22 && lines[0].length > lines[1].length + 3) {
              label = lines[1];
              desc = lines[0];
            }
            const key = label.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);

            const selected =
              el.getAttribute("aria-checked") === "true" ||
              el.getAttribute("aria-selected") === "true";
            models.push({ name: label, label, desc: desc.slice(0, 62), matchText: fullText, selected });
          }
          return { models, hasEffort };
        })()`);

        await pressEsc();
        await sleep(120);
        const models = Array.isArray(parsed?.models) ? parsed.models : [];
        const sel = models.find((m) => m.selected);
        return {
          ok: models.length > 0,
          models,
          currentModel: sel?.label || btnInfo.label || (models[0]?.label || ""),
          hasEffort: Boolean(parsed?.hasEffort),
        };
      }, 15000);

      if (data && data.ok) {
        this._accountModelsCache = data;
        this._accountModelsCacheAt = Date.now();
      }
      return data;
    } catch (err) {
      return { ok: false, error: err?.message || String(err), models: [], currentModel: "", hasEffort: false };
    } finally {
      this._modelSwitchBusy = false;
    }
  }

  async _selectModelOnPage(page, modelName, effort = null) {
    const targetName = String(modelName || "").trim();
    if (!page || !targetName) return { ok: false, error: "Chưa chọn tên model." };
    return await this.withSocket(page.webSocketDebuggerUrl, async (send) => {
      await send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
      const evl = async (expression) => {
        const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
        return r?.result?.value;
      };
      const clickAt = async (x, y) => {
        await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
        await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
        await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
      };
      const pressEsc = async () => {
        await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
      };
      const openMenu = async () => {
        const pt = await evl(`(() => {
          const b = document.querySelector('button[data-test-id="bard-mode-menu-button"]') ||
            Array.from(document.querySelectorAll("button")).find((el) => {
              const al = (el.getAttribute("aria-label") || "").toLowerCase();
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0 && /công cụ chọn chế độ|mode picker|choose.*model|chọn.*mô hình/i.test(al);
            });
          if (!b) return null;
          const r = b.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        })()`);
        if (!pt) return false;
        await clickAt(pt.x, pt.y);
        for (let i = 0; i < 12; i += 1) {
          await sleep(90);
          if (await evl(`Boolean(document.querySelector('.cdk-overlay-pane [role="menuitemradio"], .cdk-overlay-pane [role="option"]'))`)) return true;
        }
        await evl(`(() => { const b = document.querySelector('button[data-test-id="bard-mode-menu-button"]'); if (b) b.click(); })()`).catch(() => {});
        for (let i = 0; i < 10; i += 1) {
          await sleep(90);
          if (await evl(`Boolean(document.querySelector('.cdk-overlay-pane [role="menuitemradio"], .cdk-overlay-pane [role="option"]'))`)) return true;
        }
        return false;
      };

      if (!(await openMenu())) return { ok: false, error: "Không mở được menu chọn model trên Gemini Web." };
      const wantJson = JSON.stringify(targetName.toLowerCase());
      const match = await evl(`(() => {
        const want = ${wantJson};
        const panes = Array.from(document.querySelectorAll('.cdk-overlay-pane'));
        const menuPane = panes.find((p) => p.querySelector('[role="menuitemradio"], [role="option"]')) || document;
        const items = Array.from(menuPane.querySelectorAll('[role="menuitemradio"], [role="option"]'));
        let best = null;
        for (const el of items) {
          const r = el.getBoundingClientRect();
          if (r.width < 60 || r.height < 20) continue;
          const lines = (el.innerText || "").split(/\\r?\\n/).map((s) => s.trim().toLowerCase()).filter(Boolean);
          const full = lines.join(" ");
          if (lines.includes(want)) { best = el; break; }
          if (!best && full.includes(want)) best = el;
        }
        if (!best) return null;
        const r = best.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, already: best.getAttribute("aria-checked") === "true" };
      })()`);
      if (!match) {
        await pressEsc();
        return { ok: false, error: `Không thấy model "${targetName}" trong gói tài khoản này.` };
      }
      if (!match.already) {
        await clickAt(match.x, match.y);
        await sleep(420);
      }
      if (effort && ["low", "medium", "high"].includes(String(effort).toLowerCase())) {
        const stillOpen = await evl(`Boolean(document.querySelector('.cdk-overlay-pane [role="menuitem"]'))`);
        if (!stillOpen) await openMenu();
        const effBtn = await evl(`(() => {
          const el = Array.from(document.querySelectorAll('.cdk-overlay-pane [role="menuitem"]'))
            .find((e) => /cấp độ tư duy|thinking level|effort/i.test(e.innerText || ""));
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        })()`);
        if (effBtn) {
          await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: effBtn.x, y: effBtn.y });
          await sleep(320);
          await clickAt(effBtn.x, effBtn.y);
          await sleep(300);
          const eKey = String(effort).toLowerCase();
          const eRe = eKey === "low" ? "/\\b(thấp|low)\\b/i" : eKey === "high" ? "/\\b(cao|high)\\b/i" : "/\\b(trung bình|medium)\\b/i";
          const eTarget = await evl(`(() => {
            const menus = Array.from(document.querySelectorAll('.cdk-overlay-pane [role="menu"]'));
            const sub = menus.length > 1 ? menus[menus.length - 1] : document;
            const t = Array.from(sub.querySelectorAll('[role="menuitemradio"], [role="option"]')).find((el) => ${eRe}.test(el.innerText || ""));
            if (!t) return null;
            const r = t.getBoundingClientRect();
            return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
          })()`);
          if (eTarget) {
            await clickAt(eTarget.x, eTarget.y);
            await sleep(260);
          }
        }
      }
      for (let k = 0; k < 2; k += 1) {
        if (!(await evl(`Boolean(document.querySelector('.cdk-overlay-pane [role="menuitemradio"]'))`).catch(() => false))) break;
        await pressEsc();
        await sleep(100);
      }
      return { ok: true, currentModel: targetName, effort: effort || "" };
    }, 15000);
  }

  async ensureAmbientPage(preferredModel = "") {
    if (!(await this.cdpAlive())) {
      await this.launch({ visible: false });
    }
    let pages = await this.listPages();
    let page = this._ambientPageId ? pages.find((p) => p.id === this._ambientPageId) : null;
    if (!page) {
      // Reuse an existing old ambient tab (not the main chat tab) before spawning a new one
      const otherGem = pages.filter((p) => /gemini\.google\.com/i.test(p.url || "") && p.id !== this._mainPageId);
      for (const cand of otherGem) {
        const info = await this.evalOnPage(cand, GEMINI_INSPECT_EXPR).catch(() => null);
        if (info?.lastText && /^\s*MOOD\s*:/im.test(info.lastText)) {
          page = cand;
          this._ambientPageId = cand.id;
          break;
        }
      }
      // Close any excess leaked ambient tabs beyond the reused one
      if (page && otherGem.length > 1) {
        for (const extra of otherGem) {
          if (extra.id !== page.id) {
            const info = await this.evalOnPage(extra, GEMINI_INSPECT_EXPR).catch(() => null);
            if (info?.lastText && /^\s*MOOD\s*:/im.test(info.lastText)) {
              await this.browserCall("Target.closeTarget", { targetId: extra.id }).catch(() => {});
            }
          }
        }
      }
    }
    if (!page) {
      // background: true keeps the user's main chat tab active at all times
      const created = await this.browserCall("Target.createTarget", { url: GEMINI_URL, background: true }).catch(() => null);
      this._ambientPageId = created?.targetId || null;
      this._ambientModel = "";
      this._ambientTurns = 0;
      await sleep(1300);
      pages = await this.listPages();
      page = pages.find((p) => p.id === this._ambientPageId) || null;
    }
    if (!page) return null;
    // Periodically reset ambient tab to /app every 10 turns so image history never slows it down!
    if (this._ambientTurns >= 10) {
      this._ambientTurns = 0;
      this._ambientModel = "";
      await this.withSocket(page.webSocketDebuggerUrl, async (send) => {
        await send("Page.navigate", { url: GEMINI_URL });
      }, 8000).catch(() => {});
      await sleep(1000);
      pages = await this.listPages().catch(() => pages);
      page = pages.find((p) => p.id === this._ambientPageId) || page;
    }
    // Auto-pick a fast model (Helium/Flash/Fast) when user left smartVisionModel blank so Vision never stalls on heavy Neon
    let targetModel = String(preferredModel || "").trim();
    if (!targetModel && !this._ambientModel) {
      const cached = this._accountModelsCache?.models || [];
      const fastPick = cached.find((m) => /\b(helium|flash|fast|nhanh)\b/i.test(m.label || "") && !/\b(neon|pro|deep|ultra)\b/i.test(m.label || ""));
      targetModel = fastPick?.label || "Helium";
    }
    if (targetModel && targetModel.toLowerCase() !== this._ambientModel.toLowerCase() && !this._modelSwitchBusy) {
      for (let i = 0; i < 12; i += 1) {
        const st = await this.evalOnPage(page, GEMINI_INSPECT_EXPR).catch(() => null);
        if (st?.ready || st?.isLogin) break;
        await sleep(300);
      }
      const picked = await this._selectModelOnPage(page, targetModel, "low").catch(() => null);
      if (picked?.ok) this._ambientModel = targetModel;
      else if (!preferredModel) this._ambientModel = "__default__";
    }
    return page;
  }

  async sendAmbient(prompt, { attachments = [], modelName = "", timeoutMs = 45000 } = {}) {
    // Ambient background work uses its OWN mutex (_ambientBusy) — NEVER blocks user main chat!
    if (this._ambientBusy && Date.now() - this._ambientBusySince < 130000) {
      return { ok: false, skipped: true, error: "ambient_busy" };
    }
    if (this._modelSwitchBusy) {
      return { ok: false, skipped: true, error: "model_switch_busy" };
    }
    if (!(await this.cdpAlive())) {
      const hasProfile = fs.existsSync(path.join(this.profileDir, "Default"));
      if (!hasProfile) return { ok: false, needLogin: true };
      await this.launch({ visible: false }).catch(() => {});
    }
    const ambientPage = await this.ensureAmbientPage(modelName);
    if (!ambientPage) return { ok: false, skipped: true, error: "no_ambient_page" };
    const res = await this.sendAndWait(prompt, {
      attachments,
      timeoutMs,
      expectImage: false,
      pageOverride: ambientPage,
      silent: true,
      ambient: true,
    });
    if (res?.ok) this._ambientTurns += 1;
    return res;
  }

  async selectAccountModel(modelName, effort = null) {
    const targetName = String(modelName || "").trim();
    if (!targetName) return { ok: false, error: "Chưa chọn tên model." };
    if (this.busy || this._modelSwitchBusy) {
      return { ok: false, error: "Gemini đang bận, thử lại sau giây lát." };
    }
    this._modelSwitchBusy = true;
    try {
      const page = await this.ensureGeminiPage({ ensureChatRoute: false });
      const res = await this._selectModelOnPage(page, targetName, effort);

      if (res && res.ok && this._accountModelsCache) {
        this._accountModelsCache.currentModel = targetName;
        this._accountModelsCache.models = (this._accountModelsCache.models || []).map((m) => ({
          ...m,
          selected: m.label.toLowerCase() === targetName.toLowerCase(),
        }));
      }
      return res;
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    } finally {
      this._modelSwitchBusy = false;
    }
  }

  async close() {
    if (this.hwnd && process.platform === "win32") {
      await this.win.send("CLOSE", this.hwnd).catch(() => {});
    }
    if (await this.cdpAlive()) {
      try {
        const ver = await fetch(`http://127.0.0.1:${this.port}/json/version`).then((r) => r.json());
        if (ver.webSocketDebuggerUrl) {
          await this.withSocket(ver.webSocketDebuggerUrl, async (send) => {
            await send("Browser.close");
          });
        }
      } catch {
        // ignore
      }
    }
    await sleep(450);
    if (this.proc && !this.proc.killed) {
      try { this.proc.kill(); } catch {}
    }
    if (process.platform === "win32" && (await this.cdpAlive())) {
      try {
        const { execFile } = await import("node:child_process");
        const safeDir = String(this.profileDir || "").replace(/'/g, "''");
        await new Promise((resolve) => {
          execFile(
            "powershell.exe",
            [
              "-NoProfile",
              "-NonInteractive",
              "-Command",
              `Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${safeDir}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`,
            ],
            { windowsHide: true, timeout: 5000 },
            () => resolve()
          );
        });
      } catch {
        // ignore
      }
    }
    this.proc = null;
    this.hwnd = null;
    this._mainPageObj = null;
    this.visible = false;
    return await this.status();
  }

  async stop(targetPage = null) {
    if (!targetPage) this._stopRequested = true;
    let clickedStop = false;
    if (await this.cdpAlive()) {
      try {
        let page = targetPage;
        if (!page) {
          const pages = await this.listPages();
          page =
            (this._mainPageId && pages.find((p) => p.id === this._mainPageId)) ||
            pages.find((p) => /gemini\.google\.com/i.test(p.url || "") && p.id !== this._ambientPageId) ||
            pages.find((p) => /gemini\.google\.com/i.test(p.url || ""));
        }
        if (page && page.webSocketDebuggerUrl) {
          clickedStop = await this.withSocket(page.webSocketDebuggerUrl, async (send) => {
            await send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
            const pt = await send("Runtime.evaluate", {
              expression: `(() => {
                const sels = [
                  'button[data-test-id="stop-button"]',
                  'button[aria-label*="Dừng phản hồi" i]',
                  'button[aria-label*="Stop response" i]',
                  'button[aria-label*="Dừng" i]',
                  'button[aria-label*="Stop" i]'
                ];
                for (const s of sels) {
                  const b = document.querySelector(s);
                  if (b) {
                    const r = b.getBoundingClientRect();
                    if (r.width > 0 && r.height > 0) {
                      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
                    }
                  }
                }
                return null;
              })()`,
              returnByValue: true,
            });
            const p = pt?.result?.value;
            if (!p) return false;
            await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p.x, y: p.y });
            await send("Input.dispatchMouseEvent", { type: "mousePressed", x: p.x, y: p.y, button: "left", clickCount: 1 });
            await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: p.x, y: p.y, button: "left", clickCount: 1 });
            return true;
          }, 5000);
        }
      } catch {
        // ignore
      }
    }
    return { ok: true, stopped: true, clickedStop };
  }

  async extractGeneratedImages(send, { expectImage = false } = {}) {
    try {
      const scanExpr = `(async () => {
        let respEls = Array.from(document.querySelectorAll('section[data-test-id="model-response"], [data-testid="model-response"]'));
        if (!respEls.length) respEls = Array.from(document.querySelectorAll('model-response'));
        const last = respEls.length ? respEls[respEls.length - 1] : null;
        if (!last) return { pending: false, items: [] };

        const collectImgs = (root) => {
          const out = [];
          const walk = (node) => {
            if (!node) return;
            if (node.querySelectorAll) {
              for (const img of node.querySelectorAll('img')) out.push(img);
              for (const el of node.querySelectorAll('*')) {
                if (el.shadowRoot) walk(el.shadowRoot);
              }
            }
          };
          walk(root);
          return out;
        };

        const allImgs = collectImgs(last);
        const hasLoader = Boolean(last.querySelector('generated-image, single-image, [class*="image-loader"], [class*="generating"], mat-spinner, mat-progress-bar'));
        let pending = false;
        const imgs = allImgs.filter((img) => {
          const src = String(img.currentSrc || img.src || "");
          if (!src || src.startsWith("data:image/svg")) return false;
          if (/googleusercontent\\.com\\/a\\//i.test(src) || /gstatic\\.com\\/.*avatar|favicon|icon/i.test(src)) return false;
          if (!img.complete) { pending = true; return false; }
          const r = img.getBoundingClientRect();
          const w = Math.max(img.naturalWidth || 0, Math.round(r.width || 0));
          const h = Math.max(img.naturalHeight || 0, Math.round(r.height || 0));
          return w >= 128 && h >= 128;
        });
        if (!imgs.length && hasLoader) pending = true;

        const seen = new Set();
        const items = [];
        for (const img of imgs) {
          const src = String(img.currentSrc || img.src || "");
          if (seen.has(src)) continue;
          seen.add(src);
          let dataUrl = "";
          if (src.startsWith("data:image/")) {
            dataUrl = src;
          } else {
            try {
              const res = await fetch(src, { credentials: "include" });
              if (res.ok) {
                const blob = await res.blob();
                if (blob.type && blob.type.startsWith("image/") && blob.size > 512) {
                  dataUrl = await new Promise((resolve) => {
                    const fr = new FileReader();
                    fr.onload = () => resolve(String(fr.result || ""));
                    fr.onerror = () => resolve("");
                    fr.readAsDataURL(blob);
                  });
                }
              }
            } catch {}
            if (!dataUrl) {
              try {
                const c = document.createElement("canvas");
                c.width = img.naturalWidth || img.width;
                c.height = img.naturalHeight || img.height;
                const ctx = c.getContext("2d");
                if (ctx && c.width >= 128 && c.height >= 128) {
                  ctx.drawImage(img, 0, 0);
                  dataUrl = c.toDataURL("image/png");
                }
              } catch {}
            }
          }
          if (dataUrl && dataUrl.startsWith("data:image/")) {
            items.push({ dataUrl, alt: (img.alt || "Ảnh AI tạo bởi Gemini").trim().slice(0, 120) });
            if (items.length >= 4) break;
          }
        }
        return { pending, items };
      })()`;

      let found = [];
      const maxAttempts = expectImage ? 14 : 4;
      for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        const ev = await send("Runtime.evaluate", {
          expression: scanExpr,
          awaitPromise: true,
          returnByValue: true,
        }).catch(() => null);
        const val = ev?.result?.value || { pending: false, items: [] };
        if (Array.isArray(val.items) && val.items.length > 0) {
          found = val.items;
          break;
        }
        if (!val.pending && (!expectImage || attempt >= 3)) break;
        await sleep(650);
      }
      if (!found.length) return [];

      const outDir = path.join(this.profileDir, "generated_images");
      fs.mkdirSync(outDir, { recursive: true });
      const saved = [];
      const ts = Date.now();
      for (let i = 0; i < found.length; i += 1) {
        const m = String(found[i].dataUrl || "").match(/^data:image\/([a-z0-9+.-]+);base64,(.+)$/i);
        if (!m) continue;
        let ext = m[1].toLowerCase();
        if (ext === "jpeg") ext = "jpg";
        if (!["png", "jpg", "webp"].includes(ext)) ext = "png";
        const buf = Buffer.from(m[2], "base64");
        if (buf.length < 512) continue;
        const filePath = path.join(outDir, `gw_${ts}_${i}.${ext}`);
        fs.writeFileSync(filePath, buf);
        saved.push({
          filePath,
          dataUrl: found[i].dataUrl,
          alt: (found[i].alt || "Ảnh AI").replace(/[\[\]()]/g, ""),
        });
      }
      return saved;
    } catch {
      return [];
    }
  }

  async appendExtractedImages(send, replyText, opts = {}) {
    const images = await this.extractGeneratedImages(send, opts);
    return { text: replyText, images };
  }

  async sendAndWait(prompt, opts = {}) {
    const timeoutMs = typeof opts === "number" ? opts : (opts.timeoutMs || 180000);
    const onStatus = typeof opts === "object" && typeof opts.onStatus === "function" ? opts.onStatus : () => {};
    const onPartial = typeof opts === "object" && typeof opts.onPartial === "function" ? opts.onPartial : () => {};
    const expectImage = Boolean(typeof opts === "object" && opts.expectImage);
    const hasBusReply = typeof opts === "object" && typeof opts.hasBusReply === "function" ? opts.hasBusReply : () => false;
    const hasRecentToolActivity = typeof opts === "object" && typeof opts.hasRecentToolActivity === "function" ? opts.hasRecentToolActivity : () => false;

    const attachments = Array.isArray(opts?.attachments)
      ? opts.attachments.filter((p) => typeof p === "string" && p.trim() && fs.existsSync(p))
      : [];
    const text = String(prompt || "").trim();
    if (!text && !attachments.length) throw new Error("Tin nhắn trống.");

    const isAmbient = Boolean(typeof opts === "object" && opts.ambient);
    if (isAmbient) {
      if (this._ambientBusy && Date.now() - this._ambientBusySince < 130000) {
        return { ok: false, skipped: true, error: "ambient_busy" };
      }
      this._ambientBusy = true;
      this._ambientBusySince = Date.now();
    } else {
      if (this.busy && Date.now() - this._busySince > 255000) {
        this.busy = false;
      }
      if (this.busy) throw new Error("Gemini Web đang xử lý câu hỏi trước, vui lòng đợi.");
      // Đợi selectModel / syncDraft đang chạy dở kết thúc hoàn toàn trước khi gửi
      for (let w = 0; w < 25 && (this._modelSwitchBusy || this._draftSyncBusy); w += 1) {
        await sleep(140);
      }
      this.busy = true;
      this._busySince = Date.now();
      this._stopRequested = false;
    }

    let autoPoppedChrome = false;
    const wasVisibleBefore = this.visible;
    const silent = Boolean(typeof opts === "object" && opts.silent);
    const pageOverride = typeof opts === "object" && opts.pageOverride ? opts.pageOverride : null;
    try {
      let page = pageOverride || (await this.ensureGeminiPage({ fast: true }));
      let lastEvalErr = "";
      let cachedFastFailed = false;
      const inspectSafe = async () => {
        try {
          lastEvalErr = "";
          return await this.evalOnPage(page, GEMINI_INSPECT_EXPR);
        } catch (err) {
          lastEvalErr = err?.message || String(err);
          if (!pageOverride && page === this._mainPageObj) {
            this._mainPageObj = null;
            cachedFastFailed = true;
          }
          return null;
        }
      };

      // Fast Single-WebSocket Path: open ONE persistent socket for inspect + attach + insert + send + streaming poll!
      const runSingleSocketTurn = async () => {
        return await this.withSocket(page.webSocketDebuggerUrl, async (send) => {
          await send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
          await send("Page.setWebLifecycleState", { state: "active" }).catch(() => {});
          const inspectFast = async () => {
            const r = await send("Runtime.evaluate", {
              expression: GEMINI_INSPECT_EXPR,
              returnByValue: true,
              awaitPromise: true,
            });
            if (r.exceptionDetails) {
              lastEvalErr = r.exceptionDetails.text || "eval_err";
              return null;
            }
            return r.result ? r.result.value : null;
          };

          let before = await inspectFast().catch((err) => { lastEvalErr = err?.message || String(err); return null; });
          if (!before?.ready && !before?.isLogin) {
            for (let w = 0; w < 18; w += 1) {
              if (!isAmbient && this._stopRequested) return { ok: true, stopped: true, reply: "", url: page.url || "" };
              await sleep(360);
              before = await inspectFast().catch(() => null);
              if (before?.ready || before?.isLogin) break;
            }
          }
          if (before?.isLogin) {
            if (!silent) await this.setWindowVisible(true).catch(() => {});
            return {
              ok: false,
              needLogin: true,
              error: "Chưa đăng nhập Google trên Chrome. Tôi đã hiện cửa sổ Chrome — hãy đăng nhập 1 lần rồi bấm Hide Chrome.",
              url: before?.url || page.url || "",
            };
          }
          if (!before?.ready) {
            return {
              ok: false,
              error: lastEvalErr
                ? `Lỗi đọc trang Gemini Web (${lastEvalErr}). Hãy thử gửi lại.`
                : "Trang Gemini Web chưa sẵn sàng ô nhập chat. Hãy kiểm tra mạng hoặc đăng nhập lại trong Cài đặt.",
              url: before?.url || page.url || "",
            };
          }
          if (before?.generating) {
            return { __needStopBeforeSend: true };
          }

          const prevCount = before.responseCount || 0;
          const prevText = before.lastText || "";

          if (attachments.length) {
            onStatus(`Đang tải ${attachments.length} tệp đính kèm lên Gemini Web...`);
            await send("DOM.enable").catch(() => {});

            const isAllImages = attachments.every((fp) => /\.(png|jpe?g|webp|gif|bmp)$/i.test(fp));
            const selectors = isAllImages
              ? ['input[type="file"][accept*="image" i]', 'input[type="file"][multiple]', 'input[type="file"]']
              : ['input[type="file"][accept*=".pdf" i]', 'input[type="file"][multiple]', 'input[type="file"]'];

            let fileNodeId = 0;
            try {
              const evFile = await send("Runtime.evaluate", {
                expression: `(() => {
                  const sels = ${JSON.stringify(selectors)};
                  for (const s of sels) { const el = document.querySelector(s); if (el) return el; }
                  return null;
                })()`,
                returnByValue: false,
              }).catch(() => null);
              const objId = evFile?.result?.objectId;
              if (objId) {
                await send("DOM.getDocument", { depth: 0 }).catch(() => null);
                const reqNode = await send("DOM.requestNode", { objectId: objId }).catch(() => null);
                if (reqNode?.nodeId) fileNodeId = reqNode.nodeId;
              }
            } catch {}
            if (!fileNodeId) {
              const doc = await send("DOM.getDocument", { depth: -1, pierce: true }).catch(() => null);
              if (doc?.root?.nodeId) {
                for (const sel of selectors) {
                  const q = await send("DOM.querySelector", { nodeId: doc.root.nodeId, selector: sel }).catch(() => null);
                  if (q?.nodeId) { fileNodeId = q.nodeId; break; }
                }
              }
            }
            if (!fileNodeId) {
              throw new Error("Không tìm thấy input tải tệp trên Gemini Web.");
            }
            await send("DOM.setFileInputFiles", {
              nodeId: fileNodeId,
              files: attachments,
            });
          }

          const normCmp = (s) => String(s || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
          let alreadyMirrored = false;
          if (text && (before.inputLen || 0) > 0) {
            const checkBox = await send("Runtime.evaluate", {
              returnByValue: true,
              expression: `(() => {
                const sels = ['[contenteditable="true"][role="textbox"]', 'rich-textarea .ql-editor[contenteditable="true"]', 'div.ql-editor[contenteditable="true"]', 'rich-textarea [contenteditable="true"]'];
                const el = sels.map((s) => document.querySelector(s)).find((e) => e && e.getBoundingClientRect().width > 0);
                return el ? (el.innerText || "") : "";
              })()`,
            }).catch(() => null);
            const boxNorm = normCmp(checkBox?.result?.value || "");
            const wantNorm = normCmp(text);
            if (boxNorm && wantNorm && boxNorm === wantNorm) {
              alreadyMirrored = true;
            }
          }

          if (!alreadyMirrored) {
            const focused = await send("Runtime.evaluate", {
              expression: GEMINI_FOCUS_EXPR,
              returnByValue: true,
            });
            if (!focused?.result?.value) {
              throw new Error("Không tìm thấy ô nhập chat của Gemini Web.");
            }
            if ((before.inputLen || 0) > 0) {
              await send("Input.dispatchKeyEvent", { type: "keyDown", key: "a", code: "KeyA", windowsVirtualKeyCode: 65, nativeVirtualKeyCode: 65, modifiers: 2 });
              await send("Input.dispatchKeyEvent", { type: "keyUp", key: "a", code: "KeyA", windowsVirtualKeyCode: 65, nativeVirtualKeyCode: 65, modifiers: 2 });
              await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8, nativeVirtualKeyCode: 8 });
              await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8, nativeVirtualKeyCode: 8 });
            }
            if (text) {
              await send("Input.insertText", { text });
            }
          }

          // Wait for attachment upload + Send button enabled scoped strictly to the composer/uploader area (55ms cadence)
          if (attachments.length) {
            for (let w = 0; w < 70; w += 1) {
              const uploadState = await send("Runtime.evaluate", {
                expression: `(() => {
                  const scope = document.querySelector('input-container, .input-area-container, .input-area, fieldset, form') || document;
                  const spinners = scope.querySelectorAll('[role="progressbar"], mat-progress-spinner, .upload-progress, [aria-label*="Uploading" i], [aria-label*="Đang tải tệp" i]');
                  const busySpin = Array.from(spinners).some((el) => {
                    const r = el.getBoundingClientRect();
                    const s = getComputedStyle(el);
                    return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden";
                  });
                  const previews = document.querySelectorAll('uploader-file-preview, [data-test-id*="image-preview"], button[aria-label*="Xoá" i], button[aria-label*="Xóa" i], button[aria-label*="Remove" i]').length;
                  const sendBtns = document.querySelectorAll('button[data-test-id="send-button"], button[data-testid="send-button"], button.send-button, button[aria-label*="Gửi tin nhắn" i], button[aria-label*="Send message" i], button[aria-label*="Send" i], button[aria-label*="Gửi" i]');
                  const sendReady = Array.from(sendBtns).some((b) => {
                    const r = b.getBoundingClientRect();
                    return r.width > 0 && r.height > 0 && !b.disabled && b.getAttribute('aria-disabled') !== 'true';
                  });
                  return { busySpin, previews, sendReady };
                })()`,
                returnByValue: true,
              }).catch(() => null);
              const st = uploadState?.result?.value || {};
              if (!st.busySpin && st.sendReady && (Number(st.previews || 0) > 0 || w >= 6)) break;
              await sleep(55);
            }
          }

          this._lastMirroredText = "";
          await sleep(attachments.length ? 25 : 15);
          const clicked = await send("Runtime.evaluate", {
            expression: GEMINI_CLICK_SEND_EXPR,
            returnByValue: true,
          });
          if (!clicked?.result?.value) {
            await send("Input.dispatchKeyEvent", {
              type: "keyDown",
              key: "Enter",
              code: "Enter",
              windowsVirtualKeyCode: 13,
              nativeVirtualKeyCode: 13,
            });
            await send("Input.dispatchKeyEvent", {
              type: "keyUp",
              key: "Enter",
              code: "Enter",
              windowsVirtualKeyCode: 13,
              nativeVirtualKeyCode: 13,
            });
          }

          return { __sent: true, prevCount, prevText };
        }, 12000);
      };

      let sendMeta = null;
      try {
        sendMeta = await runSingleSocketTurn();
      } catch (wsErr) {
        if (!pageOverride && page === this._mainPageObj) {
          this._mainPageObj = null;
          page = await this.ensureGeminiPage({ fast: false });
          sendMeta = await runSingleSocketTurn();
        } else {
          throw wsErr;
        }
      }

      if (sendMeta?.__needStopBeforeSend) {
        await this.stop(page).catch(() => {});
        if (!isAmbient) this._stopRequested = false;
        await sleep(450);
        let afterStop = await inspectSafe();
        if (afterStop?.generating) {
          await this.withSocket(page.webSocketDebuggerUrl, async (send) => {
            await send("Page.navigate", { url: GEMINI_URL });
          }).catch(() => {});
          for (let w = 0; w < 18; w += 1) {
            await sleep(360);
            afterStop = await inspectSafe();
            if (afterStop?.ready && !afterStop?.generating) break;
          }
        }
        sendMeta = await runSingleSocketTurn();
      }

      if (!sendMeta?.__sent) {
        return sendMeta || { ok: false, error: "Gemini Web chưa sẵn sàng, vui lòng thử lại." };
      }

      const prevCount = sendMeta.prevCount || 0;
      const prevText = sendMeta.prevText || "";
      const sentAt = Date.now();
      let deadline = sentAt + timeoutMs;
      const maxHardDeadline = sentAt + timeoutMs + 75000;
      let stableTicks = 0;
      let busDoneTicks = 0;
      let latestReply = "";
      let sawActivity = false;
      let promptedPermission = false;
      let permissionTicks = 0;
      let emptyIdleTicks = 0;
      let errorTicks = 0;
      let retrySendCount = 0;
      let lastRetrySendAt = sentAt;

      // Giữ 1 kết nối WebSocket CDP duy nhất + Focus Emulation + WebLifecycle Active để Chrome ẩn KHÔNG BAO GIỜ throttle stream!
      while (Date.now() < deadline) {
        let loopReturn = null;
        try {
          loopReturn = await this.withSocket(page.webSocketDebuggerUrl, async (send) => {
            await send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
            await send("Page.setWebLifecycleState", { state: "active" }).catch(() => {});
            const inspectFast = async () => {
              const r = await send("Runtime.evaluate", {
                expression: GEMINI_INSPECT_EXPR,
                returnByValue: true,
                awaitPromise: true,
              });
              if (r.exceptionDetails) return null;
              return r.result ? r.result.value : null;
            };

            while (Date.now() < deadline) {
              if (!isAmbient && this._stopRequested) {
                return { ok: true, stopped: true, reply: latestReply || "", url: page.url || "" };
              }
              await sleep(65);
              if (!isAmbient && this._stopRequested) {
                return { ok: true, stopped: true, reply: latestReply || "", url: page.url || "" };
              }
              if (hasBusReply()) {
                busDoneTicks += 1;
                const curCheck = await inspectFast().catch(() => null);
                if ((busDoneTicks >= 2 && (!curCheck || !curCheck.generating)) || busDoneTicks >= 4) {
                  return { ok: true, reply: "", viaBus: true, url: curCheck?.url || page.url || "" };
                }
                continue;
              }

              const cur = await inspectFast().catch(() => null);
              if (!cur) continue;

              // If a heavy model (e.g. Neon + CAD Vision) is STILL actively generating near deadline, extend gracefully instead of throwing away a nearly finished answer!
              if (cur.generating && deadline - Date.now() < 8000 && deadline < maxHardDeadline) {
                deadline = Math.min(maxHardDeadline, deadline + 20000);
              }

              if (cur.permissionPrompt) {
                permissionTicks += 1;
                emptyIdleTicks = 0;
                // Chỉ bật Chrome khi thật sự có nút "Luôn cho phép / Allow" tồn tại liên tục >2s (tránh nháy Chrome vô cớ)
                if (!promptedPermission && permissionTicks >= 12) {
                  promptedPermission = true;
                  if (!wasVisibleBefore) {
                    autoPoppedChrome = true;
                    await this.setWindowVisible(true).catch(() => {});
                  }
                  const toolLabel = cur.permissionTool ? ` (${cur.permissionTool})` : "";
                  onStatus(`Gemini Web đang hỏi quyền MCP${toolLabel} — bấm 'Luôn cho phép' trên Chrome (sẽ tự ẩn lại ngay sau khi bấm)`);
                }
                stableTicks = 0;
                continue;
              } else if (permissionTicks > 0) {
                permissionTicks = 0;
                promptedPermission = false;
                if (autoPoppedChrome) {
                  autoPoppedChrome = false;
                  await this.setWindowVisible(false).catch(() => {});
                }
              }

              const toolActive = hasRecentToolActivity();
              const changed = (cur.responseCount || 0) > prevCount || (cur.lastText && cur.lastText !== prevText);
              if (cur.generating || changed || toolActive) sawActivity = true;

              if (cur.errorText && !cur.generating && !toolActive) {
                errorTicks += 1;
                if (errorTicks >= 3) {
                  return {
                    ok: false,
                    rateLimited: Boolean(cur.rateLimited),
                    error: `Gemini Web báo lỗi: ${cur.errorText}`,
                    url: cur.url || page.url || "",
                  };
                }
              } else {
                errorTicks = 0;
              }

              // Early-stall recovery: retry Send after 1.8s if text is still sitting in composer (up to 3x) instead of hanging 12s!
              const elapsedSinceSend = Date.now() - sentAt;
              if (!sawActivity && !promptedPermission && retrySendCount < 3 && Date.now() - lastRetrySendAt > 1800 && (cur.inputLen || 0) >= 2) {
                retrySendCount += 1;
                lastRetrySendAt = Date.now();
                await send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
                const c2 = await send("Runtime.evaluate", { expression: GEMINI_CLICK_SEND_EXPR, returnByValue: true }).catch(() => null);
                if (!c2?.result?.value) {
                  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }).catch(() => {});
                  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }).catch(() => {});
                }
                continue;
              }
              // Fail-fast thay vì treo 5 phút nếu web không bắt đầu phản hồi
              if (!sawActivity && !promptedPermission && elapsedSinceSend > 28000) {
                return {
                  ok: false,
                  error: `Gemini Web không bắt đầu phản hồi sau 28s. Hãy kiểm tra mạng hoặc thử gửi lại nhé.`,
                  url: cur.url || page.url || "",
                };
              }

              const isTransientStatus = (t) => {
                const s = String(t || "").trim();
                if (!s) return true;
                return (
                  /^(đang tạo hình ảnh|đang vẽ|creating.*image|generating.*image|đang tư duy|thinking|đang xử lý)/i.test(s) ||
                  (/nano banana|imagen/i.test(s) && s.length < 120)
                );
              };

              const usableText = cur.lastText && !isTransientStatus(cur.lastText) ? cur.lastText : "";
              const neededStable = toolActive ? 3 : 1;
              const finalizeReply = async () => {
                if (expectImage || cur.hasGenImage) {
                  const extracted = await this.appendExtractedImages(send, latestReply, { expectImage });
                  return { ok: true, reply: extracted.text, images: extracted.images, url: cur.url };
                }
                return { ok: true, reply: latestReply, images: [], url: cur.url };
              };
              if (changed) {
                emptyIdleTicks = 0;
                if (expectImage && !usableText) {
                  // Wait for real generated image without streaming intermediate "Đang tạo hình ảnh bằng Nano Banana 3" banner!
                  if (!cur.generating) {
                    const imgs = await this.extractGeneratedImages(send, { expectImage: false });
                    if (imgs.length) {
                      return { ok: true, reply: "", images: imgs, url: cur.url };
                    }
                  }
                  stableTicks = 0;
                } else if (usableText && usableText === latestReply && !cur.generating) {
                  stableTicks += 1;
                  if (stableTicks >= neededStable) {
                    return await finalizeReply();
                  }
                } else if (usableText && usableText !== latestReply) {
                  latestReply = usableText;
                  try { onPartial(latestReply); } catch {}
                  stableTicks = 0;
                } else {
                  stableTicks = 0;
                }
              } else if (sawActivity && !cur.generating && latestReply) {
                emptyIdleTicks = 0;
                stableTicks += 1;
                if (stableTicks >= neededStable) {
                  return await finalizeReply();
                }
              } else if (sawActivity && !cur.generating && !latestReply && !toolActive && !cur.permissionPrompt) {
                if (expectImage && emptyIdleTicks >= 16 && emptyIdleTicks % 12 === 0) {
                  const imgs = await this.extractGeneratedImages(send, { expectImage: false });
                  if (imgs.length) {
                    return { ok: true, reply: "", images: imgs, url: cur.url };
                  }
                }
                emptyIdleTicks += 1;
                if (emptyIdleTicks >= 200) {
                  return {
                    ok: false,
                    error: "Gemini Web phản hồi chậm hoặc đang bận. Bạn thử bấm gửi lại nhé.",
                    url: cur.url || page.url || "",
                  };
                }
              } else {
                emptyIdleTicks = 0;
              }
            }
            return null;
          }, 10000);
        } catch {
          // Nếu WS bị ngắt giữa chừng (ví dụ trang chuyển route), đợi ngắn rồi kết nối lại
          await sleep(500);
        }
        if (loopReturn) return loopReturn;
      }

      // Last-chance DOM check right at deadline so an answer that just landed is NEVER discarded!
      const finalSnap = await inspectSafe();
      if (finalSnap && finalSnap.lastText && finalSnap.lastText !== prevText && !/^(đang tư duy|thinking|đang xử lý)/i.test(finalSnap.lastText.trim())) {
        return { ok: true, reply: finalSnap.lastText, url: finalSnap.url || page.url || "" };
      }
      if (hasBusReply()) {
        return { ok: true, reply: "", viaBus: true, url: page.url || "" };
      }
      if (latestReply) {
        return { ok: true, reply: latestReply, partial: true, url: page.url || "" };
      }
      return {
        ok: false,
        error: promptedPermission
          ? "Đang chờ bạn bấm 'Luôn cho phép' trên Chrome Gemini Web."
          : "Gemini Web xử lý quá lâu (model Neon + ảnh + hội thoại dài). Thử bấm '+ Đoạn chat mới' hoặc chọn model nhanh hơn trong menu góc trái nhé!",
      };
    } finally {
      if (autoPoppedChrome) {
        await this.setWindowVisible(false).catch(() => {});
      }
      if (isAmbient) {
        this._ambientBusy = false;
      } else {
        this.busy = false;
      }
    }
  }
}
