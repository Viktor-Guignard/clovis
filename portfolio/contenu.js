/* Portfolio — le contenu.
   Écrit par l'éditeur Marbre (editeur.html) et, au besoin, par Claude.
   Tout le site est fabriqué à partir de ce fichier : textes, pages, projets,
   couleurs, typographie, animations. C'est du JSON strict derrière le signe égal. */
window.PORTFOLIO = {
 "format": 1,
 "meta": {
  "epreuve": 1,
  "tireLe": "2026-11-28T18:30:00.000Z",
  "par": "Claude"
 },
 "publication": {
  "depot": "Viktor-Guignard/clovis",
  "branche": "main",
  "dossier": "portfolio"
 },
 "site": {
  "titre": "Clovis Guignard",
  "signature": "Édition, fabrication, graphisme",
  "description": "Portfolio de Clovis Guignard, étudiant en BTS Édition à l’École Estienne, à Paris : projets éditoriaux, maquettes, couvertures et fabrication.",
  "langue": "fr",
  "domaine": "",
  "partage": null,
  "pastille": "CG",
  "indexation": true
 },
 "identite": {
  "prenom": "Clovis",
  "nom": "Guignard",
  "courriel": "",
  "ville": "Paris",
  "reseaux": [],
  "cv": ""
 },
 "apparence": {
  "papier": "#ffffff",
  "encre": "#000000",
  "ton": "#e30613",
  "negatif": {
   "papier": "#0c0c0c",
   "encre": "#f4f2ec",
   "ton": "#ff4a3d"
  },
  "duo": "atelier",
  "polices": [],
  "echelle": 1,
  "titres": "francs",
  "marges": "normales",
  "angles": 0,
  "presentation": "page",
  "reperes": true,
  "entete": "fixe",
  "css": ""
 },
 "automatismes": {
  "typographie": true,
  "folios": true,
  "tri": "manuel",
  "filtres": true,
  "suivant": true,
  "epreuve": true,
  "millesime": true,
  "negatif": "bouton",
  "agrandir": true
 },
 "mouvement": [
  {
   "id": "a_ouverture",
   "actif": true,
   "quand": "ouverture",
   "alors": "calage",
   "vitesse": 1,
   "cible": ""
  },
  {
   "id": "a_page",
   "actif": true,
   "quand": "changement",
   "alors": "feuille",
   "vitesse": 1,
   "cible": ""
  },
  {
   "id": "a_images",
   "actif": true,
   "quand": "apparition",
   "alors": "volet",
   "vitesse": 1,
   "cible": "images"
  },
  {
   "id": "a_survol",
   "actif": true,
   "quand": "survol-projet",
   "alors": "apercu",
   "vitesse": 1,
   "cible": ""
  },
  {
   "id": "a_liens",
   "actif": true,
   "quand": "survol-lien",
   "alors": "souligne",
   "vitesse": 1,
   "cible": ""
  },
  {
   "id": "a_gamme",
   "actif": true,
   "quand": "defilement",
   "alors": "gamme",
   "vitesse": 1,
   "cible": ""
  },
  {
   "id": "a_folio",
   "actif": true,
   "quand": "defilement",
   "alors": "folio",
   "vitesse": 1,
   "cible": ""
  },
  {
   "id": "a_suivant",
   "actif": true,
   "quand": "fin-de-page",
   "alors": "suivant",
   "vitesse": 1,
   "cible": ""
  }
 ],
 "menu": [
  {
   "id": "m_projets",
   "type": "page",
   "cible": "p_projets",
   "libelle": ""
  },
  {
   "id": "m_apropos",
   "type": "page",
   "cible": "p_apropos",
   "libelle": ""
  }
 ],
 "pages": [
  {
   "id": "p_accueil",
   "titre": "Accueil",
   "adresse": "",
   "description": "",
   "masquee": false,
   "blocs": [
    {
     "id": "b_titre",
     "type": "titre",
     "variante": "accueil",
     "surtitre": "Portfolio",
     "titre": "Clovis\u003cbr\u003eGuignard",
     "texte": "Étudiant en BTS Édition à l’École Estienne, à Paris. Je fabrique des livres : je les conçois, je les mets en page, et je veille à ce qu’ils sortent de presse comme prévu."
    },
    {
     "id": "b_sommaire",
     "type": "projets",
     "variante": "sommaire",
     "titre": "Sommaire",
     "categorie": "",
     "vedettes": false,
     "limite": 0
    },
    {
     "id": "b_chemin",
     "type": "projets",
     "variante": "chemin",
     "titre": "Chemin de fer",
     "categorie": "",
     "vedettes": false,
     "limite": 0,
     "fond": "teinte"
    },
    {
     "id": "b_contact_accueil",
     "type": "contact",
     "titre": "Un stage en fabrication&nbsp;?",
     "texte": "Je cherche un stage en entreprise, côté fabrication. Mon parcours et mes outils sont sur la page \u003ca href=\"page:p_apropos\"\u003eÀ propos\u003c/a\u003e.",
     "courriel": true,
     "reseaux": true,
     "cv": true
    }
   ]
  },
  {
   "id": "p_projets",
   "titre": "Projets",
   "adresse": "projets-en-images",
   "description": "Tous les projets de Clovis Guignard, en couvertures.",
   "masquee": false,
   "blocs": [
    {
     "id": "b_projets_titre",
     "type": "titre",
     "variante": "page",
     "surtitre": "",
     "titre": "Projets",
     "texte": "Livres, maquettes, couvertures, dossiers de fabrication : les travaux de deux années de BTS Édition."
    },
    {
     "id": "b_projets_grille",
     "type": "projets",
     "variante": "grille",
     "titre": "",
     "categorie": "",
     "vedettes": false,
     "limite": 0
    }
   ]
  },
  {
   "id": "p_apropos",
   "titre": "À propos",
   "adresse": "a-propos",
   "description": "Le parcours de Clovis Guignard : BTS Édition à l’École Estienne, stage au service fabrication du Groupe Delcourt.",
   "masquee": false,
   "blocs": [
    {
     "id": "b_ap_titre",
     "type": "titre",
     "variante": "page",
     "surtitre": "",
     "titre": "À propos",
     "texte": "Étudiant en BTS Édition à l’École Estienne, je m’oriente vers la fabrication : le moment où un fichier devient un objet."
    },
    {
     "id": "b_ap_texte",
     "type": "texte",
     "corps": "chapo",
     "colonnes": 1,
     "largeur": "normale",
     "html": "\u003cp\u003ePassionné par l’univers du livre et de l’édition, je veux acquérir les compétences nécessaires pour contribuer à la conception et à la diffusion des ouvrages.\u003c/p\u003e\u003cp\u003eJe pratique le kung-fu depuis l’enfance — ceinture noire, médaillé aux championnats de France. C’est de là que vient mon projet professionnel, \u003ca href=\"projet:j_contrechamp\"\u003eContre-champ\u003c/a\u003e : le combat connu de l’intérieur, regardé avec un œil de graphiste.\u003c/p\u003e"
    },
    {
     "id": "b_ap_parcours",
     "type": "parcours",
     "titre": "Parcours",
     "etapes": [
      {
       "periode": "2025 — 2027",
       "titre": "BTS Édition",
       "lieu": "École Estienne, École supérieure des arts et industries graphiques, Paris",
       "texte": "Conception éditoriale, préparation de copie et correction, conception graphique, prépresse, composition et mise en page, économie et droit, gestion de production éditoriale."
      },
      {
       "periode": "Mai — juillet 2026",
       "titre": "Stage au service fabrication",
       "lieu": "Groupe Delcourt, Paris",
       "texte": "Devis et bons de commande, vérification d’épreuves et de bonnes feuilles, réassorts et calculs de réimpression, prise en main des outils du service."
      },
      {
       "periode": "",
       "titre": "Baccalauréat, mention assez bien",
       "lieu": "Lycée Condorcet",
       "texte": "Spécialités : humanités, littérature et philosophie ; sciences économiques et sociales ; histoire-géographie, géopolitique et sciences politiques."
      },
      {
       "periode": "",
       "titre": "Stage de troisième",
       "lieu": "Groupe Delcourt",
       "texte": "Découverte des métiers de l’édition et de la chaîne du livre."
      },
      {
       "periode": "",
       "titre": "Premiers secours citoyen",
       "lieu": "Protection civile",
       "texte": ""
      }
     ]
    },
    {
     "id": "b_ap_listes",
     "type": "liste",
     "titre": "Outils et langues",
     "groupes": [
      {
       "titre": "Mise en page et image",
       "elements": [
        "InDesign",
        "Procreate",
        "Suite Adobe, en cours d’apprentissage"
       ]
      },
      {
       "titre": "Fabrication",
       "elements": [
        "Siel",
        "Portail Fab, Interforum",
        "Tarifs LÉO",
        "Switch"
       ]
      },
      {
       "titre": "Bureautique",
       "elements": [
        "Word",
        "Excel",
        "PowerPoint"
       ]
      },
      {
       "titre": "Langues",
       "elements": [
        "Français, maternel",
        "Polonais, maternel",
        "Anglais",
        "Espagnol"
       ]
      },
      {
       "titre": "À côté",
       "elements": [
        "Kung-fu, taï-chi, sanda",
        "Saxophone",
        "Dessin, sculpture, peinture"
       ]
      }
     ]
    },
    {
     "id": "b_ap_chaine",
     "type": "image",
     "largeur": "large",
     "presentation": "",
     "legende": "La chaîne graphique, de l’étude du projet au routage : un schéma dressé en première année.",
     "image": {
      "src": "medias/chaine-graphique.webp",
      "l": 3600,
      "h": 1274,
      "mini": "medias/chaine-graphique-m.webp",
      "alt": "Schéma en quatre colonnes de la chaîne graphique : étude de projet, manuscrit, maquette, corrections, impression, façonnage, routage.",
      "couleur": "#fbfbfb"
     }
    },
    {
     "id": "b_ap_contact",
     "type": "contact",
     "titre": "Écrivons-nous",
     "texte": "Pour un stage, un projet ou une question sur un travail.",
     "courriel": true,
     "reseaux": true,
     "cv": true,
     "fond": "teinte"
    }
   ]
  }
 ],
 "projets": [
  {
   "id": "j_contrechamp",
   "titre": "Contre-champ",
   "adresse": "contre-champ",
   "sousTitre": "Arts martiaux et cinéma : un siècle d’influences croisées",
   "annee": "2026 — 2027",
   "categories": [
    "Projet éditorial"
   ],
   "cadre": "Projet professionnel, deuxième année",
   "resume": "Un essai illustré de 208 pages qui raconte comment les arts martiaux ont appris à se filmer — et comment le cinéma, en retour, a changé la façon de se battre.",
   "couverture": {
    "src": "medias/cc-couverture.webp",
    "l": 1045,
    "h": 690,
    "mini": "",
    "alt": "Piste de couverture de Contre-champ : quatrième, dos et première de couverture, titre en capitales étroites.",
    "couleur": "#c5c3bd"
   },
   "fiche": [
    {
     "libelle": "Nature",
     "valeur": "Essai illustré : 45 % de texte, 55 % d’image"
    },
    {
     "libelle": "Format",
     "valeur": "210 × 280 mm, à la française"
    },
    {
     "libelle": "Pagination",
     "valeur": "208 pages, treize cahiers de seize"
    },
    {
     "libelle": "Iconographie",
     "valeur": "Environ 240 visuels, dont 40 schémas originaux"
    },
    {
     "libelle": "Impression",
     "valeur": "Quadrichromie et un Pantone or"
    },
    {
     "libelle": "Papier",
     "valeur": "Munken Print Cream 115 g"
    },
    {
     "libelle": "Façonnage",
     "valeur": "Cousu collé, dos toilé noir, marquage à chaud or"
    },
    {
     "libelle": "Tirage",
     "valeur": "3 000 exemplaires"
    },
    {
     "libelle": "Prix",
     "valeur": "35 € TTC, en hypothèse"
    }
   ],
   "masque": false,
   "vedette": true,
   "blocs": [
    {
     "id": "b_cc_citation",
     "type": "citation",
     "texte": "En 1973, un homme torse nu s’arrête net face à la caméra. Le plan dure deux secondes. Il fera entrer les arts martiaux dans tous les foyers du monde.",
     "source": "Quatrième de couverture"
    },
    {
     "id": "b_cc_texte",
     "type": "texte",
     "corps": "courant",
     "colonnes": 1,
     "largeur": "normale",
     "html": "\u003ch3\u003eL’intention\u003c/h3\u003e\u003cp\u003eLa thèse tient en une ligne : l’influence circule dans les deux sens. L’opéra de Pékin a formé les cascadeurs de Hong Kong ; les chorégraphes hongkongais ont réécrit l’action hollywoodienne ; et des gestes inventés pour la caméra se pratiquent aujourd’hui pour de vrai, dans des salles du monde entier.\u003c/p\u003e\u003cp\u003eLe livre se place entre l’essai de cinéma et le beau livre. Sa forme rejoue ce qu’elle décrit : séquences en bande continue, temps d’arrêt en pleine page, ruptures d’échelle aux moments de bascule.\u003c/p\u003e\u003ch3\u003eLe sommaire\u003c/h3\u003e\u003cul\u003e\u003cli\u003eAvant l’image\u003c/li\u003e\u003cli\u003eLa caméra entre dans la salle\u003c/li\u003e\u003cli\u003eL’icône\u003c/li\u003e\u003cli\u003eLa séquence\u003c/li\u003e\u003cli\u003eLes passeurs\u003c/li\u003e\u003cli\u003eLe retour\u003c/li\u003e\u003cli\u003eLexique visuel\u003c/li\u003e\u003c/ul\u003e"
    },
    {
     "id": "b_cc_etude",
     "type": "galerie",
     "disposition": "grille",
     "colonnes": 2,
     "titre": "Étude des codes graphiques du rayon",
     "presentation": "",
     "images": [
      {
       "src": "medias/cc-etude-1.webp",
       "l": 1555,
       "h": 2200,
       "mini": "medias/cc-etude-1-m.webp",
       "alt": "Première page de l’étude graphique : « Les codes graphiques », analyse des couvertures de beaux livres de cinéma martial.",
       "couleur": "#b3aba3",
       "legende": "Mises en pages, typographie, gammes de couleurs : ce que font les livres déjà en librairie."
      },
      {
       "src": "medias/cc-etude-2.webp",
       "l": 1555,
       "h": 2200,
       "mini": "medias/cc-etude-2-m.webp",
       "alt": "Deuxième page de l’étude graphique : caractéristiques des couvertures, titre, couleur, images, reliure.",
       "couleur": "#b5afa9",
       "legende": "Les couvertures reproduites appartiennent à leurs éditeurs."
      }
     ]
    },
    {
     "id": "b_cc_table",
     "type": "image",
     "largeur": "large",
     "presentation": "",
     "legende": "La table du libraire : relevé schématique des familles de couvertures du rayon.",
     "image": {
      "src": "medias/cc-table.webp",
      "l": 2200,
      "h": 1365,
      "mini": "medias/cc-table-m.webp",
      "alt": "Couvertures schématiques posées en biais comme sur une table de librairie : Le Dragon, Kung-fu, Le Tigre, Hong Kong.",
      "couleur": "#997062"
     }
    },
    {
     "id": "b_cc_bouton",
     "type": "bouton",
     "libelle": "Voir la présentation complète du projet",
     "lien": {
      "type": "url",
      "cible": "https://viktor-guignard.github.io/clovis/contre-champ.html"
     },
     "style": "contour",
     "alignement": "gauche"
    }
   ]
  },
  {
   "id": "j_abecedaire",
   "titre": "L’abécédaire du kung-fu",
   "adresse": "abecedaire-du-kung-fu",
   "sousTitre": "D’Animaux à Opéra de Pékin, quinze lettres en accordéon",
   "annee": "2025",
   "categories": [
    "Mise en page"
   ],
   "cadre": "Atelier de mise en page, première année",
   "resume": "Un dépliant en accordéon : une lettre par volet, un mot du kung-fu par lettre, et une phrase qui passe le relais au volet suivant.",
   "couverture": {
    "src": "medias/abc-maquette.webp",
    "l": 2200,
    "h": 1555,
    "mini": "medias/abc-maquette-m.webp",
    "alt": "Maquette de l’abécédaire déplié en accordéon : couverture rose « kung-fu » et volets noirs illustrés.",
    "couleur": "#767872"
   },
   "fiche": [
    {
     "libelle": "Forme",
     "valeur": "Leporello, dépliant en accordéon"
    },
    {
     "libelle": "Format du volet",
     "valeur": "100 × 150 mm"
    },
    {
     "libelle": "Lettres",
     "valeur": "De A à O, quinze entrées"
    },
    {
     "libelle": "Typographie",
     "valeur": "Hello Bloomie Serif"
    },
    {
     "libelle": "Iconographie",
     "valeur": "Œuvres de Gian Galang"
    },
    {
     "libelle": "Logiciel",
     "valeur": "InDesign"
    }
   ],
   "masque": false,
   "vedette": true,
   "blocs": [
    {
     "id": "b_abc_bande",
     "type": "galerie",
     "disposition": "bande",
     "colonnes": 3,
     "titre": "Les trois bandes, à plat",
     "presentation": "nue",
     "images": [
      {
       "src": "medias/abc-bande-1.webp",
       "l": 3600,
       "h": 900,
       "mini": "medias/abc-bande-1-m.webp",
       "alt": "Première bande de l’accordéon : couverture, puis les lettres A, B, C, D et E.",
       "couleur": "#5c4f45",
       "legende": "Animaux, Bruce Lee, Cinéma, Discipline, Énergie."
      },
      {
       "src": "medias/abc-bande-2.webp",
       "l": 3150,
       "h": 945,
       "mini": "medias/abc-bande-2-m.webp",
       "alt": "Deuxième bande : les lettres F à J.",
       "couleur": "#4d4944",
       "legende": "Fables de Shaolin, Grue, Héroïsme, Internationalisation, Jackie Chan."
      },
      {
       "src": "medias/abc-bande-3.webp",
       "l": 3150,
       "h": 945,
       "mini": "medias/abc-bande-3-m.webp",
       "alt": "Troisième bande : les lettres K à O.",
       "couleur": "#443c35",
       "legende": "Kata et taolu, Légendes de Shaolin, Méditation, Nunchaku, Opéra de Pékin."
      }
     ]
    },
    {
     "id": "b_abc_texte",
     "type": "texte",
     "corps": "courant",
     "colonnes": 1,
     "largeur": "normale",
     "html": "\u003cp\u003eChaque volet tient en trois éléments : la lettre, en capitale et en bas de casse ; une notice de quelques lignes ; une image. La dernière phrase d’un volet annonce le suivant — « Ces films nous mènent directement au… » — si bien que l’accordéon se lit d’une traite, comme un seul récit.\u003c/p\u003e\u003cp\u003eLe fond noir laisse toute la couleur aux illustrations. Le caractère, une elzévir grasse aux formes rondes, a été choisi pour tenir tête aux images sans les imiter.\u003c/p\u003e"
    },
    {
     "id": "b_abc_volets",
     "type": "galerie",
     "disposition": "grille",
     "colonnes": 4,
     "titre": "Quelques volets",
     "presentation": "",
     "images": [
      {
       "src": "medias/abc-volet-01.webp",
       "l": 906,
       "h": 1359,
       "mini": "medias/abc-volet-01-m.webp",
       "alt": "Couverture de l’abécédaire : le mot « kung-fu » en diagonale sur une illustration rose.",
       "couleur": "#a18589"
      },
      {
       "src": "medias/abc-volet-02.webp",
       "l": 906,
       "h": 1359,
       "mini": "medias/abc-volet-02-m.webp",
       "alt": "Volet A, Animaux : texte blanc sur fond noir, illustration verte et rouge.",
       "couleur": "#47412f"
      },
      {
       "src": "medias/abc-volet-03.webp",
       "l": 906,
       "h": 1359,
       "mini": "medias/abc-volet-03-m.webp",
       "alt": "Volet B, Bruce Lee : illustration jaune et noire.",
       "couleur": "#5d563c"
      },
      {
       "src": "medias/abc-volet-04.webp",
       "l": 906,
       "h": 1359,
       "mini": "medias/abc-volet-04-m.webp",
       "alt": "Volet C, Cinéma : illustration orange et bleue.",
       "couleur": "#62493e"
      },
      {
       "src": "medias/abc-volet-11.webp",
       "l": 906,
       "h": 1359,
       "mini": "medias/abc-volet-11-m.webp",
       "alt": "Volet J, Jackie Chan : illustration multicolore.",
       "couleur": "#66584f"
      },
      {
       "src": "medias/abc-volet-13.webp",
       "l": 906,
       "h": 1359,
       "mini": "medias/abc-volet-13-m.webp",
       "alt": "Volet L, Légendes de Shaolin : illustration rouge.",
       "couleur": "#593432"
      },
      {
       "src": "medias/abc-volet-15.webp",
       "l": 906,
       "h": 1359,
       "mini": "medias/abc-volet-15-m.webp",
       "alt": "Volet N, Nunchaku : illustration verte et orange.",
       "couleur": "#413b20"
      }
     ]
    },
    {
     "id": "b_abc_typo",
     "type": "galerie",
     "disposition": "grille",
     "colonnes": 2,
     "titre": "Recherches",
     "presentation": "",
     "images": [
      {
       "src": "medias/abc-typo.webp",
       "l": 2200,
       "h": 1555,
       "mini": "medias/abc-typo-m.webp",
       "alt": "Planche typographique : le caractère Hello Bloomie Serif, lettres K et F.",
       "couleur": "#efeded",
       "legende": "Le choix du caractère."
      },
      {
       "src": "medias/abc-planche.webp",
       "l": 2200,
       "h": 1555,
       "mini": "medias/abc-planche-m.webp",
       "alt": "Planche de tendances : alphabet en mosaïque et illustration rouge et jaune.",
       "couleur": "#935143",
       "legende": "La planche de tendances."
      }
     ]
    }
   ]
  },
  {
   "id": "j_magie",
   "titre": "La magie de l’espace",
   "adresse": "la-magie-de-l-espace",
   "sousTitre": "Une collection documentaire pour les 4 – 6 ans",
   "annee": "2025 — 2026",
   "categories": [
    "Couverture"
   ],
   "cadre": "Conception éditoriale, première année",
   "resume": "Un documentaire conçu pour éveiller la curiosité des enfants de 4 à 6 ans sur l’univers qui les entoure — et les couvertures montées de trois titres d’une même collection.",
   "couverture": {
    "src": "medias/magie-espace.webp",
    "l": 2353,
    "h": 1613,
    "mini": "medias/magie-espace-m.webp",
    "alt": "Couverture montée de « La magie de l’espace » : fond violet, planètes, ourson blanc en scaphandre.",
    "couleur": "#9f76ab"
   },
   "fiche": [
    {
     "libelle": "Public",
     "valeur": "Enfants de 4 à 6 ans"
    },
    {
     "libelle": "Collection",
     "valeur": "Trois titres : l’espace, les océans, la Lune"
    },
    {
     "libelle": "Principe",
     "valeur": "Une question par double page, des volets à soulever, une frise du système solaire"
    },
    {
     "libelle": "Livrables",
     "valeur": "Synopsis, cahier des charges, étude de concurrence, quatrième de couverture, couverture montée"
    },
    {
     "libelle": "Logiciel",
     "valeur": "InDesign"
    }
   ],
   "masque": false,
   "vedette": false,
   "blocs": [
    {
     "id": "b_mg_couv",
     "type": "galerie",
     "disposition": "feuilleteur",
     "colonnes": 3,
     "titre": "Les trois couvertures montées",
     "presentation": "",
     "images": [
      {
       "src": "medias/magie-espace.webp",
       "l": 2353,
       "h": 1613,
       "mini": "medias/magie-espace-m.webp",
       "alt": "Couverture montée de « La magie de l’espace » : quatrième, dos et première.",
       "couleur": "#9f76ab",
       "legende": "La magie de l’espace."
      },
      {
       "src": "medias/magie-oceans.webp",
       "l": 2353,
       "h": 1613,
       "mini": "medias/magie-oceans-m.webp",
       "alt": "Couverture montée de « La magie des océans » : dégradé bleu, poissons, ourson en scaphandre.",
       "couleur": "#97b6d5",
       "legende": "La magie des océans."
      },
      {
       "src": "medias/magie-lune.webp",
       "l": 2353,
       "h": 1613,
       "mini": "medias/magie-lune-m.webp",
       "alt": "Couverture montée de « La magie de la Lune » : fond noir étoilé, pleine lune, ourson blanc.",
       "couleur": "#413e3d",
       "legende": "La magie de la Lune."
      }
     ]
    },
    {
     "id": "b_mg_texte",
     "type": "texte",
     "corps": "courant",
     "colonnes": 1,
     "largeur": "normale",
     "html": "\u003cp\u003eGrâce à des textes simples, des questions que se posent les petits et des illustrations colorées, les enfants découvrent les planètes, la Lune, les étoiles et les fusées. Chaque double page répond à une question — « Comment part une fusée ? » — et invite l’enfant à observer le ciel.\u003c/p\u003e\u003cp\u003eLe travail portait sur toute la chaîne du projet : le synopsis, le cahier des charges, l’étude de concurrence, la quatrième de couverture, puis la couverture montée, déclinée pour montrer que le principe tient sur une collection.\u003c/p\u003e"
    },
    {
     "id": "b_mg_planches",
     "type": "galerie",
     "disposition": "grille",
     "colonnes": 2,
     "titre": "Planche de tendances et essais",
     "presentation": "",
     "images": [
      {
       "src": "medias/magie-planche-1.webp",
       "l": 2200,
       "h": 1555,
       "mini": "medias/magie-planche-1-m.webp",
       "alt": "Planche de tendances : couvertures de documentaires jeunesse sur l’espace.",
       "couleur": "#9a9e9d",
       "legende": "La planche de tendances."
      },
      {
       "src": "medias/magie-planche-4.webp",
       "l": 2200,
       "h": 1555,
       "mini": "medias/magie-planche-4-m.webp",
       "alt": "Recherche iconographique : galaxie, nébuleuse, fusée, astronaute.",
       "couleur": "#8c8988",
       "legende": "La recherche iconographique."
      },
      {
       "src": "medias/magie-planche-7.webp",
       "l": 2200,
       "h": 1555,
       "mini": "medias/magie-planche-7-m.webp",
       "alt": "Premier essai de couverture : deux versions violettes.",
       "couleur": "#b99cae",
       "legende": "Premier essai."
      },
      {
       "src": "medias/magie-planche-8.webp",
       "l": 2200,
       "h": 1555,
       "mini": "medias/magie-planche-8-m.webp",
       "alt": "Deuxième essai : la couverture montée complète.",
       "couleur": "#b799ae",
       "legende": "Deuxième essai."
      }
     ]
    }
   ]
  },
  {
   "id": "j_fluxus",
   "titre": "Fluxus, Robert Filliou",
   "adresse": "fluxus-robert-filliou",
   "sousTitre": "Deux doubles pages, un titrage à l’échelle de la page",
   "annee": "2026",
   "categories": [
    "Mise en page"
   ],
   "cadre": "Atelier de mise en page, première année",
   "resume": "Deux doubles pages autour de Robert Filliou et du mouvement Fluxus : un titrage en capitales étroites qui déborde, un texte en colonne serrée, une citation en exergue.",
   "couverture": {
    "src": "medias/fluxus-2.webp",
    "l": 2600,
    "h": 1706,
    "mini": "medias/fluxus-2-m.webp",
    "alt": "Double page « Fluxus, Robert Filliou » : titre en capitales étroites, texte en colonne bleue, citation.",
    "couleur": "#e3e5e4"
   },
   "fiche": [
    {
     "libelle": "Objet",
     "valeur": "Deux doubles pages de magazine"
    },
    {
     "libelle": "Parti pris",
     "valeur": "Capitales étroites, blanc tournant généreux, une couleur d’accompagnement"
    },
    {
     "libelle": "Logiciel",
     "valeur": "InDesign"
    }
   ],
   "masque": false,
   "vedette": false,
   "blocs": [
    {
     "id": "b_fx_pages",
     "type": "galerie",
     "disposition": "feuilleteur",
     "colonnes": 2,
     "titre": "Les deux doubles pages",
     "presentation": "",
     "images": [
      {
       "src": "medias/fluxus-1.webp",
       "l": 2600,
       "h": 1706,
       "mini": "medias/fluxus-1-m.webp",
       "alt": "Première double page : le nom Robert Filliou coupé en très grand sur deux pages.",
       "couleur": "#c3c1bd",
       "legende": "Le nom coupé par la page : on le lit en la tournant."
      },
      {
       "src": "medias/fluxus-2.webp",
       "l": 2600,
       "h": 1706,
       "mini": "medias/fluxus-2-m.webp",
       "alt": "Seconde double page : « Fluxus », texte et citation « L’art est ce qui rend la vie plus intéressante que l’art ».",
       "couleur": "#e3e5e4",
       "legende": "« L’art est ce qui rend la vie plus intéressante que l’art. »"
      }
     ]
    }
   ]
  },
  {
   "id": "j_francfort",
   "titre": "Frankfurt am Main",
   "adresse": "frankfurt-am-main",
   "sousTitre": "La ville bipolaire : une double page et sa recherche",
   "annee": "2026",
   "categories": [
    "Mise en page"
   ],
   "cadre": "Atelier de mise en page, première année",
   "resume": "Une double page de magazine sur Francfort, et tout ce qui la précède : planche de tendances, gamme de couleurs, spécimen du caractère, grille, essais.",
   "couverture": {
    "src": "medias/francfort-final.webp",
    "l": 2600,
    "h": 1726,
    "mini": "medias/francfort-final-m.webp",
    "alt": "Double page « Frankfurt am Main » : titre vertical, diagonale jaune, photographies de la ville.",
    "couleur": "#d3d3b6"
   },
   "fiche": [
    {
     "libelle": "Objet",
     "valeur": "Une double page de magazine"
    },
    {
     "libelle": "Typographie",
     "valeur": "Miller Display"
    },
    {
     "libelle": "Photographies",
     "valeur": "iStock"
    },
    {
     "libelle": "Logiciel",
     "valeur": "InDesign"
    }
   ],
   "masque": false,
   "vedette": false,
   "blocs": [
    {
     "id": "b_ff_planches",
     "type": "galerie",
     "disposition": "grille",
     "colonnes": 3,
     "titre": "De la planche de tendances à la grille",
     "presentation": "",
     "images": [
      {
       "src": "medias/francfort-planche-1.webp",
       "l": 2200,
       "h": 1570,
       "mini": "medias/francfort-planche-1-m.webp",
       "alt": "Planche de tendances sur fond noir : photographies de villes et esperluette jaune.",
       "couleur": "#837e68",
       "legende": "La planche de tendances."
      },
      {
       "src": "medias/francfort-planche-3.webp",
       "l": 2200,
       "h": 1570,
       "mini": "medias/francfort-planche-3-m.webp",
       "alt": "Gamme de couleurs tirée des photographies de Francfort.",
       "couleur": "#b2adb3",
       "legende": "La gamme, tirée des photographies."
      },
      {
       "src": "medias/francfort-planche-4.webp",
       "l": 2200,
       "h": 1570,
       "mini": "medias/francfort-planche-4-m.webp",
       "alt": "Spécimen du caractère Miller Display et crédits des photographies.",
       "couleur": "#e4e3e3",
       "legende": "Le caractère : Miller Display."
      },
      {
       "src": "medias/francfort-planche-6.webp",
       "l": 2200,
       "h": 1570,
       "mini": "medias/francfort-planche-6-m.webp",
       "alt": "La grille de la double page, avec ses blocs.",
       "couleur": "#c8cbd0",
       "legende": "La grille."
      },
      {
       "src": "medias/francfort-planche-8.webp",
       "l": 2200,
       "h": 1570,
       "mini": "medias/francfort-planche-8-m.webp",
       "alt": "Essai de double page jaune et noire.",
       "couleur": "#aea690",
       "legende": "Un premier essai."
      },
      {
       "src": "medias/francfort-planche-10.webp",
       "l": 2200,
       "h": 1570,
       "mini": "medias/francfort-planche-10-m.webp",
       "alt": "Essai de double page avec photographies teintées de jaune.",
       "couleur": "#dcdbb8",
       "legende": "Un autre."
      }
     ]
    }
   ]
  },
  {
   "id": "j_zelda",
   "titre": "Zelda, souvenirs d’enfance",
   "adresse": "zelda-souvenirs-d-enfance",
   "sousTitre": "Une couverture, trois gammes, une illustration dessinée pour elle",
   "annee": "2026",
   "categories": [
    "Couverture"
   ],
   "cadre": "Exercice de couverture, première année",
   "resume": "Une couverture d’essai déclinée en trois gammes de couleurs, autour d’une illustration numérique dessinée pour l’occasion.",
   "couverture": {
    "src": "medias/zelda-trois.webp",
    "l": 3000,
    "h": 1440,
    "mini": "medias/zelda-trois-m.webp",
    "alt": "Trois versions de la couverture « The Legend of Zelda : souvenirs d’enfance » : beige et vert, noir et jaune, vert sombre.",
    "couleur": "#606335"
   },
   "fiche": [
    {
     "libelle": "Objet",
     "valeur": "Couverture d’essai, trois gammes de couleurs"
    },
    {
     "libelle": "Illustration",
     "valeur": "Dessin numérique, Procreate"
    },
    {
     "libelle": "Mise en page",
     "valeur": "InDesign"
    }
   ],
   "masque": false,
   "vedette": false,
   "blocs": [
    {
     "id": "b_zd_duo",
     "type": "duo",
     "cote": "gauche",
     "proportion": "moitie",
     "presentation": "",
     "image": {
      "src": "medias/zelda-illustration.webp",
      "l": 1555,
      "h": 2200,
      "mini": "medias/zelda-illustration-m.webp",
      "alt": "Illustration numérique : un personnage en cape, épée sur l’épaule, devant un coup de pinceau vert en forme de feuille.",
      "couleur": "#c0cabd"
     },
     "html": "\u003ch3\u003eL’illustration\u003c/h3\u003e\u003cp\u003eUn personnage de dos, l’épée sur l’épaule, posé sur un seul geste de pinceau. C’est ce geste qui change d’une version à l’autre : vert sur papier clair, jaune sur noir, noir sur vert sombre.\u003c/p\u003e\u003cp\u003eLe dessin est fait à la tablette, la couverture est montée dans InDesign.\u003c/p\u003e"
    },
    {
     "id": "b_zd_couv",
     "type": "image",
     "largeur": "colonne",
     "presentation": "",
     "legende": "La version noire et jaune.",
     "image": {
      "src": "medias/zelda-couverture.webp",
      "l": 1576,
      "h": 2200,
      "mini": "medias/zelda-couverture-m.webp",
      "alt": "Couverture noire et jaune de « The Legend of Zelda : souvenirs d’enfance ».",
      "couleur": "#939c72"
     }
    }
   ]
  },
  {
   "id": "j_becon",
   "titre": "Bécon-les-Bruyères",
   "adresse": "becon-les-bruyeres",
   "sousTitre": "Mettre en page un texte long",
   "annee": "2026",
   "categories": [
    "Mise en page"
   ],
   "cadre": "Exercice de composition, deuxième année",
   "resume": "Quatre pages de texte courant : une photographie d’archive en ouverture, un chapô en gras, deux colonnes justifiées et des folios en très grand corps.",
   "couverture": {
    "src": "medias/becon-2.webp",
    "l": 1473,
    "h": 2079,
    "mini": "medias/becon-2-m.webp",
    "alt": "Page 41 : chapô en gras, grand folio, texte en deux colonnes commençant par une lettrine.",
    "couleur": "#e8e7e8"
   },
   "fiche": [
    {
     "libelle": "Objet",
     "valeur": "Quatre pages intérieures"
    },
    {
     "libelle": "Composition",
     "valeur": "Deux colonnes justifiées, lettrine, folios en grand corps"
    },
    {
     "libelle": "Logiciel",
     "valeur": "InDesign"
    }
   ],
   "masque": false,
   "vedette": false,
   "blocs": [
    {
     "id": "b_bc_pages",
     "type": "galerie",
     "disposition": "grille",
     "colonnes": 4,
     "titre": "Les quatre pages",
     "presentation": "",
     "images": [
      {
       "src": "medias/becon-1.webp",
       "l": 1473,
       "h": 2079,
       "mini": "medias/becon-1-m.webp",
       "alt": "Première page : photographie d’archive d’un homme en chapeau, légende verticale.",
       "couleur": "#a4a1ae"
      },
      {
       "src": "medias/becon-2.webp",
       "l": 1473,
       "h": 2079,
       "mini": "medias/becon-2-m.webp",
       "alt": "Page 41 : chapô en gras et début du texte en deux colonnes.",
       "couleur": "#e8e7e8"
      },
      {
       "src": "medias/becon-3.webp",
       "l": 1473,
       "h": 2079,
       "mini": "medias/becon-3-m.webp",
       "alt": "Double colonne de texte justifié.",
       "couleur": "#e9e9e9"
      },
      {
       "src": "medias/becon-4.webp",
       "l": 1473,
       "h": 2079,
       "mini": "medias/becon-4-m.webp",
       "alt": "Page 43 : fin du texte et grand folio.",
       "couleur": "#f7f7f7"
      }
     ]
    }
   ]
  },
  {
   "id": "j_delcourt",
   "titre": "Au service fabrication",
   "adresse": "stage-delcourt",
   "sousTitre": "Neuf semaines dans les coulisses du livre, au Groupe Delcourt",
   "annee": "mai — juillet 2026",
   "categories": [
    "Stage"
   ],
   "cadre": "Stage de première année",
   "resume": "Devis et bons de commande, vérification d’épreuves et de bonnes feuilles, calculs de réassort : trois missions au quotidien, au service qui transforme les fichiers en livres.",
   "couverture": {
    "src": "medias/stage-09.webp",
    "l": 2200,
    "h": 1238,
    "mini": "medias/stage-09-m.webp",
    "alt": "Diapositive « Trois missions au quotidien » : devis et bons de commande, vérification d’épreuves, réassorts et calculs.",
    "couleur": "#efebea"
   },
   "fiche": [
    {
     "libelle": "Entreprise",
     "valeur": "Groupe Delcourt, Paris"
    },
    {
     "libelle": "Service",
     "valeur": "Fabrication"
    },
    {
     "libelle": "Période",
     "valeur": "Du 4 mai au 7 juillet 2026"
    },
    {
     "libelle": "Missions",
     "valeur": "Devis et bons de commande, vérification d’épreuves, réassorts"
    },
    {
     "libelle": "Outils",
     "valeur": "Siel, Portail Fab et Interforum, tarifs LÉO, Switch"
    },
    {
     "libelle": "Imprimeurs côtoyés",
     "valeur": "Lesaffre, SEPEC, Rotolito, Aquarelle"
    }
   ],
   "masque": false,
   "vedette": false,
   "blocs": [
    {
     "id": "b_dc_texte",
     "type": "texte",
     "corps": "courant",
     "colonnes": 1,
     "largeur": "normale",
     "html": "\u003ch3\u003eCe que j’y ai fait\u003c/h3\u003e\u003cp\u003eDemander des devis aux imprimeurs et comparer les prix. Saisir les bons de commande. Contrôler les épreuves — chromie, contenu, pagination — puis les bonnes feuilles : registre, maculage, moirage. Calculer, tome par tome, les volumes à réimprimer.\u003c/p\u003e\u003ch3\u003eCe que j’en retiens\u003c/h3\u003e\u003cp\u003eLa diversité : jamais deux jours identiques. Le concret : voir un livre naître. Et une exigence, qui a d’abord été une difficulté : le vocabulaire technique, très dense, et la rigueur absolue que demandent les contrôles.\u003c/p\u003e"
    },
    {
     "id": "b_dc_diapos",
     "type": "galerie",
     "disposition": "feuilleteur",
     "colonnes": 2,
     "titre": "Extraits de la soutenance",
     "presentation": "",
     "images": [
      {
       "src": "medias/stage-08.webp",
       "l": 2200,
       "h": 1238,
       "mini": "medias/stage-08-m.webp",
       "alt": "Diapositive « Le rythme de la fab » : une journée type, de 9 h 30 à 17 h 30.",
       "couleur": "#f0edea",
       "legende": "Une journée type."
      },
      {
       "src": "medias/stage-09.webp",
       "l": 2200,
       "h": 1238,
       "mini": "medias/stage-09-m.webp",
       "alt": "Diapositive « Trois missions au quotidien ».",
       "couleur": "#efebea",
       "legende": "Trois missions au quotidien."
      },
      {
       "src": "medias/stage-13.webp",
       "l": 2200,
       "h": 1238,
       "mini": "medias/stage-13-m.webp",
       "alt": "Diapositive « Parler imprimeur » : maculage, moirage, registre, bonne feuille.",
       "couleur": "#f2efed",
       "legende": "Le vocabulaire de l’imprimeur."
      },
      {
       "src": "medias/stage-15.webp",
       "l": 2200,
       "h": 1238,
       "mini": "medias/stage-15-m.webp",
       "alt": "Diapositive « Ce que je sais faire désormais » : logiciels maîtrisés et compétences techniques.",
       "couleur": "#ece8e5",
       "legende": "Le bilan technique."
      },
      {
       "src": "medias/stage-16.webp",
       "l": 2200,
       "h": 1238,
       "mini": "medias/stage-16-m.webp",
       "alt": "Diapositive « Ce que ce stage m’a appris » : ce qui m’a plu, mes difficultés.",
       "couleur": "#e8dfde",
       "legende": "Le bilan."
      }
     ]
    },
    {
     "id": "b_dc_lexique",
     "type": "fiche",
     "titre": "Parler « imprimeur »",
     "lignes": [
      {
       "libelle": "Maculage",
       "valeur": "De l’encre, souvent le noir, qui se dépose sur les autres pages du cahier."
      },
      {
       "libelle": "Moirage",
       "valeur": "Un motif parasite d’interférence des trames : angles mal choisis ou document retramé."
      },
      {
       "libelle": "Registre",
       "valeur": "La superposition exacte des quatre couleurs : mal repérée, tout se décale."
      },
      {
       "libelle": "Bonne feuille",
       "valeur": "La feuille de référence validée, comparatif final avant le tirage."
      }
     ]
    }
   ]
  }
 ],
 "introuvable": {
  "titre": "Page blanche",
  "texte": "Cette page n’a pas été imprimée, ou elle a changé d’adresse."
 },
 "pied": {
  "colophon": "Composé en Bricolage Grotesque et en Newsreader. Site édité avec Marbre, version bêta.",
  "mentions": "Travaux d’étudiant. Les images de tiers reproduites dans les exercices — photographies, illustrations, couvertures — restent la propriété de leurs auteurs."
 }
};
