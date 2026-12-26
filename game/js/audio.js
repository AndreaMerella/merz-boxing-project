'use strict';

const GameAudio = (() => {
  let ctx = null;
  let masterGain = null;
  let sfxGain = null;
  let musicGain = null;
  let compressor = null;

  let musicOn = true;
  let sfxOn = true;
  let currentMusic = null; // { oscs, gains, interval }
  let currentStage = null;

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();

    // Master bus
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 8;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.15;
    compressor.connect(ctx.destination);

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.6;
    masterGain.connect(compressor);

    // SFX bus
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 1.0;
    sfxGain.connect(masterGain);

    // Music bus (lower volume)
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.18;
    musicGain.connect(masterGain);
  }

  function ensureCtx() {
    if (!ctx) init();
    if (ctx.state === 'suspended') ctx.resume();
  }

  // ========== SFX PRIMITIVES ==========

  function noise(duration, vol, hpFreq, lpFreq) {
    ensureCtx();
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * duration * 0.25));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = hpFreq || 1500;

    let chain = src.connect(hp);

    if (lpFreq) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = lpFreq;
      chain = chain.connect(lp);
    }

    const g = ctx.createGain();
    g.gain.value = vol;
    chain.connect(g).connect(sfxGain);
    src.start();
  }

  function tone(freq, duration, type, vol, decay, pitchEnd) {
    ensureCtx();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (decay) {
      osc.frequency.exponentialRampToValueAtTime(pitchEnd || freq * 0.25, t + duration);
    }
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(g).connect(sfxGain);
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }

  // Distorted tone for 8-bit crunch
  function crunchTone(freq, duration, vol) {
    ensureCtx();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.4, t + duration);

    const ws = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i / 128) - 1;
      curve[i] = Math.tanh(x * 3);
    }
    ws.curve = curve;

    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(ws).connect(g).connect(sfxGain);
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }

  // ========== GAME SFX ==========

  function hitLight() {
    noise(0.05, 0.22, 2500, 6000);
    tone(420, 0.04, 'square', 0.1, true, 200);
    crunchTone(600, 0.03, 0.06);
  }

  function hitMedium() {
    noise(0.08, 0.3, 1800, 5000);
    tone(250, 0.09, 'square', 0.15, true, 100);
    crunchTone(380, 0.06, 0.08);
    tone(500, 0.05, 'triangle', 0.07, true);
  }

  function hitHeavy() {
    noise(0.14, 0.4, 1200, 4000);
    tone(100, 0.2, 'sawtooth', 0.22, true, 35);
    crunchTone(200, 0.12, 0.12);
    tone(55, 0.25, 'sine', 0.18, true, 25);
    // Sub-bass thump
    tone(40, 0.15, 'sine', 0.15, true, 20);
  }

  function block() {
    noise(0.04, 0.18, 3500, 8000);
    tone(900, 0.06, 'square', 0.07, true, 500);
    tone(1400, 0.04, 'triangle', 0.04);
  }

  function whiff() {
    noise(0.035, 0.07, 4000, 10000);
    tone(800, 0.03, 'sine', 0.03, true, 2000);
  }

  function ko() {
    ensureCtx();
    hitHeavy();
    setTimeout(() => {
      // Deep impact
      tone(60, 0.6, 'sine', 0.3, true, 20);
      tone(40, 0.7, 'triangle', 0.2, true, 15);
      noise(0.35, 0.35, 600, 2000);
      crunchTone(120, 0.4, 0.15);
    }, 80);
    setTimeout(() => {
      // Descending 8-bit death tone
      tone(400, 0.15, 'square', 0.1, true, 300);
      setTimeout(() => tone(300, 0.15, 'square', 0.1, true, 200), 100);
      setTimeout(() => tone(200, 0.2, 'square', 0.1, true, 100), 200);
    }, 300);
  }

  function roundBell() {
    ensureCtx();
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const st = t + i * 0.26;
      const partials = [
        { freq: 740, amp: 0.14, decay: 1.4 },
        { freq: 1192, amp: 0.09, decay: 1.0 },
        { freq: 1785, amp: 0.05, decay: 0.6 },
        { freq: 2200, amp: 0.03, decay: 0.4 }
      ];
      partials.forEach(p => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(p.freq * 1.004, st);
        osc.frequency.exponentialRampToValueAtTime(p.freq, st + 0.015);
        g.gain.setValueAtTime(0.001, st);
        g.gain.linearRampToValueAtTime(p.amp, st + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, st + p.decay);
        osc.connect(g).connect(sfxGain);
        osc.start(st);
        osc.stop(st + p.decay + 0.05);
      });
    }
  }

  function superActivate() {
    ensureCtx();
    // Dramatic ascending arpeggio
    const notes = [200, 300, 400, 500, 650, 800];
    notes.forEach((f, i) => {
      setTimeout(() => {
        tone(f, 0.12, 'sawtooth', 0.12, false);
        crunchTone(f * 1.01, 0.08, 0.06);
      }, i * 40);
    });
    setTimeout(() => {
      noise(0.2, 0.25, 800, 3000);
      tone(900, 0.3, 'sine', 0.1, true, 1200);
    }, 220);
  }

  function menuSelect() {
    ensureCtx();
    tone(700, 0.06, 'square', 0.07);
    tone(1050, 0.04, 'square', 0.04);
  }

  function menuConfirm() {
    ensureCtx();
    tone(550, 0.05, 'square', 0.08);
    setTimeout(() => tone(825, 0.07, 'square', 0.1), 50);
    setTimeout(() => crunchTone(1100, 0.05, 0.05), 90);
  }

  // Footstep (subtle)
  function footstep() {
    noise(0.02, 0.04, 200, 800);
  }

  // Prop pickup
  function propPickup() {
    ensureCtx();
    tone(500, 0.06, 'square', 0.08);
    setTimeout(() => tone(800, 0.06, 'square', 0.08), 40);
  }

  // Prop throw
  function propThrow() {
    ensureCtx();
    tone(300, 0.08, 'sawtooth', 0.1, true, 600);
    noise(0.06, 0.1, 2000, 6000);
  }

  // Prop break
  function propBreak() {
    noise(0.12, 0.3, 1000, 5000);
    crunchTone(150, 0.1, 0.1);
  }

  // ========== SHOW: titles, wins, the belt ==========
  const ready = () => !!ctx && ctx.state === 'running';

  function note(freq, at, dur, type, vol) {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.setValueAtTime(vol * 0.8, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(sfxGain); o.start(t); o.stop(t + dur + 0.02);
  }
  function fanfare(big) {
    ensureCtx();
    const C = 523.25, E = 659.25, G = 783.99, A = 880, B = 987.77, C2 = 1046.5, D2 = 1174.7, E2 = 1318.5;
    const line = big
      ? [[C, 0, .16], [C, .18, .16], [C, .36, .16], [E, .54, .5], [C, 1.08, .16], [E, 1.26, .16], [G, 1.44, .8], [A, 2.3, .25], [B, 2.58, .25], [C2, 2.86, .5], [D2, 3.4, .25], [E2, 3.68, 1.6]]
      : [[C, 0, .12], [E, .13, .12], [G, .26, .12], [C2, .39, .3], [G, .72, .12], [C2, .86, .7]];
    line.forEach(([f, at, d]) => { note(f, at, d, 'square', 0.07); note(f / 2, at, d, 'sawtooth', 0.05); note(f * 0.749, at, d, 'square', 0.03); });
  }
  function cheer(seconds) {
    ensureCtx();
    const n = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = buf;
    [[700, .11], [1500, .07], [2600, .03]].forEach(([f, v], i) => {
      const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 1.4;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.25);
      for (let k = 1; k < seconds * 3; k++) g.gain.linearRampToValueAtTime(v * (0.7 + 0.3 * Math.sin(k * 1.7 + i)) * (1 - k / (seconds * 3)), t + 0.25 + k / 3.3);
      g.gain.linearRampToValueAtTime(0.0001, t + seconds);
      s.connect(b).connect(g).connect(sfxGain);
    });
    s.start();
  }
  function slam() { tone(90, 0.35, 'sine', 0.3, true, 30); noise(0.18, 0.22, 200, 2400); }
  function riser() { tone(110, 1.9, 'sawtooth', 0.05, true, 880); tone(165, 1.9, 'triangle', 0.08, true, 1320); }
  function firework() { noise(0.5, 0.12, 900, 5200); tone(140, 0.25, 'sine', 0.1, true, 45); }

  // ========== 8-BIT STAGE MUSIC ==========
  //
  // Each stage has a simple looping sequence of notes played with
  // square/triangle waves. Tempo ~130 BPM, 16th-note grid.

  // Note frequencies (octave 3-5)
  const N = {
    C3:131, D3:147, E3:165, F3:175, G3:196, A3:220, B3:247,
    C4:262, D4:294, E4:330, F4:349, G4:392, A4:440, B4:494,
    C5:523, D5:587, E5:659, F5:698, G5:784, A5:880,
    R:0 // rest
  };

  // Stage music definitions: { bpm, bass[], lead[], leadWave }
  const STAGE_MUSIC = {
    boccadasse: {
      // Bright Mediterranean feel — C major
      bpm: 128,
      bass: [N.C3,N.R,N.C3,N.G3, N.A3,N.R,N.A3,N.E3, N.F3,N.R,N.F3,N.C3, N.G3,N.R,N.G3,N.D3],
      lead: [N.E5,N.G5,N.C5,N.R, N.E5,N.D5,N.C5,N.R, N.A4,N.C5,N.F4,N.R, N.G4,N.B4,N.D5,N.R],
      leadWave: 'square'
    },
    marassi: {
      // Aggressive stadium anthem — E minor, driving
      bpm: 145,
      bass: [N.E3,N.E3,N.R,N.E3, N.G3,N.R,N.B3,N.R, N.A3,N.A3,N.R,N.A3, N.B3,N.R,N.E3,N.R],
      lead: [N.B4,N.R,N.E5,N.B4, N.G4,N.R,N.A4,N.R, N.A4,N.R,N.C5,N.A4, N.B4,N.R,N.E4,N.R],
      leadWave: 'sawtooth'
    },
    piazza: {
      // Elegant, slightly suspenseful — D minor
      bpm: 110,
      bass: [N.D3,N.R,N.A3,N.R, N.F3,N.R,N.C3,N.R, N.D3,N.R,N.G3,N.R, N.A3,N.R,N.D3,N.R],
      lead: [N.D5,N.F5,N.A5,N.R, N.F5,N.E5,N.D5,N.R, N.C5,N.R,N.A4,N.R, N.E5,N.D5,N.C5,N.R],
      leadWave: 'triangle'
    },
    harbour: {
      // Heavy, industrial — A minor, chugging
      bpm: 135,
      bass: [N.A3,N.R,N.A3,N.A3, N.R,N.E3,N.R,N.E3, N.F3,N.R,N.F3,N.F3, N.R,N.G3,N.R,N.A3],
      lead: [N.A4,N.C5,N.E5,N.R, N.A4,N.R,N.E4,N.R, N.F4,N.A4,N.C5,N.R, N.G4,N.R,N.B4,N.R],
      leadWave: 'square'
    },
    vicoli: {
      // Dark, frenetic street vibe — C minor, fast
      bpm: 150,
      bass: [N.C3,N.R,N.C3,N.R, N.G3,N.R,N.G3,N.R, N.A3,N.R,N.A3,N.R, N.B3,N.R,N.G3,N.R],
      lead: [N.C5,N.D5,N.E5,N.G5, N.E5,N.R,N.C5,N.R, N.A4,N.B4,N.C5,N.D5, N.B4,N.R,N.G4,N.R],
      leadWave: 'sawtooth'
    },
    righi: {
      // Warm, rustic — G major, moderate
      bpm: 120,
      bass: [N.G3,N.R,N.D3,N.R, N.E3,N.R,N.B3,N.R, N.C3,N.R,N.G3,N.R, N.D3,N.R,N.G3,N.R],
      lead: [N.B4,N.D5,N.G5,N.R, N.D5,N.B4,N.G4,N.R, N.C5,N.E5,N.G5,N.R, N.D5,N.R,N.B4,N.R],
      leadWave: 'triangle'
    }
  };

  function startMusic(stageKey) {
    stopMusic();
    if (!musicOn) return;
    ensureCtx();

    currentStage = stageKey;
    const def = STAGE_MUSIC[stageKey] || STAGE_MUSIC.boccadasse;
    const stepMs = (60000 / def.bpm) / 4; // 16th notes
    let step = 0;
    const totalSteps = def.bass.length;

    // Create persistent oscillators for bass and lead
    function playStep() {
      if (!musicOn || !currentMusic) return;
      const t = ctx.currentTime;

      const bassFreq = def.bass[step % totalSteps];
      const leadFreq = def.lead[step % totalSteps];

      // Bass note
      if (bassFreq > 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = bassFreq;
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + stepMs / 1000 * 0.9);
        osc.connect(g).connect(musicGain);
        osc.start(t);
        osc.stop(t + stepMs / 1000);
      }

      // Lead note
      if (leadFreq > 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = def.leadWave || 'square';
        osc.frequency.value = leadFreq;
        g.gain.setValueAtTime(0.06, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + stepMs / 1000 * 0.85);
        osc.connect(g).connect(musicGain);
        osc.start(t);
        osc.stop(t + stepMs / 1000);
      }

      // Simple percussion — kick on 1,5,9,13 / snare on 3,7,11,15
      if (step % 4 === 0) {
        // Kick
        const kick = ctx.createOscillator();
        const kg = ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(150, t);
        kick.frequency.exponentialRampToValueAtTime(30, t + 0.08);
        kg.gain.setValueAtTime(0.15, t);
        kg.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        kick.connect(kg).connect(musicGain);
        kick.start(t);
        kick.stop(t + 0.11);
      }
      if (step % 4 === 2) {
        // Snare (noise burst)
        const len = Math.floor(ctx.sampleRate * 0.04);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.3));
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const sg = ctx.createGain();
        sg.gain.value = 0.08;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 2000;
        src.connect(hp).connect(sg).connect(musicGain);
        src.start(t);
      }

      step++;
    }

    const interval = setInterval(playStep, stepMs);
    currentMusic = { interval };
    playStep(); // play first note immediately
  }

  function stopMusic() {
    if (currentMusic) {
      clearInterval(currentMusic.interval);
      currentMusic = null;
    }
  }

  function toggleMusic() {
    musicOn = !musicOn;
    if (!musicOn) {
      stopMusic();
    } else if (currentStage) {
      startMusic(currentStage);
    }
    return musicOn;
  }

  function toggleSfx() {
    sfxOn = !sfxOn;
    if (sfxGain) sfxGain.gain.value = sfxOn ? 1.0 : 0;
    return sfxOn;
  }

  function isMusicOn() { return musicOn; }
  function isSfxOn() { return sfxOn; }

  return {
    init, ensureCtx,
    hitLight, hitMedium, hitHeavy,
    block, whiff, ko, roundBell,
    superActivate, menuSelect, menuConfirm,
    footstep, propPickup, propThrow, propBreak,
    ready, fanfare, cheer, slam, riser, firework,
    startMusic, stopMusic, toggleMusic, toggleSfx,
    isMusicOn, isSfxOn
  };
})();
