import { REGIONS, TERRAIN, PLAYER_HOUSE, COLORBLIND_HOUSE_COLORS } from './data.js';
import { adjacentRegions, ORDER_INFO } from './board.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
const terrainGlyph = { Coastal:'≈', Farmland:'▤', Marsh:'♧', Mountains:'⌃', Plains:'✣', Forest:'♠', Hills:'⌂' };
const terrainColor = { Coastal:'#b6d0be', Farmland:'#dfca88', Marsh:'#9aaa8a', Mountains:'#c2b8a1', Plains:'#d4bd78', Forest:'#a8b38a', Hills:'#c4a875' };
const safeColor=value=>/^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(String(value||''))?value:'#77705d';
const ownerColor = (game, owner) => game.settings?.colorblindSafe ? COLORBLIND_HOUSE_COLORS[owner] || '#77705d' : owner === PLAYER_HOUSE ? '#9b422e' : safeColor(game.houses.find(house => house.id === owner)?.color);
const project = region => ({ x: 105 + (region.x + 4.2) * 94, y: 98 + (region.z + 3.4) * 82 });

function polygonFor(region) {
  const point = project(region); let polygon = [{x:65,y:65},{x:935,y:65},{x:935,y:650},{x:65,y:650}];
  for (const other of REGIONS) {
    if (other.id === region.id) continue;
    const q = project(other), nx = q.x - point.x, ny = q.y - point.y;
    const limit = (q.x*q.x + q.y*q.y - point.x*point.x - point.y*point.y) / 2;
    const next = [];
    for (let i=0;i<polygon.length;i++) {
      const a=polygon[i], b=polygon[(i+1)%polygon.length], da=nx*a.x+ny*a.y-limit, db=nx*b.x+ny*b.y-limit;
      if (da<=0) next.push(a);
      if ((da<0&&db>0)||(da>0&&db<0)) { const t=da/(da-db); next.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}); }
    }
    polygon=next;
  }
  return polygon.map(item=>`${item.x.toFixed(1)},${item.y.toFixed(1)}`).join(' ');
}

function terrainStamp(region, point) {
  const icon=terrainGlyph[region.terrain]||'✣', color=terrainColor[region.terrain]||'#d4bd78';
  return `<g class="terrain-stamp" transform="translate(${point.x+1} ${point.y-25})" aria-hidden="true"><circle r="12" fill="#f1e2b9" stroke="#836d42"/><text text-anchor="middle" dominant-baseline="central" fill="#594c34" font-size="15">${icon}</text><title>${esc(region.terrain)}</title></g>`;
}
function castle(point) {
  return `<g transform="translate(${point.x-10} ${point.y+1})" class="map-castle" aria-hidden="true"><path d="M2 19V8h4V3h5v5h4V3h5v5h4v11z" fill="#6e5138" stroke="#f0dfb6" stroke-width="1.2"/><path d="M10 19v-6h5v6" fill="#d8c392"/><path d="M1 8h23" stroke="#4a3829" stroke-width="1.2"/></g>`;
}
function unitToken(game, army, point) {
  const color=ownerColor(game,army.owner), isPlayer=army.owner===PLAYER_HOUSE, battle=game.board?.animationPlayedRound===game.board?.round?null:(game.board?.lastResolution||[]).find(item=>item.type==='battle'&&item.attacker===army.owner), motion=battle?(battle.win&&battle.to===army.region?'victory-arrival':!battle.win&&battle.from===army.region?'retreat-arrival':''):'';
  return `<g class="army-token ${isPlayer?'friendly-army':'rival-army'} ${motion}" data-army="${esc(army.id)}" tabindex="0" role="button" aria-label="${esc(army.owner)} army at ${esc(game.regions.find(r=>r.id===army.region)?.name||army.region)}: ${army.infantry} infantry, ${army.knights} knights${army.ships?`, ${army.ships} ships`:''}" transform="translate(${point.x-25} ${point.y+24})"><rect class="army-token-bg" width="53" height="33" rx="7" fill="#f3e5c4" stroke="${color}" stroke-width="3"/><path d="M6 7h12v19H6z" fill="${color}"/><text x="12" y="21" text-anchor="middle" fill="#fff7dc" font-size="11">${isPlayer?'V':esc(army.owner.replace('House ','').charAt(0))}</text><text x="22" y="14" class="unit-count">♟ ${Number(army.infantry).toLocaleString()}</text><text x="22" y="26" class="unit-mix">♞ ${army.knights||0}${army.ships?` · ⛵ ${army.ships}`:''}</text></g>`;
}

