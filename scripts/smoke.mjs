/*
 * LE TEST DE FUMÉE (repris de Cap 82-0), avec Playwright, à 390 × 844. Il joue comme un joueur, par les boutons de
 * l'écran, sur trois pages à la fois :
 *
 *   la saison        le titre, le départ, le classeur, les offres, l'affiche ; Ce soir, l'Équipe et la Ligue, chaque
 *                    sous-onglet ; un gros match : le repêchage des champions, les quatre arrêts, une carte jouée, le direct,
 *                    le sommaire ; l'année jusqu'à sa fin ; le menu (déblocages, collection et sa carte, palmarès, parties
 *                    exportées puis importées, règles) ; la page rechargée reprend la même année ;
 *   les autres modes le 18-0 (la roulette, le vestiaire, la carte d'un joueur, le split d'un coup, les séries, le bilan),
 *                    l'exhibition, et Sur la Faille (un ordre, son refus, la pause, la partie jusqu'à sa fin).
 *
 * Il échoue sur une erreur de la console (hors images absentes : img/lp n'est copié qu'au déploiement), un débordement
 * horizontal, une page qui défile (chaque écran tient en un écran : seul son corps défile en dedans), un texte coupé ou hors
 * d'atteinte, une cible sous 44 px, un élément à moins de 8 px du bord, un bouton qui ne mène nulle part.
 *
 *   python3 -m http.server 8000 &
 *   node scripts/smoke.mjs http://localhost:8000        (une minute)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { exiger, informer, verdict } from './verdict.mjs';
import { ciblesTropPetites } from './lib/cibles.mjs';
import { collesAuBord } from './lib/bords.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(`${execSync('npm root -g').toString().trim()}/playwright`); }
const base = process.argv[2] || 'http://localhost:8000';
const navigateur = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const erreurs = [];
const ouvrir = async () => {
  const contexte = await navigateur.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const page = await contexte.newPage();
  // Le jeu tire sa graine de l'heure : une heure fixe, d'une milliseconde par lecture, rejoue le même parcours (GRAINE pour un autre).
  await page.addInitScript(depart => { let n = 0; Date.now = () => depart + n++; }, 1.7e12 + 1e7 * Number(process.env.GRAINE ?? 1));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) erreurs.push(m.text()); });
  page.on('pageerror', e => erreurs.push(e.stack || e.message));
  page.on('dialog', d => d.accept());
  await page.goto(base);
  await page.waitForSelector('#t-nouvelle', { timeout: 15000 });
  return page;
};

const visible = (page, sel) => page.$eval(sel, e => !e.hidden && !!(e.offsetWidth || e.offsetHeight)).catch(() => false);
const debordements = [], colles = new Map();
const sansDebordement = async (page, ou) => {
  const d = await page.evaluate(() => ({ large: document.documentElement.scrollWidth > window.innerWidth + 1, haut: document.documentElement.scrollHeight > window.innerHeight + 1 }));
  if (d.large) debordements.push(ou);
  if (d.haut) debordements.push(`${ou} (la page défile)`);
  await toutEstAtteignable(page, ou);
  await cibles44(page, ou);
  for (const f of await collesAuBord(page)) if (!colles.has(f)) colles.set(f, ou);
};
/*
 * TOUT EST ATTEIGNABLE (repris de Cap 82-0, scripts/smoke.mjs). Pour chaque feuille de texte visible : est-elle SOUS
 * LE PLI sans qu'aucun ancêtre puisse défiler jusqu'à elle ? est-elle COUPÉE au-delà de ce que le défilement d'un
 * ancêtre révélerait (en bas, ou à droite sans « … ») ? La seconde attrape le contenu écrasé dans une boîte qui a
 * plié pour tenir : il n'est pas sous le pli, il est coupé.
 */
