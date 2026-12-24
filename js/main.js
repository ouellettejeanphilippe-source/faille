/*
 * LE CONTRÔLEUR : l'écran titre et ses couches (js/menu.js, js/vitrine.js, js/regles.js), la sauvegarde et le méta, et les
 * couches que les deux modes partagent — la carte d'un joueur, le repêchage, le sommaire, la feuille, le direct,
 * l'ouverture d'un paquet. Chaque mode a sa coquille, à qui ce module se passe en contexte (`J`) :
 *
 *   la saison   js/saison-jeu.js, sur js/saison.js ;
 *   le 18-0     js/dixhuit-jeu.js, sur js/partie.js.
 *
 * Une partie est une graine et un journal de gestes : js/sauvegardes.js la garde, le mode la rejoue, js/meta.js en note le
 * résumé. Ce qui s'affiche est le niveau, les badges ou une vraie stat, jamais une cote.
 */
import { chargerIndex, chargerSplit, chargerChampions } from './data.js';
import { hasard, graineDe } from './hasard.js';
import { esc, virgule } from './util.js';
import { imageLP, iconeChampion } from './images.js';
import { brancherRetour } from './pile.js';
import { brancherGlisser } from './glisser.js';
import { profilsDuSplit } from './cotes.js';
import { ROLES, carte, ecussonHtml, retournerFiche, brancherInclinaison } from './fiche.js';
import { tempoDuSplit, equipeReelle, jouerPartie } from './sim.js';
import { serieDe, feuilleSerie } from './split.js';
import { bannir, choisir, ecranRepechage } from './tableau-repechage.js';
import { repechageDe } from './repechage.js';
import { COACHS } from './rogue.js';
import { tirerAdversaires, cleDe } from './gestion.js';
import { nouvellePartie, contratDe, sauvegarde, rejouer, refsDuJournal, refDe } from './partie.js';
import { nouvelleSaison, sauvegardeSaison, rejouerSaison, competDe, cinqDe, VERSION_SAISON } from './saison.js';
import { entrerSaison, rendreSaison, brancherSaison, signeDe } from './saison-jeu.js';
import { ouOnEnEst } from './saison-vues.js';
import { entrerDixHuit, rendreDixHuit, brancherDixHuit, ouEnEstLe18, ficheDu18 } from './dixhuit-jeu.js';
import { ecranSommaire } from './soir.js';
import { statsDuSplit } from './palmares.js';
import { terrainDe } from './terrain.js';
import { nouveauMeta, noter, acheter, porter, clubDe, deblocagesDe, collectionDe, exigenceDe, choisirExigence, coachDe, MODES, modeDe, premiereRun } from './meta.js';
import { lireIndex, migrer, partieActive, lirePartie, ecrirePartie, activer, supprimer, exporter, importer, lireMeta, ecrireMeta, lireOptions, ecrireOptions } from './sauvegardes.js';
import { ecranTitre, ecranMenu, ecranParties, ecranDepart, ecranExhibition } from './menu.js';
import { ecranDeblocages, ecranPalmares, ecranCollection, ecranAlbum } from './vitrine.js';
import { ecranRegles } from './regles.js';
import { ouvrirDirect, fermerDirect, faillePlate } from './direct.js';
import { ecranAvantFaille, lancerFaille, arreterFaille, pauserFaille, toucherFaille } from './coach-jeu.js';
import { NIVEAUX } from './coach-sim.js';
import { ouvrirPaquet, fermerPaquet } from './ouverture.js';
import { activerSons, jouerSon } from './sons.js';

const $ = s => document.querySelector(s);

const G = { index: null, champions: null, splits: new Map(), P: null, pid: null, de: null, meta: null, options: null, vue: 'titre', repechage: null, exhib: null, faille: { equipes: null, niveau: 'serieux', cinq: null } };
/* Les couches, de celle du dessus à celle du dessous : le retour ferme la première ouverte. */
const COUCHES = ['#ouverture', '#carte', '#direct', '#feuille', '#sommaire', '#album', '#repechage', '#vestiaire', '#depart', '#exhibition', '#coach', '#deblocages', '#collection', '#palmares', '#regles', '#parties', '#menu'];
const ctx = () => ({ splits: G.splits, classes: G.champions.classes, champions: G.champions });
const enSaison = P => P.mode === 'rogue';
/* La compétition où l'on joue : la ligue, ou un tournoi de la saison. */
const compet = () => (G.P ? (enSaison(G.P) ? competDe(G.P) : G.P.L) : null);

