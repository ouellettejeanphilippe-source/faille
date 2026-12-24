/*
 * LA COQUILLE DE LA SAISON : elle montre la scène en cours (js/saison-vues.js), lit les gestes et les joue par
 * js/saison.js. `J` vient du contrôleur (js/main.js) : le DOM, les couches, les cartes, la sauvegarde. Rien ne se décide
 * ici ; ce que l'écran retient (`V`) ne se garde pas.
 */
import { graineDe } from './hasard.js';
import { appliquerSaison, sceneDe, competDe, taSerieDe, sorteDe, preparerSoir } from './saison.js';
import { sceneDeLaFile, vueSoir, vueMatch, vueEquipe, vueLigue, vueFin, ouOnEnEst } from './saison-vues.js';
import { nouveauRepechage } from './tableau-repechage.js';
import { ARRETS } from './cartes.js';
import { CASES_DU_BANC } from './pieces.js';
import { contratDe, refDe } from './partie.js';
import { cleDe } from './gestion.js';
import { terrainDe } from './terrain.js';
import { faillePlate } from './direct.js';
import { jouerSon } from './sons.js';
import { resumeDe, medaillesDeLaPartie } from './meta.js';

const V = { onglet: 'soir', sous: { equipe: 'joueurs', ligue: 'classement' }, tenu: null, ouvre: false, cle: '' };
const SOUS = { equipe: [['joueurs', 'Joueurs'], ['banc', 'Banc et coach'], ['cartes', 'Cartes']], ligue: [['classement', 'Classement'], ['calendrier', 'Calendrier'], ['meneurs', 'Meneurs'], ['series', 'Séries'], ['points', 'Points'], ['tournoi', 'Tournoi']] };
let J = null;
const $ = q => document.querySelector(q);
const R = () => J.partie();

/** Entre dans une saison : l'écran repart à Ce soir. */
export function entrerSaison() { Object.assign(V, { onglet: 'soir', tenu: null, ouvre: false, cle: '' }); }

/* Une partie de la saison pour le direct et le sommaire : la compétition, la série, la partie. */
const graineDuDirect = (C, s, k) => graineDe(C.graine, `${s.cle}-${k}-direct`);

/** Dessine la scène en cours. */
export function rendreSaison() {
  const r = R(), scene = sceneDe(r), libre = scene === 'soir';
  V.ctx = J.ctx();
  V.contrat = cle => contratDe(V.ctx, refDe(cle));
  V.carteDe = ref => J.carteDuRef(ref).html;
  V.badges = ref => { const { split, profils } = V.ctx.splits.get(ref.id); return profils.joueurs.get(split.equipes.find(e => e.nom === ref.e).joueurs.find(j => j.n === ref.n && j.r === ref.r)).badges; };
  V.vestiaire = ({ id, e }) => { const x = V.ctx.splits.get(id); return { ...x, equipe: x.split.equipes.find(y => y.nom === e) }; };
  let vue;
  if (scene === 'match') {
    const M = r.match, C = competDe(r), s = taSerieDe(r), noms = M.camps.map(i => C.equipes[i].nom);
    vue = vueMatch(r, ARRETS[M.k] ? faillePlate(terrainDe(M.f, noms, graineDuDirect(C, s, s.parties.length)), ARRETS[M.k]) : '');
  } else if (scene === 'fin') vue = vueFin(r, medaillesDeLaPartie(resumeDe(r, 0)));
  else if (!libre) vue = sceneDeLaFile(r, V);
  else if (V.onglet === 'soir') vue = vueSoir(r);
  else vue = { corps: V.onglet === 'equipe' ? vueEquipe(r, V.sous.equipe) : vueLigue(r, V.sous.ligue), actions: '' };
  // Une scène neuve se lit du haut ; la même, redessinée, garde sa place.
  const cle = `${scene}-${libre ? `${V.onglet}-${V.sous[V.onglet] || ''}` : ''}-${r.log.length && !libre && scene !== 'match' ? r.file.length : ''}-${r.parties}`;
  const corps = $('#sa-vue');
  corps.innerHTML = vue.corps;
  if (cle !== V.cle) corps.scrollTop = 0;
  V.cle = cle;
  $('#sa-actions').innerHTML = vue.actions;
  $('#sa-actions').hidden = !vue.actions;
  const sous = libre && SOUS[V.onglet];
  $('#sa-sousnav').hidden = !sous;
  if (sous) $('#sa-sousnav').innerHTML = sous.filter(([k]) => (k !== 'series' || r.L.series) && (k !== 'tournoi' || r.T)).map(([k, mot]) => `<button class="soustab${V.sous[V.onglet] === k ? ' on' : ''}" data-sa-sous="${k}">${mot}</button>`).join('');
  $('#nav').hidden = !libre;
  $('#saison').classList.toggle('sans-nav', !libre);
  for (const b of document.querySelectorAll('.navtab')) b.classList.toggle('on', b.dataset.section === V.onglet);
  $('#teteEtat').textContent = ouOnEnEst(r);
  $('#teteCoeurs').textContent = `${r.coeurs} ❤️`;
  $('#teteJetons').textContent = `${r.jetons} 🪙`;
}

