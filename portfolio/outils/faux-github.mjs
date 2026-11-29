/* Faux GitHub — pour les essais.
   Un serveur local qui répond comme l'API de GitHub sur les routes dont Marbre
   se sert (dépôt, références, commits, arbres, blobs, contenus, historique).
   Tout vit en mémoire. Il est volontairement aussi strict que le vrai :
   - les GET portent « Cache-Control: max-age=60 », comme chez GitHub — un
     client qui oublierait cache:'no-store' relirait une tête périmée ;
   - déplacer une branche ailleurs qu'en avance rapide est refusé (422) ;
   - supprimer dans un arbre un chemin qui n'existe pas est refusé (422).

   import { creerFauxGitHub } from './faux-github.mjs'
   const gh = await creerFauxGitHub({ depot: 'Moi/site', fichiers: { 'a.txt': 'bonjour' } })
   …  gh.url  gh.lire('a.txt')  gh.tete()  gh.journal  await gh.fermer()            */
import http from 'node:http'
import crypto from 'node:crypto'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'

const sha1 = (...morceaux) => {
  const h = crypto.createHash('sha1')
  for (const m of morceaux) h.update(m)
  return h.digest('hex')
}
/* La vraie empreinte git d'un blob : le client la calcule aussi de son côté. */
export const empreinteBlob = (tampon) => sha1(`blob ${tampon.length}\0`, tampon)

