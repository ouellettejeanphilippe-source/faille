/*
 * LE MÉTA (js/meta.js) ET LE PALMARÈS (js/palmares.js). Des runs entières
 * jouées par un robot (scripts/lib/robot.mjs), notées au méta ; puis :
 *
 *   rien de compté      noter une partie deux fois la note pareil ; les
 *                       médailles se recomptent des splits joués, à la main ;
 *   les achats          un déblocage se refuse sans médailles, sous son rang,
 *                       avant celui qui le précède ; acheté, il ne se rachète
 *                       pas, et les médailles ne passent jamais sous zéro ;
 *   la collection       chaque joueur passé chez toi y est, une copie par
 *                       partie ; la finition suit les copies ;
 *   la première année   aucune n'est encore finie ; un 18-0 n'en est pas une ;
 *   le palmarès         les trophées se recomptent dans les feuilles ; chaque
 *                       galon nomme une carte de la partie ; les galons sortent
 *                       dans une part des splits, pas à chaque fois (mesuré
 *                       sur de vraies équipes) ; le panthéon garde le meilleur.
 *
 *   node scripts/check_meta.mjs
 */
import { creerSplit, jouerJournee, creerSeries, jouerRonde, equipeReelle } from '../js/sim.js';
import { nouveauMeta, noter, medailles, medaillesDeLaPartie, MEDAILLES, acheter, refusAchat, rangDe, DEBLOCAGES, RANGS, collectionDe, editionDe, pantheonDe, porter, clubDe, deblocagesDe, effetDe, EXIGENCES, PRIME_EXIGENCE, exigenceMax, exigenceDe, choisirExigence, MODES, modeDe, premiereRun } from '../js/meta.js';
import { cleDe, tirer, tirerAdversaires } from '../js/gestion.js';
import { nouvellePartie, appliquer, contratDe, refDe } from '../js/partie.js';
import { hasard } from '../js/hasard.js';
import { statsDuSplit, tropheesDuSplit, galonsDuSplit, recordsDuSplit, meneurs, MENEURS, GALONS } from '../js/palmares.js';
import { lireSplits, ligueDEssai } from './lib/vestiaires.mjs';
import { lireMonde } from './lib/monde.mjs';
import { jouerUneAnnee } from './lib/robot.mjs';
import { exiger, informer, verdict } from './verdict.mjs';

const monde = lireMonde(), { ids, ctx } = monde;
exiger('des splits à lire', ids.length > 0, `${ids.length} splits`);

/* LE MÉTA SUR DES ANNÉES JOUÉES */
const m = nouveauMeta();
exiger('le méta part à la saison', modeDe(m) === 'rogue' && Object.keys(MODES).length === 2 && premiereRun(m));
const parties = [];
for (let g = 1; g <= 6; g++) {
  // Le classeur de chaque année tire de la collection d'alors.
  const col = [...collectionDe(m).keys()].map(cle => ({ cle, niveau: contratDe(ctx, refDe(cle)).niveau }));
  const P = jouerUneAnnee(100 + g, monde, 'malin', { deb: g > 3 ? deblocagesDe(m) : [], club: clubDe(m), col, premiere: premiereRun(m) });
  parties.push(P);
  noter(m, `p${g}`, P, g);
  if (g === 3) for (const id of Object.keys(DEBLOCAGES)) acheter(m, `deb:${id}`);
}
exiger('seule la première année en est une', parties.map(P => P.premiere).join() === 'true,false,false,false,false,false');
// Le 18-0 compte à la collection, pas aux médailles.
const D = nouvellePartie(150, { club: clubDe(m) });
{
  const de = hasard(150), lire = async id => ctx.splits.get(id);
  for (let n = 0; n < 40 && Object.values(D.eff.cinq).filter(Boolean).length < 5; n++) {
    appliquer(D, { t: 'tirage', mode: 'tour', ...(await tirer(de, ids, lire, D.eff, 'tour', null)) }, ctx);
    const { split } = ctx.splits.get(D.tirage.id), e = split.equipes.find(x => x.nom === D.tirage.e);
    for (const j of e.joueurs) { try { appliquer(D, { t: 'signer', n: j.n, r: j.r }, ctx); break; } catch { /* comblé, ou trop cher */ } }
  }
  appliquer(D, { t: 'lancer', adversaires: await tirerAdversaires(de, ids, lire, equipeReelle), graine: 9 }, ctx);
  appliquer(D, { t: 'jusqua' }, ctx);
  appliquer(D, { t: 'series' }, ctx);
  while (D.L.series.champion === null) appliquer(D, { t: 'ronde' }, ctx);
  appliquer(D, { t: 'bilan' }, ctx);
}
noter(m, 'd1', D, 7);
exiger('le 18-0 ne paie aucune médaille et compte à la collection', medaillesDeLaPartie(m.parties.d1) === 0 && m.parties.d1.mode === 'dixhuit' && D.cartes.length >= 5 && D.cartes.every(c => collectionDe(m).has(c)), `${D.cartes.length} cartes`);
const seul18 = nouveauMeta();
noter(seul18, 'd1', D, 7);
exiger('un 18-0 ne compte pas comme une première année', premiereRun(seul18) && !premiereRun(m));
delete m.parties.d1;
const avant = JSON.stringify(m);
const rechange = parties.map((P, k) => noter(m, `p${k + 1}`, P, 999));
exiger('noter deux fois ne change rien', !rechange.some(Boolean) && JSON.stringify(m) === avant, 'les résumés, les dates et les médailles');

