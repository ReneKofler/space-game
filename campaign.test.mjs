import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignCombatDice, available, battleStrength, beginAction, chooseCard, coronationWorlds, distance,
  finishPlayerRound, flightBlocker, handLimit, imperialControl, neighbors, newCampaign, playReserve, restoreCampaign, roundIncomeForecast,
  productionYield, terraformBlocker, terraformRequirement, troopAdvantage, troopCount, victoryWorlds
} from './src/campaign.ts';
import { botTurn, simulateOne, simulationStats } from './src/campaign-bots.ts';

const seats = [{ name:'Nova', pilot:'human' }, { name:'Orion', pilot:'balanced' }];
const game = () => newCampaign(seats, 30973);
const sellEnergy = {kind:'sell',resource:'energy',quantity:1};

function takeFlight(state) {
  const action = available(state).find(move => move.kind === 'fly' && !move.carry);
  assert.ok(action);
  assert.ok(beginAction(state,action));
  if (state.offer) assert.ok(chooseCard(state,null));
}

test('Käufe und Verkäufe handeln eine Ressource und kosten keinen Zug', () => {
  const state = game();
  Object.assign(state.players[0].balance,{energy:5,metal:5,culture:5,money:5});
  const trades = available(state).filter(action => action.kind === 'buy' || action.kind === 'sell');
  assert.equal(trades.length,6);
  for (const trade of trades) {
    assert.equal(trade.quantity,1);
    assert.equal(beginAction(state,{...trade,quantity:2}),false);
  }
  assert.ok(beginAction(state,{kind:'buy',resource:'energy',quantity:1}));
  assert.equal(state.players[0].balance.energy,6);
  assert.equal(state.players[0].balance.money,3);
  assert.ok(beginAction(state,sellEnergy));
  assert.equal(state.players[0].balance.energy,5);
  assert.equal(state.players[0].balance.money,4);
  assert.equal(state.current,0);
  assert.equal(state.turn,0);
  assert.equal(state.turnsPlayed,0);
});

test('Eine Runde läuft ohne Zuglimit, bis beide Spieler passen', () => {
  const state = game();
  for (const player of state.players) player.balance.energy = 10;
  for (let turn = 0; turn < 8; turn++) takeFlight(state);
  assert.equal(state.round,1);
  assert.equal(state.current, 0);
  assert.ok(finishPlayerRound(state));
  assert.equal(state.players[0].passed, true);
  assert.equal(state.current, 1);
  assert.equal(state.turnsPlayed, 8);
  assert.ok(beginAction(state,sellEnergy));
  assert.equal(beginAction(state, {kind:'fuel'}),false);
  assert.equal(state.round, 1);
  assert.ok(finishPlayerRound(state));
  assert.equal(state.round, 2);
  assert.equal(state.players[0].passed, undefined);
  takeFlight(state);
  assert.equal(state.current, 0);
});

test('Passen überspringt weitere Züge nur bis zum nächsten Rundenbeginn', () => {
  const state = game();
  assert.ok(finishPlayerRound(state));
  takeFlight(state);
  assert.equal(state.current, 1);
  assert.equal(state.turn, 2);
  assert.ok(finishPlayerRound(state));
  assert.equal(state.round, 2);
  assert.ok(state.players.every(player => !player.passed));
});

