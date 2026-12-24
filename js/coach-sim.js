/*
 * SUR LA FAILLE, LE MOTEUR : une partie en temps réel, vue d'en haut, que tu mènes par la voix (docs/refonte-saison.md).
 *
 * Dix champions qui savent jouer seuls : ils tiennent leur ligne, prennent leurs camps, rentrent se soigner, se battent
 * quand ils sont en nombre. Un ORDRE leur dit où porter leur jeu ; ils le suivent à moitié : chacun l'entend à son
 * oreille, finit sa vague ou son combat d'abord, et rentre quand même s'il va mourir. Chaque refus se dit.
 *
 * Une CONSIGNE tient jusqu'à la suivante : celle de l'équipe (PLANS), celle d'un joueur (CONSIGNES), qui passe avant. Elle
 * ne change que leurs décisions, jamais leurs forces. Un MOMENT (`moment`) est un vrai choix : l'écran arrête la partie,
 * et la réponse (`repondre`) ne coûte pas de voix.
 *
 * Pur : ni DOM, ni horloge. Un pas fixe (PAS), tout le hasard d'un dé à graine ; la même graine et les mêmes ordres aux
 * mêmes pas redonnent la même partie (check_coach). L'adversaire a un coach de la même sorte (`coacher`), avec la même
 * voix et la même vue que toi : personne ne lit dans le brouillard.
 *
 * Les chiffres sont ceux d'un jeu de stratégie, pas la calibration des vraies parties (js/moteur.js) : ce mode ne compte
 * nulle part. La durée, les éliminations et les tours restent dans l'ordre de grandeur d'une vraie partie.
 */
import { hasard } from './hasard.js';
import { ROLES } from './canaux.js';
import { nomCourt } from './util.js';
import { BASES, CAMPS, FOSSES, NEXUS, TRACES, pointSur, tourEn } from './terrain.js';

export const PAS = 0.25;                    // un pas, en secondes de partie
const LIGNES = ['haut', 'milieu', 'bas'];
const VITESSE = 3.6;                        // la marche d'un champion, en unités de la carte par seconde
const VUE = 15;                             // ce qu'un champion voit autour de lui
export const VOIX = { max: 6, regain: 11, equipe: 2, seul: 1 };   // les ordres coûtent de la voix ; elle revient (secondes)
const DUREE_ORDRE = 60;
export const RASSEMBLER = 75;               // un objectif s'attend sur place, tant de secondes avant qu'il arrive
const CLASSES = {
  //            pv   coups  portée  prend (part des coups)
  tank: [1040, 40, 3, 0.74], combattant: [900, 56, 3, 0.86], assassin: [700, 70, 3.4, 1],
  mage: [680, 63, 8.5, 1], tireur: [690, 66, 9.5, 1], soutien: [730, 36, 8, 0.95],
};
const DE_ROLE = { haut: 'combattant', jungle: 'combattant', milieu: 'mage', bas: 'tireur', soutien: 'soutien' };
const TOURS_PV = [3400, 3900, 4000, 3400];  // l'extérieure, l'intérieure, celle de l'inhibiteur, celles du nexus
const NEXUS_PV = 5500;
const OBJECTIFS = {
  dragon: { ico: '🐉', des: 300, retour: 300, pv: t => 3200 + t * 1.5, coup: 45 },
  nashor: { ico: '🟣', des: 1200, retour: 360, pv: t => 9000 + t * 1.2, coup: 150 },
};
const LONGUEURS = Object.fromEntries(LIGNES.map(l => [l, TRACES[l].slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - TRACES[l][i][0], p[1] - TRACES[l][i][1]), 0)]));

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const en = ([x, y]) => ({ x, y });
const borner = (v, a, b) => Math.max(a, Math.min(b, v));
/* Le point d'une ligne à la part `u` du chemin de ce camp : 0, sa base ; 1, celle d'en face. */
const surLigne = (camp, ligne, u) => en(pointSur(ligne, borner(camp ? 1 - u : u, 0, 1)));
/* La part de la ligne d'un camp la plus proche d'un point. */
function partDe(camp, ligne, p) {
  let mieux = 0, d = Infinity;
  for (let k = 0; k <= 20; k++) { const q = dist(surLigne(camp, ligne, k / 20), p); if (q < d) { d = q; mieux = k / 20; } }
  return mieux;
}

/** L'expérience qu'il faut pour un niveau. */
const xpDe = n => (n - 1) * (180 + 50 * n);

/**
 * Une partie neuve. `equipes` : [bleu, rouge], chacune { nom, cinq: { rôle : { n, valeur, sous } } } ; `picks` : [{ rôle :
 * champion }] ; `classes` : { champion : [classes] }.
 */
export function creerFaille(equipes, { graine, picks, classes }) {
  const champs = equipes.flatMap((e, camp) => ROLES.map(r => {
    const j = e.cinq[r], champion = picks[camp][r], cls = (classes[champion] || []).find(c => CLASSES[c]) || DE_ROLE[r];
    const habile = borner(j.valeur || 0, -2, 2.5), s = j.sous || {};
    return {
      camp, r, n: j.n, champion, cls, ...en(BASES[camp]), niveau: 1, xp: 0, or: 500, equip: 0, k: 0, m: 0, a: 0, sbires: 0,
      adresse: 1 + 0.06 * habile, oreille: borner(0.62 + 0.12 * (s.implication || 0), 0.3, 0.95), sagesse: borner(0.05 * (s.survie || 0), -0.08, 0.1),
      pv: 0, mort: null, rappel: null, ulti: 0, eclair: 0, fige: 0, dette: [], but: null, ordre: null, attente: [], dit: null, gank: 60 + 40 * habile, vuA: null, consigne: null,
    };
  }));
  const M = {
    t: 0, pas: 0, de: hasard(graine), equipes, champs, vagues: [], fil: [], gagnant: null,
    tours: [0, 1].flatMap(camp => [...LIGNES.flatMap(ligne => [0, 1, 2].map(k => ({ camp, ligne, k, ...en(tourEn(camp, ligne, k)), pv: TOURS_PV[k], max: TOURS_PV[k] }))), ...NEXUS[camp].map(p => ({ camp, ligne: null, k: 3, ...en(p), pv: TOURS_PV[3], max: TOURS_PV[3] }))]),
    nexus: [0, 1].map(camp => ({ camp, ...en(BASES[camp]), pv: NEXUS_PV, max: NEXUS_PV })),
    camps: [0, 1].flatMap(camp => CAMPS[camp].map(([quoi, p]) => ({ camp, quoi, ...en(p), retour: 90 }))),
    objectifs: Object.fromEntries(Object.entries(OBJECTIFS).map(([k, o]) => [k, { quoi: k, ...en(FOSSES[k]), pv: 0, max: 0, retour: o.des }])),
    cotes: [0, 1].map(() => ({ dragons: 0, nashor: 0, tours: 0, kills: 0, voix: VOIX.max, ouvertes: {}, pense: 0, plan: 'equilibre', parle: -60, moment: -60, vus: {} })),
  };
  for (const c of champs) c.pv = pvMax(M, c);
  return M;
}

