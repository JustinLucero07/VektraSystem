#!/usr/bin/env node
'use strict';

/**
 * Genera los artículos del blog.
 *
 *   node scripts/build-blog.js
 *
 * Entrada:  content/blog/<slug>.html
 *   Cada archivo empieza con un comentario JSON con los metadatos:
 *   <!--{
 *     "title": "Título del artículo (H1)",
 *     "seoTitle": "Título para Google (≤ 60 caracteres aprox.)",
 *     "description": "Resumen de 140–160 caracteres",
 *     "category": "ecommerce | software | automation | seo | erp",
 *     "date": "2026-11-04",
 *     "minutes": 6,
 *     "tags": ["Payphone", "Kushki"],
 *     "featured": false,
 *     "cta": { "href": "/ecommerce", "label": "Ver tiendas online" }
 *   }-->
 *   …seguido del cuerpo en HTML (h2, p, ul, table…). Los h2 forman el índice.
 *
 * Salida:
 *   public/blog/<slug>.html         una página por artículo
 *   public/blog.html                listado (entre los marcadores BLOG:*)
 *   public/sitemap.xml              URLs de los artículos (entre BLOG:SITEMAP)
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'content', 'blog');
const PUB = path.join(ROOT, 'public');
const OUT = path.join(PUB, 'blog');
const SITE = 'https://vektrasystems.com';

const CATEGORIES = {
  ecommerce: 'E-commerce & Pagos',
  software: 'Arquitectura & Código',
  automation: 'Automatización & IA',
  seo: 'SEO & Tráfico',
  erp: 'Sistemas & ERP',
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fmtDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} de ${MONTHS[m - 1]} de ${y}`; };
const ARROW = '<svg class="svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

function between(src, startMarker, endMarker) {
  const a = src.indexOf(startMarker);
  const b = src.indexOf(endMarker, a);
  if (a < 0 || b < 0) throw new Error('Marcador no encontrado: ' + startMarker);
  return [a + startMarker.length, b];
}

function replaceBetween(src, startMarker, endMarker, content) {
  const [a, b] = between(src, startMarker, endMarker);
  return src.slice(0, a) + content + src.slice(b);
}

// ---------------------------------------------------------------------------
// 1. Leer artículos
// ---------------------------------------------------------------------------
const posts = fs.readdirSync(SRC)
  .filter((f) => f.endsWith('.html'))
  .map((file) => {
    const raw = fs.readFileSync(path.join(SRC, file), 'utf8');
    const m = raw.match(/^<!--([\s\S]*?)-->\s*/);
    if (!m) throw new Error(file + ': falta el comentario JSON de metadatos');
    const meta = JSON.parse(m[1]);
    const slug = file.replace(/\.html$/, '');
    let body = raw.slice(m[0].length).trim();
    const toc = [];
    body = body.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner) => {
      const text = inner.replace(/<[^>]+>/g, '').trim();
      const id = slugify(text).slice(0, 60);
      toc.push({ id, text });
      return `<h2 id="${id}">${inner}</h2>`;
    });
    if (!CATEGORIES[meta.category]) throw new Error(file + ': categoría desconocida ' + meta.category);
    return { ...meta, slug, body, toc, url: `/blog/${slug}` };
  })
  .sort((a, b) => (b.featured - a.featured) || b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

// ---------------------------------------------------------------------------
// 2. Plantilla a partir de blog.html (nav y footer compartidos)
// ---------------------------------------------------------------------------
let blogHtml = fs.readFileSync(path.join(PUB, 'blog.html'), 'utf8');
const shellTop = blogHtml.slice(blogHtml.indexOf('<body>'), blogHtml.indexOf('<main id="main-content">'));
const shellBottom = blogHtml.slice(blogHtml.indexOf('    </main>'));

function head(p) {
  const canonical = SITE + p.url;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': canonical + '#article',
        headline: p.title,
        description: p.description,
        datePublished: p.date,
        dateModified: p.updated || p.date,
        inLanguage: 'es',
        mainEntityOfPage: canonical,
        image: SITE + '/img/og-image.jpg',
        author: { '@type': 'Person', '@id': SITE + '/nosotros#justin-lucero', name: 'Justin Lucero', url: SITE + '/nosotros' },
        publisher: { '@id': SITE + '/#organization', '@type': 'Organization', name: 'Vektra Systems', logo: { '@type': 'ImageObject', url: SITE + '/img/logo-dark.png' } },
        keywords: (p.tags || []).join(', '),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITE + '/' },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: SITE + '/blog' },
          { '@type': 'ListItem', position: 3, name: p.title, item: canonical },
        ],
      },
    ],
  };
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="theme-color" content="#0c1428">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(p.seoTitle || p.title)} | Vektra Systems</title>
  <meta name="description" content="${esc(p.description)}">
  <meta name="author" content="Justin Lucero">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <link rel="canonical" href="${canonical}">
  <meta property="og:locale" content="es_EC">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Vektra Systems">
  <meta property="og:url" content="${canonical}">
  <meta property="og:title" content="${esc(p.seoTitle || p.title)}">
  <meta property="og:description" content="${esc(p.description)}">
  <meta property="og:image" content="${SITE}/img/og-image.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="article:published_time" content="${p.date}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(p.seoTitle || p.title)}">
  <meta name="twitter:description" content="${esc(p.description)}">
  <meta name="twitter:image" content="${SITE}/img/og-image.jpg">
  <link rel="shortcut icon" href="/favicon.ico">
  <link rel="icon" type="image/png" sizes="32x32" href="/img/icons/favicon-32.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/img/icons/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.json">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/style.css">
  <script type="application/ld+json">
