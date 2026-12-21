// Sprites: one atlas per fighter (webp with alpha), ten poses each, cut from the original sheets.
// Every pose has its own box and a foot anchor, so poses line up on the floor.
// On top of the poses sits a small motion layer: breathing, steps, wind-up, follow-through, hits, falls, landings.
'use strict';

const SpriteSystem = (() => {
  const CHAR_TYPES = ['boxer', 'baker', 'maranza', 'lawyer', 'ultras', 'harbour'];
  const SHEETS = [...CHAR_TYPES, 'boss'];   // the boss has her own colours on Merz's poses
  // [x, y, w, h, anchorX, anchorY] per pose
  const ATLAS = {"boxer":[[2,2,335,464,167.0,464],[341,2,377,464,165.5,464],[722,2,371,459,161.5,459],[1097,2,251,494,126.0,494],[1352,2,303,331,151.0,331],[1659,2,320,338,140.0,338],[2,500,318,460,158.5,460],[324,500,251,477,127.0,477],[579,500,342,450,204.5,450],[925,500,395,138,201.0,138]],"baker":[[2,2,362,511,180.5,511],[368,2,518,484,184.0,484],[890,2,426,486,178.0,486],[1320,2,338,530,168.5,530],[2,536,366,403,182.5,403],[372,536,440,374,156.5,374],[816,536,364,445,171.0,445],[1184,536,353,483,176.0,483],[1541,536,301,500,155.5,500],[2,1040,486,200,302.0,200]],"maranza":[[2,2,348,456,173.5,456],[354,2,393,457,168.5,457],[751,2,401,447,173.0,447],[1156,2,362,375,197.0,375],[1522,2,404,463,244.0,463],[2,469,423,358,163.0,358],[429,469,324,444,161.5,444],[757,469,374,454,199.5,454],[1135,469,282,470,127.0,470],[1421,469,498,168,336.0,168]],"lawyer":[[2,2,300,446,150.5,446],[306,2,373,438,153.0,438],[683,2,416,435,165.5,435],[1103,2,312,499,159.5,499],[1419,2,353,338,202.0,338],[2,505,424,451,166.0,451],[430,505,297,431,148.0,431],[731,505,389,453,218.5,453],[1124,505,282,464,126.0,464],[1410,505,474,202,310.0,202]],"ultras":[[2,2,317,443,158.0,443],[323,2,368,438,158.0,438],[695,2,396,422,159.5,422],[1095,2,342,439,158.0,439],[1441,2,326,457,163.0,457],[2,463,282,460,146.0,460],[288,463,294,434,146.5,434],[586,463,400,488,216.0,488],[990,463,267,447,128.5,447],[1261,463,453,163,289.0,163]],"harbour":[[2,2,306,428,151.0,428],[312,2,421,416,161.5,416],[737,2,426,404,160.5,404],[1167,2,304,510,136.0,510],[1475,2,323,300,208.0,300],[2,516,274,497,108.0,497],[280,516,298,415,148.5,415],[582,516,373,390,155.0,390],[959,516,351,438,149.0,438],[1314,516,435,165,267.0,165]]};
  ATLAS.boss = ATLAS.boxer;
  const FRAME = { IDLE: 0, WALK: 0, LIGHT: 1, MEDIUM: 2, HEAVY: 3, CROUCH: 5, BLOCK: 6, JUMP: 7, HITSTUN: 8, KNOCKDOWN: 9 };

  // Which pose each fighter uses for each move. A pair means it alternates (flurries).
  // crouch: -1 means this fighter has no crouch pose: the idle pose is pressed down instead.
  const MOVES = {
    boxer:   { crouch: 5, block: 6, jump: 7, hit: 8, ko: 9, win: 3, stand_light: 1, stand_medium: 2, stand_heavy: 3, crouch_light: 4, crouch_medium: 4, crouch_heavy: 3, air_light: 7, special1: 4, special2: 3, super: [1, 2] },
    baker:   { crouch: 4, block: 7, jump: 6, hit: 8, ko: 9, win: 3, stand_light: 1, stand_medium: 2, stand_heavy: 3, crouch_light: 4, crouch_medium: 4, crouch_heavy: 5, air_light: 6, special1: 3, special2: 2, super: [2, 3] },
    maranza: { crouch: 3, block: 6, jump: 5, hit: 8, ko: 9, win: 7, stand_light: 1, stand_medium: 2, stand_heavy: 4, crouch_light: 3, crouch_medium: 3, crouch_heavy: 3, air_light: 5, special1: 7, special2: 3, super: [1, 2, 4] },
    lawyer:  { crouch: 4, block: 6, jump: 0, hit: 8, ko: 9, win: 3, stand_light: 1, stand_medium: 2, stand_heavy: 3, crouch_light: 4, crouch_medium: 4, crouch_heavy: 5, air_light: 5, special1: 4, special2: 1, super: 7 },
    ultras:  { crouch: -1, block: 6, jump: 5, hit: 8, ko: 9, win: 7, stand_light: 1, stand_medium: 2, stand_heavy: 4, crouch_light: 3, crouch_medium: 3, crouch_heavy: 4, air_light: 5, special1: [1, 2], special2: 4, super: 7 },
    harbour: { crouch: 4, block: 6, jump: 5, hit: 8, ko: 9, win: 3, stand_light: 1, stand_medium: 2, stand_heavy: 7, crouch_light: 4, crouch_medium: 4, crouch_heavy: 3, air_light: 5, special1: 2, special2: 7, super: [2, 7] }
  };
  // kicks and sweeps reach further: they lunge less
  const KICKS = { maranza: [3, 4, 5], ultras: [3, 4, 5], lawyer: [5], baker: [5] };

  const sheets = {};
  let loaded = false, onLoad = [];

  function load(callback) {
    if (loaded) { if (callback) callback(); return; }
    if (callback) onLoad.push(callback);
    let left = SHEETS.length;
    const done = () => { if (--left <= 0) { loaded = true; onLoad.forEach(cb => cb()); onLoad = []; } };
    SHEETS.forEach(type => {
      const img = new Image();
      img.onload = () => { sheets[type] = img; done(); };
      img.onerror = () => { console.warn('sprite atlas missing: ' + type); done(); };
      img.src = `assets/sprites/${type}.webp`;
    });
  }
  const isLoaded = () => loaded;
  const getSource = t => sheets[t] || null;
  const raw = (t, i) => (ATLAS[t] || ATLAS.boxer)[i] || (ATLAS[t] || ATLAS.boxer)[0];
  // Old interface, used by the menus and the HUD portraits
  function getFrameRect(t, i) { const f = raw(t, i); return { sx: f[0], sy: f[1], sw: f[2], sh: f[3], ax: f[4], ay: f[5] }; }
  const getFrameW = t => raw(t, 0)[2];
  const getFrameH = t => raw(t, 0)[3];
  const getRefFrameH = () => 464;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = k => k * k * (3 - 2 * k);
  const pick = (v, n) => Array.isArray(v) ? v[Math.floor(n / 5) % v.length] : v;

  // Pose + motion for this tick. Offsets are in fractions of the fighter's height; rot in radians (positive = leans forward).
  function pose(f) {
    const t = f.char.colors.type, m = MOVES[t] || MOVES.boxer, S = FighterStates;
    const a = f.anim || (f.anim = { landT: 0, wasAir: false, hitT: 0, lastState: '' });
    const air = f.y < GROUND_Y - 0.5;
    if (a.wasAir && !air) a.landT = 7;
    a.wasAir = air;
    if (f.state === S.HITSTUN && a.lastState !== S.HITSTUN) a.hitT = 10;
    a.lastState = f.state;
    if (a.landT > 0) a.landT--; if (a.hitT > 0) a.hitT--;

    const T = f.animTimer, p = { frame: 0, x: 0, y: 0, rot: 0, sx: 1, sy: 1, ghost: 0, flash: 0, squashIdle: false };
    const st = f.state;
    let walking = false;

    if (typeof Engine !== 'undefined' && (Engine.getState() === 'round_end' || Engine.getState() === 'match_end') && f.health > 0 && f.isGrounded() && st !== S.KO) {
      // winner: arms up, a small bounce
      p.frame = m.win; p.y = -Math.abs(Math.sin(T * 0.12)) * 0.03;
    } else switch (st) {
      case S.IDLE:
        if (f.introPosing) { p.frame = m.win; break; }
        if (f.introWalking) { walking = true; break; }
        p.frame = 0;
        p.sy = 1 + Math.sin(T * 0.075) * 0.012; p.sx = 1 - Math.sin(T * 0.075) * 0.006;
        p.rot = Math.sin(T * 0.037) * 0.012;
        break;
      case S.WALK_FORWARD: case S.WALK_BACK:
        walking = true; break;
      case S.CROUCH: case S.BLOCK_LOW:
        if (m.crouch < 0) { p.frame = 0; p.sy = 0.8; p.sx = 1.06; } else p.frame = m.crouch;
        p.sy *= 1 + Math.sin(T * 0.075) * 0.008;
        if (st === S.BLOCK_LOW) p.x = -0.02;
        break;
      case S.BLOCK_HIGH: case S.BLOCKSTUN:
        p.frame = m.block; p.x = -0.025 * clamp(f.stunFrames / 8, 0, 1); p.rot = -0.03 * clamp(f.stunFrames / 8, 0, 1);
        break;
      case S.JUMP: case S.JUMP_FORWARD: case S.JUMP_BACK: {
        p.frame = m.jump;
        const up = clamp(-f.velY / 14, -1, 1);
        p.sy = 1 + up * 0.06; p.sx = 1 - up * 0.04;
        if (st === S.JUMP_FORWARD) p.rot = 0.05; if (st === S.JUMP_BACK) p.rot = -0.06;
        break;
      }
      case S.HITSTUN:
        p.frame = m.hit;
        p.rot = -0.1 * clamp(f.stunFrames / 14, 0, 1);
        p.x = -0.02 * clamp(f.stunFrames / 14, 0, 1) + (a.hitT > 0 ? (a.hitT % 2 ? 0.01 : -0.01) : 0);
        p.flash = a.hitT > 6 ? 0.75 : a.hitT > 3 ? 0.35 : 0;
        if (air) p.rot -= 0.3;
        break;
      case S.KNOCKDOWN: case S.KO:
        if (air) { p.frame = m.hit; p.rot = -0.25 - clamp(f.stateFrame / 22, 0, 1) * 0.9; p.flash = f.stateFrame < 4 ? 0.7 : 0; }
        else {
          p.frame = m.ko;
          const k = f.stateFrame;
          if (a.landT > 0) { p.y = -Math.sin(a.landT / 7 * Math.PI) * 0.05; }
          if (st === S.KO) p.sy = 1 + Math.sin(k * 0.05) * 0.01;
        }
        break;
      case S.GETUP: {
        const k = 1 - clamp(f.getupTimer / GETUP_FRAMES, 0, 1);
        if (k < 0.4) p.frame = m.ko;
        else if (k < 0.75) { if (m.crouch < 0) { p.frame = 0; p.sy = 0.78; p.sx = 1.06; } else p.frame = m.crouch; p.y = 0.01; }
        else { p.frame = 0; p.sy = 0.94 + (k - 0.75) * 0.24; }
        break;
      }
      case S.SUPER_FLASH:
        p.frame = pick(m.super, 0); p.x = -0.04; p.rot = -0.08; p.sy = 1.03;
        break;
      case S.ATTACK: {
        const atk = f.currentAttack, name = f.currentAttackName || 'stand_light';
        let fr = m[name]; if (fr === undefined) fr = m.stand_light;
        const n = f.attackFrame || 0;
        if (!atk) { p.frame = pick(fr, n); break; }
        const su = Math.max(1, atk.startup), ac = Math.max(1, atk.active), rc = Math.max(1, atk.recovery);
        const kick = (KICKS[t] || []).includes(Array.isArray(fr) ? fr[0] : fr);
        const reach = kick ? 0.025 : 0.06;
        if (n < su) {
          // wind-up: lean back first, then the move starts
          const k = n / su;
          p.frame = k < 0.5 && !name.startsWith('crouch') && name !== 'air_light' ? (air ? m.jump : 0) : pick(fr, n);
          p.x = -0.035 * smooth(Math.min(1, k * 1.6)); p.rot = -0.05 * smooth(Math.min(1, k * 1.6)); p.sx = 1 - 0.03 * k;
          if (name.startsWith('crouch') && m.crouch >= 0 && k < 0.5) p.frame = m.crouch;
        } else if (n < su + ac) {
          // strike: snap forward, a short trail behind
          const k = (n - su) / ac;
          p.frame = pick(fr, n);
          p.x = reach * (1 - 0.3 * k); p.rot = 0.045 * (1 - k); p.sx = 1.03;
          p.ghost = (1 - k) * (n - su < 3 ? 1 : 0.5);
        } else {
          // recovery: come back with a small overshoot
          const k = clamp((n - su - ac) / rc, 0, 1);
          p.frame = k < 0.65 ? pick(fr, n) : (air ? m.jump : 0);
          p.x = reach * 0.7 * (1 - smooth(k)) - 0.012 * Math.sin(k * Math.PI);
          p.rot = 0.02 * (1 - k);
        }
        if (name === 'super' || name === 'special1' && Array.isArray(fr)) p.ghost = Math.max(p.ghost, 0.5);
        break;
      }
      default: p.frame = 0;
    }

    if (walking) {
      // a step: the idle stance rocks, dips on each foot, and leans into the direction
      const fwd = st !== S.WALK_BACK, ph = T * (fwd ? 0.22 : 0.18);
      p.frame = 0;
      p.y = -Math.abs(Math.sin(ph)) * 0.022;
      p.sy = 1 - Math.abs(Math.cos(ph)) * 0.02;
      p.rot = (fwd ? 0.04 : -0.035) + Math.sin(ph) * 0.015;
      p.x = Math.sin(ph) * 0.006;
    }
    if (a.landT > 0 && !air && st !== S.KNOCKDOWN && st !== S.KO) { const k = a.landT / 7; p.sy *= 1 - 0.09 * k; p.sx *= 1 + 0.06 * k; }
    return p;
  }

  // Kept for anything that still asks for a frame number
  function stateToFrame(f) { return pose(f).frame; }
  function attackToFrame(f) { return pose(f).frame; }

  return { load, isLoaded, getSource, getFrameRect, getFrameW, getFrameH, getRefFrameH, stateToFrame, attackToFrame, pose, raw, FRAME, CHAR_TYPES, MOVES };
})();