/* ---- LES FORCES ---- */
const enVie = c => c.mort === null;
/* Ce que vaut un champion : son niveau, ses objets, ses dragons, le Nashor. */
function force(M, c) {
  const k = M.cotes[c.camp];
  return (1 + 0.075 * (c.niveau - 1) + c.equip / 11000) * (1 + 0.035 * k.dragons + (k.dragons >= 4 ? 0.08 : 0) + (k.nashor > M.t ? 0.15 : 0)) * c.adresse;
}
/** Les points de vie d'un champion en santé. */
export const pvMax = (M, c) => CLASSES[c.cls][0] * (1 + 0.085 * (c.niveau - 1) + c.equip / 16000);
/* Son poids dans un combat : ce qui lui reste de vie compte. */
const poids = (M, c) => force(M, c) * (0.35 + 0.65 * (c.pv / pvMax(M, c)));

/** Ce camp voit-il ce champion ? Par un des siens, une tour ou une vague. */
export function voit(M, camp, c) {
  if (c.camp === camp) return true;
  return M.champs.some(x => x.camp === camp && enVie(x) && dist(x, c) < VUE) || M.tours.some(x => x.camp === camp && x.pv > 0 && dist(x, c) < 13)
    || M.vagues.some(v => v.camp === camp && dist(v, c) < 9);
}

/* ---- CE QUI ARRIVE ---- */
const dire = (M, c, mot) => { c.dit = { mot, t: M.t }; };
const noter = (M, quoi, camp, p, texte) => M.fil.push({ t: M.t, quoi, camp, x: p.x, y: p.y, texte });
function gagner(M, c, or, xp) {
  c.or += or;
  c.xp += xp;
  while (c.niveau < 18 && c.xp >= xpDe(c.niveau + 1)) { const part = c.pv / pvMax(M, c); c.niveau++; c.pv = part * pvMax(M, c); }
}
function blesser(M, c, coup, par) {
  if (!enVie(c)) return;
  c.pv -= coup * CLASSES[c.cls][3];
  c.rappel = null;
  if (par) { c.dette = c.dette.filter(d => d.c !== par && M.t - d.t < 10); c.dette.push({ c: par, t: M.t }); }
  if (c.pv > 0) return;
  const aide = c.dette.filter(d => M.t - d.t < 10).map(d => d.c), tueur = par || aide[aide.length - 1] || null;
  Object.assign(c, { pv: 0, mort: M.t + 9 + 2.6 * c.niveau, m: c.m + 1, ordre: null, attente: [], but: null, dette: [] });
  const camp = 1 - c.camp;
  // Une tour seule ne donne l'élimination à personne : le pointage reste la somme des joueurs.
  if (tueur) {
    M.cotes[camp].kills++;
    tueur.k++;
    gagner(M, tueur, 300, 90 + 40 * c.niveau);
    for (const x of aide) if (x !== tueur) { x.a++; gagner(M, x, 150 / Math.max(1, aide.length - 1) + 40, 50 + 25 * c.niveau); }
  }
  noter(M, 'elim', camp, c, `${tueur ? nomCourt(tueur.n) : 'Une tour'} élimine ${nomCourt(c.n)}${aide.length > 2 ? `, à ${aide.length}` : ''}`);
  if (!tueur) M.fil[M.fil.length - 1].seule = true;
}

/* ---- LES VAGUES : un groupe de sbires par ligne et par camp, qui avance, se bat et cogne les tours ---- */
const prochaineTour = (M, camp, ligne) => M.tours.filter(x => x.camp === camp && x.ligne === ligne && x.pv > 0).sort((a, b) => a.k - b.k)[0] || M.tours.find(x => x.camp === camp && x.ligne === null && x.pv > 0) || M.nexus[camp];
function lesVagues(M) {
  const n = Math.round(M.t / PAS);
  if (M.t >= 30 && n % (30 / PAS) === 0) for (const camp of [0, 1]) for (const ligne of LIGNES) M.vagues.push({ camp, ligne, u: 0.03, n: 6 + ((M.cotes[camp].ouvertes[ligne] || 0) > M.t ? 3 : 0), ...surLigne(camp, ligne, 0.03) });
  // Passé vingt-cinq minutes, les vagues se renforcent : une partie finit toujours.
  const dur = 1 + M.t / 1200 + Math.max(0, M.t - 1500) / 120;
  for (const v of M.vagues) {
    if (v.n <= 0) continue;
    const eux = M.vagues.find(x => x.camp !== v.camp && x.ligne === v.ligne && x.n > 0 && Math.abs(1 - x.u - v.u) * LONGUEURS[v.ligne] < 4);
    const buff = M.cotes[v.camp].nashor > M.t ? 2 : 1;
    if (eux) { eux.perd = (eux.perd || 0) + 0.045 * v.n * buff * PAS; continue; }
    const mur = prochaineTour(M, 1 - v.camp, v.ligne);
    if (dist(v, mur) < 5) frapperBatisse(M, mur, 7 * v.n * dur * buff * PAS, v.camp, null);
    else { v.u = Math.min(1, v.u + (3.1 * PAS) / LONGUEURS[v.ligne]); Object.assign(v, surLigne(v.camp, v.ligne, v.u)); if (v.u >= 0.93) { v.x += (mur.x - v.x) * 0.08; v.y += (mur.y - v.y) * 0.08; } }
  }
  for (const v of M.vagues) { if (v.perd) { v.n -= v.perd; v.perd = 0; } }
  // Deux vagues du même camp qui se rejoignent n'en font qu'une.
  for (const v of M.vagues) {
    const y = v.n > 0 && M.vagues.find(x => x !== v && x.n > 0 && x.camp === v.camp && x.ligne === v.ligne && x.u <= v.u && Math.abs(x.u - v.u) * LONGUEURS[v.ligne] < 3);
    if (y) { v.n = Math.min(26, v.n + y.n); y.n = 0; }
  }
  M.vagues = M.vagues.filter(v => v.n > 0.05);
}
function frapperBatisse(M, b, coup, camp, par) {
  if (b.pv <= 0 || M.gagnant !== null) return;
  // Le nexus ne se touche pas tant que ses deux tours tiennent.
  if (b.k === undefined && M.tours.some(x => x.camp === b.camp && x.ligne === null && x.pv > 0)) return;
  b.pv -= coup;
  if (b.pv > 0) return;
  b.pv = 0;
  if (b.k === undefined) { M.gagnant = camp; noter(M, 'nexus', camp, b, `${M.equipes[camp].nom} détruit le nexus`); return; }
  M.cotes[camp].tours++;
  for (const c of M.champs) if (c.camp === camp) gagner(M, c, c === par || (enVie(c) && dist(c, b) < 14) ? 300 : 110, 0);
  if (b.k === 2) M.cotes[camp].ouvertes[b.ligne] = M.t + 300;
  noter(M, 'tour', camp, b, `${M.equipes[camp].nom} prend ${b.ligne ? `la tour ${b.k === 0 ? 'extérieure' : b.k === 1 ? 'intérieure' : 'de l\'inhibiteur'} ${{ haut: 'du haut', milieu: 'du milieu', bas: 'du bas' }[b.ligne]}` : 'une tour du nexus'}`);
}
/* Une tour tire : sur qui plonge un des siens, sinon sur la vague, sinon sur le plus proche. */
function lesTours(M) {
  for (const b of M.tours) {
    if (b.pv <= 0) continue;
    const pres = M.champs.filter(c => c.camp !== b.camp && enVie(c) && dist(c, b) < 9), vague = M.vagues.find(v => v.camp !== b.camp && dist(v, b) < 8);
    const plonge = pres.find(c => c.but && c.but.cible && dist(c.but.cible, b) < 11);
    const cible = plonge || (vague ? null : pres.sort((x, y) => dist(x, b) - dist(y, b))[0]);
    b.vise = cible || null;
    if (cible) blesser(M, cible, 85 * (1 + M.t / 1100) * PAS, null);
    else if (vague) vague.n -= 0.55 * PAS;
  }
}

