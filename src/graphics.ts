import { Component, input } from '@angular/core';
import { resourceNames } from './campaign-data';
import type { Resource } from './campaign-data';

@Component({
  selector: 'orbita-icon',
  templateUrl: './icon.html',
  styles: ':host { display: contents; }'
})
export class Icon {
  readonly name = input.required<string>();
}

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
