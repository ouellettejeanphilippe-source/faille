/*
 * LE BANC DE TON COACH (Cap 82-0, js/pieces.js) : cinq places, pour la run. Une pièce est une façon de jouer que ton
 * équipe apprend : elle compte les badges de tes dix signés (Bronze 1, Argent 2, Or 3, Platine 4, un de plus par
 * édition), et monte de marche en marche. Sous la première, elle ne fait rien : on bâtit pour elle.
 *
 * Son effet passe par les canaux du moteur, à chaque partie. Les seuils sont posés pour dix signés, sur les effectifs des
 * robots (scripts/mesure_saison.mjs) ; check_cartes borne la force d'un banc plein.
 */
export const CASES_DU_BANC = 5;
export const PALIERS = { Bronze: 1, Argent: 2, Or: 3, Platine: 4 };
/* Ce que vaut chaque marche, en part de l'effet entier. */
const PARTS = [0, 0.4, 0.7, 1];

const p = (ico, nom, badges, seuils, effet, fait) => ({ ico, nom, badges, seuils, effet, fait });
export const PIECES = {
  bourreaux: p('🗡️', 'L\'école des lignes', ['Bourreau de ligne', 'Pousseur'], [3, 7, 11], { ligne: 0.22 }, 'De meilleures lignes'),
  melee: p('💥', 'La mêlée', ['Combattant', 'Assassin'], [3, 6, 10], { combat: 0.15, rythme: 1.05 }, 'Plus de combats, et mieux joués'),
  front: p('🛡️', 'Le mur', ['Première ligne', 'Engageur'], [3, 7, 11], { combat: 0.1, objectifs: 0.14 }, 'Des combats et des objectifs tenus'),
  fleuve: p('🐉', 'Les gardiens du fleuve', ['Chasseur d\'objectifs', 'Gardien de la vision'], [3, 6, 10], { dragons: 1.1, objectifs: 0.16 }, 'Des dragons et des objectifs'),
  tardif: p('💎', 'La patience', ['Hypercarry', 'Carry', 'Fermier'], [3, 7, 11], { tardif: 0.45, combat: 0.09 }, 'Plus forts passé 25 minutes'),
  rodeurs: p('⚡', 'Les rôdeurs', ['Ganker', 'Omniprésent'], [3, 6, 10], { ligne: 0.13, combat: 0.07, rythme: 1.08 }, 'Du renfort dans chaque ligne'),
  increvables: p('🪨', 'Les increvables', ['Le rocher', 'Enchanteur'], [3, 6, 10], { combat: 0.13, fin: 0.94 }, 'Ils meurent moins, les parties durent'),
  tete: p('🧩', 'La tête', ['Chef d\'orchestre', 'Mage de contrôle'], [3, 6, 10], { nashor: 1.1, siege: 1.05, combat: 0.1 }, 'Le Nashor, puis les tours'),
  touche: p('🎭', 'Les touche-à-tout', ['Bassin profond'], [2, 5, 8], { confort: 0.08, combat: 0.04 }, 'La fatigue et l\'inconfort pèsent moins'),
};

/** Ce qu'une pièce compte chez toi : la somme des paliers de ses badges sur ton effectif ([{ badges, ed }]). */
export const compteDe = (id, eff) => eff.reduce((s, j) => s + j.badges.reduce((t, b) => t + (PIECES[id].badges.includes(b.nom) ? PALIERS[b.palier] + (j.ed || 0) : 0), 0), 0);
/** La marche d'une pièce (0 à 3), et ce qui manque pour la suivante (null au sommet). */
export function marcheDe(id, eff) {
  const n = compteDe(id, eff);
  const m = PIECES[id].seuils.filter(s => n >= s).length;
  return { n, m, manque: m < 3 ? PIECES[id].seuils[m] - n : null };
}

const MULTIPLIE = new Set(['rythme', 'siege', 'fin']);
const ROLES = ['haut', 'jungle', 'milieu', 'bas', 'soutien'];
/** Les canaux d'un banc, chaque pièce à sa marche. */
export const effetsDuBanc = (banc, eff) => banc.map(id => {
  const w = PARTS[marcheDe(id, eff).m];
  if (!w) return null;
  return Object.fromEntries(Object.entries(PIECES[id].effet).map(([k, v]) => [k, k === 'confort' ? Object.fromEntries(ROLES.map(r => [r, v * w])) : MULTIPLIE.has(k) ? v ** w : v * w]));
}).filter(Boolean);
