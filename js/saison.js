/*
 * LA SAISON (docs/refonte-saison.md ; Cap 82-0, js/run.js) : une année entière dont tu es le DG et le coach — le
 * printemps, le MSI, l'été, le Mondial. Le cœur, sans DOM ni stockage.
 *
 * UN JOURNAL D'ACTIONS, comme js/partie.js : `appliquer(R, a, ctx)` vérifie un geste, le joue et l'inscrit ; la
 * sauvegarde est la graine, le départ et le journal ; `rejouer` redonne la même année. Le hasard se tire ici, de la
 * graine et du nom de ce qu'on tire : ce que tu fais ne déplace pas les dés du reste. `ctx.splits` porte tous les splits
 * du départ (`R.ids`), chargés d'avance.
 *
 * LA FILE (`R.file`) : ce qui attend ton geste, dans l'ordre — une pièce à choisir, un vestiaire, une offre, une histoire,
 * le bilan, le marché. Vide, la scène est la partie qui vient (`sceneDe`).
 */
import { hasard, graineDe } from './hasard.js';
import { ROLES, additionner, melangerTempos } from './canaux.js';
import { equipeReelle, creerSplit, jouerJournee, classement, creerSeries, jouerRonde, prochainePartie } from './sim.js';
import { creerTournoi, taRencontre, jouerTournoi } from './tournoi.js';
import { contratDe, taSerie, refDe } from './partie.js';
import { cleDe } from './gestion.js';
import { repecherPartie } from './repechage.js';
import { REGLES, LIENS, liensDe, pouvoirsOuverts } from './rogue.js';
import { PIECES, CASES_DU_BANC, effetsDuBanc } from './pieces.js';
import { CARTES, PAQUET_DEPART, ARRETS, BUDGET, MAIN_DEPART, PIGE, MAIN_MAX, brasser, appelsDe, etatA, refusDe, identiteDe } from './cartes.js';
import { HISTOIRES } from './histoires.js';
import { effetDe } from './meta.js';
import { tropheesDuSplit, galonsDuSplit, recordsDuSplit } from './palmares.js';

export const VERSION_SAISON = 10;
/* LES RÉGLAGES, mesurés par scripts/mesure_saison.mjs. */
export const REGLE = {
  plafond: 22,                                  // les points de dix signés
  quart: 9,                                     // les parties d'un quart
  coeurs: 2, coeursPremiere: 3,
  jetons: { v: 2, d: 1, affiche: 6, rival: 8, regle: 2, ronde: 6, passer: 3, msi: 20, demande: 3 },
  prix: { relance: 6, piece: 26, monter: 18, carte: 10, pochette: 14 },
  affiches: 2, relances: 1,
  fraicheur: 5, malus: [1, 0.6, 0.3, 0.1, 0, 0],   // ce que coûte chaque cran manquant, en écarts types
  edition: 0.1, editionMax: 3,
  ligue: [0.3, 0.97], mondial: [0.62, 1], msi: [0.55, 1],   // les bandes de force où se tirent les adversaires
  etapes: [0, 0.04, 0.09, 0.14], tournoi: 0.08,    // ce que la ligue gagne au combat, quart après quart
  pente: 1.35,                                  // l'écart de force en chances de gagner (`chanceContre`)
};
const RARETE = [   // le poids de chaque niveau dans une offre, du plus cher au moins cher, par quart
  { '★ Phénomène': 0.3, '★ Étoile': 1.2, Pilier: 4, Régulier: 6, Remplaçant: 3 },
  { '★ Phénomène': 0.6, '★ Étoile': 2, Pilier: 5, Régulier: 5, Remplaçant: 1.5 },
  { '★ Phénomène': 1, '★ Étoile': 3, Pilier: 6, Régulier: 4, Remplaçant: 0.8 },
  { '★ Phénomène': 1.5, '★ Étoile': 4, Pilier: 6, Régulier: 3, Remplaçant: 0.4 },
];
const DEPART = { '★ Phénomène': 0.2, '★ Étoile': 0.6, Pilier: 2, Régulier: 5, Remplaçant: 7 };
const CLASSEUR = 6;
const TOURS = 4;
export const EFFECTIF = CLASSEUR + TOURS;

const exiger = (ok, pourquoi) => { if (!ok) throw new Error(pourquoi); return ok; };
const deDe = (R, cle) => hasard(graineDe(R.graine, cle));
const brasse = (xs, de) => { const t = [...xs]; for (let i = t.length - 1; i > 0; i--) { const k = Math.floor(de() * (i + 1)); [t[i], t[k]] = [t[k], t[i]]; } return t; };
function selonPoids(xs, poids, de) {
  const tot = xs.reduce((s, x) => s + poids(x), 0);
  let v = de() * tot;
  for (const x of xs) { v -= poids(x); if (v < 0) return x; }
  return xs[xs.length - 1];
}

/* ---- LE MONDE : toutes les équipes et tous les joueurs des splits du départ, une fois calculés ---- */
const mondes = new WeakMap();
function mondeDe(ctx, ids) {
  const par = mondes.get(ctx.splits) || new Map();
  mondes.set(ctx.splits, par);
  const cle = ids.join(',');
  if (par.has(cle)) return par.get(cle);
  const equipes = [], joueurs = [];
  for (const id of ids) {
    const { split, profils, tempo } = ctx.splits.get(id);
    for (const e of split.equipes) {
      const eq = equipeReelle(split, e, profils, tempo);
      if (eq) equipes.push({ id, e: e.nom, eq, force: ROLES.reduce((s, r) => s + eq.cinq[r].valeur, 0) / 5, identite: identiteDe(split, e) });
      for (const j of e.joueurs) { const p = profils.joueurs.get(j); joueurs.push({ ref: { id, e: e.nom, n: j.n, r: j.r }, r: j.r, niveau: p.niveau, cout: p.cout }); }
    }
  }
  equipes.sort((a, b) => a.force - b.force || (a.id + a.e < b.id + b.e ? -1 : 1));
  equipes.forEach((x, k) => { x.centile = k / (equipes.length - 1); });
  const m = { equipes, joueurs };
  par.set(cle, m);
  return m;
}
/* Une équipe du monde dans une compétition : son nom, son split, sa force, ce qu'elle priorise. */
const entrante = x => ({ ...x.eq, ref: { id: x.id, e: x.e }, force: x.force, identite: x.identite });
function tirerEquipes(monde, [bas, haut], n, de, sauf = new Set()) {
  const vus = new Set(sauf);
  const out = [];
  for (const x of brasse(monde.equipes.filter(y => y.centile >= bas && y.centile <= haut), de)) {
    if (vus.has(x.e)) continue;
    vus.add(x.e);
    out.push(entrante(x));
    if (out.length === n) break;
  }
  return out;
}

