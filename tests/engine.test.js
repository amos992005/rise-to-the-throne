import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,advanceSeason,commandToAction,saveGame,loadGame,ownedRegions} from '../src/engine.js';
import {SCENARIOS} from '../src/data.js';
const memoryStore=new Map();globalThis.localStorage={setItem:(k,v)=>memoryStore.set(k,v),getItem:k=>memoryStore.get(k)||null};

test('all three origins create complete, distinct characters',()=>{
 for(const key of Object.keys(SCENARIOS)){const g=createGame('Mara',key,'normal',42);assert.equal(g.name,'Mara');assert.equal(g.houses.length,7);assert.equal(g.regions.length,12);assert.equal(g.player.stats.martial,SCENARIOS[key].stats.martial);assert.equal(g.actionsLeft,3);assert.equal(g.player.age,SCENARIOS[key].age);}
 assert.equal(ownedRegions(createGame('Mara','lord')).length,1);
});
test('season loop advances, pays income, triggers rival actions and refreshes action points',()=>{
 const g=createGame('Mara','lord','easy');g.player.gold=400;act(g,'train',{stat:'martial'});assert.equal(g.actionsLeft,2);const before=g.player.gold;advanceSeason(g);assert.equal(g.actionsLeft,3);assert.equal(g.player.gold>before-30,true);assert.equal(g.turn,1);assert.equal(g.season,1);assert.ok(g.history.some(x=>x.turn===1&&x.kind==='event'));
 for(let i=0;i<8;i++)advanceSeason(g);assert.equal(g.turn,9);assert.equal(g.year,3);
});
test('attack resolves a battle, inflicts casualties and can claim a region',()=>{
 const g=createGame('Mara','lord');g.player.army=5000;g.player.stats.martial=20;const target=g.regions.find(r=>r.owner!=='House Veyne');const oldArmy=g.player.army;const result=act(g,'attack',{region:target.id});assert.equal(result.ok,true);assert.ok(g.player.army<oldArmy);assert.ok(g.history.some(x=>x.kind==='battle'));assert.ok(g.regions.some(r=>r.owner==='House Veyne'));
});
test('commands parse supported player intents',()=>{
 const g=createGame();for(const line of ['recruit 200 men','raise taxes','lower taxes','attack the Riverlands','propose alliance to House Rook','propose marriage to House Holt','send spy to House Sable','break alliance with House Rook','hold feast','train diplomacy'])assert.ok(commandToAction(line,g),`failed: ${line}`);
});
test('save/load round-trips the whole chronicle',()=>{
 const g=createGame('Mara','bastard','hard');g.player.gold=777;saveGame(g);const restored=loadGame();assert.equal(restored.name,'Mara');assert.equal(restored.difficulty,'hard');assert.equal(restored.player.gold,777);assert.equal(restored.houses.length,7);
});
test('actions are limited to three each season',()=>{const g=createGame('Mara','lord');for(let i=0;i<3;i++)assert.equal(act(g,'feast').ok,true);assert.equal(act(g,'feast').ok,false);advanceSeason(g);assert.equal(g.actionsLeft,3);});
test('allies remember betrayal and incur legitimacy and prestige penalties',()=>{
 const g=createGame('Mara','lord');const target=g.regions.find(r=>r.owner==='House Merrow');g.alliances.push('House Merrow');g.player.army=9000;g.player.prestige=70;g.player.legitimacy=70;const result=act(g,'attack',{region:target.id});assert.equal(result.ok,true);assert.equal(g.alliances.includes('House Merrow'),false);assert.ok(g.player.prestige<70);assert.ok(g.player.legitimacy<70);assert.ok(g.houses.every(h=>h.memory.some(m=>m.action.includes('Betrayed'))));
});
