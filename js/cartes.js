/*
 * LE MATCH À CARTES (Cap 82-0, V35 à V40 ; docs/refonte-saison.md). Un gros match s'arrête quatre fois ; à chaque
 * arrêt, ton coach joue des cartes de sa main. Une carte est un ordre qu'une vraie équipe se donne au vocal : elle
 * passe par les canaux du moteur (js/canaux.js), à partir de cette minute-là, pour le temps qu'elle dit.
 *
 *   les appels    ce qu'un arrêt permet de dépenser (`BUDGET`) ; une carte en coûte de 0 à 3 ;
 *   la main       `MAIN_DEPART` cartes au départ, `PIGE` à chaque arrêt suivant, `MAIN_MAX` au plus ; ce qu'on ne
 *                 joue pas reste en main ;
 *   le badge      une carte nomme un métier : si un joueur du cinq le porte, elle pèse moitié plus (★) ;
 *   l'intention   l'adversaire annonce ce qu'il prépare ; la carte qui le contre lui en enlève les trois quarts.
 *
 * Pur : la main se tire de la graine de la partie. L'effet de chaque carte est borné par scripts/check_cartes.mjs.
 */
import { hasard, graineDe } from './hasard.js';

/* Les minutes où la partie s'arrête, et les appels de chacun. */
export const ARRETS = [0, 7, 14, 24];
export const BUDGET = [2, 3, 3, 4];
export const MAIN_DEPART = 4;
export const PIGE = 2;
export const MAIN_MAX = 7;
const FORT = 1.5;           // une carte dont le badge est au cinq
const RESTE_CONTRE = 0.25;  // ce qui reste d'une intention contrée
const FIN = 99;             // une carte qui dure jusqu'à la fin

/*
 * LES CARTES. `cout` en appels ; `arrets` : où elle se joue ; `duree` en minutes ; `metier` : le badge (js/cotes.js) qui la
 * rend forte ; `si(etat)` et `siDit` : sa condition, lue dans la partie en cours ; `contre` : l'intention qu'elle contre ;
 * `fait` : ce qu'elle fait, en mots.
 */
