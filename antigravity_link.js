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
 * Official AA Arch v3.0 Specialist Agent Registry (8 Agents -> bespoke 3D constellation, color, skin & status tags).
 * Antigravity splits dedicated mini-agent clones directly from the ANTIGRAVITY orb whenever matching work runs!
 */
const AA_AGENT_CATALOG = {
  'aa-arch': {
    id: 'aa-arch',
    shortName: 'AA ARCH',
    shape: 'agent_arch',
    palette: 'custom',
    hex: '#818cf8',
    rgb: '129, 140, 248',
    orbSkin: 'jarvis',
    avatarForm: 'jarvis',
    defaultAction: 'Điều phối',
  },
  'aa-cad': {
    id: 'aa-cad',
    shortName: 'AA CAD',
    shape: 'agent_cad',
    palette: 'ice',
    hex: '#38bdf8',
    rgb: '56, 189, 248',
    orbSkin: 'hextech',
    avatarForm: 'prism',
    defaultAction: 'Bản vẽ 2D',
  },
  'aa-sketchup': {
    id: 'aa-sketchup',
    shortName: 'AA 3D',
    shape: 'agent_sketchup',
    palette: 'gold',
    hex: '#f59e0b',
    rgb: '245, 158, 11',
    orbSkin: 'prism',
    avatarForm: 'prism',
    defaultAction: 'Dựng 3D',
  },
  'aa-render': {
    id: 'aa-render',
    shortName: 'AA RENDER',
    shape: 'agent_render',
    palette: 'rose',
    hex: '#fb7185',
    rgb: '251, 113, 133',
    orbSkin: 'nebula',
    avatarForm: 'lotus',
    defaultAction: 'Diễn họa AI',
  },
  'aa-qa': {
    id: 'aa-qa',
    shortName: 'AA QA',
    shape: 'agent_qa',
    palette: 'emerald',
    hex: '#34d399',
    rgb: '52, 211, 153',
    orbSkin: 'jarvis',
    avatarForm: 'atom',
    defaultAction: 'Kiểm toán BOQ',
  },
  'aa-drawing-reviewer': {
    id: 'aa-drawing-reviewer',
    shortName: 'AA REVIEW',
    shape: 'agent_reviewer',
    palette: 'crimson',
    hex: '#f43f5e',
    rgb: '244, 63, 94',
    orbSkin: 'hextech',
    avatarForm: 'quantum',
    defaultAction: 'Soát lỗi',
  },
  'aa-code': {
    id: 'aa-code',
    shortName: 'AA CODE',
    shape: 'agent_code',
    palette: 'custom',
    hex: '#2dd4bf',
    rgb: '45, 212, 191',
    orbSkin: 'hextech',
    avatarForm: 'atom',
    defaultAction: 'Lập trình',
  },
  'aa-gemini': {
    id: 'aa-gemini',
    shortName: 'AA GEMINI',
    shape: 'agent_gemini',
    palette: 'violet',
    hex: '#a78bfa',
    rgb: '167, 139, 250',
    orbSkin: 'astra',
    avatarForm: 'astra',
    defaultAction: 'Đa luồng AI',
  },
};

