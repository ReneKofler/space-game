import { afterRenderEffect, Component, computed, effect, ElementRef, OnDestroy, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Amount, Icon } from './graphics';
import { cardArtworkImage, cardArtworkPosition, PlayingCard } from './playing-card';
import { BattleView } from './battle-view';
import { raceDescriptions, raceIds, races } from './races';
import { cardCopiesPerType, cardIds, cards, colors, planetKinds, resourceNames, resources, starts, worldTypes } from './campaign-data';
import type { Resource } from './campaign-data';
import { battleTarget, botTurn, strategyNames } from './campaign-bots';
import { abilitySampleLimit } from './simulation';
import type { AbilityResult, SimulationConfig, SimulationReport } from './simulation';
import {
  abilityRace, actionTile, available, availableResearchCards, battleStrength, beginAction, buyFleetMove, canAttack, canRaidResearchShips, canFoundHabitat, canHarvestFrom, chooseCard, choosePortalExit, civicLawCost, civicLawLevel, civicLaws, describeAction, exchangeCard, extraStartResources, fleetMovement, fleetMoveCulture,
  combatDieCap, constructionCosts, coronationWorlds, discoveryFinds, dwarfCultureYield, finalTerraformCulture, findUnit, finishPlayerRound, fleetAcademyBlocker, fleetAcademyColonies, fleetAcademyCost, flightBlocker, freeSurfaceSite, groundOwner, handLimit, handLimitCardActions, hasHostileShips, headquartersIncome, imperialControl, isBlockaded, isColony,
  isPlayerCount, marketMoneyChange, maxCivicLevel, moneyProduction, movementAvailable, movementCost, newCampaign, orbitalHarvestYield, outpostIncome, playerCounts, portalExits, price, productionBuildings, productionKinds, productionYield,
  playerTroops, reignRounds, researchCost, rewardCardActions, rewardReasons, restoreCampaign, rocketLimit, roundIncomeDetails, sectorIncome, shipCount, surfaceCultureCost, stationTribute, surfaceBuildingNames, surfaceBuildings, surfaceCapacity, surfaceSlots,
  terraformBlocker, terraformRequirement, transportCapacity, troopCount, troopKinds, troopLimits, troopNames, unitMoves, unitsInFlightRange, useHandLimitCard, useRewardCard, vesselName, victoryWorlds, warshipClasses, warshipKinds, warshipLimits
} from './campaign';
import type { Action, ActionCost, BattleReport, CampaignState, CivicLaw, Pilot, PlayerCount, RewardCardAction, Seat, StartRules, SurfaceBuilding, Tile, TroopKind, Unit, WarshipClass } from './campaign';
import type { Card, StartCard } from './campaign-data';
import type { Race } from './races';
import type { Simulation, Statistic } from './campaign-bots';

const localKey = 'orbita-campaign-duel';
const saveKeys = [localKey,'orbita-campaign-v2','orbita-campaign-v1'];
const initialSeats: Seat[] = [
  { name: races.humans.name, pilot: 'human', race:'humans' },
  { name: races.greys.name, pilot: 'balanced', race:'greys' },
  { name: races.shells.name, pilot: 'balanced', race:'shells' }
];
const sectorPortraits = {
  nexus:'0% 0%', pulsar:'50% 0%', nebula:'100% 0%',
  ruins:'0% 50%', dwarf:'50% 50%', station:'100% 50%',
  habitat:'0% 100%', asteroid:'50% 100%', portal:'100% 100%'
} as const;
function raceSeatName(roster: readonly (Race | undefined)[], index: number) {
  const race = roster[index];
  if (!race) return undefined;
  const shared = roster.some((other,seat) => seat !== index && other === race);
  return races[race].name + (shared ? ' ' + (index + 1) : '');
}
type Panel = 'simulation' | 'rules' | 'log' | 'civics';
type ActionPanel = 'tile' | 'market' | 'cards';
type ConstructionGuideEntry = { name: string; cost: ActionCost; location: string; artwork?: string };
type SectorForces = { owner: number; rockets: number; ships: number; ground: number; cargo: number; mercenaries: number[];
  shipClasses: Partial<Record<WarshipClass,number>>; troopCargo: Partial<Record<TroopKind,number>> };
type UnitMarker = { icon: string; label: string; count: number; owner: number | null };
type Flight = Extract<Action,{kind:'fly'}>;
type FlightGesture = {
  pointer: number; origin: number; icon: string; startX: number; startY: number;
  x: number; y: number; dragging: boolean; target?: number;
};
const buildingActions = new Set<Action['kind']>(['bunker','tech']);
const actionsKeepingSectorOpen = new Set<Action['kind']>([
  'outpost','terraform','shipyard','bunker','station','upgradeStation','buildProduction',
  'habitat','tech','ship','rocket','troop','load','unload'
]);
const flightActions = new Set<Action['kind']>(['fly','academyAssault']);
const unitActions = new Set<Action['kind']>(['rocket','ship','troop','load','unload']);
const buildingArt: Record<SurfaceBuilding,string> = {
  headquarters:'headquarters',outpost:'outpost',bunker:'bunker',
  bank:'bank',plant:'power-plant',refinery:'metal-refinery',university:'university'
};
const troopArt: Record<TroopKind,string> = {infantry:'infantry',tank:'tank',swarm:'drone-swarm'};
const buildingNotes: Partial<Record<Action['kind'],string>> = {
  land: 'Das Forschungsschiff wird für die Besiedlung verbraucht.',
  habitat: 'Das Forschungsschiff wird für die Gründung verbraucht. Nach zwei Ausbaustufen zählt das Habitat als Kolonie.',
  outpost: 'Liefert Rohstoffe und ermöglicht Terraforming.',
  shipyard: 'Ermöglicht Schiffbau und Rekrutierung. Belegt keinen Bauplatz auf der Oberfläche.',
  bunker: 'Fängt bei einem Bodenangriff den ersten Treffer ab.',
  station: 'Sperrt den Sektor für feindliche Forschungsschiffe. Verteidigt den Orbit mit einem Würfel.',
  upgradeStation: '+1 auf den höchsten Verteidigungswürfel im Orbit.'
};
type ChromeInstallPrompt = Event & { prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }> };