test('Symmetrische Hexkarte für zwei Spieler mit verdeckten Feldern und gegenüberliegenden Heimaten', () => {
  const state = newCampaign(seats,42);
  assert.deepEqual(state,newCampaign(seats,42));
  const rows = new Map(state.tiles.map(tile => [tile.r,0]));
  for (const tile of state.tiles) rows.set(tile.r, rows.get(tile.r) + 1);
  assert.deepEqual([...rows.values()],[4,5,6,7,6,5,4]);
  const center = state.tiles.find(tile => tile.q === 0 && tile.r === 0);
  assert.equal(center.kind,'gas');
  assert.equal(state.tiles.filter(tile => tile.kind === 'home').length,2);
  for (const tile of state.tiles) {
    assert.equal(tile.revealed,tile.kind === 'home');
    assert.equal(tile.visited,tile.kind === 'home');
  }
  assert.equal(state.tiles.filter(tile => terraformRequirement(tile) > 0).length,7);
  assert.equal(state.tiles.filter(tile => tile.kind === 'asteroid').length,2);
  const portals = state.tiles.filter(tile => tile.wormholeTo !== undefined);
  assert.equal(portals.length,2);
  assert.equal(new Set(portals.map(tile => tile.wormholeTo)).size,2);
  const [a,b] = state.players.map(player => state.tiles[player.home]);
  assert.equal(a.q,-b.q);
  assert.equal(a.r,-b.r);
  assert.equal(distance(a,b),6);
  for (const [index, player] of state.players.entries()) {
    assert.equal(new Set(player.startCards).size,2);
    assert.equal(state.units.filter(unit => unit.owner === index && unit.kind === 'rocket').length,2);
    assert.equal(state.tiles[player.home].owner,index);
    const home = state.tiles[player.home];
    const nearby = neighbors(state,home);
    assert.ok(nearby.some(tile => tile.kind === 'habitat'));
  }
});

test('Nur Duelle mit genau zwei Spielern sind freigegeben', () => {
  for (const count of [1,3,4,5,6]) {
    assert.throws(() => newCampaign(Array.from({length:count},()=>seats[0]),51), /zu zweit/);
  }
});

test('Zwei leere Sektoren bilden eine verborgene Wurmlochverbindung', () => {
  const state = game();
  const endpoints = state.tiles.filter(tile => tile.wormholeTo !== undefined);
  assert.equal(endpoints.length,2);
  const [entrance, exit] = endpoints;
  assert.equal(entrance.wormholeTo,exit.id);
  assert.equal(exit.wormholeTo,entrance.id);
  for (const endpoint of endpoints) {
    assert.equal(endpoint.kind,'void');
    assert.equal(endpoint.revealed,false);
  }

  const rocket = state.units.find(unit => unit.owner === 0);
  rocket.at = neighbors(state,entrance).find(tile => tile.kind !== 'home').id;
  const jump = {kind:'fly',unit:rocket.id,to:exit.id,carry:false,viaWormhole:true};
  assert.equal(beginAction(state,jump),false);
  assert.ok(beginAction(state,{kind:'fly',unit:rocket.id,to:entrance.id,carry:false}));
  assert.equal(rocket.at,entrance.id);
  assert.equal(entrance.revealed,true);
  assert.equal(exit.revealed,true);
  assert.equal(exit.visited,false);
  assert.equal(state.offer.reward,'discovery');
  assert.ok(chooseCard(state,null));
  takeFlight(state);
  assert.equal(rocket.moves,1);
  const energy = state.players[0].balance.energy;
  assert.ok(beginAction(state,jump));
  assert.equal(rocket.at,exit.id);
  assert.equal(rocket.moves,0);
  assert.equal(exit.visited,true);
  assert.equal(state.players[0].balance.energy,energy - 1);
  assert.equal(state.offer.reward,'discovery');
  assert.ok(chooseCard(state,null));
  assert.ok(finishPlayerRound(state));
  assert.ok(!available(state).some(action => 'unit' in action && action.unit === rocket.id));
  assert.ok(finishPlayerRound(state));
  assert.equal(rocket.moves,2);
});

test('Beim Laden werden Wurmlöcher ergänzt, ohne Planeten zu verschieben', () => {
  const state = game();
  const planets = state.tiles.filter(tile => tile.kind !== 'void').map(tile => structuredClone(tile));
  delete state.mapVersion;
  for (const tile of state.tiles) delete tile.wormholeTo;
  restoreCampaign(state);
  assert.equal(state.tiles.filter(tile => tile.wormholeTo !== undefined).length,2);
  assert.deepEqual(state.tiles.filter(tile => tile.kind !== 'void'),planets);
  const restored = structuredClone(state);
  restoreCampaign(state);
  assert.deepEqual(state,restored);
});

test('Alte Spielstände übernehmen verbrauchte Schiffsaktionen', () => {
  const state = game();
  for (const unit of state.units) delete unit.moves;
  state.units[0].used = true;
  restoreCampaign(state);
  assert.equal(state.units[0].moves,0);
  assert.equal(state.units[1].moves,2);
  assert.ok(!Object.hasOwn(state.units[0],'used'));
});

