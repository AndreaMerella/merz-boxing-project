'use strict';

// ============================================================
//  Interactive Stage Props — data structures, state machine,
//  physics, collision / hitbox rules
// ============================================================

const PropType = { KICKABLE: 0, PICKABLE: 1, HAZARD: 2 };

const PropState = {
  IDLE:       0,  // resting on ground, can be interacted with
  KICKED:     1,  // launched by an attack — flying with physics
  HELD:       2,  // carried by a fighter
  THROWN:     3,  // thrown by the holder — flying with physics
  BREAKING:   4,  // impact/break animation playing
  DESTROYED:  5,  // removed, waiting for respawn cooldown
  WARNING:    6,  // hazard telegraph (edge cue)
  CHARGING:   7   // hazard active (cinghiale running across)
};

// ---- Prop definition catalog ----
// Each entry describes a template; instances are spawned per-stage.
const PROP_DEFS = {
  // === Boccadasse (Merz) ===
  pebbles: {
    type: PropType.KICKABLE,
    sprite: 'pebbles',
    width: 32, height: 20,
    damage: 20, knockback: 6,
    hp: 1, weight: 0.6,
    respawnDelay: 480,
    bounces: 1
  },
  // === Harbour (Camallo) ===
  rope: {
    type: PropType.PICKABLE,
    sprite: 'rope',
    width: 44, height: 28,
    damage: 30, knockback: 6,
    hp: 1, weight: 0.7,
    respawnDelay: 540,
    bounces: 0,
    stunBonus: 10
  },
  crate: {
    type: PropType.PICKABLE,
    sprite: 'crate',
    width: 48, height: 48,
    damage: 50, knockback: 12,
    hp: 2, weight: 1.2,
    respawnDelay: 720,
    bounces: 0
  },
  net: {
    type: PropType.PICKABLE,
    sprite: 'net',
    width: 50, height: 32,
    damage: 25, knockback: 4,
    hp: 1, weight: 0.8,
    respawnDelay: 600,
    bounces: 0,
    stunBonus: 15
  },
  // === Righi (Fornaio) ===
  flour_sack: {
    type: PropType.PICKABLE,
    sprite: 'flour_sack',
    width: 40, height: 44,
    damage: 40, knockback: 8,
    hp: 1, weight: 1.0,
    respawnDelay: 600,
    bounces: 0,
    dustCloud: true
  },
  bread_tray: {
    type: PropType.PICKABLE,
    sprite: 'bread_tray',
    width: 46, height: 28,
    damage: 35, knockback: 7,
    hp: 1, weight: 0.6,
    respawnDelay: 480,
    bounces: 0
  },
  mattarello: {
    type: PropType.PICKABLE,
    sprite: 'mattarello',
    width: 50, height: 12,
    damage: 45, knockback: 8,
    hp: 2, weight: 0.5,
    respawnDelay: 480,
    bounces: 1
  },
  // === Piazza (Lawyer) ===
  law_book: {
    type: PropType.KICKABLE,
    sprite: 'law_book',
    width: 32, height: 38,
    damage: 30, knockback: 5,
    hp: 1, weight: 0.8,
    respawnDelay: 540,
    bounces: 0
  },
  pen: {
    type: PropType.KICKABLE,
    sprite: 'pen',
    width: 24, height: 8,
    damage: 15, knockback: 3,
    hp: 1, weight: 0.3,
    respawnDelay: 360,
    bounces: 2
  },
  // === Marassi (Ultras) ===
  flare: {
    type: PropType.PICKABLE,
    sprite: 'flare',
    width: 30, height: 14,
    damage: 45, knockback: 6,
    hp: 1, weight: 0.4,
    respawnDelay: 600,
    bounces: 0,
    burnDamage: 5                // extra tick damage
  },
  iron_bar: {
    type: PropType.PICKABLE,
    sprite: 'iron_bar',
    width: 52, height: 10,
    damage: 60, knockback: 10,
    hp: 3, weight: 0.9,
    respawnDelay: 720,
    bounces: 1
  },
  cinghiale: {
    type: PropType.HAZARD,
    sprite: 'cinghiale',
    width: 80, height: 50,
    damage: 80, knockback: 18,
    hp: 999, weight: 2.0,
    chargeSpeed: 10,
    warningDuration: 90,
    chargeDuration: 60,
    cooldown: 900
  },
  // === Vicoli (Maranza) ===
  bottle: {
    type: PropType.PICKABLE,
    sprite: 'bottle',
    width: 16, height: 32,
    damage: 35, knockback: 5,
    hp: 1, weight: 0.4,
    respawnDelay: 420,
    bounces: 0,
    dustCloud: true              // glass shatter particles
  },
  knife: {
    type: PropType.PICKABLE,
    sprite: 'knife',
    width: 28, height: 8,
    damage: 55, knockback: 4,
    hp: 2, weight: 0.3,
    respawnDelay: 600,
    bounces: 0
  }
};