/* ---- LES OBJECTIFS ---- */
function lesObjectifs(M) {
  for (const o of Object.values(M.objectifs)) {
    if (o.pv <= 0 && M.t >= o.retour) { o.max = OBJECTIFS[o.quoi].pv(M.t); o.pv = o.max; o.retour = Infinity; noter(M, 'arrive', null, o, `${o.quoi === 'dragon' ? 'Le dragon' : 'Le Nashor'} est là`); }
    if (o.pv <= 0) continue;
    const contre = M.champs.filter(c => enVie(c) && c.but && c.but.quoi === o.quoi && dist(c, o) < CLASSES[c.cls][2] + 5);
    if (!contre.length) { o.pv = Math.min(o.max, o.pv + 60 * PAS); continue; }
    let dernier = null;
    for (const c of contre) { o.pv -= CLASSES[c.cls][1] * force(M, c) * 1.25 * PAS; blesser(M, c, (OBJECTIFS[o.quoi].coup * (1 + M.t / 2400) * PAS) / contre.length + 4 * PAS, null); if (o.pv <= 0) { dernier = c; break; } }
    // Le Châtiment : sous un seuil, les junglers dans la fosse se la disputent.
    const junglers = M.champs.filter(c => c.r === 'jungle' && enVie(c) && dist(c, o) < 9);
    if (o.pv < 700 + M.t / 3 && junglers.length) dernier = junglers[Math.floor(M.de() * junglers.length)];
    if (!dernier) continue;
    o.pv = 0;
    o.retour = M.t + OBJECTIFS[o.quoi].retour;
    const k = M.cotes[dernier.camp], vole = !contre.some(c => c.camp === dernier.camp);
    if (o.quoi === 'dragon') k.dragons++; else k.nashor = M.t + 180;
    for (const c of M.champs) if (c.camp === dernier.camp) gagner(M, c, o.quoi === 'dragon' ? 120 : 320, o.quoi === 'dragon' ? 150 : 500);
    noter(M, o.quoi, dernier.camp, o, `${nomCourt(dernier.n)} ${vole ? 'vole' : 'prend'} ${o.quoi === 'dragon' ? 'le dragon' : 'le Nashor'}`);
  }
}

/* ---- LES ORDRES ---- */
/** Ce qu'un ordre peut dire, et ce que l'équipe répond. */
export const ORDRES = {
  engager: ['⚔️', 'Engagez'], reculer: ['🛡️', 'Reculez'], pousser: ['🏰', 'Poussez'], defendre: ['🧱', 'Défendez'], objectif: ['🐉', 'L\'objectif'], cibler: ['🎯', 'Sur lui'], aller: ['📍', 'Par là'], rentrer: ['🏠', 'Rentrez'], libre: ['🕊️', 'Jouez libre'],
};
/**
 * Donne un ordre à un camp : { quoi, x?, y?, ligne?, objectif?, cible? (un numéro de champion) } à `qui` (des rôles ; null :
 * toute l'équipe). Coûte de la voix. Rend vrai s'il est parti.
 */
export function ordonner(M, camp, ordre, qui = null) {
  const cout = qui && qui.length < 3 ? VOIX.seul * qui.length : VOIX.equipe, k = M.cotes[camp];
  if (M.gagnant !== null || !ORDRES[ordre.quoi] || k.voix < cout) return false;
  k.voix -= cout;
  k.parle = M.t;
  transmettre(M, camp, ordre, qui);
  return true;
}
function transmettre(M, camp, ordre, qui) {
  // Un objectif qui n'est pas encore là : l'ordre tient jusqu'à lui. `plus` : ce qui se décide avant lui, et tient aussi longtemps.
  const o = ordre.objectif && M.objectifs[ordre.objectif], finit = DUREE_ORDRE + (o && o.pv <= 0 && o.retour <= M.t + RASSEMBLER ? o.retour : M.t) + (ordre.plus || 0);
  for (const c of M.champs) {
    if (c.camp !== camp || !enVie(c) || (qui && !qui.includes(c.r))) continue;
    c.attente = [{ ...ordre, des: M.t + 1 + 3 * M.de() * (1.3 - c.oreille), finit }];
  }
}
/* L'ordre arrive à l'oreille du joueur : il le prend, ou dit pourquoi il attend. */
function entendre(M, c) {
  const o = c.attente[0];
  if (!o || M.t < o.des) return;
  if (o.quoi === 'libre') { c.ordre = null; c.attente = []; return; }
  if (!['reculer', 'engager', 'rentrer'].includes(o.quoi)) {
    const attendre = (mot, s) => { if (!o.dit) dire(M, c, mot); o.dit = true; o.des = M.t + s; };
    if (c.pv < 0.35 * pvMax(M, c) || c.rappel !== null) { attendre('Je rentre d\'abord', 3); return; }
    if (c.but && c.but.cible && dist(c.but.cible, c) < 10) { attendre('Je suis pris !', 2); return; }
    if (!o.dit && M.de() > c.oreille + 0.25) { attendre('Ma vague d\'abord', 9); return; }
  }
  if (M.t > o.finit) { c.attente = []; return; }
  c.ordre = o;
  c.attente = [];
  if (o.quoi === 'reculer' || o.quoi === 'engager') o.finit = M.t + 18;
  dire(M, c, ['Compris', 'J\'arrive', 'Reçu', 'On y va'][Math.floor(M.de() * 4)]);
}

