/* PATEEEZ V1 Living Organism & Choreographed Behavior Engine
 * Gives the star constellation internal vitality (energy, affinity, temper)
 * and connected multi-step emotional sequences tied 1-to-1 to user actions.
 */
'use strict';

const CURATED_SHAPE_IDS = [
  // 17 Living Emotions, Fatigue & Cursor Bond
  'sphere', 'peek_cursor', 'uwu_gaze', 'shy_peek',
  'smile', 'wink', 'laugh', 'smirk',
  'love', 'cat', 'shock', 'dizzy',
  'sweat', 'cry', 'angry', 'proud', 'tired',
  // 17 Work, AI Brain & Daily Rhythm
  'thinking', 'overthink', 'painting', 'calculating',
  'scanning', 'blackhole', 'spark', 'idea',
  'compass', 'music', 'coffee', 'sun',
  'moon', 'yawn', 'sleepy', 'hand', 'alert',
  // 12 Gaming & League of Legends
  'gaming', 'trophy', 'lol', 'yasuo_q',
  'yasuo_w', 'leesin_r', 'zed_r', 'lux_r',
  'lol_mastery', 'lol_ping', 'lol_defeat', 'lol_penta',
  // 5 AI Provider Brand Logos
  'logo_gemini', 'logo_claude', 'logo_openai', 'logo_ollama', 'logo_antigravity',
  // 8 AA Arch v3.0 Specialist Agent Constellations (Antigravity Mini-Agent Clones)
  'agent_arch', 'agent_cad', 'agent_sketchup', 'agent_render',
  'agent_qa', 'agent_reviewer', 'agent_code', 'agent_gemini',
];

const CURATED_SET = new Set(CURATED_SHAPE_IDS);

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

class LifeEngine {
  constructor({ onShape, onLifeUpdate, onSfx, onDodgeAway } = {}) {
    this.onShape = onShape || (() => {});
    this.onLifeUpdate = onLifeUpdate || (() => {});
    this.onSfx = onSfx || (() => {});
    this.onDodgeAway = onDodgeAway || (() => {});

    // Internal living vitality state
    this.energy = 0.86;     // 0..1 (drains over long continuous work / late night, recovers on rest)
    this.affinity = 0.56;   // 0..1 (grows via petting, chats, praise; dips briefly on hard shaking)
    this.temper = 0.0;      // 0..1 (rises on repeated shaking/poking, decays smoothly)
    this.stage = 'awake';   // awake | curious | playful | focused | drowsy | sleeping | gaming | busy

    // Sequence choreography state
    this.seqId = 0;
    this.seqPriority = 0;
    this.seqTimer = null;
    this.seqTag = '';
    this.currentShape = 'sphere';

    // Cooldowns & streaks for connected reactions
    this.petStreak = 0;
    this.lastPetAt = 0;
    this.shakeStreak = 0;
    this.lastShakeAt = 0;
    this.lastCursorGlanceAt = 0;
    this.lastWorkPulseAt = 0;
    this.afkStage = 0; // 0=active, 1=looking, 2=yawning, 3=sleeping, 4=deep_moon
  }

  getMood() {
    if (this.stage === 'sleeping') return 'sleepy';
    if (this.temper >= 0.55) return 'annoyed';
    if (this.energy <= 0.35 || this.stage === 'drowsy') return 'sleepy';
    if (this.affinity >= 0.72) return 'affectionate';
    if (this.stage === 'focused') return 'focused';
    if (this.stage === 'playful') return 'playful';
    return 'happy';
  }

  getSnapshot() {
    return {
      energy: Number(this.energy.toFixed(2)),
      affinity: Number(this.affinity.toFixed(2)),
      temper: Number(this.temper.toFixed(2)),
      stage: this.stage,
      mood: this.getMood(),
      shape: this.currentShape,
    };
  }

  _emitLife() {
    this.onLifeUpdate(this.getSnapshot());
  }

  cancelSequence() {
    this.seqId += 1;
    this.seqPriority = 0;
    this.seqTag = '';
    if (this.seqTimer) {
      clearTimeout(this.seqTimer);
      this.seqTimer = null;
    }
  }

