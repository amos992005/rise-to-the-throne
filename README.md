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

Open [http://localhost:8000](http://localhost:8000). This is a static, browser-only game; saves and career achievements stay in the current browser’s local storage. The 3D map progressively enhances the game and uses instanced terrain and tree geometry, a device-aware pixel-ratio budget, and reduced-motion support. If WebGL/Three.js is unavailable, the game retains its battle result visuals and keyboard map controls.

## How to play

1. Pick one of five starts—**Landless Knight**, **Minor Lord**, **Great House Bastard**, **Exiled Prince**, or **Merchant Lord**—and a difficulty. Their holdings, skills, resources, and claims differ.
2. Each season gives you three actions. Recruit soldiers, train, tax, feast, spy, make alliances or marriages, trade, seek faith, or issue commands in the order box. Select a map region or use **Keyboard map controls** to inspect it and target a march.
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

The static Pages workflow, original SVG crown favicon, social/share metadata, startup screen, and friendly fatal-error boundary prepare the site for publishing. Keyboard users can inspect every region without orbiting the canvas; modal focus is managed, visible focus indicators and a skip link are provided, and reduced-motion preferences suppress map movement. Colorblind-safe colors and 100/115/130% text scaling are user settings. Terrain and forest meshes are instanced to reduce draw calls; the renderer uses a capped device-aware resolution and disables costly shadows on low-power devices.

Playstyle epilogues reflect tyrant, beloved, schemer, or conqueror runs. Five achievements and career statistics persist across new chronicles in the browser. The epilogue differentiates victories and defeats; legacy saves are safely initialized with new statistics fields.

### Screenshots (placeholder)

Screenshots are reserved for a future capture pass. Planned views: the five-origin start screen, a map battle/siege, the Chronicle, and the epilogue/achievement panel. No external screenshot assets are required to play.

## Tests and balance simulation

```bash
npm test
npm run simulate
```

The Node suite covers the five origins, battles/sieges, succession, religious and economic systems, event chains, rival AI, migration, and Milestone 5 edge cases. Playwright drives the game in headless Chromium, checks for browser and console errors, fuzzes 100 free-text commands, covers keyboard/map/settings/statistics flows, and tests malicious player-name markup remains inert. The balance script runs 450 seeded games (30 per origin/difficulty cell) with a 120-season cap.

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
- The optional 3D map uses Three.js **r170**, MIT License. See [Three.js](https://threejs.org/) and its license in the source distribution.
- Deployment uses GitHub Actions’ Pages actions. No analytics, external APIs, credentials, or LLM service are used.

## Roadmap

- **Milestone 1 — Foundation:** twelve regions, rival houses, seasonal economy, low-poly map, diplomacy, events, and browser-local saves.
- **Milestone 2 — Crown & consequences:** RULE endgame, warfare, succession, factions, intrigue, and save migration.
- **Milestones 3–4 — Living Vale:** animated battles, portraits, sound, religion, trade/credit, artifacts, new starts/events, rival grudges/coalitions, and balance simulations.
- **Milestone 5 — Release pass:** Pages deployment, accessibility, stability/edge-case coverage, career achievements/statistics, and playstyle epilogues.
- **Future concept:** an optional LLM-lords layer is documented in [`docs/LLM_LORDS_DESIGN.md`](docs/LLM_LORDS_DESIGN.md). It is a design document only: no API integration, keys, endpoints, or executable model code. The scripted game remains the complete offline baseline.
