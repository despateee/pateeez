/* PATEEEZ Squad — Multi-Provider Chrome CDP Bridge (Claude Web + ChatGPT Web on Shared Chrome Port, Independent Mutexes)
 * Reuses the exact hidden Chrome instance managed by GeminiBrowser (127.0.0.1:9338) -> ZERO extra Chrome instances!
 * Never bypasses login/CAPTCHA: if login or human verification appears, returns needLogin:true for user sign-in.
 */
import fs from "node:fs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PROVIDERS = {
  claude_web: {
    label: "Claude Web",
    url: "https://claude.ai/new",
    hostRe: /claude\.ai/i,
    loginUrlRe: /claude\.ai\/(?:login|signup|oauth)|accounts\.google\.com|challenges\.cloudflare\.com/i,
  },
  chatgpt_web: {
    label: "ChatGPT Web",
    url: "https://chatgpt.com/",
    hostRe: /chatgpt\.com|chat\.openai\.com/i,
    loginUrlRe: /auth\.openai\.com|auth0\.openai\.com|accounts\.google\.com|challenges\.cloudflare\.com/i,
  },
};

function buildInspectExpr(provider) {
  if (provider === "claude_web") {
    return `(() => {
      const url = location.href || "";
      const bodyText = (document.body?.innerText || "").slice(0, 2200);
      const isVis = (el) => {
        if (!el || !el.getBoundingClientRect) return false;
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden";
      };
      const hasCf = /verify you are human|just a moment|checking your browser|cloudflare/i.test(document.title + " " + bodyText);
      const box = [
        '[data-testid="chat-input"]',
        'div.ProseMirror[contenteditable="true"]',
        'fieldset [contenteditable="true"]',
        '[contenteditable="true"][role="textbox"]'
      ].map((s) => document.querySelector(s)).find(isVis) || null;
      const isLogin = hasCf || /\\/(?:login|signup)\\b/i.test(url) || (!box && /continue with google|sign in|log in|đăng nhập/i.test(bodyText));
      const stopBtn = [
        'button[aria-label*="Stop" i]',
        'button[aria-label*="Dừng" i]',
        'button[data-testid="stop-button"]'
      ].map((s) => document.querySelector(s)).find(isVis) || null;
      const resps = Array.from(document.querySelectorAll('[data-testid="assistant-message"], .font-claude-message, .font-claude-response, [data-is-streaming]'))
        .filter((el) => isVis(el));
      const streaming = Boolean(stopBtn) || Boolean(document.querySelector('[data-is-streaming="true"]'));
      const lastEl = resps.length ? resps[resps.length - 1] : null;
      const lastText = lastEl ? (lastEl.innerText || "").trim() : "";
      const modelBtn = document.querySelector('button[data-testid="model-selector-dropdown"]') ||
        Array.from(document.querySelectorAll('button')).find((b) => isVis(b) && /\\b(sonnet|opus|haiku|claude\\s*\\d)/i.test(b.innerText || ""));
      const detectedModel = modelBtn ? (modelBtn.innerText || "").replace(/\\s+/g, " ").trim().slice(0, 42) : "";
      const limitBanner = Array.from(document.querySelectorAll('[role="alert"], [role="status"], main div, form div'))
        .map((el) => (isVis(el) ? (el.innerText || "").trim() : ""))
        .find((t) => t.length >= 12 && t.length <= 260 && /reached your .*limit|message limit|usage limit|rate limit|too many requests|limit resets|hết lượt|đạt giới hạn/i.test(t)) || "";
      return {
        url,
        ready: Boolean(box) && !isLogin,
        isLogin,
        hasCf,
        generating: streaming,
        responseCount: resps.length,
        lastText,
        detectedModel,
        limitBanner,
      };
    })()`;
  }

  return `(() => {
    const url = location.href || "";
    const bodyText = (document.body?.innerText || "").slice(0, 2200);
    const isVis = (el) => {
      if (!el || !el.getBoundingClientRect) return false;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden";
    };
    const hasCf = /verify you are human|just a moment|checking your browser|cloudflare/i.test(document.title + " " + bodyText);
    const box = [
      'div.ProseMirror[contenteditable="true"]',
      '#prompt-textarea',
      'textarea[data-id="root"]',
      '[contenteditable="true"][role="textbox"]'
    ].map((s) => document.querySelector(s)).find(isVis) || null;
    const isLogin = hasCf || /auth\\.openai\\.com/i.test(url) || (!box && /log in|sign up|đăng nhập/i.test(bodyText));
    const stopBtn = [
      'button[data-testid="stop-button"]',
      'button[aria-label*="Stop generating" i]',
      'button[aria-label*="Stop streaming" i]',
      'button[aria-label="Stop" i]',
      'button[aria-label*="Dừng tạo" i]',
      'button[aria-label="Dừng" i]'
    ].map((s) => document.querySelector(s)).find(isVis) || null;
    // ChatGPT 2026 DOM uses [data-markdown-text-style="assistant-message"] / [data-dil-response]; keep legacy fallback
    let resps = Array.from(document.querySelectorAll('[data-markdown-text-style="assistant-message"]')).filter(isVis);
    if (!resps.length) {
      resps = Array.from(document.querySelectorAll('[data-dil-response]')).filter(isVis);
    }
    if (!resps.length) {
      resps = Array.from(document.querySelectorAll('[data-message-author-role="assistant"]')).filter(isVis);
    }
    const lastEl = resps.length ? resps[resps.length - 1] : null;
    const lastText = lastEl ? (lastEl.innerText || "").trim() : "";
    const modelBtn = document.querySelector('button[data-testid="model-switcher-dropdown-button"]') ||
      Array.from(document.querySelectorAll('header button, nav button, main button')).find((b) => isVis(b) && /\\b(chatgpt|gpt-\\d|o[134]-?)/i.test(b.innerText || ""));
    const detectedModel = modelBtn ? (modelBtn.innerText || "").replace(/\\s+/g, " ").trim().slice(0, 42) : "";
    const hasRetry = Boolean(Array.from(document.querySelectorAll('main button')).find((b) => isVis(b) && /^(retry|regenerate|try again|thử lại|tạo lại)$/i.test((b.innerText || "").trim())));
    const limitBanner = Array.from(document.querySelectorAll('[role="alert"], [role="status"], main div, form div'))
      .map((el) => (isVis(el) ? (el.innerText || "").trim() : ""))
      .find((t) => t.length >= 12 && t.length <= 260 && /reached your .*limit|usage cap|rate limit|too many requests|limit resets|try again after|hết lượt|đạt giới hạn|quá nhiều yêu cầu/i.test(t)) || "";
    return {
      url,
      ready: Boolean(box) && !isLogin,
      isLogin,
      hasCf,
      generating: Boolean(stopBtn),
      responseCount: resps.length,
      lastText,
      detectedModel,
      hasRetry,
      limitBanner,
    };
  })()`;
}

