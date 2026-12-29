export const races = {
  humans: { name:'Terraner', home:'Erde', colony:'Gaiawelt', art:1, abilities:[
    {name:'Pionierkorps', text:'Der erste Außenposten kostet 1 Metall weniger.'},
    {name:'Industrieverbund', text:'Produktionsgebäude kosten 1 Metall weniger.'}
  ] },
  greys: { name:'Cephali', home:'Gasplanet', colony:'Gaswelt', art:2, abilities:[
    {name:'Wissensnetz', text:'+1 Kultur bei jedem Rundenwechsel.'},
    {name:'Forschungskollektiv', text:'Technologieforschung kostet 1 Kultur weniger.'}
  ] },
  shells: { name:'Karapax', home:'Wasserplanet', colony:'Ozeanwelt', art:3, abilities:[
    {name:'Panzerwall', text:'+1 auf den höchsten Würfel bei der Bodenverteidigung.'},
    {name:'Amphibische Landung', text:'Die Besiedlung eines freien Planeten kostet 1 Energie weniger.'}
  ] },
  tentacles: { name:'Oktari', home:'Wasserplanet', colony:'Ozeanwelt', art:6, abilities:[
    {name:'Handelskontakte', text:'Der erste Verkauf pro Runde bringt 1 Geld zusätzlich.'},
    {name:'Großhandelsrabatt', text:'Der erste Kauf pro Runde kostet 1 Geld weniger. Mindestpreis: 1 Geld.'}
  ] },
  avians: { name:'Avari', home:'Erdähnlicher Planet', colony:'Gaiawelt', art:1, abilities:[
    {name:'Späherflug', text:'Entdeckst du mit einem Forschungsschiff den ersten Sektor der Runde, erhältst du 1 Energie.'},
    {name:'Pulsarsegler', text:'Bei der Entdeckung eines Pulsars erhältst du 1 zusätzliche Energie.'}
  ] },
  rocks: { name:'Lithoren', home:'Marsähnlicher Planet', colony:'Felswelt', art:5, abilities:[
    {name:'Gesteinsverarbeitung', text:'+1 Metall bei jedem Rundenwechsel.'},
    {name:'Felsformer', text:'Terraforming auf Erzplaneten kostet weder Metall noch Kultur.'}
  ] },
  lights: { name:'Astari', home:'Raumhabitat', colony:'Raumhabitat', art:4, abilities:[
    {name:'Orbitalförderung', text:'Forschungsschiffe fördern auf Planeten ohne Außenposten direkt aus dem Orbit. Die erste Förderung aus dem Orbit pro Runde bringt 1 zusätzliche Ressource des jeweiligen Typs.'},
    {name:'Lichtarchitektur', text:'Das erste Raumhabitat kostet 1 Energie. Danach kostet der Bau zusätzlich 1 Metall.'}
  ] },
  insects: { name:'Mantiden', home:'Marsähnlicher Planet', colony:'Felswelt', art:0, abilities:[
    {name:'Schwarmtaktik', text:'+1 auf den höchsten Würfel beim Orbitangriff.'},
    {name:'Brutwerften', text:'Ein neues Kampfschiff kostet je 1 Metall und 1 Geld weniger.'}
  ] }
} as const;

export type Race = keyof typeof races;
export const raceIds = Object.keys(races) as Race[];
export const raceDescriptions: Partial<Record<Race,{name:string;text:string}>> = {
  lights: {name:'Leerenbewohner',text:'Leben in Raumhabitaten und gründen ihre Kolonien im All.'}
};
