/*
 * LE 18-0 : la roulette et le vestiaire bâtissent ton cinq, le split se joue
 * d'un coup, les séries partie par partie. Aucune carte, aucun coach, aucune
 * décision : il compte à ta collection, pas à tes médailles.
 *
 * UN JOURNAL D'ACTIONS : appliquer() vérifie un geste, le joue et l'inscrit ;
 * rejouer le journal sous la même graine redonne la même partie, et c'est la
 * sauvegarde. Le hasard de la roulette se tire HORS d'ici (js/gestion.js) ; le
 * journal garde ce qui est sorti. Un geste d'une vieille partie que les règles
 * d'aujourd'hui ne connaissent plus s'ignore (`P.ignores`) ; seul son moteur
 * reste celui de sa version (avant la 6, js/moteur-v1.js).
 *
 * `ctx` : { splits: Map(id → { split, profils, tempo }), classes }. Les
 * étapes : 'bati', 'split', 'fin'.
 */
import { melangerTempos, ROLES } from './canaux.js';
import { joueurDuMoteur, equipeReelle, creerSplit, jouerJournee, creerSeries, jouerRonde, classement } from './sim.js';
import { repecherPartie, attendRepechage } from './repechage.js';
import { RELANCES, libresDe, signables, cleDe } from './gestion.js';
import { tropheesDuSplit, galonsDuSplit, recordsDuSplit } from './palmares.js';

const VERSION = 10;
/* Le club d'une partie sans club (une sauvegarde d'avant le méta). */
const CLUB_DEPART = { nom: 'Ton cinq', code: 'TOI', couleur: null };

/** Une partie neuve. `club` : { nom, code, couleur }. */
export const nouvellePartie = (graine, { club = null } = {}) => ({
  v: VERSION, graine, mode: 'dixhuit', log: [], etape: 'bati', club: club || CLUB_DEPART, deb: [], exig: 0, ignores: 0,
  run: { passes: [], fin: null }, eff: { cinq: {} }, tirage: null, relances: Object.fromEntries(Object.keys(RELANCES).map(k => [k, 0])),
  L: null, cartes: [],
});

/** La ref d'une clé de carte (js/gestion.js cleDe). */
export const refDe = cle => { const [id, e, n, r] = cle.split('|'); return { id, e, n, r }; };

/** Un contrat : le joueur d'un split, tel que l'effectif et le moteur le lisent. */
export function contratDe(ctx, ref) {
  const { split, profils, tempo } = ctx.splits.get(ref.id);
  const e = split.equipes.find(x => x.nom === ref.e);
  const j = e && e.joueurs.find(x => x.n === ref.n && x.r === ref.r);
  if (!j) throw new Error(`joueur introuvable : ${cleDe(ref)}`);
  const p = profils.joueurs.get(j);
  return { ref, n: j.n, r: j.r, photo: j.photo, equipe: e.nom, split: split.nom, niveau: p.niveau, cout: p.cout, moteur: joueurDuMoteur(j, p), tempo };
}

/** Le vestiaire du tirage en cours : { id, split, equipe, profils, tempo }. */
export function vestiaireDe(P, ctx) {
  if (!P.tirage) return null;
  const s = ctx.splits.get(P.tirage.id);
  return { id: P.tirage.id, ...s, equipe: s.split.equipes.find(e => e.nom === P.tirage.e) };
}

/** Ta série de la prochaine journée, ou de la ronde des séries en cours ; null si tu n'y joues pas. */
export function taSerie(L) {
  const S = L.series;
  const lot = L.jour < L.journees.length ? L.journees[L.jour] : S && S.champion === null ? S.rondes[S.rondes.length - 1] : [];
  return lot.find(s => (s.a === 0 || s.b === 0) && s.gagnant === null) || null;
}

/* Joue ce qui vient, ta partie repêchée d'abord par l'automatique. */
function jouerAvecToi(P, ctx, jouer) {
  const s = taSerie(P.L);
  if (s && attendRepechage(s)) repecherPartie(P.L, s, ctx.classes);
  jouer(P.L);
}

const exiger = (ok, pourquoi) => { if (!ok) throw new Error(pourquoi); return ok; };

