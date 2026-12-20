import { createGame, act, advanceSeason, ownedRegions, crownEligibility, calculateScore } from '../src/engine.js';
import { TERRAIN } from '../src/data.js';

function randomFrom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
function expectedDefense(game, region) {
  const house = game.houses.find(h => h.id === region.owner);
  if (!house) return 100;
  return Math.max(50, house.army / Math.max(1, house.regions.length)) * (TERRAIN[region.terrain]?.defense || 1) * (1 + (region.fort || 0) * .14);
}
function bestTarget(game) {
  return game.regions.filter(r => r.owner !== game.player.house && !r.liege)
    .sort((a, b) => expectedDefense(game, a) - expectedDefense(game, b))[0];
}
function policy(game) {
  const p = game.player;
  if (game.phase === 'ASCENT') {
    if (crownEligibility(game).eligible) return ['claim_crown', {}];
    const target = bestTarget(game);
    if (!game.dynasty.spouse && p.gold >= 35) return ['marriage', { house: game.houses.find(h => h.id !== target?.owner && h.status === 'independent')?.id }];
    if (ownedRegions(game).length < 4 && target) {
      const need = expectedDefense(game, target) * 1.35 / (1 + p.stats.martial * .035);
      if (p.army < need) {
        if (p.gold >= 20) return ['recruit', { amount: Math.min(600, Math.floor(p.gold / .38 / 50) * 50) }];
        if (p.legitimacy > 14) return ['tax', { level: 'raise' }];
      } else return ['attack', { region: target.id }];
    }
    if (p.legitimacy < 70 && p.gold >= 18) return ['tax', { level: 'lower' }];
    if (p.prestige < 100 && p.gold >= 35) return ['feast', {}];
    if (p.gold < 35 && p.legitimacy > 12) return ['tax', { level: 'raise' }];
    if (target && p.army >= 60) return ['attack', { region: target.id }];
    if (p.gold >= 20) return ['recruit', { amount: Math.min(600, Math.max(50, Math.floor(p.gold / .38 / 50) * 50)) }];
    return null;
  }
  const unheld = bestTarget(game);
  if (unheld) {
    const house = game.houses.find(h => h.id === unheld.owner);
    if (house && house.status === 'independent' && !p.wars.includes(house.id)) return ['declare_war', { house: house.id }];
    const need = expectedDefense(game, unheld) * 1.25 / (1 + p.stats.martial * .035);
    if (p.army >= Math.max(60, need)) return ['attack', { region: unheld.id }];
    if (p.gold >= 20) return ['recruit', { amount: Math.min(600, Math.max(50, Math.floor(p.gold / .38 / 50) * 50)) }];
    if (p.legitimacy > 12) return ['tax', { level: 'raise' }];
  }
  const vassal = game.houses.find(h => h.status === 'independent' && h.regions.some(id => game.regions.find(r => r.id === id)?.liege !== game.player.house));
  if (vassal) {
    if (!p.wars.includes(vassal.id)) return ['declare_war', { house: vassal.id }];
    if (p.army > vassal.army * 1.35) return ['tribute', { house: vassal.id }];
    if (p.gold >= 20) return ['recruit', { amount: Math.min(600, Math.max(50, Math.floor(p.gold / .38 / 50) * 50)) }];
  }
  if (p.legitimacy < 45 && p.gold >= 18) return ['tax', { level: 'lower' }];
  if (p.gold < 50 && p.legitimacy > 18) return ['tax', { level: 'raise' }];
  return null;
}
function run(seed, scenario, difficulty, maxTurns = 120) {
  const oldRandom = Math.random;
  Math.random = randomFrom(seed);
  try {
    const game = createGame(`Ruler ${seed}`, scenario, difficulty, seed);
    for (let season = 0; season < maxTurns && !game.gameOver; season++) {
      for (let action = 0; action < 3 && !game.gameOver; action++) {
        const move = policy(game);
        if (!move) break;
        const result = act(game, move[0], move[1]);
        if (!result.ok) break;
      }
      if (!game.gameOver) advanceSeason(game);
    }
    return { outcome: game.outcome || (game.phase === 'RULE' ? 'reigning' : 'ascent'), phase: game.phase, turns: game.turn, regions: ownedRegions(game).length, dominion: game.regions.filter(r => r.owner === game.player.house || r.liege === game.player.house).length, score: calculateScore(game), alive: game.player.alive, year: game.year };
  } finally { Math.random = oldRandom; }
}

const starts = ['knight', 'lord', 'bastard', 'exiled', 'merchant'];
const difficulties = ['easy', 'normal', 'hard'];
const rounds = Number(process.env.SIM_ROUNDS || 30);
console.log(`Rise to the Throne · seeded policy simulation (${rounds} runs per start/difficulty, 120-season cap)`);
console.log('Start     Difficulty  Crown%  Victory%  Alive%  Avg turns  Avg regions  Avg score');
for (const scenario of starts) for (const difficulty of difficulties) {
  const rows = Array.from({ length: rounds }, (_, i) => run(20261220 + i * 7919 + starts.indexOf(scenario) * 97 + difficulties.indexOf(difficulty) * 13, scenario, difficulty));
  const pct = predicate => `${Math.round(rows.filter(predicate).length / rounds * 100)}%`.padStart(5);
  const avg = selector => (rows.reduce((sum, row) => sum + selector(row), 0) / rounds).toFixed(1).padStart(9);
  const crowns = rows.filter(r => r.phase === 'RULE' || r.outcome === 'victory').length;
  console.log(`${scenario.padEnd(9)} ${difficulty.padEnd(10)} ${String(Math.round(crowns / rounds * 100) + '%').padStart(6)} ${pct(r => r.outcome === 'victory').padStart(8)} ${pct(r => r.alive).padStart(7)} ${avg(r => r.turns)} ${avg(r => r.dominion)} ${avg(r => r.score)}`);
}
