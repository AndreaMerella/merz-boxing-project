'use strict';

const Characters = (() => {
  // ===== MERZ — Marta "Merz" Masini — Balanced Boxer from Genova =====
  const MERZ = {
    name: 'MERZ',
    fullName: 'Marta "Merz" Masini',
    archetype: 'BALANCED',
    stage: 'Palasport di Genova',
    description: 'Orthodox boxer from Genova. Solid fundamentals, devastating straights.',
    health: 1000,
    walkSpeed: 4.5, backWalkSpeed: 3.2,
    jumpForce: -14, jumpForwardSpeed: 3.5, gravity: 0.65,
    width: 60, height: 130,
    colors: {
      type: 'boxer',
      skin: '#d4a574', hair: '#5c3a1e',
      top: '#1a1a1a', shorts: '#facc15', shortsAccent: '#ffffff',
      gloves: '#dc2626', shoes: '#1a1a1a', headband: '#dc2626'
    },
    hurtboxes: {
      stand: [{ x: -18, y: -120, w: 36, h: 120 }],
      crouch: [{ x: -20, y: -75, w: 40, h: 75 }],
      air: [{ x: -18, y: -110, w: 36, h: 100 }]
    },
    attacks: {
      stand_light: {
        startup: 4, active: 3, recovery: 8, damage: 30, hitstun: 12, blockstun: 8,
        pushbackHit: 3, pushbackBlock: 2, type: 'high', meterGain: 5,
        hitboxes: [{ x: 20, y: -100, w: 45, h: 16 }],
        cancelInto: ['stand_medium', 'special1', 'special2']
      },
      stand_medium: {
        startup: 7, active: 4, recovery: 14, damage: 60, hitstun: 18, blockstun: 12,
        pushbackHit: 5, pushbackBlock: 4, type: 'high', meterGain: 8,
        hitboxes: [{ x: 22, y: -105, w: 55, h: 18 }],
        cancelInto: ['stand_heavy', 'special1', 'special2']
      },
      stand_heavy: {
        startup: 12, active: 5, recovery: 22, damage: 100, hitstun: 24, blockstun: 16,
        pushbackHit: 10, pushbackBlock: 8, type: 'high', meterGain: 12,
        hitboxes: [{ x: 18, y: -110, w: 65, h: 22 }],
        cancelInto: ['special1', 'special2']
      },
      crouch_light: {
        startup: 4, active: 3, recovery: 9, damage: 25, hitstun: 11, blockstun: 7,
        pushbackHit: 2, pushbackBlock: 2, type: 'low', meterGain: 5,
        hitboxes: [{ x: 18, y: -30, w: 48, h: 16 }],
        cancelInto: ['crouch_medium', 'special1', 'special2']
      },
      crouch_medium: {
        startup: 7, active: 4, recovery: 15, damage: 50, hitstun: 16, blockstun: 11,
        pushbackHit: 4, pushbackBlock: 3, type: 'low', meterGain: 8,
        hitboxes: [{ x: 20, y: -40, w: 55, h: 20 }],
        cancelInto: ['crouch_heavy', 'special1', 'special2']
      },
      crouch_heavy: {
        startup: 10, active: 5, recovery: 24, damage: 80, hitstun: 22, blockstun: 14,
        pushbackHit: 8, pushbackBlock: 6, type: 'low', meterGain: 12,
        hitboxes: [{ x: 15, y: -20, w: 65, h: 24 }],
        cancelInto: ['special1', 'special2'], knockdown: true
      },
      air_light: {
        startup: 4, active: 5, recovery: 6, damage: 35, hitstun: 14, blockstun: 10,
        pushbackHit: 2, pushbackBlock: 2, type: 'overhead', meterGain: 5,
        hitboxes: [{ x: 15, y: -10, w: 40, h: 30 }],
        cancelInto: []
      },
      special1: {
        name: 'Under-the-Ropes Double Weave',
        startup: 12, active: 10, recovery: 18, damage: 65, hitstun: 20, blockstun: 14,
        pushbackHit: 10, pushbackBlock: 8, type: 'high', meterGain: 15, hits: 2,
        hitboxes: [{ x: 15, y: -110, w: 65, h: 28 }],
        cancelInto: [], moveForward: 5, lowProfile: true
      },
      special2: {
        name: 'Boccadasse Upper',
        startup: 8, active: 6, recovery: 24, damage: 90, hitstun: 28, blockstun: 14,
        pushbackHit: 6, pushbackBlock: 5, type: 'high', meterGain: 15, invincible: 4,
        hitboxes: [{ x: 10, y: -140, w: 40, h: 50 }],
        cancelInto: [], launchHeight: -10
      },
      super: {
        name: 'Ligurian Storm',
        startup: 6, active: 30, recovery: 28, damage: 280, hitstun: 40, blockstun: 24,
        pushbackHit: 18, pushbackBlock: 15, type: 'high', meterGain: 0, meterCost: 100, hits: 8,
        hitboxes: [{ x: 10, y: -120, w: 80, h: 40 }],
        cancelInto: [], moveForward: 5, screenFlash: true
      }
    }
  };

  // ===== IL FORNAIO — The Baker from Spianata Castelletto =====
  const FORNAIO = {
    name: 'IL FORNAIO',
    fullName: 'Il Fornaio di Castelletto',
    archetype: 'GRAPPLER',
    stage: 'Spianata Castelletto',
    description: 'Panificio warrior. Slow but devastating mattarello swings and focaccia slaps.',
    health: 1200,
    walkSpeed: 3.0, backWalkSpeed: 2.2,
    jumpForce: -12, jumpForwardSpeed: 2.8, gravity: 0.72,
    width: 72, height: 145,
    colors: {
      type: 'baker',
      skin: '#d4a574', hair: '#8b6914',
      top: '#f5f0e0', shorts: '#d4c8a0', shortsAccent: '#8b7d5e',
      gloves: '#8b6914', shoes: '#f5f0e0', headband: null,
      apron: '#f5f0e0', hat: '#ffffff', weapon: '#c4956a',
      checkered1: '#f5f0e0', checkered2: '#3a6b3a'
    },
    hurtboxes: {
      stand: [{ x: -24, y: -135, w: 48, h: 135 }],
      crouch: [{ x: -26, y: -85, w: 52, h: 85 }],
      air: [{ x: -24, y: -125, w: 48, h: 115 }]
    },
    attacks: {
      stand_light: {
        startup: 6, active: 4, recovery: 10, damage: 40, hitstun: 14, blockstun: 9,
        pushbackHit: 4, pushbackBlock: 3, type: 'high', meterGain: 5,
        hitboxes: [{ x: 24, y: -110, w: 55, h: 20 }],
        cancelInto: ['stand_medium', 'special1']
      },
      stand_medium: {
        startup: 9, active: 5, recovery: 16, damage: 75, hitstun: 20, blockstun: 14,
        pushbackHit: 7, pushbackBlock: 5, type: 'high', meterGain: 10,
        hitboxes: [{ x: 26, y: -115, w: 65, h: 22 }],
        cancelInto: ['stand_heavy', 'special1', 'special2']
      },
      stand_heavy: {
        startup: 15, active: 6, recovery: 26, damage: 130, hitstun: 28, blockstun: 18,
        pushbackHit: 14, pushbackBlock: 12, type: 'high', meterGain: 15,
        hitboxes: [{ x: 20, y: -125, w: 75, h: 30 }],
        cancelInto: ['special1', 'special2']
      },
      crouch_light: {
        startup: 6, active: 4, recovery: 10, damage: 35, hitstun: 13, blockstun: 8,
        pushbackHit: 3, pushbackBlock: 2, type: 'low', meterGain: 5,
        hitboxes: [{ x: 22, y: -35, w: 52, h: 18 }],
        cancelInto: ['crouch_medium', 'special1']
      },
      crouch_medium: {
        startup: 9, active: 5, recovery: 16, damage: 65, hitstun: 18, blockstun: 12,
        pushbackHit: 5, pushbackBlock: 4, type: 'low', meterGain: 8,
        hitboxes: [{ x: 24, y: -45, w: 58, h: 22 }],
        cancelInto: ['crouch_heavy', 'special1', 'special2']
      },
      crouch_heavy: {
        startup: 13, active: 6, recovery: 28, damage: 100, hitstun: 26, blockstun: 16,
        pushbackHit: 10, pushbackBlock: 8, type: 'low', meterGain: 12,
        hitboxes: [{ x: 18, y: -25, w: 70, h: 28 }],
        cancelInto: ['special1'], knockdown: true
      },
      air_light: {
        startup: 5, active: 6, recovery: 8, damage: 45, hitstun: 16, blockstun: 12,
        pushbackHit: 3, pushbackBlock: 3, type: 'overhead', meterGain: 5,
        hitboxes: [{ x: 18, y: -5, w: 50, h: 35 }],
        cancelInto: []
      },
      special1: {
        name: 'Flour Slam',
        startup: 16, active: 5, recovery: 24, damage: 85, hitstun: 22, blockstun: 16,
        pushbackHit: 16, pushbackBlock: 14, type: 'overhead', meterGain: 15,
        hitboxes: [{ x: 15, y: -130, w: 75, h: 40 }],
        cancelInto: [], knockdown: true, hitParticles: 'flour'
      },
      special2: {
        name: 'Lancio Farinata',
        startup: 18, active: 5, recovery: 28, damage: 110, hitstun: 32, blockstun: 20,
        pushbackHit: 8, pushbackBlock: 6, type: 'overhead', meterGain: 15,
        hitboxes: [{ x: 10, y: -140, w: 55, h: 50 }],
        cancelInto: [], knockdown: true
      },
      super: {
        name: 'Forno a Legna',
        startup: 8, active: 25, recovery: 32, damage: 320, hitstun: 45, blockstun: 28,
        pushbackHit: 22, pushbackBlock: 18, type: 'high', meterGain: 0, meterCost: 100, hits: 5, armor: 4,
        hitboxes: [{ x: 10, y: -135, w: 85, h: 50 }],
        cancelInto: [], moveForward: 5, screenFlash: true, knockdown: true
      }
    }
  };

  // ===== IL MARANZA — Street Kid from the Vicoli of Genova =====
  const MARANZA = {
    name: 'IL MARANZA',
    fullName: 'Il Maranza dei Vicoli',
    archetype: 'RUSHDOWN',
    stage: 'Vicoli di Genova',
    description: 'Lightning-fast street fighter. Fake Gucci, real damage. Devastating pressure.',
    health: 850,
    walkSpeed: 5.8, backWalkSpeed: 4.2,
    jumpForce: -15, jumpForwardSpeed: 4.5, gravity: 0.62,
    width: 54, height: 125,
    colors: {
      type: 'maranza',
      skin: '#c4956a', hair: '#1a1a1a',
      top: '#0a0a0a', shorts: '#0a0a0a', shortsAccent: '#ffffff',
      gloves: '#c4956a', shoes: '#ffffff', headband: null,
      cap: '#1a6b2a', capBand: '#dc2626', chain: '#facc15',
      stripes: '#ffffff', shoeAccent: '#dc2626'
    },
    hurtboxes: {
      stand: [{ x: -16, y: -115, w: 32, h: 115 }],
      crouch: [{ x: -18, y: -70, w: 36, h: 70 }],
      air: [{ x: -16, y: -105, w: 32, h: 95 }]
    },
    attacks: {
      stand_light: {
        startup: 3, active: 2, recovery: 6, damage: 25, hitstun: 10, blockstun: 7,
        pushbackHit: 2, pushbackBlock: 1, type: 'high', meterGain: 4,
        hitboxes: [{ x: 18, y: -95, w: 42, h: 14 }],
        cancelInto: ['stand_light', 'stand_medium', 'special1', 'special2']
      },
      stand_medium: {
        startup: 6, active: 3, recovery: 12, damage: 50, hitstun: 16, blockstun: 10,
        pushbackHit: 4, pushbackBlock: 3, type: 'high', meterGain: 7,
        hitboxes: [{ x: 20, y: -100, w: 50, h: 16 }],
        cancelInto: ['stand_heavy', 'special1', 'special2']
      },
      stand_heavy: {
        startup: 10, active: 4, recovery: 18, damage: 85, hitstun: 22, blockstun: 14,
        pushbackHit: 8, pushbackBlock: 6, type: 'high', meterGain: 10,
        hitboxes: [{ x: 16, y: -105, w: 58, h: 20 }],
        cancelInto: ['special1', 'special2']
      },
      crouch_light: {
        startup: 3, active: 2, recovery: 7, damage: 20, hitstun: 10, blockstun: 6,
        pushbackHit: 1, pushbackBlock: 1, type: 'low', meterGain: 4,
        hitboxes: [{ x: 16, y: -25, w: 44, h: 14 }],
        cancelInto: ['crouch_medium', 'stand_medium', 'special1', 'special2']
      },
      crouch_medium: {
        startup: 6, active: 3, recovery: 13, damage: 45, hitstun: 15, blockstun: 10,
        pushbackHit: 3, pushbackBlock: 2, type: 'low', meterGain: 7,
        hitboxes: [{ x: 18, y: -35, w: 50, h: 18 }],
        cancelInto: ['crouch_heavy', 'special1', 'special2']
      },
      crouch_heavy: {
        startup: 9, active: 4, recovery: 20, damage: 70, hitstun: 20, blockstun: 12,
        pushbackHit: 6, pushbackBlock: 5, type: 'low', meterGain: 10,
        hitboxes: [{ x: 14, y: -18, w: 60, h: 22 }],
        cancelInto: ['special1', 'special2'], knockdown: true
      },
      air_light: {
        startup: 3, active: 4, recovery: 5, damage: 30, hitstun: 12, blockstun: 9,
        pushbackHit: 2, pushbackBlock: 1, type: 'overhead', meterGain: 4,
        hitboxes: [{ x: 12, y: -5, w: 38, h: 28 }],
        cancelInto: []
      },
      special1: {
        name: 'Curb-Stomp & Bottle Toss',
        startup: 5, active: 12, recovery: 16, damage: 50, hitstun: 16, blockstun: 10,
        pushbackHit: 8, pushbackBlock: 6, type: 'low', meterGain: 12, hits: 2,
        hitboxes: [{ x: 12, y: -30, w: 65, h: 24 }],
        cancelInto: [], moveForward: 6
      },
      special2: {
        name: 'Sgambetto',
        startup: 8, active: 14, recovery: 18, damage: 100, hitstun: 22, blockstun: 14,
        pushbackHit: 6, pushbackBlock: 4, type: 'low', meterGain: 12, hits: 3,
        hitboxes: [{ x: 10, y: -50, w: 55, h: 30 }],
        cancelInto: []
      },
      super: {
        name: 'Rissa nei Caruggi',
        startup: 4, active: 35, recovery: 24, damage: 260, hitstun: 38, blockstun: 22,
        pushbackHit: 14, pushbackBlock: 12, type: 'high', meterGain: 0, meterCost: 100, hits: 12,
        hitboxes: [{ x: 8, y: -115, w: 75, h: 35 }],
        cancelInto: [], moveForward: 6, screenFlash: true
      }
    }
  };

  // ===== L'AVVOCATO — The Lawyer from Piazza De Ferrari =====
  const AVVOCATO = {
    name: "L'AVVOCATO",
    fullName: "L'Avvocato di Piazza De Ferrari",
    archetype: 'ZONER',
    stage: 'Piazza De Ferrari',
    description: 'Sharp mind, sharper briefcase. Controls space with legal precision.',
    health: 950,
    walkSpeed: 3.8, backWalkSpeed: 3.5,
    jumpForce: -13, jumpForwardSpeed: 3.2, gravity: 0.64,
    width: 58, height: 135,
    colors: {
      type: 'lawyer',
      skin: '#d4a574', hair: '#2a2a2a',
      top: '#1e293b', shorts: '#1e293b', shortsAccent: '#0a0a0a',
      gloves: '#d4a574', shoes: '#1a1a1a', headband: null,
      tie: '#dc2626', shirt: '#f0f0f0', glasses: '#c4b090',
      briefcase: '#8b5e3c', cufflinks: '#facc15'
    },
    hurtboxes: {
      stand: [{ x: -20, y: -125, w: 40, h: 125 }],
      crouch: [{ x: -22, y: -78, w: 44, h: 78 }],
      air: [{ x: -20, y: -115, w: 40, h: 105 }]
    },
    attacks: {
      stand_light: {
        startup: 5, active: 3, recovery: 9, damage: 28, hitstun: 11, blockstun: 8,
        pushbackHit: 4, pushbackBlock: 3, type: 'high', meterGain: 5,
        hitboxes: [{ x: 22, y: -105, w: 52, h: 14 }],
        cancelInto: ['stand_medium', 'special1', 'special2']
      },
      stand_medium: {
        startup: 8, active: 4, recovery: 14, damage: 55, hitstun: 17, blockstun: 11,
        pushbackHit: 6, pushbackBlock: 5, type: 'high', meterGain: 8,
        hitboxes: [{ x: 24, y: -108, w: 62, h: 18 }],
        cancelInto: ['stand_heavy', 'special1', 'special2']
      },
      stand_heavy: {
        startup: 13, active: 5, recovery: 24, damage: 95, hitstun: 24, blockstun: 16,
        pushbackHit: 12, pushbackBlock: 10, type: 'high', meterGain: 12,
        hitboxes: [{ x: 20, y: -112, w: 72, h: 24 }],
        cancelInto: ['special1', 'special2']
      },
      crouch_light: {
        startup: 5, active: 3, recovery: 9, damage: 24, hitstun: 10, blockstun: 7,
        pushbackHit: 3, pushbackBlock: 2, type: 'low', meterGain: 5,
        hitboxes: [{ x: 20, y: -32, w: 54, h: 16 }],
        cancelInto: ['crouch_medium', 'special1']
      },
      crouch_medium: {
        startup: 8, active: 4, recovery: 15, damage: 48, hitstun: 16, blockstun: 10,
        pushbackHit: 5, pushbackBlock: 4, type: 'low', meterGain: 8,
        hitboxes: [{ x: 22, y: -42, w: 60, h: 20 }],
        cancelInto: ['crouch_heavy', 'special1', 'special2']
      },
      crouch_heavy: {
        startup: 11, active: 5, recovery: 26, damage: 75, hitstun: 22, blockstun: 14,
        pushbackHit: 8, pushbackBlock: 6, type: 'low', meterGain: 12,
        hitboxes: [{ x: 16, y: -22, w: 68, h: 24 }],
        cancelInto: ['special1'], knockdown: true
      },
      air_light: {
        startup: 5, active: 5, recovery: 7, damage: 32, hitstun: 13, blockstun: 10,
        pushbackHit: 3, pushbackBlock: 2, type: 'overhead', meterGain: 5,
        hitboxes: [{ x: 16, y: -8, w: 44, h: 32 }],
        cancelInto: []
      },
      special1: {
        name: 'Briefcase Slam',
        startup: 12, active: 6, recovery: 20, damage: 70, hitstun: 18, blockstun: 14,
        pushbackHit: 12, pushbackBlock: 10, type: 'overhead', meterGain: 12,
        hitboxes: [{ x: 15, y: -125, w: 80, h: 35 }],
        cancelInto: [], hitParticles: 'paper'
      },
      special2: {
        name: 'Obiezione!',
        startup: 10, active: 4, recovery: 18, damage: 70, hitstun: 20, blockstun: 10,
        pushbackHit: 4, pushbackBlock: 3, type: 'high', meterGain: 12, invincible: 6,
        hitboxes: [{ x: -10, y: -110, w: 45, h: 24 }],
        cancelInto: [], teleportBehind: true
      },
      super: {
        name: 'Sentenza Definitiva',
        startup: 10, active: 20, recovery: 30, damage: 300, hitstun: 42, blockstun: 26,
        pushbackHit: 20, pushbackBlock: 16, type: 'high', meterGain: 0, meterCost: 100, hits: 6,
        hitboxes: [{ x: 20, y: -120, w: 90, h: 45 }],
        cancelInto: [],
        isProjectile: true, projectileSpeed: 5, projectileLifetime: 90, screenFlash: true
      }
    }
  };

  // ===== L'ULTRAS — The Football Ultras from the Stands =====
  const ULTRAS = {
    name: "L'ULTRAS",
    fullName: "L'Ultras della Gradinata",
    archetype: 'BRAWLER',
    stage: 'Stadio Ferraris',
    description: 'Raw aggression from the terraces. Scarf, flares, and pure fury.',
    health: 1100,
    walkSpeed: 4.0, backWalkSpeed: 2.8,
    jumpForce: -13.5, jumpForwardSpeed: 3.8, gravity: 0.68,
    width: 66, height: 140,
    colors: {
      type: 'ultras',
      skin: '#c4956a', hair: '#3a2a1a',
      top: '#1a1a1a', shorts: '#3b4d6b', shortsAccent: '#2a3d5b',
      gloves: '#1a1a1a', shoes: '#3a2a1a', headband: null,
      scarf: '#dc2626', scarfStripe: '#2563eb', hoodie: '#1a1a1a',
      jeans: '#3b4d6b', boots: '#3a2a1a', flare: '#ff4400'
    },
    hurtboxes: {
      stand: [{ x: -22, y: -130, w: 44, h: 130 }],
      crouch: [{ x: -24, y: -82, w: 48, h: 82 }],
      air: [{ x: -22, y: -120, w: 44, h: 110 }]
    },
    attacks: {
      stand_light: {
        startup: 5, active: 3, recovery: 9, damage: 35, hitstun: 13, blockstun: 8,
        pushbackHit: 3, pushbackBlock: 2, type: 'high', meterGain: 5,
        hitboxes: [{ x: 22, y: -105, w: 48, h: 18 }],
        cancelInto: ['stand_medium', 'special1', 'special2']
      },
      stand_medium: {
        startup: 8, active: 4, recovery: 14, damage: 65, hitstun: 19, blockstun: 13,
        pushbackHit: 6, pushbackBlock: 4, type: 'high', meterGain: 9,
        hitboxes: [{ x: 24, y: -110, w: 58, h: 20 }],
        cancelInto: ['stand_heavy', 'special1', 'special2']
      },
      stand_heavy: {
        startup: 14, active: 5, recovery: 24, damage: 115, hitstun: 26, blockstun: 17,
        pushbackHit: 12, pushbackBlock: 10, type: 'high', meterGain: 13,
        hitboxes: [{ x: 20, y: -118, w: 68, h: 26 }],
        cancelInto: ['special1', 'special2']
      },
      crouch_light: {
        startup: 5, active: 3, recovery: 9, damage: 30, hitstun: 12, blockstun: 7,
        pushbackHit: 2, pushbackBlock: 2, type: 'low', meterGain: 5,
        hitboxes: [{ x: 20, y: -30, w: 50, h: 16 }],
        cancelInto: ['crouch_medium', 'special1']
      },
      crouch_medium: {
        startup: 8, active: 4, recovery: 15, damage: 55, hitstun: 17, blockstun: 11,
        pushbackHit: 4, pushbackBlock: 3, type: 'low', meterGain: 8,
        hitboxes: [{ x: 22, y: -40, w: 56, h: 20 }],
        cancelInto: ['crouch_heavy', 'special1', 'special2']
      },
      crouch_heavy: {
        startup: 12, active: 5, recovery: 26, damage: 90, hitstun: 24, blockstun: 15,
        pushbackHit: 9, pushbackBlock: 7, type: 'low', meterGain: 12,
        hitboxes: [{ x: 16, y: -22, w: 65, h: 26 }],
        cancelInto: ['special1'], knockdown: true
      },
      air_light: {
        startup: 4, active: 5, recovery: 7, damage: 38, hitstun: 14, blockstun: 10,
        pushbackHit: 3, pushbackBlock: 2, type: 'overhead', meterGain: 5,
        hitboxes: [{ x: 16, y: -8, w: 46, h: 32 }],
        cancelInto: []
      },
      special1: {
        name: 'Terrace Knuckle Rush',
        startup: 10, active: 6, recovery: 20, damage: 70, hitstun: 18, blockstun: 14,
        pushbackHit: 10, pushbackBlock: 8, type: 'high', meterGain: 14, armor: 1,
        hitboxes: [{ x: 14, y: -115, w: 70, h: 35 }],
        cancelInto: [], moveForward: 7, hitParticles: 'flare'
      },
      special2: {
        name: 'Carica della Curva',
        startup: 10, active: 8, recovery: 22, damage: 90, hitstun: 26, blockstun: 14,
        pushbackHit: 14, pushbackBlock: 10, type: 'high', meterGain: 14, invincible: 3,
        hitboxes: [{ x: 10, y: -130, w: 50, h: 45 }],
        cancelInto: [], moveForward: 7
      },
      super: {
        name: 'Tifo Infernale',
        startup: 7, active: 28, recovery: 30, damage: 300, hitstun: 42, blockstun: 26,
        pushbackHit: 20, pushbackBlock: 16, type: 'high', meterGain: 0, meterCost: 100, hits: 7,
        hitboxes: [{ x: 10, y: -130, w: 85, h: 45 }],
        cancelInto: [], moveForward: 6, screenFlash: true, knockdown: true
      }
    }
  };

  // ===== IL CAMALLO — Harbour Dockworker from Porto di Genova =====
  const CAMALLO = {
    name: 'IL CAMALLO',
    fullName: 'Il Camallo del Porto',
    archetype: 'GRAPPLER',
    stage: 'Porto di Genova',
    description: 'Brutal dockworker with a cargo hook. Slow but devastating grabs and swings.',
    health: 1200,
    walkSpeed: 3.2, backWalkSpeed: 2.4,
    jumpForce: -12, jumpForwardSpeed: 3.0, gravity: 0.72,
    width: 70, height: 145,
    colors: {
      type: 'harbour',
      skin: '#c4956a', hair: '#3a2a1a',
      top: '#5a7a9a', shorts: '#4a6a8a', shortsAccent: '#3a5a7a',
      gloves: '#6b4423', shoes: '#6b4423', headband: null
    },
    hurtboxes: {
      stand: [{ x: -26, y: -140, w: 52, h: 140 }],
      crouch: [{ x: -28, y: -88, w: 56, h: 88 }],
      air: [{ x: -26, y: -130, w: 52, h: 120 }]
    },
    attacks: {
      stand_light: {
        startup: 6, active: 3, recovery: 10, damage: 40, hitstun: 14, blockstun: 9,
        pushbackHit: 3, pushbackBlock: 2, type: 'high', meterGain: 5,
        hitboxes: [{ x: 24, y: -115, w: 50, h: 20 }],
        cancelInto: ['stand_medium', 'special1']
      },
      stand_medium: {
        startup: 10, active: 4, recovery: 16, damage: 75, hitstun: 21, blockstun: 14,
        pushbackHit: 7, pushbackBlock: 5, type: 'high', meterGain: 10,
        hitboxes: [{ x: 26, y: -120, w: 60, h: 24 }],
        cancelInto: ['stand_heavy', 'special1', 'special2']
      },
      stand_heavy: {
        name: 'Hook Swing',
        startup: 16, active: 6, recovery: 26, damage: 130, hitstun: 28, blockstun: 18,
        pushbackHit: 14, pushbackBlock: 12, type: 'high', meterGain: 15,
        hitboxes: [{ x: 18, y: -135, w: 75, h: 30 }],
        cancelInto: ['special2']
      },
      crouch_light: {
        startup: 6, active: 3, recovery: 10, damage: 35, hitstun: 13, blockstun: 8,
        pushbackHit: 2, pushbackBlock: 2, type: 'low', meterGain: 5,
        hitboxes: [{ x: 22, y: -32, w: 52, h: 18 }],
        cancelInto: ['crouch_medium', 'special1']
      },
      crouch_medium: {
        startup: 9, active: 4, recovery: 16, damage: 60, hitstun: 18, blockstun: 12,
        pushbackHit: 5, pushbackBlock: 4, type: 'low', meterGain: 9,
        hitboxes: [{ x: 24, y: -42, w: 58, h: 22 }],
        cancelInto: ['crouch_heavy', 'special1']
      },
      crouch_heavy: {
        startup: 14, active: 5, recovery: 28, damage: 100, hitstun: 26, blockstun: 16,
        pushbackHit: 10, pushbackBlock: 8, type: 'low', meterGain: 13,
        hitboxes: [{ x: 18, y: -24, w: 68, h: 28 }],
        cancelInto: ['special1'], knockdown: true
      },
      air_light: {
        startup: 5, active: 5, recovery: 8, damage: 45, hitstun: 15, blockstun: 10,
        pushbackHit: 4, pushbackBlock: 3, type: 'overhead', meterGain: 6,
        hitboxes: [{ x: 18, y: -10, w: 50, h: 36 }],
        cancelInto: []
      },
      special1: {
        name: 'Harbour Hook Cleave',
        startup: 14, active: 5, recovery: 22, damage: 80, hitstun: 20, blockstun: 14,
        pushbackHit: 16, pushbackBlock: 14, type: 'high', meterGain: 15, armor: 1,
        hitboxes: [{ x: 16, y: -130, w: 72, h: 40 }],
        cancelInto: [], hitParticles: 'steel'
      },
      special2: {
        name: 'Carico Pesante',
        startup: 18, active: 8, recovery: 28, damage: 140, hitstun: 30, blockstun: 20,
        pushbackHit: 16, pushbackBlock: 14, type: 'high', meterGain: 16,
        hitboxes: [{ x: 12, y: -140, w: 60, h: 50 }],
        cancelInto: [], moveForward: 3, knockdown: true
      },
      super: {
        name: 'Scarico Totale',
        startup: 8, active: 30, recovery: 32, damage: 330, hitstun: 44, blockstun: 28,
        pushbackHit: 22, pushbackBlock: 18, type: 'high', meterGain: 0, meterCost: 100, hits: 6,
        hitboxes: [{ x: 10, y: -140, w: 90, h: 50 }],
        cancelInto: [], moveForward: 5, screenFlash: true, knockdown: true
      }
    }
  };

  // ===== KATY TAILOR — Final Boss — P4P Champion =====
  const KATY_TAILOR = {
    name: 'KATY TAILOR',
    fullName: 'Katy "The Needle" Tailor',
    archetype: 'COUNTER-PUNCHER',
    stage: 'Boccadasse Beach',
    description: 'Undisputed P4P queen. Olympic pedigree, razor footwork, lethal counters.',
    health: 1200,
    walkSpeed: 5.0, backWalkSpeed: 4.0,
    jumpForce: -14, jumpForwardSpeed: 3.8, gravity: 0.65,
    width: 60, height: 130,
    isBoss: true,
    scale: 1.15,   // she stands taller than Merz
    colors: {
      type: 'boxer',  // Merz's poses...
      sprite: 'boss', // ...in her own colours: black hair, green, white, orange
      skin: '#e8c4a0', hair: '#111111',
      top: '#1a6b1a', shorts: '#ffffff', shortsAccent: '#ff8c00',
      gloves: '#228b22', shoes: '#1a1a1a', headband: '#ff8c00'
    },
    hurtboxes: {
      stand: [{ x: -18, y: -120, w: 36, h: 120 }],
      crouch: [{ x: -20, y: -75, w: 40, h: 75 }],
      air: [{ x: -18, y: -110, w: 36, h: 100 }]
    },
    attacks: {
      stand_light: {
        startup: 3, active: 3, recovery: 7, damage: 35, hitstun: 13, blockstun: 9,
        pushbackHit: 3, pushbackBlock: 2, type: 'high', meterGain: 6,
        hitboxes: [{ x: 20, y: -100, w: 50, h: 16 }],
        cancelInto: ['stand_medium', 'special1', 'special2']
      },
      stand_medium: {
        startup: 6, active: 4, recovery: 13, damage: 70, hitstun: 19, blockstun: 13,
        pushbackHit: 6, pushbackBlock: 4, type: 'high', meterGain: 9,
        hitboxes: [{ x: 22, y: -105, w: 60, h: 18 }],
        cancelInto: ['stand_heavy', 'special1', 'special2']
      },
      stand_heavy: {
        startup: 10, active: 5, recovery: 20, damage: 110, hitstun: 26, blockstun: 17,
        pushbackHit: 12, pushbackBlock: 9, type: 'high', meterGain: 14,
        hitboxes: [{ x: 18, y: -110, w: 70, h: 22 }],
        cancelInto: ['special1', 'special2']
      },
      crouch_light: {
        startup: 3, active: 3, recovery: 8, damage: 30, hitstun: 12, blockstun: 8,
        pushbackHit: 2, pushbackBlock: 2, type: 'low', meterGain: 6,
        hitboxes: [{ x: 18, y: -30, w: 52, h: 16 }],
        cancelInto: ['crouch_medium', 'special1', 'special2']
      },
      crouch_medium: {
        startup: 6, active: 4, recovery: 14, damage: 55, hitstun: 17, blockstun: 12,
        pushbackHit: 5, pushbackBlock: 3, type: 'low', meterGain: 9,
        hitboxes: [{ x: 20, y: -40, w: 58, h: 20 }],
        cancelInto: ['crouch_heavy', 'special1', 'special2']
      },
      crouch_heavy: {
        startup: 9, active: 5, recovery: 22, damage: 90, hitstun: 23, blockstun: 15,
        pushbackHit: 9, pushbackBlock: 7, type: 'low', meterGain: 14,
        hitboxes: [{ x: 15, y: -20, w: 68, h: 24 }],
        cancelInto: ['special1', 'special2'], knockdown: true
      },
      air_light: {
        startup: 4, active: 6, recovery: 8, damage: 40, hitstun: 14, blockstun: 10,
        pushbackHit: 2, pushbackBlock: 2, type: 'high', meterGain: 6,
        hitboxes: [{ x: 15, y: -20, w: 50, h: 40 }],
        cancelInto: []
      },
      special1: {
        startup: 5, active: 6, recovery: 16, damage: 75, hitstun: 22, blockstun: 14,
        pushbackHit: 10, pushbackBlock: 6, type: 'high', meterGain: 15,
        hitboxes: [{ x: 15, y: -110, w: 65, h: 30 }],
        cancelInto: [], moveForward: 8, hits: 2
      },
      special2: {
        startup: 20, active: 15, recovery: 10, damage: 55, hitstun: 20, blockstun: 14,
        pushbackHit: 8, pushbackBlock: 6, type: 'high', meterGain: 20,
        hitboxes: [{ x: 100, y: -90, w: 30, h: 30 }],
        cancelInto: [], isProjectile: true, projSpeed: 9, projLifetime: 55
      },
      super: {
        startup: 6, active: 35, recovery: 28, damage: 380, hitstun: 48, blockstun: 30,
        pushbackHit: 24, pushbackBlock: 20, type: 'high', meterGain: 0, meterCost: 100, hits: 7,
        hitboxes: [{ x: 10, y: -140, w: 95, h: 55 }],
        cancelInto: [], moveForward: 6, screenFlash: true, knockdown: true
      }
    }
  };

  const roster = [MERZ, FORNAIO, MARANZA, AVVOCATO, ULTRAS, CAMALLO];

  function getByName(name) {
    return roster.find(c => c.name === name) || (name === KATY_TAILOR.name ? KATY_TAILOR : null);
  }

  return { roster, getByName, MERZ, FORNAIO, MARANZA, AVVOCATO, ULTRAS, CAMALLO, KATY_TAILOR };
})();