const horsDePortee = [];
async function toutEstAtteignable(page, ou) {
  const mauvais = await page.evaluate(() => {
    const st = el => getComputedStyle(el);
    const rogne = el => { const s = st(el); return ['hidden', 'auto', 'scroll'].includes(s.overflowY) || ['hidden', 'auto', 'scroll'].includes(s.overflowX); };
    const defile = el => { const o = st(el).overflowY; return (o === 'auto' || o === 'scroll') && el.scrollHeight - el.clientHeight > 1; };
    const vu = el => { const s = st(el); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const nom = el => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') + (typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}` : '');
    const out = [];
    for (const el of document.querySelectorAll('body *')) {
      if (!vu(el) || el.children.length || !(el.textContent || '').trim() || el.closest('svg')) continue;
      const r = el.getBoundingClientRect();
      if (r.top >= innerHeight - 1 || r.bottom <= 1) {
        let p = el.parentElement, ok = false;
        while (p && !ok) { if (defile(p)) ok = true; p = p.parentElement; }
        if (!ok && defile(document.scrollingElement)) ok = true;
        if (!ok) { out.push(`« ${(el.textContent || '').trim().slice(0, 36)} » (${nom(el)}) est sous le pli et rien ne défile jusqu'à lui`); continue; }
      }
      let c = el.parentElement;
      while (c && !rogne(c)) c = c.parentElement;
      if (!c) continue;
      const rc = c.getBoundingClientRect();
      const bas = r.bottom - rc.top + c.scrollTop;
      if (bas > c.scrollHeight + 2) out.push(`« ${(el.textContent || '').trim().slice(0, 36)} » (${nom(el)}) dépasse de ${Math.round(bas - c.scrollHeight)} px ce que ${nom(c)} peut révéler`);
      let cx = el.parentElement;
      while (cx && !['hidden', 'auto', 'scroll', 'clip'].includes(st(cx).overflowX)) cx = cx.parentElement;
      if (cx && st(cx).textOverflow !== 'ellipsis') {
        const defileX = ['auto', 'scroll'].includes(st(cx).overflowX);
        const rx = cx.getBoundingClientRect();
        const droite = r.right - (rx.left + cx.clientLeft) + (defileX ? cx.scrollLeft : 0);
        const limite = defileX ? cx.scrollWidth : cx.clientWidth;
        if (droite > limite + 2) out.push(`« ${(el.textContent || '').trim().slice(0, 36)} » (${nom(el)}) est coupé à droite de ${Math.round(droite - limite)} px dans ${nom(cx)}`);
      }
    }
    return [...new Set(out)];
  });
  if (mauvais.length) horsDePortee.push(`${ou} : ${mauvais.slice(0, 3).join(' | ')}${mauvais.length > 3 ? ` (+${mauvais.length - 3})` : ''}`);
}
/* LES CIBLES DE 44 PX (repris de Cap 82-0) : tout ce qu'un doigt atteint offre 44 × 44 (scripts/lib/cibles.mjs). */
/* Une faute par sélecteur, avec sa taille et le premier écran où elle se voit. */
const petites = new Map();
async function cibles44(page, ou) {
  for (const f of await ciblesTropPetites(page)) {
    const cle = f.replace(/ \(×\d+\)/, '').replace(/ « .*$/, '');
    if (!petites.has(cle)) petites.set(cle, ou);
  }
}
const etapes = [];
const etape = (nom, ok, detail = '') => { etapes.push(nom); exiger(nom, !!ok, detail); };
const texte = (page, sel) => page.$eval(sel, e => e.textContent.trim()).catch(() => '');
const compte = async (page, sel) => (await page.$$(sel)).length;

/* ---- LA SAISON ---- */
/* Un geste sur la scène en cours, le premier qui avance : le nom de la scène qu'il a jouée. */
const ORDRE = ['[data-sa-sort]', '[data-sa-prendre]', '[data-sa-lu]', '[data-sa-classeur]', '[data-sa-signer]', '#sa-vue [data-sa-tenir]', '[data-sa-reponse]', '[data-sa-carte-prise]:not([data-sa-carte-prise=""])', '[data-sa-appel]', '[data-sa-saut]', '[data-sa-reprendre]', '[data-sa-jouer]', '#sa-vue [data-sa-piece]', '[data-sa-personne]', '[data-sa-fermer]', '[data-sa-piece]', '[data-sa-relancer]'];
const avancerUn = page => page.evaluate(ordre => {
  const la = s => [...document.querySelectorAll(s)].filter(b => b.offsetParent && !b.disabled);
  const couche = q => { const e = document.querySelector(q); return e && !e.hidden; };
  if (couche('#ouverture')) return 'ouverture';
  if (couche('#direct')) { const b = document.querySelector('#dt-fin') || document.querySelector('#direct [data-retour]'); if (b) b.click(); return 'direct'; }
  if (la('[data-sa-nouvelle]').length) return 'fin';
  if (la('[data-sa-fermer]').length) { la('[data-sa-fermer]')[0].click(); return 'marché'; }
  for (const s of ordre) { const x = la(s); if (x.length) { x[0].click(); return s; } }
  return null;
}, ORDRE);
const titreDeScene = page => page.evaluate(() => (document.querySelector('#sa-vue h2') || {}).textContent || (document.querySelector('#sa-vue .intention') ? 'un gros match' : 'Ce soir'));
async function saison() {
  const page = await ouvrir(), pause = ms => page.waitForTimeout(ms), vu = sel => visible(page, sel), propre = ou => sansDebordement(page, ou);
  etape('l\'écran titre', await vu('#titre'));
  await propre('le titre');
  await page.click('#t-nouvelle');
  await pause(200);
  etape('le départ d\'une partie : la saison', await vu('#depart') && await page.$('#depart [data-mode="rogue"].on'));
  await page.click('#depart [data-coach-choisi="stratege"]');
  await pause(100);
  etape('un coach se choisit au départ', await page.$('#depart [data-coach-choisi="stratege"].on'));
  await propre('le départ');
  await page.click('#d-commencer');
  await page.waitForSelector('#saison:not([hidden])', { timeout: 15000 });

  const scenes = new Set();
  let ouvertures = 0, matchs = 0, tours = false, gestes = 0, bloque = '', fait = {};
  const bout = Date.now() + 100000;
  while (Date.now() < bout) {
    if (await vu('#ouverture')) {
      ouvertures++;
      if (ouvertures === 1) {
        await page.waitForSelector('#ouverture .paquet');
        const scene = { position: { x: 195, y: 260 } };
        for (let k = 0; k < 30 && !(await vu('#ouverture .ouv-fin')); k++) { await page.click('#ouverture .ouv-scene', scene); await pause(await page.$('#ouverture .walkout') ? 2400 : 400); }
        etape('le classeur s\'ouvre : le paquet, ses cartes, l\'étalage', await vu('#ouverture .ouv-fin') && (await compte(page, '#ouverture .ouv-etalage .ouv-mini')) >= 3, `${await compte(page, '#ouverture .ouv-etalage .ouv-mini')} cartes`);
        await propre('l\'ouverture');
        await page.click('#ouverture .ouv-fin');
      } else await page.keyboard.press('Escape');
      await pause(150);
      continue;
    }
    // Après le dernier arrêt, le direct s'ouvre par-dessus Ce soir : il se ferme avant qu'on regarde l'écran dessous.
    if (await vu('#direct')) { await avancerUn(page); gestes++; await pause(30); continue; }
    const t = (await titreDeScene(page)).slice(0, 40);
    if (!scenes.has(t) && scenes.size < 60) { scenes.add(t); await propre(`la saison, « ${t} »`); }

    /* Ce soir, la première fois : les trois onglets et leurs sous-onglets, une carte de joueur. */
    if (!fait.onglets && await vu('#nav')) {
      fait.onglets = true;
      etape('les trois portes : Ce soir, Équipe, Ligue', (await compte(page, '.navtab')) === 3 && await page.$('.navtab[data-section="soir"].on'));
      for (const section of ['equipe', 'ligue']) {
        await page.click(`.navtab[data-section="${section}"]`);
        const sous = await page.$$eval('#sa-sousnav [data-sa-sous]', bs => bs.map(b => b.dataset.saSous));
        for (const k of sous) {
          await page.click(`#sa-sousnav [data-sa-sous="${k}"]`);
          await pause(60);
          etape(`${section}, ${k} : l'écran a du contenu`, (await texte(page, '#sa-vue')).length > 30 && await page.$(`#sa-sousnav [data-sa-sous="${k}"].on`));
          await propre(`${section}, ${k}`);
          if (k === 'joueurs') {
            await page.click('#sa-vue .joueur[data-sa-carte] .joueur-id');
            await pause(250);
            etape('la carte d\'un joueur à toi : un carton recto', await vu('#carte .carton-recto'));
            await page.click('#carte .fiche-plaque [data-retourner]');
            await pause(600);
            etape('elle se retourne : ses stats au verso', await page.$('#carte .fiche.au-verso') && await vu('#carte .carton-verso .verso-stats'));
            await propre('la carte d\'un joueur');
            await page.keyboard.press('Escape');
            await pause(100);
          }
        }
      }
      await page.click('.navtab[data-section="soir"]');
      await pause(60);
      const pose = await page.$('[data-sa-affiche]:not([disabled])');
      if (pose) { const n = await compte(page, '[data-sa-affiche]'); await pose.click(); await pause(60); etape('une affiche se pose', (await compte(page, '[data-sa-affiche]')) !== n || !/posée/.test(await texte(page, '#avis'))); }
      continue;
    }
    /* Le premier gros match : son repêchage des champions, puis les arrêts. */
    if (!fait.repechage && await vu('[data-sa-repechage]')) {
      fait.repechage = true;
      await page.click('[data-sa-repechage]');
      await pause(200);
      etape('le repêchage des champions', await vu('#repechage'));
      await propre('le repêchage des champions');
      const ban = await page.$('#repechage [data-ban]:not([disabled]):not(.banni)');
      if (ban) await ban.click();
      await pause(60);
      await page.click('#repe-jouer');
      await pause(250);
      etape('la partie part au premier arrêt', await page.$('#sa-vue .intention'));
      continue;
    }
    if (!fait.appel && await vu('[data-sa-appel]')) {
      const b = await page.$('[data-sa-appel]:not([disabled])');
      if (b) {
        fait.appel = true;
        const avant = await compte(page, '[data-sa-appel]');
        await b.click();
        await pause(60);
        etape('une carte jouée quitte ta main', (await compte(page, '[data-sa-appel]')) !== avant || !!(await page.$('#sa-vue .intention')));
        await page.click('[data-sa-reprendre]');
        await pause(1200);
        etape('la partie reprend en direct, jusqu\'au prochain arrêt', await vu('#direct') && (await compte(page, '#direct .tf-joueur .tf-nom')) === 10 && (await compte(page, '#direct .tf-tour')) === 22);
        await propre('le direct');
        await page.click('#dt-fin').catch(() => {});
        await pause(200);
        if (await vu('#direct')) await page.click('#direct [data-retour]').catch(() => {});
        await pause(100);
        etape('au deuxième arrêt, on revient au banc', !(await vu('#direct')) && await page.$('#sa-vue .intention'));
        continue;
      }
    }
    /* Après une partie : le sommaire et le direct. */
    if (!fait.sommaire && await vu('#sa-vue [data-sommaire]')) {
      fait.sommaire = true;
      await page.click('#sa-vue [data-sommaire]');
      await pause(250);
      etape('le sommaire d\'une partie : ses étoiles et sa Faille', await vu('#sommaire') && (await compte(page, '#sommaire .etoiles-liste li')) === 3 && await page.$('#sommaire .tf-carte'));
      await propre('le sommaire');
      await page.click('#sommaire [data-direct]');
      await pause(1500);
      etape('elle se regarde au direct', await vu('#direct') && (await compte(page, '#direct .tf-camp')) === 12);
      await page.keyboard.press('Escape');
      await pause(100);
      if (await vu('#sommaire')) await page.keyboard.press('Escape');
      await pause(100);
      continue;
    }
    if (t === 'un gros match') { matchs++; tours = true; }
    const g = await avancerUn(page);
    gestes++;
    if (g === 'fin') break;
    if (!g) { bloque = `${t} : ${(await texte(page, '#sa-actions')).slice(0, 80)}`; break; }
    await pause(5);
  }
  etape('l\'année se joue jusqu\'à sa fin', !bloque && await vu('[data-sa-nouvelle]'), bloque || `${gestes} gestes, ${scenes.size} écrans, ${ouvertures} pochettes`);
  etape('elle est passée par des gros matchs, un repêchage, une carte, un sommaire', tours && fait.repechage && fait.appel && fait.sommaire, Object.keys(fait).join(', '));
  await propre('la fin de l\'année');

  /* Le menu. */
  const etat = await texte(page, '#teteEtat');
  for (const o of ['deblocages', 'collection', 'palmares', 'regles', 'parties']) {
    await page.click('#menuBtn');
    await pause(100);
    if (o === 'deblocages') await propre('le menu');
    await page.click(`#menu [data-ouvrir="${o}"]`);
    await pause(250);
    etape(`le menu ouvre ${o}`, await vu(`#${o}`));
    await propre(o);
    if (o === 'collection') {
      for (const l of await page.$$('#collection .album-ligne')) if (!/Aucune/.test(await l.innerText())) { await l.click(); break; }
      await pause(500);
      await propre('un album');
      await page.click('#album [data-carte-col]');
      await pause(250);
      etape('une carte de ta collection, son édition', await page.$('#carte .verso-edition') && await page.$('#carte .fiche[class*="ed-"]'));
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
    }
    if (o === 'parties') {
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), page.click('#parties [data-exporter]')]);
      const fichier = path.join(os.tmpdir(), `faille-smoke-${process.pid}.json`);
      await dl.saveAs(fichier);
      etape('une partie s\'exporte', JSON.parse(fs.readFileSync(fichier, 'utf8')).faille === 1);
      await page.setInputFiles('#importer', fichier);
      await pause(1500);
      etape('et s\'importe, au même point', await vu('#saison') && (await texte(page, '#teteEtat')) === etat, await texte(page, '#teteEtat'));
      fs.rmSync(fichier, { force: true });
      break;
    }
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await pause(100);
    if (await vu('#menu')) await page.keyboard.press('Escape');
  }

  /* Une année neuve, laissée en plan, se reprend après un rechargement. */
  await page.click('[data-sa-nouvelle]');
  await pause(200);
  await page.click('#d-commencer');
  await page.waitForSelector('#saison:not([hidden])');
  for (let k = 0; k < 12; k++) { if (await vu('#ouverture')) await page.keyboard.press('Escape'); else await avancerUn(page); await pause(60); }
  if (await vu('#ouverture')) await page.keyboard.press('Escape');
  await pause(100);
  const avant = [await texte(page, '#teteEtat'), await texte(page, '#sa-vue')];
  await page.reload();
  await page.waitForSelector('#t-continuer', { timeout: 15000 });
  await page.click('#t-continuer');
  await page.waitForSelector('#saison:not([hidden])', { timeout: 15000 });
  await pause(200);
  const apres = [await texte(page, '#teteEtat'), await texte(page, '#sa-vue')];
  etape('« Continuer » reprend l\'année au même écran', avant.join() === apres.join(), `${avant[0]} → ${apres[0]}`);
}

