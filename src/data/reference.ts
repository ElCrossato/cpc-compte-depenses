// Données de référence extraites de « Déclaration des frais encourus 2027.xlsx »
export interface Depot { code: string; alt: string; region: string; bureau: string; adresse: string; kmMtl: number | null; kmQc: number | null }
export const DEPOTS: Depot[] = [
{
"code": "B002",
"alt": "",
"region": "Québec",
"bureau": "Alma",
"adresse": "PDF Alma 160 av Saint-Joseph S, Alma G8B3E8",
"kmMtl": 491,
"kmQc": 225
},
{
"code": "B003",
"alt": "",
"region": "Montréal",
"bureau": "Amos",
"adresse": "PDF Amos 32 1re avnue Ouest, Amos J9T1T8",
"kmMtl": 583,
"kmQc": 829
},
{
"code": "B004",
"alt": "B182",
"region": "Montréal",
"bureau": "Anjou",
"adresse": "PDF Anjou 7200 blvd Joseph-Renaud, Anjou H1K3V7",
"kmMtl": 20,
"kmQc": 248
},
{
"code": "B007",
"alt": "",
"region": "Montréal",
"bureau": "Aylmer",
"adresse": "PDF Aylmer 210 ch d'Aylmer, Aylmer J9H1A3",
"kmMtl": 198,
"kmQc": 452
},
{
"code": "B009",
"alt": "",
"region": "Québec",
"bureau": "Baie-Comeau",
"adresse": "PDF Baie-Comeau 976 rue Comtois, Baie-Comeau G5C1K1",
"kmMtl": 671,
"kmQc": 409
},
{
"code": "B118",
"alt": "",
"region": "Québec",
"bureau": "Beauport",
"adresse": "PDF Beauport 70 rue Carmichael, Québec G1E6H8",
"kmMtl": 275,
"kmQc": 13
},
{
"code": "B014",
"alt": "",
"region": "Montréal",
"bureau": "Beloeil",
"adresse": "PDF Beloeil 595 blvd Sir-Wilfrid-Laurier, Beloeil J3G4J1",
"kmMtl": 50,
"kmQc": 223
},
{
"code": "B015",
"alt": "",
"region": "Montréal",
"bureau": "Boucherville",
"adresse": "PDF Boucherville 131 rue Jacques-Ménard, Boucherv. J4B1S5",
"kmMtl": 31,
"kmQc": 245
},
{
"code": "B090",
"alt": "B022, B144, B163",
"region": "Montréal",
"bureau": "Bridge",
"adresse": "PDF Bridge 225 rue Bridge, Montréal H3C3W5",
"kmMtl": 17,
"kmQc": 255
},
{
"code": "B017",
"alt": "",
"region": "Montréal",
"bureau": "Brossard",
"adresse": "PDF Brossard 10 rue Place du Commerce, Brossard J4W0A4",
"kmMtl": 25,
"kmQc": 254
},
{
"code": "B018",
"alt": "",
"region": "Montréal",
"bureau": "Buckingham",
"adresse": "PDF Buckingham 166 av Lépine, Gatnieau J8L4M4",
"kmMtl": 161,
"kmQc": 406
},
{
"code": "B088",
"alt": "B033, B085",
"region": "Montréal",
"bureau": "Chabanel",
"adresse": "PDF Chabanel 333 rue Chabanel Ouest, Montréal H2N2G1",
"kmMtl": 10,
"kmQc": 259
},
{
"code": "B025",
"alt": "",
"region": "Montréal",
"bureau": "Chambly",
"adresse": "PDF Chambly 963 blvd. Simard, Chambly J3L4C5",
"kmMtl": 44,
"kmQc": 241
},
{
"code": "B026",
"alt": "",
"region": "Montréal",
"bureau": "Champlain",
"adresse": "PDF Champlain 7979 rue Cordner, Lasalle H8N2X2",
"kmMtl": 16,
"kmQc": 269
},
{
"code": "B121",
"alt": "",
"region": "Québec",
"bureau": "Charlesbourg",
"adresse": "PDF Charlesbourg 250 74ième Rue E, Québec G1H0B1",
"kmMtl": 270,
"kmQc": 5
},
{
"code": "B027",
"alt": "",
"region": "Montréal",
"bureau": "Châteauguay",
"adresse": "PDF Châteauguay 300 blvd P.-Boursier, Châteauguay J6J4Z2",
"kmMtl": 24,
"kmQc": 278
},
{
"code": "B028",
"alt": "",
"region": "Québec",
"bureau": "Chibougamau",
"adresse": "PDF Chibougamau 621 3ième Rue, Chibougamau G8P0A7",
"kmMtl": 698,
"kmQc": 508
},
{
"code": "B031",
"alt": "",
"region": "Montréal",
"bureau": "Coaticook",
"adresse": "PDF Coaticook 65 Main St E, Coaticook J1A2S2",
"kmMtl": 174,
"kmQc": 273
},
{
"code": "B034",
"alt": "",
"region": "Montréal",
"bureau": "Côte St-Luc",
"adresse": "PDF Côte St-Luc 6897 ch de la Côte-Saint-Luc, Mtl H4V1J2",
"kmMtl": 11,
"kmQc": 269
},
{
"code": "B035",
"alt": "",
"region": "Montréal",
"bureau": "Cowansville",
"adresse": "PDF Cowansville 224 rue du Sud, Cowansville J2K2X4",
"kmMtl": 100,
"kmQc": 251
},
{
"code": "B145",
"alt": "B068",
"region": "Montréal",
"bureau": "de l'Aéroport",
"adresse": "PDF Aéroport 6155 Route de l'Aéroport, St-Hubert J3Y8Y9",
"kmMtl": 37,
"kmQc": 242
},
{
"code": "B117",
"alt": "",
"region": "Québec",
"bureau": "de l'Auvergne",
"adresse": "PDF Auvergne 4365 blvd de l'Auvergne, Québec G2C1X5",
"kmMtl": 263,
"kmQc": 7
},
{
"code": "B013",
"alt": "B024",
"region": "Montréal",
"bureau": "Dépôt-Ouest",
"adresse": "PDF Dépôt-Ouest 3625 rue Griffith, St-Laurent H4T2C5",
"kmMtl": 0,
"kmQc": 267
},
{
"code": "B037",
"alt": "",
"region": "Québec",
"bureau": "Dolbeau-Mistassini",
"adresse": "PDF Dolbeau-Mistassini 26 rue Savard, Dolbeau-Mist G8L4W4",
"kmMtl": 506,
"kmQc": 303
},
{
"code": "B039",
"alt": "",
"region": "Montréal",
"bureau": "Drummondville",
"adresse": "PDF Drummondville 507 rue Lindsay, Drummondville J2B1H2",
"kmMtl": 118,
"kmQc": 154
},
{
"code": "B041",
"alt": "",
"region": "Montréal",
"bureau": "Farnham",
"adresse": "PDF Farnham 100 rue Principale E, Farnham J2N3A5",
"kmMtl": 75,
"kmQc": 241
},
{
"code": "B043",
"alt": "",
"region": "Montréal",
"bureau": "Gatineau",
"adresse": "PDF Gatineau 139 rue Racine, Gatineau J8P5J9",
"kmMtl": 186,
"kmQc": 430
},
{
"code": "B116",
"alt": "",
"region": "Québec",
"bureau": "Graham-Bell",
"adresse": "PDF Graham-Bell 660 rue Graham-Bell, Québec G1N0B2",
"kmMtl": 260,
"kmQc": 10
},
{
"code": "B044",
"alt": "",
"region": "Montréal",
"bureau": "Granby",
"adresse": "PDF Granby 297 rue Principale, Granby J2G2W1",
"kmMtl": 91,
"kmQc": 221
},
{
"code": "B045",
"alt": "",
"region": "Québec",
"bureau": "Grand-Mère",
"adresse": "PDF Grand-Mère 696 5ième av, Grand-Mère G9T4N2",
"kmMtl": 175,
"kmQc": 137
},
{
"code": "B047",
"alt": "",
"region": "Montréal",
"bureau": "Hull",
"adresse": "PDF Hull 120 rue d'Edmonton, Gatineau J8Z2M2",
"kmMtl": 190,
"kmQc": 442
},
{
"code": "B112",
"alt": "B155",
"region": "Montréal",
"bureau": "Hymus",
"adresse": "PDF Hymus 86 blvd. Hymus, Pointe-Claire H9R 1E4",
"kmMtl": 11,
"kmQc": 279
},
{
"code": "B202",
"alt": "",
"region": "Québec",
"bureau": "Jean-Pérrin",
"adresse": "PDF Jean-Perrin, 2700 rue Jean-Pérrin, Québec G2C1S9",
"kmMtl": 264,
"kmQc": 5
},
{
"code": "B049",
"alt": "",
"region": "Montréal",
"bureau": "Joliette",
"adresse": "PDF Joliette 877 rue Papineau, Joliette J6E2L7",
"kmMtl": 79,
"kmQc": 217
},
{
"code": "B119",
"alt": "",
"region": "Québec",
"bureau": "Joly",
"adresse": "PDF Joly 355 rue Joly, Québec G1L 0A8",
"kmMtl": 273,
"kmQc": 7
},
{
"code": "B056",
"alt": "",
"region": "Montréal",
"bureau": "La Sarre",
"adresse": "PDF La Sarre 221 rue Principale, La Sarre J9Z1Y5",
"kmMtl": 680,
"kmQc": 925
},
{
"code": "B057",
"alt": "",
"region": "Québec",
"bureau": "La Tuque",
"adresse": "PDF La Tuque 997 blvd Ducharme, La Tuque G9X3N9",
"kmMtl": 292,
"kmQc": 238
},
{
"code": "B060",
"alt": "",
"region": "Montréal",
"bureau": "Lachute",
"adresse": "PDF Lachute 576 rue Principale, Lachute J8H1Y7",
"kmMtl": 74,
"kmQc": 315
},
{
"code": "B058",
"alt": "",
"region": "Québec",
"bureau": "Lac-Mégantic",
"adresse": "PDF Lac-Mégantic 3954 rue Laval, Lac-Mégantic G6B1M4",
"kmMtl": 255,
"kmQc": 182
},
{
"code": "B062",
"alt": "",
"region": "Montréal",
"bureau": "La Prairie",
"adresse": "PDF La Prairie 800 blvd des Prés-Verts, La Prairie J5R0R3",
"kmMtl": 32,
"kmQc": 255
},
{
"code": "B063",
"alt": "",
"region": "Montréal",
"bureau": "LaSalle",
"adresse": "PDF Lasalle 9566 rue Jean-Milot, LaSalle H8R1X7",
"kmMtl": 12,
"kmQc": 270
},
{
"code": "B064",
"alt": "",
"region": "Montréal",
"bureau": "Laval-des-Rapides",
"adresse": "PDF Laval-des-Rapides 157 blvd Des Prairies, Laval H7N2T8",
"kmMtl": 17,
"kmQc": 262
},
{
"code": "B154",
"alt": "",
"region": "Montréal",
"bureau": "Laval-Ouest",
"adresse": "PDF Laval-Ouest 4800 rue Louis B Mayer, Laval H7P0G1",
"kmMtl": 18,
"kmQc": 273
},
{
"code": "B142",
"alt": "B180",
"region": "Québec",
"bureau": "Léon-Harmel",
"adresse": "PDF Léon-Harmel 1940 rue Léon-Harml, Québec G1N 4K3",
"kmMtl": 265,
"kmQc": 8
},
{
"code": "B066",
"alt": "",
"region": "Québec",
"bureau": "Lévis",
"adresse": "PDF Lévis 4870 blvd. de la Rive-Sud, Lévis G6V9W7",
"kmMtl": 262,
"kmQc": 31
},
{
"code": "B070",
"alt": "",
"region": "Montréal",
"bureau": "Louiseville",
"adresse": "PDF Louiseville 48 rue Saint Aimé, Louiseville J5V 2L6",
"kmMtl": 112,
"kmQc": 163
},
{
"code": "B071",
"alt": "",
"region": "Montréal",
"bureau": "Magog",
"adresse": "PDF Magog 65 rue Principale E, Magog J1X1Y5",
"kmMtl": 137,
"kmQc": 252
},
{
"code": "B072",
"alt": "",
"region": "Montréal",
"bureau": "Maniwaki",
"adresse": "PDF Maniwaki 267 rue Notre-Dame, Maniwaki J9E3C9",
"kmMtl": 282,
"kmQc": 528
},
{
"code": "B087",
"alt": "B129",
"region": "Montréal",
"bureau": "Marseille",
"adresse": "PDF Marseille 5555 rue de Marseille, Montréal H1N1J5",
"kmMtl": 20,
"kmQc": 248
},
{
"code": "B074",
"alt": "",
"region": "Québec",
"bureau": "Matane",
"adresse": "PDF Matane 200 av Saint-Jérôme, Matane G4W3A2",
"kmMtl": 640,
"kmQc": 406
},
{
"code": "B079",
"alt": "B081",
"region": "Montréal",
"bureau": "Monterey",
"adresse": "PDF Monterey 2090 Monterey, Laval H7L3H7",
"kmMtl": 19,
"kmQc": 270
},
{
"code": "B075",
"alt": "",
"region": "Québec",
"bureau": "Mont-Joli",
"adresse": "PDF Mont-Joli 1496 blvd Jacques-Cartier, Mont-Joli G5H2V4",
"kmMtl": 580,
"kmQc": 349
},
{
"code": "B077",
"alt": "",
"region": "Montréal",
"bureau": "Mont-Laurier",
"adresse": "PDF Mt-Laurier 530 blvd Albiny-Paquette, M.Laurier J9L3W8",
"kmMtl": 225,
"kmQc": 470
},
{
"code": "B080",
"alt": "",
"region": "Québec",
"bureau": "Montmagny",
"adresse": "PDF Montmagny 115 av de la Gare,Montmagny G5V2T3",
"kmMtl": 317,
"kmQc": 84
},
{
"code": "B083",
"alt": "",
"region": "Montréal",
"bureau": "Montréal-Nord",
"adresse": "PDF Montréal-Nord 11200 blvd Pie-IX, Montréal-Nord H1H4B6",
"kmMtl": 19,
"kmQc": 265
},
{
"code": "B110",
"alt": "",
"region": "Montréal",
"bureau": "Pierrefonds",
"adresse": "PDF Pierrefonds 14975 blvd de Pierrefonds, Mtl H9H0B4",
"kmMtl": 17,
"kmQc": 281
},
{
"code": "B111",
"alt": "",
"region": "Québec",
"bureau": "Plessisville",
"adresse": "PDF Plessisville 1485 av Saint-Louis, Plessisville G6L2M7",
"kmMtl": 191,
"kmQc": 100
},
{
"code": "B106",
"alt": "B151, B181",
"region": "Montréal",
"bureau": "Pointe-aux-Trembles",
"adresse": "PDF Pte-aux-Trembles 5111 Francois-Bricault, Mtl H1B 5X3",
"kmMtl": 27,
"kmQc": 249
},
{
"code": "B113",
"alt": "",
"region": "Québec",
"bureau": "Port-Cartier",
"adresse": "PDF Port-Cartier 24 blvd des Îles, Port-Cartier G5B2N4",
"kmMtl": 846,
"kmQc": 583
},
{
"code": "B124",
"alt": "",
"region": "Montréal",
"bureau": "Repentigny",
"adresse": "PDF Repentigny 428 rue Bourque, Repentigny J5Z5A2",
"kmMtl": 39,
"kmQc": 237
},
{
"code": "B125",
"alt": "",
"region": "Québec",
"bureau": "Rimouski",
"adresse": "PDF Rimouski 411 av Sirois, Rimouski G5L5C6",
"kmMtl": 550,
"kmQc": 318
},
{
"code": "B128",
"alt": "B179",
"region": "Montréal",
"bureau": "Rive-Nord",
"adresse": "PDF Rive-Nord 4570 rue Ambr.-Lafortune, Boisbriand J7E0E1",
"kmMtl": 29,
"kmQc": 274
},
{
"code": "B126",
"alt": "",
"region": "Québec",
"bureau": "Rivière-du-Loup",
"adresse": "PDF Riv-du-Loup 200 rue Lafontaine, Riv-du-Loup G5R3Y7",
"kmMtl": 441,
"kmQc": 210
},
{
"code": "B127",
"alt": "",
"region": "Québec",
"bureau": "Roberval",
"adresse": "PDF Roberval 723 blvd. Saint-Joseph, Roberval G8H2L2",
"kmMtl": 443,
"kmQc": 253
},
{
"code": "B130",
"alt": "",
"region": "Montréal",
"bureau": "Rouyn-Noranda",
"adresse": "PDF Rouyn-Noranda 151 av du Lac, Rouyn-Noranda J9X6C3",
"kmMtl": 622,
"kmQc": 867
},
{
"code": "B029",
"alt": "",
"region": "Québec",
"bureau": "Saguenay",
"adresse": "PDF Saguenay 1939 rue des Sapins, Chicoutimi G7B7Z2",
"kmMtl": 465,
"kmQc": 200
},
{
"code": "B134",
"alt": "",
"region": "Québec",
"bureau": "Sept-Îles",
"adresse": "PDF Sept-Îles 701 blvd. Laure, Sept-Îles G4R1X8",
"kmMtl": 906,
"kmQc": 643
},
{
"code": "B135",
"alt": "",
"region": "Québec",
"bureau": "Shawinigan",
"adresse": "PDF Shawinigan 395 av. de la Station, Shawinigan G9N1V7",
"kmMtl": 167,
"kmQc": 146
},
{
"code": "B136",
"alt": "",
"region": "Montréal",
"bureau": "Sherbrooke",
"adresse": "PDF Sherbrooke 1605 blvd QueenVictoria, Sherbrooke J1J4N7",
"kmMtl": 171,
"kmQc": 213
},
{
"code": "B138",
"alt": "",
"region": "Montréal",
"bureau": "Snowdon",
"adresse": "PDF Snowdon 4944 blvd. Décarie, Montréal H3X2H7",
"kmMtl": 9,
"kmQc": 267
},
{
"code": "B139",
"alt": "",
"region": "Montréal",
"bureau": "Sorel",
"adresse": "PDF Sorel 80 rue Georges, Sorel-Tracy J3P1E2",
"kmMtl": 96,
"kmQc": 197
},
{
"code": "B153",
"alt": "",
"region": "Montréal",
"bureau": "Ste-Agathe-des-Monts",
"adresse": "PDF Ste-Ag-d-Mts 36 rue Principale E, Ste-Ag-d-Mts J8C2C2",
"kmMtl": 92,
"kmQc": 322
},
{
"code": "B143",
"alt": "",
"region": "Montréal",
"bureau": "St-Eustache",
"adresse": "PDF St-Eustache 405 blvd Arthur-Sauvé, St-Eustache J7R5W3",
"kmMtl": 27,
"kmQc": 279
},
{
"code": "B140",
"alt": "",
"region": "Québec",
"bureau": "St-Georges",
"adresse": "PDF St-Georges 14200 blvd. Lacroix, Saint-Georges G5Y1R1",
"kmMtl": 340,
"kmQc": 107
},
{
"code": "B146",
"alt": "",
"region": "Montréal",
"bureau": "St-Hyacinthe",
"adresse": "PDF St-Hyacinthe 2020 rue Girouard O, St-Hyacinthe J2S3A6",
"kmMtl": 70,
"kmQc": 199
},
{
"code": "B141",
"alt": "",
"region": "Montréal",
"bureau": "St-Jean-sur-Richelieu",
"adresse": "PDF St-Jean-s-Ric 246 rue Champlain, St-Jean-s-Ric J3B7B1",
"kmMtl": 51,
"kmQc": 254
},
{
"code": "B147",
"alt": "",
"region": "Montréal",
"bureau": "St-Jérôme",
"adresse": "PDF St-Jérôme 380 rue Labelle, Saint-Jérôme J7L5L3",
"kmMtl": 49,
"kmQc": 272
},
{
"code": "B149",
"alt": "",
"region": "Montréal",
"bureau": "St-Léonard",
"adresse": "PDF St-Léonard 6105 blvd Métropolit. E, St-Léonard H1P2J8",
"kmMtl": 18,
"kmQc": 250
},
{
"code": "B150",
"alt": "",
"region": "Montréal",
"bureau": "St-Michel",
"adresse": "PDF St-Michel 8530 8e av, St-Michel H1Z 2W4",
"kmMtl": 14,
"kmQc": 254
},
{
"code": "B159",
"alt": "B073",
"region": "Montréal",
"bureau": "Terrebonne",
"adresse": "PDF Terrebonne 2800 blvd des Entrepr., Terrebonne J6X4J9",
"kmMtl": 41,
"kmQc": 254
},
{
"code": "B160",
"alt": "",
"region": "Québec",
"bureau": "Thetford-Mines",
"adresse": "PDF Thetford-Min 8A rue Notre-Dame E, Thetford-Min G6G2J7",
"kmMtl": 240,
"kmQc": 117
},
{
"code": "B162",
"alt": "B175",
"region": "Montréal",
"bureau": "Trois-Rivières",
"adresse": "PDF Trois-Rivier. 285 rue St-Laurent, Trois-Rivier.G8T6G8",
"kmMtl": 150,
"kmQc": 127
},
{
"code": "B164",
"alt": "",
"region": "Montréal",
"bureau": "Val d'Or",
"adresse": "PDF Val d'Or 905 2ième avnue, Val-D'Or J9P1W8",
"kmMtl": 515,
"kmQc": 760
},
{
"code": "B006",
"alt": "",
"region": "Montréal",
"bureau": "Val-des-Sources",
"adresse": "PDF Val-d-Sources 285 blvd. Olivier, Val-d-Sources J1T3A5",
"kmMtl": 177,
"kmQc": 164
},
{
"code": "B165",
"alt": "",
"region": "Montréal",
"bureau": "Valleyfield",
"adresse": "PDF Valleyfield 180 rue Victoria, Valleyfield J6T0B6",
"kmMtl": 56,
"kmQc": 315
},
{
"code": "B038",
"alt": "",
"region": "Montréal",
"bureau": "Vaudreuil-Dorion",
"adresse": "PDF Vaudreuil-Dorion 100 ch Lotbinière, Vaudr-Dor J7V2T7",
"kmMtl": 31,
"kmQc": 300
},
{
"code": "B166",
"alt": "",
"region": "Montréal",
"bureau": "Verdun",
"adresse": "PDF Verdun 530 rue de l'Église, Verdun H4G2M4",
"kmMtl": 15,
"kmQc": 261
},
{
"code": "B167",
"alt": "",
"region": "Québec",
"bureau": "Victoriaville",
"adresse": "PDF Victoriaville133 rue St-J-Baptiste, Victoriav. G6P6S8",
"kmMtl": 172,
"kmQc": 123
},
{
"code": "B168",
"alt": "",
"region": "Montréal",
"bureau": "Windsor",
"adresse": "PDF Windsor 61 rue Saint-Georges, Windsor J1S1J2",
"kmMtl": 173,
"kmQc": 189
},
{
"code": "QCADM",
"alt": "",
"region": "Québec",
"bureau": "Pierre-Bertrand",
"adresse": "Bureau ADM, 6700 Boul Pierre-Bertrand, Qué. Qc, G2J 0B4",
"kmMtl": 271,
"kmQc": 0
},
{
"code": "MTADM",
"alt": "",
"region": "Montréal",
"bureau": "ETC Léo-Blanchette",
"adresse": "ETC Léo-Blanchette, 555 McArthur, St-Laurent, Qc, H4T 1T4",
"kmMtl": 0,
"kmQc": 272
},
{
"code": "C115",
"alt": "",
"region": "Toronto",
"bureau": "Test",
"adresse": "PDF Mississauga",
"kmMtl": 333,
"kmQc": 333
},
{
"code": "C116",
"alt": "",
"region": "Toronto",
"bureau": "Test2",
"adresse": "PDF Mississauga 2",
"kmMtl": 999,
"kmQc": 999
}
];
/** Jours fériés calculés pour n'importe quelle année (mêmes congés que l'onglet « Tables » de 2027).
 *  Un congé qui tombe un samedi ou un dimanche est reporté au prochain jour ouvrable libre
 *  (ex. 25 et 26 déc. un sam./dim. → lundi 27 et mardi 28). */
