/*
 * SUR LA FAILLE, L'ÉCRAN : tu mènes ton cinq par la voix (le moteur : js/coach-sim.js). La carte se touche : un ennemi, on
 * va sur lui ; une fosse, on prend l'objectif ; une tour d'en face, on pousse sa ligne ; une des tiennes, on la défend ;
 * ailleurs, on y va. Sans joueur choisi, l'ordre va à toute l'équipe. La pause laisse donner ses ordres.
 *
 * Trois temps : l'avant-match (les équipes, le coach d'en face), la partie, le résultat. Rien ne compte nulle part.
 */
import { esc, nomCourt, virgule } from './util.js';
import { horloge } from './split.js';
import { ROLES } from './fiche.js';
import { iconeChampion } from './images.js';
import { jouerSon } from './sons.js';
import { BASES, BOIS, CAMPS, FOSSES, MURS, TRACES } from './terrain.js';
import { creerFaille, avancer, coacher, ordonner, voit, pvMax, ORDRES, NIVEAUX, VOIX, PAS } from './coach-sim.js';

const TEMPS = 4;                 // secondes de partie par seconde, à ×1
const VITESSES = [1, 2, 4];
const RAPIDES = ['engager', 'reculer', 'libre'];
const FIL_TIENT = 14;            // combien de secondes de partie un événement reste affiché
let F = null;                    // la partie en cours : { el, M, toi, choisi, vitesse, pause, … }

