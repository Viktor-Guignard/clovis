/* Sert le dépôt en local comme le fait GitHub Pages — pour essayer le site et
   l'éditeur avant de publier.

     node portfolio/outils/servir.mjs [port]     → http://localhost:8765/clovis/portfolio/
     node portfolio/outils/servir.mjs 8765 --domaine   → le portfolio à la racine, comme sur son nom de domaine

   Comme GitHub Pages : un dossier sans barre finale est redirigé, un dossier
   sert son index.html, une adresse inconnue rend 404.html avec le code 404, et
   tout part avec « Cache-Control: max-age=600 ». */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.webm': 'video/webm', '.md': 'text/markdown; charset=utf-8',
}

/* options : { racine (dossier servi), prefixe ('/clovis/' ou '/'), port, cache (true) } */
export function creerServeur(options = {}) {
  const racine = path.resolve(options.racine)
  const prefixe = ('/' + String(options.prefixe || '/').replace(/^\/+|\/+$/g, '') + '/').replace(/^\/\/$/, '/')
  const journal = []

  const serveur = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    let chemin
    try { chemin = decodeURIComponent(url.pathname) } catch { chemin = url.pathname }
    const envoyer = (statut, fichier, entetes = {}) => {
      journal.push({ statut, chemin })
      if (!fichier) { res.writeHead(statut, { 'Content-Type': 'text/plain; charset=utf-8', ...entetes }); return res.end(statut === 404 ? 'Not Found' : '') }
      const type = TYPES[path.extname(fichier).toLowerCase()] || 'application/octet-stream'
      res.writeHead(statut, { 'Content-Type': type, 'Cache-Control': options.cache === false ? 'no-store' : 'max-age=600', ...entetes })
      if (req.method === 'HEAD') return res.end()
      fs.createReadStream(fichier).pipe(res)
    }
    if (!chemin.startsWith(prefixe)) {
      if (chemin + '/' === prefixe) { res.writeHead(301, { Location: prefixe }); return res.end() }
      return envoyer(404, null)
    }
    const relatif = chemin.slice(prefixe.length)
    const cible = path.join(racine, relatif)
    if (!cible.startsWith(racine)) return envoyer(404, null)          // pas de sortie du dossier servi
    let stat = null
    try { stat = fs.statSync(cible) } catch { /* absent */ }
    if (stat && stat.isDirectory()) {
      if (!chemin.endsWith('/')) { res.writeHead(301, { Location: chemin + '/' + url.search }); journal.push({ statut: 301, chemin }); return res.end() }
      const index = path.join(cible, 'index.html')
      if (fs.existsSync(index)) return envoyer(200, index)
      stat = null
    }
    if (stat && stat.isFile()) return envoyer(200, cible)
    const perdu = path.join(racine, '404.html')
    return fs.existsSync(perdu) ? envoyer(404, perdu) : envoyer(404, null)
  })

  return {
    journal,
    ecouter(port = 0) {
      return new Promise((resolve) => serveur.listen(port, '127.0.0.1', () => resolve({ port: serveur.address().port, url: `http://127.0.0.1:${serveur.address().port}${prefixe}` })))
    },
    fermer() { return new Promise((resolve) => serveur.close(resolve)) },
  }
}

/* lancé seul (et non importé) — comparaison qui tient aussi quand le chemin porte un espace, un accent ou un lien */
const LANCE_SEUL = (() => { try { return import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href } catch { return false } })()
if (LANCE_SEUL) {
  const ici = path.dirname(fileURLToPath(import.meta.url))
  const domaine = process.argv.includes('--domaine')
  const port = Number(process.argv.find((a) => /^\d+$/.test(a)) || 8765)
  const s = creerServeur(domaine
    ? { racine: path.join(ici, '..'), prefixe: '/' }
    : { racine: path.join(ici, '..', '..'), prefixe: '/clovis/' })
  const { url } = await s.ecouter(port)
  console.log(domaine ? `Portfolio (comme sur son domaine) : ${url}` : `Portfolio : ${url}portfolio/\nÉditeur   : ${url}portfolio/editeur.html`)
}