  /**
   * Play a connected multi-step emotional sequence.
   * Each step: { shape, ms, burst?, hold?, stage? }
   * If the last step does NOT set hold:true, relaxes smoothly back to 'sphere'.
   */
  playSequence(steps, { priority = 2, tag = '' } = {}) {
    if (!Array.isArray(steps) || !steps.length) return false;
    if (priority < this.seqPriority) return false;

    this.cancelSequence();
    const runId = this.seqId;
    this.seqPriority = priority;
    this.seqTag = tag;

    const runStep = (idx) => {
      if (runId !== this.seqId) return;
      if (idx >= steps.length) {
        this.seqPriority = 0;
        this.seqTag = '';
        if (this.stage !== 'sleeping') this.stage = 'awake';
        this.currentShape = 'sphere';
        this.onShape('sphere', { durationMs: 0, burst: false });
        this._emitLife();
        return;
      }

      const step = steps[idx];
      const safeShape = CURATED_SET.has(step.shape) ? step.shape : 'sphere';
      if (step.stage) this.stage = step.stage;
      this.currentShape = safeShape;
      this.onShape(safeShape, { durationMs: 0, burst: Boolean(step.burst) });
      this._emitLife();

      if (step.hold) {
        // Hold indefinitely at this stage until a higher/equal priority event overrides
        this.seqPriority = Math.min(priority, step.holdPriority ?? priority);
        return;
      }

      const waitMs = Math.max(200, Number(step.ms) || 2400);
      this.seqTimer = setTimeout(() => runStep(idx + 1), waitMs);
    };

    runStep(0);
    return true;
  }

  // Manual single-shape override (Settings click or user command)
  setManualShape(shape, { durationMs = 0, burst = true, priority = 5 } = {}) {
    const safe = CURATED_SET.has(shape) ? shape : 'sphere';
    if (durationMs > 0) {
      return this.playSequence([{ shape: safe, ms: durationMs, burst }], { priority, tag: 'manual' });
    }
    return this.playSequence([{ shape: safe, hold: true, burst, holdPriority: safe === 'sphere' ? 0 : 2 }], { priority, tag: 'manual' });
  }

  // 1. Startup Greeting Choreography (adapts to time of day)
  onStartup(hour = new Date().getHours()) {
    this.afkStage = 0;
    if (hour >= 5 && hour < 11) {
      return this.playSequence(
        [
          { shape: 'sun', ms: 2600, burst: true, stage: 'awake' },
          { shape: 'smile', ms: 2200, stage: 'awake' },
        ],
        { priority: 4, tag: 'startup' }
      );
    }
    if (hour >= 20 && hour < 23) {
      return this.playSequence(
        [
          { shape: 'moon', ms: 2400, burst: true, stage: 'awake' },
          { shape: 'smile', ms: 2000, stage: 'awake' },
        ],
        { priority: 4, tag: 'startup' }
      );
    }
    if (hour >= 23 || hour < 5) {
      this.energy = Math.min(this.energy, 0.52);
      return this.playSequence(
        [
          { shape: 'yawn', ms: 2400, burst: true, stage: 'drowsy' },
          { shape: 'wink', ms: 2000, stage: 'awake' },
        ],
        { priority: 4, tag: 'startup' }
      );
    }
    return this.playSequence(
      [
        { shape: 'smile', ms: 2200, burst: true, stage: 'awake' },
        { shape: 'wink', ms: 1600, stage: 'awake' },
      ],
      { priority: 4, tag: 'startup' }
    );
  }

  // 2. Curious Mouse Approach (only when resting peacefully in 'sphere')
  onCursorApproach(now = Date.now()) {
    if (this.currentShape !== 'sphere' || this.seqPriority > 1) return false;
    if (now - this.lastCursorGlanceAt < 22000) return false;
    this.lastCursorGlanceAt = now;

    const steps = [{ shape: 'peek_cursor', ms: 7000, stage: 'curious' }];
    if (this.affinity >= 0.68) {
      steps.push({ shape: 'shy_peek', ms: 2500, stage: 'curious' });
    }
    return this.playSequence(steps, { priority: 2, tag: 'cursor_peek' });
  }

  // 2b. Mouse Whipped Too Fast While Watching -> Keep Watching & Glare Progressively!
  onCursorAnnoyed() {
    this.afkStage = 0;
    this.temper = clamp(this.temper + 0.24, 0, 1);
    this.onSfx('overthink');
    // Preserve manual peek_cursor hold; otherwise extend watch briefly so glare & cool-down play cleanly
    if (this.seqTag !== 'manual' && this.currentShape === 'peek_cursor' && this.seqPriority <= 3) {
      this.playSequence([{ shape: 'peek_cursor', ms: 4600, stage: 'curious' }], { priority: 3, tag: 'cursor_annoyed' });
    } else {
      this._emitLife();
    }
    return { temper: this.temper };
  }

