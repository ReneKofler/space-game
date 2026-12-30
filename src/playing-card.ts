import { Component, computed, input, output } from '@angular/core';
import { cards, resourceNames, starts } from './campaign-data';
import type { Card, StartCard } from './campaign-data';
import { Amount, Icon } from './graphics';

type CardId = Card | StartCard;

const artwork: Record<CardId, number> = {
  battery: 0, ore: 1, fund: 2, archive: 3, scout: 4, envoy: 5, engineers: 6, security: 7,
  reserve: 8, pact: 9, evacuate: 10, refinery: 11, yard: 12, bastion: 13
};

export function cardArtworkPosition(id: CardId) {
  const index = artwork[id];
  return `${index % 4 * (100 / 3)}% ${Math.floor(index / 4) * (100 / 3)}%`;
}

const maneuverIcons: Record<Card, string> = {
  reserve: 'energy', pact: 'orbit', evacuate: 'flag', refinery: 'fuel', yard: 'plus', bastion: 'target'
};

@Component({
  selector: 'orbita-playing-card',
  imports: [Amount, Icon],
  template: `
    @let card = face();
    <span class="playing-card" [class.compact]="compact()" [class.summary-card]="summary()" [attr.data-kind]="card.kind">
      <span class="card-masthead">
        <orbita-icon [name]="card.icon" />
        <span>{{ card.type }}</span>
        @if (card.exchange) {
          @if (exchangeMode() !== 'symbol') {
            <button type="button" class="exchange-corner" [disabled]="exchangeMode() === 'disabled'"
              [attr.aria-label]="card.name + ' gegen 1 ' + resourceNames[card.exchange] + ' tauschen'"
              [title]="'Tauschen · +1 ' + resourceNames[card.exchange]" (click)="$event.stopPropagation(); redeem.emit()">
              <orbita-icon [name]="card.exchange" />
            </button>
          } @else { <orbita-icon [name]="card.exchange" /> }
        }
        @else { <span aria-hidden="true">✦</span> }
      </span>
      <span class="card-illustration" aria-hidden="true" [style.background-position]="position()"></span>
      <span class="card-rules">
        <strong>{{ card.name }}</strong>
        @if (summary()) {
          <button type="button" class="card-info" [attr.aria-label]="'Details zu ' + card.name"
            [title]="'Details zu ' + card.name" aria-haspopup="dialog" (click)="details.emit()">
            <span aria-hidden="true">i</span>
          </button>
        } @else {
          @if (card.science) { <small>{{ card.science }}</small> }
          <span>{{ card.text }}</span>
        }
      </span>
      <span class="card-imprint">
        @if (card.cost; as cost) {
          <span class="sr">Baukosten</span>
          <orbita-amount kind="metal" [value]="cost.metal" />
          <orbita-amount kind="money" [value]="cost.money" />
        } @else {
          <span class="imprint-logo" aria-hidden="true">✦</span>
        }
        <span aria-hidden="true" class="imprint-name">ORBITA</span>
      </span>
    </span>
  `,
  styleUrl: './playing-card.css'
})
export class PlayingCard {
  readonly id = input.required<CardId>();
  readonly compact = input(false);
  readonly summary = input(false);
  readonly exchangeMode = input<'symbol' | 'enabled' | 'disabled'>('symbol');
  readonly redeem = output<void>();
  readonly details = output<void>();
  protected readonly resourceNames = resourceNames;

  protected readonly face = computed(() => {
    const id = this.id();
    if (Object.hasOwn(starts, id)) {
      return { ...starts[id as StartCard], type: 'Startkarte', kind: 'starting', cost: null, exchange:null, science:null };
    }
    const card = cards[id as Card];
    return {
      ...card,
      type: card.kind === 'tech' ? 'Technologie' : 'Manöver',
      icon: maneuverIcons[id as Card],
      science: card.kind === 'tech' ? card.science : null,
      cost: card.kind === 'tech' ? card : null
    };
  });

  protected readonly position = computed(() => cardArtworkPosition(this.id()));
}
