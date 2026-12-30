import { playBotMatch, simulationStats, strategyNames, tallyMatch } from './campaign-bots.ts';
import type { Simulation } from './campaign-bots.ts';
import { random } from './campaign.ts';
import type { PlayerCount, Seat, StartRules, Strategy } from './campaign.ts';
import { raceIds, races } from './races.ts';
import type { Race } from './races.ts';

export type SimulationConfig = {
  games: number;
  players: PlayerCount;
  rounds: number;
  seed: number;
  pilots: (Strategy | 'random')[];
  rules: StartRules;
  compareAbilities: boolean;
};

export type AbilityResult = {
  race: Race;
  ability: 0 | 1;
  games: number;
  withAbility: number;
  withoutAbility: number;
};

export type SimulationReport = {
  matches: Simulation;
  abilities: AbilityResult[];
  done: boolean;
};

const strategies = Object.keys(strategyNames) as Strategy[];
export const abilitySampleLimit = 200;

export function* simulateSeries(config: SimulationConfig): Generator<SimulationReport> {
  const matches = simulationStats(config.players);
  const abilities = config.compareAbilities && !config.rules.disableRaceAbilities
    ? raceIds.flatMap(race => ([0,1] as const).map(ability => ({
        race,ability,games:0,withAbility:0,withoutAbility:0
      })))
    : [];
  const rng = {rng:config.seed};
  for (let match = 0; match < config.games; match++) {
    const remaining = [...raceIds];
    const seats: Seat[] = config.pilots.slice(0,config.players).map(pilot => {
      const [race] = remaining.splice(Math.floor(random(rng) * remaining.length),1);
      const randomStrategy = strategies[Math.floor(random(rng) * strategies.length)];
      return {
        race,
        name:races[race].name,
        pilot:pilot === 'random' ? randomStrategy : pilot
      };
    });
    const seed = Math.floor(random(rng) * 2 ** 32);
    const baseline = playBotMatch(seats,seed,config.rounds,config.rules);
    tallyMatch(matches,baseline,config.rounds);
    for (const result of abilities) {
      if (result.games >= abilitySampleLimit) continue;
      const seat = seats.findIndex(entry => entry.race === result.race);
      if (seat < 0) continue;
      const trial = playBotMatch(seats,seed,config.rounds,config.rules,{seat,ability:result.ability});
      result.games++;
      result.withAbility += Number(baseline.winner === seat);
      result.withoutAbility += Number(trial.winner === seat);
    }
    yield {matches,abilities,done:matches.finished === config.games};
  }
}