/* ---- LE DÉPART ---- */
/**
 * Une année neuve. `ids` : les splits du monde ; `coach` ; `club` ; `deb`, `exig` : les déblocages et le cran d'exigences du
 * méta ; `col` : ta collection, [{ cle, niveau }] ; `premiere` : ta première année (3 ❤️, une demande sur trois suffit).
 */
export function nouvelleSaison(graine, { ids, coach = 'agresseur', club = null, deb = [], exig = 0, col = [], premiere = false }, ctx) {
  const fx = effetDe(deb, exig);
  const R = {
    v: VERSION_SAISON, mode: 'rogue', graine, ids: [...ids], coach, club: club || { nom: 'Ton cinq', code: 'TOI', couleur: null }, deb: [...deb], exig, col: col.map(x => ({ cle: x.cle, niveau: x.niveau })), premiere, fx, log: [],
    file: [], eff: [], cinq: {}, mort: 0, plafond: REGLE.plafond + fx.plafond, banc: [], paquet: [...PAQUET_DEPART],
    jetons: fx.jetons, coeurs: premiere ? REGLE.coeursPremiere : REGLE.coeurs, etape: 'depart', L: null, T: null, quart: null, match: null,
    parties: 0, suite: 0, vus: [], histoires: [], points: null, cartes: [], run: { passes: [], fin: null }, dernier: null, demandes: 0, manquees: 0, noms: {},
  };
  // Les pièces d'abord : on repêche pour son banc.
  for (let k = 0; k < 2 + fx.piece; k++) R.file.push({ quoi: 'piece', pourquoi: 'depart', k });
  R.file.push({ quoi: 'classeur' });
  for (let k = 0; k < TOURS; k++) R.file.push({ quoi: 'vestiaire', k, essai: 0 });
  R.relances = REGLE.relances + fx.relances;
  preparer(R, ctx);
  return R;
}

/** La sauvegarde : le départ et le journal, rien de compté. */
export const sauvegardeSaison = R => ({ v: R.v, mode: 'rogue', graine: R.graine, ids: R.ids, coach: R.coach, club: R.club, deb: R.deb, exig: R.exig, col: R.col, premiere: R.premiere, log: R.log });
/** Rejoue une sauvegarde ; un geste que les règles refusent maintenant arrête la reprise là (`R.ignores`). */
export function rejouerSaison(sv, ctx) {
  const R = nouvelleSaison(sv.graine, sv, ctx);
  R.ignores = 0;
  for (const a of sv.log) {
    if (R.ignores) { R.ignores++; continue; }
    try { appliquerSaison(R, a, ctx); } catch { R.ignores++; }
  }
  return R;
}

/* ---- L'EFFECTIF : dix signés, deux par rôle, sous un plafond qui se souvient ---- */
export const masseDe = R => R.eff.reduce((s, c) => s + c.cout, 0) + R.mort;
export const resteDe = R => R.plafond - masseDe(R);
/** Ce qu'une sortie laisse au plafond : la moitié de son coût, arrondie en bas. */
const rachatDe = c => Math.floor(c.cout / 2);
/** Où un arrivant entre : [{ sort (une clé, ou null : une place vide), reste }], sous le plafond seulement. */
export function placesPour(R, c) {
  const memes = R.eff.filter(x => x.r === c.r);
  const out = memes.map(x => ({ sort: cleDe(x.ref), reste: resteDe(R) + x.cout - rachatDe(x) - c.cout }));
  if (memes.length < 2) out.unshift({ sort: null, reste: resteDe(R) - c.cout });
  return out.filter(p => p.reste >= 0);
}
const contrat = (ctx, ref) => { const c = contratDe(ctx, ref); const p = profil(ctx, ref); return { ...c, badges: p.badges, valeur: p.valeur, f: REGLE.fraicheur, ed: 0, pj: 0 }; };
function profil(ctx, ref) {
  const { split, profils } = ctx.splits.get(ref.id);
  return profils.joueurs.get(split.equipes.find(e => e.nom === ref.e).joueurs.find(j => j.n === ref.n && j.r === ref.r));
}
function entrer(R, ctx, ref, sort = null) {
  if (sort) {
    const x = exiger(R.eff.find(y => cleDe(y.ref) === sort), 'il n\'est plus chez toi');
    R.eff = R.eff.filter(y => y !== x);
    R.mort += rachatDe(x);
  }
  const c = contrat(ctx, ref);
  R.eff.push(c);
  const cle = cleDe(ref);
  if (!R.cartes.includes(cle)) R.cartes.push(cle);
  if (!R.vus.includes(cle)) R.vus.push(cle);
  R.noms[`${c.n}|${c.r}`] = cle;
  return c;
}
/** Ce que vaut un joueur ce soir : son jeu, son édition, sa fraîcheur. */
const valeurDuSoir = c => c.valeur + c.ed * REGLE.edition - REGLE.malus[c.f];
/** Le cinq proposé : le meilleur de chaque rôle ce soir ; un soir ordinaire, un joueur vidé laisse sa place à une relève fraîche. */
function cinqPropose(R, gros) {
  const out = {};
  for (const r of ROLES) {
    const xs = R.eff.filter(c => c.r === r).sort((a, b) => valeurDuSoir(b) - valeurDuSoir(a));
    out[r] = cleDe((!gros && xs[1] && xs[0].f <= 2 && xs[1].f >= 4 ? xs[1] : xs[0]).ref);
  }
  return out;
}
/** Les cinq qui jouent ce soir, par rôle. */
export const cinqDe = R => Object.fromEntries(ROLES.map(r => [r, R.eff.find(c => cleDe(c.ref) === R.cinq[r]) || R.eff.find(c => c.r === r)]));
const forceDe = R => Object.values(cinqDe(R)).reduce((s, c) => s + c.valeur + c.ed * REGLE.edition, 0) / 5;
/** Ta chance contre une équipe de cette force, avant le repêchage et les cartes. */
export const chanceContre = (R, force) => 1 / (1 + Math.exp(-REGLE.pente * (forceDe(R) - force - REGLE.etapes[quartNo(R)] * 2)));