  // 3. Gentle Petting / Stroking on Orb -> Connected Affection Arc!
  onPetted(now = Date.now()) {
    if (this.seqPriority >= 5) return { handled: false };
    this.afkStage = 0;
    this.affinity = clamp(this.affinity + 0.12, 0, 1);
    this.temper = clamp(this.temper - 0.35, 0, 1);
    this.energy = clamp(this.energy + 0.05, 0, 1);

    if (now - this.lastPetAt < 24000) this.petStreak += 1;
    else this.petStreak = 1;
    this.lastPetAt = now;

    if (this.petStreak >= 2) {
      this.onSfx('bloom');
      this.playSequence(
        [
          { shape: 'cat', ms: 4200, burst: true, stage: 'playful' },
          { shape: 'love', ms: 2400, stage: 'playful' },
          { shape: 'smile', ms: 1800, stage: 'awake' },
        ],
        { priority: 3, tag: 'pet_cat' }
      );
      return { handled: true, combo: this.petStreak, shape: 'cat' };
    }

    this.onSfx('summon');
    this.playSequence(
      [
        { shape: 'uwu_gaze', ms: 2600, burst: true, stage: 'playful' },
        { shape: 'love', ms: 2600, stage: 'playful' },
        { shape: 'shy_peek', ms: 2000, stage: 'awake' },
      ],
      { priority: 3, tag: 'pet_love' }
    );
    return { handled: true, combo: 1, shape: 'uwu_gaze' };
  }

  // 4. Shaken Hard -> Dizzy -> Sweat -> Shy Reconciliation (or Angry + Dodge if provoked!)
  onShaken(now = Date.now()) {
    this.afkStage = 0;
    this.temper = clamp(this.temper + 0.48, 0, 1);
    this.affinity = clamp(this.affinity - 0.06, 0, 1);

    if (now - this.lastShakeAt < 28000) this.shakeStreak += 1;
    else this.shakeStreak = 1;
    this.lastShakeAt = now;

    if (this.shakeStreak >= 2 || this.temper >= 0.8) {
      this.temper = 0.85;
      this.onSfx('overthink');
      this.playSequence(
        [
          { shape: 'angry', ms: 4000, burst: true, stage: 'awake' },
          { shape: 'shy_peek', ms: 2800, stage: 'curious' },
        ],
        { priority: 4, tag: 'shake_angry' }
      );
      this.onDodgeAway();
      return { angry: true, shape: 'angry' };
    }

    this.playSequence(
      [
        { shape: 'dizzy', ms: 3400, burst: true, stage: 'playful' },
        { shape: 'sweat', ms: 2200, stage: 'awake' },
        { shape: 'shy_peek', ms: 2400, stage: 'curious' },
      ],
      { priority: 4, tag: 'shake_dizzy' }
    );
    return { angry: false, shape: 'dizzy' };
  }

  // 5. Drag Throw & Wall Bounce Playfulness
  onThrowLaunched(speed = 0) {
    this.afkStage = 0;
    if (speed >= 20) {
      return this.playSequence([{ shape: 'shock', ms: 1300, burst: true, stage: 'playful' }], { priority: 3, tag: 'throw' });
    }
    return false;
  }

  onWallBounce(impactSpeed = 0) {
    this.afkStage = 0;
    if (impactSpeed >= 18) {
      this.temper = clamp(this.temper + 0.15, 0, 1);
      return this.playSequence(
        [
          { shape: 'dizzy', ms: 2400, burst: true, stage: 'playful' },
          { shape: 'sweat', ms: 1900, stage: 'awake' },
        ],
        { priority: 3, tag: 'bounce_hard' }
      );
    }
    this.affinity = clamp(this.affinity + 0.03, 0, 1);
    return this.playSequence(
      [
        { shape: 'laugh', ms: 2200, burst: true, stage: 'playful' },
        { shape: 'wink', ms: 1500, stage: 'awake' },
      ],
      { priority: 3, tag: 'bounce_fun' }
    );
  }

