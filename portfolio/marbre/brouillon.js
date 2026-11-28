/* Marbre — le brouillon.
   Tout ce que Clovis modifie est gardé dans SON navigateur (IndexedDB) tant
   que ce n'est pas publié : il peut fermer l'onglet, éteindre le Mac, rien
   ne se perd. Les images ajoutées attendent ici aussi, jusqu'à la publication.

   On range des ArrayBuffer et non des Blob : Safari a longtemps mal gardé les
   Blob dans IndexedDB. Si IndexedDB est indisponible (navigation privée), on
   se replie sur la mémoire et on le dit (Marbre.brouillon.volatil === true). */
(function (global) {
  'use strict';
  var NOM = 'marbre', VERSION = 1;
  var base = null, memoire = { etat: {}, medias: {} };
  var api = { volatil: false };

  function promesse(requete) {
    return new Promise(function (ok, ko) {
      requete.onsuccess = function () { ok(requete.result); };
      requete.onerror = function () { ko(requete.error); };
    });
  }

  api.ouvrir = function () {
    if (base || api.volatil) return Promise.resolve(api);
    return new Promise(function (ok) {
      var repli = function () { api.volatil = true; ok(api); };
      try {
        if (!global.indexedDB) return repli();
        var r = global.indexedDB.open(NOM, VERSION);
        r.onupgradeneeded = function () {
          var d = r.result;
          if (!d.objectStoreNames.contains('etat')) d.createObjectStore('etat');
          if (!d.objectStoreNames.contains('medias')) d.createObjectStore('medias');
        };
        r.onsuccess = function () { base = r.result; ok(api); };
        r.onerror = repli; r.onblocked = repli;
      } catch (e) { repli(); }
    });
  };

  function magasin(nom, mode) { return base.transaction(nom, mode || 'readonly').objectStore(nom); }

  /* cle : une par site édité (dépôt + dossier), pour ne pas mélanger deux portfolios */
  api.lire = function (cle) {
    return api.ouvrir().then(function () {
      if (api.volatil) return memoire.etat[cle] || null;
      return promesse(magasin('etat').get(cle)).then(function (v) { return v || null; });
    });
  };
  /* valeur : { site, base: { commit, contenu }, date } */
  api.ecrire = function (cle, valeur) {
    return api.ouvrir().then(function () {
      if (api.volatil) { memoire.etat[cle] = JSON.parse(JSON.stringify(valeur)); return; }
      return promesse(magasin('etat', 'readwrite').put(valeur, cle));
    });
  };
  api.effacer = function (cle) {
    return api.ouvrir().then(function () {
      if (api.volatil) { delete memoire.etat[cle]; return; }
      return promesse(magasin('etat', 'readwrite').delete(cle));
    });
  };

  api.media = {
    /* octets : ArrayBuffer */
    mettre: function (cle, chemin, octets, type) {
      var v = { octets: octets, type: type || 'application/octet-stream', date: Date.now() };
      return api.ouvrir().then(function () {
        if (api.volatil) { memoire.medias[cle + '|' + chemin] = v; return; }
        return promesse(magasin('medias', 'readwrite').put(v, cle + '|' + chemin));
      });
    },
    lire: function (cle, chemin) {
      return api.ouvrir().then(function () {
        if (api.volatil) return memoire.medias[cle + '|' + chemin] || null;
        return promesse(magasin('medias').get(cle + '|' + chemin)).then(function (v) { return v || null; });
      });
    },
    retirer: function (cle, chemin) {
      return api.ouvrir().then(function () {
        if (api.volatil) { delete memoire.medias[cle + '|' + chemin]; return; }
        return promesse(magasin('medias', 'readwrite').delete(cle + '|' + chemin));
      });
    },
    /* → { chemin: { octets, type } } pour ce site */
    tous: function (cle) {
      return api.ouvrir().then(function () {
        var prefixe = cle + '|', sortie = {};
        if (api.volatil) {
          Object.keys(memoire.medias).forEach(function (k) { if (k.indexOf(prefixe) === 0) sortie[k.slice(prefixe.length)] = memoire.medias[k]; });
          return sortie;
        }
        return new Promise(function (ok, ko) {
          var curseur = magasin('medias').openCursor();
          curseur.onsuccess = function () {
            var c = curseur.result;
            if (!c) return ok(sortie);
            if (String(c.key).indexOf(prefixe) === 0) sortie[String(c.key).slice(prefixe.length)] = c.value;
            c.continue();
          };
          curseur.onerror = function () { ko(curseur.error); };
        });
      });
    }
  };

  global.Marbre = global.Marbre || {};
  global.Marbre.brouillon = api;
})(window);
