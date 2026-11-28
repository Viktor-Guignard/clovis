/* Essais du module de publication (marbre/depot.js) contre le faux GitHub.
   node portfolio/outils/essai-depot.mjs                                        */
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'
import { creerFauxGitHub, empreinteBlob } from './faux-github.mjs'

const ici = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)
const { Depot, ecrireContenu, lireContenu, diagnostic, empreinteGit, versBase64, depuisBase64, versOctets } =
  require(path.join(ici, '..', 'marbre', 'depot.js'))

let reussis = 0
const echecs = []
async function essai(nom, fn) {
  try { await fn(); reussis++; console.log('  ✓ ' + nom) }
  catch (e) { echecs.push(nom); console.log('  ✗ ' + nom + '\n      ' + String(e && e.stack || e).split('\n').slice(0, 4).join('\n      ')) }
}
const refuse = async (promesse) => { try { await promesse } catch (e) { return e } throw new Error('aurait dû échouer') }

const gh = await creerFauxGitHub({
  depot: 'Essai/site',
  fichiers: {
    'README.md': '# dépôt',
    'portfolio/contenu.js': ecrireContenu({ format: 1, site: { titre: 'Avant' } }),
    'portfolio/index.html': '<!doctype html><title>avant</title>',
    'portfolio/projets/ancien/index.html': 'ancienne page',
    'portfolio/medias/a.jpg': Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]),
  },
})
const cfg = { depot: 'Essai/site', branche: 'main', dossier: 'portfolio', jeton: gh.jeton, api: gh.url }
const depot = new Depot(cfg)

console.log('\nOutils')
await essai('empreinte git identique à celle du serveur (texte accentué et binaire)', async () => {
  const t = Buffer.from('Éditer « à la main » — œuvre\n', 'utf8')
  assert.equal(await empreinteGit(new Uint8Array(t)), empreinteBlob(t))
  const b = Buffer.from(Array.from({ length: 70000 }, (_, i) => i % 256))
  assert.equal(await empreinteGit(new Uint8Array(b)), empreinteBlob(b))
})
await essai('base64 aller-retour sur 200 Ko d\'octets quelconques', async () => {
  const o = new Uint8Array(200000).map((_, i) => (i * 31 + 7) % 256)
  assert.deepEqual(Array.from(depuisBase64(versBase64(o)).slice(0, 500)), Array.from(o.slice(0, 500)))
  assert.equal(versBase64(o), Buffer.from(o).toString('base64'))
})
await essai('le fichier de contenu se relit, et échappe les chevrons', async () => {
  const site = { format: 1, site: { titre: 'Clovis </script><b>' }, texte: 'ligne suivante' }
  const texte = ecrireContenu(site)
  assert.ok(!texte.includes('</script>'), 'une balise de fermeture est restée en clair')
  assert.ok(texte.startsWith('/* Portfolio'))
  assert.deepEqual(lireContenu(texte), site)
  assert.equal(lireContenu('n\'importe quoi'), null)
  assert.equal(lireContenu('window.PORTFOLIO = [1,2];'), null)
})

console.log('\nLecture')
await essai('vérifier : le jeton voit le dépôt et peut écrire', async () => {
  const v = await depot.verifier()
  assert.equal(v.ok, true); assert.equal(v.ecriture, true); assert.equal(v.brancheParDefaut, 'main')
})
await essai('tête, commit, arbre', async () => {
  const sha = await depot.tete()
  assert.equal(sha, gh.tete())
  const c = await depot.commit(sha)
  const plan = await depot.arbre(c.arbre)
  assert.ok(plan['portfolio/contenu.js'] && plan['README.md'])
})
await essai('lireTexte rend le contenu, et null pour un fichier absent', async () => {
  assert.deepEqual(lireContenu(await depot.lireTexte('contenu.js')).site, { titre: 'Avant' })
  assert.equal(await depot.lireTexte('nexiste/pas.js'), null)
})
await essai('lister ne rend que le dossier demandé, en chemins relatifs au site', async () => {
  const l = await depot.lister('medias')
  assert.deepEqual(l.map((f) => f.chemin), ['medias/a.jpg'])
  const tout = await depot.lister('')
  assert.ok(tout.every((f) => !f.chemin.startsWith('portfolio/')))
  assert.ok(!tout.some((f) => f.chemin === 'README.md'), 'un fichier hors du site a été listé')
})

