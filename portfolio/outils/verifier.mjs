/* Essais de bout en bout du portfolio et de l'éditeur Marbre, dans un vrai
   navigateur (Chromium, via Playwright) :

     node portfolio/outils/verifier.mjs            tout
     node portfolio/outils/verifier.mjs site       seulement le site public
     node portfolio/outils/verifier.mjs editeur    seulement l'éditeur

   Le site est servi comme sur GitHub Pages (outils/servir.mjs) ; les
   publications partent vers un faux GitHub (outils/faux-github.mjs) : rien ne
   touche au vrai dépôt. */
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { creerServeur } from './servir.mjs'
import { creerFauxGitHub } from './faux-github.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const ICI = path.dirname(fileURLToPath(import.meta.url))
const PORTFOLIO = path.join(ICI, '..')
const quoi = process.argv[2] || 'tout'

let reussis = 0
const echecs = []
const ok = (condition, nom, detail = '') => { if (condition) { reussis++; console.log('  ✓ ' + nom) } else { echecs.push(nom); console.log('  ✗ ' + nom + (detail ? '\n      ' + detail : '')) } }
async function essai(nom, fn) { try { await fn() } catch (e) { echecs.push(nom); console.log('  ✗ ' + nom + '\n      ' + String(e && e.message || e).split('\n')[0]) } }

const serveur = creerServeur({ racine: path.join(PORTFOLIO, '..'), prefixe: '/clovis/', cache: false })
const { url } = await serveur.ecouter(0)
const BASE = url + 'portfolio/'
const nav = await chromium.launch()

let attendu404 = false   // vrai pendant l'essai qui demande exprès une adresse inconnue
function suivre(page, erreurs) {
  page.on('pageerror', (e) => erreurs.push('exception : ' + e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !(attendu404 && /404/.test(m.text()))) erreurs.push('console : ' + m.text()) })
  page.on('response', (r) => { if (r.status() >= 400 && !/favicon|nexiste-pas/.test(r.url())) erreurs.push(r.status() + ' ' + r.url().replace(BASE, '')) })
}

