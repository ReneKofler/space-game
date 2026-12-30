import { Component, computed, input, output } from '@angular/core';
import { cards, starts } from './campaign-data';
import type { Card, StartCard } from './campaign-data';
import { Icon } from './graphics';

type CardId = Card | StartCard;

const artwork: Partial<Record<CardId, number>> = {
  battery: 0, ore: 1, fund: 2, archive: 3, scout: 4, envoy: 5, engineers: 6, security: 7,
  evacuate: 10, refinery: 11, bastion: 13
};

export function cardArtworkPosition(id: CardId) {
  const index = artwork[id] ?? 0;
  return `${index % 4 * (100 / 3)}% ${Math.floor(index / 4) * (100 / 3)}%`;
}

export function cardArtworkImage(id: CardId) {
  if (id === 'pact') return 'assets/card-mercenary-contract.jpg';
  if (id === 'yard') return 'assets/construction/orbital-shipyard.jpg';
  if (id === 'reserve') return 'assets/cards/terraform.jpg';
  return artwork[id] === undefined ? 'assets/cards/' + id + '.jpg' : undefined;
}

const maneuverIcons: Record<Card, string> = {
  reserve:'terraform',pact:'warship',evacuate:'flag',refinery:'fuel',yard:'plus',bastion:'target',
  probe:'target',repair:'plus',jammer:'off',industry:'metal',shield:'orbit',depot:'outpost',observatory:'station',
  salvage:'asteroid',retreat:'undo',hospital:'plus',pioneers:'outpost',tradeRoute:'money',stationModule:'station',
  veterans:'troop',convoy:'warship'
};

@Component({
  selector: 'orbita-playing-card',
  imports: [Icon],
  template: `
    @let card = face();
    <span class="playing-card" [class.compact]="compact()" [class.summary-card]="summary()" [attr.data-kind]="card.kind">
      <span class="card-masthead">
        <orbita-icon [name]="card.icon" />
        <span>{{ card.type }}</span>
        @if (card.kind !== 'starting') {
          @if (exchangeMode() !== 'symbol') {
            <button type="button" class="exchange-corner" [disabled]="exchangeMode() === 'disabled'"
              [attr.aria-label]="card.name + ' zufällig tauschen'"
              title="Zufallstausch · 2 Ressourcen einer Sorte oder 1 Flottenzug" (click)="$event.stopPropagation(); redeem.emit()">
              <orbita-icon name="dice" />
            </button>
          } @else { <orbita-icon name="dice" /> }
        }
        @else { <span aria-hidden="true">✦</span> }
      </span>
      <span class="card-illustration" aria-hidden="true" [style.background-position]="position()">
        @if (artworkImage(); as src) { <img [src]="src" alt="" /> }
      </span>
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
        <span class="imprint-logo" aria-hidden="true">✦</span>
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

  protected readonly face = computed(() => {
    const id = this.id();
    if (Object.hasOwn(starts, id)) {
      return { ...starts[id as StartCard], type: 'Startkarte', kind: 'starting', science:null };
    }
    const card = cards[id as Card];
    return {
      ...card,
      type: card.kind === 'tech' ? 'Technologie' : 'Manöver',
      icon: maneuverIcons[id as Card],
      science: card.kind === 'tech' ? card.science : null
    };
  });

  protected readonly position = computed(() => cardArtworkPosition(this.id()));
  protected readonly artworkImage = computed(() => cardArtworkImage(this.id()));
}
