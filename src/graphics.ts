import { Component, input } from '@angular/core';
import type { Resource } from './game';

const resourceNames: Record<Resource, string> = {
  energy: 'Energie',
  culture: 'Kultur',
  metal: 'Metall',
  money: 'Geld'
};

@Component({
  selector: 'orbita-icon',
  templateUrl: './icon.html',
  styles: ':host { display: contents; }'
})
export class Icon {
  readonly name = input.required<string>();
}

@Component({
  selector: 'orbita-rocket',
  templateUrl: './rocket.html',
  styles: ':host { display: contents; }'
})
export class Rocket {}

@Component({
  selector: 'orbita-amount',
  imports: [Icon],
  template: `
    <span class="amount" [title]="labels[kind()]">
      <orbita-icon [name]="kind()" /><b>{{ bonus() ? '+' : '' }}{{ value() }}</b>
      <span class="sr">{{ ' ' + labels[kind()] }}</span>
    </span>
  `,
  styles: ':host { display: contents; }'
})
export class Amount {
  protected readonly labels = resourceNames;
  readonly kind = input.required<Resource>();
  readonly value = input.required<number>();
  readonly bonus = input(false);
}
