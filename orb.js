/* PATEEEZ V1 Visual Ultra — WebGL2 "Astra 2.0" 1,680-Star Engine + Unified Astra/EVE Faces + Edge Crescent + Media 3D Parallax */
(() => {
  const urlParams = new URLSearchParams(window.location.search || '');
  const BOT_ID = urlParams.get('botId') || 'pateeez-prime';
  const IS_LITE = urlParams.get('lite') === '1';

  const stage = document.getElementById('orb-stage');
  const glCanvas = document.getElementById('orb-gl');
  const canvas = document.getElementById('orb-canvas');
  const ctx = canvas.getContext('2d');
  const glRenderer = glCanvas && window.AstraGLRenderer ? new window.AstraGLRenderer(glCanvas, IS_LITE ? 960 : 1720, IS_LITE ? 520 : 900) : null;
  const botNameTag = document.getElementById('bot-name-tag');
  const botNameTxt = document.getElementById('bot-name-txt');
  const bloomFlash = document.getElementById('bloom-flash');
  const mediaSphere = document.getElementById('media-sphere');
  const mediaImg = document.getElementById('media-img');
  const mediaBar = document.getElementById('media-bar');
  const mbNav = document.getElementById('mb-nav');
  const mbCount = document.getElementById('mb-count');
  const mbPrev = document.getElementById('mb-prev');
  const mbNext = document.getElementById('mb-next');
  const mbFit = document.getElementById('mb-fit');
  const mbOpen = document.getElementById('mb-open');
  const mbSave = document.getElementById('mb-save');
  const mbClose = document.getElementById('mb-close');

  let W = 400;
  let H = 400;
  let CX = W / 2;
  let CY = H / 2;
  const N = 240;
  const DUST_N = IS_LITE ? 180 : 480;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  let botDisplayName = '';
  let showHoverTag = IS_LITE;
  let pinBadge = false;
  let hoverTagTimer = null;

  let mediaMode = false;
  let mediaImages = [];
  let mediaIndex = 0;
  let mediaClosing = false;

  function syncCanvasResolution(isMedia) {
    const target = isMedia ? 840 : 400;
    if (canvas.width !== target || canvas.height !== target) {
      canvas.width = target;
      canvas.height = target;
      if (glCanvas) {
        glCanvas.width = target;
        glCanvas.height = target;
      }
      W = target;
      H = target;
      CX = W / 2;
      CY = H / 2;
    }
  }

  let paletteKey = 'ice';
  let orbSkin = 'astra'; // 'astra' | 'prism' | 'jarvis' | 'nebula' | 'hextech'
  let customRgb = '125, 211, 252';
  let currentLang = 'vi';
  let avatarForm = 'astra'; // 'astra' | 'saturn' | 'prism' | 'atom' | 'lotus' | 'jarvis' | 'quantum' | 'fireflies'
  let lightSurfaceTarget = 0;
  let lightSurfaceSmooth = 0;
  let bgRgbTarget = [0.06, 0.08, 0.14];
  let bgRgbSmooth = [0.06, 0.08, 0.14];
  let dockTarget = 0;
  let dockMix = 0;
  let morphSwirl = 0;
  let shapeChangedAt = 0;
  let orbPaused = false;
  let fissionState = null;
  const dropHint = document.getElementById('drop-hint');

  function syncOrbLangUI() {
    const en = currentLang === 'en';
    if (dropHint) dropHint.textContent = en ? '✦ Drop files into Star Orb' : '✦ Thả tệp vào chòm sao';
    if (mbFit) mbFit.textContent = mediaSphere.classList.contains('contain-mode')
      ? (en ? 'Sphere' : 'Bóng tròn')
      : (en ? 'Fit Frame' : 'Đủ khung');
    if (mbOpen) mbOpen.textContent = en ? 'Open' : 'Mở ảnh';
    if (mbSave) mbSave.textContent = en ? 'Save' : 'Lưu';
  }

  function syncOrbAccentVars(pal, hex) {
    const map = {
      ice: { rgb: '125, 211, 252', light: '#bae6fd' },
      gold: { rgb: '251, 191, 36', light: '#fde68a' },
      violet: { rgb: '192, 132, 252', light: '#e9d5ff' },
      rose: { rgb: '251, 113, 133', light: '#fecdd3' },
      emerald: { rgb: '52, 211, 153', light: '#a7f3d0' },
      crimson: { rgb: '248, 113, 113', light: '#fecaca' },
    };
    if (pal === 'custom' && hex) {
      document.documentElement.style.setProperty('--accent-rgb', hexToRgbTuple(hex));
      document.documentElement.style.setProperty('--accent-light', hex);
      return;
    }
    const th = map[pal] || map.ice;
    document.documentElement.style.setProperty('--accent-rgb', th.rgb);
    document.documentElement.style.setProperty('--accent-light', th.light);
  }
  let sfxEnabled = true;
  let orbScale = 1.0;
  let scatterStrength = 1.0;
  let currentShape = 'sphere';
  let preDragShape = 'sphere';
  let isDragOverFile = false;
  let dragging = false;
  let dragStart = { sx: 0, sy: 0, moved: false };
  let lastDragPt = { sx: 0, sy: 0, vx: 0, vy: 0, ts: 0 };
  let throwVel = { vx: 0, vy: 0 };
  let shakeEnergy = 0;
  let lastShakeNotify = 0;
  let lifeState = { energy: 0.86, affinity: 0.56, temper: 0, mood: 'happy', stage: 'awake' };
  let petTravel = 0;
  let petLastPt = { x: -999, y: -999, ts: 0 };
  let lastPetNotify = 0;
  let lastStartleNotify = 0;
  let pointer = { x: -999, y: -999, active: false };
  let gazeTarget = { x: 0, y: 0 };
  let gaze = { x: 0, y: 0 };
  let cursorDirTarget = { x: 0, y: 0 };
  let cursorDir = { x: 0, y: 0 };
  let cursorSpeedLive = 0;
  let lastCursorMoveTs = 0;
  let lastCursorDx = 0;
  let lastCursorDy = 0;
  let peekAnnoy = 0;
  let peekMaxHoldMs = 0;
  let lastPeekAnnoyNotify = 0;
  let flyVel = { x: 0, y: 0 };
  let impactSquash = 0;
  let impactAngle = 0;
  let impactPhase = 0;
  let spinOffset = 0;
  let spinVel = 0;
  let scatterBurst = 0;
  let revertTimer = null;

  // V2.0 Live Timer, Audio Waveform & Smart Eco state
  let timerState = { active: false, formatted: '00:00', progress: 0, label: '' };
  let audioTarget = 0;
  let audioSmooth = 0;
  let lastWakeTs = performance.now();
  let lastRenderTs = 0;

  function wakeEco() {
    lastWakeTs = performance.now();
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // =========================================================================
  // PROCEDURAL VISIONOS CRYSTAL MICRO-SFX SYNTHESIZER (Zero External Assets!)
  // =========================================================================
  let audioCtx = null;
  function playSfx(kind) {
    if (!sfxEnabled) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;

      const note = (freq, startOffset, dur, gainPeak = 0.035, type = 'sine', slideTo = 0) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + startOffset);
        if (slideTo > 0) {
          osc.frequency.exponentialRampToValueAtTime(slideTo, now + startOffset + dur);
        }
        g.gain.setValueAtTime(0.0001, now + startOffset);
        g.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + dur + 0.02);
      };

      if (kind === 'summon') {
        note(587.33, 0, 0.16, 0.026, 'sine', 880);
        note(1174.66, 0.04, 0.22, 0.018, 'sine');
      } else if (kind === 'drop') {
        note(440, 0, 0.20, 0.032, 'sine', 987.77);
        note(1318.5, 0.07, 0.26, 0.024, 'triangle');
      } else if (kind === 'bloom') {
        note(523.25, 0, 0.28, 0.028, 'sine');
        note(659.25, 0.06, 0.30, 0.026, 'sine');
        note(783.99, 0.12, 0.36, 0.024, 'sine');
        note(1046.5, 0.18, 0.45, 0.022, 'triangle');
      } else if (kind === 'overthink') {
        note(220, 0, 0.26, 0.025, 'sawtooth', 165);
      } else if (kind === 'timer') {
        note(880, 0, 0.24, 0.042, 'sine');
        note(1108.73, 0.12, 0.26, 0.040, 'sine');
        note(1318.51, 0.24, 0.42, 0.045, 'triangle');
      } else if (kind === 'snip') {
        note(987.77, 0, 0.11, 0.022, 'sine', 1318.5);
      } else if (kind === 'bounce') {
        note(480, 0, 0.09, 0.016, 'sine', 640);
      } else if (kind === 'fission') {
        // Ascending quantum mitosis charge -> crystalline pop!
        note(392.0, 0, 0.28, 0.022, 'sine', 587.33);
        note(587.33, 0.14, 0.26, 0.026, 'triangle', 880.0);
        note(1174.66, 0.28, 0.34, 0.028, 'sine', 1567.98);
      } else if (kind === 'fusion') {
        // Warm descending harmonic absorption chime
        note(1046.5, 0, 0.22, 0.022, 'sine', 659.25);
        note(659.25, 0.12, 0.30, 0.024, 'triangle', 440.0);
      } else if (kind === 'ptt_start') {
        // Distinct futuristic Alt+V Acoustic Lock-On Ping (crisp dual-harmonic glass chime!)
        note(659.25, 0, 0.11, 0.032, 'sine', 987.77);
        note(1318.5, 0.035, 0.15, 0.024, 'triangle', 1480.0);
      } else if (kind === 'ptt_send') {
        // Crisp ascending Sonic Release Launch Sweep on Alt+V key-up!
        note(783.99, 0, 0.10, 0.026, 'sine', 1174.66);
        note(1174.66, 0.05, 0.18, 0.030, 'triangle', 1567.98);
      } else if (kind === 'ptt_cancel') {
        note(523.25, 0, 0.09, 0.020, 'sine', 349.23);
      }
    } catch (_) {}
  }

  // =========================================================================
  // 4 IDLE AVATAR FORMS + 28 EXPRESSIVE STAR-MORPH FORMATIONS
  // =========================================================================
  function genSphere() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y));
      const th = goldenAngle * i;
      const r = i < 165 ? 76 + (i % 7) * 2.2 : i < 215 ? 24 + (i % 9) * 5.2 : 88 + (i % 5) * 4.5;
      arr.push({ x: Math.cos(th) * rad * r, y: y * r, z: Math.sin(th) * rad * r, b: i < 165 ? 1.0 : 0.85 });
    }
    return arr;
  }

  function genJarvisCore() {
    // Tony Stark JARVIS Holographic Arc Reactor: pulsing energy core + 3 counter-rotating precision rings!
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 44) {
        // Dense bright central reactor nucleus
        const y = 1 - (i / 43) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const th = goldenAngle * i;
        const r = 16 + (i % 3) * 3;
        arr.push({ x: Math.cos(th) * rad * r, y: y * r, z: Math.sin(th) * rad * r, b: 1.55, jarvisRing: 0 });
      } else if (i < 110) {
        // Inner precision segmented ring (r = 44)
        const u = (i - 44) / 66;
        const a = u * Math.PI * 2;
        arr.push({ x: Math.cos(a) * 44, y: Math.sin(a) * 44, z: 0, b: 1.38, jarvisRing: 1 });
      } else if (i < 182) {
        // Tilted 3D gyroscopic gimbal ring (r = 68)
        const u = (i - 110) / 72;
        const a = u * Math.PI * 2;
        arr.push({ x: Math.cos(a) * 68, y: Math.sin(a) * 68 * 0.55, z: Math.sin(a) * 56, b: 1.26, jarvisRing: 2 });
      } else {
        // Outer Arc compass ticks (r = 88)
        const u = (i - 182) / 58;
        const a = u * Math.PI * 2;
        const r = i % 3 === 0 ? 93 : 86;
        arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: Math.cos(a * 2) * 14, b: 1.05, jarvisRing: 3 });
      }
    }
    return arr;
  }

  function genQuantumCore() {
    // Interstellar Gargantua Quantum Black Hole: dark event horizon rim + glowing tilted accretion disk + polar jets!
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 56) {
        // Photon ring around event horizon
        const a = (i / 56) * Math.PI * 2;
        const r = 27 + (i % 2) * 2.5;
        arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: 8, b: 1.58, qRing: 1 });
      } else if (i < 196) {
        // Tilted swirling relativistic accretion disk
        const j = i - 56;
        const u = j / 140;
        const a = u * Math.PI * 6.5;
        const r = 38 + (j % 14) * 4.2;
        arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.34, z: Math.sin(a) * r * 0.88, b: 1.35 - (j % 14) * 0.04, qDisk: 1 });
      } else {
        // Twin polar quantum jets
        const j = i - 196;
        const sign = j % 2 === 0 ? -1 : 1;
        const u = Math.floor(j / 2) / 21;
        const spread = u * 8;
        arr.push({ x: Math.sin(j * 2.1) * spread, y: sign * (30 + u * 64), z: Math.cos(j * 2.1) * spread, b: 1.3 - u * 0.6, qJet: sign });
      }
    }
    return arr;
  }

  function genFireflies() {
    // Bioluminescent Firefly Swarm drifting organically in 3D space!
    const arr = [];
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y));
      const th = goldenAngle * i * 1.7;
      const r = 22 + (i % 17) * 4.4;
      arr.push({
        x: Math.cos(th) * rad * r,
        y: y * r * 0.88,
        z: Math.sin(th) * rad * r,
        b: i % 5 === 0 ? 1.55 : 0.72,
        fireflySeed: i + 1,
      });
    }
    return arr;
  }

  function genSaturnForm() {
    // Celestial Saturn: crisp bright inner planet sphere + dramatic diagonal wide double rings!
    const arr = [];
    for (let i = 0; i < 96; i++) {
      const y = 1 - (i / 95) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y));
      const th = goldenAngle * i;
      const r = 34 + (i % 3) * 1.4;
      arr.push({ x: Math.cos(th) * rad * r, y: y * r, z: Math.sin(th) * rad * r, b: 1.48, saturnCore: 1 });
    }
    const tilt = 1.18; // Steep equatorial tilt so ring reads clearly as a dramatic flat planetary band
    const roll = -0.34; // Classic -20 deg diagonal Saturn tilt
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const mapRing = (a, r) => {
      const rx = Math.cos(a) * r;
      const rz = Math.sin(a) * r;
      const ty = rz * ct;
      const tz = rz * st;
      return { x: rx * cr - ty * sr, y: rx * sr + ty * cr, z: tz };
    };
    for (let i = 0; i < 92; i++) {
      const a = (i / 92) * Math.PI * 2;
      const r = 64 + (i % 3) * 3.8;
      const pt = mapRing(a, r);
      arr.push({ ...pt, b: 1.54, saturnRing: 1, saturnAng: a, saturnR: r });
    }
    for (let i = 0; i < N - 188; i++) {
      const a = (i / (N - 188)) * Math.PI * 2;
      const r = 84 + (i % 2) * 5;
      const pt = mapRing(a, r);
      arr.push({ ...pt, b: 1.18, saturnRing: 2, saturnAng: a, saturnR: r });
    }
    return arr;
  }

  function genPrismForm() {
    // Geometric 3D Icosahedron Crystal Lattice + luminous diamond core!
    const phi = (1 + Math.sqrt(5)) / 2;
    const rawV = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
    ];
    const verts = rawV.map(([x, y, z]) => {
      const l = Math.hypot(x, y, z) || 1;
      return { x: (x / l) * 84, y: (y / l) * 84, z: (z / l) * 84 };
    });
    const edges = [];
    for (let i = 0; i < verts.length; i++) {
      for (let j = i + 1; j < verts.length; j++) {
        const d = Math.hypot(verts[i].x - verts[j].x, verts[i].y - verts[j].y, verts[i].z - verts[j].z);
        if (d < 98) edges.push([i, j]);
      }
    }
    const arr = [];
    // 30 edges * 6 points = 180 crisp wireframe crystal stars
    for (const [aIdx, bIdx] of edges) {
      const va = verts[aIdx], vb = verts[bIdx];
      for (let k = 0; k < 6 && arr.length < 186; k++) {
        const u = k / 5;
        arr.push({
          x: lerp(va.x, vb.x, u),
          y: lerp(va.y, vb.y, u),
          z: lerp(va.z, vb.z, u),
          b: k === 0 || k === 5 ? 1.65 : 1.26,
          prismEdge: 1,
        });
      }
    }
    // 12 bright vertex nodes + pulsing crystal core
    for (let i = 0; i < verts.length && arr.length < N; i++) {
      arr.push({ x: verts[i].x, y: verts[i].y, z: verts[i].z, b: 1.75, prismVertex: 1 });
    }
    while (arr.length < N) {
      const idx = arr.length - 192;
      const y = 1 - (idx / Math.max(1, N - 193)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y));
      const th = goldenAngle * idx;
      const r = 24 + (idx % 3) * 5;
      arr.push({ x: Math.cos(th) * rad * r, y: y * r, z: Math.sin(th) * rad * r, b: 1.52, prismCore: 1 });
    }
    return arr;
  }

  function genAtomForm() {
    // Quantum Atom: glowing nucleus + 3 intersecting 3D orbital planes + 6 racing electron sparks!
    const arr = [];
    for (let i = 0; i < 54; i++) {
      const y = 1 - (i / 53) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y));
      const th = goldenAngle * i;
      const r = 18 + (i % 3) * 4.5;
      arr.push({ x: Math.cos(th) * rad * r, y: y * r, z: Math.sin(th) * rad * r, b: 1.58, atomCore: 1 });
    }
    const tilts = [0, Math.PI / 3, -Math.PI / 3];
    for (let p = 0; p < 3; p++) {
      const ct = Math.cos(tilts[p]), st = Math.sin(tilts[p]);
      for (let k = 0; k < 56; k++) {
        const a = (k / 56) * Math.PI * 2;
        const ex = Math.cos(a) * 86;
        const ey = Math.sin(a) * 34;
        const ez = Math.sin(a) * 36;
        arr.push({
          x: ex * ct - ey * st,
          y: ex * st + ey * ct,
          z: ez,
          b: 1.24,
          atomRing: p + 1,
        });
      }
    }
    // 18 racing electron cluster stars (6 electrons * 3 sparks each across the 3 orbital rings)
    for (let k = 0; k < N - 222; k++) {
      const plane = k % 3;
      const slot = Math.floor(k / 3);
      arr.push({
        x: 0,
        y: 0,
        z: 36,
        b: 1.78,
        atomElectron: plane + 1,
        atomPhase: (slot * Math.PI) / 3 + plane * 1.1,
      });
    }
    return arr;
  }

  function genLotusForm() {
    // Celestial Mandala Lotus: 8 blooming outer petals + 8 inner counter-rotating petals + warm glowing stamen!
    const arr = [];
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * Math.PI * 2;
      const petal = Math.pow(Math.abs(Math.sin(a * 4)), 0.72);
      const r = 34 + petal * 56;
      const z = (petal - 0.5) * 36;
      arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z, b: 1.15 + petal * 0.45, lotusLayer: 1, lotusAng: a, lotusR: r });
    }
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * Math.PI * 2 + Math.PI / 8;
      const petal = Math.pow(Math.abs(Math.sin((a - Math.PI / 8) * 4)), 0.75);
      const r = 20 + petal * 38;
      const z = 14 + petal * 22;
      arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z, b: 1.38 + petal * 0.3, lotusLayer: 2, lotusAng: a, lotusR: r });
    }
    for (let i = 0; i < N - 204; i++) {
      const a = (i / (N - 204)) * Math.PI * 2;
      const r = 6 + (i % 4) * 4.5;
      arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: 32, b: 1.65, lotusLayer: 0 });
    }
    return arr;
  }

  function genTired() {
    // Rate-Limit Exhausted Face: heavy flat drooping eyelids + eye bags + weak wavy sigh + low-battery bar!
    const arr = [];
    const buildHeavyEye = (cx) => {
      const out = [];
      // Heavy flat droopy upper eyelid bar (36 stars)
      for (let k = 0; k < 36; k++) {
        const row = (k % 2 === 0 ? -1.4 : 1.4);
        const u = Math.floor(k / 2) / 17;
        const x = lerp(cx - 17, cx + 17, u);
        const droop = Math.sin(u * Math.PI) * 3.5;
        out.push({ x, y: -11 + droop + row, z: 44, b: 1.54, tiredLid: 1 });
      }
      // Half-open tired under-eye crescent & dark under-bag (36 stars)
      for (let k = 0; k < 36; k++) {
        const isBag = k >= 24;
        const u = isBag ? (k - 24) / 11 : k / 23;
        const a = Math.PI * 0.14 + u * Math.PI * 0.72;
        const rx = isBag ? 15 : 13;
        const ry = isBag ? 11 : 7;
        const yOff = isBag ? 4 : -6;
        out.push({ x: cx + Math.cos(a) * rx, y: yOff + Math.sin(a) * ry, z: isBag ? 38 : 42, b: isBag ? 0.92 : 1.38, tiredEye: 1 });
      }
      return out;
    };
    arr.push(...buildHeavyEye(-26));
    arr.push(...buildHeavyEye(26));
    // Weak wavy exhausted sigh mouth (28 stars)
    for (let i = 0; i < 28; i++) {
      const row = i % 2 === 0 ? -1.0 : 1.0;
      const u = Math.floor(i / 2) / 13;
      const x = lerp(-17, 17, u);
      const y = 26 + Math.sin(u * Math.PI * 2) * 3.5 + row;
      arr.push({ x, y, z: 42, b: 1.36, tiredMouth: 1 });
    }
    // Pulsing Low-Battery Icon (🪫) at top-right temple (24 stars)
    const bx = 54, by = -46;
    const batPts = [
      [bx - 13, by - 7], [bx + 11, by - 7], [bx + 11, by + 7], [bx - 13, by + 7], [bx - 13, by - 7],
    ];
    for (let k = 0; k < 16; k++) {
      const seg = Math.floor(k / 4);
      const u = (k % 4) / 3;
      const p0 = batPts[seg], p1 = batPts[seg + 1];
      arr.push({ x: lerp(p0[0], p1[0], u), y: lerp(p0[1], p1[1], u), z: 46, b: 1.48, tiredBat: 1, hueOverride: '248, 113, 113' });
    }
    // Terminal nub + single blinking low-charge bar inside battery (8 stars)
    for (let k = 0; k < 4; k++) {
      arr.push({ x: bx + 13.5, y: lerp(by - 3, by + 3, k / 3), z: 46, b: 1.42, tiredBat: 1, hueOverride: '248, 113, 113' });
    }
    for (let k = 0; k < 4; k++) {
      arr.push({ x: bx - 9, y: lerp(by - 4, by + 4, k / 3), z: 48, b: 1.72, tiredBatBar: 1, hueOverride: '251, 191, 36' });
    }
    return makeAstraFaceAura(arr);
  }

  function genLogoGemini() {
    // Iconic Google Gemini 4-Point Concave Astroid Sparkle + twin companion mini-stars!
    const arr = [];
    // Main outer astroid contour (128 stars): x = R*cos^3(a), y = R*sin^3(a)
    for (let i = 0; i < 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const x = Math.sign(ca) * Math.pow(Math.abs(ca), 2.55) * 84;
      const y = Math.sign(sa) * Math.pow(Math.abs(sa), 2.55) * 84;
      const hue = Math.sin(a) > 0 ? '139, 92, 246' : '96, 165, 250';
      arr.push({ x, y, z: 36 + Math.cos(a * 4) * 6, b: 1.62, logoBrand: 'gemini', hueOverride: hue });
    }
    // Inner luminous astroid core (52 stars)
    for (let i = 0; i < 52; i++) {
      const a = (i / 52) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const x = Math.sign(ca) * Math.pow(Math.abs(ca), 2.4) * 44;
      const y = Math.sign(sa) * Math.pow(Math.abs(sa), 2.4) * 44;
      arr.push({ x, y, z: 44, b: 1.72, logoBrand: 'gemini', hueOverride: '186, 230, 253' });
    }
    // Two mini 4-point companion Gemini sparkles (top-right & bottom-left, 36 stars)
    const addMiniStar = (cx, cy, r, count) => {
      for (let k = 0; k < count; k++) {
        const a = (k / count) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        arr.push({
          x: cx + Math.sign(ca) * Math.pow(Math.abs(ca), 2.4) * r,
          y: cy + Math.sign(sa) * Math.pow(Math.abs(sa), 2.4) * r,
          z: 42,
          b: 1.64,
          logoMini: 1,
          hueOverride: '196, 181, 253',
        });
      }
    };
    addMiniStar(54, -48, 22, 20);
    addMiniStar(-52, 46, 16, 16);
    return makeAstraFaceAura(arr);
  }

  function genLogoClaude() {
    // Iconic Anthropic Claude 12-Ray Organic Sunburst Asterisk (✳)
    const arr = [];
    const rayAngles = [0, 0.50, 1.04, 1.56, 2.10, 2.63, 3.14, 3.65, 4.19, 4.72, 5.25, 5.77];
    const rayLens = [82, 68, 79, 86, 66, 80, 84, 69, 78, 85, 67, 79];
    // 12 rays * 16 stars each (double-stranded tapered bars) = 192 stars
    for (let r = 0; r < 12; r++) {
      const ang = rayAngles[r];
      const maxL = rayLens[r];
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const px = -sa, py = ca;
      for (let k = 0; k < 16; k++) {
        const side = k % 2 === 0 ? -1 : 1;
        const u = Math.floor(k / 2) / 7;
        const dist = 13 + u * (maxL - 13);
        const halfW = lerp(1.6, 3.6, u) * (u > 0.85 ? 0.55 : 1);
        arr.push({
          x: ca * dist + px * side * halfW,
          y: sa * dist + py * side * halfW,
          z: 38 + (1 - u) * 8,
          b: 1.62 - u * 0.14,
          logoBrand: 'claude',
          hueOverride: u > 0.6 ? '245, 158, 11' : '224, 122, 85',
        });
      }
    }
    // Luminous warm center hub (20 stars)
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 11, y: Math.sin(a) * 11, z: 46, b: 1.72, logoBrand: 'claude', hueOverride: '254, 215, 170' });
    }
    return makeAstraFaceAura(arr);
  }

  function genLogoOpenAi() {
    // Iconic OpenAI / ChatGPT 6-Petal Interwoven Hexagonal Blossom Knot (Exact 6-Fold Symmetry!)
    const arr = [];
    const petals = 6;
    const perPetal = 34; // 204 stars total for razor-sharp 6-fold interwoven petals
    for (let p = 0; p < petals; p++) {
      const baseA = (p * Math.PI) / 3;
      const cb = Math.cos(baseA), sb = Math.sin(baseA);
      // Local petal loop: tangent straight strut from inner hex vertex -> sweeping outer rounded arch!
      for (let k = 0; k < perPetal; k++) {
        const u = k / (perPetal - 1);
        let lx, ly;
        if (u < 0.34) {
          const s = u / 0.34;
          // Tangent radial-offset bar leaving central hexagon edge cleanly
          lx = lerp(18, 56, s);
          ly = -16;
        } else {
          // Sweeping 210° semicircular petal dome arching symmetrically over the next vertex
          const s = (u - 0.34) / 0.66;
          const a = -Math.PI * 0.5 + s * Math.PI * 1.18;
          lx = 50 + Math.cos(a) * 28;
          ly = 12 + Math.sin(a) * 28;
        }
        arr.push({
          x: lx * cb - ly * sb,
          y: lx * sb + ly * cb,
          z: 38 + Math.sin(u * Math.PI) * 8,
          b: 1.60,
          logoBrand: 'openai',
          hueOverride: p % 2 === 0 ? '52, 211, 153' : '110, 231, 183',
        });
      }
    }
    // Crisp central hexagon ring (18 stars)
    for (let i = 0; i < 18; i++) {
      const seg = Math.floor(i / 3);
      const u = (i % 3) / 2;
      const a0 = (seg * Math.PI) / 3;
      const a1 = ((seg + 1) * Math.PI) / 3;
      arr.push({
        x: lerp(Math.cos(a0) * 20, Math.cos(a1) * 20, u),
        y: lerp(Math.sin(a0) * 20, Math.sin(a1) * 20, u),
        z: 44,
        b: 1.68,
        logoBrand: 'openai',
        hueOverride: '209, 250, 229',
      });
    }
    return makeAstraFaceAura(arr);
  }

  function genLogoOllama() {
    // Minimalist Local-AI Ollama Llama Crest: twin upright ears + clean head contour + friendly glowing eyes!
    const arr = [];
    // Left & Right tall rounded llama ears (36 stars each = 72)
    for (const side of [-1, 1]) {
      const ex = side * 22;
      for (let k = 0; k < 36; k++) {
        const u = k / 35;
        const a = Math.PI + u * Math.PI;
        const x = ex + Math.cos(a) * 12;
        const y = -28 + (u < 0.25 || u > 0.75 ? -Math.sin(a) * 26 : -26 + Math.sin(a) * 24);
        arr.push({ x, y: -32 + Math.sin(u * Math.PI) * -38, z: 40, b: 1.56, logoBrand: 'ollama' });
      }
    }
    // Rounded head & fluffy cheeks silhouette (84 stars)
    for (let k = 0; k < 84; k++) {
      const a = -Math.PI * 0.15 + (k / 83) * Math.PI * 1.3;
      const rx = 44 + Math.cos(a * 3) * 3;
      const ry = 42;
      arr.push({ x: Math.cos(a) * rx, y: 8 + Math.sin(a) * ry, z: 40, b: 1.54, logoBrand: 'ollama' });
    }
    // Cute twin eyes + snout (44 stars)
    for (const side of [-17, 17]) {
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        arr.push({ x: side + Math.cos(a) * 6.5, y: 2 + Math.sin(a) * 7.5, z: 46, b: 1.72, pupilGaze: 0.4, hueOverride: '125, 211, 252' });
      }
    }
    for (let k = 0; k < 16; k++) {
      const u = k / 15;
      const x = lerp(-10, 10, u);
      const y = 20 + Math.abs(Math.sin(u * Math.PI * 2)) * 5;
      arr.push({ x, y, z: 45, b: 1.56, hueOverride: '226, 232, 240' });
    }
    return makeAstraFaceAura(arr);
  }

  function genLogoAntigravity() {
    // Antigravity Cosmic Delta Emblem: crisp levitating A-arch + floating orbital ring + suspended core star!
    const arr = [];
    // Left & right ascending arch legs curving cleanly to the apex (112 stars)
    for (const side of [-1, 1]) {
      for (let k = 0; k < 56; k++) {
        const u = k / 55;
        const x = side * lerp(48, 0, Math.pow(u, 0.92));
        const y = lerp(46, -54, Math.pow(u, 0.96));
        const bow = side * Math.sin(u * Math.PI) * 5;
        arr.push({
          x: x + bow,
          y,
          z: 42 + Math.sin(u * Math.PI) * 10,
          b: 1.56 + u * 0.22,
          logoBrand: 'antigravity',
          hueOverride: u > 0.72 ? '125, 211, 252' : '167, 139, 250',
        });
      }
    }
    // Floating tilted zero-gravity orbital ring slicing through the delta (68 stars)
    for (let k = 0; k < 68; k++) {
      const a = (k / 68) * Math.PI * 2;
      const rx = 62;
      const ry = 20;
      const tx = Math.cos(a) * rx;
      const ty = Math.sin(a) * ry;
      const rot = -0.32;
      const x = tx * Math.cos(rot) - ty * Math.sin(rot);
      const y = 8 + tx * Math.sin(rot) + ty * Math.cos(rot);
      const z = 34 + Math.sin(a) * 26;
      arr.push({
        x,
        y,
        z,
        b: 1.48 + (Math.sin(a) > 0 ? 0.2 : -0.15),
        logoBrand: 'antigravity',
        hueOverride: '56, 189, 248',
      });
    }
    // Suspended levitating core star inside the arch (26 stars)
    for (let k = 0; k < 26; k++) {
      const a = (k / 26) * Math.PI * 2;
      const r = k < 10 ? 4.5 : 11.5;
      arr.push({
        x: Math.cos(a) * r,
        y: -4 + Math.sin(a) * r,
        z: 54,
        b: 1.82,
        logoBrand: 'antigravity',
        hueOverride: '240, 249, 255',
      });
    }
    return makeAstraFaceAura(arr);
  }

  // =========================================================================
  // 8 BESPOKE AA ARCH v3.0 AGENT 3D STAR CONSTELLATION EXPRESSIONS
  // =========================================================================
  function genAgentArch() {
    // AA Arch (Tổng Tư Lệnh): Classical Architectural Dome Archway + 3-Peak Command Crown + Central Compass Star!
    const arr = [];
    for (let k = 0; k < 24; k++) {
      const u = k / 23;
      arr.push({ x: -42, y: lerp(48, -6, u), z: 40, b: 1.54, agentKind: 'arch', hueOverride: '129, 140, 248' });
      arr.push({ x: 42, y: lerp(48, -6, u), z: 40, b: 1.54, agentKind: 'arch', hueOverride: '129, 140, 248' });
    }
    for (let k = 0; k < 48; k++) {
      const a = Math.PI + (k / 47) * Math.PI;
      arr.push({ x: Math.cos(a) * 42, y: -6 + Math.sin(a) * 42, z: 44 - Math.sin(a) * 6, b: 1.62, agentKind: 'arch', hueOverride: '96, 165, 250' });
    }
    for (let k = 0; k < 24; k++) {
      arr.push({ x: lerp(-54, 54, k / 23), y: 50, z: 40, b: 1.52, agentKind: 'arch', hueOverride: '165, 180, 252' });
    }
    const crownPts = [[-26, -54], [-22, -72], [-10, -60], [0, -78], [10, -60], [22, -72], [26, -54]];
    for (let s = 0; s < crownPts.length - 1; s++) {
      for (let k = 0; k < 8; k++) {
        const u = k / 7;
        arr.push({
          x: lerp(crownPts[s][0], crownPts[s + 1][0], u),
          y: lerp(crownPts[s][1], crownPts[s + 1][1], u),
          z: 50,
          b: 1.72,
          agentKind: 'arch',
          agentCrown: true,
          hueOverride: '251, 191, 36',
        });
      }
    }
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      arr.push({
        x: Math.sign(ca) * Math.pow(Math.abs(ca), 2.2) * 20,
        y: 12 + Math.sign(sa) * Math.pow(Math.abs(sa), 2.2) * 20,
        z: 52,
        b: 1.78,
        agentKind: 'arch',
        hueOverride: '224, 242, 254',
      });
    }
    return makeAstraFaceAura(arr);
  }

  function genAgentCad() {
    // AA CAD (AutoCAD 2D): Crisp 45° Drafting Set-Square (Ê-ke) + Inner Cutout + Blueprint Crosshair Target!
    const arr = [];
    const outer = [[-48, 44], [52, 44], [-48, -56], [-48, 44]];
    for (let s = 0; s < 3; s++) {
      const nSeg = s === 1 ? 40 : 28;
      for (let k = 0; k < nSeg; k++) {
        const u = k / (nSeg - 1);
        arr.push({
          x: lerp(outer[s][0], outer[s + 1][0], u),
          y: lerp(outer[s][1], outer[s + 1][1], u),
          z: 44,
          b: 1.66,
          agentKind: 'cad',
          hueOverride: '56, 189, 248',
        });
      }
    }
    const inner = [[-32, 28], [16, 28], [-32, -20], [-32, 28]];
    for (let s = 0; s < 3; s++) {
      for (let k = 0; k < 14; k++) {
        const u = k / 13;
        arr.push({
          x: lerp(inner[s][0], inner[s + 1][0], u),
          y: lerp(inner[s][1], inner[s + 1][1], u),
          z: 46,
          b: 1.50,
          agentKind: 'cad',
          hueOverride: '186, 230, 253',
        });
      }
    }
    for (let t = 0; t < 8; t++) {
      const rx = lerp(-40, 40, t / 7);
      arr.push({ x: rx, y: 44, z: 48, b: 1.72, agentKind: 'cad', hueOverride: '255, 255, 255' });
      arr.push({ x: rx, y: t % 2 === 0 ? 35 : 39, z: 48, b: 1.62, agentKind: 'cad', hueOverride: '224, 242, 254' });
    }
    const cx = 30, cy = -26;
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2;
      arr.push({ x: cx + Math.cos(a) * 18, y: cy + Math.sin(a) * 18, z: 48, b: 1.60, agentKind: 'cad', agentCadCross: true, hueOverride: '125, 211, 252' });
    }
    for (let k = 0; k < 10; k++) {
      const u = (k / 9) * 2 - 1;
      arr.push({ x: cx + u * 24, y: cy, z: 50, b: 1.74, agentKind: 'cad', agentCadCross: true, hueOverride: '240, 249, 255' });
      arr.push({ x: cx, y: cy + u * 24, z: 50, b: 1.74, agentKind: 'cad', agentCadCross: true, hueOverride: '240, 249, 255' });
    }
    return makeAstraFaceAura(arr);
  }

  function genAgentSketchup() {
    // AA SketchUp (3D Modeling): True 3D Isometric Wireframe Cube (12 edges) + RGB 3D Gizmo Axes!
    const arr = [];
    const S = 38;
    const verts = [
      [-S, -S, -S], [S, -S, -S], [S, S, -S], [-S, S, -S],
      [-S, -S,  S], [S, -S,  S], [S, S,  S], [-S, S,  S],
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    for (const [i0, i1] of edges) {
      const v0 = verts[i0], v1 = verts[i1];
      for (let k = 0; k < 13; k++) {
        const u = k / 12;
        arr.push({
          x: lerp(v0[0], v1[0], u),
          y: lerp(v0[1], v1[1], u),
          z: lerp(v0[2], v1[2], u),
          b: (k === 0 || k === 12) ? 1.85 : 1.58,
          agentKind: 'sketchup',
          cube3d: true,
          hueOverride: (k === 0 || k === 12) ? '254, 243, 199' : '245, 158, 11',
        });
      }
    }
    for (let k = 1; k <= 12; k++) {
      const d = (k / 12) * 32;
      arr.push({ x: d, y: 0, z: 0, b: 1.72, agentKind: 'sketchup', cube3d: true, hueOverride: '248, 113, 113' });
      arr.push({ x: 0, y: -d, z: 0, b: 1.72, agentKind: 'sketchup', cube3d: true, hueOverride: '52, 211, 153' });
      arr.push({ x: 0, y: 0, z: d, b: 1.72, agentKind: 'sketchup', cube3d: true, hueOverride: '56, 189, 248' });
    }
    return makeAstraFaceAura(arr);
  }

  function genAgentRender() {
    // AA Render (ArchViz 8K): 6-Blade Camera Aperture Shutter Ring + Golden Ray-Tracing Prism Sunbeams!
    const arr = [];
    for (let k = 0; k < 60; k++) {
      const a = (k / 60) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 56, y: Math.sin(a) * 56, z: 40, b: 1.56, agentKind: 'render', renderRing: true, hueOverride: '251, 113, 133' });
    }
    for (let b = 0; b < 6; b++) {
      const a0 = (b / 6) * Math.PI * 2;
      const a1 = a0 + 1.02;
      const x0 = Math.cos(a0) * 22, y0 = Math.sin(a0) * 22;
      const x1 = Math.cos(a1) * 54, y1 = Math.sin(a1) * 54;
      for (let k = 0; k < 14; k++) {
        const u = k / 13;
        arr.push({
          x: lerp(x0, x1, u),
          y: lerp(y0, y1, u),
          z: 45,
          b: 1.62,
          agentKind: 'render',
          renderRing: true,
          hueOverride: b % 2 === 0 ? '249, 115, 22' : '251, 146, 60',
        });
      }
    }
    for (let k = 0; k < 44; k++) {
      const a = (k / 44) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      arr.push({
        x: Math.sign(ca) * Math.pow(Math.abs(ca), 2.3) * 22,
        y: Math.sign(sa) * Math.pow(Math.abs(sa), 2.3) * 22,
        z: 52,
        b: 1.84,
        agentKind: 'render',
        hueOverride: '254, 249, 195',
      });
    }
    return makeAstraFaceAura(arr);
  }

  function genAgentQa() {
    // AA QA & BOQ: Hexagonal Audit Shield + Crisp Luminous Checkmark (✓) + BOQ Ledger Bars!
    const arr = [];
    const shield = [[0, -60], [48, -42], [44, 6], [24, 38], [0, 56], [-24, 38], [-44, 6], [-48, -42], [0, -60]];
    for (let s = 0; s < shield.length - 1; s++) {
      for (let k = 0; k < 11; k++) {
        const u = k / 10;
        arr.push({
          x: lerp(shield[s][0], shield[s + 1][0], u),
          y: lerp(shield[s][1], shield[s + 1][1], u),
          z: 42,
          b: 1.58,
          agentKind: 'qa',
          hueOverride: '52, 211, 153',
        });
      }
    }
    const chk = [[-22, -2], [-6, 16], [26, -22]];
    for (let s = 0; s < 2; s++) {
      const nSeg = s === 0 ? 12 : 18;
      for (let k = 0; k < nSeg; k++) {
        const u = k / (nSeg - 1);
        const bx = lerp(chk[s][0], chk[s + 1][0], u);
        const by = lerp(chk[s][1], chk[s + 1][1], u);
        for (const off of [-1.8, 1.8]) {
          arr.push({ x: bx, y: by + off, z: 52, b: 1.82, agentKind: 'qa', qaCheck: true, hueOverride: '209, 250, 229' });
        }
      }
    }
    for (let row = 0; row < 3; row++) {
      const w = row === 0 ? 22 : row === 1 ? 16 : 10;
      const y = 26 + row * 7;
      for (let k = 0; k < 10; k++) {
        arr.push({ x: lerp(-w, w, k / 9), y, z: 46, b: 1.48, agentKind: 'qa', hueOverride: '110, 231, 183' });
      }
    }
    return makeAstraFaceAura(arr);
  }

  function genAgentReviewer() {
    // AA Reviewer (Kiểm duyệt 5 Tầng & Redline): Magnifying Lens + Wavy Redline Revision Cloud + Focus (!)!
    const arr = [];
    const lx = -8, ly = -12, lr = 38;
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * Math.PI * 2;
      arr.push({ x: lx + Math.cos(a) * lr, y: ly + Math.sin(a) * lr, z: 44, b: 1.66, agentKind: 'reviewer', hueOverride: '244, 63, 94' });
    }
    for (let k = 0; k < 16; k++) {
      const u = k / 15;
      const hx = lerp(lx + 27, lx + 56, u);
      const hy = lerp(ly + 27, ly + 56, u);
      arr.push({ x: hx - 2.2, y: hy + 2.2, z: 44, b: 1.62, agentKind: 'reviewer', hueOverride: '251, 113, 133' });
      arr.push({ x: hx + 2.2, y: hy - 2.2, z: 44, b: 1.62, agentKind: 'reviewer', hueOverride: '251, 113, 133' });
    }
    for (let k = 0; k < 60; k++) {
      const a = (k / 60) * Math.PI * 2;
      const scallop = 19 + Math.abs(Math.sin(a * 4)) * 7;
      arr.push({
        x: lx + Math.cos(a) * scallop,
        y: ly + Math.sin(a) * scallop,
        z: 50,
        b: 1.74,
        agentKind: 'reviewer',
        revCloud: true,
        hueOverride: '253, 164, 175',
      });
    }
    for (let k = 0; k < 16; k++) {
      arr.push({ x: lx, y: lerp(ly - 12, ly + 3, k / 15), z: 54, b: 1.85, agentKind: 'reviewer', hueOverride: '255, 241, 242' });
    }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      arr.push({ x: lx + Math.cos(a) * 2.5, y: ly + 11 + Math.sin(a) * 2.5, z: 54, b: 1.85, agentKind: 'reviewer', hueOverride: '255, 241, 242' });
    }
    return makeAstraFaceAura(arr);
  }

  function genAgentCode() {
    // AA Code (Kỹ sư Plugin/MCP/Ruby): Bold Razor-Sharp `< / >` Code Brackets + Orbiting Compile Pulse!
    const arr = [];
    const leftChev = [[-22, -32], [-56, 0], [-22, 32]];
    for (let s = 0; s < 2; s++) {
      for (let k = 0; k < 14; k++) {
        const u = k / 13;
        const x = lerp(leftChev[s][0], leftChev[s + 1][0], u);
        const y = lerp(leftChev[s][1], leftChev[s + 1][1], u);
        arr.push({ x: x - 1.6, y, z: 46, b: 1.72, agentKind: 'code', codeIdx: 0, hueOverride: '45, 212, 191' });
        arr.push({ x: x + 1.6, y, z: 46, b: 1.72, agentKind: 'code', codeIdx: 0, hueOverride: '45, 212, 191' });
      }
    }
    for (let k = 0; k < 22; k++) {
      const u = k / 21;
      const x = lerp(12, -12, u);
      const y = lerp(-40, 40, u);
      arr.push({ x: x - 1.5, y, z: 50, b: 1.80, agentKind: 'code', codeIdx: 1, hueOverride: '204, 251, 241' });
      arr.push({ x: x + 1.5, y, z: 50, b: 1.80, agentKind: 'code', codeIdx: 1, hueOverride: '204, 251, 241' });
    }
    const rightChev = [[22, -32], [56, 0], [22, 32]];
    for (let s = 0; s < 2; s++) {
      for (let k = 0; k < 14; k++) {
        const u = k / 13;
        const x = lerp(rightChev[s][0], rightChev[s + 1][0], u);
        const y = lerp(rightChev[s][1], rightChev[s + 1][1], u);
        arr.push({ x: x - 1.6, y, z: 46, b: 1.72, agentKind: 'code', codeIdx: 2, hueOverride: '56, 189, 248' });
        arr.push({ x: x + 1.6, y, z: 46, b: 1.72, agentKind: 'code', codeIdx: 2, hueOverride: '56, 189, 248' });
      }
    }
    for (let k = 0; k < 14; k++) {
      arr.push({ x: lerp(-18, 18, k / 13), y: 50, z: 48, b: 1.68, agentKind: 'code', codeIdx: 3, hueOverride: '153, 246, 228' });
    }
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 62, y: Math.sin(a) * 62, z: 34, b: 1.38, agentKind: 'code', codeOrbit: true, hueOverride: '45, 212, 191' });
    }
    return makeAstraFaceAura(arr);
  }

  function genAgentGemini() {
    // AA Gemini (Đa luồng Gemini Ultra): Twin 4-Point Gemini Stars + Tilted Parallel-Thread Infinity Loop!
    const arr = [];
    const addSpark = (cx, cy, r, count, hue, twinId) => {
      for (let k = 0; k < count; k++) {
        const a = (k / count) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        arr.push({
          x: cx + Math.sign(ca) * Math.pow(Math.abs(ca), 2.4) * r,
          y: cy + Math.sign(sa) * Math.pow(Math.abs(sa), 2.4) * r,
          z: 48,
          b: 1.78,
          agentKind: 'gemini',
          twinId,
          hueOverride: hue,
        });
      }
    };
    addSpark(-24, -10, 32, 56, '167, 139, 250', 1);
    addSpark(26, 12, 24, 46, '96, 165, 250', 2);
    for (let k = 0; k < 84; k++) {
      const a = (k / 84) * Math.PI * 2;
      const denom = 1 + Math.sin(a) * Math.sin(a);
      const x = (60 * Math.cos(a)) / denom;
      const y = (46 * Math.sin(a) * Math.cos(a)) / denom;
      arr.push({
        x,
        y,
        z: 36 + Math.sin(a) * 14,
        b: 1.48,
        agentKind: 'gemini',
        hueOverride: Math.cos(a) > 0 ? '125, 211, 252' : '192, 132, 252',
      });
    }
    return makeAstraFaceAura(arr);
  }

  function genBlackhole() {
    // High-velocity Drop-to-Orb intake vortex!
    const arr = [];
    for (let i = 0; i < N; i++) {
      const arm = i % 3;
      const u = Math.floor(i / 3) / (N / 3);
      const r = 14 + Math.pow(u, 0.82) * 84;
      const a = u * Math.PI * 4.5 + (arm * Math.PI * 2) / 3;
      arr.push({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        z: (1 - u) * 36 - 14,
        b: 1.55 - u * 0.5,
        vortexU: u,
        vortexArm: arm,
      });
    }
    return arr;
  }

  // =========================================================================
  // UNIFIED ASTRA/EVE SEMANTIC FACE BUILDER (Exact 240-Star Slot Alignment!)
  // Slots: 0..71 Left Eye | 72..143 Right Eye | 144..171 Mouth | 172..195 Prop | 196..239 Soft Aura
  // Morphing between any two faces glides Left->Left, Right->Right, Mouth->Mouth with zero cross-chaos!
  // =========================================================================
  function makeAstraPillEye(cx, cy, halfW, halfH, extra = {}) {
    const pts = [];
    const rCap = Math.min(halfW, halfH);
    const straightH = Math.max(0.01, halfH - rCap);
    const perimCap = Math.PI * rCap;
    const sideLen = straightH * 2;
    const total = 2 * perimCap + 2 * sideLen;
    for (let k = 0; k < 52; k++) {
      let d = (k / 52) * total;
      let lx = 0, ly = 0;
      if (d < perimCap) {
        const a = Math.PI + (d / perimCap) * Math.PI;
        lx = Math.cos(a) * rCap; ly = -straightH + Math.sin(a) * rCap;
      } else if (d < perimCap + sideLen) {
        lx = rCap; ly = -straightH + (d - perimCap);
      } else if (d < 2 * perimCap + sideLen) {
        const a = ((d - perimCap - sideLen) / perimCap) * Math.PI;
        lx = Math.cos(a) * rCap; ly = straightH + Math.sin(a) * rCap;
      } else {
        lx = -rCap; ly = straightH - (d - 2 * perimCap - sideLen);
      }
      pts.push({ x: cx + lx, y: cy + ly, z: 42, b: 1.56, ...extra });
    }
    for (let k = 0; k < 20; k++) {
      const col = k % 2 === 0 ? -1 : 1;
      const rowU = Math.floor(k / 2) / 9;
      const lx = col * (halfW * 0.4);
      const ly = lerp(-halfH * 0.68, halfH * 0.68, rowU);
      pts.push({ x: cx + lx, y: cy + ly, z: 46, b: 1.66, ...extra });
    }
    return pts;
  }

  function makeAstraArcEye(cx, cy, rx, ry, startAng, endAng, thickness = 3.2, extra = {}) {
    const pts = [];
    for (let k = 0; k < 72; k++) {
      const row = (k % 3) - 1; // 3 luminous strands for thick silky Astra light-arc
      const u = Math.floor(k / 3) / 23;
      const a = lerp(startAng, endAng, u);
      const rOff = row * thickness;
      pts.push({ x: cx + Math.cos(a) * (rx + rOff * 0.55), y: cy + Math.sin(a) * (ry + rOff), z: 43, b: row === 0 ? 1.64 : 1.46, ...extra });
    }
    return pts;
  }

  function makeAstraChevronEye(cx, cy, dir, extra = {}) {
    // Crisp luminous '>' (dir=1) or '<' (dir=-1) Astra light-eye (72 stars)
    const pts = [];
    for (let k = 0; k < 72; k++) {
      const half = k < 36 ? 0 : 1;
      const row = (k % 2 === 0 ? -1.4 : 1.4);
      const u = Math.floor((k % 36) / 2) / 17;
      const x = half === 0 ? lerp(cx - dir * 15, cx + dir * 15, u) : lerp(cx + dir * 15, cx - dir * 15, u);
      const y = half === 0 ? lerp(cy - 14, cy, u) + row : lerp(cy, cy + 14, u) + row;
      pts.push({ x, y, z: 43, b: 1.58, ...extra });
    }
    return pts;
  }

  function makeAstraFaceAura(existingArr) {
    const start = existingArr.length;
    const rem = Math.max(1, N - start);
    while (existingArr.length < N) {
      const idx = existingArr.length - start;
      const a = (idx / rem) * Math.PI * 2;
      const r = 84 + (idx % 3) * 3;
      existingArr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: -22, b: 0.32 });
    }
    return existingArr;
  }

  function genSmile() {
    // Unified Astra/EVE Happy Face: silky curved ^ ^ light-arcs + warm smile + soft rosy blush!
    const arr = [];
    arr.push(...makeAstraArcEye(-26, -2, 19, 17, Math.PI * 1.12, Math.PI * 1.88, 2.4));
    arr.push(...makeAstraArcEye(26, -2, 19, 17, Math.PI * 1.12, Math.PI * 1.88, 2.4));
    // Mouth (28 stars)
    for (let i = 0; i < 28; i++) {
      const row = i % 2 === 0 ? -1.1 : 1.1;
      const u = Math.floor(i / 2) / 13;
      const a = Math.PI * 0.16 + u * Math.PI * 0.68;
      arr.push({ x: Math.cos(a) * 24, y: 18 + Math.sin(a) * 16 + row, z: 42, b: 1.56 });
    }
    // Rosy glowing cheek accents (24 stars: 12 left, 12 right)
    for (const side of [-52, 52]) {
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        arr.push({ x: side + Math.cos(a) * 7.5, y: 14 + Math.sin(a) * 4.2, z: 40, b: 1.44, hueOverride: '251, 165, 195' });
      }
    }
    return makeAstraFaceAura(arr);
  }

  function genWink() {
    // Unified Astra/EVE Wink: Left vertical pill eye tracking cursor + Right cute curved wink + golden glint!
    const arr = [];
    arr.push(...makeAstraPillEye(-25, -9, 8.5, 25, { blinkEyeY: -9, pupilGaze: 0.45 }));
    arr.push(...makeAstraArcEye(26, -5, 18, 13, Math.PI * 1.12, Math.PI * 1.88, 2.4));
    // Playful slanted happy smile (28 stars)
    for (let i = 0; i < 28; i++) {
      const row = i % 2 === 0 ? -1.1 : 1.1;
      const u = Math.floor(i / 2) / 13;
      const a = Math.PI * 0.14 + u * Math.PI * 0.72;
      arr.push({ x: Math.cos(a) * 23 + 2, y: 20 + Math.sin(a) * 15 - u * 4 + row, z: 42, b: 1.56 });
    }
    // Sparkling 4-ray golden star-glint beside winking eye (24 stars)
    for (let k = 0; k < 24; k++) {
      const ray = k % 4;
      const u = Math.floor(k / 4) / 5;
      const a = (ray * Math.PI) / 2;
      arr.push({ x: 56 + Math.cos(a) * u * 12, y: -26 + Math.sin(a) * u * 12, z: 45, b: 1.65, hueOverride: '253, 224, 71' });
    }
    return makeAstraFaceAura(arr);
  }

  function genLove() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 185) {
        const u = (i / 184) * Math.PI * 2;
        const shell = 0.72 + (i % 4) * 0.1;
        const x = 16 * Math.pow(Math.sin(u), 3) * 4.4 * shell;
        const y = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * 4.2 * shell;
        const z = Math.sin(u * 2) * 16;
        arr.push({ x, y: y - 4, z, b: 1.38, heartBody: true });
      } else {
        const idx = i - 185;
        const a = (idx / 55) * Math.PI * 2;
        const r = 82 + (idx % 4) * 7;
        arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: -22, b: 0.42 });
      }
    }
    return arr;
  }

  function genCoffee() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 105) {
        const u = i / 104;
        const x = -40 + u * 72;
        const row = i % 3;
        const y = row === 0 ? 4 : row === 1 ? 30 : 54 - Math.pow((x + 4) / 42, 2) * 8;
        arr.push({ x, y, z: 22, b: 1.28 });
      } else if (i < 135) {
        const side = i % 2 === 0 ? -40 : 32;
        const u = Math.floor((i - 105) / 2) / 14;
        arr.push({ x: side, y: 4 + u * 48, z: 22, b: 1.28 });
      } else if (i < 165) {
        const u = (i - 135) / 29;
        const a = -Math.PI * 0.45 + u * Math.PI * 0.9;
        arr.push({ x: 34 + Math.cos(a) * 22, y: 26 + Math.sin(a) * 18, z: 20, b: 1.22 });
      } else if (i < 210) {
        const wisp = i % 2;
        const u = Math.floor((i - 165) / 2) / 22;
        const bx = wisp === 0 ? -18 : 10;
        arr.push({ x: bx + Math.sin(u * Math.PI * 2.2) * 9, y: -8 - u * 54, z: 18, b: 1.18 - u * 0.3 });
      } else {
        const u = (i - 210) / 29;
        arr.push({ x: -52 + u * 96, y: 64, z: 12, b: 0.95 });
      }
    }
    return arr;
  }

  function genMoon() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 190) {
        const u = i / 189;
        const a = -Math.PI * 0.72 + u * Math.PI * 1.44;
        const thick = Math.sin(u * Math.PI) * 28;
        const r = 68 - ((i % 5) / 4) * thick;
        arr.push({ x: Math.cos(a) * r - 8, y: Math.sin(a) * r, z: 20, b: 1.18 });
      } else {
        const idx = i - 190;
        const a = (idx / 50) * Math.PI * 2;
        const r = 34 + (idx % 6) * 13;
        arr.push({ x: Math.cos(a) * r + 14, y: Math.sin(a) * r, z: -20, b: 0.45 });
      }
    }
    return arr;
  }

  function genEye() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 110) {
        const top = i < 55;
        const u = (top ? i : i - 55) / 54;
        const x = -78 + u * 156;
        const curve = Math.sin(u * Math.PI) * 44;
        arr.push({ x, y: top ? -curve : curve, z: 22, b: 1.25 });
      } else if (i < 190) {
        const u = ((i - 110) / 80) * Math.PI * 2;
        const r = 24 + (i % 3) * 5;
        arr.push({ x: Math.cos(u) * r, y: Math.sin(u) * r, z: 32, b: 1.38, pupilGaze: 0.75 });
      } else {
        const u = ((i - 190) / 50) * Math.PI * 2;
        const r = (i % 5) * 2.5;
        arr.push({ x: Math.cos(u) * r, y: Math.sin(u) * r, z: 42, b: 1.5, pupilGaze: 1.25 });
      }
    }
    return arr;
  }

  function genCompass() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 70) {
        const u = i / 69;
        arr.push({ x: -u * 52, y: -64 + u * 128, z: 24, b: 1.35 });
      } else if (i < 140) {
        const u = (i - 70) / 69;
        arr.push({ x: u * 52, y: -64 + u * 128, z: 24, b: 1.35 });
      } else if (i < 185) {
        const u = (i - 140) / 44;
        const a = Math.PI * 0.22 + u * Math.PI * 0.56;
        arr.push({ x: Math.cos(a) * 62, y: -22 + Math.sin(a) * 54, z: 20, b: 1.15 });
      } else {
        const idx = i - 185;
        const a = (idx / 55) * Math.PI * 2;
        const r = idx < 22 ? 12 : 82;
        const cy = idx < 22 ? -72 : 0;
        arr.push({ x: Math.cos(a) * r, y: cy + Math.sin(a) * r, z: idx < 22 ? 28 : -16, b: idx < 22 ? 1.4 : 0.4 });
      }
    }
    return arr;
  }

  // Dedicated Alt+V Push-to-Talk 3D Sonic Vortex & Concentric Acoustic Radar Rings
  function genVoicePtt() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 58) {
        // Luminous pulsing vocal singularity core
        const y = 1 - (i / 57) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const th = goldenAngle * i;
        const r = 13 + (i % 5) * 2.2;
        arr.push({
          x: Math.cos(th) * rad * r,
          y: y * r,
          z: Math.sin(th) * rad * r,
          b: 1.55,
          pttPart: 'core',
          pttA: th,
          hue: '224, 249, 255',
        });
      } else if (i < 128) {
        // Inner counter-rotating harmonic vocal wave ring (Electric Cyan)
        const k = (i - 58) / 70;
        const a = k * Math.PI * 2;
        const r = 46;
        arr.push({
          x: Math.cos(a) * r,
          y: Math.sin(a) * r * 0.84,
          z: Math.sin(a) * r * 0.54,
          b: 1.35,
          pttPart: 'ring1',
          pttA: a,
          hue: '34, 211, 238',
        });
      } else if (i < 192) {
        // Outer opposing acoustic gyro ring (Neon Violet -> Hot Coral when speaking)
        const k = (i - 128) / 64;
        const a = k * Math.PI * 2;
        const r = 72;
        arr.push({
          x: Math.cos(a) * r * 0.86,
          y: Math.sin(a) * r,
          z: Math.cos(a) * r * 0.50,
          b: 1.20,
          pttPart: 'ring2',
          pttA: a,
          hue: '168, 85, 247',
        });
      } else {
        // Expanding live acoustic sonar wavefront halo
        const k = (i - 192) / (N - 192);
        const a = k * Math.PI * 2;
        arr.push({
          x: Math.cos(a) * 86,
          y: Math.sin(a) * 86,
          z: 0,
          b: 1.05,
          pttPart: 'sonar',
          pttA: a,
          pttWave: i % 2,
          hue: '56, 189, 248',
        });
      }
    }
    return arr;
  }

  function genMusic() {
    const arr = [];
    const bars = [-58, -29, 0, 29, 58];
    const heights = [44, 78, 108, 72, 48];
    for (let i = 0; i < N; i++) {
      const bIdx = i % 5;
      const u = Math.floor(i / 5) / (N / 5 - 1);
      const h = heights[bIdx];
      const y = -h / 2 + u * h;
      const jit = ((i % 3) - 1) * 4;
      arr.push({ x: bars[bIdx] + jit, y, z: Math.sin(u * Math.PI) * 26, b: 1.25 });
    }
    return arr;
  }

  function genSpark() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      const ray = i % 8;
      const u = Math.floor(i / 8) / (N / 8 - 1);
      const a = (ray * Math.PI) / 4;
      const maxLen = ray % 2 === 0 ? 102 : 66;
      const r = 8 + Math.pow(u, 0.9) * maxLen;
      arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: (1 - u) * 30 - 10, b: 1.4 - u * 0.45 });
    }
    return arr;
  }

  function genAlert() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 140) {
        const u = i / 139;
        const jit = ((i % 5) - 2) * ((1 - u * 0.45) * 4.5);
        arr.push({ x: jit, y: -64 + u * 86, z: 26, b: 1.38 });
      } else if (i < 185) {
        const a = ((i - 140) / 45) * Math.PI * 2;
        const r = (i % 4) * 3.8;
        arr.push({ x: Math.cos(a) * r, y: 48 + Math.sin(a) * r, z: 26, b: 1.45 });
      } else {
        const a = ((i - 185) / 55) * Math.PI * 2;
        arr.push({ x: Math.cos(a) * 84, y: Math.sin(a) * 84, z: -12, b: 0.48 });
      }
    }
    return arr;
  }

  function genIdea() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 115) {
        const u = i / 114;
        const a = -Math.PI * 1.28 + u * Math.PI * 1.56;
        const r = 42;
        arr.push({ x: Math.cos(a) * r, y: -14 + Math.sin(a) * r, z: 28, b: 1.38 });
      } else if (i < 155) {
        const j = i - 115;
        const row = j % 3;
        const u = Math.floor(j / 3) / 13;
        const w = row === 2 ? 22 : 34;
        arr.push({ x: -w / 2 + u * w, y: 34 + row * 12, z: 26, b: 1.28 });
      } else if (i < 185) {
        const u = (i - 155) / 29;
        const x = -14 + u * 28;
        const y = -10 + Math.abs(x) * 0.65;
        arr.push({ x, y, z: 36, b: 1.5 });
      } else {
        const j = i - 185;
        const ray = j % 5;
        const u = Math.floor(j / 5) / 10;
        const a = -Math.PI * 0.92 + ray * (Math.PI * 0.21);
        const r = 56 + u * 30;
        arr.push({ x: Math.cos(a) * r, y: -16 + Math.sin(a) * r, z: 22, b: 1.35 - u * 0.4 });
      }
    }
    return arr;
  }

  function genProud() {
    const arr = [];
    const lensPts = (cx, count) => {
      const out = [];
      for (let k = 0; k < count; k++) {
        const u = k / count;
        let x, y;
        if (u < 0.3) { const t = u / 0.3; x = lerp(cx - 26, cx + 26, t); y = -22; }
        else if (u < 0.5) { const t = (u - 0.3) / 0.2; x = cx + 26; y = lerp(-22, 2, t); }
        else if (u < 0.8) { const t = (u - 0.5) / 0.3; x = lerp(cx + 26, cx - 26, t); y = 2 + Math.sin(t * Math.PI) * 7; }
        else { const t = (u - 0.8) / 0.2; x = cx - 26; y = lerp(2, -22, t); }
        out.push({ x, y, z: 36, b: 1.42 });
      }
      return out;
    };
    arr.push(...lensPts(-38, 72));
    arr.push(...lensPts(38, 72));
    for (let i = 144; i < N; i++) {
      if (i < 160) {
        const u = (i - 144) / 15;
        arr.push({ x: lerp(-12, 12, u), y: -18, z: 38, b: 1.4 });
      } else if (i < 182) {
        const side = i < 171 ? -38 : 38;
        const u = ((i - 160) % 11) / 10;
        arr.push({ x: side - 12 + u * 16, y: -16 + u * 18, z: 42, b: 1.5 });
      } else if (i < 216) {
        const u = (i - 182) / 33;
        const x = lerp(-22, 28, u);
        const y = 32 + Math.sin(u * Math.PI) * 9 - u * 8;
        arr.push({ x, y, z: 34, b: 1.36 });
      } else {
        const idx = i - 216;
        const a = (idx / 24) * Math.PI * 2;
        arr.push({ x: Math.cos(a) * 86, y: Math.sin(a) * 86, z: -24, b: 0.32 });
      }
    }
    return arr;
  }

  function genDizzy() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 85) {
        const u = i / 84;
        const a = u * Math.PI * 4.6;
        const r = 3 + u * 26;
        arr.push({ x: -37 + Math.cos(a) * r, y: -10 + Math.sin(a) * r, z: 34, b: 1.38, spin: -1 });
      } else if (i < 170) {
        const u = (i - 85) / 84;
        const a = u * Math.PI * 4.6;
        const r = 3 + u * 26;
        arr.push({ x: 37 + Math.cos(a) * r, y: -10 + Math.sin(a) * r, z: 34, b: 1.38, spin: 1 });
      } else if (i < 215) {
        const u = (i - 170) / 44;
        const x = lerp(-30, 30, u);
        const y = 36 + Math.sin(u * Math.PI * 3) * 7;
        arr.push({ x, y, z: 32, b: 1.3 });
      } else {
        const idx = i - 215;
        const a = (idx / 25) * Math.PI * 2;
        arr.push({ x: Math.cos(a) * 84, y: Math.sin(a) * 84, z: -22, b: 0.34 });
      }
    }
    return arr;
  }

  function genSleepy() {
    // Unified Astra/EVE Sleepy Face: peaceful downward curved lids (u u) + breathing 'o' + floating zZz!
    const arr = [];
    arr.push(...makeAstraArcEye(-26, -6, 17, 11, Math.PI * 0.12, Math.PI * 0.88, 2.2));
    arr.push(...makeAstraArcEye(26, -6, 17, 11, Math.PI * 0.12, Math.PI * 0.88, 2.2));
    // Soft breathing 'o' mouth (28 stars)
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 8.5, y: 31 + Math.sin(a) * 10.5, z: 40, b: 1.44, sleepMouth: true });
    }
    // Floating twin 'z Z' props (24 stars: 12 small z + 12 big Z)
    const addZ = (cx, cy, sz, tier) => {
      for (let k = 0; k < 12; k++) {
        const u = k / 11;
        let x, y;
        if (u < 0.34) { const s = u / 0.34; x = lerp(cx - sz, cx + sz, s); y = cy - sz; }
        else if (u < 0.67) { const s = (u - 0.34) / 0.33; x = lerp(cx + sz, cx - sz, s); y = lerp(cy - sz, cy + sz, s); }
        else { const s = (u - 0.67) / 0.33; x = lerp(cx - sz, cx + sz, s); y = cy + sz; }
        arr.push({ x, y, z: 44, b: 1.56, sleepZ: tier });
      }
    };
    addZ(32, -32, 7.5, 1);
    addZ(54, -52, 11.5, 2);
    return makeAstraFaceAura(arr);
  }

  function genAngry() {
    // Unified Astra/EVE Furious Glare: sharply slanted vertical pill eyes (\ /) + tight frown + crisp red 💢!
    const arr = [];
    const buildGlareEye = (side) => {
      const base = makeAstraPillEye(side * 25, -8, 9.2, 23, { pupilGaze: 0.38 });
      for (const pt of base) {
        const lx = pt.x - side * 25;
        const inward = clamp((-side * (lx / 9.2) + 1) * 0.5, 0, 1);
        const lidCut = -8 - 23 + (7 + inward * 21);
        if (pt.y < lidCut) pt.y = lidCut;
      }
      return base;
    };
    arr.push(...buildGlareEye(-1));
    arr.push(...buildGlareEye(1));
    // Frowning mouth (28 stars)
    for (let i = 0; i < 28; i++) {
      const row = i % 2 === 0 ? -1.1 : 1.1;
      const u = (Math.floor(i / 2) / 13) * 2 - 1;
      arr.push({ x: u * 18, y: 27 + u * u * 9 + row, z: 42, b: 1.56 });
    }
    // Crisp pulsing 💢 anger vein (24 stars)
    const veinSegs = [
      [[48, -60], [54, -52], [45, -49]],
      [[68, -60], [62, -52], [71, -49]],
      [[45, -39], [54, -43], [49, -33]],
      [[71, -39], [62, -43], [67, -33]],
    ];
    for (let i = 0; i < 24; i++) {
      const seg = veinSegs[Math.floor(i / 6)];
      const sub = i % 6;
      const tSeg = sub < 3 ? sub / 2 : (sub - 3) / 2;
      const p0 = sub < 3 ? seg[0] : seg[1];
      const p1 = sub < 3 ? seg[1] : seg[2];
      arr.push({ x: lerp(p0[0], p1[0], tSeg), y: lerp(p0[1], p1[1], tSeg), z: 48, b: 1.68, angryVein: true, hueOverride: '254, 202, 202' });
    }
    return makeAstraFaceAura(arr);
  }

  function genHand() {
    const arr = [];
    for (let i = 0; i < 64; i++) {
      const u = i / 63;
      const a = -Math.PI * 0.1 + u * Math.PI * 1.2;
      arr.push({ x: Math.cos(a) * 32, y: 22 + Math.sin(a) * 28, z: 30, b: 1.35 });
    }
    const fingers = [
      { bx: -24, len: 52, curl: -10 },
      { bx: -8, len: 60, curl: -6 },
      { bx: 8, len: 56, curl: -2 },
      { bx: 24, len: 44, curl: 4 },
    ];
    for (const f of fingers) {
      for (let k = 0; k < 34; k++) {
        const u = k / 33;
        const x = f.bx + Math.sin(u * Math.PI * 0.8) * f.curl * 0.4;
        const y = 4 - u * f.len;
        const z = 32 + Math.sin(u * Math.PI) * 18;
        arr.push({ x, y, z, b: 1.42 });
      }
    }
    for (let k = 0; k < 40; k++) {
      const u = k / 39;
      arr.push({ x: lerp(-30, -56, u) + Math.sin(u * Math.PI) * 6, y: lerp(26, -6, u), z: 36, b: 1.45 });
    }
    return arr;
  }

  function genHalo() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      const layer = i < 110 ? 0 : i < 195 ? 1 : 2;
      const count = layer === 0 ? 110 : layer === 1 ? 85 : 45;
      const idx = layer === 0 ? i : layer === 1 ? i - 110 : i - 195;
      const a = (idx / count) * Math.PI * 2 + layer * 0.42;
      const r =
        layer === 0
          ? 274 + (idx % 9) * 5.6
          : layer === 1
          ? 322 + (idx % 7) * 6.5
          : 364 + (idx % 5) * 6.8;
      const z = Math.sin(a * 3 + i) * (layer === 0 ? 24 : 38);
      arr.push({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        z,
        b: layer === 0 ? 1.15 : layer === 1 ? 1.32 : 0.68,
        haloOrbit: layer === 0 ? 0.22 : layer === 1 ? -0.16 : 0.11,
      });
    }
    return arr;
  }

  function genThinking() {
    // Unified Astra/EVE Thinking Face: curious asymmetric vertical pill eyes glancing upward + tilted pondering line + 3 orbiting thought orbs!
    const arr = [];
    arr.push(...makeAstraPillEye(-26, -15, 8.2, 24, { thinkEye: true, blinkEyeY: -15 }));
    arr.push(...makeAstraPillEye(24, -10, 8.5, 16, { thinkEye: true, blinkEyeY: -10 }));
    // Tilted pondering dash mouth (28 stars)
    for (let i = 0; i < 28; i++) {
      const row = i % 2 === 0 ? -1.1 : 1.1;
      const u = Math.floor(i / 2) / 13;
      arr.push({ x: lerp(-12, 16, u), y: lerp(30, 24, u) + Math.sin(u * Math.PI) * 3 + row, z: 42, b: 1.54 });
    }
    // 3 floating rising thought-orbs (24 stars: 8 each)
    const bPts = [{ cx: 46, cy: -40, r: 3.8 }, { cx: 58, cy: -54, r: 5.5 }, { cx: 72, cy: -68, r: 7.8 }];
    for (let i = 0; i < 24; i++) {
      const bIdx = Math.floor(i / 8);
      const a = ((i % 8) / 8) * Math.PI * 2;
      const bp = bPts[bIdx];
      arr.push({ x: bp.cx + Math.cos(a) * bp.r, y: bp.cy + Math.sin(a) * bp.r, z: 44, b: 1.58, thinkDot: bIdx + 1 });
    }
    return makeAstraFaceAura(arr);
  }

  function genOverthink() {
    const arr = [];
    for (let i = 0; i < 18; i++) {
      const u = i / 17;
      arr.push({ x: lerp(-54, -10, u), y: lerp(-34, -18, u), z: 38, b: 1.52 });
    }
    for (let i = 0; i < 18; i++) {
      const u = i / 17;
      arr.push({ x: lerp(54, 10, u), y: lerp(-34, -18, u), z: 38, b: 1.52 });
    }
    for (let i = 0; i < 18; i++) {
      const u = i / 17;
      arr.push({ x: lerp(-50, -20, u), y: lerp(-12, -2, u), z: 40, b: 1.52 });
    }
    for (let i = 0; i < 18; i++) {
      const u = i / 17;
      arr.push({ x: lerp(-20, -50, u), y: lerp(-2, 10, u), z: 40, b: 1.52 });
    }
    for (let i = 0; i < 18; i++) {
      const u = i / 17;
      arr.push({ x: lerp(50, 20, u), y: lerp(-12, -2, u), z: 40, b: 1.52 });
    }
    for (let i = 0; i < 18; i++) {
      const u = i / 17;
      arr.push({ x: lerp(20, 50, u), y: lerp(-2, 10, u), z: 40, b: 1.52 });
    }
    for (let i = 0; i < 46; i++) {
      const u = i / 45;
      arr.push({ x: lerp(-34, 34, u), y: 34 + Math.sin(u * Math.PI * 4) * 7, z: 38, b: 1.48, stressMouth: u });
    }
    const plumes = [-32, 0, 32];
    for (let i = 0; i < 60; i++) {
      const pIdx = i % 3;
      const u = Math.floor(i / 3) / 19;
      arr.push({
        x: plumes[pIdx] + Math.sin(u * Math.PI * 2.5) * 8,
        y: -46 - u * 44,
        z: 30,
        b: 1.45 - u * 0.55,
        steamU: u,
        steamLane: pIdx,
      });
    }
    while (arr.length < N) {
      const idx = arr.length - 214;
      const a = (idx / 26) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 86, y: Math.sin(a) * 86, z: -24, b: 0.45 });
    }
    return arr;
  }

  function genPainting() {
    const arr = [];
    const corners = [[-66, -54, 1, 1], [66, -54, -1, 1], [66, 54, -1, -1], [-66, 54, 1, -1]];
    for (let c = 0; c < 4; c++) {
      const [cx, cy, sx, sy] = corners[c];
      for (let k = 0; k < 12; k++) {
        const arm = k < 6 ? 0 : 1;
        const u = (k % 6) / 5;
        const x = arm === 0 ? cx + sx * u * 24 : cx;
        const y = arm === 1 ? cy + sy * u * 20 : cy;
        arr.push({ x, y, z: -12, b: 0.65, paintFrame: true });
      }
    }
    for (let i = 0; i < 116; i++) {
      const lag = i / 115;
      arr.push({ x: 0, y: 0, z: 26, b: 1.55 - lag * 0.85, paintTrailLag: lag, paintHue: i % 4 });
    }
    for (let i = 0; i < 40; i++) {
      const u = i / 39;
      const spread = u < 0.2 ? (1 - u / 0.2) * 2.5 : (u - 0.2) * 2.2;
      const jit = ((i % 3) - 1) * spread;
      arr.push({
        x: u * 44 + jit * 0.4,
        y: -u * 52 + jit * 0.4,
        z: 42 + u * 12,
        b: u < 0.25 ? 1.65 : 1.18 - u * 0.3,
        paintStylus: u,
      });
    }
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r = 68 + (i % 5) * 7;
      arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: -18, b: 0.72, paintDustIdx: i, paintHue: i % 4 });
    }
    return arr;
  }

  function genCalculating() {
    const arr = [];
    const s = 54;
    const verts = [
      [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
      [-s, -s, s],  [s, -s, s],  [s, s, s],  [-s, s, s],
    ];
    const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    for (let e = 0; e < edges.length; e++) {
      const p0 = verts[edges[e][0]];
      const p1 = verts[edges[e][1]];
      for (let k = 0; k < 13; k++) {
        const u = k / 12;
        arr.push({ x: lerp(p0[0], p1[0], u), y: lerp(p0[1], p1[1], u), z: lerp(p0[2], p1[2], u), b: 1.24, calcCube: true });
      }
    }
    for (let i = 0; i < 25; i++) {
      const u = i / 24;
      arr.push({ x: lerp(-24, 24, u), y: 0, z: 0, b: 1.5, calcCore: true });
    }
    for (let i = 0; i < 25; i++) {
      const u = i / 24;
      arr.push({ x: 0, y: lerp(-24, 24, u), z: 0, b: 1.5, calcCore: true });
    }
    while (arr.length < N) {
      const idx = arr.length - 206;
      const a = (idx / 34) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 90, y: Math.sin(a) * 90, z: Math.sin(a * 2) * 28, b: 0.56, orbitRing: 1 });
    }
    return arr;
  }

  function genScanning() {
    const base = genEye();
    return base.map((pt, idx) => ({ ...pt, scanBeam: idx >= 190 }));
  }

  // =========================================================================
  // 14 NEW EXPRESSIONS (TOTAL 42): LoL Crest, Gaming Pad, Trophy, GG, Cry,
  // Laugh, Shock, Blush, Nerd, Fire, Rocket, Shield, Butterfly & Morning Sun!
  // =========================================================================
  function genLol() {
    // Dedicated League of Legends Crest: Iconic Gold Stylized "L" + Rotating Hextech Cyan Rift Ring!
    const arr = [];
    // Vertical spine of the bold stylized "L" (x = -30..-14, y = -58..52)
    for (let i = 0; i < 62; i++) {
      const col = i % 2;
      const u = Math.floor(i / 2) / 30;
      const serif = u < 0.08 ? -8 * (1 - u / 0.08) : 0;
      arr.push({ x: -28 + col * 13 + serif, y: lerp(-56, 50, u), z: 38, b: 1.55, lolGold: true });
    }
    // Diagonal bevel + wide sculpted horizontal base of "L" (x = -28..46, y = 38..52)
    for (let i = 0; i < 54; i++) {
      const row = i % 2;
      const u = Math.floor(i / 2) / 26;
      const tipLift = u > 0.82 ? -(u - 0.82) * 48 : 0;
      arr.push({ x: lerp(-28, 46, u), y: 40 + row * 11 + tipLift, z: 38, b: 1.55, lolGold: true });
    }
    // Top-left gold crown cap & diamond notch
    for (let i = 0; i < 16; i++) {
      const u = i / 15;
      arr.push({ x: lerp(-38, -8, u), y: -56 + Math.abs(u - 0.5) * 6, z: 40, b: 1.6, lolGold: true });
    }
    // Outer Hextech Summoner's Rift Ring + 6 rotating hex-runes (Hextech Cyan!)
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * Math.PI * 2;
      const r = i % 14 === 0 ? 84 : 76;
      arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: 10, b: i % 14 === 0 ? 1.6 : 1.15, lolRing: 1 });
    }
    // Inner glowing rift arcs
    while (arr.length < N) {
      const idx = arr.length - 216;
      const a = (idx / 24) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 62, y: Math.sin(a) * 62, z: -12, b: 0.72, lolRing: -1 });
    }
    return arr;
  }

  function genGaming() {
    // Sleek Glowing Gamepad Controller: sculpted twin grips + D-Pad + 4 pulsing ABXY buttons!
    const arr = [];
    const outline = [
      [-42, -32], [42, -32], [68, -14], [78, 28], [62, 52], [40, 44],
      [26, 20], [-26, 20], [-40, 44], [-62, 52], [-78, 28], [-68, -14], [-42, -32],
    ];
    const segs = outline.length - 1;
    for (let i = 0; i < 132; i++) {
      const seg = Math.floor((i / 132) * segs);
      const u = (i / 132) * segs - seg;
      const p0 = outline[seg];
      const p1 = outline[Math.min(segs, seg + 1)];
      arr.push({ x: lerp(p0[0], p1[0], u), y: lerp(p0[1], p1[1], u), z: 28, b: 1.38 });
    }
    // Left D-Pad (+)
    for (let i = 0; i < 20; i++) {
      const u = i / 19;
      arr.push({ x: lerp(-50, -24, u), y: -4, z: 40, b: 1.55 });
    }
    for (let i = 0; i < 20; i++) {
      const u = i / 19;
      arr.push({ x: -37, y: lerp(-17, 9, u), z: 40, b: 1.55 });
    }
    // Right 4 ABXY diamond buttons
    const btns = [[38, -16], [51, -4], [38, 8], [25, -4]];
    for (let b = 0; b < 4; b++) {
      for (let k = 0; k < 11; k++) {
        const a = (k / 11) * Math.PI * 2;
        arr.push({ x: btns[b][0] + Math.cos(a) * 5, y: btns[b][1] + Math.sin(a) * 5, z: 42, b: 1.62, gameBtn: b + 1 });
      }
    }
    // Center Xbox/Guide glow dot
    while (arr.length < N) {
      const idx = arr.length - 216;
      const a = (idx / 24) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 9, y: -12 + Math.sin(a) * 9, z: 36, b: 1.35 });
    }
    return arr;
  }

  function genTrophy() {
    // Golden Championship Cup + Victory Fireworks!
    const arr = [];
    // Cup rim + bowl
    for (let i = 0; i < 36; i++) {
      const u = i / 35;
      arr.push({ x: lerp(-40, 40, u), y: -54, z: 34, b: 1.52 });
    }
    for (let i = 0; i < 74; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const u = Math.floor(i / 2) / 36;
      const w = lerp(40, 12, Math.pow(u, 0.85));
      arr.push({ x: side * w, y: lerp(-54, 16, u), z: 32, b: 1.44 });
    }
    // Left & right handles
    for (let i = 0; i < 44; i++) {
      const side = i < 22 ? -1 : 1;
      const u = (i % 22) / 21;
      const a = -Math.PI * 0.45 + u * Math.PI * 0.9;
      arr.push({ x: side * (36 + Math.cos(a) * 24), y: -22 + Math.sin(a) * 24, z: 28, b: 1.36 });
    }
    // Stem + pedestal base
    for (let i = 0; i < 24; i++) {
      const u = i / 23;
      arr.push({ x: ((i % 3) - 1) * 4, y: lerp(16, 48, u), z: 32, b: 1.4 });
    }
    for (let i = 0; i < 30; i++) {
      const u = i / 29;
      const row = i % 2;
      arr.push({ x: lerp(-34, 34, u), y: 50 + row * 12, z: 34, b: 1.45 });
    }
    // Twinkling victory sparks above cup
    while (arr.length < N) {
      const idx = arr.length - 208;
      const a = (idx / 32) * Math.PI * 2;
      const r = 64 + (idx % 4) * 9;
      arr.push({ x: Math.cos(a) * r, y: -12 + Math.sin(a) * r, z: -12, b: 1.25, sparkIdx: idx });
    }
    return arr;
  }

  function genCry() {
    // Cute crying eyes + falling shimmering tear streams
    const arr = [];
    for (let i = 0; i < 40; i++) {
      const u = i / 39;
      arr.push({ x: lerp(-54, -14, u), y: -14 - Math.sin(u * Math.PI) * 10, z: 36, b: 1.44 });
    }
    for (let i = 0; i < 40; i++) {
      const u = i / 39;
      arr.push({ x: lerp(14, 54, u), y: -14 - Math.sin(u * Math.PI) * 10, z: 36, b: 1.44 });
    }
    // Wobbly sad mouth
    for (let i = 0; i < 44; i++) {
      const u = i / 43;
      const a = Math.PI * 1.15 + u * Math.PI * 0.7;
      arr.push({ x: Math.cos(a) * 26, y: 44 + Math.sin(a) * 14, z: 34, b: 1.38 });
    }
    // Animated falling tears on both sides
    for (let i = 0; i < 84; i++) {
      const side = i % 2 === 0 ? -34 : 34;
      const u = Math.floor(i / 2) / 41;
      arr.push({ x: side + ((i % 4) - 1.5) * 3.5, y: -4 + u * 72, z: 38, b: 1.48 - u * 0.4, tearSide: side, tearU: u });
    }
    while (arr.length < N) {
      const idx = arr.length - 208;
      const a = (idx / 32) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 86, y: Math.sin(a) * 86, z: -24, b: 0.34 });
    }
    return arr;
  }

  function genLaugh() {
    // Unified Astra/EVE Laugh: crisp thick '> <' light eyes + wide joyful D-laugh + cheer glints!
    const arr = [];
    arr.push(...makeAstraChevronEye(-27, -10, 1));
    arr.push(...makeAstraChevronEye(27, -10, -1));
    // Open D laugh mouth (28 stars)
    for (let i = 0; i < 10; i++) {
      const u = i / 9;
      arr.push({ x: lerp(-24, 24, u), y: 18, z: 42, b: 1.56 });
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 17) * Math.PI;
      arr.push({ x: Math.cos(a) * 24, y: 18 + Math.sin(a) * 24, z: 42, b: 1.54 });
    }
    // Rosy cheer sparkles (24 stars)
    for (const side of [-55, 55]) {
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        arr.push({ x: side + Math.cos(a) * 6.5, y: 12 + Math.sin(a) * 4, z: 42, b: 1.52, hueOverride: '253, 224, 71' });
      }
    }
    return makeAstraFaceAura(arr);
  }

  function genShock() {
    // Unified Astra/EVE Shock: tall dilated vertical O_O pill eyes tracking cursor + small 'o' mouth + shock rays!
    const arr = [];
    arr.push(...makeAstraPillEye(-26, -10, 11.5, 31, { blinkEyeY: -10, pupilGaze: 0.55 }));
    arr.push(...makeAstraPillEye(26, -10, 11.5, 31, { blinkEyeY: -10, pupilGaze: 0.55 }));
    // Crisp small surprised 'o' mouth (28 stars)
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 10, y: 34 + Math.sin(a) * 13, z: 42, b: 1.58 });
    }
    // 6 crisp radial surprise lines (24 stars: 4 per ray)
    for (let i = 0; i < 24; i++) {
      const ray = Math.floor(i / 4);
      const u = (i % 4) / 3;
      const a = -Math.PI * 0.85 + ray * (Math.PI * 0.34);
      arr.push({ x: Math.cos(a) * (66 + u * 20), y: Math.sin(a) * (66 + u * 20), z: 26, b: 1.44 - u * 0.35 });
    }
    return makeAstraFaceAura(arr);
  }

  function genSun() {
    // Warm Radiant Morning Sun with 12 pulsing sunbeams!
    const arr = [];
    for (let i = 0; i < 108; i++) {
      const a = (i / 108) * Math.PI * 2;
      const r = i < 72 ? 36 : 24;
      arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: 32, b: 1.55 });
    }
    for (let i = 0; i < 132; i++) {
      const ray = i % 12;
      const u = Math.floor(i / 12) / 10;
      const a = (ray / 12) * Math.PI * 2;
      const len = ray % 2 === 0 ? 44 : 30;
      const r = 46 + u * len;
      arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: 24, b: 1.45 - u * 0.5, sunRay: ray });
    }
    return arr;
  }

  // =========================================================================
  // 32 NEW LIVELY & LEAGUE OF LEGENDS SKILL EXPRESSIONS (TOTAL 74!)
  // =========================================================================
  function padToN(arr, zBack = -24) {
    while (arr.length > N) arr.pop();
    const start = arr.length;
    while (arr.length < N) {
      const idx = arr.length - start;
      const a = (idx / Math.max(1, N - start)) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 86, y: Math.sin(a) * 86, z: zBack, b: 0.34 });
    }
    return arr;
  }

  // --- 16 NEW LEAGUE OF LEGENDS SKILLS & ICONS ---
  function genYasuoQ() {
    // Yasuo Q3 — Bão Kiếm (Hasagi Spinning Cyclone Tornado + Orbiting Wind Blades!)
    const arr = [];
    for (let i = 0; i < 186; i++) {
      const u = i / 185; // 0 = bottom tip, 1 = wide swirling top
      const y = lerp(70, -68, u);
      const r = 10 + Math.pow(u, 0.92) * 58 + (i % 3) * 3.5;
      const a = u * Math.PI * 10 + (i % 3) * ((Math.PI * 2) / 3);
      arr.push({
        x: Math.cos(a) * r,
        y,
        z: Math.sin(a) * r * 0.72,
        b: 1.55 - u * 0.25,
        yasuoCycloneU: u,
        yasuoCycloneA: a,
        yasuoCycloneR: r,
        hueOverride: i % 4 === 0 ? '240, 253, 255' : '56, 189, 248',
      });
    }
    // Orbiting sharp steel wind-slashes around the tornado
    for (let i = 0; i < 54; i++) {
      const blade = i < 27 ? 0 : 1;
      const u = (i % 27) / 26;
      const a = blade * Math.PI + u * 1.45;
      const r = 68 + Math.sin(u * Math.PI) * 14;
      arr.push({
        x: Math.cos(a) * r,
        y: (blade === 0 ? -18 : 22) + (u - 0.5) * 36,
        z: Math.sin(a) * r * 0.6,
        b: 1.62,
        yasuoBlade: blade === 0 ? 1 : -1,
        hueOverride: '224, 242, 254',
      });
    }
    return padToN(arr);
  }

  function genYasuoW() {
    // Yasuo W — Tường Gió (Majestic Arched Wind Wall deflecting sparkling projectiles!)
    const arr = [];
    // Curved glowing vertical wind curtain (6 flowing horizontal wind streams)
    for (let i = 0; i < 168; i++) {
      const band = i % 6;
      const u = Math.floor(i / 6) / 27;
      const x = lerp(-76, 76, u);
      const archY = -Math.cos((u - 0.5) * Math.PI) * 18;
      const y = lerp(-46, 48, band / 5) + archY;
      const z = Math.cos((u - 0.5) * Math.PI) * 38;
      arr.push({
        x, y, z,
        b: 1.48 - Math.abs(u - 0.5) * 0.45,
        windWallU: u,
        windWallBand: band,
        hueOverride: band % 2 === 0 ? '56, 189, 248' : '186, 230, 253',
      });
    }
    // Outer wind pillar borders
    for (let i = 0; i < 36; i++) {
      const side = i < 18 ? -76 : 76;
      const u = (i % 18) / 17;
      arr.push({ x: side, y: lerp(-46, 52, u), z: 12, b: 1.55, hueOverride: '240, 253, 255' });
    }
    // 3 enemy energy orbs bouncing/deflecting off the front of the Wind Wall!
    for (let i = 0; i < 36; i++) {
      const orbIdx = Math.floor(i / 12);
      const k = i % 12;
      const a = (k / 12) * Math.PI * 2;
      const ox = (orbIdx - 1) * 44;
      const oy = orbIdx === 1 ? -10 : 14;
      arr.push({
        x: ox + Math.cos(a) * 7,
        y: oy + Math.sin(a) * 7,
        z: 56,
        b: 1.65,
        wallDeflectIdx: orbIdx + 1,
        hueOverride: '251, 191, 36',
      });
    }
    return padToN(arr);
  }

  function genLeeSinR() {
    // Lee Sin R — Nộ Long Cước (Dragon's Rage: Fiery Dragon Head + Blasting Sonic Kick Rings!)
    const arr = [];
    // Roaring dragon snout + jaw + fiery mane on left
    const outline = [
      [-76, -34], [-42, -52], [-14, -44], [10, -24], [24, -12], [-6, -2],
      [18, 12], [-8, 24], [-44, 24], [-72, 6], [-58, -12], [-76, -34],
    ];
    const segs = outline.length - 1;
    for (let i = 0; i < 110; i++) {
      const seg = Math.floor((i / 110) * segs);
      const u = (i / 110) * segs - seg;
      const p0 = outline[seg], p1 = outline[Math.min(segs, seg + 1)];
      arr.push({ x: lerp(p0[0], p1[0], u), y: lerp(p0[1], p1[1], u), z: 34, b: 1.52, hueOverride: '251, 146, 60' });
    }
    // Fierce glowing golden eye
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      arr.push({ x: -24 + Math.cos(a) * 6, y: -24 + Math.sin(a) * 4, z: 44, b: 1.65, hueOverride: '254, 240, 138' });
    }
    // 3 expanding sonic kick shockwave rings blasting forward to the right!
    for (let i = 0; i < 112; i++) {
      const ring = i % 3;
      const k = Math.floor(i / 3) / 37;
      const a = k * Math.PI * 2;
      const r = 18 + ring * 16;
      arr.push({
        x: 26 + ring * 22 + Math.cos(a) * (r * 0.35),
        y: Math.sin(a) * r,
        z: 24 + Math.cos(a) * 14,
        b: 1.55 - ring * 0.2,
        sonicRing: ring + 1,
        hueOverride: ring === 0 ? '253, 224, 71' : '249, 115, 22',
      });
    }
    return padToN(arr);
  }

  function genZedR() {
    // Zed R — Dấu Ấn Tử Thần (Spinning 4-Blade Shadow Shuriken + Pulsing Crimson X Death Mark!)
    const arr = [];
    // Spinning 4-blade razor shuriken in center
    for (let b = 0; b < 4; b++) {
      const baseA = (b * Math.PI) / 2;
      for (let k = 0; k < 34; k++) {
        const u = k / 33;
        const r = 14 + u * 54;
        const sweep = baseA + Math.pow(u, 1.3) * 0.72 + (k % 2 === 0 ? 0.14 * (1 - u) : -0.14 * (1 - u));
        arr.push({
          x: Math.cos(sweep) * r,
          y: 12 + Math.sin(sweep) * r,
          z: 32,
          b: 1.48,
          zedBlade: true,
          hueOverride: '192, 132, 252',
        });
      }
    }
    // Center shuriken ring
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 12, y: 12 + Math.sin(a) * 12, z: 38, b: 1.6, zedBlade: true, hueOverride: '248, 113, 113' });
    }
    // Hovering Crimson Death Mark "X" above!
    for (let i = 0; i < 40; i++) {
      const arm = i < 20 ? 0 : 1;
      const u = (i % 20) / 19;
      const x = arm === 0 ? lerp(-24, 24, u) : lerp(24, -24, u);
      const y = lerp(-76, -34, u);
      arr.push({ x, y, z: 44, b: 1.65, zedMark: true, hueOverride: '239, 68, 68' });
    }
    // Shadow wisps
    return padToN(arr);
  }

  function genLuxR() {
    // Lux R — Cầu Vồng Tối Thượng (Final Spark Prismatic Laser Blast!)
    const arr = [];
    // Charging radiant star core on the left (x = -62)
    for (let i = 0; i < 58; i++) {
      const a = (i / 58) * Math.PI * 2;
      const r = i < 32 ? 22 : 10 + (i % 5) * 2.5;
      arr.push({ x: -62 + Math.cos(a) * r, y: Math.sin(a) * r, z: 40, b: 1.65, luxCore: true, hueOverride: '254, 240, 138' });
    }
    // Blazing horizontal rainbow beam shooting left -> right (x = -44..88)
    const prism = ['254, 249, 195', '125, 211, 252', '244, 114, 182', '192, 132, 252', '52, 211, 153'];
    for (let i = 0; i < 146; i++) {
      const lane = i % 5;
      const u = Math.floor(i / 5) / 29;
      const spread = (lane - 2) * (5 + u * 5.5);
      arr.push({
        x: lerp(-46, 90, u),
        y: spread,
        z: 36,
        b: lane === 2 ? 1.68 : 1.42,
        luxBeamU: u,
        luxLane: lane,
        hueOverride: prism[lane],
      });
    }
    // Shockwave flare rings around blast muzzle
    for (let i = 0; i < 36; i++) {
      const ring = i < 18 ? 0 : 1;
      const a = ((i % 18) / 18) * Math.PI * 2;
      const r = ring === 0 ? 34 : 50;
      arr.push({ x: -34 + ring * 26 + Math.cos(a) * 9, y: Math.sin(a) * r, z: 24, b: 1.35, hueOverride: '253, 224, 71' });
    }
    return padToN(arr);
  }

  function genLolMastery() {
    // Mastery 7 Emote — Thông Thạo 7 (Iconic Winged Hextech Cyan & Gold Diamond Flex!)
    const arr = [];
    // Center Gold Diamond Frame
    const diam = [[0, -56], [38, 0], [0, 56], [-38, 0], [0, -56]];
    for (let i = 0; i < 76; i++) {
      const seg = Math.floor((i / 76) * 4);
      const u = (i / 76) * 4 - seg;
      const p0 = diam[seg], p1 = diam[seg + 1];
      arr.push({ x: lerp(p0[0], p1[0], u), y: lerp(p0[1], p1[1], u), z: 40, b: 1.62, hueOverride: '251, 191, 36' });
    }
    // Glowing Hextech Cyan Inner Gem
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r = i < 20 ? 17 : 8;
      arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * (r * 1.25), z: 46, b: 1.68, masteryGem: true, hueOverride: '56, 189, 248' });
    }
    // Sweeping Majestic Left & Right Hextech Wings (3 feather tiers each!)
    for (let side of [-1, 1]) {
      for (let tier = 0; tier < 3; tier++) {
        for (let k = 0; k < 20; k++) {
          const u = k / 19;
          const x = side * lerp(34, 88 - tier * 10, u);
          const y = (-26 + tier * 24) - Math.sin(u * Math.PI * 0.75) * (24 - tier * 5);
          arr.push({
            x, y,
            z: 30 - u * 10,
            b: 1.52 - u * 0.2,
            wingSide: side,
            hueOverride: tier === 0 ? '56, 189, 248' : '251, 191, 36',
          });
        }
      }
    }
    // Crown tip gem above diamond
    return padToN(arr, 18);
  }

  function genLolPing() {
    // Enemy Missing Ping "?" — Iconic Golden League "?" + Expanding Radar Shockwaves!
    const arr = [];
    // Bold crisp "?" hook
    for (let i = 0; i < 96; i++) {
      const u = i / 95;
      const a = Math.PI * 1.12 + u * Math.PI * 1.48;
      const r = 30 + ((i % 2) - 0.5) * 6;
      arr.push({ x: Math.cos(a) * r, y: -32 + Math.sin(a) * r, z: 42, b: 1.65, pingBody: true, hueOverride: '250, 204, 21' });
    }
    // "?" vertical stem
    for (let i = 0; i < 30; i++) {
      const u = i / 29;
      arr.push({ x: ((i % 2) - 0.5) * 4, y: lerp(-2, 22, u), z: 42, b: 1.65, pingBody: true, hueOverride: '250, 204, 21' });
    }
    // "?" bold glowing dot
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 7, y: 40 + Math.sin(a) * 7, z: 44, b: 1.7, pingBody: true, hueOverride: '254, 240, 138' });
    }
    // 2 expanding flat radar ping rings beneath!
    for (let i = 0; i < 90; i++) {
      const ring = i < 45 ? 0 : 1;
      const a = ((i % 45) / 45) * Math.PI * 2;
      arr.push({
        x: Math.cos(a) * 52,
        y: 54 + Math.sin(a) * 18,
        z: 18,
        b: 1.4,
        pingRing: ring + 1,
        pingA: a,
        hueOverride: '250, 204, 21',
      });
    }
    return padToN(arr);
  }

  function genLolDefeat() {
    // Sympathetic Defeat Consolation: gentle droopy eyes + falling tear glints + healing rose-gold cracked heart!
    const arr = [];
    for (let i = 0; i < 32; i++) {
      const u = i / 31;
      arr.push({ x: lerp(-50, -14, u), y: -32 + Math.sin(u * Math.PI) * -9 + u * 6, z: 38, b: 1.48, hueOverride: '147, 197, 253' });
    }
    for (let i = 0; i < 32; i++) {
      const u = i / 31;
      arr.push({ x: lerp(14, 50, u), y: -26 + Math.sin(u * Math.PI) * -9 - u * 6, z: 38, b: 1.48, hueOverride: '147, 197, 253' });
    }
    for (let i = 0; i < 36; i++) {
      const side = i % 2 === 0 ? -34 : 34;
      const u = Math.floor(i / 2) / 17;
      arr.push({ x: side + ((i % 3) - 1) * 2.5, y: -18 + u * 44, z: 40, b: 1.42 - u * 0.35, defeatTear: true, defeatTearU: u, hueOverride: '125, 211, 252' });
    }
    for (let i = 0; i < 108; i++) {
      const u = (i / 107) * Math.PI * 2;
      const shell = 0.78 + (i % 3) * 0.11;
      const hx = 16 * Math.pow(Math.sin(u), 3) * 2.25 * shell;
      const hy = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * 2.15 * shell;
      const side = hx < 0 ? -1 : 1;
      arr.push({
        x: hx + side * 3.5,
        y: 34 + hy,
        z: 36 + Math.sin(u * 2) * 8,
        b: 1.54,
        defeatHeartSide: side,
        hueOverride: i % 5 === 0 ? '253, 224, 71' : '251, 113, 133',
      });
    }
    for (let i = 0; i < 16; i++) {
      const u = i / 15;
      const zig = (i % 2 === 0 ? -3.2 : 3.2) * (1 - u * 0.4);
      arr.push({ x: zig, y: 18 + u * 36, z: 44, b: 1.66, defeatSeam: true, hueOverride: '254, 240, 138' });
    }
    return padToN(arr);
  }

  function genLolPenta() {
    // PENTAKILL — Blazing 5-Pointed Championship Starburst + 5 Orbiting Kill-Flames!
    const arr = [];
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? 74 : 30;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    pts.push(pts[0]);
    for (let i = 0; i < 150; i++) {
      const seg = Math.floor((i / 150) * 10);
      const u = (i / 150) * 10 - seg;
      const p0 = pts[seg], p1 = pts[seg + 1];
      arr.push({ x: lerp(p0[0], p1[0], u), y: lerp(p0[1], p1[1], u), z: 38, b: 1.62, hueOverride: '251, 191, 36' });
    }
    // 5 orbiting fiery kill-orbs (1 for each kill of the Pentakill!)
    for (let k = 0; k < 5; k++) {
      const baseA = (k / 5) * Math.PI * 2;
      for (let j = 0; j < 18; j++) {
        const a = (j / 18) * Math.PI * 2;
        arr.push({
          x: Math.cos(baseA) * 78 + Math.cos(a) * 7,
          y: Math.sin(baseA) * 78 + Math.sin(a) * 7,
          z: 42,
          b: 1.68,
          pentaKillIdx: k,
          pentaSubA: a,
          hueOverride: '239, 68, 68',
        });
      }
    }
    return padToN(arr);
  }

  function genSmirk() {
    // Unified Astra/EVE Cheeky Smirk: half-lidded sleek vertical eyes + sly crooked grin!
    const arr = [];
    const buildHalfEye = (cx, topCut) => {
      const base = makeAstraPillEye(cx, -8, 9.0, 22, { blinkEyeY: -8, pupilGaze: 0.48 });
      for (const pt of base) {
        if (pt.y < topCut) pt.y = topCut;
      }
      return base;
    };
    arr.push(...buildHalfEye(-25, -18)); // left sly half-lid
    arr.push(...buildHalfEye(25, -26));  // right slightly raised cocked look
    // Crooked upward smirk (28 stars)
    for (let i = 0; i < 28; i++) {
      const row = i % 2 === 0 ? -1.1 : 1.1;
      const u = Math.floor(i / 2) / 13;
      arr.push({ x: lerp(-16, 26, u), y: lerp(31, 17, Math.pow(u, 1.55)) + Math.sin(u * Math.PI) * 5 + row, z: 42, b: 1.58 });
    }
    // Raised brow glint above right eye (24 stars)
    for (let i = 0; i < 24; i++) {
      const u = i / 23;
      arr.push({ x: lerp(12, 42, u), y: -38 - Math.sin(u * Math.PI) * 6, z: 44, b: 1.52 });
    }
    return makeAstraFaceAura(arr);
  }

  function genYawn() {
    // Unified Astra/EVE Drowsy Yawn: curved soft drowsy eyes + expanding oval yawn!
    const arr = [];
    arr.push(...makeAstraArcEye(-26, -16, 16, 9, Math.PI * 1.1, Math.PI * 1.9, 2.0));
    arr.push(...makeAstraArcEye(26, -16, 16, 9, Math.PI * 1.1, Math.PI * 1.9, 2.0));
    // Pulsing oval yawn mouth (28 stars outer + 24 stars inner glow)
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 19, y: 24 + Math.sin(a) * 26, z: 42, b: 1.56, yawnMouth: true });
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 12, y: 24 + Math.sin(a) * 17, z: 44, b: 1.44, yawnMouth: true });
    }
    return makeAstraFaceAura(arr);
  }

  function genSweat() {
    // Relief / Awkward Smile + Oversized Animated Blue Sweat Drop!
    const arr = [];
    for (let side of [-32, 32]) {
      for (let k = 0; k < 38; k++) {
        const u = k / 37;
        const a = Math.PI * 1.1 + u * Math.PI * 0.8;
        arr.push({ x: side + Math.cos(a) * 18, y: -8 + Math.sin(a) * 16, z: 36, b: 1.46 });
      }
    }
    // Wide awkward open grin
    for (let i = 0; i < 64; i++) {
      const u = i / 63;
      const a = Math.PI * 0.1 + u * Math.PI * 0.8;
      arr.push({ x: Math.cos(a) * 34, y: 18 + Math.sin(a) * 22, z: 36, b: 1.44 });
    }
    // Giant shiny blue sweat-drop sliding down upper-right temple!
    for (let i = 0; i < 52; i++) {
      const u = i / 51;
      const a = u * Math.PI * 2;
      const rx = Math.sin(a) * 12 * (0.65 + 0.35 * Math.cos(a));
      const ry = -Math.cos(a) * 22;
      arr.push({ x: 58 + rx, y: -32 + ry, z: 44, b: 1.65, sweatDrop: true, hueOverride: '56, 189, 248' });
    }
    return padToN(arr);
  }

  function genCat() {
    // Adorable Star Cat (:3 mouth + pointy twitching ears + cute whiskers!)
    const arr = [];
    // Left & right pointy cat ears
    const leftEar = [[-60, -14], [-54, -70], [-14, -42]];
    const rightEar = [[14, -42], [54, -70], [60, -14]];
    for (const [ear, side] of [[leftEar, -1], [rightEar, 1]]) {
      for (let k = 0; k < 44; k++) {
        const seg = k < 22 ? 0 : 1;
        const u = (k % 22) / 21;
        arr.push({ x: lerp(ear[seg][0], ear[seg + 1][0], u), y: lerp(ear[seg][1], ear[seg + 1][1], u), z: 36, b: 1.54, catEarSide: side });
      }
    }
    // Bright cute round eyes + cursor-tracking pupils!
    for (let side of [-26, 26]) {
      for (let k = 0; k < 20; k++) {
        const a = (k / 20) * Math.PI * 2;
        arr.push({ x: side + Math.cos(a) * 12, y: -8 + Math.sin(a) * 12, z: 40, b: 1.56, blinkEyeY: -8 });
      }
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        arr.push({ x: side + Math.cos(a) * 4.5, y: -8 + Math.sin(a) * 4.5, z: 46, b: 1.68, pupilGaze: 0.55, blinkEyeY: -8 });
      }
    }
    // Iconic ":3" cat mouth!
    for (let i = 0; i < 44; i++) {
      const left = i < 22;
      const u = (i % 22) / 21;
      const a = u * Math.PI;
      arr.push({ x: (left ? -14 : 14) + Math.cos(a) * 14, y: 20 + Math.sin(a) * 13, z: 40, b: 1.54, hueOverride: '251, 165, 195' });
    }
    // 6 Whiskers (3 left, 3 right)
    for (let side of [-1, 1]) {
      for (let w = 0; w < 3; w++) {
        for (let k = 0; k < 10; k++) {
          const u = k / 9;
          arr.push({ x: side * lerp(42, 82, u), y: (w - 1) * 14 + 12 + (w - 1) * u * 6, z: 34, b: 1.4, catWhisker: side * (w + 1), catWhiskerU: u });
        }
      }
    }
    return padToN(arr);
  }

  // --- 3 ULTRA-CUTE CURSOR-TRACKING EXPRESSIONS ---
  function genPeekCursor() {
    // Tall sleek vertical pill eyes (||) + small straight mouth (—) that truly track the mouse 360°
    // and progressively squint/slant into an irritated glare (amber -> red + 💢) if cursor whips too fast!
    const arr = [];
    const halfW = 8.5;
    const halfH = 26;
    const straightH = halfH - halfW; // 17.5px vertical straight flanks + 8.5px semicircular caps

    function samplePillPerimeter(u) {
      // Uniform-ish perimeter walk around vertical capsule centered at (0,0)
      const perimTop = Math.PI * halfW;
      const sideLen = straightH * 2;
      const total = 2 * perimTop + 2 * sideLen;
      let d = ((u % 1) + 1) % 1 * total;
      if (d < perimTop) {
        const a = Math.PI + (d / perimTop) * Math.PI;
        return { x: Math.cos(a) * halfW, y: -straightH + Math.sin(a) * halfW };
      }
      d -= perimTop;
      if (d < sideLen) {
        return { x: halfW, y: -straightH + d };
      }
      d -= sideLen;
      if (d < perimTop) {
        const a = (d / perimTop) * Math.PI;
        return { x: Math.cos(a) * halfW, y: straightH + Math.sin(a) * halfW };
      }
      d -= perimTop;
      return { x: -halfW, y: straightH - d };
    }

    // Two tall vertical pill eyes (72 stars each = 144 stars)
    for (const side of [-1, 1]) {
      const cx = side * 24;
      const cy = -9;
      for (let k = 0; k < 52; k++) {
        const pt = samplePillPerimeter(k / 52);
        arr.push({
          x: cx + pt.x,
          y: cy + pt.y,
          z: 42,
          b: 1.56,
          peekEye: side,
          peekRelX: pt.x / halfW,
          peekRelY: pt.y / halfH,
          peekLocalX: pt.x,
          peekLocalY: pt.y,
          peekCx: cx,
          peekCy: cy,
        });
      }
      // Crisp luminous inner core fill so the vertical eyes read clearly on light & dark backgrounds
      for (let k = 0; k < 20; k++) {
        const col = k % 2 === 0 ? -1 : 1;
        const rowU = Math.floor(k / 2) / 9; // 0..1
        const lx = col * 3.4;
        const ly = lerp(-18, 18, rowU);
        arr.push({
          x: cx + lx,
          y: cy + ly,
          z: 46,
          b: 1.66,
          peekEye: side,
          peekRelX: lx / halfW,
          peekRelY: ly / halfH,
          peekLocalX: lx,
          peekLocalY: ly,
          peekCx: cx,
          peekCy: cy,
          peekCore: true,
        });
      }
    }

    // Cute small straight horizontal mouth directly below (28 stars)
    for (let i = 0; i < 28; i++) {
      const row = i % 2 === 0 ? -1.1 : 1.1;
      const u = (Math.floor(i / 2) / 13) * 2 - 1; // -1..1
      arr.push({
        x: u * 13.5,
        y: 30 + row,
        z: 42,
        b: 1.56,
        peekMouthU: u,
        peekMouthRow: row,
      });
    }

    // 24 outer stars that smoothly assemble into a crisp pulsing red 💢 anger vein when annoyed!
    const veinSegs = [
      [[48, -60], [54, -52], [45, -49]],
      [[68, -60], [62, -52], [71, -49]],
      [[45, -39], [54, -43], [49, -33]],
      [[71, -39], [62, -43], [67, -33]],
    ];
    for (let i = 0; i < 24; i++) {
      const seg = veinSegs[Math.floor(i / 6)];
      const sub = i % 6;
      const tSeg = sub < 3 ? sub / 2 : (sub - 3) / 2;
      const p0 = sub < 3 ? seg[0] : seg[1];
      const p1 = sub < 3 ? seg[1] : seg[2];
      const a = (i / 24) * Math.PI * 2;
      arr.push({
        x: Math.cos(a) * 85,
        y: Math.sin(a) * 85,
        z: -22,
        b: 0.34,
        peekVeinX: lerp(p0[0], p1[0], tSeg),
        peekVeinY: lerp(p0[1], p1[1], tSeg),
      });
    }

    return padToN(arr);
  }

  function genUwuGaze() {
    // Glossy Sparkling Puppy/Kitten Eyes Following Your Mouse + Blush Cheeks + Tiny 'w' Mouth!
    const arr = [];
    for (let side of [-34, 34]) {
      // Big adorable glistening eyes
      for (let k = 0; k < 46; k++) {
        const a = (k / 46) * Math.PI * 2;
        arr.push({ x: side + Math.cos(a) * 26, y: -12 + Math.sin(a) * 27, z: 36, b: 1.54, blinkEyeY: -12 });
      }
      // Cursor-tracking bright starlight pupil + twin glossy sparkles
      for (let k = 0; k < 20; k++) {
        const a = (k / 20) * Math.PI * 2;
        arr.push({ x: side + Math.cos(a) * 11, y: -11 + Math.sin(a) * 12, z: 44, b: 1.65, pupilGaze: 1.0, blinkEyeY: -12, hueOverride: '192, 132, 252' });
      }
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const ox = k < 6 ? -7 : 6;
        const oy = k < 6 ? -18 : -5;
        const r = k < 6 ? 4.2 : 2.5;
        arr.push({ x: side + ox + Math.cos(a) * r, y: oy + Math.sin(a) * r, z: 48, b: 1.72, pupilGaze: 0.95, blinkEyeY: -12, hueOverride: '255, 255, 255' });
      }
    }
    // Rosy pink cute blush hashes
    for (let i = 0; i < 42; i++) {
      const side = i < 21 ? -54 : 54;
      const sIdx = Math.floor((i % 21) / 7);
      const u = (i % 7) / 6;
      const bx = side + (sIdx - 1) * 8;
      arr.push({ x: bx - 3 + u * 6, y: 18 + u * 10, z: 40, b: 1.52, blushCheek: true, hueOverride: '244, 114, 182' });
    }
    // Adorable small "w" cat-smile mouth
    for (let i = 0; i < 36; i++) {
      const u = i / 35;
      const x = lerp(-18, 18, u);
      const y = 26 + Math.abs(Math.sin(u * Math.PI * 2)) * 9;
      arr.push({ x, y, z: 40, b: 1.5, hueOverride: '251, 207, 232' });
    }
    return padToN(arr);
  }

  function genShyPeek() {
    // Shy Cute Eyes Peeking Over Two Little Starlight Paws — Tracking Your Cursor!
    const arr = [];
    // Cute peeking eyes sitting just above the paws
    for (let side of [-32, 32]) {
      for (let k = 0; k < 36; k++) {
        const a = (k / 36) * Math.PI * 2;
        arr.push({ x: side + Math.cos(a) * 20, y: -16 + Math.sin(a) * 19, z: 36, b: 1.52, blinkEyeY: -16 });
      }
      for (let k = 0; k < 20; k++) {
        const a = (k / 20) * Math.PI * 2;
        const r = k < 14 ? 8.5 : 3.5;
        arr.push({ x: side + Math.cos(a) * r, y: -16 + Math.sin(a) * r, z: 44, b: 1.68, pupilGaze: 0.95, blinkEyeY: -16, hueOverride: '125, 211, 252' });
      }
    }
    // Rosy shy blush cheeks
    for (let side of [-56, 56]) {
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        arr.push({ x: side + Math.cos(a) * 8, y: 4 + Math.sin(a) * 5, z: 40, b: 1.48, blushCheek: true, hueOverride: '244, 114, 182' });
      }
    }
    // Two adorable little rounded paws holding the bottom edge peeking up!
    for (let side of [-36, 36]) {
      for (let k = 0; k < 44; k++) {
        const u = k / 43;
        const a = Math.PI + u * Math.PI;
        const toeBump = Math.abs(Math.sin(u * Math.PI * 3)) * 4;
        arr.push({ x: side + Math.cos(a) * 26, y: 38 + Math.sin(a) * 22 - toeBump, z: 46, b: 1.54, pawSide: side });
      }
    }
    return padToN(arr);
  }

  // 49 Curated Scenario-Linked Expressions + 8 Idle Morph Forms (Zero Dead Ornaments!)
  const FORMATIONS = {
    sphere: genSphere(),
    saturn_form: genSaturnForm(),
    prism_form: genPrismForm(),
    atom_form: genAtomForm(),
    lotus_form: genLotusForm(),
    jarvis_core: genJarvisCore(),
    quantum_core: genQuantumCore(),
    fireflies: genFireflies(),
    halo: genHalo(),
    // --- 17 Living Emotions, Fatigue & Cursor Bond ---
    peek_cursor: genPeekCursor(),
    uwu_gaze: genUwuGaze(),
    shy_peek: genShyPeek(),
    smile: genSmile(),
    wink: genWink(),
    laugh: genLaugh(),
    smirk: genSmirk(),
    love: genLove(),
    cat: genCat(),
    shock: genShock(),
    dizzy: genDizzy(),
    sweat: genSweat(),
    cry: genCry(),
    angry: genAngry(),
    proud: genProud(),
    tired: genTired(),
    // --- 17 Work, AI Brain & Daily Rhythm ---
    thinking: genThinking(),
    overthink: genOverthink(),
    painting: genPainting(),
    calculating: genCalculating(),
    scanning: genScanning(),
    blackhole: genBlackhole(),
    spark: genSpark(),
    idea: genIdea(),
    compass: genCompass(),
    music: genMusic(),
    voice_ptt: genVoicePtt(),
    coffee: genCoffee(),
    sun: genSun(),
    moon: genMoon(),
    yawn: genYawn(),
    sleepy: genSleepy(),
    hand: genHand(),
    alert: genAlert(),
    // --- 11 Gaming & League of Legends ---
    gaming: genGaming(),
    trophy: genTrophy(),
    lol: genLol(),
    yasuo_q: genYasuoQ(),
    yasuo_w: genYasuoW(),
    leesin_r: genLeeSinR(),
    zed_r: genZedR(),
    lux_r: genLuxR(),
    lol_mastery: genLolMastery(),
    lol_ping: genLolPing(),
    lol_defeat: genLolDefeat(),
    lol_penta: genLolPenta(),
    // --- 5 AI Provider Brand Logos ---
    logo_gemini: genLogoGemini(),
    logo_claude: genLogoClaude(),
    logo_openai: genLogoOpenAi(),
    logo_ollama: genLogoOllama(),
    logo_antigravity: genLogoAntigravity(),
    // --- 8 AA Arch v3.0 Specialist Agent Constellations ---
    agent_arch: genAgentArch(),
    agent_cad: genAgentCad(),
    agent_sketchup: genAgentSketchup(),
    agent_render: genAgentRender(),
    agent_qa: genAgentQa(),
    agent_reviewer: genAgentReviewer(),
    agent_code: genAgentCode(),
    agent_gemini: genAgentGemini(),
  };

  function resolveActiveTargets(shapeKey) {
    if (shapeKey === 'sphere') {
      if (avatarForm === 'saturn') return FORMATIONS.saturn_form;
      if (avatarForm === 'prism') return FORMATIONS.prism_form;
      if (avatarForm === 'atom') return FORMATIONS.atom_form;
      if (avatarForm === 'lotus') return FORMATIONS.lotus_form;
      if (avatarForm === 'jarvis') return FORMATIONS.jarvis_core;
      if (avatarForm === 'quantum') return FORMATIONS.quantum_core;
      if (avatarForm === 'fireflies') return FORMATIONS.fireflies;
      return FORMATIONS.sphere;
    }
    return FORMATIONS[shapeKey] || FORMATIONS.sphere;
  }

  const particles = [];
  for (let i = 0; i < N; i++) {
    const s = FORMATIONS.sphere[i];
    const major = i % 13 === 0;
    particles.push({
      x: s.x, y: s.y, z: s.z,
      vx: 0, vy: 0, vz: 0,
      size: major ? 2.55 : i % 4 === 0 ? 1.65 : 1.05,
      flare: major ? 13.5 : i % 7 === 0 ? 5.5 : 0,
      phase: (i * 0.67) % (Math.PI * 2),
      twinkle: 1.8 + (i % 7) * 0.42,
      warm: i % 10 === 0,
    });
  }

  // 480 Ambient Cosmic Curl-Noise Stardust & Comet-Trail Motes (Zero Per-Frame Allocations!)
  const dustMotes = [];
  for (let i = 0; i < DUST_N; i++) {
    const y = 1 - (i / (DUST_N - 1)) * 2;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const th = goldenAngle * i * 2.31;
    const r = 34 + (i % 29) * 2.35;
    dustMotes.push({
      bx: Math.cos(th) * rad * r,
      by: y * r,
      bz: Math.sin(th) * rad * r,
      phase: (i * 0.93) % (Math.PI * 2),
      spd: 0.45 + (i % 11) * 0.08,
      trailLag: 0.5 + (i % 9) * 0.32,
      size: 2.2 + (i % 5) * 0.72,
      goldAccent: i % 7 === 0,
    });
  }

  const SKIN_IDX = { astra: 0, prism: 1, jarvis: 2, nebula: 3, hextech: 4 };
  const rgbCache = new Map();
  function rgbNormCached(str) {
    let v = rgbCache.get(str);
    if (!v) {
      v = window.astraParseRgbNorm ? window.astraParseRgbNorm(str) : [0.49, 0.83, 0.99];
      rgbCache.set(str, v);
    }
    return v;
  }

  function hexToRgbTuple(hex) {
    const m = String(hex || '').trim().match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
    if (!m) return '125, 211, 252';
    return `${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}`;
  }

  function lerpRgb(a, b, t) {
    const k = clamp(t, 0, 1);
    return `${Math.round(lerp(a[0], b[0], k))}, ${Math.round(lerp(a[1], b[1], k))}, ${Math.round(lerp(a[2], b[2], k))}`;
  }

  function getPalette(shape) {
    if (shape === 'peek_cursor' && peekAnnoy > 0.08) {
      const ice = [125, 211, 252];
      const amber = [251, 165, 65];
      const red = [248, 82, 82];
      const halo = peekAnnoy < 0.5 ? lerpRgb(ice, amber, peekAnnoy * 2) : lerpRgb(amber, red, (peekAnnoy - 0.5) * 2);
      const line = peekAnnoy < 0.5 ? lerpRgb([186, 230, 253], [245, 158, 11], peekAnnoy * 2) : lerpRgb([245, 158, 11], [239, 68, 68], (peekAnnoy - 0.5) * 2);
      const core = peekAnnoy > 0.65 ? '255, 240, 240' : '255, 255, 255';
      return { halo, core, line };
    }
    if (shape === 'angry' || shape === 'overthink') return { halo: '248, 82, 82', core: '255, 240, 240', line: '239, 68, 68' };
    if (shape === 'tired') return { halo: '148, 163, 184', core: '226, 232, 240', line: '100, 116, 139' };
    if (shape === 'logo_gemini') return { halo: '96, 165, 250', core: '245, 248, 255', line: '167, 139, 250' };
    if (shape === 'logo_claude') return { halo: '224, 122, 85', core: '255, 246, 240', line: '245, 158, 11' };
    if (shape === 'logo_openai') return { halo: '16, 185, 129', core: '236, 253, 245', line: '52, 211, 153' };
    if (shape === 'logo_ollama') return { halo: '186, 230, 253', core: '255, 255, 255', line: '148, 163, 184' };
    if (shape === 'logo_antigravity') return { halo: '167, 139, 250', core: '240, 249, 255', line: '56, 189, 248' };
    if (shape === 'agent_arch') return { halo: '129, 140, 248', core: '238, 242, 255', line: '251, 191, 36' };
    if (shape === 'agent_cad') return { halo: '56, 189, 248', core: '240, 249, 255', line: '14, 165, 233' };
    if (shape === 'agent_sketchup') return { halo: '245, 158, 11', core: '255, 251, 235', line: '251, 146, 60' };
    if (shape === 'agent_render') return { halo: '251, 113, 133', core: '255, 247, 237', line: '249, 115, 22' };
    if (shape === 'agent_qa') return { halo: '52, 211, 153', core: '236, 253, 245', line: '16, 185, 129' };
    if (shape === 'agent_reviewer') return { halo: '244, 63, 94', core: '255, 241, 242', line: '251, 113, 133' };
    if (shape === 'agent_code') return { halo: '45, 212, 191', core: '240, 253, 250', line: '56, 189, 248' };
    if (shape === 'agent_gemini') return { halo: '167, 139, 250', core: '245, 243, 255', line: '96, 165, 250' };
    if (shape === 'blackhole' || shape === 'yasuo_q' || shape === 'yasuo_w') return { halo: '56, 189, 248', core: '240, 253, 255', line: '125, 211, 252' };
    if (shape === 'painting' || shape === 'zed_r') return { halo: '192, 132, 252', core: '255, 245, 255', line: '168, 85, 247' };
    if (shape === 'calculating') return { halo: '56, 189, 248', core: '240, 249, 255', line: '14, 165, 233' };
    if (shape === 'scanning') return { halo: '52, 211, 153', core: '236, 253, 245', line: '16, 185, 129' };
    if (shape === 'alert' || shape === 'lol_ping') return { halo: '250, 204, 21', core: '254, 249, 195', line: '245, 158, 11' };
    if (shape === 'moon' || shape === 'sleepy' || shape === 'yawn') return { halo: '253, 224, 150', core: '255, 251, 235', line: '251, 191, 36' };
    if (shape === 'idea' || shape === 'trophy' || shape === 'sun' || shape === 'lux_r') return { halo: '252, 211, 77', core: '255, 252, 230', line: '245, 158, 11' };
    if (shape === 'lol' || shape === 'lol_mastery') return { halo: '251, 191, 36', core: '255, 251, 235', line: '56, 189, 248' };
    if (shape === 'gaming') return { halo: '167, 139, 250', core: '245, 243, 255', line: '56, 189, 248' };
    if (shape === 'leesin_r' || shape === 'lol_penta') return { halo: '251, 146, 60', core: '255, 247, 237', line: '249, 115, 22' };
    if (shape === 'cry' || shape === 'sweat') return { halo: '96, 165, 250', core: '239, 246, 255', line: '59, 130, 246' };
    if (shape === 'love' || shape === 'cat' || shape === 'uwu_gaze' || shape === 'shy_peek') return { halo: '251, 165, 195', core: '255, 245, 248', line: '244, 114, 182' };
    if (shape === 'peek_cursor') return { halo: '125, 211, 252', core: '255, 255, 255', line: '186, 230, 253' };
    if (paletteKey === 'custom') return { halo: customRgb, core: '255, 255, 255', line: customRgb };
    if (paletteKey === 'gold') return { halo: '251, 207, 120', core: '255, 252, 238', line: '245, 185, 80' };
    if (paletteKey === 'violet') return { halo: '196, 181, 253', core: '250, 248, 255', line: '167, 139, 250' };
    if (paletteKey === 'rose') return { halo: '251, 113, 133', core: '255, 241, 245', line: '244, 63, 94' };
    if (paletteKey === 'emerald') return { halo: '52, 211, 153', core: '236, 253, 245', line: '16, 185, 129' };
    if (paletteKey === 'crimson') return { halo: '248, 113, 113', core: '255, 242, 242', line: '239, 68, 68' };
    if (orbSkin === 'jarvis') return { halo: '251, 191, 36', core: '255, 252, 236', line: '125, 211, 252' };
    if (orbSkin === 'nebula') return { halo: '192, 132, 252', core: '250, 245, 255', line: '56, 189, 248' };
    if (orbSkin === 'hextech') return { halo: '56, 189, 248', core: '240, 253, 255', line: '251, 191, 36' };
    if (orbSkin === 'prism') return { halo: '226, 232, 240', core: '255, 255, 255', line: '186, 230, 253' };
    return { halo: '186, 224, 255', core: '255, 255, 255', line: '175, 214, 248' };
  }

  function drawStar(x, y, r, flare, alpha, coreRgb, haloRgb) {
    const isLight = lightSurfaceSmooth > 0.45;
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
    const hr = r * (isLight ? 2.6 : 3.6);
    const g = ctx.createRadialGradient(x, y, 0, x, y, hr);
    if (isLight) {
      g.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.95, alpha * 0.9).toFixed(3)})`);
      g.addColorStop(0.32, `rgba(${haloRgb}, ${Math.min(0.95, alpha * 0.95).toFixed(3)})`);
      g.addColorStop(1, `rgba(${haloRgb}, 0)`);
    } else {
      g.addColorStop(0, `rgba(${coreRgb}, ${Math.min(1, alpha).toFixed(3)})`);
      g.addColorStop(0.34, `rgba(${haloRgb}, ${(alpha * 0.48).toFixed(3)})`);
      g.addColorStop(1, `rgba(${haloRgb}, 0)`);
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, hr, 0, Math.PI * 2);
    ctx.fill();

    if (flare > 2 && alpha > 0.24) {
      ctx.save();
      ctx.translate(x, y);
      for (let k = 0; k < 2; k++) {
        const len = k === 0 ? flare : flare * 0.85;
        const sg = ctx.createLinearGradient(-len, 0, len, 0);
        sg.addColorStop(0, `rgba(${haloRgb}, 0)`);
        sg.addColorStop(0.5, `rgba(255, 255, 255, ${Math.min(1, alpha).toFixed(3)})`);
        sg.addColorStop(1, `rgba(${haloRgb}, 0)`);
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.quadraticCurveTo(0, -0.85, len, 0);
        ctx.quadraticCurveTo(0, 0.85, -len, 0);
        ctx.fill();
        ctx.rotate(Math.PI / 2);
      }
      ctx.restore();
    }

    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 1.15).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.65, r * 0.72), 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPomodoroOverlay(pal) {
    if (!timerState.active || mediaMode) return;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const ringR = 136 * orbScale;
    const startAng = -Math.PI / 2;
    const remRatio = Math.max(0.01, 1 - (timerState.progress || 0));
    const endAng = startAng + Math.PI * 2 * remRatio;

    // Subtle background ring
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = `rgba(${pal.halo}, 0.16)`;
    ctx.beginPath();
    ctx.arc(CX, CY, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing active countdown arc
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = `rgba(${pal.halo}, 0.92)`;
    ctx.shadowColor = `rgba(${pal.halo}, 0.85)`;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(CX, CY, ringR, startAng, endAng, false);
    ctx.stroke();

    // Bright tip star on arc
    const tipX = CX + Math.cos(endAng) * ringR;
    const tipY = CY + Math.sin(endAng) * ringR;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Crisp floating MM:SS pill at bottom of canvas
    const txt = timerState.formatted || '00:00';
    ctx.font = '700 20px "Segoe UI Variable Text", "Segoe UI", sans-serif';
    const tw = ctx.measureText(txt).width;
    const pw = tw + 24;
    const ph = 30;
    const px = CX - pw / 2;
    const py = CY + ringR + 12;
    ctx.fillStyle = 'rgba(6, 11, 24, 0.78)';
    ctx.strokeStyle = `rgba(${pal.halo}, 0.55)`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 15);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, CX, py + ph / 2 + 1);
    ctx.restore();
  }

  // --- 60fps / Smart Eco 24fps / 0fps Hidden-Game Physics & WebGL2 Render Loop ---
  const startTs = performance.now();
  function tick(now) {
    if (orbPaused) return;
    requestAnimationFrame(tick);

    // Smart 3-Tier Frame Pacing: FULL 60fps whenever moving, morphing, dragging, or adapting to background color!
    const isMoving = Math.hypot(flyVel.x, flyVel.y) > 0.12;
    const isSurfaceAdapting =
      Math.abs(lightSurfaceSmooth - lightSurfaceTarget) > 0.008 ||
      Math.abs(bgRgbSmooth[0] - bgRgbTarget[0]) > 0.01 ||
      Math.abs(bgRgbSmooth[1] - bgRgbTarget[1]) > 0.01 ||
      Math.abs(bgRgbSmooth[2] - bgRgbTarget[2]) > 0.01;
    const isCalmBase =
      currentShape === 'sphere' &&
      !fissionState &&
      !dragging &&
      !pointer.active &&
      !mediaMode &&
      !timerState.active &&
      !isMoving &&
      !isSurfaceAdapting &&
      scatterBurst < 0.02 &&
      audioTarget < 0.02 &&
      morphSwirl < 0.02 &&
      Math.abs(dockMix - dockTarget) < 0.02;
    if (IS_LITE && !fissionState && !isMoving && !isSurfaceAdapting && scatterBurst < 0.02) {
      const idleAge = now - lastWakeTs;
      const minInt = dockMix > 0.88 || (isCalmBase && idleAge > 14000) ? 50 : (isCalmBase ? 33 : 0);
      if (minInt > 0 && now - lastRenderTs < minInt) return;
    } else if (isCalmBase) {
      const idleAge = now - lastWakeTs;
      const minInterval = dockMix > 0.88 || idleAge > 24000 ? 48 : idleAge > 8000 ? 33 : 0;
      if (minInterval > 0 && now - lastRenderTs < minInterval) return;
    }
    lastRenderTs = now;

    // Evaluate active Quantum Fission / Mitosis / Fusion phase (60fps!)
    let fissionAnim = null;
    let fissionAlpha = 1.0;
    let fissionTintNorm = null;
    let fissionTintMix = 0;
    if (fissionState) {
      const fp = clamp((now - fissionState.startAt) / Math.max(1, fissionState.dur), 0, 1);
      if (fp >= 1) {
        if (fissionState.kind === 'merge_child') fissionAlpha = 0;
        fissionState = null;
      } else {
        fissionAnim = { ...fissionState, p: fp };
        if (fissionState.colorRgb) {
          fissionTintNorm = rgbNormCached(fissionState.colorRgb);
          if (fissionState.kind === 'charge') fissionTintMix = Math.sin(fp * Math.PI * 0.5) * 0.65;
          else if (fissionState.kind === 'split_host') fissionTintMix = (1 - fp) * 0.62;
          else if (fissionState.kind === 'merge_host') fissionTintMix = Math.sin(fp * Math.PI) * 0.70;
        }
        if (fissionState.kind === 'split_child') fissionAlpha = clamp(0.12 + Math.pow(fp, 0.55) * 0.88, 0.12, 1.0);
        else if (fissionState.kind === 'merge_child') fissionAlpha = clamp(1 - fp * fp, 0, 1);
      }
    }

    const t = (now - startTs) * 0.001;
    ctx.clearRect(0, 0, W, H);
    lightSurfaceSmooth += (lightSurfaceTarget - lightSurfaceSmooth) * 0.16;
    bgRgbSmooth[0] += (bgRgbTarget[0] - bgRgbSmooth[0]) * 0.16;
    bgRgbSmooth[1] += (bgRgbTarget[1] - bgRgbSmooth[1]) * 0.16;
    bgRgbSmooth[2] += (bgRgbTarget[2] - bgRgbSmooth[2]) * 0.16;
    dockMix += (dockTarget - dockMix) * 0.11;
    const isCalmMorph = currentShape === 'thinking' || currentShape === 'overthink';
    morphSwirl *= isCalmMorph ? 0.945 : 0.91;
    const morphAge = now - shapeChangedAt;
    const springK = isCalmMorph
      ? lerp(0.036, 0.064, clamp(morphAge / 1150, 0, 1))
      : morphAge < 650
      ? lerp(0.060, 0.088, clamp(morphAge / 650, 0, 1))
      : 0.088;
    const dampK = isCalmMorph ? 0.85 : 0.80;

    // Progressive fast-mouse annoyance when actively watching cursor in peek_cursor
    const recentSpeed = now - lastCursorMoveTs < 105 ? cursorSpeedLive : 0;
    if (currentShape === 'peek_cursor' && !dragging && !mediaMode) {
      if (recentSpeed > 34) {
        const excess = clamp((recentSpeed - 34) / 68, 0.16, 1.45);
        peekAnnoy = clamp(peekAnnoy + excess * 0.015, 0, 1);
      } else {
        const coolRate = recentSpeed > 14 ? 0.0065 : 0.0125;
        peekAnnoy = clamp(peekAnnoy - coolRate, 0, 1);
      }
      if (peekAnnoy >= 0.94) {
        peekMaxHoldMs += 16;
        const wallNow = Date.now();
        if (peekMaxHoldMs >= 320 && wallNow - lastPeekAnnoyNotify > 14000) {
          lastPeekAnnoyNotify = wallNow;
          peekMaxHoldMs = 0;
          if (window.pateeez.orbCursorAnnoyed) window.pateeez.orbCursorAnnoyed(BOT_ID);
        }
      } else {
        peekMaxHoldMs = Math.max(0, peekMaxHoldMs - 24);
      }
    } else {
      peekAnnoy = clamp(peekAnnoy - 0.035, 0, 1);
      peekMaxHoldMs = 0;
    }

    const gazeEase = currentShape === 'peek_cursor' ? lerp(0.17, 0.28, peekAnnoy) : 0.13;
    gaze.x += (gazeTarget.x - gaze.x) * gazeEase;
    gaze.y += (gazeTarget.y - gaze.y) * gazeEase;
    cursorDir.x += (cursorDirTarget.x - cursorDir.x) * gazeEase;
    cursorDir.y += (cursorDirTarget.y - cursorDir.y) * gazeEase;
    audioSmooth += (audioTarget - audioSmooth) * 0.25;
    scatterBurst *= 0.89;
    shakeEnergy *= 0.94;
    if (impactSquash > 0.005) {
      impactPhase += 0.42;
      impactSquash *= 0.88;
    } else {
      impactSquash = 0;
    }
    spinOffset += spinVel;
    spinVel *= 0.93;

    const pal = getPalette(currentShape);
    const targets = resolveActiveTargets(currentShape);
    const isHalo = currentShape === 'halo';
    const isCalc = currentShape === 'calculating';
    const is3dBody = ['sphere', 'halo', 'calculating', 'blackhole', 'voice_ptt'].includes(currentShape);
    const isFrontIcon = !is3dBody;
    const lifeTempo =
      lifeState.mood === 'sleepy'
        ? 0.56
        : lifeState.mood === 'playful' || lifeState.mood === 'affectionate'
        ? 1.24
        : lifeState.mood === 'annoyed'
        ? 1.38
        : 1.0;

    const isGazeFace = ['peek_cursor', 'uwu_gaze', 'shy_peek', 'cat', 'wink', 'shock', 'smirk', 'angry', 'scanning'].includes(currentShape);
    // Negative sinY/sinX turns +Z face TOWARD cursorDir (verified against rx1 = x*cosY - z*sinY)
    const rotY = isHalo
      ? Math.sin(t * 0.35) * 0.08
      : isCalc
      ? t * 1.15
      : currentShape === 'blackhole'
      ? 0
      : currentShape === 'peek_cursor'
      ? -cursorDir.x * 0.30 + Math.sin(t * 0.8) * 0.025
      : isGazeFace
      ? Math.sin(t * 0.65) * 0.06 - cursorDir.x * 0.18
      : isFrontIcon
      ? Math.sin(t * 0.85) * 0.13 - cursorDir.x * 0.09
      : currentShape === 'sphere' && (avatarForm === 'jarvis' || avatarForm === 'fireflies' || avatarForm === 'saturn' || avatarForm === 'lotus')
      ? Math.sin(t * 0.4 * lifeTempo) * 0.22 - cursorDir.x * 0.20
      : t * (0.42 * lifeTempo) - cursorDir.x * 0.22;

    const rotX = isHalo
      ? Math.cos(t * 0.28) * 0.06
      : isCalc
      ? 0.48 + Math.sin(t * 0.9) * 0.32
      : currentShape === 'blackhole'
      ? 0.22
      : currentShape === 'peek_cursor'
      ? -cursorDir.y * 0.22 + Math.sin(t * 0.65) * 0.018
      : isGazeFace
      ? Math.sin(t * 0.5) * 0.04 - cursorDir.y * 0.14
      : isFrontIcon
      ? Math.sin(t * 0.6) * 0.065 - cursorDir.y * 0.07
      : 0.25 + Math.sin(t * 0.3 * lifeTempo) * 0.14 - cursorDir.y * 0.16;

    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    const voiceBoost = 1 + audioSmooth * 0.34;
    const breatheAmp = currentShape === 'sleepy' || currentShape === 'moon' ? 0.045 : 0.032;
    const breathe = isHalo
      ? 1 + Math.sin(t * 1.4) * 0.018
      : orbScale * (1 + Math.sin(t * 1.8 * lifeTempo) * breatheAmp) * voiceBoost;

    const useGL = Boolean(glRenderer && glRenderer.ready);
    if (!useGL) {
      ctx.globalCompositeOperation = 'lighter';
      const mistR = isHalo ? 380 : (78 + audioSmooth * 32) * orbScale;
      const cg = ctx.createRadialGradient(CX + gaze.x, CY + gaze.y, 2, CX, CY, mistR);
      cg.addColorStop(0, `rgba(${pal.halo}, ${isHalo ? 0.10 : 0.17 + audioSmooth * 0.18})`);
      cg.addColorStop(0.6, `rgba(${pal.halo}, 0.04)`);
      cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(CX, CY, mistR, 0, Math.PI * 2);
      ctx.fill();
    }

    const flySpeed = Math.hypot(flyVel.x, flyVel.y);
    const aeroStretch = !mediaMode && !isHalo ? clamp(flySpeed * 0.015, 0, 0.24) : 0;
    const aeroAng = flySpeed > 0.4 ? Math.atan2(flyVel.y, flyVel.x) : 0;
    const aeroCos = Math.cos(aeroAng), aeroSin = Math.sin(aeroAng);
    const sqWave = impactSquash > 0.005 ? Math.sin(impactPhase) * impactSquash * 0.26 : 0;
    const sqCos = Math.cos(impactAngle), sqSin = Math.sin(impactAngle);

    const drawList = [];
    for (let i = 0; i < N; i++) {
      const p = particles[i];
      const tgt = targets[i];

      let baseX = tgt.x;
      let baseY = tgt.y;
      let baseZ = tgt.z;

      // Avatar Form Live Dynamics when idle ('sphere')
      if (currentShape === 'sphere') {
        if (avatarForm === 'saturn' && tgt.saturnRing) {
          const spd = tgt.saturnRing === 1 ? 0.95 : -0.52;
          const a = tgt.saturnAng + t * spd;
          const rx = Math.cos(a) * tgt.saturnR;
          const rz = Math.sin(a) * tgt.saturnR;
          const ty = rz * Math.cos(1.18);
          const tz = rz * Math.sin(1.18);
          const cr = Math.cos(-0.34), sr = Math.sin(-0.34);
          baseX = rx * cr - ty * sr;
          baseY = rx * sr + ty * cr;
          baseZ = tz;
        } else if (avatarForm === 'prism' && tgt.prismCore) {
          const pulse = 1 + Math.sin(t * 2.8) * 0.16;
          baseX *= pulse; baseY *= pulse; baseZ *= pulse;
        } else if (avatarForm === 'atom' && tgt.atomElectron) {
          const tilts = [0, Math.PI / 3, -Math.PI / 3];
          const pIdx = tgt.atomElectron - 1;
          const ct = Math.cos(tilts[pIdx]), st = Math.sin(tilts[pIdx]);
          const a = t * (2.6 + pIdx * 0.45) + tgt.atomPhase;
          const ex = Math.cos(a) * 86;
          const ey = Math.sin(a) * 34;
          const ez = Math.sin(a) * 36;
          baseX = ex * ct - ey * st;
          baseY = ex * st + ey * ct;
          baseZ = ez;
        } else if (avatarForm === 'lotus' && tgt.lotusLayer) {
          const spd = tgt.lotusLayer === 1 ? 0.34 : -0.52;
          const bloom = 1 + Math.sin(t * 1.6 + tgt.lotusLayer) * 0.08;
          const a = tgt.lotusAng + t * spd;
          const r = tgt.lotusR * bloom;
          baseX = Math.cos(a) * r;
          baseY = Math.sin(a) * r;
        } else if (avatarForm === 'jarvis' && typeof tgt.jarvisRing === 'number') {
          const spd = tgt.jarvisRing === 1 ? 1.25 : tgt.jarvisRing === 2 ? -0.9 : tgt.jarvisRing === 3 ? 0.42 : 0;
          if (spd !== 0) {
            const ang = t * spd;
            const nx = baseX * Math.cos(ang) - baseY * Math.sin(ang);
            const ny = baseX * Math.sin(ang) + baseY * Math.cos(ang);
            baseX = nx;
            baseY = ny;
          }
        } else if (avatarForm === 'quantum' && tgt.qDisk) {
          const ang = t * 1.5;
          const r = Math.hypot(baseX, baseZ);
          const a0 = Math.atan2(baseZ, baseX) + ang;
          baseX = Math.cos(a0) * r;
          baseZ = Math.sin(a0) * r;
          baseY = Math.sin(a0) * r * 0.28;
        } else if (avatarForm === 'fireflies' && tgt.fireflySeed) {
          const sd = tgt.fireflySeed;
          baseX += Math.sin(t * 1.3 + sd * 0.7) * 16;
          baseY += Math.cos(t * 1.1 + sd * 0.9) * 14;
          baseZ += Math.sin(t * 0.9 + sd * 1.1) * 16;
        }
      }

      // Tired / Rate-Limit Fatigue Animation: sluggish heavy droop + blinking low-battery bar!
      if (currentShape === 'tired') {
        const sigh = Math.sin(t * 1.15);
        baseY += 3.5 + sigh * 3.2;
        if (tgt.tiredMouth) {
          baseY += Math.sin(t * 1.15) * 2.2;
        } else if (tgt.tiredBatBar) {
          const blink = Math.sin(t * 5.2) > -0.15 ? 1 : 0.15;
          baseZ = blink > 0.5 ? 48 : -20;
        }
      }

      // AI Brand Logo Signature Motion (Gemini sparkle shimmer, Claude warm pulse, OpenAI smooth bloom spin!)
      if (currentShape === 'logo_gemini') {
        const pulse = 1 + Math.sin(t * 2.8) * 0.055;
        baseX *= pulse;
        baseY *= pulse;
        if (tgt.logoMini) {
          const tw = 1 + Math.sin(t * 5.0) * 0.18;
          baseX = (baseX > 0 ? 54 : -52) + (baseX - (baseX > 0 ? 54 : -52)) * tw;
          baseY = (baseY < 0 ? -48 : 46) + (baseY - (baseY < 0 ? -48 : 46)) * tw;
        }
      } else if (currentShape === 'logo_claude') {
        const ang = t * 0.32;
        const pulse = 1 + Math.sin(t * 2.4) * 0.045;
        const nx = (baseX * Math.cos(ang) - baseY * Math.sin(ang)) * pulse;
        const ny = (baseX * Math.sin(ang) + baseY * Math.cos(ang)) * pulse;
        baseX = nx;
        baseY = ny;
      } else if (currentShape === 'logo_openai') {
        const ang = t * 0.52;
        const nx = baseX * Math.cos(ang) - baseY * Math.sin(ang);
        const ny = baseX * Math.sin(ang) + baseY * Math.cos(ang);
        baseX = nx;
        baseY = ny;
      } else if (currentShape === 'logo_ollama') {
        baseY += Math.sin(t * 2.2) * 2.5;
      } else if (currentShape === 'logo_antigravity') {
        baseY += Math.sin(t * 2.6) * 3.0;
      } else if (currentShape === 'agent_sketchup' && tgt.cube3d) {
        // True 3D isometric wireframe cube spinning smoothly in 3D space!
        const ay = t * 0.78;
        const ax = 0.42 + Math.sin(t * 0.65) * 0.14;
        const x1 = baseX * Math.cos(ay) + baseZ * Math.sin(ay);
        const z1 = -baseX * Math.sin(ay) + baseZ * Math.cos(ay);
        const y2 = baseY * Math.cos(ax) - z1 * Math.sin(ax);
        const z2 = baseY * Math.sin(ax) + z1 * Math.cos(ax);
        baseX = x1;
        baseY = y2;
        baseZ = z2 + 26;
      } else if (currentShape === 'agent_render' && tgt.renderRing) {
        const ang = t * 0.62;
        const pulse = 1 + Math.sin(t * 2.8) * 0.04;
        const nx = (baseX * Math.cos(ang) - baseY * Math.sin(ang)) * pulse;
        const ny = (baseX * Math.sin(ang) + baseY * Math.cos(ang)) * pulse;
        baseX = nx;
        baseY = ny;
      } else if (currentShape === 'agent_code') {
        if (tgt.codeOrbit) {
          const ang = t * 0.95;
          const nx = baseX * Math.cos(ang) - baseY * Math.sin(ang);
          const ny = baseX * Math.sin(ang) + baseY * Math.cos(ang);
          baseX = nx;
          baseY = ny;
        } else if (typeof tgt.codeIdx === 'number') {
          baseY += Math.sin(t * 3.4 - tgt.codeIdx * 1.1) * 2.8;
        }
      } else if (currentShape === 'agent_cad' && tgt.agentCadCross) {
        const pulse = 1 + Math.sin(t * 3.6) * 0.06;
        baseX = 30 + (baseX - 30) * pulse;
        baseY = -26 + (baseY + 26) * pulse;
      } else if (currentShape === 'agent_reviewer' && tgt.revCloud) {
        const ang = t * 0.45;
        const dx = baseX + 8, dy = baseY + 12;
        baseX = -8 + dx * Math.cos(ang) - dy * Math.sin(ang);
        baseY = -12 + dx * Math.sin(ang) + dy * Math.cos(ang);
      } else if (currentShape === 'agent_qa' && tgt.qaCheck) {
        const pulse = 1 + Math.sin(t * 3.2) * 0.065;
        baseX *= pulse;
        baseY *= pulse;
      } else if (currentShape === 'agent_arch' && tgt.agentCrown) {
        baseY += Math.sin(t * 2.8) * 3.2;
      } else if (currentShape === 'agent_gemini' && tgt.twinId) {
        const phase = t * 2.4 + (tgt.twinId === 1 ? 0 : Math.PI);
        baseX += Math.cos(phase) * 4.2;
        baseY += Math.sin(phase) * 3.2;
      }

      // Swirling Drop-to-Orb Blackhole intake vortex
      if (currentShape === 'blackhole' && typeof tgt.vortexU === 'number') {
        const pull = (tgt.vortexU - (t * 0.75) % 1 + 1) % 1;
        const r = 10 + Math.pow(pull, 0.82) * 88;
        const a = pull * Math.PI * 5.2 + (tgt.vortexArm * Math.PI * 2) / 3 - t * 4.2;
        baseX = Math.cos(a) * r;
        baseY = Math.sin(a) * r;
        baseZ = (1 - pull) * 34 - 12;
      }

      if (isHalo && tgt.haloOrbit) {
        const ang = t * tgt.haloOrbit;
        const nx = baseX * Math.cos(ang) - baseY * Math.sin(ang);
        const ny = baseX * Math.sin(ang) + baseY * Math.cos(ang);
        baseX = nx;
        baseY = ny;
      }

      if (currentShape === 'thinking') {
        if (tgt.thinkDot) baseY += Math.sin(t * 2.8 - tgt.thinkDot * 1.1) * 5.2;
        else if (tgt.thinkEye) baseX += Math.sin(t * 1.25) * 3.0;
        else if (tgt.thinkHand) baseY += Math.sin(t * 1.9) * 2.2;
      }

      if (currentShape === 'overthink') {
        if (typeof tgt.steamU === 'number') {
          baseX += Math.sin(t * 3.1 - tgt.steamU * 5.2 + tgt.steamLane * 1.7) * 5.5;
          baseY += Math.cos(t * 3.7 - tgt.steamU * 5.8 + tgt.steamLane) * 3.8;
        } else if (typeof tgt.stressMouth === 'number') {
          baseY += Math.sin(t * 14 + tgt.stressMouth * 10) * 1.7;
        }
      }

      if (currentShape === 'smile') {
        baseY += Math.sin(t * 2.8) * 2.2;
      }

      if (currentShape === 'love' && tgt.heartBody) {
        const lub = Math.pow(Math.max(0, Math.sin(t * 4.2)), 8);
        const dub = 0.55 * Math.pow(Math.max(0, Math.sin(t * 4.2 - 0.52)), 10);
        const beat = 1 + (lub + dub) * 0.14;
        baseX *= beat;
        baseY *= beat;
      }

      if (currentShape === 'sleepy') {
        if (tgt.sleepZ) {
          baseY += Math.sin(t * 1.7 - tgt.sleepZ * 1.2) * 5.5;
          baseX += Math.cos(t * 1.3 + tgt.sleepZ) * 3.0;
        } else if (tgt.sleepMouth) {
          const puff = 1 + Math.sin(t * 1.4) * 0.18;
          baseX = -3 + (baseX + 3) * puff;
          baseY = 40 + (baseY - 40) * puff;
        }
      }

      if (currentShape === 'angry' && tgt.angryVein) {
        const throb = 1 + Math.sin(t * 11) * 0.16;
        baseX = 56 + (baseX - 56) * throb;
        baseY = -54 + (baseY + 54) * throb;
      }

      if (currentShape === 'painting') {
        const strokeAt = (tau) => {
          const r = 42 * (0.48 + 0.52 * Math.cos(tau * 1.5));
          return {
            x: Math.cos(tau) * r * 1.28 + Math.sin(tau * 0.5) * 10,
            y: Math.sin(tau) * r * 0.96 + Math.cos(tau * 1.2) * 6,
          };
        };
        const headT = t * 2.15;
        const tip = strokeAt(headT);
        if (typeof tgt.paintTrailLag === 'number') {
          const pt = strokeAt(headT - tgt.paintTrailLag * 4.6);
          const ribbonW = (1 - tgt.paintTrailLag) * 3.8;
          baseX = pt.x + Math.sin(i * 1.7 + t * 5) * ribbonW;
          baseY = pt.y + Math.cos(i * 1.3 + t * 4) * ribbonW;
          baseZ = 22 + (1 - tgt.paintTrailLag) * 20;
        } else if (typeof tgt.paintStylus === 'number') {
          const tilt = Math.sin(headT * 1.4) * 6 * tgt.paintStylus;
          baseX = tip.x + tgt.x + tilt;
          baseY = tip.y + tgt.y;
        } else if (typeof tgt.paintDustIdx === 'number') {
          const ang = t * 0.45 + tgt.paintDustIdx * 0.7;
          baseX += Math.cos(ang) * 7;
          baseY += Math.sin(ang * 1.3) * 7;
        }
      }

      if (currentShape === 'scanning' && tgt.scanBeam) {
        const u = ((i - 190) / 49) * 2 - 1;
        baseX = u * 72;
        baseY = Math.sin(t * 4.2) * 38;
        baseZ = 44;
      }

      if (currentShape === 'dizzy' && tgt.spin) {
        const cxEye = tgt.spin < 0 ? -37 : 37;
        const cyEye = -10;
        const ox = baseX - cxEye;
        const oy = baseY - cyEye;
        const ang = t * 4.5 * tgt.spin;
        baseX = cxEye + ox * Math.cos(ang) - oy * Math.sin(ang);
        baseY = cyEye + ox * Math.sin(ang) + oy * Math.cos(ang);
      }

      if (currentShape === 'lol' && tgt.lolRing) {
        const ang = t * 0.65 * tgt.lolRing;
        const nx = baseX * Math.cos(ang) - baseY * Math.sin(ang);
        const ny = baseX * Math.sin(ang) + baseY * Math.cos(ang);
        baseX = nx;
        baseY = ny;
      }

      if (currentShape === 'cry' && typeof tgt.tearU === 'number') {
        baseY += Math.sin(t * 5.4 - tgt.tearU * 7.5) * 4.5;
        baseX += Math.cos(t * 3.6 - tgt.tearU * 5) * 2.4;
      }

      if (currentShape === 'laugh') {
        baseY += Math.sin(t * 14) * 3.2;
      }

      if (currentShape === 'sun' && typeof tgt.sunRay === 'number') {
        const pulse = 1 + Math.sin(t * 3.5 + tgt.sunRay * 0.8) * 0.08;
        baseX *= pulse;
        baseY *= pulse;
      }

      // --- CURATED LIVING & LEAGUE OF LEGENDS PER-FRAME ANIMATIONS (Crisp Zero-Smear Physics!) ---
      if (currentShape === 'yasuo_q') {
        if (typeof tgt.yasuoCycloneU === 'number') {
          const u = tgt.yasuoCycloneU;
          const r = 9 + Math.pow(u, 0.95) * 60;
          const spin = tgt.yasuoCycloneA + t * 6.8;
          baseX = Math.cos(spin) * r + Math.sin(t * 3.5 + u * 5) * 4.5;
          baseY = lerp(70, -68, u) + Math.sin(t * 6 + u * 10) * 2.5;
          baseZ = Math.sin(spin) * r * 0.72;
        } else if (tgt.yasuoBlade) {
          const ang = t * 4.8 * tgt.yasuoBlade;
          const nx = baseX * Math.cos(ang) - baseZ * Math.sin(ang);
          const nz = baseX * Math.sin(ang) + baseZ * Math.cos(ang);
          baseX = nx; baseZ = nz;
        }
      }

      if (currentShape === 'yasuo_w') {
        if (typeof tgt.windWallU === 'number') {
          baseY += Math.sin(t * 6.2 - tgt.windWallU * Math.PI * 4 + tgt.windWallBand * 0.9) * 5.5;
          baseZ += Math.cos(t * 4.5 - tgt.windWallU * Math.PI * 3) * 6;
        } else if (tgt.wallDeflectIdx) {
          const bounce = Math.sin(t * 4.5 + tgt.wallDeflectIdx * 2.1);
          baseZ = 54 + Math.abs(bounce) * 24;
          baseY += bounce * 10;
        }
      }

      if (currentShape === 'leesin_r' && tgt.sonicRing) {
        const pulse = Math.sin(t * 5.5 - tgt.sonicRing * 1.4);
        baseX += pulse * 9;
        const sc = 1 + pulse * 0.14;
        baseY *= sc;
      }

      if (currentShape === 'zed_r') {
        if (tgt.zedBlade) {
          const ang = t * 5.8;
          const oy = baseY - 12;
          const nx = baseX * Math.cos(ang) - oy * Math.sin(ang);
          const ny = baseX * Math.sin(ang) + oy * Math.cos(ang);
          baseX = nx; baseY = 12 + ny;
        } else if (tgt.zedMark) {
          const pulse = 1 + Math.sin(t * 8) * 0.14;
          baseX *= pulse;
          baseY = -55 + (baseY + 55) * pulse;
        }
      }

      if (currentShape === 'lux_r') {
        if (typeof tgt.luxBeamU === 'number') {
          const pulse = 1 + Math.sin(t * 14 - tgt.luxBeamU * 9) * 0.24;
          baseY *= pulse;
        } else if (tgt.luxCore) {
          const s = 1 + Math.sin(t * 10) * 0.14;
          baseX = -62 + (baseX + 62) * s;
          baseY *= s;
        }
      }

      if (currentShape === 'lol_mastery') {
        if (tgt.masteryGem) {
          const p = 1 + Math.sin(t * 6) * 0.16;
          baseX *= p; baseY *= p;
        } else if (tgt.wingSide) {
          const fl = Math.sin(t * 3.2) * 0.22;
          const ax = Math.abs(baseX);
          baseX = tgt.wingSide * ax * Math.cos(fl);
          baseZ += ax * Math.sin(fl) * 0.45;
        }
      }

      if (currentShape === 'lol_ping') {
        if (tgt.pingBody) {
          baseY += Math.sin(t * 6.5) * 5;
        } else if (tgt.pingRing) {
          const baseR = tgt.pingRing === 1 ? 38 : 66;
          const r = baseR + Math.sin(t * 5.2 - tgt.pingRing * 1.4) * 12;
          baseX = Math.cos(tgt.pingA) * r;
          baseY = 54 + Math.sin(tgt.pingA) * (r * 0.34);
        }
      }

      if (currentShape === 'lol_defeat') {
        if (tgt.defeatTear) {
          const drop = ((t * 0.85 + (tgt.defeatTearU || 0)) % 1);
          baseY = -18 + drop * 44;
        } else if (tgt.defeatHeartSide) {
          const mend = (Math.sin(t * 2.4) * 0.5 + 0.5);
          const beat = 1 + Math.sin(t * 4.2) * 0.06;
          baseX = (baseX - tgt.defeatHeartSide * mend * 3.0) * beat;
          baseY = 34 + (baseY - 34) * beat;
        } else if (tgt.defeatSeam) {
          baseY += Math.sin(t * 5) * 1.4;
        }
      }

      if (currentShape === 'lol_penta' && typeof tgt.pentaKillIdx === 'number') {
        const orbitA = (tgt.pentaKillIdx / 5) * Math.PI * 2 + t * 2.2;
        baseX = Math.cos(orbitA) * 78 + Math.cos(tgt.pentaSubA) * 7;
        baseY = Math.sin(orbitA) * 78 + Math.sin(tgt.pentaSubA) * 7;
      }

      if (currentShape === 'voice_ptt' && tgt.pttPart) {
        const lv = clamp(audioSmooth, 0, 1);
        if (tgt.pttPart === 'core') {
          const pulse = 1 + lv * 0.72 + Math.sin(t * 11 + tgt.pttA * 2) * (0.08 + lv * 0.14);
          baseX *= pulse;
          baseY *= pulse;
          baseZ *= pulse;
        } else if (tgt.pttPart === 'ring1') {
          const a = tgt.pttA + t * (1.8 + lv * 2.8);
          const wave = 46 * (1 + Math.sin(tgt.pttA * 6 + t * 14) * (0.07 + lv * 0.34));
          const tilt = 0.56;
          baseX = Math.cos(a) * wave;
          baseY = Math.sin(a) * wave * Math.cos(tilt);
          baseZ = Math.sin(a) * wave * Math.sin(tilt);
        } else if (tgt.pttPart === 'ring2') {
          const a = tgt.pttA - t * (1.35 + lv * 2.2);
          const wave = 72 * (1 + Math.cos(tgt.pttA * 4 - t * 11) * (0.06 + lv * 0.28));
          const tilt = -0.62;
          baseX = Math.cos(a) * wave * Math.cos(tilt);
          baseY = Math.sin(a) * wave;
          baseZ = Math.cos(a) * wave * Math.sin(tilt);
        } else if (tgt.pttPart === 'sonar') {
          const spd = 0.65 + lv * 0.95;
          const phase = (t * spd + (tgt.pttWave ? 0.5 : 0)) % 1;
          const r = 34 + phase * (62 + lv * 18);
          baseX = Math.cos(tgt.pttA) * r;
          baseY = Math.sin(tgt.pttA) * r;
          baseZ = Math.sin(phase * Math.PI) * 14;
        }
      }

      if (currentShape === 'yawn' && tgt.yawnMouth) {
        const open = 0.62 + (Math.sin(t * 2.4) * 0.5 + 0.5) * 0.55;
        baseY = 26 + (baseY - 26) * open;
        baseX *= 0.78 + open * 0.25;
      }

      if (currentShape === 'sweat' && tgt.sweatDrop) {
        baseY += (Math.sin(t * 3.4) * 0.5 + 0.5) * 18;
      }

      if (currentShape === 'cat') {
        if (tgt.catEarSide) baseY += Math.sin(t * 5.2 + tgt.catEarSide) * 2.8;
        else if (tgt.catWhisker) baseY += Math.sin(t * 4.2 + tgt.catWhisker) * 3.2 * (tgt.catWhiskerU || 0);
      }

      // Peek-Cursor 360° Full-Face Tracking + Progressive Fast-Mouse Annoyance Squint!
      let peekVeinHue = null;
      let peekAlphaBoost = 1;
      if (currentShape === 'peek_cursor') {
        const faceShiftX = cursorDir.x * 22;
        const faceShiftY = cursorDir.y * 17;
        if (tgt.peekEye) {
          const inward = clamp((-tgt.peekEye * tgt.peekRelX + 1) * 0.5, 0, 1);
          // Calm vertical pill narrows slightly and slices diagonally inward (\  /) as annoyance rises
          let lx = tgt.peekLocalX * (1 + peekAnnoy * 0.08);
          let ly = tgt.peekLocalY * (1 - peekAnnoy * 0.18);
          if (peekAnnoy > 0.04) {
            const lidCut = -26 + peekAnnoy * (6 + inward * 20);
            if (ly < lidCut) ly = lidCut;
            // Subtle bottom squint when very irritated
            const botCut = 26 - peekAnnoy * 5;
            if (ly > botCut) ly = botCut;
          }
          // Natural calm blink every ~3.4s (pauses into tense glare when annoyed)
          if (peekAnnoy < 0.55) {
            const bPhase = t % 3.4;
            if (bPhase > 3.24) {
              const closeAmt = Math.sin(((bPhase - 3.24) / 0.16) * Math.PI);
              ly *= 1 - closeAmt * 0.88;
            }
          }
          // Subtle 3D eye perspective scale as face turns toward side
          const nearBoost = 1 + tgt.peekEye * cursorDir.x * 0.07;
          baseX = tgt.peekCx * (1 - Math.abs(cursorDir.x) * 0.08) + lx * nearBoost + faceShiftX;
          baseY = tgt.peekCy + ly + faceShiftY;
          baseZ = (tgt.peekCore ? 46 : 42) - Math.abs(cursorDir.x) * 4;
        } else if (typeof tgt.peekMouthU === 'number') {
          const u = tgt.peekMouthU;
          const frown = peekAnnoy * (u * u * 7.5 - 3.2);
          const tenseWave = peekAnnoy > 0.5 ? Math.sin(t * 24 + u * 6) * (peekAnnoy - 0.5) * 2.2 : 0;
          baseX = u * lerp(13.5, 16.5, peekAnnoy) + faceShiftX * 0.88;
          baseY = 30 + tgt.peekMouthRow + frown + tenseWave + faceShiftY * 0.88;
          baseZ = 42;
        } else if (typeof tgt.peekVeinX === 'number') {
          const veinMix = clamp((peekAnnoy - 0.62) / 0.18, 0, 1);
          if (veinMix > 0.01) {
            const throb = 1 + Math.sin(t * 12) * 0.12 * veinMix;
            const vx = 58 + (tgt.peekVeinX - 58) * throb + faceShiftX * 0.32;
            const vy = -47 + (tgt.peekVeinY + 47) * throb + faceShiftY * 0.32;
            baseX = lerp(baseX, vx, veinMix);
            baseY = lerp(baseY, vy, veinMix);
            baseZ = lerp(-22, 48, veinMix);
            peekAlphaBoost = lerp(1, 3.9, veinMix);
            peekVeinHue = '248, 82, 82';
          }
        }
      }

      // Live Cute Eye-Pupil Cursor Tracking + Soft Periodic Eye Blink!
      if (typeof tgt.pupilGaze === 'number') {
        baseX += clamp(gaze.x * tgt.pupilGaze * 1.15, -13, 13);
        baseY += clamp(gaze.y * tgt.pupilGaze * 1.05, -11, 11);
      }
      if (typeof tgt.blinkEyeY === 'number') {
        const bPhase = t % 3.4;
        if (bPhase > 3.24) {
          const closeAmt = Math.sin(((bPhase - 3.24) / 0.16) * Math.PI);
          baseY = lerp(baseY, tgt.blinkEyeY, closeAmt * 0.88);
        }
      }
      if (currentShape === 'shy_peek' && tgt.pawSide) {
        baseY += Math.sin(t * 3.6 + tgt.pawSide) * 2.4;
      }

      const audioWave = audioSmooth > 0.02
        ? 1 + Math.sin(t * 14 + (i % 7) * 1.1) * audioSmooth * 0.42
        : 1;
      const musicWave = currentShape === 'music'
        ? (Math.sin(t * 7 + (i % 5) * 1.2) * (0.28 + audioSmooth * 0.5) + 1)
        : audioWave;
      const peekJitter = currentShape === 'peek_cursor' && peekAnnoy > 0.35 ? (peekAnnoy - 0.35) * 2.4 : 0;
      const angryShakeX =
        currentShape === 'angry'
          ? Math.sin(t * 42 + i) * 2.0
          : currentShape === 'overthink'
          ? Math.sin(t * 20 + i) * 0.95
          : peekJitter > 0
          ? Math.sin(t * 38 + i) * peekJitter
          : 0;
      const angryShakeY =
        currentShape === 'angry'
          ? Math.cos(t * 37 + i) * 1.5
          : currentShape === 'overthink'
          ? Math.cos(t * 18 + i) * 0.75
          : peekJitter > 0
          ? Math.cos(t * 33 + i) * peekJitter * 0.75
          : 0;
      const rx1 = (baseX + angryShakeX) * cosY - baseZ * sinY;
      const rz1 = (baseX + angryShakeX) * sinY + baseZ * cosY;
      const ry2 = (baseY + angryShakeY) * musicWave * cosX - rz1 * sinX;
      const rz2 = (baseY + angryShakeY) * musicWave * sinX + rz1 * cosX;

      // Edge-Dock Ambient Crescent compression (sleek right-edge vertical sliver while working!)
      const dockScaleX = lerp(1.0, 0.50, dockMix);
      const dockScaleY = lerp(1.0, 1.06, dockMix);
      const dockOffsetX = dockMix * 28;
      let tx = rx1 * breathe * dockScaleX + dockOffsetX - flyVel.x * (i > 170 ? 1.2 : 0.3);
      let ty = ry2 * breathe * dockScaleY - flyVel.y * (i > 170 ? 1.2 : 0.3);
      const tz = rz2 * breathe;

      // Quantum Fission / Mitosis / Fusion 3D Particle Physics!
      if (fissionAnim) {
        const fa = fissionAnim;
        const fc = fa.cos;
        const fs = fa.sin;
        const along = tx * fc + ty * fs;
        const perp = -tx * fs + ty * fc;
        if (fa.kind === 'charge') {
          // Core compresses & builds crystalline vibration
          const comp = 1 - Math.sin(fa.p * Math.PI * 0.5) * 0.14;
          const vib = Math.sin(t * 48 + i * 1.3) * fa.p * 2.2;
          tx = tx * comp + vib;
          ty = ty * comp + Math.cos(t * 44 + i) * fa.p * 2.0;
        } else if (fa.kind === 'split_host') {
          // Real cellular dipole metaball stretch along split axis, then elastic snap-back recoil!
          const stretch = fa.p < 0.56
            ? Math.sin((fa.p / 0.56) * Math.PI * 0.5) * 0.52
            : Math.cos(((fa.p - 0.56) / 0.44) * Math.PI * 1.5) * 0.24 * (1 - fa.p);
          const waistPinch = fa.p < 0.56 ? Math.sin((fa.p / 0.56) * Math.PI * 0.5) * 0.34 : 0;
          const sAlong = along * (1 + stretch) + (fa.p < 0.56 ? 15 * Math.sin((fa.p / 0.56) * Math.PI * 0.5) : 0);
          const sPerp = perp * (1 - waistPinch * (1 - Math.min(1, Math.abs(along) / 76)));
          tx = sAlong * fc - sPerp * fs;
          ty = sAlong * fs + sPerp * fc;
        } else if (fa.kind === 'split_child') {
          // Newborn clone emerges from singularity with swirl & spring overshoot bloom!
          const easeOut = 1 - Math.pow(1 - fa.p, 3);
          const sc = 0.14 + easeOut * 0.86 + Math.sin(fa.p * Math.PI) * 0.14 * (1 - fa.p * 0.5);
          const twist = (1 - easeOut) * 2.6;
          const ct = Math.cos(twist);
          const stw = Math.sin(twist);
          const rtx = (tx * ct - ty * stw) * sc;
          const rty = (tx * stw + ty * ct) * sc;
          const pullBack = (1 - easeOut) * -18;
          tx = rtx + fc * pullBack;
          ty = rty + fs * pullBack;
        } else if (fa.kind === 'merge_child') {
          // Accelerating vortex implosion toward Host center!
          const imp = fa.p * fa.p;
          const sc = Math.max(0.06, 1 - imp * 0.94);
          const twist = imp * 3.8;
          const ct = Math.cos(twist);
          const stw = Math.sin(twist);
          const stretch = 1 + Math.sin(fa.p * Math.PI) * 0.45;
          const sAlong = along * stretch * sc + imp * 20;
          const sPerp = perp * sc * (1 - imp * 0.4);
          const mx = sAlong * fc - sPerp * fs;
          const my = sAlong * fs + sPerp * fc;
          tx = mx * ct - my * stw;
          ty = mx * stw + my * ct;
        } else if (fa.kind === 'merge_host') {
          // Soft elastic absorption ripple on Host orb
          const pulse = 1 + Math.sin(fa.p * Math.PI * 2.0) * 0.14 * (1 - fa.p);
          tx *= pulse;
          ty *= pulse;
        }
      }

      // Aerodynamic velocity comet stretch (elongates smoothly along flight vector, preserves volume!)
      if (aeroStretch > 0.01) {
        const along = tx * aeroCos + ty * aeroSin;
        const perp = -tx * aeroSin + ty * aeroCos;
        const sAlong = along * (1 + aeroStretch);
        const sPerp = perp * (1 - aeroStretch * 0.42);
        tx = sAlong * aeroCos - sPerp * aeroSin;
        ty = sAlong * aeroSin + sPerp * aeroCos;
      }
      // Elastic impact jelly squash-and-rebound on billiard hit or wall bounce!
      if (Math.abs(sqWave) > 0.004) {
        const along = tx * sqCos + ty * sqSin;
        const perp = -tx * sqSin + ty * sqCos;
        const sAlong = along * (1 - sqWave);
        const sPerp = perp * (1 + sqWave * 0.65);
        tx = sAlong * sqCos - sPerp * sqSin;
        ty = sAlong * sqSin + sPerp * sqCos;
      }

      p.vx += (tx - p.x) * springK;
      p.vy += (ty - p.y) * springK;
      p.vz += (tz - p.z) * springK;

      // Curl-Noise Vortex Swirl Impulse during expression transitions!
      if (morphSwirl > 0.04) {
        const angSwirl = morphSwirl * (isCalmMorph ? 0.20 : 0.38);
        p.vx += (-p.y * 0.045 + Math.sin(p.z * 0.08 + t * 4) * 1.4) * angSwirl;
        p.vy += (p.x * 0.045 + Math.cos(p.x * 0.08 + t * 4) * 1.4) * angSwirl;
      }

      if (scatterBurst > 0.05) {
        const len = Math.hypot(p.x, p.y, p.z) || 1;
        p.vx += (p.x / len) * scatterBurst * 5.2;
        p.vy += (p.y / len) * scatterBurst * 5.2;
      }

      let touchExcite = 0;
      if (pointer.active && !dragging) {
        const sx = CX + p.x;
        const sy = CY + p.y;
        const dx = sx - pointer.x;
        const dy = sy - pointer.y;
        const dist = Math.hypot(dx, dy);
        const radius = 96;
        if (dist < radius && dist > 0.5) {
          const force = Math.pow(1 - dist / radius, 1.45) * 17.0 * scatterStrength;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
          touchExcite = 1 - dist / radius;
        }
      }

      p.vx *= dampK;
      p.vy *= dampK;
      p.vz *= dampK;
      p.x += p.vx;
      p.y += p.vy;
      p.z += p.vz;

      const depth = clamp((p.z + 115) / 230, 0, 1);
      const twinkle = 0.62 + 0.38 * Math.sin(t * p.twinkle + p.phase);
      const alpha = clamp((0.22 + depth * 0.78) * twinkle * (tgt.b || 1) * peekAlphaBoost + touchExcite * 0.48 + audioSmooth * 0.25, 0.1, 1);

      drawList.push({
        sx: CX + p.x,
        sy: CY + p.y,
        z: p.z,
        depth,
        b: tgt.b || 1,
        size: p.size * (0.62 + depth * 0.55) * (1 + touchExcite * 0.36 + audioSmooth * 0.25),
        flare: p.flare * (0.6 + depth * 0.55) * (1 + touchExcite * 0.95 + audioSmooth * 0.4),
        alpha,
        warm: p.warm,
        paintHue: tgt.paintHue,
        lolRing: tgt.lolRing,
        blushCheek: tgt.blushCheek,
        gameBtn: tgt.gameBtn,
        hueOverride: peekVeinHue || tgt.hueOverride,
        idx: i,
      });
    }

    const paintHues = ['244, 114, 182', '125, 211, 252', '252, 211, 77', '192, 132, 252'];
    const gameBtnHues = ['251, 191, 36', '248, 113, 113', '52, 211, 153', '96, 165, 250'];
    const hubs = drawList.filter((d) => d.idx % 13 === 0);
    const maxAlpha = [
      'wink', 'smile', 'angry', 'overthink', 'thinking', 'hand', 'proud', 'dizzy', 'sleepy', 'tired',
      'cry', 'laugh', 'shock', 'smirk', 'yawn', 'sweat', 'cat', 'lol_ping',
      'peek_cursor', 'uwu_gaze', 'shy_peek',
      'logo_gemini', 'logo_claude', 'logo_openai', 'logo_ollama',
    ].includes(currentShape)
      ? 0.065
      : currentShape === 'sphere' && avatarForm === 'fireflies'
      ? 0.05
      : 0.20;

    const resolveStarColorStr = (d) =>
      d.hueOverride
        ? d.hueOverride
        : currentShape === 'painting' && typeof d.paintHue === 'number'
        ? paintHues[d.paintHue % paintHues.length]
        : currentShape === 'lol' && d.lolRing
        ? '56, 189, 248'
        : currentShape === 'gaming' && d.gameBtn
        ? gameBtnHues[(d.gameBtn - 1) % 4]
        : currentShape === 'blush' && d.blushCheek
        ? '244, 114, 182'
        : d.warm
        ? '254, 240, 200'
        : pal.halo;

    if (useGL) {
      // --- WEBGL2 ASTRA 2.0 GPU PIPELINE (1,680+ Stars · HDR Bloom · Bokeh · Volumetric Plasma · Dual-Surface Crystal) ---
      const sData = glRenderer.starData;
      const lData = glRenderer.lineData;
      const skinIdx = SKIN_IDX[orbSkin] || 0;
      const isPrism = orbSkin === 'prism' && !['angry', 'overthink', 'peek_cursor', 'tired', 'logo_gemini', 'logo_claude', 'logo_openai'].includes(currentShape);
      const isHextech = orbSkin === 'hextech' && currentShape === 'sphere';

      // Build delicate hub constellation filaments
      let lVerts = 0;
      const maxL = glRenderer.maxLineVerts - 2;
      for (let i = 0; i < hubs.length && lVerts < maxL; i++) {
        for (let j = i + 1; j < hubs.length && lVerts < maxL; j++) {
          const d2 = (hubs[i].sx - hubs[j].sx) ** 2 + (hubs[i].sy - hubs[j].sy) ** 2;
          if (d2 < 3200) {
            const la = (1 - d2 / 3200) * maxAlpha;
            let o = lVerts * 3;
            lData[o] = hubs[i].sx; lData[o + 1] = hubs[i].sy; lData[o + 2] = la;
            lData[o + 3] = hubs[j].sx; lData[o + 4] = hubs[j].sy; lData[o + 5] = la;
            lVerts += 2;
          }
        }
      }

      let sCount = 0;
      const maxS = glRenderer.maxStars;
      const voicePttHot = currentShape === 'voice_ptt' && audioSmooth > 0.14
        ? clamp((audioSmooth - 0.14) / 0.62, 0, 1)
        : 0;
      const pushStar = (x, y, sz, al, dep, fl, r, g, b) => {
        if (sCount >= maxS) return;
        const aFinal = al * fissionAlpha;
        if (aFinal <= 0.004) return;
        let rr = r, gg = g, bb = b;
        if (voicePttHot > 0.02) {
          // Shift dynamically toward luminous Coral-Magenta energy as voice peaks!
          rr = lerp(rr, 0.98, voicePttHot * 0.62);
          gg = lerp(gg, 0.34, voicePttHot * 0.45);
          bb = lerp(bb, 0.58, voicePttHot * 0.38);
        }
        if (fissionTintNorm && fissionTintMix > 0.01) {
          rr = lerp(r, fissionTintNorm[0], fissionTintMix);
          gg = lerp(g, fissionTintNorm[1], fissionTintMix);
          bb = lerp(b, fissionTintNorm[2], fissionTintMix);
        }
        const o = sCount * 9;
        sData[o] = x; sData[o + 1] = y; sData[o + 2] = sz;
        sData[o + 3] = aFinal; sData[o + 4] = dep; sData[o + 5] = fl;
        sData[o + 6] = rr; sData[o + 7] = gg; sData[o + 8] = bb;
        sCount += 1;
      };

      // Layer C: 480 Ambient Cosmic Curl-Noise Stardust & Comet-Trail Motes (reduced 60% when docked!)
      const activeDust = dockMix > 0.7 ? Math.floor(DUST_N * 0.42) : isFrontIcon ? Math.floor(DUST_N * 0.55) : DUST_N;
      const haloNorm = rgbNormCached(pal.halo);
      const lineNorm = rgbNormCached(pal.line);
      const dockScaleX = lerp(1.0, 0.50, dockMix);
      const dockScaleY = lerp(1.0, 1.06, dockMix);
      const dockOffsetX = dockMix * 28;
      const dustScale = isHalo ? 3.55 : breathe;
      const speedTrail = Math.hypot(flyVel.x, flyVel.y);

      for (let i = 0; i < activeDust; i++) {
        const m = dustMotes[i];
        const sw = t * m.spd + m.phase;
        const curlX = Math.sin(sw * 1.15 + m.by * 0.04) * (7 + morphSwirl * 22);
        const curlY = Math.cos(sw * 0.95 + m.bz * 0.04) * (7 + morphSwirl * 22);
        const curlZ = Math.sin(sw * 0.8 + m.bx * 0.04) * 7;
        const mx = m.bx + curlX;
        const my = m.by + curlY;
        const mz = m.bz + curlZ;
        const rx = mx * cosY - mz * sinY;
        const rz1 = mx * sinY + mz * cosY;
        const ry = my * cosX - rz1 * sinX;
        const rz = my * sinX + rz1 * cosX;
        const dep = clamp((rz + 115) / 230, 0, 1);
        const sx = CX + rx * dustScale * dockScaleX + dockOffsetX - flyVel.x * m.trailLag * (1 + speedTrail * 0.06);
        const sy = CY + ry * dustScale * dockScaleY - flyVel.y * m.trailLag * (1 + speedTrail * 0.06);
        const tw = 0.45 + 0.55 * Math.sin(t * 2.4 + m.phase);
        const baseA = isFrontIcon ? 0.24 : 0.44;
        const al = clamp((0.14 + dep * baseA) * tw * (1 + morphSwirl * 0.65), 0.04, 0.85);
        let cr = m.goldAccent && (isHextech || orbSkin === 'jarvis') ? 0.99 : haloNorm[0];
        let cg = m.goldAccent && (isHextech || orbSkin === 'jarvis') ? 0.78 : haloNorm[1];
        let cb = m.goldAccent && (isHextech || orbSkin === 'jarvis') ? 0.28 : haloNorm[2];
        if (isPrism) {
          const pa = Math.atan2(sy - CY, sx - CX) + t * 0.6;
          cr = 0.62 + 0.36 * Math.cos(pa);
          cg = 0.62 + 0.36 * Math.cos(pa + 2.094);
          cb = 0.62 + 0.36 * Math.cos(pa + 4.188);
        } else if (m.goldAccent && orbSkin === 'nebula') {
          cr = lineNorm[0]; cg = lineNorm[1]; cb = lineNorm[2];
        }
        pushStar(sx, sy, m.size * (0.75 + dep * 0.65) * orbScale, al, dep, 0, cr, cg, cb);
      }

      // Layer B + A: 960 Structural High-Density Sub-Stars + 240 Primary Hero Constellation Stars!
      for (let i = 0; i < N; i++) {
        const d = drawList[i];
        const col = rgbNormCached(resolveStarColorStr(d));
        let cr = col[0], cg = col[1], cb = col[2];
        if (isPrism && !d.hueOverride) {
          const pa = Math.atan2(d.sy - CY, d.sx - CX) + t * 0.7 + d.depth * 1.4;
          cr = lerp(cr, 0.58 + 0.40 * Math.cos(pa), 0.52);
          cg = lerp(cg, 0.58 + 0.40 * Math.cos(pa + 2.094), 0.52);
          cb = lerp(cb, 0.58 + 0.40 * Math.cos(pa + 4.188), 0.52);
        } else if (isHextech && d.idx >= 165 && !d.hueOverride) {
          cr = 0.99; cg = 0.76; cb = 0.22;
        }

        // Structural sub-star ribbon bridging close neighbors in the same feature (makes eyes/skills razor-sharp!)
        const next = i < N - 1 ? drawList[i + 1] : null;
        const canBridge =
          next &&
          d.b > 0.55 &&
          next.b > 0.55 &&
          Math.abs(d.z - next.z) < 15 &&
          Math.hypot(next.sx - d.sx, next.sy - d.sy) < 26;
        const subCount = IS_LITE ? 2 : dockMix > 0.7 ? 2 : 4;
        for (let s = 1; s <= subCount; s++) {
          const u = s / (subCount + 1);
          let bx, by;
          if (canBridge) {
            const jit = Math.sin(t * 3.1 + i * 2.3 + s * 1.7) * 0.85;
            bx = lerp(d.sx, next.sx, u) + jit;
            by = lerp(d.sy, next.sy, u) - jit * 0.7;
          } else {
            const ang = t * 1.2 + i * 1.9 + s * 1.57;
            const spread = d.b > 0.55 ? 2.4 : 5.2;
            bx = d.sx + Math.cos(ang) * spread;
            by = d.sy + Math.sin(ang) * spread;
          }
          pushStar(
            bx,
            by,
            clamp(d.size * (canBridge ? 3.5 : 2.6), 3.0, 15.0),
            d.alpha * (canBridge ? 0.62 : 0.38),
            d.depth,
            0,
            cr,
            cg,
            cb
          );
        }

        // Primary star (with 4-point diamond flare on major hubs!)
        const flareNorm = d.flare > 2 ? clamp(d.flare / 16, 0.2, 1.0) : 0;
        const lightBoost = 1 + lightSurfaceSmooth * 0.14;
        const ptSize = clamp(d.size * (flareNorm > 0 ? 7.8 : 5.2) * lightBoost, 4.5, 44.0);
        pushStar(d.sx, d.sy, ptSize, d.alpha, d.depth, flareNorm, cr, cg, cb);
      }

      glRenderer.renderFrame({
        w: W,
        h: H,
        t,
        cx: CX + gaze.x * 0.55 + dockOffsetX,
        cy: CY + gaze.y * 0.55,
        radiusNorm: isHalo ? 0.96 : clamp(0.47 * orbScale * (1 + audioSmooth * 0.14), 0.28, 0.68),
        haloRgb: pal.halo,
        coreRgb: pal.core,
        lineRgb: pal.line,
        lightSurface: lightSurfaceSmooth,
        bgRgb: bgRgbSmooth,
        audio: audioSmooth,
        isHalo,
        dockMix,
        skinIdx,
        starCount: sCount,
        lineVertCount: lVerts,
      });
    } else {
      // Canvas 2D Fallback (only if WebGL is unavailable on VM/legacy GPU)
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = 0.55;
      for (let i = 0; i < hubs.length; i++) {
        for (let j = i + 1; j < hubs.length; j++) {
          const d2 = (hubs[i].sx - hubs[j].sx) ** 2 + (hubs[i].sy - hubs[j].sy) ** 2;
          if (d2 < 3200) {
            ctx.strokeStyle = `rgba(${pal.line}, ${((1 - d2 / 3200) * maxAlpha).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(hubs[i].sx, hubs[i].sy);
            ctx.lineTo(hubs[j].sx, hubs[j].sy);
            ctx.stroke();
          }
        }
      }
      drawList.sort((a, b) => a.z - b.z);
      for (const d of drawList) {
        drawStar(d.sx, d.sy, d.size, d.flare, d.alpha, pal.core, resolveStarColorStr(d));
      }
    }

    drawPomodoroOverlay(pal);
    ctx.globalCompositeOperation = 'source-over';
  }
  requestAnimationFrame(tick);

  // =========================================================================
  // DROP-TO-ORB (QUANTUM BLACKHOLE FILE INTAKE!)
  // =========================================================================
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    wakeEco();
    dragDepth += 1;
    if (!isDragOverFile && !mediaMode) {
      isDragOverFile = true;
      preDragShape = currentShape;
      currentShape = 'blackhole';
      scatterBurst = 0.75;
      stage.classList.add('drag-over');
      playSfx('summon');
    }
  });
  window.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  });
  window.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0 && isDragOverFile) {
      isDragOverFile = false;
      stage.classList.remove('drag-over');
      if (!mediaMode) currentShape = preDragShape || 'sphere';
    }
  });
  window.addEventListener('drop', async (e) => {
    e.preventDefault();
    wakeEco();
    dragDepth = 0;
    isDragOverFile = false;
    stage.classList.remove('drag-over');
    playSfx('drop');
    currentShape = 'spark';
    scatterBurst = 1.3;

    const files = Array.from(e.dataTransfer?.files || []);
    const paths = [];
    const blobs = [];
    for (const f of files) {
      const diskPath = window.pateeez.getFilePath ? window.pateeez.getFilePath(f) : f.path || '';
      if (diskPath) {
        paths.push(diskPath);
      } else if (f.size < 15 * 1024 * 1024) {
        const dataUrl = await new Promise((resolve) => {
          const fr = new FileReader();
          fr.onload = () => resolve(String(fr.result || ''));
          fr.onerror = () => resolve('');
          fr.readAsDataURL(f);
        });
        if (dataUrl) blobs.push({ name: f.name || 'dropped_item', dataUrl });
      }
    }
    const droppedText = !paths.length && !blobs.length ? String(e.dataTransfer?.getData('text/plain') || '').trim() : '';
    if (paths.length || blobs.length || droppedText) {
      await window.pateeez.orbFilesDropped({ paths, blobs, text: droppedText });
    }
    setTimeout(() => {
      if (!mediaMode && currentShape === 'spark') currentShape = 'sphere';
    }, 2200);
  });

  // =========================================================================
  // EXPANDED MEDIA SPHERE CONTROLS
  // =========================================================================
  function renderActiveMedia() {
    if (!mediaImages.length) return;
    mediaIndex = ((mediaIndex % mediaImages.length) + mediaImages.length) % mediaImages.length;
    const cur = mediaImages[mediaIndex];
    mediaImg.src = cur.dataUrl || cur.fileUrl || '';
    mediaImg.alt = cur.alt || 'Ảnh AI';
    if (mediaImages.length > 1) {
      mbNav.classList.remove('hidden');
      mbCount.textContent = `${mediaIndex + 1}/${mediaImages.length}`;
    } else {
      mbNav.classList.add('hidden');
    }
  }

  function openMediaSphere(images) {
    if (!Array.isArray(images) || !images.length) return;
    wakeEco();
    playSfx('bloom');
    mediaImages = images;
    mediaIndex = 0;
    mediaClosing = false;
    mediaMode = true;
    clearTimeout(revertTimer);
    syncCanvasResolution(true);
    currentShape = 'halo';
    scatterBurst = 1.4;
    mediaSphere.classList.remove('contain-mode', 'closing', 'open');
    mediaBar.classList.remove('open');
    mbFit.textContent = 'Đủ khung';
    renderActiveMedia();

    if (bloomFlash) {
      bloomFlash.classList.remove('pulse');
      void bloomFlash.offsetWidth;
      bloomFlash.classList.add('pulse');
    }
    setTimeout(() => {
      if (!mediaMode || mediaClosing) return;
      mediaSphere.classList.add('open');
      setTimeout(() => {
        if (mediaMode && !mediaClosing) mediaBar.classList.add('open');
      }, 220);
    }, 65);
  }

  function closeMediaSphere(notifyMain = true) {
    if (!mediaMode || mediaClosing) return;
    wakeEco();
    mediaClosing = true;
    mediaBar.classList.remove('open');
    mediaSphere.classList.add('closing');
    mediaSphere.classList.remove('open');
    currentShape = 'sphere';
    scatterBurst = 0.85;
    setTimeout(() => {
      mediaMode = false;
      mediaClosing = false;
      mediaImages = [];
      mediaImg.src = '';
      mediaSphere.classList.remove('closing');
      syncCanvasResolution(false);
      if (notifyMain && window.pateeez.orbMediaClose) {
        window.pateeez.orbMediaClose();
      }
    }, 340);
  }

  mbPrev.addEventListener('click', (e) => { e.stopPropagation(); mediaIndex -= 1; renderActiveMedia(); });
  mbNext.addEventListener('click', (e) => { e.stopPropagation(); mediaIndex += 1; renderActiveMedia(); });
  mbFit.addEventListener('click', (e) => {
    e.stopPropagation();
    mediaSphere.classList.toggle('contain-mode');
    syncOrbLangUI();
  });
  mbOpen.addEventListener('click', (e) => {
    e.stopPropagation();
    const cur = mediaImages[mediaIndex];
    if (cur?.filePath && window.pateeez.orbMediaOpen) window.pateeez.orbMediaOpen(cur.filePath);
  });
  mbSave.addEventListener('click', async (e) => {
    e.stopPropagation();
    const cur = mediaImages[mediaIndex];
    if (!cur?.filePath || !window.pateeez.orbMediaSave) return;
    const res = await window.pateeez.orbMediaSave(cur.filePath);
    if (res?.ok) {
      mbSave.textContent = currentLang === 'en' ? 'Saved ✓' : 'Đã lưu ✓';
      setTimeout(syncOrbLangUI, 1600);
    }
  });
  mbClose.addEventListener('click', (e) => {
    e.stopPropagation();
    closeMediaSphere(true);
  });
  mediaSphere.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    const cur = mediaImages[mediaIndex];
    if (cur?.filePath && window.pateeez.orbMediaOpen) window.pateeez.orbMediaOpen(cur.filePath);
  });
  // Holographic Media Sphere 3D Parallax Tilt + Moving Glass Specular Reflection
  mediaSphere.addEventListener('mousemove', (e) => {
    if (!mediaMode || mediaClosing || dragging) return;
    const r = mediaSphere.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    mediaSphere.style.transform = `translate(-50%, -50%) perspective(780px) rotateX(${(-ny * 6.5).toFixed(2)}deg) rotateY(${(nx * 6.5).toFixed(2)}deg) scale(1.015)`;
    mediaSphere.style.setProperty('--ms-x', `${Math.round(((nx + 1) * 0.5) * 100)}%`);
    mediaSphere.style.setProperty('--ms-y', `${Math.round(((ny + 1) * 0.5) * 100)}%`);
  });
  mediaSphere.addEventListener('mouseleave', () => {
    if (mediaMode && !mediaClosing) mediaSphere.style.transform = '';
  });

  // =========================================================================
  // POINTER, PETTING (VUỐT VE), STARTLE & THROW-INERTIA PHYSICS
  // =========================================================================
  stage.addEventListener('mouseenter', () => {
    if (showHoverTag && botDisplayName && botNameTag && !mediaMode) {
      botNameTxt.textContent = botDisplayName;
      botNameTag.classList.add('show');
      clearTimeout(hoverTagTimer);
      hoverTagTimer = setTimeout(() => botNameTag.classList.remove('show'), 1800);
    }
  });
  stage.addEventListener('mousemove', (e) => {
    wakeEco();
    const r = stage.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const py = ((e.clientY - r.top) / r.height) * H;
    pointer.x = px;
    pointer.y = py;
    pointer.active = !mediaMode;

    if (!dragging && !mediaMode) {
      const now = Date.now();
      const distCenter = Math.hypot(px - CX, py - CY);
      if (petLastPt.ts > 0 && now - petLastPt.ts < 280) {
        const step = Math.hypot(px - petLastPt.x, py - petLastPt.y);
        if (step > 44 && distCenter < 96 && currentShape !== 'peek_cursor' && now - lastStartleNotify > 6500) {
          lastStartleNotify = now;
          petTravel = 0;
          if (window.pateeez.orbStartled) window.pateeez.orbStartled(BOT_ID);
        } else if (distCenter < 118 && step >= 1.5 && step <= 26) {
          petTravel += step;
          if (petTravel >= 245 && now - lastPetNotify > 4800) {
            lastPetNotify = now;
            petTravel = 0;
            scatterBurst = 0.35;
            if (window.pateeez.orbPetted) window.pateeez.orbPetted(BOT_ID);
          }
        }
      } else {
        petTravel *= 0.4;
      }
      petLastPt = { x: px, y: py, ts: now };
    }
  });
  stage.addEventListener('mouseleave', () => {
    pointer.active = false;
    petTravel = 0;
    clearTimeout(hoverTagTimer);
    if (botNameTag && !pinBadge) botNameTag.classList.remove('show');
  });

  stage.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    if (e.target && e.target.closest('#media-bar')) return;
    wakeEco();
    dragging = true;
    scatterBurst = mediaMode ? 0.35 : 0.8;
    dragStart = { sx: e.screenX, sy: e.screenY, moved: false };
    lastDragPt = { sx: e.screenX, sy: e.screenY, vx: 0, vy: 0, ts: performance.now() };
    throwVel = { vx: 0, vy: 0 };
    window.pateeez.orbDrag({ botId: BOT_ID, dragging: true });
  });

  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    if (!Number.isFinite(e.screenX) || !Number.isFinite(e.screenY)) return;
    wakeEco();
    if (Math.hypot(e.screenX - dragStart.sx, e.screenY - dragStart.sy) > 5) dragStart.moved = true;
    const nowTs = performance.now();
    const dt = Math.max(8, nowTs - lastDragPt.ts);
    const vx = e.screenX - lastDragPt.sx;
    const vy = e.screenY - lastDragPt.sy;
    const nextVx = lerp(throwVel.vx || 0, (vx / dt) * 18, 0.55);
    const nextVy = lerp(throwVel.vy || 0, (vy / dt) * 18, 0.55);
    throwVel.vx = Number.isFinite(nextVx) ? nextVx : 0;
    throwVel.vy = Number.isFinite(nextVy) ? nextVy : 0;

    if (!mediaMode && lastDragPt.vx !== 0 && Math.sign(vx) !== Math.sign(lastDragPt.vx) && Math.abs(vx) > 12) {
      shakeEnergy += Math.abs(vx);
      const now = Date.now();
      if (shakeEnergy > 140 && now - lastShakeNotify > 8000) {
        lastShakeNotify = now;
        shakeEnergy = 0;
        if (window.pateeez.orbShaken) window.pateeez.orbShaken(BOT_ID);
      }
    }
    lastDragPt = { sx: e.screenX, sy: e.screenY, vx, vy, ts: nowTs };
    window.pateeez.orbDrag({ botId: BOT_ID, dragging: true, screenX: e.screenX, screenY: e.screenY, vx: throwVel.vx, vy: throwVel.vy });
  });

  window.addEventListener('mouseup', () => {
    if (!dragging) return;
    dragging = false;
    const age = performance.now() - lastDragPt.ts;
    const flickVx = age < 90 && Number.isFinite(throwVel.vx) ? clamp(throwVel.vx, -38, 38) : 0;
    const flickVy = age < 90 && Number.isFinite(throwVel.vy) ? clamp(throwVel.vy, -38, 38) : 0;
    window.pateeez.orbDrag({ botId: BOT_ID, dragging: false, vx: flickVx, vy: flickVy });
    if (!dragStart.moved && !mediaMode) {
      playSfx('summon');
      window.pateeez.orbClick(BOT_ID);
    }
  });

  // =========================================================================
  // IPC LISTENERS
  // =========================================================================
  window.pateeez.onOrbCursor((pt) => {
    const dx = Number(pt?.dx) || 0;
    const dy = Number(pt?.dy) || 0;
    const dist = Math.hypot(dx, dy);
    if (dist < 145 || Math.hypot(pt.vx || 0, pt.vy || 0) > 0.4 || currentShape === 'peek_cursor') wakeEco();

    // True 360° radial cursor direction (never clips diagonally into fixed corners!)
    const ux = dist > 1 ? dx / dist : 0;
    const uy = dist > 1 ? dy / dist : 0;
    const mag = Math.tanh(dist / 170);
    cursorDirTarget.x = ux * mag;
    cursorDirTarget.y = uy * mag;
    gazeTarget.x = ux * mag * 12;
    gazeTarget.y = uy * mag * 10;

    // Live cursor speed + direction-whip bonus for progressive peek_cursor annoyance
    const stepDx = dx - lastCursorDx;
    const stepDy = dy - lastCursorDy;
    const stepSpd = Number.isFinite(pt?.speed) ? pt.speed : Math.hypot(stepDx, stepDy);
    const whipReverse =
      currentShape === 'peek_cursor' &&
      stepSpd > 30 &&
      lastCursorMoveTs > 0 &&
      (Math.sign(stepDx) !== Math.sign(cursorDir.x) || Math.sign(stepDy) !== Math.sign(cursorDir.y));
    cursorSpeedLive = whipReverse ? stepSpd * 1.32 : stepSpd;
    if (stepSpd > 0.6) lastCursorMoveTs = performance.now();
    lastCursorDx = dx;
    lastCursorDy = dy;

    if (typeof pt?.debugAnnoy === 'number') {
      peekAnnoy = clamp(pt.debugAnnoy, 0, 1);
    }

    flyVel.x = mediaMode ? 0 : (pt.vx || 0);
    flyVel.y = mediaMode ? 0 : (pt.vy || 0);
    if (typeof pt?.spin === 'number' && Math.abs(pt.spin) > 0.01) {
      spinVel = clamp(pt.spin, -0.5, 0.5);
    }
    if (typeof pt?.impact === 'number' && pt.impact > 0.05) {
      impactSquash = clamp(pt.impact, 0.2, 1.0);
      impactAngle = Number(pt.impactAngle) || 0;
      impactPhase = 0;
      scatterBurst = Math.max(scatterBurst, pt.impact * 0.72);
      wakeEco();
    }
  });

  window.pateeez.onOrbState((data) => {
    wakeEco();
    if (mediaMode) return;
    const alias = {
      idle: 'sphere', happy: 'smile', acting: 'spark', watching: 'music', sleep: 'moon', stopped: 'alert',
      bolt: 'spark', crown: 'trophy', eye: 'peek_cursor', question: 'lol_ping', gg: 'trophy',
      exhausted: 'tired', limit: 'tired', fatigue: 'tired',
      gemini: 'logo_gemini', claude: 'logo_claude', openai: 'logo_openai', chatgpt: 'logo_openai', ollama: 'logo_ollama', antigravity: 'logo_antigravity', anti: 'logo_antigravity',
      'aa-arch': 'agent_arch', 'aa-cad': 'agent_cad', 'aa-sketchup': 'agent_sketchup', 'aa-render': 'agent_render',
      'aa-qa': 'agent_qa', 'aa-drawing-reviewer': 'agent_reviewer', 'aa-code': 'agent_code', 'aa-gemini': 'agent_gemini',
      blush: 'uwu_gaze', nerd: 'calculating', fire: 'spark', rocket: 'spark', shield: 'proud',
      butterfly: 'smile', galaxy: 'sphere', northstar: 'spark', star_eyes: 'uwu_gaze',
      kiss: 'love', angel: 'smile', devil: 'smirk', money: 'proud', ghost: 'shy_peek',
      alien: 'peek_cursor', fireworks: 'trophy', rainbow: 'smile', snow: 'sphere', rain: 'coffee',
      dragon: 'leesin_r', yasuo_r: 'yasuo_q', ahri_e: 'love', teemo_r: 'lol_ping',
      jinx_r: 'lol_penta', darius_r: 'zed_r', thresh_q: 'zed_r', ezreal_r: 'lux_r', lol_baron: 'lol',
      defeat: 'lol_defeat', loss: 'lol_defeat', comfort: 'lol_defeat',
    };
    const next = FORMATIONS[data.shape] ? data.shape : alias[data.shape] || 'sphere';
    if (next === 'overthink' && currentShape !== 'overthink') playSfx('overthink');
    if (next !== currentShape) {
      shapeChangedAt = performance.now();
      const gentleNext = next === 'thinking' || next === 'overthink';
      morphSwirl = next === 'sphere' ? 0.55 : gentleNext ? 0.42 : 1.0;
    }
    currentShape = next;
    if (typeof data.badgeText === 'string' && botNameTxt && botNameTag) {
      botDisplayName = data.badgeText;
      botNameTxt.textContent = data.badgeText;
      if (pinBadge && data.badgeText) botNameTag.classList.add('show');
    }
    if (data.burst && next !== 'overthink') scatterBurst = next === 'thinking' ? 0.45 : 0.95;
    clearTimeout(revertTimer);
    if (data.durationMs && data.durationMs > 0 && next !== 'moon' && next !== 'sleepy') {
      revertTimer = setTimeout(() => {
        if (!mediaMode) currentShape = 'sphere';
      }, data.durationMs);
    }
  });

  if (window.pateeez.onOrbLife) {
    window.pateeez.onOrbLife((data) => {
      if (data && typeof data === 'object') {
        lifeState = { ...lifeState, ...data };
      }
    });
  }

  if (window.pateeez.onOrbMedia) {
    window.pateeez.onOrbMedia((data) => {
      if (data?.open && Array.isArray(data.images) && data.images.length) {
        openMediaSphere(data.images);
      } else {
        closeMediaSphere(false);
      }
    });
  }

  if (window.pateeez.onOrbTimer) {
    window.pateeez.onOrbTimer((data) => {
      wakeEco();
      timerState = data || { active: false };
    });
  }

  if (window.pateeez.onOrbAudio) {
    window.pateeez.onOrbAudio((data) => {
      wakeEco();
      audioTarget = clamp(Number(data?.level) || 0, 0, 1);
    });
  }

  if (window.pateeez.onOrbZen) {
    window.pateeez.onOrbZen((data) => {
      stage.classList.toggle('zen-ghost', Boolean(data?.zen));
    });
  }

  if (window.pateeez.onOrbSfx) {
    window.pateeez.onOrbSfx((data) => {
      if (data?.kind) playSfx(data.kind);
    });
  }

  if (window.pateeez.onOrbSurface) {
    window.pateeez.onOrbSurface((data) => {
      if (typeof data?.lightRatio === 'number' && Number.isFinite(data.lightRatio)) {
        lightSurfaceTarget = clamp(data.lightRatio, 0, 1);
      } else if (typeof data?.luma === 'number' && Number.isFinite(data.luma)) {
        lightSurfaceTarget = clamp((data.luma - 82) / 108, 0, 1);
      } else {
        lightSurfaceTarget = data?.light ? 1 : 0;
      }
      if (Array.isArray(data?.bgRgb) && data.bgRgb.length >= 3) {
        bgRgbTarget = [
          clamp(Number(data.bgRgb[0]) / 255, 0, 1),
          clamp(Number(data.bgRgb[1]) / 255, 0, 1),
          clamp(Number(data.bgRgb[2]) / 255, 0, 1),
        ];
      } else {
        const g = lightSurfaceTarget > 0.5 ? 0.94 : 0.07;
        bgRgbTarget = [g, g, g];
      }
      if (typeof data?.debugInstant === 'boolean' && data.debugInstant) {
        lightSurfaceSmooth = lightSurfaceTarget;
        bgRgbSmooth = [...bgRgbTarget];
      }
      wakeEco();
    });
  }

  if (window.pateeez.onOrbDock) {
    window.pateeez.onOrbDock((data) => {
      dockTarget = data?.docked ? 1 : 0;
      if (typeof data?.debugInstant === 'boolean' && data.debugInstant) {
        dockMix = dockTarget;
      }
      wakeEco();
    });
  }

  if (window.pateeez.onOrbPause) {
    window.pateeez.onOrbPause((data) => {
      const nextPaused = Boolean(data?.paused);
      if (nextPaused === orbPaused) return;
      orbPaused = nextPaused;
      if (!orbPaused) {
        wakeEco();
        requestAnimationFrame(tick);
      }
    });
  }

  if (window.pateeez.onOrbFission) {
    window.pateeez.onOrbFission((data) => {
      if (!data || !data.kind) return;
      wakeEco();
      if (orbPaused) {
        orbPaused = false;
        requestAnimationFrame(tick);
      }
      const dur = Math.max(200, Number(data.durationMs) || 680);
      const ang = Number(data.angle) || 0;
      fissionState = {
        kind: String(data.kind),
        angle: ang,
        cos: Math.cos(ang),
        sin: Math.sin(ang),
        colorRgb: data.colorRgb || null,
        startAt: performance.now(),
        dur,
      };
      if (data.sfx) playSfx(data.sfx);
      if (data.kind === 'split_child') {
        scatterBurst = 0.42;
        morphSwirl = 0.92;
      } else if (data.kind === 'merge_host') {
        scatterBurst = 0.38;
        morphSwirl = 0.65;
      }
    });
  }

  window.pateeez.onOrbConfig((cfg) => {
    if (!cfg) return;
    wakeEco();
    if (cfg.lang) {
      currentLang = cfg.lang;
      syncOrbLangUI();
    }
    if (cfg.palette) paletteKey = cfg.palette;
    if (cfg.orbSkin) orbSkin = cfg.orbSkin;
    if (cfg.customColor) customRgb = hexToRgbTuple(cfg.customColor);
    syncOrbAccentVars(paletteKey, cfg.customColor);
    if (cfg.avatarForm) avatarForm = cfg.avatarForm;
    if (typeof cfg.sfxEnabled === 'boolean') sfxEnabled = cfg.sfxEnabled;
    if (typeof cfg.orbScale === 'number') orbScale = clamp(cfg.orbScale, 0.55, 1.50);
    if (typeof cfg.scatterStrength === 'number') scatterStrength = clamp(cfg.scatterStrength, 0.4, 1.8);
    if (typeof cfg.botDisplayName === 'string') {
      botDisplayName = cfg.botDisplayName;
      if (botNameTxt) botNameTxt.textContent = botDisplayName;
    }
    if (typeof cfg.showHoverTag === 'boolean') showHoverTag = cfg.showHoverTag;
    if (typeof cfg.pinBadge === 'boolean') {
      pinBadge = cfg.pinBadge;
      if (botNameTag) {
        if (pinBadge && botDisplayName) {
          if (botNameTxt) botNameTxt.textContent = botDisplayName;
          botNameTag.classList.add('show');
        } else if (!pinBadge) {
          botNameTag.classList.remove('show');
        }
      }
    }
  });
})();
