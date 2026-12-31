import { cards, resources } from './campaign-data.ts';
import type { Balance, Card } from './campaign-data.ts';
import { raceIds } from './races.ts';
import type { Race } from './races.ts';
import {
  abilityRace, actionTile, available, battleForecast, battleKinds, battleTallies, beginAction, buyFleetMove, canAttack, canFoundHabitat, canHarvestFrom, chooseCard, choosePortalExit, civicLawLevel, civicLaws, distance, exchangeCard, findUnit, fleetMoveCulture, handLimit,
  coronationWorlds, finishPlayerRound, isBlockaded, isColony, marketMoneyChange, newCampaign, orbitalHarvestYield,
  fleetMovement, portalExits, prepareBattle, preparePortalBattle, productionBuildings, productionYield, random, terraformRequirement, transportCapacity, troopAdvantage, troopCount, troopKinds
} from './campaign.ts';
import type { Action, BattlePlan, BattleSetup, CampaignState, PlayerCount, Seat, StartRules, Strategy, Tile, Unit } from './campaign.ts';

export const strategyNames: Record<Strategy, string> = {
  balanced: 'Ausgewogen', industry: 'Industrie', aggressive: 'Expansion'
};

function targets(state: CampaignState, kind: 'ore' | 'habitat' | 'gas') {
  return state.tiles.filter(tile => tile.kind === kind && tile.revealed);
}

function toward(from: Tile, to: Tile, fields: Tile[]) {
  if (!fields.length) return 0;
  const nearest = (tile: Tile) => Math.min(...fields.map(field => distance(field, tile)));
  return nearest(from) - nearest(to);
}

