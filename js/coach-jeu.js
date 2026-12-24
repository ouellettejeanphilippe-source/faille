/*
 * SUR LA FAILLE, L'ÉCRAN : tu mènes ton cinq par la voix (le moteur : js/coach-sim.js). La carte se touche : un ennemi, on
 * va sur lui ; une fosse, on prend l'objectif ; une tour d'en face, on pousse sa ligne ; une des tiennes, on la défend ;
 * ailleurs, on y va. Sans joueur choisi, l'ordre va à toute l'équipe.
 *
 * Le rythme : la partie file, ralentit dans un vrai combat, et s'arrête à chaque moment (`moment`) sur deux ou trois choix. Entre
 * les deux, les consignes tiennent, celle de l'équipe et celle de chaque joueur, et le capitaine mène la routine.
 *
 * Au téléphone, la carte se regarde de près et suit l'action ; la petite carte montre tout ; un choix la montre au complet.
 * Rien ne compte nulle part.
 */
import { esc, nomCourt, virgule } from './util.js';
import { horloge } from './split.js';
import { ROLES } from './fiche.js';
import { iconeChampion } from './images.js';
import { jouerSon } from './sons.js';
import { BASES, BOIS, CAMPS, FOSSES, MURS, TRACES } from './terrain.js';
import { creerFaille, avancer, coacher, mener, moment, repondre, suites, ordonner, voit, pvMax, ORDRES, PLANS, CONSIGNES, NIVEAUX, VOIX, PAS, RASSEMBLER } from './coach-sim.js';

/* LE TEMPS : secondes de partie par seconde. Le calme file ; un combat à trois ou plus ralentit tout : on le voit, et un ordre a le temps d'y servir. */
const CALME = 10, COMBAT = 2.2;
const VITESSES = [1, 2, 4];
const RAPIDES = ['engager', 'reculer', 'libre'];
const FIL_TIENT = 2800, BULLE = 2200;   // en millisecondes
const ZOOM = 6.8;                // une unité de la carte, en pixels, quand la carte entière serait trop petite
const RAYON = 17;                // un champion, en pixels
const MINI = 96;                 // la petite carte, en pixels
let F = null;                    // la partie en cours

/** L'avant-match. `equipes` : [toi, eux] ou null ; `cinq` : ta saison a un cinq à amener ; `niveau` : le coach d'en face. */
export function ecranAvantFaille(equipes, niveau, cinq) {
  const cote = (e, k) => `<li class="case pleine"><span class="case-role">${k ? 'Eux' : 'Toi'}</span><span class="qui"><b>${esc(e.nom)}</b><small>${esc(Object.values(e.cinq).map(j => nomCourt(j.n)).join(', '))}</small></span></li>`;
  return `<h2>Sur la Faille</h2>
    <p class="sous">Tes cinq jouent, toi tu décides : tes consignes les guident, et la partie s'arrête quand il y a un choix à faire.</p>
    ${equipes ? `<ol class="alignement">${equipes.map(cote).join('')}</ol>` : '<p class="sous">La roulette tourne…</p>'}
    <h3>Le coach d'en face</h3><div class="puces">${Object.entries(NIVEAUX).map(([id, [mot]]) => `<button class="puce${id === niveau ? ' on' : ''}" data-coach-niveau="${id}">${mot}</button>`).join('')}</div>
    <h3>Ce que tu décides</h3><ul class="regles-liste"><li>Les moments : la partie s'arrête avant un dragon, devant une tour assiégée, quand plusieurs sont tombés. Tu choisis, elle repart.</li><li>Les consignes : une pour l'équipe, une pour chaque joueur (touche-le). Elles tiennent jusqu'à ce que tu les changes, et celle du joueur passe avant.</li><li>Les ordres, quand tu veux : touche la carte. Un ennemi, on va sur lui ; le dragon ou le Nashor, on le prend ; une tour, on la pousse ou on la défend. Glisse pour regarder ailleurs.</li><li>Un ordre à l'équipe coûte ${VOIX.equipe} de voix ; choisis un joueur, et c'est ${VOIX.seul}.</li><li>Répondre à un moment ne coûte rien.</li></ul>
    <div class="actionbar"><button id="coach-jouer" class="go"${equipes ? '' : ' disabled'}>Commencer</button><button id="coach-autres"${equipes ? '' : ' disabled'}>Autres équipes</button>${cinq ? '<button id="coach-cinq">Avec mon cinq</button>' : ''}</div>`;
}

/* Le plus joué de chacun, jamais deux fois le même champion. */
function picksDe(cinq, pris) {
  return Object.fromEntries(Object.entries(cinq).map(([r, j]) => { const x = j.bassin.map(b => b[0]).find(c => !pris.has(c)) || j.bassin[0][0]; pris.add(x); return [r, x]; }));
}

