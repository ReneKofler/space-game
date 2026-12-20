import { Component, signal } from '@angular/core';
import { App } from './app';
import { CampaignApp } from './campaign-app';

@Component({
  selector: 'orbita-root',
  imports: [App, CampaignApp],
  template: `
    @if (campaign()) {
      <orbita-campaign (classic)="select(false)" />
    } @else {
      <orbita-app (openCampaign)="select(true)" />
    }
  `,
  styles: ':host { display: contents; }'
})
export class Shell {
  readonly campaign = signal(this.loadMode());

  private loadMode() {
    try { return localStorage.getItem('orbita-mode') !== 'classic'; }
    catch { return true; }
  }

  select(campaign: boolean) {
    this.campaign.set(campaign);
    try { localStorage.setItem('orbita-mode', campaign ? 'campaign' : 'classic'); } catch {}
  }
}