/* Un split chargé, avec ses profils et son tempo, gardé pour la suite. */
async function lireSplit(id) {
  if (!G.splits.has(id)) {
    const split = await chargerSplit(id);
    G.splits.set(id, { split, profils: profilsDuSplit(split), tempo: tempoDuSplit(split) });
  }
  return G.splits.get(id);
}
const ids = () => G.index.splits.map(s => s.id);
const idNeuf = () => `${Date.now().toString(36)}${Math.floor(G.de() * 1296).toString(36).padStart(2, '0')}`;

/* ---- LA SAUVEGARDE ET LE MÉTA ---- */
function garder() {
  const P = G.P;
  ecrirePartie(G.pid, enSaison(P) ? sauvegardeSaison(P) : sauvegarde(P), P.club.nom, enSaison(P) ? ouOnEnEst(P) : `${ouEnEstLe18(P)}${ficheDu18(P)}`);
  if (noter(G.meta, G.pid, P)) ecrireMeta(G.meta);
}
/* Une run du Rogue d'avant la saison (sauvegarde v9 et moins) : ses médailles et ses cartes sont au méta ; elle ne se rejoue plus. */
const soldee = sv => !!sv && sv.mode !== 'dixhuit' && !(sv.v >= VERSION_SAISON);
/* La partie active, si elle se reprend. */
const aContinuer = () => { const a = partieActive(); return a && !soldee(lirePartie(a.id)) ? a : null; };
/* Une partie sauvegardée, rejouée : ses splits d'abord chargés. null si elle ne rejoue plus (les splits ont changé). */
async function charger(id) {
  const sv = lirePartie(id);
  if (!sv || soldee(sv)) return null;
  try {
    await Promise.all((sv.mode === 'rogue' ? sv.ids : refsDuJournal(sv.log)).map(lireSplit));
    return sv.mode === 'rogue' ? rejouerSaison(sv, ctx()) : rejouer(sv, ctx());
  } catch { return null; }
}

/* La couleur de ton club teint l'interface : celle de la partie en jeu, sinon celle que tu portes. */
function teindre() {
  const c = G.vue === 'jeu' && G.P && G.P.club.couleur ? G.P.club.couleur : clubDe(G.meta).couleur;
  document.documentElement.style.setProperty('--club-vif', c);
}

/* Un mot qui passe, en bas de l'écran : ce qui a été refusé, et pourquoi. */
let minuterie = null;
function avis(texte) {
  $('#avis').textContent = texte;
  // Au-dessus de la barre d'action de l'écran (« Jouer ce soir ») et de la barre du bas : il ne cache jamais ce qu'on touche (Cap 82-0, V23 G1).
  const bas = [...document.querySelectorAll('.actionbar, #nav')].filter(e => !e.hidden && e.offsetHeight).reduce((h, e) => Math.min(h, e.getBoundingClientRect().top), innerHeight);
  $('#avis').style.bottom = bas < innerHeight ? `${Math.round(innerHeight - bas + 8)}px` : '';
  $('#avis').hidden = false;
  clearTimeout(minuterie);
  minuterie = setTimeout(() => { $('#avis').hidden = true; }, 3000);
}

/* ---- LE TABLEAU INDICATEUR : le retour, où en est la partie, ses chiffres, le menu ---- */
function majTete() {
  const P = G.P, enJeu = G.vue === 'jeu' && !!P;
  $('#retourBtn').hidden = !COUCHES.some(id => !$(id).hidden);
  $('#menuBtn').hidden = !enJeu || !$('#menu').hidden;
  $('#teteNom').textContent = enJeu ? P.club.nom : 'Faille';
  $('#teteEcusson').innerHTML = ecussonHtml(enJeu ? P.club : { ...clubDe(G.meta), code: 'FAI' });
  $('#jauge').hidden = !enJeu || enSaison(P) || P.etape !== 'bati';
  $('#teteSaison').hidden = !enJeu || !enSaison(P);
  if (!enJeu) $('#teteEtat').textContent = 'Le jeu de gestion des splits';
  else if (!enSaison(P)) $('#teteEtat').textContent = ouEnEstLe18(P);
}