test('Unbekannte Sektoren zeigen Reichweite, Flottenzüge und Energie als Flugvoraussetzungen', () => {
  const state = game();
  const player = state.players[0];
  const home = state.tiles[player.home];
  const adjacent = state.tiles.find(tile => tile.q === home.q + 1 && tile.r === home.r - 1);
  const distant = state.tiles.find(tile => tile.q === 0 && tile.r === 0);
  const flights = () => available(state).filter(action => action.kind === 'fly' && !action.carry && action.to === adjacent.id);
  assert.equal(adjacent.revealed,false);
  assert.equal(flights().length,2);
  assert.equal(flightBlocker(state,adjacent),undefined);
  assert.match(flightBlocker(state,distant),/Schiff in einem Nachbarsektor/);

  player.balance.energy = 0;
  assert.equal(flights().length,0);
  assert.match(flightBlocker(state,adjacent),/1 Energie/);

  player.balance.energy = 3;
  for (const unit of state.units.filter(unit => unit.owner === 0)) unit.moves = 0;
  assert.equal(flights().length,0);
  assert.match(flightBlocker(state,adjacent),/keine Flottenzüge/);
});

test('Ein Erkundungsflug findet sofort statt und bietet beim ersten Besuch eine Kartenwahl', () => {
  const state = game();
  const action = available(state).find(action => action.kind === 'fly' && !action.carry &&
    state.tiles[action.to].kind === 'habitat');
  assert.equal(state.tiles[action.to].revealed,false);
  const old = state.players[0].balance.energy;
  assert.ok(beginAction(state,action));
  assert.equal(state.units.find(unit => unit.id === action.unit).at,action.to);
  assert.equal(state.tiles[action.to].revealed,true);
  assert.equal(state.current,0);
  assert.equal(state.offer.reward,'discovery');
  assert.equal(state.offer.cards.length,2);
  assert.ok(chooseCard(state,0));
  assert.equal(state.current,1);
  assert.equal(state.players[0].balance.energy,old - 1 + (state.tiles[action.to].kind === 'gas' ? 3 : 0));
});

test('Der erste Außenposten belohnt den Bau und eine volle Hand erlaubt einen Tausch', () => {
  const state = game();
  const [tile, second] = state.tiles.filter(tile => tile.kind === 'habitat');
  for (const field of [tile, second]) field.owner = 0;
  const player = state.players[0];
  player.balance.money = 3;
  player.balance.culture = 2;
  assert.equal(handLimit,5);
  player.hand = ['reserve','yard','bastion','pact','evacuate'];
  assert.ok(beginAction(state,{kind:'outpost',tile:tile.id}));
  assert.equal(state.offer.reward,'outpost');
  const offered = state.offer.cards[0];
  assert.equal(chooseCard(state,0),false);
  assert.equal(chooseCard(state,0,-1),false);
  assert.ok(chooseCard(state,0,1));
  assert.deepEqual(player.hand,['reserve','bastion','pact','evacuate',offered]);
  takeFlight(state);
  assert.ok(beginAction(state,{kind:'outpost',tile:second.id}));
  assert.equal(state.offer,undefined);
});

test('Die Schubreserve gibt Energie und kostet keinen Zug', () => {
  const state = game();
  const player = state.players[0];
  player.hand = ['reserve'];
  const oldEnergy = player.balance.energy;
  assert.ok(playReserve(state));
  assert.equal(player.balance.energy,oldEnergy + 2);
  assert.equal(state.turn,0);
  assert.equal(playReserve(state),false);
});

function endRound(state) {
  for (let player = 0; player < state.players.length; player++) assert.ok(finishPlayerRound(state));
}

function worlds(state, owner, count, offset = 0) {
  const tiles = state.tiles.filter(tile => terraformRequirement(tile) > 0).slice(offset, offset + count);
  assert.equal(tiles.length, count);
  for (const tile of tiles) Object.assign(tile, {owner, outpost:true, terraforming:terraformRequirement(tile), visited:true, revealed:true});
  return tiles;
}

