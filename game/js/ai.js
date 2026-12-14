'use strict';

const AIController = (() => {
  const DIFFICULTY = {
    easy: { reactionFrames: 24, blockChance: 0.15, comboChance: 0.1, specialChance: 0.03, aggressiveness: 0.3 },
    medium: { reactionFrames: 12, blockChance: 0.45, comboChance: 0.4, specialChance: 0.10, aggressiveness: 0.55 },
    hard: { reactionFrames: 4, blockChance: 0.8, comboChance: 0.75, specialChance: 0.18, aggressiveness: 0.7 }
  };

  let difficulty = 'medium';
  let actionTimer = 0;
  let currentAction = null;
  let comboStep = 0;

  function setDifficulty(d) {
    difficulty = d;
    actionTimer = 0;
    currentAction = null;
    comboStep = 0;
  }

  function getInput(aiFighter, opponent) {
    const cfg = DIFFICULTY[difficulty];
    const input = {
      up: false, down: false, left: false, right: false,
      light: false, medium: false, heavy: false,
      special1: false, special2: false,
      lightPressed: false, mediumPressed: false, heavyPressed: false,
      special1Pressed: false, special2Pressed: false
    };

    if (aiFighter.state === FighterStates.KO ||
        aiFighter.state === FighterStates.KNOCKDOWN ||
        aiFighter.state === FighterStates.GETUP) {
      return input;
    }

    const dist = Math.abs(aiFighter.x - opponent.x);
    const facingRight = aiFighter.facingRight;
    const forward = facingRight ? 'right' : 'left';
    const back = facingRight ? 'left' : 'right';
    const opponentAttacking = opponent.isAttacking();
    const healthRatio = aiFighter.health / aiFighter.maxHealth;
    const opponentHealthRatio = opponent.health / opponent.maxHealth;

    // React to opponent attacks (blocking)
    if (opponentAttacking && dist < 120) {
      if (Math.random() < cfg.blockChance) {
        input[back] = true;
        // Randomly block low
        if (Math.random() < 0.4) {
          input.down = true;
        }
        return input;
      }

      // Anti-air with special2 (uppercut-style) if opponent is in air
      if (opponent.isInAir() && Math.random() < cfg.specialChance * 1.5 && dist < 100) {
        input.special2Pressed = true;
        input.special2 = true;
        return input;
      }
    }

    // During blockstun/hitstun, just hold block
    if (aiFighter.state === FighterStates.BLOCKSTUN || aiFighter.state === FighterStates.HITSTUN) {
      input[back] = true;
      if (Math.random() < 0.5) input.down = true;
      return input;
    }

    // Execute combo if in one
    if (aiFighter.isAttacking() && aiFighter.attackHit && aiFighter.cancelWindow) {
      comboStep++;
      if (comboStep === 1 && Math.random() < cfg.comboChance) {
        input.mediumPressed = true;
        input.medium = true;
        return input;
      }
      if (comboStep === 2 && Math.random() < cfg.comboChance * 0.8) {
        input.heavyPressed = true;
        input.heavy = true;
        return input;
      }
      if (comboStep >= 3 && Math.random() < cfg.specialChance) {
        input.special1Pressed = true;
        input.special1 = true;
        comboStep = 0;
        return input;
      }
    } else if (!aiFighter.isAttacking()) {
      comboStep = 0;
    }

    actionTimer--;
    if (actionTimer > 0 && currentAction) {
      return applyAction(currentAction, input, forward, back);
    }

    // Decide new action
    actionTimer = cfg.reactionFrames + Math.floor(Math.random() * 10);

    // Super if meter full and close
    if (aiFighter.meter >= METER_MAX && dist < 150 && Math.random() < 0.6) {
      input.special1Pressed = true;
      input.special2Pressed = true;
      input.special1 = true;
      input.special2 = true;
      currentAction = null;
      return input;
    }

    // Close range combat
    if (dist < 90) {
      const roll = Math.random();
      if (roll < cfg.aggressiveness) {
        // Attack
        const atkRoll = Math.random();
        if (atkRoll < 0.4) {
          input.lightPressed = true;
          input.light = true;
          comboStep = 0;
        } else if (atkRoll < 0.65) {
          input.mediumPressed = true;
          input.medium = true;
        } else if (atkRoll < 0.8) {
          input.heavyPressed = true;
          input.heavy = true;
        } else if (atkRoll < 0.9 && Math.random() < cfg.specialChance) {
          input.special1Pressed = true;
          input.special1 = true;
        } else {
          input.down = true;
          input.lightPressed = true;
          input.light = true;
        }
        currentAction = null;
      } else if (roll < cfg.aggressiveness + 0.2) {
        // Block
        currentAction = 'block';
        input[back] = true;
      } else {
        // Walk back
        currentAction = 'retreat';
        input[back] = true;
      }
    }
    // Medium range
    else if (dist < 200) {
      const roll = Math.random();
      if (roll < cfg.aggressiveness * 0.8) {
        // Approach
        currentAction = 'approach';
        input[forward] = true;
      } else if (roll < cfg.aggressiveness + 0.15 && Math.random() < cfg.specialChance) {
        // Special
        input.special1Pressed = true;
        input.special1 = true;
        currentAction = null;
      } else {
        // Poke with medium
        input.mediumPressed = true;
        input.medium = true;
        currentAction = null;
      }
    }
    // Long range
    else {
      const roll = Math.random();
      if (roll < 0.6) {
        currentAction = 'approach';
        input[forward] = true;
      } else if (roll < 0.75 && Math.random() < cfg.specialChance) {
        input.special1Pressed = true;
        input.special1 = true;
        currentAction = null;
      } else if (roll < 0.85) {
        // Jump in
        input[forward] = true;
        input.up = true;
        currentAction = null;
      } else {
        currentAction = 'wait';
      }
    }

    // Desperation: low health, use super if available
    if (healthRatio < 0.25 && aiFighter.meter >= METER_MAX && dist < 180) {
      input.special1Pressed = true;
      input.special2Pressed = true;
      input.special1 = true;
      input.special2 = true;
      currentAction = null;
    }

    return input;
  }

  function applyAction(action, input, forward, back) {
    switch (action) {
      case 'approach':
        input[forward] = true;
        break;
      case 'retreat':
        input[back] = true;
        break;
      case 'block':
        input[back] = true;
        if (Math.random() < 0.4) input.down = true;
        break;
      case 'wait':
        break;
    }
    return input;
  }

  function reset() {
    actionTimer = 0;
    currentAction = null;
    comboStep = 0;
  }

  return { setDifficulty, getInput, reset };
})();