// ---- Per-stage prop layouts ----
// Each stage lists which props spawn and at what x-offsets
// (y is always GROUND_Y, computed at runtime)
const STAGE_PROPS = {
  boccadasse: [
    { def: 'pebbles', x: 350 },
    { def: 'pebbles', x: 800 }
  ],
  marassi: [
    { def: 'flare',    x: 400 },
    { def: 'iron_bar', x: 750 },
    { def: 'cinghiale' }           // hazard — no fixed x
  ],
  piazza: [
    { def: 'law_book', x: 450 },
    { def: 'pen',      x: 800 }
  ],
  harbour: [
    { def: 'crate', x: 300 },
    { def: 'rope',  x: 700 },
    { def: 'crate', x: 550 }
  ],
  vicoli: [
    { def: 'bottle', x: 400 },
    { def: 'knife',  x: 750 }
  ],
  righi: [
    { def: 'flour_sack', x: 400 },
    { def: 'bread_tray', x: 750 },
    { def: 'mattarello', x: 580 }
  ]
};

// ============================================================
//  StageProp instance
// ============================================================

class StageProp {
  constructor(defKey, spawnX) {
    const def = PROP_DEFS[defKey];
    this.defKey   = defKey;
    this.type     = def.type;
    this.sprite   = def.sprite;
    this.width    = def.width;
    this.height   = def.height;
    this.damage   = def.damage;
    this.knockback = def.knockback;
    this.maxHp    = def.hp;
    this.hp       = def.hp;
    this.weight   = def.weight;
    this.bounces  = def.bounces || 0;
    this.bouncesLeft = this.bounces;
    this.stunBonus = def.stunBonus || 0;
    this.dustCloud = def.dustCloud || false;
    this.respawnDelay = def.respawnDelay || 600;

    // Hazard-specific
    this.chargeSpeed     = def.chargeSpeed || 0;
    this.warningDuration = def.warningDuration || 0;
    this.chargeDuration  = def.chargeDuration || 0;
    this.cooldown        = def.cooldown || 0;

    // Spatial
    this.homeX = spawnX || 0;
    this.x     = this.homeX;
    this.y     = 0;                // set to GROUND_Y at init
    this.velX  = 0;
    this.velY  = 0;
    this.rotation = 0;
    this.rotSpeed = 0;

    // State
    this.state      = PropState.IDLE;
    this.stateTimer = 0;
    this.holder     = null;        // fighter reference when HELD
    this.facingRight = true;
    this.hitTargets  = new Set();  // prevent multi-hit per flight
    this.active      = true;
  }