test('Terraforming kostet Energie und Metall, pausiert unter Blockade und erhöht den Ertrag', () => {
  const state = game();
  const tile = state.tiles.find(tile => tile.kind === 'ore');
  assert.match(terraformBlocker(state,tile),/Lande zuerst/);
  tile.owner = 0;
  assert.match(terraformBlocker(state,tile),/Baue zuerst einen Außenposten/);
  Object.assign(tile,{owner:0,outpost:true,revealed:true});
  assert.equal(terraformBlocker(state,tile),undefined);
  const player = state.players[0];
  const action = {kind:'terraform',tile:tile.id};
  const {energy,metal} = player.balance;
  player.balance.culture = 0;
  assert.ok(beginAction(state,action));
  assert.equal(player.balance.energy,energy - 1);
  assert.equal(player.balance.metal,metal - 1);
  assert.equal(player.balance.culture,0);
  assert.equal(tile.terraforming,0);

  state.units.push({id:99,owner:1,at:tile.id,kind:'ship',used:false,cargo:false});
  const beforeForecast = structuredClone(state);
  assert.deepEqual(roundIncomeForecast(state)[0],{energy:2,metal:1,culture:0,money:0});
  assert.deepEqual(state,beforeForecast);
  endRound(state);
  assert.equal(tile.terraformPending,true);
  assert.equal(tile.terraforming,0);
  assert.equal(player.balance.metal,metal);
  state.units.pop();

  assert.equal(roundIncomeForecast(state)[0].metal,2);
  endRound(state);
  assert.equal(tile.terraforming,1);
  assert.equal(tile.terraformPending,false);
  assert.equal(player.balance.metal,metal + 2);

  state.current = 0;
  assert.equal(beginAction(state,action),false);
  player.balance.culture = 2;
  assert.ok(beginAction(state,action));
  assert.equal(player.balance.culture,0);
  assert.equal(roundIncomeForecast(state)[0].metal,2);
  endRound(state);
  assert.equal(tile.terraforming,2);
  assert.equal(player.balance.metal,metal + 3);
  assert.deepEqual(imperialControl(state,0),{held:1,active:1,needsNewWorld:false});
  assert.equal(roundIncomeForecast(state)[0].metal,3);
  endRound(state);
  assert.equal(player.balance.metal,metal + 6);
});

test('Wer fünf Welten hält, gewinnt frühestens am Rundenende nach der Krönung', () => {
  const state = game();
  assert.equal(coronationWorlds,4);
  assert.equal(victoryWorlds,5);
  const worldsAtCoronation = worlds(state,0,victoryWorlds);
  const colonyEnergy = worldsAtCoronation.filter(tile => tile.kind === 'gas').length * 2;
  const energy = state.players[0].balance.energy;
  state.current = 1;
  assert.equal(roundIncomeForecast(state)[0].energy,colonyEnergy + 3);
  endRound(state);
  assert.equal(state.winner,null);
  assert.deepEqual(state.imperator,{player:0,since:1});
  assert.equal(state.players[0].balance.energy,energy + colonyEnergy + 3);
  assert.equal(roundIncomeForecast(state)[0].energy,colonyEnergy);
  endRound(state);
  assert.equal(state.winner,0);
  assert.equal(state.round,2);
  assert.equal(roundIncomeForecast(state),undefined);
});

test('Produktionsgebäude liefern den Planetenbonus und verlieren Ertrag unter Blockade', () => {
  const state = game();
  const player = state.players[0];
  const sites = [state.tiles[player.home], ...['gas','ore','habitat'].map(kind => state.tiles.find(tile => tile.kind === kind))];
  const [home, gas] = sites;
  const buildings = ['bank','plant','refinery','university'];
  Object.assign(player.balance,{metal:8,money:4,culture:0});
  assert.equal(beginAction(state,{kind:'buildProduction',tile:home.id,building:'bank'}),false);
  player.balance.culture = 4;
  for (const tile of sites.slice(1)) Object.assign(tile,{owner:0,revealed:true,visited:true});
  assert.equal(beginAction(state,{kind:'buildProduction',tile:gas.id,building:'plant'}),false);
  for (const tile of sites.slice(1)) tile.outpost = true;
  const base = roundIncomeForecast(state)[0];
  state.current = 1;
  assert.ok(finishPlayerRound(state));
  for (const [index,tile] of sites.entries()) {
    const action = {kind:'buildProduction',tile:tile.id,building:buildings[index]};
    assert.ok(beginAction(state,action));
    assert.deepEqual(tile.production,[buildings[index]]);
    assert.equal(beginAction(state,action),false);
  }
  assert.equal(player.balance.culture,0);
  assert.equal(productionYield(home,'plant'),1);
  for (const [resource, value] of Object.entries(roundIncomeForecast(state)[0])) {
    assert.equal(value,base[resource] + 2);
  }
  state.units.push({id:99,owner:1,at:gas.id,kind:'ship',moves:1,cargo:false});
  const forecast = roundIncomeForecast(state)[0];
  assert.equal(forecast.energy,2);
  assert.equal(forecast.money,2);
  const before = {...player.balance};
  assert.ok(finishPlayerRound(state));
  for (const [resource, value] of Object.entries(forecast)) assert.equal(player.balance[resource],before[resource] + value);
});

