# MERZ Boxing Project

Dedicated to **Marta "Merz" Masini** — Pro/Elite 60 kg boxer from Genova, Italy.

## Structure

```
merz-boxing-project/
  site/           # Boxer profile website (DAZN-inspired)
    index.html    # Self-contained single-page site
  game/           # 2D fighting game (Street Fighter / Tekken inspired)
    index.html    # Game entry point
    css/style.css
    js/
      main.js       # Game initialization, menus, match flow
      engine.js     # Fixed timestep game loop (60fps physics)
      input.js      # Keyboard + gamepad input manager with buffering
      fighter.js    # Fighter state machine, hitbox/hurtbox system
      characters.js # 6 character definitions with full frame data
      stage.js      # Stage backgrounds with parallax and vignette
      stageprops.js # Interactive stage props (pickable, kickable, hazards)
      hud.js        # Health bars, super meter, timer, combo counter
      renderer.js   # Sprite-based fighter and effect rendering
      sprites.js    # Sprite sheet loading and frame management
      particles.js  # Particle system for hit sparks and effects
      audio.js      # Synthesized SFX + per-stage 8-bit music via Web Audio API
      ai.js         # AI opponent with 3 difficulty modes
```

## Running Locally

No build step required. Just serve the files with any static server:

```bash
# Python
cd merz-boxing-project
python3 -m http.server 8000

# Node (npx)
npx serve .

# PHP
php -S localhost:8000
```

Then open:
- **Website:** http://localhost:8000/site/
- **Game:** http://localhost:8000/game/

Or simply open `site/index.html` or `game/index.html` directly in your browser.

## Game Controls

### Player 1
| Key | Action |
|-----|--------|
| W | Jump |
| A | Walk Back / Block High |
| S | Crouch (+ A = Block Low) |
| D | Walk Forward |
| J | Light Attack |
| K | Medium Attack |
| L | Heavy Attack |
| U | Special 1 |
| I | Special 2 |

### Player 2 (Local)
| Key | Action |
|-----|--------|
| Arrow Up | Jump |
| Arrow Left | Walk Back / Block High |
| Arrow Down | Crouch |
| Arrow Right | Walk Forward |
| Numpad 1 | Light Attack |
| Numpad 2 | Medium Attack |
| Numpad 3 | Heavy Attack |
| Numpad 4 | Special 1 |
| Numpad 5 | Special 2 |

### Debug
| Key | Action |
|-----|--------|
| ~ | Toggle hitbox/hurtbox display |

## Characters

| Name | Archetype | Home Stage | Description |
|------|-----------|------------|-------------|
| **MERZ** | Balanced | Boccadasse Beach | Orthodox boxer from Genova. Solid fundamentals, devastating straights. |
| **IL FORNAIO** | Grappler | Righi / Castelletto | Panificio warrior. Slow but devastating mattarello swings and focaccia slaps. |
| **IL MARANZA** | Rushdown | Vicoli / Centro Storico | Lightning-fast street fighter. Fake Gucci, real damage. |
| **L'AVVOCATO** | Zoner | Piazza Corvetto | Sharp mind, sharper briefcase. Controls space with legal precision. |
| **L'ULTRAS** | Brawler | Stadio Ferraris / Marassi | Raw aggression from the terraces. Scarf, flares, and pure fury. |
| **IL CAMALLO** | Grappler | Porto di Genova / Docks | Brutal dockworker with a cargo hook. Devastating grabs and swings. |

## Game Mechanics

- **State Machine:** Each fighter has explicit states (idle, walk, crouch, block, attack, hitstun, blockstun, knockdown, KO) with frame-accurate transitions.
- **Frame Data:** Every attack has startup, active, and recovery frames.
- **Hitbox/Hurtbox:** Separate collision boxes for attacks and body.
- **Hitstop:** Freeze frames on clean hits (4f light, 7f medium, 11f heavy).
- **Combos:** Light -> Medium -> Heavy chains with special cancels. Damage scales with combo length.
- **Super Meter:** Builds on hit/block. Super costs full meter.
- **Pushback & Cornering:** Proper stage boundaries with corner pressure.
- **AI:** Easy / Medium / Hard difficulty modes with varying reaction times and strategy.

## Deployment

### GitHub Pages

1. Push to a GitHub repo
2. Enable GitHub Pages (Settings > Pages > Deploy from branch)
3. Add a `.nojekyll` file (already included)
4. Access at `https://yourusername.github.io/merz-boxing-project/`

### Netlify / Vercel

Just connect your repo — no build config needed. It's all static files.

## Tech Stack

- Vanilla HTML5, CSS3, JavaScript (ES6+)
- HTML5 Canvas for game rendering
- Web Audio API for synthesized sound effects
- No external dependencies or build tools

---

*Built for Marta "Merz" Masini — Clan Area / Boccadasse Boxing Club, Genova*
