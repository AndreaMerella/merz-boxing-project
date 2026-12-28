'use strict';

const Renderer = (() => {
  let canvas, ctx;
  let canvasW, canvasH;

  // The game always thinks in a 720 px high view; the width follows the screen (within limits).
  // The canvas is then scaled to fit, sharp on retina screens.
  const VH = 720;
  let cssScale = 1, pxScale = 1, offX = 0, offY = 0;
  let tint = null, tintCtx = null;

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => setTimeout(resize, 200));
    SpriteSystem.load();
  }

  // the page's real size; window.innerWidth can be stale after a phone turns
  const root = document.documentElement;
  let seenW = 0, seenH = 0;
  function resize() {
    const W = seenW = root.clientWidth, H = seenH = root.clientHeight;
    canvasH = VH;
    canvasW = Math.round(Math.max(960, Math.min(1280, VH * W / H)));
    cssScale = Math.min(W / canvasW, H / canvasH);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    pxScale = cssScale * dpr;
    canvas.width = Math.round(canvasW * pxScale);
    canvas.height = Math.round(canvasH * pxScale);
    const cw = canvasW * cssScale, ch = canvasH * cssScale;
    offX = (W - cw) / 2; offY = (H - ch) / 2;
    Object.assign(canvas.style, { width: cw + 'px', height: ch + 'px', position: 'absolute', left: offX + 'px', top: offY + 'px' });
    ctx.setTransform(pxScale, 0, 0, pxScale, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    GROUND_Y = Math.floor(canvasH * 0.88);
  }
  // window point -> game point
  function toGame(x, y) { return { x: (x - offX) / cssScale, y: (y - offY) / cssScale }; }
  function getRect() { return { x: offX, y: offY, w: canvasW * cssScale, h: canvasH * cssScale, scale: cssScale }; }

  function getCtx() { return ctx; }
  function getWidth() { return canvasW; }
  function getHeight() { return canvasH; }
  function clear() {
    if (root.clientWidth !== seenW || root.clientHeight !== seenH) resize();
    ctx.setTransform(pxScale, 0, 0, pxScale, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(0, 0, canvasW, canvasH);
  }

  function calcCamera(p1, p2) {
    const mid = (p1.x + p2.x) / 2;
    let camX = mid - canvasW / 2;
    return Math.max(STAGE_LEFT - 120, Math.min(STAGE_RIGHT + 120 - canvasW, camX));
  }

  // Every fighter stands the same height on screen
  const SPRITE_H = 0.47;
  function spriteScale(charType) {
    return (canvasH * SPRITE_H) / SpriteSystem.getFrameH(charType);
  }
  function fighterHeight() { return canvasH * SPRITE_H; }

  // ======== FIGHTER DRAWING ========

  function drawFighter(fighter, camX) {
    if (!SpriteSystem.isLoaded()) return;
    const charType = fighter.char.colors.type;
    const src = SpriteSystem.getSource(fighter.char.colors.sprite || charType);
    if (!src) return;
    const P = SpriteSystem.pose(fighter);
    const f = SpriteSystem.raw(charType, P.frame);
    const big = fighter.char.scale || 1;
    const sc = spriteScale(charType) * big, Hf = fighterHeight() * big;
    const dir = fighter.facingRight ? 1 : -1;
    const fx = fighter.x - camX + P.x * Hf * dir, fy = fighter.y + P.y * Hf;
    const w = f[2] * sc, h = f[3] * sc, ax = f[4] * sc, ay = f[5] * sc;

    // shadow: smaller when in the air
    const lift = Math.max(0, GROUND_Y - fighter.y);
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${0.38 * Math.max(0.3, 1 - lift / 260)})`;
    ctx.beginPath();
    ctx.ellipse(fighter.x - camX, GROUND_Y + 3, Hf * 0.2 * Math.max(0.5, 1 - lift / 300), Hf * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const blit = (alpha, back) => {
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(fx - back * Hf * dir, fy);
      ctx.scale(dir, 1);
      ctx.rotate(P.rot);
      ctx.scale(P.sx, P.sy);
      ctx.drawImage(src, f[0], f[1], f[2], f[3], -ax, -ay, w, h);
      ctx.restore();
    };

    ctx.save();
    if (fighter.invincibleFrames > 0 && fighter.animTimer % 4 < 2) ctx.globalAlpha = 0.4;
    if (P.ghost > 0.02) { blit(0.16 * P.ghost, 0.09); blit(0.3 * P.ghost, 0.045); }
    blit(1, 0);

    // white flash on a clean hit
    if (P.flash > 0) {
      if (!tint) { tint = document.createElement('canvas'); tintCtx = tint.getContext('2d'); }
      const tw = Math.ceil(w * 1.2) + 4, th = Math.ceil(h * 1.2) + 4;
      if (tint.width < tw || tint.height < th) { tint.width = Math.max(tint.width, tw); tint.height = Math.max(tint.height, th); }
      tintCtx.clearRect(0, 0, tint.width, tint.height);
      tintCtx.globalCompositeOperation = 'source-over';
      tintCtx.drawImage(src, f[0], f[1], f[2], f[3], 2, 2, w, h);
      tintCtx.globalCompositeOperation = 'source-atop';
      tintCtx.fillStyle = '#fff'; tintCtx.fillRect(0, 0, tint.width, tint.height);
      ctx.save();
      ctx.globalAlpha *= P.flash;
      ctx.translate(fx, fy); ctx.scale(dir, 1); ctx.rotate(P.rot); ctx.scale(P.sx, P.sy);
      ctx.drawImage(tint, 0, 0, w + 4, h + 4, -ax - 2, -ay - 2, w + 4, h + 4);
      ctx.restore();
    }

    // Super flash aura
    if (fighter.state === FighterStates.SUPER_FLASH) {
      const ar = Hf * 0.45 + Math.sin(fighter.animTimer * 0.3) * Hf * 0.05;
      const cy = fy - Hf * 0.55;
      const ag = ctx.createRadialGradient(fx, cy, 0, fx, cy, ar);
      ag.addColorStop(0, 'rgba(250,204,21,0.35)');
      ag.addColorStop(0.5, 'rgba(220,38,38,0.15)');
      ag.addColorStop(1, 'transparent');
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(fx, cy, ar, 0, Math.PI * 2); ctx.fill();
    }

    // KO stars over the head
    if (fighter.state === FighterStates.KO && fighter.stateFrame > 30 && fighter.isGrounded()) {
      const sp = (fighter.stateFrame - 30) * 0.08;
      ctx.font = `bold ${Hf * 0.06}px sans-serif`;
      ctx.fillStyle = '#facc15';
      ctx.textAlign = 'center';
      const hx = fx - dir * Hf * 0.32, hy = fy - Hf * 0.2;
      for (let i = 0; i < 4; i++) {
        const an = sp + i * (Math.PI / 2);
        ctx.fillText('\u2605', hx + Math.cos(an) * Hf * 0.08, hy + Math.sin(an * 1.5) * Hf * 0.03);
      }
    }
    ctx.restore();

    if (typeof InputManager !== 'undefined' && InputManager.isDebug()) {
      ctx.save();
      ctx.fillStyle = '#ff0';
      ctx.beginPath(); ctx.arc(fighter.x - camX, fighter.y, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawDebugBoxes(fighter, camX);
    }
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
    const sc = fighterHeight() / 288;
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
    ctx.save();
    const dir = proj.facingRight ? -1 : 1;
    for (let i = 1; i <= 4; i++) {
      ctx.globalAlpha = 0.25 / i;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x + dir * i * 9, y, sz * (0.65 - i * 0.1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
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

  return { init, clear, resize, getCtx, getWidth, getHeight, calcCamera, drawFighter, drawProjectile, drawDebugBoxes, toGame, getRect, fighterHeight, SPRITE_H };
})();