test('Im Duell bekommt der Spieler mit vier terraformierten Welten den Titel', () => {
  const state = game();
  worlds(state,0,coronationWorlds);
  worlds(state,1,coronationWorlds - 1,coronationWorlds);
  endRound(state);
  assert.equal(state.imperator.player,0);
});

test('Blockaden verhindern den Sieg; nach drei Runden wird eine weitere Welt für die Krönung nötig', () => {
  const state = game();
  const [tile] = worlds(state,0,victoryWorlds);
  endRound(state);
  state.units.push({id:99,owner:1,at:tile.id,kind:'ship',used:false,cargo:false});
  for (let round = 2; round <= 4; round++) {
    assert.equal(state.round,round);
    assert.ok(state.imperator);
    endRound(state);
    assert.equal(state.winner,null);
  }
  assert.equal(state.imperator,null);
  assert.equal(state.reignTimeouts,1);
  assert.equal(state.blockedVictory,true);
  state.units.pop();
  endRound(state);
  assert.equal(state.imperator,null);
  worlds(state,0,1,victoryWorlds);
  endRound(state);
  assert.equal(state.imperator.player,0);
  assert.equal(state.winner,null);
  endRound(state);
  assert.equal(state.winner,0);
});

test('Eine freie fünfte Welt in der letzten Amtsrunde reicht zum Sieg', () => {
  const state = game();
  worlds(state,0,coronationWorlds);
  endRound(state);
  endRound(state);
  endRound(state);
  worlds(state,0,1,coronationWorlds);
  endRound(state);
  assert.equal(state.round,4);
  assert.equal(state.winner,0);
  assert.equal(state.reignTimeouts,0);
});

test('Ein Bodenangriff braucht freien Orbit und setzt bei nur noch drei Welten den Imperator sofort ab', () => {
  const state = game();
  const [tile] = worlds(state,1,coronationWorlds);
  state.imperator = {player:1,since:1};
  const rocket = state.units.find(unit => unit.owner === 0);
  Object.assign(rocket,{at:tile.id,cargo:true});
  state.units.push({id:99,owner:1,at:tile.id,kind:'ship',used:false,cargo:false});
  const attack = {kind:'invade',unit:rocket.id};
  assert.equal(beginAction(state,attack),false);
  state.units.pop();
  assert.ok(beginAction(state,attack));
  assert.equal(state.imperator,null);
  assert.equal(state.dethronements,1);
  assert.equal(tile.owner,0);
  assert.equal(tile.terraforming,terraformRequirement(tile));
  assert.equal(state.colonyCaptures,1);
  assert.equal(state.offer.reward,'conquest');
  assert.ok(chooseCard(state,null));
  takeFlight(state);
  const next = worlds(state,1,1,coronationWorlds)[0];
  state.players[0].balance.energy = 2;
  Object.assign(rocket,{at:next.id,cargo:true});
  assert.ok(beginAction(state,attack));
  assert.equal(next.owner,0);
  assert.equal(state.offer,undefined);
});

test('Die Heimat des Imperators ist geschützt, seine Kolonien können angegriffen werden', () => {
  const state = game();
  state.imperator = {player:0,since:1};
  state.current = 1;
  const [tile] = worlds(state,0,1);
  const rocket = state.units.find(unit => unit.owner === 1);
  const attack = {kind:'invade',unit:rocket.id};
  Object.assign(rocket,{at:state.players[0].home,cargo:true});
  assert.equal(beginAction(state,attack),false);
  rocket.at = tile.id;
  assert.ok(beginAction(state,attack));
  assert.equal(tile.owner,1);
});