@Component({
  selector: 'orbita-root',
  imports: [FormsModule, NgTemplateOutlet, Amount, Icon, PlayingCard, BattleView],
  host: {
    '(window:beforeinstallprompt)': 'captureInstall($event)',
    '(window:appinstalled)': 'installPrompt.set(null)'
  },
  templateUrl: './campaign-app.html',
  styleUrl: './campaign-app.css'
})
export class CampaignApp implements OnDestroy {
  readonly modal = viewChild.required<ElementRef<HTMLDialogElement>>('modal');
  readonly raceDetailsModal = viewChild.required<ElementRef<HTMLDialogElement>>('raceDetailsModal');
  readonly cardDetailsModal = viewChild.required<ElementRef<HTMLDialogElement>>('cardDetailsModal');
  readonly boardViewport = viewChild<ElementRef<HTMLElement>>('boardViewport');
  readonly zoomLevels = [{scale:1,label:'1×'},{scale:1.35,label:'1,35×'},{scale:1.75,label:'1,75×'}];
  readonly zoomLevel = signal(0);
  readonly actionModal = viewChild<ElementRef<HTMLElement>>('actionModal');
  readonly portalPrompt = viewChild<ElementRef<HTMLElement>>('portalPrompt');
  readonly cardHeading = viewChild<ElementRef<HTMLElement>>('cardHeading');
  readonly rewardTargetHeading = viewChild<ElementRef<HTMLElement>>('rewardTargetHeading');
  readonly actionPanel = signal<ActionPanel | null>(null);
  readonly combat = signal<{report: BattleReport; animate: boolean; following?: BattleReport} | undefined>(undefined);
  readonly fieldTab = signal<'orbit' | 'planet' | 'units'>('orbit');
  readonly planetView = computed(() => this.fieldTab() === 'planet');
  readonly selectedSite = signal<number | undefined>(undefined);
  readonly installPrompt = signal<ChromeInstallPrompt | null>(null);
  readonly actionOpen = computed(() => !!this.combat() || !!this.actionPanel() || (this.activeHuman() && this.resolving()));
  readonly fieldPage = computed(() => this.actionPanel() === 'tile' && !this.combat() && !this.resolving());
  readonly cardsPage = computed(() => this.actionPanel() === 'cards' && !this.combat() && !this.resolving());
  readonly marketPage = computed(() => this.actionPanel() === 'market' && !this.combat() && !this.resolving());
  readonly eventPage = computed(() => !!this.combat() || (this.activeHuman() && this.resolving()));
  readonly boardPage = computed(() => this.fieldPage() || this.eventPage() || this.cardsPage() || this.marketPage());
  private actionTrigger?: HTMLElement;
  readonly flightGesture = signal<FlightGesture | undefined>(undefined);
  private ignoreFlightClick = false;
  readonly hasSavedCampaign = signal(false);
  readonly state = signal(this.load());
  private readonly incomeDetails = computed(() => roundIncomeDetails(this.state()));
  readonly roundIncome = computed(() => this.incomeDetails()?.map(income => income.totals));
  readonly current = computed(() => this.state().players[this.state().current]);
  readonly canOpenMarket = computed(() => this.activeHuman() && !this.actionOpen());
  readonly canTrade = computed(() => this.marketPage() && this.activeHuman());
  readonly fleetMoves = computed(() => {
    const state = this.state();
    return state.players.map((_,owner) => fleetMovement(state,owner));
  });
  readonly currentFleetMoves = computed(() => this.fleetMoves()[this.state().current].free);
  readonly rocketLimit = rocketLimit;
  readonly troopLimits = troopLimits;
  readonly warshipLimits = warshipLimits;
  readonly selected = signal(this.suggestedTile(this.state()));
  readonly tile = computed(() => this.state().tiles[this.selected()]);
  readonly sites = computed(() => surfaceSlots(this.tile()));
  readonly extraBuildings = computed(() => surfaceBuildings(this.tile()).filter(building => !this.sites().includes(building)));
  readonly lockedSites = computed(() => Array.from(
    {length:surfaceCapacity(this.tile()) - this.sites().length},
    (_,index) => ({
      number:this.sites().length + index,
      stage:this.tile().terraforming + index + 1
    })
  ));
  readonly fullSurfaceReason = computed(() => this.lockedSites().length
    ? 'Die nächste abgeschlossene Terraforming-Stufe öffnet einen Bauplatz.'
    : 'Alle Bauplätze sind belegt.');
  readonly buildingArt = buildingArt;
  readonly shipyardArt = 'orbital-shipyard';
  readonly troopArt = troopArt;
  readonly warshipClasses = warshipClasses;
  readonly warshipKinds = warshipKinds;
  siteCultureSurcharge(site: number) { return surfaceCultureCost(this.state(),this.tile(),site); }
  readonly buildSite = computed(() => {
    const slot = this.selectedSite();
    return slot !== undefined && slot > 0 && this.sites()[slot] === null ? slot : freeSurfaceSite(this.sites());
  });
  readonly popupTile = computed(() => {
    const state = this.state();
    if (state.offer) {
      const id = actionTile(state, state.offer.action);
      return id === undefined ? undefined : state.tiles[id];
    }
    return this.actionPanel() === 'tile' ? this.tile() : undefined;
  });
  readonly replacement = signal<number | undefined>(undefined);
  readonly rewardTarget = signal<number | null>(null);
  readonly rewardActions = computed(() => {
    const state = this.state();
    if (state.discarding) return this.current().hand.map((_,index) => handLimitCardActions(state,index));
    return state.offer?.cards.map((_,index) => rewardCardActions(state,index)) ?? [];
  });
  readonly rewardChoice = computed(() => {
    const index = this.rewardTarget();
    if (index === null) return undefined;
    const state = this.state();
    const card = (state.discarding ? this.current().hand : state.offer?.cards)?.[index];
    return card ? {index,card,actions:this.rewardActions()[index]} : undefined;
  });
  readonly paused = signal(false);
  readonly panel = signal<Panel>('rules');
  readonly cardSeat = signal(0);
  readonly cardDetails = signal<Card | StartCard>('reserve');
  readonly cardDetailsName = computed(() => ({...starts,...cards})[this.cardDetails()].name);
  readonly cardPlayer = computed(() => this.state().players[this.cardSeat()]);
  readonly canPlayHand = computed(() => this.cardsPage() && this.activeHuman() && this.state().current === this.cardSeat());
  readonly cardExchangeNotice = signal('');
  private cardExchangeTimer?: ReturnType<typeof setTimeout>;
  readonly civicSeat = signal(0);
  readonly civicPlayer = computed(() => this.state().players[this.civicSeat()]);
  readonly canManageCivics = computed(() => this.activeHuman() && this.state().current === this.civicSeat() && !this.actionOpen());
  readonly fleetMoveCulture = fleetMoveCulture;
  readonly maxCivicLevel = maxCivicLevel;
  readonly fleetMoveBlocker = computed(() => {
    if (!this.state().units.some(unit => unit.owner === this.civicSeat() && !unit.commissioning)) return 'Kein einsatzbereites Schiff.';
    if (!this.canManageCivics()) return 'Im eigenen Zug verfügbar.';
    const missingCulture = fleetMoveCulture - this.civicPlayer().balance.culture;
    return missingCulture > 0 ? 'Fehlt · ' + missingCulture + ' Kultur' : undefined;
  });
  readonly civicOptions = computed(() => (Object.keys(civicLaws) as CivicLaw[]).map(law => ({
    ...civicLaws[law], law, level:civicLawLevel(this.civicPlayer(),law), cost:civicLawCost(this.civicPlayer(),law),
    enabled:this.canManageCivics() && this.moves().some(move => move.kind === 'decree' && move.law === law)
  })));
  readonly canResearch = computed(() => this.canManageCivics() && this.moves().some(move => move.kind === 'research'));
  readonly researchCulture = computed(() => researchCost(abilityRace(this.state(),this.civicSeat())));
  readonly researchChoices = computed(() => Math.min(3,availableResearchCards(this.state())));
  readonly fleetAcademyCost = fleetAcademyCost;
  readonly fleetAcademyColonies = fleetAcademyColonies;
  readonly academyBlocker = computed(() => fleetAcademyBlocker(this.state(),this.civicSeat()) ??
    (this.canManageCivics() && !this.resolving() ? undefined : 'Forschung ist im eigenen Zug verfügbar.'));
  readonly technologyChoice = signal<Card | null>(null);
  readonly technologyTargets = computed(() => {
    const card = this.technologyChoice();
    if (!card || !this.canPlayHand()) return [];
    const state = this.state();
    return available(state,{showUnaffordableConstruction:true}).flatMap(action => {
      if (action.kind !== 'tech' || action.card !== card) return [];
      const tile = state.tiles[action.tile];
      return [{
        action, tile,
        label: this.tileName(tile) + ' (' + tile.q + ', ' + tile.r + ')',
        missing: this.missingResources(price(state,action))
      }];
    });
  });
  readonly ownHandVisible = computed(() => {
    const state = this.state();
    return this.cardPlayer().pilot === 'human' &&
      (this.cardSeat() === state.current || state.players.filter(player => player.pilot === 'human').length === 1);
  });
  readonly dialogOpen = signal(false);
  readonly cards = cards;
  readonly cardIds = cardIds;
  readonly cardCopiesPerType = cardCopiesPerType;
  readonly cardArtworkPosition = cardArtworkPosition;
  readonly cardArtworkImage = cardArtworkImage;
  readonly resourceNames = resourceNames;
  readonly starts = starts;
  readonly colors = colors;
  readonly handLimit = handLimit;
  readonly unitMoves = unitMoves;
  readonly transportCapacity = transportCapacity;
  readonly rewardReasons = rewardReasons;
  readonly planetKinds = planetKinds;
  readonly planetTypeGuide = [
    {...worldTypes.gaia,description:'Erdähnlicher Planet. Mit Außenposten liefert er pro Runde Kultur.'},
    {...worldTypes.ocean,description:'Wasser- oder eisbedeckter Planet. Mit Außenposten liefert er pro Runde Kultur.'},
    {...worldTypes.rock,description:'Felsiger Planet. Mit Außenposten liefert er pro Runde Metall.'},
    {...worldTypes.gas,description:'Gasplanet. Ohne Außenposten können Schiffe je Runde 3 Energie aus dem Orbit fördern. Mit Außenposten entsteht ein automatischer Energieertrag.'},
    {...worldTypes.habitat,description:'Künstliche Heimat- oder Koloniebasis im All. Sie liefert pro Runde 1 Geld, außerhalb der Astari-Heimat zusätzlich Kultur.'}
  ];
  readonly troopKinds = troopKinds;
  readonly troopNames = troopNames;
  readonly troopCount = troopCount;
  readonly resources = resources;
  readonly battleTarget = battleTarget;
  readonly reignRounds = reignRounds;
  readonly coronationWorlds = coronationWorlds;
  readonly victoryWorlds = victoryWorlds;
  readonly isColony = isColony;
  readonly terraformRequirement = terraformRequirement;
  readonly dwarfCultureYield = dwarfCultureYield;
  readonly finalTerraformCulture = finalTerraformCulture;
  readonly strategies = strategyNames;
  readonly pilots: { value: Pilot; label: string }[] = [
    { value:'human', label:'Mensch' }, { value:'balanced', label:'Bot · Ausgewogen' },
    { value:'industry', label:'Bot · Industrie' }, { value:'aggressive', label:'Bot · Expansion' }
  ];
  readonly setupPilots: Pilot[] = initialSeats.slice(0,2).map(seat => seat.pilot);
  readonly playerCounts = playerCounts;
  readonly setupThirdPilot = signal<Pilot | 'inactive'>('inactive');
  readonly setupSeats = initialSeats;
  readonly setupOpen = signal(false);
  readonly setupHeading = viewChild<ElementRef<HTMLElement>>('setupHeading');
  readonly setupRaceSeat = signal(0);
  readonly raceDetails = signal<Race>('humans');
  readonly raceOptions = signal<Race[]>(initialSeats.map(seat => seat.race!));
  readonly races = races;
  readonly raceDescriptions = raceDescriptions;
  readonly raceIds = raceIds;
  readonly stationTribute = stationTribute;
  readonly combatDieCap = combatDieCap;
  readonly stationProduction = computed(() => {
    const state = this.state();
    return state.nexusOwner === undefined ? 0 : moneyProduction(state,state.nexusOwner);
  });
  readonly sectorProduction = computed(() => {
    const sources = sectorIncome(this.state(),this.tile(),true);
    return resources.map(resource => ({resource,amount:sources.reduce((sum,entry) =>
      sum + (entry.resource === resource ? entry.amount : 0),0)})).filter(item => item.amount > 0);
  });
  biosphereFrom: Resource = 'culture';
  biosphereTo: Resource = 'money';
  readonly hasBiosphere = computed(() => abilityRace(this.state()) === 'mycelia');
  exchangeBiosphere() { this.take({kind:'biosphere',from:this.biosphereFrom,to:this.biosphereTo}); }
  readonly sectorPortraits = sectorPortraits;
  readonly unitGuide: ConstructionGuideEntry[] = [
    ...warshipKinds.map(kind => ({name:warshipClasses[kind].name,cost:warshipClasses[kind],location:'Eigene Orbitalwerft',artwork:kind})),
    { name:'Forschungsschiff', cost:constructionCosts.rocket, location:'Eigene Orbitalwerft', artwork:'research-ship' },
    { name:'Infanterie', cost:constructionCosts.troop, location:'Eigene Orbitalwerft', artwork:'infantry' },
    { name:'Panzer', cost:constructionCosts.tank, location:'Eigene Orbitalwerft', artwork:'tank' },
    { name:'Drohnenschwarm', cost:constructionCosts.swarm, location:'Eigene Orbitalwerft', artwork:'drone-swarm' }
  ];
  readonly buildingGuide: ConstructionGuideEntry[] = [
    { name:'Außenposten', cost:constructionCosts.outpost, location:'Eigener besiedelter Planet', artwork:'outpost' },
    { name:'Orbitalwerft', cost:constructionCosts.shipyard, location:'Orbit eines eigenen Außenpostens', artwork:this.shipyardArt },
    { name:'Bunker', cost:constructionCosts.bunker, location:'Eigener Außenposten', artwork:'bunker' },
    ...productionKinds.map(kind => ({name:productionBuildings[kind].name,cost:productionBuildings[kind],
      location:'Heimatbasis oder eigener Außenposten',artwork:buildingArt[kind]})),
    { name:'Raumstation', cost:constructionCosts.station, location:'Freier Raumsektor mit eigenem Schiff, ohne Portal oder Zentralstation', artwork:'space-station' }
  ];
  setupSeed = 0;
  setupRules: StartRules = {};
  readonly extraStartResources = extraStartResources;

