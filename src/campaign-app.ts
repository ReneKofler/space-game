import { afterRenderEffect, Component, computed, effect, ElementRef, OnDestroy, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Amount, Icon } from './graphics';
import { PlayingCard } from './playing-card';
import { BattleView } from './battle-view';
import { raceDescriptions, raceIds, races } from './races';
import { cards, colors, planetKinds, resourceNames, resources, starts } from './campaign-data';
import { botTurn, racePairings, roundRobinGames, simulateOne, simulateRoundRobinGame, simulationStats, strategyNames } from './campaign-bots';
import {
  actionTile, available, battleStrength, beginAction, buyFleetMove, canAttack, canFoundHabitat, canHarvestFrom, chooseCard, civicLawCost, civicLawLevel, civicLaws, describeAction, exchangeCard, fleetMovement, fleetMoveCulture,
  constructionCosts, coronationWorlds, discoveryFinds, finalTerraformCulture, findUnit, finishPlayerRound, flightBlocker, groundOwner, handLimit, hasHostileShips, imperialControl, isBlockaded, isColony,
  isPlayerCount, marketMoneyChange, maxCivicLevel, movementAvailable, movementCost, newCampaign, orbitalHarvestYield, playerCounts, playMarketCredit, playReserve, price, productionBuildings, productionKinds, productionYield,
  reignRounds, researchCost, rewardReasons, restoreCampaign, rocketLimit, rocketMovesRemaining, roundIncomeDetails, roundMoves, stationTribute, surfaceBuildingNames, surfaceBuildings, surfaceCapacity, surfaceSlots,
  terraformBlocker, terraformRequirement, transportCapacity, troopCount, troopKinds, troopNames, unitMoves, unitsInFlightRange, vesselName, victoryWorlds, warshipClasses, warshipKinds
} from './campaign';
import type { Action, ActionCost, BattleReport, CampaignState, CivicLaw, Pilot, PlayerCount, Seat, Tile, Unit } from './campaign';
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
type Panel = 'simulation' | 'rules' | 'fleet' | 'log' | 'civics';
type ActionPanel = 'tile' | 'market' | 'cards';
type SectorForces = { owner: number; rockets: number; shuttles: number; ships: number; ground: number; cargo: number };
type UnitMarker = { icon: string; label: string; count: number; owner: number | null };
type Flight = Extract<Action,{kind:'fly'}>;
type FlightGesture = {
  pointer: number; origin: number; icon: string; startX: number; startY: number;
  x: number; y: number; dragging: boolean; target?: number;
};
const buildingActions = new Set<Action['kind']>(['shipyard','bunker','tech','rocket','ship','troop']);
const buildingNotes: Partial<Record<Action['kind'],string>> = {
  land: 'Das Forschungsschiff wird für die Besiedlung verbraucht.',
  habitat: 'Das Forschungsschiff wird für die Gründung verbraucht. Nach zwei Ausbaustufen zählt das Habitat als Kolonie.',
  outpost: 'Liefert Rohstoffe und ermöglicht Terraforming.',
  shipyard: 'Ermöglicht den Bau von Forschungsschiffen und Kampfschiffen sowie die Rekrutierung von Bodentruppen.',
  bunker: 'Fängt bei einem Bodenangriff den ersten Treffer ab.',
  station: 'Sperrt den Sektor für fremde Forschungsschiffe und fängt den ersten Orbit-Treffer ab.',
  upgradeStation: '+1 auf den höchsten Verteidigungswürfel im Orbit (max. 6).'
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
  readonly cardHeading = viewChild<ElementRef<HTMLElement>>('cardHeading');
  readonly actionPanel = signal<ActionPanel | null>(null);
  readonly combat = signal<{report: BattleReport; animate: boolean} | undefined>(undefined);
  readonly planetView = signal(false);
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
  readonly currentRocketMoves = computed(() => rocketMovesRemaining(this.state(),this.state().current));
  readonly selected = signal(this.suggestedTile(this.state()));
  readonly tile = computed(() => this.state().tiles[this.selected()]);
  readonly sites = computed(() => surfaceSlots(this.tile()));
  readonly extraBuildings = computed(() => surfaceBuildings(this.tile()).filter(building => !this.sites().includes(building)));
  readonly lockedSites = computed(() => Array.from(
    {length:surfaceCapacity(this.tile()) - this.sites().length},
    (_,index) => ({
      number:this.sites().length + index + 1,
      stage:this.tile().terraforming + index + 1
    })
  ));
  readonly fullSurfaceReason = computed(() => this.lockedSites().length
    ? 'Die nächste abgeschlossene Terraforming-Stufe öffnet einen Bauplatz.'
    : 'Alle Bauplätze sind belegt.');
  readonly surfaceBuildingNames = surfaceBuildingNames;
  readonly buildSite = computed(() => {
    const slot = this.selectedSite();
    return slot !== undefined && this.sites()[slot] === null ? slot : this.sites().indexOf(null);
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
  readonly paused = signal(false);
  readonly panel = signal<Panel>('rules');
  readonly cardSeat = signal(0);
  readonly cardDetails = signal<Card | StartCard>('reserve');
  readonly cardDetailsName = computed(() => ({...starts,...cards})[this.cardDetails()].name);
  readonly cardPlayer = computed(() => this.state().players[this.cardSeat()]);
  readonly canPlayHand = computed(() => this.cardsPage() && this.activeHuman() && this.state().current === this.cardSeat());
  readonly restorableRocket = computed(() => this.state().units.find(unit =>
    unit.owner === this.cardSeat() && unit.kind === 'rocket' && !unit.commissioning && unit.moves < roundMoves(unit)));
  readonly civicSeat = signal(0);
  readonly civicPlayer = computed(() => this.state().players[this.civicSeat()]);
  readonly canManageCivics = computed(() => this.activeHuman() && this.state().current === this.civicSeat() && !this.actionOpen());
  readonly fleetMoveCulture = fleetMoveCulture;
  readonly maxCivicLevel = maxCivicLevel;
  readonly fleetMovePicker = signal(false);
  readonly civicFleet = computed(() => {
    const units = this.state().units.filter(unit => unit.owner === this.civicSeat() && !unit.commissioning);
    const rocket = units.find(unit => unit.kind === 'rocket');
    return rocket ? [rocket,...units.filter(unit => unit.kind === 'ship')] : units;
  });
  readonly fleetMoveBlocker = computed(() => {
    if (!this.civicFleet().length) return 'Kein einsatzbereites Schiff.';
    if (!this.canManageCivics()) return 'Im eigenen Zug verfügbar.';
    const missingCulture = fleetMoveCulture - this.civicPlayer().balance.culture;
    return missingCulture > 0 ? 'Fehlt · ' + missingCulture + ' Kultur' : undefined;
  });
  readonly civicRocketMoves = computed(() => rocketMovesRemaining(this.state(),this.civicSeat()));
  readonly civicOptions = computed(() => (Object.keys(civicLaws) as CivicLaw[]).map(law => ({
    ...civicLaws[law], law, level:civicLawLevel(this.civicPlayer(),law), cost:civicLawCost(this.civicPlayer(),law),
    enabled:this.canManageCivics() && this.moves().some(move => move.kind === 'decree' && move.law === law)
  })));
  readonly canResearch = computed(() => this.canManageCivics() && this.moves().some(move => move.kind === 'research'));
  readonly researchCulture = computed(() => researchCost(this.civicPlayer().race));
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
  readonly fleetSeat = signal(0);
  readonly fleetPlayer = computed(() => this.state().players[this.fleetSeat()]);
  readonly fleetOverview = computed(() => {
    const state = this.state();
    const seat = this.fleetSeat();
    const units = state.units.filter(unit => unit.owner === seat);
    const worlds = state.tiles.filter(tile => groundOwner(state,tile) === seat);
    const troops = troopKinds.map(kind => ({
      kind,
      stationed: worlds.reduce((total,tile) => total + troopCount(tile,kind),0),
      aboard: units.flatMap(unit => unit.embarked ?? []).filter(troop => troop === kind).length
    }));
    return {
      rockets: units.filter(unit => unit.kind === 'rocket' && !unit.shuttle).length,
      shuttles: units.filter(unit => unit.shuttle).length,
      rocketMoves: rocketMovesRemaining(state,seat),
      warships: units.filter(unit => unit.kind === 'ship').length,
      ground: troops.reduce((total,troop) => total + troop.stationed + troop.aboard,0),
      stations: state.tiles.filter(tile => tile.stationOwner === seat).length,
      troops, units
    };
  });
  readonly ownHandVisible = computed(() => {
    const state = this.state();
    return this.cardPlayer().pilot === 'human' &&
      (this.cardSeat() === state.current || state.players.filter(player => player.pilot === 'human').length === 1);
  });
  readonly dialogOpen = signal(false);
  readonly cards = cards;
  readonly starts = starts;
  readonly colors = colors;
  readonly handLimit = handLimit;
  readonly unitMoves = unitMoves;
  readonly transportCapacity = transportCapacity;
  readonly rewardReasons = rewardReasons;
  readonly planetKinds = planetKinds;
  readonly troopKinds = troopKinds;
  readonly troopNames = troopNames;
  readonly troopCount = troopCount;
  readonly resources = resources;
  readonly reignRounds = reignRounds;
  readonly coronationWorlds = coronationWorlds;
  readonly victoryWorlds = victoryWorlds;
  readonly isColony = isColony;
  readonly terraformRequirement = terraformRequirement;
  readonly finalTerraformCulture = finalTerraformCulture;
  readonly strategies = strategyNames;
  readonly pilots: { value: Pilot; label: string }[] = [
    { value:'human', label:'Mensch' }, { value:'balanced', label:'Bot · Ausgewogen' },
    { value:'industry', label:'Bot · Industrie' }, { value:'aggressive', label:'Bot · Expansion' }
  ];
  readonly setupPilots: Pilot[] = initialSeats.map(seat => seat.pilot);
  readonly playerCounts = playerCounts;
  readonly setupPlayerCount = signal<PlayerCount>(2);
  readonly setupSeats = computed(() => initialSeats.slice(0,this.setupPlayerCount()));
  readonly setupOpen = signal(false);
  readonly setupHeading = viewChild<ElementRef<HTMLElement>>('setupHeading');
  readonly setupRaceSeat = signal(0);
  readonly raceDetails = signal<Race>('humans');
  readonly raceOptions = signal<Race[]>(initialSeats.map(seat => seat.race!));
  readonly races = races;
  readonly raceDescriptions = raceDescriptions;
  readonly raceIds = raceIds;
  readonly stationTribute = stationTribute;
  readonly sectorPortraits = sectorPortraits;
  readonly constructionGuide: { name: string; cost: ActionCost; location: string }[] = [
    ...warshipKinds.map(kind => ({name:warshipClasses[kind].name,cost:warshipClasses[kind],location:'Heimatwerft oder selbst gebaute Werft'})),
    { name:'Forschungsschiff', cost:constructionCosts.rocket, location:'Werft oder Feldwerft' },
    { name:'Außenposten', cost:constructionCosts.outpost, location:'Eigener besiedelter Planet' },
    { name:'Werft', cost:constructionCosts.shipyard, location:'Eigener Außenposten' },
    { name:'Bunker', cost:constructionCosts.bunker, location:'Eigener Außenposten' },
    { name:'Infanterie', cost:constructionCosts.troop, location:'Werft oder Feldwerft' },
    { name:'Panzer', cost:constructionCosts.tank, location:'Werft oder Feldwerft' },
    { name:'Drohnenschwarm', cost:constructionCosts.swarm, location:'Werft oder Feldwerft' },
    { name:'Raumstation', cost:constructionCosts.station, location:'Leerer Sektor mit eigenem Schiff' }
  ];
  setupSeed = 0;

  readonly moves = computed(() => available(this.state()));
  readonly destinations = computed(() => {
    const state = this.state();
    const tiles = new Set<number>();
    for (const move of this.moves()) {
      const destination = actionTile(state, move);
      if (destination !== undefined) tiles.add(destination);
      if (move.kind === 'fly' && move.viaWormhole) tiles.add(findUnit(state, move.unit)!.at);
    }
    return tiles;
  });
  readonly boardFlights = computed(() => {
    const state = this.state();
    const groups = new Map<string,Map<number,Flight>>();
    for (const move of this.moves()) {
      if (move.kind !== 'fly' || move.carry) continue;
      const unit = findUnit(state,move.unit)!;
      const key = unit.at + ':' + (unit.kind === 'ship' ? 'warship' : unit.shuttle ? 'shuttle' : 'rocket');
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
    return new Set(this.moves().flatMap(move => move.kind === 'fly' && hasHostileShips(state,move.to) ? [move.to] : []));
  });
  readonly attackReinforcements = computed(() => {
    const state = this.state();
    const tile = this.tile();
    if (!this.fieldPage() || this.planetView() || !this.activeHuman() || tile.kind === 'home' || !hasHostileShips(state,tile.id)) return [];
    return unitsInFlightRange(state,tile).filter(unit =>
      unit.kind === 'ship' && !unit.commissioning && movementAvailable(state,unit) === 0);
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
      offers: (['buy','sell'] as const).map(kind => {
        const action = {kind,resource,quantity:1} as const;
        const money = marketMoneyChange(this.state(),action);
        return {
          action, label: this.actionName(action) + (kind === 'buy' ? ' für ' : ' und erhalten ') + Math.abs(money) + ' Geld',
          available: moves.some(move => move.kind === kind && move.resource === resource),
          goods: kind === 'buy' ? 1 : -1,
          money
        };
      })
    }));
  });
  readonly tileMoves = computed(() => {
    const state = this.state();
    const selected = this.selected();
    const moves = available(state,{showUnaffordableConstruction:true});
    return moves.filter(move => actionTile(state, move) === selected ||
      (move.kind === 'fly' && move.viaWormhole && findUnit(state, move.unit)?.at === selected));
  });
  readonly shownTileMoves = computed(() => this.tileMoves().filter(move => {
    if (move.kind === 'buildProduction' || move.kind === 'terraform' || move.kind === 'outpost') return false;
    const stationUpgrade = move.kind === 'tech' && this.tile().stationOwner !== undefined;
    return (buildingActions.has(move.kind) && !stationUpgrade) === this.planetView();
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
      : this.buildSite() < 0 ? this.fullSurfaceReason()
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
    const options: {name: string; reason: string; detail?: string}[] = [];
    const moves = new Set(this.tileMoves().map(action => action.kind));
    const add = (kind: Action['kind'], name: string, reason?: string) => {
      if (reason && !moves.has(kind)) options.push({name,reason,detail:buildingNotes[kind]});
    };
    const defender = groundOwner(state,tile);
    const owned = defender === state.current;
    const habitable = terraformRequirement(tile) > 0;
    const home = tile.kind === 'home';
    const orbit = state.units.filter(unit => unit.at === tile.id);
    const ownFleet = state.units.filter(unit => unit.owner === state.current);
    if (!this.planetView() && (!home || !ownFleet.some(unit => unit.at === tile.id))) {
      add('fly',hasHostileShips(state,tile.id) ? 'Orbit angreifen' : 'Sektor anfliegen',flightBlocker(state,tile));
    }
    if (!tile.revealed) return options;
    const rockets = orbit.filter(unit => unit.owner === state.current && unit.kind === 'rocket');
    const carriers = orbit.filter(unit => unit.owner === state.current && transportCapacity(unit) > 0);
    const loadedCarriers = carriers.filter(unit => unit.embarked?.length);
    const transportMovesBlocker = (units: Unit[]) => units.every(unit => unit.commissioning)
      ? 'Die Transporter sind ab der nächsten Runde einsatzbereit.'
      : units.some(unit => movementAvailable(state,unit) > 0) ? undefined : 'Die Transporter haben keine Flottenzüge mehr.';
    const colonizers = rockets.filter(unit => !unit.shuttle);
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
    const rocketMoves = this.currentRocketMoves() ? undefined : 'Das gemeinsame Flottenkonto ist aufgebraucht.';
    const noSpace = this.buildSite() < 0 ? this.fullSurfaceReason() : undefined;
    if (this.planetView()) {
      const needsOutpost = ownership ?? blockade ?? (tile.outpost ? noSpace : 'Baue zuerst einen Außenposten.');
      const physicalYard = home || !!tile.shipyard;
      const fieldYard = tile.tech.includes('yard');
      if (habitable && !tile.shipyard) add('shipyard','Werft bauen',needsOutpost);
      if (habitable && !tile.bunker) add('bunker','Bunker bauen',needsOutpost);
      if (owned) {
        const canBuildRocket = physicalYard || fieldYard;
        const yardReason = blockade ?? (canBuildRocket ? undefined : 'Baue zuerst eine Werft oder installiere eine Feldwerft.');
        const rocketCount = ownFleet.filter(unit => unit.kind === 'rocket').length;
        add('rocket','Forschungsschiff bauen',yardReason ?? (rocketCount >= rocketLimit ? 'Dein gemeinsames Limit für Forschungsschiffe und Shuttles ist erreicht.' : undefined));
        add('ship','Kampfschiff bauen',blockade ?? (!physicalYard ? 'Baue zuerst eine Werft.'
          : ownFleet.filter(unit => unit.kind === 'ship' && !unit.leased).length >= 3 ? 'Dein Limit von drei eigenen Kampfschiffen ist erreicht.' : undefined));
        add('troop','Bodentruppen rekrutieren',yardReason ?? (troopCount(tile) >= 3 ? 'Die Garnison ist voll.' : undefined));
      }
      return options;
    }

    if (habitable && tile.owner === null) {
      if (this.current().race !== 'lights') add('land',tile.kind === 'gas' ? 'Gasstation errichten' : 'Landen und besiedeln',
          blockade ?? colonizerBlocker ?? rocketMoves ?? missingEnergy(movementCost({kind:'land',unit:colonizers[0].id},this.current().race)));
    } else if (!owned && (tile.feature === 'nexus' || (habitable && (this.current().race !== 'lights' || tile.spaceHabitat)))) {
      add('invade',tile.feature === 'nexus' ? 'Zentralstation einnehmen' : 'Bodenangriff starten',
        truce ?? blockade ?? (!loadedCarriers.length ? 'Bringe ein Kampfschiff oder Shuttle mit Bodentrupps in den Orbit.'
        : transportMovesBlocker(loadedCarriers) ?? missingEnergy(2)));
    }

    if (orbitalHarvestYield(state,tile)) {
      add('harvest',this.actionName({kind:'harvest',tile:tile.id}),
        blockade ?? (tile.suppressed ? 'Die Produktion ist lahmgelegt.'
          : this.current().harvested.includes(tile.id) ? 'Du hast hier in dieser Runde bereits gefördert.'
          : !rockets.some(unit => canHarvestFrom(unit,tile))
            ? tile.kind === 'gas' || tile.feature === 'dwarf'
              ? 'Fliege zuerst mit einem Forschungsschiff oder Shuttle in den Orbit.'
              : 'Fliege zuerst mit einem Forschungsschiff in den Orbit.'
            : undefined));
    } else if (tile.kind === 'asteroid') {
      add('mine','Asteroiden abbauen',blockade ?? (rockets.length ? rocketMoves : 'Fliege zuerst mit einem Forschungsschiff in das Asteroidenfeld.'));
    } else if (tile.kind === 'void' && tile.wormholeTo === undefined && tile.stationOwner === undefined && tile.feature !== 'nexus') {
      add('station','Raumstation bauen',blockade ?? (!orbit.some(unit => unit.owner === state.current)
        ? 'Fliege zuerst mit einem eigenen Schiff in den Sektor.' : undefined));
      if (canFoundHabitat(tile)) {
        add('habitat','Raumhabitat gründen',blockade ?? colonizerBlocker ?? rocketMoves);
      }
    }
    if (owned && loadedCarriers.length) add('unload','Bodeneinheit absetzen',blockade ?? transportMovesBlocker(loadedCarriers));
    if (owned && troopCount(tile) > 0) {
      const withSpace = carriers.filter(unit => (unit.embarked?.length ?? 0) < transportCapacity(unit));
      add('load','Bodentrupp einladen',blockade ?? (!carriers.length ? 'Du brauchst ein eigenes Kampfschiff oder Shuttle in diesem Sektor.'
        : !withSpace.length ? 'Alle Transportplätze in diesem Sektor sind belegt.' : transportMovesBlocker(withSpace)));
    }
    const warships = orbit.filter(unit => unit.owner === state.current && unit.kind === 'ship');
    if (habitable && tile.owner !== null && !owned && warships.length) {
      add('bombard','Bombardieren',truce ?? blockade ?? (!warships.some(unit => movementAvailable(state,unit) > 0) ? 'Die Kampfschiffe hier haben keine Flottenzüge mehr.'
        : missingEnergy(1)));
      const destroyers = warships.filter(unit => unit.shipClass === 'destroyer');
      if (!tile.spaceHabitat && destroyers.length && !this.tileMoves().some(action => action.kind === 'bombard' && action.target === 'destroy')) {
        const reason = truce ?? blockade ?? (!tile.suppressed ? 'Lege zuerst die Produktion lahm.'
          : !tile.bombardmentDamage ? 'Verursache zuerst einen Bodenschaden durch Bombardement.'
          : !destroyers.some(unit => movementAvailable(state,unit) > 0) ? 'Der Zerstörer braucht einen freien Flottenzug.'
          : missingEnergy(1));
        if (reason) options.push({name:'Planet zerstören',reason});
      }
    }

    return options;
  });
  readonly empire = computed(() => {
    const state = this.state();
    const title = state.imperator;
    if (!title) return null;
    return {
      name: state.players[title.player].name,
      color: colors[title.player],
      rounds: Math.max(0, title.since + reignRounds - state.round + 1),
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
      const cost = price(this.state(),action)!;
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
        group = { owner, rockets: 0, shuttles: 0, ships: 0, ground: 0, cargo: 0 };
        sector.set(owner, group);
      }
      return group;
    }
    for (const unit of state.units) {
      const field = forces(unit.at, unit.owner);
      if (unit.shuttle) field.shuttles++;
      else if (unit.kind === 'rocket') field.rockets++;
      else field.ships++;
      field.cargo += unit.embarked?.length ?? 0;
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
      add('shuttle', 'Shuttle', 'Shuttles', crew => crew.shuttles);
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

  readonly portalLinks = computed(() => {
    const { aspect, coords } = this.view();
    return this.state().tiles.flatMap(tile => {
      const exit = this.wormholeExit(tile);
      if (!exit?.revealed || (exit.wormholeTo === tile.id && exit.id < tile.id)) return [];
      const start = coords[tile.id], end = coords[exit.id];
      const x = end.x - start.x, y = (end.y - start.y) / aspect;
      return [{ id:tile.id, ...start, width:Math.hypot(x,y), angle:Math.atan2(y,x) * 180 / Math.PI,
        oneWay:exit.wormholeTo !== tile.id }];
    });
  });

  simGames = 30;
  simPlayers: PlayerCount = 2;
  simMode: 'roundRobin' | 'quick' = 'roundRobin';
  simPasses = 1;
  readonly roundRobinGames = roundRobinGames;
  readonly racePairings = racePairings;
  simRounds = 40;
  simSeed = 30973;
  simMixed = true;
  readonly simulation = signal<Simulation | null>(null);
  readonly simTarget = signal(0);
  readonly running = signal(false);
  readonly simConfig = signal({ seed:0, rounds:0, roundRobin:true });
  private simTimer?: ReturnType<typeof setTimeout>;
  private simulationToken = 0;

  constructor() {
    this.openSetup();
    effect(() => {
      if (!this.hasSavedCampaign()) return;
      try { localStorage.setItem(localKey, JSON.stringify(this.state())); } catch {}
    });
    afterRenderEffect(() => {
      const dialog = this.actionModal()?.nativeElement;
      this.combat();
      this.resolving();
      if (dialog) {
        if (!dialog.contains(document.activeElement)) dialog.focus();
      } else if (this.actionTrigger) {
        this.actionTrigger.focus({ preventScroll: true });
        this.actionTrigger = undefined;
      }
    });
    afterRenderEffect(() => {
      if (this.cardsPage()) this.cardHeading()?.nativeElement.focus({preventScroll:true});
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

  ngOnDestroy() { this.stopSimulation(); }

  private load(): CampaignState {
    for (const key of saveKeys) {
      try {
        const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as CampaignState | null;
        if (saved && isPlayerCount(saved.players.length) && saved.tiles.length >= 19 &&
            saved.players[saved.current] && saved.tiles[saved.players[saved.current].home]) {
          this.hasSavedCampaign.set(true);
          if ((saved.mapVersion ?? 0) < 3 && saved.round === 1 && saved.turn === 0 && !saved.offer &&
              saved.log.length === 1 && saved.log[0] === 'Die Expedition beginnt.') {
            return newCampaign(saved.players.map(({ name, pilot, race }) => ({ name, pilot, race })),saved.seed);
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
    if (draft.lastBattle && draft.lastBattle !== previousBattle) this.combat.set({report:draft.lastBattle,animate:true});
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

  wormholeExit(tile: Tile) {
    return tile.revealed && tile.wormholeTo !== undefined ? this.state().tiles[tile.wormholeTo] : undefined;
  }

  tileName(tile: Tile) {
    if (!tile.revealed) return 'Unbekannter Sektor';
    if (tile.stationOwner !== undefined) return 'Raumstation';
    return tile.wormholeTo !== undefined ? 'Portal' : tile.name;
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
    else if (tile.kind !== 'void') details.push(tile.spaceHabitat ? 'Heimathabitat' : planetKinds[tile.kind].name);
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
  cost(action: Action) { return price(this.state(),action); }
  movementCost(action: Action) { return movementCost(action,this.current().race); }
  missingResources(cost: ReturnType<typeof price>) {
    if (!cost) return '';
    const balance = this.current().balance;
    return resources.flatMap(resource => {
      const missing = (cost[resource] ?? 0) - balance[resource];
      return missing > 0 ? [missing + ' ' + resourceNames[resource]] : [];
    }).join(', ');
  }
  battle(action: Action) { return battleStrength(this.state(), action); }
  resolving() { return !!this.state().offer || !!this.state().discarding; }

  selectField(field: Tile, event: Event) {
    if (this.ignoreFlightClick && event instanceof MouseEvent && event.detail > 0) return;
    this.selected.set(field.id);
    this.planetView.set(false);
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
    this.planetView.set(false);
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
    this.combat.set({report,animate:false});
  }

  closeBoardDialog() {
    if (this.combat()) this.combat.set(undefined);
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
    const trade = action.kind === 'buy' || action.kind === 'sell';
    if (trade && !this.canTrade()) return false;
    const previous = this.state().current;
    if (!this.change(state => beginAction(state,action,this.planetView() ? this.buildSite() : undefined))) return false;
    this.replacement.set(undefined);
    if (!trade) this.closeActions();
    this.focusHuman(previous);
    return true;
  }

  private focusHuman(previous: number) {
    const state = this.state();
    if (previous !== state.current && this.current().pilot === 'human') {
      this.selected.set(this.suggestedTile(state));
    }
  }

  useDrive(rocket: Unit) {
    if (this.canPlayHand()) this.change(state => playReserve(state,rocket.id));
  }

  useMarketCredit() {
    if (this.canPlayHand()) this.change(playMarketCredit);
  }

  redeemCard(index: number) {
    if (!this.canPlayHand() && !(this.activeHuman() && this.state().discarding)) return;
    const previous = this.state().current;
    this.change(state => exchangeCard(state,index));
    this.focusHuman(previous);
  }

  civicAction(action: Extract<Action,{kind:'decree' | 'research'}>) {
    if (this.canManageCivics() && this.take(action)) this.close();
  }

  chooseCivicFleetMove() {
    if (this.fleetMoveBlocker()) return;
    const fleet = this.civicFleet();
    if (fleet.length === 1) this.buyCivicFleetMove(fleet[0]);
    else this.fleetMovePicker.update(open => !open);
  }

  buyCivicFleetMove(unit: Unit) {
    if (!this.fleetMoveBlocker() && this.change(state => buyFleetMove(state,unit.id))) this.fleetMovePicker.set(false);
  }

  buyAttackMove(unit: Unit) {
    if (this.attackReinforcements().includes(unit)) this.change(state => buyFleetMove(state,unit.id));
  }

  openCivics(seat: number) {
    this.civicSeat.set(seat);
    this.fleetMovePicker.set(false);
    this.open('civics');
  }

  pickCard(index: number | null) {
    const previous = this.state().current;
    this.change(state => chooseCard(state, index, this.replacement()));
    this.replacement.set(undefined);
    this.focusHuman(previous);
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

  openFleet(seat: number) {
    this.fleetSeat.set(seat);
    this.open('fleet');
  }

  close() {
    this.dialogOpen.set(false);
    this.modal().nativeElement.close();
  }

  openSetup() {
    if (this.setupOpen()) return;
    const current = this.state().players;
    this.setupRaceSeat.set(0);
    if (isPlayerCount(current.length)) this.setupPlayerCount.set(current.length);
    this.raceOptions.set(initialSeats.map((seat,index) => current[index]?.race ?? seat.race!));
    this.setupSeed = Math.floor(Math.random() * 2 ** 32);
    current.forEach((player,index) => {
      this.setupPilots[index] = player.pilot;
    });
    this.setupOpen.set(true);
  }

  start() {
    const choices = this.raceOptions().slice(0,this.setupPlayerCount());
    const roster = choices.map((race,i) => ({race, pilot:this.setupPilots[i], name:raceSeatName(choices,i)!}));
    const next = newCampaign(roster,Number(this.setupSeed) >>> 0);
    this.state.set(next);
    this.hasSavedCampaign.set(true);
    this.zoomLevel.set(0);
    this.selected.set(this.suggestedTile(next));
    this.replacement.set(undefined);
    this.paused.set(false);
    this.flightGesture.set(undefined);
    this.combat.set(undefined);
    this.closeActions();
    this.setupOpen.set(false);
    window.scrollTo(0,0);
  }

  selectPlayerCount(count: PlayerCount) {
    this.setupPlayerCount.set(count);
    if (this.setupRaceSeat() >= count) this.setupRaceSeat.set(count - 1);
  }

  startSimulation() {
    this.stopSimulation();
    const token = ++this.simulationToken;
    const roundRobin = this.simMode === 'roundRobin';
    const games = roundRobin ? this.simPasses * roundRobinGames : this.simGames;
    const rounds = this.simRounds;
    const seed = Number(this.simSeed) >>> 0;
    const mixed = this.simMixed;
    const result = simulationStats(roundRobin ? 2 : this.simPlayers);
    this.simTarget.set(games);
    this.simulation.set(structuredClone(result));
    this.simConfig.set({seed,rounds,roundRobin});
    this.running.set(true);
    const batch = () => {
      if (token !== this.simulationToken) return;
      const stopAt = Math.min(games,result.finished + 2);
      while (result.finished < stopAt) {
        if (roundRobin) simulateRoundRobinGame(result,seed,rounds,mixed);
        else simulateOne(result,(seed + Math.imul(result.finished, 19703)) >>> 0,rounds,mixed);
      }
      this.simulation.set(structuredClone(result));
      if (result.finished === games) this.running.set(false);
      else this.simTimer = setTimeout(batch,0);
    };
    this.simTimer = setTimeout(batch,0);
  }

  stopSimulation() {
    this.simulationToken++;
    clearTimeout(this.simTimer);
    this.running.set(false);
  }

  raceRows(result: Simulation) {
    return (Object.entries(result.races) as [Race,Statistic][]).sort((a,b) => b[1].games - a[1].games);
  }
  rate(statistic: Statistic) {
    return statistic.games ? Math.round(100 * statistic.wins / statistic.games) + ' %' : '–';
  }
  strategyRows(result: Simulation) { return Object.entries(result.strategies) as [keyof typeof strategyNames, Statistic][]; }
  unitKind(unitId: number) { return findUnit(this.state(),unitId)?.kind; }
}
