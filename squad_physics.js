/* PATEEEZ Squad — 30Hz Multi-Orb Swarm Physics & Social Choreographer (Optimized for 2-4 Orbs, Zero NaN, Safe-Edge) */

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

class SquadPhysics {
  constructor() {
    this.bodies = new Map(); // id -> body state
    this.lastCollisionPairAt = new Map();
    this.nextSocialAt = Date.now() + 38000;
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

  syncActiveBots(activeBots, workArea) {
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    const activeIds = new Set(activeBots.map((b) => b.id));
    for (const id of Array.from(this.bodies.keys())) {
      if (!activeIds.has(id)) this.bodies.delete(id);
    }

    activeBots.forEach((bot, idx) => {
      const sc = clamp(Number(bot.scale) || (bot.isPrimary ? 1.0 : 0.85), 0.55, 1.50);
      const r = Math.round(54 * sc);
      const existing = this.bodies.get(bot.id);
      if (existing) {
        existing.r = r;
        existing.scale = sc;
        existing.isPrimary = Boolean(bot.isPrimary);
        existing.talkLevel = bot.talkLevel || 'normal';
        return;
      }
      // Spawn new companion swooping smoothly in from the right edge at staggered safe heights!
      const spawnY = clamp(wa.y + wa.height - 130 - idx * 128, wa.y + 110, wa.y + wa.height - 105);
      const startX = wa.x + wa.width + 40;
      const targetX = wa.x + wa.width - (bot.isPrimary ? 115 : 108);
      this.bodies.set(bot.id, {
        id: bot.id,
        isPrimary: Boolean(bot.isPrimary),
        talkLevel: bot.talkLevel || 'normal',
        x: bot.isPrimary ? targetX : startX,
        y: spawnY,
        tx: targetX,
        ty: spawnY,
        vx: 0,
        vy: 0,
        r,
        scale: bot.scale || 1,
        dragging: false,
        thrown: false,
        docked: false,
        fastFlyUntil: Date.now() + 1400,
        speechHoldUntil: 0,
        nextRoamAt: Date.now() + 22000 + idx * 9000,
        lastInteractAt: Date.now(),
        lastDodgeAt: 0,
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
      if (Number.isFinite(data.screenX) && Number.isFinite(data.screenY)) {
        const pad = b.r + 24;
        b.x = clamp(data.screenX, vb.x + pad, vb.x + vb.width - pad);
        b.y = clamp(data.screenY, vb.y + pad, vb.y + vb.height - pad);
        b.tx = b.x;
        b.ty = b.y;
        b.vx = Number.isFinite(data.vx) ? clamp(data.vx, -36, 36) : 0;
        b.vy = Number.isFinite(data.vy) ? clamp(data.vy, -36, 36) : 0;
      }
    } else {
      const vx = Number.isFinite(Number(data.vx)) ? clamp(Number(data.vx), -38, 38) : 0;
      const vy = Number.isFinite(Number(data.vy)) ? clamp(Number(data.vy), -38, 38) : 0;
      const spd = Math.hypot(vx, vy);
      if (spd > 3.0) {
        b.thrown = true;
        b.vx = vx;
        b.vy = vy;
      } else {
        b.vx = 0;
        b.vy = 0;
        b.tx = b.x;
        b.ty = b.y;
      }
    }
  }

  // Trigger a fun billiard-throw test between two active bots
  triggerDemoCollision(workArea) {
    const list = this.all();
    if (list.length < 2) return null;
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    const a = list[0];
    const b = list[1];
    a.docked = false;
    b.docked = false;
    b.x = clamp(b.x, wa.x + wa.width - 280, wa.x + wa.width - 100);
    b.y = clamp(b.y, wa.y + 180, wa.y + wa.height - 180);
    b.tx = b.x;
    b.ty = b.y;
    a.x = clamp(b.x - 190, wa.x + 120, wa.x + wa.width - 120);
    a.y = b.y - 12;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    a.thrown = true;
    a.vx = (dx / d) * 26;
    a.vy = (dy / d) * 26;
    return { strikerId: a.id, victimId: b.id };
  }

  // Swoop nearby buddy in playfully when user pets one orb!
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
    const sideY = petted.y > wa.y + wa.height * 0.5 ? -96 : 96;
    closest.tx = clamp(petted.x - 56, wa.x + 90, wa.x + wa.width - 96);
    closest.ty = clamp(petted.y + sideY, wa.y + 96, wa.y + wa.height - 96);
    closest.fastFlyUntil = Date.now() + 1400;
    closest.lastInteractAt = Date.now();
    return { pettedId, jealousId: closest.id };
  }

  // Gently gather other active bots along the safe edge near the speaking bot to eavesdrop
  huddleNearSpeaker(speakerId, workArea) {
    const sp = this.bodies.get(speakerId);
    if (!sp) return;
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    let slot = 0;
    for (const b of this.bodies.values()) {
      if (b.id === speakerId || b.dragging || b.thrown) continue;
      slot += 1;
      const dir = slot % 2 === 1 ? -1 : 1;
      const offsetY = dir * (96 + Math.floor((slot - 1) / 2) * 82);
      b.docked = false;
      b.tx = clamp(sp.x + (slot % 2 === 0 ? -14 : 8), wa.x + 96, wa.x + wa.width - 94);
      b.ty = clamp(sp.y + offsetY, wa.y + 96, wa.y + wa.height - 96);
      b.fastFlyUntil = Date.now() + 1200;
    }
  }

  // Stack all active bots into an elegant vertical constellation spine along the right edge
  forceEdgeFormation(workArea) {
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    const list = this.all();
    const maxR = list.reduce((m, b) => Math.max(m, b.r || 48), 48);
    const spacing = Math.max(76, Math.round(maxR * 1.48));
    const totalH = Math.max(0, (list.length - 1) * spacing);
    const startY = clamp(Math.round(wa.y + wa.height * 0.52 - totalH / 2), wa.y + 110, wa.y + wa.height - 110 - totalH);
    list.forEach((b, idx) => {
      if (b.dragging) return;
      b.thrown = false;
      b.docked = true;
      b.tx = wa.x + wa.width - 14;
      b.ty = clamp(startY + idx * spacing, wa.y + 100, wa.y + wa.height - 100);
      b.fastFlyUntil = Date.now() + 1100;
    });
  }

  pickSafeEdgeTarget(body, cursorPt, workArea) {
    const wa = workArea || { x: 0, y: 0, width: 1920, height: 1040 };
    const candidates = [
      { x: wa.x + wa.width - 102, y: wa.y + 135 },
      { x: wa.x + wa.width - 102, y: wa.y + Math.round(wa.height * 0.36) },
      { x: wa.x + wa.width - 102, y: wa.y + Math.round(wa.height * 0.62) },
      { x: wa.x + wa.width - 102, y: wa.y + wa.height - 125 },
      { x: wa.x + 102, y: wa.y + 145 },
      { x: wa.x + 102, y: wa.y + wa.height - 135 },
    ];
    let best = candidates[0];
    let bestScore = -Infinity;
    for (const c of candidates) {
      const distCursor = cursorPt ? Math.hypot(c.x - cursorPt.x, c.y - cursorPt.y) : 400;
      let minBuddy = 999;
      for (const other of this.bodies.values()) {
        if (other.id === body.id) continue;
        minBuddy = Math.min(minBuddy, Math.hypot(c.x - other.x, c.y - other.y));
      }
      // Prefer right safe edge, away from cursor AND well spaced from buddies
      const rightBonus = c.x > wa.x + wa.width * 0.5 ? 120 : 0;
      const score = Math.min(distCursor, 520) * 0.7 + Math.min(minBuddy, 240) * 1.4 + rightBonus + Math.random() * 45;
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
    body.tx = best.x;
    body.ty = best.y;
  }

  // Advance physics by 1 tick (~33ms). Returns events array: collision | bounce | tease | dockChanged
  step({
    now = Date.now(),
    cursor = { x: 0, y: 0 },
    cursorSpeed = 0,
    workArea = { x: 0, y: 0, width: 1920, height: 1040 },
    roamMode = 'smart',
    edgeDockEnabled = true,
    banterEnabled = true,
    isHudOpen = false,
    isInGame = false,
    isZenActive = false,
    isBusyThinking = false,
    skipPrimaryIntegration = true,
  } = {}) {
    const events = [];
    const list = this.all();
    if (!list.length) return events;

    // 1. Integrate non-primary companion movement, throwing & wall bounces
    for (const b of list) {
      if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) {
        b.x = workArea.x + workArea.width - 110;
        b.y = workArea.y + workArea.height - 140;
      }
      if (!Number.isFinite(b.vx) || !Number.isFinite(b.vy)) {
        b.vx = 0;
        b.vy = 0;
        b.thrown = false;
      }
      if (b.isPrimary && skipPrimaryIntegration) continue;
      if (b.dragging) continue;

      const distToCursor = Math.hypot(cursor.x - b.x, cursor.y - b.y);
      const holding = now < (b.speechHoldUntil || 0);

      // Edge-dock formation & approach bloom
      if (distToCursor < 125 || isHudOpen || holding || isBusyThinking) {
        b.lastInteractAt = now;
        if (b.docked) {
          b.docked = false;
          b.tx = Math.min(b.x, workArea.x + workArea.width - 102);
          b.fastFlyUntil = now + 900;
          events.push({ type: 'dock', id: b.id, docked: false });
        }
      } else if (
        edgeDockEnabled &&
        (roamMode === 'smart' || roamMode === 'dock') &&
        !b.docked &&
        !b.thrown &&
        !isInGame &&
        !isZenActive &&
        now - b.lastInteractAt > 45000
      ) {
        const idx = list.indexOf(b);
        const spacing = 78;
        const startY = clamp(Math.round(workArea.y + workArea.height * 0.52 - ((list.length - 1) * spacing) / 2), workArea.y + 100, workArea.y + workArea.height - 100);
        b.docked = true;
        b.tx = workArea.x + workArea.width - 14;
        b.ty = clamp(startY + idx * spacing, workArea.y + 100, workArea.y + workArea.height - 100);
        events.push({ type: 'dock', id: b.id, docked: true });
      }

      if (b.thrown) {
        const pad = b.r + 18;
        b.x += b.vx;
        b.y += b.vy;
        let bounced = false;
        if (b.x < workArea.x + pad) { b.x = workArea.x + pad; b.vx = Math.abs(b.vx) * 0.78; bounced = true; }
        else if (b.x > workArea.x + workArea.width - pad) { b.x = workArea.x + workArea.width - pad; b.vx = -Math.abs(b.vx) * 0.78; bounced = true; }
        if (b.y < workArea.y + pad) { b.y = workArea.y + pad; b.vy = Math.abs(b.vy) * 0.78; bounced = true; }
        else if (b.y > workArea.y + workArea.height - pad) { b.y = workArea.y + workArea.height - pad; b.vy = -Math.abs(b.vy) * 0.78; bounced = true; }
        if (bounced) {
          events.push({ type: 'bounce', id: b.id, speed: Math.hypot(b.vx, b.vy) });
        }
        b.vx *= 0.935;
        b.vy *= 0.935;
        b.tx = b.x;
        b.ty = b.y;
        if (Math.hypot(b.vx, b.vy) < 0.55) {
          b.vx = 0;
          b.vy = 0;
          b.thrown = false;
          b.nextRoamAt = now + 26000;
        }
        continue;
      }

      // Smart cursor dodge / gentle edge roam
      if (!isHudOpen && !holding && !b.docked && (roamMode === 'smart' || roamMode === 'roam')) {
        if (distToCursor < 92 && cursorSpeed > 34 && now - b.lastDodgeAt > 3200) {
          b.lastDodgeAt = now;
          this.pickSafeEdgeTarget(b, cursor, workArea);
          b.nextRoamAt = now + 26000;
        } else if (now > b.nextRoamAt) {
          this.pickSafeEdgeTarget(b, cursor, workArea);
          b.nextRoamAt = now + 26000 + Math.random() * 16000;
        }
      }

      const dx = b.tx - b.x;
      const dy = b.ty - b.y;
      if (Math.abs(dx) > 0.6 || Math.abs(dy) > 0.6 || Math.abs(b.vx) > 0.15 || Math.abs(b.vy) > 0.15) {
        const spring = now < b.fastFlyUntil ? 0.135 : 0.045;
        const damp = now < b.fastFlyUntil ? 0.74 : 0.80;
        b.vx = (b.vx + dx * spring) * damp;
        b.vy = (b.vy + dy * spring) * damp;
        b.x += b.vx;
        b.y += b.vy;
      } else {
        b.vx = 0;
        b.vy = 0;
      }
    }

    // 2. Pairwise Orb-to-Orb Elastic Billiard Collisions & Soft Non-Overlap Separation (2-4+ Orbs!)
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (a.docked && b.docked) continue;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);
        if (dist < 0.001) {
          dx = 1;
          dy = 0.2;
          dist = 1;
        }
        const nx = dx / dist;
        const ny = dy / dist;
        const minDist = a.r + b.r;
        const softDist = minDist + 14;

        if (dist < minDist) {
          // Separate overlapping bodies cleanly
          const overlap = minDist - dist;
          if (a.dragging && !b.dragging) {
            b.x += nx * overlap;
            b.y += ny * overlap;
          } else if (b.dragging && !a.dragging) {
            a.x -= nx * overlap;
            a.y -= ny * overlap;
          } else {
            a.x -= nx * overlap * 0.5;
            a.y -= ny * overlap * 0.5;
            b.x += nx * overlap * 0.5;
            b.y += ny * overlap * 0.5;
          }

          const rvx = a.vx - b.vx;
          const rvy = a.vy - b.vy;
          const closingSpeed = rvx * nx + rvy * ny;
          const hardHit = closingSpeed > 3.2 || a.thrown || b.thrown || a.dragging || b.dragging;

          if (hardHit && closingSpeed > 0.5) {
            const restitution = 0.88;
            const impulse = Math.max(closingSpeed, 6.5) * restitution;
            if (!a.dragging) {
              a.vx = clamp(a.vx - nx * impulse * 0.72, -34, 34);
              a.vy = clamp(a.vy - ny * impulse * 0.72, -34, 34);
              if (Math.hypot(a.vx, a.vy) > 4.2) a.thrown = true;
            }
            if (!b.dragging) {
              b.vx = clamp(b.vx + nx * impulse * 0.92, -34, 34);
              b.vy = clamp(b.vy + ny * impulse * 0.92, -34, 34);
              if (Math.hypot(b.vx, b.vy) > 4.2) b.thrown = true;
            }
            a.docked = false;
            b.docked = false;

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
        } else if (dist < softDist && !a.thrown && !b.thrown) {
          // Gentle personal-space repulsion so idle bots never clump together
          const push = (softDist - dist) * 0.04;
          if (!a.dragging) { a.tx -= nx * push; a.ty -= ny * push; }
          if (!b.dragging) { b.tx += nx * push; b.ty += ny * push; }
        }
      }
    }

    // 3. Autonomous Edge-of-Screen Playful Tag / Tease (zero center intrusion!)
    if (
      banterEnabled &&
      list.length >= 2 &&
      !isHudOpen &&
      !isInGame &&
      !isZenActive &&
      !isBusyThinking &&
      now >= this.nextSocialAt
    ) {
      const eligible = list.filter((b) => !b.dragging && !b.thrown && !b.docked && b.talkLevel !== 'quiet' && now >= (b.speechHoldUntil || 0));
      if (eligible.length >= 2) {
        const from = eligible[Math.floor(Math.random() * eligible.length)];
        const others = eligible.filter((b) => b.id !== from.id);
        const to = others[Math.floor(Math.random() * others.length)];
        // Swoop gently near buddy on safe side then back off
        from.tx = clamp(to.x - 76, workArea.x + 96, workArea.x + workArea.width - 96);
        from.ty = clamp(to.y + (to.y > workArea.y + workArea.height * 0.5 ? -68 : 68), workArea.y + 96, workArea.y + workArea.height - 96);
        from.fastFlyUntil = now + 1200;
        events.push({ type: 'tease', fromId: from.id, toId: to.id });
      }
      this.nextSocialAt = now + 52000 + Math.random() * 38000;
    }

    // Final safety clamp on all non-docked bodies
    for (const b of list) {
      if (!b.docked && !b.dragging) {
        b.x = clamp(b.x, workArea.x + 56, workArea.x + workArea.width - 56);
        b.y = clamp(b.y, workArea.y + 56, workArea.y + workArea.height - 56);
      }
    }

    return events;
  }
}

module.exports = { SquadPhysics };
