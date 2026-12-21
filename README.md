# Rise to the Throne

**A game of blood, bargains & broken oaths.** Rise from nothing to the crown of the Vale of Ash through political maneuvering, dynastic bargains, intrigue, siegecraft, and conquest. The setting, houses, names, portraits, crown mark, and procedural sound are original to this project.

## Play online

Once GitHub Pages is enabled for this repository, the game is published at:

**https://amos992005.github.io/rise-to-the-throne/**

In the repository settings, open **Pages** and select **GitHub Actions** as the build/deployment source. The included `.github/workflows/pages.yml` stages the static site and deploys it whenever a commit reaches `main` (or when run manually). Paths are relative so the game works at Pages’ project-site subpath.

## Run locally

```bash
npm install
npm run serve
```

Open [http://localhost:8000](http://localhost:8000). This is a static, browser-only game; saves, sealed orders, influence bids, and career achievements stay in the current browser’s local storage. The main game board is a hand-composed, original SVG parchment map—no WebGL or network-loaded art is needed to play. Drag to pan, use the map controls or wheel to zoom, and select territory or army tokens by pointer or keyboard.

## How to play

1. Pick one of five starts—**Landless Knight**, **Minor Lord**, **Great House Bastard**, **Exiled Prince**, or **Merchant Lord**—and a difficulty. Their holdings, skills, resources, and claims differ.
2. Each season gives you three court actions and a field-planning phase. Click or focus a region/army token on the parchment map; inspect the 12 territories, terrain, house banners, and infantry/knight/ship counts. Seal one face-down order per army—March, Support, Defend, Raid, or Muster—then choose a commander card. Rival houses secretly commit according to their personalities. **Reveal orders** flips all orders together; they resolve in influence initiative. The older text command box and **Keyboard map controls** remain available.
3. Claim the crown with **100 prestige**, **70 legitimacy**, and **four regions**. In the **RULE** phase, declare war before invading. Besiege and starve a garrison, assault the walls, or negotiate peace. Total dominion requires every region and every rival house brought under your banner or vassalage.
4. End the season to collect income, feed armies, update markets, advance wars and rivals, resolve events, and age the dynasty. Long wars, debt, overextension, grudges, famine, and succession all carry consequences.
5. Save and load with the top controls. The Chronicle button opens a memory timeline; **Statistics** tracks your career and persistent achievements. Keyboard shortcuts: **E** end season, **S** save, **L** load, **C** chronicle, **M** sound, **?** tutorial. Settings include sound, motion speed, colorblind-safe house colors, and text size.

The command box accepts examples such as:

```text
recruit 200 men
attack Thornfield
besiege Blackmere
declare war on House Rook
demand tribute from House Fenwick
fabricate claim on Thornfield
claim the crown
raise taxes
lower taxes
propose marriage to House Holt
send spy to House Sable
```

## Milestone 5 launch, accessibility, and epilogue features

The static Pages workflow, original SVG crown favicon, social/share metadata, startup screen, and friendly fatal-error boundary prepare the site for publishing. Keyboard users can inspect every region without orbiting a 3D canvas; modal focus is managed, visible focus indicators and a skip link are provided, and reduced-motion preferences suppress map movement. Colorblind-safe colors and 100/115/130% text scaling are user settings.

### Milestone 6: board-game layer

The original parchment board is now the center of play: twelve clickable, keyboard-focusable territories show terrain, castles, trade routes, house pennants, income, and per-region infantry/knight/ship pieces. Pan by dragging; zoom by wheel or controls. Every army can seal one secret March, Support, Defend, Raid, or Muster order and choose a commander card; unassigned orders default to defend. Rival lords use trait-weighted order heuristics. Reveal flips every order together, then the Throne/Raven/Sword influence score sets resolution priority and bidding breaks initiative ties. Bids use power tokens, which replenish over time; battle cards, casualties, retreat/conquest, and influence are rendered on the board. New order, unit, bid, and legacy-save state migrate with version 4.

Playstyle epilogues reflect tyrant, beloved, schemer, or conqueror runs. Five achievements and career statistics persist across new chronicles in the browser. The epilogue differentiates victories and defeats; legacy saves are safely initialized with new statistics fields.

### Screenshots (placeholder)

Screenshots are reserved for a future capture pass. Planned views: the five-origin start screen, a map battle/siege, the Chronicle, and the epilogue/achievement panel. No external screenshot assets are required to play.

## Tests and balance simulation

```bash
npm test
npm run simulate
```

The Node suite covers the five origins, battles/sieges, succession, religious and economic systems, event chains, rival AI, migration, secret orders, simultaneous resolution, commander cards, influence bids, and Milestone 5 edge cases. Playwright drives the game in headless Chromium, checks for browser and console errors, fuzzes 100 free-text commands, covers map/order/battle/keyboard/settings/statistics flows, and tests malicious player-name markup remains inert. The balance script runs 450 seeded games (30 per origin/difficulty cell) with a 120-season cap.

### Seeded balance baseline from Milestones 3–4

“Crown reached” is the share entering the RULE phase; “Dominion” is total-victory rate. The same optimized ascent/conquest policy was used across all cells. Hard remains risky; measured dominion ranged from 27% to 63%.

| Origin | Difficulty | Crown | Dominion | Survived | Mean seasons | Mean regions |
|---|---|---:|---:|---:|---:|---:|
| Knight | Easy | 100% | 100% | 100% | 21.2 | 12.0/12 |
| Knight | Normal | 100% | 93% | 93% | 28.6 | 11.7/12 |
| Knight | Hard | 100% | 30% | 30% | 48.6 | 9.1/12 |
| Minor Lord | Easy | 100% | 97% | 97% | 14.9 | 11.9/12 |
| Minor Lord | Normal | 100% | 87% | 87% | 21.7 | 11.7/12 |
| Minor Lord | Hard | 100% | 47% | 47% | 37.4 | 9.6/12 |
| Great House Bastard | Easy | 97% | 97% | 97% | 20.3 | 11.7/12 |
| Great House Bastard | Normal | 100% | 93% | 93% | 28.9 | 11.7/12 |
| Great House Bastard | Hard | 100% | 27% | 27% | 43.2 | 8.0/12 |
| Exiled Prince | Easy | 100% | 100% | 100% | 13.9 | 12.0/12 |
| Exiled Prince | Normal | 100% | 93% | 93% | 18.1 | 11.7/12 |
| Exiled Prince | Hard | 97% | 53% | 53% | 28.5 | 9.9/12 |
| Merchant Lord | Easy | 100% | 100% | 100% | 14.6 | 12.0/12 |
| Merchant Lord | Normal | 100% | 97% | 97% | 19.4 | 11.8/12 |
| Merchant Lord | Hard | 100% | 63% | 63% | 36.9 | 10.6/12 |

This is a reproducible policy baseline, not a prediction of human play.

## Credits

- Original game writing, setting, house identities, SVG portraits, crown favicon, and UI by the project authors.
- Ambient wind/strings and effects are synthesized with the Web Audio API; no external audio files are used.
- The earlier optional Three.js **r170** 3D-map prototype remains in `src/map.js` but is not loaded by the current board-game interface. Its library license is MIT; the active SVG board has no runtime library dependency.
- Deployment uses GitHub Actions’ Pages actions. No analytics, external APIs, credentials, or LLM service are used.

## Roadmap

- **Milestone 1 — Foundation:** twelve regions, rival houses, seasonal economy, low-poly map, diplomacy, events, and browser-local saves.
- **Milestone 2 — Crown & consequences:** RULE endgame, warfare, succession, factions, intrigue, and save migration.
- **Milestones 3–4 — Living Vale:** animated battles, portraits, sound, religion, trade/credit, artifacts, new starts/events, rival grudges/coalitions, and balance simulations.
- **Milestone 5 — Release pass:** Pages deployment, accessibility, stability/edge-case coverage, career achievements/statistics, and playstyle epilogues.
- **Milestone 6 — Board game:** illustrated SVG parchment board, mobile/keyboard selection, per-region armies, face-down simultaneous orders, trait-aware rival planning, influence bidding, and commander-led map battles.
- **Future concept:** an optional LLM-lords layer is documented in [`docs/LLM_LORDS_DESIGN.md`](docs/LLM_LORDS_DESIGN.md). It is a design document only: no API integration, keys, endpoints, or executable model code. The scripted game remains the complete offline baseline.
