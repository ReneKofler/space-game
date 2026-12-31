import { cardCopiesPerType, cardExchangeAmount, cardExchangeLabel, cardExchangeResources, cardIds, cards, planetKinds, resourceNames, resources } from './campaign-data.ts';
import type { Balance, Card, CardExchange, PlanetKind, Resource, StartCard } from './campaign-data.ts';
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
export type Unit = { id: number; owner: number; at: number; kind: keyof typeof unitMoves; moves: number; army?: number; embarked?: TroopKind[]; leased?: true; shipClass?: WarshipClass; commissioning?: true; mercenaryTurns?: number };
export const warshipLimits: Record<WarshipClass,number> = {fighter:4,cruiser:3,destroyer:1};
export const troopLimits: Record<TroopKind,number> = {infantry:4,swarm:3,tank:2};
export const productionBuildings = {
  bank: { name:'Bank', resource:'money', metal:2, money:1, culture:1 },
  plant: { name:'Kernkraftwerk', resource:'energy', metal:2, money:1, culture:1 },
  refinery: { name:'Metallraffinerie', resource:'metal', metal:2, money:1, culture:1 },
  university: { name:'Universität', resource:'culture', metal:2, money:1, culture:1 }
} as const;
export type ProductionBuilding = keyof typeof productionBuildings;
export type SurfaceBuilding = ProductionBuilding | 'headquarters' | 'outpost' | 'bunker';
export const surfaceBuildingNames: Record<SurfaceBuilding,string> = {
  bank:'Bank',plant:'Kernkraftwerk',refinery:'Metallraffinerie',university:'Universität',
  headquarters:'Hauptquartier',outpost:'Außenposten',bunker:'Bunker'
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
export const stationTribute = 4;
export const counterStrength = 3;
export const jammerPenalty = 2;
export const combatOrderStrength = 4;
export const defenderPositionStrength = 1;
export const combatOrders = {
  advance:{name:'Vorstoß',beats:'precision'},
  precision:{name:'Präzision',beats:'cover'},
  cover:{name:'Deckung',beats:'advance'}
} as const;
export type CombatOrder = keyof typeof combatOrders;
export const combatOrderKinds = Object.keys(combatOrders) as CombatOrder[];
export const dwarfCultureYield = 2;
export const sectorFeatures = {
  nexus:{name:'Galaktische Zentralstation',icon:'station'},
  pulsar:{name:'Pulsar',icon:'energy'},
  nebula:{name:'Nebel',icon:'orbit'},
  ruins:{name:'Entdeckung',icon:'star'},
  dwarf:{name:'Zwergplanet mit Zivilisation',icon:'culture'}
} as const;
export type SectorFeature = keyof typeof sectorFeatures;
export const discoveryFinds = {
  energy:'+2 Energie', metal:'+2 Metall', culture:'+2 Kultur', rocket:'Ein Forschungsschiff', fighter:'Ein Jäger'
} as const;
type DiscoveryFind = keyof typeof discoveryFinds;
const findKinds = Object.keys(discoveryFinds) as DiscoveryFind[];
export type Tile = {
  id: number; q: number; r: number; kind: PlanetKind; name: string; art: number;
  revealed: boolean; visited: boolean; owner: number | null; home: number | null;
  troops: number; outpost: boolean; tech: Card[];
  terraforming: number; terraformPending: boolean; terraformLimit?: number; wormholeTo?: number;
  specialists?: Partial<Record<Specialist, number>>; mercenaryInfantry?: number[]; shipyard?: true; bunker?: true; stationOwner?: number;
  production?: ProductionBuilding[];
  buildingSites?: Partial<Record<SurfaceBuilding | 'shipyard',number>>;
  terraformArt?: number;
  spaceHabitat?: true;
  homeProductionBonus?: Resource;
  feature?: SectorFeature;
  discoveryFind?: DiscoveryFind;
  suppressed?: true; stationLevel?: 2;
  bombardmentDamage?: true;
  bombardedBuilding?: ProductionBuilding;
  planetDebris?: true;
  asteroidDebris?: true;
  salvageCollected?: true;
  syntronenSiteUsed?: true;
};
export type Player = Seat & {
  home: number; balance: Balance;
  startCards: StartCard[]; engineerUsed: boolean; hand: Card[];
  handExchanges?: (CardExchange | undefined)[];
  harvested: number[]; passed?: true; timedOutWorlds?: number[]; conquestRewarded?: boolean; laws?: CivicLaw[];
  marketBonusUsed?: true;
  marketDiscountUsed?: true;
  marketOrders?: Partial<Record<MarketResource,{kind:'buy' | 'sell'; prices:number[]}>>;
  scoutBonusUsed?: true;
  broodDiscountUsed?: true;
  habitatsFounded?: number;
  fleetMovesBought?: number;
  fleetMoves?: {free:number;total:number};
  stationMovesGranted?: true;
  relayUsed?: true;
  biosphereUsed?: true;
  fleetAcademy?: true;
  fleetAcademyUsed?: true;
  jammerReady?: true;
  tradeRoutePurchases?: number;
};

export type Action =
  | { kind: 'fly'; unit: number; to: number; carry: boolean; viaWormhole?: true; relayFree?: true; troop?: Specialist }
  | { kind: 'land'; unit: number }
  | { kind: 'load' | 'unload'; unit: number; troop?: Specialist }
  | { kind: 'invade'; unit: number; order?: true }
  | { kind: 'harvest' | 'outpost' | 'terraform' | 'rocket' | 'shipyard' | 'bunker' | 'station' | 'upgradeStation'; tile: number }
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
  | { kind: 'biosphere'; from: Resource; to: Resource }
  | { kind: 'tech'; tile: number; card: Card };

export const rewardReasons = {
  discovery: 'Erster Besuch im Sektor',
  outpost: 'Dein erster Außenposten',
  conquest: 'Deine erste Eroberung',
  research: 'Technologieforschung'
} as const;
type Reward = keyof typeof rewardReasons;
type Offer = { cards: Card[]; exchanges?: (CardExchange | undefined)[]; action: Action; reward: Reward; bonus?: boolean; tile?: number };
export type RewardCardAction =
  | { kind: 'exchange' }
  | Extract<Action,{kind:'tech'}>
  | { kind: 'invade'; unit: number; order: true };
type PortalTransit = { action: Extract<Action,{kind:'fly'}>; entrance: number; discovered: boolean; entranceBattle?: true };
export type ActionCost = Pick<Balance,'metal' | 'money'> & Partial<Pick<Balance,'energy' | 'culture'>>;
export const handLimit = 7;
export const playerCounts = [2,3] as const;
export type PlayerCount = typeof playerCounts[number];
export function isPlayerCount(count: number): count is PlayerCount { return count === 2 || count === 3; }
export const reignRounds = 3;
export const coronationWorlds = 4;
export const victoryWorlds = 5;
export type CombatUnitKind = WarshipClass | TroopKind | 'station';
export const combatValues: Record<CombatUnitKind,number> = {
  fighter:2,cruiser:3,destroyer:4,infantry:2,swarm:3,tank:4,station:2
};
export type CombatUnit = { kind: CombatUnitKind; value: number; counter?: true; lost?: true };
export type BattleMatch = { attacker: number; defender: number };
export type BattleTactic = 'jammer' | 'evacuate';
export type BattlePlan = { matches: BattleMatch[]; tactic?: BattleTactic; attackOrder?: CombatOrder; defenseOrder?: CombatOrder };
export type BattleSetup = {
  kind: 'orbit' | 'ground'; tile: number; attacker: number; defenders: number[];
  attackUnits: CombatUnit[]; defenseUnits: CombatUnit[]; tactic?: BattleTactic; activeTactic?: BattleTactic;
};
export type BattleReport = {
  kind: 'orbit' | 'ground'; tile: number; attacker: number; defender: number;
  defenders?: number[];
  attackerLosses: number; defenderLosses: number;
  attackBonus: number; defenseBonus: number; preventedDefenderLosses: number; jammed?: true; landingOrder?: true;
  debrisPenalty?: 1;
  attackUnits: CombatUnit[]; defenseUnits: CombatUnit[]; matches: BattleMatch[];
  orders?: {attack: CombatOrder; defense: CombatOrder};
  preceding?: BattleReport;
};
export const battleKinds = ['orbit','ground'] as const;
export function battleTallies() {
  return {
    orbit: { attacker: 0, defender: 0, draw: 0 },
    ground: { attacker: 0, defender: 0, draw: 0 }
  };
}
type MarketResource = Exclude<Resource,'money'>;
export type StartRules = {
  disableRaceAbilities?: boolean;
  extraMilitary?: boolean;
  extraResources?: boolean;
  revealMap?: boolean;
  imperatorSeat?: number;
};
export const standardStartResources: Readonly<Balance> = {energy:4,metal:4,culture:2,money:4};
export const extraStartResources: Readonly<Balance> = {energy:8,metal:8,culture:4,money:8};
export type CampaignState = {
  players: Player[]; tiles: Tile[]; units: Unit[]; deck: Card[]; discard: Card[];
  revisedDeck?: true;
  expandedCardRoster?: true;
  mapVersion?: 2 | 3 | 4; round: number; turn: number; current: number; winner: number | null;
  imperator: { player: number; since: number; startingTitle?: true } | null;
  startRules?: StartRules;
  abilityTrial?: { seat: number; ability: 0 | 1 };
  rng: number; seed: number; nextId: number; offer?: Offer; discarding?: true; portalTransit?: PortalTransit;
  log: string[]; turnsPlayed: number; captures: number;
  lastCardExchange?: string;
  coronations: number; dethronements: number; reignTimeouts: number;
  terraformStages: number; colonyCaptures: number; blockedVictory: boolean;
  lastBattle?: BattleReport;
  battles?: ReturnType<typeof battleTallies>;
  marketDemand?: Partial<Record<MarketResource,number>>;
  nexusOwner?: number; nexusPaid?: true; stationFleetInitialized?: true;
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

function shuffled<T>(state: Pick<CampaignState,'rng'>, values: readonly T[]): T[] {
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
  if (unit.mercenaryTurns !== undefined) return 'Söldnerkreuzer · ' + unit.mercenaryTurns + ' Züge';
  return unit.kind === 'ship' ? warshipClasses[unit.shipClass ?? 'cruiser'].name : 'Forschungsschiff';
}

export function roundMoves(unit: Unit) { return unitMoves[unit.kind]; }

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

export function newCampaign(seats: Seat[], seed: number, rules: StartRules = {}): CampaignState {
  if (!isPlayerCount(seats.length)) throw new Error('Orbita wird zu zweit oder zu dritt gespielt.');
  const triangle = seats.length === 3;
  const radius = triangle ? 5 : 3;
  // Give each corner a second exit without extending the sides of the triangle.
  const rim = new Set(['5,-1','-4,5','-1,-4']);
  const state: CampaignState = {
    players: [], tiles: [], units: [], deck: [], discard: [], mapVersion: 4, revisedDeck:true, expandedCardRoster:true,
    round: 1, turn: 0, current: 0, winner: null, imperator: null, rng: seed >>> 0, seed: seed >>> 0,
    nextId: 1, log: ['Die Expedition beginnt.'], turnsPlayed: 0, captures: 0,
    coronations: 0, dethronements: 0, reignTimeouts: 0,
    terraformStages: 0, colonyCaptures: 0, blockedVictory: false
  };
  const { imperatorSeat,...options } = rules;
  const crownedSeat = imperatorSeat !== undefined && Number.isInteger(imperatorSeat) &&
    imperatorSeat >= 0 && imperatorSeat < seats.length ? imperatorSeat : undefined;
  state.startRules = {...options,imperatorSeat:crownedSeat};
  // Preserve the established map and discovery layout for old seeds despite the larger deck.
  for (let i=0; i<11; i++) random(state);
  const deckRoll = {rng:(state.seed ^ 0x85ebca6b) >>> 0};
  state.deck = shuffled(deckRoll,cardIds.flatMap(card => Array<Card>(cardCopiesPerType).fill(card)));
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
    Object.assign(tile, {kind:'home',name:seat.name,art:races[race].art,revealed:true,visited:true,owner:index,home:index,troops:1,shipyard:true});
    if (race === 'lights') tile.spaceHabitat = true;
    tile.homeProductionBonus = races[race].homeProductionBonus;
    const player: Player = {
      ...seat,race,home:tile.id,balance:{...(rules.extraResources ? extraStartResources : standardStartResources)},
      startCards:[],engineerUsed:false,hand:[],harvested:[]
    };
    state.players.push(player);
    addUnit(state, index, tile.id, 'rocket');
    addUnit(state, index, tile.id, 'rocket');
    if (rules.extraMilitary) {
      addUnit(state,index,tile.id,'ship',unitMoves.ship,'fighter');
      addUnit(state,index,tile.id,'ship',unitMoves.ship,'cruiser');
      tile.troops++;
      tile.specialists = {tank:1,swarm:1};
    }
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
    if (rules.revealMap) tile.revealed = true;
  }
  if (crownedSeat !== undefined) {
    state.imperator = {player:crownedSeat,since:0,startingTitle:true};
    state.coronations = 1;
    growLog(state,state.players[crownedSeat].name + ' beginnt als Imperator.');
  }
  initializeStationFleet(state,center);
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

export function playerTroops(state: CampaignState, owner: number) {
  const counts: Record<TroopKind,number> = {infantry:0,tank:0,swarm:0};
  for (const tile of state.tiles) {
    if (groundOwner(state,tile) !== owner) continue;
    for (const kind of troopKinds) counts[kind] += troopCount(tile,kind);
  }
  for (const unit of state.units) {
    if (unit.owner === owner) for (const troop of unit.embarked ?? []) counts[troop]++;
  }
  return counts;
}

export function shipCount(units: Unit[], kind: WarshipClass) {
  return units.filter(unit => unit.kind === 'ship' && !unit.leased && (unit.shipClass ?? 'cruiser') === kind).length;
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
  return unit.kind === 'ship' ? warshipClasses[unit.shipClass ?? 'cruiser'].transport : 0;
}

export type TransportAssignment = { ship: number; troops: readonly TroopKind[] };

export function canManageTransport(unit: Unit) {
  return unit.kind === 'ship' && !unit.commissioning && unit.mercenaryTurns === undefined;
}

export function transportGarrison(tile: Tile, kind: TroopKind) {
  return troopCount(tile,kind) - (kind === 'infantry' ? tile.mercenaryInfantry?.length ?? 0 : 0);
}

export function transferBlocker(state: CampaignState, tile: Tile) {
  if (state.winner !== null || state.offer || state.discarding || state.portalTransit || active(state).passed) {
    return 'Truppentransfer ist im nächsten freien Zug möglich.';
  }
  if (groundOwner(state,tile) !== state.current) return 'Für den Truppentransfer brauchst du eine eigene Garnison.';
  if (hasHostileShips(state,tile.id)) return 'Räume zuerst den feindlichen Orbit.';
}

export function transferTroops(state: CampaignState, tileId: number, assignments: readonly TransportAssignment[]) {
  const tile = state.tiles[tileId];
  if (!tile || transferBlocker(state,tile)) return false;
  const seen = new Set<number>();
  const changes: { unit: Unit; troops: readonly TroopKind[] }[] = [];
  const garrisonChange: Record<TroopKind,number> = {infantry:0,tank:0,swarm:0};
  for (const {ship,troops} of assignments) {
    const unit = findUnit(state,ship);
    if (!unit || unit.at !== tileId || unit.owner !== state.current || !canManageTransport(unit) ||
        seen.has(ship) || troops.length > transportCapacity(unit) || troops.some(kind => !troopKinds.includes(kind))) return false;
    seen.add(ship);
    const before = unit.embarked ?? [];
    if (troopKinds.every(kind => before.filter(troop => troop === kind).length === troops.filter(troop => troop === kind).length)) continue;
    for (const kind of before) garrisonChange[kind]++;
    for (const kind of troops) garrisonChange[kind]--;
    changes.push({unit,troops});
  }
  if (!changes.length || troopKinds.some(kind => transportGarrison(tile,kind) + garrisonChange[kind] < 0)) return false;
  for (const kind of troopKinds) {
    if (garrisonChange[kind]) adjustTroop(tile,kind,garrisonChange[kind]);
  }
  for (const {unit,troops} of changes) {
    if (troops.length) unit.embarked = [...troops];
    else delete unit.embarked;
  }
  growLog(state,active(state).name + ' verteilt Bodentrupps in ' + tile.name + ' neu.');
  finish(state);
  return true;
}

export function armyShips(state: CampaignState, unit: Unit): Unit[] {
  if (unit.army === undefined) return [unit];
  return state.units.filter(ship => ship.army === unit.army && ship.owner === unit.owner && ship.at === unit.at &&
    ship.kind === 'ship' && !ship.commissioning);
}

export function fleetManeuverCost(unit: Unit, ships: number) {
  return Math.max(1,unit.army === undefined ? ships : Math.ceil(ships / 2));
}

function tidyArmies(state: CampaignState) {
  const armies = new Map<number,Unit[]>();
  for (const ship of state.units) {
    if (ship.army === undefined) continue;
    if (ship.kind !== 'ship' || ship.commissioning || ship.owner === neutralFleet) {
      delete ship.army;
      continue;
    }
    const members = armies.get(ship.army) ?? [];
    members.push(ship);
    armies.set(ship.army,members);
  }
  for (const members of armies.values()) {
    const [leader] = members;
    if (members.length < 2 || members.some(ship => ship.at !== leader.at || ship.owner !== leader.owner)) {
      for (const ship of members) delete ship.army;
    }
  }
}

function canOrganizeArmy(state: CampaignState) {
  return state.winner === null && !state.offer && !state.discarding && !state.portalTransit && !active(state).passed;
}

export function formArmy(state: CampaignState, ids: readonly number[]) {
  if (!canOrganizeArmy(state) || ids.length < 2) return false;
  const selected = new Set(ids);
  const ships = state.units.filter(ship => selected.has(ship.id) && ship.owner === state.current &&
    ship.kind === 'ship' && !ship.commissioning);
  if (ships.length !== ids.length || ships.some(ship => ship.at !== ships[0].at)) return false;
  const sameArmy = ships[0].army;
  if (sameArmy !== undefined && ships.every(ship => ship.army === sameArmy) && armyShips(state,ships[0]).length === ships.length) return false;
  const id = state.nextId++;
  for (const ship of ships) ship.army = id;
  tidyArmies(state);
  return true;
}

export function disbandArmy(state: CampaignState, id: number) {
  if (!canOrganizeArmy(state)) return false;
  const ships = state.units.filter(ship => ship.army === id && ship.owner === state.current);
  if (!ships.length) return false;
  for (const ship of ships) delete ship.army;
  return true;
}

function embark(unit: Unit, tile: Tile, kind: TroopKind) {
  adjustTroop(tile,kind,-1);
  (unit.embarked ??= []).push(kind);
}

function landTroops(unit: Unit, tile: Tile) {
  for (const kind of unit.embarked ?? []) adjustTroop(tile,kind,1);
  if (unit.mercenaryTurns !== undefined && unit.embarked?.includes('infantry')) {
    (tile.mercenaryInfantry ??= []).push(unit.mercenaryTurns);
  }
  delete unit.embarked;
}

function neutralizeStationFleet(state: CampaignState) {
  let detached = false;
  for (const unit of state.units) {
    if (!unit.leased || unit.owner === neutralFleet) continue;
    landTroops(unit,state.tiles[state.players[unit.owner].home]);
    unit.owner = neutralFleet;
    if (unit.army !== undefined) {
      delete unit.army;
      detached = true;
    }
  }
  if (detached) tidyArmies(state);
}

function initializeStationFleet(state: CampaignState, center: Tile) {
  if (state.stationFleetInitialized) return;
  for (const kind of ['cruiser','fighter'] as const) {
    const alreadyPresent = state.units.filter(unit => unit.leased && (unit.shipClass ?? 'cruiser') === kind).length;
    for (let i=alreadyPresent; i<2; i++) addUnit(state,neutralFleet,center.id,'ship',1,kind).leased = true;
  }
  state.stationFleetInitialized = true;
}

function isHostileWarship(state: CampaignState, unit: Unit, owner: number) {
  return unit.kind === 'ship' && unit.owner !== neutralFleet && canAttack(state,owner,unit.owner);
}

export function canRaidResearchShips(state: CampaignState, tile: number, owner = state.current) {
  return state.tiles[tile].kind !== 'home' && state.units.some(unit =>
    unit.at === tile && unit.kind === 'rocket' && canAttack(state,owner,unit.owner));
}

function disperseResearchShips(state: CampaignState, target: Tile, attacker: number) {
  let displaced = 0;
  for (const unit of state.units) {
    if (unit.at !== target.id || unit.kind !== 'rocket' || !canAttack(state,attacker,unit.owner)) continue;
    const score = (tile: Tile) => Number(tile.owner === unit.owner) * 2 + Number(tile.revealed) -
      Number(state.units.some(enemy => enemy.at === tile.id && isHostileWarship(state,enemy,unit.owner))) * 4 -
      Number(tile.stationOwner !== undefined && canAttack(state,unit.owner,tile.stationOwner)) * 4;
    const retreat = neighbors(state,target).filter(tile => tile.kind !== 'home' || tile.owner === unit.owner)
      .sort((a,b) => score(b) - score(a))[0];
    if (retreat) {
      unit.at = retreat.id;
      retreat.revealed = true;
      displaced++;
    }
  }
  return displaced ? ' · Forschungsschiffe vertrieben: ' + displaced : '';
}

function strongest(units: readonly CombatUnit[]) {
  return units.reduce((best,unit,index) => unit.value > units[best].value ? index : best,0);
}

function combatLine(kinds: readonly CombatUnitKind[], bonus: number, boosts: readonly number[] = [], penalty = 0) {
  const units = kinds.map((kind,index) => ({kind,value:combatValues[kind] + (boosts[index] ?? 0)}));
  if (units.length) units[strongest(units)].value += bonus;
  for (const unit of units) unit.value = Math.max(1,unit.value - penalty);
  return units;
}

function counters(first: CombatUnitKind, second: CombatUnitKind) {
  if (first === 'fighter' || first === 'cruiser' || first === 'destroyer') return warshipClasses[first].beats === second;
  if (first === 'station' || second === 'station' || second === 'fighter' || second === 'cruiser' || second === 'destroyer') return false;
  return troopAdvantage(first,second);
}

function matchStrength(attacker: CombatUnit, defender: CombatUnit) {
  return attacker.value + (counters(attacker.kind,defender.kind) ? counterStrength : 0) -
    defender.value - (counters(defender.kind,attacker.kind) ? counterStrength : 0);
}

export function defaultBattleMatches(attack: readonly CombatUnit[], defense: readonly CombatUnit[]): BattleMatch[] {
  const options = attack.flatMap((unit,attacker) => defense.map((target,defender) =>
    ({attacker,defender,margin:matchStrength(unit,target)})));
  options.sort((a,b) => Math.sign(b.margin) - Math.sign(a.margin) ||
    (a.margin > 0 && b.margin > 0 ? a.margin - b.margin : b.margin - a.margin));
  const matches: BattleMatch[] = [];
  const assigned = new Set<number>();
  const targeted = new Set<number>();
  for (const {attacker,defender} of options) {
    if (assigned.has(attacker) || targeted.has(defender)) continue;
    matches.push({attacker,defender});
    assigned.add(attacker);
    targeted.add(defender);
  }
  return matches.sort((a,b) => a.attacker - b.attacker);
}

function validMatches(setup: BattleSetup, matches: BattleMatch[]) {
  return matches.length === Math.min(setup.attackUnits.length,setup.defenseUnits.length) &&
    new Set(matches.map(match => match.attacker)).size === matches.length &&
    new Set(matches.map(match => match.defender)).size === matches.length &&
    matches.every(({attacker,defender}) => !!setup.attackUnits[attacker] && !!setup.defenseUnits[defender]);
}

function resolveMatches(setup: BattleSetup, plan?: BattlePlan, advantage = 0) {
  const attack = setup.attackUnits.map(unit => ({...unit}));
  const defense = setup.defenseUnits.map(unit => ({...unit}));
  const tactic = setup.activeTactic ?? plan?.tactic;
  if (tactic === 'jammer') {
    const target = defense[strongest(defense)];
    target.value = Math.max(1,target.value - jammerPenalty);
  }
  if (tactic === 'evacuate') attack[strongest(attack)].value++;
  const matches = plan?.matches ?? defaultBattleMatches(attack,defense);
  for (const {attacker,defender} of matches) {
    const first = attack[attacker], second = defense[defender];
    first.value += Math.max(0,advantage);
    second.value += Math.max(0,-advantage);
    const counter = counters(first.kind,second.kind) ? first : counters(second.kind,first.kind) ? second : undefined;
    if (counter) {
      counter.value += counterStrength;
      counter.counter = true;
    }
    if (first.value < second.value) first.lost = true;
    if (first.value > second.value) second.lost = true;
  }
  return {attack,defense,matches,tactic};
}

function automatedCombatOrder(state: CampaignState, setup: BattleSetup, side: 'attack' | 'defense'): CombatOrder {
  const attack = side === 'attack';
  const owner = attack ? setup.attacker : setup.defenders[0];
  const pilot = state.players[owner]?.pilot;
  const preference = pilot === 'aggressive' ? 0 : pilot === 'industry' ? 2 : 1;
  const position = attack ? state.turnsPlayed + state.round : Math.floor(state.turnsPlayed / state.players.length) + setup.tile;
  return combatOrderKinds[(position + owner + preference) % combatOrderKinds.length];
}

function resolveBattlePlan(state: CampaignState, setup: BattleSetup, plan?: BattlePlan):
  ReturnType<typeof resolveMatches> & Pick<BattleReport,'orders'> {
  if (!plan?.attackOrder && !plan?.defenseOrder) return resolveMatches(setup,plan);
  const attack = plan.attackOrder ?? automatedCombatOrder(state,setup,'attack');
  const defense = plan.defenseOrder ?? automatedCombatOrder(state,setup,'defense');
  const advantage = combatOrders[attack].beats === defense ? combatOrderStrength :
    combatOrders[defense].beats === attack ? -combatOrderStrength : -defenderPositionStrength;
  return {...resolveMatches(setup,plan,advantage),orders:{attack,defense}};
}

export function battleForecast(state: CampaignState, setup: BattleSetup) {
  const tile = state.tiles[setup.tile];
  const protection = setup.kind === 'ground' ? Number(!!tile.bunker) + Number(tile.tech.includes('hospital')) : 0;
  const evaluate = (result: ReturnType<typeof resolveMatches>) => {
    const losses = Math.max(0,result.defense.filter(unit => unit.lost).length - protection);
    const ownLosses = result.attack.filter(unit => unit.lost).length;
    const wins = losses === setup.defenseUnits.length && ownLosses < setup.attackUnits.length;
    return (losses ? losses * 5 : -19) - ownLosses * 8 + Number(wins) * 9;
  };
  // The opponent's order is still hidden. Score the same committed lineup in all three outcomes.
  const forecast = (tactic?: BattleTactic) => {
    const formation = tactic ? {...setup,activeTactic:tactic} : setup;
    const normal = resolveMatches(formation);
    const plan: BattlePlan = {matches:normal.matches,tactic,attackOrder:automatedCombatOrder(state,setup,'attack')};
    const favorable = resolveMatches(setup,plan,combatOrderStrength);
    const unfavorable = resolveMatches(setup,plan,-combatOrderStrength);
    const sameOrder = resolveMatches(setup,plan,-defenderPositionStrength);
    return {value:(evaluate(sameOrder) + evaluate(favorable) + evaluate(unfavorable)) / 3,plan};
  };
  const normal = forecast();
  if (setup.tactic) {
    const boosted = forecast(setup.tactic);
    if (boosted.value - 2 > normal.value) return {...boosted,value:boosted.value - 2};
  }
  return normal;
}

function battleResult(attack: CombatUnit[], defense: CombatUnit[], matches: BattleMatch[]) {
  return {
    attackUnits:attack,defenseUnits:defense,matches,
    attackerLosses:attack.filter(unit => unit.lost).length,defenderLosses:defense.filter(unit => unit.lost).length
  };
}
function recordBattle(state: CampaignState, report: BattleReport) {
  state.lastBattle = report;
  const tally = (state.battles ??= battleTallies())[report.kind];
  if (report.attackerLosses < report.defenderLosses) tally.attacker++;
  else if (report.defenderLosses < report.attackerLosses) tally.defender++;
  else tally.draw++;
  return ' · Kampfstärke ' + report.attackUnits.map(unit => unit.value).join(', ') + ' gegen ' + report.defenseUnits.map(unit => unit.value).join(', ') +
    ' · Verluste ' + report.attackerLosses + ':' + report.defenderLosses;
}

export function canAttack(state: CampaignState, attacker: number, defender: number): boolean {
  const imperator = state.imperator?.player;
  return attacker !== defender && (imperator === undefined || attacker === imperator || defender === imperator ||
    attacker === neutralFleet || defender === neutralFleet);
}

export function isBlockaded(state: CampaignState, tile: Tile): boolean {
  return tile.owner !== null && tile.kind !== 'home' &&
    state.units.some(unit => unit.at === tile.id && isHostileWarship(state,unit,tile.owner!));
}

export function terraformBlocker(state: CampaignState, tile: Tile, allowPending = false): string | undefined {
  if (!terraformRequirement(tile)) return 'Dieses Feld kann nicht terraformiert werden.';
  if (isColony(tile)) return tile.spaceHabitat ? 'Dieses Habitat ist vollständig ausgebaut.' : 'Dieser Planet ist vollständig terraformiert.';
  if (tile.owner === null) return 'Besiedle den Planeten zuerst.';
  if (tile.owner !== state.current) return tile.spaceHabitat ? 'Erobere das Habitat zuerst.' : 'Erobere den Planeten zuerst.';
  if (isBlockaded(state,tile)) return 'Der gegnerische Orbit muss zuerst geräumt werden.';
  if (!tile.outpost) return 'Errichte den Außenposten zuerst unter „Orbit & Aktionen“ erneut.';
  if (tile.terraformPending && !allowPending) return 'Eine Stufe läuft bereits und schließt am Rundenende ab.';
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
    (tile.feature === 'nexus' || abilityRace(state) !== 'lights' || !!tile.spaceHabitat);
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
  if (action.kind === 'fly') return action.relayFree ? 0 : flightEnergy;
  if (action.kind === 'academyAssault') return flightEnergy + landingEnergy;
  if (action.kind === 'bombard') return 1;
  if (action.kind === 'land') return landingEnergy - Number(race === 'shells');
  if (action.kind === 'invade') return landingEnergy;
  return 0;
}

type BattleStrength = { attack: number; defense: number; attackBonus: number; defenseBonus: number; debrisPenalty?: 1 };

export function fleetMovement(state: CampaignState, owner: number) {
  if (state.players[owner].fleetMoves) return state.players[owner].fleetMoves!;
  // Saves made before the shared account store remaining moves on individual units.
  const units = state.units.filter(unit => unit.owner === owner && !unit.commissioning);
  const free = units.reduce((total,unit) => total + unit.moves,0);
  const base = units.reduce((total,unit) => total + roundMoves(unit),0);
  return {free, total:Math.max(free,base + (state.players[owner].fleetMovesBought ?? 0))};
}

export function movementAvailable(state: CampaignState, unit: Unit) {
  return unit.commissioning || unit.owner === neutralFleet ? 0 : fleetMovement(state,unit.owner).free;
}

function fleetAccount(state: CampaignState, owner: number) {
  return state.players[owner].fleetMoves ??= fleetMovement(state,owner);
}

function orbitAttackers(state: CampaignState, leader: Unit) {
  if (leader.army !== undefined) return armyShips(state,leader);
  return [leader,...state.units.filter(unit => unit !== leader && unit.owner === leader.owner &&
    unit.at === leader.at && unit.kind === 'ship' && unit.army === undefined && !unit.commissioning)].slice(0,movementAvailable(state,leader));
}

function groundAttackers(state: CampaignState, leader: Unit) {
  if (leader.army !== undefined) return armyShips(state,leader).filter(unit => unit.embarked?.length);
  const support = state.units.filter(unit => unit !== leader && unit.owner === leader.owner && unit.at === leader.at &&
    unit.army === undefined && unit.embarked?.length && !unit.commissioning);
  return [leader,...support].slice(0,movementAvailable(state,leader));
}

function orbitalDefenders(state: CampaignState, tile: number, attacker: number) {
  return state.units.filter(unit => unit.at === tile && isHostileWarship(state,unit,attacker));
}

export function battleStrength(state: CampaignState, action: Action): BattleStrength | undefined {
  if (action.kind !== 'fly' && action.kind !== 'invade' && action.kind !== 'academyAssault') return undefined;
  const unit = findUnit(state,action.unit);
  if (!unit) return undefined;
  if (action.kind === 'invade' || action.kind === 'academyAssault') {
    const tile = state.tiles[action.kind === 'academyAssault' ? action.to : unit.at];
    const defense = troopCount(tile);
    if (!defense) return undefined;
    const attackers = action.kind === 'academyAssault' ? armyShips(state,unit).filter(ship => ship.embarked?.length) : groundAttackers(state,unit);
    const escort = state.units.some(other => other.kind === 'ship' && other.at === tile.id &&
      other.owner === unit.owner && !attackers.includes(other));
    return {
      attack: attackers.reduce((total,ship) => total + (ship.embarked?.length ?? 0),0), defense,
      attackBonus: imperialAttackBonus(state) + Number(escort),
      defenseBonus: Number(hasRaceAbility(state,'shells',0,groundOwner(state,tile))),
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
    attackBonus: imperialAttackBonus(state) + Number(hasRaceAbility(state,'insects',0,unit.owner) && attackerCount < defense),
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

export function abilityRace(state: CampaignState, owner: number | null = state.current): Race | undefined {
  return state.startRules?.disableRaceAbilities || owner === null ? undefined : state.players[owner]?.race;
}
function hasRaceAbility(state: CampaignState, race: Race, ability: 0 | 1, owner: number | null = state.current) {
  const trial = state.abilityTrial;
  return abilityRace(state,owner) === race && !(trial?.seat === owner && trial.ability === ability);
}

function outpostCost(state: CampaignState) {
  const player = active(state);
  const discount = !player.engineerUsed &&
    (hasRaceAbility(state,'humans',0) || player.startCards.includes('engineers'));
  return {...constructionCosts.outpost,metal:constructionCosts.outpost.metal - Number(discount)};
}

export function settlementCost(state: CampaignState, tile: Tile): ActionCost {
  const energy = landingEnergy - Number(hasRaceAbility(state,'shells',1));
  return terraformRequirement(tile) ? {...outpostCost(state),energy} : {energy,metal:0,money:0};
}

export function settlementName(tile?: Tile) {
  return tile?.feature === 'dwarf' ? 'Zwergplanet besiedeln' :
    tile?.kind === 'gas' ? 'Gasstation errichten' : 'Landen und Außenposten gründen';
}

function campaignResearchCost(state: CampaignState) {
  return researchCost(hasRaceAbility(state,'greys',1) ? 'greys' : undefined);
}

function relayOrigin(state: CampaignState, unit: Unit) {
  return hasRaceAbility(state,'syntronen',1,unit.owner) && state.tiles[unit.at].stationOwner === unit.owner;
}

function freeRelayFlight(state: CampaignState, unit: Unit) {
  return relayOrigin(state,unit) && !state.players[unit.owner].relayUsed;
}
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
    state.units.some(unit => unit.at === tile && isHostileWarship(state,unit,state.current));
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

export function choosePortalExit(state: CampaignState, exitId: number, plan?: BattlePlan): boolean {
  const transit = state.portalTransit;
  const exit = portalExits(state).find(option => option.tile.id === exitId && !option.blocked);
  if (!transit || !exit || state.winner !== null) return false;
  const {tile} = exit;
  const unit = findUnit(state,transit.action.unit)!;
  const ships = armyShips(state,unit);
  const strength = exit.hostile ? orbitalBattleStrength(state,unit,tile,ships.length) : undefined;
  if (plan && (!strength || !validBattlePlan(orbitSetup(state,unit,tile,strength,ships).setup,plan))) return false;
  const entranceBattle = transit.entranceBattle ? state.lastBattle : undefined;
  const battle = strength ? orbitCombat(state,unit,tile,strength,ships,plan) : undefined;
  if (battle && entranceBattle && state.lastBattle) state.lastBattle.preceding = entranceBattle;
  const arrived = !battle || battle.advance;
  const discovered = transit.discovered || (arrived && !tile.visited);
  delete state.portalTransit;
  tile.revealed = true;
  if (arrived) {
    if (!battle) for (const ship of ships) ship.at = tile.id;
    tile.visited = true;
  }
  const sector = 'Sektor (' + tile.q + ', ' + tile.r + ')';
  let message = (arrived ? 'springt durch das Portal nach ' : 'kommt am Portal bei ') + sector +
    (arrived ? '' : ' nicht durch') + (battle?.note ?? '');
  if (arrived && unit.kind === 'ship') message += disperseResearchShips(state,tile,unit.owner);
  if (discovered) message += scoutDiscoveryBonus(state,unit);
  completeAction(state,{...transit.action,to:arrived ? tile.id : transit.entrance},message,discovered ? 'discovery' : undefined);
  return true;
}

export function unitsInFlightRange(state: CampaignState, target: Tile) {
  const hostileOrbit = target.kind !== 'home' && (hasHostileShips(state,target.id) || canRaidResearchShips(state,target.id));
  return state.units.filter(unit => {
    if (unit.owner !== state.current) return false;
    const origin = state.tiles[unit.at];
    return distance(origin,target) === 1 || (target.revealed && target.wormholeTo !== undefined && relayOrigin(state,unit)) ||
      (unit.at === target.id && unit.kind === 'ship' && hostileOrbit);
  });
}

export function flightBlocker(state: CampaignState, target: Tile): string | undefined {
  const blocked = hasHostileShips(state,target.id);
  const inRange = unitsInFlightRange(state,target);
  if (!inRange.length) return 'Du brauchst ein eigenes Schiff in einem Nachbarsektor.';
  if (target.kind === 'home' && target.owner !== state.current) return 'Die gegnerische Heimat ist geschützt.';
  const canEnter = inRange.filter(unit => (!blocked || unit.kind === 'ship') &&
    (target.kind !== 'home' || !armyShips(state,unit).some(ship => ship.leased)));
  if (!canEnter.length && target.kind === 'home') return 'Die Stationsflotte kann keine Heimatbasis anfliegen.';
  if (!canEnter.length) return 'Für den Angriff auf diesen Orbit brauchst du ein eigenes Kampfschiff in Reichweite.';
  if (canEnter.every(unit => unit.commissioning)) return 'Die Schiffe in Reichweite sind ab der nächsten Runde einsatzbereit.';
  const ready = canEnter.filter(unit => !unit.commissioning);
  const withMoves = ready.filter(unit => movementAvailable(state,unit) >= fleetManeuverCost(unit,armyShips(state,unit).length));
  if (!withMoves.length) {
    const free = fleetMovement(state,state.current).free;
    const needed = Math.min(...ready.map(unit => fleetManeuverCost(unit,armyShips(state,unit).length)));
    return free ? 'Der Verband braucht ' + needed + ' freie Flottenzüge für den Flug.' : 'Das gemeinsame Flottenkonto ist aufgebraucht.';
  }
  const missing = (withMoves.some(unit => freeRelayFlight(state,unit)) ? 0 : flightEnergy) - active(state).balance.energy;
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
  const astari = hasRaceAbility(state,'lights',0);
  const firstHarvest = Number(astari && player.harvested.length === 0);
  if (tile.kind === 'gas') return 3 + Number(tile.owner === state.current && tile.tech.includes('refinery')) + firstHarvest;
  if (tile.feature === 'dwarf') return tile.owner === null ? dwarfCultureYield + firstHarvest : 0;
  if (astari && (tile.kind === 'ore' || tile.kind === 'habitat')) return 1 + firstHarvest;
  return 0;
}

export function canHarvestFrom(unit: Unit) {
  return unit.kind === 'rocket';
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
  const tile = state.tiles[action.tile];
  const surcharge = surfaceCultureCost(state,tile,site ?? freeSurfaceSite(surfaceSlots(tile)));
  return surcharge ? {...cost,culture:(cost.culture ?? 0) + surcharge} : cost;
}

function basePrice(state: CampaignState, action: Action): ActionCost | undefined {
  if (action.kind === 'land') {
    const tile = actionTile(state,action);
    return tile === undefined ? undefined : settlementCost(state,state.tiles[tile]);
  }
  if (action.kind === 'decree') return {metal:0,money:0,culture:civicLawCost(active(state),action.law)};
  if (action.kind === 'research') return {metal:0,money:0,culture:campaignResearchCost(state)};
  if (action.kind === 'fleetAcademy') return {metal:0,money:0,culture:fleetAcademyCost};
  if (action.kind === 'upgradeStation') return {metal:2,money:1,culture:1};
  if (action.kind === 'ship') {
    const cost = warshipClasses[action.shipClass ?? 'cruiser'];
    const discount = Number(hasRaceAbility(state,'insects',1) && !active(state).broodDiscountUsed);
    return {metal:cost.metal - discount,money:cost.money};
  }
  if (action.kind === 'habitat') {
    const founded = hasRaceAbility(state,'lights',1) ? habitatsFounded(state) : undefined;
    return {
      metal:founded !== undefined && founded < 2 ? 1 : 2,
      money:0, energy:2, culture:Math.min(4,1 + (founded ?? 0))
    };
  }
  if (action.kind === 'terraform') {
    const tile = state.tiles[action.tile];
    const finalStage = tile.terraforming + 1 >= terraformRequirement(tile);
    const rockTerraforming = hasRaceAbility(state,'rocks',1);
    const energy = 2 + tile.terraforming;
    if (rockTerraforming && tile.kind === 'ore') return {energy,metal:0,money:0};
    const adapted = tile.spaceHabitat ? hasRaceAbility(state,'lights',1) : rockTerraforming;
    const metal = adapted && tile.terraforming === 0 ? 0 : 1 + tile.terraforming;
    return {energy,metal,money:0,...(finalStage ? {culture:finalTerraformCulture} : {})};
  }
  if (action.kind === 'buildProduction') {
    const cost = productionBuildings[action.building];
    return {...cost,metal:cost.metal - Number(hasRaceAbility(state,'humans',1))};
  }
  if (action.kind === 'tech') return {metal:0,money:0};
  if (action.kind === 'troop' && action.troop) {
    return hasRaceAbility(state,'syntronen',0) && action.troop === 'swarm' ? {...constructionCosts.swarm,money:0} : constructionCosts[action.troop];
  }
  if (action.kind === 'station' && hasRaceAbility(state,'syntronen',1)) return {...constructionCosts.station,metal:constructionCosts.station.metal - 1};
  if (action.kind === 'outpost') return outpostCost(state);
  switch (action.kind) {
    case 'rocket': case 'troop': case 'shipyard': case 'bunker': case 'station': return constructionCosts[action.kind];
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
export function surfaceCultureCost(state: CampaignState, tile: Tile, site: number) {
  return hasRaceAbility(state,'syntronen',0) && !tile.syntronenSiteUsed ? 0 : siteCultureSurcharge(site);
}

function surfaceBuilding(action: Action): SurfaceBuilding | undefined {
  if (action.kind === 'buildProduction') return action.building;
  if (action.kind === 'outpost' || action.kind === 'bunker') return action.kind;
}

export function marketQuote(state: CampaignState, resource: MarketResource) {
  const demand = state.marketDemand?.[resource] ?? 0;
  const buy = Math.min(6,Math.max(1,2 + Math.trunc(demand / 2)));
  return {buy,sell:Math.max(1,buy - 1)};
}

export function marketMoneyChange(state: CampaignState, action: Extract<Action,{kind:'buy' | 'sell'}>) {
  const quote = marketQuote(state,action.resource);
  const player = active(state);
  const pending = player.marketOrders?.[action.resource];
  const reversePrice = pending?.kind !== action.kind ? pending?.prices.at(-1) : undefined;
  if (action.kind === 'buy') {
    const buy = player.tradeRoutePurchases ? 1 : quote.buy - Number(hasRaceAbility(state,'tentacles',1) && !player.marketDiscountUsed);
    return -Math.max(1,buy,reversePrice ?? 0);
  }
  return Math.min(quote.sell + Number(hasRaceAbility(state,'tentacles',0) && !player.marketBonusUsed),reversePrice ?? Infinity);
}

function canPlayTargetCard(state: CampaignState, card: Card, tile: Tile, blocked: boolean, ownUnits: Unit[], troops: Record<TroopKind,number>) {
  const player = active(state);
  const own = tile.owner === state.current;
  const station = tile.stationOwner === state.current;
  const home = tile.id === player.home;
  if (tile.tech.includes(card)) return false;
  switch (card) {
    case 'jammer': return home && !player.jammerReady;
    case 'tradeRoute': return home && !player.tradeRoutePurchases;
    case 'retreat': return !home && ownUnits.some(unit => unit.at === tile.id && unit.kind === 'rocket');
    case 'convoy': return own && !!outpostIncome(tile) && !tile.suppressed && isBlockaded(state,tile);
  }
  if (blocked) return false;
  switch (card) {
    case 'probe': return ownUnits.some(unit => unit.at === tile.id) && neighbors(state,tile).some(field => !field.revealed);
    case 'salvage': return !!tile.asteroidDebris && !tile.salvageCollected && ownUnits.some(unit => unit.at === tile.id);
    case 'pioneers': return tile.owner === null && !!terraformRequirement(tile) && !tile.spaceHabitat &&
      abilityRace(state) !== 'lights' && ownUnits.some(unit => unit.at === tile.id && unit.kind === 'rocket');
    case 'observatory': return station;
    case 'stationModule': return station && tile.stationLevel !== 2;
    case 'bastion': return station || (own && tile.feature !== 'dwarf');
    case 'veterans': return groundOwner(state,tile) === state.current && tile.troops > (tile.mercenaryInfantry?.length ?? 0) &&
      troops.tank < troopLimits.tank;
  }
  if (!own || tile.feature === 'dwarf') return false;
  switch (card) {
    case 'yard': return !home && tile.outpost && !tile.shipyard;
    case 'reserve': return !tile.spaceHabitat && !terraformBlocker(state,tile,true);
    case 'pact': return (tile.shipyard || tile.tech.includes('yard')) && shipCount(ownUnits,'cruiser') < warshipLimits.cruiser &&
      troops.infantry < troopLimits.infantry;
    case 'repair': return (home || tile.outpost) && tile.bombardedBuilding !== undefined &&
      freeSurfaceSite(surfaceSlots(tile)) !== -1 && !tile.production?.includes(tile.bombardedBuilding);
    case 'industry': return !!tile.production?.length && !tile.suppressed;
    case 'shield': return !home && !!terraformRequirement(tile);
    case 'depot': return !!outpostIncome(tile);
    case 'hospital': return troopCount(tile) > 0;
    default: return false;
  }
}

export function marketActions(state: CampaignState): Action[] {
  if (state.winner !== null || state.discarding || state.portalTransit || active(state).passed) return [];
  const player = active(state);
  const actions: Action[] = [];
  for (const resource of ['energy','metal','culture'] as const) {
    if (player.balance[resource] >= 1) actions.push({ kind:'sell', resource, quantity:1 });
    const buy = { kind:'buy', resource, quantity:1 } as const;
    if (player.balance.money >= -marketMoneyChange(state,buy)) actions.push(buy);
  }
  if (hasRaceAbility(state,'mycelia',0) && !player.biosphereUsed) {
    for (const from of resources) {
      if (player.balance[from] < 1) continue;
      for (const to of resources) if (from !== to) actions.push({kind:'biosphere',from,to});
    }
  }
  return actions;
}

export function available(state: CampaignState, { showUnaffordableConstruction = false } = {}): Action[] {
  if (state.winner !== null || state.offer || state.discarding || state.portalTransit || active(state).passed) return [];
  const player = active(state);
  const ownUnits = state.units.filter(unit => unit.owner === state.current);
  const troops = playerTroops(state,state.current);
  const targetedCards = [...new Set(player.hand)].filter(card => card !== 'evacuate' && card !== 'refinery');
  const actions: Action[] = [];
  for (const law of Object.keys(civicLaws) as CivicLaw[]) {
    if (civicLawLevel(player,law) < maxCivicLevel) actions.push({kind:'decree',law});
  }
  if (availableResearchCards(state) > 0) actions.push({kind:'research'});
  if (!fleetAcademyBlocker(state,state.current)) actions.push({kind:'fleetAcademy'});
  actions.push(...marketActions(state));
  for (const unit of ownUnits) {
    if (unit.commissioning) continue;
    const tile = state.tiles[unit.at];
    const defender = groundOwner(state,tile);
    const blockedOrbit = hasHostileShips(state,tile.id);
    const transferAllowed = defender === state.current && !blockedOrbit && canManageTransport(unit);
    const cargoOptions = transferAllowed && transportCapacity(unit) > (unit.embarked?.length ?? 0)
      ? troopKinds.filter(kind => transportGarrison(tile,kind) > 0)
        .map(kind => kind === 'infantry' ? {} : {troop:kind}) : [];
    for (const troop of cargoOptions) actions.push({kind:'load',unit:unit.id,...troop});
    if (transferAllowed) {
      for (const troop of new Set(unit.embarked)) {
        actions.push({kind:'unload',unit:unit.id,...(troop === 'infantry' ? {} : {troop})});
      }
    }
    if (movementAvailable(state,unit) <= 0) continue;
    const formation = armyShips(state,unit);
    const leader = formation.find(ship => ship.embarked?.length) ?? formation[0];
    const canFly = unit === leader && movementAvailable(state,unit) >= fleetManeuverCost(unit,formation.length);
    const relay = freeRelayFlight(state,unit) ? {relayFree:true as const} : {};
    if (canFly && (relay.relayFree || player.balance.energy >= flightEnergy)) {
      if (unit.kind === 'ship' && tile.kind !== 'home' && (hasHostileShips(state,tile.id) || canRaidResearchShips(state,tile.id))) {
        actions.push({ kind: 'fly', unit: unit.id, to: tile.id, carry: false,...relay });
      }
      if (tile.wormholeTo !== undefined && !blockedOrbit && state.tiles.some(exit =>
        exit.id !== tile.id && exit.wormholeTo !== undefined && (unit.kind === 'ship' || !hasHostileShips(state,exit.id)))) {
        actions.push({ kind: 'fly', unit: unit.id, to: tile.id, carry: false, viaWormhole: true });
      }
      const local = neighbors(state,tile);
      const targets = relayOrigin(state,unit) ? [...local,...state.tiles.filter(to =>
        to.id !== tile.id && to.revealed && to.wormholeTo !== undefined && !local.includes(to))] : local;
      for (const to of targets) {
        if (to.kind === 'home' && (!controlled(state,to) || formation.some(ship => ship.leased))) continue;
        if (unit.kind === 'rocket' && hasHostileShips(state, to.id)) continue;
        actions.push({ kind: 'fly', unit: unit.id, to: to.id, carry: false,...relay });
        if (!hasHostileShips(state,to.id)) {
          if (unit.kind === 'ship' && unit.embarked?.length && player.fleetAcademy && !player.fleetAcademyUsed &&
              local.includes(to) && to.revealed && canInvadeTile(state,to) && player.balance.energy >= flightEnergy + landingEnergy) {
            actions.push({kind:'academyAssault',unit:unit.id,to:to.id});
          }
          if (unit.army === undefined) {
            for (const troop of cargoOptions) {
              actions.push({ kind: 'fly', unit: unit.id, to: to.id, carry: true, ...troop,...relay });
            }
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
          if (tile.bombardmentDamage && state.players.length === 3) actions.push({kind:'bombard',unit:unit.id,target:'destroy'});
          else if (!tile.bombardmentDamage && actions.length === firstDamageAction) actions.push({kind:'bombard',unit:unit.id,target:'surface'});
        }
      }
    }
    if (blockedOrbit) continue;
    if (unit === leader && player.balance.energy >= landingEnergy && unit.embarked?.length && canInvadeTile(state,tile) &&
        (unit.army === undefined || movementAvailable(state,unit) >= fleetManeuverCost(unit,formation.filter(ship => ship.embarked?.length).length))) {
      actions.push({ kind: 'invade', unit: unit.id });
      if (player.hand.includes('evacuate')) actions.push({ kind: 'invade', unit: unit.id, order: true });
    }
    if (unit.kind !== 'rocket') continue;
    if (tile.kind === 'asteroid') actions.push({kind:'mine',tile:tile.id,unit:unit.id});
    if (canFoundHabitat(tile)) {
      actions.push({kind:'habitat',tile:tile.id,unit:unit.id});
    }
    if (tile.kind === 'asteroid' || (tile.kind === 'void' && !tile.spaceHabitat && tile.feature !== 'dwarf')) continue;
    if (tile.owner === null && abilityRace(state) !== 'lights') actions.push({kind:'land',unit:unit.id});
  }
  for (const tile of state.tiles) {
    const own = controlled(state, tile);
    const ownPresence = ownUnits.some(unit => unit.at === tile.id);
    const blocked = tile.kind !== 'home' && hasHostileShips(state, tile.id);
    for (const card of targetedCards) {
      if (canPlayTargetCard(state,card,tile,blocked,ownUnits,troops)) actions.push({kind:'tech',tile:tile.id,card});
    }
    if (tile.feature === 'nexus') {
      continue;
    }
    if (!blocked && !tile.suppressed && !player.harvested.includes(tile.id) && orbitalHarvestYield(state,tile) &&
        ownUnits.some(unit => unit.at === tile.id && canHarvestFrom(unit))) {
      actions.push({ kind: 'harvest', tile: tile.id });
    }
    if (!blocked && ownPresence && tile.kind === 'void' && tile.owner === null &&
        tile.wormholeTo === undefined && tile.stationOwner === undefined) {
      actions.push({kind:'station',tile:tile.id});
    }
    if (!blocked && tile.stationOwner === state.current && tile.stationLevel !== 2) actions.push({kind:'upgradeStation',tile:tile.id});
    if (!own || blocked || tile.feature === 'dwarf') continue;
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
    if (!home && tile.outpost && !tile.shipyard && !yard) actions.push({kind:'shipyard',tile:tile.id});
    if (freePlot && !home && tile.outpost && !tile.bunker) actions.push({kind:'bunker',tile:tile.id});
    if (yard || tile.shipyard) {
      actions.push({kind:'rocket',tile:tile.id});
      for (const troop of troopKinds) {
        if (troops[troop] < troopLimits[troop]) actions.push({kind:'troop',tile:tile.id,...(troop === 'infantry' ? {} : {troop})});
      }
      for (const shipClass of warshipKinds) {
        if (shipCount(ownUnits,shipClass) < warshipLimits[shipClass]) {
          actions.push({kind:'ship',tile:tile.id,...(shipClass === 'cruiser' ? {} : {shipClass})});
        }
      }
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

export function beginAction(state: CampaignState, action: Action, site?: number, handIndex?: number, plan?: BattlePlan): boolean {
  const card = action.kind === 'tech' ? action.card : action.kind === 'invade' && action.order ? 'evacuate' : undefined;
  if (handIndex !== undefined && (!card || active(state).hand[handIndex] !== card)) return false;
  const trade = action.kind === 'buy' || action.kind === 'sell' || action.kind === 'biosphere';
  const options = trade ? marketActions(state) : available(state);
  if (!options.some(option => sameAction(option, action))) return false;
  if (plan && !validBattlePlan(prepareBattle(state,action),plan)) return false;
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
  if (action.kind === 'invade' && action.order) spendCard(state,'evacuate',handIndex);
  resolve(state,action,site,handIndex,plan);
  return true;
}

function rollCardExchange(state: CampaignState): CardExchange {
  return cardExchangeResources[Math.floor(random(state) * cardExchangeResources.length)];
}

function removeHandCard(player: Player,index: number) {
  player.handExchanges?.splice(index,1);
  return player.hand.splice(index,1)[0];
}

function addHandCard(player: Player,index: number,card: Card,exchange: CardExchange | undefined) {
  const exchanges = player.handExchanges ??= player.hand.map(() => undefined);
  player.hand.splice(index,0,card);
  exchanges.splice(index,0,exchange);
}

function spendCard(state: CampaignState, card: Card, index = active(state).hand.indexOf(card)) {
  if (index < 0) return false;
  state.discard.push(removeHandCard(active(state),index));
  return true;
}

export function buyFleetMove(state: CampaignState): boolean {
  const player = active(state);
  if (state.winner !== null || state.offer || state.discarding || state.portalTransit || player.passed ||
      player.balance.culture < fleetMoveCulture || !state.units.some(unit => unit.owner === state.current && !unit.commissioning)) return false;
  const account = fleetAccount(state,state.current);
  player.balance.culture -= fleetMoveCulture;
  account.free++;
  account.total++;
  growLog(state,player.name + ' kauft einen Flottenzug fürs Flottenkonto · −' + fleetMoveCulture + ' Kultur');
  return true;
}

export function exchangeCard(state: CampaignState, index: number): boolean {
  const player = active(state);
  const card = player.hand[index];
  if (state.winner !== null || state.offer || state.portalTransit || player.passed || !Number.isInteger(index) || !card) return false;
  const result = player.handExchanges?.[index] ?? rollCardExchange(state);
  state.discard.push(removeHandCard(player,index));
  applyCardExchange(state,card,result);
  if (state.discarding && player.hand.length <= handLimit) finish(state);
  return true;
}

function applyCardExchange(state: CampaignState, card: Card, result: CardExchange) {
  const player = active(state);
  if (result === 'fleetMove') {
    const account = fleetAccount(state,state.current);
    account.free++;
    account.total++;
  } else {
    player.balance[result] += cardExchangeAmount;
  }
  state.lastCardExchange = cardExchangeLabel(result);
  growLog(state,player.name + ' tauscht „' + cards[card].name + '“ · ' + state.lastCardExchange);
}

function isTechnology(card: Card) { return card !== 'refinery' && cards[card].kind === 'tech'; }

export function availableResearchCards(state: CampaignState) {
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
    const player = active(state);
    const hand = player.hand;
    if (!Number.isInteger(index) || !offer.cards[index]) return false;
    if (hand.length >= handLimit && replaceIndex !== undefined) {
      if (!Number.isInteger(replaceIndex) || !hand[replaceIndex]) return false;
      state.discard.push(removeHandCard(player,replaceIndex));
    }
    addHandCard(player,hand.length,offer.cards[index],offer.exchanges?.[index] ?? rollCardExchange(state));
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
  // Preview normal card actions before closing the original offer or touching the live hand.
  const players = [...state.players];
  players[state.current] = {...active(state),hand:[card,...active(state).hand]};
  return playableCardActions({...state,players,offer:undefined},card,Boolean(offer.bonus));
}

function playableCardActions(state: CampaignState, card: Card, freeOnly = false): RewardCardAction[] {
  if (freeOnly) return [];
  return available(state).flatMap<RewardCardAction>(action => {
    if (action.kind === 'tech' && action.card === card) return [action];
    if (card === 'evacuate' && action.kind === 'invade' && action.order) return [{...action,order:true as const}];
    return [];
  });
}

export function handLimitCardActions(state: CampaignState, index: number): RewardCardAction[] {
  const card = active(state).hand[index];
  if (!state.discarding || !card || state.winner !== null || state.offer || state.portalTransit || active(state).passed) return [];
  return playableCardActions({...state,discarding:undefined},card);
}

export function useHandLimitCard(state: CampaignState, index: number, action: RewardCardAction, plan?: BattlePlan): boolean {
  if (!state.discarding) return false;
  if (action.kind === 'exchange') return exchangeCard(state,index);
  if (!handLimitCardActions(state,index).some(option => sameAction(option,action))) return false;
  delete state.discarding;
  if (beginAction(state,action,undefined,index,plan)) return true;
  state.discarding = true;
  return false;
}

export function useRewardCard(state: CampaignState, index: number, action: RewardCardAction, plan?: BattlePlan): boolean {
  const offer = state.offer;
  const card = offer?.cards[index];
  if (!offer || !card || state.winner !== null || state.discarding || state.portalTransit || active(state).passed ||
      (action.kind !== 'exchange' && !rewardCardActions(state,index).some(option => sameAction(option,action)))) return false;
  if (plan && (action.kind === 'exchange' || !validBattlePlan(prepareBattle(state,action),plan))) return false;
  delete state.offer;
  state.discard.push(...offer.cards.filter((_,position) => index !== position));
  if (action.kind !== 'exchange') {
    addHandCard(active(state),0,card,offer.exchanges?.[index]);
    return beginAction(state,action,undefined,0,plan);
  }
  state.discard.push(card);
  applyCardExchange(state,card,offer.exchanges?.[index] ?? rollCardExchange(state));
  if (!offer.bonus) finish(state);
  return true;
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
    state.discard.push(...tile.tech.filter(card => card !== 'refinery'));
    state.captures++;
    if (isColony(tile)) state.colonyCaptures++;
  }
  tile.tech = [];
  tile.owner = state.current;
  delete tile.suppressed;
  delete tile.bombardmentDamage;
  delete tile.bombardedBuilding;
  const race = active(state).race;
  if (race && isColony(tile) && !tile.spaceHabitat) tile.terraformArt = races[race].art;
  checkImperatorHoldings(state);
}

function checkImperatorHoldings(state: CampaignState) {
  const title = state.imperator;
  if (!title) return;
  if (colonies(state,title.player).length >= coronationWorlds) {
    delete title.startingTitle;
  } else if (!title.startingTitle) {
    growLog(state, state.players[title.player].name + ' verliert den Imperator-Titel.');
    state.imperator = null;
    state.dethronements++;
  }
}

function validBattlePlan(setup: BattleSetup | undefined, plan: BattlePlan) {
  return !!setup && (!plan.tactic || plan.tactic === setup.tactic) &&
    (plan.attackOrder === undefined || combatOrderKinds.includes(plan.attackOrder)) &&
    (plan.defenseOrder === undefined || combatOrderKinds.includes(plan.defenseOrder)) &&
    validMatches(setup,plan.matches);
}

export function prepareBattle(state: CampaignState, action: Action): BattleSetup | undefined {
  const strength = battleStrength(state,action);
  if (!strength) return undefined;
  if (action.kind === 'fly') {
    const unit = findUnit(state,action.unit)!;
    return orbitSetup(state,unit,state.tiles[action.to],strength,orbitAttackers(state,unit)).setup;
  }
  if (action.kind === 'invade' || action.kind === 'academyAssault') {
    const unit = findUnit(state,action.unit)!;
    const tile = state.tiles[action.kind === 'academyAssault' ? action.to : unit.at];
    const attackers = action.kind === 'academyAssault' ? armyShips(state,unit).filter(ship => ship.embarked?.length) : groundAttackers(state,unit);
    return groundSetup(state,attackers,tile,strength,
      action.kind === 'invade' && !!action.order).setup;
  }
}

export function preparePortalBattle(state: CampaignState, exitId: number): BattleSetup | undefined {
  const transit = state.portalTransit;
  const exit = portalExits(state).find(option => option.tile.id === exitId && option.hostile && !option.blocked);
  if (!transit || !exit) return undefined;
  const unit = findUnit(state,transit.action.unit)!;
  const ships = armyShips(state,unit);
  const strength = orbitalBattleStrength(state,unit,exit.tile,ships.length);
  if (strength) return orbitSetup(state,unit,exit.tile,strength,ships).setup;
}

function orbitSetup(state: CampaignState, ship: Unit, target: Tile, strength: BattleStrength, attackers: Unit[]) {
  const enemies = orbitalDefenders(state,target.id,ship.owner);
  const station = target.stationOwner !== undefined && canAttack(state,ship.owner,target.stationOwner);
  const defender = station ? target.stationOwner! : enemies[0].owner;
  const defenders = [...new Set([defender,...enemies.map(unit => unit.owner)])];
  const attackKinds = attackers.map(unit => unit.shipClass ?? 'cruiser');
  const defenseKinds: CombatUnitKind[] = enemies.map(unit => unit.shipClass ?? 'cruiser');
  const defenseBoosts = enemies.map((unit,index) => Number(station && unit.owner === target.stationOwner && defenseKinds[index] === 'cruiser'));
  if (station) defenseKinds.push('station');
  const player = state.players[ship.owner];
  const setup: BattleSetup = {
    kind:'orbit',tile:target.id,attacker:ship.owner,defenders,
    attackUnits:combatLine(attackKinds,strength.attackBonus,[],strength.debrisPenalty),
    defenseUnits:combatLine(defenseKinds,strength.defenseBonus,defenseBoosts),
    ...(player.jammerReady ? {activeTactic:'jammer'} : player.hand.includes('jammer') ? {tactic:'jammer'} : {})
  };
  return {setup,enemies,station,defender};
}

function orbitCombat(state: CampaignState, ship: Unit, target: Tile, strength: BattleStrength, attackers: Unit[], plan?: BattlePlan) {
  const {setup,enemies,station,defender} = orbitSetup(state,ship,target,strength,attackers);
  const {defenders} = setup;
  for (const enemy of enemies) if (enemy.owner !== neutralFleet) fleetAccount(state,enemy.owner);
  const attacker = state.players[ship.owner];
  if (plan?.tactic === 'jammer') spendCard(state,'jammer');
  const {attack,defense,matches,tactic,orders} = resolveBattlePlan(state,setup,plan);
  const jammed = tactic === 'jammer';
  delete attacker.jammerReady;
  const fortification = station ? defense[enemies.length] : undefined;
  const firstHit = defense.find(unit => unit.lost);
  const destroyedStation = !!(fortification && firstHit);
  if (fortification && firstHit) {
    if (!fortification.lost) {
      delete firstHit.lost;
      fortification.lost = true;
    }
    delete target.stationOwner;
    delete target.stationLevel;
    state.discard.push(...target.tech);
    target.tech = [];
  }
  const defendingLosses = enemies.filter((_,index) => defense[index].lost);
  const attackingLosses = attackers.filter((_,index) => attack[index].lost);
  const destroyed = new Set([...attackingLosses,...defendingLosses]);
  state.units = state.units.filter(unit => !destroyed.has(unit));
  const survivors = attackers.filter(unit => !destroyed.has(unit));
  const advance = survivors.length > 0 && defendingLosses.length === enemies.length && (!station || destroyedStation);
  if (advance) for (const unit of survivors) unit.at = target.id;
  return {
    advance,
    note: recordBattle(state,{
      ...battleResult(attack,defense,matches),kind:'orbit',tile:target.id,attacker:ship.owner,defender,
      ...(defenders.length > 1 ? {defenders} : {}),
      attackBonus:strength.attackBonus,defenseBonus:strength.defenseBonus,
      ...(orders ? {orders} : {}),
      ...(strength.debrisPenalty ? {debrisPenalty:strength.debrisPenalty} : {}),
      preventedDefenderLosses:0,
      ...(jammed ? {jammed:true as const} : {})
    }) + (jammed ? ' · Störsender eingesetzt' : '') + (destroyedStation ? ' · Raumstation zerstört' : '')
  };
}

function groundSetup(state: CampaignState, attackers: Unit[], tile: Tile, strength: BattleStrength, order: boolean) {
  const unit = attackers[0];
  const defenders = troopKinds.flatMap(kind => Array<TroopKind>(troopCount(tile,kind)).fill(kind));
  const troops = attackers.flatMap(carrier => carrier.embarked!.map((kind,index) => ({carrier,kind,index})));
  const setup: BattleSetup = {
    kind:'ground',tile:tile.id,attacker:unit.owner,defenders:[groundOwner(state,tile)!],
    attackUnits:combatLine(troops.map(troop => troop.kind),strength.attackBonus,[],strength.debrisPenalty),
    defenseUnits:combatLine(defenders,strength.defenseBonus),
    ...(order ? {activeTactic:'evacuate'} : state.players[unit.owner].hand.includes('evacuate') ? {tactic:'evacuate'} : {})
  };
  return {setup,defenders,troops};
}

function groundCombat(state: CampaignState, attackers: Unit[], tile: Tile, strength: BattleStrength, order: boolean, plan?: BattlePlan) {
  const {setup,defenders,troops} = groundSetup(state,attackers,tile,strength,order);
  if (plan?.tactic === 'evacuate') spendCard(state,'evacuate');
  const {attack,defense,matches,tactic,orders} = resolveBattlePlan(state,setup,plan);
  const blocked = tile.bunker ? defense.find(unit => unit.lost) : undefined;
  if (blocked) delete blocked.lost;
  const treated = tile.tech.includes('hospital') ? defense.find(die => die.lost) : undefined;
  if (treated) {
    delete treated.lost;
    discardInstalledCard(state,tile,'hospital');
  }
  for (const [index,kind] of defenders.entries()) {
    if (!defense[index].lost) continue;
    if (kind === 'infantry') tile.mercenaryInfantry?.shift();
    adjustTroop(tile,kind,-1);
  }
  for (const [position,{carrier,index}] of [...troops.entries()].reverse()) {
    if (!attack[position].lost) continue;
    carrier.embarked!.splice(index,1);
    if (!carrier.embarked!.length) delete carrier.embarked;
  }
  const survivors = attackers.filter(carrier => carrier.embarked?.length);
  return {
    advance: survivors.length > 0 && troopCount(tile) === 0,
    survivors,
    note: recordBattle(state,{
      ...battleResult(attack,defense,matches),kind:'ground',tile:tile.id,attacker:setup.attacker,defender:setup.defenders[0],
      attackBonus:strength.attackBonus,defenseBonus:strength.defenseBonus,
      ...(orders ? {orders} : {}),
      ...(strength.debrisPenalty ? {debrisPenalty:1} : {}),
      preventedDefenderLosses:Number(!!blocked) + Number(!!treated),
      ...(tactic === 'evacuate' ? {landingOrder:true as const} : {})
    })
  };
}

const bombardTargets = {
  suppress:'Produktion lahmlegen', terraform:'Terraforming', outpost:'Außenposten', shipyard:'Orbitalwerft', bunker:'Bunker',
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
  state.discard.push(...tile.tech.filter(card => card !== 'refinery'));
  Object.assign(tile,{
    kind:'void', name:'Planetentrümmer', art:-1, owner:null, troops:0, outpost:false,
    tech:[], terraforming:0, terraformPending:false, planetDebris:true
  });
  delete tile.specialists;
  delete tile.mercenaryInfantry;
  delete tile.shipyard;
  delete tile.bunker;
  delete tile.production;
  delete tile.buildingSites;
  delete tile.terraformArt;
  delete tile.terraformLimit;
  delete tile.suppressed;
  delete tile.bombardmentDamage;
  delete tile.bombardedBuilding;
  checkImperatorHoldings(state);
}

function collectDiscovery(state: CampaignState, tile: Tile) {
  // Undiscovered ruins in older saves receive their find on the first visit.
  let find = tile.discoveryFind ?? findKinds[Math.floor(random(state) * findKinds.length)];
  if (find === 'fighter' &&
      shipCount(state.units.filter(unit => unit.owner === state.current),'fighter') >= warshipLimits.fighter) {
    find = 'metal';
  }
  if (find === 'rocket' || find === 'fighter') {
    addUnit(state,state.current,tile.id,find === 'fighter' ? 'ship' : 'rocket',0,find === 'fighter' ? 'fighter' : undefined);
  } else {
    active(state).balance[find] += 2;
  }
  tile.discoveryFind = find;
  return discoveryFinds[find];
}

function discardInstalledCard(state: CampaignState, tile: Tile, card: Card) {
  const index = tile.tech.indexOf(card);
  if (index >= 0) state.discard.push(...tile.tech.splice(index,1));
}

function resolveTargetCard(state: CampaignState, tile: Tile, card: Card, handIndex?: number): {message: string; reward?: Reward} {
  const player = active(state);
  const name = cards[card].name;
  removeHandCard(player,handIndex ?? player.hand.indexOf(card));
  if (card === 'bastion' || card === 'industry' || card === 'shield' || card === 'depot' ||
      card === 'observatory' || card === 'hospital' || card === 'convoy') {
    tile.tech.push(card);
    return {message:'setzt „' + name + '“ bei ' + tile.name + ' ein'};
  }
  state.discard.push(card);
  switch (card) {
    case 'reserve':
      completeTerraformingStage(state,tile);
      return {message:'schließt mit dem Terraforming-Impuls eine Stufe auf ' + tile.name + ' ab'};
    case 'yard':
      tile.shipyard = true;
      return {message:'errichtet kostenlos eine Orbitalwerft bei ' + tile.name};
    case 'pact': {
      const account = fleetAccount(state,state.current);
      const cruiser = addUnit(state,state.current,tile.id,'ship',unitMoves.ship,'cruiser');
      cruiser.embarked = ['infantry'];
      cruiser.mercenaryTurns = 4;
      account.free++;
      account.total++;
      return {message:'heuert bei ' + tile.name + ' einen Söldnerkreuzer mit Infanterie an'};
    }
    case 'probe': {
      const targets = shuffled(state,neighbors(state,tile).filter(field => !field.revealed)).slice(0,3);
      for (const field of targets) field.revealed = true;
      return {message:'deckt mit der Sektorsonde ' + targets.length + ' Nachbarfelder auf'};
    }
    case 'repair': {
      const building = tile.bombardedBuilding!;
      const slots = surfaceSlots(tile);
      const sites = (tile.buildingSites ??= {});
      for (const [index,existing] of slots.entries()) if (existing && existing !== 'headquarters') sites[existing] = index;
      sites[building] = freeSurfaceSite(slots);
      (tile.production ??= []).push(building);
      delete tile.bombardedBuilding;
      return {message:'repariert „' + productionBuildings[building].name + '“ auf ' + tile.name};
    }
    case 'jammer':
      player.jammerReady = true;
      return {message:'bereitet einen Störsender für den nächsten Orbitangriff vor'};
    case 'salvage':
      tile.salvageCollected = true;
      player.balance.metal += 2;
      return {message:'birgt 2 Metall aus Asteroidentrümmern'};
    case 'retreat': {
      const rocket = state.units.find(unit => unit.owner === state.current && unit.at === tile.id && unit.kind === 'rocket')!;
      rocket.at = player.home;
      return {message:'holt ein Forschungsschiff per Notfallsprung zurück'};
    }
    case 'pioneers': {
      const ship = state.units.find(unit => unit.owner === state.current && unit.at === tile.id && unit.kind === 'rocket')!;
      state.units = state.units.filter(unit => unit !== ship);
      changeOwner(state,tile);
      tile.revealed = tile.visited = true;
      const reward = establishOutpost(player,tile);
      return {message:'gründet mit einer Pionierlandung einen Außenposten auf ' + tile.name,reward};
    }
    case 'tradeRoute':
      player.tradeRoutePurchases = 3;
      return {message:'öffnet einen Handelskorridor für drei Einkäufe'};
    case 'stationModule':
      tile.stationLevel = 2;
      return {message:'baut die Raumstation mit einem Stationsmodul auf Stufe 2 aus'};
    case 'veterans':
      adjustTroop(tile,'infantry',-1);
      adjustTroop(tile,'tank',1);
      return {message:'gliedert Infanterie auf ' + tile.name + ' zu einem Panzertrupp um'};
    default: throw new Error('Diese Karte hat keinen direkten Zieleffekt.');
  }
}

function establishOutpost(player: Player, tile: Tile): Reward | undefined {
  tile.outpost = true;
  const first = !player.engineerUsed;
  player.engineerUsed = true;
  if (first) return 'outpost';
}

function resolve(state: CampaignState, action: Action, site?: number, handIndex?: number, plan?: BattlePlan) {
  const player = active(state);
  const tileId = actionTile(state, action);
  const tile = tileId === undefined ? undefined : state.tiles[tileId];
  let message = '';
  let reward: Reward | undefined;
  const strength = battleStrength(state,action);
  const movementParty = action.kind === 'fly' || action.kind === 'academyAssault' ? armyShips(state,findUnit(state,action.unit)!) : [];
  const landingParty = action.kind === 'invade' ? groundAttackers(state,findUnit(state,action.unit)!) :
    action.kind === 'academyAssault' ? movementParty.filter(ship => ship.embarked?.length) : [];
  const orbitParty = action.kind === 'fly' && strength ? orbitAttackers(state,findUnit(state,action.unit)!) : [];
  if (action.kind !== 'land') player.balance.energy -= movementCost(action);
  if ('unit' in action && action.kind !== 'load' && action.kind !== 'unload') {
    const ships = Math.max(movementParty.length,landingParty.length,orbitParty.length);
    fleetAccount(state,state.current).free -= fleetManeuverCost(findUnit(state,action.unit)!,ships);
  }
  if (action.kind === 'decree') {
    const law = civicLaws[action.law];
    player.balance.culture -= civicLawCost(player,action.law);
    (player.laws ??= []).push(action.law);
    const level = civicLawLevel(player,action.law);
    message = level === 1 ? 'erlässt „' + law.name + '“'
      : 'baut „' + law.name + '“ auf Stufe ' + level + ' aus';
  } else if (action.kind === 'research') {
    player.balance.culture -= campaignResearchCost(state);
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
    const orders = (player.marketOrders ??= {});
    const prior = orders[action.resource];
    if (!prior || prior.kind === action.kind) {
      (orders[action.resource] ??= {kind:action.kind,prices:[]}).prices.push(Math.abs(money));
    } else {
      prior.prices.pop();
      if (!prior.prices.length) delete orders[action.resource];
    }
    if (action.kind === 'sell') player.marketBonusUsed = true;
    if (action.kind === 'buy') {
      player.marketDiscountUsed = true;
      if (player.tradeRoutePurchases) player.tradeRoutePurchases--;
    }
    const demand = (state.marketDemand ??= {});
    demand[action.resource] = Math.min(8,Math.max(-2,(demand[action.resource] ?? 0) + (action.kind === 'buy' ? 1 : -1)));
    message = (action.kind === 'buy' ? 'kauft ' : 'verkauft ') + quantity + ' ' + resourceNames[action.resource] +
      ' für ' + Math.abs(money) + ' Geld';
  } else if (action.kind === 'fly') {
    const unit = findUnit(state, action.unit)!;
    const origin = state.tiles[unit.at];
    const target = state.tiles[action.to];
    if (action.relayFree) player.relayUsed = true;
    const battle = strength ? orbitCombat(state,unit,target,strength,orbitParty,plan) : undefined;
    if (battle && !battle.advance) {
      message = 'kommt im Orbit bei ' + target.name + ' nicht durch' + (unit.army === undefined ? '' : ' · Armee ' + unit.army) + battle.note;
    } else {
      if (action.carry) embark(unit,origin,action.troop ?? 'infantry');
      if (!battle) for (const ship of movementParty) ship.at = target.id;
      if (!target.visited) reward = 'discovery';
      target.visited = target.revealed = true;
      const retreat = unit.kind === 'ship' ? disperseResearchShips(state,target,unit.owner) : '';
      if (target.wormholeTo !== undefined) {
        message = 'erreicht das Portal in Sektor (' + target.q + ', ' + target.r + ')';
        if (battle) message += battle.note;
        message += retreat;
        const traveller = movementParty.find(ship => state.units.includes(ship));
        if (traveller) {
          state.portalTransit = {action:{...action,unit:traveller.id},entrance:target.id,discovered:reward === 'discovery',...(battle ? {entranceBattle:true} : {})};
          const exits = portalExits(state);
          if (exits.some(exit => !exit.blocked)) {
            growLog(state,player.name + ' ' + message);
            if (exits.length === 1 && !exits[0].hostile) choosePortalExit(state,exits[0].tile.id);
            return;
          }
          delete state.portalTransit;
          message += ' · Alle Ausgänge sind blockiert.';
        }
      } else {
        message = (battle ? 'sichert den Orbit von ' : 'erreicht ') + target.name;
        if (unit.army !== undefined) message += ' · Armee ' + unit.army;
        if (battle) message += battle.note;
        message += retreat;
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
  } else if (action.kind === 'biosphere') {
    player.balance[action.from]--;
    player.balance[action.to]++;
    player.biosphereUsed = true;
    message = 'wandelt mit Biosphären-Tausch ' + resourceNames[action.from] + ' in ' + resourceNames[action.to] + ' um';
  } else if (action.kind === 'load') {
    const unit = findUnit(state,action.unit)!;
    const kind = action.troop ?? 'infantry';
    embark(unit,tile!,kind);
    message = 'lädt ' + troopNames[kind] + ' auf ' + vesselName(unit) + ' #' + unit.id;
  } else if (action.kind === 'land' || action.kind === 'invade' || action.kind === 'unload' || action.kind === 'academyAssault') {
    const unit = findUnit(state, action.unit)!;
    const destination = tile!;
    if (action.kind === 'academyAssault') {
      for (const ship of movementParty) ship.at = destination.id;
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
      const battle = strength ? groundCombat(state,landingParty,destination,strength,action.kind === 'invade' && !!action.order,plan) : undefined;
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
        delete destination.mercenaryInfantry;
        for (const carrier of battle?.survivors ?? landingParty) landTroops(carrier,destination);
        const verb = invasion ? 'erobert ' : destination.kind === 'gas' ? 'errichtet eine Gasstation bei ' : 'besiedelt ';
        message = verb + destination.name;
        if (destination.feature === 'nexus' && state.units.some(ship => ship.leased)) {
          const shortfall = stationTribute - moneyProduction(state,state.current);
          if (shortfall > 0) message += ' · Zentralflotte bleibt neutral · Noch nötig: ' + shortfall + ' Geld pro Runde';
        }
        if (action.kind === 'land') {
          const cost = settlementCost(state,destination);
          for (const resource of resources) player.balance[resource] -= cost[resource] ?? 0;
          if (terraformRequirement(destination)) {
            reward = establishOutpost(player,destination);
            if (destination.kind !== 'gas') message += ' · Außenposten gegründet';
          }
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
    if (tile.tech.includes('shield')) {
      discardInstalledCard(state,tile,'shield');
      completeAction(state,action,'bombardiert ' + name + ' · Schutzkuppel fängt den Treffer ab');
      return;
    }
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
        tile.bombardedBuilding = building;
        if (tile.buildingSites) delete tile.buildingSites[building];
      } else {
        const card = action.target as Card;
        tile.tech.splice(tile.tech.indexOf(card),1);
        if (card !== 'refinery') state.discard.push(card);
      }
    }
    if (action.target !== 'suppress' && action.target !== 'destroy') tile.bombardmentDamage = true;
    message = action.target === 'destroy' ? 'zerstört ' + name + ' · Planetentrümmer bleiben zurück'
      : 'bombardiert ' + name + (action.target === 'suppress' ? ' · Produktion lahmgelegt'
        : action.target === 'surface' ? ' · Oberfläche verwüstet' : ' · ' + bombardName(action.target) + ' getroffen');
  } else if (tile) {
    const cost = price(state, action, site)!;
    for (const resource of resources) player.balance[resource] -= cost[resource] ?? 0;
    if (site !== undefined && site > 0 && hasRaceAbility(state,'syntronen',0)) tile.syntronenSiteUsed = true;
    if (action.kind === 'outpost') {
      reward = establishOutpost(player,tile);
      message = 'errichtet den Außenposten auf ' + tile.name + ' wieder';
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
      ({message,reward} = resolveTargetCard(state,tile,action.card,handIndex));
    } else if (action.kind === 'buildProduction') {
      (tile.production ??= []).push(action.building);
      if (tile.bombardedBuilding === action.building) delete tile.bombardedBuilding;
      message = 'baut „' + productionBuildings[action.building].name + '“ auf ' + tile.name;
    } else if (action.kind === 'troop') {
      adjustTroop(tile,action.troop ?? 'infantry',1);
      message = 'rekrutiert ' + troopNames[action.troop ?? 'infantry'] + ' auf ' + tile.name;
    } else if (action.kind === 'shipyard' || action.kind === 'bunker') {
      tile[action.kind] = true;
      message = action.kind === 'shipyard' ? 'baut eine Orbitalwerft bei ' + tile.name : 'baut einen Bunker auf ' + tile.name;
    } else if (action.kind === 'station') {
      tile.stationOwner = state.current;
      message = 'baut eine Raumstation bei (' + tile.q + ', ' + tile.r + ')';
    } else if (action.kind === 'upgradeStation') {
      tile.stationLevel = 2;
      message = 'baut die Raumstation bei (' + tile.q + ', ' + tile.r + ') auf Stufe 2 aus';
    } else if (action.kind === 'rocket' || action.kind === 'ship') {
      const unit = addUnit(state,state.current,tile.id,action.kind === 'ship' ? 'ship' : 'rocket',0,action.kind === 'ship' ? action.shipClass : undefined);
      if (action.kind === 'ship' && hasRaceAbility(state,'insects',1)) player.broodDiscountUsed = true;
      message = 'baut ' + (action.kind === 'ship' ? 'einen ' : 'ein ') + vesselName(unit) + ' auf ' + tile.name;
    }
  }
  completeAction(state,action,message,reward,tileId);
}

function scoutDiscoveryBonus(state: CampaignState, unit: Unit) {
  const player = active(state);
  if (unit.kind !== 'rocket' || !hasRaceAbility(state,'avians',0) || player.scoutBonusUsed) return '';
  player.scoutBonusUsed = true;
  player.balance.energy++;
  return ' · +1 Energie durch Späherflug';
}

function completeAction(state: CampaignState, action: Action, message: string, reward?: Reward, tile?: number) {
  growLog(state, active(state).name + ' ' + message);
  reconcileStationFleet(state);
  tidyArmies(state);
  const selection = reward === 'research' ? drawResearch(state) : reward ? drawOffer(state) : [];
  if (reward && selection.length) state.offer = {
    cards:selection,exchanges:selection.map(() => rollCardExchange(state)),action,reward,
    ...(action.kind === 'land' && tile !== undefined ? {tile} : {})
  };
  else if (action.kind !== 'buy' && action.kind !== 'sell' && action.kind !== 'biosphere') finish(state);
}

function isPresent(state: CampaignState, index: number) {
  return state.tiles.some(tile => tile.owner === index) || state.units.some(unit => unit.owner === index);
}

function completeTerraformingStage(state: CampaignState, tile: Tile, breakdown?: RoundIncomeSource[][]) {
  tile.terraformPending = false;
  tile.terraforming++;
  const race = tile.owner === null ? undefined : state.players[tile.owner].race;
  if (race && isColony(tile) && !tile.spaceHabitat) tile.terraformArt = races[race].art;
  if (tile.owner !== null && tile.kind === 'habitat' && isColony(tile) && hasRaceAbility(state,'mycelia',1,tile.owner)) {
    for (const resource of ['energy','culture'] as const) {
      payRoundIncome(state.players[tile.owner],{resource,amount:1,label:'Sporen-Aussaat',location:tile.name},breakdown?.[tile.owner]);
    }
  }
  state.terraformStages++;
  growLog(state,tile.name + (tile.spaceHabitat ? ' erreicht Ausbaustufe ' + tile.terraforming + '.'
    : isColony(tile) ? ' ist jetzt vollständig terraformiert.' : ' erreicht Terraforming-Stufe ' + tile.terraforming + '.'));
}

function completeTerraforming(state: CampaignState, breakdown?: RoundIncomeSource[][]) {
  for (const tile of state.tiles) {
    if (tile.terraformPending && !isBlockaded(state,tile)) completeTerraformingStage(state,tile,breakdown);
  }
}

function decideEmpire(state: CampaignState) {
  if (state.imperator) {
    const { player, since } = state.imperator;
    const { held, active } = imperialControl(state, player);
    if (held >= coronationWorlds) delete state.imperator.startingTitle;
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

export function sectorIncome(state: CampaignState, tile: Tile, includeHeadquarters = false): RoundIncomeSource[] {
  const owner = tile.owner ?? tile.stationOwner;
  if (owner === undefined) return [];
  const sources: RoundIncomeSource[] = [];
  if (includeHeadquarters && tile.kind === 'home') {
    for (const resource of resources) {
      sources.push({resource,amount:headquartersIncome[resource],label:'Grundversorgung',location:'Hauptquartier'});
    }
  }
  if (tile.suppressed) return sources;
  const location = tile.spaceHabitat || tile.feature === 'dwarf' ? tile.name + ' (' + tile.q + ', ' + tile.r + ')' : tile.name;
  if (isBlockaded(state,tile)) {
    const convoy = tile.tech.includes('convoy') ? outpostIncome(tile) : undefined;
    if (convoy) {
      sources.push({resource:convoy.resource,amount:convoy.amount + convoy.terraformBonus,label:cards.convoy.name,location});
    } else if (hasRaceAbility(state,'mycelia',1,owner) && isColony(tile)) {
      const resource = income(tile);
      if (resource) sources.push({resource,amount:1,label:'Sporen-Aussaat',location});
    }
    return sources;
  }
  if (tile.feature === 'dwarf') return [{resource:'culture',amount:dwarfCultureYield,label:'Zwergplanet',location}];
  const outpost = outpostIncome(tile);
  if (outpost) {
    const {resource,amount,terraformBonus,label} = outpost;
    sources.push({resource,amount,label,location});
    if (terraformBonus > 0) sources.push({resource,amount:terraformBonus,label:'Terraforming',location});
    if (tile.tech.includes('depot')) sources.push({resource,amount:1,label:cards.depot.name,location});
    if (tile.kind === 'gas' && tile.tech.includes('refinery')) sources.push({resource:'energy',amount:1,label:cards.refinery.name,location});
  }
  if (tile.stationOwner !== undefined && tile.tech.includes('observatory')) {
    sources.push({resource:'culture',amount:1,label:cards.observatory.name,location:'Raumstation (' + tile.q + ', ' + tile.r + ')'});
  }
  if (tile.spaceHabitat) {
    const label = tile.kind === 'home' ? 'Heimathabitat' : 'Raumhabitat';
    sources.push({resource:'money',amount:1,label,location});
    if (tile.kind === 'home') sources.push({resource:'culture',amount:1,label,location});
  }
  for (const building of tile.production ?? []) {
    sources.push({resource:productionBuildings[building].resource,amount:productionYield(tile,building),
      label:productionBuildings[building].name,location});
    if (tile.tech.includes('industry')) {
      sources.push({resource:productionBuildings[building].resource,amount:productionYield(tile,building),label:cards.industry.name,location});
    }
  }
  return sources;
}

export function moneyProduction(state: CampaignState, player: number) {
  return state.tiles.filter(tile => tile.owner === player).flatMap(tile => sectorIncome(state,tile,true))
    .reduce((sum,source) => sum + (source.resource === 'money' ? source.amount : 0),0);
}

function reconcileStationFleet(state: CampaignState) {
  const owner = state.nexusOwner;
  const eligible = owner !== undefined && moneyProduction(state,owner) >= stationTribute;
  if (!eligible) {
    if (state.nexusPaid) growLog(state,'Ohne ausreichenden Tribut wird die Stationsflotte neutral.');
    neutralizeStationFleet(state);
    delete state.nexusPaid;
    return;
  }
  const leasedShips = state.units.filter(unit => unit.leased);
  if (!leasedShips.length) {
    delete state.nexusPaid;
    return;
  }
  state.nexusPaid = true;
  const fleet = leasedShips.filter(unit => unit.owner !== owner);
  if (!fleet.length) return;
  const account = fleetAccount(state,owner);
  for (const ship of fleet) {
    ship.owner = owner;
    delete ship.army;
  }
  if (!state.players[owner].stationMovesGranted) {
    account.free += fleet.length;
    account.total += fleet.length;
    state.players[owner].stationMovesGranted = true;
  }
  growLog(state,state.players[owner].name + ' übernimmt die Stationsflotte.');
}

function collectPlanetIncome(state: CampaignState, breakdown?: RoundIncomeSource[][]) {
  for (const tile of state.tiles) {
    const owner = tile.owner ?? tile.stationOwner;
    if (owner === undefined) continue;
    for (const source of sectorIncome(state,tile)) payRoundIncome(state.players[owner],source,breakdown?.[owner]);
  }
}


function startRound(state: CampaignState, breakdown?: RoundIncomeSource[][]) {
  state.round++;
  state.turn = 0;
  for (const unit of state.units) {
    unit.moves = roundMoves(unit);
    delete unit.commissioning;
  }
  for (const [index, player] of state.players.entries()) {
    delete player.passed;
    delete player.marketBonusUsed;
    delete player.marketDiscountUsed;
    delete player.marketOrders;
    delete player.scoutBonusUsed;
    delete player.broodDiscountUsed;
    delete player.relayUsed;
    delete player.biosphereUsed;
    delete player.fleetMovesBought;
    delete player.stationMovesGranted;
    if (state.nexusPaid && state.nexusOwner === index) player.stationMovesGranted = true;
    const total = state.units.filter(unit => unit.owner === index).reduce((sum,unit) => sum + roundMoves(unit),0);
    player.fleetMoves = {free:total,total};
    delete player.fleetAcademyUsed;
    player.harvested = [];
    const sources = breakdown?.[index];
    for (const resource of resources) {
      payRoundIncome(player,{resource,amount:headquartersIncome[resource],label:'Grundversorgung',location:'Hauptquartier'},sources);
    }
    if (state.nexusPaid && state.nexusOwner === index) payRoundIncome(player,{resource:'money',amount:-stationTribute,label:'Tribut der Zentralstation'},sources);
    if (state.imperator?.player === index) payRoundIncome(player,{resource:'energy',amount:1,label:'Imperatorbonus'},sources);
    if (hasRaceAbility(state,'greys',0,index)) payRoundIncome(player,{resource:'culture',amount:1,label:'Wissensnetz'},sources);
    if (hasRaceAbility(state,'rocks',0,index)) payRoundIncome(player,{resource:'metal',amount:1,label:'Gesteinsverarbeitung'},sources);
    if (hasRaceAbility(state,'avians',1,index) && colonies(state,index).filter(tile => !isBlockaded(state,tile)).length >= 3) {
      payRoundIncome(player,{resource:'metal',amount:1,label:'Himmelsrouten'},sources);
      payRoundIncome(player,{resource:'culture',amount:1,label:'Himmelsrouten'},sources);
    }
    for (const law of new Set(player.laws)) {
      payRoundIncome(player,{resource:civicLaws[law].resource,amount:civicLawLevel(player,law),label:civicLaws[law].name},sources);
    }
  }
  reconcileStationFleet(state);
  growLog(state, 'Runde ' + state.round + ' beginnt.');
}

function settleRound(state: CampaignState, breakdown?: RoundIncomeSource[][]) {
  reconcileStationFleet(state);
  collectPlanetIncome(state,breakdown);
  completeTerraforming(state,breakdown);
  for (const tile of state.tiles) {
    if (tile.suppressed && !isBlockaded(state,tile)) delete tile.suppressed;
    discardInstalledCard(state,tile,'industry');
    discardInstalledCard(state,tile,'convoy');
  }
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
  for (const player of state.players) {
    if ((player.race as string | undefined) !== 'khoran') continue;
    player.race = 'syntronen';
    player.name = player.name.replace(/\bKhoran\b/g,races.syntronen.name);
    const home = state.tiles[player.home];
    if (home) home.name = home.name.replace(/\bKhoran\b/g,races.syntronen.name);
  }
  state.log = state.log.map(entry => entry.replace(/\bKhoran\b/g,races.syntronen.name));
  for (const tile of state.tiles) {
    const savedTile = tile as Tile & { khoranSiteUsed?: true };
    if (savedTile.khoranSiteUsed) tile.syntronenSiteUsed = true;
    delete savedTile.khoranSiteUsed;
  }
  if (state.pending?.bonus) {
    active(state).balance.culture += 2;
  }
  delete state.pending;
  if (state.lastBattle && !Array.isArray(state.lastBattle.matches)) delete state.lastBattle;
  if (state.offer) state.offer.reward ??= 'discovery';
  if (!state.revisedDeck) {
    state.deck = state.deck.filter(card => card !== 'refinery');
    state.discard = state.discard.filter(card => card !== 'refinery');
    if (state.offer) {
      const {cards,exchanges} = state.offer;
      state.offer.cards = cards.filter(card => card !== 'refinery');
      state.offer.exchanges = exchanges?.filter((_,index) => cards[index] !== 'refinery');
    }
    for (const player of state.players) {
      for (let index = player.hand.length - 1; index >= 0; index--) {
        if (player.hand[index] === 'refinery') removeHandCard(player,index);
      }
    }
    for (const tile of state.tiles) {
      if (!tile.tech.includes('yard')) continue;
      tile.shipyard = true;
      tile.tech = tile.tech.filter(card => card !== 'yard');
      state.discard.push('yard');
    }
    state.revisedDeck = true;
  }
  if (!state.expandedCardRoster) {
    const existing = [...state.deck,...state.discard,...(state.offer?.cards ?? []),
      ...state.players.flatMap(player => player.hand),...state.tiles.flatMap(tile => tile.tech)];
    const missing = cardIds.flatMap(card =>
      Array<Card>(Math.max(0,cardCopiesPerType - existing.filter(item => item === card).length)).fill(card));
    const deckRoll = {rng:(state.seed ^ 0x85ebca6b) >>> 0};
    state.deck.push(...shuffled(deckRoll,missing));
    state.expandedCardRoster = true;
  }
  for (const player of state.players) {
    player.handExchanges = player.hand.map((_,index) => player.handExchanges?.[index] ?? rollCardExchange(state));
    const home = state.tiles[player.home];
    home.shipyard = true;
    if (player.race === 'lights') home.spaceHabitat = true;
    if (player.race) home.homeProductionBonus = races[player.race].homeProductionBonus;
  }
  if (state.offer) {
    const offer = state.offer;
    offer.exchanges = offer.cards.map((_,index) => offer.exchanges?.[index] ?? rollCardExchange(state));
  }
  for (const tile of state.tiles) {
    if ((tile.discoveryFind as string) === 'shuttle') tile.discoveryFind = 'fighter';
    if (tile.buildingSites) delete tile.buildingSites.shipyard;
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
    const legacy = unit as Unit & { used?: boolean; cargo?: boolean; troop?: Specialist; shuttle?: true };
    if (legacy.shuttle) {
      unit.kind = 'ship';
      unit.shipClass = 'fighter';
      delete legacy.shuttle;
    }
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
  for (const [owner,player] of state.players.entries()) {
    if (!player.fleetMoves && state.nexusPaid && state.nexusOwner === owner) player.stationMovesGranted = true;
    fleetAccount(state,owner);
  }
  const center = state.tiles.find(tile => tile.feature === 'nexus');
  if (center) initializeStationFleet(state,center);
  reconcileStationFleet(state);
  tidyArmies(state);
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
    if (home !== null && unit.owner >= 0 && unit.owner !== home) unit.at = state.players[unit.owner].home;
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

export function finishPlayerRound(state: CampaignState, { skipOffer = false } = {}): boolean {
  if (state.winner !== null || state.discarding || state.portalTransit || active(state).passed) return false;
  if (state.offer) {
    if (!skipOffer) return false;
    state.discard.push(...state.offer.cards);
    if (!state.offer.bonus) state.turnsPlayed++;
    delete state.offer;
  }
  active(state).passed = true;
  growLog(state, active(state).name + ' ist für diese Runde fertig.');
  advanceTurn(state);
  return true;
}

function advanceTurn(state: CampaignState) {
  expireMercenaries(state,state.current);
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

function expireMercenaries(state: CampaignState, owner: number) {
  let expired = 0;
  for (let index = state.units.length - 1; index >= 0; index--) {
    const unit = state.units[index];
    if (unit.owner !== owner || unit.mercenaryTurns === undefined) continue;
    if (--unit.mercenaryTurns > 0) continue;
    state.units.splice(index,1);
    expired++;
  }
  for (const tile of state.tiles) {
    if (!tile.mercenaryInfantry?.length || groundOwner(state,tile) !== owner) continue;
    const remaining = tile.mercenaryInfantry.map(turns => turns - 1).filter(turns => turns > 0);
    const losses = tile.mercenaryInfantry.length - remaining.length;
    tile.troops -= losses;
    expired += losses;
    if (remaining.length) tile.mercenaryInfantry = remaining;
    else delete tile.mercenaryInfantry;
  }
  if (expired) {
    tidyArmies(state);
    growLog(state,state.players[owner].name + ' · Söldnervertrag abgelaufen');
  }
}

export function describeAction(state: CampaignState, action: Action): string {
  const position = actionTile(state, action);
  const tile = position === undefined ? undefined : state.tiles[position];
  const unit = 'unit' in action ? findUnit(state, action.unit) : undefined;
  switch (action.kind) {
    case 'fly': {
      const vessel = unit?.army !== undefined ? 'Armee ' + unit.army : unit ? vesselName(unit) : 'Einheit';
      if (unit?.kind === 'ship' && hasHostileShips(state,action.to)) {
        return unit.at === action.to ? 'Orbit angreifen' + (unit.army === undefined ? '' : ' · ' + vessel) :
          'Orbit angreifen · ' + vessel + ' aus ' + state.tiles[unit.at].name;
      }
      if (unit?.kind === 'ship' && canRaidResearchShips(state,action.to)) {
        return 'Forschungsschiffe vertreiben · ' + vessel;
      }
      if (action.viaWormhole) return 'Portal nutzen · ' + vessel;
      const origin = state.tiles[unit!.at];
      return vessel + ' aus ' + (origin.wormholeTo !== undefined ? 'Portal' : origin.name) +
        (action.carry ? ' mit ' + troopNames[action.troop ?? 'infantry'] : '');
    }
    case 'land': return settlementName(tile);
    case 'invade': return action.order ? 'Bodenangriff mit Landungsbefehl' :
      tile?.feature === 'nexus' ? 'Zentralstation einnehmen' : tile?.kind === 'gas' ? 'Gasstation einnehmen' : 'Bodenangriff starten';
    case 'load': return troopNames[action.troop ?? 'infantry'] + ' einladen';
    case 'unload': return troopNames[action.troop ?? 'infantry'] + ' absetzen';
    case 'harvest': return orbitalHarvestYield(state,tile!) + ' ' + resourceNames[income(tile!)!] + ' fördern';
    case 'outpost': return 'Außenposten wiedererrichten';
    case 'shipyard': return 'Orbitalwerft bauen';
    case 'bunker': return 'Bunker bauen';
    case 'buildProduction': return productionBuildings[action.building].name + ' bauen';
    case 'decree': return civicLaws[action.law].name + ' · Stufe ' + (civicLawLevel(active(state),action.law) + 1);
    case 'research': return 'Technologien erforschen';
    case 'fleetAcademy': return 'Flottenakademie erforschen';
    case 'academyAssault': return tile?.feature === 'nexus' ? 'Anfliegen und Zentralstation einnehmen' : 'Anfliegen und Bodenangriff starten';
    case 'station': return 'Raumstation bauen';
    case 'upgradeStation': return 'Raumstation auf Stufe 2 ausbauen';
    case 'biosphere': return 'Biosphären-Tausch';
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
    case 'tech': return cards[action.card].name + ' einsetzen';
  }
}
