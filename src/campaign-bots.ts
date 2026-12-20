import { cards } from './campaign-data.ts';
import type { Face, StartCard } from './campaign-data.ts';
import {
  acceptDice, actionTile, available, beginAction, canCopy, chooseCard, distance, findUnit,
  newCampaign, random, reroll, useReserve, usefulFaces, warAllowed
} from './campaign.ts';
import type { Action, CampaignState, Seat, Strategy, Tile, Unit } from './campaign.ts';

export const strategyNames: Record<Strategy, string> = {
  balanced: 'Ausgewogen', industry: 'Industrie', aggressive: 'Expansion'
};

function targets(state: CampaignState, kind: 'home' | 'ore' | 'habitat' | 'gas') {
  return state.tiles.filter(tile => tile.kind === kind && (kind === 'home'
    ? tile.owner !== null && warAllowed(state,state.current,tile.owner)
    : tile.revealed));
}

function toward(from: Tile, to: Tile, fields: Tile[]) {
  if (!fields.length) return 0;
  const nearest = (tile: Tile) => Math.min(...fields.map(field => distance(field, tile)));
  return nearest(from) - nearest(to);
}

function botScore(state: CampaignState, action: Action, strategy: Strategy, own: Unit[], homes: Tile[], fighters: Unit[]) {
  const player = state.players[state.current];
  const balance = player.balance;
  const id = actionTile(state, action);
  const tile = id === undefined ? undefined : state.tiles[id];
  const interest = strategy === 'industry' ? 3 : strategy === 'aggressive' ? -2 : 0;
  const fleets = state.units.filter(unit => unit.kind === 'ship' && warAllowed(state,state.current,unit.owner));
  const territory = state.tiles.filter(field => field.owner === state.current);
  const ownedHomes = territory.filter(field => field.kind === 'home');
  const orbitSafe = (field: Tile) => !fleets.some(unit => unit.at === field.id);
  const freeOre = targets(state,'ore').filter(field => field.owner === null);
  const freeHabitat = targets(state,'habitat').filter(field => field.owner === null);
  const readyTransport = own.some(unit => unit.cargo);
  const crown = state.imperator?.player;
  const expansion = crown === state.current ? 10 : 0;
  switch (action.kind) {
    case 'fuel': return balance.energy < 2 ? 19 : balance.energy < 4 ? 6 : -8;
    case 'buy': {
      if (action.resource === 'energy') return balance.energy < 2 && balance.money > 6 ? 21 : -3;
      if (action.resource === 'metal') return balance.metal < 3 && balance.money >= 3 + action.quantity * 2 ? 15 + action.quantity : -5;
      return -12;
    }
    case 'sell': {
      if (action.resource === 'energy' && balance.energy - action.quantity < 3) return -9;
      if (action.resource === 'metal' && balance.metal - action.quantity < 3) return -8;
      if (action.resource === 'culture' && balance.culture - action.quantity < 2) return -8;
      return (balance.money < 3 ? 15 : balance.money < 7 ? 8 : 0) + action.quantity;
    }
    case 'troop': {
      const waiting = own.some(unit => unit.kind === 'rocket' && !unit.cargo && unit.at === tile!.id);
      const defenders = tile!.troops;
      const exposed = state.units.some(unit => warAllowed(state,state.current,unit.owner) && unit.kind === 'rocket' &&
        unit.cargo && distance(state.tiles[unit.at],tile!) <= 2);
      return (exposed && defenders < 2 ? 22 : 0) + (waiting && !defenders ? 17 : 1) - defenders * 5;
    }
    case 'ship': return (fighters.length ? 6 : 20) - interest + (homes.length && readyTransport ? 4 : 0);
    case 'rocket': return own.filter(unit => unit.kind === 'rocket').length < 2 ? 24 :
      territory.length > 3 && !readyTransport && ownedHomes.length > 0 ? 8 : 1;
    case 'outpost': return territory.filter(field => field.outpost).length < 2 ? 13 + interest : 0;
    case 'tech': return (action.card === 'yard' ? 10 : 9) + interest;
    case 'harvest':
      if (tile!.kind === 'gas') return balance.energy < 4 ? 21 : balance.energy < 7 ? 14 : 4;
      if (tile!.kind === 'ore') return balance.metal < 3 ? 19 + interest : 5;
      return balance.culture < 4 ? 17 : 6;
    case 'unload': {
      const threatened = fleets.some(unit => distance(state.tiles[unit.at], tile!) === 1);
      return threatened && tile!.kind === 'home' && tile!.troops < 2 ? 13 : -4;
    }
    case 'invade': return tile!.kind === 'home' ? 43 : (tile!.kind === 'ore' && balance.metal < 3 ? 24 : 17) + expansion;
    case 'land': {
      if (own.some(unit => unit.id === action.unit && unit.cargo) &&
          homes.some(home => distance(home,tile!) <= 1)) return 8;
      return (tile!.kind === 'ore' && balance.metal < 4 ? 25 :
        tile!.kind === 'habitat' && player.exploredCulture < 8 ? 23 :
        tile!.kind === 'gas' && balance.energy < 5 ? 19 : 14) + interest + expansion - Math.min(territory.length,5);
    }
    case 'fly': {
      const unit = findUnit(state, action.unit)!;
      const from = state.tiles[unit.at];
      const destination = tile!;
      const visible = destination.revealed;
      const armada = fleets.filter(ship => ship.at === destination.id).length;
      const rocketGoals = homes.filter(orbitSafe);
      const incoming = own.filter(other => other.id !== unit.id && other.at === destination.id && other.kind === unit.kind).length;
      if (unit.kind === 'ship') {
        const protectedHomes = homes.filter(field => !orbitSafe(field));
        const threatenedHomes = ownedHomes.filter(field => state.units.some(other => other.cargo &&
          warAllowed(state,state.current,other.owner) && distance(state.tiles[other.at], field) <= 1));
        const goal = [...protectedHomes, ...threatenedHomes];
        if (!goal.length && readyTransport) {
          const loaded = own.find(rocket => rocket.cargo)!;
          const forward = homes.filter(field => distance(field, state.tiles[loaded.at]) <= 3);
          goal.push(...forward);
        }
        if (!goal.length) goal.push(...homes);
        const strength = toward(from, destination, goal);
        const ward = threatenedHomes.some(field => field.id === destination.id) && !incoming;
        const priority = armada && protectedHomes.some(field => field.id === destination.id) ? 16 : 0;
        return 2 + strength * 8 + priority + (ward ? 17 : 0) - incoming * 7 - interest;
      }
      if (action.carry || unit.cargo) {
        const assault = rocketGoals.includes(destination);
        const vulnerableColony = typeof destination.owner === 'number' && warAllowed(state,state.current,destination.owner) &&
          destination.kind !== 'home' && distance(destination,from) === 1;
        const approach = toward(from, destination, rocketGoals.length ? rocketGoals : homes);
        return (assault ? 38 : vulnerableColony ? 20 : 6) + approach * 11 +
          (action.carry && (readyTransport || (territory.length < 2 && state.round < 4)) ? -12 : 0) -
          (incoming ? 5 : 0) - interest;
      }
      if (!visible || !destination.visited) {
        const expansion = toward(from, destination, balance.metal < 3 ? freeOre : freeHabitat) * 2;
        return 10 + expansion + (crown === state.current ? 5 : 0) +
          (visible && destination.kind === 'gas' && balance.energy < 5 ? 7 : 0) -
          (incoming ? 8 : 0) + interest;
      }
      if (destination.kind === 'gas' && balance.energy < 6 && !player.harvested.includes(destination.id)) {
        return 25 - incoming * 8;
      }
      if (destination.owner === null && destination.kind !== 'void') {
        return (destination.kind === 'ore' && balance.metal < 4 ? 20 :
          destination.kind === 'habitat' && player.exploredCulture < 8 ? 17 : 8) - incoming * 21 + interest + expansion;
      }
      const resourceGoal = (balance.energy < 5 ? targets(state,'gas') : balance.metal < 3 ? freeOre : freeHabitat)
        .filter(field => !own.some(rocket => rocket.at === field.id));
      const frontier = state.tiles.filter(field => !field.visited);
      const embark = territory.filter(field => field.troops > 0);
      return toward(from, destination, resourceGoal.length ? resourceGoal : frontier) * 9 +
        (destination.owner === state.current && destination.troops > 0 && !readyTransport ? 10 : 0) +
        (own.length > 2 && !readyTransport ? toward(from, destination, embark) * 6 : 0) - incoming * 6;
    }
  }
}

