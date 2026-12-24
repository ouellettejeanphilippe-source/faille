/*
 * LE 18-0 À L'ÉCRAN (js/partie.js) : la roulette et le vestiaire, le split joué d'un coup, les séries partie par partie,
 * le bilan. `J` vient du contrôleur (js/main.js) : le DOM, les couches, les cartes, la sauvegarde.
 */
import { esc, pts } from './util.js';
import { imageLP } from './images.js';
import { TARIFS, PLAFOND } from './cotes.js';
import { ROLES, badge, vignette, icones, coutHtml } from './fiche.js';
import { classement, equipeReelle } from './sim.js';
import { titreSplit, tableauClassement, calendrier, tableauSeries, tableauMeneurs, hierSoir } from './split.js';
import { autourDeLaLigue } from './soir.js';
import { RELANCES, tirer, tirerAdversaires, libresDe, masseDe, signables } from './gestion.js';
import { appliquer, vestiaireDe, taSerie } from './partie.js';
import { TROPHEES, GALONS } from './palmares.js';
import { jouerSon } from './sons.js';

const SOUS = { soir: 'Hier soir', classement: 'Classement', calendrier: 'Calendrier', meneurs: 'Meneurs', series: 'Séries' };
let J = null, sous = 'classement', carte = null;
const $ = q => document.querySelector(q);
const P = () => J.partie();

/** Entre dans un 18-0. */
export function entrerDixHuit() { sous = P().L && P().L.series ? 'series' : 'classement'; }
/** Où en est la partie, en une ligne. */
export function ouEnEstLe18(p) {
  if (p.etape === 'fin') return p.run.fin === 'gagnee' ? 'Champion du split' : 'Le split est joué';
  return p.etape === 'bati' ? `Le 18-0 · ${5 - libresDe(p.eff).length} / 5 signés` : `Le 18-0 · ${titreSplit(p.L)}`;
}

function faire(a, son = 'tap') {
  try { appliquer(P(), a, J.ctx()); } catch (err) { J.avis(err.message); return false; }
  J.garder();
  jouerSon(son);
  J.rendre();
  return true;
}

/** Dessine l'étape en cours. */
export function rendreDixHuit() {
  const p = P(), e = p.etape;
  $('#bati').hidden = e !== 'bati';
  $('#split').hidden = e === 'bati';
  if (e === 'bati') rendreBati(); else rendreSplit();
}

/* ---- TON CINQ SE BÂTIT ---- */
function rendreBati() {
  const p = P();
  $('#alignement').innerHTML = Object.entries(ROLES).map(([r, mot]) => {
    const j = p.eff.cinq[r];
    return `<li class="case${j ? ' pleine' : ''}"><span class="case-role">${mot}</span>${j ? vignette(j) : ''}<span class="qui">${j
      ? `<b>${esc(j.n)}</b><small>${esc(j.niveau)} · ${esc(j.equipe)} · ${esc(j.split)}</small>` : '<small>À combler</small>'}</span>${j ? coutHtml(j.cout) : ''}</li>`;
  }).join('');
  const complet = !libresDe(p.eff).length, reste = PLAFOND - masseDe(p.eff);
  $('#roulette').hidden = complet;
  $('#roulette').lastElementChild.textContent = p.tirage ? 'Revoir le vestiaire' : 'Tourner la roulette';
  $('#jouer').hidden = !complet;
  $('#etat').textContent = complet ? `Alignement complet, ${pts(masseDe(p.eff))} sur ${PLAFOND}.` : `Le coût suit le niveau : ${TARIFS.map(([n, c]) => `${n} ${pts(c)}`).join(' · ')}.`;
  $('#jaugeReste').textContent = `${reste} / ${PLAFOND}`;
  $('#jaugeReste').className = `tete-ch-v${reste <= 3 ? ' serre' : ''}`;
  $('#jaugeRempli').style.width = `${(100 * reste) / PLAFOND}%`;
  if (!$('#vestiaire').hidden) rendreVestiaire();
}
/* Pourquoi un joueur du vestiaire ne se signe pas (null : il se signe). */
const refus = (v, j) => (P().eff.cinq[j.r] ? `${ROLES[j.r]} comblé` : signables(P().eff, v.equipe, v.profils.joueurs).includes(j) ? null : 'Trop cher');

