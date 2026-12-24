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
    @let income = roundIncome();
    @let label = labels[kind()];
    <span class="amount" [title]="income == null ? label : value() + ' ' + label + ' im Vorrat, +' + income + ' beim Rundenwechsel'">
      <orbita-icon [name]="kind()" /><b>{{ bonus() ? '+' : '' }}{{ value() }}</b>
      <span class="sr">{{ ' ' + label }}</span>
      @if (income != null) {
        <span class="round-income" [class.zero-income]="income === 0" aria-hidden="true">+{{ income }}</span>
        <span class="sr">{{ ', erwarteter Rundenertrag: ' + income }}</span>
      }
    </span>
  `,
  styles: `
    :host { display: contents; }
    .round-income { color: #9bdcbd; font-size: .88em; font-weight: 600; }
    .zero-income { color: #a4b4cc; }
  `
})
export class Amount {
  protected readonly labels = resourceNames;
  readonly kind = input.required<Resource>();
  readonly value = input.required<number>();
  readonly bonus = input(false);
  readonly roundIncome = input<number | null>();
}
