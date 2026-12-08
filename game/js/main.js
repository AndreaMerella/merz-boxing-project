'use strict';

const Game = (() => {
  let selectedMode = 'ai'; // 'ai' or '2p'
  let p1Char = null;
  let p2Char = null;
  let selectingPlayer = 1;

  function init() {
    Engine.init();
    Engine.start();
    setupMenuListeners();
    buildCharGrid();
  }

  function setupMenuListeners() {
    // Main menu
    document.getElementById('btnVsAI').addEventListener('click', () => {
      GameAudio.menuConfirm();
      selectedMode = 'ai';
      showScreen('difficultyScreen');
    });

    document.getElementById('btnSite').addEventListener('click', () => {
      window.location.href = '../site/index.html';
    });

    // Difficulty buttons
    document.querySelectorAll('[data-diff]').forEach(btn => {
      btn.addEventListener('click', () => {
        GameAudio.menuConfirm();
        AIController.setDifficulty(btn.dataset.diff);
        p1Char = null;
        p2Char = null;
        selectingPlayer = 1;
        document.getElementById('p2SideLabel').textContent = 'CPU';
        showScreen('charSelectScreen');
        updateCharSelectUI();
      });
    });

    // Back buttons
    document.getElementById('btnBackFromDiff').addEventListener('click', () => {
      GameAudio.menuSelect();
      showScreen('menuScreen');
    });

    document.getElementById('btnBackFromChar').addEventListener('click', () => {
      GameAudio.menuSelect();
      showScreen('difficultyScreen');
    });

    // Match end buttons
    document.getElementById('btnRematch').addEventListener('click', () => {
      GameAudio.menuConfirm();
      document.getElementById('matchEndScreen').classList.remove('active');
      AIController.reset();
      Engine.setupMatch(p1Char, p2Char, selectedMode === 'ai');
    });

    document.getElementById('btnCharSelect').addEventListener('click', () => {
      GameAudio.menuSelect();
      document.getElementById('matchEndScreen').classList.remove('active');
      p1Char = null;
      p2Char = null;
      selectingPlayer = 1;
      Engine.setState(Engine.GameState.CHAR_SELECT);
      showScreen('charSelectScreen');
      updateCharSelectUI();
    });

    document.getElementById('btnMainMenu').addEventListener('click', () => {
      GameAudio.menuSelect();
      document.getElementById('matchEndScreen').classList.remove('active');
      Engine.setState(Engine.GameState.MENU);
      showScreen('menuScreen');
    });

    // Audio toggle buttons
    document.getElementById('btnToggleMusic').addEventListener('click', () => {
      const on = GameAudio.toggleMusic();
      document.getElementById('btnToggleMusic').className = 'audio-btn ' + (on ? 'on' : 'off');
      document.getElementById('btnToggleMusic').innerHTML = '&#9835; MUSIC ' + (on ? 'ON' : 'OFF');
    });
    document.getElementById('btnToggleSfx').addEventListener('click', () => {
      const on = GameAudio.toggleSfx();
      document.getElementById('btnToggleSfx').className = 'audio-btn ' + (on ? 'on' : 'off');
      document.getElementById('btnToggleSfx').innerHTML = '&#9834; SFX ' + (on ? 'ON' : 'OFF');
    });

    // Pause screen buttons
    document.getElementById('btnResume').addEventListener('click', () => {
      GameAudio.menuSelect();
      Engine.resumeGame();
    });

    document.getElementById('btnQuitMenu').addEventListener('click', () => {
      GameAudio.menuSelect();
      Engine.quitToMenu();
      showScreen('menuScreen');
    });
  }

  function buildCharGrid() {
    const grid = document.getElementById('charGrid');
    grid.innerHTML = '';

    Characters.roster.forEach(char => {
      const cell = document.createElement('div');
      cell.className = 'char-cell';
      cell.dataset.name = char.name;

      // Character icon using canvas - bigger for visibility
      const iconCanvas = document.createElement('canvas');
      iconCanvas.width = 140;
      iconCanvas.height = 160;
      iconCanvas.className = 'char-cell-icon';
      drawMiniChar(iconCanvas, char);

      const nameEl = document.createElement('div');
      nameEl.className = 'char-cell-name';
      nameEl.textContent = char.name;

      const typeEl = document.createElement('div');
      typeEl.className = 'char-cell-type';
      typeEl.textContent = char.archetype;

      cell.appendChild(iconCanvas);
      cell.appendChild(nameEl);
      cell.appendChild(typeEl);

      cell.addEventListener('click', () => selectCharacter(char));
      cell.addEventListener('mouseenter', () => {
        GameAudio.menuSelect();
        document.getElementById('charInfoBar').textContent =
          `${char.name} — ${char.archetype} — ${char.description}`;
      });

      grid.appendChild(cell);
    });
  }

  function drawMiniChar(canvas, char) {
    if (!SpriteSystem.isLoaded()) {
      // Retry after sprites load
      SpriteSystem.load(() => drawMiniChar(canvas, char));
      return;
    }
    const ctx = canvas.getContext('2d');
    const c = char.colors;
    const frame = SpriteSystem.getFrameRect(c.type, SpriteSystem.FRAME.IDLE);
    const src = SpriteSystem.getSource(c.type);
    if (!src) return;

    // Scale to fit canvas with padding
    const scale = Math.min(canvas.width / frame.sw, canvas.height / frame.sh) * 0.95;
    const dw = frame.sw * scale;
    const dh = frame.sh * scale;
    const dx = (canvas.width - dw) / 2;
    const dy = (canvas.height - dh) / 2;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(src, frame.sx, frame.sy, frame.sw, frame.sh, dx, dy, dw, dh);
  }

  function selectCharacter(char) {
    GameAudio.menuConfirm();

    if (selectingPlayer === 1) {
      p1Char = char;
      updateCharSelectUI();
      if (selectedMode === 'ai') {
        // AI picks a random different character
        const others = Characters.roster.filter(c => c.name !== char.name);
        p2Char = others[Math.floor(Math.random() * others.length)];
        updateCharSelectUI();
        startMatch();
        return;
      }
      selectingPlayer = 2;
      updateCharSelectUI();
    } else {
      p2Char = char;
      updateCharSelectUI();
      startMatch();
    }
  }

  function startMatch() {
    // Pick the stage BEFORE showing VS screen so we display the correct name
    const stageKey = Stage.pickStageForMatch(p1Char.colors.type, p2Char.colors.type);

    // Show VS screen
    showScreen('vsScreen');

    // Draw P1 on VS canvas (facing right)
    const vsP1 = document.getElementById('vsP1Canvas');
    drawPreviewChar(vsP1, p1Char, false);
    document.getElementById('vsP1Name').textContent = p1Char.name;

    // Draw P2 on VS canvas (flipped — facing left)
    const vsP2 = document.getElementById('vsP2Canvas');
    drawPreviewChar(vsP2, p2Char, true);
    document.getElementById('vsP2Name').textContent = p2Char.name;

    // Show actual stage name
    document.getElementById('vsStageName').textContent = Stage.getStageName(stageKey);

    // After 3 seconds, transition to the actual fight
    setTimeout(() => {
      showScreen(null);
      AIController.reset();
      Engine.setState(Engine.GameState.FIGHTING);
      Engine.setupMatch(p1Char, p2Char, selectedMode === 'ai');
    }, 3000);
  }

  function updateCharSelectUI() {
    // Update previews
    updatePreview('p1Preview', p1Char);
    updatePreview('p2Preview', p2Char);

    document.getElementById('p1CharName').textContent = p1Char ? p1Char.name : '—';
    document.getElementById('p2CharName').textContent = p2Char ? p2Char.name : '—';

    // Highlight selecting player
    document.getElementById('p1Select').style.borderColor = selectingPlayer === 1 ? '#dc2626' : 'transparent';
    document.getElementById('p2Select').style.borderColor = selectingPlayer === 2 ? '#2563eb' : 'transparent';

    // Update cell selection states
    document.querySelectorAll('.char-cell').forEach(cell => {
      cell.classList.remove('selected-p1', 'selected-p2');
      if (p1Char && cell.dataset.name === p1Char.name) cell.classList.add('selected-p1');
      if (p2Char && cell.dataset.name === p2Char.name) cell.classList.add('selected-p2');
    });

    document.getElementById('charInfoBar').textContent =
      selectingPlayer === 1 ? 'Player 1 — Select your fighter' : 'Player 2 — Select your fighter';
  }

  function updatePreview(id, charData) {
    const container = document.getElementById(id);
    container.innerHTML = '';
    if (!charData) return;

    const c = document.createElement('canvas');
    c.width = 400;
    c.height = 550;
    drawPreviewChar(c, charData);
    container.appendChild(c);
  }

  function drawPreviewChar(canvas, char, flip) {
    if (!SpriteSystem.isLoaded()) {
      SpriteSystem.load(() => drawPreviewChar(canvas, char, flip));
      return;
    }
    const ctx = canvas.getContext('2d');
    const c = char.colors;
    const frame = SpriteSystem.getFrameRect(c.type, SpriteSystem.FRAME.IDLE);
    const src = SpriteSystem.getSource(c.type);
    if (!src) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Scale sprite LARGE to fill the canvas, anchored at bottom center
    const scaleX = canvas.width / frame.sw;
    const scaleY = canvas.height / frame.sh;
    const scale = Math.min(scaleX, scaleY) * 0.98;
    const dw = frame.sw * scale;
    const dh = frame.sh * scale;
    const dx = (canvas.width - dw) / 2;
    const dy = canvas.height - dh;

    ctx.save();
    if (flip) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(src, frame.sx, frame.sy, frame.sw, frame.sh, dx, dy, dw, dh);
    ctx.restore();
  }

  function showScreen(id) {
    document.querySelectorAll('.overlay-screen').forEach(s => {
      if (!s.classList.contains('announce')) {
        s.classList.remove('active');
      }
    });
    if (id) {
      document.getElementById(id).classList.add('active');
    }
  }

  // Start on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { init };
})();
