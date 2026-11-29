/* L'image d'aperçu de partage (medias/partage.jpg) : le haut de la page d'accueil, 1200 × 630,
   en JPEG — le format que tous les réseaux lisent. À relancer si le nom ou l'apparence changent :

     node portfolio/outils/partage.mjs */
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { creerServeur } from './servir.mjs'
const { chromium } = createRequire(import.meta.url)('playwright')
const PORTFOLIO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const serveur = creerServeur({ racine: path.join(PORTFOLIO, '..'), prefixe: '/clovis/', cache: false })
const { url } = await serveur.ecouter(0)
const nav = await chromium.launch()
const p = await nav.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
await p.goto(url + 'portfolio/?fige=1'); await p.waitForTimeout(900)
await p.addStyleTag({ content: '.pf-gamme, .pf-curseur, .pf-folio-courant, .pf-negatif-bouton, .pf-epreuve, .pf-page > .pf-bloc:not(:first-child), .pf-pied { display: none !important }' })
// rien de daté ni de provisoire sur la carte : le nom, et la signature du site à la place du texte d'accueil (que Clovis doit réécrire)
await p.evaluate(() => { const s = document.querySelector('.pf-signature'); if (s) s.textContent = (window.PORTFOLIO.site.signature || '') })
await p.waitForTimeout(200)
await p.screenshot({ path: path.join(PORTFOLIO, 'medias', 'partage.jpg'), type: 'jpeg', quality: 88 })
console.log('medias/partage.jpg refaite')
await nav.close(); await serveur.fermer()