function montrer(id) {
  $(id).hidden = false;
  $(id).scrollTop = 0;
  majTete();
}
function fermer(id) {
  if ($(id).hidden) return false;
  if (id === '#ouverture') { fermerPaquet(); majTete(); return true; }
  // Le premier retour met la partie en pause ; le deuxième la quitte.
  if (id === '#coach') { if (pauserFaille()) return true; arreterFaille(); }
  $(id).hidden = true;
  if (id === '#direct') fermerDirect();
  majTete();
  return true;
}

function rendre() {
  teindre();
  const jeu = G.vue === 'jeu' && !!G.P, saison = jeu && enSaison(G.P);
  $('#titre').hidden = jeu;
  $('#saison').hidden = !saison;
  if (!saison) $('#nav').hidden = true;
  if (!jeu || saison) for (const id of ['#bati', '#split']) $(id).hidden = true;
  if (!jeu) $('#titre-corps').innerHTML = ecranTitre(G.meta, aContinuer(), G.options.sons);
  else if (saison) rendreSaison();
  else rendreDixHuit();
  for (const [id, f] of Object.entries(RENDUS)) if (!$(id).hidden) f();
  majTete();
}

/* ---- LES COUCHES DU MENU : ce qui se redessine quand la partie ou le méta change, si c'est ouvert ---- */
const RENDUS = {
  '#menu': () => { $('#menu').innerHTML = ecranMenu(G.meta, G.options.sons); },
  '#parties': () => { $('#parties').innerHTML = ecranParties(lireIndex(), id => soldee(lirePartie(id))); },
  '#regles': () => { $('#regles').innerHTML = ecranRegles(); },
  '#deblocages': () => { $('#deblocages').innerHTML = ecranDeblocages(G.meta); },
  '#palmares': () => { $('#palmares').innerHTML = ecranPalmares(G.meta); },
  '#collection': () => { $('#collection').innerHTML = ecranCollection(G.meta, G.index.splits, new Map([...G.splits].map(([id, s]) => [id, s.split.equipes.reduce((n, e) => n + e.joueurs.length, 0)]))); },
  '#depart': () => { $('#depart').innerHTML = ecranDepart(G.meta); },
  '#exhibition': () => { $('#exhibition').innerHTML = ecranExhibition(G.exhib); },
};
function ouvrir(nom) {
  if (!RENDUS[`#${nom}`]) return;
  RENDUS[`#${nom}`]();
  montrer(`#${nom}`);
}

/* L'EXHIBITION : deux vrais vestiaires sortis de la roulette, une partie en direct, rien de compté. */
async function ouvrirExhibition(neuf = true) {
  if (neuf) G.exhib = null;
  RENDUS['#exhibition']();
  montrer('#exhibition');
  if (!neuf && G.exhib) return;
  const adv = await tirerAdversaires(G.de, ids(), lireSplit, equipeReelle, 2);
  G.exhib = adv.map(a => {
    const { split, profils, tempo } = G.splits.get(a.id);
    const e = split.equipes.find(x => x.nom === a.e);
    return { nom: e.nom, split: split.nom, moteur: equipeReelle(split, e, profils, tempo) };
  });
  if (!$('#exhibition').hidden) RENDUS['#exhibition']();
}
function jouerExhibition() {
  const [A, B] = G.exhib || [];
  if (!A || !B) return;
  const graine = Math.floor(G.de() * 2 ** 32);
  const f = jouerPartie(A.moteur, B.moteur, graine);
  const joueurs = [A, B].map((x, k) => f.equipes[k].joueurs.map(j => {
    const b = x.moteur.cinq[j.r] && x.moteur.cinq[j.r].bassin;
    const champion = b && b[0] ? b[0][0] : null;
    return { n: j.n, r: j.r, champion, icone: champion ? iconeChampion(G.champions, champion) : null };
  }));
  montrer('#direct');
  ouvrirDirect($('#direct'), { feuille: f, noms: [A.nom, B.nom], joueurs, graine: graineDe(graine, 'direct'), toi: null });
}