/* Ton cinq tel que le moteur le joue : ses fatigues, son banc, ses liens d'origine, les pouvoirs de ton coach. */
export function preparerSoir(R) {
  const cinq = cinqDe(R);
  const monter = c => (c.ed ? { ...c.moteur, valeur: c.moteur.valeur + c.ed * REGLE.edition, sous: Object.fromEntries(Object.entries(c.moteur.sous).map(([k, v]) => [k, v === null ? null : v + c.ed * REGLE.edition])) } : c.moteur);
  const fatigue = { confort: Object.fromEntries(ROLES.map(r => [r, -REGLE.malus[cinq[r].f]])) };
  Object.assign(competDe(R).equipes[0], {
    cinq: Object.fromEntries(ROLES.map(r => [r, monter(cinq[r])])), tempo: melangerTempos(ROLES.map(r => cinq[r].tempo)),
    effets: additionner([fatigue, ...effetsDuBanc(R.banc, R.eff), ...liensDe(cinq).map(id => LIENS[id][3])]), pouvoirs: pouvoirsOuverts(R.coach, quartNo(R)),
  });
}

/* ---- OÙ ON EN EST ---- */
export const competDe = R => R.T || R.L;
/** Le quart de l'année, de 0 à 3 (les séries et les tournois comptent au quart d'avant). */
const quartNo = R => (R.quart ? R.quart.n : 0);
/** Ta rencontre qui vient, ou null. */
export const taSerieDe = R => (R.T ? taRencontre(R.T) : R.L ? taSerie(R.L) : null);
/** L'adversaire qui vient : l'équipe, son numéro. */
export function adversaireDe(R) {
  const s = taSerieDe(R);
  if (!s) return null;
  const i = s.a === 0 ? s.b : s.a;
  return { i, eq: competDe(R).equipes[i], s, nous: s.a === 0 ? 0 : 1 };
}
/** La sorte de la partie qui vient : 'serie', 'rival', 'elite' (avec son enjeu), 'affiche', ou null (un soir ordinaire). */
export function sorteDe(R, jour = R.L ? R.L.jour : 0) {
  if (R.T || (R.L && R.L.series)) return 'serie';
  const Q = R.quart;
  if (!Q) return null;
  if (jour === Q.rival) return 'rival';
  if (jour === Q.elite) return Q.enjeu ? 'elite' : null;
  return Q.affiches.includes(jour) ? 'affiche' : null;
}
/** La scène : ce que l'écran montre et ce que le geste règle. */
export function sceneDe(R) {
  if (R.file.length) return R.file[0].quoi;
  if (R.match) return 'match';
  return R.run.fin ? 'fin' : 'soir';
}
const fiche = R => { const l = classement(R.L).find(x => x.i === 0); return [l.v, l.d]; };
export const rangDuClub = R => classement(R.L).findIndex(l => l.i === 0) + 1;

/* ---- LES QUARTS : trois demandes, le rival, l'élite ---- */
const adversaireDuJour = (L, j) => { const s = L.journees[j].find(x => x.a === 0 || x.b === 0); return s.a === 0 ? s.b : s.a; };
/** La récompense d'une élite, selon le risque. */
const primeDeLElite = p => Math.max(8, Math.min(24, Math.round((10 * (1 - p)) / p)));
function ouvrirQuart(R) {
  const n = R.quart ? R.quart.n + 1 : 0;
  const L = R.L, de = deDe(R, `quart-${n}`), debut = L.jour, fin = debut + REGLE.quart;
  R.cinq = cinqPropose(R, false);
  R.quart = { n, debut, fin, affiches: [], enjeu: false, rival: null, elite: null, gagnes: [], regle: 0, pochette: false };
  const force = j => L.equipes[adversaireDuJour(L, j)].force;
  const jours = Array.from({ length: REGLE.quart }, (_, k) => debut + k);
  // Le rival : dans les quatre dernières parties du quart, le plus près de ta force ; l'élite, le plus fort sur ta route.
  const moi = forceDe(R);
  R.quart.rival = jours.slice(-4).sort((a, b) => Math.abs(force(a) - moi) - Math.abs(force(b) - moi) || a - b)[0];
  if (n > 0) {
    R.quart.elite = jours.filter(j => j !== R.quart.rival).sort((a, b) => force(b) - force(a))[0];
    R.quart.prime = primeDeLElite(chanceContre(R, force(R.quart.elite)));
  }
  const attendu = jours.reduce((s, j) => s + chanceContre(R, force(j)), 0);
  const victoires = Math.max(2, Math.min(8, Math.round(attendu - 0.7) + R.fx.mandat));
  const rangAttendu = 1 + L.equipes.slice(1).filter(e => e.force > moi).length;
  const tiers = [
    { cle: 'place', cible: Math.max(1, Math.min(debut % 18 ? 6 : 8, rangAttendu + 1 - R.fx.mandat)) },
    { cle: 'affiche', cible: 1 + (R.fx.mandat ? 1 : 0) },
    { cle: 'regle', cible: 3 + R.fx.mandat },
  ];
  R.quart.demandes = [{ cle: 'victoires', cible: victoires }, { cle: 'rival', cible: 1 }, tiers[Math.floor(de() * 3)]];
  R.quart.avant = fiche(R)[0];
  R.file.push({ quoi: 'quart' });
}
/** Où en est une demande : { fait, ok, encore (peut-elle encore se tenir) }. */
export function etatDeLaDemande(R, d) {
  const Q = R.quart, reste = Q.fin - R.L.jour;
  const compte = { victoires: () => fiche(R)[0] - Q.avant, rival: () => Q.gagnes.filter(x => x === 'rival').length, affiche: () => Q.gagnes.filter(x => x === 'affiche').length, regle: () => Q.regle };
  if (d.cle === 'place') { const r = rangDuClub(R); return { fait: r, ok: r <= d.cible, encore: true }; }
  const fait = compte[d.cle]();
  const possible = d.cle === 'rival' ? (R.L.jour <= Q.rival ? 1 : 0) : reste;
  return { fait, ok: fait >= d.cible, encore: fait + possible >= d.cible };
}
function faireLeBilan(R) {
  const tenues = R.quart.demandes.filter(d => etatDeLaDemande(R, d).ok).length;
  // Un club bien placé à la fin d'un split n'est jamais congédié (Cap 82-0 : un des seize).
  const perd = R.premiere ? tenues < 1 : tenues < 2;
  const bilan = { quoi: 'bilan', n: R.quart.n, demandes: R.quart.demandes.map(d => ({ ...d, ...etatDeLaDemande(R, d) })), tenues, perd };
  R.demandes += tenues;
  if (perd) { R.coeurs--; R.manquees++; } else R.jetons += REGLE.jetons.demande * tenues;
  R.file.push(bilan);
  if (R.coeurs <= 0) { finir(R, 'perdue'); return false; }
  return true;
}

