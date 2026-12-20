import test from 'node:test';
import assert from 'node:assert/strict';
import { Orbita } from './src/game.ts';
const { start, play, blocked, replay, rounds } = Orbita;

for (let n = 2; n <= 6; n++) {
  test(`${n} Spieler – Aufbau, Startspielerwechsel und Spielende`, () => {
    const names = Array.from({length:n}, (_,i) => 'Spieler ' + (i+1));
    const game = start(names);
    const moves = [];
    assert.equal(game.planets.length, n+1);
    for (const p of game.players) {
      assert.equal(p.energy, 2);
      assert.equal(p.culture, 1);
      assert.equal(p.metal, 0);
      assert.equal(p.money, 0);
    }
    for (let r = 0; r < rounds; r++) {
      assert.equal(game.round, r+1);
      assert.ok(game.players.every(p => p.missions.length === 0));
      for (let i = 0; i < 2*n; i++) {
        assert.equal(game.current, (r+i)%n);
        const move = {type:i === 0 ? 'land' : 'orbit',target:0};
        play(game, move);
        moves.push(move);
      }
    }
    assert.ok(game.finished);
    assert.ok(game.players.every(p => p.missions.length === 2));
    assert.deepEqual(replay({names,moves}), game);
    assert.throws(() => play(game,{type:'fuel'}));
  });
}

test('Belegte Landefläche erlaubt weiterhin einen Orbit', () => {
  const game = start(['A','B']);
  const landing = {type:'land',target:2};
  play(game,landing);
  assert.deepEqual(game.players[0],{name:'A',energy:0,culture:6,metal:1,money:0,missions:[landing]});
  assert.throws(() => play(game,landing), /belegt/);
  assert.equal(game.current,1);
  play(game,{type:'orbit',target:2});
  assert.equal(game.players[1].energy,5);
  assert.equal(game.players[1].culture,0);
  assert.equal(game.players[1].money,3);
  assert.equal(game.players[1].metal,0);
  assert.match(blocked(game,{type:'orbit',target:0}), /Energie/);
  play(game,{type:'fuel'});
  assert.equal(game.players[0].energy,2);
  assert.match(blocked(game,{type:'orbit',target:2}), /Kultur/);
  play(game,{type:'fuel'});
  assert.equal(game.players[0].energy,3);
  assert.equal(game.players[1].energy,8);
  assert.equal(game.players[0].metal,1);
  assert.equal(game.players[1].money,3);
  assert.equal(blocked(game,landing),'Zu wenig Kultur');
});

test('Ungültige Eingaben verändern die Partie nicht', () => {
  assert.throws(() => start(['A']));
  assert.throws(() => start(Array(7).fill('X')));
  const game = start(['A','B']);
  assert.throws(() => play(game,{type:'land',target:3}));
  assert.throws(() => play(game,{type:'warp',target:0}));
  assert.deepEqual(game,start(['A','B']));
});