/** Lance la partie dans `el`. `fin()` : retour à l'avant-match. */
export function lancerFaille(el, { equipes, niveau, graine, champions, fin }) {
  arreterFaille();
  const pris = new Set(), M = creerFaille(equipes, { graine, picks: equipes.map(e => picksDe(e.cinq, pris)), classes: champions.classes });
  el.innerHTML = `<div class="fa-jeu"><div class="fa-tete"><span class="fa-camp"><b>${esc(equipes[0].nom)}</b><i id="fa-0"></i></span><span class="fa-centre"><b id="fa-score"></b><small id="fa-temps"></small></span><span class="fa-camp eux"><b>${esc(equipes[1].nom)}</b><i id="fa-1"></i></span></div>
    <div class="fa-vue"><canvas id="fa-carte" aria-label="La Faille : touche un endroit pour y envoyer ton équipe, glisse pour regarder ailleurs"></canvas><p id="fa-fil" class="fa-fil" aria-live="polite"></p></div>
    <div class="fa-mains"><div class="fa-voix"><span id="fa-a"></span><span id="fa-voix" class="pips"></span></div>
    <div id="fa-cinq" class="fa-cinq">${Object.keys(ROLES).map((r, i) => `<button class="fa-joueur" data-fa-role="${r}" aria-label="${esc(M.champs[i].n)}"><img alt="" src="${iconeChampion(champions, M.champs[i].champion) || ''}"><b>${esc(nomCourt(M.champs[i].n))}</b><i class="fa-vie"><i></i></i><small></small><em></em></button>`).join('')}</div>
    <div class="fa-consignes" id="fa-consignes"></div>
    <div class="fa-ordres">${RAPIDES.map(q => `<button data-fa-ordre="${q}">${ORDRES[q][0]} ${ORDRES[q][1].replace('Jouez libre', 'Libre')}</button>`).join('')}<button id="fa-pause" aria-label="Pause">❚❚</button><button id="fa-vite" aria-label="Vitesse">×1</button></div>
    <div id="fa-moment" class="fa-moment" hidden></div></div></div>`;
  const cv = el.querySelector('canvas');
  const images = M.champs.map(c => { const u = iconeChampion(champions, c.champion); if (!u) return null; const i = new Image(); i.src = u; return i; });
  F = { el, cv, M, niveau, fin, images, choisi: null, vitesse: 0, pause: false, reste: 0, avant: performance.now(), vu: 0, pings: [], fond: null, places: M.champs.map(c => [c.x, c.y]), vis: [], pv: M.champs.map(c => c.pv), coups: M.champs.map(() => 0), bulles: M.champs.map(() => null), anim: 0, texte: null, cam: { x: 22, y: 78 }, suivi: 2, regard: 0, allure: CALME, combat: 0, moment: null, choix: [], doigt: null };
  // Le premier choix : comment on joue.
  arreter({ ico: '📋', titre: 'Comment on joue ?', fait: 'Ta consigne d\'équipe. Elle se change en tout temps.', choix: Object.entries(PLANS).map(([plan, [ico, mot, effet]]) => ({ ico, mot, effet, plan, ordres: [] })) });
  cv.addEventListener('pointerdown', poser);
  cv.addEventListener('pointermove', glisser);
  cv.addEventListener('pointerup', lever);
  cv.addEventListener('pointercancel', () => { if (F) F.doigt = null; });
  F.anim = requestAnimationFrame(image);
}
/** Arrête la partie et libère l'écran. */
export function arreterFaille() { if (F) cancelAnimationFrame(F.anim); F = null; }
/** Le retour en pleine partie : il la met d'abord en pause. Vrai s'il a servi à ça. */
export function pauserFaille() {
  if (!F || (F.pause && !F.moment) || F.quitte || F.M.gagnant !== null) return false;
  F.pause = true;
  // Devant un choix, un premier retour prévient, le second quitte.
  if (F.moment) { F.quitte = true; annoncer('Encore une fois « Retour » pour quitter la partie.'); }
  chiffres();
  return true;
}

/* ---- LES MOMENTS : tout s'arrête, la carte se montre au complet, et tu choisis ---- */
function arreter(x) {
  F.moment = x;
  F.choisi = null;
  F.reste = 0;
  if (x.cle) jouerSon('objectif');
  const el = F.el.querySelector('#fa-moment');
  el.innerHTML = `<h3>${x.ico} ${esc(x.titre)}</h3><p>${esc(x.fait)}</p>${x.choix.map((c, i) => `<button data-fa-choix="${i}"><i>${i + 1}</i><b>${c.ico} ${esc(c.mot)}</b><small>${esc(c.effet)}</small></button>`).join('')}`;
  el.hidden = false;
}
function trancher(i) {
  const x = F.moment, c = x && x.choix[i];
  if (!c) return;
  if (c.plan) F.M.cotes[0].plan = c.plan;
  else { repondre(F.M, 0, c); F.choix.push({ t: F.M.t, titre: x.titre, mot: c.mot }); }
  Object.assign(F, { moment: null, pause: false, quitte: false, regard: 0 });
  F.el.querySelector('#fa-moment').hidden = true;
  jouerSon('signer');
  annoncer(c.plan ? 'Touche un joueur pour lui donner sa consigne à lui.' : `${c.ico} ${c.mot}`);
}

