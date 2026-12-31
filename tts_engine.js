/* PATEEEZ Neural Vietnamese TTS Engine — Zero-dependency Edge Neural TTS V2 + Instant Google TTS Fallback */
const crypto = require('crypto');
const https = require('https');

const WIN_EPOCH = 11644473600;
const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const CHROMIUM_FULL_VERSION = '143.0.3650.75';
const CHROMIUM_MAJOR_VERSION = '143';
const SEC_MS_GEC_VERSION = `2-${CHROMIUM_FULL_VERSION}`;

const TTS_VOICES = [
  // --- GIỌNG TIẾNG VIỆT BẢN ĐỊA SIÊU NHANH (<0.3s · Google TTS + Pitch/Rate Character Modes) ---
  { id: 'gtts_vi', label: '🇻🇳 Việt · Nữ chuẩn (Siêu nhanh)', labelEn: '🇻🇳 Vietnamese · Crisp Female (Fast)', engine: 'gtts', voice: 'vi', playbackRate: 1.04, preservesPitch: true, lang: 'vi', gender: 'female' },
  { id: 'gtts_vi_bua', label: '🇻🇳 Việt · Lanh lợi Bựa duyên', labelEn: '🇻🇳 Vietnamese · Witty Fast Female', engine: 'gtts', voice: 'vi', playbackRate: 1.18, preservesPitch: true, lang: 'vi', gender: 'female' },
  { id: 'gtts_vi_cute', label: '🇻🇳 Việt · Dễ thương Chibi (Cao trong)', labelEn: '🇻🇳 Vietnamese · Cute Bright Chibi', engine: 'gtts', voice: 'vi', playbackRate: 1.14, preservesPitch: false, lang: 'vi', gender: 'female' },
  { id: 'gtts_vi_chill', label: '🇻🇳 Việt · Trầm ấm Đêm khuya (Chill)', labelEn: '🇻🇳 Vietnamese · Warm Low-Key Chill', engine: 'gtts', voice: 'vi', playbackRate: 0.90, preservesPitch: false, lang: 'vi', gender: 'female' },

  // --- GIỌNG AI NEURAL SONG NGỮ VIỆT / ANH (100% Verified Live Microsoft Edge Neural) ---
  { id: 'emma_multi', label: '🇻🇳🇬🇧 Emma · Nữ AI Tự nhiên (Việt/Anh)', labelEn: '🇺🇸 Emma · Neural Natural Female (VI/EN)', engine: 'edge', voice: 'Microsoft Server Speech Text to Speech Voice (en-US, EmmaMultilingualNeural)', rate: '+5%', pitch: '+0Hz', lang: 'multi', gender: 'female', fastTimeoutMs: 4200, fallbackId: 'ava_chill' },
  { id: 'emma_cute', label: '🇻🇳🇬🇧 Emma · Nữ AI Tươi vui (GenZ)', labelEn: '🇺🇸 Emma · Neural Upbeat GenZ (VI/EN)', engine: 'edge', voice: 'Microsoft Server Speech Text to Speech Voice (en-US, EmmaMultilingualNeural)', rate: '+10%', pitch: '+14Hz', lang: 'multi', gender: 'female', fastTimeoutMs: 4200, fallbackId: 'emma_multi' },
  { id: 'ava_chill', label: '🇻🇳🇬🇧 Ava · Nữ AI Dịu dàng (Ấm áp)', labelEn: '🇺🇸 Ava · Neural Gentle Female (VI/EN)', engine: 'edge', voice: 'Microsoft Server Speech Text to Speech Voice (en-US, AvaMultilingualNeural)', rate: '-3%', pitch: '-4Hz', lang: 'multi', gender: 'female', fastTimeoutMs: 4200, fallbackId: 'emma_multi' },
  { id: 'brian_multi', label: '🇻🇳🇬🇧 Brian · Nam AI Trầm ấm (JARVIS)', labelEn: '🇺🇸 Brian · Neural Deep Male JARVIS (VI/EN)', engine: 'edge', voice: 'Microsoft Server Speech Text to Speech Voice (en-US, BrianMultilingualNeural)', rate: '+3%', pitch: '-8Hz', lang: 'multi', gender: 'male', fastTimeoutMs: 4200, fallbackId: 'william_bua' },
  { id: 'william_bua', label: '🇻🇳🇬🇧 William · Nam AI Năng động (Việt/Anh)', labelEn: '🇦🇺 William · Neural Lively Male (VI/EN)', engine: 'edge', voice: 'Microsoft Server Speech Text to Speech Voice (en-AU, WilliamMultilingualNeural)', rate: '+12%', pitch: '+4Hz', lang: 'multi', gender: 'male', fastTimeoutMs: 5200, fallbackId: 'brian_multi' },

  // --- GIỌNG TIẾNG ANH GỐC SIÊU NHANH ---
  { id: 'gtts_en', label: '🇬🇧 English · Chuẩn Anh-Mỹ (Siêu nhanh)', labelEn: '🇬🇧 English · Crisp Native (Ultra-Fast)', engine: 'gtts', voice: 'en', playbackRate: 1.04, preservesPitch: true, lang: 'en', gender: 'female' },
];