  // ---- Hitbox (world-space AABB) ----
  getHitbox() {
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height,
      w: this.width,
      h: this.height
    };
  }

  // ---- Interaction zone (wider, for pick-up proximity) ----
  getPickupZone() {
    const pad = 50;
    return {
      x: this.x - this.width / 2 - pad,
      y: this.y - this.height - pad,
      w: this.width + pad * 2,
      h: this.height + pad * 2
    };
  }

  // ---- State transitions ----

  kick(facingRight) {
    if (this.state !== PropState.IDLE) return;
    this.state = PropState.KICKED;
    this.stateTimer = 0;
    this.facingRight = facingRight;
    this.velX = (facingRight ? 1 : -1) * (8 / this.weight);
    this.velY = -6 / this.weight;
    this.rotSpeed = (facingRight ? 1 : -1) * 0.15;
    this.hitTargets.clear();
  }

  pickUp(fighter) {
    if (this.state !== PropState.IDLE) return false;
    if (this.type !== PropType.PICKABLE) return false;
    this.state = PropState.HELD;
    this.holder = fighter;
    this.stateTimer = 0;
    return true;
  }

  throw(facingRight) {
    if (this.state !== PropState.HELD) return;
    this.state = PropState.THROWN;
    this.facingRight = facingRight;
    this.velX = (facingRight ? 1 : -1) * (10 / this.weight);
    this.velY = -4 / this.weight;
    this.rotSpeed = (facingRight ? 1 : -1) * 0.2;
    this.holder = null;
    this.stateTimer = 0;
    this.hitTargets.clear();
  }

  drop() {
    // Dropped without throwing (fighter got hit while holding)
    if (this.state !== PropState.HELD) return;
    this.state = PropState.KICKED;  // falls with gravity
    this.velX = 0;
    this.velY = -2;
    this.rotSpeed = 0.05;
    this.holder = null;
    this.hitTargets.clear();
  }

  takeHit() {
    this.hp--;
    if (this.hp <= 0) {
      this.state = PropState.BREAKING;
      this.stateTimer = 0;
    }
  }

  startWarning() {
    if (this.type !== PropType.HAZARD) return;
    this.state = PropState.WARNING;
    this.stateTimer = 0;
    this.facingRight = Math.random() < 0.5;
    this.x = this.facingRight ? STAGE_LEFT - 80 : STAGE_RIGHT + 80;
  }

  startCharge() {
    this.state = PropState.CHARGING;
    this.stateTimer = 0;
    this.velX = (this.facingRight ? 1 : -1) * this.chargeSpeed;
    this.hitTargets.clear();
  }

  // ---- Physics update (called each fixed tick) ----

  update() {
    this.stateTimer++;

    switch (this.state) {

      case PropState.IDLE:
        this.y = GROUND_Y;
        break;

      case PropState.KICKED:
      case PropState.THROWN: {
        // Gravity
        this.velY += 0.45;
        this.x += this.velX;
        this.y += this.velY;
        this.rotation += this.rotSpeed;

        // Friction on velX
        this.velX *= 0.995;

        // Ground collision
        if (this.y >= GROUND_Y) {
          this.y = GROUND_Y;
          if (this.bouncesLeft > 0 && Math.abs(this.velY) > 1.5) {
            this.velY *= -0.5;
            this.velX *= 0.7;
            this.bouncesLeft--;
          } else {
            // Settle or break
            if (this.state === PropState.THROWN || this.hp <= 0) {
              this.state = PropState.BREAKING;
              this.stateTimer = 0;
            } else {
              // Kicked prop settles back to idle
              this.velX = 0;
              this.velY = 0;
              this.rotation = 0;
              this.rotSpeed = 0;
              this.state = PropState.IDLE;
              this.bouncesLeft = this.bounces;
            }
          }
        }

        // Stage bounds
        if (this.x < STAGE_LEFT - 60 || this.x > STAGE_RIGHT + 60) {
          this.state = PropState.DESTROYED;
          this.stateTimer = 0;
        }

        // Timeout safety (5 seconds max flight)
        if (this.stateTimer > 300) {
          this.state = PropState.BREAKING;
          this.stateTimer = 0;
        }
        break;
      }

      case PropState.HELD:
        // Follow holder position
        if (this.holder) {
          const off = this.holder.facingRight ? 30 : -30;
          this.x = this.holder.x + off;
          this.y = this.holder.y - this.holder.char.height * 0.5;
          this.facingRight = this.holder.facingRight;

          // Drop if holder gets hit
          if (this.holder.state === FighterStates.HITSTUN ||
              this.holder.state === FighterStates.KNOCKDOWN ||
              this.holder.state === FighterStates.KO) {
            this.drop();
          }
        } else {
          this.drop();
        }
        break;

      case PropState.BREAKING:
        if (this.stateTimer > 20) {
          this.state = PropState.DESTROYED;
          this.stateTimer = 0;
        }
        break;

      case PropState.DESTROYED:
        if (this.stateTimer >= this.respawnDelay) {
          this.respawn();
        }
        break;

      case PropState.WARNING:
        // Flash/shake cue at screen edge
        if (this.stateTimer >= this.warningDuration) {
          this.startCharge();
        }
        break;

      case PropState.CHARGING:
        this.x += this.velX;
        this.y = GROUND_Y;
        if (this.stateTimer >= this.chargeDuration ||
            this.x < STAGE_LEFT - 120 || this.x > STAGE_RIGHT + 120) {
          this.state = PropState.DESTROYED;
          this.stateTimer = 0;
          this.respawnDelay = this.cooldown;
        }
        break;
    }
  }

  respawn() {
    this.x = this.homeX;
    this.y = GROUND_Y;
    this.velX = 0;
    this.velY = 0;
    this.rotation = 0;
    this.rotSpeed = 0;
    this.hp = this.maxHp;
    this.bouncesLeft = this.bounces;
    this.state = this.type === PropType.HAZARD ? PropState.WARNING : PropState.IDLE;
    this.stateTimer = 0;
    this.holder = null;
    this.hitTargets.clear();
  }

  // ---- Is this prop currently dangerous? ----
  isDangerous() {
    return this.state === PropState.KICKED ||
           this.state === PropState.THROWN ||
           this.state === PropState.CHARGING;
  }
}