/* SUR LA FAILLE (js/coach-jeu.js) : deux vrais vestiaires, ou le cinq de ta saison contre l'un d'eux ; rien de compté. */
const dessinerFaille = () => { $('#coach').innerHTML = ecranAvantFaille(G.faille.equipes, G.faille.niveau, G.faille.cinq); };
async function ouvrirFaille(avecCinq = false) {
  const a = aContinuer();
  G.faille.equipes = null;
  dessinerFaille();
  montrer('#coach');
  if (!G.faille.cinq && a) {
    const R = a.id === G.pid && G.P ? G.P : await charger(a.id);
    if (R && enSaison(R) && R.L) G.faille.cinq = { nom: R.club.nom, cinq: Object.fromEntries(Object.entries(cinqDe(R)).map(([r, c]) => [r, c.moteur])) };
  }
  const tires = await tirerAdversaires(G.de, ids(), lireSplit, equipeReelle, 2);
  const reelles = tires.map(x => { const { split, profils } = G.splits.get(x.id); return equipeReelle(split, split.equipes.find(e => e.nom === x.e), profils); });
  G.faille.equipes = [avecCinq ? G.faille.cinq : reelles[0], reelles[1]];
  if (!$('#coach').hidden) dessinerFaille();
}
function toucherCoach(ev) {
  const b = ev.target.closest('button');
  if (!b || b.disabled || toucherFaille(b)) return;
  if (NIVEAUX[b.dataset.coachNiveau]) { G.faille.niveau = b.dataset.coachNiveau; dessinerFaille(); }
  else if (b.id === 'coach-autres') ouvrirFaille();
  else if (b.id === 'coach-cinq') ouvrirFaille(true);
  else if (b.id === 'coach-jouer') lancerFaille($('#coach'), { equipes: G.faille.equipes, niveau: G.faille.niveau, graine: Math.floor(G.de() * 2 ** 32), champions: G.champions, fin: () => ouvrirFaille() });
}

async function ouvrirAlbum(id) {
  const { split, profils } = await lireSplit(id);
  $('#album').innerHTML = ecranAlbum(G.meta, split, profils);
  montrer('#album');
}

/* Les gestes des écrans du menu : ouvrir, acheter, porter, les parties, les sons. */
const GESTES = {
  ouvrir: nom => ouvrir(nom),
  sons: () => { G.options.sons = !G.options.sons; ecrireOptions(G.options); activerSons(G.options.sons); rendre(); },
  acheter: cle => { if (acheter(G.meta, cle)) { ecrireMeta(G.meta); jouerSon('medaille'); } rendre(); },
  porter: cle => { const [genre, id] = cle.split(':'); if (porter(G.meta, genre, id)) ecrireMeta(G.meta); rendre(); },
  coachChoisi: id => { if (COACHS[id]) { G.meta.coach = id; ecrireMeta(G.meta); } rendre(); },
  mode: id => { if (MODES[id]) { G.meta.mode = id; ecrireMeta(G.meta); } rendre(); },
  exigence: n => { if (choisirExigence(G.meta, Number(n))) ecrireMeta(G.meta); rendre(); },
  album: id => ouvrirAlbum(id),
  reprendre: id => reprendre(id),
  exporter: id => telecharger(id),
  supprimer: id => {
    if (!window.confirm('Effacer cette partie ? Ses médailles et sa collection te restent.')) return;
    supprimer(id);
    if (id === G.pid) { G.P = null; G.pid = null; G.vue = 'titre'; }
    rendre();
  },
};
const BOUTONS = {
  't-continuer': () => reprendre(aContinuer().id), 't-nouvelle': () => ouvrir('depart'), 't-exhibition': () => ouvrirExhibition(), 't-faille': () => ouvrirFaille(), 'exhib-autres': () => ouvrirExhibition(),
  'exhib-jouer': () => jouerExhibition(), 'm-titre': () => auTitre(), 'd-commencer': () => nouvelle(),
};
function toucherMenu(ev) {
  const b = ev.target.closest('button');
  if (!b) {
    const c = ev.target.closest('[data-carte-col]');
    if (c && (ev.type === 'click' || ev.key === 'Enter')) carteDeCollection(c.dataset.carteCol);
    return;
  }
  if (b.disabled || ev.type !== 'click') return;
  const g = Object.keys(b.dataset).find(k => GESTES[k]);
  if (g) GESTES[g](b.dataset[g]); else if (BOUTONS[b.id]) BOUTONS[b.id]();
}