/* ---- LES CONSIGNES : elles tiennent jusqu'à la suivante, et chacune a son prix ---- */
/** Celles de l'équipe : { id : [icône, nom, ce qu'on y gagne et ce qu'on y perd] }. */
export const PLANS = {
  equilibre: ['⚖️', 'Équilibré', 'Chacun sa ligne, et les combats sûrs.'],
  combat: ['⚔️', 'Combat', 'On se bat plus souvent, même à égalité.'],
  prudent: ['🛡️', 'Prudent', 'On recule tôt : moins de morts, moins d\'éliminations.'],
  dragons: ['🐉', 'Dragons', 'On attend chaque dragon et chaque Nashor ; les lignes se vident.'],
  poussee: ['🏰', 'Poussée', 'On suit les vagues jusqu\'aux tours, loin de chez nous.'],
};
const DE_LIGNE = { son_jeu: ['⚖️', 'Son jeu', 'Il suit l\'équipe.'], agressif: ['⚔️', 'Agressif', 'Il cherche le duel.'], prudent: ['🛡️', 'Prudent', 'Il reste près de sa tour.'], aide: ['🤝', 'Aide', 'Il quitte sa ligne pour un combat voisin.'] };
const DE_JUNGLE = { son_jeu: ['⚖️', 'Son jeu', 'Il choisit ses ganks.'], haut: ['⬆️', 'Haut', 'Il ne gank que le haut.'], milieu: ['↗️', 'Milieu', 'Il ne gank que le milieu.'], bas: ['➡️', 'Bas', 'Il ne gank que le bas.'] };
/** Celles d'un joueur, selon son rôle. */
export const CONSIGNES = Object.fromEntries(ROLES.map(r => [r, r === 'jungle' ? DE_JUNGLE : DE_LIGNE]));
/* Le ton d'un joueur : sa consigne, sinon celle de l'équipe. Ce qu'il lui faut d'avantage pour se battre, ce qu'il endure avant de partir, la vie où il rentre. */
const TONS = { combat: [0.75, 1.25, -0.05], agressif: [0.75, 1.25, -0.05], prudent: [1.2, 0.93, 0.04] };
const tonDe = (M, c) => TONS[c.consigne] || TONS[M.cotes[c.camp].plan] || [1, 1, 0];