/* Le geste : joué, gardé, redessiné. Refusé, il se dit. */
function faire(a, son = 'tap') {
  const r = R();
  try { appliquerSaison(r, a, J.ctx()); } catch (err) { J.avis(err.message); return false; }
  V.tenu = null;
  J.garder();
  jouerSon(son);
  J.rendre();
  return true;
}

/* La partie qui vient de se jouer, ou celle en cours, dans le temps : de la minute `de` jusqu'à l'arrêt. */
function voir(de, arret, C, s, k, f, camps) {
  J.ouvrirPartie({ C, s, k, feuille: f, camps, graine: graineDuDirect(C, s, k), de, arret, fin: () => { J.fermer('#direct'); } });
}
function jouerLaPartie(rp = null) {
  const r = R(), gros = !!sorteDe(r);
  if (!faire({ t: 'jouer', ...(rp ? { rp } : {}) }, 'pack')) return;
  if (!gros) jouerSon(r.dernier.gagne ? 'victoire' : 'defaite');
}
/* On rejoue jusqu'au prochain arrêt, et on le regarde ; au dernier, jusqu'au nexus. */
function reprendre(fin) {
  const r = R(), M = r.match, C = competDe(r), s = taSerieDe(r), k = s.parties.length, de = ARRETS[M.k], camps = M.camps;
  if (!faire({ t: 'reprendre', ...(fin ? { fin: true } : {}) })) return;
  if (fin) { jouerSon(r.dernier.gagne ? 'victoire' : 'defaite'); return; }
  if (r.match) voir(de, ARRETS[r.match.k], C, s, k, r.match.f, camps);
  else voir(de, Infinity, C, s, k, s.parties[k].feuille, camps);
}
/* D'un soir ordinaire au suivant, jusqu'à ce que quelque chose t'attende. */
function sauter() {
  const r = R();
  let n = 0, v = 0;
  while (sceneDe(r) === 'soir' && !sorteDe(r)) {
    try { appliquerSaison(r, { t: 'jouer' }, J.ctx()); } catch (err) { J.avis(err.message); break; }
    n++; if (r.dernier.gagne) v++;
  }
  J.garder();
  J.rendre();
  jouerSon(v * 2 >= n ? 'victoire' : 'defaite');
  J.avis(`${n} partie${n > 1 ? 's' : ''} : ${v} victoire${v > 1 ? 's' : ''}, ${n - v} défaite${n - v > 1 ? 's' : ''}.`);
}

