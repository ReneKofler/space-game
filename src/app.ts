import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Amount, Icon, Rocket } from './graphics';
import { Orbita } from './game';
import type { GameRecord, Move } from './game';

const storageKey = 'orbita-v1';
const colors = [
  ['#60b6ff', '0deg', 'Blau'], ['#ff9065', '162deg', 'Orange'],
  ['#55e4bc', '-55deg', 'Grün'], ['#e597ff', '76deg', 'Violett'],
  ['#ffda67', '-158deg', 'Gelb'], ['#ff719e', '117deg', 'Pink']
];
const layouts = [
  [[21,49,1.02],[49,29,.84],[78,48,1.29]],
  [[16,49,1],[37,28,.77],[60,53,1.36],[83,32,.84]],
  [[12,49,.92],[31,26,.76],[50,54,1.22],[69,27,.82],[88,50,.9]],
  [[10,51,.88],[26,25,.75],[42,54,1.14],[58,26,.8],[74,52,.96],[90,28,.76]],
  [[8,51,.9],[22,25,.78],[36,54,1.18],[50,26,.84],[64,52,.96],[78,25,.8],[92,52,.89]]
];

type Panel = 'rules' | 'setup' | 'results' | 'fuel' | 'world';

@Component({
  selector: 'orbita-app',
  imports: [FormsModule, Icon, Rocket, Amount],
  templateUrl: './app.html'
})
export class App {
  readonly openCampaign = output<void>();
  private readonly modal = viewChild.required<ElementRef<HTMLDialogElement>>('modal');
  private readonly map = viewChild.required<ElementRef<HTMLElement>>('map');
  private readonly destroy = inject(DestroyRef);
  private readonly compactMap = matchMedia('(max-width: 700px)');
  private readonly compact = signal(this.compactMap.matches);
  readonly mapHeight = signal(374);
  readonly rounds = Orbita.rounds;
  readonly counts = [2,3,4,5,6];
  readonly slots = [0,1];
  readonly resources = ['energy', 'culture', 'metal', 'money'] as const;
  readonly defaults = Array.from({ length: 6 }, (_, index) => 'Spieler ' + (index + 1));
  readonly panel = signal<Panel>('rules');
  readonly sound = signal(false);
  readonly status = signal('');
  readonly target = signal(0);
  readonly animation = signal<Keyframe[] | null>(null);
  readonly flight = viewChild<ElementRef<HTMLElement>>('flight');
  private audio?: AudioContext;
  private noticeTimer?: ReturnType<typeof setTimeout>;
  private flightId = 0;

  readonly record = signal<GameRecord>(this.loadRecord());
  readonly game = computed(() => Orbita.replay(this.record()));
  readonly current = computed(() => this.game().players[this.game().current]);
  readonly world = computed(() => this.game().planets[this.target()]);
  readonly scores = computed(() => this.game().players.map((player, index) => ({...player, index}))
    .sort((a,b) => b.culture - a.culture));
  readonly nameDraft = [...this.defaults];
  count = 3;

  readonly positions = computed(() => {
    const n = this.game().planets.length;
    return layouts[n-3].map(([x,y,scale], i) => this.compact() ? [
      i === n-1 && n%2 ? 50 : i%2 ? 75 : 25,
      100*(Math.floor(i/2)+.36)/Math.ceil(n/2), scale
    ] : [x,y,scale]);
  });

  readonly route = computed(() => {
    const positions = this.positions();
    const segments = positions.map(([x,y], i) => {
      if (!i) return `M -8 12 Q 1 ${y} ${x} ${y}`;
      const [prevX,prevY] = positions[i-1];
      const mid = (prevX+x)/2;
      return `C ${mid} ${prevY} ${mid} ${y} ${x} ${y}`;
    });
    return segments.join(' ') + ` Q 98 ${positions[positions.length-1][1]} 108 80`;
  });

  readonly visits = computed(() => this.game().planets.map((_, target) => {
    const visitors = this.game().players.flatMap((p, index) =>
      p.missions.filter(m => m.target === target).map(m => ({ index, name: p.name, type: m.type })));
    return {
      orbits: visitors.filter(v => v.type === 'orbit'),
      landing: visitors.find(v => v.type === 'land')
    };
  }));

  constructor() {
    try { this.sound.set(localStorage.getItem('orbita-sound') === 'true'); } catch {}
    afterNextRender(() => {
      const resize = new ResizeObserver(([entry]) => this.mapHeight.set(entry.contentRect.height));
      resize.observe(this.map().nativeElement);
      const change = (event: MediaQueryListEvent) => this.compact.set(event.matches);
      this.compactMap.addEventListener('change', change);
      this.destroy.onDestroy(() => {
        resize.disconnect();
        this.compactMap.removeEventListener('change', change);
        clearTimeout(this.noticeTimer);
      });
      if (this.game().finished) this.show('results');
    });
  }

