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

  function genYasuoR() {
    // Yasuo R — Trăn Trối (Last Breath: 3 blazing criss-crossing anime katana slash arcs + airborne ring!)
    const arr = [];
    const slashes = [
      { x0: -78, y0: -56, x1: 78, y1: 52, bend: -22, id: 1 },
      { x0: 76, y0: -60, x1: -74, y1: 56, bend: 24, id: 2 },
      { x0: -82, y0: 12, x1: 82, y1: -18, bend: -28, id: 3 },
    ];
    for (let s = 0; s < 3; s++) {
      const sl = slashes[s];
      for (let k = 0; k < 56; k++) {
        const u = k / 55;
        const arch = Math.sin(u * Math.PI) * sl.bend;
        const thick = ((k % 3) - 1) * (1 - Math.abs(u - 0.5) * 1.6) * 4.5;
        arr.push({
          x: lerp(sl.x0, sl.x1, u) + thick,
          y: lerp(sl.y0, sl.y1, u) + arch,
          z: 36 + Math.sin(u * Math.PI) * 18,
          b: 1.65 - Math.abs(u - 0.5) * 0.5,
          katanaSlashId: sl.id,
          katanaU: u,
          hueOverride: sl.id === 3 ? '251, 191, 36' : '125, 211, 252',
        });
      }
    }
    // Suspended airborne tornado ring at center
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const r = i < 42 ? 32 : 66;
      arr.push({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r * 0.45 + (i < 42 ? 26 : 0),
        z: Math.sin(a) * r * 0.65,
        b: i < 42 ? 1.48 : 0.72,
        lolRing: i < 42 ? 2.4 : -1.2,
        hueOverride: i < 42 ? '240, 253, 255' : '56, 189, 248',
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

  function genAhriE() {
    // Ahri E — Hôn Gió (Glowing Rose-Pink Charm Heart + Swaying Mystic Fox Tails!)
    const arr = [];
    // Luminous Charm Heart at center
    for (let i = 0; i < 108; i++) {
      const u = (i / 107) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(u), 3) * 2.5;
      const y = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * 2.4;
      arr.push({ x, y: y - 4, z: 42, b: 1.62, ahriHeart: true, hueOverride: '244, 114, 182' });
    }
    // 6 sweeping mystic spirit fox-tails fanning left & right!
    for (let tIdx = 0; tIdx < 6; tIdx++) {
      const side = tIdx < 3 ? -1 : 1;
      const slot = tIdx % 3;
      const angOff = (slot - 1) * 0.42;
      for (let k = 0; k < 22; k++) {
        const u = k / 21;
        const r = 30 + u * 62;
        const a = (side > 0 ? 0 : Math.PI) + angOff + Math.sin(u * Math.PI) * 0.28 * side;
        arr.push({
          x: Math.cos(a) * r,
          y: 12 + Math.sin(a) * r * 0.85 - u * 16,
          z: 18 - u * 12,
          b: 1.38 - u * 0.4,
          ahriTailSide: side,
          ahriTailU: u,
          ahriTailSlot: slot,
          hueOverride: slot === 1 ? '251, 207, 232' : '192, 132, 252',
        });
      }
    }
    return padToN(arr);
  }

  function genTeemoR() {
    // Teemo R — Nấm Độc (Glowing Noxious Mushroom + Rising Toxic Emerald Spores!)
    const arr = [];
    // Dome mushroom cap
    for (let i = 0; i < 82; i++) {
      const u = i / 81;
      const a = Math.PI + u * Math.PI;
      arr.push({ x: Math.cos(a) * 58, y: 4 + Math.sin(a) * 50, z: 34, b: 1.52, hueOverride: '167, 139, 250' });
    }
    // Cap bottom rim
    for (let i = 0; i < 36; i++) {
      const u = i / 35;
      arr.push({ x: lerp(-58, 58, u), y: 4 + Math.sin(u * Math.PI) * 8, z: 34, b: 1.45, hueOverride: '167, 139, 250' });
    }
    // 3 glowing toxic spots on the mushroom cap
    const spots = [[-26, -18, 8], [2, -32, 10], [28, -16, 8]];
    for (let s = 0; s < 3; s++) {
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        arr.push({ x: spots[s][0] + Math.cos(a) * spots[s][2], y: spots[s][1] + Math.sin(a) * spots[s][2], z: 42, b: 1.65, hueOverride: '74, 222, 128' });
      }
    }
    // Plump stem
    for (let i = 0; i < 44; i++) {
      const side = i < 16 ? -1 : i < 32 ? 1 : 0;
      const u = (i % 16) / 15;
      if (side !== 0) {
        arr.push({ x: side * lerp(18, 26, u), y: lerp(12, 58, u), z: 30, b: 1.4, hueOverride: '254, 240, 195' });
      } else {
        arr.push({ x: lerp(-24, 24, (i - 32) / 11), y: 58, z: 30, b: 1.38, hueOverride: '254, 240, 195' });
      }
    }
    // Rising toxic emerald spore bubbles!
    for (let i = 0; i < 48; i++) {
      const lane = i % 4;
      const u = Math.floor(i / 4) / 11;
      arr.push({
        x: (lane - 1.5) * 32,
        y: -48 - u * 40,
        z: 26,
        b: 1.5 - u * 0.65,
        sporeU: u,
        sporeLane: lane,
        hueOverride: '52, 211, 153',
      });
    }
    return padToN(arr);
  }

  function genJinxR() {
    // Jinx R — Tên Lửa Cá Mập Siêu Khủng Khiếp (Grinning Shark Rocket + Neon Exhaust!)
    const arr = [];
    // Warhead body (tilted 35deg up-right)
    const cosA = Math.cos(-0.62), sinA = Math.sin(-0.62);
    const rot = (x, y, z, b, extra = {}) => ({
      x: x * cosA - y * sinA,
      y: x * sinA + y * cosA,
      z, b, ...extra,
    });
    for (let i = 0; i < 86; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const u = Math.floor(i / 2) / 42;
      const rx = lerp(-34, 64, u);
      const ry = side * Math.sin(Math.pow(1 - u, 0.55) * Math.PI) * 28;
      arr.push(rot(rx, ry, 34, 1.48, { hueOverride: '56, 189, 248' }));
    }
    // Grinning shark mouth zigzag teeth!
    for (let i = 0; i < 36; i++) {
      const u = i / 35;
      const rx = lerp(10, 48, u);
      const ry = 4 + Math.sin(u * Math.PI * 5) * 9;
      arr.push(rot(rx, ry, 44, 1.62, { hueOverride: '255, 255, 255' }));
    }
    // Glowing Neon-Pink crazy eye
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      arr.push(rot(26 + Math.cos(a) * 7, -10 + Math.sin(a) * 7, 46, 1.68, { hueOverride: '244, 114, 182' }));
    }
    // Twin tail fins
    for (let i = 0; i < 32; i++) {
      const side = i < 16 ? -1 : 1;
      const u = (i % 16) / 15;
      arr.push(rot(lerp(-18, -46, u), side * lerp(18, 42, u), 30, 1.45, { hueOverride: '244, 114, 182' }));
    }
    // Blazing neon pink & cyan exhaust jet!
    for (let i = 0; i < 68; i++) {
      const u = i / 67;
      arr.push({
        x: -36, y: 24, z: 26,
        b: 1.62 - u * 0.85,
        jinxJetU: u,
        jinxJetSeed: i,
        hueOverride: i % 2 === 0 ? '244, 114, 182' : '56, 189, 248',
      });
    }
    return padToN(arr);
  }

  function genDariusR() {
    // Darius R — Máy Chém Noxus (Double-Bladed Crimson Battle Axe + 5 Blood Hemorrhage Stacks!)
    const arr = [];
    // Heavy central axe shaft
    for (let i = 0; i < 48; i++) {
      const u = i / 47;
      arr.push({ x: ((i % 2) - 0.5) * 6, y: lerp(-46, 74, u), z: 32, b: 1.42, dariusAxe: true, hueOverride: '203, 213, 225' });
    }
    // Left & Right sweeping crimson crescent battle-axe blades
    for (let side of [-1, 1]) {
      for (let k = 0; k < 66; k++) {
        const u = k / 65;
        const a = -Math.PI * 0.44 + u * Math.PI * 0.88;
        const outer = k % 3 !== 0;
        const rx = side * (outer ? 18 + Math.cos(a) * 54 : 10 + Math.cos(a) * 32);
        const ry = -6 + Math.sin(a) * (outer ? 48 : 30);
        arr.push({ x: rx, y: ry, z: 36, b: outer ? 1.62 : 1.32, dariusAxe: true, hueOverride: outer ? '239, 68, 68' : '248, 113, 113' });
      }
    }
    // 5 Glowing Crimson Hemorrhage Blood Stacks floating above the axe!
    for (let d = 0; d < 5; d++) {
      const cx = (d - 2) * 26;
      const cy = -68 + Math.abs(d - 2) * 7;
      for (let k = 0; k < 12; k++) {
        const u = (k / 12) * Math.PI * 2;
        arr.push({
          x: cx + Math.cos(u) * 5.5,
          y: cy + Math.sin(u) * 7.5,
          z: 42,
          b: 1.65,
          bloodIdx: d + 1,
          hueOverride: '239, 68, 68',
        });
      }
    }
    return padToN(arr);
  }

  function genThreshQ() {
    // Thresh Q — Án Tử & Lồng Đèn (Spectral Soul-Green Scythe Hook + Rattling Chain!)
    const arr = [];
    // Curved spectral scythe hook on right/top
    for (let i = 0; i < 96; i++) {
      const u = i / 95;
      const a = -Math.PI * 0.85 + u * Math.PI * 1.42;
      const r = 42 + (i % 2) * 7;
      arr.push({ x: 18 + Math.cos(a) * r, y: -12 + Math.sin(a) * r, z: 36, b: 1.6, threshHook: true, hueOverride: '52, 211, 153' });
    }
    // Razor barb tip
    for (let i = 0; i < 20; i++) {
      const u = i / 19;
      arr.push({ x: lerp(24, 54, u), y: lerp(30, 8, u), z: 40, b: 1.65, threshHook: true, hueOverride: '167, 243, 208' });
    }
    // Wavy spectral chain trailing left-bottom
    for (let i = 0; i < 82; i++) {
      const u = i / 81;
      const link = Math.sin(u * Math.PI * 8) * 6;
      arr.push({
        x: lerp(-12, -82, u),
        y: lerp(18, 62, u) + link,
        z: 28,
        b: 1.44 - u * 0.35,
        chainU: u,
        hueOverride: '16, 185, 129',
      });
    }
    // Floating ghostly soul orbs around the hook
    for (let i = 0; i < 42; i++) {
      const s = i % 3;
      const k = Math.floor(i / 3) / 14;
      const a = k * Math.PI * 2;
      const cx = s === 0 ? -42 : s === 1 ? 54 : -18;
      const cy = s === 0 ? -42 : s === 1 ? -50 : 54;
      arr.push({ x: cx + Math.cos(a) * 8, y: cy + Math.sin(a) * 8, z: 22, b: 1.48, soulIdx: s + 1, hueOverride: '110, 231, 183' });
    }
    return padToN(arr);
  }

  function genEzrealR() {
    // Ezreal R — Cung Ánh Sáng (Radiant Golden Crescent Energy Wave!)
    const arr = [];
    // Thick sweeping golden crescent banana arc
    for (let i = 0; i < 164; i++) {
      const layer = i % 3;
      const u = Math.floor(i / 3) / 54;
      const a = -Math.PI * 0.48 + u * Math.PI * 0.96;
      const r = 64 - layer * 10;
      const xShift = -16 + layer * 10;
      arr.push({
        x: xShift + Math.cos(a) * r,
        y: Math.sin(a) * (r * 1.15),
        z: 36 - layer * 5,
        b: 1.65 - layer * 0.2,
        ezWave: true,
        hueOverride: layer === 0 ? '254, 240, 138' : '251, 191, 36',
      });
    }
    // Sparkling arcane speed trails behind the wave
    for (let i = 0; i < 76; i++) {
      const lane = i % 5;
      const u = Math.floor(i / 5) / 15;
      arr.push({
        x: lerp(26, -78, u),
        y: (lane - 2) * 26,
        z: 24,
        b: 1.45 - u * 0.85,
        ezTrailU: u,
        ezTrailLane: lane,
        hueOverride: lane % 2 === 0 ? '125, 211, 252' : '253, 224, 71',
      });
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

  function genLolBaron() {
    // Baron Nashor — 3-Headed Void Purple Monster Silhouette + 6 Glowing Magenta Eyes!
    const arr = [];
    // Central towering Baron body & crest
    for (let i = 0; i < 96; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const u = Math.floor(i / 2) / 47;
      const w = 14 + Math.sin(u * Math.PI) * 26 + (u < 0.25 ? 10 : 0);
      arr.push({ x: side * w, y: lerp(-68, 62, u), z: 34, b: 1.48, baronPart: 0, hueOverride: '168, 85, 247' });
    }
    // Left & Right flanking mini-heads
    for (let side of [-1, 1]) {
      for (let k = 0; k < 44; k++) {
        const u = k / 43;
        const a = (side > 0 ? -0.4 : Math.PI - 0.6) + u * 2.2;
        const rx = side * (48 + Math.cos(a) * 20);
        const ry = 6 + Math.sin(a) * 32;
        arr.push({ x: rx, y: ry, z: 30, b: 1.42, baronPart: side, hueOverride: '192, 132, 252' });
      }
    }
    // 6 Glowing Magenta Void Eyes (2 on main head, 2 on each side head)
    const eyes = [[-10, -40], [10, -40], [-14, -24], [14, -24], [-54, -8], [54, -8]];
    for (let e = 0; e < 6; e++) {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        arr.push({ x: eyes[e][0] + Math.cos(a) * 4, y: eyes[e][1] + Math.sin(a) * 4, z: 46, b: 1.7, hueOverride: '232, 121, 249' });
      }
    }
    // Swirling Void aura ring
    return padToN(arr, -16);
  }

  // --- 16 NEW LIVELY EMOTION, CHARACTER & NATURE EXPRESSIONS ---
  function genKiss() {
    // Cute Winking Kiss + Drifting Floating Hearts!
    const arr = [];
    // Left open cute eye
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; arr.push({ x: -34 + Math.cos(a) * 14, y: -18 + Math.sin(a) * 14, z: 36, b: 1.48 }); }
    // Right winking arc >
    for (let i = 0; i < 36; i++) {
      const u = i / 35;
      const y = i < 18 ? lerp(-28, -16, u * 2) : lerp(-16, -4, (u - 0.5) * 2);
      const x = i < 18 ? lerp(46, 22, u * 2) : lerp(22, 46, (u - 0.5) * 2);
      arr.push({ x, y, z: 38, b: 1.52 });
    }
    // Puckered "3" kiss mouth
    for (let i = 0; i < 42; i++) {
      const u = i / 41;
      const top = u < 0.5;
      const t = top ? u * 2 : (u - 0.5) * 2;
      const a = -Math.PI * 0.45 + t * Math.PI * 0.9;
      arr.push({ x: -4 + Math.cos(a) * 14, y: (top ? 16 : 34) + Math.sin(a) * 10, z: 38, b: 1.5 });
    }
    // 2 Floating Rose-Pink Hearts blowing out!
    for (let h = 0; h < 2; h++) {
      const cx = h === 0 ? 48 : 74;
      const cy = h === 0 ? 20 : -14;
      const sc = h === 0 ? 1.15 : 0.82;
      for (let k = 0; k < 42; k++) {
        const u = (k / 42) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(u), 3) * sc;
        const hy = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * sc;
        arr.push({ x: cx + hx, y: cy + hy, z: 44, b: 1.62, kissHeart: h + 1, hueOverride: '244, 114, 182' });
      }
    }
    return padToN(arr);
  }

  function genSmirk() {
    // Cheeky Smug "Cà khịa" Face (Cocked Brow + Sly Sideways Grin!)
    const arr = [];
    // Left raised cocked eyebrow
    for (let i = 0; i < 28; i++) { const u = i / 27; arr.push({ x: lerp(-56, -16, u), y: -36 - Math.sin(u * Math.PI) * 14, z: 38, b: 1.52 }); }
    // Right low cool eyebrow
    for (let i = 0; i < 28; i++) { const u = i / 27; arr.push({ x: lerp(16, 56, u), y: lerp(-24, -28, u), z: 38, b: 1.52 }); }
    // Half-lidded sly eyes glancing right
    for (let side of [-34, 34]) {
      for (let k = 0; k < 34; k++) {
        const u = k / 33;
        const top = k < 17;
        arr.push({ x: side + lerp(-18, 18, top ? u * 2 : (u - 0.5) * 2), y: top ? -14 : -14 + Math.sin((u - 0.5) * 2 * Math.PI) * 12, z: 38, b: 1.46 });
      }
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        arr.push({ x: side + 6 + Math.cos(a) * 4, y: -8 + Math.sin(a) * 4, z: 44, b: 1.65 });
      }
    }
    // Iconic crooked upward smirk
    for (let i = 0; i < 58; i++) {
      const u = i / 57;
      arr.push({ x: lerp(-26, 44, u), y: lerp(34, 14, Math.pow(u, 1.5)) + Math.sin(u * Math.PI) * 7, z: 38, b: 1.52 });
    }
    return padToN(arr);
  }

  function genYawn() {
    // Drowsy Big Yawn (Squinted Eyes + Expanding Oval Yawn Mouth!)
    const arr = [];
    for (let side of [-34, 34]) {
      for (let k = 0; k < 38; k++) {
        const u = k / 37;
        arr.push({ x: side + lerp(-20, 20, u), y: -18 - Math.sin(u * Math.PI) * 8, z: 36, b: 1.44 });
      }
    }
    // Big round pulsing yawning mouth
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const r = i < 64 ? 1 : 0.72;
      arr.push({ x: Math.cos(a) * 24 * r, y: 26 + Math.sin(a) * 32 * r, z: 38, b: 1.52, yawnMouth: true });
    }
    return padToN(arr);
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

  function genAngel() {
    // Peaceful Angel Smile + Glowing Spinning Golden 3D Halo!
    const arr = [];
    for (let side of [-32, 32]) {
      for (let k = 0; k < 38; k++) {
        const u = k / 37;
        const a = Math.PI * 1.1 + u * Math.PI * 0.8;
        arr.push({ x: side + Math.cos(a) * 19, y: 2 + Math.sin(a) * 16, z: 36, b: 1.48 });
      }
    }
    for (let i = 0; i < 54; i++) {
      const u = i / 53;
      const a = Math.PI * 0.15 + u * Math.PI * 0.7;
      arr.push({ x: Math.cos(a) * 30, y: 24 + Math.sin(a) * 20, z: 36, b: 1.46 });
    }
    // Floating Golden 3D Halo Ring overhead!
    for (let i = 0; i < 76; i++) {
      const a = (i / 76) * Math.PI * 2;
      const r = i < 50 ? 48 : 38;
      arr.push({ x: Math.cos(a) * r, y: -52 + Math.sin(a) * (r * 0.28), z: 24 + Math.sin(a) * 24, b: 1.66, angelHaloA: a, angelHaloR: r, hueOverride: '253, 224, 71' });
    }
    return padToN(arr);
  }

  function genDevil() {
    // Mischievous Devil (Curved Crimson Horns + Sly Eyes + Fanged Grin!)
    const arr = [];
    // Twin curved devil horns
    for (let side of [-1, 1]) {
      for (let k = 0; k < 36; k++) {
        const u = k / 35;
        const x = side * (24 + u * 34);
        const y = -34 - Math.sin(u * Math.PI * 0.75) * 44;
        arr.push({ x, y, z: 38, b: 1.6, hueOverride: '239, 68, 68' });
      }
    }
    // Slanted mischievous brows & glowing eyes
    for (let side of [-1, 1]) {
      for (let k = 0; k < 34; k++) {
        const u = k / 33;
        arr.push({ x: side * lerp(14, 48, u), y: lerp(-8, -22, u) + (k % 2) * 8, z: 40, b: 1.56, hueOverride: '248, 113, 113' });
      }
    }
    // Wide wicked grin with twin little fangs
    for (let i = 0; i < 64; i++) {
      const u = i / 63;
      const a = Math.PI * 0.1 + u * Math.PI * 0.8;
      const fang = Math.abs(u - 0.28) < 0.05 || Math.abs(u - 0.72) < 0.05 ? 10 : 0;
      arr.push({ x: Math.cos(a) * 38, y: 16 + Math.sin(a) * 26 + fang, z: 38, b: 1.52, hueOverride: '251, 113, 133' });
    }
    return padToN(arr);
  }

  function genStarEyes() {
    // Starstruck — Two Rotating 4-Point Sparkling Stars for Eyes + Excited Smile!
    const arr = [];
    for (let side of [-36, 36]) {
      for (let k = 0; k < 72; k++) {
        const ray = k % 4;
        const u = Math.floor(k / 4) / 17;
        const a = (ray * Math.PI) / 2;
        const len = u * 28;
        arr.push({ x: side + Math.cos(a) * len, y: -14 + Math.sin(a) * len, z: 42, b: 1.65 - u * 0.25, starEyeSide: side, hueOverride: '253, 224, 71' });
      }
    }
    // Excited open laugh smile
    for (let i = 0; i < 62; i++) {
      const u = i / 61;
      const a = Math.PI * 0.08 + u * Math.PI * 0.84;
      arr.push({ x: Math.cos(a) * 38, y: 20 + Math.sin(a) * 28, z: 38, b: 1.5 });
    }
    return padToN(arr);
  }

  function genMoney() {
    // Rich "$ _ $" Eyes + Cheeky Grin (Emerald & Gold!)
    const arr = [];
    const drawDollar = (cx) => {
      for (let k = 0; k < 56; k++) {
        const u = k / 55;
        const x = cx + Math.sin(u * Math.PI * 2) * 14;
        const y = lerp(-34, 8, u);
        arr.push({ x, y, z: 40, b: 1.6, hueOverride: '52, 211, 153' });
      }
      for (let k = 0; k < 20; k++) {
        const u = k / 19;
        arr.push({ x: cx, y: lerp(-40, 14, u), z: 44, b: 1.65, hueOverride: '251, 191, 36' });
      }
    };
    drawDollar(-36);
    drawDollar(36);
    for (let i = 0; i < 54; i++) {
      const u = i / 53;
      const a = Math.PI * 0.14 + u * Math.PI * 0.72;
      arr.push({ x: Math.cos(a) * 34, y: 24 + Math.sin(a) * 22, z: 36, b: 1.48, hueOverride: '253, 224, 71' });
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
          arr.push({ x: side * lerp(42, 82, u), y: (w - 1) * 14 + 12 + (w - 1) * u * 6, z: 34, b: 1.38 });
        }
      }
    }
    return padToN(arr);
  }

  function genGhost() {
    // Cute Floating Ghost with Undulating Wavy Bottom Hem!
    const arr = [];
    // Dome top & sides
    for (let i = 0; i < 110; i++) {
      const u = i / 109;
      if (u < 0.5) {
        const a = Math.PI + (u * 2) * Math.PI;
        arr.push({ x: Math.cos(a) * 52, y: -12 + Math.sin(a) * 52, z: 34, b: 1.5 });
      } else {
        const side = u < 0.75 ? -52 : 52;
        const t = ((u - 0.5) % 0.25) / 0.25;
        arr.push({ x: side, y: lerp(-12, 54, t), z: 34, b: 1.46 });
      }
    }
    // Wavy animated ghost skirt at bottom
    for (let i = 0; i < 66; i++) {
      const u = i / 65;
      arr.push({ x: lerp(-52, 52, u), y: 54 + Math.sin(u * Math.PI * 5) * 10, z: 34, b: 1.52, ghostHemU: u });
    }
    // Cute glowing eyes + surprised "o" mouth
    for (let side of [-18, 18]) {
      for (let k = 0; k < 22; k++) {
        const a = (k / 22) * Math.PI * 2;
        arr.push({ x: side + Math.cos(a) * 9, y: -12 + Math.sin(a) * 12, z: 44, b: 1.65, hueOverride: '125, 211, 252' });
      }
    }
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2;
      arr.push({ x: Math.cos(a) * 7, y: 14 + Math.sin(a) * 9, z: 42, b: 1.5 });
    }
    return padToN(arr);
  }

  function genAlien() {
    // Iconic Starlight Alien (Sleek Head + Huge Tilted Glowing Emerald Eyes!)
    const arr = [];
    for (let i = 0; i < 104; i++) {
      const a = (i / 104) * Math.PI * 2;
      const rx = Math.cos(a) * (a > 0 && a < Math.PI ? 44 : 58);
      const ry = Math.sin(a) * (a > 0 && a < Math.PI ? 68 : 54);
      arr.push({ x: rx, y: ry - 4, z: 32, b: 1.44, hueOverride: '52, 211, 153' });
    }
    // Huge slanted glowing alien eyes
    for (let side of [-1, 1]) {
      const tilt = side * 0.42;
      const ca = Math.cos(tilt), sa = Math.sin(tilt);
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        const ex = Math.cos(a) * 20;
        const ey = Math.sin(a) * 11;
        arr.push({ x: side * 24 + ex * ca - ey * sa, y: -4 + ex * sa + ey * ca, z: 42, b: 1.66, hueOverride: '167, 243, 208' });
      }
    }
    // Small calm smile
    for (let i = 0; i < 24; i++) {
      const u = i / 23;
      arr.push({ x: lerp(-12, 12, u), y: 36 + Math.sin(u * Math.PI) * 5, z: 38, b: 1.48 });
    }
    return padToN(arr);
  }

  function genFireworks() {
    // 3 Continuous Animated Multi-Color Starlight Fireworks Bursts!
    const arr = [];
    const centers = [[-38, -28, '251, 191, 36'], [40, -18, '244, 114, 182'], [0, 34, '56, 189, 248']];
    for (let i = 0; i < N; i++) {
      const cIdx = i % 3;
      const j = Math.floor(i / 3);
      const ray = j % 16;
      const u = Math.floor(j / 16) / 4;
      const a = (ray / 16) * Math.PI * 2;
      const c = centers[cIdx];
      arr.push({
        x: c[0] + Math.cos(a) * (10 + u * 36),
        y: c[1] + Math.sin(a) * (10 + u * 36),
        z: 24 + (1 - u) * 18,
        b: 1.65 - u * 0.45,
        fwCenter: cIdx,
        fwA: a,
        fwU: u,
        hueOverride: c[2],
      });
    }
    return arr;
  }

  function genRainbow() {
    // Luminous 5-Band Multicolored Star Rainbow Shimmering Arch!
    const arr = [];
    const bands = [
      { r: 78, hue: '248, 113, 113' },
      { r: 66, hue: '251, 191, 36' },
      { r: 54, hue: '52, 211, 153' },
      { r: 42, hue: '56, 189, 248' },
      { r: 30, hue: '192, 132, 252' },
    ];
    for (let i = 0; i < N; i++) {
      const bIdx = i % 5;
      const u = Math.floor(i / 5) / 47;
      const a = Math.PI + u * Math.PI;
      const bd = bands[bIdx];
      arr.push({
        x: Math.cos(a) * bd.r,
        y: 34 + Math.sin(a) * bd.r,
        z: 26 + Math.sin(u * Math.PI) * 16,
        b: 1.52,
        rbU: u,
        rbBand: bIdx,
        hueOverride: bd.hue,
      });
    }
    return arr;
  }

  function genSnow() {
    // Intricate 6-Fold Rotating Crystalline Star Snowflake!
    const arr = [];
    for (let arm = 0; arm < 6; arm++) {
      const a = (arm / 6) * Math.PI * 2;
      // Main crystal spoke
      for (let k = 0; k < 20; k++) {
        const u = k / 19;
        const r = u * 78;
        arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: 32, b: 1.55 - u * 0.2, snowSpin: true, hueOverride: '186, 230, 253' });
      }
      // 2 pairs of V-branches per arm
      for (const frac of [0.46, 0.72]) {
        const bx = Math.cos(a) * (frac * 78);
        const by = Math.sin(a) * (frac * 78);
        for (const side of [-1, 1]) {
          const ba = a + side * 0.78;
          for (let j = 0; j < 4; j++) {
            const len = ((j + 1) / 4) * (frac < 0.6 ? 24 : 16);
            arr.push({ x: bx + Math.cos(ba) * len, y: by + Math.sin(ba) * len, z: 34, b: 1.5, snowSpin: true, hueOverride: '224, 242, 254' });
          }
        }
      }
    }
    return padToN(arr, 18);
  }

  function genRain() {
    // Cozy Fluffy Starlight Cloud + Animated Slanted Blue Raindrops!
    const arr = [];
    // Fluffy 3-puff cloud overhead
    const puffs = [[-36, -24, 24], [0, -38, 32], [38, -24, 24]];
    for (let pIdx = 0; pIdx < 3; pIdx++) {
      const pf = puffs[pIdx];
      for (let k = 0; k < 34; k++) {
        const a = Math.PI * 0.85 + (k / 33) * Math.PI * 1.3;
        arr.push({ x: pf[0] + Math.cos(a) * pf[2], y: pf[1] + Math.sin(a) * pf[2], z: 34, b: 1.46, hueOverride: '226, 232, 240' });
      }
    }
    // Flat cloud base
    for (let i = 0; i < 38; i++) {
      const u = i / 37;
      arr.push({ x: lerp(-58, 58, u), y: -8, z: 34, b: 1.44, hueOverride: '203, 213, 225' });
    }
    // 100 Animated slanted glowing blue raindrops falling beneath!
    for (let i = 0; i < 100; i++) {
      const lane = i % 7;
      const u = Math.floor(i / 7) / 14;
      arr.push({
        x: (lane - 3) * 18 - u * 16,
        y: 2 + u * 72,
        z: 30,
        b: 1.54 - u * 0.45,
        rainU: u,
        rainLane: lane,
        hueOverride: '96, 165, 250',
      });
    }
    return padToN(arr);
  }

  function genDragon() {
    // Majestic Undulating 3D Celestial Eastern Dragon Spiraling Alive!
    const arr = [];
    for (let i = 0; i < 196; i++) {
      const u = i / 195; // 0 = fierce head, 1 = sweeping tail tip
      const thickness = (1 - u * 0.72) * 14;
      const offset = ((i % 3) - 1) * thickness * 0.48;
      arr.push({
        x: lerp(-68, 72, u),
        y: Math.sin(u * Math.PI * 2.6) * 44 + offset,
        z: 30 + Math.cos(u * Math.PI * 2.6) * 28,
        b: 1.62 - u * 0.45,
        dragonU: u,
        dragonOff: offset,
        hueOverride: i % 5 === 0 ? '253, 224, 71' : '52, 211, 153',
      });
    }
    // Golden celestial horns & flowing whiskers at head
    for (let i = 0; i < 44; i++) {
      const isWhisker = i >= 20;
      const side = i % 2 === 0 ? -1 : 1;
      const u = isWhisker ? (i - 20) / 23 : i / 19;
      arr.push({
        x: -68 - u * (isWhisker ? 20 : 12),
        y: (isWhisker ? 6 : -14) + side * u * (isWhisker ? 26 : 22),
        z: 42,
        b: 1.68,
        dragonHeadAcc: true,
        hueOverride: '251, 191, 36',
      });
    }
    return padToN(arr);
  }

  // --- 3 ULTRA-CUTE CURSOR-TRACKING EXPRESSIONS (TOTAL 77!) ---
  function genPeekCursor() {
    // Cute Big Curious Eyes that actively track & follow your mouse cursor + gentle blinks!
    const arr = [];
    for (let side of [-35, 35]) {
      // Wide glossy eye outline
      for (let k = 0; k < 44; k++) {
        const a = (k / 44) * Math.PI * 2;
        arr.push({ x: side + Math.cos(a) * 24, y: -12 + Math.sin(a) * 25, z: 36, b: 1.5, blinkEyeY: -12 });
      }
      // Cursor-tracking glowing iris/pupil
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        const r = k < 16 ? 10.5 : 4.2;
        arr.push({ x: side + Math.cos(a) * r, y: -12 + Math.sin(a) * r, z: 44, b: 1.66, pupilGaze: 1.05, blinkEyeY: -12, hueOverride: '125, 211, 252' });
      }
      // Sparkling eye catchlight dot
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        arr.push({ x: side - 5 + Math.cos(a) * 2.8, y: -18 + Math.sin(a) * 2.8, z: 48, b: 1.72, pupilGaze: 0.9, blinkEyeY: -12, hueOverride: '255, 255, 255' });
      }
    }
    // Adorable small curved happy mouth
    for (let i = 0; i < 36; i++) {
      const u = i / 35;
      const a = Math.PI * 0.16 + u * Math.PI * 0.68;
      arr.push({ x: Math.cos(a) * 22, y: 26 + Math.sin(a) * 16, z: 38, b: 1.48 });
    }
    // Soft rosy cheek dots
    for (let side of [-58, 58]) {
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        arr.push({ x: side + Math.cos(a) * 7, y: 18 + Math.sin(a) * 4.5, z: 38, b: 1.4, blushCheek: true, hueOverride: '251, 165, 195' });
      }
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
    yasuo_q: genYasuoQ(),
    yasuo_w: genYasuoW(),
    yasuo_r: genYasuoR(),
    leesin_r: genLeeSinR(),
    zed_r: genZedR(),
    lux_r: genLuxR(),
    ahri_e: genAhriE(),
    teemo_r: genTeemoR(),
    jinx_r: genJinxR(),
    darius_r: genDariusR(),
    thresh_q: genThreshQ(),
    ezreal_r: genEzrealR(),
    lol_mastery: genLolMastery(),
    lol_ping: genLolPing(),
    lol_penta: genLolPenta(),
    lol_baron: genLolBaron(),
    kiss: genKiss(),
    smirk: genSmirk(),
    yawn: genYawn(),
    sweat: genSweat(),
    angel: genAngel(),
    devil: genDevil(),
    star_eyes: genStarEyes(),
    money: genMoney(),
    cat: genCat(),
    ghost: genGhost(),
    alien: genAlien(),
    fireworks: genFireworks(),
    rainbow: genRainbow(),
    snow: genSnow(),
    rain: genRain(),
    dragon: genDragon(),
    peek_cursor: genPeekCursor(),
    uwu_gaze: genUwuGaze(),
    shy_peek: genShyPeek(),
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
    if (shape === 'angry' || shape === 'overthink' || shape === 'darius_r' || shape === 'devil') return { halo: '248, 82, 82', core: '255, 240, 240', line: '239, 68, 68' };
    if (shape === 'blackhole' || shape === 'yasuo_q' || shape === 'yasuo_w' || shape === 'yasuo_r' || shape === 'snow') return { halo: '56, 189, 248', core: '240, 253, 255', line: '125, 211, 252' };
    if (shape === 'painting' || shape === 'zed_r' || shape === 'lol_baron') return { halo: '192, 132, 252', core: '255, 245, 255', line: '168, 85, 247' };
    if (shape === 'calculating') return { halo: '56, 189, 248', core: '240, 249, 255', line: '14, 165, 233' };
    if (shape === 'scanning' || shape === 'thresh_q' || shape === 'alien' || shape === 'money') return { halo: '52, 211, 153', core: '236, 253, 245', line: '16, 185, 129' };
    if (shape === 'alert' || shape === 'lol_ping') return { halo: '250, 204, 21', core: '254, 249, 195', line: '245, 158, 11' };
    if (shape === 'moon' || shape === 'sleepy' || shape === 'yawn') return { halo: '253, 224, 150', core: '255, 251, 235', line: '251, 191, 36' };
    if (shape === 'idea' || shape === 'crown' || shape === 'trophy' || shape === 'sun' || shape === 'ezreal_r' || shape === 'angel' || shape === 'star_eyes' || shape === 'lux_r') return { halo: '252, 211, 77', core: '255, 252, 230', line: '245, 158, 11' };
    if (shape === 'lol' || shape === 'lol_mastery') return { halo: '251, 191, 36', core: '255, 251, 235', line: '56, 189, 248' };
    if (shape === 'gaming' || shape === 'gg' || shape === 'teemo_r' || shape === 'rainbow' || shape === 'fireworks') return { halo: '167, 139, 250', core: '245, 243, 255', line: '56, 189, 248' };
    if (shape === 'fire' || shape === 'rocket' || shape === 'leesin_r' || shape === 'lol_penta') return { halo: '251, 146, 60', core: '255, 247, 237', line: '249, 115, 22' };
    if (shape === 'cry' || shape === 'rain' || shape === 'sweat' || shape === 'ghost') return { halo: '96, 165, 250', core: '239, 246, 255', line: '59, 130, 246' };
    if (shape === 'shield' || shape === 'butterfly' || shape === 'dragon') return { halo: '52, 211, 153', core: '236, 253, 245', line: '16, 185, 129' };
    if (shape === 'love' || shape === 'blush' || shape === 'ahri_e' || shape === 'jinx_r' || shape === 'kiss' || shape === 'cat' || shape === 'uwu_gaze' || shape === 'shy_peek') return { halo: '251, 165, 195', core: '255, 245, 248', line: '244, 114, 182' };
    if (shape === 'peek_cursor') return { halo: '125, 211, 252', core: '255, 255, 255', line: '186, 230, 253' };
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

    const isGazeFace = ['peek_cursor', 'uwu_gaze', 'shy_peek', 'cat', 'eye', 'shock'].includes(currentShape);
    const rotY = isHalo
      ? Math.sin(t * 0.35) * 0.08
      : isCalc
      ? t * 1.15
      : currentShape === 'blackhole'
      ? 0
      : isGazeFace
      ? Math.sin(t * 0.65) * 0.08 + gaze.x * 0.022
      : isFrontIcon
      ? Math.sin(t * 0.85) * 0.14 + gaze.x * 0.012
      : currentShape === 'sphere' && (avatarForm === 'jarvis' || avatarForm === 'fireflies')
      ? Math.sin(t * 0.4) * 0.22 + gaze.x * 0.022
      : t * (currentShape === 'galaxy' ? 1.05 : 0.42) + gaze.x * 0.025;

    const rotX = isHalo
      ? Math.cos(t * 0.28) * 0.06
      : isCalc
      ? 0.48 + Math.sin(t * 0.9) * 0.32
      : currentShape === 'blackhole'
      ? 0.22
      : isGazeFace
      ? Math.sin(t * 0.5) * 0.05 + gaze.y * 0.018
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

      // --- 32 NEW LIVELY & LEAGUE OF LEGENDS PER-FRAME ANIMATIONS (Crisp Zero-Smear Physics!) ---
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

      if (currentShape === 'yasuo_r') {
        if (tgt.katanaSlashId) {
          const pulse = 1 + Math.sin(t * 6 - tgt.katanaSlashId * 2.1) * 0.09;
          baseX *= pulse;
          baseY *= pulse;
        } else if (tgt.lolRing) {
          const ang = t * tgt.lolRing;
          const nx = baseX * Math.cos(ang) - baseZ * Math.sin(ang);
          const nz = baseX * Math.sin(ang) + baseZ * Math.cos(ang);
          baseX = nx; baseZ = nz;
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

      if (currentShape === 'ahri_e') {
        if (tgt.ahriHeart) {
          const beat = 1 + Math.sin(t * 5.2) * 0.12;
          baseX *= beat; baseY *= beat;
        } else if (tgt.ahriTailSide) {
          baseY += Math.sin(t * 3.8 + tgt.ahriTailU * 4 + tgt.ahriTailSlot) * 10 * tgt.ahriTailU;
        }
      }

      if (currentShape === 'teemo_r') {
        if (typeof tgt.sporeU === 'number') {
          baseY += Math.sin(t * 4.5 + tgt.sporeLane * 1.6 + tgt.sporeU * 5) * 6;
          baseX += Math.cos(t * 3.2 + tgt.sporeLane * 1.4 + tgt.sporeU * 4) * 6;
        } else {
          baseY += Math.sin(t * 4.2) * 3.5;
        }
      }

      if (currentShape === 'jinx_r' && typeof tgt.jinxJetU === 'number') {
        const u = tgt.jinxJetU;
        const jitter = Math.sin(t * 14 + tgt.jinxJetSeed) * (4 + u * 9);
        baseX = -32 - u * 44 + jitter;
        baseY = 22 + u * 32 + Math.cos(t * 12 + tgt.jinxJetSeed) * (4 + u * 7);
      }

      if (currentShape === 'darius_r') {
        if (tgt.dariusAxe) {
          const chop = Math.sin(t * 3.4) * 0.24;
          const nx = baseX * Math.cos(chop) - baseY * Math.sin(chop);
          const ny = baseX * Math.sin(chop) + baseY * Math.cos(chop);
          baseX = nx; baseY = ny;
        } else if (tgt.bloodIdx) {
          baseY += Math.sin(t * 5 + tgt.bloodIdx * 0.9) * 4.5;
        }
      }

      if (currentShape === 'thresh_q') {
        if (tgt.threshHook) {
          const sw = Math.sin(t * 3.6) * 0.16;
          const nx = baseX * Math.cos(sw) - baseY * Math.sin(sw);
          const ny = baseX * Math.sin(sw) + baseY * Math.cos(sw);
          baseX = nx; baseY = ny;
        } else if (typeof tgt.chainU === 'number') {
          baseY += Math.sin(t * 7 - tgt.chainU * 8) * 5;
        } else if (tgt.soulIdx) {
          baseY += Math.sin(t * 3.2 + tgt.soulIdx * 2) * 8;
        }
      }

      if (currentShape === 'ezreal_r') {
        if (tgt.ezWave) {
          baseX += Math.sin(t * 4.2) * 7;
        } else if (typeof tgt.ezTrailU === 'number') {
          baseX += Math.sin(t * 8 - tgt.ezTrailU * 6 + tgt.ezTrailLane) * 6;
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

      if (currentShape === 'lol_penta' && typeof tgt.pentaKillIdx === 'number') {
        const orbitA = (tgt.pentaKillIdx / 5) * Math.PI * 2 + t * 2.2;
        baseX = Math.cos(orbitA) * 78 + Math.cos(tgt.pentaSubA) * 7;
        baseY = Math.sin(orbitA) * 78 + Math.sin(tgt.pentaSubA) * 7;
      }

      if (currentShape === 'lol_baron' && typeof tgt.baronPart === 'number') {
        baseX += Math.sin(t * 2.8 + tgt.baronPart) * 4;
        baseY += Math.cos(t * 3.2 + tgt.baronPart) * 4;
      }

      if (currentShape === 'kiss' && tgt.kissHeart) {
        const float = Math.sin(t * 3.8 + tgt.kissHeart * 1.8) * 0.5 + 0.5;
        baseX += float * 10;
        baseY -= float * 14;
      }

      if (currentShape === 'yawn' && tgt.yawnMouth) {
        const open = 0.62 + (Math.sin(t * 2.4) * 0.5 + 0.5) * 0.55;
        baseY = 26 + (baseY - 26) * open;
        baseX *= 0.78 + open * 0.25;
      }

      if (currentShape === 'sweat' && tgt.sweatDrop) {
        baseY += (Math.sin(t * 3.4) * 0.5 + 0.5) * 18;
      }

      if (currentShape === 'angel' && typeof tgt.angelHaloA === 'number') {
        const a = tgt.angelHaloA + t * 2.2;
        baseX = Math.cos(a) * tgt.angelHaloR;
        baseY = -52 + Math.sin(a) * (tgt.angelHaloR * 0.26) + Math.sin(t * 3) * 3;
        baseZ = 24 + Math.sin(a) * 24;
      }

      if (currentShape === 'star_eyes' && tgt.starEyeSide) {
        const ang = t * 2.6 * (tgt.starEyeSide < 0 ? 1 : -1);
        const ox = baseX - tgt.starEyeSide;
        const oy = baseY + 14;
        baseX = tgt.starEyeSide + ox * Math.cos(ang) - oy * Math.sin(ang);
        baseY = -14 + ox * Math.sin(ang) + oy * Math.cos(ang);
      }

      if (currentShape === 'cat' && tgt.catEarSide) {
        baseY += Math.sin(t * 5.2 + tgt.catEarSide) * 2.8;
      }

      if (currentShape === 'ghost') {
        baseY += Math.sin(t * 3.1) * 7;
        if (typeof tgt.ghostHemU === 'number') {
          baseY += Math.sin(tgt.ghostHemU * Math.PI * 5 + t * 6) * 4;
        }
      }

      if (currentShape === 'fireworks' && typeof tgt.fwCenter === 'number') {
        const cPos = [[-38, -28], [40, -18], [0, 34]][tgt.fwCenter];
        const bloom = 0.48 + (Math.sin(t * 3.8 + tgt.fwCenter * 2.1) * 0.5 + 0.5) * 0.65;
        const r = (10 + tgt.fwU * 38) * bloom;
        baseX = cPos[0] + Math.cos(tgt.fwA) * r;
        baseY = cPos[1] + Math.sin(tgt.fwA) * r + bloom * 5;
      }

      if (currentShape === 'rainbow' && typeof tgt.rbU === 'number') {
        baseY += Math.sin(t * 3.4 - tgt.rbU * 5 + tgt.rbBand * 0.4) * 3.5;
      }

      if (currentShape === 'snow' && tgt.snowSpin) {
        const ang = t * 0.85;
        const nx = baseX * Math.cos(ang) - baseY * Math.sin(ang);
        const ny = baseX * Math.sin(ang) + baseY * Math.cos(ang);
        baseX = nx; baseY = ny;
      }

      if (currentShape === 'rain' && typeof tgt.rainU === 'number') {
        const sway = Math.sin(t * 5.2 - tgt.rainU * 6 + tgt.rainLane * 1.1) * 4;
        baseY += sway;
        baseX -= sway * 0.25;
      }

      if (currentShape === 'dragon') {
        if (typeof tgt.dragonU === 'number') {
          const phase = tgt.dragonU * Math.PI * 2.6 - t * 4.2;
          baseY = Math.sin(phase) * 44 + tgt.dragonOff;
          baseZ = 30 + Math.cos(phase) * 28;
        } else if (tgt.dragonHeadAcc) {
          baseY += Math.sin(-t * 4.2) * 38;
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
        hueOverride: tgt.hueOverride,
        idx: i,
      });
    }

    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 0.55;
    const hubs = drawList.filter((d) => d.idx % 13 === 0);
    const maxAlpha = [
      'wink', 'smile', 'angry', 'overthink', 'thinking', 'hand', 'proud', 'dizzy', 'sleepy',
      'cry', 'laugh', 'shock', 'blush', 'nerd', 'kiss', 'smirk', 'yawn', 'sweat', 'angel',
      'devil', 'star_eyes', 'money', 'cat', 'ghost', 'alien', 'lol_ping', 'teemo_r', 'rain',
      'peek_cursor', 'uwu_gaze', 'shy_peek',
    ].includes(currentShape)
      ? 0.08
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
      const starHalo = d.hueOverride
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
    if (Math.hypot(pt.dx, pt.dy) < 240 || Math.hypot(pt.vx || 0, pt.vy || 0) > 0.4) wakeEco();
    gazeTarget.x = clamp(pt.dx / 210, -1, 1) * 11;
    gazeTarget.y = clamp(pt.dy / 210, -1, 1) * 9;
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
