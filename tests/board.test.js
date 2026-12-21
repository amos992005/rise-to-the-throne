import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, queueBoardOrder, revealBoardOrders, advanceSeason, placeInfluenceBid, saveGame, loadGame } from '../src/engine.js';

const store=new Map();
globalThis.localStorage={getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value),removeItem:key=>store.delete(key)};

test('secret order planning seals one order per selected army and reveals the whole Vale together',()=>{
 const game=createGame('Alys','lord','normal',11),army=game.board.armies.find(unit=>unit.owner===game.player.house);
 const order=queueBoardOrder(game,army.id,'march','thornfield','vanguard');assert.equal(order.ok,true);assert.equal(game.board.status,'planning');assert.equal(game.board.orders[army.id].faceDown,true);
 const reveal=revealBoardOrders(game);assert.equal(game.board.status,'revealed');assert.ok(reveal.orders.length>=game.houses.length);assert.ok(reveal.orders.every(item=>item.faceDown===false));assert.ok(reveal.orders.some(item=>item.owner!==game.player.house),'rival lords should commit their own orders');assert.equal(queueBoardOrder(game,army.id,'raid','thornfield').ok,false);
});

test('sealed orders resolve in influence initiative with commander cards, casualties, retreat or conquest',()=>{
 const game=createGame('Alys','lord','easy',12);game.player.army=6500;
 const own=game.board.armies.find(unit=>unit.owner===game.player.house),rival=game.board.armies.find(unit=>unit.owner==='House Merrow'&&unit.region==='thornfield');
 assert.ok(own);assert.ok(rival);game.board.armies=[own,rival];own.infantry=6500;game.board.orders[rival.id]={armyId:rival.id,owner:rival.owner,type:'defend',targetRegion:'thornfield',origin:'thornfield',commander:'standard',faceDown:true};
 assert.equal(queueBoardOrder(game,own.id,'march','thornfield','vanguard').ok,true);revealBoardOrders(game);const oldOwner=game.regions.find(region=>region.id==='thornfield').owner;
 advanceSeason(game);const battle=game.battleRecords.find(record=>record.kind==='board-battle');assert.ok(battle,'battle should resolve during the reveal');assert.equal(battle.to,'thornfield');assert.equal(battle.commander.label,'The Vanguard');assert.match(battle.commander.ability,/\+18%/);assert.ok(battle.attackerLoss>0);assert.ok(battle.defenderLoss>0);assert.equal(game.regions.find(region=>region.id==='thornfield').owner,game.player.house);assert.equal(game.board.status,'planning');assert.equal(game.board.orders[own.id],undefined);assert.ok(game.board.lastResolution.some(item=>item.type==='battle'));assert.notEqual(game.regions.find(region=>region.id==='thornfield').owner,oldOwner);
});

test('a failed March retreats to its origin and leaves the defending banner in place',()=>{
 const game=createGame('Alys','lord','normal',15),own=game.board.armies.find(unit=>unit.owner===game.player.house),rival=game.board.armies.find(unit=>unit.owner==='House Merrow'&&unit.region==='thornfield');
 game.player.army=100;game.board.armies=[own,rival];own.infantry=100;rival.infantry=1600;
 game.board.orders[rival.id]={armyId:rival.id,owner:rival.owner,type:'defend',targetRegion:'thornfield',origin:'thornfield',commander:'standard',faceDown:true};
 queueBoardOrder(game,own.id,'march','thornfield','standard');revealBoardOrders(game);advanceSeason(game);
 const battle=game.board.lastResolution.find(record=>record.type==='battle');assert.equal(battle.win,false);assert.equal(battle.from,'grayhaven');assert.equal(game.regions.find(region=>region.id==='thornfield').owner,'House Merrow');assert.ok(game.board.armies.some(unit=>unit.owner===game.player.house&&unit.region==='grayhaven'));
});

test('influence bids consume finite power tokens only in the scheduled fourth-season window',()=>{
 const game=createGame('Alys','lord','normal',13);assert.equal(placeInfluenceBid(game,'throne',1).ok,false);game.turn=3;const tokens=game.board.influence.powerTokens[game.player.house];assert.equal(placeInfluenceBid(game,'raven',2).ok,true);assert.equal(game.board.influence.powerTokens[game.player.house],tokens-2);assert.equal(game.board.influence.tracks.raven.scores[game.player.house],2);assert.equal(placeInfluenceBid(game,'unknown',1).ok,false);
});

test('version three saves migrate with all twelve land cells, units, secret-order fields and influence tracks',()=>{
 const game=createGame('Mara','merchant','normal',14);game.version=3;delete game.board;saveGame(game);const migrated=loadGame();assert.equal(migrated.version,4);assert.equal(migrated.board.status,'planning');assert.equal(migrated.board.armies.length>0,true);assert.equal(migrated.board.influence.powerTokens[game.player.house],6);assert.equal(migrated.regions.length,12);
});
