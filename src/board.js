import { REGIONS, PLAYER_HOUSE } from './data.js';

export const ORDER_TYPES = Object.freeze(['march', 'support', 'defend', 'raid', 'muster']);
export const ORDER_INFO = Object.freeze({
  march: { label: 'March', icon: '➜', hint: 'Move into an adjacent region; contest enemy hosts.' },
  support: { label: 'Support', icon: '⚑', hint: 'Bolster a friendly army or defend the named region.' },
  defend: { label: 'Defend', icon: '⬟', hint: 'Hold this ground; gain a terrain and fortification bonus.' },
  raid: { label: 'Raid', icon: '⚔', hint: 'Strike a neighboring house for coin and weaken its garrison.' },
  muster: { label: 'Muster', icon: '♟', hint: 'Spend 28 gold to raise 40 infantry at this holding.' }
});
export const INFLUENCE_TRACKS = Object.freeze([
  { id: 'throne', name: 'Throne', symbol: '♜', effect: 'Sets first initiative; breaks equal bids.' },
  { id: 'raven', name: 'Raven', symbol: '✉', effect: 'Improves scouting and raid initiative.' },
  { id: 'sword', name: 'Sword', symbol: '⚔', effect: 'Strengthens battle initiative and ties.' }
]);

const regionById = id => REGIONS.find(region => region.id === id);
const houseFor = (game, id) => id === PLAYER_HOUSE ? null : game.houses.find(house => house.id === id);
const troopCount = army => Math.max(0, Number(army.infantry) || 0) + Math.max(0, Number(army.knights) || 0) * 2 + Math.max(0, Number(army.ships) || 0);
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

