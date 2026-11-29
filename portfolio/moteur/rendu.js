/* Portfolio — le rendu.
   Transforme le fichier de contenu (contenu.js) en pages HTML.

   Ce fichier est PUR : ni DOM, ni window, ni réseau. Des chaînes en entrée,
   des chaînes en sortie. C'est ce qui lui permet de tourner à trois endroits
   avec exactement le même résultat :
     - dans Node, pour fabriquer les pages (outils/construire.mjs) ;
     - dans le navigateur du visiteur, pour passer d'une page à l'autre ;
     - dans l'éditeur Marbre, pour l'aperçu et pour la publication.

   POUR AJOUTER UNE OPTION au site : ajouter un champ dans le registre concerné
   (PF.BLOCS, PF.APPARENCE…), s'en servir dans la fonction de rendu, la styler
   dans style.css. L'éditeur lit ces registres et fabrique ses formulaires tout
   seul : il n'y a rien à modifier de son côté. */
(function (racine) {
  'use strict';

  var PF = { version: '0.6.3' };

  /* ═══════════════ OUTILS ═══════════════ */

  function echapper(t) {
    return String(t === undefined || t === null ? '' : t)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  var attr = echapper;

  function identifiant(prefixe) {
    var s = '';
    var c = 'abcdefghijkmnpqrstuvwxyz23456789';
    for (var i = 0; i < 7; i++) s += c.charAt(Math.floor(Math.random() * c.length));
    return (prefixe || 'x') + '_' + s;
  }

  /* Empreinte courte du contenu (FNV-1a 32 bits) : sert à savoir si une page
     pré-rendue correspond encore aux données, et à périmer les caches. */
  function empreinte(site) {
    var s = typeof site === 'string' ? site : JSON.stringify(site);
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return ('0000000' + h.toString(16)).slice(-8);
  }

  /* « À propos » → « a-propos » */
  function adresseDepuis(texte) {
    var s = String(texte || '').toLowerCase();
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    s = s.replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/['’]/g, '-');
    return s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  }

  var ADRESSES_RESERVEES = ['projets', 'medias', 'moteur', 'marbre', 'polices', 'outils', 'editeur', '404', 'index', 'dossier'];

  function copie(o) { return JSON.parse(JSON.stringify(o)); }

  /* ═══════════════ TYPOGRAPHIE FRANÇAISE ═══════════════ */

  var FINE = '\u202F', INSEC = '\u00A0';

  /* Sur un texte SANS balise. Ne touche ni aux adresses web ni aux courriels. */
  function typo(texte) {
    var t = String(texte === undefined || texte === null ? '' : texte);
    if (!t) return t;
    return t
      /* les points de suspension, l'apostrophe */
      .replace(/\.\.\./g, '…')
      .replace(/(\S)'/g, '$1’').replace(/^'/, '’')
      /* guillemets droits appariés → guillemets français */
      .replace(/"([^"\n]{1,400})"/g, '«' + INSEC + '$1' + INSEC + '»')
      /* espaces à l'intérieur des guillemets français */
      .replace(/«[ \u00A0\u202F]*/g, '«' + INSEC).replace(/[ \u00A0\u202F]*»/g, INSEC + '»')
      /* fine insécable avant ; ! ? — sauf dans une adresse (précédé de / ou de =) */
      .replace(/([^\s\/=&?!;:])[ \u00A0\u202F]?([;!?])(?=[\s\u00A0»)\]…]|$)/g, '$1' + FINE + '$2')
      /* insécable avant : — sauf heure (14:30) et adresse (http:) */
      .replace(/([^\s\d\/])[ \u00A0\u202F]?:(?=[\s\u00A0]|$)/g, function (m, avant, pos, tout) {
        var debut = tout.lastIndexOf(' ', pos) + 1;
        if (/^(https?|mailto|tel|page|projet)$/i.test(tout.slice(debut, pos + 1))) return m;
        return avant + INSEC + ':';
      })
      /* insécable avant € et %, après nº et p. */
      .replace(/(\d)[ \u202F]?([€%])/g, '$1' + INSEC + '$2')
      .replace(/\b(n[ºo°]|p\.|pp\.)[ ](?=\d)/gi, function (m, a) { return a + INSEC; })
      /* un nombre et son unité ne se séparent pas */
      .replace(/(\d)[ ](mm|cm|g|pages?|exemplaires|visuels|ans|h)\b/g, '$1' + INSEC + '$2')
      .replace(/(\d)[ ]×[ ](\d)/g, '$1' + INSEC + '×' + INSEC + '$2')
      /* tiret d'incise : insécable du bon côté */
      .replace(/ ([—–]) /g, INSEC + '$1 ');
  }

  /* Même chose sur du HTML : on ne touche qu'au texte, jamais aux balises — ni aux entités (&amp; &lt; &#8217;…), dont
     le point-virgule n'est pas une ponctuation : « Texte &amp; image » devenait « Texte & ; image ». */
  var ENTITE = /^&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);$/i;
  function typoRiche(html) {
    return String(html || '').replace(/&nbsp;/g, INSEC).split(/(<[^>]+>|&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);)/i).map(function (m) {
      return m.charAt(0) === '<' || ENTITE.test(m) ? m : typo(m);
    }).join('');
  }

  /* ═══════════════ NETTOYAGE DU TEXTE RICHE ═══════════════ */

  var EN_LIGNE = { b: 1, strong: 1, i: 1, em: 1, u: 1, s: 1, sup: 1, sub: 1, br: 1, a: 1, span: 1, mark: 1 };
  var EN_BLOC = { p: 1, h3: 1, h4: 1, ul: 1, ol: 1, li: 1, blockquote: 1 };
  var A_VIDER = { script: 1, style: 1, iframe: 1, object: 1, embed: 1, svg: 1, math: 1, template: 1, noscript: 1, head: 1, title: 1 };
  var SYNONYMES = { div: 'p', h1: 'h3', h2: 'h3', h5: 'h4', h6: 'h4', strike: 's', del: 's' };

  /* Une adresse web ou électronique tapée sans son « https:// » ou son « mailto: » (« www.exemple.fr »,
     « exemple.fr/page », « prenom@exemple.fr ») : prise pour un chemin du site, elle menait à une page introuvable.
     externe : la cible ne peut pas être une page du site (un réseau) — ce qui ne ressemble pas à une adresse est écarté. */
  var FICHIER_CONNU = /\.(html?|pdf|jpe?g|png|webp|gif|svg|avif|ico|mp4|webm|mov|mp3|wav|zip|docx?|xlsx?|pptx?|txt|md|js|css|json|xml|woff2?|ttf|otf)$/i;
  function avecSchema(h, externe) {
    if (/^[^\s\/@?#]+@[^\s\/@?#]+\.[a-z]{2,}$/i.test(h)) return 'mailto:' + h;
    var premier = h.split(/[\/?#]/)[0];
    var domaine = /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(premier) && !FICHIER_CONNU.test(premier);
    if (/^www\./i.test(h) || domaine) return 'https://' + h;
    return externe ? '' : h;
  }

  function lienSur(href, externe) {
    var h = String(href || '').replace(/[\u0000-\u0020]+/g, '').trim();
    if (!h) return '';
    if (/^(https?:\/{0,2}|mailto:|tel:)$/i.test(h)) return '';      // le schéma seul (« https:// » laissé tel quel) : pas d'adresse
    if (/^(https?:|mailto:|tel:|page:|projet:)/i.test(h)) return externe && /^(page|projet):/i.test(h) ? '' : String(href).trim();
    if (/^[a-z][a-z0-9+.-]*:/i.test(h)) return '';          // javascript:, data:, vbscript:…
    return avecSchema(String(href).trim(), externe);        // chemin relatif, ancre — ou adresse tapée sans son schéma
  }

  function lireAttribut(balise, nom) {
    var m = new RegExp('\\s' + nom + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(balise);
    if (!m) return null;
    var v = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : m[4]);
    return v.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  }

  /* mode 'ligne' : mise en forme de caractère seulement (un titre, une légende).
     mode 'long'  : paragraphes, intertitres, listes en plus. */
  function nettoyer(html, mode) {
    var long = mode === 'long';
    var sortie = '', vider = 0, pile = [];
    var jetons = String(html === undefined || html === null ? '' : html)
      .match(/<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+|</g) || [];

    function fermerJusqua(nom) {
      var i = pile.lastIndexOf(nom);
      if (i < 0) return;
      while (pile.length > i) sortie += '</' + pile.pop() + '>';
    }

    jetons.forEach(function (j) {
      if (j.indexOf('<!--') === 0) return;
      if (j.charAt(0) !== '<' || j === '<') {
        if (vider) return;
        sortie += j.replace(/&(?!(#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);)/gi, '&amp;')
          .replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/&nbsp;/g, INSEC);
        return;
      }
      var fermante = j.charAt(1) === '/';
      var nom = (/^<\/?([a-zA-Z0-9]+)/.exec(j) || [])[1];
      if (!nom) return;
      nom = nom.toLowerCase();
      if (A_VIDER[nom]) { vider += fermante ? -1 : (/\/>$/.test(j) ? 0 : 1); if (vider < 0) vider = 0; return; }
      if (vider) return;
      if (SYNONYMES[nom]) nom = SYNONYMES[nom];

      var bloc = !!EN_BLOC[nom];
      if (bloc && !long) {                       // en ligne : un bloc devient un saut de ligne
        if (!fermante && sortie && !/<br>$/.test(sortie)) sortie += '<br>';
        return;
      }
      if (!EN_LIGNE[nom] && !bloc) return;       // balise inconnue : on garde son contenu, pas elle

      if (nom === 'br') { sortie += '<br>'; return; }
      if (fermante) { fermerJusqua(nom); return; }

      var ouvrante = '<' + nom;
      if (nom === 'a') {
        var h = lienSur(lireAttribut(j, 'href'));
        if (!h) return;
        ouvrante += ' href="' + attr(h) + '"';
      } else if (nom === 'span') {
        if (!/\bpf-ton\b/.test(lireAttribut(j, 'class') || '')) return;   // seul le « ton direct » est admis
        ouvrante += ' class="pf-ton"';
      }
      /* un paragraphe ne s'imbrique pas dans un paragraphe */
      if (nom === 'p' || nom === 'h3' || nom === 'h4') ['p', 'h3', 'h4'].forEach(function (n) { fermerJusqua(n); });
      if (nom === 'li') fermerJusqua('li');
      sortie += ouvrante + '>';
      pile.push(nom);
    });
    while (pile.length) sortie += '</' + pile.pop() + '>';

    sortie = sortie.replace(/<(p|h3|h4|li|blockquote)>(\s|<br>)*<\/\1>/g, '').replace(/(<br>\s*){3,}/g, '<br><br>');
    if (!long) sortie = sortie.replace(/^(\s*<br>)+|(<br>\s*)+$/g, '');
    return sortie.trim();
  }

  function sansBalises(html) {
    return String(html || '').replace(/<br\s*\/?>/gi, ' ').replace(/<\/(p|h3|h4|li)>/gi, ' ').replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ').trim();
  }

  /* ═══════════════ COULEURS ═══════════════ */

  function rvb(hex) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h.replace(/(.)/g, '$1$1');
    if (!/^[0-9a-f]{6}$/i.test(h)) return null;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function luminance(hex) {
    var c = rvb(hex); if (!c) return 0;
    var l = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
  }
  /* Rapport de contraste WCAG : 4,5 au moins pour du texte courant. */
  function contraste(a, b) {
    var la = luminance(a), lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }
  function couleurSure(v, repli) { return rvb(v) ? '#' + String(v).replace('#', '').toLowerCase() : repli; }

  /* ═══════════════ REGISTRES ═══════════════ */

  /* Les couples de polices livrés avec le site (fichiers dans polices/). */
  var DUOS = {
    atelier: {
      nom: 'Atelier', note: 'Une linéale de caractère pour les titres, une réale de presse pour lire.',
      titre: { famille: 'Bricolage Grotesque', pile: '"Bricolage Grotesque", "Arial Narrow", Arial, sans-serif', graisse: 800, chasse: 78, casse: 'uppercase', interlettre: '-0.015em' },
      texte: { famille: 'Newsreader', pile: '"Newsreader", Georgia, "Times New Roman", serif' },
      etiquette: { pile: '"Bricolage Grotesque", Arial, sans-serif' },
      fichiers: ['polices/bricolage-grotesque.woff2', 'polices/newsreader.woff2']
    },
    edition: {
      nom: 'Maison d’édition', note: 'Une elzévir grasse et chaleureuse, une linéale sobre.',
      titre: { famille: 'Young Serif', pile: '"Young Serif", Georgia, serif', graisse: 400, chasse: 100, casse: 'none', interlettre: '-0.01em' },
      texte: { famille: 'Instrument Sans', pile: '"Instrument Sans", "Helvetica Neue", Arial, sans-serif' },
      etiquette: { pile: '"Instrument Sans", Arial, sans-serif' },
      fichiers: ['polices/young-serif.woff2', 'polices/instrument-sans.woff2']
    },
    garamont: {
      nom: 'Garamont', note: 'La garalde des Estienne, pour tout — italiques et petites capitales comprises.',
      titre: { famille: 'EB Garamond', pile: '"EB Garamond", Garamond, Georgia, serif', graisse: 500, chasse: 100, casse: 'none', interlettre: '-0.01em' },
      texte: { famille: 'EB Garamond', pile: '"EB Garamond", Garamond, Georgia, serif' },
      etiquette: { pile: '"Instrument Sans", Arial, sans-serif' },
      fichiers: ['polices/eb-garamond.woff2', 'polices/instrument-sans.woff2']
    },
    revue: {
      nom: 'Revue', note: 'Une didone de titrage très contrastée, une linéale humaniste.',
      titre: { famille: 'Gloock', pile: '"Gloock", "Bodoni MT", Georgia, serif', graisse: 400, chasse: 100, casse: 'none', interlettre: '-0.01em' },
      texte: { famille: 'Hanken Grotesk', pile: '"Hanken Grotesk", "Helvetica Neue", Arial, sans-serif' },
      etiquette: { pile: '"Hanken Grotesk", Arial, sans-serif' },
      fichiers: ['polices/gloock.woff2', 'polices/hanken-grotesk.woff2']
    },
    affiche: {
      nom: 'Affiche', note: 'Une étroite de titrage façon affiche de cinéma, une linéale de travail.',
      titre: { famille: 'Big Shoulders Display', pile: '"Big Shoulders Display", Impact, "Arial Narrow", sans-serif', graisse: 800, chasse: 100, casse: 'uppercase', interlettre: '0' },
      texte: { famille: 'Work Sans', pile: '"Work Sans", "Helvetica Neue", Arial, sans-serif' },
      etiquette: { pile: '"Work Sans", Arial, sans-serif' },
      fichiers: ['polices/big-shoulders-display.woff2', 'polices/work-sans.woff2']
    },
    tapuscrit: {
      nom: 'Tapuscrit', note: 'Le manuscrit tapé à la machine, avant la composition.',
      titre: { famille: 'Courier Prime', pile: '"Courier Prime", "Courier New", monospace', graisse: 700, chasse: 100, casse: 'none', interlettre: '-0.02em' },
      texte: { famille: 'Courier Prime', pile: '"Courier Prime", "Courier New", monospace' },
      etiquette: { pile: '"Courier Prime", "Courier New", monospace' },
      fichiers: ['polices/courier-prime.woff2']
    }
  };

  /* Des accords papier / encre / ton direct, nommés comme à l'imprimerie. */
  var PAPIERS = [
    { nom: 'Noir et rouge', note: 'L’accord des premiers imprimeurs : le texte au noir, les rubriques au rouge.', papier: '#ffffff', encre: '#000000', ton: '#e30613' },
    { nom: 'Bleu d’ozalid', note: 'Le bleu des épreuves de contrôle.', papier: '#ffffff', encre: '#0a0a0a', ton: '#1f3fd8' },
    { nom: 'Bouffant', note: 'Un papier ivoire, une encre adoucie, un ton sépia.', papier: '#f3efe4', encre: '#1c1a17', ton: '#9a4a1e' },
    { nom: 'Recyclé', note: 'Un gris de papier recyclé, un vert de presse.', papier: '#e9e8e3', encre: '#141414', ton: '#0c7a43' },
    { nom: 'Kraft', note: 'Le brun de l’emballage, le noir qui tient.', papier: '#d9c3a0', encre: '#15110c', ton: '#b3261e' },
    { nom: 'Jaune primaire', note: 'Le troisième encrier de la quadri, en aplat.', papier: '#ffffff', encre: '#000000', ton: '#f2c200' },
    { nom: 'Rose saumon', note: 'Le papier des pages économiques.', papier: '#fbe9dc', encre: '#1a1512', ton: '#0f5e9c' },
    { nom: 'Teinté masse', note: 'Un papier noir, une encre blanche.', papier: '#0c0c0c', encre: '#f4f2ec', ton: '#ff4a3d' }
  ];

  /* Les automatisations : « Quand… alors… » */
  var MOUVEMENT = {
    ouverture: {
      nom: 'À l’ouverture du site', aide: 'Joué une seule fois, à la première page vue.',
      effets: {
        calage: { nom: 'Calage des couleurs', description: 'Le titre arrive hors repérage — cyan, magenta, jaune — puis se cale au noir.' },
        composition: { nom: 'Composition', description: 'Le titre se compose lettre à lettre, comme dans un composteur.' },
        fondu: { nom: 'Fondu', description: 'La page monte doucement du blanc.' }
      }
    },
    changement: {
      nom: 'Quand on change de page',
      effets: {
        feuille: { nom: 'Feuille', description: 'Une feuille passe devant l’écran et découvre la page suivante.' },
        fondu: { nom: 'Fondu enchaîné', description: 'La page s’efface, la suivante apparaît.' },
        glisse: { nom: 'Glissement', description: 'La nouvelle page arrive par le bas.' }
      }
    },
    apparition: {
      nom: 'Quand un élément entre dans l’écran',
      cibles: [['images', 'les images'], ['titres', 'les titres'], ['textes', 'les textes'], ['blocs', 'tous les blocs']],
      effets: {
        volet: { nom: 'Volet', description: 'L’élément se découvre de haut en bas, comme un cache qu’on retire.' },
        fondu: { nom: 'Fondu', description: 'L’élément apparaît en douceur.' },
        montee: { nom: 'Montée', description: 'L’élément monte de quelques millimètres en apparaissant.' },
        zoom: { nom: 'Mise au point', description: 'L’élément arrive légèrement agrandi, puis se pose.' }
      }
    },
    'survol-projet': {
      nom: 'Quand on survole un projet du sommaire',
      effets: {
        apercu: { nom: 'Aperçu volant', description: 'La couverture du projet suit le pointeur.' },
        reperage: { nom: 'Hors repérage', description: 'Le titre se décale en cyan et magenta, comme une feuille mal calée.' },
        ton: { nom: 'Passage au ton direct', description: 'La ligne prend la couleur d’accent.' }
      }
    },
    'survol-lien': {
      nom: 'Quand on survole un lien',
      effets: {
        souligne: { nom: 'Soulignement tracé', description: 'Le trait se dessine de gauche à droite.' },
        surligne: { nom: 'Surlignage', description: 'Le lien se surligne au ton direct.' }
      }
    },
    defilement: {
      nom: 'Pendant le défilement',
      effets: {
        gamme: { nom: 'Gamme de contrôle', description: 'Une bande de couleurs avance en haut de l’écran : c’est l’avancement de la lecture.' },
        folio: { nom: 'Folio courant', description: 'Le numéro de page de l’image en vue s’affiche en bas de l’écran.' }
      }
    },
    curseur: {
      nom: 'Avec le pointeur',
      effets: {
        repere: { nom: 'Repère de montage', description: 'Une croix de repérage suit le pointeur et s’agrandit sur ce qui se clique.' }
      }
    },
    'fin-de-page': {
      nom: 'En fin de page projet',
      effets: {
        suivant: { nom: 'Projet suivant', description: 'Le projet suivant s’annonce en grand.' }
      }
    }
  };

  var AUTOMATISMES = [
    { cle: 'typographie', type: 'bascule', libelle: 'Typographie française', aide: 'Espaces insécables, guillemets et apostrophes posés tout seuls dans tous les textes.' },
    { cle: 'folios', type: 'bascule', libelle: 'Foliotage automatique', aide: 'Chaque projet reçoit ses numéros de page, recalculés dès qu’on ajoute une image.' },
    { cle: 'tri', type: 'choix', libelle: 'Ordre des projets', options: [['manuel', 'Celui que je choisis'], ['annee', 'Du plus récent au plus ancien'], ['titre', 'Alphabétique']] },
    { cle: 'filtres', type: 'bascule', libelle: 'Filtres par catégorie', aide: 'Fabriqués à partir des catégories des projets.' },
    { cle: 'suivant', type: 'bascule', libelle: 'Lien vers le projet suivant' },
    { cle: 'epreuve', type: 'bascule', libelle: 'Numéro d’épreuve et date de tirage', aide: 'Le numéro augmente tout seul à chaque publication.' },
    { cle: 'millesime', type: 'bascule', libelle: 'Année en cours dans le pied de page' },
    { cle: 'negatif', type: 'choix', libelle: 'Mode négatif', options: [['bouton', 'Un bouton pour le visiteur'], ['auto', 'Selon son appareil, et un bouton'], ['jamais', 'Jamais']] },
    { cle: 'agrandir', type: 'bascule', libelle: 'Agrandir une image au clic' },
    { cle: 'dossier', type: 'bascule', libelle: 'Dossier à imprimer', aide: 'Une page « dossier » rassemble le CV, les projets et les comptes rendus en un seul document, prêt à enregistrer en PDF. Un lien y mène depuis le pied de page.' },
    { cle: 'volume', type: 'choix', libelle: 'Projets en 3D', options: [['toujours', 'Toujours : l’objet remplace l’image'], ['choix', 'Au choix du visiteur : « À plat » ou « En 3D »'], ['jamais', 'Jamais']],
      aide: 'Pour les projets qui ont un objet — livre, cahier ou dépliant. L’objet se règle dans la fiche du projet, groupe « En 3D ».' }
  ];

  var APPARENCE = [
    { groupe: 'Couleurs', champs: [
      { cle: 'papier', type: 'couleur', libelle: 'Papier', aide: 'Le fond des pages.' },
      { cle: 'encre', type: 'couleur', libelle: 'Encre', aide: 'Le texte.' },
      { cle: 'ton', type: 'couleur', libelle: 'Ton direct', aide: 'La couleur d’accent : liens, repères, survols.' }
    ] },
    { groupe: 'Mode négatif', champs: [
      { cle: 'negatif.papier', type: 'couleur', libelle: 'Papier' },
      { cle: 'negatif.encre', type: 'couleur', libelle: 'Encre' },
      { cle: 'negatif.ton', type: 'couleur', libelle: 'Ton direct' }
    ] },
    { groupe: 'Typographie', champs: [
      { cle: 'duo', type: 'duo', libelle: 'Couple de polices' },
      { cle: 'echelle', type: 'nombre', libelle: 'Corps général', min: 0.85, max: 1.2, pas: 0.05 },
      { cle: 'titres', type: 'choix', libelle: 'Force des titres', options: [['calme', 'Calmes'], ['francs', 'Francs'], ['geants', 'Géants']] }
    ] },
    { groupe: 'Mise en page', champs: [
      { cle: 'marges', type: 'choix', libelle: 'Marges', options: [['serrees', 'Serrées'], ['normales', 'Normales'], ['amples', 'Amples']] },
      { cle: 'angles', type: 'nombre', libelle: 'Arrondi des angles', min: 0, max: 24, pas: 1, unite: 'px' },
      { cle: 'presentation', type: 'choix', libelle: 'Présentation des images', options: [['page', 'Comme des feuilles (filet et ombre)'], ['nue', 'Nues']] },
      { cle: 'reperes', type: 'bascule', libelle: 'Traits de coupe aux coins de l’écran' },
      { cle: 'entete', type: 'choix', libelle: 'En-tête', options: [['fixe', 'Toujours visible'], ['libre', 'Défile avec la page']] }
    ] },
    { groupe: 'Avancé', champs: [
      { cle: 'css', type: 'code', libelle: 'CSS personnalisé', aide: 'Ajouté après tout le reste. Pour qui sait.' }
    ] }
  ];

  var CHAMPS_PROJET = [
    { cle: 'titre', type: 'texte', libelle: 'Titre', enPlace: true },
    { cle: 'sousTitre', type: 'texte', libelle: 'Sous-titre', enPlace: true },
    { cle: 'annee', type: 'texte', libelle: 'Année', aide: 'Par exemple « 2026 » ou « 2025 — 2026 ».' },
    { cle: 'cadre', type: 'texte', libelle: 'Cadre', aide: 'Projet professionnel, exercice, stage…' },
    { cle: 'categories', type: 'mots', libelle: 'Catégories' },
    { cle: 'resume', type: 'long', libelle: 'Résumé', aide: 'Une à trois phrases : il sert aussi aux moteurs de recherche.', enPlace: true },
    { cle: 'couverture', type: 'image', libelle: 'Image de couverture' },
    { cle: 'ficheTitre', type: 'texte', libelle: 'Titre de la fiche', aide: '« Fiche technique » pour un livre, « Repères » pour un compte rendu…' },
    { cle: 'fiche', type: 'liste', libelle: 'Lignes de la fiche', libelleLigne: 'libelle', champs: [
      { cle: 'libelle', type: 'texte', libelle: 'Caractéristique' }, { cle: 'valeur', type: 'texte', libelle: 'Valeur' }] },
    { cle: 'adresse', type: 'adresse', libelle: 'Adresse de la page' },
    { cle: 'vedette', type: 'bascule', libelle: 'Projet vedette' },
    { cle: 'masque', type: 'bascule', libelle: 'Masquer ce projet' },
    /* masqué, le projet n'est ni sur le site ni au dossier : la case n'y aurait aucun effet, on ne la propose pas */
    { cle: 'dossier', type: 'bascule', libelle: 'Dans le dossier à imprimer', si: { cle: 'masque', vaut: false }, aide: 'Décoché, le projet reste sur le site, mais il n’est pas repris dans le PDF pour le jury.' },
    { groupe: 'En 3D', champs: [
      { cle: 'volume.objet', type: 'choix', libelle: 'L’objet', options: [['', 'Aucun'], ['livre', 'Livre'], ['cahier', 'Cahier'], ['depliant', 'Dépliant']],
        aide: 'Le projet se manipule alors en volume. Livre : une couverture à plat, repliée autour de ses pages. Cahier : des pages qui se tournent. Dépliant : des volets en accordéon.' },
      { cle: 'volume.images', type: 'images', libelle: 'Les images de l’objet', si: { cle: 'volume.objet', vaut: ['livre', 'cahier', 'depliant'] },
        aide: 'Livre : la couverture à plat (quatrième, dos et première sur une même image) ; plusieurs images font plusieurs livres côte à côte. Cahier : les pages intérieures, dans l’ordre. Dépliant : les volets, un par image ou en bandes.' },
      { cle: 'volume.dehors', type: 'image', libelle: 'L’extérieur du cahier, à plat', si: { cle: 'volume.objet', vaut: 'cahier' }, aide: 'Facultatif. La dernière page à gauche, la première à droite.' },
      { cle: 'volume.pages', type: 'choix', libelle: 'Chaque image est', options: [['doubles', 'Une double page'], ['simples', 'Une page seule']], si: { cle: 'volume.objet', vaut: 'cahier' } },
      { cle: 'volume.debut', type: 'choix', libelle: 'La première image est', options: [['gauche', 'Une page de gauche'], ['droite', 'Une page de droite']], si: [{ cle: 'volume.objet', vaut: 'cahier' }, { cle: 'volume.pages', vaut: 'simples' }] },
      { cle: 'volume.largeur', type: 'nombre', libelle: 'Largeur d’une page ou d’un volet', min: 0, max: 600, pas: 1, unite: 'mm', si: { cle: 'volume.objet', vaut: ['livre', 'depliant'] } },
      { cle: 'volume.hauteur', type: 'nombre', libelle: 'Hauteur d’un volet', min: 0, max: 600, pas: 1, unite: 'mm', si: { cle: 'volume.objet', vaut: 'depliant' }, aide: 'Avec la largeur, elle sert à découper une bande en volets. À 0 : un volet par image.' },
      { cle: 'volume.epaisseur', type: 'nombre', libelle: 'Épaisseur du dos', min: 0, max: 120, pas: 1, unite: 'mm', si: { cle: 'volume.objet', vaut: 'livre' }, aide: 'Avec la largeur de la page, elle donne son épaisseur au livre. À 0 : c’est la largeur du dos sur l’image qui compte.' },
      { cle: 'volume', type: 'reperes', libelle: 'Les repères sur l’image', si: { cle: 'volume.objet', vaut: ['livre', 'cahier', 'depliant'] },
        aide: 'Ils écartent les marges et les traits de coupe : l’objet ne garde que le format fini. Au clavier : les flèches déplacent le trait d’un dixième de pour cent, Maj + flèches d’un point.' },
      { cle: 'volume.ouverture', type: 'choix', libelle: 'En arrivant sur la page', options: [['plat', 'Montrer l’image'], ['volume', 'Montrer l’objet']], si: { cle: 'volume.objet', vaut: ['livre', 'cahier', 'depliant'] },
        aide: 'Ne compte que si le visiteur a le choix (onglet Mouvement, « Projets en 3D »).' }
    ] }
  ];
  var CHAMPS_PAGE = [
    { cle: 'titre', type: 'texte', libelle: 'Nom de la page' },
    { cle: 'adresse', type: 'adresse', libelle: 'Adresse de la page' },
    { cle: 'description', type: 'long', libelle: 'Description', aide: 'Pour les moteurs de recherche et les aperçus de partage.' },
    { cle: 'masquee', type: 'bascule', libelle: 'Masquer cette page' },
    { cle: 'dossier', type: 'choix', libelle: 'Dans le dossier à imprimer', options: [['', 'Absente'], ['debut', 'Avant les projets'], ['fin', 'Après les projets']],
      aide: 'Le dossier reprend les textes, tableaux et images de la page. Le CV se place avant les projets.' }
  ];
  var CHAMPS_SITE = [
    { groupe: 'Le site', champs: [
      { cle: 'site.titre', type: 'texte', libelle: 'Nom du site' },
      { cle: 'site.signature', type: 'texte', libelle: 'Signature', aide: 'La ligne sous le nom.' },
      { cle: 'site.description', type: 'long', libelle: 'Description' },
      { cle: 'site.pastille', type: 'texte', libelle: 'Lettres de l’icône d’onglet' },
      { cle: 'site.partage', type: 'image', libelle: 'Image d’aperçu de partage' },
      { cle: 'site.domaine', type: 'texte', libelle: 'Nom de domaine', aide: 'Par exemple « clovisguignard.fr », une fois acheté.' },
      { cle: 'site.indexation', type: 'bascule', libelle: 'Visible dans les moteurs de recherche' }
    ] },
    { groupe: 'Coordonnées', champs: [
      { cle: 'identite.prenom', type: 'texte', libelle: 'Prénom' },
      { cle: 'identite.nom', type: 'texte', libelle: 'Nom' },
      { cle: 'identite.courriel', type: 'texte', libelle: 'Adresse électronique' },
      { cle: 'identite.ville', type: 'texte', libelle: 'Ville' },
      { cle: 'identite.reseaux', type: 'liste', libelle: 'Réseaux', libelleLigne: 'nom', champs: [
        { cle: 'nom', type: 'texte', libelle: 'Nom' }, { cle: 'url', type: 'texte', libelle: 'Adresse' }] },
      { cle: 'identite.cv', type: 'fichier', libelle: 'CV (PDF)', accepte: 'application/pdf' }
    ] },
    { groupe: 'Dossier à imprimer', champs: [
      { cle: 'dossier.mention', type: 'texte', libelle: 'Mention de couverture', aide: 'Par exemple « Épreuve U6.2 — Présentation des activités professionnelles ». Vide : la signature du site.' }
    ] },
    { groupe: 'Pied de page', champs: [
      { cle: 'pied.colophon', type: 'riche', libelle: 'Colophon' },
      { cle: 'pied.mentions', type: 'riche', libelle: 'Mentions' }
    ] },
    { groupe: 'Page introuvable', champs: [
      { cle: 'introuvable.titre', type: 'texte', libelle: 'Titre' },
      { cle: 'introuvable.texte', type: 'long', libelle: 'Texte' }
    ] }
  ];

  var DEFAUT_AUTOMATISMES = { typographie: true, folios: true, tri: 'manuel', filtres: true, suivant: true, epreuve: true, millesime: true, negatif: 'bouton', agrandir: true, volume: 'toujours', dossier: true };
  var DEFAUT_APPARENCE = {
    papier: '#ffffff', encre: '#000000', ton: '#e30613',
    negatif: { papier: '#0c0c0c', encre: '#f4f2ec', ton: '#ff4a3d' },
    duo: 'atelier', polices: [], echelle: 1, titres: 'francs', marges: 'normales', angles: 0,
    presentation: 'page', reperes: true, entete: 'fixe', css: ''
  };
  /* L'objet 3D d'un projet. Les repères x1…y2 sont en pour cent de l'image. */
  var DEFAUT_VOLUME = { objet: '', images: [], dehors: null, pages: 'doubles', debut: 'gauche', largeur: 0, hauteur: 0, epaisseur: 0,
    x1: 0, x2: 50, x3: 50, x4: 100, y1: 0, y2: 100, ouverture: 'plat' };
  var DEFAUT_MOUVEMENT = [
    { quand: 'ouverture', alors: 'calage' },
    { quand: 'changement', alors: 'feuille' },
    { quand: 'apparition', alors: 'volet', cible: 'images' },
    { quand: 'survol-projet', alors: 'apercu' },
    { quand: 'survol-lien', alors: 'souligne' },
    { quand: 'defilement', alors: 'gamme' },
    { quand: 'defilement', alors: 'folio' },
    { quand: 'fin-de-page', alors: 'suivant' }
  ];

  /* ═══════════════ NORMALISATION ═══════════════ */

  function vide() {
    return normaliser({
      format: 1,
      site: { titre: 'Mon portfolio' },
      pages: [{ titre: 'Accueil', adresse: '', blocs: [] }]
    });
  }

  function completer(objet, defauts) {
    Object.keys(defauts).forEach(function (k) {
      if (objet[k] === undefined || objet[k] === null) objet[k] = copie(defauts[k]);
    });
    return objet;
  }

  /* Complète ce qui manque et répare ce qui est bancal, sans jamais rien jeter
     de ce que l'auteur a écrit. Rend le MÊME objet. */
  function normaliser(site) {
    if (!site || typeof site !== 'object') site = {};
    site.format = 1;
    site.meta = completer(site.meta || {}, { epreuve: 1, tireLe: '2026-01-01T00:00:00.000Z', par: '' });
    site.publication = completer(site.publication || {}, { depot: '', branche: 'main', dossier: '' });
    site.site = completer(site.site || {}, { titre: 'Portfolio', signature: '', description: '', langue: 'fr', domaine: '', partage: null, pastille: '', indexation: true });
    site.identite = completer(site.identite || {}, { prenom: '', nom: '', courriel: '', ville: '', reseaux: [], cv: '' });
    site.apparence = completer(site.apparence || {}, DEFAUT_APPARENCE);
    site.apparence.negatif = completer(site.apparence.negatif || {}, DEFAUT_APPARENCE.negatif);
    if (!DUOS[site.apparence.duo]) site.apparence.duo = 'atelier';
    site.automatismes = completer(site.automatismes || {}, DEFAUT_AUTOMATISMES);
    /* « Projets en 3D » a d'abord été un simple oui / non */
    if (site.automatismes.volume === true) site.automatismes.volume = 'choix';
    if (['toujours', 'choix', 'jamais'].indexOf(site.automatismes.volume) < 0) site.automatismes.volume = site.automatismes.volume ? 'toujours' : 'jamais';
    if (!Array.isArray(site.mouvement)) site.mouvement = copie(DEFAUT_MOUVEMENT);
    site.introuvable = completer(site.introuvable || {}, { titre: 'Page blanche', texte: 'Cette page n’a pas été imprimée, ou elle a changé d’adresse.' });
    site.pied = completer(site.pied || {}, { colophon: '', mentions: '' });
    site.dossier = completer(site.dossier && typeof site.dossier === 'object' ? site.dossier : {}, { mention: '' });
    if (!Array.isArray(site.pages)) site.pages = [];
    if (!Array.isArray(site.projets)) site.projets = [];
    if (!Array.isArray(site.menu)) site.menu = [];

    var ids = {};
    function id(objet, prefixe) {
      if (!objet.id || ids[objet.id]) objet.id = identifiant(prefixe);
      ids[objet.id] = 1;
    }
    function blocs(liste) {
      if (!Array.isArray(liste)) return [];
      return liste.filter(function (b) { return b && typeof b === 'object' && b.type; }).map(function (b) {
        id(b, 'b');
        var def = BLOCS[b.type];
        if (def) completer(b, def.defaut());
        if (b.masque === undefined) b.masque = false;
        if (b.fond === undefined) b.fond = '';
        return b;
      });
    }

    site.mouvement.forEach(function (r) {
      id(r, 'a');
      if (r.actif === undefined) r.actif = true;
      if (!r.vitesse) r.vitesse = 1;
      if (r.cible === undefined) r.cible = '';
    });

    if (!site.pages.some(function (p) { return p && p.adresse === ''; })) {
      site.pages.unshift({ titre: 'Accueil', adresse: '', blocs: [] });
    }
    var prises = {}, accueilVu = false;
    site.pages.forEach(function (p) {
      id(p, 'p');
      completer(p, { titre: 'Page', description: '', masquee: false, dossier: '' });
      p.blocs = blocs(p.blocs);
      if (p.adresse === '' && !accueilVu) { accueilVu = true; p.masquee = false; return; }      // l'accueil ne se masque pas
      var a = adresseDepuis(p.adresse || p.titre) || 'page', base = a, n = 2;
      while (prises[a] || ADRESSES_RESERVEES.indexOf(a) >= 0) a = base + '-' + (n++);
      prises[a] = 1; p.adresse = a;
    });
    var prisesProjets = {};
    site.projets.forEach(function (j) {
      id(j, 'j');
      completer(j, { titre: 'Projet', sousTitre: '', annee: '', categories: [], cadre: '', resume: '', couverture: null, ficheTitre: 'Fiche technique', fiche: [], masque: false, vedette: false, dossier: true });
      if (!Array.isArray(j.categories)) j.categories = [];
      if (!Array.isArray(j.fiche)) j.fiche = [];
      j.volume = completer(j.volume && typeof j.volume === 'object' && !Array.isArray(j.volume) ? j.volume : {}, DEFAUT_VOLUME);
      if (!Array.isArray(j.volume.images)) j.volume.images = [];
      j.blocs = blocs(j.blocs);
      var a = adresseDepuis(j.adresse || j.titre) || 'projet', base = a, n = 2;
      while (prisesProjets[a]) a = base + '-' + (n++);
      prisesProjets[a] = 1; j.adresse = a;
    });
    site.menu = site.menu.filter(function (m) { return m && typeof m === 'object'; });
    site.menu.forEach(function (m) { id(m, 'm'); completer(m, { type: 'page', cible: '', libelle: '', url: '' }); });
    return site;
  }

  /* ═══════════════ ROUTES ═══════════════ */

  function projetsVisibles(site) {
    var liste = site.projets.filter(function (j) { return !j.masque; });
    var tri = site.automatismes.tri;
    if (tri === 'titre') liste = liste.slice().sort(function (a, b) { return String(a.titre).localeCompare(String(b.titre), 'fr'); });
    if (tri === 'annee') {
      var an = function (j) { var m = String(j.annee).match(/\d{4}/g); return m ? Math.max.apply(null, m.map(Number)) : 0; };
      liste = liste.slice().sort(function (a, b) { return an(b) - an(a); });
    }
    return liste;
  }

  /* Les pages du site. options.masques : celles qui sont masquées aussi — l'éditeur doit pouvoir les ouvrir, pour les
     retoucher ou les démasquer ; le site publié, lui, ne les fabrique pas.
     L'accueil ne se masque jamais : sans lui la racine du site n'existe plus (index.html était supprimé à la publication). */
  function routes(site, options) {
    var r = [], tout = !!(options && options.masques);
    site.pages.forEach(function (p) { if (tout || !p.masquee || p.adresse === '') r.push({ chemin: p.adresse, type: 'page', id: p.id }); });
    (tout ? site.projets : projetsVisibles(site)).forEach(function (j) { r.push({ chemin: 'projets/' + j.adresse, type: 'projet', id: j.id }); });
    if (site.automatismes.dossier) r.push({ chemin: 'dossier', type: 'dossier', id: 'dossier' });
    return r;
  }

  function nettoyerChemin(chemin) {
    return String(chemin || '').replace(/[?#].*$/, '').replace(/index\.html$/, '').replace(/^\/+|\/+$/g, '');
  }

  function trouver(site, chemin, options) {
    var c = nettoyerChemin(chemin);
    var liste = routes(site, options);
    for (var i = 0; i < liste.length; i++) if (liste[i].chemin === c) return liste[i];
    return null;
  }

  function parId(liste, id) { for (var i = 0; i < liste.length; i++) if (liste[i].id === id) return liste[i]; return null; }

  /* Un Lien (ou une chaîne « page:id », « projet:id ») → adresse relative à la racine du site. */
  function adresse(site, lien) {
    if (!lien) return '';
    if (typeof lien === 'string') {
      var m = /^(page|projet):(.+)$/.exec(lien);
      lien = m ? { type: m[1], cible: m[2] } : { type: 'url', cible: lien };
    }
    /* une page ou un projet masqué n'est pas fabriqué : pas d'adresse, donc pas de lien vers une page introuvable */
    if (lien.type === 'page') { var p = parId(site.pages, lien.cible); return p && (!p.masquee || p.adresse === '') ? (p.adresse ? p.adresse + '/' : './') : ''; }
    if (lien.type === 'projet') { var j = parId(site.projets, lien.cible); return j && !j.masque ? 'projets/' + j.adresse + '/' : ''; }
    if (lien.type === 'courriel') return lien.cible ? 'mailto:' + lien.cible : '';
    return lienSur(lien.cible);
  }

  /* ═══════════════ FOLIOS ═══════════════ */

  /* avecLegende : chaque image vient avec sa légende ({ image, legende }) — celle d'une galerie est sur l'image, celle d'un bloc Image sur le bloc */
  function imagesDe(blocs, avecLegende) {
    var liste = [];
    var mettre = function (image, legende) { liste.push(avecLegende ? { image: image, legende: legende || '' } : image); };
    (blocs || []).forEach(function (b) {
      if (b.masque) return;
      if ((b.type === 'image' || b.type === 'duo') && b.image && b.image.src) mettre(b.image, b.legende);
      if (b.type === 'galerie') (b.images || []).forEach(function (i) { if (i && i.src) mettre(i, i.legende); });
    });
    return liste;
  }

  /* Le portfolio se pagine comme un livre : la page de titre et le sommaire
     occupent les premières pages, puis chaque projet prend une page d'ouverture
     et une page par image. Ajouter une image décale tous les folios suivants. */
  function folios(site) {
    var page = 3, projets = {};
    projetsVisibles(site).forEach(function (j) {
      var n = 1 + imagesDe(j.blocs).length;
      projets[j.id] = { debut: page, fin: page + n - 1 };
      page += n;
    });
    return { total: page - 1, projets: projets };
  }

  /* ═══════════════ CONTEXTE DE RENDU ═══════════════ */

  function contexte(site, chemin, options) {
    options = options || {};
    var ctx = {
      site: site, chemin: nettoyerChemin(chemin), edition: !!options.edition,
      maintenant: options.maintenant || site.meta.tireLe,
      typographie: site.automatismes.typographie && !options.edition,
      premiereImage: true
    };
    var medias = options.medias;
    ctx.url = function (c) { return medias ? medias(c) : c; };
    /* attributs d'édition (vides hors de l'éditeur) */
    ctx.m = function (adr, type, invite) {
      return ctx.edition ? ' data-m="' + attr(adr) + '" data-mt="' + (type || 'texte') + '"' + (invite ? ' data-vide="' + attr(invite) + '"' : '') : '';
    };
    ctx.mi = function (adr) { return ctx.edition ? ' data-mi="' + attr(adr) + '"' : ''; };
    ctx.t = function (texte) { return echapper(ctx.typographie ? typo(texte) : texte); };
    ctx.r = function (html, mode) {
      var h = nettoyer(html, mode);
      if (ctx.typographie) h = typoRiche(h);
      if (ctx.edition) return h;
      /* un lien vers une page ou un projet supprimé, ou masqué : le texte reste, le lien tombe */
      h = h.replace(/<a href="((?:page|projet):[^"]*)"[^>]*>([\s\S]*?)<\/a>/g, function (m, href, dedans) {
        return adresse(site, href.replace(/&amp;/g, '&')) ? m : dedans;
      });
      /* liens internes « page:… » et « projet:… », liens sortants */
      return h.replace(/<a href="([^"]*)"/g, function (m, href) {
        var brut = href.replace(/&amp;/g, '&');
        if (/^(page|projet):/.test(brut)) return '<a href="' + attr(adresse(site, brut) || './') + '"';
        if (/^https?:/i.test(brut)) return '<a href="' + href + '" target="_blank" rel="noopener"';
        return m;
      });
    };
    /* une ancre de la page courante. La page introuvable est servie à n'importe quelle adresse : « #id » tout court. */
    ctx.ancre = function (id) { return ctx.type === 'introuvable' ? '#' + id : (ctx.chemin ? ctx.chemin + '/' : './') + '#' + id; };
    ctx.folios = folios(site);
    return ctx;
  }

  /* Un champ de texte : absent du site s'il est vide, présent (avec une invite)
     dans l'éditeur pour qu'on puisse cliquer dessus et écrire. */
  function champ(ctx, balise, classe, adr, valeur, type, invite) {
    type = type || 'texte';
    var contenu = type === 'texte' ? ctx.t(valeur) : ctx.r(valeur, type === 'riche-long' ? 'long' : 'ligne');
    if (!contenu && !ctx.edition) return '';
    return '<' + balise + (classe ? ' class="' + classe + '"' : '') + ctx.m(adr, type, invite) + '>' + contenu + '</' + balise + '>';
  }

  function largeurMini(image) {
    if (image.ml) return image.ml;
    return image.l >= image.h ? Math.min(800, image.l) : Math.round(image.l * 800 / image.h);
  }

  /* options : { classe, sizes, adresse, alt, presentation, lien } */
  function img(ctx, image, options) {
    options = options || {};
    if (!image || !image.src) {
      return ctx.edition && options.adresse
        ? '<span class="pf-image-vide"' + ctx.mi(options.adresse) + '>Dépose une image ici</span>' : '';
    }
    var src = ctx.url(image.src);
    /* À l'impression, pas de choix d'image selon la largeur de la fenêtre : le dossier prend toujours le grand fichier
       (sa copie pour le PDF était sinon taillée sur l'écran — floue depuis une petite fenêtre ou un téléphone). */
    var srcset = image.mini && !ctx.impression ? ' srcset="' + attr(ctx.url(image.mini)) + ' ' + largeurMini(image) + 'w, ' + attr(src) + ' ' + (image.l || 1600) + 'w" sizes="' + attr(options.sizes || '100vw') + '"' : '';
    var hate = !options.discrete && !options.cachee && ctx.premiereImage;
    if (!options.discrete && !options.cachee) ctx.premiereImage = false;
    return '<img class="pf-img' + (options.classe ? ' ' + options.classe : '') + '" src="' + attr(src) + '"' + srcset
      + (image.l && image.h ? ' width="' + image.l + '" height="' + image.h + '"' : '')
      + ' alt="' + attr(options.alt !== undefined ? options.alt : (image.alt || '')) + '"'
      + (options.discrete ? ' fetchpriority="low"' : (hate ? ' fetchpriority="high"' : (ctx.impression ? '' : ' loading="lazy"'))) + ' decoding="async"'
      + (image.couleur ? ' style="background-color:' + attr(couleurSure(image.couleur, '#eeeeee')) + '"' : '')
      + (options.adresse ? ctx.mi(options.adresse) : '') + '>';
  }

  function classesBloc(bloc, type, extra) {
    return 'pf-bloc pf-b-' + type + (extra ? ' ' + extra : '')
      + (bloc.fond ? ' pf-fond-' + attr(bloc.fond) : '') + (bloc.masque ? ' pf-masque' : '');
  }
  function ouvrir(ctx, bloc, extra) {
    return '<section class="' + classesBloc(bloc, bloc.type, extra) + '"'
      + (bloc.ancre ? ' id="' + attr(adresseDepuis(bloc.ancre)) + '"' : '')
      + (ctx.edition ? ' data-bloc="' + attr(bloc.id) + '" data-type="' + attr(bloc.type) + '"' : '') + '>';
  }
  function B(bloc, cle) { return 'bloc:' + bloc.id + '.' + cle; }

  /* Le jour d'un instant (AAAA-MM-JJ), à l'heure de Paris. L'éditeur date un tirage en temps universel : lu tel quel,
     un site publié le 29 à minuit et demi se disait « tiré le 28 ». Une date sans heure reste ce qu'elle est. */
  function jourDe(iso) {
    var s = String(iso || '');
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) {
      try {
        var d = new Date(s);
        if (!isNaN(d.getTime())) {
          var p = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
          if (/^\d{4}-\d{2}-\d{2}$/.test(p)) return p;
        }
      } catch (e) { }
    }
    return s.slice(0, 10);
  }

  function dateLongue(iso) {
    var mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(jourDe(iso));
    if (!m) return '';
    var j = Number(m[3]);
    return (j === 1 ? '1er' : j) + ' ' + mois[Number(m[2]) - 1] + ' ' + m[1];
  }

  function ligneEpreuve(ctx) {
    var site = ctx.site;
    if (!site.automatismes.epreuve) return '';
    return 'Épreuve nº\u00A0' + Number(site.meta.epreuve || 1) + ', tirée le ' + dateLongue(site.meta.tireLe);
  }

  /* ═══════════════ LES BLOCS ═══════════════ */

  var ICONES = {
    titre: 'M4 6h16M4 12h10M4 18h7', texte: 'M4 6h16M4 10h16M4 14h16M4 18h10', image: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5',
    galerie: 'M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z', duo: 'M4 5h7v14H4zM14 7h6M14 11h6M14 15h4',
    citation: 'M6 8h5v5H7l-1 4M14 8h5v5h-4l-1 4', fiche: 'M4 6h6M14 6h6M4 12h6M14 12h6M4 18h6M14 18h6',
    parcours: 'M7 4v16M7 7h11M7 12h9M7 17h11', tableau: 'M4 5h16v14H4zM4 10h16M4 15h16M10 5v14', liste: 'M5 7h2M10 7h9M5 12h2M10 12h9M5 17h2M10 17h9',
    projets: 'M4 6h12M18 6h2M4 12h9M18 12h2M4 18h11M18 18h2', contact: 'M4 6h16v12H4zM4 7l8 6 8-6',
    bouton: 'M5 9h14v6H5zM9 12h6', document: 'M7 4h7l4 4v12H7zM14 4v4h4', video: 'M4 6h16v12H4zM10 9l5 3-5 3z',
    bandeau: 'M3 9h18v6H3zM7 12h3M13 12h4', separateur: 'M4 12h16', code: 'M9 7l-5 5 5 5M15 7l5 5-5 5'
  };
  function icone(nom) {
    return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (ICONES[nom] || ICONES.texte) + '"/></svg>';
  }

  var FOND = { cle: 'fond', type: 'choix', libelle: 'Fond du bloc', options: [['', 'Papier'], ['teinte', 'Papier teinté'], ['encre', 'Encre (inversé)'], ['ton', 'Ton direct']] };
  var PRESENTATION = { cle: 'presentation', type: 'choix', libelle: 'Présentation', options: [['', 'Celle du site'], ['page', 'Comme une feuille'], ['nue', 'Nue']] };

  function classePresentation(ctx, bloc) {
    var p = bloc.presentation || ctx.site.apparence.presentation;
    return p === 'page' ? ' pf-feuille' : '';
  }

  function figure(ctx, image, options) {
    options = options || {};
    var contenu = img(ctx, image, options);
    if (!contenu) return '';
    var legende = options.adresseLegende ? champ(ctx, 'figcaption', 'pf-legende', options.adresseLegende, options.legende, 'riche', 'Légende') : '';
    var folio = options.folio ? ' data-folio="' + options.folio + '"' : '';
    return '<figure class="pf-figure' + (options.classeFigure ? ' ' + options.classeFigure : '') + '"' + folio + '>'
      + '<span class="pf-cadre">' + contenu + '</span>' + legende + '</figure>';
  }

  var BLOCS = {};

  BLOCS.titre = {
    nom: 'Titre de page', groupe: 'Écrire', description: 'Le grand titre qui ouvre une page.',
    champs: [
      { cle: 'variante', type: 'choix', libelle: 'Forme', options: [['page', 'Titre de page'], ['accueil', 'Page de titre (le nom en très grand)']] },
      { cle: 'surtitre', type: 'texte', libelle: 'Surtitre', enPlace: true },
      { cle: 'titre', type: 'riche', libelle: 'Titre', enPlace: true },
      { cle: 'texte', type: 'riche', libelle: 'Texte d’introduction', enPlace: true },
      FOND
    ],
    defaut: function () { return { variante: 'page', surtitre: '', titre: 'Titre', texte: '' }; },
    rendre: function (b, ctx) {
      var accueil = b.variante === 'accueil';
      var h = ouvrir(ctx, b, accueil ? 'pf-b-titre--accueil' : '') + '<div class="pf-largeur">';
      if (accueil) {
        var e = ligneEpreuve(ctx);
        h += '<p class="pf-epreuve">' + champ(ctx, 'span', 'pf-epreuve-sur', B(b, 'surtitre'), b.surtitre, 'texte', 'Surtitre')
          + (e ? '<span class="pf-epreuve-no">' + echapper(e) + '</span>' : '') + '</p>';
        h += champ(ctx, 'h1', 'pf-nom', B(b, 'titre'), b.titre, 'riche', 'Ton nom');
        h += champ(ctx, 'p', 'pf-signature', B(b, 'texte'), b.texte, 'riche', 'Ta signature : qui tu es, en une ligne');
      } else {
        h += champ(ctx, 'p', 'pf-surtitre', B(b, 'surtitre'), b.surtitre, 'texte', 'Surtitre');
        h += champ(ctx, 'h1', 'pf-titre-page', B(b, 'titre'), b.titre, 'riche', 'Titre');
        h += champ(ctx, 'p', 'pf-chapo', B(b, 'texte'), b.texte, 'riche', 'Texte d’introduction');
      }
      return h + '</div></section>';
    }
  };

  BLOCS.texte = {
    nom: 'Texte', groupe: 'Écrire', description: 'Un texte courant, avec intertitres et listes.',
    champs: [
      { cle: 'html', type: 'riche-long', libelle: 'Texte', enPlace: true },
      { cle: 'corps', type: 'choix', libelle: 'Corps', options: [['courant', 'Courant'], ['chapo', 'Chapô (plus grand)']] },
      { cle: 'colonnes', type: 'choix', libelle: 'Colonnes', options: [[1, 'Une'], [2, 'Deux']] },
      { cle: 'largeur', type: 'choix', libelle: 'Largeur', options: [['etroite', 'Étroite'], ['normale', 'Normale'], ['large', 'Large']] },
      FOND
    ],
    defaut: function () { return { html: '<p>Écris ici.</p>', corps: 'courant', colonnes: 1, largeur: 'normale' }; },
    rendre: function (b, ctx) {
      return ouvrir(ctx, b) + '<div class="pf-largeur">'
        + champ(ctx, 'div', 'pf-prose pf-prose--' + attr(b.corps) + ' pf-prose--' + attr(b.largeur) + (Number(b.colonnes) === 2 ? ' pf-prose--2' : ''), B(b, 'html'), b.html, 'riche-long', 'Écris ici')
        + '</div></section>';
    }
  };

  BLOCS.image = {
    nom: 'Image', groupe: 'Montrer', description: 'Une image seule, avec sa légende.',
    champs: [
      { cle: 'image', type: 'image', libelle: 'Image' },
      { cle: 'legende', type: 'riche', libelle: 'Légende', enPlace: true },
      { cle: 'largeur', type: 'choix', libelle: 'Largeur', options: [['colonne', 'Colonne de texte'], ['large', 'Large'], ['pleine', 'Pleine largeur']] },
      PRESENTATION, FOND
    ],
    defaut: function () { return { image: null, legende: '', largeur: 'large', presentation: '' }; },
    rendre: function (b, ctx) {
      var f = figure(ctx, b.image, {
        adresse: B(b, 'image'), adresseLegende: B(b, 'legende'), legende: b.legende,
        /* un bloc Image encore vide ne prend pas de numéro : folios() ne compte que les images qui existent */
        sizes: b.largeur === 'colonne' ? '(min-width: 800px) 720px, 100vw' : '100vw', folio: ctx.folioSuivant && b.image && b.image.src ? ctx.folioSuivant() : 0
      });
      if (!f) return '';
      return ouvrir(ctx, b, 'pf-b-image--' + attr(b.largeur) + classePresentation(ctx, b)) + '<div class="pf-largeur">' + f + '</div></section>';
    }
  };

  BLOCS.galerie = {
    nom: 'Galerie', groupe: 'Montrer', description: 'Plusieurs images : en grille, en bande à faire défiler, ou une à une.',
    champs: [
      { cle: 'images', type: 'images', libelle: 'Images' },
      { cle: 'disposition', type: 'choix', libelle: 'Disposition', options: [['grille', 'Grille'], ['mosaique', 'Mosaïque'], ['bande', 'Bande à faire défiler'], ['feuilleteur', 'Feuilleteur (une à la fois)']] },
      { cle: 'colonnes', type: 'choix', libelle: 'Colonnes', options: [[2, 'Deux'], [3, 'Trois'], [4, 'Quatre']], si: { cle: 'disposition', vaut: ['grille', 'mosaique'] } },
      { cle: 'titre', type: 'texte', libelle: 'Titre', enPlace: true },
      PRESENTATION, FOND
    ],
    defaut: function () { return { images: [], disposition: 'grille', colonnes: 3, titre: '', presentation: '' }; },
    rendre: function (b, ctx) {
      var images = (b.images || []).filter(function (i) { return i && i.src; });
      if (!images.length && !ctx.edition) return '';
      var d = b.disposition;
      var sizes = d === 'grille' || d === 'mosaique' ? '(min-width: 900px) ' + Math.round(100 / (Number(b.colonnes) || 3)) + 'vw, 50vw' : (d === 'bande' ? '90vw' : '100vw');
      var h = ouvrir(ctx, b, 'pf-b-galerie--' + attr(d) + classePresentation(ctx, b)) + '<div class="pf-largeur">';
      h += champ(ctx, 'h2', 'pf-intertitre', B(b, 'titre'), b.titre, 'texte', 'Titre de la galerie');
      var corps = '';
      (b.images || []).forEach(function (i, n) {
        if (!i || !i.src) return;
        corps += figure(ctx, i, { adresse: B(b, 'images.' + n), adresseLegende: B(b, 'images.' + n + '.legende'), legende: i.legende, sizes: sizes, folio: ctx.folioSuivant ? ctx.folioSuivant() : 0 });
      });
      if (!corps && ctx.edition) corps = '<span class="pf-image-vide"' + ctx.mi(B(b, 'images.0')) + '>Dépose des images ici</span>';
      if (d === 'feuilleteur' || d === 'bande') {
        h += '<div class="pf-defile" data-defile="' + attr(d) + '" tabindex="0" role="group" aria-label="' + attr(b.titre || 'Images à faire défiler') + '">' + corps + '</div>';
        h += '<div class="pf-defile-barre"><button type="button" class="pf-defile-avant" aria-label="Image précédente">←</button>'
          + '<span class="pf-defile-compteur" aria-live="polite"></span>'
          + '<button type="button" class="pf-defile-apres" aria-label="Image suivante">→</button></div>';
      } else {
        h += '<div class="pf-grille pf-grille--' + (Number(b.colonnes) || 3) + (d === 'mosaique' ? ' pf-grille--mosaique' : '') + '">' + corps + '</div>';
      }
      return h + '</div></section>';
    }
  };

  BLOCS.duo = {
    nom: 'Image et texte', groupe: 'Montrer', description: 'Une image d’un côté, un texte de l’autre.',
    champs: [
      { cle: 'image', type: 'image', libelle: 'Image' },
      { cle: 'html', type: 'riche-long', libelle: 'Texte', enPlace: true },
      { cle: 'cote', type: 'choix', libelle: 'Image', options: [['gauche', 'À gauche'], ['droite', 'À droite']] },
      { cle: 'proportion', type: 'choix', libelle: 'Place de l’image', options: [['moitie', 'La moitié'], ['tiers', 'Un tiers'], ['deuxtiers', 'Deux tiers']] },
      PRESENTATION, FOND
    ],
    defaut: function () { return { image: null, html: '<p>Écris ici.</p>', cote: 'gauche', proportion: 'moitie', presentation: '' }; },
    rendre: function (b, ctx) {
      return ouvrir(ctx, b, 'pf-b-duo--' + attr(b.cote) + ' pf-b-duo--' + attr(b.proportion) + classePresentation(ctx, b)) + '<div class="pf-largeur pf-duo">'
        + '<div class="pf-duo-image">' + figure(ctx, b.image, { adresse: B(b, 'image'), sizes: '(min-width: 800px) 50vw, 100vw', folio: ctx.folioSuivant && b.image && b.image.src ? ctx.folioSuivant() : 0 }) + '</div>'
        + champ(ctx, 'div', 'pf-prose pf-duo-texte', B(b, 'html'), b.html, 'riche-long', 'Écris ici')
        + '</div></section>';
    }
  };

  BLOCS.citation = {
    nom: 'Citation', groupe: 'Écrire', description: 'Une phrase mise en exergue.',
    champs: [
      { cle: 'texte', type: 'riche', libelle: 'Citation', enPlace: true },
      { cle: 'source', type: 'texte', libelle: 'Source', enPlace: true },
      FOND
    ],
    defaut: function () { return { texte: 'Une phrase qui compte.', source: '' }; },
    rendre: function (b, ctx) {
      return ouvrir(ctx, b) + '<div class="pf-largeur"><figure class="pf-citation">'
        + champ(ctx, 'blockquote', '', B(b, 'texte'), b.texte, 'riche', 'La citation')
        + champ(ctx, 'figcaption', '', B(b, 'source'), b.source, 'texte', 'Sa source')
        + '</figure></div></section>';
    }
  };

  function ficheHtml(ctx, lignes, adresseBase, classe) {
    var h = '';
    (lignes || []).forEach(function (l, n) {
      if (!l || (!l.libelle && !l.valeur && !ctx.edition)) return;
      h += '<div class="pf-fiche-ligne">' + champ(ctx, 'dt', '', adresseBase + '.' + n + '.libelle', l.libelle, 'texte', 'Caractéristique')
        + champ(ctx, 'dd', '', adresseBase + '.' + n + '.valeur', l.valeur, 'texte', 'Valeur') + '</div>';
    });
    return h ? '<dl class="pf-fiche' + (classe ? ' ' + classe : '') + '">' + h + '</dl>' : '';
  }

  BLOCS.fiche = {
    nom: 'Fiche technique', groupe: 'Décrire', description: 'Format, papier, impression… en deux colonnes.',
    champs: [
      { cle: 'titre', type: 'texte', libelle: 'Titre', enPlace: true },
      { cle: 'lignes', type: 'liste', libelle: 'Lignes', libelleLigne: 'libelle', champs: [
        { cle: 'libelle', type: 'texte', libelle: 'Caractéristique' }, { cle: 'valeur', type: 'texte', libelle: 'Valeur' }] },
      FOND
    ],
    defaut: function () { return { titre: 'Fiche technique', lignes: [{ libelle: 'Format', valeur: '' }, { libelle: 'Pagination', valeur: '' }, { libelle: 'Papier', valeur: '' }] }; },
    rendre: function (b, ctx) {
      var f = ficheHtml(ctx, b.lignes, B(b, 'lignes'));
      if (!f && !ctx.edition) return '';
      return ouvrir(ctx, b) + '<div class="pf-largeur">' + champ(ctx, 'h2', 'pf-intertitre', B(b, 'titre'), b.titre, 'texte', 'Titre') + f + '</div></section>';
    }
  };

  var COLONNES = ['c1', 'c2', 'c3', 'c4', 'c5'];
  BLOCS.tableau = {
    nom: 'Tableau', groupe: 'Décrire', description: 'Un tableau de synthèse : des colonnes, une ligne par entrée.',
    champs: [
      { cle: 'titre', type: 'texte', libelle: 'Titre', enPlace: true },
      { cle: 'colonnes', type: 'mots', libelle: 'Colonnes', aide: 'Cinq au plus.' },
      { cle: 'lignes', type: 'liste', libelle: 'Lignes', libelleLigne: 'c1', champs: COLONNES.map(function (c, i) { return { cle: c, type: 'long', libelle: 'Colonne ' + (i + 1), lignes: 2 }; }) },
      FOND
    ],
    defaut: function () { return { titre: 'Tableau de synthèse', colonnes: ['Expérience', 'Structure', 'Période', 'Missions'], lignes: [{ c1: '', c2: '', c3: '', c4: '', c5: '' }] }; },
    rendre: function (b, ctx) {
      var cols = (b.colonnes || []).slice(0, 5);
      if (!cols.length && !ctx.edition) return '';
      var h = ouvrir(ctx, b) + '<div class="pf-largeur">' + champ(ctx, 'h2', 'pf-intertitre', B(b, 'titre'), b.titre, 'texte', 'Titre du tableau')
        + '<table class="pf-tableau pf-tableau--' + cols.length + '"><thead><tr>';
      cols.forEach(function (c, i) { h += '<th scope="col"' + ctx.m(B(b, 'colonnes.' + i), 'texte', 'Colonne') + '>' + ctx.t(c) + '</th>'; });
      h += '</tr></thead><tbody>';
      (b.lignes || []).forEach(function (l, n) {
        if (!l) return;
        h += '<tr>';
        cols.forEach(function (c, i) {
          /* sur téléphone le tableau s'empile : chaque cellule rappelle le nom de sa colonne */
          h += '<' + (i === 0 ? 'th scope="row"' : 'td') + ' data-colonne="' + attr(c) + '"' + ctx.m(B(b, 'lignes.' + n + '.' + COLONNES[i]), 'texte', c) + '>' + ctx.t(l[COLONNES[i]] || '') + '</' + (i === 0 ? 'th' : 'td') + '>';
        });
        h += '</tr>';
      });
      return h + '</tbody></table></div></section>';
    }
  };

  BLOCS.parcours = {
    nom: 'Parcours', groupe: 'Décrire', description: 'Formation, expériences : une chronologie.',
    champs: [
      { cle: 'titre', type: 'texte', libelle: 'Titre', enPlace: true },
      { cle: 'etapes', type: 'liste', libelle: 'Étapes', libelleLigne: 'titre', champs: [
        { cle: 'periode', type: 'texte', libelle: 'Période' }, { cle: 'titre', type: 'texte', libelle: 'Intitulé' },
        { cle: 'lieu', type: 'texte', libelle: 'Lieu' }, { cle: 'texte', type: 'long', libelle: 'Détail' }] },
      FOND
    ],
    defaut: function () { return { titre: 'Parcours', etapes: [{ periode: '2025 — 2027', titre: 'Formation', lieu: '', texte: '' }] }; },
    rendre: function (b, ctx) {
      var h = ouvrir(ctx, b) + '<div class="pf-largeur">' + champ(ctx, 'h2', 'pf-intertitre', B(b, 'titre'), b.titre, 'texte', 'Titre') + '<ol class="pf-parcours">';
      (b.etapes || []).forEach(function (e, n) {
        if (!e) return;
        var a = B(b, 'etapes.' + n);
        /* la colonne des dates reste en place même sans date : sinon l'intitulé glisse à sa place */
        h += '<li class="pf-etape">' + (champ(ctx, 'p', 'pf-etape-periode', a + '.periode', e.periode, 'texte', 'Période') || '<p class="pf-etape-periode"></p>')
          + '<div class="pf-etape-corps">' + champ(ctx, 'h3', 'pf-etape-titre', a + '.titre', e.titre, 'texte', 'Intitulé')
          + champ(ctx, 'p', 'pf-etape-lieu', a + '.lieu', e.lieu, 'texte', 'Lieu')
          + champ(ctx, 'p', 'pf-etape-texte', a + '.texte', e.texte, 'texte', 'Détail') + '</div></li>';
      });
      return h + '</ol></div></section>';
    }
  };

  BLOCS.liste = {
    nom: 'Listes', groupe: 'Décrire', description: 'Compétences, outils, langues : des listes côte à côte.',
    champs: [
      { cle: 'titre', type: 'texte', libelle: 'Titre', enPlace: true },
      { cle: 'groupes', type: 'liste', libelle: 'Listes', libelleLigne: 'titre', champs: [
        { cle: 'titre', type: 'texte', libelle: 'Titre de la liste' }, { cle: 'elements', type: 'mots', libelle: 'Éléments' }] },
      FOND
    ],
    defaut: function () { return { titre: '', groupes: [{ titre: 'Outils', elements: ['InDesign'] }] }; },
    rendre: function (b, ctx) {
      var h = ouvrir(ctx, b) + '<div class="pf-largeur">' + champ(ctx, 'h2', 'pf-intertitre', B(b, 'titre'), b.titre, 'texte', 'Titre') + '<div class="pf-listes">';
      (b.groupes || []).forEach(function (g, n) {
        if (!g) return;
        h += '<div class="pf-liste">' + champ(ctx, 'h3', 'pf-liste-titre', B(b, 'groupes.' + n + '.titre'), g.titre, 'texte', 'Titre') + '<ul>';
        (g.elements || []).forEach(function (e, k) { h += champ(ctx, 'li', '', B(b, 'groupes.' + n + '.elements.' + k), e, 'texte', 'Élément'); });
        h += '</ul></div>';
      });
      return h + '</div></div></section>';
    }
  };

  function metaProjet(j) {
    return [j.cadre, j.annee].filter(Boolean).join(', ');
  }

  BLOCS.projets = {
    nom: 'Index des projets', groupe: 'Naviguer', description: 'La liste des projets : en sommaire, en grille ou en chemin de fer.',
    champs: [
      { cle: 'variante', type: 'choix', libelle: 'Forme', options: [['sommaire', 'Sommaire (titres, points de conduite, folios)'], ['grille', 'Grille de couvertures'], ['chemin', 'Chemin de fer (toutes les pages en vignettes)']] },
      { cle: 'titre', type: 'texte', libelle: 'Titre', enPlace: true },
      { cle: 'categorie', type: 'texte', libelle: 'Seulement ces catégories', aide: 'Laisse vide pour tout montrer. Plusieurs catégories : sépare-les par des virgules.' },
      { cle: 'vedettes', type: 'bascule', libelle: 'Seulement les projets vedettes' },
      { cle: 'limite', type: 'nombre', libelle: 'Nombre maximum', min: 0, max: 60, pas: 1, aide: '0 = tous.' },
      { cle: 'vue', type: 'choix', libelle: 'Montrer d’abord', options: [['plat', 'Les couvertures à plat'], ['volume', 'Les objets en 3D']], si: { cle: 'variante', vaut: 'grille' },
        aide: 'Ne compte que si le visiteur a le choix (onglet Mouvement, « Projets en 3D »). Seuls les projets qui ont un objet 3D changent.' },
      FOND
    ],
    defaut: function () { return { variante: 'sommaire', titre: 'Sommaire', categorie: '', vedettes: false, limite: 0, vue: 'plat' }; },
    rendre: function (b, ctx) {
      var site = ctx.site;
      var voulues = String(b.categorie || '').split(',').map(function (c) { return c.trim(); }).filter(Boolean);
      var liste = projetsVisibles(site).filter(function (j) {
        if (b.vedettes && !j.vedette) return false;
        if (voulues.length && !j.categories.some(function (c) { return voulues.indexOf(c) >= 0; })) return false;
        return true;
      });
      if (Number(b.limite) > 0) liste = liste.slice(0, Number(b.limite));
      var v = b.variante;
      /* la grille peut montrer les objets 3D à la place des couvertures */
      var minis = {}, aDesObjets = false;
      if (v === 'grille') liste.forEach(function (j) { minis[j.id] = volume(ctx, j, { mini: true }); if (minis[j.id]) aDesObjets = true; });
      var auChoix = site.automatismes.volume === 'choix', enVolume = aDesObjets && (!auChoix || b.vue === 'volume');
      var h = ouvrir(ctx, b, 'pf-b-projets--' + attr(v) + (enVolume ? ' pf-en-volume' : '')).replace(/>$/, aDesObjets && auChoix ? ' data-vues="' + (enVolume ? 'volume' : 'plat') + '">' : '>') + '<div class="pf-largeur">';
      h += champ(ctx, 'h2', 'pf-intertitre', B(b, 'titre'), b.titre, 'texte', 'Titre');

      /* les filtres : fabriqués à partir des catégories réellement présentes */
      var cats = [];
      liste.forEach(function (j) { j.categories.forEach(function (c) { if (c && cats.indexOf(c) < 0) cats.push(c); }); });
      if (site.automatismes.filtres && cats.length > 1 && v !== 'chemin' && voulues.length !== 1) {
        h += '<div class="pf-filtres" role="group" aria-label="Filtrer les projets"><button type="button" class="pf-filtre" data-filtre="" aria-pressed="true">Tout</button>';
        cats.forEach(function (c) { h += '<button type="button" class="pf-filtre" data-filtre="' + attr(c) + '" aria-pressed="false">' + ctx.t(c) + '</button>'; });
        h += '</div>';
      }
      if (aDesObjets && auChoix) h += vues(enVolume);
      if (!liste.length) return h + '<p class="pf-vide">' + (ctx.edition ? 'Aucun projet pour l’instant : crée le premier dans l’onglet Projets.' : 'Les projets arrivent.') + '</p></div></section>';

      var folio = function (j) { return site.automatismes.folios && ctx.folios.projets[j.id] ? ctx.folios.projets[j.id].debut : 0; };
      var cat = function (j) { return ' data-categories="' + attr(j.categories.join('|')) + '"'; };

      if (v === 'grille') {
        h += '<ul class="pf-cartes">';
        liste.forEach(function (j) {
          h += '<li class="pf-carte' + (minis[j.id] ? ' pf-carte--volume' : '') + '"' + cat(j) + '><a href="projets/' + attr(j.adresse) + '/">'
            + (minis[j.id] || '')
            + '<span class="pf-carte-image pf-cadre">' + (img(ctx, j.couverture, { sizes: '(min-width: 900px) 33vw, (min-width: 560px) 50vw, 100vw', alt: '' }) || '<span class="pf-carte-sans" aria-hidden="true">' + ctx.t(j.categories[0] || j.titre) + '</span>') + '</span>'
            + '<span class="pf-carte-titre">' + ctx.t(j.titre) + '</span>'
            + '<span class="pf-carte-meta">' + ctx.t(metaProjet(j)) + '</span></a></li>';
        });
        h += '</ul>';
      } else if (v === 'chemin') {
        h += '<div class="pf-chemin" data-defile="chemin" tabindex="0" role="group" aria-label="Chemin de fer : toutes les pages du portfolio">';
        liste.forEach(function (j) {
          var f = ctx.folios.projets[j.id] ? ctx.folios.projets[j.id].debut : 0;
          /* la première page d'un projet est sa page d'ouverture : sans couverture à y montrer, ses images commencent à la suivante */
          if (!(j.couverture && j.couverture.src)) f += 1;
          var vues = (j.couverture && j.couverture.src ? [j.couverture] : []).concat(imagesDe(j.blocs)).slice(0, 9);
          h += '<a class="pf-cahier" href="projets/' + attr(j.adresse) + '/"><span class="pf-cahier-titre">' + ctx.t(j.titre) + '</span><span class="pf-cahier-pages">';
          vues.forEach(function (i, n) {
            h += '<span class="pf-vignette">' + img(ctx, { src: i.mini || i.src, l: i.l, h: i.h, couleur: i.couleur }, { alt: '' })
              + (site.automatismes.folios ? '<span class="pf-vignette-folio">' + (f + n) + '</span>' : '') + '</span>';
          });
          h += '</span></a>';
        });
        h += '</div>';
      } else {
        h += '<ol class="pf-sommaire">';
        liste.forEach(function (j) {
          var f = folio(j);
          var objet = site.automatismes.volume === 'toujours' ? volume(ctx, j, { mini: true }) : '';
          h += '<li' + cat(j) + '><a class="pf-sommaire-ligne" href="projets/' + attr(j.adresse) + '/">'
            + (objet ? '<div class="pf-sommaire-vignette pf-sommaire-vignette--volume">' + objet + '</div>'
              : '<span class="pf-sommaire-vignette">' + img(ctx, j.couverture ? { src: j.couverture.mini || j.couverture.src, l: j.couverture.l, h: j.couverture.h, couleur: j.couverture.couleur } : null, { alt: '', discrete: true }) + '</span>')
            + '<span class="pf-sommaire-titre">' + ctx.t(j.titre) + '</span>'
            + '<span class="pf-sommaire-conduite" aria-hidden="true"></span>'
            + '<span class="pf-sommaire-meta">' + ctx.t(metaProjet(j)) + '</span>'
            + (f ? '<span class="pf-sommaire-folio"><span class="pf-lu">page </span>' + f + '</span>' : '')
            + '</a></li>';
        });
        h += '</ol>';
      }
      return h + '</div></section>';
    }
  };

  /* L'adresse électronique n'est jamais écrite en clair dans la page : elle est
     découpée, et recollée par site.js. Les robots collecteurs lisent le HTML. */
  function courrielMasque(adresse) {
    var p = String(adresse || '').split('@');
    if (p.length !== 2) return '';
    return ' data-c1="' + attr(p[0]) + '" data-c2="' + attr(p[1]) + '"';
  }

  BLOCS.contact = {
    nom: 'Contact', groupe: 'Naviguer', description: 'Les coordonnées, le CV, les réseaux.',
    champs: [
      { cle: 'titre', type: 'riche', libelle: 'Titre', enPlace: true },
      { cle: 'texte', type: 'riche', libelle: 'Texte', enPlace: true },
      { cle: 'courriel', type: 'bascule', libelle: 'Montrer l’adresse électronique' },
      { cle: 'reseaux', type: 'bascule', libelle: 'Montrer les réseaux' },
      { cle: 'cv', type: 'bascule', libelle: 'Montrer le bouton du CV' },
      FOND
    ],
    defaut: function () { return { titre: 'Écrivons-nous', texte: '', courriel: true, reseaux: true, cv: true }; },
    rendre: function (b, ctx) {
      var id = ctx.site.identite;
      var h = ouvrir(ctx, b) + '<div class="pf-largeur">' + champ(ctx, 'h2', 'pf-contact-titre', B(b, 'titre'), b.titre, 'riche', 'Titre')
        + champ(ctx, 'p', 'pf-chapo', B(b, 'texte'), b.texte, 'riche', 'Un mot d’accueil');
      var liens = '';
      if (b.courriel && id.courriel) {
        liens += '<li><a class="pf-courriel" href="' + ctx.ancre('contact') + '"' + courrielMasque(id.courriel) + '>Écrire un message</a></li>';
      } else if (b.courriel && ctx.edition) {
        liens += '<li class="pf-vide">Ajoute ton adresse dans Réglages → Coordonnées.</li>';
      }
      if (b.cv && id.cv) liens += '<li><a href="' + attr(ctx.url(id.cv)) + '" download>Télécharger le CV <span class="pf-lien-note">(PDF)</span></a></li>';
      if (b.reseaux) (id.reseaux || []).forEach(function (r) {
        var u = r && r.url ? lienSur(r.url, true) : '';
        if (u) liens += '<li><a href="' + attr(u) + '" target="_blank" rel="noopener me">' + ctx.t(r.nom || r.url) + '</a></li>';
      });
      if (liens) h += '<ul class="pf-contact-liens">' + liens + '</ul>';
      if (id.ville) h += '<p class="pf-contact-ville">' + ctx.t(id.ville) + '</p>';
      return h + '</div></section>';
    }
  };

  BLOCS.bouton = {
    nom: 'Bouton', groupe: 'Naviguer', description: 'Un lien d’action : vers une page, un projet, un fichier.',
    champs: [
      { cle: 'libelle', type: 'texte', libelle: 'Libellé', enPlace: true },
      { cle: 'lien', type: 'lien', libelle: 'Destination' },
      { cle: 'style', type: 'choix', libelle: 'Style', options: [['plein', 'Plein'], ['contour', 'Contour'], ['texte', 'Simple lien']] },
      { cle: 'alignement', type: 'choix', libelle: 'Alignement', options: [['gauche', 'À gauche'], ['centre', 'Au centre']] },
      FOND
    ],
    defaut: function () { return { libelle: 'Voir', lien: { type: 'url', cible: '' }, style: 'plein', alignement: 'gauche' }; },
    rendre: function (b, ctx) {
      var href = adresse(ctx.site, b.lien);
      if (!href && !ctx.edition) return '';
      var externe = /^https?:/i.test(href);
      return ouvrir(ctx, b, 'pf-b-bouton--' + attr(b.alignement)) + '<div class="pf-largeur"><a class="pf-bouton pf-bouton--' + attr(b.style) + '" href="' + attr(href || ctx.ancre('contenu')) + '"'
        + (externe ? ' target="_blank" rel="noopener"' : '') + (b.lien && b.lien.type === 'fichier' ? ' download' : '') + '>'
        + champ(ctx, 'span', '', B(b, 'libelle'), b.libelle, 'texte', 'Libellé') + '</a></div></section>';
    }
  };

  BLOCS.document = {
    nom: 'Document', groupe: 'Montrer', description: 'Un PDF à ouvrir : dossier, rapport, étude.',
    champs: [
      { cle: 'titre', type: 'texte', libelle: 'Titre', enPlace: true },
      { cle: 'texte', type: 'riche', libelle: 'Présentation', enPlace: true },
      { cle: 'fichier', type: 'fichier', libelle: 'Le PDF', accepte: 'application/pdf' },
      { cle: 'apercu', type: 'image', libelle: 'Image d’aperçu' },
      FOND
    ],
    defaut: function () { return { titre: 'Document', texte: '', fichier: '', apercu: null }; },
    rendre: function (b, ctx) {
      if (!b.fichier && !ctx.edition) return '';
      return ouvrir(ctx, b) + '<div class="pf-largeur pf-document">'
        + (b.apercu && b.apercu.src ? '<span class="pf-document-apercu pf-cadre">' + img(ctx, b.apercu, { adresse: B(b, 'apercu'), sizes: '240px', alt: '' }) + '</span>' : '')
        + '<div>' + champ(ctx, 'h3', 'pf-document-titre', B(b, 'titre'), b.titre, 'texte', 'Titre')
        + champ(ctx, 'p', '', B(b, 'texte'), b.texte, 'riche', 'Présentation')
        + (b.fichier ? '<a class="pf-bouton pf-bouton--contour" href="' + attr(ctx.url(b.fichier)) + '" target="_blank" rel="noopener">Ouvrir le document <span class="pf-lien-note">(PDF)</span></a>' : '<p class="pf-vide">Choisis un PDF dans les réglages du bloc.</p>')
        + '</div></div></section>';
    }
  };

  function videoIncorporee(url) {
    var u = String(url || '');
    /* « v= » n'est pas toujours le premier paramètre (…/watch?app=desktop&v=…), et un direct s'écrit /live/… */
    var y = /(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/.exec(u);
    if (y) return 'https://www.youtube-nocookie.com/embed/' + y[1] + '?autoplay=1';
    var v = /vimeo\.com\/(?:video\/)?(\d+)/.exec(u);
    if (v) return 'https://player.vimeo.com/video/' + v[1] + '?autoplay=1';
    return '';
  }

  BLOCS.video = {
    nom: 'Vidéo', groupe: 'Montrer', description: 'Une vidéo YouTube, Vimeo, ou un fichier.',
    champs: [
      { cle: 'url', type: 'texte', libelle: 'Adresse de la vidéo', aide: 'Un lien YouTube ou Vimeo, ou le chemin d’un fichier .mp4.' },
      { cle: 'affiche', type: 'image', libelle: 'Image d’attente' },
      { cle: 'legende', type: 'riche', libelle: 'Légende', enPlace: true },
      FOND
    ],
    defaut: function () { return { url: '', affiche: null, legende: '' }; },
    rendre: function (b, ctx) {
      if (!b.url && !ctx.edition) return '';
      var inc = videoIncorporee(b.url), corps;
      if (inc) {
        /* rien n'est chargé chez YouTube ou Vimeo tant que le visiteur n'a pas cliqué */
        corps = '<button type="button" class="pf-video-lancer" data-video="' + attr(inc) + '" aria-label="Lire la vidéo">'
          + img(ctx, b.affiche, { sizes: '100vw', alt: '' }) + '<span class="pf-video-jouer" aria-hidden="true"></span></button>';
      } else if (b.url) {
        corps = '<video controls preload="metadata" playsinline' + (b.affiche && b.affiche.src ? ' poster="' + attr(ctx.url(b.affiche.src)) + '"' : '') + ' src="' + attr(ctx.url(lienSur(b.url))) + '"></video>';
      } else corps = '<p class="pf-vide">Colle l’adresse de la vidéo dans les réglages du bloc.</p>';
      return ouvrir(ctx, b) + '<div class="pf-largeur"><figure class="pf-figure"><div class="pf-video">' + corps + '</div>'
        + champ(ctx, 'figcaption', 'pf-legende', B(b, 'legende'), b.legende, 'riche', 'Légende') + '</figure></div></section>';
    }
  };

  BLOCS.bandeau = {
    nom: 'Bandeau défilant', groupe: 'Écrire', description: 'Une ligne de texte qui traverse l’écran.',
    champs: [
      { cle: 'texte', type: 'texte', libelle: 'Texte', enPlace: true },
      { cle: 'vitesse', type: 'nombre', libelle: 'Vitesse', min: 1, max: 5, pas: 1 },
      FOND
    ],
    defaut: function () { return { texte: 'Édition — Fabrication — Graphisme', vitesse: 2 }; },
    rendre: function (b, ctx) {
      var t = ctx.t(b.texte);
      if (!t && !ctx.edition) return '';
      var duree = Math.round(60 / (Number(b.vitesse) || 2));
      /* le texte est répété pour le défilement, mais lu une seule fois par les lecteurs d'écran */
      return ouvrir(ctx, b) + '<div class="pf-bandeau" style="--duree:' + duree + 's"><div class="pf-bandeau-piste">'
        + champ(ctx, 'span', '', B(b, 'texte'), b.texte, 'texte', 'Texte du bandeau')
        + '<span aria-hidden="true">' + t + '</span><span aria-hidden="true">' + t + '</span><span aria-hidden="true">' + t + '</span></div></div></section>';
    }
  };

  BLOCS.separateur = {
    nom: 'Séparation', groupe: 'Écrire', description: 'Un filet, un blanc, ou un repère de montage.',
    champs: [
      { cle: 'style', type: 'choix', libelle: 'Forme', options: [['filet', 'Filet'], ['espace', 'Blanc'], ['repere', 'Repère de montage']] },
      { cle: 'hauteur', type: 'choix', libelle: 'Hauteur', options: [['petite', 'Petite'], ['moyenne', 'Moyenne'], ['grande', 'Grande']] }
    ],
    defaut: function () { return { style: 'filet', hauteur: 'moyenne' }; },
    rendre: function (b, ctx) {
      return ouvrir(ctx, b, 'pf-b-separateur--' + attr(b.style) + ' pf-b-separateur--' + attr(b.hauteur)) + '<div class="pf-largeur"><span class="pf-separateur" role="separator"></span></div></section>';
    }
  };

  BLOCS.code = {
    nom: 'Code HTML', groupe: 'Avancé', description: 'Du HTML écrit à la main, inséré tel quel.',
    champs: [{ cle: 'html', type: 'code', libelle: 'HTML', aide: 'Inséré tel quel dans la page : à toi de jouer.' }, FOND],
    defaut: function () { return { html: '' }; },
    rendre: function (b, ctx) {
      if (!b.html && !ctx.edition) return '';
      return ouvrir(ctx, b) + '<div class="pf-largeur">' + (b.html || '<p class="pf-vide">Bloc de code vide : écris ton HTML dans les réglages du bloc.</p>') + '</div></section>';
    }
  };

  Object.keys(BLOCS).forEach(function (t) { BLOCS[t].icone = icone(t); });

  function rendreBlocs(ctx, blocs) {
    var h = '';
    (blocs || []).forEach(function (b) {
      if (b.masque && !ctx.edition) return;
      var def = BLOCS[b.type];
      if (!def) {
        if (ctx.edition) h += '<section class="pf-bloc" data-bloc="' + attr(b.id) + '" data-type="' + attr(b.type) + '"><div class="pf-largeur"><p class="pf-vide">Bloc « ' + echapper(b.type) + ' » inconnu de cette version.</p></div></section>';
        return;
      }
      try { h += def.rendre(b, ctx); }
      catch (e) { if (ctx.edition) h += '<section class="pf-bloc" data-bloc="' + attr(b.id) + '"><div class="pf-largeur"><p class="pf-vide">Ce bloc n’a pas pu être affiché.</p></div></section>'; }
    });
    return h;
  }

  /* ═══════════════ LE VOLUME : LES PROJETS EN 3D ═══════════════

     Un projet d'édition est un objet : on peut le montrer comme tel. Trois
     objets, fabriqués avec les fichiers que l'on a déjà — rien n'est modélisé :

       livre     une couverture à plat (quatrième, dos, première sur une seule
                 image) repliée autour d'un bloc de pages ;
       cahier    des pages qui se tournent : une feuille pliée, une double
                 page, quelques pages intérieures ;
       depliant  des volets en accordéon.

     Tout est en CSS 3D : des rectangles orientés dans l'espace. Ce fichier
     calcule la géométrie et découpe les images ; style.css pose les faces ;
     site.js fait tourner l'objet sous le doigt.

     Unités : la largeur d'une page (ou d'un volet) vaut 100. --sl et --sh disent
     la place que prend la scène entière ; la taille réelle à l'écran est décidée
     par la feuille de style, d'après la place libre. */

  var OBJETS = { livre: 'livre', cahier: 'cahier', depliant: 'dépliant en accordéon' };
  var PLI = 58;              // l'angle de pli de l'accordéon au repos, en degrés (0 : à plat ; 90 : refermé)

  function nb(x) { return String(Math.round(x * 1000) / 1000); }

  /* Les repères, ramenés à des fractions de l'image et remis dans l'ordre. */
  function reperes(v) {
    var f = function (x, repli) { x = Number(x); return isFinite(x) ? Math.min(100, Math.max(0, x)) / 100 : repli; };
    var r = { x1: f(v.x1, 0), x4: f(v.x4, 1), y1: f(v.y1, 0), y2: f(v.y2, 1) };
    if (r.x4 - r.x1 < 0.02) { r.x1 = 0; r.x4 = 1; }
    if (r.y2 - r.y1 < 0.02) { r.y1 = 0; r.y2 = 1; }
    r.x2 = Math.min(r.x4, Math.max(r.x1, f(v.x2, 0.5)));
    r.x3 = Math.min(r.x4, Math.max(r.x2, f(v.x3, 0.5)));
    return r;
  }

  /* Une image dont on ne montre qu'une zone (fractions 0–1) : elle est agrandie
     et décalée dans sa face, qui la rogne. */
  function decoupe(ctx, image, xa, xb, ya, yb, mini) {
    var l = Math.max(0.001, xb - xa), h = Math.max(0.001, yb - ya);
    /* la grande scène est en haut de la page d'un projet : ses images partent tout de suite, la première en tête ;
       les petites scènes (cartes, aperçu du sommaire) attendent d'être affichées */
    var attente = mini || ctx.volumeEnAttente, hate = !attente && ctx.premiereImage;
    if (!attente) ctx.premiereImage = false;
    return '<img class="pf-v-img" src="' + attr(ctx.url(mini && image.mini ? image.mini : image.src)) + '" alt="" draggable="false"' + (attente ? ' loading="lazy"' : (hate ? ' fetchpriority="high"' : '')) + ' decoding="async"'
      + ' style="width:' + nb(100 / l) + '%;height:' + nb(100 / h) + '%;left:' + nb(-100 * xa / l) + '%;top:' + nb(-100 * ya / h) + '%">';
  }

  function decrireLivre(v, r, images) {
    var im = images[0];
    var lf = (r.x4 - r.x3) * im.l, hf = (r.y2 - r.y1) * im.h;       // la première de couverture, en pixels de l'image
    if (!(lf > 1 && hf > 1)) return null;
    var surImage = r.x3 - r.x2 > 0.002;                             // l'image porte-t-elle un dos ?
    var rapport = Number(v.largeur) > 0 && Number(v.epaisseur) > 0 ? Number(v.epaisseur) / Number(v.largeur)
      : (surImage ? (r.x3 - r.x2) / (r.x4 - r.x3) : 0.06);
    var e = 100 * Math.min(0.7, Math.max(0.012, rapport));
    /* Le dos est montré à l'échelle de la première. Si l'image lui donne plus
       de largeur que le livre n'a d'épaisseur, on n'en garde que le milieu :
       un titre de dos ne doit jamais être écrasé. */
    var dos = null;
    if (surImage) {
      var demi = Math.min((r.x3 - r.x2) / 2, (e / 100) * (r.x4 - r.x3) / 2), c = (r.x2 + r.x3) / 2;
      dos = [c - demi, c + demi];
    }
    var quatrieme = r.x2 - r.x1 > 0.01;
    return { h: 100 * hf / lf, e: e, dos: dos, quatrieme: quatrieme, images: images, complet: quatrieme };
  }

  function decrireCahier(v, r, images) {
    var doubles = v.pages !== 'simples', milieu = (r.x1 + r.x4) / 2, pages = [];
    var dehors = v.dehors && v.dehors.src && v.dehors.l > 0 && v.dehors.h > 0 ? v.dehors : null;
    var p = function (im, xa, xb) { return { im: im, xa: xa, xb: xb }; };
    images.forEach(function (im) {
      if (doubles) { pages.push(p(im, r.x1, milieu)); pages.push(p(im, milieu, r.x4)); }
      else pages.push(p(im, r.x1, r.x4));
    });
    if (doubles || dehors || v.debut !== 'droite') {
      /* les pages intérieures commencent à gauche : il leur faut une première
         page devant et une dernière derrière — celles de l'extérieur, ou du blanc */
      if (pages.length % 2) pages.push(null);
      pages.unshift(dehors ? p(dehors, milieu, r.x4) : null);
      pages.push(dehors ? p(dehors, r.x1, milieu) : null);
    } else if (pages.length % 2) pages.push(null);
    pages = pages.slice(0, 64);
    var modele = pages.filter(Boolean)[0];
    if (!modele) return null;
    var feuillets = [];
    for (var i = 0; i < pages.length; i += 2) feuillets.push([pages[i], pages[i + 1]]);
    var n = feuillets.length;
    var min = pages[0] ? 0 : 1, max = pages[pages.length - 1] ? n : n - 1;   // on ne s'arrête pas sur une page blanche
    if (min > max) return null;
    return { h: 100 * ((r.y2 - r.y1) * modele.im.h) / ((modele.xb - modele.xa) * modele.im.l), feuillets: feuillets, tournes: min, min: min, max: max,
      complet: !!(pages[0] && pages[pages.length - 1]) };
  }

  function decrireDepliant(v, r, images, mini) {
    var format = Number(v.largeur) > 0 && Number(v.hauteur) > 0 ? Number(v.hauteur) / Number(v.largeur) : 0, volets = [];
    images.forEach(function (im) {
      var l = (r.x4 - r.x1) * im.l, h = (r.y2 - r.y1) * im.h;
      /* une bande porte plusieurs volets : on la découpe d'après le format du volet */
      var n = format ? Math.max(1, Math.round(l / h * format)) : 1;
      for (var k = 0; k < n; k++) volets.push({ im: im, xa: r.x1 + (r.x4 - r.x1) * k / n, xb: r.x1 + (r.x4 - r.x1) * (k + 1) / n });
    });
    if (volets.length < 2) return null;
    volets = volets.slice(0, mini ? 7 : 40);
    var a = volets[0];
    return { h: format ? 100 * format : 100 * ((r.y2 - r.y1) * a.im.h) / ((a.xb - a.xa) * a.im.l), volets: volets, complet: true };
  }

  /* La description de l'objet d'un projet, ou null s'il n'en a pas. */
  function decrireVolume(site, j, mini) {
    var v = j.volume;
    if (site.automatismes.volume === 'jamais' || !v || !OBJETS[v.objet]) return null;
    var images = (Array.isArray(v.images) ? v.images : []).filter(function (i) { return i && i.src && i.l > 0 && i.h > 0; });
    var r = reperes(v), d = null;
    if (v.objet === 'livre' && images.length) d = decrireLivre(v, r, images.slice(0, mini ? 1 : 4));
    else if (v.objet === 'cahier') d = decrireCahier(v, r, images);
    else if (v.objet === 'depliant' && images.length) d = decrireDepliant(v, r, images, mini);
    if (d) { d.objet = v.objet; d.r = r; }
    return d;
  }

  /* Ce que le cahier montre, en clair (aussi utilisé par site.js). */
  function etatCahier(t, n) {
    if (t <= 0) return 'Première de couverture';
    if (t >= n) return 'Quatrième de couverture';
    return n > 2 ? 'Double page ' + t + ' sur ' + (n - 1) : 'Double page';
  }
  /* La largeur occupée par l'accordéon plié à « pli » degrés (aussi utilisée par site.js). */
  function largeurDepliant(n, pli) {
    var a = pli * Math.PI / 180;
    return n * 100 * Math.cos(a) + 60 * Math.sin(a) + 26;
  }

  function htmlLivre(ctx, d, im, mini, dx, premier) {
    var r = d.r, f = function (classe, contenu) { return '<div class="pf-v-face pf-livre-' + classe + '">' + contenu + '</div>'; };
    /* sans dos ou sans quatrième sur l'image : site.js relève la couleur du bord
       de la première, côté dos, et la donne aux faces unies */
    return '<div class="pf-v-objet pf-livre' + (premier ? ' pf-v-choisi' : '') + '" style="--vh:' + nb(d.h) + ';--ve:' + nb(d.e) + ';--dx:' + nb(dx) + ';--v-uni:' + couleurSure(im.couleur, '#d8d5cd') + '"'
      + (!d.dos || !d.quatrieme ? ' data-uni="' + nb(r.x3) + '"' : '') + '>'
      + f('1', decoupe(ctx, im, r.x3, r.x4, r.y1, r.y2, mini))
      + f('4', d.quatrieme ? decoupe(ctx, im, r.x1, r.x2, r.y1, r.y2, mini) : '')
      + f('dos', d.dos ? decoupe(ctx, im, d.dos[0], d.dos[1], r.y1, r.y2, mini) : '')
      + '<div class="pf-v-face pf-v-tranche pf-livre-gouttiere"></div><div class="pf-v-face pf-v-tranche pf-livre-tete"></div><div class="pf-v-face pf-v-tranche pf-livre-queue"></div>'
      + '</div>';
  }

  function htmlCahier(ctx, d, mini) {
    var n = d.feuillets.length, t = d.tournes, y1 = d.r.y1, y2 = d.r.y2;
    var page = function (p, cote) { return '<div class="pf-v-page pf-v-page--' + cote + '">' + (p ? decoupe(ctx, p.im, p.xa, p.xb, y1, y2, mini) : '') + '</div>'; };
    var h = '<div class="pf-v-objet pf-cahier3d" style="--vh:' + nb(d.h) + '"><div class="pf-v-centre" style="--cx:' + (t <= 0 ? -50 : (t >= n ? 50 : 0)) + '">';
    d.feuillets.forEach(function (f, i) {
      h += '<div class="pf-v-feuillet' + (i === t - 1 || i === t ? '' : ' pf-v-cache') + '"' + (i < t ? ' data-tourne' : '') + ' style="--z:' + nb(-(i < t ? n - 1 - i : i) * 0.6) + 'px">' + page(f[0], 'recto') + page(f[1], 'verso') + '</div>';
    });
    return h + '</div></div>';
  }

  function htmlDepliant(ctx, d, mini) {
    var n = d.volets.length, a = PLI * Math.PI / 180;
    var h = '<div class="pf-v-objet pf-depliant" style="--vh:' + nb(d.h) + ';--n:' + n + ';--phi:' + PLI + 'deg;--cos:' + nb(Math.cos(a)) + ';--sin:' + nb(Math.sin(a)) + '">';
    d.volets.forEach(function (p, i) {
      /* la petite scène (carte, aperçu du sommaire) prend la petite image et attend d'être affichée, comme le livre et le cahier */
      var face = decoupe(ctx, p.im, p.xa, p.xb, d.r.y1, d.r.y2, mini);
      /* on n'a pas les images du verso : il reprend le recto, plutôt que de montrer du papier blanc */
      h += '<div class="pf-v-volet" style="--i:' + i + ';--s:' + (i % 2 ? -1 : 1) + '"><div class="pf-v-face pf-v-recto">' + face + '</div><div class="pf-v-face pf-v-verso">' + face + '</div></div>';
    });
    return h + '</div>';
  }

  function commandesVolume(d) {
    var h = '<div class="pf-v-commandes">';
    if (d.objet === 'cahier' && d.max > d.min) {
      h += '<button type="button" class="pf-v-b" data-v="precedent" aria-label="Page précédente">←</button>'
        + '<span class="pf-v-etat" aria-live="polite">' + echapper(etatCahier(d.tournes, d.feuillets.length)) + '</span>'
        + '<button type="button" class="pf-v-b" data-v="suivant" aria-label="Page suivante">→</button>';
    }
    if (d.objet === 'livre' && d.images.length > 1) {
      /* plusieurs livres : sur un écran étroit, un seul à la fois, et de quoi passer de l'un à l'autre */
      h += '<span class="pf-v-exemplaires" role="group" aria-label="Choisir le livre">';
      d.images.forEach(function (im, k) { h += '<button type="button" class="pf-v-b" data-v="exemplaire" data-k="' + k + '" aria-pressed="' + (k ? 'false' : 'true') + '" aria-label="Livre ' + (k + 1) + ' sur ' + d.images.length + '">' + (k + 1) + '</button>'; });
      h += '</span>';
    }
    if (d.objet === 'depliant') {
      h += '<label class="pf-v-pli"><span>Replier</span><input type="range" min="0" max="100" step="1" value="50" data-v="pli" aria-label="Replier ou déplier l’accordéon"><span>Déplier</span></label>'
        /* la lecture d'un volet : la scène s'approche de lui ; on passe au suivant aux flèches (site.js) */
        + '<span class="pf-v-lecture" hidden><button type="button" class="pf-v-b" data-v="precedent" aria-label="Volet précédent">←</button>'
        + '<span class="pf-v-etat" aria-live="polite"></span>'
        + '<button type="button" class="pf-v-b" data-v="suivant" aria-label="Volet suivant">→</button>'
        + '<button type="button" class="pf-v-b" data-v="ensemble">Vue d’ensemble</button></span>';
    }
    /* « Retourner » n'a de sens que si l'autre face existe ; « Agrandir » donne à l'objet presque tout l'écran, pour lire
       une page ou une quatrième de couverture (le dépliant a mieux : la lecture volet par volet) */
    return h + (d.complet ? '<button type="button" class="pf-v-b" data-v="retourner">Retourner</button>' : '')
      + (d.objet !== 'depliant' ? '<button type="button" class="pf-v-b" data-v="agrandir" aria-pressed="false">Agrandir</button>' : '')
      + '<p class="pf-v-aide">Glisser pour tourner l’objet.' + (d.objet === 'depliant' ? ' Cliquer un volet pour le lire.' : (d.objet === 'cahier' && d.max > d.min ? ' Cliquer une page pour la tourner.' : '')) + '</p></div>';
  }

  /* L'objet 3D d'un projet : la scène, et ses commandes. '' si le projet n'en a pas.
     options.mini : la petite scène des cartes de l'index, sans commandes. */
  function volume(ctx, j, options) {
    var mini = !!(options && options.mini), d = decrireVolume(ctx.site, j, mini);
    if (!d) return '';
    var dedans = '', vw, vh, seul = 0, donnees = '';
    if (d.objet === 'livre') {
      var n = d.images.length, pas = 100 + d.e * 0.6 + 26;
      d.images.forEach(function (im, k) { dedans += htmlLivre(ctx, d, im, mini, (k - (n - 1) / 2) * pas, k === 0); });
      vw = (n - 1) * pas + 100 + d.e * 0.9 + 14; vh = d.h + d.e * 0.25 + 8;
      seul = 100 + d.e * 0.9 + 14;                                  // la place d'un seul livre : sur un écran étroit, on les montre un par un
    } else if (d.objet === 'cahier') {
      dedans = htmlCahier(ctx, d, mini);
      vw = d.max > d.min || d.tournes > 0 ? 218 : 116; vh = d.h + 10;
      donnees = ' data-tournes="' + d.tournes + '" data-min="' + d.min + '" data-max="' + d.max + '"';
    } else {
      dedans = htmlDepliant(ctx, d, mini);
      vw = largeurDepliant(d.volets.length, PLI); vh = d.h + 14;
    }
    var h = '<div class="pf-volume pf-volume--' + d.objet + (mini ? ' pf-volume--mini' : '') + '" data-volume="' + d.objet + '" data-tour="' + (d.complet ? 'libre' : 'face') + '"' + donnees
      + (mini ? ' aria-hidden="true"' : ' tabindex="0" role="group" aria-label="' + attr(sansBalises(j.titre) + ' en 3D : ' + OBJETS[d.objet] + '. Glisser, ou utiliser les flèches gauche et droite, pour le tourner.' + (d.objet === 'depliant' ? ' Entrée pour lire les volets un à un, Échap pour revenir.' : '')) + '"') + '>'
      .replace('>', ' style="--sl:' + nb(vw) + ';--sh:' + nb(vh) + (seul ? ';--sl1:' + nb(seul) : '') + '">')
      + '<div class="pf-v-scene"><div class="pf-v-monde">' + dedans + '</div></div></div>';
    return mini ? h : h + commandesVolume(d);
  }

  /* Le choix « À plat / En 3D », au-dessus d'une couverture ou d'une grille. */
  function vues(enVolume) {
    return '<div class="pf-vues" role="group" aria-label="Présentation">'
      + '<button type="button" class="pf-vue" data-vue="plat" aria-pressed="' + (enVolume ? 'false' : 'true') + '">À plat</button>'
      + '<button type="button" class="pf-vue" data-vue="volume" aria-pressed="' + (enVolume ? 'true' : 'false') + '">En 3D</button></div>';
  }

  /* ═══════════════ LE DOSSIER : LE PORTFOLIO EN UN SEUL DOCUMENT ═══════════════

     L'épreuve demande un dossier paginé : le CV en introduction, le tableau de
     synthèse des expériences, les comptes rendus des projets et des
     rendez-vous. Cette page le compose à partir du contenu du site — rien
     n'est saisi deux fois — et se règle pour le papier : le navigateur en fait
     un PDF (Imprimer, puis « Enregistrer au format PDF »).

     Composition : la couverture et son sommaire ; les pages marquées « avant
     les projets » (le CV) ; une feuille par projet visible et laissé « dans le
     dossier à imprimer », dans l'ordre du site ; les pages marquées « après les
     projets » ; le colophon. */

  var HORS_DOSSIER = { titre: 1, contact: 1, bouton: 1, projets: 1, video: 1, bandeau: 1, separateur: 1, code: 1, document: 1 };

  function imageDossier(ctx, image, mini) {
    if (!image || !image.src) return '';
    return '<img src="' + attr(ctx.url(mini && image.mini ? image.mini : image.src)) + '"' + (image.l && image.h ? ' width="' + image.l + '" height="' + image.h + '"' : '')
      + ' alt="' + attr(image.alt || '') + '" decoding="async">';
  }

  function corpsDossier(ctx) {
    var site = ctx.site, n = 0, feuilles = [], sommaire = [];
    /* un document à imprimer : rien ne s'y édite, et toutes les images se chargent d'emblée */
    ctx.edition = false; ctx.typographie = !!site.automatismes.typographie; ctx.impression = true;
    var nom = [site.identite.prenom, site.identite.nom].filter(Boolean).join(' ') || site.site.titre;
    var no = function () { n++; return (n < 10 ? '0' : '') + n; };
    var tete = function (numero, meta) { return '<header class="pf-d-tete"><p class="pf-d-no">' + numero + '</p><p class="pf-d-meta">' + ctx.t(meta) + '</p></header>'; };

    function page(p) {
      var blocs = p.blocs.filter(function (b) { return !HORS_DOSSIER[b.type]; });
      var dedans = rendreBlocs(ctx, blocs);
      if (!dedans) return;
      var numero = no();
      sommaire.push({ no: numero, titre: p.titre, meta: '' });
      feuilles.push('<section class="pf-d-feuille pf-d-page">' + tete(numero, nom) + '<h2 class="pf-d-titre">' + ctx.t(p.titre) + '</h2>' + dedans + '</section>');
    }

    function projet(j) {
      var numero = no(), meta = [j.categories.join(', '), metaProjet(j)].filter(Boolean).join(' — ');
      sommaire.push({ no: numero, titre: j.titre, meta: j.categories[0] || '' });
      var couverture = j.couverture && j.couverture.src ? j.couverture : null;
      /* les textes du projet : la citation, les blocs de texte, dans l'ordre */
      var textes = '';
      j.blocs.forEach(function (b) {
        if (b.masque) return;
        if (b.type === 'citation' && b.texte) textes += '<blockquote class="pf-d-citation">' + ctx.r(b.texte, 'ligne') + (b.source ? '<footer>' + ctx.r(b.source, 'ligne') + '</footer>' : '') + '</blockquote>';
        if ((b.type === 'texte' || b.type === 'duo') && b.html) textes += ctx.r(b.html, 'long');
      });
      /* les images : celles du projet, sans redire la couverture ; quatre au plus, les autres sont sur le site */
      /* Une galerie masquée parce que l'objet 3D la montre déjà revient ici : sur le papier, il n'y a pas d'objet. */
      var deObjet = {}, vol = j.volume && j.volume.objet ? j.volume : null;
      if (vol) (vol.images || []).concat(vol.dehors ? [vol.dehors] : []).forEach(function (i) { if (i && i.src) deObjet[i.src] = 1; });
      var papier = j.blocs.filter(function (b) {
        if (!b.masque) return true;
        var ims = b.type === 'galerie' ? (b.images || []) : (b.image && b.image.src ? [b.image] : []);
        return ims.length > 0 && ims.every(function (i) { return i && deObjet[i.src]; });
      }).map(function (b) { return b.masque ? { type: b.type, image: b.image, images: b.images, legende: b.legende } : b; });
      /* chaque vignette garde sa légende : c'est souvent elle qui porte le crédit (« D'après… », « Photographie : … ») */
      var vues = imagesDe(papier, true).filter(function (v) { return !couverture || v.image.src !== couverture.src; });
      var montrees = vues.slice(0, 4), fiche = ficheHtml(ctx, j.fiche, 'projet:' + j.id + '.fiche');
      var h = '<section class="pf-d-feuille pf-d-projet' + (couverture || montrees.length ? '' : ' pf-d-projet--texte') + '">' + tete(numero, meta)
        + '<h2 class="pf-d-titre">' + ctx.t(j.titre) + '</h2>'
        + (j.sousTitre ? '<p class="pf-d-sous">' + ctx.t(j.sousTitre) + '</p>' : '');
      if (couverture) h += '<figure class="pf-d-couv">' + imageDossier(ctx, couverture, false) + '</figure>';
      var bFiche = fiche ? '<div class="pf-d-fiche"><h3 class="pf-intertitre">' + ctx.t(j.ficheTitre || 'Fiche technique') + '</h3>' + fiche + '</div>' : '';
      var bTexte = '<div class="pf-d-texte pf-prose">' + (j.resume ? '<p class="pf-d-resume">' + ctx.t(j.resume) + '</p>' : '') + textes + '</div>';
      /* sans image, c'est un compte rendu : ses repères en tête, puis le texte sur toute la largeur */
      h += '<div class="pf-d-colonnes">' + (couverture || montrees.length ? bTexte + bFiche : bFiche + bTexte) + '</div>';
      if (montrees.length) {
        h += '<div class="pf-d-images pf-d-images--' + montrees.length + '">';
        montrees.forEach(function (v) {
          var legende = v.legende ? ctx.r(v.legende, 'ligne') : '';
          h += '<figure>' + imageDossier(ctx, v.image, true) + (legende ? '<figcaption>' + legende + '</figcaption>' : '') + '</figure>';
        });
        if (vues.length > montrees.length) h += '<p class="pf-d-suite">' + (vues.length - montrees.length) + ' autre' + (vues.length - montrees.length > 1 ? 's images' : ' image') + ' sur le site.</p>';
        h += '</div>';
      }
      feuilles.push(h + '</section>');
    }

    site.pages.forEach(function (p) { if (!p.masquee && p.dossier === 'debut') page(p); });
    /* Le papier a sa mesure — l'épreuve demande une douzaine de pages —, le site non : un projet décoché « Dans le dossier
       à imprimer » ne prend ici ni feuille ni ligne au sommaire, mais il reste en ligne. D'où ce tri ici, et pas dans
       projetsVisibles : sa page, sa carte, le sommaire de l'accueil et les folios du site ne bougent pas. */
    projetsVisibles(site).filter(function (j) { return j.dossier; }).forEach(projet);
    site.pages.forEach(function (p) { if (!p.masquee && p.dossier === 'fin') page(p); });

    /* la couverture : le nom, les repères, le sommaire */
    var accueil = site.pages.filter(function (p) { return p.adresse === ''; })[0];
    var bref = accueil ? accueil.blocs.filter(function (b) { return b.type === 'fiche' && !b.masque; })[0] : null;
    var domaine = String(site.site.domaine || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
    var e = ligneEpreuve(ctx);
    var couv = '<section class="pf-d-feuille pf-d-couverture">'
      + '<header class="pf-d-tete"><p class="pf-d-no">Portfolio</p><p class="pf-d-meta">' + ctx.t(site.dossier.mention || site.site.signature) + '</p></header>'
      + '<h1 class="pf-d-nom">' + (site.identite.prenom ? ctx.t(site.identite.prenom) + '<br>' : '') + ctx.t(site.identite.nom || site.site.titre) + '</h1>'
      + (site.dossier.mention && site.site.signature ? '<p class="pf-d-signature">' + ctx.t(site.site.signature) + '</p>' : '')
      + (bref ? '<div class="pf-d-bref">' + ficheHtml(ctx, bref.lignes, 'bloc:' + bref.id + '.lignes') + '</div>' : '')
      + '<nav class="pf-d-sommaire" aria-label="Sommaire du dossier"><h2 class="pf-intertitre">Sommaire</h2><ol>'
      + sommaire.map(function (s) { return '<li><span class="pf-d-sommaire-no">' + s.no + '</span><span class="pf-d-sommaire-titre">' + ctx.t(s.titre) + '</span>' + (s.meta ? '<span class="pf-d-sommaire-meta">' + ctx.t(s.meta) + '</span>' : '') + '</li>'; }).join('')
      + '</ol></nav>'
      + '<footer class="pf-d-pied"><p>' + [site.identite.courriel ? '<a class="pf-courriel"' + courrielMasque(site.identite.courriel) + '></a>' : '', domaine ? echapper(domaine) : '', site.identite.ville ? ctx.t(site.identite.ville) : ''].filter(Boolean).join(' · ') + '</p>'
      + (e ? '<p>' + echapper(e) + '.</p>' : '') + '</footer>'
      + (site.pied.colophon || site.pied.mentions ? '<div class="pf-d-colophon">' + champ(ctx, 'p', '', 'pied.colophon', site.pied.colophon, 'riche') + champ(ctx, 'p', '', 'pied.mentions', site.pied.mentions, 'riche') + '</div>' : '')
      + '</section>';

    return '<main id="contenu" class="pf-page pf-page--dossier" tabindex="-1">'
      + '<div class="pf-largeur pf-d-barre"><p>Le portfolio en un seul document, composé à partir du site : ' + (feuilles.length + 1) + (feuilles.length ? ' sections, prêtes' : ' section, prête') + ' à imprimer. Pour en faire un PDF, choisir « Enregistrer au format PDF » dans la fenêtre d’impression.</p>'
      + '<button type="button" class="pf-bouton pf-bouton--plein" data-imprimer>Imprimer ou enregistrer en PDF</button></div>'
      + '<div class="pf-d">' + couv + feuilles.join('') + '</div></main>';
  }

  /* ═══════════════ EN-TÊTE, PIED, PAGES ═══════════════ */

  function libelleMenu(site, m) {
    if (m.libelle) return m.libelle;
    if (m.type === 'page') { var p = parId(site.pages, m.cible); return p ? p.titre : ''; }
    if (m.type === 'projet') { var j = parId(site.projets, m.cible); return j ? j.titre : ''; }
    return m.url || '';
  }

  function entete(ctx) {
    var site = ctx.site, liens = '';
    site.menu.forEach(function (m) {
      var cible = m.type === 'lien' ? { type: 'url', cible: m.url } : { type: m.type, cible: m.cible };
      var href = adresse(site, cible), nom = libelleMenu(site, m);
      if (!href || !nom) return;
      if (m.type === 'page') { var p = parId(site.pages, m.cible); if (!p || p.masquee) return; }
      var courant = (href === './' ? '' : href.replace(/\/$/, '')) === ctx.chemin && m.type !== 'lien';
      var dedans = m.type === 'page' && ctx.type === 'projet' && /projets/.test(href);
      liens += '<li><a href="' + attr(href) + '"' + (courant ? ' aria-current="page"' : (dedans ? ' class="pf-menu-dedans"' : ''))
        + (/^https?:/i.test(href) ? ' target="_blank" rel="noopener"' : '') + '>' + ctx.t(nom) + '</a></li>';
    });
    var negatif = site.automatismes.negatif !== 'jamais'
      ? '<button type="button" class="pf-negatif-bouton" aria-pressed="false" aria-label="Passer en négatif"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg></button>' : '';
    return '<header class="pf-entete' + (site.apparence.entete === 'libre' ? ' pf-entete--libre' : '') + '"><div class="pf-entete-dedans">'
      + '<a class="pf-marque" href="./"' + (ctx.chemin === '' ? ' aria-current="page"' : '') + '>' + ctx.t(site.site.titre) + '</a>'
      + '<nav class="pf-menu" aria-label="Navigation principale"><button type="button" class="pf-menu-bouton" aria-expanded="false" aria-controls="pf-menu-liste">Menu</button>'
      + '<ul id="pf-menu-liste">' + liens + '</ul></nav>' + negatif
      + '</div></header>';
  }

  function pied(ctx) {
    var site = ctx.site;
    var annee = site.automatismes.millesime ? jourDe(ctx.maintenant).slice(0, 4) : '';
    var nom = [site.identite.prenom, site.identite.nom].filter(Boolean).join(' ') || site.site.titre;
    var e = ligneEpreuve(ctx);
    return '<footer class="pf-pied"><div class="pf-largeur pf-pied-grille">'
      + '<div class="pf-pied-colophon"><p class="pf-pied-titre">Colophon</p>' + champ(ctx, 'p', '', 'pied.colophon', site.pied.colophon, 'riche', 'Le colophon : polices, outils, remerciements')
      + (e ? '<p class="pf-pied-epreuve">' + echapper(e) + '.</p>' : '') + '</div>'
      + '<div class="pf-pied-mentions">' + champ(ctx, 'p', '', 'pied.mentions', site.pied.mentions, 'riche', 'Les mentions : droits, crédits')
      + '<p>© ' + (annee ? annee + ' ' : '') + ctx.t(nom) + '</p></div>'
      + '<p class="pf-pied-haut">' + (site.automatismes.dossier && ctx.type !== 'dossier' ? '<a href="dossier/">Le portfolio en PDF</a> · ' : '') + '<a href="' + ctx.ancre('contenu') + '">Haut de page</a></p>'
      + '</div></footer>';
  }

  /* En édition seulement : dire qu'une page ou un projet masqué n'est pas sur le site (le visiteur, lui, n'y arrive jamais) —
     mais pas qu'il est secret : son texte part avec tout le contenu, dans contenu.js, que chacun peut lire. */
  function noteMasque(ctx, texte) {
    return ctx.edition ? '<section class="pf-bloc pf-note-masque"><div class="pf-largeur"><p class="pf-vide">' + texte + '</p></div></section>' : '';
  }

  function corpsPage(ctx, page) {
    return '<main id="contenu" class="pf-page pf-page--' + (page.adresse === '' ? 'accueil' : 'ordinaire') + '" tabindex="-1">'
      + (page.masquee ? noteMasque(ctx, 'Page masquée : elle n’est pas sur le site, mais son texte se lit dans le fichier public contenu.js. Pour la publier, décoche « Masquer cette page » dans l’onglet Pages.') : '')
      + (rendreBlocs(ctx, page.blocs) || (ctx.edition ? '<section class="pf-bloc"><div class="pf-largeur"><p class="pf-vide">Page vide : ajoute un premier bloc.</p></div></section>' : ''))
      + '</main>';
  }

  function corpsProjet(ctx, j) {
    var site = ctx.site, P = 'projet:' + j.id + '.';
    var f = site.automatismes.folios && ctx.folios.projets[j.id] ? ctx.folios.projets[j.id] : null;
    var folio = f ? f.debut : 0;
    ctx.folioSuivant = function () { return f ? ++folio : 0; };

    var meta = '';
    [['Année', 'annee', j.annee], ['Cadre', 'cadre', j.cadre]].forEach(function (m) {
      if (m[2] || ctx.edition) meta += '<div><dt>' + m[0] + '</dt>' + champ(ctx, 'dd', '', P + m[1], m[2], 'texte', m[0]) + '</div>';
    });
    if (j.categories.length) meta += '<div><dt>Nature</dt><dd>' + j.categories.map(function (c) { return ctx.t(c); }).join(', ') + '</dd></div>';
    if (f) meta += '<div><dt>Pages</dt><dd>' + f.debut + (f.fin > f.debut ? '\u00A0–\u00A0' + f.fin : '') + '</dd></div>';

    var h = '<main id="contenu" class="pf-page pf-page--projet" tabindex="-1" data-projet="' + attr(j.titre) + '">'
      + (j.masque ? noteMasque(ctx, 'Projet masqué : il n’est pas sur le site, mais son texte se lit dans le fichier public contenu.js. Pour le publier, décoche « Masquer ce projet » dans sa fiche (onglet Projets).') : '');
    h += '<header class="pf-bloc pf-projet-entete"><div class="pf-largeur">'
      + '<p class="pf-fil"><a href="./">Sommaire</a></p>'
      + champ(ctx, 'h1', 'pf-titre-page', P + 'titre', j.titre, 'texte', 'Titre du projet')
      + champ(ctx, 'p', 'pf-projet-sous', P + 'sousTitre', j.sousTitre, 'texte', 'Sous-titre')
      + (meta ? '<dl class="pf-projet-meta">' + meta + '</dl>' : '')
      + '</div></header>';

    var aCouverture = !!(j.couverture && j.couverture.src), premiere = ctx.premiereImage;
    /* au choix du visiteur, l'objet n'est pas forcément montré d'emblée : ses images attendent alors qu'on le demande */
    ctx.volumeEnAttente = site.automatismes.volume === 'choix' && aCouverture && !(j.volume && j.volume.ouverture === 'volume');
    var objet = volume(ctx, j);
    ctx.volumeEnAttente = false;
    /* l'objet prend-il seul la place ? alors l'image à plat, cachée, ne doit ni passer devant lui ni être chargée pour rien */
    var cachee = !!objet && site.automatismes.volume !== 'choix' && !ctx.edition;
    if (!cachee) ctx.premiereImage = premiere;
    if (aCouverture || ctx.edition || objet) {
      /* sans image de couverture, l'objet est seul : pas de choix à proposer */
      var choix = objet && site.automatismes.volume === 'choix' && (aCouverture || ctx.edition), enVolume = !!objet && (!choix || j.volume.ouverture === 'volume');
      h += '<div class="pf-bloc pf-projet-couverture' + (site.apparence.presentation === 'page' ? ' pf-feuille' : '')
        + (objet ? ' pf-a-volume' + (enVolume ? ' pf-en-volume' : '') : '') + '"' + (choix ? ' data-vues="' + (enVolume ? 'volume' : 'plat') + '"' : '') + '><div class="pf-largeur">'
        + (choix ? vues(enVolume) : '')
        + figure(ctx, j.couverture, { adresse: P + 'couverture', sizes: '100vw', folio: f ? f.debut : 0, cachee: cachee })
        + (objet ? '<div class="pf-volume-bloc">' + objet + '</div>' : '')
        + '</div></div>';
    }

    var fiche = ficheHtml(ctx, j.fiche, P + 'fiche');
    if (j.resume || fiche || ctx.edition) {
      h += '<div class="pf-bloc pf-projet-intro"><div class="pf-largeur pf-projet-intro-grille">'
        + champ(ctx, 'p', 'pf-resume', P + 'resume', j.resume, 'texte', 'Le résumé du projet, en une à trois phrases')
        + (fiche ? '<div class="pf-projet-fiche">' + champ(ctx, 'h2', 'pf-intertitre', P + 'ficheTitre', j.ficheTitre || 'Fiche technique', 'texte', 'Titre de la fiche') + fiche + '</div>' : '')
        + '</div></div>';
    }

    h += rendreBlocs(ctx, j.blocs);

    if (site.automatismes.suivant) {
      var liste = projetsVisibles(site), i = liste.indexOf(j);
      var s = liste.length > 1 && i >= 0 ? liste[(i + 1) % liste.length] : null;
      if (s) {
        h += '<nav class="pf-bloc pf-suivant" aria-label="Projet suivant"><a class="pf-largeur" href="projets/' + attr(s.adresse) + '/">'
          + '<span class="pf-suivant-mot">Projet suivant</span><span class="pf-suivant-titre">' + ctx.t(s.titre) + '</span>'
          + '<span class="pf-suivant-meta">' + ctx.t(metaProjet(s)) + '</span></a></nav>';
      }
    }
    ctx.folioSuivant = null;
    return h + '</main>';
  }

  function corpsIntrouvable(ctx) {
    var site = ctx.site;
    return '<main id="contenu" class="pf-page pf-page--introuvable" tabindex="-1"><section class="pf-bloc pf-b-titre"><div class="pf-largeur">'
      + '<p class="pf-surtitre">Erreur 404</p>'
      + champ(ctx, 'h1', 'pf-titre-page', 'introuvable.titre', site.introuvable.titre, 'texte', 'Titre')
      + champ(ctx, 'p', 'pf-chapo', 'introuvable.texte', site.introuvable.texte, 'texte', 'Texte')
      + '<p><a class="pf-bouton pf-bouton--plein" href="./">Revenir au sommaire</a></p>'
      + '</div></section></main>';
  }

  function decor(ctx) {
    var site = ctx.site, h = '';
    if (site.apparence.reperes) h += '<div class="pf-reperes" aria-hidden="true"><i></i><i></i><i></i><i></i></div>';
    return h;
  }

  /* LE rendu d'une page. chemin inconnu → la page introuvable. */
  function rendre(site, chemin, options) {
    var ctx = contexte(site, chemin, options);
    var route = trouver(site, ctx.chemin, { masques: ctx.edition });      // en édition, une page masquée s'ouvre quand même
    var titreSite = site.site.titre, r;
    if (!route) {
      ctx.type = 'introuvable';
      r = { type: 'introuvable', titre: site.introuvable.titre + ' — ' + titreSite, description: site.introuvable.texte, image: null, main: corpsIntrouvable(ctx) };
    } else if (route.type === 'dossier') {
      ctx.type = 'dossier';
      r = { type: 'dossier', id: 'dossier', titre: 'Le portfolio en PDF — ' + titreSite, description: site.site.description, image: site.site.partage, main: corpsDossier(ctx) };
    } else if (route.type === 'projet') {
      var j = parId(site.projets, route.id);
      ctx.type = 'projet';
      r = { type: 'projet', id: j.id, titre: j.titre + ' — ' + titreSite, description: j.resume || j.sousTitre || site.site.description, image: j.couverture, main: corpsProjet(ctx, j) };
    } else {
      var p = parId(site.pages, route.id);
      ctx.type = 'page';
      r = {
        type: 'page', id: p.id,
        titre: p.adresse === '' ? titreSite + (site.site.signature ? ' — ' + site.site.signature : '') : p.titre + ' — ' + titreSite,
        description: p.description || site.site.description, image: site.site.partage, main: corpsPage(ctx, p)
      };
    }
    r.chemin = route ? route.chemin : ctx.chemin;
    r.titre = sansBalises(r.titre);
    r.description = sansBalises(r.description);
    r.entete = entete(ctx);
    r.pied = pied(ctx);
    r.corps = '<a class="pf-evitement" href="' + ctx.ancre('contenu') + '">Aller au contenu</a>' + r.entete + r.main + r.pied + decor(ctx);
    r.classes = 'pf-type-' + r.type + ' pf-titres-' + attr(site.apparence.titres) + ' pf-marges-' + attr(site.apparence.marges);
    return r;
  }

  /* ═══════════════ VARIABLES CSS ═══════════════ */

  function variables(site, options) {
    var a = site.apparence, d = DUOS[a.duo] || DUOS.atelier;
    var titre = d.titre, texte = d.texte, perso = '';
    var pileTitre = titre.pile, pileTexte = texte.pile;
    (a.polices || []).forEach(function (p) {
      if (!p || !p.nom || !p.fichier) return;
      var url = options && options.medias ? options.medias(p.fichier) : p.fichier;
      perso += '@font-face{font-family:"' + String(p.nom).replace(/["\\;{}<>]/g, '') + '";src:url("' + String(url).replace(/["\\<>]/g, '') + '");font-display:swap}';
      var pile = '"' + String(p.nom).replace(/["\\;{}<>]/g, '') + '", ';
      if (p.role === 'titre') pileTitre = pile + pileTitre;
      if (p.role === 'texte') pileTexte = pile + pileTexte;
    });
    function jeu(c, repli) {
      var ton = couleurSure(c.ton, repli.ton);
      /* --sur-ton : la couleur d'un texte posé SUR le ton direct (blanc ou noir, le plus lisible) */
      return '--papier:' + couleurSure(c.papier, repli.papier) + ';--encre:' + couleurSure(c.encre, repli.encre) + ';--ton:' + ton
        + ';--sur-ton:' + (contraste(ton, '#ffffff') >= contraste(ton, '#000000') ? '#ffffff' : '#000000') + ';';
    }
    var normal = jeu(a, DEFAUT_APPARENCE), negatif = jeu(a.negatif, DEFAUT_APPARENCE.negatif);
    var marges = { serrees: 0.6, normales: 1, amples: 1.45 }[a.marges] || 1;
    var css = perso
      /* --ton-papier : le ton direct du mode clair, pour ce qui reste du papier blanc même en négatif (le dossier à imprimer) */
      + ':root{' + normal + '--ton-papier:' + couleurSure(a.ton, DEFAUT_APPARENCE.ton) + ';'
      + '--f-titre:' + pileTitre + ';--f-texte:' + pileTexte + ';--f-etiquette:' + d.etiquette.pile + ';'
      + '--titre-graisse:' + (titre.graisse || 700) + ';--titre-chasse:' + (titre.chasse || 100) + ';--titre-casse:' + (titre.casse || 'none') + ';--titre-interlettre:' + (titre.interlettre || '0') + ';'
      + '--echelle:' + (Math.min(1.3, Math.max(0.8, Number(a.echelle) || 1))) + ';--marges:' + marges + ';--rayon:' + (Math.min(40, Math.max(0, Number(a.angles) || 0))) + 'px}'
      + ':root.pf-negatif{' + negatif + '}';
    /* le papier : toute page imprimée du site est en A4, avec ses marges, un titre courant et un folio
       (les folios ne sortent que dans les navigateurs qui savent écrire dans les marges ; sans eux, la page reste juste) */
    var courantTitre = String(site.site.titre || '').replace(/["\\<>\r\n]/g, ' ');
    css += '@page{size:A4;margin:16mm 15mm 18mm;@bottom-left{content:"' + courantTitre + ' — portfolio";font:7.5pt ' + d.etiquette.pile + ';color:#666}'
      + '@bottom-right{content:counter(page);font:600 7.5pt ' + d.etiquette.pile + ';color:#666}}'
      + '@page :first{@bottom-left{content:none}@bottom-right{content:none}}';
    if (a.css) css += '\n' + String(a.css).replace(/<\/style/gi, '<\\/style');
    return css;
  }

  /* ═══════════════ FICHIERS ═══════════════ */

  /* Les n premiers caractères d'un texte, entiers : un émoji tient sur deux unités, et le couper en deux faisait
     échouer toute la fabrication des pages (« URI malformed »). Une demi-paire isolée est écartée. */
  function premiers(texte, n) {
    return (String(texte === undefined || texte === null ? '' : texte).match(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[^\uD800-\uDFFF]/g) || []).slice(0, n).join('');
  }

  function pastille(site) {
    var lettres = premiers(site.site.pastille || (premiers(site.identite.prenom, 1) + premiers(site.identite.nom, 1)) || premiers(site.site.titre, 1), 3);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="' + couleurSure(site.apparence.ton, '#e30613') + '"/>'
      + '<text x="32" y="43" font-family="Arial Narrow,Arial,sans-serif" font-weight="700" font-size="' + (lettres.length > 2 ? 24 : 30) + '" text-anchor="middle" fill="' + (contraste(site.apparence.ton, '#ffffff') >= 3 ? '#ffffff' : '#000000') + '">' + echapper(lettres.toUpperCase()) + '</text></svg>';
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }

  function racineAbsolue(site) {
    var d = String(site.site.domaine || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
    if (d) return 'https://' + d + '/';
    /* Sans nom de domaine, le site vit chez GitHub Pages : son adresse se déduit du dépôt où il est publié.
       Elle sert aux aperçus de partage (image, adresse), à l'adresse canonique et au plan du site. */
    var pub = site.publication || {}, m = /^([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)$/.exec(String(pub.depot || '').trim());
    if (!m) return '';
    var hote = m[1].toLowerCase() + '.github.io', dossier = String(pub.dossier || '').replace(/^\/+|\/+$/g, '');
    return 'https://' + hote + '/' + (m[2].toLowerCase() === hote ? '' : m[2] + '/') + (dossier ? dossier + '/' : '');
  }

  function remplir(gabarit, valeurs) {
    return String(gabarit).replace(/\{\{([a-z-]+)\}\}/g, function (m, cle) { return valeurs[cle] !== undefined ? valeurs[cle] : ''; });
  }

  /* Le fichier HTML complet d'une page. options.introuvable : fabrique 404.html. */
  function page(site, chemin, gabarit, options) {
    options = options || {};
    var r = rendre(site, options.introuvable ? '\u0000introuvable' : chemin, options);
    var c = options.introuvable ? '' : r.chemin;
    var profondeur = c ? c.split('/').length : 0, base = './';
    if (profondeur) { base = ''; for (var i = 0; i < profondeur; i++) base += '../'; }
    var abs = racineAbsolue(site), d = DUOS[site.apparence.duo] || DUOS.atelier;
    var h = '';
    if (abs && r.type !== 'introuvable') h += '<link rel="canonical" href="' + attr(abs + (c ? c + '/' : '')) + '">\n';
    if (!site.site.indexation || r.type === 'introuvable' || r.type === 'dossier') h += '<meta name="robots" content="noindex">\n';
    h += '<meta property="og:type" content="' + (r.type === 'projet' ? 'article' : 'website') + '">\n'
      + '<meta property="og:title" content="' + attr(r.titre) + '">\n'
      + '<meta property="og:description" content="' + attr(r.description) + '">\n'
      + '<meta property="og:site_name" content="' + attr(site.site.titre) + '">\n';
    if (abs) h += '<meta property="og:url" content="' + attr(abs + (c ? c + '/' : '')) + '">\n';
    var image = r.image && r.image.src ? r.image : site.site.partage;
    if (abs && image && image.src) h += '<meta property="og:image" content="' + attr(abs + image.src) + '">\n<meta name="twitter:card" content="summary_large_image">\n';
    h += '<link rel="icon" href="' + attr(pastille(site)) + '">\n';
    d.fichiers.forEach(function (f) { h += '<link rel="preload" href="' + attr(f) + '" as="font" type="font/woff2" crossorigin>\n'; });

    var avantBase = '';
    if (options.introuvable) {
      /* 404.html est servi à n'importe quelle profondeur : sa base ne peut pas être
         relative. On choisit la plus longue racine connue qui préfixe l'adresse. */
      var candidats = ['/'];
      var pub = site.publication || {};
      if (pub.depot) {
        var nomDepot = String(pub.depot).split('/')[1] || '';
        if (nomDepot && !/\.github\.io$/i.test(nomDepot)) candidats.push('/' + nomDepot + '/' + (pub.dossier ? pub.dossier + '/' : ''));
        else if (pub.dossier) candidats.push('/' + pub.dossier + '/');
      }
      avantBase = '<script>(function(){var b=document.querySelector("base"),p=location.pathname,c=' + JSON.stringify(candidats)
        + ',m="/";if(/\\/404\\.html$/.test(p)){b.href=p.replace(/404\\.html$/,"");return}for(var i=0;i<c.length;i++)if(p.indexOf(c[i])===0&&c[i].length>m.length)m=c[i];b.href=m})();<\/script>\n';
      base = '/';
    }

    return remplir(gabarit, {
      langue: attr(site.site.langue || 'fr'), chemin: attr(options.introuvable ? '\u0000' : c).replace('\u0000', '404'),
      empreinte: empreinte(site), classes: r.classes, racine: base, 'apres-base': avantBase,
      titre: echapper(r.titre), description: attr(r.description), entetes: h,
      negatif: attr(site.automatismes.negatif), v: PF.version,
      variables: variables(site, options), corps: r.corps
    });
  }

  /* Tous les fichiers fabriqués à partir du contenu. */
  function construire(site, gabarit, options) {
    var fichiers = [];
    routes(site).forEach(function (r) {
      fichiers.push({ chemin: (r.chemin ? r.chemin + '/' : '') + 'index.html', contenu: page(site, r.chemin, gabarit, options) });
    });
    var o404 = {}; Object.keys(options || {}).forEach(function (k) { o404[k] = options[k]; }); o404.introuvable = true;
    fichiers.push({ chemin: '404.html', contenu: page(site, '', gabarit, o404) });
    var abs = racineAbsolue(site);
    if (abs && site.site.indexation) {
      var jour = jourDe(site.meta.tireLe);
      fichiers.push({
        chemin: 'sitemap.xml',
        contenu: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + routes(site).filter(function (r) { return r.type !== 'dossier'; }).map(function (r) { return '  <url><loc>' + echapper(abs + (r.chemin ? r.chemin + '/' : '')) + '</loc>' + (jour ? '<lastmod>' + jour + '</lastmod>' : '') + '</url>'; }).join('\n')
          + '\n</urlset>\n'
      });
    }
    fichiers.push({
      chemin: 'robots.txt',
      contenu: 'User-agent: *\n' + (site.site.indexation ? 'Allow: /\n' : 'Disallow: /\n') + 'Disallow: /editeur.html\n' + (abs && site.site.indexation ? 'Sitemap: ' + abs + 'sitemap.xml\n' : '')
    });
    fichiers.push({ chemin: 'moteur/pages.json', contenu: JSON.stringify(fichiers.map(function (f) { return f.chemin; }).concat(['moteur/pages.json']).sort(), null, 1) + '\n' });
    return fichiers;
  }

  /* ═══════════════ EXPORT ═══════════════ */

  PF.identifiant = identifiant; PF.empreinte = empreinte; PF.adresseDepuis = adresseDepuis;
  PF.ADRESSES_RESERVEES = ADRESSES_RESERVEES;
  PF.echapper = echapper; PF.typo = typo; PF.typoRiche = typoRiche; PF.nettoyer = nettoyer; PF.sansBalises = sansBalises;
  PF.contraste = contraste; PF.couleurSure = couleurSure;
  PF.normaliser = normaliser; PF.vide = vide;
  PF.routes = routes; PF.trouver = trouver; PF.adresse = adresse; PF.nettoyerChemin = nettoyerChemin;
  PF.projetsVisibles = projetsVisibles; PF.imagesDe = imagesDe; PF.folios = folios;
  PF.rendre = rendre; PF.variables = variables; PF.page = page; PF.construire = construire; PF.pastille = pastille;
  PF.dateLongue = dateLongue; PF.etatCahier = etatCahier; PF.largeurDepliant = largeurDepliant; PF.decrireVolume = decrireVolume;
  PF.BLOCS = BLOCS; PF.DUOS = DUOS; PF.PAPIERS = PAPIERS; PF.MOUVEMENT = MOUVEMENT;
  PF.AUTOMATISMES = AUTOMATISMES; PF.APPARENCE = APPARENCE; PF.PROJET = CHAMPS_PROJET; PF.PAGE = CHAMPS_PAGE; PF.SITE = CHAMPS_SITE;
  PF.DEFAUTS = { apparence: DEFAUT_APPARENCE, automatismes: DEFAUT_AUTOMATISMES, mouvement: DEFAUT_MOUVEMENT };

  racine.PF = PF;
  if (typeof module !== 'undefined' && module.exports) module.exports = PF;
})(typeof globalThis !== 'undefined' ? globalThis : this);