  readonly moves = computed(() => available(this.state()));
  readonly destinations = computed(() => {
    const state = this.state();
    const tiles = new Set<number>();
    for (const move of this.moves()) {
      const destination = actionTile(state, move);
      if (destination !== undefined) tiles.add(destination);
    }
    return tiles;
  });
  readonly boardFlights = computed(() => {
    const state = this.state();
    const groups = new Map<string,Map<number,Flight>>();
    for (const move of this.moves()) {
      if (move.kind !== 'fly' || move.carry) continue;
      const unit = findUnit(state,move.unit)!;
      const key = unit.at + ':' + (unit.kind === 'ship' ? 'warship' : 'rocket');
      const flights = groups.get(key) ?? new Map<number,Flight>();
      const previous = flights.get(move.to);
      if (!previous || (previous.viaWormhole && !move.viaWormhole) ||
          (previous.viaWormhole === move.viaWormhole &&
            (unit.embarked?.length ?? 0) > (findUnit(state,previous.unit)!.embarked?.length ?? 0))) {
        flights.set(move.to,move);
      }
      groups.set(key,flights);
    }
    return groups;
  });
  readonly flightTargets = computed(() => {
    const gesture = this.flightGesture();
    return gesture?.dragging ? this.boardFlights().get(gesture.origin + ':' + gesture.icon) : undefined;
  });
  readonly attackDestinations = computed(() => {
    const state = this.state();
    return new Set(this.moves().flatMap(move => move.kind === 'fly' && (hasHostileShips(state,move.to) || canRaidResearchShips(state,move.to)) ? [move.to] : []));
  });
  readonly canBuyAttackMove = computed(() => {
    const state = this.state();
    const tile = this.tile();
    if (!this.fieldPage() || this.fieldTab() !== 'orbit' || !this.activeHuman() || tile.kind === 'home' ||
        this.currentFleetMoves() || !hasHostileShips(state,tile.id)) return false;
    return unitsInFlightRange(state,tile).some(unit => unit.kind === 'ship' && !unit.commissioning);
  });
  readonly warshipStatus = computed(() => {
    const state = this.state();
    const sectors = new Map<number,string[]>();
    for (const unit of state.units) {
      if (unit.kind !== 'ship' || unit.owner !== state.current) continue;
      const reason = unit.commissioning ? 'ab der nächsten Runde einsatzbereit'
        : !movementAvailable(state,unit) ? 'keine Flottenzüge mehr'
        : !this.current().balance.energy ? 'für den Flug fehlt 1 Energie' : undefined;
      if (reason) {
        const status = sectors.get(unit.at) ?? [];
        status.push(this.vesselName(unit) + ' · ' + reason);
        sectors.set(unit.at,status);
      }
    }
    return sectors;
  });
  readonly marketIncome = computed(() => {
    const income = this.incomeDetails()?.[this.state().current];
    return resources.map(resource => ({
      resource, name:resourceNames[resource], total:income?.totals[resource] ?? 0,
      sources:income?.sources.filter(source => source.resource === resource) ?? []
    }));
  });
  readonly marketRows = computed(() => {
    const moves = this.canTrade() ? this.moves() : [];
    return (['energy','metal','culture'] as const).map(resource => ({
      resource, name:resourceNames[resource],
      offers: (['sell','buy'] as const).map(kind => {
        const action = {kind,resource,quantity:1} as const;
        const money = marketMoneyChange(this.state(),action);
        return {
          action, label: this.actionName(action) + (kind === 'buy' ? ' für ' : ' und erhalten ') + Math.abs(money) + ' Geld',
          available: moves.some(move => move.kind === kind && move.resource === resource),
          money
        };
      })
    }));
  });
  readonly tileMoves = computed(() => {
    const state = this.state();
    const selected = this.selected();
    const moves = available(state,{showUnaffordableConstruction:true});
    return moves.filter(move => actionTile(state, move) === selected);
  });
  readonly shownTileMoves = computed(() => this.tileMoves().filter(move => {
    if (move.kind === 'buildProduction' || move.kind === 'terraform' || move.kind === 'outpost') return false;
    if (unitActions.has(move.kind)) return this.fieldTab() === 'units';
    const stationUpgrade = move.kind === 'tech' && this.tile().stationOwner !== undefined;
    return this.fieldTab() === (buildingActions.has(move.kind) && !stationUpgrade ? 'planet' : 'orbit');
  }));
  readonly outpostAction = computed(() => {
    const tile = this.tile();
    if (!tile.revealed || !terraformRequirement(tile)) return undefined;
    const action = {kind:'outpost',tile:tile.id} as const;
    const cost = this.cost(action)!;
    const missing = this.missingResources(cost);
    const reason = tile.outpost ? 'Auf diesem Feld steht bereits ein Außenposten.'
      : !this.activeHuman() ? 'Der Bau ist im eigenen Zug verfügbar.'
      : tile.owner === null ? 'Besiedle den Planeten zuerst.'
      : tile.owner !== this.state().current ? 'Der Bau ist auf einem eigenen Planeten oder Habitat möglich.'
      : this.blockaded() ? 'Räume zuerst den feindlichen Orbit.'
      : missing ? 'Fehlt · ' + missing : undefined;
    return {action,cost,reason};
  });
  readonly terraformAction = computed(() => {
    const tile = this.tile();
    if (!tile.revealed || !terraformRequirement(tile) || !this.activeHuman()) return undefined;
    const action = {kind:'terraform',tile:tile.id} as const;
    const cost = this.cost(action);
    const missing = this.missingResources(cost);
    const reason = terraformBlocker(this.state(),tile) ?? (missing ? 'Fehlt · ' + missing : undefined);
    return {action,reason,energy:cost?.energy ?? 0,metal:cost?.metal ?? 0,culture:cost?.culture ?? 0};
  });
  readonly unavailableTileMoves = computed(() => {
    const state = this.state();
    const tile = this.tile();
    if (!this.activeHuman()) return [];
    const race = abilityRace(state);
    const options: {name: string; reason: string; detail?: string; artwork?: string; flight?: boolean}[] = [];
    const moves = new Set(this.tileMoves().map(action => action.kind));
    const add = (kind: Action['kind'], name: string, reason?: string) => {
      if (reason && !moves.has(kind)) {
        const artwork = kind === 'rocket' ? 'research-ship' : kind === 'ship' ? 'cruiser' : kind === 'troop' ? troopArt.infantry :
          kind === 'station' || kind === 'upgradeStation' ? 'space-station'
          : kind === 'shipyard' ? this.shipyardArt : kind === 'bunker' ? buildingArt.bunker : undefined;
        options.push({name,reason,detail:buildingNotes[kind],artwork,flight:flightActions.has(kind)});
      }
    };
    const defender = groundOwner(state,tile);
    const owned = defender === state.current;
    const habitable = terraformRequirement(tile) > 0;
    const settlement = habitable || tile.feature === 'dwarf';
    const home = tile.kind === 'home';
    const orbit = state.units.filter(unit => unit.at === tile.id);
    const ownFleet = state.units.filter(unit => unit.owner === state.current);
    if (this.fieldTab() === 'orbit' && (!home || !ownFleet.some(unit => unit.at === tile.id))) {
      add('fly',hasHostileShips(state,tile.id) ? 'Orbit angreifen' : canRaidResearchShips(state,tile.id) ? 'Forschungsschiffe vertreiben' : 'Sektor anfliegen',flightBlocker(state,tile));
    }
    if (!tile.revealed) return options;
    const rockets = orbit.filter(unit => unit.owner === state.current && unit.kind === 'rocket');
    const carriers = orbit.filter(unit => unit.owner === state.current && transportCapacity(unit) > 0);
    const loadedCarriers = carriers.filter(unit => unit.embarked?.length);
    const transportReadiness = (units: Unit[]) => units.every(unit => unit.commissioning)
      ? 'Die Transporter sind ab der nächsten Runde einsatzbereit.' : undefined;
    const colonizers = rockets;
    const colonizerBlocker = !colonizers.length ? 'Du brauchst ein Forschungsschiff in diesem Sektor.'
      : colonizers.every(unit => unit.commissioning) ? 'Die Forschungsschiffe sind ab der nächsten Runde einsatzbereit.' : undefined;
    const blocked = hasHostileShips(state,tile.id);
    const blockade = blocked ? 'Der Orbit ist durch den Gegner blockiert.' : undefined;
    const truce = state.imperator && defender !== null && !owned && !canAttack(state,state.current,defender)
      ? 'Während der Regentschaft gilt zwischen euch Waffenruhe.' : undefined;
    const ownership = owned ? undefined : tile.owner === null
      ? 'Lande zuerst mit einem Forschungsschiff, um den Planeten zu besiedeln.' : 'Erobere den Planeten zuerst.';
    const energy = this.current().balance.energy;
    const missingEnergy = (required: number) => energy < required ? 'Fehlt · ' + (required - energy) + ' Energie' : undefined;
    const fleetMoves = this.currentFleetMoves() ? undefined : 'Das gemeinsame Flottenkonto ist aufgebraucht.';
    if (this.planetView()) {
      const noSpace = this.buildSite() < 0 ? this.fullSurfaceReason() : undefined;
      const needsOutpost = ownership ?? blockade ?? (tile.outpost ? noSpace : 'Baue zuerst einen Außenposten.');
      if (habitable && !tile.bunker) add('bunker','Bunker bauen',needsOutpost);
      return options;
    }
    if (this.fieldTab() === 'units') {
      if (owned && (home || habitable)) {
        const physicalYard = !!tile.shipyard;
        const fieldYard = tile.tech.includes('yard');
        const canBuildRocket = physicalYard || fieldYard;
        const yardReason = blockade ?? (canBuildRocket ? undefined : 'Baue zuerst eine Orbitalwerft.');
        add('rocket','Forschungsschiff bauen',yardReason ?? (shipCount(ownFleet,'rocket') >= rocketLimit ? 'Das Limit für Forschungsschiffe ist erreicht.' : undefined));
        if (yardReason) {
          add('ship','Kampfschiff bauen',yardReason);
          add('troop','Bodentruppen rekrutieren',yardReason);
        } else {
          const troops = playerTroops(state,state.current);
          for (const kind of troopKinds) {
            if (troops[kind] >= troopLimits[kind]) options.push({
              name:troopNames[kind] + ' rekrutieren',reason:'Limit erreicht · ' + troopLimits[kind],artwork:troopArt[kind]
            });
          }
          for (const kind of warshipKinds) {
            if (shipCount(ownFleet,kind) >= warshipLimits[kind]) options.push({
              name:warshipClasses[kind].name + ' bauen',reason:'Limit erreicht · ' + warshipLimits[kind],artwork:kind
            });
          }
        }
      }
      if (owned && loadedCarriers.length) add('unload','Bodeneinheit absetzen',blockade ?? transportReadiness(loadedCarriers));
      if (owned && troopCount(tile) > 0) {
        const withSpace = carriers.filter(unit => (unit.embarked?.length ?? 0) < transportCapacity(unit));
        add('load','Bodentrupp einladen',blockade ?? (!carriers.length ? 'Du brauchst ein eigenes Kampfschiff in diesem Sektor.'
          : !withSpace.length ? 'Alle Transportplätze in diesem Sektor sind belegt.' : transportReadiness(withSpace)));
      }
      return options;
    }

    if (habitable && !tile.shipyard && !tile.tech.includes('yard')) {
      add('shipyard','Orbitalwerft bauen',ownership ?? blockade ?? (tile.outpost ? undefined : 'Baue zuerst einen Außenposten.'));
    }

    if (settlement && tile.owner === null) {
      if (race !== 'lights') add('land',tile.feature === 'dwarf' ? 'Zwergplanet besiedeln' : tile.kind === 'gas' ? 'Gasstation errichten' : 'Landen und besiedeln',
          blockade ?? colonizerBlocker ?? fleetMoves ?? missingEnergy(movementCost({kind:'land',unit:colonizers[0].id},race)));
    } else if (!owned && (tile.feature === 'nexus' || (settlement && (race !== 'lights' || tile.spaceHabitat)))) {
      add('invade',tile.feature === 'nexus' ? 'Zentralstation einnehmen' : 'Bodenangriff starten',
        truce ?? blockade ?? (!loadedCarriers.length ? 'Bringe ein Kampfschiff mit Bodentrupps in den Orbit.'
        : transportReadiness(loadedCarriers) ?? fleetMoves ?? missingEnergy(2)));
    }

    if (orbitalHarvestYield(state,tile)) {
      add('harvest',this.actionName({kind:'harvest',tile:tile.id}),
        blockade ?? (tile.suppressed ? 'Die Produktion ist lahmgelegt.'
          : this.current().harvested.includes(tile.id) ? 'Du hast hier in dieser Runde bereits gefördert.'
          : !rockets.some(canHarvestFrom)
            ? 'Fliege zuerst mit einem Forschungsschiff in den Orbit.'
            : undefined));
    } else if (tile.kind === 'asteroid') {
      add('mine','Asteroiden abbauen',blockade ?? (rockets.length ? fleetMoves : 'Fliege zuerst mit einem Forschungsschiff in das Asteroidenfeld.'));
    } else if (tile.kind === 'void' && tile.owner === null && tile.wormholeTo === undefined && tile.stationOwner === undefined && tile.feature !== 'nexus') {
      add('station','Raumstation bauen',blockade ?? (!orbit.some(unit => unit.owner === state.current)
        ? 'Fliege zuerst mit einem eigenen Schiff in den Sektor.' : undefined));
      if (canFoundHabitat(tile)) {
        add('habitat','Raumhabitat gründen',blockade ?? colonizerBlocker ?? fleetMoves);
      }
    }
    const warships = orbit.filter(unit => unit.owner === state.current && unit.kind === 'ship');
    if (settlement && tile.owner !== null && !owned && warships.length) {
      add('bombard','Bombardieren',truce ?? blockade ?? (!warships.some(unit => movementAvailable(state,unit) > 0) ? 'Die Kampfschiffe hier haben keine Flottenzüge mehr.'
        : missingEnergy(1)));
      const destroyers = warships.filter(unit => unit.shipClass === 'destroyer');
      if (habitable && state.players.length === 3 && !tile.spaceHabitat && destroyers.length &&
          !this.tileMoves().some(action => action.kind === 'bombard' && action.target === 'destroy')) {
        const reason = truce ?? blockade ?? (!tile.suppressed ? 'Lege zuerst die Produktion lahm.'
          : !tile.bombardmentDamage ? 'Verursache zuerst einen Bodenschaden durch Bombardement.'
          : !destroyers.some(unit => movementAvailable(state,unit) > 0) ? 'Der Zerstörer braucht einen freien Flottenzug.'
          : missingEnergy(1));
        if (reason) options.push({name:'Planet zerstören',reason});
      }
    }

    return options;
  });
  readonly tileActionGroups = computed(() => [false,true].map(flight => ({
    flight,
    actions: this.shownTileMoves().filter(action => flightActions.has(action.kind) === flight),
    unavailable: this.unavailableTileMoves().filter(option => Boolean(option.flight) === flight)
  })).filter(group => group.actions.length || group.unavailable.length));
  readonly empire = computed(() => {
    const state = this.state();
    const title = state.imperator;
    if (!title) return null;
    return {
      name: state.players[title.player].name,
      color: colors[title.player],
      rounds: Math.max(0, title.since + reignRounds - state.round + 1),
      startingTitle: title.startingTitle,
      holdsCenter: state.nexusOwner === title.player,
      ...imperialControl(state,title.player)
    };
  });
  readonly control = computed(() => imperialControl(this.state(),this.state().current));
  readonly blockaded = computed(() => isBlockaded(this.state(), this.tile()));
  readonly productionOptions = computed(() => {
    const tile = this.tile();
    return productionKinds.map(building => {
      const def = productionBuildings[building];
      const built = !!tile.production?.includes(building);
      const action = {kind:'buildProduction',tile:tile.id,building} as const;
      const cost = this.cost(action)!;
      const allowed = this.activeHuman() && this.tileMoves().some(move => move.kind === action.kind && move.building === building);
      const missing = this.missingResources(cost);
      let note = '';
      if (built) note = this.blockaded() || tile.suppressed ? 'Ertrag blockiert' : 'Gebaut';
      else if (this.blockaded()) note = 'Orbit blockiert';
      else if (!this.activeHuman()) note = 'Bau im eigenen Zug';
      else if (tile.owner !== this.state().current) note = tile.spaceHabitat ? 'Eigenes Habitat nötig' : 'Eigener Planet nötig';
      else if (tile.kind !== 'home' && !tile.outpost) note = 'Außenposten nötig';
      else if (this.buildSite() < 0) note = this.fullSurfaceReason();
      else if (missing) note = 'Fehlt · ' + missing;
      return { ...def, ...cost, culture:cost.culture ?? 0, built, action, enabled:allowed && !missing, note, yield:productionYield(tile,building) };
    });
  });
  readonly activeHuman = computed(() => !this.setupOpen() && this.current().pilot === 'human' && this.state().winner === null);
  readonly hasBots = computed(() => this.state().players.some(player => player.pilot !== 'human'));
  readonly fleet = computed(() => {
    const state = this.state();
    const groups = state.tiles.map(() => new Map<number, SectorForces>());
    function forces(tile: number, owner: number) {
      const sector = groups[tile];
      let group = sector.get(owner);
      if (!group) {
        group = { owner, rockets: 0, ships: 0, ground: 0, cargo: 0, mercenaries:[], shipClasses:{}, troopCargo:{} };
        sector.set(owner, group);
      }
      return group;
    }
    for (const unit of state.units) {
      const field = forces(unit.at, unit.owner);

      if (unit.kind === 'rocket') field.rockets++;
      else {
        field.ships++;
        const kind = unit.shipClass ?? 'cruiser';
        field.shipClasses[kind] = (field.shipClasses[kind] ?? 0) + 1;
        if (unit.mercenaryTurns !== undefined) field.mercenaries.push(unit.mercenaryTurns);
      }
      field.cargo += unit.embarked?.length ?? 0;
      for (const kind of unit.embarked ?? []) field.troopCargo[kind] = (field.troopCargo[kind] ?? 0) + 1;
    }
    for (const tile of state.tiles) {
      const owner = groundOwner(state,tile);
      if (owner !== null && troopCount(tile)) forces(tile.id,owner).ground = troopCount(tile);
    }
    return groups.map(sector => {
      const crews = [...sector.values()].sort((a,b) => a.owner - b.owner);
      const markers: UnitMarker[] = [];
      function add(icon: string, label: string, plural: string, amount: (crew: SectorForces) => number) {
        const present = crews.filter(crew => amount(crew) > 0);
        if (!present.length) return;
        const count = present.reduce((sum, crew) => sum + amount(crew), 0);
        markers.push({ icon, label: count === 1 ? label : plural, count,
          owner: present.length === 1 ? present[0].owner : null });
      }
      add('rocket', 'Forschungsschiff', 'Forschungsschiffe', crew => crew.rockets);
      add('warship', 'Kampfschiff', 'Kampfschiffe', crew => crew.ships);
      add('troop', 'Bodentrupp', 'Bodentrupps', crew => crew.ground + crew.cargo);
      return { crews, markers };
    });
  });

