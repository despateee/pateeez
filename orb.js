/* PATEEEZ V2.0 Monster Orb Engine — 240 Stars, 4 Avatar Forms, 28 Morphs, Drop-to-Orb Blackhole, Live Pomodoro Ring, Audio Waveform, Micro-SFX & Smart Eco FPS */
(() => {
  const stage = document.getElementById('orb-stage');
  const canvas = document.getElementById('orb-canvas');
  const ctx = canvas.getContext('2d');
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
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  let mediaMode = false;
  let mediaImages = [];
  let mediaIndex = 0;
  let mediaClosing = false;

  function syncCanvasResolution(isMedia) {
    const target = isMedia ? 840 : 400;
    if (canvas.width !== target || canvas.height !== target) {
      canvas.width = target;
      canvas.height = target;
      W = target;
      H = target;
      CX = W / 2;
      CY = H / 2;
    }
  }

  let paletteKey = 'ice';
  let customRgb = '125, 211, 252';
  let currentLang = 'vi';
  let avatarForm = 'astra'; // 'astra' | 'jarvis' | 'quantum' | 'fireflies'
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
  let pointer = { x: -999, y: -999, active: false };
  let gazeTarget = { x: 0, y: 0 };
  let gaze = { x: 0, y: 0 };
  let flyVel = { x: 0, y: 0 };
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

  function genSmile() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 52) {
        const u = i / 51;
        const a = Math.PI * 1.08 + u * Math.PI * 0.84;
        arr.push({ x: -34 + Math.cos(a) * 22, y: -6 + Math.sin(a) * 20, z: 34, b: 1.42 });
      } else if (i < 104) {
        const u = (i - 52) / 51;
        const a = Math.PI * 1.08 + u * Math.PI * 0.84;
        arr.push({ x: 34 + Math.cos(a) * 22, y: -6 + Math.sin(a) * 20, z: 34, b: 1.42 });
      } else if (i < 174) {
        const u = (i - 104) / 69;
        const a = Math.PI * 0.14 + u * Math.PI * 0.72;
        arr.push({ x: Math.cos(a) * 34, y: 14 + Math.sin(a) * 26, z: 34, b: 1.38 });
      } else {
        const idx = i - 174;
        const a = (idx / 66) * Math.PI * 2;
        const r = 82 + (idx % 5) * 4;
        arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: -26, b: 0.36 });
      }
    }
    return arr;
  }

  function genWink() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 54) {
        const a = (i / 54) * Math.PI * 2;
        const r = 16 + (i % 2) * 2.5;
        arr.push({ x: -34 + Math.cos(a) * r, y: -14 + Math.sin(a) * r, z: 36, b: 1.42 });
      } else if (i < 74) {
        const a = ((i - 54) / 20) * Math.PI * 2;
        const r = (i % 3) * 2.4;
        arr.push({ x: -32 + Math.cos(a) * r, y: -15 + Math.sin(a) * r, z: 42, b: 1.55 });
      } else if (i < 104) {
        const u = (i - 74) / 29;
        const x = lerp(48, 20, u);
        const y = lerp(-24, -13, u) - Math.sin(u * Math.PI) * 3.5;
        arr.push({ x, y, z: 38, b: 1.48 });
      } else if (i < 134) {
        const u = (i - 104) / 29;
        const x = lerp(20, 48, u);
        const y = lerp(-13, -3, u) + Math.sin(u * Math.PI) * 2.5;
        arr.push({ x, y, z: 38, b: 1.48 });
      } else if (i < 150) {
        const j = i - 134;
        const ray = j % 4;
        const u = Math.floor(j / 4) / 3;
        const a = (ray * Math.PI) / 2;
        arr.push({ x: 60 + Math.cos(a) * u * 10, y: -27 + Math.sin(a) * u * 10, z: 40, b: 1.5 });
      } else if (i < 208) {
        const u = (i - 150) / 57;
        const a = Math.PI * 0.12 + u * Math.PI * 0.74;
        arr.push({ x: Math.cos(a) * 33 + 2, y: 15 + Math.sin(a) * 25 - u * 4, z: 36, b: 1.4 });
      } else {
        const idx = i - 208;
        const a = (idx / 32) * Math.PI * 2;
        const r = 84 + (idx % 4) * 5;
        arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: -28, b: 0.34 });
      }
    }
    return arr;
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
        arr.push({ x, y: y - 4, z, b: 1.32 });
      } else {
        const idx = i - 185;
        const a = (idx / 55) * Math.PI * 2;
        const r = 82 + (idx % 4) * 7;
        arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: -22, b: 0.4 });
      }
    }
    return arr;
  }

  function genGalaxy() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      const arm = i % 2;
      const frac = Math.floor(i / 2) / (N / 2);
      const r = 8 + Math.pow(frac, 0.85) * 94;
      const a = frac * Math.PI * 3.8 + arm * Math.PI + ((i % 7) - 3) * 0.08;
      const sy = ((i % 9) - 4) * (3.2 * (1 - frac * 0.65));
      arr.push({ x: Math.cos(a) * r, y: sy, z: Math.sin(a) * r, b: 1.2 - frac * 0.35 });
    }
    return arr;
  }

  function genNorthStar() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 168) {
        const ray = i % 4;
        const u = Math.floor(i / 4) / 41;
        const len = u * 98;
        const w = (1 - u) * 14;
        const jit = ((i % 7) - 3) * (w / 3.5);
        const a = (ray * Math.PI) / 2;
        arr.push({ x: Math.cos(a) * len - Math.sin(a) * jit, y: Math.sin(a) * len + Math.cos(a) * jit, z: (1 - u) * 24, b: 1.35 - u * 0.35 });
      } else {
        const idx = i - 168;
        const a = (idx / 72) * Math.PI * 2;
        const r = 42 + (idx % 4) * 9;
        arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: -16, b: 0.52 });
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
        arr.push({ x: Math.cos(u) * r, y: Math.sin(u) * r, z: 32, b: 1.38 });
      } else {
        const u = ((i - 190) / 50) * Math.PI * 2;
        const r = (i % 5) * 2.5;
        arr.push({ x: Math.cos(u) * r, y: Math.sin(u) * r, z: 42, b: 1.5 });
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

  function genQuestion() {
    const arr = [];
    for (let i = 0; i < N; i++) {
      if (i < 130) {
        const u = i / 129;
        const a = Math.PI * 1.15 + u * Math.PI * 1.45;
        const r = 34 + ((i % 3) - 1) * 3;
        arr.push({ x: Math.cos(a) * r, y: -28 + Math.sin(a) * r, z: 26, b: 1.32 });
      } else if (i < 170) {
        const u = (i - 130) / 39;
        arr.push({ x: (1 - u) * 8, y: 6 + u * 26, z: 26, b: 1.32 });
      } else if (i < 205) {
        const a = ((i - 170) / 35) * Math.PI * 2;
        const r = (i % 4) * 3.2;
        arr.push({ x: Math.cos(a) * r, y: 56 + Math.sin(a) * r, z: 28, b: 1.45 });
      } else {
        const a = ((i - 205) / 35) * Math.PI * 2;
        arr.push({ x: Math.cos(a) * 86, y: Math.sin(a) * 86, z: -18, b: 0.36 });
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

  function genCrown() {
    const arr = [];
    const pts = [[-60, 34], [-68, -24], [-28, 8], [0, -48], [28, 8], [68, -24], [60, 34], [-60, 34]];
    const segCount = pts.length - 1;
    for (let i = 0; i < N; i++) {
      if (i < 175) {
        const seg = Math.floor((i / 175) * segCount);
        const u = ((i / 175) * segCount) - seg;
        const p0 = pts[seg];
        const p1 = pts[Math.min(segCount, seg + 1)];
        arr.push({ x: lerp(p0[0], p1[0], u), y: lerp(p0[1], p1[1], u), z: 30, b: 1.38 });
      } else if (i < 205) {
        const j = i - 175;
        const peak = j < 10 ? [-68, -32] : j < 20 ? [0, -58] : [68, -32];
        const a = ((j % 10) / 10) * Math.PI * 2;
        const r = (j % 3) * 3;
        arr.push({ x: peak[0] + Math.cos(a) * r, y: peak[1] + Math.sin(a) * r, z: 40, b: 1.55 });
      } else {
        const u = (i - 205) / 34;
        arr.push({ x: lerp(-56, 56, u), y: 46, z: 26, b: 1.15 });
      }
    }
    return arr;
  }

  function genBolt() {
    const arr = [];
    const poly = [[14, -74], [-42, 4], [-2, 4], [-18, 74], [44, -10], [4, -10], [14, -74]];
    const segs = poly.length - 1;
    for (let i = 0; i < N; i++) {
      if (i < 186) {
        const seg = Math.floor((i / 186) * segs);
        const u = ((i / 186) * segs) - seg;
        const p0 = poly[seg];
        const p1 = poly[Math.min(segs, seg + 1)];
        arr.push({ x: lerp(p0[0], p1[0], u), y: lerp(p0[1], p1[1], u), z: 32, b: 1.44 });
      } else {
        const j = i - 186;
        const u = j / 53;
        const x = lerp(8, -8, u) + ((j % 5) - 2) * 5;
        const y = lerp(-44, 44, u);
        arr.push({ x, y, z: 24, b: 1.15 });
      }
    }
    return arr;
  }

  function genSleepy() {
    const arr = [];
    const drawZ = (cx, cy, sz, out, count) => {
      for (let k = 0; k < count; k++) {
        const u = k / (count - 1);
        let x, y;
        if (u < 0.33) { const t = u / 0.33; x = lerp(cx - sz, cx + sz, t); y = cy - sz; }
        else if (u < 0.67) { const t = (u - 0.33) / 0.34; x = lerp(cx + sz, cx - sz, t); y = lerp(cy - sz, cy + sz, t); }
        else { const t = (u - 0.67) / 0.33; x = lerp(cx - sz, cx + sz, t); y = cy + sz; }
        out.push({ x, y, z: 34, b: 1.38 });
      }
    };
    for (let i = 0; i < 42; i++) {
      const u = i / 41;
      arr.push({ x: lerp(-54, -14, u), y: 10 + Math.sin(u * Math.PI) * 7, z: 34, b: 1.32 });
    }
    for (let i = 0; i < 42; i++) {
      const u = i / 41;
      arr.push({ x: lerp(8, 48, u), y: 10 + Math.sin(u * Math.PI) * 7, z: 34, b: 1.32 });
    }
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      arr.push({ x: -3 + Math.cos(a) * 9, y: 40 + Math.sin(a) * 11, z: 32, b: 1.25 });
    }
    drawZ(50, -48, 16, arr, 48);
    drawZ(22, -22, 10, arr, 36);
    while (arr.length < N) {
      const idx = arr.length - 196;
      const a = (idx / 44) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 84, y: Math.sin(a) * 84, z: -26, b: 0.34 });
    }
    return arr;
  }

  function genAngry() {
    const arr = [];
    for (let i = 0; i < 42; i++) {
      const u = i / 41;
      arr.push({ x: lerp(-58, -10, u), y: lerp(-36, -12, u), z: 38, b: 1.5 });
    }
    for (let i = 0; i < 42; i++) {
      const u = i / 41;
      arr.push({ x: lerp(58, 10, u), y: lerp(-36, -12, u), z: 38, b: 1.5 });
    }
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      arr.push({ x: -34 + Math.cos(a) * 12, y: -4 + Math.sin(a) * 7, z: 36, b: 1.45 });
    }
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      arr.push({ x: 34 + Math.cos(a) * 12, y: -4 + Math.sin(a) * 7, z: 36, b: 1.45 });
    }
    for (let i = 0; i < 48; i++) {
      const u = i / 47;
      const a = Math.PI * 1.15 + u * Math.PI * 0.7;
      arr.push({ x: Math.cos(a) * 34, y: 42 + Math.sin(a) * 20, z: 36, b: 1.42 });
    }
    for (let i = 0; i < 36; i++) {
      const q = i % 4;
      const u = Math.floor(i / 4) / 8;
      const ang = (q * Math.PI) / 2 + Math.PI / 4;
      const r = 6 + u * 12;
      arr.push({ x: 56 + Math.cos(ang) * r, y: -54 + Math.sin(ang) * r, z: 42, b: 1.55 });
    }
    return arr;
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
    const arr = [];
    for (let i = 0; i < 22; i++) {
      const u = i / 21;
      arr.push({ x: lerp(-52, -16, u), y: -38 - Math.sin(u * Math.PI) * 10, z: 36, b: 1.44 });
    }
    for (let i = 0; i < 22; i++) {
      const u = i / 21;
      arr.push({ x: lerp(14, 50, u), y: lerp(-24, -29, u), z: 36, b: 1.44 });
    }
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const r = i < 20 ? 12 : 4;
      const ox = i < 20 ? 0 : -3;
      const oy = i < 20 ? 0 : -4;
      arr.push({ x: -34 + ox + Math.cos(a) * r, y: -12 + oy + Math.sin(a) * r, z: 38, b: 1.48, thinkEye: true });
    }
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const r = i < 20 ? 12 : 4;
      const ox = i < 20 ? 0 : -2;
      const oy = i < 20 ? 0 : -3;
      arr.push({ x: 32 + ox + Math.cos(a) * r, y: -10 + oy + Math.sin(a) * (r * 0.65), z: 38, b: 1.48, thinkEye: true });
    }
    for (let i = 0; i < 32; i++) {
      const u = i / 31;
      arr.push({ x: lerp(-18, 22, u), y: lerp(24, 16, u) + Math.sin(u * Math.PI) * 4, z: 36, b: 1.38 });
    }
    for (let i = 0; i < 30; i++) {
      const u = i / 29;
      arr.push({ x: lerp(-40, 12, u), y: lerp(52, 42, u) + Math.sin(u * Math.PI) * 5, z: 42, b: 1.42, thinkHand: true });
    }
    for (let i = 0; i < 26; i++) {
      const u = i / 25;
      arr.push({ x: lerp(-36, -16, u), y: lerp(54, 70, u), z: 40, b: 1.32, thinkHand: true });
    }
    const bPts = [{ cx: 52, cy: -44, r: 4.5 }, { cx: 64, cy: -58, r: 6.5 }, { cx: 78, cy: -74, r: 9.0 }];
    for (let i = 0; i < 30; i++) {
      const bIdx = Math.floor(i / 10);
      const k = i % 10;
      const a = (k / 10) * Math.PI * 2;
      const bp = bPts[bIdx];
      arr.push({ x: bp.cx + Math.cos(a) * bp.r, y: bp.cy + Math.sin(a) * bp.r, z: 34, b: 1.4, thinkDot: bIdx + 1 });
    }
    while (arr.length < N) {
      const idx = arr.length - 218;
      const a = (idx / 22) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 86, y: Math.sin(a) * 86, z: -26, b: 0.34 });
    }
    return arr;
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

  function genGg() {
    // Crisp glowing "G G" celebration sign
    const arr = [];
    const drawG = (cx, count) => {
      for (let i = 0; i < count; i++) {
        if (i < count * 0.72) {
          const u = i / (count * 0.72 - 1);
          const a = -Math.PI * 0.22 - u * Math.PI * 1.56;
          arr.push({ x: cx + Math.cos(a) * 32, y: Math.sin(a) * 42, z: 34, b: 1.5 });
        } else {
          const u = (i - count * 0.72) / (count * 0.28 - 1);
          arr.push({ x: lerp(cx + 2, cx + 30, u), y: 4, z: 36, b: 1.55 });
        }
      }
    };
    drawG(-42, 102);
    drawG(42, 102);
    while (arr.length < N) {
      const idx = arr.length - 204;
      const a = (idx / 36) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 86, y: Math.sin(a) * 86, z: -22, b: 0.4 });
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
    // Hilarious "XD" eyes + wide joyful open laugh mouth!
    const arr = [];
    for (let i = 0; i < 24; i++) { const u = i / 23; arr.push({ x: lerp(-54, -18, u), y: lerp(-30, -14, u), z: 38, b: 1.52 }); }
    for (let i = 0; i < 24; i++) { const u = i / 23; arr.push({ x: lerp(-18, -54, u), y: lerp(-14, 2, u), z: 38, b: 1.52 }); }
    for (let i = 0; i < 24; i++) { const u = i / 23; arr.push({ x: lerp(54, 18, u), y: lerp(-30, -14, u), z: 38, b: 1.52 }); }
    for (let i = 0; i < 24; i++) { const u = i / 23; arr.push({ x: lerp(18, 54, u), y: lerp(-14, 2, u), z: 38, b: 1.52 }); }
    // Open D-shaped laugh mouth
    for (let i = 0; i < 40; i++) { const u = i / 39; arr.push({ x: lerp(-42, 42, u), y: 16, z: 38, b: 1.48 }); }
    for (let i = 0; i < 68; i++) {
      const u = i / 67;
      const a = u * Math.PI;
      arr.push({ x: Math.cos(a) * 42, y: 16 + Math.sin(a) * 38, z: 38, b: 1.46 });
    }
    while (arr.length < N) {
      const idx = arr.length - 204;
      const a = (idx / 36) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 86, y: Math.sin(a) * 86, z: -24, b: 0.38 });
    }
    return arr;
  }

  function genShock() {
    // Wide-eyed O_O surprised expression + shock lines
    const arr = [];
    for (let i = 0; i < 52; i++) { const a = (i / 52) * Math.PI * 2; arr.push({ x: -34 + Math.cos(a) * 20, y: -16 + Math.sin(a) * 22, z: 38, b: 1.5 }); }
    for (let i = 0; i < 52; i++) { const a = (i / 52) * Math.PI * 2; arr.push({ x: 34 + Math.cos(a) * 20, y: -16 + Math.sin(a) * 22, z: 38, b: 1.5 }); }
    // Tiny dilated pupils
    for (let i = 0; i < 16; i++) {
      const side = i < 8 ? -34 : 34;
      const a = ((i % 8) / 8) * Math.PI * 2;
      arr.push({ x: side + Math.cos(a) * 4, y: -16 + Math.sin(a) * 4, z: 44, b: 1.65 });
    }
    // Round "O" mouth
    for (let i = 0; i < 54; i++) { const a = (i / 54) * Math.PI * 2; arr.push({ x: Math.cos(a) * 16, y: 34 + Math.sin(a) * 22, z: 38, b: 1.48 }); }
    // Exclamation burst rays around head
    while (arr.length < N) {
      const idx = arr.length - 174;
      const ray = idx % 8;
      const u = Math.floor(idx / 8) / 8;
      const a = (ray * Math.PI) / 4;
      arr.push({ x: Math.cos(a) * (68 + u * 24), y: Math.sin(a) * (68 + u * 24), z: 12, b: 1.2 - u * 0.4 });
    }
    return arr;
  }

  function genBlush() {
    // Shy rosy-cheeked cute smile with glowing cheek stripes
    const arr = [];
    for (let i = 0; i < 44; i++) {
      const u = i / 43;
      const a = Math.PI * 1.1 + u * Math.PI * 0.8;
      arr.push({ x: -32 + Math.cos(a) * 19, y: -8 + Math.sin(a) * 16, z: 36, b: 1.46 });
    }
    for (let i = 0; i < 44; i++) {
      const u = i / 43;
      const a = Math.PI * 1.1 + u * Math.PI * 0.8;
      arr.push({ x: 32 + Math.cos(a) * 19, y: -8 + Math.sin(a) * 16, z: 36, b: 1.46 });
    }
    // Small shy 'w' mouth
    for (let i = 0; i < 42; i++) {
      const u = i / 41;
      const x = lerp(-20, 20, u);
      const y = 26 + Math.abs(Math.sin(u * Math.PI * 2)) * 9;
      arr.push({ x, y, z: 36, b: 1.42 });
    }
    // Rosy diagonal blush hashes on left & right cheeks
    for (let i = 0; i < 72; i++) {
      const side = i < 36 ? -48 : 48;
      const sIdx = Math.floor((i % 36) / 12);
      const u = (i % 12) / 11;
      const bx = side + (sIdx - 1) * 10;
      arr.push({ x: bx - 4 + u * 8, y: 12 + u * 12, z: 40, b: 1.52, blushCheek: true });
    }
    while (arr.length < N) {
      const idx = arr.length - 202;
      const a = (idx / 38) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 84, y: Math.sin(a) * 84, z: -24, b: 0.36 });
    }
    return arr;
  }

  function genNerd() {
    // Round intellectual glasses + bright specular lens glint!
    const arr = [];
    for (let i = 0; i < 66; i++) { const a = (i / 66) * Math.PI * 2; arr.push({ x: -38 + Math.cos(a) * 26, y: -10 + Math.sin(a) * 26, z: 36, b: 1.48 }); }
    for (let i = 0; i < 66; i++) { const a = (i / 66) * Math.PI * 2; arr.push({ x: 38 + Math.cos(a) * 26, y: -10 + Math.sin(a) * 26, z: 36, b: 1.48 }); }
    // Nose bridge
    for (let i = 0; i < 16; i++) { const u = i / 15; arr.push({ x: lerp(-12, 12, u), y: -14 - Math.sin(u * Math.PI) * 5, z: 38, b: 1.5 }); }
    // Specular lens flash lines
    for (let i = 0; i < 32; i++) {
      const side = i < 16 ? -44 : 32;
      const u = (i % 16) / 15;
      arr.push({ x: side + u * 16, y: -24 + u * 16, z: 44, b: 1.65 });
    }
    // Confident slight smirk
    for (let i = 0; i < 34; i++) {
      const u = i / 33;
      arr.push({ x: lerp(-20, 22, u), y: 36 + Math.sin(u * Math.PI) * 8, z: 34, b: 1.38 });
    }
    while (arr.length < N) {
      const idx = arr.length - 214;
      const a = (idx / 26) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 88, y: Math.sin(a) * 88, z: -24, b: 0.34 });
    }
    return arr;
  }

  function genFire() {
    // Blazing rising star flame (deadline / hot streak!)
    const arr = [];
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const y = lerp(64, -76, u);
      const env = Math.sin(Math.pow(u, 0.72) * Math.PI);
      const w = env * (i % 3 === 0 ? 52 : 34);
      const a = i * goldenAngle;
      const x = Math.cos(a) * w;
      const z = Math.sin(a) * w * 0.65;
      arr.push({ x, y, z, b: 1.55 - u * 0.45, fireU: u, fireSeed: i });
    }
    return arr;
  }

  function genRocket() {
    // Turbo rocket ship with animated starlight exhaust!
    const arr = [];
    // Fuselage body & nosecone
    for (let i = 0; i < 96; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const u = Math.floor(i / 2) / 47;
      const w = Math.sin(Math.pow(u, 0.62) * Math.PI) * 26;
      arr.push({ x: side * w, y: lerp(-72, 30, u), z: 30, b: 1.48 });
    }
    // Cockpit porthole
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 10, y: -22 + Math.sin(a) * 10, z: 42, b: 1.62 });
    }
    // Twin side fins
    for (let i = 0; i < 44; i++) {
      const side = i < 22 ? -1 : 1;
      const u = (i % 22) / 21;
      arr.push({ x: side * lerp(22, 48, u), y: lerp(4, 38, u), z: 26, b: 1.42 });
    }
    // Animated exhaust jet particles
    while (arr.length < N) {
      const idx = arr.length - 164;
      const u = idx / 75;
      const spread = u * 18;
      arr.push({
        x: Math.sin(idx * 2.4) * spread,
        y: 34 + u * 54,
        z: 24,
        b: 1.6 - u * 0.9,
        jetU: u,
        jetSeed: idx,
      });
    }
    return arr;
  }

  function genShield() {
    // Protective Focus Shield + inner check mark
    const arr = [];
    const poly = [[0, -68], [56, -46], [52, 8], [26, 48], [0, 72], [-26, 48], [-52, 8], [-56, -46], [0, -68]];
    const segs = poly.length - 1;
    for (let i = 0; i < 168; i++) {
      const seg = Math.floor((i / 168) * segs);
      const u = (i / 168) * segs - seg;
      const p0 = poly[seg];
      const p1 = poly[Math.min(segs, seg + 1)];
      arr.push({ x: lerp(p0[0], p1[0], u), y: lerp(p0[1], p1[1], u), z: 32, b: 1.46 });
    }
    // Inner checkmark
    for (let i = 0; i < 28; i++) { const u = i / 27; arr.push({ x: lerp(-24, -4, u), y: lerp(2, 22, u), z: 40, b: 1.6 }); }
    for (let i = 0; i < 44; i++) { const u = i / 43; arr.push({ x: lerp(-4, 28, u), y: lerp(22, -20, u), z: 40, b: 1.6 }); }
    return arr;
  }

  function genButterfly() {
    // Graceful 3D Flapping Butterfly Wings (chill / weekend mode!)
    const arr = [];
    for (let i = 0; i < 208; i++) {
      const th = (i / 208) * Math.PI * 2;
      const r = (Math.exp(Math.cos(th)) - 2 * Math.cos(4 * th) - Math.pow(Math.sin(th / 12), 5)) * 21;
      const x = Math.sin(th) * r;
      const y = -Math.cos(th) * r;
      arr.push({ x, y, z: 24, b: 1.38, wingSide: x >= 0 ? 1 : -1 });
    }
    // Body spine
    while (arr.length < N) {
      const idx = arr.length - 208;
      const u = idx / 31;
      arr.push({ x: 0, y: lerp(-38, 38, u), z: 34, b: 1.55 });
    }
    return arr;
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

  const FORMATIONS = {
    sphere: genSphere(),
    jarvis_core: genJarvisCore(),
    quantum_core: genQuantumCore(),
    fireflies: genFireflies(),
    blackhole: genBlackhole(),
    halo: genHalo(),
    thinking: genThinking(),
    overthink: genOverthink(),
    painting: genPainting(),
    calculating: genCalculating(),
    scanning: genScanning(),
    smile: genSmile(),
    wink: genWink(),
    love: genLove(),
    angry: genAngry(),
    hand: genHand(),
    proud: genProud(),
    idea: genIdea(),
    crown: genCrown(),
    bolt: genBolt(),
    dizzy: genDizzy(),
    sleepy: genSleepy(),
    galaxy: genGalaxy(),
    northstar: genNorthStar(),
    coffee: genCoffee(),
    moon: genMoon(),
    eye: genEye(),
    compass: genCompass(),
    question: genQuestion(),
    music: genMusic(),
    spark: genSpark(),
    alert: genAlert(),
    lol: genLol(),
    gaming: genGaming(),
    trophy: genTrophy(),
    gg: genGg(),
    cry: genCry(),
    laugh: genLaugh(),
    shock: genShock(),
    blush: genBlush(),
    nerd: genNerd(),
    fire: genFire(),
    rocket: genRocket(),
    shield: genShield(),
    butterfly: genButterfly(),
    sun: genSun(),
  };

  function resolveActiveTargets(shapeKey) {
    if (shapeKey === 'sphere') {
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

  function hexToRgbTuple(hex) {
    const m = String(hex || '').trim().match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
    if (!m) return '125, 211, 252';
    return `${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}`;
  }

  function getPalette(shape) {
    if (shape === 'angry' || shape === 'overthink') return { halo: '248, 82, 82', core: '255, 240, 240', line: '239, 68, 68' };
    if (shape === 'blackhole') return { halo: '56, 189, 248', core: '240, 253, 255', line: '167, 139, 250' };
    if (shape === 'painting') return { halo: '232, 121, 249', core: '255, 245, 255', line: '192, 132, 252' };
    if (shape === 'calculating') return { halo: '56, 189, 248', core: '240, 249, 255', line: '14, 165, 233' };
    if (shape === 'scanning') return { halo: '52, 211, 153', core: '236, 253, 245', line: '16, 185, 129' };
    if (shape === 'alert') return { halo: '251, 191, 36', core: '254, 243, 199', line: '245, 158, 11' };
    if (shape === 'moon' || shape === 'sleepy') return { halo: '253, 224, 150', core: '255, 251, 235', line: '251, 191, 36' };
    if (shape === 'idea' || shape === 'crown' || shape === 'trophy' || shape === 'sun') return { halo: '252, 211, 77', core: '255, 252, 230', line: '245, 158, 11' };
    if (shape === 'lol') return { halo: '251, 191, 36', core: '255, 251, 235', line: '56, 189, 248' };
    if (shape === 'gaming' || shape === 'gg') return { halo: '167, 139, 250', core: '245, 243, 255', line: '56, 189, 248' };
    if (shape === 'fire' || shape === 'rocket') return { halo: '251, 146, 60', core: '255, 247, 237', line: '249, 115, 22' };
    if (shape === 'cry') return { halo: '96, 165, 250', core: '239, 246, 255', line: '59, 130, 246' };
    if (shape === 'shield' || shape === 'butterfly') return { halo: '52, 211, 153', core: '236, 253, 245', line: '16, 185, 129' };
    if (shape === 'love' || shape === 'blush') return { halo: '251, 165, 195', core: '255, 245, 248', line: '244, 114, 182' };
    if (paletteKey === 'gold') return { halo: '251, 207, 120', core: '255, 252, 238', line: '245, 185, 80' };
    if (paletteKey === 'violet') return { halo: '196, 181, 253', core: '250, 248, 255', line: '167, 139, 250' };
    if (paletteKey === 'rose') return { halo: '251, 113, 133', core: '255, 241, 245', line: '244, 63, 94' };
    if (paletteKey === 'emerald') return { halo: '52, 211, 153', core: '236, 253, 245', line: '16, 185, 129' };
    if (paletteKey === 'crimson') return { halo: '248, 113, 113', core: '255, 242, 242', line: '239, 68, 68' };
    if (paletteKey === 'custom') return { halo: customRgb, core: '255, 255, 255', line: customRgb };
    return { halo: '186, 224, 255', core: '255, 255, 255', line: '175, 214, 248' };
  }

  function drawStar(x, y, r, flare, alpha, coreRgb, haloRgb) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(5, 10, 22, ${(alpha * 0.24).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'lighter';
    const hr = r * 4.0;
    const g = ctx.createRadialGradient(x, y, 0, x, y, hr);
    g.addColorStop(0, `rgba(${coreRgb}, ${Math.min(1, alpha).toFixed(3)})`);
    g.addColorStop(0.32, `rgba(${haloRgb}, ${(alpha * 0.54).toFixed(3)})`);
    g.addColorStop(1, `rgba(${haloRgb}, 0)`);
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

  // --- 60fps / Smart Eco 20fps Physics & Render Loop ---
  const startTs = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);

    // Smart Eco Idle Throttling (drops to ~20 FPS after 90s completely idle, instant 60 FPS on wake!)
    const isEcoEligible =
      currentShape === 'sphere' &&
      !dragging &&
      !pointer.active &&
      !mediaMode &&
      !timerState.active &&
      audioTarget < 0.02 &&
      now - lastWakeTs > 90000;
    if (isEcoEligible && now - lastRenderTs < 48) return;
    lastRenderTs = now;

    const t = (now - startTs) * 0.001;
    ctx.clearRect(0, 0, W, H);

    gaze.x += (gazeTarget.x - gaze.x) * 0.12;
    gaze.y += (gazeTarget.y - gaze.y) * 0.12;
    audioSmooth += (audioTarget - audioSmooth) * 0.25;
    scatterBurst *= 0.89;
    shakeEnergy *= 0.94;

    const pal = getPalette(currentShape);
    const targets = resolveActiveTargets(currentShape);
    const isHalo = currentShape === 'halo';
    const isCalc = currentShape === 'calculating';
    const is3dBody = ['sphere', 'galaxy', 'halo', 'calculating', 'blackhole'].includes(currentShape);
    const isFrontIcon = !is3dBody;

    const rotY = isHalo
      ? Math.sin(t * 0.35) * 0.08
      : isCalc
      ? t * 1.15
      : currentShape === 'blackhole'
      ? 0
      : isFrontIcon
      ? Math.sin(t * 0.85) * 0.14 + gaze.x * 0.011
      : currentShape === 'sphere' && (avatarForm === 'jarvis' || avatarForm === 'fireflies')
      ? Math.sin(t * 0.4) * 0.22 + gaze.x * 0.022
      : t * (currentShape === 'galaxy' ? 1.05 : 0.42) + gaze.x * 0.025;

    const rotX = isHalo
      ? Math.cos(t * 0.28) * 0.06
      : isCalc
      ? 0.48 + Math.sin(t * 0.9) * 0.32
      : currentShape === 'blackhole'
      ? 0.22
      : isFrontIcon
      ? Math.sin(t * 0.6) * 0.07 + gaze.y * 0.009
      : (currentShape === 'galaxy' ? 0.68 : 0.25) + Math.sin(t * 0.3) * 0.14 + gaze.y * 0.02;

    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    const voiceBoost = 1 + audioSmooth * 0.34;
    const breathe = isHalo
      ? 1 + Math.sin(t * 1.4) * 0.018
      : orbScale * (1 + Math.sin(t * 1.8) * 0.03) * voiceBoost;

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

    const drawList = [];
    for (let i = 0; i < N; i++) {
      const p = particles[i];
      const tgt = targets[i];

      let baseX = tgt.x;
      let baseY = tgt.y;
      let baseZ = tgt.z;

      // Avatar Form Live Dynamics when idle ('sphere')
      if (currentShape === 'sphere') {
        if (avatarForm === 'jarvis' && typeof tgt.jarvisRing === 'number') {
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
        if (tgt.thinkDot) baseY += Math.sin(t * 4.2 - tgt.thinkDot * 1.1) * 6;
        else if (tgt.thinkEye) baseX += Math.sin(t * 1.8) * 3.5;
        else if (tgt.thinkHand) baseY += Math.sin(t * 2.6) * 2.5;
      }

      if (currentShape === 'overthink') {
        if (typeof tgt.steamU === 'number') {
          const rise = (tgt.steamU + t * 0.95) % 1;
          const lanes = [-32, 0, 32];
          baseX = lanes[tgt.steamLane] + Math.sin(rise * Math.PI * 3 + t * 6 + tgt.steamLane) * 9;
          baseY = -44 - rise * 48;
        } else if (typeof tgt.stressMouth === 'number') {
          baseY += Math.sin(t * 28 + tgt.stressMouth * 12) * 2.2;
        }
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
        const fall = (tgt.tearU + t * 0.72) % 1;
        baseY = -4 + fall * 74;
        baseX = tgt.tearSide + Math.sin(fall * Math.PI * 3 + t * 4) * 3.5;
      }

      if (currentShape === 'fire' && typeof tgt.fireU === 'number') {
        const rise = (tgt.fireU + t * 0.9) % 1;
        const env = Math.sin(Math.pow(rise, 0.72) * Math.PI);
        baseY = lerp(64, -76, rise);
        baseX += Math.sin(t * 7 + tgt.fireSeed) * (4 + rise * 9) * env;
      }

      if (currentShape === 'rocket' && typeof tgt.jetU === 'number') {
        const blast = (tgt.jetU + t * 2.2) % 1;
        baseY = 34 + blast * 56;
        baseX = Math.sin(tgt.jetSeed * 2.4 + t * 10) * blast * 20;
      }

      if (currentShape === 'butterfly' && tgt.wingSide) {
        const flap = Math.sin(t * 5.2) * 0.58;
        const absX = Math.abs(baseX);
        baseX = tgt.wingSide * absX * Math.cos(flap);
        baseZ += absX * Math.sin(flap) * 0.75;
      }

      if (currentShape === 'laugh') {
        baseY += Math.sin(t * 14) * 3.2;
      }

      if (currentShape === 'sun' && typeof tgt.sunRay === 'number') {
        const pulse = 1 + Math.sin(t * 3.5 + tgt.sunRay * 0.8) * 0.08;
        baseX *= pulse;
        baseY *= pulse;
      }

      const audioWave = audioSmooth > 0.02
        ? 1 + Math.sin(t * 14 + (i % 7) * 1.1) * audioSmooth * 0.42
        : 1;
      const musicWave = currentShape === 'music'
        ? (Math.sin(t * 7 + (i % 5) * 1.2) * (0.28 + audioSmooth * 0.5) + 1)
        : audioWave;
      const angryShakeX = currentShape === 'angry' || currentShape === 'overthink' ? Math.sin(t * 42 + i) * 2.0 : 0;
      const angryShakeY = currentShape === 'angry' || currentShape === 'overthink' ? Math.cos(t * 37 + i) * 1.5 : 0;
      const rx1 = (baseX + angryShakeX) * cosY - baseZ * sinY;
      const rz1 = (baseX + angryShakeX) * sinY + baseZ * cosY;
      const ry2 = (baseY + angryShakeY) * musicWave * cosX - rz1 * sinX;
      const rz2 = (baseY + angryShakeY) * musicWave * sinX + rz1 * cosX;

      const tx = rx1 * breathe - flyVel.x * (i > 170 ? 1.2 : 0.3);
      const ty = ry2 * breathe - flyVel.y * (i > 170 ? 1.2 : 0.3);
      const tz = rz2 * breathe;

      p.vx += (tx - p.x) * 0.082;
      p.vy += (ty - p.y) * 0.082;
      p.vz += (tz - p.z) * 0.082;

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

      p.vx *= 0.80;
      p.vy *= 0.80;
      p.vz *= 0.80;
      p.x += p.vx;
      p.y += p.vy;
      p.z += p.vz;

      const depth = clamp((p.z + 115) / 230, 0, 1);
      const twinkle = 0.62 + 0.38 * Math.sin(t * p.twinkle + p.phase);
      const alpha = clamp((0.22 + depth * 0.78) * twinkle * (tgt.b || 1) + touchExcite * 0.48 + audioSmooth * 0.25, 0.1, 1);

      drawList.push({
        sx: CX + p.x,
        sy: CY + p.y,
        z: p.z,
        size: p.size * (0.62 + depth * 0.55) * (1 + touchExcite * 0.36 + audioSmooth * 0.25),
        flare: p.flare * (0.6 + depth * 0.55) * (1 + touchExcite * 0.95 + audioSmooth * 0.4),
        alpha,
        warm: p.warm,
        paintHue: tgt.paintHue,
        lolRing: tgt.lolRing,
        blushCheek: tgt.blushCheek,
        gameBtn: tgt.gameBtn,
        idx: i,
      });
    }

    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 0.55;
    const hubs = drawList.filter((d) => d.idx % 13 === 0);
    const maxAlpha = ['wink', 'smile', 'angry', 'overthink', 'thinking', 'hand', 'proud', 'dizzy', 'sleepy', 'cry', 'laugh', 'shock', 'blush', 'nerd'].includes(currentShape)
      ? 0.09
      : currentShape === 'sphere' && avatarForm === 'fireflies'
      ? 0.05
      : 0.21;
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

    const paintHues = ['244, 114, 182', '125, 211, 252', '252, 211, 77', '192, 132, 252'];
    const gameBtnHues = ['251, 191, 36', '248, 113, 113', '52, 211, 153', '96, 165, 250'];
    drawList.sort((a, b) => a.z - b.z);
    for (const d of drawList) {
      const starHalo =
        currentShape === 'painting' && typeof d.paintHue === 'number'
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
      drawStar(d.sx, d.sy, d.size, d.flare, d.alpha, pal.core, starHalo);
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

  // =========================================================================
  // POINTER, MAGNETIC RIPPLE & THROW-INERTIA PHYSICS
  // =========================================================================
  stage.addEventListener('mousemove', (e) => {
    wakeEco();
    const r = stage.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * W;
    pointer.y = ((e.clientY - r.top) / r.height) * H;
    pointer.active = !mediaMode;
  });
  stage.addEventListener('mouseleave', () => {
    pointer.active = false;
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
    window.pateeez.orbDrag({ dragging: true });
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
        if (window.pateeez.orbShaken) window.pateeez.orbShaken();
      }
    }
    lastDragPt = { sx: e.screenX, sy: e.screenY, vx, vy, ts: nowTs };
    window.pateeez.orbDrag({ dragging: true, screenX: e.screenX, screenY: e.screenY });
  });

  window.addEventListener('mouseup', () => {
    if (!dragging) return;
    dragging = false;
    const age = performance.now() - lastDragPt.ts;
    const flickVx = age < 90 && Number.isFinite(throwVel.vx) ? clamp(throwVel.vx, -38, 38) : 0;
    const flickVy = age < 90 && Number.isFinite(throwVel.vy) ? clamp(throwVel.vy, -38, 38) : 0;
    window.pateeez.orbDrag({ dragging: false, vx: flickVx, vy: flickVy });
    if (!dragStart.moved && !mediaMode) {
      playSfx('summon');
      window.pateeez.orbClick();
    }
  });

  // =========================================================================
  // IPC LISTENERS
  // =========================================================================
  window.pateeez.onOrbCursor((pt) => {
    if (Math.hypot(pt.dx, pt.dy) < 220 || Math.hypot(pt.vx || 0, pt.vy || 0) > 0.4) wakeEco();
    gazeTarget.x = clamp(pt.dx / 240, -1, 1) * 10;
    gazeTarget.y = clamp(pt.dy / 240, -1, 1) * 8;
    flyVel.x = mediaMode ? 0 : (pt.vx || 0);
    flyVel.y = mediaMode ? 0 : (pt.vy || 0);
  });

  window.pateeez.onOrbState((data) => {
    wakeEco();
    if (mediaMode) return;
    const alias = { idle: 'sphere', happy: 'smile', acting: 'northstar', watching: 'music', sleep: 'moon', stopped: 'alert' };
    const next = FORMATIONS[data.shape] ? data.shape : alias[data.shape] || 'sphere';
    if (next === 'overthink' && currentShape !== 'overthink') playSfx('overthink');
    currentShape = next;
    if (data.burst) scatterBurst = 0.95;
    clearTimeout(revertTimer);
    if (data.durationMs && data.durationMs > 0 && next !== 'moon') {
      revertTimer = setTimeout(() => {
        if (!mediaMode) currentShape = 'sphere';
      }, data.durationMs);
    }
  });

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

  window.pateeez.onOrbConfig((cfg) => {
    if (!cfg) return;
    wakeEco();
    if (cfg.lang) {
      currentLang = cfg.lang;
      syncOrbLangUI();
    }
    if (cfg.palette) paletteKey = cfg.palette;
    if (cfg.customColor) customRgb = hexToRgbTuple(cfg.customColor);
    syncOrbAccentVars(paletteKey, cfg.customColor);
    if (cfg.avatarForm) avatarForm = cfg.avatarForm;
    if (typeof cfg.sfxEnabled === 'boolean') sfxEnabled = cfg.sfxEnabled;
    if (typeof cfg.orbScale === 'number') orbScale = clamp(cfg.orbScale, 0.72, 1.25);
    if (typeof cfg.scatterStrength === 'number') scatterStrength = clamp(cfg.scatterStrength, 0.4, 1.8);
  });
})();
