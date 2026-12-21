'use strict';

const FighterStates = {
  IDLE: 'idle',
  WALK_FORWARD: 'walk_forward',
  WALK_BACK: 'walk_back',
  CROUCH: 'crouch',
  BLOCK_HIGH: 'block_high',
  BLOCK_LOW: 'block_low',
  JUMP: 'jump',
  JUMP_FORWARD: 'jump_forward',
  JUMP_BACK: 'jump_back',
  HITSTUN: 'hitstun',
  BLOCKSTUN: 'blockstun',
  KNOCKDOWN: 'knockdown',
  GETUP: 'getup',
  KO: 'ko',
  ATTACK: 'attack',
  SUPER_FLASH: 'super_flash'
};

const STAGE_LEFT = 100;
const STAGE_RIGHT = 1180;
let GROUND_Y = 520;
const HITSTOP_LIGHT = 4;
const HITSTOP_MEDIUM = 7;
const HITSTOP_HEAVY = 11;
const METER_MAX = 100;
const GETUP_FRAMES = 30;
const KNOCKDOWN_FRAMES = 40;
const SUPER_FLASH_FRAMES = 20;

class Projectile {
  constructor(x, y, speed, facingRight, attack, owner) {
    this.x = x;
    this.y = y;
    this.speed = speed * (facingRight ? 1 : -1);
    this.facingRight = facingRight;
    this.attack = attack;
    this.owner = owner;
    this.life = attack.projectileLifetime || 60;
    this.active = true;
    this.hitTarget = false;
    this.width = attack.hitboxes[0].w;
    this.height = attack.hitboxes[0].h;
  }

  update() {
    this.x += this.speed;
    this.life--;
    if (this.life <= 0 || this.x < STAGE_LEFT - 50 || this.x > STAGE_RIGHT + 50) {
      this.active = false;
    }
  }

  getHitbox() {
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height / 2,
      w: this.width,
      h: this.height
    };
  }
}

class Fighter {
  constructor(charData, playerNum, startX) {
    this.char = charData;
    this.playerNum = playerNum;
    this.x = startX;
    this.y = GROUND_Y;
    this.velX = 0;
    this.velY = 0;
    this.facingRight = playerNum === 1;
    this.state = FighterStates.IDLE;
    this.stateFrame = 0;
    this.health = charData.health;
    this.maxHealth = charData.health;
    this.meter = 0;
    this.comboCount = 0;
    this.comboDamage = 0;
    this.comboTimer = 0;
    this.hitstopFrames = 0;
    this.stunFrames = 0;
    this.currentAttack = null;
    this.currentAttackName = '';
    this.attackHit = false;
    this.attackFrame = 0;
    this.cancelWindow = false;
    this.roundsWon = 0;
    this.animTimer = 0;
    this.invincibleFrames = 0;
    this.armorHits = 0;
    this.knockdownTimer = 0;
    this.getupTimer = 0;
    this.superFlashTimer = 0;
    this.lastAttackHitId = 0;
    this.hitId = 0;
    this.multiHitCount = 0;
    this.inputBuffer = [];
    this.heldProp = null;
    this.introWalking = false;
    this.introPosing = false;
  }

  reset(startX) {
    this.x = startX;
    this.y = GROUND_Y;
    this.velX = 0;
    this.velY = 0;
    this.facingRight = this.playerNum === 1;
    this.state = FighterStates.IDLE;
    this.stateFrame = 0;
    this.health = this.char.health;
    this.meter = 0;
    this.comboCount = 0;
    this.comboDamage = 0;
    this.comboTimer = 0;
    this.hitstopFrames = 0;
    this.stunFrames = 0;
    this.currentAttack = null;
    this.currentAttackName = '';
    this.attackHit = false;
    this.attackFrame = 0;
    this.cancelWindow = false;
    this.invincibleFrames = 0;
    this.armorHits = 0;
    this.knockdownTimer = 0;
    this.getupTimer = 0;
    this.superFlashTimer = 0;
    this.hitId = 0;
    this.multiHitCount = 0;
    this.heldProp = null;
    this.introWalking = false;
    this.introPosing = false;
  }

  isGrounded() {
    return this.y >= GROUND_Y;
  }

  isInAir() {
    return this.y < GROUND_Y;
  }

