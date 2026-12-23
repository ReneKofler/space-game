import test from 'node:test';
import assert from 'node:assert/strict';
import {
  available, battleStrength, beginAction, canCopy, chooseCard, distance, finishPlayerRound, imperialControl, neighbors,
  newCampaign, playReserve, restoreCampaign, terraformRequirement
} from './src/campaign.ts';
import { botTurn, simulateOne, simulationStats } from './src/campaign-bots.ts';

const seats = [{ name:'Nova', pilot:'human' }, { name:'Orion', pilot:'balanced' }];
const game = () => newCampaign(seats, 30973);

test('Nach zwei Zügen kann ein Spieler seinen letzten Zug überspringen', () => {
  const state = game();
  for (let turn = 0; turn < 4; turn++) assert.ok(beginAction(state, {kind:'fuel'}));
  assert.equal(state.current, 0);
  assert.ok(finishPlayerRound(state));
  assert.equal(state.players[0].passed, true);
  assert.equal(state.current, 1);
  assert.equal(state.turnsPlayed, 4);
  assert.ok(beginAction(state, {kind:'fuel'}));
  assert.equal(state.round, 2);
  assert.equal(state.players[0].passed, undefined);
  assert.ok(beginAction(state, {kind:'fuel'}));
  assert.equal(state.current, 0);
});

test('Passen überspringt weitere Züge nur bis zum nächsten Rundenbeginn', () => {
  const state = game();
  assert.ok(finishPlayerRound(state));
  assert.ok(beginAction(state, {kind:'fuel'}));
  assert.equal(state.current, 1);
  assert.equal(state.turn, 3);
  assert.ok(finishPlayerRound(state));
  assert.equal(state.round, 2);
  assert.ok(state.players.every(player => !player.passed));
});

test('Hexkarte, Startkarten und reproduzierbarer Aufbau für zwei bis sechs Spieler', () => {
  for (let count = 2; count <= 6; count++) {
    const roster = Array.from({length:count}, (_,i) => ({name:'Basis ' + i,pilot:'balanced'}));
    const state = newCampaign(roster,42);
    assert.deepEqual(state,newCampaign(roster,42));
    assert.equal(state.tiles.length,count < 5 ? 37 : 61);
    const center = state.tiles.find(tile => tile.q === 0 && tile.r === 0);
    assert.equal(center.kind,'gas');
    assert.equal(state.tiles.filter(tile => tile.kind === 'home').length,count);
    assert.equal(state.tiles.filter(tile => terraformRequirement(tile) > 0).length,2 * count + 1);
    assert.equal(state.tiles.filter(tile => tile.kind === 'void').length,state.tiles.length - (3 * count + 1));
    const homePairs = [];
    for (const [index, player] of state.players.entries()) {
      assert.equal(new Set(player.startCards).size,2);
      assert.equal(state.units.filter(unit => unit.owner === index && unit.kind === 'rocket').length,2);
      assert.equal(state.tiles[player.home].owner,index);
      const home = state.tiles[player.home];
      const nearby = neighbors(state,home);
      assert.deepEqual(nearby.map(tile => tile.kind).sort(),['habitat','void','void']);
      const habitat = nearby.find(tile => tile.kind === 'habitat');
      homePairs.push([Math.min(home.id,habitat.id),Math.max(home.id,habitat.id)]);
      assert.ok(state.tiles.some(tile => tile.kind === 'ore' && distance(home,tile) === 2));
      assert.equal(distance(home,center),state.radius);
    }
    const planets = state.tiles.filter(tile => tile.kind !== 'void');
    const touching = planets.flatMap((first,index) =>
      planets.slice(index + 1).filter(second => distance(first,second) === 1).map(second => [first.id,second.id]));
    assert.deepEqual(touching,homePairs.sort((a,b) => a[0] - b[0]));
  }
});

test('Zwei leere Sektoren bilden eine verborgene Wurmlochverbindung', () => {
  const state = game();
  const endpoints = state.tiles.filter(tile => tile.wormholeTo !== undefined);
  assert.equal(endpoints.length,2);
  const [entrance, exit] = endpoints;
  assert.equal(entrance.wormholeTo,exit.id);
  assert.equal(exit.wormholeTo,entrance.id);
  assert.equal(distance(entrance,exit),4);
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
  assert.ok(beginAction(state,{kind:'fuel'}));
  assert.equal(beginAction(state,jump),false);

  rocket.used = false;
  const energy = state.players[0].balance.energy;
  assert.ok(beginAction(state,jump));
  assert.equal(rocket.at,exit.id);
  assert.equal(rocket.used,true);
  assert.equal(exit.visited,true);
  assert.equal(state.players[0].balance.energy,energy - 1);
  assert.equal(state.offer.reward,'discovery');
});