  readonly view = computed(() => {
    const state = this.state();
    const flatTop = state.players.length === 3;
    const rootThree = Math.sqrt(3);
    const tileWidth = flatTop ? 2 / rootThree : 1;
    const x = state.tiles.map(tile => flatTop ? rootThree * tile.r / 2 : tile.q + tile.r / 2);
    const y = state.tiles.map(tile => flatTop ? -rootThree * (tile.q + tile.r / 2) : 1.5 * tile.r);
    const horizontalPadding = .57 * tileWidth;
    const verticalPadding = flatTop ? .95 : 1.1;
    const left = Math.min(...x) - horizontalPadding;
    const widthInTiles = Math.max(...x) + horizontalPadding - left;
    const top = Math.min(...y) - verticalPadding;
    const height = Math.max(...y) + verticalPadding - top;
    return {
      aspect: rootThree * widthInTiles / height,
      maxWidth: widthInTiles * 98 / tileWidth,
      hexWidth: 96 * tileWidth / widthInTiles,
      coords: state.tiles.map(tile => ({ x:100 * (x[tile.id] - left) / widthInTiles, y:100 * (y[tile.id] - top) / height }))
    };
  });

  readonly portalOptions = computed(() => portalExits(this.state()));
  readonly portalOptionByTile = computed(() => new Map(this.portalOptions().map(option => [option.tile.id,option])));
  readonly selectingPortal = computed(() => this.activeHuman() && !this.combat() && !!this.state().portalTransit);

