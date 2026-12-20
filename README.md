# Rise to the Throne

**A game of blood, bargains & broken oaths.** Rise from nothing to the crown of the Vale of Ash through political maneuvering, dynastic bargains, intrigue, siegecraft, and conquest. This is an original setting with original houses, names, and illustrated character portraits.

## Run locally

```bash
npm install
npm run serve
```

Open [http://localhost:8000](http://localhost:8000). The game runs as native browser modules without a build step. Three.js progressively enhances the interactive 3D map; the game and its battle-result visuals remain usable if the map library is offline.

## The long game

- Choose one of five origins: **Landless Knight**, **Minor Lord**, **Great House Bastard**, **Exiled Prince**, or **Merchant Lord**. Each begins with distinct skills, resources, claims, and holdings. Set the difficulty and build your house through taxes, training, feasts, diplomacy, intrigue, faith, and conquest.
- Claim the crown once you hold **100 prestige**, **70 legitimacy**, and **four regions**. The coronation opens the **RULE** phase; the crown creates new threats rather than ending the campaign. Total dominion requires all twelve regions and every rival house destroyed or sworn as a vassal.
- Wage wars with declarations, sieges, starvation, assaults, optional commander duels, and negotiated peace. The map shows house standards and siege encampment rings; battles animate advancing hosts, clashes, and casualties. War exhaustion, casualties, rebellions, rival claimants, and succession risks punish overreach.
- Lords remember betrayal. Grudges can become revenge plots; opportunistic leagues form against the strongest house, including a player who has taken the lead. Rival lords may initiate marriage offers, which can be accepted or refused.
- The High Priest leads a fourth court faction. Earn and spend **piety** for blessings, curses, and holy wars. A blessing also lends the host a temporary battle advantage. Religious events can trigger multi-season chains.
- Build guarded trade routes between regions. Prices react to famine, conflict, and events. Borrow from the Merrow Bank, manage compounded interest, and repay the balance before collectors seize gold and damage your standing. Recovered legendary artifacts provide lasting stat, military, trade, or piety effects.
- The **31 new Milestone 4 events** bring the catalogue to **85 events**, including tourney duels, plague chains, the ancient-sword quest, dragon rumors, peasant revolt, royal hunt, and factional crises. Event art cards and original SVG portraits bring lords into diplomacy, character dossiers, and incidents.
- The Chronicle builds a timeline from reign memories and major events. A three-season tutorial introduces the core loop; settings control sound and map battle speed. WebAudio provides ambient wind/strings and sword, horn, coin, and thunder cues, with a mute toggle. Keyboard shortcuts: **E** end season, **S** save, **L** load, **C** chronicle, **M** sound, **?** tutorial.

## Controls and actions

The sidebar buttons open court forms. Relevant actions require a valid target and consume one of three seasonal actions. The command box accepts examples including:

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

Select an enemy region on the map for a direct march. During the RULE phase, declare war before attacking; alternatively encircle the region and choose to wait or assault. End the season to collect income, feed armies, resolve events and sieges, age the dynasty, adjust markets, and advance rival houses.

Save/Load uses this browser’s `localStorage`. Saves migrate automatically from version 1 or 2 to version 3. Older chronicle entries are retained as timeline memories when possible.

## Tests and balance simulation

```bash
npm install
npm test
npm run simulate
```

The Node suite covers the five origins, war and siege, succession, event chains, religion and artifacts, trade and loans, AI grudges/coalitions/marriage offers, and v1/v2 save compatibility. The headless Chromium suite covers coronation and save/load, siege actions, offline battle visuals/casualties, the first three tutorial seasons, the chronicle, and v2→v3 migration while checking browser/console errors. `npm run simulate` runs 30 seeded games in each of the 15 origin/difficulty cells (450 games total), with a 120-season cap.

### Milestone 3/4 seeded balance results

The policy used the same ascent/conquest strategy across starts and difficulties; values are measured from 30 games per cell. “Crown” is the share reaching the RULE phase; “Dominion” is total-victory rate. Hard remains the intended high-risk challenge, with 27–63% total dominion across the five starts in this batch.

| Origin | Difficulty | Crown reached | Total dominion | Survived | Mean seasons | Mean regions |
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

The easier starts and difficulties usually reach dominion under this optimized policy. Hard introduces substantial attrition, especially for the Bastard and Knight; the Exiled Prince and Merchant Lord provide stronger openings, but Hard still prevents reliable victory. These figures are a reproducible policy baseline, not a prediction of human play.

- `npm run test:unit` runs the engine suite.
- `npm run test:e2e` runs the Playwright suite.
- `npm run simulate` runs the 450-game seeded balance suite.

## Milestone roadmap

- **Milestone 1 — Foundation:** twelve regions, seven rival houses, seasonal economy, terrain-aware battles, a low-poly map, diplomacy, events, and browser-local saves.
- **Milestone 2 — The Crown & the Consequences:** crown/RULE endgame, warfare, succession, factions, deep diplomacy, intrigue, and save migration.
- **Milestones 3–4 — Living Vale & Wider Realm:** map battle/siege presentation, portraits, WebAudio, responsive/tutorial/chronicle polish, religion and piety, market/trade/credit, artifacts, 31 events, new origins, grudges, coalitions, marriage offers, and the balance baseline above.
- **Next:** extend event choices and simulation policies, add tactical formation and siege interactions, deepen the family tree, and continue balancing Hard against both optimized and human play patterns.