/* ---- LE 18-0, L'EXHIBITION, SUR LA FAILLE ---- */
async function autres() {
  const page = await ouvrir(), pause = ms => page.waitForTimeout(ms), vu = sel => visible(page, sel), propre = ou => sansDebordement(page, ou);
  await page.click('#t-nouvelle');
  await pause(150);
  await page.click('#depart [data-mode="dixhuit"]');
  await pause(150);
  etape('le 18-0 se choisit au départ : aucun coach', await page.$('#depart [data-mode="dixhuit"].on') && !(await page.$('#depart [data-coach-choisi]')));
  await page.click('#d-commencer');
  await page.waitForSelector('#bati:not([hidden])', { timeout: 15000 });
  for (let k = 0; k < 30 && !(await vu('#jouer')); k++) {
    await page.click('#roulette');
    await pause(350);
    const signer = '#vestiaire-liste button.signer:not([disabled])';
    while (!(await page.$(signer))) {
      const r = await page.$('#relances button:not([disabled])');
      if (!r) break;
      await r.click();
      await pause(350);
    }
    if (!(await page.$(signer))) { await page.keyboard.press('Escape'); await pause(100); continue; }
    if (k === 0) {
      await propre('le vestiaire');
      await page.click('#vestiaire-liste .joueur');
      await pause(250);
      const forme = await page.$eval('#carte .carton-recto', e => { const r = e.getBoundingClientRect(); return r.width / r.height; }).catch(() => 0);
      etape('la carte d\'un joueur du vestiaire : un carton 5:7 de sa série', Math.abs(forme - 5 / 7) < 0.02 && await page.$('#carte .fiche[class*="cs-"]'), forme.toFixed(3));
      await page.keyboard.press('Escape');
      await pause(150);
    }
    await page.click(signer);
    await pause(150);
  }
  await propre('le repêchage du 18-0');
  etape('le cinq du 18-0 est complet', await vu('#jouer') && (await compte(page, '#alignement .case.pleine')) === 5);
  await page.click('#jouer');
  await page.waitForSelector('#split:not([hidden]) .classement li', { timeout: 15000 });
  etape('le split se joue d\'un coup, droit au classement', await vu('#series'));
  for (const k of ['soir', 'calendrier', 'meneurs', 'classement']) { await page.click(`#sousnav [data-sous="${k}"]`); await pause(60); await propre(`le 18-0, ${k}`); }
  for (let k = 0; k < 40 && !(await vu('#bilan-nouvelle')); k++) for (const id of ['#series', '#ronde', '#bilan-ouvrir']) if (await vu(id)) { await page.click(id); await pause(120); break; }
  etape('le 18-0 finit par son bilan', await vu('#bilan-nouvelle') && await page.$('#vue .annonce'));
  await propre('le bilan du 18-0');
  await page.click('#bilan-titre');
  await pause(200);

  await page.click('#t-exhibition');
  await page.waitForSelector('#exhib-jouer:not([disabled])', { timeout: 15000 });
  await propre('l\'exhibition');
  await page.click('#exhib-jouer');
  await pause(1500);
  etape('l\'exhibition se joue en direct', await vu('#direct') && (await compte(page, '#direct .tf-joueur .tf-nom')) === 10);
  await page.click('#dt-fin');
  await pause(200);
  etape('la fin du direct', await page.$('#direct .dt-fin'));
  for (let k = 0; k < 4 && (await vu('#direct') || await vu('#exhibition')); k++) { await page.keyboard.press('Escape'); await pause(150); }
  etape('le retour ramène au titre', await vu('#t-exhibition') && !(await vu('#exhibition')));
}