test('Eine unter dem früheren Ziel beendete Partie läuft nach dem Laden weiter', () => {
  const state = game();
  delete state.reignTimeouts;
  state.imperator = {player:0,since:1};
  state.winner = 0;
  state.turn = 6;
  const home = state.tiles[state.players[1].home];
  home.owner = 0;
  const rocket = state.units.find(unit => unit.owner === 0);
  rocket.at = home.id;
  restoreCampaign(state);
  assert.equal(state.winner,null);
  assert.equal(state.imperator,null);
  assert.equal(home.owner,1);
  assert.equal(rocket.at,state.players[0].home);
  assert.equal(state.round,2);
  assert.equal(state.turn,0);
});

test('Der Angriffsbonus des Imperators überwindet eine sonst gleich starke Verteidigung', () => {
  const state = game();
  state.imperator = {player:0,since:1};
  const [tile] = worlds(state,1,1);
  tile.troops = 2;
  state.rng = 5; // Würfel 0 und 2
  const rocket = state.units.find(unit => unit.owner === 0);
  Object.assign(rocket,{at:tile.id,cargo:true});
  assert.ok(beginAction(state,{kind:'invade',unit:rocket.id}));
  assert.equal(tile.owner,0);
});

test('Ein Gleichstand lässt beide Schiffe stehen, der nächste höhere Wurf ermöglicht den Vorstoß', () => {
  const state = game();
  const home = state.tiles[state.players[0].home];
  const target = neighbors(state,home).find(tile => tile.kind !== 'void');
  Object.assign(target,{owner:1,tech:['bastion'],visited:true,revealed:true});
  const attacker = {id:99,owner:0,at:home.id,kind:'ship',moves:1,cargo:false};
  const defender = {...attacker,id:100,owner:1,at:target.id};
  state.units.push(attacker,defender);
  const fly = {kind:'fly',unit:attacker.id,to:target.id,carry:false};
  assert.deepEqual(battleStrength(state,fly),{attack:2,defense:2});
  state.rng = 0;
  assert.ok(beginAction(state,fly));
  assert.equal(attacker.at,home.id);
  assert.equal(defender.at,target.id);
  assert.equal(state.lastBattle.tied,true);

  state.units.push({...attacker,id:101,moves:1});
  takeFlight(state);
  attacker.moves = 1;
  assert.deepEqual(battleStrength(state,fly),{attack:3,defense:2});
  state.rng = 5;
  assert.ok(beginAction(state,fly));
  assert.equal(attacker.at,target.id);
  assert.ok(!state.units.includes(defender));
});

test('Ein Landungsbefehl verändert die Kampfstärke nur mit der passenden Handkarte', () => {
  const state = game();
  const [tile] = worlds(state,1,1);
  tile.troops = 2;
  const rocket = state.units.find(unit => unit.owner === 0);
  Object.assign(rocket,{at:tile.id,cargo:true});
  const attack = {kind:'invade',unit:rocket.id};
  state.players[0].hand = [];
  assert.deepEqual(battleStrength(state,attack),{attack:2,defense:2});
  assert.equal(beginAction(state,{...attack,order:true}),false);
  state.players[0].hand.push('evacuate');
  assert.deepEqual(battleStrength(state,{...attack,order:true}),{attack:3,defense:2});
  state.rng = 5;
  assert.ok(beginAction(state,{...attack,order:true}));
  assert.equal(tile.owner,0);
  assert.equal(state.players[0].hand.length,0);
});

test('Eine alte, noch nicht ausgeführte Würfelaktion lässt sich nach dem Laden neu wählen', () => {
  const state = game();
  const player = state.players[0];
  const action = available(state).find(action => action.kind === 'fly' && !action.carry);
  const energy = player.balance.energy;
  const culture = player.balance.culture;
  state.pending = {action,bonus:true};
  restoreCampaign(state);
  assert.equal(state.pending,undefined);
  assert.equal(player.balance.energy,energy);
  assert.equal(player.balance.culture,culture + 2);
  assert.ok(beginAction(state,action));
});

