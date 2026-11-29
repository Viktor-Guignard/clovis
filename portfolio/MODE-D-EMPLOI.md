# Le portfolio de Clovis — mode d'emploi

## Les adresses

| Quoi | Où |
| --- | --- |
| Le site | https://viktor-guignard.github.io/clovis/portfolio/ |
| L'éditeur, Marbre (version bêta) | https://viktor-guignard.github.io/clovis/portfolio/editeur.html |
| Le dossier à imprimer (le PDF du jury) | https://viktor-guignard.github.io/clovis/portfolio/dossier/ |

## Modifier le site avec Marbre

Ouvre l'éditeur. À gauche, les réglages ; à droite, le vrai site, modifiable.

- **Écrire** : clique dans un texte de la page et tape. Sélectionne des mots pour les passer en gras, en italique, au ton direct, ou en faire un lien.
- **Les blocs** : une page est une pile de blocs (titre, texte, image, galerie, fiche, tableau, parcours, citation…). Clique un bloc pour le régler ; la petite barre qui apparaît dessus le monte, le descend, le duplique, le supprime. « Ajouter un bloc ici » en insère un nouveau.
- **Les sept onglets** : Pages (créer, renommer, masquer, ranger dans le menu), Projets (la fiche de chaque projet), Blocs, Apparence (couleurs, polices, marges), Mouvement (les automatisations « Quand… alors… » et les automatismes), Médias, Réglages.
- **Masquer** une page ou un projet le retire du site sans le supprimer : il reste ouvert et modifiable dans Marbre, avec la mention « pas sur le site », et se démasque au même endroit. L'accueil, lui, ne se masque pas. **Masqué ne veut pas dire secret** : son texte part avec tout le contenu dans le fichier `contenu.js`, que chacun peut lire sur GitHub. N'écris jamais dans une page masquée ce qui ne doit pas être public.
- **Supprimer un bloc** au clavier (Retour arrière ou Suppr) : seulement après avoir cliqué le bloc lui-même, hors de ses textes. Tant que tu écris, Retour arrière n'efface que des lettres.
- **Les liens** : une adresse tapée sans « https:// » (`www.exemple.fr`) ou une adresse électronique sont complétées toutes seules.
- **Annuler** : Cmd+Z, autant de fois qu'il faut.
- **Le brouillon** reste dans ton navigateur, images comprises. Fermer l'onglet ne perd rien. Rien n'est en ligne tant que tu n'as pas publié.
- **Publie quand même régulièrement.** Le brouillon n'existe que dans ce navigateur, sur cet ordinateur ; et un navigateur finit par effacer les données d'un site où l'on ne revient pas (Safari, au bout d'une semaine sans y passer). Si Marbre ne parvient pas à enregistrer le brouillon, il te le dit en rouge : publie, ou fais une copie (Réglages → « Exporter le contenu »), avant de fermer l'onglet.

### Publier

Le bouton « Publier » envoie tout à GitHub en une seule fois ; le site est à jour une minute plus tard. La première fois, Marbre demande un **jeton GitHub** :

1. Sur github.com : ta photo, en haut à droite → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.
2. « Repository access » : Only select repositories → `clovis`.
3. « Permissions » → Repository permissions → **Contents : Read and write**. Rien d'autre.
4. Copie le jeton et colle-le dans Marbre. Il reste dans ce navigateur, nulle part ailleurs.

Chaque publication porte un numéro d'épreuve. Réglages → « Versions publiées » permet de revenir à une épreuve précédente.

## Les textes à relire

Pour mettre le site en place, une partie des textes a été rédigée à ta place : les résumés et sous-titres des projets, quelques légendes, la présentation du CV. Marbre en tient la liste (la pastille « N textes à relire », en haut). **Reprends-les avec tes mots** : dès que tu écris dans l'un d'eux, il sort de la liste. Tes comptes rendus (Salon de Montreuil, Editis, l'édition indépendante) sont les tiens, repris tels quels.

## Les projets en 3D

Chaque projet peut avoir un objet, réglé dans sa fiche (onglet Projets, groupe « En 3D ») :

- **Livre** : donne la couverture à plat — quatrième, dos et première sur une seule image. Plusieurs images font plusieurs livres côte à côte (une collection).
- **Cahier** : des pages qui se tournent. Donne les doubles pages (ou les pages seules) dans l'ordre ; « l'extérieur du cahier » est facultatif.
- **Dépliant** : des volets en accordéon. Donne un volet par image, ou des bandes : elles sont découpées d'après le format du volet. Le visiteur clique un volet pour le lire en grand, et passe au suivant aux flèches ou en glissant.

Les **repères** se posent sur l'image elle-même : tire les traits rouges sur les bords du format fini (pour écarter les marges et les traits de coupe) et les traits bleus de part et d'autre du dos. L'objet de l'aperçu suit pendant que tu tires. Pour un réglage fin, clique un trait puis utilise les flèches du clavier.

Sous l'objet, le visiteur trouve « Retourner » (quand l'autre face existe) et « Agrandir », qui donne à l'objet presque tout l'écran pour lire une page ou une quatrième de couverture.

