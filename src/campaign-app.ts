import { afterRenderEffect, Component, computed, effect, ElementRef, OnDestroy, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Amount, Icon } from './graphics';
import { PlayingCard } from './playing-card';
import { cards, colors, planetKinds, resourceNames, resources, starts } from './campaign-data';
import { botTurn, simulateOne, simulationStats, strategyNames } from './campaign-bots';
import {
  actionTile, available, battleStrength, beginAction, canCopy, chooseCard, describeAction,
  constructionCosts, coronationWorlds, distance, findUnit, finishPlayerRound, handLimit, hasHostileShips, imperialControl, isBlockaded, isColony,
  marketMoneyChange, movementCost, newCampaign, playerCount, playReserve, price, productionBuildings, productionKinds, productionYield,
  reignRounds, rewardReasons, restoreCampaign, roundIncomeForecast, terraformBlocker, terraformRequirement,
  troopCount, troopKinds, troopNames, unitMoves, victoryWorlds
} from './campaign';
import type { Action, CampaignState, Pilot, Seat, Tile, Unit } from './campaign';
import type { Card, StartCard } from './campaign-data';
import type { Simulation, Statistic } from './campaign-bots';

const localKey = 'orbita-campaign-duel';
const saveKeys = [localKey,'orbita-campaign-v2','orbita-campaign-v1'];
const initialSeats: Seat[] = [
  { name: 'Spieler 1', pilot: 'human' }, { name: 'Nova', pilot: 'balanced' }
];
type Panel = 'setup' | 'simulation' | 'rules' | 'cards' | 'fleet' | 'log';
type ActionPanel = 'tile' | 'market';
type SectorForces = { owner: number; rockets: number; ships: number; ground: number; cargo: number };
type UnitMarker = { icon: string; label: string; count: number; owner: number | null };
const buildingActions = new Set<Action['kind']>(['outpost','shipyard','bunker','tech','rocket','ship','troop']);
type ChromeInstallPrompt = Event & { prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }> };

