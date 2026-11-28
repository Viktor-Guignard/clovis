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

  var PF = { version: '0.2.0' };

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

  var ADRESSES_RESERVEES = ['projets', 'medias', 'moteur', 'marbre', 'polices', 'outils', 'editeur', '404', 'index'];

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

  /* Même chose sur du HTML : on ne touche qu'au texte, jamais aux balises. */
  function typoRiche(html) {
    return String(html || '').split(/(<[^>]+>)/).map(function (m) {
      return m.charAt(0) === '<' ? m : typo(m.replace(/&nbsp;/g, INSEC));
    }).join('');
  }

  /* ═══════════════ NETTOYAGE DU TEXTE RICHE ═══════════════ */

  var EN_LIGNE = { b: 1, strong: 1, i: 1, em: 1, u: 1, s: 1, sup: 1, sub: 1, br: 1, a: 1, span: 1, mark: 1 };
  var EN_BLOC = { p: 1, h3: 1, h4: 1, ul: 1, ol: 1, li: 1, blockquote: 1 };
  var A_VIDER = { script: 1, style: 1, iframe: 1, object: 1, embed: 1, svg: 1, math: 1, template: 1, noscript: 1, head: 1, title: 1 };
  var SYNONYMES = { div: 'p', h1: 'h3', h2: 'h3', h5: 'h4', h6: 'h4', strike: 's', del: 's' };

  function lienSur(href) {
    var h = String(href || '').replace(/[\u0000-\u0020]+/g, '').trim();
    if (!h) return '';
    if (/^(https?:|mailto:|tel:|page:|projet:)/i.test(h)) return String(href).trim();
    if (/^[a-z][a-z0-9+.-]*:/i.test(h)) return '';          // javascript:, data:, vbscript:…
    return String(href).trim();                             // chemin relatif, ancre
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
    { cle: 'agrandir', type: 'bascule', libelle: 'Agrandir une image au clic' }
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
    { cle: 'masque', type: 'bascule', libelle: 'Masquer ce projet' }
  ];
  var CHAMPS_PAGE = [
    { cle: 'titre', type: 'texte', libelle: 'Nom de la page' },
    { cle: 'adresse', type: 'adresse', libelle: 'Adresse de la page' },
    { cle: 'description', type: 'long', libelle: 'Description', aide: 'Pour les moteurs de recherche et les aperçus de partage.' },
    { cle: 'masquee', type: 'bascule', libelle: 'Masquer cette page' }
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
    { groupe: 'Pied de page', champs: [
      { cle: 'pied.colophon', type: 'riche', libelle: 'Colophon' },
      { cle: 'pied.mentions', type: 'riche', libelle: 'Mentions' }
    ] },
    { groupe: 'Page introuvable', champs: [
      { cle: 'introuvable.titre', type: 'texte', libelle: 'Titre' },
      { cle: 'introuvable.texte', type: 'long', libelle: 'Texte' }
    ] }
  ];

  var DEFAUT_AUTOMATISMES = { typographie: true, folios: true, tri: 'manuel', filtres: true, suivant: true, epreuve: true, millesime: true, negatif: 'bouton', agrandir: true };
  var DEFAUT_APPARENCE = {
    papier: '#ffffff', encre: '#000000', ton: '#e30613',
    negatif: { papier: '#0c0c0c', encre: '#f4f2ec', ton: '#ff4a3d' },
    duo: 'atelier', polices: [], echelle: 1, titres: 'francs', marges: 'normales', angles: 0,
    presentation: 'page', reperes: true, entete: 'fixe', css: ''
  };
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
    if (!Array.isArray(site.mouvement)) site.mouvement = copie(DEFAUT_MOUVEMENT);
    site.introuvable = completer(site.introuvable || {}, { titre: 'Page blanche', texte: 'Cette page n’a pas été imprimée, ou elle a changé d’adresse.' });
    site.pied = completer(site.pied || {}, { colophon: '', mentions: '' });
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
      completer(p, { titre: 'Page', description: '', masquee: false });
      p.blocs = blocs(p.blocs);
      if (p.adresse === '' && !accueilVu) { accueilVu = true; return; }
      var a = adresseDepuis(p.adresse || p.titre) || 'page', base = a, n = 2;
      while (prises[a] || ADRESSES_RESERVEES.indexOf(a) >= 0) a = base + '-' + (n++);
      prises[a] = 1; p.adresse = a;
    });
    var prisesProjets = {};
    site.projets.forEach(function (j) {
      id(j, 'j');
      completer(j, { titre: 'Projet', sousTitre: '', annee: '', categories: [], cadre: '', resume: '', couverture: null, ficheTitre: 'Fiche technique', fiche: [], masque: false, vedette: false });
      if (!Array.isArray(j.categories)) j.categories = [];
      if (!Array.isArray(j.fiche)) j.fiche = [];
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

  function routes(site) {
    var r = [];
    site.pages.forEach(function (p) { if (!p.masquee) r.push({ chemin: p.adresse, type: 'page', id: p.id }); });
    projetsVisibles(site).forEach(function (j) { r.push({ chemin: 'projets/' + j.adresse, type: 'projet', id: j.id }); });
    return r;
  }

  function nettoyerChemin(chemin) {
    return String(chemin || '').replace(/[?#].*$/, '').replace(/index\.html$/, '').replace(/^\/+|\/+$/g, '');
  }

  function trouver(site, chemin) {
    var c = nettoyerChemin(chemin);
    var liste = routes(site);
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
    if (lien.type === 'page') { var p = parId(site.pages, lien.cible); return p ? (p.adresse ? p.adresse + '/' : './') : ''; }
    if (lien.type === 'projet') { var j = parId(site.projets, lien.cible); return j ? 'projets/' + j.adresse + '/' : ''; }
    if (lien.type === 'courriel') return lien.cible ? 'mailto:' + lien.cible : '';
    return lienSur(lien.cible);
  }

  /* ═══════════════ FOLIOS ═══════════════ */

  function imagesDe(blocs) {
    var liste = [];
    (blocs || []).forEach(function (b) {
      if (b.masque) return;
      if ((b.type === 'image' || b.type === 'duo') && b.image && b.image.src) liste.push(b.image);
      if (b.type === 'galerie') (b.images || []).forEach(function (i) { if (i && i.src) liste.push(i); });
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
      /* liens internes « page:… » et « projet:… », liens sortants */
      return h.replace(/<a href="([^"]*)"/g, function (m, href) {
        var brut = href.replace(/&amp;/g, '&');
        if (/^(page|projet):/.test(brut)) return '<a href="' + attr(adresse(site, brut) || './') + '"';
        if (/^https?:/i.test(brut)) return '<a href="' + href + '" target="_blank" rel="noopener"';
        return m;
      });
    };
    ctx.ancre = function (id) { return (ctx.chemin ? ctx.chemin + '/' : './') + '#' + id; };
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
    var srcset = image.mini ? ' srcset="' + attr(ctx.url(image.mini)) + ' ' + largeurMini(image) + 'w, ' + attr(src) + ' ' + (image.l || 1600) + 'w" sizes="' + attr(options.sizes || '100vw') + '"' : '';
    var hate = !options.discrete && ctx.premiereImage;
    if (!options.discrete) ctx.premiereImage = false;
    return '<img class="pf-img' + (options.classe ? ' ' + options.classe : '') + '" src="' + attr(src) + '"' + srcset
      + (image.l && image.h ? ' width="' + image.l + '" height="' + image.h + '"' : '')
      + ' alt="' + attr(options.alt !== undefined ? options.alt : (image.alt || '')) + '"'
      + (options.discrete ? ' fetchpriority="low"' : (hate ? ' fetchpriority="high"' : ' loading="lazy"')) + ' decoding="async"'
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

  function dateLongue(iso) {
    var mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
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
        sizes: b.largeur === 'colonne' ? '(min-width: 800px) 720px, 100vw' : '100vw', folio: ctx.folioSuivant ? ctx.folioSuivant() : 0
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
      FOND
    ],
    defaut: function () { return { variante: 'sommaire', titre: 'Sommaire', categorie: '', vedettes: false, limite: 0 }; },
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
      var h = ouvrir(ctx, b, 'pf-b-projets--' + attr(v)) + '<div class="pf-largeur">';
      h += champ(ctx, 'h2', 'pf-intertitre', B(b, 'titre'), b.titre, 'texte', 'Titre');

      /* les filtres : fabriqués à partir des catégories réellement présentes */
      var cats = [];
      liste.forEach(function (j) { j.categories.forEach(function (c) { if (c && cats.indexOf(c) < 0) cats.push(c); }); });
      if (site.automatismes.filtres && cats.length > 1 && v !== 'chemin' && voulues.length !== 1) {
        h += '<div class="pf-filtres" role="group" aria-label="Filtrer les projets"><button type="button" class="pf-filtre" data-filtre="" aria-pressed="true">Tout</button>';
        cats.forEach(function (c) { h += '<button type="button" class="pf-filtre" data-filtre="' + attr(c) + '" aria-pressed="false">' + ctx.t(c) + '</button>'; });
        h += '</div>';
      }
      if (!liste.length) return h + '<p class="pf-vide">' + (ctx.edition ? 'Aucun projet pour l’instant : crée le premier dans l’onglet Projets.' : 'Les projets arrivent.') + '</p></div></section>';

      var folio = function (j) { return site.automatismes.folios && ctx.folios.projets[j.id] ? ctx.folios.projets[j.id].debut : 0; };
      var cat = function (j) { return ' data-categories="' + attr(j.categories.join('|')) + '"'; };

      if (v === 'grille') {
        h += '<ul class="pf-cartes">';
        liste.forEach(function (j) {
          h += '<li class="pf-carte"' + cat(j) + '><a href="projets/' + attr(j.adresse) + '/">'
            + '<span class="pf-carte-image pf-cadre">' + (img(ctx, j.couverture, { sizes: '(min-width: 900px) 33vw, (min-width: 560px) 50vw, 100vw', alt: '' }) || '<span class="pf-carte-sans" aria-hidden="true">' + ctx.t(j.categories[0] || j.titre) + '</span>') + '</span>'
            + '<span class="pf-carte-titre">' + ctx.t(j.titre) + '</span>'
            + '<span class="pf-carte-meta">' + ctx.t(metaProjet(j)) + '</span></a></li>';
        });
        h += '</ul>';
      } else if (v === 'chemin') {
        h += '<div class="pf-chemin" data-defile="chemin" tabindex="0" role="group" aria-label="Chemin de fer : toutes les pages du portfolio">';
        liste.forEach(function (j) {
          var f = ctx.folios.projets[j.id] ? ctx.folios.projets[j.id].debut : 0;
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
          h += '<li' + cat(j) + '><a class="pf-sommaire-ligne" href="projets/' + attr(j.adresse) + '/">'
            + '<span class="pf-sommaire-vignette">' + img(ctx, j.couverture ? { src: j.couverture.mini || j.couverture.src, l: j.couverture.l, h: j.couverture.h, couleur: j.couverture.couleur } : null, { alt: '', discrete: true }) + '</span>'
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
        if (r && r.url && lienSur(r.url)) liens += '<li><a href="' + attr(lienSur(r.url)) + '" target="_blank" rel="noopener me">' + ctx.t(r.nom || r.url) + '</a></li>';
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
    var y = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/.exec(u);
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
    var annee = site.automatismes.millesime ? String(ctx.maintenant || '').slice(0, 4) : '';
    var nom = [site.identite.prenom, site.identite.nom].filter(Boolean).join(' ') || site.site.titre;
    var e = ligneEpreuve(ctx);
    return '<footer class="pf-pied"><div class="pf-largeur pf-pied-grille">'
      + '<div class="pf-pied-colophon"><p class="pf-pied-titre">Colophon</p>' + champ(ctx, 'p', '', 'pied.colophon', site.pied.colophon, 'riche', 'Le colophon : polices, outils, remerciements')
      + (e ? '<p class="pf-pied-epreuve">' + echapper(e) + '.</p>' : '') + '</div>'
      + '<div class="pf-pied-mentions">' + champ(ctx, 'p', '', 'pied.mentions', site.pied.mentions, 'riche', 'Les mentions : droits, crédits')
      + '<p>© ' + (annee ? annee + ' ' : '') + ctx.t(nom) + '</p></div>'
      + '<p class="pf-pied-haut"><a href="' + ctx.ancre('contenu') + '">Haut de page</a></p>'
      + '</div></footer>';
  }

  function corpsPage(ctx, page) {
    return '<main id="contenu" class="pf-page pf-page--' + (page.adresse === '' ? 'accueil' : 'ordinaire') + '" tabindex="-1">'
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

    var h = '<main id="contenu" class="pf-page pf-page--projet" tabindex="-1" data-projet="' + attr(j.titre) + '">';
    h += '<header class="pf-bloc pf-projet-entete"><div class="pf-largeur">'
      + '<p class="pf-fil"><a href="./">Sommaire</a></p>'
      + champ(ctx, 'h1', 'pf-titre-page', P + 'titre', j.titre, 'texte', 'Titre du projet')
      + champ(ctx, 'p', 'pf-projet-sous', P + 'sousTitre', j.sousTitre, 'texte', 'Sous-titre')
      + (meta ? '<dl class="pf-projet-meta">' + meta + '</dl>' : '')
      + '</div></header>';

    if ((j.couverture && j.couverture.src) || ctx.edition) {
      h += '<div class="pf-bloc pf-projet-couverture' + (site.apparence.presentation === 'page' ? ' pf-feuille' : '') + '"><div class="pf-largeur">'
        + figure(ctx, j.couverture, { adresse: P + 'couverture', sizes: '100vw', folio: f ? f.debut : 0 }) + '</div></div>';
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
    var route = trouver(site, ctx.chemin);
    var titreSite = site.site.titre, r;
    if (!route) {
      ctx.type = 'introuvable';
      r = { type: 'introuvable', titre: site.introuvable.titre + ' — ' + titreSite, description: site.introuvable.texte, image: null, main: corpsIntrouvable(ctx) };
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
      + ':root{' + normal
      + '--f-titre:' + pileTitre + ';--f-texte:' + pileTexte + ';--f-etiquette:' + d.etiquette.pile + ';'
      + '--titre-graisse:' + (titre.graisse || 700) + ';--titre-chasse:' + (titre.chasse || 100) + ';--titre-casse:' + (titre.casse || 'none') + ';--titre-interlettre:' + (titre.interlettre || '0') + ';'
      + '--echelle:' + (Math.min(1.3, Math.max(0.8, Number(a.echelle) || 1))) + ';--marges:' + marges + ';--rayon:' + (Math.min(40, Math.max(0, Number(a.angles) || 0))) + 'px}'
      + ':root.pf-negatif{' + negatif + '}';
    if (a.css) css += '\n' + String(a.css).replace(/<\/style/gi, '<\\/style');
    return css;
  }

  /* ═══════════════ FICHIERS ═══════════════ */

  function pastille(site) {
    var lettres = String(site.site.pastille || ((site.identite.prenom || '').charAt(0) + (site.identite.nom || '').charAt(0)) || site.site.titre.charAt(0)).slice(0, 3);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="' + couleurSure(site.apparence.ton, '#e30613') + '"/>'
      + '<text x="32" y="43" font-family="Arial Narrow,Arial,sans-serif" font-weight="700" font-size="' + (lettres.length > 2 ? 24 : 30) + '" text-anchor="middle" fill="' + (contraste(site.apparence.ton, '#ffffff') >= 3 ? '#ffffff' : '#000000') + '">' + echapper(lettres.toUpperCase()) + '</text></svg>';
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }

  function racineAbsolue(site) {
    var d = String(site.site.domaine || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
    return d ? 'https://' + d + '/' : '';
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
    if (!site.site.indexation || r.type === 'introuvable') h += '<meta name="robots" content="noindex">\n';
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
      var jour = String(site.meta.tireLe || '').slice(0, 10);
      fichiers.push({
        chemin: 'sitemap.xml',
        contenu: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + routes(site).map(function (r) { return '  <url><loc>' + echapper(abs + (r.chemin ? r.chemin + '/' : '')) + '</loc>' + (jour ? '<lastmod>' + jour + '</lastmod>' : '') + '</url>'; }).join('\n')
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
  PF.dateLongue = dateLongue;
  PF.BLOCS = BLOCS; PF.DUOS = DUOS; PF.PAPIERS = PAPIERS; PF.MOUVEMENT = MOUVEMENT;
  PF.AUTOMATISMES = AUTOMATISMES; PF.APPARENCE = APPARENCE; PF.PROJET = CHAMPS_PROJET; PF.PAGE = CHAMPS_PAGE; PF.SITE = CHAMPS_SITE;
  PF.DEFAUTS = { apparence: DEFAUT_APPARENCE, automatismes: DEFAUT_AUTOMATISMES, mouvement: DEFAUT_MOUVEMENT };

  racine.PF = PF;
  if (typeof module !== 'undefined' && module.exports) module.exports = PF;
})(typeof globalThis !== 'undefined' ? globalThis : this);