/* Le fichier d'une partie, téléchargé. */
function telecharger(id) {
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(new Blob([exporter(id)], { type: 'application/json' }));
  lien.download = `faille-${id}.json`;
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
}

async function importerFichier(ev) {
  const f = ev.target.files && ev.target.files[0];
  if (!f) return;
  try {
    const id = importer(await f.text());
    await reprendre(id);
  } catch (err) { avis(err.message); }
}

/* Reprend une partie sauvegardée. */
async function reprendre(id) {
  if (soldee(lirePartie(id))) { avis('Cette run est d\'avant la saison : ses médailles et ses cartes te restent, mais elle ne se reprend plus.'); return; }
  const P = await charger(id);
  if (!P) { avis('Cette partie ne se rejoue plus : les splits ont changé depuis.'); return; }
  G.pid = id;
  G.P = P;
  activer(id);
  if (P.ignores) garder(); else if (noter(G.meta, G.pid, G.P)) ecrireMeta(G.meta);
  entrer();
  if (P.ignores) avis(`Ta partie se rejoue avec les règles d'aujourd'hui : ${P.ignores} geste${P.ignores > 1 ? 's' : ''} d'avant ne joue${P.ignores > 1 ? 'nt' : ''} plus.`);
}

/* LA PARTIE NEUVE : le mode, ton club ; à la saison, ton coach, tes déblocages et ta collection, gardés dans sa sauvegarde. */
async function nouvelle() {
  const bouton = $('#d-commencer');
  bouton.disabled = true;
  bouton.textContent = 'On ouvre les vestiaires…';
  try {
    const m = G.meta, graine = Math.floor(G.de() * 2 ** 32);
    let P;
    if (modeDe(m) === 'rogue') {
      await Promise.all(ids().map(lireSplit));
      const col = [];
      for (const cle of collectionDe(m).keys()) { try { col.push({ cle, niveau: contratDe(ctx(), refDe(cle)).niveau }); } catch { /* un split qui a changé : la carte n'entre pas au classeur */ } }
      P = nouvelleSaison(graine, { ids: ids(), coach: coachDe(m), club: clubDe(m), deb: deblocagesDe(m), exig: exigenceDe(m), col, premiere: premiereRun(m) }, ctx());
    } else P = nouvellePartie(graine, { club: clubDe(m) });
    G.pid = idNeuf();
    G.P = P;
    garder();
    entrer();
  } catch (err) {
    avis(`Les splits n'ont pas chargé : ${err.message}`);
    RENDUS['#depart']();
  }
}
/* Entre en partie : les couches se ferment, l'écran du mode s'ouvre. */
function entrer() {
  for (const id of COUCHES) fermer(id);
  G.vue = 'jeu';
  if (enSaison(G.P)) entrerSaison(); else entrerDixHuit();
  rendre();
}
function auTitre() {
  for (const id of COUCHES) fermer(id);
  G.vue = 'titre';
  rendre();
}

/* ---- LES COUCHES PARTAGÉES ---- */
/* La carte d'un joueur : le carton, et son split. */
function carteDuRef(ref, options = {}) {
  const { split, profils } = G.splits.get(ref.id);
  const equipe = split.equipes.find(e => e.nom === ref.e);
  const j = equipe.joueurs.find(x => x.n === ref.n && x.r === ref.r);
  const col = collectionDe(G.meta).get(cleDe(ref));
  return { split, equipe, html: carte({ split, equipe, j, profil: profils.joueurs.get(j), champions: G.champions, bouton: false, collection: col && col.copies ? col : null, ...options }) };
}
/* Ses stats chez toi, en une ligne, dans la ligue en cours. */
function chezToi(ref) {
  const c = enSaison(G.P) && G.P.L && signeDe(G.P, ref);
  const l = c && statsDuSplit(G.P.L).find(x => x.i === 0 && x.n === c.n && x.r === c.r);
  return l ? `${l.pj} parties, ${virgule(l.k / l.pj)} / ${virgule(l.m / l.pj)} / ${virgule(l.a / l.pj)}` : null;
}
function montrerCarte(ref, options = {}) {
  $('#carte').innerHTML = carteDuRef(ref, { chezToi: chezToi(ref), ...options }).html;
  montrer('#carte');
}
/* La carte d'un joueur de ta collection. */
async function carteDeCollection(cle) {
  const [id, e, n, r] = cle.split('|');
  const { split, profils } = await lireSplit(id);
  const equipe = split.equipes.find(x => x.nom === e);
  const j = equipe && equipe.joueurs.find(x => x.n === n && x.r === r);
  if (!j) return;
  $('#carte').innerHTML = carte({ split, equipe, j, profil: profils.joueurs.get(j), champions: G.champions, bouton: false, collection: collectionDe(G.meta).get(cle) });
  montrer('#carte');
}