// Remap legacy/removed non-VI/EN voice IDs cleanly to verified Vietnamese & English voices
const LEGACY_VOICE_ALIAS = {
  hoaimy: 'gtts_vi',
  namminh: 'brian_multi',
  gtts_vi_fast: 'gtts_vi_bua',
  vivienne_multi: 'emma_multi',
  seraphina_multi: 'ava_chill',
  ava_multi: 'ava_chill',
  florian_multi: 'brian_multi',
  remy_multi: 'william_bua',
};

const SHA256_INITIAL = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
const SHA256_STATE = [0xfd9fbea2, 0x91243ce7, 0xbe499094, 0xcd2e1e0a, 0x6c006f49, 0x04bd35ab, 0xfeb0a7e4, 0x03effbd2];
const SHA256_SCHEDULE = [0xeb24bf9e, 0x1558691f, 0xa0c09ee2, 0x0cfa32ba, 0xa622ee8c, 0xd1dd9491, 0xc0dd25a0, 0xf9e70ab6, 0xf0c31573, 0x7058ce4e, 0x7188e606, 0x00e5ab33, 0xd258b060, 0x72766564];
const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];
const SHA256_ADJ = 0xc9dc06a7;
const SHA256_BLOCK_K = [...SHA256_K.slice(0, 14), SHA256_ADJ, ...SHA256_K.slice(15)];
const CS64_COEFF = [
  [0xe82e91b1, 0xb32700d0], [0x44de24c6, 0x88dff51d], [0x3beb65bc, 0x29514038], [0xc89c5933, 0xb328cbdf],
  [0x8d1ec211, 0xd405b4d5], [0x314ef5d5, 0x26e55f3c], [0xe92491b1, 0x607801c6], [0xf0a5b9d5, 0x82b2c1fb],
  [0x06064cf3, 0xfa51a3da], [0xda79fa60, 0x207cc464], [0xbed20560, 0x3c3c74f3], [0x89f9c9f8, 0xd2d14b61],
  [0x35fa38c6, 0xbb04a2c1], [0xcb49e3c6, 0xc5626167],
];

const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;
const rol16 = (x) => ((x << 16) | (x >>> 16)) >>> 0;
const sigma0 = (v) => (rotr(v, 7) ^ rotr(v, 18) ^ (v >>> 3)) >>> 0;
const sigma1 = (v) => (rotr(v, 17) ^ rotr(v, 19) ^ (v >>> 10)) >>> 0;

function expandSchedule(w, start = 16) {
  for (let i = start; i < 64; i++) w[i] = (sigma1(w[i - 2]) + w[i - 7] + sigma0(w[i - 15]) + w[i - 16]) >>> 0;
}