function resolveAntigravityAgent(toolName = '', args = {}) {
  const name = String(toolName || '').toLowerCase();
  const argStr = (() => {
    try { return JSON.stringify(args || {}).toLowerCase().slice(0, 900); } catch (_) { return ''; }
  })();
  const combined = `${name} ${argStr}`;

  // 1. Explicit Subagent / Swarm / Workflow target name
  const subType = String(args?.TypeName || args?.typeName || args?.name || '').trim().toLowerCase();
  if (subType && AA_AGENT_CATALOG[subType]) {
    return {
      agentId: subType,
      agent: AA_AGENT_CATALOG[subType],
      action: String(args?.Role || args?.role || AA_AGENT_CATALOG[subType].defaultAction).slice(0, 18),
      isSubagent: true,
    };
  }
  if (name === 'invoke_subagent' || name === 'run_workflow' || (name === 'swarm' && /"action"\s*:\s*"add"/.test(argStr))) {
    if (/image-generator|render|archviz|flow/i.test(combined)) {
      return { agentId: 'aa-render', agent: AA_AGENT_CATALOG['aa-render'], action: 'Tạo ảnh AI', isSubagent: true };
    }
    if (/browser|research|gemini|workgen|search/i.test(combined)) {
      return { agentId: 'aa-gemini', agent: AA_AGENT_CATALOG['aa-gemini'], action: 'Tra cứu', isSubagent: true };
    }
    if (/cad|dwg|dxf|2d/i.test(combined)) {
      return { agentId: 'aa-cad', agent: AA_AGENT_CATALOG['aa-cad'], action: 'Triển khai 2D', isSubagent: true };
    }
    if (/sketchup|skp|3d|rhino/i.test(combined)) {
      return { agentId: 'aa-sketchup', agent: AA_AGENT_CATALOG['aa-sketchup'], action: 'Dựng khối 3D', isSubagent: true };
    }
    if (/review|audit|redline|punch/i.test(combined)) {
      return { agentId: 'aa-drawing-reviewer', agent: AA_AGENT_CATALOG['aa-drawing-reviewer'], action: 'Thẩm tra', isSubagent: true };
    }
    if (/boq|qa|qcvn|takeoff/i.test(combined)) {
      return { agentId: 'aa-qa', agent: AA_AGENT_CATALOG['aa-qa'], action: 'Kiểm toán', isSubagent: true };
    }
    if (/code|dev|plugin|ruby|script|build|test/i.test(combined)) {
      return { agentId: 'aa-code', agent: AA_AGENT_CATALOG['aa-code'], action: 'Lập trình', isSubagent: true };
    }
    // Custom unknown subagent -> graceful custom mini-agent!
    if (subType && subType !== 'self' && subType !== 'aa-arch') {
      const label = subType.replace(/[_-]+/g, ' ').toUpperCase().slice(0, 12);
      return {
        agentId: subType,
        agent: { ...AA_AGENT_CATALOG['aa-arch'], id: subType, shortName: label, defaultAction: 'Đang chạy' },
        action: String(args?.Role || 'Đang chạy').slice(0, 16),
        isSubagent: true,
      };
    }
    return { agentId: 'aa-arch', agent: AA_AGENT_CATALOG['aa-arch'], action: 'Điều phối', isSubagent: true };
  }

  // 2. Drawing Reviewer & Redline Audit (check before generic CAD so drawing_critique routes to Reviewer!)
  if (/(drawing_critique|redline|punchlist|aa_vn_drawing_audit|aa-drawing-reviewer|aa_cad_rule_checker)/i.test(combined)) {
    return { agentId: 'aa-drawing-reviewer', agent: AA_AGENT_CATALOG['aa-drawing-reviewer'], action: 'Soát lỗi 2D', isSubagent: false };
  }

  // 3. QA & BOQ Quantity Takeoff
  if (/(quantity_takeoff|interior_takeoff|check_model|check_design|aa-qa|aa-boq|qcvn|tcvn|boq)/i.test(combined)) {
    return { agentId: 'aa-qa', agent: AA_AGENT_CATALOG['aa-qa'], action: 'Kiểm toán', isSubagent: false };
  }

  // 4. AutoCAD 2D (autocad-pro / DWG / DXF)
  if (/(autocad-pro|autocad|cad_batch|drawing_info|entity_list|aa_cad_agent|\.dwg|\.dxf)/i.test(combined)) {
    return { agentId: 'aa-cad', agent: AA_AGENT_CATALOG['aa-cad'], action: 'AutoCAD 2D', isSubagent: false };
  }

  // 5. SketchUp & Rhino 3D Modeling
  if (/(sketchup|create_room|create_box|furnish_room|plan_symbols|export_for_render|rhino|\.skp|\.3dm|aa_sketchup)/i.test(combined)) {
    return { agentId: 'aa-sketchup', agent: AA_AGENT_CATALOG['aa-sketchup'], action: /rhino|\.3dm/i.test(combined) ? 'Rhino 3D' : 'SketchUp 3D', isSubagent: false };
  }

  // 6. AI ArchViz Render & Image Generation
  if (/(aa-render-studio|run_flow_.*render|clean_gemini_logo|image-generator|kling-ai|aa_archviz|aa_flow_render)/i.test(combined)) {
    return { agentId: 'aa-render', agent: AA_AGENT_CATALOG['aa-render'], action: 'Diễn họa 8K', isSubagent: false };
  }

  // 7. AA Gemini / Web Search / Browser / Tailscale Gemini Web
  if (/(tailscale-bridge|gemini_web_|gemini_cdp_runner|aa-gemini|workgen|search_web|browser_)/i.test(combined)) {
    return { agentId: 'aa-gemini', agent: AA_AGENT_CATALOG['aa-gemini'], action: name === 'search_web' ? 'Tra cứu Web' : 'Gemini Ultra', isSubagent: false };
  }

  // 8. AA Code (editing, writing, terminal builds, scripts, plugins, CUA/Desktop Pilot)
  if (
    /(edit_file|write_file|run_command|cua-driver|aa-desktop-pilot|pilot_smart_act|pilot_run_recipe|aa-code)/i.test(name) ||
    /(cua-driver|aa-desktop-pilot|ponytail|sync_all_agents|\.(js|mjs|cjs|ts|tsx|py|rb|rbz|html|css|json|ps1)\b)/i.test(argStr)
  ) {
    const act = name === 'run_command' ? 'Chạy lệnh' : (name === 'edit_file' || name === 'write_file') ? 'Sửa code' : name === 'read_file' ? 'Đọc code' : 'Kỹ thuật';
    return { agentId: 'aa-code', agent: AA_AGENT_CATALOG['aa-code'], action: act, isSubagent: false };
  }

  // 9. AA Arch (Planning, Reading Docs, Coordinating, Architectural Analysis, Ask User)
  if (/(ask_question|update_steps|update_focus|read_file|list_|aa-arch|project_spec|aa_architectural|aa_house)/i.test(combined)) {
    const act = name === 'ask_question' ? 'Hỏi bạn' : name === 'read_file' ? 'Đọc hồ sơ' : 'Phân tích';
    return { agentId: 'aa-arch', agent: AA_AGENT_CATALOG['aa-arch'], action: act, isSubagent: false };
  }

  return { agentId: 'aa-arch', agent: AA_AGENT_CATALOG['aa-arch'], action: toolName ? String(toolName).slice(0, 14) : 'Đang xử lý', isSubagent: false };
}

