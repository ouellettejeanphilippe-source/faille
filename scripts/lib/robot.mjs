/*
 * LES ROBOTS DE LA SAISON : ils jouent par les mêmes gestes que l'écran (js/saison.js appliquerSaison), sur les mêmes
 * graines.
 *
 *   distrait   prend le premier choix, ne pose aucune affiche, joue sa main de gauche à droite ;
 *   malin      signe et choisit pour la force et pour son banc, pose ses affiches sur ce qu'il peut battre, contre
 *              l'intention, garde ses appels pour les cartes qui pèsent ;
 *   muet       le malin, qui ne joue aucune carte.
 */
import { appliquerSaison, nouvelleSaison, sceneDe, placesPour, resteDe, signablesDe, mainDuMatch, etatDeLaDemande, chanceContre, competDe, sorteDe, aMonter, REGLE } from '../../js/saison.js';
import { cleDe } from '../../js/gestion.js';
import { contratDe } from '../../js/partie.js';
import { PIECES, compteDe, marcheDe, CASES_DU_BANC } from '../../js/pieces.js';
import { HISTOIRES } from '../../js/histoires.js';
import { CARTES, INTENTIONS, intentionA, porteurDe } from '../../js/cartes.js';

const profil = (ctx, ref) => { const { split, profils } = ctx.splits.get(ref.id); return profils.joueurs.get(split.equipes.find(e => e.nom === ref.e).joueurs.find(j => j.n === ref.n && j.r === ref.r)); };
/* Ce qu'un joueur vaut pour le malin : son jeu, et ce que ses badges avancent au banc. */
const interet = (R, p) => p.valeur + 0.12 * R.banc.reduce((s, id) => s + compteDe(id, [{ badges: p.badges, ed: 0 }]), 0);

