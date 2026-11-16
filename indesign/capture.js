// Mesure etude-graphique.html et exporte ses visuels, pour reconstruire l'étude en IDML.
// Appelé par build.py : node capture.js <html> <dossier-sortie>
//
// Les éléments à reprendre sont marqués dans le HTML :
//   data-x="t"  bloc de texte        data-s  style de paragraphe (sur le bloc ou un enfant)
//   data-x="i"  visuel → image PNG   data-c  style de caractère (sur un élément en ligne)
//   data-x="r"  aplat (fond, filets de bordure)
//   data-x="o"  pastille ronde
//   data-x="lien" image liée à un fichier extérieur (data-src = URI, data-ratio = largeur/hauteur)
//   data-rules="t|b|l|r"  filets tirés des bordures CSS de l'élément
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); }
catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }

const [htmlPath, outDir] = process.argv.slice(2);
const PAGE_W = 1000;   // largeur de page en px CSS
const DSF = 2.5;       // 1000 px × 2,5 = 2500 px pour 210 mm ≈ 302 ppi

const CAPTURE_CSS = `
.barre,.legende-ecran{display:none!important}
html,body{background:transparent!important}
.livre{padding:60px!important;gap:0!important;display:block!important}
.spread{display:block!important;width:${PAGE_W}px!important;box-shadow:none!important}
.page{width:${PAGE_W}px!important;box-shadow:none!important}
.page::before,.page::after{display:none!important}
.iso .page{background:transparent!important}
.iso .page *{visibility:hidden!important}
.iso [data-iso],.iso [data-iso] *{visibility:visible!important}
`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: PAGE_W + 120, height: 1500 }, deviceScaleFactor: DSF });
  await page.goto('file://' + path.resolve(htmlPath));
  await page.addStyleTag({ content: CAPTURE_CSS });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);

  // 1. Relevé de tous les éléments marqués, page par page, dans l'ordre du document
  const items = await page.evaluate(() => {
    const out = [];
    const pages = [...document.querySelectorAll('.page')];
    pages.forEach((pg, pi) => {
      const pr = pg.getBoundingClientRect();
      const box = el => { const r = el.getBoundingClientRect(); return [r.left - pr.left, r.top - pr.top, r.width, r.height]; };
      const cbox = el => {
        const r = el.getBoundingClientRect(); const c = getComputedStyle(el);
        const pl = parseFloat(c.paddingLeft) + parseFloat(c.borderLeftWidth), prr = parseFloat(c.paddingRight) + parseFloat(c.borderRightWidth);
        const pt = parseFloat(c.paddingTop) + parseFloat(c.borderTopWidth), pb = parseFloat(c.paddingBottom) + parseFloat(c.borderBottomWidth);
        return [r.left - pr.left + pl, r.top - pr.top + pt, r.width - pl - prr, r.height - pt - pb];
      };
      const css = el => {
        const c = getComputedStyle(el);
        return { family: c.fontFamily, weight: c.fontWeight, style: c.fontStyle, size: parseFloat(c.fontSize),
          ls: c.letterSpacing, lh: c.lineHeight, tt: c.textTransform, align: c.textAlign, color: c.color,
          va: c.verticalAlign, bg: c.backgroundColor, mt: parseFloat(c.marginTop),
          b: { t: [parseFloat(c.borderTopWidth), c.borderTopColor, c.borderTopStyle],
               b: [parseFloat(c.borderBottomWidth), c.borderBottomColor, c.borderBottomStyle],
               l: [parseFloat(c.borderLeftWidth), c.borderLeftColor, c.borderLeftStyle],
               r: [parseFloat(c.borderRightWidth), c.borderRightColor, c.borderRightStyle] } };
      };
      const INLINE = ['SPAN', 'B', 'EM', 'I', 'STRONG', 'SMALL', 'SUP', 'A'];
      const isBlock = el => {
        const d = getComputedStyle(el).display;
        const pd = el.parentElement ? getComputedStyle(el.parentElement).display : '';
        // un span enfant d'un flex ou d'une grille est « blockifié » par CSS : on le garde en ligne
        if (INLINE.includes(el.tagName) && (pd.includes('flex') || pd.includes('grid'))) return false;
        return !(d.startsWith('inline') || d === 'contents');
      };
      const isFlex = el => { const d = getComputedStyle(el).display; return d.includes('flex') || d.includes('grid'); };
      const near = (el, attr, stop) => { for (let e = el; e; e = e.parentElement) { if (e.hasAttribute(attr)) return e.getAttribute(attr); if (e === stop) break; } return null; };

      const paras = root => {
        const ps = []; let cur = null; let closed = true;
        const push = (t, el, blockEl) => {
          if (closed) {
            cur = { tag: blockEl.tagName.toLowerCase(), style: near(blockEl, 'data-s', root), box: cbox(blockEl), css: css(blockEl), runs: [] };
            ps.push(cur); closed = false;
          }
          cur.runs.push({ t, css: css(el), tag: el.tagName.toLowerCase(), cstyle: near(el, 'data-c', root) });
        };
        const walk = (node, blockEl) => {
          let first = true;
          for (const ch of node.childNodes) {
            if (ch.nodeType === 3) {
              let t = ch.textContent.replace(/[\t\n\r ]+/g, ' ');
              if (!t.trim() && closed) continue;
              // texte qui suit un élément dans un flex : le « gap » CSS devient une espace demi-cadratin
              if (t.trim() && !first && isFlex(node) && !closed) t = ' ' + t.replace(/^ +/, '');
              if (t) { push(t, ch.parentElement, blockEl); first = false; }
            } else if (ch.nodeType === 1) {
              const c = getComputedStyle(ch);
              if (c.display === 'none' || c.visibility === 'hidden') continue;
              if (ch.tagName === 'BR') { if (!closed) push(' ', ch.parentElement, blockEl); continue; }
              if (ch.tagName.toLowerCase() === 'svg') continue;
              if (isBlock(ch)) { closed = true; walk(ch, ch); closed = true; }
              else {
                if (!first && isFlex(node) && !closed) push(' ', node, blockEl);
                walk(ch, blockEl);
              }
              first = false;
            }
          }
        };
        walk(root, root);
        for (const p of ps) {
          p.runs = p.runs.filter(r => r.t.length);
          if (p.runs.length) { p.runs[0].t = p.runs[0].t.replace(/^ +/, ''); const l = p.runs[p.runs.length - 1]; l.t = l.t.replace(/ +$/, ''); }
          for (let i = 1; i < p.runs.length; i++) if (p.runs[i - 1].t.endsWith(' ') && p.runs[i].t.startsWith(' ')) p.runs[i].t = p.runs[i].t.slice(1);
          p.runs = p.runs.filter(r => r.t.length);
        }
        return ps.filter(p => p.runs.length);
      };

      const slug = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
      let n = 0;
      pg.querySelectorAll('[data-x], [data-rules]').forEach(el => {
        // rien à l'intérieur d'un bloc de texte ou d'un visuel
        const anc = el.parentElement && el.parentElement.closest('[data-x="t"], [data-x="i"], [data-x="lien"]');
        if (anc && pg.contains(anc)) return;
        const x = el.getAttribute('data-x');
        const it = { page: pi, type: x || 'rules', box: box(el), css: css(el), rules: el.getAttribute('data-rules') || '' };
        if (x === 't') it.paras = paras(el);
        if (x === 'lien') { it.src = el.getAttribute('data-src'); it.ratio = parseFloat(el.getAttribute('data-ratio')); }
        if (x === 'i') {
          el.setAttribute('data-cap', String(++n));
          it.cap = String(n);
          it.name = `p${String(pi + 1).padStart(2, '0')}-${slug(el.getAttribute('aria-label') || el.className.baseVal || el.className) || 'visuel'}`;
        }
        out.push(it);
      });
    });
    return out;
  });

  // 2. Capture des visuels : l'élément seul, fond transparent
  fs.mkdirSync(path.join(outDir, 'Links'), { recursive: true });
  const used = new Set();
  for (const it of items) {
    if (it.type !== 'i') continue;
    let name = it.name, k = 2;
    while (used.has(name)) name = `${it.name}-${k++}`;
    used.add(name);
    const geo = await page.evaluate(({ pi, cap }) => {
      const pg = [...document.querySelectorAll('.page')][pi];
      const el = pg.querySelector(`[data-cap="${cap}"]`);
      el.setAttribute('data-iso', '');
      document.body.classList.add('iso');
      const r = el.getBoundingClientRect();
      return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
    }, { pi: it.page, cap: it.cap });
    const file = name + '.png';
    await page.screenshot({ path: path.join(outDir, 'Links', file), clip: { x: geo.x, y: geo.y, width: geo.w, height: geo.h }, fullPage: true, omitBackground: true });
    await page.evaluate(({ pi, cap }) => {
      const pg = [...document.querySelectorAll('.page')][pi];
      pg.querySelector(`[data-cap="${cap}"]`).removeAttribute('data-iso');
      document.body.classList.remove('iso');
    }, { pi: it.page, cap: it.cap });
    it.file = file;
    it.px = [Math.round(geo.w * DSF), Math.round(geo.h * DSF)];
  }

  fs.writeFileSync(path.join(outDir, 'mesures.json'), JSON.stringify({ pageW: PAGE_W, dsf: DSF, pages: await page.evaluate(() => document.querySelectorAll('.page').length), items }, null, 1));
  console.log(items.length, 'éléments mesurés,', items.filter(i => i.type === 'i').length, 'visuels');
  await browser.close();
})();