Trois règles à connaître :

- **Quand une face manque**, on ne la montre pas. Un livre sans quatrième, un cahier sans extérieur ne se retournent pas : l'angle est bloqué. Le dépliant, lui, reprend son recto au verso.
- Onglet Mouvement, « **Projets en 3D** » : toujours (l'objet remplace l'image — le réglage actuel), au choix du visiteur, ou jamais.
- Une galerie qui ne fait que remontrer à plat les images de l'objet est **masquée** sur le site (elle reste dans le dossier PDF). Pour la revoir : dans Marbre, clique le bloc grisé, puis « Montrer ».

À vérifier de ton côté : Contre-champ a reçu l'épaisseur du livre réel (18 mm) plutôt que le dos, plus large, de ta piste de couverture ; Zelda n'a ni dos ni quatrième sur le fichier, ils prennent la couleur de la bande de gauche et 14 mm d'épaisseur.

## Le dossier pour le jury (PDF)

La page « dossier » assemble le portfolio en un seul document A4 : la couverture et son sommaire, le CV et le tableau de synthèse, une feuille par projet, les comptes rendus. Elle se compose toute seule à partir du site : corrige un texte dans sa page, il est corrigé dans le dossier.

Pour en faire un PDF : ouvre la page **dans Chrome**, clique « Imprimer ou enregistrer en PDF », puis choisis « Enregistrer au format PDF » comme imprimante. Laisse les marges sur « Par défaut » et coche « Graphiques d'arrière-plan ».

- Pour le voir avant de publier : dans Marbre, Réglages → « Voir le dossier à imprimer ».
- Pour y mettre une autre page : onglet Pages, « Dans le dossier à imprimer » (avant ou après les projets).
- Pour en retirer un projet : ouvre-le dans Marbre, puis, onglet Projets, décoche « Dans le dossier à imprimer » dans sa fiche. Il quitte le PDF (sa feuille et sa ligne au sommaire ; les autres se renumérotent) mais reste sur le site, à sa place. C'est ainsi qu'on se rapproche des « autour de 12 pages » de la consigne sans rien enlever du site. Les **Dessins Procreate** en sont sortis de cette façon : ce sont des travaux personnels, pas des activités professionnelles. Pour remettre un projet, recoche la case.
- La ligne en haut de la couverture : Réglages → « Mention de couverture ».
- **Les attestations de stage ne sont pas dans le dossier.** Le dépôt est public : tout ce qu'on y met est visible de tous. Ajoute-les au PDF à la main (dans Aperçu : ouvre le PDF, affiche les vignettes, glisse les attestations à la fin).

## Mettre le site sur un nom de domaine

1. Achète le nom (par exemple `clovisguignard.fr`) chez OVH, Gandi ou Infomaniak : une dizaine d'euros par an.
2. Le plus propre est de donner au portfolio **son propre dépôt** : aujourd'hui il vit dans le dossier `portfolio/` d'un dépôt qui contient autre chose, et un nom de domaine s'attache à un dépôt entier. Demande à Claude : « déplace le portfolio dans un dépôt à lui et branche le nom de domaine » — il sait quoi faire (copier le dossier à la racine du nouveau dépôt, mettre à jour l'adresse de publication dans les réglages).
3. Sur GitHub, dans le nouveau dépôt : Settings → Pages → Custom domain → le nom acheté, puis coche « Enforce HTTPS » dès que la case est disponible.
4. Chez le vendeur du nom, dans la zone DNS :
   - quatre enregistrements **A** pour le nom nu, vers `185.199.108.153`, `185.199.109.153`, `185.199.110.153` et `185.199.111.153` ;
   - un enregistrement **CNAME** pour `www`, vers `viktor-guignard.github.io`.
5. Dans Marbre, Réglages → « Nom de domaine » : écris le nom, publie. Les pages portent alors la bonne adresse pour les moteurs de recherche et les aperçus de partage.