  isActionable() {
    return this.state === FighterStates.IDLE ||
           this.state === FighterStates.WALK_FORWARD ||
           this.state === FighterStates.WALK_BACK ||
           this.state === FighterStates.CROUCH;
  }

  isBlocking() {
    return this.state === FighterStates.BLOCK_HIGH || this.state === FighterStates.BLOCK_LOW;
  }

  isAttacking() {
    return this.state === FighterStates.ATTACK;
  }

  canCancel(targetAttack) {
    if (!this.cancelWindow || !this.currentAttack) return false;
    const cancels = this.currentAttack.cancelInto || [];
    return cancels.includes(targetAttack);
  }

  getHurtboxes() {
    const hb = this.char.hurtboxes;
    let boxes;
    if (this.isInAir()) {
      boxes = hb.air;
    } else if (this.state === FighterStates.CROUCH || this.state === FighterStates.BLOCK_LOW) {
      boxes = hb.crouch;
    } else if (this.state === FighterStates.ATTACK && this.currentAttack &&
               this.currentAttack.lowProfile && this.attackFrame < this.currentAttack.startup) {
      boxes = hb.crouch;
    } else {
      boxes = hb.stand;
    }
    return boxes.map(b => this.transformBox(b));
  }

  getActiveHitboxes() {
    if (this.state !== FighterStates.ATTACK || !this.currentAttack) return [];
    const atk = this.currentAttack;
    const frame = this.attackFrame;
    if (frame >= atk.startup && frame < atk.startup + atk.active) {
      if (this.attackHit && !(atk.hits && atk.hits > 1)) return [];
      return atk.hitboxes.map(b => this.transformBox(b));
    }
    return [];
  }

  transformBox(box) {
    const dir = this.facingRight ? 1 : -1;
    // Scale hitboxes to match sprite rendering (sprites are ~50% screen height,
    // but hitbox values were calibrated for the character's defined height)
    const sc = this.getHitboxScale();
    return {
      x: this.x + box.x * dir * sc - (this.facingRight ? 0 : box.w * sc),
      y: this.y + box.y * sc,
      w: box.w * sc,
      h: box.h * sc
    };
  }

  getHitboxScale() {
    // Fighters are drawn Renderer.fighterHeight() tall; hitboxes are defined for char.height
    return Renderer.fighterHeight() * (this.char.scale || 1) / this.char.height;
  }

  startAttack(attackName) {
    const atk = this.char.attacks[attackName];
    if (!atk) return false;
    if (atk.meterCost && this.meter < atk.meterCost) return false;

    if (atk.meterCost) {
      this.meter -= atk.meterCost;
      if (atk.screenFlash) {
        this.state = FighterStates.SUPER_FLASH;
        this.superFlashTimer = SUPER_FLASH_FRAMES;
        this.currentAttack = atk;
        this.currentAttackName = attackName;
        GameAudio.superActivate();
        return true;
      }
    }

    this.state = FighterStates.ATTACK;
    this.currentAttack = atk;
    this.currentAttackName = attackName;
    this.attackFrame = 0;
    this.attackHit = false;
    this.cancelWindow = false;
    this.multiHitCount = 0;
    this.hitId++;
    if (atk.invincible) this.invincibleFrames = atk.invincible;
    if (atk.armor) this.armorHits = atk.armor;
    return true;
  }

