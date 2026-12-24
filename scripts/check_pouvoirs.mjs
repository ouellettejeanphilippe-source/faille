/*
 * CE QUI JOUE SANS CARTE, MESURÉ EN PAIRES (la règle de Cap 82-0) : les pouvoirs de ton coach, les liens d'origine, le
 * repêchage des champions. La même ligue de dix vraies équipes jouée sous la même graine, l'effet donné aux équipes
 * paires puis aux impaires (scripts/lib/paires.mjs) : la force des équipes s'annule, il reste l'effet. Les ligues, les
 * graines et les bornes sont celles de l'ancien check_rogue.
 *
 * Par saison de 18 parties : un lien rapporte au plus MAX_V[rareté] ; un pouvoir, MAX_V.rare, il joue dans 25 à 75 % des
 * parties et se VOIT dans celles où il joue ; le coach entier (ses trois), MAX_V.legendaire ; le repêchage automatique ne
 * penche pas, ±MAX_V.commune. Les cartes et les pièces ont leur juge : check_cartes.
 *
 *   node scripts/check_pouvoirs.mjs           (une demi-minute)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { banc } from './lib/paires.mjs';
import { REFERENCE, choixParDefaut, classesDe, confort, effetsDeComposition, repecherPartie } from '../js/repechage.js';
import { COACHS, LIENS, liensDe } from '../js/rogue.js';
import { ROLES } from '../js/canaux.js';
import { lireSplits } from './lib/vestiaires.mjs';
import { exiger, borne, informer, verdict } from './verdict.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const { classes } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/champions.json'), 'utf8'));
const splits = lireSplits();
const LIGUES = 12, MAX_V = { commune: 0.6, peu: 1, rare: 1.5, legendaire: 2.5 };
const ecrire = f => `durée ${f.duree.toFixed(2)} min, élim. ${f.k.toFixed(2)}, tours ${f.tours.toFixed(2)}, objectifs ${f.objectifs.toFixed(2)} (les siens ${f.nosObjectifs.toFixed(2)})`;
const effetsDuRepechage = (e, choix) => ({ ...effetsDeComposition(classesDe(choix, classes)), confort: Object.fromEntries(ROLES.map(r => [r, confort(e.cinq[r], choix[r])])) });

if (splits.length) {
  const { mesurer } = banc(splits, LIGUES);
  /* Le témoin : sans effet, les passes sont identiques. */
  const temoin = mesurer({ effet: null });
  exiger('sans effet, les deux passes sont identiques', temoin.dv === 0 && Object.values(temoin.forme).every(x => x === 0), `ΔV ${temoin.dv}`);

  /* Les liens d'origine, comme des cartes de leur rareté. */
  for (const [ico, nom, rarete, eff] of Object.values(LIENS)) {
    const m = mesurer({ effet: eff });
    borne(`${ico} ${nom} (${rarete}) : victoires de plus par saison`, m.dv, -MAX_V[rarete], MAX_V[rarete]);
    informer(`${ico} ${nom} : la forme`, ecrire(m.forme));
  }

  /*
   * Les coachs : chaque pouvoir seul, puis les trois ensemble (le dernier quart de l'année), sans carte. Un pouvoir ne frappe
   * qu'une phase : il se voit sur SA signature, les parties où il joue.
   */
  const SIGNE_POUVOIR = {
    traque: ['k', 0.5], curee: ['duree', -0.5], carnage: ['k', 0.5],
    controle: ['nos_dragons', 0.25], vision: ['nos_herauts', 0.1], baron: ['nos_barons', 0.15],
    ferme: ['k', -0.5], endurance: ['duree', 0.5], dernierMot: ['k', 0.5],
    siege: ['nos_tours', 0.3], beton: ['nos_herauts', 0.1], percee: ['duree', -0.5],
  };
  for (const [id, co] of Object.entries(COACHS)) {
    for (const x of co.pouvoirs) {
      const m = mesurer({ pouvoirs: [x], pouvoir: x.id });
      borne(`${co.ico} ${x.nom} (${x.condition}) : victoires de plus`, m.dv, -MAX_V.rare, MAX_V.rare);
      borne(`${co.ico} ${x.nom} : la part des parties où il joue`, m.joue, 0.25, 0.75);
      const [cle, seuil] = SIGNE_POUVOIR[x.id];
      exiger(`${co.ico} ${x.nom} se voit les parties où il joue : ${cle}`, Math.sign(m.forme[cle]) === Math.sign(seuil) && Math.abs(m.forme[cle]) >= Math.abs(seuil), `${m.forme[cle].toFixed(2)} par partie (au moins ${seuil})`);
    }
    const m = mesurer({ pouvoirs: co.pouvoirs });
    borne(`${co.ico} ${co.nom}, ses trois pouvoirs : victoires de plus`, m.dv, -MAX_V.legendaire, MAX_V.legendaire);
    informer(`${co.ico} ${co.nom}, ses trois pouvoirs : la forme`, ecrire(m.forme));
  }

  /* Le repêchage. */
  const eqs = splits.flatMap(s => [...s.equipes.values()]);
  const ref = {};
  for (const e of eqs) for (const [k, v] of Object.entries(classesDe(choixParDefaut(e, new Set()), classes))) ref[k] = (ref[k] || 0) + v / eqs.length;
  exiger('la composition de référence est celle des vraies équipes', Object.keys(REFERENCE).every(k => Math.abs(ref[k] - REFERENCE[k]) < 0.02),
    Object.entries(ref).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '));
  // Deux joueurs d'une équipe ne prennent pas le même champion : le second perd un peu, et c'est rare.
  const doublons = eqs.filter(e => Object.values(effetsDuRepechage(e, choixParDefaut(e, new Set())).confort).some(x => x !== 0));
  borne('sans bannissement, la part des équipes dont un joueur perd du confort', doublons.length / eqs.length, 0, 0.1);
  // Une classe de plus que la moyenne, toutes les autres à la moyenne : la forme qu'elle donne.
  for (const cl of Object.keys(REFERENCE)) {
    const c = classesDe({}, classes);
    for (const k of Object.keys(REFERENCE)) c[k] = REFERENCE[k] + (k === cl ? 1 : 0);
    const m = mesurer({ effet: effetsDeComposition(c) });
    borne(`un ${cl} de plus au repêchage : victoires de plus`, m.dv, -MAX_V.commune, MAX_V.commune);
    informer(`un ${cl} de plus : la forme`, ecrire(m.forme));
  }
  // Le repêchage automatique, des deux côtés, dans chaque série où joue une équipe traitée.
  const auto = (L, s, traitee) => {
    if (traitee(s.a)) repecherPartie(L, s, classes, { toi: s.a });
    else if (traitee(s.b)) repecherPartie(L, s, classes, { toi: s.b });
  };
  const m = mesurer({ serie: auto });
  borne('le repêchage automatique ne penche pas : victoires de plus', m.dv, -MAX_V.commune, MAX_V.commune);
  informer('le repêchage automatique : la forme', ecrire(m.forme));
  // Les bannissements seuls : l'équipe traitée bannit, l'adversaire ne bannit rien.
  const bansSeuls = (L, s, traitee) => {
    const toi = traitee(s.a) ? s.a : traitee(s.b) ? s.b : null;
    if (toi === null) return;
    const lui = s.a === toi ? s.b : s.a;
    repecherPartie(L, s, classes, { toi, mesChoix: choixParDefaut(L.equipes[toi], new Set()) });
    const choix = choixParDefaut(L.equipes[lui], new Set(s.repechages[0].bans));
    const eff = effetsDuRepechage(L.equipes[lui], choix);
    s.effetsParPartie[0] = s.a === toi ? [null, eff] : [eff, null];
  };
  const b = mesurer({ serie: bansSeuls });
  borne('trois bannissements valent quelque chose, sans tout décider', b.dv, 0.2, MAX_V.rare);
  informer('les bannissements seuls : la forme', ecrire(b.forme));
}

/* Les liens se lisent sur les contrats : le même vestiaire (split et équipe), la même équipe d'un split à l'autre. */
{
  const c = (id, e) => ({ ref: { id, e } });
  const cinq = { haut: c('m1', 'A'), jungle: c('m1', 'A'), milieu: c('m1', 'A'), bas: c('m2', 'A'), soutien: c('m2', 'A') };
  exiger('les liens se lisent sur les vestiaires d\'origine', JSON.stringify(liensDe(cinq)) === JSON.stringify(['duoBas', 'duoCentre', 'vestiaire', 'couleurs']), liensDe(cinq).join(', '));
  const epars = { haut: c('m1', 'A'), jungle: c('m2', 'B'), milieu: c('m3', 'C'), bas: c('m4', 'D'), soutien: c('m4', 'E') };
  exiger('un cinq de cinq vestiaires n\'a aucun lien', !liensDe(epars).length);
}

verdict('Les pouvoirs, les liens et le repêchage, en paires');
