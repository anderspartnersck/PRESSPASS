// PRESS PASS — THE ENGINE (pure state/step module). Seeded, deterministic, no DOM, no timers, no I/O.
//   The ASCII bench (../ascii/index.html), the headless gates (../ascii/tools/*) and the 3D build
//   (3D PIPELINE/games/press-pass) all drive THIS file. Nobody forks it. The seam: ../docs/ENGINE-SEAM.md.
//
//     import { createGame } from "../engine/presspass.mjs";
//     const g = createGame({ seed: 7, players: 1, chars: ["BREEZE", "VERA"] });
//     while (g.pending) g.step(g.pending.options[0].id);   // every decision is a menu of option ids
//     g.result();
//
// PASS 6 (2026-11-12) — JOE'S RULES, the new core [J], verbatim:
//   "you can choose either character as a one player game the other is npc but rides with you all the same. however
//    they will drink, partake and gamble only, draining your stash. in 2 player games you gain abilities, but you always
//    have the rule between you separate beds. make her character a reporter as well. have separate rules for
//    assignments. make an expansion that only adds cards and also more road hazzards cops and a third character. you
//    will roll points to make your story readable, unique and either on time, a week late, the event roll where it
//    makes the backpages on a chance roll. you play against your driving mate, you must out do them via experiences and
//    getting your job done while avoiding getting stuck and running out of money for the long haul through the north
//    route through san fran, colorado, iowa, chicagoo and cleveland or BLACKOUT, the souther usa through LA texas
//    phoenix, st louis, florida atlanta DC. NYC can be detoured to new england and you might have to go there and get
//    stuck in connecticuit traffic. connecting cities to either route across country are at DC and New York, for south
//    and north, and LA and SEattle as the north one"
// It supersedes pass 1–5 placeholders that conflict: the DC↔Vegas highway (Vegas is out of the core, Q-N7), the
// "Legal Wrecking Ball" companion (she is a rival REPORTER now), Juice (the long haul runs on CASH, Q-R17), Trace +
// containment (a failed stop now gets you STUCK and fined), the Optics Artifacts / Scandal Cascade / Flood the Zone
// flags (retired from the bench; Joe's expansion is "only cards + road hazards + cops + a third character", Q-X4).
// Kept from pass 5: the generator seam, legibility (every option says what it does), witness → piece bands (altered +
// Perception), the people ledger (lies follow you), THE WIRE, the Press Pass, the one clock (the Collapse Spiral +
// deadline clock), the L4 caps, NO TYPING.
//
// Tags: [C] canon (../materials.py; the selftest checks every CANON string) · [J] Joe's direction · [P] PLACEHOLDER
// ("[P Q-xx]" = a default taken on an open question; Joe answers in QUESTIONS-MASTER). The lead is BREEZE GANZ (Joe
// 1026; never the source docs' placeholder name). 1119 (Joe): no old-title wording anywhere: the edition and
// the top Spiral state are BLACKOUT, the companion role THE WRECKING BALL, the sweet-spot band GOLDEN [P]. The cast must look ORIGINAL (Joe 11/12): see LOOKS.