function rendreVestiaire() {
  const p = P(), v = vestiaireDe(p, J.ctx());
  if (!v) { J.fermer('#vestiaire'); return; }
  const l = libresDe(p.eff);
  $('#vestiaire-bandeau').innerHTML = `${v.equipe.logo ? `<img src="${imageLP(v.equipe.logo)}" alt="">` : ''}
    <span class="bandeau-id"><small>${esc(v.split.nom)} · ${v.equipe.v}-${v.equipe.d} en parties</small><h2>${esc(v.equipe.nom)}</h2></span>`;
  $('#vestiaire-libres').textContent = l.map(r => ROLES[r]).join(', ');
  $('#vestiaire-max').textContent = `jusqu'à ${pts(PLAFOND - masseDe(p.eff) - (l.length - 1))}`;
  $('#vestiaire-liste').innerHTML = v.equipe.joueurs.map((j, i) => {
    const x = v.profils.joueurs.get(j), non = refus(v, j);
    return `<li class="joueur${p.eff.cinq[j.r] ? ' pris' : ''}" data-i="${i}" tabindex="0">
      ${vignette(j)}
      <span class="joueur-id"><b>${esc(j.n)}</b><small>${ROLES[j.r]} · ${x.niveau}</small><span class="joueur-champs">${icones(J.champions(), j)}</span>${x.badges.length ? `<span>${x.badges.map(badge).join('')}</span>` : ''}</span>
      ${coutHtml(x.cout)}
      <button class="signer" data-signer="${i}"${non ? ' disabled' : ''}>${non || 'Signer'}</button></li>`;
  }).join('');
  $('#relances').innerHTML = Object.entries(RELANCES).map(([k, [mot, max]]) => `<button data-relance="${k}"${p.relances[k] >= max ? ' disabled' : ''}>${mot} <span class="compte">${max - p.relances[k]}</span></button>`).join('');
}
/* Un tour de roulette (`tour`) ou une relance : le vestiaire s'ouvre. */
async function tourner(mode) {
  const p = P();
  if (mode !== 'tour' || !p.tirage) {
    for (const b of document.querySelectorAll('#roulette, #relances button')) b.disabled = true;
    try {
      const t = await tirer(J.de(), J.ids(), J.lireSplit, p.eff, mode, p.tirage);
      if (!t || !faire({ t: 'tirage', mode, ...t })) return;
    } finally { $('#roulette').disabled = false; }
  }
  rendreVestiaire();
  J.montrer('#vestiaire');
}
function signer(i) {
  const v = vestiaireDe(P(), J.ctx()), j = v && v.equipe.joueurs[i];
  if (!j || !faire({ t: 'signer', n: j.n, r: j.r }, 'signer')) return;
  J.fermer('#carte');
  J.fermer('#vestiaire');
}
/* Les neuf adversaires sortent de la même roulette ; le split se joue d'un coup, droit au classement. */
async function lancer() {
  $('#jouer').disabled = true;
  try {
    const adversaires = await tirerAdversaires(J.de(), J.ids(), J.lireSplit, equipeReelle);
    if (!faire({ t: 'lancer', adversaires, graine: Math.floor(J.de()() * 2 ** 32) })) return;
    faire({ t: 'jusqua' });
  } finally { $('#jouer').disabled = false; }
}

