/*
 * LA SAISON EN CHIFFRES, à la main : trois robots sur les mêmes graines. GRAINES=24 par défaut ; COL=1 donne la
 * collection et les déblocages d'un habitué ; CRAN=2 un cran d'exigences.
 */
import { lireMonde } from './lib/monde.mjs';
import { jouerUneAnnee } from './lib/robot.mjs';
import { marcheDe } from '../js/pieces.js';
import { DEBLOCAGES } from '../js/meta.js';

const N = Number(process.env.GRAINES || 24);
const monde = lireMonde();
const depart = process.env.COL ? { deb: Object.keys(DEBLOCAGES), exig: Number(process.env.CRAN || 0) } : { premiere: !!process.env.PREMIERE, exig: Number(process.env.CRAN || 0) };
const moy = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
for (const genre of (process.env.ROBOTS || 'distrait,muet,malin').split(',')) {
  const t0 = Date.now();
  const rs = Array.from({ length: N }, (_, g) => { const gros = [0, 0]; const R = jouerUneAnnee(1000 + g, monde, genre, depart, (x, a) => { if (['reprendre', 'appel'].includes(a.t) && !x.match && x.dernier) { gros[0]++; gros[1] += x.dernier.gagne ? 1 : 0; } }); R.gros = gros; return R; });
  const passes = e => rs.map(R => R.run.passes.find(p => p.etape === e)).filter(Boolean);
  const part = (e, f) => `${passes(e).filter(f).length}/${N}`;
  console.log(`${genre.padEnd(9)} printemps ${moy(passes('printemps').map(p => p.fiche[0])).toFixed(1)} V · été ${moy(passes('ete').map(p => p.fiche[0])).toFixed(1)} V · séries ${part('printemps', p => p.rang <= 6)} ${part('ete', p => p.rang <= 6)} · titres ${part('printemps', p => p.champion)} ${part('ete', p => p.champion)} · MSI ${part('msi', () => true)} (${part('msi', p => p.champion)}) · Mondial ${part('mondial', () => true)}, gagné ${part('mondial', p => p.champion)} · congédié ${rs.filter(R => R.coeurs <= 0).length}`);
  console.log(`          ❤️ perdus ${moy(rs.map(R => R.manquees)).toFixed(2)} · gros matchs ${moy(rs.map(R => R.gros[0])).toFixed(1)}, gagnés ${(100 * rs.reduce((s, R) => s + R.gros[1], 0) / Math.max(1, rs.reduce((s, R) => s + R.gros[0], 0))).toFixed(0)} % · parties ${moy(rs.map(R => R.parties)).toFixed(0)} · gestes ${moy(rs.map(R => R.log.length)).toFixed(0)} · jetons à la fin ${moy(rs.map(R => R.jetons)).toFixed(0)} · banc ${moy(rs.map(R => R.banc.length)).toFixed(1)} pièces, marches ${moy(rs.flatMap(R => R.banc.map(id => marcheDe(id, R.eff).m))).toFixed(2)} · ${((Date.now() - t0) / N).toFixed(0)} ms l'année`);
}