function botScore(state: CampaignState, action: Action, strategy: Strategy, own: Unit[], fighters: Unit[]) {
  const player = state.players[state.current];
  const duel = state.players.length === 2;
  const race = abilityRace(state);
  const voidSettler = race === 'lights';
  const mantids = race === 'insects';
  const balance = player.balance;
  const id = actionTile(state, action);
  const tile = id === undefined ? undefined : state.tiles[id];
  const interest = strategy === 'industry' ? 3 : strategy === 'aggressive' ? -2 : 0;
  const fleets = state.units.filter(unit => unit.kind === 'ship' && unit.owner !== -1 && canAttack(state,state.current,unit.owner));
  const territory = state.tiles.filter(field => field.owner === state.current);
  const projects = territory.filter(field => terraformRequirement(field) && !isColony(field));
  const orbitSafe = (field: Tile) => !fleets.some(unit => unit.at === field.id);
  const freeOre = targets(state,'ore').filter(field => field.owner === null);
  const freeHabitat = targets(state,'habitat').filter(field => field.owner === null);
  const cultureSources = state.tiles.filter(field => field.revealed && field.feature === 'dwarf' &&
    field.owner === null && !player.harvested.includes(field.id) && orbitSafe(field));
  const readyTransport = own.some(unit => unit.embarked?.length);
  const crown = state.imperator?.player;
  const centerOwner = state.nexusOwner;
  const centerObjective = crown !== undefined && centerOwner !== state.current &&
    (crown === state.current || centerOwner === crown) &&
    (centerOwner === undefined || canAttack(state,state.current,centerOwner));
  const center = state.tiles.find(field => field.feature === 'nexus');
  const colonyCount = territory.filter(isColony).length;
  const expansion = crown === state.current ? 8 : 0;
  const rivals = state.tiles.filter(field => field.owner !== null && canAttack(state,state.current,field.owner) &&
    (isColony(field) || field.terraformPending));
  const recruitmentWorlds = territory.filter(field => troopCount(field) > 0);
  const priority = (field: Tile) => (field.owner === crown ? 11 : 0) + (isColony(field) ? 5 : 0);
  const ownBlockades = territory.filter(field => isBlockaded(state, field) &&
    (isColony(field) || field.terraformPending));
  switch (action.kind) {
    case 'buy': {
      const buy = -marketMoneyChange(state,action);
      if (action.resource === 'energy') return balance.energy < 2 && balance.money >= 4 + buy ? 21 : -3;
      if (action.resource === 'metal') return balance.metal < 3 && balance.money >= 3 + buy ? 15 + action.quantity : -5;
      return balance.culture < (voidSettler ? 3 : 2) && balance.money >= 1 + buy && (projects.length > 0 ||
        !territory.some(field => field.production?.includes('university'))) ? 21 : -12;
    }
    case 'biosphere': return balance[action.from] >= 5 && balance[action.to] < 2 ? 19 : -10;
    case 'sell': {
      if (action.resource === 'energy' && balance.energy - action.quantity < 3) return -9;
      if (action.resource === 'metal' && balance.metal - action.quantity < 3) return -8;
      if (action.resource === 'culture' && balance.culture - action.quantity < 3) return -8;
      return (balance.money < 3 ? 15 : balance.money < 7 ? 8 : 0) + action.quantity;
    }
    case 'troop': {
      if (centerObjective && !readyTransport && !recruitmentWorlds.length) return 37;
      const waiting = own.some(unit => transportCapacity(unit) > (unit.embarked?.length ?? 0) && unit.at === tile!.id);
      const defenders = troopCount(tile!);
      const exposed = state.units.some(unit => unit.owner !== state.current && unit.embarked?.length &&
        distance(state.tiles[unit.at],tile!) <= 2);
      if (mantids && rivals.length && waiting && defenders < 2) return 26 - 3 * defenders;
      return (exposed && defenders < 2 ? 22 : 0) + (waiting && !defenders ? 17 : 1) - defenders * 5 -
        2 * troopCount(tile!,action.troop ?? 'infantry');
    }
    case 'ship': {
      const currentFleet = fighters.filter(ship => !ship.leased);
      if (centerObjective && currentFleet.length === 0) return 36 - interest - Number(action.shipClass !== 'fighter');
      if (mantids && rivals.length && currentFleet.length < (crown === undefined ? 2 : 3)) {
        const capitalShip = currentFleet.some(ship => ship.shipClass !== 'fighter');
        const preferred = capitalShip ? 'fighter' : 'cruiser';
        return (ownBlockades.length ? 41 : currentFleet.length ? 29 : 32) - Number((action.shipClass ?? 'cruiser') !== preferred) * 4;
      }
      if (duel && currentFleet.length === 1 && (ownBlockades.length || rivals.length) && (fleets.length || crown !== undefined)) {
        return (ownBlockades.length ? 37 : 26) - interest - Number((action.shipClass ?? 'cruiser') !== 'cruiser') * 2;
      }
      return fighters.length ? 4 : (ownBlockades.length ? 41 :
        crown !== undefined && crown !== state.current ? 31 :
        rivals.length ? 23 : balance.money >= 6 ? 14 : 8) - interest -
        (action.shipClass === 'fighter' ? 0 : action.shipClass === 'destroyer' ? 2 : 1);
    }
    case 'rocket': {
      const rockets = own.filter(unit => unit.kind === 'rocket').length;
      return rockets === 0 ? 39 : rockets === 1 ? 25 : territory.length > 3 && !readyTransport ? 8 : 1;
    }
    case 'outpost': return terraformRequirement(tile!) ? 25 + interest + expansion +
      (tile!.kind === 'habitat' ? 3 : balance.metal < 3 ? 5 : 0) : 5 + interest;
    case 'habitat': {
      if (voidSettler) return 30 + expansion - projects.length * 7;
      const nearbyPlanet = [...freeHabitat,...freeOre].some(field => orbitSafe(field) && distance(field,tile!) <= 1);
      return 23 + interest + expansion - projects.length * 5 - (nearbyPlanet ? 9 : 0) - (balance.metal < 4 ? 5 : 0);
    }
    case 'terraform': return 30 + interest + expansion + (tile!.kind === 'habitat' ? 4 : 0) +
      (colonyCount >= coronationWorlds - 1 ? 4 : 0);
    case 'mine': return balance.metal < 5 ? 29 : 16;
    case 'station': return fighters.length && rivals.some(field => distance(field,tile!) <= 2) ? 12 : -7;
    case 'upgradeStation': return fleets.some(ship => distance(state.tiles[ship.at],tile!) <= 2) ? 16 : 1;
    case 'shipyard': return !fighters.length && rivals.some(field => distance(field,tile!) <= 2) ? 16 : 1;
    case 'bunker': return isColony(tile!) && rivals.some(field => distance(field,tile!) <= 2) ? 16 : 3;
    case 'buildProduction': {
      const resource = productionBuildings[action.building].resource;
      const needsUniversity = action.building === 'university' &&
        !territory.some(field => field.production?.includes('university') && !isBlockaded(state,field));
      return 4 + interest + 4 * productionYield(tile!,action.building) + (balance[resource] < 4 ? 5 : 0) +
        (needsUniversity ? (voidSettler ? 23 : 13) : 0);
    }
    case 'decree': return (civicLaws[action.law].resource === 'culture' ? 23 : 15) - 4 * civicLawLevel(player,action.law);
    case 'research': return balance.culture >= 5 && player.hand.length < handLimit ? 15 : -9;
    case 'fleetAcademy': return fighters.length ? 34 - interest : 12;
    case 'academyAssault': return tile!.feature === 'nexus' ? 61 : 39 + priority(tile!) - interest;
    case 'bombard': {
      if (action.target === 'destroy') return tile!.owner === crown || strategy === 'aggressive' ? 30 + priority(tile!) : 12;
      if (action.target === 'surface') return tile!.owner === crown || strategy === 'aggressive' ? 21 : 8;
      return action.target === 'terraform' || action.target === 'suppress' ? 28 + priority(tile!) : 15 + priority(tile!);
    }
    case 'tech':
      if (action.card === 'reserve') return tile!.terraformPending ? 9 : 32 + tile!.terraforming * 4;
      if (action.card === 'pact') return rivals.some(field => distance(field,tile!) <= 3) ? 26 - interest : 6 - interest;
      if (action.card === 'pioneers') return voidSettler ? 0 : 35 + priority(tile!);
      if (action.card === 'retreat') return balance.energy < 2 && isBlockaded(state,tile!) ? 22 : 4;
      if (action.card === 'jammer') return fighters.length && fleets.length ? 18 - interest : 4;
      if (action.card === 'shield' || action.card === 'hospital') return (rivals.some(field => distance(field,tile!) <= 2) ? 22 : 8) - interest;
      if (action.card === 'industry') return 9 + (tile!.production?.length ?? 0) * 4 + interest;
      if (action.card === 'tradeRoute') return balance.money >= 3 && (balance.metal < 3 || balance.energy < 3) ? 21 : 8;
      return (action.card === 'yard' ? 17 : 12) + interest;
    case 'harvest':
      if (tile!.feature === 'dwarf') return balance.culture < 5 ? (voidSettler ? 33 : 23) : 9;
      if (tile!.kind === 'ore') return balance.metal < 5 ? 29 : 9;
      if (tile!.kind === 'habitat') return balance.culture < 5 ? 25 : 8;
      return balance.energy < 4 ? 21 : balance.energy < 7 ? 14 : 4;
    case 'load': {
      if (!fleetMovement(state,state.current).free) return -5;
      if (troopCount(tile!) <= 2 && fleets.some(unit => distance(state.tiles[unit.at],tile!) === 1)) return -5;
      if (centerObjective && !readyTransport) return 41;
      if (mantids && rivals.length) {
        const ship = findUnit(state,action.unit)!;
        const amount = ship.embarked?.length ?? 0;
        return 29 + Number(transportCapacity(ship) > 1) * 3 - amount * 3;
      }
      return rivals.some(field => distance(field,tile!) <= 3) ? 18 : -1;
    }
    case 'unload': {
      const threatened = fleets.some(unit => distance(state.tiles[unit.at], tile!) === 1);
      return threatened && troopCount(tile!) < 2 ? 13 : -4;
    }
    case 'invade': {
      if (tile!.feature === 'nexus') return 48 + Number(centerObjective) * 12;
      const attacker = findUnit(state,action.unit)?.embarked?.[0] ?? 'infantry';
      const guarded = troopKinds.find(kind => troopCount(tile!,kind));
      const match = guarded ? Number(troopAdvantage(attacker,guarded)) - Number(troopAdvantage(guarded,attacker)) : 0;
      return 22 + priority(tile!) + expansion + (mantids ? 14 : 0) + (strategy === 'aggressive' ? 6 : 0) + match * 7;
    }
    case 'land': {
      if (tile!.feature === 'dwarf') return (balance.culture < 5 ? 27 : 13) + interest - projects.length * 3;
      return (tile!.kind === 'ore' && balance.metal < 4 ? 25 :
        tile!.kind === 'habitat' ? 26 :
        tile!.kind === 'gas' && balance.energy < 5 ? 19 : 14) + interest + expansion - projects.length * 3 +
        (race === 'rocks' && tile!.kind === 'ore' ? 7 : 0);
    }
    case 'fly': {
      const unit = findUnit(state, action.unit)!;
      const from = state.tiles[unit.at];
      const destination = tile!;
      const visible = destination.revealed;
      const armada = fleets.filter(ship => ship.at === destination.id).length;
      const incoming = own.filter(other => other.id !== unit.id && other.at === destination.id && other.kind === unit.kind).length;
      if (centerObjective && center && transportCapacity(unit)) {
        if (action.carry || unit.embarked?.length) {
          if (center.id === destination.id) return 49 - armada;
          if (!incoming && distance(from,center) > distance(destination,center)) return 36 - interest;
        } else if (unit.kind === 'ship' && armada && center.id === destination.id) {
          return 44 - armada;
        } else if (!readyTransport && toward(from,destination,recruitmentWorlds) > 0) {
          return 33 - incoming * 5;
        }
      }
      if (action.carry || unit.embarked?.length) {
        const invasionGoals = rivals.filter(field => orbitSafe(field) && (!voidSettler || field.spaceHabitat));
        const assault = invasionGoals.includes(destination);
        const approach = toward(from, destination, invasionGoals);
        const score = (assault ? 32 + priority(destination) : approach > 0 ? 21 : -4) - interest +
          (mantids && approach > 0 ? 8 : 0);
        if (action.carry || assault || approach > 0) {
          return score - (action.carry && readyTransport ? 8 : 0) - incoming * 5;
        }
      }
      if (unit.kind === 'ship') {
        if (ownBlockades.includes(destination)) return 44 + expansion;
        if (duel && armada && (destination.feature === 'nexus' || rivals.includes(destination))) {
          return 31 + priority(destination) - interest;
        }
        if (mantids && rivals.length) {
          const goals = rivals.filter(field => field.owner === crown);
          const targets = goals.length ? goals : rivals;
          if (targets.includes(destination) && (unit.at !== destination.id || armada)) {
            return 29 + priority(destination) - incoming * 4;
          }
          if (!unit.embarked?.length && !readyTransport) {
            if (recruitmentWorlds.includes(destination) && !recruitmentWorlds.includes(from)) return 26 - incoming * 8;
            if (toward(from,destination,recruitmentWorlds) > 0 && !recruitmentWorlds.includes(from)) return 20 - incoming * 8;
          }
          if (toward(from,destination,targets) > 0) return 23 - incoming * 5;
        }
        if (center && centerOwner !== state.current && unit.embarked?.length) {
          if (center.id === destination.id && (centerOwner === undefined || canAttack(state,state.current,centerOwner))) return 30 - armada;
          if (!incoming && distance(from,center) > distance(destination,center)) return 19 - interest;
        }
        const hostileColonies = rivals.filter(field => !own.some(ship => ship.kind === 'ship' && ship.at === field.id));
        const goal = ownBlockades.length ? ownBlockades : hostileColonies;
        const imperialTargets = goal.filter(field => field.owner === crown);
        const approach = toward(from, destination, imperialTargets.length ? imperialTargets : goal);
        if (hostileColonies.includes(destination)) return 23 + priority(destination) - interest - armada;
        return approach > 0 ? (ownBlockades.length ? 34 : imperialTargets.length ? 29 : 18) - incoming * 7 - interest : -6;
      }
      if (destination.kind === 'asteroid' && visible) return balance.metal < 5 ? 26 - incoming * 10 : 10 - incoming * 10;
      if (visible && !destination.visited && destination.feature === 'ruins') return 19 - incoming * 8 + interest;
      if (voidSettler) {
        if (cultureSources.includes(destination)) return (balance.culture < 5 ? 34 : 18) - incoming * 10;
        if (visible && canHarvestFrom(unit) && orbitalHarvestYield(state,destination) &&
            !player.harvested.includes(destination.id)) {
          if (destination.kind === 'ore' && balance.metal < 4) return 27 - incoming * 12;
          if (destination.kind === 'habitat' && balance.culture < 4) return 25 - incoming * 12;
        }
        if (visible && canFoundHabitat(destination)) {
          return 23 - incoming * 8 - projects.length * 4 +
            toward(from,destination,cultureSources) * (balance.culture < 4 ? 7 : 0);
        }
      }
      if (!visible || !destination.visited) {
        const expansion = toward(from, destination, balance.metal < 3 ? freeOre : freeHabitat) * 2;
        return 10 + expansion + (crown === state.current ? 5 : 0) +
          (visible && destination.kind === 'gas' && balance.energy < 5 ? 7 : 0) -
          (incoming ? 8 : 0) + interest;
      }
      if (destination.kind === 'gas' && orbitalHarvestYield(state,destination) && balance.energy < 6 && !player.harvested.includes(destination.id)) {
        return 25 - incoming * 8;
      }
      if (!voidSettler && visible && destination.feature === 'dwarf' && destination.owner === null && balance.culture < 5) {
        return 22 - incoming * 8;
      }
      if (!voidSettler && destination.owner === null && destination.kind !== 'void') {
        return (destination.kind === 'ore' && balance.metal < 4 ? 20 :
          destination.kind === 'habitat' ? 21 : destination.kind === 'ore' ? 14 : 8) - incoming * 21 + interest + expansion;
      }
      const resourceGoal = (balance.energy < 5 ? targets(state,'gas').filter(field => orbitalHarvestYield(state,field))
        : [...freeHabitat, ...freeOre])
        .filter(field => orbitSafe(field) && !own.some(rocket => rocket.at === field.id));
      const frontier = state.tiles.filter(field => !field.visited);
      const embark = territory.filter(field => troopCount(field) > 0);
      return toward(from, destination, resourceGoal.length ? resourceGoal : frontier) * 9 +
        (destination.owner === state.current && troopCount(destination) > 0 && !readyTransport && rivals.length ? 10 : 0) +
        (own.length > 2 && !readyTransport ? toward(from, destination, embark) * 6 : 0) - incoming * 6;
    }
  }
}

