# Portfolio de Clovis Guignard — notes pour qui reprend le code

Site statique, **sans dépendance ni outil de construction**. Tout est dans `portfolio/` ; le reste du dépôt (un deck, à la racine) n'a rien à voir et ne se touche pas.

## Le principe

- **Une seule source : `contenu.js`** — `window.PORTFOLIO = <JSON strict>;`. On ne le régénère jamais : on le modifie en place (l'éditeur peut avoir publié entre-temps). `marbre/depot.js` sait le lire et l'écrire (`lireContenu`, `ecrireContenu`).
- **Un rendu pur, `moteur/rendu.js`** (global `PF`) : données → HTML. Le même code tourne dans Node (pré-rendu), dans le navigateur du visiteur (navigation sans rechargement) et dans l'éditeur (aperçu, publication).
- **Des pages pré-rendues**, avec de vraies adresses : `index.html`, `<adresse>/index.html`, `projets/<adresse>/index.html`, `dossier/index.html`, `404.html`. Elles portent l'empreinte du contenu (`data-tirage`) ; si elle ne correspond plus à `contenu.js`, la page se refait seule. (GitHub Pages ne sert que le `404.html` de la racine du site : celui-ci attend que le portfolio ait son propre dépôt.)
- **`moteur/site.js`** ajoute ce qu'un fichier statique ne sait pas faire (navigation, animations, 3D, visionneuse). Rien de ce qu'il fait n'est nécessaire pour lire le site.
- **Marbre** (`editeur.html`, `marbre/`) : l'éditeur. Aperçu = le vrai site dans une iframe (`?marbre=1`, pont `postMessage`, `moteur/edition.js`). Publication = un commit par l'API Git Data de GitHub.
  - L'aperçu se **redessine en entier** à chaque changement : `edition.js` retient le champ où l'on écrit et la place du curseur, et les remet après le rendu. Ne jamais déclencher un rendu « pour propager » pendant qu'on passe d'un champ à l'autre (le champ cliqué disparaissait, et Retour arrière supprimait le bloc).
  - Les pages et projets **masqués** ne sont pas fabriqués (`PF.routes(site)`), mais l'éditeur les ouvre quand même (`PF.routes(site, { masques: true })`, `PF.trouver(…, { masques: true })`, et `PF.rendre` en édition). L'accueil ne se masque jamais.
  - À la publication, seuls les médias **cités et réellement envoyés** quittent la file d'attente (`N.publie(sha, contenu, envoyes, reference)`) ; la liste des pages à retirer se lit dans le dépôt, pas sur le site servi.

## Conventions

- Scripts classiques dans des IIFE, style ES5, pour fonctionner aussi ouverts en `file://`. Identifiants en français sans accents ; commentaires en français, qui disent le pourquoi.
- Safari ne peut pas être essayé ici, mais son moteur oui : `outils/webkit.mjs` passe le site dans WebKitGTK (captures et mesures). **Toute retouche de la 3D se vérifie là** : une règle ajoutée à l'aveugle pour « durcir » Safari y a cassé le rendu, sans que Chromium ne bronche. S'en tenir aux API présentes dans **Safari 16.4 et plus**.
- Les composants CSS n'utilisent jamais `--papier` / `--encre` directement mais leurs relais `--c-papier` / `--c-encre` (un fond « encre » les inverse).
- Toute adresse émise est relative à la racine du site, sans barre initiale ; `<base>` est figée sur la racine absolue au démarrage.
- Après un changement du moteur : monter `PF.version` (`rendu.js`) — c'est le casse-cache des pages, et leur repère : chaque page porte le moteur qui l'a fabriquée (`data-moteur`) et se refait si ce n'est pas celui qui tourne. Marbre, lui, refuse de publier si le moteur en ligne n'est plus celui de son onglet (il demande de recharger). Après un changement de l'éditeur : monter `V` dans `editeur.html`.

## Ajouter une option

L'éditeur ne connaît aucun réglage en dur : il lit les **registres** du moteur (`PF.BLOCS`, `PF.PROJET`, `PF.PAGE`, `PF.SITE`, `PF.APPARENCE`, `PF.AUTOMATISMES`, `PF.MOUVEMENT`). Une option = un champ dans un registre (`cle`, `type`, `libelle`, `aide`, `si`) + sa valeur par défaut dans `normaliser` + son usage dans le rendu + son style. `marbre/champs.js` fabrique le contrôle d'après `type` (texte, long, riche, choix, bascule, nombre, couleur, image, images, liste, lien…).

## Les grands morceaux de `rendu.js`

- Registres et défauts, puis `normaliser` (complète sans rien jeter), `routes`, `folios`.
- Les blocs (`BLOCS.<type>.rendre`).
- **Le volume** (« LE VOLUME ») : les projets en 3D, en CSS 3D pur. `decrireVolume` calcule la géométrie (livre, cahier, dépliant) et découpe les images par repères en pour cent ; `style.css` pose les faces ; `site.js` (`armerVolume`) fait tourner, éclaire, tourne les pages. Entre `.pf-v-scene` et les faces, aucun élément ne doit porter `overflow`, `opacity`, `filter` ou `clip-path` : le navigateur aplatirait la 3D. Une face manquante (`complet: false`) bloque l'angle. Le dépliant a un mode lecture (un volet en grand) : pendant le mouvement on agrandit par `scale3d`, à l'arrivée c'est `--zoom` qui entre dans `--u`, pour que le navigateur redessine le volet net.
- **Le dossier** (« LE DOSSIER ») : `corpsDossier` compose le document à imprimer. Un projet y prend une feuille s'il est visible et que sa bascule `dossier` (« Dans le dossier à imprimer », vraie par défaut) est cochée ; ce tri ne se fait que là — pas dans `projetsVisibles` —, car le site, lui, garde le projet (page, carte, sommaire, folios). Mesures en `--mm` ; `@page` est écrit par `variables()`. `site.js` (`monterDossier`) donne à chaque image une copie JPEG à sa taille d'impression — sans cela le PDF de Chrome pèse dix fois plus.

## Vérifier, construire, publier

```bash
node portfolio/outils/construire.mjs            # refait les pages pré-rendues
node portfolio/outils/construire.mjs --verifier # dit si elles sont à jour
node portfolio/outils/essai-depot.mjs           # 21 essais de publication (faux GitHub)
node portfolio/outils/verifier.mjs              # 193 essais de bout en bout dans Chromium (site | editeur)
```

`outils/webkit.mjs <dossier> <largeur> <hauteur> <page[:action]>…` montre le site dans le moteur de Safari (il faut `apt-get install webkit2gtk-driver xvfb`). `outils/partage.mjs` refait l'image d'aperçu de partage (`medias/partage.jpg`). `outils/servir.mjs` sert le site comme GitHub Pages (préfixe `/clovis/`) ; `?fige=1` coupe les animations pour les captures.

Le site est publié par GitHub Pages depuis `main`. Toujours reconstruire et relancer les essais avant de publier. **Espacer les mises en ligne** : cinq poussées sur `main` en six minutes, et GitHub Pages a refusé de démarrer les six déploiements suivants (« startup_failure », aucun travail lancé) — le site est resté une demi-heure sur une version défectueuse. Regrouper les changements, pas plus d'une mise en ligne par quart d'heure, et vérifier que le déploiement a réussi (onglet Actions, « pages build and deployment »).

## Ce qu'on ne fait pas

- Le dépôt est **public** : ni téléphone, ni adresse postale, ni nom de tiers (collègues de stage, enseignants, camarades), ni attestation. Le CV en ligne est une version expurgée.
- Ne rien affirmer de faux sur l'origine du travail. Les textes rédigés pour la mise en place sont listés dans `meta.relire` : Clovis les réécrit, et écrire dans un texte le retire de la liste.