/* ---- CE QU'UN CHAMPION DÉCIDE (deux fois par seconde) ---- */
/* Sa ligne quand il est libre : la sienne ; plus tard, le soutien et le jungler vont où ça presse. */
const ligneDe = c => (c.r === 'haut' ? 'haut' : c.r === 'milieu' || c.r === 'jungle' ? 'milieu' : 'bas');
/* Où se tenir sur une ligne : derrière sa vague de tête ; sans vague, à sa tour la plus avancée. */
function placeEnLigne(M, c, ligne, avant = false) {
  const V = M.vagues.filter(v => v.camp === c.camp && v.ligne === ligne).sort((a, b) => b.u - a.u)[0];
  const T = prochaineTour(M, c.camp, ligne), uT = T.ligne ? partDe(c.camp, ligne, T) + 0.02 : 0.05;
  if (!V) return surLigne(c.camp, ligne, uT);
  const recul = (avant ? 1 : CLASSES[c.cls][2] * 0.55) / LONGUEURS[ligne];
  // Libre, on ne suit pas sa vague jusque sous la tour d'en face avant d'être costaud.
  const mur = prochaineTour(M, 1 - c.camp, ligne), limite = avant || M.t > 840 || (M.t > 300 && M.cotes[c.camp].plan === 'poussee' && c.consigne !== 'prudent') ? 1 : partDe(c.camp, ligne, mur) - 0.06;
  return surLigne(c.camp, ligne, Math.max(uT - 0.03, Math.min(c.consigne === 'prudent' && !avant ? uT + 0.1 : limite, V.u - recul)));
}
/* À la fosse : on s'y tient, et on frappe l'objectif quand on y est assez. */
function versObjectif(M, c, quoi) {
  const x = M.objectifs[quoi], la = M.champs.filter(y => y.camp === c.camp && enVie(y) && dist(y, x) < 14).length;
  return { x: x.x + (c.camp ? 1 : -1) * (c.r === 'soutien' ? 5 : 2.5), y: x.y + (c.camp ? -1 : 1) * 2.5, quoi: x.pv > 0 && la >= (quoi === 'nashor' ? 3 : 2) ? quoi : null };
}
function penser(M, c) {
  const vie = c.pv / pvMax(M, c), o = c.ordre;
  if (o && M.t > o.finit) c.ordre = null;
  entendre(M, c);
  const ordre = c.ordre, quoi = ordre && ordre.quoi;
  const vus = M.champs.filter(x => x.camp !== c.camp && enVie(x) && voit(M, c.camp, x)), pres = vus.filter(x => dist(x, c) < 13);
  const nous = M.champs.filter(x => x.camp === c.camp && enVie(x) && dist(x, c) < 13).reduce((s, x) => s + poids(M, x), 0);
  const tour = (camp, p) => M.tours.some(b => b.camp === camp && b.pv > 0 && dist(b, p) < 9.5);
  const vague = p => M.vagues.some(v => v.camp === c.camp && v.n > 2 && dist(v, p) < 8);
  const eux = pres.reduce((s, x) => s + poids(M, x), 0);
  const base = en(BASES[c.camp]), ton = ordre && ordre.hardi ? TONS.combat : tonDe(M, c);
  // À la fontaine, on se soigne et on s'équipe avant de repartir.
  if (dist(c, base) < 5 && vie < 0.92) { c.but = { ...base }; return; }
  // Il va mourir : il rentre, ordre ou pas.
  const seuil = (quoi === 'engager' ? 0.14 : quoi === 'reculer' ? 0.6 : 0.4) - c.sagesse + ton[2], menace = pres.length > 0;
  const perdu = menace && eux * (tour(1 - c.camp, c) && !vague(c) ? 1.5 : 1) > nous * (tour(c.camp, c) ? 1.7 : 1) * (quoi === 'engager' ? 2 : 1.3 * ton[1]);
  if (vie < seuil || (perdu && quoi !== 'engager') || (quoi === 'reculer' && menace)) {
    if (ordre && !['reculer', 'engager'].includes(quoi) && !c.dit?.fuit && menace) { dire(M, c, vie < seuil ? 'Je suis mort si je reste !' : 'Ils sont trop !'); c.dit.fuit = true; }
    const abri = M.tours.filter(b => b.camp === c.camp && b.pv > 0).sort((a, b) => dist(a, c) - dist(b, c))[0];
    const u = abri && dist(abri, c) > 4 && !pres.some(x => dist(x, abri) < 8) ? { x: abri.x + (base.x - abri.x) * 0.06, y: abri.y + (base.y - abri.y) * 0.06 } : base;
    c.but = { ...u, fuite: true };
    if (!menace && vie < seuil + 0.12) { c.but = { x: c.x, y: c.y, rappel: true }; }
    return;
  }
  if (quoi === 'rentrer') {
    if (dist(c, base) < 5) c.ordre = null;
    else { c.but = menace ? { ...base, fuite: true } : { x: c.x, y: c.y, rappel: true }; return; }
  }
  // Seul sous la tour d'en face, sans sbires devant : il en sort.
  if (tour(1 - c.camp, c) && !vague(c) && quoi !== 'engager') { c.but = { ...base, fuite: true }; return; }
  // Il a de quoi s'équiper et personne autour : il rentre.
  if (!menace && !ordre && c.or > 1300 + 40 * c.niveau && dist(c, base) > 12) { c.but = { x: c.x, y: c.y, rappel: true }; return; }
  // Un combat à prendre : celui qu'on lui montre, sinon le plus fragile à portée, quand ils sont en nombre.
  const vise = quoi === 'cibler' ? vus.find(x => M.champs.indexOf(x) === ordre.cible) : null;
  const osant = quoi === 'engager' ? 0.55 : quoi === 'cibler' ? 0.85 : c.r === 'jungle' && c.but && c.but.gank ? 0.95 : 1.6 * ton[0];
  const cibles = pres.filter(x => dist(x, c) < CLASSES[c.cls][2] + (quoi === 'engager' ? 10 : 6) && (vie > 0.5 || quoi === 'engager') && (!tour(x.camp, x) || (vague(x) && nous > eux * 1.6 && (x.pv < 0.35 * pvMax(M, x) || M.t > 1200)) || quoi === 'engager'));
  if (vise && (!tour(vise.camp, vise) || vise.pv < 0.35 * pvMax(M, vise) || nous > eux * 1.8) && (dist(vise, c) > 13 || nous > eux * osant)) { c.but = { x: vise.x, y: vise.y, cible: vise }; return; }
  if (cibles.length && nous > eux * osant) { const x = cibles.sort((a, b) => a.pv - b.pv)[0]; c.but = { x: x.x, y: x.y, cible: x }; return; }
  if (quoi === 'reculer') { const b = M.tours.filter(x => x.camp === c.camp && x.pv > 0).sort((a, z) => dist(a, c) - dist(z, c))[0] || base; c.but = { x: b.x, y: b.y }; return; }
  if (quoi === 'aller' || quoi === 'cibler') {
    const p = quoi === 'aller' ? ordre : M.champs[ordre.cible].vuA || base;
    if (quoi === 'cibler' && (!enVie(M.champs[ordre.cible]) || dist(c, p) < 3)) c.ordre = null;
    c.but = { x: p.x, y: p.y };
    return;
  }
  if (quoi === 'objectif') {
    const x = M.objectifs[ordre.objectif];
    if (x.pv <= 0 && x.retour > M.t + RASSEMBLER) c.ordre = null;
    else { c.but = versObjectif(M, c, ordre.objectif); return; }
  }
  if (quoi === 'pousser') { c.but = { ...placeEnLigne(M, c, ordre.ligne, true), ligne: ordre.ligne }; return; }
  if (quoi === 'defendre') { const b = prochaineTour(M, c.camp, ordre.ligne); c.but = { x: b.x + (base.x - b.x) * 0.05, y: b.y + (base.y - b.y) * 0.05, ligne: ordre.ligne }; return; }
  // LIBRE. L'équipe joue les objectifs : on y est avant qu'ils arrivent, le haut gardant sa ligne pour un dragon.
  if (M.cotes[c.camp].plan === 'dragons') {
    const x = Object.values(M.objectifs).find(y => (y.pv > 0 || y.retour < M.t + 25) && !(y.quoi === 'dragon' && c.r === 'haut') && !(y.quoi === 'nashor' && y.pv > 0 && nous < eux * 1.1));
    if (x) { c.but = versObjectif(M, c, x.quoi); return; }
  }
  if (c.consigne === 'aide' && vie > 0.6 && M.t > 150) {
    const ami = M.champs.filter(y => y.camp === c.camp && y !== c && enVie(y) && dist(y, c) < 45 && y.but && y.but.cible).sort((a, b) => dist(a, c) - dist(b, c))[0];
    if (ami) { c.but = { x: ami.x, y: ami.y }; return; }
  }
  // Le jungler : un gank quand une ligne s'offre, sinon ses camps. Les autres : leur ligne, puis celle qui presse.
  if (c.r === 'jungle' && M.t < 1500) {
    if (c.but && c.but.gank && M.t < c.but.gank) { const x = c.but.sur; if (enVie(x) && voit(M, c.camp, x) && dist(x, base) < 105) { c.but = { ...c.but, x: x.x, y: x.y }; return; } }
    const seule = DE_JUNGLE[c.consigne] && c.consigne !== 'son_jeu' ? c.consigne : null;
    if (M.t > c.gank + (seule ? 110 : 150) && c.niveau >= 3 && vie > 0.7) {
      const proie = vus.filter(x => x.r !== 'jungle' && (!seule || ligneDe(x) === seule) && !tour(x.camp, x) && dist(x, c) < 48 && M.champs.some(y => y.camp === c.camp && y !== c && enVie(y) && dist(y, x) < 12)).sort((a, b) => a.pv / pvMax(M, a) - b.pv / pvMax(M, b))[0];
      if (proie) { c.gank = M.t; c.but = { x: proie.x, y: proie.y, gank: M.t + 22, sur: proie }; return; }
    }
    const camp = M.camps.filter(x => x.camp === c.camp && M.t >= x.retour).sort((a, b) => dist(a, c) - dist(b, c))[0];
    if (camp) { c.but = { x: camp.x, y: camp.y, camp }; return; }
  }
  let ligne = ligneDe(c);
  if (M.t > 960) {
    // La ligne où une vague d'en face est le plus loin chez nous.
    const presse = M.vagues.filter(v => v.camp !== c.camp).sort((a, b) => b.u - a.u)[0];
    if (presse && presse.u > 0.72 && (c.r === 'soutien' || c.r === 'jungle' || presse.ligne === ligne)) ligne = presse.ligne;
    else if (c.r === 'soutien') ligne = 'milieu';
  }
  c.but = { ...placeEnLigne(M, c, ligne), ligne };
}