/* ═══════════════ LE SITE PUBLIC ═══════════════ */
async function site() {
  console.log('\nSite public')
  const erreurs = []
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 800 } })
  const p = await ctx.newPage(); suivre(p, erreurs)
  await p.addInitScript(() => { window.__poses = 0; const o = Element.prototype.insertAdjacentHTML; Element.prototype.insertAdjacentHTML = function (pos, h) { if (this === document.body) window.__poses++; return o.call(this, pos, h) } })

  await essai('accueil', async () => {
    await p.goto(BASE + '?fige=1'); await p.waitForTimeout(400)
    ok(await p.evaluate(() => window.__poses) === 0, 'accueil : le HTML pré-rendu est adopté sans re-rendu')
    ok(await p.evaluate(() => document.querySelector('base').href) === BASE, '<base> figée sur la racine absolue')
    ok(await p.locator('.pf-sommaire-ligne').count() >= 3, 'le sommaire liste les projets')
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.pf-nom')).fontFamily.includes('Bricolage')), 'la police de titrage est chargée')
  })
  await essai('navigation', async () => {
    await p.click('.pf-sommaire-ligne >> nth=1'); await p.waitForTimeout(350)
    ok(/\/projets\/[a-z0-9-]+\/$/.test(p.url()), 'clic sur un projet → adresse propre', p.url())
    ok(await p.evaluate(() => [...document.images].filter((i) => i.complete).every((i) => i.naturalWidth > 0)), 'aucune image cassée après navigation interne')
    const titre = await p.textContent('h1')
    await p.click('.pf-suivant a'); await p.waitForTimeout(350)
    ok((await p.textContent('h1')) !== titre, 'projet suivant : la page change')
    await p.goBack(); await p.waitForTimeout(350)
    ok((await p.textContent('h1')) === titre, 'retour arrière : la page précédente revient')
    await p.click('.pf-marque'); await p.waitForTimeout(350)
    ok(p.url() === BASE, 'le nom ramène à l’accueil')
  })
  await essai('liens profonds', async () => {
    const routes = await p.evaluate(() => PF.routes(PF.normaliser(JSON.parse(JSON.stringify(window.PORTFOLIO)))).map((r) => r.chemin))
    let adoptees = 0, cassees = []
    for (const r of routes) {
      const reponse = await p.goto(BASE + (r ? r + '/' : '') + '?fige=1'); await p.waitForTimeout(120)
      if (reponse.status() !== 200) cassees.push(r + ' → ' + reponse.status())
      if (await p.evaluate(() => window.__poses) === 0) adoptees++
      const mauvaises = await p.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.getAttribute('src')))
      if (mauvaises.length) cassees.push(r + ' : image ' + mauvaises[0])
    }
    ok(!cassees.length, routes.length + ' pages servies en 200, images valides', cassees.join(' | '))
    ok(adoptees === routes.length, 'toutes les pages pré-rendues sont à jour avec contenu.js', adoptees + '/' + routes.length)
  })
  await essai('introuvable', async () => {
    attendu404 = true
    const r = await p.goto(BASE + 'nexiste-pas/'); await p.waitForTimeout(150)
    attendu404 = false
    ok(r.status() === 404, 'adresse inconnue → 404')
  })
  await essai('sans JavaScript', async () => {
    const c2 = await nav.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } })
    const q = await c2.newPage()
    await q.goto(BASE + 'projets/contre-champ/')
    ok((await q.textContent('h1')).length > 3 && await q.locator('.pf-fiche-ligne').count() > 3, 'la page projet se lit sans JavaScript')
    ok(await q.locator('.pf-nom, .pf-titre-page').first().isVisible(), 'rien n’est masqué en attendant un script')
    await c2.close()
  })
  await essai('mobile', async () => {
    const c3 = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const m = await c3.newPage(); suivre(m, erreurs)
    await m.goto(BASE + '?fige=1'); await m.waitForTimeout(300)
    ok(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'mobile : pas de défilement horizontal de la page')
    await m.click('.pf-menu-bouton'); await m.waitForTimeout(150)
    ok(await m.locator('#pf-menu-liste a').first().isVisible(), 'mobile : le menu s’ouvre')
    await c3.close()
  })
  await essai('négatif', async () => {
    await p.goto(BASE + '?fige=1'); await p.click('.pf-negatif-bouton')
    ok(await p.evaluate(() => document.documentElement.classList.contains('pf-negatif') && localStorage.getItem('pf_negatif') === '1'), 'le mode négatif s’active et se mémorise')
    await p.click('.pf-negatif-bouton')
  })
  ok(!erreurs.length, 'aucune erreur de script ni fichier manquant', [...new Set(erreurs)].slice(0, 4).join(' | '))
  await ctx.close()
}

