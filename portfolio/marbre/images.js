/* Marbre — l'import d'images.
   Une photo sortie d'un téléphone ou un export InDesign pèse vite 8 Mo : trop
   pour le web. À l'import, chaque image est donc réduite (2 400 px de grand
   côté), ré-encodée, et doublée d'une vignette (800 px) pour les petits
   affichages. On relève aussi sa couleur moyenne, affichée pendant le chargement.

   Safari ne sait pas encoder le WebP depuis un canvas : il rend du PNG sans
   prévenir. On regarde donc le type réellement obtenu, et on se replie sur le JPEG. */
(function (global) {
  'use strict';
  var GRAND = 2400, PETIT = 800, QUALITE = 0.86;

  function nomPropre(nom) {
    var s = String(nom || 'image').replace(/\.[a-z0-9]+$/i, '').toLowerCase();
    if (s.normalize) s = s.normalize('NFD').replace(/[̀-ͯ]/g, '');
    s = s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'image';
    var c = 'abcdefghjkmnpqrstuvwxyz23456789', suffixe = '';
    for (var i = 0; i < 4; i++) suffixe += c.charAt(Math.floor(Math.random() * c.length));
    return s + '-' + suffixe;
  }

  function charger(fichier) {
    return new Promise(function (ok, ko) {
      var url = URL.createObjectURL(fichier), im = new Image();
      im.onload = function () { ok({ image: im, liberer: function () { URL.revokeObjectURL(url); } }); };
      im.onerror = function () { URL.revokeObjectURL(url); ko(new Error('Ce fichier n’est pas une image lisible.')); };
      im.src = url;
    });
  }

  function dessiner(image, l, h) {
    var c = document.createElement('canvas');
    c.width = l; c.height = h;
    var x = c.getContext('2d');
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(image, 0, 0, l, h);
    return c;
  }

  function versBlob(canvas, type) {
    return new Promise(function (ok) { canvas.toBlob(function (b) { ok(b); }, type, QUALITE); });
  }

  /* Y a-t-il de la transparence ? (échantillonnée : inutile de lire 6 millions de pixels) */
  function transparente(canvas) {
    try {
      var petit = dessiner(canvas, Math.min(64, canvas.width), Math.min(64, canvas.height));
      var d = petit.getContext('2d').getImageData(0, 0, petit.width, petit.height).data;
      for (var i = 3; i < d.length; i += 4) if (d[i] < 250) return true;
    } catch (e) { }
    return false;
  }

  function couleurMoyenne(canvas) {
    try {
      var un = dessiner(canvas, 1, 1).getContext('2d').getImageData(0, 0, 1, 1).data;
      return '#' + [un[0], un[1], un[2]].map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
    } catch (e) { return '#dddddd'; }
  }

  function encoder(canvas, alpha) {
    var ordre = alpha ? ['image/webp', 'image/png'] : ['image/webp', 'image/jpeg'];
    var essai = function (i) {
      return versBlob(canvas, ordre[i]).then(function (b) {
        if (b && b.type === ordre[i]) return b;                 // le navigateur a vraiment rendu ce format
        if (i + 1 < ordre.length) return essai(i + 1);
        return b;
      });
    };
    return essai(0);
  }

  var EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/svg+xml': 'svg' };

  /* → { image: { src, l, h, mini, ml, alt, couleur }, fichiers: [{ chemin, octets, type }] } */
  function preparer(fichier, options) {
    options = options || {};
    var dossier = options.dossier || 'medias';
    var nom = nomPropre(fichier.name);
    var type = fichier.type || '';

    /* SVG et GIF : on n'y touche pas (vectoriel, animation) */
    if (type === 'image/svg+xml' || type === 'image/gif') {
      return Promise.all([fichier.arrayBuffer(), charger(fichier).catch(function () { return null; })]).then(function (r) {
        var l = r[1] ? (r[1].image.naturalWidth || 0) : 0, h = r[1] ? (r[1].image.naturalHeight || 0) : 0;
        if (r[1]) r[1].liberer();
        var chemin = dossier + '/' + nom + '.' + EXT[type];
        return { image: { src: chemin, l: l, h: h, mini: '', alt: '', couleur: '#eeeeee' }, fichiers: [{ chemin: chemin, octets: r[0], type: type }] };
      });
    }
    if (type && type.indexOf('image/') !== 0) return Promise.reject(new Error('Ce fichier n’est pas une image.'));

    return charger(fichier).then(function (ch) {
      var im = ch.image, L = im.naturalWidth, H = im.naturalHeight;
      if (!L || !H) { ch.liberer(); throw new Error('Image vide.'); }
      var k = Math.min(1, (options.grand || GRAND) / Math.max(L, H));
      var l = Math.max(1, Math.round(L * k)), h = Math.max(1, Math.round(H * k));
      var grand = dessiner(im, l, h);
      var alpha = /png|webp/.test(type) && transparente(grand);
      var couleur = couleurMoyenne(grand);
      var petit = null, ml = 0, mh = 0;
      if (Math.max(l, h) > PETIT * 1.35) {
        var kp = l >= h ? PETIT / l : PETIT / h;
        ml = Math.max(1, Math.round(l * kp)); mh = Math.max(1, Math.round(h * kp));
        petit = dessiner(im, ml, mh);
      }
      ch.liberer();
      return Promise.all([encoder(grand, alpha), petit ? encoder(petit, alpha) : null]).then(function (blobs) {
        if (!blobs[0]) throw new Error('L’image n’a pas pu être convertie.');
        return Promise.all([blobs[0].arrayBuffer(), blobs[1] ? blobs[1].arrayBuffer() : null]).then(function (octets) {
          var src = dossier + '/' + nom + '.' + (EXT[blobs[0].type] || 'jpg');
          var image = { src: src, l: l, h: h, mini: '', alt: '', couleur: couleur };
          var fichiers = [{ chemin: src, octets: octets[0], type: blobs[0].type }];
          if (octets[1]) {
            image.mini = dossier + '/' + nom + '-m.' + (EXT[blobs[1].type] || 'jpg');
            image.ml = ml;
            fichiers.push({ chemin: image.mini, octets: octets[1], type: blobs[1].type });
          }
          return { image: image, fichiers: fichiers };
        });
      });
    });
  }

  /* Un fichier qu'on ne transforme pas : PDF, police. → { chemin, octets, type } */
  function brut(fichier, dossier) {
    var ext = (/\.([a-z0-9]+)$/i.exec(fichier.name) || [])[1] || 'bin';
    return fichier.arrayBuffer().then(function (o) {
      return { chemin: (dossier || 'medias') + '/' + nomPropre(fichier.name) + '.' + ext.toLowerCase(), octets: o, type: fichier.type || 'application/octet-stream' };
    });
  }

  global.Marbre = global.Marbre || {};
  global.Marbre.images = { preparer: preparer, brut: brut, nomPropre: nomPropre };
})(window);