/**
 * Semantically maps an Antigravity tool call to the most expressive PATEEEZ shape + exact AA Agent clone!
 */
function classifyAntigravityTool(toolName = '', args = {}) {
  const name = String(toolName || '').toLowerCase();
  const argStr = (() => {
    try { return JSON.stringify(args || {}).toLowerCase().slice(0, 600); } catch (_) { return ''; }
  })();

  // Ignore self-calls so explicit pateeez_* MCP calls are never overwritten by the hook!
  if (name.includes('pateeez') || argStr.includes('"servername":"pateeez"') || argStr.includes('"pateeez_')) {
    return { kind: 'self', shape: null, agentId: null, agent: null };
  }

  const resolved = resolveAntigravityAgent(toolName, args);
  const agentMeta = resolved.agent;
  const agentId = resolved.agentId;
  const agentAction = resolved.action;

  // Multi-agent / subagent orchestration -> Quantum Fission split!
  if (name === 'invoke_subagent' || name === 'run_workflow' || (name === 'swarm' && /"action"\s*:\s*"add"/.test(argStr))) {
    const role = String(args?.Role || args?.role || args?.TypeName || args?.name || agentMeta.shortName).slice(0, 32);
    return {
      kind: 'fission',
      shape: agentMeta.shape || 'idea',
      hostShape: 'logo_antigravity',
      label: role,
      agentId,
      agent: agentMeta,
      agentAction,
      burst: true,
    };
  }

  // Waiting for user question
  if (name === 'ask_question') {
    return { kind: 'ask', shape: 'uwu_gaze', hostShape: 'uwu_gaze', label: 'Chờ bạn chọn', agentId, agent: agentMeta, agentAction: 'Chờ bạn', burst: true };
  }

  // Architecture / CAD / 3D / Render / QA / Reviewer / Code / Gemini -> spawn matching specialist agent clone!
  const isBuild = agentId === 'aa-code' || agentId === 'aa-cad' || agentId === 'aa-sketchup' || agentId === 'aa-render';
  const isScan = /(read_file|read_resource|list_|screenshot|som_snapshot|accessibility|desktop_state|window_state|grep|find_by_name|view_file|search_web)/i.test(name);
  const hostShape =
    agentId === 'aa-cad' || agentId === 'aa-sketchup' ? 'compass'
    : agentId === 'aa-render' ? 'painting'
    : isScan ? 'scanning'
    : isBuild ? 'calculating'
    : 'thinking';

  return {
    kind: isBuild ? 'build' : isScan ? 'scan' : 'work',
    shape: agentMeta.shape || hostShape,
    hostShape,
    label: `${agentMeta.shortName} · ${agentAction}`,
    agentId,
    agent: agentMeta,
    agentAction,
    burst: agentId === 'aa-render' || agentId === 'aa-cad' || agentId === 'aa-sketchup',
  };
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
    this.onHookAgentSpawn = opts.onHookAgentSpawn || (() => {});
    this.onHookAgentRecall = opts.onHookAgentRecall || (() => {});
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
    this.lsSessionDead = false;

    // Stealth / Hidden Chat tracking + event-driven completion waiters (<50ms Stop wakeup)
    this.ownHiddenConvIds = new Set();
    this.pendingConvWaiters = new Map(); // convId -> { onTool, resolveStop }
    this.hiddenChatHistory = []; // Rolling last 6 turns so hidden ephemeral chats keep seamless memory
  }

  resetHiddenHistory() {
    this.hiddenChatHistory = [];
  }

  static isHeavyOrToolPrompt(text = '') {
    const s = String(text || '').trim();
    if (!s) return false;
    if (s.length > 260) return true;
    return (
      /^\/(work[a-z0-9_-]*|mcp|cad|su|sketchup|rhino|pilot|cua|anti|agy)\b/i.test(s) ||
      /(autocad|\bcad\b|\.dwg|\.dxf|sketchup|\.skp|rhino|\.3dm|render|boq|qcvn|tcvn|bản vẽ|mặt bằng|mặt cắt|mặt đứng|mô hình 3d|tạo file|sửa file|đọc file|xem file|chạy lệnh|terminal|powershell|code|script|refactor|debug|sửa lỗi|lập kế hoạch|phân tích sâu|tìm trên web|search web|tra cứu|mở app|mở phần mềm|chụp màn hình|cửa sổ đang mở|mcp|plugin|github|commit|push|build|test|c:\\|d:\\|g:\\|z:\\)/i.test(s)
    );
  }

  static resolveModelId(requestedModel = 'auto', prompt = '') {
    const raw = String(requestedModel || 'auto').trim();
    const low = raw.toLowerCase();
    const heavy = AntigravityNeuralLink.isHeavyOrToolPrompt(prompt);
    if (!raw || low === 'auto') {
      return heavy ? 'gemini-4-hydrogen-medium' : 'gemini-3.5-flash-lite';
    }
    if (low === 'flash_lite' || low === 'lite') return 'gemini-3.5-flash-lite';
    if (low === 'flash') return heavy ? 'gemini-4-hydrogen-medium' : 'gemini-3.5-flash-lite';
    if (low === 'pro') return 'gemini-4-carbon-medium';
    return raw;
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
      hasLiveLsSession: Boolean(!this.lsSessionDead && this.lsSession?.address && this.lsSession?.csrfToken),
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
    this.lsSessionDead = false;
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
        this.onHookAgentRecall({ immediate: true, reason: 'idle_decay' });
        this._applySyncedExpression('sphere', { force: true });
      }
    }, 92000);

    const cfg = this.getConfig() || {};
    const syncOn = cfg.antigravityExprSync !== false;
    const hookConvId = String(payload.conversationId || '').trim();
    const isOwnHidden = Boolean(hookConvId && this.ownHiddenConvIds.has(hookConvId));
    const convWaiter = hookConvId ? this.pendingConvWaiters.get(hookConvId) : null;

    if (evName === 'SessionStart') {
      if (isOwnHidden) return { synced: true, phase: this.liveState.phase, hidden: true };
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
      if (convWaiter && typeof convWaiter.onTool === 'function' && cls.kind !== 'self') {
        try { convWaiter.onTool(toolName, cls); } catch (_) {}
      }
      if (cls.kind === 'self') {
        return { synced: false, reason: 'self_mcp_call' };
      }
      this.liveState.turnToolCount += 1;
      if (cls.kind === 'fission') {
        this.liveState.phase = 'fission';
        this.liveState.turnFissioned = true;
        this.liveState.turnHadBuildOrSubagent = true;
        if (syncOn) {
          this._applySyncedExpression(cls.hostShape || 'logo_antigravity', { hold: true, burst: true, force: true });
          if (cls.agentId && cls.agent) {
            this.onHookAgentSpawn({
              agentId: cls.agentId,
              agent: cls.agent,
              shape: cls.shape,
              statusText: cls.agentAction || cls.label,
              toolName,
              isSubagent: true,
            });
          }
          this.onHookFissionSplit({ role: cls.label, toolName, agentId: cls.agentId });
        }
      } else {
        this.liveState.phase = 'tool';
        if (cls.kind === 'build') this.liveState.turnHadBuildOrSubagent = true;
        if (syncOn) {
          if (cls.hostShape || cls.shape) {
            this._applySyncedExpression(cls.hostShape || cls.shape, { hold: true, burst: Boolean(cls.burst), force: cls.kind === 'ask' });
          }
          // Antigravity exclusive mini-agent fission: split the matching specialist AA Agent clone!
          if (cls.agentId && cls.agent && cls.kind !== 'ask') {
            this.liveState.turnFissioned = true;
            this.onHookAgentSpawn({
              agentId: cls.agentId,
              agent: cls.agent,
              shape: cls.shape,
              statusText: cls.agentAction || cls.agent.defaultAction,
              toolName,
              isSubagent: false,
            });
          }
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
      if (convWaiter && typeof convWaiter.resolveStop === 'function') {
        try { convWaiter.resolveStop(payload); } catch (_) {}
      }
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
      this.onHookAgentRecall({
        immediate: reason === 'USER_CANCELED',
        hadError: reason === 'ERROR' || this.liveState.turnHadError,
        isHeavy: toolsUsed >= 2 || elapsedSec >= 10,
        reason,
      });

      if (isOwnHidden) {
        // PATEEEZ is already displaying this hidden chat's bubble — skip duplicate background toast!
        this.liveState.phase = reason === 'ERROR' ? 'error' : 'done';
        return { synced: true, phase: this.liveState.phase, hidden: true };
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

  _readTranscriptProgress(conversationId) {
    if (!conversationId) return { done: false, partial: '', reply: '', toolCount: 0, lastTool: '' };
    const brainDir = path.join(os.homedir(), '.gemini', 'antigravity', 'brain', String(conversationId), '.system_generated', 'logs');
    const fp = path.join(brainDir, 'transcript.jsonl');
    if (!fs.existsSync(fp)) return { done: false, partial: '', reply: '', toolCount: 0, lastTool: '' };
    try {
      const lines = fs.readFileSync(fp, 'utf8').split(/\r?\n/).filter(Boolean);
      if (!lines.length) return { done: false, partial: '', reply: '', toolCount: 0, lastTool: '' };
      let lastPlanner = null;
      let lastStepIdx = -1;
      let toolCount = 0;
      let lastTool = '';
      for (const ln of lines) {
        let row;
        try { row = JSON.parse(ln); } catch (_) { continue; }
        if (typeof row?.step_index === 'number') lastStepIdx = row.step_index;
        if (row?.type === 'PLANNER_RESPONSE') {
          lastPlanner = row;
          if (Array.isArray(row.tool_calls) && row.tool_calls.length) {
            toolCount += row.tool_calls.length;
            const lastTc = row.tool_calls[row.tool_calls.length - 1];
            if (lastTc?.name) lastTool = String(lastTc.name);
          }
        }
      }
      if (!lastPlanner) return { done: false, partial: '', reply: '', toolCount, lastTool };
      const hasTools = Array.isArray(lastPlanner.tool_calls) && lastPlanner.tool_calls.length > 0;
      const isDone = String(lastPlanner.status || '').toUpperCase() === 'DONE';
      const text = typeof lastPlanner.content === 'string' ? lastPlanner.content.trim() : '';
      if (isDone && !hasTools && text && lastPlanner.step_index === lastStepIdx) {
        return { done: true, partial: text, reply: text, toolCount, lastTool, model: lastPlanner.model || '' };
      }
      return { done: false, partial: !hasTools ? text : '', reply: '', toolCount, lastTool };
    } catch (_) {
      return { done: false, partial: '', reply: '', toolCount: 0, lastTool: '' };
    }
  }

  _extractLatestAssistantReply(conversationId) {
    const prog = this._readTranscriptProgress(conversationId);
    if (prog.reply) return prog.reply;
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
          if (row?.type === 'USER_INPUT') continue;
          const role = String(row?.role || row?.author || row?.type || '').toLowerCase();
          if (role.includes('user')) continue;
          if (row?.type === 'PLANNER_RESPONSE' && typeof row.content === 'string' && row.content.trim()) {
            return row.content.trim();
          }
        }
      } catch (_) {}
    }
    return '';
  }

  async _applyHiddenPolicy(convId, hiddenMode = 'ephemeral', hadTools = false) {
    if (!convId || hiddenMode === 'visible') return { hidden: false, mode: 'visible' };
    try {
      // Preserve artifacts/logs safely by archiving whenever tools were invoked; delete pure Q&A turns in ephemeral mode
      if (hiddenMode === 'ephemeral' && !hadTools) {
        const del = await this._callConversationApi('DeleteConversation', { conversationId: convId }, 3000);
        if (del.ok) return { hidden: true, mode: 'deleted' };
      }
      const arch = await this._callConversationApi(
        'UpdateConversation',
        { conversationId: convId, annotations: { archived: true, tags: ['pateeez', 'pateeez-hidden'] } },
        3000
      );
      return { hidden: Boolean(arch.ok), mode: arch.ok ? 'archived' : 'visible' };
    } catch (_) {
      return { hidden: false, mode: 'error' };
    } finally {
      setTimeout(() => this.ownHiddenConvIds.delete(convId), 15000);
    }
  }

  /**
   * Archives or cleans old visible PATEEEZ conversations from Antigravity sidebar (never touches user's other chats!).
   */
  async cleanupOldPateeezChats({ deleteEmpty = false } = {}) {
    if (!this.lsSession?.address || !this.lsSession?.csrfToken) {
      return { ok: false, count: 0, error: 'Chưa kết nối phiên Antigravity live.' };
    }
    const listed = await this._callConversationApi('ListConversations', { pageSize: 50, includeArchived: false }, 4000);
    if (!listed.ok) return { ok: false, count: 0, error: listed.error || 'Không đọc được danh sách chat.' };
    const convs = Array.isArray(listed.data?.conversations) ? listed.data.conversations : [];
    const targets = convs.filter((c) => {
      const tags = [...(c?.metadata?.tags || []), ...(c?.annotations?.tags || [])].map((t) => String(t).toLowerCase());
      const title = String(c?.annotations?.title || '');
      return tags.includes('pateeez') || tags.includes('pateeez-hidden') || /^PATEEEZ:/i.test(title);
    });
    let cleaned = 0;
    for (const c of targets) {
      if (c?.state?.runState === 'RUN_STATE_RUNNING') continue;
      const r = deleteEmpty
        ? await this._callConversationApi('DeleteConversation', { conversationId: c.id }, 2500)
        : await this._callConversationApi('UpdateConversation', { conversationId: c.id, annotations: { archived: true, tags: ['pateeez', 'pateeez-hidden'] } }, 2500);
      if (r.ok) cleaned += 1;
    }
    return { ok: true, count: cleaned, found: targets.length };
  }

  /**
   * Dispatches a prompt straight into live Antigravity with ultra-fast <80ms transcript/hook completion
   * and automatic Stealth Hidden Chat cleanup (ephemeral delete or instant archive).
   */
  async askAntigravityLive({
    prompt,
    model = 'auto',
    title = '',
    hiddenMode = 'ephemeral',
    botMeta = null,
    onProgress = null,
    onPartial = null,
    timeoutMs = 150000,
  } = {}) {
    if (!this.lsSession?.address || !this.lsSession?.csrfToken) {
      return { ok: false, fallbackCli: true, error: 'Chưa có phiên Antigravity live (sẽ thử agy CLI).' };
    }
    const cleanPrompt = String(prompt || '').trim();
    if (!cleanPrompt) return { ok: false, error: 'Prompt trống.' };

    const isHeavy = AntigravityNeuralLink.isHeavyOrToolPrompt(cleanPrompt);
    const resolvedModel = AntigravityNeuralLink.resolveModelId(model, cleanPrompt);

    // Build compact prompt with optional rolling hidden-chat memory + fast-reply directive for casual chat
    const blocks = [];
    if (!isHeavy) {
      const selfRef = botMeta?.selfRef || 'tui';
      const addr = botMeta?.addressUser || 'bro';
      blocks.push(
        `[PATEEEZ Fast Chat — trả lời ngắn gọn, tự nhiên, xưng "${selfRef}" gọi "${addr}". KHÔNG gọi tool/chạy lệnh nếu câu hỏi có thể trả lời trực tiếp ngay.]`
      );
    }
    if (this.hiddenChatHistory.length) {
      const recent = this.hiddenChatHistory.slice(-4).map((t) => `User: ${t.u}\nBot: ${t.a}`).join('\n');
      blocks.push(`[Mạch chat ẩn gần nhất]\n${recent}\n[/Mạch chat ẩn]`);
    }
    blocks.push(cleanPrompt);
    const finalPrompt = blocks.join('\n\n');

    const createPayload = {
      title: title || `PATEEEZ: ${cleanPrompt.slice(0, 44)}`,
      model: resolvedModel,
      tags: ['pateeez', hiddenMode !== 'visible' ? 'pateeez-hidden' : 'pateeez-visible'],
      prompt: [{ text: finalPrompt }],
    };
    if (this.lsSession.projectId) createPayload.projectId = this.lsSession.projectId;

    const t0 = Date.now();
    let created = await this._callConversationApi('CreateConversation', createPayload, 5000);
    // Graceful fallback to 'flash' alias if a specific model ID isn't enabled on this user's Antigravity plan
    if (!created.ok && resolvedModel !== 'flash') {
      createPayload.model = 'flash';
      created = await this._callConversationApi('CreateConversation', createPayload, 5000);
    }
    if (!created.ok || !created.data?.conversation?.id) {
      const errTxt = String(created.error || '');
      if (/ECONNREFUSED|ECONNRESET|timeout|HTTP 401|HTTP 403|socket hang up/i.test(errTxt)) {
        this.lsSessionDead = true;
      }
      return { ok: false, fallbackCli: true, error: errTxt || 'Không tạo được phiên Antigravity.' };
    }

    const convId = created.data.conversation.id;
    this.ownHiddenConvIds.add(convId);

    let stopEvent = null;
    let hookToolCount = 0;
    let resolveStopWake = null;
    const stopPromise = new Promise((res) => { resolveStopWake = res; });

    this.pendingConvWaiters.set(convId, {
      onTool: (toolName) => {
        hookToolCount += 1;
        if (onProgress) onProgress({ kind: 'tool', tool: toolName });
      },
      resolveStop: (ev) => {
        stopEvent = ev || {};
        if (resolveStopWake) resolveStopWake(stopEvent);
      },
    });

    const deadline = Date.now() + timeoutMs;
    if (onProgress) {
      onProgress({ kind: 'status', text: isHeavy ? '✦ Antigravity đang xử lý...' : '⚡ Antigravity đang trả lời nhanh...' });
    }

    let lastPartialSent = '';
    let lastHttpCheck = 0;
    let finalReply = '';
    let hadTools = false;
    let cancelled = false;

    try {
      while (Date.now() < deadline) {
        // 1. Ultra-fast <3ms local transcript read (resolves ~1.4s-2.3s without waiting 14s for RUN_STATE_IDLE!)
        const prog = this._readTranscriptProgress(convId);
        if (prog.toolCount > 0) hadTools = true;
        if (prog.lastTool && onProgress && hookToolCount === 0) {
          onProgress({ kind: 'tool', tool: prog.lastTool });
        }
        if (prog.partial && prog.partial !== lastPartialSent && onPartial) {
          lastPartialSent = prog.partial;
          try { onPartial(prog.partial); } catch (_) {}
        }
        if (prog.done && prog.reply) {
          finalReply = prog.reply;
          break;
        }

        // 2. Instant Stop hook wakeup (fires <20ms after Antigravity finishes or errors)
        if (stopEvent) {
          // Small 60ms flush grace for transcript.jsonl write
          await new Promise((r) => setTimeout(r, 60));
          const afterStop = this._extractLatestAssistantReply(convId);
          if (afterStop) {
            finalReply = afterStop;
            break;
          }
          if (stopEvent.terminationReason === 'USER_CANCELED') {
            cancelled = true;
            break;
          }
          if (stopEvent.terminationReason === 'ERROR') {
            finalReply = stopEvent.error ? `Antigravity báo lỗi: ${String(stopEvent.error).slice(0, 180)}` : '';
            break;
          }
        }

        // 3. Low-frequency HTTP fallback check (every 1200ms) for idle/cancel edge cases
        const now = Date.now();
        if (now - lastHttpCheck >= 1200) {
          lastHttpCheck = now;
          const st = await this._callConversationApi('GetConversation', { conversationId: convId }, 2500);
          const rs = String(st.data?.conversation?.state?.runState || '');
          if (rs === 'RUN_STATE_IDLE') {
            finalReply = this._extractLatestAssistantReply(convId) || String(st.data?.conversation?.state?.summary || '').trim();
            break;
          }
          if (rs === 'RUN_STATE_CANCELLING') {
            cancelled = true;
            break;
          }
        }

        // Wait 90ms OR wake up immediately if Stop hook fires!
        await Promise.race([
          stopPromise,
          new Promise((r) => setTimeout(r, 90)),
        ]);
      }
    } finally {
      this.pendingConvWaiters.delete(convId);
    }

    if (cancelled) {
      this._applyHiddenPolicy(convId, hiddenMode, false).catch(() => {});
      return { ok: false, conversationId: convId, reply: 'Tác vụ Antigravity đã bị hủy.' };
    }

    const totalTools = Math.max(hookToolCount, hadTools ? 1 : 0);
    if (finalReply) {
      // Save compact rolling memory for seamless hidden multi-turn chat
      this.hiddenChatHistory.push({
        u: cleanPrompt.slice(0, 220),
        a: finalReply.slice(0, 320),
      });
      if (this.hiddenChatHistory.length > 6) this.hiddenChatHistory.shift();

      // Hide/delete in background right away so user receives reply immediately (~0ms extra wait!)
      const hideDelay = totalTools > 0 ? 500 : 0;
      setTimeout(() => {
        this._applyHiddenPolicy(convId, hiddenMode, totalTools > 0).catch(() => {});
      }, hideDelay);

      return {
        ok: true,
        conversationId: convId,
        elapsedMs: Date.now() - t0,
        usedModel: createPayload.model,
        hiddenMode,
        reply: finalReply,
      };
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
  resolveAntigravityAgent,
  AA_AGENT_CATALOG,
};
