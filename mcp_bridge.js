/* PATEEEZ — Antigravity MCP Hub & `agy` CLI Bridge
 * Zero-dependency JSON-RPC 2.0 stdio MCP client (auto-discovers Antigravity mcp_config.json)
 * + Lazy-spawn with auto-idle sleep + Hard-coded Z:\ drive safety guard + Antigravity CLI bridge.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, execFile } = require('child_process');

const IDLE_TIMEOUT_MS = 5 * 60 * 1000; // Auto-sleep idle MCP servers after 5 minutes (0% RAM waste)
const DEFAULT_CALL_TIMEOUT_MS = 35000;

// Hard-coded Z:\ Drive Protection Law + dangerous command guard
const DESTRUCTIVE_TOOL_RE = /(delete|remove|unlink|rmdir|erase|format|wipe|destroy|kill_app|purge|drop_table|truncate|rm\b)/i;
const Z_DRIVE_RE = /(?:^|[^a-z0-9_])z:[\\/]/i;
const DANGEROUS_CMD_RE = /(remove-item|del\s+\/|rm\s+-rf|rmdir\s+\/|format\s+[a-z]:|shutdown\s+\/|stop-computer|clear-disk)/i;

function checkSafetyGuard(serverName, toolName, args) {
  const serialized = `${toolName || ''} ${JSON.stringify(args || {})}`;
  // 1. Absolute Z:\ Drive Protection (NEVER delete, move off, or overwrite existing files on Z:\)
  if (Z_DRIVE_RE.test(serialized)) {
    const isMutating =
      DESTRUCTIVE_TOOL_RE.test(serialized) ||
      /(move|rename|overwrite|write_file|save_model|edit_file)/i.test(String(toolName || ''));
    if (isMutating) {
      return {
        allowed: false,
        reason: 'Bị chặn bởi Thiết quân luật bảo vệ ổ Z:\\ — tuyệt đối cấm xóa, di chuyển hoặc ghi đè tệp trên ổ Z:\\.',
      };
    }
  }
  // 2. Dangerous shell/system destructive commands
  if (DANGEROUS_CMD_RE.test(serialized)) {
    return {
      allowed: false,
      reason: `Bị chặn để an toàn hệ thống: phát hiện lệnh phá hủy tiềm ẩn trong ${serverName}.${toolName}.`,
    };
  }
  return { allowed: true };
}

function readJsonSafe(filePath, fallback = null) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    return JSON.parse(raw);
  } catch (_) {
    return fallback;
  }
}

function writeJsonSafe(filePath, data) {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Single lazy-spawned MCP stdio session supporting BOTH NDJSON and Content-Length framing.
 */
class McpServerSession {
  constructor(name, spec) {
    this.name = name;
    this.spec = spec;
    this.proc = null;
    this.nextId = 1;
    this.pending = new Map();
    this.buf = Buffer.alloc(0);
    this.initialized = false;
    this.initPromise = null;
    this.toolsCache = null;
    this.lastUsedAt = 0;
    this.idleTimer = null;
    this.stderrTail = [];
    this.lastError = '';
  }

  isRunning() {
    return Boolean(this.proc && !this.proc.killed && this.proc.exitCode === null);
  }

