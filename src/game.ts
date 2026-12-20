export type Move = { type: 'orbit' | 'land' | 'fuel'; target?: number };
export type Resource = 'energy' | 'culture' | 'metal' | 'money';
export type World = {
  name: string;
  art: number;
  energy: number;
  culture: number;
  orbit: number;
  land: number;
  metal: number;
  money: number;
};
export type Player = Record<Resource, number> & { name: string; missions: Move[] };
export type GameRecord = { names: string[]; moves: Move[] };
export type Game = {
  players: Player[];
  planets: World[];
  round: number;
  current: number;
  turn: number;
  finished: boolean;
};
// One action per player per pass, two passes per round.
export const Orbita = (() => {
  const rounds = 5;
  const worlds: World[] = [
    { name: 'Verdia', art: 1, energy: 1, culture: 0, orbit: 4, land: 2, metal: 1, money: 1 },
    { name: 'Pyros', art: 0, energy: 2, culture: 0, orbit: 5, land: 4, metal: 3, money: 1 },
    { name: 'Aurelia', art: 2, energy: 2, culture: 1, orbit: 5, land: 6, metal: 1, money: 3 },
    { name: 'Nivora', art: 3, energy: 1, culture: 1, orbit: 4, land: 4, metal: 2, money: 2 },
    { name: 'Solara', art: 4, energy: 3, culture: 0, orbit: 6, land: 6, metal: 2, money: 3 },
    { name: 'Vulkan', art: 5, energy: 2, culture: 2, orbit: 6, land: 7, metal: 4, money: 2 },
    { name: 'Thalassa', art: 6, energy: 1, culture: 2, orbit: 5, land: 5, metal: 2, money: 3 },
  ];

  function start(names: string[]): Game {
    if (!Array.isArray(names) || names.length < 2 || names.length > 6 ||
        names.some(n => typeof n !== 'string' || !n.trim() || n.length > 16)) {
      throw new Error('Ungültige Besatzung');
    }
    return {
      players: names.map(name => ({ name, energy: 2, culture: 1, metal: 0, money: 0, missions: [] })),
      planets: worlds.slice(0, names.length + 1),
      round: 1, current: 0, turn: 0, finished: false
    };
  }

  function blocked(game: Game, { type, target }: Move) {
    if (game.finished) return 'Die Partie ist beendet.';
    if (type === 'fuel') return '';
    const world = game.planets[target ?? -1];
    if (!Number.isInteger(target) || !world || !['orbit', 'land'].includes(type)) {
      return 'Ungültiger Flug.';
    }
    const player = game.players[game.current];
    if (type === 'land' && game.players.some(p =>
        p.missions.some(m => m.type === 'land' && m.target === target))) {
      return 'Landeplatz belegt';
    }
    if (player.energy < world.energy) return 'Zu wenig Energie';
    if (player.culture < world.culture) return 'Zu wenig Kultur';
    return '';
  }

  function play(game: Game, move: Move) {
    const reason = blocked(game, move);
    if (reason) throw new Error(reason);
    const { players, current, planets } = game;
    const player = players[current];
    const world = planets[move.target ?? -1];
    if (move.type === 'fuel') {
      player.energy += 2;
    } else {
      player.energy -= world.energy;
      player.culture -= world.culture;
      if (move.type === 'orbit') {
        player.energy += world.orbit;
        player.money += world.money;
      } else {
        player.culture += world.land;
        player.metal += world.metal;
      }
    }
    player.missions.push(move);
    game.turn++;
    if (game.turn === players.length * 2) {
      if (game.round === rounds) {
        game.finished = true;
        return;
      }
      for (const p of players) {
        p.missions = [];
        p.energy++;
      }
      game.turn = 0;
      game.round++;
    }
    game.current = (game.round - 1 + game.turn) % players.length;
  }

  function replay({ names, moves }: GameRecord) {
    const game = start(names);
    if (!Array.isArray(moves) || moves.length > rounds * 2 * names.length) {
      throw new Error('Ungültiger Spielstand');
    }
    for (const move of moves) play(game, move);
    return game;
  }

  return { rounds, start, blocked, play, replay };
})();
