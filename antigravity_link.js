/* PATEEEZ V1 — Antigravity Neural Link (Optional Two-Way MCP + Live Expression Sync)
 * 1. Local authenticated loopback HTTP server (127.0.0.1) for <5ms hook & MCP commands.
 * 2. Smart Antigravity Lifecycle -> 50-Shape Living Expression + Quantum Fission Choreographer.
 * 3. Direct live Antigravity ConversationService client (uses hook-captured session token).
 * 4. 1-click optional installer/toggler for ~/.gemini/config/plugins/pateeez/.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const crypto = require('crypto');

const DEFAULT_LINK_PORT = 47821;
const MIN_EXPR_HOLD_MS = 420;
const OVERTHINK_DELAY_MS = 15000;

function readJsonSafe(fp, fallback = null) {
  try {
    if (!fs.existsSync(fp)) return fallback;
    return JSON.parse(fs.readFileSync(fp, 'utf8').replace(/^\uFEFF/, ''));
  } catch (_) {
    return fallback;
  }
}

function writeJsonAtomic(fp, obj) {
  try {
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    const tmp = `${fp}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(obj, null, 2), 'utf8');
    fs.renameSync(tmp, fp);
    return true;
  } catch (_) {
    try {
      fs.mkdirSync(path.dirname(fp), { recursive: true });
      fs.writeFileSync(fp, JSON.stringify(obj, null, 2), 'utf8');
      return true;
    } catch (_e) {
      return false;
    }
  }
}

/**
 * Semantically maps an Antigravity tool call to the most expressive PATEEEZ shape + fission behavior.
 */
function classifyAntigravityTool(toolName = '', args = {}) {
  const name = String(toolName || '').toLowerCase();
  const argStr = (() => {
    try { return JSON.stringify(args || {}).toLowerCase().slice(0, 600); } catch (_) { return ''; }
  })();

  // Ignore self-calls so explicit pateeez_* MCP calls are never overwritten by the hook!
  if (name.includes('pateeez') || argStr.includes('"servername":"pateeez"') || argStr.includes('"pateeez_')) {
    return { kind: 'self', shape: null };
  }

  // Multi-agent / subagent orchestration -> Quantum Fission split!
  if (name === 'invoke_subagent' || name === 'run_workflow' || (name === 'swarm' && /"action"\s*:\s*"add"/.test(argStr))) {
    const role = String(args?.Role || args?.role || args?.TypeName || args?.name || 'Subagent').slice(0, 32);
    return { kind: 'fission', shape: 'idea', label: role, burst: true };
  }

  // Architecture / CAD / 3D Modeling (AutoCAD, SketchUp, Rhino)
  if (
    /(autocad|cad_batch|drawing_|entity_list|sketchup|create_room|create_box|rhino|furnish_room|plan_symbols)/i.test(name) ||
    /(autocad-pro|sketchup|rhino|\.dwg|\.dxf|\.skp|\.3dm)/i.test(argStr)
  ) {
    if (/(takeoff|boq|check_model|check_design|area|audit)/i.test(name + ' ' + argStr)) {
      return { kind: 'work', shape: 'calculating', label: 'Kiểm toán / BOQ', burst: false };
    }
    return { kind: 'work', shape: 'compass', label: 'CAD / 3D Kiến trúc', burst: false };
  }

  // Image Generation & AI Rendering
  if (/(image-generator|render|flow_.*render|clean_gemini_logo|paint)/i.test(name + ' ' + argStr)) {
    return { kind: 'work', shape: 'painting', label: 'Diễn họa AI', burst: true };
  }

  // Waiting for user / browser inspection
  if (name === 'ask_question') {
    return { kind: 'ask', shape: 'uwu_gaze', label: 'Chờ bạn chọn', burst: true };
  }
  if (name.includes('browser') || name === 'search_web') {
    return { kind: 'scan', shape: 'scanning', label: 'Tra cứu web', burst: false };
  }

  // File reading, listing, visual screenshots, accessibility scanning
  if (/(read_file|read_resource|list_|screenshot|som_snapshot|accessibility|desktop_state|window_state|grep|find_by_name|view_file)/i.test(name)) {
    return { kind: 'scan', shape: 'scanning', label: 'Đọc & phân tích', burst: false };
  }

  // Code editing, writing, terminal builds, desktop automation
  if (/(edit_file|write_file|run_command|cua-driver|smart_act|run_script|click|type_text)/i.test(name)) {
    return { kind: 'build', shape: 'calculating', label: 'Triển khai & chạy lệnh', burst: false };
  }

  return { kind: 'work', shape: 'thinking', label: toolName || 'Antigravity', burst: false };
}