const VALEUR = { printemps: 4, ete: 4, msi: 5, mondial: 15 };
const aLaMain = P => P.run.passes.reduce((s, p) => s + p.demandes + p.rondes + (p.champion ? VALEUR[p.etape] : 0), 0) + Math.floor(P.run.caisse / 10);
exiger('les médailles se recomptent des étapes', parties.every((P, k) => medaillesDeLaPartie(m.parties[`p${k + 1}`]) === aLaMain(P)) && MEDAILLES.mondial === 15,
  `${medailles(m).gagnees} 🏅 gagnées en ${parties.length} années (${parties.map(aLaMain).join(', ')})`);
exiger('les médailles ne passent jamais sous zéro', medailles(m).reste >= 0, `${medailles(m).reste} 🏅 qui restent`);
exiger('les déblocages des années 4 à 6 étaient posés', parties.slice(3).every(P => JSON.stringify(P.deb) === JSON.stringify(deblocagesDe(m))), deblocagesDe(m).join(', ') || 'aucun acheté');
// Un résumé de l'ancien Rogue garde ses médailles : un split 1, le mandat 2, une série 1, un titre 3, la run 5.
exiger('une run d\'avant garde ses médailles', medaillesDeLaPartie({ fin: 'gagnee', passes: [{ rempli: true, champion: true, rondes: 3 }, { rempli: false, champion: false, rondes: 0 }] }) === 1 + 2 + 3 + 3 + 1 + 5);

/* LES ACHATS : sur un méta neuf, puis riche. */
const pauvre = nouveauMeta();
exiger('sans médailles, rien ne s\'achète', Object.keys(DEBLOCAGES).every(id => refusAchat(pauvre, `deb:${id}`) !== null) && !acheter(pauvre, 'deb:bourse'));
const riche = nouveauMeta();
riche.parties.x = { debut: 0, annee: true, fin: 'gagnee', passes: Array.from({ length: 40 }, (_, n) => ({ n, etape: 'ete', demandes: 5, champion: true, rondes: 3 })), cartes: [] };
exiger('le deuxième budget attend le premier', refusAchat(riche, 'deb:budget2') !== null && acheter(riche, 'deb:budget1') && acheter(riche, 'deb:budget2'));
exiger('un déblocage ne se rachète pas', !acheter(riche, 'deb:budget1'));
exiger('le rang suit les médailles gagnées à vie', rangDe(riche).k === RANGS.length - 1 && rangDe(pauvre).k === 0, `${rangDe(riche).nom} · ${rangDe(pauvre).nom}`);
const moyen = nouveauMeta();
moyen.parties.x = { debut: 0, annee: true, fin: 'perdue', passes: [{ n: 1, etape: 'printemps', demandes: 5, champion: false, rondes: 1 }], cartes: [] };
exiger('un rang trop bas refuse', refusAchat(moyen, 'deb:main').startsWith('rang') && medailles(moyen).reste >= DEBLOCAGES.bourse.prix, `${medailles(moyen).gagnees} 🏅, ${rangDe(moyen).nom}`);
exiger('un club se porte une fois acheté', !porter(pauvre, 'club', 'lynx') && acheter(riche, 'club:lynx') && porter(riche, 'club', 'lynx') && clubDe(riche).nom === 'Les Lynx');
exiger('les effets des déblocages se somment', effetDe(['budget1', 'budget2', 'bourse']).plafond === 4 && effetDe([]).plafond === 0);

/* LES EXIGENCES : fermées avant un titre, puis un cran à la fois ; chacune s'ajoute aux autres ; la prime en médailles. */
const ex = nouveauMeta();
exiger('aucune exigence avant un premier titre', exigenceMax(ex) === 0 && !choisirExigence(ex, 1));
ex.parties.a = { debut: 0, annee: true, fin: 'gagnee', exig: 0, passes: [{ etape: 'mondial', champion: true, demandes: 0, rondes: 4 }], cartes: [] };
exiger('un titre ouvre le premier cran, pas le deuxième', exigenceMax(ex) === 1 && choisirExigence(ex, 1) && !choisirExigence(ex, 2) && exigenceDe(ex) === 1);
ex.parties.b = { debut: 1, annee: true, fin: 'gagnee', exig: 1, passes: [{ etape: 'mondial', champion: true, demandes: 0, rondes: 4 }], cartes: [] };
exiger('gagner au plus haut ouvre le suivant', exigenceMax(ex) === 2);
const tout = effetDe([], EXIGENCES.length);
exiger('les crans s\'additionnent', tout.mandat === 1 && tout.plafond === -3 && tout.ligue > 0 && tout.repos === 1 && effetDe([], 1).plafond === 0);
exiger('un cran paie sa prime en médailles', medaillesDeLaPartie(ex.parties.b) === Math.round(medaillesDeLaPartie(ex.parties.a) * (1 + PRIME_EXIGENCE)),
  `${medaillesDeLaPartie(ex.parties.a)} → ${medaillesDeLaPartie(ex.parties.b)} 🏅`);