/* ═══════════════ L'ÉDITEUR ═══════════════ */
async function editeur() {
  console.log('\nÉditeur Marbre')
  const erreurs = []
  /* un faux GitHub qui contient le site tel qu'il est sur le disque */
  const initiaux = {}
  for (const f of ['contenu.js', 'moteur/pages.json', 'index.html']) initiaux['portfolio/' + f] = fs.readFileSync(path.join(PORTFOLIO, f), 'utf8')
  initiaux['README.md'] = '# dépôt'
  const gh = await creerFauxGitHub({ depot: 'Viktor-Guignard/clovis', fichiers: initiaux })
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } })
  await ctx.addInitScript((api) => { window.MARBRE_API = api }, gh.url)
  let p = await ctx.newPage(); suivre(p, erreurs)
  const F = () => p.frameLocator('.m-iframe')
  const lire = (adresse) => p.evaluate((a) => Marbre.noyau.lire(a), adresse)
  const etat = () => p.evaluate(() => ({ sale: Marbre.noyau.sale(), n: Marbre.noyau.etat.modifications, chemin: Marbre.noyau.etat.chemin, sel: Marbre.noyau.etat.selection }))
  const ouvrir = async () => { await p.goto(BASE + 'editeur.html'); await F().locator('[data-bloc]').first().waitFor({ timeout: 8000 }); await p.waitForTimeout(250) }

  await essai('ouverture', async () => {
    await ouvrir()
    ok(await F().locator('[data-bloc]').count() >= 3, 'l’aperçu affiche les blocs de l’accueil, éditables')
    ok(!(await etat()).sale, 'à l’ouverture, rien à publier')
    ok(await p.locator('.m-rangee').count() >= 3, 'le panneau Blocs liste les blocs de la page')
  })

  await essai('écrire dans la page', async () => {
    const champ = F().locator('.pf-signature')
    await champ.click(); await p.keyboard.press('End'); await p.keyboard.type(' Essai de frappe.')
    await p.waitForTimeout(200)
    const adresse = await champ.getAttribute('data-m')
    ok((await lire(adresse)).includes('Essai de frappe.'), 'la frappe dans la page arrive dans le contenu')
    ok((await etat()).sale, 'le statut passe à « à publier »')
    await p.locator('.m-panneau-titre').click(); await p.waitForTimeout(250)        // sortir du champ
    await p.evaluate(() => Marbre.noyau.annuler()); await p.waitForTimeout(250)
    ok(!(await lire(adresse)).includes('Essai de frappe.'), 'annuler retire la frappe (un seul cran pour toute la phrase)')
    ok(!(await F().locator('.pf-signature').textContent()).includes('Essai de frappe.'), 'l’aperçu suit l’annulation')
    await p.evaluate(() => Marbre.noyau.retablir()); await p.waitForTimeout(200)
    ok((await lire(adresse)).includes('Essai de frappe.'), 'rétablir la remet')
  })

  await essai('sélection et réglages d’un bloc', async () => {
    await F().locator('.pf-b-projets--sommaire .pf-intertitre').click({ position: { x: 300, y: 4 } }); await p.waitForTimeout(250)
    const sel = (await etat()).sel
    ok(!!sel, 'cliquer un bloc dans la page le sélectionne')
    ok((await p.locator('.m-bloc-tete strong').textContent()) === 'Index des projets', 'le panneau montre les réglages du bloc cliqué')
    await p.locator('.m-ligne', { hasText: 'Forme' }).locator('select').selectOption('grille'); await p.waitForTimeout(300)
    ok(await F().locator('.pf-cartes .pf-carte').count() >= 3, 'changer « Forme » en grille : la page se refait en grille de couvertures')
    await p.evaluate(() => Marbre.noyau.annuler()); await p.waitForTimeout(250)
    ok(await F().locator('.pf-sommaire-ligne').count() >= 3, 'annuler : retour au sommaire')
  })

  await essai('déplacer, dupliquer, supprimer un bloc', async () => {
    const ordre = () => F().locator('[data-bloc]').evaluateAll((l) => l.map((b) => b.getAttribute('data-bloc')))
    const avant = await ordre()
    await p.evaluate((id) => Marbre.noyau.selectionner(id), avant[1]); await p.waitForTimeout(150)
    await F().locator('.marbre-barre [data-a="descendre"]').click(); await p.waitForTimeout(250)
    const apres = await ordre()
    ok(apres[2] === avant[1] && apres[1] === avant[2], 'la barre du bloc, dans la page, le fait descendre')
    await F().locator('.marbre-barre [data-a="dupliquer"]').click(); await p.waitForTimeout(250)
    ok((await ordre()).length === avant.length + 1, 'dupliquer ajoute un bloc')
    await F().locator('.marbre-barre [data-a="supprimer"]').click(); await p.waitForTimeout(250)
    ok((await ordre()).length === avant.length, 'supprimer le retire')
    await p.evaluate(() => { Marbre.noyau.annuler(); Marbre.noyau.annuler(); Marbre.noyau.annuler() }); await p.waitForTimeout(250)
    ok(JSON.stringify(await ordre()) === JSON.stringify(avant), 'trois annulations : l’ordre de départ est rétabli')
  })

  await essai('ajouter un bloc depuis la bibliothèque', async () => {
    await p.evaluate(() => Marbre.noyau.selectionner(null)); await p.locator('.m-onglet', { hasText: 'Blocs' }).click()
    await p.locator('.m-b', { hasText: 'Ajouter un bloc' }).click()
    await p.locator('.m-bloc-choix', { hasText: 'Citation' }).click(); await p.waitForTimeout(300)
    ok(await F().locator('.pf-b-citation blockquote').count() === 1, 'le bloc Citation apparaît dans la page')
    await F().locator('.pf-b-citation blockquote').click(); await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.type('Une phrase à moi.')
    await p.waitForTimeout(200)
    ok((await F().locator('.pf-b-citation blockquote').textContent()) === 'Une phrase à moi.', 'on écrit dedans directement')
  })

  await essai('créer une page', async () => {
    await p.locator('.m-onglet', { hasText: 'Pages' }).click()
    await p.locator('.m-b', { hasText: 'Nouvelle page' }).click()
    await p.locator('dialog input[type=text]').fill('Rendez-vous')
    await p.locator('.m-modele', { hasText: 'Page de texte' }).click()
    await p.locator('dialog .m-b--premier').click(); await p.waitForTimeout(400)
    ok((await etat()).chemin === 'rendez-vous', 'la page est créée et ouverte, adresse « rendez-vous »')
    ok((await F().locator('.pf-titre-page').textContent()) === 'Rendez-vous', 'l’aperçu affiche la nouvelle page')
    ok(await F().locator('.pf-menu a', { hasText: 'Rendez-vous' }).count() === 1, 'elle est dans le menu du site')
    await F().locator('.pf-marque').click(); await p.waitForTimeout(300)
    ok((await etat()).chemin === '', 'cliquer le nom du site dans l’aperçu ramène à l’accueil')
  })

  await essai('apparence', async () => {
    await p.locator('.m-onglet', { hasText: 'Apparence' }).click()
    await p.locator('.m-nuance', { hasText: 'Bleu d’ozalid' }).click(); await p.waitForTimeout(300)
    ok((await F().locator('html').evaluate((h) => getComputedStyle(h).getPropertyValue('--ton').trim())) === '#1f3fd8', 'choisir une palette change le ton direct dans la page')
    await p.locator('.m-duo', { hasText: 'Garamont' }).click(); await p.waitForTimeout(300)
    ok((await F().locator('.pf-nom').evaluate((e) => getComputedStyle(e).fontFamily)).includes('EB Garamond'), 'choisir un couple de polices change le titrage')
    await p.evaluate(() => { Marbre.noyau.annuler(); Marbre.noyau.annuler() }); await p.waitForTimeout(200)
  })

  await essai('automatisations', async () => {
    await p.locator('.m-onglet', { hasText: 'Mouvement' }).click()
    const avant = await p.locator('.m-regle').count()
    await p.locator('.m-panneau-corps > select').selectOption('curseur'); await p.waitForTimeout(250)
    ok(await p.locator('.m-regle').count() === avant + 1, 'ajouter une automatisation « Avec le pointeur »')
    ok(await p.evaluate(() => Marbre.noyau.etat.site.mouvement.some((r) => r.quand === 'curseur' && r.alors === 'repere')), 'elle est écrite dans le contenu')
    await p.locator('.m-ligne', { hasText: 'Mode négatif' }).locator('.m-segment, select').first().waitFor()
    ok(await p.locator('.m-ligne', { hasText: 'Typographie française' }).count() === 1, 'les automatismes sont réglables')
  })

  await essai('importer une image', async () => {
    await p.evaluate(() => Marbre.noyau.aller('projets/contre-champ')); await p.waitForTimeout(350)
    await p.locator('.m-onglet', { hasText: 'Projets' }).click()
    const choix = p.waitForEvent('filechooser')
    await p.locator('.m-ligne', { hasText: 'Image de couverture' }).locator('.m-b', { hasText: 'Remplacer' }).click()
    const fc = await choix
    /* une vraie image, fabriquée sur place : 1600 × 1000, rouge */
    const png = await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 3000; c.height = 1800; const x = c.getContext('2d'); x.fillStyle = '#c0392b'; x.fillRect(0, 0, 3000, 1800); x.fillStyle = '#fff'; x.fillRect(200, 200, 900, 400); const b = await new Promise((r) => c.toBlob(r, 'image/png')); return Array.from(new Uint8Array(await b.arrayBuffer())) })
    await fc.setFiles({ name: 'Ma Couverture d’essai.png', mimeType: 'image/png', buffer: Buffer.from(png) })
    await p.waitForFunction(() => Object.keys(Marbre.noyau.etat.medias).length >= 1, null, { timeout: 8000 }); await p.waitForTimeout(400)
    const image = await lire('projet:j_contrechamp.couverture')
    ok(image.l === 2400 && image.h === 1440, 'l’image est réduite à 2 400 px de grand côté', image.l + '×' + image.h)
    ok(/^medias\/ma-couverture-d-essai-[a-z0-9]{4}\.(webp|jpg)$/.test(image.src) && !!image.mini, 'elle est renommée proprement et doublée d’une vignette', image.src)
    ok((await F().locator('.pf-projet-couverture img').getAttribute('src')).startsWith('blob:'), 'l’aperçu la montre tout de suite, avant toute publication')
  })

  await essai('le brouillon survit à la fermeture', async () => {
    await p.waitForTimeout(700)                       // le temps que le brouillon soit écrit
    await p.close(); p = await ctx.newPage(); suivre(p, erreurs)
    await ouvrir()
    ok((await etat()).sale, 'après rechargement, les modifications sont toujours là')
    ok(await p.evaluate(() => Marbre.noyau.etat.site.pages.some((x) => x.adresse === 'rendez-vous')), 'la page créée est dans le brouillon')
    ok(await p.evaluate(() => Object.keys(Marbre.noyau.etat.medias).length >= 1), 'l’image en attente aussi')
  })

  await essai('publier', async () => {
    await p.locator('.m-barre .m-b--premier', { hasText: 'Publier' }).click()
    ok(await p.locator('dialog', { hasText: 'Connexion à GitHub' }).count() === 1, 'sans jeton, Publier ouvre la connexion à GitHub')
    await p.locator('dialog input[type=password]').fill(gh.jeton)
    await p.locator('dialog .m-b--premier', { hasText: 'Tester et enregistrer' }).click()
    await p.locator('dialog').waitFor({ state: 'detached', timeout: 6000 })
    const avant = gh.nombreDeCommits()
    await p.locator('.m-barre .m-b--premier', { hasText: 'Publier' }).click()
    ok((await p.locator('.m-publier-no').textContent()) === 'Épreuve nº 2', 'le bon à tirer annonce l’épreuve nº 2')
    await p.locator('dialog .m-b--premier', { hasText: 'Publier l’épreuve' }).click()
    await p.locator('dialog').waitFor({ state: 'detached', timeout: 15000 })
    ok(gh.nombreDeCommits() === avant + 1, 'une publication = un seul commit')
    const publie = gh.texte('portfolio/contenu.js')
    ok(/"epreuve": 2/.test(publie), 'contenu.js publié porte l’épreuve nº 2')
    ok(gh.fichiers().includes('portfolio/rendez-vous/index.html'), 'la page créée est fabriquée et publiée')
    ok(gh.fichiers().some((f) => /^portfolio\/medias\/ma-couverture-d-essai-/.test(f)), 'l’image importée est publiée')
    ok(/via Marbre/.test(gh.commit().message), 'le commit est signé « via Marbre »', gh.commit().message.split('\n')[0])
    ok(gh.texte('README.md') === '# dépôt', 'rien n’est touché hors du dossier du site')
    const st = await etat()
    ok(!st.sale && st.n === 0, 'après publication, plus rien à publier')
    ok(await p.evaluate(() => Object.keys(Marbre.noyau.etat.medias).length === 0), 'les images en attente sont purgées')
    /* la page publiée porte bien l'empreinte du contenu publié */
    const index = gh.texte('portfolio/index.html')
    const empreinte = await p.evaluate((t) => PF.empreinte(Marbre.depot.lireContenu(t)), publie)
    ok(index.includes('data-tirage="' + empreinte + '"'), 'les pages publiées portent l’empreinte du contenu publié')
  })

  await essai('conflit', async () => {
    gh.pousserAilleurs({ 'portfolio/contenu.js': gh.texte('portfolio/contenu.js').replace('"epreuve": 2', '"epreuve": 7') }, 'Publié depuis un autre poste')
    await p.evaluate(() => Marbre.noyau.ecrire('site.signature', 'Une signature changée ici'))
    const avant = gh.nombreDeCommits()
    await p.locator('.m-barre .m-b--premier', { hasText: 'Publier' }).click()
    await p.locator('dialog .m-b--premier', { hasText: 'Publier l’épreuve' }).click()
    await p.locator('dialog', { hasText: 'Quelqu’un a publié entre-temps' }).waitFor({ timeout: 8000 })
    ok(gh.nombreDeCommits() === avant, 'si le site a changé ailleurs, rien n’est écrasé en silence')
    await p.locator('dialog', { hasText: 'Quelqu’un a publié entre-temps' }).locator('.m-b', { hasText: 'Annuler' }).click()
  })

  ok(!erreurs.length, 'aucune erreur de script ni fichier manquant', [...new Set(erreurs)].slice(0, 5).join(' | '))
  await ctx.close(); await gh.fermer()
}

if (quoi === 'tout' || quoi === 'site') await site()
if (quoi === 'tout' || quoi === 'editeur') await editeur()
await nav.close(); await serveur.fermer()
console.log(`\n${reussis} réussis, ${echecs.length} en échec${echecs.length ? ' :\n  - ' + echecs.join('\n  - ') : ''}`)
process.exit(echecs.length ? 1 : 0)
