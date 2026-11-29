/* Marbre — l'assemblage.
   Monte l'interface (barre du haut, onglets, panneau, aperçu), relie le noyau
   aux panneaux, et gère les raccourcis. */
(function (global) {
  'use strict';
  var M = global.Marbre, N = M.noyau, U = M.ui, h = U.h, PF = global.PF, doc = document;
  var onglet = 'blocs', largeur = 'ordinateur';
  var racine, corpsPanneau, titrePanneau, cadre, scene, selecteur, statut, bAnnuler, bRetablir, bRelire, bMode, boutonsOnglets = {};
  var LARGEURS = { ordinateur: '100%', tablette: '834px', mobile: '390px' };

  /* ───────── construction ───────── */
  function construire() {
    racine = doc.getElementById('marbre');
    U.vider(racine); racine.className = 'm-app m-panneau-ouvert';

    selecteur = h('select', { class: 'm-champ m-selecteur', 'aria-label': 'Page affichée', onchange: function () { N.aller(selecteur.value); } });
    bAnnuler = U.bouton('annuler', 'Annuler (⌘Z)', function () { N.annuler(); }, 'm-ico--clair');
    bRetablir = U.bouton('retablir', 'Rétablir (⇧⌘Z)', function () { N.retablir(); }, 'm-ico--clair');
    statut = h('span', { class: 'm-statut', role: 'status', 'aria-live': 'polite' });
    bRelire = h('button', { type: 'button', class: 'm-pastille m-pastille--alerte', hidden: true, onclick: aRelire });
    bMode = h('button', { type: 'button', class: 'm-b m-b--sombre', 'aria-pressed': 'false', title: 'Voir le site comme un visiteur, animations comprises', onclick: function () { apercuReel(M.apercu.enEdition()); } });
    var appareils = h('div', { class: 'm-appareils', role: 'group', 'aria-label': 'Largeur de l’aperçu' });
    Object.keys(LARGEURS).forEach(function (k) {
      appareils.appendChild(h('button', { type: 'button', class: 'm-ico m-ico--clair', 'data-l': k, title: { ordinateur: 'Ordinateur', tablette: 'Tablette', mobile: 'Téléphone' }[k], 'aria-label': k, 'aria-pressed': k === largeur ? 'true' : 'false', html: U.icone(k, 17), onclick: function () { fixerLargeur(k); } }));
    });

    var barre = h('header', { class: 'm-barre' },
      h('span', { class: 'm-marque' }, 'Marbre', h('span', { class: 'm-pastille', text: 'bêta', title: 'Marbre ' + M.publication.version + ' — version bêta' })),
      selecteur, h('span', { class: 'm-groupe-barre' }, bAnnuler, bRetablir), appareils,
      h('span', { class: 'm-ressort' }), statut, bRelire, bMode,
      h('a', { class: 'm-b m-b--sombre', href: './', target: '_blank', rel: 'noopener', text: 'Voir le site', title: 'Ouvre le site en ligne dans un nouvel onglet' }),
      h('button', { type: 'button', class: 'm-b m-b--premier', text: 'Publier', onclick: function () { M.publication.publier(); } }));

    var rail = h('nav', { class: 'm-onglets', 'aria-label': 'Panneaux' });
    M.panneaux.liste.forEach(function (p) {
      var b = h('button', { type: 'button', class: 'm-onglet', 'aria-pressed': 'false', onclick: function () {
        if (onglet === p.cle && racine.classList.contains('m-panneau-ouvert') && global.innerWidth <= 1100) { racine.classList.remove('m-panneau-ouvert'); majOnglets(); return; }
        ouvrir(p.cle);
      } }, h('span', { html: U.icone(p.cle, 20) }), h('span', { class: 'm-onglet-nom', text: p.nom }));
      boutonsOnglets[p.cle] = b; rail.appendChild(b);
    });

    titrePanneau = h('h2', { class: 'm-panneau-titre' });
    corpsPanneau = h('div', { class: 'm-panneau-corps' });
    cadre = h('iframe', { class: 'm-iframe', title: 'Aperçu du site' });
    scene = h('main', { class: 'm-scene' }, h('div', { class: 'm-cadre' }, cadre));

    racine.appendChild(barre);
    racine.appendChild(h('div', { class: 'm-corps' }, rail,
      h('aside', { class: 'm-panneau', 'aria-label': 'Réglages' }, h('div', { class: 'm-panneau-tete' }, titrePanneau, U.bouton('fermer', 'Replier le panneau', function () { racine.classList.remove('m-panneau-ouvert'); majOnglets(); }, 'm-panneau-fermer')), corpsPanneau),
      scene));
    if (global.innerWidth <= 1100) racine.classList.remove('m-panneau-ouvert');
  }

  /* ───────── panneau ───────── */
  function majOnglets() {
    Object.keys(boutonsOnglets).forEach(function (k) { boutonsOnglets[k].setAttribute('aria-pressed', k === onglet && racine.classList.contains('m-panneau-ouvert') ? 'true' : 'false'); });
  }
  function peindre() {
    var p = M.panneaux.liste.filter(function (x) { return x.cle === onglet; })[0];
    titrePanneau.textContent = p ? p.nom : '';
    var haut = corpsPanneau.scrollTop;
    M.panneaux.peindre(onglet, corpsPanneau);
    corpsPanneau.scrollTop = haut;
  }
  function ouvrir(cle) {
    var change = cle !== onglet;
    onglet = cle;
    racine.classList.add('m-panneau-ouvert');
    majOnglets(); peindre();
    if (change) corpsPanneau.scrollTop = 0;
  }
  /* quelqu'un écrit-il dans le panneau ? alors on ne le reconstruit pas sous ses doigts */
  function enSaisie() {
    var a = doc.activeElement;
    if (!a || !corpsPanneau.contains(a)) return false;
    if (a.isContentEditable || a.tagName === 'TEXTAREA') return true;
    /* un trait de repère que l'on tire : refaire le panneau le détruirait sous le doigt */
    if (a.getAttribute('role') === 'slider') return true;
    return a.tagName === 'INPUT' && ['checkbox', 'radio', 'file', 'button'].indexOf(a.type) < 0;
  }

  /* ───────── barre du haut ───────── */
  function majSelecteur() {
    var site = N.etat.site; if (!site) return;
    U.vider(selecteur);
    var gp = h('optgroup', { label: 'Pages' }), gj = h('optgroup', { label: 'Projets' });
    site.pages.forEach(function (p) { gp.appendChild(h('option', { value: p.adresse, text: p.titre + (p.masquee ? ' (masquée)' : ''), selected: N.etat.chemin === p.adresse })); });
    site.projets.forEach(function (j) { gj.appendChild(h('option', { value: 'projets/' + j.adresse, text: j.titre + (j.masque ? ' (masqué)' : ''), selected: N.etat.chemin === 'projets/' + j.adresse })); });
    selecteur.appendChild(gp); if (site.projets.length) selecteur.appendChild(gj);
  }
  function majStatut() {
    if (!N.etat.site) return;
    var n = N.etat.modifications, enAttente = Object.keys(N.etat.medias).length;
    bAnnuler.disabled = !N.peutAnnuler(); bRetablir.disabled = !N.peutRetablir();
    var texte;
    if (N.sale()) texte = (n > 1 ? n + ' modifications' : 'Une modification') + ' à publier — brouillon gardé dans ce navigateur';
    else texte = M.publication.relier() ? 'À jour avec le site en ligne' : 'Mode brouillon : pas encore relié à GitHub';
    if (M.brouillon.volatil && N.sale()) texte = 'Attention : navigation privée, le brouillon ne sera pas conservé';
    else if (N.etat.brouillonGarde === false && N.sale()) texte = 'Attention : le brouillon n’a pas pu être enregistré — publie avant de fermer l’onglet';
    var perdable = N.sale() && (M.brouillon.volatil || N.etat.brouillonGarde === false);
    statut.textContent = texte;
    statut.className = 'm-statut' + (N.sale() ? ' m-statut--sale' : '') + (perdable ? ' m-statut--alerte' : '');
    var r = (N.etat.site.meta.relire || []).length;
    bRelire.hidden = !r;
    bRelire.textContent = r + ' texte' + (r > 1 ? 's' : '') + ' à relire';
    doc.title = (N.sale() ? '• ' : '') + 'Marbre — ' + N.etat.site.site.titre;
  }
  function fixerLargeur(k) {
    largeur = k;
    scene.firstChild.style.setProperty('--largeur', LARGEURS[k]);
    scene.classList.toggle('m-scene--etroite', k !== 'ordinateur');
    Array.prototype.forEach.call(doc.querySelectorAll('.m-appareils button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-l') === k ? 'true' : 'false'); });
  }
  function apercuReel(oui) {
    M.apercu.mode(!oui);
    bMode.textContent = oui ? 'Revenir à l’édition' : 'Aperçu réel';
    bMode.setAttribute('aria-pressed', oui ? 'true' : 'false');
    racine.classList.toggle('m-apercu-reel', !!oui);
  }

  /* ───────── les textes à relire ───────── */
  var NOMS_CHAMPS = { resume: 'Résumé', sousTitre: 'Sous-titre', html: 'Texte', texte: 'Texte', titre: 'Titre', legende: 'Légende', source: 'Source', colophon: 'Colophon', mentions: 'Mentions', signature: 'Signature', description: 'Description', cadre: 'Cadre', mention: 'Mention' };
  function lieuDe(adresse) {
    var site = N.etat.site, m = /^(bloc|projet|page):([^.]+)\.?(.*)$/.exec(adresse);
    var champ = (adresse.split('.').pop() || '');
    var nomChamp = NOMS_CHAMPS[champ] || champ;
    if (m && m[1] === 'bloc') {
      var t = N.bloc.trouver(m[2]); if (!t) return null;
      var def = PF.BLOCS[t.bloc.type];
      return { ou: t.porteur.objet.titre, quoi: (def ? def.nom : 'Bloc') + ' — ' + nomChamp, chemin: N.cheminDe(t.porteur.type, t.porteur.objet), bloc: m[2] };
    }
    if (m && m[1] === 'projet') {
      var j = N.parId(site.projets, m[2]); if (!j) return null;
      /* une ligne de la fiche se nomme par son libellé (« Fiche — Intervenant »), sinon toutes s'appelleraient « valeur » */
      var ligne = /^fiche\.(\d+)\.valeur$/.exec(m[3]), f = ligne && j.fiche ? j.fiche[Number(ligne[1])] : null;
      return { ou: j.titre, quoi: f ? 'Fiche — ' + (f.libelle || 'ligne ' + (Number(ligne[1]) + 1)) : nomChamp + ' du projet', chemin: 'projets/' + j.adresse, onglet: 'projets' };
    }
    if (m && m[1] === 'page') { var p = N.parId(site.pages, m[2]); return p ? { ou: p.titre, quoi: nomChamp + ' de la page', chemin: p.adresse, onglet: 'pages' } : null; }
    return { ou: 'Réglages du site', quoi: nomChamp, chemin: null, onglet: 'reglages' };
  }
  function aRelire() {
    var liste = h('ul', { class: 'm-rangees' }), ferme = null;
    (N.etat.site.meta.relire || []).forEach(function (a) {
      var l = lieuDe(a); if (!l) return;
      var v = N.lire(a);
      liste.appendChild(h('li', { class: 'm-rangee' },
        h('button', { type: 'button', class: 'm-rangee-corps', onclick: function () {
          if (l.chemin !== null) N.aller(l.chemin);
          if (l.bloc) { N.selectionner(l.bloc); ouvrir('blocs'); setTimeout(function () { N.prevenir('selection', { montrer: true }); }, 250); } else ouvrir(l.onglet || 'reglages');
          if (ferme) ferme(null);
        } }, h('span', { class: 'm-rangee-titre', text: l.ou + ' — ' + l.quoi }), h('span', { class: 'm-rangee-note', text: PF.sansBalises(String(v || '')).slice(0, 110) }))));
    });
    U.dialogue({
      titre: 'Textes à relire', large: true,
      corps: h('div', {}, h('p', { class: 'm-dialogue-texte', text: 'Ces textes ont été préparés à partir de tes documents, pour que le site ne soit pas vide. Ils ne sont pas de toi : réécris-les avec tes mots. Chacun sort de cette liste dès que tu l’as modifié.' }), liste),
      boutons: [{ libelle: 'Fermer', valeur: null }], pret: function (d, fermer) { ferme = fermer; }
    });
  }

  /* ───────── actions ───────── */
  function supprimerBloc(id) { if (N.bloc.supprimer(id)) U.toast('Bloc supprimé — ⌘Z pour le retrouver.'); }
  function choisirBloc(apresId) { return M.panneaux.bibliotheque(apresId); }
  function rejouerOuverture() {
    if (N.etat.chemin !== '') N.aller('');
    apercuReel(true);
    setTimeout(function () { M.apercu.rejouer('ouverture'); }, 450);
  }
  function raccourci(c, id) {
    if (c === 'annuler') { if (!N.annuler()) U.toast('Rien à annuler.'); }
    else if (c === 'retablir') N.retablir();
    else if (c === 'enregistrer') U.toast(N.sale() ? 'Ton brouillon est gardé au fur et à mesure. « Publier » le met en ligne.' : 'Tout est déjà en ligne.');
    else if (c === 'dupliquer' && id) N.bloc.dupliquer(id);
    else if (c === 'supprimer' && id) supprimerBloc(id);
    else if (c === 'monter' && id) N.bloc.deplacer(id, -1);
    else if (c === 'descendre' && id) N.bloc.deplacer(id, 1);
  }

  function ecouter(ev, d) {
    if (ev === 'site') {
      majSelecteur(); majStatut();
      if (enSaisie()) M.panneaux.actualiser(); else peindre();
    } else if (ev === 'chemin') { majSelecteur(); peindre(); }
    else if (ev === 'selection') { if (onglet === 'blocs') peindre(); }
    else if (ev === 'statut') {
      majStatut();
      /* le brouillon n'a pas pu être écrit dans le navigateur : on le dit une fois, bien en vue (le statut n'est pas toujours affiché) */
      if (d && d.brouillon === false && !alerteBrouillon) {
        alerteBrouillon = true;
        U.toast('Le brouillon n’a pas pu être enregistré dans ce navigateur. Publie, ou exporte le contenu (Réglages), avant de fermer cet onglet.', 'erreur');
      } else if (d && d.brouillon === true) alerteBrouillon = false;
    }
    else if (ev === 'medias') { majStatut(); if (onglet === 'medias') peindre(); }
  }
  var alerteBrouillon = false;

  M.app = {
    ouvrir: ouvrir, repeindre: function () { peindre(); majStatut(); }, supprimerBloc: supprimerBloc, choisirBloc: choisirBloc,
    raccourci: raccourci, rejouerOuverture: rejouerOuverture, apercuReel: apercuReel
  };

  /* ───────── démarrage ───────── */
  function demarrer() {
    if (!PF) { doc.getElementById('marbre').textContent = 'Le moteur du site (moteur/rendu.js) est introuvable.'; return; }
    construire();
    titrePanneau.textContent = 'Chargement…';
    apercuReel(false);
    N.ecouter(ecouter);
    M.brouillon.ouvrir().then(function () { return M.publication.demarrer(); }).then(function () {
      majSelecteur(); majStatut(); ouvrir(global.innerWidth > 1100 ? 'blocs' : onglet); majOnglets();
      M.apercu.monter(cadre);
    }).catch(function (e) {
      console.error(e);
      U.vider(corpsPanneau).appendChild(h('p', { class: 'm-erreur', text: 'Marbre n’a pas pu démarrer : ' + (e && e.message || e) }));
    });

    doc.addEventListener('keydown', function (e) {
      var cmd = e.metaKey || e.ctrlKey, a = doc.activeElement;
      var ecrit = a && (a.isContentEditable || a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && ['checkbox', 'radio', 'range', 'color', 'button'].indexOf(a.type) < 0));
      if (!cmd) return;
      var k = e.key.toLowerCase();
      if (k === 's') { e.preventDefault(); raccourci('enregistrer'); }
      else if (k === 'z' && !ecrit) { e.preventDefault(); raccourci(e.shiftKey ? 'retablir' : 'annuler'); }
      else if (k === 'y' && !ecrit) { e.preventDefault(); raccourci('retablir'); }
    });
    global.addEventListener('resize', majOnglets);
    /* Le brouillon s'écrit une demi-seconde après la dernière frappe : si l'onglet part à l'arrière-plan ou se ferme
       avant, on l'écrit tout de suite. Et si le navigateur ne le garde pas, on retient la fermeture. */
    doc.addEventListener('visibilitychange', function () { if (doc.visibilityState === 'hidden') N.sauverMaintenant(); });
    global.addEventListener('pagehide', function () { N.sauverMaintenant(); });
    global.addEventListener('beforeunload', function (e) {
      if (!N.etat.site || !N.sale() || !(M.brouillon.volatil || N.etat.brouillonGarde === false)) return;
      e.preventDefault(); e.returnValue = '';
    });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})(window);
