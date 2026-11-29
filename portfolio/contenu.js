/* Portfolio — le contenu.
   Écrit par l'éditeur Marbre (editeur.html) et, au besoin, par Claude.
   Tout le site est fabriqué à partir de ce fichier : textes, pages, projets,
   couleurs, typographie, animations. C'est du JSON strict derrière le signe égal. */
window.PORTFOLIO = {
 "format": 1,
 "meta": {
  "epreuve": 3,
  "tireLe": "2026-11-29T14:14:22.078Z",
  "par": "Claude",
  "relire": [
   "bloc:b_titre.texte",
   "bloc:b_contact_accueil.texte",
   "bloc:b_projets_titre.texte",
   "bloc:b_rdv_titre.texte",
   "bloc:b_ap_titre.texte",
   "bloc:b_ap_portrait.html",
   "bloc:b_ap_chaine.legende",
   "bloc:b_ap_contact.texte",
   "projet:j_contrechamp.resume",
   "projet:j_contrechamp.sousTitre",
   "bloc:b_cc_texte.html",
   "bloc:b_cc_table.legende",
   "projet:j_abecedaire.resume",
   "projet:j_abecedaire.sousTitre",
   "bloc:b_abc_texte.html",
   "projet:j_magie.resume",
   "projet:j_magie.sousTitre",
   "bloc:b_mg_texte.html",
   "projet:j_fluxus.resume",
   "projet:j_fluxus.sousTitre",
   "projet:j_francfort.resume",
   "projet:j_francfort.sousTitre",
   "projet:j_zelda.resume",
   "projet:j_zelda.sousTitre",
   "bloc:b_zd_duo.html",
   "bloc:b_zd_couv.legende",
   "projet:j_becon.resume",
   "projet:j_becon.sousTitre",
   "projet:j_delcourt.resume",
   "projet:j_delcourt.sousTitre",
   "bloc:b_dc_texte.html",
   "projet:j_montreuil.sousTitre",
   "projet:j_editis.sousTitre",
   "projet:j_bessard.sousTitre",
   "pied.colophon",
   "dossier.mention",
   "projet:j_dessins.resume",
   "projet:j_dessins.sousTitre",
   "bloc:b_ds_galerie.images.0.legende",
   "bloc:b_ds_galerie.images.4.legende",
   "site.description",
   "projet:j_entretien.titre",
   "projet:j_entretien.sousTitre",
   "projet:j_entretien.fiche.0.valeur",
   "projet:j_entretien.fiche.1.valeur",
   "bloc:b_en_texte.html"
  ]
 },
 "publication": {
  "depot": "Viktor-Guignard/clovis",
  "branche": "main",
  "dossier": "portfolio"
 },
 "site": {
  "titre": "Clovis Guignard",
  "signature": "Édition, fabrication, graphisme",
  "description": "Portfolio de Clovis Guignard, étudiant en BTS Édition à l’École Estienne, à Paris. Il cherche une alternance en fabrication du livre dès septembre 2027.",
  "langue": "fr",
  "domaine": "",
  "partage": {
   "src": "medias/partage.jpg",
   "l": 1200,
   "h": 630,
   "mini": "",
   "alt": "",
   "couleur": "#ffffff"
  },
  "pastille": "CG",
  "indexation": true
 },
 "identite": {
  "prenom": "Clovis",
  "nom": "Guignard",
  "courriel": "clovis.guignard@gmail.com",
  "ville": "Paris",
  "reseaux": [],
  "cv": "medias/cv-clovis-guignard.pdf"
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
  "agrandir": true,
  "volume": "toujours",
  "dossier": true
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
   "id": "m_rdv",
   "type": "page",
   "cible": "p_rdv",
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
     "id": "b_bref",
     "type": "fiche",
     "titre": "En bref",
     "fond": "",
     "masque": false,
     "lignes": [
      {
       "libelle": "Formation",
       "valeur": "BTS Édition, École Estienne, Paris — 2025 à 2027"
      },
      {
       "libelle": "Stage",
       "valeur": "Service fabrication, Groupe Delcourt — mai à juillet 2026"
      },
      {
       "libelle": "Projet professionnel",
       "valeur": "Contre-champ, essai illustré de 208 pages"
      },
      {
       "libelle": "Langues",
       "valeur": "Français, polonais, anglais, espagnol"
      },
      {
       "libelle": "Je cherche",
       "valeur": "Une alternance d’un an, de septembre 2027 à juillet 2028"
      },
      {
       "libelle": "Pour préparer",
       "valeur": "La licence pro « Fabrication du livre imprimé et numérique », à l’École Estienne"
      }
     ]
    },
    {
     "id": "b_bref_cv",
     "type": "bouton",
     "libelle": "Lire le CV complet",
     "lien": {
      "type": "page",
      "cible": "p_apropos"
     },
     "style": "contour",
     "alignement": "gauche",
     "fond": "",
     "masque": false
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
     "titre": "Une alternance en fabrication ?",
     "texte": "Je cherche une alternance d’un an, de septembre 2027 à juillet 2028, pour préparer la licence professionnelle « Fabrication du livre imprimé et numérique » à l’École Estienne. Mon parcours et mes outils sont sur la page \u003ca href=\"page:p_apropos\"\u003eCV\u003c/a\u003e.",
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
     "categorie": "Projet éditorial, Mise en page, Couverture, Stage, Dessin",
     "vedettes": false,
     "limite": 0
    }
   ]
  },
  {
   "id": "p_rdv",
   "titre": "Rendez-vous",
   "adresse": "rendez-vous",
   "description": "Salons et conférences : les comptes rendus de Clovis Guignard.",
   "masquee": false,
   "blocs": [
    {
     "id": "b_rdv_titre",
     "type": "titre",
     "variante": "page",
     "surtitre": "",
     "titre": "Rendez-vous",
     "texte": "Les salons et les conférences des deux années : ce que j’y ai vu, ce que j’en retiens.",
     "fond": "",
     "masque": false
    },
    {
     "id": "b_rdv_liste",
     "type": "projets",
     "variante": "sommaire",
     "titre": "",
     "categorie": "Rendez-vous",
     "vedettes": false,
     "limite": 0,
     "fond": "",
     "masque": false
    }
   ]
  },
  {
   "id": "p_apropos",
   "titre": "CV",
   "adresse": "cv",
   "description": "Le CV de Clovis Guignard : BTS Édition à l’École Estienne, stage au service fabrication du Groupe Delcourt, tableau de synthèse des expériences.",
   "masquee": false,
   "blocs": [
    {
     "id": "b_ap_titre",
     "type": "titre",
     "variante": "page",
     "surtitre": "",
     "titre": "CV",
     "texte": "Étudiant en BTS Édition à l’École Estienne, je m’oriente vers la fabrication : le moment où un fichier devient un objet."
    },
    {
     "id": "b_ap_portrait",
     "type": "duo",
     "cote": "droite",
     "proportion": "tiers",
     "presentation": "nue",
     "fond": "",
     "masque": false,
     "image": {
      "src": "medias/portrait-clovis-guignard.webp",
      "l": 347,
      "h": 347,
      "mini": "",
      "alt": "Portrait de Clovis Guignard.",
      "couleur": "#3f3531"
     },
     "html": "\u003cp\u003ePassionné par l’univers du livre et de l’édition, je veux acquérir les compétences nécessaires pour contribuer à la conception et à la diffusion des ouvrages.\u003c/p\u003e\u003cp\u003eJe pratique le kung-fu depuis l’enfance — ceinture noire, médaillé aux championnats de France. C’est de là que vient mon projet professionnel, \u003ca href=\"projet:j_contrechamp\"\u003eContre-champ\u003c/a\u003e : le combat connu de l’intérieur, regardé avec un œil de graphiste.\u003c/p\u003e"
    },
    {
     "id": "b_cv_synthese",
     "type": "tableau",
     "titre": "Tableau de synthèse des expériences",
     "fond": "",
     "masque": false,
     "colonnes": [
      "Expérience",
      "Structure",
      "Période",
      "Ce que j’y ai fait"
     ],
     "lignes": [
      {
       "c1": "Stage au service fabrication",
       "c2": "Groupe Delcourt, Paris",
       "c3": "Du 4 mai au 7 juillet 2026",
       "c4": "Devis et bons de commande, vérification d’épreuves et de bonnes feuilles, réassorts et calculs de réimpression.",
       "c5": ""
      },
      {
       "c1": "Projet professionnel : Contre-champ",
       "c2": "École Estienne, BTS Édition",
       "c3": "2026 — 2027",
       "c4": "Conception d’un essai illustré de 208 pages : étude de marché, concept éditorial, descriptif technique, économie du projet.",
       "c5": ""
      },
      {
       "c1": "Salon du livre et de la presse jeunesse",
       "c2": "Montreuil",
       "c3": "Du 26 novembre au 1er décembre 2025",
       "c4": "Visite et compte rendu.",
       "c5": ""
      },
      {
       "c1": "Conférences professionnelles",
       "c2": "École Estienne",
       "c3": "Première année",
       "c4": "Editis et l’empreinte carbone ; l’édition indépendante, avec Olivier Bessard-Banquy.",
       "c5": ""
      },
      {
       "c1": "Exposition teamLab Planets",
       "c2": "Tokyo, Japon",
       "c3": "Avril 2026",
       "c4": "Visite de l’exposition.",
       "c5": ""
      },
      {
       "c1": "Stage de troisième",
       "c2": "Groupe Delcourt",
       "c3": "",
       "c4": "Découverte des métiers de l’édition et de la chaîne du livre.",
       "c5": ""
      },
      {
       "c1": "Babysitting",
       "c2": "",
       "c3": "Expériences régulières",
       "c4": "Autonomie et sens des responsabilités.",
       "c5": ""
      }
     ]
    },
    {
     "id": "b_ap_parcours",
     "type": "parcours",
     "titre": "Formation et expériences",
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
     "id": "b_ap_dossier",
     "type": "bouton",
     "libelle": "Le portfolio en un seul PDF",
     "lien": {
      "type": "url",
      "cible": "dossier/"
     },
     "style": "contour",
     "alignement": "gauche"
    },
    {
     "id": "b_ap_contact",
     "type": "contact",
     "titre": "Écrivons-nous",
     "texte": "Pour une alternance, un projet ou une question sur un travail.",
     "courriel": true,
     "reseaux": true,
     "cv": true,
     "fond": "teinte"
    }
   ],
   "dossier": "debut"
  },
  {
   "id": "p_attestations",
   "titre": "Attestations",
   "adresse": "attestations",
   "description": "",
   "masquee": true,
   "blocs": [
    {
     "id": "b_att_titre",
     "type": "titre",
     "variante": "page",
     "surtitre": "",
     "titre": "Attestations",
     "texte": "Attestations de stage et de participation.",
     "fond": "",
     "masque": false
    },
    {
     "id": "b_att_stage",
     "type": "document",
     "titre": "Attestation de stage — Groupe Delcourt",
     "texte": "",
     "fichier": "",
     "apercu": null,
     "fond": "",
     "masque": false
    },
    {
     "id": "b_att_salon",
     "type": "document",
     "titre": "Attestation de participation",
     "texte": "",
     "fichier": "",
     "apercu": null,
     "fond": "",
     "masque": false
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
   ],
   "volume": {
    "objet": "livre",
    "images": [
     {
      "src": "medias/cc-couverture.webp",
      "l": 1045,
      "h": 690,
      "mini": "",
      "alt": "",
      "couleur": "#c5c3bd"
     }
    ],
    "largeur": 210,
    "epaisseur": 18,
    "x1": 5.3,
    "x2": 44,
    "x3": 56.2,
    "x4": 94.7,
    "y1": 8,
    "y2": 92
   }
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
     ],
     "masque": true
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
   ],
   "volume": {
    "objet": "depliant",
    "images": [
     {
      "src": "medias/abc-bande-1.webp",
      "l": 3600,
      "h": 900,
      "mini": "medias/abc-bande-1-m.webp",
      "alt": "",
      "couleur": "#5c4f45"
     },
     {
      "src": "medias/abc-bande-2.webp",
      "l": 3150,
      "h": 945,
      "mini": "medias/abc-bande-2-m.webp",
      "alt": "",
      "couleur": "#4d4944"
     },
     {
      "src": "medias/abc-bande-3.webp",
      "l": 3150,
      "h": 945,
      "mini": "medias/abc-bande-3-m.webp",
      "alt": "",
      "couleur": "#443c35"
     }
    ],
    "largeur": 100,
    "hauteur": 150
   }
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
     ],
     "masque": true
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
   ],
   "volume": {
    "objet": "livre",
    "images": [
     {
      "src": "medias/magie-espace.webp",
      "l": 2353,
      "h": 1613,
      "mini": "medias/magie-espace-m.webp",
      "alt": "",
      "couleur": "#9f76ab"
     },
     {
      "src": "medias/magie-oceans.webp",
      "l": 2353,
      "h": 1613,
      "mini": "medias/magie-oceans-m.webp",
      "alt": "",
      "couleur": "#97b6d5"
     },
     {
      "src": "medias/magie-lune.webp",
      "l": 2353,
      "h": 1613,
      "mini": "medias/magie-lune-m.webp",
      "alt": "",
      "couleur": "#413e3d"
     }
    ],
    "x1": 2.5,
    "x2": 46,
    "x3": 54,
    "x4": 97.5,
    "y1": 3.6,
    "y2": 96.4
   }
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
     ],
     "masque": true
    }
   ],
   "volume": {
    "objet": "cahier",
    "dehors": {
     "src": "medias/fluxus-1.webp",
     "l": 2600,
     "h": 1706,
     "mini": "medias/fluxus-1-m.webp",
     "alt": "",
     "couleur": "#c3c1bd"
    },
    "images": [
     {
      "src": "medias/fluxus-2.webp",
      "l": 2600,
      "h": 1706,
      "mini": "medias/fluxus-2-m.webp",
      "alt": "",
      "couleur": "#e3e5e4"
     }
    ],
    "pages": "doubles",
    "x1": 2.7,
    "x4": 97.3,
    "y1": 4.1,
    "y2": 95.9
   }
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
   ],
   "volume": {
    "objet": "cahier",
    "images": [
     {
      "src": "medias/francfort-final.webp",
      "l": 2600,
      "h": 1726,
      "mini": "medias/francfort-final-m.webp",
      "alt": "",
      "couleur": "#d3d3b6"
     }
    ],
    "pages": "doubles",
    "x1": 2.6,
    "x4": 97.4,
    "y1": 3.9,
    "y2": 96.1
   }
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
   ],
   "volume": {
    "objet": "livre",
    "images": [
     {
      "src": "medias/zelda-gamme-1.webp",
      "l": 1240,
      "h": 1753,
      "mini": "medias/zelda-gamme-1-m.webp",
      "alt": "",
      "couleur": "#8a9366"
     },
     {
      "src": "medias/zelda-gamme-2.webp",
      "l": 1240,
      "h": 1753,
      "mini": "medias/zelda-gamme-2-m.webp",
      "alt": "",
      "couleur": "#726412"
     },
     {
      "src": "medias/zelda-gamme-3.webp",
      "l": 1240,
      "h": 1753,
      "mini": "medias/zelda-gamme-3-m.webp",
      "alt": "",
      "couleur": "#111e0d"
     }
    ],
    "largeur": 210,
    "epaisseur": 14,
    "x1": 0,
    "x2": 0,
    "x3": 0,
    "x4": 100,
    "y1": 0,
    "y2": 100
   }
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
     ],
     "masque": true
    }
   ],
   "volume": {
    "objet": "cahier",
    "images": [
     {
      "src": "medias/becon-1.webp",
      "l": 1473,
      "h": 2079,
      "mini": "medias/becon-1-m.webp",
      "alt": "",
      "couleur": "#a4a1ae"
     },
     {
      "src": "medias/becon-2.webp",
      "l": 1473,
      "h": 2079,
      "mini": "medias/becon-2-m.webp",
      "alt": "",
      "couleur": "#e8e7e8"
     },
     {
      "src": "medias/becon-3.webp",
      "l": 1473,
      "h": 2079,
      "mini": "medias/becon-3-m.webp",
      "alt": "",
      "couleur": "#e9e9e9"
     },
     {
      "src": "medias/becon-4.webp",
      "l": 1473,
      "h": 2079,
      "mini": "medias/becon-4-m.webp",
      "alt": "",
      "couleur": "#f7f7f7"
     }
    ],
    "pages": "simples",
    "debut": "gauche"
   }
  },
  {
   "id": "j_dessins",
   "titre": "Dessins Procreate",
   "adresse": "dessins-procreate",
   "sousTitre": "Illustrations numériques, au trait et en couleur",
   "annee": "",
   "categories": [
    "Dessin"
   ],
   "cadre": "Dessin numérique",
   "resume": "Neuf dessins réalisés sur Procreate : des portraits, des personnages, une fleur, un ciel de ville. Deux d’entre eux reprennent des héros de manga.",
   "couverture": {
    "src": "medias/dessin-portrait.webp",
    "l": 1750,
    "h": 2200,
    "mini": "medias/dessin-portrait-m.webp",
    "alt": "Portrait d’une jeune femme aux cheveux noirs courts et à la frange, un doigt posé sur les lèvres ; dessin en noir et blanc, d’un trait qui imite le fusain.",
    "couleur": "#acacac"
   },
   "fiche": [
    {
     "libelle": "Outil",
     "valeur": "Procreate"
    },
    {
     "libelle": "Technique",
     "valeur": "Dessin numérique"
    },
    {
     "libelle": "Ensemble",
     "valeur": "Neuf dessins"
    }
   ],
   "masque": false,
   "vedette": false,
   "blocs": [
    {
     "id": "b_ds_galerie",
     "type": "galerie",
     "disposition": "mosaique",
     "colonnes": 2,
     "titre": "",
     "presentation": "",
     "images": [
      {
       "src": "medias/dessin-sasuke.webp",
       "l": 2200,
       "h": 1555,
       "mini": "medias/dessin-sasuke-m.webp",
       "alt": "Sasuke Uchiha, personnage du manga Naruto : il tient son sabre, entouré d’éclairs bleus, devant son propre visage en très gros plan, à l’œil rouge.",
       "couleur": "#705960",
       "legende": "D’après \u003ci\u003eNaruto\u003c/i\u003e, de Masashi Kishimoto."
      },
      {
       "src": "medias/dessin-ville.webp",
       "l": 1584,
       "h": 2200,
       "mini": "medias/dessin-ville-m.webp",
       "alt": "Ciel rose et violet au crépuscule, vu entre deux immeubles en silhouette et traversé de fils électriques.",
       "couleur": "#4b315f",
       "legende": ""
      },
      {
       "src": "medias/dessin-veste-rouge.webp",
       "l": 1555,
       "h": 2200,
       "mini": "medias/dessin-veste-rouge-m.webp",
       "alt": "Jeune femme blonde en veste rouge, débardeur noir et short en jean, une main dans la poche.",
       "couleur": "#ebd2bf",
       "legende": ""
      },
      {
       "src": "medias/dessin-masque.webp",
       "l": 2200,
       "h": 1555,
       "mini": "medias/dessin-masque-m.webp",
       "alt": "Personnage masqué au bras mécanique, manteau noir déchiré, bondissant devant une explosion orange ; encrage de bande dessinée et couleurs.",
       "couleur": "#977436",
       "legende": ""
      },
      {
       "src": "medias/dessin-shanks.webp",
       "l": 2200,
       "h": 1555,
       "mini": "medias/dessin-shanks-m.webp",
       "alt": "Shanks, personnage du manga One Piece : il rit, la main sur la garde de son sabre, au milieu de nuages et de mouettes ; dessin en niveaux de gris.",
       "couleur": "#c0c0c0",
       "legende": "D’après \u003ci\u003eOne Piece\u003c/i\u003e, d’Eiichirō Oda."
      },
      {
       "src": "medias/dessin-arum.webp",
       "l": 1555,
       "h": 2200,
       "mini": "medias/dessin-arum-m.webp",
       "alt": "Fleur d’arum blanche au cœur orangé, peinte sur un fond bleu nuit.",
       "couleur": "#404045",
       "legende": ""
      },
      {
       "src": "medias/dessin-visage.webp",
       "l": 1555,
       "h": 2200,
       "mini": "medias/dessin-visage-m.webp",
       "alt": "Visage de trois quarts, le regard levé, aux yeux bleus ; les cheveux roses et mauves sont esquissés à grands traits.",
       "couleur": "#f1eaef",
       "legende": ""
      },
      {
       "src": "medias/dessin-volley.webp",
       "l": 2158,
       "h": 2200,
       "mini": "medias/dessin-volley-m.webp",
       "alt": "Joueuse de volley en tenue noire, jambes fléchies, qui reçoit en manchette un ballon jaune et bleu.",
       "couleur": "#e3dfdd",
       "legende": ""
      }
     ]
    }
   ],
   "dossier": false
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
  },
  {
   "id": "j_montreuil",
   "titre": "Salon de Montreuil",
   "adresse": "salon-de-montreuil",
   "sousTitre": "Le Salon du livre et de la presse jeunesse en Seine-Saint-Denis",
   "annee": "2025",
   "categories": [
    "Rendez-vous"
   ],
   "cadre": "Compte rendu de visite, première année",
   "resume": "",
   "couverture": null,
   "fiche": [
    {
     "libelle": "Lieu",
     "valeur": "Montreuil"
    },
    {
     "libelle": "Dates",
     "valeur": "Du 26 novembre au 1er décembre 2025"
    },
    {
     "libelle": "Nature",
     "valeur": "Compte rendu de visite"
    }
   ],
   "masque": false,
   "vedette": false,
   "blocs": [
    {
     "id": "b_montreuil_texte",
     "type": "texte",
     "html": "\u003ch3\u003ePrésentation du salon\u003c/h3\u003e\u003cp\u003eLe Salon du livre et de la presse jeunesse de Montreuil est un événement annuel majeur consacré à la littérature jeunesse. Il rassemble de nombreux éditeurs, auteurs, illustrateurs et professionnels du livre. Ce salon permet de découvrir des nouveautés éditoriales, d’assister à des rencontres, des conférences, des dédicaces, ainsi que de mieux comprendre les métiers liés au monde de l’édition. Il s’adresse aussi bien aux enfants qu’aux adolescents et aux adultes, notamment aux étudiants intéressés par les domaines du graphisme, de l’illustration, de l’édition ou de la communication visuelle.\u003c/p\u003e\u003ch3\u003eCe que j’ai vu lors du salon\u003c/h3\u003e\u003cp\u003eLors de ma visite, j’ai pu observer une grande diversité de stands d’éditeurs, allant des grandes maisons d’édition aux éditeurs indépendants. Beaucoup de livres illustrés, bandes dessinées, mangas, albums jeunesse et romans étaient exposés. J’ai également vu des expositions mettant en avant le travail graphique et artistique autour du livre.\u003c/p\u003e\u003ch3\u003eCe que j’en ai retiré\u003c/h3\u003e\u003cp\u003eCette visite m’a permis de mieux comprendre l’importance du livre jeunesse dans le paysage culturel et éditorial. J’ai réalisé que le travail graphique est central dans ce domaine, que ce soit dans le choix des couleurs, de la typographie, de la mise en page ou du style d’illustration. Le salon m’a aussi permis de découvrir la variété des métiers du livre et de mieux visualiser les débouchés possibles dans ce secteur. C’était enrichissant de voir comment chaque éditeur développe une identité visuelle propre.\u003c/p\u003e\u003ch3\u003eCe qui m’a particulièrement intéressé\u003c/h3\u003e\u003cp\u003eCe qui m’a le plus marqué est la créativité présente dans les illustrations et les concepts graphiques. Certains livres proposaient des styles très originaux et des mises en page innovantes, ce qui montre que le livre jeunesse est un espace de grande liberté artistique. Les stands consacrés à la bande dessinée et au manga ont particulièrement retenu mon attention, notamment par la qualité des dessins et la diversité des univers proposés. Cela m’a donné envie d’approfondir mes connaissances dans ce domaine et de m’intéresser davantage à la conception graphique des livres.\u003c/p\u003e\u003ch3\u003eConclusion\u003c/h3\u003e\u003cp\u003eLe Salon du livre de Montreuil a été une expérience très enrichissante. Il m’a permis de découvrir de nouveaux ouvrages, d’approfondir ma compréhension du monde de l’édition et de confirmer mon intérêt pour les domaines artistiques et graphiques liés au livre. Cette visite a été à la fois culturelle et inspirante.\u003c/p\u003e",
     "corps": "courant",
     "colonnes": 2,
     "largeur": "large",
     "fond": "",
     "masque": false
    }
   ],
   "ficheTitre": "Repères"
  },
  {
   "id": "j_editis",
   "titre": "Editis et l’empreinte carbone",
   "adresse": "editis-et-l-empreinte-carbone",
   "sousTitre": "Mesurer ce que pèse un livre",
   "annee": "2026",
   "categories": [
    "Rendez-vous"
   ],
   "cadre": "Compte rendu de conférence, première année",
   "resume": "",
   "couverture": null,
   "fiche": [
    {
     "libelle": "Intervenant",
     "valeur": "Groupe Editis"
    },
    {
     "libelle": "Sujet",
     "valeur": "La démarche RSE et le bilan carbone d’un groupe d’édition"
    },
    {
     "libelle": "Nature",
     "valeur": "Compte rendu de conférence"
    }
   ],
   "masque": false,
   "vedette": false,
   "blocs": [
    {
     "id": "b_editis_texte",
     "type": "texte",
     "html": "\u003cp\u003eLa conférence présentait le groupe Editis et sa manière d’intégrer les enjeux environnementaux dans le secteur de l’édition. Editis est un acteur important avec plusieurs dizaines de maisons d’édition, des milliers de collaborateurs et une production très importante de livres chaque année, ce qui implique forcément un impact environnemental significatif.\u003c/p\u003e\u003cp\u003eLe groupe est organisé autour de plusieurs activités complémentaires : l’édition, la diffusion et la distribution. Il couvre une grande diversité de segments, que ce soit le grand public ou l’éducation, et s’appuie sur de nombreuses maisons connues. Son fonctionnement repose aussi sur une organisation interne où la RSE occupe une place transversale, en lien avec différents services comme les ressources humaines, la communication ou encore les services généraux.\u003c/p\u003e\u003cp\u003eLa démarche RSE d’Editis s’est structurée récemment, en lien avec l’évolution des attentes sociétales. Elle repose sur trois grands axes : l’environnement, l’humain et les métiers. Cela se traduit par des actions concrètes, comme la réduction de l’empreinte environnementale, l’amélioration de l’accès à la lecture ou encore la sensibilisation des collaborateurs aux enjeux actuels.\u003c/p\u003e\u003cp\u003eUne grande partie de la conférence était consacrée au bilan carbone, qui permet de mesurer les émissions de gaz à effet de serre sur l’ensemble des activités. Cet outil sert à comprendre d’où viennent les émissions et à orienter les actions à mettre en place. Il prend en compte toute la chaîne de valeur, et pas seulement les activités directes de l’entreprise.\u003c/p\u003e\u003cp\u003eIl a été expliqué que la majorité des émissions provient des activités indirectes, notamment liées à la production des livres. La fabrication, en particulier le papier et l’impression, représente la part la plus importante, ce qui montre que l’impact environnemental est surtout lié aux choix de production.\u003c/p\u003e\u003cp\u003eLa réalisation d’un bilan carbone demande un travail conséquent, avec la collecte de nombreuses données et la mobilisation de plusieurs équipes sur plusieurs mois. Ce diagnostic permet ensuite de définir une stratégie de réduction et de suivre les progrès dans le temps.\u003c/p\u003e\u003cp\u003eEnfin, la conférence a montré que ces démarches s’inscrivent aussi dans un cadre réglementaire, avec des obligations pour les entreprises et une nécessité de communiquer sur leurs engagements climatiques.\u003c/p\u003e\u003cp\u003eEn conclusion, cette conférence met en évidence que le secteur de l’édition est fortement concerné par les enjeux environnementaux et que des outils comme le bilan carbone sont essentiels pour mieux comprendre son impact et engager des actions concrètes.\u003c/p\u003e",
     "corps": "courant",
     "colonnes": 2,
     "largeur": "large",
     "fond": "",
     "masque": false
    }
   ],
   "ficheTitre": "Repères"
  },
  {
   "id": "j_bessard",
   "titre": "L’édition indépendante",
   "adresse": "l-edition-independante",
   "sousTitre": "Une conférence d’Olivier Bessard-Banquy",
   "annee": "2026",
   "categories": [
    "Rendez-vous"
   ],
   "cadre": "Compte rendu de conférence, première année",
   "resume": "",
   "couverture": null,
   "fiche": [
    {
     "libelle": "Intervenant",
     "valeur": "Olivier Bessard-Banquy, universitaire et spécialiste de l’édition contemporaine"
    },
    {
     "libelle": "Sujet",
     "valeur": "Les petits éditeurs et la bibliodiversité"
    },
    {
     "libelle": "Nature",
     "valeur": "Compte rendu de conférence"
    }
   ],
   "masque": false,
   "vedette": false,
   "blocs": [
    {
     "id": "b_bessard_texte",
     "type": "texte",
     "html": "\u003cp\u003eOlivier Bessard-Banquy est un universitaire, critique littéraire et spécialiste de l’édition contemporaine. Il s’intéresse particulièrement aux petites maisons d’édition, à leur rôle culturel et à leur place dans un paysage éditorial largement dominé par les grands groupes. Lors de cette conférence, il est venu présenter son travail et ses réflexions sur la diversité éditoriale, à l’indépendance des éditeurs et aux enjeux actuels du monde du livre.\u003c/p\u003e\u003ch3\u003eLe livre et les grands axes abordés\u003c/h3\u003e\u003cp\u003eLa conférence s’est inscrite dans le prolongement de ses recherches sur l’édition indépendante et la bibliodiversité. Olivier Bessard-Banquy a notamment évoqué Toussaint l’Ouverture, figure historique et symbolique, en lien avec la manière dont certains éditeurs redonnent vie à des textes, des figures ou des voix parfois marginalisées.\u003c/p\u003e\u003cp\u003eUn des axes centraux de son intervention a concerné la coexistence entre grandes maisons d’édition et petits éditeurs littéraires. Il a cité des institutions majeures comme la Bibliothèque de la Pléiade, symbole d’un patrimoine littéraire canonisé, mais aussi de nombreuses maisons indépendantes telles que Gallimard, Denoël, Tristram, ou encore Sabine Wespieser.\u003c/p\u003e\u003cp\u003eIl a également mentionné des collections et maisons plus confidentielles comme Sagittaire, Sirène ou Scorpion, ainsi que des figures éditoriales marquantes comme Jean-Jacques Pauvert, connu pour son audace éditoriale et son engagement en faveur de textes longtemps censurés.\u003c/p\u003e\u003ch3\u003eCe que j’ai retenu de la conférence\u003c/h3\u003e\u003cp\u003eCe qui est fortement ressorti de cette conférence, a été l’idée que les petits éditeurs ont joué un rôle essentiel dans la vitalité littéraire. Contrairement aux grandes maisons, souvent soumises à des impératifs économiques forts, les éditeurs indépendants ont pris davantage de risques, ont défendu des textes singuliers et ont accompagné les auteurs sur le long terme.\u003c/p\u003e\u003cp\u003eJ’ai également retenu l’importance de la bibliodiversité, c’est-à-dire la nécessité de préserver une pluralité de voix, de styles et de formes littéraires. Olivier Bessard-Banquy a montré que sans ces éditeurs indépendants, de nombreux textes n’auraient tout simplement pas existé dans l’espace public.\u003c/p\u003e\u003cp\u003eEnfin, la conférence a mis en lumière le travail souvent invisible de l’éditeur : sélection des manuscrits, accompagnement des auteurs, choix esthétiques et engagement personnel. Cela a donné une vision plus humaine et plus engagée du monde de l’édition, loin d’une logique uniquement commerciale.\u003c/p\u003e\u003ch3\u003eConclusion\u003c/h3\u003e\u003cp\u003eCette conférence m’a permis de mieux comprendre les enjeux du secteur éditorial et de mesurer l’importance des petites maisons d’édition dans la transmission de la littérature. Elle a montré que l’édition n’est pas seulement une industrie, mais aussi un acte culturel et intellectuel, porté par des choix, des convictions et une véritable passion pour les textes.\u003c/p\u003e",
     "corps": "courant",
     "colonnes": 2,
     "largeur": "large",
     "fond": "",
     "masque": false
    }
   ],
   "ficheTitre": "Repères"
  },
  {
   "id": "j_entretien",
   "titre": "Un entretien métier",
   "adresse": "un-entretien-metier",
   "sousTitre": "Pendant mon stage au Groupe Delcourt",
   "annee": "2026",
   "categories": [
    "Rendez-vous"
   ],
   "cadre": "Compte rendu d’entretien, première année",
   "resume": "",
   "couverture": null,
   "fiche": [
    {
     "libelle": "Intervenant",
     "valeur": "[son poste ?]"
    },
    {
     "libelle": "Sujet",
     "valeur": "Le métier : compétences, défis, études"
    },
    {
     "libelle": "Nature",
     "valeur": "Compte rendu d’entretien"
    }
   ],
   "masque": true,
   "vedette": false,
   "blocs": [
    {
     "id": "b_en_texte",
     "type": "texte",
     "html": "\u003cp\u003e[Trame préparée par un assistant d’IA (Claude) d’après ton carnet (J35) : rédige toi-même le compte rendu, avec tes mots, au lieu de retoucher cette trame. Même masqué, ce texte se lit dans le fichier public contenu.js : pas de nom, pas de chiffre de salaire, pas de poste précis qui ferait reconnaître la personne. Demande-lui son accord avant de publier.]\u003c/p\u003e\u003cp\u003e[à rédiger : qui tu as rencontré, quand, où, et pourquoi cet entretien]\u003c/p\u003e\u003ch3\u003eLes questions préparées\u003c/h3\u003e\u003col\u003e\u003cli\u003eQuelles sont les compétences les plus recherchées [?]\u003c/li\u003e\u003cli\u003e[?] quoi les progrès/défis du métier\u003c/li\u003e\u003cli\u003eVous cherchez comment ? En manga à publier ?\u003c/li\u003e\u003cli\u003eQuels genres fonctionnent mieux ?\u003c/li\u003e\u003cli\u003eQuelle étude avez-vous faite ?\u003c/li\u003e\u003cli\u003eSalaire\u003c/li\u003e\u003c/ol\u003e\u003ch3\u003eMes notes (à rédiger)\u003c/h3\u003e\u003cp\u003e[Tes notes de J35 telles que transcrites, dans l’ordre du carnet ; [?] = lecture incertaine.]\u003c/p\u003e\u003cul\u003e\u003cli\u003eEditeur → Contrat [?] → Réaliser → Auteur\u003c/li\u003e\u003cli\u003ecoordinateur édito\u003c/li\u003e\u003cli\u003eTrames [?] qui existe pas [?] → veut\u003c/li\u003e\u003cli\u003eduration : soit selon Trames [?]\u003c/li\u003e\u003cli\u003eEtudier même → faire une offre\u003c/li\u003e\u003cli\u003eGraphite l’attend Trames → intérieur\u003c/li\u003e\u003cli\u003eSe réveille chercher dans son [?]\u003c/li\u003e\u003cli\u003eVeille de fils etc coordinateur entre tout le monde. [?]\u003c/li\u003e\u003cli\u003eFiltrer les idées chez [?]\u003c/li\u003e\u003cli\u003eCEP = coût d’exploitation prévisionnel [à vérifier : le terme courant est « compte d’exploitation prévisionnel »]\u003c/li\u003e\u003cli\u003eAuteur → voir si prend le contrat [?]\u003c/li\u003e\u003cli\u003e[?] : relire xérographie [?] cahiers, les [?] numérique (Delcourt) couvert le début.\u003c/li\u003e\u003cli\u003e5) Loge, CV [?]\u003cbr\u003emission et métier des jeunes\u003cbr\u003eL’accès Prix / English / [?]\u003cbr\u003emétier édition.\u003c/li\u003e\u003cli\u003e1) – Vérifier faire de son projet personnel\u003cbr\u003emais rester sur publique. à publier\u003cbr\u003eque ce qu’on aime aussi type universelle [?]\u003cbr\u003econserver de la publique / auteur, Réajuster\u003cbr\u003erelation travail\u003c/li\u003e\u003cli\u003e– Créabilité au sens large, graphique relié\u003cbr\u003eréunis en gestion. Reste dans\u003c/li\u003e\u003cli\u003e– Son grand (délégier langues étrangères) Anglais\u003cbr\u003edans le formaction [?] Japonais → manga\u003c/li\u003e\u003cli\u003eSalaire : Assistant → année.\u003cbr\u003e[deux lignes de chiffres : non reprises, à ne pas publier]\u003c/li\u003e\u003cli\u003e[?] collect → % de vente\u003c/li\u003e\u003c/ul\u003e\u003cp\u003e[à rédiger : ses réponses, avec tes mots, d’après ces notes et tes souvenirs]\u003c/p\u003e\u003ch3\u003eCe que j’en retiens\u003c/h3\u003e\u003cp\u003e[à rédiger : ce que tu en retiens pour ton projet professionnel]\u003c/p\u003e\u003ch3\u003eConclusion\u003c/h3\u003e\u003cp\u003e[à rédiger : ta conclusion, en deux ou trois phrases]\u003c/p\u003e",
     "corps": "courant",
     "colonnes": 2,
     "largeur": "large",
     "fond": "",
     "masque": false
    }
   ],
   "ficheTitre": "Repères"
  }
 ],
 "introuvable": {
  "titre": "Page blanche",
  "texte": "Cette page n’a pas été imprimée, ou elle a changé d’adresse."
 },
 "pied": {
  "colophon": "Composé en Bricolage Grotesque et en Newsreader. Site édité avec Marbre, version bêta.",
  "mentions": "Travaux d’étudiant. Les images de tiers reproduites dans les exercices — photographies, illustrations, couvertures — restent la propriété de leurs auteurs."
 },
 "dossier": {
  "mention": "BTS Édition, École Estienne — présentation des activités professionnelles"
 }
};
