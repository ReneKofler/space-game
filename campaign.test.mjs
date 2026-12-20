import test from 'node:test';
import assert from 'node:assert/strict';
import {
  acceptDice, available, beginAction, canCopy, chooseCard, diceCount, imperialControl, neighbors,
  newCampaign, reroll, restoreCampaign, usefulFaces, warAllowed
} from './src/campaign.ts';
import { botTurn, simulateOne, simulationStats } from './src/campaign-bots.ts';

const seats = [{ name:'Nova', pilot:'human' }, { name:'Orion', pilot:'balanced' }];
const game = () => newCampaign(seats, 30973);

test('Hexkarte, Startkarten und reproduzierbarer Aufbau für zwei bis sechs Spieler', () => {
  for (let count = 2; count <= 6; count++) {
    const roster = Array.from({length:count}, (_,i) => ({name:'Basis ' + i,pilot:'balanced'}));
    const state = newCampaign(roster,42);
    assert.deepEqual(state,newCampaign(roster,42));
    assert.equal(state.tiles.length,count < 5 ? 37 : 61);
    for (const [index, player] of state.players.entries()) {
      assert.equal(new Set(player.startCards).size,2);
      assert.equal(state.units.filter(unit => unit.owner === index && unit.kind === 'rocket').length,2);
      assert.equal(state.tiles[player.home].owner,index);
      assert.equal(new Set(neighbors(state,state.tiles[player.home]).map(tile => tile.kind)).size,3);
      assert.equal(diceCount(player),3);
    }
  }
});

test('Beim Flug bleiben ausgewählte Würfel liegen und nach drei Würfen folgt eine Kartenwahl', () => {
  const state = game();
  const action = available(state).find(action => action.kind === 'fly' && !action.carry);
  const old = state.players[0].balance.energy;
  assert.ok(beginAction(state,action));
  assert.equal(state.pending.dice.length,3);
  const first = state.pending.dice[0];
  assert.ok(reroll(state,[1,2]));
  assert.equal(state.pending.dice[0],first);
  assert.ok(reroll(state,[0,1,2]));
  assert.equal(reroll(state,[0]),false);
  assert.equal(acceptDice(state,[0,1,2]),false);
  state.pending.dice[0] = 'thrust';
  assert.ok(acceptDice(state,[0]));
  assert.equal(state.current,0);
  assert.equal(state.offer.cards.length,2);
  assert.ok(chooseCard(state,0));
  assert.equal(state.current,1);
  assert.equal(state.players[0].balance.energy,old - 1 + (state.tiles[action.to].kind === 'gas' ? 3 : 0));
});

test('Kulturfortschritt erhöht permanent die Würfelzahl; eine Kopie verbraucht Vorrat und keinen normalen Zug', () => {
  const state = game();
  beginAction(state,{kind:'sell',resource:'energy',quantity:1});
  assert.equal(state.current,1);
  const player = state.players[1];
  player.balance.culture = 2;
  player.exploredCulture = 8;
  const copied = {kind:'sell',resource:'energy',quantity:1};
  assert.ok(canCopy(state,copied));
  assert.ok(beginAction(state,copied,true));
  assert.equal(player.balance.culture,0);
  assert.equal(diceCount(player),5);
  assert.equal(state.current,1);
  assert.equal(state.turn,1);
  assert.equal(canCopy(state,copied),false);
});

test('Ein Bodenangriff braucht freien Orbit; zwei Heimatplaneten bringen den Titel', () => {
  const state = game();
  const home = state.tiles[state.players[1].home];
  const rocket = state.units.find(unit => unit.owner === 0);
  const attacker = {kind:'invade',unit:rocket.id};
  rocket.at = home.id;
  rocket.cargo = true;
  home.troops = 2;
  state.turn = 5;
  const energyBefore = state.players[0].balance.energy;
  state.units.push({id:99,owner:1,at:home.id,kind:'ship',used:false,cargo:false});
  assert.equal(beginAction(state,attacker),false);
  state.units.pop();
  assert.ok(beginAction(state,attacker));
  state.pending.dice = ['aim','aim','shield'];
  assert.ok(acceptDice(state,[0,1]));
  assert.equal(home.owner,0);
  assert.equal(state.winner,null);
  assert.deepEqual(state.imperator,{player:0,since:1});
  assert.equal(state.players[0].balance.energy,energyBefore + 1);
  assert.equal(state.homeCaptures,1);
});

function endRound(state) {
  state.turn = state.players.length * 3 - 1;
  assert.ok(beginAction(state,{kind:'fuel'}));
}

