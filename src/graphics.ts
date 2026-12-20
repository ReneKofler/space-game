import { Component, input } from '@angular/core';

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
    <span class="amount" [title]="kind() === 'energy' ? 'Energie' : 'Kultur'">
      <orbita-icon [name]="kind()" /><b>{{ bonus() ? '+' : '' }}{{ value() }}</b>
      <span class="sr">{{ kind() === 'energy' ? ' Energie' : ' Kultur' }}</span>
    </span>
  `,
  styles: ':host { display: contents; }'
})
export class Amount {
  readonly kind = input.required<'energy' | 'culture'>();
  readonly value = input.required<number>();
  readonly bonus = input(false);
}