/* Ce que chaque action fait. Chacune vérifie qu'elle est permise, puis joue. */
const ACTIONS = {
  tirage(P, a, ctx) {
    exiger(P.etape === 'bati' && libresDe(P.eff).length, 'aucune case à combler');
    if (a.mode === 'tour') exiger(!P.tirage, 'un vestiaire est déjà ouvert');
    else exiger(P.tirage && RELANCES[a.mode] && P.relances[a.mode] < RELANCES[a.mode][1], 'plus de relance');
    const s = ctx.splits.get(a.id);
    const e = s.split.equipes.find(x => x.nom === a.e);
    exiger(e && signables(P.eff, e, s.profils.joueurs).length, 'personne à signer dans ce vestiaire');
    if (a.mode !== 'tour') P.relances[a.mode]++;
    P.tirage = { id: a.id, e: a.e };
  },
  signer(P, a, ctx) {
    const v = exiger(P.etape === 'bati' && vestiaireDe(P, ctx), 'aucun vestiaire ouvert');
    const j = signables(P.eff, v.equipe, v.profils.joueurs).find(x => x.n === String(a.n) && x.r === a.r);
    exiger(j, `${a.n} ne se signe pas`);
    const c = contratDe(ctx, { id: v.id, e: v.equipe.nom, n: j.n, r: j.r });
    P.eff.cinq[j.r] = c;
    if (!P.cartes.includes(cleDe(c.ref))) P.cartes.push(cleDe(c.ref));
    P.tirage = null;
  },
  /* Le split au complet : neuf vrais adversaires, dix-huit journées d'un coup. */
  lancer(P, a, ctx) {
    exiger(P.etape === 'bati' && !libresDe(P.eff).length, 'ton cinq n\'est pas complet');
    const adv = a.adversaires.map(({ id, e }) => {
      const { split, profils, tempo } = ctx.splits.get(id);
      return equipeReelle(split, split.equipes.find(x => x.nom === e), profils, tempo);
    });
    const toi = { nom: P.club.nom, split: null, cinq: Object.fromEntries(ROLES.map(r => [r, P.eff.cinq[r].moteur])), tempo: melangerTempos(ROLES.map(r => P.eff.cinq[r].tempo)) };
    P.L = creerSplit([toi, ...adv], { graine: a.graine, rondes: 2, bo: 1, moteur: P.v >= 6 ? 2 : 1 });
    P.etape = 'split';
  },
  // Une journée à la fois : le geste des parties d'avant la version 10 ; le split se joue maintenant d'un coup.
  journee(P, a, ctx) {
    exiger(P.etape === 'split' && P.L.jour < P.L.journees.length, 'la saison est jouée');
    jouerAvecToi(P, ctx, jouerJournee);
  },
  jusqua(P, a, ctx) {
    exiger(P.etape === 'split' && P.L.jour < P.L.journees.length, 'la saison est jouée');
    while (P.L.jour < P.L.journees.length) jouerAvecToi(P, ctx, jouerJournee);
  },
  series(P) {
    exiger(P.etape === 'split' && P.L.jour >= P.L.journees.length && !P.L.series, 'pas encore les séries');
    creerSeries(P.L);
  },
  ronde(P, a, ctx) {
    exiger(P.etape === 'split' && P.L.series && P.L.series.champion === null, 'aucune ronde à jouer');
    jouerAvecToi(P, ctx, L => jouerRonde(L, 0));
  },
  bilan(P) {
    exiger(P.etape === 'split' && P.L.series && P.L.series.champion !== null, 'le split n\'est pas fini');
    const L = P.L, champion = L.series.champion === 0, c = classement(L), k = c.findIndex(l => l.i === 0);
    const cles = new Map(ROLES.map(r => P.eff.cinq[r]).map(x => [`${x.n}|${x.r}`, cleDe(x.ref)]));
    P.run.passes.push({
      n: 1, champion, rang: k + 1, fiche: [c[k].v, c[k].d], rondes: L.series.rondes.flat().filter(s => s.gagnant === 0).length,
      trophees: tropheesDuSplit(L).filter(t => t.i === 0).map(({ id, n, r }) => ({ id, n, r })),
      galons: galonsDuSplit(L).filter(g => cles.has(`${g.n}|${g.r}`)).map(g => ({ ...g, cle: cles.get(`${g.n}|${g.r}`) })), records: recordsDuSplit(L),
    });
    P.run.fin = champion ? 'gagnee' : 'perdue';
    P.etape = 'fin';
  },
};

/** Joue une action et l'inscrit au journal. Lance une erreur (et ne change rien au journal) si elle n'est pas permise. */
export function appliquer(P, a, ctx) {
  exiger(ACTIONS[a.t], `action inconnue : ${a.t}`);
  ACTIONS[a.t](P, a, ctx);
  P.log.push(JSON.parse(JSON.stringify(a)));
}

/** Les splits qu'un journal du 18-0 nomme : à charger avant de le rejouer. */
export const refsDuJournal = log => [...new Set(log.flatMap(a => [a.t === 'tirage' ? a.id : null, ...(a.adversaires || []).map(x => x.id)]).filter(Boolean))];

/** La sauvegarde : la graine, le club du départ et le journal ; rien de compté. */
export const sauvegarde = P => ({ v: P.v, graine: P.graine, mode: P.mode, club: P.club, log: P.log });

/** Rejoue une sauvegarde du 18-0. Un geste que les règles refusent maintenant s'ignore et se compte. */
export function rejouer(sv, ctx) {
  const P = nouvellePartie(sv.graine, { club: sv.club || null });
  P.v = sv.v || 1;
  for (const a of sv.log) { try { appliquer(P, a, ctx); } catch { P.ignores++; } }
  return P;
}