  touchIdle() {
    this.lastUsedAt = Date.now();
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      if (this.pending.size === 0) this.close();
    }, IDLE_TIMEOUT_MS);
  }

  async ensureStarted(timeoutMs = 20000) {
    if (this.initialized && this.isRunning()) {
      this.touchIdle();
      return;
    }
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      this.close();
      this.lastError = '';
      this.stderrTail = [];
      this.buf = Buffer.alloc(0);

      const cmd = String(this.spec.command || '').trim();
      const args = Array.isArray(this.spec.args) ? this.spec.args.map(String) : [];
      if (!cmd) throw new Error(`MCP server "${this.name}" missing command`);

      const env = { ...process.env, ...(this.spec.env || {}) };
      const useShell = process.platform === 'win32' && /\.(cmd|bat)$/i.test(cmd);
      this.proc = spawn(cmd, args, {
        env,
        cwd: this.spec.cwd || undefined,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
        shell: useShell,
      });

      this.proc.stdout.on('data', (chunk) => this._onStdout(chunk));
      this.proc.stderr.on('data', (chunk) => {
        const line = String(chunk || '').trim();
        if (line) {
          this.stderrTail.push(line.slice(0, 300));
          if (this.stderrTail.length > 10) this.stderrTail.shift();
        }
      });
      this.proc.on('error', (err) => {
        this.lastError = err.message || String(err);
        this._rejectAll(new Error(`MCP "${this.name}" spawn error: ${this.lastError}`));
      });
      this.proc.on('exit', (code, sig) => {
        this.initialized = false;
        const msg = `MCP "${this.name}" exited (code=${code}, sig=${sig || 'none'})`;
        if (this.pending.size > 0) this._rejectAll(new Error(msg));
      });

      // Standard MCP initialize handshake
      await this._request(
        'initialize',
        {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          clientInfo: { name: 'pateeez-super-assistant', version: '1.0.0' },
        },
        timeoutMs
      );
      this._notify('notifications/initialized', {});
      this.initialized = true;
      this.touchIdle();
    })();

    try {
      await this.initPromise;
    } catch (err) {
      this.lastError = err.message || String(err);
      this.close();
      throw err;
    } finally {
      this.initPromise = null;
    }
  }

  _onStdout(chunk) {
    this.buf = Buffer.concat([this.buf, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)]);
    while (this.buf.length > 0) {
      // Skip leading CR/LF/spaces
      let lead = 0;
      while (lead < this.buf.length && (this.buf[lead] === 0x0d || this.buf[lead] === 0x0a || this.buf[lead] === 0x20 || this.buf[lead] === 0x09)) {
        lead++;
      }
      if (lead > 0) this.buf = this.buf.slice(lead);
      if (this.buf.length === 0) break;

      // Case 1: LSP Content-Length framing
      if (this.buf.slice(0, 15).toString('ascii').toLowerCase() === 'content-length:') {
        const sepIdx = this.buf.indexOf('\r\n\r\n');
        const sepLen = sepIdx >= 0 ? 4 : 2;
        const hdrEnd = sepIdx >= 0 ? sepIdx : this.buf.indexOf('\n\n');
        if (hdrEnd < 0) break;
        const hdrStr = this.buf.slice(0, hdrEnd).toString('ascii');
        const m = hdrStr.match(/content-length\s*:\s*(\d+)/i);
        const bodyLen = m ? parseInt(m[1], 10) : 0;
        const bodyStart = hdrEnd + sepLen;
        if (this.buf.length < bodyStart + bodyLen) break;
        const bodyStr = this.buf.slice(bodyStart, bodyStart + bodyLen).toString('utf8');
        this.buf = this.buf.slice(bodyStart + bodyLen);
        this._handleMessageStr(bodyStr);
        continue;
      }

      // Case 2: Standard MCP NDJSON framing (newline-delimited JSON)
      const nlIdx = this.buf.indexOf(0x0a);
      if (nlIdx < 0) break;
      const lineStr = this.buf.slice(0, nlIdx).toString('utf8').trim();
      this.buf = this.buf.slice(nlIdx + 1);
      if (lineStr) this._handleMessageStr(lineStr);
    }
  }

  _handleMessageStr(str) {
    let msg;
    try {
      msg = JSON.parse(str);
    } catch (_) {
      return; // Ignore non-JSON stdout banners some servers emit
    }
    if (!msg || typeof msg !== 'object') return;
    if (msg.id !== undefined && this.pending.has(msg.id)) {
      const p = this.pending.get(msg.id);
      this.pending.delete(msg.id);
      clearTimeout(p.timer);
      if (msg.error) {
        p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      } else {
        p.resolve(msg.result);
      }
    }
  }

  _writeFrame(obj) {
    if (!this.proc || !this.proc.stdin || this.proc.stdin.destroyed) {
      throw new Error(`MCP "${this.name}" stdin closed`);
    }
    this.proc.stdin.write(JSON.stringify(obj) + '\n', 'utf8');
  }

  _notify(method, params) {
    try {
      this._writeFrame({ jsonrpc: '2.0', method, params: params || {} });
    } catch (_) {}
  }

  _request(method, params, timeoutMs = DEFAULT_CALL_TIMEOUT_MS) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`MCP "${this.name}.${method}" timed out after ${Math.round(timeoutMs / 1000)}s`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      try {
        this._writeFrame({ jsonrpc: '2.0', id, method, params: params || {} });
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err);
      }
    });
  }

  async listTools(force = false) {
    if (!force && Array.isArray(this.toolsCache)) return this.toolsCache;
    await this.ensureStarted();
    const res = await this._request('tools/list', {}, 20000);
    const tools = Array.isArray(res?.tools) ? res.tools : [];
    this.toolsCache = tools.map((t) => ({
      name: String(t.name || ''),
      description: String(t.description || '').replace(/\s+/g, ' ').trim().slice(0, 220),
      inputSchema: t.inputSchema || { type: 'object', properties: {} },
    }));
    this.touchIdle();
    return this.toolsCache;
  }

  async callTool(toolName, args = {}, timeoutMs = DEFAULT_CALL_TIMEOUT_MS) {
    await this.ensureStarted();
    const res = await this._request('tools/call', { name: toolName, arguments: args || {} }, timeoutMs);
    this.touchIdle();
    return res;
  }

  _rejectAll(err) {
    for (const [id, p] of Array.from(this.pending.entries())) {
      clearTimeout(p.timer);
      p.reject(err);
      this.pending.delete(id);
    }
  }

  close() {
    clearTimeout(this.idleTimer);
    this.idleTimer = null;
    this.initialized = false;
    this._rejectAll(new Error(`MCP "${this.name}" closed`));
    if (this.proc) {
      try { this.proc.kill(); } catch (_) {}
      this.proc = null;
    }
  }
}

