import { Component, computed, input, OnInit, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { combatOrderKinds, combatOrders, combatOrderStrength, counterStrength, defaultBattleMatches, defenderPositionStrength, troopNames, warshipClasses } from './campaign';
import type { BattleMatch, BattlePlan, BattleReport, BattleSetup, CombatOrder, CombatUnit, CombatUnitKind } from './campaign';
import { cards } from './campaign-data';

const unitNames: Record<CombatUnitKind,string> = {
  ...troopNames, fighter:warshipClasses.fighter.name, cruiser:warshipClasses.cruiser.name,
  destroyer:warshipClasses.destroyer.name, station:'Raumstation'
};

@Component({
  selector:'orbita-battle-view',
  imports:[NgTemplateOutlet],
  templateUrl:'./battle-view.html',
  styleUrl:'./battle-view.css'
})
export class BattleView implements OnInit {
  readonly report = input<BattleReport>();
  readonly setup = input<BattleSetup>();
  readonly defendingPlayer = input<string>();
  readonly location = input.required<string>();
  readonly attacker = input.required<string>();
  readonly defender = input.required<string>();
  readonly animate = input(false);
  readonly done = output<void>();
  readonly commit = output<BattlePlan>();
  readonly defend = output<CombatOrder>();
  readonly matches = signal<BattleMatch[]>([]);
  readonly useTactic = signal(false);
  readonly selectedOrder = signal<CombatOrder | undefined>(undefined);
  readonly combatOrders = combatOrders;
  readonly combatOrderKinds = combatOrderKinds;
  readonly combatOrderStrength = combatOrderStrength;
  readonly defenderPositionStrength = defenderPositionStrength;
  readonly cards = cards;
  readonly counterStrength = counterStrength;
  readonly unitNames = unitNames;
  readonly requiredMatches = computed(() => {
    const setup = this.setup();
    return setup ? Math.min(setup.attackUnits.length,setup.defenseUnits.length) : 0;
  });
  readonly rows = computed(() => {
    const report = this.report();
    if (!report) return [];
    const {attackUnits,defenseUnits,matches} = report;
    const rows: {attack?: CombatUnit; defense?: CombatUnit}[] = attackUnits.map((attack,index) => {
      const match = matches.find(pair => pair.attacker === index);
      return {attack,defense:match && defenseUnits[match.defender]};
    });
    for (const [index,defense] of defenseUnits.entries()) {
      if (!matches.some(pair => pair.defender === index)) rows.push({defense});
    }
    return rows;
  });

  ngOnInit() {
    const setup = this.setup();
    if (setup && !this.defendingPlayer()) this.matches.set(defaultBattleMatches(setup.attackUnits,setup.defenseUnits));
  }

  artwork(kind: CombatUnitKind) {
    return kind === 'swarm' ? 'drone-swarm' : kind === 'station' ? 'space-station' : kind;
  }

  unitName(kind: CombatUnitKind) {
    return unitNames[kind];
  }

  targetOf(attacker: number) {
    return this.matches().find(match => match.attacker === attacker)?.defender ?? -1;
  }

  assignTarget(attacker: number, event: Event) {
    const defender = Number((event.target as HTMLSelectElement).value);
    const previous = this.targetOf(attacker);
    const other = this.matches().find(match => match.defender === defender && match.attacker !== attacker);
    const matches = this.matches().filter(match => match.attacker !== attacker && match.defender !== defender);
    if (other && previous >= 0) matches.push({attacker:other.attacker,defender:previous});
    if (defender >= 0) matches.push({attacker,defender});
    this.matches.set(matches);
  }

  engage() {
    const order = this.selectedOrder();
    if (!order) return;
    if (this.defendingPlayer()) {
      this.defend.emit(order);
    } else if (this.matches().length === this.requiredMatches()) {
      this.commit.emit({matches:this.matches(),tactic:this.useTactic() ? this.setup()?.tactic : undefined,attackOrder:order});
    }
  }

  orderResult(attack: CombatOrder, defense: CombatOrder) {
    if (attack === defense) return 'Stellungsvorteil · Verteidigung +' + defenderPositionStrength;
    return (combatOrders[attack].beats === defense ? 'Angriff' : 'Verteidigung') + ' +' + combatOrderStrength + ' Stärke je Duell';
  }
}