  applyHit(attack, attackerX) {
    const isBlocking = this.isBlocking();
    const correctBlock = isBlocking && (
      (attack.type === 'high' && this.state === FighterStates.BLOCK_HIGH) ||
      (attack.type === 'low' && this.state === FighterStates.BLOCK_LOW) ||
      (attack.type === 'high' && this.state === FighterStates.BLOCK_LOW) ||
      (attack.type !== 'overhead' && isBlocking)
    );

    const overheadBlocked = attack.type === 'overhead' && this.state === FighterStates.BLOCK_HIGH;
    const lowBlocked = attack.type === 'low' && this.state === FighterStates.BLOCK_LOW;
    const highBlocked = attack.type === 'high' && isBlocking;

    const blocked = overheadBlocked || lowBlocked || highBlocked;

    if (this.invincibleFrames > 0) return 'whiff';

    if (this.armorHits > 0) {
      this.armorHits--;
      return 'armor';
    }

    if (blocked) {
      this.state = FighterStates.BLOCKSTUN;
      this.stunFrames = attack.blockstun;
      this.stateFrame = 0;
      const pushDir = this.x < attackerX ? -1 : 1;
      this.velX = attack.pushbackBlock * pushDir;
      this.meter = Math.min(METER_MAX, this.meter + (attack.meterGain || 5) * 0.3);
      GameAudio.block();
      return 'blocked';
    }

    // HIT
    const comboScale = this.getComboScale();
    const scaledDamage = Math.floor(attack.damage * comboScale);
    this.health = Math.max(0, this.health - scaledDamage);
    this.comboCount++;
    this.comboDamage += scaledDamage;
    this.comboTimer = 60;

    const pushDir = this.x < attackerX ? -1 : 1;
    this.velX = attack.pushbackHit * pushDir;

    if (attack.knockdown || this.health <= 0) {
      this.state = FighterStates.KNOCKDOWN;
      this.knockdownTimer = KNOCKDOWN_FRAMES;
      this.velY = -6;
      this.stateFrame = 0;
      if (this.health <= 0) {
        this.state = FighterStates.KO;
        this.velY = -8;
        GameAudio.ko();
      } else {
        GameAudio.hitHeavy();
      }
    } else if (attack.launchHeight) {
      this.velY = attack.launchHeight;
      this.state = FighterStates.HITSTUN;
      this.stunFrames = attack.hitstun;
      this.stateFrame = 0;
      GameAudio.hitHeavy();
    } else {
      this.state = FighterStates.HITSTUN;
      this.stunFrames = attack.hitstun;
      this.stateFrame = 0;
      if (attack.damage >= 90) GameAudio.hitHeavy();
      else if (attack.damage >= 50) GameAudio.hitMedium();
      else GameAudio.hitLight();
    }

    this.meter = Math.min(METER_MAX, this.meter + (attack.meterGain || 5) * 0.5);

    return 'hit';
  }

  getComboScale() {
    const c = this.comboCount;
    if (c <= 1) return 1.0;
    if (c === 2) return 0.9;
    if (c === 3) return 0.8;
    if (c === 4) return 0.7;
    return 0.6;
  }

  getHitstopFrames(attack) {
    if (attack.damage >= 90 || attack.meterCost) return HITSTOP_HEAVY;
    if (attack.damage >= 50) return HITSTOP_MEDIUM;
    return HITSTOP_LIGHT;
  }

  update(input, opponent) {
    this.animTimer++;
    if (this.invincibleFrames > 0) this.invincibleFrames--;
    if (this.comboTimer > 0) {
      this.comboTimer--;
      if (this.comboTimer === 0) {
        this.comboCount = 0;
        this.comboDamage = 0;
      }
    }

    if (this.hitstopFrames > 0) {
      this.hitstopFrames--;
      return;
    }

    // Auto-face opponent
    if (this.isActionable() && this.isGrounded()) {
      this.facingRight = this.x < opponent.x;
    }

    // Determine relative directions
    const forward = this.facingRight ? 'right' : 'left';
    const back = this.facingRight ? 'left' : 'right';
    const holdForward = input[forward];
    const holdBack = input[back];
    const holdDown = input.down;
    const holdUp = input.up;

    switch (this.state) {
      case FighterStates.SUPER_FLASH:
        this.superFlashTimer--;
        if (this.superFlashTimer <= 0) {
          this.state = FighterStates.ATTACK;
          this.attackFrame = 0;
          this.attackHit = false;
          this.cancelWindow = false;
          this.hitId++;
        }
        return;

      case FighterStates.IDLE:
      case FighterStates.WALK_FORWARD:
      case FighterStates.WALK_BACK:
      case FighterStates.CROUCH:
        this.handleActionableState(input, holdForward, holdBack, holdDown, holdUp, forward, back, opponent);
        break;

      case FighterStates.BLOCK_HIGH:
      case FighterStates.BLOCK_LOW:
        this.stunFrames--;
        this.stateFrame++;
        if (this.stunFrames <= 0) {
          this.state = holdDown ? FighterStates.CROUCH : FighterStates.IDLE;
          this.stateFrame = 0;
        }
        break;

      case FighterStates.JUMP:
      case FighterStates.JUMP_FORWARD:
      case FighterStates.JUMP_BACK:
        this.updateAirborne(input);
        break;

      case FighterStates.ATTACK:
        this.updateAttack(input, opponent);
        break;

      case FighterStates.HITSTUN:
        this.stunFrames--;
        this.stateFrame++;
        this.applyGravityAndMovement();
        if (this.stunFrames <= 0 && this.isGrounded()) {
          this.state = FighterStates.IDLE;
          this.stateFrame = 0;
          this.velX = 0;
        }
        break;

      case FighterStates.BLOCKSTUN:
        this.stunFrames--;
        this.stateFrame++;
        this.applyGravityAndMovement();
        if (this.stunFrames <= 0) {
          this.state = FighterStates.IDLE;
          this.stateFrame = 0;
          this.velX = 0;
        }
        break;

      case FighterStates.KNOCKDOWN:
        this.knockdownTimer--;
        this.stateFrame++;
        this.applyGravityAndMovement();
        if (this.knockdownTimer <= 0 && this.isGrounded()) {
          this.state = FighterStates.GETUP;
          this.getupTimer = GETUP_FRAMES;
          this.stateFrame = 0;
        }
        break;

      case FighterStates.GETUP:
        this.getupTimer--;
        this.stateFrame++;
        if (this.getupTimer <= 0) {
          this.state = FighterStates.IDLE;
          this.stateFrame = 0;
        }
        break;

      case FighterStates.KO:
        this.stateFrame++;
        this.applyGravityAndMovement();
        break;
    }

    this.clampPosition();
  }

