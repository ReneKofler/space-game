import { cards, faces, starts, planetKinds, resourceNames } from './campaign-data.ts';
import type { Balance, Card, Face, PlanetKind, Resource, StartCard } from './campaign-data.ts';

export const strategies = ['balanced', 'industry', 'aggressive'] as const;
export type Strategy = typeof strategies[number];
export type Pilot = 'human' | Strategy;
export type Seat = { name: string; pilot: Pilot };
export type Unit = { id: number; owner: number; at: number; kind: 'rocket' | 'ship'; used: boolean; cargo: boolean };
export type Tile = {
  id: number; q: number; r: number; kind: PlanetKind; name: string; art: number;
  revealed: boolean; visited: boolean; owner: number | null; home: number | null;
  troops: number; outpost: boolean; tech: Card[];
};
export type Player = Seat & {
  home: number; balance: Balance; exploredCulture: number;
  startCards: StartCard[]; engineerUsed: boolean; hand: Card[]; techCount: number;
  harvested: number[]; copied: boolean;
};

export type Action =
  | { kind: 'fly'; unit: number; to: number; carry: boolean }
  | { kind: 'land' | 'invade' | 'unload'; unit: number }
  | { kind: 'fuel' }
  | { kind: 'harvest' | 'outpost' | 'rocket' | 'ship' | 'troop'; tile: number }
  | { kind: 'sell' | 'buy'; resource: Exclude<Resource, 'money'>; quantity: number }
  | { kind: 'tech'; tile: number; card: Card };

type Pending = { action: Action; bonus: boolean; dice: Face[]; rolls: number; orderPlayed: boolean };
type Offer = { cards: Card[]; action: Action; bonus: boolean };
export const reignRounds = 3;
export type CampaignState = {
  players: Player[]; tiles: Tile[]; units: Unit[]; deck: Card[]; discard: Card[];
  radius: number; round: number; turn: number; current: number; winner: number | null;
  imperator: { player: number; since: number } | null;
  rng: number; seed: number; nextId: number; pending?: Pending; offer?: Offer;
  lastCopy?: { kind: 'fly' | 'sell' | 'buy'; actor: number };
  log: string[]; turnsPlayed: number; captures: number; homeCaptures: number;
  coronations: number; dethronements: number;
  reignSurvived: boolean; quotaReached: boolean;
};

const directions = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
const catalog: Record<string, [string, number][]> = {
  gas: [['Aurelia', 2], ['Solara', 4], ['Ilios', 2], ['Nimbus', 4]],
  ore: [['Pyros', 0], ['Vulkan', 5], ['Kharon', 0], ['Ferrum', 5]],
  habitat: [['Verdia', 1], ['Nivora', 3], ['Thalassa', 6], ['Elysia', 1]]
};
const prices = {
  outpost: { metal: 1, money: 1 }, rocket: { metal: 2, money: 3 },
  ship: { metal: 3, money: 3 }, troop: { metal: 1, money: 1 }
};
const copyKinds = ['fly', 'sell', 'buy'] as const;

export function random(state: CampaignState): number {
  state.rng = (Math.imul(state.rng, 1664525) + 1013904223) >>> 0;
  return state.rng / 4294967296;
}