test('Drei volle Amtsrunden und zwei Drittel aller besetzbaren Planeten sind beide nötig', () => {
  const state = game();
  const requirement = imperialControl(state,0);
  assert.equal(requirement.victory,Math.ceil(requirement.total * 2 / 3));
  assert.ok(requirement.total < state.tiles.length);
  state.imperator = {player:0,since:1};
  const own = state.tiles[state.players[0].home];
  const claims = state.tiles.filter(tile => tile.kind !== 'void' && tile.id !== own.id && tile.home === null);
  for (const tile of claims.slice(0,requirement.victory - 1)) tile.owner = 0;
  state.round = 3;
  endRound(state);
  assert.equal(state.winner,null);
  assert.equal(state.round,4);
  assert.equal(state.quotaReached,true);
  assert.equal(state.reignSurvived,false);
  claims[requirement.victory - 2].owner = null;
  endRound(state);
  assert.equal(state.winner,null);
  assert.equal(state.round,5);
  assert.equal(state.reignSurvived,true);
  claims[requirement.victory - 2].owner = 0;
  endRound(state);
  assert.equal(state.winner,0);
});

test('Die Waffenruhe blockiert Bodenangriffe und lässt fremde Schiffe ohne Gefecht passieren', () => {
  const state = newCampaign([...seats,{name:'Vega',pilot:'human'}],51);
  state.current = 1;
  state.imperator = {player:0,since:1};
  const base = state.tiles[state.players[1].home];
  const target = neighbors(state,base)[0];
  target.kind = 'habitat';
  target.owner = 2;
  target.visited = target.revealed = true;
  const transport = state.units.find(unit => unit.owner === 1);
  transport.at = target.id;
  transport.cargo = true;
  const fleet = { id:99,owner:1,kind:'ship',at:base.id,used:false,cargo:false };
  const ally = { ...fleet,id:100,owner:2,at:target.id };
  state.units.push(fleet,ally);
  assert.equal(warAllowed(state,1,2),false);
  assert.equal(warAllowed(state,0,2),true);
  assert.equal(beginAction(state,{kind:'invade',unit:transport.id}),false);
  const fly = {kind:'fly',unit:fleet.id,to:target.id,carry:false};
  assert.ok(!usefulFaces(state,fly).includes('aim'));
  assert.ok(beginAction(state,fly));
  assert.ok(acceptDice(state,[]));
  assert.equal(fleet.at,target.id);
  assert.equal(ally.at,target.id);
});

test('Die Eroberung seiner Heimat setzt den Imperator sofort ab', () => {
  const state = game();
  state.imperator = { player:1,since:1 };
  const home = state.tiles[state.players[1].home];
  home.troops = 0;
  const rocket = state.units.find(unit => unit.owner === 0);
  rocket.at = home.id;
  rocket.cargo = true;
  assert.ok(beginAction(state,{kind:'invade',unit:rocket.id}));
  assert.ok(acceptDice(state,[]));
  assert.equal(state.imperator,null);
  assert.equal(state.dethronements,1);
  assert.equal(home.owner,0);
});

test('Eine unter dem früheren Ziel beendete Partie läuft nach dem Laden weiter', () => {
  const state = game();
  delete state.coronations;
  delete state.dethronements;
  delete state.imperator;
  state.winner = 0;
  state.turn = 6;
  restoreCampaign(state);
  assert.equal(state.winner,null);
  assert.equal(state.imperator,null);
  assert.equal(state.round,2);
  assert.equal(state.turn,0);
});

test('Der Angriffsbonus des Imperators überwindet eine sonst gleich starke Verteidigung', () => {
  const state = game();
  state.imperator = { player:0,since:1 };
  const home = state.tiles[state.players[1].home];
  home.troops = 1;
  const rocket = state.units.find(unit => unit.owner === 0);
  rocket.at = home.id;
  rocket.cargo = true;
  assert.ok(beginAction(state,{kind:'invade',unit:rocket.id}));
  assert.ok(acceptDice(state,[]));
  assert.equal(home.owner,0);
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
  assert.ok(a.homeCaptures > 0);
  const limit = simulationStats(6);
  assert.equal(simulateOne(limit,3,1).round,2);
  assert.equal(limit.draws,1);
});

test('Ein Bot beendet seinen Erkundungszug einschließlich Würfeln und Kartenwahl', () => {
  const state = game();
  botTurn(state,'balanced');
  assert.equal(state.turn,1);
  assert.equal(state.pending,undefined);
  assert.equal(state.offer,undefined);
});