const cardValues: Record<Card, number> = {
  reserve:12,pact:10,evacuate:6,refinery:0,yard:9,bastion:8,probe:7,repair:7,jammer:8,industry:9,
  shield:8,depot:9,observatory:9,salvage:6,retreat:5,hospital:8,pioneers:11,tradeRoute:8,stationModule:8,veterans:7,convoy:7
};

type DeferCombat = (setup: BattleSetup, plan: BattlePlan, execute: (state: CampaignState, plan: BattlePlan) => boolean) => boolean;

export function botTurn(state: CampaignState, strategy: Strategy, deferCombat?: DeferCombat) {
  if (state.winner !== null) return;
  if (state.portalTransit) {
    const exits = portalExits(state).filter(exit => !exit.blocked);
    const exit = exits.find(option => !option.hostile) ?? exits[0];
    if (exit) {
      const setup = preparePortalBattle(state,exit.tile.id);
      const plan = setup && battleForecast(state,setup).plan;
      if (setup && plan && deferCombat?.(setup,plan,(draft,orders) => choosePortalExit(draft,exit.tile.id,orders))) return;
      choosePortalExit(state,exit.tile.id,plan);
    }
    return;
  }
  if (state.discarding) {
    const hand = state.players[state.current].hand;
    const worst = hand.reduce((index,card,i) => cardValues[card] < cardValues[hand[index]] ? i : index,0);
    exchangeCard(state,worst);
    return;
  }
  if (!state.offer) {
    const player = state.players[state.current];
    if (player.hand.length && (!fleetMovement(state,state.current).free || player.balance.energy < 2 || player.balance.money < 3)) {
      const cheapest = player.hand.reduce((index,card,i) => cardValues[card] < cardValues[player.hand[index]] ? i : index,0);
      if (player.hand.length >= 5 || cardValues[player.hand[cheapest]] <= 6) exchangeCard(state,cheapest);
    }
    const troops = state.units.filter(unit => unit.owner === state.current);
    const fighters = troops.filter(unit => unit.kind === 'ship');
    let triedFleetMove = false;
    for (;;) {
      const choices = available(state).map(action => {
        const setup = prepareBattle(state,action);
        const forecast = setup && battleForecast(state,setup);
        const orderCost = action.kind === 'invade' && action.order ? 2 : 0;
        return {action,setup,plan:forecast?.plan,score:botScore(state,action,strategy,troops,fighters) + random(state) * 3 +
          (forecast?.value ?? 0) - orderCost};
      }).sort((a,b) => b.score - a.score);
      const choice = choices[0];
      if (!choice || choice.score < 6) {
        if (!triedFleetMove && player.balance.culture >= fleetMoveCulture + 2 && player.balance.energy > 0) {
          triedFleetMove = true;
          if (!fleetMovement(state,state.current).free && buyFleetMove(state)) continue;
        }
        finishPlayerRound(state);
        return;
      }
      const action = choice.action;
      if (choice.setup && choice.plan && deferCombat?.(choice.setup,choice.plan,
        (draft,orders) => beginAction(draft,action,undefined,undefined,orders))) return;
      beginAction(state,action,undefined,undefined,choice.plan);
      if (action.kind !== 'buy' && action.kind !== 'sell' && action.kind !== 'biosphere') break;
    }
  }
  if (state.offer) {
    const hand = state.players[state.current].hand;
    const value = (card: Card, index?: number) => cardValues[card] -
      hand.filter((held, position) => held === card && position !== index).length * 3;
    const best = state.offer.cards.map((card, index) => ({ index, score: value(card) }))
      .sort((a,b) => b.score - a.score)[0];
    const lowest = hand.map((card, index) => ({ index, score: value(card, index) }))
      .sort((a,b) => a.score - b.score)[0];
    if (hand.length < handLimit) chooseCard(state, best.index);
    else if (best.score > lowest.score) chooseCard(state, best.index, lowest.index);
    else chooseCard(state, null);
  }
}