/**
 * Antigravity MCP Hub + `agy` CLI Bridge
 */
class AntigravityMcpHub {
  constructor({ userDataDir, tempMediaDir } = {}) {
    this.userDataDir = userDataDir || path.join(os.tmpdir(), 'pateeez-mcp');
    this.tempMediaDir = tempMediaDir || path.join(this.userDataDir, 'mcp_media');
    this.overridesPath = path.join(this.userDataDir, 'mcp_overrides.json');
    this.toolCachePath = path.join(this.userDataDir, 'mcp_tools_cache.json');
    this.sessions = new Map();
    this.servers = new Map(); // name -> { name, source, command, args, env, enabled, toolCount, tools[] }
    this.agyBin = '';
    this.agyAgents = [];
    this.cliChatConvId = '';
    this.reloadRegistry();
    this.detectAgyCli();
  }

  resetCliConversation() {
    this.cliChatConvId = '';
  }

  getAntigravityConfigPaths() {
    const home = os.homedir();
    return [
      path.join(home, '.gemini', 'config', 'mcp_config.json'),
      path.join(home, '.gemini', 'antigravity', 'mcp_config.json'),
    ];
  }

  loadOverrides() {
    return readJsonSafe(this.overridesPath, { disabledServers: {}, customServers: {} }) || {
      disabledServers: {},
      customServers: {},
    };
  }

  saveOverrides(ov) {
    writeJsonSafe(this.overridesPath, ov);
  }

  loadDiskToolCache() {
    return readJsonSafe(this.toolCachePath, {}) || {};
  }

  saveDiskToolCache() {
    const out = {};
    for (const [name, meta] of this.servers.entries()) {
      if (Array.isArray(meta.tools) && meta.tools.length) {
        out[name] = { updatedAt: Date.now(), tools: meta.tools };
      }
    }
    writeJsonSafe(this.toolCachePath, out);
  }

  reloadRegistry() {
    const overrides = this.loadOverrides();
    const diskCache = this.loadDiskToolCache();
    const next = new Map();

    // 1. Discover servers from Antigravity's official mcp_config.json (read-only)
    for (const cfgPath of this.getAntigravityConfigPaths()) {
      const data = readJsonSafe(cfgPath, null);
      const map = data && typeof data.mcpServers === 'object' ? data.mcpServers : null;
      if (!map) continue;
      for (const [name, spec] of Object.entries(map)) {
        if (!spec || typeof spec !== 'object' || !spec.command) continue;
        if (String(name).toLowerCase() === 'pateeez') continue; // Never self-connect
        if (next.has(name)) continue;
        const userDis = overrides.disabledServers && Object.prototype.hasOwnProperty.call(overrides.disabledServers, name)
          ? Boolean(overrides.disabledServers[name])
          : Boolean(spec.disabled);
        const prev = this.servers.get(name);
        const cachedTools = prev?.tools || diskCache[name]?.tools || [];
        next.set(name, {
          name,
          source: 'antigravity',
          configPath: cfgPath,
          command: spec.command,
          args: Array.isArray(spec.args) ? spec.args : [],
          env: spec.env && typeof spec.env === 'object' ? spec.env : {},
          cwd: spec.cwd || '',
          enabled: !userDis,
          tools: cachedTools,
          lastError: prev?.lastError || '',
        });
      }
    }

    // 2. Merge user's custom MCP servers stored in PATEEEZ
    const customMap = overrides.customServers && typeof overrides.customServers === 'object' ? overrides.customServers : {};
    for (const [name, spec] of Object.entries(customMap)) {
      if (!spec || !spec.command) continue;
      const userDis = Boolean(overrides.disabledServers?.[name]);
      const prev = this.servers.get(name);
      const cachedTools = prev?.tools || diskCache[name]?.tools || [];
      next.set(name, {
        name,
        source: 'custom',
        command: spec.command,
        args: Array.isArray(spec.args) ? spec.args : [],
        env: spec.env && typeof spec.env === 'object' ? spec.env : {},
        cwd: spec.cwd || '',
        enabled: !userDis,
        tools: cachedTools,
        lastError: prev?.lastError || '',
      });
    }

    // Close sessions removed or disabled
    for (const [name, sess] of Array.from(this.sessions.entries())) {
      const m = next.get(name);
      if (!m || !m.enabled) {
        sess.close();
        this.sessions.delete(name);
      }
    }
    this.servers = next;
    return this.getSnapshot();
  }

