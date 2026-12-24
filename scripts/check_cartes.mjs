/*
 * LE MATCH À CARTES (js/cartes.js) ET LE BANC (js/pieces.js), EN PAIRES : la même partie, le même dé, avec la carte et
 * sans elle ; ce qui change est à elle. Le témoin ne porte rien, pas même une intention.
 *
 *   le temps       ce qui est arrivé avant une carte ne change jamais : la feuille se recoupe au pas près ;
 *   vivante        chaque carte jouée à son premier arrêt vaut quelque chose, et reste sous la borne de son coût ;
 *   ★              portée, elle vaut plus que nue ;
 *   l'intention    chacune coûte des parties, et la carte qui la contre en rend ;
 *   le banc        chaque pièce au sommet vaut quelque chose ; cinq pièces ensemble restent sous leur borne.
 *
 *   node scripts/check_cartes.mjs                  (une minute, PAIRES=900)
 *   MESURE=1 node scripts/check_cartes.mjs         imprime chaque ligne
 */
import { CARTES, INTENTIONS, ARRETS, appelsDe, intentionA } from '../js/cartes.js';
import { PIECES, effetsDuBanc } from '../js/pieces.js';
import { jouerPartie } from '../js/moteur.js';
import { additionner, ROLES } from '../js/canaux.js';
import { graineDe } from '../js/hasard.js';
import { lireSplits, ligueDEssai } from './lib/vestiaires.mjs';
import { exiger, informer, verdict } from './verdict.mjs';

const N = Number(process.env.PAIRES ?? 900);
const splits = lireSplits();
exiger('des splits à lire', splits.length > 0, `${splits.length} splits`);
/* Des affiches serrées, les seules où une carte se voit : deux équipes voisines par la force, de toutes les époques. */
const duels = Array.from({ length: N }, (_, k) => {
  const L = ligueDEssai(splits, 10, 4000 + Math.floor(k / 5)), g = graineDe(k, 'cartes');
  return { a: L[(k % 5) * 2], b: L[(k % 5) * 2 + 1], g };
});
/* Un champion n'est jamais tout à fait le sien, et le cinq est un peu fatigué : comme dans la saison, le confort a de quoi se rendre. */
const USURE = { confort: Object.fromEntries(ROLES.map(r => [r, -0.25])) };
const jouer = (d, { appels = [], effets = [] } = {}) => jouerPartie(d.a, d.b, d.g, [additionner([USURE, ...effets]), USURE], appels);
const temoins = duels.map(d => jouer(d));
/* Les points de victoire (en %) que quelque chose ajoute au camp bleu, et leur erreur type. */
function ecart(faire) {
  const xs = duels.map((d, i) => (faire(d, i).gagnant === 0) - (temoins[i].gagnant === 0));
  const m = xs.reduce((s, x) => s + x, 0) / N;
  return { m: 100 * m, se: 100 * Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / N / N) };
}
const dit = x => `${x.m >= 0 ? '+' : '−'}${Math.abs(x.m).toFixed(1).replace('.', ',')} ± ${x.se.toFixed(1).replace('.', ',')}`;
const porteur = cle => [{ n: 'x', badges: CARTES[cle].metier ? [{ nom: CARTES[cle].metier, palier: 'Or' }] : [] }];
/* Les appels d'une seule carte, sans l'intention d'en face. */
const seule = (cle, k, cinq) => appelsDe(ARRETS.map((_, i) => (i === k ? [cle] : [])), { graine: 1, eux: 1, identite: null, cinq }).filter(a => a.eq === 0).map(a => ({ ...a, camp: 0 }));

/* LE TEMPS : une carte jouée à 14 minutes ne touche pas ce qui la précède. */
{
  const avant = f => JSON.stringify(f.fil.filter(x => x.t < ARRETS[2])) + JSON.stringify(f.courbe.slice(0, ARRETS[2] - 1));
  const cle = Object.keys(CARTES).find(c => CARTES[c].effet && CARTES[c].arrets.includes(2));
  const fautes = duels.slice(0, 200).filter((d, i) => avant(jouer(d, { appels: seule(cle, 2, porteur(cle)) })) !== avant(temoins[i])).length;
  exiger('ce qui est arrivé avant une carte ne change jamais', !fautes, `200 parties, ${CARTES[cle].nom} à ${ARRETS[2]} min`);
}

