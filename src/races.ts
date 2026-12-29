export const races = {
  humans: { name:'Terraner', home:'Erde', colony:'Gaiawelt', art:1, homeProductionBonus:'culture', abilities:[
    {name:'Pionierkorps', text:'Der erste Außenposten kostet 1 Metall weniger.'},
    {name:'Industrieverbund', text:'Produktionsgebäude kosten 1 Metall weniger.'}
  ] },
  greys: { name:'Cephali', home:'Gasplanet', colony:'Gaswelt', art:2, homeProductionBonus:'energy', abilities:[
    {name:'Wissensnetz', text:'+1 Kultur bei jedem Rundenwechsel.'},
    {name:'Forschungskollektiv', text:'Technologieforschung kostet 1 Kultur weniger.'}
  ] },
  shells: { name:'Karapax', home:'Wasserplanet', colony:'Ozeanwelt', art:3, homeProductionBonus:'culture', abilities:[
    {name:'Panzerwall', text:'+1 auf den höchsten Würfel bei der Bodenverteidigung.'},
    {name:'Amphibische Landung', text:'Die Besiedlung eines freien Planeten kostet 1 Energie weniger.'}
  ] },
  tentacles: { name:'Oktari', home:'Wasserplanet', colony:'Ozeanwelt', art:6, homeProductionBonus:'culture', abilities:[
    {name:'Handelskontakte', text:'Der erste Verkauf pro Runde bringt 1 Geld zusätzlich.'},
    {name:'Großhandelsrabatt', text:'Der erste Kauf pro Runde kostet 1 Geld weniger. Mindestpreis: 1 Geld.'}
  ] },
  avians: { name:'Avari', home:'Erdähnlicher Planet', colony:'Gaiawelt', art:1, homeProductionBonus:'culture', abilities:[
    {name:'Späherflug', text:'Entdeckst du mit einem Forschungsschiff den ersten Sektor der Runde, erhältst du 1 Energie.'},
    {name:'Himmelsrouten', text:'Mit mindestens zwei voll ausgebauten Kolonien ohne Blockade erhältst du beim Rundenwechsel 1 Metall und 1 Kultur zusätzlich.'}
  ] },
  rocks: { name:'Lithoren', home:'Marsähnlicher Planet', colony:'Felswelt', art:5, homeProductionBonus:'metal', abilities:[
    {name:'Gesteinsverarbeitung', text:'+1 Metall bei jedem Rundenwechsel.'},
    {name:'Felsformer', text:'Terraforming auf Erzplaneten kostet weder Metall noch Kultur.'}
  ] },
  lights: { name:'Astari', home:'Raumhabitat', colony:'Raumhabitat', art:4, homeProductionBonus:'culture', abilities:[
    {name:'Orbitalförderung', text:'Forschungsschiffe fördern aus dem Orbit von Erzplaneten und bewohnbaren Welten ohne Außenposten 1 Metall bzw. 1 Kultur. Die erste Orbitalförderung pro Runde bringt 1 zusätzliche Ressource.'},
    {name:'Lichtarchitektur', text:'Beim ersten gegründeten Habitat sparst du 1 Metall. Die Gründungen kosten nacheinander 1, 2, 3 und danach je 4 Kultur. Deine Heimat zählt dabei nicht mit.'}
  ] },
  insects: { name:'Mantiden', home:'Marsähnlicher Planet', colony:'Felswelt', art:0, homeProductionBonus:'metal', abilities:[
    {name:'Schwarmtaktik', text:'+1 auf den höchsten Würfel beim Orbitangriff.'},
    {name:'Brutwerften', text:'Ein neues Kampfschiff kostet je 1 Metall und 1 Geld weniger.'}
  ] }
} as const;

export type Race = keyof typeof races;
export const raceIds = Object.keys(races) as Race[];
export const raceDescriptions: Partial<Record<Race,{name:string;text:string}>> = {
  lights: {name:'Leerenbewohner',text:'Leben in Raumhabitaten und gründen ihre Kolonien im All.'}
};