const c = (ico, nom, cout, arrets, duree, metier, effet, fait, plus = {}) => ({ ico, nom, cout, arrets, duree, metier, effet, fait, ...plus });
export const CARTES = {
  visite: c('⚡', 'Visite au haut', 1, [0, 1], 7, 'Ganker', { ligne: 0.2 }, 'Des lignes plus fortes'),
  geler: c('🧊', 'Geler la vague', 1, [0, 1], 7, 'Bourreau de ligne', { ligne: 0.17, rythme: 0.85 }, 'Des lignes plus fortes, moins de combats', { contre: 'gank' }),
  pression: c('🪓', 'Pousser les vagues', 1, [0, 1], 7, 'Pousseur', { ligne: 0.1, split: 0.6 }, 'Des plaques et des tours tôt'),
  invasion: c('🌲', 'L\'invasion à cinq', 2, [0], 6, 'Engageur', { combat: 0.32, ligne: 0.08, rythme: 1.15 }, 'Du sang dès le début'),
  balises: c('👁️', 'Balises profondes', 1, [0, 1, 2], 9, 'Gardien de la vision', { objectifs: 0.24, ligne: 0.1 }, 'De meilleurs objectifs, des lignes averties', { contre: 'gank' }),
  plongee: c('🗡️', 'La plongée à trois', 2, [1], 7, 'Assassin', { ligne: 0.26, combat: 0.12, rythme: 1.15 }, 'Des éliminations sous la tour'),
  ferme: c('🌾', 'La ferme tranquille', 1, [0, 1], FIN, 'Fermier', { tardif: 0.36, combat: 0.07, rythme: 0.97 }, 'Plus fort tard, plus calme tôt'),
  heraut: c('🦀', 'Le héraut d\'abord', 2, [1], 8, 'Combattant', { heraut: 2, siege: 1.1, split: 0.9, combat: 0.08 }, 'Le héraut, puis une tour', { depuis: 2016 }),
  fleuve: c('🐉', 'Le fleuve à nous', 1, [1, 2], 8, 'Chasseur d\'objectifs', { dragons: 1.5, combat: 0.07 }, 'Des dragons, et le fleuve tenu', { contre: 'dragons' }),
  empiler: c('🐲', 'On empile les dragons', 2, [2], 10, 'Chasseur d\'objectifs', { dragons: 2.2, combat: 0.1 }, 'Beaucoup de dragons', { contre: 'dragons', si: e => e.dragons >= 0, siDit: 'pas en retard aux dragons' }),
  ame: c('🌊', 'Tout pour l\'âme', 3, [3], 10, 'Omniprésent', { dragons: 2.4, combat: 0.34 }, 'Les dragons, et le combat autour', { si: e => e.dragons >= 1, siDit: 'en avance aux dragons' }),
  rotation: c('🔄', 'La rotation éclair', 1, [1, 2], 8, 'Omniprésent', { combat: 0.18, rythme: 1.08 }, 'Des combats en surnombre'),
  prise: c('🪝', 'La prise', 2, [2, 3], 8, 'Engageur', { combat: 0.28, rythme: 1.1 }, 'On attrape celui qui traîne', { contre: 'siege' }),
  front: c('🛡️', 'La ligne de front', 2, [2, 3], 9, 'Première ligne', { combat: 0.23 }, 'De meilleurs combats à cinq', { contre: 'plongeon' }),
  solitaire: c('🚶', 'Pousser en solitaire', 1, [2, 3], 10, 'Pousseur', { split: 1.4, combat: -0.05 }, 'Des tours de côté, à quatre ailleurs'),
  siege: c('🏰', 'Le siège', 2, [2, 3], 10, 'Mage de contrôle', { siege: 1.25, split: 0.9, combat: 0.06 }, 'Les tours tombent', { si: e => e.avance > 0, siDit: 'en avance à l\'or' }),
  quatreUn: c('✂️', 'Le quatre-un', 3, [2, 3], 12, 'Combattant', { split: 2.2, siege: 1.15, objectifs: 0.15 }, 'La carte ouverte de deux côtés'),
  nettoyer: c('🧹', 'Nettoyer la vision', 1, [2, 3], 9, 'Gardien de la vision', { objectifs: 0.26, combat: 0.08 }, 'De meilleurs objectifs, et personne dans ton dos', { contre: 'nashor' }),
  voix: c('🧩', 'Une seule voix', 1, [0, 1, 2, 3], FIN, 'Chef d\'orchestre', { combat: 0.05, objectifs: 0.06 }, 'Un peu de tout, jusqu\'à la fin'),
  nashor: c('🟣', 'Le Nashor à découvert', 2, [3], 9, 'Chasseur d\'objectifs', { nashor: 2.2, combat: 0.14 }, 'Le Nashor', { contre: 'nashor' }),
  appat: c('🪤', 'L\'appât du Nashor', 3, [3], 9, 'Le rocher', { nashor: 1.4, combat: 0.38 }, 'Ils viennent, on les attend', { si: e => e.avance < 0, siDit: 'en retard à l\'or' }),
  finir: c('🔨', 'On finit', 2, [3], 10, 'Carry', { fin: 1.2, siege: 1.2, combat: 0.2 }, 'La partie se ferme', { si: e => e.avance > 2000, siDit: 'en avance de 2 000 d\'or' }),
  tenir: c('🧱', 'Tenir la base', 1, [2, 3], 10, 'Le rocher', { fin: 0.75, tardif: 0.2, combat: 0.05 }, 'On étire, on attend notre heure', { contre: 'siege', si: e => e.avance < 0, siDit: 'en retard à l\'or' }),
  tireur: c('💎', 'Tout au tireur', 2, [2, 3], FIN, 'Hypercarry', { tardif: 0.38, combat: 0.06 }, 'Plus la partie dure, plus il pèse'),
  gardeDuCorps: c('✨', 'Les gardes du corps', 1, [2, 3], 9, 'Enchanteur', { combat: 0.13 }, 'Ton tireur reste en vie', { contre: 'plongeon' }),
  remontee: c('📈', 'La remontée', 3, [2, 3], 10, 'Chef d\'orchestre', { combat: 0.4, rythme: 1.12, nashor: 0.6 }, 'Le grand combat, tout ou rien', { si: e => e.avance < -2000, siDit: 'en retard de 2 000 d\'or' }),
  etouffer: c('🕸️', 'Étouffer la carte', 2, [2, 3], 10, 'Mage de contrôle', { objectifs: 0.3, split: 0.6, rythme: 0.85 }, 'Ils ne sortent plus de leur base', { contre: 'plongeon', si: e => e.avance > 1500, siDit: 'en avance de 1 500 d\'or' }),
  fatal: c('🎯', 'Le coup fatal', 2, [3], 9, 'Assassin', { combat: 0.34, rythme: 1.05 }, 'Leur porteur tombe en premier'),
  fetiche: c('🎭', 'Le champion fétiche', 1, [0], FIN, 'Bassin profond', { confort: 0.06, ligne: 0.06 }, 'La fatigue et l\'inconfort pèsent moins'),
  pause: c('⏸️', 'La pause tactique', 0, [0, 1, 2, 3], 0, null, null, 'Pige deux cartes de plus', { pige: 2 }),
};
export const PAQUET_DEPART = ['visite', 'geler', 'pression', 'balises', 'fleuve', 'rotation', 'front', 'solitaire', 'nettoyer', 'voix', 'nashor', 'pause'];

