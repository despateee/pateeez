// PATEEEZ V1 — Native Zero-Dependency Antigravity MCP Server (JSON-RPC 2.0 over stdio)
// Connects Antigravity directly to live PATEEEZ 3D Star Orb over local loopback Neural Link.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const SERVER_INFO = {
  name: 'pateeez-companion-mcp',
  version: '1.0.0',
};

const SERVER_INSTRUCTIONS =
  'PATEEEZ Companion MCP bridges Antigravity with the floating 3D Star Orb desktop companion PATEEEZ V1. ' +
  'Routine thinking/tool/subagent/completion expressions already sync automatically via lifecycle hooks. ' +
  'Use these tools for rich interactive moments: desktop liquid-glass notifications & voice announcements (pateeez_notify), ' +
  'previewing rendered/CAD images inside the 3D sphere (pateeez_show_media), custom emotional expressions (pateeez_express), ' +
  'Quantum Fission squad choreography (pateeez_squad), shared memory updates (pateeez_memory), and live context checks (pateeez_status).';

const TOOLS = [
  {
    name: 'pateeez_status',
    description:
      'Inspect live PATEEEZ desktop companion status: active bot, multi-bot squad, current 3D expression, mood/vitality, active Windows app, Focus/Game mode, and shared memory count.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'pateeez_express',
    description:
      'Set PATEEEZ 3D Star Orb expression or choreographed sequence (50 shapes: sphere, thinking, overthink, compass, painting, calculating, scanning, idea, spark, smile, wink, laugh, smirk, love, cat, uwu_gaze, shy_peek, proud, trophy, alert, sweat, dizzy, angry, tired, logo_gemini, logo_claude, logo_openai, logo_ollama, etc.).',
    inputSchema: {
      type: 'object',
      properties: {
        shape: {
          type: 'string',
          description: 'Primary expression shape ID (e.g. "spark", "compass", "trophy", "love", "thinking", "overthink", "wink", "alert").',
        },
        sequence: {
          type: 'array',
          description: 'Optional multi-step expression sequence [{ shape, ms, burst }].',
          items: {
            type: 'object',
            properties: {
              shape: { type: 'string' },
              ms: { type: 'number' },
              burst: { type: 'boolean' },
            },
            required: ['shape'],
          },
        },
        botId: {
          type: 'string',
          description: 'Optional target bot ID (defaults to primary orb "pateeez-prime").',
        },
        durationMs: {
          type: 'number',
          description: 'How long to hold expression in ms (0 = hold until next change, default 4500).',
        },
        burst: {
          type: 'boolean',
          description: 'Trigger sparkling star burst transition.',
        },
        sfx: {
          type: 'string',
          description: 'Optional subtle chime: "summon", "done", "alert", "fission", "fusion", or "".',
        },
      },
    },
  },
  {
    name: 'pateeez_notify',
    description:
      'Display a VisionOS Liquid Glass speech bubble beside the PATEEEZ orb (with optional Vietnamese/English TTS voice & matching expression). Automatically respects Focus/Gaming Stealth.',
    inputSchema: {
      type: 'object',
      properties: {
        text: {
          type: 'string',
          description: 'Concise message to show/speak to the user.',
        },
        shape: {
          type: 'string',
          description: 'Matching 3D expression shape (default "spark").',
        },
        badge: {
          type: 'string',
          description: 'Short uppercase header badge (default "ANTIGRAVITY · PATEEEZ").',
        },
        speak: {
          type: 'boolean',
          description: 'Speak the message aloud via PATEEEZ TTS voice (default false).',
        },
        compact: {
          type: 'boolean',
          description: 'Use sleek compact whisper style (default true).',
        },
        url: {
          type: 'string',
          description: 'Optional clickable URL or local file link.',
        },
        durationMs: {
          type: 'number',
          description: 'Auto-dismiss duration in ms (default 10000).',
        },
        botId: {
          type: 'string',
          description: 'Optional bot ID to anchor bubble beside.',
        },
      },
      required: ['text'],
    },
  },
  {
    name: 'pateeez_show_media',
    description:
      'Expand the PATEEEZ 3D Star Orb into a floating spherical preview gallery for local images (renders, CAD exports, screenshots, diagrams).',
    inputSchema: {
      type: 'object',
      properties: {
        filePaths: {
          type: 'array',
          items: { type: 'string' },
          description: 'Absolute paths to local PNG/JPG/WEBP images to display inside the orb.',
        },
        caption: {
          type: 'string',
          description: 'Optional short whisper caption shown alongside the orb gallery.',
        },
      },
      required: ['filePaths'],
    },
  },
  {
    name: 'pateeez_squad',
    description:
      'Control PATEEEZ Multi-Bot Squad & Quantum Fission effects: split companion orbs out of Prime orb, recall/fuse them back, or fire a starlight data beam.',
    inputSchema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['fission_split', 'fission_recall', 'beam', 'status'],
          description: 'Squad choreography action to perform.',
        },
        botId: {
          type: 'string',
          description: 'Optional specific companion bot ID or name.',
        },
        showLogo: {
          type: 'boolean',
          description: 'Show brand logo expression after fission split.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'pateeez_memory',
    description:
      'Read or append persistent facts in PATEEEZ shared Memory Vault (Memory/USER_MEMORY.md) so Antigravity and PATEEEZ remember user preferences together.',
    inputSchema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['read', 'add'],
          description: 'Read current memory bullets or add a new concise fact.',
        },
        fact: {
          type: 'string',
          description: 'Concise fact to remember when action="add".',
        },
      },
      required: ['action'],
    },
  },
];