  setServerEnabled(name, enabled) {
    const meta = this.servers.get(name);
    if (!meta) return { ok: false, error: 'Server not found' };
    const ov = this.loadOverrides();
    ov.disabledServers = ov.disabledServers || {};
    ov.disabledServers[name] = !enabled;
    this.saveOverrides(ov);
    meta.enabled = Boolean(enabled);
    if (!meta.enabled && this.sessions.has(name)) {
      this.sessions.get(name).close();
      this.sessions.delete(name);
    }
    return { ok: true, snapshot: this.getSnapshot() };
  }

  addCustomServer({ name, command, args = [], env = {} }) {
    const cleanName = String(name || '').trim().replace(/[^a-z0-9_-]/gi, '-').slice(0, 40);
    const cleanCmd = String(command || '').trim();
    if (!cleanName || !cleanCmd) return { ok: false, error: 'Missing server name or command' };
    const ov = this.loadOverrides();
    ov.customServers = ov.customServers || {};
    ov.customServers[cleanName] = {
      command: cleanCmd,
      args: Array.isArray(args) ? args.map(String) : String(args || '').trim().split(/\s+/).filter(Boolean),
      env: env && typeof env === 'object' ? env : {},
    };
    if (ov.disabledServers) delete ov.disabledServers[cleanName];
    this.saveOverrides(ov);
    return { ok: true, snapshot: this.reloadRegistry() };
  }

  removeCustomServer(name) {
    const ov = this.loadOverrides();
    if (ov.customServers && ov.customServers[name]) {
      delete ov.customServers[name];
      this.saveOverrides(ov);
      return { ok: true, snapshot: this.reloadRegistry() };
    }
    return { ok: false, error: 'Only custom servers can be removed here (toggle Antigravity servers instead).' };
  }

  getSession(name) {
    const meta = this.servers.get(name);
    if (!meta) throw new Error(`MCP server "${name}" không tồn tại.`);
    if (!meta.enabled) throw new Error(`MCP server "${name}" đang tắt.`);
    let sess = this.sessions.get(name);
    if (!sess) {
      sess = new McpServerSession(name, meta);
      this.sessions.set(name, sess);
    }
    return sess;
  }

  async discoverServerTools(name, force = false) {
    const meta = this.servers.get(name);
    if (!meta || !meta.enabled) return [];
    if (!force && Array.isArray(meta.tools) && meta.tools.length > 0) return meta.tools;
    try {
      const sess = this.getSession(name);
      const tools = await sess.listTools(force);
      meta.tools = tools;
      meta.lastError = '';
      this.saveDiskToolCache();
      return tools;
    } catch (err) {
      meta.lastError = err.message || String(err);
      return meta.tools || [];
    }
  }

  async discoverAllEnabled(force = false) {
    this.reloadRegistry();
    const list = Array.from(this.servers.values()).filter((s) => s.enabled);
    await Promise.all(list.map((s) => this.discoverServerTools(s.name, force).catch(() => [])));
    return this.getSnapshot();
  }

  async callTool(serverName, toolName, args = {}, timeoutMs = DEFAULT_CALL_TIMEOUT_MS) {
    const guard = checkSafetyGuard(serverName, toolName, args);
    if (!guard.allowed) {
      return { ok: false, blocked: true, text: guard.reason, images: [] };
    }
    const sess = this.getSession(serverName);
    const raw = await sess.callTool(toolName, args, timeoutMs);
    return this._normalizeToolResult(serverName, toolName, raw);
  }

