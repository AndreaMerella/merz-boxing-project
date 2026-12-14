'use strict';

const SpriteSystem = (() => {
  const SHEET_COLS = 5;
  const SHEET_ROWS = 2;

  const CHAR_TYPES = ['boxer', 'baker', 'maranza', 'lawyer', 'ultras', 'harbour'];

  const FRAME = {
    IDLE:      0,
    WALK:      1,
    LIGHT:     2,
    MEDIUM:    3,
    HEAVY:     4,
    CROUCH:    5,
    BLOCK:     6,
    JUMP:      7,
    HITSTUN:   8,
    KNOCKDOWN: 9
  };

  // Per-character sprite sheets and dimensions
  const sheets = {};
  let loaded = false;
  let onLoadCallbacks = [];
  let refFrameH = 0; // reference frame height for scaling

  function load(callback) {
    if (loaded) { if (callback) callback(); return; }
    if (callback) onLoadCallbacks.push(callback);

    let remaining = CHAR_TYPES.length;

    CHAR_TYPES.forEach(type => {
      const img = new Image();
      img.onload = () => {
        const fw = Math.floor(img.width / SHEET_COLS);
        const fh = Math.floor(img.height / SHEET_ROWS);
        sheets[type] = { img, frameW: fw, frameH: fh };
        if (fh > refFrameH) refFrameH = fh;
        remaining--;
        if (remaining <= 0) {
          loaded = true;
          console.log(`Sprites loaded: ${Object.keys(sheets).length} characters, ref frame: ${refFrameH}px`);
          onLoadCallbacks.forEach(cb => cb());
          onLoadCallbacks = [];
        }
      };
      img.onerror = () => {
        console.warn(`Failed to load sprite sheet for ${type}`);
        remaining--;
        if (remaining <= 0) { loaded = true; onLoadCallbacks.forEach(cb => cb()); onLoadCallbacks = []; }
      };
      img.src = `assets/sprites/${type}_sheet.png`;
    });
  }

  function isLoaded() { return loaded; }
  function getSource(charType) { return sheets[charType] ? sheets[charType].img : null; }
  function getFrameW(charType) { return sheets[charType] ? sheets[charType].frameW : 100; }
  function getFrameH(charType) { return sheets[charType] ? sheets[charType].frameH : 200; }
  function getRefFrameH() { return refFrameH || 200; }

  function getFrameRect(charType, frameIndex) {
    const sheet = sheets[charType];
    if (!sheet) return { sx: 0, sy: 0, sw: 100, sh: 200 };

    const col = frameIndex % SHEET_COLS;
    const row = Math.floor(frameIndex / SHEET_COLS);
    // Padding matches gutter baked into sheets by process_sheets.py
    const pad = 10;
    return {
      sx: col * sheet.frameW + pad,
      sy: row * sheet.frameH + pad,
      sw: sheet.frameW - pad * 2,
      sh: sheet.frameH - pad * 2
    };
  }

  function stateToFrame(fighter) {
    const st = fighter.state;
    switch (st) {
      case FighterStates.IDLE:
        if (fighter.introWalking) {
          return (Math.floor(fighter.animTimer / 8) % 2 === 0) ? FRAME.WALK : FRAME.IDLE;
        }
        if (fighter.introPosing) return FRAME.BLOCK;
        return FRAME.IDLE;
      case FighterStates.WALK_FORWARD:
      case FighterStates.WALK_BACK:
        return (Math.floor(fighter.animTimer / 8) % 2 === 0) ? FRAME.WALK : FRAME.IDLE;
      case FighterStates.CROUCH:
      case FighterStates.BLOCK_LOW:
        return FRAME.CROUCH;
      case FighterStates.BLOCK_HIGH:
      case FighterStates.BLOCKSTUN:
        return FRAME.BLOCK;
      case FighterStates.JUMP:
      case FighterStates.JUMP_FORWARD:
      case FighterStates.JUMP_BACK:
        return FRAME.JUMP;
      case FighterStates.HITSTUN:
        return FRAME.HITSTUN;
      case FighterStates.KNOCKDOWN:
      case FighterStates.KO:
        return FRAME.KNOCKDOWN;
      case FighterStates.GETUP:
        return (fighter.getupTimer > GETUP_FRAMES * 0.5) ? FRAME.KNOCKDOWN : FRAME.IDLE;
      case FighterStates.ATTACK:
      case FighterStates.SUPER_FLASH:
        return attackToFrame(fighter);
      default:
        return FRAME.IDLE;
    }
  }

  function attackToFrame(fighter) {
    const name = fighter.currentAttackName || '';
    const atk = fighter.currentAttack;
    const frame = fighter.attackFrame || 0;
    const inStartup = atk && frame < atk.startup;

    // Crouch attacks: show crouch during startup, then attack frame during active/recovery
    if (name.includes('crouch')) {
      if (inStartup) return FRAME.CROUCH;
      if (name.includes('heavy'))  return FRAME.HEAVY;
      if (name.includes('medium')) return FRAME.MEDIUM;
      return FRAME.LIGHT;
    }
    if (name === 'air_light')     return FRAME.JUMP;
    if (name === 'super')         return FRAME.HEAVY;
    if (name === 'special2')      return FRAME.HEAVY;
    if (name === 'special1')      return FRAME.MEDIUM;
    if (name.includes('heavy'))   return FRAME.HEAVY;
    if (name.includes('medium'))  return FRAME.MEDIUM;
    if (name.includes('light'))   return FRAME.LIGHT;
    return FRAME.LIGHT;
  }

  return { load, isLoaded, getSource, getFrameRect, getFrameW, getFrameH, getRefFrameH, stateToFrame, FRAME, CHAR_TYPES };
})();