console.log('\nPublication')
const image = new Uint8Array(150000).map((_, i) => (i * 7) % 251)
let premier
await essai('un seul commit pour textes, binaire et suppression', async () => {
  const avant = gh.nombreDeCommits()
  const etapes = []
  premier = await depot.publier({
    message: 'Portfolio : épreuve nº 2 — via Marbre',
    attendu: gh.tete(),
    progres: (p) => etapes.push(p.etape),
    fichiers: [
      { chemin: 'contenu.js', texte: ecrireContenu({ format: 1, site: { titre: 'Après — é « ù »' } }) },
      { chemin: 'index.html', texte: '<!doctype html><title>après</title>' },
      { chemin: 'projets/nouveau/index.html', texte: 'x'.repeat(80000) },   // gros texte : passe par un blob
      { chemin: 'medias/grande image.webp', octets: image },
      { chemin: 'projets/ancien/index.html', supprimer: true },
      { chemin: 'projets/jamais-existe/index.html', supprimer: true },      // absent : ne doit pas faire échouer
    ],
  })
  assert.equal(gh.nombreDeCommits(), avant + 1)
  assert.equal(gh.tete(), premier.sha)
  assert.equal(gh.commit().message, 'Portfolio : épreuve nº 2 — via Marbre')
  assert.equal(lireContenu(gh.texte('portfolio/contenu.js')).site.titre, 'Après — é « ù »')
  assert.equal(gh.texte('portfolio/projets/nouveau/index.html').length, 80000)
  assert.deepEqual(Array.from(gh.lire('portfolio/medias/grande image.webp').subarray(0, 50)), Array.from(image.subarray(0, 50)))
  assert.equal(gh.lire('portfolio/medias/grande image.webp').length, image.length)
  assert.equal(gh.lire('portfolio/projets/ancien/index.html'), null)
  assert.equal(gh.texte('README.md'), '# dépôt', 'un fichier hors du site a été touché')
  assert.ok(gh.lire('portfolio/medias/a.jpg'), 'un fichier non mentionné a disparu')
  assert.deepEqual(premier.supprimes, ['portfolio/projets/ancien/index.html'])
  assert.equal(etapes[0], 'lecture'); assert.equal(etapes.at(-1), 'fini')
})
await essai('republier la même chose ne crée pas de commit', async () => {
  const avant = gh.nombreDeCommits()
  const r = await depot.publier({ fichiers: [
    { chemin: 'index.html', texte: '<!doctype html><title>après</title>' },
    { chemin: 'medias/grande image.webp', octets: image },
  ] })
  assert.equal(r.inchange, true)
  assert.equal(gh.nombreDeCommits(), avant)
})
await essai('seuls les fichiers réellement changés sont envoyés', async () => {
  const i0 = gh.journal.length
  const r = await depot.publier({ fichiers: [
    { chemin: 'index.html', texte: '<!doctype html><title>encore</title>' },
    { chemin: 'medias/grande image.webp', octets: image },                   // identique
    { chemin: 'projets/nouveau/index.html', texte: 'x'.repeat(80000) },      // identique
  ] })
  assert.deepEqual(r.ecrits, ['portfolio/index.html'])
  assert.equal(gh.journal.slice(i0).filter((j) => j.route.endsWith('/git/blobs')).length, 0, 'un blob inchangé a été renvoyé')
})
await essai('historique du fichier de contenu', async () => {
  const h = await depot.historique('contenu.js', 10)
  assert.equal(h.length, 2)
  assert.equal(h[0].message, 'Portfolio : épreuve nº 2 — via Marbre')
})

