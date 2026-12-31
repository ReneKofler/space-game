import test from 'node:test';
import assert from 'node:assert/strict';
import {
  available, battleStrength, beginAction, buyFleetMove, chooseCard, choosePortalExit, coronationWorlds, describeAction, distance,
  disbandArmy, exchangeCard, finishPlayerRound, fleetMovement, flightBlocker, formArmy, handLimit, handLimitCardActions, imperialControl, isBlockaded, isColony, marketMoneyChange, marketQuote, neighbors, newCampaign, neutralFleet, orbitalHarvestYield, prepareBattle, price,
  portalExits, restoreCampaign, rewardCardActions, roundIncomeDetails, roundIncomeForecast, productionYield, surfaceSlots, terraformBlocker, terraformRequirement, transferTroops, troopAdvantage, troopCount, useHandLimitCard, useRewardCard, victoryWorlds
} from './src/campaign.ts';
import { botTurn, racePairings, roundRobinGames, simulateOne, simulateRoundRobinGame, simulationStats } from './src/campaign-bots.ts';
import { races } from './src/races.ts';
import { cards, cardIds } from './src/campaign-data.ts';
import { simulateSeries } from './src/simulation.ts';

const seats = [{ name:'Nova', pilot:'human' }, { name:'Orion', pilot:'balanced' }];
const game = () => newCampaign(seats, 30973);
const sellEnergy = {kind:'sell',resource:'energy',quantity:1};

test('Zufallsserie ist reproduzierbar und zählt Fähigkeitsvergleiche getrennt', () => {
  const config = {
    games:24,players:3,rounds:2,seed:30973,pilots:['industry','balanced','aggressive'],
    rules:{extraMilitary:true,extraResources:true,revealMap:true,imperatorSeat:2},
    compareAbilities:true
  };
  const run = options => {
    let report;
    for (const update of simulateSeries(options)) {
      if (update.done) report = update;
    }
    return report;
  };
  const report = run(config);
  assert.deepEqual(run(config),report);
  assert.deepEqual(run({...config,compareAbilities:false}).matches,report.matches);
  assert.equal(report.matches.finished,24);
  assert.equal(report.matches.draws,24);
  assert.ok(report.matches.seats.every(seat => seat.games === 24));
  assert.ok(Object.values(report.matches.strategies).every(strategy => strategy.games === 24));
  assert.equal(report.abilities.reduce((total,row) => total + row.games,0),24 * 3 * 2);
  assert.equal(run({...config,rules:{disableRaceAbilities:true}}).abilities.length,0);
});

test('Fähigkeitsvergleich deaktiviert genau eine Fähigkeit auf genau einem Startplatz', () => {
  const state = newCampaign(seats.map(seat => ({...seat,race:'greys'})),30973);
  state.abilityTrial = {seat:0,ability:1};
  assert.equal(price(state,{kind:'research'}).culture,2);
  finishPlayerRound(state);
  assert.equal(state.current,1);
  assert.equal(price(state,{kind:'research'}).culture,1);
  finishPlayerRound(state);
  assert.equal(state.players[0].balance.culture,state.players[1].balance.culture);
});

test('Alte Spielstände laden das Robotervolk als Syntronen', () => {
  const state = newCampaign([{...seats[0],name:'Syntronen 1',race:'syntronen'},seats[1]],30973);
  const [player] = state.players;
  const home = state.tiles[player.home];
  player.race = 'khoran';
  player.name = home.name = 'Khoran 1';
  state.log = ['Khoran 1 baut eine Raumstation.'];
  home.khoranSiteUsed = true;
  restoreCampaign(state);
  assert.equal(player.race,'syntronen');
  assert.equal(player.name,'Syntronen 1');
  assert.equal(home.name,'Syntronen 1');
  assert.equal(home.syntronenSiteUsed,true);
  assert.equal(home.khoranSiteUsed,undefined);
  assert.equal(state.log[0],'Syntronen 1 baut eine Raumstation.');
});

test('Kampfschiffe vertreiben Forschungsschiffe in ein Nachbarfeld ohne Würfel oder Verluste', () => {
  const state = game();
  const target = state.tiles.find(tile => tile.kind === 'habitat');
  const from = neighbors(state,target).find(tile => tile.kind !== 'home' && tile.wormholeTo === undefined);
  Object.assign(target,{revealed:true,visited:true});
  const attacker = addCarrier(state,0,from.id,[],'fighter');
  const scientist = state.units.find(unit => unit.owner === 1 && unit.kind === 'rocket');
  scientist.at = target.id;
  assert.ok(beginAction(state,{kind:'fly',unit:attacker.id,to:target.id,carry:false}));
  assert.equal(attacker.at,target.id);
  assert.ok(state.units.includes(scientist));
  assert.ok(neighbors(state,target).some(tile => tile.id === scientist.at));
  assert.equal(state.lastBattle,undefined);
  assert.match(state.log[0],/vertrieben/);
});

test('Syntronen nutzen eine freie Relaisbewegung und sparen beim ersten Bauplatzaufschlag', () => {
  const state = newCampaign([{...seats[0],race:'syntronen'},seats[1]],30973);
  const player = state.players[0];
  const origin = state.tiles.find(tile => tile.kind === 'void' && tile.wormholeTo === undefined && tile.feature !== 'nexus');
  const target = neighbors(state,origin).find(tile => tile.kind !== 'home' && tile.wormholeTo === undefined);
  Object.assign(origin,{stationOwner:0,revealed:true,visited:true});
  Object.assign(target,{revealed:true,visited:true});
  state.players[1].passed = true;
  const ship = state.units.find(unit => unit.owner === 0);
  ship.at = origin.id;
  player.balance.energy = 0;
  assert.ok(beginAction(state,{kind:'fly',unit:ship.id,to:target.id,carry:false,relayFree:true}));
  assert.equal(player.balance.energy,0);
  assert.equal(player.relayUsed,true);
  const tile = state.tiles[player.home];
  const build = {kind:'buildProduction',tile:tile.id,building:'bank'};
  assert.equal(price(state,build,3).culture,1);
  assert.ok(beginAction(state,build,3));
  assert.equal(player.balance.culture,1);
  assert.equal(price(state,{...build,building:'plant'},2).culture,2);
  assert.equal(price(state,{kind:'troop',tile:tile.id,troop:'swarm'}).money,0);
});

test('Mycelia tauschen einmal pro Runde direkt und fördern blockierte Kolonien', () => {
  const state = newCampaign([{...seats[0],race:'mycelia'},seats[1]],30973);
  const player = state.players[0];
  const action = {kind:'biosphere',from:'money',to:'energy'};
  const initial = {...player.balance};
  assert.ok(beginAction(state,action));
  assert.equal(state.current,0);
  assert.equal(player.balance.energy,initial.energy + 1);
  assert.equal(player.balance.money,initial.money - 1);
  assert.equal(beginAction(state,action),false);
  const sector = worlds(state,0,1)[0];
  addCarrier(state,1,sector.id);
  assert.equal(roundIncomeDetails(state)[0].sources.find(source => source.label === 'Sporen-Aussaat')?.amount,1);
  endRound(state);
  state.current = 0;
  assert.ok(beginAction(state,action));
});

test('Eine Zwergplanetensiedlung verbraucht das Forschungsschiff und liefert Kultur am Rundenende', () => {
  const state = game();
  const planet = state.tiles.find(tile => tile.feature === 'dwarf');
  const [researchShip] = state.units.filter(unit => unit.owner === 0);
  const fighter = addCarrier(state,0,planet.id,[],'fighter');
  Object.assign(researchShip,{at:planet.id});
  Object.assign(planet,{revealed:true,visited:true});
  const player = state.players[0];
  const energyBefore = player.balance.energy;
  assert.equal(orbitalHarvestYield(state,planet),2);
  assert.equal(beginAction(state,{kind:'land',unit:fighter.id}),false);
  assert.ok(beginAction(state,{kind:'land',unit:researchShip.id}));
  assert.equal(planet.owner,0);
  assert.equal(state.units.includes(researchShip),false);
  assert.equal(player.balance.energy,energyBefore - 2);
  assert.equal(orbitalHarvestYield(state,planet),0);
  assert.equal(imperialControl(state,0).held,0);
  assert.ok(!available({...state,current:0}).some(action => 'tile' in action && action.tile === planet.id &&
    (action.kind === 'outpost' || action.kind === 'terraform')));
  const cultureBefore = player.balance.culture;
  endRound(state);
  assert.equal(player.balance.culture,cultureBefore + 3);
  assert.equal(roundIncomeDetails(state)[0].sources.find(source => source.label === 'Zwergplanet')?.amount,2);
  addCarrier(state,1,planet.id);
  assert.equal(roundIncomeDetails(state)[0].sources.some(source => source.label === 'Zwergplanet'),false);
});

test('Startregeln verdoppeln Vorräte und stellen allen Spielern zusätzliches einsatzbereites Militär bereit', () => {
  const normal = game();
  const rules = {extraMilitary:true,extraResources:true,revealMap:true};
  const state = restoreCampaign(JSON.parse(JSON.stringify(newCampaign(seats,30973,rules))));
  assert.deepEqual(state.startRules,rules);
  assert.ok(state.tiles.every(tile => tile.revealed));
  assert.deepEqual(state.tiles.map(tile => tile.visited),normal.tiles.map(tile => tile.visited));
  for (const [owner,player] of state.players.entries()) {
    const home = state.tiles[player.home];
    assert.deepEqual(player.balance,{energy:8,metal:8,culture:4,money:8});
    assert.deepEqual(state.units.filter(unit => unit.owner === owner && unit.kind === 'ship').map(unit => unit.shipClass),['fighter','cruiser']);
    assert.equal(troopCount(home,'infantry'),2);
    assert.equal(troopCount(home,'tank'),1);
    assert.equal(troopCount(home,'swarm'),1);
    assert.deepEqual(fleetMovement(state,owner),{free:6,total:6});
    assert.deepEqual(normal.players[owner].balance,{energy:4,metal:4,culture:2,money:4});
  }
});

test('Deaktivierte Völkerfähigkeiten betreffen Preise, Erträge und die Astari-Siedlungsregeln', () => {
  const roster = [{...seats[0],race:'lights'},{...seats[1],race:'greys'}];
  const state = newCampaign(roster,30973,{disableRaceAbilities:true});
  const home = state.tiles[state.players[0].home];
  const target = state.tiles.find(tile => tile.kind === 'ore');
  const ship = state.units.find(unit => unit.owner === 0);
  ship.at = target.id;
  assert.equal(home.spaceHabitat,true);
  assert.equal(productionYield(home,'university'),2);
  assert.equal(orbitalHarvestYield(state,target),0);
  assert.ok(available(state).some(action => action.kind === 'land' && action.unit === ship.id));
  assert.equal(roundIncomeDetails(state)[1].sources.some(source => source.label === 'Wissensnetz'),false);
  state.current = 1;
  assert.equal(price(state,{kind:'research'}).culture,2);
});

test('Ein Startimperator behält den Titel bis zum dritten Rundenende auch ohne Startkolonien', () => {
  const state = newCampaign(seats,30973,{imperatorSeat:1});
  assert.deepEqual(state.imperator,{player:1,since:0,startingTitle:true});
  assert.equal(state.nexusOwner,undefined);
  assert.equal(imperialControl(state,1).held,0);
  const planet = worlds(state,1,1)[0];
  const attacker = addCarrier(state,0,planet.id);
  assert.ok(beginAction(state,{kind:'bombard',unit:attacker.id,target:'suppress'}));
  state.current = 0;
  assert.ok(beginAction(state,{kind:'bombard',unit:attacker.id,target:'terraform'}));
  assert.equal(state.imperator.player,1);
  endRound(state);
  endRound(state);
  assert.equal(state.imperator.player,1);
  endRound(state);
  assert.equal(state.imperator,null);
  assert.equal(state.reignTimeouts,1);
  assert.equal(newCampaign(seats,30973,{imperatorSeat:2}).imperator,null);
});

test('Beim Handkartenlimit bleiben gültige Installationen möglich', () => {
  const state = game();
  const player = state.players[0];
  player.hand = ['bastion',...Array(handLimit).fill('pact')];
  state.discarding = true;
  const action = {kind:'tech',tile:player.home,card:'bastion'};
  assert.deepEqual(handLimitCardActions(state,0),[action]);
  assert.equal(useHandLimitCard(state,0,{...action,tile:state.players[1].home}),false);
  assert.ok(useHandLimitCard(state,0,action));
  assert.deepEqual(state.tiles[player.home].tech,['bastion']);
  assert.equal(player.hand.length,handLimit);
  assert.equal(state.discarding,undefined);
  assert.equal(state.turnsPlayed,1);
});

test('Die Orbitalwerft-Karte errichtet eine reguläre Werft ohne Ressourcen oder Bauplatz', () => {
  const state = game();
  const player = state.players[0];
  const [tile] = worlds(state,0,1);
  const oldBalance = {...player.balance};
  const oldSlots = surfaceSlots(tile);
  player.hand = ['yard','yard'];
  assert.ok(beginAction(state,{kind:'tech',tile:tile.id,card:'yard'}));
  assert.equal(tile.shipyard,true);
  assert.deepEqual(tile.tech,[]);
  assert.deepEqual(surfaceSlots(tile),oldSlots);
  assert.deepEqual(player.balance,oldBalance);
  state.current = 0;
  assert.ok(available(state).some(action => action.kind === 'ship' && action.tile === tile.id));
  assert.ok(!available(state).some(action => action.kind === 'tech' && action.card === 'yard' && action.tile === tile.id));
});

test('Eine Orbitalwerft passt auch über einen voll bebauten Planeten und nutzt den Grundpreis', () => {
  const state = game();
  const player = state.players[0];
  const home = state.tiles[player.home];
  assert.equal(home.shipyard,true);
  assert.deepEqual(surfaceSlots(home),['headquarters',null,null,null]);
  const [tile] = worlds(state,0,1);
  Object.assign(tile,{terraforming:0,production:['bank'],buildingSites:{bank:1}});
  const action = {kind:'shipyard',tile:tile.id};
  assert.deepEqual(surfaceSlots(tile),['outpost','bank']);
  assert.deepEqual(price(state,action,3),{metal:2,money:2,culture:1});
  assert.ok(beginAction(state,action));
  assert.equal(tile.shipyard,true);
  assert.deepEqual(surfaceSlots(tile),['outpost','bank']);
  assert.deepEqual(tile.buildingSites,{bank:1});
});

test('Bestehende Werften werden in den Orbit verschoben und geben ihren alten Bauplatz frei', () => {
  const state = game();
  const home = state.tiles[state.players[0].home];
  delete home.shipyard;
  const [tile] = worlds(state,0,1);
  Object.assign(tile,{terraforming:1,shipyard:true,production:['bank'],buildingSites:{shipyard:1,bank:2}});
  restoreCampaign(state);
  assert.equal(home.shipyard,true);
  assert.equal(tile.shipyard,true);
  assert.deepEqual(surfaceSlots(tile),['outpost',null,'bank']);
  assert.deepEqual(tile.buildingSites,{bank:2});
});

test('Eine angebotene Karte kann bei voller Hand direkt eingetauscht werden', () => {
  const state = game();
  const player = state.players[0];
  player.hand = Array(handLimit).fill('yard');
  state.offer = {cards:['bastion','refinery'],action:{kind:'research'},reward:'research'};
  const culture = player.balance.culture;
  state.rng = 500;
  assert.ok(useRewardCard(state,0,{kind:'exchange'}));
  assert.equal(player.balance.culture,culture + 2);
  assert.deepEqual(player.hand,Array(handLimit).fill('yard'));
  assert.deepEqual(state.discard,['refinery','bastion']);
  assert.equal(state.discarding,undefined);
  assert.equal(state.turnsPlayed,1);
  assert.equal(state.current,1);
});

