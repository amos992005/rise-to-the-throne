# Rise to the Throne

**A game of blood, bargains & broken oaths.** Rise from nothing to the crown of the Vale of Ash through political maneuvering, dynastic bargains, intrigue, siegecraft, and conquest. This is an original setting with original houses, names, and assets.

## Run locally

```bash
npm install
npm run serve
```

Open [http://localhost:8000](http://localhost:8000). The game runs as native browser modules without a build step. Three.js is an optional progressive enhancement for the 3D map; the strategy game remains playable if the map library is offline. System font fallbacks are included.

## The long game

- Choose the **Landless Knight**, **Minor Lord**, or **Great House Bastard** origin and set difficulty. Collect taxes, recruit, train, feast, spy, bargain, and use the command box.
- Claim the crown once you hold **100 prestige**, **70 legitimacy**, and **four regions**. The coronation opens the **RULE** phase; the crown creates new threats rather than ending the campaign.
- Survive rebellions, court factions, rival claimants, assassination attempts, and the costs of overreach. Total dominion requires all twelve regions and every rival house destroyed or sworn as a vassal. Death without an heir or deposition ends the reign.
- Wage wars with declaration, siege encampments, starvation, assault, optional commander duels, and peace terms (gold, territory, hostages, or marriage). Long wars raise exhaustion. Hire temporary mercenary companies at a price.
- Arrange dynastic marriages for legitimacy and alliances; children age and may inherit. A child ruler needs a regent. Spies uncover secrets for blackmail; fabricate claims, plot assassinations, negotiate non-aggression, demand vassalage, or legitimize the bastard’s disputed bloodline.
- The chronicle draws from **50+ serious events**, including plague, famine, succession crises, religious unrest, betrayal, and delayed event chains. Lords remember your actions. Terminal screens summarize the reign and score.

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

Select an enemy region on the map for a direct march. In the rule phase, declare war before attacking; alternatively encircle the region and choose to wait or assault. Use the seasonal **End season** control to collect income, feed armies, resolve events and sieges, age the dynasty, and advance rivals.

Save/Load uses this browser’s `localStorage`. Saves are versioned: version 1 Milestone 1 chronicles migrate on load to version 2.

## Tests and balance simulation

```bash
npm install
npm test
npm run simulate
```

The Node unit suite covers origin setup, crown eligibility/coronation, siege starvation and assault, succession/regency, vassalage, intrigue, marriage, event chains, and save compatibility. The headless Chromium suite drives the UI through a crown claim, save/reload, and siege actions while checking for page and console errors. The seeded headless balance simulation compares repeatable policies across starting origins and difficulties; its summary reports crown reach, survival, seasons, and territory held. Baseline from 30 runs per cell (120-season cap):

| Origin | Difficulty | Crown reached | Total dominion | Survived | Mean seasons | Mean dominion |
|---|---|---:|---:|---:|---:|---:|
| Knight | Easy | 100% | 97% | 97% | 21.0 | 11.9/12 |
| Knight | Normal | 97% | 93% | 93% | 28.5 | 11.7/12 |
| Knight | Hard | 97% | 50% | 50% | 42.3 | 9.8/12 |
| Minor Lord | Easy | 100% | 100% | 100% | 15.1 | 12.0/12 |
| Minor Lord | Normal | 100% | 100% | 100% | 20.3 | 12.0/12 |
| Minor Lord | Hard | 100% | 67% | 67% | 35.2 | 11.0/12 |
| Bastard | Easy | 93% | 90% | 90% | 19.0 | 11.3/12 |
| Bastard | Normal | 100% | 100% | 100% | 28.8 | 12.0/12 |
| Bastard | Hard | 100% | 40% | 40% | 45.6 | 9.5/12 |

The optimized policy reaches total dominion consistently on Easy/Normal; Hard sees materially more attrition (40–67% victories, depending on origin), with rebellions, rival claimant raids, exhaustion, and succession threats contributing to losses.

- `npm run test:unit` runs the engine suite.
- `npm run test:e2e` runs the Playwright suite.
- `npm run simulate` runs 30 policy games per origin/difficulty combination and prints a balance summary.

## Milestone 1 foundation

Twelve regions, seven rival houses, three playable origins, seasonal economy, terrain-aware battles, alliances, marriages, espionage, taxes, events, a Three.js low-poly map, a chronicle, and browser-local saves.

## Milestone 2 — The Crown & the Consequences

The crown is now a campaign threshold, not an ending. Rule-phase survival, total dominion, deep war, dynasty, vassalage, espionage, and event-chain systems are playable. Further balancing should use the simulation results as a regression baseline; later work can add richer event choices, tactical formations/sieges, more detailed family trees, and presentation polish.
