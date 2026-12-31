/* PATEEEZ — Super-Intelligence Agentic ReAct Orchestrator
 * Bridges ANY PATEEEZ brain (Gemini Web $0 / Claude Web / ChatGPT Web / Ollama / Cloud API)
 * with live Antigravity MCP Servers (AutoCAD, SketchUp, Rhino, CUA-Driver, Desktop Pilot, custom MCPs)
 * and Antigravity CLI (`agy`) for deep multi-agent missions.
 */
'use strict';

const SERVER_INTENT_HINTS = {
  'autocad-pro': {
    label: 'AutoCAD 2D (DWG/DXF)',
    re: /(autocad|\bcad\b|\.dwg|\.dxf|bản vẽ|mặt bằng|mặt cắt|mặt đứng|layer cad|dim|block|hatch|entity|khung tên|diện tích sàn|bóc tách cad)/i,
    winRe: /autocad|acad|zwcad|bricscad/i,
    coreTools: ['drawing_info', 'entity_list', 'search_tools', 'describe_tool', 'call_tool', 'cad_batch'],
  },
  sketchup: {
    label: 'SketchUp 3D Modeling',
    re: /(sketchup|\bskp\b|mô hình 3d|dựng 3d|dựng khối|scene|tag sketchup|takeoff|check_model|check_design|quantity_takeoff|furnish|create_room|create_box)/i,
    winRe: /sketchup/i,
    coreTools: ['ping', 'model_info', 'list_tags', 'list_materials', 'list_components', 'selection_info', 'check_model', 'quantity_takeoff', 'screenshot', 'set_view', 'create_box', 'create_room'],
  },
  rhino: {
    label: 'Rhino 3D NURBS',
    re: /(rhino|rhinoceros|\.3dm|viewport|layer rhino|view rhino|export_png rhino)/i,
    winRe: /rhino/i,
    coreTools: ['ping', 'model_info', 'list_layers', 'list_views', 'set_view', 'set_layer_visibility', 'screenshot', 'run_command'],
  },
  'cua-driver': {
    label: 'Windows Desktop Automation (CUA)',
    re: /(cửa sổ đang mở|ứng dụng đang chạy|list_windows|list_apps|mở phần mềm|chụp màn hình cửa sổ|bấm vào|click vào|gõ phím|hotkey|clipboard|điều khiển máy|thao tác máy|tự động bấm)/i,
    winRe: null,
    coreTools: ['list_windows', 'list_apps', 'get_desktop_state', 'get_window_state', 'bring_to_front', 'launch_app', 'clipboard_read', 'click', 'type_text', 'hotkey'],
  },
  'aa-desktop-pilot': {
    label: 'AA Desktop Pilot (Smart GUI)',
    re: /(desktop pilot|smart act|playbook|som snapshot|pilot_)/i,
    winRe: null,
    coreTools: ['pilot_route_status', 'pilot_som_snapshot', 'pilot_smart_act', 'pilot_run_recipe', 'pilot_playbook_get'],
  },
};

const EXPLICIT_MCP_PREFIX_RE = /^\/(mcp|cad|su|sketchup|rhino|pilot|cua)\b/i;
const EXPLICIT_AGY_PREFIX_RE = /^\/(anti|agy|antigravity|workfull|work2d|work3d|workswarm)\b/i;
const MCP_TOOL_CALL_RE = /<<<\s*MCP_CALL\s*(\{[\s\S]*?\})\s*>>>/i;

function parseExplicitCommand(rawText) {
  const txt = String(rawText || '').trim();
  const mAgy = txt.match(EXPLICIT_AGY_PREFIX_RE);
  if (mAgy) {
    const cmd = mAgy[1].toLowerCase();
    const rest = txt.slice(mAgy[0].length).trim();
    const agentMap = {
      workfull: 'aa-arch',
      work2d: 'aa-cad',
      work3d: 'aa-sketchup',
      workswarm: 'aa-arch',
      anti: '',
      agy: '',
      antigravity: '',
    };
    const prompt = ['workfull', 'work2d', 'work3d', 'workswarm'].includes(cmd) ? txt : (rest || txt);
    return { kind: 'agy', agent: agentMap[cmd] || '', prompt };
  }
  const mMcp = txt.match(EXPLICIT_MCP_PREFIX_RE);
  if (mMcp) {
    const tag = mMcp[1].toLowerCase();
    const rest = txt.slice(mMcp[0].length).trim();
    const serverHint =
      tag === 'cad' ? 'autocad-pro'
      : tag === 'su' || tag === 'sketchup' ? 'sketchup'
      : tag === 'rhino' ? 'rhino'
      : tag === 'pilot' ? 'aa-desktop-pilot'
      : tag === 'cua' ? 'cua-driver'
      : '';
    return { kind: 'mcp', serverHint, prompt: rest || txt };
  }
  return null;
}