/* LA COLLECTION */
const col = collectionDe(m);
const attendues = new Map();
for (const P of parties) for (const c of P.cartes) attendues.set(c, (attendues.get(c) || 0) + 1);
const fautesCol = [...attendues].filter(([c, n]) => !col.has(c) || col.get(c).copies !== n);
exiger('chaque carte passée chez toi est à la collection, une copie par partie', !fautesCol.length, fautesCol.slice(0, 3).map(([c]) => c).join(' · ') || `${col.size} cartes`);
const signees = parties.every(P => P.eff.every(c => P.cartes.includes(cleDe(c.ref))));
exiger('ton effectif de fin d\'année est à la collection', signees);
exiger('l\'édition suit les copies', editionDe(1) === 'Base' && editionDe(2) === 'Cadre' && editionDe(4) === 'Hors-cadre' && editionDe(5) === 'Or' && editionDe(9) === 'Holo');
const galonsSansCarte = parties.flatMap(P => P.run.passes.flatMap(p => p.galons)).filter(g => !col.has(g.cle));
exiger('chaque galon nomme une carte de la collection', !galonsSansCarte.length, `${parties.flatMap(P => P.run.passes.flatMap(p => p.galons)).length} galons`);

/* LE PALMARÈS, SUR DE VRAIES ÉQUIPES : ce qui sort, et à quelle fréquence. */
const splits = lireSplits();
const N = 60;
const vus = {};
let fautesTrophees = 0, fautesRecords = 0;
const pantheon = nouveauMeta();
for (let g = 1; g <= N; g++) {
  const L = creerSplit(ligueDEssai(splits, 10, g), { graine: g * 13, rondes: 2, bo: 1 });
  while (jouerJournee(L));
  creerSeries(L);
  while (jouerRonde(L));
  const st = statsDuSplit(L);
  const t = tropheesDuSplit(L);
  const bourreau = t.find(x => x.id === 'bourreau');
  if (t.length !== 5 || st.find(l => l.i === bourreau.i && l.n === bourreau.n && l.r === bourreau.r).k !== Math.max(...st.map(l => l.k))) fautesTrophees++;
  for (const id of new Set(galonsDuSplit(L).map(x => x.id))) vus[id] = (vus[id] || 0) + 1;
  const r = recordsDuSplit(L);
  const maxK = Math.max(...st.filter(l => l.i === 0).flatMap(() => [0]), ...L.journees.flat().concat(L.series.rondes.flat()).filter(s => s.a === 0 || s.b === 0)
    .flatMap(s => s.parties.flatMap(p => p.feuille.equipes[p.bleu === 0 ? 0 : 1].joueurs.map(j => j.k))));
  if (r.elims.val !== maxK) fautesRecords++;
  pantheon.parties[`s${g}`] = { debut: g, fin: null, passes: [{ n: 1, records: r, trophees: [] }], cartes: [] };
  if (g === 1) for (const c of Object.keys(MENEURS)) if (meneurs(L, c).length !== 5) fautesTrophees++;
}
exiger('cinq trophées par split, le bourreau a le plus d\'éliminations', !fautesTrophees, `${N} splits`);
exiger('le record d\'éliminations se recompte dans tes feuilles', !fautesRecords);
const hors = Object.keys(GALONS).filter(id => !['titre', 'finale'].includes(id)).filter(id => !((vus[id] || 0) / N >= 0.05 && (vus[id] || 0) / N <= 0.8));
exiger('chaque galon sort dans 5 à 80 % des splits', !hors.length, Object.entries(vus).map(([id, n]) => `${id} ${Math.round((100 * n) / N)} %`).join(' · '));
const P2 = pantheonDe(pantheon);
const meilleur = Math.max(...Object.values(pantheon.parties).map(x => x.passes[0].records.elims.val));
const eclair = Math.min(...Object.values(pantheon.parties).map(x => x.passes[0].records.eclair ? x.passes[0].records.eclair.val : Infinity));
exiger('le panthéon garde le meilleur de chaque record', P2.records.elims.val === meilleur && P2.records.eclair.val === eclair, `${meilleur} éliminations, ${String(eclair).replace('.', ',')} min`);
informer('les années du robot', parties.map(P => `${P.run.passes.length} étape(s), ${P.run.fin}`).join(' · '));

verdict('Le méta');