/* ---- LE SPLIT ---- */
function bilan(p) {
  const x = p.run.passes[0];
  const li = (ico, nom, qui) => `<li class="trophee"><span class="jeu-ico">${ico}</span><span class="jeu-id"><b>${esc(nom)}</b><small>${esc(qui)}</small></span></li>`;
  return `<article class="annonce"><span>${x.champion ? '🏆' : '🧳'}</span><h2 class="sa-titre">${x.champion ? 'Champion du split' : 'Le split est joué'}</h2><p>${x.fiche[0]}-${x.fiche[1]}, ${x.rang === 1 ? '1er' : `${x.rang}e`} au classement.</p></article>
    ${x.trophees.length || x.galons.length ? `<ul class="trophees">${x.trophees.map(t => li(TROPHEES[t.id][0], TROPHEES[t.id][1], t.n)).join('')}${x.galons.map(g => li(GALONS[g.id][0], GALONS[g.id][1], `${g.n} · ${g.quoi}`)).join('')}</ul>` : ''}`;
}
function rendreSplit() {
  const p = P(), L = p.L, S = L.series, fini = p.etape === 'fin', s = taSerie(L);
  $('#series').hidden = !!S;
  $('#ronde').hidden = !S || S.champion !== null;
  $('#ronde').textContent = s && S ? `Partie ${s.parties.length + 1} · ${s.v[s.a ? 1 : 0]}-${s.v[s.a ? 0 : 1]}` : 'Ronde suivante';
  $('#regarder').hidden = !S || !s;
  $('#bilan-ouvrir').hidden = !S || S.champion === null || fini;
  $('#bilan-nouvelle').hidden = !fini;
  $('#bilan-titre').hidden = !fini;
  if (sous === 'series' && !S) sous = 'classement';
  $('#sousnav').innerHTML = Object.entries(SOUS).filter(([k]) => k !== 'series' || S).map(([k, mot]) => `<button class="soustab${sous === k ? ' on' : ''}" data-sous="${k}">${mot}</button>`).join('');
  const autour = sous === 'classement' ? autourDeLaLigue(L) : [];
  $('#vue').innerHTML = (fini ? bilan(p) : '') + { soir: hierSoir, classement: tableauClassement, calendrier, meneurs: tableauMeneurs, series: tableauSeries }[sous](L)
    + (autour.length ? `<h3>Autour de la ligue</h3><ul class="autour">${autour.map(x => `<li>${x}</li>`).join('')}</ul>` : '');
}
function ronde(regarder) {
  const p = P(), s = taSerie(p.L);
  if (!faire({ t: 'ronde' }) || !s) return;
  const k = s.parties.length - 1, gagne = s.parties[k].gagnant === (s.a === 0 ? 0 : 1);
  sous = 'soir';
  J.rendre();
  if (regarder) J.regarder(`${s.cle}|${k}`); else jouerSon(gagne ? 'victoire' : 'defaite');
}

/** Branche les écrans du 18-0. */
export function brancherDixHuit(contexte) {
  J = contexte;
  $('#roulette').addEventListener('click', () => tourner('tour'));
  $('#relances').addEventListener('click', ev => { const b = ev.target.closest('[data-relance]'); if (b && !b.disabled) tourner(b.dataset.relance); });
  $('#jouer').addEventListener('click', lancer);
  $('#series').addEventListener('click', () => { sous = 'series'; faire({ t: 'series' }); });
  $('#ronde').addEventListener('click', () => ronde(false));
  $('#regarder').addEventListener('click', () => ronde(true));
  $('#bilan-ouvrir').addEventListener('click', () => { sous = 'classement'; faire({ t: 'bilan' }, 'medaille'); $('#vue').scrollTop = 0; });
  $('#bilan-nouvelle').addEventListener('click', () => J.ouvrir('depart'));
  $('#bilan-titre').addEventListener('click', () => J.auTitre());
  $('#split').addEventListener('click', ev => {
    const b = ev.target.closest('[data-sous]');
    if (b) { sous = b.dataset.sous; J.rendre(); return; }
    J.toucherPartie(ev);
  });
  $('#split').addEventListener('keydown', ev => J.toucherPartie(ev));
  const toucher = ev => {
    const b = ev.target.closest('[data-signer]');
    if (b) { if (ev.type === 'click') signer(Number(b.dataset.signer)); return; }
    const li = ev.target.closest('.joueur');
    if (!li || (ev.type !== 'click' && ev.key !== 'Enter')) return;
    const v = vestiaireDe(P(), J.ctx()), j = v.equipe.joueurs[Number(li.dataset.i)];
    carte = Number(li.dataset.i);
    J.montrerCarte({ id: v.id, e: v.equipe.nom, n: j.n, r: j.r }, { bouton: true, refus: refus(v, j) });
  };
  $('#vestiaire-liste').addEventListener('click', toucher);
  $('#vestiaire-liste').addEventListener('keydown', toucher);
  $('#carte').addEventListener('click', ev => { if (ev.target.closest('.signer-carte') && carte !== null) signer(carte); });
}
/** La fiche du club au classement, pour l'index des parties. */
export const ficheDu18 = p => { const l = p.L && classement(p.L).find(x => x.i === 0); return l ? ` · ${l.v}-${l.d}` : ''; };