export function adjacentRegions(regionId) {
  const origin = regionById(regionId);
  if (!origin) return [];
  return REGIONS.filter(region => region.id !== regionId)
    .map(region => ({ id: region.id, distance: Math.hypot(region.x - origin.x, region.z - origin.z) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 4).map(item => item.id);
}

function makeBoard(game) {
  const scores = Object.fromEntries([PLAYER_HOUSE, ...game.houses.map(house => house.id)].map(id => [id, 0]));
  return {
    round: game.turn || 0, status: 'planning', revealedAt: null, armies: [], orders: {}, lastResolution: [],
    influence: {
      tracks: Object.fromEntries(INFLUENCE_TRACKS.map(track => [track.id, { ...track, scores: { ...scores } }])),
      powerTokens: Object.fromEntries(Object.keys(scores).map(id => [id, id === PLAYER_HOUSE ? 6 : 4])),
      lastBidRound: -1, bids: []
    }, selectedArmy: null
  };
}

/** Reconcile the map's visible units with the legacy strategic army totals. */
export function syncBoardForces(game) {
  if (!game.board) game.board = makeBoard(game);
  const previous = new Map((game.board.armies || []).map(army => [army.id, army]));
  const owners = [PLAYER_HOUSE, ...game.houses.filter(house => house.status !== 'destroyed').map(house => house.id)];
  const armies = [];
  for (const owner of owners) {
    const holdings = game.regions.filter(region => region.owner === owner);
    let stations = holdings.map(region => region.id);
    if (owner === PLAYER_HOUSE && !stations.length) stations = ['grayhaven'];
    if (!stations.length) continue;
    const house = houseFor(game, owner);
    const total = Math.max(0, Math.round(owner === PLAYER_HOUSE ? game.player.army : house?.army || 0));
    const baseline = Math.floor(total / stations.length), remainder = total % stations.length;
    stations.forEach((regionId, index) => {
      const id = `${owner}@${regionId}`;
      const old = previous.get(id);
      const infantry = Math.max(0, baseline + (index < remainder ? 1 : 0));
      const terrainRegion = regionById(regionId);
      armies.push({
        id, owner, region: regionId, infantry,
        knights: Math.floor(infantry * (owner === PLAYER_HOUSE ? .08 : .07)),
        ships: terrainRegion?.terrain === 'Coastal' ? Math.floor(infantry * .025) : 0,
        commander: old?.commander || (owner === PLAYER_HOUSE ? game.name : house?.lord || owner),
        supplied: true, exhausted: false
      });
    });
  }
  game.board.armies = armies;
  for (const armyId of Object.keys(game.board.orders || {})) if (!armies.some(army => army.id === armyId)) delete game.board.orders[armyId];
  if (game.board.selectedArmy && !armies.some(army => army.id === game.board.selectedArmy)) game.board.selectedArmy = null;
  return game.board.armies;
}

export function ensureBoard(game) {
  if (!game.board || !game.board.influence || !game.board.armies) game.board = makeBoard(game);
  const expected = [PLAYER_HOUSE, ...game.houses.map(house => house.id)];
  game.board.influence.tracks ||= {};
  for (const track of INFLUENCE_TRACKS) {
    game.board.influence.tracks[track.id] ||= { ...track, scores: {} };
    const scores = game.board.influence.tracks[track.id].scores ||= {};
    for (const owner of expected) scores[owner] ??= 0;
  }
  game.board.influence.powerTokens ||= {};
  for (const owner of expected) game.board.influence.powerTokens[owner] ??= owner === PLAYER_HOUSE ? 6 : 4;
  game.board.orders ||= {};
  game.board.lastResolution ||= [];
  game.board.status ||= 'planning';
  if (!game.board.armies.length) syncBoardForces(game);
  return game.board;
}

export function assignArmyOrder(game, armyId, type, targetRegion = null, commander = 'standard') {
  const board = ensureBoard(game);
  if (board.status !== 'planning') return { ok: false, message: 'Orders are sealed after the reveal.' };
  const army = board.armies.find(unit => unit.id === armyId && unit.owner === PLAYER_HOUSE);
  if (!army) return { ok: false, message: 'Select one of your armies on the map.' };
  if (!ORDER_TYPES.includes(type)) return { ok: false, message: 'Choose a valid secret order.' };
  const target = targetRegion || army.region;
  if (['march', 'support', 'raid'].includes(type)) {
    if (!REGIONS.some(region => region.id === target)) return { ok: false, message: 'Choose a known region.' };
    if (type !== 'support' && !adjacentRegions(army.region).includes(target)) return { ok: false, message: 'That target is beyond this army’s neighboring regions.' };
    if (type === 'support' && target !== army.region && !adjacentRegions(army.region).includes(target)) return { ok: false, message: 'Support can reach this holding or a neighboring region only.' };
    if (type === 'support' && target !== army.region && !board.armies.some(unit => unit.owner === PLAYER_HOUSE && unit.region === target)) return { ok: false, message: 'Support requires a friendly army at the target holding.' };
  }
  board.orders[armyId] = { armyId, owner: PLAYER_HOUSE, type, targetRegion: target, commander: ['standard', 'vanguard', 'fox'].includes(commander) ? commander : 'standard', faceDown: true };
  return { ok: true, message: `${ORDER_INFO[type].label} order sealed face-down.` };
}

export function bidInfluence(game, trackId, amount = 1) {
  const board = ensureBoard(game), influence = board.influence;
  if (!INFLUENCE_TRACKS.some(track => track.id === trackId)) return { ok: false, message: 'Choose a valid influence track.' };
  if ((game.turn + 1) % 4 !== 0) return { ok: false, message: 'Influence bidding opens every fourth season.' };
  if (influence.lastBidRound === game.turn) return { ok: false, message: 'This season’s influence bids are already sealed.' };
  const bid = clamp(Math.floor(Number(amount) || 0), 1, 3), tokens = influence.powerTokens[PLAYER_HOUSE] || 0;
  if (tokens < bid) return { ok: false, message: 'Not enough power tokens remain for that bid.' };
  influence.powerTokens[PLAYER_HOUSE] -= bid;
  influence.tracks[trackId].scores[PLAYER_HOUSE] += bid;
  influence.bids.push({ owner: PLAYER_HOUSE, track: trackId, amount: bid, round: game.turn + 1 });
  return { ok: true, message: `Bid ${bid} power ${trackId.toUpperCase()} influence.` };
}

function initiativeScore(board, owner) {
  const tracks = board.influence.tracks;
  return (tracks.throne.scores[owner] || 0) * 3 + (tracks.raven.scores[owner] || 0) + (tracks.sword.scores[owner] || 0) * 2;
}
function commanderFor(game, owner, card) {
  const house = houseFor(game, owner);
  const trait = house?.trait || 'steadfast';
  const label = card === 'vanguard' ? 'The Vanguard' : card === 'fox' ? 'The Fox’s Feint' : (house?.lord || game.name || 'House Commander');
  const bonus = card === 'vanguard' ? 1.18 : card === 'fox' ? 1.14 : trait === 'cunning' ? 1.08 : trait === 'honorable' ? 1.04 : 1;
  return { label, trait, bonus, ability: card === 'vanguard' ? 'First charge: +18% strength' : card === 'fox' ? 'False retreat: +14% strength, fewer losses' : `${trait[0].toUpperCase()}${trait.slice(1)} command` };
}
function setOwner(game, regionId, owner) {
  const region = game.regions.find(item => item.id === regionId);
  if (!region) return;
  const former = region.owner;
  if (former !== PLAYER_HOUSE) {
    const oldHouse = game.houses.find(house => house.id === former);
    if (oldHouse) oldHouse.regions = oldHouse.regions.filter(id => id !== regionId);
  }
  region.owner = owner;
  region.liege = null;
  if (owner === PLAYER_HOUSE) {
    const house = game.houses.find(item => item.id === former);
    if (house) { house.regions = house.regions.filter(id => id !== regionId); if (!house.regions.length) house.status = 'destroyed'; }
    game.player.prestige += 8;
    game.conquests = (game.conquests || 0) + 1;
  } else {
    const nextHouse = game.houses.find(house => house.id === owner);
    if (nextHouse && !nextHouse.regions.includes(regionId)) nextHouse.regions.push(regionId);
  }
}
function emitBattle(game, attacker, defender, target, strengthA, strengthD, order) {
  const region = game.regions.find(item => item.id === target), regionFactor = region?.terrain === 'Mountains' ? 1.2 : region?.terrain === 'Marsh' ? 1.14 : region?.terrain === 'Hills' ? 1.08 : 1;
  const cardA = commanderFor(game, attacker.owner, order?.commander || 'standard');
  const defenderOrder = game.board.orders[defender.id];
  const cardD = commanderFor(game, defender.owner, defenderOrder?.commander || 'standard');
  const defendBonus = defenderOrder?.type === 'defend' ? regionFactor * 1.24 : 1;
  const supportA = Object.values(game.board.orders).filter(item => item.type === 'support' && item.owner === attacker.owner && item.targetRegion === target).length * .15;
  const supportD = Object.values(game.board.orders).filter(item => item.type === 'support' && item.owner === defender.owner && item.targetRegion === target).length * .15;
  const totalA = strengthA * cardA.bonus * (1 + supportA);
  const totalD = strengthD * cardD.bonus * defendBonus * (1 + supportD);
  const win = totalA > totalD || (totalA === totalD && initiativeScore(game.board, attacker.owner) > initiativeScore(game.board, defender.owner));
  const attackerLoss = Math.min(attacker.infantry, Math.ceil(attacker.infantry * (win ? (order?.commander === 'fox' ? .08 : .14) : .34)));
  const defenderLoss = Math.min(defender.infantry, Math.ceil(defender.infantry * (win ? .42 : .16)));
  attacker.infantry = Math.max(0, attacker.infantry - attackerLoss);
  defender.infantry = Math.max(0, defender.infantry - defenderLoss);
  attacker.knights = Math.max(0, attacker.knights - Math.floor(attacker.knights * (win ? .12 : .28)));
  defender.knights = Math.max(0, defender.knights - Math.floor(defender.knights * (win ? .34 : .12)));
  const battle = {
    from: attacker.region, to: target, win, attacker: attacker.owner, defender: defender.owner,
    attackerLoss, defenderLoss, attackerCount: troopCount(attacker), defenderCount: troopCount(defender),
    commander: cardA, opposingCommander: cardD, kind: 'board-battle', turn: game.turn,
    text: `${cardA.label} meets ${cardD.label} at ${region?.name || target}. ${win ? 'The defenders retreat; the field is yours.' : 'The attack is broken; your host falls back.'}`
  };
  game.board.lastResolution.push({ type: 'battle', ...battle });
  game.lastBattle = battle;
  game.battleRecords ||= [];
  game.battleRecords.push(battle);
  game.history.unshift({ text: battle.text, kind: 'battle', turn: game.turn });
  if (win) {
    attacker.region = target;
    setOwner(game, target, attacker.owner);
  } else attacker.region = order?.origin || attacker.region;
  if (attacker.owner === PLAYER_HOUSE) game.player.army = Math.max(0, game.player.army - attackerLoss);
  else { const house = houseFor(game, attacker.owner); if (house) house.army = Math.max(0, house.army - attackerLoss); }
  if (defender.owner === PLAYER_HOUSE) game.player.army = Math.max(0, game.player.army - defenderLoss);
  else { const house = houseFor(game, defender.owner); if (house) house.army = Math.max(0, house.army - defenderLoss); }
  return battle;
}
function aiOrder(game, army) {
  const region = game.regions.find(item => item.id === army.region), rivals = adjacentRegions(army.region).map(id => game.regions.find(item => item.id === id)).filter(Boolean);
  const enemy = rivals.filter(item => item.owner !== army.owner).sort((a, b) => a.fort - b.fort)[0];
  const house = houseFor(game, army.owner), trait = house?.trait || 'cunning';
  if (trait === 'cowardly') return { type: 'defend', targetRegion: army.region, commander: 'standard' };
  if (trait === 'greedy' && (house?.gold || 0) >= 28 && Math.random() < .52) return { type: 'muster', targetRegion: army.region, commander: 'standard' };
  if (trait === 'honorable' && Math.random() < .36) return { type: 'defend', targetRegion: army.region, commander: 'standard' };
  if (enemy && troopCount(army) > 110 && (trait === 'vengeful' || trait === 'proud' || Math.random() < .48)) return { type: trait === 'cunning' ? 'raid' : 'march', targetRegion: enemy.id, commander: trait === 'cunning' ? 'fox' : 'vanguard' };
  if (trait === 'cunning' && enemy && Math.random() < .38) return { type: 'raid', targetRegion: enemy.id, commander: 'fox' };
  if (region?.owner === army.owner && troopCount(army) < 140) return { type: 'muster', targetRegion: army.region, commander: 'standard' };
  return { type: 'support', targetRegion: army.region, commander: 'standard' };
}

export function revealOrders(game) {
  const board = ensureBoard(game);
  if (board.status === 'revealed') return { ok: true, orders: board.revealedOrders || [] };
  for (const army of board.armies) {
    if (!board.orders[army.id]) {
      const order = army.owner === PLAYER_HOUSE ? { type: 'defend', targetRegion: army.region, commander: 'standard' } : aiOrder(game, army);
      board.orders[army.id] = { armyId: army.id, owner: army.owner, ...order, origin: army.region, faceDown: army.owner === PLAYER_HOUSE };
    } else board.orders[army.id].origin = army.region;
  }
  board.status = 'revealed';
  board.revealedAt = game.turn;
  board.revealedOrders = Object.values(board.orders).map(order => ({ ...order, faceDown: false }));
  board.lastResolution = [{ type: 'reveal', text: 'Every sealed order is revealed together.' }];
  return { ok: true, orders: board.revealedOrders };
}

function resolveMarch(game, army, order) {
  const target = game.regions.find(region => region.id === order.targetRegion);
  if (!target || !adjacentRegions(army.region).includes(target.id)) return;
  const enemies = game.board.armies.filter(unit => unit.region === target.id && unit.owner !== army.owner);
  if (!enemies.length) {
    army.region = target.id;
    if (target.owner !== army.owner) setOwner(game, target.id, army.owner);
    game.board.lastResolution.push({ type: 'march', owner: army.owner, from: order.origin, to: target.id, text: `${army.owner} marches into ${target.name}.` });
    return;
  }
  const defender = enemies.sort((a, b) => troopCount(b) - troopCount(a))[0];
  emitBattle(game, army, defender, target.id, troopCount(army), troopCount(defender), order);
}

export function resolveOrders(game) {
  const board = ensureBoard(game);
  if (board.status !== 'revealed') revealOrders(game);
  const nextRound = game.turn + 1;
  const influence = board.influence;
  if (nextRound % 2 === 0) for (const owner of Object.keys(influence.powerTokens)) influence.powerTokens[owner] = Math.min(8, (influence.powerTokens[owner] || 0) + 1);
  if (nextRound % 4 === 0 && influence.lastBidRound !== nextRound) {
    for (const house of game.houses.filter(item => item.status !== 'destroyed')) {
      const amount = (house.trait === 'proud' ? 2 : 1);
      if (influence.powerTokens[house.id] >= amount) {
        const preferred = house.trait === 'cunning' ? 'raven' : house.trait === 'honorable' ? 'throne' : 'sword';
        influence.powerTokens[house.id] -= amount;
        influence.tracks[preferred].scores[house.id] += amount;
        influence.bids.push({ owner: house.id, track: preferred, amount, round: nextRound });
      }
    }
    influence.lastBidRound = nextRound;
  }
  const orders = Object.values(board.orders);
  const initiative = [...new Set(orders.map(order => order.owner))].sort((a, b) => initiativeScore(board, b) - initiativeScore(board, a) || a.localeCompare(b));
  const rank = new Map(initiative.map((owner, index) => [owner, index]));
  orders.sort((a, b) => (rank.get(a.owner) ?? 99) - (rank.get(b.owner) ?? 99) || a.armyId.localeCompare(b.armyId));
  for (const order of orders.filter(item => item.type === 'support')) {
    const unit = board.armies.find(army => army.id === order.armyId);
    if (unit) unit.supported = order.targetRegion;
  }
  for (const order of orders) {
    const army = board.armies.find(unit => unit.id === order.armyId);
    if (!army || army.infantry <= 0) continue;
    const unitHouse = houseFor(game, army.owner);
    switch (order.type) {
      case 'march': resolveMarch(game, army, order); break;
      case 'support': board.lastResolution.push({ type: 'support', owner: army.owner, to: order.targetRegion, text: `${army.owner} supports ${order.targetRegion}.` }); break;
      case 'defend': army.defended = true; board.lastResolution.push({ type: 'defend', owner: army.owner, to: army.region, text: `${army.owner} fortifies ${army.region}.` }); break;
      case 'raid': {
        const target = game.regions.find(region => region.id === order.targetRegion), victim = houseFor(game, target?.owner);
        if (target && victim && target.owner !== army.owner) {
          const haul = Math.min(victim.gold, 18 + Math.floor(troopCount(army) / 20));
          victim.gold -= haul;
          if (army.owner === PLAYER_HOUSE) game.player.gold += haul;
          else { const treasury = houseFor(game, army.owner); if (treasury) treasury.gold += haul; }
          game.board.lastResolution.push({ type: 'raid', owner: army.owner, to: target.id, haul, text: `${army.owner} raids ${target.name}; ${haul} gold is taken.` });
        }
        break;
      }
      case 'muster': {
        const price = army.owner === PLAYER_HOUSE ? game.player.gold : unitHouse?.gold || 0;
        if (price >= 28) {
          if (army.owner === PLAYER_HOUSE) game.player.gold -= 28; else unitHouse.gold -= 28;
          army.infantry += 40;
          if (army.owner === PLAYER_HOUSE) game.player.army += 40; else if (unitHouse) unitHouse.army += 40;
          board.lastResolution.push({ type: 'muster', owner: army.owner, to: army.region, text: `${army.owner} musters 40 infantry at ${army.region}.` });
        }
        break;
      }
    }
    delete army.supported;
    delete army.defended;
  }
  for (const army of board.armies) {
    const order = board.orders[army.id];
    if (order?.type === 'support') {
      const to = order.targetRegion;
      if (!game.board.armies.some(unit => unit.owner === army.owner && unit.region === to)) army.region = to;
    }
  }
  board.lastResolution = [...board.lastResolution];
  game.board.lastResolution = board.lastResolution;
  game.board.round = nextRound;
  game.board.status = 'planning';
  game.board.orders = {};
  game.board.revealedOrders = [];
  game.board.revealedAt = null;
  syncBoardForces(game);
  return game.board.lastResolution;
}

export function bidPreview(game) {
  const board = ensureBoard(game);
  return INFLUENCE_TRACKS.map(track => ({ ...track, score: board.influence.tracks[track.id].scores[PLAYER_HOUSE] || 0, tokens: board.influence.powerTokens[PLAYER_HOUSE] || 0 }));
}

export function orderInitiative(game) {
  const board = ensureBoard(game);
  return [...game.houses, { id: PLAYER_HOUSE }].map(house => ({ house: house.id, score: initiativeScore(board, house.id) })).sort((a, b) => b.score - a.score);
}