/* CHAQUE CARTE, portée, à son premier arrêt. */
const BORNE = cout => 4 + 5 * cout;
const mortes = [], fortes = [], lignes = [];
let nues = 0, portees = 0;
for (const [cle, C] of Object.entries(CARTES)) {
  if (!C.effet) continue;
  const k = C.arrets[0], p = ecart(d => jouer(d, { appels: seule(cle, k, porteur(cle)) }));
  lignes.push(`${C.nom} (${C.cout}, ${ARRETS[k]} min) ${dit(p)}`);
  if (p.m < 0.3 || p.m < p.se) mortes.push(`${C.nom} ${dit(p)}`);
  if (p.m - 2 * p.se > BORNE(C.cout)) fortes.push(`${C.nom} ${dit(p)}`);
  if (C.metier) { portees += p.m; nues += ecart(d => jouer(d, { appels: seule(cle, k, [{ n: 'x', badges: [] }]) })).m; }
}
if (process.env.MESURE) for (const l of lignes) informer('carte', l);
exiger('aucune carte morte', !mortes.length, mortes.join(' · ') || `${lignes.length} cartes`);
exiger('aucune carte au-dessus de la borne de son coût', !fortes.length, fortes.join(' · ') || `1 appel : ${BORNE(1)} points ; 2 : ${BORNE(2)} ; 3 : ${BORNE(3)}`);
exiger('★ : une carte portée vaut plus que nue, sur l\'ensemble', portees > 1.15 * nues, `${portees.toFixed(0)} points contre ${nues.toFixed(0)}`);

/* CHAQUE INTENTION, puis contrée. */
const faibles = [], inutiles = [];
for (const id of Object.keys(INTENTIONS)) {
  const k = INTENTIONS[id][3][0], contre = Object.keys(CARTES).find(c => CARTES[c].contre === id && CARTES[c].arrets.includes(k)) || Object.keys(CARTES).find(c => CARTES[c].contre === id);
  if (!contre) { inutiles.push(`${id} : aucune carte ne la contre`); continue; }
  const eux = w => [{ t: ARRETS[k], camp: 1, duree: (ARRETS[k + 1] ?? ARRETS[k] + 12) - ARRETS[k], effet: w }];
  // L'effet contré, tel qu'appelsDe le pèse : on le lit d'une graine où cette intention sort à cet arrêt.
  let g = 0;
  while (g < 5000 && intentionA(g, k, null) !== id) g++;
  const contree = appelsDe(ARRETS.map((_, i) => (i === k ? [contre] : [])), { graine: g, eux: 1, identite: null, cinq: porteur(contre) }).filter(a => a.t === ARRETS[k]);
  const nue = ecart(d => jouer(d, { appels: eux(INTENTIONS[id][2]) })), apres = ecart(d => jouer(d, { appels: contree.map(a => ({ ...a, camp: a.eq })) }));
  if (process.env.MESURE) informer('intention', `${id} ${dit(nue)}, contrée par ${CARTES[contre].nom} ${dit(apres)}`);
  if (nue.m > -0.3) faibles.push(`${id} ${dit(nue)}`);
  if (apres.m < nue.m + 0.5) inutiles.push(`${id} ${dit(nue)} → ${dit(apres)}`);
}
exiger('chaque intention coûte des parties', !faibles.length, faibles.join(' · ') || Object.keys(INTENTIONS).join(', '));
exiger('la contrer en rend', !inutiles.length, inutiles.join(' · ') || 'les cinq');

/* LE BANC : chaque pièce au sommet, puis cinq ensemble. */
const auSommet = ids => ids.flatMap(id => Array.from({ length: 4 }, () => ({ ed: 0, badges: [{ nom: PIECES[id].badges[0], palier: 'Platine' }] })));
const banc = ids => effetsDuBanc(ids, auSommet(ids));
const pieces = Object.keys(PIECES).map(id => [id, ecart(d => jouer(d, { effets: banc([id]) }))]);
if (process.env.MESURE) for (const [id, x] of pieces) informer('pièce', `${PIECES[id].nom} ${dit(x)}`);
const faux = pieces.filter(([, x]) => x.m < 0.5 || x.m - 2 * x.se > 12);
exiger('chaque pièce au sommet vaut entre 0,5 et 12 points de victoire', !faux.length, faux.map(([id, x]) => `${PIECES[id].nom} ${dit(x)}`).join(' · ') || `${pieces.length} pièces`);
const plein = ecart(d => jouer(d, { effets: banc(pieces.sort((a, b) => b[1].m - a[1].m).slice(0, 5).map(x => x[0])) }));
exiger('les cinq plus fortes ensemble, au sommet, restent sous 32 points', plein.m < 32, dit(plein));

verdict('Le match à cartes et le banc, en paires');