  // 6. Startled (Sudden fast mouse dash or abrupt wake from sleep!)
  onStartled() {
    const wasSleeping = this.stage === 'sleeping' || this.afkStage >= 2 || ['sleepy', 'moon', 'yawn'].includes(this.currentShape);
    this.afkStage = 0;
    if (wasSleeping) {
      this.energy = clamp(this.energy + 0.25, 0, 1);
      return this.playSequence(
        [
          { shape: 'shock', ms: 950, burst: true, stage: 'awake' },
          { shape: 'uwu_gaze', ms: 3400, stage: 'curious' },
          { shape: 'smile', ms: 1800, stage: 'awake' },
        ],
        { priority: 3, tag: 'wake_startle' }
      );
    }
    if (this.currentShape !== 'sphere' || this.seqPriority > 2) return false;
    return this.playSequence(
      [
        { shape: 'shock', ms: 850, burst: true, stage: 'curious' },
        { shape: 'peek_cursor', ms: 2400, stage: 'curious' },
      ],
      { priority: 3, tag: 'cursor_startle' }
    );
  }

  // 7. User Returned After Being AFK (>= 3 min)
  onUserReturned() {
    if (this.afkStage <= 0) return false;
    const wasDeep = this.afkStage >= 2;
    this.afkStage = 0;
    this.energy = clamp(this.energy + 0.35, 0, 1);
    if (wasDeep) {
      return this.playSequence(
        [
          { shape: 'shock', ms: 850, burst: true, stage: 'awake' },
          { shape: 'uwu_gaze', ms: 3600, stage: 'playful' },
          { shape: 'smile', ms: 1800, stage: 'awake' },
        ],
        { priority: 3, tag: 'afk_return' }
      );
    }
    return this.playSequence(
      [
        { shape: 'uwu_gaze', ms: 3200, burst: true, stage: 'playful' },
        { shape: 'wink', ms: 1600, stage: 'awake' },
      ],
      { priority: 3, tag: 'afk_return' }
    );
  }

  // 8. Smooth 4-Stage AFK Sleep Cycle + Contextual Work Rhythm (called every 10s when idle)
  onHeartbeatTick({ idleMs = 0, activeMin = 0, appHint = '', persona = 'bua', hour = new Date().getHours(), now = Date.now() } = {}) {
    // Natural emotional decay & biological energy drift
    this.temper = clamp(this.temper - 0.04, 0, 1);
    if (idleMs > 90000) {
      this.energy = clamp(this.energy + 0.02, 0, 1);
    } else if (activeMin > 45 || hour >= 23 || hour < 5) {
      this.energy = clamp(this.energy - 0.015, 0.18, 1);
    }

    // --- 4-Stage Sleep Progression ---
    if (idleMs >= 15 * 60000 || (idleMs >= 6 * 60000 && (hour >= 23 || hour < 5))) {
      if (this.afkStage < 4) {
        this.afkStage = 4;
        this.playSequence([{ shape: 'moon', hold: true, stage: 'sleeping', holdPriority: 2 }], { priority: 2, tag: 'afk_moon' });
      }
      return;
    }
    if (idleMs >= 6 * 60000) {
      if (this.afkStage < 3) {
        this.afkStage = 3;
        this.playSequence([{ shape: 'sleepy', hold: true, stage: 'sleeping', holdPriority: 2 }], { priority: 2, tag: 'afk_sleep' });
      }
      return;
    }
    if (idleMs >= 4 * 60000) {
      if (this.afkStage < 2) {
        this.afkStage = 2;
        this.playSequence([{ shape: 'yawn', ms: 4600, stage: 'drowsy' }], { priority: 2, tag: 'afk_yawn' });
      }
      return;
    }
    if (idleMs >= 2.5 * 60000) {
      if (this.afkStage < 1) {
        this.afkStage = 1;
        this.playSequence([{ shape: 'peek_cursor', ms: 4500, stage: 'curious' }], { priority: 2, tag: 'afk_look' });
      }
      return;
    }

    // User is active again!
    if (this.afkStage > 0) {
      this.onUserReturned();
      return;
    }

    // --- Contextual Work & Companion Micro-Pulses (every 42–65s, never random spam!) ---
    if (this.currentShape !== 'sphere' || this.seqPriority > 1) return;
    if (now - this.lastWorkPulseAt < 46000) return;
    this.lastWorkPulseAt = now;

    // Tired / late-night visual empathy cue
    if ((hour >= 23 || hour < 4 || activeMin >= 46) && Math.random() < 0.45) {
      this.playSequence(
        [
          { shape: 'yawn', ms: 3400, stage: 'drowsy' },
          { shape: 'coffee', ms: 3000, stage: 'awake' },
        ],
        { priority: 1, tag: 'tired_cue' }
      );
      return;
    }

    // CAD / 3D Architecture Flow
    if (['AutoCAD', 'SketchUp', 'Rhino', 'Revit', 'Blender'].includes(appHint)) {
      const steps =
        Math.random() < 0.55
          ? [{ shape: 'compass', ms: 4200, stage: 'focused' }, { shape: 'peek_cursor', ms: 3200, stage: 'curious' }]
          : [{ shape: 'peek_cursor', ms: 4400, stage: 'curious' }];
      this.playSequence(steps, { priority: 1, tag: 'work_cad' });
      return;
    }

    // Coding Flow
    if (appHint === 'VS Code') {
      const steps =
        Math.random() < 0.5
          ? [{ shape: 'calculating', ms: 3800, stage: 'focused' }, { shape: 'peek_cursor', ms: 3000, stage: 'curious' }]
          : [{ shape: 'peek_cursor', ms: 4200, stage: 'curious' }];
      this.playSequence(steps, { priority: 1, tag: 'work_code' });
      return;
    }

    // General companion bond pulse (cursor gaze, shy peek, or persona mood)
    const roll = Math.random();
    if (roll < 0.48) {
      this.playSequence([{ shape: 'peek_cursor', ms: 4600, stage: 'curious' }], { priority: 1, tag: 'bond_peek' });
    } else if (roll < 0.76) {
      this.playSequence([{ shape: this.affinity >= 0.65 ? 'cat' : 'shy_peek', ms: 4400, stage: 'curious' }], { priority: 1, tag: 'bond_shy' });
    } else {
      const moodByPersona = { bua: 'smirk', jarvis: 'proud', chill: 'smile', tsundere: 'shy_peek', thangthan: 'proud', genz: 'wink' };
      this.playSequence([{ shape: moodByPersona[persona] || 'wink', ms: 3800, stage: 'awake' }], { priority: 1, tag: 'bond_persona' });
    }
  }