/* ---- LE TEMPS ---- */
const ecart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/* Un combat qu'on voit : un des tiens frappe ou se fait frapper. Rend son milieu, ou null. */
function leCombat(M) {
  const pris = new Set();
  for (const c of M.champs) {
    const x = c.but && c.but.cible;
    if (c.mort === null && x && x.mort === null && ecart(c, x) < 10.5 && voit(M, 0, c.camp ? c : x)) { pris.add(c); pris.add(x); }
  }
  if (!pris.size) return null;
  F.gros = pris.size > 2;
  const xs = [...pris];
  return { x: xs.reduce((s, c) => s + c.x, 0) / xs.length, y: xs.reduce((s, c) => s + c.y, 0) / xs.length };
}
function image(t) {
  if (!F) return;
  const dt = Math.min(0.1, (t - F.avant) / 1000), M = F.M;
  F.avant = t;
  if (!F.pause && !F.moment && M.gagnant === null && !document.hidden) {
    F.lieu = leCombat(M);
    if (F.lieu && F.gros) F.combat = t;
    const v = VITESSES[F.vitesse], vise = t - F.combat < 900 && F.combat ? COMBAT * v : CALME * v;
    F.allure += (vise - F.allure) * Math.min(1, dt * 6);
    F.reste += dt * F.allure;
    while (F.reste >= PAS) { F.places = M.champs.map(c => [c.x, c.y]); avancer(M); coacher(M, 1, F.niveau); mener(M, 0); F.reste -= PAS; const x = moment(M, 0); if (x) arreter(x); }
  }
  evenements(t);
  regarder(t, dt);
  dessiner(t);
  if (t - (F.maj || 0) > 200) { F.maj = t; chiffres(); }
  if (M.gagnant !== null) { F.fini = F.fini || t; if (t - F.fini > 1600) { resultat(); return; } }
  F.anim = requestAnimationFrame(image);
}
const SON = { elim: 'elim', tour: 'tour', dragon: 'objectif', nashor: 'objectif' };
const annoncer = (mot, camp = null) => { F.texte = { mot, camp, t: performance.now() }; };
function evenements(t) {
  for (; F.vu < F.M.fil.length; F.vu++) {
    const x = F.M.fil[F.vu];
    if (SON[x.quoi]) jouerSon(SON[x.quoi]);
    if (x.texte) annoncer(x.texte, x.camp);
  }
  F.M.champs.forEach((c, i) => {
    if (c.pv < F.pv[i] - 4) F.coups[i] = t;
    F.pv[i] = c.pv;
    if (!c.camp && c.dit && c.dit !== (F.bulles[i] || {}).dit) F.bulles[i] = { dit: c.dit, t };
  });
}

/* ---- LE REGARD : la carte au complet quand elle se lit ; sinon, de près, là où ça se passe ---- */
function cadre() {
  const w = F.cv.clientWidth, h = F.cv.clientHeight, plein = Math.min(w, h) / 100, z = plein >= 4.8 || F.moment ? plein : ZOOM;
  return { w, h, z, pres: z > plein * 1.05 };
}
/* De près, on peut regarder un peu passé le coin d'en haut : leur base ne reste pas sous la petite carte. */
const borner = (v, demi, avant, apres) => (demi >= 50 ? 50 : Math.max(demi - avant, Math.min(100 - demi + apres, v)));
function regarder(t, dt) {
  const { w, h, z, pres } = cadre(), M = F.M, marge = pres ? (MINI + 6) / z : 0;
  if (!w) return;
  if (!F.doigt && t - F.regard > 5000) {
    if (F.choisi) F.suivi = M.champs.findIndex(c => c.r === F.choisi);
    const c = M.champs[F.suivi], but = !F.choisi && F.lieu ? F.lieu : c.mort === null ? c : null;
    if (but) { const k = Math.min(1, dt * 3.5); F.cam.x += (but.x - F.cam.x) * k; F.cam.y += (but.y - F.cam.y) * k; }
  }
  F.cam.x = borner(F.cam.x, w / 2 / z, 0, marge);
  F.cam.y = borner(F.cam.y, h / 2 / z, marge, 0);
}
/* La petite carte, dans le coin : elle montre tout, et on la touche pour regarder ailleurs. */
const dansLaMini = (x, y) => { const k = cadre(); return k.pres && x > k.w - MINI - 6 && y < MINI + 6; };
const regarderLa = (x, y) => { const k = cadre(); F.cam = { x: ((x - (k.w - MINI - 6)) / MINI) * 100, y: ((y - 6) / MINI) * 100 }; F.regard = performance.now(); };
const surLaCarte = (x, y) => { const k = cadre(); return { x: F.cam.x + (x - k.w / 2) / k.z, y: F.cam.y + (y - k.h / 2) / k.z }; };
const point = ev => { const b = F.cv.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; };
function poser(ev) {
  const [x, y] = point(ev), mini = dansLaMini(x, y);
  F.doigt = { x, y, mini, loin: false, cam: { ...F.cam } };
  F.cv.setPointerCapture(ev.pointerId);
  if (mini) regarderLa(x, y);
}
function glisser(ev) {
  const d = F && F.doigt;
  if (!d) return;
  const [x, y] = point(ev);
  if (d.mini) { regarderLa(x, y); return; }
  if (Math.hypot(x - d.x, y - d.y) > 10) d.loin = true;
  if (d.loin) { const { z } = cadre(); F.cam = { x: d.cam.x - (x - d.x) / z, y: d.cam.y - (y - d.y) / z }; F.regard = performance.now(); }
}
function lever(ev) {
  const d = F && F.doigt;
  if (!d) return;
  F.doigt = null;
  if (!d.mini && !d.loin) toucherCarte(surLaCarte(...point(ev)));
}