  simDraft: SimulationConfig = {
    games:100,players:2,rounds:40,seed:30973,pilots:['random','random','random'],rules:{},compareAbilities:true
  };
  readonly simGameCounts = [100,500,1000,2000];
  readonly simRoundLimits = [10,25,40,60,100];
  readonly simStrategies = Object.keys(strategyNames) as (keyof typeof strategyNames)[];
  readonly abilitySampleLimit = abilitySampleLimit;
  readonly simulation = signal<SimulationReport | null>(null);
  readonly simConfig = signal<SimulationConfig | null>(null);
  readonly running = signal(false);
  readonly simError = signal('');
  private simWorker?: Worker;

  constructor() {
    this.openSetup();
    effect(() => {
      if (!this.hasSavedCampaign()) return;
      try { localStorage.setItem(localKey, JSON.stringify(this.state())); } catch {}
    });
    afterRenderEffect(() => {
      const dialog = this.actionModal()?.nativeElement;
      const portalPrompt = this.portalPrompt()?.nativeElement;
      this.combat();
      this.resolving();
      this.rewardTarget();
      if (dialog) {
        if (!dialog.contains(document.activeElement)) dialog.focus();
      } else if (portalPrompt) {
        if (!portalPrompt.contains(document.activeElement)) portalPrompt.focus({preventScroll:true});
      } else if (this.actionTrigger) {
        this.actionTrigger.focus({ preventScroll: true });
        this.actionTrigger = undefined;
      }
    });
    afterRenderEffect(() => {
      if (this.cardsPage()) this.cardHeading()?.nativeElement.focus({preventScroll:true});
      else if (this.rewardChoice()) this.rewardTargetHeading()?.nativeElement.focus({preventScroll:true});
    });
    afterRenderEffect(() => {
      const heading = this.setupHeading()?.nativeElement;
      if (heading) {
        window.scrollTo(0,0);
        heading.focus({preventScroll:true});
      }
    });
    effect(onCleanup => {
      const state = this.state();
      const bot = state.players[state.current].pilot;
      const blockingDialog = this.actionPanel() === 'cards' || (this.dialogOpen() && this.panel() !== 'log');
      if (bot === 'human' || this.paused() || state.winner !== null || this.running() || this.combat() || blockingDialog || this.setupOpen()) return;
      const timer = setTimeout(() => {
        this.change(draft => botTurn(draft,bot));
        this.focusHuman(state.current);
      }, 520);
      onCleanup(() => clearTimeout(timer));
    });
  }