/**
 * Selects the 1-2 most relevant enabled MCP servers for the user's request + active window.
 * Returns empty array for casual chat so normal Q&A stays ultra-fast with zero overhead!
 */
function selectRelevantServers(text, mcpHub, { activeWindowTitle = '', forcedServer = '' } = {}) {
  if (!mcpHub) return [];
  const enabled = Array.from(mcpHub.servers.values()).filter((s) => s.enabled);
  if (!enabled.length) return [];

  if (forcedServer) {
    const hit = enabled.find((s) => s.name === forcedServer);
    return hit ? [hit] : enabled.slice(0, 2);
  }

  const low = String(text || '').toLowerCase();
  const winLow = String(activeWindowTitle || '').toLowerCase();

  // Generic explicit MCP trigger ("dùng mcp", "gọi mcp", "qua antigravity mcp")
  const explicitGeneric = /(\bmcp\b|antigravity\s+mcp|dùng\s+tool|gọi\s+tool|kiểm tra\s+model\s+đang\s+mở|xem\s+bản\s+vẽ\s+đang\s+mở|đọc\s+file\s+đang\s+mở)/i.test(low);
  const scored = [];

  for (const s of enabled) {
    let score = 0;
    const hint = SERVER_INTENT_HINTS[s.name];
    if (low.includes(s.name.toLowerCase())) score += 10;
    if (hint?.re && hint.re.test(low)) score += 7;
    if (hint?.winRe && winLow && hint.winRe.test(winLow)) {
      // Active window match boosts CAD/3D action verbs like "kiểm tra", "đo", "chụp", "liệt kê", "vẽ", "dựng"
      if (/(kiểm tra|check|đo|chụp|liệt kê|xem|vẽ|dựng|tạo|đổi|tắt|bật|layer|view|model|bản vẽ|diện tích|khối lượng|xuất|export|thông tin|info)/i.test(low)) {
        score += 6;
      } else if (explicitGeneric) {
        score += 5;
      }
    }
    // Check cached custom server tool names/descriptions
    if (s.source === 'custom' && Array.isArray(s.tools)) {
      for (const t of s.tools) {
        if (t.name && low.includes(t.name.toLowerCase())) score += 6;
      }
    }
    if (explicitGeneric && score === 0) score = 2;
    if (score >= 5 || (explicitGeneric && score >= 2)) {
      scored.push({ server: s, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 2).map((x) => x.server);
}

function pickCompactTools(serverMeta, userText, maxTools = 12) {
  const tools = Array.isArray(serverMeta.tools) ? serverMeta.tools : [];
  if (!tools.length) return [];
  const hint = SERVER_INTENT_HINTS[serverMeta.name];
  const coreSet = new Set(hint?.coreTools || []);
  const words = String(userText || '')
    .toLowerCase()
    .split(/[^a-z0-9_àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]+/i)
    .filter((w) => w.length >= 3);

  const ranked = tools.map((t) => {
    let sc = coreSet.has(t.name) ? 5 : 0;
    const hay = `${t.name} ${t.description || ''}`.toLowerCase();
    for (const w of words) {
      if (hay.includes(w)) sc += 2;
    }
    return { t, sc };
  });
  ranked.sort((a, b) => b.sc - a.sc);
  return ranked.slice(0, maxTools).map((x) => x.t);
}

function formatToolCatalog(serverToolsList) {
  const lines = [];
  for (const { server, tools } of serverToolsList) {
    lines.push(`[MCP Server: ${server.name}]`);
    for (const t of tools) {
      const props = t.inputSchema?.properties ? Object.keys(t.inputSchema.properties).slice(0, 6) : [];
      const req = Array.isArray(t.inputSchema?.required) ? t.inputSchema.required : [];
      const argHint = props.length
        ? `(${props.map((k) => (req.includes(k) ? `${k}*` : k)).join(', ')})`
        : '()';
      lines.push(`- ${t.name}${argHint}: ${(t.description || '').slice(0, 110)}`);
    }
  }
  return lines.join('\n');
}

function parseMcpToolCall(replyText) {
  const m = String(replyText || '').match(MCP_TOOL_CALL_RE);
  if (!m) return null;
  try {
    const obj = JSON.parse(m[1]);
    if (obj && typeof obj.server === 'string' && typeof obj.tool === 'string') {
      return {
        server: obj.server.trim(),
        tool: obj.tool.trim(),
        args: obj.args && typeof obj.args === 'object' ? obj.args : {},
      };
    }
  } catch (_) {}
  return null;
}

function stripMcpCallTags(text) {
  return String(text || '').replace(/<<<\s*MCP_CALL[\s\S]*?>>>/gi, '').trim();
}

/**
 * Runs a multi-step Super-Intelligence ReAct loop (up to maxSteps tool calls)
 * using ANY underlying brain callback `askBrainFn(promptStr, stepOpts)`.
 */
async function runSuperAgentLoop({
  userText,
  mcpHub,
  askBrainFn,
  activeWindowTitle = '',
  forcedServer = '',
  lang = 'vi',
  maxSteps = 4,
  onStep = null,
}) {
  const isEn = lang === 'en';
  const servers = selectRelevantServers(userText, mcpHub, { activeWindowTitle, forcedServer });
  if (!servers.length) return { handled: false };

  // Ensure tools are discovered for selected servers (fast cached after first call!)
  if (onStep) {
    onStep({
      phase: 'discover',
      shape: 'scanning',
      statusText: isEn
        ? `Connecting Antigravity MCP (${servers.map((s) => s.name).join(', ')})...`
        : `Đang kết nối Antigravity MCP (${servers.map((s) => s.name).join(', ')})...`,
    });
  }

  const catalogEntries = [];
  for (const s of servers) {
    const tools = await mcpHub.discoverServerTools(s.name, false);
    const compact = pickCompactTools({ ...s, tools }, userText, 12);
    if (compact.length) catalogEntries.push({ server: s, tools: compact });
  }
  if (!catalogEntries.length) {
    if (forcedServer) {
      return {
        handled: true,
        ok: false,
        state: 'alert',
        reply: isEn
          ? `Could not load tools from MCP server **${forcedServer}**. Check that the host app/server is running.`
          : `Chưa nạp được công cụ từ MCP **${forcedServer}**. Hãy kiểm tra phần mềm nền (AutoCAD/SketchUp/Rhino...) đã mở chưa nhé.`,
      };
    }
    return { handled: false };
  }

  const catalogText = formatToolCatalog(catalogEntries);
  const toolProtocol = isEn
    ? `[ANTIGRAVITY SUPER-INTELLIGENCE MCP BRIDGE ACTIVE]
You have live desktop & engineering MCP tools available right now:
${catalogText}

STRICT RULES:
1. If calling a tool gives real verified data or performs the user's request, output ONLY ONE single line in this exact format (no extra markdown around it):
<<<MCP_CALL {"server":"<server_name>","tool":"<tool_name>","args":{}} >>>
2. NEVER delete or overwrite files on drive Z:\\.
3. Once you have enough real tool results, answer the user naturally, concisely, and directly in English (do NOT output <<<MCP_CALL>>> in the final answer).
Active Window: ${activeWindowTitle || 'Desktop'}
User Request: ${userText}`
    : `[KẾT NỐI SIÊU TRÍ TUỆ ANTIGRAVITY MCP ĐANG BẬT]
Bạn đang có quyền gọi trực tiếp các công cụ MCP thật trên máy người dùng:
${catalogText}

NGUYÊN TẮC BẮT BUỘC:
1. Nếu cần đọc dữ liệu thật từ phần mềm (AutoCAD/SketchUp/Rhino/Windows) hoặc thao tác giúp người dùng, CHỈ xuất đúng 1 dòng theo cú pháp sau (không bọc code block, không giải thích dài):
<<<MCP_CALL {"server":"<tên_server>","tool":"<tên_tool>","args":{}} >>>
2. TUYỆT ĐỐI KHÔNG xóa hoặc ghi đè tệp trên ổ Z:\\.
3. Sau khi đã có đủ dữ liệu thật từ công cụ, trả lời người dùng tự nhiên, ngắn gọn, chính xác bằng Tiếng Việt (KHÔNG chứa <<<MCP_CALL>>> ở câu chốt).
Cửa sổ đang mở: ${activeWindowTitle || 'Desktop'}
Yêu cầu người dùng: ${userText}`;

  const trace = [];
  const collectedImages = [];
  let promptForStep = toolProtocol;
  let finalReply = '';

  for (let step = 0; step < maxSteps; step++) {
    const stepRes = await askBrainFn(promptForStep, { isMcpLoop: true, step });
    const rawReply = String(stepRes?.reply || '').trim();
    const call = parseMcpToolCall(rawReply);

    if (!call) {
      finalReply = stripMcpCallTags(rawReply);
      break;
    }

    if (onStep) {
      onStep({
        phase: 'call',
        step: step + 1,
        server: call.server,
        tool: call.tool,
        shape: /screenshot|view|scan/i.test(call.tool) ? 'scanning' : 'calculating',
        statusText: isEn
          ? `⚡ MCP [${step + 1}/${maxSteps}]: ${call.server}.${call.tool}...`
          : `⚡ Đang gọi MCP [${step + 1}/${maxSteps}]: ${call.server}.${call.tool}...`,
      });
    }

    let toolOut;
    try {
      toolOut = await mcpHub.callTool(call.server, call.tool, call.args);
    } catch (err) {
      toolOut = { ok: false, text: `Tool error: ${err.message || String(err)}`, images: [] };
    }

    trace.push({
      server: call.server,
      tool: call.tool,
      ok: Boolean(toolOut.ok),
      blocked: Boolean(toolOut.blocked),
    });
    if (Array.isArray(toolOut.images) && toolOut.images.length) {
      for (const img of toolOut.images) collectedImages.push(img.filePath);
    }

    const obsSnippet = String(toolOut.text || '(empty)').slice(0, 3200);
    const isLast = step === maxSteps - 1;
    promptForStep = isEn
      ? `[MCP RESULT from ${call.server}.${call.tool} | ok=${toolOut.ok}]
${obsSnippet}

${isLast
        ? 'You reached the final step. Summarize the verified result clearly and naturally for the user (NO <<<MCP_CALL>>>).'
        : 'If you need one more tool call to complete the request, output <<<MCP_CALL {...} >>>. Otherwise give your final concise answer directly.'}`
      : `[KẾT QUẢ MCP từ ${call.server}.${call.tool} | ok=${toolOut.ok}]
${obsSnippet}

${isLast
        ? 'Đây là bước cuối. Hãy tổng hợp kết quả thật ngắn gọn, tự nhiên, chính xác cho người dùng (KHÔNG xuất <<<MCP_CALL>>>).'
        : 'Nếu cần thêm 1 bước gọi MCP để hoàn tất, hãy xuất <<<MCP_CALL {...} >>>. Nếu đã đủ thông tin, hãy trả lời chốt thẳng cho người dùng.'}`;
  }

  if (!finalReply && trace.length) {
    finalReply = isEn
      ? `Completed MCP execution (${trace.map((x) => `${x.server}.${x.tool}`).join(' → ')}).`
      : `Đã thực thi xong chuỗi MCP (${trace.map((x) => `${x.server}.${x.tool}`).join(' → ')}).`;
  }

  const traceNote = trace.length
    ? `\n\n_⚡ Antigravity MCP: ${trace.map((t) => `\`${t.server}.${t.tool}\`${t.ok ? '' : ' (lỗi)'}`).join(' → ')}_`
    : '';

  return {
    handled: true,
    ok: Boolean(finalReply),
    state: trace.some((t) => !t.ok) && !trace.some((t) => t.ok) ? 'alert' : 'spark',
    reply: `${finalReply}${traceNote}`,
    images: collectedImages,
    trace,
  };
}

module.exports = {
  parseExplicitCommand,
  selectRelevantServers,
  pickCompactTools,
  parseMcpToolCall,
  stripMcpCallTags,
  runSuperAgentLoop,
};