// ============================================================
//  StagePropsManager — owns all active props, runs collision
// ============================================================

const StagePropsManager = (() => {
  let props = [];
  let propImages = {};
  let imagesLoaded = false;
  let currentStageKey = null;

  // Props with real image files
  const PROP_SPRITES = ['crate', 'net', 'pebbles', 'rope', 'flour_sack', 'bread_tray', 'cinghiale', 'law_book'];

  // Canvas-drawn fallbacks for props without image files
  function generatePropImage(key) {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    c.width = 128; c.height = 128;

    switch (key) {
      case 'mattarello': // rolling pin
        c.width = 160; c.height = 48;
        ctx.fillStyle = '#c4956a';
        ctx.beginPath();
        ctx.ellipse(80, 24, 70, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#a07550';
        ctx.fillRect(10, 18, 12, 12);
        ctx.fillRect(138, 18, 12, 12);
        ctx.strokeStyle = '#6b4423';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(80, 24, 70, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'pen': // fountain pen
        c.width = 96; c.height = 32;
        ctx.fillStyle = '#1a1a3a';
        ctx.fillRect(10, 10, 60, 10);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(70, 10);
        ctx.lineTo(86, 15);
        ctx.lineTo(70, 20);
        ctx.fill();
        ctx.fillStyle = '#c4b090';
        ctx.fillRect(8, 12, 8, 6);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(30, 10, 2, 10);
        break;
      case 'flare': // ultras flare
        c.width = 96; c.height = 48;
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(20, 16, 56, 16);
        ctx.fillStyle = '#ff4400';
        ctx.beginPath();
        ctx.moveTo(76, 10);
        ctx.lineTo(90, 24);
        ctx.lineTo(76, 38);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(86, 24, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#8b1a1a';
        ctx.lineWidth = 2;
        ctx.strokeRect(20, 16, 56, 16);
        break;
      case 'iron_bar': // metal bar
        c.width = 160; c.height = 32;
        ctx.fillStyle = '#6b6b6b';
        ctx.fillRect(10, 10, 140, 12);
        ctx.fillStyle = '#888';
        ctx.fillRect(10, 10, 140, 4);
        ctx.strokeStyle = '#444';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(10, 10, 140, 12);
        break;
      case 'bottle': // glass bottle
        c.width = 48; c.height = 96;
        ctx.fillStyle = '#2a6b2a';
        ctx.fillRect(16, 40, 16, 48);
        ctx.beginPath();
        ctx.moveTo(20, 40);
        ctx.lineTo(22, 10);
        ctx.lineTo(26, 10);
        ctx.lineTo(28, 40);
        ctx.fill();
        ctx.fillStyle = '#3a8b3a';
        ctx.fillRect(18, 42, 4, 44);
        ctx.strokeStyle = '#1a4a1a';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(16, 40, 16, 48);
        ctx.strokeRect(21, 8, 6, 32);
        break;
      case 'knife': // switchblade
        c.width = 96; c.height = 32;
        ctx.fillStyle = '#888';
        ctx.beginPath();
        ctx.moveTo(40, 10);
        ctx.lineTo(88, 14);
        ctx.lineTo(88, 18);
        ctx.lineTo(40, 22);
        ctx.fill();
        ctx.fillStyle = '#d4d4d4';
        ctx.beginPath();
        ctx.moveTo(42, 12);
        ctx.lineTo(84, 14);
        ctx.lineTo(84, 16);
        ctx.lineTo(42, 18);
        ctx.fill();
        ctx.fillStyle = '#3a2a1a';
        ctx.fillRect(10, 8, 32, 16);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(38, 10, 4, 12);
        break;
    }
    return c;
  }

  function loadImages(callback) {
    let remaining = PROP_SPRITES.length;
    PROP_SPRITES.forEach(key => {
      const img = new Image();
      img.onload = () => {
        propImages[key] = img;
        remaining--;
        if (remaining <= 0) {
          generateFallbacks();
          imagesLoaded = true;
          if (callback) callback();
        }
      };
      img.onerror = () => {
        remaining--;
        if (remaining <= 0) { generateFallbacks(); imagesLoaded = true; if (callback) callback(); }
      };
      img.src = `assets/props/${key}.png`;
    });
  }

  function generateFallbacks() {
    // Generate canvas images for props without real image files
    const canvasProps = ['mattarello', 'pen', 'flare', 'iron_bar', 'bottle', 'knife'];
    canvasProps.forEach(key => {
      if (!propImages[key]) {
        propImages[key] = generatePropImage(key);
      }
    });
  }

  function initStage(stageKey) {
    currentStageKey = stageKey;
    props = [];
    const layout = STAGE_PROPS[stageKey];
    if (!layout) return;

    // Enforce max 2 non-hazard props active
    layout.forEach(entry => {
      const def = PROP_DEFS[entry.def];
      if (!def) return;
      const prop = new StageProp(entry.def, entry.x || 0);
      prop.y = GROUND_Y;
      if (def.type === PropType.HAZARD) {
        prop.state = PropState.DESTROYED;
        prop.stateTimer = 0;
        // First charge after a delay
        prop.respawnDelay = 300;
      }
      props.push(prop);
    });
  }

  function update(p1, p2) {
    // Count active on-screen non-hazard props
    let activeCount = 0;

    for (const prop of props) {
      prop.update();

      if (prop.state !== PropState.DESTROYED && prop.type !== PropType.HAZARD) {
        activeCount++;
      }

      // ---- Collision: dangerous prop vs fighters ----
      if (prop.isDangerous()) {
        checkPropHit(prop, p1);
        checkPropHit(prop, p2);
      }

      // ---- Collision: fighter attack vs idle prop ----
      if (prop.state === PropState.IDLE) {
        checkAttackOnProp(prop, p1);
        checkAttackOnProp(prop, p2);
      }
    }
  }

  function checkPropHit(prop, fighter) {
    if (prop.hitTargets.has(fighter)) return;
    // Don't hit the holder who just threw it (brief grace period)
    if (prop.stateTimer < 5 && prop.holder === fighter) return;

    const pb = prop.getHitbox();
    const fb = fighter.getHurtboxes();

    for (const hb of fb) {
      if (boxOverlap(pb, hb)) {
        prop.hitTargets.add(fighter);

        // Apply damage
        const fakeAttack = {
          damage: prop.damage,
          hitstun: 18 + prop.stunBonus,
          blockstun: 10,
          pushbackHit: prop.knockback,
          pushbackBlock: prop.knockback * 0.6,
          type: 'high',
          meterGain: 0
        };

        const result = fighter.applyHit(fakeAttack, prop.x);
        if (result === 'hit') {
          fighter.hitstopFrames = 4;
          ParticleSystem.burstHit(prop.x, prop.y - prop.height / 2, 10);
          Stage.triggerShake(3, 5);
        }

        prop.takeHit();
        break;
      }
    }
  }

  function checkAttackOnProp(prop, fighter) {
    if (fighter.state !== FighterStates.ATTACK) return;
    const hitboxes = fighter.getActiveHitboxes();
    if (hitboxes.length === 0) return;

    const pb = prop.getHitbox();
    for (const hb of hitboxes) {
      if (boxOverlap(hb, pb)) {
        if (prop.type === PropType.KICKABLE) {
          prop.kick(fighter.facingRight);
          ParticleSystem.burstHit(prop.x, prop.y - prop.height / 2, 5);
        } else if (prop.type === PropType.PICKABLE) {
          // Heavy attacks break pickable props, lights kick them
          if (fighter.currentAttackName &&
              (fighter.currentAttackName.includes('heavy') || fighter.currentAttackName === 'super')) {
            prop.kick(fighter.facingRight);
            prop.takeHit();
          } else {
            prop.kick(fighter.facingRight);
          }
          ParticleSystem.burstHit(prop.x, prop.y - prop.height / 2, 8);
        }
        break;
      }
    }
  }

  // ---- Pick-up: called by fighter input system ----
  function tryPickUp(fighter) {
    for (const prop of props) {
      if (prop.type !== PropType.PICKABLE) continue;
      if (prop.state !== PropState.IDLE) continue;

      const zone = prop.getPickupZone();
      const fx = fighter.x;
      const fy = fighter.y;
      if (fx > zone.x && fx < zone.x + zone.w &&
          fy > zone.y && fy < zone.y + zone.h) {
        return prop.pickUp(fighter) ? prop : null;
      }
    }
    return null;
  }

  function boxOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x &&
           a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // ---- Rendering ----
  function render(ctx, camX, canvasH) {
    if (!imagesLoaded) return;
    const sc = canvasH / 900;  // scale props relative to screen

    for (const prop of props) {
      if (prop.state === PropState.DESTROYED) continue;

      // Warning indicator for hazards
      if (prop.state === PropState.WARNING) {
        renderWarning(ctx, prop, camX, canvasH);
        continue;
      }

      // Breaking animation
      if (prop.state === PropState.BREAKING) {
        renderBreaking(ctx, prop, camX, sc);
        continue;
      }

      const img = propImages[prop.sprite];
      if (!img) continue;

      const drawW = prop.width * sc * 2;
      const drawH = prop.height * sc * 2;
      const dx = prop.x - camX - drawW / 2;
      const dy = prop.y - drawH;

      ctx.save();
      if (prop.rotation !== 0) {
        ctx.translate(prop.x - camX, prop.y - drawH / 2);
        ctx.rotate(prop.rotation);
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      } else {
        ctx.drawImage(img, dx, dy, drawW, drawH);
      }

      // Held glow
      if (prop.state === PropState.HELD) {
        ctx.strokeStyle = 'rgba(250,204,21,0.5)';
        ctx.lineWidth = 2;
        ctx.strokeRect(
          prop.rotation ? -drawW / 2 - 2 : dx - 2,
          prop.rotation ? -drawH / 2 - 2 : dy - 2,
          drawW + 4, drawH + 4
        );
      }
      ctx.restore();
    }
  }

  function renderWarning(ctx, prop, camX, canvasH) {
    // Flashing arrow at screen edge
    const flash = Math.sin(prop.stateTimer * 0.3) > 0;
    if (!flash) return;
    const edgeX = prop.facingRight ? 30 : Renderer.getWidth() - 30;
    const y = GROUND_Y - 60;

    ctx.save();
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(prop.facingRight ? '⚠ ▶' : '◀ ⚠', edgeX, y);

    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#dc2626';
    ctx.fillText('CINGHIALE!', edgeX, y + 20);
    ctx.restore();
  }

  function renderBreaking(ctx, prop, camX, sc) {
    // Simple break effect: expanding fragments
    const t = prop.stateTimer / 20;
    const cx = prop.x - camX;
    const cy = prop.y - prop.height * sc;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + prop.rotation;
      const dist = t * 30 * sc;
      const fx = cx + Math.cos(ang) * dist;
      const fy = cy + Math.sin(ang) * dist;
      ctx.fillStyle = i % 2 === 0 ? '#8b7355' : '#a08060';
      ctx.fillRect(fx - 4 * sc, fy - 4 * sc, 8 * sc, 8 * sc);
    }
    if (prop.dustCloud) {
      ctx.fillStyle = `rgba(240,230,210,${0.5 - t * 0.5})`;
      ctx.beginPath();
      ctx.arc(cx, cy, t * 50 * sc, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function getProps() { return props; }
  function isReady() { return imagesLoaded; }

  return { loadImages, initStage, update, render, tryPickUp, getProps, isReady };
})();