  ngOnDestroy() {
    this.stopSimulation();
    clearTimeout(this.cardExchangeTimer);
  }

  private load(): CampaignState {
    for (const key of saveKeys) {
      try {
        const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as CampaignState | null;
        if (saved && isPlayerCount(saved.players.length) && saved.tiles.length >= 19 &&
            saved.players[saved.current] && saved.tiles[saved.players[saved.current].home]) {
          this.hasSavedCampaign.set(true);
          if ((saved.mapVersion ?? 0) < 3 && saved.round === 1 && saved.turn === 0 && !saved.offer &&
              saved.log.length === 1 && saved.log[0] === 'Die Expedition beginnt.') {
            return newCampaign(saved.players.map(({ name, pilot, race }) => ({ name, pilot, race })),saved.seed,saved.startRules);
          }
          const restored = restoreCampaign(saved);
          const roster = restored.players.map(player => player.race);
          if (roster.includes('lights')) {
            restored.log = restored.log.map(entry => entry.replace(/\bAstrali\b/g,races.lights.name));
          }
          restored.players.forEach((player,index) => {
            const name = raceSeatName(roster,index);
            if (!name) return;
            player.name = name;
            restored.tiles[player.home].name = name;
          });
          return restored;
        }
      } catch {}
    }
    return newCampaign(initialSeats.slice(0,2),Math.floor(Math.random() * 2 ** 32));
  }

  private change(apply: (draft: CampaignState) => unknown) {
    const draft = structuredClone(this.state());
    const previousBattle = draft.lastBattle;
    if (apply(draft) === false) return false;
    this.state.set(draft);
    if (draft.lastBattle && draft.lastBattle !== previousBattle) this.showBattle(draft.lastBattle,true);
    return true;
  }

  private suggestedTile(state: CampaignState) {
    const player = state.players[state.current];
    const action = state.offer?.action;
    if (action) return actionTile(state, action) ?? player.home;
    const move = available(state).find(action => action.kind === 'fly' && state.tiles[action.to].revealed &&
      !state.tiles[action.to].visited && terraformRequirement(state.tiles[action.to]) > 0);
    return move?.kind === 'fly' ? move.to : player.home;
  }

  tileName(tile: Tile) {
    if (!tile.revealed) return 'Unbekannter Sektor';
    if (tile.stationOwner !== undefined) return 'Raumstation';
    return tile.wormholeTo !== undefined ? 'Portal' : tile.name;
  }

  tileTypeName(tile: Tile) {
    if (!tile.revealed) return 'Unerkundet';
    const home = tile.home === null ? undefined : this.state().players[tile.home]?.race;
    if (home) return 'Heimatbasis · ' + races[home].home;
    if (tile.spaceHabitat) return worldTypes.habitat.name;
    if (tile.kind === 'habitat' && (tile.art === 3 || tile.art === 6)) return worldTypes.ocean.name;
    if (tile.feature || tile.planetDebris || tile.stationOwner !== undefined || tile.wormholeTo !== undefined) return 'Raumsektor';
    return planetKinds[tile.kind].name;
  }

  playerName(owner: number) { return this.state().players[owner]?.name ?? 'Neutrale Flotte'; }
  defenderNames(report: BattleReport) { return (report.defenders ?? [report.defender]).map(owner => this.playerName(owner)).join(' / '); }
  playerColor(owner: number) { return colors[owner] ?? '#d1dae4'; }
  planetArt(tile: Tile) { return tile.spaceHabitat ? -1 : tile.terraformArt ?? tile.art; }
  sectorArt(tile: Tile) {
    if (!tile.revealed) return undefined;
    if (tile.spaceHabitat) return sectorPortraits.habitat;
    if (tile.stationOwner !== undefined) return sectorPortraits.station;
    if (tile.wormholeTo !== undefined) return sectorPortraits.portal;
    if (tile.kind === 'asteroid' || tile.asteroidDebris || tile.planetDebris) return sectorPortraits.asteroid;
    return tile.feature ? sectorPortraits[tile.feature] : undefined;
  }
  racePortrait(race: Race) {
    const index = raceIds.indexOf(race);
    return (index % 4) * 100 / 3 + '% ' + Math.floor(index / 4) * 100 + '%';
  }
  racePortraitImage(race: Race) {
    return race === 'syntronen' || race === 'mycelia' ? 'url(assets/race-' + race + '.jpg)' : null;
  }
  selectRace(race: Race) {
    this.raceOptions.update(choices => choices.map((current,index) => index === this.setupRaceSeat() ? race : current));
  }

  openRaceDetails(race: Race) {
    this.raceDetails.set(race);
    this.raceDetailsModal().nativeElement.showModal();
  }