function shuffled<T>(state: CampaignState, values: readonly T[]): T[] {
  const result = Array.from(values);
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random(state) * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function distance(a: Pick<Tile,'q'|'r'>, b: Pick<Tile,'q'|'r'>): number {
  const q = a.q - b.q, r = a.r - b.r;
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
}

export function neighbors(state: CampaignState, tile: Tile): Tile[] {
  return state.tiles.filter(other => distance(tile, other) === 1);
}

function addUnit(state: CampaignState, owner: number, at: number, kind: Unit['kind'], used = false) {
  state.units.push({ id: state.nextId++, owner, at, kind, used, cargo: false });
}

export function newCampaign(seats: Seat[], seed: number): CampaignState {
  if (seats.length < 2 || seats.length > 6) throw new Error('Zwei bis sechs Spieler nötig.');
  const radius = seats.length < 5 ? 3 : 4;
  const state: CampaignState = {
    players: [], tiles: [], units: [], deck: [], discard: [], radius,
    round: 1, turn: 0, current: 0, winner: null, imperator: null, rng: seed >>> 0, seed: seed >>> 0,
    nextId: 1, log: ['Die Expedition beginnt.'], turnsPlayed: 0, captures: 0, homeCaptures: 0,
    coronations: 0, dethronements: 0, reignSurvived: false, quotaReached: false
  };
  state.deck = shuffled(state, (Object.keys(cards) as Card[]).flatMap(card => [card, card]));
  for (let r = -radius; r <= radius; r++) {
    for (let q = -radius; q <= radius; q++) {
      if (Math.abs(q + r) > radius) continue;
      const number = state.tiles.length;
      const kind = (['gas','ore','habitat','gas','ore','habitat','void'] as const)[Math.floor(random(state) * 7)];
      const entry = catalog[kind]?.[Math.floor(random(state) * 4)];
      state.tiles.push({
        id: number, q, r, kind, name: entry?.[0] ?? 'Leerer Sektor', art: entry?.[1] ?? -1,
        revealed: false, visited: false, owner: null, home: null, troops: 0, outpost: false, tech: []
      });
    }
  }
  const startingCards = Object.keys(starts) as StartCard[];
  const pairs = shuffled(state,startingCards.flatMap((first,index) =>
    startingCards.slice(index + 1).map(second => [first,second])));
  for (const [index, seat] of seats.entries()) {
    const [q,r] = directions[(Math.floor(index * 6 / seats.length) + 4) % 6];
    const tile = state.tiles.find(t => t.q === q * radius && t.r === r * radius)!;
    Object.assign(tile, { kind: 'home', name: seat.name, art: 1, revealed: true, visited: true, owner: index, home: index, troops: 1 });
    const adjacent = neighbors(state, tile).sort((a,b) => distance(a,{q:0,r:0}) - distance(b,{q:0,r:0}));
    // Every home has a nearby source of each of the three planetary resources.
    (['gas','ore','habitat'] as const).forEach((kind, i) => {
      const field = adjacent[i];
      [field.name, field.art] = catalog[kind][(index + i) % 4];
      field.kind = kind;
      field.revealed = i === 0;
    });
    const startCards = pairs[index];
    const player: Player = {
      ...seat, home: tile.id, balance: { energy: 2, culture: 1, metal: 0, money: 0 },
      exploredCulture: 0, startCards, engineerUsed: false, hand: [], techCount: 0, harvested: [], copied: false
    };
    for (const card of startCards) {
      const effect = starts[card];
      if ('resource' in effect) player.balance[effect.resource] += effect.value;
      if ('card' in effect) player.hand.push(effect.card);
      if (card === 'security') tile.troops++;
    }
    state.players.push(player);
    addUnit(state, index, tile.id, 'rocket');
    addUnit(state, index, tile.id, 'rocket');
  }
  return state;
}

export function diceCount(player: Player) {
  return 3 + Number(player.exploredCulture >= 4) + Number(player.exploredCulture >= 8);
}

export function warAllowed(state: CampaignState, first: number, second: number): boolean {
  const imperator = state.imperator;
  return first !== second && (!imperator || first === imperator.player || second === imperator.player);
}

export function imperialControl(state: CampaignState, player: number) {
  const planets = state.tiles.filter(tile => tile.kind !== 'void');
  return {
    held: planets.filter(tile => tile.owner === player).length,
    foreignHomes: planets.filter(tile => tile.owner === player && tile.home !== null && tile.home !== player).length,
    ownsHome: state.tiles[state.players[player].home].owner === player,
    total: planets.length,
    election: Math.ceil(planets.length / 3),
    victory: Math.ceil(planets.length * 2 / 3)
  };
}

function attackPower(state: CampaignState) {
  return state.imperator?.player === state.current ? 3 : 2;
}

function active(state: CampaignState) { return state.players[state.current]; }
export function findUnit(state: CampaignState, id: number) { return state.units.find(unit => unit.id === id); }
export function actionTile(state: CampaignState, action: Action): number | undefined {
  if (action.kind === 'fly') return action.to;
  if ('tile' in action) return action.tile;
  if ('unit' in action) return findUnit(state, action.unit)?.at;
  return undefined;
}

function hasHostileShips(state: CampaignState, tile: number) {
  return state.units.some(unit => unit.at === tile && unit.kind === 'ship' &&
    warAllowed(state, state.current, unit.owner));
}
function controlled(state: CampaignState, tile: Tile) { return tile.owner === state.current; }
function growLog(state: CampaignState, message: string) {
  state.log.unshift(message);
  if (state.log.length > 25) state.log.length = 25;
}
function income(kind: PlanetKind): Exclude<Resource,'money'> | undefined {
  const details = planetKinds[kind];
  return 'resource' in details ? details.resource : undefined;
}

export function price(state: CampaignState, action: Action): { metal: number; money: number } | undefined {
  if (action.kind === 'tech') {
    const card = cards[action.card];
    return card.kind === 'tech' ? { metal: card.metal, money: card.money } : undefined;
  }
  if (action.kind === 'outpost' && active(state).startCards.includes('engineers') && !active(state).engineerUsed) {
    return { ...prices.outpost, metal: 0 };
  }
  switch (action.kind) {
    case 'outpost': case 'rocket': case 'ship': case 'troop': return prices[action.kind];
    default: return undefined;
  }
}

function affordable(player: Player, cost: { metal: number; money: number }) {
  return player.balance.metal >= cost.metal && player.balance.money >= cost.money;
}

export function available(state: CampaignState): Action[] {
  if (state.winner !== null || state.pending || state.offer) return [];
  const player = active(state);
  const ownUnits = state.units.filter(unit => unit.owner === state.current);
  const actions: Action[] = [{ kind: 'fuel' }];
  for (const resource of ['energy','metal','culture'] as const) {
    for (const quantity of [1,2]) {
      if (player.balance[resource] >= quantity) actions.push({ kind: 'sell', resource, quantity });
      if (player.balance.money >= 2 * quantity) actions.push({ kind: 'buy', resource, quantity });
    }
  }
  for (const unit of ownUnits) {
    const tile = state.tiles[unit.at];
    if (!unit.used && player.balance.energy >= 2) {
      if (unit.kind === 'ship' && hasHostileShips(state, tile.id)) {
        actions.push({ kind: 'fly', unit: unit.id, to: tile.id, carry: false });
      }
      for (const to of neighbors(state, tile)) {
        if (unit.kind === 'rocket' && hasHostileShips(state, to.id)) continue;
        actions.push({ kind: 'fly', unit: unit.id, to: to.id, carry: false });
        if (unit.kind === 'rocket' && !unit.cargo && controlled(state, tile) && tile.troops) {
          actions.push({ kind: 'fly', unit: unit.id, to: to.id, carry: true });
        }
      }
    }
    if (unit.kind !== 'rocket' || hasHostileShips(state, tile.id)) continue;
    if (unit.cargo && controlled(state, tile)) actions.push({ kind: 'unload', unit: unit.id });
    if (player.balance.energy < 2 || tile.kind === 'void') continue;
    if (tile.owner === null) actions.push({ kind: 'land', unit: unit.id });
    if (tile.owner !== null && unit.cargo && warAllowed(state, state.current, tile.owner)) {
      actions.push({ kind: 'invade', unit: unit.id });
    }
  }
  for (const tile of state.tiles) {
    const own = controlled(state, tile);
    const inOrbit = ownUnits.some(unit => unit.at === tile.id && unit.kind === 'rocket');
    const blocked = hasHostileShips(state, tile.id);
    if (!blocked && !player.harvested.includes(tile.id) && income(tile.kind) &&
        ((own && (tile.outpost || inOrbit)) || (tile.kind === 'gas' && inOrbit))) {
      actions.push({ kind: 'harvest', tile: tile.id });
    }
    if (!own || blocked) continue;
    if (tile.kind !== 'home' && !tile.outpost) actions.push({ kind: 'outpost', tile: tile.id });
    const home = tile.kind === 'home';
    const yard = tile.tech.includes('yard');
    if (home || yard) {
      if (ownUnits.filter(unit => unit.kind === 'rocket').length < 4) actions.push({ kind: 'rocket', tile: tile.id });
      if (tile.troops < 3) actions.push({ kind: 'troop', tile: tile.id });
    }
    if (home && ownUnits.filter(unit => unit.kind === 'ship').length < 3) actions.push({ kind: 'ship', tile: tile.id });
    if (player.techCount >= 2) continue;
    for (const card of new Set(player.hand)) {
      if (cards[card].kind !== 'tech' || tile.tech.includes(card)) continue;
      if (card === 'refinery' && tile.kind !== 'gas') continue;
      if (card === 'yard' && (home || !tile.outpost)) continue;
      actions.push({ kind: 'tech', tile: tile.id, card });
    }
  }
  return actions.filter(action => {
    const cost = price(state, action);
    return !cost || affordable(player, cost);
  });
}

export function canCopy(state: CampaignState, action: Action): boolean {
  const source = state.lastCopy;
  return !!source && !active(state).copied && active(state).balance.culture >= 2 &&
    source.actor !== state.current && action.kind === source.kind;
}

export function rollsFor(action: Action) {
  return ['fly','land','invade','harvest'].includes(action.kind);
}

function roll(state: CampaignState): Face { return faces[Math.floor(random(state) * faces.length)]; }

function sameAction(one: Action, other: Action) {
  return one.kind === other.kind && Object.entries(one).every(([key, value]) => Object.entries(other).some(([k,v]) => k === key && v === value));
}

export function beginAction(state: CampaignState, action: Action, bonus = false, pactWith?: number): boolean {
  if (!available(state).some(option => sameAction(option, action)) || (bonus && !canCopy(state, action))) return false;
  if (bonus) {
    active(state).copied = true;
    active(state).balance.culture -= 2;
  }
  if (rollsFor(action)) {
    const dice = Array.from({ length: diceCount(active(state)) }, () => roll(state));
    state.pending = { action, bonus, dice, rolls: 1, orderPlayed: false };
  } else {
    if ((action.kind === 'buy' || action.kind === 'sell') && pactWith !== undefined) playPact(state, pactWith);
    resolve(state, action, bonus, []);
  }
  return true;
}

export function reroll(state: CampaignState, indices: number[]): boolean {
  const pending = state.pending;
  if (!pending || pending.rolls >= 3 || !indices.length) return false;
  const distinct = new Set(indices);
  if ([...distinct].some(i => !Number.isInteger(i) || i < 0 || i >= pending.dice.length)) return false;
  pending.dice = pending.dice.map((die, i) => distinct.has(i) ? roll(state) : die);
  pending.rolls++;
  return true;
}

function spendCard(state: CampaignState, card: Card) {
  const hand = active(state).hand;
  const index = hand.indexOf(card);
  if (index < 0) return false;
  hand.splice(index, 1);
  state.discard.push(card);
  return true;
}

export function useReserve(state: CampaignState, index: number) {
  const pending = state.pending;
  if (!pending || pending.orderPlayed || !Number.isInteger(index) || !pending.dice[index] || !spendCard(state, 'reserve')) return false;
  pending.dice[index] = 'thrust';
  pending.orderPlayed = true;
  return true;
}

export function usefulFaces(state: CampaignState, action: Action): Face[] {
  switch (action.kind) {
    case 'fly':
      return [
        'thrust','scan','radio', ...((state.tiles[action.to].kind === 'gas') ? ['yield'] as const : []),
        ...(findUnit(state, action.unit)?.kind === 'ship' && hasHostileShips(state, action.to) ? ['aim'] as const : [])
      ];
    case 'land': return ['thrust','scan','yield','radio'];
    case 'invade': return ['thrust','aim','shield','scan','radio'];
    case 'harvest': return ['yield','scan','radio'];
    default: return [];
  }
}

export function acceptDice(state: CampaignState, indices: number[], evacuate = false): boolean {
  const pending = state.pending;
  if (!pending || indices.length > 2 || new Set(indices).size !== indices.length ||
      indices.some(i => !Number.isInteger(i) || !pending.dice[i])) return false;
  const useEvacuation = evacuate && pending.action.kind === 'invade' && !pending.orderPlayed && spendCard(state, 'evacuate');
  delete state.pending;
  resolve(state, pending.action, pending.bonus, indices.map(i => pending.dice[i]), useEvacuation);
  return true;
}

function playPact(state: CampaignState, other: number) {
  if (other === state.current || !state.players[other] || state.pending || state.offer ||
      state.winner !== null || !spendCard(state, 'pact')) return false;
  active(state).balance.money++;
  state.players[other].balance.money++;
  growLog(state, active(state).name + ' schließt einen Pakt mit ' + state.players[other].name + '.');
  return true;
}

function drawOffer(state: CampaignState): Card[] {
  if (state.deck.length < 2 && state.discard.length) {
    state.deck.push(...shuffled(state, state.discard));
    state.discard = [];
  }
  return state.deck.splice(0, 2);
}

export function chooseCard(state: CampaignState, index: number | null) {
  const offer = state.offer;
  if (!offer || (index !== null && (!Number.isInteger(index) || !offer.cards[index] || active(state).hand.length >= 3))) return false;
  if (index !== null) {
    active(state).hand.push(offer.cards[index]);
    growLog(state, active(state).name + ' nimmt „' + cards[offer.cards[index]].name + '“.');
  }
  state.discard.push(...offer.cards.filter((_, i) => i !== index));
  delete state.offer;
  finish(state, offer.action, offer.bonus);
  return true;
}

function harvest(state: CampaignState, tile: Tile, extra: number, base: number) {
  const player = active(state);
  const resource = income(tile.kind);
  if (!resource || player.harvested.includes(tile.id)) return '';
  const count = base + extra + Number(tile.tech.includes('refinery') && tile.owner === state.current);
  player.balance[resource] += count;
  player.harvested.push(tile.id);
  return ' · +' + count + ' ' + resourceNames[resource];
}

function changeOwner(state: CampaignState, tile: Tile) {
  if (tile.owner !== null) {
    state.players[tile.owner].techCount -= tile.tech.length;
    state.discard.push(...tile.tech);
    state.captures++;
    if (tile.home !== null) state.homeCaptures++;
  }
  if (state.imperator && tile.id === state.players[state.imperator.player].home) {
    growLog(state, 'Die Heimat von ' + state.players[state.imperator.player].name + ' fällt. Der Imperator-Titel endet.');
    state.imperator = null;
    state.dethronements++;
  }
  tile.tech = [];
  tile.owner = state.current;
}

function resolve(state: CampaignState, action: Action, bonus: boolean, dice: Face[], evacuate = false) {
  const player = active(state);
  const sum = (face: Face) => dice.filter(die => die === face).length;
  const tileId = actionTile(state, action);
  let tile = tileId === undefined ? undefined : state.tiles[tileId];
  let message = '';
  let offer: Card[] = [];
  if (action.kind === 'fuel') {
    player.balance.energy += 2;
    message = 'tankt auf · +2 Energie';
  } else if (action.kind === 'buy' || action.kind === 'sell') {
    const quantity = action.quantity;
    player.balance[action.resource] += action.kind === 'buy' ? quantity : -quantity;
    player.balance.money += action.kind === 'buy' ? -quantity * 2 : quantity;
    message = (action.kind === 'buy' ? 'kauft ' : 'verkauft ') + quantity + ' ' + resourceNames[action.resource];
  } else if (action.kind === 'fly') {
    const unit = findUnit(state, action.unit)!;
    const origin = state.tiles[unit.at];
    const target = state.tiles[action.to];
    player.balance.energy -= Math.max(1, 2 - sum('thrust'));
    unit.used = true;
    const enemies = state.units.filter(other => other.at === target.id && other.kind === 'ship' &&
      warAllowed(state, state.current, other.owner));
    const defense = Math.min(3, 1 + enemies.length + Number(target.tech.includes('bastion')));
    if (enemies.length && attackPower(state) + sum('aim') <= defense) {
      message = 'scheitert im Orbit bei ' + target.name;
      tile = origin;
    } else {
      for (const enemy of enemies) {
        const retreat = state.tiles.find(field => field.owner === enemy.owner && field.id !== target.id);
        if (retreat) { enemy.at = retreat.id; enemy.used = true; }
        else state.units.splice(state.units.indexOf(enemy), 1);
      }
      if (action.carry) {
        origin.troops--;
        unit.cargo = true;
      }
      unit.at = target.id;
      if (!target.visited) offer = drawOffer(state);
      target.visited = target.revealed = true;
      message = (enemies.length ? 'sichert den Orbit von ' : 'erreicht ') + target.name;
      if (target.kind === 'gas') message += harvest(state, target, sum('yield'), 3);
    }
  } else if (action.kind === 'land' || action.kind === 'invade' || action.kind === 'unload') {
    const unit = findUnit(state, action.unit)!;
    const destination = state.tiles[unit.at];
    if (action.kind === 'unload') {
      unit.cargo = false;
      destination.troops++;
      message = 'verstärkt ' + destination.name;
    } else {
      player.balance.energy -= Math.max(1, 2 - sum('thrust'));
      const defense = Math.min(2, destination.troops) + Number(destination.kind === 'home');
      if (action.kind === 'invade' && attackPower(state) + sum('aim') <= defense) {
        if (!evacuate && !sum('shield')) unit.cargo = false;
        message = 'scheitert bei der Landung auf ' + destination.name;
      } else {
        const hostile = action.kind === 'invade';
        changeOwner(state, destination);
        destination.troops = Number(unit.cargo);
        unit.cargo = false;
        const verb = hostile ? 'erobert ' : destination.kind === 'gas' ? 'errichtet eine Gasstation bei ' : 'besiedelt ';
        message = verb + destination.name;
        message += harvest(state, destination, sum('yield'), 2);
        if (!hostile && destination.kind === 'habitat') player.exploredCulture += 2;
      }
    }
  } else if (action.kind === 'harvest' && tile) {
    message = 'fördert auf ' + tile.name + harvest(state, tile, sum('yield'), tile.kind === 'gas' ? 3 : 2);
  } else if (tile) {
    const cost = price(state, action)!;
    player.balance.metal -= cost.metal;
    player.balance.money -= cost.money;
    if (action.kind === 'outpost') {
      tile.outpost = true;
      player.engineerUsed = true;
      message = 'baut einen Außenposten auf ' + tile.name;
    } else if (action.kind === 'tech') {
      player.hand.splice(player.hand.indexOf(action.card), 1);
      tile.tech.push(action.card);
      player.techCount++;
      message = 'baut „' + cards[action.card].name + '“ auf ' + tile.name;
    } else if (action.kind === 'troop') {
      tile.troops++;
      message = 'stellt eine Bodeneinheit auf ' + tile.name + ' auf';
    } else if (action.kind === 'rocket' || action.kind === 'ship') {
      addUnit(state, state.current, tile.id, action.kind, true);
      message = 'baut ' + (action.kind === 'ship' ? 'ein Kampfschiff' : 'eine Rakete') + ' auf ' + tile.name;
    }
  }
  if (tile) {
    const nearby = neighbors(state, tile);
    nearby.filter(field => !field.revealed).slice(0, sum('scan')).forEach(field => field.revealed = true);
    if (sum('radio') && controlled(state, tile) && !hasHostileShips(state, tile.id)) {
      const relay = state.units.find(unit => unit.owner === state.current && !unit.used &&
        unit.kind === 'rocket' && nearby.some(field => field.id === unit.at));
      if (relay) { relay.at = tile.id; relay.used = true; message += ' · Rakete verlegt'; }
    }
  }
  growLog(state, player.name + ' ' + message + (bonus ? ' (Kopie)' : ''));
  if (offer.length) state.offer = { cards: offer, action, bonus };
  else finish(state, action, bonus);
}

function isPresent(state: CampaignState, index: number) {
  return state.tiles.some(tile => tile.owner === index) || state.units.some(unit => unit.owner === index);
}

function decideEmpire(state: CampaignState) {
  if (state.imperator) {
    const { player, since } = state.imperator;
    const control = imperialControl(state,player);
    const survived = state.round - since >= reignRounds;
    const controlsTerritory = control.held >= control.victory;
    state.reignSurvived ||= survived;
    state.quotaReached ||= controlsTerritory;
    if (survived && controlsTerritory) {
      state.winner = player;
      growLog(state, state.players[player].name + ' gewinnt als Imperator mit ' +
        control.held + ' von ' + control.total + ' Planeten.');
    }
    return;
  }
  // Give the next round's starting player priority if both measures are tied.
  const candidates = state.players.map((_,i) => (state.round + i) % state.players.length)
    .map(player => ({ player, control: imperialControl(state,player) }))
    .filter(({ control }) => control.ownsHome && (control.foreignHomes > 0 || control.held >= control.election))
    .sort((a,b) => b.control.held - a.control.held || b.control.foreignHomes - a.control.foreignHomes);
  if (candidates.length) {
    const player = candidates[0].player;
    state.imperator = { player, since: state.round };
    state.coronations++;
    state.quotaReached ||= candidates[0].control.held >= candidates[0].control.victory;
    growLog(state, state.players[player].name + ' wird Imperator. Angriffe zwischen den übrigen Spielern ruhen.');
  }
}

function startRound(state: CampaignState) {
  state.round++;
  state.turn = 0;
  for (const unit of state.units) unit.used = false;
  for (const [index, player] of state.players.entries()) {
    player.copied = false;
    player.harvested = [];
    player.balance.energy += state.imperator?.player === index ? 3 : 2;
    const fields = state.tiles.filter(tile => tile.owner === index && tile.outpost && income(tile.kind)).slice(0,2);
    for (const field of fields) player.balance[income(field.kind)!]++;
  }
  growLog(state, 'Runde ' + state.round + ' beginnt.');
}

export function restoreCampaign(state: CampaignState) {
  state.reignSurvived ??= false;
  state.quotaReached ??= false;
  if (typeof state.coronations !== 'number') {
    state.imperator = null;
    state.coronations = 0;
    state.dethronements = 0;
    if (state.winner !== null) {
      state.winner = null;
      state.lastCopy = undefined;
      startRound(state);
      while (!isPresent(state,(state.round - 1 + state.turn) % state.players.length)) state.turn++;
      state.current = (state.round - 1 + state.turn) % state.players.length;
    }
  }
  return state;
}

function finish(state: CampaignState, action: Action, bonus: boolean) {
  if (bonus) return;
  state.turnsPlayed++;
  state.lastCopy = copyKinds.some(kind => kind === action.kind)
    ? { kind: action.kind as typeof copyKinds[number], actor: state.current }
    : undefined;
  do {
    state.turn++;
    if (state.turn === state.players.length * 3) {
      decideEmpire(state);
      if (state.winner !== null) return;
      startRound(state);
    }
    state.current = (state.round - 1 + state.turn) % state.players.length;
  } while (!isPresent(state, state.current));
}

export function describeAction(state: CampaignState, action: Action): string {
  const position = actionTile(state, action);
  const tile = position === undefined ? undefined : state.tiles[position];
  const unit = 'unit' in action ? findUnit(state, action.unit) : undefined;
  switch (action.kind) {
    case 'fuel': return 'Auftanken · +2 Energie';
    case 'fly': return unit?.at === action.to ? 'Orbit angreifen' : (unit?.kind === 'ship' ? 'Kampfschiff' : 'Rakete') +
      ' aus ' + state.tiles[unit!.at].name + (action.carry ? ' mit Bodentrupp' : '');
    case 'land': return tile?.kind === 'gas' ? 'Gasstation errichten' : 'Landen und besiedeln';
    case 'invade': return tile?.kind === 'gas' ? 'Gasstation einnehmen' : 'Bodenangriff starten';
    case 'unload': return 'Bodeneinheit absetzen';
    case 'harvest': return 'Fördern · ' + resourceNames[income(tile!.kind)!];
    case 'outpost': return 'Außenposten bauen';
    case 'rocket': return 'Rakete bauen';
    case 'ship': return 'Kampfschiff bauen';
    case 'troop': return 'Bodeneinheit aufstellen';
    case 'sell': return action.quantity + ' ' + resourceNames[action.resource] + ' verkaufen';
    case 'buy': return action.quantity + ' ' + resourceNames[action.resource] + ' kaufen';
    case 'tech': return cards[action.card].name + ' bauen';
  }
}