/* ---- CE QU'IL FAIT (à chaque pas) ---- */
function marcher(M, c, p, arret) {
  const d = dist(c, p);
  if (d <= arret) return;
  const v = Math.min(VITESSE * (c.but && c.but.fuite ? 1.05 : 1) * PAS, d - arret);
  c.x = borner(c.x + ((p.x - c.x) / d) * v, 2, 98);
  c.y = borner(c.y + ((p.y - c.y) / d) * v, 2, 98);
}
/* L'ultime, au niveau 6 : chaque classe a le sien. */
function ultime(M, c, x) {
  const coup = CLASSES[c.cls][1] * force(M, c), autour = M.champs.filter(y => y.camp !== c.camp && enVie(y) && dist(y, x) < 6);
  c.ulti = M.t + 95;
  if (c.cls === 'tank') for (const y of autour) { y.fige = M.t + 1.75; blesser(M, y, coup * 1.4, c); }
  else if (c.cls === 'mage') for (const y of autour) blesser(M, y, coup * 3.1, c);
  else if (c.cls === 'soutien') for (const y of M.champs) { if (y.camp === c.camp && enVie(y) && dist(y, c) < 11) y.pv = Math.min(pvMax(M, y), y.pv + 0.26 * pvMax(M, y)); }
  else if (c.cls === 'combattant') { c.pv = Math.min(pvMax(M, c), c.pv + 0.25 * pvMax(M, c)); blesser(M, x, coup * 1.8, c); }
  else if (c.cls === 'assassin') { c.x = x.x + 1; c.y = x.y; blesser(M, x, coup * 4.2, c); }
  else blesser(M, x, coup * 3.4, c);
  M.fil.push({ t: M.t, quoi: 'ulti', camp: c.camp, x: x.x, y: x.y });
}
function agir(M, c) {
  const base = en(BASES[c.camp]), max = pvMax(M, c), b = c.but || base, portee = CLASSES[c.cls][2];
  if (dist(c, base) < 5) { c.pv = Math.min(max, c.pv + max * 0.12 * PAS); if (c.or >= 300) { c.equip += c.or; c.or = 0; } } else c.pv = Math.min(max, c.pv + max * 0.0035 * PAS);
  if (M.t < c.fige) return;
  if (b.rappel) {
    if (c.rappel === null) c.rappel = M.t + 8;
    if (M.t >= c.rappel) { Object.assign(c, base, { rappel: null, but: null }); }
    return;
  }
  c.rappel = null;
  if (b.fuite) {
    const proche = M.champs.find(x => x.camp !== c.camp && enVie(x) && dist(x, c) < 5);
    if (proche && c.pv < 0.25 * max && M.t >= c.eclair) { const d = dist(c, base) || 1; c.x += ((base.x - c.x) / d) * 9; c.y += ((base.y - c.y) / d) * 9; c.eclair = M.t + 300; M.fil.push({ t: M.t, quoi: 'eclair', camp: c.camp, x: c.x, y: c.y }); }
    marcher(M, c, b, 0.5);
    return;
  }
  const x = b.cible;
  if (x && enVie(x)) {
    marcher(M, c, x, portee * 0.85);
    if (dist(c, x) <= portee + 0.5) {
      if (c.niveau >= 6 && M.t >= c.ulti && x.pv > 0.15 * pvMax(M, x)) ultime(M, c, x);
      else blesser(M, x, CLASSES[c.cls][1] * force(M, c) * 1.1 * PAS, c);
    }
    return;
  }
  marcher(M, c, b, b.quoi ? portee * 0.7 : 0.6);
  // Un camp de la jungle, une vague, une tour : ce qui est à portée.
  if (b.camp && dist(c, b.camp) < 2) {
    b.camp.pris = (b.camp.pris || 0) + force(M, c) * PAS;
    if (b.camp.pris > 9 + M.t / 200) { b.camp.pris = 0; b.camp.retour = M.t + 135; gagner(M, c, 105, 150 + M.t / 10); c.sbires += 4; }
    return;
  }
  const v = M.vagues.find(y => y.camp !== c.camp && dist(y, c) < portee + 3);
  if (v) v.n -= (c.r === 'soutien' ? 0.03 : 0.1) * force(M, c) * PAS;
  else {
    const mur = M.tours.find(y => y.camp !== c.camp && y.pv > 0 && dist(y, c) < portee + 1.5) || (dist(M.nexus[1 - c.camp], c) < portee + 3 ? M.nexus[1 - c.camp] : null);
    if (mur) frapperBatisse(M, mur, CLASSES[c.cls][1] * force(M, c) * (M.vagues.some(y => y.camp === c.camp && dist(y, mur) < 7) ? 0.75 : 0.2) * PAS, c.camp, c);
  }
  // La ligne se harcèle : un échange de temps en temps, sans s'y engager.
  const vis = M.champs.find(y => y.camp !== c.camp && enVie(y) && dist(y, c) < portee + 1);
  if (vis && M.de() < 0.05 * PAS * 4) blesser(M, vis, CLASSES[c.cls][1] * force(M, c) * 0.5, c);
}

/* L'or et l'expérience du temps, et des sbires qui tombent près de soi. */
function lesRevenus(M) {
  if (M.t < 60 || M.pas % (1 / PAS)) return;
  for (const c of M.champs) {
    gagner(M, c, c.r === 'soutien' ? 3.4 : 2.1, 0);
    if (!enVie(c)) continue;
    const v = M.vagues.find(x => x.camp !== c.camp && dist(x, c) < 13);
    if (!v) continue;
    const avec = M.champs.filter(x => x.camp === c.camp && enVie(x) && dist(x, v) < 13).length;
    gagner(M, c, c.r === 'soutien' ? 0.6 : 4.4 * c.adresse, (17 + M.t / 200) * (avec > 1 ? 1.25 / avec : 1));
    if (c.r !== 'soutien') c.sbires += 0.125 * c.adresse;
  }
}