/** Le prochain geste d'un robot. */
export function geste(R, ctx, genre) {
  const malin = genre !== 'distrait';
  const x = R.file[0];
  switch (sceneDe(R)) {
    case 'quart': case 'bilan': case 'annonce': case 'classeur': return { t: 'lu' };
    case 'piece': {
      const id = malin && R.eff.length ? [...x.choix].sort((a, b) => compteDe(b, R.eff) / PIECES[b].seuils[1] - compteDe(a, R.eff) / PIECES[a].seuils[1])[0] : x.choix[0];
      if (R.banc.length < CASES_DU_BANC) return { t: 'piece', id };
      const pire = [...R.banc].sort((a, b) => marcheDe(a, R.eff).m - marcheDe(b, R.eff).m)[0];
      return marcheDe(id, R.eff).m > marcheDe(pire, R.eff).m ? { t: 'piece', id, sort: pire } : { t: 'piece', id: null };
    }
    case 'carte': return { t: 'carte', id: malin ? x.choix.find(c => porteurDe(c, R.eff)) || null : x.choix[0] };
    case 'vestiaire': {
      const s = signablesDe(R, ctx, x);
      if (!malin) return { t: 'signer', n: s[0].ref.n, r: s[0].r };
      const m = s.map(j => ({ j, v: interet(R, profil(ctx, j.ref)) })).sort((a, b) => b.v - a.v)[0];
      return m.v < 0 && R.relances > 0 ? { t: 'relancer' } : { t: 'signer', n: m.j.ref.n, r: m.j.r };
    }
    case 'offre': {
      if (!malin) return { t: 'prendre', cle: null };
      let mieux = null;
      for (const ref of x.refs) {
        const v = interet(R, profil(ctx, ref));
        const c = contratDe(ctx, ref);
        const meilleurs = R.eff.filter(y => y.r === ref.r).sort((a, b) => b.valeur - a.valeur);
        for (const p of placesPour(R, c)) {
          const qui = R.eff.find(y => cleDe(y.ref) === p.sort);
          const gain = (v - (qui ? interet(R, qui) + qui.ed * REGLE.edition : -1)) * (v > (meilleurs[0] ? interet(R, meilleurs[0]) : -9) ? 1 : 0.4);
          if (gain > 0.25 && (!mieux || gain > mieux.gain)) mieux = { gain, cle: cleDe(ref), sort: p.sort };
        }
      }
      return mieux ? { t: 'prendre', cle: mieux.cle, sort: mieux.sort } : { t: 'prendre', cle: null };
    }
    case 'histoire': { const cout = k => -(HISTOIRES[x.id].choix[k][2].jetons || 0); return { t: 'histoire', choix: cout(0) > (malin ? R.jetons - 15 : R.jetons) ? 1 : 0 }; }
    case 'marche': {
      if (!malin) return { t: 'fermer' };
      if (!x.achats.includes('piece') && R.banc.length < CASES_DU_BANC && R.jetons >= REGLE.prix.piece) return { t: 'acheter', quoi: 'piece', id: [...x.piece].sort((a, b) => compteDe(b, R.eff) - compteDe(a, R.eff))[0] };
      if (!x.achats.includes('monter') && R.jetons >= REGLE.prix.monter) { const c = aMonter(R).sort((a, b) => b.valeur - a.valeur)[0]; if (c) return { t: 'acheter', quoi: 'monter', id: cleDe(c.ref) }; }
      return { t: 'fermer' };
    }
    case 'match': {
      const M = R.match;
      if (genre === 'muet') return { t: 'reprendre' };
      const dispo = mainDuMatch(M).filter(c => !c.refus);
      if (!dispo.length) return { t: 'reprendre' };
      if (!malin) return { t: 'appel', cle: dispo[0].cle };
      const id = intentionA(M.contexte.graine, M.k, M.contexte.identite);
      const note = c => (CARTES[c].cout ? (CARTES[c].contre === id && !M.tours[M.k].some(y => CARTES[y].contre === id) ? 3 : 0) + CARTES[c].cout + (porteurDe(c, M.contexte.cinq) ? 1 : 0) : 9);
      return { t: 'appel', cle: dispo.sort((a, b) => note(b.cle) - note(a.cle))[0].cle };
    }
    default: {
      if (malin && !sorteDe(R) && !R.T && !R.L.series) {
        const Q = R.quart, i = j => { const s = R.L.journees[j].find(y => y.a === 0 || y.b === 0); return R.L.equipes[s.a === 0 ? s.b : s.a].force; };
        if (R.L.jour === Q.elite && !Q.enjeu && chanceContre(R, i(R.L.jour)) > 0.35) return { t: 'enjeu' };
        if (Q.affiches.length < REGLE.affiches + R.fx.affiche) {
          const libres = Array.from({ length: Q.fin - R.L.jour }, (_, k) => R.L.jour + k).filter(j => ![Q.rival, Q.elite, ...Q.affiches].includes(j)).sort((a, b) => i(a) - i(b));
          if (libres.length) return { t: 'affiche', jour: libres[0] };
        }
        if (!Q.pochette && R.jetons >= REGLE.prix.pochette + 20 && resteDe(R) >= 1) return { t: 'pochette' };
      }
      return { t: 'jouer' };
    }
  }
}

/** Une année entière d'un robot ; rend R. `suivre(R, a)` : appelé après chaque geste. */
export function jouerUneAnnee(graine, monde, genre, depart = {}, suivre = null) {
  const R = nouvelleSaison(graine, { ids: monde.ids, coach: ['agresseur', 'stratege', 'patient', 'assiegeant'][graine % 4], ...depart }, monde.ctx);
  for (let n = 0; n < 4000 && sceneDe(R) !== 'fin'; n++) {
    const a = geste(R, monde.ctx, genre);
    appliquerSaison(R, a, monde.ctx);
    if (suivre) suivre(R, a);
  }
  return R;
}
export { etatDeLaDemande, competDe, INTENTIONS };