test('Handel lässt ein Kartenangebot offen und Passen überspringt es für den richtigen Spieler', () => {
  const state = game();
  const offer = {cards:['shield','depot'],exchanges:['culture','metal'],action:{kind:'research'},reward:'research'};
  state.offer = offer;
  assert.equal(finishPlayerRound(state),false);
  assert.ok(beginAction(state,{kind:'buy',resource:'energy',quantity:1}));
  assert.equal(state.offer,offer);
  assert.equal(state.current,0);
  assert.equal(state.turnsPlayed,0);
  assert.equal(state.players[0].balance.energy,5);
  assert.equal(beginAction(state,{kind:'research'}),false);
  assert.ok(finishPlayerRound(state,{skipOffer:true}));
  assert.equal(state.offer,undefined);
  assert.deepEqual(state.discard,['shield','depot']);
  assert.equal(state.current,1);
  assert.equal(state.turnsPlayed,1);
  assert.equal(state.players[0].passed,true);
  assert.equal(state.players[1].passed,undefined);
});

test('Forschung weist Tauscheffekte beim Ziehen zu und löst den sichtbaren Effekt ohne Neuwurf ein', () => {
  const state = game();
  state.deck = ['yard','reserve','bastion'];
  state.rng = 1500;
  assert.ok(beginAction(state,{kind:'research'}));
  assert.equal(state.offer.exchanges.length,3);
  assert.equal(state.offer.exchanges[0],'fleetMove');
  const afterDraw = state.rng;
  assert.ok(useRewardCard(state,0,{kind:'exchange'}));
  assert.equal(state.rng,afterDraw);
  assert.equal(fleetMovement(state,0).free,5);
});

test('Gleiche Kartentypen behalten beim Aufnehmen, Laden und Ausspielen ihre eigenen Tauscheffekte', () => {
  const state = game();
  const player = state.players[0];
  player.hand = ['bastion'];
  player.handExchanges = ['energy'];
  state.offer = {cards:['bastion'],exchanges:['money'],action:{kind:'research'},reward:'research'};
  assert.ok(chooseCard(state,0));
  assert.deepEqual(player.handExchanges,['energy','money']);
  const saved = restoreCampaign(structuredClone(state));
  assert.deepEqual(saved.players[0].handExchanges,['energy','money']);
  saved.players[0].hand.push(...Array(handLimit - 1).fill('pact'));
  saved.players[0].handExchanges.push(...Array(handLimit - 1).fill('culture'));
  saved.current = 0;
  saved.discarding = true;
  assert.ok(useHandLimitCard(saved,1,{kind:'tech',tile:player.home,card:'bastion'}));
  assert.equal(saved.players[0].handExchanges[0],'energy');
  saved.current = 0;
  const energy = saved.players[0].balance.energy;
  assert.ok(exchangeCard(saved,0));
  assert.equal(saved.players[0].balance.energy,energy + 2);
});

test('Söldner verschwinden nach drei eigenen Zügen auch aus einer eroberten Garnison', () => {
  const state = game();
  const [player] = state.players;
  const nexus = state.tiles.find(tile => tile.feature === 'nexus');
  player.hand = ['pact'];
  assert.ok(beginAction(state,{kind:'tech',tile:player.home,card:'pact'}));
  const cruiser = state.units.find(unit => unit.mercenaryTurns !== undefined);
  assert.equal(cruiser.mercenaryTurns,3);
  assert.deepEqual(cruiser.embarked,['infantry']);
  assert.ok(finishPlayerRound(state));
  assert.equal(cruiser.mercenaryTurns,3);
  cruiser.at = nexus.id;
  assert.ok(beginAction(state,{kind:'invade',unit:cruiser.id}));
  assert.equal(state.nexusOwner,0);
  assert.deepEqual(nexus.mercenaryInfantry,[2]);
  assert.equal(troopCount(nexus,'infantry'),1);
  assert.ok(beginAction(state,{kind:'troop',tile:player.home}));
  assert.equal(cruiser.mercenaryTurns,1);
  assert.equal(troopCount(nexus,'infantry'),1);
  nexus.troops++;
  assert.ok(finishPlayerRound(state));
  assert.equal(state.units.includes(cruiser),false);
  assert.equal(nexus.mercenaryInfantry,undefined);
  assert.equal(troopCount(nexus,'infantry'),1);
});

test('Terraforming-Kosten wachsen mit jeder geplanten Stufe', () => {
  const state = game();
  const [tile] = worlds(state,0,1);
  tile.terraformLimit = 3;
  const action = {kind:'terraform',tile:tile.id};
  for (const [stage,expected] of [
    [0,{energy:2,metal:1,money:0}],
    [1,{energy:3,metal:2,money:0}],
    [2,{energy:4,metal:3,money:0,culture:2}]
  ]) {
    tile.terraforming = stage;
    assert.deepEqual(price(state,action),expected);
  }
});

test('Sektorsonde deckt Nachbarn ohne Erstbesuch auf, Notfallsprung bringt ein Schiff heim', () => {
  const state = game();
  const player = state.players[0];
  const home = state.tiles[player.home];
  const nearby = neighbors(state,home);
  for (const tile of nearby) Object.assign(tile,{revealed:false,visited:false});
  player.hand = ['probe','retreat'];
  assert.ok(beginAction(state,{kind:'tech',tile:home.id,card:'probe'}));
  assert.equal(nearby.filter(tile => tile.revealed).length,Math.min(3,nearby.length));
  assert.ok(nearby.every(tile => !tile.visited));
  takeFlight(state);
  const rocket = state.units.find(unit => unit.owner === 0 && unit.kind === 'rocket');
  rocket.at = nearby[0].id;
  const energy = player.balance.energy;
  const moves = fleetMovement(state,0).free;
  assert.ok(beginAction(state,{kind:'tech',tile:nearby[0].id,card:'retreat'}));
  assert.equal(rocket.at,home.id);
  assert.equal(player.balance.energy,energy);
  assert.equal(fleetMovement(state,0).free,moves);
});

test('Feldreparatur stellt ein tatsächlich bombardiertes Produktionsgebäude wieder her', () => {
  const state = game();
  const [tile] = worlds(state,0,1);
  Object.assign(tile,{suppressed:true,production:['bank'],buildingSites:{bank:1}});
  const ship = addCarrier(state,1,tile.id,[],'destroyer');
  state.current = 1;
  assert.ok(beginAction(state,{kind:'bombard',unit:ship.id,target:'production:bank'}));
  assert.equal(tile.bombardedBuilding,'bank');
  const action = {kind:'tech',tile:tile.id,card:'repair'};
  state.players[0].hand = ['repair'];
  assert.equal(beginAction(state,action),false);
  ship.at = state.players[1].home;
  assert.ok(beginAction(state,action));
  assert.deepEqual(tile.production,['bank']);
  assert.equal(tile.bombardedBuilding,undefined);
  assert.ok(surfaceSlots(tile).includes('bank'));
});

test('Störsender wird für genau einen echten Orbitkampf verbraucht', () => {
  const state = game();
  const tile = state.tiles.find(tile => tile.feature === 'ruins');
  const home = state.players[0].home;
  state.players[0].hand = ['jammer'];
  assert.ok(beginAction(state,{kind:'tech',tile:home,card:'jammer'}));
  takeFlight(state);
  const ship = addCarrier(state,0,neighbors(state,tile)[0].id,[],'cruiser');
  addCarrier(state,1,tile.id,[],'cruiser');
  const action = {kind:'fly',unit:ship.id,to:tile.id,carry:false};
  const baseline = structuredClone(state);
  delete baseline.players[0].jammerReady;
  assert.ok(beginAction(baseline,action));
  assert.ok(beginAction(state,action));
  assert.equal(state.players[0].jammerReady,undefined);
  assert.equal(state.lastBattle.jammed,true);
  assert.equal(state.lastBattle.defenseUnits[0].value,1);
  assert.equal(baseline.lastBattle.defenseUnits[0].value,3);
});

test('Industrieauftrag und Versorgungsdepot erscheinen als getrennte Ertragsquellen', () => {
  const state = game();
  const [tile] = worlds(state,0,1);
  tile.production = ['bank','plant'];
  state.players[0].hand = ['industry','depot'];
  assert.ok(beginAction(state,{kind:'tech',tile:tile.id,card:'industry'}));
  takeFlight(state);
  assert.ok(beginAction(state,{kind:'tech',tile:tile.id,card:'depot'}));
  const [report] = roundIncomeDetails(state);
  assert.equal(report.sources.filter(source => source.label === 'Industrieauftrag').length,2);
  assert.equal(report.sources.find(source => source.label === 'Versorgungsdepot').amount,1);
  endRound(state);
  assert.ok(!tile.tech.includes('industry'));
  assert.ok(tile.tech.includes('depot'));
});

test('Schutzkuppel stoppt ein Bombardement und Feldlazarett verhindert einen Bodenverlust', () => {
  const state = game();
  const [tile] = worlds(state,1,1);
  tile.troops = 1;
  state.players[1].hand = ['shield','hospital'];
  state.current = 1;
  assert.ok(beginAction(state,{kind:'tech',tile:tile.id,card:'shield'}));
  takeFlight(state);
  assert.ok(beginAction(state,{kind:'tech',tile:tile.id,card:'hospital'}));
  const ship = addCarrier(state,0,tile.id,['tank'],'destroyer');
  assert.ok(beginAction(state,{kind:'bombard',unit:ship.id,target:'suppress'}));
  assert.ok(!tile.suppressed);
  assert.ok(!tile.tech.includes('shield'));
  takeFlight(state);
  assert.ok(beginAction(state,{kind:'invade',unit:ship.id}));
  assert.equal(troopCount(tile),1);
  assert.equal(state.lastBattle.preventedDefenderLosses,1);
  assert.ok(!tile.tech.includes('hospital'));
});

test('Stationsmodul und Signalobservatorium werten eine normale Raumstation auf', () => {
  const state = game();
  const station = state.tiles.find(tile => tile.kind === 'void' && tile.feature !== 'nexus');
  Object.assign(station,{stationOwner:0,revealed:true});
  state.players[0].hand = ['stationModule','observatory'];
  const before = roundIncomeForecast(state)[0].culture;
  assert.ok(beginAction(state,{kind:'tech',tile:station.id,card:'stationModule'}));
  assert.equal(station.stationLevel,2);
  takeFlight(state);
  assert.ok(beginAction(state,{kind:'tech',tile:station.id,card:'observatory'}));
  assert.equal(roundIncomeForecast(state)[0].culture,before + 1);
});

test('Bergungsteam erschöpft Trümmer und Pionierlandung nutzt das Forschungsschiff für den Außenposten', () => {
  const state = game();
  const player = state.players[0];
  const debris = state.tiles.find(tile => tile.kind === 'asteroid');
  const planet = state.tiles.find(tile => tile.kind === 'ore');
  const [rocket] = state.units;
  Object.assign(debris,{asteroidDebris:true,kind:'void',revealed:true});
  player.hand = ['salvage','salvage','pioneers'];
  rocket.at = debris.id;
  const metal = player.balance.metal;
  const action = {kind:'tech',tile:debris.id,card:'salvage'};
  assert.ok(beginAction(state,action));
  assert.equal(player.balance.metal,metal + 2);
  takeFlight(state);
  assert.equal(beginAction(state,action),false);
  assert.ok(debris.asteroidDebris);
  rocket.at = planet.id;
  const energy = player.balance.energy;
  assert.ok(beginAction(state,{kind:'tech',tile:planet.id,card:'pioneers'}));
  assert.equal(planet.owner,0);
  assert.ok(planet.outpost);
  assert.equal(state.units.includes(rocket),false);
  assert.equal(player.balance.energy,energy);
  assert.equal(state.offer.reward,'outpost');
});

test('Handelskorridor vergünstigt drei Einkäufe und Veteranenkader beachtet das Panzerlimit', () => {
  const state = game();
  const player = state.players[0];
  const home = state.tiles[player.home];
  player.hand = ['tradeRoute','veterans'];
  assert.ok(beginAction(state,{kind:'tech',tile:home.id,card:'tradeRoute'}));
  takeFlight(state);
  player.balance.money = 9;
  for (const resource of ['energy','metal','culture']) {
    const action = {kind:'buy',resource,quantity:1};
    assert.equal(marketMoneyChange(state,action),-1);
    assert.ok(beginAction(state,action));
  }
  assert.equal(player.balance.money,6);
  assert.equal(marketMoneyChange(state,{kind:'buy',resource:'metal',quantity:1}),-2);
  home.specialists = {tank:2};
  const veterans = {kind:'tech',tile:home.id,card:'veterans'};
  assert.equal(beginAction(state,veterans),false);
  home.specialists.tank = 0;
  assert.ok(beginAction(state,veterans));
  assert.equal(troopCount(home,'tank'),1);
  assert.equal(troopCount(home,'infantry'),0);
});

test('Blockadekonvoi liefert nur den Außenpostenertrag und verfällt am Rundenende', () => {
  const state = game();
  const [tile] = worlds(state,0,1);
  tile.production = ['bank'];
  addCarrier(state,1,tile.id,[],'fighter');
  state.players[0].hand = ['convoy'];
  const action = {kind:'tech',tile:tile.id,card:'convoy'};
  tile.suppressed = true;
  assert.equal(beginAction(state,action),false);
  delete tile.suppressed;
  assert.ok(beginAction(state,action));
  const [report] = roundIncomeDetails(state);
  assert.equal(report.sources.find(source => source.label === 'Blockadekonvoi').amount,1 + tile.terraforming);
  assert.ok(!report.sources.some(source => source.label === 'Bank'));
  endRound(state);
  assert.ok(!tile.tech.includes('convoy'));
});

test('Direkte Installation prüft das Ziel, verbraucht nur die Karte und beendet den laufenden Zug', () => {
  const state = game();
  const player = state.players[0];
  player.hand = Array(handLimit).fill('pact');
  state.offer = {cards:['bastion','refinery'],action:{kind:'research'},reward:'research'};
  const illegal = {kind:'tech',tile:state.players[1].home,card:'bastion'};
  const snapshot = structuredClone(state);
  assert.equal(useRewardCard(state,0,illegal),false);
  assert.deepEqual(state,snapshot);
  const home = state.tiles[player.home];
  const action = {kind:'tech',tile:home.id,card:'bastion'};
  assert.deepEqual(rewardCardActions(state,0),[action]);
  assert.ok(useRewardCard(state,0,action));
  assert.deepEqual(home.tech,['bastion']);
  assert.deepEqual(player.hand,Array(handLimit).fill('pact'));
  assert.deepEqual(state.discard,['refinery']);
  assert.equal(player.balance.metal,4);
  assert.equal(player.balance.money,4);
  assert.equal(state.turnsPlayed,1);
});

test('Terraforming-Impuls kann direkt aus einem Angebot kostenlos eine ausstehende Stufe abschließen', () => {
  const state = game();
  const [tile] = worlds(state,0,1);
  Object.assign(tile,{terraforming:2,terraformLimit:3,terraformPending:true});
  const player = state.players[0];
  state.offer = {cards:['pact','reserve'],action:{kind:'research'},reward:'discovery'};
  const action = {kind:'tech',tile:tile.id,card:'reserve'};
  assert.deepEqual(rewardCardActions(state,1),[action]);
  const oldBalance = {...player.balance};
  assert.ok(useRewardCard(state,1,action));
  assert.deepEqual(player.balance,oldBalance);
  assert.ok(isColony(tile));
  assert.equal(tile.terraformPending,false);
  assert.equal(state.terraformStages,1);
  assert.equal(state.turnsPlayed,1);
  assert.deepEqual(state.discard,['pact','reserve']);
});

test('Ein direkt gewählter Landungsbefehl startet einen verfügbaren Bodenangriff', () => {
  const state = game();
  const [tile] = worlds(state,1,1);
  tile.troops = 1;
  const carrier = addCarrier(state,0,tile.id,['infantry'],'fighter');
  state.players[0].conquestRewarded = true;
  state.offer = {cards:['evacuate'],action:{kind:'research'},reward:'discovery'};
  const action = {kind:'invade',unit:carrier.id,order:true};
  assert.deepEqual(rewardCardActions(state,0),[action]);
  assert.ok(useRewardCard(state,0,action));
  assert.equal(state.lastBattle.kind,'ground');
  assert.equal(state.lastBattle.landingOrder,true);
  assert.equal(state.lastBattle.attackUnits[0].value,3);
  assert.equal(tile.owner,0);
  assert.equal(state.turnsPlayed,1);
});