class AntigravityNeuralLink {
  constructor(opts = {}) {
    this.userDataDir = opts.userDataDir || path.join(os.tmpdir(), 'pateeez-link');
    this.templateDir = opts.templateDir || path.join(__dirname, 'antigravity-plugin');
    this.geminiConfigDir = opts.geminiConfigDir || path.join(os.homedir(), '.gemini', 'config');
    this.pluginDir = path.join(this.geminiConfigDir, 'plugins', 'pateeez');
    this.geminiConfigPath = path.join(this.geminiConfigDir, 'config.json');
    this.runtimeLocalPath = path.join(this.userDataDir, 'antigravity_link.json');
    this.runtimeGeminiPath = path.join(this.geminiConfigDir, 'pateeez_link.json');
    this.lsSessionPath = path.join(this.userDataDir, 'antigravity_ls_session.json');

    // Callbacks wired by main.js
    this.getConfig = opts.getConfig || (() => ({}));
    this.getHealthData = opts.getHealthData || (() => ({ ok: true }));
    this.onExpress = opts.onExpress || (() => ({ ok: true }));
    this.onNotify = opts.onNotify || (() => ({ ok: true }));
    this.onShowMedia = opts.onShowMedia || (() => ({ ok: false }));
    this.onSquadAction = opts.onSquadAction || (async () => ({ ok: false }));
    this.onMemoryAction = opts.onMemoryAction || (() => ({ ok: true }));
    this.onHookFissionSplit = opts.onHookFissionSplit || (() => {});
    this.onHookFissionRecall = opts.onHookFissionRecall || (() => {});
    this.isAntigravityFocused = opts.isAntigravityFocused || (() => false);
    this.isQuietMode = opts.isQuietMode || (() => false);
    this.onStatusChanged = opts.onStatusChanged || (() => {});

    this.server = null;
    this.port = 0;
    this.token = crypto.randomBytes(24).toString('hex');
    this.enabled = false;
    this.startedAt = 0;

    // Live Antigravity telemetry & expression state machine
    this.liveState = {
      connected: false,
      lastEventAt: 0,
      lastEventName: '',
      conversationId: '',
      modelName: '',
      phase: 'idle', // idle | thinking | overthink | tool | fission | done | error
      lastTool: '',
      turnStartedAt: 0,
      turnToolCount: 0,
      turnHadError: false,
      turnFissioned: false,
      turnHadBuildOrSubagent: false,
      totalEvents: 0,
    };
    this.lastExprAppliedAt = 0;
    this.lastExprShape = '';
    this.overthinkTimer = null;
    this.idleDecayTimer = null;

    // Cached live Antigravity Language Server credentials (captured purely via our own hook!)
    this.lsSession = readJsonSafe(this.lsSessionPath, null) || { address: '', csrfToken: '', projectId: '', updatedAt: 0 };
  }

  hasAntigravityInstalled() {
    return fs.existsSync(this.geminiConfigDir);
  }