function readPointer() {
  const candidates = [
    path.join(os.homedir(), '.gemini', 'config', 'pateeez_link.json'),
    path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'PATEEEZ', 'antigravity_link.json'),
  ];
  for (const fp of candidates) {
    try {
      if (!fs.existsSync(fp)) continue;
      const obj = JSON.parse(fs.readFileSync(fp, 'utf8'));
      if (obj && typeof obj === 'object') return obj;
    } catch {}
  }
  return null;
}

function requestLivePateeez(method, urlPath, bodyObj = null, timeoutMs = 8000) {
  return new Promise((resolve) => {
    const ptr = readPointer();
    if (!ptr || ptr.enabled !== true || ptr.running !== true || !ptr.port || !ptr.token) {
      return resolve({
        ok: false,
        offline: true,
        error:
          'PATEEEZ chưa chạy hoặc tùy chọn "Antigravity Neural Link" đang TẮT trong Cài đặt PATEEEZ. Hãy mở PATEEEZ V1 và bật kết nối Antigravity.',
      });
    }

    const body = bodyObj ? Buffer.from(JSON.stringify(bodyObj), 'utf8') : null;
    const headers = { 'x-pateeez-token': String(ptr.token) };
    if (body) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = body.length;
    }

    const req = http.request(
      {
        hostname: ptr.host || '127.0.0.1',
        port: Number(ptr.port),
        path: urlPath,
        method,
        timeout: timeoutMs,
        headers,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
            resolve(parsed);
          } catch (e) {
            resolve({ ok: false, error: `Invalid JSON from PATEEEZ (${e.message})` });
          }
        });
      }
    );
    req.on('error', (err) => {
      resolve({
        ok: false,
        offline: true,
        error: `Không kết nối được PATEEEZ tại 127.0.0.1:${ptr.port} (${err.code || err.message}). Hãy kiểm tra PATEEEZ V1 đang chạy.`,
      });
    });
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, error: 'PATEEEZ local bridge timed out.' });
    });
    if (body) req.write(body);
    req.end();
  });
}

async function callTool(name, args = {}) {
  if (name === 'pateeez_status') {
    const res = await requestLivePateeez('GET', '/health');
    return {
      isError: !res.ok,
      content: [{ type: 'text', text: JSON.stringify(res, null, 2) }],
    };
  }

  const actionMap = {
    pateeez_express: 'express',
    pateeez_notify: 'notify',
    pateeez_show_media: 'show_media',
    pateeez_squad: 'squad',
    pateeez_memory: 'memory',
  };
  const action = actionMap[name];
  if (!action) {
    return {
      isError: true,
      content: [{ type: 'text', text: `Unknown tool: ${name}` }],
    };
  }

  const res = await requestLivePateeez('POST', '/mcp-action', { action, args: args || {} });
  return {
    isError: !res.ok,
    content: [{ type: 'text', text: JSON.stringify(res, null, 2) }],
  };
}