/* ---- LES OFFRES, LES PIÈCES, LES CARTES : ce qui se tire ---- */
const quiVient = (R, x) => !R.vus.includes(cleDe(x.ref)) && !R.eff.some(c => c.n === x.ref.n);
function tirerOffre(R, ctx, item) {
  const m = mondeDe(ctx, R.ids), de = deDe(R, `offre-${item.cle}-${item.essai}`);
  const poids = item.pochette ? RARETE[quartNo(R)] : RARETE[Math.min(3, quartNo(R) + R.fx.depisteur)];
  const dispo = m.joueurs.filter(x => quiVient(R, x) && placesPour(R, x).length);
  const out = [];
  // Le premier vient du vestiaire battu, s'il en reste un.
  const chezEux = item.eux ? dispo.filter(x => x.ref.id === item.eux.id && x.ref.e === item.eux.e) : [];
  if (chezEux.length) out.push(selonPoids(chezEux, x => poids[x.niveau], de));
  const nParNiveau = {};
  for (const x of dispo) nParNiveau[x.niveau] = (nParNiveau[x.niveau] || 0) + 1;
  while (out.length < 3 + R.fx.offre) {
    const reste = dispo.filter(x => !out.some(y => y.ref.n === x.ref.n || (y.ref.id === x.ref.id && y.ref.e === x.ref.e)));
    if (!reste.length) break;
    out.push(selonPoids(reste, x => poids[x.niveau] / nParNiveau[x.niveau], de));
  }
  item.refs = out.map(x => x.ref);
}
const piecesLibres = (R, cle, n = 3) => brasse(Object.keys(PIECES).filter(id => !R.banc.includes(id)), deDe(R, `pieces-${cle}`)).slice(0, n);
const cartesOffertes = (R, cle) => brasse(Object.keys(CARTES).filter(id => R.paquet.filter(x => x === id).length < 2 && !(id === 'pause' && R.paquet.includes(id))), deDe(R, `cartes-${cle}`)).slice(0, 3);

/* Ce qui est au bout de la file se prépare quand il arrive devant : les choix se tirent, les passages se jouent. */
function preparer(R, ctx) {
  for (;;) {
    const x = R.file[0];
    if (!x || x.pret) break;
    if (x.quoi === 'passage') { R.file.shift(); PASSAGES[x.vers](R, ctx); continue; }
    if (x.quoi === 'piece') { x.choix = piecesLibres(R, `${x.pourquoi}-${x.k ?? R.parties}`); if (!x.choix.length) { R.file.shift(); continue; } }
    if (x.quoi === 'carte') x.choix = cartesOffertes(R, `${x.cle}`);
    if (x.quoi === 'classeur') x.refs = tirerClasseur(R, ctx);
    if (x.quoi === 'vestiaire') tirerVestiaire(R, ctx, x);
    if (x.quoi === 'offre') { tirerOffre(R, ctx, x); if (!x.refs.length) { R.file.shift(); continue; } }
    if (x.quoi === 'marche') Object.assign(x, { piece: piecesLibres(R, `marche-${R.quart.n}`), carte: cartesOffertes(R, `marche-${R.quart.n}`), achats: [] });
    x.pret = true;
  }
  if (!R.file.length && !R.match && R.eff.length) R.cinq = R.cinqPour === R.parties ? R.cinq : cinqPropose(R, !!sorteDe(R));
  R.cinqPour = R.parties;
}

/* Le classeur : un joueur par rôle et un de plus, de ta collection, sinon des bouche-trous du monde. */
function tirerClasseur(R, ctx) {
  const m = mondeDe(ctx, R.ids), de = deDe(R, 'classeur');
  const col = R.col.filter(x => R.ids.includes(x.cle.split('|')[0])).map(x => ({ ref: refDe(x.cle), r: x.cle.split('|')[3], niveau: x.niveau }));
  const out = [];
  let masse = 0;
  const max = REGLE.plafond - 2 * TOURS;
  for (const r of [...ROLES, ROLES[Math.floor(de() * 5)]]) {
    const prix = x => m.joueurs.find(y => cleDe(y.ref) === cleDe(x.ref));
    const libre = x => x.r === r && !out.some(y => y.ref.n === x.ref.n);
    const encore = CLASSEUR - out.length - 1;
    const miens = col.filter(libre).map(prix).filter(x => x && masse + x.cout + encore <= max);
    const x = miens.length ? selonPoids(miens, y => DEPART[y.niveau], de) : selonPoids(m.joueurs.filter(y => libre(y) && y.cout <= 2 && masse + y.cout + encore <= max), y => (y.cout === 1 ? 2 : 1 + R.fx.classeur * 3), de);
    masse += x.cout;
    out.push(x);
  }
  return out.map(x => x.ref);
}
/** Les joueurs qu'un vestiaire laisse signer au repêchage : un rôle qui n'a pas ses deux joueurs, et de quoi payer les places vides. */
export function signablesDe(R, ctx, item) {
  const m = mondeDe(ctx, R.ids), vides = EFFECTIF - R.eff.length;
  return m.joueurs.filter(x => x.ref.id === item.v.id && x.ref.e === item.v.e && R.eff.filter(c => c.r === x.r).length < 2 && !R.eff.some(c => c.n === x.ref.n) && x.cout <= resteDe(R) - (vides - 1));
}
function tirerVestiaire(R, ctx, item) {
  const m = mondeDe(ctx, R.ids), de = deDe(R, `vestiaire-${item.k}-${item.essai}`);
  // Deux signables au moins ; à défaut, le premier vestiaire qui en a un.
  let seul = null;
  for (const x of brasse(m.equipes, de)) {
    item.v = { id: x.id, e: x.e };
    const n = signablesDe(R, ctx, item).length;
    if (n >= 2) return;
    if (n && !seul) seul = item.v;
  }
  item.v = seul;
}