  getPluginStatus() {
    const hasAnti = this.hasAntigravityInstalled();
    const manifestOk = fs.existsSync(path.join(this.pluginDir, 'plugin.json'));
    const serverOk = fs.existsSync(path.join(this.pluginDir, 'bin', 'pateeez_mcp_server.mjs'));
    const hookOk = fs.existsSync(path.join(this.pluginDir, 'bin', 'pateeez_sync_hook.mjs'));
    const installed = manifestOk && serverOk && hookOk;

    let pluginEnabledInAnti = installed;
    if (installed && fs.existsSync(this.geminiConfigPath)) {
      const cfg = readJsonSafe(this.geminiConfigPath, null);
      if (cfg?.plugins?.pateeez && typeof cfg.plugins.pateeez.enabled === 'boolean') {
        pluginEnabledInAnti = cfg.plugins.pateeez.enabled;
      }
    }

    const recentLive = this.liveState.lastEventAt > 0 && (Date.now() - this.liveState.lastEventAt) < 15 * 60 * 1000;
    return {
      antigravityDetected: hasAnti,
      linkEnabled: this.enabled,
      serverListening: Boolean(this.server && this.port > 0),
      port: this.port,
      pluginInstalled: installed,
      pluginEnabledInAnti,
      pluginDir: this.pluginDir,
      liveConnected: Boolean(this.enabled && (recentLive || this.liveState.connected)),
      hasLiveLsSession: Boolean(this.lsSession?.address && this.lsSession?.csrfToken),
      livePhase: this.liveState.phase,
      lastEventName: this.liveState.lastEventName,
      lastEventAt: this.liveState.lastEventAt,
      lastTool: this.liveState.lastTool,
      modelName: this.liveState.modelName,
      totalEvents: this.liveState.totalEvents,
    };
  }

  /**
   * Copies bundled Antigravity plugin files into ~/.gemini/config/plugins/pateeez/
   * and records enabled state in ~/.gemini/config/config.json (non-destructive).
   */
  installOrSyncPlugin({ enable = true } = {}) {
    if (!this.hasAntigravityInstalled()) {
      return { ok: false, error: 'Chưa phát hiện thư mục Antigravity (~/.gemini/config).' };
    }
    const relFiles = [
      'plugin.json',
      'mcp_config.json',
      'hooks.json',
      path.join('rules', 'AGENTS.md'),
      path.join('bin', 'pateeez_mcp_server.mjs'),
      path.join('bin', 'pateeez_sync_hook.mjs'),
    ];
    try {
      for (const rel of relFiles) {
        const src = path.join(this.templateDir, rel);
        const dst = path.join(this.pluginDir, rel);
        if (!fs.existsSync(src)) {
          return { ok: false, error: `Missing bundled template: ${rel}` };
        }
        const content = fs.readFileSync(src, 'utf8');
        fs.mkdirSync(path.dirname(dst), { recursive: true });
        // Only overwrite if changed to avoid unnecessary file churn
        let prev = null;
        try { prev = fs.readFileSync(dst, 'utf8'); } catch (_) {}
        if (prev !== content) {
          fs.writeFileSync(dst, content, 'utf8');
        }
      }
      this.setPluginEnabledInAntigravity(Boolean(enable));
      return { ok: true, status: this.getPluginStatus() };
    } catch (err) {
      return { ok: false, error: err.message || String(err) };
    }
  }

  setPluginEnabledInAntigravity(enabled) {
    if (!this.hasAntigravityInstalled()) return false;
    const cfg = readJsonSafe(this.geminiConfigPath, {}) || {};
    if (!cfg.plugins || typeof cfg.plugins !== 'object') cfg.plugins = {};
    const prev = cfg.plugins.pateeez && typeof cfg.plugins.pateeez === 'object' ? cfg.plugins.pateeez : {};
    cfg.plugins.pateeez = { ...prev, enabled: Boolean(enabled) };
    return writeJsonAtomic(this.geminiConfigPath, cfg);
  }

  _writeRuntimePointer(active) {
    const payload = {
      enabled: Boolean(active),
      running: Boolean(active && this.server && this.port > 0),
      host: '127.0.0.1',
      port: active ? this.port : 0,
      token: active ? this.token : '',
      pid: process.pid,
      updatedAt: new Date().toISOString(),
    };
    writeJsonAtomic(this.runtimeLocalPath, payload);
    if (this.hasAntigravityInstalled()) {
      writeJsonAtomic(this.runtimeGeminiPath, payload);
    }
  }

