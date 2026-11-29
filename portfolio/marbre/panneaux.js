/* Marbre — les panneaux de la colonne de gauche.
   Pages · Projets · Blocs · Apparence · Mouvement · Médias · Réglages.
   Chaque panneau sait se peindre dans un conteneur, et rafraîchir ses champs
   sans voler le focus à qui est en train d'écrire. */
(function (global) {
  'use strict';
  var M = global.Marbre, N = M.noyau, U = M.ui, h = U.h, PF = global.PF, F = M.champs;
  var formulaires = [];           // ceux du panneau affiché, pour les rafraîchir
  function form(champs, base, options) { var f = F.formulaire(champs, base, options); formulaires.push(f); return f.element; }
  function titre(texte) { return h('h3', { class: 'm-section', text: texte }); }
  function extrait(html, n) { var t = PF.sansBalises(html || ''); return t.length > (n || 46) ? t.slice(0, n || 46) + '…' : t; }

  /* ═══════════ PAGES ═══════════ */
  var ouvertes = {};
  function pages(c) {
    var site = N.etat.site;
    c.appendChild(h('button', { type: 'button', class: 'm-b m-b--premier m-b--large', html: U.icone('plus', 15) + ' Nouvelle page', onclick: nouvellePage }));
    var liste = h('ul', { class: 'm-rangees' });
    site.pages.forEach(function (p) {
      var ici = N.etat.chemin === p.adresse;
      var li = h('li', { class: 'm-rangee' + (ici ? ' m-rangee--ici' : '') },
        h('button', { type: 'button', class: 'm-rangee-corps', onclick: function () { N.aller(p.adresse); } },
          h('span', { class: 'm-rangee-titre', text: p.titre }),
          h('span', { class: 'm-rangee-note', text: p.adresse === '' ? 'Accueil' : '/' + p.adresse + '/' + (p.masquee ? ' — masquée' : '') })),
        h('span', { class: 'm-rangee-actions' },
          U.bouton('reglages', 'Réglages de la page', function () { ouvertes[p.id] = !ouvertes[p.id]; M.app.repeindre(); }),
          U.bouton('double', 'Dupliquer', function () { N.page.dupliquer(p.id); }),
          p.adresse === '' ? null : U.bouton('corbeille', 'Supprimer', function () {
            U.confirmer('Supprimer la page « ' + p.titre + ' » ?', 'Ses blocs seront supprimés avec elle. Tu pourras annuler (⌘Z) tant que tu n’as pas quitté l’éditeur.', 'Supprimer', true).then(function (ok) { if (ok) N.page.supprimer(p.id); });
          })));
      liste.appendChild(li);
      /* l'accueil ne se masque pas : sans lui la racine du site n'existe plus */
      if (ouvertes[p.id]) liste.appendChild(h('li', { class: 'm-rangee-detail' }, form(PF.PAGE, 'page:' + p.id, { ignorer: p.adresse === '' ? ['masquee'] : null, adresse: { prefixe: '/', accueil: p.adresse === '', renommer: function (a) { N.page.renommerAdresse(p.id, a); } } })));
    });
    c.appendChild(liste);

    c.appendChild(titre('Menu du site'));
    var menu = h('ul', { class: 'm-rangees' });
    site.menu.forEach(function (m) {
      var cible = m.type === 'page' ? N.parId(site.pages, m.cible) : m.type === 'projet' ? N.parId(site.projets, m.cible) : null;
      var nom = h('input', { type: 'text', class: 'm-champ m-champ--nu', value: m.libelle || '', placeholder: cible ? cible.titre : (m.url || 'Libellé') });
      nom.addEventListener('input', function () { N.ecrire('menu:' + m.id + '.libelle', nom.value, { fusion: true }); });
      menu.appendChild(h('li', { class: 'm-rangee' }, h('span', { class: 'm-rangee-corps m-rangee-corps--champ' }, nom,
        h('span', { class: 'm-rangee-note', text: m.type === 'lien' ? m.url : (cible ? 'Vers « ' + cible.titre + ' »' : 'Cible supprimée') })),
        h('span', { class: 'm-rangee-actions' },
          U.bouton('haut', 'Avancer', function () { N.menu.deplacer(m.id, -1); }), U.bouton('bas', 'Reculer', function () { N.menu.deplacer(m.id, 1); }),
          U.bouton('corbeille', 'Retirer du menu', function () { N.menu.retirer(m.id); }))));
    });
    c.appendChild(menu);
    var ajout = h('select', { class: 'm-champ' }, h('option', { value: '', text: '+ Ajouter au menu…' }));
    site.pages.forEach(function (p) { if (p.adresse !== '' && !site.menu.some(function (m) { return m.type === 'page' && m.cible === p.id; })) ajout.appendChild(h('option', { value: 'page:' + p.id, text: 'La page « ' + p.titre + ' »' })); });
    ajout.appendChild(h('option', { value: 'lien', text: 'Un lien vers un autre site…' }));
    ajout.addEventListener('change', function () {
      var v = ajout.value; ajout.value = '';
      if (v === 'lien') U.demander('Lien du menu', 'Adresse du site', 'https://', 'Ajouter').then(function (u) {
        u = String(u || '').trim();
        if (!u || /^https?:\/{0,2}$/i.test(u)) return;                 // rien de saisi : pas d'entrée vide dans le menu
        N.menu.ajouter({ type: 'lien', url: u, libelle: u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '') });
      });
      else if (v) N.menu.ajouter({ type: 'page', cible: v.slice(5) });
    });
    c.appendChild(ajout);
  }

  function nouvellePage() {
    var nom = h('input', { type: 'text', class: 'm-champ', placeholder: 'Par exemple : Rendez-vous', autofocus: true });
    var modele = 'vide';
    var grille = h('div', { class: 'm-modeles' });
    Object.keys(N.page.modeles).forEach(function (k, i) {
      var m = N.page.modeles[k];
      grille.appendChild(h('button', { type: 'button', class: 'm-modele', 'aria-pressed': i === 0 ? 'true' : 'false', onclick: function (e) {
        modele = k; Array.prototype.forEach.call(grille.children, function (b) { b.setAttribute('aria-pressed', b === e.currentTarget ? 'true' : 'false'); });
      } }, h('strong', { text: m.nom }), h('span', { text: m.description })));
    });
    var auMenu = h('input', { type: 'checkbox', checked: true });
    U.dialogue({
      titre: 'Nouvelle page', large: true,
      corps: h('div', { class: 'm-formulaire' }, h('div', { class: 'm-ligne' }, h('label', { class: 'm-libelle', text: 'Nom de la page' }), nom),
        h('div', { class: 'm-ligne' }, h('span', { class: 'm-libelle', text: 'Point de départ' }), grille),
        h('label', { class: 'm-ligne m-ligne--en-ligne' }, h('span', { class: 'm-libelle', text: 'L’ajouter au menu' }), h('span', { class: 'm-bascule' }, auMenu, h('span', { class: 'm-bascule-piste' })))),
      boutons: [{ libelle: 'Annuler', valeur: null }, { libelle: 'Créer la page', style: 'premier', valeur: function () { return { nom: nom.value.trim(), modele: modele, menu: auMenu.checked }; } }]
    }).then(function (v) { if (v) { N.page.creer(v.nom, v.modele, v.menu); U.toast('Page créée.'); } });
  }

  /* ═══════════ PROJETS ═══════════ */
  function projets(c) {
    var site = N.etat.site, porteur = N.porteur();
    c.appendChild(h('button', { type: 'button', class: 'm-b m-b--premier m-b--large', html: U.icone('plus', 15) + ' Nouveau projet', onclick: function () {
      U.demander('Nouveau projet', 'Titre du projet', '', 'Créer le projet').then(function (t) { if (t !== null) { N.projet.creer(t); U.toast('Projet créé : remplis sa fiche, puis ajoute des blocs.'); } });
    } }));
    if (porteur.type === 'projet') {
      var j = porteur.objet;
      c.appendChild(titre('Fiche du projet ouvert'));
      c.appendChild(form(PF.PROJET, 'projet:' + j.id, { adresse: { prefixe: '/projets/', renommer: function (a) { N.projet.renommerAdresse(j.id, a); } } }));
    }
    c.appendChild(titre('Tous les projets'));
    var liste = h('ul', { class: 'm-rangees' });
    site.projets.forEach(function (j) {
      var ici = N.etat.chemin === 'projets/' + j.adresse;
      liste.appendChild(h('li', { class: 'm-rangee' + (ici ? ' m-rangee--ici' : '') },
        h('button', { type: 'button', class: 'm-rangee-corps m-rangee-corps--image', onclick: function () { N.aller('projets/' + j.adresse); } },
          F.vignette(j.couverture, 40),
          h('span', {}, h('span', { class: 'm-rangee-titre', text: j.titre }), h('span', { class: 'm-rangee-note', text: [j.annee, j.masque ? 'masqué' : (j.dossier ? '' : 'hors du dossier')].filter(Boolean).join(' — ') }))),
        h('span', { class: 'm-rangee-actions' },
          U.bouton('haut', 'Monter', function () { N.projet.deplacer(j.id, -1); }), U.bouton('bas', 'Descendre', function () { N.projet.deplacer(j.id, 1); }),
          U.bouton('double', 'Dupliquer', function () { N.projet.dupliquer(j.id); }),
          U.bouton('corbeille', 'Supprimer', function () {
            U.confirmer('Supprimer le projet « ' + j.titre + ' » ?', 'Sa page et ses blocs seront supprimés. Tu pourras annuler (⌘Z) tant que tu n’as pas quitté l’éditeur.', 'Supprimer', true).then(function (ok) { if (ok) N.projet.supprimer(j.id); });
          }))));
    });
    c.appendChild(liste);
    if (site.automatismes.tri !== 'manuel') c.appendChild(h('p', { class: 'm-aide', text: 'L’ordre affiché sur le site est automatique (onglet Mouvement → Ordre des projets).' }));
  }

  /* ═══════════ BLOCS ═══════════ */
  function apercuBloc(b) { return extrait(b.titre || b.texte || b.html || b.libelle || (b.images && b.images.length ? b.images.length + ' image(s)' : '') || (b.image && b.image.alt) || ''); }

  function blocs(c) {
    var porteur = N.porteur(), sel = N.etat.selection ? N.bloc.trouver(N.etat.selection) : null;
    if (porteur.dossier) {
      c.appendChild(h('p', { class: 'm-aide', text: 'Le dossier à imprimer se compose tout seul, à partir des pages et des projets : rien ne s’y modifie directement. Change un texte dans sa page ou dans son projet, il changera ici. Ce qui y figure se règle par « Dans le dossier à imprimer » : dans l’onglet Pages pour une page ; pour un projet, ouvre-le, puis décoche la case dans sa fiche (onglet Projets). La liste des projets signale ceux qui sont « hors du dossier ».' }));
      c.appendChild(h('button', { type: 'button', class: 'm-b m-b--large', text: 'Revenir à l’accueil', onclick: function () { N.aller(''); } }));
      return;
    }
    if (sel) {
      var b = sel.bloc, def = PF.BLOCS[b.type];
      c.appendChild(h('button', { type: 'button', class: 'm-retour', html: U.icone('retour', 15) + ' Tous les blocs de la page', onclick: function () { N.selectionner(null); } }));
      c.appendChild(h('div', { class: 'm-bloc-tete' }, h('span', { class: 'm-bloc-icone', html: def ? def.icone : '' }),
        h('div', {}, h('strong', { text: def ? def.nom : b.type }), h('p', { class: 'm-aide', text: def ? def.description : '' })),
        h('span', { class: 'm-rangee-actions' },
          U.bouton('haut', 'Monter', function () { N.bloc.deplacer(b.id, -1); }), U.bouton('bas', 'Descendre', function () { N.bloc.deplacer(b.id, 1); }),
          U.bouton('double', 'Dupliquer', function () { N.bloc.dupliquer(b.id); }), U.bouton('oeil', b.masque ? 'Montrer' : 'Masquer', function () { N.bloc.masquer(b.id); }),
          U.bouton('corbeille', 'Supprimer', function () { M.app.supprimerBloc(b.id); }))));
      if (b.masque) c.appendChild(h('p', { class: 'm-alerte', text: 'Ce bloc est masqué : il n’apparaît pas sur le site.' }));
      if (def) c.appendChild(form(def.champs, 'bloc:' + b.id));
      return;
    }
    c.appendChild(h('p', { class: 'm-aide', text: (porteur.type === 'projet' ? 'Projet « ' : 'Page « ') + porteur.objet.titre + ' ». Clique un bloc pour le régler ; dans la page, clique un texte pour l’écrire.' }));
    var liste = h('ul', { class: 'm-rangees' });
    porteur.objet.blocs.forEach(function (b) {
      var def = PF.BLOCS[b.type];
      liste.appendChild(h('li', { class: 'm-rangee' + (b.masque ? ' m-rangee--masquee' : '') },
        h('button', { type: 'button', class: 'm-rangee-corps m-rangee-corps--image', onclick: function () { N.selectionner(b.id); N.prevenir('selection', { montrer: true }); } },
          h('span', { class: 'm-bloc-icone', html: def ? def.icone : '' }),
          h('span', {}, h('span', { class: 'm-rangee-titre', text: def ? def.nom : b.type }), h('span', { class: 'm-rangee-note', text: apercuBloc(b) }))),
        h('span', { class: 'm-rangee-actions' },
          U.bouton('haut', 'Monter', function () { N.bloc.deplacer(b.id, -1); }), U.bouton('bas', 'Descendre', function () { N.bloc.deplacer(b.id, 1); }))));
    });
    c.appendChild(liste);
    c.appendChild(h('button', { type: 'button', class: 'm-b m-b--premier m-b--large', html: U.icone('plus', 15) + ' Ajouter un bloc', onclick: function () { M.app.choisirBloc(null); } }));
  }

  /* ═══════════ APPARENCE ═══════════ */
  function apparence(c) {
    var a = N.etat.site.apparence;
    c.appendChild(titre('Papier, encre, ton direct'));
    var nuancier = h('div', { class: 'm-nuancier' });
    PF.PAPIERS.forEach(function (p) {
      var choisi = p.papier === a.papier && p.encre === a.encre && p.ton === a.ton;
      nuancier.appendChild(h('button', { type: 'button', class: 'm-nuance', title: p.note, 'aria-pressed': choisi ? 'true' : 'false', onclick: function () {
        N.modifier('Palette : ' + p.nom, function (site) { site.apparence.papier = p.papier; site.apparence.encre = p.encre; site.apparence.ton = p.ton; });
      } }, h('span', { class: 'm-nuance-echantillon', style: 'background:' + p.papier + ';color:' + p.encre }, h('b', { text: 'Aa' }), h('i', { style: 'background:' + p.ton })), h('span', { class: 'm-nuance-nom', text: p.nom })));
    });
    c.appendChild(nuancier);
    var k = PF.contraste(a.papier, a.encre), kt = PF.contraste(a.papier, a.ton);
    c.appendChild(h('p', { class: k < 4.5 ? 'm-alerte' : 'm-aide', text: 'Contraste du texte : ' + k.toFixed(1).replace('.', ',') + ' : 1 — ' + (k >= 7 ? 'très lisible.' : k >= 4.5 ? 'lisible.' : 'insuffisant : il faut au moins 4,5 pour du texte courant.') + (kt < 3 ? ' Le ton direct se détache mal du papier (' + kt.toFixed(1).replace('.', ',') + ' : 1).' : '') }));
    c.appendChild(form(PF.APPARENCE, 'apparence'));

    c.appendChild(titre('Tes propres polices'));
    var liste = h('ul', { class: 'm-rangees' });
    (a.polices || []).forEach(function (p, i) {
      var role = h('select', { class: 'm-champ m-champ--court' }, h('option', { value: 'titre', text: 'Titres', selected: p.role === 'titre' }), h('option', { value: 'texte', text: 'Texte', selected: p.role === 'texte' }));
      role.addEventListener('change', function () { N.ecrire('apparence.polices.' + i + '.role', role.value); });
      liste.appendChild(h('li', { class: 'm-rangee' }, h('span', { class: 'm-rangee-corps' }, h('span', { class: 'm-rangee-titre', text: p.nom }), h('span', { class: 'm-rangee-note', text: p.fichier.split('/').pop() })),
        h('span', { class: 'm-rangee-actions' }, role, U.bouton('corbeille', 'Retirer', function () { N.liste.retirer('apparence.polices', i); }))));
    });
    c.appendChild(liste);
    c.appendChild(h('button', { type: 'button', class: 'm-b m-b--large', html: U.icone('plus', 15) + ' Importer une police', onclick: function () {
      U.choisirFichiers({ accepte: '.woff2,.woff,.otf,.ttf,font/*' }).then(function (l) {
        if (!l.length) return;
        var f = l[0], nom = f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ');
        N.media.ajouterBrut(f, 'medias/polices').then(function (chemin) {
          N.liste.inserer('apparence.polices', { nom: nom, fichier: chemin, role: 'titre' });
          U.toast('Police importée. Vérifie que sa licence autorise l’usage sur le web.');
        });
      });
    } }));
  }

  /* ═══════════ MOUVEMENT ═══════════ */
  function mouvement(c) {
    var site = N.etat.site;
    c.appendChild(titre('Automatisations'));
    c.appendChild(h('p', { class: 'm-aide', text: 'Chaque ligne se lit « quand… alors… ». Ajoute, règle, coupe.' }));
    var liste = h('div', { class: 'm-regles' });
    site.mouvement.forEach(function (r) {
      var def = PF.MOUVEMENT[r.quand]; if (!def) return;
      var A = 'regle:' + r.id;
      var actif = h('input', { type: 'checkbox', checked: !!r.actif });
      actif.addEventListener('change', function () { N.ecrire(A + '.actif', actif.checked); });
      var alors = h('select', { class: 'm-champ' });
      Object.keys(def.effets).forEach(function (k) { alors.appendChild(h('option', { value: k, text: def.effets[k].nom, selected: r.alors === k })); });
      alors.addEventListener('change', function () { N.ecrire(A + '.alors', alors.value); });
      var cible = null;
      if (def.cibles) {
        cible = h('select', { class: 'm-champ' });
        def.cibles.forEach(function (o) { cible.appendChild(h('option', { value: o[0], text: 'Sur ' + o[1], selected: r.cible === o[0] })); });
        cible.addEventListener('change', function () { N.ecrire(A + '.cible', cible.value); });
      }
      var vitesse = h('input', { type: 'range', min: 0.5, max: 2, step: 0.25, value: r.vitesse || 1, 'aria-label': 'Vitesse' });
      vitesse.addEventListener('input', function () { N.ecrire(A + '.vitesse', Number(vitesse.value), { fusion: true }); });
      var effet = def.effets[r.alors];
      liste.appendChild(h('div', { class: 'm-regle' + (r.actif ? '' : ' m-regle--coupee') },
        h('div', { class: 'm-regle-tete' }, h('label', { class: 'm-bascule', title: r.actif ? 'Couper' : 'Remettre' }, actif, h('span', { class: 'm-bascule-piste' })),
          h('span', { class: 'm-regle-quand', text: def.nom }), U.bouton('corbeille', 'Retirer cette automatisation', function () { N.regle.retirer(r.id); })),
        h('div', { class: 'm-regle-corps' }, h('span', { class: 'm-regle-alors', text: 'alors' }), alors, cible),
        effet ? h('p', { class: 'm-aide', text: effet.description }) : null,
        h('label', { class: 'm-regle-vitesse' }, h('span', { text: 'Lent' }), vitesse, h('span', { text: 'Vif' })),
        r.quand === 'ouverture' ? h('button', { type: 'button', class: 'm-b m-b--petit', html: U.icone('jouer', 13) + ' Rejouer', onclick: function () { M.app.rejouerOuverture(); } }) : null));
    });
    c.appendChild(liste);
    var ajout = h('select', { class: 'm-champ' }, h('option', { value: '', text: '+ Ajouter une automatisation…' }));
    Object.keys(PF.MOUVEMENT).forEach(function (k) { ajout.appendChild(h('option', { value: k, text: PF.MOUVEMENT[k].nom })); });
    ajout.addEventListener('change', function () { if (ajout.value) { N.regle.ajouter(ajout.value); U.toast('Automatisation ajoutée.'); } ajout.value = ''; });
    c.appendChild(ajout);

    c.appendChild(titre('Ce que le site fait tout seul'));
    c.appendChild(form(PF.AUTOMATISMES, 'automatismes'));
  }

  /* ═══════════ MÉDIAS ═══════════ */
  function medias(c) {
    var cites = N.mediasCites().filter(function (m) { return /\.(webp|jpe?g|png|gif|svg|avif)$/i.test(m) && !/-m\.[a-z]+$/.test(m); });
    var attente = Object.keys(N.etat.medias);
    c.appendChild(h('p', { class: 'm-aide', text: cites.length + ' image(s) dans le site' + (attente.length ? ', dont ' + attente.filter(function (a) { return cites.indexOf(a) >= 0; }).length + ' en attente de publication' : '') + '. Pour en ajouter : dépose-les sur une image ou une galerie, dans la page.' }));
    var grille = h('div', { class: 'm-mediatheque' });
    cites.forEach(function (m) {
      grille.appendChild(h('figure', { class: 'm-media' + (N.etat.medias[m] ? ' m-media--attente' : ''), title: m },
        h('img', { src: N.media.url(m.replace(/\.([a-z]+)$/i, '-m.$1')), alt: '', loading: 'lazy', onerror: function (e) { if (!e.target.dataset.repli) { e.target.dataset.repli = 1; e.target.src = N.media.url(m); } } }),
        h('figcaption', { text: m.split('/').pop() })));
    });
    c.appendChild(grille);
    var orphelins = attente.filter(function (a) { return cites.indexOf(a) < 0 && cites.indexOf(a.replace(/-m\.([a-z]+)$/i, '.$1')) < 0; });
    if (orphelins.length) c.appendChild(h('p', { class: 'm-aide', text: orphelins.length + ' fichier(s) importé(s) ne sont plus utilisés : ils ne seront pas publiés.' }));
  }

  /* ═══════════ RÉGLAGES ═══════════ */
  function reglages(c) {
    var P = M.publication, cfg = P.config(), relie = P.relier();
    c.appendChild(titre('Publication'));
    c.appendChild(h('p', { class: relie ? 'm-aide' : 'm-alerte', text: relie ? 'Relié à GitHub : ' + cfg.depot + ', branche ' + cfg.branche + '.' : 'Mode brouillon : tes modifications restent dans ce navigateur. Pour publier, relie Marbre à GitHub.' }));
    c.appendChild(h('div', { class: 'm-boutons' },
      h('button', { type: 'button', class: 'm-b' + (relie ? '' : ' m-b--premier'), text: relie ? 'Changer le jeton' : 'Relier à GitHub', onclick: function () { P.connexion().then(M.app.repeindre); } }),
      h('button', { type: 'button', class: 'm-b', text: 'Versions publiées', onclick: P.versions }),
      h('button', { type: 'button', class: 'm-b', text: 'Exporter le contenu', onclick: P.exporter }),
      h('button', { type: 'button', class: 'm-b', text: 'Importer un contenu', onclick: P.importer })));
    c.appendChild(h('details', { class: 'm-replie' }, h('summary', { text: 'Où le site est publié' }),
      form([{ cle: 'publication.depot', type: 'texte', libelle: 'Dépôt GitHub', aide: 'Sous la forme Propriétaire/nom.' }, { cle: 'publication.branche', type: 'texte', libelle: 'Branche' }, { cle: 'publication.dossier', type: 'texte', libelle: 'Dossier du site dans le dépôt', aide: 'Vide si le site est à la racine.' }], '')));
    c.appendChild(form(PF.SITE, ''));
    c.appendChild(h('button', { type: 'button', class: 'm-b m-b--large', text: 'Voir le dossier à imprimer', onclick: function () {
      if (!PF.trouver(N.etat.site, 'dossier')) { U.toast('Le dossier à imprimer est coupé : onglet Mouvement, « Dossier à imprimer ».', 'erreur'); return; }
      N.aller('dossier');
    } }));

    c.appendChild(titre('À propos de Marbre'));
    c.appendChild(h('p', { class: 'm-aide', text: 'Marbre ' + P.version + ', version bêta. Un éditeur de portfolio : textes en place, blocs, pages, apparence, automatisations, publication. Une option te manque ?' }));
    c.appendChild(h('button', { type: 'button', class: 'm-b', text: 'Proposer une option', onclick: proposer }));
  }

  function proposer() {
    var t = h('textarea', { class: 'm-champ', rows: 5, placeholder: 'Par exemple : un bloc « avant / après » pour comparer deux versions d’une maquette.', autofocus: true });
    U.dialogue({
      titre: 'Proposer une option', large: true,
      corps: h('div', { class: 'm-formulaire' }, h('p', { class: 'm-dialogue-texte', text: 'Décris ce qu’il te faudrait. La demande est copiée, prête à être envoyée à la personne qui développe Marbre : une option s’ajoute dans le moteur du site, et son réglage apparaît ici.' }), t),
      boutons: [{ libelle: 'Annuler', valeur: null }, { libelle: 'Copier la demande', style: 'premier', valeur: function () { return t.value.trim(); } }]
    }).then(function (v) {
      if (!v) return;
      var texte = 'Demande d’option pour Marbre ' + M.publication.version + ' (portfolio de ' + N.etat.site.site.titre + ')\n\n' + v + '\n\nPage ouverte : /' + N.etat.chemin + '\nBlocs disponibles : ' + Object.keys(PF.BLOCS).join(', ') + '.';
      var fini = function () { U.toast('Demande copiée : colle-la dans un message.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texte).then(fini, function () { U.dialogue({ titre: 'Ta demande', corps: h('textarea', { class: 'm-champ', rows: 10 }, texte) }); });
      else U.dialogue({ titre: 'Ta demande', corps: h('textarea', { class: 'm-champ', rows: 10 }, texte) });
    });
  }

  /* la bibliothèque de blocs */
  function bibliotheque(apresId) {
    var porteur = N.porteur();
    var corps = h('div', { class: 'm-bibliotheque' }), groupes = {};
    Object.keys(PF.BLOCS).forEach(function (t) { var d = PF.BLOCS[t]; (groupes[d.groupe] = groupes[d.groupe] || []).push(t); });
    return new Promise(function (resoudre) {
      var ferme = null;
      Object.keys(groupes).forEach(function (g) {
        corps.appendChild(h('h3', { class: 'm-section', text: g }));
        var grille = h('div', { class: 'm-blocs' });
        groupes[g].forEach(function (t) {
          var d = PF.BLOCS[t];
          grille.appendChild(h('button', { type: 'button', class: 'm-bloc-choix', onclick: function () {
            var id = N.bloc.ajouter({ type: porteur.type, id: porteur.objet.id }, t, apresId);
            if (ferme) ferme(id);
          } }, h('span', { class: 'm-bloc-icone', html: d.icone }), h('strong', { text: d.nom }), h('span', { text: d.description })));
        });
        corps.appendChild(grille);
      });
      U.dialogue({ titre: 'Ajouter un bloc', corps: corps, large: true, boutons: [{ libelle: 'Annuler', valeur: null }], pret: function (d, fermer) { ferme = fermer; } }).then(function (id) {
        if (id) { M.app.ouvrir('blocs'); N.prevenir('selection', { montrer: true }); }
        resoudre(id);
      });
    });
  }

  var LISTE = [
    { cle: 'pages', nom: 'Pages', peindre: pages }, { cle: 'projets', nom: 'Projets', peindre: projets }, { cle: 'blocs', nom: 'Blocs', peindre: blocs },
    { cle: 'apparence', nom: 'Apparence', peindre: apparence }, { cle: 'mouvement', nom: 'Mouvement', peindre: mouvement },
    { cle: 'medias', nom: 'Médias', peindre: medias }, { cle: 'reglages', nom: 'Réglages', peindre: reglages }
  ];

  M.panneaux = {
    liste: LISTE,
    peindre: function (cle, conteneur) {
      formulaires = [];
      U.vider(conteneur);
      var p = LISTE.filter(function (x) { return x.cle === cle; })[0];
      if (p && N.etat.site) p.peindre(conteneur);
    },
    actualiser: function () { formulaires.forEach(function (f) { f.actualiser(); }); },
    bibliotheque: bibliotheque
  };
})(window);
