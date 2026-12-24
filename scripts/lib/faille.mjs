// De vraies équipes pour le mode coach (js/coach-sim.js), sans navigateur : check_coach.
import { equipeReelle } from '../../js/sim.js';
import { hasard, graineDe } from '../../js/hasard.js';
import { creerFaille, avancer, coacher, PAS } from '../../js/coach-sim.js';

/** Les picks d'une équipe : le plus joué de chacun, sans doublon. */
export function picksDe(cinq, pris = new Set()) {
  return Object.fromEntries(Object.entries(cinq).map(([r, j]) => { const x = j.bassin.map(b => b[0]).find(c => !pris.has(c)) || j.bassin[0][0]; pris.add(x); return [r, x]; }));
}
/** Joue une partie au complet : `coachs` : [niveau ou null, niveau ou null]. */
export function jouerFaille(monde, graine, coachs, { memes = false, max = 3600, suivre = null } = {}) {
  const de = hasard(graineDe(graine, 'equipes')), { ids, ctx } = monde;
  const tirer = () => { for (;;) { const s = ctx.splits.get(ids[Math.floor(de() * ids.length)]); const e = equipeReelle(s.split, s.split.equipes[Math.floor(de() * s.split.equipes.length)], s.profils); if (e) return e; } };
  const A = tirer(), B = memes ? A : tirer(), pris = new Set();
  const M = creerFaille([A, B], { graine, picks: memes ? [picksDe(A.cinq), picksDe(A.cinq)] : [picksDe(A.cinq, pris), picksDe(B.cinq, pris)], classes: ctx.classes });
  while (M.gagnant === null && M.t < max) { avancer(M); coachs.forEach((n, camp) => n && coacher(M, camp, n)); if (suivre) suivre(M); }
  return M;
}
export { PAS };
