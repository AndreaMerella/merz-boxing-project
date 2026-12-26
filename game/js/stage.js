'use strict';

const Stage = (() => {
  let shakeX = 0, shakeY = 0, shakeDur = 0, shakeInt = 0;
  let flashAlpha = 0;
  let currentKey = 'boccadasse';

  // ---- Stage background images ----
  const bgImages = {};
  const BG_FILES = {
    boccadasse: 'assets/stages/boccadasse.jpg',
    marassi:    'assets/stages/marassi.jpg',
    piazza:     'assets/stages/piazza.jpg',
    vicoli:     'assets/stages/vicoli.jpg',
    harbour:    'assets/stages/harbour.jpg',
    righi:      'assets/stages/righi.jpg'
  };

  // Character type → home stage
  const CHAR_STAGE = {
    boxer:   'boccadasse',
    baker:   'righi',
    maranza: 'vicoli',
    lawyer:  'piazza',
    ultras:  'marassi',
    harbour: 'harbour'
  };

  // Ground color per stage
  const GROUND_COLORS = {
    boccadasse: { top: '#c4a878', mid: '#a08858', bot: '#786040' },
    marassi:    { top: '#888070', mid: '#686058', bot: '#484040' },
    piazza:     { top: '#b0a898', mid: '#908880', bot: '#686060' },
    harbour:    { top: '#a09070', mid: '#807058', bot: '#605040' },
    vicoli:     { top: '#907860', mid: '#706050', bot: '#504840' },
    righi:      { top: '#c4b090', mid: '#a09070', bot: '#786850' }
  };

  let bgLoaded = false;
  let animTime = 0; // for subtle background animation

  function loadBackgrounds(callback) {
    const keys = Object.keys(BG_FILES);
    let remaining = keys.length;
    keys.forEach(key => {
      const img = new Image();
      img.onload = () => {
        bgImages[key] = img;
        remaining--;
        if (remaining <= 0) { bgLoaded = true; if (callback) callback(); }
      };
      img.onerror = () => {
        remaining--;
        if (remaining <= 0) { bgLoaded = true; if (callback) callback(); }
      };
      img.src = BG_FILES[key];
    });
  }

  function setStage(key) {
    currentKey = key;
  }

  // Display names for stages
  const STAGE_NAMES = {
    boccadasse: 'Boccadasse Beach',
    marassi:    'Bisagno Riverbed — Marassi',
    piazza:     'Piazza Corvetto',
    harbour:    'Genova Harbour Docks',
    vicoli:     'Genova Vicoli Alleys',
    righi:      'Righi Overlook'
  };

  function pickStageForMatch(char1Type, char2Type) {
    // Fight on the opponent's home stage (P2's stage), or random between both
    const s1 = CHAR_STAGE[char1Type] || 'boccadasse';
    const s2 = CHAR_STAGE[char2Type] || 'boccadasse';
    // If same stage, use it; otherwise pick P2's stage (the opponent)
    currentKey = s1 === s2 ? s1 : s2;
    return currentKey;
  }

  const homeStage = type => CHAR_STAGE[type] || 'boccadasse';

  function getStageName(key) {
    return STAGE_NAMES[key || currentKey] || key || currentKey;
  }

  function getCurrentKey() { return currentKey; }
  function getStageBgKey() { return currentKey; }

  function triggerShake(intensity, duration) { shakeInt = intensity; shakeDur = duration; }
  function triggerFlash() { flashAlpha = 0.7; }

  function update() {
    if (shakeDur > 0) {
      shakeDur--;
      shakeX = (Math.random() - 0.5) * shakeInt * 2;
      shakeY = (Math.random() - 0.5) * shakeInt * 2;
      shakeInt *= 0.88;
    } else { shakeX = 0; shakeY = 0; }
    if (flashAlpha > 0) flashAlpha *= 0.82;
    animTime++;
  }

  function render(ctx, w, h, camX) {
    ctx.save();
    ctx.translate(shakeX, shakeY);

    const gy = GROUND_Y;
    const bgKey = currentKey;
    const img = bgImages[bgKey];

    if (img) {
      // ---- Draw background image filling entire screen ----
      // Scale to cover full width, extend below ground line
      const bgAspect = img.width / img.height;
      // Fill width, let height extend as needed
      let bgW = w;
      let bgH = bgW / bgAspect;
      // If too short, scale to fill height instead
      if (bgH < h) {
        bgH = h;
        bgW = bgH * bgAspect;
      }

      // Parallax + subtle breathing animation
      const parallax = camX * 0.15;
      const breathe = Math.sin(animTime * 0.008) * 2; // gentle sway
      const bgX = (w - bgW) / 2 - parallax + breathe;
      const bgY = Math.sin(animTime * 0.005) * 1.5; // subtle vertical drift

      ctx.drawImage(img, bgX, bgY, bgW, bgH);

      // Darken bottom portion for ground contrast
      const groundFade = ctx.createLinearGradient(0, gy - 40, 0, gy + 30);
      groundFade.addColorStop(0, 'transparent');
      groundFade.addColorStop(1, 'rgba(0,0,0,0.5)');
      ctx.fillStyle = groundFade;
      ctx.fillRect(0, gy - 40, w, 70);

      // Slight vignette overlay for atmosphere
      const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.7);
      vig.addColorStop(0, 'transparent');
      vig.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    } else {
      // Fallback: dark gradient if no image loaded
      const skyGrad = ctx.createLinearGradient(0, 0, 0, gy);
      skyGrad.addColorStop(0, '#1a2a3a');
      skyGrad.addColorStop(1, '#0a1218');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, gy);
    }

    // ---- Ground shadow below fighters ----
    // Subtle dark gradient below the fighting plane
    const groundGrad = ctx.createLinearGradient(0, gy - 5, 0, gy + 30);
    groundGrad.addColorStop(0, 'transparent');
    groundGrad.addColorStop(0.3, 'rgba(0,0,0,0.15)');
    groundGrad.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, gy - 5, w, 35);

    // Bottom fade
    const bottomFade = ctx.createLinearGradient(0, h - 40, 0, h);
    bottomFade.addColorStop(0, 'transparent');
    bottomFade.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = bottomFade;
    ctx.fillRect(0, h - 40, w, 40);

    ctx.restore();

    // Screen flash
    if (flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function getShake() { return { x: shakeX, y: shakeY }; }

  return { homeStage,
    loadBackgrounds, setStage, pickStageForMatch, getCurrentKey, getStageName, getStageBgKey,
    update, render, triggerShake, triggerFlash, getShake
  };
})();
