/* Le site dans WebKit — le moteur de Safari — pour voir ce que verra un iPhone ou un Mac.
   Chromium (outils/verifier.mjs) ne suffit pas : la 3D, surtout, ne s'y comporte pas pareil.

     apt-get install -y webkit2gtk-driver xvfb          (une fois)
     node portfolio/outils/webkit.mjs <dossier de sortie> <largeur> <hauteur> <page[:action]>…

   page    : accueil, projets-en-images, projets/contre-champ, dossier, editeur…
   action  : retourner, suivant, mi-vol (une page en train de tourner), lire (un volet du dépliant), agrandir,
             cartes (projets-en-images : chaque couverture tient-elle dans le cadre de sa carte ?)
   Pour chaque page : une capture PNG et quelques mesures (la scène 3D, une face, les images chargées).

   WebKitGTK n'est pas Safari : même moteur de rendu, mais pas le même assemblage des calques.
   Ce qui casse ici casse presque sûrement dans Safari ; l'inverse n'est pas garanti. */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { creerServeur } from './servir.mjs'

const [sortie, L, H, ...pages] = process.argv.slice(2)
if (!sortie || !pages.length) { console.log('usage : node webkit.mjs <dossier de sortie> <largeur> <hauteur> <page[:action]>…'); process.exit(1) }
fs.mkdirSync(sortie, { recursive: true })
const PORTFOLIO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const serveur = creerServeur({ racine: path.join(PORTFOLIO, '..'), prefixe: '/clovis/', cache: false })
const { url } = await serveur.ecouter(0)
const PORT = 47000 + (process.pid % 900)
const pilote = spawn('xvfb-run', ['-a', '-s', '-screen 0 1600x1200x24', 'WebKitWebDriver', '--port=' + PORT],
  { env: { ...process.env, WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', LIBGL_ALWAYS_SOFTWARE: '1', NO_AT_BRIDGE: '1' }, stdio: ['ignore', 'pipe', 'pipe'], detached: true })
let journal = ''; pilote.stderr.on('data', (d) => { journal += d }); pilote.stdout.on('data', (d) => { journal += d })
const fin = (code) => { try { process.kill(-pilote.pid, 'SIGKILL') } catch (e) { } process.exit(code) }
const D = 'http://127.0.0.1:' + PORT
const appel = async (methode, chemin, corps) => {
  const r = await fetch(D + chemin, { method: methode, headers: { 'content-type': 'application/json' }, body: corps ? JSON.stringify(corps) : undefined })
  const j = await r.json(); if (j.value && j.value.error) throw new Error(j.value.error + ' : ' + j.value.message); return j.value
}
const dormir = (ms) => new Promise((r) => setTimeout(r, ms))
let pret = false
for (let i = 0; i < 40 && !pret; i++) { try { await appel('GET', '/status'); pret = true } catch (e) { await dormir(250) } }
if (!pret) { console.log('WebKitWebDriver ne répond pas (est-il installé ?)\n' + journal.slice(-600)); fin(1) }
let s
try {
  s = await appel('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } })
} catch (e) { console.log('pas de session : ' + e.message + '\n' + journal.slice(-800)); fin(1) }
const S = '/session/' + s.sessionId
console.log('WebKit', s.capabilities.browserVersion, '—', L + ' × ' + H)
await appel('POST', S + '/window/rect', { x: 0, y: 0, width: Number(L), height: Number(H) })
const js = (script, args = []) => appel('POST', S + '/execute/sync', { script, args })
const clic = (sel) => js('var b = document.querySelector(arguments[0]); if (b) b.click(); return !!b', [sel])

for (const p of pages) {
  const [chemin, action] = p.split(':')
  const adresse = chemin === 'editeur' ? 'editeur.html' : (chemin === 'accueil' ? '' : chemin + '/') + '?fige=1'
  await appel('POST', S + '/url', { url: url + 'portfolio/' + adresse }); await dormir(chemin === 'editeur' ? 4000 : 1800)
  if (action === 'retourner') { await clic('[data-v="retourner"]'); await dormir(1000) }
  if (action === 'agrandir') { await clic('[data-v="agrandir"]'); await dormir(1300) }
  if (action === 'suivant') { await clic('[data-v="suivant"]'); await dormir(1500) }
  if (action === 'mi-vol') { await clic('[data-v="suivant"]'); await dormir(380) }
  if (action === 'lire') { await js('var s = document.querySelector(".pf-volume"); s.focus(); s.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))'); await dormir(1700) }
  if (chemin === 'editeur' && action === 'champs') {
    /* de vrais clics, d'un texte à un autre dans l'aperçu, puis une frappe et un retour arrière : le curseur doit
       rester dans le second champ, et aucun bloc ne doit disparaître */
    const cadre = await appel('POST', S + '/element', { using: 'css selector', value: '.m-iframe' })
    await appel('POST', S + '/frame', { id: cadre })
    const trouver = async (sel) => Object.values(await appel('POST', S + '/element', { using: 'css selector', value: sel }))[0]
    const touche = async (v) => { await appel('POST', S + '/actions', { actions: [{ type: 'key', id: 'clavier', actions: [{ type: 'keyDown', value: v }, { type: 'keyUp', value: v }] }] }); await dormir(250) }
    const un = await trouver('.pf-signature'), deux = await trouver('[data-bloc="b_bref"] [data-m]')
    const blocs = () => js('return document.querySelectorAll("[data-bloc]").length')
    const avant = await blocs()
    await appel('POST', S + '/element/' + un + '/click', {}); await dormir(200)
    await appel('POST', S + '/element/' + deux + '/click', {}); await dormir(450)
    const foyer = await js('var a = document.activeElement, c = a && a.closest ? a.closest("[data-m]") : null; return c ? c.getAttribute("data-m") : (a ? a.tagName : "")')
    await touche('Z')
    const apresFrappe = await js('var c = document.querySelector(\'[data-bloc="b_bref"] [data-m]\'); return c ? c.textContent : null')
    await touche('')
    const apresRetour = await js('var c = document.querySelector(\'[data-bloc="b_bref"] [data-m]\'); return c ? c.textContent : null')
    await touche(''); await touche('')               // Échap, puis Retour arrière hors du champ
    const apres = await blocs()
    await appel('POST', S + '/frame', { id: null })
    console.log('  champs →', JSON.stringify({ foyer, apresFrappe, apresRetour, blocs: avant + ' → ' + apres }))
  }
  if (chemin === 'editeur' && action === 'brouillon') {
    /* une modification, écrite tout de suite dans le brouillon, puis relue dans la base du navigateur */
    const r = await appel('POST', S + '/execute/async', { args: [], script: `var fin = arguments[arguments.length - 1];
      try {
        Marbre.noyau.ecrire('site.signature', 'Essai du brouillon dans WebKit');
        Marbre.noyau.sauverMaintenant().then(function () { return Marbre.brouillon.lire(Marbre.noyau.etat.cle); })
          .then(function (b) { fin({ garde: Marbre.noyau.etat.brouillonGarde, volatil: Marbre.brouillon.volatil, relu: b && b.site.site.signature }); }, function (e) { fin({ erreur: String(e && e.message || e) }); });
      } catch (e) { fin({ erreur: String(e) }); }` })
    console.log('  brouillon →', JSON.stringify(r))
  }
  const mesures = chemin === 'editeur'
    ? await js(`var f = document.querySelector('.m-iframe'), d = f && f.contentDocument;
        return { panneau: !!document.querySelector('.m-panneau'), apercu: !!d, blocs: d ? d.querySelectorAll('[data-bloc]').length : 0, editables: d ? d.querySelectorAll('[data-m]').length : 0, rangees: document.querySelectorAll('.m-rangee').length }`)
    : await js(`var s = document.querySelector('.pf-volume:not(.pf-volume--mini)') || document.querySelector('.pf-volume');
        var r = function (e) { if (!e) return null; var b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
        var base = { fenetre: innerWidth + 'x' + innerHeight, deborde: document.documentElement.scrollWidth - innerWidth, police: getComputedStyle(document.querySelector('h1, .pf-nom, .pf-d-nom') || document.body).fontFamily.split(',')[0] };
        if (!s) { base.feuilles = document.querySelectorAll('.pf-d-feuille').length; base.jpeg = [].slice.call(document.querySelectorAll('.pf-d img')).filter(function (i) { return i.src.indexOf('blob:') === 0 }).length + '/' + document.querySelectorAll('.pf-d img').length; return base; }
        var f = s.querySelector('.pf-livre.pf-v-choisi .pf-livre-1, .pf-v-feuillet:not(.pf-v-cache), .pf-v-volet');
        base.scene = r(s); base.face = r(f); base.dos = r(s.querySelector('.pf-livre-dos')); base.ry = s.style.getPropertyValue('--ry');
        base.uni = (s.querySelector('.pf-livre') || s).style.getPropertyValue('--v-uni'); base.etat = (document.querySelector('.pf-v-etat') || {}).textContent || '';
        base.livresVisibles = [].slice.call(s.querySelectorAll('.pf-livre')).filter(function (l) { return getComputedStyle(l).display !== 'none' }).length;
        base.images = [].slice.call(s.querySelectorAll('img')).filter(function (i) { return i.complete && i.naturalWidth > 0 }).length + '/' + s.querySelectorAll('img').length;
        return base;`)
  console.log(p.padEnd(44), JSON.stringify(mesures))
  if (action === 'cartes') {
    /* chaque couverture de la grille doit tenir dans son cadre, centrée, sans être déformée (une couverture en hauteur
       en dépassait, coupée en bas) : on fait défiler pour que les images paresseuses arrivent, puis on mesure */
    for (let k = 0; k < 14; k++) { await js('window.scrollBy(0, 500)'); await dormir(150) }
    await dormir(1500)
    const cartes = await js(`return [].slice.call(document.querySelectorAll('.pf-carte-image')).filter(function (c) { return c.getClientRects().length; }).map(function (c) {
        var i = c.querySelector('.pf-img'), t = c.parentNode.querySelector('.pf-carte-titre').textContent;
        if (!i) return 'sans image  ' + t;
        var a = c.getBoundingClientRect(), b = i.getBoundingClientRect(), m = a.width * 0.07 - 1;
        var dedans = b.left - a.left >= m && a.right - b.right >= m && b.top - a.top >= m && a.bottom - b.bottom >= m;
        var centree = Math.abs((b.left - a.left) - (a.right - b.right)) <= 1 && Math.abs((b.top - a.top) - (a.bottom - b.bottom)) <= 1;
        var juste = i.naturalWidth > 0 && Math.abs(b.width / b.height - i.naturalWidth / i.naturalHeight) < 0.01;
        return (dedans && centree && juste ? 'ok          ' : 'DÉFAUT      ') + t + ' : ' + Math.round(b.width) + ' x ' + Math.round(b.height) + ' dans ' + Math.round(a.width) + ' x ' + Math.round(a.height)
          + (i.naturalWidth ? '' : ' (pas chargée)') + (dedans ? '' : ' (dépasse)') + (centree ? '' : ' (décentrée)');
      })`)
    console.log('  cartes →\n    ' + cartes.join('\n    '))
    await js('var c = [].slice.call(document.querySelectorAll(".pf-carte-image")).filter(function (c) { return c.getClientRects().length; })[0]; if (c) window.scrollTo(0, Math.max(0, c.getBoundingClientRect().top + scrollY - 120))'); await dormir(600)
  } else if (chemin !== 'editeur' && chemin !== 'dossier' && action !== 'mi-vol') { await js('var s = document.querySelector(".pf-volume:not(.pf-volume--mini)") || document.querySelector(".pf-b-projets"); if (s) window.scrollTo(0, Math.max(0, s.getBoundingClientRect().top + scrollY - 60))'); await dormir(600) }
  fs.writeFileSync(path.join(sortie, 'wk-' + p.replace(/[^a-z0-9]+/gi, '_') + '-' + L + '.png'), Buffer.from(await appel('GET', S + '/screenshot'), 'base64'))
}
await Promise.race([appel('DELETE', S).catch(() => { }), dormir(3000)])
fin(0)