test('Beim Laden werden Wurmlöcher ergänzt, ohne Planeten zu verschieben', () => {
  const state = game();
  const planets = state.tiles.filter(tile => tile.kind !== 'void').map(tile => structuredClone(tile));
  for (const tile of state.tiles) delete tile.wormholeTo;
  restoreCampaign(state);
  assert.equal(state.tiles.filter(tile => tile.wormholeTo !== undefined).length,2);
  assert.deepEqual(state.tiles.filter(tile => tile.kind !== 'void'),planets);
  const restored = structuredClone(state);
  restoreCampaign(state);
  assert.deepEqual(state,restored);
});

test('Ein Erkundungsflug findet sofort statt und bietet beim ersten Besuch eine Kartenwahl', () => {
  const state = game();
  const action = available(state).find(action => action.kind === 'fly' && !action.carry);
  const old = state.players[0].balance.energy;
  assert.ok(beginAction(state,action));
  assert.equal(state.units.find(unit => unit.id === action.unit).at,action.to);
  assert.equal(state.current,0);
  assert.equal(state.offer.reward,'discovery');
  assert.equal(state.offer.cards.length,2);
  assert.ok(chooseCard(state,0));
  assert.equal(state.current,1);
  assert.equal(state.players[0].balance.energy,old - 1 + (state.tiles[action.to].kind === 'gas' ? 3 : 0));
});

test('Eine Kopie verbraucht Kultur und keinen normalen Zug', () => {
  const state = game();
  beginAction(state,{kind:'sell',resource:'energy',quantity:1});
  assert.equal(state.current,1);
  const player = state.players[1];
  player.balance.culture = 2;
  const copied = {kind:'sell',resource:'energy',quantity:1};
  assert.ok(canCopy(state,copied));
  assert.ok(beginAction(state,copied,true));
  assert.equal(player.balance.culture,0);
  assert.equal(state.current,1);
  assert.equal(state.turn,1);
  assert.equal(canCopy(state,copied),false);
});

test('Der erste Außenposten belohnt den Bau und eine volle Hand erlaubt einen Tausch', () => {
  const state = game();
  const [tile, second] = state.tiles.filter(tile => tile.kind === 'habitat');
  for (const field of [tile, second]) field.owner = 0;
  const player = state.players[0];
  player.balance.money = 3;
  player.hand = ['reserve','yard','bastion'];
  assert.ok(beginAction(state,{kind:'outpost',tile:tile.id}));
  assert.equal(state.offer.reward,'outpost');
  const offered = state.offer.cards[0];
  assert.equal(chooseCard(state,0),false);
  assert.equal(chooseCard(state,0,-1),false);
  assert.ok(chooseCard(state,0,1));
  assert.deepEqual(player.hand,['reserve','bastion',offered]);
  assert.ok(beginAction(state,{kind:'fuel'}));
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
  state.turn = state.players.length * 3 - 1;
  assert.ok(beginAction(state,{kind:'fuel'}));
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
  Object.assign(tile,{owner:0,outpost:true,revealed:true});
  const player = state.players[0];
  const action = {kind:'terraform',tile:tile.id};
  const {energy,metal} = player.balance;
  assert.ok(beginAction(state,action));
  assert.equal(player.balance.energy,energy - 1);
  assert.equal(player.balance.metal,metal - 1);
  assert.equal(tile.terraforming,0);

  state.units.push({id:99,owner:1,at:tile.id,kind:'ship',used:false,cargo:false});
  endRound(state);
  assert.equal(tile.terraformPending,true);
  assert.equal(tile.terraforming,0);
  assert.equal(player.balance.metal,metal);
  state.units.pop();

  endRound(state);
  assert.equal(tile.terraforming,1);
  assert.equal(tile.terraformPending,false);
  assert.equal(player.balance.metal,metal + 2);

  state.current = 0;
  assert.ok(beginAction(state,action));
  endRound(state);
  assert.equal(tile.terraforming,2);
  assert.equal(player.balance.metal,metal + 3);
  assert.deepEqual(imperialControl(state,0),{held:1,active:1,needsNewWorld:false});
  endRound(state);
  assert.equal(player.balance.metal,metal + 6);
});

test('Wer vier Welten hält, gewinnt frühestens am Rundenende nach der Krönung', () => {
  const state = game();
  const worldsAtCoronation = worlds(state,0,4);
  const colonyEnergy = worldsAtCoronation.filter(tile => tile.kind === 'gas').length * 2;
  const energy = state.players[0].balance.energy;
  state.current = 1;
  endRound(state);
  assert.equal(state.winner,null);
  assert.deepEqual(state.imperator,{player:0,since:1});
  assert.equal(state.players[0].balance.energy,energy + colonyEnergy + 3);
  endRound(state);
  assert.equal(state.winner,0);
  assert.equal(state.round,2);
});

test('Bei gleich vielen terraformierten Welten entscheidet die nächste Zugreihenfolge', () => {
  const state = newCampaign([...seats,{name:'Vega',pilot:'human'}],51);
  worlds(state,0,3);
  worlds(state,1,3,3);
  endRound(state);
  assert.equal(state.imperator.player,1);
});