const GESTES = {
  saSous: k => { V.sous[V.onglet] = k; J.rendre(); },
  saLu: () => faire({ t: 'lu' }),
  saClasseur: () => {
    const refs = R().file[0].refs;
    if (faire({ t: 'lu' }, 'pack')) J.ouvrirPaquetDeJoueurs({ titre: 'Ton classeur', metal: 'depart', marque: 'Classeur' }, refs);
  },
  // Une pièce : au banc plein, on choisit d'abord laquelle sort.
  saPiece: id => {
    const r = R(), marche = sceneDe(r) === 'marche';
    if (id && r.banc.length >= CASES_DU_BANC) { V.tenu = id; J.rendre(); return; }
    faire(marche ? { t: 'acheter', quoi: 'piece', id } : { t: 'piece', id: id || null }, 'signer');
  },
  saSort: sort => faire(sceneDe(R()) === 'marche' ? { t: 'acheter', quoi: 'piece', id: V.tenu, sort } : { t: 'piece', id: V.tenu, sort }, 'signer'),
  saLacher: () => { V.tenu = null; J.rendre(); },
  saSigner: x => { const [n, r] = x.split('|'); faire({ t: 'signer', n, r }, 'signer'); },
  saRelancer: () => faire({ t: 'relancer' }),
  saTenir: cle => { V.tenu = cle; J.rendre(); },
  saPrendre: sort => faire({ t: 'prendre', cle: V.tenu, sort: sort || null }, 'signer'),
  saPersonne: () => faire({ t: 'prendre', cle: null }),
  saCartePrise: id => faire(sceneDe(R()) === 'marche' ? { t: 'acheter', quoi: 'carte', id } : { t: 'carte', id: id || null }, 'signer'),
  saReponse: k => faire({ t: 'histoire', choix: Number(k) }),
  saMonter: id => faire({ t: 'acheter', quoi: 'monter', id }, 'medaille'),
  saRetirer: id => faire({ t: 'acheter', quoi: 'retirer', id }),
  saFermer: () => faire({ t: 'fermer' }),
  saPochette: () => faire({ t: 'pochette' }, 'pack'),
  saAffiche: j => faire({ t: 'affiche', jour: Number(j) }),
  saEnjeu: () => faire({ t: 'enjeu' }),
  saAligner: cle => faire({ t: 'aligner', cle }),
  saJouer: () => jouerLaPartie(),
  saSaut: sauter,
  saRepechage: () => {
    const r = R();
    preparerSoir(r);
    J.ouvrirRepechage({ L: competDe(r), s: taSerieDe(r), d: nouveauRepechage(competDe(r), taSerieDe(r)), jouer: jouerLaPartie });
  },
  saAppel: cle => faire({ t: 'appel', cle }, 'signer'),
  saReprendre: () => reprendre(false),
  saLaisser: () => reprendre(true),
  saNouvelle: () => J.ouvrir('depart'),
  saTitre: () => J.auTitre(),
};

/** Branche l'écran de la saison. */
export function brancherSaison(contexte) {
  J = contexte;
  const toucher = ev => {
    const b = ev.target.closest('button');
    if (b && (b.disabled || ev.type !== 'click')) return;
    if (b) { const g = Object.keys(b.dataset).find(k => GESTES[k]); if (g) { GESTES[g](b.dataset[g]); return; } }
    if (J.toucherPartie(ev)) return;
    const c = ev.target.closest('[data-sa-carte]');
    if (c && !b && (ev.type === 'click' || ev.key === 'Enter')) J.montrerCarte(refDe(c.dataset.saCarte));
  };
  $('#saison').addEventListener('click', toucher);
  $('#saison').addEventListener('keydown', toucher);
  $('#nav').addEventListener('click', ev => { const b = ev.target.closest('[data-section]'); if (b) { V.onglet = b.dataset.section; J.rendre(); } });
}
/** La clé d'un signé, pour ses stats au dos de sa carte. */
export const signeDe = (r, ref) => r.eff.find(c => cleDe(c.ref) === cleDe(ref)) || null;
