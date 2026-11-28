/* Marbre — le dépôt.
   Lit et publie le portfolio sur GitHub, sans serveur : tout passe par l'API
   de GitHub, depuis le navigateur, avec le jeton de Clovis.

   Une publication = UN commit, quel que soit le nombre de fichiers (le contenu,
   les pages pré-rendues, les images). On passe donc par l'API « Git Data »
   (blobs → arbre → commit → déplacement de la branche) et non par l'API
   « contents », qui fait un commit par fichier.

   Leçons reprises de l'éditeur du deck (editeur.html) :
   - GitHub répond avec « Cache-Control: max-age=60 » : sans cache:'no-store',
     le navigateur ressert la tête de branche d'il y a une minute et l'on croit
     à un conflit à chaque enregistrement ;
   - relire la tête juste avant d'écrire annule le contrôle de concurrence :
     c'est à l'appelant de comparer la tête à celle d'où il est parti ;
   - une erreur garde le message de GitHub, mot pour mot, à côté du nôtre.

   Ce fichier ne touche ni au DOM ni au stockage : on lui donne une configuration,
   il rend des promesses. Il tourne tel quel dans Node (tests) et dans le navigateur. */
(function (global) {
  'use strict';

  var API_PAR_DEFAUT = 'https://api.github.com';

  /* ---------- petits outils ---------- */

  function versOctets(texte) { return new TextEncoder().encode(String(texte)); }

  /* Base64 d'un tableau d'octets. Par tranches : String.fromCharCode.apply
     déborde la pile au-delà de quelques dizaines de milliers d'arguments. */
  function versBase64(octets) {
    var binaire = '';
    for (var i = 0; i < octets.length; i += 0x8000) {
      binaire += String.fromCharCode.apply(null, octets.subarray(i, i + 0x8000));
    }
    return btoa(binaire);
  }

  function depuisBase64(b64) {
    var binaire = atob(String(b64).replace(/\s+/g, ''));
    var octets = new Uint8Array(binaire.length);
    for (var i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
    return octets;
  }

  function hexa(tampon) {
    var o = new Uint8Array(tampon), s = '';
    for (var i = 0; i < o.length; i++) s += (o[i] < 16 ? '0' : '') + o[i].toString(16);
    return s;
  }

  /* L'empreinte qu'aura le fichier dans git : sha1("blob <taille>\0" + contenu).
     La calculer ici permet de n'envoyer que ce qui a réellement changé. */
  function empreinteGit(octets) {
    var entete = versOctets('blob ' + octets.length + '\0');
    var tout = new Uint8Array(entete.length + octets.length);
    tout.set(entete, 0); tout.set(octets, entete.length);
    return global.crypto.subtle.digest('SHA-1', tout).then(hexa);
  }

  function chemins() {
    var morceaux = [];
    for (var i = 0; i < arguments.length; i++) {
      String(arguments[i] || '').split('/').forEach(function (m) { if (m && m !== '.') morceaux.push(m); });
    }
    return morceaux.join('/');
  }

  function encoderChemin(c) { return String(c).split('/').map(encodeURIComponent).join('/'); }

  /* ---------- erreurs ---------- */

  function ErreurDepot(message, statut, dit, code) {
    var e = new Error(message);
    e.name = 'ErreurDepot';
    e.statut = statut || 0;      // code HTTP (0 : la requête n'est jamais arrivée)
    e.dit = dit || '';           // ce que GitHub a répondu, mot pour mot
    e.code = code || '';         // 'conflit' | 'reseau' | 'config' | ''
    return e;
  }

  /* Un message qui dit quoi faire. Chaque code a une cause précise. */
  function diagnostic(err, depot) {
    var nom = depot ? depot.split('/')[1] : 'le dépôt';
    if (err && err.code === 'config') return err.message;
    if (err && err.code === 'conflit') {
      return 'Le portfolio a changé sur GitHub pendant la publication. Rien n\'a été écrit : relance la publication.';
    }
    if (!err || !err.statut) {
      return 'Pas de réponse de GitHub — vérifie ta connexion.\n\n'
        + 'Tes modifications sont intactes : elles restent dans le brouillon de ce navigateur.';
    }
    if (err.statut === 403 && /rate limit|abuse|secondary/i.test(err.dit || err.message || '')) {
      return 'GitHub a mis la publication en attente : trop de requêtes rapprochées.\n\n'
        + 'Patiente une minute et recommence. Ton brouillon est intact.';
    }
    switch (err.statut) {
      case 401: return 'Jeton refusé — il a peut-être expiré. Refais-en un dans Réglages → Publication.';
      case 404: return 'Le jeton ne voit pas le dépôt « ' + (depot || '') + ' » (ou la branche n\'existe pas).\n'
        + 'Dans GitHub, sur la page du jeton : Repository access → Only select repositories → ' + nom + '.';
      case 403: return 'Le jeton n\'a pas le droit d\'écrire.\n\n'
        + 'Dans GitHub, sur la page du jeton :\n'
        + '• Repository access → Only select repositories → ' + nom + '\n'
        + '• Repository permissions → Contents → Read and write\n'
        + '  (« Repository permissions », pas « Account permissions » : c\'est le piège habituel)';
      case 409: return 'Le dépôt est vide ou en cours de modification. Réessaie dans un instant.';
      case 413: return 'Un fichier est trop lourd pour GitHub (100 Mo au maximum, 25 Mo conseillés).';
      case 422: return 'GitHub a refusé le contenu envoyé.';
      default:  return err.message || 'Erreur inconnue.';
    }
  }

  function diagnosticComplet(err, depot) {
    var n = diagnostic(err, depot);
    return err && err.dit && n.indexOf(err.dit) < 0
      ? n + '\n\n— — —\nCe que répond GitHub : « ' + err.dit + ' » (code ' + (err.statut || '—') + ')'
      : n;
  }

  /* ---------- le dépôt ---------- */

  /* cfg : { depot:'Proprietaire/nom', branche:'main', dossier:'portfolio', jeton:'…', api? } */
  function Depot(cfg) {
    cfg = cfg || {};
    this.depot = String(cfg.depot || '').trim().replace(/^\/+|\/+$/g, '');
    this.branche = String(cfg.branche || 'main').trim();
    this.dossier = chemins(cfg.dossier || '');
    this.jeton = String(cfg.jeton || '').trim();
    this.api = String(cfg.api || API_PAR_DEFAUT).replace(/\/+$/, '');
    this.fetch = cfg.fetch || null;   // injectable pour les tests
  }

  Depot.prototype.pret = function () {
    return /^[^/\s]+\/[^/\s]+$/.test(this.depot) && !!this.branche;
  };

  /* Chemin complet, dans le dépôt, d'un fichier du site. */
  Depot.prototype.chemin = function (relatif) { return chemins(this.dossier, relatif); };

  Depot.prototype.requete = function (methode, route, corps, options) {
    var moi = this;
    options = options || {};
    if (!this.pret()) {
      return Promise.reject(ErreurDepot('Le dépôt n\'est pas renseigné (Réglages → Publication).', 0, '', 'config'));
    }
    var entetes = {
      Accept: options.brut ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    };
    if (this.jeton) entetes.Authorization = 'Bearer ' + this.jeton;
    if (corps !== undefined && corps !== null) entetes['Content-Type'] = 'application/json';
    var f = this.fetch || global.fetch.bind(global);
    var url = this.api + '/repos/' + this.depot + (route ? '/' + route : '');
    return f(url, {
      method: methode,
      headers: entetes,
      cache: 'no-store',     // voir l'en-tête de ce fichier : sans cela, faux conflits
      body: corps !== undefined && corps !== null ? JSON.stringify(corps) : undefined
    }).then(function (r) {
      if (r.ok) {
        if (r.status === 204) return null;
        return options.brut ? r.text() : r.json();
      }
      return r.text().then(function (brut) {
        var dit = String(brut || '').slice(0, 300);
        try { var j = JSON.parse(brut); dit = j.message || dit; } catch (e) { /* pas du JSON */ }
        throw ErreurDepot('GitHub ' + r.status + ' — ' + dit, r.status, dit, '');
      });
    }, function (e) {
      throw ErreurDepot('Pas de réponse de GitHub (' + (e && e.message || 'réseau') + ')', 0, '', 'reseau');
    });
  };

  /* Le jeton voit-il le dépôt, et peut-il y écrire ? */
  Depot.prototype.verifier = function () {
    var moi = this;
    return this.requete('GET', '').then(function (d) {
      var p = d.permissions || {};
      return {
        ok: true,
        ecriture: !!(p.push || p.admin || p.maintain),
        prive: !!d.private,
        brancheParDefaut: d.default_branch || 'main',
        nom: d.full_name || moi.depot
      };
    });
  };

  /* Le commit en tête de la branche. */
  Depot.prototype.tete = function () {
    return this.requete('GET', 'git/ref/' + encoderChemin('heads/' + this.branche))
      .then(function (r) { return r.object.sha; });
  };

  Depot.prototype.commit = function (sha) {
    return this.requete('GET', 'git/commits/' + sha).then(function (c) {
      return { sha: c.sha, arbre: c.tree.sha, message: c.message, date: (c.committer || c.author || {}).date || '' };
    });
  };

  /* Tous les fichiers du dépôt à ce commit : { 'chemin/complet': { sha, taille } }. */
  Depot.prototype.arbre = function (shaArbre) {
    return this.requete('GET', 'git/trees/' + shaArbre + '?recursive=1').then(function (t) {
      var plan = {};
      (t.tree || []).forEach(function (e) {
        if (e.type === 'blob') plan[e.path] = { sha: e.sha, taille: e.size || 0 };
      });
      plan.__tronque = !!t.truncated;
      return plan;
    });
  };

  /* Le texte d'un fichier du site, à la tête de la branche ou à un commit donné.
     Rend null si le fichier n'existe pas. */
  Depot.prototype.lireTexte = function (relatif, ref) {
    var route = 'contents/' + encoderChemin(this.chemin(relatif)) + '?ref=' + encodeURIComponent(ref || this.branche);
    return this.requete('GET', route, null, { brut: true }).catch(function (e) {
      if (e.statut === 404) return null;
      throw e;
    });
  };

  /* Les fichiers du site rangés sous un dossier (ex. 'medias') à la tête de la branche. */
  Depot.prototype.lister = function (sousDossier) {
    var moi = this;
    var prefixe = this.chemin(sousDossier || '');
    prefixe = prefixe ? prefixe + '/' : '';
    var racine = this.dossier ? this.dossier + '/' : '';
    return this.tete()
      .then(function (sha) { return moi.commit(sha); })
      .then(function (c) { return moi.arbre(c.arbre); })
      .then(function (plan) {
        return Object.keys(plan).filter(function (p) { return p !== '__tronque' && p.indexOf(prefixe) === 0; })
          .map(function (p) { return { chemin: p.slice(racine.length), sha: plan[p].sha, taille: plan[p].taille }; });
      });
  };

  /* Les dernières publications qui ont touché un fichier du site. */
  Depot.prototype.historique = function (relatif, combien) {
    var route = 'commits?sha=' + encodeURIComponent(this.branche)
      + '&path=' + encodeURIComponent(this.chemin(relatif))
      + '&per_page=' + (combien || 30);
    return this.requete('GET', route).then(function (liste) {
      return (liste || []).map(function (c) {
        var a = (c.commit && (c.commit.committer || c.commit.author)) || {};
        return {
          sha: c.sha,
          date: a.date || '',
          message: (c.commit && c.commit.message) || '',
          auteur: (c.commit && c.commit.author && c.commit.author.name) || ''
        };
      });
    });
  };

  /* PUBLIER — un seul commit.

     fichiers : [{ chemin, texte }           fichier texte (chemin relatif au site)
                 { chemin, octets }          fichier binaire (Uint8Array)
                 { chemin, supprimer:true }] fichier à retirer
     message  : message du commit
     attendu  : (facultatif) le commit d'où l'appelant est parti. S'il est fourni
                et que la branche a bougé, la publication échoue avec code 'conflit'
                et e.tete — à l'appelant d'arbitrer.
     progres  : (facultatif) function({ etape, fait, total, chemin })

     Rend { sha, avant, ecrits:[chemins], supprimes:[chemins], inchange:bool }.
     Les fichiers identiques à ceux du dépôt ne sont ni envoyés ni inscrits :
     publier deux fois la même chose ne crée pas de commit. */
  Depot.prototype.publier = function (params) {
    var moi = this;
    var fichiers = params.fichiers || [];
    var progres = params.progres || function () {};
    var avant, plan;

    if (!this.jeton) {
      return Promise.reject(ErreurDepot('Il manque le jeton GitHub (Réglages → Publication).', 0, '', 'config'));
    }

    progres({ etape: 'lecture' });
    return this.tete().then(function (sha) {
      avant = sha;
      if (params.attendu && params.attendu !== sha) {
        var e = ErreurDepot('La branche a bougé depuis le départ.', 0, '', 'conflit');
        e.tete = sha;
        throw e;
      }
      return moi.commit(sha);
    }).then(function (c) {
      return moi.arbre(c.arbre).then(function (p) { plan = p; return c; });
    }).then(function (c) {
      /* 1. Que faut-il vraiment écrire ? On compare les empreintes git. */
      var aEcrire = [], aSupprimer = [];
      var suite = Promise.resolve();
      fichiers.forEach(function (f) {
        var complet = moi.chemin(f.chemin);
        if (f.supprimer) {
          if (plan[complet]) aSupprimer.push(complet);   // supprimer un absent ferait échouer l'arbre
          return;
        }
        var octets = f.octets ? f.octets : versOctets(f.texte === undefined ? '' : f.texte);
        suite = suite.then(function () { return empreinteGit(octets); }).then(function (sha) {
          if (plan[complet] && plan[complet].sha === sha) return;   // identique : rien à faire
          aEcrire.push({ complet: complet, octets: octets, texte: f.octets ? null : String(f.texte === undefined ? '' : f.texte) });
        });
      });

      return suite.then(function () {
        if (!aEcrire.length && !aSupprimer.length) {
          return { sha: avant, avant: avant, ecrits: [], supprimes: [], inchange: true };
        }

        /* 2. Les blobs. Les binaires partent un par un (l'API « tree » ne prend que
              du texte en ligne) ; les textes aussi dès qu'ils sont gros, pour ne
              pas faire grossir la requête d'arbre. */
        var entrees = [];
        var chaine = Promise.resolve();
        var total = aEcrire.length, fait = 0;
        aEcrire.forEach(function (f) {
          chaine = chaine.then(function () {
            progres({ etape: 'envoi', fait: fait, total: total, chemin: f.complet });
            var enLigne = f.texte !== null && f.octets.length < 60000;
            if (enLigne) {
              entrees.push({ path: f.complet, mode: '100644', type: 'blob', content: f.texte });
              fait++;
              return null;
            }
            return moi.requete('POST', 'git/blobs', { content: versBase64(f.octets), encoding: 'base64' })
              .then(function (b) {
                entrees.push({ path: f.complet, mode: '100644', type: 'blob', sha: b.sha });
                fait++;
              });
          });
        });

        return chaine.then(function () {
          aSupprimer.forEach(function (p) { entrees.push({ path: p, mode: '100644', type: 'blob', sha: null }); });
          progres({ etape: 'arbre', fait: total, total: total });
          return moi.requete('POST', 'git/trees', { base_tree: c.arbre, tree: entrees });
        }).then(function (t) {
          progres({ etape: 'commit' });
          return moi.requete('POST', 'git/commits', { message: params.message || 'Portfolio — via Marbre', tree: t.sha, parents: [avant] });
        }).then(function (nouveau) {
          progres({ etape: 'branche' });
          /* force:false — si quelqu'un a poussé entre-temps, GitHub refuse (422)
             plutôt que d'effacer son travail. */
          return moi.requete('PATCH', 'git/refs/' + encoderChemin('heads/' + moi.branche), { sha: nouveau.sha, force: false })
            .then(function () {
              progres({ etape: 'fini' });
              return {
                sha: nouveau.sha, avant: avant, inchange: false,
                ecrits: aEcrire.map(function (f) { return f.complet; }),
                supprimes: aSupprimer
              };
            }, function (e) {
              if (e.statut === 422 || e.statut === 409) {
                var conflit = ErreurDepot('La branche a bougé pendant la publication.', e.statut, e.dit, 'conflit');
                throw conflit;
              }
              throw e;
            });
        });
      });
    });
  };

  /* ---------- le fichier de contenu ---------- */

  /* JSON.stringify n'échappe ni « < » ni « > ». Dans un fichier .js chargé par
     balise, c'est sans conséquence ; mais ce contenu peut un jour être recopié
     dans une balise de script en ligne, où une balise de fermeture venue d'une
     donnée fermerait le bloc. On échappe donc toujours. */
  function jsonSur(o) {
    return JSON.stringify(o, null, 1)
      .replace(/</g, '\\u003c').replace(/>/g, '\\u003e')
      .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  }

  var ENTETE_CONTENU = '/* Portfolio — le contenu.\n'
    + '   Écrit par l\'éditeur Marbre (editeur.html) et, au besoin, par Claude.\n'
    + '   Tout le site est fabriqué à partir de ce fichier : textes, pages, projets,\n'
    + '   couleurs, typographie, animations. C\'est du JSON strict derrière le signe égal. */\n';

  function ecrireContenu(site) {
    return ENTETE_CONTENU + 'window.PORTFOLIO = ' + jsonSur(site) + ';\n';
  }

  /* Rend l'objet, ou null si le texte n'est pas un fichier de contenu lisible. */
  function lireContenu(texte) {
    try {
      var t = String(texte || '');
      var i = t.indexOf('window.PORTFOLIO');
      if (i < 0) return null;
      var d = t.indexOf('=', i), f = t.lastIndexOf(';');
      if (d < 0) return null;
      if (f < d) f = t.length;
      var o = JSON.parse(t.slice(d + 1, f));
      return o && typeof o === 'object' && !Array.isArray(o) ? o : null;
    } catch (e) { return null; }
  }

  var api = {
    Depot: Depot,
    diagnostic: diagnostic,
    diagnosticComplet: diagnosticComplet,
    ecrireContenu: ecrireContenu,
    lireContenu: lireContenu,
    jsonSur: jsonSur,
    empreinteGit: empreinteGit,
    versBase64: versBase64,
    depuisBase64: depuisBase64,
    versOctets: versOctets
  };

  global.Marbre = global.Marbre || {};
  global.Marbre.depot = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