  async start({ syncPlugin = true } = {}) {
    this.enabled = true;
    if (syncPlugin && this.hasAntigravityInstalled()) {
      this.installOrSyncPlugin({ enable: true });
    }
    if (this.server && this.port > 0) {
      this._writeRuntimePointer(true);
      this.onStatusChanged(this.getPluginStatus());
      return { ok: true, port: this.port, status: this.getPluginStatus() };
    }

    const listenOn = (port) =>
      new Promise((resolve, reject) => {
        const srv = http.createServer((req, res) => this._handleHttp(req, res));
        srv.once('error', reject);
        srv.listen(port, '127.0.0.1', () => {
          srv.removeListener('error', reject);
          resolve(srv);
        });
      });

    try {
      this.server = await listenOn(DEFAULT_LINK_PORT).catch(() => listenOn(0));
      this.port = this.server.address().port;
      this.startedAt = Date.now();
      this._writeRuntimePointer(true);
      this.onStatusChanged(this.getPluginStatus());
      return { ok: true, port: this.port, status: this.getPluginStatus() };
    } catch (err) {
      this.enabled = false;
      this._writeRuntimePointer(false);
      return { ok: false, error: err.message || String(err) };
    }
  }

  stop({ disablePlugin = false } = {}) {
    this.enabled = false;
    clearTimeout(this.overthinkTimer);
    clearTimeout(this.idleDecayTimer);
    this.overthinkTimer = null;
    this.idleDecayTimer = null;
    this.liveState.phase = 'idle';
    this._writeRuntimePointer(false);
    if (disablePlugin && this.hasAntigravityInstalled()) {
      this.setPluginEnabledInAntigravity(false);
    }
    if (this.server) {
      try { this.server.close(); } catch (_) {}
      this.server = null;
      this.port = 0;
    }
    this.onStatusChanged(this.getPluginStatus());
  }

