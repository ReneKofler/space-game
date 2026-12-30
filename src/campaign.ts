import { cardCopiesPerType, cardIds, cards, planetKinds, resourceNames, resources } from './campaign-data.ts';
import type { Balance, Card, PlanetKind, Resource, StartCard } from './campaign-data.ts';
import { races } from './races.ts';
import type { Race } from './races.ts';

export const strategies = ['balanced', 'industry', 'aggressive'] as const;
export type Strategy = typeof strategies[number];
export type Pilot = 'human' | Strategy;
export type Seat = { name: string; pilot: Pilot; race?: Race };
export const troopKinds = ['infantry','tank','swarm'] as const;
export type TroopKind = typeof troopKinds[number];
type Specialist = Exclude<TroopKind, 'infantry'>;
export const troopNames: Record<TroopKind, string> = { infantry:'Infanterie', tank:'Panzer', swarm:'Drohnenschwarm' };
export const unitMoves = { rocket: 2, ship: 1 } as const;
export const warshipClasses = {
  fighter: { name:'Jäger', metal:2, money:3, beats:'destroyer', transport:1 },
  cruiser: { name:'Kreuzer', metal:3, money:3, beats:'fighter', transport:2 },
  destroyer: { name:'Zerstörer', metal:4, money:3, beats:'cruiser', transport:3 }
} as const;
export type WarshipClass = keyof typeof warshipClasses;
export const warshipKinds = Object.keys(warshipClasses) as WarshipClass[];
export type Unit = { id: number; owner: number; at: number; kind: keyof typeof unitMoves; moves: number; embarked?: TroopKind[]; leased?: true; shipClass?: WarshipClass; commissioning?: true; shuttle?: true };
export const rocketLimit = 4;
export const productionBuildings = {
  bank: { name:'Bank', resource:'money', metal:2, money:1, culture:1 },
  plant: { name:'Kernkraftwerk', resource:'energy', metal:2, money:1, culture:1 },
  refinery: { name:'Metallraffinerie', resource:'metal', metal:2, money:1, culture:1 },
  university: { name:'Universität', resource:'culture', metal:2, money:1, culture:1 }
} as const;
export type ProductionBuilding = keyof typeof productionBuildings;
export type SurfaceBuilding = ProductionBuilding | 'headquarters' | 'outpost' | 'shipyard' | 'bunker';
export const surfaceBuildingNames: Record<SurfaceBuilding,string> = {
  bank:'Bank',plant:'Kernkraftwerk',refinery:'Metallraffinerie',university:'Universität',
  headquarters:'Hauptquartier',outpost:'Außenposten',shipyard:'Werft',bunker:'Bunker'
};
export const productionKinds = Object.keys(productionBuildings) as ProductionBuilding[];
export const headquartersIncome: Readonly<Balance> = {energy:2,metal:1,culture:1,money:1};
export const civicLaws = {
  mobility: { name:'Energiegesetz', culture:3, resource:'energy' },
  industry: { name:'Industrieförderung', culture:3, resource:'metal' },
  education: { name:'Bildungsprogramm', culture:4, resource:'culture' }
} as const;
export type CivicLaw = keyof typeof civicLaws;
export const maxCivicLevel = 3;
export function researchCost(race?: Race) { return race === 'greys' ? 1 : 2; }
export const fleetAcademyCost = 12;
export const fleetAcademyColonies = 2;
export const fleetMoveCulture = 2;
export const neutralFleet = -1;
export const stationTribute = 2;
export const sectorFeatures = {
  nexus:{name:'Galaktische Zentralstation',icon:'station'},
  pulsar:{name:'Pulsar',icon:'energy'},
  nebula:{name:'Nebel',icon:'orbit'},
  ruins:{name:'Entdeckung',icon:'star'},
  dwarf:{name:'Zwergplanet mit Zivilisation',icon:'culture'}
} as const;
export type SectorFeature = keyof typeof sectorFeatures;
export const discoveryFinds = {
  energy:'+2 Energie', metal:'+2 Metall', culture:'+2 Kultur', rocket:'Ein Forschungsschiff', shuttle:'Ein Shuttle'
} as const;
type DiscoveryFind = keyof typeof discoveryFinds;
const findKinds = Object.keys(discoveryFinds) as DiscoveryFind[];
export type Tile = {
  id: number; q: number; r: number; kind: PlanetKind; name: string; art: number;
  revealed: boolean; visited: boolean; owner: number | null; home: number | null;
  troops: number; outpost: boolean; tech: Card[];
  terraforming: number; terraformPending: boolean; terraformLimit?: number; wormholeTo?: number;
  specialists?: Partial<Record<Specialist, number>>; shipyard?: true; bunker?: true; stationOwner?: number;
  production?: ProductionBuilding[];
  buildingSites?: Partial<Record<SurfaceBuilding,number>>;
  terraformArt?: number;
  spaceHabitat?: true;
  homeProductionBonus?: Resource;
  feature?: SectorFeature;
  discoveryFind?: DiscoveryFind;
  suppressed?: true; stationLevel?: 2;
  bombardmentDamage?: true;
  planetDebris?: true;
  asteroidDebris?: true;
};
export type Player = Seat & {
  home: number; balance: Balance;
  startCards: StartCard[]; engineerUsed: boolean; hand: Card[];
  harvested: number[]; passed?: true; timedOutWorlds?: number[]; conquestRewarded?: boolean; laws?: CivicLaw[];
  marketBonusUsed?: true;
  marketDiscountUsed?: true;
  scoutBonusUsed?: true;
  habitatsFounded?: number;
  fleetMovesBought?: number;
  fleetAcademy?: true;
  fleetAcademyUsed?: true;
};

export type Action =
  | { kind: 'fly'; unit: number; to: number; carry: boolean; viaWormhole?: true; troop?: Specialist }
  | { kind: 'land'; unit: number }
  | { kind: 'load' | 'unload'; unit: number; troop?: Specialist }
  | { kind: 'invade'; unit: number; order?: true }
  | { kind: 'harvest' | 'outpost' | 'terraform' | 'rocket' | 'shipyard' | 'bunker' | 'station' | 'upgradeStation' | 'tribute'; tile: number }
  | { kind: 'ship'; tile: number; shipClass?: WarshipClass }
  | { kind: 'mine'; tile: number; unit: number }
  | { kind: 'habitat'; tile: number; unit: number }
  | { kind: 'buildProduction'; tile: number; building: ProductionBuilding }
  | { kind: 'decree'; law: CivicLaw }
  | { kind: 'research' | 'fleetAcademy' }
  | { kind: 'academyAssault'; unit: number; to: number }
  | { kind: 'troop'; tile: number; troop?: Specialist }
  | { kind: 'bombard'; unit: number; target: 'suppress' | 'terraform' | 'outpost' | 'shipyard' | 'bunker' | 'surface' | 'destroy' | Card | `production:${ProductionBuilding}` }
  | { kind: 'sell' | 'buy'; resource: Exclude<Resource, 'money'>; quantity: 1 }
  | { kind: 'tech'; tile: number; card: Card };

export const rewardReasons = {
  discovery: 'Erster Besuch im Sektor',
  outpost: 'Dein erster Außenposten',
  conquest: 'Deine erste Eroberung',
  research: 'Technologieforschung'
} as const;
type Reward = keyof typeof rewardReasons;
type Offer = { cards: Card[]; action: Action; reward: Reward; bonus?: boolean };
export type RewardCardAction =
  | { kind: 'exchange' }
  | { kind: 'pact' }
  | { kind: 'reserve'; unit: number }
  | Extract<Action,{kind:'tech'}>
  | { kind: 'invade'; unit: number; order: true };
type PortalTransit = { action: Extract<Action,{kind:'fly'}>; entrance: number; discovered: boolean };
export type ActionCost = Pick<Balance,'metal' | 'money'> & Partial<Pick<Balance,'energy' | 'culture'>>;
export const handLimit = 7;
export const playerCounts = [2,3] as const;
export type PlayerCount = typeof playerCounts[number];
export function isPlayerCount(count: number): count is PlayerCount { return count === 2 || count === 3; }
export const reignRounds = 3;
export const coronationWorlds = 4;
export const victoryWorlds = 5;
export type CombatRoll = {
  attackDice: number[]; defenseDice: number[];
  attackerLosses: number; defenderLosses: number;
};
export type BattleReport = CombatRoll & {
  kind: 'orbit' | 'ground'; tile: number; attacker: number; defender: number;
  defenders?: number[];
  attackBonus: number; defenseBonus: number; preventedAttackerLosses: number; preventedDefenderLosses: number; shipBonuses?: true;
  debrisPenalty?: 1;
  attackUnits?: BattleDie[]; defenseUnits?: BattleDie[];
  preceding?: BattleReport;
};
type MarketResource = Exclude<Resource,'money'>;
export type CampaignState = {
  players: Player[]; tiles: Tile[]; units: Unit[]; deck: Card[]; discard: Card[];
  mapVersion?: 2 | 3 | 4; round: number; turn: number; current: number; winner: number | null;
  imperator: { player: number; since: number } | null;
  rng: number; seed: number; nextId: number; offer?: Offer; discarding?: true; portalTransit?: PortalTransit;
  log: string[]; turnsPlayed: number; captures: number;
  coronations: number; dethronements: number; reignTimeouts: number;
  terraformStages: number; colonyCaptures: number; blockedVictory: boolean;
  lastBattle?: BattleReport;
  marketDemand?: Partial<Record<MarketResource,number>>;
  nexusOwner?: number; nexusPaid?: true;
};

const catalog: Record<'gas' | 'ore' | 'habitat', [string, number][]> = {
  gas: [['Aurelia', 2], ['Solara', 4], ['Ilios', 2], ['Nimbus', 4]],
  ore: [['Pyros', 0], ['Vulkan', 5], ['Kharon', 0], ['Ferrum', 5]],
  habitat: [['Verdia', 1], ['Nivora', 3], ['Thalassa', 6], ['Elysia', 1]]
};
export const constructionCosts = {
  outpost: { metal: 1, money: 1, culture: 1 }, rocket: { metal: 2, money: 3 },
  ship: { metal: 3, money: 3 }, troop: { metal: 1, money: 1 },
  tank: { metal: 2, money: 1 }, swarm: { metal: 1, money: 2 },
  shipyard: { metal: 2, money: 2, culture: 1 }, bunker: { metal: 2, money: 1, culture: 1 }, station: { metal: 2, money: 1 }
};
export const finalTerraformCulture = 2;