export type Statistic = { games: number; wins: number };
type RacePair = readonly [Race,Race];
export const racePairings = raceIds.flatMap((first,index) =>
  raceIds.slice(index + 1).map(second => [first,second] as const));
export const roundRobinGames = 2 * racePairings.length;
export const battleTarget = 10;

export type Simulation = {
  finished: number; draws: number; totalRounds: number; captures: number; colonyCaptures: number; terraformStages: number;
  coronations: number; crownedGames: number; dethronements: number; reignTimeouts: number; blockedVictoryGames: number;
  seats: Statistic[]; strategies: Record<Strategy, Statistic>; races: Partial<Record<Race, Statistic>>;
  pairings: { games: number; firstWins: number; secondWins: number }[];
  battles: ReturnType<typeof battleTallies>;
  totalBattles: number; battleTargetGames: number; peacefulGames: number;
  finalResources: Balance;
};

export function simulationStats(playerCount: PlayerCount = 2): Simulation {
  return { finished: 0, draws: 0, totalRounds: 0, captures: 0, colonyCaptures: 0, terraformStages: 0,
    coronations: 0, crownedGames: 0, dethronements: 0, reignTimeouts: 0, blockedVictoryGames: 0,
    battles: battleTallies(),
    totalBattles: 0, battleTargetGames: 0, peacefulGames: 0,
    finalResources: {energy:0,metal:0,culture:0,money:0},
    seats: Array.from({length:playerCount}, () => ({ games:0,wins:0 })),
    strategies: { balanced: {games:0,wins:0}, industry: {games:0,wins:0}, aggressive: {games:0,wins:0} },
    races: {},
    pairings: racePairings.map(() => ({games:0,firstWins:0,secondWins:0})) };
}

