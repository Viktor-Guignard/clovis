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
let refusAttendu = false // vrai pendant l'essai où Marbre doit refuser de publier (il le consigne dans la console)
function suivre(page, erreurs) {
  page.on('pageerror', (e) => erreurs.push('exception : ' + e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !(attendu404 && /404/.test(m.text())) && !(refusAttendu && /mis à jour depuis l’ouverture/.test(m.text()))) erreurs.push('console : ' + m.text()) })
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
    await p.focus('.pf-evitement'); await p.keyboard.press('Enter'); await p.waitForTimeout(150)
    ok(await p.evaluate(() => document.activeElement.id) === 'contenu' && p.url().replace(/#.*$/, '') === BASE + '?fige=1', '« Aller au contenu » porte le focus sur le contenu : au clavier, le menu est sauté')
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
  await essai('moteur périmé', async () => {
    /* une page fabriquée par un autre moteur que celui qui tourne (publiée depuis un vieil onglet de l'éditeur) */
    const adresse = BASE + 'cv/?fige=1'
    await p.route(adresse, async (route) => { const r = await route.fetch(); await route.fulfill({ response: r, body: (await r.text()).replace(/data-moteur="[^"]*"/, 'data-moteur="0.0.1"') }) })
    await p.goto(adresse); await p.waitForTimeout(300)
    ok(await p.evaluate(() => window.__poses) === 1 && await p.locator('#contenu h1, #contenu h2').count() >= 1, 'une page fabriquée par un autre moteur que celui qui tourne se refait d’elle-même')
    await p.unroute(adresse)
    await p.goto(adresse); await p.waitForTimeout(200)
    ok(await p.evaluate(() => document.documentElement.getAttribute('data-moteur') === PF.version && window.__poses === 0), 'et une page fabriquée par ce moteur est adoptée telle quelle')
  })
  await essai('introuvable', async () => {
    attendu404 = true
    const r = await p.goto(BASE + 'nexiste-pas/'); await p.waitForTimeout(150)
    ok(r.status() === 404, 'adresse inconnue → 404')
    /* GitHub Pages ne sert que le 404.html de la RACINE du site : celui du portfolio prend donc son service le jour où
       le portfolio a son propre dépôt (ou son nom de domaine). On l'essaie ainsi, servi à la racine. */
    const seul = creerServeur({ racine: PORTFOLIO, prefixe: '/', cache: false })
    const racine = (await seul.ecouter(0)).url
    const q = await ctx.newPage(); suivre(q, erreurs)
    const r2 = await q.goto(racine + 'nexiste-pas/?fige=1'); await q.waitForTimeout(300)
    ok(r2.status() === 404 && await q.locator('.pf-page--introuvable').count() === 1 && await q.evaluate(() => getComputedStyle(document.body).fontFamily.includes('Newsreader')),
      'à la racine de son site, le portfolio a sa propre page introuvable, mise en forme')
    /* servie à n'importe quelle adresse, elle ne peut pas écrire la sienne : ses ancres restent sur place */
    const adresse = q.url()
    ok(!(await r2.text()).includes('\u0000') && (await q.getAttribute('.pf-evitement', 'href')) === '#contenu', 'elle ne porte aucune adresse fabriquée')
    await q.focus('.pf-evitement'); await q.keyboard.press('Enter'); await q.waitForTimeout(200)
    ok(q.url() === adresse && await q.evaluate(() => document.activeElement.id) === 'contenu', '« Aller au contenu » y saute le menu sans quitter la page')
    await q.close(); await seul.fermer()
    attendu404 = false
  })
  await essai('sans JavaScript', async () => {
    const c2 = await nav.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } })
    const q = await c2.newPage()
    await q.goto(BASE + 'projets/contre-champ/')
    ok((await q.textContent('h1')).length > 3 && await q.locator('.pf-fiche-ligne').count() > 3, 'la page projet se lit sans JavaScript')
    ok(await q.locator('.pf-nom, .pf-titre-page').first().isVisible(), 'rien n’est masqué en attendant un script')
    const pose = await q.locator('.pf-livre-1').boundingBox(), dosSansJs = await q.locator('.pf-livre-dos').boundingBox()
    ok(await q.locator('.pf-volume').first().isVisible() && pose.width > 150 && dosSansJs.width > 4, 'sans JavaScript : le livre en 3D est là, immobile, de trois quarts')
    await c2.close()
  })
  await essai('mobile', async () => {
    const c3 = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const m = await c3.newPage(); suivre(m, erreurs)
    await m.goto(BASE + '?fige=1'); await m.waitForTimeout(300)
    ok(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'mobile : pas de défilement horizontal de la page')
    await m.click('.pf-menu-bouton'); await m.waitForTimeout(150)
    ok(await m.locator('#pf-menu-liste a').first().isVisible(), 'mobile : le menu s’ouvre')
    await m.keyboard.press('Escape'); await m.waitForTimeout(150)
    /* le sommaire, sur écran étroit : une vignette par ligne, dans sa colonne, sans mordre sur le titre */
    const vignettes = await m.locator('.pf-sommaire-ligne').evaluateAll((l) => l.slice(0, 6).map((x) => { const v = x.querySelector('.pf-sommaire-vignette'), t = x.querySelector('.pf-sommaire-titre'); if (!v || !t) return null; const a = v.getBoundingClientRect(), b = t.getBoundingClientRect(); return { l: Math.round(a.width), h: Math.round(a.height), mord: a.right > b.left + 1 } }).filter(Boolean))
    ok(vignettes.length >= 3 && vignettes.every((v) => v.l > 30 && v.l <= 70 && v.h <= 80 && !v.mord), 'mobile : chaque ligne du sommaire a sa vignette, dans sa colonne', JSON.stringify(vignettes.slice(0, 3)))
    await m.goto(BASE + 'projets/la-magie-de-l-espace/?fige=1'); await m.waitForTimeout(400)
    const visibles = () => m.locator('.pf-livre').evaluateAll((l) => l.map((x) => getComputedStyle(x).display !== 'none'))
    ok(JSON.stringify(await visibles()) === '[true,false,false]', 'mobile : d’une collection de trois livres, un seul à la fois')
    await m.locator('[data-v="exemplaire"][data-k="2"]').click(); await m.waitForTimeout(150)
    ok(JSON.stringify(await visibles()) === '[false,false,true]', 'mobile : on passe d’un livre à l’autre')
    ok(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'mobile : la scène 3D ne fait pas déborder la page')
    await c3.close()
  })
  await essai('négatif', async () => {
    await p.goto(BASE + '?fige=1'); await p.click('.pf-negatif-bouton')
    ok(await p.evaluate(() => document.documentElement.classList.contains('pf-negatif') && localStorage.getItem('pf_negatif') === '1'), 'le mode négatif s’active et se mémorise')
    await p.click('.pf-negatif-bouton')
  })

  /* l'outil de construction, lancé depuis un chemin qui porte un espace et un accent, et passe par un lien */
  await essai('construire depuis un dossier au nom composé', async () => {
    const { execFileSync } = await import('node:child_process'), os = await import('node:os')
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pf essai é-')), lien = path.join(tmp, 'BTS Édition')
    fs.symlinkSync(path.join(PORTFOLIO, '..'), lien)
    let sortie = ''
    try { sortie = execFileSync('node', [path.join(lien, 'portfolio/outils/construire.mjs'), '--verifier'], { encoding: 'utf8' }) } catch (e) { sortie = 'code ' + e.status + ' ' + (e.stdout || '') }
    fs.rmSync(tmp, { recursive: true, force: true })
    ok(/À jour : \d+ fichiers/.test(sortie), 'construire.mjs répond aussi quand le dossier a un espace ou un accent dans son nom (il ne faisait rien, sans le dire)', JSON.stringify(sortie.slice(0, 80)))
  })

  /* Le moteur devant des saisies qu'un auteur fera un jour : rien ne doit casser le site ni la fabrication des pages. */
  await essai('moteur : saisies limites', async () => {
    await p.goto(BASE + '?fige=1'); await p.waitForTimeout(200)
    const r = await p.evaluate(async () => {
      const neuf = () => JSON.parse(JSON.stringify(window.PORTFOLIO)), corps = (s, c) => PF.rendre(PF.normaliser(s), c, {}).corps
      const gabarit = await (await fetch('moteur/gabarit.html')).text(), o = {}
      { const s = neuf(); s.pages[0].blocs.find((x) => x.type === 'titre').texte = 'Texte &amp; image'; o.esperluette = /Texte &amp; image/.test(corps(s, '')) }
      { const s = neuf(); s.identite.reseaux = [{ nom: 'A', url: 'www.exemple.fr/a' }, { nom: 'B', url: 'exemple.fr' }, { nom: 'C', url: '@pseudo' }]; const h = corps(s, '')
        o.reseaux = /href="https:\/\/www\.exemple\.fr\/a"/.test(h) && /href="https:\/\/exemple\.fr"/.test(h) && !/pseudo"/.test(h)
        o.liens = ['prenom@exemple.fr', 'medias/cv.pdf', 'cv/', '#contact', 'exemple.fr/page'].map((c) => PF.nettoyer('<a href="' + c + '">x</a>', 'ligne').replace(/<a href="([^"]*)".*/, '$1')).join(' ') }
      { const s = neuf(); s.pages.find((x) => x.adresse === '').masquee = true; o.accueil = PF.construire(PF.normaliser(s), gabarit, {}).some((f) => f.chemin === 'index.html') }
      { const s = neuf(); s.site.pastille = '📚📚'; try { PF.construire(PF.normaliser(s), gabarit, {}); o.emoji = 'passe' } catch (e) { o.emoji = String(e.message) } }
      { const s = neuf(); s.pages.find((x) => x.adresse === 'cv').masquee = true; const n = PF.normaliser(s)
        o.masquee = !/href="cv\//.test(PF.rendre(n, '', {}).corps) && !PF.trouver(n, 'cv') && !!PF.trouver(n, 'cv', { masques: true }) && PF.rendre(n, 'cv', { edition: true }).type === 'page' && PF.rendre(n, 'cv', {}).type === 'introuvable' }
      { const s = neuf(), j = s.projets.find((x) => x.id === 'j_contrechamp'), plein = j.blocs.find((b) => b.type === 'image' && b.image && b.image.src), lire = (x) => (corps(x, 'projets/' + j.adresse).match(/data-folio="\d+"/g) || []).join(' ')
        const avant = lire(neuf()); j.blocs.splice(j.blocs.indexOf(plein), 0, { id: 'b_vide_essai', type: 'image', image: null, legende: '' }); o.folios = !!plein && lire(s) === avant }
      /* au dossier imprimé, les vignettes perdaient leur légende, et avec elle le crédit d'un dessin « d'après » */
      { const s = neuf(), j = s.projets.find((x) => !x.masque && x.couverture && x.couverture.src)
        j.blocs.unshift({ id: 'b_leg_essai1', type: 'image', image: { src: 'medias/essai-bloc.webp', l: 300, h: 200, alt: 'a' }, legende: 'Photographie : <i>Essai</i>', largeur: 'large', presentation: '' },
          { id: 'b_leg_essai2', type: 'galerie', disposition: 'mosaique', colonnes: 2, titre: '', presentation: '', images: [{ src: 'medias/essai-galerie.webp', l: 300, h: 200, alt: 'b', legende: 'D’après <i>Essai</i>, de Quelqu’un.' }] })
        const d = corps(s, 'dossier')
        o.legendes = [/essai-bloc\.webp[^>]*><figcaption>[^<]*<i>Essai<\/i>[^<]*<\/figcaption><\/figure>/, /essai-galerie\.webp[^>]*><figcaption>[^<]*<i>Essai<\/i>[^<]*Quelqu’un\.<\/figcaption><\/figure>/].map((x) => x.test(d)).join(' ') }
      o.date = PF.dateLongue('2026-11-28T23:30:00.000Z') + ' | ' + PF.dateLongue('2026-11-28')
      return o
    })
    ok(r.esperluette, 'la typographie laisse les entités tranquilles : « Texte & image » ne devient pas « Texte & ; image »')
    ok(r.reseaux && r.liens === 'mailto:prenom@exemple.fr medias/cv.pdf cv/ #contact https://exemple.fr/page', 'une adresse tapée sans « https:// » ou « mailto: » reçoit son schéma ; un chemin du site reste un chemin', r.liens)
    ok(r.accueil, 'masquer l’accueil ne supprime pas la racine du site : index.html est toujours fabriqué')
    ok(r.emoji === 'passe', 'un émoji dans les lettres de l’icône d’onglet ne fait pas échouer la fabrication', r.emoji)
    ok(r.masquee, 'une page masquée : plus de lien vers elle sur le site, mais l’éditeur peut encore l’ouvrir')
    ok(r.folios, 'un bloc Image encore vide ne décale pas les numéros de page')
    ok(r.date === '29 novembre 2026 | 28 novembre 2026', 'la date de tirage se lit à l’heure de Paris', r.date)
    ok(r.legendes === 'true true', 'au dossier, chaque vignette garde sa légende (souvent un crédit), qu’elle vienne d’un bloc Image ou d’une galerie', r.legendes)
  })

  /* Un projet décoché « Dans le dossier à imprimer » quitte le dossier du jury, pas le site. L'essai pose lui-même le
     réglage sur un projet visible, lui donne un titre témoin, et ajoute à l'accueil une grille et un sommaire des
     projets : il ne dépend ni des blocs en place, ni des projets que le contenu laisse déjà hors du dossier. */
  await essai('moteur : un projet hors du dossier à imprimer', async () => {
    await p.goto(BASE + '?fige=1'); await p.waitForTimeout(200)
    const r = await p.evaluate(async () => {
      const gabarit = await (await fetch('moteur/gabarit.html')).text(), o = {}, TEMOIN = 'Projet témoin de l’essai'
      const base = JSON.parse(JSON.stringify(window.PORTFOLIO))
      base.pages.find((x) => x.adresse === '').blocs.push({ id: 'b_essai_grille', type: 'projets', variante: 'grille' }, { id: 'b_essai_sommaire', type: 'projets', variante: 'sommaire' })
      PF.normaliser(base)
      const visibles = PF.projetsVisibles(base), id = visibles[Math.min(1, visibles.length - 1)].id
      /* reglage : la valeur du témoin (undefined : pas de réglage du tout) ; autres : des projets à décocher en plus */
      const variante = (reglage, autres) => {
        const s = JSON.parse(JSON.stringify(base)), j = s.projets.find((x) => x.id === id)
        j.titre = TEMOIN
        if (reglage === undefined) delete j.dossier; else j.dossier = reglage
        for (const k of autres || []) s.projets.find((x) => x.id === k).dossier = false
        return { s: PF.normaliser(s), j }
      }
      const dossier = (s) => PF.rendre(s, 'dossier', {}).main, compter = (h, motif) => (h.match(motif) || []).length
      const FEUILLE = /class="pf-d-feuille/g, LIGNE = /<li><span class="pf-d-sommaire-no">/g
      const dedans = variante(true), dehors = variante(false), sans = variante(undefined)
      const dD = dossier(dedans.s), dH = dossier(dehors.s)
      o.temoin = dD.split(TEMOIN).length - 1          // 2 : sa feuille et sa ligne au sommaire
      o.sort = o.temoin === 2 && !dH.includes(TEMOIN) && compter(dH, FEUILLE) === compter(dD, FEUILLE) - 1 && compter(dH, LIGNE) === compter(dD, LIGNE) - 1
      /* le site, lui, reste le même, page par page — et le témoin y est bien : sa page, sa carte, sa ligne au sommaire */
      const adresse = 'projets/' + dehors.j.adresse + '/', accueil = PF.rendre(dehors.s, '', {}).corps, page = PF.rendre(dehors.s, adresse, {})
      const chemins = PF.routes(dedans.s).map((x) => x.chemin).filter((c) => c !== 'dossier')
      o.pages = chemins.length
      o.site = chemins.every((c) => PF.rendre(dehors.s, c, {}).corps === PF.rendre(dedans.s, c, {}).corps)
        && JSON.stringify(PF.folios(dehors.s)) === JSON.stringify(PF.folios(dedans.s))
        && JSON.stringify(PF.construire(dehors.s, gabarit, {}).map((f) => f.chemin)) === JSON.stringify(PF.construire(dedans.s, gabarit, {}).map((f) => f.chemin))
        && new RegExp('<li class="pf-carte[^"]*"[^>]*><a href="' + adresse + '">[\\s\\S]*?<span class="pf-carte-titre">' + TEMOIN + '</span>').test(accueil)
        && new RegExp('<a class="pf-sommaire-ligne" href="' + adresse + '">[\\s\\S]*?<span class="pf-sommaire-titre">' + TEMOIN + '</span>').test(accueil)
        && page.type === 'projet' && page.main.includes(TEMOIN)
      /* plusieurs projets décochés : les feuilles qui restent se suivent sans trou, et la barre en annonce le bon nombre */
      const impairs = visibles.filter((x, i) => i % 2 === 1 && x.id !== id && x.dossier).map((x) => x.id)
      const troue = dossier(variante(false, impairs).s)
      const nos = [...troue.matchAll(/<p class="pf-d-no">(\d+)<\/p>/g)].map((m) => m[1])
      o.numeros = nos.join(' ')
      o.suite = nos.length > 0 && nos.every((x, i) => Number(x) === i + 1) && [...troue.matchAll(/<span class="pf-d-sommaire-no">(\d+)<\/span>/g)].map((m) => m[1]).join(' ') === o.numeros
        && compter(troue, FEUILLE) === compter(dD, FEUILLE) - impairs.length - 1 && Number((troue.match(/composé à partir du site : (\d+) sections/) || [])[1]) === compter(troue, FEUILLE)
      /* sans réglage, un projet est au dossier : le contenu d'avant cette option n'y perd rien */
      o.sans = sans.j.dossier === true && dossier(sans.s) === dD
      return o
    })
    ok(r.sort, 'un projet décoché « Dans le dossier à imprimer » sort du dossier : ni feuille, ni ligne au sommaire', JSON.stringify(r))
    ok(r.site, 'le site, lui, ne change pas : la page du projet, sa carte dans la grille, sa ligne au sommaire de l’accueil, les folios — chaque page à l’identique', r.pages + ' pages comparées')
    ok(r.suite, 'les feuilles qui restent se numérotent sans trou, au sommaire comme en tête de feuille', r.numeros)
    ok(r.sans, 'un projet sans ce réglage est au dossier : il y entre par défaut')
  })

  /* les projets en 3D : le livre, le cahier, le dépliant, la grille */
  const scene = () => p.locator('.pf-volume:not(.pf-volume--mini)')
  const angle = (nom) => p.evaluate((n) => parseFloat(document.querySelector('.pf-volume:not(.pf-volume--mini)').style.getPropertyValue(n)), nom)
  await essai('3D : le livre', async () => {
    await p.goto(BASE + 'projets/contre-champ/?fige=1'); await p.waitForTimeout(400)
    ok(await scene().isVisible() && !(await p.locator('.pf-projet-couverture .pf-figure').isVisible()) && await p.locator('.pf-vues').count() === 0, 'un projet s’ouvre sur son objet en 3D : pas d’image à plat, pas de choix à faire')
    await scene().scrollIntoViewIfNeeded()
    const plat = await p.locator('.pf-livre-1').boundingBox(), dos = await p.locator('.pf-livre-dos').boundingBox(), boite = await scene().boundingBox()
    ok(plat.width > 150 && dos.width > 4 && dos.x < plat.x + 2, 'le livre a sa première de couverture et son dos, à gauche', JSON.stringify([plat.width, dos.width]))
    ok(plat.x > boite.x && plat.x + plat.width < boite.x + boite.width && plat.y > boite.y && plat.y + plat.height < boite.y + boite.height, 'il tient entier dans sa scène')
    ok(await p.locator('.pf-livre-1 img').evaluate((i) => i.complete && i.naturalWidth > 0), 'la couverture à plat est chargée et découpée sur les faces')
    const avant = await angle('--ry')
    await p.mouse.move(boite.x + boite.width / 2, boite.y + boite.height / 2); await p.mouse.down()
    await p.mouse.move(boite.x + boite.width / 2 + 150, boite.y + boite.height / 2, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(150)
    ok(Math.abs((await angle('--ry')) - avant - 63) < 6, 'glisser le fait tourner', avant + ' → ' + await angle('--ry'))
    await scene().focus(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(120)
    ok(Math.abs((await angle('--ry')) - avant - 83) < 6, 'les flèches du clavier aussi')
    await p.keyboard.press('Home'); await p.waitForTimeout(120)
    await p.click('[data-v="retourner"]'); await p.waitForTimeout(150)
    ok(Math.abs((await angle('--ry')) - 206) < 1 && await p.locator('.pf-livre-4 img').evaluate((i) => i.getBoundingClientRect().width > 100), '« Retourner » montre la quatrième de couverture')
  })
  await essai('3D : le cahier', async () => {
    await p.goto(BASE + 'projets/fluxus-robert-filliou/?fige=1'); await p.waitForTimeout(400)
    ok((await p.textContent('.pf-v-etat')) === 'Première de couverture' && await p.locator('[data-v="precedent"]').isDisabled(), 'le cahier arrive fermé, sur sa première page')
    await p.click('[data-v="suivant"]'); await p.waitForTimeout(150)
    ok((await p.textContent('.pf-v-etat')) === 'Double page' && (await scene().getAttribute('data-tournes')) === '1', 'la flèche tourne la page : la double page intérieure')
    await scene().scrollIntoViewIfNeeded()
    const b = await scene().boundingBox()
    await p.mouse.click(b.x + b.width * 0.72, b.y + b.height / 2); await p.waitForTimeout(150)
    ok((await p.textContent('.pf-v-etat')) === 'Quatrième de couverture' && await p.locator('[data-v="suivant"]').isDisabled(), 'un clic sur la page de droite tourne aussi, jusqu’à la quatrième')
    await p.mouse.click(b.x + b.width * 0.28, b.y + b.height / 2); await p.waitForTimeout(150)
    ok((await scene().getAttribute('data-tournes')) === '1', 'un clic à gauche revient en arrière')
    await p.goto(BASE + 'projets/becon-les-bruyeres/?fige=1'); await p.waitForTimeout(300)
    ok((await p.textContent('.pf-v-etat')) === 'Double page 1 sur 2' && await p.locator('[data-v="precedent"]').isDisabled(), 'des pages seules sans couverture : le cahier s’ouvre sur la première double page, jamais sur du blanc')
    /* « Agrandir » : la scène et l'objet prennent presque tout l'écran, pour lire une page */
    const pageAvant = await p.locator('.pf-v-feuillet:not(.pf-v-cache) .pf-v-page--recto').last().boundingBox()
    await p.click('[data-v="agrandir"]'); await p.waitForTimeout(900)
    const pageApres = await p.locator('.pf-v-feuillet:not(.pf-v-cache) .pf-v-page--recto').last().boundingBox(), sg = await scene().boundingBox()
    ok(pageApres.height > pageAvant.height * 1.3 && pageApres.y >= sg.y && pageApres.y + pageApres.height <= sg.y + sg.height + 1 && (await p.textContent('[data-v="agrandir"]')) === 'Réduire',
      '« Agrandir » : la page gagne en taille pour être lue, sans sortir de la scène', Math.round(pageAvant.height) + ' → ' + Math.round(pageApres.height) + ' px')
    await p.click('[data-v="agrandir"]'); await p.waitForTimeout(700)
    /* pas d'extérieur : on ne doit jamais voir l'envers, blanc, des pages */
    ok(await p.locator('[data-v="retourner"]').count() === 0, 'sans verso, pas de bouton « Retourner »')
    await scene().scrollIntoViewIfNeeded()
    const bb = await scene().boundingBox()
    await p.mouse.move(bb.x + 40, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width - 40, bb.y + bb.height / 2, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(120)
    const butee = await angle('--ry')
    await scene().focus(); for (let i = 0; i < 12; i++) await p.keyboard.press('ArrowRight'); await p.waitForTimeout(120)
    ok(butee <= 64.01 && butee > 40 && (await angle('--ry')) <= 64.01, 'sans verso, l’angle est bloqué : ni la souris ni le clavier ne retournent le cahier', String(butee))
    await p.goto(BASE + 'projets/zelda-souvenirs-d-enfance/?fige=1'); await p.waitForTimeout(400)
    await scene().focus(); for (let i = 0; i < 12; i++) await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(120)
    const versGauche = await angle('--ry')
    for (let i = 0; i < 24; i++) await p.keyboard.press('ArrowRight'); await p.waitForTimeout(120)
    ok(versGauche >= -66.01 && (await angle('--ry')) <= 72.01 && await p.locator('[data-v="retourner"]').count() === 0, 'un livre sans quatrième de couverture ne se retourne pas non plus', versGauche + ' … ' + await angle('--ry'))
  })
  await essai('3D : le dépliant', async () => {
    await p.goto(BASE + 'projets/abecedaire-du-kung-fu/?fige=1'); await p.waitForTimeout(300)
    ok(await p.locator('.pf-v-volet').count() === 16, 'trois bandes de 6, 5 et 5 volets : un accordéon de seize volets')
    ok(await p.locator('.pf-v-verso img').count() === 16 && await p.locator('[data-v="retourner"]').count() === 1, 'le verso de chaque volet reprend son recto : l’accordéon se retourne sans montrer de blanc')
    await scene().scrollIntoViewIfNeeded()
    const etendue = async () => { const a = await p.locator('.pf-v-volet').first().boundingBox(), z = await p.locator('.pf-v-volet').last().boundingBox(), b = await scene().boundingBox(); return { l: z.x + z.width - a.x, dedans: a.x >= b.x && z.x + z.width <= b.x + b.width, h: a.height } }
    const repos = await etendue()
    await p.locator('[data-v="pli"]').fill('2'); await p.waitForTimeout(150)
    const plie = await etendue()
    await p.locator('[data-v="pli"]').fill('98'); await p.waitForTimeout(150)
    const deplie = await etendue()
    ok(plie.h > repos.h && repos.h > deplie.h, 'le curseur le replie et le déplie (replié, ses volets grandissent)', JSON.stringify([plie.h, repos.h, deplie.h].map(Math.round)))
    ok(repos.dedans && plie.dedans && deplie.dedans, 'il tient dans sa scène à tous les degrés d’ouverture')
    /* lire un volet : un clic l'amène en grand, les flèches passent au suivant */
    await p.locator('[data-v="pli"]').fill('50'); await p.waitForTimeout(150)
    const v5 = await p.locator('.pf-v-volet').nth(4).boundingBox()
    await p.mouse.click(v5.x + v5.width / 2, v5.y + v5.height / 2); await p.waitForTimeout(900)
    const grand = await p.locator('.pf-v-volet').nth(4).boundingBox(), sc = await scene().boundingBox()
    ok(await scene().evaluate((x) => x.classList.contains('pf-v-lit')) && grand.height > sc.height * 0.6 && grand.height > v5.height * 2.5 && Math.abs(grand.x + grand.width / 2 - sc.x - sc.width / 2) < 30,
      'cliquer un volet : il vient en grand, au milieu de la scène', Math.round(v5.height) + ' → ' + Math.round(grand.height) + ' px')
    ok((await p.textContent('.pf-v-lecture .pf-v-etat')) === 'Volet 5 sur 16' && !(await p.locator('.pf-v-pli').isVisible()), 'la scène dit quel volet on lit')
    ok(await p.locator('.pf-v-volet').nth(4).locator('.pf-v-recto').evaluate((f) => f.getBoundingClientRect().width > 250 && f.offsetWidth > 250), 'le volet est redessiné à sa taille, pas étiré : il reste net')
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250)
    ok((await p.textContent('.pf-v-lecture .pf-v-etat')) === 'Volet 6 sur 16', 'la flèche droite passe au volet suivant')
    await p.click('[data-v="ensemble"]'); await p.waitForTimeout(900)
    ok(!(await scene().evaluate((x) => x.classList.contains('pf-v-lit'))) && await p.locator('.pf-v-pli').isVisible() && (await etendue()).dedans, '« Vue d’ensemble » : l’accordéon reprend sa place')
    await scene().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(300)
    ok((await p.textContent('.pf-v-lecture .pf-v-etat')) === 'Volet 1 sur 16', 'au clavier : Entrée ouvre la lecture au premier volet')
    await p.keyboard.press('Escape'); await p.waitForTimeout(700)
    ok(!(await scene().evaluate((x) => x.classList.contains('pf-v-lit'))), 'et Échap revient à la vue d’ensemble')
  })
  await essai('3D : la grille', async () => {
    await p.goto(BASE + 'projets-en-images/?fige=1'); await p.waitForTimeout(300)
    const minis = () => p.locator('.pf-volume--mini').evaluateAll((l) => l.filter((x) => x.getBoundingClientRect().width > 0).length)
    ok(await p.locator('.pf-b-projets').evaluate((b) => b.classList.contains('pf-en-volume')) && await minis() >= 6 && await p.locator('.pf-vues').count() === 0, 'la grille des projets est en 3D : chaque carte montre son objet, sans version à plat')
    ok(!(await p.locator('.pf-carte--volume .pf-carte-image').first().isVisible()) && await p.locator('.pf-carte:not(.pf-carte--volume) .pf-carte-image').first().isVisible(), 'seul un projet sans objet garde son image')
    /* une couverture en hauteur dépassait de son cadre, coupée en bas : on en pose une de 1 sur 3 dans la première carte à image, quel que soit le contenu du moment */
    await p.mouse.move(2, 2)                                   // pas de survol : il soulève et incline l'image
    const haute = await p.evaluate(async () => {
      const i = [].slice.call(document.querySelectorAll('.pf-carte-image .pf-img')).filter((x) => x.getClientRects().length)[0]
      i.removeAttribute('srcset'); i.loading = 'eager'
      await new Promise((r) => { i.onload = i.onerror = r; i.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="600"><rect width="200" height="600" fill="#333"/></svg>') })
      const a = i.closest('.pf-carte-image').getBoundingClientRect(), b = i.getBoundingClientRect(), blanc = a.width * 0.07 - 1
      return {
        dedans: b.top - a.top >= blanc && a.bottom - b.bottom >= blanc && b.left - a.left >= blanc && a.right - b.right >= blanc,
        centree: Math.abs((b.top - a.top) - (a.bottom - b.bottom)) <= 1 && Math.abs((b.left - a.left) - (a.right - b.right)) <= 1,
        rapport: b.width / b.height, part: b.height / a.height
      }
    })
    ok(haute.dedans && haute.centree && Math.abs(haute.rapport - 1 / 3) < 0.01 && haute.part > 0.7, 'une couverture en hauteur tient dans le cadre de sa carte, centrée, sans être déformée', JSON.stringify(haute))
    const carte = await p.locator('.pf-carte--volume .pf-volume--mini').first().boundingBox()
    await p.mouse.move(carte.x + 30, carte.y + carte.height / 2); await p.mouse.down(); await p.mouse.move(carte.x + 170, carte.y + carte.height / 2, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(200)
    ok(p.url().includes('projets-en-images'), 'faire tourner l’objet d’une carte n’ouvre pas le projet')
    await p.mouse.click(carte.x + carte.width / 2, carte.y + carte.height / 2); await p.waitForTimeout(400)
    ok(/\/projets\/[a-z0-9-]+\/$/.test(p.url().replace(/\?.*$/, '')), 'un clic sur la carte l’ouvre', p.url())
  })
  /* des gestes qui laissaient l'objet 3D dans un état bancal (animations en marche : pas de ?fige) */
  await essai('3D : gestes limites', async () => {
    await p.goto(BASE + 'projets/abecedaire-du-kung-fu/'); await p.waitForTimeout(1300)
    await scene().scrollIntoViewIfNeeded()
    const v = await p.locator('.pf-v-volet').nth(3).boundingBox()
    await p.mouse.click(v.x + v.width / 2, v.y + v.height / 2); await p.waitForTimeout(1300)
    await p.click('[data-v="ensemble"]'); await p.waitForTimeout(120)
    await p.click('[data-v="retourner"]'); await p.waitForTimeout(3200)
    const tourne = await angle('--ry')
    ok(tourne > 170 && tourne < 230, 'dépliant : « Retourner » cliqué pendant le retour à la vue d’ensemble est bien exécuté', String(tourne))
    await p.goto(BASE + 'projets/contre-champ/'); await p.waitForTimeout(900)
    await scene().scrollIntoViewIfNeeded()
    const b = await scene().boundingBox()
    await p.mouse.move(b.x + 20, b.y + b.height / 2); await p.mouse.down()
    await p.mouse.move(b.x - 80, b.y + b.height / 2)            // d'un seul mouvement, hors de la scène
    await p.mouse.up(); await p.waitForTimeout(250)
    const a1 = await angle('--ry'); await p.waitForTimeout(600); const a2 = await angle('--ry')
    await p.click('[data-v="retourner"]'); await p.waitForTimeout(1800)
    ok(a1 !== a2 && Math.abs((await angle('--ry')) - 206) < 3, 'souris enfoncée puis sortie d’un trait : la saisie ne reste pas collée (le balancement continue, « Retourner » répond)', a1 + ' ' + a2 + ' → ' + await angle('--ry'))
  })
  /* sur téléphone : le retour arrière, le menu, la visionneuse, le doigt sur l'objet 3D */
  await essai('téléphone : retour arrière et gestes', async () => {
    const c4 = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const m = await c4.newPage(); suivre(m, erreurs)
    const defile = async () => { await m.evaluate(() => window.scrollTo(0, 400)); await m.waitForTimeout(120); return m.evaluate(() => ({ y: window.scrollY, verrou: document.body.style.overflow })) }
    await m.goto(BASE + '?fige=1'); await m.waitForTimeout(300)
    await m.locator('.pf-sommaire-ligne').first().click(); await m.waitForTimeout(400)
    await m.click('.pf-menu-bouton'); await m.waitForTimeout(150)
    await m.goBack(); await m.waitForTimeout(400)
    const apresRetour = await defile()
    ok(apresRetour.verrou === '' && apresRetour.y > 100 && await m.locator('.pf-menu--ouvert').count() === 0, 'menu ouvert puis retour arrière : la page précédente défile toujours', JSON.stringify(apresRetour))
    await m.evaluate(() => window.scrollTo(0, 0)); await m.click('.pf-menu-bouton'); await m.waitForTimeout(150)
    await m.setViewportSize({ width: 1000, height: 700 }); await m.waitForTimeout(400)
    const apresRotation = await defile()
    ok(apresRotation.verrou === '' && apresRotation.y > 100, 'menu ouvert puis écran élargi (téléphone tourné) : le défilement n’est pas resté verrouillé', JSON.stringify(apresRotation))
    await m.setViewportSize({ width: 390, height: 844 })
    /* la visionneuse : on arrive sur le projet par un lien (sans rechargement), on ouvre une image, on revient en arrière */
    await m.goto(BASE + '?fige=1'); await m.waitForTimeout(250)
    await m.locator('.pf-sommaire-ligne').first().click(); await m.waitForTimeout(450)
    const cadres = m.locator('#contenu .pf-figure .pf-cadre')
    const premier = (await cadres.evaluateAll((l) => l.map((c) => c.getClientRects().length > 0))).indexOf(true)
    await cadres.nth(premier).scrollIntoViewIfNeeded(); await cadres.nth(premier).click(); await m.waitForTimeout(250)
    const ouverte = await m.locator('.pf-visionneuse').isVisible()
    await m.goBack(); await m.waitForTimeout(450)
    ok(ouverte && m.url().replace(/\?.*$/, '') === BASE && !(await m.locator('.pf-visionneuse').isVisible()) && (await m.evaluate(() => document.body.style.overflow)) === '', 'visionneuse ouverte puis retour arrière : elle ne reste pas par-dessus une autre page', ouverte + ' ' + m.url())
    /* une adresse d'entrée au paramètre mal formé */
    await m.goto(BASE + 'projets/contre-champ/?nom=Andr%E9&promo=50%'); await m.waitForTimeout(500)
    ok(await m.evaluate(() => document.documentElement.classList.contains('pf-pret')) && await m.locator('.pf-volume[data-volume]').first().evaluate((s) => s.style.getPropertyValue('--rx') !== ''), 'un pour-cent mal formé dans l’adresse n’arrête pas le script (menu, 3D et navigation restent en marche)')
    /* le doigt part de l'objet 3D pour faire défiler la page : l'objet ne doit pas s'incliner */
    await m.goto(BASE + 'projets/contre-champ/'); await m.waitForTimeout(1000)
    const sc = await m.locator('.pf-volume:not(.pf-volume--mini)').boundingBox()
    const cdp = await c4.newCDPSession(m), x = sc.x + sc.width / 2, y0 = Math.min(780, sc.y + sc.height * 0.75)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] })
    for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + i, y: y0 - i * 24 }] }); await m.waitForTimeout(16) }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await m.waitForTimeout(450)
    const pose = () => m.evaluate(() => { const s = document.querySelector('.pf-volume:not(.pf-volume--mini)').style; return { rx: parseFloat(s.getPropertyValue('--rx')), ry: parseFloat(s.getPropertyValue('--ry')), y: window.scrollY } })
    const p1 = await pose(); await m.waitForTimeout(600); const p2 = await pose()
    ok(p1.y > 60 && p1.rx < -6 && p1.rx > -12 && p1.ry !== p2.ry, 'faire défiler la page en partant de l’objet 3D ne l’incline pas et n’arrête pas son balancement', JSON.stringify([p1, p2]))
    await c4.close()
    /* un lien cliqué avant l'arrivée des polices : la page suivante ne doit pas être montée deux fois */
    const c5 = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const l = await c5.newPage(); suivre(l, erreurs)
    await l.route('**/*.woff2', async (route) => { await new Promise((r) => setTimeout(r, 2500)); await route.continue().catch(() => { }) })
    await l.goto(BASE, { waitUntil: 'commit' })
    await l.waitForSelector('html.pf-pret', { timeout: 6000 })
    await l.locator('.pf-sommaire-ligne').first().click({ force: true })
    await l.waitForTimeout(2000)
    await l.click('.pf-menu-bouton'); await l.waitForTimeout(250)
    ok(/\/projets\//.test(l.url()) && await l.locator('.pf-menu--ouvert').count() === 1 && (await l.getAttribute('.pf-menu-bouton', 'aria-expanded')) === 'true', 'un lien cliqué avant l’arrivée des polices : le menu de la page suivante s’ouvre (elle n’est pas montée deux fois)', l.url())
    await c5.close()
  })
  /* la visionneuse : une image en grand, les autres aux flèches — seulement celles que la page montre */
  await essai('visionneuse', async () => {
    await p.goto(BASE + 'projets/contre-champ/?fige=1'); await p.waitForTimeout(400)
    const cadres = p.locator('#contenu .pf-figure .pf-cadre')
    const montres = await cadres.evaluateAll((l) => l.map((c) => c.getClientRects().length > 0))
    const nombre = montres.filter(Boolean).length, premier = montres.indexOf(true)
    ok(montres.length > nombre && nombre >= 2 && premier >= 0, 'la page d’un projet en 3D garde, cachée, sa couverture à plat', JSON.stringify(montres))
    await cadres.nth(premier).scrollIntoViewIfNeeded(); await cadres.nth(premier).click(); await p.waitForTimeout(250)
    ok(await p.locator('.pf-visionneuse').isVisible() && (await p.textContent('.pf-visionneuse-barre p')).startsWith('1 / ' + nombre), 'un clic sur une image l’ouvre en grand, la première de ' + nombre, await p.textContent('.pf-visionneuse-barre p'))
    const cachee = (await p.locator('.pf-projet-couverture .pf-figure img').first().getAttribute('src')).split('/').pop()
    const vues = []
    for (let i = 0; i < montres.length + 1; i++) { vues.push((await p.locator('.pf-visionneuse img').getAttribute('src')).split('/').pop()); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(40) }
    ok(new Set(vues).size === nombre && !vues.includes(cachee), 'aux flèches, on ne voit que les images de la page : jamais la version à plat que l’objet 3D remplace', vues.join(' '))
    await p.keyboard.press('Escape'); await p.waitForTimeout(150)
    ok(!(await p.locator('.pf-visionneuse').isVisible()), 'Échap la referme')
  })
  /* dans un feuilleteur, la diapositive suivante est demandée d'avance : elle n'arrive pas vide */
  await essai('feuilleteur', async () => {
    await p.goto(BASE + 'projets/stage-delcourt/?fige=1'); await p.waitForTimeout(300)
    const images = p.locator('.pf-b-galerie--feuilleteur [data-defile] img')
    const paresse = () => images.evaluateAll((l) => l.map((i) => i.loading === 'lazy'))
    ok((await paresse()).length >= 5, 'la page du stage a son feuilleteur de diapositives')
    await p.locator('.pf-b-galerie--feuilleteur [data-defile]').first().scrollIntoViewIfNeeded(); await p.waitForTimeout(350)
    const arrive = await paresse()
    ok(!arrive[1] && !arrive[2] && arrive[arrive.length - 1], 'en vue : les deux diapositives suivantes sont demandées d’avance, pas toute la série', JSON.stringify(arrive))
    await p.locator('.pf-b-galerie--feuilleteur .pf-defile-apres').first().click(); await p.waitForTimeout(350)
    const suite = await paresse()
    ok(!suite[3] && await images.nth(2).evaluate((i) => i.complete && i.naturalWidth > 0), 'à chaque pas, une de plus : la diapositive qui arrive est déjà là', JSON.stringify(suite))
  })
  /* le dossier à imprimer : le portfolio en un seul document, pour le jury */
  await essai('dossier à imprimer', async () => {
    await p.goto(BASE + '?fige=1'); await p.waitForTimeout(250)
    ok(await p.locator('.pf-pied a[href="dossier/"]').count() === 1, 'le pied de page mène au portfolio en PDF')
    await p.goto(BASE + 'dossier/?fige=1'); await p.waitForTimeout(400)
    const feuilles = await p.locator('.pf-d-feuille').count()
    /* une feuille par projet visible et laissé au dossier, dans l'ordre du site : on compare les titres plutôt que de prédire
       un nombre de feuilles (un nombre fixe ne tenait plus depuis qu'on peut alléger le dossier, et une formule recopiait le
       moteur — jusqu'à compter une page dont aucun bloc ne va au dossier) */
    const projets = await p.evaluate(() => {
      const s = PF.normaliser(JSON.parse(JSON.stringify(window.PORTFOLIO))), net = (x) => String(x).replace(/\s+/g, ' ').trim()
      return { vus: [...document.querySelectorAll('.pf-d-projet .pf-d-titre')].map((h) => net(h.textContent)), attendus: PF.projetsVisibles(s).filter((j) => j.dossier).map((j) => net(s.automatismes.typographie ? PF.typo(j.titre) : j.titre)) }
    })
    ok(projets.vus.length > 0 && JSON.stringify(projets.vus) === JSON.stringify(projets.attendus), 'le dossier assemble une feuille par projet et par compte rendu laissés au dossier, dans l’ordre du site', projets.vus.length + ' feuilles de projet, ' + projets.attendus.length + ' attendues')
    ok(await p.locator('.pf-d-sommaire li').count() === feuilles - 1, 'le sommaire de couverture annonce chaque section')
    ok(await p.locator('.pf-d-feuille').nth(1).locator('.pf-tableau').count() === 1, 'le CV et le tableau de synthèse viennent en premier, avant les projets')
    ok(await p.locator('.pf-d [data-m], .pf-d [data-bloc], .pf-d .pf-volume').count() === 0, 'rien d’interactif dans le dossier : ni édition, ni 3D')
    await p.waitForFunction(() => [...document.querySelectorAll('.pf-d img')].every((i) => i.src.startsWith('blob:') && i.complete && i.naturalWidth > 0), null, { timeout: 25000 })
    await p.evaluate(() => { window.__imprime = 0; window.print = () => { window.__imprime++ } })
    await p.click('[data-imprimer]'); await p.waitForTimeout(300)
    ok(await p.evaluate(() => window.__imprime) === 1, 'le bouton ouvre l’impression une fois les images prêtes')
    /* Chaque feuille commence-t-elle vraiment sa page ? Compter les pages ne le dit pas (une feuille collée à la précédente,
       ou absente, passait). Un lien témoin posé sur le numéro de chaque feuille devient, dans le PDF de Chrome, une
       annotation rattachée à sa page et à sa hauteur : on les relit. Si Chrome cessait de les écrire ainsi, l'essai
       échouerait au lieu de passer en silence. */
    await p.evaluate(() => document.querySelectorAll('.pf-d-feuille .pf-d-no').forEach((n, i) => { n.innerHTML = '<a href="https://feuille.invalid/' + i + '">' + n.innerHTML + '</a>' }))
    const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true })
    const objets = new Map([...pdf.toString('latin1').matchAll(/(\d+) 0 obj\s*([\s\S]*?)endobj/g)].map((m) => [m[1], m[2]]))
    const ordre = [], descendre = (n) => { const v = objets.get(n) || ''; if (/\/Type\s*\/Pages\b/.test(v)) for (const k of (v.match(/\/Kids\s*\[([^\]]*)\]/) || ['', ''])[1].matchAll(/(\d+) 0 R/g)) descendre(k[1]); else ordre.push(n) }
    const racinePdf = [...objets].find(([, v]) => /\/Type\s*\/Pages\b/.test(v) && !/\/Parent/.test(v))
    if (racinePdf) descendre(racinePdf[0])
    const ou = []
    ordre.forEach((n, page) => {
      const v = objets.get(n) || '', haut = Number((/\/MediaBox\s*\[[\d.]+ [\d.]+ [\d.]+ ([\d.]+)\]/.exec(v) || [])[1]), a = /\/Annots\s*\[([^\]]*)\]/.exec(v)
      for (const r of a ? a[1].matchAll(/(\d+) 0 R/g) : []) {
        const w = objets.get(r[1]) || '', u = /\/URI \(https:\/\/feuille\.invalid\/(\d+)\)/.exec(w), rect = /\/Rect \[[\d.]+ [\d.]+ [\d.]+ ([\d.]+)\]/.exec(w)
        if (u && rect) ou[Number(u[1])] = { page, depuisLeHaut: haut - Number(rect[1]) }
      }
    })
    const enTete = feuilles > 0 && [...Array(feuilles).keys()].every((i) => ou[i] && ou[i].depuisLeHaut < 60 && (i === 0 || ou[i].page > ou[i - 1].page))
    ok(enTete && ordre.length <= 18, 'imprimé, chaque section commence sa page, et le tout tient en 18 pages A4 au plus',
      ordre.length + ' pages, ' + feuilles + ' sections — ' + ou.map((x, i) => x ? i + ':p' + (x.page + 1) + '@' + Math.round(x.depuisLeHaut) : i + ':?').join(' '))
    ok(pdf.length < 5e6, 'et le PDF reste léger : les images y sont en JPEG, à la taille imprimée', (pdf.length / 1e6).toFixed(1) + ' Mo')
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

  /* Passer d'un texte à un autre : la page ne doit pas se redessiner sous le curseur (le champ où l'on vient de
     cliquer disparaissait, et Retour arrière, hors de tout champ, supprimait le bloc sélectionné). */
  await essai('d’un texte à l’autre', async () => {
    const un = F().locator('.pf-signature'), deux = F().locator('[data-bloc="b_bref"] dd[data-m], [data-bloc="b_bref"] [data-m]').first()
    const blocs = await F().locator('[data-bloc]').count()
    const adresse = await deux.getAttribute('data-m'), avant = await lire(adresse)
    await un.click(); await p.waitForTimeout(80)
    await deux.click(); await p.waitForTimeout(300)
    const foyer = () => p.frame({ url: /marbre=1/ }).evaluate(() => { const a = document.activeElement, c = a && a.closest ? a.closest('[data-m]') : null; return c ? c.getAttribute('data-m') : (a ? a.tagName : '') })
    ok((await foyer()) === adresse, 'cliquer d’un texte à un autre : le curseur reste dans le second', await foyer())
    await p.keyboard.press('End'); await p.keyboard.type('Zq'); await p.waitForTimeout(200)
    ok((await lire(adresse)) === avant + 'Zq', 'et la frappe y arrive', JSON.stringify(await lire(adresse)))
    /* la page se redessine pendant qu'on écrit (une image importée arrive, par exemple) : le curseur doit rester où il est */
    await p.keyboard.press('ArrowLeft')
    await p.evaluate(() => Marbre.apercu.rafraichir()); await p.waitForTimeout(250)
    await p.keyboard.type('w'); await p.waitForTimeout(200)
    ok((await foyer()) === adresse && (await lire(adresse)) === avant + 'Zwq', 'si la page se redessine pendant la frappe, le curseur reste à sa place', JSON.stringify(await lire(adresse)))
    await p.keyboard.press('End'); await p.keyboard.press('Backspace')
    await p.keyboard.press('Backspace'); await p.keyboard.press('Backspace'); await p.waitForTimeout(300)
    ok(await F().locator('[data-bloc]').count() === blocs && (await lire(adresse)) === avant, 'Retour arrière y efface des lettres, pas le bloc', (await F().locator('[data-bloc]').count()) + ' blocs, ' + JSON.stringify(await lire(adresse)))
    /* sorti du texte (Échap), Retour arrière ne doit pas davantage supprimer le bloc : on vient d'écrire, pas de le choisir */
    await p.keyboard.press('Escape'); await p.waitForTimeout(150)
    await p.keyboard.press('Backspace'); await p.waitForTimeout(300)
    ok(await F().locator('[data-bloc]').count() === blocs, 'sorti du texte par Échap, Retour arrière ne supprime pas le bloc qu’on écrivait', (await F().locator('[data-bloc]').count()) + ' blocs')
    await p.locator('.m-panneau-titre').click(); await p.waitForTimeout(200)
    await p.evaluate(() => { while (Marbre.noyau.peutAnnuler()) Marbre.noyau.annuler() }); await p.waitForTimeout(250)
  })

  /* masquer : l'accueil ne se masque pas ; une page ou un projet masqué s'ouvre encore dans l'éditeur (pour le démasquer) */
  await essai('pages et projets masqués', async () => {
    await p.locator('.m-onglet', { hasText: 'Pages' }).click(); await p.waitForTimeout(200)
    const reglages = async (nom) => { await p.locator('.m-rangee', { hasText: nom }).first().locator('.m-rangee-actions button').first().click(); await p.waitForTimeout(200); return p.locator('.m-rangee-detail', { hasText: 'Masquer cette page' }).count() }
    const surAccueil = await reglages('Accueil')
    await p.locator('.m-rangee', { hasText: 'Accueil' }).first().locator('.m-rangee-actions button').first().click(); await p.waitForTimeout(150)
    const surCV = await reglages('CV')
    await p.locator('.m-rangee', { hasText: 'CV' }).first().locator('.m-rangee-actions button').first().click(); await p.waitForTimeout(150)
    const force = await p.evaluate(() => { Marbre.noyau.ecrire('page:p_accueil.masquee', true); return Marbre.noyau.etat.site.pages[0].masquee })
    ok(surAccueil === 0 && surCV === 1 && force === false, 'l’accueil ne se masque pas : la bascule n’y est pas proposée, et le contenu la refuse', surAccueil + ' ' + surCV + ' ' + force)
    await p.evaluate(() => Marbre.noyau.aller('attestations')); await p.waitForTimeout(350)
    ok((await etat()).chemin === 'attestations' && await p.evaluate(() => Marbre.noyau.porteur().objet.id) === 'p_attestations' && await F().locator('.pf-note-masque').count() === 1 && await F().locator('[data-bloc]').count() >= 1,
      'une page masquée s’ouvre dans l’éditeur, avec ses blocs et la mention « pas sur le site »', JSON.stringify(await etat()))
    await p.evaluate(() => { Marbre.noyau.aller('projets/contre-champ') }); await p.waitForTimeout(350)
    await p.evaluate(() => { Marbre.noyau.ecrire('projet:j_contrechamp.masque', true) }); await p.waitForTimeout(350)
    ok((await etat()).chemin === 'projets/contre-champ' && await p.evaluate(() => Marbre.noyau.porteur().objet.id) === 'j_contrechamp' && await F().locator('.pf-note-masque').count() === 1 && (await F().locator('h1').textContent()).length > 3,
      'un projet qu’on vient de masquer reste ouvert dans l’éditeur : on peut encore le démasquer', JSON.stringify(await etat()))
    await p.evaluate(() => { Marbre.noyau.annuler() }); await p.waitForTimeout(300)
    ok(await F().locator('.pf-note-masque').count() === 0, 'démasqué, la mention disparaît')
    /* annuler la création d'une page : l'éditeur ne reste pas sur une adresse qui n'existe plus */
    await p.evaluate(() => { Marbre.noyau.page.creer('Essai de page', 'vide', false) }); await p.waitForTimeout(350)
    const cree = (await etat()).chemin
    await p.evaluate(() => { Marbre.noyau.annuler() }); await p.waitForTimeout(350)
    ok(cree === 'essai-de-page' && (await etat()).chemin === '' && await F().locator('.pf-page--accueil').count() === 1, 'annuler la création d’une page ramène à l’accueil, pas sur une « page blanche »', cree + ' → ' + JSON.stringify((await etat()).chemin))
    await p.evaluate(() => { while (Marbre.noyau.peutAnnuler()) Marbre.noyau.annuler() }); await p.waitForTimeout(250)
    await p.locator('.m-onglet', { hasText: 'Blocs' }).click(); await p.waitForTimeout(150)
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
    await p.locator('dialog input[type=text]').fill('Lectures')
    await p.locator('.m-modele', { hasText: 'Page de texte' }).click()
    await p.locator('dialog .m-b--premier').click(); await p.waitForTimeout(400)
    ok((await etat()).chemin === 'lectures', 'la page est créée et ouverte, adresse « lectures »')
    ok((await F().locator('.pf-titre-page').textContent()) === 'Lectures', 'l’aperçu affiche la nouvelle page')
    ok(await F().locator('.pf-menu a', { hasText: 'Lectures' }).count() === 1, 'elle est dans le menu du site')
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

  await essai('régler l’objet 3D d’un projet', async () => {
    await p.evaluate(() => Marbre.noyau.aller('projets/contre-champ')); await p.waitForTimeout(350)
    await p.locator('.m-onglet', { hasText: 'Projets' }).click()
    ok(await p.locator('.m-groupe-titre', { hasText: 'En 3D' }).count() === 1, 'la fiche du projet a son groupe « En 3D »')
    ok(await p.locator('.m-ligne', { hasText: 'Épaisseur du dos' }).isVisible() && !(await p.locator('.m-ligne', { hasText: 'Hauteur d’un volet' }).isVisible()), 'on n’y voit que les réglages de l’objet choisi (ici : un livre)')
    const dos = () => F().locator('.pf-livre-dos').evaluate((e) => e.getBoundingClientRect().width)
    const avant = await dos()
    await p.evaluate(() => Marbre.noyau.ecrire('projet:j_contrechamp.volume.epaisseur', 60)); await p.waitForTimeout(400)
    ok(await F().locator('.pf-volume').isVisible() && (await dos()) > avant * 1.8, 'épaissir le dos : le livre de l’aperçu épaissit, et la vue 3D reste ouverte', avant + ' → ' + await dos())
    /* les repères : des traits à tirer sur l'image de la couverture à plat */
    const trait = p.locator('.m-repere[aria-label="Fin du dos"]'); await trait.scrollIntoViewIfNeeded()
    const tb = await trait.boundingBox(), ib = await p.locator('.m-reperes-image').boundingBox(), x3 = await lire('projet:j_contrechamp.volume.x3')
    await p.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2); await p.mouse.down(); await p.mouse.move(tb.x + tb.width / 2 + ib.width * 0.1, tb.y + tb.height / 2, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(300)
    ok(Math.abs((await lire('projet:j_contrechamp.volume.x3')) - x3 - 10) < 0.6, 'tirer le trait « fin du dos » sur l’image déplace le repère d’autant', x3 + ' → ' + await lire('projet:j_contrechamp.volume.x3'))
    await trait.focus(); await p.keyboard.press('Shift+ArrowLeft'); await p.waitForTimeout(200)
    ok(Math.abs((await lire('projet:j_contrechamp.volume.x3')) - x3 - 9) < 0.6 && await p.locator('.m-repere:not([hidden])').count() === 6, 'au clavier aussi ; un livre a ses six traits (bords, dos, haut, bas)')
    await p.evaluate(() => { Marbre.noyau.annuler(); Marbre.noyau.annuler() }); await p.waitForTimeout(250)
    ok((await lire('projet:j_contrechamp.volume.x3')) === x3, 'et tout s’annule')
    await p.locator('.m-ligne', { hasText: 'L’objet' }).locator('.m-segment', { hasText: 'Aucun' }).click(); await p.waitForTimeout(350)
    ok(await F().locator('.pf-vues').count() === 0 && await F().locator('.pf-projet-couverture .pf-figure').isVisible(), 'objet « Aucun » : plus de choix 3D, l’image revient')
    await p.evaluate(() => { Marbre.noyau.annuler(); Marbre.noyau.annuler() }); await p.waitForTimeout(300)
    ok((await lire('projet:j_contrechamp.volume.objet')) === 'livre' && (await lire('projet:j_contrechamp.volume.epaisseur')) === 18, 'deux annulations : le livre et son épaisseur d’origine reviennent')
    await p.evaluate(() => Marbre.noyau.ecrire('automatismes.volume', 'choix')); await p.waitForTimeout(350)
    ok(await F().locator('.pf-vues .pf-vue').count() === 2 && await F().locator('.pf-projet-couverture .pf-figure').isVisible(), '« Projets en 3D : au choix du visiteur » ramène l’image et le choix « À plat / En 3D »')
    await F().locator('.pf-vue[data-vue="volume"]').click(); await p.waitForTimeout(250)
    ok(await F().locator('.pf-volume').isVisible(), 'et « En 3D » y montre l’objet')
    await p.evaluate(() => Marbre.noyau.annuler()); await p.waitForTimeout(300)
  })

  await essai('donner un objet 3D à un projet qui n’en a pas', async () => {
    await p.evaluate(() => Marbre.noyau.aller('projets/stage-delcourt')); await p.waitForTimeout(350)
    await p.locator('.m-onglet', { hasText: 'Projets' }).click(); await p.waitForTimeout(150)
    ok(await F().locator('.pf-volume').count() === 0, 'un projet sans objet montre son image')
    await p.locator('.m-ligne', { hasText: 'L’objet' }).locator('.m-segment', { hasText: 'Livre' }).click(); await p.waitForTimeout(300)
    ok(await p.locator('.m-reperes .m-aide', { hasText: 'Ajoute d’abord une image' }).count() === 1 && await F().locator('.pf-volume').count() === 0, 'choisir « Livre » : tant qu’il n’a pas d’image, rien ne change sur le site, et Marbre le dit')
    const choix = p.waitForEvent('filechooser')
    await p.locator('.m-ligne', { hasText: 'Les images de l’objet' }).locator('.m-b', { hasText: 'Ajouter des images' }).click()
    const fc = await choix
    /* une couverture à plat fabriquée sur place : quatrième bleue, dos noir, première rouge */
    const plat = await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 1700; c.height = 1000; const x = c.getContext('2d'); x.fillStyle = '#2255aa'; x.fillRect(0, 0, 800, 1000); x.fillStyle = '#111'; x.fillRect(800, 0, 100, 1000); x.fillStyle = '#c0392b'; x.fillRect(900, 0, 800, 1000); const b = await new Promise((r) => c.toBlob(r, 'image/png')); return Array.from(new Uint8Array(await b.arrayBuffer())) })
    await fc.setFiles({ name: 'couverture à plat.png', mimeType: 'image/png', buffer: Buffer.from(plat) })
    await p.waitForFunction(() => (Marbre.noyau.lire('projet:j_delcourt.volume.images') || []).length === 1, null, { timeout: 8000 }); await p.waitForTimeout(500)
    ok(await F().locator('.pf-volume .pf-livre').count() === 1 && await F().locator('.pf-volume').isVisible(), 'une image ajoutée : le livre apparaît en 3D dans l’aperçu')
    ok(await p.locator('.m-repere:not([hidden])').count() === 6, 'et les repères se posent sur l’image importée')
    /* le dos fait 100 px sur 1 700 : on pose les deux traits bleus dessus */
    await p.evaluate(() => { Marbre.noyau.ecrire('projet:j_delcourt.volume.x2', 47.1); Marbre.noyau.ecrire('projet:j_delcourt.volume.x3', 52.9) }); await p.waitForTimeout(400)
    const faces = await F().locator('.pf-volume .pf-livre').evaluate((l) => ['1', '4', 'dos'].map((c) => !!l.querySelector('.pf-livre-' + c + ' img')))
    ok(faces.every(Boolean) && (await F().locator('.pf-volume').getAttribute('data-tour')) === 'libre', 'dos et quatrième repérés : le livre a ses trois faces imprimées et se retourne librement')
    await p.evaluate(() => { for (let i = 0; i < 4; i++) Marbre.noyau.annuler() }); await p.waitForTimeout(300)
    ok(!(await lire('projet:j_delcourt.volume.objet')) && await F().locator('.pf-volume').count() === 0, 'quatre annulations : le projet est comme avant')
  })

  await essai('le dossier à imprimer dans l’éditeur', async () => {
    await p.locator('.m-onglet', { hasText: 'Réglages' }).click()
    await p.locator('.m-b', { hasText: 'Voir le dossier à imprimer' }).click(); await p.waitForTimeout(500)
    /* les feuilles de projet, dans l'ordre du site, comparées par leurs titres (voir l'essai du dossier, côté site) */
    const net = (x) => String(x).replace(/\s+/g, ' ').trim()
    const attendus = (await p.evaluate(() => { const s = Marbre.noyau.etat.site; return PF.projetsVisibles(s).filter((j) => j.dossier).map((j) => s.automatismes.typographie ? PF.typo(j.titre) : j.titre) })).map(net)
    const vus = (await F().locator('.pf-d-projet .pf-d-titre').allTextContents()).map(net)
    ok((await etat()).chemin === 'dossier' && vus.length > 0 && JSON.stringify(vus) === JSON.stringify(attendus), 'Réglages → « Voir le dossier à imprimer » : l’aperçu montre le dossier, brouillon compris', vus.length + ' feuilles de projet, ' + attendus.length + ' attendues')
    await p.locator('.m-onglet', { hasText: 'Blocs' }).click(); await p.waitForTimeout(150)
    ok(await p.locator('.m-panneau-corps', { hasText: 'se compose tout seul' }).count() === 1, 'le panneau Blocs explique que rien ne s’y modifie directement')
    await p.evaluate(() => Marbre.noyau.aller('')); await p.waitForTimeout(300)
    ok(await F().locator('[data-bloc]').count() >= 3, 'retour à l’accueil : l’édition reprend')
  })

  /* la bascule « Dans le dossier à imprimer » d'un projet : dans sa fiche, et l'aperçu du dossier la suit */
  await essai('retirer un projet du dossier à imprimer', async () => {
    const j = await p.evaluate(() => {
      const site = Marbre.noyau.etat.site, l = PF.projetsVisibles(site).filter((x) => x.dossier), x = l[Math.min(1, l.length - 1)]
      return { id: x.id, adresse: x.adresse, brut: x.titre, titre: site.automatismes.typographie ? PF.typo(x.titre) : x.titre }
    })
    const dossier = async () => {
      await p.evaluate(() => Marbre.noyau.aller('dossier')); await F().locator('.pf-d-sommaire').waitFor({ timeout: 8000 }); await p.waitForTimeout(250)
      return { feuilles: await F().locator('.pf-d-feuille').count(), sommaire: await F().locator('.pf-d-sommaire-titre').allTextContents(), titres: await F().locator('.pf-d-titre').allTextContents() }
    }
    const fiche = async () => {
      await p.evaluate((a) => Marbre.noyau.aller('projets/' + a), j.adresse); await F().locator('.pf-page--projet').waitFor({ timeout: 8000 }); await p.waitForTimeout(250)
      await p.locator('.m-onglet', { hasText: 'Projets' }).click(); await p.waitForTimeout(150)
      return p.locator('.m-ligne', { hasText: 'Dans le dossier à imprimer' }).locator('input[type=checkbox]')
    }
    const avant = await dossier()
    let bascule = await fiche()
    ok(await bascule.count() === 1 && await bascule.isChecked() && avant.sommaire.includes(j.titre) && avant.titres.includes(j.titre),
      'la fiche d’un projet a sa bascule « Dans le dossier à imprimer », cochée par défaut', j.titre + ' · ' + avant.sommaire.length + ' lignes au sommaire')
    await bascule.click(); await p.waitForTimeout(300)
    const note = await p.locator('.m-rangee', { has: p.locator('.m-rangee-titre', { hasText: j.brut }) }).first().locator('.m-rangee-note').textContent().catch(() => '')
    ok(/hors du dossier/.test(note), 'la liste des projets le signale « hors du dossier »', JSON.stringify(note))
    const decoche = await lire('projet:' + j.id + '.dossier'), enLigne = await F().locator('.pf-page--projet h1').count() === 1 && await F().locator('.pf-note-masque').count() === 0
    const apres = await dossier()
    ok(decoche === false && enLigne && apres.feuilles === avant.feuilles - 1 && apres.sommaire.length === avant.sommaire.length - 1 && !apres.sommaire.includes(j.titre) && !apres.titres.includes(j.titre),
      'la décocher : la page du projet reste, l’aperçu du dossier perd sa feuille et sa ligne au sommaire', decoche + ' · ' + avant.feuilles + ' → ' + apres.feuilles + ' feuilles')
    bascule = await fiche()
    await bascule.click(); await p.waitForTimeout(300)
    const encore = await dossier()
    ok((await lire('projet:' + j.id + '.dossier')) === true && encore.feuilles === avant.feuilles && JSON.stringify(encore.sommaire) === JSON.stringify(avant.sommaire),
      'la recocher l’y remet, à sa place', encore.feuilles + ' feuilles')
    /* masqué, le projet n'est ni sur le site ni au dossier : la case n'y aurait aucun effet, elle n'est pas proposée */
    await p.evaluate((id) => Marbre.noyau.ecrire('projet:' + id + '.masque', true), j.id); await p.waitForTimeout(300)
    /* la ligne reste dans le panneau, cachée (attribut hidden) : c'est sa visibilité qui compte */
    const surMasque = await (await fiche()).isVisible()
    await p.evaluate((id) => Marbre.noyau.ecrire('projet:' + id + '.masque', false), j.id); await p.waitForTimeout(300)
    const surVisible = await (await fiche()).isVisible()
    ok(!surMasque && surVisible, 'sur un projet masqué, la case n’est pas proposée ; démasqué, il la retrouve', 'visible masqué : ' + surMasque + ' · démasqué : ' + surVisible)
    await p.evaluate(() => Marbre.noyau.aller('')); await p.waitForTimeout(300)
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
    ok((await F().locator('.pf-projet-couverture .pf-figure img').getAttribute('src')).startsWith('blob:'), 'l’aperçu la montre tout de suite, avant toute publication')
  })

  await essai('le brouillon survit à la fermeture', async () => {
    await p.waitForTimeout(700)                       // le temps que le brouillon soit écrit
    await p.close(); p = await ctx.newPage(); suivre(p, erreurs)
    await ouvrir()
    ok((await etat()).sale, 'après rechargement, les modifications sont toujours là')
    ok(await p.evaluate(() => Marbre.noyau.etat.site.pages.some((x) => x.adresse === 'lectures')), 'la page créée est dans le brouillon')
    ok(await p.evaluate(() => Object.keys(Marbre.noyau.etat.medias).length >= 1), 'l’image en attente aussi')
  })

  /* le brouillon est la promesse de l'éditeur (« fermer l'onglet ne perd rien ») : il s'écrit sans attendre quand
     l'onglet s'en va, et s'il ne peut pas s'écrire, l'éditeur le dit au lieu d'affirmer qu'il est gardé */
  await essai('le brouillon : écrit sans attendre, et alerte s’il ne s’écrit pas', async () => {
    const dansLeBrouillon = () => p.evaluate(() => Marbre.brouillon.lire(Marbre.noyau.etat.cle).then((b) => b && b.site.site.signature))
    const avant = await lire('site.signature')
    await p.evaluate(() => { Marbre.noyau.ecrire('site.signature', 'Essai du brouillon') })
    await p.evaluate(() => Marbre.noyau.sauverMaintenant())
    ok((await dansLeBrouillon()) === 'Essai du brouillon', 'quand l’onglet s’en va, le brouillon est écrit tout de suite, sans attendre la fin de la frappe')
    /* le navigateur refuse d'écrire (base fermée, disque plein) */
    await p.evaluate(() => { window.__tr = IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = function (nom, mode) { if (mode === 'readwrite') throw new DOMException('refus', 'InvalidStateError'); return window.__tr.apply(this, arguments) } })
    await p.evaluate(() => { Marbre.noyau.ecrire('site.signature', 'Essai du brouillon, deux') })
    await p.waitForTimeout(900)
    ok(await p.evaluate(() => Marbre.noyau.etat.brouillonGarde === false) && await p.locator('.m-statut--alerte').count() === 1 && /n’a pas pu être enregistré/.test(await p.textContent('.m-statut')),
      'si le navigateur n’écrit pas le brouillon, le statut cesse de dire qu’il est gardé', await p.textContent('.m-statut'))
    ok(await p.locator('.m-toast--erreur', { hasText: 'brouillon' }).count() === 1, 'et une alerte le dit, une fois')
    /* l'écriture redevient possible : le brouillon repart, l'alerte tombe */
    await p.evaluate(() => { IDBDatabase.prototype.transaction = window.__tr })
    await p.evaluate(() => { Marbre.noyau.ecrire('site.signature', 'Essai du brouillon, trois') })
    await p.evaluate(() => Marbre.noyau.sauverMaintenant())
    ok((await dansLeBrouillon()) === 'Essai du brouillon, trois' && await p.evaluate(() => Marbre.noyau.etat.brouillonGarde === true) && await p.locator('.m-statut--alerte').count() === 0, 'dès que l’écriture repasse, le brouillon est de nouveau gardé')
    await p.evaluate((v) => { Marbre.noyau.ecrire('site.signature', v) }, avant)
    await p.evaluate(() => Marbre.noyau.sauverMaintenant())
  })

  await essai('publier', async () => {
    await p.locator('.m-barre .m-b--premier', { hasText: 'Publier' }).click()
    ok(await p.locator('dialog', { hasText: 'Connexion à GitHub' }).count() === 1, 'sans jeton, Publier ouvre la connexion à GitHub')
    await p.locator('dialog input[type=password]').fill(gh.jeton)
    await p.locator('dialog .m-b--premier', { hasText: 'Tester et enregistrer' }).click()
    await p.locator('dialog').waitFor({ state: 'detached', timeout: 6000 })
    const avant = gh.nombreDeCommits()
    /* l'épreuve en ligne, plus une : le contenu du moment n'en est pas forcément à sa première */
    const suivante = Number((gh.texte('portfolio/contenu.js').match(/"epreuve": (\d+)/) || [])[1]) + 1
    await p.locator('.m-barre .m-b--premier', { hasText: 'Publier' }).click()
    ok((await p.locator('.m-publier-no').textContent()) === 'Épreuve nº ' + suivante, 'le bon à tirer annonce l’épreuve suivante', 'attendu : Épreuve nº ' + suivante)
    await p.locator('dialog .m-b--premier', { hasText: 'Publier l’épreuve' }).click()
    await p.locator('dialog').waitFor({ state: 'detached', timeout: 15000 })
    ok(gh.nombreDeCommits() === avant + 1, 'une publication = un seul commit')
    const publie = gh.texte('portfolio/contenu.js')
    ok(new RegExp('"epreuve": ' + suivante + '\\b').test(publie), 'contenu.js publié porte l’épreuve suivante', 'attendu : ' + suivante)
    ok(gh.fichiers().includes('portfolio/lectures/index.html'), 'la page créée est fabriquée et publiée')
    ok(gh.texte('portfolio/projets/la-magie-de-l-espace/index.html').includes('data-volume="livre"'), 'les pages publiées portent les objets 3D')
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

  /* un onglet resté ouvert pendant une mise à jour du site fabriquerait les pages avec un moteur périmé */
  await essai('publier depuis un onglet périmé', async () => {
    await p.evaluate(() => { Marbre.noyau.ecrire('site.signature', 'Une retouche faite dans un vieil onglet'); window.__v = PF.version; PF.version = '0.0.1' })
    const avant = gh.nombreDeCommits()
    refusAttendu = true
    await p.locator('.m-barre .m-b--premier', { hasText: 'Publier' }).click()
    await p.locator('dialog .m-b--premier', { hasText: 'Publier l’épreuve' }).click()
    await p.locator('dialog .m-erreur', { hasText: 'Recharge la page' }).waitFor({ timeout: 8000 })
    ok(gh.nombreDeCommits() === avant, 'si le moteur du site a changé depuis l’ouverture de l’onglet, Marbre ne publie pas de pages périmées : il demande de recharger')
    await p.waitForTimeout(100); refusAttendu = false
    await p.evaluate(() => { PF.version = window.__v })
    await p.locator('dialog .m-b', { hasText: 'Annuler' }).click()
    await p.evaluate(() => { Marbre.noyau.annuler() })
    await p.waitForTimeout(250)
    ok(!(await etat()).sale, 'la retouche annulée, il n’y a de nouveau rien à publier')
  })

  const publier = async () => {
    await p.locator('.m-barre .m-b--premier', { hasText: 'Publier' }).click()
    await p.locator('dialog .m-b--premier', { hasText: 'Publier l’épreuve' }).click()
    await p.locator('dialog').waitFor({ state: 'detached', timeout: 15000 }); await p.waitForTimeout(250)
  }
  /* Une page supprimée doit quitter le dépôt à la publication suivante, même si le site servi est en retard sur lui
     (ici il l'est toujours : le serveur d'essai sert le disque, où la page « Lectures » n'a jamais existé). */
  await essai('supprimer une page publiée', async () => {
    ok(gh.fichiers().includes('portfolio/lectures/index.html'), 'la page créée plus haut est dans le dépôt')
    await p.evaluate(() => { const l = Marbre.noyau.etat.site.pages.find((x) => x.adresse === 'lectures'); Marbre.noyau.page.supprimer(l.id) }); await p.waitForTimeout(300)
    await publier()
    ok(!gh.fichiers().includes('portfolio/lectures/index.html') && !/lectures/.test(gh.texte('portfolio/moteur/pages.json')), 'supprimée puis publiée, la page quitte le dépôt (la liste des pages est lue dans le dépôt, pas sur le site servi)')
    ok(gh.fichiers().includes('portfolio/index.html') && gh.fichiers().includes('portfolio/404.html'), 'l’accueil et la page introuvable, eux, ne sont jamais retirés')
  })

  /* Deux images importées l'une après l'autre au même endroit : seule la seconde part à la publication. La première
     doit rester en attente — « annuler » peut la rappeler dans le contenu, et il lui faudra son fichier. */
  await essai('image remplacée avant de publier, puis rappelée par « annuler »', async () => {
    const image = (nom, couleur) => p.evaluate(async ([n, c]) => { const k = document.createElement('canvas'); k.width = 1200; k.height = 800; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1200, 800); x.fillStyle = '#fff'; x.fillRect(100, 100, 300, 200); const b = await new Promise((r) => k.toBlob(r, 'image/png')); return { name: n, mimeType: 'image/png', buffer: Array.from(new Uint8Array(await b.arrayBuffer())) } }, [nom, couleur])
    const remplacer = async (nom, couleur) => {
      const fichier = await image(nom, couleur), choix = p.waitForEvent('filechooser')
      await p.locator('.m-ligne', { hasText: 'Image de couverture' }).locator('.m-b', { hasText: 'Remplacer' }).click()
      await (await choix).setFiles({ name: fichier.name, mimeType: fichier.mimeType, buffer: Buffer.from(fichier.buffer) })
      await p.waitForFunction((n) => (Marbre.noyau.lire('projet:j_contrechamp.couverture').src || '').includes(n), nom.replace('.png', ''), { timeout: 8000 }); await p.waitForTimeout(300)
    }
    await p.evaluate(() => Marbre.noyau.aller('projets/contre-champ')); await p.waitForTimeout(350)
    await p.locator('.m-onglet', { hasText: 'Projets' }).click(); await p.waitForTimeout(200)
    await remplacer('premiere.png', '#1f6feb'); await remplacer('seconde.png', '#2da44e')
    await publier()
    const enAttente = await p.evaluate(() => Object.keys(Marbre.noyau.etat.medias))
    ok(gh.fichiers().some((f) => /medias\/seconde-/.test(f)) && !gh.fichiers().some((f) => /medias\/premiere-/.test(f)) && enAttente.some((c) => /premiere-/.test(c)) && !enAttente.some((c) => /seconde-/.test(c)),
      'seule l’image citée part au dépôt ; l’autre reste en attente dans l’éditeur', enAttente.join(' '))
    ok(!(await etat()).sale, 'et il n’y a plus rien à publier')
    await p.evaluate(() => { Marbre.noyau.annuler() }); await p.waitForTimeout(300)
    const rappelee = (await lire('projet:j_contrechamp.couverture')).src
    await publier()
    ok(/premiere-/.test(rappelee) && gh.fichiers().includes('portfolio/' + rappelee) && gh.texte('portfolio/contenu.js').includes(rappelee), '« annuler » rappelle la première image : republiée, son fichier part avec elle (plus d’image cassée en ligne)', rappelee)
  })

  /* la légende d'une image, corrigée dans le panneau : sans perdre sa mise en forme, et sans écrire de HTML brut */
  await essai('légendes dans le panneau', async () => {
    await p.evaluate(() => { Marbre.noyau.aller('projets/contre-champ'); Marbre.noyau.ecrire('bloc:b_cc_etude.images.1.legende', '<i>Contre-champ</i>, couverture &amp; dos'); Marbre.noyau.selectionner('b_cc_etude'); Marbre.app.ouvrir('blocs') }); await p.waitForTimeout(400)
    const legendes = p.locator('.m-images input[placeholder="Légende"]')
    ok(await legendes.count() === 2 && await legendes.nth(1).isDisabled() && !(await legendes.nth(0).isDisabled()) && (await legendes.nth(1).inputValue()) === 'Contre-champ, couverture & dos', 'une légende mise en forme ne se retape pas dans le panneau (elle y perdrait son italique)')
    await legendes.nth(0).fill('Mesure : a < b & c'); await p.waitForTimeout(250)
    ok((await lire('bloc:b_cc_etude.images.0.legende')) === 'Mesure : a &lt; b &amp; c' && (await lire('bloc:b_cc_etude.images.1.legende')) === '<i>Contre-champ</i>, couverture &amp; dos', 'une légende sans mise en forme s’y corrige, et « < » y reste du texte', JSON.stringify(await lire('bloc:b_cc_etude.images.0.legende')))
    await p.evaluate(() => { Marbre.noyau.annuler(); Marbre.noyau.annuler() }); await p.waitForTimeout(300)
    ok(!(await etat()).sale, 'les deux retouches annulées, rien à publier')
  })

  await essai('conflit', async () => {
    gh.pousserAilleurs({ 'portfolio/contenu.js': gh.texte('portfolio/contenu.js').replace(/"epreuve": \d+/, '"epreuve": 77') }, 'Publié depuis un autre poste')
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