@Component({
  selector: 'orbita-root',
  imports: [FormsModule, Amount, Icon, PlayingCard],
  host: {
    '(window:beforeinstallprompt)': 'captureInstall($event)',
    '(window:appinstalled)': 'installPrompt.set(null)'
  },
  templateUrl: './campaign-app.html',
  styleUrl: './campaign-app.css'
})
export class CampaignApp implements OnDestroy {
  readonly modal = viewChild.required<ElementRef<HTMLDialogElement>>('modal');
  readonly actionModal = viewChild<ElementRef<HTMLElement>>('actionModal');
  readonly cardHeading = viewChild<ElementRef<HTMLElement>>('cardHeading');
  readonly actionPanel = signal<ActionPanel | null>(null);
  private readonly marketSeat = signal<number | null>(null);
  readonly planetView = signal(false);
  readonly installPrompt = signal<ChromeInstallPrompt | null>(null);
  readonly actionOpen = computed(() => !!this.actionPanel() || (this.activeHuman() && this.resolving()));
  private actionTrigger?: HTMLElement;
  readonly inspectNextTile = signal(false);
  readonly state = signal(this.load());
  readonly roundIncome = computed(() => roundIncomeForecast(this.state()));
  readonly current = computed(() => this.state().players[this.state().current]);
  readonly marketPlayer = computed(() => this.state().players[this.marketSeat() ?? this.state().current]);
  readonly canTrade = computed(() => this.actionPanel() === 'market' && this.activeHuman() && !this.resolving() &&
    this.marketSeat() === this.state().current);
  readonly fleetMoves = computed(() => {
    const state = this.state();
    return state.units.filter(unit => unit.owner === state.current).reduce((total,unit) => total + unit.moves,0);
  });
  readonly selected = signal(this.suggestedTile(this.state()));
  readonly tile = computed(() => this.state().tiles[this.selected()]);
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
  readonly cardPlayer = computed(() => this.state().players[this.cardSeat()]);
  readonly canPlayHand = computed(() => this.activeHuman() && this.state().current === this.cardSeat() && !this.actionOpen());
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
    const worlds = state.tiles.filter(tile => tile.owner === seat);
    const troops = troopKinds.map(kind => ({
      kind,
      stationed: worlds.reduce((total,tile) => total + troopCount(tile,kind),0),
      aboard: units.filter(unit => unit.cargo && (unit.troop ?? 'infantry') === kind).length
    }));
    return {
      rockets: units.filter(unit => unit.kind === 'rocket').length,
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
  readonly rewardReasons = rewardReasons;
  readonly movementCost = movementCost;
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
  readonly strategies = strategyNames;
  readonly pilots: { value: Pilot; label: string }[] = [
    { value:'human', label:'Mensch' }, { value:'balanced', label:'Bot · Ausgewogen' },
    { value:'industry', label:'Bot · Industrie' }, { value:'aggressive', label:'Bot · Expansion' }
  ];
  readonly setupSeats: Seat[] = initialSeats.map(seat => ({ ...seat }));
  readonly constructionGuide = [
    { name:'Kampfschiff', cost:constructionCosts.ship, location:'Heimatwerft oder selbst gebaute Werft' },
    { name:'Rakete', cost:constructionCosts.rocket, location:'Werft oder Feldwerft' },
    { name:'Außenposten', cost:constructionCosts.outpost, location:'Eigener besiedelter Planet' },
    { name:'Werft', cost:constructionCosts.shipyard, location:'Eigener Außenposten' },
    { name:'Bunker', cost:constructionCosts.bunker, location:'Eigener Außenposten' },
    { name:'Infanterie', cost:constructionCosts.troop, location:'Werft oder Feldwerft' },
    { name:'Panzer', cost:constructionCosts.tank, location:'Werft oder Feldwerft' },
    { name:'Drohnenschwarm', cost:constructionCosts.swarm, location:'Werft oder Feldwerft' },
    { name:'Raumstation', cost:constructionCosts.station, location:'Leerer Sektor mit eigenem Schiff' }
  ];
  setupSeed = 0;
  pactPartner = -1;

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
  readonly discoveryFlights = computed(() => {
    const state = this.state();
    const flights = new Map<number, Extract<Action, { kind: 'fly' }>>();
    for (const move of this.moves()) {
      if (move.kind !== 'fly' || move.carry || move.viaWormhole || state.tiles[move.to].visited) continue;
      const previous = flights.get(move.to);
      if (previous) {
        const currentUnit = findUnit(state, previous.unit)!;
        const candidate = findUnit(state, move.unit)!;
        if ((currentUnit.kind === 'rocket' && !currentUnit.cargo) ||
            candidate.kind !== 'rocket' || candidate.cargo) continue;
      }
      flights.set(move.to, move);
    }
    return flights;
  });
  readonly marketRows = computed(() => {
    const moves = this.canTrade() ? this.moves() : [];
    return (['energy','metal','culture'] as const).map(resource => ({
      resource, name:resourceNames[resource],
      offers: (['buy','sell'] as const).map(kind => {
        const action = {kind,resource,quantity:1} as const;
        const money = marketMoneyChange(action);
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
    if (move.kind === 'buildProduction' || move.kind === 'terraform') return false;
    const stationUpgrade = move.kind === 'tech' && this.tile().stationOwner !== undefined;
    return (buildingActions.has(move.kind) && !stationUpgrade) === this.planetView();
  }));
  readonly terraformAction = computed(() => {
    const tile = this.tile();
    if (!tile.revealed || !terraformRequirement(tile) || !this.activeHuman()) return undefined;
    const action = {kind:'terraform',tile:tile.id} as const;
    const cost = this.cost(action);
    const missing = this.missingResources(cost);
    const reason = terraformBlocker(this.state(),tile) ?? (missing ? 'Fehlt · ' + missing : undefined);
    return {action,reason,energy:cost?.energy ?? 0,metal:cost?.metal ?? 0};
  });
  readonly unavailableTileMoves = computed(() => {
    const state = this.state();
    const tile = this.tile();
    if (!tile.revealed || !this.activeHuman()) return [];
    const options: {name: string; reason: string}[] = [];
    const moves = new Set(this.tileMoves().map(action => action.kind));
    const add = (kind: Action['kind'], name: string, reason?: string) => {
      if (reason && !moves.has(kind)) options.push({name,reason});
    };
    const owned = tile.owner === state.current;
    const habitable = terraformRequirement(tile) > 0;
    const home = tile.kind === 'home';
    const orbit = state.units.filter(unit => unit.at === tile.id);
    const ownFleet = state.units.filter(unit => unit.owner === state.current);
    const rockets = orbit.filter(unit => unit.owner === state.current && unit.kind === 'rocket');
    const blocked = hasHostileShips(state,tile.id);
    const blockade = blocked ? 'Der Orbit ist durch den Gegner blockiert.' : undefined;
    const ownership = owned ? undefined : tile.owner === null
      ? 'Lande zuerst mit einer Rakete, um den Planeten zu besiedeln.' : 'Erobere den Planeten zuerst.';
    const energy = this.current().balance.energy;
    const missingEnergy = (required: number) => energy < required ? 'Fehlt · ' + (required - energy) + ' Energie' : undefined;
    const rocketMoves = (units: Unit[]) => units.some(unit => unit.moves > 0) ? undefined : 'Die Raketen hier haben keine Flottenzüge mehr.';
    if (this.planetView()) {
      const needsOutpost = ownership ?? blockade ?? (tile.outpost ? undefined : 'Baue zuerst einen Außenposten.');
      const physicalYard = home || !!tile.shipyard;
      const fieldYard = tile.tech.includes('yard');
      if (habitable && !tile.outpost) add('outpost','Außenposten bauen',ownership ?? blockade);
      if (habitable && !tile.shipyard) add('shipyard','Werft bauen',needsOutpost);
      if (habitable && !tile.bunker) add('bunker','Bunker bauen',needsOutpost);
      if (owned) {
        const canBuildRocket = physicalYard || fieldYard;
        const yardReason = blockade ?? (canBuildRocket ? undefined : 'Baue zuerst eine Werft oder installiere eine Feldwerft.');
        const rocketCount = ownFleet.filter(unit => unit.kind === 'rocket').length;
        add('rocket','Rakete bauen',yardReason ?? (rocketCount >= 4 ? 'Dein Limit von vier Raketen ist erreicht.' : undefined));
        add('ship','Kampfschiff bauen',blockade ?? (!physicalYard ? 'Baue zuerst eine Werft.'
          : ownFleet.length - rocketCount >= 3 ? 'Dein Limit von drei Kampfschiffen ist erreicht.' : undefined));
        add('troop','Bodentruppen rekrutieren',yardReason ?? (troopCount(tile) >= 3 ? 'Die Garnison ist voll.' : undefined));
      }
      return options;
    }

    if (habitable && tile.owner === null) {
      add('land',tile.kind === 'gas' ? 'Gasstation errichten' : 'Landen und besiedeln',
        blockade ?? (rockets.length ? rocketMoves(rockets) ?? missingEnergy(2) : 'Fliege zuerst mit einer Rakete in den Orbit.'));
    } else if (habitable && !owned) {
      const transports = rockets.filter(rocket => rocket.cargo);
      add('invade','Bodenangriff starten',blockade ?? (!transports.length ? 'Bringe eine Rakete mit einem Bodentrupp in den Orbit.'
        : rocketMoves(transports) ?? missingEnergy(2)));
    }

    if (habitable) {
      const details = planetKinds[tile.kind];
      if ('resource' in details) {
        const harvested = this.current().harvested.includes(tile.id);
        add('harvest','Fördern · ' + resourceNames[details.resource],blockade ??
          (harvested ? 'Auf diesem Planeten wurde diese Runde bereits gefördert.'
            : tile.kind === 'gas' || owned ? 'Du brauchst einen eigenen Außenposten oder eine Rakete im Orbit.'
            : ownership));
      }
    } else if (tile.kind === 'asteroid') {
      add('mine','Asteroiden abbauen',blockade ?? (rockets.length ? rocketMoves(rockets) : 'Fliege zuerst mit einer Rakete in das Asteroidenfeld.'));
    } else if (tile.kind === 'void' && tile.wormholeTo === undefined && tile.stationOwner === undefined) {
      add('station','Raumstation bauen',blockade ?? (!orbit.some(unit => unit.owner === state.current)
        ? 'Fliege zuerst mit einem eigenen Schiff in den Sektor.' : undefined));
    }
    const transports = rockets.filter(rocket => rocket.cargo);
    if (owned && transports.length) add('unload','Bodeneinheit absetzen',blockade ?? rocketMoves(transports));
    const warships = orbit.filter(unit => unit.owner === state.current && unit.kind === 'ship');
    if (habitable && tile.owner !== null && !owned && warships.length &&
        (tile.terraforming || tile.terraformPending || tile.outpost || tile.bunker || tile.shipyard || tile.tech.length || tile.production?.length)) {
      add('bombard','Bombardieren',blockade ?? (!warships.some(unit => unit.moves > 0) ? 'Die Kampfschiffe hier haben keine Flottenzüge mehr.'
        : missingEnergy(1)));
    }

    const incoming = ownFleet.filter(unit => {
      const origin = state.tiles[unit.at];
      return distance(origin,tile) === 1 || origin.wormholeTo === tile.id;
    });
    if (incoming.length) {
      const usable = blocked ? incoming.filter(unit => unit.kind === 'ship') : incoming;
      add('fly','Sektor anfliegen',home && !owned ? 'Die gegnerische Heimat ist geschützt.'
        : !usable.length ? blockade : !usable.some(unit => unit.moves > 0) ? 'Die Schiffe in Reichweite haben keine Flottenzüge mehr.'
        : missingEnergy(1));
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
      const allowed = this.activeHuman() && this.tileMoves().some(move => move.kind === action.kind && move.building === building);
      const missing = this.missingResources(def);
      let note = '';
      if (built) note = this.blockaded() ? 'Ertrag blockiert' : 'Gebaut';
      else if (this.blockaded()) note = 'Orbit blockiert';
      else if (!this.activeHuman()) note = 'Bau im eigenen Zug';
      else if (tile.owner !== this.state().current) note = 'Eigener Planet nötig';
      else if (tile.kind !== 'home' && !tile.outpost) note = 'Außenposten nötig';
      else if (missing) note = 'Fehlt · ' + missing;
      return { ...def, built, action, enabled:allowed && !missing, note, yield:productionYield(tile,building) };
    });
  });
  readonly activeHuman = computed(() => this.current().pilot === 'human' && this.state().winner === null);
  readonly hasBots = computed(() => this.state().players.some(player => player.pilot !== 'human'));
  readonly fleet = computed(() => {
    const state = this.state();
    const groups = state.tiles.map(() => new Map<number, SectorForces>());
    function forces(tile: number, owner: number) {
      const sector = groups[tile];
      let group = sector.get(owner);
      if (!group) {
        group = { owner, rockets: 0, ships: 0, ground: 0, cargo: 0 };
        sector.set(owner, group);
      }
      return group;
    }
    for (const unit of state.units) {
      const field = forces(unit.at, unit.owner);
      if (unit.kind === 'rocket') field.rockets++;
      else field.ships++;
      if (unit.cargo) field.cargo++;
    }
    for (const tile of state.tiles) {
      if (tile.owner !== null && troopCount(tile)) forces(tile.id, tile.owner).ground = troopCount(tile);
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
      add('rocket', 'Rakete', 'Raketen', crew => crew.rockets);
      add('warship', 'Kampfschiff', 'Kampfschiffe', crew => crew.ships);
      add('troop', 'Bodentrupp', 'Bodentrupps', crew => crew.ground + crew.cargo);
      return { crews, markers };
    });
  });

  readonly view = computed(() => {
    const state = this.state();
    const x = state.tiles.map(tile => tile.q + tile.r / 2);
    const y = state.tiles.map(tile => 1.5 * tile.r);
    const left = Math.min(...x) - .57;
    const widthInTiles = Math.max(...x) + .57 - left;
    const top = Math.min(...y) - 1.1;
    const height = Math.max(...y) + 1.1 - top;
    return {
      aspect: Math.sqrt(3) * widthInTiles / height,
      maxWidth: widthInTiles * 98,
      hexWidth: 96 / widthInTiles,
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
      return [{ id:tile.id, ...start, width:Math.hypot(x,y), angle:Math.atan2(y,x) * 180 / Math.PI }];
    });
  });

  simGames = 30;
  simRounds = 40;
  simSeed = 30973;
  simMixed = true;
  readonly simulation = signal<Simulation | null>(null);
  readonly simTarget = signal(0);
  readonly running = signal(false);
  readonly simConfig = signal({ seed:0, rounds:0, mixed:true });
  private simTimer?: ReturnType<typeof setTimeout>;
  private simulationToken = 0;

  constructor() {
    effect(() => {
      try { localStorage.setItem(localKey, JSON.stringify(this.state())); } catch {}
    });
    afterRenderEffect(() => {
      const dialog = this.actionModal()?.nativeElement;
      this.resolving();
      if (dialog) {
        if (!dialog.contains(document.activeElement)) dialog.focus();
      } else if (this.actionTrigger) {
        this.actionTrigger.focus({ preventScroll: true });
        this.actionTrigger = undefined;
      }
    });
    afterRenderEffect(() => {
      if (this.dialogOpen() && this.panel() === 'cards') this.cardHeading()?.nativeElement.focus();
    });
    effect(onCleanup => {
      const state = this.state();
      const bot = state.players[state.current].pilot;
      const blockingDialog = this.dialogOpen() && this.panel() !== 'log';
      if (bot === 'human' || this.paused() || state.winner !== null || this.running() || blockingDialog) return;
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
        if (saved && saved.players.length === playerCount && saved.tiles.length >= 19 &&
            saved.players[saved.current] && saved.tiles[saved.players[saved.current].home]) {
          if (saved.mapVersion !== 3 && saved.round === 1 && saved.turn === 0 && !saved.offer &&
              saved.log.length === 1 && saved.log[0] === 'Die Expedition beginnt.') {
            return newCampaign(saved.players.map(({ name, pilot }) => ({ name, pilot })),saved.seed);
          }
          return restoreCampaign(saved);
        }
      } catch {}
    }
    return newCampaign(initialSeats,Math.floor(Math.random() * 2 ** 32));
  }

  private change(apply: (draft: CampaignState) => unknown) {
    const draft = structuredClone(this.state());
    if (apply(draft) === false) return false;
    this.state.set(draft);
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

  mapLabel(tile: Tile, discover: boolean, crowned: boolean, markers: UnitMarker[]) {
    const name = this.tileName(tile) + ' (' + tile.q + ', ' + tile.r + ')';
    const prefix = discover ? 'Erkunden · ' : '';
    if (!tile.revealed) return prefix + name;
    const details: string[] = [];
    if (crowned) details.push('Heimat des Imperators');
    else if (tile.kind !== 'void') details.push(planetKinds[tile.kind].name);
    if (tile.owner !== null) details.push('Kontrolle: ' + this.state().players[tile.owner].name);
    if (tile.stationOwner !== undefined) details.push('Kontrolle: ' + this.state().players[tile.stationOwner].name);
    if (isColony(tile)) details.push('Vollständig terraformiert');
    else if (tile.terraformPending) details.push('Terraforming läuft');
    else if (tile.outpost) details.push('Außenposten');
    for (const marker of markers) {
      const owner = marker.owner === null ? 'mehrerer Spieler' : 'von ' + this.state().players[marker.owner].name;
      details.push(marker.count + ' ' + marker.label + ' ' + owner);
    }
    return [prefix + name, ...details].join(' · ');
  }
  togglePause() { this.paused.update(paused => !paused); }
  vesselName(unit: Unit) { return (unit.kind === 'rocket' ? 'Rakete' : 'Kampfschiff') + ' #' + unit.id; }
  actingUnit(action: Action) { return 'unit' in action ? findUnit(this.state(),action.unit) : undefined; }
  actionName(action: Action) { return describeAction(this.state(),action); }
  cost(action: Action) { return price(this.state(),action); }
  missingResources(cost: ReturnType<typeof price>) {
    if (!cost) return '';
    const balance = this.current().balance;
    return (['energy','metal','money'] as const).flatMap(resource => {
      const missing = (cost[resource] ?? 0) - balance[resource];
      return missing > 0 ? [missing + ' ' + resourceNames[resource]] : [];
    }).join(', ');
  }
  battle(action: Action) { return battleStrength(this.state(), action); }
  copyable(action: Action) { return canCopy(this.state(),action); }
  resolving() { return !!this.state().offer; }

  selectField(field: Tile, event: Event) {
    this.selected.set(field.id);
    this.planetView.set(false);
    const flight = this.activeHuman() && !this.inspectNextTile() && this.discoveryFlights().get(field.id);
    this.inspectNextTile.set(false);
    if (flight) this.take(flight);
    else this.actionPanel.set('tile');
    if (this.actionOpen()) this.actionTrigger = event.currentTarget as HTMLElement;
  }

  openMarket(event: Event) {
    this.actionTrigger = event.currentTarget as HTMLElement;
    this.marketSeat.set(this.state().current);
    this.pactPartner = -1;
    this.actionPanel.set('market');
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
    this.marketSeat.set(null);
  }

  finishRound() {
    const previous = this.state().current;
    this.change(finishPlayerRound);
    this.closeActions();
    this.inspectNextTile.set(false);
    this.pactPartner = -1;
    this.focusHuman(previous);
  }

  take(action: Action, bonus = false) {
    if ((action.kind === 'buy' || action.kind === 'sell') && !this.canTrade()) return false;
    const previous = this.state().current;
    if (!this.change(state => beginAction(state,action,bonus,this.pactPartner))) return false;
    this.replacement.set(undefined);
    if (action.kind !== 'buy' || this.state().winner !== null) this.closeActions();
    else if (!this.canTrade()) this.actionModal()?.nativeElement.focus({preventScroll:true});
    this.pactPartner = -1;
    this.focusHuman(previous);
    return true;
  }

  private focusHuman(previous: number) {
    const state = this.state();
    if (previous !== state.current && this.current().pilot === 'human') {
      this.selected.set(this.suggestedTile(state));
    }
  }

  useReserve() {
    this.change(playReserve);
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

  openCards(seat: number) {
    this.cardSeat.set(seat);
    this.technologyChoice.set(null);
    this.open('cards');
  }

  installTechnology(action: Extract<Action,{kind:'tech'}>) {
    if (this.canPlayHand() && this.technologyChoice() === action.card && this.take(action)) this.close();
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
    const current = this.state().players;
    this.setupSeed = Math.floor(Math.random() * 2 ** 32);
    this.setupSeats.forEach((seat,index) => {
      seat.name = current[index]?.name ?? 'Bot ' + (index + 1);
      seat.pilot = current[index]?.pilot ?? this.pilots[1 + (index % 3)].value;
    });
    this.open('setup');
  }

  start() {
    const roster = this.setupSeats.map((seat,i) => ({ ...seat, name:seat.name.trim() || 'Spieler ' + (i+1) }));
    const next = newCampaign(roster,Number(this.setupSeed) >>> 0);
    this.state.set(next);
    this.selected.set(this.suggestedTile(next));
    this.replacement.set(undefined);
    this.paused.set(false);
    this.inspectNextTile.set(false);
    this.closeActions();
    this.close();
  }

  startSimulation() {
    this.stopSimulation();
    const token = ++this.simulationToken;
    const games = this.simGames;
    const rounds = this.simRounds;
    const seed = Number(this.simSeed) >>> 0;
    const mixed = this.simMixed;
    const result = simulationStats();
    this.simTarget.set(games);
    this.simulation.set(structuredClone(result));
    this.simConfig.set({seed,rounds,mixed});
    this.running.set(true);
    const batch = () => {
      if (token !== this.simulationToken) return;
      const stopAt = Math.min(games,result.finished + 2);
      while (result.finished < stopAt) {
        simulateOne(result,(seed + Math.imul(result.finished, 19703)) >>> 0,rounds,mixed);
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

  cardRows(result: Simulation) {
    return (Object.entries(result.cards) as [StartCard,Statistic][]).sort((a,b) => b[1].games - a[1].games);
  }
  rate(statistic: Statistic) {
    return statistic.games ? Math.round(100 * statistic.wins / statistic.games) + ' %' : '–';
  }
  strategyRows(result: Simulation) { return Object.entries(result.strategies) as [keyof typeof strategyNames, Statistic][]; }
  unitKind(unitId: number) { return findUnit(this.state(),unitId)?.kind; }
}