export function simulateRoundRobinGame(stats: Simulation, seed: number, maxRounds: number, mixed: boolean) {
  if (stats.seats.length !== 2) throw new Error('Das Völkerturnier besteht aus Duellen.');
  const seriesPair = Math.floor(stats.finished / 2);
  const index = seriesPair % racePairings.length;
  const [first,second] = racePairings[index];
  const swapped = stats.finished % 2 === 1;
  const lineup: RacePair = swapped ? [second,first] : [first,second];
  const state = simulateOne(stats,(seed + Math.imul(seriesPair,19703)) >>> 0,maxRounds,mixed,lineup);
  const tally = stats.pairings[index];
  tally.games++;
  if (state.winner !== null) {
    if (state.players[state.winner].race === first) tally.firstWins++;
    else tally.secondWins++;
  }
  return state;
}

export function simulateOne(stats: Simulation, seed: number, maxRounds: number, mixed = true, matchup?: RacePair) {
  const policies: Strategy[] = ['balanced','industry','aggressive'];
  // Rotate bot strategies across starting positions.
  const shift = stats.finished % policies.length;
  const direction = Math.floor(stats.finished / policies.length) % 2 === 0 ? 1 : 2;
  const seats: Seat[] = stats.seats.map((_,i) => ({
    name: 'Bot ' + (i + 1),
    pilot: mixed ? policies[matchup ? Math.floor(stats.finished / 2) % policies.length : (i * direction + shift) % policies.length] : 'balanced',
    race: matchup?.[i] ?? raceIds[(stats.finished + i * (1 + Math.floor(stats.finished / raceIds.length) % (raceIds.length - 1))) % raceIds.length]
  }));
  const state = playBotMatch(seats,seed,maxRounds);
  tallyMatch(stats,state,maxRounds);
  return state;
}