/* ---- L'ANNÉE, D'UNE ÉTAPE À L'AUTRE ---- */
const PASSAGES = {
  /* Le repêchage est fait : la ligue se tire, le printemps commence. */
  printemps(R, ctx) {
    const de = deDe(R, 'ligue');
    const neuf = tirerEquipes(mondeDe(ctx, R.ids), REGLE.ligue.map(c => Math.min(1, c + R.fx.ligue)), 9, de);
    R.L = creerSplit([{ nom: R.club.nom, split: null, force: 0 }, ...neuf], { graine: graineDe(R.graine, 'printemps') });
    R.points = R.L.equipes.map(() => 0);
    R.etape = 'printemps';
    reposer(R, REGLE.fraicheur);
    ouvrirQuart(R);
  },
  quart(R) { ouvrirQuart(R); },
  /* La saison du split est finie : les séries. */
  series(R) { creerSeries(R.L); reposer(R, 2); if (R.L.series.rang.indexOf(0) < 6) R.file.push({ quoi: 'annonce', id: 'series' }); suivreLaCompet(R); },
  msi(R, ctx) {
    const autre = finalistes(R.L).find(i => i !== 0);
    const eux = R.L.equipes[autre];
    const ligue = new Set(R.L.equipes.map(e => e.nom));
    R.T = creerTournoi('msi', [{ nom: R.club.nom, split: null, force: 0 }, eux, ...tirerEquipes(mondeDe(ctx, R.ids), REGLE.msi, 6, deDe(R, 'msi'), ligue)], graineDe(R.graine, 'msi'));
    R.etape = 'msi';
    reposer(R, REGLE.fraicheur);
    R.file.push({ quoi: 'annonce', id: 'msi' });
  },
  ete(R) {
    R.T = null;
    R.L = creerSplit(R.L.equipes.map((e, i) => (i ? e : { nom: R.club.nom, split: null, force: 0 })), { graine: graineDe(R.graine, 'ete') });
    R.etape = 'ete';
    reposer(R, REGLE.fraicheur);
    ouvrirQuart(R);
  },
  mondial(R, ctx) {
    const autres = qualifies(R).filter(i => i !== 0).map(i => R.L.equipes[i]);
    const ligue = new Set(R.L.equipes.map(e => e.nom));
    R.T = creerTournoi('mondial', [{ nom: R.club.nom, split: null, force: 0 }, ...autres, ...tirerEquipes(mondeDe(ctx, R.ids), REGLE.mondial, 15 - autres.length, deDe(R, 'mondial'), ligue)], graineDe(R.graine, 'mondial'));
    R.etape = 'mondial';
    reposer(R, REGLE.fraicheur);
    R.file.push({ quoi: 'annonce', id: 'mondial' });
  },
  suivre(R) { suivreLaCompet(R); },
};
function reposer(R, n) { for (const c of R.eff) c.f = Math.min(REGLE.fraicheur, c.f + n); }
const finalistes = L => { const s = L.series.rondes[2][0]; return [s.a, s.b]; };

/* Les points de l'année : la place au classement du split, puis ce que ses séries ont donné ; l'été vaut double. */
const POINTS_PLACE = [10, 8, 6, 5, 4, 3, 0, 0, 0, 0];
function compterLesPoints(R) {
  const L = R.L, w = R.etape === 'ete' ? 2 : 1;
  L.series.rang.forEach((i, k) => { R.points[i] += w * POINTS_PLACE[k]; });
  for (const i of finalistes(L)) R.points[i] += w * 20;
  R.points[L.series.champion] += w * 10;
  for (const s of L.series.rondes[1]) R.points[s.gagnant === s.a ? s.b : s.a] += w * 10;
}
/** Les trois qualifiés du Mondial : le champion d'été, puis les deux meilleurs totaux de l'année. */
export function qualifies(R) {
  const ch = R.L.series.champion;
  const reste = R.points.map((p, i) => [i, p]).filter(([i]) => i !== ch).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  return [ch, reste[0][0], reste[1][0]];
}