function buildFocusExpr(provider) {
  const sels = provider === "claude_web"
    ? ['[data-testid="chat-input"]', 'div.ProseMirror[contenteditable="true"]', 'fieldset [contenteditable="true"]', '[contenteditable="true"][role="textbox"]']
    : ['div.ProseMirror[contenteditable="true"]', '#prompt-textarea', 'textarea[data-id="root"]', '[contenteditable="true"][role="textbox"]'];
  return `(() => {
    const sels = ${JSON.stringify(sels)};
    for (const s of sels) {
      const el = document.querySelector(s);
      if (el && el.getBoundingClientRect().width > 0) {
        el.focus();
        return true;
      }
    }
    return false;
  })()`;
}

function buildClickSendExpr(provider) {
  const sels = provider === "claude_web"
    ? ['button[data-testid="chat-input-send"]', 'button[aria-label*="Send Message" i]', 'button[aria-label*="Send message" i]', 'button[aria-label*="Gửi" i]']
    : ['button[data-testid="send-button"]', 'button[aria-label*="Send prompt" i]', 'button[aria-label*="Send message" i]', 'button[aria-label="Send" i]', 'button[aria-label*="Gửi" i]', 'button[type="submit"]'];
  return `(() => {
    const isVis = (el) => {
      if (!el || !el.getBoundingClientRect) return false;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden";
    };
    const isEn = (el) => el && !el.disabled && el.getAttribute("aria-disabled") !== "true";
    const sels = ${JSON.stringify(sels)};
    for (const s of sels) {
      const list = Array.from(document.querySelectorAll(s));
      const b = list.find((el) => isVis(el) && isEn(el) && !/voice|dictate|attach/i.test(el.getAttribute("aria-label") || ""));
      if (b) { b.click(); return true; }
    }
    return false;
  })()`;
}

