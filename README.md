# Rise to the Throne

**A game of blood, bargains & broken oaths.** Rise from nothing to the crown of the Vale of Ash through political maneuvering, uneasy alliances, betrayal, and conquest. This is an original, gritty medieval-inspired setting with original houses, names, and assets. The crown and endgame are intentionally reserved for Milestone 2.

## Run locally

This is a small, dependency-free web app. Use a local HTTP server (ES modules do not reliably work from `file://`):

```bash
cd rise-to-the-throne
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). Alternatively, with Node.js installed, run `npm run serve`. Three.js is loaded from jsDelivr at runtime for the 3D map, so an internet connection is needed for the map; the strategy interface and simulation run locally in the browser. Google Fonts are progressive enhancements; system serif/sans-serif fallbacks are provided.

## Controls

- Choose one of three origins: **Landless Knight**, **Minor Lord**, or **Great House Bastard**. Set your ruler's name and difficulty before entering the realm.
- Select regions on the 3D map to inspect their terrain, owner, income, recruitment, and approximate garrison. Drag to orbit, scroll to zoom, and use the compass button to reset the view.
- Spend up to **three actions per season** using the action buttons: recruit troops, raise/lower taxes, attack, propose an alliance, propose marriage, send a spy, hold a feast, or train a skill.
- The command box accepts keyword commands, for example: `recruit 200 men`, `attack Thornfield`, `propose alliance to House Rook`, `propose marriage to House Holt`, `raise taxes`, `send spy to House Sable`, `break alliance with House Rook`, `hold feast`, and `train diplomacy`.
- Choose **End season** to collect income, pay army upkeep, encounter a random event, and let rival houses act. Seasons cycle Spring → Summer → Autumn → Winter.
- Click a great house in the sidebar to inspect its personality, relations, and remembered dealings. Intelligence from spies expires after three seasons.
- Save and Load use this browser's `localStorage`; saves are local to the browser and device.

## Milestone 1 features

- Twelve regions with terrain, income, recruitment, owners, stylized low-poly Three.js terrain, castle markers, colored house banners, and orbit/zoom interaction.
- Seven rival houses, each with a lord, one of six personality traits, army, treasury, relations toward the player and other houses, alliances, war state, and a memory log of player actions.
- Three distinct character origins with different ages, skills, gold, armies, prestige, legitimacy, starting territory/claims, and political standing.
- Seasonal economy, army upkeep, events, rival recruitment, diplomacy, raids and declarations of war; player actions with costs and outcomes.
- Army-size, terrain, Martial, morale variance, and alliance-support battle resolution; casualties, region conquest, battle reports, and a chance of wounds.
- Betraying an ally breaks the pact, damages prestige and legitimacy, and is remembered by all rival lords. Alliance proposals, marriages, espionage, feasts, taxes, and skill growth.
- Easy/Normal/Hard difficulty affects realm income and rival aggression. Prestige/legitimacy crown thresholds are shown as a roadmap indicator. Fatal wounds end the current story; full victory/endgame is deferred.
- Modular code (`src/data.js`, `src/engine.js`, `src/map.js`, `src/main.js`) separates world data, simulation, map rendering, and interface.

## Tests

```bash
npm install
npx playwright install chromium
npm test
```

The Node suite exercises all three origins, seasonal progression, a battle and conquest, command parsing, action limits, betrayal consequences, and save/load round-tripping. The headless Chromium suite walks through all three character origins, several seasons, recruitment, a battle, save/load, and checks for browser JavaScript/console errors. `npm run test:unit` and `npm run test:e2e` can be run separately. Playwright is a development-only dependency; the game has no runtime npm dependencies or build step.

## Roadmap

### Milestone 2 — The Crown & the Consequences

- Turn the prestige/legitimacy thresholds into a complete succession and endgame system: claim validation, coronation, rival claimants, victory/defeat branches, and an epilogue.
- Add deeper diplomacy (marriage houses and heirs, treaties, favors, hostages, council negotiations), more meaningful rival wars, sieges, and peace terms.
- Expand long-run replayability with a larger event deck, character death/succession, persistent traits and relationships, procedural starts/seeds, and scenario-specific objectives.
- Add combat formation/commander choices, retreat, siege progress, supply lines, and richer tactical battle reports.
- Improve accessibility and UX with event choice panels, clearer army/treasury breakdowns, keyboard navigation, and a compact mobile map mode.
- Add end-to-end browser tests and a hosted deployment workflow once a repository/CI destination is available.
