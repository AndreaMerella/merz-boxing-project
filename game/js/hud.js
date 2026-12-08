'use strict';

const HUD = (() => {
  let comboDisplay = { p1: { count: 0, damage: 0, timer: 0 }, p2: { count: 0, damage: 0, timer: 0 } };
  let healthSmooth = { p1: 1, p2: 1 };
  let damageFlash = { p1: 0, p2: 0 };
  let prevHealth = { p1: 1, p2: 1 };
  let announceText = '';
  let announceTimer = 0;

  function reset() {
    comboDisplay.p1 = { count: 0, damage: 0, timer: 0 };
    comboDisplay.p2 = { count: 0, damage: 0, timer: 0 };
    healthSmooth.p1 = 1;
    healthSmooth.p2 = 1;
    damageFlash.p1 = 0;
    damageFlash.p2 = 0;
    prevHealth.p1 = 1;
    prevHealth.p2 = 1;
    announceText = '';
    announceTimer = 0;
  }

  function showAnnounce(text, duration) {
    announceText = text;
    announceTimer = duration || 90;
  }

  function update(p1, p2) {
    const t1 = p1.health / p1.maxHealth;
    const t2 = p2.health / p2.maxHealth;

    // Detect new damage for white flash on trail
    if (t1 < prevHealth.p1 - 0.001) damageFlash.p1 = 1;
    if (t2 < prevHealth.p2 - 0.001) damageFlash.p2 = 1;
    prevHealth.p1 = t1;
    prevHealth.p2 = t2;

    // Fade flash: bright white -> dark red over ~30 frames
    if (damageFlash.p1 > 0) damageFlash.p1 = Math.max(0, damageFlash.p1 - 0.033);
    if (damageFlash.p2 > 0) damageFlash.p2 = Math.max(0, damageFlash.p2 - 0.033);

    healthSmooth.p1 += (t1 - healthSmooth.p1) * 0.06;
    healthSmooth.p2 += (t2 - healthSmooth.p2) * 0.06;

    if (p2.comboCount > 1 && p2.comboTimer > 0) {
      comboDisplay.p1.count = p2.comboCount;
      comboDisplay.p1.damage = p2.comboDamage;
      comboDisplay.p1.timer = 60;
    }
    if (p1.comboCount > 1 && p1.comboTimer > 0) {
      comboDisplay.p2.count = p1.comboCount;
      comboDisplay.p2.damage = p1.comboDamage;
      comboDisplay.p2.timer = 60;
    }
    if (comboDisplay.p1.timer > 0) comboDisplay.p1.timer--;
    if (comboDisplay.p2.timer > 0) comboDisplay.p2.timer--;
    if (announceTimer > 0) announceTimer--;
  }

  function render(ctx, w, h, p1, p2, timer, round) {
    // ===== SF6/TEKKEN-STYLE TOP BAR =====
    const barW = w * 0.40;
    const barH = 28;
    const barY = 30;
    const cx = w / 2;

    // Top chrome backing
    const chromeGrad = ctx.createLinearGradient(0, 0, 0, 100);
    chromeGrad.addColorStop(0, 'rgba(5,7,12,0.92)');
    chromeGrad.addColorStop(0.6, 'rgba(5,7,12,0.78)');
    chromeGrad.addColorStop(1, 'rgba(5,7,12,0)');
    ctx.fillStyle = chromeGrad;
    ctx.fillRect(0, 0, w, 100);

    // Thin decorative line
    ctx.strokeStyle = 'rgba(250,204,21,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - barW - 60, 78);
    ctx.lineTo(cx + barW + 60, 78);
    ctx.stroke();

    // ===== CHARACTER PORTRAITS (sprite-based, square frame) =====
    drawPortrait(ctx, cx - barW - 40, barY + barH / 2, p1.char, '#dc2626');
    drawPortrait(ctx, cx + barW + 40, barY + barH / 2, p2.char, '#2563eb');

    // Character names
    ctx.font = '700 16px Oswald, sans-serif';
    ctx.letterSpacing = '1px';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#facc15';
    ctx.fillText(p1.char.name, cx - barW - 15, barY - 6);
    ctx.textAlign = 'right';
    ctx.fillText(p2.char.name, cx + barW + 15, barY - 6);

    // ===== HEALTH BARS =====
    // P1 bar (fills from right to left)
    drawHealthBar(ctx, cx - barW - 8, barY, barW, barH, healthSmooth.p1, p1.health / p1.maxHealth, damageFlash.p1, true);
    // P2 bar (fills from left to right)
    drawHealthBar(ctx, cx + 8, barY, barW, barH, healthSmooth.p2, p2.health / p2.maxHealth, damageFlash.p2, false);

    // ===== TIMER (center, big, SF6-style) =====
    // Timer backing
    ctx.fillStyle = '#0a0d14';
    ctx.strokeStyle = 'rgba(250,204,21,0.4)';
    ctx.lineWidth = 2;
    const timerSize = 32;
    ctx.beginPath();
    ctx.moveTo(cx - timerSize, barY - 8);
    ctx.lineTo(cx + timerSize, barY - 8);
    ctx.lineTo(cx + timerSize - 5, barY + barH + 10);
    ctx.lineTo(cx - timerSize + 5, barY + barH + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Timer text
    ctx.font = '700 36px Oswald, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (timer <= 10) {
      ctx.fillStyle = '#dc2626';
      ctx.shadowColor = '#dc2626';
      ctx.shadowBlur = 8;
    } else {
      ctx.fillStyle = '#facc15';
      ctx.shadowColor = 'rgba(250,204,21,0.3)';
      ctx.shadowBlur = 4;
    }
    ctx.fillText(String(Math.ceil(timer)).padStart(2, '0'), cx, barY + barH / 2 + 2);
    ctx.shadowBlur = 0;
    ctx.textBaseline = 'alphabetic';

    // "K.O." label above timer
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText('K.O.', cx, barY - 12);

    // ===== ROUND DOTS =====
    ctx.font = '500 9px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.fillText(`ROUND ${round}`, cx, barY + barH + 22);

    // P1 round dots
    for (let i = 0; i < 2; i++) {
      const dx = cx - 25 + i * 14;
      const dy = barY + barH + 32;
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      if (i < p1.roundsWon) {
        ctx.fillStyle = '#dc2626';
        ctx.fill();
        ctx.shadowColor = '#dc2626';
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    // P2 round dots
    for (let i = 0; i < 2; i++) {
      const dx = cx + 12 + i * 14;
      const dy = barY + barH + 32;
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      if (i < p2.roundsWon) {
        ctx.fillStyle = '#2563eb';
        ctx.fill();
        ctx.shadowColor = '#2563eb';
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // ===== SUPER METER BARS (SF6-style, 12px height) =====
    const meterW = barW * 0.55;
    const meterH = 12;
    const meterY = barY + barH + 6;

    drawMeterBar(ctx, cx - barW - 8, meterY, meterW, meterH, p1.meter / METER_MAX, p1.char.colors.gloves, true);
    drawMeterBar(ctx, cx + 8 + barW - meterW, meterY, meterW, meterH, p2.meter / METER_MAX, p2.char.colors.gloves, false);

    // ===== COMBO COUNTERS =====
    renderCombo(ctx, 100, h * 0.42, comboDisplay.p1, '#dc2626');
    renderCombo(ctx, w - 100, h * 0.42, comboDisplay.p2, '#2563eb');

    // ===== PROP PICKUP HINTS =====
    renderPropHints(ctx, w, h, p1, p2);

    // ===== ANNOUNCEMENT OVERLAY =====
    if (announceTimer > 0) {
      const a = Math.min(1, announceTimer / 12);
      const scale = 1 + (1 - Math.min(1, announceTimer / 8)) * 0.05;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(cx, h * 0.38);
      ctx.scale(scale, scale);

      // Text shadow
      ctx.font = '700 82px Oswald, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(220,38,38,0.6)';
      ctx.fillText(announceText, 3, 3);

      // Main text
      ctx.fillStyle = '#facc15';
      ctx.shadowColor = 'rgba(250,204,21,0.5)';
      ctx.shadowBlur = 25;
      ctx.fillText(announceText, 0, 0);
      ctx.shadowBlur = 0;

      // Outline
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.strokeText(announceText, 0, 0);

      ctx.restore();
    }
  }

  function drawPortrait(ctx, x, y, charData, borderColor) {
    const boxSize = 40;
    const half = boxSize / 2;
    const charType = charData.colors.type;
    const src = SpriteSystem.getSource(charType);
    const frame = SpriteSystem.getFrameRect(charType, 0); // idle frame

    // Colored border (3px thick)
    ctx.fillStyle = borderColor;
    ctx.fillRect(x - half - 3, y - half - 3, boxSize + 6, boxSize + 6);

    // Dark inner background
    ctx.fillStyle = '#0a0e18';
    ctx.fillRect(x - half, y - half, boxSize, boxSize);

    if (src) {
      // Draw just the top 40% of the frame (head/upper body) into the 40x40 box
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - half, y - half, boxSize, boxSize);
      ctx.clip();
      const cropH = frame.sh * 0.4;
      ctx.drawImage(
        src,
        frame.sx, frame.sy, frame.sw, cropH,
        x - half, y - half, boxSize, boxSize
      );
      ctx.restore();
    } else {
      // Fallback: radial gradient with initial letter
      const c = charData.colors;
      const pg = ctx.createRadialGradient(x - 3, y - 3, 0, x, y, half);
      pg.addColorStop(0, c.skin);
      pg.addColorStop(0.6, c.top);
      pg.addColorStop(1, c.shorts);
      ctx.fillStyle = pg;
      ctx.fillRect(x - half, y - half, boxSize, boxSize);
      ctx.font = '700 16px Oswald, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.fillText(charData.name[0], x, y + 1);
      ctx.textBaseline = 'alphabetic';
    }

    // Subtle inner shadow overlay at bottom of portrait
    const innerShadow = ctx.createLinearGradient(0, y - half, 0, y + half);
    innerShadow.addColorStop(0, 'rgba(0,0,0,0)');
    innerShadow.addColorStop(0.7, 'rgba(0,0,0,0)');
    innerShadow.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = innerShadow;
    ctx.fillRect(x - half, y - half, boxSize, boxSize);
  }

  function drawHealthBar(ctx, x, y, w, h, smoothPct, actualPct, flash, leftAligned) {
    // Bar background
    ctx.fillStyle = '#0f1520';
    ctx.fillRect(x, y, w, h);

    // Damage trail: white/bright when fresh damage, fading to dark red
    const trailW = w * Math.max(0, smoothPct);
    if (trailW > 0) {
      const r = Math.round(255 * flash + 139 * (1 - flash));
      const g = Math.round(255 * flash + 20 * (1 - flash));
      const b = Math.round(255 * flash + 20 * (1 - flash));
      const a = 0.9 * flash + 0.45 * (1 - flash);
      ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
      if (leftAligned) ctx.fillRect(x + w - trailW, y, trailW, h);
      else ctx.fillRect(x, y, trailW, h);
    }

    // Current health with gradient: green -> yellow -> red based on pct
    const curW = w * Math.max(0, actualPct);
    if (curW > 0) {
      const hGrad = ctx.createLinearGradient(0, y, 0, y + h);
      if (actualPct > 0.5) {
        hGrad.addColorStop(0, '#2ecc40');
        hGrad.addColorStop(0.3, '#22c55e');
        hGrad.addColorStop(1, '#15803d');
      } else if (actualPct > 0.25) {
        hGrad.addColorStop(0, '#eab308');
        hGrad.addColorStop(0.3, '#facc15');
        hGrad.addColorStop(1, '#a16207');
      } else {
        hGrad.addColorStop(0, '#dc2626');
        hGrad.addColorStop(0.3, '#ef4444');
        hGrad.addColorStop(1, '#7f1d1d');
      }
      ctx.fillStyle = hGrad;
      if (leftAligned) ctx.fillRect(x + w - curW, y, curW, h);
      else ctx.fillRect(x, y, curW, h);

      // Thin bright highlight line at top (1px)
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      if (leftAligned) ctx.fillRect(x + w - curW, y, curW, 1);
      else ctx.fillRect(x, y, curW, 1);

      // Softer highlight band below the line
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      if (leftAligned) ctx.fillRect(x + w - curW, y + 1, curW, h * 0.25);
      else ctx.fillRect(x, y + 1, curW, h * 0.25);
    }

    // Bar border
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);

    // Segments
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 10; i++) {
      const sx = x + (w / 10) * i;
      ctx.beginPath();
      ctx.moveTo(sx, y + 1);
      ctx.lineTo(sx, y + h - 1);
      ctx.stroke();
    }

    // Health flash on low
    if (actualPct > 0 && actualPct < 0.2) {
      const pulse = Math.sin(Date.now() * 0.008) * 0.15 + 0.1;
      ctx.fillStyle = `rgba(255,0,0,${pulse})`;
      if (leftAligned) ctx.fillRect(x + w - curW, y, curW, h);
      else ctx.fillRect(x, y, curW, h);
    }
  }

  function drawMeterBar(ctx, x, y, w, h, pct, color, leftAligned) {
    // Background
    ctx.fillStyle = '#0a0e18';
    ctx.fillRect(x, y, w, h);

    if (pct > 0) {
      const mGrad = ctx.createLinearGradient(0, y, 0, y + h);
      mGrad.addColorStop(0, color);
      mGrad.addColorStop(0.5, '#facc15');
      mGrad.addColorStop(1, color);
      ctx.fillStyle = mGrad;
      const fillW = w * pct;
      if (leftAligned) ctx.fillRect(x, y, fillW, h);
      else ctx.fillRect(x + w - fillW, y, fillW, h);

      // Top highlight on meter fill
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      if (leftAligned) ctx.fillRect(x, y, fillW, 1);
      else ctx.fillRect(x + w - fillW, y, fillW, 1);
    }

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);

    // Label: "SUPER" normally, glowing "MAX" when full
    if (pct >= 1) {
      const pulse = Math.sin(Date.now() * 0.006) * 0.3 + 0.7;
      // Glowing MAX label replaces SUPER
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillStyle = `rgba(250,204,21,${pulse})`;
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 6;
      if (leftAligned) {
        ctx.textAlign = 'left';
        ctx.fillText('MAX', x, y - 2);
      } else {
        ctx.textAlign = 'right';
        ctx.fillText('MAX', x + w, y - 2);
      }
      ctx.shadowBlur = 0;

      // Pulsing border glow
      ctx.strokeStyle = `rgba(250,204,21,${pulse * 0.6})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
    } else {
      // Normal "SUPER" label
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.fillStyle = '#64748b';
      if (leftAligned) {
        ctx.textAlign = 'left';
        ctx.fillText('SUPER', x, y - 2);
      } else {
        ctx.textAlign = 'right';
        ctx.fillText('SUPER', x + w, y - 2);
      }
    }
  }

  function renderCombo(ctx, x, y, combo, color) {
    if (combo.count <= 1 || combo.timer <= 0) return;
    const a = Math.min(1, combo.timer / 15);
    ctx.save();
    ctx.globalAlpha = a;

    // Combo count — big number
    ctx.font = '700 56px Oswald, sans-serif';
    ctx.textAlign = 'center';
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillText(combo.count, x + 2, y + 2);
    // Main
    ctx.fillStyle = '#facc15';
    ctx.shadowColor = 'rgba(250,204,21,0.4)';
    ctx.shadowBlur = 10;
    ctx.fillText(combo.count, x, y);
    ctx.shadowBlur = 0;

    // "HIT COMBO"
    ctx.font = '700 14px Oswald, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('HIT COMBO', x, y + 22);

    // Damage
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillStyle = color || '#dc2626';
    ctx.fillText(`${combo.damage} DMG`, x, y + 38);

    ctx.restore();
  }

  function renderPropHints(ctx, w, h, p1, p2) {
    if (typeof StagePropsManager === 'undefined') return;
    const props = StagePropsManager.getProps();
    if (!props || props.length === 0) return;

    const camX = Renderer.calcCamera(p1, p2);
    const fighters = [p1, p2];

    for (const prop of props) {
      if (prop.state !== PropState.IDLE) continue;
      if (prop.type !== PropType.PICKABLE) continue;

      const zone = prop.getPickupZone();

      for (const fighter of fighters) {
        // Skip if fighter already holds something
        if (fighter.heldProp) continue;
        if (!fighter.isActionable() || !fighter.isGrounded()) continue;

        const fx = fighter.x;
        const fy = fighter.y;
        if (fx > zone.x && fx < zone.x + zone.w &&
            fy > zone.y && fy < zone.y + zone.h) {
          // Draw hint above the prop
          const screenX = prop.x - camX;
          const screenY = prop.y - prop.height * 2 - 20;
          const pulse = 0.7 + Math.sin(Date.now() * 0.005) * 0.3;

          ctx.save();
          ctx.globalAlpha = pulse;
          ctx.font = '700 13px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';

          // Background pill
          const text = '\u2193+J PICK UP';
          const tw = ctx.measureText(text).width + 16;
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.beginPath();
          ctx.roundRect(screenX - tw / 2, screenY - 12, tw, 20, 4);
          ctx.fill();

          // Text
          ctx.fillStyle = '#facc15';
          ctx.fillText(text, screenX, screenY + 3);
          ctx.restore();
          break; // Only show one hint per prop
        }
      }
    }
  }

  return { reset, showAnnounce, update, render };
})();