  _sendJson(res, code, obj) {
    const body = Buffer.from(JSON.stringify(obj), 'utf8');
    res.writeHead(code, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': body.length,
    });
    res.end(body);
  }

  _readBodyJson(req, maxBytes = 256 * 1024) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let total = 0;
      req.on('data', (c) => {
        total += c.length;
        if (total > maxBytes) {
          req.destroy();
          return reject(new Error('Payload too large'));
        }
        chunks.push(c);
      });
      req.on('end', () => {
        try {
          const raw = Buffer.concat(chunks).toString('utf8').trim();
          resolve(raw ? JSON.parse(raw) : {});
        } catch (err) {
          reject(err);
        }
      });
      req.on('error', reject);
    });
  }

  async _handleHttp(req, res) {
    // Strictly authenticate loopback bearer token
    const auth = String(req.headers['x-pateeez-token'] || '').trim();
    if (!auth || auth !== this.token) {
      return this._sendJson(res, 401, { ok: false, error: 'Unauthorized' });
    }

    const urlPath = String(req.url || '/').split('?')[0];
    try {
      if (req.method === 'GET' && urlPath === '/health') {
        const health = await Promise.resolve(this.getHealthData());
        return this._sendJson(res, 200, {
          ok: true,
          ...health,
          antigravityLink: this.getPluginStatus(),
        });
      }

      if (req.method === 'POST' && urlPath === '/hook-event') {
        const payload = await this._readBodyJson(req);
        const result = this.handleHookEvent(payload);
        return this._sendJson(res, 200, { ok: true, ...result });
      }

      if (req.method === 'POST' && urlPath === '/mcp-action') {
        const payload = await this._readBodyJson(req);
        const result = await this.handleMcpAction(payload);
        return this._sendJson(res, 200, result || { ok: true });
      }

      return this._sendJson(res, 404, { ok: false, error: 'Not found' });
    } catch (err) {
      return this._sendJson(res, 500, { ok: false, error: err.message || String(err) });
    }
  }

  _captureLsSession(ls) {
    if (!ls || typeof ls !== 'object') return;
    const address = String(ls.address || '').trim();
    const csrfToken = String(ls.csrfToken || '').trim();
    if (!address || !csrfToken) return;
    const projectId = String(ls.projectId || this.lsSession?.projectId || '').trim();
    if (this.lsSession.address !== address || this.lsSession.csrfToken !== csrfToken || this.lsSession.projectId !== projectId) {
      this.lsSession = { address, csrfToken, projectId, updatedAt: Date.now() };
      writeJsonAtomic(this.lsSessionPath, this.lsSession);
    }
  }

  _applySyncedExpression(shape, { hold = false, durationMs = 0, burst = false, force = false, sfx = '', sequence = null } = {}) {
    const cfg = this.getConfig() || {};
    if (cfg.antigravityExprSync === false) return false;
    const now = Date.now();
    if (!force && !sequence && shape === this.lastExprShape && now - this.lastExprAppliedAt < 1800) {
      return false;
    }
    if (!force && now - this.lastExprAppliedAt < MIN_EXPR_HOLD_MS) {
      return false;
    }
    this.lastExprAppliedAt = now;
    this.lastExprShape = shape || (sequence?.[0]?.shape || '');
    this.onExpress({
      shape,
      sequence,
      hold,
      durationMs,
      burst,
      sfx,
      source: 'antigravity_sync',
    });
    return true;
  }

  /**
   * Processes Antigravity lifecycle hooks into living, anti-flicker, context-aware expressions & fission.
   */
  handleHookEvent(payload = {}) {
    if (!this.enabled) return { ignored: true };
    const evName = String(payload.hookEventName || payload.event || '').trim();
    if (!evName) return { ignored: true };

    const now = Date.now();
    this._captureLsSession(payload.ls);

    const prevConnected = this.liveState.connected;
    this.liveState.connected = true;
    this.liveState.lastEventAt = now;
    this.liveState.lastEventName = evName;
    this.liveState.totalEvents += 1;
    if (payload.conversationId) this.liveState.conversationId = String(payload.conversationId);
    if (payload.modelName) this.liveState.modelName = String(payload.modelName);

    clearTimeout(this.idleDecayTimer);
    this.idleDecayTimer = setTimeout(() => {
      if (this.liveState.phase !== 'idle' && Date.now() - this.liveState.lastEventAt >= 90000) {
        this.liveState.phase = 'idle';
        clearTimeout(this.overthinkTimer);
        if (this.liveState.turnFissioned) {
          this.liveState.turnFissioned = false;
          this.onHookFissionRecall();
        }
        this._applySyncedExpression('sphere', { force: true });
      }
    }, 92000);

    const cfg = this.getConfig() || {};
    const syncOn = cfg.antigravityExprSync !== false;

    if (evName === 'SessionStart') {
      this.liveState.phase = 'idle';
      if (syncOn) {
        this._applySyncedExpression('wink', {
          force: true,
          sequence: [
            { shape: 'wink', ms: 1600, burst: true, stage: 'awake' },
            { shape: 'smile', ms: 1800, stage: 'awake' },
          ],
        });
      }
    } else if (evName === 'PreInvocation') {
      const invNum = Number(payload.invocationNum || 0);
      if (invNum === 0 || !this.liveState.turnStartedAt) {
        this.liveState.turnStartedAt = now;
        this.liveState.turnToolCount = 0;
        this.liveState.turnHadError = false;
        this.liveState.turnFissioned = false;
        this.liveState.turnHadBuildOrSubagent = false;
      }
      this.liveState.phase = 'thinking';
      if (syncOn) {
        this._applySyncedExpression('thinking', { hold: true, burst: invNum === 0, force: invNum === 0 });
        clearTimeout(this.overthinkTimer);
        this.overthinkTimer = setTimeout(() => {
          if (this.enabled && (this.liveState.phase === 'thinking' || this.liveState.phase === 'tool')) {
            this.liveState.phase = 'overthink';
            this._applySyncedExpression('overthink', { hold: true, burst: true, force: true });
          }
        }, OVERTHINK_DELAY_MS);
      }
    } else if (evName === 'PreToolUse') {
      const tc = payload.toolCall || {};
      const toolName = String(tc.name || '');
      const cls = classifyAntigravityTool(toolName, tc.args || {});
      this.liveState.lastTool = toolName;
      if (cls.kind === 'self') {
        return { synced: false, reason: 'self_mcp_call' };
      }
      this.liveState.turnToolCount += 1;
      if (cls.kind === 'fission') {
        this.liveState.phase = 'fission';
        this.liveState.turnFissioned = true;
        this.liveState.turnHadBuildOrSubagent = true;
        if (syncOn) {
          this._applySyncedExpression('idea', { hold: true, burst: true, force: true });
          this.onHookFissionSplit({ role: cls.label, toolName });
        }
      } else {
        this.liveState.phase = 'tool';
        if (cls.kind === 'build') this.liveState.turnHadBuildOrSubagent = true;
        if (syncOn && cls.shape) {
          this._applySyncedExpression(cls.shape, { hold: true, burst: Boolean(cls.burst), force: cls.kind === 'ask' });
        }
      }
    } else if (evName === 'PostToolUse') {
      const hasErr = Boolean(payload.error && String(payload.error).trim());
      if (hasErr) {
        this.liveState.turnHadError = true;
        if (syncOn) {
          this._applySyncedExpression('sweat', { durationMs: 2400, burst: true, force: true });
        }
      }
    } else if (evName === 'Stop') {
      clearTimeout(this.overthinkTimer);
      this.overthinkTimer = null;
      const reason = String(payload.terminationReason || 'NO_TOOL_CALL');
      const elapsedSec = this.liveState.turnStartedAt ? Math.round((now - this.liveState.turnStartedAt) / 1000) : 0;
      const toolsUsed = this.liveState.turnToolCount || 0;
      const wasFissioned = this.liveState.turnFissioned;
      const hadBuild = this.liveState.turnHadBuildOrSubagent;

      this.liveState.turnStartedAt = 0;
      this.liveState.turnToolCount = 0;
      this.liveState.turnFissioned = false;
      this.liveState.turnHadBuildOrSubagent = false;

      if (wasFissioned) {
        this.onHookFissionRecall({ immediate: true });
      } else {
        this.onHookFissionRecall({ immediate: false, delayMs: 3600 });
      }

      if (reason === 'ERROR' || reason === 'MAX_INVOCATIONS' || reason === 'MAX_TOKEN_BUDGET_EXCEEDED') {
        this.liveState.phase = 'error';
        if (syncOn) {
          this._applySyncedExpression('alert', {
            force: true,
            sfx: 'alert',
            sequence: [
              { shape: 'alert', ms: 2600, burst: true, stage: 'awake' },
              { shape: 'sweat', ms: 2200, stage: 'awake' },
            ],
          });
        }
        if (cfg.antigravityDoneNotify !== false && !this.isQuietMode() && !this.isAntigravityFocused()) {
          this.onNotify({
            text: `Antigravity gặp trục trặc (${reason})${payload.error ? `: ${String(payload.error).slice(0, 110)}` : ''}.`,
            shape: 'alert',
            badge: 'ANTIGRAVITY · CẢNH BÁO',
            compact: true,
            durationMs: 9000,
          });
        }
      } else if (reason === 'USER_CANCELED') {
        this.liveState.phase = 'idle';
        if (syncOn) {
          this._applySyncedExpression('shy_peek', {
            force: true,
            sequence: [{ shape: 'shy_peek', ms: 1800, stage: 'awake' }],
          });
        }
      } else {
        this.liveState.phase = 'done';
        const isHeavy = toolsUsed >= 2 || elapsedSec >= 10;
        if (syncOn) {
          if (isHeavy) {
            const heroShape = hadBuild ? 'trophy' : 'proud';
            this._applySyncedExpression('spark', {
              force: true,
              sfx: 'done',
              sequence: [
                { shape: 'spark', ms: 1200, burst: true, stage: 'awake' },
                { shape: heroShape, ms: 2800, burst: false, stage: 'awake' },
                { shape: 'smile', ms: 2000, stage: 'awake' },
              ],
            });
          } else {
            this._applySyncedExpression('smile', {
              force: true,
              sequence: [{ shape: 'smile', ms: 2200, burst: false, stage: 'awake' }],
            });
          }
        }
        if (isHeavy && cfg.antigravityDoneNotify !== false && !this.isQuietMode() && !this.isAntigravityFocused()) {
          const detail = toolsUsed > 0 ? `${toolsUsed} bước · ${elapsedSec}s` : `${elapsedSec}s`;
          this.onNotify({
            text: `Antigravity vừa hoàn thành xong tác vụ (${detail}) rồi nè!`,
            shape: hadBuild ? 'trophy' : 'spark',
            badge: 'ANTIGRAVITY · HOÀN TẤT',
            compact: true,
            durationMs: 8500,
          });
        }
      }
    }

    if (!prevConnected || evName === 'Stop' || evName === 'PreInvocation') {
      this.onStatusChanged(this.getPluginStatus());
    }
    return { synced: true, phase: this.liveState.phase };
  }

  /**
   * Executes rich MCP actions requested explicitly by Antigravity (pateeez_* tools).
   */
  async handleMcpAction(payload = {}) {
    if (!this.enabled) {
      return { ok: false, error: 'PATEEEZ Antigravity Link đang tắt (bật trong Cài đặt PATEEEZ).' };
    }
    const action = String(payload.action || '').trim();
    const args = payload.args && typeof payload.args === 'object' ? payload.args : {};

    // Explicit MCP calls count as live connection proof too
    this.liveState.connected = true;
    this.liveState.lastEventAt = Date.now();
    this.liveState.lastEventName = `mcp:${action}`;

    if (action === 'express') {
      return await Promise.resolve(this.onExpress({ ...args, source: 'antigravity_mcp' }));
    }
    if (action === 'notify') {
      return await Promise.resolve(this.onNotify({ ...args, source: 'antigravity_mcp' }));
    }
    if (action === 'show_media') {
      return await Promise.resolve(this.onShowMedia(args));
    }
    if (action === 'squad') {
      return await Promise.resolve(this.onSquadAction(args));
    }
    if (action === 'memory') {
      return await Promise.resolve(this.onMemoryAction(args));
    }
    return { ok: false, error: `Unknown MCP action: ${action}` };
  }

  /**
   * Calls live Antigravity ConversationService directly (using hook-captured session credentials).
   */
  _callConversationApi(method, bodyObj, timeoutMs = 4000) {
    return new Promise((resolve) => {
      const { address, csrfToken } = this.lsSession || {};
      if (!address || !csrfToken) return resolve({ ok: false, error: 'no_ls_session' });
      const [rawHost, portStr] = String(address).split(':');
      const host = !rawHost || rawHost === 'localhost' ? '127.0.0.1' : rawHost;
      const body = Buffer.from(JSON.stringify(bodyObj || {}), 'utf8');
      const req = http.request(
        {
          hostname: host,
          port: Number(portStr || 80),
          path: `/product.v1.ConversationService/${method}`,
          method: 'POST',
          timeout: timeoutMs,
          headers: {
            'Content-Type': 'application/json',
            'Connect-Protocol-Version': '1',
            'x-antigravity-csrf-token': csrfToken,
            'Content-Length': body.length,
          },
        },
        (res) => {
          const chunks = [];
          res.on('data', (c) => chunks.push(c));
          res.on('end', () => {
            try {
              const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
              if (res.statusCode >= 200 && res.statusCode < 300) resolve({ ok: true, data: parsed });
              else resolve({ ok: false, error: parsed?.message || `HTTP ${res.statusCode}` });
            } catch (e) {
              resolve({ ok: false, error: e.message });
            }
          });
        }
      );
      req.on('error', (e) => resolve({ ok: false, error: e.message }));
      req.on('timeout', () => { req.destroy(); resolve({ ok: false, error: 'timeout' }); });
      req.write(body);
      req.end();
    });
  }

  _extractLatestAssistantReply(conversationId) {
    if (!conversationId) return '';
    const brainDir = path.join(os.homedir(), '.gemini', 'antigravity', 'brain', String(conversationId), '.system_generated', 'logs');
    const candidates = [path.join(brainDir, 'transcript.jsonl'), path.join(brainDir, 'transcript_full.jsonl')];
    for (const fp of candidates) {
      if (!fs.existsSync(fp)) continue;
      try {
        const lines = fs.readFileSync(fp, 'utf8').split(/\r?\n/).filter(Boolean);
        for (let i = lines.length - 1; i >= 0; i--) {
          let row;
          try { row = JSON.parse(lines[i]); } catch (_) { continue; }
          const role = String(row?.role || row?.author || row?.type || '').toLowerCase();
          if (role.includes('user')) continue;
          const textCandidates = [
            row?.text,
            row?.response,
            row?.output,
            row?.message,
            row?.content,
            Array.isArray(row?.parts) ? row.parts.map((p) => p?.text || '').join('\n') : '',
          ];
          for (const t of textCandidates) {
            if (typeof t === 'string' && t.trim().length > 0) {
              return t.trim();
            }
          }
        }
      } catch (_) {}
    }
    return '';
  }

  /**
   * Dispatches a prompt straight into the live running Antigravity app (no `agy login` required!).
   */
  async askAntigravityLive({ prompt, model = 'flash', title = '', onProgress = null, timeoutMs = 150000 } = {}) {
    if (!this.lsSession?.address || !this.lsSession?.csrfToken) {
      return { ok: false, fallbackCli: true, error: 'Chưa có phiên Antigravity live (sẽ thử agy CLI).' };
    }
    const cleanPrompt = String(prompt || '').trim();
    if (!cleanPrompt) return { ok: false, error: 'Prompt trống.' };

    const createPayload = {
      title: title || `PATEEEZ: ${cleanPrompt.slice(0, 48)}`,
      model: model || 'flash',
      tags: ['pateeez'],
      prompt: [{ text: cleanPrompt }],
    };
    if (this.lsSession.projectId) createPayload.projectId = this.lsSession.projectId;

    const created = await this._callConversationApi('CreateConversation', createPayload, 5000);
    if (!created.ok || !created.data?.conversation?.id) {
      return { ok: false, fallbackCli: true, error: created.error || 'Không tạo được phiên Antigravity.' };
    }

    const convId = created.data.conversation.id;
    const deadline = Date.now() + timeoutMs;
    if (onProgress) onProgress({ kind: 'status', text: '⚡ Antigravity đang xử lý trực tiếp...' });

    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 1400));
      const st = await this._callConversationApi('GetConversation', { conversationId: convId }, 3500);
      if (!st.ok) continue;
      const conv = st.data?.conversation || st.data || {};
      const runState = String(conv?.state?.runState || '');
      if (runState === 'RUN_STATE_IDLE') {
        const reply = this._extractLatestAssistantReply(convId) || String(conv?.state?.summary || '').trim();
        return {
          ok: true,
          conversationId: convId,
          reply: reply || `Antigravity đã xử lý xong (phiên \`${convId.slice(0, 8)}\`).`,
        };
      }
      if (runState === 'RUN_STATE_CANCELLING') {
        return { ok: false, conversationId: convId, reply: 'Tác vụ Antigravity đã bị hủy.' };
      }
      if (onProgress && this.liveState.lastTool) {
        onProgress({ kind: 'tool', tool: this.liveState.lastTool });
      }
    }

    return {
      ok: true,
      timedOut: true,
      conversationId: convId,
      reply: `Antigravity vẫn đang chạy ngầm tác vụ này (phiên \`${convId.slice(0, 8)}\`). PATEEEZ sẽ tự báo khi xong nhé!`,
    };
  }
}

module.exports = {
  AntigravityNeuralLink,
  classifyAntigravityTool,
};
