// PATEEEZ V1 — Ultra-Fast Antigravity Lifecycle Sync Hook (<15ms, fail-open)
// Forwards Antigravity SessionStart / PreInvocation / PreToolUse / PostToolUse / Stop events
// to live PATEEEZ Neural Link over 127.0.0.1 so expressions & Quantum Fission sync in real time.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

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

function emitOutput(eventName) {
  if (eventName === 'PreToolUse') {
    process.stdout.write('{"decision":"allow"}\n');
  } else if (eventName === 'Stop') {
    process.stdout.write('{"decision":"stop"}\n');
  } else {
    process.stdout.write('{}\n');
  }
}

function postFast(ptr, bodyObj, timeoutMs = 180) {
  return new Promise((resolve) => {
    const body = Buffer.from(JSON.stringify(bodyObj), 'utf8');
    const req = http.request(
      {
        hostname: ptr.host || '127.0.0.1',
        port: Number(ptr.port),
        path: '/hook-event',
        method: 'POST',
        timeout: timeoutMs,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': body.length,
          'x-pateeez-token': String(ptr.token || ''),
        },
      },
      (res) => {
        res.resume();
        res.on('end', () => resolve(true));
      }
    );
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    req.write(body);
    req.end();
  });
}

async function main() {
  let raw = '';
  try {
    raw = fs.readFileSync(0, 'utf8');
  } catch {
    emitOutput('');
    return;
  }

  let input = {};
  try {
    input = raw.trim() ? JSON.parse(raw) : {};
  } catch {
    emitOutput('');
    return;
  }

  const eventName = String(input.hookEventName || '');
  const ptr = readPointer();

  // Fail-open immediately (<5ms) if PATEEEZ is closed or Antigravity Link option is OFF
  if (!ptr || ptr.enabled !== true || ptr.running !== true || !ptr.port || !ptr.token) {
    emitOutput(eventName);
    return;
  }

  const payload = {
    hookEventName: eventName,
    conversationId: input.conversationId || '',
    modelName: input.modelName || '',
    invocationNum: input.invocationNum,
    stepIdx: input.stepIdx,
    toolCall: input.toolCall
      ? {
          name: input.toolCall.name || '',
          args: input.toolCall.args || {},
        }
      : undefined,
    error: input.error || '',
    terminationReason: input.terminationReason || '',
    ls:
      process.env.ANTIGRAVITY_LS_ADDRESS && process.env.ANTIGRAVITY_CSRF_TOKEN
        ? {
            address: process.env.ANTIGRAVITY_LS_ADDRESS,
            csrfToken: process.env.ANTIGRAVITY_CSRF_TOKEN,
            projectId: process.env.ANTIGRAVITY_PROJECT_ID || '',
          }
        : undefined,
  };

  try {
    await postFast(ptr, payload, 180);
  } catch {}

  emitOutput(eventName);
}

main().catch(() => {
  try { process.stdout.write('{}\n'); } catch {}
  process.exit(0);
});