export function playBotMatch(seats: Seat[], seed: number, maxRounds: number, rules?: StartRules, trial?: CampaignState['abilityTrial']) {
  const state = newCampaign(seats,seed,rules);
  state.abilityTrial = trial;
  while (state.round <= maxRounds && state.winner === null) {
    botTurn(state, state.players[state.current].pilot as Strategy);
  }
  return state;
}

export function tallyMatch(stats: Simulation, state: CampaignState, maxRounds: number) {
  for (const [index, player] of state.players.entries()) {
    const win = Number(state.winner === index);
    const entries = [
      stats.seats[index],
      stats.strategies[player.pilot as Strategy],
      stats.races[player.race!] ??= { games: 0, wins: 0 }
    ];
    for (const entry of entries) { entry.games++; entry.wins += win; }
    for (const resource of resources) stats.finalResources[resource] += player.balance[resource];
  }
  stats.finished++;
  stats.totalRounds += Math.min(state.round,maxRounds);
  stats.captures += state.captures;
  stats.colonyCaptures += state.colonyCaptures;
  stats.terraformStages += state.terraformStages;
  stats.crownedGames += Number(state.coronations > 0);
  stats.coronations += state.coronations;
  stats.dethronements += state.dethronements;
  stats.reignTimeouts += state.reignTimeouts;
  stats.blockedVictoryGames += Number(state.blockedVictory);
  let battles = 0;
  if (state.battles) {
    for (const kind of battleKinds) {
      const {attacker,defender,draw} = state.battles[kind];
      stats.battles[kind].attacker += attacker;
      stats.battles[kind].defender += defender;
      stats.battles[kind].draw += draw;
      battles += attacker + defender + draw;
    }
  }
  stats.totalBattles += battles;
  stats.battleTargetGames += Number(battles >= battleTarget);
  stats.peacefulGames += Number(battles === 0);
  if (state.winner === null) stats.draws++;
}
