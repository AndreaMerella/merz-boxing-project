'use strict';

const ParticleSystem = (() => {
  const MAX_PARTICLES = 512;
  const px = new Float32Array(MAX_PARTICLES);
  const py = new Float32Array(MAX_PARTICLES);
  const vx = new Float32Array(MAX_PARTICLES);
  const vy = new Float32Array(MAX_PARTICLES);
  const life = new Float32Array(MAX_PARTICLES);
  const maxLife = new Float32Array(MAX_PARTICLES);
  const size = new Float32Array(MAX_PARTICLES);
  const r = new Uint8Array(MAX_PARTICLES);
  const g = new Uint8Array(MAX_PARTICLES);
  const b = new Uint8Array(MAX_PARTICLES);
  const type = new Uint8Array(MAX_PARTICLES); // 0=spark, 1=dust, 2=aura
  let count = 0;

  function spawn(x0, y0, vx0, vy0, lifetime, sz, cr, cg, cb, t) {
    if (count >= MAX_PARTICLES) return;
    const i = count++;
    px[i] = x0; py[i] = y0;
    vx[i] = vx0; vy[i] = vy0;
    life[i] = lifetime; maxLife[i] = lifetime;
    size[i] = sz;
    r[i] = cr; g[i] = cg; b[i] = cb;
    type[i] = t || 0;
  }

  function burstHit(cx, cy, count_n, color) {
    const cr = color ? color[0] : 255;
    const cg = color ? color[1] : 200;
    const cb = color ? color[2] : 50;
    for (let i = 0; i < count_n; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 6;
      spawn(
        cx + (Math.random() - 0.5) * 10,
        cy + (Math.random() - 0.5) * 10,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 1,
        10 + Math.random() * 15,
        2 + Math.random() * 4,
        cr, cg, cb, 0
      );
    }
  }

  function burstBlock(cx, cy) {
    burstHit(cx, cy, 8, [100, 180, 255]);
  }

  function dust(cx, cy) {
    for (let i = 0; i < 5; i++) {
      spawn(
        cx + (Math.random() - 0.5) * 20,
        cy,
        (Math.random() - 0.5) * 2,
        -Math.random() * 1.5,
        12 + Math.random() * 8,
        3 + Math.random() * 3,
        180, 170, 150, 1
      );
    }
  }

  function superAura(cx, cy, cr, cg, cb) {
    for (let i = 0; i < 12; i++) {
      spawn(
        cx + (Math.random() - 0.5) * 40,
        cy - Math.random() * 120,
        (Math.random() - 0.5) * 1.5,
        -2 - Math.random() * 3,
        15 + Math.random() * 10,
        4 + Math.random() * 6,
        cr, cg, cb, 2
      );
    }
  }

  function koExplosion(cx, cy) {
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 10;
      spawn(
        cx, cy,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        20 + Math.random() * 20,
        3 + Math.random() * 7,
        255, Math.floor(Math.random() * 100 + 150), 0, 0
      );
    }
  }

  function update() {
    let writeIdx = 0;
    for (let i = 0; i < count; i++) {
      life[i]--;
      if (life[i] <= 0) continue;

      px[i] += vx[i];
      py[i] += vy[i];
      vx[i] *= 0.92;
      vy[i] *= 0.92;
      if (type[i] === 0) vy[i] += 0.15;
      if (type[i] === 1) vy[i] -= 0.05;

      if (writeIdx !== i) {
        px[writeIdx] = px[i]; py[writeIdx] = py[i];
        vx[writeIdx] = vx[i]; vy[writeIdx] = vy[i];
        life[writeIdx] = life[i]; maxLife[writeIdx] = maxLife[i];
        size[writeIdx] = size[i];
        r[writeIdx] = r[i]; g[writeIdx] = g[i]; b[writeIdx] = b[i];
        type[writeIdx] = type[i];
      }
      writeIdx++;
    }
    count = writeIdx;
  }

  function render(ctx, camX) {
    for (let i = 0; i < count; i++) {
      const alpha = (life[i] / maxLife[i]);
      const sz = size[i] * alpha;
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = `rgb(${r[i]},${g[i]},${b[i]})`;

      if (type[i] === 2) {
        ctx.globalAlpha = alpha * 0.4;
        ctx.beginPath();
        ctx.arc(px[i] - camX, py[i], sz * 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(px[i] - camX - sz / 2, py[i] - sz / 2, sz, sz);
      }
    }
    ctx.globalAlpha = 1;
  }

  function clear() { count = 0; }

  return { spawn, burstHit, burstBlock, dust, superAura, koExplosion, update, render, clear };
})();