/* Avance la compétition jusqu'à ta prochaine rencontre ; finie, elle se note et l'année passe à la suite. */
function suivreLaCompet(R) {
  if (R.T) {
    while (R.T.champion === null && !taRencontre(R.T)) jouerTournoi(R.T);
    if (R.T.champion !== null) finirLeTournoi(R);
    return;
  }
  const S = R.L.series;
  if (!S) return;
  while (S.champion === null && !taSerie(R.L)) jouerRonde(R.L, null);
  if (S.champion !== null) finirLeSplit(R);
}
function finirLeSplit(R) {
  const L = R.L, S = L.series, champion = S.champion === 0;
  compterLesPoints(R);
  const [v, d] = fiche(R);
  const galons = galonsDuSplit(L).filter(g => R.noms[`${g.n}|${g.r}`]).map(g => ({ ...g, cle: R.noms[`${g.n}|${g.r}`] }));
  const rondes = S.rondes.flat().filter(s => s.gagnant === 0).length;
  R.run.passes.push({ n: R.run.passes.length + 1, etape: R.etape, champion, rang: S.rang.indexOf(0) + 1, fiche: [v, d], rondes, demandes: R.demandes, trophees: tropheesDuSplit(L).filter(t => t.i === 0).map(({ id, n, r }) => ({ id, n, r })), galons, records: recordsDuSplit(L) });
  R.demandes = 0;
  R.file.push({ quoi: 'annonce', id: champion ? 'titre' : 'finDeSplit' });
  if (R.etape === 'printemps') R.file.push({ quoi: 'passage', vers: finalistes(L).includes(0) ? 'msi' : 'ete' });
  else if (qualifies(R).includes(0)) R.file.push({ quoi: 'passage', vers: 'mondial' });
  else finir(R, 'perdue');
}
function finirLeTournoi(R) {
  const T = R.T, champion = T.champion === 0;
  const miennes = T.rondes.flat().filter(s => (s.a === 0 || s.b === 0) && s.gagnant !== null);
  R.run.passes.push({ n: R.run.passes.length + 1, etape: R.etape, champion, rang: null, fiche: [miennes.filter(s => s.gagnant === 0).length, miennes.filter(s => s.gagnant !== 0).length], rondes: T.rondes.filter(r => !r.suisse).flat().filter(s => s.gagnant === 0).length, demandes: 0, trophees: [], galons: [], records: {} });
  if (R.etape === 'msi') {
    if (champion) R.jetons += REGLE.jetons.msi;
    R.file.push({ quoi: 'annonce', id: champion ? 'titreMsi' : 'finDuMsi' });
    if (champion) R.file.push({ quoi: 'piece', pourquoi: 'msi' });
    R.file.push({ quoi: 'passage', vers: 'ete' });
  } else finir(R, champion ? 'gagnee' : 'perdue');
}
function finir(R, fin) { R.run.fin = fin; R.run.caisse = Math.max(0, R.jetons); }

/* ---- LA PARTIE ---- */
/** Ce que js/cartes.js doit savoir de la partie en cours. */
function contexteDuMatch(R) {
  const { i, eq, s } = adversaireDe(R);
  return { graine: graineDe(competDe(R).graine, `${s.cle}-${s.parties.length}`), eux: i, identite: eq.identite, cinq: Object.values(cinqDe(R)) };
}
function rejouerLeMatch(R) {
  const M = R.match, s = taSerieDe(R), k = s.parties.length;
  (s.appelsParPartie ||= [])[k] = appelsDe(M.tours, M.contexte);
  const { camps, f } = prochainePartie(competDe(R), s);
  Object.assign(M, { f, camp: camps.indexOf(0), camps });
  M.etat = etatA(f, M.camp, ARRETS[M.k]);
}
/** Les appels qui restent à cet arrêt. */
export const appelsQuiRestent = M => BUDGET[M.k] - M.tours[M.k].reduce((s, x) => s + CARTES[x].cout, 0);
/** Ta main à cet arrêt : [{ cle, refus }]. */
export const mainDuMatch = M => M.main.map(cle => ({ cle, refus: refusDe(cle, M.k, M.etat, appelsQuiRestent(M), M.f.annee) }));
const piger = (M, n) => { while (n-- > 0 && M.pioche.length && M.main.length < MAIN_MAX) M.main.push(M.pioche.shift()); };

/* La partie finie s'inscrit à sa compétition, les autres se jouent, et l'année en tire la suite. */
function conclure(R) {
  const C = competDe(R), s = taSerieDe(R), sorte = sorteDe(R), adv = adversaireDe(R), k = s.parties.length;
  if (R.T) jouerTournoi(R.T); else if (R.L.series) jouerRonde(R.L, 0); else jouerJournee(R.L);
  // De quoi rejouer ce gros match (`causesDesCartes`) : les deux équipes telles qu'elles étaient ce soir-là, et tes cartes.
  const revoir = R.match && { graine: C.graine, moteur: C.moteur, equipes: C.equipes.map(e => ({ ...e })), s, k, tours: R.match.tours, contexte: R.match.contexte };
  R.match = null;
  const p = s.parties[k], f = p.feuille, x = p.bleu === 0 ? 0 : 1, gagne = f.gagnant === x;
  R.parties++;
  R.dernier = { cle: s.cle, k, gagne, sorte, ou: R.etape, gain: 0, adv: adv.eq.nom, revoir };
  R.suite = gagne ? Math.max(1, R.suite + 1) : Math.min(-1, R.suite - 1);
  const avant = R.jetons;
  // La fraîcheur : jouer en coûte un cran, se reposer en rend deux ; dans une série, une partie sur deux.
  const cinq = Object.values(cinqDe(R));
  for (const c of R.eff) {
    if (cinq.includes(c)) { c.pj++; if (sorte !== 'serie' || k % 2 === 0) c.f = Math.max(0, c.f - 1); } else c.f = Math.min(REGLE.fraicheur, c.f + (R.fx.repos ? 1 : 2));
  }
  R.jetons += gagne ? REGLE.jetons.v : REGLE.jetons.d;
  const Q = R.quart, regle = REGLES[R.coach].juge(f, x);
  if (regle) { R.jetons += REGLE.jetons.regle; Q.regle++; R.dernier.regle = true; }
  const offre = () => R.file.push({ quoi: 'offre', cle: `${R.parties}`, essai: 0, eux: adv.eq.ref });
  if (sorte !== 'serie' && gagne && sorte) Q.gagnes.push(sorte);
  if (sorte === 'affiche' && gagne) { R.jetons += REGLE.jetons.affiche; offre(); }
  if (sorte === 'rival' && gagne) { R.jetons += REGLE.jetons.rival; R.file.push({ quoi: 'piece', pourquoi: 'rival' }); offre(); }
  if (sorte === 'elite') {
    if (gagne) { R.jetons += Q.prime; R.file.push({ quoi: 'piece', pourquoi: 'elite' }); offre(); } else { R.jetons = Math.max(0, R.jetons - Math.round(Q.prime / 2)); for (const c of cinq) c.f = Math.max(0, c.f - 2); }
  }
  // Une série gagnée : une carte de match, un joueur, du repos ; perdue, l'année passe à la suite.
  if (sorte === 'serie' && s.gagnant !== null) {
    reposer(R, 2);
    if (s.gagnant === 0 && !(C.champion === 0 || (C.series && C.series.champion === 0))) {
      R.jetons += REGLE.jetons.ronde;
      R.file.push({ quoi: 'carte', cle: `${R.parties}` });
      if (s.bo === 5) offre();
    }
  }
  R.dernier.gain = R.jetons - avant;
  if (sorte === 'serie') { R.file.push({ quoi: 'passage', vers: 'suivre' }); return; }
  // Une histoire par quart, à la moitié, quand un fait la porte.
  if (R.L.jour === Q.debut + 4 || R.L.jour === Q.debut + 7) raconter(R);
  if (R.L.jour === Q.fin) {
    if (!faireLeBilan(R)) return;
    R.file.push({ quoi: 'marche' }, { quoi: 'passage', vers: R.L.jour < R.L.journees.length ? 'quart' : 'series' });
  }
}
/**
 * CE QUE TES CARTES ONT CHANGÉ dans ton dernier gros match (Cap 82-0, js/causes.js) : la même partie, le même dé, rejouée sans elles, puis
 * sans chacune. Rend null si tu n'en as joué aucune, sinon { sans, decisives } : `sans`, aurais-tu gagné sans aucune ; `decisives`, les
 * cartes qui, retirées seules, changent le vainqueur. Rien n'est estimé.
 */