function dieValue(state: CampaignState, action: Action, die: Face) {
  if (!usefulFaces(state,action).includes(die)) return 0;
  if (die === 'aim') return 9;
  if (die === 'thrust') return 5;
  if (die === 'yield') return 6;
  if (die === 'shield') return 3;
  if (die === 'scan') return 2;
  return 1;
}

function completeRoll(state: CampaignState) {
  const pending = state.pending!;
  for (let roll = pending.rolls; roll < 3; roll++) {
    const dice = pending.dice;
    const desirables = dice.map((die, index) => ({ index, score: dieValue(state,pending.action,die) }))
      .sort((a,b) => b.score - a.score);
    const keep = desirables.slice(0,2).filter(die => die.score > 3);
    const better = usefulFaces(state,pending.action).some(face => dieValue(state,pending.action,face) > (keep[1]?.score ?? 0));
    if (!better) break;
    const selected = dice.map((_, index) => index).filter(index => !keep.some(die => die.index === index));
    if (selected.length) reroll(state, selected);
  }
  if (pending.dice.every(face => face !== 'thrust') && usefulFaces(state,pending.action).includes('thrust')) {
    const replace = pending.dice.findIndex(face => dieValue(state,pending.action,face) < 3);
    if (replace >= 0) useReserve(state,replace);
  }
  const picked = pending.dice.map((die,index) => ({die,index,score:dieValue(state,pending.action,die)}))
    .sort((a,b) => b.score - a.score);
  const chosen: number[] = [];
  for (const candidate of picked) {
    if (candidate.score <= 0 || chosen.length >= 2) break;
    if (['thrust','radio','shield'].includes(candidate.die) && chosen.some(i => pending.dice[i] === candidate.die)) continue;
    chosen.push(candidate.index);
  }
  acceptDice(state,chosen,true);
}