  handleActionableState(input, holdForward, holdBack, holdDown, holdUp, forward, back, opponent) {
    // Check for attacks first (priority: super > special > heavy > medium > light)
    if (this.meter >= METER_MAX && (input.special1Pressed && input.special2Pressed)) {
      this.startAttack('super');
      return;
    }
    if (input.special2Pressed || InputManager.hasBuffered(this.playerNum, 'special2')) {
      if (this.startAttack('special2')) {
        InputManager.consumeBuffer(this.playerNum, 'special2');
        return;
      }
    }
    if (input.special1Pressed || InputManager.hasBuffered(this.playerNum, 'special1')) {
      if (this.startAttack('special1')) {
        InputManager.consumeBuffer(this.playerNum, 'special1');
        return;
      }
    }
    if (input.heavyPressed || InputManager.hasBuffered(this.playerNum, 'heavy')) {
      const atkName = holdDown ? 'crouch_heavy' : 'stand_heavy';
      if (this.startAttack(atkName)) {
        InputManager.consumeBuffer(this.playerNum, 'heavy');
        return;
      }
    }
    if (input.mediumPressed || InputManager.hasBuffered(this.playerNum, 'medium')) {
      const atkName = holdDown ? 'crouch_medium' : 'stand_medium';
      if (this.startAttack(atkName)) {
        InputManager.consumeBuffer(this.playerNum, 'medium');
        return;
      }
    }
    if (input.lightPressed || InputManager.hasBuffered(this.playerNum, 'light')) {
      const atkName = holdDown ? 'crouch_light' : 'stand_light';
      if (this.startAttack(atkName)) {
        InputManager.consumeBuffer(this.playerNum, 'light');
        return;
      }
    }

    // Movement
    if (holdUp && this.isGrounded()) {
      if (holdForward) {
        this.state = FighterStates.JUMP_FORWARD;
        this.velX = this.char.jumpForwardSpeed * (this.facingRight ? 1 : -1);
      } else if (holdBack) {
        this.state = FighterStates.JUMP_BACK;
        this.velX = this.char.jumpForwardSpeed * (this.facingRight ? -1 : 1);
      } else {
        this.state = FighterStates.JUMP;
        this.velX = 0;
      }
      this.velY = this.char.jumpForce;
      this.stateFrame = 0;
      ParticleSystem.dust(this.x, GROUND_Y);
      return;
    }

    if (holdDown) {
      this.state = FighterStates.CROUCH;
      this.velX = 0;
    } else if (holdForward) {
      this.state = FighterStates.WALK_FORWARD;
      this.velX = this.char.walkSpeed * (this.facingRight ? 1 : -1);
    } else if (holdBack) {
      this.state = FighterStates.WALK_BACK;
      this.velX = -this.char.backWalkSpeed * (this.facingRight ? 1 : -1);
    } else {
      this.state = FighterStates.IDLE;
      this.velX = 0;
    }

    this.x += this.velX;
    this.stateFrame++;
  }