export class WebSquadBridge {
  constructor(geminiBrowser) {
    this.gb = geminiBrowser;
    this._pageIds = { claude_web: null, chatgpt_web: null };
    this._busy = { claude_web: false, chatgpt_web: false };
    this._busySince = { claude_web: 0, chatgpt_web: 0 };
    this._modelsCache = { claude_web: null, chatgpt_web: null };
    this._modelsCacheAt = { claude_web: 0, chatgpt_web: 0 };
  }

  isSupported(provider) {
    return Boolean(PROVIDERS[provider]);
  }

  async ensureProviderPage(provider, { openIfMissing = true, background = true } = {}) {
    const spec = PROVIDERS[provider];
    if (!spec || !this.gb) return null;
    if (!(await this.gb.cdpAlive())) {
      if (!openIfMissing) return null;
      await this.gb.launch({ visible: false });
    }
    let pages = await this.gb.listPages().catch(() => []);
    let page = this._pageIds[provider] ? pages.find((p) => p.id === this._pageIds[provider]) : null;
    if (!page) {
      page = pages.find((p) => spec.hostRe.test(p.url || ""));
    }
    if (!page && openIfMissing) {
      const created = await this.gb.browserCall("Target.createTarget", { url: spec.url, background }).catch(() => null);
      this._pageIds[provider] = created?.targetId || null;
      await sleep(1600);
      pages = await this.gb.listPages().catch(() => []);
      page = pages.find((p) => p.id === this._pageIds[provider]) || pages.find((p) => spec.hostRe.test(p.url || "")) || null;
    }
    if (page?.id) this._pageIds[provider] = page.id;
    return page;
  }

  async closeUnusedTabs(activeBrainSet) {
    if (!this.gb || !(await this.gb.cdpAlive())) return;
    const pages = await this.gb.listPages().catch(() => []);
    for (const [prov, spec] of Object.entries(PROVIDERS)) {
      if (activeBrainSet.has(prov)) continue;
      const matches = pages.filter((p) => spec.hostRe.test(p.url || ""));
      for (const m of matches) {
        if (pages.length > 1 && m.id) {
          await this.gb.browserCall("Target.closeTarget", { targetId: m.id }).catch(() => {});
        }
      }
      this._pageIds[prov] = null;
    }
  }

  async openLogin(provider, bounds = null) {
    const spec = PROVIDERS[provider];
    if (!spec || !this.gb) return { ok: false, error: "Unsupported provider." };
    if (!(await this.gb.cdpAlive())) {
      await this.gb.launch({ visible: true, bounds });
    }
    const page = await this.ensureProviderPage(provider, { openIfMissing: true, background: false });
    if (page?.id) {
      await this.gb.browserCall("Target.activateTarget", { targetId: page.id }).catch(() => {});
    }
    await this.gb.setWindowVisible(true, bounds).catch(() => {});
    return { ok: true, provider, url: page?.url || spec.url };
  }

