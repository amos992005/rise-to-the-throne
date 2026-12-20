export const SEASONS = ['Spring','Summer','Autumn','Winter'];
export const PLAYER_HOUSE = 'House Veyne';
export const REGIONS = [
 {id:'grayhaven',name:'Grayhaven',terrain:'Coastal',income:16,recruitment:220,owner:'House Veyne',x:-3.6,z:-2.0},
 {id:'thornfield',name:'Thornfield',terrain:'Farmland',income:18,recruitment:260,owner:'House Merrow',x:-1.2,z:-3.0},
 {id:'blackmere',name:'Blackmere',terrain:'Marsh',income:10,recruitment:140,owner:'House Sable',x:1.5,z:-3.2},
 {id:'highcrag',name:'Highcrag',terrain:'Mountains',income:12,recruitment:170,owner:'House Rook',x:4.0,z:-2.0},
 {id:'redfen',name:'Redfen',terrain:'Marsh',income:11,recruitment:150,owner:'House Fenwick',x:-4.1,z:0.4},
 {id:'crownstead',name:'Crownstead',terrain:'Plains',income:24,recruitment:300,owner:'House Ardent',x:-1.4,z:0.1},
 {id:'saltmere',name:'Saltmere',terrain:'Coastal',income:15,recruitment:210,owner:'House Merrow',x:1.4,z:0.0},
 {id:'wolfpine',name:'Wolfpine',terrain:'Forest',income:13,recruitment:190,owner:'House Holt',x:4.0,z:0.2},
 {id:'dunwold',name:'Dunwold',terrain:'Hills',income:14,recruitment:210,owner:'House Calder',x:-3.4,z:2.8},
 {id:'ashfort',name:'Ashfort',terrain:'Hills',income:17,recruitment:240,owner:'House Ardent',x:-0.8,z:3.1},
 {id:'gloamwatch',name:'Gloamwatch',terrain:'Forest',income:12,recruitment:180,owner:'House Holt',x:2.0,z:3.2},
 {id:'stonewake',name:'Stonewake',terrain:'Mountains',income:13,recruitment:200,owner:'House Rook',x:4.3,z:3.0}
];
const houseRows = [
 ['House Ardent','Lord Edric Ardent','cunning',920,510,14,'#b47b4b'],
 ['House Merrow','Lady Yseld Merrow','greedy',680,370,-5,'#547f84'],
 ['House Rook','Lord Garran Rook','proud',740,430,0,'#7e738f'],
 ['House Sable','Lord Othmar Sable','vengeful',610,320,-2,'#777b78'],
 ['House Fenwick','Lady Maura Fenwick','honorable',530,290,2,'#82905a'],
 ['House Holt','Lord Tavin Holt','cowardly',570,340,-1,'#a46d58'],
 ['House Calder','Lord Bram Calder','proud',620,355,1,'#b29955']
];
export const HOUSES = houseRows.map(([id,lord,trait,army,gold,relation,color])=>({id,lord,trait,army,gold,relation,color,regions:REGIONS.filter(r=>r.owner===id).map(r=>r.id),alliances:[],memory:[],relations:{}}));
export const TRAITS = ['proud','cowardly','vengeful','greedy','honorable','cunning'];
export const SCENARIOS = {
 knight:{label:'Landless Knight',house:'House Veyne',origin:'A sword with no soil',region:null,stats:{martial:8,intrigue:3,diplomacy:4,stewardship:4},age:27,gold:90,army:180,prestige:8,legitimacy:18},
 lord:{label:'Minor Lord',house:'House Veyne',origin:'Lord of Grayhaven',region:'grayhaven',stats:{martial:5,intrigue:4,diplomacy:5,stewardship:6},age:34,gold:260,army:420,prestige:18,legitimacy:40},
 bastard:{label:'Great House Bastard',house:'House Veyne',origin:'A disputed bloodline',region:null,stats:{martial:4,intrigue:8,diplomacy:8,stewardship:4},age:23,gold:140,army:120,prestige:14,legitimacy:30,claim:'House Ardent',hostileLord:'Lord Edric Ardent'}
};
export const TERRAIN = {Coastal:{defense:1.02,color:'#35565a'},Farmland:{defense:1.00,color:'#696443'},Marsh:{defense:1.28,color:'#485348'},Mountains:{defense:1.38,color:'#65615e'},Plains:{defense:1.00,color:'#746644'},Forest:{defense:1.17,color:'#3e5145'},Hills:{defense:1.13,color:'#665a45'}};
export const DIFFICULTY = {easy:{income:1.3,aggression:.65},normal:{income:1,aggression:1},hard:{income:.82,aggression:1.4}};