  updateAirborne(input) {
    this.stateFrame++;
    this.velY += this.char.gravity;
    this.x += this.velX;
    this.y += this.velY;

    // Air attack
    if ((input.lightPressed || input.mediumPressed || input.heavyPressed) &&
        this.state !== FighterStates.ATTACK) {
      this.startAttack('air_light');
    }

    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.velY = 0;
      this.velX = 0;
      this.state = FighterStates.IDLE;
      this.stateFrame = 0;
      ParticleSystem.dust(this.x, GROUND_Y);
    }
  }

  updateAttack(input, opponent) {
    this.attackFrame++;
    this.stateFrame++;
    const atk = this.currentAttack;
    if (!atk) {
      this.state = FighterStates.IDLE;
      return;
    }

    // Move forward during attack if specified
    if (atk.moveForward && this.attackFrame >= atk.startup &&
        this.attackFrame < atk.startup + atk.active) {
      this.x += atk.moveForward * (this.facingRight ? 1 : -1);
    }

    // Teleport behind for Flash Step
    if (atk.teleportBehind && this.attackFrame === atk.startup) {
      const behindDist = 60;
      this.x = opponent.x + (opponent.facingRight ? -behindDist : behindDist);
      this.facingRight = !opponent.facingRight;
    }

    // Cancel window: during active frames after hit
    if (this.attackHit && this.attackFrame >= atk.startup &&
        this.attackFrame < atk.startup + atk.active + 4) {
      this.cancelWindow = true;

      // Check for cancel inputs
      const holdDown = input.down;
      if (input.special2Pressed && this.canCancel('special2')) {
        this.startAttack('special2'); return;
      }
      if (input.special1Pressed && this.canCancel('special1')) {
        this.startAttack('special1'); return;
      }
      if (input.heavyPressed) {
        const target = holdDown ? 'crouch_heavy' : 'stand_heavy';
        if (this.canCancel(target)) { this.startAttack(target); return; }
      }
      if (input.mediumPressed) {
        const target = holdDown ? 'crouch_medium' : 'stand_medium';
        if (this.canCancel(target)) { this.startAttack(target); return; }
      }
      if (input.lightPressed) {
        const target = holdDown ? 'crouch_light' : 'stand_light';
        if (this.canCancel(target)) { this.startAttack(target); return; }
      }
    } else {
      this.cancelWindow = false;
    }

    // Whiff sound on startup end
    if (this.attackFrame === atk.startup && !atk.isProjectile) {
      GameAudio.whiff();
    }

    // Attack recovery complete
    const totalFrames = atk.startup + atk.active + atk.recovery;
    if (this.attackFrame >= totalFrames) {
      if (this.isInAir()) {
        this.state = FighterStates.JUMP;
      } else {
        this.state = FighterStates.IDLE;
        this.stateFrame = 0;
      }
      this.currentAttack = null;
      this.currentAttackName = '';
      this.cancelWindow = false;
      this.armorHits = 0;
    }

    this.applyGravityAndMovement();
  }

  applyGravityAndMovement() {
    if (!this.isGrounded()) {
      this.velY += this.char.gravity;
      this.y += this.velY;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.velY = 0;
      }
    }
    // Apply pushback velocity with friction
    if (Math.abs(this.velX) > 0.1) {
      this.x += this.velX;
      this.velX *= 0.85;
    } else {
      this.velX = 0;
    }
  }

  clampPosition() {
    const halfW = this.char.width / 2;
    this.x = Math.max(STAGE_LEFT + halfW, Math.min(STAGE_RIGHT - halfW, this.x));
  }

  checkAutoBlock(opponent) {
    if (!this.isActionable() || this.isInAir()) return;
    const holdingBack = (this.facingRight && this.velX < 0) ||
                        (!this.facingRight && this.velX > 0) ||
                        this.state === FighterStates.WALK_BACK;

    if (holdingBack && opponent.isAttacking()) {
      const holdDown = this.state === FighterStates.CROUCH;
      this.state = holdDown ? FighterStates.BLOCK_LOW : FighterStates.BLOCK_HIGH;
    }
  }
}