// --- Dual-Framing JSON-RPC 2.0 stdio transport (NDJSON + Content-Length compatible) ---
let useContentLength = false;
let recvBuf = Buffer.alloc(0);

function sendMessage(msg) {
  const json = JSON.stringify(msg);
  if (useContentLength) {
    const len = Buffer.byteLength(json, 'utf8');
    process.stdout.write(`Content-Length: ${len}\r\n\r\n${json}`, 'utf8');
  } else {
    process.stdout.write(`${json}\n`, 'utf8');
  }
}

async function handleRequest(msg) {
  if (!msg || typeof msg !== 'object') return;
  const { id, method, params } = msg;

  // Notifications (no id) require no response
  if (id === undefined || id === null) return;

  try {
    if (method === 'initialize') {
      return sendMessage({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: params?.protocolVersion || '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
          instructions: SERVER_INSTRUCTIONS,
        },
      });
    }

    if (method === 'ping') {
      return sendMessage({ jsonrpc: '2.0', id, result: {} });
    }

    if (method === 'tools/list') {
      return sendMessage({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    }

    if (method === 'tools/call') {
      const result = await callTool(String(params?.name || ''), params?.arguments || {});
      return sendMessage({ jsonrpc: '2.0', id, result });
    }

    if (method === 'resources/list') {
      return sendMessage({ jsonrpc: '2.0', id, result: { resources: [] } });
    }

    if (method === 'prompts/list') {
      return sendMessage({ jsonrpc: '2.0', id, result: { prompts: [] } });
    }

    return sendMessage({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  } catch (err) {
    return sendMessage({
      jsonrpc: '2.0',
      id,
      error: { code: -32603, message: err?.message || String(err) },
    });
  }
}

process.stdin.on('data', (chunk) => {
  recvBuf = Buffer.concat([recvBuf, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)]);
  while (recvBuf.length > 0) {
    let lead = 0;
    while (lead < recvBuf.length && (recvBuf[lead] === 0x0d || recvBuf[lead] === 0x0a || recvBuf[lead] === 0x20 || recvBuf[lead] === 0x09)) {
      lead++;
    }
    if (lead > 0) recvBuf = recvBuf.slice(lead);
    if (recvBuf.length === 0) break;

    // LSP Content-Length framing
    if (recvBuf.slice(0, 15).toString('ascii').toLowerCase() === 'content-length:') {
      useContentLength = true;
      const crlf = recvBuf.indexOf('\r\n\r\n');
      const lf = recvBuf.indexOf('\n\n');
      const hdrEnd = crlf >= 0 ? crlf : lf;
      const sepLen = crlf >= 0 ? 4 : 2;
      if (hdrEnd < 0) break;
      const hdr = recvBuf.slice(0, hdrEnd).toString('ascii');
      const m = hdr.match(/content-length\s*:\s*(\d+)/i);
      const bodyLen = m ? parseInt(m[1], 10) : 0;
      const bodyStart = hdrEnd + sepLen;
      if (recvBuf.length < bodyStart + bodyLen) break;
      const str = recvBuf.slice(bodyStart, bodyStart + bodyLen).toString('utf8');
      recvBuf = recvBuf.slice(bodyStart + bodyLen);
      try { handleRequest(JSON.parse(str)); } catch {}
      continue;
    }

    // Standard MCP NDJSON framing
    const nl = recvBuf.indexOf(0x0a);
    if (nl < 0) break;
    const line = recvBuf.slice(0, nl).toString('utf8').trim();
    recvBuf = recvBuf.slice(nl + 1);
    if (line) {
      try { handleRequest(JSON.parse(line)); } catch {}
    }
  }
});

process.stdin.resume();
