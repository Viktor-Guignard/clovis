/* Marbre — la publication.
   Charger ce qui est en ligne, reprendre le brouillon, publier, revenir à une
   version précédente, exporter et importer le fichier de contenu.

   Publier fabrique les pages avec le même code que le site (PF.construire),
   puis envoie le tout à GitHub en UN commit : le contenu, les pages, les
   images en attente. */
(function (global) {
  'use strict';
  var M = global.Marbre, N = M.noyau, U = M.ui, h = U.h, PF = global.PF, D = M.depot;
  var VERSION = '0.1';
  var API = null;     // adresse d'un faux GitHub, pour les essais (window.MARBRE_API)

  function jeton() {
    try { return localStorage.getItem('marbre_jeton') || ''; } catch (e) { return ''; }
  }
  function fixerJeton(v) {
    try { if (v) localStorage.setItem('marbre_jeton', v); else localStorage.removeItem('marbre_jeton'); } catch (e) { }
    N.prevenir('statut', {});
  }
  /* le jeton de l'éditeur du deck CONTRE-CHAMP, s'il existe dans ce navigateur */
  function jetonVoisin() { try { return localStorage.getItem('cj_gh') || ''; } catch (e) { return ''; } }

  function config() {
    var p = (N.etat.site && N.etat.site.publication) || (global.PORTFOLIO && global.PORTFOLIO.publication) || {};
    return { depot: p.depot || '', branche: p.branche || 'main', dossier: p.dossier || '' };
  }
  function depot() {
    var c = config();
    return new D.Depot({ depot: c.depot, branche: c.branche, dossier: c.dossier, jeton: jeton(), api: global.MARBRE_API || API || undefined });
  }
  function relier() { return !!jeton() && depot().pret(); }

  function lireEnLigne(chemin) {
    return fetch(chemin + (chemin.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : null; }, function () { return null; });
  }

  /* ───────── démarrage ───────── */

  function demarrer() {
    var amorce = global.PORTFOLIO ? JSON.parse(JSON.stringify(global.PORTFOLIO)) : PF.vide();
    var c = (amorce.publication || {});
    N.etat.cle = (c.depot || location.host) + '/' + (c.dossier || location.pathname.replace(/[^/]*$/, ''));
    N.etat.site = PF.normaliser(JSON.parse(JSON.stringify(amorce)));

    /* 1. ce qui est en ligne : par GitHub si on a un jeton (c'est la vérité), sinon le fichier servi */
    var enLigne;
    if (relier()) {
      var d = depot();
      enLigne = d.tete().then(function (sha) { return d.lireTexte('contenu.js', sha).then(function (t) { return { commit: sha, contenu: t || '' }; }); })
        .catch(function () { return lireEnLigne('contenu.js').then(function (t) { return { commit: '', contenu: t || '' }; }); });
    } else {
      enLigne = lireEnLigne('contenu.js').then(function (t) { return { commit: '', contenu: t || '' }; });
    }

    return Promise.all([enLigne, M.brouillon.lire(N.etat.cle).catch(function () { return null; })]).then(function (r) {
      var base = r[0], brouillon = r[1];
      if (!base.contenu) base.contenu = D.ecrireContenu(amorce);
      var siteEnLigne = D.lireContenu(base.contenu) || amorce;
      var repartir = function () { N.charger(siteEnLigne, base); return M.brouillon.effacer(N.etat.cle); };
      if (!brouillon || !brouillon.site) { N.charger(siteEnLigne, base); return; }
      var inchangé = !brouillon.base || !brouillon.base.contenu || brouillon.base.contenu === base.contenu;
      if (inchangé) {
        N.charger(brouillon.site, base, { brouillon: true, modifications: brouillon.modifications || 1 });
        if (N.sale()) U.toast('Brouillon du ' + U.dateCourte(brouillon.date) + ' repris.');
        return;
      }
      /* le site a été publié depuis un autre poste (ou par Claude) pendant que le brouillon dormait */
      return U.dialogue({
        titre: 'Le site en ligne a changé',
        corps: 'Ton brouillon du ' + U.dateCourte(brouillon.date) + ' a été commencé sur une version plus ancienne du site. Depuis, quelqu’un a publié.\n\nSi tu gardes ton brouillon, publier remplacera cette version plus récente.',
        boutons: [{ libelle: 'Repartir du site en ligne', valeur: 'ligne' }, { libelle: 'Garder mon brouillon', valeur: 'brouillon', style: 'premier' }]
      }).then(function (v) {
        if (v === 'brouillon') N.charger(brouillon.site, base, { brouillon: true, modifications: brouillon.modifications || 1 });
        else return repartir();
      });
    }).then(function () { return N.media.restaurer(); });
  }

  /* ───────── publier ───────── */

  function resume(avant, apres) {
    var lignes = [];
    var noms = function (l) { return l.map(function (x) { return x.titre; }); };
    var ajoutes = function (a, b) { var ids = a.map(function (x) { return x.id; }); return b.filter(function (x) { return ids.indexOf(x.id) < 0; }); };
    var pa = ajoutes(avant.pages, apres.pages), pr = ajoutes(apres.pages, avant.pages), ja = ajoutes(avant.projets, apres.projets), jr = ajoutes(apres.projets, avant.projets);
    if (pa.length) lignes.push('Page(s) créée(s) : ' + noms(pa).join(', '));
    if (pr.length) lignes.push('Page(s) supprimée(s) : ' + noms(pr).join(', '));
    if (ja.length) lignes.push('Projet(s) créé(s) : ' + noms(ja).join(', '));
    if (jr.length) lignes.push('Projet(s) supprimé(s) : ' + noms(jr).join(', '));
    if (JSON.stringify(avant.apparence) !== JSON.stringify(apres.apparence)) lignes.push('Apparence modifiée');
    if (JSON.stringify(avant.mouvement) !== JSON.stringify(apres.mouvement) || JSON.stringify(avant.automatismes) !== JSON.stringify(apres.automatismes)) lignes.push('Automatisations modifiées');
    var modifies = 0;
    apres.pages.concat(apres.projets).forEach(function (x) {
      var o = avant.pages.concat(avant.projets).filter(function (y) { return y.id === x.id; })[0];
      if (o && JSON.stringify(o) !== JSON.stringify(x)) modifies++;
    });
    if (modifies) lignes.push(modifies + ' page(s) ou projet(s) retouché(s)');
    return lignes;
  }

  /* La liste des pages fabriquées à la publication précédente, pour retirer celles qui n'existent plus. On la lit dans
     le DÉPÔT : le site servi a une minute de retard sur lui (davantage quand un déploiement échoue), et une page
     supprimée juste après une publication serait restée en ligne pour de bon. Sans jeton, on se rabat sur le site servi. */
  function pagesPrecedentes() {
    if (!relier()) return lireEnLigne('moteur/pages.json');
    var d = depot();
    return d.tete().then(function (sha) { return d.lireTexte('moteur/pages.json', sha); }).then(function (t) { return t || lireEnLigne('moteur/pages.json'); }, function () { return lireEnLigne('moteur/pages.json'); });
  }
  /* les fichiers en attente que le contenu cite : ce sont eux, et eux seuls, qui partent à la publication */
  function mediasAPublier(site) {
    var cites = N.mediasCites(site || N.etat.site);
    return Object.keys(N.etat.medias).filter(function (c) { return cites.indexOf(c) >= 0; });
  }

  function preparer() {
    var source = JSON.stringify(N.etat.site);                 // ce qu'on publie, pour savoir ensuite si le contenu a bougé pendant l'envoi
    var site = JSON.parse(source);
    site.meta.epreuve = (Number(site.meta.epreuve) || 0) + 1;
    site.meta.tireLe = new Date().toISOString();
    site.meta.par = 'Marbre ' + VERSION;
    PF.normaliser(site);
    return Promise.all([lireEnLigne('moteur/gabarit.html'), pagesPrecedentes(), lireEnLigne('moteur/rendu.js')]).then(function (r) {
      if (!r[0]) throw new Error('Le gabarit des pages (moteur/gabarit.html) est introuvable.');
      /* Les pages sont fabriquées par le moteur chargé dans CET onglet. S'il a été mis à jour en ligne depuis (l'onglet
         est resté ouvert des jours), publier remettrait en ligne des pages d'un moteur périmé : on demande de recharger. */
      var enLigne = /version:\s*'([^']+)'/.exec(r[2] || '');
      if (enLigne && enLigne[1] !== PF.version) {
        var garde = !M.brouillon.volatil && N.etat.brouillonGarde !== false;
        throw new Error('Le site a été mis à jour depuis l’ouverture de cet onglet. ' + (garde ? 'Recharge la page — ton brouillon est gardé — puis publie.' : 'Exporte d’abord ton contenu (Réglages), puis recharge la page.'));
      }
      var fabriques = PF.construire(site, r[0], {});
      var nouveaux = fabriques.map(function (f) { return f.chemin; });
      /* garde-fou : un site sans page d'accueil ne se publie pas (sa racine répondrait « introuvable ») */
      if (nouveaux.indexOf('index.html') < 0) throw new Error('La page d’accueil manque : rien n’a été envoyé. Vérifie, onglet Pages, que la première page a bien l’adresse d’accueil.');
      var fichiers = fabriques.map(function (f) { return { chemin: f.chemin, texte: f.contenu }; });
      var texteContenu = D.ecrireContenu(site);
      fichiers.push({ chemin: 'contenu.js', texte: texteContenu });
      /* les fichiers en attente… mais seulement ceux que le contenu cite encore */
      var envoyes = mediasAPublier(site);
      envoyes.forEach(function (c) { fichiers.push({ chemin: c, octets: new Uint8Array(N.etat.medias[c].octets) }); });
      /* les pages fabriquées la fois précédente qui n'existent plus — des pages seulement, jamais l'accueil ni la page introuvable */
      var anciens = [];
      try { anciens = JSON.parse(r[1] || '[]'); } catch (e) { anciens = []; }
      if (!Array.isArray(anciens)) anciens = [];
      anciens.forEach(function (c) {
        if (typeof c !== 'string' || !/^[\w./-]+$/.test(c) || c.indexOf('..') >= 0 || nouveaux.indexOf(c) >= 0) return;
        if (c === 'index.html' || c === '404.html' || !/(\/index\.html|^sitemap\.xml)$/.test(c)) return;
        fichiers.push({ chemin: c, supprimer: true });
      });
      return { site: site, source: source, fichiers: fichiers, contenu: texteContenu, envoyes: envoyes, medias: envoyes.length, pages: fabriques.filter(function (f) { return /\.html$/.test(f.chemin); }).length };
    });
  }

  function envoyer(lot, message, etat) {
    var d = depot();
    var tenter = function (attendu, essais) {
      return d.publier({ fichiers: lot.fichiers, message: message, attendu: attendu || undefined, progres: etat }).catch(function (e) {
        if (e.code !== 'conflit' || essais <= 0) throw e;
        /* la branche a bougé : le CONTENU en ligne a-t-il changé, ou seulement d'autres fichiers ? */
        return d.tete().then(function (tete) {
          return d.lireTexte('contenu.js', tete).then(function (distant) {
            if (!N.etat.base.contenu || distant === N.etat.base.contenu) return tenter(tete, essais - 1);
            return U.dialogue({
              titre: 'Quelqu’un a publié entre-temps',
              corps: 'Le contenu du site a changé sur GitHub depuis que tu as commencé — depuis un autre poste, ou par Claude.\n\nRien n’a été envoyé. Tu peux publier quand même (ta version remplace l’autre), ou abandonner tes modifications pour repartir de la version en ligne.',
              boutons: [{ libelle: 'Annuler', valeur: null }, { libelle: 'Reprendre la version en ligne', valeur: 'ligne', style: 'danger' }, { libelle: 'Publier ma version', valeur: 'moi', style: 'premier' }]
            }).then(function (v) {
              if (v === 'moi') return tenter(tete, 0);
              if (v === 'ligne') {
                var s = D.lireContenu(distant);
                if (s) { N.charger(s, { commit: tete, contenu: distant }); M.brouillon.effacer(N.etat.cle); U.toast('Version en ligne reprise.'); }
              }
              var a = new Error('Publication annulée.'); a.annule = true; throw a;
            });
          });
        });
      });
    };
    return tenter(N.etat.base.commit, 2);
  }

  /* attendre que GitHub Pages serve la nouvelle version */
  function guetter(contenu) {
    var essais = 0;
    var voir = function () {
      essais++;
      lireEnLigne('contenu.js').then(function (t) {
        if (t === contenu) { U.toast('C’est en ligne.', 'succes', 5000); return; }
        if (essais < 14) setTimeout(voir, 9000);
      });
    };
    setTimeout(voir, 12000);
  }

  function publier() {
    if (!relier()) { M.app.ouvrir('reglages'); connexion(); return Promise.resolve(false); }
    if (N.etat.imports > 0) { U.toast('Des images sont encore en cours d’import : encore un instant, puis publie.'); return Promise.resolve(false); }
    if (!N.sale() && !mediasAPublier().length) { U.toast('Rien à publier : le site en ligne est à jour.'); return Promise.resolve(false); }
    var reference = N.etat.reference ? JSON.parse(N.etat.reference) : N.etat.site;
    var lignes = resume(reference, N.etat.site);
    var prochaine = (Number(N.etat.site.meta.epreuve) || 0) + 1;
    var note = h('input', { type: 'text', class: 'm-champ', placeholder: 'Facultatif : ce que tu as changé, en quelques mots' });
    var suivi = h('p', { class: 'm-publier-suivi', 'aria-live': 'polite' });
    var relire = (N.etat.site.meta.relire || []).length;
    var corps = h('div', { class: 'm-publier' },
      h('p', { class: 'm-publier-no', text: 'Épreuve nº ' + prochaine }),
      lignes.length ? h('ul', { class: 'm-publier-liste' }, lignes.map(function (l) { return h('li', { text: l }); })) : h('p', { text: 'Des retouches de détail.' }),
      relire ? h('p', { class: 'm-publier-alerte', text: relire + ' texte(s) préparé(s) pour toi n’ont pas encore été relus (bouton « À relire », en haut).' }) : null,
      h('label', { class: 'm-ligne' }, h('span', { class: 'm-libelle', text: 'Note de version' }), note), suivi);

    return new Promise(function (resoudre) {
      U.dialogue({
        titre: 'Bon à tirer', corps: corps,
        boutons: [{ libelle: 'Annuler', valeur: false }],
        pret: function (dlg, fermer) {
          var b = h('button', { type: 'button', class: 'm-b m-b--premier', text: 'Publier l’épreuve nº ' + prochaine });
          dlg.querySelector('.m-dialogue-pied').appendChild(b);
          b.addEventListener('click', function () {
            b.disabled = true; note.disabled = true;
            suivi.textContent = 'Fabrication des pages…';
            var ETAPES = { lecture: 'Lecture du dépôt…', envoi: 'Envoi des fichiers…', arbre: 'Assemblage…', commit: 'Enregistrement…', branche: 'Mise en ligne…', fini: 'Publié.' };
            preparer().then(function (lot) {
              var message = 'Portfolio : épreuve nº ' + lot.site.meta.epreuve + ' — ' + (note.value.trim() || (lignes[0] || 'retouches')) + ' — via Marbre';
              if (lignes.length > 1) message += '\n\n' + lignes.map(function (l) { return '- ' + l; }).join('\n');
              return envoyer(lot, message, function (p) {
                suivi.textContent = p.etape === 'envoi' && p.total ? 'Envoi des fichiers… ' + Math.min(p.total, (p.fait || 0) + 1) + ' / ' + p.total : (ETAPES[p.etape] || '');
              }).then(function (r) {
                /* Ce qui est publié devient la référence : le numéro d'épreuve passe dans le contenu. Si le contenu a bougé
                   pendant l'envoi (une image dont l'import s'achevait), on garde ce qui est là : il reste « à publier ». */
                if (JSON.stringify(N.etat.site) === lot.source) N.etat.site = lot.site;
                else { N.etat.site.meta.epreuve = lot.site.meta.epreuve; N.etat.site.meta.tireLe = lot.site.meta.tireLe; N.etat.site.meta.par = lot.site.meta.par; }
                N.publie(r.sha, lot.contenu, lot.envoyes, JSON.stringify(lot.site));
                N.prevenir('site', { etiquette: 'Publié', structure: true, source: 'publication' });
                fermer(true);
                U.toast('Épreuve nº ' + lot.site.meta.epreuve + ' publiée : en ligne d’ici une minute (jusqu’à dix si la page était déjà ouverte).', 'succes', 9000);
                guetter(lot.contenu);
                resoudre(true);
              });
            }).catch(function (e) {
              if (e && e.annule) { fermer(false); resoudre(false); return; }
              b.disabled = false; note.disabled = false;
              suivi.textContent = '';
              suivi.appendChild(h('span', { class: 'm-erreur', text: 'Publication impossible. ' + (e && e.name === 'ErreurDepot' ? D.diagnosticComplet(e, config().depot) : (e && e.message) || '') }));
              console.error(e);
            });
          });
        }
      }).then(function (v) { if (!v) resoudre(false); });
    });
  }

  /* ───────── connexion à GitHub ───────── */

  function connexion() {
    var c = config();
    var champ = h('input', { type: 'password', class: 'm-champ', value: jeton(), placeholder: 'github_pat_…', autocomplete: 'off', spellcheck: 'false' });
    var etat = h('p', { class: 'm-aide', 'aria-live': 'polite' });
    var voisin = jetonVoisin();
    var tester = function () {
      var j = champ.value.trim();
      if (!j) { etat.textContent = 'Colle d’abord le jeton.'; return Promise.resolve(false); }
      etat.textContent = 'Vérification…';
      var d = new D.Depot({ depot: c.depot, branche: c.branche, dossier: c.dossier, jeton: j, api: global.MARBRE_API || undefined });
      return d.verifier().then(function (v) {
        if (!v.ecriture) { etat.textContent = 'Le jeton voit le dépôt mais ne peut pas y écrire : il lui faut « Contents : Read and write ».'; return false; }
        return d.tete().then(function () { etat.textContent = 'Connexion réussie : tu peux publier.'; return true; });
      }).catch(function (e) { etat.textContent = D.diagnostic(e, c.depot); return false; });
    };
    var corps = h('div', { class: 'm-formulaire' },
      h('p', { class: 'm-dialogue-texte', text: 'Pour publier, Marbre a besoin d’un jeton GitHub : une clé qui l’autorise à écrire dans le dépôt du site, et rien d’autre. Il reste dans ce navigateur.' }),
      h('ol', { class: 'm-etapes' },
        h('li', {}, 'Ouvre ', h('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener', text: 'la page de création d’un jeton' }), ' (« Fine-grained token »).'),
        h('li', { text: 'Repository access → Only select repositories → ' + (c.depot.split('/')[1] || 'le dépôt du site') + '.' }),
        h('li', { text: 'Repository permissions → Contents → Read and write.' }),
        h('li', { text: 'Generate token, puis colle-le ci-dessous.' })),
      h('div', { class: 'm-ligne' }, h('label', { class: 'm-libelle', text: 'Jeton' }), champ, etat),
      voisin && !jeton() ? h('button', { type: 'button', class: 'm-b m-b--petit', text: 'Reprendre le jeton de l’éditeur du deck', onclick: function () { champ.value = voisin; tester(); } }) : null,
      h('p', { class: 'm-aide', text: 'Dépôt : ' + (c.depot || '—') + ' · branche : ' + c.branche + ' · dossier : ' + (c.dossier || '(racine)') }));
    return U.dialogue({
      titre: 'Connexion à GitHub', corps: corps, large: true,
      boutons: [{ libelle: 'Oublier le jeton', valeur: 'oublier' }, { libelle: 'Fermer', valeur: null }],
      pret: function (dlg, fermer) {
        var b = h('button', { type: 'button', class: 'm-b m-b--premier', text: 'Tester et enregistrer' });
        dlg.querySelector('.m-dialogue-pied').appendChild(b);
        b.addEventListener('click', function () { tester().then(function (ok) { if (ok) { fixerJeton(champ.value.trim()); setTimeout(function () { fermer(true); }, 700); } }); });
      }
    }).then(function (v) { if (v === 'oublier') { fixerJeton(''); U.toast('Jeton oublié.'); } return v; });
  }

  /* ───────── versions, export, import ───────── */

  function remplacer(nouveau, etiquette) {
    /* complété AVANT d'être posé : un contenu sans « meta » (un vieux fichier, un fichier retouché à la main) levait une
       exception au milieu du remplacement, et laissait le site remplacé sans entrée d'annulation */
    var copie = PF.normaliser(JSON.parse(JSON.stringify(nouveau)));
    return N.modifier(etiquette, function (site) {
      var publication = site.publication, epreuve = site.meta ? site.meta.epreuve : 1;
      Object.keys(site).forEach(function (k) { delete site[k]; });
      Object.assign(site, copie);
      site.publication = publication;                // on ne change pas de dépôt en reprenant une version
      site.meta.epreuve = epreuve;
    });
  }

  function versions() {
    if (!relier()) { connexion(); return; }
    var liste = h('div', { class: 'm-versions' }, h('p', { class: 'm-aide', text: 'Chargement…' }));
    var d = depot();
    d.historique('contenu.js', 30).then(function (h30) {
      U.vider(liste);
      if (!h30.length) { liste.appendChild(h('p', { class: 'm-aide', text: 'Aucune version publiée pour l’instant.' })); return; }
      h30.forEach(function (v, i) {
        liste.appendChild(h('div', { class: 'm-version' },
          h('div', {}, h('p', { class: 'm-version-titre', text: v.message.split('\n')[0] }), h('p', { class: 'm-aide', text: U.dateCourte(v.date) + (i === 0 ? ' — version en ligne' : '') })),
          i === 0 ? null : h('button', { type: 'button', class: 'm-b m-b--petit', text: 'Reprendre', onclick: function () {
            d.lireTexte('contenu.js', v.sha).then(function (t) {
              var s = D.lireContenu(t);
              if (!s) { U.toast('Cette version est illisible.', 'erreur'); return; }
              remplacer(s, 'Version du ' + U.dateCourte(v.date) + ' reprise');
              U.toast('Version reprise dans ton brouillon. Publie pour la remettre en ligne — ou annule (⌘Z).');
              var dlg = liste.closest('dialog'); if (dlg && dlg.fermer) dlg.fermer(null);
            }, function (e) { U.toast(D.diagnostic(e, config().depot), 'erreur'); });
          } })));
      });
    }, function (e) { U.vider(liste); liste.appendChild(h('p', { class: 'm-erreur', text: D.diagnostic(e, config().depot) })); });
    U.dialogue({ titre: 'Versions publiées', corps: liste, large: true });
  }

  function exporter() {
    U.telecharger('contenu.js', D.ecrireContenu(N.etat.site), 'text/javascript;charset=utf-8');
    U.toast('contenu.js téléchargé : c’est une sauvegarde complète du site (hors images).');
  }
  function importer() {
    U.choisirFichiers({ accepte: '.js,.json,text/javascript,application/json' }).then(function (l) {
      if (!l.length) return;
      l[0].text().then(function (t) {
        var s = D.lireContenu(t);
        if (!s) { try { s = JSON.parse(t); } catch (e) { s = null; } }
        if (!s || !Array.isArray(s.pages)) { U.toast('Ce fichier n’est pas un contenu de portfolio.', 'erreur'); return; }
        U.confirmer('Remplacer le contenu ?', 'Tout le contenu en cours sera remplacé par celui du fichier. Tu pourras annuler (⌘Z).', 'Remplacer', true).then(function (ok) { if (ok) { remplacer(s, 'Contenu importé'); U.toast('Contenu importé.'); } });
      });
    });
  }

  M.publication = {
    version: VERSION, jeton: jeton, fixerJeton: fixerJeton, config: config, relier: relier, depot: depot,
    demarrer: demarrer, publier: publier, connexion: connexion, versions: versions, exporter: exporter, importer: importer,
    preparer: preparer
  };
})(window);