  _normalizeToolResult(serverName, toolName, raw) {
    const textParts = [];
    const images = [];
    const content = Array.isArray(raw?.content) ? raw.content : [];
    for (const item of content) {
      if (!item || typeof item !== 'object') continue;
      if (item.type === 'text' && typeof item.text === 'string') {
        textParts.push(item.text);
      } else if (item.type === 'image' && item.data) {
        try {
          fs.mkdirSync(this.tempMediaDir, { recursive: true });
          const ext = /png/i.test(item.mimeType || '') ? 'png' : 'jpg';
          const fp = path.join(this.tempMediaDir, `mcp_${serverName}_${Date.now()}_${images.length}.${ext}`);
          fs.writeFileSync(fp, Buffer.from(item.data, 'base64'));
          images.push({ filePath: fp, mimeType: item.mimeType || `image/${ext}` });
          textParts.push(`[Image returned & saved: ${path.basename(fp)}]`);
        } catch (_) {}
      } else if (item.type === 'resource' && item.resource?.text) {
        textParts.push(item.resource.text);
      }
    }
    if (!textParts.length && raw && typeof raw === 'object') {
      textParts.push(JSON.stringify(raw));
    }
    const fullText = textParts.join('\n').trim();
    return {
      ok: !raw?.isError,
      isError: Boolean(raw?.isError),
      server: serverName,
      tool: toolName,
      text: fullText,
      images,
    };
  }

  // --- Antigravity CLI (`agy`) Discovery & Deep Mission Bridge ---
  detectAgyCli() {
    const candidates = [
      path.join(os.homedir(), 'AppData', 'Local', 'agy', 'bin', 'agy.exe'),
      'agy.exe',
      'agy',
    ];
    for (const c of candidates) {
      if (c.includes(path.sep) && fs.existsSync(c)) {
        this.agyBin = c;
        break;
      }
    }
    if (!this.agyBin) this.agyBin = 'agy';
    // Probe agents list asynchronously (non-blocking)
    execFile(this.agyBin, ['agents'], { timeout: 6000, windowsHide: true }, (err, stdout) => {
      if (!err && stdout) {
        this.agyAgents = String(stdout)
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter((s) => s && !/^fetching/i.test(s));
      }
    });
  }

  openAgyLoginTerminal() {
    if (process.platform !== 'win32') return false;
    try {
      const bin = this.agyBin || 'agy';
      spawn('cmd.exe', ['/c', 'start', '""', 'powershell.exe', '-NoExit', '-Command', `& "${bin}" login`], {
        detached: true,
        stdio: 'ignore',
        windowsHide: false,
      }).unref();
      return true;
    } catch (_) {
      return false;
    }
  }

  isQuotaUsageQuestion(text = '') {
    const s = String(text || '').trim();
    if (!s || s.length > 220) return false;
    if (/(autocad|\.dwg|\.dxf|sketchup|\.skp|rhino|render|boq|qcvn|code|script|commit|push|build|sửa file|tạo file)/i.test(s)) {
      return false;
    }
    return /(quota|quato|cota|giới hạn|lượt dùng|hết lượt|đốt\s*(qu|co)|usage|remaining\s*limit|còn bao nhiêu\s*%|check.*(qu|giới hạn|lượt))/i.test(s);
  }