function paques(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31), jour = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mois - 1, jour);
}
const isoD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function nieme(y: number, m: number, wd: number, n: number) { const d = new Date(y, m, 1); d.setDate(1 + ((wd - d.getDay() + 7) % 7) + 7 * (n - 1)); return d }
function lundiAvant25Mai(y: number) { const d = new Date(y, 4, 24); while (d.getDay() !== 1) d.setDate(d.getDate() - 1); return d }
function plus(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x }
export interface Ferie { nom: string; reporte: boolean; dateOrigine: string }
const cache = new Map<number, Record<string, Ferie>>();
export function feriesPour(y: number): Record<string, Ferie> {
  const hit = cache.get(y); if (hit) return hit;
  const p = paques(y);
  const liste: [Date, string][] = [
    [new Date(y, 0, 1), "Jour de l'An"], [plus(p, -2), "Vendredi Saint"], [plus(p, 1), "Lundi de Pâques"],
    [lundiAvant25Mai(y), "Fête de la Reine"], [new Date(y, 5, 24), "St-Jean-Baptiste"], [new Date(y, 6, 1), "Confédération"],
    [nieme(y, 8, 1, 1), "Fête du travail"], [new Date(y, 8, 30), "Réconciliation"], [nieme(y, 9, 1, 2), "Action de Grâce"],
    [new Date(y, 10, 11), "Jour du Souvenir"], [new Date(y, 11, 25), "Noël"], [new Date(y, 11, 26), "Lendemain de Noël"],
  ];
  const out: Record<string, Ferie> = {};
  for (const [d0, nom] of liste.sort((a, b) => a[0].getTime() - b[0].getTime())) {
    const d = new Date(d0);
    while (d.getDay() === 0 || d.getDay() === 6 || out[isoD(d)]) d.setDate(d.getDate() + 1);
    out[isoD(d)] = { nom, reporte: isoD(d) !== isoD(d0), dateOrigine: isoD(d0) };
  }
  cache.set(y, out); return out;
}
export function ferie(date: string): Ferie | undefined { return feriesPour(Number(date.slice(0, 4)))[date] }
export const STATUTS = [
  { code: "25", label: "25 Port d'attache" },
  { code: "40", label: "40 Déplacement" },
  { code: "35", label: "35 Travail domicile" },
  { code: "30", label: "30 Projet spécial" },
  { code: "01", label: "01 Congé personnel" },
  { code: "05", label: "05 Vacances" },
] as const;
export interface Taux { km: number; dejeuner: number; diner: number; souper: number; fauxFrais: number; fauxFraisParente: number; hebergementParente: number }
export const TAUX_DEFAUT: Taux = { km: 0.58, dejeuner: 29.95, diner: 30.55, souper: 62.7, fauxFrais: 25, fauxFraisParente: 25, hebergementParente: 50 };
/** Montants en vigueur en 2026 et avant */
export const TAUX_2026: Taux = { km: 0.55, dejeuner: 23.6, diner: 23.9, souper: 58.6, fauxFrais: 17.3, fauxFraisParente: 17.3, hebergementParente: 50 };
/** Km du domicile vers le dépôt (onglet « Charte agent ») */
export const CHARTE_AGENT_DEFAUT: Record<string, number> = { B035: 46, B090: 44, B145: 31 };
export const SEUIL_KM_ANNUEL = 12000;