test('Asteroiden liefern genau einmal drei Metall', () => {
  const state = game();
  const tile = state.tiles.find(tile => tile.kind === 'asteroid');
  state.units[0].at = tile.id;
  const metal = state.players[0].balance.metal;
  const mine = {kind:'mine',tile:tile.id,unit:state.units[0].id};
  assert.ok(beginAction(state,mine));
  assert.equal(state.units[0].moves,1);
  assert.equal(state.players[0].balance.metal,metal + 3);
  assert.equal(tile.kind,'void');
  takeFlight(state);
  assert.equal(beginAction(state,mine),false);
});

test('Heimatwerft und Planetenwerft bauen Kampfschiffe, Spezialtruppen können an Bord', () => {
  const state = game();
  const player = state.players[0];
  const home = state.tiles[player.home];
  const planet = neighbors(state,home).find(tile => tile.kind === 'habitat');
  Object.assign(planet,{owner:0,outpost:true,visited:true});
  const buildAtHome = {kind:'ship',tile:home.id};
  assert.ok(available(state,{showUnaffordableConstruction:true}).some(move =>
    move.kind === buildAtHome.kind && move.tile === buildAtHome.tile));
  assert.equal(available(state).some(move => move.kind === buildAtHome.kind && move.tile === buildAtHome.tile),false);
  assert.equal(beginAction(state,buildAtHome),false);
  Object.assign(player.balance,{energy:10,metal:10,money:10,culture:2});
  assert.ok(available(state).some(move => move.kind === 'ship' && move.tile === home.id));
  assert.equal(beginAction(state,{kind:'ship',tile:planet.id}),false);
  assert.ok(beginAction(state,{kind:'shipyard',tile:planet.id}));
  takeFlight(state);
  assert.ok(beginAction(state,{kind:'ship',tile:planet.id}));
  const ship = state.units.find(unit => unit.owner === 0 && unit.kind === 'ship');
  assert.equal(ship.moves,0);
  takeFlight(state);
  assert.ok(beginAction(state,{kind:'troop',tile:home.id,troop:'tank'}));
  assert.equal(troopCount(home,'tank'),1);
  endRound(state);
  assert.equal(ship.moves,1);
  assert.ok(finishPlayerRound(state));
  const rocket = state.units.find(unit => unit.owner === 0 && unit.kind === 'rocket');
  assert.ok(beginAction(state,{kind:'fly',unit:rocket.id,to:planet.id,carry:true,troop:'tank'}));
  assert.equal(rocket.troop,'tank');
  assert.equal(troopCount(home,'tank'),0);
});

test('Technologien werden bezahlt und aus der Hand am passenden Ziel installiert', () => {
  const state = game();
  const player = state.players[0];
  const gas = state.tiles.find(tile => tile.kind === 'gas');
  const home = state.tiles[player.home];
  const planet = state.tiles.find(tile => tile.kind === 'ore');
  Object.assign(gas,{owner:0,revealed:true,visited:true,outpost:true});
  Object.assign(planet,{owner:0,revealed:true,visited:true,tech:['bastion']});
  home.tech = ['bastion'];
  player.hand = ['refinery','refinery'];
  Object.assign(player.balance,{metal:2,money:1});

  assert.equal(beginAction(state,{kind:'tech',tile:home.id,card:'refinery'}),false);
  assert.ok(beginAction(state,{kind:'tech',tile:gas.id,card:'refinery'}));
  assert.deepEqual(gas.tech,['refinery']);
  assert.deepEqual(player.hand,['refinery']);
  assert.deepEqual([player.balance.metal,player.balance.money],[0,0]);
  assert.equal(state.turnsPlayed,1);
  takeFlight(state);
  assert.ok(!available(state,{showUnaffordableConstruction:true}).some(action => action.kind === 'tech' && action.tile === gas.id));
  const energy = player.balance.energy;
  assert.ok(beginAction(state,{kind:'harvest',tile:gas.id}));
  assert.equal(player.balance.energy,energy + 4);
});