function shaRounds(st, w, first = 0) {
  let [a, b, c, d, e, f, g, h] = st;
  const K = first === 14 ? SHA256_BLOCK_K : SHA256_K;
  for (let i = first; i < 64; i++) {
    const t1 = (h + ((rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0) + ((g ^ (e & (f ^ g))) >>> 0) + K[i] + w[i]) >>> 0;
    const t2 = (((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0) + (((a & b) | (c & (a | b))) >>> 0)) >>> 0;
    h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
  }
  return [a, b, c, d, e, f, g, h];
}

function sha256V2Digest(data) {
  const w0 = new Array(64).fill(0);
  w0[14] = (data[0] << 16) | (data[1] << 8) | data[2];
  w0[15] = data.readUInt32BE(3);
  for (let i = 16; i < 30; i++) {
    let val = SHA256_SCHEDULE[i - 16];
    if (i - 2 >= 14) val = (val + (i === 16 ? (sigma1(w0[i - 2]) ^ 0x000b92c0) >>> 0 : sigma1(w0[i - 2]))) >>> 0;
    if (i - 7 >= 14) val = (val + w0[i - 7]) >>> 0;
    if (i - 15 >= 14) val = (val + (i === 29 ? (sigma0(w0[i - 15]) ^ 0x059c0b80) >>> 0 : sigma0(w0[i - 15]))) >>> 0;
    w0[i] = val >>> 0;
  }
  w0[30] = (sigma1(w0[28]) + w0[23] + sigma0(w0[15]) + w0[14] + SHA256_ADJ - SHA256_K[14]) >>> 0;
  expandSchedule(w0, 31);
  const wrk0 = shaRounds(SHA256_STATE, w0, 14);
  let state = SHA256_INITIAL.map((x, i) => (x + wrk0[i]) >>> 0);
  const totalLen = 57 + data.length;
  const rem = data.subarray(7);
  const padZeros = ((55 - totalLen) % 64 + 64) % 64;
  const padded = Buffer.alloc(rem.length + 1 + padZeros + 8);
  rem.copy(padded, 0);
  padded[rem.length] = 0x80;
  padded.writeBigUInt64BE(BigInt(totalLen) * 8n, rem.length + 1 + padZeros);
  for (let off = 0; off < padded.length; off += 64) {
    const w = new Array(64);
    for (let i = 0; i < 16; i++) w[i] = padded.readUInt32BE(off + i * 4);
    expandSchedule(w, 16);
    const wrk = shaRounds(state, w, 0);
    state = state.map((x, i) => (x + wrk[i]) >>> 0);
  }
  const out = Buffer.alloc(32);
  for (let i = 0; i < 8; i++) out.writeUInt32BE(state[i], i * 4);
  return out;
}

function cs64Digest(data, digest) {
  const keyA = (digest.readUInt32LE(0) | 1) >>> 0;
  const keyB = (digest.readUInt32LE(4) | 1) >>> 0;
  const f0 = Math.imul(keyA, 0x82893933) >>> 0;
  const f1 = Math.imul(keyB, 0x82893933) >>> 0;
  const terms = CS64_COEFF.map(([c], i) => Math.imul(c, i % 2 === 0 ? f0 : f1) >>> 0);
  const offsets = CS64_COEFF.map(([, o]) => o >>> 0);
  const prefixed = Buffer.concat([Buffer.from([0]), data]);
  const padLen = (4 - (prefixed.length % 4)) % 4;
  const buf = padLen ? Buffer.concat([prefixed, Buffer.alloc(padLen)]) : prefixed;
  const words = [];
  for (let i = 0; i < buf.length; i += 4) words.push(buf.readUInt32LE(i));
  if (words.length % 2 === 1) words.push(0);
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    let term = Math.imul(w, i % 2 === 0 ? keyA : keyB) >>> 0;
    let offset = Math.imul(rol16(w), i % 2 === 0 ? 0xef0569fb : 0xc31713db) >>> 0;
    if (i === 0) {
      term = (term + Math.imul(0xf2f90b1a, f0)) >>> 0;
      offset = (offset + 0x0b1a0000) >>> 0;
    }
    terms.push(term);
    offsets.push(offset);
  }
  let swapAcc = 0;
  let swapLast = 0;
  let state = 0;
  let acc = 0;
  for (let i = 0; i < terms.length; i += 2) {
    const x = terms[i];
    const y = terms[i + 1];
    let t = rol16((offsets[i] + x) >>> 0);
    let q = Math.imul(t, 0x76f50f34) >>> 0;
    swapAcc = (swapAcc + ((Math.imul(rol16(q), 0xc3efea97) + q) >>> 0)) >>> 0;
    t = rol16((offsets[i + 1] + y) >>> 0);
    q = Math.imul(t, 0x1881ce3c) >>> 0;
    swapLast = (Math.imul(rol16(q), 0x35bd1ec9) + q) >>> 0;
    swapAcc = (swapAcc + swapLast) >>> 0;
    state = (Math.imul(state, keyA) + x) >>> 0;
    state = Math.imul(rol16(state), 0xcf98b111) >>> 0;
    state = Math.imul(rol16(state), 0x87085b9f) >>> 0;
    state = Math.imul(rol16(state), 0x12ceb96d) >>> 0;
    state = Math.imul(rol16(state), 0x257e1d83) >>> 0;
    acc = (acc + state) >>> 0;
    t = (Math.imul(state, keyB) + y) >>> 0;
    t = Math.imul(rol16(t), 0xa27416f5) >>> 0;
    t = Math.imul(rol16(t), 0xd38396ff) >>> 0;
    state = Math.imul(rol16(Math.imul(rol16(t), 0x7c932b89) >>> 0), 0xbfa49f69) >>> 0;
    acc = (acc + state) >>> 0;
  }
  const out = Buffer.alloc(8);
  out.writeUInt32LE((swapLast ^ state) >>> 0, 0);
  out.writeUInt32LE((swapAcc ^ acc) >>> 0, 4);
  return out.toString('hex').toUpperCase();
}

let clockSkewSec = 0;
let cachedGecBucket = 0;
let cachedGecToken = '';

function generateSecMsGecV2() {
  let ticks = Math.floor(Date.now() / 1000 + clockSkewSec) + WIN_EPOCH;
  ticks -= ticks % 300;
  if (ticks === cachedGecBucket && cachedGecToken) return cachedGecToken;
  const data = Buffer.from(`${ticks}0000000${TRUSTED_CLIENT_TOKEN}`, 'ascii');
  const digest = sha256V2Digest(data);
  cachedGecBucket = ticks;
  cachedGecToken = `${cs64Digest(data, digest)}-${digest.toString('hex').toUpperCase()}`;
  return cachedGecToken;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function edgeDateStr() {
  const d = new Date(Date.now() + clockSkewSec * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${DAYS[d.getUTCDay()]} ${MONTHS[d.getUTCMonth()]} ${p(d.getUTCDate())} ${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} GMT+0000 (Coordinated Universal Time)`;
}

function escapeXml(s) {
  return String(s || '')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function synthEdgeOnce(voiceCfg, text, timeoutMs = 2800) {
  return new Promise((resolve) => {
    const secMsGec = generateSecMsGecV2();
    const connId = crypto.randomUUID().replace(/-/g, '');
    const muid = crypto.randomBytes(16).toString('hex').toUpperCase();
    const reqPath = `/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TRUSTED_CLIENT_TOKEN}&ConnectionId=${connId}&Sec-MS-GEC=${secMsGec}&Sec-MS-GEC-Version=${SEC_MS_GEC_VERSION}`;
    let done = false;
    let sock = null;
    const finish = (res) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (sock) try { sock.destroy(); } catch (_) {}
      resolve(res);
    };
    const req = https.request({
      host: 'speech.platform.bing.com',
      port: 443,
      family: 4,
      agent: false,
      path: reqPath,
      headers: {
        Connection: 'Upgrade',
        Upgrade: 'websocket',
        'Sec-WebSocket-Version': '13',
        'Sec-WebSocket-Key': crypto.randomBytes(16).toString('base64'),
        Pragma: 'no-cache',
        'Cache-Control': 'no-cache',
        Origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
        Cookie: `muid=${muid};`,
        'Accept-Language': 'en-US,en;q=0.9',
        'User-Agent': `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROMIUM_MAJOR_VERSION}.0.0.0 Safari/537.36 Edg/${CHROMIUM_MAJOR_VERSION}.0.0.0`,
      },
    });
    const timer = setTimeout(() => {
      try { req.destroy(); } catch (_) {}
      finish({ ok: false, err: 'timeout' });
    }, timeoutMs);

    req.on('response', (res) => {
      if (res.statusCode === 403 && res.headers?.date) {
        const srv = Date.parse(res.headers.date);
        if (Number.isFinite(srv)) {
          clockSkewSec = Math.round((srv - Date.now()) / 1000);
          cachedGecBucket = 0;
        }
      }
      finish({ ok: false, err: `http_${res.statusCode}` });
    });

    req.on('upgrade', (_res, socket, head) => {
      sock = socket;
      socket.setNoDelay(true);
      const sendText = (str) => {
        const payload = Buffer.from(str, 'utf8');
        const mask = crypto.randomBytes(4);
        let hdr;
        if (payload.length < 126) {
          hdr = Buffer.alloc(2);
          hdr[0] = 0x81;
          hdr[1] = 0x80 | payload.length;
        } else if (payload.length < 65536) {
          hdr = Buffer.alloc(4);
          hdr[0] = 0x81;
          hdr[1] = 0x80 | 126;
          hdr.writeUInt16BE(payload.length, 2);
        } else {
          hdr = Buffer.alloc(10);
          hdr[0] = 0x81;
          hdr[1] = 0x80 | 127;
          hdr.writeBigUInt64BE(BigInt(payload.length), 2);
        }
        const masked = Buffer.alloc(payload.length);
        for (let i = 0; i < payload.length; i++) masked[i] = payload[i] ^ mask[i & 3];
        socket.write(Buffer.concat([hdr, mask, masked]));
      };

      const reqId = crypto.randomUUID().replace(/-/g, '');
      const ts = edgeDateStr();
      sendText(
        `X-Timestamp:${ts}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n` +
        `{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"true","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n`
      );
      sendText(
        `X-RequestId:${reqId}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${ts}Z\r\nPath:ssml\r\n\r\n` +
        `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>` +
        `<voice name='${voiceCfg.voice}'><prosody pitch='${voiceCfg.pitch || '+0Hz'}' rate='${voiceCfg.rate || '+6%'}' volume='+0%'>${escapeXml(text)}</prosody></voice></speak>`
      );

      let buf = head.length ? Buffer.from(head) : Buffer.alloc(0);
      const chunks = [];
      const parse = () => {
        while (buf.length >= 2) {
          const opcode = buf[0] & 0x0f;
          let len = buf[1] & 0x7f;
          let off = 2;
          if (len === 126) {
            if (buf.length < 4) return;
            len = buf.readUInt16BE(2);
            off = 4;
          } else if (len === 127) {
            if (buf.length < 10) return;
            len = Number(buf.readBigUInt64BE(2));
            off = 10;
          }
          if (buf.length < off + len) return;
          const payload = buf.subarray(off, off + len);
          buf = buf.subarray(off + len);
          if (opcode === 1 && payload.toString('utf8').includes('Path:turn.end')) {
            const audio = Buffer.concat(chunks);
            return finish(audio.length > 100 ? { ok: true, buffer: audio } : { ok: false, err: 'empty' });
          }
          if (opcode === 2 && payload.length > 2) {
            const hdrLen = payload.readUInt16BE(0);
            const audioPart = payload.subarray(2 + hdrLen);
            if (audioPart.length) chunks.push(audioPart);
          } else if (opcode === 8) {
            const audio = Buffer.concat(chunks);
            return finish(audio.length > 100 ? { ok: true, buffer: audio } : { ok: false, err: 'closed' });
          }
        }
      };
      socket.on('data', (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        parse();
      });
      socket.on('error', (e) => finish({ ok: false, err: e.message }));
      socket.on('close', () => {
        const audio = Buffer.concat(chunks);
        finish(audio.length > 100 ? { ok: true, buffer: audio } : { ok: false, err: 'closed' });
      });
    });

    req.on('error', (e) => finish({ ok: false, err: e.message }));
    req.end();
  });
}