export function renderBoardMap(game, selectedRegion=null, selectedArmy=null) {
  const revealed=game.board?.status==='revealed';
  const groups=game.regions.map(region=>{
    const center=project(region), poly=polygonFor(region), color=ownerColor(game,region.owner), owner=region.owner==='none'?'Unheld':region.owner;
    const units=(game.board?.armies||[]).filter(army=>army.region===region.id).map((army,index)=>unitToken(game,army,{x:center.x+index*56,y:center.y})).join('');
    const orderBadges=(game.board?.revealedOrders||[]).filter(order=>order.targetRegion===region.id||order.origin===region.id).map((order,index)=>`<g class="order-stamp ${ORDER_INFO[order.type]?order.type:'defend'}" transform="translate(${center.x+28+index*22} ${center.y-17})"><circle r="9"/><text text-anchor="middle" dominant-baseline="central">${order.type==='march'?'➜':order.type==='support'?'⚑':order.type==='raid'?'⚔':order.type==='muster'?'♟':'⬟'}</text></g>`).join('');
    const label=region.name, terrain=region.terrain;
    return `<g class="territory ${selectedRegion===region.id?'selected':''} ${region.owner===PLAYER_HOUSE?'player-land':''}" data-region="${esc(region.id)}" tabindex="0" role="button" aria-label="${esc(label)}, ${esc(terrain)}, held by ${esc(owner)}"><title>${esc(label)} · ${esc(terrain)} · ${esc(owner)} · ${region.income} income · ${region.recruitment} recruits</title><polygon class="territory-fill" points="${poly}" fill="${color}"/><polygon class="territory-wash" points="${poly}" fill="${terrainColor[terrain]||'#d4bd78'}" opacity=".62"/>${terrainStamp(region,center)}${castle(center)}<g class="house-pennant" transform="translate(${center.x+10} ${center.y-14})"><path d="M0 0v28" stroke="#54422e" stroke-width="2"/><path d="M1 2h17l-4 6 4 6H1z" fill="${color}" stroke="#f0dfb6" stroke-width=".7"/><text x="8" y="10" text-anchor="middle" fill="#fff1d1" font-size="7">${esc(region.owner===PLAYER_HOUSE?'V':region.owner.replace('House ','').charAt(0))}</text></g><text class="region-name" x="${center.x}" y="${center.y+17}" text-anchor="middle">${esc(label)}</text><text class="region-terrain" x="${center.x}" y="${center.y+31}" text-anchor="middle">${esc(terrain.toUpperCase())}</text>${units}${orderBadges}<polygon class="territory-hit" points="${poly}" fill="transparent"/></g>`;
  }).join('');
  const rivets=Array.from({length:12},(_,index)=>`<circle cx="${82+(index%4)*278}" cy="${74+Math.floor(index/4)*192}" r="2" fill="#8a7047" opacity=".7"/>`).join('');
  const routes=(game.tradeRoutes||[]).map(route=>{const from=REGIONS.find(r=>r.id===route.from),to=REGIONS.find(r=>r.id===route.to);if(!from||!to)return '';const a=project(from),b=project(to);return `<path class="trade-route ${route.disrupted?'disrupted':''}" d="M${a.x} ${a.y} Q${(a.x+b.x)/2} ${(a.y+b.y)/2-22} ${b.x} ${b.y}"/>`;}).join('');
  return `<svg id="board-svg" viewBox="0 0 1000 710" role="group" aria-label="Illustrated board map of the twelve regions of the Vale of Ash. Pan by dragging and zoom with plus and minus controls." xmlns="http://www.w3.org/2000/svg"><defs><filter id="paper-grain"><feTurbulence type="fractalNoise" baseFrequency=".055" numOctaves="3" seed="8"/><feColorMatrix values=".5 0 0 0 .3 .4 0 0 0 .22 .25 0 0 0 .1 0 0 0 .12 0"/></filter><pattern id="paper-lines" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 11.5H12" stroke="#9b8155" stroke-opacity=".08"/></pattern><pattern id="hills-pattern" width="25" height="20" patternUnits="userSpaceOnUse"><path d="M2 19Q8 4 14 19M12 19Q18 5 24 19" fill="none" stroke="#655638" stroke-opacity=".2" stroke-width="1.5"/></pattern><linearGradient id="paper-shade" x2="0" y2="1"><stop stop-color="#f0dfb3"/><stop offset=".56" stop-color="#e5d09e"/><stop offset="1" stop-color="#cfb47d"/></linearGradient></defs><rect x="0" y="0" width="1000" height="710" rx="14" fill="url(#paper-shade)"/><rect x="0" y="0" width="1000" height="710" rx="14" fill="url(#paper-lines)"/><rect x="0" y="0" width="1000" height="710" rx="14" filter="url(#paper-grain)" opacity=".34"/><rect x="16" y="16" width="968" height="678" rx="7" fill="none" stroke="#806943" stroke-width="2"/><rect x="24" y="24" width="952" height="662" rx="5" fill="none" stroke="#a38a5b" stroke-width=".8"/>${rivets}<path class="sea-mark" d="M48 205q20-10 40 0t40 0m-80 13q20-10 40 0t40 0m770-82q20-10 40 0t40 0m-80 13q20-10 40 0t40 0"/><path class="river-mark" d="M122 479C234 428 259 495 341 421S468 349 557 390 674 449 754 352 854 321 906 284"/><g class="map-title-plaque"><path d="M356 32h288l18 24-18 24H356l-18-24z" fill="#dfc996" stroke="#755b38"/><text x="500" y="53" text-anchor="middle" class="map-overline">THE CONTESTED REALM</text><text x="500" y="71" text-anchor="middle" class="map-title">VALE OF ASH</text></g><text class="sea-label" x="76" y="258" transform="rotate(-90 76 258)">THE GREY SEA</text><text class="map-note" x="902" y="626" text-anchor="end">12 LORDSHIPS · 7 GREAT HOUSES</text><g class="compass" transform="translate(925 110)"><circle r="27" fill="#ead8ad" stroke="#816843"/><path d="M0-22L6 0 0 5-6 0z" fill="#8e412e"/><path d="M0 22L6 0 0-5-6 0z" fill="#786c50"/><text y="-31" text-anchor="middle">N</text></g>${routes}<g class="territories">${groups}</g><path class="map-border" d="M58 96Q80 85 101 96M70 615l28-10 15 10m740-524 23-8 17 8m-33 525 36-9 19 9"/></svg>`;
}