  // 9. AI Brain Lifecycle Choreography
  onAiStart(kind = 'chat') {
    this.afkStage = 0;
    if (kind === 'vision') {
      return this.playSequence([{ shape: 'scanning', hold: true, burst: true, stage: 'busy', holdPriority: 5 }], { priority: 5, tag: 'ai_vision' });
    }
    if (kind === 'image') {
      return this.playSequence(
        [
          { shape: 'thinking', ms: 2400, burst: true, stage: 'busy' },
          { shape: 'painting', hold: true, burst: true, stage: 'busy', holdPriority: 5 },
        ],
        { priority: 5, tag: 'ai_image' }
      );
    }
    if (kind === 'calc') {
      return this.playSequence(
        [
          { shape: 'calculating', ms: 16000, burst: false, stage: 'busy' },
          { shape: 'overthink', hold: true, burst: false, stage: 'busy', holdPriority: 5 },
        ],
        { priority: 5, tag: 'ai_calc' }
      );
    }
    return this.playSequence(
      [
        { shape: 'thinking', ms: 15000, burst: false, stage: 'busy' },
        { shape: 'overthink', hold: true, burst: false, stage: 'busy', holdPriority: 5 },
      ],
      { priority: 5, tag: 'ai_chat' }
    );
  }

  onAiComplete(endShape = 'smile', { ok = true } = {}) {
    this.afkStage = 0;
    if (ok) this.affinity = clamp(this.affinity + 0.03, 0, 1);
    const safe = CURATED_SET.has(endShape) ? endShape : (ok ? 'smile' : 'alert');
    const steps = [{ shape: safe, ms: ok ? 4800 : 3200, burst: true, stage: 'awake' }];
    if (ok && ['idea', 'compass', 'calculating', 'spark', 'scanning'].includes(safe)) {
      steps.push({ shape: 'smile', ms: 1600, stage: 'awake' });
    } else if (safe === 'cry') {
      steps.push({ shape: 'love', ms: 2400, stage: 'playful' });
    } else if (safe === 'angry') {
      steps.push({ shape: 'shy_peek', ms: 2000, stage: 'curious' });
    }
    return this.playSequence(steps, { priority: 5, tag: 'ai_done' });
  }

  // 10. 0.3s Instant Translation (Alt+Q) & File Drop Choreography
  onFastTranslate() {
    this.afkStage = 0;
    return this.playSequence(
      [
        { shape: 'scanning', ms: 320, burst: true, stage: 'busy' },
        { shape: 'spark', ms: 3000, burst: true, stage: 'awake' },
        { shape: 'wink', ms: 1400, stage: 'awake' },
      ],
      { priority: 5, tag: 'fast_translate' }
    );
  }