/** L'avant-match. `equipes` : [toi, eux] ou null ; `cinq` : ta saison a un cinq à amener ; `niveau` : le coach d'en face. */
export function ecranAvantFaille(equipes, niveau, cinq) {
  const cote = (e, k) => `<li class="case pleine"><span class="case-role">${k ? 'Eux' : 'Toi'}</span><span class="qui"><b>${esc(e.nom)}</b><small>${esc(Object.values(e.cinq).map(j => nomCourt(j.n)).join(', '))}</small></span></li>`;
  return `<h2>Sur la Faille</h2>
    <p class="sous">Tes cinq jouent, toi tu parles. Touche la carte pour les envoyer quelque part ; ils t'écoutent, sauf quand ils pensent mourir.</p>
    ${equipes ? `<ol class="alignement">${equipes.map(cote).join('')}</ol>` : '<p class="sous">La roulette tourne…</p>'}
    <h3>Le coach d'en face</h3><div class="puces">${Object.entries(NIVEAUX).map(([id, [mot]]) => `<button class="puce${id === niveau ? ' on' : ''}" data-coach-niveau="${id}">${mot}</button>`).join('')}</div>
    <h3>Tes ordres</h3><ul class="regles-liste"><li>Rien de choisi : toute l'équipe, ${VOIX.equipe} de voix. Un joueur choisi : ${VOIX.seul}.</li><li>Touche un ennemi : sur lui. Le dragon ou le Nashor : on le prend. Une tour : on la pousse, ou on la défend.</li><li>La pause arrête le temps ; tes ordres passent quand même.</li></ul>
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
  el.innerHTML = `<div class="fa-tete"><span class="fa-camp"><b>${esc(equipes[0].nom)}</b><i id="fa-0"></i></span><span class="fa-centre"><b id="fa-score"></b><small id="fa-temps"></small></span><span class="fa-camp eux"><b>${esc(equipes[1].nom)}</b><i id="fa-1"></i></span></div>
    <canvas id="fa-carte" aria-label="La Faille : touche un endroit pour y envoyer ton équipe"></canvas>
    <p id="fa-fil" class="fa-fil" aria-live="polite"></p>
    <div class="fa-voix"><span id="fa-a"></span><span id="fa-voix" class="pips"></span></div>
    <div id="fa-cinq" class="fa-cinq">${Object.keys(ROLES).map((r, i) => `<button class="fa-joueur" data-fa-role="${r}" aria-label="${esc(M.champs[i].n)}"><img alt="" src="${iconeChampion(champions, M.champs[i].champion) || ''}"><b>${esc(nomCourt(M.champs[i].n))}</b><i class="fa-vie"><i></i></i><small></small><em></em></button>`).join('')}</div>
    <div class="fa-ordres">${RAPIDES.map(q => `<button data-fa-ordre="${q}">${ORDRES[q][0]} ${ORDRES[q][1]}</button>`).join('')}</div>
    <div class="fa-ordres"><button id="fa-pause">Pause</button><button id="fa-vite">Vitesse ×1</button></div>`;
  const cv = el.querySelector('canvas');
  const images = M.champs.map(c => { const u = iconeChampion(champions, c.champion); if (!u) return null; const i = new Image(); i.src = u; return i; });
  F = { el, cv, M, niveau, fin, images, choisi: null, vitesse: 0, pause: false, reste: 0, avant: performance.now(), vu: 0, pings: [], fond: null, places: M.champs.map(c => [c.x, c.y]), anim: 0, texte: '' };
  cv.addEventListener('pointerdown', toucherCarte);
  F.anim = requestAnimationFrame(image);
}
/** Arrête la partie et libère l'écran. */
export function arreterFaille() { if (F) cancelAnimationFrame(F.anim); F = null; }
/** Le retour en pleine partie : il la met d'abord en pause. Vrai s'il a servi à ça. */
export function pauserFaille() {
  if (!F || F.pause || F.M.gagnant !== null) return false;
  F.pause = true;
  chiffres();
  return true;
}

/* ---- LE TEMPS ---- */
function image(t) {
  if (!F) return;
  const dt = Math.min(0.1, (t - F.avant) / 1000);
  F.avant = t;
  if (!F.pause && F.M.gagnant === null && !document.hidden) {
    F.reste += dt * TEMPS * VITESSES[F.vitesse];
    while (F.reste >= PAS) { F.places = F.M.champs.map(c => [c.x, c.y]); avancer(F.M); coacher(F.M, 1, F.niveau); F.reste -= PAS; }
  }
  evenements();
  dessiner();
  if (t - (F.maj || 0) > 200) { F.maj = t; chiffres(); }
  if (F.M.gagnant !== null) { F.fini = F.fini || t; if (t - F.fini > 1600) { resultat(); return; } }
  F.anim = requestAnimationFrame(image);
}
const SON = { elim: 'elim', tour: 'tour', dragon: 'objectif', nashor: 'objectif' };
function evenements() {
  for (; F.vu < F.M.fil.length; F.vu++) {
    const x = F.M.fil[F.vu];
    if (SON[x.quoi]) jouerSon(SON[x.quoi]);
    if (x.texte) { F.texte = x.texte; F.texteT = x.t; F.texteCamp = x.camp; }
  }
}

/* ---- LES ORDRES ---- */
function donner(ordre, p) {
  if (F.M.gagnant !== null) return;
  const parti = ordonner(F.M, 0, ordre, F.choisi ? [F.choisi] : null);
  jouerSon(parti ? 'signer' : 'tap');
  if (parti && p) F.pings.push({ ...p, t: performance.now(), ico: ORDRES[ordre.quoi][0] });
  if (!parti) { F.texte = 'Plus de voix : laisse-les jouer un peu.'; F.texteT = F.M.t; F.texteCamp = null; }
  else F.choisi = null;
  chiffres();
}
function toucherCarte(ev) {
  const b = F.cv.getBoundingClientRect(), p = { x: (100 * (ev.clientX - b.left)) / b.width, y: (100 * (ev.clientY - b.top)) / b.height }, M = F.M;
  const pres = (x, r) => Math.hypot(x.x - p.x, x.y - p.y) < r, plus = (xs, r) => xs.filter(x => pres(x, r)).sort((u, v) => Math.hypot(u.x - p.x, u.y - p.y) - Math.hypot(v.x - p.x, v.y - p.y))[0];
  const ennemi = plus(M.champs.filter(c => c.camp === 1 && c.mort === null && voit(M, 0, c)), 6);
  if (ennemi) { donner({ quoi: 'cibler', cible: M.champs.indexOf(ennemi) }, ennemi); return; }
  const fosse = plus(Object.values(M.objectifs), 7);
  if (fosse) { donner({ quoi: 'objectif', objectif: fosse.quoi }, fosse); return; }
  const mien = plus(M.champs.filter(c => c.camp === 0 && c.mort === null), 4);
  if (mien && F.choisi !== mien.r) { F.choisi = mien.r; chiffres(); return; }
  const tour = plus([...M.tours.filter(x => x.pv > 0), ...M.nexus], 6);
  if (tour) { donner({ quoi: tour.camp ? 'pousser' : 'defendre', ligne: tour.ligne || 'milieu' }, tour); return; }
  donner({ quoi: 'aller', x: p.x, y: p.y }, p);
}
/** Un bouton de l'écran de la partie. Vrai s'il est pris. */
export function toucherFaille(b) {
  if (!F) return false;
  if (b.dataset.faRole) F.choisi = F.choisi === b.dataset.faRole ? null : b.dataset.faRole;
  else if (b.dataset.faOrdre) donner({ quoi: b.dataset.faOrdre });
  else if (b.id === 'fa-pause') F.pause = !F.pause;
  else if (b.id === 'fa-vite') F.vitesse = (F.vitesse + 1) % VITESSES.length;
  else if (b.id === 'fa-fini') { const fin = F.fin; arreterFaille(); fin(); return true; }
  else return false;
  chiffres();
  return true;
}

/* ---- CE QUI SE LIT ---- */
const or = (M, camp) => M.champs.filter(c => c.camp === camp).reduce((s, c) => s + c.or + c.equip, 0);
function chiffres() {
  const { el, M } = F, $ = q => el.querySelector(q), k = M.cotes;
  if (!$('#fa-score')) return;
  $('#fa-score').textContent = `${k[0].kills} – ${k[1].kills}`;
  const ecart = or(M, 0) - or(M, 1);
  $('#fa-temps').textContent = `${horloge(M.t / 60)} · ${Math.abs(ecart) < 300 ? 'or égal' : `${ecart > 0 ? '+' : '−'}${virgule(Math.abs(ecart) / 1000)} k`}`;
  [0, 1].forEach(c => { $(`#fa-${c}`).textContent = `${k[c].tours} 🏰 ${k[c].dragons} 🐉${k[c].nashor > M.t ? ' 🟣' : ''}`; });
  $('#fa-voix').innerHTML = `Ta voix ${Array.from({ length: VOIX.max }, (_, i) => `<i class="${i < Math.floor(k[0].voix) ? 'on' : ''}"></i>`).join('')}`;
  $('#fa-a').innerHTML = F.choisi ? `Tu parles à <b>${esc(nomCourt(M.champs.find(c => c.camp === 0 && c.r === F.choisi).n))}</b>` : 'Tu parles à <b>toute l\'équipe</b>';
  const o = M.objectifs, quand = x => (x.pv > 0 ? 'là' : horloge(Math.max(0, x.retour - M.t) / 60));
  $('#fa-fil').textContent = F.texteT !== undefined && M.t - F.texteT < FIL_TIENT ? F.texte : `🐉 ${quand(o.dragon)} · 🟣 ${quand(o.nashor)}`;
  $('#fa-fil').className = `fa-fil${M.t - F.texteT < FIL_TIENT && F.texteCamp !== null ? ` camp-${F.texteCamp}` : ''}`;
  el.querySelectorAll('.fa-joueur').forEach((b, i) => {
    const c = M.champs[i];
    b.classList.toggle('on', F.choisi === c.r);
    b.classList.toggle('mort', c.mort !== null);
    b.querySelector('.fa-vie i').style.width = `${(100 * c.pv) / pvMax(M, c)}%`;
    b.querySelector('small').textContent = c.mort !== null ? `${Math.ceil(c.mort - M.t)} s` : `${c.niveau} · ${c.k}/${c.m}/${c.a}`;
    b.querySelector('em').textContent = c.ordre ? ORDRES[c.ordre.quoi][0] : c.attente.length ? '…' : '';
  });
  $('#fa-pause').textContent = F.pause ? 'Reprendre' : 'Pause';
  $('#fa-vite').textContent = `Vitesse ×${VITESSES[F.vitesse]}`;
}
function resultat() {
  const { M, el } = F, gagne = M.gagnant === 0, k = M.cotes;
  jouerSon(gagne ? 'victoire' : 'defaite');
  el.innerHTML = `<article class="annonce"><span>${gagne ? '🏆' : '💥'}</span><h2 class="sa-titre">${gagne ? 'Le nexus est tombé' : 'Ton nexus est tombé'}</h2><p>${k[0].kills} éliminations à ${k[1].kills}, ${k[0].tours} tours à ${k[1].tours}, ${k[0].dragons} dragons à ${k[1].dragons}, en ${horloge(M.t / 60)}.</p></article>
    <ol class="courte">${M.champs.slice(0, 5).map((c, i) => { const x = M.champs[i + 5]; return `<li><small>${ROLES[c.r]}</small><span>${esc(nomCourt(c.n))} <b>${c.k}/${c.m}/${c.a}</b></span><span>${esc(nomCourt(x.n))} <b>${x.k}/${x.m}/${x.a}</b></span></li>`; }).join('')}</ol>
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
function barre(g, x, y, l, part, teinte) { g.fillStyle = '#000'; g.fillRect(x - l / 2 - 0.2, y - 0.2, l + 0.4, 1.2); g.fillStyle = teinte; g.fillRect(x - l / 2, y, l * Math.max(0, part), 0.8); }
function dessiner() {
  const { cv, M } = F, px = Math.round(cv.clientWidth * Math.min(3, devicePixelRatio || 1));
  if (!px) return;
  if (cv.width !== px) { cv.width = cv.height = px; F.fond = leFond(px); }
  const g = cv.getContext('2d'), part = F.pause ? 1 : F.reste / PAS;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(F.fond, 0, 0);
  g.scale(px / 100, px / 100);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const x of M.tours) {
    if (x.pv <= 0) continue;
    g.fillStyle = camp(x.camp); g.fillRect(x.x - 1.5, x.y - 1.9, 3, 3.8);
    if (x.pv < x.max) barre(g, x.x, x.y - 3.4, 5, x.pv / x.max, camp(x.camp));
  }
  for (const x of M.nexus) { g.save(); g.translate(x.x, x.y); g.rotate(Math.PI / 4); g.fillStyle = x.pv > 0 ? camp(x.camp) : '#333'; g.fillRect(-2.4, -2.4, 4.8, 4.8); g.restore(); if (x.pv < x.max) barre(g, x.x, x.y - 5, 8, x.pv / x.max, camp(x.camp)); }
  for (const o of Object.values(M.objectifs)) if (o.pv > 0) { g.font = '6px sans-serif'; g.fillText(o.quoi === 'dragon' ? '🐉' : '🟣', o.x, o.y); if (o.pv < o.max) barre(g, o.x, o.y - 5, 9, o.pv / o.max, couleur('--or')); }
  for (const v of M.vagues) {
    g.fillStyle = camp(v.camp);
    for (let i = 0; i < Math.min(9, Math.ceil(v.n)); i++) { g.beginPath(); g.arc(v.x + ((i % 3) - 1) * 1.3, v.y + (Math.floor(i / 3) - 1) * 1.3, 0.52, 0, 7); g.fill(); }
  }
  // Où va celui à qui tu parles.
  for (const c of M.champs.slice(0, 5)) if (c.mort === null && c.but && (F.choisi === c.r || (c.ordre && !F.choisi))) { g.setLineDash([1, 1]); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.35; trace(g, [[c.x, c.y], [c.but.x, c.but.y]]); g.stroke(); g.setLineDash([]); }
  for (const x of M.fil.slice(-12)) {
    const age = M.t - x.t;
    if (age > 3 || !['elim', 'ulti', 'eclair', 'tour'].includes(x.quoi)) continue;
    g.globalAlpha = 1 - age / 3; g.strokeStyle = x.quoi === 'eclair' ? '#fff' : camp(x.camp); g.lineWidth = 0.7;
    g.beginPath(); g.arc(x.x, x.y, 2 + age * (x.quoi === 'ulti' ? 2 : 3), 0, 7); g.stroke(); g.globalAlpha = 1;
  }
  M.champs.forEach((c, i) => {
    if (c.mort !== null) return;
    const vu = c.camp === 0 || voit(M, 0, c), p = F.places[i];
    if (!vu) { if (c.vuA && M.t - c.vuA.t < 12) { g.globalAlpha = 0.5; g.font = '700 4px sans-serif'; g.fillStyle = camp(1); g.fillText('?', c.vuA.x, c.vuA.y); g.globalAlpha = 1; } return; }
    const saut = Math.hypot(c.x - p[0], c.y - p[1]) > 5, x = saut ? c.x : p[0] + (c.x - p[0]) * part, y = saut ? c.y : p[1] + (c.y - p[1]) * part, r = F.choisi === c.r && !c.camp ? 3.7 : 3;
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#18222a'; g.fill(); g.clip();
    const im = F.images[i];
    if (im && im.complete && im.naturalWidth) g.drawImage(im, x - r, y - r, 2 * r, 2 * r); else { g.fillStyle = '#fff'; g.font = '700 2.6px sans-serif'; g.fillText(c.n.slice(0, 2).toUpperCase(), x, y); }
    g.restore();
    g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = F.choisi === c.r && !c.camp ? '#fff' : camp(c.camp); g.lineWidth = 0.7; g.stroke();
    barre(g, x, y - r - 1.8, 7, c.pv / pvMax(M, c), c.camp ? camp(1) : couleur('--bon'));
    if (c.rappel !== null) { g.beginPath(); g.arc(x, y, r + 0.9, -1.57, -1.57 + 6.28 * (1 - (c.rappel - M.t) / 8)); g.strokeStyle = '#9fd8ff'; g.stroke(); }
    if (!c.camp && c.dit && M.t - c.dit.t < 9) {
      g.font = '700 2.9px sans-serif';
      const l = g.measureText(c.dit.mot).width + 2, bx = Math.max(l / 2 + 1, Math.min(99 - l / 2, x));
      g.fillStyle = 'rgba(255,255,255,.93)'; g.fillRect(bx - l / 2, y + r + 0.8, l, 4); g.fillStyle = '#10181d'; g.fillText(c.dit.mot, bx, y + r + 2.9);
    }
  });
  const la = performance.now();
  F.pings = F.pings.filter(p => la - p.t < 900);
  for (const p of F.pings) { const a = (la - p.t) / 900; g.globalAlpha = 1 - a; g.strokeStyle = '#fff'; g.lineWidth = 0.8; g.beginPath(); g.arc(p.x, p.y, 7 - 4 * a, 0, 7); g.stroke(); g.font = '5px sans-serif'; g.fillStyle = '#fff'; g.fillText(p.ico, p.x, p.y - 6 * a); g.globalAlpha = 1; }
  if (F.pause) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, 100, 100); }
}