async function faille() {
  const page = await ouvrir(), vu = sel => visible(page, sel), propre = ou => sansDebordement(page, ou);
  etape('le titre offre Sur la Faille', await vu('#t-faille'));
  /* L'horloge de la page avance d'elle-même, pour voir la fin sans attendre dix minutes. */
  await page.click('#t-faille');
  await page.waitForSelector('#coach-jouer:not([disabled])', { timeout: 15000 });
  await propre('Sur la Faille, le départ');
  await page.click('#coach [data-coach-niveau="tranquille"]');
  await page.clock.install();
  // Dix images par seconde de cette horloge : dessiner soixante fois ce qu'on ne regarde pas prendrait des minutes.
  await page.evaluate(() => { window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 100); });
  await page.click('#coach-jouer');
  await page.waitForSelector('#fa-carte', { timeout: 15000 });
  await page.clock.runFor(1000);
  etape('la partie attend ta consigne d\'équipe', (await compte(page, '#fa-moment [data-fa-choix]')) === 5 && /^0:00/.test(await texte(page, '#fa-temps')));
  await propre('Sur la Faille, la consigne de départ');
  await page.click('#fa-moment [data-fa-choix="3"]');
  etape('la consigne d\'équipe tient', /Dragons/.test(await texte(page, '#fa-consignes .on')));
  await page.clock.runFor(4000);
  etape('la partie est partie, tes cinq sous la main', (await compte(page, '#fa-cinq [data-fa-role]')) === 5 && /[1-9]/.test(await texte(page, '#fa-temps')), await texte(page, '#fa-temps'));
  await propre('Sur la Faille');
  const carte = await page.$eval('#fa-carte', e => [e.clientWidth, e.clientHeight]);
  etape('la carte prend sa place', carte[0] >= 360 && carte[1] >= 300, carte.join(' × '));
  const pips = () => page.$eval('#fa-voix', e => e.innerHTML), plein = await pips();
  const b = await (await page.$('#fa-carte')).boundingBox(), vue = async () => (await page.screenshot({ clip: { x: b.x, y: b.y + 130, width: 240, height: 200 } })).toString('base64');
  await page.click('#fa-pause');
  await page.clock.runFor(300);
  const avant = await vue();
  await page.mouse.move(b.x + 250, b.y + 300); await page.mouse.down(); await page.mouse.move(b.x + 90, b.y + 220, { steps: 4 }); await page.mouse.up();
  await page.clock.runFor(300);
  const glissee = await vue();
  await page.mouse.click(b.x + b.width - 30, b.y + 25);
  await page.clock.runFor(300);
  etape('glisser la carte ou toucher la petite montre ailleurs, sans donner d\'ordre', avant !== glissee && glissee !== (await vue()) && (await pips()) === plein);
  await page.click('#fa-pause');
  await page.click('#fa-cinq [data-fa-role="haut"]');
  await page.click('#fa-consignes [data-fa-consigne="prudent"]');
  etape('un joueur a sa consigne à lui', /Prudent/.test(await texte(page, '#fa-consignes .on')) && /🛡️/.test(await texte(page, '#fa-cinq [data-fa-role="haut"]')) && (await pips()) === plein);
  await propre('Sur la Faille, la consigne d\'un joueur');
  await page.click('#fa-cinq [data-fa-role="milieu"]');
  // Le regard se pose sur lui, au centre ; on touche à côté.
  await page.clock.runFor(1500);
  await page.click('#fa-pause');
  await page.click('#fa-carte', { position: { x: 60, y: 330 } });
  await page.clock.runFor(300);
  etape('un ordre coûte de la voix, même en pause', (await pips()) !== plein);
  await page.clock.runFor(200);
  const arret = await texte(page, '#fa-temps');
  await page.clock.runFor(3000);
  etape('la pause arrête la partie', (await texte(page, '#fa-temps')) === arret, arret);
  await page.click('#fa-pause');
  for (let k = 0; k < 2; k++) await page.click('#fa-vite');
  let moments = 0, figee = true;
  for (let k = 0; k < 160 && !(await page.$('#fa-fini')); k++) {
    await page.clock.runFor(6000);
    if (await page.$('#fa-moment:not([hidden])')) {
      if (moments < 3) { const avant = await texte(page, '#fa-temps'); await page.clock.runFor(3000); figee = figee && avant === (await texte(page, '#fa-temps')); await propre('Sur la Faille, un moment'); }
      await page.click('#fa-moment [data-fa-choix="0"]');
      moments++;
    }
    if (k % 4 === 0) await page.click('#coach [data-fa-ordre]:not([disabled])', { timeout: 300 }).catch(() => {});
  }
  etape('la partie va jusqu\'à sa fin', await page.$('#fa-fini'), (await texte(page, '#coach')).slice(0, 90));
