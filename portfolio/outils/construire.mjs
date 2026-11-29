/* Fabrique les pages du portfolio à partir de contenu.js.

     node portfolio/outils/construire.mjs            écrit les pages
     node portfolio/outils/construire.mjs --verifier n'écrit rien ; sort en erreur si le disque n'est pas à jour

   À lancer après toute modification faite à la main dans contenu.js ou dans
   le moteur. (L'éditeur Marbre, lui, fabrique les pages tout seul au moment de
   publier, avec exactement le même code : moteur/rendu.js.)

   Aucune dépendance : le rendu est chargé dans un bac à sable Node. */
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
/* Ce fichier est-il le programme lancé ? On compare deux adresses fabriquées de la même façon : comparer à la main
   « file:// » + le chemin échouait dès que le dossier portait un espace ou un accent (« BTS Édition »), ou passait
   par un lien — et le script ne faisait alors RIEN, sans un mot : on croyait avoir reconstruit. */
const LANCE_SEUL = (() => { try { return import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href } catch { return false } })()
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8')

/* Charge contenu.js et rendu.js comme le ferait un navigateur. */
export function charger(racine = RACINE) {
  const bac = { window: {}, console }
  bac.globalThis = bac
  vm.createContext(bac)
  vm.runInContext(fs.readFileSync(path.join(racine, 'moteur/rendu.js'), 'utf8'), bac, { filename: 'rendu.js' })
  vm.runInContext(fs.readFileSync(path.join(racine, 'contenu.js'), 'utf8'), bac, { filename: 'contenu.js' })
  const PF = bac.PF
  const site = bac.window.PORTFOLIO
  if (!PF) throw new Error('moteur/rendu.js n\'a pas défini PF')
  if (!site) throw new Error('contenu.js n\'a pas défini window.PORTFOLIO')
  return { PF, site }
}

export function fabriquer(racine = RACINE) {
  const { PF, site } = charger(racine)
  /* L'empreinte inscrite dans les pages est celle du contenu tel qu'il est
     écrit dans contenu.js : on la calcule AVANT de normaliser. */
  const brut = JSON.parse(JSON.stringify(site))
  const gabarit = fs.readFileSync(path.join(racine, 'moteur/gabarit.html'), 'utf8')
  PF.normaliser(site)
  const fichiers = PF.construire(site, gabarit, {})
  const empreinte = PF.empreinte(brut)
  const normalisee = PF.empreinte(site)
  /* contenu.js non normalisé (écrit à la main) : les pages portent l'empreinte du fichier réel */
  if (empreinte !== normalisee) {
    for (const f of fichiers) if (f.chemin.endsWith('.html')) f.contenu = f.contenu.split(normalisee).join(empreinte)
  }
  return { PF, site, fichiers }
}

if (LANCE_SEUL) {
  const verifier = process.argv.includes('--verifier')
  const { site, fichiers } = fabriquer()
  let anciens = []
  try { anciens = JSON.parse(lire('moteur/pages.json')) } catch { /* première fabrication */ }
  const nouveaux = new Set(fichiers.map((f) => f.chemin))
  const perimes = anciens.filter((f) => !nouveaux.has(f) && /^(?!\.\.)[\w./-]+$/.test(f))

  let ecrits = 0, differents = []
  for (const f of fichiers) {
    const cible = path.join(RACINE, f.chemin)
    let actuel = null
    try { actuel = fs.readFileSync(cible, 'utf8') } catch { /* nouveau */ }
    if (actuel === f.contenu) continue
    differents.push(f.chemin)
    if (verifier) continue
    fs.mkdirSync(path.dirname(cible), { recursive: true })
    fs.writeFileSync(cible, f.contenu)
    ecrits++
  }
  if (verifier) {
    if (differents.length || perimes.length) {
      console.error('Le disque n\'est pas à jour :\n' + [...differents.map((f) => '  à refaire  ' + f), ...perimes.map((f) => '  périmé     ' + f)].join('\n'))
      console.error('\nLance : node portfolio/outils/construire.mjs')
      process.exit(1)
    }
    console.log(`À jour : ${fichiers.length} fichiers.`)
    process.exit(0)
  }
  for (const f of perimes) {
    const cible = path.join(RACINE, f)
    try {
      fs.unlinkSync(cible)
      /* le dossier d'une page supprimée, s'il est vide */
      let d = path.dirname(cible)
      while (d !== RACINE && fs.readdirSync(d).length === 0) { fs.rmdirSync(d); d = path.dirname(d) }
    } catch { /* déjà parti */ }
  }
  const pages = fichiers.filter((f) => f.chemin.endsWith('.html')).length
  console.log(`${pages} pages fabriquées (${ecrits} fichier(s) écrit(s), ${perimes.length} retiré(s)) — épreuve nº ${site.meta.epreuve}, ${site.projets.length} projet(s).`)
}