export function causesDesCartes({ gagne, revoir: v }) {
  const cles = v ? [...new Set(v.tours.flat())].filter(x => CARTES[x].effet) : [];
  if (!cles.length) return null;
  const sans = dehors => {
    const appels = appelsDe(v.tours.map(t => t.filter(x => !dehors.includes(x))), v.contexte);
    const { camps, f } = prochainePartie(v, { ...v.s, parties: v.s.parties.slice(0, v.k), appelsParPartie: { [v.k]: appels } });
    return camps[f.gagnant] === 0;
  };
  return { sans: sans(cles), decisives: cles.filter(x => sans([x]) !== gagne) };
}
function raconter(R) {
  const F = { eff: R.eff, cinq: Object.values(cinqDe(R)), suite: R.suite, jetons: R.jetons };
  const cand = Object.keys(HISTOIRES).filter(id => !R.histoires.includes(id) && HISTOIRES[id].si(F));
  if (!cand.length) return;
  const id = cand[Math.floor(deDe(R, `histoire-${R.parties}`)() * cand.length)];
  R.histoires.push(id);
  R.file.push({ quoi: 'histoire', id, cle: cleDe(HISTOIRES[id].si(F).ref) });
}

/** Les joueurs dont l'édition peut monter, et ceux qui avancent une pièce de ton banc. */
export const aMonter = R => R.eff.filter(c => c.ed < REGLE.editionMax);