etape('la partie s\'arrête sur un choix, et repart', moments > 5 && figee, `${moments} moments`);
  etape('la fin rend tes choix et leur suite', (await compte(page, '#coach .fa-suites li')) === moments);
  await propre('Sur la Faille, la fin');
}

const pannes = await Promise.all([saison(), autres(), faille()].map(p => p.then(() => null, err => err.message.split('\n').slice(0, 3).join(' '))));
exiger('les trois parcours vont au bout', !pannes.some(Boolean), pannes.filter(Boolean).join(' · '));
exiger('rien ne déborde à 390 px', !debordements.length, debordements.join(', ') || `${etapes.length} étapes`);
exiger('tout est atteignable : rien sous le pli sans défilement, rien de coupé', !horsDePortee.length, horsDePortee.slice(0, 4).join(' · ') + (horsDePortee.length > 4 ? ` (+${horsDePortee.length - 4} écrans)` : ''));
exiger('aucune cible sous 44 px', !petites.size, [...petites].map(([f, ou]) => `${f} (${ou})`).join(' · '));
exiger('rien à moins de 8 px des bords', !colles.size, [...colles].slice(0, 6).map(([f, ou]) => `${f} (${ou})`).join(' · '));
exiger('zéro erreur dans la console', !erreurs.length, erreurs.slice(0, 3).join(' · '));
informer('le parcours', `${etapes.length} étapes`);
await navigateur.close();
verdict('Le test de fumée');