/* ---- LES ORDRES ---- */
function donner(ordre, p, qui = F.choisi ? [F.choisi] : null) {
  const M = F.M;
  if (M.gagnant !== null || F.moment) return;
  // Un objectif encore loin : on le dit, et l'ordre ne coûte rien.
  const o = ordre.objectif && M.objectifs[ordre.objectif];
  if (o && o.pv <= 0 && o.retour > M.t + RASSEMBLER) { annoncer(`${ordre.objectif === 'dragon' ? 'Le dragon' : 'Le Nashor'} arrive dans ${horloge((o.retour - M.t) / 60)}. Trop tôt.`); jouerSon('tap'); return; }
  const parti = ordonner(M, 0, ordre, qui);
  jouerSon(parti ? 'signer' : 'tap');
  if (!parti) { annoncer('Plus de voix : elle revient toute seule.'); return; }
  if (p) F.pings.push({ x: p.x, y: p.y, t: performance.now(), ico: ORDRES[ordre.quoi][0] });
  if (F.choisi) { F.suivi = M.champs.findIndex(c => c.r === F.choisi); F.choisi = null; }
  chiffres();
}
function toucherCarte(p) {
  const M = F.M, k = 1 / cadre().z, plus = (xs, px) => xs.map(x => [x, ecart(x, p)]).filter(([, d]) => d < px * k).sort((a, b) => a[1] - b[1]).map(([x]) => x)[0];
  const ici = i => ({ i, ...(F.vis[i] || M.champs[i]) });
  const ennemi = plus(M.champs.map((c, i) => (c.camp && c.mort === null && voit(M, 0, c) ? ici(i) : null)).filter(Boolean), 26);
  if (ennemi) { donner({ quoi: 'cibler', cible: ennemi.i }, ennemi); return; }
  const mien = plus(M.champs.map((c, i) => (!c.camp && c.mort === null ? ici(i) : null)).filter(Boolean), 24);
  if (mien && F.choisi !== M.champs[mien.i].r) { choisir(M.champs[mien.i].r); return; }
  const fosse = plus(Object.values(M.objectifs), 38);
  if (fosse) { donner({ quoi: 'objectif', objectif: fosse.quoi }, fosse); return; }
  const tour = plus([...M.tours.filter(x => x.pv > 0), ...M.nexus], 26);
  if (tour) { donner({ quoi: tour.camp ? 'pousser' : 'defendre', ligne: tour.ligne || 'milieu' }, tour); return; }
  donner({ quoi: 'aller', x: Math.max(2, Math.min(98, p.x)), y: Math.max(2, Math.min(98, p.y)) }, p);
}
function choisir(r) {
  F.choisi = F.choisi === r ? null : r;
  F.regard = 0;
  chiffres();
}
/** Un bouton de l'écran de la partie. Vrai s'il est pris. */
export function toucherFaille(b) {
  if (!F) return false;
  const { faRole, faOrdre, faChoix, faConsigne } = b.dataset;
  if (faRole) choisir(faRole);
  else if (faOrdre) donner({ quoi: faOrdre });
  else if (faChoix) trancher(+faChoix);
  else if (faConsigne) {
    if (F.choisi) F.M.champs.find(c => !c.camp && c.r === F.choisi).consigne = faConsigne;
    else F.M.cotes[0].plan = faConsigne;
    jouerSon('signer');
  }
  else if (b.id === 'fa-pause') F.pause = !F.pause;
  else if (b.id === 'fa-vite') F.vitesse = (F.vitesse + 1) % VITESSES.length;
  else if (b.id === 'fa-fini') { const fin = F.fin; arreterFaille(); fin(); return true; }
  else return false;
  if (F) chiffres();
  return true;
}

