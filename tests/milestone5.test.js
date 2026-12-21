import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,advanceSeason,commandToAction,saveGame,loadGame,ownedRegions,resolveRulerDeath} from '../src/engine.js';
import {ACHIEVEMENTS,getAchievementStatus,readMeta,startMetaRun,syncMeta} from '../src/meta.js';
const store=new Map();globalThis.localStorage={getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value),removeItem:key=>store.delete(key)};

function seededText(seed,length){let state=seed>>>0;const chars='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 <>/\\\'";:!?~`@#$%^&*()[]{}.,_-+=\n\t';let value='';for(let i=0;i<length;i++){state=(state*1664525+1013904223)>>>0;value+=chars[state%chars.length];}return value;}

test('empty treasuries and armies fail safely without creating negative values',()=>{
 const g=createGame('Zero','knight');g.player.gold=0;g.player.army=0;const region=g.regions.find(r=>r.owner!==g.player.house);assert.equal(act(g,'recruit',{amount:600}).ok,false);assert.equal(act(g,'attack',{region:region.id}).ok,false);assert.equal(act(g,'train',{stat:'martial'}).ok,false);assert.equal(g.player.gold,0);assert.equal(g.player.army,0);
});
test('100 randomized free-text inputs never make command parsing throw',()=>{
 const game=createGame();for(let i=0;i<100;i++){const raw=seededText(0x51f15e+i,(i*37)%151);assert.doesNotThrow(()=>commandToAction(raw,game),`parser threw on fuzz case ${i}`);}
});
test('simultaneous wars remain independent through peace and seasonal updates',()=>{
 const g=createGame('Mara','lord');assert.equal(act(g,'declare_war',{house:'House Rook'}).ok,true);assert.equal(act(g,'declare_war',{house:'House Sable'}).ok,true);assert.deepEqual(new Set(g.player.wars),new Set(['House Rook','House Sable']));assert.equal(act(g,'peace',{house:'House Rook',terms:{gold:0}}).ok,true);assert.deepEqual(g.player.wars,['House Sable']);advanceSeason(g);assert.ok((g.player.warExhaustion['House Sable']||0)>=1);assert.equal(g.player.wars.includes('House Rook'),false);
});
test('a siege survives a version 4 save/load and resolves after restoration',()=>{
 const g=createGame('Mara','lord');g.player.army=4000;const target=g.regions.find(r=>r.owner==='House Merrow');assert.equal(act(g,'siege',{region:target.id}).ok,true);const before=g.sieges[target.id].garrison;saveGame(g);const restored=loadGame();assert.equal(restored.sieges[target.id].garrison,before);assert.equal(restored.regions.find(r=>r.id===target.id).siege,true);restored.sieges[target.id].food=0;restored.sieges[target.id].garrison=1;advanceSeason(restored);assert.equal(restored.regions.find(r=>r.id===target.id).owner,restored.player.house);assert.equal(restored.sieges[target.id],undefined);assert.equal(restored.conquests,1);
});
test('full regional control ends in victory without empty-target crashes',()=>{
 const g=createGame('Mara','lord');g.phase='RULE';g.crownClaimed=true;for(const r of g.regions){r.owner=g.player.house;r.liege=null;}for(const h of g.houses)h.status='subjugated';g.player.gold=0;g.player.army=0;const result=act(g,'tax',{level:'raise'});assert.equal(result.ok,true);assert.equal(g.gameOver,true);assert.equal(g.outcome,'victory');assert.equal(ownedRegions(g).length,12);
});
test('a dead last heir cannot inherit, while succession increments the lineage generation',()=>{
 const dead=createGame('Mara','lord');dead.dynasty.children.push({name:'Alys',age:20,alive:false,legitimate:true});resolveRulerDeath(dead,'the winter fever');assert.equal(dead.gameOver,true);assert.equal(dead.outcome,'defeat');
 const g=createGame('Mara','lord');g.dynasty.children.push({name:'Ryon',age:21,alive:true,legitimate:true,stats:{martial:5,intrigue:5,diplomacy:5,stewardship:5}});resolveRulerDeath(g,'old age');assert.equal(g.dynasty.generation,2);g.dynasty.children.push({name:'Mara II',age:20,alive:true,legitimate:true,stats:{martial:5,intrigue:5,diplomacy:5,stewardship:5}});resolveRulerDeath(g,'old age');assert.equal(g.dynasty.generation,3);
});
test('achievements and career statistics persist across separate game runs',()=>{
 store.delete('rise-throne-meta-v1');const first=createGame('Achiever','lord');startMetaRun(first);first.conquests=1;first.betrayals=1;first.crownClaimed=true;first.dynasty.generation=3;syncMeta(first);assert.ok(getAchievementStatus().filter(a=>a.unlocked).length>=4);first.gameOver=true;first.outcome='victory';syncMeta(first);const second=createGame('Next','knight');startMetaRun(second);const meta=readMeta();assert.equal(meta.stats.gamesStarted,2);assert.equal(meta.stats.victories,1);assert.ok(getAchievementStatus(meta).every(a=>a.unlocked||ACHIEVEMENTS.some(x=>x.id===a.id)));assert.equal(ACHIEVEMENTS.length,5);
});
test('the browser-safe settings preferences remain available after a save/load cycle',()=>{
 const g=createGame('Mara','lord');g.settings={soundMuted:true,animationSpeed:.5,colorblindSafe:true,textScale:130};saveGame(g);const restored=loadGame();assert.deepEqual(restored.settings,g.settings);
});