/* LES INTENTIONS de l'adversaire, ce qu'il annonce à un arrêt : [icône, en mots, ses canaux, les arrêts où elle vient]. */
export const INTENTIONS = {
  gank: ['🐺', 'Leur jungler vit dans tes lignes', { ligne: 0.24, rythme: 1.1 }, [0, 1]],
  dragons: ['🐉', 'Ils se placent au fleuve, pour les dragons', { dragons: 1.6, objectifs: 0.1 }, [1, 2]],
  plongeon: ['💥', 'Ils cherchent ton tireur dans chaque combat', { combat: 0.2, rythme: 1.12 }, [2, 3]],
  siege: ['🏰', 'Ils poussent les côtés et assiègent', { split: 1.3, siege: 1.15, combat: 0.06 }, [2, 3]],
  nashor: ['🟣', 'Ils tournent autour du Nashor', { nashor: 1.7, combat: 0.1 }, [3]],
};
/* Ce qu'une vraie équipe prenait de plus que son split : l'intention qui lui vient plus souvent. */
const IDENTITES = { dragons: 'dragons', nashor: 'barons', siege: 'tours' };
export function identiteDe(split, e) {
  const par = (eq, o) => (eq.obj && eq.obj[o] && eq.obj[o][1] ? eq.obj[o][0] / eq.obj[o][1] : null);
  let mieux = null;
  for (const [id, o] of Object.entries(IDENTITES)) {
    const sien = par(e, o);
    const xs = split.equipes.map(x => par(x, o)).filter(x => x !== null);
    if (sien === null || !xs.length) continue;
    const ecart = sien / (xs.reduce((s, x) => s + x, 0) / xs.length || 1) - 1;
    if (ecart > 0.1 && (!mieux || ecart > mieux.ecart)) mieux = { id, ecart };
  }
  return mieux && mieux.id;
}

/** L'intention de l'adversaire à l'arrêt `k` : tirée de la graine de la partie, son identité deux fois plus souvent. */
export function intentionA(graine, k, identite) {
  const cand = Object.keys(INTENTIONS).filter(id => INTENTIONS[id][3].includes(k));
  const poids = [...cand, ...(cand.includes(identite) ? [identite, identite] : [])];
  return poids[Math.floor(hasard(graineDe(graine, `intention-${k}`))() * poids.length)];
}

