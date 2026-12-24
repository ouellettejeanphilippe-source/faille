/*
 * LA ROULETTE DU 18-0 : un tour par case, puis deux relances de chaque sorte
 * par repêchage ; ton cinq sous le plafond ; les neuf adversaires sortis de la
 * même roulette. Le DG de la saison est dans js/saison.js.
 */
import { piger } from './hasard.js';
import { PLAFOND, signable } from './cotes.js';

const ROLES = ['haut', 'jungle', 'milieu', 'bas', 'soutien'];

/* ---- LA ROULETTE ---- */
export const RELANCES = { split: ['Autre split', 2], equipe: ['Autre équipe', 2], passer: ['Passer', 2] };
const ESSAIS = 20;

/** Les rôles encore vides d'un effectif. */
export const libresDe = eff => ROLES.filter(r => !eff.cinq[r]);
/** Ce que coûte ton cinq. */
export const masseDe = eff => Object.values(eff.cinq).reduce((s, c) => s + c.cout, 0);

/** Les joueurs d'un vestiaire qu'on peut signer : un rôle vide, et le reste du plafond paie les cases vides. */
export function signables(eff, equipe, profils) {
  const l = libresDe(eff);
  const reste = PLAFOND - masseDe(eff);
  return equipe.joueurs.filter(j => l.includes(j.r) && signable(profils.get(j).cout, reste, l.length));
}

/**
 * UN TOUR DE ROULETTE : { id, e } d'un vestiaire où quelqu'un se signe, ou null.
 * `mode` : 'tour' (un split et une équipe neufs), 'split' (la même équipe dans un
 * autre split si elle y est, sinon une autre), 'equipe' (le même split), 'passer'.
 * `lire(id)` rend (ou promet) { split, profils }.
 */
export async function tirer(de, ids, lire, eff, mode, courant) {
  for (let essai = 0; essai < ESSAIS; essai++) {
    const id = mode === 'equipe' ? courant.id : piger(ids.filter(x => mode === 'tour' || ids.length < 2 || x !== courant.id), de);
    const { split, profils } = await lire(id);
    const meme = mode === 'split' ? split.equipes.find(e => e.nom === courant.e) : null;
    const autres = mode === 'equipe' ? split.equipes.filter(e => e.nom !== courant.e) : split.equipes;
    const e = meme || piger(autres, de);
    if (e && signables(eff, e, profils.joueurs).length) return { id, e: e.nom };
  }
  return null;
}

/** Les neuf adversaires : des vraies équipes qui ont leurs cinq rôles, chacune une fois. */
export async function tirerAdversaires(de, ids, lire, equipeReelle, n = 9) {
  const out = [];
  const vus = new Set();
  for (let essai = 0; out.length < n && essai < 200; essai++) {
    const id = piger(ids, de);
    const { split, profils, tempo } = await lire(id);
    const e = piger(split.equipes, de);
    if (vus.has(`${id}|${e.nom}`) || !equipeReelle(split, e, profils, tempo)) continue;
    vus.add(`${id}|${e.nom}`);
    out.push({ id, e: e.nom });
  }
  return out;
}

/** La clé d'un contrat : son split, son équipe, son nom, son rôle (un joueur peut en tenir deux dans un split). */
export const cleDe = ref => `${ref.id}|${ref.e}|${ref.n}|${ref.r}`;
