/* Portfolio — le pont d'édition.
   Ce fichier n'est chargé que dans l'aperçu de l'éditeur Marbre (la page est
   ouverte avec ?marbre=1, dans une iframe). Il rend la page éditable en place
   et dialogue avec l'éditeur par messages — jamais par accès direct d'une
   fenêtre à l'autre.

   Le visiteur du site ne télécharge jamais ce fichier. */
(function () {
  'use strict';
  var PF = window.PF, doc = document, html = doc.documentElement, hote = window.parent;
  if (!PF || !PF.site || hote === window) return;

  var mode = true;             // true : on édite ; false : aperçu réel, animations comprises
  var site = null, chemin = '', urls = {};
  var selection = null;        // id du bloc sélectionné
  var barre = null, barreTexte = null, plus = null;
  var suppressionArmee = false;  // Retour arrière ne supprime le bloc que si l'on vient de le CHOISIR, pas d'y écrire

  /* le champ de texte qui a le focus, s'il y en a un ; et : est-on en train d'y écrire ? */
  function champFocalise() { var a = doc.activeElement; return a && a.closest ? a.closest('[data-m]') : null; }
  function enSaisie() { return !!(mode && doc.hasFocus() && champFocalise()); }

  /* Le curseur d'un champ, compté en caractères depuis son début — pour le remettre après un rendu, qui remplace
     tous les éléments de la page. */
  function lireCurseur(el) {
    var s = window.getSelection();
    if (!s || !s.rangeCount || !el.contains(s.anchorNode)) return null;
    var r = s.getRangeAt(0), avant = r.cloneRange();
    avant.selectNodeContents(el); avant.setEnd(r.startContainer, r.startOffset);
    var debut = avant.toString().length;
    return { debut: debut, fin: debut + r.toString().length };
  }
  function poserCurseur(el, c) {
    var marcheur = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n, vu = 0, r = doc.createRange(), commence = false;
    r.selectNodeContents(el); r.collapse(false);                       // à défaut : à la fin du champ
    while ((n = marcheur.nextNode())) {
      var l = n.nodeValue.length;
      if (!commence && c.debut <= vu + l) { r.setStart(n, c.debut - vu); r.collapse(true); commence = true; }
      if (commence && c.fin <= vu + l) { r.setEnd(n, c.fin - vu); break; }
      vu += l;
    }
    var s = window.getSelection();
    s.removeAllRanges(); s.addRange(r);
  }

  function dire(type, detail) { hote.postMessage(Object.assign({ marbre: 1, type: type }, detail || {}), '*'); }
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function fixe(el) { el.setAttribute('data-pf-fixe', ''); el.setAttribute('data-marbre', ''); return el; }
  function media(c) { return urls[c] || c; }

  /* ───────── styles de l'édition (injectés, hors du site) ───────── */
  var style = doc.createElement('style');
  style.textContent = [
    'html.pf-edition [data-bloc]{position:relative;outline:1.5px dashed transparent;outline-offset:-1.5px;transition:outline-color .12s}',
    'html.pf-edition [data-bloc]:hover{outline-color:rgba(20,110,245,.45)}',
    'html.pf-edition [data-bloc][data-marbre-selection]{outline:2px solid #146ef5}',
    'html.pf-edition [data-m]{cursor:text;border-radius:2px;min-width:1.2em;outline:none}',
    'html.pf-edition [data-m]:hover{box-shadow:0 0 0 1.5px rgba(20,110,245,.35)}',
    'html.pf-edition [data-m]:focus{box-shadow:0 0 0 2px #146ef5;background:rgba(20,110,245,.05)}',
    'html.pf-edition [data-m]:empty::before{content:attr(data-vide);opacity:.38;font-style:normal}',
    'html.pf-edition span[data-m]:empty,html.pf-edition dt[data-m]:empty,html.pf-edition dd[data-m]:empty,html.pf-edition li[data-m]:empty{display:inline-block}',
    'html.pf-edition [data-mi]{cursor:pointer}',
    'html.pf-edition img[data-mi]:hover{filter:brightness(.92)}',
    'html.pf-edition [data-marbre-depot]{outline:3px solid #146ef5!important;outline-offset:-3px}',
    'html.pf-edition .pf-masque{opacity:.32}',
    'html.pf-edition a{cursor:pointer}',
    /* en édition, tout est visible : ni volets ni ouverture */
    'html.pf-edition .pf-app,html.pf-edition .pf-entre{clip-path:none!important;opacity:1!important;transform:none!important}',
    '.marbre-barre{position:absolute;z-index:300;display:flex;align-items:center;gap:1px;background:#146ef5;color:#fff;border-radius:6px 6px 0 0;font:600 12px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.18);white-space:nowrap}',
    '.marbre-barre[hidden],.marbre-plus[hidden],.marbre-texte[hidden]{display:none}',
    '.marbre-barre span{padding:0 10px 0 11px}',
    '.marbre-barre button,.marbre-texte button{all:unset;cursor:pointer;display:grid;place-items:center;min-width:28px;height:28px;padding:0 5px;box-sizing:border-box;font:inherit;color:inherit}',
    '.marbre-barre button:hover,.marbre-texte button:hover{background:rgba(255,255,255,.22)}',
    '.marbre-barre button:last-child{border-radius:0 6px 0 0}',
    '.marbre-barre button[data-a="supprimer"]:hover{background:#d92d20}',
    '.marbre-plus{position:absolute;z-index:299;left:50%;transform:translate(-50%,-50%);background:#146ef5;color:#fff;border:0;border-radius:999px;font:600 12px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;padding:7px 13px;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.2);white-space:nowrap}',
    '.marbre-plus:hover{background:#0b56c9}',
    '.marbre-texte{position:absolute;z-index:310;display:flex;background:#1b1b1b;color:#fff;border-radius:7px;font:600 13px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3);overflow:hidden}',
    '.marbre-texte button{min-width:34px;height:34px}',
    '.marbre-texte button[data-f="ton"]{color:var(--ton)}'
  ].join('\n');
  style.setAttribute('data-marbre', '');
  doc.head.appendChild(style);

  /* ───────── rendu ───────── */

  function rendre(garder) {
    /* Le rendu remplace tous les éléments de la page, donc aussi le champ où l'on écrit : on retient lequel, et où est
       le curseur, pour y revenir. Sans cela la frappe suivante tomberait dans le vide (et Retour arrière, hors de tout
       champ, visait le bloc sélectionné). */
    var champ = enSaisie() ? champFocalise() : null;
    var adresse = champ ? champ.getAttribute('data-m') : '', curseur = champ ? lireCurseur(champ) : null;
    PF.site.afficher(site, chemin, { edition: mode, medias: media, garderDefilement: garder !== false });
    html.classList.toggle('pf-edition', mode);
    if (mode) armer();
    if (adresse && mode) {
      var neuf = $$('[data-m]').filter(function (x) { return x.getAttribute('data-m') === adresse; })[0];
      if (neuf) {
        try { neuf.focus({ preventScroll: true }); if (curseur) poserCurseur(neuf, curseur); } catch (e) { }
      }
    }
    marquerSelection();
    placerBarre();
  }

  /* rend éditables tous les champs de la page */
  function armer() {
    try { doc.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) { }
    $$('[data-m]').forEach(function (el) {
      var t = el.getAttribute('data-mt');
      el.setAttribute('contenteditable', t === 'texte' ? 'plaintext-only' : 'true');
      if (el.contentEditable !== 'plaintext-only' && t === 'texte') el.setAttribute('contenteditable', 'true');   // Firefox ancien
      el.setAttribute('spellcheck', 'true');
      el.setAttribute('lang', 'fr');
    });
  }

  function valeurDe(el) {
    var t = el.getAttribute('data-mt');
    if (t === 'texte') return el.textContent.replace(/​/g, '').replace(/[\r\n]+/g, ' ');
    return PF.nettoyer(el.innerHTML, t === 'riche-long' ? 'long' : 'ligne');
  }

  /* ───────── sélection de bloc ───────── */

  function marquerSelection() {
    $$('[data-marbre-selection]').forEach(function (b) { b.removeAttribute('data-marbre-selection'); });
    if (!mode || !selection) return;
    var b = $('[data-bloc="' + selection + '"]');
    if (b) b.setAttribute('data-marbre-selection', '');
  }

  function creerBarres() {
    if (barre) return;
    barre = fixe(doc.createElement('div')); barre.className = 'marbre-barre'; barre.hidden = true;
    barre.innerHTML = '<span></span>'
      + '<button type="button" data-a="monter" title="Monter">↑</button><button type="button" data-a="descendre" title="Descendre">↓</button>'
      + '<button type="button" data-a="dupliquer" title="Dupliquer">⧉</button><button type="button" data-a="masquer" title="Masquer ou montrer">◐</button>'
      + '<button type="button" data-a="reglages" title="Réglages du bloc">⚙</button><button type="button" data-a="supprimer" title="Supprimer">✕</button>';
    barre.addEventListener('mousedown', function (e) { e.preventDefault(); });
    barre.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !selection) return;
      e.stopPropagation();
      dire('action', { action: b.getAttribute('data-a'), id: selection });
    });
    plus = fixe(doc.createElement('button')); plus.type = 'button'; plus.className = 'marbre-plus'; plus.hidden = true;
    plus.textContent = '+ Ajouter un bloc ici';
    plus.addEventListener('mousedown', function (e) { e.preventDefault(); });
    plus.addEventListener('click', function (e) { e.stopPropagation(); dire('action', { action: 'ajouter-apres', id: selection }); });

    barreTexte = fixe(doc.createElement('div')); barreTexte.className = 'marbre-texte'; barreTexte.hidden = true;
    barreTexte.innerHTML = '<button type="button" data-f="bold" title="Gras"><b>G</b></button><button type="button" data-f="italic" title="Italique"><i>I</i></button>'
      + '<button type="button" data-f="ton" title="Ton direct">●</button><button type="button" data-f="lien" title="Lien">↗</button><button type="button" data-f="net" title="Effacer la mise en forme">⌫</button>';
    barreTexte.addEventListener('mousedown', function (e) { e.preventDefault(); });   // ne pas perdre la sélection de texte
    barreTexte.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      mettreEnForme(b.getAttribute('data-f'));
    });
    doc.body.appendChild(barre); doc.body.appendChild(plus); doc.body.appendChild(barreTexte);
  }

  function placerBarre() {
    creerBarres();
    var b = mode && selection ? $('[data-bloc="' + selection + '"]') : null;
    if (!b) { barre.hidden = true; plus.hidden = true; return; }
    var r = b.getBoundingClientRect(), y = window.scrollY, x = window.scrollX;
    var def = PF.BLOCS[b.getAttribute('data-type')];
    barre.firstChild.textContent = def ? def.nom : 'Bloc';
    barre.hidden = false; plus.hidden = false;
    /* la barre se pose au-dessus du bloc ; s'il touche le haut de l'écran, elle passe dedans */
    var haut = r.top + y - 28;
    barre.style.top = Math.max(y + 2, haut) + 'px';
    barre.style.left = Math.max(4, r.left + x) + 'px';
    plus.style.top = (r.bottom + y) + 'px';
  }

  function selectionner(id, prevenir, type) {
    selection = id || null;
    marquerSelection(); placerBarre();
    if (prevenir) dire('selection', { id: selection, zone: type || '' });
  }

  /* ───────── mise en forme du texte ───────── */

  function champActif() {
    var s = window.getSelection();
    if (!s || !s.rangeCount) return null;
    var n = s.anchorNode; n = n && n.nodeType === 3 ? n.parentNode : n;
    return n && n.closest ? n.closest('[data-m]') : null;
  }
  function synchroniser(el) { if (el) dire('texte', { adresse: el.getAttribute('data-m'), valeur: valeurDe(el) }); }

  function mettreEnForme(f) {
    var el = champActif(); if (!el) return;
    var s = window.getSelection();
    if (f === 'bold' || f === 'italic') doc.execCommand(f);
    else if (f === 'net') { doc.execCommand('removeFormat'); doc.execCommand('unlink'); }
    else if (f === 'ton') {
      var dans = s.anchorNode && (s.anchorNode.nodeType === 3 ? s.anchorNode.parentNode : s.anchorNode).closest('.pf-ton');
      if (dans) { var p = dans.parentNode; while (dans.firstChild) p.insertBefore(dans.firstChild, dans); dans.remove(); }
      else if (!s.isCollapsed) {
        var t = doc.createElement('span'); t.className = 'pf-ton';
        try { s.getRangeAt(0).surroundContents(t); } catch (e) { doc.execCommand('insertHTML', false, '<span class="pf-ton">' + PF.echapper(s.toString()) + '</span>'); }
      }
    } else if (f === 'lien') {
      /* le choix de la destination (page, projet, adresse) se fait dans l'éditeur */
      dire('lien', { adresse: el.getAttribute('data-m'), texte: s.toString() });
      return;
    }
    synchroniser(el); placerBarreTexte();
  }

  /* l'éditeur renvoie la destination choisie */
  function poserLien(href) {
    var el = champActif(); if (!el) return;
    if (href) doc.execCommand('createLink', false, href); else doc.execCommand('unlink');
    synchroniser(el);
  }

  function placerBarreTexte() {
    creerBarres();
    var s = window.getSelection(), el = champActif();
    if (!mode || !el || !s || s.isCollapsed || el.getAttribute('data-mt') === 'texte') { barreTexte.hidden = true; return; }
    var r = s.getRangeAt(0).getBoundingClientRect();
    if (!r.width && !r.height) { barreTexte.hidden = true; return; }
    barreTexte.hidden = false;
    var l = barreTexte.offsetWidth || 180;
    barreTexte.style.left = Math.max(6, Math.min(window.innerWidth - l - 6, r.left + r.width / 2 - l / 2)) + window.scrollX + 'px';
    barreTexte.style.top = Math.max(window.scrollY + 4, r.top + window.scrollY - 42) + 'px';
  }

  /* ───────── événements ───────── */

  doc.addEventListener('input', function (e) {
    if (!mode) return;
    var el = e.target.closest ? e.target.closest('[data-m]') : null;
    if (!el) return;
    /* un champ vidé garde parfois un <br> fantôme : on le retire pour que l'invite revienne */
    if (el.innerHTML === '<br>' || el.innerHTML === '<p><br></p>') el.innerHTML = '';
    synchroniser(el);
    if (el.classList.contains('pf-nom') && PF.site.ajuster) PF.site.ajuster();
    placerBarre();
  });

  doc.addEventListener('focusout', function (e) {
    if (!mode) return;
    var el = e.target.closest ? e.target.closest('[data-m]') : null;
    if (!el) return;
    barreTexte.hidden = true;
    /* on laisse le focus arriver ailleurs avant de dire que la saisie est finie */
    setTimeout(function () {
      var champ = champFocalise();
      if (champ === el) return;        // c'est la fenêtre qui a perdu le focus, pas le champ : rien n'est fini
      /* D'un champ à l'autre, la saisie continue. Dire « fini » ferait redessiner la page : le champ où l'on vient de
         cliquer disparaîtrait sous le curseur, et la frappe suivante tomberait dans le vide. On le dira en sortant du dernier. */
      if (champ) return;
      dire('texte-fin', { adresse: el.getAttribute('data-m') });
    }, 0);
  }, true);
  /* dès qu'on écrit dans un texte, Retour arrière efface des lettres — plus jamais le bloc */
  doc.addEventListener('focusin', function (e) { if (e.target.closest && e.target.closest('[data-m]')) suppressionArmee = false; }, true);

  doc.addEventListener('selectionchange', function () { if (mode) placerBarreTexte(); });

  doc.addEventListener('keydown', function (e) {
    var el = e.target.closest ? e.target.closest('[data-m]') : null;
    var cmd = e.metaKey || e.ctrlKey;
    if (mode && el) {
      var t = el.getAttribute('data-mt');
      if (e.key === 'Escape') { el.blur(); e.preventDefault(); return; }
      if (e.key === 'Enter' && t === 'texte') { e.preventDefault(); el.blur(); return; }
      if (e.key === 'Enter' && t === 'riche' && !e.shiftKey) { e.preventDefault(); doc.execCommand('insertLineBreak'); return; }
      if (cmd && (e.key === 'b' || e.key === 'i') && t === 'texte') { e.preventDefault(); return; }
      if (cmd && e.key === 's') { e.preventDefault(); dire('touche', { combinaison: 'enregistrer' }); }
      return;                                   // dans un champ : annuler/rétablir natifs du navigateur
    }
    /* hors d'un champ : les raccourcis remontent à l'éditeur */
    var c = '';
    if (cmd && e.key.toLowerCase() === 'z') c = e.shiftKey ? 'retablir' : 'annuler';
    else if (cmd && e.key.toLowerCase() === 'y') c = 'retablir';
    else if (cmd && e.key.toLowerCase() === 's') c = 'enregistrer';
    else if (cmd && e.key.toLowerCase() === 'd' && selection) c = 'dupliquer';
    /* supprimer le bloc : seulement si l'on vient de le choisir (un clic hors de ses textes). Après une frappe, le
       focus peut avoir quitté le champ sans qu'on l'ait voulu : Retour arrière ne doit alors rien supprimer. */
    else if ((e.key === 'Delete' || e.key === 'Backspace') && selection && mode && suppressionArmee) c = 'supprimer';
    else if (e.altKey && e.key === 'ArrowUp' && selection) c = 'monter';
    else if (e.altKey && e.key === 'ArrowDown' && selection) c = 'descendre';
    else if (e.key === 'Escape') { if (selection) selectionner(null, true); return; }
    if (c) { e.preventDefault(); dire('touche', { combinaison: c, id: selection }); }
  }, true);

  /* coller : jamais de mise en forme venue d'ailleurs */
  doc.addEventListener('paste', function (e) {
    if (!mode) return;
    var el = e.target.closest ? e.target.closest('[data-m]') : null;
    if (!el) return;
    e.preventDefault();
    var texte = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
    var t = el.getAttribute('data-mt');
    if (t === 'riche-long' && /\n/.test(texte)) {
      doc.execCommand('insertHTML', false, texte.split(/\n{1,}/).filter(function (l) { return l.trim(); }).map(function (l) { return '<p>' + PF.echapper(l.trim()) + '</p>'; }).join(''));
    } else doc.execCommand('insertText', false, t === 'riche-long' ? texte : texte.replace(/\s*\n\s*/g, ' '));
  }, true);

  function routeDe(a) {
    var u;
    try { u = new URL(a.href); } catch (e) { return null; }
    if (u.href.indexOf(PF.site.racine) !== 0) return null;
    var reste = u.href.slice(PF.site.racine.length).replace(/[?#].*$/, '');
    if (/\.[a-z0-9]{2,5}$/i.test(reste) && !/(^|\/)index\.html$/i.test(reste)) return null;
    try { reste = decodeURI(reste); } catch (e) { return null; }
    var c = PF.nettoyerChemin(reste);
    return PF.trouver(site, c, { masques: true }) ? c : null;
  }

  doc.addEventListener('click', function (e) {
    if (e.target.closest('[data-marbre]')) return;
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (a) {
      /* les liens ne quittent jamais l'aperçu : une route du site remonte à l'éditeur */
      e.preventDefault();
      var dansChamp = e.target.closest('[data-m]');
      var c = routeDe(a);
      if (c !== null && (!mode || !dansChamp || e.metaKey || e.ctrlKey)) {
        if (!a.closest('.pf-evitement') && !(a.closest('.pf-pied-haut'))) { dire('route', { chemin: c }); return; }
      }
      if (!mode) return;
    }
    if (!mode) return;
    var img = e.target.closest('[data-mi]');
    var b = e.target.closest('[data-bloc]');
    suppressionArmee = !!b && !e.target.closest('[data-m]');      // le bloc lui-même a été cliqué, pas un de ses textes
    if (b) selectionner(b.getAttribute('data-bloc'), true);
    else {
      var zone = e.target.closest('.pf-projet-entete, .pf-projet-couverture, .pf-projet-intro') ? 'projet'
        : e.target.closest('.pf-pied') ? 'pied' : e.target.closest('.pf-entete') ? 'menu' : '';
      selectionner(null, true, zone);
    }
    if (img && !e.target.closest('[data-m]')) dire('image', { adresse: img.getAttribute('data-mi'), fichiers: null, bloc: b ? b.getAttribute('data-bloc') : '' });
  }, true);

  /* déposer des images sur une image, un emplacement vide ou une galerie */
  function cibleDepot(e) {
    var c = e.target.closest ? e.target.closest('[data-mi]') : null;
    if (c) return c;
    var b = e.target.closest ? e.target.closest('[data-bloc][data-type="galerie"]') : null;
    return b || null;
  }
  function aDesFichiers(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0; }
  doc.addEventListener('dragover', function (e) {
    if (!mode || !aDesFichiers(e)) return;
    e.preventDefault();
    $$('[data-marbre-depot]').forEach(function (x) { x.removeAttribute('data-marbre-depot'); });
    var c = cibleDepot(e);
    if (c) { c.setAttribute('data-marbre-depot', ''); e.dataTransfer.dropEffect = 'copy'; } else e.dataTransfer.dropEffect = 'none';
  });
  doc.addEventListener('dragleave', function (e) { if (e.target === html || !e.relatedTarget) $$('[data-marbre-depot]').forEach(function (x) { x.removeAttribute('data-marbre-depot'); }); });
  doc.addEventListener('drop', function (e) {
    if (!mode || !aDesFichiers(e)) return;
    e.preventDefault();
    $$('[data-marbre-depot]').forEach(function (x) { x.removeAttribute('data-marbre-depot'); });
    var c = cibleDepot(e); if (!c) return;
    var fichiers = Array.prototype.filter.call(e.dataTransfer.files, function (f) { return /^image\//.test(f.type); });
    if (!fichiers.length) return;
    if (c.hasAttribute('data-mi')) dire('image', { adresse: c.getAttribute('data-mi'), fichiers: fichiers });
    else dire('image', { adresse: 'bloc:' + c.getAttribute('data-bloc') + '.images', ajouter: true, fichiers: fichiers });
  });

  window.addEventListener('scroll', function () { if (mode) placerBarreTexte(); }, { passive: true });
  window.addEventListener('resize', placerBarre);
  doc.addEventListener('pf:rendu', function () { setTimeout(placerBarre, 0); });
  if (doc.fonts && doc.fonts.addEventListener) doc.fonts.addEventListener('loadingdone', placerBarre);

  /* ───────── messages de l'éditeur ───────── */

  window.addEventListener('message', function (e) {
    var m = e.data;
    if (!m || m.marbre !== 1 || e.source !== hote) return;
    if (m.type === 'donnees') {
      var memePage = m.chemin === chemin;
      site = m.site; chemin = m.chemin; urls = m.urls || {};
      if (m.selection !== undefined) selection = m.selection;
      rendre(memePage);
      if (!memePage) window.scrollTo(0, 0);
      if (m.montrer) montrer(m.montrer);
    } else if (m.type === 'mode') {
      mode = !!m.edition;
      if (site) rendre(true);
    } else if (m.type === 'selection') {
      selectionner(m.id, false);
      if (m.montrer && m.id) montrer(m.id);
    } else if (m.type === 'montrer') montrer(m.id);
    else if (m.type === 'rejouer') { if (site) PF.site.rejouer(m.quand); }
    else if (m.type === 'poser-lien') poserLien(m.href);
    else if (m.type === 'defiler') window.scrollTo({ top: m.haut ? 0 : doc.documentElement.scrollHeight, behavior: 'smooth' });
  });

  function montrer(id) {
    var b = $('[data-bloc="' + id + '"]');
    if (!b) return;
    var r = b.getBoundingClientRect();
    if (r.top < 60 || r.top > window.innerHeight * 0.7) window.scrollTo({ top: window.scrollY + r.top - 90, behavior: 'smooth' });
    setTimeout(placerBarre, 380);
  }

  dire('pret', { chemin: PF.site.chemin() });
})();