test('In neuen Partien startet jedes Volk mit vier Energie, vier Metall, zwei Kultur und vier Geld', () => {
  const third = {name:'Astari',pilot:'balanced',race:'lights'};
  for (const roster of [seats,[...seats,third]]) {
    for (const player of newCampaign(roster,30973).players) {
      assert.deepEqual(player.balance,{energy:4,metal:4,culture:2,money:4});
    }
  }
});

test('Rundenertragsquellen erklären die Vorschau und stimmen mit der Auszahlung überein', () => {
  const state = newCampaign([{...seats[0],race:'greys'},seats[1]],30973);
  const player = state.players[0];
  const gas = state.tiles.find(tile => tile.kind === 'gas');
  const ore = state.tiles.find(tile => tile.kind === 'ore');
  Object.assign(gas,{owner:0,outpost:true,tech:['refinery'],production:['plant']});
  Object.assign(ore,{owner:0,outpost:true});
  player.laws = ['industry','industry'];
  addCarrier(state,1,ore.id);
  const initial = {...player.balance};
  const [income] = roundIncomeDetails(state);
  assert.deepEqual(player.balance,initial);
  assert.deepEqual(income.totals,{energy:6,metal:3,culture:2,money:1});
  assert.deepEqual(income.sources.filter(source => source.resource === 'energy').map(source => source.label),
    ['Außenposten','Gasraffinerie','Kernkraftwerk','Grundversorgung']);
  assert.ok(income.sources.some(source => source.label === 'Wissensnetz'));
  assert.deepEqual(income.sources.filter(source => source.label === 'Grundversorgung').map(({resource,amount,location}) => [resource,amount,location]),
    [['energy',2,'Hauptquartier'],['metal',1,'Hauptquartier'],['culture',1,'Hauptquartier'],['money',1,'Hauptquartier']]);
  assert.ok(income.sources.some(source => source.label === 'Industrieförderung' && source.amount === 2));
  assert.ok(!income.sources.some(source => source.location === ore.name));
  endRound(state);
  for (const [resource,total] of Object.entries(income.totals)) {
    assert.equal(income.sources.filter(source => source.resource === resource).reduce((sum,source) => sum + source.amount,0),total);
    assert.equal(player.balance[resource] - initial[resource],total);
  }
});

test('Ein Nebel bringt beim ersten Besuch genau einmal zwei Geld', () => {
  const state = game();
  const nebula = state.tiles.find(tile => tile.feature === 'nebula');
  const [origin] = neighbors(state,nebula);
  for (const owner of [0,1]) {
    const scout = state.units.find(unit => unit.owner === owner);
    scout.at = origin.id;
    state.players[owner].balance.energy = 1;
    const money = state.players[owner].balance.money;
    assert.ok(beginAction(state,{kind:'fly',unit:scout.id,to:nebula.id,carry:false}));
    assert.equal(state.players[owner].balance.energy,0);
    assert.equal(state.players[owner].balance.money,money + (owner === 0 ? 2 : 0));
    if (owner === 0) {
      assert.match(state.log[0],/\+2 Geld aus dem Nebel/);
      assert.ok(chooseCard(state,null));
    }
  }
});
function addCarrier(state, owner, at, embarked = [], shipClass = 'cruiser') {
  const ship = {id:state.nextId++,owner,at,kind:'ship',shipClass,moves:1,embarked};
  state.units.push(ship);
  return ship;
}

test('Entdeckungssektoren enthalten unterschiedliche Funde, die jeweils nur einmal geborgen werden', () => {
  const kinds = ['energy','metal','culture','rocket','fighter'];
  const finds = game().tiles.filter(tile => tile.feature === 'ruins').map(tile => tile.discoveryFind);
  assert.deepEqual(new Set(finds),new Set(kinds));
  assert.deepEqual(game().tiles.filter(tile => tile.feature === 'ruins').map(tile => tile.discoveryFind),finds);
  for (const find of kinds) {
    const state = game();
    const site = state.tiles.find(tile => tile.discoveryFind === find);
    const origin = neighbors(state,site).find(tile => tile.kind !== 'home');
    const [scout] = state.units.filter(unit => unit.owner === 0);
    scout.at = origin.id;
    const before = {...state.players[0].balance};
    assert.ok(beginAction(state,{kind:'fly',unit:scout.id,to:site.id,carry:false}));
    assert.equal(state.offer?.reward,'discovery');
    assert.equal(site.visited,true);
    if (find === 'rocket' || find === 'fighter') {
      const recovered = state.units.at(-1);
      assert.equal(recovered.at,site.id);
      assert.equal(recovered.owner,0);
      assert.equal(recovered.commissioning,true);
      assert.equal(recovered.shipClass === 'fighter',find === 'fighter');
      assert.equal(recovered.moves,0);
      assert.equal(state.players[0].balance.energy,before.energy - 1);
    } else {
      assert.equal(state.players[0].balance[find],before[find] + 2 - Number(find === 'energy'));
    }

    assert.ok(chooseCard(state,null));
    if (find === 'fighter') state.units.at(-1).at = state.players[0].home;
    const rival = state.units.find(unit => unit.owner === 1);
    rival.at = origin.id;
    const rivalBefore = {...state.players[1].balance};
    const unitCount = state.units.length;
    assert.ok(beginAction(state,{kind:'fly',unit:rival.id,to:site.id,carry:false}));
    assert.deepEqual(state.players[1].balance,{...rivalBefore,energy:rivalBefore.energy - 1});
    assert.equal(state.units.length,unitCount);
    assert.equal(state.offer,undefined);
  }
});

test('Forschungsschiffe lassen sich auch mit vier vorhandenen Schiffen bauen und bergen', () => {
  const state = game();
  const player = state.players[0];
  const [scout] = state.units.filter(unit => unit.owner === 0);
  for (let index = 0; index < 2; index++) state.units.push({...scout,id:state.nextId++});
  const owned = () => state.units.filter(unit => unit.owner === 0 && unit.kind === 'rocket').length;
  assert.equal(owned(),4);
  assert.ok(beginAction(state,{kind:'rocket',tile:player.home}));
  assert.equal(owned(),5);
  takeFlight(state);
  const site = state.tiles.find(tile => tile.discoveryFind === 'rocket');
  scout.at = neighbors(state,site).find(tile => tile.kind !== 'home').id;
  assert.ok(beginAction(state,{kind:'fly',unit:scout.id,to:site.id,carry:false}));
  assert.equal(owned(),6);
  assert.equal(site.discoveryFind,'rocket');
});

test('Ein gefundener Jäger wird am eigenen Limit durch Metall ersetzt', () => {
  const state = game();
  const home = state.players[0].home;
  const site = state.tiles.find(tile => tile.discoveryFind === 'fighter');
  const origin = neighbors(state,site).find(tile => tile.kind !== 'home');
  for (let i=0;i<4;i++) addCarrier(state,0,home,[],'fighter');
  const rocket = state.units.find(unit => unit.owner === 0 && unit.kind === 'rocket');
  rocket.at = origin.id;
  const metal = state.players[0].balance.metal;
  assert.ok(beginAction(state,{kind:'fly',unit:rocket.id,to:site.id,carry:false}));
  assert.equal(site.discoveryFind,'metal');
  assert.equal(state.players[0].balance.metal,metal + 2);
});

test('Zu dritt kann ein Zerstörer nach zwei Bombardements einen Planeten zerstören', () => {
  const state = newCampaign(threeSeats,30973);
  state.players[2].passed = true;
  const world = state.tiles.find(tile => tile.kind === 'ore');
  Object.assign(world,{owner:1,revealed:true,visited:true,terraforming:2,terraformArt:0,outpost:true,
    troops:1,specialists:{tank:1},shipyard:true,production:['bank'],tech:['bastion']});
  const destroyer = {id:101,owner:0,at:world.id,kind:'ship',shipClass:'destroyer',moves:3,cargo:false};
  const cruiser = {...destroyer,id:102,shipClass:'cruiser'};
  state.units.push(destroyer,cruiser);
  const destroy = {kind:'bombard',unit:destroyer.id,target:'destroy'};
  assert.equal(beginAction(state,destroy),false);
  assert.ok(beginAction(state,{...destroy,target:'suppress'}));
  assert.ok(finishPlayerRound(state));
  assert.equal(beginAction(state,destroy),false);
  assert.ok(beginAction(state,{...destroy,unit:cruiser.id,target:'outpost'}));
  assert.equal(world.bombardmentDamage,true);
  assert.equal(beginAction(state,{...destroy,unit:cruiser.id}),false);
  assert.ok(beginAction(state,destroy));
  assert.equal(fleetMovement(state,0).free,7);
  assert.equal(state.players[0].balance.energy,1);
  assert.equal(world.kind,'void');
  assert.equal(world.owner,null);
  assert.equal(world.planetDebris,true);
  assert.equal(troopCount(world),0);
  assert.equal(world.terraforming,0);
  assert.equal(world.terraformArt,undefined);
  assert.equal(world.shipyard,undefined);
  assert.equal(world.production,undefined);
  assert.deepEqual(world.tech,[]);
  assert.ok(state.discard.includes('bastion'));
  state.players[0].balance.money = 1;
  assert.ok(beginAction(state,{kind:'station',tile:world.id}));
  assert.equal(world.stationOwner,0);
  assert.equal(world.planetDebris,true);
});

test('Eine ausgebaute Heimat bleibt geschützt und ein leerer Planet braucht erst Oberflächenschaden', () => {
  const state = newCampaign(threeSeats,30973);
  state.players[2].passed = true;
  const home = state.tiles[state.players[1].home];
  const world = state.tiles.find(tile => tile.kind === 'habitat');
  const unit = {id:101,owner:0,at:home.id,kind:'ship',shipClass:'destroyer',moves:3,cargo:false};
  state.units.push(unit);
  const destroy = {kind:'bombard',unit:unit.id,target:'destroy'};
  Object.assign(home,{suppressed:true,bombardmentDamage:true});
  assert.equal(beginAction(state,destroy),false);
  unit.at = world.id;
  Object.assign(world,{owner:1,revealed:true,suppressed:true});
  assert.equal(beginAction(state,destroy),false);
  assert.ok(beginAction(state,{...destroy,target:'surface'}));
  assert.ok(finishPlayerRound(state));
  assert.ok(beginAction(state,destroy));
});

test('Im Duell übersteht ein Planet auch nach Oberflächenschaden weitere Bombardements', () => {
  const state = game();
  const planet = state.tiles.find(tile => tile.kind === 'ore');
  Object.assign(planet,{owner:1,suppressed:true,bombardmentDamage:true,outpost:true});
  const ship = addCarrier(state,0,planet.id,[],'destroyer');
  assert.equal(beginAction(state,{kind:'bombard',unit:ship.id,target:'destroy'}),false);
  assert.ok(beginAction(state,{kind:'bombard',unit:ship.id,target:'outpost'}));
  assert.equal(planet.kind,'ore');
  assert.ok(terraformRequirement(planet));
});

test('Jäger, Kreuzer und Zerstörer laden bis zu ihrer Kapazität, Siedlungsraketen laden keine Trupps', () => {
  for (const [shipClass,capacity] of [['fighter',1],['cruiser',2],['destroyer',3]]) {
    const state = game();
    const player = state.players[0];
    const home = state.tiles[player.home];
    Object.assign(home,{troops:2,specialists:{tank:1,swarm:1}});
    const ship = addCarrier(state,0,home.id,[],shipClass);
    const rocket = state.units.find(unit => unit.owner === 0 && unit.kind === 'rocket');
    const target = neighbors(state,home)[0];
    player.balance.energy = 1;
    assert.equal(beginAction(state,{kind:'fly',unit:rocket.id,to:target.id,carry:true}),false);
    assert.equal(beginAction(state,{kind:'load',unit:rocket.id}),false);
    player.balance.energy = 0;
    state.players[1].passed = true;
    state.players[0].fleetMoves = {free:0,total:5};
    const troops = [undefined,'tank','swarm'].slice(0,capacity);
    for (const troop of troops) {
      assert.ok(beginAction(state,{kind:'load',unit:ship.id,...(troop ? {troop} : {})}));
      assert.equal(fleetMovement(state,0).free,0);
      assert.equal(player.balance.energy,0);

    }
    assert.deepEqual(ship.embarked,troops.map(troop => troop ?? 'infantry'));
    assert.equal(troopCount(home),4 - capacity);
    assert.equal(beginAction(state,{kind:'load',unit:ship.id}),false);
    assert.ok(beginAction(state,{kind:'unload',unit:ship.id}));
    assert.equal(ship.embarked?.length ?? 0,capacity - 1);
    assert.equal(troopCount(home),5 - capacity);
    assert.equal(fleetMovement(state,0).free,0);
  }
});

test('Alte Truppentransporte auf Siedlungsraketen werden beim Laden als Garnison übernommen', () => {
  const state = game();
  const home = state.tiles[state.players[0].home];
  const [rocket,shuttle] = state.units;
  Object.assign(rocket,{cargo:true,troop:'tank',at:neighbors(state,home)[0].id});
  Object.assign(shuttle,{cargo:true,troop:'swarm',shuttle:true});
  restoreCampaign(state);
  restoreCampaign(state);
  assert.equal(troopCount(home,'tank'),1);
  assert.equal(rocket.embarked,undefined);
  assert.deepEqual(shuttle.embarked,['swarm']);
});

test('Jedes Volk hat zwei benannte Fähigkeiten und seine Baukosten greifen im Spiel', () => {
  for (const race of Object.values(races)) assert.equal(new Set(race.abilities.map(ability => ability.name)).size,2);
  const state = game();
  const player = state.players[0];
  assert.equal(price(state,{kind:'buildProduction',tile:player.home,building:'bank'}).metal,1);
  player.race = 'greys';
  player.balance.culture = 1;
  assert.ok(beginAction(state,{kind:'research'}));
  assert.equal(player.balance.culture,0);
  assert.ok(chooseCard(state,null));
  const enemy = state.players[1];
  enemy.race = 'insects';
  const ship = {kind:'ship',tile:enemy.home};
  assert.deepEqual(price(state,ship),{metal:2,money:3});
  assert.ok(beginAction(state,ship));
  state.current = 1;
  assert.deepEqual(price(state,ship),{metal:3,money:3});
  endRound(state);
  state.current = 1;
  assert.deepEqual(price(state,ship),{metal:2,money:3});
});

test('Oktari erhalten bei Kauf und Verkauf separat einen Bonus pro Runde', () => {
  const state = newCampaign([{...seats[0],race:'tentacles'},seats[1]],30973);
  state.players[0].balance.money = 5;
  const buy = {kind:'buy',resource:'metal',quantity:1};
  assert.equal(marketMoneyChange(state,buy),-1);
  assert.ok(beginAction(state,buy));
  assert.equal(marketMoneyChange(state,buy),-2);
  assert.equal(marketMoneyChange(state,sellEnergy),2);
  assert.ok(beginAction(state,sellEnergy));
  assert.equal(marketMoneyChange(state,sellEnergy),1);
  endRound(state);
  finishPlayerRound(state);
  assert.equal(marketMoneyChange(state,buy),-1);
  assert.equal(marketMoneyChange(state,sellEnergy),2);
});

test('Rückhandel derselben Ressource erzeugt auch für Oktari keinen Geldgewinn', () => {
  for (const demand of [-2,0,3]) {
    for (const kind of ['buy','sell']) {
      const state = newCampaign([{...seats[0],race:'tentacles'},seats[1]],30973);
      state.marketDemand = {metal:demand};
      const player = state.players[0];
      const before = {...player.balance};
      assert.ok(beginAction(state,{kind,resource:'metal',quantity:1}));
      assert.ok(beginAction(state,{kind:kind === 'buy' ? 'sell' : 'buy',resource:'metal',quantity:1}));
      assert.equal(player.balance.metal,before.metal);
      assert.ok(player.balance.money <= before.money);
    }
  }
});

