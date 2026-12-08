'use strict';

const Renderer = (() => {
  let canvas, ctx;
  let canvasW, canvasH;

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    SpriteSystem.load();
  }

  function resize() {
    canvasW = window.innerWidth;
    canvasH = window.innerHeight;
    canvas.width = canvasW;
    canvas.height = canvasH;
    GROUND_Y = Math.floor(canvasH * 0.88);
  }

  function getCtx() { return ctx; }
  function getWidth() { return canvasW; }
  function getHeight() { return canvasH; }
  function clear() { ctx.clearRect(0, 0, canvasW, canvasH); }

  function calcCamera(p1, p2) {
    const mid = (p1.x + p2.x) / 2;
    let camX = mid - canvasW / 2;
    return Math.max(STAGE_LEFT - 120, Math.min(STAGE_RIGHT + 120 - canvasW, camX));
  }

  // Sprite scale: target ~40% screen height, per character
  function spriteScale(charType) {
    return (canvasH * 0.40) / SpriteSystem.getFrameH(charType);
  }

  // ======== FIGHTER DRAWING (SPRITE-BASED) ========

  function drawFighter(fighter, camX) {
    if (!SpriteSystem.isLoaded()) return;

    const charType = fighter.char.colors.type;
    const frameIdx = SpriteSystem.stateToFrame(fighter);
    const frame = SpriteSystem.getFrameRect(charType, frameIdx);
    const src = SpriteSystem.getSource(charType);
    if (!src) return;
    const sc = spriteScale(charType);

    const drawW = frame.sw * sc;
    const drawH = frame.sh * sc;

    const screenX = fighter.x - camX;
    const screenY = fighter.y;
    const facing = fighter.facingRight ? 1 : -1;

    // Anchor sprite bottom to fighter's feet position (GROUND_Y)
    const drawY = screenY - drawH;

    ctx.save();

    // Invincibility flash
    if (fighter.invincibleFrames > 0 && fighter.animTimer % 4 < 2) ctx.globalAlpha = 0.35;
    // Hitstop darkening
    if (fighter.hitstopFrames > 0 && fighter.state === FighterStates.HITSTUN) ctx.globalAlpha = 0.65;

    // Position and flip
    ctx.translate(screenX, drawY);
    if (!fighter.facingRight) {
      ctx.scale(-1, 1);
    }

    // Hitstun: slight recoil tilt
    if (fighter.state === FighterStates.HITSTUN) {
      const tilt = Math.min(8, fighter.stateFrame * 1.5);
      ctx.rotate(-tilt * Math.PI / 180 * facing);
    }

    // Knockdown/KO: sprite sheet already has lying-down frame, just slide down slightly
    if (fighter.state === FighterStates.KNOCKDOWN || fighter.state === FighterStates.KO) {
      const p = Math.min(1, fighter.stateFrame / 15);
      ctx.translate(0, drawH * 0.15 * p); // settle toward ground
    }

    // Getup animation: rising from ground
    if (fighter.state === FighterStates.GETUP) {
      const p = fighter.getupTimer / GETUP_FRAMES;
      ctx.translate(0, drawH * 0.15 * p);
    }

    // Attack lunge offset
    if (fighter.state === FighterStates.ATTACK && fighter.currentAttack) {
      const atk = fighter.currentAttack;
      const atkName = fighter.currentAttackName || '';
      const su = fighter.attackFrame < atk.startup;
      const ac = fighter.attackFrame >= atk.startup && fighter.attackFrame < atk.startup + atk.active;

      // Crouch attacks: lower the sprite during active frames
      if (atkName.includes('crouch') && !su) {
        ctx.translate(0, drawH * 0.15);
      }

      if (ac || su) {
        const ext = ac ? 1 : Math.min(1, fighter.attackFrame / Math.max(1, atk.startup * 0.6));
        ctx.translate(ext * 10, 0);
      }
    }

    // Blockstun push
    if (fighter.state === FighterStates.BLOCKSTUN) {
      const rec = Math.min(8, fighter.stateFrame * 2);
      ctx.translate(-rec * facing, 0);
    }

    // Draw the sprite frame
    ctx.drawImage(
      src,
      frame.sx, frame.sy, frame.sw, frame.sh,
      -drawW / 2, 0, drawW, drawH
    );

    // Attack impact flash
    if (fighter.state === FighterStates.ATTACK && fighter.currentAttack) {
      const atk = fighter.currentAttack;
      const ac = fighter.attackFrame >= atk.startup && fighter.attackFrame < atk.startup + atk.active;
      if (ac) {
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(drawW * 0.35, drawH * 0.3, drawW * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // Super flash aura
    if (fighter.state === FighterStates.SUPER_FLASH) {
      const ar = drawW * 0.6 + Math.sin(fighter.animTimer * 0.3) * drawW * 0.1;
      const ag = ctx.createRadialGradient(0, drawH * 0.4, 0, 0, drawH * 0.4, ar);
      ag.addColorStop(0, 'rgba(250,204,21,0.35)');
      ag.addColorStop(0.5, 'rgba(220,38,38,0.15)');
      ag.addColorStop(1, 'transparent');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(0, drawH * 0.4, ar, 0, Math.PI * 2);
      ctx.fill();
    }

    // KO stars - orbit above the character's head area
    if (fighter.state === FighterStates.KO && fighter.stateFrame > 30) {
      const sp = (fighter.stateFrame - 30) * 0.08;
      ctx.font = `bold ${16 * sc}px sans-serif`;
      ctx.fillStyle = '#facc15';
      ctx.textAlign = 'center';
      // Position stars near the top of the sprite (head area)
      const starY = drawH * 0.15;
      const starRadius = 22 * sc;
      for (let i = 0; i < 4; i++) {
        const a = sp + i * (Math.PI * 2 / 4);
        const sx = Math.cos(a) * starRadius;
        const sy = starY + Math.sin(a * 1.5) * 8 * sc;
        ctx.fillText('\u2605', sx, sy);
      }
    }

    ctx.restore();

    // Ground shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    const shadowW = drawW * 0.5;
    const shadowH = 6 * sc;
    ctx.beginPath();
    ctx.ellipse(screenX, GROUND_Y + 3, shadowW, shadowH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (typeof InputManager !== 'undefined' && InputManager.isDebug()) drawDebugBoxes(fighter, camX);
  }

  // ======== PROJECTILE (kept as canvas drawing) ========

  function shade(hex, amt) {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    const n = parseInt(c, 16);
    const R = Math.min(255, Math.max(0, (n >> 16) + amt));
    const G = Math.min(255, Math.max(0, ((n >> 8) & 0xFF) + amt));
    const B = Math.min(255, Math.max(0, (n & 0xFF) + amt));
    return `rgb(${R},${G},${B})`;
  }

  function drawProjectile(proj, camX) {
    const x = proj.x - camX, y = proj.y;
    const col = proj.owner.char.colors.gloves || '#facc15';
    const sc = spriteScale(proj.owner.char.colors.type);
    const sz = proj.width * 0.15 * sc;
    const charType = proj.owner.char.colors.type;

    if (charType === 'lawyer') {
      // Spinning paper document
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Date.now() * 0.01);
      ctx.fillStyle = '#0d0d0d';
      ctx.fillRect(-sz * 0.5 - 2, -sz * 0.6 - 2, sz + 4, sz * 1.2 + 4);
      ctx.fillStyle = '#f5f0e0';
      ctx.fillRect(-sz * 0.5, -sz * 0.6, sz, sz * 1.2);
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 0.5;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-sz * 0.3, -sz * 0.4 + i * sz * 0.25);
        ctx.lineTo(sz * 0.3, -sz * 0.4 + i * sz * 0.25);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // Energy ball
      const g = ctx.createRadialGradient(x, y, 0, x, y, sz);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.3, col);
      g.addColorStop(0.7, shade(col, -20));
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, sz, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0d0d0d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, sz * 0.8, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Trail
    const dir = proj.facingRight ? -1 : 1;
    for (let i = 1; i <= 4; i++) {
      ctx.globalAlpha = 0.25 / i;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x + dir * i * 9, y, sz * (0.65 - i * 0.1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ======== DEBUG ========

  function drawDebugBoxes(fighter, camX) {
    fighter.getHurtboxes().forEach(b => {
      ctx.strokeStyle = 'rgba(0,255,0,0.6)';
      ctx.lineWidth = 1;
      ctx.strokeRect(b.x - camX, b.y, b.w, b.h);
    });
    fighter.getActiveHitboxes().forEach(b => {
      ctx.fillStyle = 'rgba(255,0,0,0.3)';
      ctx.strokeStyle = 'rgba(255,0,0,0.8)';
      ctx.fillRect(b.x - camX, b.y, b.w, b.h);
      ctx.strokeRect(b.x - camX, b.y, b.w, b.h);
    });
  }

  return { init, clear, resize, getCtx, getWidth, getHeight, calcCamera, drawFighter, drawProjectile, drawDebugBoxes };
})();
