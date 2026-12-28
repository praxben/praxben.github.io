#!/usr/bin/env node
// Build a PraxBen quote post from <dir>/quote.json.
//
//   node quotes/build.mjs quotes/<slug>          -> <slug>/quote.png (+ index.html preview)
//   node quotes/build.mjs quotes/<slug> --html   -> HTML preview only
//
// See quotes/README.md for the quote.json format.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.dirname(new URL(import.meta.url).pathname);

const args = process.argv.slice(2);
const dir = args.find(a => !a.startsWith('--'));
if (!dir) { console.error('usage: node quotes/build.mjs <quote-dir> [--html]'); process.exit(1); }
const deckDir = path.resolve(dir);
const q = JSON.parse(fs.readFileSync(path.join(deckDir, 'quote.json'), 'utf8'));

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const smart = s => s
  .replace(/(^|[\s(\[—–-])"/g, '$1“').replace(/"/g, '”')
  .replace(/(^|[\s(\[—–-])'/g, '$1‘').replace(/'/g, '’');
const inline = s => smart(esc(s))
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>');

const vars = [
  q.position && `--pos:${q.position}`,
  q.brightness && `--brightness:${q.brightness}`,
  q.contrast && `--contrast:${q.contrast}`,
  q.zoom && `--zoom:${q.zoom}`,
  q.fade && `--fade:${q.fade}`,
  q.photoHeight && `--photo-h:${q.photoHeight}`,
  q.textTop && `--text-top:${q.textTop}`,
].filter(Boolean).join(';');

const cssHref = path.relative(deckDir, path.join(ROOT, 'template', 'quote.css')).split(path.sep).join('/');

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>${esc(q.author || 'Quote')}</title>
<link rel="stylesheet" href="${cssHref}">
</head><body>
<section class="post" style="${vars}">
  <div class="photo-box"><div class="photo" style="${q.image ? `background-image:url('${esc(q.image)}')` : ''}"></div></div>
  <div class="shade"></div>
  <div class="frame"></div>
  <div class="text"><div class="inner">
    <div class="mark">“</div>
    <div class="quote">${inline(q.quote)}</div>
    <div class="rule"></div>
    <div class="who">${inline(q.author)}</div>
    ${q.source ? `<div class="source">${inline(q.source)}</div>` : ''}
  </div></div>
  <div class="handle">${esc(q.handle || '@Prax.Ben')}</div>
</section>
<script>
document.fonts.ready.then(() => {
  const box = document.querySelector('.text'), inner = document.querySelector('.inner'), quote = document.querySelector('.quote');
  let fs = ${Number(q.fontSize) || 80};
  quote.style.setProperty('--qs', fs + 'px');
  while (inner.offsetHeight > box.clientHeight + 1 && fs > 40) { fs -= 2; quote.style.setProperty('--qs', fs + 'px'); }
  if (inner.offsetHeight > box.clientHeight + 1) document.body.dataset.overflow = 'true';
  document.body.dataset.ready = 'true';
});
</script>
</body></html>
`;

const htmlPath = path.join(deckDir, 'index.html');
fs.writeFileSync(htmlPath, html);
console.log(`wrote ${path.relative(process.cwd(), htmlPath)}`);
if (args.includes('--html')) process.exit(0);

const { chromium } = require('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(htmlPath).href);
await page.evaluate(() => document.body.classList.add('export'));
await page.waitForSelector('body[data-ready="true"]');
const overflow = await page.evaluate(() => document.body.dataset.overflow === 'true');
const out = path.join(deckDir, 'quote.png');
await (await page.$('.post')).screenshot({ path: out });
await browser.close();
console.log(`  ${path.relative(process.cwd(), out)}${overflow ? '  ⚠ quote too long for the space: shorten it or set "textTop" higher' : ''}`);
