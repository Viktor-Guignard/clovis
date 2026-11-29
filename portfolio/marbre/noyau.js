/* Marbre — le noyau.
   L'état de l'éditeur et toutes les opérations sur le contenu. Rien ici ne
   touche à l'écran : les panneaux et l'aperçu écoutent, et se redessinent.

   Une seule porte d'entrée pour changer quoi que ce soit : modifier(). C'est
   elle qui garde l'historique (annuler / rétablir), remet le contenu d'aplomb,
   sauve le brouillon et prévient les écouteurs. */
(function (global) {
  'use strict';
  var PF = global.PF;
  var etat = {
    site: null,            // le contenu en cours d'édition
    chemin: '',            // la page affichée dans l'aperçu
    selection: null,       // id du bloc sélectionné, ou null
    base: { commit: '', contenu: '' },   // ce qui est en ligne : le commit, et le texte de contenu.js
    reference: '',         // le contenu en ligne, normalisé, pour savoir si l'on a des modifications
    modifications: 0,      // depuis la dernière publication
    medias: {},            // chemin → { octets, type, url } : fichiers pas encore publiés
    brouillonGarde: true,  // faux si le dernier enregistrement du brouillon a échoué
    imports: 0,            // images en cours d'import
    cle: 'defaut'          // identifie ce site dans le brouillon
  };
  var ecouteurs = [], passe = [], futur = [], LIMITE = 100;
  var enLigneDepuisPeu = {};   // chemin → URL locale des fichiers publiés pendant cette session
  var derniereFusion = { cle: '', quand: 0 };
  var minuteur = null;

  function prevenir(evenement, detail) { ecouteurs.slice().forEach(function (f) { try { f(evenement, detail || {}); } catch (e) { console.error(e); } }); }
  function figer() { return JSON.stringify(etat.site); }
  function sale() { return !!etat.site && figer() !== etat.reference; }

  /* Le brouillon part dans le navigateur. Si l'écriture échoue (base fermée, disque plein), etat.brouillonGarde passe à
     false : l'éditeur le dit (app.js) et l'on réessaie un peu plus tard, quelques fois. */
  var rates = 0;
  function enregistrerBrouillon() {
    if (!global.Marbre.brouillon) return Promise.resolve();
    var p = sale()
      ? global.Marbre.brouillon.ecrire(etat.cle, { site: etat.site, base: etat.base, modifications: etat.modifications, date: new Date().toISOString() })
      : global.Marbre.brouillon.effacer(etat.cle);
    return p.then(function () { rates = 0; etat.brouillonGarde = true; prevenir('statut', { brouillon: true }); }, function () {
      etat.brouillonGarde = false; prevenir('statut', { brouillon: false });
      if (++rates <= 3) setTimeout(function () { if (!minuteur) sauverBrouillon(); }, 4000);
    });
  }
  function sauverBrouillon() {
    clearTimeout(minuteur);
    minuteur = setTimeout(function () { minuteur = null; enregistrerBrouillon(); }, 450);
  }
  /* sans attendre la fin de la frappe : l'onglet passe à l'arrière-plan, ou se ferme */
  function sauverMaintenant() {
    if (!minuteur) return Promise.resolve();
    clearTimeout(minuteur); minuteur = null;
    return enregistrerBrouillon();
  }

  /* ───────── adresses de champ ───────── */

  function tousLesBlocs(site, fn) {
    var i, k;
    for (i = 0; i < site.pages.length; i++) for (k = 0; k < site.pages[i].blocs.length; k++) if (fn(site.pages[i].blocs[k], { type: 'page', objet: site.pages[i] }, k) === false) return;
    for (i = 0; i < site.projets.length; i++) for (k = 0; k < site.projets[i].blocs.length; k++) if (fn(site.projets[i].blocs[k], { type: 'projet', objet: site.projets[i] }, k) === false) return;
  }
  function trouverBloc(id, site) {
    var r = null;
    tousLesBlocs(site || etat.site, function (b, porteur, index) { if (b.id === id) { r = { bloc: b, porteur: porteur, index: index }; return false; } });
    return r;
  }
  function parId(liste, id) { for (var i = 0; i < liste.length; i++) if (liste[i].id === id) return liste[i]; return null; }

  /* « bloc:b_12.images.2.legende » → { objet, cle } : le parent et la dernière clé */
  function resoudre(adresse, site, creer) {
    site = site || etat.site;
    var m = /^(bloc|projet|page|regle|menu):([^.]+)(?:\.(.*))?$/.exec(adresse);
    var racine = site, reste = adresse;
    if (m) {
      if (m[1] === 'bloc') { var t = trouverBloc(m[2], site); racine = t ? t.bloc : null; }
      else if (m[1] === 'projet') racine = parId(site.projets, m[2]);
      else if (m[1] === 'page') racine = parId(site.pages, m[2]);
      else if (m[1] === 'regle') racine = parId(site.mouvement, m[2]);
      else racine = parId(site.menu, m[2]);
      reste = m[3] || '';
    }
    if (!racine) return null;
    var parties = reste ? reste.split('.') : [];
    if (!parties.length) return { objet: null, cle: null, valeur: racine };
    var o = racine;
    for (var i = 0; i < parties.length - 1; i++) {
      var k = /^\d+$/.test(parties[i]) ? Number(parties[i]) : parties[i];
      if (o[k] === undefined || o[k] === null) {
        if (!creer) return null;
        o[k] = /^\d+$/.test(parties[i + 1]) ? [] : {};
      }
      o = o[k];
      if (typeof o !== 'object') return null;
    }
    var d = parties[parties.length - 1];
    return { objet: o, cle: /^\d+$/.test(d) ? Number(d) : d };
  }
  function lire(adresse) {
    var r = resoudre(adresse);
    if (!r) return undefined;
    return r.objet === null ? r.valeur : r.objet[r.cle];
  }

  /* ───────── modifier, annuler, rétablir ───────── */

  /* fn(site) change le contenu en place. options : { fusion: 'clé', structure: bool, source: 'apercu' } */
  function modifier(etiquette, fn, options) {
    options = options || {};
    var avant = figer();
    fn(etat.site);
    PF.normaliser(etat.site);
    var apres = figer();
    if (apres === avant) return false;
    var maintenant = Date.now();
    var fusionne = options.fusion && derniereFusion.cle === options.fusion && maintenant - derniereFusion.quand < 1500 && passe.length;
    if (!fusionne) { passe.push(avant); if (passe.length > LIMITE) passe.shift(); etat.modifications++; }
    derniereFusion = { cle: options.fusion || '', quand: maintenant };
    futur = [];
    sauverBrouillon();
    prevenir('site', { etiquette: etiquette, structure: options.structure !== false, source: options.source || '', adresse: options.adresse || '' });
    return true;
  }

  function ecrire(adresse, valeur, options) {
    options = options || {};
    return modifier(options.etiquette || 'Modification', function (site) {
      var r = resoudre(adresse, site, true);
      if (!r || r.objet === null) return;
      r.objet[r.cle] = valeur;
      /* un texte retravaillé à la main sort de la liste « à relire » */
      if (site.meta && Array.isArray(site.meta.relire)) {
        var i = site.meta.relire.indexOf(adresse);
        if (i >= 0) site.meta.relire.splice(i, 1);
      }
    }, { fusion: options.fusion ? adresse : '', structure: options.structure, source: options.source, adresse: adresse });
  }

  function restaurer(texte) {
    etat.site = PF.normaliser(JSON.parse(texte));
    if (etat.selection && !trouverBloc(etat.selection)) etat.selection = null;
    derniereFusion = { cle: '', quand: 0 };
    sauverBrouillon();
    /* La page affichée n'existe peut-être plus (on vient d'annuler sa création, ou un changement d'adresse) : on revient
       à l'accueil, plutôt que de rester sur une « page blanche » pendant que le panneau montre les blocs d'une autre. */
    var perdu = !PF.trouver(etat.site, etat.chemin, { masques: true });
    if (perdu) etat.chemin = '';
    prevenir('site', { etiquette: 'Historique', structure: true, source: 'historique' });
    if (perdu) prevenir('chemin', {});
    prevenir('selection', {});
  }
  function annuler() { if (!passe.length) return false; futur.push(figer()); restaurer(passe.pop()); etat.modifications = Math.max(0, etat.modifications - 1); return true; }
  function retablir() { if (!futur.length) return false; passe.push(figer()); restaurer(futur.pop()); etat.modifications++; return true; }

  /* ───────── chargement ───────── */

  /* site : le contenu à éditer ; base : { commit, contenu } ce qui est en ligne ; brouillon : true si `site` vient du brouillon */
  function charger(site, base, options) {
    options = options || {};
    etat.site = PF.normaliser(JSON.parse(JSON.stringify(site)));
    etat.base = base || { commit: '', contenu: '' };
    var enLigne = base && base.contenu ? global.Marbre.depot.lireContenu(base.contenu) : null;
    etat.reference = enLigne ? JSON.stringify(PF.normaliser(enLigne)) : (options.brouillon ? '' : figer());
    etat.modifications = options.modifications || 0;
    passe = []; futur = []; etat.selection = null;
    prevenir('site', { etiquette: 'Chargement', structure: true, source: 'chargement' });
    prevenir('statut', {});
  }

  /* Après une publication réussie. envoyes : les fichiers qui sont réellement partis ; reference : le contenu publié
     (s'il diffère de ce qui est à l'écran, c'est que le contenu a bougé pendant l'envoi : il reste « à publier »). */
  function publie(commit, contenu, envoyes, reference) {
    etat.base = { commit: commit, contenu: contenu };
    etat.reference = reference || figer();
    etat.modifications = sale() ? Math.max(1, etat.modifications) : 0;
    /* Les fichiers sont publiés, mais GitHub met une minute à les servir : l'aperçu garde leur copie locale jusqu'à la
       fermeture de l'éditeur. Seuls ceux qui sont PARTIS quittent la file d'attente : une image importée puis remplacée
       avant de publier n'a pas été envoyée, et ⌘Z peut la rappeler dans le contenu — il lui faudra son fichier. */
    (envoyes || Object.keys(etat.medias)).forEach(function (c) {
      if (!etat.medias[c]) return;
      enLigneDepuisPeu[c] = etat.medias[c].url; global.Marbre.brouillon.media.retirer(etat.cle, c);
      delete etat.medias[c];
    });
    sauverBrouillon();
    prevenir('medias', {}); prevenir('statut', {});
  }

  /* ───────── navigation et sélection ───────── */

  function aller(chemin) {
    chemin = PF.nettoyerChemin(chemin);
    /* masqués compris : une page ou un projet masqué doit pouvoir s'ouvrir ici, ne serait-ce que pour le démasquer */
    if (!PF.trouver(etat.site, chemin, { masques: true })) chemin = '';
    if (chemin === etat.chemin) return;
    etat.chemin = chemin; etat.selection = null;
    prevenir('chemin', {}); prevenir('selection', {});
  }
  /* la page ou le projet affiché : { type, objet } */
  function porteur() {
    var r = PF.trouver(etat.site, etat.chemin, { masques: true });
    if (!r) return { type: 'page', objet: etat.site.pages[0] };
    if (r.type === 'projet') return { type: 'projet', objet: parId(etat.site.projets, r.id) };
    /* le dossier à imprimer n'est ni une page ni un projet : rien ne s'y édite */
    return { type: 'page', objet: parId(etat.site.pages, r.id) || etat.site.pages[0], dossier: r.type === 'dossier' };
  }
  function selectionner(id) {
    id = id && trouverBloc(id) ? id : null;
    if (id === etat.selection) return;
    etat.selection = id;
    prevenir('selection', {});
  }
  function cheminDe(type, objet) { return type === 'projet' ? 'projets/' + objet.adresse : objet.adresse; }

  /* ───────── opérations ───────── */

  function nouveauxIds(o) {            // pour une copie : aucun identifiant en double
    if (Array.isArray(o)) o.forEach(nouveauxIds);
    else if (o && typeof o === 'object') {
      if (typeof o.id === 'string' && /^[a-z]_/.test(o.id)) o.id = PF.identifiant(o.id.charAt(0));
      Object.keys(o).forEach(function (k) { nouveauxIds(o[k]); });
    }
    return o;
  }
  function copie(o) { return JSON.parse(JSON.stringify(o)); }
  function blocsDe(site, ref) {
    var p = ref.type === 'projet' ? parId(site.projets, ref.id) : parId(site.pages, ref.id);
    return p ? p.blocs : null;
  }

  var bloc = {
    trouver: trouverBloc,
    /* ref : { type: 'page'|'projet', id } ; apresId : insère après ce bloc (sinon à la fin) */
    ajouter: function (ref, type, apresId, valeurs) {
      var def = PF.BLOCS[type];
      if (!def) return null;
      var nouveau = Object.assign({ id: PF.identifiant('b'), type: type }, def.defaut(), valeurs || {});
      var fait = modifier('Bloc ajouté : ' + def.nom, function (site) {
        var liste = blocsDe(site, ref);
        if (!liste) return;
        var i = apresId ? liste.findIndex(function (b) { return b.id === apresId; }) : -1;
        liste.splice(i >= 0 ? i + 1 : liste.length, 0, nouveau);
      });
      if (fait) { etat.selection = nouveau.id; prevenir('selection', { nouveau: true }); }
      return fait ? nouveau.id : null;
    },
    dupliquer: function (id) {
      var t = trouverBloc(id); if (!t) return null;
      var double = nouveauxIds(copie(t.bloc));
      modifier('Bloc dupliqué', function (site) { var x = trouverBloc(id, site); x.porteur.objet.blocs.splice(x.index + 1, 0, double); });
      etat.selection = double.id; prevenir('selection', {});
      return double.id;
    },
    supprimer: function (id) {
      if (!trouverBloc(id)) return false;
      if (etat.selection === id) { etat.selection = null; }
      var fait = modifier('Bloc supprimé', function (site) { var x = trouverBloc(id, site); x.porteur.objet.blocs.splice(x.index, 1); });
      prevenir('selection', {});
      return fait;
    },
    /* sens : -1 (monter), +1 (descendre) ; ou { vers: index } */
    deplacer: function (id, sens) {
      return modifier('Bloc déplacé', function (site) {
        var x = trouverBloc(id, site); if (!x) return;
        var liste = x.porteur.objet.blocs;
        var vers = typeof sens === 'object' ? sens.vers : x.index + sens;
        vers = Math.max(0, Math.min(liste.length - 1, vers));
        if (vers === x.index) return;
        liste.splice(vers, 0, liste.splice(x.index, 1)[0]);
      });
    },
    masquer: function (id) {
      return modifier('Bloc masqué ou montré', function (site) { var x = trouverBloc(id, site); if (x) x.bloc.masque = !x.bloc.masque; });
    }
  };

  var MODELES = {
    vide: { nom: 'Page vide', description: 'Un titre, et tout reste à faire.', blocs: function (t) { return [{ type: 'titre', titre: t }]; } },
    texte: { nom: 'Page de texte', description: 'Un titre et un texte long.', blocs: function (t) { return [{ type: 'titre', titre: t }, { type: 'texte' }]; } },
    galerie: { nom: 'Page d’images', description: 'Un titre et une galerie.', blocs: function (t) { return [{ type: 'titre', titre: t }, { type: 'galerie' }]; } },
    apropos: { nom: 'À propos', description: 'Présentation, parcours, outils, contact.', blocs: function (t) { return [{ type: 'titre', titre: t }, { type: 'texte', corps: 'chapo' }, { type: 'parcours' }, { type: 'liste', titre: 'Outils' }, { type: 'contact' }]; } },
    contact: { nom: 'Contact', description: 'Un titre et les coordonnées.', blocs: function (t) { return [{ type: 'contact', titre: t }]; } },
    projets: { nom: 'Index de projets', description: 'Un titre et la grille des projets.', blocs: function (t) { return [{ type: 'titre', titre: t }, { type: 'projets', variante: 'grille', titre: '' }]; } }
  };
  function blocsDepuis(liste) {
    return liste.map(function (b) { return Object.assign({ id: PF.identifiant('b') }, PF.BLOCS[b.type].defaut(), b); });
  }
  function adresseLibre(souhaitee, liste, saufId) {
    var a = PF.adresseDepuis(souhaitee) || 'page', base = a, n = 2;
    var prise = function (x) { return PF.ADRESSES_RESERVEES.indexOf(x) >= 0 || liste.some(function (o) { return o.id !== saufId && o.adresse === x; }); };
    while (prise(a)) a = base + '-' + (n++);
    return a;
  }

  var page = {
    modeles: MODELES,
    creer: function (titre, modele, auMenu) {
      titre = String(titre || '').trim() || 'Nouvelle page';
      var m = MODELES[modele] || MODELES.vide, id = PF.identifiant('p');
      modifier('Page créée : ' + titre, function (site) {
        site.pages.push({ id: id, titre: titre, adresse: adresseLibre(titre, site.pages), description: '', masquee: false, blocs: blocsDepuis(m.blocs(titre)) });
        if (auMenu !== false) site.menu.push({ id: PF.identifiant('m'), type: 'page', cible: id, libelle: '' });
      });
      var p = parId(etat.site.pages, id);
      if (p) aller(p.adresse);
      return id;
    },
    dupliquer: function (id) {
      var p = parId(etat.site.pages, id); if (!p) return null;
      var c = nouveauxIds(copie(p));
      c.titre = p.titre + ' (copie)';
      modifier('Page dupliquée', function (site) { c.adresse = adresseLibre(c.titre, site.pages); site.pages.push(c); });
      aller(parId(etat.site.pages, c.id).adresse);
      return c.id;
    },
    supprimer: function (id) {
      var p = parId(etat.site.pages, id);
      if (!p || p.adresse === '') return false;         // l'accueil ne se supprime pas
      var ici = etat.chemin === p.adresse;
      var fait = modifier('Page supprimée : ' + p.titre, function (site) {
        site.pages = site.pages.filter(function (x) { return x.id !== id; });
        site.menu = site.menu.filter(function (m) { return !(m.type === 'page' && m.cible === id); });
      });
      if (fait && ici) { etat.chemin = '\u0000'; aller(''); }
      return fait;
    },
    renommerAdresse: function (id, souhaitee) {
      var p = parId(etat.site.pages, id); if (!p || p.adresse === '') return false;
      var ici = etat.chemin === p.adresse;
      var fait = modifier('Adresse de page changée', function (site) { var x = parId(site.pages, id); x.adresse = adresseLibre(souhaitee, site.pages, id); });
      if (fait && ici) { etat.chemin = parId(etat.site.pages, id).adresse; prevenir('chemin', {}); }
      return fait;
    }
  };

  var projet = {
    creer: function (titre) {
      titre = String(titre || '').trim() || 'Nouveau projet';
      var id = PF.identifiant('j');
      modifier('Projet créé : ' + titre, function (site) {
        site.projets.push({
          id: id, titre: titre, adresse: adresseLibre(titre, site.projets), sousTitre: '', annee: String(new Date().getFullYear()), categories: [], cadre: '',
          resume: '', couverture: null, fiche: [{ libelle: 'Format', valeur: '' }, { libelle: 'Pagination', valeur: '' }, { libelle: 'Logiciel', valeur: '' }],
          blocs: blocsDepuis([{ type: 'texte' }, { type: 'galerie' }]), masque: false, vedette: false
        });
      });
      var j = parId(etat.site.projets, id);
      if (j) aller('projets/' + j.adresse);
      return id;
    },
    dupliquer: function (id) {
      var j = parId(etat.site.projets, id); if (!j) return null;
      var c = nouveauxIds(copie(j));
      c.titre = j.titre + ' (copie)';
      modifier('Projet dupliqué', function (site) {
        c.adresse = adresseLibre(c.titre, site.projets);
        site.projets.splice(site.projets.findIndex(function (x) { return x.id === id; }) + 1, 0, c);
      });
      aller('projets/' + parId(etat.site.projets, c.id).adresse);
      return c.id;
    },
    supprimer: function (id) {
      var j = parId(etat.site.projets, id); if (!j) return false;
      var ici = etat.chemin === 'projets/' + j.adresse;
      var fait = modifier('Projet supprimé : ' + j.titre, function (site) {
        site.projets = site.projets.filter(function (x) { return x.id !== id; });
        site.menu = site.menu.filter(function (m) { return !(m.type === 'projet' && m.cible === id); });
      });
      if (fait && ici) { etat.chemin = '\u0000'; aller(''); }
      return fait;
    },
    deplacer: function (id, sens) {
      return modifier('Ordre des projets', function (site) {
        var i = site.projets.findIndex(function (x) { return x.id === id; }); if (i < 0) return;
        var vers = Math.max(0, Math.min(site.projets.length - 1, typeof sens === 'object' ? sens.vers : i + sens));
        site.projets.splice(vers, 0, site.projets.splice(i, 1)[0]);
      });
    },
    renommerAdresse: function (id, souhaitee) {
      var j = parId(etat.site.projets, id); if (!j) return false;
      var ici = etat.chemin === 'projets/' + j.adresse;
      var fait = modifier('Adresse de projet changée', function (site) { var x = parId(site.projets, id); x.adresse = adresseLibre(souhaitee, site.projets, id); });
      if (fait && ici) { etat.chemin = 'projets/' + parId(etat.site.projets, id).adresse; prevenir('chemin', {}); }
      return fait;
    }
  };

  /* listes : fiche technique, étapes, images, mots… adressées comme n'importe quel champ */
  var liste = {
    inserer: function (adresse, valeur, index) {
      return modifier('Élément ajouté', function (site) {
        var r = resoudre(adresse, site, true); if (!r) return;
        if (!Array.isArray(r.objet[r.cle])) r.objet[r.cle] = [];
        var l = r.objet[r.cle];
        l.splice(index === undefined ? l.length : index, 0, valeur);
      }, { adresse: adresse });
    },
    retirer: function (adresse, index) {
      return modifier('Élément retiré', function (site) {
        var r = resoudre(adresse, site); if (!r || !Array.isArray(r.objet[r.cle])) return;
        r.objet[r.cle].splice(index, 1);
      }, { adresse: adresse });
    },
    deplacer: function (adresse, de, vers) {
      return modifier('Ordre changé', function (site) {
        var r = resoudre(adresse, site); if (!r || !Array.isArray(r.objet[r.cle])) return;
        var l = r.objet[r.cle];
        vers = Math.max(0, Math.min(l.length - 1, vers));
        if (de === vers || de < 0 || de >= l.length) return;
        l.splice(vers, 0, l.splice(de, 1)[0]);
      }, { adresse: adresse });
    }
  };

  var regle = {
    ajouter: function (quand) {
      var d = PF.MOUVEMENT[quand]; if (!d) return null;
      var id = PF.identifiant('a');
      modifier('Automatisation ajoutée', function (site) {
        site.mouvement.push({ id: id, actif: true, quand: quand, alors: Object.keys(d.effets)[0], vitesse: 1, cible: d.cibles ? d.cibles[0][0] : '' });
      });
      return id;
    },
    retirer: function (id) { return modifier('Automatisation retirée', function (site) { site.mouvement = site.mouvement.filter(function (r) { return r.id !== id; }); }); }
  };

  var menu = {
    ajouter: function (entree) { return modifier('Menu : entrée ajoutée', function (site) { site.menu.push(Object.assign({ id: PF.identifiant('m'), type: 'page', cible: '', libelle: '', url: '' }, entree)); }); },
    retirer: function (id) { return modifier('Menu : entrée retirée', function (site) { site.menu = site.menu.filter(function (m) { return m.id !== id; }); }); },
    deplacer: function (id, sens) {
      return modifier('Menu : ordre changé', function (site) {
        var i = site.menu.findIndex(function (m) { return m.id === id; }); if (i < 0) return;
        var vers = Math.max(0, Math.min(site.menu.length - 1, i + sens));
        site.menu.splice(vers, 0, site.menu.splice(i, 1)[0]);
      });
    }
  };

  /* ───────── médias en attente de publication ───────── */

  function poserMedia(f) {
    if (etat.medias[f.chemin]) { try { URL.revokeObjectURL(etat.medias[f.chemin].url); } catch (e) { } }
    etat.medias[f.chemin] = { octets: f.octets, type: f.type, url: URL.createObjectURL(new Blob([f.octets], { type: f.type })) };
  }
  var media = {
    /* une image : réduite, doublée d'une vignette → objet Image prêt à ranger dans le contenu */
    ajouter: function (fichier) {
      etat.imports++;                                   // tant qu'un import est en cours, on ne publie pas
      var fini = function () { etat.imports = Math.max(0, etat.imports - 1); };
      return global.Marbre.images.preparer(fichier).then(function (r) {
        return Promise.all(r.fichiers.map(function (f) { poserMedia(f); return global.Marbre.brouillon.media.mettre(etat.cle, f.chemin, f.octets, f.type); }))
          .then(function () { prevenir('medias', {}); return r.image; });
      }).then(function (image) { fini(); return image; }, function (e) { fini(); throw e; });
    },
    /* un fichier tel quel (PDF, police) → son chemin */
    ajouterBrut: function (fichier, dossier) {
      return global.Marbre.images.brut(fichier, dossier).then(function (f) {
        poserMedia(f);
        return global.Marbre.brouillon.media.mettre(etat.cle, f.chemin, f.octets, f.type).then(function () { prevenir('medias', {}); return f.chemin; });
      });
    },
    /* au démarrage : on retrouve les fichiers en attente */
    restaurer: function () {
      return global.Marbre.brouillon.media.tous(etat.cle).then(function (tous) {
        /* à l'ouverture, l'historique est vide : un fichier que le contenu ne cite plus ne servira jamais — on le retire */
        var cites = mediasCites(etat.site);
        Object.keys(tous).forEach(function (c) {
          if (cites.indexOf(c) < 0) { global.Marbre.brouillon.media.retirer(etat.cle, c).catch(function () { }); return; }
          poserMedia({ chemin: c, octets: tous[c].octets, type: tous[c].type });
        });
        prevenir('medias', {});
      });
    },
    /* chemin → URL affichable (locale si le fichier n'est pas encore en ligne) */
    url: function (chemin) { return etat.medias[chemin] ? etat.medias[chemin].url : (enLigneDepuisPeu[chemin] || chemin); },
    urls: function () { var o = {}; Object.keys(enLigneDepuisPeu).forEach(function (c) { o[c] = enLigneDepuisPeu[c]; }); Object.keys(etat.medias).forEach(function (c) { o[c] = etat.medias[c].url; }); return o; }
  };

  /* tous les chemins de médias cités par le contenu */
  function mediasCites(site) {
    var vus = {};
    (function parcourir(o) {
      if (typeof o === 'string') { if (/^medias\/[^\s"'<>]+$/.test(o)) vus[o] = 1; return; }
      if (Array.isArray(o)) return o.forEach(parcourir);
      if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { parcourir(o[k]); });
    })(site || etat.site);
    return Object.keys(vus);
  }

  global.Marbre = global.Marbre || {};
  global.Marbre.noyau = {
    etat: etat, ecouter: function (f) { ecouteurs.push(f); }, prevenir: prevenir,
    charger: charger, publie: publie, sale: sale, sauverMaintenant: sauverMaintenant,
    modifier: modifier, ecrire: ecrire, lire: lire, resoudre: resoudre,
    annuler: annuler, retablir: retablir, peutAnnuler: function () { return passe.length > 0; }, peutRetablir: function () { return futur.length > 0; },
    aller: aller, porteur: porteur, selectionner: selectionner, cheminDe: cheminDe, parId: parId,
    bloc: bloc, page: page, projet: projet, liste: liste, regle: regle, menu: menu, media: media,
    adresseLibre: adresseLibre, mediasCites: mediasCites, tousLesBlocs: tousLesBlocs
  };
})(window);
