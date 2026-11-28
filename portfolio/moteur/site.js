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
    return PF.nettoyerChemin(decodeURI(u.href.slice(RACINE.length)));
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
    var termine = function () { enTransition = false; };
    transition(function () {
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
    var u;
    try { u = new URL(a.href); } catch (err) { return; }
    if (u.href.indexOf(RACINE) !== 0) return;
    var reste = u.href.slice(RACINE.length).replace(/#.*$/, '').replace(/\?.*$/, '');
    if (/\.[a-z0-9]{2,5}$/i.test(reste) && !/(^|\/)index\.html$/i.test(reste)) return;   // un fichier : PDF, image, éditeur…
    var chemin = MODE === 'diese' && /^#\//.test(u.hash) ? PF.nettoyerChemin(u.hash.slice(2)) : PF.nettoyerChemin(decodeURI(reste));
    var ancre = MODE === 'diese' && /^#\//.test(u.hash) ? '' : u.hash;
    if (!PF.trouver(site, chemin)) return;                 // adresse inconnue : le navigateur fera son travail
    e.preventDefault();
    var menu = $('.pf-menu--ouvert'); if (menu) fermerMenu();
    if (chemin === courant) { defilerVers(ancre, true); return; }
    aller(chemin, { ancre: ancre });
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
      if (avant) avant.addEventListener('click', function () { pas(-1); });
      if (apres) apres.addEventListener('click', function () { pas(1); });
      piste.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { pas(1); e.preventDefault(); }
        if (e.key === 'ArrowLeft') { pas(-1); e.preventDefault(); }
      });
      var t = null;
      piste.addEventListener('scroll', function () { if (t) return; t = requestAnimationFrame(function () { t = null; maj(); if (folio) majFolio(); }); }, { passive: true });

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
      if (origine && origine.focus) { try { origine.focus({ preventScroll: true }); } catch (e) { } }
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
    doc.addEventListener('keydown', touche, true);
    vis.hidden = false; doc.body.style.overflow = 'hidden';
    montrer();
    $('[data-v="fermer"]', vis).focus();
  }
  function auClicImage(e) {
    if (!site.automatismes.agrandir || edition || e.defaultPrevented) return;
    var cadre = e.target.closest ? e.target.closest('#contenu .pf-figure .pf-cadre') : null;
    if (!cadre || cadre.closest('a, .pf-glisse')) return;
    var toutes = $$('#contenu .pf-figure .pf-cadre img');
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

  /* tout ce qui se (re)monte après un rendu */
  function monter(premiere) {
    poserClasses();
    monterMenu(); monterNegatif(); monterDefiles(); monterFiltres(); monterVideos(); monterCourriels();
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
  doc.addEventListener('pointermove', auPointeur, { passive: true });
  doc.addEventListener('pointerleave', function () { if (curseur) curseur.classList.remove('pf-visible'); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('.pf-menu--ouvert')) fermerMenu(); });
  window.addEventListener('scroll', auDefilement, { passive: true });
  var tr = null;
  window.addEventListener('resize', function () { clearTimeout(tr); tr = setTimeout(function () { ajuster(); auDefilement(); }, 120); });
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
  var aJour = html.getAttribute('data-tirage') === TIRAGE;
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
  var parti = false;
  function partir() { if (parti) return; parti = true; monter(true); if (location.hash && MODE !== 'diese') defilerVers(location.hash, false); }
  if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(partir); setTimeout(partir, 900); } else partir();
})();
