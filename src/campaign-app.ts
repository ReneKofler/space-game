import { afterRenderEffect, Component, computed, effect, ElementRef, OnDestroy, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Amount, Icon } from './graphics';
import { cards, colors, planetKinds, resources, starts } from './campaign-data';
import { botTurn, simulateOne, simulationStats, strategyNames } from './campaign-bots';
import {
  actionTile, available, battleStrength, beginAction, canCopy, chooseCard, describeAction,
  coronationWorlds, findUnit, handLimit, imperialControl, isBlockaded, isColony, movementCost, newCampaign,
  playReserve, price, reignRounds, rewardReasons,
  restoreCampaign, terraformRequirement, victoryWorlds
} from './campaign';
import type { Action, CampaignState, Pilot, Seat, Tile } from './campaign';
import type { StartCard } from './campaign-data';
import type { Simulation, Statistic } from './campaign-bots';

const localKey = 'orbita-campaign-v1';
const initialSeats: Seat[] = [
  { name: 'Spieler 1', pilot: 'human' }, { name: 'Nova', pilot: 'balanced' }, { name: 'Orion', pilot: 'aggressive' }
];
type Panel = 'setup' | 'simulation' | 'rules';
type ActionPanel = 'tile' | 'market';

@Component({
  selector: 'orbita-root',
  imports: [FormsModule, Amount, Icon],
  templateUrl: './campaign-app.html',
  styleUrl: './campaign-app.css'
})
export class CampaignApp implements OnDestroy {
  readonly modal = viewChild.required<ElementRef<HTMLDialogElement>>('modal');
  readonly actionModal = viewChild<ElementRef<HTMLDialogElement>>('actionModal');
  readonly actionPanel = signal<ActionPanel | null>(null);
  readonly inspectNextTile = signal(false);
  readonly state = signal(this.load());
  readonly current = computed(() => this.state().players[this.state().current]);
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
  readonly dialogOpen = signal(false);
  readonly cards = cards;
  readonly starts = starts;
  readonly colors = colors;
  readonly handLimit = handLimit;
  readonly rewardReasons = rewardReasons;
  readonly movementCost = movementCost;
  readonly planetKinds = planetKinds;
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
  readonly counts = [2,3,4,5,6];
  readonly setupSeats: Seat[] = Array.from({length:6}, (_, i) => ({ name:'Spieler ' + (i+1), pilot:'balanced' }));
  setupCount = 3;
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
  readonly globalMoves = computed(() => this.moves().filter(move => actionTile(this.state(),move) === undefined));
  readonly tileMoves = computed(() => {
    const state = this.state();
    const selected = this.selected();
    return this.moves().filter(move => actionTile(state, move) === selected ||
      (move.kind === 'fly' && move.viaWormhole && findUnit(state, move.unit)?.at === selected));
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
  readonly activeHuman = computed(() => this.current().pilot === 'human' && this.state().winner === null);
  readonly hasBots = computed(() => this.state().players.some(player => player.pilot !== 'human'));
  readonly fleet = computed(() => {
    const groups = this.state().tiles.map(() => ({ rockets:0, ships:0, troops:0, owners:new Set<number>() }));
    for (const unit of this.state().units) {
      const field = groups[unit.at];
      if (unit.kind === 'rocket') field.rockets++;
      else field.ships++;
      if (unit.cargo) field.troops++;
      field.owners.add(unit.owner);
    }
    return groups;
  });

  readonly view = computed(() => {
    const state = this.state();
    const radius = state.radius;
    const width = Math.sqrt(3) * (radius * 2 + 1.14);
    const height = radius * 3 + 2.2;
    return {
      aspect: width / height,
      hexWidth: 100 / (2 * radius + 1.14) * .96,
      coords: state.tiles.map(tile => ({
        x: 50 + 100 * Math.sqrt(3) * (tile.q + tile.r / 2) / width,
        y: 50 + 150 * tile.r / height
      }))
    };
  });

  readonly wormholeLink = computed(() => {
    const tile = this.state().tiles.find(field => field.revealed && field.wormholeTo !== undefined);
    const exit = tile && this.wormholeExit(tile);
    if (!tile || !exit) return undefined;
    const { aspect, coords } = this.view();
    const start = coords[tile.id], end = coords[exit.id];
    const x = end.x - start.x, y = (end.y - start.y) / aspect;
    return { ...start, width: Math.hypot(x, y), angle: Math.atan2(y, x) * 180 / Math.PI };
  });

  simPlayers = 3;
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
      const open = !!this.actionPanel() || (this.activeHuman() && this.resolving());
      if (!dialog || dialog.open === open) return;
      if (open) dialog.showModal();
      else dialog.close();
    });
    effect(onCleanup => {
      const state = this.state();
      const bot = state.players[state.current].pilot;
      if (bot === 'human' || this.paused() || state.winner !== null || this.running() || this.dialogOpen()) return;
      const timer = setTimeout(() => {
        this.change(draft => botTurn(draft,bot));
        this.focusHuman(state.current);
      }, 520);
      onCleanup(() => clearTimeout(timer));
    });
  }

  ngOnDestroy() { this.stopSimulation(); }

  private load(): CampaignState {
    try {
      const saved = JSON.parse(localStorage.getItem(localKey) ?? 'null') as CampaignState | null;
      if (saved && saved.players.length >= 2 && saved.tiles.length >= 37 &&
          saved.players[saved.current] && saved.tiles[saved.players[saved.current].home]) return restoreCampaign(saved);
    } catch {}
    return newCampaign(initialSeats,Math.floor(Math.random() * 2 ** 32));
  }

  private change(apply: (draft: CampaignState) => unknown) {
    const draft = structuredClone(this.state());
    if (apply(draft) !== false) this.state.set(draft);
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
    return tile.wormholeTo !== undefined ? 'Wurmloch' : tile.name;
  }
  togglePause() { this.paused.update(paused => !paused); }
  actionName(action: Action) { return describeAction(this.state(),action); }
  cost(action: Action) { return price(this.state(),action); }
  battle(action: Action) { return battleStrength(this.state(), action); }
  copyable(action: Action) { return canCopy(this.state(),action); }
  resolving() { return !!this.state().offer; }

  selectField(field: Tile) {
    this.selected.set(field.id);
    const flight = this.activeHuman() && !this.inspectNextTile() && this.discoveryFlights().get(field.id);
    this.inspectNextTile.set(false);
    if (flight) this.take(flight);
    else this.actionPanel.set('tile');
  }

  closeActions() {
    this.actionPanel.set(null);
  }

  take(action: Action, bonus = false) {
    this.replacement.set(undefined);
    const previous = this.state().current;
    this.change(state => beginAction(state,action,bonus,this.pactPartner));
    this.closeActions();
    this.pactPartner = -1;
    this.focusHuman(previous);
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

  close() {
    this.dialogOpen.set(false);
    this.modal().nativeElement.close();
  }

  openSetup() {
    const current = this.state().players;
    this.setupCount = current.length;
    this.setupSeed = Math.floor(Math.random() * 2 ** 32);
    this.setupSeats.forEach((seat,index) => {
      seat.name = current[index]?.name ?? 'Bot ' + (index + 1);
      seat.pilot = current[index]?.pilot ?? this.pilots[1 + (index % 3)].value;
    });
    this.open('setup');
  }

  start() {
    const roster = this.setupSeats.slice(0,this.setupCount)
      .map((seat,i) => ({ ...seat, name:seat.name.trim() || 'Spieler ' + (i+1) }));
    const next = newCampaign(roster,Number(this.setupSeed) >>> 0);
    this.state.set(next);
    this.selected.set(this.suggestedTile(next));
    this.replacement.set(undefined);
    this.paused.set(false);
    this.inspectNextTile.set(false);
    this.close();
  }

  startSimulation() {
    this.stopSimulation();
    const token = ++this.simulationToken;
    const games = this.simGames;
    const rounds = this.simRounds;
    const seed = Number(this.simSeed) >>> 0;
    const mixed = this.simMixed;
    const result = simulationStats(this.simPlayers);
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