test('Orbitalbastionen verteidigen Raumstationen und gehen mit ihnen verloren', () => {
  const state = game();
  const tile = state.tiles.find(tile => tile.kind === 'void' && tile.wormholeTo === undefined);
  Object.assign(tile,{visited:true,revealed:true});
  state.units[0].at = tile.id;
  const player = state.players[0];
  player.hand = ['bastion','refinery','yard'];
  Object.assign(player.balance,{metal:4,money:3});
  assert.ok(beginAction(state,{kind:'station',tile:tile.id}));
  assert.equal(tile.stationOwner,0);
  takeFlight(state);
  assert.ok(!available(state,{showUnaffordableConstruction:true}).some(action =>
    action.kind === 'tech' && action.tile === tile.id && action.card !== 'bastion'));
  assert.ok(beginAction(state,{kind:'tech',tile:tile.id,card:'bastion'}));
  assert.deepEqual(tile.tech,['bastion']);
  assert.deepEqual(player.hand,['refinery','yard']);
  const neighbor = neighbors(state,tile).find(other => other.kind !== 'home');
  const rocket = state.units.find(unit => unit.owner === 1);
  rocket.at = neighbor.id;
  assert.equal(beginAction(state,{kind:'fly',unit:rocket.id,to:tile.id,carry:false}),false);
  const ship = {...rocket,id:99,kind:'ship'};
  state.units.push(ship);
  state.rng = 5;
  const attack = {kind:'fly',unit:ship.id,to:tile.id,carry:false};
  assert.equal(battleStrength(state,attack).defense,2);
  assert.ok(beginAction(state,attack));
  assert.equal(tile.stationOwner,undefined);
  assert.deepEqual(tile.tech,[]);
  assert.ok(state.discard.includes('bastion'));
  assert.equal(ship.at,tile.id);
});

test('Bombardierung entfernt eine Terraforming-Stufe und nutzt die Schiffsaktion', () => {
  const state = game();
  const [tile] = worlds(state,1,coronationWorlds);
  state.imperator = {player:1,since:1};
  tile.bunker = true;
  tile.production = ['bank'];
  const ship = {id:99,owner:0,at:tile.id,kind:'ship',moves:1,cargo:false};
  state.units.push(ship);
  const target = {kind:'bombard',unit:ship.id,target:'terraform'};
  assert.ok(beginAction(state,target));
  assert.equal(tile.terraforming,terraformRequirement(tile) - 1);
  assert.equal(state.imperator,null);
  takeFlight(state);
  assert.equal(beginAction(state,{...target,target:'bunker'}),false);
  ship.moves = 1;
  assert.ok(beginAction(state,{...target,target:'production:bank'}));
  assert.deepEqual(tile.production,[]);
});

test('Beide Würfel werden zugeordnet und die drei Truppentypen kontern einander', () => {
  assert.deepEqual(assignCombatDice(1,3),{attack:3,defense:1,tied:false});
  assert.deepEqual(assignCombatDice(2,2),{attack:2,defense:2,tied:true});
  assert.equal(troopAdvantage('infantry','swarm'),true);
  assert.equal(troopAdvantage('swarm','tank'),true);
  assert.equal(troopAdvantage('tank','infantry'),true);
  assert.equal(troopAdvantage('infantry','tank'),false);
});

test('Bot-Stapel liefern bei gleichem Startwert dieselben Ergebnisse und enden am gesetzten Limit', () => {
  const a = simulationStats();
  const b = simulationStats();
  for (let index = 0; index < 3; index++) {
    simulateOne(a,30973 + index * 19703,40);
    simulateOne(b,30973 + index * 19703,40);
  }
  assert.deepEqual(a,b);
  assert.equal(a.finished,3);
  assert.equal(a.seats.reduce((total,seat) => total + seat.wins,0),3 - a.draws);
  assert.ok(a.terraformStages > 0);
  assert.ok(a.coronations > 0);
  const limit = simulationStats();
  assert.equal(simulateOne(limit,3,1).round,2);
  assert.equal(limit.draws,1);
});

test('Ein Bot beendet seinen Zug einschließlich einer möglichen Kartenwahl', () => {
  const state = game();
  botTurn(state,'balanced');
  assert.equal(state.turn,1);
  assert.equal(state.pending,undefined);
  assert.equal(state.offer,undefined);
});
