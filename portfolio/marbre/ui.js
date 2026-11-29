/* Marbre — petits outils d'interface : fabriquer un élément, ouvrir un dialogue,
   afficher un message, choisir un fichier. Rien de plus. */
(function (global) {
  'use strict';
  var doc = document;

  /* h('button', { class: 'm-b', text: 'OK', onclick: f }, enfant, …) */
  function h(balise, attrs) {
    var el = doc.createElement(balise), i, k;
    attrs = attrs || {};
    for (k in attrs) {
      var v = attrs[k];
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (k === 'checked' || k === 'disabled' || k === 'selected' || k === 'hidden' || k === 'multiple') el[k] = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (i = 2; i < arguments.length; i++) ajouter(el, arguments[i]);
    return el;
  }
  function ajouter(el, enfant) {
    if (enfant === undefined || enfant === null || enfant === false) return;
    if (Array.isArray(enfant)) return enfant.forEach(function (e) { ajouter(el, e); });
    el.appendChild(typeof enfant === 'string' || typeof enfant === 'number' ? doc.createTextNode(String(enfant)) : enfant);
  }
  function vider(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

  var TRACES = {
    pages: 'M6 3h9l4 4v14H6zM15 3v4h4', projets: 'M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z',
    blocs: 'M4 5h16v4H4zM4 11h16v4H4zM4 17h10v3H4z', apparence: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.6-1-2.6 1-1.9 2.2-1.9H17a4 4 0 0 0 4-4c0-4.2-4-7.5-9-7.5zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01',
    mouvement: 'M3 12h4l3-8 4 16 3-8h4', medias: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M9 9h.01', reglages: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4',
    haut: 'M12 19V5M6 11l6-6 6 6', bas: 'M12 5v14M6 13l6 6 6-6', double: 'M8 8h11v11H8zM5 16V5h11', oeil: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    corbeille: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', plus: 'M12 5v14M5 12h14', annuler: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', retablir: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
    ordinateur: 'M3 5h18v11H3zM8 20h8M12 16v4', tablette: 'M6 3h12v18H6zM11 18h2', mobile: 'M8 3h8v18H8zM11 18h2',
    retour: 'M15 5l-7 7 7 7', fermer: 'M6 6l12 12M18 6 6 18', lien: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    jouer: 'M7 5l12 7-12 7z', menu: 'M4 7h16M4 12h16M4 17h16', externe: 'M14 5h5v5M19 5l-8 8M11 7H5v12h12v-6'
  };
  function icone(nom, taille) {
    return '<svg viewBox="0 0 24 24" width="' + (taille || 18) + '" height="' + (taille || 18) + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (TRACES[nom] || '') + '"/></svg>';
  }
  /* un bouton réduit à son icône, avec un nom lisible par tous */
  function bouton(nom, libelle, action, classe) {
    return h('button', { type: 'button', class: 'm-ico' + (classe ? ' ' + classe : ''), title: libelle, 'aria-label': libelle, html: icone(nom, 16), onclick: function (e) { e.stopPropagation(); action(e); } });
  }

  /* ───────── dialogue ───────── */
  /* options : { titre, corps (nœud ou texte), boutons: [{ libelle, valeur, style: 'premier'|'danger' }], large }
     → promesse de la valeur du bouton choisi (null si fermé) */
  function dialogue(options) {
    return new Promise(function (resoudre) {
      var d = h('dialog', { class: 'm-dialogue' + (options.large ? ' m-dialogue--large' : '') });
      var fini = false;
      function fermer(v) { if (fini) return; fini = true; try { d.close(); } catch (e) { } d.remove(); resoudre(v === undefined ? null : v); }
      var corps = typeof options.corps === 'string' ? h('div', { class: 'm-dialogue-texte', text: options.corps }) : options.corps;
      var pied = h('div', { class: 'm-dialogue-pied' });
      (options.boutons || [{ libelle: 'Fermer', valeur: null }]).forEach(function (b) {
        pied.appendChild(h('button', {
          type: 'button', class: 'm-b' + (b.style === 'premier' ? ' m-b--premier' : b.style === 'danger' ? ' m-b--danger' : ''), text: b.libelle,
          onclick: function () { fermer(typeof b.valeur === 'function' ? b.valeur() : b.valeur); }
        }));
      });
      d.appendChild(h('div', { class: 'm-dialogue-tete' }, h('h2', { text: options.titre || '' }), bouton('fermer', 'Fermer', function () { fermer(null); })));
      d.appendChild(h('div', { class: 'm-dialogue-corps' }, corps));
      d.appendChild(pied);
      d.addEventListener('cancel', function (e) { e.preventDefault(); fermer(null); });
      d.addEventListener('click', function (e) { if (e.target === d) fermer(null); });
      doc.body.appendChild(d);
      d.fermer = fermer;
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
      if (options.pret) options.pret(d, fermer);
      var p = d.querySelector('[autofocus], .m-b--premier, input, textarea');
      if (p) p.focus();
    });
  }
  function confirmer(titre, texte, libelle, danger) {
    return dialogue({ titre: titre, corps: texte, boutons: [{ libelle: 'Annuler', valeur: false }, { libelle: libelle || 'Confirmer', valeur: true, style: danger ? 'danger' : 'premier' }] }).then(function (v) { return v === true; });
  }
  function demander(titre, libelle, valeur, bouton) {
    var champ = h('input', { type: 'text', class: 'm-champ', value: valeur || '', autofocus: true });
    var p = dialogue({
      titre: titre, corps: h('label', { class: 'm-ligne' }, h('span', { class: 'm-libelle', text: libelle }), champ),
      boutons: [{ libelle: 'Annuler', valeur: null }, { libelle: bouton || 'Valider', valeur: function () { return champ.value.trim(); }, style: 'premier' }],
      pret: function (d, fermer) { champ.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); fermer(champ.value.trim()); } }); champ.select(); }
    });
    return p;
  }

  /* ───────── messages brefs ───────── */
  var pile = null;
  function toast(message, type, duree) {
    if (!pile) { pile = h('div', { class: 'm-toasts', role: 'status', 'aria-live': 'polite' }); doc.body.appendChild(pile); }
    var t = h('div', { class: 'm-toast' + (type ? ' m-toast--' + type : ''), text: message });
    pile.appendChild(t);
    setTimeout(function () { t.classList.add('m-toast--part'); setTimeout(function () { t.remove(); }, 300); }, duree || (type === 'erreur' ? 7000 : 3200));
  }

  /* ───────── choisir des fichiers sur le disque ───────── */
  function choisirFichiers(options) {
    options = options || {};
    return new Promise(function (resoudre) {
      var c = h('input', { type: 'file', accept: options.accepte || 'image/*', multiple: !!options.multiple, style: 'position:fixed;left:-9999px' });
      c.addEventListener('change', function () { var f = Array.prototype.slice.call(c.files || []); c.remove(); resoudre(f); });
      doc.body.appendChild(c);
      c.click();
      /* la fenêtre de choix refermée sans rien choisir : le navigateur le dit (événement « cancel ») */
      c.addEventListener('cancel', function () { c.remove(); resoudre([]); });
      /* Pour les navigateurs qui ne le disent pas, on nettoie longtemps après le retour du focus — pas au bout d'une
         seconde et demie comme avant : un fichier d'iCloud ou une grosse image peut mettre plus que cela à arriver,
         et le choix était alors écarté sans un mot. */
      global.addEventListener('focus', function nettoyer() { global.removeEventListener('focus', nettoyer); setTimeout(function () { if (c.parentNode) { c.remove(); resoudre([]); } }, 300000); });
    });
  }

  function telecharger(nom, texte, type) {
    var url = URL.createObjectURL(new Blob([texte], { type: type || 'text/plain;charset=utf-8' }));
    var a = h('a', { href: url, download: nom });
    doc.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function dateCourte(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  global.Marbre = global.Marbre || {};
  global.Marbre.ui = { h: h, vider: vider, icone: icone, bouton: bouton, dialogue: dialogue, confirmer: confirmer, demander: demander, toast: toast, choisirFichiers: choisirFichiers, telecharger: telecharger, dateCourte: dateCourte };
})(window);