/* ---- CE QUI SE LIT ---- */
const or = (M, camp) => M.champs.filter(c => c.camp === camp).reduce((s, c) => s + c.or + c.equip, 0);
function chiffres() {
  const { el, M } = F, $ = q => el.querySelector(q), k = M.cotes, la = performance.now();
  if (!$('#fa-score')) return;
  $('#fa-score').textContent = `${k[0].kills} – ${k[1].kills}`;
  const avance = or(M, 0) - or(M, 1);
  $('#fa-temps').textContent = `${horloge(M.t / 60)} · ${Math.abs(avance) < 300 ? 'or égal' : `${avance > 0 ? '+' : '−'}${virgule(Math.abs(avance) / 1000)} k`}`;
  [0, 1].forEach(c => { $(`#fa-${c}`).textContent = `${k[c].tours} 🏰 ${k[c].dragons} 🐉${k[c].nashor > M.t ? ' 🟣' : ''}`; });
  $('#fa-voix').innerHTML = `Ta voix ${Array.from({ length: VOIX.max }, (_, i) => `<i class="${i < Math.floor(k[0].voix) ? 'on' : ''}"></i>`).join('')}`;
  $('#fa-a').innerHTML = F.choisi ? `Tu parles à <b>${esc(nomCourt(M.champs.find(c => c.camp === 0 && c.r === F.choisi).n))}</b>` : 'Tu parles à <b>toute l\'équipe</b>';
  const o = M.objectifs, quand = x => (x.pv > 0 ? 'là' : horloge(Math.max(0, x.retour - M.t) / 60)), dit = F.texte && la - F.texte.t < FIL_TIENT ? F.texte : null;
  $('#fa-fil').textContent = F.pause && !F.moment ? 'En pause : tes ordres passent' : dit ? dit.mot : `🐉 ${quand(o.dragon)} · 🟣 ${quand(o.nashor)}`;
  $('#fa-fil').className = `fa-fil${dit && dit.camp !== null ? ` camp-${dit.camp}` : ''}`;
  el.querySelectorAll('.fa-joueur').forEach((b, i) => {
    const c = M.champs[i];
    b.classList.toggle('on', F.choisi === c.r);
    b.classList.toggle('mort', c.mort !== null);
    b.querySelector('.fa-vie i').style.width = `${(100 * c.pv) / pvMax(M, c)}%`;
    b.querySelector('small').textContent = c.mort !== null ? `${Math.ceil(c.mort - M.t)} s` : `${c.k}/${c.m}/${c.a}`;
    b.querySelector('em').textContent = c.ordre ? ORDRES[c.ordre.quoi][0] : c.attente.length ? '…' : c.consigne && c.consigne !== 'son_jeu' ? CONSIGNES[c.r][c.consigne][0] : '';
  });
  // La consigne de celui à qui tu parles ; elle ne se redessine que quand elle change, pour ne pas bouger sous le doigt.
  const lui = F.choisi && M.champs.find(c => !c.camp && c.r === F.choisi), jeu = lui ? CONSIGNES[lui.r] : PLANS, tenue = lui ? lui.consigne || 'son_jeu' : k[0].plan, cle = `${F.choisi}-${tenue}`;
  if (cle !== F.consigne) {
    F.consigne = cle;
    $('#fa-consignes').innerHTML = `<p>${esc(jeu[tenue][2])}</p>${Object.entries(jeu).map(([id, [ico, mot]]) => `<button class="${id === tenue ? 'on' : ''}" data-fa-consigne="${id}" aria-pressed="${id === tenue}"><span>${ico}</span>${mot}</button>`).join('')}`;
  }
  $('#fa-pause').textContent = F.pause ? '▶' : '❚❚';
  $('#fa-pause').setAttribute('aria-label', F.pause ? 'Reprendre' : 'Pause');
  $('#fa-vite').textContent = `×${VITESSES[F.vitesse]}`;
}
/* Tes choix, et ce qui est arrivé dans la minute et demie qui a suivi (ou jusqu'au choix d'après) : des faits, pas un jugement. */
function lesChoix(M) {
  const NOMS = { elim: ['élimination', 'éliminations'], tour: ['tour', 'tours'], dragon: ['dragon', 'dragons'], nashor: ['Nashor', 'Nashor'] };
  const dire = x => Object.entries(x).filter(([, n]) => n).map(([q, n]) => `${n} ${NOMS[q][n > 1 ? 1 : 0]}`).join(', ');
  return F.choix.length ? `<h3>Tes choix, et la suite</h3><ol class="fa-suites">${F.choix.map((c, i) => {
    const [n, e] = suites(M, c.t, Math.min(c.t + 90, (F.choix[i + 1] || { t: Infinity }).t)).map(dire);
    return `<li><small>${horloge(c.t / 60)}</small><span><b>${esc(c.mot)}</b><small>${esc(c.titre)}. ${n || e ? [n && `Vous : ${n}`, e && `Eux : ${e}`].filter(Boolean).join('. ') : 'Rien n\'est tombé'}.</small></span></li>`;
  }).join('')}</ol>` : '';
}
function resultat() {
  const { M, el } = F, gagne = M.gagnant === 0, k = M.cotes;
  jouerSon(gagne ? 'victoire' : 'defaite');
  el.innerHTML = `<article class="annonce"><span>${gagne ? '🏆' : '💥'}</span><h2 class="sa-titre">${gagne ? 'Le nexus est tombé' : 'Ton nexus est tombé'}</h2><p>${k[0].kills} éliminations à ${k[1].kills}, ${k[0].tours} tours à ${k[1].tours}, ${k[0].dragons} dragons à ${k[1].dragons}, en ${horloge(M.t / 60)}.</p></article>
    <ol class="courte">${M.champs.slice(0, 5).map((c, i) => { const x = M.champs[i + 5]; return `<li><small>${ROLES[c.r]}</small><span>${esc(nomCourt(c.n))} <b>${c.k}/${c.m}/${c.a}</b></span><span>${esc(nomCourt(x.n))} <b>${x.k}/${x.m}/${x.a}</b></span></li>`; }).join('')}</ol>
    ${lesChoix(M)}
    <div class="actionbar"><button id="fa-fini" class="go">Une autre partie</button></div>`;
}