  onFileDropped() {
    this.afkStage = 0;
    return this.playSequence(
      [
        { shape: 'spark', ms: 1600, burst: true, stage: 'awake' },
        { shape: 'idea', ms: 2200, stage: 'curious' },
      ],
      { priority: 5, tag: 'file_drop' }
    );
  }

  // 11. Proactive Message Choreography (links main mood with gentle wind-down!)
  onProactive(kind, state) {
    const safe = CURATED_SET.has(state) ? state : 'coffee';
    if (kind === 'morning') {
      return this.playSequence([{ shape: 'sun', ms: 4600, burst: true }, { shape: 'smile', ms: 2600 }], { priority: 4, tag: 'pro_morning' });
    }
    if (kind === 'eye_50m') {
      return this.playSequence([{ shape: 'yawn', ms: 4200, burst: true }, { shape: 'coffee', ms: 3200 }], { priority: 4, tag: 'pro_eye' });
    }
    if (kind === 'late_night') {
      return this.playSequence([{ shape: 'yawn', ms: 3400, burst: true }, { shape: 'sleepy', ms: 4200 }], { priority: 4, tag: 'pro_late' });
    }
    if (kind === 'comeback_afk') {
      return this.playSequence([{ shape: 'uwu_gaze', ms: 4000, burst: true }, { shape: 'smile', ms: 2400 }], { priority: 4, tag: 'pro_back' });
    }
    return this.playSequence([{ shape: safe, ms: 6500, burst: true }], { priority: 4, tag: `pro_${kind || 'msg'}` });
  }

  // 12. Post-Match Gaming & League of Legends Celebration Arc!
  onPostMatch({ gameName = '', outcome = null, lolStats = null, champShape = 'lol_mastery' } = {}) {
    this.afkStage = 0;
    const isLol = /league of legends/i.test(gameName);
    if (lolStats?.multikillMax >= 3 && outcome !== 'loss') {
      this.affinity = clamp(this.affinity + 0.1, 0, 1);
      return this.playSequence(
        [
          { shape: 'lol_penta', ms: 3600, burst: true, stage: 'playful' },
          { shape: 'lol_mastery', ms: 3400, burst: true, stage: 'playful' },
          { shape: 'trophy', ms: 3800, stage: 'playful' },
          { shape: 'proud', ms: 2400, stage: 'awake' },
        ],
        { priority: 5, tag: 'match_penta' }
      );
    }
    if (outcome === 'win') {
      this.affinity = clamp(this.affinity + 0.08, 0, 1);
      const steps = isLol
        ? [
            { shape: CURATED_SET.has(champShape) ? champShape : 'lol_mastery', ms: 3600, burst: true, stage: 'playful' },
            { shape: 'trophy', ms: 3800, burst: true, stage: 'playful' },
            { shape: 'proud', ms: 2400, stage: 'awake' },
          ]
        : [
            { shape: 'trophy', ms: 4200, burst: true, stage: 'playful' },
            { shape: 'proud', ms: 2600, stage: 'awake' },
          ];
      return this.playSequence(steps, { priority: 5, tag: 'match_win' });
    }
    if (outcome === 'loss') {
      const fed = isLol && (lolStats?.deaths || 0) >= 6;
      const steps = fed
        ? [
            { shape: 'lol_ping', ms: 2200, burst: true, stage: 'playful' },
            { shape: 'lol_defeat', ms: 4600, burst: true, stage: 'awake' },
            { shape: 'love', ms: 3400, stage: 'playful' },
          ]
        : [
            { shape: 'lol_defeat', ms: 4800, burst: true, stage: 'awake' },
            { shape: 'cry', ms: 2400, stage: 'awake' },
            { shape: 'love', ms: 3400, stage: 'playful' },
          ];
      return this.playSequence(steps, { priority: 5, tag: 'match_loss' });
    }
    return this.playSequence(
      [
        { shape: isLol ? (CURATED_SET.has(champShape) ? champShape : 'lol_mastery') : 'gaming', ms: 3800, burst: true, stage: 'awake' },
        { shape: 'smile', ms: 2200, stage: 'awake' },
      ],
      { priority: 5, tag: 'match_done' }
    );
  }
}

module.exports = {
  LifeEngine,
  CURATED_SHAPE_IDS,
  CURATED_SET,
};
