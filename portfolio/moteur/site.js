/* Portfolio — le site dans le navigateur.
   Les pages sont déjà là, en HTML, quand ce script arrive : il ne fait
   qu'ajouter ce qu'un fichier statique ne sait pas faire — passer d'une page à
   l'autre sans rechargement, animer, agrandir une image, faire défiler une bande.

   Rien de ce qui est ici n'est nécessaire pour LIRE le site. */
(function () {
  'use strict';
  var PF = window.PF, doc = document, html = doc.documentElement;
  function abandon() { html.classList.remove('pf-premiere'); html.classList.add('pf-pret'); }
  if (!PF || !window.PORTFOLIO) { abandon(); return; }

  /* L'empreinte du contenu tel qu'il est écrit dans contenu.js — relevée AVANT
     de le compléter : c'est elle qui est inscrite dans les pages pré-rendues. */
  var TIRAGE = PF.empreinte(window.PORTFOLIO);
  var site = PF.normaliser(window.PORTFOLIO);
  var param = new URLSearchParams(location.search);
  var EDITION = param.get('marbre') === '1';      // la page est l'aperçu de l'éditeur
  var edition = false;                            // le rendu porte-t-il les attributs d'édition ?
  var medias = null;                              // chemins → URL locales (images pas encore publiées)

  /* La racine du site, en absolu. On FIGE ensuite <base> dessus : sinon un
     pushState vers une autre profondeur changerait le sens des URL relatives. */
  var RACINE = new URL('./', doc.baseURI).href;
  var baseEl = doc.querySelector('base');
  if (baseEl) baseEl.setAttribute('href', RACINE);

  var FICHIER = location.protocol === 'file:';
  var MODE = FICHIER || param.get('adresses') === 'diese' ? 'diese' : 'chemins';
  var reduit = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var FIGE = param.get('fige') === '1';           // pour les captures : aucune animation
  if (FIGE) reduit = true;

  var courant = '';            // la route affichée
  var enTransition = false;
  var tour = 0;                // le numéro de la navigation en cours
  var parti = false;           // la page a-t-elle été montée une première fois ?
  var fermerVisionneuse = null;  // de quoi fermer la visionneuse, quand elle est ouverte
  var positions = {};          // défilement mémorisé par route, pour le retour arrière
  var nettoyages = [];         // ce qu'il faut défaire avant le prochain rendu

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function regles(quand) { return site.mouvement.filter(function (r) { return r.actif && r.quand === quand && PF.MOUVEMENT[quand] && PF.MOUVEMENT[quand].effets[r.alors]; }); }
  function regle(quand, alors) { var l = regles(quand).filter(function (r) { return !alors || r.alors === alors; }); return l[0] || null; }
  function fixe(el) { el.setAttribute('data-pf-fixe', ''); return el; }

  /* ───────── adresses ───────── */

  function cheminDeURL(url) {
    var u;
    try { u = new URL(url, RACINE); } catch (e) { return null; }
    if (MODE === 'diese') {
      if (/^#\//.test(u.hash)) return PF.nettoyerChemin(u.hash.slice(2));
    }
    if (u.href.indexOf(RACINE) !== 0) return null;
    /* Les paramètres et l'ancre s'en vont AVANT le décodage : un pour-cent mal formé dans un paramètre (« ?promo=50% »,
       « ?nom=Andr%E9 ») levait une exception au démarrage, et tout le script s'arrêtait — plus de menu sur téléphone. */
    var reste = u.href.slice(RACINE.length).replace(/[?#].*$/, '');
    try { reste = decodeURI(reste); } catch (e) { }
    return PF.nettoyerChemin(reste);
  }
  function urlDe(chemin) {
    if (MODE === 'diese') return location.href.replace(/#.*$/, '') + '#/' + chemin;
    return RACINE + (chemin ? chemin + '/' : '');
  }
  function routeInitiale() {
    if (MODE === 'diese') {
      if (/^#\//.test(location.hash)) return PF.nettoyerChemin(location.hash.slice(2));
      var d = html.getAttribute('data-chemin');
      return d === '404' ? '\u0000' : (d || '');
    }
    var c = cheminDeURL(location.href);
    return c === null ? '\u0000' : c;
  }

  /* ───────── rendu dans la page ───────── */

  var CLASSES_ETAT = /^(pf-js|pf-pret|pf-negatif|pf-premiere|pf-defile-bas|pf-edition)$/;

  function poser(chemin) {
    nettoyages.forEach(function (f) { try { f(); } catch (e) { } });
    nettoyages = [];
    /* Ce que la page précédente a pu laisser ouvert : la visionneuse, et le menu, qui verrouille le défilement. Sans
       cela, un retour arrière menu ouvert laissait une page qui ne défile plus, ou une image d'une autre page par-dessus. */
    if (fermerVisionneuse) fermerVisionneuse();
    doc.body.style.overflow = '';
    var r = PF.rendre(site, chemin, { edition: edition, medias: medias });
    var v = doc.getElementById('pf-variables');
    if (v) v.textContent = PF.variables(site, { medias: medias });
    /* les classes de <html> : on garde l'état, on remplace ce qui vient du contenu */
    html.className = html.className.split(/\s+/).filter(function (c) { return CLASSES_ETAT.test(c); }).concat(r.classes.split(' ')).join(' ');
    html.setAttribute('data-negatif', site.automatismes.negatif);
    $$('body > *').forEach(function (n) {
      if (n.tagName === 'SCRIPT' || n.hasAttribute('data-pf-fixe')) return;
      n.remove();
    });
    doc.body.insertAdjacentHTML('afterbegin', r.corps);
    doc.title = r.titre;
    var d = $('meta[name="description"]'); if (d) d.setAttribute('content', r.description);
    html.setAttribute('data-chemin', r.type === 'introuvable' ? '404' : r.chemin);
    courant = r.type === 'introuvable' ? '\u0000' : r.chemin;
    return r;
  }

  function defilerVers(ancre, doux) {
    var id = String(ancre || '').replace(/^#/, '');
    var cible = id && id !== 'contenu' ? doc.getElementById(id) : null;
    if (cible) cible.scrollIntoView({ behavior: doux && !reduit ? 'smooth' : 'auto', block: 'start' });
    else window.scrollTo({ top: 0, behavior: doux && !reduit ? 'smooth' : 'auto' });
  }

  function transition(echange) {
    var r = regle('changement');
    if (!r || reduit || edition) { echange(); return Promise.resolve(); }
    var v = r.vitesse || 1, courbe = 'cubic-bezier(.62,0,.3,1)';
    var main = $('#contenu');
    try {
      if (r.alors === 'feuille') {
        var passe = fixe(doc.createElement('div')); passe.className = 'pf-passe'; doc.body.appendChild(passe);
        return passe.animate([{ transform: 'translateY(101%)' }, { transform: 'translateY(0)' }], { duration: 330 / v, easing: courbe, fill: 'forwards' }).finished
          .then(function () { echange(); return passe.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-101%)' }], { duration: 400 / v, easing: courbe, fill: 'forwards', delay: 70 }).finished; })
          .then(function () { passe.remove(); }, function () { passe.remove(); });
      }
      return (main ? main.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170 / v, fill: 'forwards' }).finished : Promise.resolve()).then(function () {
        echange();
        var n = $('#contenu');
        if (!n) return;
        var depart = r.alors === 'glisse' ? { opacity: 0, transform: 'translateY(46px)' } : { opacity: 0 };
        return n.animate([depart, { opacity: 1, transform: 'none' }], { duration: (r.alors === 'glisse' ? 520 : 300) / v, easing: 'cubic-bezier(.2,.7,.2,1)' }).finished;
      });
    } catch (e) { echange(); return Promise.resolve(); }
  }

  /* Aller à une route. options : { ancre, historique:false, position } */
  function aller(chemin, options) {
    options = options || {};
    if (enTransition) return;
    positions[courant] = window.scrollY;
    enTransition = true;
    /* Un retour arrière pendant la transition lance une autre navigation : celle-ci ne doit plus rien poser, ni écrire
       son adresse dans l'historique (on se retrouvait avec l'adresse d'une page et le contenu d'une autre). */
    var mien = ++tour;
    var termine = function () { if (mien === tour) enTransition = false; };
    transition(function () {
      if (mien !== tour) return;
      /* la page est montée ici : le démarrage différé (attente des polices) n'a plus à le refaire — il doublait les
         écouteurs, et « Menu » s'ouvrait et se refermait dans le même clic */
      parti = true;
      poser(chemin);
      if (options.historique !== false) {
        try {
          if (MODE === 'diese') { if (location.hash !== '#/' + chemin) history.pushState({ pf: chemin }, '', urlDe(chemin)); }
          else history.pushState({ pf: chemin }, '', urlDe(chemin) + (options.ancre || ''));
        } catch (e) { }
      }
      if (options.position !== undefined) window.scrollTo(0, options.position);
      else defilerVers(options.ancre, false);
      monter(false);
      var m = $('#contenu'); if (m) { try { m.focus({ preventScroll: true }); } catch (e) { } }
      doc.dispatchEvent(new CustomEvent('pf:rendu', { detail: { chemin: courant } }));
    }).then(termine, termine);
  }

  function auClic(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    /* « #ancre » tout court : sur cette page, quoi qu'en dise <base> (c'est le cas de la page introuvable) */
    var brut = a.getAttribute('href');
    if (brut.charAt(0) === '#' && !/^#\//.test(brut)) { e.preventDefault(); defilerVers(brut, true); viserAncre(brut); return; }
    var u;
    try { u = new URL(a.href); } catch (err) { return; }
    if (u.href.indexOf(RACINE) !== 0) return;
    var reste = u.href.slice(RACINE.length).replace(/#.*$/, '').replace(/\?.*$/, '');
    if (/\.[a-z0-9]{2,5}$/i.test(reste) && !/(^|\/)index\.html$/i.test(reste)) return;   // un fichier : PDF, image, éditeur…
    try { reste = decodeURI(reste); } catch (err) { return; }      // adresse mal formée : le navigateur fera son travail
    var chemin = MODE === 'diese' && /^#\//.test(u.hash) ? PF.nettoyerChemin(u.hash.slice(2)) : PF.nettoyerChemin(reste);
    var ancre = MODE === 'diese' && /^#\//.test(u.hash) ? '' : u.hash;
    if (!PF.trouver(site, chemin)) return;                 // adresse inconnue : le navigateur fera son travail
    e.preventDefault();
    var menu = $('.pf-menu--ouvert'); if (menu) fermerMenu();
    if (chemin === courant) { defilerVers(ancre, true); viserAncre(ancre); return; }
    aller(chemin, { ancre: ancre });
  }
  /* Le focus suit l'ancre : « Aller au contenu » doit faire sauter le menu au clavier, pas seulement remonter la page. */
  function viserAncre(ancre) {
    var cible = doc.getElementById(String(ancre || '').replace(/^#/, ''));
    if (cible && cible.hasAttribute('tabindex')) { try { cible.focus({ preventScroll: true }); } catch (e) { } }
  }

  /* ───────── comportements ───────── */

  function fermerMenu() {
    var nav = $('.pf-menu'), b = $('.pf-menu-bouton');
    if (nav) nav.classList.remove('pf-menu--ouvert');
    if (b) { b.setAttribute('aria-expanded', 'false'); b.textContent = 'Menu'; }
    doc.body.style.overflow = '';
  }
  function monterMenu() {
    var b = $('.pf-menu-bouton'), nav = $('.pf-menu');
    if (!b || !nav) return;
    b.addEventListener('click', function () {
      var ouvert = nav.classList.toggle('pf-menu--ouvert');
      b.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
      b.textContent = ouvert ? 'Fermer' : 'Menu';
      doc.body.style.overflow = ouvert ? 'hidden' : '';
    });
  }

  function monterNegatif() {
    var b = $('.pf-negatif-bouton');
    if (!b) return;
    var maj = function () {
      var n = html.classList.contains('pf-negatif');
      b.setAttribute('aria-pressed', n ? 'true' : 'false');
      b.setAttribute('aria-label', n ? 'Revenir en positif' : 'Passer en négatif');
      b.title = n ? 'Revenir en positif' : 'Passer en négatif';
    };
    maj();
    b.addEventListener('click', function () {
      var n = html.classList.toggle('pf-negatif');
      try { localStorage.setItem('pf_negatif', n ? '1' : '0'); } catch (e) { }
      maj();
    });
  }

  /* Le nom, sur la page de titre, occupe exactement la largeur de la page. */
  function ajuster() {
    $$('.pf-nom').forEach(function (el) {
      el.style.fontSize = '';
      var boite = el.parentNode.getBoundingClientRect().width;
      if (!boite) return;
      var sonde = el.cloneNode(true);
      sonde.removeAttribute('data-m'); sonde.removeAttribute('contenteditable');
      sonde.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;width:auto;font-size:200px;left:-99999px;top:0;margin:0;line-height:1';
      el.parentNode.appendChild(sonde);
      var large = sonde.getBoundingClientRect().width;
      sonde.remove();
      if (!large) return;
      var force = parseFloat(getComputedStyle(html).getPropertyValue('--force')) || 1;
      /* jamais plus haut qu'un tiers d'écran par ligne : le sommaire doit rester en vue */
      var taille = Math.min(boite / large * 200 * 0.995 * Math.min(force, 1), window.innerHeight * 0.31 * Math.max(force, 1));
      el.style.fontSize = Math.max(40, taille) + 'px';
    });
  }

  function marquerVu() { html.classList.remove('pf-premiere'); try { sessionStorage.setItem('pf_vu', '1'); } catch (e) { } }

  /* L'ouverture : une seule séquence, une seule fois par visite. */
  function ouverture(force) {
    var nom = $('.pf-nom');
    var r = regle('ouverture');
    var suite = $$('.pf-epreuve, .pf-signature, .pf-page--accueil .pf-sommaire > li');
    if (!nom || !r || reduit || edition) { marquerVu(); return; }
    if (!force && !html.classList.contains('pf-premiere')) return;
    var v = r.vitesse || 1;
    suite.forEach(function (el, i) { el.classList.add('pf-entre'); el.classList.remove('pf-vu'); el.style.setProperty('--i', Math.min(i, 14)); });
    marquerVu();
    var apres = function () {
      suite.forEach(function (el) { el.classList.add('pf-vu'); });
      setTimeout(function () { suite.forEach(function (el) { el.classList.remove('pf-entre', 'pf-vu'); el.style.removeProperty('--i'); }); }, 1700);
    };
    try {
      if (r.alors === 'calage') {
        /* Trois passages d'encre hors repérage qui se calent : en multiplication
           sur papier clair, cyan + magenta + jaune donnent le noir. */
        var negatif = html.classList.contains('pf-negatif');
        var encres = negatif ? ['#ff2d2d', '#1fe06a', '#3f5dff'] : ['#00a0e3', '#e5007d', '#ffed00'];
        var ecarts = [[-0.085, 0.03, -1.2], [0.07, -0.045, 0.9], [0.02, 0.075, 0.4]];
        var contenu = nom.innerHTML;
        nom.classList.add('pf-calage', 'pf-calage-encours');
        nom.innerHTML = '<span class="pf-calage-fond">' + contenu + '</span>';
        var fins = encres.map(function (c, i) {
          var couche = doc.createElement('span');
          couche.className = 'pf-calage-couche'; couche.setAttribute('aria-hidden', 'true');
          couche.style.color = c; couche.innerHTML = contenu;
          nom.appendChild(couche);
          return couche.animate([
            { opacity: 0, transform: 'translate(' + ecarts[i][0] * 2.2 + 'em,' + ecarts[i][1] * 2.2 + 'em) rotate(' + ecarts[i][2] + 'deg)' },
            { opacity: 1, transform: 'translate(' + ecarts[i][0] + 'em,' + ecarts[i][1] + 'em) rotate(' + ecarts[i][2] * 0.5 + 'deg)', offset: 0.32 },
            { opacity: 1, transform: 'translate(' + ecarts[i][0] * 0.6 + 'em,' + ecarts[i][1] * 0.6 + 'em) rotate(' + ecarts[i][2] * 0.25 + 'deg)', offset: 0.58 },
            { opacity: 1, transform: 'none' }
          ], { duration: 1500 / v, delay: (120 + i * 90) / v, easing: 'cubic-bezier(.3,.7,.1,1)', fill: 'both' }).finished;
        });
        nom.style.opacity = '1';
        Promise.all(fins).then(function () {
          nom.innerHTML = contenu; nom.classList.remove('pf-calage', 'pf-calage-encours'); nom.style.opacity = '';
        }, function () { nom.innerHTML = contenu; nom.classList.remove('pf-calage', 'pf-calage-encours'); nom.style.opacity = ''; });
        setTimeout(apres, 900 / v);
      } else if (r.alors === 'composition') {
        /* lettre à lettre, comme on range des caractères dans un composteur */
        var brut = nom.innerHTML;
        var n = 0;
        var compose = brut.split(/(<[^>]+>)/).map(function (m) {
          if (m.charAt(0) === '<') return m;
          return m.replace(/&[a-z#0-9]+;|[^\s]/gi, function (c) { return '<span class="pf-lettre" style="--n:' + (n++) + '">' + c + '</span>'; });
        }).join('');
        nom.innerHTML = compose; nom.style.opacity = '1';
        var lettres = $$('.pf-lettre', nom);
        var dernier = null;
        lettres.forEach(function (l, i) {
          dernier = l.animate([{ opacity: 0, transform: 'translateY(.35em) rotate(4deg)' }, { opacity: 1, transform: 'none' }], { duration: 420 / v, delay: (i * 55) / v, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
        });
        var remettre = function () { nom.innerHTML = brut; nom.style.opacity = ''; };
        if (dernier) dernier.finished.then(remettre, remettre); else remettre();
        setTimeout(apres, Math.min(1400, lettres.length * 55 + 200) / v);
      } else {
        nom.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900 / v, easing: 'ease-out' });
        nom.style.opacity = '';
        setTimeout(apres, 250 / v);
      }
    } catch (e) { nom.style.opacity = ''; apres(); }
  }

  /* Apparitions au défilement : seulement ce qui est sous le pli au départ. */
  function monterApparitions() {
    if (reduit || edition || !('IntersectionObserver' in window)) return;
    var CIBLES = {
      images: '.pf-page .pf-cadre', titres: '.pf-page .pf-intertitre, .pf-citation blockquote, .pf-suivant-titre',
      textes: '.pf-prose, .pf-resume, .pf-chapo', blocs: '.pf-page > .pf-bloc'
    };
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('pf-vu'); obs.unobserve(en.target); } });
    }, { rootMargin: '0px 0px 6% 0px', threshold: 0.01 });   /* un rien avant l'entrée dans l'écran : jamais de trou blanc */
    regles('apparition').forEach(function (r) {
      $$(CIBLES[r.cible] || CIBLES.images).forEach(function (el) {
        if (el.classList.contains('pf-app') || el.closest('.pf-sommaire, .pf-chemin, .pf-cartes')) return;
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
        el.classList.add('pf-app', 'pf-app--' + r.alors);
        el.style.setProperty('--vitesse', r.vitesse || 1);
        obs.observe(el);
      });
    });
    nettoyages.push(function () { obs.disconnect(); });
  }

  /* classes d'état tirées des automatisations (survols, liens) */
  function poserClasses() {
    ['pf-survol-apercu', 'pf-survol-reperage', 'pf-survol-ton', 'pf-lien-souligne', 'pf-lien-surligne'].forEach(function (c) { html.classList.remove(c); });
    regles('survol-projet').forEach(function (r) { html.classList.add('pf-survol-' + r.alors); });
    var l = regle('survol-lien'); if (l) html.classList.add('pf-lien-' + l.alors);
    var m = $('#contenu');
    if (m) { if (site.automatismes.agrandir && !edition) m.setAttribute('data-agrandir', ''); else m.removeAttribute('data-agrandir'); }
  }

  /* l'aperçu volant du sommaire */
  function auSurvol(e) {
    if (!html.classList.contains('pf-survol-apercu')) return;
    var ligne = e.target.closest ? e.target.closest('.pf-sommaire-ligne') : null;
    if (!ligne) return;
    var v = $('.pf-sommaire-vignette', ligne);
    if (!v) return;
    var objet = $('.pf-volume', v);
    if (objet) armerVolume(objet);                 // son éclairage et la couleur de ses faces unies, au premier survol
    var w = v.offsetWidth || 300, h = v.offsetHeight || 220;
    var x = Math.min(Math.max(12, e.clientX + 28), window.innerWidth - w - 12);
    var y = Math.min(Math.max(12, e.clientY - h * 0.55), window.innerHeight - h - 12);
    v.style.setProperty('--px', x + 'px'); v.style.setProperty('--py', y + 'px');
  }

  /* gamme de contrôle, folio courant, état de l'en-tête : un seul écouteur de défilement */
  var gamme = null, folio = null, tic = false;
  function auDefilement() {
    if (tic) return;
    tic = true;
    requestAnimationFrame(function () {
      tic = false;
      var y = window.scrollY, haut = doc.documentElement.scrollHeight - window.innerHeight;
      html.classList.toggle('pf-defile-bas', y > 6);
      if (gamme) gamme.style.setProperty('--avance', haut > 40 ? Math.min(1, y / haut).toFixed(4) : 0);
      if (folio) majFolio();
    });
  }
  function majFolio() {
    var milieu = window.innerHeight * 0.5, meilleur = null, ecart = Infinity;
    $$('#contenu [data-folio]').forEach(function (f) {
      var r = f.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight || !r.width) return;
      if (r.right < 0 || r.left > window.innerWidth) return;
      var e = Math.abs((r.top + r.bottom) / 2 - milieu);
      if (e < ecart) { ecart = e; meilleur = f; }
    });
    if (!meilleur) { folio.classList.remove('pf-visible'); return; }
    var main = $('#contenu');
    folio.innerHTML = PF.echapper(main.getAttribute('data-projet') || '') + ' — <b>p. ' + PF.echapper(meilleur.getAttribute('data-folio')) + '</b>';
    folio.classList.add('pf-visible');
  }
  function monterDefilement() {
    var veutGamme = !!regle('defilement', 'gamme') && !edition;
    var veutFolio = !!regle('defilement', 'folio') && site.automatismes.folios && !edition && !!$('.pf-page--projet');
    if (veutGamme && !gamme) { gamme = fixe(doc.createElement('div')); gamme.className = 'pf-gamme'; gamme.setAttribute('aria-hidden', 'true'); doc.body.appendChild(gamme); }
    if (!veutGamme && gamme) { gamme.remove(); gamme = null; }
    if (veutFolio && !folio) { folio = fixe(doc.createElement('div')); folio.className = 'pf-folio-courant'; folio.setAttribute('aria-hidden', 'true'); doc.body.appendChild(folio); }
    if (!veutFolio && folio) { folio.remove(); folio = null; }
    auDefilement();
  }

  /* le repère de montage qui suit le pointeur */
  var curseur = null;
  function monterCurseur() {
    var veut = !!regle('curseur', 'repere') && !edition && !reduit && window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (veut && !curseur) { curseur = fixe(doc.createElement('div')); curseur.className = 'pf-curseur'; curseur.setAttribute('aria-hidden', 'true'); doc.body.appendChild(curseur); }
    if (!veut && curseur) { curseur.remove(); curseur = null; }
  }
  function auPointeur(e) {
    auSurvol(e);
    if (!curseur || e.pointerType === 'touch') return;
    curseur.style.setProperty('--cx', e.clientX + 'px'); curseur.style.setProperty('--cy', e.clientY + 'px');
    curseur.classList.add('pf-visible');
    var sur = e.target.closest ? e.target.closest('a, button, [data-agrandir] .pf-cadre, [data-defile]') : null;
    curseur.classList.toggle('pf-sur-lien', !!sur);
  }

  /* bandes, feuilleteurs, chemin de fer */
  function monterDefiles() {
    $$('[data-defile]').forEach(function (piste) {
      var mode = piste.getAttribute('data-defile');
      var barre = piste.nextElementSibling && piste.nextElementSibling.classList.contains('pf-defile-barre') ? piste.nextElementSibling : null;
      var items = $$(':scope > *', piste);
      var avant = barre ? $('.pf-defile-avant', barre) : null, apres = barre ? $('.pf-defile-apres', barre) : null, compteur = barre ? $('.pf-defile-compteur', barre) : null;
      if (barre && items.length < 2 && mode === 'feuilleteur') barre.hidden = true;

      function index() {
        var ref = piste.getBoundingClientRect(), meilleur = 0, ecart = Infinity;
        var cible = mode === 'feuilleteur' ? ref.left + ref.width / 2 : ref.left + parseFloat(getComputedStyle(piste).paddingLeft || 0);
        items.forEach(function (it, i) {
          var r = it.getBoundingClientRect();
          var p = mode === 'feuilleteur' ? (r.left + r.right) / 2 : r.left;
          var e = Math.abs(p - cible);
          if (e < ecart) { ecart = e; meilleur = i; }
        });
        return meilleur;
      }
      function maj() {
        var i = index(), fin = piste.scrollLeft >= piste.scrollWidth - piste.clientWidth - 2;
        if (compteur) compteur.textContent = (i + 1) + ' / ' + items.length;
        if (avant) avant.disabled = piste.scrollLeft <= 2;
        if (apres) apres.disabled = fin;
      }
      function pas(sens) {
        if (mode === 'feuilleteur') {
          var cible = items[Math.max(0, Math.min(items.length - 1, index() + sens))];
          if (cible) piste.scrollTo({ left: cible.offsetLeft - (piste.clientWidth - cible.offsetWidth) / 2, behavior: reduit ? 'auto' : 'smooth' });
        } else piste.scrollBy({ left: sens * piste.clientWidth * 0.8, behavior: reduit ? 'auto' : 'smooth' });
      }
      /* Une image paresseuse ne part que lorsqu'elle approche de l'écran, et les navigateurs ne s'accordent pas sur ce
         qu'« approcher » veut dire dans une bande qui défile de côté : la diapositive suivante arriverait vide.
         On demande donc d'avance les images voisines de celles qu'on regarde. */
      function avance() {
        var ref = piste.getBoundingClientRect(), marge = ref.width * 1.5;
        items.forEach(function (it) {
          var r = it.getBoundingClientRect();
          if (r.left > ref.right + marge || r.right < ref.left - marge) return;
          $$('img[loading="lazy"]', it).forEach(function (im) { im.loading = 'eager'; });
        });
      }
      if (avant) avant.addEventListener('click', function () { pas(-1); });
      if (apres) apres.addEventListener('click', function () { pas(1); });
      piste.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { pas(1); e.preventDefault(); }
        if (e.key === 'ArrowLeft') { pas(-1); e.preventDefault(); }
      });
      var t = null;
      piste.addEventListener('scroll', function () { if (t) return; t = requestAnimationFrame(function () { t = null; maj(); avance(); if (folio) majFolio(); }); }, { passive: true });
      /* la première avance attend que la bande approche de l'écran : rien ne part pour une bande qu'on ne verra pas */
      if ('IntersectionObserver' in window) {
        var guet = new IntersectionObserver(function (entrees) {
          if (entrees.some(function (en) { return en.isIntersecting; })) { guet.disconnect(); avance(); }
        }, { rootMargin: '300px 0px' });
        guet.observe(piste);
        nettoyages.push(function () { guet.disconnect(); });
      }

      /* glisser à la souris (les écrans tactiles défilent déjà nativement) */
      if (mode !== 'feuilleteur') {
        var depart = null, bouge = false;
        piste.addEventListener('pointerdown', function (e) {
          if (e.pointerType !== 'mouse' || e.button !== 0) return;
          depart = { x: e.clientX, gauche: piste.scrollLeft }; bouge = false;
        });
        var deplace = function (e) {
          if (!depart) return;
          var dx = e.clientX - depart.x;
          if (!bouge && Math.abs(dx) > 6) { bouge = true; piste.classList.add('pf-glisse'); }
          if (bouge) piste.scrollLeft = depart.gauche - dx;
        };
        var lache = function () { if (!depart) return; depart = null; setTimeout(function () { piste.classList.remove('pf-glisse'); bouge = false; }, 0); };
        window.addEventListener('pointermove', deplace); window.addEventListener('pointerup', lache);
        nettoyages.push(function () { window.removeEventListener('pointermove', deplace); window.removeEventListener('pointerup', lache); });
        piste.addEventListener('click', function (e) { if (bouge) { e.preventDefault(); e.stopPropagation(); } }, true);
        piste.addEventListener('dragstart', function (e) { e.preventDefault(); });
      }
      maj();
    });
  }

  /* filtres de catégorie */
  function monterFiltres() {
    $$('.pf-filtres').forEach(function (groupe) {
      var bloc = groupe.closest('.pf-bloc');
      $$('.pf-filtre', groupe).forEach(function (b) {
        b.addEventListener('click', function () {
          var f = b.getAttribute('data-filtre');
          $$('.pf-filtre', groupe).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          $$('[data-categories]', bloc).forEach(function (el) {
            el.hidden = !!f && el.getAttribute('data-categories').split('|').indexOf(f) < 0;
          });
        });
      });
    });
  }

  /* vidéos : rien ne part chez YouTube ou Vimeo avant le clic */
  function monterVideos() {
    $$('.pf-video-lancer').forEach(function (b) {
      b.addEventListener('click', function () {
        var f = doc.createElement('iframe');
        f.src = b.getAttribute('data-video'); f.title = 'Vidéo';
        f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture'); f.setAttribute('allowfullscreen', '');
        b.replaceWith(f);
      });
    });
  }

  /* l'adresse électronique, recollée ici pour ne pas traîner en clair dans le HTML */
  function monterCourriels() {
    $$('a.pf-courriel[data-c1]').forEach(function (a) {
      var adr = a.getAttribute('data-c1') + '@' + a.getAttribute('data-c2');
      a.setAttribute('href', 'mailto:' + adr);
      a.textContent = adr;
    });
  }

  /* la visionneuse : une image en grand, les autres aux flèches */
  var vis = null;
  function ouvrirVisionneuse(images, depart, origine) {
    var i = depart;
    if (!vis) {
      vis = fixe(doc.createElement('div'));
      vis.className = 'pf-visionneuse'; vis.setAttribute('role', 'dialog'); vis.setAttribute('aria-modal', 'true'); vis.setAttribute('aria-label', 'Image agrandie');
      vis.innerHTML = '<div class="pf-visionneuse-scene"><img alt=""></div><div class="pf-visionneuse-barre"><button type="button" data-v="avant" aria-label="Image précédente">←</button><button type="button" data-v="apres" aria-label="Image suivante">→</button><p></p><button type="button" data-v="fermer" aria-label="Fermer">✕</button></div>';
      doc.body.appendChild(vis);
    }
    var img = $('img', vis), texte = $('p', vis);
    function montrer() {
      var s = images[i];
      img.src = s.src; img.alt = s.alt || '';
      texte.textContent = (images.length > 1 ? (i + 1) + ' / ' + images.length + (s.legende ? ' — ' : '') : '') + (s.legende || '');
      $('[data-v="avant"]', vis).hidden = $('[data-v="apres"]', vis).hidden = images.length < 2;
    }
    function fermer() {
      vis.hidden = true; doc.body.style.overflow = '';
      doc.removeEventListener('keydown', touche, true);
      fermerVisionneuse = null;
      if (origine && origine.focus && origine.isConnected) { try { origine.focus({ preventScroll: true }); } catch (e) { } }
    }
    function touche(e) {
      if (e.key === 'Escape') { fermer(); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { i = (i + 1) % images.length; montrer(); }
      else if (e.key === 'ArrowLeft') { i = (i - 1 + images.length) % images.length; montrer(); }
      else if (e.key === 'Tab') {            // le focus reste dans la visionneuse
        var b = $$('button:not([hidden])', vis), k = b.indexOf(doc.activeElement);
        b[(k + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); e.preventDefault();
      }
    }
    vis.onclick = function (e) {
      var b = e.target.closest('[data-v]');
      if (b && b.getAttribute('data-v') === 'avant') { i = (i - 1 + images.length) % images.length; montrer(); }
      else if (b && b.getAttribute('data-v') === 'apres') { i = (i + 1) % images.length; montrer(); }
      else if (b || e.target === img || e.target.classList.contains('pf-visionneuse-scene')) fermer();
    };
    if (fermerVisionneuse) fermerVisionneuse();          // jamais deux écouteurs de clavier à la fois
    doc.addEventListener('keydown', touche, true);
    fermerVisionneuse = fermer;
    vis.hidden = false; doc.body.style.overflow = 'hidden';
    montrer();
    $('[data-v="fermer"]', vis).focus();
  }
  function auClicImage(e) {
    if (!site.automatismes.agrandir || edition || e.defaultPrevented) return;
    var cadre = e.target.closest ? e.target.closest('#contenu .pf-figure .pf-cadre') : null;
    if (!cadre || cadre.closest('a, .pf-glisse')) return;
    /* seulement ce que la page montre : la couverture à plat, cachée quand l'objet 3D la remplace, n'en est pas */
    var toutes = $$('#contenu .pf-figure .pf-cadre img').filter(function (im) { return im.getClientRects().length > 0; });
    var liste = toutes.map(function (im) {
      var fig = im.closest('.pf-figure'), l = fig ? $('.pf-legende', fig) : null;
      /* la plus grande version : la dernière du srcset, sinon src */
      var grand = im.getAttribute('srcset') ? im.getAttribute('srcset').split(',').pop().trim().split(/\s+/)[0] : im.getAttribute('src');
      return { src: new URL(grand, RACINE).href, alt: im.alt, legende: l ? l.textContent : '' };
    });
    var depart = toutes.indexOf($('img', cadre));
    if (depart < 0) return;
    ouvrirVisionneuse(liste, depart, cadre);
  }

  /* ───────── le volume : les projets en 3D ─────────
     Le rendu a posé l'objet (rendu.js), la feuille de style ses faces. Ici :
     le choix « À plat / En 3D », l'objet qui tourne sous le doigt, l'ombre de
     ses faces, les pages qu'on tourne, l'accordéon qu'on plie. Sans ce script
     l'objet reste lisible, immobile, de trois quarts. */

  var LUMIERE = [0.24, -0.46, 0.855];           // d'où vient la lumière : un peu à droite, d'en haut, de face
  var POSES = { livre: { rx: -9, ry: 26 }, cahier: { rx: -12, ry: 20 }, depliant: { rx: -13, ry: 18 } };   // les poses de repos (celles de la feuille de style)
  var PLI = 58;                                 // l'angle de pli de l'accordéon au repos (celui de rendu.js)
  var PLI_LECTURE = 13;                         // presque à plat : l'angle de pli quand on lit un volet
  var vue3d = { choix: '', poses: {} };         // le choix du visiteur ; la pose de chaque scène (l'éditeur redessine la page à chaque frappe)
  try { vue3d.choix = sessionStorage.getItem('pf_vue') || ''; } catch (e) { }
  var veille3d = null;                          // ne fait bouger que les scènes à l'écran

  function armerVolume(scene) {
    if (scene._pf3d) return;
    scene._pf3d = true;
    var type = scene.getAttribute('data-volume'), mini = scene.classList.contains('pf-volume--mini');
    var POSE = POSES[type] || POSES.livre;
    /* Il manque une face (pas de quatrième, pas d'extérieur) : l'objet ne se retourne pas — on ne montre pas du vide. */
    var BORNES = scene.getAttribute('data-tour') === 'face' ? (type === 'cahier' ? { ry: [-64, 64], rx: [-46, 46] } : { ry: [-66, 72], rx: [-52, 52] }) : { ry: null, rx: [-72, 72] };
    function borner(o) {
      if (BORNES.ry) o.ry = Math.max(BORNES.ry[0], Math.min(BORNES.ry[1], o.ry));
      o.rx = Math.max(BORNES.rx[0], Math.min(BORNES.rx[1], o.rx));
      return o;
    }
    var cle = courant + '|' + $$('.pf-volume').indexOf(scene);
    var m = vue3d.poses[cle] || null;
    var decor = $('.pf-v-scene', scene), depliant = $('.pf-depliant', scene), monde = $('.pf-v-monde', scene);
    var volets = depliant ? $$('.pf-v-volet', depliant) : [];
    /* les mesures de la scène et d'un volet, dans les unités du rendu (la largeur d'un volet vaut 100) */
    var SH = parseFloat(scene.style.getPropertyValue('--sh')) || 160, VH = depliant ? parseFloat(depliant.style.getPropertyValue('--vh')) || 150 : 0;
    var commandes = scene.nextElementSibling && scene.nextElementSibling.classList.contains('pf-v-commandes') ? scene.nextElementSibling : null;
    var e = {
      rx: m ? m.rx : POSE.rx, ry: m ? m.ry : POSE.ry, vx: 0, vy: 0, cible: null,
      pli: m && m.pli ? m.pli : PLI, pliCible: null,
      saisi: null, aBouge: false, touche: !!m, visible: !veille3d, image: 0, depart: 0, gel: 0,
      /* la lecture d'un volet : focus va de 0 (vue d'ensemble) à 1 (le volet en grand) ; volet est le volet visé */
      focus: 0, focusCible: 0, volet: 0, voletCible: 0, avant: null, pasEcran: 1
    };
    borner(e);

    /* l'ombre d'une face : sa normale, tournée comme l'objet, face à la lumière */
    function ombre(x, y, z) {
      var a = e.rx * Math.PI / 180, b = e.ry * Math.PI / 180;
      var x1 = x * Math.cos(b) + z * Math.sin(b), z1 = -x * Math.sin(b) + z * Math.cos(b);
      var y2 = y * Math.cos(a) - z1 * Math.sin(a), z2 = y * Math.sin(a) + z1 * Math.cos(a);
      var i = Math.max(0, x1 * LUMIERE[0] + y2 * LUMIERE[1] + z2 * LUMIERE[2]);
      return (0.36 * (1 - i)).toFixed(3);
    }
    function peindre() {
      var s = scene.style;
      s.setProperty('--rx', e.rx.toFixed(2) + 'deg'); s.setProperty('--ry', e.ry.toFixed(2) + 'deg');
      s.setProperty('--o1', ombre(0, 0, 1)); s.setProperty('--o4', ombre(0, 0, -1));
      if (type === 'livre') {
        s.setProperty('--od', ombre(-1, 0, 0)); s.setProperty('--og', ombre(1, 0, 0));
        s.setProperty('--ot', ombre(0, -1, 0)); s.setProperty('--oq', ombre(0, 1, 0));
      }
      if (depliant) {
        var a = e.pli * Math.PI / 180, c = Math.cos(a), si = Math.sin(a);
        s.setProperty('--op', ombre(si, 0, c)); s.setProperty('--oi', ombre(-si, 0, c));
        s.setProperty('--opv', ombre(-si, 0, -c)); s.setProperty('--oiv', ombre(si, 0, -c));
        depliant.style.setProperty('--phi', e.pli.toFixed(2) + 'deg');
        depliant.style.setProperty('--cos', c.toFixed(4)); depliant.style.setProperty('--sin', si.toFixed(4));
        /* plus il s'ouvre, plus il est long : la scène recule pour le garder entier */
        var sl = PF.largeurDepliant(volets.length, e.pli);
        decor.style.setProperty('--sl', sl.toFixed(1));
        if (e.focus > 0) {
          /* la lecture d'un volet : la scène s'approche — le volet prend les quatre cinquièmes de la hauteur — et glisse jusqu'à lui.
             u refait ici le calcul de la feuille de style (--u), pour connaître la taille d'un volet sans la mesurer. */
          var Hs = scene.clientHeight, u = Math.min(0.72 * Hs / SH, 0.86 * scene.clientWidth / sl);
          /* le volet prend les quatre cinquièmes de la hauteur — ou, sur un écran étroit, presque toute la largeur */
          var plein = Math.max(1, Math.min(0.8 * Hs / (VH * u), 0.94 * scene.clientWidth / (100 * c * u))), zoom = 1 + e.focus * (plein - 1);
          e.pasEcran = Math.max(1, 100 * c * u * zoom);
          var glisse = 'translate3d(' + (-(e.volet - volets.length / 2 + 0.5) * e.pasEcran * e.focus).toFixed(1) + 'px,0,0)';
          if (e.focus === 1) {
            /* arrivé : on agrandit la mesure elle-même (--zoom entre dans --u), pour que le navigateur redessine
               le volet à sa vraie taille. Un simple agrandissement étirerait la petite image : flou. */
            decor.style.setProperty('--zoom', zoom.toFixed(4)); monde.style.transform = glisse;
          } else {
            /* en chemin : un agrandissement, qui ne coûte rien à chaque image */
            decor.style.removeProperty('--zoom'); monde.style.transform = glisse + ' scale3d(' + zoom.toFixed(4) + ',' + zoom.toFixed(4) + ',' + zoom.toFixed(4) + ')';
          }
        } else if (monde.style.transform) { monde.style.transform = ''; decor.style.removeProperty('--zoom'); }
      }
    }
    function retenir() { if (!e.avant) vue3d.poses[cle] = { rx: e.rx, ry: e.ry, pli: e.pli, tournes: tournes }; }   // pas pendant une lecture : sa pose est passagère

    function image(t) {
      e.image = 0;
      var encore = false, lecture = e.focus > 0 || e.focusCible > 0;
      if (e.saisi) { if (!e.gel) e.gel = t;   /* le doigt commande : rien d'autre ne bouge */ }
      else if (lecture) { /* la lecture d'un volet commande la pose (plus bas) */ }
      else if (e.cible) {
        e.rx += (e.cible.rx - e.rx) * 0.16; e.ry += (e.cible.ry - e.ry) * 0.16;
        if (Math.abs(e.cible.rx - e.rx) + Math.abs(e.cible.ry - e.ry) < 0.08) { e.rx = e.cible.rx; e.ry = e.cible.ry; e.cible = null; retenir(); } else encore = true;
      } else if (Math.abs(e.vx) + Math.abs(e.vy) > 0.03) {
        var ry0 = e.ry + e.vy;
        e.ry = ry0; e.rx += e.vx; borner(e);
        if (e.ry !== ry0) e.vy = 0;                       // butée : l'élan s'arrête là
        e.vx *= 0.9; e.vy *= 0.9; encore = true;
        if (Math.abs(e.vx) + Math.abs(e.vy) <= 0.03) retenir();
      } else if (!e.touche && !mini && !reduit && e.visible) {
        /* au repos, tant qu'on n'y a pas touché : un léger balancement, pour dire que ça se manipule */
        if (!e.depart) e.depart = t;
        if (e.gel) { e.depart += Math.max(0, t - e.gel); e.gel = 0; }      // après une pause, il reprend où il en était, sans saut
        e.ry = POSE.ry + 10 * Math.sin((t - e.depart) / 2300); e.rx = POSE.rx + 2.5 * Math.sin((t - e.depart) / 3100);
        encore = true;
      }
      if (lecture && e.avant) {
        if (!e.saisi) { e.volet += (e.voletCible - e.volet) * 0.2; if (Math.abs(e.voletCible - e.volet) < 0.003) e.volet = e.voletCible; }
        e.focus += (e.focusCible - e.focus) * 0.13; if (Math.abs(e.focusCible - e.focus) < 0.003) e.focus = e.focusCible;
        if (reduit) { e.focus = e.focusCible; if (!e.saisi) e.volet = e.voletCible; }
        /* l'accordéon se met presque à plat et de face ; il reprendra sa pose en revenant à la vue d'ensemble */
        var av = e.avant, face = Math.round(av.ry / 360) * 360;
        e.pli = av.pli + (PLI_LECTURE - av.pli) * e.focus; e.ry = av.ry + (face - av.ry) * e.focus; e.rx = av.rx + (-3 - av.rx) * e.focus;
        if (e.focus !== e.focusCible || e.volet !== e.voletCible) encore = true;
        /* la lecture est finie : une image de plus, pour ce qui attendait (un « Retourner » cliqué pendant le retour) */
        if (e.focus === 0 && e.focusCible === 0) { e.avant = null; encore = true; }
      }
      if (e.pliCible !== null && !lecture) {
        e.pli += (e.pliCible - e.pli) * 0.1;
        if (Math.abs(e.pliCible - e.pli) < 0.08) { e.pli = e.pliCible; e.pliCible = null; } else encore = true;
      }
      peindre();
      if (encore) demander();
    }
    function demander() { if (!e.image) e.image = requestAnimationFrame(image); }

    /* ── glisser pour tourner ── */
    scene.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      e.saisi = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, rx: e.rx, ry: e.ry, volet: e.volet, touche: e.touche, bouge: false, dx: 0, dy: 0, px: ev.clientX, py: ev.clientY };
      e.vx = e.vy = 0;
    });
    scene.addEventListener('pointermove', function (ev) {
      var s = e.saisi;
      if (s && ev.pointerId === s.id) {
        var dx = ev.clientX - s.x, dy = ev.clientY - s.y;
        if (!s.bouge && Math.abs(dx) + Math.abs(dy) > 6) {
          /* Au doigt, un geste plutôt vertical fait défiler la page (touch-action: pan-y) : ce n'est pas une rotation.
             Sans cela, chaque défilement parti de l'objet l'inclinait de quelques degrés et arrêtait son balancement. */
          if (ev.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) return;
          s.bouge = true; e.touche = true; e.cible = null; scene.classList.add('pf-v-saisi');
          try { scene.setPointerCapture(s.id); } catch (err) { }
        }
        if (s.bouge && e.focusCible > 0) {
          /* en lecture, glisser fait défiler les volets sous le doigt */
          e.volet = Math.max(-0.35, Math.min(volets.length - 0.65, s.volet - dx / e.pasEcran)); e.voletCible = e.volet;
          s.dx = ev.clientX - s.px; s.px = ev.clientX;
          demander();
        } else if (s.bouge) {
          e.ry = s.ry + dx * 0.42; e.rx = s.rx - dy * 0.3; borner(e);
          s.dx = ev.clientX - s.px; s.dy = ev.clientY - s.py; s.px = ev.clientX; s.py = ev.clientY;
          demander();
        }
      } else if (mini && !s && ev.pointerType === 'mouse') {
        /* sur une carte de l'index : l'objet se tourne vers le pointeur */
        var r = scene.getBoundingClientRect();
        e.cible = { ry: ((ev.clientX - r.left) / r.width - 0.5) * 64, rx: -((ev.clientY - r.top) / r.height - 0.5) * 26 };
        demander();
      }
    });
    function lacher(ev) {
      var s = e.saisi;
      if (!s || (ev && ev.pointerId !== s.id)) return;
      e.saisi = null; scene.classList.remove('pf-v-saisi');
      try { scene.releasePointerCapture(s.id); } catch (err) { }
      if (ev && ev.type === 'pointercancel' && s.bouge && !(e.focusCible > 0)) {
        /* le navigateur a repris le geste (défilement de la page) : l'objet revient où il était, comme si rien ne s'était passé */
        e.rx = s.rx; e.ry = s.ry; e.touche = s.touche; e.aBouge = false;
        demander(); return;
      }
      if (s.bouge && e.focusCible > 0) {
        /* on lâche : le volet le plus proche vient se caler, avec un peu d'avance dans le sens du geste */
        e.aBouge = true; setTimeout(function () { e.aBouge = false; }, 0);
        e.voletCible = Math.max(0, Math.min(volets.length - 1, Math.round(e.volet - Math.max(-0.4, Math.min(0.4, s.dx * 0.03)))));
        majLecture(); demander();
      } else if (s.bouge) {
        e.aBouge = true; setTimeout(function () { e.aBouge = false; }, 0);
        if (ev && ev.type === 'pointerup' && !reduit) { e.vy = Math.max(-12, Math.min(12, s.dx * 0.42)); e.vx = Math.max(-6, Math.min(6, -s.dy * 0.3)); }
        retenir(); demander();
      } else demander();                                  // un simple clic : le balancement reprend
    }
    scene.addEventListener('pointerup', lacher);
    scene.addEventListener('pointercancel', lacher);
    scene.addEventListener('pointerleave', function () {
      /* Bouton enfoncé puis sortie d'un seul mouvement : le seuil n'a pas été vu, la capture pas posée, et le relâchement
         tombera hors de la scène. Sans ceci la saisie restait collée : plus de balancement, « Retourner » sans effet. */
      if (e.saisi && !e.saisi.bouge) { e.saisi = null; demander(); }
      if (mini && !e.saisi) { e.cible = { rx: POSE.rx, ry: POSE.ry }; demander(); }
    });
    /* un glissement n'est pas un clic : la carte ne s'ouvre pas, la page ne se tourne pas */
    scene.addEventListener('click', function (ev) { if (e.aBouge) { ev.preventDefault(); ev.stopPropagation(); } }, true);
    var lien = scene.closest('a');
    if (lien) lien.addEventListener('dragstart', function (ev) { ev.preventDefault(); });

    function viser(rx, ry) { e.touche = true; e.vx = e.vy = 0; e.cible = borner({ rx: rx, ry: ry }); if (reduit) { e.rx = e.cible.rx; e.ry = e.cible.ry; } demander(); }
    /* ── le dépliant : lire un volet ── */
    function majLecture() {
      var lit = e.focusCible > 0, k = Math.round(e.voletCible);
      scene.classList.toggle('pf-v-lit', lit);
      if (!commandes) return;
      var bloc = $('.pf-v-lecture', commandes), pliEl = $('.pf-v-pli', commandes), ret = $('[data-v="retourner"]', commandes), etat = $('.pf-v-lecture .pf-v-etat', commandes);
      if (bloc) bloc.hidden = !lit;
      if (pliEl) pliEl.hidden = lit;
      if (ret) ret.hidden = lit;
      if (etat) etat.textContent = 'Volet ' + (k + 1) + ' sur ' + volets.length;
      var pr = $('.pf-v-lecture [data-v="precedent"]', commandes), su = $('.pf-v-lecture [data-v="suivant"]', commandes);
      if (pr) pr.disabled = k <= 0;
      if (su) su.disabled = k >= volets.length - 1;
    }
    function lire(k) {
      if (!e.avant) { e.avant = { pli: e.pli, rx: e.rx, ry: e.ry }; e.volet = k; }
      e.cible = null; e.pliCible = null; e.vx = e.vy = 0; e.touche = true;
      e.voletCible = k; e.focusCible = 1;
      majLecture(); demander();
      if (!reduit && scene.scrollIntoView) { try { scene.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) { } }
    }
    function pasVolet(sens) { e.voletCible = Math.max(0, Math.min(volets.length - 1, Math.round(e.voletCible) + sens)); majLecture(); demander(); }
    function ensemble() { if (!e.avant) return; e.focusCible = 0; majLecture(); demander(); }
    if (volets.length && !mini) {
      scene.addEventListener('click', function (ev) {
        if (ev.defaultPrevented) return;
        var r = scene.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width;
        if (e.focusCible > 0) { if (x < 0.3) pasVolet(-1); else if (x > 0.7) pasVolet(1); return; }
        /* quel volet a-t-on cliqué ? celui dont la boîte, à l'écran, contient le point — le plus près de son milieu s'il y en a plusieurs */
        var mieux = -1, ecart = Infinity;
        volets.forEach(function (vl, i) {
          var b = vl.getBoundingClientRect();
          if (!b.width || ev.clientX < b.left || ev.clientX > b.right || ev.clientY < b.top || ev.clientY > b.bottom) return;
          var d = Math.abs((b.left + b.right) / 2 - ev.clientX);
          if (d < ecart) { ecart = d; mieux = i; }
        });
        if (mieux >= 0) lire(mieux);
      });
      /* la scène change de taille (elle grandit pour la lecture, la fenêtre aussi) : l'image se recale */
      if ('ResizeObserver' in window) { var taille = new ResizeObserver(function () { demander(); }); taille.observe(scene); nettoyages.push(function () { taille.disconnect(); }); }
    }

    if (!mini) scene.addEventListener('keydown', function (ev) {
      if (e.focusCible > 0) {
        if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { pasVolet(ev.key === 'ArrowLeft' ? -1 : 1); ev.preventDefault(); }
        else if (ev.key === 'Escape') { ensemble(); ev.preventDefault(); }
        return;
      }
      /* au clavier, Entrée ouvre la lecture du dépliant (à la souris, c'est un clic sur un volet) */
      if (volets.length && (ev.key === 'Enter' || ev.key === ' ') && ev.target === scene) { lire(0); ev.preventDefault(); return; }
      /* gauche et droite seulement : haut et bas restent au défilement de la page, même quand on vient de toucher l'objet */
      var c = e.cible || e, pas = { ArrowLeft: [0, -20], ArrowRight: [0, 20] }[ev.key];
      if (pas) { viser(c.rx + pas[0], c.ry + pas[1]); ev.preventDefault(); }
      else if (ev.key === 'Home') { viser(POSE.rx, POSE.ry); ev.preventDefault(); }
    });

    /* ── le cahier : tourner les pages ── */
    var feuillets = $$('.pf-v-feuillet', scene), centre = $('.pf-v-centre', scene);
    var n = feuillets.length, tournes = Number(scene.getAttribute('data-tournes')) || 0;
    var tMin = Number(scene.getAttribute('data-min')) || 0, tMax = scene.hasAttribute('data-max') ? Number(scene.getAttribute('data-max')) : n;
    var enVol = {};                                   // feuillets gardés visibles le temps d'un passage
    function ranger() {
      feuillets.forEach(function (f, i) {
        var tourne = i < tournes;
        if (tourne) f.setAttribute('data-tourne', ''); else f.removeAttribute('data-tourne');
        /* la pile : le feuillet du dessus est le dernier tourné à gauche, le premier à tourner à droite */
        f.style.setProperty('--z', (-(tourne ? n - 1 - i : i) * 0.6).toFixed(1) + 'px');
        f.classList.toggle('pf-v-cache', !(i === tournes - 1 || i === tournes || enVol[i]));
      });
      if (centre) centre.style.setProperty('--cx', tournes <= 0 ? -50 : (tournes >= n ? 50 : 0));
      scene.setAttribute('data-tournes', tournes);
      if (commandes) {
        var etat = $('.pf-v-etat', commandes), av = $('[data-v="precedent"]', commandes), ap = $('[data-v="suivant"]', commandes);
        if (etat) etat.textContent = PF.etatCahier(tournes, n);
        if (av) av.disabled = tournes <= tMin;
        if (ap) ap.disabled = tournes >= tMax;
      }
    }
    function tourner(sens) {
      var cible = tournes + sens;
      if (!n || cible < tMin || cible > tMax) return;
      /* le feuillet qui passe, et celui qu'il va recouvrir, restent visibles jusqu'à ce qu'il se pose */
      var passe = sens > 0 ? tournes : tournes - 1, dessous = sens > 0 ? tournes - 1 : tournes;
      enVol[passe] = (enVol[passe] || 0) + 1; enVol[dessous] = (enVol[dessous] || 0) + 1;
      tournes = cible; e.touche = true;
      ranger(); retenir();
      setTimeout(function () { enVol[passe]--; enVol[dessous]--; if (scene.isConnected) ranger(); }, reduit ? 0 : 950);
    }
    if (n) {
      if (m && m.tournes >= tMin && m.tournes <= tMax) tournes = m.tournes;
      /* l'état retrouvé se pose sans animation */
      scene.classList.add('pf-v-sans-transition'); ranger();
      requestAnimationFrame(function () { requestAnimationFrame(function () { scene.classList.remove('pf-v-sans-transition'); }); });
      if (!mini) scene.addEventListener('click', function (ev) {
        if (ev.defaultPrevented) return;
        var r = scene.getBoundingClientRect();
        tourner(ev.clientX > r.left + r.width / 2 ? 1 : -1);
      });
    }

    if (commandes) {
      commandes.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('[data-v]') : null, v = b ? b.getAttribute('data-v') : '';
        if (v === 'precedent') { if (volets.length) pasVolet(-1); else tourner(-1); }
        else if (v === 'suivant') { if (volets.length) pasVolet(1); else tourner(1); }
        else if (v === 'ensemble') ensemble();
        else if (v === 'agrandir') {
          var grand = scene.classList.toggle('pf-v-grand');
          b.setAttribute('aria-pressed', grand ? 'true' : 'false'); b.textContent = grand ? 'Réduire' : 'Agrandir';
          /* pour lire : l'objet se présente presque de face, du côté qu'il montrait ; il reprend sa pose en réduisant */
          var cc = e.cible || e, cote = Math.round(cc.ry / 180) * 180;
          if (grand) viser(-3, cote + 7); else viser(POSE.rx, cote + POSE.ry);
          if (grand && !reduit && scene.scrollIntoView) { try { scene.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) { } }
        }
        else if (v === 'retourner') { var c = e.cible || e; viser(POSE.rx, Math.round((c.ry - POSE.ry) / 180) * 180 + 180 + POSE.ry); }
        else if (v === 'exemplaire') {
          var k = Number(b.getAttribute('data-k'));
          $$('.pf-livre', scene).forEach(function (l, i) { l.classList.toggle('pf-v-choisi', i === k); });
          $$('[data-v="exemplaire"]', commandes).forEach(function (x, i) { x.setAttribute('aria-pressed', i === k ? 'true' : 'false'); });
        }
      });
      var curseur = $('[data-v="pli"]', commandes);
      if (curseur) {
        curseur.value = Math.round((86 - e.pli) / 0.56);
        curseur.addEventListener('input', function () {
          e.touche = true; e.pliCible = null; e.pli = 86 - 0.56 * Number(curseur.value);
          if (e.avant) e.avant.pli = e.pli;          // pendant le retour d'une lecture, c'est ce pli-là qu'on retrouvera
          retenir(); demander();
        });
      }
    }

    /* ── le livre sans dos ou sans quatrième sur l'image : ses faces unies prennent
          la couleur du bord de la première, côté dos ── */
    $$('.pf-livre[data-uni]', scene).forEach(function (livre) {
      var im = $('.pf-livre-1 img', livre), x = Number(livre.getAttribute('data-uni')) || 0;
      if (!im) return;
      var relever = function () {
        try {
          var c = doc.createElement('canvas'); c.width = 4; c.height = 16;
          var g = c.getContext('2d'), w = im.naturalWidth, h = im.naturalHeight;
          g.drawImage(im, Math.min(w - 2, x * w + w * 0.004), h * 0.15, Math.max(1, w * 0.012), h * 0.7, 0, 0, 4, 16);
          var d = g.getImageData(0, 0, 4, 16).data, r = 0, v = 0, b = 0, k;
          for (k = 0; k < d.length; k += 4) { r += d[k]; v += d[k + 1]; b += d[k + 2]; }
          livre.style.setProperty('--v-uni', 'rgb(' + Math.round(r * 4 / d.length) + ',' + Math.round(v * 4 / d.length) + ',' + Math.round(b * 4 / d.length) + ')');
        } catch (err) { /* fichier ouvert sans serveur : la couleur moyenne de l'image reste */ }
      };
      if (im.complete && im.naturalWidth) relever(); else im.addEventListener('load', relever, { once: true });
    });

    /* l'accordéon se déplie en arrivant */
    if (depliant && !mini && !m) {
      /* sur un écran étroit, il reste plus fermé : ses volets y gagnent en taille */
      var repos = scene.clientWidth < 520 ? 74 : PLI;
      if (reduit) e.pli = repos; else { e.pli = 84; e.pliCible = repos; }
      if (curseur) curseur.value = Math.round((86 - repos) / 0.56);
    }
    if (veille3d) veille3d.observe(scene);
    scene._pf3dVu = function (vu) {
      if (!vu && e.visible && !e.gel && window.performance) e.gel = performance.now();
      e.visible = vu; if (vu) demander();
    };
    nettoyages.push(function () { if (e.image) cancelAnimationFrame(e.image); e.image = 0; e.visible = false; });
    peindre(); demander();
  }

  function monterVolumes() {
    veille3d = 'IntersectionObserver' in window ? new IntersectionObserver(function (entrees) {
      entrees.forEach(function (en) { if (en.target._pf3dVu) en.target._pf3dVu(en.isIntersecting); });
    }, { threshold: 0.05 }) : null;
    if (veille3d) { var v = veille3d; nettoyages.push(function () { v.disconnect(); }); }
    $$('[data-vues]').forEach(function (porte) {
      var boutons = $$(':scope > .pf-largeur > .pf-vues .pf-vue', porte);
      function choisir(v, retenir) {
        var enVolume = v === 'volume';
        porte.classList.toggle('pf-en-volume', enVolume); porte.setAttribute('data-vues', enVolume ? 'volume' : 'plat');
        boutons.forEach(function (b) { b.setAttribute('aria-pressed', (b.getAttribute('data-vue') === 'volume') === enVolume ? 'true' : 'false'); });
        if (retenir) { vue3d.choix = enVolume ? 'volume' : 'plat'; try { sessionStorage.setItem('pf_vue', vue3d.choix); } catch (e) { } }
        if (enVolume) $$('.pf-volume', porte).forEach(armerVolume);
      }
      boutons.forEach(function (b) { b.addEventListener('click', function () { choisir(b.getAttribute('data-vue'), true); }); });
      /* le visiteur a déjà choisi, sur cette page ou sur une autre : son choix prime sur celui de l'auteur */
      choisir(vue3d.choix || porte.getAttribute('data-vues'), false);
    });
    /* un objet sans image de couverture : il est là d'emblée, sans choix */
    $$('.pf-en-volume:not([data-vues]) .pf-volume').forEach(armerVolume);
  }

  /* ───────── le dossier à imprimer ─────────
     Le PDF que fabrique le navigateur garde un JPEG tel quel, mais recopie point
     par point toute autre image : un dossier d'images WebP pèse vingt-cinq
     mégaoctets. Chaque image du dossier reçoit donc une copie JPEG, à la taille
     où elle sera imprimée ; le bouton « Imprimer » attend qu'elles soient prêtes. */
  var dossierPret = null;
  function monterDossier() {
    var images = $$('.pf-d img'), adresses = [];
    dossierPret = null;
    if (!images.length) return;
    dossierPret = Promise.all(images.map(function (im) {
      return new Promise(function (fini) {
        var faire = function () {
          try {
            var l = im.naturalWidth, h = im.naturalHeight, feuille = im.closest('.pf-d-feuille');
            if (!l || !h || !feuille) return fini();
            /* 220 points par pouce à la taille imprimée : la feuille fait 210 mm de large */
            var part = im.getBoundingClientRect().width / (feuille.getBoundingClientRect().width || 1);
            var cible = Math.min(l, Math.max(360, Math.round(part * 210 / 25.4 * 220)));
            var c = doc.createElement('canvas'); c.width = cible; c.height = Math.max(1, Math.round(h * cible / l));
            var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
            c.toBlob(function (b) {
              if (!b || !b.size || !im.isConnected) return fini();
              var u = URL.createObjectURL(b); adresses.push(u);
              im.addEventListener('load', function () { fini(); }, { once: true });
              im.addEventListener('error', function () { fini(); }, { once: true });
              im.removeAttribute('srcset'); im.src = u;
            }, 'image/jpeg', 0.86);
          } catch (e) { fini(); }       /* fichier ouvert sans serveur : l'image reste comme elle est */
        };
        if (im.complete && im.naturalWidth) faire();
        else { im.addEventListener('load', faire, { once: true }); im.addEventListener('error', function () { fini(); }, { once: true }); }
      });
    }));
    nettoyages.push(function () { adresses.forEach(function (u) { URL.revokeObjectURL(u); }); });
  }

  /* L'aperçu volant du sommaire montre l'objet 3D du projet. Sur un écran à souris, ses images partent en avance,
     au calme, pour qu'il soit là dès le premier survol ; ailleurs, elles ne servent à rien et ne sont pas chargées. */
  function preparerApercus() {
    if (!html.classList.contains('pf-survol-apercu') || !window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)').matches) return;
    var t = setTimeout(function () { $$('.pf-sommaire-vignette img[loading="lazy"]').forEach(function (im) { im.loading = 'eager'; }); }, 1400);
    nettoyages.push(function () { clearTimeout(t); });
  }

  /* tout ce qui se (re)monte après un rendu */
  function monter(premiere) {
    poserClasses();
    monterMenu(); monterNegatif(); monterDefiles(); monterFiltres(); monterVideos(); monterCourriels(); monterVolumes(); monterDossier(); preparerApercus();
    monterDefilement(); monterCurseur();
    ajuster();
    if (premiere) ouverture(false); else marquerVu();
    monterApparitions();
    if (!edition) $$('#contenu .pf-figure .pf-cadre').forEach(function (c) { if (!c.closest('a')) c.setAttribute('tabindex', '-1'); });
  }

  /* ───────── démarrage ───────── */

  var api = {
    racine: RACINE,
    chemin: function () { return courant; },
    aller: function (chemin) { aller(PF.nettoyerChemin(chemin)); },
    /* pour l'éditeur : remplacer les données et re-rendre, sans transition */
    afficher: function (nouveau, chemin, options) {
      options = options || {};
      site = PF.normaliser(nouveau);
      edition = !!options.edition;
      medias = options.medias || null;
      html.classList.toggle('pf-edition', edition);
      var y = window.scrollY;
      poser(chemin === undefined || chemin === null ? courant : PF.nettoyerChemin(chemin));
      monter(false);
      if (options.garderDefilement) window.scrollTo(0, y);
      doc.dispatchEvent(new CustomEvent('pf:rendu', { detail: { chemin: courant } }));
      return courant;
    },
    rejouer: function (quand) {
      if (quand === 'ouverture') { window.scrollTo(0, 0); ouverture(true); }
    },
    ajuster: ajuster,
    site: function () { return site; }
  };
  PF.site = api;

  /* écouteurs communs au site et à l'aperçu de l'éditeur */
  doc.addEventListener('click', auClicImage);
  /* le dossier : le bouton ouvre la fenêtre d'impression du navigateur (où l'on choisit « Enregistrer au format PDF ») */
  doc.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-imprimer]') : null;
    if (!b || b.disabled) return;
    var texte = b.textContent, imprimer = function () { b.disabled = false; b.textContent = texte; window.print(); };
    if (!dossierPret) return imprimer();
    b.disabled = true; b.textContent = 'Préparation des images…';
    dossierPret.then(imprimer, imprimer);
  });
  doc.addEventListener('pointermove', auPointeur, { passive: true });
  doc.addEventListener('pointerleave', function () { if (curseur) curseur.classList.remove('pf-visible'); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('.pf-menu--ouvert')) fermerMenu(); });
  window.addEventListener('scroll', auDefilement, { passive: true });
  var tr = null;
  window.addEventListener('resize', function () {
    clearTimeout(tr);
    tr = setTimeout(function () {
      ajuster(); auDefilement();
      /* le menu était ouvert et l'écran s'est élargi (téléphone tourné) : son bouton n'est plus là pour le refermer,
         et le défilement resterait verrouillé */
      var b = $('.pf-menu-bouton');
      if ($('.pf-menu--ouvert') && b && getComputedStyle(b).display === 'none') fermerMenu();
    }, 120);
  });
  if (doc.fonts && doc.fonts.addEventListener) doc.fonts.addEventListener('loadingdone', function () { ajuster(); });

  if (EDITION) {
    /* L'éditeur prend la main : il enverra les données et le mode. La navigation
       ne passe pas par l'historique du navigateur mais par l'éditeur. */
    html.classList.remove('pf-premiere');
    courant = routeInitiale();
    var s = doc.createElement('script');
    s.src = 'moteur/edition.js?v=' + PF.version;
    doc.body.appendChild(s);
    html.classList.add('pf-pret');
    return;
  }

  var voulue = routeInitiale();
  var prerendue = html.getAttribute('data-chemin');
  /* À jour : fabriquée à partir de ce contenu, ET par ce moteur. Une page publiée depuis un onglet de l'éditeur resté
     ouvert pendant une mise à jour vient d'un moteur plus ancien : elle se refait ici, plutôt que de revenir en arrière.
     (Les pages d'avant ce repère n'ont pas l'attribut : on les tient pour bonnes.) */
  var aJour = html.getAttribute('data-tirage') === TIRAGE && (html.getAttribute('data-moteur') || PF.version) === PF.version;
  var memePage = prerendue === '404' ? !PF.trouver(site, voulue) : prerendue === voulue;
  if (!aJour || !memePage) poser(voulue);
  else courant = prerendue === '404' ? '\u0000' : prerendue;

  try { history.scrollRestoration = 'manual'; } catch (e) { }
  doc.addEventListener('click', auClic);
  window.addEventListener('popstate', function () {
    var c = routeInitiale();
    if (c === courant) return;
    enTransition = false;
    aller(c, { historique: false, position: positions[c] || 0 });
  });
  if (MODE === 'diese') window.addEventListener('hashchange', function () {
    var c = routeInitiale();
    if (c !== courant) aller(c, { historique: false });
  });

  html.classList.add('pf-pret');
  /* On attend les polices (un instant au plus) pour que le nom soit mesuré et
     animé dans son vrai dessin. */
  function partir() { if (parti) return; parti = true; monter(true); if (location.hash && MODE !== 'diese') defilerVers(location.hash, false); }
  if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(partir); setTimeout(partir, 900); } else partir();
})();
