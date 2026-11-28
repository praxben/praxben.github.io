#!/usr/bin/env node
// Build a PraxBen Instagram carousel from <dir>/carousel.json.
//
//   node carousels/build.mjs carousels/<slug>            -> HTML preview + PNGs in <slug>/out/
//   node carousels/build.mjs carousels/<slug> --html     -> HTML preview only
//
// See carousels/README.md for the carousel.json format.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const TEMPLATE = path.join(ROOT, 'template');

const args = process.argv.slice(2);
const dir = args.find(a => !a.startsWith('--'));
if (!dir) {
  console.error('usage: node carousels/build.mjs <carousel-dir> [--html]');
  process.exit(1);
}
const htmlOnly = args.includes('--html');
const deckDir = path.resolve(dir);
const spec = JSON.parse(fs.readFileSync(path.join(deckDir, 'carousel.json'), 'utf8'));

const handle = spec.handle || '@Prax.Ben';

const esc = s => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Minimal inline markdown: *italic* and **bold**. Straight quotes become curly.
const inline = s => smartQuotes(esc(s))
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>');

function smartQuotes(s) {
  return s
    .replace(/(^|[\s(\[—–-])"/g, '$1“').replace(/"/g, '”')
    .replace(/(^|[\s(\[—–-])'/g, '$1‘').replace(/'/g, '’');
}

const paragraphs = body => (Array.isArray(body) ? body : String(body).split(/\n+/))
  .map(p => p.trim()).filter(Boolean).map(p => `<p>${inline(p)}</p>`).join('');

const ARROW = `<svg class="arrow" viewBox="0 0 82 30" fill="none" stroke="#111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 15 H80"/><path d="M68 2 L80 15 L68 28"/></svg>`;

function coverSlide(c) {
  const img = c.image ? `background-image:url('${esc(c.image)}');` : '';
  const vars = [
    c.position && `--pos:${c.position}`,
    c.brightness && `--brightness:${c.brightness}`,
    c.contrast && `--contrast:${c.contrast}`,
    c.zoom && `--zoom:${c.zoom}`,
    c.titleTop && `--title-top:${c.titleTop}`,
  ].filter(Boolean).join(';');
  return `
<section class="slide cover" style="${vars}">
  <div class="photo" style="${img}"></div>
  <div class="shade"></div>
  <div class="frame"></div>
  <div class="titles">
    <div class="kicker">${inline(c.kicker || spec.topic || '')}</div>
    <div class="title">${inline(c.title)}</div>
  </div>
  <div class="handle">${esc(handle)}</div>
</section>`;
}

function textSlide(s) {
  const label = s.label ? `<div class="label">${inline(s.label)}</div>` : '';
  const footer = s.takeaway === null ? '' : `
  <div class="footer">
    <div class="takeaway">${inline(s.takeaway || '')}</div>
    ${s.arrow === false ? '' : ARROW}
  </div>`;
  return `
<section class="slide text-slide${s.label ? '' : ' no-label'}">
  <div class="content">
    ${label}
    <div class="body${s.spaced ? ' spaced' : ''}" data-fit>${paragraphs(s.body)}</div>
  </div>${footer}
</section>`;
}

function closingSlide(c) {
  const lines = Array.isArray(c.title) ? c.title : String(c.title).split(/\s+/);
  return `
<section class="slide closing">
  <div class="frame"></div>
  <div class="titles">
    <div class="kicker">${inline(c.kicker || spec.topic || '')}</div>
    <div class="title">${lines.map(l => `<span>${inline(l)}</span>`).join('')}</div>
  </div>
  <div class="handle">${esc(handle)}</div>
</section>`;
}

function sourcesSlides(sources, perSlide, heading) {
  const chunks = [];
  for (let i = 0; i < sources.length; i += perSlide) chunks.push(sources.slice(i, i + perSlide));
  return chunks.map((chunk, i) => `
<section class="slide sources">
  <div class="frame"></div>
  <div class="heading">${inline(i === 0 ? heading : heading + ' (cont.)')}</div>
  <ul class="list" data-fit>${chunk.map(s => `<li>${inline(s)}</li>`).join('')}</ul>
  <div class="handle">${esc(handle)}</div>
</section>`).join('');
}

const slides = [
  coverSlide(spec.cover),
  spec.intro && textSlide(spec.intro),
  ...(spec.slides || []).map(textSlide),
  spec.closing && closingSlide(spec.closing),
  spec.sources?.length && sourcesSlides(spec.sources, spec.sourcesPerSlide || 8,
    spec.sourcesHeading || 'Sources and Further Reading'),
].filter(Boolean);

const cssHref = path.relative(deckDir, path.join(TEMPLATE, 'carousel.css')).split(path.sep).join('/');

// Shrinks any [data-fit] block until it fits inside its box. Runs in the browser.
const fitScript = `
document.fonts.ready.then(() => {
  for (const el of document.querySelectorAll('[data-fit]')) {
    const box = el.closest('.content') || el;
    let fs = parseFloat(getComputedStyle(el).fontSize);
    const overflowing = () => box.scrollHeight > box.clientHeight + 1;
    while (overflowing() && fs > 22) { fs -= 1; el.style.setProperty('--fs', fs + 'px'); }
    if (overflowing()) el.closest('.slide').dataset.overflow = 'true';
  }
  for (const t of document.querySelectorAll('.closing .title')) {
    let fs = parseFloat(getComputedStyle(t).fontSize);
    while ([...t.children].some(c => c.scrollWidth > t.clientWidth) && fs > 50) {
      fs -= 2; t.style.setProperty('--closing-fs', fs + 'px');
    }
  }
  document.body.dataset.ready = 'true';
});`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(spec.title || spec.cover?.title || 'Carousel')}</title>
<link rel="stylesheet" href="${cssHref}">
</head>
<body>
<main class="deck">${slides.join('\n')}
</main>
<script>${fitScript}</script>
</body>
</html>
`;

const htmlPath = path.join(deckDir, 'index.html');
fs.writeFileSync(htmlPath, html);
console.log(`wrote ${path.relative(process.cwd(), htmlPath)}`);
if (htmlOnly) process.exit(0);

const { chromium } = require('playwright');
const outDir = path.join(deckDir, 'out');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(htmlPath).href);
await page.addStyleTag({ content: 'body{background:#fff}' });
await page.evaluate(() => document.body.classList.add('export'));
await page.waitForSelector('body[data-ready="true"]');

const els = await page.$$('.slide');
const slug = path.basename(deckDir);
const kinds = await page.$$eval('.slide', ss => ss.map(s =>
  s.classList.contains('cover') ? 'cover' :
  s.classList.contains('closing') ? 'closing' :
  s.classList.contains('sources') ? 'sources' : 'slide'));
const overflow = await page.$$eval('.slide', ss => ss.map(s => s.dataset.overflow === 'true'));

for (let i = 0; i < els.length; i++) {
  const name = `${String(i + 1).padStart(2, '0')}-${kinds[i]}.png`;
  await els[i].screenshot({ path: path.join(outDir, name) });
  console.log(`  ${slug}/out/${name}${overflow[i] ? '  ⚠ text still overflows at minimum size: cut copy' : ''}`);
}
await browser.close();
console.log(`${els.length} slides exported`);