  getAntigravityUsage({ lang = 'vi', botMeta = null } = {}) {
    return new Promise((resolve) => {
      const bin = this.agyBin || 'agy';
      const isEn = String(lang || '').toLowerCase() === 'en';
      const selfRef = botMeta?.selfRef || (isEn ? 'I' : 'tui');
      const addr = botMeta?.addressUser || (isEn ? 'bro' : 'bro');
      execFile(bin, ['usage'], { timeout: 7000, windowsHide: true }, (err, stdout, stderr) => {
        const raw = String(stdout || '').trim();
        if (err && !raw) {
          const msg = String(stderr || err.message || '');
          if (/sign in|not signed in|login/i.test(msg)) {
            return resolve({
              ok: false,
              reply: isEn
                ? 'Antigravity CLI (`agy`) is not signed in yet. Open Settings → Antigravity → Login `agy` once!'
                : 'Antigravity CLI (`agy`) chưa đăng nhập. Vào Cài đặt bot Antigravity bấm **Đăng nhập agy CLI** 1 lần nhé!',
            });
          }
          return resolve({ ok: false, reply: '' });
        }

        const rows = raw
          .split(/\r?\n/)
          .map((ln) => ln.trim())
          .filter(Boolean)
          .map((ln) => {
            const parts = ln.split('\t').map((p) => p.trim());
            const pctMatch = (parts[2] || '').match(/(\d+(?:\.\d+)?)%/);
            return {
              group: parts[0] || '',
              window: parts[1] || '',
              pctText: parts[2] || '',
              pct: pctMatch ? Number(pctMatch[1]) : NaN,
              resetIso: parts[3] || '',
            };
          })
          .filter((r) => r.group && Number.isFinite(r.pct));

        if (!rows.length) return resolve({ ok: false, reply: '' });

        const fmtReset = (iso) => {
          if (!iso) return '';
          const d = new Date(iso);
          if (Number.isNaN(d.getTime())) return '';
          const hh = String(d.getHours()).padStart(2, '0');
          const mm = String(d.getMinutes()).padStart(2, '0');
          const now = new Date();
          const sameDay = d.getDate() === now.getDate() && d.getMonth() === now.getMonth();
          if (sameDay) return `${hh}:${mm}`;
          return `${hh}:${mm} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
        };

        const gem5h = rows.find((r) => /gemini/i.test(r.group) && /five hour|5/i.test(r.window));
        const gemWk = rows.find((r) => /gemini/i.test(r.group) && /week/i.test(r.window));
        const cl5h = rows.find((r) => /claude|gpt/i.test(r.group) && /five hour|5/i.test(r.window));
        const clWk = rows.find((r) => /claude|gpt/i.test(r.group) && /week/i.test(r.window));

        const minGem = Math.min(
          Number.isFinite(gem5h?.pct) ? gem5h.pct : 100,
          Number.isFinite(gemWk?.pct) ? gemWk.pct : 100
        );
        let verdict = '';
        if (isEn) {
          verdict =
            minGem >= 65
              ? `You're totally fine, ${addr} — plenty of quota left!`
              : minGem >= 35
                ? `Moderate usage so far, ${addr} — still comfortably safe.`
                : `Getting low on Gemini quota, ${addr} — consider switching to Hydrogen Low until reset.`;
        } else {
          verdict =
            minGem >= 65
              ? `Chưa tốn nhiều đâu ${addr}, quota vẫn còn rất dư dả!`
              : minGem >= 35
                ? `Mức dùng vừa phải thôi ${addr}, vẫn còn dư xài thoải mái.`
                : `Quota Gemini đang hơi thấp rồi đó ${addr}, ưu tiên dùng model nhẹ tới giờ reset nhé!`;
        }

        const lines = [verdict];
        if (gem5h || gemWk) {
          const p5 = gem5h ? `5h còn **${gem5h.pct}%**${fmtReset(gem5h.resetIso) ? ` (reset ${fmtReset(gem5h.resetIso)})` : ''}` : '';
          const pw = gemWk ? `${isEn ? 'Weekly' : 'Tuần'} còn **${gemWk.pct}%**${fmtReset(gemWk.resetIso) ? ` (reset ${fmtReset(gemWk.resetIso)})` : ''}` : '';
          lines.push(`• **Gemini**: ${[p5, pw].filter(Boolean).join(' · ')}`);
        }
        if (cl5h || clWk) {
          const p5 = cl5h ? `5h còn **${cl5h.pct}%**${fmtReset(cl5h.resetIso) ? ` (reset ${fmtReset(cl5h.resetIso)})` : ''}` : '';
          const pw = clWk ? `${isEn ? 'Weekly' : 'Tuần'} còn **${clWk.pct}%**${fmtReset(clWk.resetIso) ? ` (reset ${fmtReset(clWk.resetIso)})` : ''}` : '';
          lines.push(`• **Claude & GPT**: ${[p5, pw].filter(Boolean).join(' · ')}`);
        }
        lines.push(isEn ? `_(Checked live via \`agy usage\` — 0 tokens used by ${selfRef})_` : `_(Tra trực tiếp từ \`agy usage\` — tốn **0% quota**)_`);

        resolve({ ok: true, reply: lines.join('\n'), rows });
      });
    });
  }

  _resolveCliModel(requestedModel = 'auto', isHeavy = false) {
    const raw = String(requestedModel || 'auto').trim();
    const low = raw.toLowerCase();
    // Map aliases & Live-only IDs onto valid `agy models` IDs so CLI never fails or burns heavy Neon quota on small talk
    if (!raw || low === 'auto' || low === 'flash' || low === 'flash_lite' || low === 'lite' || low === 'gemini-3.5-flash-lite') {
      return isHeavy ? 'gemini-4-hydrogen-medium' : 'gemini-4-hydrogen-low';
    }
    if (low === 'pro') return 'gemini-4-carbon-medium';
    return raw;
  }

