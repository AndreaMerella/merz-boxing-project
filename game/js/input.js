'use strict';

const InputManager = (() => {
  const KEY_STATE = { UP: 0, JUST_PRESSED: 1, HELD: 2, JUST_RELEASED: 3 };

  const keys = {};
  const prevKeys = {};
  const buffers = { p1: [], p2: [] };
  const BUFFER_WINDOW = 6;

  const P1_MAP = {
    'KeyW': 'up', 'KeyA': 'left', 'KeyS': 'down', 'KeyD': 'right',
    'ArrowUp': 'up', 'ArrowLeft': 'left', 'ArrowDown': 'down', 'ArrowRight': 'right',
    'KeyJ': 'light', 'KeyK': 'medium', 'KeyL': 'heavy',
    'KeyU': 'special1', 'KeyI': 'special2',
    // on-screen touch controls
    'TouchUp': 'up', 'TouchDown': 'down', 'TouchLeft': 'left', 'TouchRight': 'right',
    'TouchJ': 'light', 'TouchK': 'medium', 'TouchL': 'heavy', 'TouchU': 'special1', 'TouchI': 'special2'
  };

  const P2_MAP = {
    'Numpad8': 'up', 'Numpad4': 'left', 'Numpad5': 'down', 'Numpad6': 'right',
    'Numpad1': 'light', 'Numpad2': 'medium', 'Numpad3': 'heavy',
    'Numpad7': 'special1', 'Numpad9': 'special2'
  };

  let debugToggle = false;
  // A tap shorter than one frame still has to count: a release waits until a frame has seen the press.
  const seen = {}, releaseLater = new Set();
  function setVirtual(code, down) {
    if (down) { keys[code] = true; seen[code] = false; releaseLater.delete(code); }
    else if (keys[code] && seen[code] === false) releaseLater.add(code);
    else keys[code] = false;
  }

  function init() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      keys[e.code] = true;
      if (e.code === 'Backquote' || e.code === 'F2') debugToggle = !debugToggle;
      if (!/^(F5|F11|F12|Tab)$/.test(e.code) && !e.metaKey && !e.ctrlKey) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
      e.preventDefault();
    });
  }

  function getState(code) {
    const now = !!keys[code];
    const prev = !!prevKeys[code];
    if (now && !prev) return KEY_STATE.JUST_PRESSED;
    if (now && prev) return KEY_STATE.HELD;
    if (!now && prev) return KEY_STATE.JUST_RELEASED;
    return KEY_STATE.UP;
  }

  function getPlayerInput(playerNum) {
    const map = playerNum === 1 ? P1_MAP : P2_MAP;
    const input = {
      up: false, down: false, left: false, right: false,
      light: false, medium: false, heavy: false,
      special1: false, special2: false,
      lightPressed: false, mediumPressed: false, heavyPressed: false,
      special1Pressed: false, special2Pressed: false
    };

    for (const [code, action] of Object.entries(map)) {
      const state = getState(code);
      if (state === KEY_STATE.JUST_PRESSED || state === KEY_STATE.HELD) {
        input[action] = true;
      }
      if (state === KEY_STATE.JUST_PRESSED) {
        input[action + 'Pressed'] = true;
      }
    }

    return input;
  }

  function getBufferedInput(playerNum) {
    const input = getPlayerInput(playerNum);
    const buf = playerNum === 1 ? buffers.p1 : buffers.p2;

    const actions = ['light', 'medium', 'heavy', 'special1', 'special2'];
    for (const a of actions) {
      if (input[a + 'Pressed']) {
        buf.push({ action: a, age: 0 });
      }
    }

    return input;
  }

  function ageBuffers() {
    for (const key of ['p1', 'p2']) {
      buffers[key] = buffers[key].filter(b => {
        b.age++;
        return b.age <= BUFFER_WINDOW;
      });
    }
  }

  function consumeBuffer(playerNum, action) {
    const buf = playerNum === 1 ? buffers.p1 : buffers.p2;
    const idx = buf.findIndex(b => b.action === action);
    if (idx !== -1) {
      buf.splice(idx, 1);
      return true;
    }
    return false;
  }

  function hasBuffered(playerNum, action) {
    const buf = playerNum === 1 ? buffers.p1 : buffers.p2;
    return buf.some(b => b.action === action);
  }

  function endFrame() {
    for (const code in keys) {
      prevKeys[code] = keys[code];
      if (keys[code]) seen[code] = true;
    }
    releaseLater.forEach(c => { keys[c] = false; });
    releaseLater.clear();
    ageBuffers();
  }

  function isDebug() { return debugToggle; }

  // ---- Gamepad support ----
  let prevGamepadState = {};

  function pollGamepad() {
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = gamepads[0];
    if (!gp) return null;

    const deadzone = 0.3;
    const axes = gp.axes;
    const btns = gp.buttons;

    const input = {
      up: axes[1] < -deadzone || (btns[12] && btns[12].pressed),
      down: axes[1] > deadzone || (btns[13] && btns[13].pressed),
      left: axes[0] < -deadzone || (btns[14] && btns[14].pressed),
      right: axes[0] > deadzone || (btns[15] && btns[15].pressed),
      light: btns[0] && btns[0].pressed,
      medium: btns[1] && btns[1].pressed,
      heavy: btns[2] && btns[2].pressed,
      special1: btns[4] && btns[4].pressed,
      special2: btns[5] && btns[5].pressed
    };

    // Detect just-pressed for gamepad buttons
    const pressed = (name) => {
      const now = input[name];
      const prev = !!prevGamepadState[name];
      return now && !prev;
    };

    input.lightPressed = pressed('light');
    input.mediumPressed = pressed('medium');
    input.heavyPressed = pressed('heavy');
    input.special1Pressed = pressed('special1');
    input.special2Pressed = pressed('special2');

    prevGamepadState = { ...input };
    return input;
  }

  function mergeGamepad(kbInput) {
    const gpInput = pollGamepad();
    if (!gpInput) return kbInput;
    return {
      up: kbInput.up || gpInput.up,
      down: kbInput.down || gpInput.down,
      left: kbInput.left || gpInput.left,
      right: kbInput.right || gpInput.right,
      light: kbInput.light || gpInput.light,
      medium: kbInput.medium || gpInput.medium,
      heavy: kbInput.heavy || gpInput.heavy,
      special1: kbInput.special1 || gpInput.special1,
      special2: kbInput.special2 || gpInput.special2,
      lightPressed: kbInput.lightPressed || gpInput.lightPressed,
      mediumPressed: kbInput.mediumPressed || gpInput.mediumPressed,
      heavyPressed: kbInput.heavyPressed || gpInput.heavyPressed,
      special1Pressed: kbInput.special1Pressed || gpInput.special1Pressed,
      special2Pressed: kbInput.special2Pressed || gpInput.special2Pressed
    };
  }

  return {
    init, getPlayerInput, getBufferedInput, consumeBuffer, hasBuffered,
    endFrame, isDebug, mergeGamepad, setVirtual, KEY_STATE
  };
})();
