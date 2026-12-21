# MERZ Boxing Project

Profile site and 2D fighting game for Marta "Merz" Masini, pro boxer, 60 kg, Genova.
Static files, no build step. Serve the root (`python3 -m http.server 8000`) and open `/site/` or `/game/`.

## Layout
- `site/index.html`: the whole site in one file (CSS + JS inline). Italian by default, English via `LANG` and `data-i18n`.
- `game/`: canvas fighting game, plain scripts loaded in order from `game/index.html` (no modules). Bump the `?v=` query on scripts and `CACHE_NAME` in `sw.js` when shipping changes.
- `manifest.json`, `sw.js` at the root: the game installs as an app (start_url `game/index.html`).
- `tools/sprites/`: Python that rebuilds the sprite atlases from `game/assets/sprites/sheets/*_raw.jpg`.

## Site, the parts that matter
- Intro gate `#bellGate`: ropes + mark; `enterRingWithBell()` rings the bell, starts the music, flies the mark to `#brandMark`. Skipped only when coming back from the game.
- Hero: WebGL rig (`rigMake`, `rigDraw`, body / arm / fist from `assets/hero-body.jpg`, `arm.webp`, `fist.webp`). Scroll drives `scrollK`; at contact `lensHit()` shakes `#siteShell`, splits colours (SVG filter `#caSplit`), flashes and draws hairline cracks.
- Gloves: only through Red / Blue (`setFight`). Off by default; with gloves on, `#nameHit` and `#merzHit` take punches and she counters (`counterFist`).
- Data: `BOUTS` (record, newest first, `res: 'TBC'` = result to confirm), `EVENT_PHOTOS`, `LATEST`, the guide bar `.guide` and calendar `.cal`.
- Movement: wheel glide, `reveal()` on scroll, partners marquee, reel autoplay. Everything respects `prefers-reduced-motion` (`CALM`), except the scroll punch, which follows the visitor's own scrolling.
- `site/assets/walkout.mp3` is not in the repo (licensed track); the music button simply stays silent without it.

## Game, the parts that matter
- `renderer.js`: the game always works in a 720 px high view (`VH`), width 960 to 1280 by screen aspect, scaled and centred. Use `Renderer.toGame()` for pointer coordinates. Fighters are `Renderer.fighterHeight()` tall (times `char.scale`, the boss is 1.15).
- `sprites.js`: `ATLAS` (generated, see tools), `MOVES` (pose per move per fighter, arrays alternate), `pose(fighter)` = frame + offsets for breathing, steps, wind-up, strike trail, hits, knockdown, get-up, landing, winner.
- Hitboxes scale with the drawn size (`Fighter.getHitboxScale`). Speeds and AI distances are in view pixels.
- `touch.js` presses virtual keys (`InputManager.setVirtual`, codes `TouchUp`... `TouchI`); taps shorter than a frame still register.
- `stage.js`: `CHAR_STAGE` picks the opponent's home stage. Il Camallo = `harbour` (docks), Il Maranza = `vicoli` (alleys).
- Katy Tailor (boss) uses Merz's poses with her own sheet `boss.webp` (`colors.sprite: 'boss'`).

## Open items
- Results to confirm: Masini vs Maloé Teresi, Albisola 13.12.2026; Masini vs Lucrezia Capuzzi, Nov 2024; the March 2021 Bellusci draw.
- Katy Tailor would look best with her own drawn sheet; the recolour leaves a few light strands in the ponytail.
- Photos: the site waits for Marta's own selection.

## Testing
Headless Chrome via Playwright works well: serve the root, open the page, take screenshots. For WebGL use `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`.
