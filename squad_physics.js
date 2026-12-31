/* PATEEEZ Squad — 30Hz Living Swarm Physics, Mass-Weighted Billiards, Active-Work Avoidance & Playful Fly-Bys
 * Pure zero-dependency physics engine shared across Prime + Companions (Zero NaN, Multi-Monitor & Single-Monitor Safe).
 */

function clamp(v, min, max) {
  const lo = Number.isFinite(min) ? min : 0;
  const hi = Number.isFinite(max) ? max : lo;
  if (lo > hi) return (lo + hi) * 0.5;
  const n = Number(v);
  if (!Number.isFinite(n)) return (lo + hi) * 0.5;
  return Math.max(lo, Math.min(hi, n));
}

function easeInOutQuad(t) {
  const k = clamp(t, 0, 1);
  return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
}

function rectContainsPt(r, x, y, pad = 0) {
  if (!r) return false;
  return x >= r.x - pad && x <= r.x + r.width + pad && y >= r.y - pad && y <= r.y + r.height + pad;
}

// Liang-Barsky exact line-segment vs AABB intersection test (prevents diagonal flight paths crossing a blocked game monitor!)
function segmentIntersectsRect(x0, y0, x1, y1, r, pad = 0) {
  if (!r) return false;
  const minX = r.x - pad;
  const maxX = r.x + r.width + pad;
  const minY = r.y - pad;
  const maxY = r.y + r.height + pad;
  const dx = x1 - x0;
  const dy = y1 - y0;
  let t0 = 0;
  let t1 = 1;
  const p = [-dx, dx, -dy, dy];
  const q = [x0 - minX, maxX - x0, y0 - minY, maxY - y0];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-8) {
      if (q[i] < 0) return false;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

class SquadPhysics {
  constructor() {
    this.bodies = new Map(); // id -> body state
    this.lastCollisionPairAt = new Map();
    this.nextSocialAt = Date.now() + 42000;
    this.nextFlyByAt = Date.now() + 125000;
    this.trickCycleIdx = 0;
    this.lastGlobalInteractAt = Date.now();
  }

  has(id) {
    return this.bodies.has(id);
  }

  get(id) {
    return this.bodies.get(id) || null;
  }

  all() {
    return Array.from(this.bodies.values());
  }

  setDormant(id, dormant) {
    const b = this.bodies.get(id);
    if (!b || b.isPrimary) return;
    b.dormant = Boolean(dormant);
    if (b.dormant) {
      b.vx = 0;
      b.vy = 0;
      b.thrown = false;
      b.flyBy = null;
      b.orbit = null;
      b.gravDrop = null;
      b.train = null;
      b.fissionFlight = null;
    }
  }

  startFissionFlight(id, { mode = 'split', sx, sy, ex, ey, dur = 620, holdMs = 18000 } = {}) {
    const b = this.bodies.get(id);
    if (!b || b.isPrimary) return null;
    const now = Date.now();
    b.dormant = false;
    b.docked = false;
    b.thrown = false;
    b.flyBy = null;
    b.orbit = null;
    b.gravDrop = null;
    b.train = null;
    const startX = Number.isFinite(sx) ? sx : b.x;
    const startY = Number.isFinite(sy) ? sy : b.y;
    b.x = startX;
    b.y = startY;
    b.tx = Number.isFinite(ex) ? ex : startX;
    b.ty = Number.isFinite(ey) ? ey : startY;
    b.vx = 0;
    b.vy = 0;
    b.fissionFlight = {
      mode,
      startAt: now,
      dur: Math.max(260, Number(dur) || 620),
      sx: startX,
      sy: startY,
      ex: b.tx,
      ey: b.ty,
      holdMs: Math.max(3000, Number(holdMs) || 18000),
    };
    b.speechHoldUntil = now + (mode === 'split' ? b.fissionFlight.holdMs : b.fissionFlight.dur + 200);
    return b.fissionFlight;
  }

  resolveZonePoint(zone, wa, r = 52, slotIdx = 0, homeRx = null, homeRy = null) {
    const area = wa || { x: 0, y: 0, width: 1920, height: 1040 };
    const padX = Math.max(58, r + 14);
    const padY = Math.max(60, r + 16);
    const step = Math.max(82, Math.round(r * 1.65));

    if (zone === 'custom' && Number.isFinite(Number(homeRx)) && Number.isFinite(Number(homeRy))) {
      return {
        x: clamp(Math.round(area.x + area.width * Number(homeRx)), area.x + padX, area.x + area.width - padX),
        y: clamp(Math.round(area.y + area.height * Number(homeRy)), area.y + padY, area.y + area.height - padY),
      };
    }

    const leftX = area.x + padX;
    const midX = area.x + Math.round(area.width * 0.5);
    const rightX = area.x + area.width - padX;
    const topY = area.y + padY;
    const midY = area.y + Math.round(area.height * 0.48);
    const botY = area.y + area.height - padY;

    const map = {
      'top-left': { x: leftX, y: topY + slotIdx * step },
      'top-center': { x: midX + (slotIdx % 2 === 0 ? 1 : -1) * Math.ceil(slotIdx / 2) * step, y: topY },
      'top-right': { x: rightX, y: topY + slotIdx * step },
      'mid-left': { x: leftX, y: midY + (slotIdx % 2 === 0 ? -1 : 1) * Math.ceil(slotIdx / 2) * step },
      'mid-right': { x: rightX, y: midY + (slotIdx % 2 === 0 ? -1 : 1) * Math.ceil(slotIdx / 2) * step },
      'bottom-left': { x: leftX, y: botY - slotIdx * step },
      'bottom-center': { x: midX + (slotIdx % 2 === 0 ? 1 : -1) * Math.ceil(slotIdx / 2) * step, y: botY },
      'bottom-right': { x: rightX, y: botY - slotIdx * step },
    };
    const pt = map[zone] || map['bottom-right'];
    return {
      x: clamp(Math.round(pt.x), area.x + padX, area.x + area.width - padX),
      y: clamp(Math.round(pt.y), area.y + padY, area.y + area.height - padY),
    };
  }

  syncActiveBots(activeBots, workArea) {
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    const activeIds = new Set(activeBots.map((b) => b.id));
    for (const id of Array.from(this.bodies.keys())) {
      if (!activeIds.has(id)) this.bodies.delete(id);
    }

    const zoneCounts = {};
    activeBots.forEach((bot, idx) => {
      const sc = clamp(Number(bot.scale) || (bot.isPrimary ? 1.0 : 0.85), 0.55, 1.50);
      const r = Math.round(54 * sc);
      const mass = Math.max(0.30, Number((sc * sc).toFixed(3)));
      const zone = bot.homeZone || 'auto';
      const slot = zoneCounts[zone] || 0;
      zoneCounts[zone] = slot + 1;

      const existing = this.bodies.get(bot.id);
      if (existing) {
        const zoneChanged =
          existing.homeZone !== zone ||
          existing.homeRx !== (bot.homeRx ?? null) ||
          existing.homeRy !== (bot.homeRy ?? null);
        existing.r = r;
        existing.scale = sc;
        existing.mass = mass;
        existing.isPrimary = Boolean(bot.isPrimary);
        existing.talkLevel = bot.talkLevel || 'normal';
        existing.homeZone = zone;
        existing.homeRx = bot.homeRx ?? null;
        existing.homeRy = bot.homeRy ?? null;
        existing.zoneSlot = slot;
        if (zoneChanged && zone !== 'auto' && !existing.dragging) {
          const hp = this.resolveZonePoint(zone, wa, r, slot, existing.homeRx, existing.homeRy);
          existing.tx = hp.x;
          existing.ty = hp.y;
          existing.docked = false;
          existing.flyBy = null;
          existing.fastFlyUntil = Date.now() + 1300;
        }
        return;
      }

      const initPt =
        zone !== 'auto'
          ? this.resolveZonePoint(zone, wa, r, slot, bot.homeRx, bot.homeRy)
          : {
              x: wa.x + wa.width - (bot.isPrimary ? 78 : 74),
              y: clamp(wa.y + wa.height - 110 - idx * 124, wa.y + 92, wa.y + wa.height - 92),
            };
      const startX = bot.isPrimary ? initPt.x : wa.x + wa.width + 44;

      this.bodies.set(bot.id, {
        id: bot.id,
        isPrimary: Boolean(bot.isPrimary),
        talkLevel: bot.talkLevel || 'normal',
        homeZone: zone,
        homeRx: bot.homeRx ?? null,
        homeRy: bot.homeRy ?? null,
        zoneSlot: slot,
        x: startX,
        y: initPt.y,
        tx: initPt.x,
        ty: initPt.y,
        vx: 0,
        vy: 0,
        spinVel: 0,
        r,
        scale: sc,
        mass,
        hoverPhase: (idx * 1.9 + Math.random() * 2.5) % (Math.PI * 2),
        dragging: false,
        thrown: false,
        docked: false,
        flyBy: null,
        orbit: null,
        gravDrop: null,
        train: null,
        tired: false,
        yieldUntil: 0,
        fastFlyUntil: Date.now() + 1400,
        speechHoldUntil: 0,
        nextRoamAt: Date.now() + 24000 + idx * 9000,
        lastInteractAt: Date.now(),
        lastDodgeAt: 0,
        lastWakeAt: 0,
        shape: 'sphere',
      });
    });
  }

  setPrimaryPosition(x, y, tx, ty, vx = 0, vy = 0, flags = {}) {
    const b = this.bodies.get('pateeez-prime');
    if (!b) return;
    if (Number.isFinite(x)) b.x = x;
    if (Number.isFinite(y)) b.y = y;
    if (Number.isFinite(tx)) b.tx = tx;
    if (Number.isFinite(ty)) b.ty = ty;
    if (Number.isFinite(vx)) b.vx = vx;
    if (Number.isFinite(vy)) b.vy = vy;
    if (typeof flags.dragging === 'boolean') b.dragging = flags.dragging;
    if (typeof flags.thrown === 'boolean') b.thrown = flags.thrown;
    if (typeof flags.docked === 'boolean') b.docked = flags.docked;
    if (typeof flags.speechHoldUntil === 'number') b.speechHoldUntil = flags.speechHoldUntil;
  }

  setBotTired(id, isTired) {
    const b = this.bodies.get(id);
    if (b) b.tired = Boolean(isTired);
  }

  _clearManeuvers(b) {
    if (!b) return;
    b.flyBy = null;
    b.orbit = null;
    b.gravDrop = null;
    b.train = null;
  }

  // Binary Orbital Waltz: 2 bots dance in a smooth gravitational orbit on a safe margin!
  triggerBinaryOrbit(workArea, now = Date.now(), { force = false } = {}) {
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    const eligible = this.all().filter((b) => !b.dragging && (force || (!b.thrown && !b.tired && now >= (b.speechHoldUntil || 0))));
    if (eligible.length < 1) return null;
    const a = eligible[0];
    const b = eligible[1] || null;
    const cx = clamp(a.x > wa.x + wa.width * 0.5 ? wa.x + wa.width - 148 : wa.x + 148, wa.x + 140, wa.x + wa.width - 140);
    const cy = clamp(wa.y + Math.round(wa.height * 0.46), wa.y + 150, wa.y + wa.height - 150);
    const dur = 4600;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const baseR = b ? Math.max(76, Math.round((a.r + b.r) * 0.72)) : 64;

    this._clearManeuvers(a);
    a.docked = false;
    a.thrown = false;
    a.orbit = { startAt: now, dur, cx, cy, radius: baseR, ang0: Math.atan2(a.y - cy, a.x - cx), omega: dir * 2.9 };
    if (b) {
      this._clearManeuvers(b);
      b.docked = false;
      b.thrown = false;
      b.orbit = { startAt: now, dur, cx, cy, radius: baseR, ang0: a.orbit.ang0 + Math.PI, omega: dir * 2.9 };
    }
    this.nextFlyByAt = now + 130000 + Math.random() * 85000;
    return { aId: a.id, bId: b ? b.id : null, cx, cy };
  }

  // Gravity Drop & Trampoline Floor Bounce: sudden downward gravity -> 3 elastic hops -> float back up!
  triggerGravityBounce(workArea, now = Date.now()) {
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    const eligible = this.all().filter((b) => !b.dragging && now >= (b.speechHoldUntil || 0));
    if (!eligible.length) return null;
    eligible.forEach((b, idx) => {
      this._clearManeuvers(b);
      b.docked = false;
      b.thrown = false;
      if (b.y > wa.y + wa.height - 230) {
        b.y = clamp(wa.y + Math.round(wa.height * 0.34) + idx * 36, wa.y + 92, wa.y + wa.height - 260);
      }
      b.vx = (idx % 2 === 0 ? -1 : 1) * (2.6 + Math.random() * 2.8);
      b.vy = -5.5 - idx * 1.4;
      b.gravDrop = { startAt: now, bounces: 0, maxBounces: 3, g: 1.25, floorY: wa.y + wa.height - Math.max(52, b.r + 10) };
    });
    return { ids: eligible.map((b) => b.id) };
  }

  // Perimeter Comet-Tail Follow Train: bots swoop in a linked sinusoidal ribbon along the safe right edge!
  triggerFollowTrain(workArea, now = Date.now(), { force = false } = {}) {
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    const eligible = this.all().filter((b) => !b.dragging && (force || (!b.thrown && !b.tired && now >= (b.speechHoldUntil || 0))));
    if (!eligible.length) return null;
    const dur = 3200;
    const goDown = eligible[0].y < wa.y + wa.height * 0.5;
    const edgeX = wa.x + wa.width - Math.max(84, eligible[0].r + 22);
    const yStart = goDown ? wa.y + 105 : wa.y + wa.height - 105;
    const yEnd = goDown ? wa.y + wa.height - 115 : wa.y + 115;

    eligible.forEach((b, idx) => {
      this._clearManeuvers(b);
      b.docked = false;
      b.thrown = false;
      b.train = {
        startAt: now + idx * 240,
        dur,
        edgeX,
        yStart,
        yEnd,
        waveAmp: 46 + idx * 8,
        idx,
      };
    });
    this.nextFlyByAt = now + 135000 + Math.random() * 85000;
    return { ids: eligible.map((b) => b.id) };
  }

  // Cosmic Fireworks Scatter Burst: bots explode outward from center, ricochet off edges, then regroup!
  triggerScatterBurst(workArea, now = Date.now()) {
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    const eligible = this.all().filter((b) => !b.dragging);
    if (!eligible.length) return null;
    const cx = eligible.reduce((s, b) => s + b.x, 0) / eligible.length;
    const cy = eligible.reduce((s, b) => s + b.y, 0) / eligible.length;
    eligible.forEach((b, idx) => {
      this._clearManeuvers(b);
      b.docked = false;
      const ang = eligible.length === 1
        ? (Math.random() * Math.PI * 2)
        : Math.atan2(b.y - cy, b.x - cx) + (idx * 0.35 - 0.15);
      const spd = 22 + Math.random() * 8;
      b.vx = Math.cos(ang) * spd;
      b.vy = Math.sin(ang) * spd;
      b.spinVel = (idx % 2 === 0 ? 1 : -1) * 0.42;
      b.thrown = true;
      b.lastInteractAt = now;
    });
    return { ids: eligible.map((b) => b.id) };
  }

  // Immediately glide a bot to a user-selected screen zone (used by live Position Picker!)
  previewHomeZone(id, zone, wa, homeRx = null, homeRy = null) {
    const b = this.bodies.get(id);
    if (!b) return null;
    b.homeZone = zone || 'auto';
    b.homeRx = homeRx;
    b.homeRy = homeRy;
    b.docked = false;
    b.thrown = false;
    this._clearManeuvers(b);
    if (b.homeZone !== 'auto') {
      const pt = this.resolveZonePoint(b.homeZone, wa, b.r, b.zoneSlot || 0, homeRx, homeRy);
      b.tx = pt.x;
      b.ty = pt.y;
    } else {
      this.pickSafeEdgeTarget(b, null, wa);
    }
    b.fastFlyUntil = Date.now() + 1350;
    b.lastInteractAt = Date.now();
    return { x: b.tx, y: b.ty };
  }

  // Approach closer to user's side when actively speaking (Exception #1 to avoidWorkArea!)
  approachForSpeech(id, cursorPt, workArea, holdMs = 14000) {
    const b = this.bodies.get(id);
    if (!b || b.dragging) return null;
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    const pt = cursorPt || { x: wa.x + wa.width * 0.5, y: wa.y + wa.height * 0.5 };
    const spaceRight = wa.x + wa.width - pt.x;
    const sideOffset = spaceRight > 260 ? 155 : -155;
    const yOffset = pt.y - wa.y > 240 ? -24 : 74;
    b.docked = false;
    b.thrown = false;
    this._clearManeuvers(b);
    b.tx = clamp(Math.round(pt.x + sideOffset), wa.x + b.r + 36, wa.x + wa.width - b.r - 36);
    b.ty = clamp(Math.round(pt.y + yOffset), wa.y + b.r + 36, wa.y + wa.height - b.r - 36);
    b.fastFlyUntil = Date.now() + 1600;
    b.speechHoldUntil = Date.now() + Math.max(4500, holdMs);
    b.lastInteractAt = Date.now();
    return { x: b.tx, y: b.ty };
  }

  // Occasional playful curved fly-by across upper screen sky without obstructing work (Exception #2!)
  triggerFlyBy(workArea, now = Date.now(), preferredId = null) {
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    const eligible = this.all().filter((b) => !b.dragging && !b.thrown && !b.flyBy && now >= (b.speechHoldUntil || 0));
    if (!eligible.length) return null;
    const lead = (preferredId && eligible.find((b) => b.id === preferredId)) || eligible[Math.floor(Math.random() * eligible.length)];
    const startLeft = lead.x < wa.x + wa.width * 0.5;
    const endX = startLeft ? wa.x + wa.width - Math.max(70, lead.r + 16) : wa.x + Math.max(70, lead.r + 16);
    const endY = clamp(wa.y + Math.round(wa.height * (0.16 + Math.random() * 0.42)), wa.y + 92, wa.y + wa.height - 96);
    const arcY = clamp(wa.y + Math.round(wa.height * (0.07 + Math.random() * 0.10)), wa.y + 64, wa.y + Math.round(wa.height * 0.22));
    const dur = 1650 + Math.round(Math.random() * 350);

    lead.docked = false;
    lead.thrown = false;
    lead.flyBy = {
      startAt: now,
      dur,
      p0: { x: lead.x, y: lead.y },
      pc: { x: (lead.x + endX) * 0.5, y: arcY },
      p1: { x: endX, y: endY },
    };
    lead.tx = endX;
    lead.ty = endY;

    // 50% chance a second buddy playfully chases in a tight gravitational slingshot trail!
    let buddy = null;
    const others = eligible.filter((b) => b.id !== lead.id);
    if (others.length && Math.random() < 0.55) {
      buddy = others[Math.floor(Math.random() * others.length)];
      buddy.docked = false;
      buddy.thrown = false;
      const bEndY = clamp(endY + (endY > wa.y + wa.height * 0.5 ? -105 : 105), wa.y + 92, wa.y + wa.height - 96);
      buddy.flyBy = {
        startAt: now + 220,
        dur: dur + 160,
        p0: { x: buddy.x, y: buddy.y },
        pc: { x: (buddy.x + endX) * 0.5, y: arcY + 46 },
        p1: { x: endX, y: bEndY },
      };
      buddy.tx = endX;
      buddy.ty = bEndY;
    }

    this.nextFlyByAt = now + 150000 + Math.random() * 95000;
    return { leadId: lead.id, buddyId: buddy ? buddy.id : null };
  }

  handleDrag(id, data, virtualBounds) {
    const b = this.bodies.get(id);
    if (!b || !data || typeof data !== 'object') return;
    const vb = virtualBounds || { x: 0, y: 0, width: 1920, height: 1040 };
    b.dragging = Boolean(data.dragging);
    b.lastInteractAt = Date.now();
    this.lastGlobalInteractAt = Date.now();
    if (b.dragging) {
      b.thrown = false;
      b.docked = false;
      this._clearManeuvers(b);
      if (Number.isFinite(data.screenX) && Number.isFinite(data.screenY)) {
        const pad = Math.min(b.r + 18, 96);
        b.x = clamp(data.screenX, vb.x + pad, vb.x + vb.width - pad);
        b.y = clamp(data.screenY, vb.y + pad, vb.y + vb.height - pad);
        b.tx = b.x;
        b.ty = b.y;
        b.vx = Number.isFinite(data.vx) ? clamp(data.vx, -42, 42) : 0;
        b.vy = Number.isFinite(data.vy) ? clamp(data.vy, -42, 42) : 0;
      }
    } else {
      const vx = Number.isFinite(Number(data.vx)) ? clamp(Number(data.vx), -42, 42) : 0;
      const vy = Number.isFinite(Number(data.vy)) ? clamp(Number(data.vy), -42, 42) : 0;
      const spd = Math.hypot(vx, vy);
      if (spd > 3.0) {
        b.thrown = true;
        b.vx = vx;
        b.vy = vy;
        b.spinVel = clamp((vx - vy) * 0.015, -0.45, 0.45);
      } else {
        b.vx = 0;
        b.vy = 0;
        b.tx = b.x;
        b.ty = b.y;
      }
    }
  }

  // Trigger a fun mass-weighted billiard-throw test between two active bots
  triggerDemoCollision(workArea) {
    const list = this.all();
    if (list.length < 2) return null;
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    const a = list[0];
    const b = list[1];
    a.docked = false;
    b.docked = false;
    a.flyBy = null;
    b.flyBy = null;
    b.x = clamp(b.x, wa.x + wa.width - 280, wa.x + wa.width - 100);
    b.y = clamp(b.y, wa.y + 180, wa.y + wa.height - 180);
    b.tx = b.x;
    b.ty = b.y;
    b.vx = 0;
    b.vy = 0;
    a.x = clamp(b.x - 210, wa.x + 120, wa.x + wa.width - 120);
    a.y = b.y - 10;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    a.thrown = true;
    a.vx = (dx / d) * 30;
    a.vy = (dy / d) * 30;
    return { strikerId: a.id, victimId: b.id };
  }

  triggerPetJealousy(pettedId, workArea) {
    const petted = this.bodies.get(pettedId);
    if (!petted) return null;
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    let closest = null;
    let bestDist = Infinity;
    for (const b of this.bodies.values()) {
      if (b.id === pettedId || b.dragging) continue;
      const d = Math.hypot(b.x - petted.x, b.y - petted.y);
      if (d < bestDist) {
        bestDist = d;
        closest = b;
      }
    }
    if (!closest) return null;
    closest.docked = false;
    closest.thrown = false;
    closest.flyBy = null;
    const sideY = petted.y > wa.y + wa.height * 0.5 ? -96 : 96;
    closest.tx = clamp(petted.x - 58, wa.x + 86, wa.x + wa.width - 86);
    closest.ty = clamp(petted.y + sideY, wa.y + 86, wa.y + wa.height - 86);
    closest.fastFlyUntil = Date.now() + 1400;
    closest.lastInteractAt = Date.now();
    return { pettedId, jealousId: closest.id };
  }

  huddleNearSpeaker(speakerId, workArea) {
    const sp = this.bodies.get(speakerId);
    if (!sp || sp.dormant || sp.fissionFlight) return;
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    let slot = 0;
    for (const b of this.bodies.values()) {
      if (b.id === speakerId || b.dormant || b.fissionFlight || b.dragging || b.thrown || b.flyBy) continue;
      slot += 1;
      const dir = slot % 2 === 1 ? -1 : 1;
      const offsetY = dir * (Math.max(185, sp.r + b.r + 86) + Math.floor((slot - 1) / 2) * 145);
      b.docked = false;
      b.tx = clamp(sp.x + (slot % 2 === 0 ? -18 : 14), wa.x + 86, wa.x + wa.width - 86);
      b.ty = clamp(sp.y + offsetY, wa.y + 86, wa.y + wa.height - 86);
      b.fastFlyUntil = Date.now() + 1200;
    }
  }

  forceEdgeFormation(workArea) {
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    const list = this.all();
    const maxR = list.reduce((m, b) => Math.max(m, b.r || 48), 48);
    const spacing = Math.max(76, Math.round(maxR * 1.48));
    const totalH = Math.max(0, (list.length - 1) * spacing);
    const startY = clamp(Math.round(wa.y + wa.height * 0.52 - totalH / 2), wa.y + 100, wa.y + wa.height - 100 - totalH);
    list.forEach((b, idx) => {
      if (b.dragging) return;
      b.thrown = false;
      b.flyBy = null;
      b.docked = true;
      b.tx = wa.x + wa.width - 14;
      b.ty = clamp(startY + idx * spacing, wa.y + 92, wa.y + wa.height - 92);
      b.fastFlyUntil = Date.now() + 1100;
    });
  }

  // Evacuate any orbs currently inside a blocked display (e.g. game monitor) INSTANTLY onto safe secondary monitor(s)!
  evacuateDisplay(blockedWa, safeWorkAreas = [], now = Date.now()) {
    if (!blockedWa || !Array.isArray(safeWorkAreas) || !safeWorkAreas.length) return false;
    let movedAny = false;
    const list = this.all();
    list.forEach((b, idx) => {
      if (b.dragging) return;
      const pad = Math.max(56, (b.r || 48) + 12);
      const onBlocked =
        rectContainsPt(blockedWa, b.x, b.y, pad) ||
        rectContainsPt(blockedWa, b.tx, b.ty, pad) ||
        segmentIntersectsRect(b.x, b.y, b.tx, b.ty, blockedWa, pad);
      if (!onBlocked) return;
      const dstWa = safeWorkAreas[idx % safeWorkAreas.length];
      const padX = Math.max(64, (b.r || 48) + 18);
      const padY = Math.max(64, (b.r || 48) + 18);
      // Land nicely toward the inner-center region of the safe display so it stays clearly visible while gaming
      const nearBlockedRight = dstWa.x + dstWa.width <= blockedWa.x + 40;
      const nearBlockedLeft = dstWa.x >= blockedWa.x + blockedWa.width - 40;
      const rx = nearBlockedRight ? 0.68 : nearBlockedLeft ? 0.32 : 0.62;
      const ry = clamp(0.36 + (idx % 3) * 0.16, 0.24, 0.72);
      this._clearManeuvers(b);
      b.docked = false;
      b.thrown = false;
      b.tx = clamp(Math.round(dstWa.x + dstWa.width * rx), dstWa.x + padX, dstWa.x + dstWa.width - padX);
      b.ty = clamp(Math.round(dstWa.y + dstWa.height * ry), dstWa.y + padY, dstWa.y + dstWa.height - padY);
      // Immediately clear the blocked game monitor in 1 frame (enter smoothly from the safe monitor's edge)
      if (rectContainsPt(blockedWa, b.x, b.y, pad)) {
        b.x = clamp(b.x, dstWa.x + padX, dstWa.x + dstWa.width - padX);
        b.y = clamp(b.y, dstWa.y + padY, dstWa.y + dstWa.height - padY);
        b.vx = 0;
        b.vy = 0;
      }
      b.fastFlyUntil = now + 1600;
      b.nextRoamAt = now + 16000 + idx * 5000;
      movedAny = true;
    });
    return movedAny;
  }

  // Pick a safe roaming target across ALL connected displays without EVER crossing any blocked game monitor!
  pickSafeEdgeTarget(body, cursorPt, workArea, { allWorkAreas = null, activeWorkRect = null, avoidWorkArea = true, blockedRects = null } = {}) {
    const waList = Array.isArray(allWorkAreas) && allWorkAreas.length ? allWorkAreas.filter(Boolean) : [workArea || { x: 0, y: 0, width: 1920, height: 1040 }];
    const blocked = Array.isArray(blockedRects) ? blockedRects.filter(Boolean) : [];
    const wa = workArea || waList[0];
    const padX = Math.max(58, (body.r || 48) + 12);
    const padY = Math.max(60, (body.r || 48) + 14);
    const blockPad = Math.max(52, (body.r || 48) + 10);
    const pathIsClear = (x1, y1) =>
      !blocked.some((br) => rectContainsPt(br, x1, y1, blockPad) || segmentIntersectsRect(body.x, body.y, x1, y1, br, blockPad));

    // 1. Respect explicit user-chosen home zone (except temporary cursor dodge)
    if (body.homeZone && body.homeZone !== 'auto') {
      const hp = this.resolveZonePoint(body.homeZone, wa, body.r || 48, body.zoneSlot || 0, body.homeRx, body.homeRy);
      if (pathIsClear(hp.x, hp.y)) {
        body.tx = hp.x;
        body.ty = hp.y;
        return;
      }
    }

    // 2. Multi-Monitor Free Roaming: explore ALL reachable safe monitors without cutting across any blocked game monitor!
    const candidates = [];
    if (waList.length >= 2) {
      const curWa = waList.find((d) => body.x >= d.x && body.x <= d.x + d.width && body.y >= d.y && body.y <= d.y + d.height) || wa;
      const reachableOthers = waList.filter((d) => {
        if (d === curWa) return false;
        if (!blocked.length) return true;
        const cx = d.x + d.width * 0.5;
        const cy = d.y + d.height * 0.5;
        return !blocked.some((br) => segmentIntersectsRect(body.x, body.y, cx, cy, br, blockPad));
      });
      // 68% chance to hop onto another reachable monitor so the bot roams across ALL safe screens
      const targetWa =
        reachableOthers.length && Math.random() < 0.68
          ? reachableOthers[Math.floor(Math.random() * reachableOthers.length)]
          : curWa;
      const isWorkScreen = targetWa.x === wa.x && targetWa.y === wa.y;
      const innerX = [0.14, 0.34, 0.66, 0.86];
      const innerY = [0.18, 0.44, 0.72, 0.86];
      if (!isWorkScreen || !avoidWorkArea) {
        // Free exploration across secondary monitors (edges + upper/mid spots)
        for (const rx of innerX) {
          for (const ry of innerY) {
            const cx = clamp(Math.round(targetWa.x + targetWa.width * rx), targetWa.x + padX, targetWa.x + targetWa.width - padX);
            const cy = clamp(Math.round(targetWa.y + targetWa.height * ry), targetWa.y + padY, targetWa.y + targetWa.height - padY);
            if (pathIsClear(cx, cy)) {
              candidates.push({ x: cx, y: cy, outsideBonus: 180 + (isWorkScreen ? 0 : 90) });
            }
          }
        }
      } else {
        // On the active work monitor, keep to outer perimeter so it doesn't cover work center
        const perim = [
          { x: targetWa.x + targetWa.width - padX, y: targetWa.y + padY + 18, outsideBonus: 100 },
          { x: targetWa.x + targetWa.width - padX, y: targetWa.y + Math.round(targetWa.height * 0.42), outsideBonus: 90 },
          { x: targetWa.x + targetWa.width - padX, y: targetWa.y + targetWa.height - padY - 14, outsideBonus: 100 },
          { x: targetWa.x + padX, y: targetWa.y + padY + 18, outsideBonus: 80 },
          { x: targetWa.x + padX, y: targetWa.y + targetWa.height - padY - 14, outsideBonus: 80 },
          { x: targetWa.x + Math.round(targetWa.width * 0.52), y: targetWa.y + padY + 14, outsideBonus: 70 },
        ];
        for (const c of perim) {
          if (pathIsClear(c.x, c.y)) candidates.push(c);
        }
      }
    }
    if (!candidates.length) {
      // 3. Single-Monitor Smart Margin Detection: prefer open desktop strips OUTSIDE activeWorkRect!
      if (avoidWorkArea && activeWorkRect && activeWorkRect.w >= 160 && activeWorkRect.h >= 120) {
        const rightGap = (wa.x + wa.width) - (activeWorkRect.x + activeWorkRect.w);
        const leftGap = activeWorkRect.x - wa.x;
        const botGap = (wa.y + wa.height) - (activeWorkRect.y + activeWorkRect.h);
        if (rightGap >= padX * 1.45) {
          const cx = clamp(activeWorkRect.x + activeWorkRect.w + Math.round(rightGap * 0.52), wa.x + padX, wa.x + wa.width - padX);
          candidates.push(
            { x: cx, y: wa.y + padY + 24, outsideBonus: 260 },
            { x: cx, y: wa.y + Math.round(wa.height * 0.50), outsideBonus: 260 },
            { x: cx, y: wa.y + wa.height - padY - 24, outsideBonus: 260 }
          );
        }
        if (leftGap >= padX * 1.45) {
          const cx = clamp(wa.x + Math.round(leftGap * 0.48), wa.x + padX, wa.x + wa.width - padX);
          candidates.push(
            { x: cx, y: wa.y + padY + 24, outsideBonus: 240 },
            { x: cx, y: wa.y + wa.height - padY - 24, outsideBonus: 240 }
          );
        }
        if (botGap >= padY * 1.45) {
          const cy = clamp(activeWorkRect.y + activeWorkRect.h + Math.round(botGap * 0.5), wa.y + padY, wa.y + wa.height - padY);
          candidates.push({ x: wa.x + wa.width - padX - 24, y: cy, outsideBonus: 220 });
        }
      }

      // Maximized-app fallback: perimeter rail
      candidates.push(
        { x: wa.x + wa.width - padX, y: wa.y + padY + 18, outsideBonus: 80 },
        { x: wa.x + wa.width - padX, y: wa.y + Math.round(wa.height * 0.34), outsideBonus: 60 },
        { x: wa.x + wa.width - padX, y: wa.y + Math.round(wa.height * 0.66), outsideBonus: 60 },
        { x: wa.x + wa.width - padX, y: wa.y + wa.height - padY - 12, outsideBonus: 90 },
        { x: wa.x + padX, y: wa.y + padY + 18, outsideBonus: 35 },
        { x: wa.x + padX, y: wa.y + wa.height - padY - 12, outsideBonus: 45 }
      );
    }

    let best = candidates[0];
    let bestScore = -Infinity;
    for (const c of candidates) {
      const distSelf = Math.hypot(c.x - body.x, c.y - body.y);
      const distCursor = cursorPt ? Math.hypot(c.x - cursorPt.x, c.y - cursorPt.y) : 500;
      let minBuddy = 999;
      for (const other of this.bodies.values()) {
        if (other.id === body.id) continue;
        minBuddy = Math.min(minBuddy, Math.hypot(c.x - other.x, c.y - other.y));
      }
      const score =
        Math.min(distCursor, 560) * 0.68 +
        Math.min(distSelf, 640) * 0.35 +
        Math.min(minBuddy, 240) * 1.45 +
        (c.outsideBonus || 0) +
        Math.random() * 140;
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
    body.tx = best.x;
    body.ty = best.y;
  }

  // Advance physics by 1 tick (~33ms). Returns events: collision | bounce | impact | tease | dock | flyby
  step({
    now = Date.now(),
    cursor = { x: 0, y: 0 },
    cursorVx = 0,
    cursorVy = 0,
    cursorSpeed = 0,
    workArea = { x: 0, y: 0, width: 1920, height: 1040 },
    allWorkAreas = null,
    blockedRects = null,
    activeWorkRect = null,
    roamMode = 'smart',
    edgeDockEnabled = true,
    banterEnabled = true,
    avoidWorkArea = true,
    isHudOpen = false,
    isInGame = false,
    isZenActive = false,
    isBusyThinking = false,
    skipPrimaryIntegration = true,
  } = {}) {
    const events = [];
    const list = this.all();
    if (!list.length) return events;
    const tSec = now * 0.001;
    const blocked = Array.isArray(blockedRects) ? blockedRects.filter(Boolean) : [];

    // 1. Integrate movement, playful fly-bys, cursor slipstream wake, work avoidance & elastic wall bounces
    for (const b of list) {
      if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) {
        b.x = workArea.x + workArea.width - 96;
        b.y = workArea.y + workArea.height - 120;
      }
      if (!Number.isFinite(b.vx) || !Number.isFinite(b.vy)) {
        b.vx = 0;
        b.vy = 0;
        b.thrown = false;
      }
      b.spinVel = (b.spinVel || 0) * 0.94;

      if (b.isPrimary && skipPrimaryIntegration) continue;
      if (b.dormant) {
        const prim = this.bodies.get('pateeez-prime');
        if (prim) { b.x = prim.x; b.y = prim.y; b.tx = prim.x; b.ty = prim.y; }
        continue;
      }
      if (b.dragging) continue;

      // A0. Quantum Fission / Fusion Guided Trajectory (Silky Elastic Mitosis & Gravity Recall!)
      if (b.fissionFlight) {
        const ff = b.fissionFlight;
        const el = now - ff.startAt;
        const u = clamp(el / ff.dur, 0, 1);
        const prim = this.bodies.get('pateeez-prime');
        let nx, ny;
        if (ff.mode === 'merge') {
          const goalX = prim ? prim.x : ff.ex;
          const goalY = prim ? prim.y : ff.ey;
          const easeIn = u * u * (1.35 - 0.35 * u);
          const dx = goalX - ff.sx;
          const dy = goalY - ff.sy;
          const dist = Math.max(1, Math.hypot(dx, dy));
          // Graceful gravitational spiral arc pulling into Prime's core
          const swirl = Math.sin(u * Math.PI) * Math.min(34, dist * 0.16);
          nx = ff.sx + dx * easeIn + (-dy / dist) * swirl;
          ny = ff.sy + dy * easeIn + (dx / dist) * swirl;
        } else {
          // Spring-overshoot cubic ease-out burst from Prime's exact center
          const easeOut = 1 - Math.pow(1 - u, 3);
          const overshoot = Math.sin(u * Math.PI) * 0.08 * (1 - u);
          const k = easeOut + overshoot;
          nx = ff.sx + (ff.ex - ff.sx) * k;
          ny = ff.sy + (ff.ey - ff.sy) * k;
        }
        b.vx = clamp(nx - b.x, -44, 44);
        b.vy = clamp(ny - b.y, -44, 44);
        b.x = nx;
        b.y = ny;
        b.tx = nx;
        b.ty = ny;
        if (u >= 1) {
          const finishedMode = ff.mode;
          b.fissionFlight = null;
          b.vx *= 0.2;
          b.vy *= 0.2;
          if (finishedMode === 'merge') {
            b.dormant = true;
            events.push({ type: 'fission_merged', id: b.id });
          } else {
            b.tx = ff.ex;
            b.ty = ff.ey;
            b.nextRoamAt = now + Math.max(12000, ff.holdMs);
            events.push({ type: 'fission_arrived', id: b.id });
          }
        }
        continue;
      }

      const distToCursor = Math.hypot(cursor.x - b.x, cursor.y - b.y);
      const holding = now < (b.speechHoldUntil || 0);

      // A. Active Playful Fly-By Arc (smooth Bézier sweep across upper screen sky!)
      if (b.flyBy) {
        const fb = b.flyBy;
        const el = now - fb.startAt;
        if (el >= 0) {
          const u = easeInOutQuad(el / fb.dur);
          const inv = 1 - u;
          const nx = inv * inv * fb.p0.x + 2 * inv * u * fb.pc.x + u * u * fb.p1.x;
          const ny = inv * inv * fb.p0.y + 2 * inv * u * fb.pc.y + u * u * fb.p1.y;
          b.vx = clamp(nx - b.x, -38, 38);
          b.vy = clamp(ny - b.y, -38, 38);
          b.x = nx;
          b.y = ny;
          if (el >= fb.dur) {
            b.flyBy = null;
            b.tx = fb.p1.x;
            b.ty = fb.p1.y;
            b.vx *= 0.35;
            b.vy *= 0.35;
            b.nextRoamAt = now + 26000;
            if (b.homeZone && b.homeZone !== 'auto') {
              const hp = this.resolveZonePoint(b.homeZone, workArea, b.r, b.zoneSlot || 0, b.homeRx, b.homeRy);
              b.tx = hp.x;
              b.ty = hp.y;
            }
          }
          continue;
        }
      }

      // A2. Binary Orbital Waltz (graceful twin moon dance along safe margin!)
      if (b.orbit) {
        const ob = b.orbit;
        const el = now - ob.startAt;
        if (el >= ob.dur) {
          b.orbit = null;
          this.pickSafeEdgeTarget(b, cursor, workArea, { allWorkAreas, activeWorkRect, avoidWorkArea, blockedRects: blocked });
          b.fastFlyUntil = now + 900;
        } else {
          const u = el / ob.dur;
          const env = Math.sin(u * Math.PI);
          const ang = ob.ang0 + (el * 0.001) * ob.omega;
          const rNow = ob.radius * (0.72 + 0.34 * env);
          const goalOx = clamp(ob.cx + Math.cos(ang) * rNow, workArea.x + b.r + 12, workArea.x + workArea.width - b.r - 12);
          const goalOy = clamp(ob.cy + Math.sin(ang) * rNow * 0.82, workArea.y + b.r + 12, workArea.y + workArea.height - b.r - 12);
          b.vx = clamp((goalOx - b.x) * 0.35, -24, 24);
          b.vy = clamp((goalOy - b.y) * 0.35, -24, 24);
          b.x += b.vx;
          b.y += b.vy;
          b.spinVel = clamp(ob.omega * 0.09, -0.35, 0.35);
          b.tx = b.x;
          b.ty = b.y;
          continue;
        }
      }

      // A3. Gravity Drop & Elastic Trampoline Floor Bounces!
      if (b.gravDrop) {
        const gd = b.gravDrop;
        const padX = Math.max(48, b.r + 12);
        b.vy = clamp(b.vy + gd.g, -34, 34);
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.985;
        if (b.x < workArea.x + padX) { b.x = workArea.x + padX; b.vx = Math.abs(b.vx) * 0.8; }
        else if (b.x > workArea.x + workArea.width - padX) { b.x = workArea.x + workArea.width - padX; b.vx = -Math.abs(b.vx) * 0.8; }
        if (b.y >= gd.floorY && b.vy > 0) {
          b.y = gd.floorY;
          const impactSpd = Math.abs(b.vy);
          gd.bounces += 1;
          b.vy = -impactSpd * 0.68;
          b.spinVel = clamp(b.vx * 0.05, -0.45, 0.45);
          events.push({ type: 'bounce', id: b.id, speed: impactSpd });
          events.push({ type: 'impact', id: b.id, angle: -Math.PI * 0.5, strength: clamp(impactSpd / 22, 0.3, 1.0) });
          if (gd.bounces >= gd.maxBounces || Math.abs(b.vy) < 3.2) {
            b.gravDrop = null;
            b.thrown = false;
            b.vy = -3.5;
            this.pickSafeEdgeTarget(b, cursor, workArea, { allWorkAreas, activeWorkRect, avoidWorkArea, blockedRects: blocked });
            b.fastFlyUntil = now + 1100;
          }
        }
        b.tx = b.x;
        b.ty = b.y;
        continue;
      }

      // A4. Perimeter Follow-the-Leader Sinusoidal Train!
      if (b.train) {
        const tr = b.train;
        const el = now - tr.startAt;
        if (el >= 0) {
          const u = clamp(el / tr.dur, 0, 1);
          const eu = easeInOutQuad(u);
          const nx = clamp(tr.edgeX - Math.sin(u * Math.PI * 2.5) * tr.waveAmp, workArea.x + b.r + 14, workArea.x + workArea.width - b.r - 14);
          const ny = clamp(tr.yStart + (tr.yEnd - tr.yStart) * eu, workArea.y + b.r + 16, workArea.y + workArea.height - b.r - 16);
          b.vx = clamp((nx - b.x) * 0.36, -26, 26);
          b.vy = clamp((ny - b.y) * 0.36, -26, 26);
          b.x += b.vx;
          b.y += b.vy;
          b.tx = b.x;
          b.ty = b.y;
          if (el >= tr.dur) {
            b.train = null;
            this.pickSafeEdgeTarget(b, cursor, workArea, { allWorkAreas, activeWorkRect, avoidWorkArea, blockedRects: blocked });
          }
          continue;
        }
      }

      // B. Edge-Dock Ambient Crescent (single-monitor outer bezel only; NEVER auto-dock on multi-monitor or while gaming!)
      const allowEdgeDock =
        edgeDockEnabled &&
        blocked.length === 0 &&
        (!Array.isArray(allWorkAreas) || allWorkAreas.length < 2) &&
        (b.homeZone === 'auto' || b.homeZone === 'mid-right' || b.homeZone === 'bottom-right' || b.homeZone === 'top-right');
      if (!allowEdgeDock || distToCursor < 125 || isHudOpen || holding || isBusyThinking) {
        if (distToCursor < 125 || isHudOpen || holding || isBusyThinking) b.lastInteractAt = now;
        if (b.docked) {
          b.docked = false;
          b.tx = Math.min(b.x, workArea.x + workArea.width - Math.max(76, b.r + 22));
          b.fastFlyUntil = now + 900;
          events.push({ type: 'dock', id: b.id, docked: false });
        }
      } else if (
        allowEdgeDock &&
        (roamMode === 'smart' || roamMode === 'dock') &&
        !b.docked &&
        !b.thrown &&
        !isInGame &&
        !isZenActive &&
        now - b.lastInteractAt > 42000
      ) {
        const idx = list.indexOf(b);
        const maxR = list.reduce((m, it) => Math.max(m, it.r || 48), 48);
        const spacing = Math.max(76, Math.round(maxR * 1.48));
        const startY = clamp(Math.round(workArea.y + workArea.height * 0.52 - ((list.length - 1) * spacing) / 2), workArea.y + 96, workArea.y + workArea.height - 96);
        b.docked = true;
        b.tx = workArea.x + workArea.width - 14;
        b.ty = clamp(startY + idx * spacing, workArea.y + 92, workArea.y + workArea.height - 92);
        events.push({ type: 'dock', id: b.id, docked: true });
      }

      // C. Free-Flight Thrown Momentum + Elastic Wall Rebound (with squash-impact feedback!)
      if (b.thrown) {
        const pad = Math.max(46, b.r + 12);
        // Clamp against the display containing the orb (supports throwing across multi-monitor!)
        const hostWa =
          (Array.isArray(allWorkAreas) &&
            allWorkAreas.find((d) => b.x >= d.x - 40 && b.x <= d.x + d.width + 40 && b.y >= d.y - 40 && b.y <= d.y + d.height + 40)) ||
          workArea;
        b.x += b.vx;
        b.y += b.vy;
        let bounced = false;
        let impAng = 0;
        if (b.x < hostWa.x + pad) { b.x = hostWa.x + pad; b.vx = Math.abs(b.vx) * 0.80; impAng = 0; bounced = true; }
        else if (b.x > hostWa.x + hostWa.width - pad) { b.x = hostWa.x + hostWa.width - pad; b.vx = -Math.abs(b.vx) * 0.80; impAng = Math.PI; bounced = true; }
        if (b.y < hostWa.y + pad) { b.y = hostWa.y + pad; b.vy = Math.abs(b.vy) * 0.80; impAng = Math.PI * 0.5; bounced = true; }
        else if (b.y > hostWa.y + hostWa.height - pad) { b.y = hostWa.y + hostWa.height - pad; b.vy = -Math.abs(b.vy) * 0.80; impAng = -Math.PI * 0.5; bounced = true; }
        if (bounced) {
          const spd = Math.hypot(b.vx, b.vy);
          b.spinVel = clamp(b.spinVel + (Math.random() - 0.5) * 0.35, -0.55, 0.55);
          events.push({ type: 'bounce', id: b.id, speed: spd });
          events.push({ type: 'impact', id: b.id, angle: impAng, strength: clamp(spd / 24, 0.25, 1.0) });
        }
        // Heavier orbs preserve momentum slightly longer (realistic mass inertia!)
        const drag = clamp(0.935 + (b.mass - 0.8) * 0.014, 0.925, 0.962);
        b.vx *= drag;
        b.vy *= drag;
        b.tx = b.x;
        b.ty = b.y;
        if (Math.hypot(b.vx, b.vy) < 0.52) {
          b.vx = 0;
          b.vy = 0;
          b.thrown = false;
          b.nextRoamAt = now + 22000;
          if (avoidWorkArea && b.homeZone === 'auto') {
            this.pickSafeEdgeTarget(b, cursor, workArea, { allWorkAreas, activeWorkRect, avoidWorkArea, blockedRects: blocked });
          } else if (b.homeZone && b.homeZone !== 'auto' && b.homeZone !== 'custom') {
            const hp = this.resolveZonePoint(b.homeZone, workArea, b.r, b.zoneSlot || 0);
            b.tx = hp.x;
            b.ty = hp.y;
          }
        }
        continue;
      }

      // D. Aerodynamic Cursor Slipstream Wake + Tangential Whirlpool Vortex!
      if (!b.docked && !holding && distToCursor > b.r * 0.60 && distToCursor < b.r + 108 && cursorSpeed > 22 && now - (b.lastWakeAt || 0) > 100) {
        b.lastWakeAt = now;
        const falloff = 1 - distToCursor / (b.r + 108);
        const invM = 1 / Math.max(0.45, b.mass || 1);
        const rx = b.x - cursor.x;
        const ry = b.y - cursor.y;
        const rLen = Math.max(1, Math.hypot(rx, ry));
        const torque = (rx * cursorVy - ry * cursorVx) / (rLen * 48);
        const tx = -ry / rLen;
        const ty = rx / rLen;
        b.vx = clamp(b.vx + (cursorVx * 0.055 + tx * torque * 3.4) * falloff * invM, -19, 19);
        b.vy = clamp(b.vy + (cursorVy * 0.055 + ty * torque * 3.4) * falloff * invM, -19, 19);
        b.spinVel = clamp(b.spinVel + torque * 0.14 * falloff, -0.52, 0.52);
      }

      // E. Smart Active-Work Avoidance & Cursor Dodge
      if (!isHudOpen && !holding && !b.docked && roamMode !== 'still') {
        const dodgeDist = b.r + 58;
        if (distToCursor < dodgeDist && cursorSpeed > 24 && now - b.lastDodgeAt > 2400) {
          b.lastDodgeAt = now;
          if (b.homeZone && b.homeZone !== 'auto') {
            // Temporarily step politely out of cursor's way, then glide back home after 3.5s
            const awayX = b.x >= cursor.x ? 1 : -1;
            const awayY = b.y >= cursor.y ? 1 : -1;
            b.tx = clamp(b.x + awayX * 110, workArea.x + b.r + 14, workArea.x + workArea.width - b.r - 14);
            b.ty = clamp(b.y + awayY * 88, workArea.y + b.r + 14, workArea.y + workArea.height - b.r - 14);
            b.yieldUntil = now + 3500;
            b.fastFlyUntil = now + 1100;
          } else {
            this.pickSafeEdgeTarget(b, cursor, workArea, { allWorkAreas, activeWorkRect, avoidWorkArea, blockedRects: blocked });
            b.fastFlyUntil = now + 1100;
            b.nextRoamAt = now + 26000;
          }
        } else if (b.homeZone && b.homeZone !== 'auto') {
          if (now >= (b.yieldUntil || 0)) {
            const hp = this.resolveZonePoint(b.homeZone, workArea, b.r, b.zoneSlot || 0, b.homeRx, b.homeRy);
            b.tx = hp.x;
            b.ty = hp.y;
          }
        } else if (avoidWorkArea) {
          // Ensure auto-mode orb NEVER lingers inside the central work viewport!
          const innerL = workArea.x + Math.max(96, workArea.width * 0.08);
          const innerR = workArea.x + workArea.width - Math.max(96, workArea.width * 0.08);
          const innerT = workArea.y + Math.max(88, workArea.height * 0.10);
          const innerB = workArea.y + workArea.height - Math.max(88, workArea.height * 0.10);
          const insideCenter = b.tx > innerL && b.tx < innerR && b.ty > innerT && b.ty < innerB;
          const insideActiveWin =
            activeWorkRect &&
            activeWorkRect.w < workArea.width * 0.90 &&
            b.tx > activeWorkRect.x + 12 &&
            b.tx < activeWorkRect.x + activeWorkRect.w - 12 &&
            b.ty > activeWorkRect.y + 12 &&
            b.ty < activeWorkRect.y + activeWorkRect.h - 12;

          if (insideCenter || insideActiveWin || now > b.nextRoamAt) {
            this.pickSafeEdgeTarget(b, cursor, workArea, { allWorkAreas, activeWorkRect, avoidWorkArea, blockedRects: blocked });
            const multi = Array.isArray(allWorkAreas) && allWorkAreas.length >= 2;
            b.nextRoamAt = now + (multi ? 13000 + Math.random() * 11000 : 24000 + Math.random() * 16000);
          }
        } else if (now > b.nextRoamAt) {
          this.pickSafeEdgeTarget(b, cursor, workArea, { allWorkAreas, activeWorkRect, avoidWorkArea: false, blockedRects: blocked });
          const multi = Array.isArray(allWorkAreas) && allWorkAreas.length >= 2;
          b.nextRoamAt = now + (multi ? 13000 + Math.random() * 11000 : 24000 + Math.random() * 16000);
        }
      }

      // F. Second-Order Critically-Damped Spring-Damper Flight + Weightless Lissajous Hover Float (Tired = heavy slow droop!)
      const hoverOn = !b.docked && !holding && !isHudOpen && roamMode !== 'still';
      const tiredK = b.tired ? 0.42 : 1.0;
      const hoverX = hoverOn ? Math.sin(tSec * (1.15 * tiredK) + b.hoverPhase) * (3.8 * tiredK) : 0;
      const hoverY = hoverOn ? Math.cos(tSec * (0.88 * tiredK) + b.hoverPhase * 1.3) * (3.2 * tiredK) + (b.tired ? 7.5 : 0) : 0;
      const goalX = b.tx + hoverX;
      const goalY = b.ty + hoverY;
      const dx = goalX - b.x;
      const dy = goalY - b.y;

      if (Math.abs(dx) > 0.35 || Math.abs(dy) > 0.35 || Math.abs(b.vx) > 0.12 || Math.abs(b.vy) > 0.12) {
        const fast = now < b.fastFlyUntil;
        const stiffness = (fast ? 0.11 : 0.042) * (b.tired ? 0.62 : 1.0);
        const damping = fast ? 0.78 : (b.tired ? 0.88 : 0.84);
        const maxAccel = (fast ? 6.5 : 2.4) * (b.tired ? 0.65 : 1.0);
        const maxSpd = (fast ? 26 : 14) * (b.tired ? 0.65 : 1.0);
        const ax = clamp(dx * stiffness, -maxAccel, maxAccel);
        const ay = clamp(dy * stiffness, -maxAccel, maxAccel);
        b.vx = clamp((b.vx + ax) * damping, -maxSpd, maxSpd);
        b.vy = clamp((b.vy + ay) * damping, -maxSpd, maxSpd);
        b.x += b.vx;
        b.y += b.vy;
      } else {
        b.vx = 0;
        b.vy = 0;
      }
    }

    // 2. Pairwise Mass-Weighted 2D Elastic Billiard Collisions & Smooth Tangential Orbital Separation
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (a.dormant || b.dormant || a.fissionFlight || b.fissionFlight) continue;
        if (a.docked && b.docked) continue;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);
        if (dist < 0.001) {
          dx = 1;
          dy = 0.25;
          dist = 1;
        }
        const nx = dx / dist;
        const ny = dy / dist;
        const minDist = a.r + b.r;
        const softDist = minDist + 18;

        if (dist < minDist) {
          const invA = a.dragging ? 0 : 1 / Math.max(0.30, a.mass || 1);
          const invB = b.dragging ? 0 : 1 / Math.max(0.30, b.mass || 1);
          const invSum = Math.max(0.001, invA + invB);
          const overlap = minDist - dist;

          a.x -= nx * overlap * (invA / invSum);
          a.y -= ny * overlap * (invA / invSum);
          b.x += nx * overlap * (invB / invSum);
          b.y += ny * overlap * (invB / invSum);

          const rvx = a.vx - b.vx;
          const rvy = a.vy - b.vy;
          const closingSpeed = rvx * nx + rvy * ny;
          const hardHit = closingSpeed > 2.8 || a.thrown || b.thrown || a.dragging || b.dragging;

          if (hardHit && closingSpeed > 0.4) {
            const restitution = 0.88;
            // True conservation of momentum: giant 140% orb sends tiny 70% orb flying!
            const jMag = ((1 + restitution) * Math.max(closingSpeed, 5.5)) / invSum;
            if (!a.dragging) {
              a.vx = clamp(a.vx - nx * jMag * invA, -36, 36);
              a.vy = clamp(a.vy - ny * jMag * invA, -36, 36);
              if (!a.gravDrop && !a.orbit && !a.train && Math.hypot(a.vx, a.vy) > 4.0) a.thrown = true;
            }
            if (!b.dragging) {
              b.vx = clamp(b.vx + nx * jMag * invB, -36, 36);
              b.vy = clamp(b.vy + ny * jMag * invB, -36, 36);
              if (!b.gravDrop && !b.orbit && !b.train && Math.hypot(b.vx, b.vy) > 4.0) b.thrown = true;
            }

            // Tangential spin transfer on grazing hits
            const tx = -ny;
            const ty = nx;
            const tanSlip = rvx * tx + rvy * ty;
            a.spinVel = clamp((a.spinVel || 0) - tanSlip * 0.024, -0.6, 0.6);
            b.spinVel = clamp((b.spinVel || 0) + tanSlip * 0.024, -0.6, 0.6);

            a.docked = false;
            b.docked = false;
            a.flyBy = null;
            b.flyBy = null;

            const impactAng = Math.atan2(ny, nx);
            const strength = clamp(closingSpeed / 22, 0.3, 1.0);
            events.push({ type: 'impact', id: a.id, angle: impactAng, strength: clamp(strength * invA * 0.9, 0.2, 1.0) });
            events.push({ type: 'impact', id: b.id, angle: impactAng + Math.PI, strength: clamp(strength * invB * 0.9, 0.2, 1.0) });

            const pairKey = [a.id, b.id].sort().join('|');
            const lastAt = this.lastCollisionPairAt.get(pairKey) || 0;
            if (now - lastAt > 2600) {
              this.lastCollisionPairAt.set(pairKey, now);
              const aSpd = Math.hypot(a.vx, a.vy) + (a.dragging ? 8 : 0);
              const bSpd = Math.hypot(b.vx, b.vy) + (b.dragging ? 8 : 0);
              const striker = aSpd >= bSpd ? a : b;
              const victim = striker === a ? b : a;
              events.push({
                type: 'collision',
                strikerId: striker.id,
                victimId: victim.id,
                impactSpeed: Math.max(closingSpeed, 6),
                midX: (a.x + b.x) / 2,
                midY: (a.y + b.y) / 2,
              });
            }
          }
        } else if (dist < softDist && !a.thrown && !b.thrown && !a.flyBy && !b.flyBy) {
          // Smooth magnetic cushion + slight tangential swirl so bots glide around each other cleanly
          const push = (softDist - dist) * 0.045;
          const swirl = push * 0.22;
          if (!a.dragging) { a.tx -= nx * push - ny * swirl; a.ty -= ny * push + nx * swirl; }
          if (!b.dragging) { b.tx += nx * push - ny * swirl; b.ty += ny * push + nx * swirl; }
        }
      }
    }

    // 3. Varied Autonomous Physics Choreography (rotates Fly-By, Binary Orbit Waltz & Perimeter Train — never blocks work!)
    if (
      !isHudOpen &&
      !isInGame &&
      !isZenActive &&
      !isBusyThinking &&
      roamMode !== 'still' &&
      now >= this.nextFlyByAt
    ) {
      const modeRoll = this.trickCycleIdx % 3;
      this.trickCycleIdx += 1;
      if (modeRoll === 1 && list.length >= 2) {
        const ob = this.triggerBinaryOrbit(workArea, now);
        if (ob) events.push({ type: 'orbit', aId: ob.aId, bId: ob.bId });
      } else if (modeRoll === 2) {
        const tr = this.triggerFollowTrain(workArea, now);
        if (tr) events.push({ type: 'train', ids: tr.ids });
      } else {
        const fb = this.triggerFlyBy(workArea, now);
        if (fb) events.push({ type: 'flyby', leadId: fb.leadId, buddyId: fb.buddyId });
        else this.nextFlyByAt = now + 90000;
      }
    }

    // 4. Autonomous Edge-of-Screen Playful Tag / Tease (stays strictly on safe edges!)
    if (
      banterEnabled &&
      list.length >= 2 &&
      !isHudOpen &&
      !isInGame &&
      !isZenActive &&
      !isBusyThinking &&
      now >= this.nextSocialAt
    ) {
      const eligible = list.filter((b) => !b.dragging && !b.thrown && !b.docked && !b.flyBy && b.talkLevel !== 'quiet' && now >= (b.speechHoldUntil || 0));
      if (eligible.length >= 2) {
        const from = eligible[Math.floor(Math.random() * eligible.length)];
        const others = eligible.filter((b) => b.id !== from.id);
        const to = others[Math.floor(Math.random() * others.length)];
        from.tx = clamp(to.x + (to.x > workArea.x + workArea.width * 0.5 ? -56 : 56), workArea.x + 76, workArea.x + workArea.width - 76);
        from.ty = clamp(to.y + (to.y > workArea.y + workArea.height * 0.5 ? -78 : 78), workArea.y + 84, workArea.y + workArea.height - 84);
        from.fastFlyUntil = now + 1200;
        events.push({ type: 'tease', fromId: from.id, toId: to.id });
      }
      this.nextSocialAt = now + 54000 + Math.random() * 40000;
    }

    // Final multi-monitor-safe clamp + STRICT No-Fly Zone barrier against blocked game monitors!
    const areas = Array.isArray(allWorkAreas) && allWorkAreas.length ? allWorkAreas : [workArea];
    let vMinX = Infinity, vMinY = Infinity, vMaxX = -Infinity, vMaxY = -Infinity;
    for (const d of areas) {
      if (!d) continue;
      vMinX = Math.min(vMinX, d.x);
      vMinY = Math.min(vMinY, d.y);
      vMaxX = Math.max(vMaxX, d.x + d.width);
      vMaxY = Math.max(vMaxY, d.y + d.height);
    }
    const pickNearestSafeWa = (x, y) => {
      let best = areas[0] || workArea;
      let bestDist = Infinity;
      for (const d of areas) {
        if (!d) continue;
        const cx = clamp(x, d.x, d.x + d.width);
        const cy = clamp(y, d.y, d.y + d.height);
        const dist = Math.hypot(x - cx, y - cy);
        if (dist < bestDist) {
          bestDist = dist;
          best = d;
        }
      }
      return best;
    };
    for (const b of list) {
      if (blocked.length && b.docked) {
        b.docked = false;
        events.push({ type: 'dock', id: b.id, docked: false });
      }
      if (!b.docked && !b.dragging) {
        const pad = Math.min(b.r + 6, 76);
        const blockPad = Math.max(52, (b.r || 48) + 10);

        // Hard No-Fly Zone guard: NEVER allow position or target inside or crossing any blocked game monitor!
        if (blocked.length) {
          const curInBlocked = blocked.some((br) => rectContainsPt(br, b.x, b.y, blockPad));
          const tgtInBlocked = blocked.some((br) => rectContainsPt(br, b.tx, b.ty, blockPad));
          const pathBlocked = blocked.some((br) => segmentIntersectsRect(b.x, b.y, b.tx, b.ty, br, blockPad));
          if (curInBlocked || tgtInBlocked || pathBlocked) {
            const safeWa = pickNearestSafeWa(b.x, b.y);
            const sPad = Math.max(pad, 60);
            if (curInBlocked) {
              this._clearManeuvers(b);
              b.thrown = false;
              const prevX = b.x;
              const prevY = b.y;
              b.x = clamp(b.x, safeWa.x + sPad, safeWa.x + safeWa.width - sPad);
              b.y = clamp(b.y, safeWa.y + sPad, safeWa.y + safeWa.height - sPad);
              if (b.x !== prevX) b.vx = -b.vx * 0.5;
              if (b.y !== prevY) b.vy = -b.vy * 0.5;
            }
            if (tgtInBlocked || pathBlocked) {
              b.tx = clamp(b.tx, safeWa.x + sPad, safeWa.x + safeWa.width - sPad);
              b.ty = clamp(b.ty, safeWa.y + sPad, safeWa.y + safeWa.height - sPad);
            }
          }
        }

        const targetWa =
          areas.find((d) => b.tx >= d.x && b.tx <= d.x + d.width && b.ty >= d.y && b.ty <= d.y + d.height) || null;
        const curWa =
          areas.find((d) => b.x >= d.x && b.x <= d.x + d.width && b.y >= d.y && b.y <= d.y + d.height) || null;
        const transitCrossesBlocked =
          blocked.length > 0 &&
          blocked.some((br) => segmentIntersectsRect(b.x, b.y, b.tx, b.ty, br, blockPad));
        const inTransitAcrossDisplays = Boolean(areas.length >= 2 && targetWa && targetWa !== curWa && !transitCrossesBlocked);
        if (inTransitAcrossDisplays) {
          // Only clamp to outer union of allowed displays while crossing between adjacent non-blocked monitors!
          b.x = clamp(b.x, vMinX + pad, vMaxX - pad);
          b.y = clamp(b.y, vMinY + pad, vMaxY - pad);
        } else {
          const hostWa = curWa || targetWa || workArea;
          b.x = clamp(b.x, hostWa.x + pad, hostWa.x + hostWa.width - pad);
          b.y = clamp(b.y, hostWa.y + pad, hostWa.y + hostWa.height - pad);
        }
      }
    }

    return events;
  }
}

module.exports = { SquadPhysics };