/*
 * L'OUVERTURE D'UN PAQUET (js/ouverture.js) : il est déjà tiré et gardé au journal ; on le dévoile, la meilleure carte en
 * dernier. Une ★ Étoile ou un ★ Phénomène s'annonce d'abord (le walkout) : l'année, le rôle, le logo de son équipe.
 */
const eclatDe = c => (c.cout >= 5 ? 2 : c.cout >= 3 ? 1 : 0);
function ouvrirPaquetDeJoueurs({ titre, metal, marque }, refs) {
  const contrats = refs.map(ref => contratDe(ctx(), ref)).sort((a, b) => a.cout - b.cout);
  const cartes = contrats.map(c => ({ ...carteDuRef(c.ref), eclat: eclatDe(c), c }));
  const v = cartes[cartes.length - 1];
  const walkout = v && v.eclat === 2 ? [String(v.split.annee), ROLES[v.c.r], v.equipe.logo ? `<img src="${imageLP(v.equipe.logo)}" alt="">` : esc(v.equipe.nom)] : null;
  ouvrirPaquet($('#ouverture'), { pack: { titre, metal, marque, n: `${refs.length} joueurs`, sous: 'Tes premiers signés' }, cartes, walkout, fin: () => majTete() });
  majTete();
}

/* LE REPÊCHAGE d'une partie : `jouer(rp)` la joue avec tes choix, ou sans eux (automatique). */
function ouvrirRepechage(r) {
  G.repechage = r;
  rendreRepechage();
  montrer('#repechage');
}
const rendreRepechage = () => { const { L, d, s } = G.repechage; $('#repechage').innerHTML = ecranRepechage(L, d, G.champions, s); };
function toucherRepechage(ev) {
  const b = ev.target.closest('button');
  if (!b || b.disabled || !G.repechage) return;
  const { L, d, jouer } = G.repechage;
  if (b.dataset.ban) { bannir(L, d, b.dataset.ban); rendreRepechage(); return; }
  if (b.dataset.role) { choisir(L, d, b.dataset.role, b.dataset.champ); rendreRepechage(); return; }
  if (b.id !== 'repe-jouer' && b.id !== 'repe-auto') return;
  G.repechage = null;
  fermer('#repechage');
  jouer(b.id === 'repe-jouer' ? { bans: d.bans, choix: d.choix } : null);
}

