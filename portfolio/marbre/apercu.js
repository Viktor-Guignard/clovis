/* Marbre — l'aperçu.
   L'aperçu est le vrai site, chargé dans une iframe avec ?marbre=1. Ce fichier
   est le côté « éditeur » du dialogue : il envoie le contenu à afficher, et
   reçoit ce que Clovis fait dans la page (frappe, sélection, dépôt d'image). */
(function (global) {
  'use strict';
  var M = global.Marbre, N = M.noyau, U = M.ui, h = U.h;
  var cadre = null, pret = false, edition = true, prevu = false, enAttente = null;

  function envoyer(type, detail) {
    if (!cadre || !cadre.contentWindow) return;
    cadre.contentWindow.postMessage(Object.assign({ marbre: 1, type: type }, detail || {}), '*');
  }
  function donnees(extra) {
    if (!pret || !N.etat.site) return;
    envoyer('donnees', Object.assign({ site: N.etat.site, chemin: N.etat.chemin, urls: N.media.urls(), selection: N.etat.selection }, extra || {}));
  }
  /* plusieurs changements dans la même image d'écran ne donnent qu'un seul envoi */
  function planifier(extra) {
    enAttente = Object.assign(enAttente || {}, extra || {});
    if (prevu) return;
    prevu = true;
    requestAnimationFrame(function () { prevu = false; var e = enAttente; enAttente = null; donnees(e); });
  }

  /* des fichiers image arrivent sur une adresse du contenu */
  function poserImages(adresse, fichiers, ajouter) {
    M.champs.importerImages(fichiers).then(function (ims) {
      if (!ims.length) return;
      N.modifier(ims.length > 1 ? ims.length + ' images ajoutées' : 'Image posée', function (site) {
        var m = /^(.*\.images)\.(\d+)$/.exec(adresse);
        if (ajouter || m) {
          var r = N.resoudre(ajouter ? adresse : m[1], site, true); if (!r) return;
          if (!Array.isArray(r.objet[r.cle])) r.objet[r.cle] = [];
          var l = r.objet[r.cle], i = ajouter ? -1 : Number(m[2]);
          if (i >= 0 && l[i]) {
            l[i] = Object.assign({}, ims[0], { alt: l[i].alt || '', legende: l[i].legende || '' });
            ims.slice(1).forEach(function (im, k) { l.splice(i + 1 + k, 0, Object.assign({ legende: '' }, im)); });
          } else ims.forEach(function (im) { l.push(Object.assign({ legende: '' }, im)); });
        } else {
          var r2 = N.resoudre(adresse, site, true); if (!r2 || r2.objet === null) return;
          var ancien = r2.objet[r2.cle] || {};
          r2.objet[r2.cle] = Object.assign({}, ims[0], { alt: ancien.alt || '' });
        }
      });
    });
  }

  /* choisir la destination d'un lien dans un texte */
  function dialogueLien() {
    var site = N.etat.site;
    var choix = h('select', { class: 'm-champ' }, h('option', { value: '', text: 'Une adresse web…' }));
    var gp = h('optgroup', { label: 'Pages' }), gj = h('optgroup', { label: 'Projets' });
    site.pages.forEach(function (p) { gp.appendChild(h('option', { value: 'page:' + p.id, text: p.titre })); });
    site.projets.forEach(function (j) { gj.appendChild(h('option', { value: 'projet:' + j.id, text: j.titre })); });
    choix.appendChild(gp); choix.appendChild(gj);
    var url = h('input', { type: 'url', class: 'm-champ', placeholder: 'https://…' });
    choix.addEventListener('change', function () { url.hidden = !!choix.value; });
    return U.dialogue({
      titre: 'Destination du lien',
      corps: h('div', { class: 'm-formulaire' }, h('div', { class: 'm-ligne' }, h('label', { class: 'm-libelle', text: 'Vers' }), choix), h('div', { class: 'm-ligne' }, url)),
      boutons: [{ libelle: 'Retirer le lien', valeur: '' }, { libelle: 'Annuler', valeur: null }, { libelle: 'Poser le lien', style: 'premier', valeur: function () { return choix.value || url.value.trim() || null; } }]
    });
  }

  function recevoir(e) {
    var m = e.data;
    if (!m || m.marbre !== 1 || !cadre || e.source !== cadre.contentWindow) return;
    switch (m.type) {
      case 'pret':
        pret = true; envoyer('mode', { edition: edition }); donnees(); break;
      case 'texte':
        N.ecrire(m.adresse, m.valeur, { fusion: true, source: 'apercu', structure: false, etiquette: 'Texte modifié' }); break;
      case 'texte-fin':
        planifier(); break;            /* la saisie est finie : on propage (menu, sommaire, folios…) */
      case 'selection':
        N.selectionner(m.id);
        if (m.id) M.app.ouvrir('blocs');
        else if (m.zone === 'projet') M.app.ouvrir('projets');
        else if (m.zone === 'pied') M.app.ouvrir('reglages');
        else if (m.zone === 'menu') M.app.ouvrir('pages');
        break;
      case 'action':
        if (m.action === 'monter') N.bloc.deplacer(m.id, -1);
        else if (m.action === 'descendre') N.bloc.deplacer(m.id, 1);
        else if (m.action === 'dupliquer') N.bloc.dupliquer(m.id);
        else if (m.action === 'masquer') N.bloc.masquer(m.id);
        else if (m.action === 'supprimer') M.app.supprimerBloc(m.id);
        else if (m.action === 'reglages') { N.selectionner(m.id); M.app.ouvrir('blocs'); }
        else if (m.action === 'ajouter-apres') M.app.choisirBloc(m.id);
        break;
      case 'route': N.aller(m.chemin); break;
      case 'image': if (m.fichiers && m.fichiers.length) poserImages(m.adresse, m.fichiers, m.ajouter); break;
      case 'lien': dialogueLien().then(function (v) { if (v !== null) envoyer('poser-lien', { href: v }); }); break;
      case 'touche': M.app.raccourci(m.combinaison, m.id); break;
    }
  }

  function monter(iframe) {
    cadre = iframe;
    global.addEventListener('message', recevoir);
    N.ecouter(function (ev, d) {
      if (ev === 'site') { if (d.source !== 'apercu') planifier(); }
      else if (ev === 'chemin' || ev === 'medias') planifier();
      else if (ev === 'selection') envoyer('selection', { id: N.etat.selection, montrer: !!d.montrer });
    });
    iframe.src = 'index.html?marbre=1';
  }

  M.apercu = {
    monter: monter,
    rafraichir: planifier,
    montrer: function (id) { envoyer('montrer', { id: id }); },
    rejouer: function (quand) { envoyer('rejouer', { quand: quand }); },
    /* true : on édite ; false : aperçu réel, animations comprises */
    mode: function (v) { edition = !!v; envoyer('mode', { edition: edition }); },
    enEdition: function () { return edition; }
  };
})(window);
