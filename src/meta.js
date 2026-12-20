const STORAGE_KEY='rise-throne-meta-v1';
export const ACHIEVEMENTS=[
 {id:'first-conquest',title:'First Blood',description:'Capture a region.'},
 {id:'betrayal',title:'A Broken Oath',description:'Betray a house you once called an ally.'},
 {id:'coronation',title:'The Crown Is Yours',description:'Claim the crown.'},
 {id:'dominion',title:'One Banner',description:'Win through total dominion.'},
 {id:'three-generations',title:'Blood Endures',description:'Rule through three generations of your dynasty.'}
];
const empty=()=>({achievements:{},stats:{gamesStarted:0,victories:0,defeats:0,seasons:0,battles:0,soldiersLost:0,regionsCaptured:0,betrayals:0}});
export function readMeta(){try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY));return {...empty(),...(saved||{}),stats:{...empty().stats,...(saved?.stats||{})},achievements:{...(saved?.achievements||{})}};}catch{return empty();}}
function writeMeta(meta){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(meta));}catch{}}
function trackingSnapshot(game){return {turn:Number(game.turn)||0,battles:(game.battleRecords||[]).length,conquests:Number(game.conquests)||0,betrayals:Number(game.betrayals)||0,completed:false};}
export function startMetaRun(game){const meta=readMeta();meta.stats.gamesStarted++;game.metaTracking=trackingSnapshot(game);writeMeta(meta);return meta;}
function unlock(meta,id,turn){if(!meta.achievements[id])meta.achievements[id]={unlockedAt:new Date().toISOString(),turn:Number(turn)||0};}
export function syncMeta(game){const meta=readMeta();if(!game.metaTracking)game.metaTracking=trackingSnapshot(game);const t=game.metaTracking,records=game.battleRecords||[];meta.stats.seasons+=Math.max(0,(Number(game.turn)||0)-t.turn);meta.stats.battles+=Math.max(0,records.length-t.battles);for(const battle of records.slice(t.battles))meta.stats.soldiersLost+=(Number(battle.attackerLoss)||0)+(Number(battle.defenderLoss)||0);meta.stats.regionsCaptured+=Math.max(0,(Number(game.conquests)||0)-t.conquests);meta.stats.betrayals+=Math.max(0,(Number(game.betrayals)||0)-t.betrayals);if(game.gameOver&&!t.completed){if(game.outcome==='victory')meta.stats.victories++;else meta.stats.defeats++;t.completed=true;}
 if((game.conquests||0)>0||records.some(x=>x.win))unlock(meta,'first-conquest',game.turn);
 if((game.betrayals||0)>0||game.history?.some(x=>/break faith and march|Betrayed .* by invading/i.test(x.text)))unlock(meta,'betrayal',game.turn);
 if(game.crownClaimed||game.history?.some(x=>x.kind==='coronation'))unlock(meta,'coronation',game.turn);
 if(game.outcome==='victory')unlock(meta,'dominion',game.turn);
 if((game.dynasty?.generation||1)>=3)unlock(meta,'three-generations',game.turn);
 t.turn=Number(game.turn)||0;t.battles=records.length;t.conquests=Number(game.conquests)||0;t.betrayals=Number(game.betrayals)||0;writeMeta(meta);return meta;}
export function getAchievementStatus(meta=readMeta()){return ACHIEVEMENTS.map(item=>({...item,unlocked:Boolean(meta.achievements[item.id]),unlockedAt:meta.achievements[item.id]?.unlockedAt||null}));}
export function getPlaystyle(game){const memory=(game.history||[]).map(x=>x.text).join(' ').toLowerCase(),plotMarks=(memory.match(/spy|blackmail|assassination plot|assassinat|intrigue|secret|revenge plot/g)||[]).length;if((game.unrest||0)>=22||(game.player.legitimacy||0)<38)return 'tyrant';if((game.player.legitimacy||0)>=82&&(game.unrest||0)<9)return 'beloved';if(plotMarks>=3||(game.betrayals||0)>=2)return 'schemer';if((game.conquests||0)>=5||game.outcome==='victory')return 'conqueror';return 'steward';}
export const EPILOGUES={
 tyrant:{victory:'The Vale obeyed because fear was cheaper than defiance. Your banners crowned the realm, but the silence beyond the throne is not peace.',defeat:'The realm finally found its courage. They remember your rule as a season of closed doors, empty granaries, and names crossed from the rolls.'},
 beloved:{victory:'The people opened the gates before your armies arrived. The crown rests on a reign of kept promises, and your name travels farther than your riders.',defeat:'Though the crown slipped away, the villages kept your seal in their hearths. Your legacy survives in the trust you gave back to the Vale.'},
 schemer:{victory:'No battle decided your fate. Letters, favors, and secrets moved the great houses until the throne stood empty for you alone.',defeat:'Your final plan was elegant, and almost sufficient. The court remembers the hidden hand behind the realm—and the moment it was finally caught.'},
 conqueror:{victory:'One fortress at a time, you turned the Vale into a single realm. The old borders survive only in songs and the scars of the survivors.',defeat:'Your armies redrew the map, but conquest outran its supply lines. The ground you took will remember your name longer than the throne did.'},
 steward:{victory:'You balanced the old houses, carried the realm through lean seasons, and made a crown into a country. The Vale enters a quieter age.',defeat:'The final ledger closes without your seal. What you built was imperfect, but the Vale inherits more than ashes from your years of rule.'}
};