test('Karapax besiedeln mit einer Energie und Lithoren terraformen Erz ohne Metall und Kultur', () => {
  const state = newCampaign([{...seats[0],race:'shells'},{...seats[1],race:'rocks'}],30973);
  const habitat = state.tiles.find(tile => tile.kind === 'habitat');
  state.units[0].at = habitat.id;
  state.players[0].balance.energy = 1;
  assert.ok(beginAction(state,{kind:'land',unit:state.units[0].id}));
  assert.equal(state.players[0].balance.energy,0);
  assert.ok(chooseCard(state,null));
  const ore = state.tiles.find(tile => tile.kind === 'ore');
  Object.assign(ore,{owner:1,outpost:true,terraforming:terraformRequirement(ore) - 1});
  Object.assign(state.players[1].balance,{energy:2 + ore.terraforming,metal:0,culture:0});
  assert.ok(beginAction(state,{kind:'terraform',tile:ore.id}));
  endRound(state);
  assert.ok(isColony(ore));
});

test('Besiedlung gründet den Außenposten, verbraucht das Forschungsschiff und lässt Ersatz bauen', () => {
  for (const kind of ['habitat','gas']) {
    const state = game();
    const world = state.tiles.find(tile => tile.kind === kind);
    const [rocket,spare] = state.units.filter(unit => unit.owner === 0);
    rocket.at = world.id;
    const action = {kind:'land',unit:rocket.id};
    const player = state.players[0];
    const initial = {...player.balance};
    const fleet = fleetMovement(state,0).free;
    const cost = price(state,action);
    for (const resource of Object.keys(cost).filter(resource => cost[resource])) {
      player.balance[resource] = cost[resource] - 1;
      assert.equal(beginAction(state,action),false);
      assert.equal(world.owner,null);
      assert.equal(fleetMovement(state,0).free,fleet);
      assert.ok(state.units.includes(rocket));
      player.balance[resource] = initial[resource];
    }
    assert.ok(beginAction(state,action));
    for (const resource of Object.keys(cost)) assert.equal(player.balance[resource],initial[resource] - cost[resource]);
    assert.equal(fleetMovement(state,0).free,fleet - 1);
    assert.equal(state.units.includes(rocket),false);
    assert.equal(world.owner,0);
    assert.equal(world.outpost,true);
    assert.equal(terraformBlocker(state,world),undefined);
    assert.equal(troopCount(world),0);
    assert.ok(state.units.includes(spare));
    assert.equal(state.offer.reward,'outpost');
    assert.equal(state.offer.tile,world.id);
    assert.ok(chooseCard(state,null));
    assert.ok(finishPlayerRound(state));
    const home = state.players[0].home;
    Object.assign(state.players[0].balance,{metal:2,money:3});
    assert.ok(beginAction(state,{kind:'rocket',tile:home}));
    const built = state.units.find(unit => unit.owner === 0 && unit !== spare);
    assert.equal(built?.commissioning,true);
    assert.ok(!available(state).some(action => 'unit' in action && action.unit === built.id));
    assert.ok(finishPlayerRound(state));
    assert.equal(built.moves,2);
    assert.equal(built.commissioning,undefined);
  }
});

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

