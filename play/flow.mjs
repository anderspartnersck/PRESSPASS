// PRESS PASS — PLAY: the game flow, with no DOM (Joe 1130: a playable 2D build that fixes "a little hard to tell whats
// going on and do actions"). This module only WRAPS the one engine (../engine/presspass.mjs): it asks for the decision,
// keeps a cursor on the options, turns the engine's events into "what just happened" sentences, and sends the pick
// back. No rules live here. play/tools/play_check.mjs drives this module headless.
import { createGame, PressPass, PHASE_SHORT, MAP, pathTo, CHARS } from "../engine/presspass.mjs";

export const MODES = {
  EAST: { label: "ONE PLAYER — FROM NEW YORK", help: `Breeze Ganz drives west. ${CHARS.VERA.name} rides along and drains your stash.`, opts: { start: "EAST", players: 1 } },
  WEST: { label: "ONE PLAYER — FROM LOS ANGELES", help: "Breeze Ganz drives east. Same rider, the other coast.", opts: { start: "WEST", players: 1 } },
  TWO: { label: "TWO PLAYERS — ONE CAR (hot seat)", help: "Two rival reporters share the car and pass the pad. The higher REP wins.", opts: { start: "EAST", players: 2 } },
};

// one engine event -> one plain line for the "WHAT JUST HAPPENED" panel (null = not shown)
function sentence(e) {
  if (e.t === "line" && e.text) return { text: e.text, tone: e.tone || "" };
  if (e.t === "end") return { text: e.verdict || e.ending, tone: "head" };
  if (e.t === "phase") return { text: PHASE_SHORT[e.n - 1] || e.name, tone: "head" };
  return null;
}

export function newFlow(mode = "EAST", seed = 1) {
  const m = MODES[mode] || MODES.EAST;
  const opts = Object.assign({ seed }, m.opts);
  const F = { mode, opts, g: createGame(opts), cursor: 0, happened: [], log: [], over: false, result: null, steps: 0 };
  refresh(F);
  return F;
}

function whoName(F) { const p = F.g.pending; if (!p) return ""; const v = F.g.view(p.seat === 2 ? 1 : 0); return v.reporters[p.seat === 2 ? 1 : 0].name; }
// the player's own pick leads the list (the cause), then everything the engine resolved because of it (the effects)
function refresh(F, chose) {
  const ev = F.g.drain();
  const lines = (chose ? [chose] : []).concat(ev.map(sentence).filter(Boolean));
  // a phase header with nothing under it says nothing: drop headers that end the list or sit on another header
  F.happened = lines.filter((l, i) => !(l.tone === "head" && (i === lines.length - 1 || lines[i + 1].tone === "head")));
  F.log.push(...F.happened);
  if (F.log.length > 400) F.log.splice(0, F.log.length - 400);
  const p = F.g.pending;
  if (!p) { F.over = true; F.result = F.g.result(); F.cursor = 0; return; }
  const def = p.options.findIndex(o => o.enter);
  F.cursor = def >= 0 ? def : 0;
}

export const pending = F => F.g.pending;
export const options = F => (F.g.pending ? F.g.pending.options : []);
export const view = F => { const p = F.g.pending; return F.g.view(p && p.seat === 2 ? 1 : 0); };
export function move(F, d) { const n = options(F).length; if (n) F.cursor = (F.cursor + d + n) % n; }
export function hover(F, i) { if (i >= 0 && i < options(F).length) F.cursor = i; }
export function confirm(F, i = F.cursor) {
  const o = options(F)[i]; if (!o) return false;
  const who = whoName(F);
  F.g.step(o.id); F.steps++; refresh(F, { text: `${who} chose: ${o.label}.`, tone: "you" }); return true;
}
// the map preview for the option under the cursor: where it goes and the road it takes
export function preview(F) {
  const o = options(F)[F.cursor], v = view(F);
  if (!o || !o.to) return null;
  return { to: o.to, path: pathTo(v.at, o.to) || [], fast: String(o.id).startsWith("fast:") };
}
// who must act now, in one whole sentence (WHO, then the action)
export function whoActs(F) {
  const p = F.g.pending; if (!p) return "";
  const v = F.g.view(p.seat === 2 ? 1 : 0), r = v.reporters[p.seat === 2 ? 1 : 0];
  const seat = v.players === 2 ? `PLAYER ${p.seat} · ` : "";
  return `${seat}${r.name.toUpperCase()} — ${PHASE_SHORT[(p.phase || 1) - 1] || ""}`;
}
export function replayMatches(F) {
  const r = F.result; if (!r) return false;
  const g2 = PressPass.replay(F.opts, r.actions);
  return JSON.stringify(g2.result()) === JSON.stringify(r);
}
export { MAP };