/** Avance la partie d'un pas. */
export function avancer(M) {
  if (M.gagnant !== null) return;
  M.t += PAS;
  M.pas++;
  for (const k of M.cotes) k.voix = Math.min(VOIX.max, k.voix + PAS / VOIX.regain);
  M.champs.forEach((c, i) => {
    if (c.mort !== null) { if (M.t < c.mort) return; Object.assign(c, en(BASES[c.camp]), { mort: null, pv: pvMax(M, c), rappel: null, fige: 0 }); }
    if ((M.pas + i) % 2 === 0) { penser(M, c); if (voit(M, 1 - c.camp, c)) c.vuA = { x: c.x, y: c.y, t: M.t }; }
  });
  // Un pas sur deux, l'autre camp frappe le premier : aucun côté n'a l'avantage de l'ordre.
  const ordre = M.pas % 2 ? M.champs : [...M.champs.slice(5), ...M.champs.slice(0, 5)];
  for (const c of ordre) if (enVie(c)) agir(M, c);
  lesVagues(M);
  lesTours(M);
  lesObjectifs(M);
  lesRevenus(M);
}

/* ---- LE COACH D'EN FACE ---- */
/** Ses niveaux : le nom, et combien de secondes de partie entre deux idées. */
export const NIVEAUX = { tranquille: ['Tranquille', 45], serieux: ['Sérieux', 20], mondial: ['Mondial', 9] };
const LIEU = { haut: 'le haut', milieu: 'le milieu', bas: 'le bas' };
const enPlus = (M, camp) => M.champs.reduce((s, c) => s + (enVie(c) ? (c.camp === camp ? 1 : -1) : 0), 0);
/* La ligne où la vague de ce camp est le plus loin : la plus près de rendre une tour. */
const avancee = (M, camp) => (M.vagues.filter(x => x.camp === camp).sort((a, b) => b.u - a.u)[0] || { ligne: 'milieu' }).ligne;
/* Deux des leurs, vus, devant une tour qui compte : [la tour, combien ils sont], ou null. */
function assiegee(M, camp) {
  const x = M.tours.filter(b => b.camp === camp && b.pv > 0 && b.k >= 1).map(b => [b, M.champs.filter(c => c.camp !== camp && enVie(c) && voit(M, camp, c) && dist(c, b) < 14).length]).sort((a, b) => b[1] - a[1])[0];
  return x && x[1] >= 2 ? x : null;
}
/* Un des leurs, seul et loin de sa tour, et le voisin qui peut l'attraper avec le jungler. */
function isole(M, camp) {
  const eux = M.champs.filter(c => c.camp !== camp && enVie(c) && voit(M, camp, c));
  const proie = M.t > 150 && eux.filter(c => !eux.some(y => y !== c && dist(y, c) < 13) && !M.tours.some(b => b.camp === c.camp && b.pv > 0 && dist(b, c) < 16)).sort((a, b) => a.pv - b.pv)[0];
  if (!proie) return null;
  const voisin = M.champs.filter(c => c.camp === camp && enVie(c) && c.r !== 'jungle').sort((a, b) => dist(a, proie) - dist(b, proie))[0];
  return { proie, voisin, ordre: { quoi: 'cibler', cible: M.champs.indexOf(proie) }, qui: ['jungle', ...(voisin ? [voisin.r] : [])] };
}
/* Ce que le coach d'en face ferait maintenant, avec ce que ses joueurs voient : le plus pressant, [ordre, à qui], ou null. */
function idee(M, camp) {
  const pese = k => M.champs.reduce((s, c) => s + (enVie(c) && c.camp === k ? poids(M, c) : 0), 0);
  const { dragon, nashor } = M.objectifs, forts = pese(camp), faibles = pese(1 - camp), plus = enPlus(M, camp), danger = assiegee(M, camp);
  if (danger && plus > -3) return [{ quoi: 'defendre', ligne: danger[0].ligne || 'milieu' }, null];
  if (nashor.pv > 0 && (plus >= 2 || forts > faibles * 1.35)) return [{ quoi: 'objectif', objectif: 'nashor' }, null];
  if ((plus >= 2 || (M.cotes[camp].nashor > M.t && plus >= 0) || (M.t > 1500 && forts > faibles * 1.15)) && M.vagues.some(v => v.camp === camp)) return [{ quoi: 'pousser', ligne: avancee(M, camp) }, null];
  if ((dragon.pv > 0 || dragon.retour < M.t + 15) && forts > faibles * 0.85 && M.champs.filter(c => c.camp === camp && enVie(c) && dist(c, dragon) < 14).length < 3) return [{ quoi: 'objectif', objectif: 'dragon' }, M.t < 900 ? ['jungle', 'milieu', 'bas', 'soutien'] : null];
  const x = isole(M, camp);
  return x && M.cotes[camp].voix >= 3 ? [x.ordre, x.qui] : null;
}
const CAPITAINE = 30, SILENCE = 45;   // secondes entre deux idées du capitaine ; ce qu'il attend après ta dernière parole
/** Un coach pour ce camp : il suit son idée, et paie sa voix. */
export function coacher(M, camp, niveau) {
  const k = M.cotes[camp];
  if (M.t < k.pense || M.gagnant !== null) return;
  k.pense = M.t + NIVEAUX[niveau][1];
  const i = idee(M, camp);
  if (i) ordonner(M, camp, ...i);
}
/** Ton capitaine : entre tes décisions, tes cinq mènent la routine d'eux-mêmes, lentement et sans ta voix ; il se tait quand tu viens de parler. */
export function mener(M, camp) {
  const k = M.cotes[camp];
  if (M.t < k.pense || M.t - k.parle < SILENCE || M.gagnant !== null) return;
  k.pense = M.t + CAPITAINE;
  const i = idee(M, camp);
  if (i) transmettre(M, camp, ...i);
}

/* ---- LES MOMENTS : la partie s'arrête, et tu tranches entre deux ou trois coups qui se paient chacun ---- */
const ENTRE = 80;       // secondes de partie entre deux moments ; un objectif ou un siège n'attend pas autant
const AVANT = 45;       // un objectif se décide tant de secondes avant qu'il arrive
/**
 * Le choix que la partie offre maintenant à ce camp, ou null : { cle, ico, titre, fait, choix: [{ ico, mot, effet, ordres:
 * [[ordre, rôles ou null]] }] }. Un même moment ne revient pas ; il ne dit que ce que ce camp sait.
 */
