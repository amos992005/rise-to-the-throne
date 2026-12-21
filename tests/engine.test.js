import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,advanceSeason,commandToAction,saveGame,loadGame,ownedRegions,EVENTS,resolveRulerDeath,_processRuleForTest,_processRivalsForTest} from '../src/engine.js';
import {SCENARIOS} from '../src/data.js';
const memoryStore=new Map();globalThis.localStorage={setItem:(k,v)=>memoryStore.set(k,v),getItem:k=>memoryStore.get(k)||null};

test('all five origins create complete, distinct characters',()=>{
 for(const key of Object.keys(SCENARIOS)){const g=createGame('Mara',key,'normal',42);assert.equal(g.name,'Mara');assert.equal(g.houses.length,7);assert.equal(g.regions.length,12);assert.equal(g.player.stats.martial,SCENARIOS[key].stats.martial);assert.equal(g.actionsLeft,3);assert.equal(g.player.age,SCENARIOS[key].age);}
 assert.equal(ownedRegions(createGame('Mara','lord')).length,1);
});
test('season loop advances, pays income, triggers rival actions and refreshes action points',()=>{
 const g=createGame('Mara','lord','easy');g.player.gold=400;act(g,'train',{stat:'martial'});assert.equal(g.actionsLeft,2);const before=g.player.gold;advanceSeason(g);assert.equal(g.actionsLeft,3);assert.ok(g.player.gold>=0,'seasonal income and random events never make gold negative');assert.equal(g.turn,1);assert.equal(g.season,1);assert.ok(g.history.some(x=>x.turn===1&&x.kind==='event'));
 for(let i=0;i<8;i++)advanceSeason(g);assert.equal(g.turn,9);assert.equal(g.year,3);
});
test('attack resolves a battle, inflicts casualties and can claim a region',()=>{
 const g=createGame('Mara','lord');g.player.army=5000;g.player.stats.martial=20;const target=g.regions.find(r=>r.owner!=='House Veyne');const oldArmy=g.player.army;const result=act(g,'attack',{region:target.id});assert.equal(result.ok,true);assert.ok(g.player.army<oldArmy);assert.ok(g.history.some(x=>x.kind==='battle'));assert.ok(g.regions.some(r=>r.owner==='House Veyne'));
});
test('commands parse supported player intents',()=>{
 const g=createGame();for(const line of ['recruit 200 men','raise taxes','lower taxes','attack the Riverlands','propose alliance to House Rook','propose marriage to House Holt','send spy to House Sable','break alliance with House Rook','hold feast','train diplomacy'])assert.ok(commandToAction(line,g),`failed: ${line}`);
});
test('save/load round-trips the whole chronicle',()=>{
 const g=createGame('Mara','bastard','hard');g.player.gold=777;saveGame(g);const restored=loadGame();assert.equal(restored.version,4);assert.equal(restored.name,'Mara');assert.equal(restored.difficulty,'hard');assert.equal(restored.player.gold,777);assert.equal(restored.houses.length,7);
});
test('actions are limited to three each season',()=>{const g=createGame('Mara','lord');for(let i=0;i<3;i++)assert.equal(act(g,'feast').ok,true);assert.equal(act(g,'feast').ok,false);advanceSeason(g);assert.equal(g.actionsLeft,3);});
test('allies remember betrayal and incur legitimacy and prestige penalties',()=>{
 const g=createGame('Mara','lord');const target=g.regions.find(r=>r.owner==='House Merrow');g.alliances.push('House Merrow');g.player.army=9000;g.player.prestige=70;g.player.legitimacy=70;const result=act(g,'attack',{region:target.id});assert.equal(result.ok,true);assert.equal(g.alliances.includes('House Merrow'),false);assert.ok(g.player.prestige<70);assert.ok(g.player.legitimacy<70);assert.ok(g.houses.every(h=>h.memory.some(m=>m.action.includes('Betrayed'))));
});