/** La partie telle qu'elle est à la minute `t`, vue du camp `camp` : { t, avance, dragons, tours, k, fini }. */
export function etatA(f, camp, t) {
  const compte = quoi => f.fil.reduce((s, x) => s + (x.quoi === quoi && x.t <= t ? (x.camp === camp ? 1 : -1) : 0), 0);
  const or = t >= 1 && f.courbe.length ? f.courbe[Math.min(f.courbe.length, Math.floor(t)) - 1] : 0;
  return { t, avance: camp ? -or : or, dragons: compte('dragon'), tours: compte('tour'), k: compte('elim'), fini: f.duree <= t };
}

const PALIERS = { Bronze: 1, Argent: 2, Or: 3, Platine: 4 };
/** Qui porte le métier d'une carte dans le cinq ([{ n, badges }]) : le nom du mieux badgé, ou null. */
export function porteurDe(cle, cinq) {
  const m = CARTES[cle].metier;
  let mieux = null;
  for (const j of cinq) for (const b of j.badges) if (b.nom === m && (!mieux || PALIERS[b.palier] > mieux.p)) mieux = { n: j.n, p: PALIERS[b.palier] };
  return mieux && mieux.n;
}

const MULTIPLIE = new Set(['rythme', 'siege', 'fin']);
const ROLES = ['haut', 'jungle', 'milieu', 'bas', 'soutien'];
/* Un effet à un autre poids : les canaux qui s'ajoutent se multiplient, ceux qui se multiplient s'élèvent. */
const peser = (effet, w) => Object.fromEntries(Object.entries(effet).map(([k, v]) => [k, k === 'confort' ? Object.fromEntries(ROLES.map(r => [r, v * w])) : MULTIPLIE.has(k) ? v ** w : v * w]));

/** Pourquoi une carte ne se joue pas à cet arrêt (null : elle se joue). `reste` : les appels qui restent. */
export function refusDe(cle, k, etat, reste, annee) {
  const x = CARTES[cle];
  if (!x.arrets.includes(k)) return `à ${x.arrets.map(a => (ARRETS[a] ? `${ARRETS[a]} min` : 'l\'ouverture')).join(', ')}`;
  if (x.depuis && annee < x.depuis) return `pas de héraut en ${annee}`;
  if (x.si && !x.si(etat)) return x.siDit;
  return x.cout > reste ? `${x.cout} appels` : null;
}

/**
 * LES APPELS d'une partie, tels que js/sim.js les joue : l'intention de l'adversaire à chaque arrêt atteint (contrée ou
 * non), et tes cartes. `tours` : par arrêt, les cartes jouées ; `contexte` : { graine, eux (leur numéro), identite, cinq }.
 */
export function appelsDe(tours, { graine, eux, identite, cinq }) {
  const out = [];
  tours.forEach((jouees, k) => {
    const t = ARRETS[k], id = intentionA(graine, k, identite);
    const contree = jouees.some(x => CARTES[x].contre === id);
    out.push({ t, eq: eux, duree: (ARRETS[k + 1] ?? t + 12) - t, effet: peser(INTENTIONS[id][2], contree ? RESTE_CONTRE : 1) });
    for (const x of jouees) if (CARTES[x].effet) out.push({ t, eq: 0, duree: CARTES[x].duree, effet: peser(CARTES[x].effet, porteurDe(x, cinq) ? FORT : 1) });
  });
  return out;
}

/** Le paquet d'une partie, brassé de sa graine. */
export function brasser(paquet, graine) {
  const de = hasard(graineDe(graine, 'paquet'));
  const p = [...paquet];
  for (let i = p.length - 1; i > 0; i--) { const k = Math.floor(de() * (i + 1)); [p[i], p[k]] = [p[k], p[i]]; }
  return p;
}