async function synthGoogleTts(text, lang = 'vi') {
  const tl = String(lang || 'vi').toLowerCase().startsWith('en') ? 'en' : 'vi';
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${tl}&client=tw-ob&q=${encodeURIComponent(text.slice(0, 200))}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3500);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
    });
    if (!res.ok) return { ok: false, err: `gtts_${res.status}` };
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 100 ? { ok: true, buffer: buf } : { ok: false, err: 'gtts_empty' };
  } catch (err) {
    return { ok: false, err: err?.message || 'gtts_err' };
  } finally {
    clearTimeout(timer);
  }
}

const audioCache = new Map();
function cacheSet(key, val) {
  if (audioCache.size >= 36) {
    const oldest = audioCache.keys().next().value;
    audioCache.delete(oldest);
  }
  audioCache.set(key, val);
}

async function synthesizeSpeech({ text = '', voiceId = 'gtts_vi', lang = 'vi' } = {}) {
  const clean = String(text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*_`#~|<>[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);
  if (!clean) return { ok: false, error: 'empty' };

  const wantEn = String(lang || '').toLowerCase().startsWith('en') &&
    !/[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i.test(clean);

  const resolvedId = LEGACY_VOICE_ALIAS[voiceId] || voiceId;
  let preset = TTS_VOICES.find((v) => v.id === resolvedId) || TTS_VOICES[0];
  if (wantEn && preset.lang === 'vi' && preset.engine === 'edge') {
    preset = TTS_VOICES.find((v) => v.id === 'emma_multi') || preset;
  }

  const cacheKey = `${preset.id}|${wantEn ? 'en' : 'vi'}|${clean}`;
  const cached = audioCache.get(cacheKey);
  const preserveP = preset.preservesPitch !== false;
  if (cached) return { ok: true, dataUrl: cached, playbackRate: preset.playbackRate || 1.0, preservesPitch: preserveP, engine: 'cache', voiceId: preset.id };

  if (preset.engine === 'gtts') {
    const gLang = preset.voice === 'en' ? 'en' : (wantEn ? 'en' : 'vi');
    const g = await synthGoogleTts(clean, gLang);
    if (g.ok) {
      const dataUrl = `data:audio/mpeg;base64,${g.buffer.toString('base64')}`;
      cacheSet(cacheKey, dataUrl);
      return { ok: true, dataUrl, playbackRate: preset.playbackRate || 1.0, preservesPitch: preserveP, engine: 'gtts', voiceId: preset.id };
    }
    return { ok: false, error: g.err };
  }

  // Verified Multilingual Neural voices: allow full cold TLS handshake (4.2s; warm runs take ~0.6-1.0s)
  const res = await synthEdgeOnce(preset, clean, preset.fastTimeoutMs || 4200);
  if (res.ok && res.buffer) {
    const dataUrl = `data:audio/mpeg;base64,${res.buffer.toString('base64')}`;
    cacheSet(cacheKey, dataUrl);
    return { ok: true, dataUrl, playbackRate: 1.0, preservesPitch: true, engine: 'edge', voiceId: preset.id };
  }

  // Keep voice gender when falling back (e.g. Florian -> Remy male, Vivienne -> Emma female)
  if (preset.fallbackId && preset.fallbackId !== 'gtts_vi') {
    const fbPreset = TTS_VOICES.find((v) => v.id === preset.fallbackId);
    if (fbPreset && fbPreset.engine === 'edge') {
      const r2 = await synthEdgeOnce(fbPreset, clean, 3600);
      if (r2.ok && r2.buffer) {
        const dataUrl = `data:audio/mpeg;base64,${r2.buffer.toString('base64')}`;
        cacheSet(cacheKey, dataUrl);
        return { ok: true, dataUrl, playbackRate: 1.0, preservesPitch: true, engine: 'edge_fallback', voiceId: fbPreset.id };
      }
    }
  }

  // Instant rock-solid fallback to Google TTS (~150-350ms)
  const fb = await synthGoogleTts(clean, wantEn ? 'en' : 'vi');
  if (fb.ok && fb.buffer) {
    const dataUrl = `data:audio/mpeg;base64,${fb.buffer.toString('base64')}`;
    cacheSet(cacheKey, dataUrl);
    return { ok: true, dataUrl, playbackRate: 1.04, engine: 'gtts_fallback', voiceId: preset.id };
  }
  return { ok: false, error: fb.err || 'tts_failed' };
}

module.exports = {
  TTS_VOICES,
  LEGACY_VOICE_ALIAS,
  synthesizeSpeech,
};
