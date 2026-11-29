/* Marbre — la fabrique de formulaires.
   L'éditeur ne connaît aucun réglage « en dur ». Il lit les registres du
   moteur (PF.BLOCS, PF.APPARENCE, PF.PROJET…) : chaque entrée décrit un champ
   — sa clé, son type, son libellé — et ce fichier fabrique le contrôle qui
   convient. Ajouter une option au site, c'est ajouter un champ dans un
   registre : son réglage apparaît ici tout seul.

   Chaque champ est lié à une ADRESSE dans le contenu (« bloc:b_12.titre »,
   « apparence.ton »…) : il lit et écrit par le noyau, jamais directement. */
(function (global) {
  'use strict';
  var M = global.Marbre, U = M.ui, h = U.h, PF = global.PF, doc = document;
  var N = function () { return M.noyau; };

  function adr(base, cle) { return base ? base + '.' + cle : cle; }
  function actif(el) { return doc.activeElement === el || (el.contains && el.contains(doc.activeElement)); }
  function vignette(image, taille) {
    if (!image || !image.src) return h('span', { class: 'm-vignette m-vignette--vide', text: '—' });
    return h('img', { class: 'm-vignette', src: N().media.url(image.mini || image.src), alt: '', style: taille ? 'width:' + taille + 'px;height:' + taille + 'px' : null });
  }

  /* importer des fichiers image → objets Image rangés dans le contenu */
  function importerImages(fichiers) {
    var liste = Array.prototype.slice.call(fichiers || []).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|svg|avif)$/i.test(f.name); });
    if (!liste.length) { U.toast('Ce ne sont pas des images.', 'erreur'); return Promise.resolve([]); }
    var faites = [], chaine = Promise.resolve();
    liste.forEach(function (f) {
      chaine = chaine.then(function () { return N().media.ajouter(f); }).then(function (im) { faites.push(im); }, function (e) { U.toast(f.name + ' : ' + (e && e.message || 'import impossible'), 'erreur'); });
    });
    return chaine.then(function () { return faites; });
  }

  /* ───────── les contrôles, un par type de champ ───────── */
  var C = {};

  C.texte = function (c, a) {
    var i = h('input', { type: 'text', class: 'm-champ', value: N().lire(a) || '', placeholder: c.invite || '' });
    i.addEventListener('input', function () { N().ecrire(a, i.value, { fusion: true }); });
    return { el: i, maj: function () { if (!actif(i)) i.value = N().lire(a) || ''; } };
  };

  C.long = function (c, a) {
    var t = h('textarea', { class: 'm-champ', rows: c.lignes || 3 }); t.value = N().lire(a) || '';
    t.addEventListener('input', function () { N().ecrire(a, t.value, { fusion: true }); });
    return { el: t, maj: function () { if (!actif(t)) t.value = N().lire(a) || ''; } };
  };

  C.code = function (c, a) {
    var t = h('textarea', { class: 'm-champ m-champ--code', rows: 8, spellcheck: 'false' }); t.value = N().lire(a) || '';
    t.addEventListener('input', function () { N().ecrire(a, t.value, { fusion: true }); });
    return { el: t, maj: function () { if (!actif(t)) t.value = N().lire(a) || ''; } };
  };

  /* texte riche : une petite zone éditable, nettoyée à chaque frappe */
  function riche(mode) {
    return function (c, a) {
      var z = h('div', { class: 'm-champ m-riche' + (mode === 'long' ? ' m-riche--long' : ''), contenteditable: 'true', spellcheck: 'true', lang: 'fr', role: 'textbox', 'aria-multiline': mode === 'long' ? 'true' : 'false' });
      z.innerHTML = PF.nettoyer(N().lire(a) || '', mode);
      z.addEventListener('input', function () { N().ecrire(a, PF.nettoyer(z.innerHTML, mode), { fusion: true }); });
      z.addEventListener('paste', function (e) {
        e.preventDefault();
        var t = (e.clipboardData || global.clipboardData).getData('text/plain') || '';
        doc.execCommand('insertText', false, mode === 'long' ? t : t.replace(/\s*\n\s*/g, ' '));
      });
      if (mode !== 'long') z.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doc.execCommand('insertLineBreak'); } });
      return { el: z, maj: function () { if (!actif(z)) z.innerHTML = PF.nettoyer(N().lire(a) || '', mode); } };
    };
  }
  C.riche = riche('ligne');
  C['riche-long'] = riche('long');

  C.choix = function (c, a) {
    var options = c.options || [];
    var courant = function () { var v = N().lire(a); return v === undefined || v === null ? '' : String(v); };
    var typer = function (s) { for (var i = 0; i < options.length; i++) if (String(options[i][0]) === s) return options[i][0]; return s; };
    var court = options.length <= 4 && options.every(function (o) { return String(o[1]).length <= 16; });
    if (court) {
      var groupe = h('div', { class: 'm-segments', role: 'group', 'aria-label': c.libelle });
      options.forEach(function (o) {
        groupe.appendChild(h('button', { type: 'button', class: 'm-segment', 'data-v': String(o[0]), text: o[1], onclick: function () { N().ecrire(a, o[0]); } }));
      });
      var peindre = function () { var v = courant(); Array.prototype.forEach.call(groupe.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === v ? 'true' : 'false'); }); };
      peindre();
      return { el: groupe, maj: peindre };
    }
    var s = h('select', { class: 'm-champ' });
    options.forEach(function (o) { s.appendChild(h('option', { value: String(o[0]), text: o[1] })); });
    s.value = courant();
    s.addEventListener('change', function () { N().ecrire(a, typer(s.value)); });
    return { el: s, maj: function () { if (!actif(s)) s.value = courant(); } };
  };

  C.bascule = function (c, a) {
    var i = h('input', { type: 'checkbox', checked: !!N().lire(a) });
    i.addEventListener('change', function () { N().ecrire(a, i.checked); });
    return { el: h('span', { class: 'm-bascule' }, i, h('span', { class: 'm-bascule-piste' })), maj: function () { i.checked = !!N().lire(a); }, enLigne: true };
  };

  C.nombre = function (c, a) {
    var v = function () { var x = Number(N().lire(a)); return isNaN(x) ? (c.min || 0) : x; };
    var r = h('input', { type: 'range', min: c.min, max: c.max, step: c.pas || 1, value: v() });
    var o = h('output', { class: 'm-nombre-valeur', text: v() + (c.unite ? ' ' + c.unite : '') });
    r.addEventListener('input', function () { o.textContent = r.value + (c.unite ? ' ' + c.unite : ''); N().ecrire(a, Number(r.value), { fusion: true }); });
    return { el: h('div', { class: 'm-nombre' }, r, o), maj: function () { if (!actif(r)) { r.value = v(); o.textContent = v() + (c.unite ? ' ' + c.unite : ''); } } };
  };

  C.couleur = function (c, a) {
    var v = function () { return PF.couleurSure(N().lire(a), '#000000'); };
    var p = h('input', { type: 'color', class: 'm-couleur-puits', value: v(), 'aria-label': c.libelle });
    var t = h('input', { type: 'text', class: 'm-champ m-couleur-texte', value: v(), spellcheck: 'false', maxlength: 7 });
    p.addEventListener('input', function () { t.value = p.value; N().ecrire(a, p.value, { fusion: true }); });
    t.addEventListener('input', function () { var x = t.value.trim(); if (/^#?[0-9a-f]{6}$/i.test(x)) { x = (x.charAt(0) === '#' ? x : '#' + x).toLowerCase(); p.value = x; N().ecrire(a, x, { fusion: true }); } });
    return { el: h('div', { class: 'm-couleur' }, p, t), maj: function () { if (!actif(p) && !actif(t)) { p.value = v(); t.value = v(); } } };
  };

  C.mots = function (c, a) {
    var lire = function () { var l = N().lire(a); return Array.isArray(l) ? l.join('\n') : ''; };
    var t = h('textarea', { class: 'm-champ', rows: Math.min(8, Math.max(2, lire().split('\n').length)) }); t.value = lire();
    t.addEventListener('input', function () { N().ecrire(a, t.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean), { fusion: true }); });
    return { el: h('div', {}, t, h('p', { class: 'm-aide', text: 'Un élément par ligne.' })), maj: function () { if (!actif(t)) t.value = lire(); } };
  };

  C.duo = function (c, a) {
    var grille = h('div', { class: 'm-duos' });
    Object.keys(PF.DUOS).forEach(function (cle) {
      var d = PF.DUOS[cle];
      grille.appendChild(h('button', { type: 'button', class: 'm-duo', 'data-v': cle, onclick: function () { N().ecrire(a, cle); } },
        h('span', { class: 'm-duo-titre', style: 'font-family:' + d.titre.pile + ';font-weight:' + d.titre.graisse + ';font-stretch:' + d.titre.chasse + '%;text-transform:' + d.titre.casse, text: d.nom }),
        h('span', { class: 'm-duo-texte', style: 'font-family:' + d.texte.pile, text: d.titre.famille === d.texte.famille ? d.titre.famille : d.titre.famille + ' et ' + d.texte.famille })));
    });
    var peindre = function () { var v = N().lire(a); Array.prototype.forEach.call(grille.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === v ? 'true' : 'false'); }); };
    peindre();
    return { el: grille, maj: peindre };
  };

  C.image = function (c, a) {
    var boite = h('div', { class: 'm-image' });
    function peindre() {
      var im = N().lire(a);
      U.vider(boite);
      boite.appendChild(vignette(im, 64));
      var actions = h('div', { class: 'm-image-actions' },
        h('button', { type: 'button', class: 'm-b m-b--petit', text: im && im.src ? 'Remplacer' : 'Choisir une image', onclick: function () {
          U.choisirFichiers({ accepte: 'image/*' }).then(importerImages).then(function (l) {
            if (!l.length) return;
            var ancien = N().lire(a) || {};
            N().ecrire(a, Object.assign({}, l[0], { alt: ancien.alt || '', legende: ancien.legende }), { etiquette: 'Image remplacée' });
          });
        } }),
        im && im.src ? h('button', { type: 'button', class: 'm-b m-b--petit m-b--discret', text: 'Retirer', onclick: function () { N().ecrire(a, null, { etiquette: 'Image retirée' }); } }) : null);
      boite.appendChild(actions);
      if (im && im.src) {
        var alt = h('input', { type: 'text', class: 'm-champ', value: im.alt || '', placeholder: 'Ce qu’on voit sur l’image' });
        alt.addEventListener('input', function () { N().ecrire(a + '.alt', alt.value, { fusion: true, structure: false }); });
        boite.appendChild(h('label', { class: 'm-image-alt' }, h('span', { class: 'm-libelle m-libelle--petit', text: 'Texte alternatif (pour qui ne voit pas l’image)' }), alt));
      }
    }
    peindre();
    var derniere = JSON.stringify(N().lire(a) && N().lire(a).src || '');
    return { el: boite, maj: function () { var s = JSON.stringify(N().lire(a) && N().lire(a).src || ''); if (s !== derniere && !actif(boite)) { derniere = s; peindre(); } else if (s !== derniere) derniere = s; } };
  };

  C.images = function (c, a) {
    var boite = h('div', { class: 'm-images' });
    function peindre() {
      U.vider(boite);
      var l = N().lire(a) || [];
      l.forEach(function (im, i) {
        if (!im) return;
        var alt = h('input', { type: 'text', class: 'm-champ', value: im.alt || '', placeholder: 'Texte alternatif' });
        alt.addEventListener('input', function () { N().ecrire(a + '.' + i + '.alt', alt.value, { fusion: true, structure: false }); });
        /* La légende est un texte riche (italique, ton direct, lien posés dans la page). Ce champ, lui, n'écrit que du
           texte nu : si elle porte une mise en forme, il ne la touche pas — la retaper ici l'effacerait sans prévenir. */
        var miseEnForme = /<[a-z]/i.test(im.legende || '');
        var leg = h('input', { type: 'text', class: 'm-champ', value: PF.sansBalises(im.legende || ''), placeholder: 'Légende', disabled: miseEnForme,
          title: miseEnForme ? 'Cette légende a une mise en forme (italique, lien…) : elle se modifie dans la page, pour ne pas la perdre.' : null });
        leg.addEventListener('input', function () { N().ecrire(a + '.' + i + '.legende', PF.echapper(leg.value), { fusion: true }); });
        boite.appendChild(h('div', { class: 'm-images-ligne' }, vignette(im, 52), h('div', { class: 'm-images-textes' }, alt, leg),
          h('div', { class: 'm-images-actions' },
            U.bouton('haut', 'Avancer', function () { N().liste.deplacer(a, i, i - 1); }),
            U.bouton('bas', 'Reculer', function () { N().liste.deplacer(a, i, i + 1); }),
            U.bouton('corbeille', 'Retirer', function () { N().liste.retirer(a, i); }))));
      });
      boite.appendChild(h('button', { type: 'button', class: 'm-b m-b--large', html: U.icone('plus', 15) + ' Ajouter des images', onclick: function () {
        U.choisirFichiers({ accepte: 'image/*', multiple: true }).then(importerImages).then(function (nouvelles) {
          if (!nouvelles.length) return;
          N().modifier(nouvelles.length + ' image(s) ajoutée(s)', function (site) {
            var r = N().resoudre(a, site, true); if (!r) return;
            if (!Array.isArray(r.objet[r.cle])) r.objet[r.cle] = [];
            nouvelles.forEach(function (im) { r.objet[r.cle].push(Object.assign({ legende: '' }, im)); });
          });
        });
      } }));
    }
    peindre();
    var cle = function () { return (N().lire(a) || []).map(function (i) { return i && i.src; }).join('|'); };
    var derniere = cle();
    return { el: boite, maj: function () { var k = cle(); if (k !== derniere) { derniere = k; if (!actif(boite)) peindre(); else peindre(); } } };
  };

  /* Les repères d'un objet 3D : des traits que l'on tire sur l'image même.
     Deux bords et, pour un livre, le début et la fin du dos ; un haut, un bas.
     Chaque trait est aussi un curseur au clavier (flèches : un dixième ;
     Maj + flèches : un point). L'adresse est celle de l'objet « volume ». */
  C.reperes = function (c, a) {
    var boite = h('div', { class: 'm-reperes' });
    var TRAITS = [
      { cle: 'x1', axe: 'x', nom: 'Bord gauche', court: 'bord' }, { cle: 'x2', axe: 'x', nom: 'Début du dos', court: 'dos', livre: true },
      { cle: 'x3', axe: 'x', nom: 'Fin du dos', court: 'dos', livre: true }, { cle: 'x4', axe: 'x', nom: 'Bord droit', court: 'bord' },
      { cle: 'y1', axe: 'y', nom: 'Bord haut', court: 'haut' }, { cle: 'y2', axe: 'y', nom: 'Bord bas', court: 'bas' }
    ];
    var poignees = {}, zone = null, dos = null, legende = null, image = null, tire = null, attente = null, vue = '';
    function v(cle) { var x = Number(N().lire(a + '.' + cle)); return isFinite(x) ? Math.min(100, Math.max(0, x)) : (cle === 'x4' || cle === 'y2' ? 100 : (cle === 'x2' || cle === 'x3' ? 50 : 0)); }
    function objet() { return N().lire(a + '.objet') || ''; }
    function modele() { var l = N().lire(a + '.images') || [], d = N().lire(a + '.dehors'); return (objet() === 'cahier' && d && d.src ? d : null) || l.filter(function (i) { return i && i.src; })[0] || (d && d.src ? d : null); }
    /* un trait reste entre ses voisins : gauche ≤ dos ≤ dos ≤ droite ; haut < bas */
    function bornes(cle) {
      var livre = objet() === 'livre';
      if (cle === 'x1') return [0, livre ? v('x2') : v('x4') - 2];
      if (cle === 'x2') return [v('x1'), v('x3')];
      if (cle === 'x3') return [v('x2'), v('x4')];
      if (cle === 'x4') return [livre ? v('x3') : v('x1') + 2, 100];
      if (cle === 'y1') return [0, v('y2') - 2];
      return [v('y1') + 2, 100];
    }
    function ecrire(cle, valeur) {
      var b = bornes(cle), x = Math.round(Math.min(b[1], Math.max(b[0], valeur)) * 10) / 10;
      if (x !== v(cle)) N().ecrire(a + '.' + cle, x, { fusion: true });
    }
    function placer() {
      if (!zone) return;
      var livre = objet() === 'livre';
      TRAITS.forEach(function (t) {
        var p = poignees[t.cle]; if (!p) return;
        p.hidden = !!t.livre && !livre;
        p.style[t.axe === 'x' ? 'left' : 'top'] = v(t.cle) + '%';
        p.setAttribute('aria-valuenow', v(t.cle)); p.setAttribute('aria-valuetext', String(v(t.cle)).replace('.', ',') + ' %');
      });
      zone.style.left = v('x1') + '%'; zone.style.right = (100 - v('x4')) + '%'; zone.style.top = v('y1') + '%'; zone.style.bottom = (100 - v('y2')) + '%';
      dos.hidden = !livre || v('x3') - v('x2') < 0.2;
      dos.style.left = v('x2') + '%'; dos.style.right = (100 - v('x3')) + '%'; dos.style.top = v('y1') + '%'; dos.style.bottom = (100 - v('y2')) + '%';
      legende.textContent = livre
        ? 'Quatrième, dos, première : tire les traits rouges sur les bords de la couverture, les bleus de part et d’autre du dos. Sans quatrième sur l’image, pose « début du dos » sur le bord gauche ; sans dos, pose les deux traits bleus au même endroit.'
        : 'Tire les traits sur les bords du format fini, pour écarter les marges et les traits de coupe.';
    }
    function peindre() {
      var im = modele();
      vue = (im ? im.src : '') + '|' + objet();
      U.vider(boite); poignees = {}; zone = dos = null;
      if (!im) { boite.appendChild(h('p', { class: 'm-aide', text: 'Ajoute d’abord une image de l’objet : les repères se posent dessus.' })); return; }
      image = h('div', { class: 'm-reperes-image' }, h('img', { src: N().media.url(im.mini || im.src), alt: '', draggable: 'false' }));
      zone = h('div', { class: 'm-reperes-zone' }); dos = h('div', { class: 'm-reperes-dos' });
      image.appendChild(zone); image.appendChild(dos);
      TRAITS.forEach(function (t) {
        var p = h('div', { class: 'm-repere m-repere--' + t.axe + (t.livre ? ' m-repere--dos' : ''), role: 'slider', tabindex: '0', 'aria-label': t.nom, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-orientation': t.axe === 'x' ? 'horizontal' : 'vertical', title: t.nom },
          h('span', { class: 'm-repere-nom', text: t.court }));
        p.addEventListener('pointerdown', function (e) {
          if (e.button) return;
          tire = t; p.classList.add('m-repere--tire');
          try { p.setPointerCapture(e.pointerId); } catch (err) { }
          e.preventDefault(); p.focus();
        });
        p.addEventListener('pointermove', function (e) {
          if (tire !== t) return;
          var r = image.getBoundingClientRect();
          var x = t.axe === 'x' ? (e.clientX - r.left) / r.width * 100 : (e.clientY - r.top) / r.height * 100;
          /* une écriture par image d'écran au plus : chaque écriture refait l'aperçu */
          if (attente === null) requestAnimationFrame(function () { var val = attente; attente = null; if (tire === t && val !== null) ecrire(t.cle, val); });
          attente = x;
        });
        var fin = function () {
          if (tire !== t) return;
          /* la dernière position, si elle attendait encore son tour d'écran, n'est pas perdue */
          if (attente !== null) { var derniere = attente; attente = null; ecrire(t.cle, derniere); }
          tire = null; p.classList.remove('m-repere--tire'); placer();
        };
        p.addEventListener('pointerup', fin); p.addEventListener('pointercancel', fin);
        p.addEventListener('keydown', function (e) {
          var sens = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
          if (!sens) return;
          ecrire(t.cle, v(t.cle) + sens * (e.shiftKey ? 1 : 0.1)); e.preventDefault();
        });
        poignees[t.cle] = p; image.appendChild(p);
      });
      legende = h('p', { class: 'm-aide' });
      boite.appendChild(image); boite.appendChild(legende);
      placer();
    }
    peindre();
    return { el: boite, maj: function () { var im = modele(); if ((im ? im.src : '') + '|' + objet() !== vue) { if (!tire) peindre(); } else placer(); } };
  };

  C.fichier = function (c, a) {
    var boite = h('div', { class: 'm-fichier' });
    function peindre() {
      U.vider(boite);
      var v = N().lire(a) || '';
      boite.appendChild(h('span', { class: 'm-fichier-nom', text: v ? v.split('/').pop() : 'Aucun fichier' }));
      boite.appendChild(h('button', { type: 'button', class: 'm-b m-b--petit', text: v ? 'Remplacer' : 'Choisir…', onclick: function () {
        U.choisirFichiers({ accepte: c.accepte || '*/*' }).then(function (l) {
          if (!l.length) return;
          if (l[0].size > 25 * 1024 * 1024) { U.toast('Ce fichier dépasse 25 Mo : trop lourd pour le site.', 'erreur'); return; }
          N().media.ajouterBrut(l[0], c.dossier || 'medias').then(function (chemin) { N().ecrire(a, chemin, { etiquette: 'Fichier choisi' }); });
        });
      } }));
      if (v) boite.appendChild(h('button', { type: 'button', class: 'm-b m-b--petit m-b--discret', text: 'Retirer', onclick: function () { N().ecrire(a, ''); } }));
    }
    peindre();
    var d = N().lire(a) || '';
    return { el: boite, maj: function () { var v = N().lire(a) || ''; if (v !== d) { d = v; peindre(); } } };
  };

  C.lien = function (c, a) {
    var boite = h('div', { class: 'm-lien' });
    function peindre() {
      U.vider(boite);
      var l = N().lire(a) || { type: 'url', cible: '' }, site = N().etat.site;
      var type = h('select', { class: 'm-champ' });
      [['page', 'Une page du site'], ['projet', 'Un projet'], ['url', 'Une adresse web'], ['fichier', 'Un fichier'], ['courriel', 'Une adresse électronique']].forEach(function (o) { type.appendChild(h('option', { value: o[0], text: o[1], selected: l.type === o[0] })); });
      type.addEventListener('change', function () { N().ecrire(a, { type: type.value, cible: '' }); peindre(); });
      boite.appendChild(type);
      if (l.type === 'page' || l.type === 'projet') {
        var s = h('select', { class: 'm-champ' }, h('option', { value: '', text: 'Choisir…' }));
        (l.type === 'page' ? site.pages : site.projets).forEach(function (x) { s.appendChild(h('option', { value: x.id, text: x.titre, selected: l.cible === x.id })); });
        s.addEventListener('change', function () { N().ecrire(a + '.cible', s.value); });
        boite.appendChild(s);
      } else if (l.type === 'fichier') {
        var f = C.fichier({ accepte: '*/*' }, a + '.cible');
        boite.appendChild(f.el);
      } else {
        var i = h('input', { type: l.type === 'courriel' ? 'email' : 'url', class: 'm-champ', value: l.cible || '', placeholder: l.type === 'courriel' ? 'prenom@exemple.fr' : 'https://…' });
        i.addEventListener('input', function () { N().ecrire(a + '.cible', i.value.trim(), { fusion: true }); });
        boite.appendChild(i);
      }
    }
    peindre();
    var d = (N().lire(a) || {}).type;
    return { el: boite, maj: function () { var t = (N().lire(a) || {}).type; if (t !== d && !actif(boite)) { d = t; peindre(); } } };
  };

  C.liste = function (c, a) {
    var boite = h('div', { class: 'm-liste' }), sous = [];
    function vide() { var o = {}; (c.champs || []).forEach(function (s) { o[s.cle] = s.type === 'mots' ? [] : (s.type === 'bascule' ? false : ''); }); return o; }
    function peindre() {
      U.vider(boite); sous = [];
      var l = N().lire(a) || [];
      l.forEach(function (item, i) {
        var titre = (item && c.libelleLigne && item[c.libelleLigne]) || 'Élément ' + (i + 1);
        var f = formulaire(c.champs, a + '.' + i, { compact: true });
        sous.push(f);
        var corps = h('div', { class: 'm-liste-corps' }, f.element);
        var det = h('details', { class: 'm-liste-item' },
          h('summary', {}, h('span', { class: 'm-liste-titre', text: PF.sansBalises(String(titre)) }),
            h('span', { class: 'm-liste-actions' },
              U.bouton('haut', 'Monter', function () { N().liste.deplacer(a, i, i - 1); }),
              U.bouton('bas', 'Descendre', function () { N().liste.deplacer(a, i, i + 1); }),
              U.bouton('corbeille', 'Retirer', function () { N().liste.retirer(a, i); }))),
          corps);
        if (l.length <= 2) det.setAttribute('open', '');
        boite.appendChild(det);
      });
      boite.appendChild(h('button', { type: 'button', class: 'm-b m-b--large', html: U.icone('plus', 15) + ' Ajouter', onclick: function () { N().liste.inserer(a, vide()); ouvrirDernier = true; } }));
      if (ouvrirDernier) { var d = boite.querySelectorAll('details'); if (d.length) d[d.length - 1].setAttribute('open', ''); ouvrirDernier = false; }
    }
    var ouvrirDernier = false;
    peindre();
    var n = (N().lire(a) || []).length;
    return {
      el: boite, maj: function () {
        var l = N().lire(a) || [];
        if (l.length !== n) { n = l.length; peindre(); return; }
        sous.forEach(function (f) { f.actualiser(); });
        /* le titre de chaque ligne suit ce qu'on tape */
        Array.prototype.forEach.call(boite.querySelectorAll('.m-liste-titre'), function (t, i) { var it = l[i]; if (it && c.libelleLigne && it[c.libelleLigne]) t.textContent = PF.sansBalises(String(it[c.libelleLigne])); });
      }
    };
  };

  /* l'adresse d'une page ou d'un projet : validée à la sortie du champ */
  C.adresse = function (c, a, options) {
    var v = function () { return N().lire(a) || ''; };
    var i = h('input', { type: 'text', class: 'm-champ', value: v(), spellcheck: 'false', disabled: v() === '' && options.accueil });
    var valider = function () {
      if (i.disabled) return;
      var s = PF.adresseDepuis(i.value);
      if (!s || s === v()) { i.value = v(); return; }
      if (options.renommer) options.renommer(s);
      i.value = v();
    };
    i.addEventListener('change', valider);
    i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } });
    return { el: h('div', { class: 'm-adresse' }, h('span', { class: 'm-adresse-avant', text: options.prefixe || '/' }), i), maj: function () { if (!actif(i)) i.value = v(); } };
  };

  /* ───────── assemblage ───────── */

  /* si : { cle, vaut } — ou une liste de conditions, toutes requises */
  function condition(si, base) {
    if (!si) return true;
    if (Array.isArray(si)) return si.every(function (c) { return condition(c, base); });
    var v = N().lire(adr(base, si.cle));
    var attendu = Array.isArray(si.vaut) ? si.vaut : [si.vaut];
    return attendu.map(String).indexOf(String(v)) >= 0;
  }

  /* champs : liste de définitions, ou de groupes { groupe, champs } ; base : préfixe d'adresse.
     options : { compact, ignorer: [clés], enPlace: 'masquer', adresse: { renommer, prefixe, accueil } }
     → { element, actualiser() } */
  function formulaire(champs, base, options) {
    options = options || {};
    var racine = h('div', { class: 'm-formulaire' + (options.compact ? ' m-formulaire--compact' : '') });
    var controles = [];

    function poser(liste, parent) {
      (liste || []).forEach(function (c) {
        if (c.groupe) {
          var corps = h('div', { class: 'm-groupe-corps' });
          parent.appendChild(h('section', { class: 'm-groupe' }, h('h3', { class: 'm-groupe-titre', text: c.groupe }), corps));
          return poser(c.champs, corps);
        }
        if (options.ignorer && options.ignorer.indexOf(c.cle) >= 0) return;
        var fabrique = C[c.type];
        if (!fabrique) return;
        var a = adr(base, c.cle);
        /* un texte long se modifie dans la page : inutile de le répéter dans le panneau */
        if (c.enPlace && c.type === 'riche-long' && options.enPlace !== 'montrer') {
          parent.appendChild(h('p', { class: 'm-aide m-aide--enplace', text: c.libelle + ' : clique dans la page pour écrire.' }));
          return;
        }
        var k = fabrique(c, a, c.type === 'adresse' ? (options.adresse || {}) : options);
        var ligne = h(k.enLigne ? 'label' : 'div', { class: 'm-ligne' + (k.enLigne ? ' m-ligne--en-ligne' : '') },
          h(k.enLigne ? 'span' : 'label', { class: 'm-libelle', text: c.libelle }), k.el,
          c.aide ? h('p', { class: 'm-aide', text: c.aide }) : null);
        ligne.hidden = !condition(c.si, base);
        parent.appendChild(ligne);
        controles.push({ champ: c, ligne: ligne, maj: k.maj });
      });
    }
    poser(champs, racine);

    return {
      element: racine,
      actualiser: function () {
        controles.forEach(function (k) {
          k.ligne.hidden = !condition(k.champ.si, base);
          try { k.maj(); } catch (e) { /* le champ a pu disparaître du contenu */ }
        });
      }
    };
  }

  M.champs = { formulaire: formulaire, importerImages: importerImages, vignette: vignette };
})(window);
