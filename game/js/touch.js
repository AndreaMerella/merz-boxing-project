// Touch controls for phones and tablets: a round stick on the left, round buttons on the right.
// They press the same virtual keys the keyboard uses, so every move works the same way.
'use strict';

const TouchControls = (() => {
  let root, knob, base, superBtn, on = false;
  const held = {};
  const DIRS = ['TouchUp', 'TouchDown', 'TouchLeft', 'TouchRight'];

  function press(code, down) {
    if (!!held[code] === down) return;
    held[code] = down;
    InputManager.setVirtual(code, down);
  }

  function build() {
    root = document.createElement('div');
    root.id = 'touch';
    root.innerHTML = `
      <div class="t-stick" id="tStick"><div class="t-knob" id="tKnob"></div></div>
      <div class="t-pad">
        <button class="t-btn t-l" data-code="TouchJ" aria-label="Light">LIGHT</button>
        <button class="t-btn t-m" data-code="TouchK" aria-label="Medium">MED</button>
        <button class="t-btn t-h" data-code="TouchL" aria-label="Heavy">HEAVY</button>
        <button class="t-btn t-s1" data-code="TouchU" aria-label="Special 1">SP 1</button>
        <button class="t-btn t-s2" data-code="TouchI" aria-label="Special 2">SP 2</button>
        <button class="t-btn t-super" data-super="1" aria-label="Super">SUPER</button>
      </div>
      <button class="t-pause" id="tPause" aria-label="Pause">II</button>`;
    document.body.appendChild(root);
    base = root.querySelector('#tStick'); knob = root.querySelector('#tKnob'); superBtn = root.querySelector('.t-super');

    // stick: 8 directions; up needs a clear push so you don't jump by accident
    let sid = null;
    const move = e => {
      const r = base.getBoundingClientRect(), R = r.width / 2;
      let dx = (e.clientX - r.left - R) / R, dy = (e.clientY - r.top - R) / R;
      const L = Math.hypot(dx, dy); if (L > 1) { dx /= L; dy /= L; }
      knob.style.transform = `translate(${dx * R * 0.55}px, ${dy * R * 0.55}px)`;
      press('TouchLeft', dx < -0.35); press('TouchRight', dx > 0.35);
      press('TouchUp', dy < -0.55); press('TouchDown', dy > 0.5);
    };
    const end = () => { sid = null; knob.style.transform = ''; DIRS.forEach(d => press(d, false)); };
    base.addEventListener('pointerdown', e => { e.preventDefault(); sid = e.pointerId; base.setPointerCapture(sid); move(e); });
    base.addEventListener('pointermove', e => { if (e.pointerId === sid) move(e); });
    base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);

    root.querySelectorAll('.t-btn').forEach(b => {
      const codes = b.dataset.super ? ['TouchU', 'TouchI'] : [b.dataset.code];
      const down = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('down'); codes.forEach(c => press(c, true)); if (navigator.vibrate) navigator.vibrate(8); };
      const up = () => { b.classList.remove('down'); codes.forEach(c => press(c, false)); };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
      b.addEventListener('contextmenu', e => e.preventDefault());
    });
    root.querySelector('#tPause').addEventListener('click', () => Engine.togglePause());
  }

  function enable() {
    if (on) return; on = true;
    document.body.classList.add('touch-on');
    if (!root) build();
    requestAnimationFrame(tick);
  }
  function tick() {
    const s = Engine.getState(), fight = s === 'fighting' || s === 'round_intro';
    root.classList.toggle('show', fight && !Engine.isPaused());
    document.body.classList.toggle('t-fighting', fight && !Engine.isPaused());
    if (!fight) { Object.keys(held).forEach(c => press(c, false)); knob.style.transform = ''; }
    const p1 = Engine.getP1();
    superBtn.classList.toggle('ready', !!p1 && p1.meter >= 100);
    requestAnimationFrame(tick);
  }

  function init() {
    if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window && navigator.maxTouchPoints > 0) enable();
    addEventListener('touchstart', enable, { once: true, passive: true });
  }
  return { init, enable };
})();
