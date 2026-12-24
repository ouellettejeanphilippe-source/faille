/*
 * LES TOURNOIS DE L'ANNÉE, sur la même mécanique que les séries d'un split (js/sim.js) : une ronde de rencontres, la
 * tienne partie par partie, la suivante quand elle est décidée.
 *
 *   le MSI      huit équipes, trois rondes au meilleur de cinq ;
 *   le Mondial  seize équipes. La ronde suisse d'abord : à chaque ronde, on croise une équipe à la même fiche ; trois
 *               victoires qualifient, trois défaites éliminent ; une rencontre qui qualifie ou élimine se joue au
 *               meilleur de trois, les autres en une partie. Puis quarts, demies, finale au meilleur de cinq.
 *
 * L'équipe 0 est la tienne. Pur : tout le hasard vient de la graine du tournoi.
 */
import { hasard, graineDe } from './hasard.js';
import { jouerSerie } from './sim.js';

const BO = 5;
const rencontre = (a, b, cle, bo) => ({ a, b, bo, cle, parties: [], v: [0, 0], gagnant: null });
const melanger = (xs, de) => { const t = [...xs]; for (let i = t.length - 1; i > 0; i--) { const k = Math.floor(de() * (i + 1)); [t[i], t[k]] = [t[k], t[i]]; } return t; };

/** Un tournoi neuf. `genre` : 'msi' (huit équipes) ou 'mondial' (seize). */
export function creerTournoi(genre, equipes, graine) {
  const T = { genre, equipes, graine, moteur: 2, rondes: [], champion: null, fiches: equipes.map(() => [0, 0]), suisse: genre === 'mondial' };
  suivante(T);
  return T;
}

/** Le nom d'une ronde, par son rang. */
export function nomDeRonde(T, k) {
  if (T.genre === 'mondial' && k < T.rondes.length && T.rondes[k].suisse) return `Ronde suisse ${k + 1}`;
  return { 4: 'Quarts de finale', 2: 'Demi-finales', 1: 'Finale' }[T.rondes[k].length];
}

/* La ronde qui vient : la suisse par fiche égale, puis le tableau. */
function suivante(T) {
  const k = T.rondes.length;
  const de = hasard(graineDe(T.graine, `ronde-${k}`));
  if (T.suisse) {
    const encore = T.equipes.map((_, i) => i).filter(i => T.fiches[i][0] < 3 && T.fiches[i][1] < 3);
    if (encore.length) {
      const parFiche = new Map();
      for (const i of encore) { const c = T.fiches[i].join('-'); parFiche.set(c, [...(parFiche.get(c) || []), i]); }
      const ronde = [];
      for (const [c, liste] of [...parFiche].sort()) {
        const l = melanger(liste, de);
        const decide = c.includes('2');
        for (let i = 0; i + 1 < l.length; i += 2) ronde.push(rencontre(l[i], l[i + 1], `t${k}-${ronde.length}`, decide ? 3 : 1));
      }
      ronde.suisse = true;
      T.rondes.push(ronde);
      return;
    }
    T.suisse = false;
  }
  const avant = T.rondes[k - 1];
  // Le tableau : au MSI, le tirage ; au Mondial, les huit qualifiés, les meilleures fiches contre les moins bonnes.
  let liste;
  if (!avant) liste = melanger(T.equipes.map((_, i) => i), de);
  else if (avant.suisse) {
    const q = melanger(T.equipes.map((_, i) => i).filter(i => T.fiches[i][0] === 3), de).sort((a, b) => T.fiches[a][1] - T.fiches[b][1]);
    liste = [0, 7, 3, 4, 1, 6, 2, 5].map(i => q[i]);
  } else liste = avant.map(s => s.gagnant);
  if (liste.length === 1) { T.champion = liste[0]; return; }
  const ronde = [];
  for (let i = 0; i < liste.length; i += 2) ronde.push(rencontre(liste[i], liste[i + 1], `t${k}-${i / 2}`, BO));
  T.rondes.push(ronde);
}

/** Ta rencontre à jouer, ou null (tu te reposes, ou tu n'y es plus). */
export const taRencontre = T => (T.champion !== null ? null : T.rondes[T.rondes.length - 1].find(s => (s.a === 0 || s.b === 0) && s.gagnant === null) || null);
/** Avance le tournoi : une partie de ta rencontre, les autres au complet ; puis la ronde suivante quand tout est décidé. */
export function jouerTournoi(T) {
  if (T.champion !== null) return;
  const ronde = T.rondes[T.rondes.length - 1];
  for (const s of ronde) if (s.gagnant === null) jouerSerie(T, s, s.a === 0 || s.b === 0 ? 1 : Infinity);
  if (ronde.some(s => s.gagnant === null)) return;
  if (ronde.suisse) for (const s of ronde) { T.fiches[s.gagnant][0]++; T.fiches[s.gagnant === s.a ? s.b : s.a][1]++; }
  suivante(T);
}