  mapLabel(tile: Tile, discover: boolean, crowned: boolean, markers: UnitMarker[]) {
    const name = this.tileName(tile) + ' (' + tile.q + ', ' + tile.r + ')';
    const prefix = discover ? 'Erkundbar · ' : '';
    if (!tile.revealed) return prefix + name;
    const details: string[] = [];
    if (crowned) details.push('Heimat des Imperators');
    else if (tile.kind !== 'void' || tile.spaceHabitat) details.push(this.tileTypeName(tile));
    if (tile.owner !== null) details.push('Kontrolle: ' + this.state().players[tile.owner].name);
    if (tile.stationOwner !== undefined) {
      details.push('Kontrolle: ' + this.state().players[tile.stationOwner].name,
        'Raumstation Stufe ' + (tile.stationLevel ?? 1) + ' von 2');
    }
    const stages = terraformRequirement(tile);
    if (stages) details.push((tile.spaceHabitat ? 'Habitat-Ausbau: ' : 'Terraforming: ') + tile.terraforming + ' von ' + stages + ' Stufen');
    if (isColony(tile)) details.push(tile.spaceHabitat ? 'Vollständig ausgebaut' : 'Vollständig terraformiert');
    else if (tile.terraformPending) details.push(tile.spaceHabitat ? 'Ausbau läuft' : 'Terraforming läuft');
    else if (tile.outpost) details.push('Außenposten');
    if (tile.feature === 'ruins' && tile.visited && tile.revealed) details.push('Bereits geborgen');
    if (tile.planetDebris && tile.stationOwner !== undefined) details.push('In Planetentrümmern');
    if (this.activeHuman() && this.attackDestinations().has(tile.id)) details.push('Orbit angreifbar');
    for (const marker of markers) {
      const owner = marker.owner === null ? 'mehrerer Spieler' : 'von ' + this.playerName(marker.owner);
      details.push(marker.count + ' ' + marker.label + ' ' + owner);
    }
    return [prefix + name, ...details].join(' · ');
  }
  togglePause() { this.paused.update(paused => !paused); }
  vesselName(unit: Unit) { return vesselName(unit) + ' #' + unit.id + (unit.leased ? ' · Stationsflotte' : ''); }
  discoveryFind(tile: Tile | undefined) {
    return tile?.visited && tile.discoveryFind ? discoveryFinds[tile.discoveryFind] : undefined;
  }
  actingUnit(action: Action) { return 'unit' in action ? findUnit(this.state(),action.unit) : undefined; }
  actionName(action: Action) { return describeAction(this.state(),action); }
  buildingDetail(action: Action) {
    return action.kind === 'tech' ? cards[action.card].text : buildingNotes[action.kind];
  }
  constructionArt(action: Action): string | undefined {
    switch (action.kind) {
      case 'rocket': return 'research-ship';
      case 'ship': return action.shipClass ?? 'cruiser';
      case 'troop': return troopArt[action.troop ?? 'infantry'];
      case 'outpost': case 'bunker': return buildingArt[action.kind];
      case 'shipyard': return this.shipyardArt;
      case 'station': case 'upgradeStation': return 'space-station';
      case 'buildProduction': return buildingArt[action.building];
    }
  }
  surfacePresentation(building: SurfaceBuilding) {
    return {
      name:surfaceBuildingNames[building],artwork:buildingArt[building],output:this.surfaceOutput(building),
      detail:this.surfaceDetail(building),blocked:building !== 'headquarters' && (this.blockaded() || this.tile().suppressed)
    };
  }
  private surfaceOutput(building: SurfaceBuilding): {resource: Resource; amount: number}[] {
    const tile = this.tile();
    switch (building) {
      case 'headquarters': return resources.map(resource => ({resource,amount:headquartersIncome[resource]}));
      case 'outpost': {
        const output = outpostIncome(tile);
        return output ? [{resource:output.resource,amount:output.amount + output.terraformBonus}] : [];
      }
      case 'bunker': return [];
      default: return [{resource:productionBuildings[building].resource,amount:productionYield(tile,building)}];
    }
  }
  private surfaceDetail(building: SurfaceBuilding) {
    if (building === 'headquarters') return 'Grundversorgung';
    if (building === 'bunker') return 'Fängt beim Bodenangriff den ersten Treffer ab';
    if (this.blockaded() || this.tile().suppressed) return 'Ertrag blockiert';
  }
  cost(action: Action) { return price(this.state(),action,this.planetView() ? this.buildSite() : undefined); }
  movementCost(action: Action) { return movementCost(action,abilityRace(this.state())); }
  missingResources(cost: ReturnType<typeof price>) {
    if (!cost) return '';
    const balance = this.current().balance;
    return resources.flatMap(resource => {
      const missing = (cost[resource] ?? 0) - balance[resource];
      return missing > 0 ? [missing + ' ' + resourceNames[resource]] : [];
    }).join(', ');
  }
  battle(action: Action) { return battleStrength(this.state(), action); }
  resolving() { return !!this.state().offer || !!this.state().discarding || !!this.state().portalTransit; }

  selectField(field: Tile, event: Event) {
    if (this.ignoreFlightClick && event instanceof MouseEvent && event.detail > 0) return;
    this.selected.set(field.id);
    this.fieldTab.set('orbit');
    this.selectedSite.set(undefined);
    this.actionPanel.set('tile');
    this.actionTrigger = event.currentTarget as HTMLElement;
  }

  beginFlightGesture(event: PointerEvent, origin: number, icon: string) {
    if (!event.isPrimary || event.button !== 0 || !this.activeHuman() || this.actionOpen() ||
        !this.boardFlights().has(origin + ':' + icon)) return;
    const marker = event.currentTarget as HTMLElement;
    marker.setPointerCapture(event.pointerId);
    this.flightGesture.set({
      pointer:event.pointerId, origin, icon, startX:event.clientX, startY:event.clientY, x:0, y:0, dragging:false
    });
  }

  previewFlightGesture(event: PointerEvent) {
    const gesture = this.flightGesture();
    if (!gesture || gesture.pointer !== event.pointerId) return;
    if (!gesture.dragging && Math.hypot(event.clientX - gesture.startX,event.clientY - gesture.startY) < 8) return;
    const board = event.currentTarget as HTMLElement;
    const box = board.getBoundingClientRect();
    this.flightGesture.set({...gesture, dragging:true, x:event.clientX - box.left, y:event.clientY - box.top,
      target:this.fieldUnderPointer(board,event)});
  }

  endFlightGesture(event: PointerEvent) {
    const gesture = this.flightGesture();
    if (!gesture || gesture.pointer !== event.pointerId) return;
    const board = event.currentTarget as HTMLElement;
    const target = this.fieldUnderPointer(board,event);
    const flights = this.flightTargets();
    this.flightGesture.set(undefined);
    if (!gesture.dragging) return;
    this.ignoreFlightClick = true;
    if (target === undefined || !this.activeHuman() || this.actionOpen()) return;
    const flight = flights?.get(target);
    if (!flight) return;
    this.selected.set(target);
    this.fieldTab.set('orbit');
    this.selectedSite.set(undefined);
    this.actionTrigger = board.querySelector<HTMLElement>('[data-hex="' + gesture.origin + '"]') ?? undefined;
    this.take(flight);
  }

  cancelFlightGesture(event: PointerEvent) {
    if (this.flightGesture()?.pointer === event.pointerId) this.flightGesture.set(undefined);
  }

  resetFlightClick() { this.ignoreFlightClick = false; }

  setBoardZoom(level: number) {
    if (level === this.zoomLevel()) return;
    this.zoomLevel.set(level);
    requestAnimationFrame(() => {
      const viewport = this.boardViewport()?.nativeElement;
      const board = viewport?.firstElementChild;
      if (!viewport || !board) return;
      const focus = this.view().coords[this.selected()];
      viewport.scrollTo(board.clientWidth * focus.x / 100 - viewport.clientWidth / 2,
        board.clientHeight * focus.y / 100 - viewport.clientHeight / 2);
    });
  }

  private fieldUnderPointer(board: HTMLElement, event: PointerEvent) {
    const hex = document.elementFromPoint(event.clientX,event.clientY)?.closest<HTMLElement>('[data-hex]');
    return hex && board.contains(hex) ? Number(hex.dataset['hex']) : undefined;
  }

  openMarket(event: Event) {
    if (!this.canOpenMarket()) return;
    this.actionTrigger = event.currentTarget as HTMLElement;
    this.actionPanel.set('market');
  }

  openBattleReport(report: BattleReport, event: Event) {
    this.actionTrigger = event.currentTarget as HTMLElement;
    this.showBattle(report,false);
  }

  private showBattle(report: BattleReport, animate: boolean) {
    this.combat.set(report.preceding ? {report:report.preceding,animate,following:report} : {report,animate});
  }

  closeBoardDialog() {
    const combat = this.combat();
    if (combat?.following) this.combat.set({report:combat.following,animate:combat.animate});
    else if (combat) this.combat.set(undefined);
    else if (this.rewardTarget() !== null) this.rewardTarget.set(null);
    else this.closeActions();
  }

  captureInstall(event: Event) {
    event.preventDefault();
    this.installPrompt.set(event as ChromeInstallPrompt);
  }

  async installApp() {
    const prompt = this.installPrompt();
    if (!prompt) return;
    this.installPrompt.set(null);
    await prompt.prompt();
  }

  closeActions() {
    this.actionPanel.set(null);
  }

  finishRound() {
    const previous = this.state().current;
    this.change(finishPlayerRound);
    this.closeActions();
    this.focusHuman(previous);
  }

  take(action: Action) {
    const trade = action.kind === 'buy' || action.kind === 'sell' || action.kind === 'biosphere';
    if (trade && !this.canTrade()) return false;
    const previous = this.state().current;
    const site = this.planetView() && action.kind !== 'outpost' ? this.buildSite() : undefined;
    if (!this.change(state => beginAction(state,action,site))) return false;
    this.replacement.set(undefined);
    if (!trade && !(this.actionPanel() === 'tile' && actionsKeepingSectorOpen.has(action.kind))) this.closeActions();
    this.focusHuman(previous);
    return true;
  }