export async function creerFauxGitHub(options = {}) {
  const depot = options.depot || 'Essai/portfolio'
  const brancheInitiale = options.branche || 'main'
  const jeton = options.jeton === undefined ? 'jeton-d-essai' : options.jeton
  const lectureSeule = !!options.lectureSeule            // le jeton voit mais ne peut pas écrire

  const blobs = new Map()      // sha → Buffer
  const arbres = new Map()     // sha → Map(chemin → sha de blob)
  const commits = new Map()    // sha → { arbre, parents, message, date }
  const refs = new Map()       // 'heads/main' → sha de commit
  const journal = []           // toutes les requêtes reçues : { methode, route, statut }
  const pannes = []            // [{ methode, motif:RegExp, statut, message, fois }]
  let horloge = Date.parse(options.depart || '2026-11-28T12:00:00Z')

  const mettreBlob = (tampon) => { const s = empreinteBlob(tampon); blobs.set(s, tampon); return s }
  const mettreArbre = (plan) => {
    const lignes = [...plan.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([c, s]) => `${c}\0${s}`).join('\n')
    const s = sha1('tree\0', lignes)
    arbres.set(s, new Map(plan))
    return s
  }
  const mettreCommit = (arbre, parents, message) => {
    horloge += 60000
    const date = new Date(horloge).toISOString()
    const s = sha1('commit\0', arbre, parents.join(','), message, date)
    commits.set(s, { arbre, parents, message, date })
    return s
  }

  /* état initial */
  {
    const plan = new Map()
    for (const [chemin, contenu] of Object.entries(options.fichiers || {})) {
      plan.set(chemin, mettreBlob(Buffer.isBuffer(contenu) ? contenu : Buffer.from(String(contenu), 'utf8')))
    }
    refs.set('heads/' + brancheInitiale, mettreCommit(mettreArbre(plan), [], 'État initial'))
  }

  const ancetres = (sha) => {
    const vus = new Set(), pile = [sha]
    while (pile.length) {
      const s = pile.pop()
      if (!s || vus.has(s)) continue
      vus.add(s)
      const c = commits.get(s)
      if (c) pile.push(...c.parents)
    }
    return vus
  }

  const repondre = (res, statut, corps, entetes = {}) => {
    const texte = typeof corps === 'string' ? corps : JSON.stringify(corps)
    res.writeHead(statut, {
      'Content-Type': typeof corps === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, X-GitHub-Api-Version',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
      ...entetes,
    })
    res.end(texte)
  }
  const erreur = (res, statut, message) => repondre(res, statut, { message, documentation_url: 'https://docs.github.com/rest' })

  const lireCorps = (req) => new Promise((resolve) => {
    const morceaux = []
    req.on('data', (m) => morceaux.push(m))
    req.on('end', () => {
      const brut = Buffer.concat(morceaux).toString('utf8')
      try { resolve(brut ? JSON.parse(brut) : {}) } catch { resolve(null) }
    })
  })

  const serveur = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x')
    const route = decodeURIComponent(url.pathname)
    const note = { methode: req.method, route: route + url.search, statut: 0 }
    journal.push(note)
    const fin = (statut, corps, entetes) => { note.statut = statut; repondre(res, statut, corps, entetes) }
    const echec = (statut, message) => { note.statut = statut; erreur(res, statut, message) }

    if (req.method === 'OPTIONS') return fin(204, '')

    /* pannes provoquées par les essais */
    const panne = pannes.find((p) => p.fois > 0 && p.methode === req.method && p.motif.test(route))
    if (panne) { panne.fois--; return echec(panne.statut, panne.message || 'Panne provoquée') }

    const prefixe = `/repos/${depot}`
    if (!route.toLowerCase().startsWith(prefixe.toLowerCase())) return echec(404, 'Not Found')
    const reste = route.slice(prefixe.length).replace(/^\//, '')

    const auth = req.headers.authorization || ''
    const authentifie = jeton === null || auth === 'Bearer ' + jeton
    if (auth && !authentifie) return echec(401, 'Bad credentials')
    const ecriture = req.method !== 'GET'
    if (ecriture && !authentifie) return echec(401, 'Requires authentication')
    if (ecriture && lectureSeule) return echec(403, 'Resource not accessible by personal access token')

    const cache = req.method === 'GET' ? { 'Cache-Control': 'private, max-age=60, s-maxage=60' } : {}

    /* le dépôt */
    if (req.method === 'GET' && reste === '') {
      return fin(200, {
        full_name: depot, private: false, default_branch: brancheInitiale,
        permissions: { admin: false, maintain: false, push: authentifie && !lectureSeule, pull: true },
      }, cache)
    }

    /* une référence */
    let m = reste.match(/^git\/ref\/(.+)$/)
    if (req.method === 'GET' && m) {
      const sha = refs.get(m[1])
      if (!sha) return echec(404, 'Not Found')
      return fin(200, { ref: 'refs/' + m[1], object: { type: 'commit', sha } }, cache)
    }
    m = reste.match(/^git\/refs\/(.+)$/)
    if (req.method === 'PATCH' && m) {
      const corps = await lireCorps(req)
      if (!corps || !corps.sha) return echec(422, 'Invalid request')
      const actuel = refs.get(m[1])
      if (!actuel) return echec(422, 'Reference does not exist')
      if (!commits.has(corps.sha)) return echec(422, 'Object does not exist')
      if (!corps.force && !ancetres(corps.sha).has(actuel)) return echec(422, 'Update is not a fast forward')
      refs.set(m[1], corps.sha)
      return fin(200, { ref: 'refs/' + m[1], object: { type: 'commit', sha: corps.sha } })
    }

    /* un commit */
    m = reste.match(/^git\/commits\/([0-9a-f]{40})$/)
    if (req.method === 'GET' && m) {
      const c = commits.get(m[1])
      if (!c) return echec(404, 'Not Found')
      return fin(200, { sha: m[1], tree: { sha: c.arbre }, message: c.message, parents: c.parents.map((sha) => ({ sha })), author: { date: c.date, name: 'Essai' }, committer: { date: c.date, name: 'Essai' } }, cache)
    }
    if (req.method === 'POST' && reste === 'git/commits') {
      const corps = await lireCorps(req)
      if (!corps || !arbres.has(corps.tree)) return echec(422, 'Tree SHA is not a tree object')
      const parents = corps.parents || []
      if (parents.some((p) => !commits.has(p))) return echec(422, 'Parent SHA does not exist or is not a commit object')
      const sha = mettreCommit(corps.tree, parents, String(corps.message || ''))
      return fin(201, { sha, tree: { sha: corps.tree } })
    }

    /* un arbre */
    m = reste.match(/^git\/trees\/([0-9a-f]{40})$/)
    if (req.method === 'GET' && m) {
      const plan = arbres.get(m[1])
      if (!plan) return echec(404, 'Not Found')
      const tree = [...plan.entries()].map(([path, sha]) => ({ path, mode: '100644', type: 'blob', sha, size: blobs.get(sha).length }))
      return fin(200, { sha: m[1], tree, truncated: false }, cache)
    }
    if (req.method === 'POST' && reste === 'git/trees') {
      const corps = await lireCorps(req)
      if (!corps || !Array.isArray(corps.tree)) return echec(422, 'Invalid tree info')
      let plan = new Map()
      if (corps.base_tree) {
        if (!arbres.has(corps.base_tree)) return echec(422, 'base_tree is not a valid tree oid')
        plan = new Map(arbres.get(corps.base_tree))
      }
      for (const e of corps.tree) {
        if (!e || typeof e.path !== 'string' || !e.path || e.path.startsWith('/')) return echec(422, 'tree.path contains a malformed path component')
        if (e.sha === null) {
          if (!plan.has(e.path)) return echec(422, 'GitRPC::BadObjectState')
          plan.delete(e.path)
        } else if (typeof e.content === 'string') {
          plan.set(e.path, mettreBlob(Buffer.from(e.content, 'utf8')))
        } else if (typeof e.sha === 'string') {
          if (!blobs.has(e.sha)) return echec(422, 'tree.sha ' + e.sha + ' is not a valid blob')
          plan.set(e.path, e.sha)
        } else return echec(422, 'Must supply either tree.sha or tree.content')
      }
      return fin(201, { sha: mettreArbre(plan) })
    }

    /* un blob */
    if (req.method === 'POST' && reste === 'git/blobs') {
      const corps = await lireCorps(req)
      if (!corps || typeof corps.content !== 'string') return echec(422, 'Invalid request')
      const tampon = corps.encoding === 'base64' ? Buffer.from(corps.content, 'base64') : Buffer.from(corps.content, 'utf8')
      return fin(201, { sha: mettreBlob(tampon) })
    }

    /* le contenu d'un fichier */
    m = reste.match(/^contents\/(.+)$/)
    if (req.method === 'GET' && m) {
      const ref = url.searchParams.get('ref') || brancheInitiale
      const sha = commits.has(ref) ? ref : refs.get('heads/' + ref)
      if (!sha) return echec(404, 'No commit found for the ref ' + ref)
      const blob = arbres.get(commits.get(sha).arbre).get(m[1])
      if (!blob) return echec(404, 'Not Found')
      const tampon = blobs.get(blob)
      if ((req.headers.accept || '').includes('raw')) return fin(200, tampon.toString('utf8'), cache)
      /* comme le vrai : au-delà de 1 Mo, le contenu est omis */
      const gros = tampon.length > 1024 * 1024
      return fin(200, { path: m[1], sha: blob, size: tampon.length, encoding: gros ? 'none' : 'base64', content: gros ? '' : tampon.toString('base64') }, cache)
    }

    /* l'historique d'un fichier */
    if (req.method === 'GET' && reste === 'commits') {
      const chemin = url.searchParams.get('path') || ''
      const ref = url.searchParams.get('sha') || brancheInitiale
      const combien = Number(url.searchParams.get('per_page') || 30)
      let sha = commits.has(ref) ? ref : refs.get('heads/' + ref)
      if (!sha) return echec(404, 'Not Found')
      const liste = []
      while (sha && liste.length < combien) {
        const c = commits.get(sha)
        const parent = c.parents[0]
        const ici = arbres.get(c.arbre).get(chemin)
        const avant = parent ? arbres.get(commits.get(parent).arbre).get(chemin) : undefined
        if (!chemin || ici !== avant) liste.push({ sha, commit: { message: c.message, author: { name: 'Essai', date: c.date }, committer: { name: 'Essai', date: c.date } } })
        sha = parent
      }
      return fin(200, liste, cache)
    }

    return echec(404, 'Not Found')
  })

  await new Promise((resolve) => serveur.listen(options.port || 0, '127.0.0.1', resolve))
  const port = serveur.address().port

  const tete = (branche = brancheInitiale) => refs.get('heads/' + branche)
  const plan = (sha = tete()) => arbres.get(commits.get(sha).arbre)

  return {
    url: `http://127.0.0.1:${port}`,
    port, depot, jeton, journal,
    tete,
    /* le contenu d'un fichier à la tête (Buffer), ou null */
    lire(chemin, sha) { const b = plan(sha).get(chemin); return b ? blobs.get(b) : null },
    texte(chemin, sha) { const t = this.lire(chemin, sha); return t ? t.toString('utf8') : null },
    fichiers(sha) { return [...plan(sha).keys()].sort() },
    commit(sha = tete()) { return { sha, ...commits.get(sha) } },
    nombreDeCommits() { return ancetres(tete()).size },
    /* quelqu'un d'autre publie pendant qu'on travaille */
    pousserAilleurs(fichiers, message = 'Publié depuis un autre poste') {
      const p = new Map(plan())
      for (const [chemin, contenu] of Object.entries(fichiers)) {
        if (contenu === null) p.delete(chemin)
        else p.set(chemin, mettreBlob(Buffer.isBuffer(contenu) ? contenu : Buffer.from(String(contenu), 'utf8')))
      }
      const sha = mettreCommit(mettreArbre(p), [tete()], message)
      refs.set('heads/' + brancheInitiale, sha)
      return sha
    },
    /* la prochaine requête qui correspond échouera */
    provoquer(methode, motif, statut, message, fois = 1) { pannes.push({ methode, motif, statut, message, fois }) },
    fermer() { return new Promise((resolve) => serveur.close(resolve)) },
  }
}

/* Lancé seul : un faux GitHub sur le port demandé, pour essayer l'éditeur à la main. */
const LANCE_SEUL = (() => { try { return import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href } catch { return false } })()
if (LANCE_SEUL) {
  const port = Number(process.argv[2] || 8799)
  const gh = await creerFauxGitHub({ port, depot: process.argv[3] || 'Essai/portfolio' })
  console.log(`Faux GitHub : ${gh.url}  (dépôt ${gh.depot}, jeton « ${gh.jeton} »)`)
}