/* ---- LA CARTE ---- */
const COULEURS = {};
const couleur = nom => (COULEURS[nom] ||= getComputedStyle(document.documentElement).getPropertyValue(nom).trim() || '#888');
const camp = c => couleur(c ? '--camp-rouge' : '--camp-bleu');
const trace = (g, pts, ferme) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (ferme) g.closePath(); };
/* Le décor ne se dessine qu'une fois par taille d'écran. */
function leFond(px) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = c.height = px;
  g.scale(px / 100, px / 100);
  g.fillStyle = '#101c1a'; g.fillRect(0, 0, 100, 100);
  g.lineJoin = g.lineCap = 'round';
  BOIS.forEach((bs, k) => bs.forEach(b => { trace(g, b, true); g.fillStyle = k ? '#251a20' : '#15222b'; g.fill(); }));
  g.strokeStyle = '#1d4252'; g.lineWidth = 8; trace(g, [[4, 4], [96, 96]]); g.stroke();
  g.strokeStyle = '#3d4640'; g.lineWidth = 4.4; for (const l of Object.values(TRACES)) { trace(g, l); g.stroke(); }
  g.fillStyle = '#080c0d'; for (const m of MURS) { trace(g, m, true); g.fill(); }
  CAMPS.flat().forEach(([, [x, y]]) => { g.beginPath(); g.arc(x, y, 1.1, 0, 7); g.fillStyle = '#4b5a50'; g.fill(); });
  Object.values(FOSSES).forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fillStyle = '#0e2029'; g.fill(); g.strokeStyle = '#33576a'; g.lineWidth = 0.6; g.stroke(); });
  BASES.forEach(([x, y], k) => { g.beginPath(); g.arc(x, y, 9, 0, 7); g.globalAlpha = 0.28; g.fillStyle = camp(k); g.fill(); g.globalAlpha = 1; });
  return c;
}
/* De loin, au téléphone, un champion se fait plus petit. */
const rayon = () => (F.moment && cadre().z < 4.8 ? 12 : RAYON);
/* Les champions qui se marchent dessus s'écartent, à l'écran seulement. */
function placer(part, k) {
  const M = F.M, min = 1.7 * rayon() * k, out = [];
  M.champs.forEach((c, i) => {
    if (c.mort !== null || (c.camp && !voit(M, 0, c))) return;
    const p = F.places[i], saut = Math.hypot(c.x - p[0], c.y - p[1]) > 5;
    out[i] = saut ? { x: c.x, y: c.y } : { x: p[0] + (c.x - p[0]) * part, y: p[1] + (c.y - p[1]) * part };
  });
  for (let n = 0; n < 4; n++) for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) {
    const a = out[i], b = out[j];
    if (!a || !b) continue;
    let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d >= min) continue;
    if (d < 0.01) { dx = Math.cos(i * 2 + j); dy = Math.sin(i * 2 + j); d = 1; }
    const m = (min - Math.min(d, min)) / 2 / d;
    a.x -= dx * m; a.y -= dy * m; b.x += dx * m; b.y += dy * m;
  }
  return out;
}
function dessiner(t) {
  const { cv, M } = F, dpr = Math.min(2, devicePixelRatio || 1), { w, h, z, pres } = cadre();
  if (!w || !h) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); F.fond = leFond(Math.min(1600, Math.round(100 * z * dpr))); }
  // `k` : un pixel de l'écran, en unités de la carte.
  const g = cv.getContext('2d'), part = F.pause ? 1 : F.reste / PAS, k = 1 / z, vis = F.vis = placer(part, k);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#080c0d'; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(z * dpr, 0, 0, z * dpr, (w / 2 - F.cam.x * z) * dpr, (h / 2 - F.cam.y * z) * dpr);
  g.drawImage(F.fond, 0, 0, 100, 100);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const rond = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); };
  const barre = (x, y, l, p, teinte) => { g.fillStyle = '#000'; g.fillRect(x - (l / 2 + 1) * k, y - k, (l + 2) * k, 6 * k); g.fillStyle = teinte; g.fillRect(x - (l / 2) * k, y, l * Math.max(0, p) * k, 4 * k); };
  for (const x of M.tours) {
    if (x.pv <= 0) continue;
    g.fillStyle = camp(x.camp); g.strokeStyle = '#000'; g.lineWidth = k;
    trace(g, [[x.x - 8 * k, x.y + 11 * k], [x.x - 6 * k, x.y - 6 * k], [x.x, x.y - 13 * k], [x.x + 6 * k, x.y - 6 * k], [x.x + 8 * k, x.y + 11 * k]], true); g.fill(); g.stroke();
    if (x.pv < x.max) barre(x.x, x.y - 21 * k, 30, x.pv / x.max, camp(x.camp));
  }
  for (const x of M.nexus) { g.save(); g.translate(x.x, x.y); g.rotate(Math.PI / 4); g.fillStyle = x.pv > 0 ? camp(x.camp) : '#333'; g.fillRect(-13 * k, -13 * k, 26 * k, 26 * k); g.restore(); if (x.pv < x.max) barre(x.x, x.y - 26 * k, 48, x.pv / x.max, camp(x.camp)); }
  for (const o of Object.values(M.objectifs)) if (o.pv > 0) { g.font = `${30 * k}px sans-serif`; g.fillStyle = '#fff'; g.fillText(o.quoi === 'dragon' ? '🐉' : '🟣', o.x, o.y); if (o.pv < o.max) barre(o.x, o.y - 26 * k, 54, o.pv / o.max, couleur('--or')); }
  for (const v of M.vagues) {
    g.fillStyle = camp(v.camp);
    for (let i = 0; i < Math.min(9, Math.ceil(v.n)); i++) { rond(v.x + ((i % 3) - 1) * 8 * k, v.y + (Math.floor(i / 3) - 1) * 8 * k, 3 * k); g.fill(); }
  }
  // Où va chacun de ceux qui ont un ordre, et celui à qui tu parles.
  M.champs.slice(0, 5).forEach((c, i) => { if (vis[i] && c.but && (F.choisi === c.r || c.ordre)) { g.setLineDash([6 * k, 6 * k]); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2 * k; trace(g, [[vis[i].x, vis[i].y], [c.but.x, c.but.y]]); g.stroke(); g.setLineDash([]); } });
  for (const x of M.fil.slice(-14)) {
    const age = M.t - x.t;
    if (age > 3 || !['elim', 'ulti', 'eclair', 'tour'].includes(x.quoi)) continue;
    g.globalAlpha = 1 - age / 3; g.strokeStyle = x.quoi === 'eclair' ? '#fff' : camp(x.camp); g.lineWidth = 3 * k;
    rond(x.x, x.y, (14 + age * (x.quoi === 'ulti' ? 16 : 10)) * k); g.stroke();
    if (x.quoi === 'elim') { g.font = `${24 * k}px sans-serif`; g.fillStyle = '#fff'; g.fillText('💀', x.x, x.y - age * 8 * k); }
    g.globalAlpha = 1;
  }
  // Qui frappe qui : le trait part de celui qui frappe et file jusqu'à sa cible ; une tour tire de même.
  const coup = (a, b, teinte, i) => { const p = ((M.t * 1.6 + i * 0.37) % 1), q = Math.max(0, p - 0.35), en = u => [a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u]; g.strokeStyle = teinte; g.lineCap = 'round'; g.globalAlpha = 0.25; g.lineWidth = 1.5 * k; trace(g, [en(0), en(1)]); g.stroke(); g.globalAlpha = 1; g.lineWidth = 4 * k; trace(g, [en(q), en(p)]); g.stroke(); };
  M.champs.forEach((c, i) => { const x = c.but && c.but.cible, j = x ? M.champs.indexOf(x) : -1; if (j >= 0 && vis[i] && vis[j] && ecart(c, x) < 11) coup(vis[i], vis[j], camp(c.camp), i); });
  M.tours.forEach((b, i) => { const v = b.pv > 0 && b.vise && b.vise.mort === null && vis[M.champs.indexOf(b.vise)]; if (v) coup({ x: b.x, y: b.y - 13 * k }, v, couleur('--or'), i); });
  M.champs.forEach((c, i) => {
    const p = vis[i];
    if (!p) { if (c.camp && c.mort === null && c.vuA && M.t - c.vuA.t < 12) { g.globalAlpha = 0.6; g.font = `700 ${20 * k}px sans-serif`; g.fillStyle = camp(1); g.fillText('?', c.vuA.x, c.vuA.y); g.globalAlpha = 1; } return; }
    const la = F.choisi === c.r && !c.camp, r = (la ? RAYON + 3 : rayon()) * k, im = F.images[i], choc = t - F.coups[i] < 140;
    g.save(); rond(p.x, p.y, r); g.fillStyle = '#18222a'; g.fill(); g.clip();
    if (im && im.complete && im.naturalWidth) g.drawImage(im, p.x - r, p.y - r, 2 * r, 2 * r); else { g.fillStyle = '#fff'; g.font = `700 ${14 * k}px sans-serif`; g.fillText(c.n.slice(0, 2).toUpperCase(), p.x, p.y); }
    if (choc) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(p.x - r, p.y - r, 2 * r, 2 * r); }
    g.restore();
    rond(p.x, p.y, r); g.strokeStyle = la ? '#fff' : camp(c.camp); g.lineWidth = 3 * k; g.stroke();
    barre(p.x, p.y - r - 9 * k, 38, c.pv / pvMax(M, c), c.camp ? camp(1) : couleur('--bon'));
    if (c.rappel !== null) { g.beginPath(); g.arc(p.x, p.y, r + 5 * k, -1.57, -1.57 + 6.28 * (1 - (c.rappel - M.t) / 8)); g.strokeStyle = '#9fd8ff'; g.stroke(); }
  });
  // Ce qu'ils te répondent : jamais deux bulles l'une sur l'autre, la plus fraîche d'abord.
  const bulles = [];
  F.bulles.map((b, i) => ({ b, i })).filter(({ b, i }) => b && vis[i] && t - b.t < BULLE).sort((x, y) => y.b.t - x.b.t).forEach(({ b, i }) => {
    g.font = `700 ${13 * k}px sans-serif`;
    const l = g.measureText(b.dit.mot).width + 12 * k, p = vis[i], c = { x: p.x, y: p.y + (RAYON + 14) * k, l };
    if (bulles.some(q => Math.abs(q.y - c.y) < 22 * k && Math.abs(q.x - c.x) < (q.l + c.l) / 2)) return;
    bulles.push(c);
    g.fillStyle = 'rgba(255,255,255,.94)'; g.fillRect(c.x - l / 2, c.y - 10 * k, l, 20 * k); g.fillStyle = '#10181d'; g.fillText(b.dit.mot, c.x, c.y);
  });
  F.pings = F.pings.filter(p => t - p.t < 1100);
  for (const p of F.pings) { const a = Math.max(0, (t - p.t) / 1100); g.globalAlpha = 1 - a; g.strokeStyle = '#fff'; g.lineWidth = 4 * k; rond(p.x, p.y, (42 - 24 * a) * k); g.stroke(); g.font = `${26 * k}px sans-serif`; g.fillStyle = '#fff'; g.fillText(p.ico, p.x, p.y - 34 * k * a); g.globalAlpha = 1; }
  // Devant un choix : où mène chacun, à son numéro.
  if (F.moment) F.moment.choix.forEach((c, i) => {
    const o = c.ordres[0] && c.ordres[0][0]; if (!o) return;
    const mur = o.ligne && (o.quoi === 'pousser' ? M.tours.filter(x => x.camp && x.ligne === o.ligne && x.pv > 0)[0] || M.nexus[1] : M.tours.filter(x => !x.camp && x.ligne === o.ligne && x.pv > 0)[0] || M.nexus[0]);
    const p = o.objectif ? M.objectifs[o.objectif] : o.cible !== undefined ? vis[o.cible] || M.champs[o.cible] : o.quoi === 'aller' ? o : mur || null;
    if (!p) return;
    const x = p.x + (i - 1) * 22 * k, y = p.y - 28 * k;
    rond(x, y, 11 * k); g.fillStyle = couleur('--or'); g.fill(); g.fillStyle = '#10181d'; g.font = `800 ${15 * k}px sans-serif`; g.fillText(i + 1, x, y);
  });
  if (pres) laMini(g, w, h, z, dpr);
}
function laMini(g, w, h, z, dpr) {
  const M = F.M, u = 100 / MINI;
  g.setTransform((dpr * MINI) / 100, 0, 0, (dpr * MINI) / 100, (w - MINI - 6) * dpr, 6 * dpr);
  g.globalAlpha = 0.92; g.drawImage(F.fond, 0, 0, 100, 100); g.globalAlpha = 1;
  for (const x of M.tours) if (x.pv > 0) { g.fillStyle = camp(x.camp); g.fillRect(x.x - 1.5 * u, x.y - 1.5 * u, 3 * u, 3 * u); }
  for (const o of Object.values(M.objectifs)) if (o.pv > 0) { g.beginPath(); g.arc(o.x, o.y, 4 * u, 0, 7); g.fillStyle = couleur('--or'); g.fill(); }
  M.champs.forEach((c, i) => { if (!F.vis[i]) return; g.beginPath(); g.arc(c.x, c.y, 3.5 * u, 0, 7); g.fillStyle = camp(c.camp); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = u * 0.8; g.stroke(); });
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5 * u;
  const l = Math.min(100, w / z), k = Math.min(100, h / z);
  g.strokeRect(F.cam.x - l / 2, F.cam.y - k / 2, l, k);
  g.strokeStyle = '#000'; g.strokeRect(0, 0, 100, 100);
}