  private focusHuman(previous: number) {
    const state = this.state();
    if (previous !== state.current && this.current().pilot === 'human' && this.actionPanel() !== 'tile') {
      this.selected.set(this.suggestedTile(state));
    }
  }

  private showCardExchange() {
    clearTimeout(this.cardExchangeTimer);
    this.cardExchangeNotice.set(this.state().lastCardExchange ?? '');
    this.cardExchangeTimer = setTimeout(() => this.cardExchangeNotice.set(''),4000);
  }

  redeemCard(index: number) {
    if (!this.canPlayHand() && !(this.activeHuman() && this.state().discarding)) return;
    const previous = this.state().current;
    if (this.change(state => exchangeCard(state,index))) this.showCardExchange();
    this.focusHuman(previous);
  }

  civicAction(action: Extract<Action,{kind:'decree' | 'research' | 'fleetAcademy'}>) {
    if (this.canManageCivics() && this.take(action)) this.close();
  }

  chooseCivicFleetMove() {
    if (!this.fleetMoveBlocker()) this.change(buyFleetMove);
  }

  buyAttackMove() {
    if (this.canBuyAttackMove()) this.change(buyFleetMove);
  }

  openCivics(seat: number) {
    this.civicSeat.set(seat);
    this.open('civics');
  }

  pickCard(index: number | null) {
    const previous = this.state().current;
    this.change(state => chooseCard(state, index, this.replacement()));
    this.replacement.set(undefined);
    this.rewardTarget.set(null);
    this.focusHuman(previous);
  }

  startRewardAction(index: number) {
    const choices = this.rewardActions()[index];
    if (choices?.length === 1) this.applyRewardAction(index,choices[0]);
    else if (choices?.length) this.rewardTarget.set(index);
  }

  rewardTargetLabel(action: RewardCardAction) {
    const state = this.state();
    if (action.kind === 'tech' || action.kind === 'invade') {
      const tile = state.tiles[actionTile(state,action)!];
      const target = this.tileName(tile) + ' (' + tile.q + ', ' + tile.r + ')';
      return action.kind === 'tech' ? target : target + ' · ' + this.vesselName(findUnit(state,action.unit)!);
    }
    return '';
  }

  applyRewardAction(index: number, action: RewardCardAction) {
    if (!this.activeHuman() || this.combat()) return;
    const previous = this.state().current;
    if (this.change(state => state.discarding ? useHandLimitCard(state,index,action) : useRewardCard(state,index,action))) {
      this.replacement.set(undefined);
      this.rewardTarget.set(null);
      if (action.kind === 'exchange') this.showCardExchange();
      this.focusHuman(previous);
    }
  }

  selectPortalExit(id: number) {
    const previous = this.state().current;
    if (this.activeHuman() && !this.combat() && this.change(state => choosePortalExit(state,id))) {
      this.selected.set(id);
      this.focusHuman(previous);
    }
  }

  open(panel: Panel) {
    this.panel.set(panel);
    this.dialogOpen.set(true);
    if (!this.modal().nativeElement.open) this.modal().nativeElement.showModal();
  }

  openCards(seat: number, event: Event) {
    this.cardSeat.set(seat);
    this.technologyChoice.set(null);
    this.actionTrigger = event.currentTarget as HTMLElement;
    this.actionPanel.set('cards');
  }

  openCardDetails(card: Card | StartCard) {
    this.cardDetails.set(card);
    this.cardDetailsModal().nativeElement.showModal();
  }

  installTechnology(action: Extract<Action,{kind:'tech'}>) {
    if (this.canPlayHand() && this.technologyChoice() === action.card) this.take(action);
  }

  close() {
    this.dialogOpen.set(false);
    this.modal().nativeElement.close();
  }

  openSetup() {
    if (this.setupOpen()) return;
    const current = this.state().players;
    this.setupRaceSeat.set(0);
    this.setupThirdPilot.set('inactive');
    this.raceOptions.set(initialSeats.map((seat,index) => current[index]?.race ?? seat.race!));
    this.setupSeed = Math.floor(Math.random() * 2 ** 32);
    this.setupRules = {...this.state().startRules};
    if (this.setupRules.imperatorSeat === 2) this.setupRules.imperatorSeat = undefined;
    current.slice(0,2).forEach((player,index) => {
      this.setupPilots[index] = player.pilot;
    });
    this.setupOpen.set(true);
  }

  start() {
    const pilots = [...this.setupPilots];
    const third = this.setupThirdPilot();
    if (third !== 'inactive') pilots.push(third);
    const choices = this.raceOptions().slice(0,pilots.length);
    const roster = choices.map((race,i) => ({race, pilot:pilots[i], name:raceSeatName(choices,i)!}));
    const next = newCampaign(roster,Number(this.setupSeed) >>> 0,this.setupRules);
    this.state.set(next);
    this.hasSavedCampaign.set(true);
    this.zoomLevel.set(0);
    this.selected.set(this.suggestedTile(next));
    this.replacement.set(undefined);
    this.rewardTarget.set(null);
    this.paused.set(false);
    this.flightGesture.set(undefined);
    this.combat.set(undefined);
    this.closeActions();
    this.setupOpen.set(false);
    window.scrollTo(0,0);
  }

  changeSetupPilot(index: number, pilot: Pilot | 'inactive') {
    if (index === 2) {
      this.setupThirdPilot.set(pilot);
      if (pilot === 'inactive') {
        if (this.setupRaceSeat() === 2) this.setupRaceSeat.set(0);
        if (this.setupRules.imperatorSeat === 2) this.setupRules.imperatorSeat = undefined;
      }
    } else if (pilot !== 'inactive') {
      this.setupPilots[index] = pilot;
    }
  }

  startSimulation() {
    this.stopSimulation();
    const config = structuredClone(this.simDraft);
    config.seed = Number(config.seed) >>> 0;
    config.pilots = config.pilots.slice(0,config.players);
    if (config.rules.imperatorSeat === 2 && config.players === 2) delete config.rules.imperatorSeat;
    this.simConfig.set(config);
    this.simulation.set(null);
    this.simError.set('');
    let worker: Worker;
    try {
      worker = new Worker(new URL('./simulation.worker',import.meta.url),{type:'module'});
    } catch {
      this.simError.set('Die Simulation konnte in diesem Browser nicht gestartet werden.');
      return;
    }
    this.simWorker = worker;
    this.running.set(true);
    worker.onmessage = ({ data }: MessageEvent<SimulationReport>) => {
      if (this.simWorker !== worker) return;
      this.simulation.set(data);
      if (data.done) this.stopSimulation();
    };
    worker.onerror = () => {
      if (this.simWorker !== worker) return;
      this.stopSimulation();
      this.simError.set('Die Simulation wurde durch einen Fehler unterbrochen.');
    };
    worker.postMessage(config);
  }

  stopSimulation() {
    this.simWorker?.terminate();
    this.simWorker = undefined;
    this.running.set(false);
  }

  raceRows(result: Simulation) {
    return (Object.entries(result.races) as [Race,Statistic][]).sort((a,b) => b[1].wins / b[1].games - a[1].wins / a[1].games);
  }
  rate(statistic: Statistic) {
    return statistic.games ? (100 * statistic.wins / statistic.games).toLocaleString('de-AT',{maximumFractionDigits:1}) + ' %' : '–';
  }
  strategyRows(result: Simulation) {
    return this.simStrategies.map(strategy => ({ strategy,...result.strategies[strategy] }))
      .filter(row => row.games > 0).sort((a,b) => b.wins - a.wins || b.wins / b.games - a.wins / a.games);
  }
  readonly abilityRows = computed(() => (this.simulation()?.abilities ?? [])
    .filter(row => row.games > 0).sort((a,b) => this.abilityImpact(b) - this.abilityImpact(a)));
  abilityImpact(row: AbilityResult) {
    return 100 * (row.withAbility - row.withoutAbility) / row.games;
  }
  impactLabel(row: AbilityResult) {
    return this.abilityImpact(row).toLocaleString('de-AT',{maximumFractionDigits:1,signDisplay:'exceptZero'}) + ' Pp.';
  }
  unitKind(unitId: number) { return findUnit(this.state(),unitId)?.kind; }
}
