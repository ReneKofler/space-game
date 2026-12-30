import { Component, computed, input, OnDestroy, OnInit, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { troopNames, warshipClasses } from './campaign';
import type { BattleDie, BattleReport } from './campaign';

const pips: readonly number[][] = [[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
const rollingFaces = [1,4,2,6,3,5];
const unitNames = {
  ...troopNames, fighter:warshipClasses.fighter.name, cruiser:warshipClasses.cruiser.name, destroyer:warshipClasses.destroyer.name
};

@Component({
  selector:'orbita-battle-view',
  imports:[NgTemplateOutlet],
  templateUrl:'./battle-view.html',
  styleUrl:'./battle-view.css'
})
export class BattleView implements OnInit, OnDestroy {
  readonly report = input.required<BattleReport>();
  readonly location = input.required<string>();
  readonly attacker = input.required<string>();
  readonly defender = input.required<string>();
  readonly animate = input(false);
  readonly done = output<void>();
  readonly frame = signal(0);
  readonly rolling = signal(false);
  readonly pips = pips;
  readonly math = Math;
  readonly pairs = computed(() => {
    const {attackDice,defenseDice,attackUnits,defenseUnits} = this.report();
    return Array.from({length:Math.max(attackDice.length,defenseDice.length)},(_,i) => ({
      attack:attackDice[i],
      defense:defenseDice[i],
      attacker:attackUnits?.[i],
      defender:defenseUnits?.[i]
    }));
  });
  private animation?: ReturnType<typeof setInterval>;

  ngOnInit() {
    if (!this.animate() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.rolling.set(true);
    this.animation = setInterval(() => {
      this.frame.update(frame => frame + 1);
      if (this.frame() >= 9) this.reveal();
    },85);
  }

  ngOnDestroy() { clearInterval(this.animation); }

  reveal() {
    clearInterval(this.animation);
    this.rolling.set(false);
  }

  visibleFace(result: number, row: number, side: number) {
    return this.rolling() ? rollingFaces[(this.frame() + row * 2 + side * 3) % rollingFaces.length] : result;
  }

  unitLabel(die: BattleDie | undefined) {
    if (!die) return '';
    return (die.kind ? unitNames[die.kind] : 'Raumstation') + (die.counter ? ' +1 Konter' : '');
  }
}
