'use strict';

const Engine = (() => {
  const TICK_RATE = 1000 / 60;
  const GameState = {
    MENU: 'menu',
    CHAR_SELECT: 'char_select',
    VS_SCREEN: 'vs_screen',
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

  // VS screen state
  let vsTimer = 0;
  let pendingMatch = null;
  let vsSkipRequested = false;

  // What the winner's screen and the poster tell about the match
  let stats = null;
  let slowMs = 0; // slow motion after the last punch, in real milliseconds

  function init() {
    InputManager.init();
    GameAudio.init();
    Renderer.init(document.getElementById('gameCanvas'));
    Stage.loadBackgrounds();
    StagePropsManager.loadImages();

    // Keyboard handlers
    window.addEventListener('keydown', (e) => {
      // VS screen skip — any key
      if (state === GameState.VS_SCREEN) {
        vsSkipRequested = true;
        return;
      }
      // Pause / back to menu with Escape
      if (e.code !== 'Escape') return;
      togglePause();
    });
    // VS screen skip: a tap works too
    window.addEventListener('pointerdown', () => { if (state === GameState.VS_SCREEN) vsSkipRequested = true; });
    // Leaving the app mid-fight pauses it
    document.addEventListener('visibilitychange', () => { if (document.hidden && !isPaused) togglePause(); });
  }

  function togglePause() {
    if (state !== GameState.FIGHTING && state !== GameState.ROUND_INTRO) return;
    isPaused = !isPaused;
    document.getElementById('pauseScreen').classList.toggle('active', isPaused);
  }
  function getPaused() { return isPaused; }

  function setState(newState) { state = newState; }
  function getState() { return state; }

  function setupMatch(char1Data, char2Data, vsAI) {
    p1 = new Fighter(char1Data, 1, STAGE_LEFT + 180);
    p2 = new Fighter(char2Data, 2, STAGE_RIGHT - 180);
    isVsAI = vsAI;
    projectiles = [];
    currentRound = 1;
    stats = { combo: 0, lost: 0, seconds: 0, ko: false };
    slowMs = 0;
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
    // Round 1: longer intro for entrance walk-in; subsequent rounds: standard
    introTimer = currentRound === 1 ? 210 : 120;
    if (currentRound > 1) {
      GameAudio.roundBell();
      HUD.showAnnounce(`ROUND ${currentRound}`, 80);
    }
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
    const step = Math.min(dt, 100); // cap to prevent spiral
    if (slowMs > 0 && !isPaused) slowMs -= step;
    accumulator += slowMs > 0 && !isPaused ? step * 0.3 : step;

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

    // VS screen countdown + skip
    if (state === GameState.VS_SCREEN) {
      vsTimer--;
      if (vsSkipRequested) vsTimer = 0;
      vsSkipRequested = false;
      if (vsTimer <= 0 && pendingMatch) {
        const m = pendingMatch;
        pendingMatch = null;
        if (m.onReady) m.onReady();
        setupMatch(m.c1, m.c2, m.vsAI);
      }
      InputManager.endFrame();
      return;
    }

    if (state === GameState.ROUND_INTRO) {
      introTimer--;

      // Round 1 entrance walk-in animation (210 frames total)
      if (currentRound === 1 && introTimer > 90) {
        const walkPhase = 210 - introTimer; // 0..119
        if (walkPhase < 90) {
          // Lerp fighters from edges to marks with ease-out
          const t = walkPhase / 90;
          const ease = 1 - Math.pow(1 - t, 3);
          const p1Start = STAGE_LEFT + 40;
          const p1End = STAGE_LEFT + 180;
          const p2Start = STAGE_RIGHT - 40;
          const p2End = STAGE_RIGHT - 180;
          p1.x = p1Start + (p1End - p1Start) * ease;
          p2.x = p2Start + (p2End - p2Start) * ease;
          p1.introWalking = true;
          p2.introWalking = true;
          p1.introPosing = false;
          p2.introPosing = false;
          p1.animTimer++;
          p2.animTimer++;
        } else {
          // Pose phase (frames 90..119)
          p1.introWalking = false;
          p2.introWalking = false;
          p1.introPosing = true;
          p2.introPosing = true;
        }
        // Ring bell at frame 90 (walk complete)
        if (walkPhase === 90) {
          GameAudio.roundBell();
        }
        // Show ROUND X at frame 80
        if (walkPhase === 80) {
          HUD.showAnnounce(`ROUND ${currentRound}`, 80);
        }
      } else {
        // Clear intro flags
        if (p1) { p1.introWalking = false; p1.introPosing = false; }
        if (p2) { p2.introWalking = false; p2.introPosing = false; }
      }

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
      HUD.update(p1, p2);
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

    if (p2.comboTimer > 0) stats.combo = Math.max(stats.combo, p2.comboCount);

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
    // Don't check hits during hitstop — attackFrame is frozen so multi-hit
    // interval check would re-trigger on the same frame every tick
    if (attacker.hitstopFrames > 0 || defender.hitstopFrames > 0) return;

    const hitboxes = attacker.getActiveHitboxes();
    if (hitboxes.length === 0) return;

    const hurtboxes = defender.getHurtboxes();
    for (const hb of hitboxes) {
      for (const hurt of hurtboxes) {
        if (boxOverlap(hb, hurt)) {
          if (attacker.lastAttackHitId === attacker.hitId) {
            // Multi-hit check
            if (attacker.currentAttack.hits && attacker.currentAttack.hits > 1) {
              // Stop if we've already landed all hits for this attack
              if (attacker.multiHitCount >= attacker.currentAttack.hits) return;
              const hitInterval = Math.floor(attacker.currentAttack.active / attacker.currentAttack.hits);
              const hitFrame = attacker.attackFrame - attacker.currentAttack.startup;
              if (hitFrame % hitInterval !== 0) return;
            } else {
              return; // Already hit this attack
            }
          }

          // For multi-hit attacks, divide damage per hit
          const atk = attacker.currentAttack;
          const hitAtk = (atk.hits && atk.hits > 1)
            ? Object.assign({}, atk, { damage: Math.ceil(atk.damage / atk.hits) })
            : atk;
          const result = defender.applyHit(hitAtk, attacker.x);

          if (result === 'hit') {
            attacker.attackHit = true;
            attacker.lastAttackHitId = attacker.hitId;
            if (atk.hits && atk.hits > 1) attacker.multiHitCount++;
            attacker.meter = Math.min(METER_MAX, attacker.meter + (atk.meterGain || 5));

            const hitstop = attacker.getHitstopFrames(attacker.currentAttack);
            attacker.hitstopFrames = hitstop;
            defender.hitstopFrames = hitstop;

            // Visual effects
            const impactX = (hb.x + hb.w / 2 + hurt.x + hurt.w / 2) / 2;
            const impactY = (hb.y + hb.h / 2 + hurt.y + hurt.h / 2) / 2;
            const totalDmg = atk.damage;
            const particleCount = totalDmg >= 90 ? 20 : (totalDmg >= 50 ? 14 : 8);
            // Signature hit particles
            const hp = atk.hitParticles;
            if (hp === 'flour') { ParticleSystem.flourBurst(impactX, impactY); }
            else if (hp === 'paper') { ParticleSystem.paperBurst(impactX, impactY); }
            else if (hp === 'flare') { ParticleSystem.flareBurst(impactX, impactY); }
            else if (hp === 'steel') { ParticleSystem.steelSparks(impactX, impactY); }
            else { ParticleSystem.burstHit(impactX, impactY, particleCount); }

            if (totalDmg >= 90) {
              Stage.triggerShake(6, 10);
            } else if (totalDmg >= 50) {
              Stage.triggerShake(3, 6);
            } else {
              Stage.triggerShake(1.5, 3);
            }

            if (atk.screenFlash) {
              Stage.triggerFlash();
            }

            if (defender.state === FighterStates.KO) {
              ParticleSystem.koExplosion(impactX, impactY);
              Stage.triggerShake(10, 20);
              slowMs = 1100;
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
    const halfWA = (a.char.width * scA) * 0.6;
    const halfWB = (b.char.width * scB) * 0.6;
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
    stats.lost += p1.maxHealth - Math.max(0, p1.health);
    stats.seconds += 99 - roundTimer;
    stats.ko = p2.health <= 0;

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
      const winnerIsP1 = p1.roundsWon >= roundsToWin;
      GameAudio.stopMusic();
      GameAudio.roundBell();

      // Delegate to Game for arcade ladder handling
      if (typeof Game !== 'undefined' && Game.handleMatchEnd) {
        Game.handleMatchEnd(winnerIsP1);
      } else {
        // Fallback
        const endScreen = document.getElementById('matchEndScreen');
        const title = document.getElementById('matchEndTitle');
        const sub = document.getElementById('matchEndSub');
        const winner = winnerIsP1 ? p1 : p2;
        title.textContent = 'K.O.';
        sub.textContent = `${winner.char.name} WINS!`;
        endScreen.classList.add('active');
      }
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
    if (state === GameState.MENU || state === GameState.CHAR_SELECT || state === GameState.VS_SCREEN) return;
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
  function getStats() { return stats; }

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

  function enterVsScreen(c1, c2, vsAI, onReady) {
    pendingMatch = { c1, c2, vsAI, onReady };
    vsTimer = c2.isBoss ? 270 : 150; // 2.5 seconds at 60fps, longer for the boss's entrance
    vsSkipRequested = false;
    state = GameState.VS_SCREEN;
  }

  return {
    init, start, setState, getState,
    setupMatch, startRound, resumeGame, quitToMenu, enterVsScreen, togglePause, isPaused: getPaused,
    getP1, getP2, getRound, getTimer, getStats,
    GameState
  };
})();