  runAntigravityMission({
    prompt,
    agent = '',
    model = 'auto',
    effort = '',
    isHeavy = false,
    botMeta = null,
    lang = 'vi',
    cwd = '',
    onProgress = null,
    timeoutMs = 180000,
    _retriedFreshConv = false,
  } = {}) {
    return new Promise((resolve) => {
      const bin = this.agyBin || 'agy';
      const isEn = String(lang || '').toLowerCase() === 'en';
      const resolvedModel = this._resolveCliModel(model, isHeavy);
      const eff = effort || (isHeavy ? 'medium' : 'low');

      let finalPrompt = String(prompt || '').trim();
      if (!isHeavy && !agent) {
        const selfRef = botMeta?.selfRef || (isEn ? 'I' : 'tui');
        const addr = botMeta?.addressUser || (isEn ? 'bro' : 'bro');
        const dir = isEn
          ? `[PATEEEZ Fast Chat — reply directly, concisely and naturally in plain text. NEVER call run_command, terminal or file tools when you can answer directly.]`
          : `[PATEEEZ Fast Chat — trả lời trực tiếp, ngắn gọn, tự nhiên bằng tiếng Việt, xưng "${selfRef}" gọi "${addr}". KHÔNG chạy lệnh terminal (run_command) hay gọi tool nếu trả lời được ngay bằng chữ.]`;
        finalPrompt = `${dir}\n\n${finalPrompt}`;
      }

      // Never pass --mode auto (triggers Win11 24H2 sandbox warning on Win10); reuse conversation for 92% prompt cache hit!
      const args = ['-p', finalPrompt, '--output-format', 'stream-json', '--model', resolvedModel, '--effort', eff];
      if (!isHeavy && !agent) args.push('--disable-slash-commands');
      if (agent) args.push('--agent', String(agent));
      else if (this.cliChatConvId && !_retriedFreshConv) args.push('--conversation', this.cliChatConvId);

      let settled = false;
      let streamedText = '';
      let resultResponse = '';
      let authRequired = false;
      const toolCalls = [];
      let stderrBuf = '';

      const child = spawn(bin, args, {
        cwd: cwd && fs.existsSync(cwd) ? cwd : undefined,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      });

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        try { child.kill(); } catch (_) {}
        const out = (resultResponse || streamedText).trim();
        resolve({
          ok: Boolean(out),
          reply: out || (isEn ? 'Antigravity CLI timed out.' : 'Antigravity CLI xử lý quá thời gian chờ.'),
          toolCalls,
          timedOut: true,
        });
      }, timeoutMs);

      let lineBuf = '';
      child.stdout.on('data', (chunk) => {
        lineBuf += String(chunk || '');
        const lines = lineBuf.split(/\r?\n/);
        lineBuf = lines.pop() || '';
        for (const rawLine of lines) {
          const ln = rawLine.trim();
          if (!ln) continue;
          if (/please sign in|not signed in|launch the cli without arguments/i.test(ln)) {
            authRequired = true;
            continue;
          }
          try {
            const ev = JSON.parse(ln);
            const convId = ev?.conversation_id || ev?.result?.conversation_id || ev?.step_update?.conversation_id;
            if (convId && !agent) this.cliChatConvId = String(convId);

            // Real `agy --output-format stream-json` NDJSON schema:
            // 1) step_update.agent_response -> text_delta
            if (ev?.event === 'step_update' && ev?.step_update) {
              const su = ev.step_update;
              if (su.step_type === 'agent_response' && typeof su.text_delta === 'string' && su.text_delta) {
                streamedText += su.text_delta;
                if (onProgress) onProgress({ kind: 'text', text: streamedText.trim() });
              }
              const tName = su.tool_name || su.toolCall?.name || (su.step_type === 'tool_call' ? su.name : '');
              if (tName) {
                toolCalls.push(String(tName));
                if (onProgress) onProgress({ kind: 'tool', tool: String(tName) });
              }
              continue;
            }

            // 2) result.response (authoritative final text)
            if (ev?.event === 'result' && ev?.result && typeof ev.result.response === 'string') {
              resultResponse = ev.result.response.trim();
              if (resultResponse && onProgress) onProgress({ kind: 'text', text: resultResponse });
              continue;
            }

            // Legacy/generic stream-json fallback fields
            const txt =
              (typeof ev?.result === 'string' ? ev.result : '') ||
              (typeof ev?.text === 'string' ? ev.text : '') ||
              (typeof ev?.delta?.text === 'string' ? ev.delta.text : '') ||
              (typeof ev?.content === 'string' ? ev.content : '');
            if (txt) {
              if (ev.type === 'delta' || ev.type === 'content_block_delta') streamedText += txt;
              else if (txt.length >= streamedText.length) streamedText = txt;
              if (onProgress) onProgress({ kind: 'text', text: streamedText.trim() });
            }
          } catch (_) {
            // Ignore non-JSON warning/banner lines instead of polluting reply text
          }
        }
      });

      child.stderr.on('data', (chunk) => {
        const s = String(chunk || '');
        stderrBuf += s;
        if (/please sign in|not signed in|unauthenticated/i.test(s)) authRequired = true;
      });

      child.on('error', (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve({ ok: false, reply: `Không khởi chạy được agy CLI: ${err.message}`, toolCalls });
      });

      child.on('close', (code) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (authRequired) {
          resolve({
            ok: false,
            authRequired: true,
            reply: isEn
              ? 'Antigravity CLI (`agy`) is not signed in. Open Settings → Antigravity → click **Login agy CLI** once.'
              : 'Antigravity CLI (`agy`) chưa đăng nhập. Vào **Cài đặt bot Antigravity** bấm **Đăng nhập agy CLI** (1 lần) là dùng được ngay nhé!',
            toolCalls,
          });
          return;
        }

        const reply = (resultResponse || streamedText).trim();
        if (reply) {
          resolve({ ok: true, reply, toolCalls, usedModel: resolvedModel });
          return;
        }

        // If cached --conversation ID was deleted/expired, seamlessly retry ONCE with a fresh conversation!
        if (!agent && this.cliChatConvId && !_retriedFreshConv && /conversation.*not found|invalid.*conversation/i.test(stderrBuf)) {
          this.cliChatConvId = '';
          this.runAntigravityMission({
            prompt, agent, model, effort, isHeavy, botMeta, lang, cwd, onProgress, timeoutMs,
            _retriedFreshConv: true,
          }).then(resolve);
          return;
        }

        // Never dump raw Win10 sandbox warnings or ugly headless permission stack traces into the user's bubble!
        const cleanedErr = stderrBuf
          .split(/\r?\n/)
          .filter((l) => !/warning:\s*--mode auto is not available/i.test(l))
          .join('\n')
          .trim();
        if (/permission|auto-denied|no output produced/i.test(cleanedErr)) {
          resolve({
            ok: false,
            reply: isEn
              ? 'This request needed terminal/command permission that background CLI cannot prompt for. Please ask without shell actions or run it directly inside the Antigravity window.'
              : 'Tác vụ này cần quyền chạy lệnh hệ thống mà chế độ chạy ngầm không tự bật bảng duyệt được. Đại ca hỏi thẳng bằng chữ hoặc mở cửa sổ Antigravity để duyệt lệnh nhé!',
            toolCalls,
          });
          return;
        }

        resolve({
          ok: false,
          reply: cleanedErr
            ? cleanedErr.slice(0, 260)
            : (isEn ? `Antigravity CLI finished with no reply (code ${code}).` : `Antigravity CLI chưa trả lời được (mã ${code}).`),
          toolCalls,
        });
      });
    });
  }

  getSnapshot() {
    const servers = Array.from(this.servers.values()).map((s) => {
      const sess = this.sessions.get(s.name);
      return {
        name: s.name,
        source: s.source,
        command: s.command,
        args: s.args,
        enabled: s.enabled,
        running: Boolean(sess && sess.isRunning()),
        toolCount: Array.isArray(s.tools) ? s.tools.length : 0,
        toolsPreview: (s.tools || []).slice(0, 6).map((t) => t.name),
        lastError: s.lastError || '',
      };
    });
    return {
      servers,
      enabledCount: servers.filter((s) => s.enabled).length,
      runningCount: servers.filter((s) => s.running).length,
      totalCachedTools: servers.reduce((acc, s) => acc + (s.enabled ? s.toolCount : 0), 0),
      agyAvailable: Boolean(this.agyBin && (fs.existsSync(this.agyBin) || this.agyAgents.length > 0)),
      agyBin: this.agyBin,
      agyAgents: this.agyAgents,
    };
  }

  shutdownAll() {
    for (const sess of this.sessions.values()) {
      sess.close();
    }
    this.sessions.clear();
  }
}

module.exports = {
  AntigravityMcpHub,
  checkSafetyGuard,
};