export function renderOrderPanel(game, selectedArmyId) {
  const armies=(game.board?.armies||[]).filter(army=>army.owner===PLAYER_HOUSE);
  if(!armies.length) return '<div class="order-empty">No field army is available.</div>';
  const selected=armies.find(army=>army.id===selectedArmyId)||armies[0];
  const order=game.board?.orders?.[selected.id];
  const draftType=order?.type||'march';const targets=draftType==='support'?game.regions.filter(region=>(region.id===selected.region||adjacentRegions(selected.region).includes(region.id))&&game.board.armies.some(unit=>unit.owner===PLAYER_HOUSE&&unit.region===region.id)):draftType==='defend'||draftType==='muster'?[game.regions.find(region=>region.id===selected.region)].filter(Boolean):game.regions.filter(region=>adjacentRegions(selected.region).includes(region.id));
  const targetOptions=targets.map(region=>`<option value="${esc(region.id)}" ${order?.targetRegion===region.id?'selected':''}>${esc(region.name)} · ${esc(region.owner)}</option>`).join('');
  const armyTabs=armies.map(army=>`<button type="button" class="army-select ${selected.id===army.id?'active':''} ${game.board.orders[army.id]?'ordered':''}" data-select-army="${esc(army.id)}" aria-label="Select army at ${esc(game.regions.find(region=>region.id===army.region)?.name||army.region)}">♟ ${esc(game.regions.find(region=>region.id===army.region)?.name||army.region)} ${game.board.orders[army.id]?'✓':'·'}</button>`).join('');
  const orderOptions=Object.entries(ORDER_INFO).map(([id,item])=>`<option value="${id}" ${order?.type===id?'selected':''}>${item.icon} ${item.label}</option>`).join('');
  const sealed=game.board.status!=='planning';
  return `<div class="order-panel-head"><div><small>SECRET ORDERS · SEASON ${game.turn+1}</small><b>${esc(selected.owner)} · ${selected.infantry.toLocaleString()} infantry</b></div><span class="seal-status ${sealed?'revealed':order?'sealed':'awaiting'}">${sealed?'REVEALED':order?'SEALED':'UNASSIGNED'}</span></div><div class="army-tabs" role="group" aria-label="Your field armies">${armyTabs}</div><div class="order-controls"><label>Order<select id="board-order-type" ${sealed?'disabled':''}>${orderOptions}</select></label><label>Target<select id="board-order-target" ${sealed?'disabled':''}>${targetOptions||`<option value="${esc(selected.region)}">Hold position</option>`}</select></label><label>Commander card<select id="board-commander" ${sealed?'disabled':''}><option value="standard" ${order?.commander==='standard'?'selected':''}>House commander</option><option value="vanguard" ${order?.commander==='vanguard'?'selected':''}>The Vanguard · bold charge</option><option value="fox" ${order?.commander==='fox'?'selected':''}>The Fox’s Feint · cunning</option></select></label><button id="seal-order" type="button" class="seal-order" ${sealed?'disabled':''}>Seal order face-down <span>↗</span></button></div><p class="order-hint">${ORDER_INFO[order?.type||'march'].hint} Rival orders stay hidden until all are revealed.</p>`;
}