test('Geld ist ein möglicher Zufallstausch und zahlt zwei an den Besitzer', () => {
  const state = game();
  const [player, opponent] = state.players;
  const opponentMoney = opponent.balance.money;
  player.hand = ['pact'];
  player.balance.money = 2;
  assert.ok(beginAction(state,{kind:'buy',resource:'energy',quantity:1}));
  assert.deepEqual(player.hand,['pact']);
  assert.equal(player.balance.money,0);
  state.rng = 1000;
  assert.ok(exchangeCard(state,0));
  assert.deepEqual(player.hand,[]);
  assert.equal(player.balance.money,2);
  assert.equal(opponent.balance.money,opponentMoney);
  assert.equal(state.turn,0);
  assert.equal(exchangeCard(state,0),false);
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

test('Eine Rakete kann alle vier Flottenzüge von zwei Raketen verbrauchen', () => {
  const state = game();
  const [rocket, reserve] = state.units.filter(unit => unit.owner === 0);
  const home = state.tiles[rocket.at];
  const sector = neighbors(state,home).find(tile => tile.kind === 'habitat');
  Object.assign(sector,{revealed:true,visited:true});
  const flight = to => ({kind:'fly',unit:rocket.id,to,carry:false});
  assert.equal(fleetMovement(state,0).free,4);
  assert.ok(beginAction(state,flight(sector.id)));
  assert.ok(finishPlayerRound(state));
  assert.ok(beginAction(state,flight(home.id)));
  assert.equal(fleetMovement(state,0).free,2);
  assert.ok(beginAction(state,flight(sector.id)));
  assert.ok(beginAction(state,flight(home.id)));
  assert.equal(fleetMovement(state,0).free,0);
  assert.deepEqual(fleetMovement(state,0),{free:0,total:4});
  assert.equal(reserve.at,home.id);
  assert.equal(state.players[0].balance.energy,0);
  state.players[0].balance.energy++;
  assert.equal(beginAction(state,flight(sector.id)),false);
  assert.ok(finishPlayerRound(state));
  assert.equal(fleetMovement(state,0).free,4);
});

test('Ein einzelnes Kampfschiff kann alle zehn Züge des gemeinsamen Flottenkontos verbrauchen', () => {
  const state = game();
  const home = state.tiles[state.players[0].home];
  const destination = neighbors(state,home).find(tile => tile.kind === 'habitat');
  Object.assign(destination,{revealed:true,visited:true});
  const ship = addCarrier(state,0,home.id);
  addCarrier(state,0,home.id,[],'fighter');
  addCarrier(state,0,home.id,[],'destroyer');
  for (let i=0;i<3;i++) addCarrier(state,0,home.id,[],'fighter');
  endRound(state);
  state.current = 0;
  state.players[1].passed = true;
  state.players[0].balance.energy = 11;
  assert.deepEqual(fleetMovement(state,0),{free:10,total:10});
  const flight = to => ({kind:'fly',unit:ship.id,to,carry:false});
  for (let i=0;i<10;i++) assert.ok(beginAction(state,flight(i % 2 ? home.id : destination.id)));
  assert.deepEqual(fleetMovement(state,0),{free:0,total:10});
  assert.equal(state.players[0].balance.energy,1);
  assert.equal(beginAction(state,flight(destination.id)),false);
});

test('Orbitale Unterstützung verbraucht höchstens das vorhandene Flottenguthaben', () => {
  const state = game();
  const home = state.tiles[state.players[0].home];
  const target = neighbors(state,home).find(tile => tile.kind === 'habitat');
  Object.assign(target,{revealed:true,visited:true});
  const leader = addCarrier(state,0,home.id);
  const support = addCarrier(state,0,home.id);
  addCarrier(state,1,target.id);
  state.players[0].fleetMoves = {free:1,total:6};
  const attack = {kind:'fly',unit:leader.id,to:target.id,carry:false};
  assert.equal(battleStrength(state,attack).attack,1);
  assert.ok(beginAction(state,attack));
  assert.equal(state.lastBattle.attackUnits.length,1);
  assert.equal(support.at,home.id);
  assert.equal(fleetMovement(state,0).free,0);
});

test('Zwei Schiffe mit drei Trupps nutzen ein Portal für einen Flottenzug', () => {
  const state = game();
  const [entrance,exit] = state.tiles.filter(tile => tile.wormholeTo !== undefined);
  const origin = neighbors(state,entrance).find(tile => tile.kind !== 'home' && tile.wormholeTo === undefined);
  for (const tile of [entrance,exit]) Object.assign(tile,{revealed:true,visited:true});
  const fighter = addCarrier(state,0,origin.id,['infantry'],'fighter');
  const cruiser = addCarrier(state,0,origin.id,['tank','swarm'],'cruiser');
  const third = addCarrier(state,0,origin.id);
  const enemy = addCarrier(state,1,origin.id);
  assert.equal(formArmy(state,[fighter.id,enemy.id]),false);
  assert.equal(formArmy(state,[fighter.id,fighter.id]),false);
  assert.ok(formArmy(state,[fighter.id,cruiser.id]));
  const army = fighter.army;
  assert.equal(cruiser.army,army);
  assert.equal(state.turnsPlayed,0);
  state.players[0].fleetMoves = {total:4,free:0};
  const action = {kind:'fly',unit:fighter.id,to:entrance.id,carry:false};
  assert.equal(beginAction(state,action),false);
  assert.equal(state.players[0].balance.energy,4);
  state.players[0].fleetMoves.free = 1;
  assert.ok(beginAction(state,action));
  assert.equal(cruiser.at,exit.id);
  assert.equal(fighter.at,exit.id);
  assert.deepEqual(cruiser.embarked,['tank','swarm']);
  assert.deepEqual(fighter.embarked,['infantry']);
  assert.equal(third.at,origin.id);
  assert.equal(fleetMovement(state,0).free,0);
  assert.equal(state.players[0].balance.energy,3);
  const restored = restoreCampaign(structuredClone(state));
  assert.equal(restored.units.filter(ship => ship.army === army).length,2);
  assert.equal(disbandArmy(restored,army),false);
  restored.current = 0;
  assert.ok(disbandArmy(restored,army));
  assert.equal(restored.units.some(ship => ship.army === army),false);
});

test('Ein Verband greift im Orbit gemeinsam an, danach landen nur seine Bodentrupps', () => {
  const state = game();
  const [world] = worlds(state,1,1);
  const origin = neighbors(state,world).find(tile => tile.kind !== 'home');
  const carrier = addCarrier(state,0,origin.id,['tank'],'cruiser');
  const fighter = addCarrier(state,0,origin.id,['infantry'],'fighter');
  const support = addCarrier(state,0,origin.id,['infantry'],'destroyer');
  const independent = addCarrier(state,0,world.id,['swarm']);
  addCarrier(state,1,world.id,[],'fighter');
  assert.ok(formArmy(state,[carrier.id,fighter.id]));
  state.players[1].passed = true;
  state.players[0].fleetMoves = {total:4,free:2};
  const flight = {kind:'fly',unit:carrier.id,to:world.id,carry:false};
  assert.equal(battleStrength(state,flight).attack,2);
  assert.ok(beginAction(state,flight));
  assert.equal(carrier.at,world.id);
  assert.equal(fighter.at,world.id);
  assert.equal(support.at,origin.id);
  assert.equal(fleetMovement(state,0).free,1);
  const invasion = {kind:'invade',unit:carrier.id};
  assert.ok(beginAction(state,invasion));
  assert.equal(world.owner,0);
  assert.equal(troopCount(world,'tank'),1);
  assert.equal(troopCount(world,'infantry'),1);
  assert.deepEqual(independent.embarked,['swarm']);
  assert.equal(carrier.embarked,undefined);
  assert.equal(fighter.embarked,undefined);
  assert.equal(fleetMovement(state,0).free,0);
});

test('Eine Armee mit drei Schiffen kostet beim ersten und bei weiteren Flügen je zwei Flottenzüge', () => {
  const state = game();
  const home = state.tiles[state.players[0].home];
  const tile = neighbors(state,home).find(tile => tile.kind === 'habitat');
  Object.assign(tile,{revealed:true,visited:true});
  const ships = ['fighter','cruiser','destroyer'].map(kind => addCarrier(state,0,home.id,[],kind));
  assert.ok(formArmy(state,ships.map(ship => ship.id)));
  state.players[1].passed = true;
  state.players[0].fleetMoves = {total:4,free:4};
  const flight = to => ({kind:'fly',unit:ships[0].id,to,carry:false});
  assert.ok(beginAction(state,flight(tile.id)));
  assert.equal(fleetMovement(state,0).free,2);
  assert.ok(beginAction(state,flight(home.id)));
  assert.equal(fleetMovement(state,0).free,0);
});

test('Ein Truppentransfer verteilt bestehende Fracht und Garnison atomar als eine Aktion', () => {
  const state = game();
  const home = state.tiles[state.players[0].home];
  Object.assign(home,{troops:3,mercenaryInfantry:[3],specialists:{swarm:1}});
  const fighter = addCarrier(state,0,home.id,[],'fighter');
  const cruiser = addCarrier(state,0,home.id,['tank'],'cruiser');
  const planned = [{ship:fighter.id,troops:['tank']},{ship:cruiser.id,troops:['infantry','swarm']}];
  const before = structuredClone(state);
  assert.equal(transferTroops(state,home.id,[{ship:fighter.id,troops:['infantry','infantry']}]),false);
  assert.equal(transferTroops(state,home.id,[...planned,planned[0]]),false);
  assert.equal(transferTroops(state,home.id,[{ship:cruiser.id,troops:['tank','tank']}]),false);
  assert.deepEqual(state,before);
  assert.ok(transferTroops(state,home.id,planned));
  assert.equal(state.turnsPlayed,1);
  assert.equal(state.current,1);
  assert.equal(state.players[0].balance.energy,before.players[0].balance.energy);
  assert.deepEqual(fleetMovement(state,0),fleetMovement(before,0));
  assert.deepEqual(fighter.embarked,['tank']);
  assert.deepEqual(cruiser.embarked,['infantry','swarm']);
  assert.equal(troopCount(home,'infantry'),2);
  assert.deepEqual(home.mercenaryInfantry,[2]); // Der Zug löst den üblichen Söldner-Timer aus.
  assert.equal(troopCount(home,'tank'),0);
  assert.equal(troopCount(home,'swarm'),0);
});

test('Einheitenlimits gelten je Typ und rechnen eingeschiffte Trupps mit', () => {
  const state = game();
  const player = state.players[0];
  const home = state.tiles[player.home];
  const colony = worlds(state,0,1)[0];
  home.troops = 2;
  colony.troops = 1;
  home.specialists = {tank:1,swarm:3};
  addCarrier(state,0,home.id,['infantry','tank'],'cruiser');
  addCarrier(state,0,home.id,[],'cruiser');
  addCarrier(state,0,home.id,[],'cruiser');
  addCarrier(state,0,home.id,[],'destroyer');
  for (let i=0;i<4;i++) addCarrier(state,0,home.id,[],'fighter');
  const actions = available(state,{showUnaffordableConstruction:true}).filter(action => action.tile === home.id);
  assert.ok(actions.some(action => action.kind === 'rocket'));
  assert.ok(!actions.some(action => action.kind === 'ship' || action.kind === 'troop'));
});

test('Kultur kauft zusätzliche Flottenzüge ohne Zugwechsel ins gemeinsame Konto', () => {
  const state = game();
  const player = state.players[0];
  const ship = {id:99,owner:0,at:player.home,kind:'ship',moves:0,cargo:false};
  const commissioning = {...ship,id:100,commissioning:true};
  state.units.push(ship,commissioning);
  player.balance.culture = 6;
  for (const unit of state.units.filter(unit => unit.owner === 0)) unit.commissioning = true;
  assert.equal(buyFleetMove(state),false);
  for (const unit of state.units.filter(unit => unit.owner === 0 && unit !== commissioning)) delete unit.commissioning;
  assert.ok(buyFleetMove(state));
  assert.ok(buyFleetMove(state));
  assert.ok(buyFleetMove(state));
  assert.deepEqual(fleetMovement(state,0),{free:7,total:8});
  assert.equal(state.turn,0);
  assert.equal(state.current,0);
  assert.equal(player.balance.culture,0);
  assert.equal(buyFleetMove(state),false);
  endRound(state);

  assert.deepEqual(fleetMovement(state,0),{free:6,total:6});
  assert.equal(commissioning.commissioning,undefined);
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
  assert.equal(center.feature,'nexus');
  assert.equal(center.kind,'void');
  assert.equal(state.tiles.filter(tile => tile.kind === 'home').length,2);
  for (const tile of state.tiles) {
    assert.equal(tile.revealed,tile.kind === 'home' || tile === center);
    assert.equal(tile.visited,tile.kind === 'home');
  }
  assert.equal(state.tiles.filter(tile => terraformRequirement(tile) > 0).length,7);
  assert.equal(state.tiles.filter(tile => tile.kind === 'asteroid').length,2);
  const portals = state.tiles.filter(tile => tile.wormholeTo !== undefined);
  assert.equal(portals.length,2);
  const [a,b] = state.players.map(player => state.tiles[player.home]);
  assert.equal(a.q,-b.q);
  assert.equal(a.r,-b.r);
  assert.equal(distance(a,b),6);
  for (const [index, player] of state.players.entries()) {
    assert.equal(player.startCards.length,0);
    assert.equal(player.balance.energy,4);
    assert.ok(player.race);
    assert.equal(state.units.filter(unit => unit.owner === index && unit.kind === 'rocket').length,2);
    assert.equal(state.tiles[player.home].owner,index);
    const home = state.tiles[player.home];
    const nearby = neighbors(state,home);
    assert.ok(nearby.some(tile => tile.kind === 'habitat'));
  }
});

test('Nur Partien mit zwei oder drei Spielern sind freigegeben', () => {
  for (const count of [0,1,4,5,6]) {
    assert.throws(() => newCampaign(Array.from({length:count},()=>seats[0]),51), /zu zweit/);
  }
});

const threeSeats = [...seats,{name:'Karapax',pilot:'human',race:'shells'}];

test('Jede Karte verwendet pro Spielerzahl einen festen Satz Weltraumplättchen', () => {
  for (const [roster, expected] of [
    [seats,{home:2,nexus:1,gaia:2,ocean:2,ore:2,gas:1,asteroid:2,portal:2,pulsar:6,nebula:6,ruins:6,dwarf:5}],
    [threeSeats,{home:3,nexus:1,gaia:3,ocean:3,ore:3,gas:3,asteroid:3,portal:3,pulsar:7,nebula:7,ruins:7,dwarf:6}]
  ]) {
    for (const seed of [0,42,30973,117069,4294967295]) {
      const state = newCampaign(roster,seed);
      const inventory = {};
      for (const tile of state.tiles) {
        const type = tile.wormholeTo !== undefined ? 'portal' :
          tile.kind === 'habitat' ? (tile.art === 3 || tile.art === 6 ? 'ocean' : 'gaia') : tile.feature ?? tile.kind;
        inventory[type] = (inventory[type] ?? 0) + 1;
      }
      assert.deepEqual(inventory,expected);
    }
  }
});

test('Drei Spieler starten an symmetrischen Spitzen eines Dreiecks mit 49 Feldern', () => {
  for (const seed of [0,42,30973,117069]) {
    const state = newCampaign(threeSeats,seed);
    const homes = state.players.map(player => state.tiles[player.home]);
    const center = state.tiles.find(tile => tile.feature === 'nexus');
    assert.equal(state.tiles.length,49);
    assert.deepEqual([center.q,center.r],[0,0]);
    assert.deepEqual(homes.map(tile => [tile.q,tile.r]),[[5,0],[-5,5],[0,-5]]);
    assert.deepEqual(homes.map(tile => distance(tile,center)),[5,5,5]);
    assert.deepEqual(homes.map((tile,index) => distance(tile,homes[(index + 1) % 3])),[10,10,10]);
    assert.equal(state.tiles.filter(tile => tile.revealed).length,4);
    assert.equal(state.tiles.filter(tile => tile.kind === 'asteroid').length,3);
    const portals = state.tiles.filter(tile => tile.wormholeTo !== undefined);
    assert.equal(portals.length,3);
    for (const [index,home] of homes.entries()) {
      assert.equal(state.units.filter(unit => unit.owner === index && unit.at === home.id).length,2);
      assert.equal(neighbors(state,home).length,2);
      assert.ok(neighbors(state,home).some(tile => tile.kind === 'habitat'));
    }
    const reachable = new Set([center]);
    for (const tile of reachable) for (const neighbor of neighbors(state,tile)) reachable.add(neighbor);
    assert.equal(reachable.size,49);
  }
});

test('Zu dritt rotiert der Startplatz und die beiden anderen Völker halten während der Regentschaft Waffenruhe', () => {
  const state = newCampaign(threeSeats,30973);
  for (const current of [0,1,2]) {
    assert.equal(state.current,current);
    assert.ok(finishPlayerRound(state));
  }
  assert.equal(state.round,2);
  assert.equal(state.current,1);
  const [colony] = worlds(state,2,1);
  const ship = addCarrier(state,1,colony.id,['infantry'],'destroyer');
  const invade = {kind:'invade',unit:ship.id};
  const bombard = {kind:'bombard',unit:ship.id,target:'suppress'};
  assert.ok(isBlockaded(state,colony));
  state.imperator = {player:0,since:state.round};
  assert.equal(isBlockaded(state,colony),false);
  assert.equal(beginAction(state,invade),false);
  assert.equal(beginAction(state,bombard),false);
  state.imperator.player = 2;
  assert.equal(isBlockaded(state,colony),true);
  assert.ok(beginAction(state,bombard));
});

test('Der Kurztest kann eine Dreierpartie für alle Startplätze auswerten', () => {
  const stats = simulationStats(3);
  const outcome = simulateOne(stats,30973,5);
  assert.equal(outcome.players.length,3);
  assert.equal(outcome.tiles.length,49);
  assert.deepEqual(stats.seats.map(seat => seat.games),[1,1,1]);
  for (const resource of Object.keys(stats.finalResources)) {
    assert.equal(stats.finalResources[resource],outcome.players.reduce((sum,player) => sum + player.balance[resource],0));
  }
});

test('Im Duell führt der Anflug automatisch zum einzigen Portalausgang', () => {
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
  const energy = state.players[0].balance.energy;
  assert.equal(beginAction(state,{kind:'fly',unit:rocket.id,to:exit.id,carry:false,viaWormhole:true}),false);
  assert.ok(beginAction(state,{kind:'fly',unit:rocket.id,to:entrance.id,carry:false}));
  assert.equal(rocket.at,exit.id);
  assert.equal(fleetMovement(state,0).free,3);
  assert.equal(state.players[0].balance.energy,energy - 1);
  assert.equal(state.portalTransit,undefined);
  assert.equal(entrance.revealed,true);
  assert.equal(exit.revealed,true);
  assert.equal(exit.visited,true);
  assert.equal(state.offer.reward,'discovery');
  assert.ok(chooseCard(state,null));
  takeFlight(state);
  assert.equal(fleetMovement(state,0).free,3);
  assert.ok(beginAction(state,{kind:'fly',unit:rocket.id,to:exit.id,carry:false,viaWormhole:true}));
  assert.equal(rocket.at,entrance.id);
  assert.equal(fleetMovement(state,0).free,2);
  assert.equal(state.players[0].balance.energy,energy - 2);
  assert.equal(state.offer,undefined);
  assert.ok(finishPlayerRound(state));
  assert.ok(available(state).some(action => action.kind === 'fly' && action.unit === rocket.id));
  assert.ok(finishPlayerRound(state));
  assert.equal(fleetMovement(state,0).free,4);
});

test('Zu dritt zählt nur der gewählte Portalausgang als entdeckt und der Eingang bleibt ausgeschlossen', () => {
  const state = newCampaign(threeSeats,30973);
  const [entrance, first, second] = state.tiles.filter(tile => tile.wormholeTo !== undefined);
  const rocket = state.units.find(unit => unit.owner === 0);
  rocket.at = neighbors(state,entrance).find(tile => tile.kind !== 'home').id;
  const energy = state.players[0].balance.energy;
  assert.ok(beginAction(state,{kind:'fly',unit:rocket.id,to:entrance.id,carry:false}));
  assert.equal(rocket.at,entrance.id);
  assert.equal(state.players[0].balance.energy,energy - 1);
  assert.deepEqual(portalExits(state).map(option => option.tile.id),[first.id,second.id]);
  assert.equal(entrance.revealed,true);
  assert.equal(first.revealed,false);
  assert.equal(second.revealed,false);
  assert.equal(finishPlayerRound(state),false);
  assert.equal(choosePortalExit(state,entrance.id),false);
  const restored = restoreCampaign(structuredClone(state));
  assert.ok(choosePortalExit(restored,second.id));
  assert.equal(restored.units.find(unit => unit.id === rocket.id).at,second.id);
  assert.equal(restored.players[0].balance.energy,energy - 1);
  assert.equal(restored.tiles[first.id].revealed,false);
  assert.equal(restored.tiles[second.id].revealed,true);
  assert.equal(restored.offer.reward,'discovery');
  assert.equal(choosePortalExit(restored,first.id),false);
});

test('Forschungsschiffe bleiben am Eingang, wenn jedes Portalziel blockiert ist', () => {
  const state = game();
  const [entrance,exit] = state.tiles.filter(tile => tile.wormholeTo !== undefined);
  const rocket = state.units.find(unit => unit.owner === 0);
  rocket.at = neighbors(state,entrance).find(tile => tile.kind !== 'home').id;
  const guard = addCarrier(state,1,exit.id,[],'fighter');
  assert.ok(beginAction(state,{kind:'fly',unit:rocket.id,to:entrance.id,carry:false}));
  assert.equal(rocket.at,entrance.id);
  assert.equal(exit.revealed,false);
  assert.equal(state.portalTransit,undefined);
  assert.ok(chooseCard(state,null));
  takeFlight(state);
  assert.ok(!available(state).some(action => action.kind === 'fly' && action.unit === rocket.id && action.viaWormhole));
  guard.at = state.players[1].home;
  assert.ok(beginAction(state,{kind:'fly',unit:rocket.id,to:entrance.id,carry:false,viaWormhole:true}));
  assert.equal(rocket.at,exit.id);
});

test('Orbitalkämpfe am Eingang und am automatischen Ausgang bleiben beide im Bericht', () => {
  const state = game();
  const [entrance,exit] = state.tiles.filter(tile => tile.wormholeTo !== undefined);
  const origin = neighbors(state,entrance).find(tile => tile.kind !== 'home' && tile.wormholeTo === undefined);
  const attacker = addCarrier(state,0,origin.id,[],'cruiser');
  addCarrier(state,1,entrance.id,[],'fighter');
  addCarrier(state,1,exit.id,[],'fighter');
  assert.ok(beginAction(state,{kind:'fly',unit:attacker.id,to:entrance.id,carry:false}));
  assert.equal(attacker.at,entrance.id);
  assert.ok(state.portalTransit);
  assert.ok(choosePortalExit(state,exit.id,{matches:[{attacker:0,defender:0}]}));
  assert.equal(attacker.at,exit.id);
  assert.equal(fleetMovement(state,0).free,4);
  assert.equal(state.players[0].balance.energy,3);
  assert.equal(state.lastBattle.tile,exit.id);
  assert.equal(state.lastBattle.preceding.tile,entrance.id);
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
  assert.match(flightBlocker(state,adjacent),/Flottenkonto ist aufgebraucht/);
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
  assert.equal(handLimit,7);
  player.hand = ['reserve','yard','bastion','pact','evacuate','refinery','reserve'];
  assert.ok(beginAction(state,{kind:'outpost',tile:tile.id}));
  assert.equal(state.offer.reward,'outpost');
  const offered = state.offer.cards[0];
  assert.equal(chooseCard(state,0,-1),false);
  assert.ok(chooseCard(state,0,1));
  assert.deepEqual(player.hand,['reserve','bastion','pact','evacuate','refinery','reserve',offered]);
  takeFlight(state);
  assert.ok(beginAction(state,{kind:'outpost',tile:second.id}));
  assert.equal(state.offer,undefined);
});

test('Der Zufallstausch bietet fünf mögliche Ergebnisse und kann das Flottenkonto erhöhen', () => {
  for (const [seed,resource] of [[2000,'energy'],[0,'metal'],[500,'culture'],[1000,'money'],[1500,'fleetMove']]) {
    const state = game();
    const player = state.players[0];
    const balance = {...player.balance};
    player.hand = ['reserve'];
    state.rng = seed;
    assert.ok(exchangeCard(state,0));
    if (resource === 'fleetMove') {
      assert.deepEqual(fleetMovement(state,0),{free:5,total:5});
    } else {
      balance[resource] += 2;
    }
    assert.deepEqual(player.balance,balance);
    assert.deepEqual(player.hand,[]);
    assert.equal(state.turn,0);
  }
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
  tile.terraformLimit = 2;
  assert.match(terraformBlocker(state,tile),/Besiedle den Planeten zuerst/);
  tile.owner = 0;
  assert.match(terraformBlocker(state,tile),/Errichte den Außenposten/);
  Object.assign(tile,{owner:0,outpost:true,revealed:true});
  assert.equal(terraformBlocker(state,tile),undefined);
  const player = state.players[0];
  const action = {kind:'terraform',tile:tile.id};
  const {energy,metal} = player.balance;
  player.balance.culture = 0;
  assert.ok(beginAction(state,action));
  assert.equal(player.balance.energy,energy - 2);
  assert.equal(player.balance.metal,metal - 1);
  assert.equal(player.balance.culture,0);
  assert.equal(tile.terraforming,0);

  state.units.push({id:99,owner:1,at:tile.id,kind:'ship',used:false,cargo:false});
  const beforeForecast = structuredClone(state);
  assert.deepEqual(roundIncomeForecast(state)[0],{energy:2,metal:1,culture:1,money:1});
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
  player.balance.culture = 1;
  assert.equal(beginAction(state,action),false);
  player.balance.culture = 2;
  assert.ok(beginAction(state,action));
  assert.equal(player.balance.culture,0);
  assert.equal(roundIncomeForecast(state)[0].metal,3);
  endRound(state);
  assert.equal(tile.terraforming,2);
  assert.equal(player.balance.metal,metal + 3);
  assert.deepEqual(imperialControl(state,0),{held:1,active:1,needsNewWorld:false});
  const [income] = roundIncomeDetails(state);
  assert.equal(income.totals.metal,4);
  assert.deepEqual(income.sources.find(source => source.label === 'Terraforming'),
    {resource:'metal',amount:2,label:'Terraforming',location:tile.name});
  endRound(state);
  assert.equal(player.balance.metal,metal + 7);
});

test('Fünf Welten und die Zentralstation bringen den Sieg frühestens in der Runde nach der Krönung', () => {
  const state = game();
  assert.equal(coronationWorlds,4);
  assert.equal(victoryWorlds,5);
  const worldsAtCoronation = worlds(state,0,victoryWorlds);
  const colonyEnergy = worldsAtCoronation.filter(tile => tile.kind === 'gas')
    .reduce((total,tile) => total + 1 + terraformRequirement(tile),0);
  const energy = state.players[0].balance.energy;
  state.current = 1;
  state.nexusOwner = 0;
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
  for (const tile of sites.slice(1)) Object.assign(tile,{outpost:true,terraforming:terraformRequirement(tile) - 1});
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
    assert.equal(value,base[resource] + (resource === 'money' ? 1 : 2));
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
  state.nexusOwner = 0;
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

test('Ohne die Zentralstation reichen fünf freie Welten nicht zum Sieg', () => {
  const state = game();
  worlds(state,0,victoryWorlds);
  endRound(state);
  endRound(state);
  assert.equal(state.winner,null);
  state.nexusOwner = 1;
  endRound(state);
  assert.equal(state.winner,null);
  state.nexusOwner = 0;
  endRound(state);
  assert.equal(state.round,4);
  assert.equal(state.winner,0);
  assert.equal(state.reignTimeouts,0);
});

test('Ein Bodenangriff braucht freien Orbit und setzt bei nur noch drei Welten den Imperator sofort ab', () => {
  const state = game();
  const [tile] = worlds(state,1,coronationWorlds);
  state.imperator = {player:1,since:1};
  const carrier = addCarrier(state,0,tile.id,['infantry']);
  state.units.push({id:99,owner:1,at:tile.id,kind:'ship',used:false,cargo:false});
  const attack = {kind:'invade',unit:carrier.id};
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
  Object.assign(carrier,{at:next.id,embarked:['infantry'],moves:1});
  assert.ok(beginAction(state,attack));
  assert.equal(next.owner,0);
  assert.equal(state.offer,undefined);
});

test('Die Heimat des Imperators ist geschützt, seine Kolonien können angegriffen werden', () => {
  const state = game();
  state.imperator = {player:0,since:1};
  state.current = 1;
  const [tile] = worlds(state,0,1);
  const carrier = addCarrier(state,1,state.players[0].home,['infantry']);
  const attack = {kind:'invade',unit:carrier.id};
  assert.equal(beginAction(state,attack),false);
  carrier.at = tile.id;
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
  tile.troops = 1;
  const carrier = addCarrier(state,0,tile.id,['infantry']);
  assert.ok(beginAction(state,{kind:'invade',unit:carrier.id}));
  assert.equal(tile.owner,0);
  assert.deepEqual(state.lastBattle.attackUnits.map(unit => unit.value),[3]);
  assert.deepEqual(state.lastBattle.defenseUnits.map(unit => unit.value),[2]);
});

test('Ein Kampfschiff kann eine Blockade über der eigenen Kolonie aus dem gemeinsamen Flottenkonto angreifen', () => {
  const state = game();
  const [colony] = worlds(state,0,1);
  const origin = neighbors(state,colony).find(tile => tile.kind !== 'home');
  const attacker = addCarrier(state,0,origin.id);
  addCarrier(state,1,colony.id);
  state.players[0].fleetMoves = {free:0,total:5};
  assert.match(flightBlocker(state,colony),/Flottenkonto ist aufgebraucht/);
  const attack = {kind:'fly',unit:attacker.id,to:colony.id,carry:false};
  assert.equal(beginAction(state,attack),false);
  state.players[0].balance.culture = 2;
  assert.ok(buyFleetMove(state));
  assert.equal(flightBlocker(state,colony),undefined);
  assert.match(describeAction(state,attack),/^Orbit angreifen/);
  assert.ok(beginAction(state,attack));
  assert.equal(state.lastBattle.kind,'orbit');
  assert.equal(state.lastBattle.tile,colony.id);
});

test('Orbitalkampf wertet gewählte Duelle aus und verändert dabei den Zufallszustand nicht', () => {
  const state = game();
  const home = state.tiles[state.players[0].home];
  const target = neighbors(state,home).find(tile => tile.kind !== 'void');
  Object.assign(target,{owner:1,visited:true,revealed:true});
  const ship = addCarrier(state,0,home.id,[],'fighter');
  addCarrier(state,0,home.id,[],'cruiser');
  addCarrier(state,0,home.id,[],'cruiser');
  addCarrier(state,1,target.id,[],'destroyer');
  addCarrier(state,1,target.id,[],'destroyer');
  addCarrier(state,1,target.id,[],'cruiser');
  const fly = {kind:'fly',unit:ship.id,to:target.id,carry:false};
  assert.deepEqual(battleStrength(state,fly),{attack:3,defense:3,attackBonus:0,defenseBonus:0});
  const before = structuredClone(state);
  const plan = {matches:[{attacker:0,defender:0},{attacker:1,defender:1},{attacker:2,defender:2}]};
  assert.equal(beginAction(state,fly,undefined,undefined,{matches:[...plan.matches.slice(0,2),{attacker:2,defender:0}]}),false);
  assert.deepEqual(state,before);
  assert.ok(beginAction(state,fly,undefined,undefined,plan));
  assert.equal(state.rng,before.rng);
  assert.deepEqual(state.lastBattle.attackUnits.map(unit => unit.value),[5,3,3]);
  assert.deepEqual(state.lastBattle.defenseUnits.map(unit => unit.value),[4,7,3]);
  assert.equal(state.lastBattle.attackerLosses,1);
  assert.equal(state.lastBattle.defenderLosses,1);
  assert.deepEqual(state.battles.orbit,{attacker:0,defender:0,draw:1});
  const attackers = state.units.filter(unit => unit.owner === 0 && unit.kind === 'ship');
  assert.equal(attackers.length,2);
  assert.ok(attackers.every(unit => unit.at === home.id));
  assert.equal(state.units.filter(unit => unit.owner === 1 && unit.kind === 'ship').length,2);
});

test('Orbitkonter gelten für das gewählte Ziel und können durch neue Paarung kippen', () => {
  const state = game();
  const home = state.tiles[state.players[0].home];
  const target = neighbors(state,home).find(tile => tile.kind !== 'void');
  Object.assign(target,{revealed:true,visited:true});
  const cruiser = addCarrier(state,0,home.id,[],'cruiser');
  const fighter = addCarrier(state,0,home.id,[],'fighter');
  const rivalCruiser = addCarrier(state,1,target.id,[],'cruiser');
  const destroyer = addCarrier(state,1,target.id,[],'destroyer');
  const action = {kind:'fly',unit:cruiser.id,to:target.id,carry:false};
  const alternate = structuredClone(state);
  assert.ok(beginAction(alternate,action,undefined,undefined,{matches:[{attacker:0,defender:1},{attacker:1,defender:0}]}));
  assert.equal(alternate.lastBattle.attackerLosses,2);
  assert.equal(alternate.lastBattle.defenderLosses,0);
  assert.ok(beginAction(state,action,undefined,undefined,{matches:[{attacker:0,defender:0},{attacker:1,defender:1}]}));
  assert.deepEqual(state.lastBattle.attackUnits.map(unit => unit.value),[3,5]);
  assert.deepEqual(state.lastBattle.defenseUnits.map(unit => unit.value),[3,4]);
  assert.equal(state.lastBattle.attackUnits[1].counter,true);
  assert.equal(state.units.includes(cruiser),true);
  assert.equal(state.units.includes(destroyer),false);
  assert.ok(state.units.includes(fighter));
  assert.ok(state.units.includes(rivalCruiser));
});

test('Der verdeckte Verteidigungsbefehl kann einen Klassenkonter drehen', () => {
  const state = game();
  const home = state.tiles[state.players[0].home];
  const target = neighbors(state,home).find(tile => tile.kind === 'habitat');
  Object.assign(target,{revealed:true,visited:true});
  const fighter = addCarrier(state,0,home.id,[],'fighter');
  addCarrier(state,1,target.id,[],'destroyer');
  const action = {kind:'fly',unit:fighter.id,to:target.id,carry:false};
  const plan = {matches:[{attacker:0,defender:0}],attackOrder:'advance'};
  const original = structuredClone(state);
  assert.equal(beginAction(state,action,undefined,undefined,{...plan,defenseOrder:'unknown'}),false);
  assert.deepEqual(state,original);
  const alternate = structuredClone(state);
  assert.ok(beginAction(alternate,action,undefined,undefined,{...plan,defenseOrder:'precision'}));
  assert.equal(alternate.lastBattle.defenderLosses,1);
  assert.ok(beginAction(state,action,undefined,undefined,{...plan,defenseOrder:'cover'}));
  assert.equal(state.lastBattle.attackerLosses,1);
  assert.equal(state.lastBattle.defenderLosses,0);
  assert.deepEqual(state.lastBattle.orders,{attack:'advance',defense:'cover'});
  assert.equal(state.rng,original.rng);
});

test('Gleiche Befehle geben der Verteidigung einen Punkt Stellungsvorteil', () => {
  const state = game();
  const home = state.tiles[state.players[0].home];
  const target = neighbors(state,home).find(tile => tile.kind === 'habitat');
  Object.assign(target,{revealed:true,visited:true});
  const cruiser = addCarrier(state,0,home.id,[],'cruiser');
  addCarrier(state,1,target.id,[],'cruiser');
  const action = {kind:'fly',unit:cruiser.id,to:target.id,carry:false};
  const plan = {matches:[{attacker:0,defender:0}],attackOrder:'cover',defenseOrder:'cover'};
  assert.ok(beginAction(state,action,undefined,undefined,plan));
  assert.equal(state.lastBattle.attackUnits[0].value,3);
  assert.equal(state.lastBattle.defenseUnits[0].value,4);
  assert.equal(state.lastBattle.attackerLosses,1);
});

test('Drei Kampfschiffe rücken gemeinsam vor, wenn eine Einheit den einzigen Verteidiger besiegt', () => {
  const state = game();
  const home = state.tiles[state.players[0].home];
  const target = neighbors(state,home).find(tile => tile.kind !== 'void');
  Object.assign(target,{owner:1,visited:true,revealed:true});
  const attacker = {id:99,owner:0,at:home.id,kind:'ship',moves:1,cargo:false};
  const defender = {...attacker,id:100,owner:1,at:target.id,shipClass:'fighter'};
  state.units.push(attacker,defender,{...attacker,id:101},{...attacker,id:102});
  assert.ok(beginAction(state,{kind:'fly',unit:attacker.id,to:target.id,carry:false}));
  assert.equal(state.lastBattle.defenderLosses,1);
  assert.ok(!state.units.includes(defender));
  assert.equal(state.units.filter(unit => unit.owner === 0 && unit.kind === 'ship' && unit.at === target.id).length,3);
});

test('Bei einer verlustreichen Landung verursacht jedes Duell höchstens einen Verlust', () => {
  const state = game();
  const [tile] = worlds(state,1,1);
  tile.troops = 2;
  tile.specialists = {tank:1};
  const fighter = addCarrier(state,0,tile.id,['infantry'],'fighter');
  const cruiser = addCarrier(state,0,tile.id,['tank','infantry']);
  const attack = {kind:'invade',unit:fighter.id};
  assert.equal(battleStrength(state,attack).attack,3);
  assert.ok(beginAction(state,attack,undefined,undefined,{matches:[{attacker:0,defender:0},{attacker:1,defender:1},{attacker:2,defender:2}]}));
  assert.equal(tile.owner,1);
  assert.equal(tile.troops,1);
  assert.deepEqual(cruiser.embarked,['tank']);
  assert.ok([fighter,cruiser].every(unit => state.units.includes(unit)));
  assert.equal(state.lastBattle.attackerLosses,1);
  assert.equal(state.lastBattle.defenderLosses,1);
  assert.deepEqual(state.battles.ground,{attacker:0,defender:0,draw:1});
});

test('Bodenkonter gelten pro Trupp und Duell', () => {
  const state = game();
  const [tile] = worlds(state,1,1);
  Object.assign(tile,{troops:0,specialists:{tank:2}});
  const carrier = addCarrier(state,0,tile.id,['infantry','swarm'],'cruiser');
  assert.ok(beginAction(state,{kind:'invade',unit:carrier.id}));
  assert.deepEqual(state.lastBattle.attackUnits.map(unit => unit.value),[2,6]);
  assert.equal(state.lastBattle.defenseUnits.filter(unit => unit.counter).length,1);
  assert.equal(state.lastBattle.attackUnits[1].counter,true);
  assert.deepEqual(carrier.embarked,['swarm']);
  assert.equal(troopCount(tile,'tank'),1);
});

test('Ein Landungsbefehl verändert die Kampfstärke nur mit der passenden Handkarte', () => {
  const state = game();
  const [tile] = worlds(state,1,1);
  tile.troops = 1;
  const carrier = addCarrier(state,0,tile.id,['infantry']);
  const attack = {kind:'invade',unit:carrier.id};
  state.players[0].hand = [];
  assert.deepEqual(battleStrength(state,attack),{attack:1,defense:1,attackBonus:0,defenseBonus:0});
  assert.equal(beginAction(state,{...attack,order:true}),false);
  state.players[0].hand.push('evacuate');
  assert.equal(prepareBattle(state,attack).tactic,'evacuate');
  assert.ok(beginAction(state,attack,undefined,undefined,{matches:[{attacker:0,defender:0}],tactic:'evacuate'}));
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
  assert.equal(fleetMovement(state,0).free,3);
  assert.equal(state.players[0].balance.metal,metal + 3);
  assert.equal(tile.kind,'void');
  assert.equal(tile.asteroidDebris,true);
  takeFlight(state);
  assert.equal(beginAction(state,mine),false);
});

test('Asteroidentrümmer senken die Stärke jeder angreifenden Einheit', () => {
  const state = game();
  const target = state.tiles.find(tile => tile.kind === 'asteroid');
  Object.assign(target,{kind:'void',name:'Leerer Sektor',visited:true,revealed:true});
  restoreCampaign(state);
  assert.equal(target.asteroidDebris,true);
  const origin = neighbors(state,target).find(tile => tile.kind !== 'home');
  for (const [owner,at] of [[0,origin.id],[1,target.id]]) {
    for (let i=0;i<3;i++) state.units.push({id:state.nextId++,owner,at,kind:'ship',moves:1,cargo:false});
  }
  const ship = state.units.find(unit => unit.owner === 0 && unit.kind === 'ship');
  const flight = {kind:'fly',unit:ship.id,to:target.id,carry:false};
  assert.equal(battleStrength(state,flight).debrisPenalty,1);
  assert.ok(beginAction(state,flight));
  assert.deepEqual(state.lastBattle.attackUnits.map(unit => unit.value),[2,2,2]);
  assert.deepEqual(state.lastBattle.defenseUnits.map(unit => unit.value),[3,3,3]);
  assert.equal(state.lastBattle.attackerLosses,3);
  assert.equal(state.lastBattle.defenderLosses,0);
  assert.equal(state.lastBattle.debrisPenalty,1);
});

test('Heimatwerft und Planetenwerft bauen Kampfschiffe, Spezialtruppen können an Bord', () => {
  const state = game();
  const player = state.players[0];
  const home = state.tiles[player.home];
  const planet = neighbors(state,home).find(tile => tile.kind === 'habitat');
  Object.assign(planet,{owner:0,outpost:true,visited:true});
  const buildAtHome = {kind:'ship',tile:home.id};
  player.balance.money = 0;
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
  ship.at = home.id;
  assert.ok(beginAction(state,{kind:'fly',unit:ship.id,to:planet.id,carry:true,troop:'tank'}));
  assert.deepEqual(ship.embarked,['tank']);
  assert.equal(troopCount(home,'tank'),0);
});

test('Eine Gasraffinerie aus einem alten Spiel bleibt installiert, kommt aber aus dem Deck', () => {
  const state = game();
  delete state.revisedDeck;
  const gas = state.tiles.find(tile => tile.kind === 'gas');
  Object.assign(gas,{owner:0,revealed:true,visited:true,outpost:true,tech:['refinery']});
  state.deck.push('refinery');
  state.players[0].hand = ['refinery','bastion'];
  restoreCampaign(state);
  assert.deepEqual(gas.tech,['refinery']);
  assert.ok(!state.deck.includes('refinery'));
  assert.deepEqual(state.players[0].hand,['bastion']);
  assert.equal(roundIncomeForecast(state)[0].energy,4);
});

test('Astari fördern vom Forschungsschiff aus statt zu landen', () => {
  const state = newCampaign([{...seats[0],race:'lights'},seats[1]],30973);
  const player = state.players[0];
  const [ore,planet] = ['ore','habitat'].map(kind => state.tiles.find(tile => tile.kind === kind));
  const [researchShip] = state.units.filter(unit => unit.owner === 0);

  state.players[1].passed = true;
  addCarrier(state,0,ore.id,[],'fighter');
  assert.equal(beginAction(state,{kind:'harvest',tile:ore.id}),false);
  researchShip.at = ore.id;
  assert.equal(beginAction(state,{kind:'land',unit:researchShip.id}),false);
  assert.equal(describeAction(state,{kind:'harvest',tile:ore.id}),'2 Metall fördern');
  const metal = player.balance.metal;
  assert.ok(beginAction(state,{kind:'harvest',tile:ore.id}));
  assert.equal(player.balance.metal,metal + 2);
  assert.equal(ore.owner,null);
  assert.equal(beginAction(state,{kind:'harvest',tile:ore.id}),false);

  researchShip.at = planet.id;
  Object.assign(planet,{owner:1,outpost:true});
  assert.equal(beginAction(state,{kind:'harvest',tile:planet.id}),false);
  Object.assign(planet,{owner:null,outpost:false});
  const blockade = addCarrier(state,1,planet.id);
  assert.equal(beginAction(state,{kind:'harvest',tile:planet.id}),false);
  blockade.at = ore.id;
  const culture = player.balance.culture;
  assert.ok(beginAction(state,{kind:'harvest',tile:planet.id}));
  assert.equal(player.balance.culture,culture + 1);
  assert.ok(state.units.includes(researchShip));
});

test('Jeder Außenposten liefert am Rundenende, manuelle Förderung braucht ein Schiff auf einem Sonderfeld', () => {
  const state = game();
  const [ore,planet,gas] = ['ore','habitat','gas'].map(kind => state.tiles.find(tile => tile.kind === kind));
  const dwarf = state.tiles.find(tile => tile.feature === 'dwarf');
  const scout = state.units.find(unit => unit.owner === 0 && unit.kind === 'rocket');
  for (const tile of [ore,planet,gas]) Object.assign(tile,{owner:0,outpost:true,revealed:true,visited:true});
  for (const tile of [ore,planet,gas]) {
    scout.at = tile.id;
    assert.equal(beginAction(state,{kind:'harvest',tile:tile.id}),false);
  }
  assert.deepEqual(roundIncomeForecast(state)[0],{energy:3,metal:2,culture:2,money:1});
  const balance = {...state.players[0].balance};
  endRound(state);
  assert.equal(state.players[0].balance.energy,balance.energy + 3);
  assert.equal(state.players[0].balance.metal,balance.metal + 2);
  assert.equal(state.players[0].balance.culture,balance.culture + 2);
  assert.equal(state.players[0].balance.money,balance.money + 1);
  state.current = 0;
  state.players[1].passed = true;
  gas.outpost = false;
  assert.ok(beginAction(state,{kind:'harvest',tile:gas.id}));
  assert.equal(state.players[0].balance.energy,balance.energy + 6);
  assert.equal(beginAction(state,{kind:'harvest',tile:gas.id}),false);
  assert.equal(beginAction(state,{kind:'harvest',tile:dwarf.id}),false);
  scout.at = dwarf.id;
  assert.ok(beginAction(state,{kind:'harvest',tile:dwarf.id}));
  assert.equal(state.players[0].balance.culture,balance.culture + 4);
});

test('Orbitalbastionen verteidigen Raumstationen und gehen mit ihnen verloren', () => {
  const state = game();
  const tile = state.tiles.find(tile => tile.feature === 'ruins');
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
  const ship = {...rocket,id:99,kind:'ship',shipClass:'destroyer'};
  state.units.push(ship);
  const attack = {kind:'fly',unit:ship.id,to:tile.id,carry:false};
  assert.deepEqual(battleStrength(state,attack),{attack:1,defense:1,attackBonus:0,defenseBonus:1});
  assert.ok(beginAction(state,attack));
  assert.equal(tile.stationOwner,undefined);
  assert.deepEqual(tile.tech,[]);
  assert.ok(state.discard.includes('bastion'));
  assert.equal(ship.at,tile.id);
});

test('Bombardierung stoppt erst die Produktion und verursacht danach bleibende Schäden', () => {
  const state = game();
  const [tile] = worlds(state,1,coronationWorlds);
  state.imperator = {player:1,since:1};
  tile.bunker = true;
  tile.production = ['bank'];
  const ship = {id:99,owner:0,at:tile.id,kind:'ship',moves:1,cargo:false};
  state.units.push(ship);
  const target = {kind:'bombard',unit:ship.id,target:'terraform'};
  assert.equal(beginAction(state,target),false);
  assert.ok(beginAction(state,{...target,target:'suppress'}));
  assert.equal(tile.suppressed,true);
  assert.equal(tile.terraforming,terraformRequirement(tile));
  assert.deepEqual(tile.production,['bank']);
  takeFlight(state);
  state.players[0].fleetMoves.free = 0;
  assert.equal(beginAction(state,target),false);
  state.players[0].fleetMoves.free = 1;
  assert.ok(beginAction(state,target));
  assert.equal(tile.terraforming,terraformRequirement(tile) - 1);
  assert.equal(state.imperator,null);
  takeFlight(state);
  assert.equal(beginAction(state,{...target,target:'bunker'}),false);
  state.players[0].fleetMoves.free = 1;
  assert.ok(beginAction(state,{...target,target:'production:bank'}));
  assert.deepEqual(tile.production,[]);
});

test('Handlimit wird beim Zugende durch einen Tausch eingehalten', () => {
  const state = game();
  const player = state.players[0];
  player.hand = ['reserve','yard','bastion','pact','evacuate','refinery','reserve'];
  const flight = available(state).find(action => action.kind === 'fly');
  assert.ok(beginAction(state,flight));
  assert.ok(chooseCard(state,0));
  assert.equal(player.hand.length,handLimit + 1);
  assert.equal(state.current,0);
  assert.equal(state.discarding,true);
  const energy = player.balance.energy;
  state.rng = 2000;
  assert.ok(exchangeCard(state,0));
  assert.equal(player.balance.energy,energy + 2);
  assert.equal(player.hand.length,handLimit);
  assert.equal(state.current,1);
});

test('Marktpreise reagieren für beide Spieler und nur für die gehandelte Ressource', () => {
  const state = game();
  const buy = {kind:'buy',resource:'metal',quantity:1};
  const sell = {...buy,kind:'sell'};
  state.players[0].balance.money = 12;
  assert.deepEqual(marketQuote(state,'metal'),{buy:2,sell:1});
  assert.ok(beginAction(state,buy));
  assert.ok(beginAction(state,buy));
  assert.deepEqual(marketQuote(state,'metal'),{buy:3,sell:2});
  assert.deepEqual(marketQuote(state,'energy'),{buy:2,sell:1});
  takeFlight(state);
  state.players[1].balance.metal = 6;
  for (let i = 0; i < 4; i++) assert.ok(beginAction(state,sell));
  assert.deepEqual(marketQuote(state,'metal'),{buy:1,sell:1});
});

test('Jedes Gesetz hat drei zunehmend teure Stufen mit je einem zusätzlichen Rundenertrag', () => {
  for (const [law,resource,startCost] of [['mobility','energy',3],['industry','metal',3],['education','culture',4]]) {
    const state = game();
    const player = state.players[0];
    state.players[1].passed = true;
    const baseline = roundIncomeForecast(state)[0][resource];
    const action = {kind:'decree',law};
    for (let level = 1; level <= 3; level++) {
      const cost = startCost + 2 * (level - 1);
      assert.equal(price(state,action).culture,cost);
      player.balance.culture = cost - 1;
      assert.equal(beginAction(state,action),false);
      player.balance.culture = cost;
      assert.ok(beginAction(state,action));
      assert.equal(player.balance.culture,0);
      assert.equal(roundIncomeForecast(state)[0][resource],baseline + level);
      if (level === 1) restoreCampaign(state);
    }
    player.balance.culture = 100;
    assert.equal(beginAction(state,action),false);
  }
});

test('Gesetze tragen zum Ertrag bei und Forschung bietet drei Technologien', () => {
  const state = game();
  const player = state.players[0];
  player.balance.culture = 8;
  assert.ok(beginAction(state,{kind:'decree',law:'education'}));
  assert.equal(roundIncomeForecast(state)[0].culture,2);
  takeFlight(state);
  assert.ok(beginAction(state,{kind:'research'}));
  assert.equal(state.offer.cards.length,3);
  assert.ok(state.offer.cards.every(card => cardIds.includes(card) && cards[card].kind === 'tech'));
  assert.ok(chooseCard(state,0));
  assert.equal(player.hand.length,1);
});

test('Eine neue Partie enthält vier Kopien pro Typ und die letzte Technologie bleibt erforschbar', () => {
  const state = game();
  assert.equal(state.deck.length,80);
  assert.equal(new Set(state.deck).size,20);
  for (const card of new Set(state.deck)) assert.equal(state.deck.filter(item => item === card).length,4);
  state.deck = ['pact'];
  state.discard = ['yard'];
  assert.ok(beginAction(state,{kind:'research'}));
  assert.deepEqual(state.offer.cards,['yard']);
  assert.ok(chooseCard(state,0));
  state.current = 0;
  assert.equal(beginAction(state,{kind:'research'}),false);
});

test('Alte Spielstände ergänzen nur fehlende Deckkarten und behalten die bisherigen Karten', () => {
  const state = game();
  const oldCards = ['reserve','pact','evacuate','yard','bastion'];
  delete state.expandedCardRoster;
  state.deck = [...oldCards,...oldCards.slice(1)];
  state.players[0].hand = [oldCards[0]];
  const existing = [...state.deck];
  restoreCampaign(state);
  assert.deepEqual(state.deck.slice(0,existing.length),existing);
  assert.equal(state.deck.length + state.players[0].hand.length,80);
  restoreCampaign(state);
  assert.equal(state.deck.length + state.players[0].hand.length,80);
});

test('Flottenakademie braucht zwei Kolonien und wird für zwölf Kultur einmalig erforscht', () => {
  const state = game();
  const player = state.players[0];
  const academy = {kind:'fleetAcademy'};
  player.balance.culture = 12;
  assert.equal(beginAction(state,academy),false);
  worlds(state,0,2);
  player.balance.culture--;
  assert.equal(beginAction(state,academy),false);
  player.balance.culture++;
  const deck = [...state.deck];
  assert.ok(beginAction(state,academy));
  assert.equal(player.fleetAcademy,true);
  assert.equal(player.balance.culture,0);
  assert.equal(state.current,1);
  assert.deepEqual(state.deck,deck);
  takeFlight(state);
  player.balance.culture = 12;
  assert.equal(beginAction(state,academy),false);
});

test('Die Flottenakademie verbindet Anflug und Bodenangriff einmal pro Runde', () => {
  const state = game();
  const player = state.players[0];
  const center = state.tiles.find(tile => tile.feature === 'nexus');
  const [origin, secondOrigin] = neighbors(state,center);
  const secondTarget = neighbors(state,secondOrigin).find(tile => tile !== center && tile.kind !== 'home');
  Object.assign(secondTarget,{kind:'ore',owner:1,revealed:true,visited:true});
  const ship = {id:99,owner:0,at:origin.id,kind:'ship',moves:1,embarked:['tank']};
  const secondShip = {id:100,owner:0,at:secondOrigin.id,kind:'ship',moves:1,embarked:['infantry']};
  state.units.push(ship,secondShip);
  const assault = {kind:'academyAssault',unit:ship.id,to:center.id};
  assert.equal(beginAction(state,assault),false);
  player.fleetAcademy = true;
  state.nexusOwner = 1;
  center.visited = true;
  center.troops = 1;
  player.balance.energy = 2;
  assert.equal(beginAction(state,assault),false);
  player.balance.energy = 3;
  state.units.push({id:101,owner:1,at:center.id,kind:'ship',moves:1});
  assert.equal(beginAction(state,assault),false);
  state.units.pop();
  assert.ok(beginAction(state,assault));
  assert.equal(state.lastBattle.kind,'ground');
  assert.equal(state.lastBattle.tile,center.id);
  assert.equal(ship.at,center.id);
  assert.equal(fleetMovement(state,0).free,5);
  assert.equal(player.balance.energy,0);
  assert.equal(state.nexusOwner,0);
  assert.equal(troopCount(center),1);
  assert.equal(player.fleetAcademyUsed,true);
  assert.ok(chooseCard(state,null));
  takeFlight(state);
  player.balance.energy = 3;
  const second = {kind:'academyAssault',unit:secondShip.id,to:secondTarget.id};
  assert.equal(beginAction(state,second),false);
  endRound(state);
  assert.equal(player.fleetAcademyUsed,undefined);
  state.current = 0;
  assert.ok(beginAction(state,second));
});

test('Das Hauptquartier belegt einen von vier Bauplätzen auf dem Heimatplaneten', () => {
  const state = game();
  const player = state.players[0];
  const home = state.tiles[player.home];
  Object.assign(player.balance,{metal:12,money:12,culture:12});
  const order = {kind:'buildProduction',tile:home.id,building:'bank'};
  assert.ok(beginAction(state,order,2));
  assert.deepEqual(surfaceSlots(home),['headquarters',null,'bank',null]);
  takeFlight(state);
  assert.equal(beginAction(state,{...order,building:'plant'},2),false);
  assert.equal(beginAction(state,{...order,building:'plant'},0),false);
  assert.ok(beginAction(state,{...order,building:'plant'},3));
  takeFlight(state);
  assert.ok(beginAction(state,{...order,building:'refinery'},1));
  takeFlight(state);
  assert.equal(beginAction(state,{...order,building:'university'}),false);
});

test('Jede abgeschlossene Terraforming-Stufe öffnet genau einen Bauplatz auf einem Planeten', () => {
  for (const [kind,stages] of [['habitat',1],['ore',2],['gas',3]]) {
    const state = game();
    const tile = state.tiles.find(tile => tile.kind === kind);
    Object.assign(tile,{owner:0,outpost:true,revealed:true,visited:true,terraformLimit:stages});
    Object.assign(state.players[0].balance,{energy:6,metal:8,money:4,culture:6});
    assert.equal(terraformRequirement(tile),stages);
    const base = 2;
    const build = {kind:'buildProduction',tile:tile.id,building:'bank'};
    const terraform = {kind:'terraform',tile:tile.id};
    for (let stage = 0; stage < stages; stage++) {
      state.current = 0;
      state.players[1].passed = true;
      assert.equal(surfaceSlots(tile).length,base + stage);
      assert.equal(beginAction(state,build,base + stage),false);
      assert.ok(beginAction(state,terraform));
      assert.equal(surfaceSlots(tile).length,base + stage);
      assert.ok(finishPlayerRound(state));
      assert.equal(surfaceSlots(tile).length,base + stage + 1);
    }
    state.current = 0;
    assert.ok(beginAction(state,build,2));
    assert.deepEqual(surfaceSlots(tile),['outpost',null,'bank',...Array(stages - 1).fill(null)]);
    assert.equal(beginAction(state,build,base + stages),false);
  }
});

test('Jeder Planetentyp kann bei der Auslage eine, zwei oder drei Terraforming-Stufen erhalten', () => {
  const limits = {habitat:new Set(),ore:new Set(),gas:new Set()};
  for (const seed of [0,42,30973,117069,84217,4294967295,13487,597121,98103365]) {
    for (const tile of newCampaign(threeSeats,seed).tiles) {
      if (limits[tile.kind]) limits[tile.kind].add(terraformRequirement(tile));
    }
  }
  for (const actual of Object.values(limits)) assert.deepEqual(actual,new Set([1,2,3]));
});

test('Bauplätze kosten je eine zusätzliche Kultur und der Außenposten hat seinen festen Platz', () => {
  const state = game();
  const planet = state.tiles.find(tile => tile.kind === 'habitat');
  const player = state.players[0];
  Object.assign(planet,{owner:0,revealed:true,terraforming:2,terraformLimit:3});
  const outpost = {kind:'outpost',tile:planet.id};
  assert.equal(beginAction(state,outpost,1),false);
  assert.ok(beginAction(state,outpost));
  assert.deepEqual(surfaceSlots(planet),['outpost',null,null,null]);
  assert.ok(chooseCard(state,null));
  takeFlight(state);

  const bank = {kind:'buildProduction',tile:planet.id,building:'bank'};
  assert.equal(price(state,bank,1).culture,1);
  assert.equal(price(state,bank,3).culture,3);
  player.balance.culture = 2;
  const before = structuredClone(state);
  assert.equal(beginAction(state,bank,3),false);
  assert.deepEqual(state,before);
  player.balance.culture = 3;
  assert.ok(beginAction(state,bank,3));
  assert.equal(player.balance.culture,0);
  assert.deepEqual(surfaceSlots(planet),['outpost',null,null,'bank']);
});

test('Ältere Gasriesen-Kolonien bleiben beim Laden fertig und bestehende Gebäude belegen das Baulimit', () => {
  const state = game();
  const gas = state.tiles.find(tile => tile.kind === 'gas');
  const planet = state.tiles.find(tile => tile.kind === 'habitat');
  delete gas.terraformLimit;
  delete planet.terraformLimit;
  Object.assign(gas,{owner:0,outpost:true,terraforming:2,terraformArt:races.humans.art});
  Object.assign(planet,{owner:0,outpost:true,revealed:true,terraforming:1,production:['bank','plant','university']});
  restoreCampaign(state);
  assert.equal(isColony(gas),true);
  assert.equal(surfaceSlots(gas).length,5);
  assert.equal(surfaceSlots(planet).length,3);
  assert.equal(planet.production.length,3);
  assert.equal(beginAction(state,{kind:'buildProduction',tile:planet.id,building:'refinery'}),false);
});

test('Raumhabitate haben drei Bauplätze und liefern am Rundenende ein Geld', () => {
  const state = game();
  const habitat = state.tiles.find(tile => tile.feature === 'pulsar');
  Object.assign(habitat,{spaceHabitat:true,owner:0,outpost:true,revealed:true,visited:true});
  Object.assign(state.players[0].balance,{energy:5,metal:8,money:8,culture:8});
  state.players[1].passed = true;
  assert.deepEqual(surfaceSlots(habitat),['outpost',null,null]);
  const bank = {kind:'buildProduction',tile:habitat.id,building:'bank'};
  assert.equal(beginAction(state,bank,3),false);
  assert.ok(beginAction(state,bank,1));
  assert.deepEqual(surfaceSlots(habitat),['outpost','bank',null]);
  const university = {...bank,building:'university'};
  assert.ok(beginAction(state,university,2));
  assert.equal(beginAction(state,{...bank,building:'plant'}),false);
  assert.deepEqual(surfaceSlots(habitat),['outpost','bank','university']);
  assert.equal(roundIncomeForecast(state)[0].culture,4);
  assert.equal(roundIncomeForecast(state)[0].money,3);
  addCarrier(state,1,habitat.id);
  assert.equal(roundIncomeForecast(state)[0].money,1);
});

test('Astari starten im Heimathabitat und die Gasheimat der Cephali gibt einen Energiebonus', () => {
  const state = newCampaign([{...seats[0],race:'lights'},{...seats[1],race:'greys'}],30973);
  const [astari,cephali] = state.players.map(player => state.tiles[player.home]);
  assert.equal(astari.spaceHabitat,true);
  assert.equal(terraformRequirement(astari),0);
  assert.equal(imperialControl(state,0).held,0);
  assert.deepEqual(surfaceSlots(astari),['headquarters',null,null]);
  assert.equal(roundIncomeForecast(state)[0].money,2);
  assert.equal(roundIncomeForecast(state)[0].culture,2);
  assert.equal(state.units.filter(unit => unit.owner === 0 && unit.at === astari.id).length,2);
  assert.equal(productionYield(cephali,'plant'),2);
  assert.equal(productionYield(cephali,'bank'),1);
  assert.ok(available(state,{showUnaffordableConstruction:true}).some(action => action.kind === 'rocket' && action.tile === astari.id));
  delete astari.spaceHabitat;
  delete cephali.homeProductionBonus;
  restoreCampaign(state);
  assert.equal(astari.spaceHabitat,true);
  assert.equal(productionYield(cephali,'plant'),2);
});

test('Jede Heimatwelt zahlt ihren Standortbonus auch nach dem Laden älterer Spielstände aus', () => {
  const bonuses = {
    humans:'university',greys:'plant',shells:'university',tentacles:'university',
    avians:'university',rocks:'refinery',lights:'university',insects:'refinery'
  };
  for (const [race,bonus] of Object.entries(bonuses)) {
    const state = newCampaign([{...seats[0],race},seats[1]],30973);
    const home = state.tiles[state.players[0].home];
    assert.equal(productionYield(home,bonus),2,race);
    assert.equal(productionYield(home,'bank'),1,race);
    delete home.homeProductionBonus;
    home.production = [bonus];
    restoreCampaign(state);
    const {sources} = roundIncomeDetails(state)[0];
    const label = {university:'Universität',plant:'Kernkraftwerk',refinery:'Metallraffinerie'}[bonus];
    assert.equal(sources.find(source => source.label === label)?.amount,2,race);
  }
});

test('Astari gründen Raumhabitate vergünstigt und vollständig ausgebaute Habitate zählen für den Thron', () => {
  const state = newCampaign([{...seats[0],race:'lights'},seats[1]],30973);
  const tile = state.tiles.find(tile => tile.feature === 'pulsar');
  Object.assign(tile,{revealed:true,visited:true});
  state.units[0].at = tile.id;
  const action = {kind:'habitat',tile:tile.id,unit:state.units[0].id};
  assert.deepEqual(price(state,action),{energy:2,metal:1,money:0,culture:1});
  assert.ok(beginAction(state,action));
  assert.equal(state.units.some(unit => unit.id === action.unit),false);
  assert.equal(tile.owner,0);
  assert.equal(terraformRequirement(tile),2);
  state.current = 0;
  assert.deepEqual(price(state,{kind:'terraform',tile:tile.id}),{energy:2,metal:0,money:0});
  state.current = 1;
  tile.terraforming = 2;
  assert.equal(isColony(tile),true);
  assert.equal(imperialControl(state,0).held,1);
  assert.ok(finishPlayerRound(state));
  assert.deepEqual(price(state,action),{energy:2,metal:1,money:0,culture:2});
  for (const [founded,culture] of [[2,3],[3,4],[5,4]]) {
    state.players[0].habitatsFounded = founded;
    assert.equal(price(state,action).culture,culture);
  }
});

test('Avari erhalten über Himmelsrouten erst ab drei Kolonien ohne Blockade Metall und Kultur', () => {
  const state = newCampaign([{...seats[0],race:'avians'},seats[1]],30973);
  const [first,,third] = worlds(state,0,3);
  third.terraforming = 0;
  const output = () => roundIncomeDetails(state)[0].sources.filter(source => source.label === 'Himmelsrouten');
  assert.deepEqual(output(),[]);
  third.terraforming = terraformRequirement(third);
  assert.deepEqual(output().map(source => [source.resource,source.amount]),[['metal',1],['culture',1]]);
  addCarrier(state,1,first.id);
  assert.deepEqual(output(),[]);
});

test('Terraner können ein teureres Raumhabitat gründen und in zwei Stufen zur Kolonie ausbauen', () => {
  const state = newCampaign([{...seats[0],race:'humans'},seats[1]],30973);
  const player = state.players[0];
  const site = state.tiles.find(tile => tile.feature === 'pulsar');
  Object.assign(site,{revealed:true,visited:true});
  const [rocket] = state.units;
  const foundation = {kind:'habitat',tile:site.id,unit:rocket.id};
  rocket.at = site.id;
  Object.assign(player.balance,{energy:3,metal:2,culture:0});
  assert.deepEqual(price(state,foundation),{energy:2,metal:2,money:0,culture:1});
  assert.equal(beginAction(state,foundation),false);
  player.balance.culture = 1;
  assert.ok(beginAction(state,foundation));
  assert.deepEqual(player.balance,{energy:1,metal:0,money:4,culture:0});
  assert.equal(fleetMovement(state,0).free,3);
  assert.equal(state.units.includes(rocket),false);
  assert.equal(site.spaceHabitat,true);
  assert.equal(site.outpost,true);
  assert.equal(imperialControl(state,0).held,0);

  assert.ok(finishPlayerRound(state));
  Object.assign(player.balance,{energy:4,metal:3,culture:4});
  const upgrade = {kind:'terraform',tile:site.id};
  assert.ok(beginAction(state,upgrade));
  assert.ok(finishPlayerRound(state));
  assert.equal(site.terraforming,1);
  assert.equal(imperialControl(state,0).held,0);
  if (state.current !== 0) assert.ok(finishPlayerRound(state));
  assert.ok(beginAction(state,upgrade));
  assert.ok(finishPlayerRound(state));
  assert.equal(site.terraforming,2);
  assert.equal(imperialControl(state,0).held,1);
  assert.equal(roundIncomeForecast(state)[0].culture,3);
});

test('Eine fertige Kolonie übernimmt die Heimatgrafik des Volks', () => {
  const state = newCampaign([{...seats[0],race:'rocks'},seats[1]],30973);
  const tile = state.tiles.find(tile => tile.kind === 'habitat');
  Object.assign(tile,{owner:0,outpost:true,revealed:true,visited:true});
  state.players[0].balance.culture = 2;
  assert.ok(beginAction(state,{kind:'terraform',tile:tile.id}));
  assert.equal(tile.terraformArt,undefined);
  endRound(state);
  assert.equal(tile.terraformArt,state.tiles[state.players[0].home].art);
  assert.equal(isColony(tile),true);
});

test('Schiffsklassen kontern einander und Kreuzer profitieren von einer ausgebauten Sternenbasis', () => {
  const state = game();
  const target = state.tiles.find(tile => tile.feature === 'ruins');
  const from = neighbors(state,target).find(tile => tile.kind !== 'home');
  Object.assign(target,{revealed:true,visited:true});
  const attack = {kind:'fly',unit:70,to:target.id,carry:false};
  const attacker = {id:70,kind:'ship',shipClass:'fighter',owner:0,at:from.id,moves:1,cargo:false};
  const defender = {...attacker,id:71,shipClass:'destroyer',owner:1,at:target.id};
  state.units.push(attacker,defender);
  assert.ok(beginAction(state,attack));
  assert.deepEqual(state.lastBattle.attackUnits.map(unit => unit.value),[5]);
  assert.deepEqual(state.lastBattle.defenseUnits.map(unit => unit.value),[4]);
  assert.equal(state.lastBattle.defenderLosses,1);
  assert.equal(state.lastBattle.attackUnits[0].counter,true);

  const base = game();
  const station = base.tiles[target.id];
  Object.assign(station,{revealed:true,visited:true,stationOwner:1});
  base.current = 1;
  Object.assign(base.players[1].balance,{metal:2,money:1,culture:1});
  assert.ok(beginAction(base,{kind:'upgradeStation',tile:station.id}));
  assert.equal(station.stationLevel,2);
  base.units.push({...attacker,at:from.id,moves:1,shipClass:'cruiser'}, {...defender,shipClass:'cruiser'});
  assert.ok(beginAction(base,attack));
  assert.deepEqual(base.lastBattle.attackUnits.map(unit => unit.value),[3]);
  assert.deepEqual(base.lastBattle.defenseUnits.map(unit => unit.value),[5,2]);
});

test('Die Zentralflotte wartet neutral, verlangt Geldproduktion und parkt bei Produktionsverlust', () => {
  const state = game();
  const nexus = state.tiles.find(tile => tile.feature === 'nexus');
  const fleet = state.units.filter(unit => unit.leased);
  assert.deepEqual(fleet.map(unit => unit.shipClass),['cruiser','cruiser','fighter','fighter']);
  assert.ok(fleet.every(unit => unit.at === nexus.id && unit.owner === neutralFleet));
  const ship = addCarrier(state,0,nexus.id,['infantry']);
  assert.ok(beginAction(state,{kind:'invade',unit:ship.id}));
  assert.equal(state.nexusOwner,0);
  assert.equal(troopCount(nexus),1);
  assert.ok(fleet.every(unit => unit.owner === neutralFleet));
  assert.match(state.log[0],/Zentralflotte bleibt neutral.*3 Geld pro Runde/);
  state.current = 0;
  const tiles = worlds(state,0,2);
  state.tiles[state.players[0].home].production = ['bank'];
  for (const tile of tiles) tile.production = ['bank'];
  assert.ok(beginAction(state,{kind:'sell',resource:'energy',quantity:1}));
  assert.ok(fleet.every(unit => unit.owner === 0));
  assert.equal(roundIncomeDetails(state)[0].sources.find(row => row.label === 'Tribut der Zentralstation')?.amount,-4);
  const position = neighbors(state,nexus)[0].id;
  fleet[0].at = position;
  state.current = 1;
  const enemy = addCarrier(state,1,tiles[0].id);
  assert.ok(beginAction(state,{kind:'bombard',unit:enemy.id,target:'suppress'}));
  assert.ok(fleet.every(unit => unit.owner === neutralFleet));
  assert.equal(fleet[0].at,position);
  state.current = 1;
  state.tiles[state.players[1].home].production = ['bank'];
  for (const tile of worlds(state,1,2,2)) tile.production = ['bank'];
  ship.at = position;
  nexus.troops = 0;
  const invader = addCarrier(state,1,nexus.id,['infantry']);
  assert.ok(beginAction(state,{kind:'invade',unit:invader.id}));
  assert.equal(state.nexusOwner,1);
  assert.ok(fleet.every(unit => unit.owner === 1));
  assert.equal(fleet[0].at,position);
});

test('Genau vier Geldproduktion reichen zur sofortigen Übernahme der Zentralflotte', () => {
  const state = game();
  const nexus = state.tiles.find(tile => tile.feature === 'nexus');
  const home = state.tiles[state.players[0].home];
  for (const tile of [home,...worlds(state,0,2)]) tile.production = ['bank'];
  state.players[0].balance.money = 0;
  const ship = addCarrier(state,0,nexus.id,['infantry']);
  assert.ok(beginAction(state,{kind:'invade',unit:ship.id}));
  assert.equal(state.nexusOwner,0);
  assert.equal(state.nexusPaid,true);
  assert.ok(state.units.filter(unit => unit.leased).every(unit => unit.owner === 0));
  assert.equal(fleetMovement(state,0).total,9);
  delete state.nexusPaid;
  restoreCampaign(state);
  assert.equal(state.nexusPaid,true);
  assert.equal(fleetMovement(state,0).total,9);
});

test('Die Zentralstation bleibt nach einem Bodenangriff bestehen und die Garnison wechselt erst nach dem Sieg', () => {
  const state = game();
  const nexus = state.tiles.find(tile => tile.feature === 'nexus');
  nexus.troops = 1;
  state.nexusOwner = 1;
  const attacker = {id:99,owner:0,at:nexus.id,kind:'ship',shipClass:'destroyer',moves:1,embarked:['infantry']};
  const escort = {id:100,owner:1,at:nexus.id,kind:'ship',moves:1};
  state.units.push(attacker,escort);
  const invasion = {kind:'invade',unit:attacker.id};
  assert.equal(beginAction(state,invasion),false);
  state.units.pop();
  for (const target of ['suppress','surface','destroy']) {
    assert.equal(beginAction(state,{kind:'bombard',unit:attacker.id,target}),false);
  }
  assert.ok(beginAction(state,invasion));
  assert.equal(state.nexusOwner,1);
  assert.equal(troopCount(nexus),1);
  takeFlight(state);
  attacker.moves = 1;
  state.players[0].hand.push('evacuate');
  invasion.order = true;
  assert.ok(beginAction(state,invasion));
  assert.equal(state.lastBattle.defender,1);
  assert.equal(state.nexusOwner,0);
  assert.equal(troopCount(nexus),1);
  assert.equal(nexus.feature,'nexus');
});

test('Die drei Truppentypen kontern einander', () => {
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

test('Jedes Volk spielt alle neun Gegner mit vertauschten Startplätzen', () => {
  const stats = simulationStats();
  const pairs = new Set();
  const positions = [new Map(),new Map()];
  assert.equal(roundRobinGames,90);
  for (let i = 0; i < racePairings.length; i++) {
    const first = simulateRoundRobinGame(stats,30973,1,true);
    const second = simulateRoundRobinGame(stats,30973,1,true);
    const lineup = first.players.map(player => player.race);
    assert.notEqual(lineup[0],lineup[1]);
    pairs.add([...lineup].sort().join(':'));
    assert.deepEqual(second.players.map(player => player.race),[...lineup].reverse());
    assert.equal(first.seed,second.seed);
    assert.deepEqual(first.players.map(player => player.pilot),second.players.map(player => player.pilot));
    for (const state of [first,second]) {
      for (const [seat,player] of state.players.entries()) {
        const counts = positions[seat];
        counts.set(player.race,(counts.get(player.race) ?? 0) + 1);
      }
    }
  }
  assert.equal(pairs.size,45);
  for (const seat of positions) assert.deepEqual([...seat.values()],Array(10).fill(9));
  assert.ok(Object.values(stats.races).every(statistic => statistic.games === 18));
  assert.ok(stats.pairings.every(pair => pair.games === 2));
  assert.equal(stats.finished,90);
});

test('Ein Mantiden-Bot nutzt geladene Bodentrupps für den Angriff auf eine Kolonie', () => {
  const state = newCampaign([{...seats[0],race:'insects'},seats[1]],30973);
  const [colony] = worlds(state,1,1);
  const carrier = addCarrier(state,0,colony.id,['infantry','tank']);
  botTurn(state,'balanced');
  assert.equal(colony.owner,0);
  assert.equal(troopCount(colony),2);
  assert.equal(carrier.embarked,undefined);
});

test('Ein Bot beendet seinen Zug einschließlich einer möglichen Kartenwahl', () => {
  const state = game();
  botTurn(state,'balanced');
  assert.equal(state.turn,1);
  assert.equal(state.pending,undefined);
  assert.equal(state.offer,undefined);
});