  color(index: number) { return colors[index][0]; }
  hue(index: number) { return colors[index][1]; }
  colorName(index: number) { return colors[index][2]; }

  show(panel: Panel) {
    this.panel.set(panel);
    const dialog = this.modal().nativeElement;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  close() {
    this.modal().nativeElement.close();
  }

  onBackdrop(event: MouseEvent) {
    const dialog = this.modal().nativeElement;
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) this.close();
  }

  chooseWorld(index: number) {
    if (this.game().finished) return this.show('results');
    this.target.set(index);
    this.show('world');
  }

  reason(type: 'land' | 'orbit') {
    return Orbita.blocked(this.game(), { type, target: this.target() });
  }

  missionTitle(move?: Move) {
    if (!move) return 'Startbereit';
    if (move.type === 'fuel') return 'Aufgetankt';
    return this.game().planets[move.target!].name + (move.type === 'land' ? ' · Gelandet' : ' · Im Orbit');
  }

  setup() {
    this.count = this.record().names.length;
    this.defaults.forEach((name, i) => this.nameDraft[i] = this.record().names[i] ?? name);
    this.show('setup');
  }

  start() {
    const names = this.nameDraft.slice(0, this.count).map((name, i) => name.trim() || this.defaults[i]);
    this.save({ names, moves: [] });
  }

  undo() {
    this.save({ ...this.record(), moves: this.record().moves.slice(0,-1) });
    this.notify('Letzter Zug rückgängig gemacht');
  }

  act(type: Move['type']) {
    const move = type === 'fuel' ? { type } : { type, target: this.target() };
    const game = this.game();
    if (Orbita.blocked(game, move)) return;
    if (move.target !== undefined) this.launch(move.target);
    this.save({ ...this.record(), moves: [...this.record().moves, move] });
    if (this.game().finished) return;
    const event = type === 'fuel' ? 'aufgetankt' :
      (type === 'land' ? 'Landung auf ' : 'Orbit um ') + game.planets[this.target()].name;
    this.notify(game.players[game.current].name + ' · ' + event +
      (this.game().round !== game.round ? ' · Neue Runde, alle Raketen zurück!' : ''));
  }

  toggleSound() {
    this.sound.update(on => !on);
    try { localStorage.setItem('orbita-sound', String(this.sound())); } catch {}
    this.chime();
  }

  private loadRecord(): GameRecord {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const record = JSON.parse(saved);
        Orbita.replay(record);
        return record;
      }
    } catch {}
    return { names: this.defaults.slice(0,3), moves: [] };
  }

  private save(record: GameRecord) {
    this.close();
    this.record.set(record);
    this.status.set('');
    try {
      localStorage.setItem(storageKey, JSON.stringify(record));
    } catch {
      this.notify('Spielstand nur bis zum Schließen verfügbar.');
    }
    if (this.game().finished) this.show('results');
    this.chime();
  }

  private notify(message: string) {
    clearTimeout(this.noticeTimer);
    this.status.set(message);
    this.noticeTimer = setTimeout(() => this.status.set(''), 2700);
  }

  private chime() {
    if (!this.sound() || !window.AudioContext) return;
    this.audio ??= new AudioContext();
    const audio = this.audio;
    [440,659].forEach((hz,i) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const time = audio.currentTime + i*.085;
      oscillator.frequency.value = hz;
      gain.gain.setValueAtTime(.045, time);
      gain.gain.exponentialRampToValueAtTime(.0001, time+.28);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(time);
      oscillator.stop(time+.3);
    });
  }

  readonly flightColor = signal('');
  private launch(index: number) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const origin = document.querySelector('.active .fleet > span:not(.spent) .rocket')?.getBoundingClientRect();
    const target = this.map().nativeElement.querySelector('.p' + index)?.getBoundingClientRect();
    if (!origin || !target) return;
    const x = origin.left + origin.width / 2;
    const y = Math.min(innerHeight, origin.top + origin.height / 2);
    const dx = target.left + target.width / 2 - x;
    const dy = target.top + target.height / 2 - y;
    const angle = Math.atan2(dx, -dy) * 180 / Math.PI;
    const frame = (t: number, scale: number, tilt: number) => ({
      transform: `translate(${x+dx*t}px,${y+dy*t-70*Math.sin(t*Math.PI)}px) rotate(${tilt}deg) scale(${scale})`
    });
    const frames = [frame(0,.8,0), frame(.35,1.3,angle), frame(.76,.95,angle), frame(1,.1,angle)];
    const id = ++this.flightId;
    this.flightColor.set(this.color(this.game().current));
    this.animation.set(frames);
    requestAnimationFrame(() => {
      if (id !== this.flightId) return;
      const element = this.flight()?.nativeElement;
      if (!element) return;
      element.animate(frames, { duration: 680, easing: 'ease-in-out' }).onfinish =
        () => { if (id === this.flightId) this.animation.set(null); };
    });
  }
}
