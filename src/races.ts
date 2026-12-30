import { worldTypes } from './campaign-data.ts';

export const races = {
  humans: { name:'Terraner', home:worldTypes.gaia.name, colony:worldTypes.gaia.name, art:1, homeProductionBonus:'culture', abilities:[
    {name:'Pionierkorps', text:'Der erste Außenposten kostet 1 Metall weniger.'},
    {name:'Industrieverbund', text:'Produktionsgebäude kosten 1 Metall weniger.'}
  ] },
  greys: { name:'Cephali', home:worldTypes.gas.name, colony:worldTypes.gas.name, art:2, homeProductionBonus:'energy', abilities:[
    {name:'Wissensnetz', text:'+1 Kultur bei jedem Rundenwechsel.'},
    {name:'Forschungskollektiv', text:'Technologieforschung kostet 1 Kultur weniger.'}
  ] },
  shells: { name:'Karapax', home:worldTypes.ocean.name, colony:worldTypes.ocean.name, art:3, homeProductionBonus:'culture', abilities:[
    {name:'Panzerwall', text:'+1 auf den höchsten Würfel bei der Bodenverteidigung.'},
    {name:'Amphibische Landung', text:'Die Besiedlung eines freien Planeten kostet 1 Energie weniger.'}
  ] },
  tentacles: { name:'Oktari', home:worldTypes.ocean.name, colony:worldTypes.ocean.name, art:6, homeProductionBonus:'culture', abilities:[
    {name:'Handelskontakte', text:'Der erste Verkauf pro Runde bringt 1 Geld zusätzlich.'},
    {name:'Großhandelsrabatt', text:'Der erste Kauf pro Runde kostet 1 Geld weniger. Mindestpreis: 1 Geld.'}
  ] },
  avians: { name:'Avari', home:worldTypes.gaia.name, colony:worldTypes.gaia.name, art:1, homeProductionBonus:'culture', abilities:[
    {name:'Späherflug', text:'Deine erste Erkundung mit einem Forschungsschiff oder Shuttle pro Runde bringt 1 Energie.'},
    {name:'Himmelsrouten', text:'Mit mindestens zwei voll ausgebauten Kolonien ohne Blockade erhältst du beim Rundenwechsel 1 Metall und 1 Kultur zusätzlich.'}
  ] },
  rocks: { name:'Lithoren', home:worldTypes.rock.name, colony:worldTypes.rock.name, art:5, homeProductionBonus:'metal', abilities:[
    {name:'Gesteinsverarbeitung', text:'+1 Metall bei jedem Rundenwechsel.'},
    {name:'Felsformer', text:'Terraforming auf Gesteinsplaneten kostet weder Metall noch Kultur.'}
  ] },
  lights: { name:'Astari', home:worldTypes.habitat.name, colony:worldTypes.habitat.name, art:4, homeProductionBonus:'culture', abilities:[
    {name:'Orbitalförderung', text:'Ohne Außenposten oder fertige Kolonie fördern Forschungsschiffe im Orbit 1 Metall auf Gesteinsplaneten und 1 Kultur auf Gaia- und Ozeanplaneten. Die erste Orbitalförderung pro Runde bringt 1 zusätzliche Ressource.'},
    {name:'Lichtarchitektur', text:'Beim ersten gegründeten Habitat sparst du 1 Metall. Die Gründungen kosten nacheinander 1, 2, 3 und danach je 4 Kultur. Deine Heimat zählt dabei nicht mit.'}
  ] },
  insects: { name:'Mantiden', home:worldTypes.rock.name, colony:worldTypes.rock.name, art:0, homeProductionBonus:'metal', abilities:[
    {name:'Schwarmtaktik', text:'+1 auf den höchsten Würfel beim Orbitangriff.'},
    {name:'Brutwerften', text:'Ein neues Kampfschiff kostet je 1 Metall und 1 Geld weniger.'}
  ] }
} as const;

export type Race = keyof typeof races;
export const raceIds = Object.keys(races) as Race[];
export const raceDescriptions: Partial<Record<Race,{name:string;text:string}>> = {
  lights: {name:'Leerenbewohner',text:'Leben in Raumhabitaten und gründen ihre Kolonien im All.'}
};