export function botTurn(state: CampaignState, strategy: Strategy) {
  if (state.winner !== null) return;
  if (!state.pending && !state.offer) {
    const player = state.players[state.current];
    const troops = state.units.filter(unit => unit.owner === state.current);
    const homes = targets(state,'home');
    const fighters = troops.filter(unit => unit.kind === 'ship');
    const choices = available(state).map(action => ({
      action, score: botScore(state,action,strategy,troops,homes,fighters) + random(state) * 3
    })).sort((a,b) => b.score - a.score);
    const copy = player.balance.culture >= 3 && !player.copied &&
      choices.find(choice => choice.score >= 19 && canCopy(state,choice.action));
    const action = copy ? copy.action : choices[0].action;
    const pact = state.players.findIndex((other, index) => index !== state.current && other.balance.money <= player.balance.money);
    beginAction(state,action,!!copy,pact >= 0 ? pact : undefined);
  }
  if (state.pending) completeRoll(state);
  if (state.offer) {
    const hand = state.players[state.current].hand;
    const scores = { reserve: 6, pact: 8, evacuate: 5, refinery: 4, yard: 7, bastion: 4 };
    const best = state.offer.cards.map((card,index) => ({ card,index,score:scores[card] - hand.filter(c => c === card).length * 3 }))
      .sort((a,b) => b.score - a.score)[0];
    chooseCard(state, hand.length >= 3 ? null : best.index);
  }
}

export type Statistic = { games: number; wins: number };
export type Simulation = {
  finished: number; draws: number; totalRounds: number; homeCaptures: number;
  coronations: number; dethronements: number; survivedReignGames: number; quotaGames: number;
  seats: Statistic[]; strategies: Record<Strategy, Statistic>; cards: Partial<Record<StartCard, Statistic>>;
};

export function simulationStats(players: number): Simulation {
  return { finished: 0, draws: 0, totalRounds: 0, homeCaptures: 0, coronations: 0, dethronements: 0,
    survivedReignGames: 0, quotaGames: 0,
    seats: Array.from({length:players}, () => ({ games:0,wins:0 })),
    strategies: { balanced: {games:0,wins:0}, industry: {games:0,wins:0}, aggressive: {games:0,wins:0} },
    cards: {} };
}

export function simulateOne(stats: Simulation, seed: number, maxRounds: number, mixed = true) {
  const policies: Strategy[] = ['balanced','industry','aggressive'];
  // Rotate through all assignments for two seats as well as games with more seats.
  const shift = stats.finished % policies.length;
  const direction = Math.floor(stats.finished / policies.length) % 2 === 0 ? 1 : 2;
  const seats: Seat[] = stats.seats.map((_,i) => ({
    name: 'Bot ' + (i + 1), pilot: mixed ? policies[(i * direction + shift) % 3] : 'balanced'
  }));
  const state = newCampaign(seats,seed);
  while (state.round <= maxRounds && state.winner === null) {
    botTurn(state, state.players[state.current].pilot as Strategy);
  }
  for (const [index, player] of state.players.entries()) {
    const win = Number(state.winner === index);
    const entries = [
      stats.seats[index],
      stats.strategies[player.pilot as Strategy],
      ...player.startCards.map(card => stats.cards[card] ??= { games: 0, wins: 0 })
    ];
    for (const entry of entries) { entry.games++; entry.wins += win; }
  }
  stats.finished++;
  stats.totalRounds += Math.min(state.round,maxRounds);
  stats.homeCaptures += state.homeCaptures;
  stats.coronations += state.coronations;
  stats.dethronements += state.dethronements;
  stats.survivedReignGames += Number(state.reignSurvived);
  stats.quotaGames += Number(state.quotaReached);
  if (state.winner === null) stats.draws++;
  return state;
}
