// The show around the fights: opening titles, the winner's scene, the belt ceremony and the fight poster.
// One full-window canvas behind the menus. It thinks in a 720 px high view, like the game.
'use strict';

const Show = (() => {
  const GOLD = '#facc15', RED = '#dc2626', INK = '#07090c', GREEN = '#0f7a3a';
  const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLOR = { boxer: '#dc2626', baker: '#d9a441', maranza: '#64748b', lawyer: '#2f5fb3', ultras: '#b3223a', harbour: '#c26a22', boss: GREEN };
  // The MERZ mark, 304 x 100: M bars, three chevrons, E, R, Z
  const MARK = [['M0 0H16V100H0zM78 0H94V100H78z', 0], ['M14 4L47 47L80 4V16L47 59L14 16z', 0], ['M14 23L47 66L80 23V35L47 78L14 35z', 0], ['M14 42L47 85L80 42V54L47 97L14 54z', 0],
    ['M0 0H57V21H24V39H51V60H24V79H57V100H0z', 102], ['M0 0H44L57 6L64 18V39L58 51L47 58L66 100H41L27 63H24V100H0zM24 20V44H37L41 39V25L37 20z', 167], ['M0 0H63V21L29 79H63V100H0V79L34 21H0z', 241]]
    .map(([d, x]) => ({ p: new Path2D(d), x }));

  let cv, g, W = 1280, H = 720, k = 1;
  let scene = null, t0 = 0, last = 0, raf = 0, bits = [], sparks = [], cues = [];
  const tints = {}, stages = {};

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const prog = (t, a, d) => clamp((t - a) / d);
  const out = x => 1 - Math.pow(1 - x, 3);
  const slam = x => x >= 1 ? 1 : 1 + (1 - out(x)) * 1.6;           // big to normal
  const sfx = (name, ...a) => { if (GameAudio.ready()) GameAudio[name](...a); };   // nothing queues up while the browser still blocks sound

  function init() {
    cv = document.createElement('canvas'); cv.id = 'showCanvas'; cv.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(cv, document.body.firstChild); g = cv.getContext('2d');
  }
  // Measured from the canvas on the page, every frame: phones report a stale window size after turning
  // or when the browser bar moves, and the picture would stretch.
  function size() {
    const d = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d);
    if (!w || !h || (cv.width === w && cv.height === h)) return;
    cv.width = w; cv.height = h;
    k = h / 720; H = 720; W = w / k;
  }
  function play(fn, cueList) {
    scene = fn; t0 = last = performance.now(); bits = []; sparks = []; cues = (cueList || []).map(c => ({ at: c[0], run: c[1] }));
    document.body.classList.add('show-on');
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function stop() { scene = null; cancelAnimationFrame(raf); document.body.classList.remove('show-on'); }
  function loop(now) {
    if (!scene) return;
    const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
    while (cues.length && cues[0].at <= t) cues.shift().run();
    size(); g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    scene(t, dt);
    if (scene) raf = requestAnimationFrame(loop);
  }

  // ---------- drawing ----------
  const sheetOf = c => c.colors.sprite || c.colors.type;
  function stageImg(key) {
    if (!stages[key]) { stages[key] = new Image(); stages[key].src = `assets/stages/${key}.jpg`; }
    return stages[key];
  }
  function cover(c, img, x, y, w, h, zoom = 1, px = 0.5) {
    if (!img || !img.naturalWidth) return;
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom, iw = w / s, ih = h / s;
    c.drawImage(img, (img.naturalWidth - iw) * px, (img.naturalHeight - ih) * 0.75, iw, ih, x, y, w, h);
  }
  function tinted(sheet, color) {
    const id = sheet + color; if (tints[id]) return tints[id];
    const src = SpriteSystem.getSource(sheet); if (!src) return null;
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    return tints[id] = c;
  }
  // feet at x, floor; h = height of the standing pose
  function fighter(c, char, frame, x, floor, h, { flip = false, tint = null, rot = 0, sy = 1, alpha = 1 } = {}) {
    if (!SpriteSystem.isLoaded()) return;
    const src = tint ? tinted(sheetOf(char), tint) : SpriteSystem.getSource(sheetOf(char)); if (!src) return;
    const f = SpriteSystem.raw(char.colors.type, frame), s = h / SpriteSystem.getFrameH(char.colors.type);
    c.save(); c.translate(x, floor); c.scale(flip ? -s : s, s * sy); c.rotate(rot); c.globalAlpha *= alpha;
    c.drawImage(src, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]); c.restore();
  }
  const winPose = char => SpriteSystem.MOVES[char.colors.type].win;
  function type(c, s, x, y, px, { color = '#fff', align = 'left', max = 0, spacing = 0, weight = 700 } = {}) {
    c.font = `${weight} ${px}px Oswald, "Arial Narrow", sans-serif`; if ('letterSpacing' in c) c.letterSpacing = spacing + 'px';
    if (max) { const w = c.measureText(s).width; if (w > max) { px *= max / w; c.font = `${weight} ${px}px Oswald, "Arial Narrow", sans-serif`; } }
    c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = color; c.fillText(s, x, y);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    return px;
  }
  function mark(c, x, y, w, color, t = 9) {   // t: seconds since the mark starts to build
    const s = w / 304;
    MARK.forEach((m, i) => {
      const a = prog(t, i ? 0.12 + i * 0.09 : 0, 0.28); if (!a) return;
      c.save(); c.translate(x + m.x * s, y); c.scale(s, s); c.globalAlpha *= clamp(a * 2);
      if (i === 0) { c.translate(0, 100 * (1 - out(a))); c.scale(1, Math.max(0.01, out(a))); }
      else if (i < 4) c.translate(0, -90 * (1 - out(a)));
      else c.translate(60 * (1 - out(a)), 0);
      c.fillStyle = color; c.fill(m.p, 'evenodd'); c.restore();
    });
  }
  function beam(x, y, ang, len, w0, w1, color, a) {
    g.save(); g.translate(x, y); g.rotate(ang); g.globalCompositeOperation = 'screen';
    const gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.moveTo(-w0, 0); g.lineTo(w0, 0); g.lineTo(w1, len); g.lineTo(-w1, len); g.fill(); g.restore();
  }
  function rays(c, x, y, R, n, turn, color, a) {
    c.save(); c.translate(x, y); c.rotate(turn); c.globalAlpha *= a; c.fillStyle = color;
    for (let i = 0; i < n; i++) { c.rotate(Math.PI * 2 / n); c.beginPath(); c.moveTo(0, 0); c.lineTo(R, -R * Math.PI / n / 2); c.lineTo(R, R * Math.PI / n / 2); c.fill(); }
    c.restore();
  }
  function flash(t, at, d = 0.3, color = '#fff') { const a = t < at ? 0 : 1 - prog(t, at, d); if (a > 0) { g.save(); g.globalAlpha = a; g.fillStyle = color; g.fillRect(0, 0, W, H); g.restore(); } }
  function shake(t, at, amp = 14) { const a = t < at ? 0 : 1 - prog(t, at, 0.35); if (a > 0 && !CALM) g.translate((Math.random() - 0.5) * amp * a, (Math.random() - 0.5) * amp * a); }

  // Championship belt, centred on 0,0 and about 440 wide
  function belt(c, s = 1) {
    c.save(); c.scale(s, s);
    const gold = (y0, y1) => { const q = c.createLinearGradient(0, y0, 0, y1); [[0, '#fff3b0'], [.28, '#facc15'], [.55, '#a8700c'], [.72, '#f6d04a'], [1, '#7a4a06']].forEach(x => q.addColorStop(...x)); return q; };
    c.fillStyle = '#17120f'; c.strokeStyle = '#4a3a2c'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-225, -26); c.quadraticCurveTo(0, 14, 225, -26); c.lineTo(222, 32); c.quadraticCurveTo(0, 82, -222, 32); c.closePath(); c.fill(); c.stroke();
    [-1, 1].forEach(d => {
      c.save(); c.translate(d * 142, 18); c.rotate(-d * 0.16); c.fillStyle = gold(-36, 36); c.strokeStyle = '#5b3905'; c.lineWidth = 2.5;
      c.beginPath(); c.roundRect(-30, -34, 60, 68, 10); c.fill(); c.stroke(); c.fillStyle = d < 0 ? RED : '#1b3f8f'; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(-4, -5, 4, 0, 7); c.fill(); c.restore();
      c.fillStyle = gold(-10, 50); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(d * (192 + i * 12), 6 - i * 3 , 3.4, 0, 7); c.fill(); }
    });
    c.translate(0, 24); c.fillStyle = gold(-86, 86); c.strokeStyle = '#5b3905'; c.lineWidth = 3;
    c.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, r = i % 2 ? 80 : 90; c.lineTo(Math.cos(a) * r * 1.16, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#7f1212'; c.beginPath(); c.ellipse(0, 0, 80, 66, 0, 0, 7); c.fill(); c.stroke();
    c.strokeStyle = '#fde68a'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 73, 59, 0, 0, 7); c.stroke();
    mark(c, -50, -24, 100, '#fde047'); type(c, 'CHAMPION', 0, 36, 17, { align: 'center', color: '#fff', spacing: 2 });
    c.restore();
  }

  function confetti(n, gold) {
    const col = gold ? ['#facc15', '#fde68a', '#ffffff', '#ca8a04'] : ['#facc15', '#dc2626', '#ffffff', '#2563eb'];
    for (let i = 0; i < n; i++) bits.push({ x: Math.random() * W, y: -20 - Math.random() * 500, vx: (Math.random() - .5) * 40, vy: 90 + Math.random() * 130, r: Math.random() * 7, vr: (Math.random() - .5) * 9, w: 6 + Math.random() * 7, c: col[i % 4], z: Math.random() });
  }
  function drawConfetti(dt, front) {
    bits.forEach(b => {
      if ((b.z > 0.6) !== front) return;
      if (!CALM) { b.y += b.vy * dt; b.x += (b.vx + Math.sin(b.y * 0.02 + b.z * 9) * 40) * dt; b.r += b.vr * dt; } else if (b.y < 0) b.y = b.z * H;
      if (b.y > H + 20) { b.y = -20; b.x = Math.random() * W; }
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.scale(1, Math.cos(b.r * 1.7)); g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.w / 4, b.w, b.w / 2); g.restore();
    });
  }
  function firework() {
    const x = W * (0.12 + Math.random() * 0.76), y = H * (0.1 + Math.random() * 0.3), c = [GOLD, '#fff', RED, '#4ade80'][Math.random() * 4 | 0];
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, v = 150 + Math.random() * 130; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c }); }
    sfx('firework');
  }
  function drawSparks(dt) {
    g.save(); g.globalCompositeOperation = 'screen'; g.lineWidth = 2.5;
    sparks = sparks.filter(s => (s.l -= dt * 0.8) > 0);
    sparks.forEach(s => { s.vy += 90 * dt; s.vx *= 0.985; s.vy *= 0.985; const x = s.x, y = s.y; s.x += s.vx * dt; s.y += s.vy * dt; g.globalAlpha = s.l; g.strokeStyle = s.c; g.beginPath(); g.moveTo(x - s.vx * 0.05, y - s.vy * 0.05); g.lineTo(s.x, s.y); g.stroke(); });
    g.restore();
  }
  function cameras(t) {   // press photographers in the dark
    if (CALM) return;
    for (let i = 0; i < 9; i++) {
      const s = Math.sin(t * (2.1 + i * 0.37) + i * 2.4); if (s < 0.975) continue;
      const x = W * ((i * 0.137 + Math.floor(t * 0.6 + i) * 0.31) % 1), y = H * (0.36 + (i % 4) * 0.05);
      const q = g.createRadialGradient(x, y, 0, x, y, 60); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.15, 'rgba(220,235,255,.5)'); q.addColorStop(1, 'rgba(200,220,255,0)');
      g.fillStyle = q; g.fillRect(x - 60, y - 60, 120, 120);
    }
  }
  function backdrop(key, dark, zoom = 1.05, px = 0.5) {
    g.fillStyle = INK; g.fillRect(0, 0, W, H); cover(g, stageImg(key), 0, 0, W, H, zoom, px);
    g.fillStyle = `rgba(5,6,9,${dark})`; g.fillRect(0, 0, W, H);
  }
  const homeOf = c => c.isBoss ? 'boccadasse' : Stage.homeStage(c.colors.type);

  // ---------- opening titles ----------
  const CARD = 0.62, T_BOSS = 0.35 + 5 * CARD, T_LOGO = T_BOSS + 2.1;
  function title(skipIntro) {
    const merz = Characters.roster[0], rest = Characters.roster.slice(1), boss = Characters.KATY_TAILOR;
    ['boccadasse', ...rest.map(homeOf)].forEach(stageImg);
    const off = skipIntro || CALM ? T_LOGO : 0;
    const poses = [2, 2, 2, 2, 2];
    const draw = (tt, dt) => {
      const t = tt + off;
      if (t < 0.35) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); return; }
      if (t < T_BOSS) {   // five opponents, one cut each
        const i = Math.min(4, Math.floor((t - 0.35) / CARD)), u = (t - 0.35 - i * CARD) / CARD, c = rest[i], left = i % 2 === 0;
        g.save(); shake(u * CARD, 0, 12); backdrop(homeOf(c), 0.35, 1.25 - u * 0.12);
        const x = left ? W * 0.62 : W * 0.38, d = left ? 1 : -1;
        g.fillStyle = COLOR[c.colors.type]; g.globalAlpha = .92; g.beginPath(); const e = W * (0.16 + 0.05 * u);
        g.moveTo(x - e - 90, H); g.lineTo(x - e + 90, 0); g.lineTo(x + e + 90, 0); g.lineTo(x + e - 90, H); g.fill(); g.globalAlpha = 1;
        const slide = (1 - out(clamp(u * 3.4))) * 420 * d + u * -26 * d;
        fighter(g, c, poses[i], x + slide + 10 * d, H * 1.04, 640, { flip: left, tint: '#000', alpha: .35 });
        fighter(g, c, poses[i], x + slide, H * 1.02, 640, { flip: left });
        type(g, c.name, left ? 56 : W - 56, H - 58, 118, { align: left ? 'left' : 'right', max: W * 0.52 });
        g.restore(); flash(u * CARD, 0, 0.16); return;
      }
      if (t < T_LOGO) {   // the boss, only an outline
        const u = t - T_BOSS;
        g.fillStyle = '#030504'; g.fillRect(0, 0, W, H);
        beam(W / 2, -60, 0, 900, 60, 330, '#d9ffe6', clamp(u * 2) * .55);
        fighter(g, boss, 0, W / 2 - 14, H * 0.96, 560 + u * 22, { flip: true, tint: '#1c7a45', alpha: clamp(u * 2) });
        fighter(g, boss, 0, W / 2 - 8, H * 0.965, 556 + u * 22, { flip: true, tint: '#040605' });
        const a = prog(u, 0.45, 0.22), b = prog(u, 1.0, 0.22);
        if (a) { g.save(); g.globalAlpha = clamp(a * 2); type(g, 'SIX FIGHTS.', W * 0.05, H * 0.52, 92 * slam(a), { max: W * 0.33 * slam(a) }); g.restore(); }
        if (b) { g.save(); g.globalAlpha = clamp(b * 2); type(g, 'ONE BELT.', W * 0.95, H * 0.52, 92 * slam(b), { align: 'right', color: GOLD, max: W * 0.33 * slam(b) }); g.restore(); }
        g.save(); g.globalAlpha = 1; flash(u, 0, 0.25, '#000'); g.restore(); return;
      }
      const u = t - T_LOGO;   // the title, held until someone presses
      g.save(); shake(u, 0, 16); backdrop('boccadasse', 0.42, 1.12, 0.5 + Math.sin(u * 0.12) * 0.12);
      const s = g.createLinearGradient(0, 0, W * 0.75, 0); s.addColorStop(0, 'rgba(5,6,9,.92)'); s.addColorStop(1, 'rgba(5,6,9,0)'); g.fillStyle = s; g.fillRect(0, 0, W, H);
      const br = 1 + Math.sin(u * 4) * 0.008, menu = document.body.classList.contains('show-menu');
      fighter(g, boss, 0, W * 0.93, H * 1.02, 690, { flip: true, tint: '#04110a', alpha: menu ? 0.25 : 0.72 });
      const inn = (1 - out(prog(u, 0, 0.4))) * -300;
      fighter(g, merz, 0, W * 0.7 + inn, H * 1.0, 620, { sy: br, tint: '#000', alpha: .4 });
      fighter(g, merz, 0, W * 0.69 + inn, H * 0.985, 620, { sy: br });
      mark(g, W * 0.055, H * 0.2, Math.min(W * 0.42, 540), GOLD, CALM ? 9 : u);
      g.restore(); flash(u, 0, 0.4);
    };
    const cue = off ? [[0, () => sfx('slam')]] : [...[0, 1, 2, 3, 4].map(i => [0.35 + i * CARD, () => sfx('slam')]), [T_BOSS + .45, () => sfx('roundBell')], [T_LOGO, () => { sfx('slam'); sfx('fanfare'); }]];
    play(draw, cue);
    return { over: () => (performance.now() - t0) / 1000 + off >= T_LOGO, skip: () => title(true) };
  }

  // ---------- a fight won ----------
  function victory(r) {
    const key = r.stage;
    play((t, dt) => {
      g.save(); shake(t, 0.35); backdrop(key, 0.66, 1.18 - Math.min(0.08, t * 0.01));
      const x = W * 0.7, floor = H * 0.95;
      [[-0.32, .2], [0.28, -.25], [0.02, 0]].forEach(([dx, a], i) => beam(x + dx * W, -40, a + (CALM ? 0 : Math.sin(t * 0.7 + i) * 0.08), 900, 14, 130, i === 2 ? '#fff4c9' : '#ffd95a', clamp(t * 2 - i * 0.2) * 0.42));
      cameras(t);
      const a = prog(t, 0.35, 0.25);
      if (a) { g.save(); g.globalAlpha = clamp(a * 2) * 0.95; g.translate(x, H * 0.36); g.scale(slam(a), slam(a)); type(g, 'WINNER', 0, 0, 250, { align: 'center', color: r.char.isBoss ? GREEN : RED, max: W * 0.52 }); g.restore(); }
      drawConfetti(dt, false);
      g.save(); g.globalAlpha = .5; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, floor - 4, 200, 18, 0, 0, 7); g.fill(); g.restore();
      const hop = CALM ? 0 : Math.abs(Math.sin(t * 3.4)) * 22, land = CALM ? 1 : 1 - Math.max(0, 0.12 - Math.abs(Math.sin(t * 3.4))) * 0.35;
      fighter(g, r.char, winPose(r.char), x + (1 - out(prog(t, 0.1, 0.35))) * 400, floor - hop, 520, { sy: land });
      drawConfetti(dt, true); g.restore(); flash(t, 0.35, 0.3);
    }, [[0.35, () => { sfx('slam'); sfx('cheer', 3); confetti(110, false); }], [0.7, () => sfx('fanfare')]]);
  }

  // ---------- the belt ----------
  function champion(r) {
    const boom = [4.4, 5, 5.5, 6.3, 7, 8.2, 9.6, 11, 12.5, 14, 16, 18, 20.5, 23];
    play((t, dt) => {
      g.save(); shake(t, 2.6, 22);
      backdrop('boccadasse', 0.8 - 0.22 * prog(t, 2.6, 0.5), 1.15);
      const x = W * 0.7, floor = H * 0.97, lit = prog(t, 2.6, 0.4), drop = out(prog(t, 0.7, 1.9));
      if (lit) rays(g, x, H * 0.3, 1100, 18, CALM ? 0 : t * 0.12, GOLD, 0.17 * lit);
      beam(x, -60, 0, 940, 40, 260, '#fff2bd', 0.35 + 0.35 * lit);
      // everyone she beat stands at the back and watches
      r.beaten.forEach((c, i) => { const p = out(prog(t, 3 + i * 0.12, 0.5)); if (p) fighter(g, c, 0, W * (0.44 + i * 0.105), H * 0.86 + (1 - p) * 60, 250, { flip: i > 2, tint: '#0a0c10', alpha: .8 * p }); });
      cameras(t); drawConfetti(dt, false); drawSparks(dt);
      const hop = CALM || t < 2.6 ? 0 : Math.abs(Math.sin((t - 2.6) * 3)) * 18;
      g.save(); g.globalAlpha = .55; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, floor - 4, 190, 16, 0, 0, 7); g.fill(); g.restore();
      if (t < 2.6) fighter(g, r.char, 0, x, floor, 455, { tint: '#050607' }); else fighter(g, r.char, winPose(r.char), x, floor - hop, 455);
      g.save(); g.translate(x, -160 + drop * (H * 0.19 + 160) - hop * 0.6); g.rotate(CALM ? 0 : Math.sin(t * 1.6) * 0.035 * drop); belt(g, 0.98); g.restore();
      drawConfetti(dt, true); g.restore(); flash(t, 2.6, 0.7, '#fff6d0');
    }, [[0.7, () => sfx('riser')], [2.6, () => { sfx('slam'); sfx('fanfare', true); sfx('cheer', 6); confetti(200, true); }], ...boom.map(b => [b, () => { if (!CALM) firework(); }])]);
  }

  // ---------- the poster: 1080 x 1350, ready to post ----------
  function poster(r, name) {
    const w = 1080, h = 1350, c = document.createElement('canvas'); c.width = w; c.height = h;
    const p = c.getContext('2d'), champ = r.champion, fr = winPose(r.char), main = COLOR[sheetOf(r.char)];
    p.fillStyle = INK; p.fillRect(0, 0, w, h); cover(p, stageImg(r.stage), 0, 0, w, h, 1.1);
    p.fillStyle = 'rgba(5,6,9,.5)'; p.fillRect(0, 0, w, h);
    if (champ) { p.globalCompositeOperation = 'screen'; rays(p, w / 2, 470, 1300, 22, 0.1, GOLD, 0.3); p.globalCompositeOperation = 'source-over'; }
    else { p.fillStyle = main; p.globalAlpha = .88; p.beginPath(); p.moveTo(250, h); p.lineTo(560, 0); p.lineTo(1010, 0); p.lineTo(700, h); p.fill(); p.globalAlpha = 1; }
    let q = p.createLinearGradient(0, champ ? 640 : 800, 0, h); q.addColorStop(0, 'rgba(5,6,9,0)'); q.addColorStop(champ ? .55 : .45, 'rgba(5,6,9,.9)'); q.addColorStop(1, INK);
    // the winner's name sits behind the winner
    type(p, r.char.name, w / 2, 330, 400, { align: 'center', color: champ ? GOLD : '#fff', max: w - 110 });
    if (champ) r.beaten.forEach((b, i) => fighter(p, b, 0, 130 + i * 164, 900, 300, { tint: '#07090c', alpha: .75, flip: i > 2 }));
    fighter(p, r.char, fr, w / 2 + 16, champ ? 1062 : 1002, 740, { tint: '#000', alpha: .4 });
    fighter(p, r.char, fr, w / 2, champ ? 1050 : 990, 740);
    if (!champ) fighter(p, r.foe, 9, 790, 985, 430);
    p.fillStyle = q; p.fillRect(0, 640, w, h - 640);
    if (champ) { p.save(); p.translate(w / 2, 905); belt(p, 1.5); p.restore(); }
    type(p, champ ? 'UNDISPUTED CHAMPION' : `BEATS ${r.foe.name}`, w / 2, champ ? 1160 : 1120, champ ? 112 : 124, { align: 'center', max: w - 110 });
    type(p, champ ? `${r.beaten.length} fights, ${r.beaten.length} wins. Katy Tailor beaten in the final.` : r.line, w / 2, 1206 + (champ ? 10 : 0), 38, { align: 'center', color: GOLD, weight: 600, max: w - 130 });
    p.fillStyle = 'rgba(255,255,255,.25)'; p.fillRect(56, 1246, w - 112, 2);
    mark(p, 56, 1272, 128, GOLD);
    type(p, name ? `Won by ${name}` : r.diff, w - 56, 1307, 34, { align: 'right', weight: 600, max: 700 });
    return c;
  }

  const active = () => !!scene;
  return { init, title, victory, champion, poster, stop, active };
})();