/* Les dix joueurs d'une feuille et leur champion : celui du repêchage, sinon leur plus joué. */
function joueursDe(C, s, k, feuille, camps) {
  const rp = repechageDe(s, k);
  return camps.map((i, x) => feuille.equipes[x].joueurs.map(j => {
    const choix = rp && rp.choix[i === s.a ? 0 : 1][j.r];
    const bassin = C.equipes[i].cinq[j.r] && C.equipes[i].cinq[j.r].n === j.n ? C.equipes[i].cinq[j.r].bassin : [];
    const champion = choix || (bassin[0] && bassin[0][0]) || null;
    return { n: j.n, r: j.r, champion, icone: champion ? iconeChampion(G.champions, champion) : null };
  }));
}
/* Une partie dans le temps : `camps`, les numéros des équipes [bleu, rouge] ; `de`, `arret`, `fin` : js/direct.js. */
function ouvrirPartie({ C, s, k, feuille, camps, graine, de, arret, fin }) {
  montrer('#direct');
  ouvrirDirect($('#direct'), { feuille, noms: camps.map(i => C.equipes[i].nom), joueurs: joueursDe(C, s, k, feuille, camps), graine, toi: camps.includes(0) ? camps.indexOf(0) : null, de, arret, fin });
}
/* Une partie jouée, par « clé de la série|numéro de la partie » : { C, s, k, p, graine }, ou null. */
function partieJouee(quoi) {
  const C = compet(), [cle, n] = quoi.split('|'), k = Number(n);
  const s = C && serieDe(C, cle), p = s && s.parties[k];
  return p ? { C, s, k, p, graine: graineDe(C.graine, `${cle}-${k}-direct`) } : null;
}
function regarder(quoi) {
  const x = partieJouee(quoi);
  if (x) ouvrirPartie({ ...x, feuille: x.p.feuille, camps: [x.p.bleu, x.p.rouge] });
}
function ouvrirSommaire(quoi) {
  const x = partieJouee(quoi);
  if (!x) return;
  const T = terrainDe(x.p.feuille, [x.C.equipes[x.p.bleu].nom, x.C.equipes[x.p.rouge].nom], x.graine);
  $('#sommaire').innerHTML = ecranSommaire(x.C, x.s, x.k, G.champions, faillePlate(T));
  montrer('#sommaire');
}
function ouvrirFeuille(cle) {
  const C = compet(), s = C && serieDe(C, cle);
  if (!s || s.gagnant === null) return;
  $('#feuille').innerHTML = feuilleSerie(C, s);
  montrer('#feuille');
}
/* Un geste sur une partie jouée, où qu'elle soit dite : son direct, son sommaire, sa feuille. Vrai s'il est pris. */
function toucherPartie(ev) {
  const x = ev.target.closest('[data-direct], [data-sommaire], [data-serie]');
  if (!x || (ev.type !== 'click' && ev.key !== 'Enter')) return false;
  if (x.dataset.direct) regarder(x.dataset.direct); else if (x.dataset.sommaire) ouvrirSommaire(x.dataset.sommaire); else ouvrirFeuille(x.dataset.serie);
  return true;
}

/* ---- LE DÉMARRAGE ---- */
async function demarrer() {
  G.de = hasard(Date.now());
  G.options = lireOptions();
  activerSons(G.options.sons);
  G.meta = lireMeta() || nouveauMeta();
  [G.index, G.champions] = await Promise.all([chargerIndex(), chargerChampions()]);
  $('#source').textContent = `Données : ${G.index.source}. Photos et logos : Leaguepedia.`;
  if (!G.index.splits.length) {
    $('#titre-corps').innerHTML = '<p class="etat">Aucun split bâti : lance scripts/build_splits.mjs.</p>';
    return;
  }
  migrer(idNeuf());
  // Le dé de la visite reprend une graine neuve, tirée de l'heure.
  G.de = hasard(graineDe(Date.now(), 'visite'));

  for (const id of ['#titre', '#menu', '#parties', '#deblocages', '#palmares', '#collection', '#depart', '#album', '#exhibition']) {
    $(id).addEventListener('click', toucherMenu);
    $(id).addEventListener('keydown', toucherMenu);
  }
  $('#parties').addEventListener('change', importerFichier);
  $('#menuBtn').addEventListener('click', () => ouvrir('menu'));
  $('#repechage').addEventListener('click', toucherRepechage);
  $('#coach').addEventListener('click', toucherCoach);
  for (const id of ['#feuille', '#sommaire']) { $(id).addEventListener('click', toucherPartie); $(id).addEventListener('keydown', toucherPartie); }
  // La carte : la toucher, ou « ↻ », la retourne.
  $('#carte').addEventListener('click', ev => { if (!ev.target.closest('.signer-carte') && ev.target.closest('[data-retourner]')) retournerFiche(ev.target.closest('.fiche')); });
  const J = { partie: () => G.P, ctx, ids, lireSplit, de: () => G.de, champions: () => G.champions, garder, avis, rendre, montrer, fermer, ouvrir, auTitre, carteDuRef, montrerCarte, ouvrirPaquetDeJoueurs, ouvrirRepechage, ouvrirPartie, regarder, toucherPartie };
  brancherSaison(J);
  brancherDixHuit(J);
  brancherInclinaison(document);
  brancherRetour(COUCHES.map(id => () => fermer(id)));
  brancherGlisser();
  rendre();
}

demarrer().catch(err => { $('#titre-corps').innerHTML = `<p class="etat">Erreur : ${esc(err.message)}</p>`; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
