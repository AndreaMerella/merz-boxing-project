'use strict';

const Game = (() => {
  let selectedMode = 'ai';
  let p1Char = null;
  let p2Char = null;
  let selectingPlayer = 1;
  let p1Locked = false;
  let p2Locked = false;

  // Arcade ladder state
  let arcadeOpponents = [];
  let arcadeIndex = 0;
  let arcadeWins = 0;

  // Timers for staged selection flow
  let aiPickTimeout = null;
  let matchStartTimeout = null;
  let countdownInterval = null;
  let countdownValue = 99;

  function init() {
    Engine.init();
    Engine.start();
    TouchControls.init();
    setupMenuListeners();
    buildCharGrid();

    // Skip landing — go straight to difficulty select
    selectedMode = 'ai';
    showScreen('difficultyScreen');
  }

  function buildArcadeLadder() {
    // Shuffle roster opponents (excluding player's character), then add boss
    const opponents = Characters.roster.filter(c => c.name !== p1Char.name);
    // Fisher-Yates shuffle
    for (let i = opponents.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opponents[i], opponents[j]] = [opponents[j], opponents[i]];
    }
    // Add final boss
    opponents.push(Characters.KATY_TAILOR);
    arcadeOpponents = opponents;
    arcadeIndex = 0;
    arcadeWins = 0;
  }

  function setupMenuListeners() {
    // Back to site buttons
    document.getElementById('btnBackToSite').addEventListener('click', () => {
      window.location.href = '../site/index.html';
    });

    // Difficulty buttons
    document.querySelectorAll('[data-diff]').forEach(btn => {
      btn.addEventListener('click', () => {
        GameAudio.menuConfirm();
        AIController.setDifficulty(btn.dataset.diff);
        enterCharSelect();
      });
    });

    // Back buttons
    document.getElementById('btnBackFromDiff').addEventListener('click', () => {
      GameAudio.menuSelect();
      window.location.href = '../site/index.html';
    });

    document.getElementById('btnBackFromChar').addEventListener('click', () => {
      GameAudio.menuSelect();
      cleanupCharSelect();
      showScreen('difficultyScreen');
    });

    // Match end buttons
    document.getElementById('btnRematch').addEventListener('click', () => {
      GameAudio.menuConfirm();
      document.getElementById('matchEndScreen').classList.remove('active');
      AIController.reset();
      Engine.setupMatch(p1Char, p2Char, selectedMode === 'ai');
    });

    document.getElementById('btnNextFight').addEventListener('click', () => {
      GameAudio.menuConfirm();
      document.getElementById('matchEndScreen').classList.remove('active');
      advanceArcade();
    });

    document.getElementById('btnCharSelect').addEventListener('click', () => {
      GameAudio.menuSelect();
      document.getElementById('matchEndScreen').classList.remove('active');
      enterCharSelect();
    });

    document.getElementById('btnMainMenu').addEventListener('click', () => {
      GameAudio.menuSelect();
      window.location.href = '../site/index.html';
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
      window.location.href = '../site/index.html';
    });
  }

  // ===== Arcade Ladder =====

  function advanceArcade() {
    arcadeIndex++;
    if (arcadeIndex >= arcadeOpponents.length) {
      // Player beat everyone including the boss — CHAMPION!
      showChampionScreen();
      return;
    }
    p2Char = arcadeOpponents[arcadeIndex];
    AIController.reset();
    startMatch();
  }

  function showChampionScreen() {
    const endScreen = document.getElementById('matchEndScreen');
    const title = document.getElementById('matchEndTitle');
    const sub = document.getElementById('matchEndSub');
    const ladder = document.getElementById('matchLadderInfo');
    title.textContent = 'CHAMPION!';
    sub.textContent = `${p1Char.name} IS THE UNDISPUTED P4P QUEEN!`;
    if (ladder) ladder.textContent = `${arcadeWins} WINS — ALL OPPONENTS DEFEATED`;
    document.getElementById('btnNextFight').style.display = 'none';
    document.getElementById('btnRematch').style.display = 'none';
    endScreen.classList.add('active');
  }

  function handleMatchEnd(winnerIsP1) {
    const endScreen = document.getElementById('matchEndScreen');
    const title = document.getElementById('matchEndTitle');
    const sub = document.getElementById('matchEndSub');
    const ladder = document.getElementById('matchLadderInfo');
    const nextBtn = document.getElementById('btnNextFight');
    const rematchBtn = document.getElementById('btnRematch');

    if (winnerIsP1) {
      arcadeWins++;
      const isBossFight = p2Char.isBoss;
      const isLastRegular = arcadeIndex >= arcadeOpponents.length - 1;

      if (isBossFight) {
        // Beat the boss!
        showChampionScreen();
        return;
      }

      title.textContent = 'K.O.!';
      sub.textContent = `${p1Char.name} WINS!`;
      if (ladder) {
        const remaining = arcadeOpponents.length - arcadeIndex - 1;
        const nextName = arcadeOpponents[arcadeIndex + 1]
          ? arcadeOpponents[arcadeIndex + 1].name : '???';
        if (remaining === 1 && arcadeOpponents[arcadeIndex + 1].isBoss) {
          ladder.textContent = `${arcadeWins} WIN${arcadeWins > 1 ? 'S' : ''} — FINAL BOSS: ${nextName}`;
        } else {
          ladder.textContent = `${arcadeWins} WIN${arcadeWins > 1 ? 'S' : ''} — ${remaining} OPPONENT${remaining > 1 ? 'S' : ''} LEFT`;
        }
      }
      nextBtn.style.display = '';
      nextBtn.textContent = arcadeOpponents[arcadeIndex + 1] && arcadeOpponents[arcadeIndex + 1].isBoss
        ? 'FINAL BOSS' : 'NEXT OPPONENT';
      rematchBtn.style.display = 'none';
    } else {
      // Player lost
      title.textContent = 'DEFEATED';
      sub.textContent = `${p2Char.name} WINS`;
      if (ladder) ladder.textContent = `ARCADE RUN: ${arcadeWins} WIN${arcadeWins > 1 ? 'S' : ''}`;
      nextBtn.style.display = 'none';
      rematchBtn.style.display = '';
      rematchBtn.textContent = 'RETRY';
    }

    endScreen.classList.add('active');
  }

  // ===== Character Select Screen =====

  function enterCharSelect() {
    cleanupCharSelect();
    p1Char = null;
    p2Char = null;
    p1Locked = false;
    p2Locked = false;
    selectingPlayer = 1;
    countdownValue = 99;
    arcadeOpponents = [];
    arcadeIndex = 0;
    arcadeWins = 0;

    document.getElementById('p2SideLabel').textContent = 'OPPONENT';
    document.getElementById('p2Badge').textContent = 'CPU';

    Engine.setState(Engine.GameState.CHAR_SELECT);
    showScreen('charSelectScreen');
    updateCharSelectUI();
    startCountdown();
  }

  function cleanupCharSelect() {
    if (aiPickTimeout) { clearTimeout(aiPickTimeout); aiPickTimeout = null; }
    if (matchStartTimeout) { clearTimeout(matchStartTimeout); matchStartTimeout = null; }
    stopCountdown();
  }

  function startCountdown() {
    stopCountdown();
    updateTimerDisplay();
    countdownInterval = setInterval(() => {
      countdownValue--;
      updateTimerDisplay();
      if (countdownValue <= 0) {
        stopCountdown();
        if (!p1Locked) {
          p1Char = Characters.roster[Math.floor(Math.random() * Characters.roster.length)];
          p1Locked = true;
        }
        if (!p2Locked) {
          const others = Characters.roster.filter(c => c.name !== p1Char.name);
          p2Char = others[Math.floor(Math.random() * others.length)];
          p2Locked = true;
        }
        updateCharSelectUI();
        buildArcadeLadder();
        setTimeout(() => startMatch(), 300);
      }
    }, 1000);
  }

  function stopCountdown() {
    if (countdownInterval) { clearInterval(countdownInterval); countdownInterval = null; }
  }

  function updateTimerDisplay() {
    const el = document.getElementById('charSelectTimer');
    if (!el) return;
    el.textContent = countdownValue;
    if (countdownValue <= 10) el.classList.add('warning');
    else el.classList.remove('warning');
  }

  function buildCharGrid() {
    const grid = document.getElementById('charGrid');
    grid.innerHTML = '';

    Characters.roster.forEach(char => {
      const cell = document.createElement('div');
      cell.className = 'char-cell';
      cell.dataset.name = char.name;

      const iconCanvas = document.createElement('canvas');
      iconCanvas.width = 120;
      iconCanvas.height = 135;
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
          `${char.name} — ${char.archetype}`;
        if (selectingPlayer === 1) {
          document.getElementById('p1Desc').textContent =
            `${char.archetype} — ${char.description}`;
        } else {
          document.getElementById('p2Desc').textContent =
            `${char.archetype} — ${char.description}`;
        }
        if (selectingPlayer === 1 && !p1Locked) {
          updatePreview('p1Preview', char, 'left');
          document.getElementById('p1CharName').textContent = char.name;
        } else if (selectingPlayer === 2 && !p2Locked) {
          updatePreview('p2Preview', char, 'right');
          document.getElementById('p2CharName').textContent = char.name;
        }
      });

      grid.appendChild(cell);
    });
  }

  function drawMiniChar(canvas, char) {
    if (!SpriteSystem.isLoaded()) {
      SpriteSystem.load(() => drawMiniChar(canvas, char));
      return;
    }
    const ctx = canvas.getContext('2d');
    const c = char.colors;
    const frame = SpriteSystem.getFrameRect(c.type, SpriteSystem.FRAME.IDLE);
    const src = SpriteSystem.getSource(c.sprite || c.type);
    if (!src) return;

    const scale = Math.min(canvas.width / frame.sw, canvas.height / frame.sh) * 0.95;
    const dw = frame.sw * scale;
    const dh = frame.sh * scale;
    const dx = (canvas.width - dw) / 2;
    const dy = (canvas.height - dh) / 2;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(src, frame.sx, frame.sy, frame.sw, frame.sh, dx, dy, dw, dh);
  }

  function selectCharacter(char) {
    if (selectingPlayer === 1 && p1Locked) return;
    if (selectingPlayer === 2 && p2Locked) return;

    GameAudio.menuConfirm();

    if (selectingPlayer === 1) {
      p1Char = char;
      p1Locked = true;
      updateCharSelectUI();
      lockInPortrait('p1Preview');
      document.getElementById('p1Desc').textContent =
        `${char.archetype} — ${char.description}`;

      // Build the arcade ladder now that we know P1
      buildArcadeLadder();

      // Set the first opponent automatically and start
      p2Char = arcadeOpponents[0];
      p2Locked = true;
      updatePreview('p2Preview', p2Char, 'right');
      document.getElementById('p2CharName').textContent = p2Char.name;
      document.getElementById('p2Desc').textContent =
        `${p2Char.archetype} — ${p2Char.description}`;
      updateCharSelectUI();
      lockInPortrait('p2Preview');
      document.getElementById('charInfoBar').textContent =
        `ARCADE MODE — ${arcadeOpponents.length} FIGHTS`;

      matchStartTimeout = setTimeout(() => startMatch(), 1200);
    } else {
      p2Char = char;
      p2Locked = true;
      updateCharSelectUI();
      lockInPortrait('p2Preview');
      document.getElementById('p2Desc').textContent =
        `${char.archetype} — ${char.description}`;
      matchStartTimeout = setTimeout(() => startMatch(), 700);
    }
  }

  function lockInPortrait(previewId) {
    const container = document.getElementById(previewId);
    const flash = document.createElement('div');
    flash.className = 'portrait-lock-flash';
    container.appendChild(flash);
    setTimeout(() => flash.remove(), 500);
    container.classList.add('locked');

    const side = previewId === 'p1Preview' ? 'p1' : 'p2';
    document.getElementById(side + 'CharName').classList.add('locked');
  }

  function startMatch() {
    cleanupCharSelect();

    const stageKey = Stage.pickStageForMatch(p1Char.colors.type, p2Char.colors.type);
    const bgKey = Stage.getStageBgKey();
    const vsBackdrop = document.getElementById('vsBackdrop');
    vsBackdrop.style.backgroundImage = `url(assets/stages/${bgKey}.jpg)`;

    showScreen('vsScreen');

    const vsP1 = document.getElementById('vsP1Canvas');
    drawPreviewChar(vsP1, p1Char, false);
    document.getElementById('vsP1Name').textContent = p1Char.name;

    const vsP2 = document.getElementById('vsP2Canvas');
    drawPreviewChar(vsP2, p2Char, true);
    document.getElementById('vsP2Name').textContent = p2Char.name;

    // Show match info on VS screen
    const stageNameEl = document.getElementById('vsStageName');
    const isBoss = p2Char.isBoss;
    if (isBoss) {
      stageNameEl.textContent = 'FINAL BOSS — ' + Stage.getStageName(stageKey);
    } else {
      stageNameEl.textContent = `FIGHT ${arcadeIndex + 1} OF ${arcadeOpponents.length} — ${Stage.getStageName(stageKey)}`;
    }

    Engine.enterVsScreen(p1Char, p2Char, true, () => {
      showScreen(null);
      p1Locked = false;
      p2Locked = false;
    });
  }

  function updateCharSelectUI() {
    document.getElementById('p1CharName').textContent = p1Char ? p1Char.name : '—';
    document.getElementById('p2CharName').textContent = p2Char ? p2Char.name : '—';

    const p1Preview = document.getElementById('p1Preview');
    const p2Preview = document.getElementById('p2Preview');

    if (!p1Char && !p1Preview.querySelector('canvas')) {
      if (!p1Preview.querySelector('.cs-placeholder')) {
        p1Preview.innerHTML = '<div class="cs-placeholder"><div class="cs-placeholder-silhouette"></div></div>';
      }
    }
    if (!p2Char && !p2Preview.querySelector('canvas')) {
      if (!p2Preview.querySelector('.cs-placeholder')) {
        p2Preview.innerHTML = '<div class="cs-placeholder"><div class="cs-placeholder-silhouette"></div></div>';
      }
    }

    if (p1Char && !p1Preview.querySelector('canvas')) {
      updatePreview('p1Preview', p1Char, 'left');
    }
    if (p2Char && !p2Preview.querySelector('canvas')) {
      updatePreview('p2Preview', p2Char, 'right');
    }

    document.querySelectorAll('.char-cell').forEach(cell => {
      cell.classList.remove('selected-p1', 'selected-p2');
      cell.querySelectorAll('.cell-badge').forEach(b => b.remove());

      if (p1Char && cell.dataset.name === p1Char.name) {
        cell.classList.add('selected-p1');
        const badge = document.createElement('div');
        badge.className = 'cell-badge cell-badge-p1';
        badge.textContent = '1P';
        cell.appendChild(badge);
      }
      if (p2Char && cell.dataset.name === p2Char.name) {
        cell.classList.add('selected-p2');
        const badge = document.createElement('div');
        badge.className = 'cell-badge cell-badge-p2';
        badge.textContent = 'CPU';
        cell.appendChild(badge);
      }
    });

    const prompt = document.getElementById('charInfoBar');
    if (!p1Locked) {
      prompt.textContent = 'CHOOSE YOUR FIGHTER';
    } else {
      prompt.textContent = 'GET READY';
    }

    if (p1Char) {
      document.getElementById('p1Desc').textContent =
        `${p1Char.archetype} — ${p1Char.description}`;
    } else {
      document.getElementById('p1Desc').textContent = '';
    }
    if (p2Char) {
      document.getElementById('p2Desc').textContent =
        `${p2Char.archetype} — ${p2Char.description}`;
    } else {
      document.getElementById('p2Desc').textContent = '';
    }
  }

  function updatePreview(id, charData, side) {
    const container = document.getElementById(id);
    container.innerHTML = '';
    container.classList.remove('locked');
    if (!charData) return;

    const c = document.createElement('canvas');
    c.width = 400;
    c.height = 550;
    const flip = (side === 'right');
    drawPreviewChar(c, charData, flip);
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
    const src = SpriteSystem.getSource(c.sprite || c.type);
    if (!src) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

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

  return { init, handleMatchEnd };
})();