export function random(state: Pick<CampaignState,'rng'>): number {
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

function addUnit(state: CampaignState, owner: number, at: number, kind: Unit['kind'], moves: number = unitMoves[kind], shipClass?: WarshipClass) {
  const unit: Unit = { id: state.nextId++, owner, at, kind, moves,
    ...(shipClass ? {shipClass} : {}), ...(moves === 0 ? {commissioning:true} : {}) };
  state.units.push(unit);
  return unit;
}

export function vesselName(unit: Unit) {
  return unit.kind === 'ship' ? warshipClasses[unit.shipClass ?? 'cruiser'].name : unit.shuttle ? 'Shuttle' : 'Forschungsschiff';
}

export function roundMoves(unit: Unit) { return unit.shuttle ? 1 : unitMoves[unit.kind]; }

function placeWormholes(state: CampaignState) {
  if (state.tiles.some(tile => tile.wormholeTo !== undefined)) return;
  const empty = state.tiles.filter(tile => tile.kind === 'void');
  if (empty.length < 2) return;

  const pairs = empty.flatMap((first, index) =>
    empty.slice(index + 1).map(second => ({ first, second })));
  const innerPairs = pairs.filter(({ first, second }) =>
    first.q === -second.q && first.r === -second.r && distance(first, second) === 4);
  const candidates = innerPairs.length ? innerPairs : pairs.sort((a, b) =>
    distance(b.first, b.second) - distance(a.first, a.second)).slice(0, 1);
  const { first, second } = candidates[state.seed % candidates.length];
  first.wormholeTo = second.id;
  second.wormholeTo = first.id;
  if (first.revealed || second.revealed) first.revealed = second.revealed = true;
}

function rotateSector({q,r}: Pick<Tile,'q'|'r'>) { return {q:-q-r,r:q}; }

function sectorKey({q,r}: Pick<Tile,'q'|'r'>) { return q + ',' + r; }

export function newCampaign(seats: Seat[], seed: number): CampaignState {
  if (!isPlayerCount(seats.length)) throw new Error('Orbita wird zu zweit oder zu dritt gespielt.');
  const triangle = seats.length === 3;
  const radius = triangle ? 5 : 3;
  // Give each corner a second exit without extending the sides of the triangle.
  const rim = new Set(['5,-1','-4,5','-1,-4']);
  const state: CampaignState = {
    players: [], tiles: [], units: [], deck: [], discard: [], mapVersion: 4,
    round: 1, turn: 0, current: 0, winner: null, imperator: null, rng: seed >>> 0, seed: seed >>> 0,
    nextId: 1, log: ['Die Expedition beginnt.'], turnsPlayed: 0, captures: 0,
    coronations: 0, dethronements: 0, reignTimeouts: 0,
    terraformStages: 0, colonyCaptures: 0, blockedVictory: false
  };
  state.deck = shuffled(state, cardIds.flatMap(card => Array<Card>(cardCopiesPerType).fill(card)));
  for (let r = -radius; r <= radius; r++) {
    for (let q = -radius; q <= radius; q++) {
      if (triangle) {
        const insideTriangle = q-r <= radius && q+2*r <= radius && -2*q-r <= radius;
        if (!insideTriangle && !rim.has(sectorKey({q,r}))) continue;
      } else if (Math.abs(q + r) > radius) continue;
      const number = state.tiles.length;
      state.tiles.push({
        id: number, q, r, kind: 'void', name: 'Leerer Sektor', art: -1,
        revealed: false, visited: false, owner: null, home: null, troops: 0, outpost: false, tech: [],
        terraforming: 0, terraformPending: false
      });
    }
  }
  const placePlanet = (tile: Tile, kind: keyof typeof catalog, index: number) => {
    const [name, art] = catalog[kind][index % catalog[kind].length];
    Object.assign(tile, { kind, name, art });
  };
  const center = state.tiles.find(tile => tile.q === 0 && tile.r === 0)!;
  Object.assign(center,{feature:'nexus',name:sectorFeatures.nexus.name,revealed:true});

  const cornerCoordinates = triangle ? [{q:5,r:0},{q:-5,r:5},{q:0,r:-5}] : [{q:-3,r:3},{q:3,r:-3}];
  const byCoordinate = new Map(state.tiles.map(tile => [sectorKey(tile),tile]));
  const startsAt = cornerCoordinates.map(point => byCoordinate.get(sectorKey(point))!);
  const defaultRaces = ['humans','greys','shells'] as const;
  for (const [index, seat] of seats.entries()) {
    const tile = startsAt[index];
    const race = seat.race ?? defaultRaces[index];
    Object.assign(tile, {kind:'home',name:seat.name,art:races[race].art,revealed:true,visited:true,owner:index,home:index,troops:1});
    if (race === 'lights') tile.spaceHabitat = true;
    tile.homeProductionBonus = races[race].homeProductionBonus;
    const player: Player = {
      ...seat,race,home:tile.id,balance:{energy:4,culture:2,metal:4,money:4},
      startCards:[],engineerUsed:false,hand:[],harvested:[]
    };
    state.players.push(player);
    addUnit(state, index, tile.id, 'rocket');
    addUnit(state, index, tile.id, 'rocket');
  }
  const claimed = new Set<number>();
  const freeSector = (tile: Tile) => tile.kind === 'void' && tile !== center && !claimed.has(tile.id);
  const near = (home: Tile, steps: number, canPlace = freeSector) => {
    const free = shuffled(state,state.tiles.filter(canPlace));
    free.sort((a,b) => Math.abs(distance(a,home) - steps) - Math.abs(distance(b,home) - steps));
    const tile = free[0];
    claimed.add(tile.id);
    return tile;
  };
  const rotatedTiles = (tile: Tile) => [tile,byCoordinate.get(sectorKey(rotateSector(tile)))!,
    byCoordinate.get(sectorKey(rotateSector(rotateSector(tile))))!];
  const rotatedGroup = (home: Tile,steps: number) => {
    const first = near(home,steps,tile => freeSector(tile) && rotatedTiles(tile).every(freeSector));
    const group = rotatedTiles(first);
    for (const tile of group) claimed.add(tile.id);
    return group;
  };
  const nearEachHome = (steps: number) => triangle ? rotatedGroup(startsAt[0],steps) : startsAt.map(home => near(home,steps));
  (['habitat','ore','habitat'] as const).forEach((kind, placement) => {
    nearEachHome(placement === 0 ? 1 : 2).forEach((tile,index) => placePlanet(tile,kind,index + placement));
  });
  const gases = triangle ? rotatedGroup(center,1) : [near(center,1)];
  const gasArt = Math.floor(random(state) * catalog.gas.length);
  gases.forEach((tile,index) => placePlanet(tile,'gas',gasArt + index));
  nearEachHome(2).forEach(field => {
    field.kind = 'asteroid';
    field.name = 'Asteroidenfeld';
  });
  const portals = nearEachHome(2);
  // Keep the saved portal marker compatible with maps that used fixed links.
  portals.forEach((tile,index) => tile.wormholeTo = portals[(index + 1) % portals.length].id);
  const anomalies = ['pulsar','nebula','ruins','dwarf'] as const;
  const sectors = shuffled(state,state.tiles.filter(tile => tile.kind === 'void' && !tile.feature && tile.wormholeTo === undefined));
  sectors.forEach((tile,index) => {
    tile.feature = anomalies[index % anomalies.length];
    tile.name = sectorFeatures[tile.feature].name;
  });
  const finds = shuffled(state,findKinds);
  sectors.filter(tile => tile.feature === 'ruins').forEach((tile,index) => {
    tile.discoveryFind = finds[index % finds.length];
  });
  // Keep the map layout and gameplay random stream independent of the planet limits.
  const terraformRoll = {rng:(state.seed ^ 0x9e3779b9) >>> 0};
  for (const tile of state.tiles) {
    if (tile.kind === 'habitat' || tile.kind === 'ore' || tile.kind === 'gas') {
      tile.terraformLimit = 1 + Math.floor(random(terraformRoll) * 3);
    }
  }
  return state;
}

export function terraformRequirement(tile: Tile): number {
  if (tile.kind === 'home') return 0;
  if (tile.terraformLimit !== undefined) return tile.terraformLimit;
  if (tile.kind === 'gas') return 3;
  return tile.kind === 'habitat' ? 1 : tile.kind === 'ore' || tile.spaceHabitat ? 2 : 0;
}

export function isColony(tile: Tile): boolean {
  const required = terraformRequirement(tile);
  return required > 0 && tile.terraforming >= required;
}

export function groundOwner(state: CampaignState, tile: Tile) {
  return tile.feature === 'nexus' ? state.nexusOwner ?? null : tile.owner;
}

export function canFoundHabitat(tile: Tile) {
  return tile.kind === 'void' && tile.owner === null && tile.stationOwner === undefined &&
    tile.wormholeTo === undefined && tile.feature !== 'nexus' && tile.feature !== 'dwarf';
}

export function troopCount(tile: Tile, kind?: TroopKind): number {
  if (kind === 'infantry') return tile.troops;
  if (kind) return tile.specialists?.[kind] ?? 0;
  return tile.troops + (tile.specialists?.tank ?? 0) + (tile.specialists?.swarm ?? 0);
}

function adjustTroop(tile: Tile, kind: TroopKind, amount: number) {
  if (kind === 'infantry') tile.troops += amount;
  else {
    tile.specialists ??= {};
    tile.specialists[kind] = troopCount(tile,kind) + amount;
  }
}

const beats: Record<TroopKind, TroopKind> = { infantry:'swarm', swarm:'tank', tank:'infantry' };

export function troopAdvantage(attacker: TroopKind, defender: TroopKind): boolean {
  return beats[attacker] === defender;
}

export function transportCapacity(unit: Unit) {
  return unit.kind === 'ship' ? warshipClasses[unit.shipClass ?? 'cruiser'].transport : unit.shuttle ? 1 : 0;
}

function embark(unit: Unit, tile: Tile, kind: TroopKind) {
  adjustTroop(tile,kind,-1);
  (unit.embarked ??= []).push(kind);
}

function landTroops(unit: Unit, tile: Tile) {
  for (const kind of unit.embarked ?? []) adjustTroop(tile,kind,1);
  delete unit.embarked;
}

function neutralizeStationFleet(state: CampaignState) {
  for (const unit of state.units) {
    if (!unit.leased || unit.owner === neutralFleet) continue;
    landTroops(unit,state.tiles[state.players[unit.owner].home]);
    unit.owner = neutralFleet;
  }
}

export function compareCombatDice(attack: readonly number[], defense: readonly number[]): CombatRoll {
  const attackDice = [...attack].sort((a,b) => b - a);
  const defenseDice = [...defense].sort((a,b) => b - a);
  let attackerLosses = 0;
  let defenderLosses = 0;
  for (let i = 0; i < Math.min(attackDice.length,defenseDice.length); i++) {
    if (attackDice[i] < defenseDice[i]) attackerLosses++;
    if (attackDice[i] > defenseDice[i]) defenderLosses++;
  }
  return {attackDice,defenseDice,attackerLosses,defenderLosses};
}

function rollDice(state: CampaignState, count: number) {
  return Array.from({length:count}, () => 1 + Math.floor(random(state) * 6));
}

function boostHighest(dice: number[], bonus: number) {
  if (!dice.length || !bonus) return;
  const strongest = dice.indexOf(Math.max(...dice));
  dice[strongest] = Math.min(6,dice[strongest] + bonus);
}

export type BattleDie = { kind?: WarshipClass | TroopKind; value: number; counter?: true; lost?: true };
type IndexedDie<K extends WarshipClass | TroopKind> = BattleDie & { kind?: K; index: number };

function rollPairedCombat<K extends WarshipClass | TroopKind>(
  state: CampaignState, attackKinds: K[], defenseKinds: (K | undefined)[], strength: BattleStrength,
  beats: (attacker: K, defender: K) => boolean, defenseBoosts: readonly number[] = []
) {
  const attackDice = rollDice(state,attackKinds.length);
  const defenseDice = rollDice(state,defenseKinds.length).map((die,index) => Math.min(6,die + (defenseBoosts[index] ?? 0)));
  boostHighest(attackDice,strength.attackBonus);
  boostHighest(defenseDice,strength.defenseBonus);
  const attack: IndexedDie<K>[] = attackDice.map((value,index) => ({
    value:Math.max(1,value - (strength.debrisPenalty ?? 0)),kind:attackKinds[index],index
  }));
  const defense: IndexedDie<K>[] = defenseDice.map((value,index) => ({value,kind:defenseKinds[index],index}));
  attack.sort((a,b) => b.value - a.value);
  defense.sort((a,b) => b.value - a.value);
  for (let i = 0; i < Math.min(attack.length,defense.length); i++) {
    const attacker = attack[i], defender = defense[i];
    if (attacker.kind && defender.kind) {
      const advantaged = beats(attacker.kind,defender.kind) ? attacker :
        beats(defender.kind,attacker.kind) ? defender : undefined;
      if (advantaged) {
        advantaged.value = Math.min(6,advantaged.value + 1);
        advantaged.counter = true;
      }
    }
    if (attacker.value < defender.value) attacker.lost = true;
    if (attacker.value > defender.value) defender.lost = true;
  }
  return {attack,defense};
}

function pairedBattleReport(attack: BattleDie[], defense: BattleDie[]) {
  return {
    attackDice:attack.map(die => die.value), defenseDice:defense.map(die => die.value),
    attackerLosses:attack.filter(die => die.lost).length, defenderLosses:defense.filter(die => die.lost).length,
    attackUnits:attack.map(({kind,value,counter,lost}) => ({kind,value,counter,lost})),
    defenseUnits:defense.map(({kind,value,counter,lost}) => ({kind,value,counter,lost}))
  };
}

function recordBattle(state: CampaignState, report: BattleReport) {
  state.lastBattle = report;
  return ' · Würfel ' + report.attackDice.join(', ') + ' gegen ' + report.defenseDice.join(', ') +
    ' · Verluste ' + report.attackerLosses + ':' + report.defenderLosses;
}

export function canAttack(state: CampaignState, attacker: number, defender: number): boolean {
  const imperator = state.imperator?.player;
  return attacker !== defender && (imperator === undefined || attacker === imperator || defender === imperator ||
    attacker === neutralFleet || defender === neutralFleet);
}

export function isBlockaded(state: CampaignState, tile: Tile): boolean {
  return tile.owner !== null && tile.kind !== 'home' &&
    state.units.some(unit => unit.at === tile.id && unit.kind === 'ship' && canAttack(state,unit.owner,tile.owner!));
}

export function terraformBlocker(state: CampaignState, tile: Tile): string | undefined {
  if (!terraformRequirement(tile)) return 'Dieses Feld kann nicht terraformiert werden.';
  if (isColony(tile)) return tile.spaceHabitat ? 'Dieses Habitat ist vollständig ausgebaut.' : 'Dieser Planet ist vollständig terraformiert.';
  if (tile.owner === null) return 'Lande zuerst und baue dann einen Außenposten.';
  if (tile.owner !== state.current) return tile.spaceHabitat ? 'Erobere das Habitat zuerst.' : 'Erobere den Planeten zuerst.';
  if (isBlockaded(state,tile)) return 'Der gegnerische Orbit muss zuerst geräumt werden.';
  if (!tile.outpost) return 'Baue zuerst einen Außenposten unter „Planet & Gebäude“.';
  if (tile.terraformPending) return 'Eine Stufe läuft bereits und schließt am Rundenende ab.';
}

function colonies(state: CampaignState, player: number) {
  return state.tiles.filter(tile => tile.owner === player && isColony(tile));
}

export function fleetAcademyBlocker(state: CampaignState, index: number): string | undefined {
  const player = state.players[index];
  if (player.fleetAcademy) return 'Bereits erforscht.';
  if (colonies(state,index).length < fleetAcademyColonies) return 'Du brauchst zwei fertige Kolonien.';
  if (player.balance.culture < fleetAcademyCost) return 'Fehlt · ' + (fleetAcademyCost - player.balance.culture) + ' Kultur';
}

function canInvadeTile(state: CampaignState, tile: Tile) {
  if (tile.kind === 'home') return false;
  const defender = groundOwner(state,tile);
  if (defender === null) return tile.feature === 'nexus';
  return canAttack(state,state.current,defender) &&
    (tile.feature === 'nexus' || active(state).race !== 'lights' || !!tile.spaceHabitat);
}

function needsNewWorld(player: Player, worlds: Tile[]): boolean {
  const previous = player.timedOutWorlds;
  return !!previous && worlds.every(tile => previous.includes(tile.id));
}

export function imperialControl(state: CampaignState, player: number) {
  const worlds = colonies(state, player);
  return {
    held: worlds.length,
    active: worlds.filter(tile => !isBlockaded(state, tile)).length,
    needsNewWorld: needsNewWorld(state.players[player], worlds)
  };
}

function imperialAttackBonus(state: CampaignState) {
  return Number(state.imperator?.player === state.current);
}

const flightEnergy = 1;
const landingEnergy = 2;

export function movementCost(action: Action, race?: Race) {
  if (action.kind === 'fly') return flightEnergy;
  if (action.kind === 'academyAssault') return flightEnergy + landingEnergy;
  if (action.kind === 'bombard') return 1;
  if (action.kind === 'land') return landingEnergy - Number(race === 'shells');
  if (action.kind === 'invade') return landingEnergy;
  return 0;
}

type BattleStrength = { attack: number; defense: number; attackBonus: number; defenseBonus: number; debrisPenalty?: 1 };

export function rocketMovesRemaining(state: CampaignState, owner: number) {
  return state.units.reduce((total,unit) => unit.owner === owner && unit.kind === 'rocket' ? total + unit.moves : total,0);
}

export function fleetMovement(state: CampaignState, owner: number) {
  const units = state.units.filter(unit => unit.owner === owner && !unit.commissioning);
  const free = units.reduce((total,unit) => total + unit.moves,0);
  const base = units.reduce((total,unit) => total + roundMoves(unit),0);
  return {free, total:Math.max(free,base + (state.players[owner].fleetMovesBought ?? 0))};
}

export function movementAvailable(state: CampaignState, unit: Unit) {
  if (unit.commissioning) return 0;
  return unit.kind === 'rocket' ? rocketMovesRemaining(state,unit.owner) : unit.moves;
}

function spendFleetMove(state: CampaignState, unit: Unit) {
  // Keep the remaining shared budget in the existing save format.
  const contributor = unit.kind === 'rocket' && !unit.moves
    ? state.units.find(other => other.owner === unit.owner && other.kind === 'rocket' && other.moves > 0)
    : unit;
  contributor!.moves--;
}

function orbitAttackers(state: CampaignState, leader: Unit) {
  return [leader,...state.units.filter(unit => unit !== leader && unit.owner === leader.owner &&
    unit.at === leader.at && unit.kind === 'ship' && movementAvailable(state,unit) > 0)];
}

function groundAttackers(state: CampaignState, leader: Unit) {
  const support = state.units.filter(unit => unit !== leader && unit.owner === leader.owner && unit.at === leader.at &&
    unit.embarked?.length && movementAvailable(state,unit) > 0);
  // Shuttles share a move pool, so reserve the leader's share before adding shuttle support.
  let shuttleMoves = rocketMovesRemaining(state,leader.owner) - Number(!!leader.shuttle);
  return [leader,...support.filter(unit => !unit.shuttle || shuttleMoves-- > 0)];
}

function orbitalDefenders(state: CampaignState, tile: number, attacker: number) {
  return state.units.filter(unit => unit.at === tile && unit.kind === 'ship' && canAttack(state,attacker,unit.owner));
}

export function battleStrength(state: CampaignState, action: Action): BattleStrength | undefined {
  if (action.kind !== 'fly' && action.kind !== 'invade' && action.kind !== 'academyAssault') return undefined;
  const unit = findUnit(state,action.unit);
  if (!unit) return undefined;
  if (action.kind === 'invade' || action.kind === 'academyAssault') {
    const tile = state.tiles[action.kind === 'academyAssault' ? action.to : unit.at];
    const defense = troopCount(tile);
    if (!defense) return undefined;
    const attackers = action.kind === 'academyAssault' ? [unit] : groundAttackers(state,unit);
    const escort = state.units.some(other => other.kind === 'ship' && other.at === tile.id &&
      other.owner === unit.owner && !attackers.includes(other));
    return {
      attack: attackers.reduce((total,ship) => total + (ship.embarked?.length ?? 0),0), defense,
      attackBonus: imperialAttackBonus(state) + Number(escort) + Number(action.kind === 'invade' && !!action.order),
      defenseBonus: Number(state.players[groundOwner(state,tile)!]?.race === 'shells'),
      ...(tile.asteroidDebris ? {debrisPenalty:1} : {})
    };
  }
  if (unit.kind !== 'ship' || action.viaWormhole) return undefined;
  return orbitalBattleStrength(state,unit,state.tiles[action.to],orbitAttackers(state,unit).length);
}

function orbitalBattleStrength(state: CampaignState, unit: Unit, target: Tile, attackerCount: number): BattleStrength | undefined {
  const station = Number(target.stationOwner !== undefined && canAttack(state,unit.owner,target.stationOwner));
  const defense = orbitalDefenders(state,target.id,unit.owner).length + station;
  if (!defense) return undefined;
  return {
    attack: attackerCount, defense,
    attackBonus: imperialAttackBonus(state) + Number(active(state).race === 'insects'),
    defenseBonus:Number(hostileBastion(state,target,unit.owner)) + Number(station > 0 && target.stationLevel === 2) +
      Number(target.feature === 'nebula'),
    ...(target.asteroidDebris ? {debrisPenalty:1} : {})
  };
}

function hostileBastion(state: CampaignState, tile: Tile, attacker: number) {
  const owner = tile.stationOwner ?? tile.owner;
  return owner !== null && canAttack(state,attacker,owner) && tile.tech.includes('bastion');
}

function active(state: CampaignState) { return state.players[state.current]; }
export function findUnit(state: CampaignState, id: number) { return state.units.find(unit => unit.id === id); }
export function actionTile(state: CampaignState, action: Action): number | undefined {
  if (action.kind === 'fly' || action.kind === 'academyAssault') return action.to;
  if ('tile' in action) return action.tile;
  if ('unit' in action) return findUnit(state, action.unit)?.at;
  return undefined;
}

export function hasHostileShips(state: CampaignState, tile: number) {
  const station = state.tiles[tile].stationOwner;
  return (station !== undefined && canAttack(state,state.current,station)) ||
    state.units.some(unit => unit.at === tile && unit.kind === 'ship' && canAttack(state,state.current,unit.owner));
}

export function portalExits(state: CampaignState) {
  const transit = state.portalTransit;
  if (!transit) return [];
  const unit = findUnit(state,transit.action.unit);
  if (!unit || unit.at !== transit.entrance || unit.owner !== state.current) return [];
  return state.tiles.filter(tile => tile.id !== transit.entrance && tile.wormholeTo !== undefined).map(tile => {
    const hostile = hasHostileShips(state,tile.id);
    return {tile,hostile,blocked:hostile && unit.kind !== 'ship'};
  });
}

export function choosePortalExit(state: CampaignState, exitId: number): boolean {
  const transit = state.portalTransit;
  const exit = portalExits(state).find(option => option.tile.id === exitId && !option.blocked);
  if (!transit || !exit || state.winner !== null) return false;
  const {tile} = exit;
  const unit = findUnit(state,transit.action.unit)!;
  const strength = exit.hostile ? orbitalBattleStrength(state,unit,tile,1) : undefined;
  const battle = strength ? orbitCombat(state,unit,tile,strength,[unit]) : undefined;
  const arrived = !battle || battle.advance;
  const discovered = transit.discovered || (arrived && !tile.visited);
  delete state.portalTransit;
  tile.revealed = true;
  if (arrived) {
    unit.at = tile.id;
    tile.visited = true;
  }
  const sector = 'Sektor (' + tile.q + ', ' + tile.r + ')';
  let message = (arrived ? 'springt durch das Portal nach ' : 'kommt am Portal bei ') + sector +
    (arrived ? '' : ' nicht durch') + (battle?.note ?? '');
  if (discovered) message += scoutDiscoveryBonus(state,unit);
  completeAction(state,{...transit.action,to:arrived ? tile.id : transit.entrance},message,discovered ? 'discovery' : undefined);
  return true;
}

export function unitsInFlightRange(state: CampaignState, target: Tile) {
  const hostileOrbit = target.kind !== 'home' && hasHostileShips(state,target.id);
  return state.units.filter(unit => {
    if (unit.owner !== state.current) return false;
    const origin = state.tiles[unit.at];
    return distance(origin,target) === 1 ||
      (unit.at === target.id && unit.kind === 'ship' && hostileOrbit);
  });
}

export function flightBlocker(state: CampaignState, target: Tile): string | undefined {
  const blocked = hasHostileShips(state,target.id);
  const inRange = unitsInFlightRange(state,target);
  if (!inRange.length) return 'Du brauchst ein eigenes Schiff in einem Nachbarsektor.';
  if (target.kind === 'home' && target.owner !== state.current) return 'Die gegnerische Heimat ist geschützt.';
  const canEnter = blocked ? inRange.filter(unit => unit.kind === 'ship') : inRange;
  if (!canEnter.length) return 'Für den Angriff auf diesen Orbit brauchst du ein eigenes Kampfschiff in Reichweite.';
  if (canEnter.every(unit => unit.commissioning)) return 'Die Schiffe in Reichweite sind ab der nächsten Runde einsatzbereit.';
  if (!canEnter.some(unit => movementAvailable(state,unit) > 0)) {
    return blocked ? 'Die Kampfschiffe in Reichweite haben keine eigenen Flottenzüge mehr.'
      : 'Die Schiffe in Reichweite haben keine Flottenzüge mehr.';
  }
  const missing = flightEnergy - active(state).balance.energy;
  if (missing > 0) return 'Fehlt · ' + missing + ' Energie für den Flug.';
}
function controlled(state: CampaignState, tile: Tile) { return tile.owner === state.current; }
function growLog(state: CampaignState, message: string) {
  state.log.unshift(message);
  if (state.log.length > 25) state.log.length = 25;
}
function income(tile: Tile): Exclude<Resource,'money'> | undefined {
  if (tile.spaceHabitat) return 'culture';
  if (tile.feature === 'dwarf') return 'culture';
  const details = planetKinds[tile.kind];
  return 'resource' in details ? details.resource : undefined;
}

export function orbitalHarvestYield(state: CampaignState, tile: Tile) {
  if (tile.outpost || tile.spaceHabitat || isColony(tile)) return 0;
  const player = active(state);
  const astari = player.race === 'lights';
  const firstHarvest = Number(astari && player.harvested.length === 0);
  if (tile.kind === 'gas') return 3 + Number(tile.owner === state.current && tile.tech.includes('refinery')) + firstHarvest;
  if (tile.feature === 'dwarf') return 2 + firstHarvest;
  if (astari && (tile.kind === 'ore' || tile.kind === 'habitat')) return 1 + firstHarvest;
  return 0;
}

export function canHarvestFrom(unit: Unit, tile: Tile) {
  return unit.kind === 'rocket' && (!unit.shuttle || tile.kind === 'gas' || tile.feature === 'dwarf');
}

export function productionYield(tile: Tile, building: ProductionBuilding) {
  const specialty = tile.kind === 'home' && !tile.spaceHabitat ? tile.homeProductionBonus ?? 'money' : income(tile);
  return specialty === productionBuildings[building].resource ? 2 : 1;
}

export function outpostIncome(tile: Tile) {
  const resource = income(tile);
  const colony = isColony(tile);
  if (!resource || (!colony && !tile.outpost)) return undefined;
  return {
    resource,
    amount:tile.spaceHabitat && colony ? 2 : 1,
    terraformBonus:tile.spaceHabitat ? 0 : tile.terraforming,
    label:colony ? 'Kolonie' : 'Außenposten'
  };
}

function habitatsFounded(state: CampaignState) {
  return active(state).habitatsFounded ??
    state.tiles.filter(tile => tile.kind !== 'home' && tile.spaceHabitat && tile.owner === state.current).length;
}

export function civicLawLevel(player: Player, law: CivicLaw) {
  return player.laws?.filter(enacted => enacted === law).length ?? 0;
}

export function civicLawCost(player: Player, law: CivicLaw) {
  return civicLaws[law].culture + 2 * civicLawLevel(player,law);
}

export function price(state: CampaignState, action: Action, site?: number): ActionCost | undefined {
  const cost = basePrice(state,action);
  if (!cost || action.kind === 'outpost' || !surfaceBuilding(action) || !('tile' in action)) return cost;
  const surcharge = siteCultureSurcharge(site ?? freeSurfaceSite(surfaceSlots(state.tiles[action.tile])));
  return surcharge ? {...cost,culture:(cost.culture ?? 0) + surcharge} : cost;
}

function basePrice(state: CampaignState, action: Action): ActionCost | undefined {
  const race = active(state).race;
  if (action.kind === 'decree') return {metal:0,money:0,culture:civicLawCost(active(state),action.law)};
  if (action.kind === 'research') return {metal:0,money:0,culture:researchCost(race)};
  if (action.kind === 'fleetAcademy') return {metal:0,money:0,culture:fleetAcademyCost};
  if (action.kind === 'tribute') return {metal:0,money:stationTribute};
  if (action.kind === 'upgradeStation') return {metal:2,money:1,culture:1};
  if (action.kind === 'ship') {
    const cost = warshipClasses[action.shipClass ?? 'cruiser'];
    const discount = Number(race === 'insects');
    return {metal:cost.metal - discount,money:cost.money - discount};
  }
  if (action.kind === 'habitat') {
    const founded = race === 'lights' ? habitatsFounded(state) : undefined;
    return {
      metal:founded === 0 ? 1 : 2,
      money:0, energy:2, culture:Math.min(4,1 + (founded ?? 0))
    };
  }
  if (action.kind === 'terraform') {
    const tile = state.tiles[action.tile];
    const finalStage = tile.terraforming + 1 >= terraformRequirement(tile);
    if (race === 'rocks' && tile.kind === 'ore') return {energy:1,metal:0,money:0};
    return {energy:1,metal:1,money:0,...(finalStage ? {culture:finalTerraformCulture} : {})};
  }
  if (action.kind === 'buildProduction') {
    const cost = productionBuildings[action.building];
    return {...cost,metal:cost.metal - Number(race === 'humans')};
  }
  if (action.kind === 'tech') {
    const card = cards[action.card];
    return card.kind === 'tech' ? { metal: card.metal, money: card.money } : undefined;
  }
  if (action.kind === 'troop' && action.troop) return constructionCosts[action.troop];
  if (action.kind === 'outpost' && (active(state).race === 'humans' || active(state).startCards.includes('engineers')) &&
      !active(state).engineerUsed) {
    return { ...constructionCosts.outpost, metal: 0 };
  }
  switch (action.kind) {
    case 'outpost': case 'rocket': case 'troop': case 'shipyard': case 'bunker': case 'station': return constructionCosts[action.kind];
    default: return undefined;
  }
}

function affordable(player: Player, cost: ActionCost) {
  return resources.every(resource => player.balance[resource] >= (cost[resource] ?? 0));
}

export function surfaceCapacity(tile: Tile) {
  if (tile.spaceHabitat) return 3;
  return tile.kind === 'home' ? 4 : 2 + terraformRequirement(tile);
}

export function surfaceBuildings(tile: Tile): SurfaceBuilding[] {
  const buildings: SurfaceBuilding[] = [];
  if (tile.outpost) buildings.push('outpost');
  if (tile.shipyard) buildings.push('shipyard');
  if (tile.bunker) buildings.push('bunker');
  buildings.push(...tile.production ?? []);
  return buildings;
}

export function surfaceSlots(tile: Tile): (SurfaceBuilding | null)[] {
  const capacity = surfaceCapacity(tile);
  const unlocked = tile.spaceHabitat || tile.kind === 'home' ? capacity : Math.min(capacity,2 + tile.terraforming);
  const slots = Array<SurfaceBuilding | null>(unlocked).fill(null);
  if (tile.kind === 'home') slots[0] = 'headquarters';
  else if (tile.outpost) slots[0] = 'outpost';
  const unplaced = surfaceBuildings(tile).filter(building => {
    if (building === 'outpost') return false;
    const site = tile.buildingSites?.[building];
    if (site === undefined || site === 0 || slots[site] !== null) return true;
    slots[site] = building;
    return false;
  });
  return slots.map((building,index) => building ?? (index ? unplaced.shift() ?? null : null));
}

export function freeSurfaceSite(slots: readonly (SurfaceBuilding | null)[]) {
  return slots.findIndex((building,index) => index > 0 && building === null);
}

export function siteCultureSurcharge(site: number) { return Math.max(0,site - 1); }

function surfaceBuilding(action: Action): SurfaceBuilding | undefined {
  if (action.kind === 'buildProduction') return action.building;
  if (action.kind === 'outpost' || action.kind === 'shipyard' || action.kind === 'bunker') return action.kind;
}

export function marketQuote(state: CampaignState, resource: MarketResource) {
  const demand = state.marketDemand?.[resource] ?? 0;
  const buy = Math.min(6,Math.max(1,2 + Math.trunc(demand / 2)));
  return {buy,sell:Math.max(1,buy - 1)};
}

export function marketMoneyChange(state: CampaignState, action: Extract<Action,{kind:'buy' | 'sell'}>) {
  const quote = marketQuote(state,action.resource);
  const player = active(state);
  const trader = player.race === 'tentacles';
  return action.kind === 'buy' ? -Math.max(1,quote.buy - Number(trader && !player.marketDiscountUsed))
    : quote.sell + Number(trader && !player.marketBonusUsed);
}

export function available(state: CampaignState, { showUnaffordableConstruction = false } = {}): Action[] {
  if (state.winner !== null || state.offer || state.discarding || state.portalTransit || active(state).passed) return [];
  const player = active(state);
  const ownUnits = state.units.filter(unit => unit.owner === state.current);
  const technologies = [...new Set(player.hand)].filter(card => cards[card].kind === 'tech');
  const actions: Action[] = [];
  for (const law of Object.keys(civicLaws) as CivicLaw[]) {
    if (civicLawLevel(player,law) < maxCivicLevel) actions.push({kind:'decree',law});
  }
  if (availableResearchCards(state) >= 3) actions.push({kind:'research'});
  if (!fleetAcademyBlocker(state,state.current)) actions.push({kind:'fleetAcademy'});
  for (const resource of ['energy','metal','culture'] as const) {
    if (player.balance[resource] >= 1) actions.push({ kind:'sell', resource, quantity:1 });
    const buy = { kind:'buy', resource, quantity:1 } as const;
    if (player.balance.money >= -marketMoneyChange(state,buy)) actions.push(buy);
  }
  for (const unit of ownUnits) {
    if (movementAvailable(state,unit) <= 0) continue;
    const tile = state.tiles[unit.at];
    const defender = groundOwner(state,tile);
    const blockedOrbit = hasHostileShips(state,tile.id);
    const cargoOptions = transportCapacity(unit) > (unit.embarked?.length ?? 0) && defender === state.current && !blockedOrbit
      ? troopKinds.filter(kind => troopCount(tile,kind) > 0).map(kind => kind === 'infantry' ? {} : {troop:kind}) : [];
    if (player.balance.energy >= flightEnergy) {
      if (unit.kind === 'ship' && tile.kind !== 'home' && hasHostileShips(state, tile.id)) {
        actions.push({ kind: 'fly', unit: unit.id, to: tile.id, carry: false });
      }
      if (tile.wormholeTo !== undefined && !blockedOrbit && state.tiles.some(exit =>
        exit.id !== tile.id && exit.wormholeTo !== undefined && (unit.kind === 'ship' || !hasHostileShips(state,exit.id)))) {
        actions.push({ kind: 'fly', unit: unit.id, to: tile.id, carry: false, viaWormhole: true });
      }
      for (const to of neighbors(state, tile)) {
        if (to.kind === 'home' && (!controlled(state,to) || unit.leased)) continue;
        if (unit.kind === 'rocket' && hasHostileShips(state, to.id)) continue;
        actions.push({ kind: 'fly', unit: unit.id, to: to.id, carry: false });
        if (!hasHostileShips(state,to.id)) {
          if (unit.kind === 'ship' && unit.embarked?.length && player.fleetAcademy && !player.fleetAcademyUsed &&
              to.revealed && canInvadeTile(state,to) && player.balance.energy >= flightEnergy + landingEnergy) {
            actions.push({kind:'academyAssault',unit:unit.id,to:to.id});
          }
          for (const troop of cargoOptions) {
            actions.push({ kind: 'fly', unit: unit.id, to: to.id, carry: true, ...troop });
          }
        }
      }
    }
    if (unit.kind === 'ship' && player.balance.energy >= 1 && tile.kind !== 'home' && tile.feature !== 'nexus' &&
        tile.owner !== null && canAttack(state,state.current,tile.owner) && !blockedOrbit) {
      if (!tile.suppressed) actions.push({kind:'bombard',unit:unit.id,target:'suppress'});
      else {
        const firstDamageAction = actions.length;
        if (tile.terraforming > 0 || tile.terraformPending) actions.push({kind:'bombard',unit:unit.id,target:'terraform'});
        if (tile.outpost) actions.push({kind:'bombard',unit:unit.id,target:'outpost'});
        if (tile.shipyard) actions.push({kind:'bombard',unit:unit.id,target:'shipyard'});
        if (tile.bunker) actions.push({kind:'bombard',unit:unit.id,target:'bunker'});
        for (const card of tile.tech) actions.push({kind:'bombard',unit:unit.id,target:card});
        for (const building of tile.production ?? []) {
          actions.push({kind:'bombard',unit:unit.id,target:`production:${building}`});
        }
        if (unit.shipClass === 'destroyer' && terraformRequirement(tile) && !tile.spaceHabitat) {
          if (tile.bombardmentDamage) actions.push({kind:'bombard',unit:unit.id,target:'destroy'});
          else if (actions.length === firstDamageAction) actions.push({kind:'bombard',unit:unit.id,target:'surface'});
        }
      }
    }
    if (blockedOrbit) continue;
    for (const troop of cargoOptions) actions.push({kind:'load',unit:unit.id,...troop});
    if (defender === state.current) {
      for (const troop of new Set(unit.embarked)) {
        actions.push({kind:'unload',unit:unit.id,...(troop === 'infantry' ? {} : {troop})});
      }
    }
    if (player.balance.energy >= landingEnergy && unit.embarked?.length && canInvadeTile(state,tile)) {
      actions.push({ kind: 'invade', unit: unit.id });
      if (player.hand.includes('evacuate')) actions.push({ kind: 'invade', unit: unit.id, order: true });
    }
    if (unit.kind !== 'rocket') continue;
    if (tile.kind === 'asteroid') actions.push({kind:'mine',tile:tile.id,unit:unit.id});
    if (!unit.shuttle && canFoundHabitat(tile)) {
      actions.push({kind:'habitat',tile:tile.id,unit:unit.id});
    }
    if (tile.kind === 'asteroid' || (tile.kind === 'void' && !tile.spaceHabitat)) continue;
    const landing = {kind:'land',unit:unit.id} as const;
    if (!unit.shuttle && tile.owner === null && player.race !== 'lights' && player.balance.energy >= movementCost(landing,player.race)) actions.push(landing);
  }
  for (const tile of state.tiles) {
    const own = controlled(state, tile);
    const ownPresence = ownUnits.some(unit => unit.at === tile.id);
    const blocked = tile.kind !== 'home' && hasHostileShips(state, tile.id);
    if (tile.feature === 'nexus') {
      if (state.nexusOwner === state.current && !state.nexusPaid) actions.push({kind:'tribute',tile:tile.id});
      continue;
    }
    if (!blocked && !tile.suppressed && !player.harvested.includes(tile.id) && orbitalHarvestYield(state,tile) &&
        ownUnits.some(unit => unit.at === tile.id && canHarvestFrom(unit,tile))) {
      actions.push({ kind: 'harvest', tile: tile.id });
    }
    if (!blocked && ownPresence && tile.kind === 'void' && tile.owner === null &&
        tile.wormholeTo === undefined && tile.stationOwner === undefined) {
      actions.push({kind:'station',tile:tile.id});
    }
    if (!blocked && tile.stationOwner === state.current && technologies.includes('bastion') && !tile.tech.includes('bastion')) {
      actions.push({kind:'tech',tile:tile.id,card:'bastion'});
    }
    if (!blocked && tile.stationOwner === state.current && tile.stationLevel !== 2) actions.push({kind:'upgradeStation',tile:tile.id});
    if (!own || blocked) continue;
    const freePlot = freeSurfaceSite(surfaceSlots(tile)) !== -1;
    if (tile.kind !== 'home' && !tile.outpost) actions.push({ kind: 'outpost', tile: tile.id });
    if (!terraformBlocker(state,tile)) {
      actions.push({ kind: 'terraform', tile: tile.id });
    }
    const home = tile.kind === 'home';
    if (freePlot && (home || tile.outpost)) {
      for (const building of productionKinds) {
        if (!tile.production?.includes(building)) actions.push({kind:'buildProduction',tile:tile.id,building});
      }
    }
    const yard = tile.tech.includes('yard');
    if (freePlot && !home && tile.outpost && !tile.shipyard) actions.push({kind:'shipyard',tile:tile.id});
    if (freePlot && !home && tile.outpost && !tile.bunker) actions.push({kind:'bunker',tile:tile.id});
    if (home || yard || tile.shipyard) {
      if (ownUnits.filter(unit => unit.kind === 'rocket').length < rocketLimit) actions.push({ kind: 'rocket', tile: tile.id });
      if (troopCount(tile) < 3) {
        actions.push({ kind: 'troop', tile: tile.id });
        actions.push({ kind: 'troop', tile: tile.id, troop:'tank' }, { kind: 'troop', tile: tile.id, troop:'swarm' });
      }
    }
    if ((home || tile.shipyard) && ownUnits.filter(unit => unit.kind === 'ship' && !unit.leased).length < 3) {
      for (const shipClass of warshipKinds) actions.push({kind:'ship',tile:tile.id,...(shipClass === 'cruiser' ? {} : {shipClass})});
    }
    for (const card of technologies) {
      if (tile.tech.includes(card)) continue;
      if (card === 'refinery' && tile.kind !== 'gas') continue;
      if (card === 'yard' && (home || !tile.outpost)) continue;
      actions.push({ kind: 'tech', tile: tile.id, card });
    }
  }
  if (showUnaffordableConstruction) return actions;
  return actions.filter(action => {
    const cost = price(state, action);
    return !cost || affordable(player, cost);
  });
}

function sameAction(one: object, other: object) {
  const entries = Object.entries(one);
  const otherEntries = Object.entries(other);
  return entries.length === otherEntries.length && entries.every(([key, value]) =>
    otherEntries.some(([otherKey, otherValue]) => otherKey === key && otherValue === value));
}

export function beginAction(state: CampaignState, action: Action, site?: number): boolean {
  if (!available(state).some(option => sameAction(option, action))) return false;
  const building = surfaceBuilding(action);
  if (building && 'tile' in action) {
    const tile = state.tiles[action.tile];
    const slots = surfaceSlots(tile);
    const destination = building === 'outpost' ? 0 : site ?? freeSurfaceSite(slots);
    if ((building === 'outpost' ? site !== undefined && site !== 0 : destination < 1) || slots[destination] !== null) return false;
    if (!affordable(active(state),price(state,action,destination)!)) return false;
    const sites = (tile.buildingSites ??= {});
    for (const [index,existing] of slots.entries()) if (existing && existing !== 'headquarters') sites[existing] = index;
    sites[building] = destination;
    site = destination;
  }
  if (action.kind === 'invade' && action.order) spendCard(state, 'evacuate');
  resolve(state, action, site);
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

export function buyFleetMove(state: CampaignState, unitId: number): boolean {
  const player = active(state);
  const unit = findUnit(state,unitId);
  if (state.winner !== null || state.offer || state.discarding || state.portalTransit || player.passed ||
      !unit || unit.owner !== state.current || unit.commissioning || player.balance.culture < fleetMoveCulture) return false;
  player.balance.culture -= fleetMoveCulture;
  player.fleetMovesBought = (player.fleetMovesBought ?? 0) + 1;
  unit.moves++;
  const destination = unit.kind === 'rocket' ? 'Flottenkonto' : vesselName(unit) + ' #' + unit.id;
  growLog(state,player.name + ' kauft einen Flottenzug für ' + destination + ' · −' + fleetMoveCulture + ' Kultur');
  return true;
}

export function playReserve(state: CampaignState, rocketId: number): boolean {
  const rocket = findUnit(state,rocketId);
  if (state.winner !== null || state.offer || state.portalTransit || active(state).passed || !rocket || rocket.owner !== state.current ||
      rocket.kind !== 'rocket' || rocket.commissioning || rocket.moves >= roundMoves(rocket) || !spendCard(state,'reserve')) return false;
  rocket.moves++;
  growLog(state, active(state).name + ' nutzt ein Manövertriebwerk für Forschungsschiff #' + rocket.id);
  if (state.discarding && active(state).hand.length <= handLimit) finish(state);
  return true;
}

export function playMarketCredit(state: CampaignState): boolean {
  if (state.winner !== null || state.offer || state.portalTransit || active(state).passed || !spendCard(state,'pact')) return false;
  active(state).balance.money++;
  growLog(state, active(state).name + ' löst die Marktprämie ein · +1 Geld');
  if (state.discarding && active(state).hand.length <= handLimit) finish(state);
  return true;
}

export function exchangeCard(state: CampaignState, index: number): boolean {
  const player = active(state);
  const card = player.hand[index];
  if (state.winner !== null || state.offer || state.portalTransit || player.passed || !Number.isInteger(index) || !card) return false;
  state.discard.push(...player.hand.splice(index,1));
  const resource = cards[card].exchange;
  player.balance[resource]++;
  growLog(state,player.name + ' tauscht „' + cards[card].name + '“ · +1 ' + resourceNames[resource]);
  if (state.discarding && player.hand.length <= handLimit) finish(state);
  return true;
}

function isTechnology(card: Card) { return cards[card].kind === 'tech'; }

function availableResearchCards(state: CampaignState) {
  return state.deck.filter(isTechnology).length + state.discard.filter(isTechnology).length;
}

function drawResearch(state: CampaignState): Card[] {
  if (state.deck.filter(isTechnology).length < 3) {
    state.deck.push(...shuffled(state,state.discard.filter(isTechnology)));
    state.discard = state.discard.filter(card => !isTechnology(card));
  }
  const technologies = state.deck.filter(isTechnology);
  const choices = [...new Set(technologies)].slice(0,3);
  for (const card of choices) technologies.splice(technologies.indexOf(card),1);
  choices.push(...technologies.slice(0,3 - choices.length));
  for (const card of choices) state.deck.splice(state.deck.indexOf(card),1);
  return choices;
}

function drawOffer(state: CampaignState): Card[] {
  if (state.deck.length < 2 && state.discard.length) {
    state.deck.push(...shuffled(state, state.discard));
    state.discard = [];
  }
  return state.deck.splice(0, 2);
}

export function chooseCard(state: CampaignState, index: number | null, replaceIndex?: number) {
  const offer = state.offer;
  if (!offer) return false;
  if (index !== null) {
    const hand = active(state).hand;
    if (!Number.isInteger(index) || !offer.cards[index]) return false;
    if (hand.length >= handLimit && replaceIndex !== undefined) {
      if (!Number.isInteger(replaceIndex) || !hand[replaceIndex]) return false;
      state.discard.push(...hand.splice(replaceIndex, 1));
    }
    hand.push(offer.cards[index]);
    growLog(state, active(state).name + ' nimmt „' + cards[offer.cards[index]].name + '“.');
  }
  state.discard.push(...offer.cards.filter((_, i) => i !== index));
  delete state.offer;
  // A copied flight that already opened a reward in a legacy save has already paid for its bonus turn.
  if (!offer.bonus) finish(state);
  return true;
}

export function rewardCardActions(state: CampaignState, index: number): RewardCardAction[] {
  const offer = state.offer;
  const card = offer?.cards[index];
  if (!offer || !card || state.winner !== null || state.discarding || state.portalTransit || active(state).passed) return [];
  if (card === 'pact') return [{kind:'pact'}];
  if (card === 'reserve') {
    return state.units.filter(unit => unit.owner === state.current && unit.kind === 'rocket' &&
      !unit.commissioning && unit.moves < roundMoves(unit)).map(unit => ({kind:'reserve',unit:unit.id}));
  }
  if (offer.bonus) return [];
  // Preview normal card actions before closing the original offer or touching the live hand.
  const players = [...state.players];
  players[state.current] = {...active(state),hand:[card,...active(state).hand]};
  return available({...state,players,offer:undefined}).flatMap<RewardCardAction>(action => {
    if (action.kind === 'tech' && action.card === card) return [action];
    if (card === 'evacuate' && action.kind === 'invade' && action.order) return [{...action,order:true as const}];
    return [];
  });
}

export function useRewardCard(state: CampaignState, index: number, action: RewardCardAction): boolean {
  const offer = state.offer;
  const card = offer?.cards[index];
  if (!offer || !card || state.winner !== null || state.discarding || state.portalTransit || active(state).passed ||
      (action.kind !== 'exchange' && !rewardCardActions(state,index).some(option => sameAction(option,action)))) return false;
  delete state.offer;
  state.discard.push(...offer.cards.filter((_,position) => index !== position));
  active(state).hand.unshift(card);
  if (action.kind === 'tech' || action.kind === 'invade') return beginAction(state,action);
  const used = action.kind === 'exchange' ? exchangeCard(state,0) :
    action.kind === 'pact' ? playMarketCredit(state) : playReserve(state,action.unit);
  if (used && !offer.bonus) finish(state);
  return used;
}

function harvestOrbit(state: CampaignState, tile: Tile) {
  const player = active(state);
  const resource = income(tile);
  const count = orbitalHarvestYield(state,tile);
  if (!count || !resource || tile.suppressed || player.harvested.includes(tile.id)) return '';
  player.balance[resource] += count;
  player.harvested.push(tile.id);
  return ' · +' + count + ' ' + resourceNames[resource];
}

function changeOwner(state: CampaignState, tile: Tile) {
  if (tile.owner !== null) {
    state.discard.push(...tile.tech);
    state.captures++;
    if (isColony(tile)) state.colonyCaptures++;
  }
  tile.tech = [];
  tile.owner = state.current;
  delete tile.suppressed;
  delete tile.bombardmentDamage;
  const race = active(state).race;
  if (race && isColony(tile) && !tile.spaceHabitat) tile.terraformArt = races[race].art;
  checkImperatorHoldings(state);
}

function checkImperatorHoldings(state: CampaignState) {
  const title = state.imperator;
  if (title && colonies(state, title.player).length < coronationWorlds) {
    growLog(state, state.players[title.player].name + ' verliert den Imperator-Titel.');
    state.imperator = null;
    state.dethronements++;
  }
}

function orbitCombat(state: CampaignState, ship: Unit, target: Tile, strength: BattleStrength, attackers = orbitAttackers(state,ship)) {
  for (const support of attackers.slice(1)) support.moves--;
  const enemies = orbitalDefenders(state,target.id,ship.owner);
  const station = target.stationOwner !== undefined && canAttack(state,ship.owner,target.stationOwner);
  const defender = station ? target.stationOwner! : enemies[0].owner;
  const defenders = [...new Set([defender,...enemies.map(unit => unit.owner)])];
  const attackKinds = attackers.map(unit => unit.shipClass ?? 'cruiser');
  const defenseKinds: (WarshipClass | undefined)[] = enemies.map(unit => unit.shipClass ?? 'cruiser');
  const defenseBoosts = enemies.map((unit,index) => Number(station && unit.owner === target.stationOwner && defenseKinds[index] === 'cruiser'));
  if (station) defenseKinds.push(undefined);
  const {attack,defense} = rollPairedCombat(state,attackKinds,defenseKinds,strength,
    (first,second) => warshipClasses[first].beats === second,defenseBoosts);
  const stationDie = station ? defense.find(die => die.index === enemies.length) : undefined;
  const firstHit = defense.find(die => die.lost);
  const destroyedStation = !!(stationDie && firstHit);
  if (stationDie && firstHit) {
    if (!stationDie.lost) {
      delete firstHit.lost;
      stationDie.lost = true;
    }
    delete target.stationOwner;
    delete target.stationLevel;
    state.discard.push(...target.tech);
    target.tech = [];
  }
  const defendingLosses = defense.filter(die => die.lost && die.index < enemies.length).map(die => enemies[die.index]);
  const attackingLosses = attack.filter(die => die.lost).map(die => attackers[die.index]);
  const destroyed = new Set([...attackingLosses,...defendingLosses]);
  state.units = state.units.filter(unit => !destroyed.has(unit));
  const survivors = attackers.filter(unit => !destroyed.has(unit));
  const advance = survivors.length > 0 && defendingLosses.length === enemies.length && (!station || destroyedStation);
  if (advance) for (const unit of survivors) unit.at = target.id;
  return {
    advance,
    note: recordBattle(state,{
      ...pairedBattleReport(attack,defense),kind:'orbit',tile:target.id,attacker:ship.owner,defender,
      ...(defenders.length > 1 ? {defenders} : {}),
      attackBonus:strength.attackBonus,defenseBonus:strength.defenseBonus,
      ...(strength.debrisPenalty ? {debrisPenalty:strength.debrisPenalty} : {}),
      preventedAttackerLosses:0,preventedDefenderLosses:0,
      ...(defenseBoosts.some(Boolean) || [...attack,...defense].some(die => die.counter) ? {shipBonuses:true as const} : {})
    }) + (destroyedStation ? ' · Raumstation zerstört' : '')
  };
}

function groundCombat(state: CampaignState, attackers: Unit[], tile: Tile, strength: BattleStrength) {
  const unit = attackers[0];
  const defenders = troopKinds.flatMap(kind => Array<TroopKind>(troopCount(tile,kind)).fill(kind));
  const troops = attackers.flatMap(carrier => carrier.embarked!.map((kind,index) => ({carrier,kind,index})));
  const {attack,defense} = rollPairedCombat(state,troops.map(troop => troop.kind),defenders,strength,troopAdvantage);
  const blocked = tile.bunker ? defense.find(die => die.lost) : undefined;
  if (blocked) delete blocked.lost;
  for (const die of defense) if (die.lost) adjustTroop(tile,defenders[die.index],-1);
  for (const die of attack.filter(die => die.lost).sort((a,b) => b.index - a.index)) {
    const {carrier,index} = troops[die.index];
    carrier.embarked!.splice(index,1);
    if (!carrier.embarked!.length) delete carrier.embarked;
  }
  const survivors = attackers.filter(carrier => carrier.embarked?.length);
  return {
    advance: survivors.length > 0 && troopCount(tile) === 0,
    survivors,
    note: recordBattle(state,{
      ...pairedBattleReport(attack,defense),kind:'ground',tile:tile.id,attacker:unit.owner,defender:groundOwner(state,tile)!,
      attackBonus:strength.attackBonus,defenseBonus:strength.defenseBonus,
      ...(strength.debrisPenalty ? {debrisPenalty:1} : {}),
      preventedAttackerLosses:0,preventedDefenderLosses:Number(!!blocked)
    })
  };
}

const bombardTargets = {
  suppress:'Produktion lahmlegen', terraform:'Terraforming', outpost:'Außenposten', shipyard:'Werft', bunker:'Bunker',
  surface:'Oberfläche verwüsten', destroy:'Planet zerstören'
};
type BombardTarget = Extract<Action,{kind:'bombard'}>['target'];

function productionTarget(target: BombardTarget) {
  return target.startsWith('production:') ? target.slice('production:'.length) as ProductionBuilding : undefined;
}

function bombardName(target: BombardTarget) {
  const building = productionTarget(target);
  if (building) return productionBuildings[building].name;
  return target in bombardTargets ? bombardTargets[target as keyof typeof bombardTargets] : cards[target as Card].name;
}

function destroyPlanet(state: CampaignState, tile: Tile) {
  state.discard.push(...tile.tech);
  Object.assign(tile,{
    kind:'void', name:'Planetentrümmer', art:-1, owner:null, troops:0, outpost:false,
    tech:[], terraforming:0, terraformPending:false, planetDebris:true
  });
  delete tile.specialists;
  delete tile.shipyard;
  delete tile.bunker;
  delete tile.production;
  delete tile.buildingSites;
  delete tile.terraformArt;
  delete tile.terraformLimit;
  delete tile.suppressed;
  delete tile.bombardmentDamage;
  checkImperatorHoldings(state);
}

function collectDiscovery(state: CampaignState, tile: Tile) {
  // Undiscovered ruins in older saves receive their find on the first visit.
  let find = tile.discoveryFind ?? findKinds[Math.floor(random(state) * findKinds.length)];
  const ships = find === 'rocket' || find === 'shuttle';
  if (ships && state.units.filter(unit => unit.owner === state.current && unit.kind === 'rocket').length >= rocketLimit) {
    find = 'metal';
  }
  if (find === 'rocket' || find === 'shuttle') {
    const unit = addUnit(state,state.current,tile.id,'rocket',0);
    if (find === 'shuttle') unit.shuttle = true;
  } else {
    active(state).balance[find] += 2;
  }
  tile.discoveryFind = find;
  return discoveryFinds[find];
}

function resolve(state: CampaignState, action: Action, site?: number) {
  const player = active(state);
  const tileId = actionTile(state, action);
  const tile = tileId === undefined ? undefined : state.tiles[tileId];
  let message = '';
  let reward: Reward | undefined;
  const strength = battleStrength(state,action);
  const landingParty = action.kind === 'invade' ? groundAttackers(state,findUnit(state,action.unit)!) :
    action.kind === 'academyAssault' ? [findUnit(state,action.unit)!] : [];
  player.balance.energy -= movementCost(action,player.race);
  if ('unit' in action) spendFleetMove(state,findUnit(state,action.unit)!);
  if (action.kind === 'tribute') {
    player.balance.money -= stationTribute;
    state.nexusPaid = true;
    const fleet = state.units.filter(unit => unit.leased);
    if (fleet.length) {
      for (const ship of fleet) ship.owner = state.current;
    } else {
      for (let i = 0; i < 2; i++) {
        state.units.push({id:state.nextId++,owner:state.current,at:action.tile,kind:'ship',moves:1,leased:true});
      }
    }
    message = 'zahlt Tribut und übernimmt die Stationsflotte';
  } else if (action.kind === 'decree') {
    const law = civicLaws[action.law];
    player.balance.culture -= civicLawCost(player,action.law);
    (player.laws ??= []).push(action.law);
    const level = civicLawLevel(player,action.law);
    message = level === 1 ? 'erlässt „' + law.name + '“'
      : 'baut „' + law.name + '“ auf Stufe ' + level + ' aus';
  } else if (action.kind === 'research') {
    player.balance.culture -= researchCost(player.race);
    reward = 'research';
    message = 'startet eine Technologieforschung';
  } else if (action.kind === 'fleetAcademy') {
    player.balance.culture -= fleetAcademyCost;
    player.fleetAcademy = true;
    message = 'erforscht die Flottenakademie';
  } else if (action.kind === 'buy' || action.kind === 'sell') {
    const quantity = action.quantity;
    const money = marketMoneyChange(state,action);
    player.balance[action.resource] += action.kind === 'buy' ? quantity : -quantity;
    player.balance.money += money;
    if (action.kind === 'sell') player.marketBonusUsed = true;
    if (action.kind === 'buy') player.marketDiscountUsed = true;
    const demand = (state.marketDemand ??= {});
    demand[action.resource] = Math.min(8,Math.max(-2,(demand[action.resource] ?? 0) + (action.kind === 'buy' ? 1 : -1)));
    message = (action.kind === 'buy' ? 'kauft ' : 'verkauft ') + quantity + ' ' + resourceNames[action.resource] +
      ' für ' + Math.abs(money) + ' Geld';
  } else if (action.kind === 'fly') {
    const unit = findUnit(state, action.unit)!;
    const origin = state.tiles[unit.at];
    const target = state.tiles[action.to];
    const battle = strength ? orbitCombat(state,unit,target,strength) : undefined;
    if (battle && !battle.advance) {
      message = 'kommt im Orbit bei ' + target.name + ' nicht durch' + battle.note;
    } else {
      if (action.carry) embark(unit,origin,action.troop ?? 'infantry');
      if (!battle) unit.at = target.id;
      if (!target.visited) reward = 'discovery';
      target.visited = target.revealed = true;
      if (target.wormholeTo !== undefined) {
        message = 'erreicht das Portal in Sektor (' + target.q + ', ' + target.r + ')';
        if (battle) message += battle.note;
        if (state.units.includes(unit)) {
          state.portalTransit = {action,entrance:target.id,discovered:reward === 'discovery'};
          const exits = portalExits(state);
          if (exits.some(exit => !exit.blocked)) {
            growLog(state,player.name + ' ' + message);
            if (exits.length === 1) {
              const entranceBattle = battle ? state.lastBattle : undefined;
              choosePortalExit(state,exits[0].tile.id);
              if (entranceBattle && state.lastBattle && state.lastBattle !== entranceBattle) {
                state.lastBattle.preceding = entranceBattle;
              }
            }
            return;
          }
          delete state.portalTransit;
          message += ' · Alle Ausgänge sind blockiert.';
        }
      } else {
        message = (battle ? 'sichert den Orbit von ' : 'erreicht ') + target.name;
        if (battle) message += battle.note;
      }
      if (reward && target.feature === 'pulsar') {
        player.balance.energy += 2;
        message += ' · +2 Energie vom Pulsar';
      } else if (reward && target.feature === 'nebula') {
        player.balance.money += 2;
        message += ' · +2 Geld aus dem Nebel';
      } else if (reward && target.feature === 'ruins') {
        message += ' · Fund: ' + collectDiscovery(state,target);
      }
      if (reward) message += scoutDiscoveryBonus(state,unit);
      if (unit.kind === 'rocket' && (target.kind === 'gas' || target.feature === 'dwarf')) message += harvestOrbit(state,target);
    }
  } else if (action.kind === 'load') {
    const unit = findUnit(state,action.unit)!;
    const kind = action.troop ?? 'infantry';
    embark(unit,tile!,kind);
    message = 'lädt ' + troopNames[kind] + ' auf ' + vesselName(unit) + ' #' + unit.id;
  } else if (action.kind === 'land' || action.kind === 'invade' || action.kind === 'unload' || action.kind === 'academyAssault') {
    const unit = findUnit(state, action.unit)!;
    const destination = tile!;
    if (action.kind === 'academyAssault') {
      unit.at = destination.id;
      player.fleetAcademyUsed = true;
      if (!destination.visited) reward = 'discovery';
      destination.visited = true;
    }
    if (action.kind === 'unload') {
      const kind = action.troop ?? 'infantry';
      unit.embarked!.splice(unit.embarked!.indexOf(kind),1);
      if (!unit.embarked!.length) delete unit.embarked;
      adjustTroop(destination,kind,1);
      message = 'verstärkt ' + destination.name;
    } else {
      for (const support of landingParty.slice(1)) spendFleetMove(state,support);
      const battle = strength ? groundCombat(state,landingParty,destination,strength) : undefined;
      if (battle && !battle.advance) {
        message = 'kommt bei der Landung auf ' + destination.name + ' nicht durch' + battle.note;
      } else {
        const invasion = action.kind !== 'land';
        const hostile = invasion && groundOwner(state,destination) !== null;
        if (destination.feature === 'nexus') {
          neutralizeStationFleet(state);
          state.nexusOwner = state.current;
          delete state.nexusPaid;
          if (hostile) state.captures++;
        } else changeOwner(state, destination);
        destination.troops = 0;
        delete destination.specialists;
        for (const carrier of battle?.survivors ?? landingParty) landTroops(carrier,destination);
        const verb = invasion ? 'erobert ' : destination.kind === 'gas' ? 'errichtet eine Gasstation bei ' : 'besiedelt ';
        message = verb + destination.name;
        if (action.kind === 'land') {
          state.units = state.units.filter(ship => ship.id !== unit.id);
          message += ' · Forschungsschiff verbraucht';
        }
        if (battle) message += battle.note;
        if (hostile && !player.conquestRewarded) {
          player.conquestRewarded = true;
          reward = 'conquest';
        }
      }
    }
  } else if (action.kind === 'harvest' && tile) {
    message = 'fördert auf ' + tile.name + harvestOrbit(state,tile);
  } else if (action.kind === 'mine' && tile) {
    player.balance.metal += 3;
    tile.kind = 'void';
    tile.name = 'Asteroidentrümmer';
    tile.asteroidDebris = true;
    message = 'baut ein Asteroidenfeld ab · +3 Metall';
  } else if (action.kind === 'bombard' && tile) {
    const name = tile.name;
    if (action.target === 'suppress') {
      tile.suppressed = true;
    } else if (action.target === 'destroy') {
      destroyPlanet(state,tile);
    } else if (action.target === 'terraform') {
      tile.terraforming = Math.max(0,tile.terraforming - 1);
      if (!isColony(tile)) delete tile.terraformArt;
      tile.terraformPending = false;
      checkImperatorHoldings(state);
    } else if (action.target === 'outpost') {
      tile.outpost = false;
      tile.terraformPending = false;
    } else if (action.target === 'shipyard' || action.target === 'bunker') {
      delete tile[action.target];
    } else if (action.target !== 'surface') {
      const building = productionTarget(action.target);
      if (building) {
        tile.production = tile.production?.filter(existing => existing !== building);
      } else {
        const card = action.target as Card;
        tile.tech.splice(tile.tech.indexOf(card),1);
        state.discard.push(card);
      }
    }
    if (action.target !== 'suppress' && action.target !== 'destroy') tile.bombardmentDamage = true;
    message = action.target === 'destroy' ? 'zerstört ' + name + ' · Planetentrümmer bleiben zurück'
      : 'bombardiert ' + name + (action.target === 'suppress' ? ' · Produktion lahmgelegt'
        : action.target === 'surface' ? ' · Oberfläche verwüstet' : ' · ' + bombardName(action.target) + ' getroffen');
  } else if (tile) {
    const cost = price(state, action, site)!;
    for (const resource of resources) player.balance[resource] -= cost[resource] ?? 0;
    if (action.kind === 'outpost') {
      tile.outpost = true;
      if (!player.engineerUsed) reward = 'outpost';
      player.engineerUsed = true;
      message = 'baut einen Außenposten auf ' + tile.name;
    } else if (action.kind === 'terraform') {
      tile.terraformPending = true;
      message = tile.spaceHabitat ? 'startet den Ausbau des Raumhabitats bei (' + tile.q + ', ' + tile.r + ')'
        : 'startet Terraforming auf ' + tile.name;
    } else if (action.kind === 'habitat') {
      player.habitatsFounded = habitatsFounded(state) + 1;
      tile.spaceHabitat = true;
      tile.owner = state.current;
      tile.outpost = true;
      tile.name = 'Raumhabitat';
      state.units = state.units.filter(unit => unit.id !== action.unit);
      message = 'gründet ein Raumhabitat bei (' + tile.q + ', ' + tile.r + ') · Forschungsschiff verbraucht';
    } else if (action.kind === 'tech') {
      player.hand.splice(player.hand.indexOf(action.card), 1);
      tile.tech.push(action.card);
      const location = tile.stationOwner === undefined ? 'auf ' + tile.name : 'in der Raumstation (' + tile.q + ', ' + tile.r + ')';
      message = 'installiert „' + cards[action.card].name + '“ ' + location;
    } else if (action.kind === 'buildProduction') {
      (tile.production ??= []).push(action.building);
      message = 'baut „' + productionBuildings[action.building].name + '“ auf ' + tile.name;
    } else if (action.kind === 'troop') {
      adjustTroop(tile,action.troop ?? 'infantry',1);
      message = 'rekrutiert ' + troopNames[action.troop ?? 'infantry'] + ' auf ' + tile.name;
    } else if (action.kind === 'shipyard' || action.kind === 'bunker') {
      tile[action.kind] = true;
      message = 'baut ' + (action.kind === 'shipyard' ? 'eine Werft' : 'einen Bunker') + ' auf ' + tile.name;
    } else if (action.kind === 'station') {
      tile.stationOwner = state.current;
      message = 'baut eine Raumstation bei (' + tile.q + ', ' + tile.r + ')';
    } else if (action.kind === 'upgradeStation') {
      tile.stationLevel = 2;
      message = 'baut die Raumstation bei (' + tile.q + ', ' + tile.r + ') auf Stufe 2 aus';
    } else if (action.kind === 'rocket' || action.kind === 'ship') {
      addUnit(state,state.current,tile.id,action.kind,0,action.kind === 'ship' ? action.shipClass : undefined);
      message = 'baut ' + (action.kind === 'ship' ? 'einen ' + warshipClasses[action.shipClass ?? 'cruiser'].name : 'ein Forschungsschiff') + ' auf ' + tile.name;
    }
  }
  completeAction(state,action,message,reward);
}

function scoutDiscoveryBonus(state: CampaignState, unit: Unit) {
  const player = active(state);
  if (unit.kind !== 'rocket' || player.race !== 'avians' || player.scoutBonusUsed) return '';
  player.scoutBonusUsed = true;
  player.balance.energy++;
  return ' · +1 Energie durch Späherflug';
}

function completeAction(state: CampaignState, action: Action, message: string, reward?: Reward) {
  growLog(state, active(state).name + ' ' + message);
  const selection = reward === 'research' ? drawResearch(state) : reward ? drawOffer(state) : [];
  if (reward && selection.length) state.offer = { cards: selection, action, reward };
  else if (action.kind !== 'buy' && action.kind !== 'sell' && action.kind !== 'tribute') finish(state);
}

function isPresent(state: CampaignState, index: number) {
  return state.tiles.some(tile => tile.owner === index) || state.units.some(unit => unit.owner === index);
}

function completeTerraforming(state: CampaignState) {
  for (const tile of state.tiles) {
    if (!tile.terraformPending || isBlockaded(state, tile)) continue;
    tile.terraformPending = false;
    tile.terraforming++;
    const race = tile.owner === null ? undefined : state.players[tile.owner].race;
    if (race && isColony(tile) && !tile.spaceHabitat) tile.terraformArt = races[race].art;
    state.terraformStages++;
    growLog(state,tile.name + (tile.spaceHabitat ? ' erreicht Ausbaustufe ' + tile.terraforming + '.'
      : isColony(tile) ? ' ist jetzt vollständig terraformiert.' : ' erreicht Terraforming-Stufe ' + tile.terraforming + '.'));
  }
}

function decideEmpire(state: CampaignState) {
  if (state.imperator) {
    const { player, since } = state.imperator;
    const { held, active } = imperialControl(state, player);
    const holdsCenter = state.nexusOwner === player;
    state.blockedVictory ||= holdsCenter && held >= victoryWorlds && active < victoryWorlds;
    if (state.round > since && holdsCenter && active >= victoryWorlds) {
      state.winner = player;
      growLog(state, state.players[player].name + ' regiert die Galaxis mit der Zentralstation und ' + active + ' terraformierten Welten.');
      return;
    }
    if (state.round - since < reignRounds) return;
    state.players[player].timedOutWorlds = colonies(state, player).map(tile => tile.id);
    state.imperator = null;
    state.reignTimeouts++;
    growLog(state, 'Die Amtsfrist von ' + state.players[player].name + ' endet. Der Thron ist frei.');
  }
  // Stable sorting preserves the next round's turn order when colony counts tie.
  const candidates = state.players.map((_, i) => (state.round + i) % state.players.length)
    .map(player => ({ player, worlds: colonies(state, player) }))
    .filter(({ player, worlds }) => worlds.length >= coronationWorlds && !needsNewWorld(state.players[player], worlds))
    .sort((a,b) => b.worlds.length - a.worlds.length);
  if (candidates.length) {
    const player = candidates[0].player;
    state.players[player].timedOutWorlds = undefined;
    state.imperator = { player, since: state.round };
    state.coronations++;
    growLog(state, state.players[player].name + ' wird Imperator und hat ' + reignRounds + ' Runden Zeit.');
  }
}

export type RoundIncomeSource = { resource: Resource; amount: number; label: string; location?: string };

function payRoundIncome(player: Player, source: RoundIncomeSource, sources?: RoundIncomeSource[]) {
  player.balance[source.resource] += source.amount;
  sources?.push(source);
}

function collectPlanetIncome(state: CampaignState, breakdown?: RoundIncomeSource[][]) {
  for (const [index, player] of state.players.entries()) {
    for (const tile of state.tiles) {
      if (tile.owner !== index || tile.suppressed || isBlockaded(state,tile)) continue;
      const sources = breakdown?.[index];
      const location = tile.spaceHabitat && tile.kind !== 'home' ? tile.name + ' (' + tile.q + ', ' + tile.r + ')' : tile.name;
      const outpost = outpostIncome(tile);
      if (outpost) {
        const {resource,amount,terraformBonus,label} = outpost;
        payRoundIncome(player,{resource,amount,label,location},sources);
        if (terraformBonus > 0) {
          payRoundIncome(player,{resource,amount:terraformBonus,label:'Terraforming',location},sources);
        }
        if (tile.kind === 'gas' && tile.tech.includes('refinery')) {
          payRoundIncome(player,{resource:'energy',amount:1,label:cards.refinery.name,location},sources);
        }
      }
      if (tile.spaceHabitat) {
        payRoundIncome(player,{resource:'money',amount:1,label:tile.kind === 'home' ? 'Heimathabitat' : 'Raumhabitat',
          location:tile.kind === 'home' ? location : '(' + tile.q + ', ' + tile.r + ')'},sources);
      }
      for (const building of tile.production ?? []) {
        payRoundIncome(player,{resource:productionBuildings[building].resource,amount:productionYield(tile,building),
          label:productionBuildings[building].name,location},sources);
      }
    }
  }
}

function startRound(state: CampaignState, breakdown?: RoundIncomeSource[][]) {
  state.round++;
  state.turn = 0;
  for (const unit of state.units) {
    unit.moves = roundMoves(unit);
    delete unit.commissioning;
  }
  if (state.nexusPaid) {
    neutralizeStationFleet(state);
    delete state.nexusPaid;
    growLog(state,'Ohne neuen Tribut wird die Stationsflotte neutral.');
  }
  for (const [index, player] of state.players.entries()) {
    delete player.passed;
    delete player.marketBonusUsed;
    delete player.marketDiscountUsed;
    delete player.scoutBonusUsed;
    delete player.fleetMovesBought;
    delete player.fleetAcademyUsed;
    player.harvested = [];
    const sources = breakdown?.[index];
    for (const resource of resources) {
      payRoundIncome(player,{resource,amount:headquartersIncome[resource],label:'Grundversorgung',location:'Hauptquartier'},sources);
    }
    if (state.imperator?.player === index) payRoundIncome(player,{resource:'energy',amount:1,label:'Imperatorbonus'},sources);
    if (player.race === 'greys') payRoundIncome(player,{resource:'culture',amount:1,label:'Wissensnetz'},sources);
    if (player.race === 'rocks') payRoundIncome(player,{resource:'metal',amount:1,label:'Gesteinsverarbeitung'},sources);
    if (player.race === 'avians' && colonies(state,index).filter(tile => !isBlockaded(state,tile)).length >= 2) {
      payRoundIncome(player,{resource:'metal',amount:1,label:'Himmelsrouten'},sources);
      payRoundIncome(player,{resource:'culture',amount:1,label:'Himmelsrouten'},sources);
    }
    for (const law of new Set(player.laws)) {
      payRoundIncome(player,{resource:civicLaws[law].resource,amount:civicLawLevel(player,law),label:civicLaws[law].name},sources);
    }
  }
  growLog(state, 'Runde ' + state.round + ' beginnt.');
}

function settleRound(state: CampaignState, breakdown?: RoundIncomeSource[][]) {
  collectPlanetIncome(state,breakdown);
  completeTerraforming(state);
  for (const tile of state.tiles) if (tile.suppressed && !isBlockaded(state,tile)) delete tile.suppressed;
  decideEmpire(state);
  if (state.winner === null) startRound(state,breakdown);
}

export function roundIncomeDetails(state: CampaignState) {
  if (state.winner !== null) return undefined;
  const projection = structuredClone(state);
  const sources = state.players.map(() => [] as RoundIncomeSource[]);
  settleRound(projection,sources);
  return state.players.map(({ balance }, index) => {
    const after = projection.players[index].balance;
    return {
      totals: {
        energy: after.energy - balance.energy,
        metal: after.metal - balance.metal,
        culture: after.culture - balance.culture,
        money: after.money - balance.money
      },
      sources:sources[index]
    };
  });
}

export function roundIncomeForecast(state: CampaignState): Balance[] | undefined {
  return roundIncomeDetails(state)?.map(income => income.totals);
}

export function restoreCampaign(state: CampaignState & { pending?: { bonus: boolean } }) {
  if (state.pending?.bonus) {
    active(state).balance.culture += 2;
  }
  delete state.pending;
  if (state.lastBattle && !Array.isArray(state.lastBattle.attackDice)) delete state.lastBattle;
  if (state.offer) state.offer.reward ??= 'discovery';
  for (const player of state.players) {
    const home = state.tiles[player.home];
    if (player.race === 'lights') home.spaceHabitat = true;
    if (player.race) home.homeProductionBonus = races[player.race].homeProductionBonus;
  }
  for (const tile of state.tiles) {
    // Older saves marked fully terraformed gas giants with their colony artwork at stage two.
    if (tile.kind === 'gas' && tile.terraformLimit === undefined && tile.terraforming === 2 && tile.terraformArt !== undefined) tile.terraforming = 3;
  }
  if (!state.mapVersion) placeWormholes(state);
  if (state.mapVersion === 4) {
    // On this map, only mined asteroid fields became named empty sectors without a portal or feature.
    for (const tile of state.tiles) {
      if (tile.revealed && tile.kind === 'void' && tile.name === 'Leerer Sektor' &&
          !tile.feature && tile.wormholeTo === undefined) {
        tile.name = 'Asteroidentrümmer';
        tile.asteroidDebris = true;
      }
    }
  }
  for (const unit of state.units) {
    const legacy = unit as Unit & { used?: boolean; cargo?: boolean; troop?: Specialist };
    if (unit.moves === undefined) unit.moves = legacy.used ? 0 : roundMoves(unit);
    if (legacy.cargo) {
      const kind = legacy.troop ?? 'infantry';
      if (transportCapacity(unit) > 0) {
        unit.embarked ??= [kind];
      } else {
        const owner = state.players[unit.owner];
        const currentTile = state.tiles[unit.at];
        if (owner) adjustTroop(currentTile.owner === unit.owner ? currentTile : state.tiles[owner.home],kind,1);
      }
    }
    delete legacy.cargo;
    delete legacy.troop;
    delete legacy.used;
  }
  if (typeof state.reignTimeouts === 'number') return state;
  state.imperator = null;
  state.coronations = 0;
  state.dethronements = 0;
  state.reignTimeouts = 0;
  state.terraformStages = 0;
  state.colonyCaptures = 0;
  state.blockedVictory = false;
  for (const tile of state.tiles) {
    tile.terraforming = 0;
    tile.terraformPending = false;
    if (tile.home !== null) {
      if (tile.owner !== tile.home) {
        state.discard.push(...tile.tech);
        tile.tech = [];
        tile.troops = 1;
      }
      tile.owner = tile.home;
    }
  }
  for (const unit of state.units) {
    const home = state.tiles[unit.at].home;
    if (home !== null && unit.owner !== home) unit.at = state.players[unit.owner].home;
  }
  if (state.winner !== null) {
    state.winner = null;
    startRound(state);
    state.current = (state.round - 1) % state.players.length;
  }
  return state;
}

function finish(state: CampaignState) {
  if (active(state).hand.length > handLimit) {
    state.discarding = true;
    return;
  }
  delete state.discarding;
  state.turnsPlayed++;
  advanceTurn(state);
}

export function finishPlayerRound(state: CampaignState): boolean {
  if (state.winner !== null || state.offer || state.discarding || state.portalTransit || active(state).passed) return false;
  active(state).passed = true;
  growLog(state, active(state).name + ' ist für diese Runde fertig.');
  advanceTurn(state);
  return true;
}

function advanceTurn(state: CampaignState) {
  state.turn++;
  if (state.players.every((player,index) => player.passed || !isPresent(state,index))) {
    settleRound(state);
    if (state.winner === null) state.current = (state.round - 1) % state.players.length;
    return;
  }
  do {
    state.current = (state.current + 1) % state.players.length;
  } while (active(state).passed || !isPresent(state, state.current));
}

export function describeAction(state: CampaignState, action: Action): string {
  const position = actionTile(state, action);
  const tile = position === undefined ? undefined : state.tiles[position];
  const unit = 'unit' in action ? findUnit(state, action.unit) : undefined;
  switch (action.kind) {
    case 'fly': {
      const vessel = unit ? vesselName(unit) : 'Einheit';
      if (unit?.kind === 'ship' && hasHostileShips(state,action.to)) {
        return unit.at === action.to ? 'Orbit angreifen' : 'Orbit angreifen · ' + vessel + ' aus ' + state.tiles[unit.at].name;
      }
      if (action.viaWormhole) return 'Portal nutzen · ' + vessel;
      const origin = state.tiles[unit!.at];
      return vessel + ' aus ' + (origin.wormholeTo !== undefined ? 'Portal' : origin.name) +
        (action.carry ? ' mit ' + troopNames[action.troop ?? 'infantry'] : '');
    }
    case 'land': return tile?.kind === 'gas' ? 'Gasstation errichten' : 'Landen und besiedeln';
    case 'invade': return action.order ? 'Bodenangriff mit Landungsbefehl' :
      tile?.feature === 'nexus' ? 'Zentralstation einnehmen' : tile?.kind === 'gas' ? 'Gasstation einnehmen' : 'Bodenangriff starten';
    case 'load': return troopNames[action.troop ?? 'infantry'] + ' einladen';
    case 'unload': return troopNames[action.troop ?? 'infantry'] + ' absetzen';
    case 'harvest': return orbitalHarvestYield(state,tile!) + ' ' + resourceNames[income(tile!)!] + ' fördern';
    case 'outpost': return 'Außenposten bauen';
    case 'shipyard': return 'Werft bauen';
    case 'bunker': return 'Bunker bauen';
    case 'buildProduction': return productionBuildings[action.building].name + ' bauen';
    case 'decree': return civicLaws[action.law].name + ' · Stufe ' + (civicLawLevel(active(state),action.law) + 1);
    case 'research': return 'Technologien erforschen';
    case 'fleetAcademy': return 'Flottenakademie erforschen';
    case 'academyAssault': return tile?.feature === 'nexus' ? 'Anfliegen und Zentralstation einnehmen' : 'Anfliegen und Bodenangriff starten';
    case 'station': return 'Raumstation bauen';
    case 'upgradeStation': return 'Raumstation auf Stufe 2 ausbauen';
    case 'tribute': return 'Tribut für Stationsflotte zahlen';
    case 'mine': return 'Asteroiden abbauen · +3 Metall';
    case 'habitat': return 'Raumhabitat gründen';
    case 'bombard': return 'Bombardieren · ' + bombardName(action.target);
    case 'terraform': return (tile!.spaceHabitat ? 'Habitat ausbauen' : 'Terraforming') + ' · Stufe ' +
      Math.min(tile!.terraforming + 1,terraformRequirement(tile!)) +
      ' / ' + terraformRequirement(tile!);
    case 'rocket': return 'Forschungsschiff bauen';
    case 'ship': return warshipClasses[action.shipClass ?? 'cruiser'].name + ' bauen';
    case 'troop': return troopNames[action.troop ?? 'infantry'] + ' rekrutieren';
    case 'sell': return action.quantity + ' ' + resourceNames[action.resource] + ' verkaufen';
    case 'buy': return action.quantity + ' ' + resourceNames[action.resource] + ' kaufen';
    case 'tech': return cards[action.card].name + ' bauen';
  }
}