// ---- dice (seeded; mulberry32) ----
export class Dice {
  constructor(seed) { this.s = seed >>> 0 || 1; }
  random() { let t = (this.s = (this.s + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  int(n) { return Math.floor(this.random() * n); }
  d6() { return 1 + this.int(6); }
  choice(a) { return a[this.int(a.length)]; }
}

// ---- KNOBS — all [P] unless marked ----
export const P = {
  pace: { easy: 2, fast: 3 },                  // spaces per leg. FAST = speeding ([C] Moss: "Three consecutive movements")
  gas: { easy: 1, fast: 2 },                   // [P Q-R17] $ a leg (a tank), paid by the driver: easy $1, fast $2
  collect: { cash: 5, rep: 3 },                // [P Q-R18] CALL THE DESK COLLECT: once per game, when broke at night: +$5, −3 REP (the one rescue; no doom loop)
  bed: 1,                                      // [J "separate beds"] $ per reporter per night: two beds, always
  throughLineBy: 8,                            // [C] "It must be filed before Collapse Spiral reaches 8."
  collapseMax: 10, pressureOn: 6,              // Collapse Pressure: d6 + mods ≥ 6 → Spiral +1 ([C] 1d6 per turn; faces MISSING, Q-R4)
  clockEvery: 3,                               // [P Q-R4/Q-S1] the deadline clock: no turn for 3 rounds → it turns (L2/E3)
  spiralPerRound: 1, buzzPerRound: 3,          // [P L4] no compounding
  buzzMax: 8, perceptionMax: 6, lowPerception: 2, trustCheckOn: 6,
  lieOn: 4, editorEvery: 3,                    // [C] the Editor "Appears every 3 turns or whenever a player fails a deadline"
  grace: 2,                                    // [J "a week late"] rounds after the due round that still count, as A WEEK LATE [P]
  backPageOn: 6,                               // [J "the event roll where it makes the backpages on a chance roll"] d6 = 6 [P]
  advance2: 8,                                 // [P Q-R17] 2P: each reporter starts $8 lighter (the paper split one advance two ways)
  perDiem2: 1,                                 // [P Q-R17] …$1 each in 2P (two reporters on one expense account)
  perDiem: 2,                                  // [P Q-R17] the paper wires $2 to the Western Union in every NEW city you reach (money follows progress)
  throughBonus: 6,                             // REP for filing your Through-Line [P]
  brokeNights: 2,                              // [J "running out of money"] two nights in a row at $0 = STRANDED [P]
  stuckOut: 4,                                 // [J "avoiding getting stuck"] four rounds STUCK in a row = the STUCK ending (pass 7) [P Q1400]
  tow: 3,                                      // [P Q1400] STUCK on a hazard: pay $3 (a tow, chains, the back roads) and drive on this round, or wait and roll
  riderExp: { drink: 1, partake: 2, gamble: 1, win: 2 },   // [J "out do them via experiences"] 1P (pass 7): the rider keeps a tab of EXPERIENCES too [P Q1401]
  police: { unitsBase: 1, perBuzz: 3, max: 3, huntStep: 2, fine: 2 },
  grades: { front: 100, filed: 60 },           // 1P verdict: REP ≥ 100 THE FRONT PAGE, ≥ 60 FILED, else BURIED [P] (charter G9)
};

// ---- THE CAST [J 1112 + pass 6] ----
// BREEZE GANZ [C name, Joe 1026] — canon "The Spiral Witness". The SECOND REPORTER [J pass 6 "make her character a
// reporter as well"]: a woman, rumpled and sloppy (the style of canon's lawyer character), name PLACEHOLDER [P Q-C5];
// the engine id is VERA and stays VERA whatever Joe names her. MARLA [C name/title] is the expansion's THIRD CHARACTER [J].
// Abilities are 2P ONLY [J "in 2 player games you gain abilities"]. Each reporter has her/his own DESK — separate
// assignment rules [J "have separate rules for assignments"]:
//   FEATURES (Breeze): the [V] half-deck ("Hallucinatory press" [C ROUTE]); score READABLE + 2×UNIQUE; deadlines loose;
//                      A WEEK LATE costs nothing extra; assignments only from cities ON THE WAY; ON TIME +4 (pass 7).                                                        [P Q-A1]
//   NEWS (her):        the [D] half-deck ("Policy leaks, hearings, institutional rot" [C ROUTE]); score 2×READABLE +
//                      UNIQUE; deadlines tight; A WEEK LATE pays half (news goes stale).                           [P Q-A1]
//   FACT CHECK (Marla, expansion): both halves; score READABLE + UNIQUE, +3 if the piece is TRUE.                  [P Q-A1]
export const CHARS = {
  BREEZE: { name: "Breeze Ganz", title: "The Spiral Witness", desk: "FEATURES", pronoun: "he",
            start: { cash: 18, stash: 4, trust: 4, buzz: 0, perception: 5 },   // [P Q-C1] ("High Perception" [C])
            abilities: [   // 2P only
              { id: "refile", name: "THE SPIRAL WITNESS", text: "Can refile any failed Assignment once per game" },   // [C] CHAR1 core
              { id: "eye", name: "KEEN EYE", text: "When you file a GOLDEN piece, reroll your lower story die once a round" } ] },   // [P]
  VERA:   { name: "Vera Locke", title: "The Rival Reporter", desk: "NEWS", pronoun: "she", placeholder: true,   // name + title [P Q-C5]
            start: { cash: 18, stash: 3, trust: 4, buzz: 0, perception: 6 },
            abilities: [
              { id: "deadline", name: "DEADLINE DEMON", text: "Once per game, file one Assignment from anywhere, ON TIME" },   // [P]
              { id: "sober", name: "STONE-COLD SOURCE", text: "+1 READABLE on every piece you file Sober" } ] },   // [P]
  MARLA:  { name: "MARLA", title: "“THE FAILED FACT CHECKER”", desk: "FACT CHECK", pronoun: "she", expansion: true,   // [C] name/title
            start: { cash: 14, stash: 2, trust: 5, buzz: 0, perception: 6 },
            abilities: [
              { id: "check", name: "THE FACT CHECK", text: "When the Editor refutes your rival's piece, you gain +2 REP" },   // [P]
              { id: "truth", name: "TRUTH CAN'T BE PROVEN", text: "Once per game, a refuted piece of yours stands" } ] },   // [P] (aura [C] "Truth Can’t Be Proven Under Pressure")
};
export const LOOKS = {   // [J 1112] art direction for any front-end (the 3D build reads this). ORIGINAL looks; never a real person or a film likeness
  BREEZE: "1960s. Hair, a green banker's visor, big sunglasses.",
  VERA: "1960s. A woman reporter, rumpled and sloppy (the style of the old lawyer character).",
  MARLA: "1960s. A fact checker. (Look not given yet — Q-C6.)",
};
export const COMPANION = { name: CHARS.VERA.name, id: "VERA" };   // back-compat for pass-5 front-ends
const PRON = { he: { he: "he", him: "him", his: "his", He: "He", His: "His" }, she: { he: "she", him: "her", his: "her", He: "She", His: "Her" } };
export const charName = id => CHARS[id].name;
export const pronounOf = id => PRON[CHARS[id].pronoun];
export const SEPARATE_BEDS = [   // [J] the standing rule, every night. Flavour only, never romance [P lines]
  "SEPARATE BEDS. The rule between you. The motel has two; the clerk stops asking.",
  "SEPARATE BEDS. One by the door, one by the ice machine. The notebooks sleep on the table between.",
  "SEPARATE BEDS. You flip for the one that doesn't sag. You lose.",
  "SEPARATE BEDS. A wall of luggage down the middle, by tradition.",
  "SEPARATE BEDS. Two beds, two alarms, two deadlines, one bathroom.",
];

// ---- THE MAP [J pass 6]: cross-country, two routes, joined at both coasts ----
//   BLACKOUT, THE NORTH ROUTE [J]: Seattle — San Francisco — Colorado — Iowa — Chicago — Cleveland — New York
//     (QUESTIONS-MASTER Q711 default, coordinator 2026-11-12: the NORTH route is nicknamed BLACKOUT — Joe: "the north route
//      through san fran, colorado, iowa, chicagoo and cleveland or BLACKOUT". Blackout is also still the Spiral's 7+
//      state [C]; both stay.) [P Q-N6 / Q711]
//   THE SOUTH ROUTE [J]: Los Angeles — Phoenix — Texas — St. Louis — Florida — Atlanta — Washington DC
//   CONNECTORS [J]: New York ↔ DC (east), Seattle ↔ Los Angeles (west). The map is one loop.
//   NEW ENGLAND DETOUR [J]: New York ↔ New England, through CONNECTICUT TRAFFIC (you might get STUCK).
// Road spaces between cities cycle the five canon highway zones [C]; a few are special hazards [J/P]. Lengths [P Q-N4].
export const ZONES = {   // [C] the canon zones (pass 1–5's DC + Vegas zones survive as canon text; the highway five are on every road)
  "National Mall": "Symbolic Optics", "K Street": "Swamp Pressure", "Press Box": "Narrative Warfare", "Federal Loop": "Institutional Collapse",
  "Rest Stop 66": "Optics Exchange", "The Long Straight": "Speed Spiral", "Ghost Diner": "Buzz Bleed", "Truck Graveyard": "Collapse Hazards", "Bridge to Nowhere": "Filing Under Fire",
  "Fremont Edge": "Fractured Start", "Neon Spill": "Chaos Pressure", "Casino Vault": "Optics Gamble", "KENO Bar": "Legacy Mirage",
};
const HWY = ["The Long Straight", "Rest Stop 66", "Ghost Diner", "Truck Graveyard", "Bridge to Nowhere"];
const HWY_GLYPH = { "The Long Straight": "=", "Rest Stop 66": "R", "Ghost Diner": "D", "Truck Graveyard": "G", "Bridge to Nowhere": "B", "Connecticut Traffic": "#", "Mountain Pass": "^" };
export const HAZARDS = {   // what a road space can do to you as you drive onto it [J "getting stuck" + P odds]
  "Connecticut Traffic": { stuckOn: 4, freeOn: 5, text: "CONNECTICUT TRAFFIC. Nothing moves. Nothing has ever moved." },   // [J] d6 ≤ 4 → STUCK; waiting: d6 ≥ 5 to move (pass 7: Connecticut is THE place you get stuck) [P]
  "Mountain Pass": { stuckOn: 2, freeOn: 3, text: "SNOW ON THE PASS. Chains, a plow, a long night." },                    // [P] north-route weather; waiting: d6 ≥ 3
  "Truck Graveyard": { stuckOn: 1, cost: 2, text: "BREAKDOWN. A tow truck, a mechanic, $2." },                 // [C zone "Collapse Hazards", P odds]
};
function buildMap() {
  const N = {}, E = [];
  const node = (id, o) => (N[id] = { id, adj: [], ...o });
  const city = (id, name, route, x, y) => node(id, { name, region: "CITY", route, x, y, g: "◘", city: true });
  city("NYC", "NEW YORK", "EAST", 77, 6);   city("BOS", "NEW ENGLAND", "NEWENGLAND", 83, 2);
  city("CLE", "CLEVELAND", "NORTH", 64, 6); city("CHI", "CHICAGO", "NORTH", 53, 5); city("IOWA", "IOWA", "NORTH", 42, 6);
  city("DEN", "COLORADO", "NORTH", 27, 8);  city("SF", "SAN FRANCISCO", "NORTH", 3, 10); city("SEA", "SEATTLE", "WEST", 6, 1);
  city("LA", "LOS ANGELES", "WEST", 8, 16); city("PHX", "PHOENIX", "SOUTH", 19, 17); city("TEX", "TEXAS", "SOUTH", 37, 20);
  city("STL", "ST. LOUIS", "SOUTH", 50, 11); city("FLA", "FLORIDA", "SOUTH", 69, 21); city("ATL", "ATLANTA", "SOUTH", 63, 15);
  city("DC", "WASHINGTON, D.C.", "EAST", 74, 10);
  const link = (a, b) => { N[a].adj.push(b); N[b].adj.push(a); E.push([a, b]); };
  let k = 0;
  const road = (a, b, n, name, route, special = {}) => {
    let prev = a;
    for (let i = 1; i <= n; i++) {
      const id = `${name}:${i}`, t = i / (n + 1), zn = special[i] || HWY[(k++) % HWY.length];
      node(id, { name: zn, region: "HIGHWAY", road: name, route, x: Math.round(N[a].x + (N[b].x - N[a].x) * t), y: Math.round(N[a].y + (N[b].y - N[a].y) * t), g: HWY_GLYPH[zn] });
      link(prev, id); prev = id;
    }
    link(prev, b);
  };
  // BLACKOUT (north): NYC→SF = 13 moves, snow on the passes; the south: NYC→DC→LA = 17 moves (longer, hotter, more police) [P Q-N4]
  road("NYC", "CLE", 2, "I-80E", "NORTH"); road("CLE", "CHI", 1, "I-90", "NORTH"); road("CHI", "IOWA", 1, "I-80", "NORTH");
  road("IOWA", "DEN", 2, "I-76", "NORTH", { 1: "Mountain Pass" }); road("DEN", "SF", 2, "I-80W", "NORTH", { 2: "Mountain Pass" }); road("SF", "SEA", 1, "I-5N", "NORTH");
  road("DC", "ATL", 1, "I-85", "SOUTH"); road("ATL", "FLA", 1, "I-75", "SOUTH"); road("FLA", "STL", 2, "I-24", "SOUTH");
  road("STL", "TEX", 2, "I-44", "SOUTH"); road("TEX", "PHX", 2, "I-10E", "SOUTH"); road("PHX", "LA", 1, "I-10W", "SOUTH");
  road("NYC", "DC", 1, "I-95", "EAST"); road("SEA", "LA", 2, "PCH", "WEST");
  road("NYC", "BOS", 1, "I-95N", "NEWENGLAND", { 1: "Connecticut Traffic" });
  return { N, E };
}
export const MAP = buildMap();
export const BLACKOUT_ROUTE = "NORTH";   // [P Q-N6 / Q711] the route nicknamed BLACKOUT: front-ends key the Blackout look on this, never on a literal
export const ROUTE_NAMES = { NORTH: "BLACKOUT (the north)", SOUTH: "THE SOUTH ROUTE", EAST: "the east coast", WEST: "the west coast", NEWENGLAND: "the New England detour" };
const DIST = {};   // all-pairs road distance, computed once (the map is small and fixed)
for (const a of Object.keys(MAP.N)) { const d = DIST[a] = { [a]: 0 }, q = [a]; while (q.length) { const c = q.shift(); for (const n of MAP.N[c].adj) if (d[n] == null) { d[n] = d[c] + 1; q.push(n); } } }
export function dist(a, b) { return DIST[a]?.[b] ?? Infinity; }
const STEP = new Map();
export function stepToward(a, b) {
  if (a === b) return a;
  const sk = a + ">" + b; if (STEP.has(sk)) return STEP.get(sk);
  const prev = new Map([[a, null]]), q = [a];
  while (q.length) { const c = q.shift(); if (c === b) break; for (const n of MAP.N[c].adj) if (!prev.has(n)) { prev.set(n, c); q.push(n); } }
  let c = b; while (prev.get(c) !== a) c = prev.get(c);
  STEP.set(sk, c); return c;
}
export function pathTo(a, b) { const out = [a]; let c = a; for (let i = 0; i < 80 && c !== b; i++) { c = stepToward(c, b); out.push(c); } return out; }
export const placeName = id => { const n = MAP.N[id]; return n.city ? n.name : `${n.name} on ${n.road}`; };
export const routeOf = id => MAP.N[id].route;

// ---- WHERE YOU START, WHERE YOU'RE GOING [P Q-N5] ----
export const STARTS = {
  EAST: { name: "NEW YORK → THE WEST COAST", start: "NYC", far: ["LA", "SF", "SEA"], tag: "Go west. BLACKOUT (the north) is shorter, colder, and snows you in; the south is longer, hotter, with more police." },
  WEST: { name: "LOS ANGELES → THE EAST COAST", start: "LA", far: ["NYC", "DC", "BOS"], tag: "Go east. The south first, or up the coast to Seattle and across BLACKOUT." },
};
const ROUTE_FX = {   // [P Q-N6] the two routes feel different
  NORTH: { pressure: 0, copSpawn: 0, text: "BLACKOUT: colder, shorter; snow on the passes can STICK you; Trooper Moss walks it" },
  SOUTH: { pressure: 1, copSpawn: 1, text: "the south: hotter, longer, more police, more card games; the Spiral leans harder" },
};

// ---- THE TO-DO LIST: Assignments [C examples], split by DESK [J separate rules] ----
export const ASSIGNMENTS = [
  ["Write a debate summary without attending", "D"], ["Leak a scandal you invented", "D"], ["Interview a puppet running for mayor", "D"],
  ["Publish a retraction for a story you never wrote", "D"], ["Explain optics fallout from a fictional scandal", "D"], ["File surveillance notes recorded in a dream", "D"],
  ["Review a children’s pageant on mescaline", "V"], ["Broadcast from a casino while being removed", "V"], ["Report on a sports game that doesn’t exist", "V"],
  ["Interview a missing person who denies their own disappearance", "V"], ["Submit a review of a press event that didn’t happen", "V"],
];
export const DESKS = {   // [J separate rules] all numbers [P Q-A1]
  FEATURES: { deck: "V", due: 4, wR: 1, wU: 2, late: "keep", pay: 3, onTime: 4, onTheWay: 0, text: "features: stories on the way (never a detour); loose deadlines; UNIQUE counts double; ON TIME +4; a week late costs nothing extra" },   // pass 7: onTheWay + onTime 4 even the desks [P Q1402]
  NEWS: { deck: "D", due: 2, wR: 2, wU: 1, late: "half", pay: 3, onTime: 3, text: "hard news: tight deadlines; READABLE counts double; ON TIME +3; a week late pays half" },
  "FACT CHECK": { deck: "*", due: 3, wR: 1, wU: 1, late: "keep", pay: 2, trueBonus: 3, text: "fact checks: READABLE + UNIQUE, +3 if the piece is true" },
};
export const THROUGH_LINE = "“The Quote They Never Said”";   // [C]
export const EDITOR_VOICE = "“The story is alive. You are late. File or fall.”";   // [C]

// ---- DEBAUCHERY [J "drink, partake and gamble"]: the stash. Substances are MISSING in canon (Q-R14) → [P] ----
export const SUBSTANCES = {
  drink:   { name: "a drink", fx: "altered +1 · stash −1 (or $1 if the stash is empty)" },
  partake: { name: "partake", fx: "altered +2 · Perception −1 · stash −1 (or $2)" },
};
export const PHASES = ["Resolve travel or assignment deadline.", "Take a Substance (or skip).", "Witness or fabricate an event.", "Manipulate the record.", "Advance Collapse."];   // [C]
export const PHASE_SHORT = ["THE ROAD", "SUBSTANCE", "WITNESS", "THE RECORD", "COLLAPSE + NIGHT"];

// ---- WHAT YOU CAN WITNESS: one scene per stop [P] ----
export const FACTS = {
  "NEW YORK": ["a tabloid printing tomorrow's apology today", "a subway car full of press agents rehearsing the same smile", "a doorman who knows every senator's real name"],
  "NEW ENGLAND": ["a town meeting voting to un-happen a scandal", "a lobster boat named after a recount", "a lighthouse keeper who takes press calls"],
  "CLEVELAND": ["a river that caught fire, giving an interview", "a bowling league that runs the city council", "a billboard apologising to the lake"],
  "CHICAGO": ["a precinct captain counting votes by weight", "two aldermen sharing one alibi", "a bartender who keeps the real minutes"],
  "IOWA": ["a candidate shaking hands with a cornfield", "a straw poll held in an actual barn", "a pollster lost in the corn since the last cycle"],
  "COLORADO": ["a ski lodge full of men in suits not skiing", "a gold rush town selling exit polls", "a mountain named after a man under indictment"],
  "SAN FRANCISCO": ["a press conference held on a cable car", "a commune issuing its own currency", "a fog that won't let the mayor finish"],
  "SEATTLE": ["a coffee shop where every customer is a source", "a ferry captain who has seen the memo", "a rainstorm cancelling a rally indoors"],
  "LOS ANGELES": ["a studio lot filming a crowd that isn't there", "a casting call for a senator", "a premiere for a scandal nobody has seen"],
  "PHOENIX": ["a golf course built on a ballot box", "a sheriff giving a speech to a cactus", "a motel pool full of campaign buttons"],
  "TEXAS": ["an oil man paying for lunch with a subpoena", "a rodeo clown running for the legislature", "a barbecue where every guest is under oath"],
  "ST. LOUIS": ["a riverboat card game with a congressman losing", "an arch that the mayor calls his", "a brewery hosting a hearing"],
  "FLORIDA": ["a high roller betting on a recount", "a retiree selling hurricanes door to door", "a swamp with a lobbying office"],
  "ATLANTA": ["a briefing where every question was pre-approved", "a church supper with a press pool", "a peach stand taking campaign donations"],
  "WASHINGTON, D.C.": ["a lobbyist paying for lunch with a subpoena", "a podium with the seal taped on upside down", "a shredder running at three a.m."],
  "Rest Stop 66": ["a vending machine that only takes press credentials", "a trucker swapping photographs for coffee", "a payphone ringing for somebody named Breeze"],
  "The Long Straight": ["a motorcade doing a hundred with the lights off", "a billboard for a candidate nobody has heard of", "a hitchhiker holding a sign that says SOURCE"],
  "Ghost Diner": ["a waitress who swears the Senator never left", "a booth reserved for a man who died in '71", "a cook frying eggs for a press conference"],
  "Truck Graveyard": ["a trailer full of unmarked ballot boxes", "a rusted press van with your name on the door", "a man burying a fax machine"],
  "Bridge to Nowhere": ["a ribbon-cutting for a bridge that ends in the air", "a reporter filing from the last plank", "a toll booth charging for the view"],
  "Connecticut Traffic": ["a commuter dictating his memoirs to the dashboard", "four lanes of brake lights spelling something", "a state trooper selling coffee between cars"],
  "Mountain Pass": ["a snowplow driver with a campaign flag", "a stranded tour bus of delegates", "a chain-up crew taking bets on the election"],
};
const NPC_SCENE = ["{who} is here, sober, taking notes on you.", "{who} is here, one drink in and talkative.", "{who} is here, loose, telling two versions of everything.", "{who} is here and gone, standing on a table."];

// ---- THE PIECE (bands) [J 1026 + P] — what you write comes from how altered you are when you see it ----
export const BANDS = ["FLAT", "GOLDEN", "GARBLED", "HALLUCINATED", "MADE UP"];
export const BAND_HELP = {
  FLAT: "true and dull: READABLE +1, UNIQUE −3",
  GOLDEN: "the real thing, slightly bent: READABLE +1, UNIQUE +3 (the sweet spot)",
  GARBLED: "true, but nobody can follow it: READABLE −2, UNIQUE +1",
  HALLUCINATED: "you write what wasn't there: READABLE −1, UNIQUE +2; a false piece about a real person",
  "MADE UP": "you never saw it: READABLE +1, UNIQUE −1; a false piece about a real person",
};
export const BAND_MOD = { FLAT: [1, -3], GOLDEN: [1, 3], GARBLED: [-2, 1], HALLUCINATED: [-1, 2], "MADE UP": [1, -1] };   // [P Q-SR1] [READABLE, UNIQUE]
export const PIECE = {
  FLAT: ["{where}: {fact}", "Report from {where}: {fact}"],
  GOLDEN: ["{fact}, and the whole room was sweating", "{fact}. I was there. I am, in some sense, still there", "{fact}; the coffee at {where} tasted like a subpoena"],
  GARBLED: ["{fact}? no. yes. {where}, the tape ran out", "{fact} and then something about a motel", "WHO LET {where} HAPPEN: {fact} (cont'd on napkin)"],
  HALLUCINATED: ["{who} turned into a pelican at {where} and asked for a recount", "the carpet at {where} told me {who} did it", "{who} {doing} at {where}, and then the walls agreed"],
  "MADE UP": ["{who} {doing} at {where}", "SOURCES: {who} {doing} near {where}"],
};
export const PERFECT_G = { minPieces: 3, bonus: 5 };
export const FOLIE = { exp: 2 };   // [C rule "they influence each other's reality", P size] both witness the same scene in the same band (GOLDEN or HALLUCINATED) → +2 EXP each
export const WIRE = {
  papers: { NORTH: "THE PRAIRIE DISPATCH", SOUTH: "THE SUN BELT SENTINEL", EAST: "THE BELTWAY BUGLE", WEST: "THE COAST LEDGER", NEWENGLAND: "THE YANKEE GAZETTE" },   // [P]
  own: "THE RECORD",
  npc: [
    ["{who} holds a press conference at {where}. Nothing is said, at length.", "{who} seen at {where}, sober and furious about it."],
    ["{who} buys a round for the press at {where}. Sources disagree on what it was.", "{who} says 'no comment' four times at {where}, warmly."],
    ["{who} gives two statements at {where}, an hour apart. Each denies the other.", "{who} drives the wrong way round {where}. Calls it a policy."],
    ["{who} at {where}: 'I am the recount.'", "{who} found asleep in a fountain at {where}. Aides call it a listening tour."],
  ],
  cop: ["{who} reported near {where}. Motorists advised to look sober.", "{who} clocks a press car at {where}. Not yours. Yet."],
  denial: ['{who} denies the story ("{claim}"). "I have never been to {where}. I have also never been a pelican."', '{who}, asked about "{claim}": "Which one of me?"'],
  confirm: ['{who} confirms the story ("{claim}") and demands a correction anyway.', '{who} on the piece: "Accurate. Unforgivable, but accurate."'],
  backPage: ["BACK PAGES, between the bowling scores and the horoscopes: {claim}", "Page 47, under a tire ad: {claim}. Somebody cut it out and mailed it to the Editor."],
};
export const LIES = {
  exposeAt: 4, exposeBuzz: 2, otherPaper: "THE OTHER PAPER", maxCalls: 2,
  doing: ["seen buying a recount by the pound", "rehearsing a confession nobody asked for", "running a second, secret Senate",
          "paying a slot machine for a quote", "asleep at the wheel of the republic", "caught with tomorrow's headlines"],
  told: {
    stop: ["Officer, {who} lent me this car. {who} is on the phone right now.", "I'm on assignment for {who}. They're expecting me at {where}.", "I'm not altered, I'm undercover. Ask {who}."],
    public: ["I was with {who} at {where} the whole time.", "{who} wrote that, not me. I just drove.", "I've been sober since {where}. Ask {who}."],
  },
  back: {
    aboutYou: ['{who}: "Round {round}, you wrote \'{claim}\'. My mother called. She believed it."', '{who}: "I read your piece. I\'ve never been to {where}. I went, to see what I did there."',
               '{who}: "\'{claim}.\' I\'m suing, but I\'m also framing it."', '{who}: "You spelled my name right. That\'s the only true thing in it."'],
    toldOn: ['{who}: "A trooper asked me about you. I said I\'d never met you. Now I wish that were true."', '{who}: "You told the police \'{claim}\'? I\'d have charged you rent."'],
    cop: ['{who}: "You\'re the one who wrote \'{claim}\'. License, registration and a correction."', '{who}: "Your story about me is on the station fridge. Under persons of interest."'],
    copAny: ['{who}: "Read your thing about {about}. The department enjoyed it. The department is writing one about you."', '{who}: "\'{claim}.\' Round {round}. The road remembers, and so does the dashcam."'],
    local: ['A regular at {where}: "You wrote that {about} did it here? Forty years on this stool. Great read, though."', 'Someone at {where} has your story taped to the wall with NO written across it.'],
    editor: ['THE EDITOR: "\'{claim}\'. Legal called twice. Circulation called three times. Keep going, and don\'t."', 'THE EDITOR: "{about} has a lawyer now. The lawyer has a lawyer. Nice work."'],
    exposed: ['{who}: "Saw you on the front of {paper}. They got your good side. You don\'t have one."', '{who}: "You\'re the reporter they reported on. Can I get an autograph for my lawyer?"'],
    source: ['{who}: "You got it right. Nobody gets it right. Here\'s what you didn\'t hear from me."', '{who}: "Round {round}. Every word. I read it twice. Buy me one and I\'ll tell you the rest."'],
    copSource: ['{who}: "You wrote it straight about me. I\'ll write this one straight too. Drive safe."'],
  },
};
const fill = (t, o) => t.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m);
export { fill };
export const IM_WORDS = ["Sober.", "Tipsy.", "Loose.", "Gone."];   // [C] the Intoxication Metric words, used for the reporters too [P]
const imWord = n => IM_WORDS[n].replace(".", "");

// ---- Time Pressure States [C JE1A bands] — the one clock ----
export function state(c) { return c <= 1 ? "ALL THE TIME IN THE WORLD" : c <= 3 ? "IT’S COMING" : c <= 6 ? "SCREWED" : "BLACKOUT"; }
export const STATE_HELP = {
  "ALL THE TIME IN THE WORLD": "nothing bites yet",
  "IT’S COMING": "the Editor is watching the clock",
  "SCREWED": "Trust checks auto-fail (traffic stops go badly)",
  "BLACKOUT": "All hallucinations are canon: a HALLUCINATED piece can't be refuted any more",
};

// ---- NPCs: the people you can put in print [C names; placement on the new map P] ----
export const NPCS = [
  { name: "SENATOR BRIGGS", home: ["DC", "ATL", "DC"] }, { name: "AGENT PELHAM", home: ["DC"] }, { name: "THE NETWORK REP", home: ["NYC", "CHI", "LA"] },
  { name: "THE ATTORNEY GENERAL", home: ["DC", "NYC"] }, { name: "THE TRUCKER WITH THE FILE", home: "road" }, { name: "THE LOST BIKER", home: "road" },
  { name: "THE GAS STATION MANAGER", home: "road" }, { name: "PIT BOSS DONNY", home: ["FLA", "STL", "PHX"] }, { name: "SHOWGIRL JORDAN", home: ["LA", "SF"] },
  { name: "THE BURNED-OUT CAMERAMAN", home: ["LA", "DEN", "SEA"] }, { name: "THE BARTENDER", home: ["CHI"] },
];
export const POLICE_LINE = "In Blackout, the road is always watching.";   // [C]
// ---- THE EXPANSION [J "only adds cards and also more road hazzards cops and a third character"] — flag x.expansion ----
export const HAZARD_CARDS = [   // [P] the road-hazard deck: one is drawn on a road space when the d6 shows 6
  { id: "blowout", name: "BLOWOUT", text: "A tire goes. $2 and you're STUCK a round." },
  { id: "trap", name: "SPEED TRAP", text: "A patrol was waiting behind the billboard. One appears on this space." },
  { id: "hitch", name: "HITCHHIKER WITH A STORY", text: "He talks for 200 miles. +2 EXP each; he finishes a bottle (stash −1)." },
  { id: "dust", name: "DUST STORM", text: "Zero visibility. STUCK a round." },
  { id: "line", name: "STATE LINE INSPECTION", text: "Open the trunk. Lose 2 stash, or +1 Buzz if there's nothing to find." },
  { id: "detour", name: "DETOUR SIGN", text: "The wheel takes you somewhere else." },
];
export const COP_CARDS = [   // [P] more cops: special units that join the hunt in the expansion
  { name: "THE SHERIFF OF NOWHERE", text: "Hunts anyone with Buzz 2+." }, { name: "HIGHWAY PATROL UNIT 9", text: "Patrols the south." },
];

export const ENDINGS = {
  FRONT: "THE FRONT PAGE — the Through-Line runs above the fold. You are not the story. You are the footage.",
  FILED: "FILED — the Through-Line runs. You are not the story. You are the footage.",
  BURIED: "FILED, BURIED — it ran on page nine. Nobody remembers your name.",
  VANISHED: "VANISHED — the Spiral reached 8 and the Through-Line never ran. And if you fail to file it—you vanish.",
  STRANDED: "STRANDED — out of money, out of gas, out of road. The long haul ends at a pay phone.",
  STUCK: "STUCK — days in the same jam. The story moved on without you.",
  BURNED: "BUZZ MAXES OUT — you became the noise.",
};
export const WINS = ["FRONT", "FILED"];

// ================================================================================================================
export class PressPass {
  constructor(opts = {}) {
    const o = typeof opts === "number" ? { seed: opts } : opts;
    const x = { expansion: !!(o.x && o.x.expansion) };
    const valid = id => CHARS[id] && (!CHARS[id].expansion || x.expansion);
    let c1 = valid(o.chars?.[0]) ? o.chars[0] : valid(o.char) ? o.char : "BREEZE";
    let c2 = valid(o.chars?.[1]) && o.chars[1] !== c1 ? o.chars[1] : c1 === "BREEZE" ? "VERA" : "BREEZE";
    this.opts = { seed: o.seed ?? 1, start: STARTS[o.start] ? o.start : "EAST", players: o.players === 2 ? 2 : 1, chars: [c1, c2], x };
    this.seed = this.opts.seed; this.d = new Dice(this.seed); this.x = x;
    this.S = STARTS[this.opts.start]; this.at = this.S.start;
    this.two = this.opts.players === 2;
    this.reps = this.opts.chars.map((id, i) => this.makeReporter(id, i, i === 1 && !this.two));
    this.turn = 0; this.ended = null; this.collapse = 0; this.sinceSpiral = 0; this.spiralThisRound = 0; this.freeze = 0;
    this.stuck = 0; this.stuckRun = 0; this.stuckOn = null; this.speeding = false; this.wobble = 0; this.lines = []; this.ph = 0; this.events = []; this.recap = []; this.log = []; this.fired = {};
    this.spiralAt = { 0: 0 }; this.peak = { buzzRound: 0, spiralRound: 0 }; this.visited = new Set([this.at]); this.efDue = false; this.efAt = new Set();
    this.npcs = NPCS.map(n => ({ ...n, im: 0, at: Array.isArray(n.home) ? n.home[0] : this.roadSpot(), i: 0, dir: 1, gone: false }));
    this.police = [{ id: "MOSS", name: "TROOPER MOSS", at: "I-80:1", beat: ["I-80E:1", "I-80E:2", "CLE", "I-90:1", "CHI", "I-80:1"], dir: 1, cool: 0, im: 0 }];
    this.scene = null; this.lastWire = null; this.wires = 0; this.factN = 0;
    this.hazardDeck = this.shuffle(HAZARD_CARDS.slice()); this.hzPos = 0;
    this._it = this.main(); this.pending = null; this._drained = 0; this.decisions = 0;
    this._advance(undefined);
  }
  makeReporter(id, idx, npc) {
    const C = CHARS[id], st = C.start;
    const r = { idx, id, name: C.name, title: C.title, desk: C.desk, pronoun: C.pronoun, npc, seat: npc ? 0 : idx + 1,
      cash: this.two ? st.cash - P.advance2 : st.cash, stash: st.stash, trust: st.trust, buzz: st.buzz, distortion: P.perceptionMax - st.perception, altered: 0,
      byline: 0, exp: 0, bonus: 0, todo: [], nextId: 1, filed: [], missed: [], paper: [], lies: [], ledger: {}, met: new Set(), used: {},
      through: false, out: null, brokeNights: 0, buzzThisRound: 0, piece: null, hid: false, fabricated: 0, deck: [], deckPos: 0, exposed: null, callbacks: { filed: 0, told: 0, exposed: 0, source: 0 } };
    if (!npc) { const D = DESKS[C.desk]; r.deck = this.shuffle(ASSIGNMENTS.filter(a => D.deck === "*" || a[1] === D.deck).map(a => a[0])); }
    return r;
  }
  // ---- THE SEAM ----
  _advance(ans) { const r = this._it.next(ans); this.pending = r.done ? null : r.value; return this.pending; }
  step(id) {
    if (!this.pending) throw new Error("the game is over");
    if (!this.pending.options.some(o => o.id === id)) throw new Error(`"${id}" is not an option for ${this.pending.kind} (${this.pending.options.map(o => o.id).join(", ")})`);
    if (this.pending.kind !== "wire" && this.pending.options.length >= 2) this.decisions++;   // a real choice (the batch's decisions/turn)
    this.log.push(id); return this._advance(id);
  }
  drain() { const e = this.events.slice(this._drained); this._drained = this.events.length; return e; }
  static replay(opts, actions) { const g = new PressPass(opts); for (const a of actions) g.step(a); return g; }
  ask(kind, r, o) {   // r = the reporter deciding (seat = r.seat)
    const p = { kind, seat: r ? r.seat : 1, who: r ? r.id : null, round: this.turn, phase: this.ph, phaseName: PHASE_SHORT[this.ph - 1] || "", title: o.title, prompt: o.prompt || "",
                options: o.options.map((x, i) => ({ key: x.key || "123456789abcdefghij"[i], ...x })), ctx: { view: this.view(r ? r.idx : 0), ...(o.ctx || {}) }, recap: this.recap };
    this.recap = []; return p;
  }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this.d.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  roadSpot() { return this.d.choice(Object.values(MAP.N).filter(n => n.region === "HIGHWAY" && n.route !== "NEWENGLAND")).id; }
  fire(k) { this.fired[k] = (this.fired[k] || 0) + 1; }
  emit(ev) { const e = { round: this.turn, phase: this.ph, ...ev }; this.events.push(e); if (ev.t !== "line") this.recap.push(e); return e; }
  phase(n) { this.ph = n; this.emit({ t: "phase", n, name: PHASES[n - 1] }); }
  say(s, tone) { this.lines.push(s); if (this.lines.length > 160) this.lines.shift(); const e = this.emit({ t: "line", text: s, tone }); this.recap.push(e); }
  per(r) { return Math.max(0, P.perceptionMax - r.distortion); }
  rep(r) { return r.byline + r.exp + r.bonus; }
  get players() { return this.reps.filter(r => !r.npc); }
  get driver() { return this.two ? this.reps[(this.turn + 1) % 2] : this.reps[0]; }   // [P Q-M3] 2P: you take turns at the wheel (P1 odd rounds)
  get rider() { return this.reps.find(r => r !== this.driver); }

  // ---- views ----
  repView(r) {
    return { idx: r.idx, id: r.id, name: r.name, title: r.title, desk: r.desk, deskText: DESKS[r.desk].text, pronoun: r.pronoun, npc: r.npc, seat: r.seat, look: LOOKS[r.id],
      cash: r.cash, stash: r.stash, trust: r.trust, buzz: r.buzz, perception: this.per(r), altered: r.altered, rep: this.rep(r), byline: r.byline, exp: r.exp, bonus: r.bonus,
      todo: r.todo.map(t => ({ ...t, left: t.due - this.turn, dist: dist(this.at, t.where), place: placeName(t.where), status: this.turn <= t.due ? "ON TIME" : this.turn <= t.due + P.grace ? "A WEEK LATE" : "MISSED" })),
      through: r.through, filed: r.filed.length, missed: r.missed.length, paper: r.paper, lies: r.lies, exposed: r.exposed, ledger: Object.entries(r.ledger).map(([name, l]) => ({ name, ...l })).sort((a, b) => Math.abs(b.stance) - Math.abs(a.stance)),
      used: r.used, out: r.out, piece: r.piece, band: this.predictBand(r.altered, this.per(r)), brokeNights: r.brokeNights,
      abilities: this.two ? CHARS[r.id].abilities : [] };
  }
  view(me = 0) {
    const r = this.reps[me];
    const left = P.throughLineBy - this.collapse, slow = Math.max(0, left * P.clockEvery - this.sinceSpiral);
    const far = this.S.far.map(id => ({ id, place: placeName(id), dist: dist(this.at, id) })).sort((a, b) => a.dist - b.dist);
    return { turn: this.turn, collapse: this.collapse, state: state(this.collapse), stateHelp: STATE_HELP[state(this.collapse)],
      at: this.at, place: placeName(this.at), route: routeOf(this.at), routeName: ROUTE_NAMES[routeOf(this.at)], stuck: this.stuck, stuckRun: this.stuckRun, stuckAt: P.stuckOut, start: this.S,
      far, focus: { where: (r.todo.slice().sort((a, b) => a.due - b.due)[0]?.where && r.todo.slice().sort((a, b) => a.due - b.due)[0].due - this.turn <= 2) ? r.todo.slice().sort((a, b) => a.due - b.due)[0].where : far[0].id },
      me, reporters: this.reps.map(x => this.repView(x)), driver: this.driver.idx, players: this.two ? 2 : 1, x: this.x,
      stakes: { spiral: { now: this.collapse, at: P.throughLineBy, roundsMin: left, roundsMax: slow }, cash: { now: r.cash, broke: r.brokeNights, at: P.brokeNights }, buzz: { now: r.buzz, at: P.buzzMax }, perception: { now: this.per(r), low: P.lowPerception } },
      police: this.police.map(u => ({ id: u.id, name: u.name, at: u.at, near: dist(u.at, this.at) })), npcs: this.npcs.filter(n => !n.gone).map(n => ({ name: n.name, at: n.at, im: n.im })),
      scene: this.scene, wire: this.lastWire, efDue: this.efDue, lines: this.lines, ended: this.ended };
  }
  result() {
    const R = this.reps.map(r => ({ id: r.id, name: r.name, npc: r.npc, desk: r.desk, ending: r.out, rep: this.rep(r), byline: r.byline, exp: r.exp, bonus: r.bonus, cash: r.cash, stash: r.stash, trust: r.trust, buzz: r.buzz,
      perception: this.per(r), filed: r.filed.length, missed: r.missed.length, fabricated: r.fabricated, paper: r.paper.map(p => ({ ...p })), lies: r.lies.map(l => ({ ...l })), exposed: r.exposed, callbacks: { ...r.callbacks },
      ledger: Object.entries(r.ledger).map(([name, l]) => ({ name, ...l })), perfectG: !!r.perfectG, pressPass: !!r.used.pressPass }));
    const me = R[0];
    return { seed: this.seed, opts: this.opts, turn: this.turn, collapse: this.collapse, reporters: R, ending: me.ending, won: this.two ? this.winner === 0 : WINS.includes(me.ending),
      winner: this.winner ?? null, verdict: this.verdict || null, players: this.two ? 2 : 1, route: [...this.visited].filter(id => MAP.N[id].city),
      fired: { ...this.fired }, spiralAt: { ...this.spiralAt }, peak: { ...this.peak }, actions: this.log.slice(), wires: this.wires, decisions: this.decisions,
      // 1P shorthands (the gates read these)
      paper: me.paper, rep: me.rep, filed: me.filed, perfectG: me.perfectG, ledger: me.ledger, lies: me.lies, exposed: me.exposed, callbacks: me.callbacks };
  }

  // ---- stats ----
  add(r, stat, n, why) {
    if (!n) return;
    if (stat === "buzz" && n > 0) {
      const room = Math.max(0, P.buzzPerRound - r.buzzThisRound);
      if (n > room) { this.fire("buzzCapped"); if (!room) { this.say(`(${r.name}: Buzz +${n} — the news cycle is full this round; it doesn't stick)`); return; } n = room; }
      r.buzzThisRound += n; this.peak.buzzRound = Math.max(this.peak.buzzRound, r.buzzThisRound);
    }
    if (stat === "perception") { stat = "distortion"; n = -n; }
    const lo = { trust: -3, cash: 0, stash: 0 }[stat] ?? 0, cap = { buzz: P.buzzMax, distortion: P.perceptionMax }[stat];
    const was = r[stat]; r[stat] = Math.max(lo, cap != null ? Math.min(cap, was + n) : was + n);
    if (r[stat] === was) return;
    const label = stat === "distortion" ? "perception" : stat, a = stat === "distortion" ? P.perceptionMax - was : was, b = stat === "distortion" ? this.per(r) : r[stat];
    this.emit({ t: "stat", who: r.id, stat: label, from: a, to: b, why });
    this.say(`${this.two || r.npc ? r.name + ": " : ""}${label.toUpperCase()} ${a} → ${b}${why ? " — " + why : ""}`);
  }
  addRep(r, kind, n, why) {   // REP = BYLINES + EXPERIENCES (+ the Through-Line) [J "out do them via experiences and getting your job done"]
    if (!n || r.npc) return;
    const was = this.rep(r); r[kind] += n;
    this.emit({ t: "rep", who: r.id, kind, n, from: was, to: this.rep(r), why });
    this.say(`${this.two ? r.name + ": " : ""}${kind === "exp" ? "EXPERIENCE" : kind === "byline" ? "JOB DONE" : "REP"} ${n > 0 ? "+" : ""}${n} — ${why}`, n > 0 ? "good" : "bad");
    if (kind === "exp") this.fire("exp");
  }
  pay(r, n, why) {   // money out; returns false if you can't
    if (r.cash < n) return false;
    this.add(r, "cash", -n, why); return true;
  }
  trustCheck(r, bonus, why) {
    if (this.collapse >= 4 && this.collapse <= 6) { this.say(`SCREWED — Trust checks auto-fail (${why}).`); return false; }
    const d = this.d.d6(), ok = d + r.trust + bonus >= P.trustCheckOn;
    this.say(`TRUST CHECK (${why}): d6 ${d} + Trust ${r.trust}${bonus ? (bonus > 0 ? " + " : " − ") + Math.abs(bonus) : ""} vs ${P.trustCheckOn} — ${ok ? "PASS" : "FAIL"}`);
    return ok;
  }
  *pressure(why, extra = 0) {
    if (this.freeze > 0 || this.spiralThisRound >= P.spiralPerRound) return;
    const fx = ROUTE_FX[routeOf(this.at)];
    const mods = (fx ? fx.pressure : 0) + (this.players.some(r => r.buzz >= 3) ? 1 : 0) + (this.players.some(r => this.per(r) <= P.lowPerception) ? 1 : 0) + extra;
    const d = this.d.d6(), up = d + mods >= P.pressureOn;
    this.say(`COLLAPSE PRESSURE (${why}): d6 ${d} + ${mods} vs ${P.pressureOn} — ${up ? "the Spiral turns" : "holds"}`); this.fire("pressureRoll");
    if (up) yield* this.spiral(1, why);
  }
  *spiral(n, why) {
    if (this.spiralThisRound >= P.spiralPerRound) return;
    const payer = this.players.filter(r => this.rep(r) >= 2 && !r.used.delay).sort((a, b) => this.rep(b) - this.rep(a))[0];
    if (payer) {   // [C] "Delay Collapse once (cost: 2 REP)" — the richest-in-REP player may pay
      const a = yield this.ask("delay", payer, { title: "THE SPIRAL TURNS", prompt: `${why}. The Spiral is about to go ${this.collapse} → ${this.collapse + n}. Every Through-Line must run before ${P.throughLineBy}.`,
        options: [{ id: "yes", key: "y", label: "Delay Collapse once (cost: 2 REP)", help: `your REP ${this.rep(payer)} → ${this.rep(payer) - 2}. Once per game. It holds the clock for everyone.` }, { id: "no", key: "n", label: "Let it turn", help: `Spiral ${this.collapse} → ${this.collapse + n}`, enter: true }] });
      if (a === "yes") { payer.used.delay = true; this.fire("delay"); this.addRep(payer, "bonus", -2, "Delay Collapse once (cost: 2 REP)"); this.sinceSpiral = 0; return; }
    }
    const was = this.collapse; this.collapse = Math.min(P.collapseMax, this.collapse + n);
    this.spiralThisRound += this.collapse - was; this.sinceSpiral = 0; this.peak.spiralRound = Math.max(this.peak.spiralRound, this.spiralThisRound);
    for (let c = was + 1; c <= this.collapse; c++) if (this.spiralAt[c] == null) this.spiralAt[c] = this.turn;
    this.emit({ t: "collapse", from: was, to: this.collapse, state: state(this.collapse), why });
    this.say(`THE SPIRAL TURNS ${was} → ${this.collapse} — ${why}`, "bad");
    if (state(was) !== state(this.collapse)) this.say(`THE TIME IS NOW: ${state(this.collapse)} — ${STATE_HELP[state(this.collapse)]}.`, "big");
    for (const t of [4, 7]) if (was < t && this.collapse >= t && !this.efAt.has(t)) { this.efAt.add(t); this.efDue = true; this.say(`THE EDITOR DEMANDS AN EMERGENCY FILING. ${EDITOR_VOICE}`, "big"); }
  }

  // ---- assignments: each reporter's own desk ----
  issue(r, why) {
    if (r.npc) return null;
    if (r.deckPos >= r.deck.length) { r.deck = this.shuffle(r.deck.slice()); r.deckPos = 0; }
    const text = r.deck[r.deckPos++], D = DESKS[r.desk];
    const farD = id => Math.min(...this.S.far.map(f => dist(id, f)));
    const taken = new Set(r.todo.map(x => x.where));   // [P Q-A2] assignments come from cities AHEAD of you (closer to the far coast), never two in one city
    let pool = Object.values(MAP.N).filter(n => n.city && n.id !== this.at && !taken.has(n.id) && farD(n.id) < farD(this.at) && dist(this.at, n.id) <= (D.range ?? 9) && !this.S.far.includes(n.id) && (D.onTheWay == null || dist(this.at, n.id) + farD(n.id) <= farD(this.at) + D.onTheWay));
    if (["NYC", "DC", "CLE"].includes(this.at) && !taken.has("BOS") && this.d.random() < 0.25) pool = [MAP.N.BOS];   // [J] "you might have to go there"
    if (!pool.length) pool = Object.values(MAP.N).filter(n => n.city && n.id !== this.at && !taken.has(n.id) && dist(this.at, n.id) <= 6);
    if (!pool.length) pool = Object.values(MAP.N).filter(n => n.city && n.id !== this.at);
    const where = this.d.choice(pool).id;
    const due = this.turn + D.due + Math.ceil(dist(this.at, where) / 2.5);
    const t = { id: r.nextId++, text, where, due, why };
    r.todo.push(t);
    this.say(`THE EDITOR → ${r.name} (${r.desk}): "${text}" — file from ${placeName(where)} by round ${due}.`);
    this.emit({ t: "assign", who: r.id, text, where, due, why });
    return t;
  }

  *main() {
    this.say(`${this.S.name}. ${this.S.tag}`);
    for (const r of this.reps) this.say(r.npc ? `${r.name} rides along. ${CHARS[r.id].pronoun === "she" ? "She" : "He"} will drink, partake and gamble, from YOUR stash.` : `${r.name} — ${r.desk}: ${DESKS[r.desk].text}.`);
    this.say(`THE THROUGH-LINE: ${THROUGH_LINE} — file it from ${this.S.far.map(placeName).join(" / ")} before the Spiral reaches 8.`);
    if (this.two) this.say("THE RULE BETWEEN YOU: SEPARATE BEDS.", "big");
    for (const r of this.players) { this.issue(r, "setup"); this.issue(r, "setup"); }
    while (!this.ended) { yield* this.roundBody(); yield* this.wireOut(); }
    this.emit({ t: "end", ending: this.reps[0].out, winner: this.winner ?? null, verdict: this.verdict });
    return this.result();
  }
  *roundBody() {
    this.turn++; this.spiralThisRound = 0; this.sinceSpiral++; this.scene = null; this.bit = new Set();
    for (const r of this.reps) { r.buzzThisRound = 0; r.piece = null; r.hid = false; }
    this.emit({ t: "round", n: this.turn, state: state(this.collapse), driver: this.driver.id });
    this.say(`— ROUND ${this.turn} · ${state(this.collapse)}${this.two ? ` · ${this.driver.name} drives` : ""} —`);
    this.phase(1); yield* this.travel(); if (this.ended) return;
    yield* this.stopCheck(); if (this.ended) return;
    this.meetNPCs();
    this.phase(2); for (const r of this.players) yield* this.substance(r);
    this.phase(3); yield* this.witness();
    this.phase(4); for (const r of this.players) { if (!r.out) yield* this.record(r); }
    if (this.reps.some(r => r.through)) return this.finish();
    this.phase(5); yield* this.advance(); if (this.ended) return;
    yield* this.night(); if (this.ended) return;
    yield* this.checkEnd();
  }

  // ---- 1. THE ROAD: the driver picks a destination and a pace ----
  destinations(r) {
    const out = [], seen = new Set(), push = (where, what, due) => { if (!seen.has(where) && where !== this.at) { seen.add(where); out.push({ where, what, due }); } };
    for (const t of r.todo.slice().sort((a, b) => a.due - b.due)) push(t.where, `“${t.text}”`, t.due);
    const fars = this.S.far.slice().sort((a, b) => dist(this.at, a) - dist(this.at, b));
    push(fars[0], "THE THROUGH-LINE", null);
    for (const n of MAP.N[this.at].adj) {   // the next city each way out of here (so a fork is a real choice: BLACKOUT or the south)
      let prev = this.at, c = n; for (let i = 0; i < 9 && !MAP.N[c].city; i++) { const nx = MAP.N[c].adj.find(x => x !== prev); prev = c; c = nx; }
      push(c, `on to ${MAP.N[c].name}`, null);
    }
    return out.slice(0, 6);
  }
  *travel() {
    const r = this.driver;
    if (this.stuck > 0) {   // STUCK (pass 7) [J "avoiding getting stuck"]: a hazard holds you until you pay or the roll lets you go
      const h = this.stuckOn && HAZARDS[this.stuckOn];
      if (h && r.cash >= P.tow) {
        const a = yield this.ask("stuck", r, { title: `STUCK — ${placeName(this.at)}`, prompt: `${h.text} STUCK ${this.stuckRun + 1} round${this.stuckRun ? "s" : ""} running; ${P.stuckOut} in a row and the trip is over (STUCK).`,
          options: [{ id: "tow", key: "t", label: `PAY $${P.tow} AND GET OUT`, help: `a tow, chains, the back roads: ${r.name} pays ($${r.cash} → $${r.cash - P.tow}) and drives this round`, tone: "risk" },
                    { id: "wait", key: "w", label: "WAIT IT OUT", help: `lose this round; then d6 ≥ ${h.freeOn} and you're moving tomorrow (${Math.round(100 * (7 - h.freeOn) / 6)}%). Free.`, enter: true }] });
        if (a === "tow") { this.pay(r, P.tow, "the way out"); this.stuck = 0; this.stuckOn = null; this.stuckRun = 0; this.fire("tow"); this.say(`${r.name} pays to get out of ${placeName(this.at)}.`); this.emit({ t: "unstuck", at: this.at, how: "tow" }); }
      }
      if (this.stuck > 0) {
        this.stuck--; this.stuckRun++; this.say(`STUCK at ${placeName(this.at)} (${this.stuckRun}/${P.stuckOut}). The car doesn't move this round.`, "bad"); this.fire("stuckRound"); this.speeding = false; this.emit({ t: "stuck", at: this.at, run: this.stuckRun, of: P.stuckOut });
        if (h) { const d = this.d.d6(); if (d < h.freeOn) { this.stuck = 1; this.say(`d6 ${d} (needs ${h.freeOn}+): still stuck tomorrow.`, "bad"); } else { this.stuckOn = null; this.say(`d6 ${d}: it clears. Moving tomorrow.`, "good"); } }
        return;
      }
    }
    this.stuckRun = 0;
    const opts = [];
    for (const d of this.destinations(r)) {
      const far = dist(this.at, d.where), tag = d.what === "THE THROUGH-LINE" ? "the Through-Line" : d.what;
      const dueTxt = d.due != null ? ` · due round ${d.due} (${d.due - this.turn} left)` : "";
      const path = pathTo(this.at, d.where).slice(1), nN = path.filter(id => routeOf(id) === "NORTH").length, nS = path.filter(id => routeOf(id) === "SOUTH").length;
      const viaTxt = nN || nS ? ` · via ${ROUTE_NAMES[nN >= nS ? "NORTH" : "SOUTH"]}` : "";
      for (const [pace, n0] of [["easy", P.pace.easy], ["fast", P.pace.fast]]) {
        const nn = Math.min(far, n0), cost = P.gas[pace];
        if (pace === "fast" && nn <= Math.min(far, P.pace.easy)) continue;
        if (r.cash < cost) continue;
        opts.push({ id: `${pace}:${d.where}`, label: `${pace === "fast" ? "FAST" : "EASY"} → ${placeName(d.where)} (${tag})`, to: d.where, n: nn, cost, tone: pace === "fast" ? "risk" : "",
          help: `${nn} space${nn > 1 ? "s" : ""}, $${cost} gas (${r.name} has $${r.cash})${nn >= 3 ? " · SPEEDING: the police notice" : ""} · ${far} away${viaTxt}${dueTxt}` });
      }
    }
    opts.push({ id: "stay", key: "s", label: `STAY at ${placeName(this.at)}`, help: r.cash < P.gas.easy ? "You can't afford gas. The clock keeps running." : "No driving, no gas. The clock keeps running.", enter: !opts.length });
    if (!opts.some(o => o.enter)) opts[0].enter = true;
    const hz = MAP.N[this.at].region === "HIGHWAY" ? "" : "";
    const pick = yield this.ask("travel", r, { title: `THE ROAD — ${r.name} drives. Where to?`, prompt: `Gas: $${P.gas.easy} an easy leg, $${P.gas.fast} a fast one, paid by the driver. Three spaces is speeding. Snow, Connecticut traffic and breakdowns can leave you STUCK.${hz}`, options: opts });
    const o = opts.find(x => x.id === pick);
    if (!o || o.id === "stay") { this.speeding = false; this.say(`You stay at ${placeName(this.at)}.`); return; }
    const from = this.at; let moved = 0;
    this.pay(r, o.cost, "gas");
    for (let i = 0; i < o.n && this.at !== o.to; i++) {
      let next = stepToward(this.at, o.to);
      if (r.altered >= 2 || this.wobble > 0) {   // [C] IM 2: "Loose. Random movement or contradiction."
        if (r.altered >= 3 || this.d.random() < 0.34 || this.wobble > 0) { const w = this.d.choice(MAP.N[this.at].adj); if (w !== next) { this.say(`You meant ${placeName(next)}. The wheel says ${placeName(w)}.`); this.fire("wobble"); } next = w; this.wobble = Math.max(0, this.wobble - 1); }
      }
      this.at = next; moved++; this.visited.add(this.at);
      if (MAP.N[this.at].city) for (const x of this.players) if (!x.cities?.has(this.at)) { (x.cities ||= new Set()).add(this.at); this.addRep(x, "exp", 1, `first time in ${MAP.N[this.at].name}`); this.add(x, "cash", this.two ? P.perDiem2 : P.perDiem, "per diem at the Western Union"); this.fire("perDiem"); }
      if (this.police.some(p => p.at === this.at)) { this.say("You drive right into a patrol."); break; }
      if (this.hazard()) break;
    }
    this.speeding = moved >= 3;
    this.emit({ t: "move", from, to: this.at, spaces: moved, speeding: this.speeding, route: routeOf(this.at) });
    this.say(`${r.name} drives ${moved} space${moved === 1 ? "" : "s"} to ${placeName(this.at)}${ROUTE_FX[routeOf(this.at)] ? ` (${ROUTE_NAMES[routeOf(this.at)]})` : ""}.${this.speeding ? " Three spaces in one go. The road noticed." : ""}`);
  }
  hazard() {   // returns true if the car stops here
    const n = MAP.N[this.at], h = HAZARDS[n.name];
    if (h) { const d = this.d.d6(); if (d <= h.stuckOn) {
      this.stuck = 1; this.stuckOn = h.freeOn ? n.name : null; this.fire("stuck"); this.say(`${h.text} (d6 ${d}) STUCK: the car won't move next round.`, "bad"); this.emit({ t: "hazard", name: n.name, stuck: true, at: this.at });
      if (h.cost) this.pay(this.driver, Math.min(h.cost, this.driver.cash), "repairs");
      for (const r of this.players) this.addRep(r, "exp", 1, "stuck: it's a story now");
      return true; } }
    if (this.x.expansion && n.region === "HIGHWAY" && this.d.d6() === 6) return this.drawHazard();
    return false;
  }
  drawHazard() {   // THE EXPANSION: the road-hazard deck [J "more road hazzards" + P cards]
    if (this.hzPos >= this.hazardDeck.length) { this.hazardDeck = this.shuffle(this.hazardDeck); this.hzPos = 0; }
    const c = this.hazardDeck[this.hzPos++], r = this.driver; this.fire("hazardCard");
    this.say(`ROAD HAZARD: ${c.name} — ${c.text}`, "big"); this.emit({ t: "hazard", name: c.name, card: c.id, at: this.at });
    if (c.id === "blowout") { this.pay(r, Math.min(2, r.cash), "a new tire"); this.stuck = 1; this.stuckOn = null; return true; }
    if (c.id === "dust") { this.stuck = 1; this.stuckOn = null; return true; }
    if (c.id === "trap") { this.police.push({ id: "TRAP" + this.turn, name: "A SPEED TRAP", at: this.at, cool: 0, temp: 2 }); return true; }
    if (c.id === "hitch") { for (const x of this.players) this.addRep(x, "exp", 2, "the hitchhiker's story"); this.add(this.reps[0], "stash", -1, "the hitchhiker's bottle"); return false; }
    if (c.id === "line") { const x = this.reps[0]; if (x.stash >= 2) this.add(x, "stash", -2, "confiscated"); else this.add(r, "buzz", 1, "inspected"); return false; }
    if (c.id === "detour") { this.wobble = 2; return false; }
    return false;
  }

  // ---- THE POLICE: a stop (the driver talks; the passenger can help or sell them out) ----
  loud() { return this.speeding || this.players.some(r => r.buzz >= 3) || this.driver.altered >= 2; }
  *stopCheck() {
    const u = this.police.find(p => p.at === this.at && p.cool <= 0); if (!u) return;
    const r = this.driver, pass = this.rider; this.fire("stop");
    this.say(`${u.name} pulls the car over at ${placeName(this.at)}. ${POLICE_LINE}`, "big");
    r.met.add(u.name);
    const stance = r.npc ? 0 : this.bringUp(r, "cop", u.name);
    const base = -r.altered + stance;
    const chance = b => this.collapse >= 4 && this.collapse <= 6 ? 0 : Math.max(0, Math.min(6, 7 - (P.trustCheckOn - r.trust - b))) / 6;
    const opts = [{ id: "check", key: "t", label: "TRUST CHECK", help: `d6 + Trust ${r.trust}${base ? (base > 0 ? " + " : " − ") + Math.abs(base) : ""} vs ${P.trustCheckOn} (${Math.round(chance(base) * 100)}%). Fail: $${P.police.fine} fine, +1 Buzz, the car is STUCK a round`, enter: true }];
    if (!r.used.pressPass) opts.push({ id: "lie", key: "l", label: "THE PRESS PASS — lie to the officer", help: "Once per game. Pick one of three lies, say it out loud. If they buy it: Buzz to 0 and you drive on.", tone: "risk" });
    const why = [r.altered ? `${r.name} is ${imWord(r.altered).toLowerCase()} (−${r.altered})` : "", stance > 0 ? `${u.name} liked what you wrote (+1)` : stance < 0 ? `${u.name} remembers what you wrote (−1)` : "", this.collapse >= 4 && this.collapse <= 6 ? "SCREWED: Trust checks auto-fail" : ""].filter(Boolean).join(" · ");
    const pick = yield this.ask("stop", r, { title: `PULLED OVER — ${u.name}`, prompt: why || "Sober, clean, nobody's grudge. Just the road.", options: opts, ctx: { unit: { id: u.id, name: u.name } } });
    if (pick === "lie") {
      if (yield* this.pressPass(r, "a traffic stop", u)) { this.say(`${u.name} waves the car on.`); this.add(r, "buzz", -r.buzz, "Erase all Buzz"); u.cool = 3; this.emit({ t: "stop", unit: u.name, result: "lied", driver: r.id }); return; }
    }
    let bonus = base;
    if (this.two) {   // the passenger [P Q-G4g]: vouch, keep quiet, or sell them out for a story
      const good = pass.altered <= 1;
      const v = yield this.ask("vouch", pass, { title: `${r.name.toUpperCase()} IS PULLED OVER — ${u.name}`, prompt: `You're in the passenger seat, ${imWord(pass.altered).toLowerCase()}. ${r.name} is your rival.`,
        options: [{ id: "talk", key: "1", label: "VOUCH", help: good ? `+1 on ${pronounOf(r.id).his} check` : `−1 on ${pronounOf(r.id).his} check (you're in no state)`, tone: good ? "good" : "risk" },
                  { id: "quiet", key: "2", label: "KEEP QUIET", help: "no change", enter: true },
                  { id: "sell", key: "3", label: "SELL THEM OUT", help: `−1 on ${pronounOf(r.id).his} check, and +1 EXP for you (it's a story). ${r.name} will remember.`, tone: "bad" }] });
      if (v === "talk") { this.fire("vouch"); bonus += good ? 1 : -1; this.say(`${pass.name} vouches for ${r.name}. (${good ? "+1" : "−1"})`); }
      if (v === "sell") { this.fire("sellout"); bonus -= 1; this.say(`${pass.name}: "Officer, I've been trying to get ${pronounOf(r.id).him} to slow down for three states." (−1)`, "bad"); this.addRep(pass, "exp", 1, "sold out your driver"); }
    } else if (pass.npc && pass.altered >= 2) { bonus -= 1; this.say(`${pass.name} leans across and tries to help. It does not help. (−1)`); }
    if (this.trustCheck(r, bonus, r.altered ? `stop, ${imWord(r.altered).toLowerCase()}` : "stop")) { this.say(`${u.name}: "drive safe." (for now)`); u.cool = 2; this.emit({ t: "stop", unit: u.name, result: "pass", driver: r.id }); return; }
    this.emit({ t: "stop", unit: u.name, result: "fail", driver: r.id }); this.fire("stopFailed");
    this.pay(r, Math.min(P.police.fine, r.cash), "the fine"); this.add(r, "buzz", 1, "dashcam");
    this.stuck = Math.max(this.stuck, 1); this.stuckOn = null; this.say("The car is impounded overnight. STUCK.", "bad");
    u.cool = 2;
  }
  *pressPass(r, why, cop = null) {   // [C] "deliver a fabricated lie as gospel, in voice and with conviction" — once per game, per reporter
    r.used.pressPass = true; this.fire("pressPass");
    const people = this.people(r).filter(w => w !== cop?.name), seen = [...r.met].filter(w => w !== cop?.name);
    const opts = [];
    for (const t of this.shuffle((cop ? LIES.told.stop : LIES.told.public).slice())) {
      const who = this.d.choice(this.d.random() < 0.6 && seen.length ? seen : people), whereId = this.d.choice([...this.visited].filter(id => MAP.N[id].city).concat([this.at]));
      opts.push({ who, whereId, text: fill(t, { who, where: placeName(whereId) }), known: r.met.has(who) });
    }
    const conv0 = (this.rep(r) >= 12 ? 1 : 0) + (r.distortion >= 3 ? 1 : 0);
    const i = yield this.ask("lie", r, { title: "THE PRESS PASS", prompt: `You deliver a fabricated lie as gospel, in voice and with conviction — ${why}. Pick one, then say it out loud. d6 + conviction ≥ ${P.lieOn}.`,
      options: opts.map((o, k) => ({ id: "lie" + k, label: o.text, help: `conviction ${conv0 + (o.known ? 1 : 0)}${o.known ? " (you've really met them: +1)" : ""}${this.rep(r) >= 12 ? " · REP 12+: +1" : ""}${r.distortion >= 3 ? " · you half-believe it: +1" : ""}` })) });
    const o = opts[+String(i).slice(3)] || opts[0];
    const d = this.d.d6(), conv = conv0 + (o.known ? 1 : 0), ok = d + conv >= P.lieOn;
    this.say(`THE PRESS PASS: "${o.text}" — d6 ${d} + conviction ${conv} vs ${P.lieOn}: ${ok ? "THEY BUY IT" : "nobody buys it"}`, "big");
    r.lies.push({ kind: "told", who: o.who, whereId: o.whereId, where: placeName(o.whereId), claim: o.text, round: this.turn, to: cop?.name || "everyone", called: 0 });
    this.emit({ t: "pressPass", who: r.id, text: o.text, ok, why });
    this.add(r, "perception", -1, "the lie");
    return ok;
  }
  movePolice() {
    const fx = ROUTE_FX[routeOf(this.at)], maxU = P.police.max + (this.x.expansion ? 2 : 0);
    const want = Math.min(maxU, P.police.unitsBase + (this.x.expansion ? 1 : 0) + Math.floor(Math.max(...this.players.map(r => r.buzz)) / P.police.perBuzz) + (fx ? fx.copSpawn : 0));
    this.police = this.police.filter(u => !u.temp || --u.temp > 0);
    while (this.police.filter(u => !u.temp).length < want) {
      const n = this.police.length, cop = this.x.expansion && n >= 2 ? COP_CARDS[(n - 2) % COP_CARDS.length] : null;
      const cities = Object.values(MAP.N).filter(c => c.city && dist(c.id, this.at) >= 4);
      const spawn = this.d.choice(cities.length ? cities : Object.values(MAP.N).filter(c => c.city)).id;
      this.police.push({ id: "ALG" + n, name: cop ? cop.name : `ALGORITHM UNIT ${n}`, at: spawn, cool: 0 });
      this.say(`${cop ? cop.name : "A new ALGORITHM UNIT"} rolls out of ${placeName(spawn)}.`); this.fire("copSpawn");
    }
    for (const u of this.police) {
      if (u.cool > 0) u.cool--;
      if (u.temp) continue;
      if (u.id === "MOSS") {   // [C] Linear beat; trigger "Three consecutive movements" → comes for you if you're near
        if (this.speeding && dist(u.at, this.at) <= 4) { u.at = stepToward(u.at, this.at); continue; }
        if (!u.beat.includes(u.at)) { u.at = stepToward(u.at, u.beat[0]); continue; }
        let i = u.beat.indexOf(u.at) + u.dir; if (i < 0 || i >= u.beat.length) { u.dir *= -1; i = u.beat.indexOf(u.at) + u.dir; }
        u.at = u.beat[i]; continue;
      }
      if (this.loud()) for (let s = 0; s < P.police.huntStep && u.at !== this.at; s++) u.at = stepToward(u.at, this.at);
      else u.at = this.d.choice(MAP.N[u.at].adj);
    }
    const near = this.police.filter(u => dist(u.at, this.at) <= 2).length;
    if (near) this.say(`${near} patrol${near > 1 ? "s" : ""} within two spaces${this.loud() ? " — and you're loud, so they're hunting you" : ""}.`);
  }

  // ---- NPCs ----
  driftNPCs() {
    for (const n of this.npcs) if (!n.gone) {
      const d = this.d.d6(); if (d === 6) n.im = 0; else if (d >= 4) n.im = Math.min(3, n.im + 1);   // [C] IM drift
      if (Array.isArray(n.home)) { if (n.home.length > 1 && this.d.random() < 0.34) { n.i = (n.i + 1) % n.home.length; n.at = n.home[n.i]; } }
      else { const o = MAP.N[n.at].adj.filter(id => MAP.N[id].region === "HIGHWAY"); if (o.length) n.at = this.d.choice(o); }
    }
    const moss = this.police[0]; { const d = this.d.d6(); if (d === 6) moss.im = 0; else if (d >= 4) moss.im = Math.min(3, moss.im + 1); }
  }
  meetNPCs() {
    for (const n of this.npcs.filter(n => !n.gone && n.at === this.at)) {
      this.fire("meet"); this.emit({ t: "meet", who: n.name, im: n.im });
      for (const r of this.players) { r.met.add(n.name); this.bringUp(r, "meet", n.name); }
      const tag = `${n.name} (${imWord(n.im)})`, r = this.driver;
      if (n.name === "THE LOST BIKER") { this.say(`${tag}: randomizes movement`); this.wobble = 2; }
      else if (n.name === "THE GAS STATION MANAGER") { const honest = this.players.every(x => x.fabricated === 0); this.say(`${tag}: ${honest ? "you look honest. A full tank on the house (+$2)." : "he's heard your stories. Half a tank anyway (+$1)."}`); this.add(r, "cash", honest ? 2 : 1, "free gas"); n.gone = true; }   // [C] "Grants REP or Juice depending on honesty" → cash [P]
      else if (n.name === "PIT BOSS DONNY" && n.im === 1) { this.say(`${tag}: comps the room. Tonight's beds are free.`); this.freeBeds = true; }
      else if (n.name === "THE BARTENDER") { this.say(`${tag}: pours. "Trust restoration" costs a round ($1): +1 Trust.`); for (const x of this.players) if (x.cash >= 6 && x.trust < 4) { this.pay(x, 1, "a round"); this.add(x, "trust", 1, "the Bartender"); } }   // [C] "Offers Trust restoration…" [P price]
      else if (n.name === "THE BURNED-OUT CAMERAMAN" && n.im <= 1) { const x = this.players[0]; const next = x.deck[x.deckPos % x.deck.length]; this.say(`${tag}: lets you view next Assignment early: "${next}"`); }
      else this.say(`${tag}: ${["watches you.", "waves.", "tells you two things that can't both be true.", "is standing on a table."][n.im]}`);
    }
  }

  // ---- 2. DEBAUCHERY ----
  predictBand(lvl, perc) {
    const base = ["FLAT", "GOLDEN", "GOLDEN or GARBLED", "HALLUCINATED"][lvl];
    return perc > P.lowPerception ? base : ["GOLDEN", "GARBLED", "GARBLED or HALLUCINATED", "HALLUCINATED"][lvl];
  }
  *substance(r) {
    const per = this.per(r), rider = !this.two ? this.reps[1] : null;
    const after = (up, dp) => `You'd be ${imWord(Math.min(3, r.altered + up))}${dp ? `, Perception ${Math.max(0, per - dp)}` : ""}: witness now = ${this.predictBand(Math.min(3, r.altered + up), Math.max(0, per - dp))}`;
    const cost = (n) => r.stash > 0 ? "stash −1" : `$${n} (the stash is empty)`;
    const seen = this.police.some(u => dist(u.at, this.at) <= 1);
    const opts = [
      { id: "skip", key: "0", label: r.altered > 0 ? "SKIP — sober up a notch" : "SKIP — stay sober", enter: true,
        help: r.altered > 0 ? `You'd be ${imWord(r.altered - 1)}: witness now = ${this.predictBand(r.altered - 1, per)}` : `a night's sleep: Perception +1 · witness now = ${this.predictBand(0, Math.min(P.perceptionMax, per + 1))}` },
      { id: "drink", label: "A DRINK", help: `${cost(1)}. ${after(1, 0)}` },
      { id: "partake", label: "PARTAKE", help: `${cost(2)}. ${after(2, 1)}`, tone: "risk" },
      { id: "gamble", key: "g", label: "A CARD GAME IN THE BACK ($2)", help: `d6: 6 → +$5 and +1 EXP · 4–5 → +$2 · 1–3 → lose it${routeOf(this.at) === "SOUTH" ? " · the south: the game is bigger (+$1 on a win)" : ""}`, tone: "risk" },
    ];
    if (r.cash < 2) opts.pop();
    if (rider && rider.npc) opts.push({ id: "hide", key: "h", label: `HIDE THE STASH FROM ${rider.name.toUpperCase()}`, help: `you skip, and tonight ${rider.pronoun === "she" ? "she" : "he"} can't drink your stash (${pronounOf(rider.id).he} may still gamble your money)` });
    if (seen) for (const x of opts) if (x.id === "drink" || x.id === "partake") x.help += " · a patrol is watching: +1 Buzz";
    const pick = yield this.ask("substance", r, { title: `${this.two ? r.name.toUpperCase() + " — " : ""}TAKE A SUBSTANCE, GAMBLE, OR SKIP`, prompt: `You are ${imWord(r.altered)}, Perception ${per}. Stash ${r.stash}, $${r.cash}. How altered you are when you witness decides what you write. Tipsy is the sweet spot.`, options: opts, ctx: { seen } });
    if (pick === "gamble") { yield* this.gamble(r, r); return; }
    if (pick === "skip" || pick === "hide") {
      if (pick === "hide") { r.hid = true; this.fire("hide"); this.say(`You hide the stash from ${rider.name}.`); }
      if (r.altered > 0) { r.altered--; this.say(`${this.two ? r.name + " skips" : "You skip"} it. ${IM_WORDS[r.altered]}`); }
      else if (r.distortion > 0) this.add(r, "perception", 1, "a night's sleep");
      this.emit({ t: "substance", who: r.id, pick, altered: r.altered }); return;
    }
    const s = pick === "partake" ? 2 : 1;
    if (r.stash > 0) this.add(r, "stash", -1, "the stash"); else if (!this.pay(r, s, "bought on the road")) { this.say("No stash and no money. You stay sober.", "bad"); return; }
    r.altered = Math.min(3, r.altered + s); this.fire("substance");
    if (pick === "partake") this.add(r, "perception", -1, "the walls breathe");
    this.say(`${this.two ? r.name + " takes" : "You take"} ${pick === "partake" ? "something" : "a drink"}. ${IM_WORDS[r.altered]}`);
    this.emit({ t: "substance", who: r.id, pick, altered: r.altered });
    if (seen) this.add(r, "buzz", 1, "a patrol saw that");
  }
  *gamble(r, payer) {   // [J "gamble"] — d6 [P]
    if (!this.pay(payer, 2, "the stake")) return;
    const d = this.d.d6(), southBonus = routeOf(this.at) === "SOUTH" ? 1 : 0; this.fire("gamble");
    if (d === 6) { this.add(payer, "cash", 5 + southBonus, "the house lost"); if (!r.npc) this.addRep(r, "exp", 1, "a night at the tables"); }
    else if (d >= 4) this.add(payer, "cash", 2 + southBonus, "broke even, plus");
    this.say(`${r.name} gambles: d6 ${d} — ${d === 6 ? "WINS BIG" : d >= 4 ? "wins a little" : "loses"}.`);
    this.emit({ t: "gamble", who: r.id, payer: payer.id, roll: d });
  }

  // ---- 3. WITNESS: the same scene for both reporters; each chooses ----
  makeScene() {
    const here = MAP.N[this.at], key = here.city ? here.name : here.name, pool = FACTS[key] || FACTS["The Long Straight"];
    const used = new Set(this.reps.flatMap(r => r.paper.map(p => p.factBase)));
    const fresh = pool.filter(t => !used.has(t)), fact = fresh.length ? this.d.choice(fresh) : this.d.choice(pool);
    const person = this.npcs.find(n => !n.gone && n.at === this.at);
    return { where: placeName(this.at), route: routeOf(this.at), zone: here.name, tag: ZONES[here.name] || "", fact, text: `${placeName(this.at)}: ${fact}.`,
             who: person ? person.name : null, whoIm: person ? person.im : null, whoText: person ? fill(NPC_SCENE[person.im], { who: person.name }) : null };
  }
  people(r) { const s = new Set(r.met); for (const n of this.npcs) if (!n.gone && dist(n.at, this.at) <= 4) s.add(n.name); for (const u of this.police) if (dist(u.at, this.at) <= 4) s.add(u.name); s.add("TROOPER MOSS"); return [...s]; }
  bandFor(r, witnessed) {
    if (!witnessed) return { band: "MADE UP", real: false, why: "you didn't see it" };
    const lvl = r.altered, per = this.per(r);
    let step = lvl === 0 ? 0 : lvl === 1 ? 1 : lvl === 2 ? (this.d.d6() >= 4 ? 1 : 2) : 3, why = `you were ${imWord(lvl).toLowerCase()}`;
    if (per <= P.lowPerception && step < 3) { step++; why += `, Perception ${per} (low: one band toward hallucination)`; }
    const b = BANDS[step]; return { band: b, real: b !== "HALLUCINATED", why };
  }
  *witness() {
    const sc = this.scene = this.makeScene(), picks = new Map();
    for (const r of this.players) {
      const pb = this.predictBand(r.altered, this.per(r)), stance = sc.who ? (r.ledger[sc.who]?.stance || 0) : 0;
      const opts = [{ id: "witness", key: "1", label: "GO IN AND WATCH", help: `You'll write it ${pb}: ${BAND_HELP[pb.split(" ")[0]]}. +1 EXP. Names nobody.`, enter: true }];
      if (sc.who) opts.push({ id: "source", key: "2", label: `GO IN AND TALK TO ${sc.who}`, tone: "risk", help: `+2 EXP. Puts them in the piece by name: true → a SOURCE (helps later); false → a GRUDGE (bites).${stance ? ` Right now: ${stance > 0 ? "a source" : "a grudge"}.` : ""}` });
      opts.push({ id: "motel", key: sc.who ? "3" : "2", label: "STAY IN THE MOTEL AND MAKE IT UP", tone: "bad", help: "A MADE UP piece about someone real (a grudge). No EXP. Perception −1." });
      const other = this.two ? this.players.find(x => x !== r) : null, op = other && picks.get(other);
      const pick = yield this.ask("witness", r, { title: `${this.two ? r.name.toUpperCase() + " — " : ""}WITNESS — ${sc.where}${sc.tag ? ` · ${sc.tag}` : ""}`,
        prompt: `${sc.text}${sc.whoText ? " " + sc.whoText : ""} You are ${imWord(r.altered).toLowerCase()}, Perception ${this.per(r)}.${op ? ` ${other.name} ${op === "motel" ? "stayed in the motel" : "went in"}.` : ""}${this.two ? " Same scene, same band (both GOLDEN or both hallucinating) = FOLIE À DEUX: +2 EXP each." : ""} You write a piece either way.`,
        options: opts, ctx: { scene: sc } });
      picks.set(r, pick); this.emit({ t: "witness", who: r.id, pick, scene: { ...sc } });
    }
    const pieces = new Map();
    for (const r of this.players) {
      const pick = picks.get(r);
      if (pick === "motel") { r.fabricated++; this.fire("motel"); pieces.set(r, this.writePiece(r, false)); this.add(r, "perception", -1, "you made it up"); continue; }
      pieces.set(r, this.writePiece(r, true, pick === "source"));
      this.addRep(r, "exp", pick === "source" ? 2 : 1, pick === "source" ? `you talked to ${sc.who}` : "you were there");
      this.bringUp(r, "local");
      if (MAP.N[this.at].name === "Ghost Diner") this.add(r, "buzz", -1, "Buzz Bleed: a booth, until the noise drains out");
    }
    if (this.two) {   // FOLIE À DEUX [C]: they influence each other's reality
      const [a, b] = this.players, pa = pieces.get(a), pb = pieces.get(b);
      if (picks.get(a) !== "motel" && picks.get(b) !== "motel" && pa.band === pb.band && (pa.band === "GOLDEN" || pa.band === "HALLUCINATED")) {
        this.fire("folie"); pa.folie = pb.folie = true;
        this.say(`FOLIE À DEUX — you both saw it ${pa.band}. The truth is unstable when shared.`, "big"); this.emit({ t: "folie", band: pa.band });
        for (const r of this.players) this.addRep(r, "exp", FOLIE.exp, "folie à deux");
      }
    }
  }
  writePiece(r, witnessed, named = false) {
    const sc = this.scene || (this.scene = this.makeScene()), q = this.bandFor(r, witnessed);
    const factText = witnessed ? (named && sc.who ? `${sc.who}, on the record: ${sc.fact}` : sc.fact) : null;
    const who = named && sc.who ? sc.who : q.real ? null : this.d.choice(this.people(r));
    const headline = fill(this.d.choice(PIECE[q.band]), { fact: factText, who: who || "someone", where: sc.where, doing: this.d.choice(LIES.doing) });
    const p = { headline, ...q, by: r.id, round: this.turn, where: sc.where, whereId: this.at, who, named: !!(named && sc.who), fact: factText, factBase: witnessed ? sc.fact : null, assignment: null, refuted: false, checked: q.real, contested: false, points: 0 };
    r.paper.push(p); r.piece = p; this.fire("piece:" + q.band);
    this.emit({ t: "piece", who: r.id, piece: { ...p } });
    this.say(`${this.two ? r.name + "'S" : "YOUR"} PIECE — ${q.band} because ${q.why}: "${headline}"`, "piece");
    if (who) this.inPrint(r, who, p);
    if (!q.real) { const l = { kind: q.band === "MADE UP" ? "made" : "hallu", who, whereId: this.at, where: sc.where, claim: headline, round: this.turn, called: 0 }; r.lies.push(l); p.lie = l; if (!r.exposed && r.lies.filter(x => x.kind !== "told").length >= LIES.exposeAt) this.expose(r); }
    return p;
  }
  inPrint(r, who, p) {   // the people ledger [P Q-G4c]
    const l = r.ledger[who] || (r.ledger[who] = { stance: 0, real: 0, false: 0, last: null, round: 0 });
    const was = l.stance;
    if (p.real) { l.real++; l.stance = Math.min(2, l.stance + 1); } else { l.false++; l.stance = Math.max(-2, l.stance - 1); }
    l.last = p.headline; l.round = this.turn;
    if (l.stance !== was) this.emit({ t: "ledger", who: r.id, person: who, from: was, to: l.stance, real: p.real });
    this.say(p.real ? `${who} is in print, accurately. They'll remember that.` : `${who} is in print, and none of it happened. They'll remember that too.`, p.real ? "good" : "bad");
  }
  expose(r) {
    const n = r.lies.filter(x => x.kind !== "told").length;
    r.exposed = { round: this.turn, headline: `${r.name.toUpperCase()} FILED ${n} STORIES THAT DIDN'T HAPPEN. WE CHECKED.` };
    this.fire("exposed"); this.say(`${LIES.otherPaper} RUNS A FRONT PAGE ABOUT ${r.name.toUpperCase()}: "${r.exposed.headline}"`, "big");
    this.emit({ t: "exposed", who: r.id, headline: r.exposed.headline }); this.add(r, "buzz", LIES.exposeBuzz, "you are the story now");
  }
  bringUp(r, kind, who = null) {   // quotes (flavour) + the BITE / TIP (the ledger) [P Q-G4c]
    const open = r.lies.filter(l => l.called < LIES.maxCalls && l.round < this.turn);
    let l = null, key = null, speaker = who, mod = 0; const led = who && r.ledger[who];
    if (kind === "meet" || kind === "cop") {
      l = open.find(x => x.who === who);
      if (l) key = l.kind === "told" ? "toldOn" : kind === "cop" ? "cop" : "aboutYou";
      else if (led && led.stance > 0 && led.round < this.turn) key = kind === "cop" ? "copSource" : "source";
      else if (kind === "cop") { const any = open.filter(x => x.kind !== "told"); if (any.length && this.d.random() < 0.5) { l = any[any.length - 1]; key = "copAny"; } }
      if (!key && r.exposed && this.d.random() < 0.5) key = "exposed";
    } else if (kind === "local") { l = open.find(x => x.kind !== "told" && x.whereId === this.at); if (l) { key = "local"; speaker = null; } }
    else if (kind === "editor") { l = who && who.called < LIES.maxCalls ? who : null; if (l) { key = "editor"; speaker = "THE EDITOR"; } }
    if (key) {
      const line = fill(this.d.choice(LIES.back[key]), { who: speaker, about: l?.who, claim: l?.claim || led?.last, where: l?.where, round: l?.round ?? led?.round, paper: LIES.otherPaper });
      if (l) { l.called++; r.callbacks[l.kind === "told" ? "told" : "filed"]++; } else if (key === "exposed") r.callbacks.exposed++; else r.callbacks.source++;
      this.fire("callback"); this.say(`↩ ${line}`, "callback"); this.emit({ t: "callback", who: r.id, key, speaker, line });
    }
    if ((kind === "meet" || kind === "cop") && led && led.stance !== 0 && !this.bit.has(r.id) && led.round < this.turn) {
      this.bit.add(r.id);
      if (led.stance < 0) { this.fire("bite"); if (kind === "cop") { mod = -1; this.say(`${who} holds a grudge about what ${r.name} wrote: −1 on this stop.`, "bad"); } else { this.say(`${who} tells everyone what ${r.name} wrote about them.`, "bad"); this.add(r, "trust", -1, `${who}'s grudge`); } this.emit({ t: "bite", who: r.id, person: who }); }
      else { this.fire("tip"); if (kind === "cop") { mod = 1; this.say(`${who} read ${r.name}'s piece. It was accurate: +1 on this stop.`, "good"); } else { this.say(`${who} is a source now. A tip:`, "good"); this.addRep(r, "exp", 1, `${who}'s tip`); } this.emit({ t: "tip", who: r.id, person: who }); }
    }
    return mod;
  }

  // ---- 4. THE RECORD: file (THE STORY ROLL), fake it, the Through-Line, the Press Pass, or hold ----
  dueStatus(t) { return this.turn <= t.due ? "ON TIME" : this.turn <= t.due + P.grace ? "A WEEK LATE" : "MISSED"; }
  recordOptions(r) {
    const o = [], p = r.piece, D = DESKS[r.desk], can = this.two && CHARS[r.id].abilities.map(a => a.id);
    const pb = p ? ` · carries your ${p.band} piece (${BAND_MOD[p.band][0] >= 0 ? "+" : ""}${BAND_MOD[p.band][0]} READABLE, ${BAND_MOD[p.band][1] >= 0 ? "+" : ""}${BAND_MOD[p.band][1]} UNIQUE)` : "";
    if (this.efDue) o.push({ kind: "ef", id: "ef", label: "EMERGENCY FILING (the Editor demands it)", help: `$1, d6 ${p && p.real ? "+1 (your piece is real) " : ""}≥ 4. Pass: Buzz to 0, the Spiral freezes a round. Fail or ignore: −2 REP, +2 Buzz`, tone: "risk" });
    if (!r.through && this.S.far.includes(this.at)) o.push({ kind: "through", id: "through", label: `FILE THE THROUGH-LINE ${THROUGH_LINE}`, tone: "good", help: `THE STORY ROLL, +${P.throughBonus} REP, and the game ends this round${pb}` });
    for (const t of r.todo) {
      const st = this.dueStatus(t);
      if (t.where === this.at) o.push({ kind: "file", id: "file:" + t.id, label: `FILE "${t.text}" — ${st}`, tone: "good", help: `THE STORY ROLL → ${D.wR > 1 ? "2×" : ""}READABLE + ${D.wU > 1 ? "2×" : ""}UNIQUE${st === "ON TIME" ? ` + ${D.onTime ?? 3} (on time)` : D.late === "half" ? " (a week late: half)" : " (a week late)"}; paid $${D.pay}+${pb}` });
      else o.push({ kind: "fake", id: "fake:" + t.id, label: `FAKE IT: file "${t.text}" from here — ${st}`, tone: "bad", help: `not from ${placeName(t.where)}: UNIQUE −2, +1 Buzz, Perception −1; still the story roll${pb}` });
    }
    if (can && can.includes("deadline") && !r.used.deadline && r.todo.length) o.push({ kind: "deadline", id: "deadline", label: `DEADLINE DEMON: file "${r.todo[0].text}" from anywhere, ON TIME`, help: "once per game (2P ability)" });
    if (can && can.includes("refile") && !r.used.refile && r.missed.length) o.push({ kind: "refile", id: "refile", label: `THE SPIRAL WITNESS: refile "${r.missed[r.missed.length - 1].text}"`, help: "Can refile any failed Assignment once per game (2P ability): the story roll, A WEEK LATE" });
    if (!r.used.pressPass && r.buzz >= 2) o.push({ kind: "pass", id: "pass", label: "THE PRESS PASS: tell one total lie", help: `Once per game. If they buy it: Buzz ${r.buzz} → 0.`, tone: "risk" });
    o.push({ kind: "hold", id: "hold", key: "0", label: "HOLD — file nothing", help: `your piece runs on the wire as a dispatch (no byline)${this.efDue ? " · you IGNORE the Emergency Filing (−2 REP, +2 Buzz)" : ""}`, enter: !o.some(x => x.kind === "file" || x.kind === "through"), tone: this.efDue ? "bad" : "" });
    const g = o.find(x => x.kind === "through" || x.kind === "file"); if (g && !o.some(x => x.enter)) g.enter = true;
    return o;
  }
  *record(r) {
    const opts = this.recordOptions(r), p = r.piece;
    const pick = yield this.ask("record", r, { title: `${this.two ? r.name.toUpperCase() + " — " : ""}THE RECORD — file a story, or hold it`,
      prompt: `${r.desk}: ${DESKS[r.desk].text}.${p ? ` This turn's piece: "${p.headline}" — ${p.band}.` : ""}`, options: opts, ctx: { piece: p ? { ...p } : null } });
    const o = opts.find(x => x.id === pick);
    if (this.efDue && (!o || o.kind !== "ef")) { this.say(`${r.name} ignores the Emergency Filing.`); this.efResolve(r, false); }
    if (!o || o.kind === "hold") { this.say(`${this.two ? r.name + " holds" : "You hold"} it. The piece runs as a dispatch.`); this.emit({ t: "hold", who: r.id }); return; }
    if (o.kind === "ef") { if (!this.pay(r, 1, "the Emergency Filing")) return this.efResolve(r, false); const d = this.d.d6() + (p && p.real ? 1 : 0); this.say(`EMERGENCY FILING: d6 ${d} vs 4`); return this.efResolve(r, d >= 4); }
    if (o.kind === "pass") { if (yield* this.pressPass(r, "to clear the noise")) this.add(r, "buzz", -r.buzz, "Erase all Buzz"); return; }
    if (o.kind === "through") { r.through = true; yield* this.storyRoll(r, { text: THROUGH_LINE, through: true }, "ON TIME", 0); this.addRep(r, "bonus", P.throughBonus, "THE THROUGH-LINE RUNS"); return; }
    if (o.kind === "refile") { r.used.refile = true; this.fire("ability"); const m = r.missed.pop(); r.filed.push(m); return yield* this.storyRoll(r, m, "A WEEK LATE", 0); }
    const t = r.todo.find(x => o.kind === "deadline" ? x === r.todo[0] : "file:" + x.id === o.id || "fake:" + x.id === o.id);
    if (o.kind === "deadline") { r.used.deadline = true; this.fire("ability"); }
    r.todo.splice(r.todo.indexOf(t), 1); r.filed.push(t);
    if (o.kind === "fake") { r.fabricated++; this.fire("fakeFile"); this.add(r, "buzz", 1, "a filing from the wrong place"); this.add(r, "perception", -1); }
    if (/surveillance/i.test(t.text) && this.npcs.some(n => n.name === "THE ATTORNEY GENERAL" && !n.gone)) { this.say("THE ATTORNEY GENERAL reads it. +1 Buzz (the word 'surveillance')."); this.add(r, "buzz", 1, "the word 'surveillance'"); }   // [C] trigger, [P] effect
    yield* this.storyRoll(r, t, o.kind === "deadline" ? "ON TIME" : this.dueStatus(t), o.kind === "fake" ? -2 : 0);
  }
  // THE STORY ROLL [J "you will roll points to make your story readable, unique and either on time, a week late, the event
  // roll where it makes the backpages on a chance roll"]. Shape [P Q-SR1/2]: roll two dice; YOU choose which die is READABLE
  // and which is UNIQUE; the piece's band adds its modifiers; your desk weighs them; ON TIME +3; A WEEK LATE (half, for
  // NEWS); then the EVENT ROLL: d6 = 6 → THE BACK PAGES (−3 byline, +3 EXP: buried, but the weirdos find it) [P Q-SR2].
  *storyRoll(r, t, timely, uMod) {
    const p = r.piece || this.writePiece(r, false), D = DESKS[r.desk], [mR, mU] = BAND_MOD[p.band];
    let a = this.d.d6(), b = this.d.d6();
    const can = this.two && CHARS[r.id].abilities.map(x => x.id);
    if (can && can.includes("eye") && p.band === "GOLDEN" && Math.min(a, b) <= 3) { const lo = a <= b ? "a" : "b", nv = this.d.d6(); this.say(`KEEN EYE: ${r.name} rerolls the ${lo === "a" ? a : b} → ${nv}.`); if (lo === "a") a = nv; else b = nv; this.fire("ability"); }
    const sober = can && can.includes("sober") && r.altered === 0 ? 1 : 0;
    const score = (R, U) => { const rr = Math.max(0, R + mR + sober), uu = Math.max(0, U + mU + uMod); let pts = D.wR * rr + D.wU * uu + (timely === "ON TIME" ? (D.onTime ?? 3) : 0) + (D.trueBonus && p.real ? D.trueBonus : 0); if (timely === "A WEEK LATE" && D.late === "half") pts = Math.floor(pts / 2); return { rr, uu, pts }; };
    const A = score(a, b), B = score(b, a);
    const opt = (id, R, U, s, label) => ({ id, label: `${label}: READABLE ${R}→${s.rr} · UNIQUE ${U}→${s.uu}`, help: `${s.pts} JOBS DONE points${timely !== "ON TIME" ? ` (${timely})` : ` (incl. +${D.onTime ?? 3} ON TIME)`}` });
    const opts = a === b ? [opt("ab", a, b, A, "THE DICE")] : [opt("ab", a, b, A, a > b ? "PLAY IT STRAIGHT" : "GO WEIRD"), opt("ba", b, a, B, b > a ? "PLAY IT STRAIGHT" : "GO WEIRD")];
    opts.sort((x, y) => (y.label.startsWith("PLAY") ? 1 : 0) - (x.label.startsWith("PLAY") ? 1 : 0));
    const best = (A.pts >= B.pts ? "ab" : "ba"); for (const x of opts) if (x.id === best) x.enter = true; if (!opts.some(x => x.enter)) opts[0].enter = true;
    const pick = yield this.ask("story", r, { title: `${this.two ? r.name.toUpperCase() + " — " : ""}THE STORY ROLL — "${t.text}"`, prompt: `You rolled ${a} and ${b}. Which die makes it READABLE, which makes it UNIQUE? Your ${p.band} piece adds ${mR >= 0 ? "+" : ""}${mR} READABLE / ${mU >= 0 ? "+" : ""}${mU} UNIQUE${uMod ? `, faking it ${uMod} UNIQUE` : ""}${sober ? ", STONE-COLD SOURCE +1 READABLE" : ""}. ${r.desk} counts ${D.wR > 1 ? "READABLE double" : D.wU > 1 ? "UNIQUE double" : "both the same"}. ${timely}.`,
      options: opts, ctx: { dice: [a, b], piece: { ...p }, timely } });
    const s = pick === "ba" ? B : A;
    const ev = this.d.d6(), back = ev >= P.backPageOn;
    let pts = s.pts; if (back) { pts = Math.max(0, pts - 3); this.fire("backPages"); }
    p.assignment = t.text; p.readable = s.rr; p.unique = s.uu; p.timely = timely; p.backPages = back; p.points = pts; if (t.through) p.lead = true;
    this.addRep(r, "byline", pts, `"${t.text}" — READABLE ${s.rr}, UNIQUE ${s.uu}, ${timely}`);
    this.say(`THE EVENT ROLL: d6 ${ev}${back ? " — THE BACK PAGES. Buried between the bowling scores and the horoscopes. The weirdos find it." : " — it runs where it should."}`, back ? "big" : "");
    if (back) this.addRep(r, "exp", 3, "the back pages: a cult following");
    const paid = D.pay + Math.floor(pts / 3); this.add(r, "cash", paid, "the paycheck");
    this.fire("file"); this.emit({ t: "file", who: r.id, what: t.text, readable: s.rr, unique: s.uu, timely, backPages: back, points: pts, paid, through: !!t.through, piece: { ...p } });
  }
  efResolve(r, ok) {
    this.efDue = false; this.fire(ok ? "efPass" : "efFail"); this.emit({ t: "ef", who: r.id, ok });
    if (ok) { this.say("EMERGENCY FILING: Reset Buzz to 0 + gain 1 permanent Juice + freeze Collapse for 1 round"); this.add(r, "buzz", -r.buzz, "Reset Buzz to 0"); this.freeze = 1; return; }   // [C JE1B] (Juice → the freeze + Buzz only [P])
    this.say("EMERGENCY FILING FAILED: Lose 2 REP + flip 1 Clean Asset + gain 2 Buzz"); this.addRep(r, "bonus", -2, "the failed Emergency Filing"); this.add(r, "buzz", 2);   // [C JE1B]
  }

  // ---- 5. ADVANCE COLLAPSE ----
  *advance() {
    for (const r of this.players) for (const t of r.todo.filter(t => this.turn >= t.due + P.grace)) {   // [C] "Missed: +1 Buzz, roll Collapse Pressure" — the last chance was this round (A WEEK LATE)
      r.todo.splice(r.todo.indexOf(t), 1); r.missed.push(t); this.fire("missed");
      this.say(`${r.name} MISSED: "${t.text}".`, "bad"); this.emit({ t: "missed", who: r.id, what: t.text });
      this.add(r, "buzz", 1, "Missed"); yield* this.pressure("a missed deadline"); this.editorVisit(r, "a missed deadline");
    }
    yield* this.pressure("the turn");
    if (this.spiralThisRound === 0 && this.freeze <= 0 && this.sinceSpiral >= P.clockEvery) { this.fire("clock"); this.say(`THE DEADLINE CLOCK: ${P.clockEvery} rounds without a turn. The Spiral turns anyway.`); yield* this.spiral(1, "the deadline clock"); }
    if (this.freeze > 0) this.freeze--;
    if (this.turn % P.editorEvery === 0) for (const r of this.players) this.editorVisit(r, "every 3 turns");
    this.driftNPCs(); this.movePolice();
    if (this.police.some(p => p.at === this.at && p.cool <= 0)) yield* this.stopCheck();
  }
  editorVisit(r, why) {
    const q = r.paper.find(e => !e.checked && e.contested) || r.paper.find(e => !e.checked);
    if (q) {
      q.checked = true; this.fire("editorCheck");
      if (this.collapse >= 7 && q.band === "HALLUCINATED") this.say(`THE EDITOR CHECKS "${q.headline}" — BLACKOUT: All hallucinations are canon. It stands.`);
      else { const d = this.d.d6(), bar = (q.band === "HALLUCINATED" ? 3 : 2) + (q.contested ? 1 : 0);
        if (d <= bar && !(r.id === "MARLA" && this.two && !r.used.truth && (r.used.truth = true))) {
          q.refuted = true; this.fire("refuted"); const lost = Math.min(q.points, this.rep(r)); this.say(`THE EDITOR CHECKS ${r.name}'s "${q.headline}" — REFUTED. Retraction on page one.`, "bad");
          this.addRep(r, "byline", -(lost || 1), "refuted"); this.add(r, "trust", -1, "the retraction"); this.emit({ t: "refuted", who: r.id, headline: q.headline });
          const fc = this.two && this.players.find(x => x !== r && x.id === "MARLA"); if (fc) this.addRep(fc, "exp", 2, "THE FACT CHECK");
        } else this.say(`THE EDITOR CHECKS ${r.name}'s "${q.headline}" — it holds.`); }
      if (q.lie) this.bringUp(r, "editor", q.lie);
    }
    this.issue(r, why);
  }

  // ---- THE NIGHT: separate beds, the motel, the rider drains the stash [J] ----
  *night() {
    this.emit({ t: "overnight", at: this.at, beds: 2, rule: "SEPARATE BEDS" });
    this.say(this.d.choice(SEPARATE_BEDS), "beds"); this.fire("beds");
    const free = this.freeBeds; this.freeBeds = false;
    for (const r of this.reps) {
      if (r.npc) continue;   // [P Q-M5] 1P: the rider's bed is the paper's; what she costs you is the stash
      const payer = r;
      if (free) continue;
      if (!this.pay(payer, P.bed, r.npc ? `${r.name}'s bed` : "your bed")) { this.say(`${r.name} sleeps in the car.`, "bad"); if (!r.npc) this.add(r, "perception", -1, "a night in the car"); }
    }
    if (!this.two) this.riderNight(this.reps[1], this.reps[0]);
    for (const r of this.players) {
      if (r.cash <= 0 && !r.used.collect) {
        const a = yield this.ask("collect", r, { title: `${this.two ? r.name.toUpperCase() + " — " : ""}BROKE`, prompt: `$0. Two nights broke and you're STRANDED. The desk will take one collect call per reporter, per trip.`,
          options: [{ id: "yes", key: "y", label: "CALL THE DESK COLLECT", help: `+$${P.collect.cash}, −${P.collect.rep} REP (the Editor's voice). Once per game.`, enter: true, tone: "risk" }, { id: "no", key: "n", label: "tough it out", help: `broke night ${r.brokeNights + 1} of ${P.brokeNights}` }] });
        if (a === "yes") { r.used.collect = true; this.fire("collect"); this.say(`THE EDITOR, collect: ${EDITOR_VOICE}`); this.add(r, "cash", P.collect.cash, "the desk wires an advance"); this.addRep(r, "bonus", -P.collect.rep, "a collect call to the desk"); }
      }
      if (r.cash <= 0) { r.brokeNights++; this.fire("brokeNight"); this.say(`${r.name} is BROKE (${r.brokeNights}/${P.brokeNights}).`, "bad"); this.emit({ t: "broke", who: r.id, nights: r.brokeNights }); }
      else r.brokeNights = 0;
    }
  }
  riderNight(n, you) {   // [J] "they will drink, partake and gamble only, draining your stash" — the 1P rider. Odds [P Q-M4]
    const d = this.d.d6();
    if (you.hid && d <= 4) { this.say(`${n.name} looks for the stash. It's hidden. ${pronounOf(n.id).He} sulks.`); this.fire("riderFoiled"); n.altered = Math.max(0, n.altered - 1); this.emit({ t: "rider", who: n.id, act: "foiled" }); return; }
    if (d <= 2) { n.altered = Math.min(3, n.altered + 1); if (you.stash > 0) this.add(you, "stash", -1, `${n.name} drinks your stash`); else this.pay(you, Math.min(1, you.cash), `${n.name} buys a bottle on your tab`); this.say(`${n.name} drinks. ${IM_WORDS[n.altered]}`); this.emit({ t: "rider", who: n.id, act: "drink" }); }
    else if (d <= 4) { n.altered = Math.min(3, n.altered + 2); const take = Math.min(2, you.stash); if (take) this.add(you, "stash", -take, `${n.name} partakes`); if (!take) this.pay(you, Math.min(1, you.cash), `${n.name} partakes on your tab`); this.say(`${n.name} partakes. ${IM_WORDS[n.altered]}`); this.emit({ t: "rider", who: n.id, act: "partake" }); }
    else { const stake = Math.min(1, you.cash); this.say(`${n.name} takes $${stake} of yours to a card game.`); if (stake) this.add(you, "cash", -stake, `${n.name} gambles`); if (d === 6 && stake) { this.add(you, "cash", stake + 1, `${n.name} wins, and splits it`); } this.emit({ t: "rider", who: n.id, act: "gamble", won: d === 6 }); }
    this.fire("riderDrain");
    const last = this.events[this.events.length - 1], tab = last.act === "drink" ? P.riderExp.drink : last.act === "partake" ? P.riderExp.partake : last.act === "gamble" ? (last.won ? P.riderExp.win : P.riderExp.gamble) : 0;
    if (tab) { n.exp += tab; this.say(`${n.name}'s tab of EXPERIENCES +${tab} (now ${n.exp}; yours ${you.exp}). Out-do ${pronounOf(n.id).him} or ${pronounOf(n.id).he} has the better trip.`); this.emit({ t: "riderExp", who: n.id, n: tab, total: n.exp, yours: you.exp }); }
    if (n.altered >= 3 && this.d.random() < 0.5) { this.wobble = 1; this.say(`${n.name} grabs the wheel in the night. Tomorrow starts crooked.`); }
    if (this.d.random() < 0.4 && n.altered > 0) n.altered--;
  }

  // ---- endings ----
  *checkEnd() {
    if (this.ended) return;
    for (const r of this.players) {
      if (r.out) continue;
      if (r.buzz >= P.buzzMax && !(yield* this.lastChance(r, "BUZZ", () => { r.buzz = 0; }))) r.out = "BURNED";
      else if (r.brokeNights >= P.brokeNights) r.out = "STRANDED";
      else if (this.stuckRun >= P.stuckOut) r.out = "STUCK";
    }
    if (this.collapse >= P.throughLineBy && !(this.players.some(r => !r.out) && (yield* this.lastChance(this.players.find(r => !r.out && !r.used.pressPass) || null, "THE SPIRAL", () => { this.collapse = P.throughLineBy - 1; }))))
      for (const r of this.players) if (!r.out) r.out = "VANISHED";
    if (this.players.some(r => r.out)) return this.finish();
  }
  *lastChance(r, why, undo) {
    if (!r || r.used.pressPass) return false;
    const a = yield this.ask("lastchance", r, { title: `LAST CHANCE — ${why}`, prompt: "Use THE PRESS PASS to re-enter play after collapse? One lie, said out loud. If nobody buys it, it's over.",
      options: [{ id: "yes", key: "y", label: "THE PRESS PASS", help: "Re-enter play after collapse", tone: "risk", enter: true }, { id: "no", key: "n", label: "let it end", help: "" }] });
    if (a !== "yes") return false;
    if (yield* this.pressPass(r, why)) { undo(); this.say("Re-enter play after collapse.", "big"); this.fire("reenter"); return true; }
    return false;
  }
  finish() {   // the VERDICT (charter G9): one winner, everyone else graded
    for (const r of this.players) {
      if (r.through) {
        r.perfectG = r.paper.length >= PERFECT_G.minPieces && r.paper.every(p => p.band === "GOLDEN");
        if (r.perfectG) { this.fire("perfectG"); this.addRep(r, "bonus", PERFECT_G.bonus, "PERFECT G — every piece the real thing, slightly bent"); }
        r.out = this.rep(r) >= P.grades.front ? "FRONT" : this.rep(r) >= P.grades.filed ? "FILED" : "BURIED";
        const n = !this.two && this.reps[1];   // 1P [J "you must out do them via experiences"]: lose the experiences race and you drop a grade [P Q1401]
        if (n && n.exp > r.exp && r.out !== "BURIED") { const was = r.out; r.out = r.out === "FRONT" ? "FILED" : "BURIED"; this.fire("outdone"); this.say(`${n.name} HAD THE BETTER TRIP: ${pronounOf(n.id).his} EXPERIENCES ${n.exp} beat your ${r.exp}. ${was} → ${r.out}.`, "bad"); this.emit({ t: "outdone", who: n.id, theirs: n.exp, yours: r.exp, from: was, to: r.out }); }
        else if (n) { this.fire("outdid"); this.say(`You out-did ${n.name}: EXPERIENCES ${r.exp} to ${n.exp}.`, "good"); }
      } else if (!r.out) r.out = "VANISHED";
    }
    if (this.reps[1].npc) this.reps[1].out = "RIDER";
    if (this.two) {
      const alive = this.players.filter(r => !["STRANDED", "BURNED", "STUCK"].includes(r.out));
      const pool = alive.length ? alive : this.players;
      const best = pool.slice().sort((a, b) => (this.rep(b) + (b.through ? 0.5 : 0)) - (this.rep(a) + (a.through ? 0.5 : 0)))[0];
      this.winner = best.idx;
      this.verdict = this.players.map(r => `${r.name}: ${r.out} · REP ${this.rep(r)} (jobs done ${r.byline}, experiences ${r.exp}${r.bonus ? `, bonus ${r.bonus}` : ""})`).join(" — ");
      this.say(`THE VERDICT: ${best.name} out-does ${this.players.find(r => r !== best).name}. ${this.verdict}`, "big");
    } else this.verdict = `${this.reps[0].out} · REP ${this.rep(this.reps[0])}`;
    this.ended = this.reps[0].out; this.fire("end:" + this.reps[0].out);
    for (const r of this.players) this.say(`${this.two ? r.name + ": " : ""}${ENDINGS[r.out]}`, "big");
  }

  // ---- THE WIRE ----
  *wireOut() {
    const items = [];
    for (const r of this.players) if (r.exposed && r.exposed.round === this.turn) items.push({ paper: LIES.otherPaper, text: r.exposed.headline, about: r.id });
    const away = this.shuffle(this.npcs.filter(n => !n.gone && n.at !== this.at)).slice(0, 2);
    for (const n of away) items.push({ paper: WIRE.papers[routeOf(n.at)] || WIRE.papers.EAST, text: fill(this.d.choice(WIRE.npc[n.im]), { who: n.name, where: placeName(n.at) }) });
    const cop = this.police.find(u => u.at !== this.at && this.d.random() < 0.4);
    if (cop) items.push({ paper: WIRE.papers[routeOf(cop.at)] || WIRE.papers.EAST, text: fill(this.d.choice(WIRE.cop), { who: cop.name, where: placeName(cop.at) }) });
    for (const r of this.players) {
      const old = r.lies.filter(l => l.kind !== "told" && l.called < LIES.maxCalls && l.round < this.turn);
      if (old.length && this.d.random() < 0.35) { const l = this.d.choice(old); l.called++; r.callbacks.filed++; this.fire("denial"); const p = r.paper.find(x => x.lie === l); if (p && !p.refuted) p.contested = true;
        items.push({ paper: WIRE.papers[routeOf(l.whereId)] || WIRE.papers.EAST, text: fill(this.d.choice(WIRE.denial), { who: l.who, claim: l.claim, where: l.where }), callback: r.id, contested: !!p }); }
      const tn = r.paper.filter(p => p.real && p.named && p.round < this.turn && !p.confirmed);
      if (tn.length && this.d.random() < 0.35) { const p = this.d.choice(tn); p.confirmed = true; this.fire("confirm"); items.push({ paper: WIRE.papers[routeOf(p.whereId)] || WIRE.papers.EAST, text: fill(this.d.choice(WIRE.confirm), { who: p.who, claim: p.headline }), confirm: r.id }); }
      if (r.piece) items.push({ paper: r.piece.backPages ? "THE RECORD · THE BACK PAGES" : WIRE.own, text: r.piece.backPages ? fill(this.d.choice(WIRE.backPage), { claim: r.piece.headline }) : r.piece.headline, own: r.id, by: r.name, band: r.piece.band, filed: r.piece.assignment, points: r.piece.points });
    }
    this.wires++; this.lastWire = { round: this.turn, items };
    for (const it of items) this.say(`WIRE · ${it.paper}: ${it.text}${it.own ? ` [${it.by}, ${it.band}]` : ""}`);
    this.emit({ t: "wire", round: this.turn, items });
    yield this.ask("wire", this.players[0], { title: `THE WIRE — round ${this.turn}: what the papers ran`, prompt: this.ended ? "The last edition." : "Read it. Then the next round.",
      options: [{ id: "next", key: "Enter", label: this.ended ? "the last page" : "next round", help: "", enter: true }], ctx: { round: this.turn, items } });
  }
}
export function createGame(opts) { return new PressPass(opts); }

// ================================================================================================================
// THE BOT — plays any seat through the same seam (charter E6). Styles: mixed, careful, chaser, party, liar, idle.
export const BOT_STYLES = { mixed: {}, careful: { party: 0, witness: 1, source: 0, gamble: 0 }, chaser: { chase: true, source: 0.5 }, party: { party: 0.8, fake: 0.5, gamble: 0.4 }, liar: { witness: 0.2, fake: 0.7 }, idle: { idle: true, party: 0, lie: 0, gamble: 0 } };
export class Bot {
  constructor(seed, style = {}) { this.d = new Dice((seed ^ 0xa11ce) >>> 0); this.s = { party: 0.3, fake: 0.25, lie: 0.7, witness: 0.8, source: 0.3, gamble: 0.1, hide: 0.3, ...(typeof style === "string" ? BOT_STYLES[style] : style) }; }
  choose(p) {
    const d = this.d, s = this.s, has = id => p.options.some(o => o.id === id), v = p.ctx.view, me = v.reporters[v.me] || v.reporters[0];
    switch (p.kind) {
      case "travel": {
        if (s.idle) return "stay";
        const reach = t => t.dist <= (t.left + 2) * 2.5;   // can I still make it (a week late counts)?
        const due = me.todo.filter(t => t.status !== "MISSED" && reach(t) && p.options.some(o => o.to === t.where)).sort((a, b) => a.left - b.left || a.dist - b.dist)[0];
        const far = v.far[0].id, goal = due && d.random() < 0.85 ? due.where : far;
        const fast = p.options.find(o => o.id === "fast:" + goal), easy = p.options.find(o => o.id === "easy:" + goal);
        const hurry = !s.careful && ((due && due.left <= 0) || d.random() < (s.party ?? 0.3));
        return (hurry && fast ? fast : easy || fast || p.options.find(o => o.id !== "stay") || p.options[0]).id;
      }
      case "substance":
        if (has("hide") && d.random() < s.hide && me.stash > 0) return "hide";
        if (has("gamble") && me.cash >= 6 && d.random() < s.gamble) return "gamble";
        if (s.chase) return me.altered <= 1 && (me.stash > 0 || me.cash > 6) ? "drink" : "skip";
        return d.random() < s.party && (me.stash > 0 || me.cash > 5) ? d.choice(["drink", "partake"]) : "skip";
      case "witness": if (!s.chase && d.random() >= s.witness) return "motel"; return has("source") && d.random() < s.source ? "source" : "witness";
      case "record": {
        for (const k of ["through", "ef"]) if (has(k)) return k;
        const file = p.options.find(o => o.id.startsWith("file:")); if (file) return file.id;
        if (has("deadline")) return "deadline"; if (has("refile")) return "refile";
        const fake = p.options.find(o => o.id.startsWith("fake:") && /A WEEK LATE/.test(o.label));
        if (fake && d.random() < s.fake * 2) return fake.id;
        if (has("pass") && me.buzz >= 5) return "pass";
        return "hold";
      }
      case "story": return (p.options.find(o => o.enter) || p.options[0]).id;
      case "stop": return has("lie") && d.random() < 0.35 ? "lie" : "check";
      case "vouch": return me.altered <= 1 ? (d.random() < 0.6 ? "talk" : "sell") : "quiet";
      case "lie": return d.choice(p.options).id;
      case "wire": return "next";
      case "lastchance": return d.random() < s.lie ? "yes" : "no";
      case "delay": return d.random() < 0.6 ? "yes" : "no";
      case "collect": return "yes";
      case "stuck": return me.cash >= (s.party > 0.5 ? 99 : 8) ? "tow" : "wait";   // the party never pays to leave a jam
    }
    return (p.options.find(o => o.enter) || p.options[0]).id;
  }
}
export function playHeadless(opts, style = "mixed", botSeed, style2) {   // one whole game; style2 = seat 2's style in 2P
  const g = new PressPass(opts), b1 = new Bot(botSeed ?? g.seed, style), b2 = new Bot((botSeed ?? g.seed) * 7 + 3, style2 || style);
  let guard = 0;
  while (g.pending) { g.step((g.pending.seat === 2 ? b2 : b1).choose(g.pending)); if (++guard > 6000) throw new Error("runaway game " + JSON.stringify(opts)); }
  return { game: g, result: g.result() };
}