La propagation des DNS prend de quelques minutes à quelques heures.

## Quand tu partages le lien

Un lien vers le site, collé dans WhatsApp, LinkedIn ou un mail, s'affiche avec une carte : le titre de la page, sa description et une image (ton nom, en grand). L'image se change dans Marbre, Réglages → « Image d'aperçu de partage » ; la description aussi. Un lien vers un projet montre la couverture du projet.

## Ce qu'il reste à faire, et les limites connues

- **Reprendre les textes à relire** (voir plus haut).
- La consigne de l'épreuve suggère aussi **un entretien ou une rencontre** avec un professionnel. Une trame t'attend, **masquée** : le projet « Un entretien métier », dans l'onglet Projets de Marbre. Ce n'est pas un texte à retoucher : ce sont tes six questions et tes notes du jour 35, telles que déchiffrées dans ton carnet (les [?] marquent les lectures incertaines), avec des cases à remplir. **Le compte rendu, c'est à toi de l'écrire**, avec tes mots : qui tu as rencontré, quand et pourquoi, ce qu'on t'a répondu, ce que tu en retiens. Attention, masqué ne veut pas dire secret : n'y écris ni nom, ni chiffre de salaire, ni poste assez précis pour faire reconnaître la personne, et demande-lui son accord avant de publier. Quand c'est écrit : retire les notes et la mention du début, décoche « Masquer ce projet », et adapte l'introduction de la page Rendez-vous, qui ne parle aujourd'hui que de salons et de conférences. Il prendra sa place dans la rubrique et dans le PDF.
- **Ton CV en PDF** (le lien « Télécharger le CV ») : sa phrase d'accroche parlait encore d'un stage. Sa première phrase dit maintenant : « Étudiant en BTS Édition à l'École Estienne, je cherche une alternance en fabrication (septembre 2027 – juillet 2028) pour préparer la licence pro « Fabrication du livre imprimé et numérique ». » La seconde est la tienne, inchangée, comme tout le reste du CV (la police du bandeau est Carlito, la jumelle libre de Calibri). Relis-la : si tu préfères tes mots, refais le PDF depuis ton fichier (sans ton téléphone ni ton adresse : le site est public) et remplace-le dans Marbre (Réglages, « CV (PDF) »).
- **Safari lui-même n'a pas été essayé**, mais son moteur, WebKit, oui : le site, la 3D, le dossier et l'éditeur y ont été passés en revue (et un défaut de la 3D, invisible dans Chrome, y a été trouvé et corrigé). Les 193 essais de bout en bout tournent, eux, dans Chrome (et 21 essais de publication, sans navigateur). Regarde quand même le site sur un iPhone et un Mac, et signale ce qui cloche.
- La **page « introuvable »** du portfolio (une adresse mal tapée, un ancien lien) ne s'affiche pas encore : GitHub ne sert que celle qui est à la racine du dépôt, et le portfolio vit dans un sous-dossier. Elle prendra son service toute seule le jour où le portfolio aura son propre dépôt (voir « nom de domaine »). D'ici là, une adresse inconnue montre la page d'erreur de GitHub.
- Le **portrait** est petit (347 pixels) : remplace-le par une photo plus grande — ouvre la page CV dans Marbre, clique le bloc du portrait, puis « Remplacer ».
- L'**adresse électronique** est découpée dans les pages pour échapper aux robots, mais elle reste lisible dans le fichier de contenu, public lui aussi.
- Les images de tiers reproduites dans les exercices (illustrations, photographies, couvertures) sont créditées ; garde la mention du pied de page.

## Ajouter une option

Marbre ne connaît aucun réglage « en dur » : il lit des registres dans le moteur du site. Ajouter une option, c'est ajouter une ligne dans un registre, s'en servir dans le rendu, et lui donner un style — le réglage apparaît tout seul dans l'éditeur. Demande-le à Claude en décrivant ce que tu veux ; les notes techniques sont dans `portfolio/CLAUDE.md`.

## Pour l'oral

Ce que tu peux dire, parce que c'est vrai : **l'outil — le site et son éditeur — a été développé par ton frère, avec l'aide d'une IA ; le contenu, les choix et les textes sont les tiens.** C'est toi qui écris, qui règles les couleurs, les polices et les automatisations, qui crées les pages et qui publies : montre-le dans Marbre si on te le demande. Vérifie aussi ce que ton école demande de déclarer sur l'usage de l'IA, et tiens-t'en à ce qui est exact.