${JSON.stringify(ld, null, 2)}
  </script>
  <script>(function(d){d.classList.add('js');try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('show-loader');if(sessionStorage.getItem('vkIntro'))d.classList.add('loader-quick')}}catch(e){}})(document.documentElement)</script>
</head>
`;
}

function card(p, headingTag = 'h3') {
  return `        <article class="blog-card" data-category="${p.category}" data-reveal>
          <div class="blog-card-meta">
            <span class="blog-card-cat">${esc(CATEGORIES[p.category])}</span>
            <span>${p.minutes} min de lectura</span>
          </div>
          <${headingTag} class="blog-card-title"><a href="${p.url}">${esc(p.title)}</a></${headingTag}>
          <p class="blog-card-desc">${esc(p.description)}</p>
          <div class="spec-tech-tags">${(p.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
          <span class="link-arrow blog-card-more" aria-hidden="true">Leer artículo ${ARROW}</span>
        </article>
`;
}

function page(p) {
  const related = posts.filter((o) => o.slug !== p.slug)
    .sort((a, b) => (b.category === p.category) - (a.category === p.category))
    .slice(0, 3);
  const waText = encodeURIComponent(`Hola Ing. Justin, leí el artículo "${p.title}" y quiero hacer una consulta`);
  return head(p) + shellTop + `<main id="main-content">

    <nav class="breadcrumb" aria-label="Miga de pan">
      <div class="container">
        <a href="/">Inicio</a>
        <span aria-hidden="true">/</span>
        <a href="/blog">Blog</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">${esc(CATEGORIES[p.category])}</span>
      </div>
    </nav>

    <article class="post theme-light">
      <header class="post-header">
        <a href="/blog" class="post-cat">${esc(CATEGORIES[p.category])}</a>
        <h1 class="post-title">${esc(p.title)}</h1>
        <p class="post-lead">${esc(p.description)}</p>
        <div class="post-meta">
          <img src="/img/justin-lucero-avatar.webp" alt="" width="40" height="40">
          <span><a href="/nosotros#ceo-title"><strong>Ing. Justin Lucero</strong></a><small><time datetime="${p.date}">${fmtDate(p.date)}</time> · ${p.minutes} min de lectura</small></span>
        </div>
      </header>

      <div class="post-layout">
        <aside class="post-toc" aria-label="Índice del artículo">
          <p class="post-toc-title">En este artículo</p>
          <ol>
${p.toc.map((t) => `            <li><a href="#${t.id}">${esc(t.text)}</a></li>`).join('\n')}
          </ol>
        </aside>

        <div class="post-body prose">
${p.body}

          <aside class="post-cta" aria-label="Siguiente paso">
            <p class="post-cta-title">¿Quieres aplicarlo en tu negocio?</p>
            <p>Te orientamos sin costo y con precio cerrado antes de empezar.</p>
            <div class="post-cta-actions">
              <a href="${p.cta.href}" class="btn btn-primary">${esc(p.cta.label)} ${ARROW}</a>
              <a href="https://wa.me/593992555864?text=${waText}" class="btn btn-whatsapp" target="_blank" rel="noopener">Preguntar por WhatsApp</a>
            </div>
          </aside>
        </div>
      </div>
    </article>

    <section class="post-related" aria-labelledby="related-title">
      <div class="container">
        <h2 id="related-title" class="section-title">Sigue <em>leyendo.</em></h2>
        <div class="blog-grid">
${related.map((r) => card(r)).join('')}        </div>
      </div>
    </section>

` + shellBottom;
}

// ---------------------------------------------------------------------------
// 3. Escribir artículos, listado y sitemap
// ---------------------------------------------------------------------------
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.html')) fs.unlinkSync(path.join(OUT, f));
posts.forEach((p) => fs.writeFileSync(path.join(OUT, p.slug + '.html'), page(p)));

const featured = posts.find((p) => p.featured) || posts[0];
const featuredHtml = `
      <section class="featured-post-section" aria-label="Guía destacada">
        <a href="${featured.url}" class="featured-post-card blog-featured" data-reveal>
          <div>
            <div class="blog-featured-meta">
              <span class="product-tag">Guía destacada</span>
              <span>${featured.minutes} min de lectura</span>
            </div>
            <h2 class="blog-featured-title">${esc(featured.title)}</h2>
            <p class="blog-featured-desc">${esc(featured.description)}</p>
            <span class="btn btn-primary">Leer la guía ${ARROW}</span>
          </div>
          <div class="blog-featured-toc">
            <p class="blog-featured-toc-title">Índice de la guía</p>
            <ol>
${featured.toc.map((t) => `              <li>${esc(t.text)}</li>`).join('\n')}
            </ol>
          </div>
        </a>
      </section>
      `;
const gridHtml = '\n' + posts.filter((p) => p !== featured).map((p) => card(p)).join('') + '      ';

blogHtml = replaceBetween(blogHtml, '<!-- BLOG:FEATURED:START -->', '<!-- BLOG:FEATURED:END -->', featuredHtml);
blogHtml = replaceBetween(blogHtml, '<!-- BLOG:GRID:START -->', '<!-- BLOG:GRID:END -->', gridHtml);
fs.writeFileSync(path.join(PUB, 'blog.html'), blogHtml);

const sitemapPath = path.join(PUB, 'sitemap.xml');
let sitemap = fs.readFileSync(sitemapPath, 'utf8');
const urls = '\n' + posts.map((p) => `  <url>
    <loc>${SITE}${p.url}</loc>
    <lastmod>${p.updated || p.date}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
`).join('') + '  ';
sitemap = replaceBetween(sitemap, '<!-- BLOG:SITEMAP:START -->', '<!-- BLOG:SITEMAP:END -->', urls);
fs.writeFileSync(sitemapPath, sitemap);

console.log(`Blog generado: ${posts.length} artículos → public/blog/`);