/* ---- LES GESTES ---- */
const devant = (R, quoi) => exiger(R.file[0] && R.file[0].quoi === quoi && R.file[0], 'ce n\'est pas le moment');
const payer = (R, prix) => { exiger(R.jetons >= prix, 'pas assez de jetons'); R.jetons -= prix; };
const suivant = R => { R.file.shift(); };
const poserPiece = (R, id, sort) => {
  if (R.banc.length >= CASES_DU_BANC) { exiger(R.banc.includes(sort), 'ton banc est plein : choisis la pièce qui sort'); R.banc = R.banc.map(x => (x === sort ? id : x)); } else R.banc.push(id);
};
const ACTIONS = {
  /* Lu : le quart, le bilan, une annonce, le classeur. */
  lu(R, a, ctx) {
    const x = exiger(['quart', 'bilan', 'annonce', 'classeur'].includes(sceneDe(R)) && R.file[0], 'rien à lire');
    if (x.quoi === 'classeur') for (const ref of x.refs) entrer(R, ctx, ref);
    suivant(R);
  },
  piece(R, a) {
    const x = devant(R, 'piece');
    if (a.id === null) { exiger(x.pourquoi !== 'depart', 'ton banc part de ses pièces'); R.jetons += REGLE.jetons.passer; } else { exiger(x.choix.includes(a.id), 'pas offerte'); poserPiece(R, a.id, a.sort); }
    suivant(R);
  },
  carte(R, a) {
    const x = devant(R, 'carte');
    if (a.id !== null) { exiger(x.choix.includes(a.id), 'pas offerte'); R.paquet.push(a.id); } else R.jetons += REGLE.jetons.passer;
    suivant(R);
  },
  /* Au repêchage : un joueur du vestiaire, ou un autre vestiaire. */
  signer(R, a, ctx) {
    const x = devant(R, 'vestiaire');
    const j = exiger(signablesDe(R, ctx, x).find(y => y.ref.n === a.n && y.r === a.r), `${a.n} ne se signe pas`);
    entrer(R, ctx, j.ref);
    suivant(R);
    if (R.eff.length === EFFECTIF) R.file.push({ quoi: 'passage', vers: 'printemps' });
  },
  relancer(R) {
    const x = exiger(R.file[0] && ['vestiaire', 'offre'].includes(R.file[0].quoi) && R.file[0], 'rien à relancer');
    if (x.quoi === 'vestiaire') { exiger(R.relances > 0, 'plus de relance'); R.relances--; } else payer(R, prixDeRelance(x));
    x.essai++;
    x.pret = false;
  },
  /* Une offre : un des trois, à la place de quelqu'un ; ou personne. */
  prendre(R, a, ctx) {
    const x = devant(R, 'offre');
    if (a.cle === null) { if (!x.pochette) R.jetons += REGLE.jetons.passer; suivant(R); return; }
    const ref = exiger(x.refs.find(y => cleDe(y) === a.cle), 'pas offert');
    const c = contratDe(ctx, ref);
    exiger(placesPour(R, c).some(p => p.sort === (a.sort || null)), 'au-dessus du plafond');
    entrer(R, ctx, ref, a.sort || null);
    suivant(R);
  },
  histoire(R, a) {
    const x = devant(R, 'histoire');
    const [, , fait] = exiger(HISTOIRES[x.id].choix[a.choix], 'pas une réponse');
    if (fait.jetons < 0) payer(R, -fait.jetons); else R.jetons += fait.jetons || 0;
    const lui = R.eff.find(c => cleDe(c.ref) === x.cle);
    const borner = v => Math.max(0, Math.min(REGLE.fraicheur, v));
    if (lui && fait.lui) lui.f = borner(lui.f + fait.lui);
    if (lui && fait.ed) lui.ed = Math.min(REGLE.editionMax, lui.ed + fait.ed);
    if (fait.tous) for (const c of R.eff) c.f = borner(c.f + fait.tous);
    if (fait.plafond) R.plafond += fait.plafond;
    suivant(R);
    if (fait.carte) R.file.unshift({ quoi: 'carte', cle: `histoire-${x.id}` });
  },
  /* Le marché du quart : une pièce, une carte à monter, une carte de match ; une de chaque. */
  acheter(R, a) {
    const x = devant(R, 'marche');
    exiger(!x.achats.includes(a.quoi), 'un seul par marché');
    if (a.quoi === 'piece') { exiger(x.piece.includes(a.id), 'pas offerte'); exiger(R.banc.length < CASES_DU_BANC || R.banc.includes(a.sort), 'ton banc est plein : choisis la pièce qui sort'); payer(R, REGLE.prix.piece); poserPiece(R, a.id, a.sort); }
    else if (a.quoi === 'monter') { const c = exiger(aMonter(R).find(y => cleDe(y.ref) === a.id), 'il ne monte plus'); payer(R, REGLE.prix.monter); c.ed++; }
    else if (a.quoi === 'carte') { exiger(x.carte.includes(a.id), 'pas offerte'); payer(R, REGLE.prix.carte); R.paquet.push(a.id); }
    else if (a.quoi === 'retirer') { exiger(R.paquet.length > 8 && R.paquet.includes(a.id), 'huit cartes au moins'); payer(R, REGLE.prix.carte); R.paquet.splice(R.paquet.indexOf(a.id), 1); }
    else exiger(false, 'rien de tel au marché');
    x.achats.push(a.quoi);
  },
  fermer(R) { devant(R, 'marche'); suivant(R); },
  /* La pochette du quart : trois joueurs, on en signe un par l'échange. */
  pochette(R) {
    exiger(sceneDe(R) === 'soir' && R.quart && !R.quart.pochette, 'une pochette par quart');
    payer(R, REGLE.prix.pochette);
    R.quart.pochette = true;
    R.file.push({ quoi: 'offre', cle: `pochette-${R.quart.n}`, essai: 0, pochette: true });
  },
  affiche(R, a) {
    const Q = exiger(sceneDe(R) === 'soir' && R.quart, 'pas le moment'), j = a.jour;
    if (Q.affiches.includes(j)) { exiger(j >= R.L.jour, 'elle est jouée'); Q.affiches = Q.affiches.filter(x => x !== j); return; }
    exiger(!R.L.series && !R.T && j >= R.L.jour && j < Q.fin && j !== Q.rival && j !== Q.elite, 'pas ce soir-là');
    exiger(Q.affiches.length < REGLE.affiches + R.fx.affiche, 'plus d\'affiche à poser');
    Q.affiches.push(j);
  },
  enjeu(R) { exiger(sceneDe(R) === 'soir' && R.quart && R.L.jour === R.quart.elite && !R.L.series && !R.T, 'pas ce soir-là'); R.quart.enjeu = !R.quart.enjeu; },
  aligner(R, a) {
    exiger(sceneDe(R) === 'soir', 'pas pendant une partie');
    const c = exiger(R.eff.find(x => cleDe(x.ref) === a.cle), 'il n\'est pas chez toi');
    R.cinq = { ...R.cinq, [c.r]: a.cle };
  },
  /* La partie de ce soir : un soir ordinaire se joue d'un coup ; un gros match s'ouvre au premier arrêt. */
  jouer(R, a, ctx) {
    exiger(sceneDe(R) === 'soir', 'pas le moment');
    const s = exiger(taSerieDe(R), 'aucune partie à jouer');
    const C = competDe(R), adv = adversaireDe(R);
    preparerSoir(R);
    const monte = REGLE.etapes[quartNo(R)] + (R.T ? REGLE.tournoi : 0) + R.fx.etapes;
    C.equipes[adv.i] = { ...adv.eq, effets: { combat: monte } };
    repecherPartie(C, s, ctx.classes, a.rp ? { mesBans: a.rp.bans, mesChoix: a.rp.choix } : {});
    if (!sorteDe(R)) { conclure(R); return; }
    const contexte = contexteDuMatch(R);
    R.match = { sorte: sorteDe(R), k: 0, tours: [[]], contexte, main: [], pioche: brasser(R.paquet, contexte.graine) };
    piger(R.match, MAIN_DEPART + R.fx.main);
    rejouerLeMatch(R);
  },
  /* Une carte de ta main, à cet arrêt. */
  appel(R, a) {
    const M = exiger(sceneDe(R) === 'match' && R.match, 'aucune partie en cours');
    const x = exiger(mainDuMatch(M).find(y => y.cle === a.cle), 'pas dans ta main');
    exiger(!x.refus, x.refus);
    M.tours[M.k].push(a.cle);
    M.main.splice(M.main.indexOf(a.cle), 1);
    piger(M, CARTES[a.cle].pige || 0);
    rejouerLeMatch(R);
  },
  /* On rejoue : jusqu'au prochain arrêt, ou jusqu'au bout (`fin` : les arrêts qui restent se passent). */
  reprendre(R, a) {
    const M = exiger(sceneDe(R) === 'match' && R.match, 'aucune partie en cours');
    if (a.fin) { while (M.k < ARRETS.length - 1 && M.f.duree > ARRETS[M.k + 1]) { M.k++; M.tours.push([]); rejouerLeMatch(R); } conclure(R); return; }
    if (M.k === ARRETS.length - 1 || M.f.duree <= ARRETS[M.k + 1]) { conclure(R); return; }
    M.k++;
    M.tours.push([]);
    piger(M, PIGE);
    rejouerLeMatch(R);
  },
};
/** Le prix de la relance d'une offre : la première, puis le double. */
export const prixDeRelance = x => REGLE.prix.relance * 2 ** x.essai;

/** Joue un geste et l'inscrit au journal ; refusé, il lance une erreur et rien ne change. */
export function appliquerSaison(R, a, ctx) {
  exiger(ACTIONS[a.t], `geste inconnu : ${a.t}`);
  ACTIONS[a.t](R, a, ctx);
  R.log.push(JSON.parse(JSON.stringify(a)));
  preparer(R, ctx);
  return R;
}
