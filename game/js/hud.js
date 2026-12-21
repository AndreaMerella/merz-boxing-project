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

    if (t1 < prevHealth.p1 - 0.001) damageFlash.p1 = 1;
    if (t2 < prevHealth.p2 - 0.001) damageFlash.p2 = 1;
    prevHealth.p1 = t1;
    prevHealth.p2 = t2;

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
    const barW = w * 0.38;
    const barH = 32;
    const barY = 32;
    const cx = w / 2;
    const skew = 6; // px slant for angled bars

    // ===== TOP CHROME =====
    ctx.save();
    ctx.fillStyle = '#07090c';
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, 90);
    ctx.lineTo(cx + 55, 90);
    ctx.lineTo(cx + 45, 108);
    ctx.lineTo(cx - 45, 108);
    ctx.lineTo(cx - 55, 90);
    ctx.lineTo(0, 90);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Chrome accent lines
    ctx.strokeStyle = 'rgba(250,204,21,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 90);
    ctx.lineTo(cx - 55, 90);
    ctx.lineTo(cx - 45, 108);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w, 90);
    ctx.lineTo(cx + 55, 90);
    ctx.lineTo(cx + 45, 108);
    ctx.stroke();
    ctx.restore();

    // ===== PORTRAITS (larger, 52px) =====
    drawPortrait(ctx, cx - barW - 48, barY + barH / 2, p1.char, '#dc2626', 52);
    drawPortrait(ctx, cx + barW + 48, barY + barH / 2, p2.char, '#2563eb', 52);

    // Character names with backing
    ctx.font = '700 18px Oswald, sans-serif';
    ctx.letterSpacing = '2px';

    // P1 name
    ctx.textAlign = 'left';
    const p1Name = p1.char.name.toUpperCase();
    const p1nw = ctx.measureText(p1Name).width;
    ctx.fillStyle = 'rgba(220,38,38,0.2)';
    ctx.fillRect(cx - barW - 18, barY - 18, p1nw + 12, 16);
    ctx.fillStyle = '#fff';
    ctx.fillText(p1Name, cx - barW - 12, barY - 6);

    // P2 name
    ctx.textAlign = 'right';
    const p2Name = p2.char.name.toUpperCase();
    const p2nw = ctx.measureText(p2Name).width;
    ctx.fillStyle = 'rgba(37,99,235,0.2)';
    ctx.fillRect(cx + barW + 18 - p2nw - 12, barY - 18, p2nw + 12, 16);
    ctx.fillStyle = '#fff';
    ctx.fillText(p2Name, cx + barW + 12, barY - 6);

    ctx.letterSpacing = '0px';

    // ===== HEALTH BARS (angled/slanted) =====
    drawAngledHealthBar(ctx, cx - barW - 8, barY, barW, barH, skew,
      healthSmooth.p1, p1.health / p1.maxHealth, damageFlash.p1, true, '#dc2626');
    drawAngledHealthBar(ctx, cx + 8, barY, barW, barH, skew,
      healthSmooth.p2, p2.health / p2.maxHealth, damageFlash.p2, false, '#2563eb');

    // ===== TIMER =====
    // Hexagonal timer frame
    const ts = 36;
    ctx.fillStyle = '#0a0d14';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, barY - 14);
    ctx.lineTo(cx + ts, barY + 6);
    ctx.lineTo(cx + ts, barY + barH + 4);
    ctx.lineTo(cx, barY + barH + 18);
    ctx.lineTo(cx - ts, barY + barH + 4);
    ctx.lineTo(cx - ts, barY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Timer text
    ctx.font = '700 40px Oswald, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const timerVal = String(Math.ceil(timer)).padStart(2, '0');
    if (timer <= 10) {
      ctx.fillStyle = '#dc2626';
      ctx.shadowColor = '#dc2626';
      ctx.shadowBlur = 12;
    } else {
      ctx.fillStyle = '#facc15';
      ctx.shadowColor = 'rgba(250,204,21,0.4)';
      ctx.shadowBlur = 6;
    }
    ctx.fillText(timerVal, cx, barY + barH / 2 + 4);
    ctx.shadowBlur = 0;
    ctx.textBaseline = 'alphabetic';

    // ===== ROUND INDICATOR =====
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.fillText(`ROUND ${round}`, cx, barY + barH + 30);

    // Round wins — P1 (red dots left of center)
    for (let i = 0; i < 2; i++) {
      const dx = cx - 28 + i * 16;
      const dy = barY + barH + 42;
      ctx.beginPath();
      ctx.arc(dx, dy, 5, 0, Math.PI * 2);
      if (i < p1.roundsWon) {
        ctx.fillStyle = '#dc2626';
        ctx.shadowColor = '#dc2626';
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    // P2 (blue dots right of center)
    for (let i = 0; i < 2; i++) {
      const dx = cx + 13 + i * 16;
      const dy = barY + barH + 42;
      ctx.beginPath();
      ctx.arc(dx, dy, 5, 0, Math.PI * 2);
      if (i < p2.roundsWon) {
        ctx.fillStyle = '#2563eb';
        ctx.shadowColor = '#2563eb';
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // ===== SUPER METER (wider, bolder) =====
    const meterW = barW * 0.6;
    const meterH = 14;
    const meterY = barY + barH + 8;

    drawSuperMeter(ctx, cx - barW - 8, meterY, meterW, meterH, p1.meter / METER_MAX, p1.char.colors.gloves, true);
    drawSuperMeter(ctx, cx + 8 + barW - meterW, meterY, meterW, meterH, p2.meter / METER_MAX, p2.char.colors.gloves, false);

    // ===== COMBO COUNTERS =====
    renderCombo(ctx, 100, h * 0.42, comboDisplay.p1, '#dc2626');
    renderCombo(ctx, w - 100, h * 0.42, comboDisplay.p2, '#2563eb');

    // ===== PROP PICKUP HINTS =====
    renderPropHints(ctx, w, h, p1, p2);

    // ===== ANNOUNCEMENT =====
    if (announceTimer > 0) {
      const a = Math.min(1, announceTimer / 12);
      const scale = 1 + (1 - Math.min(1, announceTimer / 8)) * 0.05;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(cx, h * 0.38);
      ctx.scale(scale, scale);

      ctx.font = '700 86px Oswald, sans-serif';
      ctx.textAlign = 'center';

      // Deep shadow
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillText(announceText, 4, 4);

      // Red glow behind
      ctx.shadowColor = 'rgba(220,38,38,0.6)';
      ctx.shadowBlur = 30;
      ctx.fillStyle = '#dc2626';
      ctx.fillText(announceText, 2, 2);
      ctx.shadowBlur = 0;

      // Main gold text
      ctx.fillStyle = '#facc15';
      ctx.shadowColor = 'rgba(250,204,21,0.5)';
      ctx.shadowBlur = 20;
      ctx.fillText(announceText, 0, 0);
      ctx.shadowBlur = 0;

      // White edge
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.5;
      ctx.strokeText(announceText, 0, 0);

      ctx.restore();
    }
  }

  function drawPortrait(ctx, x, y, charData, borderColor, size) {
    const half = size / 2;
    const charType = charData.colors.type;
    const src = SpriteSystem.getSource(charData.colors.sprite || charType);
    const frame = SpriteSystem.getFrameRect(charType, 0);

    // Outer glow
    ctx.shadowColor = borderColor;
    ctx.shadowBlur = 10;
    ctx.fillStyle = borderColor;
    ctx.fillRect(x - half - 3, y - half - 3, size + 6, size + 6);
    ctx.shadowBlur = 0;

    // Dark inner
    ctx.fillStyle = '#0a0e18';
    ctx.fillRect(x - half, y - half, size, size);

    if (src) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - half, y - half, size, size);
      ctx.clip();
      const cropH = frame.sh * 0.4;
      ctx.drawImage(src, frame.sx, frame.sy, frame.sw, cropH, x - half, y - half, size, size);
      ctx.restore();
    } else {
      const c = charData.colors;
      const pg = ctx.createRadialGradient(x - 3, y - 3, 0, x, y, half);
      pg.addColorStop(0, c.skin);
      pg.addColorStop(0.6, c.top);
      pg.addColorStop(1, c.shorts);
      ctx.fillStyle = pg;
      ctx.fillRect(x - half, y - half, size, size);
      ctx.font = `700 ${size * 0.4}px Oswald, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.fillText(charData.name[0], x, y + 1);
      ctx.textBaseline = 'alphabetic';
    }

    // Inner vignette
    const iv = ctx.createLinearGradient(0, y - half, 0, y + half);
    iv.addColorStop(0, 'rgba(0,0,0,0)');
    iv.addColorStop(0.65, 'rgba(0,0,0,0)');
    iv.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = iv;
    ctx.fillRect(x - half, y - half, size, size);
  }

  function drawAngledHealthBar(ctx, x, y, w, h, skew, smoothPct, actualPct, flash, leftAligned, teamColor) {
    ctx.save();

    // Create clipping path for the angled bar shape
    ctx.beginPath();
    if (leftAligned) {
      ctx.moveTo(x + skew, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w - skew, y + h);
      ctx.lineTo(x, y + h);
    } else {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w - skew, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + skew, y + h);
    }
    ctx.closePath();
    ctx.clip();

    // Bar background — dark with subtle texture
    const bgGrad = ctx.createLinearGradient(0, y, 0, y + h);
    bgGrad.addColorStop(0, '#0d1118');
    bgGrad.addColorStop(1, '#080b10');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(x, y, w, h);

    // Damage trail
    const trailW = w * Math.max(0, smoothPct);
    if (trailW > 0) {
      const r = Math.round(255 * flash + 139 * (1 - flash));
      const g = Math.round(255 * flash + 20 * (1 - flash));
      const b = Math.round(255 * flash + 20 * (1 - flash));
      const a = 0.9 * flash + 0.4 * (1 - flash);
      ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
      if (leftAligned) ctx.fillRect(x + w - trailW, y, trailW, h);
      else ctx.fillRect(x, y, trailW, h);
    }

    // Current health with gradient
    const curW = w * Math.max(0, actualPct);
    if (curW > 0) {
      const hGrad = ctx.createLinearGradient(0, y, 0, y + h);
      if (actualPct > 0.5) {
        hGrad.addColorStop(0, '#34d058');
        hGrad.addColorStop(0.4, '#22c55e');
        hGrad.addColorStop(1, '#15803d');
      } else if (actualPct > 0.25) {
        hGrad.addColorStop(0, '#fbbf24');
        hGrad.addColorStop(0.4, '#facc15');
        hGrad.addColorStop(1, '#a16207');
      } else {
        hGrad.addColorStop(0, '#ef4444');
        hGrad.addColorStop(0.4, '#dc2626');
        hGrad.addColorStop(1, '#7f1d1d');
      }
      ctx.fillStyle = hGrad;
      if (leftAligned) ctx.fillRect(x + w - curW, y, curW, h);
      else ctx.fillRect(x, y, curW, h);

      // Bright top highlight (2px)
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      if (leftAligned) ctx.fillRect(x + w - curW, y, curW, 2);
      else ctx.fillRect(x, y, curW, 2);

      // Soft shine band
      const shine = ctx.createLinearGradient(0, y, 0, y + h * 0.4);
      shine.addColorStop(0, 'rgba(255,255,255,0.18)');
      shine.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = shine;
      if (leftAligned) ctx.fillRect(x + w - curW, y, curW, h * 0.4);
      else ctx.fillRect(x, y, curW, h * 0.4);

      // Health percentage text inside bar
      const pctText = Math.ceil(actualPct * 100) + '%';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      if (leftAligned) {
        ctx.textAlign = 'left';
        ctx.fillText(pctText, x + w - curW + 6, y + h - 7);
      } else {
        ctx.textAlign = 'right';
        ctx.fillText(pctText, x + curW - 6, y + h - 7);
      }
    }

    // Segment lines
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 10; i++) {
      const sx = x + (w / 10) * i;
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.lineTo(sx, y + h);
      ctx.stroke();
    }

    // Low health pulse
    if (actualPct > 0 && actualPct < 0.2) {
      const pulse = Math.sin(Date.now() * 0.008) * 0.2 + 0.1;
      ctx.fillStyle = `rgba(255,0,0,${pulse})`;
      ctx.fillRect(x, y, w, h);
    }

    ctx.restore();

    // Bar border (outside clip, drawn as path)
    ctx.strokeStyle = teamColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (leftAligned) {
      ctx.moveTo(x + skew, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w - skew, y + h);
      ctx.lineTo(x, y + h);
    } else {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w - skew, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + skew, y + h);
    }
    ctx.closePath();
    ctx.stroke();
  }

  function drawSuperMeter(ctx, x, y, w, h, pct, color, leftAligned) {
    // Background
    ctx.fillStyle = '#080b10';
    ctx.fillRect(x, y, w, h);

    if (pct > 0) {
      const fillW = w * pct;
      // Animated gradient when filling
      const t = Date.now() * 0.003;
      const mGrad = ctx.createLinearGradient(x, y, x + w, y);
      mGrad.addColorStop(0, color);
      mGrad.addColorStop(0.5, '#facc15');
      mGrad.addColorStop(1, color);
      ctx.fillStyle = mGrad;
      if (leftAligned) ctx.fillRect(x, y, fillW, h);
      else ctx.fillRect(x + w - fillW, y, fillW, h);

      // Top highlight
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      if (leftAligned) ctx.fillRect(x, y, fillW, 1);
      else ctx.fillRect(x + w - fillW, y, fillW, 1);
    }

    ctx.strokeStyle = '#1d232f';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);

    // Label
    if (pct >= 1) {
      const pulse = Math.sin(Date.now() * 0.006) * 0.3 + 0.7;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillStyle = `rgba(250,204,21,${pulse})`;
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 8;
      if (leftAligned) {
        ctx.textAlign = 'left';
        ctx.fillText('SUPER READY', x, y - 3);
      } else {
        ctx.textAlign = 'right';
        ctx.fillText('SUPER READY', x + w, y - 3);
      }
      ctx.shadowBlur = 0;

      // Pulsing glow border
      ctx.strokeStyle = `rgba(250,204,21,${pulse * 0.5})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
    } else {
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#475569';
      if (leftAligned) {
        ctx.textAlign = 'left';
        ctx.fillText('SUPER', x, y - 3);
      } else {
        ctx.textAlign = 'right';
        ctx.fillText('SUPER', x + w, y - 3);
      }
    }
  }

  function renderCombo(ctx, x, y, combo, color) {
    if (combo.count <= 1 || combo.timer <= 0) return;
    const a = Math.min(1, combo.timer / 15);
    ctx.save();
    ctx.globalAlpha = a;

    // Backing panel
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.roundRect(x - 50, y - 38, 100, 80, 6);
    ctx.fill();

    // Combo count
    ctx.font = '700 60px Oswald, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.shadowColor = 'rgba(250,204,21,0.5)';
    ctx.shadowBlur = 12;
    ctx.fillText(combo.count, x, y);
    ctx.shadowBlur = 0;

    // "HIT COMBO"
    ctx.font = '700 14px Oswald, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('HIT COMBO', x, y + 22);

    // Damage
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = color;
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
        if (fighter.heldProp) continue;
        if (!fighter.isActionable() || !fighter.isGrounded()) continue;

        const fx = fighter.x;
        const fy = fighter.y;
        if (fx > zone.x && fx < zone.x + zone.w &&
            fy > zone.y && fy < zone.y + zone.h) {
          const screenX = prop.x - camX;
          const screenY = prop.y - prop.height * 2 - 20;
          const pulse = 0.7 + Math.sin(Date.now() * 0.005) * 0.3;

          ctx.save();
          ctx.globalAlpha = pulse;
          ctx.font = '700 13px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';

          const text = '\u2193+J PICK UP';
          const tw = ctx.measureText(text).width + 16;
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.beginPath();
          ctx.roundRect(screenX - tw / 2, screenY - 12, tw, 20, 4);
          ctx.fill();

          ctx.fillStyle = '#facc15';
          ctx.fillText(text, screenX, screenY + 3);
          ctx.restore();
          break;
        }
      }
    }
  }

  return { reset, showAnnounce, update, render };
})();
