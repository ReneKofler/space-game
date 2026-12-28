export const races = {
  humans: { name:'Terraner', home:'Erde', colony:'Gaiawelt', art:1, perk:'Der erste Außenposten kostet ein Metall weniger.' },
  greys: { name:'Cephali', home:'Gasplanet', colony:'Gaswelt', art:2, perk:'Technokraten. +1 Kultur beim Rundenwechsel.' },
  shells: { name:'Karapax', home:'Wasserplanet', colony:'Ozeanwelt', art:3, perk:'Bodenverteidigung: +1 auf den höchsten Wurf.' },
  tentacles: { name:'Oktari', home:'Wasserplanet', colony:'Ozeanwelt', art:6, perk:'+1 Geld beim ersten Verkauf jeder Runde.' },
  avians: { name:'Avari', home:'Erdähnlicher Planet', colony:'Gaiawelt', art:1, perk:'+1 Energie beim Rundenwechsel.' },
  rocks: { name:'Lithoren', home:'Marsähnlicher Planet', colony:'Felswelt', art:5, perk:'+1 Metall beim Rundenwechsel.' },
  lights: { name:'Astari', home:'Gasplanet', colony:'Raumhabitat', art:4, perk:'Siedeln im All. Habitate liefern Kultur und zählen voll ausgebaut als Kolonien.' },
  insects: { name:'Mantiden', home:'Marsähnlicher Planet', colony:'Felswelt', art:0, perk:'Orbitangriff: +1 auf den höchsten Wurf. Letztes Terraforming kostet 1 Kultur mehr.' }
} as const;

export type Race = keyof typeof races;
export const raceIds = Object.keys(races) as Race[];