  async status(provider) {
    const spec = PROVIDERS[provider];
    if (!spec || !this.gb) return { running: false, ready: false, isLogin: false };
    if (!(await this.gb.cdpAlive())) return { running: false, ready: false, isLogin: false };
    const page = await this.ensureProviderPage(provider, { openIfMissing: false });
    if (!page) return { running: true, ready: false, isLogin: false, notOpened: true };
    const info = await this.gb.evalOnPage(page, buildInspectExpr(provider)).catch(() => null);
    return {
      running: true,
      ready: Boolean(info?.ready),
      isLogin: Boolean(info?.isLogin),
      hasCf: Boolean(info?.hasCf),
      generating: Boolean(info?.generating),
      detectedModel: info?.detectedModel || "",
      busy: Boolean(this._busy[provider]),
    };
  }

  async listModels(provider, { force = false } = {}) {
    const spec = PROVIDERS[provider];
    if (!spec || !this.gb) return { ok: false, mode: provider, models: [], currentModel: "", hasEffort: false };
    const now = Date.now();
    if (!force && this._modelsCache[provider] && now - this._modelsCacheAt[provider] < 300000) {
      return this._modelsCache[provider];
    }
    if (this._busy[provider]) {
      return this._modelsCache[provider] || { ok: false, mode: provider, models: [], currentModel: "", hasEffort: false };
    }
    const page = await this.ensureProviderPage(provider, { openIfMissing: true, background: true });
    if (!page) return { ok: false, mode: provider, models: [], currentModel: "", hasEffort: false };

    const inspect = await this.gb.evalOnPage(page, buildInspectExpr(provider)).catch(() => null);
    if (!inspect?.ready || inspect?.isLogin) {
      return { ok: false, needLogin: true, mode: provider, models: [], currentModel: "", hasEffort: false };
    }

    const triggerExpr = provider === "claude_web"
      ? `(() => {
          const b = document.querySelector('button[data-testid="model-selector-dropdown"]') ||
            Array.from(document.querySelectorAll('button')).find((el) => {
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0 && /\\b(sonnet|opus|haiku|claude\\s*\\d)/i.test(el.innerText || "");
            });
          if (!b) return null;
          const r = b.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2, label: (b.innerText || "").replace(/\\s+/g, " ").trim() };
        })()`
      : `(() => {
          const b = document.querySelector('button[data-testid="model-switcher-dropdown-button"]') ||
            Array.from(document.querySelectorAll('header button, nav button')).find((el) => {
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0 && /\\b(chatgpt|gpt-\\d|o[134])/i.test(el.innerText || "");
            });
          if (!b) return null;
          const r = b.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2, label: (b.innerText || "").replace(/\\s+/g, " ").trim() };
        })()`;

    try {
      const data = await this.gb.withSocket(page.webSocketDebuggerUrl, async (send) => {
        await send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
        const evl = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }))?.result?.value;
        const clickAt = async (x, y) => {
          await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
          await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
          await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
        };
        const pressEsc = async () => {
          await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
          await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        };

        const btn = await evl(triggerExpr);
        if (!btn) {
          const fallback = inspect.detectedModel || spec.label;
          return { ok: true, mode: provider, models: [{ name: fallback, label: fallback, desc: spec.label, selected: true }], currentModel: fallback, hasEffort: false };
        }
        await clickAt(btn.x, btn.y);
        await sleep(380);
        const items = await evl(`(() => {
          const nodes = Array.from(document.querySelectorAll('[role="menu"] [role="menuitem"], [role="menu"] [role="menuitemradio"], [role="listbox"] [role="option"], [data-radix-popper-content-wrapper] button, [data-radix-popper-content-wrapper] [role="menuitem"]'));
          const seen = new Set();
          const out = [];
          for (const el of nodes) {
            const r = el.getBoundingClientRect();
            if (r.width < 60 || r.height < 18) continue;
            const txt = (el.innerText || "").replace(/[\uE000-\uF8FF]/g, "").trim();
            if (!txt || /upgrade|nâng cấp|subscribe|more models|settings|log out|included in .*plan|unlock|^(?:effort|extended thinking|thinking|cấp độ)$/i.test(txt)) continue;
            if (el.disabled || el.getAttribute("aria-disabled") === "true") continue;
            const lines = txt.split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);
            if (!lines.length || /^(?:effort|extended thinking)$/i.test(lines[0])) continue;
            const label = lines[0].slice(0, 44);
            const desc = lines.slice(1).join(" · ").slice(0, 64);
            const key = label.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            const selected = el.getAttribute("aria-checked") === "true" || el.getAttribute("aria-selected") === "true" || Boolean(el.querySelector('svg[data-icon="check"]'));
            out.push({ name: label, label, desc, selected });
          }
          return out;
        })()`);
        await pressEsc();
        await sleep(100);
        const models = Array.isArray(items) && items.length
          ? items
          : [{ name: btn.label || spec.label, label: btn.label || spec.label, desc: spec.label, selected: true }];
        const cur = models.find((m) => m.selected)?.label || btn.label || models[0].label;
        return { ok: true, mode: provider, models, currentModel: cur, hasEffort: false };
      }, 12000);

      if (data?.ok) {
        this._modelsCache[provider] = data;
        this._modelsCacheAt[provider] = Date.now();
      }
      return data;
    } catch (err) {
      return { ok: false, mode: provider, error: err?.message || String(err), models: [], currentModel: "", hasEffort: false };
    }
  }

  async selectModel(provider, modelName) {
    const spec = PROVIDERS[provider];
    const want = String(modelName || "").trim();
    if (!spec || !this.gb || !want) return { ok: false, error: "Invalid model." };
    const page = await this.ensureProviderPage(provider, { openIfMissing: true, background: true });
    if (!page) return { ok: false, error: `${spec.label} tab unavailable.` };

    const triggerExpr = provider === "claude_web"
      ? `(() => {
          const b = document.querySelector('button[data-testid="model-selector-dropdown"]') ||
            Array.from(document.querySelectorAll('button')).find((el) => el.getBoundingClientRect().width > 0 && /\\b(sonnet|opus|haiku|claude\\s*\\d)/i.test(el.innerText || ""));
          if (!b) return null;
          const r = b.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        })()`
      : `(() => {
          const b = document.querySelector('button[data-testid="model-switcher-dropdown-button"]') ||
            Array.from(document.querySelectorAll('header button, nav button')).find((el) => el.getBoundingClientRect().width > 0 && /\\b(chatgpt|gpt-\\d|o[134])/i.test(el.innerText || ""));
          if (!b) return null;
          const r = b.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        })()`;

    try {
      const res = await this.gb.withSocket(page.webSocketDebuggerUrl, async (send) => {
        await send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
        const evl = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }))?.result?.value;
        const clickAt = async (x, y) => {
          await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
          await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
          await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
        };
        const btn = await evl(triggerExpr);
        if (!btn) return { ok: false, error: `Model menu not found on ${spec.label}.` };
        await clickAt(btn.x, btn.y);
        await sleep(350);
        const wantJson = JSON.stringify(want.toLowerCase());
        const pt = await evl(`(() => {
          const w = ${wantJson};
          const nodes = Array.from(document.querySelectorAll('[role="menu"] [role="menuitem"], [role="menu"] [role="menuitemradio"], [role="listbox"] [role="option"], [data-radix-popper-content-wrapper] button, [data-radix-popper-content-wrapper] [role="menuitem"]'));
          const hit = nodes.find((el) => el.getBoundingClientRect().width > 50 && (el.innerText || "").toLowerCase().includes(w));
          if (!hit) return null;
          const r = hit.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        })()`);
        if (!pt) {
          await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
          await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
          return { ok: false, error: `Model "${want}" not unlocked on ${spec.label}.` };
        }
        await clickAt(pt.x, pt.y);
        await sleep(250);
        return { ok: true, mode: provider, currentModel: want };
      }, 12000);
      if (res?.ok && this._modelsCache[provider]) {
        this._modelsCache[provider].currentModel = want;
        this._modelsCache[provider].models = (this._modelsCache[provider].models || []).map((m) => ({
          ...m,
          selected: m.label.toLowerCase() === want.toLowerCase(),
        }));
      }
      return res;
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    }
  }

  async sendAndWait(provider, prompt, { attachments = [], modelName = "", timeoutMs = 90000, onPartial = null } = {}) {
    const spec = PROVIDERS[provider];
    if (!spec || !this.gb) return { ok: false, error: "Unsupported web provider." };
    const text = String(prompt || "").trim();
    const files = Array.isArray(attachments) ? attachments.filter((p) => typeof p === "string" && fs.existsSync(p)) : [];
    if (!text && !files.length) return { ok: false, error: "Empty message." };

    if (this._busy[provider] && Date.now() - this._busySince[provider] < 120000) {
      return { ok: false, error: `${spec.label} đang trả lời câu trước, đợi chút nhé.` };
    }
    this._busy[provider] = true;
    this._busySince[provider] = Date.now();
    try {
      const page = await this.ensureProviderPage(provider, { openIfMissing: true, background: true });
      if (!page) return { ok: false, error: `Không mở được tab ${spec.label}.` };

      const inspectExpr = buildInspectExpr(provider);
      let before = await this.gb.evalOnPage(page, inspectExpr).catch(() => null);
      if (!before?.ready && !before?.isLogin) {
        for (let i = 0; i < 14; i += 1) {
          await sleep(400);
          before = await this.gb.evalOnPage(page, inspectExpr).catch(() => null);
          if (before?.ready || before?.isLogin) break;
        }
      }
      if (before?.isLogin) {
        return {
          ok: false,
          needLogin: true,
          provider,
          error: before.hasCf
            ? `${spec.label} đang cần xác minh người dùng (Cloudflare) hoặc đăng nhập. Hãy bấm "Đăng nhập ${spec.label}" trong Cài đặt → Đội ngũ nhé!`
            : `Bạn chưa đăng nhập ${spec.label}. Hãy bấm "Đăng nhập ${spec.label}" trong Cài đặt → Đội ngũ (chỉ đăng nhập 1 lần)!`,
        };
      }
      if (!before?.ready) {
        if (before?.limitBanner) {
          return { ok: false, rateLimited: true, provider, error: `${spec.label} đã chạm giới hạn lượt: ${before.limitBanner.slice(0, 160)}` };
        }
        return { ok: false, error: `Trang ${spec.label} chưa sẵn sàng ô nhập chat. Hãy thử gửi lại.` };
      }

      if (modelName && String(modelName).trim()) {
        const curModel = String(before.detectedModel || "").toLowerCase();
        if (!curModel.includes(String(modelName).trim().toLowerCase())) {
          await this.selectModel(provider, String(modelName).trim()).catch(() => {});
        }
      }

      const prevCount = before.responseCount || 0;
      const prevText = before.lastText || "";

      await this.gb.withSocket(page.webSocketDebuggerUrl, async (send) => {
        await send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
        if (files.length) {
          await send("DOM.enable").catch(() => {});
          const doc = await send("DOM.getDocument", { depth: -1, pierce: true }).catch(() => null);
          if (doc?.root?.nodeId) {
            const q = await send("DOM.querySelector", { nodeId: doc.root.nodeId, selector: 'input[type="file"]' }).catch(() => null);
            if (q?.nodeId) {
              await send("DOM.setFileInputFiles", { nodeId: q.nodeId, files }).catch(() => {});
              await sleep(650);
            }
          }
        }
        const okFocus = (await send("Runtime.evaluate", { expression: buildFocusExpr(provider), returnByValue: true }))?.result?.value;
        if (!okFocus) throw new Error(`Không tìm thấy ô nhập của ${spec.label}.`);
        await send("Input.dispatchKeyEvent", { type: "keyDown", key: "a", code: "KeyA", windowsVirtualKeyCode: 65, nativeVirtualKeyCode: 65, modifiers: 2 });
        await send("Input.dispatchKeyEvent", { type: "keyUp", key: "a", code: "KeyA", windowsVirtualKeyCode: 65, nativeVirtualKeyCode: 65, modifiers: 2 });
        await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8, nativeVirtualKeyCode: 8 });
        await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8, nativeVirtualKeyCode: 8 });
        await sleep(45);
        if (text) {
          await send("Input.insertText", { text });
          // Ensure ProseMirror / React composer detects inserted text before enabling Send button
          await send("Runtime.evaluate", {
            expression: `(() => { const el = document.activeElement; if (el) el.dispatchEvent(new Event('input', { bubbles: true })); })()`,
            returnByValue: true,
          }).catch(() => {});
        }
        await sleep(280);
        const clicked = (await send("Runtime.evaluate", { expression: buildClickSendExpr(provider), returnByValue: true }))?.result?.value;
        if (!clicked) {
          await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
          await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
        }
      }, 15000);

      const sentAt = Date.now();
      const deadline = sentAt + timeoutMs;
      let latest = "";
      let stable = 0;
      let sawAct = false;
      let idleAfterActTicks = 0;

      while (Date.now() < deadline) {
        let doneRes = null;
        try {
          doneRes = await this.gb.withSocket(page.webSocketDebuggerUrl, async (send) => {
            await send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
            while (Date.now() < deadline) {
              await sleep(300);
              const r = await send("Runtime.evaluate", { expression: inspectExpr, returnByValue: true, awaitPromise: true }).catch(() => null);
              const cur = r?.result?.value;
              if (!cur) continue;
              if (cur.isLogin) {
                return { ok: false, needLogin: true, provider, error: `${spec.label} yêu cầu đăng nhập / xác minh lại.` };
              }
              if (cur.limitBanner && !cur.generating && cur.limitBanner !== (before.limitBanner || "")) {
                return { ok: false, rateLimited: true, provider, error: `${spec.label} đang hết lượt: ${cur.limitBanner.slice(0, 160)}` };
              }
              const isNewTurn = (cur.responseCount || 0) > prevCount;
              const textChanged = Boolean(cur.lastText && cur.lastText !== prevText);
              const hasNewReply = Boolean(cur.lastText && (isNewTurn || textChanged));
              if (cur.generating || isNewTurn || textChanged) sawAct = true;
              if (!sawAct && Date.now() - sentAt > 24000) {
                return { ok: false, error: `${spec.label} chưa phản hồi sau 24s. Hãy kiểm tra kết nối hoặc tab ${spec.label}.` };
              }
              if (hasNewReply) {
                idleAfterActTicks = 0;
                if (cur.lastText !== latest) {
                  latest = cur.lastText;
                  stable = 0;
                  if (typeof onPartial === "function") {
                    try { onPartial(latest); } catch {}
                  }
                } else if (!cur.generating) {
                  stable += 1;
                  if (stable >= 3) return { ok: true, reply: latest, url: cur.url };
                }
              } else if (sawAct && !cur.generating) {
                idleAfterActTicks += 1;
                // Fail fast instead of hanging 90s if provider stopped with an empty response/rate-limit
                if (idleAfterActTicks >= 24 && Date.now() - sentAt > 12000) {
                  if (cur.limitBanner) {
                    return { ok: false, rateLimited: true, provider, error: `${spec.label} đã chạm giới hạn lượt: ${cur.limitBanner.slice(0, 160)}` };
                  }
                  return {
                    ok: false,
                    error: cur.hasRetry
                      ? `${spec.label} báo lỗi tạm thời (có nút Thử lại trên web). Hãy thử gửi lại nhé!`
                      : `${spec.label} đã dừng nhưng chưa xuất chữ trả lời. Hãy thử gửi lại nhé!`,
                  };
                }
              }
            }
            return null;
          }, 15000);
        } catch {
          await sleep(450);
        }
        if (doneRes) return doneRes;
      }
      if (latest) return { ok: true, reply: latest, partial: true };
      return { ok: false, error: `${spec.label} phản hồi quá thời gian.` };
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    } finally {
      this._busy[provider] = false;
    }
  }
}