test('Blockaden verhindern den Sieg; nach drei Runden wird eine weitere Welt für die Krönung nötig', () => {
  const state = game();
  const [tile] = worlds(state,0,4);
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
  worlds(state,0,1,4);
  endRound(state);
  assert.equal(state.imperator.player,0);
  assert.equal(state.winner,null);
  endRound(state);
  assert.equal(state.winner,0);
});

test('Eine freie vierte Welt in der letzten Amtsrunde reicht zum Sieg', () => {
  const state = game();
  worlds(state,0,3);
  endRound(state);
  endRound(state);
  endRound(state);
  worlds(state,0,1,3);
  endRound(state);
  assert.equal(state.round,4);
  assert.equal(state.winner,0);
  assert.equal(state.reignTimeouts,0);
});

test('Ein Bodenangriff braucht freien Orbit und setzt bei nur noch zwei Welten den Imperator sofort ab', () => {
  const state = game();
  const [tile] = worlds(state,1,3);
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
  assert.ok(beginAction(state,{kind:'fuel'}));
  const next = worlds(state,1,1,3)[0];
  state.players[0].balance.energy = 2;
  Object.assign(rocket,{at:next.id,cargo:true});
  assert.ok(beginAction(state,attack));
  assert.equal(next.owner,0);
  assert.equal(state.offer,undefined);
});

test('Heimatwelten sind geschützt; andere Spieler können trotz Krönung gegeneinander kämpfen', () => {
  const state = newCampaign([...seats,{name:'Vega',pilot:'human'}],51);
  state.imperator = {player:0,since:1};
  state.current = 1;
  const [tile] = worlds(state,2,1);
  const rocket = state.units.find(unit => unit.owner === 1);
  const attack = {kind:'invade',unit:rocket.id};
  Object.assign(rocket,{at:state.players[2].home,cargo:true});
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
  const rocket = state.units.find(unit => unit.owner === 0);
  Object.assign(rocket,{at:tile.id,cargo:true});
  assert.ok(beginAction(state,{kind:'invade',unit:rocket.id}));
  assert.equal(tile.owner,0);
});

test('Ein weiteres Kampfschiff überwindet eine Orbitalbastion, die bei Gleichstand hält', () => {
  const state = game();
  const home = state.tiles[state.players[0].home];
  const target = neighbors(state,home).find(tile => tile.kind !== 'void');
  Object.assign(target,{owner:1,tech:['bastion'],visited:true,revealed:true});
  const attacker = {id:99,owner:0,at:home.id,kind:'ship',used:false,cargo:false};
  const defender = {...attacker,id:100,owner:1,at:target.id};
  state.units.push(attacker,defender);
  const fly = {kind:'fly',unit:attacker.id,to:target.id,carry:false};
  assert.deepEqual(battleStrength(state,fly),{attack:2,defense:2});
  assert.ok(beginAction(state,fly));
  assert.equal(attacker.at,home.id);
  assert.equal(defender.at,target.id);

  state.units.push({...attacker,id:101,used:false});
  assert.ok(beginAction(state,{kind:'fuel'}));
  attacker.used = false;
  assert.deepEqual(battleStrength(state,fly),{attack:3,defense:2});
  assert.ok(beginAction(state,fly));
  assert.equal(attacker.at,target.id);
  assert.notEqual(defender.at,target.id);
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
  assert.ok(beginAction(state,{...attack,order:true}));
  assert.equal(tile.owner,0);
  assert.equal(state.players[0].hand.length,0);
});

test('Eine alte, noch nicht ausgeführte Würfelaktion lässt sich nach dem Laden neu wählen', () => {
  const state = game();
  const player = state.players[0];
  player.copied = true;
  const action = available(state).find(action => action.kind === 'fly' && !action.carry);
  const energy = player.balance.energy;
  const culture = player.balance.culture;
  state.pending = {action,bonus:true};
  restoreCampaign(state);
  assert.equal(state.pending,undefined);
  assert.equal(player.copied,false);
  assert.equal(player.balance.energy,energy);
  assert.equal(player.balance.culture,culture + 2);
  assert.ok(beginAction(state,action));
});

test('Bot-Stapel liefern bei gleichem Startwert dieselben Ergebnisse und enden am gesetzten Limit', () => {
  const a = simulationStats(2);
  const b = simulationStats(2);
  for (let index = 0; index < 3; index++) {
    simulateOne(a,30973 + index * 19703,40);
    simulateOne(b,30973 + index * 19703,40);
  }
  assert.deepEqual(a,b);
  assert.equal(a.finished,3);
  assert.equal(a.seats.reduce((total,seat) => total + seat.wins,0),3 - a.draws);
  assert.ok(a.terraformStages > 0);
  assert.ok(a.coronations > 0);
  const limit = simulationStats(6);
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
