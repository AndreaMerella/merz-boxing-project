'use strict';

const Engine = (() => {
  const TICK_RATE = 1000 / 60;
  const GameState = {
    MENU: 'menu',
    CHAR_SELECT: 'char_select',
    FIGHTING: 'fighting',
    ROUND_INTRO: 'round_intro',
    ROUND_END: 'round_end',
    MATCH_END: 'match_end'
  };

  let state = GameState.MENU;
  let accumulator = 0;
  let lastTime = 0;
  let running = false;

  let p1 = null;
  let p2 = null;
  let projectiles = [];
  let roundTimer = 99;
  let roundTimerFrames = 0;
  let currentRound = 1;
  let maxRounds = 3;
  let roundsToWin = 2;
  let introTimer = 0;
  let roundEndTimer = 0;
  let isVsAI = true;
  let isPaused = false;

  function init() {
    InputManager.init();
    GameAudio.init();
    Renderer.init(document.getElementById('gameCanvas'));
    Stage.loadBackgrounds();
    StagePropsManager.loadImages();

    // Pause / back to menu with Escape
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Escape') return;
      if (state === GameState.FIGHTING || state === GameState.ROUND_INTRO) {
        isPaused = !isPaused;
        const pauseEl = document.getElementById('pauseScreen');
        if (isPaused) {
          pauseEl.classList.add('active');
        } else {
          pauseEl.classList.remove('active');
        }
      }
    });
  }

  function setState(newState) { state = newState; }
  function getState() { return state; }

  function setupMatch(char1Data, char2Data, vsAI) {
    p1 = new Fighter(char1Data, 1, STAGE_LEFT + 180);
    p2 = new Fighter(char2Data, 2, STAGE_RIGHT - 180);
    isVsAI = vsAI;
    projectiles = [];
    currentRound = 1;
    p1.roundsWon = 0;
    p2.roundsWon = 0;
    // Stage already picked by startMatch() before VS screen;
    // only pick if not set yet (e.g. rematch keeps the same stage)
    StagePropsManager.initStage(Stage.getCurrentKey());
    startRound();
  }

  function startRound() {
    // Start stage music on first round
    if (currentRound === 1) {
      GameAudio.startMusic(Stage.getCurrentKey());
    }
    p1.reset(STAGE_LEFT + 180);
    p2.reset(STAGE_RIGHT - 180);
    p1.facingRight = true;
    p2.facingRight = false;
    p1.roundsWon = p1.roundsWon;
    p2.roundsWon = p2.roundsWon;
    projectiles = [];
    roundTimer = 99;
    roundTimerFrames = 0;
    ParticleSystem.clear();
    HUD.reset();
    state = GameState.ROUND_INTRO;
    introTimer = 120;
    GameAudio.roundBell();
    HUD.showAnnounce(`ROUND ${currentRound}`, 80);
  }

  function start() {
    if (running) return;
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function loop(now) {
    if (!running) return;
    const dt = now - lastTime;
    lastTime = now;
    accumulator += Math.min(dt, 100); // cap to prevent spiral

    while (accumulator >= TICK_RATE) {
      fixedUpdate();
      accumulator -= TICK_RATE;
    }

    render(accumulator / TICK_RATE);
    requestAnimationFrame(loop);
  }

  function fixedUpdate() {
    if (isPaused) {
      InputManager.endFrame();
      return;
    }
    if (state === GameState.MENU || state === GameState.CHAR_SELECT || state === GameState.MATCH_END) {
      InputManager.endFrame();
      return;
    }

    if (state === GameState.ROUND_INTRO) {
      introTimer--;
      if (introTimer === 40) {
        HUD.showAnnounce('FIGHT!', 40);
      }
      if (introTimer <= 0) {
        state = GameState.FIGHTING;
      }
      InputManager.endFrame();
      return;
    }

    if (state === GameState.ROUND_END) {
      roundEndTimer--;
      if (roundEndTimer <= 0) {
        checkMatchEnd();
      }
      // Still update physics for knockdown animations
      p1.update(emptyInput(), p2);
      p2.update(emptyInput(), p1);
      ParticleSystem.update();
      Stage.update();
      InputManager.endFrame();
      return;
    }

    if (state !== GameState.FIGHTING) {
      InputManager.endFrame();
      return;
    }

    // Get inputs
    const input1 = InputManager.mergeGamepad(InputManager.getBufferedInput(1));
    const input2 = isVsAI ? AIController.getInput(p2, p1) : InputManager.getBufferedInput(2);

    // Prop pickup / throw mechanics — BEFORE fighter update so down+J
    // picks up props instead of triggering crouch_light attack
    const p1PropConsumed = handlePropInteraction(p1, input1);
    const p2PropConsumed = handlePropInteraction(p2, input2);

    // If prop was picked up or thrown, consume the light press so fighter
    // doesn't also start an attack
    if (p1PropConsumed) { input1.lightPressed = false; input1.light = false; }
    if (p2PropConsumed) { input2.lightPressed = false; input2.light = false; }

    // Auto-block detection
    p1.checkAutoBlock(p2);
    p2.checkAutoBlock(p1);

    // Update fighters
    p1.update(input1, p2);
    p2.update(input2, p1);

    // Collision: prevent overlap
    resolveBodyCollision(p1, p2);

    // Hit detection
    checkHits(p1, p2);
    checkHits(p2, p1);

    // Projectile spawning
    checkProjectileSpawn(p1);
    checkProjectileSpawn(p2);

    // Update projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const proj = projectiles[i];
      proj.update();
      if (!proj.active) {
        projectiles.splice(i, 1);
        continue;
      }
      // Check projectile hits
      const target = proj.owner === p1 ? p2 : p1;
      if (!proj.hitTarget) {
        const pBox = proj.getHitbox();
        const tBoxes = target.getHurtboxes();
        for (const tb of tBoxes) {
          if (boxOverlap(pBox, tb)) {
            const result = target.applyHit(proj.attack, proj.x);
            proj.hitTarget = true;
            if (result === 'hit') {
              const hs = p1.getHitstopFrames(proj.attack);
              target.hitstopFrames = hs;
              ParticleSystem.burstHit(proj.x, proj.y, 12);
              Stage.triggerShake(3, 6);
            } else if (result === 'blocked') {
              ParticleSystem.burstBlock(proj.x, proj.y);
            }
            proj.active = false;
            break;
          }
        }
      }
    }

    // Round timer
    roundTimerFrames++;
    if (roundTimerFrames >= 60) {
      roundTimerFrames = 0;
      roundTimer--;
      if (roundTimer <= 0) {
        endRound();
      }
    }

    // KO check
    if (p1.state === FighterStates.KO && p1.isGrounded()) {
      endRound();
    }
    if (p2.state === FighterStates.KO && p2.isGrounded()) {
      endRound();
    }

    ParticleSystem.update();
    Stage.update();
    StagePropsManager.update(p1, p2);
    HUD.update(p1, p2);
    InputManager.endFrame();
  }

  function handlePropInteraction(fighter, input) {
    if (!fighter.isActionable() || !fighter.isGrounded()) return false;

    if (fighter.heldProp) {
      // Holding a prop — light press throws it
      if (input.lightPressed) {
        fighter.heldProp.throw(fighter.facingRight);
        fighter.heldProp = null;
        GameAudio.propThrow();
        return true;
      }
    } else if (input.down && input.lightPressed) {
      // Down + light near a pickable prop — try to pick up
      const picked = StagePropsManager.tryPickUp(fighter);
      if (picked) {
        fighter.heldProp = picked;
        GameAudio.propPickup();
        return true;
      }
    }
    return false;
  }

  function checkProjectileSpawn(fighter) {
    if (fighter.state === FighterStates.ATTACK && fighter.currentAttack &&
        fighter.currentAttack.isProjectile && fighter.attackFrame === fighter.currentAttack.startup) {
      const proj = new Projectile(
        fighter.x + (fighter.facingRight ? 40 : -40),
        fighter.y - fighter.char.height * 0.6,
        fighter.currentAttack.projectileSpeed,
        fighter.facingRight,
        fighter.currentAttack,
        fighter
      );
      projectiles.push(proj);
    }
  }

  function checkHits(attacker, defender) {
    if (attacker.state !== FighterStates.ATTACK) return;
    if (!attacker.currentAttack || attacker.currentAttack.isProjectile) return;

    const hitboxes = attacker.getActiveHitboxes();
    if (hitboxes.length === 0) return;

    const hurtboxes = defender.getHurtboxes();
    for (const hb of hitboxes) {
      for (const hurt of hurtboxes) {
        if (boxOverlap(hb, hurt)) {
          if (attacker.lastAttackHitId === attacker.hitId) {
            // Multi-hit check
            if (attacker.currentAttack.hits && attacker.currentAttack.hits > 1) {
              const hitInterval = Math.floor(attacker.currentAttack.active / attacker.currentAttack.hits);
              const hitFrame = attacker.attackFrame - attacker.currentAttack.startup;
              if (hitFrame % hitInterval !== 0) return;
            } else {
              return; // Already hit this attack
            }
          }

          const result = defender.applyHit(attacker.currentAttack, attacker.x);

          if (result === 'hit') {
            attacker.attackHit = true;
            attacker.lastAttackHitId = attacker.hitId;
            attacker.meter = Math.min(METER_MAX, attacker.meter + (attacker.currentAttack.meterGain || 5));

            const hitstop = attacker.getHitstopFrames(attacker.currentAttack);
            attacker.hitstopFrames = hitstop;
            defender.hitstopFrames = hitstop;

            // Visual effects
            const impactX = (hb.x + hb.w / 2 + hurt.x + hurt.w / 2) / 2;
            const impactY = (hb.y + hb.h / 2 + hurt.y + hurt.h / 2) / 2;
            const particleCount = attacker.currentAttack.damage >= 90 ? 20 : (attacker.currentAttack.damage >= 50 ? 14 : 8);
            ParticleSystem.burstHit(impactX, impactY, particleCount);

            if (attacker.currentAttack.damage >= 90) {
              Stage.triggerShake(6, 10);
            } else if (attacker.currentAttack.damage >= 50) {
              Stage.triggerShake(3, 6);
            } else {
              Stage.triggerShake(1.5, 3);
            }

            if (attacker.currentAttack.screenFlash) {
              Stage.triggerFlash();
            }

            if (defender.state === FighterStates.KO) {
              ParticleSystem.koExplosion(impactX, impactY);
              Stage.triggerShake(10, 20);
              Stage.triggerFlash();
            }
          } else if (result === 'blocked') {
            attacker.attackHit = true;
            attacker.lastAttackHitId = attacker.hitId;
            const impactX = (hb.x + hb.w / 2);
            const impactY = (hb.y + hb.h / 2);
            ParticleSystem.burstBlock(impactX, impactY);
            attacker.hitstopFrames = 2;
            defender.hitstopFrames = 2;
          }
          return;
        }
      }
    }
  }

  function resolveBodyCollision(a, b) {
    const scA = a.getHitboxScale();
    const scB = b.getHitboxScale();
    const halfWA = (a.char.width * scA) / 2;
    const halfWB = (b.char.width * scB) / 2;
    const overlap = (halfWA + halfWB) - Math.abs(a.x - b.x);

    if (overlap > 0 && Math.abs(a.y - b.y) < 50 * scA) {
      const push = overlap / 2 + 1;
      if (a.x < b.x) {
        a.x -= push;
        b.x += push;
      } else {
        a.x += push;
        b.x -= push;
      }
      a.clampPosition();
      b.clampPosition();
    }
  }

  function boxOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x &&
           a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function endRound() {
    if (state === GameState.ROUND_END || state === GameState.MATCH_END) return;
    state = GameState.ROUND_END;
    roundEndTimer = 120;

    if (p1.health <= 0 && p2.health > 0) {
      p2.roundsWon++;
      HUD.showAnnounce('K.O.', 90);
    } else if (p2.health <= 0 && p1.health > 0) {
      p1.roundsWon++;
      HUD.showAnnounce('K.O.', 90);
    } else if (roundTimer <= 0) {
      if (p1.health > p2.health) {
        p1.roundsWon++;
        HUD.showAnnounce('TIME!', 90);
      } else if (p2.health > p1.health) {
        p2.roundsWon++;
        HUD.showAnnounce('TIME!', 90);
      } else {
        HUD.showAnnounce('DRAW', 90);
      }
    }
  }

  function checkMatchEnd() {
    if (p1.roundsWon >= roundsToWin || p2.roundsWon >= roundsToWin) {
      state = GameState.MATCH_END;
      const winner = p1.roundsWon >= roundsToWin ? p1 : p2;
      GameAudio.stopMusic();
      GameAudio.roundBell();

      // Show match end screen
      const endScreen = document.getElementById('matchEndScreen');
      const title = document.getElementById('matchEndTitle');
      const sub = document.getElementById('matchEndSub');
      title.textContent = winner.health <= 0 ? 'DOUBLE K.O.' : 'K.O.';
      sub.textContent = `${winner.char.name} WINS!`;
      endScreen.classList.add('active');
    } else {
      currentRound++;
      startRound();
    }
  }

  function emptyInput() {
    return {
      up: false, down: false, left: false, right: false,
      light: false, medium: false, heavy: false,
      special1: false, special2: false,
      lightPressed: false, mediumPressed: false, heavyPressed: false,
      special1Pressed: false, special2Pressed: false
    };
  }

  function render(alpha) {
    if (state === GameState.MENU || state === GameState.CHAR_SELECT) return;
    if (!p1 || !p2) return;

    const ctx = Renderer.getCtx();
    const w = Renderer.getWidth();
    const h = Renderer.getHeight();

    Renderer.clear();

    const camX = Renderer.calcCamera(p1, p2);

    // Stage
    Stage.render(ctx, w, h, camX);

    // Subtle dark gradient at the bottom to mask any gap between background ground and GROUND_Y
    const gradTop = GROUND_Y - 10;
    const gradBot = h;
    const groundGrad = ctx.createLinearGradient(0, gradTop, 0, gradBot);
    groundGrad.addColorStop(0, 'rgba(0,0,0,0)');
    groundGrad.addColorStop(0.15, 'rgba(0,0,0,0.25)');
    groundGrad.addColorStop(0.5, 'rgba(0,0,0,0.55)');
    groundGrad.addColorStop(1, 'rgba(0,0,0,0.8)');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, gradTop, w, gradBot - gradTop);

    // Stage props (behind fighters)
    StagePropsManager.render(ctx, camX, h);

    // Projectiles
    for (const proj of projectiles) {
      Renderer.drawProjectile(proj, camX);
    }

    // Fighters (draw back one first)
    const backFighter = p1.x < p2.x ? p1 : p2;
    const frontFighter = p1.x < p2.x ? p2 : p1;
    Renderer.drawFighter(backFighter, camX, backFighter === p1 ? p2 : p1);
    Renderer.drawFighter(frontFighter, camX, frontFighter === p1 ? p2 : p1);

    // Particles
    ParticleSystem.render(ctx, camX);

    // HUD
    HUD.render(ctx, w, h, p1, p2, roundTimer, currentRound);

    // Super flash overlay
    if (p1.state === FighterStates.SUPER_FLASH || p2.state === FighterStates.SUPER_FLASH) {
      const sf = p1.state === FighterStates.SUPER_FLASH ? p1 : p2;
      const alpha = Math.min(0.5, sf.superFlashTimer / SUPER_FLASH_FRAMES);
      ctx.fillStyle = `rgba(250, 204, 21, ${alpha * 0.3})`;
      ctx.fillRect(0, 0, w, h);
      ParticleSystem.superAura(sf.x, sf.y, ...hexToRgb(sf.char.colors.gloves));
    }
  }

  function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)] : [255, 200, 50];
  }

  function getP1() { return p1; }
  function getP2() { return p2; }
  function getRound() { return currentRound; }
  function getTimer() { return roundTimer; }

  function resumeGame() {
    isPaused = false;
    document.getElementById('pauseScreen').classList.remove('active');
  }

  function quitToMenu() {
    isPaused = false;
    document.getElementById('pauseScreen').classList.remove('active');
    state = GameState.MENU;
    GameAudio.stopMusic();
  }

  return {
    init, start, setState, getState,
    setupMatch, startRound, resumeGame, quitToMenu,
    getP1, getP2, getRound, getTimer,
    GameState
  };
})();