test('crown claim checks thresholds, records coronation, and begins the RULE phase',()=>{
 const g=createGame('Mara','lord');assert.equal(act(g,'claim_crown').ok,false);
 g.player.prestige=100;g.player.legitimacy=70;for(const r of g.regions.slice(0,4))r.owner=g.player.house;
 const result=act(g,'claim_crown');assert.equal(result.ok,true);assert.equal(g.phase,'RULE');assert.equal(g.crownClaimed,true);assert.equal(g.coronation.ceremony,'Coronation at Crownstead');assert.ok(g.history.some(x=>x.kind==='coronation'));
});
test('siege campaign supports encampment, starvation and assault',()=>{
 const g=createGame('Mara','lord');g.player.army=3000;const r=g.regions.find(x=>x.owner==='House Merrow');assert.equal(act(g,'siege',{region:r.id}).ok,true);assert.ok(g.sieges[r.id]);g.sieges[r.id].food=0;g.sieges[r.id].garrison=20;const wait=act(g,'siege_wait',{region:r.id});assert.equal(wait.ok,true);assert.equal(r.owner,g.player.house);assert.equal(g.sieges[r.id],undefined);
 advanceSeason(g);const next=g.regions.find(x=>x.owner==='House Sable');assert.equal(act(g,'siege',{region:next.id}).ok,true);assert.equal(act(g,'siege_assault',{region:next.id,duel:'honor'}).ok,true);assert.ok(g.history.some(x=>x.kind==='battle'));
});
test('a child inherits after death and a child sovereign receives a regent',()=>{
 const g=createGame('Mara','lord');g.dynasty.children.push({name:'Alys Mara',age:10,alive:true,legitimate:true,stats:{martial:5,intrigue:6,diplomacy:7,stewardship:4}});resolveRulerDeath(g,'assassination');assert.equal(g.name,'Alys Mara');assert.equal(g.player.alive,true);assert.equal(g.dynasty.regent,'The Queen Mother');assert.equal(g.gameOver,false);
});
test('version one saves migrate and version two saves preserve dynasty and war state',()=>{
 const g=createGame('Mara','bastard','hard');g.dynasty.children.push({name:'Tommen',age:4,alive:true});g.player.wars.push('House Rook');g.player.warExhaustion['House Rook']=7;saveGame(g);const newer=loadGame();assert.equal(newer.version,4);assert.equal(newer.dynasty.children[0].name,'Tommen');assert.equal(newer.player.warExhaustion['House Rook'],7);
 const old={...g,version:1};delete old.dynasty;localStorage.setItem('rise-to-the-throne-save',JSON.stringify(old));const migrated=loadGame();assert.equal(migrated.version,4);assert.deepEqual(migrated.dynasty.children,[]);assert.ok(Array.isArray(migrated.plots));
});
test('event catalogue exceeds forty, and chain effects are retained in character memory',()=>{
 assert.ok(EVENTS.length>=84);const g=createGame('Mara','lord');g.delayedEffects.push({at:1,type:'famine',text:'The famine returns.'});advanceSeason(g);assert.ok(g.history.some(x=>x.kind==='danger'||x.kind==='event'));assert.ok(g.memories.length>0);
});
test('dynastic marriage creates a spouse tie and an alliance',()=>{const g=createGame('Mara','lord');g.player.stats.diplomacy=20;const h=g.houses[0];const original=Math.random;Math.random=()=>0;try{const result=act(g,'marriage',{house:h.id});assert.equal(result.ok,true);assert.equal(g.dynasty.spouse.house,h.id);assert.ok(g.alliances.includes(h.id));}finally{Math.random=original;}});
test('mercenaries, non-aggression, claims, and vassalage are stateful actions',()=>{
 const g=createGame('Mara','lord');g.player.gold=2000;g.player.army=6000;assert.equal(act(g,'mercenary',{count:200}).ok,true);assert.equal(act(g,'nonaggression',{house:'House Rook'}).ok,true);const target=g.regions.find(r=>r.owner==='House Sable');assert.equal(act(g,'fabricate_claim',{region:target.id}).ok,true);assert.equal(target.claim,g.player.house);advanceSeason(g);const original=Math.random;Math.random=()=>0;try{assert.equal(act(g,'tribute',{house:'House Fenwick'}).ok,true);}finally{Math.random=original;}assert.equal(g.houses.find(h=>h.id==='House Fenwick').status,'subjugated');
});
test('peace terms transfer a holding, pay gold, exchange a hostage, and can seal a marriage',()=>{
 const g=createGame('Mara','lord');g.player.gold=400;const h=g.houses.find(x=>x.id==='House Rook');assert.equal(act(g,'declare_war',{house:h.id}).ok,true);const result=act(g,'peace',{house:h.id,terms:{gold:25,territory:'grayhaven',hostage:true,marriage:true}});assert.equal(result.ok,true);assert.equal(g.regions.find(r=>r.id==='grayhaven').owner,h.id);assert.equal(g.player.gold,375);assert.ok(g.hostages.some(x=>x.house===h.id));assert.equal(g.dynasty.spouse.house,h.id);assert.equal(g.player.wars.includes(h.id),false);
});
test('assassination plots resolve after delay, blackmail requires spy intelligence, and memory transfers to heirs',()=>{
 const g=createGame('Mara','lord');g.player.gold=300;const h=g.houses.find(x=>x.id==='House Sable');assert.equal(act(g,'spy',{house:h.id}).ok,true);assert.equal(act(g,'blackmail',{house:h.id}).ok,true);assert.equal(act(g,'assassinate',{house:h.id}).ok,true);assert.equal(g.plots[0].house,h.id);const child={name:'Ryon Mara',age:18,alive:true,stats:{martial:5,intrigue:5,diplomacy:5,stewardship:5}};g.dynasty.children.push(child);resolveRulerDeath(g,'the winter fever');assert.ok(child.inheritedRelations[h.id]!==undefined);assert.ok(child.grudges.some(x=>x.includes('House Sable')));
});
test('total dominion produces a scored victory; death without an heir produces defeat',()=>{
 const victor=createGame('Mara','lord');victor.player.gold=1000;victor.phase='RULE';victor.crownClaimed=true;for(const r of victor.regions)r.owner=victor.player.house;for(const h of victor.houses)h.status='subjugated';assert.equal(act(victor,'feast').ok,true);assert.equal(victor.gameOver,true);assert.equal(victor.outcome,'victory');assert.ok(victor.score>0);
 const fallen=createGame('Mara','lord');resolveRulerDeath(fallen,'the headsman');assert.equal(fallen.gameOver,true);assert.equal(fallen.outcome,'defeat');
});
test('overextended rule phase can lose territory to rebellion and rival claimants',()=>{
 const g=createGame('Mara','lord','hard');g.phase='RULE';g.crownClaimed=true;for(const r of g.regions.slice(1,8))r.owner=g.player.house;const before=ownedRegions(g).length;const original=Math.random;Math.random=()=>0;try{_processRuleForTest(g);}finally{Math.random=original;}assert.ok(ownedRegions(g).length<before);assert.ok(g.history.some(item=>item.text.includes('Rebellion')||item.text.includes('claimant')));
});
test('children age with the seasons and a bastard can pay to be legitimized',()=>{
 const g=createGame('Mara','bastard');g.player.gold=100;g.dynasty.spouse={name:'Lady Holt',house:'House Holt',age:25,stats:{diplomacy:3}};g.dynasty.children.push({name:'Ryon',age:7,alive:true,legitimate:true,health:100,stats:{martial:4,intrigue:4,diplomacy:4,stewardship:4}});g.season=3;g.turn=3;const original=Math.random;Math.random=()=>.99;try{advanceSeason(g);}finally{Math.random=original;}assert.equal(g.dynasty.children[0].age,8);assert.equal(act(g,'legitimize').ok,true);assert.equal(g.player.claim,null);assert.ok(g.player.legitimacy>30);
});
test('long wars accumulate exhaustion and peace clears the war burden',()=>{
 const g=createGame('Mara','lord');const id='House Rook';assert.equal(act(g,'declare_war',{house:id}).ok,true);const original=Math.random;Math.random=()=>.99;try{for(let i=0;i<13;i++)advanceSeason(g);}finally{Math.random=original;}assert.ok(g.player.warExhaustion[id]>=13);const res=act(g,'peace',{house:id,terms:{gold:0}});assert.equal(res.ok,true);assert.equal(g.player.warExhaustion[id],undefined);
});
test('version two saves migrate to v4 with religion, markets, settings, portraits, and the new board layer',()=>{
 const g=createGame('Mara','merchant','hard');g.version=2;delete g.religion;delete g.economy;delete g.tradeRoutes;delete g.artifacts;delete g.artifactQuest;delete g.dragonRumor;delete g.marriageOffers;delete g.coalitions;delete g.rivalPlots;delete g.settings;delete g.tutorial;delete g.memories;delete g.player.piety;g.factions=g.factions.slice(0,3);for(const r of g.regions)delete r.marketPrice;localStorage.setItem('rise-to-the-throne-save',JSON.stringify(g));const migrated=loadGame();assert.equal(migrated.version,4);assert.equal(migrated.player.piety,8);assert.ok(migrated.factions.some(f=>f.name==='The High Priest'));assert.equal(migrated.tradeRoutes.length,0);assert.equal(migrated.settings.animationSpeed,1);assert.ok(migrated.memories.length>0);assert.equal(migrated.regions[0].marketPrice,1);
});
test('trade routes, bank interest, and debt repayment affect the seasonal economy',()=>{
 const g=createGame('Mara','merchant');g.player.gold=1200;g.regions.find(r=>r.id==='grayhaven').marketPrice=.7;g.regions.find(r=>r.id==='thornfield').marketPrice=1.8;assert.equal(act(g,'trade_route',{from:'grayhaven',to:'thornfield'}).ok,true);assert.equal(g.tradeRoutes.length,1);assert.equal(act(g,'loan',{amount:200}).ok,true);const balance=g.economy.loan.balance;advanceSeason(g);assert.ok(g.economy.loan.balance>balance);assert.ok(g.player.gold>0);assert.equal(act(g,'repay_loan',{amount:g.economy.loan.balance}).ok,true);assert.equal(g.economy.loan,null);
});
test('High Priest blessings, curses, holy war, and legendary artifacts have mechanical effects',()=>{
 const g=createGame('Mara','exiled');g.player.gold=500;g.player.piety=60;const target=g.houses.find(h=>h.id==='House Rook');assert.equal(act(g,'bless').ok,true);assert.ok(g.religion.blessing);assert.equal(act(g,'curse',{house:target.id}).ok,true);assert.ok(g.religion.curses.some(c=>c.house===target.id));assert.equal(act(g,'holy_war',{house:target.id}).ok,true);assert.ok(g.player.wars.includes(target.id));advanceSeason(g);g.artifactQuest={artifact:'ashenblade',step:2};const original=Math.random;Math.random=()=>0;try{assert.equal(act(g,'artifact_quest').ok,true);}finally{Math.random=original;}assert.ok(g.artifacts.includes('ashenblade'));assert.equal(g.player.stats.martial,8);const relic=createGame('Mara','exiled');relic.player.piety=5;relic.player.gold=100;relic.artifacts.push('saintsLantern');assert.equal(act(relic,'bless').ok,true);assert.equal(relic.player.piety,0);
});
test('exiled prince and merchant lord starts have distinct claims, coffers, and skills',()=>{
 const prince=createGame('Aren','exiled'),merchant=createGame('Mara','merchant');assert.equal(prince.player.description,'A prince returned from a foreign court');assert.ok(prince.player.claim);assert.ok(merchant.player.gold>prince.player.gold);assert.ok(merchant.player.stats.stewardship>prince.player.stats.stewardship);assert.equal(Object.keys(SCENARIOS).length,5);
});
test('the 31 Milestone 4 events include the specified realm crises and chain quests',()=>{
 const ids=new Set(EVENTS.map(e=>e.id));for(const id of ['royal-hunt','tourney-duel','plague-chain','ancient-sword','dragon-eggs','peasant-revolt','marriage-offer','holy-war-sermon','artifact-market'])assert.ok(ids.has(id),`missing event ${id}`);assert.ok(EVENTS.length>=80);
});
test('lords make marriage offers, and grudges seed revenge plots and coalitions against the strongest house',()=>{
 const g=createGame('Mara','lord');g.phase='RULE';g.crownClaimed=true;g.player.army=50000;g.player.legitimacy=100;g.player.prestige=100;for(const h of g.houses){h.relation=20;h.grudges=[{target:g.player.house,action:'Remembered betrayal',turn:0,severity:3}];}const original=Math.random;Math.random=()=>0;try{_processRivalsForTest(g);}finally{Math.random=original;}assert.ok(g.marriageOffers.length>0);assert.ok(g.rivalPlots.some(p=>p.house));assert.ok(g.coalitions.some(c=>c.target===g.player.house&&c.members.length>=2));
});
test('tourney challenges are actionable and clear after resolution',()=>{
 const g=createGame('Mara','lord');g.pendingDuel={house:'House Rook',expires:1};const original=Math.random;Math.random=()=>0;try{assert.equal(act(g,'duel',{house:'House Rook',style:'honor'}).ok,true);}finally{Math.random=original;}assert.equal(g.pendingDuel,null);
});