console.log('\nConflits et erreurs')
await essai('la branche a bougé depuis le départ → conflit, rien n\'est écrit', async () => {
  const depart = gh.tete()
  gh.pousserAilleurs({ 'portfolio/contenu.js': ecrireContenu({ format: 1, site: { titre: 'Publié par Claude' } }) })
  const avant = gh.nombreDeCommits()
  const e = await refuse(depot.publier({ attendu: depart, fichiers: [{ chemin: 'index.html', texte: 'écrasement' }] }))
  assert.equal(e.code, 'conflit'); assert.equal(e.tete, gh.tete())
  assert.equal(gh.nombreDeCommits(), avant)
  assert.notEqual(gh.texte('portfolio/index.html'), 'écrasement')
})
await essai('quelqu\'un pousse PENDANT la publication → conflit (avance rapide refusée)', async () => {
  const d2 = new Depot({ ...cfg, fetch: async (url, opt) => {
    if (opt.method === 'PATCH') gh.pousserAilleurs({ 'portfolio/autre.txt': 'entre-temps' })
    return fetch(url, opt)
  } })
  const e = await refuse(d2.publier({ fichiers: [{ chemin: 'index.html', texte: 'course perdue' }] }))
  assert.equal(e.code, 'conflit')
  assert.equal(gh.texte('portfolio/autre.txt'), 'entre-temps', 'le travail de l\'autre poste a été effacé')
  assert.notEqual(gh.texte('portfolio/index.html'), 'course perdue')
})
await essai('jeton refusé → 401 et un message qui dit quoi faire', async () => {
  const e = await refuse(new Depot({ ...cfg, jeton: 'mauvais' }).publier({ fichiers: [{ chemin: 'a.txt', texte: 'a' }] }))
  assert.equal(e.statut, 401)
  assert.match(diagnostic(e, cfg.depot), /Jeton refusé/)
})
await essai('jeton sans droit d\'écriture → 403 expliqué', async () => {
  const ro = await creerFauxGitHub({ depot: 'Essai/site', lectureSeule: true, fichiers: { 'portfolio/index.html': 'a' } })
  const d = new Depot({ ...cfg, api: ro.url, jeton: ro.jeton })
  assert.equal((await d.verifier()).ecriture, false)
  const e = await refuse(d.publier({ fichiers: [{ chemin: 'index.html', texte: 'b' }] }))
  assert.equal(e.statut, 403)
  assert.match(diagnostic(e, cfg.depot), /Contents → Read and write/)
  await ro.fermer()
})
await essai('sans jeton : publier refuse avant toute requête ; lire reste possible', async () => {
  const d = new Depot({ ...cfg, jeton: '' })
  const i0 = gh.journal.length
  const e = await refuse(d.publier({ fichiers: [{ chemin: 'a.txt', texte: 'a' }] }))
  assert.equal(e.code, 'config'); assert.equal(gh.journal.length, i0)
  assert.ok(await d.lireTexte('contenu.js'))
})
await essai('dépôt mal renseigné → erreur de configuration, pas de requête', async () => {
  const e = await refuse(new Depot({ ...cfg, depot: 'pas-un-depot' }).tete())
  assert.equal(e.code, 'config')
})
await essai('GitHub injoignable → code « reseau », message sans jargon', async () => {
  const e = await refuse(new Depot({ ...cfg, api: 'http://127.0.0.1:9' }).tete())
  assert.equal(e.code, 'reseau'); assert.equal(e.statut, 0)
  assert.match(diagnostic(e, cfg.depot), /vérifie ta connexion/)
})
await essai('une panne en cours de route ne déplace pas la branche', async () => {
  const avant = gh.tete()
  gh.provoquer('POST', /git\/trees$/, 500, 'Server Error')
  const e = await refuse(depot.publier({ fichiers: [{ chemin: 'index.html', texte: 'jamais publié' }] }))
  assert.equal(e.statut, 500); assert.equal(gh.tete(), avant)
})
await essai('toutes les lectures partent avec cache: no-store', async () => {
  const vus = []
  const d = new Depot({ ...cfg, fetch: async (url, opt) => { vus.push(opt.cache); return fetch(url, opt) } })
  await d.tete(); await d.lireTexte('contenu.js'); await d.historique('contenu.js', 3)
  assert.ok(vus.length >= 3 && vus.every((c) => c === 'no-store'))
})
await essai('branche au nom composé (claude/une-branche)', async () => {
  const g2 = await creerFauxGitHub({ depot: 'Essai/site', branche: 'claude/une-branche', fichiers: { 'index.html': 'a' } })
  const d = new Depot({ depot: 'Essai/site', branche: 'claude/une-branche', dossier: '', jeton: g2.jeton, api: g2.url })
  const r = await d.publier({ fichiers: [{ chemin: 'index.html', texte: 'b' }] })
  assert.equal(g2.tete('claude/une-branche'), r.sha)
  assert.equal(g2.texte('index.html'), 'b')
  await g2.fermer()
})

await gh.fermer()
console.log(`\n${reussis} réussis, ${echecs.length} en échec${echecs.length ? ' : ' + echecs.join(' · ') : ''}`)
process.exit(echecs.length ? 1 : 0)
