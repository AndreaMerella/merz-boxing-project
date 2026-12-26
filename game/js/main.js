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
  let level = 'medium';

  // Timers for staged selection flow
  let aiPickTimeout = null;
  let matchStartTimeout = null;
  let countdownInterval = null;
  let countdownValue = 99;

  function init() {
    Engine.init();
    Engine.start();
    Show.init();
    TouchControls.init();
    setupMenuListeners();
    buildCharGrid();

    selectedMode = 'ai';
    openTitle();
  }

  // ===== Title =====
  // The opening plays once per visit. First press skips it, the next one goes to the difficulty menu.
  let titleShow = null;
  function openTitle() {
    let seen = false; try { seen = sessionStorage.getItem('merz-intro') === '1'; sessionStorage.setItem('merz-intro', '1'); } catch (_) {}
    showScreen('titleScreen');
    titleShow = Show.title(seen);
    const press = e => {
      if (!document.getElementById('titleScreen').classList.contains('active')) return;
      if (e.type === 'keydown' && (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab')) return;
      if (e.target.closest && e.target.closest('#btnBackToSite, #audioToggle')) return;
      if (e.type === 'keydown') e.preventDefault();
      GameAudio.ensureCtx();
      if (!titleShow.over()) { titleShow = titleShow.skip(); return; }
      GameAudio.menuConfirm();
      showScreen('difficultyScreen');
    };
    addEventListener('keydown', press);
    document.addEventListener('click', press);
    const hint = () => { document.getElementById('titleScreen').classList.toggle('ready', titleShow.over()); if (document.getElementById('titleScreen').classList.contains('active')) setTimeout(hint, 120); };
    hint();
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
        level = btn.dataset.diff;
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
      closeEndScreen();
      AIController.reset();
      Engine.setupMatch(p1Char, p2Char, selectedMode === 'ai');
    });

    document.getElementById('btnNextFight').addEventListener('click', () => {
      GameAudio.menuConfirm();
      closeEndScreen();
      advanceArcade();
    });

    document.getElementById('btnCharSelect').addEventListener('click', () => {
      GameAudio.menuSelect();
      closeEndScreen();
      enterCharSelect();
    });

    document.getElementById('btnMainMenu').addEventListener('click', () => {
      GameAudio.menuSelect();
      window.location.href = '../site/index.html';
    });

    document.getElementById('btnPoster').addEventListener('click', () => { GameAudio.menuConfirm(); openPoster(true); });
    document.getElementById('btnPosterClose').addEventListener('click', () => { GameAudio.menuSelect(); openPoster(false); });
    document.getElementById('btnPosterSave').addEventListener('click', savePoster);
    const share = document.getElementById('btnPosterShare');
    let canShare = false; try { canShare = !!navigator.canShare && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch (_) {}
    share.hidden = !canShare; share.addEventListener('click', sharePoster);
    let nameT = 0; document.getElementById('posterName').addEventListener('input', () => { clearTimeout(nameT); nameT = setTimeout(drawPoster, 250); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('posterScreen').classList.contains('active')) openPoster(false); });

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

  // ===== Result, ladder, poster =====

  let result = null;
  const LEVEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

  function buildResult(champion) {
    const s = Engine.getStats(), round = Engine.getRound(), perfect = s.lost === 0;
    result = {
      char: p1Char, foe: p2Char, champion, stage: Stage.getCurrentKey(),
      beaten: arcadeOpponents.slice(0, arcadeIndex + 1),
      diff: LEVEL[level] + ' mode',
      line: s.ko ? `K.O. in round ${round}${perfect ? ', without a scratch' : ''}` : 'On points'
    };
    const rows = [[s.ko ? 'K.O.' : 'Points', `Round ${round}`], ['Best combo', s.combo > 1 ? `${s.combo} hits` : 'None'], ['Time', `${s.seconds} s`]];
    if (perfect) rows.push(['Perfect', 'No damage']);
    document.getElementById('matchStats').innerHTML = rows.map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('');
  }

  // The road to the belt: beaten, next, still to come
  function buildLadder(done) {
    const el = document.getElementById('matchLadder'); el.innerHTML = '';
    arcadeOpponents.forEach((c, i) => {
      const li = document.createElement('li'), cv = document.createElement('canvas');
      cv.width = cv.height = 96;
      const src = SpriteSystem.getSource(c.colors.sprite || c.colors.type), f = SpriteSystem.raw(c.colors.type, 0);
      const side = f[3] * 0.36, cx = f[4] + (c.colors.type === 'boxer' ? 40 : 0);
      if (src) cv.getContext('2d').drawImage(src, f[0] + Math.max(0, Math.min(f[2] - side, cx - side / 2)), f[1], side, side, 0, 0, 96, 96);
      li.className = i < done ? 'done' : i === done ? 'next' : '';
      li.title = c.name; li.append(cv);
      const st = document.createElement('span'); st.textContent = `${c.name}: ${i < done ? 'beaten' : i === done ? 'next' : 'to come'}`; li.append(st);
      el.append(li);
    });
  }

  let posterCanvas = null;
  function drawPoster() {
    const name = document.getElementById('posterName').value.trim();
    posterCanvas = Show.poster(result, name);
    const img = document.getElementById('posterImg');
    img.src = posterCanvas.toDataURL('image/jpeg', 0.9);
    img.alt = result.champion ? `Poster: ${result.char.name}, undisputed champion` : `Poster: ${result.char.name} beats ${result.foe.name}`;
  }
  const posterFile = () => new Promise(ok => posterCanvas.toBlob(b => ok(new File([b], result.champion ? 'merz-champion.png' : 'merz-win.png', { type: 'image/png' })), 'image/png'));
  async function savePoster() {
    const f = await posterFile(), a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async function sharePoster() {
    const f = await posterFile();
    try { await navigator.share({ files: [f], title: 'MERZ' }); } catch (e) { if (e.name !== 'AbortError') savePoster(); }
  }
  function openPoster(open) {
    document.getElementById('posterScreen').classList.toggle('active', open);
    if (open) { drawPoster(); document.getElementById('btnPosterClose').focus(); }
    else document.getElementById('btnPoster').focus();
  }

  function closeEndScreen() {
    document.getElementById('matchEndScreen').classList.remove('active');
    Show.stop();
  }
  function openEndScreen(kind) {
    const el = document.getElementById('matchEndScreen');
    el.classList.remove('is-win', 'is-champ', 'is-loss');
    void el.offsetWidth; // restart the entrance
    el.classList.add('active', 'is-' + kind);
    document.getElementById('btnPoster').style.display = kind === 'loss' ? 'none' : '';
  }

  function showChampionScreen() {
    document.getElementById('matchEndTitle').textContent = 'CHAMPION';
    document.getElementById('matchEndSub').textContent = `${p1Char.name} takes the belt from Katy Tailor.`;
    document.getElementById('matchLadderInfo').textContent = `${arcadeOpponents.length} fights, ${arcadeOpponents.length} wins`;
    buildResult(true);
    buildLadder(arcadeOpponents.length);
    Show.champion(result);
    document.getElementById('btnNextFight').style.display = 'none';
    document.getElementById('btnRematch').style.display = 'none';
    openEndScreen('champ');
  }

  function handleMatchEnd(winnerIsP1) {
    const title = document.getElementById('matchEndTitle');
    const sub = document.getElementById('matchEndSub');
    const ladder = document.getElementById('matchLadderInfo');
    const nextBtn = document.getElementById('btnNextFight');
    const rematchBtn = document.getElementById('btnRematch');

    if (winnerIsP1) {
      arcadeWins++;
      const isBossFight = p2Char.isBoss;

      if (isBossFight) {
        // Beat the boss!
        showChampionScreen();
        return;
      }

      title.textContent = `${p1Char.name} WINS`;
      sub.textContent = `${p2Char.name} is beaten.`;
      buildResult(false);
      buildLadder(arcadeIndex + 1);
      Show.victory(result);
      if (ladder) {
        const remaining = arcadeOpponents.length - arcadeIndex - 1;
        const nextName = arcadeOpponents[arcadeIndex + 1]
          ? arcadeOpponents[arcadeIndex + 1].name : '???';
        if (remaining === 1 && arcadeOpponents[arcadeIndex + 1].isBoss) {
          ladder.textContent = `Last fight: ${nextName}, for the belt`;
        } else {
          ladder.textContent = `Next: ${nextName}. ${remaining} fights to the belt`;
        }
      }
      nextBtn.style.display = '';
      nextBtn.textContent = arcadeOpponents[arcadeIndex + 1] && arcadeOpponents[arcadeIndex + 1].isBoss
        ? 'FACE KATY TAILOR' : 'NEXT OPPONENT';
      rematchBtn.style.display = 'none';
      openEndScreen('win');
    } else {
      // Player lost
      title.textContent = 'DEFEATED';
      sub.textContent = `${p2Char.name} wins this one.`;
      if (ladder) ladder.textContent = 'Retry and keep your place on the ladder';
      document.getElementById('matchStats').innerHTML = '';
      buildLadder(arcadeIndex);
      nextBtn.style.display = 'none';
      rematchBtn.style.display = '';
      rematchBtn.textContent = 'RETRY';
      openEndScreen('loss');
    }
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
    document.getElementById('vsScreen').classList.toggle('is-boss', !!isBoss);
    if (isBoss) GameAudio.riser();
    if (isBoss) {
      stageNameEl.textContent = p2Char.description;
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
    // the title scene stays on behind the difficulty menu; everything else has its own background
    document.body.classList.toggle('show-menu', id === 'difficultyScreen');
    if (id !== 'titleScreen' && id !== 'difficultyScreen') Show.stop();
    else if (!Show.active()) titleShow = Show.title(true);
  }

  // Start on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { init, handleMatchEnd };
})();