export function moment(M, camp) {
  const k = M.cotes[camp], depuis = M.t - k.moment, plus = enPlus(M, camp);
  const nous = M.champs.filter(c => c.camp === camp && enVie(c)), eux = M.champs.filter(c => c.camp !== camp && enVie(c));
  if (M.gagnant !== null || depuis < 25 || !nous.length) return null;
  const contre = `Vous êtes ${nous.length} contre ${eux.length}`;
  const choix = (ico, mot, effet, ...ordres) => ({ ico, mot, effet, ordres });
  const pousser = (ligne, mot, effet, plus = 0) => choix('🏰', `${mot} ${LIEU[ligne]}`, effet, [{ quoi: 'pousser', ligne, plus }, null]);
  const offrir = (cle, ico, titre, fait, ...c) => { k.moment = M.t; k.vus[cle] = M.t; return { cle, ico, titre, fait, choix: c.filter(Boolean) }; };
  const { dragon, nashor } = M.objectifs, bientot = o => o.pv <= 0 && o.retour - M.t <= AVANT && !k.vus[`${o.quoi}-${o.retour}`];
  if (bientot(nashor)) return offrir(`nashor-${nashor.retour}`, '🟣', 'Le Nashor arrive', contre,
    choix('🟣', 'Tous au Nashor', 'Trois minutes de force s\'il est à vous. Perdre le combat coûte cher.', [{ quoi: 'objectif', objectif: 'nashor' }, null]),
    pousser('bas', 'L\'échanger : pousser', 'À l\'autre bout de la carte. Ils auront le champ libre au Nashor.', AVANT),
    choix('🧱', 'Les attendre au milieu', 'Sous votre tour, vous vous battez mieux. Ils choisissent quand.', [{ quoi: 'defendre', ligne: 'milieu', plus: AVANT }, null]));
  if (bientot(dragon)) return offrir(`dragon-${dragon.retour}`, '🐉', 'Le dragon arrive', `${contre}. Dragons : ${k.dragons} à ${M.cotes[1 - camp].dragons}`,
    choix('🐉', 'Tous au dragon', 'Vous y serez les premiers. Vos lignes se vident.', [{ quoi: 'objectif', objectif: 'dragon' }, null]),
choix('⚔️', 'Y aller pour se battre', 'Le premier qui se montre à la fosse, vous lui sautez dessus.', [{ quoi: 'objectif', objectif: 'dragon', hardi: true }, null]),
    choix('🌾', 'Chacun sa ligne', 'L\'or des sbires, sans risque. Le dragon leur est offert.', [{ quoi: 'libre' }, null]));
  const danger = assiegee(M, camp);
  if (danger && !(M.t - k.vus.siege < 240)) {
    const ligne = danger[0].ligne || 'milieu', autre = ligne === 'haut' ? 'bas' : 'haut';
    return offrir('siege', '🧱', `Ils sont ${danger[1]} devant ${danger[0].ligne ? `ta tour, ${LIEU[ligne].replace('le ', 'en ').replace('en milieu', 'au milieu')}` : 'ton nexus'}`, contre,
      choix('🧱', 'Tous à la tour', 'Elle se bat avec vous. Le reste de la carte est à eux.', [{ quoi: 'defendre', ligne }, null]),
      choix('⚔️', 'Leur sauter dessus', 'Tout de suite, sans regarder le nombre.', [{ quoi: 'aller', x: danger[0].x, y: danger[0].y }, null], [{ quoi: 'engager' }, nous.filter(c => dist(c, danger[0]) < 25).map(c => c.r)]),
      danger[0].ligne && pousser(autre, 'La laisser, et pousser', 'Une tour pour une tour.'));
  }
  if (depuis < ENTRE) return null;
  if (plus >= 2) {
    const ligne = avancee(M, camp), o = nashor.pv > 0 ? nashor : dragon.pv > 0 ? dragon : null, sous = nous.reduce((s, c) => s + c.or, 0);
    return offrir('avance', '💥', `${5 - eux.length} des leurs sont tombés`, `${contre}, pour ${Math.ceil(Math.min(...M.champs.filter(c => c.camp !== camp && !enVie(c)).map(c => c.mort)) - M.t)} secondes au moins`,
      pousser(ligne, 'Pousser', 'La vague y est déjà loin. Une tour, si vous faites vite.'),
      o && choix(o.quoi === 'dragon' ? '🐉' : '🟣', o.quoi === 'dragon' ? 'Prendre le dragon' : 'Prendre le Nashor', 'Personne ou presque pour vous le voler.', [{ quoi: 'objectif', objectif: o.quoi }, null]),
      choix('🏠', 'Rentrer s\'équiper', `${Math.round(sous / 100) * 100} pièces d'or à dépenser, et la vie pleine.`, [{ quoi: 'rentrer' }, null]));
  }
  if (plus <= -2) {
    const ligne = avancee(M, 1 - camp);
    return offrir('retard', '🩹', `${5 - nous.length} des tiens sont tombés`, contre,
      choix('🧱', `Tenir ${LIEU[ligne]}`, 'Leur vague y est la plus loin chez vous.', [{ quoi: 'defendre', ligne }, null]),
      choix('🏠', 'Rentrer se soigner', 'Ils ont la carte. Personne d\'autre ne tombe.', [{ quoi: 'rentrer' }, null]),
      pousser(ligne === 'haut' ? 'bas' : 'haut', 'Pousser', 'Là où ils ne sont pas. Si on vous attrape, c\'est pire.'));
  }
  const x = depuis > 190 && M.champs.some(c => c.camp === camp && c.r === 'jungle' && enVie(c)) && isole(M, camp);
  if (x && x.voisin) return offrir(`isole-${x.proie.r}`, '🎯', `${nomCourt(x.proie.n)} est loin de sa tour`, 'Personne avec lui, de ce que vous voyez',
    choix('🎯', 'L\'attraper à deux', `Ton jungler et ${nomCourt(x.voisin.n)}. Les autres gardent leurs lignes.`, [x.ordre, x.qui]),
    choix('⚔️', 'Tout le monde dessus', 'Il n\'en sort pas, mais vos lignes se vident.', [x.ordre, null]),
    choix('🌾', 'Laisser faire', 'C\'est peut-être un appât.'));
  return null;
}
/** La réponse à un moment : ses ordres partent, sans coûter de voix. */
export function repondre(M, camp, choix) { M.cotes[camp].parle = M.t; for (const [ordre, qui] of choix.ordres) transmettre(M, camp, ordre, qui); }
/** Ce qui est arrivé entre deux temps, lu du fil : par camp, { elim, tour, dragon, nashor }. */
export const suites = (M, de, a) => [0, 1].map(camp => Object.fromEntries(['elim', 'tour', 'dragon', 'nashor'].map(q => [q, M.fil.filter(x => x.quoi === q && x.camp === camp && !x.seule && x.t > de && x.t <= a).length])));
